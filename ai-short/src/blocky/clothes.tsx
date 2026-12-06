// Real clothes for the blocky family: fabric textures (denim, knit, plaid, stripes) drawn on decal planes over every
// face of the torso, sleeves and pant legs, plus a few 3D pieces (hood, collars, cargo pockets, skirt).
// Scale is shared: PPU px per U everywhere, so a pattern lines up from the chest to the sleeve.
import React from "react";
import * as THREE from "three";
import { SPEC, U } from "./motion";
import { canvasTexture, geoOf, plastic, rbox } from "./mat";
import { mix } from "../engine/util";

export type Top = "tee" | "stripes" | "hoodie" | "varsity" | "flannel" | "polo" | "denim" | "cardigan" | "buttonup" | "track" | "sweater" | "blazer" | "overalls";
export type Bottom = "jeans" | "chinos" | "joggers" | "cargo" | "shorts" | "skirt" | "leggings";
/** c1 main, c2 second (trim / inner shirt / sleeves), c3 third (plaid line / tie); pc pants, pc2 pants trim */
export type Outfit = { top: Top; c1: string; c2: string; c3?: string; bottom: Bottom; pc: string; pc2?: string };

const PPU = 256;
const OFF = 0.0045;
const sh = (c: string, k: number) => mix(c, k > 0 ? "#ffffff" : "#000000", Math.abs(k));
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

type Fab = "plain" | "denim" | "knit" | "plaid" | "stripes";
const fabricOf = (o: Outfit): Fab =>
  o.top === "flannel" ? "plaid" : o.top === "stripes" ? "stripes" : o.top === "denim" ? "denim" : o.top === "cardigan" || o.top === "sweater" ? "knit" : "plain";
export const isLong = (o: Outfit) => ["hoodie", "varsity", "flannel", "denim", "cardigan", "track", "sweater", "blazer", "buttonup"].includes(o.top);
const sleeveColor = (o: Outfit) => (o.top === "varsity" || o.top === "overalls" ? o.c2 : o.c1);
const sleeveFab = (o: Outfit): Fab => (o.top === "varsity" || o.top === "overalls" ? "plain" : fabricOf(o));

/** fill a w x h canvas with a fabric; ox/oy = pattern offset in px (so seams line up) */
const fabric = (g: CanvasRenderingContext2D, w: number, h: number, kind: Fab, c1: string, c2: string, c3: string, ox = 0, oy = 0) => {
  g.fillStyle = c1;
  g.fillRect(0, 0, w, h);
  if (kind === "denim") {
    g.lineWidth = 2;
    g.strokeStyle = sh(c1, 0.12);
    g.globalAlpha = 0.45;
    for (let i = -h; i < w; i += 7) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + h, h);
      g.stroke();
    }
    g.globalAlpha = 0.25;
    g.fillStyle = sh(c1, 0.3);
    for (let i = 0; i < (w * h) / 900; i++) g.fillRect(hash(i) * w, hash(i + 999) * h, 3, 1.5);
    g.globalAlpha = 1;
  } else if (kind === "knit") {
    g.strokeStyle = sh(c1, -0.1);
    g.lineWidth = 3;
    for (let x = (ox % 12) + 4; x < w; x += 12) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
  } else if (kind === "plaid") {
    const s = 0.56 * PPU; // one repeat
    g.globalAlpha = 0.55;
    g.fillStyle = c2;
    for (let x = -((ox % s) + s); x < w + s; x += s) g.fillRect(x, 0, 0.24 * s, h);
    for (let y = -((oy % s) + s); y < h + s; y += s) g.fillRect(0, y, w, 0.24 * s);
    g.globalAlpha = 0.9;
    g.fillStyle = c3;
    for (let x = -((ox % s) + s); x < w + s; x += s) g.fillRect(x + 0.55 * s, 0, 0.05 * s, h);
    for (let y = -((oy % s) + s); y < h + s; y += s) g.fillRect(0, y + 0.55 * s, w, 0.05 * s);
    g.globalAlpha = 1;
  } else if (kind === "stripes") {
    const s = 0.3 * PPU;
    g.fillStyle = c2;
    for (let y = -(oy % s); y < h; y += s) g.fillRect(0, y + 0.5 * s, w, 0.5 * s);
  }
};
const rib = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
  g.strokeStyle = sh(c, -0.14);
  g.lineWidth = 2.5;
  for (let i = x + 4; i < x + w; i += 9) {
    g.beginPath();
    g.moveTo(i, y);
    g.lineTo(i, y + h);
    g.stroke();
  }
};
const stitch = (g: CanvasRenderingContext2D, c: string, draw: () => void, w = 2.5) => {
  g.save();
  g.strokeStyle = c;
  g.lineWidth = w;
  g.setLineDash([7, 5]);
  g.beginPath();
  draw();
  g.stroke();
  g.restore();
};
const button = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = sh(c, -0.35);
  g.lineWidth = 1.5;
  g.stroke();
};
const key = (o: Outfit) => `${o.top}|${o.c1}|${o.c2}|${o.c3 ?? ""}|${o.bottom}|${o.pc}|${o.pc2 ?? ""}`;

// ------------------------------------------------------------------ torso
const TW = SPEC.torso.w * PPU, TH = SPEC.torso.h * PPU, TD = SPEC.torso.d * PPU;
const frontTex = (o: Outfit) =>
  canvasTexture(`cl-front|${key(o)}`, TW, TH, (g, W, H) => {
    const c3 = o.c3 ?? sh(o.c1, -0.3);
    const fab = fabricOf(o);
    fabric(g, W, H, fab, o.c1, o.c2, c3);
    const neck = (c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(W / 2, 0, 0.15 * W, 0.075 * H, 0, 0, Math.PI);
      g.fill();
    };
    const placket = (y0: number, y1: number, n: number, c = o.c1) => {
      g.fillStyle = sh(c, -0.06);
      g.fillRect(W / 2 - 14, y0, 28, y1 - y0);
      stitch(g, sh(c, -0.3), () => {
        g.moveTo(W / 2 - 14, y0);
        g.lineTo(W / 2 - 14, y1);
        g.moveTo(W / 2 + 14, y0);
        g.lineTo(W / 2 + 14, y1);
      }, 2);
      for (let i = 0; i < n; i++) button(g, W / 2, y0 + 22 + (i * (y1 - y0 - 30)) / Math.max(1, n - 1), 7, "#f4f0e6");
    };
    const pocket = (x: number, y: number, w: number, h: number, c: string, flap = false) => {
      g.fillStyle = sh(c, -0.05);
      g.fillRect(x, y, w, h);
      stitch(g, o.top === "denim" ? "#e0a050" : sh(c, -0.35), () => g.rect(x + 4, y + 4, w - 8, h - 8), 2);
      if (flap) {
        g.fillStyle = sh(c, -0.12);
        g.beginPath();
        g.moveTo(x - 3, y);
        g.lineTo(x + w + 3, y);
        g.lineTo(x + w + 3, y + h * 0.32);
        g.lineTo(x + w / 2, y + h * 0.45);
        g.lineTo(x - 3, y + h * 0.32);
        g.closePath();
        g.fill();
        button(g, x + w / 2, y + h * 0.3, 6, o.top === "denim" ? "#c8a060" : "#f4f0e6");
      }
    };
    switch (o.top) {
      case "tee":
        rib(g, 0, H - 22, W, 22, sh(o.c1, -0.08));
        g.lineWidth = 14;
        g.strokeStyle = o.c2;
        g.beginPath();
        g.ellipse(W / 2, 0, 0.16 * W, 0.085 * H, 0, 0, Math.PI);
        g.stroke();
        neck(sh(o.c1, -0.35));
        break;
      case "stripes":
        g.lineWidth = 14;
        g.strokeStyle = o.c2;
        g.beginPath();
        g.ellipse(W / 2, 0, 0.16 * W, 0.085 * H, 0, 0, Math.PI);
        g.stroke();
        neck(sh(o.c1, -0.4));
        break;
      case "hoodie": {
        // kangaroo pocket, drawstrings, ribbed hem, hood opening
        const y0 = 0.6 * H, y1 = 0.88 * H;
        g.fillStyle = sh(o.c1, -0.05);
        g.beginPath();
        g.moveTo(0.3 * W, y0);
        g.lineTo(0.7 * W, y0);
        g.lineTo(0.8 * W, y1);
        g.lineTo(0.2 * W, y1);
        g.closePath();
        g.fill();
        stitch(g, sh(o.c1, -0.3), () => {
          g.moveTo(0.2 * W, y1);
          g.lineTo(0.3 * W, y0);
          g.lineTo(0.7 * W, y0);
          g.lineTo(0.8 * W, y1);
        });
        g.strokeStyle = sh(o.c1, -0.25);
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(0.27 * W, y0 + 8);
        g.lineTo(0.22 * W, y1 - 6);
        g.moveTo(0.73 * W, y0 + 8);
        g.lineTo(0.78 * W, y1 - 6);
        g.stroke();
        rib(g, 0, H - 34, W, 34, sh(o.c1, -0.1));
        g.fillStyle = sh(o.c1, -0.4);
        g.beginPath();
        g.ellipse(W / 2, 0, 0.17 * W, 0.11 * H, 0, 0, Math.PI);
        g.fill();
        for (const x of [0.44, 0.56]) {
          g.strokeStyle = o.c2;
          g.lineWidth = 6;
          g.beginPath();
          g.moveTo(x * W, 0.09 * H);
          g.quadraticCurveTo((x + (x < 0.5 ? -0.01 : 0.01)) * W, 0.25 * H, x * W, 0.36 * H);
          g.stroke();
          g.fillStyle = sh(o.c2, -0.15);
          g.fillRect(x * W - 5, 0.36 * H, 10, 18);
        }
        break;
      }
      case "varsity": {
        // inner tee, striped rib collar / hem, snaps down the front, welt pockets in trim colour
        g.fillStyle = o.c3 ?? "#f4f4f2";
        g.beginPath();
        g.moveTo(0.36 * W, 0);
        g.lineTo(0.64 * W, 0);
        g.lineTo(W / 2, 0.2 * H);
        g.closePath();
        g.fill();
        for (const s of [-1, 1]) {
          g.save();
          g.fillStyle = o.c1;
          g.beginPath();
          g.moveTo(W / 2 + s * 0.15 * W, 0);
          g.lineTo(W / 2 + s * 0.22 * W, 0);
          g.lineTo(W / 2 + s * 0.035 * W, 0.24 * H);
          g.lineTo(W / 2, 0.24 * H);
          g.closePath();
          g.fill();
          g.strokeStyle = o.c2;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(W / 2 + s * 0.185 * W, 0);
          g.lineTo(W / 2 + s * 0.017 * W, 0.235 * H);
          g.stroke();
          g.restore();
        }
        g.strokeStyle = sh(o.c1, -0.35);
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(W / 2, 0.2 * H);
        g.lineTo(W / 2, H);
        g.stroke();
        for (let i = 0; i < 5; i++) button(g, W / 2 + 10, 0.3 * H + i * 0.13 * H, 7, "#f4f0e6");
        rib(g, 0, H - 40, W, 40, o.c1);
        g.fillStyle = o.c2;
        g.fillRect(0, H - 30, W, 6);
        g.fillRect(0, H - 18, W, 6);
        for (const s of [-1, 1]) {
          g.save();
          g.translate(W / 2 + s * 0.3 * W, 0.66 * H);
          g.rotate(s * 0.35);
          g.fillStyle = o.c2;
          g.fillRect(-8, -40, 16, 80);
          g.restore();
        }
        break;
      }
      case "flannel":
        placket(0.04 * H, H - 10, 6, o.c1);
        pocket(0.17 * W, 0.2 * H, 0.2 * W, 0.2 * H, o.c1, true);
        pocket(0.63 * W, 0.2 * H, 0.2 * W, 0.2 * H, o.c1, true);
        neck(sh(o.c1, -0.4));
        break;
      case "polo":
        placket(0.02 * H, 0.3 * H, 3, o.c1);
        rib(g, 0, H - 18, W, 18, sh(o.c1, -0.06));
        neck(sh(o.c1, -0.4));
        break;
      case "denim":
        // open jacket over a tee
        g.fillStyle = o.c2;
        g.fillRect(0.4 * W, 0, 0.2 * W, H);
        g.strokeStyle = sh(o.c2, -0.15);
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0.4 * W, 0);
        g.lineTo(0.4 * W, H);
        g.moveTo(0.6 * W, 0);
        g.lineTo(0.6 * W, H);
        g.stroke();
        stitch(g, "#e0a050", () => {
          g.moveTo(0, 0.27 * H);
          g.lineTo(0.4 * W, 0.27 * H);
          g.moveTo(0.6 * W, 0.27 * H);
          g.lineTo(W, 0.27 * H);
          g.moveTo(0.37 * W, 0);
          g.lineTo(0.37 * W, H);
          g.moveTo(0.63 * W, 0);
          g.lineTo(0.63 * W, H);
        });
        pocket(0.14 * W, 0.3 * H, 0.18 * W, 0.18 * H, o.c1, true);
        pocket(0.68 * W, 0.3 * H, 0.18 * W, 0.18 * H, o.c1, true);
        for (let i = 0; i < 4; i++) button(g, 0.35 * W, 0.35 * H + i * 0.17 * H, 7, "#c8a060");
        g.fillStyle = sh(o.c1, -0.08);
        g.fillRect(0, H - 34, 0.4 * W, 34);
        g.fillRect(0.6 * W, H - 34, 0.4 * W, 34);
        break;
      case "cardigan": {
        g.fillStyle = o.c2;
        g.beginPath();
        g.moveTo(0.3 * W, 0);
        g.lineTo(0.7 * W, 0);
        g.lineTo(W / 2, 0.5 * H);
        g.closePath();
        g.fill();
        neck(sh(o.c2, -0.35));
        g.strokeStyle = sh(o.c1, -0.2);
        g.lineWidth = 16;
        g.beginPath();
        g.moveTo(0.3 * W, 0);
        g.lineTo(W / 2 - 6, 0.5 * H);
        g.lineTo(W / 2 - 6, H);
        g.moveTo(0.7 * W, 0);
        g.lineTo(W / 2 + 6, 0.5 * H);
        g.stroke();
        for (let i = 0; i < 4; i++) button(g, W / 2 + 10, 0.56 * H + i * 0.11 * H, 7, sh(o.c1, 0.5));
        pocket(0.14 * W, 0.66 * H, 0.2 * W, 0.16 * H, o.c1);
        pocket(0.66 * W, 0.66 * H, 0.2 * W, 0.16 * H, o.c1);
        rib(g, 0, H - 26, W, 26, sh(o.c1, -0.08));
        break;
      }
      case "buttonup":
        placket(0.03 * H, H - 6, 7, o.c1);
        pocket(0.18 * W, 0.22 * H, 0.18 * W, 0.17 * H, o.c1);
        if (o.c3) {
          g.fillStyle = o.c3;
          g.beginPath();
          g.moveTo(W / 2 - 12, 0.03 * H);
          g.lineTo(W / 2 + 12, 0.03 * H);
          g.lineTo(W / 2 + 22, 0.55 * H);
          g.lineTo(W / 2, 0.62 * H);
          g.lineTo(W / 2 - 22, 0.55 * H);
          g.closePath();
          g.fill();
        }
        neck(sh(o.c1, -0.35));
        break;
      case "track": {
        g.fillStyle = o.c2;
        g.fillRect(0, 0, W, 0.26 * H);
        g.fillStyle = "#f4f4f2";
        g.fillRect(0, 0.26 * H, W, 8);
        g.fillStyle = "#c8ccd4";
        g.fillRect(W / 2 - 4, 0, 8, H);
        g.fillStyle = "#8a8e98";
        g.fillRect(W / 2 - 7, 0.05 * H, 14, 24);
        stitch(g, sh(o.c1, -0.3), () => {
          g.moveTo(0.2 * W, 0.62 * H);
          g.lineTo(0.27 * W, 0.84 * H);
          g.moveTo(0.8 * W, 0.62 * H);
          g.lineTo(0.73 * W, 0.84 * H);
        }, 3);
        rib(g, 0, H - 26, W, 26, sh(o.c1, -0.1));
        break;
      }
      case "sweater": {
        const c3b = o.c3 ?? "#f4f4f2";
        g.fillStyle = o.c2;
        g.fillRect(0, 0.28 * H, W, 0.16 * H);
        g.fillStyle = c3b;
        for (let x = 10; x < W; x += 34) {
          g.beginPath();
          g.moveTo(x, 0.36 * H);
          g.lineTo(x + 10, 0.31 * H);
          g.lineTo(x + 20, 0.36 * H);
          g.lineTo(x + 10, 0.41 * H);
          g.closePath();
          g.fill();
        }
        g.fillRect(0, 0.28 * H, W, 5);
        g.fillRect(0, 0.44 * H - 5, W, 5);
        rib(g, 0, H - 30, W, 30, sh(o.c1, -0.08));
        g.lineWidth = 16;
        g.strokeStyle = sh(o.c1, -0.08);
        g.beginPath();
        g.ellipse(W / 2, 0, 0.16 * W, 0.085 * H, 0, 0, Math.PI);
        g.stroke();
        neck(sh(o.c1, -0.4));
        break;
      }
      case "blazer": {
        g.fillStyle = "#f6f6f2";
        g.beginPath();
        g.moveTo(0.3 * W, 0);
        g.lineTo(0.7 * W, 0);
        g.lineTo(W / 2, 0.55 * H);
        g.closePath();
        g.fill();
        g.fillStyle = o.c3 ?? "#c8282a";
        g.beginPath();
        g.moveTo(W / 2 - 10, 0.02 * H);
        g.lineTo(W / 2 + 10, 0.02 * H);
        g.lineTo(W / 2 + 18, 0.45 * H);
        g.lineTo(W / 2, 0.53 * H);
        g.lineTo(W / 2 - 18, 0.45 * H);
        g.closePath();
        g.fill();
        g.fillStyle = sh(o.c1, -0.18);
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(W / 2 + s * 0.2 * W, 0);
          g.lineTo(W / 2 + s * 0.3 * W, 0);
          g.lineTo(W / 2 + s * 0.36 * W, 0.18 * H);
          g.lineTo(W / 2 + s * 0.24 * W, 0.24 * H);
          g.lineTo(W / 2, 0.56 * H);
          g.closePath();
          g.fill();
        }
        for (let i = 0; i < 2; i++) button(g, W / 2, 0.64 * H + i * 0.13 * H, 8, sh(o.c1, -0.4));
        g.fillStyle = sh(o.c1, -0.12);
        g.fillRect(0.1 * W, 0.7 * H, 0.22 * W, 16);
        g.fillRect(0.68 * W, 0.7 * H, 0.22 * W, 16);
        g.fillRect(0.66 * W, 0.3 * H, 0.18 * W, 10);
        break;
      }
      case "overalls": {
        fabric(g, W, H, "plain", o.c2, o.c2, o.c2);
        neck(sh(o.c2, -0.35));
        g.save();
        g.beginPath();
        g.rect(0.22 * W, 0.34 * H, 0.56 * W, 0.66 * H);
        g.clip();
        fabric(g, W, H, "denim", o.c1, o.c1, o.c1);
        g.restore();
        g.save();
        g.beginPath();
        g.rect(0, 0.82 * H, W, 0.18 * H);
        g.clip();
        fabric(g, W, H, "denim", o.c1, o.c1, o.c1);
        g.restore();
        stitch(g, "#e0a050", () => {
          g.rect(0.24 * W, 0.36 * H, 0.52 * W, 0.62 * H);
          g.rect(0.36 * W, 0.44 * H, 0.28 * W, 0.18 * H);
        });
        g.fillStyle = sh(o.c1, -0.05);
        for (const x of [0.25, 0.68]) g.fillRect(x * W, 0, 0.07 * W, 0.36 * H);
        for (const x of [0.285, 0.715]) button(g, x * W, 0.38 * H, 10, "#d8d8dc");
        break;
      }
    }
  });
const backTex = (o: Outfit) =>
  canvasTexture(`cl-back|${key(o)}`, TW, TH, (g, W, H) => {
    const c3 = o.c3 ?? sh(o.c1, -0.3);
    if (o.top === "overalls") {
      fabric(g, W, H, "plain", o.c2, o.c2, o.c2);
      g.save();
      g.beginPath();
      g.rect(0, 0.62 * H, W, 0.38 * H);
      g.clip();
      fabric(g, W, H, "denim", o.c1, o.c1, o.c1);
      g.restore();
      g.strokeStyle = o.c1;
      g.lineWidth = 0.07 * W;
      g.beginPath();
      g.moveTo(0.3 * W, 0);
      g.lineTo(0.62 * W, 0.64 * H);
      g.moveTo(0.7 * W, 0);
      g.lineTo(0.38 * W, 0.64 * H);
      g.stroke();
      return;
    }
    fabric(g, W, H, fabricOf(o), o.c1, o.c2, c3);
    if (o.top === "denim") stitch(g, "#e0a050", () => {
      g.moveTo(0, 0.3 * H);
      g.lineTo(W, 0.3 * H);
    });
    if (o.top === "track") {
      g.fillStyle = o.c2;
      g.fillRect(0, 0, W, 0.26 * H);
      g.fillStyle = "#f4f4f2";
      g.fillRect(0, 0.26 * H, W, 8);
    }
    if (o.top === "varsity") {
      rib(g, 0, H - 40, W, 40, o.c1);
      g.fillStyle = o.c2;
      g.fillRect(0, H - 30, W, 6);
      g.fillRect(0, H - 18, W, 6);
    } else if (["hoodie", "cardigan", "sweater", "track"].includes(o.top)) rib(g, 0, H - 28, W, 28, sh(o.c1, -0.1));
    if (o.top === "sweater") {
      g.fillStyle = o.c2;
      g.fillRect(0, 0.28 * H, W, 0.16 * H);
    }
  });
const sideTex = (o: Outfit) =>
  canvasTexture(`cl-side|${key(o)}`, TD, TH, (g, W, H) => {
    if (o.top === "overalls") {
      fabric(g, W, H, "plain", o.c2, o.c2, o.c2);
      g.save();
      g.beginPath();
      g.rect(0, 0.62 * H, W, 0.38 * H);
      g.clip();
      fabric(g, W, H, "denim", o.c1, o.c1, o.c1);
      g.restore();
      return;
    }
    fabric(g, W, H, fabricOf(o), o.c1, o.c2, o.c3 ?? sh(o.c1, -0.3), 0, 0);
    if (o.top === "track") {
      g.fillStyle = o.c2;
      g.fillRect(0, 0, W, 0.26 * H);
    }
    if (o.top === "sweater") {
      g.fillStyle = o.c2;
      g.fillRect(0, 0.28 * H, W, 0.16 * H);
    }
    if (o.top === "varsity") {
      rib(g, 0, H - 40, W, 40, o.c1);
      g.fillStyle = o.c2;
      g.fillRect(0, H - 30, W, 6);
      g.fillRect(0, H - 18, W, 6);
    } else if (["hoodie", "cardigan", "sweater", "track"].includes(o.top)) rib(g, 0, H - 28, W, 28, sh(o.c1, -0.1));
  });

const plane = (k: string, w: number, h: number) => geoOf(`clp|${w.toFixed(4)}|${h.toFixed(4)}`, () => new THREE.PlaneGeometry(w, h));
const decal = (t: THREE.Texture) => plastic("#ffffff", { decal: true, rough: 0.62, map: t });

/** the four faces of a box (w x h x d, centred at the origin) covered by front/back/side textures */
const BoxSkin: React.FC<{ w: number; h: number; d: number; front: THREE.Texture; back: THREE.Texture; side: THREE.Texture; sideR?: THREE.Texture; inset?: number }> = ({ w, h, d, front, back, side, sideR, inset = 0.03 * U }) => (
  <>
    <mesh geometry={plane("f", w - inset * 2, h - inset * 2)} material={decal(front)} position={[0, 0, d / 2 + OFF]} />
    <mesh geometry={plane("b", w - inset * 2, h - inset * 2)} material={decal(back)} position={[0, 0, -d / 2 - OFF]} rotation={[0, Math.PI, 0]} />
    <mesh geometry={plane("s", d - inset * 2, h - inset * 2)} material={decal(sideR ?? side)} position={[w / 2 + OFF, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
    <mesh geometry={plane("s", d - inset * 2, h - inset * 2)} material={decal(side)} position={[-w / 2 - OFF, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />
  </>
);

/** torso clothes: fabric on all four faces + hood / collar pieces. Placed in the torso group (y = 0 at the hips). */
export const TorsoClothes: React.FC<{ o: Outfit }> = ({ o }) => {
  const S = SPEC.torso;
  const w = S.w * U, h = S.h * U, d = S.d * U;
  const m1 = plastic(o.c1, { rough: 0.62 });
  const collarC = o.top === "overalls" ? o.c2 : o.c1;
  const collar = ["flannel", "polo", "buttonup", "denim"].includes(o.top);
  return (
    <group position={[0, h / 2, 0]}>
      <BoxSkin w={w} h={h} d={d} front={frontTex(o)} back={backTex(o)} side={sideTex(o)} />
      {o.top === "hoodie" ? (
        <>
          {/* the hood lying on the back, and its rim around the neck */}
          <mesh geometry={rbox(1.35 * U, 0.85 * U, 0.42 * U, 0.18 * U)} material={m1} position={[0, h / 2 - 0.22 * U, -d / 2 - 0.16 * U]} rotation={[0.18, 0, 0]} castShadow receiveShadow />
          <mesh geometry={rbox(1.25 * U, 0.16 * U, 0.9 * U, 0.07 * U)} material={plastic(sh(o.c1, -0.08), { rough: 0.62 })} position={[0, h / 2 + 0.05 * U, -0.06 * U]} castShadow />
        </>
      ) : null}
      {collar ? (
        <>
          {[-1, 1].map((s) => (
            <mesh key={s} geometry={rbox(0.5 * U, 0.08 * U, 0.34 * U, 0.03 * U)} material={plastic(sh(collarC, 0.04), { rough: 0.6 })} position={[s * 0.26 * U, h / 2 + 0.03 * U, d / 2 - 0.12 * U]} rotation={[0.25, s * 0.55, 0]} castShadow />
          ))}
          <mesh geometry={rbox(1.15 * U, 0.2 * U, 0.16 * U, 0.05 * U)} material={plastic(sh(collarC, 0.04), { rough: 0.6 })} position={[0, h / 2 + 0.08 * U, -0.38 * U]} castShadow />
        </>
      ) : null}
      {o.top === "track" || o.top === "varsity" ? (
        <mesh geometry={rbox(1.2 * U, 0.16 * U, 0.95 * U, 0.06 * U)} material={plastic(o.top === "track" ? o.c2 : o.c1, { rough: 0.6 })} position={[0, h / 2 + 0.05 * U, -0.03 * U]} castShadow />
      ) : null}
    </group>
  );
};

// ------------------------------------------------------------------ sleeves
export const sleeveLen = (o: Outfit) => (isLong(o) ? SPEC.arm.h - 0.34 : SPEC.sleeve);
const sleeveTex = (o: Outfit, outer: boolean) => {
  const sl = sleeveLen(o);
  const W = Math.round((SPEC.arm.w + 0.06) * PPU), H = Math.round(sl * PPU);
  return canvasTexture(`cl-sleeve|${outer ? 1 : 0}|${key(o)}`, W, H, (g) => {
    const c = sleeveColor(o);
    fabric(g, W, H, sleeveFab(o), c, o.c2, o.c3 ?? sh(o.c1, -0.3));
    const cuff = 0.16 * PPU;
    if (o.top === "varsity") {
      rib(g, 0, H - cuff, W, cuff, o.c1);
      g.fillStyle = o.c2;
      g.fillRect(0, H - cuff * 0.7, W, 6);
      g.fillRect(0, H - cuff * 0.4, W, 6);
    } else if (["hoodie", "cardigan", "sweater", "track"].includes(o.top)) rib(g, 0, H - cuff, W, cuff, sh(c, -0.1));
    else if (["flannel", "buttonup", "blazer", "denim"].includes(o.top)) {
      g.fillStyle = "rgba(0,0,0,0.12)";
      g.fillRect(0, H - cuff, W, 4);
    } else if (o.top === "polo") {
      rib(g, 0, H - 0.1 * PPU, W, 0.1 * PPU, sh(c, -0.06));
    } else {
      g.fillStyle = "rgba(0,0,0,0.1)";
      g.fillRect(0, H - 10, W, 3);
    }
    if (outer && o.top === "track") {
      g.fillStyle = "#f4f4f2";
      g.fillRect(W * 0.36, 0, W * 0.08, H - cuff);
      g.fillRect(W * 0.56, 0, W * 0.08, H - cuff);
    }
    if (o.top === "sweater") {
      g.fillStyle = o.c2;
      g.fillRect(0, 0.12 * PPU, W, 0.16 * PPU);
    }
  });
};
/** sleeve fabric planes around the sleeve box (arm-local; cy = sleeve centre, sx = which side is outer) */
export const SleeveClothes: React.FC<{ o: Outfit; cy: number; sx: number }> = ({ o, cy, sx }) => {
  const w = (SPEC.arm.w + 0.06) * U, h = sleeveLen(o) * U;
  const base = sleeveTex(o, false), outer = sleeveTex(o, true);
  return (
    <group position={[0, cy, 0]}>
      <BoxSkin w={w} h={h} d={w} front={base} back={base} side={sx > 0 ? base : outer} sideR={sx > 0 ? outer : base} inset={0.025 * U} />
    </group>
  );
};
export const sleeveMat = (o: Outfit) => plastic(sleeveColor(o), { rough: 0.62 });

// ------------------------------------------------------------------ pants
const legTex = (o: Outfit, face: "front" | "back" | "out" | "in", side: 1 | -1, hU: number) => {
  const W = Math.round(SPEC.leg.w * PPU), H = Math.round(hU * PPU);
  return canvasTexture(`cl-leg|${face}|${side}|${hU.toFixed(3)}|${key(o)}`, W, H, (g) => {
    const denim = o.bottom === "jeans" || (o.bottom === "shorts" && o.pc2 === "denim") || o.top === "overalls";
    fabric(g, W, H, denim ? "denim" : "plain", o.pc, o.pc, o.pc);
    const st = denim ? "#e0a050" : sh(o.pc, -0.3);
    // outer = +x for side 1 (left leg). On the front plane +x is the right of the texture for side 1.
    const outerX = face === "front" ? (side > 0 ? W : 0) : face === "back" ? (side > 0 ? 0 : W) : -1;
    if (face === "front" && o.bottom !== "skirt" && o.bottom !== "leggings") {
      // front pocket curve and the fly
      stitch(g, st, () => {
        const ox = outerX, dir = ox > 0 ? -1 : 1;
        g.moveTo(ox + dir * 0.36 * W, 0);
        g.quadraticCurveTo(ox + dir * 0.34 * W, 0.2 * W, ox, 0.28 * W);
      });
      if (side < 0) stitch(g, st, () => {
        g.moveTo(W - 0.16 * W, 0);
        g.lineTo(W - 0.16 * W, 0.42 * W);
        g.quadraticCurveTo(W - 0.16 * W, 0.52 * W, W, 0.55 * W);
      });
      if (o.bottom === "chinos" || o.bottom === "cargo") {
        g.strokeStyle = sh(o.pc, 0.1);
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(W / 2, 0.4 * W);
        g.lineTo(W / 2, H);
        g.stroke();
      }
      if (denim) {
        const grd = g.createRadialGradient(W / 2, H * 0.55, 4, W / 2, H * 0.55, W * 0.45);
        grd.addColorStop(0, "rgba(255,255,255,0.16)");
        grd.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = grd;
        g.fillRect(0, 0, W, H);
      }
    }
    if (face === "back" && (o.bottom === "jeans" || o.bottom === "chinos" || o.bottom === "cargo" || o.bottom === "shorts")) {
      stitch(g, st, () => {
        g.moveTo(0.2 * W, 0.12 * W);
        g.lineTo(0.8 * W, 0.12 * W);
        g.lineTo(0.78 * W, 0.5 * W);
        g.lineTo(0.5 * W, 0.6 * W);
        g.lineTo(0.22 * W, 0.5 * W);
        g.closePath();
      });
    }
    if (face === "out" && o.bottom === "joggers" && o.pc2) {
      g.fillStyle = o.pc2;
      g.fillRect(W * 0.42, 0, W * 0.16, H);
    }
    if (face === "out" || face === "in") {
      g.strokeStyle = sh(o.pc, -0.18);
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(W / 2, 0);
      g.lineTo(W / 2, H);
      g.stroke();
    }
    // hems
    if (o.bottom === "joggers") rib(g, 0, H - 0.2 * PPU, W, 0.2 * PPU, sh(o.pc, -0.1));
    else if (denim) {
      g.fillStyle = sh(o.pc, 0.1);
      g.fillRect(0, H - 0.12 * PPU, W, 0.12 * PPU);
      stitch(g, st, () => {
        g.moveTo(0, H - 0.12 * PPU);
        g.lineTo(W, H - 0.12 * PPU);
      }, 2);
    } else {
      g.fillStyle = "rgba(0,0,0,0.12)";
      g.fillRect(0, H - 0.1 * PPU, W, 3);
    }
  });
};
/** leg clothes (leg-local: y = 0 at the hip, legs hang down). Returns pants + skin + socks for shorts / skirts. */
export const LegClothes: React.FC<{ o: Outfit; side: 1 | -1; skin: THREE.Material; edge: number }> = ({ o, side, skin, edge }) => {
  const S = SPEC;
  const full = S.leg.h - S.shoe.h + 0.03;
  const bare = o.bottom === "shorts" || o.bottom === "skirt";
  const hU = o.bottom === "shorts" ? 0.85 : o.bottom === "skirt" ? 0.2 : full;
  const w = S.leg.w * U, d = S.leg.d * U, h = hU * U;
  const pants = plastic(o.pc, { rough: 0.62 });
  const front = legTex(o, "front", side, hU), back = legTex(o, "back", side, hU), out = legTex(o, "out", side, hU), inn = legTex(o, "in", side, hU);
  const sockH = 0.32;
  return (
    <>
      <mesh geometry={rbox(w, h, d, edge)} material={pants} position={[0, -h / 2, 0]} castShadow receiveShadow />
      <group position={[0, -h / 2, 0]}>
        <BoxSkin w={w} h={h} d={d} front={front} back={back} side={side > 0 ? inn : out} sideR={side > 0 ? out : inn} inset={0.03 * U} />
      </group>
      {bare ? (
        <>
          <mesh geometry={rbox(w * 0.94, (full - hU - sockH + 0.02) * U, d * 0.94, edge)} material={skin} position={[0, -(hU + (full - hU - sockH) / 2) * U, 0]} castShadow receiveShadow />
          <mesh geometry={rbox(w * 0.97, sockH * U, d * 0.97, edge)} material={plastic(o.pc2 && o.pc2 !== "denim" ? o.pc2 : "#f4f4f2", { rough: 0.6 })} position={[0, -(full - sockH / 2) * U, 0]} castShadow receiveShadow />
        </>
      ) : null}
      {o.bottom === "cargo" ? (
        <mesh geometry={rbox(0.12 * U, 0.42 * U, 0.5 * U, 0.03 * U)} material={plastic(sh(o.pc, -0.06), { rough: 0.62 })} position={[side * (w / 2 + 0.05 * U), -0.95 * U, 0]} castShadow />
      ) : null}
    </>
  );
};
/** a skirt around both legs, hung from the hips (body-local, y = 0 at the hip pivot) */
export const Skirt: React.FC<{ o: Outfit }> = ({ o }) => {
  if (o.bottom !== "skirt") return null;
  const t = canvasTexture(`cl-skirt|${o.pc}`, 512, 220, (g, W, H) => {
    g.fillStyle = o.pc;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = sh(o.pc, -0.18);
    g.lineWidth = 4;
    for (let x = 16; x < W; x += 40) {
      g.beginPath();
      g.moveTo(x, 18);
      g.lineTo(x, H);
      g.stroke();
    }
    g.fillStyle = sh(o.pc, -0.1);
    g.fillRect(0, 0, W, 18);
  });
  const w = 2.16 * U, h = 0.86 * U, d = 1.2 * U;
  return (
    <group position={[0, -h / 2 + 0.06 * U, 0]}>
      <mesh geometry={rbox(w, h, d, 0.05 * U)} material={plastic(o.pc, { rough: 0.62 })} castShadow receiveShadow />
      <BoxSkin w={w} h={h} d={d} front={t} back={t} side={t} />
    </group>
  );
};
