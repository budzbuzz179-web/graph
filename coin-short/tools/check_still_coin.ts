// Stillness check for "The Coin on Stonepeak": FAILS if any character in a shot is completely still > 1.0 s
// (every joint changes < EPS over the stretch). Samples the staged poses (with the acting kit) 30 per second.
// run: npx esbuild tools/check_still_coin.ts --bundle --platform=node --outfile=out/check_still.cjs --log-level=error && node out/check_still.cjs
import { SHOTS } from "../src/plan.gen";
import { stage } from "../src/coin/story";
import type { ActorState } from "../src/coin/story";

const LIMIT = 1.0, EPS = 0.004, R = 30;
const vec = (a: ActorState) => a.quad ? [a.quad.x, a.quad.y, a.quad.z, a.quad.yaw, a.quad.sit, a.quad.head, a.quad.tail, a.quad.jump ?? 0]
  : [a.pose.x, a.pose.y, a.pose.z, a.pose.yaw, a.pose.pitch, a.pose.legL, a.pose.legR, a.pose.armL, a.pose.armR, a.pose.outL, a.pose.outR, a.pose.headPitch, a.pose.headYaw, a.pose.sway ?? 0, a.pose.bob ?? 0];
let fails = 0, worst = 0;
for (const s of SHOTS as unknown as { id: string; t: number; end: number; set: string }[]) {
  const tr = new Map<string, number[][]>();
  for (let t = s.t; t < s.end; t += 1 / R) for (const a of stage(s.set, t)) { if (!tr.has(a.who)) tr.set(a.who, []); tr.get(a.who)!.push(vec(a)); }
  for (const [who, v] of tr) {
    let best = 0;
    for (let i = 0; i < v.length; i++) {
      const lo = [...v[i]], hi = [...v[i]];
      let j = i + 1;
      for (; j < v.length; j++) { let ok = true; for (let k = 0; k < lo.length; k++) { lo[k] = Math.min(lo[k], v[j][k]); hi[k] = Math.max(hi[k], v[j][k]); if (hi[k] - lo[k] > EPS) ok = false; } if (!ok) break; }
      best = Math.max(best, (j - 1 - i) / R);
    }
    worst = Math.max(worst, best);
    if (best > LIMIT) { fails++; console.log(`STILL FAIL ${s.id} ${who}: ${best.toFixed(2)} s`); }
  }
}
console.log(`stillness: ${fails} FAIL, longest still stretch ${worst.toFixed(2)} s`);
if (fails) process.exit(1);
