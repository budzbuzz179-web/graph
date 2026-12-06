// The AI buddies of "My AI Can't Lie": a small blocky robot that rides on its kid's shoulder (Blocky `shoulder` slot).
// A rounded body, a glowing screen face (unlit, so bloom catches it), a stub antenna, little arms and feet.
// Variants: pebble (dented grey, bent antenna, one flickering eye), lumi (sleek white, halo), goldie (gold, sunglasses),
// basic (any colour). The screen shows a state: eyes, talk, typing, glitch, spin, L, or an icon.
import React from "react";
import * as THREE from "three";
import { canvasTexture, geoOf, plastic, rbox } from "../blocky/mat";
import { hash } from "../blocky/motion";

export type BotKind = "pebble" | "lumi" | "goldie" | "basic";
export type Screen =
  | "eyes" | "happy" | "sad" | "shock" | "talk" | "typing" | "glitch" | "spin" | "L" | "busy" | "heart" | "zigzag"
  | "nightlight" | "meat" | "cupcake" | "teddy" | "pizza" | "slide" | "crown" | "sorry" | "check" | "tuna" | "ball" | "president";
export type BotProps = { kind: BotKind; color?: string; screen: Screen; t: number; seed?: number; talk?: boolean; glasses?: number; yaw?: number; hop?: number; glow?: number; s?: number; squash?: number };

const SW = 0.15, SH = 0.11; // screen size (m)
const basic = new Map<string, THREE.MeshBasicMaterial>();
const screenMat = (tex: THREE.Texture, k: number) => {
  const key = `${tex.uuid}|${k.toFixed(2)}`;
  let m = basic.get(key);
  if (!m) {
    if (basic.size > 300) basic.clear();
    m = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(k, k, k), toneMapped: false });
    basic.set(key, m);
  }
  return m;
};

const ICON: Partial<Record<Screen, string>> = { nightlight: "🌙", meat: "❓", cupcake: "🧁", teddy: "🧸", pizza: "🍕", slide: "🛝", crown: "👑", heart: "💖", tuna: "🐟", ball: "⚽", president: "🗳️" };

/** draw one screen state; ph = animation phase bucket (0..7), so animated states only build 8 textures */
const screenTex = (scr: Screen, ph: number, kind: BotKind, flick: boolean) =>
  canvasTexture(`bot|${scr}|${ph}|${kind}|${flick ? 1 : 0}`, 384, 282, (g, W, H) => {
    const bg = scr === "glitch" || scr === "zigzag" ? "#2a1050" : kind === "goldie" ? "#3a2c14" : "#16305a";
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(0, 0, W, H, 40);
    g.fill();
    const ink = kind === "pebble" ? "#7ff8ff" : kind === "lumi" ? "#bfe8ff" : kind === "goldie" ? "#ffd86a" : "#8affc8";
    g.fillStyle = ink;
    g.strokeStyle = ink;
    g.lineCap = "round";
    g.lineJoin = "round";
    const eye = (x: number, y: number, w: number, h: number) => {
      g.beginPath();
      g.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) / 2);
      g.fill();
    };
    const eyes = (h = 70, dx = 0) => {
      eye(W * 0.32 + dx, H * 0.42, 44, h);
      if (!(kind === "pebble" && flick)) eye(W * 0.68 + dx, H * 0.42, 44, h);
    };
    if (scr === "eyes" || scr === "talk") {
      eyes(ph === 7 ? 8 : 70); // blink on phase 7
      if (scr === "talk") {
        const open = [10, 34, 18, 40, 12, 30, 22, 8][ph];
        eye(W / 2, H * 0.76, 90, open);
      }
    } else if (scr === "happy") {
      g.lineWidth = 18;
      for (const x of [0.32, 0.68]) {
        g.beginPath();
        g.arc(W * x, H * 0.48, 28, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
      }
      g.beginPath();
      g.arc(W / 2, H * 0.6, 50, Math.PI * 0.15, Math.PI * 0.85);
      g.stroke();
    } else if (scr === "sad") {
      eyes(40);
      g.lineWidth = 14;
      g.beginPath();
      g.arc(W / 2, H * 0.92, 46, Math.PI * 1.2, Math.PI * 1.8);
      g.stroke();
    } else if (scr === "shock") {
      g.lineWidth = 14;
      for (const x of [0.3, 0.7]) {
        g.beginPath();
        g.arc(W * x, H * 0.4, 34, 0, Math.PI * 2);
        g.stroke();
      }
      eye(W / 2, H * 0.78, 46, 46);
    } else if (scr === "typing") {
      for (let i = 0; i < 3; i++) {
        const up = Math.max(0, Math.sin(((ph - i * 1.4) / 8) * Math.PI * 2)) * 22;
        g.beginPath();
        g.arc(W * (0.3 + i * 0.2), H * 0.52 - up, 26, 0, Math.PI * 2);
        g.fill();
      }
    } else if (scr === "spin") {
      g.lineWidth = 22;
      for (let i = 0; i < 8; i++) {
        g.globalAlpha = ((i + ph) % 8) / 8 + 0.12;
        const a = (i / 8) * Math.PI * 2;
        g.beginPath();
        g.moveTo(W / 2 + Math.cos(a) * 46, H / 2 + Math.sin(a) * 46);
        g.lineTo(W / 2 + Math.cos(a) * 86, H / 2 + Math.sin(a) * 86);
        g.stroke();
      }
      g.globalAlpha = 1;
    } else if (scr === "glitch" || scr === "zigzag") {
      // broken scanlines in hot colours + zigzag eyes
      for (let i = 0; i < 14; i++) {
        g.fillStyle = ["#ff3df0", "#3dfcff", "#fff23d", "#7a3dff"][(i + ph) % 4];
        g.globalAlpha = 0.55;
        g.fillRect(hash(i * 7 + ph) * W * 0.5, hash(i * 3.1 + ph * 2) * H, W * (0.2 + 0.5 * hash(i + ph * 5)), 10);
      }
      g.globalAlpha = 1;
      g.strokeStyle = "#ffffff";
      g.lineWidth = 16;
      for (const x of [0.3, 0.7]) {
        g.beginPath();
        g.moveTo(W * x - 36, H * 0.32);
        g.lineTo(W * x - 12, H * 0.5);
        g.lineTo(W * x + 12, H * 0.32);
        g.lineTo(W * x + 36, H * 0.5);
        g.stroke();
      }
      g.beginPath();
      for (let i = 0; i <= 6; i++) g.lineTo(W * (0.25 + i * 0.083), H * (0.74 + (i % 2 ? -0.06 : 0.06)));
      g.stroke();
    } else if (scr === "L") {
      g.fillStyle = "#ff3d5a";
      g.font = `800 ${H * 0.85}px Poppins`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("L", W / 2, H * 0.56);
    } else if (scr === "busy" || scr === "sorry" || scr === "check") {
      g.font = `800 ${scr === "check" ? H * 0.7 : H * 0.3}px Poppins`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = scr === "busy" ? "#ff6a4a" : scr === "check" ? "#5aff8a" : ink;
      g.fillText(scr === "busy" ? "BUSY" : scr === "sorry" ? "SORRY" : "✓", W / 2, H * 0.54);
    } else {
      // icon states: an emoji drawn big (system emoji font in headless Chrome), with a soft glow behind
      g.fillStyle = "rgba(255,255,255,0.12)";
      g.beginPath();
      g.arc(W / 2, H / 2, H * 0.44, 0, Math.PI * 2);
      g.fill();
      g.font = `${H * 0.66}px "Segoe UI Emoji","Noto Color Emoji","Apple Color Emoji",sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(ICON[scr] ?? "?", W / 2, H * 0.55);
    }
  });

export const AIBot: React.FC<BotProps> = ({ kind, color = "#8affc8", screen, t, seed = 0, talk = false, glasses = 0, yaw = 0, hop = 0, glow = 1, s = 1, squash = 0 }) => {
  const body = kind === "pebble" ? "#9aa0ab" : kind === "lumi" ? "#f4f6fb" : kind === "goldie" ? "#f0b828" : color;
  const trim = kind === "pebble" ? "#5f6672" : kind === "lumi" ? "#7fd8ff" : kind === "goldie" ? "#b07a10" : "#2a2f3a";
  const rough = kind === "goldie" ? 0.32 : kind === "lumi" ? 0.25 : 0.45;
  const ph = Math.floor(((t * (screen === "talk" ? 12 : 8) + seed * 3) % 8 + 8) % 8);
  const flick = kind === "pebble" && hash(Math.floor(t * 9) + seed) < 0.22;
  const scr: Screen = screen === "eyes" && talk ? "talk" : screen;
  const glitchy = scr === "glitch" || scr === "zigzag";
  // idle: a bob and a wobble that never stops; talking adds a fast bounce; glitch adds a jitter
  const bob = 0.012 * Math.sin(t * 3.1 + seed) + (talk ? 0.012 * Math.abs(Math.sin(t * 13 + seed)) : 0) + hop;
  const wob = 0.08 * Math.sin(t * 1.7 + seed * 2) + (glitchy ? 0.12 * Math.sin(t * 47 + seed) : 0);
  const jx = glitchy ? 0.008 * Math.sin(t * 61 + seed) : 0;
  // screen brightness: capped so a close-up never blooms the frame to white
  const k = Math.min(1.55, glow * (glitchy ? 1.3 : 1.2)) * (kind === "pebble" && flick ? 0.8 : 1);
  return (
    <group scale={s} rotation={[0, yaw, 0]}>
      <group position={[jx, 0.075 * (1 - squash) + bob, 0]} rotation={[0, 0, wob]} scale={[1 + squash * 0.8, 1 - squash, 1 + squash * 0.8]}>
        {/* feet */}
        {[-0.045, 0.045].map((x) => <mesh key={x} geometry={rbox(0.04, 0.03, 0.06, 0.01)} material={plastic(trim, { rough: 0.5 })} position={[x, -0.075, 0.01]} castShadow />)}
        {/* body + head in one rounded block */}
        <mesh geometry={rbox(0.19, 0.15, 0.13, 0.035)} material={plastic(body, { rough, emissive: kind === "goldie" ? "#ffb020" : undefined, ei: kind === "goldie" ? 0.35 : undefined })} castShadow receiveShadow />
        {/* screen bezel + face */}
        <mesh geometry={rbox(0.17, 0.125, 0.01, 0.02)} material={plastic("#141820", { rough: 0.3 })} position={[0, 0.004, 0.065]} />
        <mesh geometry={geoOf("botScreen", () => new THREE.PlaneGeometry(SW, SH))} material={screenMat(screenTex(scr, ph, kind, flick), k)} position={[0, 0.004, 0.0715]} />
        {/* side arms */}
        {[-1, 1].map((sx) => (
          <mesh key={sx} geometry={rbox(0.025, 0.07, 0.04, 0.01)} material={plastic(trim, { rough: 0.5 })} position={[sx * 0.11, -0.01, 0]} rotation={[0, 0, sx * (0.25 + (talk ? 0.25 * Math.abs(Math.sin(t * 9 + sx)) : 0.08 * Math.sin(t * 2 + sx)))]} castShadow />
        ))}
        {/* antenna (pebble's is bent) + glowing tip */}
        <group position={[kind === "pebble" ? 0.04 : 0, 0.075, 0]} rotation={[0, 0, kind === "pebble" ? -0.7 + 0.1 * Math.sin(t * 6) : 0.06 * Math.sin(t * 4 + seed)]}>
          <mesh geometry={rbox(0.012, 0.05, 0.012, 0.004)} material={plastic(trim)} position={[0, 0.025, 0]} />
          <mesh geometry={geoOf("botTip", () => new THREE.SphereGeometry(0.016, 14, 10))} material={plastic(glitchy ? "#ff3df0" : "#ff4a5a", { emissive: glitchy ? "#ff3df0" : "#ff4a5a", ei: 1.6 + Math.sin(t * 8) })} position={[0, 0.055, 0]} />
        </group>
        {kind === "pebble" ? <mesh geometry={rbox(0.05, 0.03, 0.01, 0.008)} material={plastic("#6a707c", { rough: 0.7 })} position={[-0.07, -0.055, 0.066]} rotation={[0, 0, 0.3]} /> : null}
        {kind === "lumi" ? (
          <mesh geometry={geoOf("halo", () => new THREE.TorusGeometry(0.07, 0.009, 10, 40))} material={plastic("#9ff0ff", { emissive: "#7fe8ff", ei: 2.2 })} position={[0, 0.13 + 0.01 * Math.sin(t * 2.4), 0]} rotation={[Math.PI / 2, 0, 0]} />
        ) : null}
        {kind === "goldie" && glasses < 2 ? (
          // sunglasses: lift slowly (0 -> 1, a dip first), then flick off to the side, spinning (1 -> 2)
          <group position={[0.35 * Math.max(0, glasses - 1) ** 1.5, 0.025 + Math.min(glasses, 1) * 0.07 + 0.1 * Math.sin(Math.PI * Math.max(0, glasses - 1)), 0.078 + Math.min(glasses, 1) * 0.03]} rotation={[-Math.min(glasses, 1) * 0.35, 6 * Math.max(0, glasses - 1), Math.min(glasses, 1) * 0.15 + 4 * Math.max(0, glasses - 1)]}>
            {[-0.038, 0.038].map((x) => <mesh key={x} geometry={rbox(0.065, 0.04, 0.008, 0.012)} material={plastic("#0c0c10", { rough: 0.1 })} position={[x, 0, 0]} />)}
            <mesh geometry={rbox(0.03, 0.01, 0.006, 0.003)} material={plastic("#0c0c10")} position={[0, 0.01, 0]} />
          </group>
        ) : null}
      </group>
    </group>
  );
};
