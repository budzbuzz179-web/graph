// Numeric checks of "Happy Steps" (no rendering): every output frame, every actor through that frame's lens.
//   CUTS     every shot 1.25-1.5 s; >= 50 % close-ups
//   PUSH     a push-in in every shot (>= 7 % of the lens distance per second)
//   LENS_IN  the lens inside a character, a prop, a house, a tree, or under the ground
//   BLOCKED  a character / prop between the lens and a needed face or body
//   FRAME    needed characters fully in frame (>= 2 % margin); close-up faces in frame with the head 20-55 % of the width
//   FACING   close-up faces turned toward the lens (dot >= 0.3)
//   OVERLAP  characters inside each other or inside furniture / houses / trees; soles sunk > 3.5 cm
//   STILL    a character on screen with no authored motion in a shot (idle layer not counted)
// Run: bash tools/checks.sh (bundled with esbuild). Prints FAIL lines and a summary; FAIL makes checks.sh exit 1.
import * as THREE from "three";
import { camOf } from "../src/blocky/plan";
import { HAND, ROCK, SHOULDER_Y, shoulderXOf, SPEC, U } from "../src/blocky/motion";
import type { Pose, V3 } from "../src/blocky/motion";
import { DURATION } from "../src/plan.gen";
import { SHOTS, shotIndexAt } from "../src/story/lenses";
import { actorsAt, B, CART, O, SIT_T, SUNFLOWER } from "../src/story/motion";
import type { StoryActor } from "../src/story/motion";

const FPS = 30;
const M = () => new THREE.Matrix4();
type Box = { m: THREE.Matrix4; inv: THREE.Matrix4; lo: V3; hi: V3; part: string };
const mkBox = (m: THREE.Matrix4, lo: V3, hi: V3, part: string): Box => ({ m, inv: m.clone().invert(), lo, hi, part });

// ------------------------------------------------------------------ FK (mirrors Blocky.tsx, incl. scale)
const fk = (p: Pose, s: number, hat: boolean) => {
  const root = M().makeTranslation(p.x, p.y, p.z).multiply(M().makeRotationY(p.yaw)).multiply(M().makeScale(s, s, s)).multiply(M().makeRotationX(p.pitch));
  const up = root.clone().multiply(M().makeTranslation(0, p.bob ?? 0, 0)).multiply(M().makeRotationY(p.twist ?? 0)).multiply(M().makeRotationZ(p.sway ?? 0));
  const H = SPEC.head;
  const head = up.clone().multiply(M().makeTranslation(0, (SPEC.torso.h + H.gap) * U, 0)).multiply(M().makeRotationY(p.headYaw)).multiply(M().makeRotationX(p.headPitch)).multiply(M().makeTranslation(0, (H.h * U) / 2, 0));
  const boxes: Box[] = [
    mkBox(up, [-U, 0, -U / 2], [U, 2 * U, U / 2], "torso"),
    mkBox(head, [-0.51 * U, -0.56 * U, -0.5 * U], [0.51 * U, (hat ? 1.16 : 0.75) * U, 0.5 * U], "head"),
  ];
  for (const side of ["L", "R"] as const) {
    const sx = side === "L" ? 1 : -1, out = side === "L" ? p.outL : p.outR, raise = side === "L" ? p.armL : p.armR;
    const am = up.clone().multiply(M().makeTranslation(sx * shoulderXOf(out), SHOULDER_Y, 0)).multiply(M().makeRotationZ(sx * out)).multiply(M().makeRotationX(-raise));
    boxes.push(mkBox(am, [-0.46 * U, -HAND, -0.46 * U], [0.46 * U, SPEC.arm.up * U, 0.46 * U], `arm${side}`));
    const lm = root.clone().multiply(M().makeTranslation(sx * SPEC.hipX * U, 0, 0)).multiply(M().makeRotationX(-(side === "L" ? p.legL : p.legR)));
    boxes.push(mkBox(lm, [-0.53 * U, -SPEC.leg.h * U, -0.54 * U], [0.53 * U, 0, 0.54 * U], `leg${side}`));
  }
  const faceC = new THREE.Vector3().applyMatrix4(head);
  const faceN = new THREE.Vector3(0, 0, 1).transformDirection(head);
  return { boxes, faceC, faceN, head };
};
const corners = (b: Box) => {
  const out: THREE.Vector3[] = [];
  for (const x of [b.lo[0], b.hi[0]]) for (const y of [b.lo[1], b.hi[1]]) for (const z of [b.lo[2], b.hi[2]]) out.push(new THREE.Vector3(x, y, z).applyMatrix4(b.m));
  return out;
};
const samples = (b: Box) => {
  const out: THREE.Vector3[] = [];
  for (const u of [0, 0.5, 1]) for (const v of [0, 0.5, 1]) for (const w of [0, 0.5, 1])
    out.push(new THREE.Vector3(b.lo[0] + (b.hi[0] - b.lo[0]) * u, b.lo[1] + (b.hi[1] - b.lo[1]) * v, b.lo[2] + (b.hi[2] - b.lo[2]) * w).applyMatrix4(b.m));
  return out;
};
const inBox = (b: Box, q: THREE.Vector3, pad = 0) => {
  const l = q.clone().applyMatrix4(b.inv);
  return l.x > b.lo[0] - pad && l.x < b.hi[0] + pad && l.y > b.lo[1] - pad && l.y < b.hi[1] + pad && l.z > b.lo[2] - pad && l.z < b.hi[2] + pad;
};

// ------------------------------------------------------------------ the static set (World.tsx + the cart), as simple solids
type Solid = { name: string; inside: (q: THREE.Vector3, pad: number) => boolean; from?: number };
const aabb = (name: string, lo: V3, hi: V3, from?: number): Solid => ({ name, from, inside: (q, pad) => q.x > lo[0] - pad && q.x < hi[0] + pad && q.y > lo[1] - pad && q.y < hi[1] + pad && q.z > lo[2] - pad && q.z < hi[2] + pad });
const cyl = (name: string, x: number, z: number, r: number, y0: number, y1: number, from?: number): Solid => ({ name, from, inside: (q, pad) => q.y > y0 - pad && q.y < y1 + pad && Math.hypot(q.x - x, q.z - z) < r + pad });
const sph = (name: string, c: V3, r: number, from?: number): Solid => ({ name, from, inside: (q, pad) => Math.hypot(q.x - c[0], q.y - c[1], q.z - c[2]) < r + pad });
const SOLIDS: Solid[] = [];
const houses: [number, number, number, number, number, number][] = [
  // x, z, w, h, d, yaw (0 = far row, front at z; pi = near row, front at z)
  [-27, -15, 7, 3.4, 6, 0], [-18, -15.5, 7.5, 5.4, 6.5, 0], [-9, -15, 7, 3.4, 6, 0], [0, -15.5, 7.5, 5.4, 6.5, 0], [9, -15, 7, 3.4, 6, 0], [18, -15.5, 7.5, 5.4, 6.5, 0], [27, -15, 7, 3.4, 6, 0],
  [-14, 15, 7.5, 5.4, 6.5, 1], [12, 16, 7, 3.4, 6, 1], [25, 15, 7.5, 5.4, 6.5, 1],
];
for (const [x, z, w, h, d, near] of houses) SOLIDS.push(aabb(`house${x}`, [x - w / 2 - 0.35, 0, near ? z - 0.75 : z - d], [x + w / 2 + 0.35, h + 0.42 * d + 0.2, near ? z + d : z + 0.75]));
const round: [number, number, number][] = [[-22, -12, 1.05], [-13.5, -12, 1.15], [-4.5, -12, 1.05], [4.5, -12, 1.15], [13.5, -12, 1.05], [22, -12, 1.15], [-8.8, 5.2, 1.2], [7.5, 4.6, 1.1], [-15, 6, 1.25]];
for (const [x, z, s] of round) {
  SOLIDS.push(cyl(`trunk${x}`, x, z, 0.19 * s, 0, 2.2 * s));
  SOLIDS.push(sph(`canopy${x}`, [x, 2.9 * s, z], 1.3 * s));
}
for (const [x, z, s] of [[-2.2, 9.5, 1.2], [16, 8, 1.3]]) SOLIDS.push(cyl(`pine${x}`, x, z, 1.3 * s, 0, 4.4 * s));
for (const [x, z, s] of [[-11, -13.4, 0.9], [-6, -13.6, 1.05], [3, -13.4, 1.2], [6.5, -13.6, 0.9], [-20, -13.5, 1.05], [15, -13.4, 1.2], [-4.2, 2.6, 0.8], [5.6, 2.9, 0.7]]) SOLIDS.push(sph(`bush${x}`, [x, 0.35 * s, z], 0.55 * s));
for (const x of [-8, 13.5]) {
  SOLIDS.push(cyl(`lamp${x}`, x, -1.25, 0.08, 0, 4.2));
  SOLIDS.push(aabb(`lamphead${x}`, [x - 0.2, 3.85, -1.3], [x + 0.2, 4.15, 0.1]));
}
for (const x of [-6.4, 11.5]) SOLIDS.push(aabb(`mailbox${x}`, [x - 0.17, 0, -0.83], [x + 0.17, 1.27, -0.27]));
SOLIDS.push(cyl("hydrant", 1.6, -2.05, 0.16, 0, 0.75));
SOLIDS.push(sph("rock", [ROCK.x, ROCK.h / 2, ROCK.z], ROCK.rx));
SOLIDS.push(aabb("fence", [-31, 0, -12.65], [31, 0.98, -12.55]));
SOLIDS.push(aabb("cart", [CART.x - CART.w / 2, 0, CART.z - CART.d / 2], [CART.x + CART.w / 2, CART.h + 0.03, CART.z + CART.d / 2]));
SOLIDS.push(aabb("awning", [CART.x - CART.w / 2 - 0.15, CART.awningY - 0.06, CART.z - CART.d / 2 - 0.15], [CART.x + CART.w / 2 + 0.15, CART.awningY + 0.38, CART.z + CART.d / 2 + 0.4]));
SOLIDS.push(cyl("sunflower", SUNFLOWER[0], SUNFLOWER[2], 0.04, 0, 1.12, B.popped));
SOLIDS.push(sph("sunflowerHead", [SUNFLOWER[0], 1.15, SUNFLOWER[2]], 0.22, B.popped));

// ------------------------------------------------------------------ projection
const camera = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.02, 600);
const setCam = (cam: ReturnType<typeof camOf>) => {
  camera.fov = cam.fov;
  camera.position.set(...cam.pos);
  const dir = new THREE.Vector3(...cam.look).sub(camera.position).normalize();
  camera.up.copy(new THREE.Vector3(0, 1, 0).applyAxisAngle(dir, ((cam.roll ?? 0) * Math.PI) / 180));
  camera.lookAt(...cam.look);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
};
const proj = (q: THREE.Vector3) => {
  const v = q.clone().project(camera);
  return { fx: (v.x + 1) / 2, fy: (1 - v.y) / 2, behind: v.z > 1 || v.z < -1 };
};
const margin = (pts: THREE.Vector3[]) => Math.min(...pts.map((q) => { const r = proj(q); return r.behind ? -1 : Math.min(r.fx, 1 - r.fx, r.fy, 1 - r.fy); }));

// ------------------------------------------------------------------ run
const fails: string[] = [];
const warns: string[] = [];
const fail = (s: string) => { if (!fails.includes(s)) fails.push(s); };
type Acc = { lensIn: Set<string>; blocked: Set<string>; frame: Record<string, number>; headW: Record<string, [number, number]>; faceY: Record<string, [number, number]>; facing: Record<string, number>; seen: Set<string>; move: Record<string, number>; d0: number; d1: number; worst: Record<string, string> };
const acc: Record<string, Acc> = {};
const poseDelta = (a: Pose, b: Pose) =>
  2 * (Math.abs(a.x - b.x) + Math.abs(a.z - b.z) + Math.abs(a.y - b.y)) + Math.abs(a.armL - b.armL) + Math.abs(a.armR - b.armR) + Math.abs(a.headYaw - b.headYaw) + Math.abs(a.headPitch - b.headPitch) + Math.abs(a.yaw - b.yaw) + Math.abs(a.pitch - b.pitch) + Math.abs(a.legL - b.legL) + Math.abs(a.outL - b.outL) + Math.abs(a.outR - b.outR);
const start: Record<string, StoryActor[]> = {};
const overlaps = new Map<string, string>();
let sinkMin = 9, sinkWho = "";

for (let n = 0; n < DURATION; n++) {
  const t = n / FPS;
  const s = SHOTS[shotIndexAt(n)];
  const cam = camOf(s, t);
  setCam(cam);
  const A = actorsAt(t);
  const F = A.map((a) => ({ a, ...fk(a.pose, a.s, !!a.look.acc?.hat) }));
  const r = (acc[s.id] ??= { lensIn: new Set(), blocked: new Set(), frame: {}, headW: {}, faceY: {}, facing: {}, seen: new Set(), move: {}, d0: 0, d1: 0, worst: {} });
  const subj = new THREE.Vector3(...s.subj(t));
  const d = subj.distanceTo(camera.position);
  if (n === Math.round(s.a * FPS)) { r.d0 = d; start[s.id] = A; }
  r.d1 = d;
  const lens = camera.position.clone();
  // LENS_IN
  if (lens.y < 0.08) r.lensIn.add("ground");
  for (const f of F) for (const b of f.boxes) if (inBox(b, lens, 0.06)) r.lensIn.add(`${f.a.key}.${b.part}`);
  for (const so of SOLIDS) if ((so.from ?? -1) <= t && so.inside(lens, 0.05)) r.lensIn.add(so.name);
  // per needed actor: frame, facing, blocked
  const need = new Set([...(s.need.full ?? []), ...(s.need.face ?? [])]);
  for (const f of F) {
    const key = f.a.key;
    const headPts = corners(f.boxes[1]);
    const hp = proj(f.faceC);
    const hb = headPts.map(proj);
    const headH = Math.max(...hb.map((q) => q.fy)) - Math.min(...hb.map((q) => q.fy));
    if (!hp.behind && hp.fx > 0 && hp.fx < 1 && hp.fy > 0 && hp.fy < 1 && headH > 0.015 && f.faceC.distanceTo(lens) < 30) r.seen.add(key);
    if (!need.has(key)) continue;
    const isFace = s.need.face?.includes(key);
    const pts = isFace ? headPts : f.boxes.flatMap(corners);
    const m = margin(pts);
    if (m < (r.frame[key] ?? 9)) {
      const pr = pts.map(proj).filter((q) => !q.behind);
      r.worst[key] = pr.length < pts.length ? `${pts.length - pr.length} pts behind @${t.toFixed(2)}` : `x ${(Math.min(...pr.map((q) => q.fx)) * 100).toFixed(0)}..${(Math.max(...pr.map((q) => q.fx)) * 100).toFixed(0)} y ${(Math.min(...pr.map((q) => q.fy)) * 100).toFixed(0)}..${(Math.max(...pr.map((q) => q.fy)) * 100).toFixed(0)} @${t.toFixed(2)}`;
    }
    r.frame[key] = Math.min(r.frame[key] ?? 9, m);
    if (isFace) {
      const w = Math.max(...hb.map((q) => q.fx)) - Math.min(...hb.map((q) => q.fx));
      const hw = r.headW[key] ?? [9, 0];
      r.headW[key] = [Math.min(hw[0], w), Math.max(hw[1], w)];
      const fy = r.faceY[key] ?? [9, 0];
      r.faceY[key] = [Math.min(fy[0], hp.fy), Math.max(fy[1], hp.fy)];
      const toLens = lens.clone().sub(f.faceC).normalize();
      r.facing[key] = Math.min(r.facing[key] ?? 9, f.faceN.dot(toLens));
    }
    // BLOCKED: the segment lens -> face (and -> torso centre for full) through other actors or solids
    const targets = [f.faceC, ...(isFace ? [] : [new THREE.Vector3(0, U, 0).applyMatrix4(f.boxes[0].m)])];
    for (const tg of targets)
      for (let i = 1; i < 40; i++) {
        const q = lens.clone().lerp(tg, i / 44);
        for (const g of F) if (g.a.key !== key) for (const b of g.boxes) if (inBox(b, q)) r.blocked.add(`${key} by ${g.a.key}`);
        for (const so of SOLIDS) if ((so.from ?? -1) <= t && so.inside(q, 0)) r.blocked.add(`${key} by ${so.name}`);
      }
  }
  // STILL (authored motion, raw poses)
  for (const a of A) {
    const s0 = start[s.id]?.find((x) => x.key === a.key);
    if (s0) r.move[a.key] = Math.max(r.move[a.key] ?? 0, poseDelta(a.raw, s0.raw));
  }
  // OVERLAP between actors and with the set; sunk soles
  for (const f of F) {
    const pts = f.boxes.flatMap(samples);
    const partOf = (i: number) => f.boxes[Math.floor(i / 27)].part;
    const note = (k: string) => overlaps.set(k, overlaps.get(k) ?? t.toFixed(2));
    for (const g of F) {
      if (g === f) continue;
      for (const b of g.boxes) { const i = pts.findIndex((q) => inBox(b, q, -0.01)); if (i >= 0) note(`${f.a.key}.${partOf(i)}/${g.a.key}.${b.part}`); }
    }
    const lyingOnRock = f.a.key === "hero" && t > O + 3.3 && t < SIT_T + 0.5;
    for (const so of SOLIDS) {
      if ((so.from ?? -1) > t || (lyingOnRock && so.name === "rock")) continue;
      const i = pts.findIndex((q) => so.inside(q, -0.02));
      if (i >= 0) note(`${f.a.key}.${partOf(i)}/${so.name}`);
    }
    const ground = f.a.key.startsWith("extra") ? 0.05 : 0;
    const low = Math.min(...pts.map((q) => q.y)) - ground;
    if (low < sinkMin) { sinkMin = low; sinkWho = `${f.a.key} at ${t.toFixed(2)}`; }
  }
}

// ------------------------------------------------------------------ report
const lines: string[] = [];
const n_cu = SHOTS.filter((s) => s.kind === "cu").length;
lines.push(`CUTS     ${SHOTS.length} shots, ${n_cu} close-ups (${((100 * n_cu) / SHOTS.length).toFixed(0)} %, need >= 50 %)  ${n_cu * 2 >= SHOTS.length ? "ok" : "FAIL"}`);
if (n_cu * 2 < SHOTS.length) fail("CUTS close-up share");
for (const s of SHOTS) {
  const r = acc[s.id];
  const dur = s.b - s.a;
  const issues: string[] = [];
  if (dur < 1.25 - 1e-6 || dur > 1.5 + 1e-6) issues.push(`CUTS ${dur.toFixed(2)} s`);
  const push = (1 - r.d1 / r.d0) / dur;
  if (push < 0.07) issues.push(`PUSH ${(push * 100).toFixed(1)} %/s`);
  if (r.lensIn.size) issues.push(`LENS_IN ${[...r.lensIn].join(",")}`);
  if (r.blocked.size) issues.push(`BLOCKED ${[...r.blocked].join(",")}`);
  for (const [k, m] of Object.entries(r.frame)) if (m < 0.02) issues.push(`FRAME ${k} margin ${(m * 100).toFixed(1)} % [${r.worst[k]}]`);
  for (const [k, [a, b]] of Object.entries(r.headW)) if (s.kind === "cu" && (a < 0.2 || b > 0.55)) issues.push(`FRAME ${k} head ${(a * 100).toFixed(0)}-${(b * 100).toFixed(0)} % of width`);
  for (const [k, v] of Object.entries(r.facing)) if (v < 0.3) issues.push(`FACING ${k} dot ${v.toFixed(2)}`);
  for (const k of r.seen) if ((r.move[k] ?? 0) < 0.12) issues.push(`STILL ${k} (motion ${(r.move[k] ?? 0).toFixed(2)})`);
  for (const [k, [a, b]] of Object.entries(r.faceY)) if (a < 0.3 || b > 0.55) warns.push(`WARN ${s.id} ${k} face at ${(a * 100).toFixed(0)}-${(b * 100).toFixed(0)} % of the height (style 35-47 %)`);
  const info = `push ${(push * 100).toFixed(1)} %/s, on screen: ${[...r.seen].join(" ") || "-"}`;
  lines.push(`${s.id.padEnd(4)} ${s.kind.padEnd(6)} ${dur.toFixed(2)} s  ${issues.length ? "FAIL " + issues.join("; ") : "ok"}  (${info})`);
  for (const i of issues) fail(`${s.id} ${i}`);
}
for (const [k, t] of overlaps) fail(`OVERLAP ${k} from ${t} s`);
if (sinkMin < -0.035) fail(`OVERLAP sunk ${(sinkMin * 100).toFixed(1)} cm below ground (${sinkWho})`);
lines.push(`OVERLAP ${overlaps.size ? [...overlaps].map(([k, t]) => `${k}@${t}`).join(" ") + "  FAIL" : "none  ok"}; lowest body point ${(sinkMin * 100).toFixed(1)} cm (${sinkWho})  ${sinkMin < -0.035 ? "FAIL" : "ok"}`);
lines.push(...warns);
lines.push(fails.length ? `STORY: ${fails.length} FAIL` : "STORY: all ok");
console.log(lines.join("\n"));
