// The four interiors of "My AI Can't Lie" (our own designs, the family look: rounded toy boxes, saturated colours,
// a soft contact blob under every object = fake AO). The yard reuses library/places.tsx Schoolyard.
//   Classroom - chalkboard wall, windows, little desks in two rows, a teacher's desk, posters
//   Home      - living room: couch, TV, window, balloons, a table with a cake and the gift box
//   Gym       - wood floor, a stage with a podium and VOTE banners, bleachers, hoops, ceiling lights
//   Hall      - lockers on both sides, posters, a trophy case
import React from "react";
import * as THREE from "three";
import { geoOf, plastic, rbox } from "../blocky/mat";
import type { V3 } from "../blocky/motion";
import { Blob } from "../blocky/Contact";
import { textTex } from "../library/props";
import { mix } from "../engine/util";

// ------------------------------------------------------------------ surface textures (game-engine look: wood, plaster, metal, tiles)
export type Tex = "wood" | "plaster" | "metal" | "tile" | "fabric" | "planks";
const texCache = new Map<string, THREE.CanvasTexture>();
const hsh = (n: number) => {
  const x = Math.sin(n * 91.7 + 17.3) * 43758.5453;
  return x - Math.floor(x);
};
/** a tileable texture of `kind` in colour c; one tile = `size` metres, repeated over a w x h face */
const surf = (c: string, kind: Tex, w: number, h: number) => {
  const size = kind === "planks" ? 1.2 : kind === "tile" ? 1.0 : kind === "wood" ? 0.8 : 1.5;
  const rx = Math.max(1, Math.round((w / size) * 4) / 4), ry = Math.max(1, Math.round((h / size) * 4) / 4);
  const k = `${c}|${kind}|${rx}|${ry}`;
  let t = texCache.get(k);
  if (t) return t;
  const base = texCache.get(`${c}|${kind}`);
  if (base) {
    t = base.clone();
  } else {
    const N = 256;
    const cv = document.createElement("canvas");
    cv.width = cv.height = N;
    const g = cv.getContext("2d")!;
    g.fillStyle = c;
    g.fillRect(0, 0, N, N);
    const dk = (a: number) => mix(c, "#000000", a), lt = (a: number) => mix(c, "#ffffff", a);
    if (kind === "planks" || kind === "wood") {
      const rows = kind === "planks" ? 4 : 3;
      const rh = N / rows;
      for (let r = 0; r < rows; r++) {
        g.fillStyle = mix(c, hsh(r) > 0.5 ? "#ffffff" : "#000000", 0.05 * hsh(r + 7));
        g.fillRect(0, r * rh, N, rh);
        for (let i = 0; i < 14; i++) {
          g.strokeStyle = hsh(r * 30 + i) > 0.5 ? dk(0.12) : lt(0.08);
          g.lineWidth = 1 + hsh(i + r) * 2;
          const y = r * rh + hsh(r * 13 + i) * rh;
          g.beginPath();
          g.moveTo(0, y);
          g.bezierCurveTo(N * 0.3, y + 3 * Math.sin(i), N * 0.6, y - 3, N, y);
          g.stroke();
        }
        g.fillStyle = dk(0.3);
        g.fillRect(0, r * rh, N, 2);
        if (kind === "planks") g.fillRect(((r * 97) % N + N * 0.5) % N, r * rh, 2, rh);
      }
    } else if (kind === "plaster" || kind === "fabric") {
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = hsh(i) > 0.5 ? dk(0.05) : lt(0.05);
        const sz = kind === "fabric" ? 2 : 1 + hsh(i * 3) * 3;
        g.fillRect(hsh(i + 0.5) * N, hsh(i + 9.1) * N, sz, sz);
      }
      if (kind === "fabric") {
        g.strokeStyle = dk(0.06);
        for (let x = 0; x < N; x += 4) {
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x, N);
          g.stroke();
        }
      }
    } else if (kind === "metal") {
      for (let y = 0; y < N; y += 2) {
        g.fillStyle = mix(c, hsh(y) > 0.5 ? "#ffffff" : "#000000", 0.06 * hsh(y + 3));
        g.fillRect(0, y, N, 2);
      }
    } else {
      // tiles with grout and a little colour variation
      const n = 2, ts = N / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        g.fillStyle = mix(c, hsh(i * 5 + j) > 0.5 ? "#ffffff" : "#000000", 0.05 * hsh(i + j * 3));
        g.fillRect(i * ts, j * ts, ts, ts);
      }
      g.fillStyle = dk(0.25);
      for (let i = 0; i <= n; i++) {
        g.fillRect(i * ts - 2, 0, 4, N);
        g.fillRect(0, i * ts - 2, N, 4);
      }
    }
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    texCache.set(`${c}|${kind}`, t);
    t = t.clone();
  }
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  texCache.set(k, t);
  return t;
};
const roughOf: Record<Tex, number> = { wood: 0.55, planks: 0.5, plaster: 0.9, metal: 0.35, tile: 0.45, fabric: 0.95 };
export const tmat = (c: string, kind: Tex, w: number, h: number) => plastic("#ffffff", { rough: roughOf[kind], map: surf(c, kind, w, h) });

export const B: React.FC<{ s: V3; p: V3; c: string; r?: V3; rough?: number; round?: number; emissive?: string; ei?: number; cast?: boolean; tex?: Tex }> = ({ s, p, c, r, rough = 0.6, round = 0.03, emissive, ei, cast = true, tex }) => (
  <mesh geometry={rbox(s[0], s[1], s[2], Math.min(round, s[0] / 2.2, s[1] / 2.2, s[2] / 2.2))} material={tex ? tmat(c, tex, Math.max(s[0], s[2]), s[1] > 0.3 ? s[1] : Math.min(s[0], s[2])) : plastic(c, { rough, emissive, ei })} position={p} rotation={r} castShadow={cast} receiveShadow />
);
export const Cyl: React.FC<{ r: number; h: number; p: V3; c: string; r2?: number; seg?: number; rot?: V3; rough?: number; emissive?: string; ei?: number }> = ({ r, h, p, c, r2, seg = 18, rot, rough = 0.5, emissive, ei }) => (
  <mesh geometry={geoOf(`cyl${r}|${r2 ?? r}|${h}|${seg}`, () => new THREE.CylinderGeometry(r2 ?? r, r, h, seg))} material={plastic(c, { rough, emissive, ei })} position={p} rotation={rot} castShadow receiveShadow />
);
const Ball: React.FC<{ r: number; p: V3; c: string; emissive?: string; ei?: number }> = ({ r, p, c, emissive, ei }) => (
  <mesh geometry={geoOf(`sph${r}`, () => new THREE.SphereGeometry(r, 20, 14))} material={plastic(c, { rough: 0.35, emissive, ei })} position={p} castShadow />
);
/** a flat text panel (poster, banner, sign) */
export const Panel: React.FC<{ p: V3; w: number; h: number; lines: string[]; bg: string; fg: string; yaw?: number; border?: string }> = ({ p, w, h, lines, bg, fg, yaw = 0, border }) => (
  <mesh geometry={geoOf(`panel${w}|${h}`, () => new THREE.PlaneGeometry(w, h))} material={plastic("#ffffff", { decal: true, rough: 0.6, map: textTex(`${lines.join("/")}|${bg}|${fg}`, lines, { w: 512, h: Math.round((512 * h) / w), bg, fg, border }) })} position={p} rotation={[0, yaw, 0]} />
);
const Floor: React.FC<{ c: string; w: number; d: number; z?: number; planks?: string }> = ({ c, w, d, z = 0, planks }) => (
  <>
    <mesh geometry={geoOf(`floor${w}|${d}`, () => new THREE.PlaneGeometry(w, d))} material={tmat(planks ? mix(c, planks, 0.3) : c, planks ? "planks" : "tile", w, d)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, z]} receiveShadow />
  </>
);
const Ceiling: React.FC<{ y: number; c: string; w?: number; d?: number }> = ({ y, c, w = 30, d = 30 }) => (
  <mesh geometry={geoOf(`ceil${w}|${d}`, () => new THREE.PlaneGeometry(w, d))} material={plastic(c, { rough: 0.9 })} rotation={[Math.PI / 2, 0, 0]} position={[0, y, 0]} />
);
const Wall: React.FC<{ p: V3; w: number; h: number; c: string; yaw?: number; cast?: boolean }> = ({ p, w, h, c, yaw = 0, cast = true }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <B s={[w, h, 0.2]} p={[0, h / 2, 0]} c={c} rough={0.85} round={0.02} cast={cast} tex="plaster" />
    <B s={[w, 0.16, 0.26]} p={[0, 0.08, 0.03]} c="#f4f0e8" round={0.02} />
  </group>
);
const Window: React.FC<{ p: V3; w: number; h: number; yaw?: number }> = ({ p, w, h, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <B s={[w + 0.14, h + 0.14, 0.06]} p={[0, 0, 0]} c="#ffffff" />
    <B s={[w, h, 0.05]} p={[0, 0, 0.015]} c="#9fd8ff" rough={0.1} emissive="#bfe8ff" ei={0.55} />
    <B s={[0.05, h, 0.07]} p={[0, 0, 0.02]} c="#ffffff" />
    <B s={[w, 0.05, 0.07]} p={[0, 0, 0.02]} c="#ffffff" />
  </group>
);

// ------------------------------------------------------------------ classroom
export const CLASS = { teacher: [0, -2.0] as [number, number], rows: [-0.4, 0.95], cols: [-1.75, -0.6, 0.55, 1.7] };
const Desk: React.FC<{ p: V3; c: string }> = ({ p, c }) => (
  <group position={p}>
    <B s={[0.62, 0.05, 0.42]} p={[0, 0.56, 0]} c="#c8965a" round={0.015} tex="wood" />
    <B s={[0.64, 0.025, 0.44]} p={[0, 0.528, 0]} c={c} round={0.01} />
    {[-0.26, 0.26].map((x) => [-0.17, 0.17].map((z) => <B key={`${x}${z}`} s={[0.04, 0.54, 0.04]} p={[x, 0.27, z]} c="#9a9aa8" round={0.01} tex="metal" />))}
    <B s={[0.22, 0.03, 0.16]} p={[-0.1, 0.6, 0.02]} c="#ffffff" round={0.005} />
    <B s={[0.03, 0.03, 0.14]} p={[0.15, 0.6, 0.0]} c="#ffd23a" round={0.008} r={[0, 0.5, 0]} />
    <Blob p={[0, 0.004, 0]} sx={0.8} sz={0.6} op={0.35} />
  </group>
);
export const Classroom: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Floor c="#d8c49a" w={14} d={12} planks="#c0a878" />
    <Ceiling y={3.6} c="#fff4dc" />
    <Wall p={[0, 0, -3.2]} w={12} h={3.6} c="#ffe8b0" />
    <Wall p={[-5, 0, 0]} w={10} h={3.6} c="#bfe8d8" yaw={Math.PI / 2} />
    <Wall p={[5, 0, 0]} w={10} h={3.6} c="#bfe8d8" yaw={-Math.PI / 2} />
    <Wall p={[0, 0, 4.2]} w={12} h={3.6} c="#ffe8b0" yaw={Math.PI} />
    {/* chalkboard with doodles */}
    <B s={[4.2, 1.5, 0.06]} p={[0, 1.75, -3.08]} c="#2a5a3a" rough={0.9} tex="plaster" />
    <B s={[4.4, 0.1, 0.12]} p={[0, 0.98, -3.05]} c="#c08a4a" tex="wood" />
    <Panel p={[-0.9, 2.05, -3.04]} w={1.6} h={0.5} lines={["2 + 2 = 4"]} bg="rgba(0,0,0,0)" fg="#f4f4f0" />
    <Panel p={[1.0, 1.6, -3.04]} w={1.4} h={0.45} lines={["SPELLING"]} bg="rgba(0,0,0,0)" fg="#ffe86a" />
    {[-4.2, 3.8].map((x, i) => <Panel key={x} p={[x * 0.85, 2.1, -3.08]} w={0.9} h={0.7} lines={[i ? "READ!" : "BE KIND"]} bg={i ? "#ff6a8a" : "#5ab8ff"} fg="#ffffff" />)}
    <Window p={[-4.88, 1.9, -0.6]} w={1.6} h={1.3} yaw={Math.PI / 2} />
    <Window p={[-4.88, 1.9, 1.8]} w={1.6} h={1.3} yaw={Math.PI / 2} />
    {/* clock ticking */}
    <Cyl r={0.22} h={0.05} p={[2.9, 2.85, -3.06]} rot={[Math.PI / 2, 0, 0]} c="#ffffff" seg={28} />
    <B s={[0.025, 0.16, 0.02]} p={[2.9, 2.9, -3.02]} c="#1a1a2a" r={[0, 0, -t * 0.8]} />
    {/* teacher's desk with an apple */}
    <B s={[1.5, 0.75, 0.7]} p={[1.25, 0.375, -2.35]} c="#a8683a" tex="wood" />
    <Ball r={0.07} p={[1.0, 0.82, -2.3]} c="#e8302a" />
    <Blob p={[1.25, 0.004, -2.35]} sx={1.9} sz={1.1} op={0.45} />
    {CLASS.rows.map((z, ri) => CLASS.cols.map((x, ci) => <Desk key={`${ri}${ci}`} p={[x, 0, z - 0.42]} c={["#ff8a3a", "#3fa8ff", "#7ed321", "#ff5aa0"][(ri + ci) % 4]} />))}
    {/* shelf of books along the right wall */}
    <B s={[0.4, 1.1, 2.4]} p={[4.75, 0.55, 0.4]} c="#c08a4a" tex="wood" />
    {Array.from({ length: 10 }, (_, i) => <B key={i} s={[0.3, 0.32, 0.12]} p={[4.6, 1.27, -0.6 + i * 0.22]} c={["#e8302a", "#2f9bff", "#ffd23a", "#7ed321"][i % 4]} round={0.01} />)}
  </>
);

// ------------------------------------------------------------------ home
export const HOME = { table: [0, 0.85] as [number, number], tableH: 0.62 };
export const Home: React.FC<{ t: number; party: boolean }> = ({ t, party }) => (
  <>
    <Floor c="#c89a6a" w={12} d={10} planks="#b0844f" />
    <B s={[3.2, 0.01, 2.2]} p={[0, 0.006, 0.6]} c="#5ab8c8" rough={0.95} round={0.005} />
    <Ceiling y={3.3} c="#fff0e4" />
    <Wall p={[0, 0, -2.6]} w={10} h={3.3} c="#ffd8c0" />
    <Wall p={[-4, 0, 0]} w={10} h={3.3} c="#c8e0ff" yaw={Math.PI / 2} />
    <Wall p={[4, 0, 0]} w={10} h={3.3} c="#c8e0ff" yaw={-Math.PI / 2} />
    <Wall p={[0, 0, 4.2]} w={10} h={3.3} c="#ffd8c0" yaw={Math.PI} />
    <Window p={[-1.9, 1.75, -2.48]} w={1.5} h={1.2} />
    {/* couch */}
    <group position={[1.6, 0, -2.0]}>
      <B s={[2.2, 0.42, 0.8]} p={[0, 0.21, 0]} c="#e85a5a" round={0.08} tex="fabric" />
      <B s={[2.2, 0.55, 0.22]} p={[0, 0.65, -0.3]} c="#e85a5a" round={0.08} tex="fabric" />
      {[-1.05, 1.05].map((x) => <B key={x} s={[0.22, 0.6, 0.8]} p={[x, 0.3, 0]} c="#c84a4a" round={0.08} />)}
      <Blob p={[0, 0.004, 0]} sx={2.6} sz={1.2} op={0.45} />
    </group>
    {/* TV on a stand */}
    <B s={[1.1, 0.5, 0.4]} p={[-3.3, 0.25, -0.4]} c="#5a4a3a" />
    <B s={[1.2, 0.72, 0.06]} p={[-3.3, 0.9, -0.4]} c="#14141a" r={[0, Math.PI / 2, 0]} />
    {/* plant */}
    <Cyl r={0.16} r2={0.2} h={0.35} p={[3.4, 0.18, -2.1]} c="#c86a3a" />
    {[0, 1, 2, 3].map((i) => <B key={i} s={[0.12, 0.5, 0.04]} p={[3.4 + 0.08 * Math.cos(i * 1.6), 0.6, -2.1 + 0.08 * Math.sin(i * 1.6)]} r={[0.3 * Math.sin(i * 1.6), i * 1.6, 0.3 * Math.cos(i * 1.6)]} c="#4ab84a" />)}
    {/* the birthday table */}
    <group position={[HOME.table[0], 0, HOME.table[1]]}>
      <B s={[1.4, 0.06, 0.8]} p={[0, HOME.tableH, 0]} c="#f4f0e8" round={0.02} />
      {[-0.6, 0.6].map((x) => [-0.32, 0.32].map((z) => <B key={`${x}${z}`} s={[0.06, HOME.tableH, 0.06]} p={[x, HOME.tableH / 2, z]} c="#c08a4a" round={0.01} />))}
      <Blob p={[0, 0.004, 0]} sx={1.7} sz={1.1} op={0.45} />
      {party ? (
        <>
          {/* cake with a 10 */}
          <Cyl r={0.17} h={0.16} p={[-0.42, HOME.tableH + 0.11, -0.05]} c="#ff9ac8" seg={28} />
          <Cyl r={0.12} h={0.12} p={[-0.42, HOME.tableH + 0.25, -0.05]} c="#ffffff" seg={28} />
          <Panel p={[-0.42, HOME.tableH + 0.4, -0.05]} w={0.2} h={0.12} lines={["10"]} bg="rgba(0,0,0,0)" fg="#ffd23a" />
          {[-0.05, 0.05].map((x) => (
            <mesh key={x} geometry={geoOf("flame", () => new THREE.SphereGeometry(0.014, 8, 6))} material={plastic("#ffb030", { emissive: "#ffb030", ei: 2.4 })} position={[-0.42 + x, HOME.tableH + 0.48 + 0.004 * Math.sin(t * 20 + x * 50), -0.05]} />
          ))}
        </>
      ) : null}
    </group>
    {party ? [[-2.6, -1.9, "#ff4a5a"], [-2.3, -2.1, "#ffd23a"], [2.9, -1.4, "#4ab8ff"], [3.1, -1.1, "#7ed321"]].map(([x, z, c], i) => (
      <group key={i} position={[x as number, 1.9 + 0.05 * Math.sin(t * 1.3 + i), z as number]}>
        <mesh geometry={geoOf("balloon", () => new THREE.SphereGeometry(0.2, 18, 14))} material={plastic(c as string, { rough: 0.2 })} scale={[1, 1.2, 1]} castShadow />
        <B s={[0.008, 1.0, 0.008]} p={[0, -0.7, 0]} c="#ffffff" round={0.002} />
      </group>
    )) : null}
    {party ? <Panel p={[0.9, 2.5, -2.48]} w={2.2} h={0.5} lines={["HAPPY 10TH!"]} bg="#ffd23a" fg="#e8302a" /> : null}
  </>
);
/** the gift box on the table: lid pops off at tOpen */
export const GiftBox: React.FC<{ t: number; tOpen: number }> = ({ t, tOpen }) => {
  const u = Math.max(0, t - tOpen);
  const lidY = u > 0 ? 0.32 + 2.2 * u - 4.9 * u * u : 0.32;
  const lid = Math.max(lidY, 0.04);
  const p: V3 = [0.25, HOME.tableH + 0.03, HOME.table[1] + 0.05];
  return (
    <group position={p}>
      <B s={[0.36, 0.3, 0.36]} p={[0, 0.15, 0]} c="#2f9bff" round={0.015} />
      <B s={[0.06, 0.305, 0.365]} p={[0, 0.15, 0]} c="#ffd23a" round={0.01} />
      <group position={[u > 0 ? 0.6 * u : 0, lid, u > 0 ? 0.3 * u : 0]} rotation={[u > 0 ? -2.5 * u : 0, 0, u > 0 ? 3 * u : 0]}>
        <B s={[0.4, 0.07, 0.4]} p={[0, 0, 0]} c="#2f9bff" round={0.015} />
        <B s={[0.07, 0.075, 0.405]} p={[0, 0, 0]} c="#ffd23a" round={0.01} />
      </group>
      {/* price tag */}
      <Panel p={[0, 0.15, 0.185]} w={0.2} h={0.1} lines={["$1"]} bg="#ffffff" fg="#e8302a" />
    </group>
  );
};

// ------------------------------------------------------------------ gym
export const GYM = { stageZ: -3.6, stageH: 0.55, podium: [0, -3.95] as [number, number], chair: [0.95, -4.1] as [number, number] };
export const Gym: React.FC<{ t: number; assembly: boolean; gold: number; vote: boolean }> = ({ t, assembly, gold, vote }) => (
  <>
    <Floor c="#e0a860" w={20} d={18} planks="#c8904a" />
    {/* court lines */}
    <mesh geometry={geoOf("gymRing", () => new THREE.RingGeometry(1.5, 1.58, 48))} material={plastic("#ffffff", { rough: 0.8 })} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 1.4]} />
    <B s={[16, 0.004, 0.08]} p={[0, 0.003, 1.4]} c="#ffffff" round={0.001} />
    <Ceiling y={6} c="#c8d0e8" />
    <Wall p={[0, 0, -6.3]} w={18} h={6} c="#5a7ae8" />
    <Wall p={[-8, 0, 0]} w={16} h={6} c="#e8eef8" yaw={Math.PI / 2} />
    <Wall p={[8, 0, 0]} w={16} h={6} c="#e8eef8" yaw={-Math.PI / 2} />
    <Wall p={[0, 0, 7.5]} w={18} h={6} c="#e8eef8" yaw={Math.PI} />
    {/* stage */}
    <B s={[9, GYM.stageH, 2.7]} p={[0, GYM.stageH / 2, -4.95]} c="#8a4a2a" round={0.03} />
    <B s={[9.1, 0.08, 0.1]} p={[0, GYM.stageH, GYM.stageZ + 0.05]} c="#ffd23a" round={0.02} />
    <B s={[2.2, 0.28, 0.6]} p={[0, 0.14, GYM.stageZ + 0.28]} c="#6a3a1a" />
    {/* curtains */}
    {[-4.2, 4.2].map((x) => Array.from({ length: 4 }, (_, i) => <B key={`${x}${i}`} s={[0.32, 4.6, 0.3]} p={[x + (x < 0 ? i * 0.28 : -i * 0.28), 2.3 + GYM.stageH, -5.9]} c="#c8203a" round={0.12} />))}
    <B s={[9.4, 0.7, 0.35]} p={[0, 5.2, -5.9]} c="#a8182e" round={0.08} />
    {/* podium */}
    <group position={[GYM.podium[0], GYM.stageH, GYM.podium[1] + 0.32]}>
      {/* kid-height podium (top 0.74 m): a 0.9-scale kid's shoulder AI stays above it */}
      <B s={[0.7, 0.72, 0.45]} p={[0, 0.36, 0]} c="#2a3a7a" round={0.03} />
      <B s={[0.8, 0.05, 0.55]} p={[0, 0.74, -0.02]} c="#f4f0e8" round={0.02} />
      <Panel p={[0, 0.42, 0.23]} w={0.55} h={0.3} lines={[vote ? "VOTE!" : "★"]} bg="#ffd23a" fg="#e8302a" />
      <B s={[0.03, 0.26, 0.03]} p={[0.12, 0.88, -0.05]} r={[0.5, 0, 0]} c="#1a1a22" round={0.01} />
      <Blob p={[0, 0.004, 0]} sx={1.0} sz={0.8} op={0.5} />
    </group>
    {/* the chair on stage */}
    <group position={[GYM.chair[0], GYM.stageH, GYM.chair[1]]}>
      <B s={[0.5, 0.06, 0.5]} p={[0, 0.45, 0]} c="#ff8a1f" round={0.02} />
      <B s={[0.5, 0.5, 0.06]} p={[0, 0.72, -0.24]} c="#ff8a1f" round={0.02} />
      {[-0.21, 0.21].map((x) => [-0.21, 0.21].map((z) => <B key={`${x}${z}`} s={[0.04, 0.45, 0.04]} p={[x, 0.225, z]} c="#5a5a68" round={0.01} />))}
    </group>
    {/* banners on the back wall */}
    {assembly ? (
      <>
        <Panel p={[0, 3.6, -6.18]} w={4.6} h={1.1} lines={gold > 0.5 ? ["PRESIDENT PEBBLE!"] : ["CLASS PRESIDENT VOTE"]} bg={gold > 0.5 ? "#ffd23a" : "#ffffff"} fg="#e8302a" border="#e8302a" />
        <Panel p={[-3.0, 2.6, -6.18]} w={1.6} h={1.0} lines={["VOTE", "DEX"]} bg="#23232c" fg="#f0b828" />
        <Panel p={[3.0, 2.6, -6.18]} w={1.6} h={1.0} lines={["VOTE", "KAI?"]} bg="#e8302a" fg="#ffffff" />
      </>
    ) : (
      <Panel p={[0, 3.6, -6.18]} w={3.4} h={0.9} lines={["GO TEAM!"]} bg="#ffd23a" fg="#2a3a7a" />
    )}
    {/* hoops on the side walls */}
    {[-1, 1].map((sx) => (
      <group key={sx} position={[sx * 7.6, 0, 1.6]} rotation={[0, -sx * Math.PI / 2, 0]}>
        <B s={[1.6, 1.0, 0.06]} p={[0, 3.2, 0.1]} c="#ffffff" />
        <B s={[0.5, 0.35, 0.07]} p={[0, 3.0, 0.12]} c="#e8302a" />
        <mesh geometry={geoOf("hoop", () => new THREE.TorusGeometry(0.24, 0.02, 8, 28))} material={plastic("#ff6a1a")} position={[0, 2.85, 0.45]} rotation={[Math.PI / 2, 0, 0]} />
      </group>
    ))}
    {/* bleachers along the left and right walls */}
    {[-1, 1].map((sx) => [0, 1, 2].map((k) => (
      <B key={`${sx}${k}`} s={[0.6, 0.3 + k * 0.35, 9]} p={[sx * (7.5 - k * 0.6), (0.3 + k * 0.35) / 2, 1.5]} c={["#c8c8d8", "#b0b0c8", "#9898b8"][k]} round={0.02} />
    )))}
    {/* ceiling lights (emissive, out of most frames) */}
    {[-4, 0, 4].map((x) => [-2, 2].map((z) => <B key={`${x}${z}`} s={[1.2, 0.08, 0.4]} p={[x, 5.6, z]} c="#ffffff" emissive="#fff4d8" ei={2 + 0.3 * Math.sin(t * 50 + x)} />))}
    {/* dodgeballs on the floor when it's a game */}
    {!assembly ? [[-3, 2.6], [3.4, -1.4], [-0.6, -2.6], [4.2, 3.0]].map(([x, z], i) => <Ball key={i} r={0.12} p={[x, 0.12, z]} c={["#e8302a", "#2f9bff", "#ffd23a", "#7ed321"][i]} />) : null}
  </>
);

// ------------------------------------------------------------------ hall
export const Hall: React.FC<{ t: number }> = () => (
  <>
    <Floor c="#d8dce8" w={10} d={30} />
    {Array.from({ length: 14 }, (_, i) => <B key={i} s={[0.6, 0.005, 0.6]} p={[i % 2 ? 0.6 : -0.6, 0.003, -12 + i * 1.8]} c="#b8c0d8" round={0.002} />)}
    {[-1, 1].map((sx) => (
      <group key={sx}>
        <B s={[0.2, 3.4, 30]} p={[sx * 2.2, 1.7, 0]} c="#fff2c8" rough={0.85} round={0.02} />
        {Array.from({ length: 22 }, (_, i) => (
          <group key={i} position={[sx * 2.02, 0, -11 + i * 0.52]}>
            <B s={[0.16, 1.9, 0.5]} p={[0, 0.95 + 0.1, 0]} c={sx < 0 ? "#2f9bff" : "#ff5a5a"} rough={0.35} round={0.02} />
            <B s={[0.17, 0.02, 0.3]} p={[0, 1.7, 0]} c="#14141a" round={0.004} />
            <B s={[0.17, 0.02, 0.3]} p={[0, 1.62, 0]} c="#14141a" round={0.004} />
            <B s={[0.18, 0.12, 0.04]} p={[-sx * 0.01, 1.1, 0.18]} c="#c8c8d0" round={0.01} />
          </group>
        ))}
      </group>
    ))}
    <Panel p={[2.08, 2.45, -1.6]} w={1.4} h={0.7} lines={["SCIENCE", "FAIR!"]} bg="#7ed321" fg="#ffffff" yaw={-Math.PI / 2} />
    <Panel p={[-2.08, 2.45, 0.8]} w={1.4} h={0.7} lines={["NO", "RUNNING"]} bg="#ffd23a" fg="#e8302a" yaw={Math.PI / 2} />
    <Panel p={[-2.08, 2.45, -3.2]} w={1.2} h={0.6} lines={["LUNCH 12:00"]} bg="#ff8ac8" fg="#ffffff" yaw={Math.PI / 2} />
    <Ceiling y={3.4} c="#fff8e8" />
    <B s={[4.6, 3.4, 0.2]} p={[0, 1.7, -12]} c="#fff2c8" />
    <Panel p={[0, 2.4, -11.88]} w={2.4} h={0.7} lines={["GO OWLS!"]} bg="#2a3a7a" fg="#ffd23a" />
  </>
);
