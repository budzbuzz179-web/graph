// Light for "The Coin on Stonepeak": realistic daylight (visual-style memory), indoor store light for the living room
// and the studio, a warm sunset once "the sun was going down", and a golden ending.
import type { MoodPreset } from "../engine/core/moods";
import type { Cam } from "../engine/core/View";
import type { V3 } from "../blocky/motion";
import { moodFor } from "../library/mood";

const rigDir = (cam: Cam, el: number, side = -1): V3 => {
  let fx = cam.look[0] - cam.pos[0], fz = cam.look[2] - cam.pos[2];
  const l = Math.hypot(fx, fz) || 1;
  fx /= l; fz /= l;
  const rx = -fz, rz = fx;
  let hx = side * rx * 0.8 - fx * 0.45, hz = side * rz * 0.8 - fz * 0.45;
  const hl = Math.hypot(hx, hz);
  hx /= hl; hz /= hl;
  const e = (el * Math.PI) / 180;
  return [hx * Math.cos(e), Math.sin(e), hz * Math.cos(e)];
};
const cache = new Map<string, MoodPreset>();
/** day: the library's earth mood (dimmer realistic sun + rim) with a little less exposure */
const day = (id: string, cam: Cam): MoodPreset => {
  const m = moodFor("earth", id, cam);
  return { ...m, lights: { ...m.lights, hemi: { ...m.lights.hemi, intensity: 1.0 }, key: { ...m.lights.key, intensity: 3.4 } }, camFill: { ...m.camFill, intensity: 0.3 }, post: { ...m.post, grade: { ...m.post.grade, exposure: 0.2, lift: "#161a26" } } };
};
/** indoor: the store mood, lifted (critics: dark living room / studio) */
const room = (id: string, cam: Cam): MoodPreset => {
  const m = moodFor("store", id, cam);
  return { ...m, lights: { ...m.lights, hemi: { ...m.lights.hemi, intensity: (m.lights.hemi.intensity ?? 0.6) * 1.6 } }, camFill: { ...m.camFill, intensity: 0.4 }, post: { ...m.post, grade: { ...m.post.grade, exposure: m.post.grade.exposure + 0.2, lift: "#1c1a22" } } };
};
/** sunset (k = 0..1 how far the sun has gone down); gold = the ending */
const sunset = (id: string, cam: Cam, k: number, gold: boolean): MoodPreset => {
  const m = moodFor("earth", id, cam);
  const key = rigDir(cam, 26 - 10 * k);
  const sunDir: V3 = [-key[0], Math.max(0.06, 0.22 - 0.12 * k), -key[2]];
  return {
    ...m,
    lights: {
      ...m.lights,
      hemi: { sky: gold ? "#ffc8a0" : "#c8a8d8", ground: "#6a4a4a", intensity: 1.05 },
      key: { ...m.lights.key, color: gold ? "#ffb060" : "#ffb878", intensity: 3.3, dir: key },
      fill: { ...m.lights.fill, color: "#8a90ff", intensity: 0.35 },
      rim: { ...m.lights.rim, color: "#ffc080", intensity: 3.6 },
    },
    sky: { ...m.sky, top: gold ? "#3a3a9a" : "#3a4ab0", mid: gold ? "#e8789a" : "#c878a8", bottom: gold ? "#ffb060" : "#ffa868", cloudColor: "#c87890", cloudLit: "#ffd0a0", clouds: 0.55, sun: { dir: [-sunDir[0], sunDir[1], -sunDir[2]] as V3, color: "#ffd080", size: 7 }, sunOn: 0.9 },
    camFill: { ...m.camFill, intensity: 0.32 },
    post: { ...m.post, grade: { ...m.post.grade, exposure: gold ? 0.3 : 0.26, lift: "#1c1622", highlightTint: "#ffd8a8", saturation: 1.02 } },
  };
};
export const moodOfShot = (set: string, id: string, cam: Cam, t: number, sunT: number, endT: number): MoodPreset => {
  const indoor = set === "home" || set === "news";
  const sun = !indoor && t >= sunT ? (t >= endT ? 2 : 1) : 0;
  const k = `${set}|${id}|${sun}`;
  const hit = cache.get(k);
  if (hit) return hit;
  const m = indoor ? room(id, cam) : sun === 0 ? day(id, cam) : sunset(id, cam, sun === 2 ? 1 : 0.5, sun === 2);
  cache.set(k, m);
  return m;
};
