import React from "react";
import { Composition } from "remotion";
import { COIN_FRAMES, CoinShort, SUBN } from "./coin/CoinShort";

// CoinShort: "The Coin on Stonepeak" at 60 fps; CoinShortSub at SUBN x 60 fps (render.sh FPS=60 SUB=2 averages them).
export const Root: React.FC = () => (
  <>
    <Composition id="CoinShort" component={CoinShort} durationInFrames={COIN_FRAMES} fps={60} width={1080} height={1920} defaultProps={{ sub: false }} />
    <Composition id="CoinShortSub" component={CoinShort} durationInFrames={COIN_FRAMES * SUBN} fps={60 * SUBN} width={1080} height={1920} defaultProps={{ sub: true }} />
  </>
);
