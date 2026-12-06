// Numeric checks for "My AI Can't Lie" (run: bash tools/ai_checks.sh). For every shot, at its start, middle and end:
//   LENS-IN   the lens is outside the set's walls / inside a solid (stage curtains, podium, walls)
//   BLOCKED   another character's head or body sits between the lens and the subject
//   FACING    a face/bot lens sees the subject from behind (> 80 deg off its front)
//   OUT       the subject's face (or bot screen) projects outside the frame (or under the caption band)
// and the stillness check over the whole film:
//   STILL     a character stands completely still for more than 1.0 s (poses as rendered: acting kit on)
import * as THREE from "three";
import { SHOTS } from "../src/plan.gen";
import { botScreen, END, faceOf, fwdOf, stage } from "../src/ai/story";
import type { ActorState } from "../src/ai/story";
import { lensCam } from "../src/ai/lens";
import type { PlanShot } from "../src/ai/lens";

const PLAN = SHOTS as unknown as PlanShot[];
const BOUNDS: Record<string, [number, number, number, number, number]> = { class: [-4.85, 4.85, -3.05, 4.05, 3.5], home: [-3.85, 3.85, -2.45, 4.05, 3.2], gym: [-7.0, 7.0, -6.1, 7.3, 5.8], hall: [-1.85, 1.85, -11.8, 14, 3.3], yard: [-40, 40, -5.3, 40, 30] };
let issues = 0;
const say = (s: string) => { issues++; console.log(s); };
const project = (c: ReturnType<typeof lensCam>, p: number[]) => {
  const cam = new THREE.PerspectiveCamera(c.fov, 1080 / 1920, 0.05, 200);
  cam.position.set(c.pos[0], c.pos[1], c.pos[2]);
  cam.lookAt(c.look[0], c.look[1], c.look[2]);
  cam.updateMatrixWorld();
  const v = new THREE.Vector3(p[0], p[1], p[2]).project(cam);
  return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, z: v.z };
};
const segDist = (a: number[], b: number[], p: number[]) => {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const L2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
  const u = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / L2));
  return { d: Math.hypot(ap[0] - ab[0] * u, ap[1] - ab[1] * u, ap[2] - ab[2] * u), u };
};
PLAN.forEach((s, i) => {
  const [kind, arg = ""] = s.lens.split(":");
  for (const f of [0.02, 0.5, 0.95]) {
    const t = s.t + f * (s.end - s.t);
    const as = stage(s.set, t);
    const c = lensCam(s, i, t, as);
    const [x0, x1, z0, z1, y1] = BOUNDS[s.set];
    const p = c.pos;
    if (p[0] < x0 || p[0] > x1 || p[2] < z0 || p[2] > z1 || p[1] > y1 || p[1] < 0.15) say(`LENS-IN  ${s.id} ${s.lens} t=${t.toFixed(2)} lens ${p.map((v) => v.toFixed(2))}`);
    if (s.set === "gym" && p[2] < -5.6) say(`LENS-IN  ${s.id} behind the curtains`);
    if (kind === "wide" || kind === "obj") continue;
    const who = kind === "two" || kind === "ots" ? arg.split(",")[1] : arg;
    const a = as.find((x) => x.who === who) as ActorState;
    if (!a) { say(`MISSING  ${s.id} ${who}`); continue; }
    const target = kind.startsWith("bot") ? botScreen(a) : faceOf(a);
    // facing
    if (kind !== "two") {
      const fw = fwdOf(a);
      const dx = p[0] - target[0], dz = p[2] - target[2];
      const ang = Math.acos((fw[0] * dx + fw[1] * dz) / (Math.hypot(dx, dz) || 1)) * 180 / Math.PI;
      if (ang > 80 && a.pose.pitch > -0.6) say(`FACING   ${s.id} ${s.lens} t=${t.toFixed(2)} ${who} seen ${ang.toFixed(0)} deg off front`);
    }
    // out of frame / under captions
    for (const w of kind === "two" ? arg.split(",") : [who]) {
      const b = as.find((x) => x.who === w)!;
      const q = project(c, kind.startsWith("bot") ? botScreen(b) : faceOf(b));
      if (q.z > 1 || q.x < 0.06 || q.x > 0.94 || q.y < 0.05 || q.y > 0.62) say(`OUT      ${s.id} ${s.lens} t=${t.toFixed(2)} ${w} at (${q.x.toFixed(2)}, ${q.y.toFixed(2)})`);
    }
    // blocked: other characters' head (r .2) or torso (r .25) near the lens->target line
    for (const o of as) {
      if (o.who === who || (kind === "ots" && o.who === arg.split(",")[0]) || (kind === "two" && arg.split(",").includes(o.who))) continue;
      const fo = faceOf(o);
      const torso = [o.pose.x, o.pose.y + 0.3 * o.s, o.pose.z];
      for (const [pt, r] of [[fo, 0.17], [torso, 0.22]] as [number[], number][]) {
        const { d, u } = segDist(p, target, pt);
        if (d < r && u > 0.05 && u < 0.92) { say(`BLOCKED  ${s.id} ${s.lens} t=${t.toFixed(2)} by ${o.who}`); break; }
      }
    }
  }
});
// stillness: sample every character's pose at 30 Hz per set; a run of > 1.0 s with no change > 1e-4 fails
const vec = (a: ActorState) => [a.pose.x, a.pose.y, a.pose.z, a.pose.yaw, a.pose.pitch, a.pose.armL, a.pose.armR, a.pose.headPitch, a.pose.headYaw, a.pose.bob ?? 0, a.pose.sway ?? 0, a.blink ? 1 : 0];
for (const set of ["class", "home", "gym", "hall", "yard"]) {
  const spans = PLAN.filter((s) => s.set === set);
  const last = new Map<string, number[]>(), still = new Map<string, number>(), worst = new Map<string, number>();
  for (const s of spans) for (let t = s.t; t < Math.min(s.end, END); t += 1 / 30) {
    for (const a of stage(set, t)) {
      const v = vec(a), l = last.get(a.who);
      const moved = !l || v.some((x, k) => Math.abs(x - l[k]) > 1e-4);
      still.set(a.who, moved ? 0 : (still.get(a.who) ?? 0) + 1 / 30);
      worst.set(a.who, Math.max(worst.get(a.who) ?? 0, still.get(a.who)!));
      last.set(a.who, v);
    }
  }
  for (const [w, s] of worst) if (s > 1.0) say(`STILL    ${set} ${w} still for ${s.toFixed(2)} s`);
  console.log(`STILL    ${set}: longest completely-still stretch ${Math.max(0, ...worst.values()).toFixed(2)} s ${Math.max(0, ...worst.values()) > 1 ? "FAIL" : "OK"}`);
}
console.log(`${issues} issues`);
process.exit(issues ? 1 : 0);
