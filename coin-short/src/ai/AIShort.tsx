// "My AI Can't Lie" — the composition. 60 fps; AIShortSub renders SUB sub-frames per output frame for motion blur
// (render.sh with FPS=60 SUB=2 averages them). The shot is chosen by the OUTPUT frame, time by the sub-frame.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { subFrame, useFonts } from "../engine/core/frame";
import { View } from "../engine/core/View";
import { Blocky } from "../blocky/Blocky";
import { Blob } from "../blocky/Contact";
import { geoOf, plastic } from "../blocky/mat";
import { hash, soleWorld } from "../blocky/motion";
import type { V3 } from "../blocky/motion";
import { moodFor, setMoodShots } from "../library/mood";
import { PopCaptions } from "../library/PopCaptions";
import { Schoolyard } from "../library/places";
import type { Chunk } from "../engine/core/captions";
import { CAPTIONS, DURATION, FPS, SHOTS } from "../plan.gen";
import { AIBot } from "./AIBot";
import { member } from "./cast";
import { lensCam, sparkAt } from "./lens";
import type { PlanShot } from "./lens";
import { Classroom, GiftBox, Gym, Hall, Home } from "./sets";
import { ballAt, botScreen, E, END, pebbleFree, stage } from "./story";
import type { ActorState } from "./story";

export const AI_FRAMES = DURATION;
export const SUBN = 2;
const PLAN = SHOTS as unknown as PlanShot[];
const ENDING = new Set(PLAN.filter((s) => s.t >= E.won - 1).map((s) => s.id));
setMoodShots([], [...ENDING]);

export const shotIdx = (n: number) => {
  let i = 0;
  for (let k = 0; k < PLAN.length; k++) if (n >= Math.round(PLAN[k].t * FPS)) i = k;
  return i;
};
const CHUNKS: Chunk[] = CAPTIONS.map((c, i) => ({
  words: c.text.replace(/"/g, "").split(" ").map((w) => (w.replace(/[^a-z']/g, "") === "ai" ? w.replace("ai", "AI") : /^i('|$|[^a-z])/.test(w) ? "I" + w.slice(1) : w.replace(/^kai/, "Kai").replace(/^nia/, "Nia").replace(/^dex/, "Dex").replace(/^pebble/, "Pebble"))),
  a: c.frame / FPS,
  b: i + 1 < CAPTIONS.length ? CAPTIONS[i + 1].frame / FPS : END,
}));

const BG: Record<string, string> = { class: "#ffe8b0", home: "#ffd8c0", gym: "#5a7ae8", hall: "#fff2c8", yard: "#8ec9f2" };

const Spark: React.FC<{ p: V3; t: number }> = ({ p, t }) => (
  <group position={p}>
    <mesh geometry={geoOf("spark", () => new THREE.IcosahedronGeometry(0.32, 1))} material={plastic("#9ff4ff", { emissive: "#5ad8ff", ei: 6 })} rotation={[t * 9, t * 7, 0]} />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <mesh key={i} geometry={geoOf("sparkbit", () => new THREE.BoxGeometry(0.05, 0.05, 0.7))} material={plastic("#ffffff", { emissive: "#8ff0ff", ei: 5 })}
        rotation={[hash(i + Math.floor(t * 30)) * 6, hash(i * 3 + Math.floor(t * 30)) * 6, 0]} />
    ))}
  </group>
);
/** tiny sparks flying from the room centre to every bot between "AI" and "room" */
const SparkRain: React.FC<{ t: number; as: ActorState[] }> = ({ t, as }) => {
  if (t < E.hitNia || t > E.allHit + 0.5) return null;
  const c: V3 = [0, 4.2, 1.0];
  return (
    <>
      {as.filter((a) => a.bot).map((a, i) => {
        const u = Math.min(1, Math.max(0, (t - E.hitNia - 0.03 * i) / 0.45));
        if (u <= 0 || u >= 1) return null;
        const q = botScreen(a);
        return <mesh key={a.who} geometry={geoOf("sparkS", () => new THREE.SphereGeometry(0.05, 8, 6))} material={plastic("#9ff4ff", { emissive: "#5ad8ff", ei: 6 })} position={[c[0] + (q[0] - c[0]) * u, c[1] + (q[1] - c[1]) * u + 0.3 * Math.sin(Math.PI * u), c[2] + (q[2] - c[2]) * u]} />;
      })}
    </>
  );
};
const CONF = ["#ff4a5a", "#ffd23a", "#2f9bff", "#7ed321", "#ff8ac8", "#ffffff"];
const Confetti: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  if (t < t0) return null;
  return (
    <>
      {Array.from({ length: 160 }, (_, i) => {
        const born = t0 + hash(i * 1.3) * 3.5;
        const u = t - born;
        if (u < 0) return null;
        const y = 5.2 - ((u * (0.7 + 0.5 * hash(i * 2.1))) % 5.4);
        const x = -5 + 10 * hash(i * 4.7) + 0.2 * Math.sin(u * 2 + i);
        const z = -4 + 7.5 * hash(i * 7.9);
        return <mesh key={i} geometry={geoOf("conf", () => new THREE.PlaneGeometry(0.06, 0.09))} material={plastic(CONF[i % CONF.length], { side: THREE.DoubleSide, rough: 0.4 })} position={[x, y, z]} rotation={[u * 4 + i, u * 3 + i * 2, 0]} />;
      })}
    </>
  );
};

const Actor: React.FC<{ a: ActorState; t: number }> = ({ a, t }) => {
  const m = member(a.who);
  const feet = [soleWorld(a.pose, "L"), soleWorld(a.pose, "R")];
  const lying = a.pose.pitch < -0.6;
  return (
    <>
      <Blocky
        pose={a.pose}
        look={m.look}
        emotion={a.emotion}
        blink={a.blink}
        scale={a.s}
        held={a.held ? { side: "R", node: <mesh geometry={geoOf("dball", () => new THREE.SphereGeometry(0.12, 20, 14))} material={plastic("#e8302a", { rough: 0.35 })} position={[0, 0.1, 0]} castShadow /> } : undefined}
        shoulder={a.bot ? <AIBot kind={m.bot} color={m.botColor} screen={a.bot.screen} talk={a.bot.talk} glasses={a.bot.glasses} hop={a.bot.hop} glow={a.bot.glow} squash={a.bot.squash} t={t} seed={m.seed} /> : undefined}
      />
      {lying ? <Blob p={[a.pose.x, 0.004, a.pose.z]} sx={0.9 * a.s} sz={1.6 * a.s} yaw={a.pose.yaw} op={0.5} /> : feet.map((f, i) => <Blob key={i} p={[f[0], 0.004, f[2]]} sx={0.42 * a.s} sz={0.5 * a.s} yaw={a.pose.yaw} op={0.42} />)}
    </>
  );
};

export const AIShort: React.FC<{ sub?: boolean }> = ({ sub = false }) => {
  useFonts();
  const g = useCurrentFrame();
  const { n, fp } = sub ? subFrame(g, SUBN, 0.35) : { n: g, fp: g };
  const t = fp / FPS;
  const tOut = n / FPS;
  const idx = shotIdx(n);
  const shot = PLAN[idx];
  const as = stage(shot.set, t);
  const cam = lensCam(shot, idx, t, as);
  const indoor = shot.set !== "yard";
  // the ending is golden (GOLD_STORE: bright warm key); everything else the bright store mood; the yard is daylight
  const mood = moodFor(!indoor ? "earth" : ENDING.has(shot.id) ? "store2" : "store", shot.id, cam);
  // flashes: the ZAP, each bot hit, a nervous flicker while everyone is glitched
  const flash = (t > E.zap ? 1.1 * Math.exp(-(t - E.zap) * 5) : 0) + (t > E.hitDex ? 0.4 * Math.exp(-(t - E.hitDex) * 9) : 0) + (t > E.hitNia ? 0.4 * Math.exp(-(t - E.hitNia) * 9) : 0)
    + (t > E.allHit && t < E.gasp && shot.set === "gym" ? 0.06 * Math.sin(t * 37) * Math.sin(t * 11) : 0);
  const free = shot.set === "home" ? pebbleFree(t, as.find((a) => a.who === "kai")) : null;
  const ball = shot.set === "gym" ? ballAt(t, as.find((a) => a.who === "dex"), as.find((a) => a.who === "kai")) : null;
  const spark = shot.set === "gym" ? sparkAt(t, as) : null;
  return (
    <AbsoluteFill style={{ background: BG[shot.set] }}>
      <View mood={mood} cam={cam} t={t} blur={0.8} sky={!indoor} exposure={flash + (indoor ? 0.55 : 0)}>
        {shot.set === "class" ? <Classroom t={t} /> : null}
        {shot.set === "home" ? <><Home t={t} party={t >= E.boxOpen - 1.6} /><GiftBox t={t} tOpen={E.boxOpen} /></> : null}
        {shot.set === "gym" ? <Gym t={t} assembly={t >= E.vote - 0.01} gold={t >= E.won ? 1 : 0} vote={t < E.won} /> : null}
        {shot.set === "hall" ? <Hall t={t} /> : null}
        {shot.set === "yard" ? <Schoolyard t={t} /> : null}
        {as.map((a) => <Actor key={a.who} a={a} t={t} />)}
        {free ? <group position={free.p}><AIBot kind="pebble" screen={free.screen} t={t} seed={1} hop={free.hop} /></group> : null}
        {ball ? <mesh geometry={geoOf("dball", () => new THREE.SphereGeometry(0.12, 20, 14))} material={plastic("#e8302a", { rough: 0.35 })} position={ball} castShadow /> : null}
        {spark ? <Spark p={spark} t={t} /> : null}
        {shot.set === "gym" ? <SparkRain t={t} as={as} /> : null}
        {shot.set === "gym" ? <Confetti t={t} t0={E.chaos} /> : null}
      </View>
      {/* the ZAP: an electric-blue full-frame flash that fades in 0.35 s */}
      {t > E.zap && t < E.zap + 0.35 ? <AbsoluteFill style={{ background: "#7fe8ff", opacity: 0.75 * (1 - (t - E.zap) / 0.35), mixBlendMode: "screen" }} /> : null}
      <PopCaptions chunks={CHUNKS} t={tOut} until={END - 0.3} />
    </AbsoluteFill>
  );
};
