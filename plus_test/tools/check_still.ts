// Stillness check (run: node tools/check_still.ts). FAILS if any character stands completely still for more than 1.0 s:
// every joint of the pose (root position, yaw, pitch, legs, arms, head, sway, bob, twist) changes by less than EPS over
// a whole 1 s window. Samples the poses exactly as rendered (with the acting kit), 30 per second. For your own Short,
// put your characters in ACTORS (name -> the pose function your composition draws).
import { poseA, poseB, T } from "../src/blocky/motion.ts";
import type { Pose } from "../src/blocky/motion.ts";
import { act } from "../src/library/acting.ts";

const END = T.END;
const LIMIT = 1.0; // s
const EPS = 0.004; // m or rad: below this the joint is "not moving"
const ACTORS: Record<string, (t: number) => Pose> = {
  A: (t) => act(poseA(t), t, 1, [T.catch, T.shockA, T.lookUp]).pose,
  B: (t) => act(poseB(t), t, 2, [T.land]).pose,
};
const RAW: Record<string, (t: number) => Pose> = { A: poseA, B: poseB };

const vec = (p: Pose) => [p.x, p.y, p.z, p.yaw, p.pitch, p.legL, p.legR, p.armL, p.armR, p.outL, p.outR, p.headPitch, p.headYaw, p.sway ?? 0, p.bob ?? 0, p.twist ?? 0];
const longestStill = (f: (t: number) => Pose) => {
  const n = Math.round(END * 30);
  const v = Array.from({ length: n + 1 }, (_, i) => vec(f(i / 30)));
  const win = Math.round(LIMIT * 30);
  let best = 0, at = 0;
  // the longest run of frames whose whole span stays inside EPS on every joint
  for (let i = 0; i <= n; i++) {
    const lo = [...v[i]], hi = [...v[i]];
    let j = i + 1;
    for (; j <= n; j++) {
      let ok = true;
      for (let k = 0; k < lo.length; k++) {
        lo[k] = Math.min(lo[k], v[j][k]);
        hi[k] = Math.max(hi[k], v[j][k]);
        if (hi[k] - lo[k] > EPS) ok = false;
      }
      if (!ok) break;
    }
    if (j - 1 - i > best) { best = j - 1 - i; at = i; }
    if (best > win * 4) break;
  }
  return { s: best / 30, at: at / 30 };
};
let fails = 0;
for (const [name, f] of Object.entries(ACTORS)) {
  const r = longestStill(f);
  const raw = longestStill(RAW[name] ?? f);
  const bad = r.s > LIMIT;
  if (bad) fails++;
  console.log(`STILL  ${name}: longest completely-still stretch ${r.s.toFixed(2)} s at ${r.at.toFixed(2)} s (without the acting kit: ${raw.s.toFixed(2)} s at ${raw.at.toFixed(2)} s) ${bad ? "FAIL" : "OK"}`);
}
console.log(`${fails} FAIL`);
if (fails) process.exit(1);
