// Lenses for "My AI Can't Lie": a shot's lens string (plan_src.py) -> a camera at time t. Every lens is framed from the
// staging at the shot's first frame, follows its subject 60 %, and pushes in ~11 %/s with a small roll (style.md).
import type { Cam } from "../engine/core/View";
import { aim } from "../engine/core/rig";
import type { V3 } from "../blocky/motion";
import { lerp } from "../blocky/motion";
import { HOME } from "./sets";
import type { ActorState } from "./story";
import { botScreen, E, faceOf, fwdOf, stage } from "./story";

export type PlanShot = { id: string; t: number; end: number; set: string; lens: string };
type Frame = { pos: V3; subj: V3; fov: number; face: number; push?: number };

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const rotXZ = (d: [number, number], a: number): [number, number] => [d[0] * Math.cos(a) + d[1] * Math.sin(a), -d[0] * Math.sin(a) + d[1] * Math.cos(a)];
const find = (as: ActorState[], who: string) => {
  const a = as.find((x) => x.who === who);
  if (!a) throw new Error(`lens: ${who} is not in this set`);
  return a;
};

/** spark of Pebble's sneeze: leaves his screen, hits the back wall (ZAP), ricochets, hits Goldie, Lumi, then splits */
export const sparkAt = (t: number, as: ActorState[]): V3 | null => {
  if (t < E.spark - 0.15 || t > E.allHit + 0.2) return null;
  const kai = as.find((a) => a.who === "kai");
  const dex = as.find((a) => a.who === "dex");
  const nia = as.find((a) => a.who === "nia");
  if (!kai || !dex || !nia) return null;
  const keys: [number, V3][] = [
    [E.spark - 0.15, botScreen(kai)], [E.zap - 0.1, [0.4, 3.6, -6.0]], [E.zap + 0.35, [-7.6, 3.0, -2.5]], [E.bounce + 0.5, [7.6, 2.4, 1.5]],
    [E.hitDex, botScreen(dex)], [E.hitNia, botScreen(nia)], [E.allHit + 0.2, [0, 4.2, 1.0]],
  ];
  for (let i = 0; i + 1 < keys.length; i++) {
    const [t0, p0] = keys[i], [t1, p1] = keys[i + 1];
    if (t <= t1) {
      const u = (t - t0) / (t1 - t0);
      return [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u) + 0.4 * Math.sin(Math.PI * u), lerp(p0[2], p1[2], u)];
    }
  }
  return null;
};

const WIDE: Record<string, [V3, V3, number]> = {
  class: [[3.3, 2.4, -2.9], [-0.4, 0.95, 0.4], 50],
  home: [[0.7, 1.55, 3.4], [0.05, 1.0, 0.4], 46],
  dodge: [[0.0, 2.1, 4.9], [0.0, 0.7, 0.6], 50],
  dodgekids: [[-0.6, 1.5, 3.8], [0.4, 0.75, 0.4], 52],
  stage: [[0.6, 2.3, 4.9], [0.0, 1.35, -3.4], 48],
  crowd: [[0.9, 2.35, -3.25], [0.0, 0.85, 1.1], 54],
};

const frameOf = (lens: string, as: ActorState[], t: number, side: number): Frame => {
  const [kind, arg = ""] = lens.split(":");
  if (kind === "wide") {
    const [p, l, fov] = WIDE[arg];
    return { pos: [p[0] + 0.25 * side, p[1], p[2]], subj: l, fov, face: 0.5, push: 0.06 };
  }
  if (kind === "obj") {
    if (arg === "box") { const s: V3 = [0.25, HOME.tableH + 0.25, HOME.table[1] + 0.05]; return { pos: add(s, [0.3, 0.18, 0.85]), subj: s, fov: 44, face: 0.5 }; }
    if (arg === "boxbot") { const s: V3 = [0.25, HOME.tableH + 0.42, HOME.table[1] + 0.05]; return { pos: add(s, [-0.16, 0.08, 0.62]), subj: s, fov: 42, face: 0.48 }; }
    if (arg === "spark") { const s = sparkAt(t, as) ?? [0, 3, -4]; return { pos: [2.4, 1.3, 0.2], subj: s, fov: 58, face: 0.5, push: 0.04 }; }
  }
  if (kind === "two" || kind === "ots") {
    const [aW, bW] = arg.split(",");
    const a = find(as, aW), b = find(as, bW);
    const fa = faceOf(a), fb = faceOf(b);
    const mid: V3 = [(fa[0] + fb[0]) / 2, (fa[1] + fb[1]) / 2, (fa[2] + fb[2]) / 2];
    const dx = fb[0] - fa[0], dz = fb[2] - fa[2];
    const len = Math.hypot(dx, dz) || 1;
    if (kind === "two") {
      let n: [number, number] = [-dz / len, dx / len];
      const fa2 = fwdOf(a), fb2 = fwdOf(b);
      if (n[0] * (fa2[0] + fb2[0]) + n[1] * (fa2[1] + fb2[1]) + 0.6 * n[1] < 0) n = [-n[0], -n[1]];
      // vertical frame: stage the pair in depth (lens ~55 deg off the perpendicular), so the lateral spread fits the
      // narrow 9:16 width (horizontal half-angle ~13 deg at fov 46)
      const ax: [number, number] = [dx / len, dz / len];
      const phi = 0.95 * side;
      const v: [number, number] = [n[0] * Math.cos(phi) + ax[0] * Math.sin(phi), n[1] * Math.cos(phi) + ax[1] * Math.sin(phi)];
      const lateral = len * Math.abs(Math.cos(phi));
      const depth = len * Math.abs(Math.sin(phi));
      // the nearer face must stay inside ~80 % of the half-width (tan 25 deg x 9/16 = 0.262 at fov 50), after the push-in
      const d = Math.max(2.0, (lateral / 0.42 + depth / 2) * 1.18);
      return { pos: [mid[0] + v[0] * d, mid[1] + 0.15, mid[2] + v[1] * d], subj: [mid[0], mid[1] - 0.12, mid[2]], fov: 50, face: 0.42, push: 0.08 };
    }
    // over a's shoulder onto b's face: behind a, a little to the side
    const back: [number, number] = [-dx / len, -dz / len];
    const r: [number, number] = [-back[1], back[0]];
    return { pos: [fa[0] + back[0] * 0.6 + r[0] * 0.3 * side, fa[1] + 0.1, fa[2] + back[1] * 0.6 + r[1] * 0.3 * side], subj: fb, fov: 42, face: 0.42 };
  }
  // one character: front 3/4 (side picks which side)
  const a = find(as, arg);
  const f = fwdOf(a);
  if (kind === "bot" || kind === "botlow") {
    const s = botScreen(a);
    // the bot sits on the left shoulder: swing the lens toward that side so the head never blocks it
    const d = rotXZ(f, -0.32 + 0.12 * side);
    const dist = 0.62 * (a.s / 0.95);
    const dy = kind === "botlow" ? -0.2 : 0.04;
    return { pos: [s[0] + d[0] * dist, s[1] + dy, s[2] + d[1] * dist], subj: s, fov: 40, face: 0.46, push: 0.09 };
  }
  const face = faceOf(a);
  const spec: Record<string, [number, number, number, number, number]> = {
    // dist, dy, subject drop, fov, face fraction
    close: [1.2, 0.03, 0.04, 38, 0.44],
    med: [2.15, 0.08, 0.16, 40, 0.4],
    full: [3.6, 0.3, 0.4, 44, 0.42],
    low: [1.7, -0.6, 0.12, 44, 0.33],
    high: [1.9, 0.95, 0.15, 44, 0.42],
  };
  const [dist, dy, drop, fov, fr] = spec[kind] ?? spec.med;
  const d = rotXZ(f, 0.5 * side);
  return { pos: [face[0] + d[0] * dist * a.s, face[1] + dy, face[2] + d[1] * dist * a.s], subj: [face[0], face[1] - drop, face[2]], fov, face: fr };
};

const SUBJ_FOLLOW = 0.85;
export const lensCam = (shot: PlanShot, idx: number, t: number, as: ActorState[]): Cam => {
  const side = idx % 2 ? 1 : -1;
  const f0 = frameOf(shot.lens, stage(shot.set, shot.t + 0.02), shot.t + 0.02, side);
  let subj = f0.subj;
  try {
    const fn = frameOf(shot.lens, as, t, side);
    subj = [lerp(f0.subj[0], fn.subj[0], SUBJ_FOLLOW), lerp(f0.subj[1], fn.subj[1], SUBJ_FOLLOW), lerp(f0.subj[2], fn.subj[2], SUBJ_FOLLOW)];
    if (shot.lens.startsWith("obj:spark")) subj = fn.subj;
  } catch {
    // subject left the set: keep the first framing
  }
  const tau = t - shot.t;
  const k = 1 - (f0.push ?? 0.11) * tau;
  const pos: V3 = [subj[0] + (f0.pos[0] - f0.subj[0]) * k, subj[1] + (f0.pos[1] - f0.subj[1]) * k, subj[2] + (f0.pos[2] - f0.subj[2]) * k];
  const c = aim(pos, subj, f0.fov, f0.face);
  const u = (t - shot.t) / Math.max(0.3, shot.end - shot.t);
  return { ...c, roll: lerp(0, 1.3 * side, u) };
};
