// Signature items (blocky-shorts-plus): one silhouette-making item per character, on top of the family body.
// Head items sit in the head's local frame (origin = head centre), body items in the torso frame (origin = hip pivot,
// torso 0..2U high, front face at +0.5U), foot items in the leg frame (sole bottom at -2U). All boxes are rounded
// (rbox) and every mesh casts a shadow, like the rest of the family.
import React from "react";
import * as THREE from "three";
import { SPEC, U } from "./motion";
import { geoOf, plastic, rbox } from "./mat";

export type Sig = "mailbag" | "chefhat" | "bubble" | "binoculars" | "scarf" | "hardhat" | "skates" | "captain" | "radio" | "palette";
/** [item, its main colour, an accent colour] */
export type SigSpec = [Sig, string, string];

const H = SPEC.head;
const top = (H.h / 2) * U;
const front = (H.d / 2) * U;

export const HeadSig: React.FC<{ sig?: SigSpec }> = ({ sig }) => {
  if (!sig) return null;
  const [k, c, a] = sig;
  if (k === "chefhat")
    return (
      <group position={[0, top, 0]}>
        <mesh geometry={rbox((H.w + 0.06) * U, 0.5 * U, (H.d + 0.06) * U, 0.06 * U)} material={plastic(c, { rough: 0.7 })} position={[0, 0.22 * U, 0]} castShadow receiveShadow />
        {[[-0.22, 0], [0.22, 0], [0, 0.18], [0, -0.18]].map(([x, z], i) => (
          <mesh key={i} geometry={geoOf("chefPuff", () => new THREE.SphereGeometry(0.42 * U, 20, 14))} material={plastic(c, { rough: 0.75 })} position={[x * U, 0.62 * U, z * U]} castShadow />
        ))}
        <mesh geometry={geoOf("chefPuffTop", () => new THREE.SphereGeometry(0.5 * U, 20, 14))} material={plastic(c, { rough: 0.75 })} position={[0, 0.95 * U, 0]} castShadow />
        <mesh geometry={rbox((H.w + 0.06) * U, 0.08 * U, (H.d + 0.06) * U, 0.03 * U)} material={plastic(a, { rough: 0.4 })} position={[0, 0.02 * U, 0]} />
      </group>
    );
  if (k === "bubble")
    return (
      <group position={[0, 0.06 * U, 0]}>
        <mesh geometry={geoOf("bubbleGlass", () => new THREE.SphereGeometry(0.98 * U, 40, 28))} material={plastic(c, { transparent: true, opacity: 0.18, rough: 0.04 })} />
        <mesh geometry={geoOf("bubbleRing", () => new THREE.TorusGeometry(0.78 * U, 0.09 * U, 10, 40))} material={plastic(a, { rough: 0.35 })} position={[0, -0.72 * U, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow />
        <mesh geometry={geoOf("bubbleTip", () => new THREE.SphereGeometry(0.1 * U, 14, 10))} material={plastic(a, { emissive: a, ei: 0.8 })} position={[0.4 * U, 0.86 * U, 0]} />
      </group>
    );
  if (k === "hardhat")
    return (
      <group position={[0, top - 0.05 * U, 0]}>
        <mesh geometry={geoOf("hardDome", () => new THREE.SphereGeometry(0.66 * U, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2))} material={plastic(c, { rough: 0.35 })} scale={[1, 0.9, 1]} castShadow receiveShadow />
        <mesh geometry={rbox((H.w + 0.36) * U, 0.07 * U, (H.d + 0.5) * U, 0.03 * U)} material={plastic(c, { rough: 0.35 })} position={[0, 0.02 * U, 0.08 * U]} castShadow />
        <mesh geometry={rbox(0.14 * U, 0.2 * U, 1.2 * U, 0.05 * U)} material={plastic(a, { rough: 0.4 })} position={[0, 0.54 * U, 0]} />
      </group>
    );
  if (k === "captain")
    return (
      <group position={[0, top, 0]}>
        <mesh geometry={rbox((H.w + 0.02) * U, 0.3 * U, (H.d + 0.02) * U, 0.06 * U)} material={plastic("#ffffff", { rough: 0.5 })} position={[0, 0.15 * U, 0]} castShadow receiveShadow />
        <mesh geometry={rbox((H.w + 0.18) * U, 0.12 * U, (H.d + 0.18) * U, 0.05 * U)} material={plastic("#ffffff", { rough: 0.5 })} position={[0, 0.34 * U, 0]} castShadow />
        <mesh geometry={rbox((H.w + 0.04) * U, 0.1 * U, (H.d + 0.04) * U, 0.03 * U)} material={plastic(c, { rough: 0.5 })} position={[0, 0.04 * U, 0]} />
        <mesh geometry={rbox(0.9 * U, 0.05 * U, 0.4 * U, 0.02 * U)} material={plastic(c, { rough: 0.3 })} position={[0, 0.02 * U, front + 0.18 * U]} rotation={[0.18, 0, 0]} castShadow />
        <mesh geometry={rbox(0.22 * U, 0.18 * U, 0.03 * U, 0.02 * U)} material={plastic(a, { rough: 0.2 })} position={[0, 0.18 * U, front + 0.02 * U]} />
      </group>
    );
  return null;
};

export const BodySig: React.FC<{ sig?: SigSpec }> = ({ sig }) => {
  if (!sig) return null;
  const [k, c, a] = sig;
  const fz = (SPEC.torso.d * U) / 2;
  if (k === "scarf")
    return (
      <group position={[0, 1.96 * U, 0]}>
        <mesh geometry={rbox((SPEC.torso.w * 0.62) * U, 0.3 * U, (SPEC.torso.d + 0.24) * U, 0.12 * U)} material={plastic(c, { rough: 0.85 })} castShadow />
        <mesh geometry={rbox(0.42 * U, 1.1 * U, 0.16 * U, 0.08 * U)} material={plastic(c, { rough: 0.85 })} position={[0.42 * U, -0.62 * U, fz + 0.1 * U]} rotation={[0, 0, 0.08]} castShadow />
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={rbox(0.44 * U, 0.08 * U, 0.17 * U, 0.03 * U)} material={plastic(a, { rough: 0.85 })} position={[0.42 * U + 0.04 * U, -0.32 * U - i * 0.3 * U, fz + 0.1 * U]} rotation={[0, 0, 0.08]} />
        ))}
      </group>
    );
  if (k === "binoculars")
    return (
      <group position={[0, 1.2 * U, fz + 0.18 * U]}>
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={geoOf("binoTube", () => new THREE.CylinderGeometry(0.17 * U, 0.2 * U, 0.55 * U, 18))} material={plastic(c, { rough: 0.45 })} position={[s * 0.22 * U, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow />
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`l${s}`} geometry={geoOf("binoLens", () => new THREE.CircleGeometry(0.15 * U, 18))} material={plastic(a, { emissive: a, ei: 0.35, rough: 0.05 })} position={[s * 0.22 * U, 0, 0.28 * U]} />
        ))}
        <mesh geometry={rbox(0.12 * U, 1.0 * U, 0.03 * U, 0.01 * U)} material={plastic("#3a2a22", { rough: 0.6 })} position={[-0.4 * U, 0.45 * U, -0.16 * U]} rotation={[0, 0, 0.5]} />
        <mesh geometry={rbox(0.12 * U, 1.0 * U, 0.03 * U, 0.01 * U)} material={plastic("#3a2a22", { rough: 0.6 })} position={[0.4 * U, 0.45 * U, -0.16 * U]} rotation={[0, 0, -0.5]} />
      </group>
    );
  if (k === "radio")
    return (
      <group position={[0, 1.05 * U, -fz - 0.3 * U]}>
        <mesh geometry={rbox(1.3 * U, 1.2 * U, 0.6 * U, 0.12 * U)} material={plastic(c, { rough: 0.45 })} castShadow receiveShadow />
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={rbox(0.9 * U, 0.07 * U, 0.03 * U, 0.02 * U)} material={plastic("#1a1a22", { rough: 0.5 })} position={[0, 0.25 * U - i * 0.18 * U, -0.31 * U]} />
        ))}
        <mesh geometry={geoOf("radioMast", () => new THREE.CylinderGeometry(0.04 * U, 0.05 * U, 2.2 * U, 8))} material={plastic("#d8d8e0", { rough: 0.25 })} position={[0.45 * U, 1.65 * U, 0]} castShadow />
        <mesh geometry={geoOf("radioTip", () => new THREE.SphereGeometry(0.13 * U, 14, 10))} material={plastic(a, { emissive: a, ei: 1.1 })} position={[0.45 * U, 2.8 * U, 0]} />
      </group>
    );
  if (k === "mailbag")
    return (
      <>
        <mesh geometry={rbox(0.16 * U, 2.5 * U, 0.04 * U, 0.02 * U)} material={plastic("#5a3a22", { rough: 0.6 })} position={[0, 1.05 * U, fz + 0.03 * U]} rotation={[0, 0, -0.78]} castShadow />
        <mesh geometry={rbox(0.16 * U, 2.5 * U, 0.04 * U, 0.02 * U)} material={plastic("#5a3a22", { rough: 0.6 })} position={[0, 1.05 * U, -fz - 0.03 * U]} rotation={[0, 0, -0.78]} castShadow />
        <group position={[1.18 * U, 0.2 * U, 0.1 * U]}>
          <mesh geometry={rbox(0.5 * U, 1.0 * U, 1.15 * U, 0.1 * U)} material={plastic(c, { rough: 0.55 })} castShadow receiveShadow />
          <mesh geometry={rbox(0.52 * U, 0.36 * U, 1.17 * U, 0.08 * U)} material={plastic(a, { rough: 0.5 })} position={[0, 0.36 * U, 0]} />
          {[-0.25, 0.05, 0.3].map((z, i) => (
            <mesh key={i} geometry={rbox(0.06 * U, 0.5 * U, 0.34 * U, 0.01 * U)} material={plastic(i === 1 ? "#ffe8c0" : "#ffffff", { rough: 0.7 })} position={[0, 0.62 * U, z * U]} rotation={[0, 0, (i - 1) * 0.12]} castShadow />
          ))}
        </group>
      </>
    );
  return null;
};

/** skates: a plate and four wheels at the sides of each shoe (the soles stay on the floor) */
export const FootSig: React.FC<{ sig?: SigSpec }> = ({ sig }) => {
  if (!sig || sig[0] !== "skates") return null;
  const [, c, a] = sig;
  const y = -SPEC.leg.h * U + 0.06 * U;
  return (
    <group>
      <mesh geometry={rbox((SPEC.shoe.w + 0.16) * U, 0.1 * U, (SPEC.shoe.d + 0.1) * U, 0.03 * U)} material={plastic(c, { rough: 0.35 })} position={[0, y + 0.06 * U, 0]} castShadow />
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} geometry={geoOf("skateWheel", () => new THREE.CylinderGeometry(0.13 * U, 0.13 * U, 0.1 * U, 16))} material={plastic(a, { rough: 0.3 })} position={[sx * (SPEC.shoe.w / 2 + 0.1) * U, y, sz * 0.32 * U]} rotation={[0, 0, Math.PI / 2]} castShadow />
        )),
      )}
    </group>
  );
};

/** the painter's palette, held flat in one hand (pass as Blocky's `held`) */
export const Palette: React.FC<{ color: string; dots?: string[] }> = ({ color, dots = ["#ff4d4d", "#ffd23a", "#2f9bff", "#3fd06a", "#ff7ad0"] }) => (
  <group position={[0, -0.02, 0.05]} rotation={[0.25, 0, 0]}>
    <mesh geometry={geoOf("paletteBoard", () => new THREE.CylinderGeometry(0.17, 0.17, 0.018, 28))} material={plastic(color, { rough: 0.6 })} scale={[1.25, 1, 0.9]} castShadow receiveShadow />
    {dots.map((d, i) => {
      const a = -0.9 + i * 0.45;
      return <mesh key={i} geometry={geoOf("paintDot", () => new THREE.SphereGeometry(0.03, 12, 8))} material={plastic(d, { rough: 0.2 })} position={[Math.cos(a) * 0.13, 0.016, Math.sin(a) * 0.09]} scale={[1, 0.45, 1]} />;
    })}
  </group>
);
