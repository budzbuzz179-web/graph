// The plus cast: 10 original characters in the one blocky family (style.md §1, §8). Each has ONE main colour (shirt,
// signature item, print accent agree) and ONE signature item (blocky/signature.tsx) that makes the silhouette.
// Use as `look` on <Blocky>; Ivy's palette is a held item: <Blocky held={{ side: "R", node: <Palette color="#f4e2c4" /> }} />.
import type { Look } from "../blocky/Blocky";

export type CastMember = { name: string; role: string; colour: string; item: string; look: Look };

const human = (o: Partial<Look> & Pick<Look, "skin" | "shirt" | "hair" | "accent">): Look => ({
  pants: "#2f3f7a", shoes: "#f4f4f2", sole: "#2a2a3a", hairStyle: "shaggy", print: "star", cheeks: "none", eyeScale: 1.1, ...o,
});

export const CAST: CastMember[] = [
  { name: "Pip", role: "the town's fastest mail carrier", colour: "mustard yellow", item: "mail bag stuffed with letters",
    look: human({ skin: "#f1c393", shirt: "#e8b416", hair: "#5a3a22", accent: "#2f63c9", print: "bolt", cheeks: "freckles", pants: "#2f63c9", acc: { sig: ["mailbag", "#e8b416", "#2f63c9"] } }) },
  { name: "Bruno", role: "baker who sings to his bread", colour: "tomato red", item: "tall chef hat",
    look: human({ skin: "#d9a07a", shirt: "#e8402a", hair: "#2b1912", accent: "#ffffff", print: "heart", pants: "#3a3a48", sole: "#e8402a", acc: { sig: ["chefhat", "#ffffff", "#e8402a"] } }) },
  { name: "Nova", role: "alien exchange student", colour: "teal", item: "bubble helmet",
    look: { skin: "#5fe0c8", shirt: "#12a99a", pants: "#2a3a8a", shoes: "#ffffff", sole: "#12a99a", hair: "#3fc0aa", hairStyle: "antenna1", accent: "#ffd23a", print: "ring", cheeks: "blush", eyeScale: 1.35, acc: { sig: ["bubble", "#bff8ff", "#12a99a"] } } },
  { name: "Otis", role: "grandpa bird-watcher", colour: "forest green", item: "binoculars",
    look: human({ skin: "#c98a5a", shirt: "#2e7d3a", hair: "#e8e8e8", accent: "#ffd23a", print: "ring", pants: "#5a4a32", belt: "#3a2a1a", acc: { sig: ["binoculars", "#2a2a30", "#9fe8ff"] } }) },
  { name: "Mabel", role: "knits for every neighbour", colour: "lilac", item: "long striped scarf",
    look: human({ skin: "#f0c8a8", shirt: "#b48cf0", hair: "#c8c8d8", hairStyle: "puffs", accent: "#ffffff", print: "bow", cheeks: "blush", pants: "#5a3fc8", acc: { sig: ["scarf", "#9a6ae8", "#ffffff"] } }) },
  { name: "Rex", role: "builder who fixes anything", colour: "safety orange", item: "hard hat",
    look: human({ skin: "#8a5a3a", shirt: "#ff7a12", hair: "#1a1410", accent: "#ffe14a", print: "bolt", pants: "#2f4a8a", belt: "#5a3a22", acc: { sig: ["hardhat", "#ffc81a", "#ff7a12"] } }) },
  { name: "Suki", role: "skates everywhere, never walks", colour: "hot pink", item: "roller skates",
    look: human({ skin: "#f4d0a8", shirt: "#ff3d9a", hair: "#1a1a2a", hairStyle: "puffs", accent: "#7dffcf", print: "star", cheeks: "blush", pants: "#2fb7c8", acc: { sig: ["skates", "#ff3d9a", "#7dffcf"] } }) },
  { name: "Gus", role: "ferry captain with big stories", colour: "navy", item: "captain's cap",
    look: human({ skin: "#e0a878", shirt: "#1f3a8a", hair: "#a8a8b0", accent: "#ffd23a", print: "ring", pants: "#f0f0f0", shoes: "#1a1a22", acc: { sig: ["captain", "#1a2a5a", "#ffd23a"] } }) },
  { name: "Zib", role: "alien radio fan, hears everything", colour: "lime", item: "backpack radio with a tall antenna",
    look: { skin: "#b8f04a", shirt: "#7ed321", pants: "#3a2a7a", shoes: "#ffffff", sole: "#7ed321", hair: "#9ad83a", hairStyle: "antennae", accent: "#ff4fa3", print: "bolt", cheeks: "none", eyeScale: 1.3, acc: { sig: ["radio", "#5aa818", "#ff4fa3"] } } },
  { name: "Ivy", role: "street painter, colours the town", colour: "coral", item: "paint palette",
    look: human({ skin: "#a7663c", shirt: "#ff7f6a", hair: "#2b1912", hairStyle: "puffs", accent: "#2fd0bd", print: "heart", cheeks: "freckles", pants: "#3a5ad0" }) },
];
export const castLook = (name: string) => {
  const c = CAST.find((m) => m.name === name);
  if (!c) throw new Error(`no cast member ${name}`);
  return c.look;
};
