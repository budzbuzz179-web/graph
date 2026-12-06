// More hairstyles for the blocky family (head-local, U units; box head = 1.02 x 1.12 x 1.0 U centred at the origin,
// face on +z, brows at y ~0.3 so every fringe stays above y 0.37).
import React from "react";
import * as THREE from "three";
import { U } from "./motion";
import { geoOf, plastic, rbox } from "./mat";
import { mix } from "../engine/util";

export type Hair2 = "buzz" | "swoop" | "spiky" | "curly" | "bun" | "ponytail" | "long" | "bob" | "braids" | "fade";
export const HAIR2: Hair2[] = ["buzz", "swoop", "spiky", "curly", "bun", "ponytail", "long", "bob", "braids", "fade"];

type P = { g: THREE.BufferGeometry; p: [number, number, number]; r?: [number, number, number]; m?: THREE.Material };
const B = (w: number, h: number, d: number, r = 0.08) => rbox(w * U, h * U, d * U, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01) * U);
const ball = (r: number) => geoOf(`h2ball${r}`, () => new THREE.IcosahedronGeometry(r * U, 2));
const cone = (r: number, h: number) => geoOf(`h2cone${r}|${h}`, () => new THREE.ConeGeometry(r * U, h * U, 6));
const at = (x: number, y: number, z: number): [number, number, number] => [x * U, y * U, z * U];

export const HairX: React.FC<{ style: Hair2; color: string; tie: string }> = ({ style, color, tie }) => {
  const m = plastic(color, { rough: 0.55 });
  const hi = plastic(mix(color, "#ffffff", 0.08), { rough: 0.5 });
  const tm = plastic(tie, { rough: 0.35 });
  const ps: P[] = [];
  const sleek = (back = 0.62) => {
    ps.push({ g: B(1.1, 0.34, 1.08, 0.14), p: at(0, 0.48, -0.02) });
    ps.push({ g: B(1.08, back, 0.1, 0.04), p: at(0, 0.5 - back / 2, -0.5) });
    for (const s of [-1, 1]) ps.push({ g: B(0.06, 0.34, 0.72, 0.02), p: at(s * 0.525, 0.36, -0.13) });
  };
  switch (style) {
    case "buzz":
      ps.push({ g: B(1.07, 0.2, 1.05, 0.08), p: at(0, 0.5, -0.01) });
      ps.push({ g: B(1.06, 0.56, 0.06, 0.02), p: at(0, 0.24, -0.505) });
      for (const s of [-1, 1]) ps.push({ g: B(0.05, 0.28, 0.66, 0.02), p: at(s * 0.52, 0.38, -0.14) });
      break;
    case "fade":
      ps.push({ g: B(1.06, 0.16, 1.04, 0.06), p: at(0, 0.5, -0.01) });
      ps.push({ g: B(0.9, 0.26, 0.92, 0.1), p: at(0, 0.66, 0.02), m: hi });
      ps.push({ g: B(1.05, 0.4, 0.05, 0.02), p: at(0, 0.32, -0.505) });
      break;
    case "swoop":
      ps.push({ g: B(1.12, 0.36, 1.1, 0.12), p: at(0, 0.52, -0.03) });
      ps.push({ g: B(1.0, 0.24, 0.96, 0.12), p: at(0.04, 0.72, 0.0), r: [0, 0, -0.06], m: hi });
      ps.push({ g: B(0.92, 0.22, 0.28, 0.1), p: at(0.1, 0.62, 0.42), r: [-0.3, 0, -0.2] });
      for (const s of [-1, 1]) ps.push({ g: B(0.08, 0.5, 0.75, 0.03), p: at(s * 0.55, 0.3, -0.1) });
      ps.push({ g: B(1.1, 0.72, 0.12, 0.04), p: at(0, 0.2, -0.52) });
      break;
    case "spiky":
      ps.push({ g: B(1.1, 0.3, 1.08, 0.1), p: at(0, 0.52, -0.02) });
      ps.push({ g: B(1.06, 0.6, 0.08, 0.03), p: at(0, 0.26, -0.51) });
      for (const s of [-1, 1]) ps.push({ g: B(0.06, 0.34, 0.7, 0.02), p: at(s * 0.53, 0.38, -0.12) });
      [[-0.32, 0.25], [0, 0.3], [0.32, 0.25], [-0.34, -0.05], [0, -0.05], [0.34, -0.05], [-0.24, -0.33], [0.24, -0.33]].forEach(([x, z], i) =>
        ps.push({ g: cone(0.2, 0.46), p: at(x, 0.84, z), r: [-0.35 - z * 0.6, 0, -x * 0.9 + (i % 2 ? 0.1 : -0.1)] }),
      );
      break;
    case "curly":
      ps.push({ g: B(1.16, 0.42, 1.14, 0.18), p: at(0, 0.5, -0.03) });
      for (const x of [-0.34, 0, 0.34]) for (const z of [-0.32, 0, 0.3]) ps.push({ g: ball(0.25), p: at(x, 0.72 + (z === 0 ? 0.04 : 0), z), m: (Math.round((x + z) * 10) % 2) ? hi : m });
      for (const s of [-1, 1]) for (const z of [0.12, -0.24]) ps.push({ g: ball(0.22), p: at(s * 0.56, 0.44, z) });
      for (const x of [-0.34, 0, 0.34]) for (const y of [0.42, 0.12]) ps.push({ g: ball(0.23), p: at(x, y, -0.52) });
      for (const x of [-0.36, -0.12, 0.12, 0.36]) ps.push({ g: ball(0.15), p: at(x, 0.54, 0.44) });
      break;
    case "bun":
      sleek(0.7);
      ps.push({ g: B(0.9, 0.18, 0.14, 0.06), p: at(0.06, 0.5, 0.48), r: [-0.25, 0, -0.12] });
      ps.push({ g: ball(0.3), p: at(0, 0.9, -0.14) });
      ps.push({ g: geoOf("h2bunTie", () => new THREE.CylinderGeometry(0.2 * U, 0.2 * U, 0.1 * U, 14)), p: at(0, 0.66, -0.14), m: tm });
      break;
    case "ponytail":
      sleek(0.66);
      ps.push({ g: B(0.92, 0.2, 0.14, 0.06), p: at(-0.05, 0.5, 0.48), r: [-0.25, 0, 0.1] });
      ps.push({ g: geoOf("h2ptTie", () => new THREE.CylinderGeometry(0.14 * U, 0.14 * U, 0.1 * U, 12)), p: at(0, 0.44, -0.6), r: [Math.PI / 2, 0, 0], m: tm });
      ps.push({ g: B(0.34, 0.92, 0.3, 0.14), p: at(0, 0.0, -0.7), r: [0.22, 0, 0] });
      break;
    case "long":
      ps.push({ g: B(1.14, 0.42, 1.12, 0.16), p: at(0, 0.5, -0.03) });
      ps.push({ g: B(0.56, 0.22, 0.16, 0.06), p: at(-0.24, 0.49, 0.47), r: [-0.25, 0, 0.18] });
      ps.push({ g: B(0.56, 0.22, 0.16, 0.06), p: at(0.24, 0.49, 0.47), r: [-0.25, 0, -0.18] });
      ps.push({ g: B(1.16, 1.42, 0.18, 0.06), p: at(0, -0.12, -0.56) });
      for (const s of [-1, 1]) {
        ps.push({ g: B(0.16, 1.1, 0.8, 0.05), p: at(s * 0.58, 0.0, -0.08) });
        ps.push({ g: B(0.16, 0.95, 0.2, 0.06), p: at(s * 0.57, -0.05, 0.36), m: hi });
      }
      break;
    case "bob":
      ps.push({ g: B(1.14, 0.42, 1.12, 0.16), p: at(0, 0.5, -0.03) });
      ps.push({ g: B(1.02, 0.2, 0.14, 0.05), p: at(0, 0.47, 0.5) });
      for (const s of [-1, 1]) ps.push({ g: B(0.16, 0.8, 0.86, 0.06), p: at(s * 0.58, 0.14, -0.05) });
      ps.push({ g: B(1.16, 0.9, 0.2, 0.06), p: at(0, 0.12, -0.53) });
      break;
    case "braids":
      sleek(0.7);
      ps.push({ g: B(0.04, 0.02, 0.9, 0.01), p: at(0, 0.66, -0.02), m: plastic(mix(color, "#000000", 0.3), { rough: 0.6 }) });
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) ps.push({ g: ball(0.13), p: at(s * 0.5, 0.2 - i * 0.17, -0.3 - i * 0.02), m: i % 2 ? hi : m });
        ps.push({ g: geoOf("h2brTie", () => new THREE.CylinderGeometry(0.1 * U, 0.1 * U, 0.06 * U, 10)), p: at(s * 0.5, -0.74, -0.4), m: tm });
      }
      break;
  }
  return (
    <>
      {ps.map((q, i) => (
        <mesh key={i} geometry={q.g} material={q.m ?? m} position={q.p} rotation={q.r} castShadow receiveShadow />
      ))}
    </>
  );
};
