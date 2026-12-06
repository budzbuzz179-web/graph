// Staging for "My AI Can't Lie": who stands where in each set, their faces, their bots' screens, every move anchored to
// a WORD of the voice-over (WORDS from plan.gen.ts), so a new take re-times everything. Pure functions of t.
import * as THREE from "three";
import { WORDS } from "../plan.gen";
import { L, SPEC, U, clamp, lerp, ss } from "../blocky/motion";
import type { Emotion, Pose, V3 } from "../blocky/motion";
import { base, facePoint, sit, walk, yawTo } from "../library/characters";
import { act, reactPop, windup } from "../library/acting";
import type { Screen } from "./AIBot";
import { member } from "./cast";
import { CLASS, GYM, HOME } from "./sets";

// ------------------------------------------------------------------ word times
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9'-]/g, "");
/** onset (or end) of the nth occurrence of `word` in line `turn` */
export const W = (turn: number, word: string, nth = 1, end = false) => {
  let k = 0;
  for (const [w, a, b, tr] of WORDS) if (tr === turn && norm(w) === norm(word) && ++k === nth) return end ? b : a;
  throw new Error(`word not found: ${turn} ${word} #${nth}`);
};
const lineEnd = (turn: number) => Math.max(...WORDS.filter((w) => w[3] === turn).map((w) => w[2]));
const lineStart = (turn: number) => Math.min(...WORDS.filter((w) => w[3] === turn).map((w) => w[1]));

/** step function: base value, then [t0, v] in order */
const at = <T,>(t: number, b: T, beats: [number, T][]): T => {
  let v = b;
  for (const [t0, x] of beats) if (t >= t0) v = x;
  return v;
};
const inR = (t: number, r: [number, number][]) => r.some(([a, b]) => t >= a && t < b);

// ------------------------------------------------------------------ key times
export const E = {
  boxOpen: W(4, "box"), cheap: W(4, "cheapest"), dented: W(4, "Dented"), named: W(4, "named"),
  glitched: W(5, "glitched"), tuna: W(6, "tuna"), yells: W(6, "yells"), breath: W(6, "breath"),
  scared: W(7, "scared"), throwT: W(7, "Then"), hit: W(7, "hits"), laugh1: W(8, "Everybody"), sitUp: W(8, "It"),
  gold: W(8, "gold"), roast: W(8, "Nice"),
  nia: W(9, "Nia"), fancy: W(9, "fanciest"), ask: W(10, "ask"), busy1: W(10, "busy"), busy2: W(10, "busy", 2), busy3: W(10, "busy", 3),
  vote: W(11, "Then"), pizza: W(12, "pizza"), slide: W(12, "slide"), cried: W(12, "People"), faint: W(12, "passed"),
  turn: W(13, "Then"), walk: W(13, "didn't"), signed: W(13, "signed"), podium: W(14, "Before"), pSay: W(14, "I", 2), miss: W(14, "miss"),
  silence: W(15, "Silence"), L: W(15, "L"), laugh2: W(15, "And"), niaStare: W(15, "Nia"),
  sneeze: W(16, "sneezed"), spark: W(16, "A"), zap: W(16, "Zap"), bounce: W(17, "bounced"), hitDex: W(17, "hit"), hitNia: W(17, "AI"), allHit: W(17, "room"),
  allTalk: W(18, "Every"), principal: W(19, "I"), nlight: W(19, "night-light"), meat: W(20, "mystery"), more: W(20, "more"), cupcake: W(21, "ate"),
  stood: W(22, "stood"), glasses: W(22, "took"), dexSleeps: W(22, "Dex"), teddy: W(22, "teddy"), snuggles: W(22, "Snuggles"), gasp: W(23, "gasped"),
  flash: W(24, "flashing"), never: W(24, "never"), yes: W(24, "yes"), changed: W(24, "changed"), cool: W(24, "cool"),
  niaLook: W(25, "looked"), missed: W(25, "I"), turnDex: W(26, "turned"), please: W(26, "Please"), likeHim: W(26, "him"),
  chair: W(27, "stood"), kaiYell: W(27, "yelled"), fluffy: W(27, "Captain"), niaYell: W(28, "yelled"), gerald: W(29, "yelled"),
  chaos: W(30, "started"), dexLaugh: W(30, "laughed"), snort: W(30, "snorted"), all: W(30, "everyone"), incl: W(30, "Including"),
  won: W(31, "won"), president: W(31, "president"), rule: W(32, "rule"), forever: W(32, "Forever"), teethSay: W(33, "Kai"), teeth: W(33, "teeth"),
};
export const END = WORDS[WORDS.length - 1][2] + 0.6;

// ------------------------------------------------------------------ actor state
export type BotState = { screen: Screen; talk: boolean; glasses?: number; hop?: number; glow?: number; yaw?: number; squash?: number };
export type ActorState = { who: string; pose: Pose; emotion: Emotion; blink: boolean; s: number; bot?: BotState; held?: "ball"; seed: number };

const stand = (who: string, x: number, z: number, yaw: number, o: Partial<Pose> = {}, y0 = 0): Pose => {
  const m = member(who);
  const p = base(x, z, yaw, m.s, o);
  return { ...p, y: p.y + y0 };
};
/** a laugh: the upper body shakes, head tips back, a hand on the belly */
const laughing = (p: Pose, t: number, seed: number, amt = 1): Pose => ({
  ...p,
  bob: (p.bob ?? 0) - amt * 0.012 * Math.abs(Math.sin(t * 15 + seed)),
  headPitch: p.headPitch - amt * (0.2 + 0.06 * Math.sin(t * 15 + seed)),
  pitch: p.pitch - amt * 0.05,
  armL: p.armL + amt * 0.5, outL: p.outL + amt * 0.1,
});
/** both arms up (cheer / yell), with wind-up and overshoot from t0 */
const armsUp = (p: Pose, t: number, t0: number, k = 1): Pose => {
  const u = windup(t, t0, 0.5) * k;
  return { ...p, armL: p.armL + 2.6 * u, armR: p.armR + 2.6 * u, outL: p.outL + 0.35 * u, outR: p.outR + 0.35 * u, headPitch: p.headPitch - 0.15 * u };
};
/** gasp: lean back and hands up near the face */
const gasp = (p: Pose, t: number, t0: number): Pose => {
  const u = windup(t, t0, 0.35);
  return { ...p, pitch: p.pitch - 0.12 * u, armL: p.armL + 1.7 * u, armR: p.armR + 1.7 * u, outL: p.outL - 0.15 * u, outR: p.outR - 0.15 * u, headPitch: p.headPitch - 0.1 * u };
};
/** lying on the back (pitch -1.5 about the hips), arms out */
const fallBack = (p: Pose, t: number, t0: number, s: number): Pose => {
  const u = clamp((t - t0) / 0.45);
  const e = u * u * (3 - 2 * u);
  const bounce = t > t0 + 0.45 ? 0.04 * Math.exp(-(t - t0 - 0.45) * 8) * Math.abs(Math.sin((t - t0 - 0.45) * 18)) : 0;
  return { ...p, pitch: -1.5 * e, y: lerp(p.y, 0.15 * s, e) + bounce, outL: p.outL + 1.0 * e, outR: p.outR + 1.0 * e, armL: p.armL + 0.6 * e, armR: p.armR + 0.6 * e, legL: p.legL + 0.4 * e, legR: p.legR - 0.1 * e };
};

/** finish one actor: the acting kit's idle + blinks + head pops on its reaction words */
const fin = (who: string, pose: Pose, emotion: Emotion, t: number, reactions: number[], bot?: BotState, held?: "ball"): ActorState => {
  const m = member(who);
  const a = act(pose, t, m.seed, reactions);
  return { who, pose: a.pose, emotion, blink: a.blink, s: m.s, bot, held, seed: m.seed };
};
const talkBot = (t: number, r: [number, number][], scr: Screen = "eyes", extra: Partial<BotState> = {}): BotState => ({ screen: scr, talk: inR(t, r), ...extra });

// ------------------------------------------------------------------ sets
const classroom = (t: number): ActorState[] => {
  const late = t > 19;
  const kids = ["kid1", "kai", "kid2", "kid3", "kid4", "kid5", "kid6", "kid7"];
  const out: ActorState[] = [];
  kids.forEach((who, i) => {
    const x = CLASS.cols[i % 4];
    const z = CLASS.rows[Math.floor(i / 4)];
    let p = stand(who, x, z, Math.PI + (i % 2 ? 0.08 : -0.08));
    let em: Emotion = "happy";
    let scr: Screen = "eyes";
    let talk = false;
    const sd = member(who).seed;
    // hook: every bot talks or types for its kid in turns; the kids keep their mouths shut
    if (!late) {
      talk = Math.sin(t * 1.7 + sd * 2.1) > 0.1;
      scr = Math.sin(t * 0.9 + sd) > 0.4 ? "typing" : "eyes";
      if (who === "kid2" && t > W(2, "answers") && t < W(2, "texts")) { scr = "check"; talk = true; }
      if (who === "kid3" && t > W(2, "texts") && t < W(2, "talks")) { scr = "typing"; talk = false; }
      if (who === "kid4" && t > W(2, "talks")) { scr = "heart"; talk = true; em = "love"; }
      if (who === "kid5" && t > W(2, "crush")) em = "joy";
      if (who === "kid4") p = { ...p, yaw: p.yaw + 0.9 * ss(W(2, "talks") - 0.3, W(2, "talks"), t) }; // turns to her crush
      if (who === "kid5") p = { ...p, yaw: p.yaw - 0.9 * ss(W(2, "talks") - 0.3, W(2, "talks"), t) };
    } else {
      // Pebble is glitched; the others answer perfectly; then "your breath smells like tuna!"
      talk = Math.sin(t * 1.5 + sd * 2.1) > 0.3 && t < E.yells;
      scr = t > W(5, "Every") && t < W(5, "Pebble", 2) ? "check" : "eyes";
      if (t > E.tuna + 0.2) { em = "joy"; p = laughing(p, t, sd, ss(E.tuna, E.tuna + 0.3, t)); }
    }
    if (who === "kai") {
      if (late) {
        scr = at<Screen>(t, "eyes", [[E.glitched, "glitch"], [W(5, "Every"), "eyes"], [W(5, "Pebble", 2), "eyes"], [E.tuna, "tuna"], [E.tuna + 1.2, "glitch"]]);
        talk = inR(t, [[E.glitched, E.glitched + 0.6], [W(5, "says", 2), W(5, "thinking", 1, true)], [E.yells, W(6, "tuna", 1, true)]]);
        em = at<Emotion>(t, "happy", [[W(5, "Pebble", 2), "curious"], [E.yells, "shock"], [E.tuna + 0.2, "shock"]]);
        // turns to his bot on "yells", hands up in panic on tuna
        p = { ...p, headYaw: p.headYaw + 0.5 * ss(E.yells, E.yells + 0.25, t) * (1 - ss(E.breath, E.breath + 0.3, t)) };
        if (t > E.tuna) p = gasp(p, t, E.tuna);
      } else {
        em = "happy";
      }
    }
    out.push(fin(who, p, em, t, who === "kai" ? [E.yells, E.tuna] : [E.tuna + 0.1 * (i % 3)], { screen: scr, talk }));
  });
  // Ms. Bun at the front; shock on "breath", a hand to her mouth on "tuna"
  let pb = stand("bun", CLASS.teacher[0] - 0.4, CLASS.teacher[1], 0.15);
  pb = { ...pb, armR: pb.armR + (t > E.breath ? 1.9 * windup(t, E.breath, 0.35) : 0.4 * Math.max(0, Math.sin(t * 2))) };
  out.push(fin("bun", pb, late ? at<Emotion>(t, "happy", [[E.breath, "shock"]]) : "curious", t, [E.breath], talkBot(t, [[W(2, "answers") - 0.3, W(2, "answers") + 0.4]], "eyes")));
  return out;
};

const home = (t: number): ActorState[] => {
  const party = t >= W(4, "So");
  const out: ActorState[] = [];
  // dad + mom: face each other while his bot apologizes; then turn to the table for the party
  const turnU = ss(W(4, "So") - 0.2, W(4, "So"), t);
  const pd = stand("dad", -0.85, 0.2, lerp(1.2, 0.45, turnU));
  const pm = stand("mom", 0.95, 0.25, lerp(-1.2, -0.45, turnU));
  out.push(fin("dad", { ...pd, headPitch: pd.headPitch + 0.12 * (1 - turnU) }, at<Emotion>(t, "happy", [[W(4, "cheapest"), "curious"], [E.named, "joy"]]), t, [W(3, "sorry"), E.cheap], talkBot(t, [[W(3, "His"), W(3, "him", 1, true)]], at<Screen>(t, "eyes", [[W(3, "sorry"), "sorry"], [W(4, "So"), "happy"]]))));
  out.push(fin("mom", pm, at<Emotion>(t, "happy", [[W(3, "mom"), "sly"], [W(4, "So"), "joy"], [E.cheap, "curious"], [E.named, "joy"]]), t, [W(3, "mom")], talkBot(t, [], "eyes")));
  if (party) {
    // Kai behind the table, facing the lens side (+z); reaches for the box on "opened"
    let pk = stand("kai", 0.1, 0.4, 0);
    const reach = windup(t, W(4, "opened") - 0.1, 0.4) * (1 - ss(E.boxOpen + 0.3, E.boxOpen + 0.7, t));
    pk = { ...pk, armL: pk.armL + 1.3 * reach, armR: pk.armR + 1.3 * reach, pitch: pk.pitch + 0.12 * reach, headPitch: pk.headPitch + 0.25 * (t > E.boxOpen ? 1 : 0) * (1 - ss(E.named, E.named + 0.3, t)) };
    if (t > E.named) pk = armsUp(pk, t, E.named + 0.25, 0.7);
    const em = at<Emotion>(t, "joy", [[E.cheap, "shock"], [E.dented, "sad"], [E.named, "joy"]]);
    const onShoulder = t >= E.named + 0.45;
    out.push(fin("kai", pk, em, t, [E.cheap, E.dented, E.named], onShoulder ? { screen: "happy", talk: false } : undefined));
  }
  return out;
};
/** Pebble before he rides Kai: pops up out of the box, then hops to Kai's shoulder on "named" */
export const pebbleFree = (t: number, kai?: ActorState): { p: V3; screen: Screen; hop: number } | null => {
  if (t < E.boxOpen || t >= E.named + 0.45) return null;
  const box: V3 = [0.25, HOME.tableH + 0.03 + 0.2, HOME.table[1] + 0.05];
  const rise = windup(t, E.boxOpen, 0.5);
  const p0: V3 = [box[0], HOME.tableH + 0.33 - 0.2 + 0.2 * rise, box[2]];
  if (t < E.named || !kai) return { p: p0, screen: t > E.dented ? "sad" : "eyes", hop: 0 };
  const u = clamp((t - E.named) / 0.45);
  const q = shoulderSeat(kai);
  return { p: [lerp(p0[0], q[0], u), lerp(p0[1], q[1], u) + 0.35 * Math.sin(Math.PI * u), lerp(p0[2], q[2], u)], screen: "happy", hop: 0 };
};

const DODGE = { kai: [-1.4, 0.8] as [number, number], dex: [1.7, 0.5] as [number, number] };
export const ballAt = (t: number, dex?: ActorState, kai?: ActorState): V3 | null => {
  if (t < E.throwT + 0.45 || t > E.hit + 1.2 || !dex || !kai) return null;
  const from: V3 = [DODGE.dex[0] - 0.3, 1.4, DODGE.dex[1] - 0.2];
  const to = facePoint(kai.pose, kai.s);
  const t0 = E.throwT + 0.45, t1 = E.hit;
  if (t <= t1) {
    const u = (t - t0) / (t1 - t0);
    return [lerp(from[0], to[0], u), lerp(from[1], to[1], u) + 0.25 * Math.sin(Math.PI * u), lerp(from[2], to[2], u)];
  }
  // bounce off the face, up and away
  const u = t - t1;
  return [to[0] + 1.4 * u, to[1] + 2.2 * u - 4.9 * u * u, to[2] + 0.6 * u];
};

const gym = (t: number): ActorState[] => {
  const out: ActorState[] = [];
  if (t < E.vote - 0.01) {
    // ---- dodgeball
    let pk = stand("kai", DODGE.kai[0], DODGE.kai[1], Math.PI / 2 - 0.1);
    if (t > E.scared) pk = { ...pk, pitch: pk.pitch - 0.08, armL: pk.armL + 1.4 * windup(t, E.scared, 0.3), armR: pk.armR + 1.4 * windup(t, E.scared, 0.3), outL: 0.3, outR: 0.3 };
    if (t > E.hit) pk = fallBack(pk, t, E.hit, member("kai").s);
    if (t > E.sitUp) pk = { ...sit(DODGE.kai[0] - 0.4, DODGE.kai[1], Math.PI / 2), armL: 0.3, armR: 0.3 + 0.2 * Math.sin(t * 3) };
    const ek = at<Emotion>(t, "curious", [[E.scared, "shock"], [E.hit, "shock"], [E.hit + 0.6, "sad"]]);
    out.push(fin("kai", pk, ek, t, [E.scared, E.hit, E.roast], talkBot(t, [[W(7, "screams"), W(7, "ball", 1, true)]], at<Screen>(t, "glitch", [[W(7, "Pebble"), "shock"], [E.hit, "glitch"]]))));
    // Dex: throws on "Then", laughs, then turns to Kai to roast
    let pdx = stand("dex", DODGE.dex[0], DODGE.dex[1], -Math.PI / 2 + 0.15);
    const thr = t < E.throwT + 0.9 ? windup(t, E.throwT, 0.6, 0.6, 0.15) : 1;
    pdx = { ...pdx, armR: pdx.armR + (t < E.throwT ? 0.6 : 0.6 + 1.6 * thr), twist: (pdx.twist ?? 0) - 0.35 * Math.sin(Math.PI * clamp((t - E.throwT) / 0.6)) };
    if (t > E.laugh1) pdx = laughing(pdx, t, 3, ss(E.laugh1, E.laugh1 + 0.3, t) * (1 - 0.7 * ss(E.gold - 0.3, E.gold, t)));
    out.push(fin("dex", pdx, at<Emotion>(t, "sly", [[E.laugh1, "joy"], [E.gold, "sly"]]), t, [E.laugh1, E.roast], talkBot(t, [[E.roast, W(8, "Kai", 1, true)]], at<Screen>(t, "eyes", [[E.gold, "eyes"], [E.roast, "L"]]), { glow: t > E.gold && t < E.gold + 0.8 ? 1.8 : 1 }), t < E.throwT + 0.45 ? "ball" : undefined));
    // kids around the court laugh after the hit
    const spots: [string, number, number][] = [["kid8", -2.6, -0.7], ["kid9", -2.7, 2.0], ["kid10", 2.6, -0.8], ["kid11", 2.9, 1.9], ["kid12", 0.2, -1.6], ["kid13", 0.3, 2.9]];
    spots.forEach(([w, x, z], i) => {
      let p = stand(w, x, z, yawTo([x, z], [0, 0.8]) + (i % 2 ? 0.2 : -0.2));
      const lt = E.laugh1 + 0.08 * i;
      if (t > lt) p = laughing(p, t, i, ss(lt, lt + 0.3, t));
      out.push(fin(w, p, t > lt ? "joy" : t > E.hit ? "shock" : "curious", t, [E.hit + 0.05 * i], talkBot(t, t > lt ? [[lt, lt + 3]] : [], t > lt ? "happy" : "eyes")));
    });
    return out;
  }
  // ---- assembly
  const glitchAt = (who: string, x: number, z: number) => E.zap + 0.9 + 0.12 * Math.hypot(x, z - 1) + (who === "dex" ? -1 : 0);
  const allGlitch = (t0: number) => t > t0 && t < E.won;
  const turnToDex = ss(E.turnDex, E.turnDex + 0.4, t) * (1 - ss(E.likeHim, E.likeHim + 0.4, t));
  const chaos = t > E.chaos;
  // crowd: 3 rows facing the stage
  let k = 0;
  const DEXSPOT: [number, number] = [2.4, 0.0];
  for (const [ri, z] of [0, 1.15, 2.3].entries()) {
    for (let ci = 0; ci < 9; ci++) {
      const x = -3.2 + ci * 0.8 + (ri % 2 ? 0.4 : 0);
      if (ri === 0 && (ci === 3 || ci === 5 || ci === 7)) continue; // Kai, Nia, Dex spots
      k++;
      if (k > 22) continue;
      const w = `kid${k}`;
      const sd = member(w).seed;
      let p = stand(w, x, z, Math.PI + 0.12 * Math.sin(sd * 3.1));
      // turn toward who is talking
      const lookAt = (tx: number, tz: number, u: number) => (p = { ...p, yaw: lerp(p.yaw, yawTo([x, z], [tx, tz]), u) });
      lookAt(4.2, -1.6, ss(E.meat - 0.8, E.meat - 0.4, t) * (1 - ss(E.cupcake - 0.8, E.cupcake - 0.4, t)));
      lookAt(-4.0, -1.5, ss(E.cupcake - 0.8, E.cupcake - 0.4, t) * (1 - ss(E.stood - 0.6, E.stood - 0.2, t)));
      lookAt(DEXSPOT[0], DEXSPOT[1], Math.max(ss(E.stood - 0.6, E.stood - 0.2, t) * (1 - ss(E.flash - 0.4, E.flash, t)), turnToDex));
      lookAt(0.8, 0, ss(E.flash - 0.4, E.flash, t) * (1 - ss(E.turnDex - 0.3, E.turnDex, t)));
      let em: Emotion = "happy";
      const r: number[] = [];
      if (t > E.pizza && t < E.turn) { em = t > E.cried ? "love" : "joy"; p = armsUp(p, t, E.pizza + 0.05 * (ci % 4), t > E.cried ? 0.5 : 0.8); }
      if (t > E.silence) em = "curious";
      if (t > E.laugh2 + 0.1 && t < E.sneeze) { em = "joy"; p = laughing(p, t, sd, ss(E.laugh2, E.laugh2 + 0.3, t)); r.push(E.laugh2); }
      if (t > E.zap) { em = "shock"; p = t < E.allTalk ? gasp(p, t, E.zap + 0.03 * ci) : p; r.push(E.zap); }
      if (t > E.more && t < E.cupcake) { em = "sad"; p = { ...p, pitch: p.pitch - 0.08 }; }
      if (t > E.cupcake && t < E.stood) em = "curious";
      if (t > E.gasp) { em = "shock"; p = gasp(p, t, E.gasp + 0.02 * ci); r.push(E.gasp); }
      if (t > E.niaLook) em = "love";
      if (t > E.turnDex && t < E.please) { em = "joy"; p = laughing(p, t, sd, turnToDex); }
      if (t > E.please) em = "sad";
      if (t > E.kaiYell) em = "curious";
      if (chaos) { em = "joy"; p = armsUp(p, t, E.chaos + 0.06 * ((ci + ri) % 5), 0.6 + 0.4 * Math.abs(Math.sin(t * 4 + sd))); p = { ...p, y: p.y + 0.05 * Math.abs(Math.sin(t * 7 + sd)) }; }
      if (t > E.all && t < E.won) p = laughing(p, t, sd, 0.8);
      const glitched = allGlitch(glitchAt(w, x, z));
      const bot: BotState = {
        screen: glitched ? (t > E.allTalk && Math.sin(t * 3 + sd) > 0.3 ? "zigzag" : "glitch") : chaos ? "teddy" : t > E.pizza && t < E.turn ? (ci % 2 ? "pizza" : "heart") : t > E.laugh2 && t < E.sneeze ? "L" : "eyes",
        talk: glitched ? Math.sin(t * 2.3 + sd) > 0 : (t > E.laugh2 && t < E.sneeze) || chaos,
      };
      if (t > E.won) { bot.screen = t > E.rule + 0.6 ? "zigzag" : "crown"; bot.talk = true; em = "joy"; p = armsUp(p, t, E.won + 0.04 * ci, 0.9); }
      out.push(fin(w, p, em, t, r, bot));
    }
  }
  // ---- Kai: crowd until his turn, then the podium, then the chair
  const sK = member("kai").s;
  let pk: Pose;
  if (t < E.walk) pk = stand("kai", -0.8, 0, Math.PI);
  else if (t < E.podium) {
    // walks up the aisle toward the stage
    pk = walk(-0.8, 0, Math.atan2(0.5, -2.3) + Math.PI * 0, t, E.walk, 0.9, sK);
    const d = Math.min(2.2, 0.9 * (t - E.walk));
    const dir = Math.atan2(0.8 * 0 + 0.5, -2.2);
    pk = { ...pk, x: -0.8 + Math.sin(dir) * d, z: 0 + Math.cos(dir) * d, yaw: dir };
  } else if (t < E.chair) pk = stand("kai", GYM.podium[0], GYM.podium[1], 0, {}, GYM.stageH);
  else {
    const u = windup(t, E.chair, 0.55, 0.15, 0.08);
    const x = lerp(GYM.podium[0], GYM.chair[0], clamp(u)), z = lerp(GYM.podium[1], GYM.chair[1], clamp(u));
    pk = stand("kai", x, z, 0, {}, GYM.stageH + 0.47 * clamp(u) + 0.25 * Math.sin(Math.PI * clamp((t - E.chair) / 0.55)));
  }
  let ek: Emotion = "happy";
  ek = at<Emotion>(t, "happy", [[E.vote, "curious"], [W(11, "Of"), "sly"], [E.pizza, "curious"], [E.turn, "shock"], [E.podium, "shock"], [E.pSay, "sad"], [E.L, "sad"], [E.sneeze, "shock"],
    [E.niaLook, "curious"], [E.missed, "love"], [E.turnDex, "curious"], [E.please, "sad"], [E.kaiYell, "joy"], [E.niaYell, "joy"], [E.won, "joy"], [E.teeth - 0.15, "shock"]]);
  if (t > E.kaiYell && t < E.niaYell) pk = armsUp(pk, t, E.kaiYell);
  if (t > E.chaos && t < E.teethSay) pk = armsUp(pk, t, E.chaos, 0.8 + 0.2 * Math.sin(t * 5));
  if (t > E.sneeze && t < E.zap + 0.5) pk = gasp(pk, t, E.sneeze + 0.1);
  if (t > E.teeth - 0.2) pk = { ...pk, armR: pk.armR + 2.2 * windup(t, E.teeth - 0.2, 0.35), outR: pk.outR - 0.25 * windup(t, E.teeth - 0.2, 0.35) }; // hand over his mouth
  if (t > E.miss - 0.3 && t < E.silence) pk = { ...pk, headPitch: pk.headPitch + 0.3 * ss(E.miss - 0.3, E.miss, t) };
  const sneezeSquash = t > E.sneeze - 0.35 && t < E.sneeze + 0.4 ? -0.05 * Math.sin(Math.PI * (t - E.sneeze + 0.35) / 0.35) * (t < E.sneeze ? 1 : -2) : 0;
  const kBot: BotState = {
    screen: at<Screen>(t, "eyes", [[E.signed, "check"], [E.podium, "eyes"], [E.miss, "sad"], [E.L, "sad"], [E.sneeze - 0.4, "shock"], [E.sneeze, "glitch"], [E.allTalk, "zigzag"], [E.fluffy - 0.4, "teddy"], [E.niaYell, "happy"], [E.won, "crown"], [E.rule, "president"], [E.forever, "zigzag"], [E.teethSay, "eyes"]]),
    talk: inR(t, [[E.signed - 0.2, E.signed + 0.5], [W(14, "said") + 0.2, W(14, "friend", 1, true)], [E.allTalk, E.principal], [E.fluffy - 0.3, W(27, "Pants", 1, true)], [E.rule - 0.2, W(32, "Forever", 1, true)], [E.teethSay, W(33, "days", 1, true)]]),
    hop: sneezeSquash + (t > E.won && t < E.won + 0.6 ? 0.08 * Math.sin(Math.PI * (t - E.won) / 0.6) : 0),
    glow: t > E.sneeze && t < E.zap + 0.3 ? 2.2 : 1,
    squash: t > E.sneeze - 0.4 && t < E.sneeze + 0.35 ? (t < E.sneeze ? -0.15 * Math.sin((Math.PI / 2) * (t - E.sneeze + 0.4) / 0.4) : 0.25 * Math.sin(Math.PI * (t - E.sneeze) / 0.35)) : 0,
  };
  out.push(fin("kai", pk, ek, t, [E.turn, E.podium, E.L, E.sneeze, E.zap, E.missed, E.kaiYell, E.won, E.teeth], kBot));
  // ---- Nia: front row; stands up on "looked"; yells "Steve!"
  let pn = stand("nia", 0.8, 0, Math.PI);
  pn = { ...pn, yaw: lerp(pn.yaw, yawTo([0.8, 0], [DEXSPOT[0], DEXSPOT[1]]), Math.max(turnToDex, ss(E.stood - 0.6, E.stood - 0.2, t) * (1 - ss(E.gasp + 0.2, E.gasp + 0.6, t)))) };
  if (t > E.niaLook) pn = { ...pn, headPitch: pn.headPitch - 0.18 };
  if (t > E.niaYell && t < E.gerald) pn = armsUp(pn, t, E.niaYell);
  if (t > E.chaos) pn = armsUp(pn, t, E.chaos, 0.9);
  const en = at<Emotion>(t, "happy", [[E.vote, "happy"], [E.cried, "joy"], [E.turn, "curious"], [E.miss, "sad"], [E.L, "sad"], [E.zap, "shock"], [E.flash, "shock"], [E.never, "sad"], [E.missed, "love"], [E.turnDex, "curious"], [E.niaYell, "joy"]]);
  out.push(fin("nia", pn, en, t, [E.miss, E.zap, E.flash, E.missed, E.niaYell], {
    screen: at<Screen>(t, "eyes", [[E.cried, "heart"], [E.turn, "eyes"], [E.hitNia, "glitch"], [E.flash, "glitch"], [E.never, "busy"], [E.yes, "check"], [E.changed, "sorry"], [E.cool, "sad"], [E.niaYell, "heart"], [E.won, "crown"], [E.rule + 0.6, "zigzag"]]),
    talk: inR(t, [[E.never - 0.3, W(24, "cool", 1, true)], [E.niaYell, W(28, "Steve", 1, true)]]),
    glow: t > E.flash && t < E.never ? 1.4 + 0.8 * Math.abs(Math.sin(t * 14)) : 1,
  }));
  // ---- Dex: on stage for his speech, then front row
  let pdx: Pose;
  if (t < E.turn) {
    pdx = stand("dex", GYM.podium[0], GYM.podium[1], 0, {}, GYM.stageH);
    pdx = { ...pdx, armR: pdx.armR + 1.5 * windup(t, E.pizza - 0.2, 0.45) * (1 - ss(E.slide - 0.3, E.slide, t)) };
    if (t > E.slide - 0.2) pdx = armsUp(pdx, t, E.slide - 0.2, 0.9);
  } else {
    pdx = stand("dex", DEXSPOT[0], DEXSPOT[1], Math.PI - 0.15);
    if (t > E.L) pdx = laughing(pdx, t, 5, ss(E.L, E.L + 0.3, t) * (1 - ss(E.sneeze - 0.3, E.sneeze, t)));
    if (t > E.dexSleeps && t < E.incl) pdx = { ...pdx, headPitch: pdx.headPitch + 0.22 * ss(E.snuggles, E.snuggles + 0.3, t), armL: pdx.armL + 1.6 * windup(t, E.snuggles, 0.35) * (1 - ss(E.chaos, E.chaos + 0.4, t)) };
    if (t > E.dexLaugh) pdx = laughing(pdx, t, 5, ss(E.dexLaugh, E.dexLaugh + 0.3, t));
    if (t > E.won) pdx = armsUp(pdx, t, E.won + 0.1, 0.9);
  }
  if (t > E.glasses - 0.1 && t < E.snuggles) pdx = { ...pdx, headYaw: pdx.headYaw + 0.55 * windup(t, E.glasses - 0.1, 0.35), headPitch: pdx.headPitch + 0.08 * windup(t, E.glasses - 0.1, 0.35) };
  const snortPop = reactPop(t, E.snort, 0.35);
  pdx = { ...pdx, headPitch: pdx.headPitch + snortPop };
  const edx = at<Emotion>(t, "sly", [[E.vote, "sly"], [E.pizza, "joy"], [E.turn, "sly"], [E.L, "joy"], [E.zap, "shock"], [E.stood, "curious"], [E.glasses + 0.2, "shock"], [E.glasses + 1.2, "curious"], [E.dexSleeps, "shock"], [E.snuggles, "sad"], [E.dexLaugh, "joy"]]);
  const dBot: BotState = {
    screen: at<Screen>(t, "eyes", [[E.pizza, "pizza"], [E.slide, "slide"], [E.cried, "eyes"], [E.L - 0.1, "L"], [E.laugh2 + 0.8, "eyes"], [E.hitDex, "glitch"], [E.stood + 0.25, "shock"], [E.glasses + 0.9, "eyes"], [E.teddy, "teddy"], [E.snuggles + 0.6, "glitch"], [E.please, "sad"], [E.likeHim + 0.3, "glitch"], [E.won, "crown"], [E.rule + 0.6, "zigzag"]]),
    talk: inR(t, [[W(12, "His"), W(12, "hallway", 1, true)], [E.L - 0.1, E.L + 0.4], [E.dexSleeps, W(22, "Snuggles", 1, true)], [E.please, W(26, "him", 1, true)]]),
    // the reveal: a slow lift with a dip first and a settle (0.75 s), then the flick off (0.35 s)
    glasses: t < E.glasses + 0.75 ? windup(t, E.glasses, 0.75, 0.25, 0.12) : 1 + clamp((t - E.glasses - 0.75) / 0.35),
    // stands up: crouch (squash) -> spring up past the top -> settle tall
    hop: t > E.stood && t < E.won ? 0.1 * windup(t, E.stood, 0.5, 0.35, 0.3) : 0,
    squash: t > E.stood - 0.05 && t < E.stood + 0.55 ? 0.22 * Math.sin(Math.PI * clamp((t - E.stood + 0.05) / 0.15)) * (t < E.stood + 0.1 ? 1 : 0) - 0.12 * Math.sin(Math.PI * clamp((t - E.stood - 0.1) / 0.45)) : 0,
  };
  out.push(fin("dex", pdx, edx, t, [E.pizza, E.L, E.zap, E.glasses + 0.2, E.dexSleeps, E.snuggles, E.dexLaugh, E.snort], dBot));
  // ---- the grown-ups with confessions
  let pp = stand("principal", -2.4, -4.4, 0.35, {}, GYM.stageH);
  if (t > E.gerald && t < E.won) pp = armsUp(pp, t, E.gerald, 0.9);
  out.push(fin("principal", pp, at<Emotion>(t, "happy", [[E.zap, "shock"], [E.nlight, "shock"], [E.nlight + 1, "sad"], [E.gerald, "joy"]]), t, [E.principal, E.nlight, E.gerald], {
    screen: at<Screen>(t, "eyes", [[E.zap + 1.0, "glitch"], [E.principal - 0.1, "nightlight"], [E.nlight + 0.9, "glitch"], [E.gerald, "teddy"], [E.won, "crown"]]),
    talk: inR(t, [[W(19, "yelled"), W(19, "night-light", 1, true)], [E.gerald, W(29, "Gerald", 1, true)]]),
  }));
  let pl = stand("lunch", 4.2, -1.6, -0.9);
  if (t > E.meat) pl = gasp(pl, t, E.meat + 0.3);
  out.push(fin("lunch", pl, at<Emotion>(t, "happy", [[E.zap, "shock"], [E.meat, "shock"], [E.more + 0.5, "sly"], [E.chaos, "joy"]]), t, [E.meat], {
    screen: at<Screen>(t, "eyes", [[E.zap + 1.2, "glitch"], [E.meat - 0.3, "meat"], [E.more + 0.8, "glitch"], [E.chaos, "teddy"], [E.won, "crown"]]),
    talk: inR(t, [[W(20, "yelled"), W(20, "mystery", 2, true)]]),
  }));
  // Ms. Bun faints on "passed out" and is back up for her cupcake confession
  let pb = stand("bun", -4.0, -1.5, 0.9);
  if (t > E.faint && t < E.sneeze) pb = fallBack(pb, t, E.faint, member("bun").s);
  if (t > E.cupcake) pb = { ...pb, armR: pb.armR + 1.8 * windup(t, E.cupcake, 0.3) };
  out.push(fin("bun", pb, at<Emotion>(t, "happy", [[E.cried, "love"], [E.faint, "joy"], [E.sneeze, "shock"], [E.cupcake, "sly"], [E.chaos, "joy"]]), t, [E.faint, E.cupcake], {
    screen: at<Screen>(t, "eyes", [[E.cried, "heart"], [E.zap + 1.1, "glitch"], [E.cupcake - 0.3, "cupcake"], [W(21, "cupcakes", 1, true) + 0.4, "glitch"], [E.chaos, "teddy"], [E.won, "crown"]]),
    talk: inR(t, [[W(21, "yelled"), W(21, "cupcakes", 1, true)]]),
  }));
  return out;
};

const hall = (t: number, yard: boolean): ActorState[] => {
  const K: [number, number] = yard ? [-0.6, 0.9] : [-0.1, 0.8];
  const N: [number, number] = yard ? [0.6, 0.35] : [1.2, -0.2];
  let pk = stand("kai", K[0], K[1], yawTo(K, N));
  let pn = stand("nia", N[0], N[1], yawTo(N, K) + 0.25);
  // Kai waves on "ask"; slumps a bit on each "busy"
  if (t > E.ask) pk = { ...pk, armR: pk.armR + 2.4 * windup(t, E.ask, 0.4) * (1 - ss(E.busy1, E.busy1 + 0.3, t)) };
  const slump = (t > E.busy1 ? 1 : 0) + (t > E.busy2 ? 1 : 0) + (t > E.busy3 ? 1 : 0);
  pk = { ...pk, headPitch: pk.headPitch + 0.07 * slump, pitch: pk.pitch + 0.02 * slump };
  // Nia nods YES (her head) while her AI says BUSY
  const nod = t > E.ask ? 0.12 * Math.max(0, Math.sin((t - E.ask) * 9)) : 0;
  pn = { ...pn, headPitch: pn.headPitch + nod };
  const ek = at<Emotion>(t, "happy", [[E.nia, "joy"], [W(9, "Then"), "curious"], [E.ask, "happy"], [E.busy1, "sad"]]);
  const en = at<Emotion>(t, "joy", [[W(9, "Then"), "happy"], [E.ask, "joy"]]);
  return [
    fin("kai", pk, ek, t, [E.nia, E.busy1, E.busy2, E.busy3], talkBot(t, [[E.ask - 0.2, W(10, "out", 1, true)]], at<Screen>(t, "eyes", [[E.busy1, "sad"]]))),
    fin("nia", pn, en, t, [E.ask], {
      screen: at<Screen>(t, "eyes", [[E.fancy, "happy"], [W(10, "her", 2), "typing"], [E.busy1 - 0.4, "busy"]]),
      talk: inR(t, [[W(10, "Nia", 1), W(10, "busy", 1, true)], [W(10, "Nia", 2), W(10, "busy", 2, true)], [W(10, "Nia", 3), W(10, "busy", 3, true)]]),
      glow: t > E.busy1 - 0.4 ? 1.5 : 1,
    }),
  ];
};

/** everyone in the set at time t */
export const stage = (set: string, t: number): ActorState[] =>
  set === "class" ? classroom(t) : set === "home" ? home(t) : set === "gym" ? gym(t) : set === "hall" ? hall(t, false) : hall(t, true);

// ------------------------------------------------------------------ world points
const M4 = () => new THREE.Matrix4();
/** world matrix of an actor's upper body (mirrors Blocky.tsx: T, yaw, scale, pitch, bob, twist, sway) */
const upperOf = (a: ActorState) =>
  M4().makeTranslation(a.pose.x, a.pose.y, a.pose.z).multiply(M4().makeRotationY(a.pose.yaw)).multiply(M4().makeScale(a.s, a.s, a.s))
    .multiply(M4().makeRotationX(a.pose.pitch)).multiply(M4().makeTranslation(0, a.pose.bob ?? 0, 0)).multiply(M4().makeRotationY(a.pose.twist ?? 0)).multiply(M4().makeRotationZ(a.pose.sway ?? 0));
/** the bot seat on the shoulder (world) */
export const shoulderSeat = (a: ActorState): V3 => {
  const v = new THREE.Vector3(0.9 * U, SPEC.torso.h * U, 0).applyMatrix4(upperOf(a));
  return [v.x, v.y, v.z];
};
/** centre of the bot's screen (world) */
export const botScreen = (a: ActorState): V3 => {
  const v = new THREE.Vector3(0.9 * U, SPEC.torso.h * U + 0.08, 0.07).applyMatrix4(upperOf(a));
  return [v.x, v.y, v.z];
};
/** forward direction (xz) of the upper body */
export const fwdOf = (a: ActorState): [number, number] => {
  const y = a.pose.yaw + (a.pose.twist ?? 0);
  return [Math.sin(y), Math.cos(y)];
};
export const faceOf = (a: ActorState): V3 => facePoint(a.pose, a.s);
export const _unused = { L, lineEnd, lineStart };
