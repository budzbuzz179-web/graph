// The cast of "Happy Steps", all inside the one blocky family (style.md section 1, section 8): one silhouette each
// (an accessory set), one saturated colour each, belts and cuffs on everyone.
//   HERO  - "the town gardener": TEAL shirt, a green bucket hat with a big pink flower on the band (the item people remember)
//   JUNO  - the neighbour who never grew a flower: VIOLET hoodie-shirt, round puffs, round coral glasses, an empty cone
//   SELLER- the ice-cream seller: CHERRY-RED shirt, white chef-style hat, mint apron, 1.15x tall
//   EXTRAS- two neighbours on the far sidewalk (mustard, sky blue), plain, small on screen
import type { Look } from "../blocky/Blocky";

export const HERO: Look = {
  skin: "#f1c393", shirt: "#12b8a6", pants: "#2b3a78", shoes: "#f4f4f2", sole: "#12b8a6", hair: "#6a3a1e", hairStyle: "shaggy",
  accent: "#ffd23a", print: "star", cheeks: "freckles", belt: "#2a2a3a", cuffs: "#ffd23a",
  acc: { hat: ["#3f9a36", "#ffd23a"], hatFlower: ["#ff4f9a", "#ffd23a"] },
};
export const JUNO: Look = {
  skin: "#a7663c", shirt: "#7d4dff", pants: "#3a2f6a", shoes: "#ffffff", sole: "#ff7a5a", hair: "#2b1912", hairStyle: "puffs",
  accent: "#ff7a5a", print: "heart", cheeks: "blush", eyeScale: 1.12, belt: "#2a2440", cuffs: "#c8b8ff",
  acc: { glasses: "#ff7a5a" },
};
export const SELLER: Look = {
  skin: "#d89a6a", shirt: "#e0283c", pants: "#2a2a3a", shoes: "#1a1a22", sole: "#ffd23a", hair: "#3a2418", hairStyle: "shaggy",
  accent: "#ffffff", print: "bow", cheeks: "none", belt: "#2a2a3a", cuffs: "#ffffff",
  acc: { hat: ["#fbfbf6", "#e0283c"], apron: "#7fe3c8" },
};
export const EXTRA1: Look = { skin: "#f0c8a0", shirt: "#e8b82a", pants: "#3a4a5a", shoes: "#ffffff", sole: "#3a4a5a", hair: "#2a2a2a", hairStyle: "shaggy", accent: "#ffffff", print: "ring", cheeks: "none", belt: "#2a2a3a" };
export const EXTRA2: Look = { skin: "#8a5a3a", shirt: "#4aa8ff", pants: "#2a2a3a", shoes: "#f4f4f2", sole: "#ff4f9a", hair: "#1a1210", hairStyle: "puffs", accent: "#ffd23a", print: "bolt", cheeks: "blush", belt: "#2a2a3a" };

export const SCALE = { hero: 1, juno: 0.96, seller: 1.15, extra: 1.05 };
export const CONE_SCOOPS = ["#ffd0e0", "#7fe3b8", "#ff6a9a"]; // vanilla-pink, mint, strawberry (the top one flies)
export const BREAKFAST_SCOOP = ["#fff2c0"];
