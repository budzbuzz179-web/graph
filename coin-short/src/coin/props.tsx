// Props for "The Coin on Stonepeak": the flip coin, the prize coin, the ice cream truck, the burger, the chairlift
// (towers, cable, chairs, stations), the dog, the goat, the news drone, the news van screen, sprinkles.
import React from "react";
import * as THREE from "three";
import { canvasTexture, geoOf, plastic } from "../blocky/mat";
import type { V3 } from "../blocky/motion";
import { hash } from "../blocky/motion";
import { Blob } from "../blocky/Contact";
import { B, Cyl, Panel } from "../ai/sets";

// ------------------------------------------------------------------ the coin
const faceTex = (side: "H" | "T", gold: boolean) =>
  canvasTexture(`coinface${side}${gold}`, 256, 256, (g, w, h) => {
    const c = w / 2;
    const grad = g.createRadialGradient(c * 0.8, c * 0.7, 10, c, c, c);
    grad.addColorStop(0, gold ? "#fff3a8" : "#ffe680");
    grad.addColorStop(1, gold ? "#e8a810" : "#d49a18");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = side === "H" ? "#1f9a3a" : "#c8282a";
    g.lineWidth = 16;
    g.beginPath();
    g.arc(c, c, c - 18, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = side === "H" ? "#178a30" : "#b81e22";
    g.font = "900 150px Poppins, Arial Black, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(side, c, c + 8);
  });
const matCache = new Map<string, THREE.Material>();
const mat = (k: string, make: () => THREE.Material) => {
  if (!matCache.has(k)) matCache.set(k, make());
  return matCache.get(k)!;
};
/** a coin: heads (H, green ring) faces +z, tails (T, red ring) faces -z. spin = rotation about its own x axis. */
export const Coin: React.FC<{ p: V3; r?: number; yaw?: number; spin?: number; tilt?: number; gold?: boolean; s?: number }> = ({ p, r = 0.15, yaw = 0, spin = 0, tilt = 0, gold = false, s = 1 }) => {
  const rim = mat(`rim${gold}`, () => plastic(gold ? "#ffcc30" : "#e0a820", { rough: 0.25, emissive: gold ? "#ffb000" : "#7a5000", ei: gold ? 1.2 : 0.25 }));
  const face = (side: "H" | "T") => mat(`face${side}${gold}`, () => plastic("#ffffff", { rough: 0.3, map: faceTex(side, gold), emissive: gold ? "#ffd040" : "#3a2a00", ei: gold ? 0.25 : 0.08 }));
  const th = r * 0.18;
  return (
    <group position={p} rotation={[0, yaw, 0]} scale={s}>
      <group rotation={[spin, 0, tilt]}>
        <mesh geometry={geoOf(`coinRim${r}`, () => new THREE.CylinderGeometry(r, r, th, 40))} material={rim} rotation={[Math.PI / 2, 0, 0]} castShadow />
        <mesh geometry={geoOf(`coinFace${r}`, () => new THREE.CircleGeometry(r * 0.985, 40))} material={face("H")} position={[0, 0, th / 2 + 0.001]} />
        <mesh geometry={geoOf(`coinFace${r}`, () => new THREE.CircleGeometry(r * 0.985, 40))} material={face("T")} position={[0, 0, -th / 2 - 0.001]} rotation={[Math.PI, 0, 0]} />
      </group>
    </group>
  );
};
/** a soft glow ring behind a landed coin: green for heads, red for tails */
export const CoinGlow: React.FC<{ p: V3; yaw: number; heads: boolean; a: number; r?: number }> = ({ p, yaw, heads, a, r = 0.15 }) =>
  a <= 0.01 ? null : (
    <mesh geometry={geoOf("coinGlow", () => new THREE.RingGeometry(1.15, 1.75, 40))} material={plastic(heads ? "#5aff7a" : "#ff4a4a", { emissive: heads ? "#3aff6a" : "#ff2a2a", ei: (heads ? 0.55 : 1.2) * a, transparent: true, opacity: (heads ? 0.4 : 0.65) * a, side: THREE.DoubleSide })}
      position={p} rotation={[0, yaw, 0]} scale={r * (1 + 0.25 * (1 - a))} />
  );

// ------------------------------------------------------------------ burger
export const Burger: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s}>
    <Cyl r={0.085} h={0.03} p={[0, 0.0, 0]} c="#d8943a" seg={20} />
    <Cyl r={0.09} h={0.03} p={[0, 0.03, 0]} c="#6a3a1a" seg={20} />
    <Cyl r={0.095} h={0.012} p={[0, 0.05, 0]} c="#4ab83a" seg={20} />
    <Cyl r={0.088} h={0.012} p={[0, 0.062, 0]} c="#ffc828" seg={4} />
    <mesh geometry={geoOf("bunTop", () => new THREE.SphereGeometry(0.088, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2))} material={plastic("#e0a048", { rough: 0.5 })} position={[0, 0.07, 0]} scale={[1, 0.7, 1]} castShadow />
  </group>
);

// ------------------------------------------------------------------ ice cream truck (front toward -z, origin at ground centre)
export const TRUCK = { len: 4.2, w: 2.0, step: 0.36 };
export const IceCreamTruck: React.FC<{ p: V3; t: number; roll?: number; hole?: boolean; light?: boolean; shake?: number }> = ({ p, t, roll = 0, hole = false, shake = 0 }) => {
  const sx = shake * 0.05 * Math.sin(t * 60);
  return (
    <group position={[p[0] + sx, p[1], p[2]]}>
      {/* body */}
      <B s={[2.0, 1.9, 2.9]} p={[0, 1.35, 0.55]} c="#f8f4ee" round={0.12} />
      <B s={[2.02, 0.32, 2.92]} p={[0, 0.62, 0.55]} c="#ff7ab0" round={0.08} />
      <B s={[2.03, 0.12, 2.93]} p={[0, 1.02, 0.55]} c="#7fd8f0" round={0.04} />
      {/* roof: open hole after the crash */}
      {hole ? (
        <>
          <B s={[2.0, 0.1, 0.9]} p={[0, 2.35, -0.45]} c="#ff7ab0" />
          <B s={[2.0, 0.1, 0.9]} p={[0, 2.35, 1.55]} c="#ff7ab0" />
          <B s={[0.45, 0.1, 1.1]} p={[-0.78, 2.35, 0.55]} c="#ff7ab0" />
          <B s={[0.45, 0.1, 1.1]} p={[0.78, 2.35, 0.55]} c="#ff7ab0" />
        </>
      ) : <B s={[2.1, 0.12, 3.0]} p={[0, 2.35, 0.55]} c="#ff7ab0" />}
      {/* the big cone sign on the roof (knocked over after the crash) */}
      <group position={[0, 2.4, hole ? 1.7 : 0.4]} rotation={hole ? [1.3, 0, 0.4] : [0, 0, 0]}>
        <mesh geometry={geoOf("roofCone", () => new THREE.ConeGeometry(0.28, 0.75, 14))} material={plastic("#e8b060", { rough: 0.6 })} position={[0, 0.42, 0]} rotation={[Math.PI, 0, 0]} castShadow />
        <mesh geometry={geoOf("roofScoop", () => new THREE.SphereGeometry(0.3, 18, 12))} material={plastic("#ff9ac8", { rough: 0.5 })} position={[0, 0.88, 0]} castShadow />
        <mesh geometry={geoOf("roofScoop2", () => new THREE.SphereGeometry(0.24, 18, 12))} material={plastic("#9ff0c8", { rough: 0.5 })} position={[0, 1.2, 0]} castShadow />
      </group>
      {/* serving window on +x with an awning */}
      <B s={[0.05, 0.75, 1.5]} p={[1.0, 1.55, 0.6]} c="#2a2a34" />
      <B s={[0.5, 0.06, 1.7]} p={[1.22, 2.02, 0.6]} r={[0, 0, -0.35]} c="#ff7ab0" />
      <Panel p={[1.02, 0.82, 0.55]} w={1.9} h={0.32} lines={["ICE CREAM"]} bg="#ff7ab0" fg="#ffffff" yaw={Math.PI / 2} />
      <Panel p={[-1.02, 1.45, 0.55]} w={2.0} h={0.5} lines={["ICE CREAM"]} bg="#f8f4ee" fg="#ff4a8a" yaw={-Math.PI / 2} />
      {/* cab */}
      <B s={[2.0, 0.72, 1.25]} p={[0, 0.73, -1.5]} c="#f8f4ee" round={0.1} />
      <B s={[2.0, 0.14, 1.25]} p={[0, 1.7, -1.5]} c="#f8f4ee" round={0.06} />
      {[[-0.95, -2.08], [0.95, -2.08], [-0.95, -0.92], [0.95, -0.92]].map(([x, z], i) => <B key={i} s={[0.1, 0.62, 0.1]} p={[x, 1.38, z]} c="#f8f4ee" round={0.03} />)}
      <B s={[1.2, 0.08, 0.5]} p={[-0.35, 1.0, -1.25]} c="#3a3a48" />
      <pointLight position={[-0.2, 1.55, -1.9]} color="#fff4e0" intensity={1.6} distance={2.2} decay={2} />
      <Cyl r={0.14} h={0.04} p={[-0.35, 1.12, -1.95]} rot={[0.45, 0, 0]} c="#2a2a30" seg={18} />
      <mesh geometry={geoOf("windshield", () => new THREE.BoxGeometry(1.8, 0.6, 0.04))} material={plastic("#e8f6ff", { rough: 0.05, transparent: true, opacity: 0.1 })} position={[0, 1.38, -2.13]} />

      <B s={[2.04, 0.28, 0.3]} p={[0, 0.48, -2.12]} c="#c8c8d0" rough={0.3} />
      {[-0.7, 0.7].map((x) => <B key={x} s={[0.3, 0.16, 0.05]} p={[x, 0.82, -2.15]} c="#fff4c8" emissive="#fff0b0" ei={0.8} />)}
      {/* back step + bumper */}
      <B s={[1.5, 0.08, TRUCK.step]} p={[0, 0.42, 2.18]} c="#9a9aa8" rough={0.3} />
      <B s={[0.08, 0.9, 0.08]} p={[0.78, 1.25, 2.02]} c="#c8c8d0" rough={0.3} />
      {/* wheels */}
      {[[-0.95, -1.45], [0.95, -1.45], [-0.95, 1.35], [0.95, 1.35]].map(([x, z], i) => (
        <group key={i} position={[x, 0.36, z]} rotation={[roll, 0, 0]}>
          <Cyl r={0.36} h={0.26} p={[0, 0, 0]} rot={[0, 0, Math.PI / 2]} c="#1a1a20" seg={20} />
          <Cyl r={0.17} h={0.27} p={[0, 0, 0]} rot={[0, 0, Math.PI / 2]} c="#c8c8d0" seg={6} />
        </group>
      ))}
      <Blob p={[0, 0.01, 0.1]} sx={2.6} sz={5.0} op={0.5} />
    </group>
  );
};

// ------------------------------------------------------------------ quadrupeds (dog, goat): pure pose fields
export type Quad = { x: number; y: number; z: number; yaw: number; sit: number; run: number; head: number; tail: number; jump?: number; roll?: number; blink?: boolean; mood?: "mad" | "calm" | "shock" | "laugh" };
const eyeTex = (mood: string, blink: boolean) =>
  canvasTexture(`quadEye${mood}${blink}`, 128, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#1a1416";
    if (blink || mood === "laugh") {
      g.lineWidth = 9;
      g.strokeStyle = "#1a1416";
      for (const x of [w * 0.25, w * 0.75]) {
        g.beginPath();
        g.arc(x, h * 0.62, 12, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
      }
      return;
    }
    const r = mood === "shock" ? 15 : 12;
    for (const x of [w * 0.25, w * 0.75]) {
      g.beginPath();
      g.arc(x, h * 0.55, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(x + 4, h * 0.48, 4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#1a1416";
    }
    if (mood === "mad") {
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(w * 0.1, h * 0.15); g.lineTo(w * 0.4, h * 0.3);
      g.moveTo(w * 0.9, h * 0.15); g.lineTo(w * 0.6, h * 0.3);
      g.stroke();
    }
  });
export const Animal: React.FC<{ q: Quad; kind: "dog" | "goat"; t: number }> = ({ q, kind, t }) => {
  const dog = kind === "dog";
  const fur = dog ? "#8a5a32" : "#f2eee6", fur2 = dog ? "#5a3a20" : "#d8d0c4";
  const ph = q.run ? Math.sin(t * 14) * 0.6 * q.run : 0;
  const hip = 0.42, bodyY = 0.62;
  const sitTilt = -0.55 * q.sit;
  return (
    <group position={[q.x, q.y + (q.jump ?? 0), q.z]} rotation={[0, q.yaw, 0]}>
      <group rotation={[q.roll ?? 0, 0, 0]}>
        <group position={[0, bodyY - 0.18 * q.sit, -0.25 * q.sit]} rotation={[sitTilt, 0, 0]}>
          {/* body */}
          <B s={[0.42, 0.4, 0.85]} p={[0, 0, 0]} c={fur} round={0.1} />
          {dog ? <B s={[0.44, 0.06, 0.2]} p={[0, 0.12, 0.38]} c="#e8302a" round={0.02} /> : null}
          {/* front legs */}
          {[-0.13, 0.13].map((x, i) => (
            <group key={x} position={[x, -0.12, 0.3]} rotation={[(i ? ph : -ph) - sitTilt, 0, 0]}>
              <B s={[0.12, hip + 0.05, 0.12]} p={[0, -hip / 2, 0]} c={fur2} round={0.04} />
            </group>
          ))}
          {/* back legs */}
          {[-0.13, 0.13].map((x, i) => (
            <group key={x} position={[x, -0.12, -0.3]} rotation={[(i ? -ph : ph) + 1.35 * q.sit, 0, 0]}>
              <B s={[0.13, hip + 0.05, 0.13]} p={[0, -hip / 2, 0]} c={fur2} round={0.04} />
            </group>
          ))}
          {/* tail */}
          <group position={[0, 0.12, -0.42]} rotation={[-0.9, q.tail, 0]}>
            <B s={[0.07, 0.07, 0.3]} p={[0, 0, -0.13]} c={fur} round={0.03} />
          </group>
          {/* head */}
          <group position={[0, 0.3, 0.42]} rotation={[q.head - sitTilt, 0, 0]}>
            <B s={[0.36, 0.34, 0.34]} p={[0, 0.06, 0.06]} c={fur} round={0.08} />
            <B s={[0.22, 0.17, 0.22]} p={[0, -0.02, 0.28]} c={dog ? "#c8925a" : "#e8e0d4"} round={0.06} />
            <B s={[0.08, 0.06, 0.04]} p={[0, 0.04, 0.39]} c="#1a1416" round={0.02} />
            <mesh geometry={geoOf("quadEyes", () => new THREE.PlaneGeometry(0.3, 0.15))} material={plastic("#ffffff", { decal: true, rough: 0.5, map: eyeTex(q.mood ?? "calm", !!q.blink) })} position={[0, 0.12, 0.235]} />
            {dog ? (
              [-1, 1].map((sx) => <B key={sx} s={[0.08, 0.22, 0.14]} p={[sx * 0.2, 0.0, 0.0]} r={[0, 0, sx * 0.25]} c={fur2} round={0.04} />)
            ) : (
              <>
                {[-1, 1].map((sx) => (
                  <mesh key={sx} geometry={geoOf("horn", () => new THREE.ConeGeometry(0.045, 0.28, 8))} material={plastic("#8a7a60", { rough: 0.5 })} position={[sx * 0.1, 0.32, -0.05]} rotation={[-0.6, 0, sx * 0.25]} castShadow />
                ))}
                {[-1, 1].map((sx) => <B key={`e${sx}`} s={[0.16, 0.05, 0.09]} p={[sx * 0.22, 0.08, 0.0]} r={[0, 0, sx * -0.3]} c={fur2} round={0.02} />)}
                <B s={[0.07, 0.14, 0.05]} p={[0, -0.17, 0.3]} c="#d8d0c4" round={0.02} />
              </>
            )}
          </group>
        </group>
      </group>
      <Blob p={[0, 0.006 - (q.jump ?? 0), 0]} sx={0.7} sz={1.1} op={0.4} />
    </group>
  );
};

// ------------------------------------------------------------------ chairlift
export const LiftChair: React.FC<{ p: V3; swing?: [number, number]; color?: string }> = ({ p, swing = [0, 0], color = "#2f63c9" }) => (
  // p = the grip on the cable; the seat hangs 2.25 m below
  <group position={p} rotation={[swing[0], 0, swing[1]]}>
    <B s={[0.08, 0.08, 0.3]} p={[0, 0, 0]} c="#3a3a48" rough={0.3} />
    <B s={[0.06, 1.9, 0.06]} p={[0, -0.95, 0]} c="#8a8a98" rough={0.3} />
    <B s={[1.3, 0.06, 0.06]} p={[0, -1.88, 0]} c="#8a8a98" rough={0.3} />
    {[-0.62, 0.62].map((x) => <B key={x} s={[0.06, 0.5, 0.06]} p={[x, -2.1, 0]} c="#8a8a98" rough={0.3} />)}
    <B s={[1.3, 0.08, 0.5]} p={[0, -2.32, -0.18]} c={color} round={0.03} />
    <B s={[1.3, 0.5, 0.07]} p={[0, -2.05, 0.06]} c={color} round={0.03} />
    {/* safety bar in front (toward -z, the way it travels) */}
    <B s={[1.25, 0.04, 0.04]} p={[0, -1.98, -0.62]} c="#c8c8d0" rough={0.3} />
    {[-0.62, 0.62].map((x) => <B key={`s${x}`} s={[0.04, 0.04, 0.68]} p={[x, -1.98, -0.3]} c="#c8c8d0" rough={0.3} />)}
  </group>
);
/** a tower: the pole stands at x = -1.3, the cross arm reaches over the cable line x = 0 */
export const LiftTower: React.FC<{ p: V3; h: number }> = ({ p, h }) => (
  <group position={p}>
    <B s={[0.32, h, 0.32]} p={[-1.3, h / 2, 0]} c="#8a8a98" rough={0.35} />
    <B s={[1.9, 0.22, 0.26]} p={[-0.5, h, 0]} c="#8a8a98" rough={0.35} />
    <Cyl r={0.12} h={0.3} p={[0, h - 0.12, 0]} rot={[0, 0, Math.PI / 2]} c="#3a3a48" />
    <B s={[0.7, 0.2, 0.7]} p={[-1.3, 0.1, 0]} c="#7a7a84" />
  </group>
);
/** a thin cable from a to b */
export const Cable: React.FC<{ a: V3; b: V3; r?: number; c?: string }> = ({ a, b, r = 0.025, c = "#2a2a30" }) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return <mesh geometry={geoOf(`cable${r}`, () => new THREE.CylinderGeometry(r, r, 1, 6))} material={plastic(c, { rough: 0.4 })} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} rotation={[e.x, e.y, e.z]} scale={[1, len, 1]} />;
};

// ------------------------------------------------------------------ news drone (the town watches on TV)
export const Drone: React.FC<{ p: V3; t: number; yaw?: number }> = ({ p, t, yaw = 0 }) => (
  <group position={[p[0], p[1] + 0.06 * Math.sin(t * 3), p[2]]} rotation={[0, yaw, 0.04 * Math.sin(t * 2.3)]}>
    <B s={[0.36, 0.14, 0.36]} p={[0, 0, 0]} c="#2a2a34" round={0.05} />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => (
      <group key={i} position={[x * 0.28, 0.05, z * 0.28]}>
        <B s={[0.05, 0.05, 0.05]} p={[0, 0, 0]} c="#3a3a44" />
        <B s={[0.3, 0.01, 0.04]} p={[0, 0.04, 0]} r={[0, t * 40 + i, 0]} c="#c8c8d0" round={0.005} />
      </group>
    ))}
    <B s={[0.14, 0.12, 0.12]} p={[0, -0.12, 0.12]} c="#1a1a20" />
    <Cyl r={0.04} h={0.04} p={[0, -0.12, 0.19]} rot={[Math.PI / 2, 0, 0]} c="#4a8aff" rough={0.1} emissive="#2a6aff" ei={0.6} />
    <mesh geometry={geoOf("rec", () => new THREE.SphereGeometry(0.025, 8, 6))} material={plastic("#ff2a2a", { emissive: "#ff2a2a", ei: Math.sin(t * 6) > 0 ? 5 : 0.5 })} position={[0.12, 0.08, 0.12]} />
  </group>
);

/** colourful sprinkles raining down from y0 after t0 and piling on things (seeded, pure function of t) */
export const Sprinkles: React.FC<{ c: V3; t: number; t0: number; n?: number; spread?: number; roof?: [number, number] }> = ({ c, t, t0, n = 160, spread = 1.6, roof }) => {
  if (t < t0) return null;
  const cols = ["#ff4a8a", "#ffd23a", "#4ab8ff", "#7ed321", "#ffffff", "#b07aff", "#ff8a1f"];
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const born = t0 + 0.6 * hash(i * 1.7);
        const u = t - born;
        if (u < 0) return null;
        const vx = (hash(i * 3.1) - 0.5) * spread * 2.2, vz = (hash(i * 5.3) - 0.5) * spread * 2.2, vy = 2.5 + 3 * hash(i * 7.7);
        // where it ends up: the truck roof if it comes down over the roof, else the ground
        const tf = (vy + Math.sqrt(vy * vy + 19.6 * c[1])) / 9.8;
        const lx = c[0] + vx * tf, lz = c[2] + vz * tf;
        const onRoof = roof && Math.abs(lx - roof[0]) < 1.0 && Math.abs(lz - roof[1]) < 1.45 && !(Math.abs(lx - roof[0]) < 0.55 && Math.abs(lz - roof[1]) < 0.55);
        const floor = onRoof ? 2.42 : 0.02;
        let y = c[1] + vy * u - 4.9 * u * u;
        const land = y < floor;
        y = Math.max(floor, y);
        const k = land ? Math.min(u, (vy + Math.sqrt(vy * vy + 19.6 * (c[1] - floor))) / 9.8) : u;
        return <mesh key={i} geometry={geoOf("sprinkle", () => new THREE.CapsuleGeometry(0.012, 0.05, 2, 6))} material={plastic(cols[i % cols.length], { rough: 0.4 })}
          position={[c[0] + vx * k, y, c[2] + vz * k]} rotation={[i, land ? 1.57 : u * 9 + i, i * 2]} />;
      })}
    </>
  );
};
