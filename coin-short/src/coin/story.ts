// Staging for "The Coin on Stonepeak": who stands where in each set, every move anchored to a WORD of the voice-over
// (WORDS from plan.gen.ts), so a new take re-times everything. Pure functions of t.
// The rule: before every action you flip once. Heads, you do it. Tails, you don't. No second tries.
import { WORDS } from "../plan.gen";
import { SPEC, U, clamp, lerp, ss } from "../blocky/motion";
import type { Emotion, Pose, V3 } from "../blocky/motion";
import { base, facePoint, sit, yawTo } from "../library/characters";
import { act, windup } from "../library/acting";
import { EXTRAS, member } from "./cast";
import type { Quad } from "./props";
import { TRUCK } from "./props";
import { BASE, CABLE_H, GOAT_ROCK, PEAK, SEAT_DROP, TOWERS, baseCable, baseY, peakY, slopeY, trailX } from "./sets";

// ------------------------------------------------------------------ word times
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9'-]/g, "").replace(/'/g, "'");
export const W = (turn: number, word: string, nth = 1, end = false) => {
  let k = 0;
  for (const [w, a, b, tr] of WORDS) if (tr === turn && norm(w) === norm(word) && ++k === nth) return end ? b : a;
  throw new Error(`word not found: ${turn} ${word} #${nth}`);
};
export const END = WORDS[WORDS.length - 1][2] + 0.6;

export const E = {
  hookRes: W(1, "allowed"), next: W(1, "next"),
  dadFlip: W(2, "flipped"), dadT: W(2, "Tails"), dadDown: W(2, "put"),
  momFlip: W(3, "flipped"), momT: W(3, "Tails"), momStand: W(3, "standing"),
  news: W(4, "Then"), tvOn: W(4, "news"), mayor: W(4, "mayor"), forever1: W(4, "Forever"), hunt: W(4, "hunt"), sunset1: W(4, "sunset"),
  headsQ: W(5, "Heads"), never: W(5, "Never"), mine: W(5, "mine"),
  problem: W(6, "Only"), brick: W(6, "Brick"), luckiest: W(6, "luckiest"),
  brFlip: W(7, "flipped"), brH: W(7, "Heads"), zoom: W(7, "Zoom"),
  miFlip: W(8, "flipped"), miT: W(8, "Tails"), ran: W(8, "ran"), past: W(8, "past"),
  truck: W(9, "Then"), drFlip: W(9, "flipped"), drH: W(9, "Heads"),
  jmpFlip: W(10, "flipped"), jmpH: W(10, "Heads"), jmpEnd: W(10, "Heads", 1, true),
  zoomed: W(11, "zoomed"), brJFlip: W(11, "flipped"), brJT: W(11, "Tails"), ugh: W(11, "Ugh"), keep: W(11, "keep"),
  road: W(12, "At"), dogFlip: W(12, "flipped"), dogT: W(12, "Tails"), sat: W(12, "sat"),
  huh: W(13, "Huh"), maybe: W(13, "Maybe"),
  base: W(14, "At"), liftFlip: W(14, "flipped"), liftH: W(14, "Heads"), up: W(14, "Up"),
  sweaty: W(15, "Brick"), trFlip: W(15, "flipped"), trH: W(15, "Heads"),
  goatFlip: W(16, "flipped"), goatH: W(16, "Heads"), bonk: W(16, "Bonk"),
  opFlip: W(17, "flipped"), opT: W(17, "Tails"),
  stopped: W(18, "stopped"), stuck: W(18, "stuck"), sun: W(18, "sun"),
  below: W(19, "Below"), closer: W(19, "Closer"),
  op2Flip: W(20, "flipped"), op2H: W(20, "Heads"), go: W(20, "Go"),
  top: W(21, "Brick"), exact: W(21, "exact"),
  there: W(22, "There"), shining: W(22, "Shining"), tv: W(22, "whole"),
  grabFlip: W(23, "flipped"), grabT: W(24, "Tails"),
  no1: W(25, "No"), no3: W(25, "No", 3),
  bGrabFlip: W(26, "flipped"), bGrabH: W(26, "Heads"), baby: W(27, "Heads"),
  but: W(28, "But"), pops: W(28, "pops"),
  hugThink: W(29, "thought"), hugH: W(29, "Heads"), grabbed: W(29, "grabbed"), why: W(29, "Why"), know: W(29, "know"),
  tumThink: W(30, "thought"), dont: W(30, "Don't"), tumH: W(30, "Heads"),
  down: W(31, "down"), bonk2: W(31, "Bonk"), clang: W(31, "Clang"), tumbling: W(31, "Tumbling"), tEnd: W(31, "tumbling", 3, true),
  bottom: W(32, "All"), front: W(32, "Right"),
  crash: W(33, "Crash"), upside: W(33, "Upside"), sprinkles: W(33, "sprinkles"),
  sMom: W(34, "Mom"), sDad: W(34, "Dad"), sMayor: W(34, "mayor"), sIce: W(34, "ice"), sDog: W(34, "guard"), stared: W(34, "stared"),
  silence: W(35, "Silence"), laugh: W(36, "burst"),
  andMe: W(37, "And"), looked: W(37, "looked"), smiled: W(37, "smiled"), turns: W(38, "Turns"),
};

// ------------------------------------------------------------------ the flips: [who, flip word, result word, heads?, gold?]
export type Flip = { who: string; t0: number; t1: number; heads: boolean; gold?: boolean; sets: string[] };
export const FLIPS: Flip[] = [
  { who: "milo", t0: 0, t1: E.hookRes, heads: true, sets: ["home"] },
  { who: "dad", t0: E.dadFlip, t1: E.dadT, heads: false, sets: ["home"] },
  { who: "mom", t0: E.momFlip, t1: E.momT, heads: false, sets: ["home"] },
  { who: "brick", t0: E.brFlip, t1: E.brH, heads: true, sets: ["street"] },
  { who: "milo", t0: E.miFlip, t1: E.miT, heads: false, sets: ["street"] },
  { who: "driver", t0: E.drFlip, t1: E.drH, heads: true, sets: ["street"] },
  { who: "milo", t0: E.jmpFlip, t1: E.jmpH, heads: true, sets: ["street"] },
  { who: "brick", t0: E.brJFlip, t1: E.brJT, heads: false, sets: ["street"] },
  { who: "dog", t0: E.dogFlip, t1: E.dogT, heads: false, sets: ["base"] },
  { who: "milo", t0: E.liftFlip, t1: E.liftH, heads: true, sets: ["base"] },
  { who: "brick", t0: E.trFlip, t1: E.trH, heads: true, sets: ["base"] },
  { who: "goat", t0: E.goatFlip, t1: E.goatH, heads: true, sets: ["slope"] },
  { who: "operator", t0: E.opFlip, t1: E.opT, heads: false, sets: ["base"] },
  { who: "operator", t0: E.op2Flip, t1: E.op2H, heads: true, sets: ["base"] },
  { who: "milo", t0: E.grabFlip, t1: E.grabT, heads: false, sets: ["peak"] },
  { who: "brick", t0: E.bGrabFlip, t1: E.bGrabH, heads: true, sets: ["peak"] },
  { who: "brick", t0: E.hugThink, t1: E.hugH, heads: true, gold: true, sets: ["peak"] },
  { who: "brick", t0: E.tumThink, t1: E.tumH, heads: true, gold: true, sets: ["peak"] },
];
export const flipOf = (who: string, set: string, t: number) => FLIPS.find((f) => f.who === who && f.sets.includes(set) && t >= f.t0 - 0.55 && t < f.t1 + 1.5);

// ------------------------------------------------------------------ actor state
export type Held = "burger" | "coin" | "goldcoin";
export type ActorState = {
  who: string; kind: "human" | "dog" | "goat"; pose: Pose; emotion: Emotion; blink: boolean; s: number; seed: number;
  held?: Held; spin?: [number, number, number]; quad?: Quad; glow?: number; sweat?: number;
};
const stand = (who: string, x: number, z: number, yaw: number, o: Partial<Pose> = {}, y0 = 0): Pose => {
  const m = member(who);
  const p = base(x, z, yaw, m.s, o);
  return { ...p, y: p.y + y0 };
};
/** running in place at (x, z) facing yaw: legs, arms, bob (the caller moves the root) */
const running = (who: string, x: number, z: number, yaw: number, t: number, y0 = 0, rate = 2.6, amp = 0.75): Pose => {
  const m = member(who);
  const ph = 2 * Math.PI * rate * t + m.seed;
  const psi = amp * Math.sin(ph);
  const p = base(x, z, yaw, m.s);
  return { ...p, y: p.y + y0 - 0.03 * m.s * Math.abs(Math.cos(ph)), legL: psi, legR: -psi, armL: -0.9 * psi, armR: 0.9 * psi, outL: 0.12, outR: 0.12, pitch: 0.18, bob: -0.02 * (0.5 + 0.5 * Math.cos(2 * ph)), headPitch: -0.12 };
};
const laughing = (p: Pose, t: number, seed: number, amt = 1): Pose => ({
  ...p, bob: (p.bob ?? 0) - amt * 0.014 * Math.abs(Math.sin(t * 15 + seed)), headPitch: p.headPitch - amt * (0.22 + 0.07 * Math.sin(t * 15 + seed)),
  pitch: p.pitch - amt * 0.06, armL: p.armL + amt * 0.5, outL: p.outL + amt * 0.1, armR: p.armR + amt * 0.4 * Math.abs(Math.sin(t * 7 + seed)),
});
const armsUp = (p: Pose, t: number, t0: number, k = 1): Pose => {
  const u = windup(t, t0, 0.5) * k;
  return { ...p, armL: p.armL + 2.7 * u, armR: p.armR + 2.7 * u, outL: p.outL + 0.35 * u, outR: p.outR + 0.35 * u, headPitch: p.headPitch - 0.15 * u };
};
const gasp = (p: Pose, t: number, t0: number, k = 1): Pose => {
  const u = windup(t, t0, 0.35) * k;
  return { ...p, pitch: p.pitch - 0.12 * u, armL: p.armL + 1.8 * u, armR: p.armR + 1.8 * u, outL: p.outL - 0.12 * u, outR: p.outR - 0.12 * u, headPitch: p.headPitch - 0.1 * u };
};
const slump = (p: Pose, t: number, t0: number, k = 1): Pose => {
  const u = ss(t0, t0 + 0.4, t) * k;
  return { ...p, pitch: p.pitch + 0.16 * u, headPitch: p.headPitch + 0.35 * u, armL: p.armL - 0.05 * u, armR: p.armR - 0.05 * u, outL: p.outL - 0.03 * u, outR: p.outR - 0.03 * u };
};
const wave = (p: Pose, t: number, t0: number, t1: number): Pose => {
  const u = windup(t, t0, 0.4) * (1 - ss(t1, t1 + 0.35, t));
  return { ...p, armR: p.armR + 2.5 * u, outR: p.outR + 0.5 * u + 0.35 * u * Math.sin((t - t0) * 14) };
};
const flipping = (p: Pose, t: number, f: Flip | undefined): Pose => {
  // ready (coin on the thumb, hand in front of the chest) 0.5 s before the flick, the flick snaps it up at t0,
  // the head follows the coin up then down
  if (!f || t > f.t1 + 0.6 || t < f.t0 - 0.55) return p;
  const ready = ss(f.t0 - 0.55, f.t0 - 0.2, t) * (1 - ss(f.t0 + 0.45, f.t0 + 0.8, t));
  const flick = windup(t, f.t0, 0.22) * (1 - ss(f.t0 + 0.3, f.t0 + 0.6, t));
  const look = Math.sin(Math.PI * clamp((t - f.t0) / Math.max(0.3, f.t1 - f.t0)));
  return { ...p, armR: p.armR + 1.05 * ready + 0.6 * flick, outR: p.outR - 0.1 * ready, headPitch: p.headPitch - 0.3 * look };
};
const fin = (who: string, pose: Pose, emotion: Emotion, t: number, reactions: number[], o: Partial<ActorState> = {}): ActorState => {
  const m = member(who);
  const a = act(pose, t, m.seed, reactions);
  return { who, kind: "human", pose: a.pose, emotion, blink: a.blink, s: m.s, seed: m.seed, ...o };
};
const em = (t: number, b: Emotion, beats: [number, Emotion][]) => {
  let e = b;
  for (const [t0, x] of beats) if (t >= t0) e = x;
  return e;
};
const quadBlink = (t: number, seed: number) => ((t * 0.41 + seed * 0.37) % 1) < 0.03;
const animal = (who: "dog" | "goat", q: Quad, t: number): ActorState => ({
  who, kind: who, quad: { ...q, blink: q.blink ?? quadBlink(t, who === "dog" ? 3 : 7), tail: q.tail + 0.5 * Math.sin(t * (who === "dog" ? 9 : 4)), head: q.head + 0.04 * Math.sin(t * 1.7) },
  pose: base(q.x, q.z, q.yaw, 1), emotion: "happy", blink: false, s: 1, seed: who === "dog" ? 3 : 7,
});
/** head point of an animal (for lenses and the coin) */
export const quadHead = (q: Quad): V3 => {
  const sy = Math.sin(q.yaw), cy = Math.cos(q.yaw);
  const fwd = 0.72 - 0.2 * q.sit, up = 0.98 - 0.12 * q.sit + (q.jump ?? 0);
  return [q.x + sy * fwd, q.y + up, q.z + cy * fwd];
};
export const faceOf = (a: ActorState): V3 => (a.quad ? quadHead(a.quad) : facePoint(a.pose, a.s));
export const fwdOf = (a: ActorState): [number, number] => [Math.sin(a.pose.yaw + (a.pose.headYaw ?? 0) * 0.5), Math.cos(a.pose.yaw + (a.pose.headYaw ?? 0) * 0.5)];
/** where a flip coin floats: above the head */
export const coinSpot = (a: ActorState): V3 => {
  const f = faceOf(a);
  const d = fwdOf(a);
  return [f[0] + d[0] * 0.12, f[1] + (a.quad ? 0.45 : 0.36 * a.s), f[2] + d[1] * 0.12];
};

// ------------------------------------------------------------------ HOME (0 .. news)
export const HOME_POS = { milo: [-0.7, 1.9] as [number, number], dad: [0.35, 0.28] as [number, number], mom: [1.55, -1.05] as [number, number], tv: [-3.3, -0.4] as [number, number] };
const home = (t: number): ActorState[] => {
  const tvYaw = (p: [number, number]) => yawTo(p, HOME_POS.tv);
  const tvK = ss(E.tvOn - 0.3, E.tvOn + 0.3, t) * (1 - ss(E.headsQ - 0.2, E.headsQ + 0.2, t));
  // Milo: flips (hook), heads -> waves; watches Dad and Mom; turns to the TV; "That coin is mine!"
  const fm = flipOf("milo", "home", t);
  let pm = stand("milo", HOME_POS.milo[0], HOME_POS.milo[1], lerp(0.25, tvYaw(HOME_POS.milo), tvK));
  pm = flipping(pm, t, fm);
  pm = wave(pm, t, E.hookRes + 0.05, E.hookRes + 1.4);
  pm = { ...pm, headYaw: pm.headYaw + 0.5 * ss(E.dadFlip - 0.3, E.dadFlip, t) * (1 - ss(E.news - 0.2, E.news, t)) };
  if (t > E.mine - 0.3) pm = armsUp(pm, t, E.mine - 0.1, 0.55);
  const emM = em(t, "happy", [[E.hookRes, "joy"], [E.hookRes + 1.6, "happy"], [E.dadT, "curious"], [E.tvOn, "curious"], [E.headsQ, "shock"], [E.never, "joy"], [E.mine, "sly"]]);
  // Dad: raises the burger to his mouth, tails: stops, puts it down on the table
  const fd = flipOf("dad", "home", t);
  let pd = stand("dad", HOME_POS.dad[0], HOME_POS.dad[1], lerp(0, tvYaw(HOME_POS.dad), tvK * 0.8));
  pd = flipping({ ...pd, armR: pd.armR }, t, fd);
  const raise = windup(t, E.dadFlip - 0.9, 0.6) * (1 - ss(E.dadDown - 0.1, E.dadDown + 0.45, t));
  pd = { ...pd, armL: pd.armL + 1.45 * raise, outL: pd.outL - 0.18 * raise, pitch: pd.pitch + 0.25 * ss(E.dadDown, E.dadDown + 0.45, t) * (1 - ss(E.dadDown + 0.8, E.dadDown + 1.2, t)) };
  pd = { ...pd, armL: pd.armL + 0.7 * ss(E.dadDown, E.dadDown + 0.45, t) * (1 - ss(E.dadDown + 0.8, E.dadDown + 1.2, t)) };
  if (t > E.dadT) pd = slump(pd, t, E.dadDown + 0.9, 0.6);
  const emD = em(t, "joy", [[E.dadT, "shock"], [E.dadDown, "sad"], [E.tvOn + 0.4, "curious"]]);
  // Mom: starts to bend to sit, tails: straightens up again and stands there awkwardly
  const fmo = flipOf("mom", "home", t);
  let pmo = stand("mom", HOME_POS.mom[0], HOME_POS.mom[1], lerp(-0.25, tvYaw(HOME_POS.mom), tvK * 0.8));
  const bend = ss(E.momFlip - 0.5, E.momFlip, t) * (1 - ss(E.momT, E.momT + 0.35, t));
  pmo = { ...pmo, y: pmo.y - 0.05 * bend, pitch: pmo.pitch + 0.25 * bend, armL: pmo.armL + 0.4 * bend, armR: pmo.armR + 0.4 * bend };
  pmo = flipping(pmo, t, fmo);
  if (t > E.momT) pmo = { ...pmo, armL: pmo.armL + 0.18 * Math.sin(t * 2.4), armR: pmo.armR - 0.18 * Math.sin(t * 2.4), headYaw: pmo.headYaw + 0.25 * Math.sin(t * 1.1) };
  const emMo = em(t, "happy", [[E.momT, "shock"], [E.momT + 0.6, "curious"]]);
  return [
    fin("milo", pm, emM, t, [E.hookRes, E.headsQ, E.mine]),
    fin("dad", pd, emD, t, [E.dadT, E.tvOn], { held: t < E.dadDown + 0.5 ? "burger" : undefined }),
    fin("mom", pmo, emMo, t, [E.momT]),
  ];
};
/** Dad's burger on the table after he puts it down */
export const burgerOnTable = (t: number): V3 | null => (t >= E.dadDown + 0.5 ? [0.55, 0.62 + 0.035, 0.75] : null);

// ------------------------------------------------------------------ NEWS (the mayor on TV)
const news = (t: number): ActorState[] => {
  let p = stand("mayor", 0, -0.25, 0);
  const g = Math.sin(t * 3.1);
  p = { ...p, armL: p.armL + 0.6 + 0.35 * g, armR: p.armR + 0.6 - 0.35 * g, outL: p.outL + 0.2, outR: p.outR + 0.2, twist: 0.08 * Math.sin(t * 1.7) };
  if (t > E.forever1 - 0.1) p = armsUp(p, t, E.forever1 - 0.15, 0.8 * (1 - ss(E.hunt - 0.2, E.hunt + 0.2, t)));
  return [fin("mayor", p, em(t, "happy", [[E.forever1, "joy"], [E.hunt, "sly"]]), t, [E.mayor, E.forever1, E.hunt])];
};

// ------------------------------------------------------------------ STREET (problem .. road)
const R_LEFT = -3.1; // left sidewalk (Milo's side)
/** the ice cream truck's centre z (x = TRUCK_X): rolls in and parks, then (heads) pulls away with Milo on the back */
export const TRUCK_X = -1.15;
export const truckZ = (t: number) => {
  const park = -0.6;
  if (t < E.truck) return 40;
  if (t < E.truck + 2.0) { const u = (t - E.truck) / 2.0; return lerp(34, park, 1 - (1 - u) * (1 - u)); }
  if (t < E.drH + 0.25) return park;
  const t1 = E.drH + 0.25;
  const tGo = E.jmpEnd + 0.6;
  if (t < tGo) return park - 0.55 * (t - t1);
  const zj = park - 0.55 * (tGo - t1), u = t - tGo;
  return zj - 0.55 * u - 1.6 * u * u; // accelerates
};
const truckV = (t: number) => (truckZ(t - 0.02) - truckZ(t + 0.02)) / 0.04;
export const truckRoll = (t: number) => -(40 - truckZ(t)) / 0.36;
/** Brick on the right sidewalk while the truck passes him: d = Brick's z - truck z */
const brickPassZ = (t: number) => {
  const tz = truckZ(t);
  const k: [number, number][] = [[E.zoomed - 0.3, -8.5], [E.zoomed + 1.3, 0.6], [E.brJFlip, 1.6], [E.brJT, 2.4], [E.ugh + 0.4, 4.0], [E.keep + 2, 30]];
  let d = k[0][1];
  for (let i = 0; i + 1 < k.length; i++) if (t >= k[i][0]) d = t >= k[i + 1][0] ? k[i + 1][1] : lerp(k[i][1], k[i + 1][1], ss(k[i][0], k[i + 1][0], t) * 0.5 + 0.5 * ((t - k[i][0]) / (k[i + 1][0] - k[i][0])));
  return tz + d;
};
/** where Milo rides: standing on the truck's back step */
const onStep = (t: number): [number, number, number] => [TRUCK_X + 0.1, truckZ(t) + TRUCK.len / 2 + 0.05, 0.42];
const street = (t: number): ActorState[] => {
  const out: ActorState[] = [];
  // Milo: on the left sidewalk; tails: the town runs past; the truck: flip, heads, jump on the back step, ride
  const mz = 2.2;
  const fm = flipOf("milo", "street", t);
  let pm: Pose;
  const jumpU = ss(E.jmpEnd, E.jmpEnd + 0.55, t);
  const yTruck = yawTo([R_LEFT, mz], [TRUCK_X, truckZ(t) + 0.3]);
  if (t < E.jmpEnd) {
    pm = stand("milo", R_LEFT, mz, t < E.truck + 1.2 ? 1.1 : lerp(1.1, yawTo([R_LEFT, mz], [TRUCK_X, truckZ(t) + 0.3]), ss(E.truck + 1.2, E.truck + 1.8, t)));
    if (t > E.ran && t < E.truck) pm = { ...pm, headYaw: pm.headYaw + 0.9 * Math.sin((t - E.ran) * 2.2) * (1 - ss(E.truck - 0.4, E.truck, t)), pitch: pm.pitch + 0.08 * Math.sin((t - E.ran) * 9) };
    if (t > E.miT) pm = slump(pm, t, E.miT, 0.6 * (1 - ss(E.ran, E.ran + 0.3, t)));
  } else {
    const [sx, sz, sy] = onStep(t);
    const hop = Math.sin(Math.PI * jumpU) * 0.45;
    pm = stand("milo", lerp(R_LEFT, sx, jumpU), lerp(mz, sz, jumpU), lerp(yTruck, Math.PI, ss(0, 0.6, jumpU)), {}, sy * jumpU + hop);
    pm = { ...pm, armL: pm.armL + 2.3 * jumpU, outL: pm.outL - 0.1, legL: pm.legL + 0.5 * Math.sin(Math.PI * jumpU), legR: pm.legR - 0.3 * Math.sin(Math.PI * jumpU) };
    // waves at Brick as they zoom past
    if (t > E.ugh - 0.2) pm = wave({ ...pm, yaw: Math.PI - 0.6 }, t, E.ugh - 0.2, E.keep + 1.2);
  }
  pm = flipping(pm, t, fm && t < E.jmpH + 0.6 ? fm : undefined);
  const emM = em(t, "curious", [[E.brH, "shock"], [E.zoom, "curious"], [E.miT, "sad"], [E.ran, "shock"], [E.truck + 0.6, "curious"], [E.drH, "joy"], [E.jmpFlip, "curious"], [E.jmpH, "joy"], [E.zoomed, "sly"], [E.ugh, "joy"]]);
  out.push(fin("milo", pm, emM, t, [E.miT, E.ran, E.jmpH, E.ugh]));

  // Brick: smug across the street; flip, heads, ZOOM; later running on the right sidewalk as the truck passes
  const fb = flipOf("brick", "street", t);
  let pb: Pose;
  if (t < E.zoom) {
    pb = stand("brick", 3.3, 0.6, yawTo([3.3, 0.6], [R_LEFT, 2.2]));
    const stretch = Math.sin(t * 2.2);
    pb = { ...pb, armL: pb.armL + 0.4 + 0.3 * stretch, armR: pb.armR + 0.4 - 0.3 * stretch, outL: pb.outL + 0.3, outR: pb.outR + 0.3, twist: 0.12 * stretch };
    pb = flipping(pb, t, fb);
    if (t > E.brH) pb = { ...pb, pitch: pb.pitch + 0.25 * windup(t, E.brH + 0.2, 0.4), legL: pb.legL + 0.4 * ss(E.brH + 0.2, E.zoom, t) };
  } else if (t < E.zoomed - 0.5) {
    const u = t - E.zoom;
    const yaw = lerp(yawTo([3.3, 0.6], [R_LEFT, 2.2]), Math.PI, ss(E.zoom - 0.05, E.zoom + 0.15, t));
    pb = running("brick", 3.3, 0.6 - Math.max(0, u - 0.12) * 9.5, yaw, t, 0, 3.4, 0.9);
  } else {
    pb = running("brick", 3.3, brickPassZ(t), Math.PI, t, 0, 3.0, 0.85);
    pb = flipping(pb, t, fb);
    if (t > E.brJT) pb = { ...pb, headYaw: pb.headYaw - 0.5, armL: pb.armL + 0.6 * Math.sin(t * 12) * (1 - ss(E.keep, E.keep + 0.4, t)) };
  }
  const emB = em(t, "sly", [[E.brH, "joy"], [E.zoom, "sly"], [E.zoomed, "shock"], [E.brJFlip, "curious"], [E.brJT, "sad"], [E.ugh, "shock"], [E.keep, "sad"]]);
  out.push(fin("brick", pb, emB, t, [E.brH, E.brJT, E.ugh], { sweat: t > E.zoomed ? 1 : 0 }));

  // the driver in the cab (seen through the side window): flip, heads
  const fdv = flipOf("driver", "street", t);
  let pdv = sit(TRUCK_X - 0.35, truckZ(t) - 1.3, Math.PI, { y: 0.74 });
  pdv = { ...pdv, armL: 1.15, armR: 1.15 + 0.1 * Math.sin(t * 3), outL: 0.1, outR: 0.1 };
  pdv = flipping(pdv, t, fdv);
  if (t > E.drH) pdv = { ...pdv, headYaw: pdv.headYaw + 0.3 * Math.sin(t * 1.5) };
  if (t > E.truck - 0.1 && t < E.road) out.push(fin("driver", pdv, em(t, "happy", [[E.drH, "joy"]]), t, [E.drH]));

  // the town stampedes past Milo after his tails
  if (t > E.miT && t < E.truck + 1.5) {
    EXTRAS.slice(0, 14).forEach((who, i) => {
      const t0 = E.miT + 0.35 + 0.12 * (i % 7);
      const v = 5.2 + 0.9 * ((i * 7) % 5) / 4;
      const x = -2.0 + 4.3 * (((i * 5) % 14) / 13);
      const z = 9 + 2.5 * Math.floor(i / 2) * 0.5 - v * Math.max(0, t - t0);
      out.push(fin(who, running(who, x + (Math.abs(x - R_LEFT) < 0.9 ? 0.9 : 0), z, Math.PI, t + i * 0.13, 0, 3.0, 0.85), i % 3 ? "joy" : "shock", t, []));
    });
  }
  return out;
};
export const streetTruck = (t: number) => ({ z: truckZ(t), roll: truckRoll(t), v: truckV(t) });

// ------------------------------------------------------------------ BASE (road end .. lift; the TV crowd; the crash)
/** the truck arriving at the base: rolls in from +z and parks at BASE.truck */
export const baseTruckZ = (t: number) => (t < E.road ? 20 : t < E.road + 1.3 ? lerp(20, BASE.truck[1], 1 - Math.pow(1 - (t - E.road) / 1.3, 2)) : BASE.truck[1]);
/** the lift: the chair Milo rides, in base-set coordinates (z along the cable) */
export const liftZBase = (t: number) => (t < E.liftH + 0.45 ? BASE.station[1] : BASE.station[1] - 1.4 * (t - E.liftH - 0.45) - 0.4 * Math.pow(Math.max(0, t - E.liftH - 0.45), 2));
const CROWD_SPOTS: [number, number][] = Array.from({ length: 16 }, (_, i) => {
  const a = -0.9 + (i / 15) * 1.8, r = 4.4 + 0.9 * (i % 3);
  return [BASE.truck[0] + Math.sin(a) * r, BASE.truck[1] + 1.0 + Math.cos(a) * r * 0.8];
});
/** the dog after the crash: in front of the crowd (nobody stands right behind it in its close-up) */
const DOG_CRASH: [number, number] = [BASE.truck[0] + Math.sin(-0.54) * 3.0 - 0.6, BASE.truck[1] + 1.0 + Math.cos(-0.54) * 3.0 * 0.8];
const base_ = (t: number): ActorState[] => {
  const out: ActorState[] = [];
  const tz = baseTruckZ(t);
  const early = t < E.sweaty + 6;
  // Milo: hops off the back step, the dog; then at the chairlift: flip, heads, sits, rides up
  if (early) {
    let pm: Pose;
    const off = ss(E.road + 1.35, E.road + 1.9, t);
    const stepZ = tz + TRUCK.len / 2 + 0.05;
    const land: [number, number] = [BASE.truck[0] + 0.5, BASE.truck[1] + TRUCK.len / 2 + 1.1];
    if (t < E.base) {
      pm = stand("milo", lerp(BASE.truck[0] + 0.1, land[0], off), lerp(stepZ, land[1], off), lerp(Math.PI, -2.2, off), {}, 0.42 * (1 - off) + 0.35 * Math.sin(Math.PI * off));
      pm = { ...pm, armL: pm.armL + 2.3 * (1 - off) };
      if (t > E.dogFlip - 0.3) pm = gasp(pm, t, E.dogFlip - 0.2, 0.7 * (1 - ss(E.sat, E.sat + 0.4, t)));
      if (t > E.huh) pm = { ...pm, headYaw: pm.headYaw + 0.4 * ss(E.huh, E.huh + 0.3, t), yaw: pm.yaw + 0.7 * ss(E.huh, E.huh + 0.4, t) };
    } else {
      // at the loading spot, then seated on the chair as it lifts off toward -z
      const spot: [number, number] = [BASE.station[0], BASE.station[1] + 0.25];
      const fm = flipOf("milo", "base", t);
      if (t < E.liftH + 0.3) {
        pm = stand("milo", spot[0], spot[1] + 0.1, 0.35, {}, 0.3);
        pm = flipping(pm, t, fm);
      } else {
        const z = liftZBase(t);
        const g = baseCable(z);
        const sp = sit(g[0], z - 0.07, Math.PI, { y: g[1] - SEAT_DROP + 0.14 });
        pm = { ...sp, legL: 1.25, legR: 1.25 + 0.2 * Math.sin(t * 5), armL: 1.0, armR: 1.0, outL: 0.25, outR: 0.25, pitch: -0.08 };
        if (t > E.up) pm = armsUp(pm, t, E.up, 0.5);
      }
    }
    out.push(fin("milo", pm, em(t, "happy", [[E.dogFlip, "shock"], [E.dogT, "curious"], [E.sat, "happy"], [E.huh, "curious"], [E.maybe, "happy"], [E.liftFlip, "curious"], [E.liftH, "joy"]]), t, [E.dogT, E.huh, E.liftH]));
  }
  // the guard dog at the gate: flip, tails, sits
  {
    const fd = flipOf("dog", "base", t);
    const lunge = t > E.dogFlip - 0.2 && t < E.dogT ? 0.2 * windup(t, E.dogFlip - 0.2, 0.4) : 0;
    const sitU = ss(E.sat - 0.2, E.sat + 0.25, t);
    const crash = t > E.crash;
    const d: [number, number] = crash ? DOG_CRASH : [BASE.gate[0] + 0.3, BASE.gate[1] - 0.2];
    const yaw = crash ? yawTo(d, BASE.truck) : yawTo(d, [BASE.truck[0] + 0.5, BASE.truck[1] + TRUCK.len / 2 + 1.1]);
    const laugh = t > E.laugh ? 1 : 0;
    out.push(animal("dog", { x: d[0] + Math.sin(yaw) * lunge, y: 0, z: d[1] + Math.cos(yaw) * lunge, yaw, sit: crash ? 0 : sitU, run: 0, head: crash ? -0.1 - 0.25 * laugh * Math.abs(Math.sin(t * 10)) : -0.15 + 0.3 * lunge, tail: sitU * 0.6, mood: crash ? (laugh ? "laugh" : "shock") : t < E.dogT ? (fd ? "mad" : "calm") : "calm", jump: laugh * 0.05 * Math.abs(Math.sin(t * 10)) }, t));
  }
  // Brick arrives sweaty, flip, heads, runs to the trail
  if (t > E.sweaty - 0.6 && early) {
    const fb = flipOf("brick", "base", t);
    const runOff = ss(E.trH + 0.3, E.trH + 2.2, t);
    const from: [number, number] = [-0.6, 3.6];
    let pb: Pose;
    if (t < E.trH + 0.3) {
      const arrive = ss(E.sweaty - 0.6, E.sweaty + 0.2, t);
      pb = arrive < 1 ? running("brick", from[0] + 2 * (1 - arrive), from[1] + 4 * (1 - arrive), Math.PI + 0.3, t) : stand("brick", from[0], from[1], -0.5);
      if (arrive >= 1) pb = { ...pb, pitch: 0.45 + 0.05 * Math.sin(t * 6), armL: 0.6, armR: 0.6, headPitch: -0.35, bob: -0.02 * Math.abs(Math.sin(t * 6)) };
      pb = flipping(pb, t, fb);
    } else {
      pb = running("brick", lerp(from[0], BASE.trail[0], runOff), lerp(from[1], BASE.trail[1], runOff), yawTo(from, BASE.trail), t, baseY(lerp(from[1], BASE.trail[1], runOff)));
    }
    out.push(fin("brick", pb, em(t, "sad", [[E.trFlip, "curious"], [E.trH, "sly"]]), t, [E.trH], { sweat: 1 }));
  }
  // the chairlift guy at his control panel
  {
    const f = flipOf("operator", "base", t);
    let po = stand("operator", BASE.booth[0] - 0.15, BASE.booth[1] + 0.1, 0.15);
    const crash = t > E.crash;
    if (crash) po = stand("operator", CROWD_SPOTS[12][0], CROWD_SPOTS[12][1], yawTo(CROWD_SPOTS[12], BASE.truck));
    else {
      po = { ...po, armR: po.armR + 0.9, outR: po.outR - 0.1 };
      po = flipping(po, t, f);
      if (t > E.opT && t < E.op2Flip) po = { ...po, outL: po.outL + 0.6 * windup(t, E.opT + 0.1, 0.4) * (1 - ss(E.opT + 1.4, E.opT + 1.9, t)), outR: po.outR + 0.6 * windup(t, E.opT + 0.1, 0.4) * (1 - ss(E.opT + 1.4, E.opT + 1.9, t)), headYaw: po.headYaw + 0.2 };
      if (t > E.op2H) po = { ...po, armR: po.armR + 0.9 * windup(t, E.op2H + 0.05, 0.4), pitch: po.pitch + 0.12 * windup(t, E.op2H + 0.05, 0.4) };
    }
    if (crash && t > E.laugh) po = laughing(po, t, 9);
    out.push(fin("operator", po, em(t, "happy", [[E.opT, "sad"], [E.op2H, "joy"], [E.crash, "shock"], [E.laugh, "joy"]]), t, [E.opT, E.op2H, E.crash]));
  }
  // the town at the base: watching the big screen (the peak), then the crash, the stare, the silence, the laugh
  if (t > E.tv - 0.5) {
    const crash = t > E.crash - 0.2;
    const who = ["mom", "dad", "mayor", "driver", ...EXTRAS.slice(0, 10)];
    who.forEach((w, i) => {
      const spot = CROWD_SPOTS[[5, 6, 9, 10, 0, 1, 2, 4, 7, 8, 11, 13, 14, 15][i]];
      const look = crash ? BASE.truck : BASE.van;
      let p = stand(w, spot[0], spot[1], yawTo(spot, look as [number, number]));
      const e0 = em(t, "curious", [[E.grabT, "shock"], [E.bGrabH, "curious"], [E.crash, "shock"], [E.silence, "curious"], [E.laugh, "joy"]]);
      if (t > E.crash - 0.2 && t < E.laugh) p = gasp(p, t, E.crash + 0.05 * (i % 4), 0.8 * (1 - ss(E.silence - 0.3, E.silence, t)));
      if (t > E.laugh) p = laughing(p, t, i, 0.9 + 0.2 * (i % 3) / 2);
      if (w === "mom" || w === "dad") p = { ...p, headPitch: p.headPitch - 0.1 };
      const react = [E.crash + 0.04 * (i % 4)];
      if (w === "mom") react.push(E.sMom);
      if (w === "dad") react.push(E.sDad);
      if (w === "mayor") react.push(E.sMayor);
      if (w === "driver") react.push(E.sIce);
      out.push(fin(w, p, e0, t, react));
    });
  }
  // Brick: tumbling in from the slope, then upside down in the truck's roof, legs kicking
  if (t > E.bottom - 0.2) {
    const k = ss(E.bottom - 0.2, E.crash, t);
    const zs = lerp(-16, BASE.truck[1], k), x = lerp(BASE.truck[0] - 0.6, BASE.truck[0], k);
    if (t < E.crash) {
      const pb = running("brick", x, zs, 0, t, baseY(zs) + 0.5 + 0.6 * Math.abs(Math.sin(t * 7)), 4, 0.6);
      out.push(fin("brick", { ...pb, armL: 2.4, armR: 2.6, outL: 0.6, outR: 0.6 }, "shock", t, [], { spin: [t * 11, 0, 0.3 * Math.sin(t * 3)] }));
    } else {
      const kick = Math.sin(t * 9);
      const pb = stand("brick", BASE.truck[0], BASE.truck[1] + 0.55, 0, { legL: 0.35 * kick, legR: -0.35 * kick, armL: 2.4, armR: 2.4, outL: 0.6, outR: 0.6 }, 0);
      // flipped upside down about the hips: the hips sit just above the roof hole
      out.push(fin("brick", { ...pb, y: 2.5 + 0.03 * Math.abs(Math.sin(t * 9)) }, "shock", t, [], { spin: [Math.PI, 0, 0.12 * Math.sin(t * 2)], held: "goldcoin" }));
    }
  }
  return out;
};
/** the base-set chair Milo rides */
export const baseChair = (t: number): V3 | null => {
  if (t > E.sweaty + 6 || t < E.base - 1) return null;
  return baseCable(liftZBase(t));
};

// ------------------------------------------------------------------ SLOPE (the chairlift ride, Brick's trail, the tumble)
/** Milo's chair z on the slope: moves, stops (tails), moves again (heads) */
export const chairZ = (t: number) => {
  const v = 1.15;
  const z0 = 4.5, t0 = E.up - 0.3;
  const zStop = z0 - v * (E.opT + 0.25 - t0);
  if (t < E.opT + 0.25) return z0 - v * (t - t0);
  if (t < E.op2H + 0.35) return zStop;
  return zStop - 1.6 * (t - E.op2H - 0.35);
};
/** chair swing [about x (fore-aft), about z (sideways)]: the goat's bonk (sideways), the sudden stop and start (fore-aft) */
export const chairSwing = (t: number): [number, number] => {
  const d = (t0: number, amp: number, f: number) => (t > t0 ? amp * Math.exp(-(t - t0) * 1.6) * Math.sin((t - t0) * f) : 0);
  return [d(E.opT + 0.25, -0.16, 5.5) + d(E.op2H + 0.35, 0.12, 5.5), d(E.bonk, 0.32, 4.8)];
};
export const slopeGrip = (z: number): V3 => [0, slopeY(z) + CABLE_H, z];
/** Brick on the trail below the cable */
const brickTrailZ = (t: number) => 3 - 1.05 * (t - (E.trH + 1.2));
/** the tumble path: x, z by time (bonks off the goat, clangs off a tower pole) */
export const tumbleXZ = (t: number): [number, number] => {
  const k: [number, number, number][] = [[E.down - 0.2, 0.4, -26], [E.bonk2, GOAT_ROCK.x - 0.35, GOAT_ROCK.z - 0.5], [E.clang, -1.05, TOWERS[0] - 0.3], [E.tEnd + 0.3, -0.3, 9]];
  if (t <= k[0][0]) return [k[0][1], k[0][2]];
  for (let i = 0; i + 1 < k.length; i++) if (t <= k[i + 1][0]) { const u = (t - k[i][0]) / (k[i + 1][0] - k[i][0]); return [lerp(k[i][1], k[i + 1][1], u), lerp(k[i][2], k[i + 1][2], u)]; }
  return [k[3][1], k[3][2]];
};
const slope = (t: number): ActorState[] => {
  const out: ActorState[] = [];
  const tumble = t > E.down - 0.4;
  if (!tumble) {
    // Milo seated on the chair
    const z = chairZ(t);
    const g = slopeGrip(z);
    const sw = chairSwing(t);
    const seatY = g[1] - SEAT_DROP + 0.12 - 0.15 * Math.abs(sw[1]);
    let pm = sit(g[0] + Math.sin(sw[1]) * 2.2, z - 0.07 - Math.sin(sw[0]) * 2.2, Math.PI, { y: seatY + 0.02 });
    pm = { ...pm, legL: 1.25 + 0.15 * Math.sin(t * 4.2), legR: 1.25 + 0.15 * Math.sin(t * 4.2 + 2), armL: 1.05, armR: 1.05, outL: 0.25, outR: 0.25, pitch: -0.08, sway: -sw[1] * 0.8 };
    if (t > E.go - 0.1) pm = armsUp(pm, t, E.go - 0.1, 0.8);
    if (t > E.below && t < E.op2Flip) pm = { ...pm, headPitch: pm.headPitch + 0.45, pitch: pm.pitch + 0.1 };
    if (t > E.bonk && t < E.bonk + 0.9) pm = gasp(pm, t, E.bonk, 0.7 * (1 - ss(E.bonk + 0.5, E.bonk + 0.9, t)));
    out.push(fin("milo", pm, em(t, "joy", [[E.goatFlip, "curious"], [E.bonk, "shock"], [E.opFlip, "curious"], [E.stopped, "shock"], [E.sun, "sad"], [E.closer, "shock"], [E.go, "joy"]]), t, [E.bonk, E.stopped, E.closer, E.go]));
    // the goat on its rock: flip, heads, a hop and a headbutt on "Bonk"
    const gy = slopeY(GOAT_ROCK.z) + GOAT_ROCK.h;
    const hop = t > E.bonk - 0.35 && t < E.bonk + 0.5 ? Math.sin(Math.PI * clamp((t - E.bonk + 0.35) / 0.85)) * 0.9 : 0;
    const lunge = t > E.bonk - 0.35 && t < E.bonk + 0.5 ? Math.sin(Math.PI * clamp((t - E.bonk + 0.35) / 0.85)) * 0.75 : 0;
    out.push(animal("goat", { x: GOAT_ROCK.x - lunge, y: gy, z: GOAT_ROCK.z, yaw: -Math.PI / 2 + 0.35, sit: 0, run: 0, head: t > E.goatH ? 0.35 * windup(t, E.goatH, 0.4) : -0.1, tail: 0.2, jump: hop, mood: t > E.goatFlip && t < E.bonk + 1 ? "mad" : "calm" }, t));
    // Brick jogging up the zig-zag trail, huffing
    if (t > E.trH) {
      const zb = brickTrailZ(t), xb = trailX(zb);
      const dz = -0.2, dx = trailX(zb - 0.2) - xb;
      out.push(fin("brick", running("brick", xb, zb, Math.atan2(dx, dz), t, slopeY(zb), 2.4, 0.6), em(t, "sly", [[E.closer, "joy"]]), t, [E.closer], { sweat: 1 }));
    }
  } else {
    // the tumble: Brick rolls head over heels down the slope
    const [x, z] = tumbleXZ(t);
    const pb = stand("brick", x, z, 0, { armL: 2.2 + 0.5 * Math.sin(t * 13), armR: 2.4 + 0.5 * Math.cos(t * 11), outL: 0.7, outR: 0.7, legL: 0.6 * Math.sin(t * 10), legR: -0.6 * Math.sin(t * 10) }, slopeY(z) + 0.55 + 0.35 * Math.abs(Math.sin(t * 6)) + 1.3 * Math.exp(-Math.pow((t - E.bonk2) / 0.3, 2)));
    out.push(fin("brick", pb, "shock", t, [E.bonk2, E.clang], { spin: [t * 9.5, 0, 0.35 * Math.sin(t * 2.7)], held: "goldcoin", glow: 0.6 }));
    const knocked = t > E.bonk2 ? ss(E.bonk2, E.bonk2 + 0.25, t) : 0;
    const gy = slopeY(GOAT_ROCK.z) + GOAT_ROCK.h;
    out.push(animal("goat", { x: GOAT_ROCK.x + 0.3 * knocked, y: gy, z: GOAT_ROCK.z, yaw: 0.2, sit: 0, run: 0, head: -0.1, tail: 0.2, jump: t > E.bonk2 && t < E.bonk2 + 0.8 ? 0.7 * Math.sin(Math.PI * (t - E.bonk2) / 0.8) : 0, roll: t > E.bonk2 && t < E.bonk2 + 0.8 ? 2 * Math.PI * ss(E.bonk2, E.bonk2 + 0.8, t) : 0, mood: t > E.bonk2 ? "shock" : "calm" }, t));
  }
  return out;
};
/** every chair on the cable (Milo's and empty ones), spaced 9 m */
export const slopeChairs = (t: number): V3[] => {
  if (t > E.down - 0.4) return [-1, 0, 1, 2, 3, 4].map((k) => slopeGrip(-4 - 9 * k + ((t * 1.1) % 9)));
  const z = chairZ(t);
  return [-2, -1, 0, 1, 2, 3, 4].map((k) => slopeGrip(z - 9 * k));
};

// ------------------------------------------------------------------ PEAK (the top .. the tumble; the ending)
const MI_AT: [number, number] = [0.95, -0.1];
const BR_AT: [number, number] = [-0.95, -0.1];
const COIN_AT: V3 = [PEAK.rock[0], 0.62 + 0.17, PEAK.rock[1]];
export const coinOnRock = (t: number): V3 | null => (t < E.bGrabH + 0.15 ? COIN_AT : null);
const peak = (t: number): ActorState[] => {
  const out: ActorState[] = [];
  const ending = t > E.andMe - 0.5;
  // Milo
  {
    let pm: Pose;
    const yawRock = yawTo(MI_AT, [PEAK.rock[0], PEAK.rock[1]]);
    if (ending) {
      const spot: [number, number] = [0.2, PEAK.edge - 1.1];
      pm = stand("milo", spot[0], spot[1], lerp(0, 0.15, ss(E.turns, E.turns + 0.4, t)), { headPitch: 0.5 * ss(E.looked, E.looked + 0.4, t) * (1 - ss(E.smiled, E.smiled + 0.5, t)) });
      if (t > E.turns) pm = { ...pm, armR: pm.armR + 0.3 * windup(t, E.turns, 0.4) };
    } else if (t < E.exact) {
      const u = ss(E.top - 0.4, E.exact - 0.05, t);
      pm = running("milo", lerp(5.2, MI_AT[0], u), lerp(-1.2, MI_AT[1], u), lerp(-Math.PI / 2, yawRock, ss(E.exact - 0.6, E.exact, t)), t, 0, 2.6 * (1 - u * u) + 0.01, 0.75 * (1 - u * u));
    } else {
      pm = stand("milo", MI_AT[0], MI_AT[1], yawRock + 0.35);
      const fm = flipOf("milo", "peak", t);
      // reach for the coin; tails: the hand stops and drops
      const reach = windup(t, E.grabFlip - 0.25, 0.5) * (1 - ss(E.grabT + 0.15, E.grabT + 0.5, t));
      pm = { ...pm, armL: pm.armL + 1.35 * reach, pitch: pm.pitch + 0.2 * reach };
      pm = flipping(pm, t, fm);
      if (t > E.no1 && t < E.bGrabFlip) pm = { ...pm, headYaw: pm.headYaw + 0.5 * Math.sin((t - E.no1) * 9), pitch: pm.pitch + 0.1 };
      if (t > E.no3 - 0.1 && t < E.bGrabFlip + 0.5) pm = { ...pm, headPitch: pm.headPitch - 0.5 * windup(t, E.no3 - 0.1, 0.4) * (1 - ss(E.bGrabFlip, E.bGrabFlip + 0.4, t)), armL: pm.armL + 0.3, armR: pm.armR + 0.3, outL: pm.outL + 0.4, outR: pm.outR + 0.4 };
      if (t > E.bGrabH) pm = slump(pm, t, E.bGrabH, 0.7 * (1 - ss(E.grabbed - 0.3, E.grabbed, t)));
      // the hug: Brick wraps him up; Milo's arms pinned
      const hug = ss(E.grabbed - 0.1, E.grabbed + 0.25, t) * (1 - ss(E.tumThink - 0.1, E.tumThink + 0.4, t));
      pm = { ...pm, yaw: lerp(pm.yaw, -Math.PI / 2 - 0.25, hug), armL: lerp(pm.armL, 1.3, hug), armR: lerp(pm.armR, 1.3, hug), outL: pm.outL - 0.45 * hug, outR: pm.outR - 0.45 * hug, sway: (pm.sway ?? 0) - 0.1 * hug * Math.sin(t * 7) };
      if (t > E.know - 0.1 && t < E.know + 1.0) pm = { ...pm, outL: pm.outL + 0.6 * windup(t, E.know - 0.1, 0.3), outR: pm.outR + 0.6 * windup(t, E.know - 0.1, 0.3) };
      if (t > E.tumH) pm = gasp(pm, t, E.tumH + 0.2, 1);
    }
    const emM = em(t, "joy", [[E.exact, "shock"], [E.there, "love"], [E.grabFlip, "curious"], [E.grabT, "shock"], [E.no1, "sad"], [E.bGrabH, "sad"], [E.grabbed, "shock"], [E.know, "curious"], [E.tumH, "shock"], [E.andMe - 0.5, "happy"], [E.smiled, "joy"]]);
    out.push(fin("milo", pm, emM, t, [E.exact, E.grabT, E.no3, E.grabbed, E.know, E.smiled, E.turns]));
  }
  // Brick (gone after he tumbles off)
  if (t < E.tumH + 1.2) {
    let pb: Pose;
    const yawRock = yawTo(BR_AT, [PEAK.rock[0], PEAK.rock[1]]);
    if (t < E.exact) {
      const u = ss(E.top - 0.4, E.exact - 0.05, t);
      pb = running("brick", lerp(-5.4, BR_AT[0], u), lerp(-2.4, BR_AT[1], u), lerp(Math.PI / 2, yawRock, ss(E.exact - 0.6, E.exact, t)), t, 0, 2.6 * (1 - u * u) + 0.01, 0.75 * (1 - u * u));
    } else {
      pb = stand("brick", BR_AT[0], BR_AT[1], yawRock - 0.35);
      const f = flipOf("brick", "peak", t);
      const grab = windup(t, E.bGrabFlip + 0.3, 0.5) * (1 - ss(E.bGrabH + 0.2, E.bGrabH + 0.45, t));
      pb = { ...pb, armR: pb.armR + 1.4 * grab, pitch: pb.pitch + 0.2 * grab };
      pb = flipping(pb, t, f && !f.gold ? f : undefined);
      // "Heads forever, baby!": the coin held high
      const high = windup(t, E.baby - 0.1, 0.45) * (1 - ss(E.pops, E.pops + 0.5, t));
      pb = { ...pb, armR: pb.armR + 2.6 * high, headPitch: pb.headPitch - 0.25 * high };
      // the hug: steps to Milo and wraps him up
      const hug = ss(E.grabbed - 0.1, E.grabbed + 0.25, t) * (1 - ss(E.tumThink - 0.1, E.tumThink + 0.4, t));
      const hugAt: [number, number] = [MI_AT[0] - 0.62, MI_AT[1] + 0.05];
      pb = { ...pb, x: lerp(pb.x, hugAt[0], hug), z: lerp(pb.z, hugAt[1], hug), yaw: lerp(pb.yaw, Math.PI / 2 - 0.25, hug), armL: pb.armL + 1.35 * hug, armR: pb.armR + 1.35 * hug, outL: pb.outL - 0.5 * hug, outR: pb.outR - 0.5 * hug, sway: (pb.sway ?? 0) + 0.12 * hug * Math.sin(t * 7) };
      // "Don't think about tumbling down the mountain": backs toward the edge, heads -> over he goes
      const back = ss(E.tumThink, E.tumH, t);
      const hu1 = ss(E.grabbed - 0.1, E.grabbed + 0.25, t), hu2 = ss(E.tumThink - 0.1, E.tumThink + 0.4, t);
      const moving = Math.max(Math.sin(Math.PI * hu1), Math.sin(Math.PI * hu2), Math.sin(Math.PI * back));
      if (moving > 0.01) { const sw = 0.6 * moving * Math.sin(t * 13); pb = { ...pb, legL: pb.legL + sw, legR: pb.legR - sw, bob: (pb.bob ?? 0) - 0.02 * moving * Math.abs(Math.cos(t * 13)) }; }
      if (back > 0) pb = { ...pb, x: lerp(pb.x, -0.4, back), z: lerp(pb.z, PEAK.edge - 0.7, back), yaw: lerp(pb.yaw, yawTo([pb.x, pb.z], [-0.4, PEAK.edge - 0.7]), Math.min(1, back * 4)), headYaw: pb.headYaw + 0.4 * Math.sin(t * 5) * back };
      if (t > E.tumH + 0.15) {
        const u = ss(E.tumH + 0.15, E.tumH + 1.1, t);
        pb = { ...pb, z: pb.z + 2.2 * u, y: pb.y + peakY(pb.z + 2.2 * u) + 0.3 * Math.sin(Math.PI * u), armL: 2.6, armR: 2.6, outL: 0.6, outR: 0.6 };
        out.push(fin("brick", pb, "shock", t, [E.tumH], { held: "goldcoin", glow: 1, spin: [-u * 5, 0, 0] }));
        return out.concat(peakRest(t));
      }
    }
    const emB = em(t, "sly", [[E.exact, "shock"], [E.there, "love"], [E.grabT, "sly"], [E.bGrabH, "joy"], [E.but, "sly"], [E.hugThink, "curious"], [E.grabbed, "love"], [E.why, "shock"], [E.tumThink, "curious"], [E.dont, "shock"]]);
    out.push(fin("brick", pb, emB, t, [E.exact, E.bGrabH, E.baby, E.hugH, E.why, E.tumH], { held: t > E.bGrabH + 0.15 ? "goldcoin" : undefined, glow: t > E.bGrabH + 0.15 ? 1 : 0, sweat: t < E.there ? 1 : 0 }));
  }
  return out.concat(peakRest(t));
};
const peakRest = (_t: number): ActorState[] => [];
/** the news drone filming the summit */
export const peakDrone = (t: number): V3 => [2.6 + 0.3 * Math.sin(t * 0.7), 2.6 + 0.15 * Math.sin(t * 1.3), 2.4];

// ------------------------------------------------------------------ dispatch
export const stage = (set: string, t: number): ActorState[] => {
  if (set === "home") return home(t);
  if (set === "news") return news(t);
  if (set === "street") return street(t);
  if (set === "base") return base_(t);
  if (set === "slope") return slope(t);
  if (set === "peak") return peak(t);
  throw new Error(`no set ${set}`);
};
export const HIP = (s: number) => (SPEC.leg.h * U) * s;
