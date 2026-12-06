// The acting kit (blocky-shorts-plus). Small rules that make every character read as alive:
//   autoBlink   - a blink every 2-4 s (seeded per character), sometimes a double blink; never two characters in sync
//   reactOnWord - the face flips ON the word's frame (not before), with a quick head pop: up, back, settle
//   windup      - a big move starts with a small move the other way (anticipation) and ends past the target and
//                 settles back (overshoot): use it on every big move >= 0.5 s (a jump, a throw, a turn, a point)
//   act         - the idle layer + blinks for one character in one call (on top of library/characters.ts alive())
// Every function is a pure function of t (seconds), so renders stay deterministic.
import type { Emotion, Pose } from "../blocky/motion";
import { hash } from "../blocky/motion";

/** true while the eyes are shut: every 2-4 s per character (seeded), 0.1 s long, about 1 in 4 a double blink */
export const autoBlink = (t: number, seed: number) => {
  let at = 0.6 + 1.6 * hash(seed * 7.3);
  for (let k = 0; at < t + 0.5 && k < 400; k++) {
    const dbl = hash(seed * 13.1 + k) < 0.25;
    if (t >= at && t < at + 0.1) return true;
    if (dbl && t >= at + 0.2 && t < at + 0.3) return true;
    at += 2 + 2 * hash(seed * 3.7 + k * 1.31);
  }
  return false;
};

/** the face flips on the word; before it the old face. Give [time, emotion] in order. */
export const faceAt = (t: number, base: Emotion, beats: [number, Emotion][]) => {
  let e = base;
  for (const [t0, em] of beats) if (t >= t0) e = em;
  return e;
};

/** head pop for a reaction on a word at t0: up (-pitch) fast, a small dip, settle (rad, add to headPitch) */
export const reactPop = (t: number, t0: number, amp = 0.16) => {
  const u = t - t0;
  if (u < 0 || u > 0.6) return 0;
  return -amp * Math.sin(Math.PI * Math.min(1, u / 0.12)) * Math.exp(-u / 0.18) + amp * 0.35 * Math.sin((Math.PI * u) / 0.6) * Math.exp(-u / 0.3);
};

/** anticipation + overshoot, 0 -> 1 over dur from t0: dips back ~12 %, overshoots ~10 %, settles */
export const windup = (t: number, t0: number, dur: number, back = 0.12, over = 0.1) => {
  const u = (t - t0) / dur;
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (u < 0.2) return -back * Math.sin((Math.PI * u) / 0.2);
  const v = (u - 0.2) / 0.8; // 0..1 the main move
  const main = 1 - Math.pow(1 - Math.min(1, v / 0.6), 3); // fast in
  const settle = v < 0.6 ? 0 : over * Math.sin((Math.PI * (v - 0.6)) / 0.4);
  return main + settle * (v < 0.8 ? 1 : (1 - v) / 0.2);
};

/** the always-on idle layer on a bare Pose: breathing bob, a slow sway, a drifting head, arms that never freeze */
export const idle = (p: Pose, t: number, seed: number): Pose => {
  const s = seed * 1.7;
  return {
    ...p,
    bob: (p.bob ?? 0) - 0.006 * (1 + Math.sin(t * 2.1 + s)),
    sway: (p.sway ?? 0) + 0.014 * Math.sin(t * 0.9 + s),
    headPitch: p.headPitch + 0.018 * Math.sin(t * 1.3 + s * 2),
    headYaw: p.headYaw + 0.045 * Math.sin(t * 0.7 + s),
    armL: p.armL + 0.035 * Math.sin(t * 1.1 + s),
    armR: p.armR + 0.035 * Math.sin(t * 1.2 + s + 1),
    antWob: (p.antWob ?? 0) + 0.12 * Math.sin(t * 5.2 + s) + 0.05 * Math.sin(t * 8.3 + s * 3),
  };
};

/** one call per character: idle layer + reaction head pops on its beat words + auto blinks */
export const act = (p: Pose, t: number, seed: number, reactions: number[] = []) => {
  const q = idle(p, t, seed);
  const pop = reactions.reduce((a, t0) => a + reactPop(t, t0), 0);
  return { pose: { ...q, headPitch: q.headPitch + pop }, blink: autoBlink(t, seed) };
};
