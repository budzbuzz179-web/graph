// "Happy Steps": pure motion for every actor, the flowers, the grey patches, the flying scoop and the cart. Every value
// is a pure function of t (seconds); every story time comes from a WORD of the voice-over (BEATS in plan.gen.ts), so the
// film re-times itself when the VO changes. No React here: tools/story_check.ts imports it in plain Node.
//
// Geography (the template suburb, World.tsx): the street runs along x; near lawn z > -0.9; near houses at z ~ 15.
//   hook walk      the hero walks +x along z = 2.5 from x = -9
//   breakfast      in front of his house (12, 16): stands at (12, 13.4), then skips toward -x
//   Juno           walks down her grey path to (JX, JZ) beside the template rock
//   cart           the ice-cream cart at (-9.5, 0); the seller behind it, the hero in front
//   trip           the template's walk + trip + fall over the rock, time-shifted so the toe hits the rock on "tripped"
import { BEATS as B, SHOTS as PLAN } from "../plan.gen";
import type { Look } from "../blocky/Blocky";
import { clamp, hash, keys, L, lerp, poseA as tplA, ROCK, rootMatrix, scoopWorld, SIT, soleWorld, SPEC, ss, stepOf, T as TT, U, WALK, XA } from "../blocky/motion";
import type { Emotion, FlowerSpec, Pose, V3 } from "../blocky/motion";
import { alive, base, blinkAt, GRASS_SINK, pop, walk } from "../library/characters";
import type { Actor } from "../library/characters";
import { BREAKFAST_SCOOP, CONE_SCOOPS, EXTRA1, EXTRA2, HERO, JUNO, SCALE, SELLER } from "./cast";

export { B };
const GS = GRASS_SINK;
const PI = Math.PI;
const p01 = (t: number, t0: number, dur: number) => pop((t - t0) / dur);
/** the last instant before the cut on output frame round(t * 30): a teleport there never shows (sub-frames included) */
const CUT = (t: number) => Math.round(t * 30) / 30 - 0.008;

// ------------------------------------------------------------------ key times
/** the template's trip, shifted: its toe meets the rock on "tripped" */
export const O = B.tripped - TT.catch;
export const RELEASE = O + TT.release; // the top scoop leaves the cone
export const HIT = O + TT.hit; // belly on the grass
export const SIT_T = O + TT.sit; // lying -> sitting (off screen: the sky insert)
export const LAND = B.junos; // the scoop lands in Juno's cone
export const TAKE = B.bought + 0.75; // the hero takes the cone from the seller
/** the walk to the rock starts exactly on the cut into S12 (no cart frames inside the walking close-up) */
export const WALK_CUT = Math.round(PLAN.find((s) => s.id === "S12")!.t * 30) / 30 - 0.008;

// ------------------------------------------------------------------ places
export const HOOK = { x0: -9, z0: 2.5, v: 0.85, stop: 9 / 2.2 }; // stops on a mid-stance frame (legs together)
export const HOOK_XS = HOOK.x0 + HOOK.v * HOOK.stop;
export const HOME = { x: 12, z: 13.4 };
export const SKIP = { t0: B.skip - 0.15, v: 1.15, steps: 5 };
export const SKIP_T1 = SKIP.t0 + SKIP.steps / 2.2;
export const SKIP_X1 = HOME.x - SKIP.v * (SKIP_T1 - SKIP.t0);
export const CART = { x: -9.5, z: 0, w: 1.3, d: 0.6, h: 0.58, awningY: 1.95 };
export const SELLER_P = { x: -9.5, z: -0.55 };
export const HERO_CART = { x: -9.55, z: 0.75 };
export const JX = XA + 1.95, JZ = 0.5; // Juno's spot (the template's catch geometry)
export const J0 = { x: JX + 0.25, z: JZ + 2.9 };
const JDIR = Math.atan2(JX - J0.x, JZ - J0.z);
export const JWALK = { t0: 9.6, steps: 7 };
export const JW1 = JWALK.t0 + JWALK.steps / 2.2;
const JV = Math.hypot(JX - J0.x, JZ - J0.z) / (JW1 - JWALK.t0);
/** where he sits after the fall: a little forward of where he landed, clear of the rock (the snap happens in the sky insert) */
export const SEAT = { x: XA + 0.12, z: -0.06 };
export const SUNFLOWER: V3 = [JX + 0.75, 0, JZ + 0.0]; // beside and a little behind her (clear of her arms)

// ------------------------------------------------------------------ hero
export const heroRaw = (t: number): Pose => {
  if (t < HOOK.stop) return walk(HOOK.x0, HOOK.z0, PI / 2, t, 0, HOOK.v, 1, { headPitch: -0.05 }, GS);
  if (t < CUT(B.ice)) {
    // stops, turns to the lens side and waves his hat-side (far) arm: "the town gardener"
    const u = t - HOOK.stop;
    const up = 2.55 * p01(t, HOOK.stop + 0.12, 0.75) * (1 - ss(B.ice - 0.55, B.ice - 0.2, t));
    return base(HOOK_XS, HOOK.z0, lerp(PI / 2, 0.75, ss(0, 0.45, u)), 1, {
      armL: 0.06 + up, outL: 0.06 + (up > 0.5 ? 0.3 + 0.2 * Math.sin(2 * PI * 2.1 * u) : 0), headPitch: -0.08, headYaw: 0.12 * ss(0.3, 0.8, u),
    }, GS);
  }
  if (t < SKIP.t0) {
    // breakfast at his front door: two licks, then daisies and a cheer
    const lick = keys([[5.45, 0], [5.7, 1], [5.95, 1], [6.15, 0], [6.3, 0], [6.5, 1], [6.68, 0]], t);
    const cheer = 1.9 * p01(t, B.daisies - 0.05, 0.75);
    const hop = t > B.daisies && t < B.daisies + 0.34 ? 0.07 * Math.sin((PI * (t - B.daisies)) / 0.34) : 0;
    return base(HOME.x, HOME.z, lerp(PI, 1.5 * PI, ss(SKIP.t0 - 0.3, SKIP.t0, t)), 1, {
      y: (L - GS) + hop, armL: 1.0 + 0.5 * lick, outL: 0.05, armR: 0.08 + cheer, outR: 0.06 + 0.25 * ss(0, 1, cheer),
      headYaw: 0.24 * lick, headPitch: -0.04 + 0.1 * lick - 0.12 * ss(0, 1, cheer),
    }, GS);
  }
  if (t < SKIP_T1) {
    // skipping to school: the walk + a hop on every step, the cone arm steady, the free arm swinging high
    const tau = t - SKIP.t0;
    const w = walk(HOME.x, HOME.z, 1.5 * PI, t, SKIP.t0, SKIP.v, 1, {}, GS);
    const psi = w.legL;
    return { ...w, y: w.y + 0.1 * Math.abs(Math.sin(PI * 2.2 * tau)), armL: 1.0 + 0.05 * Math.sin(2 * PI * 2.2 * tau), armR: 0.9 * psi + 0.2, outR: 0.15, headPitch: -0.1 };
  }
  if (t < 13.0) return base(SKIP_X1, HOME.z, 1.5 * PI, 1, { armL: 1.0, headYaw: 0.2 * Math.sin(t * 0.8) }, GS);
  if (t < WALK_CUT) {
    // at the cart: reaches over the counter on the cone, takes it, turns away happy
    const reach = 1.69 * p01(t, TAKE - 0.55, 0.55);
    const after = ss(TAKE + 0.05, TAKE + 0.45, t);
    const lean = 0.15 * ss(TAKE - 0.6, TAKE - 0.2, t) * (1 - after);
    return base(HERO_CART.x, HERO_CART.z, lerp(PI, PI / 2 + 0.45, ss(TAKE + 0.1, TAKE + 0.55, t)), 1, {
      pitch: lean, legL: lean, legR: lean, armL: 0.06 + lerp(reach, 1.15, after), outL: 0.04, armR: 0.1 + 0.2 * after, headPitch: lerp(0.1, -0.08, after), headYaw: 0.1 * after,
    }, GS);
  }
  if (t < SIT_T) return tplA(t - O);
  // sitting on the grass after the fall: watches her, raises his cone to her, goes grey, then smiles at her
  const sad = ss(B.mine, B.mine + 0.45, t) * (1 - ss(B.best - 0.1, B.best + 0.35, t));
  const watch = ss(B.cone, B.cone + 0.4, t);
  const toast = 0.75 * p01(t, B.first - 0.3, 0.7) * (1 - ss(B.first + 0.55, B.first + 0.95, t));
  const slump = ss(B.went, B.went + 0.9, t) * (1 - ss(B.best - 0.1, B.best + 0.35, t));
  const end = ss(B.best - 0.1, B.best + 0.35, t);
  const wave = 1.1 * p01(t, B.best + 0.3, 0.8);
  const breathe = 0.015 * Math.sin(t * 2.4);
  const pitch = lerp(0.0, 0.1, sad) + 0.1 * slump;
  return {
    x: SEAT.x, y: SIT.y + 0.004, z: SEAT.z, yaw: SIT.yaw, pitch,
    legL: PI / 2 + pitch, legR: PI / 2 + pitch,
    armL: lerp(1.0, 0.72, sad) + toast - 0.2 * slump, armR: lerp(0.55, 0.12, sad) + wave, outL: lerp(0.3, 0.04, sad), outR: lerp(0.4, 0.06, sad) + 0.3 * ss(0, 1, wave),
    headPitch: lerp(lerp(-0.1, 0.38, sad) + 0.18 * slump, -0.08, end) + breathe, headYaw: lerp(0.12, 0.3, watch) * (1 - sad) + 0.06 * sad + 0.04 * end,
  };
};
export const heroEmotion = (t: number): Emotion => {
  if (t < 2.66) return "happy";
  if (t < 3.96) return "joy";
  if (t < B.daisies) return "happy";
  if (t < SKIP_T1) return "joy";
  if (t < TAKE) return "happy";
  if (t < B.pink) return "joy";
  if (t < B.tripped + 0.04) return "happy";
  if (t < B.laughed + 0.15) return "shock";
  if (t < B.mine) return "happy";
  if (t < B.best) return "sad";
  return "happy";
};
export const heroCone = (t: number): { scoops: number; colors: string[] } | null => {
  if (t >= CUT(B.ice) && t < 13.0) return { scoops: 1, colors: BREAKFAST_SCOOP };
  if (t >= TAKE && t < RELEASE) return { scoops: 3, colors: CONE_SCOOPS };
  if (t >= RELEASE) return { scoops: 2, colors: CONE_SCOOPS };
  return null;
};

// ------------------------------------------------------------------ Juno
export const junoRaw = (t: number): Pose => {
  if (t < JWALK.t0) return base(J0.x, J0.z, JDIR, 1, { armR: 0.78, outR: 0.12, headPitch: 0.3 + 0.04 * Math.sin(t * 0.9), coneTilt: [0, 0] }, GS);
  if (t < JW1) {
    const w = walk(J0.x, J0.z, JDIR, t, JWALK.t0, JV, 1, {}, GS);
    return { ...w, armR: 0.78 + 0.04 * w.legL, outR: 0.12, armL: -0.3 * w.legL + 0.05, headPitch: 0.3 };
  }
  const Ld = LAND, lg = B.laughed;
  const hop = t > lg && t < lg + 0.44 ? 0.16 * Math.pow(Math.sin((PI * (t - lg)) / 0.44), 2) : 0;
  const bounce = t > lg + 0.6 ? 0.045 * Math.abs(Math.sin(PI * 1.4 * (t - lg - 0.6))) : 0;
  const pitch = keys([[0, 0.07], [Ld - 0.5, 0.07], [Ld, -0.05]], t);
  const dip = t > Ld && t < Ld + 0.16 ? -0.12 * Math.sin((PI * (t - Ld)) / 0.16) : 0;
  const armR = keys([[0, 0.78], [Ld - 0.48, 0.78], [Ld - 0.18, 1.05], [Ld, 1.05], [Ld + 0.32, 1.25]], t) + dip + 0.025 * Math.sin(t * 1.7);
  const coneOut = keys([[0, 0.12], [Ld - 0.48, 0.12], [Ld - 0.18, 0.62], [Ld, 0.62], [Ld + 0.42, 0.35]], t);
  const cheer = keys([[0, 0.04], [lg - 0.15, 0.04], [lg + 0.45, 2.65], [B.under - 0.2, 2.65], [B.under + 0.35, 0.35]], t);
  const armL = cheer + (t > lg + 0.5 && t < B.under ? 0.2 * Math.sin(2 * PI * (t - lg - 0.5)) * (1 - ss(B.under - 0.3, B.under, t)) : 0);
  const sunLook = ss(B.popped + 0.1, B.popped + 0.5, t);
  // the turn after the walk: from facing the street to facing the hero's side (3/4 to the +z lenses)
  const yaw = lerp(lerp(JDIR + 2 * PI, -0.5 + 2 * PI, ss(JW1 + 0.05, JW1 + 0.8, t)) - 2 * PI, -0.65, ss(lg, lg + 0.5, t));
  const headPitch = keys([[0, 0.3], [JW1 + 0.8, 0.32], [Ld - 0.48, 0.32], [Ld - 0.23, -0.18], [Ld, 0.12], [Ld + 0.2, -0.16], [lg - 0.05, -0.1], [lg + 0.2, -0.3], [lg + 0.8, -0.12]], t) + 0.015 * Math.sin(t * 2.1);
  const headYaw = keys([[0, 0], [Ld - 0.48, 0], [Ld - 0.23, -0.35], [Ld, -0.3], [Ld + 0.32, 0]], t) + 0.42 * sunLook + (t < Ld - 1 && t > JW1 + 0.8 ? 0.15 * Math.sin((t - JW1) * 0.9) : 0);
  return {
    x: JX, y: L - GS + hop + bounce, z: JZ, yaw, pitch,
    legL: pitch, legR: pitch, armL, armR,
    outL: keys([[0, 0.05], [lg - 0.15, 0.05], [lg + 0.45, 0.25]], t), outR: coneOut,
    headPitch, headYaw,
    coneTilt: [keys([[0, 0], [Ld - 0.43, 0], [Ld - 0.18, 0.15], [Ld, 0.15], [Ld + 0.22, 0]], t), keys([[0, 0], [Ld - 0.43, 0], [Ld - 0.18, 0.42], [Ld, 0.42], [Ld + 0.22, 0.05]], t)],
  };
};
export const junoEmotion = (t: number): Emotion => {
  if (t < LAND) return "sad";
  if (t < B.laughed - 0.05) return "shock";
  if (t >= B.popped + 0.35 && t < B.popped + 1.3) return "love";
  return "joy";
};
/** landing: 2 frames squashed, then a small stretch back to round */
export const landSquash = (t: number): [number, number] => {
  const u = t - LAND;
  if (u < 0 || u > 0.22) return [1, 1];
  if (u < 0.067) return [1.3, 0.7];
  const k = Math.sin((PI * (u - 0.067)) / 0.153);
  return [1 - 0.08 * k, 1 + 0.12 * k];
};

// ------------------------------------------------------------------ the seller
export const sellerRaw = (t: number): Pose => {
  const s = SCALE.seller;
  const scoopIdle = t < TAKE - 0.8 ? 1.2 + 0.22 * Math.sin(2 * PI * 0.6 * t) : 0;
  const reach = 0.42 * p01(t, TAKE - 0.8, 0.6) * (1 - ss(TAKE + 0.05, TAKE + 0.5, t));
  const lean = 0.2 * ss(TAKE - 0.8, TAKE - 0.3, t) * (1 - ss(TAKE + 0.05, TAKE + 0.5, t));
  const wave = 2.3 * p01(t, TAKE + 0.35, 0.7);
  return base(SELLER_P.x, SELLER_P.z, 0, s, {
    pitch: lean, legL: lean, legR: lean,
    armR: (t < TAKE - 0.8 ? scoopIdle : 1.15 + reach) + (t > TAKE ? wave * ss(TAKE + 0.35, TAKE + 0.6, t) - 0.85 * ss(TAKE + 0.05, TAKE + 0.5, t) : 0),
    outR: 0.08 + (t > TAKE + 0.35 ? 0.25 + 0.18 * Math.sin(2 * PI * 2 * (t - TAKE)) * ss(TAKE + 0.6, TAKE + 0.8, t) : 0),
    armL: 0.25 + 0.12 * Math.sin(2 * PI * 0.6 * t + 1), headPitch: t < TAKE - 0.8 ? 0.22 : -0.02, headYaw: t > TAKE ? 0.15 : 0,
  }, GS);
};
export const sellerEmotion = (t: number): Emotion => (t > TAKE ? "joy" : "happy");
export const sellerCone = (t: number) => (t >= TAKE - 0.8 && t < TAKE ? { scoops: 3, colors: CONE_SCOOPS } : null);

// ------------------------------------------------------------------ extras (far sidewalk; slabs are 5 cm up)
const SW = -0.047;
export const extra1Raw = (t: number): Pose => walk(-14, -10.4, PI / 2, t, 0, 0.9, SCALE.extra, { armR: 0.1 }, SW);
export const extra2Raw = (t: number): Pose => walk(-8, -10.9, PI / 2, t, 0, 0.85, SCALE.extra, {}, SW);

// ------------------------------------------------------------------ all actors
export type StoryActor = Actor & { raw: Pose; cone?: { side: "L" | "R"; scoops: number; colors: string[]; pop?: [number, number] } };
const mk = (key: string, look: Look, raw: Pose, emotion: Emotion, s: number, seed: number, live = true): StoryActor => {
  const a: Actor = { key, look, pose: raw, emotion, s, blinkSeed: seed };
  return { ...(live ? alive(a, 0) : a), raw } as StoryActor;
};
export const actorsAt = (t: number): StoryActor[] => {
  const heroLive = !(t >= WALK_CUT && t < SIT_T); // the template walk + fall keep their own validated motion
  const at = (key: string, look: Look, raw: Pose, emotion: Emotion, s: number, seed: number, live = true): StoryActor => {
    const a: Actor = { key, look, pose: raw, emotion, s, blinkSeed: seed };
    return { ...(live ? alive(a, t) : a), raw } as StoryActor;
  };
  const hc = heroCone(t);
  const sc = sellerCone(t);
  const out: StoryActor[] = [
    { ...at("hero", HERO, heroRaw(t), heroEmotion(t), 1, 1, heroLive), cone: hc ? { side: "L", ...hc } : undefined },
    { ...at("juno", JUNO, junoRaw(t), junoEmotion(t), 1, 2), cone: { side: "R", scoops: t >= LAND ? 1 : 0, colors: [CONE_SCOOPS[2]], pop: landSquash(t) } },
    { ...at("seller", SELLER, sellerRaw(t), sellerEmotion(t), SCALE.seller, 3), cone: sc ? { side: "R", ...sc } : undefined },
    at("extra1", EXTRA1, extra1Raw(t), "happy", SCALE.extra, 4),
    at("extra2", EXTRA2, extra2Raw(t), "happy", SCALE.extra, 5),
  ];
  return out;
};
void mk;
export const blinkOf = (a: StoryActor, t: number) => blinkAt(t, a.blinkSeed * 3.1);

// ------------------------------------------------------------------ the flying scoop
const heroAt = (t: number) => actorsAt(t)[0].pose;
const junoAt = (t: number) => actorsAt(t)[1].pose;
export const FLIGHT = { P0: scoopWorld(heroAt(RELEASE), "L", 2), P1: scoopWorld(junoAt(LAND), "R", 0), H: 2.4 };
export const scoopFlight = (t: number): { p: V3; spin: number } | null => {
  if (t < RELEASE || t >= LAND) return null;
  const u = (t - RELEASE) / (LAND - RELEASE);
  const h = 4 * FLIGHT.H * u * (1 - u);
  const { P0, P1 } = FLIGHT;
  return { p: [lerp(P0[0], P1[0], u), lerp(P0[1], P1[1], u) + h, lerp(P0[2], P1[2], u)], spin: u * PI * 2 * 1.4 };
};
export const APEX: V3 = [(FLIGHT.P0[0] + FLIGHT.P1[0]) / 2, Math.max(FLIGHT.P0[1], FLIGHT.P1[1]) + FLIGHT.H * 0.9, (FLIGHT.P0[2] + FLIGHT.P1[2]) / 2];

// ------------------------------------------------------------------ flowers
// col: 0 pink, 1 white (daisies), 2 yellow, 3 violet, 4 orange, 5 blue, 6 red (roses), 7 light pink
const FOOT = SPEC.hipX * U;
const near = (list: FlowerSpec[], x: number, z: number, r: number) => list.some((f) => Math.hypot(f.p[0] - x, f.p[2] - z) < r);
/** keep-out zones for flowers: Juno's grey path + spot, the hero's trip lane and sitting spot, the cart */
const blocked = (x: number, z: number) => {
  const pathU = (z - JZ) / (J0.z - JZ);
  if (pathU > -0.3 && pathU < 1.35 && Math.abs(x - lerp(JX, J0.x, clamp(pathU))) < 0.85) return true;
  if (Math.hypot(x - JX, z - JZ) < 1.25) return true;
  if (x > -5.6 && x < 1.4 && Math.abs(z) < 0.78) return true;
  if (Math.hypot(x - ROCK.x, z - ROCK.z) < 0.5) return true;
  if (x > CART.x - 1.2 && x < CART.x + 1.2 && z > -1 && z < 1.2) return true;
  return false;
};
export const FLOWERS: FlowerSpec[] = (() => {
  const out: FlowerSpec[] = [];
  let seed = 1;
  const add = (x: number, z: number, t0: number, s: number, col: number, wiltAt?: number) => out.push({ p: [x, 0, z], t0, s, col, seed: seed++, trail: false, wiltAt });
  // 1 the hook trail: at every heel strike of the hook walk, two flowers outside the foot (pre-grown behind him at t = 0)
  for (let k = -16; ; k++) {
    const ts = (0.25 + 0.5 * k) / 1.1;
    if (ts > HOOK.stop - 0.1) break;
    const left = ((k % 2) + 2) % 2 === 0;
    const zs = left ? -1 : 1; // facing +x the left foot is on -z
    const fx = HOOK.x0 + HOOK.v * ts + L * Math.sin(0.42);
    const big = k >= 0 && k <= 5 ? 1.45 : 1;
    for (let i = 0; i < 2; i++) {
      const h = hash(seed * 3.3);
      add(fx - 0.08 + i * 0.17 + h * 0.05, HOOK.z0 + zs * (FOOT + (big > 1 ? 0.42 : 0.32) + 0.08 * h), ts + i * 0.05, (1.3 + 0.35 * h) * big, (seed + i) % 6);
    }
  }
  // the wave: a little burst around him when he waves
  for (let i = 0; i < 7; i++) {
    const a = -1.2 + i * 0.75, r = 0.75 + 0.35 * hash(i * 7.1);
    add(HOOK_XS + Math.cos(a) * r, HOOK.z0 + Math.sin(a) * r, B.gardener - 0.25 + i * 0.07, 1.7, (i + 3) % 6);
  }
  // 2 breakfast daisies: a ring of white daisies around his feet, from the inside out
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2 + hash(i * 1.7) * 0.3, r = 0.45 + 0.55 * hash(i * 2.3);
    add(HOME.x + Math.cos(a) * r, HOME.z + Math.sin(a) * r, B.daisies + (r - 0.45) * 0.45, 1.6 + 0.4 * hash(i * 3.9), 1);
  }
  // 3 skipping: a small daisy pair at the first landings, red roses from "Roses." on
  for (let k = 1; k <= SKIP.steps; k++) {
    const tl = SKIP.t0 + k / 2.2;
    const x = HOME.x - SKIP.v * (tl - SKIP.t0);
    const roses = tl >= B.roses - 0.3;
    for (const zs of [-1, 1]) add(x + 0.1, HOME.z + zs * (FOOT + 0.38), roses ? Math.max(tl, B.roses) : tl, roses ? 2.0 : 1.3, roses ? 6 : 1);
    // tall roses ahead of him on the lens side, so their heads read in the skipping close-up
    if (roses) for (let i = 0; i < 3; i++) add(x - 0.4 - i * 0.25, HOME.z - 0.42 - 0.08 * i, Math.max(tl, B.roses) + 0.05 * i, 3.4, 6);
  }
  // 4 pink: around him when he gets the cone, along his walk to the rock, then the whole lawn ("the whole street turned pink")
  for (let i = 0; i < 5; i++) add(HERO_CART.x - 0.9 + i * 0.45, HERO_CART.z + 0.65 + 0.25 * hash(i), TAKE + 0.1 + i * 0.06, 1.6, i % 2 ? 0 : 7);
  for (let k = 0; k <= 7; k++) {
    const st = stepOf(k);
    const ts = st.t + O;
    if (ts < B.three - 0.4 || st.t > TT.catch - 0.1) continue;
    const zs = st.side === "R" ? 1 : -1;
    for (let i = 0; i < 2; i++) add(st.heel - 0.02 + i * 0.15 + hash(seed) * 0.05, zs * (FOOT + 0.36 + 0.07 * hash(seed * 5.3)), ts + i * 0.05, 1.6, i % 2 ? 0 : 7);
  }
  const C: [number, number] = [-2.5, 0.6];
  for (let gx = -8.4; gx <= 5.2; gx += 0.62)
    for (let gz = -0.75; gz <= 6.4; gz += 0.62) {
      const x = gx + (hash(gx * 13.1 + gz * 7.7) - 0.5) * 0.4, z = gz + (hash(gx * 3.3 + gz * 17.9) - 0.5) * 0.4;
      if (blocked(x, z) || near(out, x, z, 0.3)) continue;
      const r = Math.hypot(x - C[0], z - C[1]);
      add(x, z, B.street - 0.1 + r * 0.09, 1.5 + 0.6 * hash(x * 9.1 + z), [0, 7, 0, 3][Math.floor(hash(x + z * 3.1) * 4)]);
    }
  // 5 beside him when he hits the grass (they wilt with the rest)
  const ring: [number, number][] = [[0.15, 0.64], [-0.51, 0.61], [-0.85, 0.07], [-0.61, -0.51], [-0.07, -0.82]];
  ring.forEach(([dx, dz], i) => add(XA + dx, dz, HIT + 0.04 + i * 0.05, 2.0, i % 2 ? 0 : 7));
  // 6 Juno's ring when the grey under her goes ("And under her feet")
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * PI * 2 + hash(i * 1.3) * 0.25, r = 0.5 + 0.6 * hash(i * 2.9);
    const x = JX + Math.cos(a) * r, z = JZ + Math.sin(a) * r;
    if (Math.hypot(x - SUNFLOWER[0], z - SUNFLOWER[2]) < 0.3) continue;
    add(x, z, B.under + 0.1 + (r - 0.5) * 0.5 + hash(i) * 0.04, 1.7 + 0.45 * hash(i * 4.1), i % 6);
  }
  // 7 "Mine went grey": everything of his within 2.7 m wilts from where he sits outward (not Juno's)
  for (const f of out) {
    const dA = Math.hypot(f.p[0] - XA, f.p[2]);
    if (dA < 2.7 && Math.hypot(f.p[0] - JX, f.p[2] - JZ) > 1.3) f.wiltAt = B.mine + 0.05 + dA * 0.12;
  }
  // 8 the last word: one tiny flower pops beside his hand ("Best trade I ever made")
  add(XA + 0.42, 0.5, B.made - 0.15, 1.5, 7);
  return out;
})();

// ------------------------------------------------------------------ grey patches
export const PATH = { a: [J0.x + 0.08, J0.z + 0.9] as [number, number], b: [JX + 0.02, JZ + 0.85] as [number, number], w: 0.95 };
/** Juno's spot: a grey disc that recedes from the inside out from "under" */
export const greyJ = (t: number) => ({ inner: 1.12 * ss(B.under, B.under + 0.6, t), outer: 1.12 });
export const GREY_H: V3 = [XA - 0.6, 0, 0.05];
/** his patch spreads from "Mine went grey" */
export const greyH = (t: number) => 1.5 * ss(B.mine, B.mine + 0.9, t);

// ------------------------------------------------------------------ contact (for the Contact blobs and the checks)
export const solesOf = (p: Pose, s: number): V3[] =>
  s === 1 ? [soleWorld(p, "L"), soleWorld(p, "R")] : (["L", "R"] as const).map((side) => {
    const v = soleWorld({ ...p, x: 0, y: p.y / s, z: 0 }, side);
    return [p.x + v[0] * s, v[1] * s, p.z + v[2] * s] as V3;
  });
export const heroLying = (t: number) => t > O + 3.85 && t < SIT_T;
export const heroBody = (t: number): V3 => {
  const p = heroRaw(t);
  const m = rootMatrix(p);
  return [m.elements[12], 0, m.elements[14]];
};
export { WALK };
