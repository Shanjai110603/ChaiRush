import Phaser from 'phaser';
import type { GlassKind } from '../config/glasses';
import { colours } from '../config/look';

type G = Phaser.GameObjects.Graphics;
const at = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

const HEIGHTS: Record<GlassKind, number> = {
  plain: 170,
  cracked: 170,
  two: 182,
  curved: 186,
  mug: 146,
  bowl: 104,
  clay: 132,
  cutting: 100,
};
export const glassHeight = (kind: GlassKind): number => HEIGHTS[kind];

const CUPS = 4;
const CUP_GAP = 42;
const CUP_HALF = 17;
/** How full each small cup is when the row is done. */
const CUP_FULL = 0.84;
/** Level at which the row is done, as in config/glasses.ts. */
const ROW = 0.9;

/** Half the inside width of a glass at a level from 0 to 1. */
function half(kind: GlassKind, u: number): number {
  switch (kind) {
    case 'curved': {
      const points = [40, 52, 50, 34, 32, 42, 52];
      const step = Math.min(points.length - 1.001, u * (points.length - 1));
      const i = Math.floor(step);
      const share = (1 - Math.cos((step - i) * Math.PI)) / 2;
      return (points[i] ?? 40) * (1 - share) + (points[i + 1] ?? 40) * share;
    }
    case 'mug':
      return 50;
    case 'bowl':
      return 24 + 46 * Math.sqrt(u);
    case 'clay':
      return 34 + 20 * u;
    default:
      return 38 + 15 * u;
  }
}

/** Outline from one rim, round the base, to the other, up to a level. */
function wall(kind: GlassKind, from: number, to: number, height: number): Phaser.Math.Vector2[] {
  const steps = kind === 'curved' || kind === 'bowl' ? 12 : 1;
  const right: Phaser.Math.Vector2[] = [];
  const left: Phaser.Math.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = from + ((to - from) * i) / steps;
    right.push(at(half(kind, u), -u * height));
    left.push(at(-half(kind, u), -u * height));
  }
  return [...left.reverse(), ...right];
}

export interface GlassLook {
  /** 0 to 1. */
  level?: number;
  /** The line to stop at, any line still to come, and the Perfect zone around the first. */
  line?: number | null;
  later?: number | null;
  zone?: number;
  near?: boolean;
  golden?: boolean;
  /** Movement of the surface, 0 to 1. */
  ripple?: number;
  time?: number;
  /** Just the shape, for the glass someone hopes for. */
  ghost?: boolean;
  /** Stronger glass, to show on a pale panel. */
  bold?: boolean;
  /** The one that left. */
  blue?: boolean;
}

/** Draws a glass standing on (0, 0). */
export function drawGlass(g: G, kind: GlassKind, look: GlassLook = {}): void {
  if (kind === 'cutting') {
    drawCups(g, look);
    return;
  }
  const { level = 0, line = null, later = null, zone = 0, near = false, golden = false, ripple = 0, time = 0, ghost = false, blue = false, bold = false } = look;
  const height = HEIGHTS[kind];
  const outline = wall(kind, 0, 1, height);
  if (ghost) {
    g.fillStyle(colours.light, 0.55).fillPoints(outline, true);
    g.lineStyle(5, colours.ink, 0.55).strokePoints(outline, false);
    if (kind === 'mug') g.lineStyle(9, colours.ink, 0.45).beginPath().arc(56, -height * 0.52, 24, -1.3, 1.3).strokePath();
    if (kind === 'two') g.fillStyle(colours.ink, 0.45).fillRect(-40, -height * 0.36, 80, 5).fillRect(-46, -height * 0.7, 92, 5);
    return;
  }
  const solid = kind === 'bowl' ? 0x3f5f58 : kind === 'clay' ? 0xc8643c : null;
  if (kind === 'mug') {
    g.lineStyle(20, colours.ink).beginPath().arc(56, -height * 0.52, 26, -1.35, 1.35).strokePath();
    g.lineStyle(9, 0xf3ead6).beginPath().arc(56, -height * 0.52, 26, -1.35, 1.35).strokePath();
  }
  if (blue) g.fillStyle(0x4f8fd6, 0.85).fillPoints(outline, true);
  else if (solid === null) g.fillStyle(bold ? 0xc4dde4 : colours.glass, bold ? 1 : 0.5).fillPoints(outline, true);
  else g.fillStyle(solid).fillPoints(outline, true);

  if (level > 0.005 && kind !== 'bowl') {
    const y = -level * height;
    const w = half(kind, level) - 3;
    const tea = wall(kind, 0, level, height).map((p) => at(p.x * 0.95, p.y));
    const milky = kind === 'two' && level > 0.37;
    g.fillStyle(golden ? colours.goldTea : 0xb8692e).fillPoints(tea, true);
    if (milky) {
      g.fillStyle(golden ? colours.goldTeaLight : 0xe0b07a).fillPoints(wall(kind, 0.36, level, height).map((p) => at(p.x * 0.95, p.y)), true);
    }
    const surface = Array.from({ length: 9 }, (_, i) => at(-w + (w * i) / 4, y + Math.sin(i * 1.7 + time / 50) * 3.5 * ripple));
    const under = surface.map((p) => at(p.x, p.y + Math.min(9, level * height))).reverse();
    g.fillStyle(golden ? colours.goldFoam : 0xf3d9ae).fillPoints([...surface, ...under], true);
    g.fillStyle(0xffffff, 0.22).fillRect(-half(kind, 0.1) + 9, -Math.max(12, level * height - 14), 8, Math.max(4, level * height - 22));
  }
  g.lineStyle(bold ? 9 : 6, colours.ink).strokePoints(outline, false);
  if (solid === null) g.fillStyle(0xffffff, 0.75).fillRoundedRect(half(kind, 0.8) - 15, -height * 0.9, 6, height * 0.42, 3);
  else g.fillStyle(0xffffff, 0.16).fillRoundedRect(-half(kind, 0.6) + 10, -height * 0.8, 9, height * 0.5, 4);
  if (kind === 'cracked') {
    g.lineStyle(4, colours.ink, 0.7).strokePoints([at(-46, -height * 0.86), at(-28, -height * 0.7), at(-38, -height * 0.56), at(-22, -height * 0.42)], false);
  }
  if (later !== null) drawLine(g, kind, later, 0, false, 0.45);
  if (line !== null) drawLine(g, kind, line, zone, near, 1);
}

/** The line to stop at. It grows and turns gold in the Perfect zone: size as well as colour. */
function drawLine(g: G, kind: GlassKind, line: number, zone: number, near: boolean, alpha: number): void {
  const height = HEIGHTS[kind];
  const y = -line * height;
  if (zone > 0) g.fillStyle(colours.gold, near ? 0.8 : 0.5).fillPoints(wall(kind, line - zone, Math.min(1, line + zone), height), true);
  const reach = half(kind, line) + (near ? 11 : 5);
  const thick = near ? 9 : 5;
  const colour = near ? colours.gold : colours.light;
  g.fillStyle(colours.ink, alpha).fillRect(-reach - 2, y - thick / 2 - 3, reach * 2 + 4, thick + 6);
  g.fillStyle(colour, alpha).fillRect(-reach, y - thick / 2, reach * 2, thick);
  for (const side of [-1, 1]) {
    const tip = side * reach;
    g.fillStyle(colours.ink, alpha).fillTriangle(tip - side * 6, y, tip + side * 21, y - 18, tip + side * 21, y + 18);
    g.fillStyle(colour, alpha).fillTriangle(tip, y, tip + side * 17, y - 12, tip + side * 17, y + 12);
  }
}

/** Four small cups on a tray, filled by one stream as the train creeps. The first is at the left. */
function drawCups(g: G, { level = 0, line = null, near = false, golden = false, ghost = false, bold = false }: GlassLook): void {
  const height = HEIGHTS.cutting;
  const alpha = ghost ? 0.55 : 1;
  if (!ghost) g.fillStyle(colours.ink).fillRoundedRect(-CUP_HALF - 17, -4, CUP_GAP * (CUPS - 1) + CUP_HALF * 2 + 34, 17, 8);
  g.fillStyle(0xcf9a4a, alpha).fillRoundedRect(-CUP_HALF - 12, 0, CUP_GAP * (CUPS - 1) + CUP_HALF * 2 + 24, 8, 4);
  for (let cup = 0; cup < CUPS; cup++) {
    const x = cup * CUP_GAP;
    const shape = [at(x - CUP_HALF, -height * 0.8), at(x - CUP_HALF + 4, 0), at(x + CUP_HALF - 4, 0), at(x + CUP_HALF, -height * 0.8)];
    g.fillStyle(bold ? 0xc4dde4 : colours.light, bold ? 1 : ghost ? 0.55 : 0.6).fillPoints(shape, true);
    const share = Math.min(1, Math.max(0, (level * CUPS) / ROW - cup));
    if (share > 0.02 && !ghost) {
      const top = share * CUP_FULL * height * 0.8;
      const w = CUP_HALF - 5 + 4 * share * CUP_FULL;
      g.fillStyle(golden ? colours.goldTea : 0xb8692e).fillPoints([at(x - w, -top), at(x - CUP_HALF + 6, -2), at(x + CUP_HALF - 6, -2), at(x + w, -top)], true);
      g.fillStyle(golden ? colours.goldFoam : 0xf3d9ae).fillRect(x - w, -top, w * 2, Math.min(6, top));
    }
    g.lineStyle(bold ? 7 : 5, colours.ink, ghost ? 0.55 : 1).strokePoints(shape, false);
  }
  if (line === null) return;
  // Stop as the last cup fills.
  const x = (CUPS - 1) * CUP_GAP;
  const y = -CUP_FULL * height * 0.8;
  const reach = CUP_HALF + (near ? 9 : 4);
  const colour = near ? colours.gold : colours.light;
  g.fillStyle(colours.ink).fillRect(x - reach - 2, y - 5, reach * 2 + 4, 10);
  g.fillStyle(colour).fillRect(x - reach, y - 2, reach * 2, 5);
  g.fillStyle(colours.ink).fillTriangle(x + reach - 6, y, x + reach + 21, y - 18, x + reach + 21, y + 18);
  g.fillStyle(colour).fillTriangle(x + reach, y, x + reach + 17, y - 12, x + reach + 17, y + 12);
}

/** Keeps a small picture of a glass centred, whatever its shape. */
export function drawSmallGlass(g: G, kind: GlassKind, look: GlassLook = {}): void {
  if (kind !== 'cutting') {
    drawGlass(g, kind, look);
    return;
  }
  g.save();
  g.translateCanvas((-CUP_GAP * (CUPS - 1)) / 2, 0);
  drawGlass(g, kind, look);
  g.restore();
}
/** Where the first small cup stands, seen from the person who holds the tray. */
export const cupsStart = CUP_GAP / 2;
