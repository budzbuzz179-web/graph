// "Happy Steps" (30 s, 22 hard cuts on the words). ShortSub renders SUB sub-frames per output frame for motion blur
// (render.sh averages them); the shot is chosen by the OUTPUT frame, time by the sub-frame. Captions key to the output
// frame so the text stays sharp. The voice plays in the 30 fps composition (render.sh muxes it for the final version).
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { Blocky } from "../blocky/Blocky";
import { World } from "../blocky/World";
import type { Chunk } from "../engine/core/captions";
import { SUB, subFrame, useFonts } from "../engine/core/frame";
import type { MoodPreset } from "../engine/core/moods";
import { View } from "../engine/core/View";
import type { Cam } from "../engine/core/View";
import { camOf } from "../blocky/plan";
import { moodFor } from "../library/mood";
import { PopCaptions } from "../library/PopCaptions";
import { CAPTIONS, DURATION } from "../plan.gen";
import { SHOTS, shotIndexAt } from "./lenses";
import { actorsAt, blinkOf } from "./motion";
import { Cart, Contacts, FlyingScoop, Patches, Sparkles, StoryFlowers, Sunflower } from "./Scene";

export const SHORT_FRAMES = DURATION;
const END = DURATION / 30;
const CHUNKS: Chunk[] = CAPTIONS.map((c, i) => ({ words: c.text.split(" "), a: c.frame / 30, b: i + 1 < CAPTIONS.length ? CAPTIONS[i + 1].frame / 30 : END - 0.5 }));

/** the sunny day of the template + rim; the payoff shot gets a warm golden key and rim */
const gold = new Map<string, MoodPreset>();
const moodOfShot = (id: string, kind: string, cam: Cam): MoodPreset => {
  const m = moodFor("earth", id, cam);
  if (kind !== "gold") return m;
  const hit = gold.get(id);
  if (hit) return hit;
  const g: MoodPreset = {
    ...m,
    lights: { ...m.lights, key: { ...m.lights.key, color: "#ffcf8a", intensity: m.lights.key.intensity * 1.05 }, rim: { ...m.lights.rim, color: "#ffc070", intensity: 4.2 } },
    post: { ...m.post, grade: { ...m.post.grade, highlightTint: "#ffe2b0", saturation: 1.18 }, vignette: { ...m.post.vignette, amount: 0.22, color: "#2a1408" } },
  };
  gold.set(id, g);
  return g;
};

export const Short: React.FC<{ sub?: boolean }> = ({ sub = false }) => {
  const ready = useFonts();
  const g = useCurrentFrame();
  const n0 = sub ? Math.floor(g / SUB) : g;
  const shot = SHOTS[shotIndexAt(n0)];
  // 126 deg shutter; 72 deg on close-ups (faces stay crisp) and on the trip
  const shutter = shot.kind === "cu" || shot.id === "S14" ? 0.2 : 0.35;
  const { n, fp } = sub ? subFrame(g, SUB, shutter) : { n: g, fp: g };
  const t = fp / 30;
  const cam = camOf(shot, t);
  const mood = moodOfShot(shot.id, (shot as { mood?: string }).mood === "gold" || shot.id === "S22" ? "gold" : "day", camOf(shot, shot.a));
  const actors = actorsAt(t);
  if (!ready) return null;
  return (
    <AbsoluteFill style={{ background: "#6aa6f2" }}>
      <View mood={mood} cam={cam} t={t} blur={0}>
        <World />
        <Cart />
        <Patches t={t} />
        <Contacts t={t} actors={actors} />
        <StoryFlowers t={t} />
        <Sunflower t={t} />
        {actors.map((a) => (
          <Blocky key={a.key} pose={a.pose} look={a.look} emotion={a.emotion} blink={blinkOf(a, t)} scale={a.s} cone={a.cone} />
        ))}
        <FlyingScoop t={t} />
        <Sparkles t={t} />
      </View>
      <PopCaptions chunks={CHUNKS} t={n / 30} until={END - 0.5} />
      {sub ? null : <Audio src={staticFile("voice.wav")} />}
    </AbsoluteFill>
  );
};
