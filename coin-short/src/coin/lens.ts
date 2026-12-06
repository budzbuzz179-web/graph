// Lenses for "The Coin on Stonepeak": a shot's lens string (plan_src.py) -> a camera at time t. Framed from the staging
// at the shot's first frame, the subject followed 85 %, a push-in ~8-11 %/s and a small roll (the camera never rests).
//   med:/close:/full:/low:/high:<who>   two:<a>,<b>   ots:<a>,<b>   coin:<who> (the flip coin over the head + the face)
//   pov:<who> (from Milo's chair down at who)   follow:<who> (a chase lens)   wide:<view>   obj:<thing>
import type { Cam } from "../engine/core/View";
import { aim } from "../engine/core/rig";
import type { V3 } from "../blocky/motion";
import { lerp } from "../blocky/motion";
import { BASE, peakY, GOAT_ROCK, PEAK, SEAT_DROP, TOWERS, slopeY } from "./sets";
import type { ActorState } from "./story";
import { E, TRUCK_X, chairZ, coinSpot, faceOf, fwdOf, slopeGrip, stage, truckZ } from "./story";

export type PlanShot = { id: string; t: number; end: number; set: string; lens: string };
type Frame = { pos: V3; subj: V3; fov: number; face: number; push?: number };

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const rotXZ = (d: [number, number], a: number): [number, number] => [d[0] * Math.cos(a) + d[1] * Math.sin(a), -d[0] * Math.sin(a) + d[1] * Math.cos(a)];
const find = (as: ActorState[], who: string) => {
  const a = as.find((x) => x.who === who);
  if (!a) throw new Error(`lens: ${who} is not in this set`);
  return a;
};
const seat = (t: number): V3 => {
  const g = slopeGrip(chairZ(t));
  return [g[0], g[1] - SEAT_DROP + 0.5, g[2]];
};

/** wide views: [lens position, look-at, fov], some move with the truck or the chair */
const WIDE: Record<string, (t: number) => [V3, V3, number]> = {
  home: () => [[0.9, 1.75, 4.6], [0.2, 0.95, 0.4], 50],
  tv: () => [[1.9, 1.55, 3.6], [-2.6, 1.0, -0.3], 52],
  news: () => [[0, 1.6, 4.4], [0, 1.55, -1], 44],
  street: () => [[-0.9, 1.9, 14.5], [-0.7, 1.1, 1.4], 50],
  brickrun: () => [[3.6, 1.2, 4.8], [2.4, 1.0, -5], 48],
  stampede: () => [[-1.8, 1.0, -2.6], [-2.6, 1.1, 4.5], 56],
  truck: () => [[-4.4, 1.5, -5.5], [-1.3, 1.3, 6], 52],
  board: (t) => { const z = truckZ(t); return [[TRUCK_X - 3.4, 1.7, z + 5.4], [TRUCK_X + 0.1, 1.05, z + 1.7], 50]; },
  truckpass: (t) => { const z = truckZ(t); return [[4.9, 1.35, z - 7.5], [1.4, 1.25, z + 1.5], 50]; },
  brickbehind: (t) => { const z = truckZ(t); return [[TRUCK_X + 0.5, 2.0, z + 2.9], [3.3, 0.9, z + 10], 54]; },
  gate: () => [[4.2, 1.7, 13.2], [0.0, 0.9, 6.8], 50],
  base: () => [[6.8, 2.0, 9.5], [3.0, 2.2, -4], 54],
  screen: () => [[4.6, 2.0, 11.2], [BASE.van[0], 3.4, BASE.van[1]], 52],
  basecrowd: () => [[BASE.truck[0] + 3.2, 2.6, 13.5], [BASE.truck[0] - 0.4, 2.2, -6], 54],
  crowd: () => [[BASE.truck[0] + 0.7, 5.0, BASE.truck[1] + 1.2], [BASE.truck[0] - 0.4, 1.3, BASE.truck[1] + 7.0], 72],
  crash: () => [[BASE.truck[0] + 5.2, 2.5, BASE.truck[1] + 6.6], [BASE.truck[0], 2.4, BASE.truck[1]], 50],
  lift: (t) => { const s = seat(t); return [[s[0] + 4.2, s[1] - 0.6, s[2] + 4.6], [s[0], s[1] - 0.2, s[2] - 0.6], 50]; },
  goat: () => { const y = slopeY(GOAT_ROCK.z) + GOAT_ROCK.h; return [[-2.6, y + 0.9, GOAT_ROCK.z + 4.4], [0.9, y + 0.3, GOAT_ROCK.z - 0.6], 52]; },
  chair: (t) => { const s = seat(t); return [[s[0] - 3.8, s[1] + 0.3, s[2] - 4.2], [s[0], s[1] - 0.3, s[2]], 48]; },
  sunset: (t) => { const s = seat(t); return [[s[0] + 2.2, s[1] + 0.6, s[2] + 5.2], [s[0] - 1.0, s[1] + 0.8, s[2] - 6], 54]; },
  tumble: () => [[5.2, slopeY(-16) + 2.4, -12], [0.4, slopeY(-22) + 0.8, -22], 50],
  tumble2: () => [[3.9, slopeY(TOWERS[0]) + 1.5, TOWERS[0] - 0.2], [-1.1, slopeY(TOWERS[0]) + 0.9, TOWERS[0] - 0.7], 52],
  tumblelow: () => [[2.2, 1.0, 9.5], [-0.3, 2.8, -6], 52],
  peak: () => [[0, 1.65, 6.0], [0, 0.95, -0.4], 52],
  sunsetpeak: () => [[1.6, 1.0, PEAK.edge + 3.6], [0.2, 1.4, PEAK.edge - 1.1], 50],
  lookdown: () => [[1.25, 2.3, PEAK.edge - 1.7], [0.1, peakY(40) + 1.5, 40], 46],
  brickhigh: () => [[-2.7, 0.75, 2.6], [-0.95, 1.6, 0.15], 50],
};

const frameOf = (lens: string, as: ActorState[], t: number, side: number): Frame => {
  const [kind, arg = ""] = lens.split(":");
  if (kind === "wide") {
    const [p, l0, fov] = WIDE[arg](t);
    // keep the look point near (<= 9 m) so the push-in moves the lens a little, not toward a far horizon
    const dv: V3 = [l0[0] - p[0], l0[1] - p[1], l0[2] - p[2]];
    const dl = Math.hypot(...dv), k = Math.min(1, 9 / dl);
    const l: V3 = [p[0] + dv[0] * k, p[1] + dv[1] * k, p[2] + dv[2] * k];
    return { pos: [p[0] + 0.25 * side, p[1], p[2]], subj: l, fov, face: 0.5, push: 0.05 };
  }
  if (kind === "obj") {
    if (arg === "screen") return { pos: [0.5, 2.3, 1.8], subj: [0, 2.4, -3], fov: 46, face: 0.5 };
    if (arg === "coin") { const s: V3 = [PEAK.rock[0], 0.8, PEAK.rock[1]]; return { pos: add(s, [0.35, 0.18, 1.05]), subj: s, fov: 40, face: 0.5, push: 0.1 }; }
    if (arg === "truck") return { pos: [BASE.truck[0] + 3.4, 3.4, BASE.truck[1] + 4.6], subj: [BASE.truck[0], 2.6, BASE.truck[1] + 0.4], fov: 46, face: 0.5 };
    if (arg === "legs") return { pos: [BASE.truck[0] + 3.4, 3.5, BASE.truck[1] + 4.4], subj: [BASE.truck[0], 3.25, BASE.truck[1] + 0.55], fov: 46, face: 0.5 };
    if (arg === "cab") { const z = truckZ(t); return { pos: [TRUCK_X - 0.6, 1.75, z - 6.2], subj: [TRUCK_X - 0.35, 1.65, z - 1.5], fov: 40, face: 0.42, push: 0.06 }; }
    if (arg === "burger") return { pos: [0.95, 1.05, 1.6], subj: [0.5, 0.8, 0.6], fov: 40, face: 0.5 };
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
      if (n[0] * (fa2[0] + fb2[0]) + n[1] * (fa2[1] + fb2[1]) < 0) n = [-n[0], -n[1]];
      const ax: [number, number] = [dx / len, dz / len];
      const phi = 0.8 * side;
      const v: [number, number] = [n[0] * Math.cos(phi) + ax[0] * Math.sin(phi), n[1] * Math.cos(phi) + ax[1] * Math.sin(phi)];
      const lateral = len * Math.abs(Math.cos(phi)), depth = len * Math.abs(Math.sin(phi));
      const d = Math.max(2.2, (lateral / 0.42 + depth / 2) * 1.2);
      return { pos: [mid[0] + v[0] * d, mid[1] + 0.12, mid[2] + v[1] * d], subj: [mid[0], mid[1] - 0.15, mid[2]], fov: 50, face: 0.42, push: 0.08 };
    }
    const back: [number, number] = [-dx / len, -dz / len];
    const r: [number, number] = [-back[1], back[0]];
    return { pos: [fa[0] + back[0] * 0.7 + r[0] * 0.35 * side, fa[1] + 0.12, fa[2] + back[1] * 0.7 + r[1] * 0.35 * side], subj: fb, fov: 42, face: 0.42 };
  }
  const a = find(as, arg);
  const f = fwdOf(a);
  if (kind === "coin") {
    // the coin in the top third, the face below it
    const c = coinSpot(a), fc = faceOf(a);
    const d = rotXZ(f, 0.35 * side);
    const dist = a.quad ? 2.0 : 2.0 * a.s;
    const mid: V3 = [(c[0] + fc[0]) / 2, (c[1] + 0.3 + fc[1]) / 2, (c[2] + fc[2]) / 2];
    return { pos: [mid[0] + d[0] * dist, mid[1] - 0.1, mid[2] + d[1] * dist], subj: mid, fov: 44, face: 0.5, push: 0.07 };
  }
  if (kind === "pov") {
    const s = seat(t);
    const fb = faceOf(a);
    return { pos: [s[0] + 0.15, s[1] - 0.45, s[2] - 0.85], subj: fb, fov: 44, face: 0.5, push: 0.05 };
  }
  if (kind === "follow") {
    const fb = faceOf(a);
    return { pos: [fb[0] + 4.0, fb[1] + 1.3, fb[2] + 3.6], subj: fb, fov: 46, face: 0.5, push: 0.04 };
  }
  const face = faceOf(a);
  const spec: Record<string, [number, number, number, number, number]> = {
    // dist, dy, subject drop, fov, face fraction
    close: [1.25, 0.03, 0.05, 38, 0.44],
    med: [2.2, 0.1, 0.18, 40, 0.4],
    full: [3.8, 0.3, 0.45, 44, 0.42],
    low: [1.8, -0.6, 0.12, 44, 0.33],
    high: [2.0, 1.0, 0.15, 44, 0.42],
  };
  const [dist, dy, drop, fov, fr] = spec[kind] ?? spec.med;
  const k = a.quad ? 0.75 : a.s;
  const d = rotXZ(f, 0.5 * side);
  return { pos: [face[0] + d[0] * dist * k, face[1] + dy * (a.quad ? 0.5 : 1), face[2] + d[1] * dist * k], subj: [face[0], face[1] - drop * k, face[2]], fov, face: fr };
};

const SUBJ_FOLLOW = 0.85;
const MOVING = new Set(["wide:board", "obj:cab", "wide:truckpass", "wide:brickbehind", "wide:lift", "wide:chair", "wide:sunset"]);
export const lensCam = (shot: PlanShot, idx: number, t: number, as: ActorState[]): Cam => {
  const side = idx % 2 ? 1 : -1;
  const t0 = shot.t + 0.02;
  const f0 = frameOf(shot.lens, stage(shot.set, t0), t0, side);
  let subj = f0.subj;
  let pos0 = f0.pos;
  try {
    const fn = frameOf(shot.lens, as, t, side);
    subj = [lerp(f0.subj[0], fn.subj[0], SUBJ_FOLLOW), lerp(f0.subj[1], fn.subj[1], SUBJ_FOLLOW), lerp(f0.subj[2], fn.subj[2], SUBJ_FOLLOW)];
    // lenses that ride along with a moving thing (truck, chair, a chase) keep their offset to it
    if (MOVING.has(shot.lens) || shot.lens.startsWith("follow:") || shot.lens.startsWith("pov:")) { subj = fn.subj; pos0 = add(fn.pos, [f0.subj[0] - fn.subj[0], f0.subj[1] - fn.subj[1], f0.subj[2] - fn.subj[2]]); }
  } catch {
    // the subject left the set: keep the first framing
  }
  const tau = t - shot.t;
  const k = 1 - (f0.push ?? 0.1) * tau;
  const pos: V3 = [subj[0] + (pos0[0] - f0.subj[0]) * k, subj[1] + (pos0[1] - f0.subj[1]) * k, subj[2] + (pos0[2] - f0.subj[2]) * k];
  const c = aim(pos, subj, f0.fov, f0.face);
  const u = (t - shot.t) / Math.max(0.3, shot.end - shot.t);
  // the crash shakes the lens
  const shake = t > E.crash && t < E.crash + 0.6 ? 0.06 * Math.exp(-(t - E.crash) * 6) * Math.sin(t * 80) : 0;
  return { ...c, pos: [c.pos[0] + shake, c.pos[1] + shake * 0.7, c.pos[2]], roll: lerp(0, 1.2 * side, u) };
};
