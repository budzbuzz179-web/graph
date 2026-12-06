// Three more places for blocky-shorts-plus (our own designs, same family look as the suburb: rounded toy boxes, flat
// low-poly trees, saturated but not neon colours, a soft contact blob under everything = fake AO).
//   Boardwalk   - a seaside pier: plank deck, rails, striped beach huts, sand, sea, a lighthouse, a lifebuoy
//   Schoolyard  - a brick school with a clock and flag, a painted playground (hopscotch), a slide, swings, a hoop
//   SnowVillage - snowy cabins with snow roofs, snow-capped pines, a snowman, lamp posts, a sled
// The origin is the acting spot: characters stand around (0, 0, 0) facing +z; the backdrop sits toward -z.
// The ambience for each place is in PLACE_SOUND (sfx/sfx.py ambience names).
import React from "react";
import * as THREE from "three";
import { geoOf, plastic, rbox } from "../blocky/mat";
import type { V3 } from "../blocky/motion";
import { Blob } from "../blocky/Contact";
import { Tree } from "../blocky/World";

export const PLACE_SOUND = { boardwalk: "boardwalk", schoolyard: "schoolyard", snow: "snow", suburb: "suburb" } as const;

const B: React.FC<{ s: V3; p: V3; c: string; r?: V3; rough?: number; round?: number; emissive?: string; ei?: number }> = ({ s, p, c, r, rough = 0.6, round = 0.03, emissive, ei }) => (
  <mesh geometry={rbox(s[0], s[1], s[2], Math.min(round, s[0] / 2.2, s[1] / 2.2, s[2] / 2.2))} material={plastic(c, { rough, emissive, ei })} position={p} rotation={r} castShadow receiveShadow />
);
const Ground: React.FC<{ c: string; size?: number; y?: number }> = ({ c, size = 90, y = 0 }) => (
  <mesh geometry={geoOf(`placeGround${size}`, () => new THREE.PlaneGeometry(size, size))} material={plastic(c, { rough: 0.9 })} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow />
);
const Cyl: React.FC<{ r: number; h: number; p: V3; c: string; r2?: number; seg?: number; rot?: V3; rough?: number; emissive?: string; ei?: number }> = ({ r, h, p, c, r2, seg = 16, rot, rough = 0.5, emissive, ei }) => (
  <mesh geometry={geoOf(`cyl${r}|${r2 ?? r}|${h}|${seg}`, () => new THREE.CylinderGeometry(r2 ?? r, r, h, seg))} material={plastic(c, { rough, emissive, ei })} position={p} rotation={rot} castShadow receiveShadow />
);

// ------------------------------------------------------------------ boardwalk
const Hut: React.FC<{ p: V3; a: string; b: string; yaw?: number }> = ({ p, a, b, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    {[0, 1, 2, 3, 4].map((i) => (
      <B key={i} s={[0.32, 1.7, 1.4]} p={[-0.64 + i * 0.32, 0.85 + 0.35, 0]} c={i % 2 ? a : b} rough={0.7} round={0.01} />
    ))}
    <B s={[1.9, 0.12, 1.7]} p={[0, 2.12, 0]} c="#ffffff" />
    <mesh geometry={geoOf("hutRoof", () => new THREE.ConeGeometry(1.35, 0.6, 4))} material={plastic(b, { rough: 0.6, flat: true })} position={[0, 2.48, 0]} rotation={[0, Math.PI / 4, 0]} castShadow />
    <B s={[0.6, 1.1, 0.05]} p={[0, 0.9, 0.72]} c="#ffffff" />
    <B s={[1.9, 0.35, 1.6]} p={[0, 0.17, 0]} c="#c89a5a" />
    <Blob p={[0, 0.005, 0]} sx={2.4} sz={2.1} op={0.45} />
  </group>
);
export const Boardwalk: React.FC = () => (
  <>
    <Ground c="#f0d79c" />
    {/* the sea: from z = -7 back, bright and slightly glowing so it reads in every grade */}
    <mesh geometry={geoOf("sea", () => new THREE.PlaneGeometry(200, 120))} material={plastic("#2f9bd6", { rough: 0.15, emissive: "#1a6fb0", ei: 0.25 })} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -67]} receiveShadow />
    {[-12, -6, 0, 6, 12].map((x, i) => (
      <B key={i} s={[3.2, 0.03, 0.18]} p={[x + (i % 2) * 1.5, 0.04, -7.4 - (i % 3) * 0.9]} c="#e8f8ff" round={0.01} />
    ))}
    {/* the plank deck: x from -9 to 9, z from -1.6 to 1.6 */}
    {Array.from({ length: 16 }, (_, i) => (
      <B key={i} s={[18, 0.12, 0.19]} p={[0, 0.06, -1.5 + i * 0.2]} c={i % 3 === 0 ? "#b07c48" : i % 3 === 1 ? "#c48c55" : "#a87142"} rough={0.8} round={0.02} />
    ))}
    {/* rails on the sea side */}
    {Array.from({ length: 10 }, (_, i) => (
      <B key={i} s={[0.14, 0.95, 0.14]} p={[-8.5 + i * 1.9, 0.55, -1.72]} c="#ffffff" />
    ))}
    <B s={[18, 0.1, 0.12]} p={[0, 1.0, -1.72]} c="#ffffff" />
    <B s={[18, 0.08, 0.1]} p={[0, 0.6, -1.72]} c="#ffffff" />
    {/* the pier into the sea */}
    <B s={[2.4, 0.15, 9]} p={[4.5, 0.25, -6.5]} c="#b07c48" />
    {[-1, 1].map((s) => [0, 1, 2, 3].map((k) => <Cyl key={`${s}${k}`} r={0.13} h={1.2} p={[4.5 + s * 1.1, -0.2, -3 - k * 2.4]} c="#7a5230" />))}
    {/* lifebuoy on a post */}
    <B s={[0.14, 1.4, 0.14]} p={[-3.2, 0.75, -1.85]} c="#ffffff" />
    <mesh geometry={geoOf("buoy", () => new THREE.TorusGeometry(0.32, 0.1, 12, 24))} material={plastic("#ff4a3a", { rough: 0.4 })} position={[-3.2, 1.1, -1.72]} castShadow />
    {/* beach huts behind the deck on the sand (the near side) */}
    <Hut p={[-5.5, 0, -3.2]} a="#ff6a8a" b="#ffffff" />
    <Hut p={[-2.9, 0, -3.4]} a="#3fc0e8" b="#ffffff" />
    <Hut p={[-0.3, 0, -3.2]} a="#ffd23a" b="#ffffff" />
    {/* umbrella */}
    <Cyl r={0.04} h={2.1} p={[2.2, 1.05, 2.6]} c="#ffffff" />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <mesh key={i} geometry={geoOf("umb", () => new THREE.ConeGeometry(1.1, 0.5, 6, 1, true, 0, Math.PI / 3))} material={plastic(i % 2 ? "#ff5a4a" : "#ffffff", { rough: 0.6, side: THREE.DoubleSide })} position={[2.2, 2.2, 2.6]} rotation={[0, (i * Math.PI) / 3, 0]} castShadow />
    ))}
    <Blob p={[2.2, 0.005, 2.6]} sx={2.2} sz={2.2} op={0.35} />
    {/* lighthouse far out */}
    <group position={[-14, 0, -26]}>
      <Cyl r={1.1} r2={0.8} h={7} p={[0, 3.5, 0]} c="#ffffff" />
      {[1.5, 4.2].map((y) => <Cyl key={y} r={1.03} r2={0.95} h={1.1} p={[0, y, 0]} c="#e8402a" />)}
      <Cyl r={0.9} h={1.0} p={[0, 7.5, 0]} c="#fff2a0" emissive="#ffd860" ei={0.8} />
      <mesh geometry={geoOf("lhRoof", () => new THREE.ConeGeometry(1.1, 0.9, 10))} material={plastic("#e8402a", { rough: 0.5 })} position={[0, 8.45, 0]} castShadow />
    </group>
  </>
);

// ------------------------------------------------------------------ schoolyard
export const Schoolyard: React.FC<{ t?: number }> = ({ t = 0 }) => (
  <>
    <Ground c="#5a9a34" />
    {/* the playground: asphalt with painted lines and a hopscotch */}
    <B s={[16, 0.03, 9]} p={[0, 0.015, -1]} c="#7d8594" rough={0.95} round={0.01} />
    {[[0, 1.6], [0, 2.2], [-0.32, 2.8], [0.32, 2.8], [0, 3.4], [-0.32, 4.0], [0.32, 4.0], [0, 4.6]].map(([x, z], i) => (
      <B key={i} s={[0.56, 0.008, 0.56]} p={[x + 3, 0.035, z - 1]} c={["#ffd23a", "#ff6a8a", "#3fc0e8", "#7ed321"][i % 4]} round={0.003} />
    ))}
    <mesh geometry={geoOf("courtRing", () => new THREE.RingGeometry(1.6, 1.7, 40))} material={plastic("#ffffff", { rough: 0.8 })} rotation={[-Math.PI / 2, 0, 0]} position={[-3.5, 0.034, 0]} />
    {/* the school: red brick, white trim, a clock, a flag */}
    <group position={[0, 0, -7]}>
      <B s={[13, 5.2, 3]} p={[0, 2.6, 0]} c="#c8503a" rough={0.85} round={0.06} />
      <B s={[13.3, 0.35, 3.3]} p={[0, 5.3, 0]} c="#f4f0e8" />
      <B s={[4, 2.2, 3.1]} p={[0, 6.5, 0]} c="#c8503a" rough={0.85} />
      <mesh geometry={geoOf("schoolRoof", () => new THREE.ConeGeometry(2.9, 1.3, 4))} material={plastic("#3a4a6a", { rough: 0.6, flat: true })} position={[0, 8.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow />
      <Cyl r={0.75} h={0.12} p={[0, 6.6, 1.58]} rot={[Math.PI / 2, 0, 0]} c="#ffffff" seg={32} />
      <B s={[0.06, 0.55, 0.04]} p={[0, 6.78, 1.66]} c="#1a1a2a" r={[0, 0, (t * 0.2) % (Math.PI * 2)]} />
      <B s={[0.06, 0.4, 0.04]} p={[0.12, 6.62, 1.67]} c="#1a1a2a" r={[0, 0, -1.1]} />
      {[-5, -3, 3, 5].map((x) => [1.6, 3.8].map((y) => (
        <group key={`${x}${y}`} position={[x, y, 1.51]}>
          <B s={[1.3, 1.2, 0.08]} p={[0, 0, 0]} c="#ffffff" />
          <B s={[1.1, 1.0, 0.06]} p={[0, 0, 0.02]} c="#8ec9f2" rough={0.15} />
        </group>
      )))}
      <B s={[2.2, 2.6, 0.14]} p={[0, 1.3, 1.52]} c="#2f63c9" />
      <B s={[2.6, 0.5, 0.2]} p={[0, 2.85, 1.55]} c="#f5c400" />
      <B s={[4, 0.3, 1.4]} p={[0, 0.15, 2.1]} c="#d8d0c0" />
      <Cyl r={0.06} h={7} p={[-7.5, 3.5, 1.5]} c="#e8e8f0" rough={0.25} />
      <B s={[1.2, 0.75, 0.04]} p={[-6.85, 6.5, 1.5]} c="#ff4a5a" r={[0, 0, 0.04 * Math.sin(t * 3)]} />
      <Blob p={[0, 0.02, 1.6]} sx={14} sz={1.6} op={0.4} />
    </group>
    {/* slide */}
    <group position={[-5, 0, -2]} rotation={[0, 0.5, 0]}>
      {[-0.45, 0.45].map((x) => <B key={x} s={[0.1, 2.0, 0.1]} p={[x, 1.0, -0.8]} c="#3fc0e8" />)}
      <B s={[1.0, 0.1, 1.0]} p={[0, 2.0, -0.8]} c="#ffd23a" />
      <B s={[0.9, 0.08, 2.9]} p={[0, 1.05, 0.55]} r={[-0.72, 0, 0]} c="#ff4a5a" rough={0.25} />
      {[0, 1, 2, 3].map((k) => <B key={k} s={[0.8, 0.06, 0.12]} p={[0, 0.4 + k * 0.45, -1.35]} c="#3fc0e8" />)}
      <Blob p={[0, 0.03, 0]} sx={1.8} sz={3.2} op={0.35} />
    </group>
    {/* swings */}
    <group position={[5.2, 0, -2.6]}>
      {[-1.3, 1.3].map((x) => <B key={x} s={[0.12, 2.4, 0.12]} p={[x, 1.2, 0]} c="#7ed321" />)}
      <B s={[2.8, 0.12, 0.12]} p={[0, 2.4, 0]} c="#7ed321" />
      {[-0.55, 0.55].map((x, i) => (
        <group key={x} position={[x, 2.4, 0]} rotation={[0.25 * Math.sin(t * 1.6 + i * 2), 0, 0]}>
          {[-0.2, 0.2].map((dx) => <B key={dx} s={[0.03, 1.8, 0.03]} p={[dx, -0.9, 0]} c="#c8c8d0" round={0.01} />)}
          <B s={[0.5, 0.06, 0.24]} p={[0, -1.8, 0]} c="#ff6a8a" />
        </group>
      ))}
      <Blob p={[0, 0.03, 0]} sx={3.2} sz={1.4} op={0.35} />
    </group>
    {/* basketball hoop */}
    <group position={[-3.5, 0, 2.4]} rotation={[0, Math.PI, 0]}>
      <Cyl r={0.08} h={3.0} p={[0, 1.5, 0]} c="#3a4a6a" />
      <B s={[1.4, 0.95, 0.06]} p={[0, 3.1, 0.15]} c="#ffffff" />
      <mesh geometry={geoOf("hoop", () => new THREE.TorusGeometry(0.24, 0.025, 8, 24))} material={plastic("#ff7a12", { rough: 0.4 })} position={[0, 2.8, 0.45]} rotation={[Math.PI / 2, 0, 0]} castShadow />
    </group>
    {[-9, 9].map((x) => <Tree key={x} p={[x, 0, -4]} s={0.9} seed={x} />)}
  </>
);

// ------------------------------------------------------------------ snow village
const SnowPine: React.FC<{ p: V3; s?: number; seed?: number }> = ({ p, s = 1, seed = 0 }) => (
  <group position={p} scale={s}>
    <Tree p={[0, 0, 0]} kind="pine" seed={seed} />
    {[0, 1, 2].map((i) => (
      <mesh key={i} geometry={geoOf(`snowCap${i}`, () => new THREE.ConeGeometry((1.3 - i * 0.32) * 0.62, 0.55, 8))} material={plastic("#f8fbff", { rough: 0.7, flat: true })} position={[0, 2.45 + i * 0.85, 0]} rotation={[0, seed + i, 0]} castShadow />
    ))}
  </group>
);
const Cabin: React.FC<{ p: V3; wall: string; door: string; yaw?: number; s?: number }> = ({ p, wall, door, yaw = 0, s = 1 }) => (
  <group position={p} rotation={[0, yaw, 0]} scale={s}>
    {Array.from({ length: 6 }, (_, i) => (
      <B key={i} s={[3.6, 0.36, 2.8]} p={[0, 0.18 + i * 0.36, 0]} c={i % 2 ? wall : "#8a5530"} rough={0.85} round={0.08} />
    ))}
    {[-1, 1].map((sx) => (
      <B key={sx} s={[2.25, 0.18, 3.3]} p={[sx * 0.95, 2.75, 0]} r={[0, 0, -sx * 0.6]} c="#f8fbff" rough={0.7} round={0.08} />
    ))}
    <B s={[0.9, 1.5, 0.1]} p={[0.7, 0.75, 1.42]} c={door} />
    <B s={[0.8, 0.7, 0.08]} p={[-0.9, 1.3, 1.42]} c="#ffd98a" emissive="#ffb84a" ei={0.6} rough={0.3} />
    <B s={[0.5, 1.2, 0.5]} p={[1.1, 3.2, -0.6]} c="#9a9aa8" />
    <B s={[0.62, 0.16, 0.62]} p={[1.1, 3.85, -0.6]} c="#f8fbff" />
    <Blob p={[0, 0.01, 0]} sx={4.6} sz={3.8} op={0.4} />
  </group>
);
const Snowman: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    {[[0.42, 0.4], [0.3, 1.05], [0.22, 1.55]].map(([r, y], i) => (
      <mesh key={i} geometry={geoOf(`snowball${i}`, () => new THREE.IcosahedronGeometry(r, 2))} material={plastic("#ffffff", { rough: 0.7 })} position={[0, y, 0]} castShadow receiveShadow />
    ))}
    <mesh geometry={geoOf("carrot", () => new THREE.ConeGeometry(0.05, 0.28, 10))} material={plastic("#ff7a12", { rough: 0.5 })} position={[0, 1.55, 0.33]} rotation={[Math.PI / 2, 0, 0]} castShadow />
    {[-0.08, 0.08].map((x) => <B key={x} s={[0.06, 0.06, 0.03]} p={[x, 1.63, 0.2]} c="#1a1a22" round={0.01} />)}
    <B s={[0.5, 0.06, 0.5]} p={[0, 1.76, 0]} c="#1a1a22" />
    <B s={[0.32, 0.3, 0.32]} p={[0, 1.93, 0]} c="#1a1a22" />
    <B s={[0.62, 0.1, 0.62]} p={[0, 1.27, 0]} c="#e8402a" round={0.04} />
    <Blob p={[0, 0.01, 0]} sx={1.2} sz={1.2} op={0.4} />
  </group>
);
export const SnowVillage: React.FC = () => (
  <>
    <Ground c="#d8e4f4" />
    {/* a trodden path */}
    <B s={[2.2, 0.02, 22]} p={[0, 0.01, -4]} c="#b8c8e0" round={0.008} />
    <Cabin p={[-4.2, 0, -5]} wall="#c97a3a" door="#e8402a" yaw={0.35} />
    <Cabin p={[3.9, 0, -6.2]} wall="#b86a32" door="#2f63c9" yaw={-0.3} />
    <Cabin p={[-1.2, 0, -12]} wall="#c97a3a" door="#2fb7a8" s={0.9} />
    {[[-8, -2], [-7, -9], [7.5, -2.5], [8.5, -10], [-3, -17], [3.5, -15], [11, -6], [-11, -5]].map(([x, z], i) => (
      <SnowPine key={i} p={[x, 0, z]} s={0.9 + (i % 3) * 0.2} seed={i} />
    ))}
    <Snowman p={[2.3, 0, -1.4]} yaw={-0.4} />
    {[-1.6, 1.6].map((x) => (
      <group key={x} position={[x, 0, -3.2]}>
        <Cyl r={0.06} h={2.4} p={[0, 1.2, 0]} c="#2a2a3a" />
        <B s={[0.36, 0.42, 0.36]} p={[0, 2.55, 0]} c="#fff2c0" emissive="#ffc860" ei={0.7} />
        <B s={[0.44, 0.1, 0.44]} p={[0, 2.82, 0]} c="#f8fbff" />
      </group>
    ))}
    {/* a sled */}
    <group position={[-2.2, 0, 1.2]} rotation={[0, 0.6, 0]}>
      <B s={[0.6, 0.08, 1.2]} p={[0, 0.22, 0]} c="#e8402a" />
      {[-0.26, 0.26].map((x) => <B key={x} s={[0.05, 0.06, 1.35]} p={[x, 0.05, 0.05]} c="#c8c8d0" round={0.02} />)}
      {[-0.26, 0.26].map((x) => [-0.4, 0.4].map((z) => <B key={`${x}${z}`} s={[0.05, 0.18, 0.05]} p={[x, 0.13, z]} c="#c8c8d0" round={0.01} />))}
      <Blob p={[0, 0.01, 0]} sx={1.0} sz={1.6} op={0.35} />
    </group>
  </>
);
