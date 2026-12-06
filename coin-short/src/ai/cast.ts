// The cast of "My AI Can't Lie": one main colour + one silhouette each, all in the blocky family. Each has an AI bot.
import type { Look } from "../blocky/Blocky";
import type { BotKind } from "./AIBot";

const human = (o: Partial<Look> & Pick<Look, "skin" | "shirt" | "hair" | "accent">): Look => ({
  pants: "#2f3f7a", shoes: "#f4f4f2", sole: "#2a2a3a", hairStyle: "shaggy", print: "star", cheeks: "none", eyeScale: 1.12, ...o,
});

export type Who = "kai" | "nia" | "dex" | "dad" | "mom" | "bun" | "principal" | "lunch" | `kid${number}`;
export type Member = { look: Look; s: number; bot: BotKind; botColor?: string; seed: number };

import type { Outfit } from "../blocky/clothes";
const O = (top: Outfit["top"], c1: string, c2: string, bottom: Outfit["bottom"], pc: string, c3?: string, pc2?: string): Outfit => ({ top, c1, c2, c3, bottom, pc, pc2 });
const JEANS = "#3f5f9a", DARKJ = "#26324f", LIGHTJ = "#7a9cc8", BLACKJ = "#2a2a30";

export const CASTM: Record<string, Member> = {
  // Kai: red zip hoodie, dark jeans, white sneakers, messy brown hair, freckles
  kai: { look: human({ skin: "#f1c393", shirt: "#d8302a", hair: "#4a2c18", accent: "#ffd23a", print: "none", cheeks: "freckles", sole: "#d8302a", eyeScale: 1.22, outfit: O("hoodie", "#d8302a", "#f4f4f2", "jeans", DARKJ) }), s: 0.9, bot: "pebble", seed: 1 },
  // Nia: teal track jacket, light jeans, two puff buns
  nia: { look: human({ skin: "#9a5a34", shirt: "#12a99a", hair: "#1a1010", hairStyle: "puffs", accent: "#ffd23a", print: "none", cheeks: "blush", shoes: "#ffffff", sole: "#12a99a", eyeScale: 1.22, outfit: O("track", "#12a99a", "#0b6e66", "jeans", LIGHTJ) }), s: 0.9, bot: "lumi", seed: 2 },
  // Dex: black varsity jacket with tan sleeves, grey cargo pants, slick swoop
  dex: { look: human({ skin: "#d9a07a", shirt: "#26262e", hair: "#2a2026", hairStyle: "swoop", accent: "#f0b828", print: "none", shoes: "#1a1a20", sole: "#f0b828", eyeScale: 1.05, outfit: O("varsity", "#26262e", "#d8b27a", "cargo", "#6a6a72", "#f0b828") }), s: 1.05, bot: "goldie", seed: 3 },
  dad: { look: human({ skin: "#e0a878", shirt: "#b8382a", hair: "#3a2412", hairStyle: "buzz", accent: "#ffffff", print: "none", shoes: "#6a4a2a", sole: "#2a1a10", outfit: O("flannel", "#b8382a", "#2a2a3a", "chinos", "#c8b08a", "#f0d070"), acc: { apron: "#f4f0e8" } }), s: 1.15, bot: "basic", botColor: "#3f6ad8", seed: 4 },
  mom: { look: human({ skin: "#f0c8a8", shirt: "#b48cf0", hair: "#6a3a1a", hairStyle: "long", accent: "#ffffff", print: "none", cheeks: "blush", outfit: O("cardigan", "#a88ae0", "#f6f2ea", "jeans", JEANS) }), s: 1.1, bot: "basic", botColor: "#ff8ac8", seed: 5 },
  // Ms. Bun: green cardigan over a cream blouse, brown skirt, her bun, glasses
  bun: { look: human({ skin: "#c98a5a", shirt: "#3f8a4a", hair: "#2b1912", hairStyle: "bun", accent: "#3f8a4a", print: "none", shoes: "#5a3a22", sole: "#2a1a10", outfit: O("cardigan", "#3f8a4a", "#f2e8d0", "skirt", "#7a5236", undefined, "#c98a5a"), acc: { glasses: "#2a2a30" } }), s: 1.12, bot: "basic", botColor: "#9fe86a", seed: 6 },
  // Principal Gruff: navy suit, red tie, grey side-swept hair
  principal: { look: human({ skin: "#e8b890", shirt: "#1f2f5a", hair: "#c8c8d0", hairStyle: "swoop", accent: "#e8302a", print: "none", shoes: "#1a1a22", sole: "#0a0a10", outfit: O("blazer", "#1f2f5a", "#f6f6f2", "chinos", "#1f2f5a", "#c8282a"), acc: { glasses: "#c8c8d0" } }), s: 1.18, bot: "basic", botColor: "#8a6ae8", seed: 7 },
  // Lunch Lady Pat: orange tee, apron, chef hat
  lunch: { look: human({ skin: "#a7663c", shirt: "#ff9a3a", hair: "#2b1912", hairStyle: "bob", accent: "#ffffff", print: "none", outfit: O("tee", "#ff9a3a", "#ffffff", "chinos", "#5a4a3a"), acc: { apron: "#ffffff", sig: ["chefhat", "#ffffff", "#ff9a3a"] } }), s: 1.12, bot: "basic", botColor: "#ffb35a", seed: 8 },
};

// background kids: every kid gets their own outfit and their own hairstyle + colour (no two alike)
const SK = ["#f1c393", "#8a5a3a", "#d9a07a", "#f4d0a8", "#a7663c", "#e0a878", "#c98a5a", "#5a3a22"];
const HR = ["#1a1010", "#5a3a22", "#e8c060", "#a8401a", "#2b1912", "#f0dca0", "#3a2a20"];
const HS = ["curly", "ponytail", "spiky", "bob", "fade", "long", "braids", "bun", "buzz", "swoop", "shaggy", "puffs"] as const;
const BOTC = ["#7fe3b8", "#ff9ac8", "#ffd86a", "#8ab8ff", "#c8a0ff", "#ffb070", "#9ff0ff", "#b8f04a"];
const SHOES: [string, string][] = [["#f4f4f2", "#2a2a3a"], ["#1a1a20", "#f4f4f2"], ["#f4f4f2", "#e8302a"], ["#2f63c9", "#f4f4f2"], ["#8a6a4a", "#3a2a1a"], ["#f4f4f2", "#12a99a"], ["#e8302a", "#f4f4f2"], ["#3a3a48", "#f0b828"]];
const KID_OUT: Outfit[] = [
  O("stripes", "#f4f4f2", "#2f4a8a", "jeans", JEANS),
  O("polo", "#2f9bff", "#ffffff", "chinos", "#c8b08a"),
  O("overalls", "#4a6aa8", "#ffd23a", "jeans", "#4a6aa8"),
  O("sweater", "#c8382a", "#f4f0e6", "chinos", "#3a3a48", "#2f4a8a"),
  O("denim", "#5a7ab0", "#f4f4f2", "joggers", "#2a2a30", undefined, "#f4f4f2"),
  O("flannel", "#2f6a3a", "#1a2a1a", "jeans", LIGHTJ, "#e8d070"),
  O("hoodie", "#7a5ac8", "#f4f4f2", "joggers", "#3a3a48"),
  O("tee", "#ffd23a", "#f4f4f2", "shorts", "#4a6aa8", undefined, "denim"),
  O("track", "#e8302a", "#1a1a20", "joggers", "#1a1a20", undefined, "#e8302a"),
  O("varsity", "#1f3a8a", "#f4f4f2", "jeans", BLACKJ, "#f4f4f2"),
  O("buttonup", "#bcd8f4", "#bcd8f4", "chinos", "#2a3a5a"),
  O("cardigan", "#e89ab0", "#f4f4f2", "skirt", "#3a3a58", undefined, "#f4f4f2"),
  O("stripes", "#e8302a", "#f4f4f2", "shorts", "#c8b08a"),
  O("polo", "#2fb79a", "#f4f4f2", "jeans", DARKJ),
  O("hoodie", "#8a8a92", "#f4f4f2", "jeans", JEANS),
  O("sweater", "#2f4a8a", "#f0b828", "jeans", LIGHTJ, "#f4f4f2"),
  O("flannel", "#2a3a8a", "#c8382a", "cargo", "#6a7a4a", "#f4f4f2"),
  O("tee", "#2fd0bd", "#1a1a20", "cargo", "#c8b08a"),
  O("track", "#5a3fc8", "#f4f4f2", "jeans", JEANS),
  O("denim", "#3a5a8a", "#e8302a", "chinos", "#2a2a30"),
  O("tee", "#ff8a1f", "#f4f4f2", "jeans", BLACKJ),
  O("varsity", "#2f7a3a", "#f4f0e6", "chinos", "#c8b08a", "#f4f4f2"),
  O("buttonup", "#f4f4f2", "#f4f4f2", "jeans", DARKJ, "#2f4a8a"),
  O("overalls", "#c8a070", "#e89ab0", "chinos", "#c8a070"),
];
for (let i = 1; i <= 24; i++) {
  const o = KID_OUT[i - 1];
  const [shoes, sole] = SHOES[(i * 3) % SHOES.length];
  CASTM[`kid${i}`] = {
    look: human({
      skin: SK[i % SK.length], shirt: o.c1, hair: HR[(i * 3) % HR.length], accent: BOTC[(i * 5) % BOTC.length],
      hairStyle: HS[(i - 1) % HS.length], print: "none", cheeks: i % 4 === 0 ? "blush" : i % 5 === 0 ? "freckles" : "none",
      shoes, sole, outfit: o,
    }),
    s: 0.86 + 0.06 * ((i * 37) % 5) / 4, bot: "basic", botColor: BOTC[i % BOTC.length], seed: 10 + i,
  };
}
export const member = (w: string) => {
  const m = CASTM[w];
  if (!m) throw new Error(`no cast member ${w}`);
  return m;
};
