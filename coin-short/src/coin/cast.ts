// The cast of "The Coin on Stonepeak": unique real outfits + hair per person, original box heads (visual-style memory).
import type { Look } from "../blocky/Blocky";
import type { Outfit } from "../blocky/clothes";

const human = (o: Partial<Look> & Pick<Look, "skin" | "shirt" | "hair" | "accent">): Look => ({
  pants: "#2f3f7a", shoes: "#f4f4f2", sole: "#2a2a3a", hairStyle: "shaggy", print: "none", cheeks: "none", eyeScale: 1.12, ...o,
});
const O = (top: Outfit["top"], c1: string, c2: string, bottom: Outfit["bottom"], pc: string, c3?: string, pc2?: string): Outfit => ({ top, c1, c2, c3, bottom, pc, pc2 });
const JEANS = "#3f5f9a", DARKJ = "#26324f", LIGHTJ = "#7a9cc8", BLACKJ = "#2a2a30";

export type Member = { look: Look; s: number; seed: number };
export const CASTM: Record<string, Member> = {
  // Milo: orange zip hoodie, dark jeans, messy brown hair, freckles
  milo: { look: human({ skin: "#f1c393", shirt: "#f07a1a", hair: "#4a2c18", accent: "#ffd23a", cheeks: "freckles", sole: "#f07a1a", eyeScale: 1.24, outfit: O("hoodie", "#f07a1a", "#f4f4f2", "jeans", DARKJ) }), s: 0.96, seed: 1 },
  // Brick: red varsity jacket with white sleeves, grey cargo pants, fade haircut; a head taller
  brick: { look: human({ skin: "#c98a5a", shirt: "#c8282a", hair: "#1e140e", hairStyle: "fade", accent: "#f4f4f2", shoes: "#1a1a20", sole: "#c8282a", eyeScale: 1.06, outfit: O("varsity", "#c8282a", "#f4f4f2", "cargo", "#6a6a72", "#f4f4f2") }), s: 0.96, seed: 2 },
  dad: { look: human({ skin: "#e0a878", shirt: "#2f7ac8", hair: "#3a2412", hairStyle: "buzz", accent: "#ffffff", shoes: "#6a4a2a", sole: "#2a1a10", outfit: O("polo", "#2f7ac8", "#ffffff", "chinos", "#c8b08a") }), s: 1.15, seed: 4 },
  mom: { look: human({ skin: "#f0c8a8", shirt: "#a88ae0", hair: "#6a3a1a", hairStyle: "long", accent: "#ffffff", cheeks: "blush", outfit: O("cardigan", "#a88ae0", "#f6f2ea", "jeans", JEANS) }), s: 1.1, seed: 5 },
  // the Mayor: purple blazer, grey swoop, glasses, top hat
  mayor: { look: human({ skin: "#e8b890", shirt: "#5a2a7a", hair: "#c8c8d0", hairStyle: "swoop", accent: "#ffd23a", shoes: "#1a1a22", sole: "#0a0a10", outfit: O("blazer", "#5a2a7a", "#f6f6f2", "chinos", "#2a2a3a", "#ffd23a"), acc: { glasses: "#2a2a30", hat: ["#1a1a22", "#ffd23a"] } }), s: 1.18, seed: 7 },
  // the ice cream guy: white button-up, pink apron, white cap
  driver: { look: human({ skin: "#a7663c", shirt: "#f4f4f2", hair: "#2b1912", hairStyle: "curly", accent: "#ff8ac8", outfit: O("buttonup", "#f4f4f2", "#f4f4f2", "chinos", "#3a4a6a", "#ff8ac8"), acc: { apron: "#ff8ac8", hat: ["#ffffff", "#ff8ac8"] } }), s: 1.14, seed: 8 },
  // the chairlift guy: green flannel, overalls feel via cargo, hard hat
  operator: { look: human({ skin: "#d9a07a", shirt: "#2f6a3a", hair: "#a8401a", hairStyle: "spiky", accent: "#ffd23a", shoes: "#5a3a22", sole: "#2a1a10", outfit: O("flannel", "#2f6a3a", "#1a2a1a", "cargo", "#6a7a4a", "#e8d070"), acc: { sig: ["hardhat", "#ffd23a", "#e8302a"] } }), s: 1.12, seed: 9 },
};

// the town: every extra gets their own outfit and their own hairstyle + colour
const SK = ["#f1c393", "#8a5a3a", "#d9a07a", "#f4d0a8", "#a7663c", "#e0a878", "#c98a5a", "#5a3a22"];
const HR = ["#1a1010", "#5a3a22", "#e8c060", "#a8401a", "#2b1912", "#f0dca0", "#3a2a20"];
const HS = ["curly", "ponytail", "spiky", "bob", "swoop", "long", "braids", "bun", "buzz", "puffs", "shaggy", "fade"] as const;
const SHOES: [string, string][] = [["#f4f4f2", "#2a2a3a"], ["#1a1a20", "#f4f4f2"], ["#f4f4f2", "#e8302a"], ["#2f63c9", "#f4f4f2"], ["#8a6a4a", "#3a2a1a"], ["#f4f4f2", "#12a99a"], ["#e8302a", "#f4f4f2"], ["#3a3a48", "#f0b828"]];
const OUT: Outfit[] = [
  O("stripes", "#f4f4f2", "#2f4a8a", "jeans", JEANS), O("polo", "#2f9bff", "#ffffff", "chinos", "#c8b08a"),
  O("overalls", "#4a6aa8", "#ffd23a", "jeans", "#4a6aa8"), O("sweater", "#c8382a", "#f4f0e6", "chinos", "#3a3a48", "#2f4a8a"),
  O("denim", "#5a7ab0", "#f4f4f2", "joggers", "#2a2a30", undefined, "#f4f4f2"), O("track", "#12a99a", "#0b6e66", "jeans", LIGHTJ),
  O("hoodie", "#7a5ac8", "#f4f4f2", "joggers", "#3a3a48"), O("tee", "#ffd23a", "#f4f4f2", "shorts", "#4a6aa8", undefined, "denim"),
  O("track", "#e8302a", "#1a1a20", "joggers", "#1a1a20", undefined, "#e8302a"), O("varsity", "#1f3a8a", "#f4f4f2", "jeans", BLACKJ, "#f4f4f2"),
  O("buttonup", "#bcd8f4", "#bcd8f4", "chinos", "#2a3a5a"), O("cardigan", "#e89ab0", "#f4f4f2", "skirt", "#3a3a58", undefined, "#f4f4f2"),
  O("stripes", "#e8302a", "#f4f4f2", "shorts", "#c8b08a"), O("polo", "#2fb79a", "#f4f4f2", "jeans", DARKJ),
  O("hoodie", "#8a8a92", "#f4f4f2", "jeans", JEANS), O("sweater", "#2f4a8a", "#f0b828", "jeans", LIGHTJ, "#f4f4f2"),
  O("flannel", "#2a3a8a", "#c8382a", "cargo", "#6a7a4a", "#f4f4f2"), O("tee", "#2fd0bd", "#1a1a20", "cargo", "#c8b08a"),
  O("blazer", "#3a3a48", "#f4f4f2", "chinos", "#3a3a48", "#2f9bff"), O("denim", "#3a5a8a", "#e8302a", "chinos", "#2a2a30"),
];
for (let i = 1; i <= OUT.length; i++) {
  const o = OUT[i - 1];
  const [shoes, sole] = SHOES[(i * 3) % SHOES.length];
  const adult = i % 3 === 0;
  CASTM[`x${i}`] = {
    look: human({ skin: SK[i % SK.length], shirt: o.c1, hair: HR[(i * 3) % HR.length], accent: "#ffd23a", hairStyle: HS[(i - 1) % HS.length], cheeks: i % 4 === 0 ? "blush" : i % 5 === 0 ? "freckles" : "none", shoes, sole, outfit: o }),
    s: adult ? 1.1 + 0.05 * (i % 2) : 0.86 + 0.06 * ((i * 37) % 5) / 4, seed: 10 + i,
  };
}
export const EXTRAS = OUT.map((_, i) => `x${i + 1}`);
export const member = (w: string) => {
  const m = CASTM[w];
  if (!m) throw new Error(`no cast member ${w}`);
  return m;
};
