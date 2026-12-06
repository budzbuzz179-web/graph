// "The Coin on Stonepeak" — the composition. 60 fps; CoinShortSub renders SUB sub-frames per output frame for motion
// blur (render.sh FPS=60 SUB=2 averages them). The shot is chosen by the OUTPUT frame, time by the sub-frame.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { subFrame, useFonts } from "../engine/core/frame";
import { View } from "../engine/core/View";
import type { Cam } from "../engine/core/View";
import { Blocky } from "../blocky/Blocky";
import { Blob } from "../blocky/Contact";
import { geoOf, plastic } from "../blocky/mat";
import { coneMatrix, soleWorld } from "../blocky/motion";
import type { V3 } from "../blocky/motion";
import { PopCaptions } from "../library/PopCaptions";
import type { Chunk } from "../engine/core/captions";
import { B, Home } from "../ai/sets";
import { CAPTIONS, DURATION, FPS, SHOTS } from "../plan.gen";
import { member } from "./cast";
import { lensCam } from "./lens";
import type { PlanShot } from "./lens";
import { moodOfShot } from "./mood";
import { Animal, Burger, Coin, CoinGlow, IceCreamTruck, LiftChair, Sprinkles } from "./props";
import { BASE, Base, Peak, SLOPE, Slope, Street, Studio, peakY } from "./sets";
import { faceOf, E, END, FLIPS, baseChair, baseTruckZ, burgerOnTable, coinOnRock, coinSpot, peakDrone, slopeChairs, stage, streetTruck, TRUCK_X } from "./story";
import type { ActorState, Flip } from "./story";

export const COIN_FRAMES = DURATION;
export const SUBN = 2;
const PLAN = SHOTS as unknown as PlanShot[];
export const shotIdx = (n: number) => {
  let i = 0;
  for (let k = 0; k < PLAN.length; k++) if (n >= Math.round(PLAN[k].t * FPS)) i = k;
  return i;
};
const NAMES: Record<string, string> = { milo: "Milo", brick: "Brick", stonepeak: "Stonepeak", tv: "TV", i: "I" };
const CHUNKS: Chunk[] = CAPTIONS.map((c, i) => ({
  words: c.text.replace(/"/g, "").split(" ").map((w) => {
    const k = w.replace(/[^a-z']/g, "");
    if (k === "i" || k.startsWith("i'")) return "I" + w.slice(1);
    return NAMES[k] ? w.replace(k, NAMES[k]) : w;
  }),
  a: c.frame / FPS,
  b: i + 1 < CAPTIONS.length ? CAPTIONS[i + 1].frame / FPS : END,
}));
const BG: Record<string, string> = { home: "#ffd8c0", news: "#1f2a5a", street: "#8ec9f2", base: "#8ec9f2", slope: "#8ec9f2", peak: "#ffb070" };

const Sweat: React.FC<{ a: ActorState; t: number }> = ({ a, t }) => {
  const f = coinSpot(a);
  return (
    <>
      {[0, 1, 2].map((i) => {
        const u = ((t * 1.3 + i / 3) % 1);
        const sx = (i - 1) * 0.16 * a.s;
        return <mesh key={i} geometry={geoOf("sweat", () => new THREE.SphereGeometry(0.03, 10, 8))} material={plastic("#9fd8ff", { rough: 0.1, emissive: "#6ab8ff", ei: 0.3, transparent: true, opacity: 1 - u })} position={[f[0] + sx * (1 + u), f[1] - 0.2 * a.s - 0.25 * u, f[2]]} scale={[1, 1.4, 1]} />;
      })}
    </>
  );
};

const Actor: React.FC<{ a: ActorState; t: number }> = ({ a, t }) => {
  if (a.quad) return <><Animal q={a.quad} kind={a.kind as "dog" | "goat"} t={t} />{a.kind === "dog" && t > E.sun ? <pointLight position={[a.quad.x, 1.6, a.quad.z + 1.2]} color="#fff6ea" intensity={2.2} distance={3.2} decay={2} /> : null}</>;
  const m = member(a.who);
  const feet = [soleWorld(a.pose, "L"), soleWorld(a.pose, "R")];
  const held = a.held === "burger" ? { side: "L" as const, node: <Burger s={1.1} /> }
    : a.held ? { side: "R" as const, node: <Coin p={[0, 0.12, 0]} r={0.11} gold spin={t * 3} /> } : undefined;
  const body = <Blocky pose={a.pose} look={m.look} emotion={a.emotion} blink={a.blink} scale={a.s} held={held} />;
  const hip: V3 = [a.pose.x, a.pose.y, a.pose.z];
  const ground = a.pose.y < 1.2 * a.s + 0.05;
  return (
    <>
      {a.spin ? (
        <group position={hip} rotation={a.spin}>
          <group position={[-hip[0], -hip[1], -hip[2]]}>{body}</group>
        </group>
      ) : body}
      {a.glow ? <pointLight position={[a.pose.x, a.pose.y + 1.0 * a.s, a.pose.z + 0.4]} color="#ffd040" intensity={0.5 * a.glow} distance={1.6} decay={2} /> : null}
      {a.sweat ? <Sweat a={a} t={t} /> : null}
      {!a.spin && ground ? feet.map((f, i) => <Blob key={i} p={[f[0], f[1] - 0.02 + 0.006, f[2]]} sx={0.42 * a.s} sz={0.5 * a.s} yaw={a.pose.yaw} op={0.42} />) : null}
    </>
  );
};

/** sprinkles that landed on someone's head and shoulders after the crash */
const SPR = ["#ff4a8a", "#ffd23a", "#4ab8ff", "#7ed321", "#ffffff", "#b07aff", "#ff8a1f"];
const Covered: React.FC<{ a: ActorState; k: number }> = ({ a, k }) => {
  const f = faceOf(a);
  const n = Math.round(18 * k);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const h = (x: number) => { const v = Math.sin(x * 127.1 + a.seed * 311.7) * 43758.5; return v - Math.floor(v); };
        const hp = (a.pose.headPitch ?? 0) + a.pose.pitch;
        const dx = (h(i * 1.3) - 0.5) * 0.36 * a.s, dz0 = (h(i * 2.7) - 0.5) * 0.3 * a.s;
        const top = 0.152 * a.s;
        const dz = dz0 * Math.cos(hp) + top * Math.sin(hp), y = f[1] + top * Math.cos(hp) - dz0 * Math.sin(hp) + (a.pose.bob ?? 0);
        const yw = a.pose.yaw;
        const px = f[0] + Math.cos(yw) * dx + Math.sin(yw) * dz, pz = f[2] - Math.sin(yw) * dx + Math.cos(yw) * dz;
        return <mesh key={i} geometry={geoOf("sprinkle", () => new THREE.CapsuleGeometry(0.012, 0.05, 2, 6))} material={plastic(SPR[i % SPR.length], { rough: 0.4 })} position={[px, y + 0.012, pz]} rotation={[Math.PI / 2, 0, i * 1.7]} />;
      })}
    </>
  );
};

/** seen from the top of Stonepeak: the crowd round the ice cream truck, Brick's legs sticking out of its roof */
const TOWN_Z = 40;
const TownBelow: React.FC<{ t: number }> = ({ t }) => {
  const cols = ["#e8302a", "#2f63c9", "#ffd23a", "#7a3ab0", "#3ad06a", "#ff8a1f", "#f4f4f2", "#2ab8c8"];
  return (
    <group position={[0.1, peakY(TOWN_Z) + 0.05, TOWN_Z]} rotation={[Math.atan(SLOPE * 1.2), 0, 0]} scale={1.7}>
      <mesh geometry={geoOf("townLot", () => new THREE.CircleGeometry(7, 28))} material={plastic("#b8ae9a", { rough: 0.95 })} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 1.5]} />
      <IceCreamTruck p={[0, 0, 0]} t={t} hole />
      {/* Brick's legs, kicking */}
      {[-0.13, 0.13].map((x, i) => (
        <group key={x} position={[x, 2.45, 0.55]} rotation={[0.35 * Math.sin(t * 9 + i * 3), 0, 0]}>
          <B s={[0.25, 0.55, 0.25]} p={[0, 0.28, 0]} c="#5a5e68" />
          <B s={[0.27, 0.12, 0.32]} p={[0, 0.6, 0.04]} c="#f4f4f2" />
        </group>
      ))}
      {Array.from({ length: 22 }, (_, i) => {
        const a = -1.2 + (i / 21) * 2.4, r = 3.6 + 1.0 * (i % 3);
        const x = Math.sin(a) * r, z = 1.0 + Math.cos(a) * r;
        const jump = t > E.laugh ? 0.12 * Math.abs(Math.sin(t * 8 + i)) : 0;
        return (
          <group key={i} position={[x, jump, z]} rotation={[0, Math.atan2(-x, 0.55 - z), 0]}>
            <B s={[0.32, 0.55, 0.22]} p={[0, 0.28, 0]} c="#3a3f55" />
            <B s={[0.52, 0.55, 0.28]} p={[0, 0.83, 0]} c={cols[i % cols.length]} />
            <B s={[0.3, 0.3, 0.3]} p={[0, 1.27, 0]} c="#e8b88a" />
          </group>
        );
      })}
    </group>
  );
};

/** the living-room TV switching on to the news */
const TVOn: React.FC<{ t: number }> = ({ t }) => {
  const u = t - (E.tvOn - 0.1);
  const k = u < 0.12 ? u / 0.12 : 1;
  const flash = u < 0.25 ? 1.5 * (1 - u / 0.25) : 0;
  const glow = (0.9 + flash) * k;
  return (
    <group position={[-3.26, 0.9, -0.4]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={geoOf("tvScreen", () => new THREE.PlaneGeometry(1.1, 0.62))} material={plastic("#2a4ab0", { emissive: "#3a5ad0", ei: glow })} />
      <mesh geometry={geoOf("tvMtn", () => new THREE.ConeGeometry(0.22, 0.32, 3))} material={plastic("#e8eef8", { emissive: "#ffffff", ei: 0.6 * k })} position={[0.12, 0.0, 0.004]} scale={[1, 1, 0.02]} />
      <mesh geometry={geoOf("tvSun", () => new THREE.CircleGeometry(0.05, 16))} material={plastic("#ffd23a", { emissive: "#ffd23a", ei: 1.2 * k })} position={[0.12, 0.22, 0.005]} />
      <mesh geometry={geoOf("tvAnchor", () => new THREE.PlaneGeometry(0.16, 0.2))} material={plastic("#7a3ab0", { emissive: "#7a3ab0", ei: 0.6 * k })} position={[-0.25, -0.08, 0.005]} />
      <mesh geometry={geoOf("tvAnchorH", () => new THREE.PlaneGeometry(0.1, 0.1))} material={plastic("#f1c393", { emissive: "#f1c393", ei: 0.6 * k })} position={[-0.25, 0.08, 0.006]} />
      <mesh geometry={geoOf("tvTicker", () => new THREE.PlaneGeometry(1.1, 0.08))} material={plastic("#ffd23a", { emissive: "#ffd23a", ei: 0.9 * k })} position={[0, -0.24, 0.006]} />
      <mesh geometry={geoOf("tvLive", () => new THREE.PlaneGeometry(0.14, 0.06))} material={plastic("#e8202a", { emissive: "#ff2a2a", ei: 1.2 * k * (Math.sin(t * 5) > -0.3 ? 1 : 0.5) })} position={[-0.42, 0.24, 0.006]} />
      <pointLight position={[0, 0, 0.6]} color="#8aa8ff" intensity={1.2 * k + flash} distance={3} decay={2} />
    </group>
  );
};

/** the thumb of the right hand (world), for the coin before the flick */
const thumbOf = (a: ActorState): V3 => {
  const v = new THREE.Vector3(0, 0.03, 0.05).applyMatrix4(coneMatrix(a.pose, "R"));
  const h = a.pose;
  return [h.x + (v.x - h.x) * a.s, h.y + (v.y - h.y) * a.s, h.z + (v.z - h.z) * a.s];
};
/** the flip coin: on the thumb before t0, flicked up at t0 (spinning, over the head), comes down just above the head
 * by t1 on its face, glows green or red, fades */
const FlipCoin: React.FC<{ f: Flip; a: ActorState; t: number; cam: Cam }> = ({ f, a, t, cam }) => {
  const d = Math.max(0.35, f.t1 - f.t0);
  const u = Math.min(1, Math.max(0, (t - f.t0) / d));
  const top0 = coinSpot(a);
  const R: V3 = [top0[0], top0[1] + (f.who === "driver" ? 0.25 : 0), top0[2]];
  const H: V3 = a.quad ? [R[0], R[1] - 0.35, R[2]] : thumbOf(a);
  const hArc = (d > 0.5 ? 0.75 : 0.5) * (a.quad ? 0.7 : a.s);
  const after = t - f.t1;
  const bounce = after > 0 ? 0.06 * Math.exp(-after * 7) * Math.abs(Math.sin(after * 18)) : 0;
  const p: V3 = t < f.t0 ? H : [H[0] + (R[0] - H[0]) * u, H[1] + (R[1] - H[1]) * u + hArc * 4 * u * (1 - u) + bounce, H[2] + (R[2] - H[2]) * u];
  const yaw = Math.atan2(cam.pos[0] - p[0], cam.pos[2] - p[2]);
  const endA = f.heads ? 0 : Math.PI;
  const spin = t < f.t0 ? 0.25 : endA + (1 - u) * (1 - u) * Math.PI * 2 * Math.max(3, Math.round(d * 4));
  const fade = after > 1.15 ? Math.max(0, 1 - (after - 1.15) / 0.3) : 1;
  const inHand = t < f.t0 ? Math.min(1, (t - (f.t0 - 0.55)) / 0.12) * (a.quad ? 0 : 0.75) : 1;
  const s = Math.max(0.001, inHand * fade * (after > 0 && after < 0.25 ? 1 + 0.25 * Math.sin((after / 0.25) * Math.PI) : 1));
  const glow = after > 0 ? Math.min(1, after / 0.08) * fade : 0;
  const r = a.quad ? 0.13 : 0.15;
  return (
    <>
      <Coin p={p} r={r} yaw={yaw} spin={spin} gold={f.gold} s={s} />
      <CoinGlow p={[p[0] - Math.sin(yaw) * 0.03, p[1], p[2] - Math.cos(yaw) * 0.03]} yaw={yaw} heads={f.heads} a={glow} r={r} />
      {glow > 0 ? <pointLight position={[p[0] - Math.sin(yaw) * 0.4, p[1] + 0.2, p[2] - Math.cos(yaw) * 0.4]} color={f.heads ? "#5aff7a" : "#ff4a4a"} intensity={(f.heads ? 0.25 : 0.6) * glow} distance={1.4} decay={2} /> : null}
    </>
  );
};

/** HEADS! / TAILS label that pops in on the result word (top of the frame, away from the captions) */
const ResultLabel: React.FC<{ f: Flip; t: number }> = ({ f, t }) => {
  const u = t - f.t1;
  if (u < 0 || u > 1.25) return null;
  const s = u < 0.12 ? 0.6 + 0.55 * (u / 0.12) : u < 0.22 ? 1.15 - 0.15 * ((u - 0.12) / 0.1) : 1;
  const op = u > 1.0 ? 1 - (u - 1.0) / 0.25 : 1;
  const c = f.gold ? "#ffcc20" : f.heads ? "#2ad84a" : "#ff3a3a";
  return (
    <div style={{ position: "absolute", top: 250, left: 0, width: 1080, textAlign: "center", opacity: op }}>
      <span style={{ display: "inline-block", transform: `scale(${s}) rotate(${f.heads ? -4 : 4}deg)`, fontFamily: "Poppins", fontWeight: 800, fontSize: 118, letterSpacing: 4, color: "#ffffff", background: c, padding: "8px 46px 2px", borderRadius: 40, border: "10px solid #111", WebkitTextStroke: "6px #111", paintOrder: "stroke fill", boxShadow: "0 10px 0 #111" }}>
        {f.heads ? "HEADS!" : "TAILS"}
      </span>
    </div>
  );
};

/** the TV look for the news: a bezel, LIVE, the ticker */
const TVFrame: React.FC<{ t: number }> = ({ t }) => (
  <>
    <AbsoluteFill style={{ border: "26px solid #111", borderRadius: 34, boxShadow: "inset 0 0 120px rgba(0,0,0,0.55)" }} />
    <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.06) 0px, rgba(0,0,0,0.06) 2px, rgba(0,0,0,0) 3px, rgba(0,0,0,0) 6px)" }} />
    <div style={{ position: "absolute", top: 130, left: 70, background: "#e8202a", color: "#fff", fontFamily: "Poppins", fontWeight: 800, fontSize: 52, padding: "4px 26px", borderRadius: 12, opacity: Math.sin(t * 5) > -0.3 ? 1 : 0.6 }}>● LIVE</div>
    <div style={{ position: "absolute", top: 1460, left: 26, width: 1028, height: 92, background: "#ffd23a", overflow: "hidden", borderTop: "6px solid #111", borderBottom: "6px solid #111" }}>
      <div style={{ position: "absolute", left: 1080 - ((t * 260) % 2600), top: 6, whiteSpace: "nowrap", fontFamily: "Poppins", fontWeight: 800, fontSize: 58, color: "#111" }}>
        BREAKING: COIN ON STONEPEAK • HEADS FOREVER • HUNT ENDS AT SUNSET • BREAKING: COIN ON STONEPEAK
      </div>
    </div>
  </>
);

export const CoinShort: React.FC<{ sub?: boolean }> = ({ sub = false }) => {
  useFonts();
  const g = useCurrentFrame();
  const { n, fp } = sub ? subFrame(g, SUBN, 0.35) : { n: g, fp: g };
  const t = fp / FPS;
  const tOut = n / FPS;
  const idx = shotIdx(n);
  const shot = PLAN[idx];
  const set = shot.set;
  const as = stage(set, t);
  const cam = lensCam(shot, idx, t, as);
  const indoor = set === "home" || set === "news";
  const mood = moodOfShot(set, shot.id, cam, t, E.sun, E.andMe - 0.5);
  const flips = FLIPS.filter((f) => f.sets.includes(set) && t >= f.t0 - 0.55 && t < f.t1 + 1.5);
  const st = streetTruck(t);
  const chair = set === "base" ? baseChair(t) : null;
  const crashed = t > E.crash;
  const flash = (t > E.crash ? 0.9 * Math.exp(-(t - E.crash) * 6) : 0) + (t > E.bonk2 && set === "slope" ? 0.35 * Math.exp(-(t - E.bonk2) * 9) : 0) + (t > E.clang && set === "slope" ? 0.35 * Math.exp(-(t - E.clang) * 9) : 0);
  return (
    <AbsoluteFill style={{ background: BG[set] }}>
      <View mood={mood} cam={cam} t={t} blur={0.8} sky={!indoor} exposure={flash + (indoor ? 0.45 : 0)}>
        {set === "home" ? <><Home t={t} party={false} />{t > E.tvOn - 0.1 ? <TVOn t={t} /> : null}{burgerOnTable(t) ? <group position={burgerOnTable(t)!}><Burger s={1.1} /></group> : null}</> : null}
        {set === "news" ? <Studio t={t} /> : null}
        {set === "street" ? <><Street t={t} /><IceCreamTruck p={[TRUCK_X, 0, st.z]} t={t} roll={st.roll} /></> : null}
        {set === "base" ? (
          <>
            <Base t={t} crowd={t > E.tv} screen={t < E.crash ? ["STONEPEAK", t > E.bGrabH ? "BRICK GOT IT!" : "WHO WILL GET IT?"] : ["OOPS!"]} />
            <IceCreamTruck p={[BASE.truck[0], 0, baseTruckZ(t)]} t={t} roll={-baseTruckZ(t) / 0.36} hole={crashed} shake={crashed ? Math.exp(-(t - E.crash) * 3) : 0} />
            {crashed ? <Sprinkles c={[BASE.truck[0], 3.0, BASE.truck[1] + 0.55]} t={t} t0={E.crash} n={260} spread={3.2} roof={[BASE.truck[0], BASE.truck[1] + 0.55]} /> : null}
            {chair ? <LiftChair p={chair} /> : null}
          </>
        ) : null}
        {set === "slope" ? <Slope t={t} chairs={slopeChairs} /> : null}
        {set === "peak" ? (
          <>
            <Peak t={t} coin={!!coinOnRock(t)} drone={t < E.tumH + 1.5 ? peakDrone(t) : undefined} />
            {t > E.crash ? <TownBelow t={t} /> : null}
            {coinOnRock(t) ? <Coin p={coinOnRock(t)!} r={0.17} yaw={0.3 * Math.sin(t * 0.9)} gold spin={0} /> : null}
          </>
        ) : null}
        {as.map((a) => <Actor key={a.who} a={a} t={t} />)}
        {set === "base" && t > E.crash + 0.9 ? as.filter((a) => a.kind === "human" && a.who !== "brick").map((a) => <Covered key={`c${a.who}`} a={a} k={Math.min(1, (t - E.crash - 0.9) / 0.5)} />) : null}
        {flips.map((f, i) => {
          const a = as.find((x) => x.who === f.who);
          return a ? <FlipCoin key={i} f={f} a={a} t={t} cam={cam} /> : null;
        })}
      </View>
      {set === "news" ? <TVFrame t={t} /> : null}
      {flips.map((f, i) => (as.some((x) => x.who === f.who) ? <ResultLabel key={i} f={f} t={t} /> : null))}
      {t > E.crash && t < E.crash + 0.25 ? <AbsoluteFill style={{ background: "#ffffff", opacity: 0.7 * (1 - (t - E.crash) / 0.25) }} /> : null}
      <PopCaptions chunks={CHUNKS} t={tOut} until={END - 0.3} />
    </AbsoluteFill>
  );
};
