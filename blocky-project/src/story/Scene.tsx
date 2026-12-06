// "Happy Steps" set pieces on top of the template suburb: the story's flowers, Juno's sunflower, the grey patches, the
// flying scoop with sparkles, the ice-cream cart with its sign, and contact shadows under everyone. All pure functions of t.
import React from "react";
import * as THREE from "three";
import { coreMat } from "../engine/core/kit";
import { Blob } from "../blocky/Contact";
import { Flower, greyMat, Stalk } from "../blocky/Flowers";
import { canvasTexture, geoOf, plastic, rbox } from "../blocky/mat";
import { clamp, easeOutBack, hash, ROCK, ss } from "../blocky/motion";
import type { V3 } from "../blocky/motion";
import { textTex } from "../library/props";
import { B, CART, FLIGHT, FLOWERS, GREY_H, greyH, greyJ, heroBody, heroLying, JX, JZ, LAND, PATH, scoopFlight, solesOf, SUNFLOWER } from "./motion";
import type { StoryActor } from "./motion";
import { CONE_SCOOPS } from "./cast";

export const StoryFlowers: React.FC<{ t: number }> = ({ t }) => (
  <>
    {FLOWERS.map((f) => (t > f.t0 ? <Flower key={f.seed} f={f} t={t} /> : null))}
  </>
);

/** Juno's sunflower: pops up on "popped" (overshoot), 1.05 m tall, faces the lenses in front of her */
export const Sunflower: React.FC<{ t: number }> = ({ t }) => {
  const u = (t - B.popped) / 0.45;
  if (u <= 0) return null;
  const g = easeOutBack(u, 2.6);
  const sway = 0.04 * Math.sin(t * 1.6);
  const H = 1.15;
  const petal = geoOf("sunPetal", () => new THREE.SphereGeometry(0.05, 10, 6));
  return (
    <group position={SUNFLOWER} scale={[1, g, 1]} rotation={[0, -0.35, sway]}>
      <mesh geometry={geoOf("sunStem", () => new THREE.CylinderGeometry(0.018, 0.026, 1, 8))} material={plastic("#2f8a22", { rough: 0.6 })} position={[0, H / 2, 0]} scale={[1, H, 1]} castShadow />
      {[0.35, 0.6].map((y, i) => (
        <mesh key={i} geometry={geoOf("sunLeaf", () => new THREE.SphereGeometry(0.08, 10, 6))} material={plastic("#3aa02a", { rough: 0.6 })} position={[i ? -0.07 : 0.07, y, 0]} scale={[1.5, 0.3, 0.8]} rotation={[0, 0, i ? 0.5 : -0.5]} castShadow />
      ))}
      <group position={[0, H, 0.02]} rotation={[0.25, 0, 0]} scale={clamp(u * 1.4)}>
        <mesh geometry={geoOf("sunDisc", () => new THREE.CylinderGeometry(0.085, 0.09, 0.05, 20))} material={plastic("#6a3a16", { rough: 0.8 })} rotation={[Math.PI / 2, 0, 0]} castShadow />
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return <mesh key={i} geometry={petal} material={plastic(i % 2 ? "#ffc812" : "#ffb000", { rough: 0.45 })} position={[Math.cos(a) * 0.14, Math.sin(a) * 0.14, -0.005]} rotation={[0, 0, a]} scale={[1.5, 0.55, 0.25]} castShadow />;
        })}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ grey patches
const Y = 0.006;
export const Patches: React.FC<{ t: number }> = ({ t }) => {
  const [ax, az] = PATH.a, [bx, bz] = PATH.b;
  const len = Math.hypot(ax - bx, az - bz);
  const yaw = Math.atan2(ax - bx, az - bz);
  const j = greyJ(t);
  const ringKey = Math.round(j.inner * 50) / 50;
  const h = greyH(t);
  const stalks: V3[] = [[JX - 0.3, 0, JZ + 2.3], [JX + 0.35, 0, JZ + 3.1], [JX - 0.62, 0, JZ + 0.4], [JX + 0.6, 0, JZ - 0.55]];
  const stalksH: V3[] = [[GREY_H[0] - 0.6, 0, 0.95], [GREY_H[0] + 0.2, 0, -1.05], [GREY_H[0] - 1.2, 0, -0.3]];
  return (
    <>
      {/* her path: an oval strip of dead grass behind her, it stays grey */}
      <mesh geometry={geoOf("pathPlane", () => new THREE.PlaneGeometry(1, 1))} material={greyMat()} position={[(ax + bx) / 2, Y, (az + bz) / 2]} rotation={[-Math.PI / 2, 0, yaw]} scale={[PATH.w, len + 0.6, 1]} receiveShadow />
      {ringKey < j.outer - 0.01 ? (
        <mesh geometry={geoOf(`jring${ringKey}`, () => new THREE.RingGeometry(ringKey, j.outer, 72, 1))} material={greyMat()} position={[JX, Y + 0.0005, JZ]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      ) : null}
      {stalks.map((p, i) => (Math.hypot(p[0] - JX, p[2] - JZ) > j.inner ? <Stalk key={`j${i}`} p={p} seed={i + 1} s={1.4} /> : null))}
      {h > 0.01 ? <mesh geometry={geoOf("hdisc", () => new THREE.CircleGeometry(1, 72))} material={greyMat("#4f5446")} position={[GREY_H[0], Y + 0.001, GREY_H[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[h, h, 1]} receiveShadow /> : null}
      {stalksH.map((p, i) => (Math.hypot(p[0] - GREY_H[0], p[2] - GREY_H[2]) < h - 0.05 ? <Stalk key={`h${i}`} p={p} seed={i + 9} s={1.4} /> : null))}
    </>
  );
};

// ------------------------------------------------------------------ the flying scoop + sparkles on the catch
export const FlyingScoop: React.FC<{ t: number }> = ({ t }) => {
  const s = scoopFlight(t);
  if (!s) return null;
  const g = geoOf("scoop2", () => new THREE.IcosahedronGeometry(0.064, 3));
  const trail = [1, 2, 3].map((k) => ({ k, f: scoopFlight(t - k * 0.035) })).filter((q) => q.f);
  return (
    <>
      <mesh geometry={g} material={plastic(CONE_SCOOPS[2], { rough: 0.38 })} position={s.p} rotation={[s.spin, s.spin * 0.4, 0]} castShadow />
      {trail.map(({ k, f }) => (
        <mesh key={k} geometry={g} material={coreMat("#ffd0e0", 0.95, 0.55 - k * 0.14)} position={f!.p} scale={1 - k * 0.22} userData={{ outline: false }} />
      ))}
    </>
  );
};
type Burst = { at: V3; t0: number; dur: number; n: number; r: number; size: number; elMin: number };
const BURSTS: Burst[] = [
  { at: [FLIGHT.P1[0], FLIGHT.P1[1] + 0.08, FLIGHT.P1[2]], t0: LAND, dur: 0.55, n: 9, r: 0.3, size: 0.75, elMin: 0.65 },
  { at: [JX, 0.12, JZ], t0: B.under + 0.05, dur: 0.6, n: 12, r: 0.9, size: 0.8, elMin: 0.2 },
  { at: [SUNFLOWER[0], 1.0, SUNFLOWER[2]], t0: B.popped + 0.25, dur: 0.6, n: 10, r: 0.3, size: 0.8, elMin: 0.2 },
];
export const Sparkles: React.FC<{ t: number }> = ({ t }) => {
  const g = geoOf("spark", () => new THREE.OctahedronGeometry(0.05, 0));
  return (
    <>
      {BURSTS.flatMap((b, j) => {
        const u = (t - b.t0) / b.dur;
        if (u <= 0 || u >= 1) return [];
        return Array.from({ length: b.n }, (_, i) => {
          const a = (i / b.n) * Math.PI * 2 + hash(i * 3.3 + j);
          const el = b.elMin + hash(i * 7.1 + j) * (1.35 - b.elMin);
          const r = b.r * (0.3 + 0.7 * (1 - (1 - u) * (1 - u)));
          const sc = Math.sin(Math.PI * clamp(u * 1.2)) * (0.7 + 0.5 * hash(i + j)) * b.size;
          const p: V3 = [b.at[0] + Math.cos(a) * Math.cos(el) * r, b.at[1] + Math.sin(el) * r * 0.8, b.at[2] + Math.sin(a) * Math.cos(el) * r];
          return <mesh key={`${j}-${i}`} geometry={g} material={coreMat(i % 3 ? "#fff1a0" : "#ffffff", 1.1)} position={p} rotation={[0, u * 3, 0.6]} scale={[sc * 0.6, sc * 1.4, sc * 0.6]} userData={{ outline: false }} />;
        });
      })}
    </>
  );
};

// ------------------------------------------------------------------ the ice-cream cart (our own design)
const stripes = () =>
  canvasTexture("awning", 512, 128, (g, W, H) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#ffffff" : "#ff5a8a";
      g.fillRect((i * W) / 8, 0, W / 8, H);
    }
  });
/** a painted cone (triangle + two scoops) on a pink panel */
const conePanel = () =>
  canvasTexture("conePanel", 256, 256, (g, W) => {
    g.fillStyle = "#ff5a8a";
    g.beginPath();
    g.roundRect(6, 6, W - 12, W - 12, 30);
    g.fill();
    g.fillStyle = "#e8a050";
    g.beginPath();
    g.moveTo(W * 0.32, W * 0.5);
    g.lineTo(W * 0.68, W * 0.5);
    g.lineTo(W * 0.5, W * 0.9);
    g.closePath();
    g.fill();
    for (const [x, y, c] of [[0.42, 0.44, "#7fe3b8"], [0.58, 0.44, "#ffd0e0"], [0.5, 0.3, "#ffffff"]] as [number, number, string][]) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x * W, y * W, W * 0.11, 0, Math.PI * 2);
      g.fill();
    }
  });
export const Cart: React.FC = () => {
  const { x, z, w, d, h, awningY } = CART;
  const wheel = geoOf("cartWheel", () => new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20));
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={rbox(w, h - 0.18, d, 0.04)} material={plastic("#7fe3c8", { rough: 0.45 })} position={[0, 0.18 + (h - 0.18) / 2, 0]} castShadow receiveShadow />
      <mesh geometry={rbox(w + 0.06, 0.06, d + 0.06, 0.02)} material={plastic("#ffffff", { rough: 0.4 })} position={[0, h, 0]} castShadow receiveShadow />
      {/* front panel: a big painted cone */}
      <mesh geometry={geoOf("cartPanel", () => new THREE.PlaneGeometry(0.5, 0.5))} material={plastic("#ffffff", { decal: true, map: conePanel() })} position={[0, 0.5, d / 2 + 0.005]} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={wheel} material={plastic("#2a2a3a", { rough: 0.6 })} position={[s * (w / 2 - 0.2), 0.16, d / 2 + 0.035]} rotation={[Math.PI / 2, 0, 0]} castShadow />
      ))}
      {/* poles + striped awning + the sign on its front edge */}
      {[-1, 1].map((s) => (
        <mesh key={`p${s}`} geometry={geoOf("cartPole", () => new THREE.CylinderGeometry(0.025, 0.025, 1, 8))} material={plastic("#f4f4f2", { rough: 0.4 })} position={[s * (w / 2 - 0.05), (h + awningY) / 2, -d / 2 + 0.05]} scale={[1, awningY - h, 1]} castShadow />
      ))}
      <mesh geometry={rbox(w + 0.3, 0.06, d + 0.5, 0.02)} material={plastic("#ffffff", { rough: 0.5, map: stripes() })} position={[0, awningY, 0.1]} rotation={[0.12, 0, 0]} castShadow receiveShadow />
      <mesh geometry={rbox(w + 0.2, 0.3, 0.05, 0.02)} material={plastic("#ffffff", { rough: 0.5 })} position={[0, awningY + 0.2, d / 2 + 0.32]} castShadow />
      <mesh geometry={geoOf("cartSign", () => new THREE.PlaneGeometry(w + 0.12, 0.26))} material={plastic("#ffffff", { decal: true, map: textTex("cartSign", ["ICE CREAM"], { w: 1024, h: 180, bg: "#ffffff", fg: "#e0283c" }) })} position={[0, awningY + 0.2, d / 2 + 0.35]} />
      <Blob p={[0, 0, 0]} sx={w + 0.4} sz={d + 0.4} op={0.6} />
    </group>
  );
};

// ------------------------------------------------------------------ contact shadows
export const Contacts: React.FC<{ t: number; actors: StoryActor[] }> = ({ t, actors }) => (
  <>
    {actors.flatMap((a) => {
      if (a.key === "hero" && heroLying(t)) {
        const c = heroBody(t);
        return [<Blob key="hb" p={[c[0], 0, c[2]]} sx={1.9} sz={0.85} op={0.55} />];
      }
      if (a.key === "hero" && t >= B.tripped + 1.2) {
        const p = a.pose;
        return [<Blob key="hs" p={[p.x + Math.sin(p.yaw) * 0.2, 0, p.z + Math.cos(p.yaw) * 0.2]} sx={1.1} sz={0.85} yaw={p.yaw - Math.PI / 2} op={0.55} />];
      }
      return solesOf(a.pose, a.s).map((c, i) => {
        const g = a.key.startsWith("extra") ? 0.05 : 0;
        const hgt = Math.max(0, c[1] - g);
        return <Blob key={`${a.key}${i}`} p={[c[0], g, c[2]]} sx={0.42 * a.s * (1 + hgt * 2)} sz={0.36 * a.s * (1 + hgt * 2)} yaw={-a.pose.yaw} op={0.62 * (1 - clamp(hgt / 0.22))} />;
      });
    })}
    <Blob p={[ROCK.x, 0, ROCK.z]} sx={0.34} sz={0.3} op={0.6} />
  </>
);
void ss;
