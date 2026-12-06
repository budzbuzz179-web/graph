// One lens per planned shot (ids and times from plan.gen.ts). A lens = a subject point (may move), an offset from the
// subject to the lens at the shot start (or a fixed lens position), fov and where the subject sits in the frame. camOf()
// (blocky/plan.ts) adds the constant push-in (11 % of the lens distance per second) and a small roll inside every shot.
// need.full = characters that must be fully in frame; need.face = characters whose face must be in frame and turned
// toward the lens (close-ups). tools/story_check.ts verifies all of it numerically on every output frame.
import type { Shot } from "../blocky/plan";
import { lerp, XA } from "../blocky/motion";
import type { V3 } from "../blocky/motion";
import { SHOTS as PLAN } from "../plan.gen";
import { APEX, heroRaw, HOME, HOOK, JX, JZ, junoRaw, scoopFlight, SELLER_P } from "./motion";

export type Need = { full?: string[]; face?: string[] };
type Lens = Omit<Shot, "id" | "a" | "b" | "note"> & { need: Need };

const hx = (t: number) => heroRaw(t).x;
const hz = (t: number) => heroRaw(t).z;
const jx = (t: number) => junoRaw(t).x;
const jz = (t: number) => junoRaw(t).z;
const mid = (p: V3, q: V3, u = 0.5): V3 => [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)];

export const LENSES: Record<string, Lens> = {
  // hook: low 3/4 front of the walking hero; his trail runs away behind him, flowers pop at his feet
  S01: { subj: (t) => [hx(t) + 0.15, 0.95, HOOK.z0], off: [2.3, -0.25, 1.8], fov: 54, face: 0.42, roll: [0, 1.4], need: { full: ["hero"] } },
  S02: { subj: (t) => [hx(t) + 0.05, 1.24, HOOK.z0], off: [1.55, 0.03, 1.24], fov: 50, face: 0.42, roll: [0, -1.5], need: { face: ["hero"] } },
  S03: { subj: (t) => [hx(t) + 0.05, 1.24, HOOK.z0], off: [1.62, 0.1, -1.15], fov: 50, face: 0.42, roll: [0, 1.5], need: { face: ["hero"] } },
  S04: { subj: () => [HOOK.x0 + HOOK.v * HOOK.stop - 0.3, 0.8, HOOK.z0 - 0.1], off: [2.6, 1.4, 4.2], fov: 56, face: 0.45, roll: [0, -1.2], need: { full: ["hero"] } },
  S05: { subj: () => [HOME.x, 1.24, HOME.z], off: [-0.8, 0.07, -1.8], fov: 50, face: 0.42, roll: [0, 1.5], need: { face: ["hero"] } },
  S06: { subj: (t) => [hx(t) - 0.2, 0.7, HOME.z], off: [-2.4, 1.9, -3.4], fov: 54, face: 0.45, roll: [0, -1.5], need: { full: ["hero"] } },
  S07: { subj: (t) => [hx(t) - 0.1, 1.32, HOME.z], off: [-1.55, 0.3, -1.24], fov: 50, face: 0.36, roll: [0, 1.6], need: { face: ["hero"] } },
  S08: { subj: (t) => [jx(t), 1.2, jz(t)], off: [0.75, 0.07, -1.95], fov: 50, face: 0.42, roll: [0, -1.4], need: { face: ["juno"] } },
  S09: { subj: (t) => [jx(t), 0.62, jz(t)], off: [-1.85, -0.1, -2.4], fov: 56, face: 0.52, roll: [0, 1.2], need: { full: ["juno"] } },
  S10: { subj: () => [JX + 0.1, 0.4, JZ + 1.6], off: [0, 0, 0], pos: [JX - 2.6, 3.4, JZ + 6.4], fov: 56, face: 0.5, roll: [0, -1.0], push: 0.09, need: { full: ["juno"] } },
  S11: { subj: () => [SELLER_P.x, 1.05, 0.15], off: [2.6, 0.45, 2.4], fov: 56, face: 0.45, roll: [0, 1.2], need: { face: ["seller"] } },
  S12: { subj: (t) => [hx(t) + 0.1, 1.25, hz(t)], off: [1.62, 0.07, 1.22], fov: 50, face: 0.42, roll: [0, -1.5], need: { face: ["hero"] } },
  S13: { subj: (t) => [hx(t) + 0.1, 1.25, hz(t)], off: [1.49, 0.2, -1.28], fov: 50, face: 0.42, roll: [0, 1.5], need: { face: ["hero"] } },
  S14: { subj: () => [-0.6, 0.6, 0.2], off: [1.0, 1.9, 5.6], fov: 61, face: 0.5, roll: [0, -1.2], need: { full: ["hero"] } },
  S15: {
    subj: (t) => {
      const s = scoopFlight(t);
      return s ? mid(APEX, s.p, 0.85) : APEX;
    },
    off: [0.13, -0.68, 0.83], fov: 62, face: 0.42, roll: [-1, 1.5], need: {},
  },
  S16: { subj: () => [JX - 0.12, 1.0, JZ], off: [-0.8, 0.5, 3.05], fov: 58, face: 0.55, roll: [0, -1.3], need: { full: ["juno"] } },
  S17: { subj: () => [JX, 1.24, JZ], off: [-1.0, 0.1, 1.7], fov: 50, face: 0.42, roll: [0, 1.5], need: { face: ["juno"] } },
  S18: { subj: () => [XA + 0.12, 0.86, 0.05], off: [1.05, 0.15, 0.95], fov: 50, face: 0.44, roll: [0, -1.5], need: { face: ["hero"] } },
  S19: { subj: () => [JX, 0.5, JZ], off: [0.75, -0.1, 2.6], fov: 56, face: 0.5, roll: [0, 1.2], need: { full: ["juno"] } },
  S20: { subj: () => [JX + 0.28, 1.18, JZ + 0.05], off: [-1.25, 0.0, 1.95], fov: 50, face: 0.42, roll: [0, -1.5], need: { face: ["juno"] } },
  S21: { subj: () => [XA + 0.1, 0.82, 0.05], off: [1.5, -0.18, 1.6], fov: 50, face: 0.44, roll: [0, 1.5], need: { face: ["hero"] } },
  S22: { subj: () => [XA + 1.15, 0.45, 0.25], off: [-3.9, 2.25, 2.15], fov: 58, face: 0.55, roll: [0, -1.5], push: 0.08, need: { full: ["hero", "juno"] } },
};

export const SHOTS: (Shot & { kind: string; need: Need })[] = PLAN.map((p) => {
  const l = LENSES[p.id];
  if (!l) throw new Error(`no lens for ${p.id}`);
  return { ...l, id: p.id, a: p.t, b: p.end, note: p.note, kind: p.kind };
});
/** shot of OUTPUT frame n (all motion-blur sub-frames of n stay in one shot) */
export const shotIndexAt = (n: number, fps = 30) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (n >= Math.round(SHOTS[k].a * fps)) i = k;
  return i;
};
