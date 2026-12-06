// The template's sound events (run: node tools/sfx_events.ts > sfx/events.json). Every cut gets a whoosh, every action
// its effect, read from the same timings the picture uses (motion.ts T, FLOWERS, plan.ts SHOTS), so sound and picture
// can't drift. For a voiced Short, plan_src.py writes the cuts and SFX anchors to src/plan.gen.ts instead.
import { FLOWERS, T } from "../src/blocky/motion.ts";
import { SHOTS } from "../src/blocky/plan.ts";

type Ev = { t: number; kind: string; db: number; why: string };
const ev: Ev[] = [];
// cuts: a whoosh that peaks ON the cut (it starts 0.26 s before it)
for (const s of SHOTS.slice(1)) ev.push({ t: Math.max(0, s.a - 0.26), kind: "whoosh", db: -5, why: `cut ${s.id}` });
// actions
ev.push({ t: T.catch, kind: "step", db: 0, why: "toe hits the rock" });
ev.push({ t: T.tip - 0.04, kind: "swish", db: -2, why: "arms fling" });
ev.push({ t: T.release, kind: "boing", db: -6, why: "the scoop flies off" });
ev.push({ t: T.hit, kind: "thud", db: 0, why: "belly-flop" });
ev.push({ t: T.land, kind: "pop", db: 0, why: "scoop lands in her cone" });
ev.push({ t: T.bloom, kind: "sparkle", db: -4, why: "her flowers bloom" });
ev.push({ t: T.shockA, kind: "boing", db: -10, why: "his shock" });
ev.push({ t: T.lookUp, kind: "chime", db: -8, why: "he looks up at her" });
// every flower that pops gets a small pop (quiet, so a trail of them reads as a sparkle of pops)
// (pops closer than 0.07 s to the last one merge into it: a burst reads as one bright pop, not a buzz)
let lastPop = -1;
for (const f of [...FLOWERS].sort((a, b) => a.t0 - b.t0)) {
  if (f.t0 <= 0.05 || f.t0 >= T.END || f.t0 - lastPop < 0.07) continue;
  ev.push({ t: f.t0, kind: "pop", db: -15, why: `flower ${f.seed}` });
  lastPop = f.t0;
}
ev.sort((a, b) => a.t - b.t);
console.log(JSON.stringify({ duration: T.END, places: [{ t: 0, place: "suburb" }], events: ev.map((e) => ({ ...e, t: +e.t.toFixed(3) })) }, null, 1));
