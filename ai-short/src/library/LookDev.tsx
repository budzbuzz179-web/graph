// Look-dev composition for the plus library (5 frames, render with tools/stills.sh): 0-1 the 10 new characters in
// two groups of 5 on the suburb lawn, 2 the boardwalk, 3 the schoolyard, 4 the snow village (with a few of the cast).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { View } from "../engine/core/View";
import { aim } from "../engine/core/rig";
import { Blocky } from "../blocky/Blocky";
import { moodForShot } from "../blocky/mood";
import { World } from "../blocky/World";
import type { V3 } from "../blocky/motion";
import { base } from "./characters";
import { CAST } from "./cast";
import { Palette } from "../blocky/signature";
import { Boardwalk, Schoolyard, SnowVillage } from "./places";
import { idle } from "./acting";

export const LOOKDEV_FRAMES = 5;
const SPOTS: [number, number][] = [[-0.62, -0.7], [0.62, -0.7], [-1.05, 0.45], [0, 0.75], [1.05, 0.45]];
const Cast: React.FC<{ names: string[]; spots?: [number, number][]; t: number }> = ({ names, spots = SPOTS, t }) => (
  <>
    {names.map((n, i) => {
      const m = CAST.find((c) => c.name === n)!;
      const [x, z] = spots[i];
      const p = idle(base(x, z, -0.12 * x, 1, { armR: n === "Ivy" ? 0.7 : 0.06 }), t, i + 1);
      return <Blocky key={n} pose={p} look={m.look} emotion={i % 3 === 0 ? "joy" : "happy"} held={n === "Ivy" ? { side: "R", node: <Palette color="#f4e2c4" /> } : undefined} />;
    })}
  </>
);
const cam = (from: V3, at: V3, fov = 46) => aim(from, at, fov, 0.48);

export const LookDev: React.FC = () => {
  const f = useCurrentFrame();
  const t = 1 + f * 0.37;
  const names = CAST.map((c) => c.name);
  const shots: { c: ReturnType<typeof cam>; scene: React.ReactNode }[] = [
    { c: cam([0, 1.55, 7.6], [0, 0.95, 0]), scene: <><World /><Cast names={names.slice(0, 5)} t={t} /></> },
    { c: cam([0, 1.55, 7.6], [0, 0.95, 0]), scene: <><World /><Cast names={names.slice(5)} t={t} /></> },
    { c: cam([2.2, 1.6, 7.5], [0, 1.0, -1.0], 52), scene: <><Boardwalk /><Cast names={["Gus", "Suki", "Pip"]} spots={[[-1.0, 0.0], [1.0, 0.0], [0, 0.9]]} t={t} /></> },
    { c: cam([-2.0, 1.8, 8.5], [0, 1.2, -1.5], 54), scene: <><Schoolyard t={t} /><Cast names={["Ivy", "Rex", "Nova"]} spots={[[-1.0, 0.2], [1.0, 0.2], [0, 1.1]]} t={t} /></> },
    { c: cam([1.5, 1.7, 8.0], [0, 1.1, -1.5], 52), scene: <><SnowVillage /><Cast names={["Mabel", "Otis", "Zib", "Bruno"]} spots={[[-1.05, 0.0], [-0.38, 0.8], [0.38, 0.8], [1.05, 0.0]]} t={t} /></> },
  ];
  const s = shots[Math.min(f, shots.length - 1)];
  return (
    <AbsoluteFill style={{ background: "#6aa6f2" }}>
      <View mood={moodForShot(`lookdev${f}`, s.c)} cam={s.c} t={t} blur={0}>
        {s.scene}
      </View>
    </AbsoluteFill>
  );
};
