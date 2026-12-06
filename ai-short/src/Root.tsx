import React from "react";
import { Composition } from "remotion";
import { BLOCKY_FRAMES, BlockyTest } from "./blocky/BlockyTest";
import { SUB } from "./engine/core/frame";
import { LOOKDEV_FRAMES, LookDev } from "./library/LookDev";
import { AI_FRAMES, AIShort, SUBN } from "./ai/AIShort";

// BlockyTest: the 10 s example Short at 30 fps (sharp, for stills and look-dev).
// BlockyTestSub: the same at SUB x fps for motion blur; render.sh averages every SUB sub-frames with ffmpeg tmix.
// AIShort: "My AI Can't Lie" at 60 fps; AIShortSub at SUBN x 60 fps (render with FPS=60 SUB=2 bash render.sh ...).
export const Root: React.FC = () => (
  <>
    <Composition id="BlockyTest" component={BlockyTest} durationInFrames={BLOCKY_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ sub: false }} />
    {/* PlusLookDev: the 10 new characters and the 3 new places (blocky-shorts-plus), one still per frame */}
    <Composition id="PlusLookDev" component={LookDev} durationInFrames={LOOKDEV_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BlockyTestSub" component={BlockyTest} durationInFrames={BLOCKY_FRAMES * SUB} fps={30 * SUB} width={1080} height={1920} defaultProps={{ sub: true }} />
    <Composition id="AIShort" component={AIShort} durationInFrames={AI_FRAMES} fps={60} width={1080} height={1920} defaultProps={{ sub: false }} />
    <Composition id="AIShortSub" component={AIShort} durationInFrames={AI_FRAMES * SUBN} fps={60 * SUBN} width={1080} height={1920} defaultProps={{ sub: true }} />
  </>
);
