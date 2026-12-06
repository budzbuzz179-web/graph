// Sets for "The Coin on Stonepeak". Units: metres, +y up. Characters face +z at yaw 0.
//   home   - the living room (reuses ai/sets Home, no party): the couch, the TV, the table with Dad's burger
//   news   - the TV news studio: the mayor's desk, a picture of Stonepeak with the coin
//   street - the town street along z (the mountain far off toward -z), sidewalks at |x| 2.5..4.5, houses at |x| ~8
//   base   - the end of the road at the foot of Stonepeak: gate + guard dog, the STONEPEAK sign, the chairlift bottom
//            station with the operator's booth, the trail start, the news van with a big screen
//   slope  - the mountainside: ground y = -z * SLOPE for z < 0, the cable over x = 0 at 4.6 m above the ground, towers
//   peak   - the flat summit (y = 0 for z < 3), the coin on its rock, the slope falling away toward +z to the town
import React from "react";
import * as THREE from "three";
import { geoOf, plastic } from "../blocky/mat";
import type { V3 } from "../blocky/motion";
import { hash } from "../blocky/motion";
import { Blob } from "../blocky/Contact";
import { Tree } from "../blocky/World";
import { B, Cyl, Panel, tmat } from "../ai/sets";
import { Cable, Drone, LiftChair, LiftTower } from "./props";

export const SLOPE = 0.53;
export const slopeY = (z: number) => (z < 0 ? -z * SLOPE : 0);
export const CABLE_H = 4.6; // grip above the ground on the slope (the seat is 2.32 below the grip)
export const SEAT_DROP = 2.32;
export const BASE = { truck: [1.4, 3.2] as [number, number], gate: [-1.6, 7.6] as [number, number], station: [4.8, -1.6] as [number, number], booth: [7.0, -0.2] as [number, number], trail: [-3.2, -5.5] as [number, number], van: [-4.6, -2.2] as [number, number], slopeZ: -7 };
export const baseY = (z: number) => (z < BASE.slopeZ ? (BASE.slopeZ - z) * SLOPE : 0);
export const PEAK = { rock: [0, 1.0] as [number, number], edge: 6.8 };
export const peakY = (z: number) => (z > PEAK.edge ? -(z - PEAK.edge) * SLOPE * 1.2 : 0);

const Ground: React.FC<{ c: string; size?: number; p?: V3; r?: V3; tex?: "plaster" | "fabric" }> = ({ c, size = 260, p = [0, 0, 0], r = [-Math.PI / 2, 0, 0], tex }) => (
  <mesh geometry={geoOf(`cground${size}`, () => new THREE.PlaneGeometry(size, size))} material={tex ? tmat(c, tex, size / 6, size / 6) : plastic(c, { rough: 0.92 })} rotation={r} position={p} receiveShadow />
);

// ------------------------------------------------------------------ mountains
const rockMat = (c: string) => plastic(c, { rough: 0.9, flat: true });
const Peaky: React.FC<{ p: V3; r: number; h: number; c?: string; snow?: number; seed?: number }> = ({ p, r, h, c = "#7a7484", snow = 0.3, seed = 0 }) => (
  <group position={p} rotation={[0, seed, 0]}>
    <mesh geometry={geoOf(`mtn${r}|${h}`, () => new THREE.ConeGeometry(r, h, 7, 3))} material={rockMat(c)} position={[0, h / 2, 0]} receiveShadow />
    <mesh geometry={geoOf(`mtnSnow${r}|${h}|${snow}`, () => new THREE.ConeGeometry(r * snow * 1.02, h * snow * 1.02, 7, 1))} material={rockMat("#f4f6fb")} position={[0, h * (1 - snow / 2) + 0.01 * h, 0]} />
  </group>
);
/** Stonepeak far away (street, home window, base backdrop) */
export const Stonepeak: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Peaky p={[0, 0, 0]} r={60} h={95} c="#6f6878" snow={0.28} />
    <Peaky p={[-70, 0, 20]} r={45} h={55} c="#7d7888" snow={0.2} seed={1} />
    <Peaky p={[75, 0, 15]} r={50} h={62} c="#776f80" snow={0.22} seed={2} />
    {/* a tiny coin twinkle on the summit */}
    <mesh geometry={geoOf("summitStar", () => new THREE.SphereGeometry(1.6, 10, 8))} material={plastic("#ffd23a", { emissive: "#ffc020", ei: 4 })} position={[0, 96.5, 0]} />
  </group>
);

// ------------------------------------------------------------------ home window view is not needed: the living room is enclosed

// ------------------------------------------------------------------ news studio
export const Studio: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Ground c="#2a2f4a" size={30} />
    <B s={[14, 6, 0.2]} p={[0, 3, -3.2]} c="#1f2a5a" rough={0.6} />
    {/* the big picture of Stonepeak with the coin on top */}
    <group position={[0, 2.35, -3.05]}>
      <B s={[4.2, 2.6, 0.08]} p={[0, 0, 0]} c="#8ec9f2" rough={0.4} emissive="#8ec9f2" ei={0.25} />
      <mesh geometry={geoOf("studioMtn", () => new THREE.ConeGeometry(1.3, 1.9, 6))} material={plastic("#6f6878", { rough: 0.8, flat: true })} position={[0, -0.25, 0.08]} scale={[1, 1, 0.1]} />
      <mesh geometry={geoOf("studioSnow", () => new THREE.ConeGeometry(0.45, 0.66, 6))} material={plastic("#f4f6fb", { rough: 0.8, flat: true })} position={[0, 0.38, 0.09]} scale={[1, 1, 0.1]} />
      <mesh geometry={geoOf("studioCoin", () => new THREE.CylinderGeometry(0.2, 0.2, 0.04, 28))} material={plastic("#ffd23a", { emissive: "#ffb000", ei: 1.2 + 0.6 * Math.sin(t * 5) })} position={[0, 0.92, 0.1]} rotation={[Math.PI / 2, 0, 0]} />
      <Panel p={[0, -1.05, 0.06]} w={2.6} h={0.4} lines={["STONEPEAK"]} bg="#ffd23a" fg="#1a1a2a" />
    </group>
    {[-4.2, 4.2].map((x) => <B key={x} s={[2.4, 4.2, 0.1]} p={[x, 2.4, -3.0]} c="#2f4aa8" emissive="#3a5ad8" ei={0.35} />)}
    {/* desk */}
    <B s={[2.6, 0.95, 0.9]} p={[0, 0.475, 0.55]} c="#e8e8f0" round={0.06} />
    <B s={[2.62, 0.25, 0.92]} p={[0, 0.75, 0.55]} c="#c8282a" round={0.04} />
    <Panel p={[0, 0.45, 1.01]} w={1.6} h={0.4} lines={["TOWN NEWS"]} bg="#1f2a5a" fg="#ffffff" />
    <B s={[0.25, 0.04, 0.18]} p={[0.7, 0.97, 0.45]} c="#f4f4f2" round={0.01} />
    <Cyl r={0.04} h={0.12} p={[-0.6, 1.02, 0.5]} c="#2a2a30" />
  </>
);

// ------------------------------------------------------------------ the town street
const HOUSE_COLS: [string, string][] = [["#f4e3c8", "#c84a3a"], ["#bcd8f4", "#3a4a6a"], ["#ffd8a8", "#6a4a3a"], ["#d8f0c8", "#a83a3a"], ["#f4c8d8", "#4a5a7a"], ["#fff0b0", "#3a6a4a"]];
const House: React.FC<{ p: V3; yaw: number; i: number }> = ({ p, yaw, i }) => {
  const [wall, roof] = HOUSE_COLS[i % HOUSE_COLS.length];
  const w = 5 + 1.2 * hash(i * 3.3), h = 3.2 + 0.6 * hash(i * 1.7);
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <B s={[w, h, 4.2]} p={[0, h / 2, 0]} c={wall} round={0.05} tex="plaster" />
      <mesh geometry={geoOf(`roof${i}`, () => new THREE.CylinderGeometry(0.01, (w / 2 + 0.4) * 1.414, 1.8, 4, 1))} material={plastic(roof, { rough: 0.75, flat: true })} position={[0, h + 0.9, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 4.6 / (w + 0.8)]} castShadow receiveShadow />
      <B s={[1.0, 2.0, 0.1]} p={[0.9, 1.0, 2.12]} c="#7a4a2a" tex="wood" />
      <B s={[1.4, 0.18, 0.9]} p={[0.9, 0.09, 2.5]} c="#c8c0b0" />
      {[-1.5, 2.6].map((x) => x < w / 2 ? (
        <group key={x} position={[x - 0.3, 1.8, 2.12]}>
          <B s={[1.1, 1.0, 0.08]} p={[0, 0, 0]} c="#ffffff" />
          <B s={[0.9, 0.8, 0.06]} p={[0, 0, 0.02]} c="#8ec9f2" rough={0.15} emissive="#bfe8ff" ei={0.15} />
        </group>
      ) : null)}
      {/* white picket fence along the front */}
      {Array.from({ length: 9 }, (_, k) => <B key={k} s={[0.1, 0.8, 0.06]} p={[-w / 2 + 0.3 + k * (w - 0.6) / 8, 0.4, 3.6]} c="#f8f8f4" round={0.02} />)}
      <B s={[w - 0.4, 0.08, 0.05]} p={[0, 0.55, 3.6]} c="#f8f8f4" />
      <Blob p={[0, 0.01, 0]} sx={w + 1.4} sz={5.6} op={0.45} />
    </group>
  );
};
export const Street: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Ground c="#4f8f2c" size={600} />
    {/* road with dashes, sidewalks with kerbs */}
    <B s={[5, 0.04, 260]} p={[0, 0.02, -100]} c="#5a5e68" rough={0.95} round={0.01} />
    {Array.from({ length: 52 }, (_, i) => <B key={i} s={[0.16, 0.01, 1.6]} p={[0, 0.045, 28 - i * 5]} c="#f4e8b0" round={0.004} />)}
    {[-1, 1].map((sd) => (
      <group key={sd}>
        <B s={[2.0, 0.14, 260]} p={[sd * 3.5, 0.07, -100]} c="#c8c4bc" rough={0.9} round={0.02} tex="plaster" />
        <B s={[0.12, 0.16, 260]} p={[sd * 2.52, 0.08, -100]} c="#9a968e" round={0.02} />
      </group>
    ))}
    {Array.from({ length: 18 }, (_, i) => (
      <House key={i} p={[(i % 2 ? 1 : -1) * 9, 0, 24 - Math.floor(i / 2) * 9]} yaw={(i % 2 ? -1 : 1) * Math.PI / 2} i={i} />
    ))}
    {Array.from({ length: 16 }, (_, i) => <Tree key={i} p={[(i % 2 ? 1 : -1) * 5.4, 0, 20 - i * 6]} s={0.8 + 0.2 * hash(i)} seed={i} />)}
    {/* a mailbox and a fire hydrant on the left sidewalk, near Milo */}
    <B s={[0.1, 1.0, 0.1]} p={[-4.2, 0.6, 5.2]} c="#6a4a2a" />
    <B s={[0.36, 0.3, 0.5]} p={[-4.2, 1.2, 5.2]} c="#2f63c9" round={0.1} />
    <Cyl r={0.14} h={0.55} p={[4.5, 0.42, -1.5]} c="#e8302a" />
    <mesh geometry={geoOf("hydTop", () => new THREE.SphereGeometry(0.14, 12, 8))} material={plastic("#e8302a", { rough: 0.4 })} position={[4.5, 0.7, -1.5]} castShadow />
    <Stonepeak p={[0, -2, -260]} />
  </>
);

// ------------------------------------------------------------------ the foot of Stonepeak
const Fence: React.FC<{ a: [number, number]; b: [number, number]; c?: string }> = ({ a, b, c = "#a8784a" }) => {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.9));
  const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return (
    <>
      {Array.from({ length: n + 1 }, (_, i) => <B key={i} s={[0.12, 1.0, 0.12]} p={[a[0] + ((b[0] - a[0]) * i) / n, 0.5, a[1] + ((b[1] - a[1]) * i) / n]} c={c} tex="wood" />)}
      {[0.4, 0.8].map((y) => <B key={y} s={[0.06, 0.1, len]} p={[(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2]} r={[0, yaw, 0]} c={c} tex="wood" />)}
    </>
  );
};
export const Base: React.FC<{ t: number; crowd: boolean; screen: string[] }> = ({ t, crowd, screen }) => (
  <>
    <Ground c="#5a8f34" size={600} />
    {/* the road ends in a gravel lot */}
    <B s={[5, 0.04, 60]} p={[0, 0.02, 40]} c="#5a5e68" rough={0.95} round={0.01} />
    <B s={[22, 0.03, 13]} p={[0, 0.015, 1.5]} c="#b8ae9a" rough={0.95} round={0.01} />
    {/* the mountainside rising toward -z */}
    <mesh geometry={geoOf("baseSlope", () => new THREE.PlaneGeometry(220, 140, 40, 30))} material={plastic("#6a8a4a", { rough: 0.95, flat: true })} position={[0, 70 * Math.sin(Math.atan(SLOPE)) - 0.02, BASE.slopeZ - 70 * Math.cos(Math.atan(SLOPE))]} rotation={[-Math.PI / 2 + Math.atan(SLOPE), 0, 0]} receiveShadow />
    {Array.from({ length: 22 }, (_, i) => {
      const x = (hash(i * 4.1) - 0.5) * 46, z = BASE.slopeZ - 3 - hash(i * 2.3) * 40;
      return Math.abs(x) < 2 || Math.abs(x + 3.2) < 1.5 ? null : <Tree key={i} p={[x, baseY(z), z]} s={0.9 + 0.4 * hash(i)} kind="pine" seed={i} />;
    })}
    {/* the trail: stones up the slope */}
    {Array.from({ length: 16 }, (_, i) => {
      const z = BASE.trail[1] - i * 1.6, x = BASE.trail[0] + 1.2 * Math.sin(i * 0.8);
      return <B key={i} s={[1.1, 0.06, 1.2]} p={[x, baseY(z) + 0.04, z]} r={[Math.atan(SLOPE), 0, 0]} c="#c8b890" rough={0.95} round={0.02} />;
    })}
    <Peaky p={[0, 18, -120]} r={70} h={90} c="#6f6878" snow={0.32} />
    {/* the STONEPEAK sign */}
    <group position={[-1.8, 0, -3.6]} rotation={[0, 0.3, 0]}>
      {[-1.1, 1.1].map((x) => <B key={x} s={[0.18, 2.4, 0.18]} p={[x, 1.2, 0]} c="#7a4a2a" tex="wood" />)}
      <B s={[2.8, 1.0, 0.14]} p={[0, 1.95, 0]} c="#8a5a32" tex="wood" />
      <Panel p={[0, 1.95, 0.08]} w={2.5} h={0.75} lines={["STONEPEAK"]} bg="#8a5a32" fg="#fff4d0" />
      <Blob p={[0, 0.02, 0]} sx={3} sz={0.8} op={0.4} />
    </group>
    {/* the gate where the guard dog lives */}
    <Fence a={[-6.5, BASE.gate[1] - 0.8]} b={[-2.4, BASE.gate[1] - 0.8]} />
    <group position={[-3.6, 0, BASE.gate[1] - 1.8]}>
      <B s={[1.2, 0.9, 1.2]} p={[0, 0.45, 0]} c="#c84a3a" tex="wood" />
      <mesh geometry={geoOf("kennelRoof", () => new THREE.ConeGeometry(1.0, 0.6, 4))} material={plastic("#6a3a2a", { flat: true })} position={[0, 1.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow />
      <B s={[0.5, 0.55, 0.04]} p={[0, 0.3, 0.6]} c="#2a1a14" />
      <Blob p={[0, 0.02, 0]} sx={1.6} sz={1.6} op={0.45} />
    </group>
    {/* chairlift bottom station + the operator's booth */}
    <group position={[BASE.station[0], 0, BASE.station[1]]}>
      <B s={[3.2, 0.3, 3.0]} p={[0, 0.15, 0]} c="#9a9aa8" tex="metal" />
      {[-1.3, 1.3].map((x) => <B key={x} s={[0.3, 3.4, 0.3]} p={[x, 1.7, -0.9]} c="#8a8a98" />)}
      <B s={[3.4, 0.5, 2.2]} p={[0, 3.4, -0.9]} c="#e8302a" round={0.06} />
      <Cyl r={1.0} h={0.25} p={[0, 3.0, -0.9]} c="#3a3a48" seg={24} />
      <Panel p={[0, 3.4, 0.22]} w={2.6} h={0.4} lines={["CHAIRLIFT"]} bg="#e8302a" fg="#ffffff" />
    </group>
    <group position={[BASE.booth[0], 0, BASE.booth[1] - 0.6]}>
      <B s={[1.6, 2.4, 1.4]} p={[0, 1.2, -0.3]} c="#f4e3c8" tex="plaster" />
      <B s={[1.2, 0.8, 0.06]} p={[0, 1.6, 0.42]} c="#8ec9f2" rough={0.15} />
      <B s={[1.9, 0.15, 1.7]} p={[0, 2.5, -0.3]} c="#c84a3a" />
      {/* the control panel + lever in front of the booth */}
      <B s={[0.8, 1.0, 0.5]} p={[-0.2, 0.5, 1.45]} c="#5a6a7a" tex="metal" />
      <B s={[0.3, 0.1, 0.06]} p={[-0.45, 0.85, 1.71]} c="#3aff6a" emissive="#3aff6a" ei={1.2} />
      <B s={[0.06, 0.45, 0.06]} p={[0.05, 1.2, 1.35]} r={[0.5, 0, 0]} c="#c8c8d0" />
      <mesh geometry={geoOf("leverKnob", () => new THREE.SphereGeometry(0.07, 12, 8))} material={plastic("#e8302a", { rough: 0.3 })} position={[0.05, 1.42, 1.47]} castShadow />
      <Blob p={[0, 0.02, 0]} sx={2.2} sz={2.4} op={0.45} />
    </group>
    {/* the news van with its big screen (the town watches the hunt on it) */}
    <group position={[BASE.van[0], 0, BASE.van[1]]} rotation={[0, 0.55, 0]}>
      <B s={[2.2, 2.0, 4.0]} p={[0, 1.3, 0]} c="#f4f4f2" round={0.12} />
      <Panel p={[1.11, 1.4, 0]} w={3.2} h={0.6} lines={["TOWN NEWS"]} bg="#1f2a5a" fg="#ffffff" yaw={Math.PI / 2} />
      {[[-1, -1.3], [1, -1.3], [-1, 1.3], [1, 1.3]].map(([x, z], i) => <Cyl key={i} r={0.36} h={0.26} p={[x, 0.36, z]} rot={[0, 0, Math.PI / 2]} c="#1a1a20" seg={18} />)}
      <B s={[0.2, 2.2, 0.2]} p={[0, 3.3, 0.6]} c="#8a8a98" />
      <B s={[3.6, 2.2, 0.16]} p={[0, 5.4, 0.6]} c="#1a1a20" round={0.06} />
      <Panel p={[0, 5.4, 0.7]} w={3.3} h={1.9} lines={screen} bg="#14244a" fg="#ffd23a" />
      <Blob p={[0, 0.02, 0]} sx={2.8} sz={4.6} op={0.5} />
    </group>
    {crowd ? null : null}
    {/* the town around the end of the road: houses, trees, parked cars, bunting (the background behind the crowd) */}
    {Array.from({ length: 30 }, (_, i) => {
      // three rows each side of the road, out to the edge of town
      const side = i % 2 ? 1 : -1, row = Math.floor(i / 10), k = Math.floor((i % 10) / 2);
      const z = 13 + k * 5.6 + row * 2.4, x = side * (6.5 + row * 6.0 + 1.2 * hash(i * 3.3));
      const c = ["#f4c8a0", "#bcd8f0", "#f0e0a0", "#d8c0f0", "#c8e8c0", "#f8d0d8", "#e8e0d0", "#a8d8d8"][i % 8];
      return (
        <group key={`h${i}`} position={[x, 0, z]} rotation={[0, side * -Math.PI / 2, 0]}>
          <B s={[4.0, 2.8, 3.4]} p={[0, 1.4, 0]} c={c} tex="plaster" />
          <mesh geometry={geoOf("baseHouseRoof", () => new THREE.ConeGeometry(3.0, 1.4, 4))} material={plastic(i % 3 ? "#b84a3a" : "#5a6a8a", { flat: true })} position={[0, 3.5, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.85]} castShadow />
          <B s={[0.8, 1.4, 0.06]} p={[0, 0.7, 1.72]} c="#6a4a2a" />
          {[-1.2, 1.2].map((wx) => <B key={wx} s={[0.7, 0.7, 0.06]} p={[wx, 1.7, 1.72]} c="#8ec9f2" rough={0.15} />)}
        </group>
      );
    })}
    {Array.from({ length: 14 }, (_, i) => <Tree key={`bt${i}`} p={[(i % 2 ? 1 : -1) * (4.2 + hash(i) * 0.6), 0, 15.5 + i * 2.6]} s={0.8 + 0.3 * hash(i * 2)} seed={i + 20} />)}
    {/* the town hall and a water-free clock tower at the end of the street */}
    <group position={[0, 0, 46]}>
      <B s={[8, 4.2, 4]} p={[0, 2.1, 0]} c="#f4e3c8" tex="plaster" />
      <B s={[8.6, 0.4, 4.4]} p={[0, 4.4, 0]} c="#c84a3a" />
      <B s={[2, 3, 2]} p={[0, 6.1, 0]} c="#f4e3c8" tex="plaster" />
      <mesh geometry={geoOf("hallRoof", () => new THREE.ConeGeometry(1.6, 1.6, 4))} material={plastic("#c84a3a", { flat: true })} position={[0, 8.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow />
      <Cyl r={0.6} h={0.06} p={[0, 6.3, -1.02]} rot={[Math.PI / 2, 0, 0]} c="#ffffff" seg={24} />
      {[-2.6, -0.9, 0.9, 2.6].map((x) => <B key={x} s={[0.9, 1.3, 0.06]} p={[x, 2.4, -2.02]} c="#8ec9f2" rough={0.15} />)}
    </group>
    {[[-3.6, 11.5, "#e8302a"], [3.8, 12.5, "#2f63c9"], [-3.7, 17.0, "#ffd23a"]].map(([x, z, c], i) => (
      <group key={`car${i}`} position={[x as number, 0, z as number]}>
        <B s={[1.7, 0.7, 3.4]} p={[0, 0.6, 0]} c={c as string} round={0.12} />
        <B s={[1.5, 0.6, 1.8]} p={[0, 1.2, -0.2]} c={c as string} round={0.12} />
        <B s={[1.52, 0.42, 1.6]} p={[0, 1.22, -0.2]} c="#8ec9f2" rough={0.15} />
        {[[-0.8, -1.1], [0.8, -1.1], [-0.8, 1.1], [0.8, 1.1]].map(([wx, wz], k) => <Cyl key={k} r={0.3} h={0.2} p={[wx, 0.3, wz]} rot={[0, 0, Math.PI / 2]} c="#1a1a20" seg={14} />)}
      </group>
    ))}
    {/* bunting across the lot */}
    {Array.from({ length: 14 }, (_, i) => {
      const x = -6 + i * (12 / 13), y = 4.2 - 0.6 * Math.sin((Math.PI * i) / 13);
      return <mesh key={`f${i}`} geometry={geoOf("flag", () => new THREE.ConeGeometry(0.18, 0.38, 3))} material={plastic(["#e8302a", "#ffd23a", "#2f63c9", "#3ad06a"][i % 4], { rough: 0.6 })} position={[x, y - 0.2, 11]} rotation={[Math.PI, 0, 0]} />;
    })}
    {[-6.2, 6.2].map((x) => <B key={`fp${x}`} s={[0.14, 4.4, 0.14]} p={[x, 2.2, 11]} c="#8a8a98" />)}
    {/* the lift cable leaving the bottom station up the mountain */}
    <Cable a={[BASE.station[0], 0.45 + SEAT_DROP, BASE.station[1] - 0.9]} b={[BASE.station[0], 0.45 + SEAT_DROP + 60 * SLOPE * 0.9, BASE.station[1] - 60]} />
    <Tree p={[9, 0, 6]} s={1.1} seed={3} />
    <Tree p={[-9, 0, 2]} s={1.2} seed={5} />
    <Tree p={[11, 0, -4]} s={1.0} kind="pine" seed={7} />
  </>
);
/** the chair grip point in the base set: loads at the station, rises toward -z */
export const baseCable = (z: number): V3 => [BASE.station[0], 0.45 + SEAT_DROP + Math.max(0, (BASE.station[1] - z) * SLOPE * 0.9), z];

// ------------------------------------------------------------------ the mountainside (chairlift ride, Brick's trail, the tumble)
export const GOAT_ROCK = { x: 1.2, z: -6.5, h: 1.75 };
export const TOWERS = [-2.4, -17.5, -32];
export const trailX = (z: number) => -2.6 + 1.9 * Math.sin(z * 0.33);
/** the top of the lift and of the trail */
export const TOP_Z = -44;
export const Slope: React.FC<{ t: number; chairs?: (t: number) => V3[]; drone?: V3 }> = ({ t, chairs, drone }) => (
  <>
    <Ground c="#5a8f34" size={600} />
    <mesh geometry={geoOf("liftSlope", () => new THREE.PlaneGeometry(200, 160, 40, 32))} material={plastic("#6a8a4a", { rough: 0.95, flat: true })} position={[0, 80 * Math.sin(Math.atan(SLOPE)) - 0.01, -80 * Math.cos(Math.atan(SLOPE))]} rotation={[-Math.PI / 2 + Math.atan(SLOPE), 0, 0]} receiveShadow />
    {/* the zig-zag trail */}
    {Array.from({ length: 44 }, (_, i) => {
      const z = 1 - i * 1.0;
      return <B key={i} s={[1.0, 0.05, 1.1]} p={[trailX(z), slopeY(z) + 0.035, z]} r={[Math.atan(SLOPE), 0, 0]} c="#c8b890" rough={0.95} round={0.02} />;
    })}
    {/* pines and boulders, kept off the trail and the cable line */}
    {Array.from({ length: 46 }, (_, i) => {
      const x = (hash(i * 4.7) - 0.5) * 40, z = 4 - hash(i * 2.9) * 50;
      if (Math.abs(x) < 2.2 || Math.abs(x - trailX(z)) < 1.6 || (x > 2 && x < 8 && z > -26)) return null;
      return <Tree key={i} p={[x, slopeY(z), z]} s={0.85 + 0.5 * hash(i * 1.3)} kind="pine" seed={i} />;
    })}
    {Array.from({ length: 14 }, (_, i) => {
      const x = (hash(i * 8.1) - 0.5) * 30, z = 2 - hash(i * 6.3) * 44;
      if (Math.abs(x) < 2.5) return null;
      return <mesh key={`r${i}`} geometry={geoOf("boulder", () => new THREE.DodecahedronGeometry(0.6, 0))} material={rockMat("#8a8494")} position={[x, slopeY(z) + 0.3, z]} rotation={[i, i * 2, 0]} scale={0.6 + hash(i) * 0.8} castShadow receiveShadow />;
    })}
    {/* the goat's rock next to the cable */}
    <mesh geometry={geoOf("goatRock", () => new THREE.DodecahedronGeometry(1.0, 0))} material={rockMat("#8a8494")} position={[GOAT_ROCK.x + 0.2, slopeY(GOAT_ROCK.z) + GOAT_ROCK.h - 0.95, GOAT_ROCK.z]} scale={[1.0, 1.0, 1.0]} castShadow receiveShadow />
    <B s={[1.1, 0.12, 1.0]} p={[GOAT_ROCK.x, slopeY(GOAT_ROCK.z) + GOAT_ROCK.h - 0.06, GOAT_ROCK.z]} c="#8a8494" round={0.05} />
    {/* towers + cable */}
    {TOWERS.map((z) => <LiftTower key={z} p={[0, slopeY(z), z]} h={CABLE_H + 0.15} />)}
    <Cable a={[0, CABLE_H, 14]} b={[0, slopeY(TOP_Z) + CABLE_H, TOP_Z]} />
    {/* the top station: the cable turns round its wheel here; the trail ends at its platform */}
    <group position={[0, slopeY(TOP_Z), TOP_Z]}>
      <B s={[7.5, 0.5, 5.0]} p={[-1.2, 0.0, -1.0]} c="#9a9aa8" tex="metal" />
      {[-1.4, 1.4].map((x) => <B key={x} s={[0.35, CABLE_H + 0.9, 0.35]} p={[x, (CABLE_H + 0.9) / 2, -1.2]} c="#8a8a98" />)}
      <Cyl r={1.2} h={0.28} p={[0, CABLE_H, -0.4]} c="#3a3a48" seg={24} />
      <B s={[3.8, 0.6, 3.0]} p={[0, CABLE_H + 1.1, -1.0]} c="#e8302a" round={0.06} />
      <Panel p={[0, CABLE_H + 1.1, 0.52]} w={3.4} h={0.45} lines={["TOP STATION"]} bg="#e8302a" fg="#ffffff" />
      <B s={[2.2, 2.4, 2.0]} p={[-3.4, 1.4, -1.6]} c="#f4e3c8" tex="plaster" />
      <B s={[2.5, 0.18, 2.3]} p={[-3.4, 2.7, -1.6]} c="#c84a3a" />
    </group>
    {chairs ? chairs(t).map((p, i) => <LiftChair key={i} p={p} color={["#2f63c9", "#e8302a", "#ffd23a"][i % 3]} />) : null}
    {drone ? <Drone p={drone} t={t} yaw={Math.PI} /> : null}
    <Peaky p={[0, 40, -140]} r={60} h={60} c="#6f6878" snow={0.4} />
    <Peaky p={[-80, 0, -60]} r={45} h={50} c="#7d7888" snow={0.25} seed={1} />
    <Peaky p={[80, 0, -50]} r={50} h={55} c="#776f80" snow={0.25} seed={2} />
  </>
);

// ------------------------------------------------------------------ the summit
export const Peak: React.FC<{ t: number; coin: boolean; drone?: V3 }> = ({ t, coin, drone }) => (
  <>
    {/* flat summit, then the mountain falls away toward +z (the town far below) */}
    <mesh geometry={geoOf("summit", () => new THREE.CylinderGeometry(9, 12, 3, 9, 1))} material={rockMat("#8a8494")} position={[0, -1.5, -2]} receiveShadow />
    <mesh geometry={geoOf("summitTop", () => new THREE.CylinderGeometry(8.6, 9, 0.12, 9, 1))} material={plastic("#f4f6fb", { rough: 0.8, flat: true })} position={[0, -0.04, -2.6]} receiveShadow />
    <mesh geometry={geoOf("peakSlope", () => new THREE.PlaneGeometry(260, 200, 30, 30))} material={plastic("#6a8a4a", { rough: 0.95, flat: true })} position={[0, -100 * Math.sin(Math.atan(SLOPE * 1.2)) - 0.1, PEAK.edge + 100 * Math.cos(Math.atan(SLOPE * 1.2))]} rotation={[-Math.PI / 2 + Math.atan(SLOPE * 1.2), 0, 0]} receiveShadow />
    {Array.from({ length: 30 }, (_, i) => {
      const x = (hash(i * 3.7) - 0.5) * 60, z = PEAK.edge + 8 + hash(i * 5.1) * 70;
      if (Math.abs(x) < 14 && z < 56) return null; // keep the view down to the crowd and the truck clear
      return <Tree key={i} p={[x, peakY(z), z]} s={1 + hash(i) * 0.8} kind="pine" seed={i} />;
    })}
    {/* the town, tiny, far below */}
    {Array.from({ length: 26 }, (_, i) => {
      const x = (hash(i * 9.1) - 0.5) * 34, z = 52 + hash(i * 7.3) * 22;
      return <B key={`h${i}`} s={[3.2, 2.6, 3.2]} p={[x, peakY(z) + 1.0, z]} c={HOUSE_COLS[i % HOUSE_COLS.length][0]} rough={0.8} />;
    })}
    {/* boulders around the summit rim */}
    {Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2 + 0.3, r = 7.2 + hash(i) * 1.2;
      const x = Math.cos(a) * r, z = -2 + Math.sin(a) * r;
      if (z > 1.5 && Math.abs(x) < 4) return null;
      return <mesh key={`b${i}`} geometry={geoOf("boulder", () => new THREE.DodecahedronGeometry(0.6, 0))} material={rockMat("#7a7484")} position={[x, 0.3, z]} rotation={[i, i * 2, 0]} scale={0.8 + hash(i * 3) * 1.1} castShadow receiveShadow />;
    })}
    {/* the coin's rock */}
    <B s={[0.75, 0.62, 0.62]} p={[PEAK.rock[0], 0.31, PEAK.rock[1]]} c="#7a7484" round={0.12} />
    {coin ? <pointLight position={[PEAK.rock[0], 1.2, PEAK.rock[1] + 0.4]} color="#ffd060" intensity={3.0 + 0.8 * Math.sin(t * 4)} distance={4} decay={2} /> : null}
    {/* a little flag on the summit */}
    <B s={[0.06, 2.6, 0.06]} p={[-2.6, 1.3, -3.4]} c="#c8c8d0" />
    <B s={[0.9, 0.55, 0.03]} p={[-2.15, 2.3, -3.4]} r={[0, 0.15 * Math.sin(t * 3), 0.03 * Math.sin(t * 5)]} c="#ffd23a" />
    {/* the chairlift top station on the right */}
    <group position={[6.2, 0, -2.2]}>
      <B s={[2.6, 0.3, 2.6]} p={[0, 0.15, 0]} c="#9a9aa8" tex="metal" />
      {[-1.1, 1.1].map((x) => <B key={x} s={[0.3, 3.2, 0.3]} p={[x, 1.6, -0.8]} c="#8a8a98" />)}
      <B s={[3.0, 0.45, 2.0]} p={[0, 3.2, -0.8]} c="#e8302a" round={0.06} />
    </group>
    {drone ? <Drone p={drone} t={t} /> : null}
    <Peaky p={[-60, -40, -70]} r={45} h={70} c="#7d7888" snow={0.3} seed={1} />
    <Peaky p={[70, -40, -60]} r={50} h={66} c="#776f80" snow={0.3} seed={2} />
    <Peaky p={[0, -50, -120]} r={70} h={80} c="#6f6878" snow={0.3} seed={3} />
  </>
);
