// The CD Cargo 744.1 (proc-vehicle-cd-cargo-744): CZ LOKO's EffiShunter 1000, a Bo'Bo' diesel-electric hood
// locomotive built at Ceska Trebova from 2016 (the prototype 744 101; CD Cargo's series from 2019). A frame with
// walkways, the long hood (the CAT C32 engine) behind the cab, the short hood ahead of it, the cab high over both.
// On czElectricKit's lofted `shell`; the noses, guards, bogies, lamp units and ends are this module's own.
//
// Measured on eight photographs of CD Cargo's 744 110, 111, 113 and 120, whose cameras were fitted together from the
// wheelsets, buffers, cab corners, hood edges and handrail feet (assets/cd-cargo-744/SOURCES.md; residuals 2 - 5 px at
// 150 - 250 px/m, so about 2 cm), with the published figures held fixed: 16.40 m over the buffers, 3.06 m wide,
// 8.50 m between the bogie centres, 2.40 m wheelbase, 1,100 mm wheels (docs/models/cd-cargo-744.md):
//
// - the hoods 1.84 m wide, the crease 3.02 m, the top 3.25 m; the nose 7.50 m from the middle at the deck and 7.42 m at
//   the crease, its corners bevelled back to 7.0 m, rolled over to the top within 0.3 m;
// - the cab 1.75 - 3.98 m, navy from 1.77 m, the waist 2.93 m, the sides leaning in from 1.44 to 1.05 m at 3.84 m; the
//   three panes 2.99 - 3.80 m; the windscreen in one half of each end, the walkway's door in the other;
// - the navy guards with white-edged cut-outs stand on the walkway's edge (|z| 1.48 m), 1.60 - 2.58 m, and the light
//   blue hood shows through them: 4.17 - 5.92 m ahead of the cab, 1.60 to -2.14 and -2.24 to -5.90 m behind it;
// - the frame 1.50 m deep-edged: down to 1.00 m between the bogies, 1.19 m over them, 1.31 m over their springs;
// - the ladders 6.48 - 7.04 m from the middle at both ends, treads at 0.54, 0.84, 1.09 and 1.33 m;
// - the bogie's frame is a yoke: its arms at 0.77 - 1.0 m over the axles, dipping to 0.24 m in the middle, where one
//   tall coil (0.65 - 1.31 m) carries the body; two coils 0.35 m either side of each axle.

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { DIESEL_LOCO_CATALOG, runningNumber, type Band } from "./cd163.ts";
import { lerpTable, onEnd, onSide, rect, roundRect, shell, surfaceDecal, surfacePanel, sweepZ, type Place, type ShellSpec } from "./czElectricKit.ts";
import { DIESEL_PALETTE, c, span, wallAt } from "./smallDieselKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { czShellLod, locoLod, screen, sideWindows } from "./lodLocos.ts";

/** The running number of the photographed 744 111-6 (check digit by the 1988 scheme). */
export const CD744_NUMBER = runningNumber("744", "111");

/** Half the length over the buffers (16.40 m). */
export const BUFFERS = 16.4 / 2;
/** The bogie centres (8.50 m apart), half the wheelbase, the wheel radius. */
export const PIVOT = 4.25;
const HALF_BASE = 1.2;
const WHEEL_R = 0.55;
/** The deck (the walkways) and half the frame's width. */
const DECK = 1.6;
const FRAME_HW = 1.5;
/** The hoods: half width, the crease, the top; the nose's tip and its bevelled corners at the deck. */
const HOOD_HW = 0.92;
const CREASE = 3.02;
const HOOD_TOP = 3.25;
const NOSE = 7.5;
const CORNER = 7.0;
/** The cab: x range, its navy sheet's foot, the waist, the eave. */
export const CAB_X = [1.75, 3.976] as const;
const CAB_FOOT = 1.765;
const WAIST = 2.93;
const EAVE = 3.84;
/** The guards' plane, their lower and upper edge, and the handrail over them. */
const GUARD_Z = 1.48;
const GUARD_TOP = 2.58;
const RAIL_TOP = 2.69;

type Table = ReadonlyArray<readonly [number, number]>;

const PALETTE = {
  ...DIESEL_PALETTE,
  lightBlue: c("#3595de", 0.45),
  seamBlue: c("#1f6cab", 0.6),
  slotBlue: c("#173f66", 0.8),
  navy: c("#1c3674", 0.45),
  roofNavy: c("#2c4680", 0.55),
  white: c("#eef1f3", 0.45),
  textBlue: c("#46a6e6", 0.45),
  frameGrey: c("#474b54", 0.65),
  frameLight: c("#5a5f69", 0.7),
  frameDark: c("#34373e", 0.7),
  frameLid: c("#51555e", 0.65),
  recess: c("#1d1f23", 0.8),
  gearGrey: c("#4b4c4f", 0.75),
  gearLight: c("#66676a", 0.7),
  railWhite: c("#e6e9ea", 0.4),
  pod: c("#3a3d44", 0.5),
  pipeGrey: c("#8b9095", 0.5),
  acUnit: c("#e4e7e8", 0.5),
  yellow: c("#f0b71c", 0.5),
  hoseRed: c("#c4262c", 0.5),
  black: c("#1e1f21", 0.7),
};

/**
 * A ring wound counter-clockwise seen from above, as MeshCore's prism and cap expect: a ring
 * wound the other way gives walls and caps that face inwards, which the game culls.
 */
export function upward(ring: Ring): Ring {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i]!, [x1, z1] = ring[(i + 1) % ring.length]!;
    a += x0 * z1 - x1 * z0;
  }
  return a > 0 ? [...ring].reverse() : ring;
}

// ---------------------------------------------------------------------------
// Small shapes of this module

/** A flat convex polygon facing `n`. */
function face(m: MeshBuilder, mat: string, p: readonly Vec3[], n: Vec3): void {
  const t: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) t.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, t, n);
}

/** One station of a plate's outline: x, its lower and its upper edge. */
type Station = readonly [number, number, number];

/** A vertical plate z0..z1 whose lower and upper edges follow the stations (a bogie's yoke, the frame's side). */
function plateOf(m: MeshBuilder, mat: string, st: readonly Station[], z0: number, z1: number, top = true): void {
  const s = [...st].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < s.length; i++) {
    const [xa, la, ha] = s[i - 1]!, [xb, lb, hb] = s[i]!;
    face(m, mat, [[xa, la, z1], [xb, lb, z1], [xb, hb, z1], [xa, ha, z1]], [0, 0, 1]);
    face(m, mat, [[xa, la, z0], [xb, lb, z0], [xb, hb, z0], [xa, ha, z0]], [0, 0, -1]);
    face(m, mat, [[xa, la, z0], [xb, lb, z0], [xb, lb, z1], [xa, la, z1]], [lb - la, -(xb - xa), 0]);
    if (top) face(m, mat, [[xa, ha, z0], [xb, hb, z0], [xb, hb, z1], [xa, ha, z1]], [-(hb - ha), xb - xa, 0]);
  }
  for (const [k, n] of [[0, -1], [s.length - 1, 1]] as const) {
    const [x, l, h] = s[k]!;
    face(m, mat, [[x, l, z0], [x, h, z0], [x, h, z1], [x, l, z1]], [n, 0, 0]);
  }
}

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A bent tube through `pts`: one skin, mitred at the bends, closed at both ends. */
function rail(m: MeshBuilder, pts: readonly Vec3[], r = 0.021, mat = "railWhite", n = 4): void {
  const dirs: Vec3[] = [];
  for (let i = 1; i < pts.length; i++) { const p = pts[i - 1]!, q = pts[i]!; dirs.push(unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]])); }
  const d0 = dirs[0]!, a = unit(cross(d0, Math.abs(d0[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(d0, a);
  // the skin's offsets from the centre line, carried from bend to bend
  let off: Vec3[] = [];
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2, ca = Math.cos(t) * r, sa = Math.sin(t) * r;
    off.push([ca * a[0] + sa * b[0], ca * a[1] + sa * b[1], ca * a[2] + sa * b[2]]);
  }
  const add = (p: Vec3, o: Vec3): Vec3 => [p[0] + o[0], p[1] + o[1], p[2] + o[2]];
  let last = off.map((o) => add(pts[0]!, o));
  for (let k = 1; k + 1 < n; k++) m.tri(mat, last[0]!, last[k + 1]!, last[k]!);
  for (let i = 1; i < pts.length; i++) {
    const d = dirs[i - 1]!, next = i < dirs.length ? dirs[i]! : d;
    const t = unit([d[0] + next[0], d[1] + next[1], d[2] + next[2]]), dt = dot(d, t);
    const cut = off.map((o): Vec3 => { const k = dot(o, t) / dt; return [o[0] - d[0] * k, o[1] - d[1] * k, o[2] - d[2] * k]; });
    const ring = cut.map((o) => add(pts[i]!, o));
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      m.quad(mat, last[k]!, last[j]!, ring[j]!, ring[k]!);
    }
    last = ring;
    off = cut.map((o): Vec3 => { const k = dot(o, next); return [o[0] - next[0] * k, o[1] - next[1] * k, o[2] - next[2] * k]; });
  }
  for (let k = 1; k + 1 < n; k++) m.tri(mat, last[0]!, last[k]!, last[k + 1]!);
}

/** The lower-case letters of "Cargo" and "Cokoliv Kamkoliv" as centre lines, a capital 1 high: width, lines. */
const GLYPHS: Record<string, { w: number; lines: ReadonlyArray<Table> }> = {
  C: { w: 0.62, lines: [[[0.6, 0.86], [0.46, 0.95], [0.24, 0.95], [0.07, 0.76], [0.07, 0.24], [0.24, 0.05], [0.46, 0.05], [0.6, 0.14]]] },
  K: { w: 0.58, lines: [[[0.07, 0], [0.07, 1]], [[0.52, 1], [0.1, 0.48]], [[0.22, 0.6], [0.55, 0]]] },
  a: { w: 0.52, lines: [[[0.08, 0.62], [0.32, 0.67], [0.45, 0.55], [0.45, 0]], [[0.45, 0.4], [0.18, 0.38], [0.07, 0.27], [0.07, 0.14], [0.18, 0.05], [0.32, 0.05], [0.45, 0.16]]] },
  r: { w: 0.36, lines: [[[0.07, 0], [0.07, 0.72]], [[0.07, 0.48], [0.2, 0.65], [0.36, 0.67]]] },
  g: { w: 0.52, lines: [[[0.45, 0.67], [0.2, 0.67], [0.07, 0.52], [0.07, 0.26], [0.2, 0.11], [0.45, 0.17]], [[0.45, 0.72], [0.45, -0.06], [0.33, -0.2], [0.08, -0.19]]] },
  o: { w: 0.54, lines: [[[0.19, 0.05], [0.35, 0.05], [0.47, 0.19], [0.47, 0.53], [0.35, 0.67], [0.19, 0.67], [0.07, 0.53], [0.07, 0.19], [0.19, 0.05]]] },
  k: { w: 0.48, lines: [[[0.07, 0], [0.07, 1]], [[0.44, 0.7], [0.1, 0.34]], [[0.18, 0.42], [0.46, 0]]] },
  l: { w: 0.14, lines: [[[0.07, 0], [0.07, 1]]] },
  i: { w: 0.14, lines: [[[0.07, 0], [0.07, 0.7]], [[0.07, 0.86], [0.07, 1]]] },
  v: { w: 0.48, lines: [[[0.04, 0.7], [0.24, 0.02], [0.44, 0.7]]] },
  m: { w: 0.8, lines: [[[0.07, 0], [0.07, 0.72]], [[0.07, 0.52], [0.24, 0.67], [0.38, 0.62], [0.4, 0.48], [0.4, 0]], [[0.4, 0.52], [0.57, 0.67], [0.71, 0.62], [0.73, 0.48], [0.73, 0]]] },
};

/** `word` on a surface, its capitals h high from the baseline v, starting at u and reading along `dir`; returns its width. */
function script(m: MeshBuilder, mat: string, at: Place, n: Vec3, word: string, u: number, v: number, dir: number, h: number, stretch = 1, weight = 0.13): number {
  const quads: Ring[] = [];
  let x = 0;
  for (const ch of word) {
    const g = GLYPHS[ch]!;
    for (const line of g.lines)
      for (let i = 1; i < line.length; i++) {
        const ax = (x + line[i - 1]![0] * stretch) * h, ay = line[i - 1]![1] * h, bx = (x + line[i]![0] * stretch) * h, by = line[i]![1] * h;
        const len = Math.hypot(bx - ax, by - ay), t = (weight * h) / 2;
        const ex = ((bx - ax) / len) * t, ey = ((by - ay) / len) * t;
        // bends overlap by a third of the stroke, which closes them
        const k = 0.35, x0 = ax - (i > 1 ? ex * k : 0), y0 = ay - (i > 1 ? ey * k : 0), x1 = bx + (i + 1 < line.length ? ex * k : 0), y1 = by + (i + 1 < line.length ? ey * k : 0);
        const q: Ring = [[x0 - ey, y0 + ex], [x0 + ey, y0 - ex], [x1 + ey, y1 - ex], [x1 - ey, y1 + ex]];
        quads.push(q.map(([p, w]): [number, number] => [u + dir * p, v + w]));
      }
    x += g.w * stretch + 0.12;
  }
  surfaceDecal(m, mat, at, n, quads, 0.008);
  return (x - 0.12) * h;
}

/** CD's emblem, h high and 1.74 h wide: the C with its serif and the D facing it, their strokes cut aslant. */
function emblem(m: MeshBuilder, at: Place, n: Vec3, u: number, v: number, dir: number, h: number, first: string, second: string): void {
  const put = (polys: ReadonlyArray<Table>): Ring[] => polys.map((q) => q.map(([p, w]): [number, number] => [u + dir * p * h, v + w * h]));
  surfaceDecal(m, first, at, n, put([
    [[0, 1], [0.14, 1], [0.14, 0.83], [0, 0.83]], [[0.14, 1], [0.955, 1], [0.87, 0.68], [0.14, 0.68]],
    [[0.14, 0.68], [0.455, 0.68], [0.455, 0.31], [0.14, 0.31]], [[0.14, 0.31], [0.82, 0.31], [0.77, 0], [0.14, 0]],
  ]), 0.011);
  surfaceDecal(m, second, at, n, put([
    [[1.06, 1], [1.74, 1], [1.74, 0.69], [0.98, 0.69]], [[1.42, 0.69], [1.74, 0.69], [1.74, 0.31], [1.42, 0.31]], [[0.97, 0.31], [1.74, 0.31], [1.74, 0], [0.89, 0]],
  ]), 0.011);
}

// ---------------------------------------------------------------------------
// The hoods

const hoodHw: Table = [[DECK, HOOD_HW], [CREASE, HOOD_HW], [HOOD_TOP, 0.72]];
/** How far the nose stands back from its tip by height, and where its bevelled corner meets the side. */
const noseBack: Table = [[DECK, 0], [CREASE, 0.08], [3.1, 0.11], [3.19, 0.2], [HOOD_TOP, 0.38]];
const cornerAt: Table = [[DECK, CORNER], [CREASE, CORNER], [HOOD_TOP, 6.96]];
/** The nose's plan across the hood's half width: a slight bow, then the bevel (setbacks as parts of the whole). */
const nosePlan: Table = [[0, 0], [0.3, 0.03], [0.6, 0.13], [0.8, 0.33], [1, 1]];

const LIGHT: Band[] = [[DECK, HOOD_TOP, "lightBlue"]];

/** A hood from `inner` (inside the cab) to the nose at end e. */
function hoodSpec(e: number, inner: number): ShellSpec {
  const half = (NOSE - e * inner) / 2, xc = e * (NOSE - half);
  const tip = (y: number) => half - lerpTable(noseBack, y);
  const hw = (y: number) => lerpTable(hoodHw, y);
  return {
    heights: [DECK, CREASE, 3.1, 3.19, HOOD_TOP],
    xc, tip, hw,
    endPlan: (y) => {
      const back = NOSE - lerpTable(noseBack, y) - lerpTable(cornerAt, y), w = hw(y);
      return nosePlan.map(([z, b]): [number, number] => [z * w, b * back]);
    },
    side: LIGHT, end: LIGHT, corner: "end", roof: "lightBlue", ends: [e],
  };
}
const SHORT = hoodSpec(1, 3.2);
const LONG = hoodSpec(-1, 2.6);

/** A strip round the hood (sides, slopes and roof), standing d off it: the joints between its sections. */
function hoodBand(m: MeshBuilder, sp: ShellSpec, mat: string, x0: number, x1: number, d: number): void {
  for (const s of [-1, 1]) {
    surfaceDecal(m, mat, onSide(sp, s), [0, 0, s], [rect(x0, DECK + 0.01, x1, CREASE)], d);
    surfaceDecal(m, mat, onSide(sp, s), [0, 0.7, s], [rect(x0, CREASE, x1, HOOD_TOP)], d);
  }
  const w = 0.72 + d, y = HOOD_TOP + d;
  face(m, mat, [[x0, y, -w], [x1, y, -w], [x1, y, w], [x0, y, w]], [0, 1, 0]);
}

/** A field of upright slots, dark on the hood's side. */
function slots(m: MeshBuilder, at: Place, n: Vec3, x0: number, x1: number, y0: number, y1: number): void {
  const q: Ring[] = [];
  const k = Math.max(3, Math.round((x1 - x0) / 0.06));
  for (let i = 0; i < k; i++) {
    const u = x0 + ((x1 - x0) * (i + 0.2)) / k;
    q.push(rect(u, y0, u + (0.55 * (x1 - x0)) / k, y1));
  }
  surfaceDecal(m, "slotBlue", at, n, q, 0.007);
}

/** A dark intake screen with thin bars across it. */
function mesh(m: MeshBuilder, at: Place, n: Vec3, x0: number, x1: number, y0: number, y1: number): void {
  surfaceDecal(m, "louvre", at, n, [rect(x0, y0, x1, y1)], 0.006);
  const q: Ring[] = [];
  for (let y = y0 + 0.05; y < y1 - 0.02; y += 0.07) q.push(rect(x0 + 0.02, y, x1 - 0.02, y + 0.012));
  surfaceDecal(m, "frameDark", at, n, q, 0.01);
}

/** The slotted vents in the hood's slope over the crease. */
function vents(m: MeshBuilder, sp: ShellSpec, s: number, xs: ReadonlyArray<readonly [number, number]>): void {
  const at = onSide(sp, s), n: Vec3 = [0, 0.7, s];
  surfaceDecal(m, "louvre", at, n, xs.map(([a, b]) => rect(a, 3.07, b, 3.2)), 0.008);
  const bars: Ring[] = [];
  for (const [a, b] of xs) {
    const k = Math.round((b - a) / 0.11);
    for (let i = 1; i < k; i++) bars.push(rect(a + ((b - a) * i) / k - 0.012, 3.07, a + ((b - a) * i) / k + 0.012, 3.2));
    bars.push(rect(a, 3.128, b, 3.142));
  }
  surfaceDecal(m, "lightBlue", at, n, bars, 0.012);
}

/** Door leaves: their seams, and dark hinges on the seams at `hinges`. */
function doors(m: MeshBuilder, at: Place, n: Vec3, xs: ReadonlyArray<readonly [number, number]>, hinges: readonly number[]): void {
  const q: Ring[] = [], w = 0.009, y0 = 1.67, y1 = 2.93;
  for (const [a, b] of xs) q.push(rect(a - w, y0, a + w, y1), rect(b - w, y0, b + w, y1), rect(a + w, y1 - w, b - w, y1 + w), rect(a + w, y0 - w, b - w, y0 + w));
  surfaceDecal(m, "seamBlue", at, n, q, 0.004);
  surfaceDecal(m, "black", at, n, hinges.flatMap((x) => [1.88, 2.7].map((y) => rect(x - 0.035, y - 0.055, x + 0.035, y + 0.055))), 0.012);
}

/** The yellow warning triangles. */
function warnings(m: MeshBuilder, at: Place, n: Vec3, us: readonly number[], y: number, h: number): void {
  surfaceDecal(m, "yellow", at, n, us.map((u): Ring => [[u - h * 0.58, y], [u + h * 0.58, y], [u, y + h]]), 0.007);
}

function hoods(m: MeshBuilder): void {
  m.scope("short hood", () => {
    shell(m, SHORT);
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        const at = onSide(SHORT, s), n: Vec3 = [0, 0, s];
        m.scope("vents", () => vents(m, SHORT, s, s > 0 ? [[4.92, 5.95], [6.03, 6.42], [6.48, 6.9]] : [[5.13, 5.76], [5.97, 6.39], [6.43, 6.87]]));
        if (s > 0) {
          m.scope("doors", () => doors(m, at, n, [[4.27, 4.66], [4.71, 5.53], [5.57, 5.97], [6.03, 6.91]], [5.97, 6.03, 6.91]));
          m.scope("louvres", () => { for (const [a, b] of [[5.58, 5.93], [6.09, 6.42], [6.54, 6.87]] as const) slots(m, at, n, a, b, 2.03, 2.42); });
        } else {
          m.scope("doors", () => doors(m, at, n, [[4.73, 4.98], [5.05, 5.94], [6.01, 6.47], [6.47, 6.93]], [5.98, 6.93]));
          m.scope("louvres", () => {
            for (const [a, b] of [[6.12, 6.4], [6.54, 6.86]] as const) slots(m, at, n, a, b, 2.02, 2.43);
            mesh(m, at, n, 5.07, 5.91, 1.75, 2.07);
          });
          // the cabinet next to the cab stands upright to the top on this side (744 113-2)
          m.scope("cabinet", () => block(m, "lightBlue", 4.0, 4.68, DECK, HOOD_TOP - 0.01, -HOOD_HW - 0.012, -0.7));
        }
        m.scope("warnings", () => warnings(m, s > 0 ? at : wallAt(s, HOOD_HW + 0.012), n, s > 0 ? [4.45, 5.25, 6.24] : [4.42], 2.71, 0.16));
        if (s < 0) m.scope("nose warnings", () => warnings(m, at, n, [5.5, 6.24], 2.71, 0.16));
        m.scope("handle", () => sideHandle(m, 1, s));
      });
    // the black bellows between the hood and the cab
    m.scope("cab joint", () => hoodBand(m, SHORT, "black", CAB_X[1] - 0.02, CAB_X[1] + 0.07, 0.02));
    m.scope("nose", () => nose(m, SHORT, 1));
  });
  m.scope("long hood", () => {
    shell(m, LONG);
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        const at = onSide(LONG, s), n: Vec3 = [0, 0, s];
        m.scope("vents", () => vents(m, LONG, s, [[0.72, 1.45], [-0.72, -0.36], [-2.5, -1.52], [-5.78, -5.1]]));
        m.scope("doors", () => doors(m, at, n, [[1.1, 1.64], [0.61, 1.1], [-0.4, 0.55], [-1.35, -0.45], [-2.3, -1.4], [-5.75, -5.16], [-6.63, -5.8], [-6.96, -6.63]], [0.58, -0.42, -1.37, -2.33, -5.16, -5.78]));
        m.scope("louvres", () => {
          for (const [a, b] of [[1.19, 1.53], [0.68, 1.03]] as const) slots(m, at, n, a, b, 1.86, 2.79);
          slots(m, at, n, -5.58, -5.22, 1.86, 2.81);
        });
        m.scope("intake", () => { mesh(m, at, n, -4.54, -3.23, 2.12, 2.79); mesh(m, at, n, -4.3, -3.46, 1.72, 2.1); });
        m.scope("warnings", () => warnings(m, at, n, [-0.1, -0.75, -1.2], 2.66, 0.13));
        m.scope("handle", () => sideHandle(m, -1, s));
      });
    m.scope("joints", () => {
      hoodBand(m, LONG, "frameDark", CAB_X[0] - 0.07, CAB_X[0] + 0.02, 0.02);
      for (const x of [-2.97, -4.73]) hoodBand(m, LONG, "frameDark", x - 0.035, x + 0.035, 0.012);
    });
    m.scope("nose", () => nose(m, LONG, -1));
  });
}

/** The upright grab rail beside the nose and the short bar under the vents. */
function sideHandle(m: MeshBuilder, e: number, s: number): void {
  const z = s * (HOOD_HW + 0.07);
  rail(m, [[e * 6.94, 2.8, s * HOOD_HW], [e * 7.0, 2.76, z], [e * 7.0, 2.05, z], [e * 6.94, 2.0, s * HOOD_HW]], 0.016);
  rail(m, [[e * 6.85, 2.985, s * (HOOD_HW + 0.03)], [e * 6.3, 2.985, s * (HOOD_HW + 0.03)]], 0.014);
}

/** A nose: the framed top lamp, the hatch with the emblem, the number, the shield standing on the platform, the horns. */
function nose(m: MeshBuilder, sp: ShellSpec, e: number): void {
  const at = onEnd(sp, e), n: Vec3 = [e, 0, 0];
  m.scope("top lamp", () => {
    surfacePanel(m, "railWhite", at, n, roundRect(-0.235, 0.235, 2.59, 2.97, 0.09, 2), -0.01, 0.01, [0]);
    surfacePanel(m, "seamBlue", at, n, roundRect(-0.205, 0.205, 2.62, 2.94, 0.075, 2), -0.01, 0.015, [0]);
    const x = NOSE - lerpTable(noseBack, 2.78);
    disc(m, "black", e, x + 0.005, x + 0.035, 0, 2.78, 0.125, 12);
    disc(m, "lampHead", e, x + 0.035, x + 0.045, 0, 2.78, 0.095, 12);
  });
  m.scope("hatch", () => {
    const w = 0.01, zs = [-0.42, -0.2576, 0, 0.2576, 0.42];
    const q: Ring[] = [rect(-0.42 - w, 1.63, -0.42 + w, 2.5), rect(0.42 - w, 1.63, 0.42 + w, 2.5)];
    for (let i = 1; i < zs.length; i++) q.push(rect(zs[i - 1]!, 2.52, zs[i]!, 2.54));
    surfaceDecal(m, "seamBlue", at, n, q, 0.005);
    // a seam along the crease, round the nose
    const k = nosePlan.map(([z]) => z * HOOD_HW);
    const seam: Ring[] = [];
    for (const s of [-1, 1]) for (let i = 1; i < k.length; i++) seam.push(rect(s * k[i - 1]!, CREASE - 0.014, s * k[i]!, CREASE - 0.002));
    surfaceDecal(m, "seamBlue", at, n, seam, 0.005);
    m.scope("emblem", () => emblem(m, at, n, e * 0.25, 2.2, -e, 0.28, "navy", "white"));
  });
  m.scope("number", () => {
    // on the brow over the crease, left of the lamp as one reads it
    const h = 0.085, w = wordWidth(CD744_NUMBER, h, { weight: 0.17 });
    m.facets("white", letters(CD744_NUMBER, 0, 0, h, false, { weight: 0.17 }).map(([u, v]) => at(e * (0.24 + w - u), 3.045 + v * 0.95, 0.012)), n);
  });
  m.scope("shield", () => {
    // the dark plate over the coupling: two narrow top corners, a yellow edge
    const b = 0.04, x = (y: number) => 7.8 - (y - 1.55) * 0.1;
    const f: Table = [[-0.21, 2.1], [0.21, 2.1], [0.3, 1.92], [0.3, 1.52], [-0.3, 1.52], [-0.3, 1.92]];
    m.slab("frameDark", f.map(([z, y]): Vec3 => [e * x(y), y, z]), [-e * b, 0, 0]);
    face(m, "yellow", ([[-0.17, 2.085], [0.17, 2.085], [0.17, 2.055], [-0.17, 2.055]] as const).map(([z, y]): Vec3 => [e * (x(y) + 0.004), y, z]), [e, 0, 0]);
  });
  m.scope("horns", () => {
    const y = HOOD_TOP + 0.095;
    const [a, b] = span(e * 6.6, e * 7.0);
    block(m, "lightBlue", a, b, HOOD_TOP - 0.01, HOOD_TOP + 0.05, -0.48, 0.05);
    for (const [z, x0, x1, r] of [[-0.4, 6.64, 7.11, 0.085], [-0.08, 6.64, 6.94, 0.065]] as const) {
      const f = e > 0 ? 0.1 : 0, [p, q] = [e * (x0 + f), e * (x1 + f)];
      m.sweep("black", "x", ngon(8, 0.025, 0, z, y), p, ngon(8, 0.035, 0, z, y), q - e * 0.14, false);
      m.sweep("black", "x", ngon(8, 0.035, 0, z, y), q - e * 0.14, ngon(8, r, 0, z, y), q);
    }
    disc(m, "black", e, 6.6, 6.74, -0.24, y, 0.06, 8);
  });
}

/** A round disc across x at end e, from |x| = a to b. */
function disc(m: MeshBuilder, mat: string, e: number, a: number, b: number, z: number, y: number, r: number, n: number): void {
  const [p, q] = span(e * a, e * b), g = ngon(n, r, 0, z, y);
  m.sweep(mat, "x", g, p, g, q);
}

// ---------------------------------------------------------------------------
// The cab

const cabHw: Table = [[CAB_FOOT, 1.44], [WAIST, 1.44], [EAVE, 1.045]];
const CAB_BANDS: Band[] = [[CAB_FOOT, EAVE, "navy"]];
/** How far up the leaning part y is (0 at the waist, 1 at the eave). */
const lean = (y: number): number => Math.max(0, Math.min(1, (y - WAIST) / (EAVE - WAIST)));
/** Where the end's flat middle bends back to the corner. */
const bend = (y: number): number => 1.0 - 0.25 * lean(y);
/** The cab: its ends lean out 0.14 m over the waist, the corners stay upright, so each end bends round to them. */
const CAB: ShellSpec = {
  heights: [CAB_FOOT, WAIST, EAVE],
  xc: (CAB_X[0] + CAB_X[1]) / 2,
  tip: (y) => (CAB_X[1] - CAB_X[0]) / 2 + 0.14 * lean(y),
  hw: (y) => lerpTable(cabHw, y),
  endPlan: (y) => [[0, 0], [bend(y), 0], [lerpTable(cabHw, y), 0.13 * lean(y)]],
  side: CAB_BANDS, end: CAB_BANDS, corner: "end", roof: "navy",
};
/** The three side panes: x at their foot (2.99 m) and head (3.80 m), front to rear on both sides (744 113-2). */
const PANES = [[3.82, 3.22, 3.815, 3.23], [3.15, 2.58, 3.17, 2.6], [2.49, 1.94, 2.5, 1.84]] as const;
const PANE_Y = [2.99, 3.79] as const;

function cab(m: MeshBuilder): void {
  m.scope("shell", () => shell(m, CAB));
  m.scope("floor", () => block(m, "frameGrey", CAB_X[0] + 0.01, CAB_X[1] - 0.01, 1.55, CAB_FOOT + 0.01, -1.42, 1.42));
  m.scope("roof", () => cabRoof(m));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const at = onSide(CAB, s), n: Vec3 = [0, 0, s];
      for (let i = 0; i < PANES.length; i++)
        m.scope(`window ${i + 1}`, () => {
          const [a0, b0, a1, b1] = PANES[i]!, [y0, y1] = PANE_Y;
          m.scope("frame", () => surfaceDecal(m, "frameDark", at, n, [[[b0, y0], [a0, y0], [a1, y1], [b1, y1]]], 0.006));
          const g = 0.028;
          m.scope("glass", () => surfaceDecal(m, "glass", at, n, [[[b0 + g, y0 + g], [a0 - g, y0 + g], [a1 - g, y1 - g], [b1 + g, y1 - g]]], 0.012));
        });
      // the two sun shades' guide rods between the panes
      m.scope("rods", () => { for (const x of [3.19, 2.545]) m.rod("black", at(x, 2.9, 0.02), at(x, 3.82, 0.03), 0.013, 4); });
      // the emblem and "Cargo", read toward the front on the right side and toward the rear on the left
      m.scope("emblem", () => {
        const u = s > 0 ? CAB_X[0] + 0.29 : CAB_X[1] - 0.29;
        emblem(m, at, n, u, 2.285, s, 0.345, "white", "textBlue");
        script(m, "textBlue", at, n, "Cargo", u + s * 0.71, 2.335, s, 0.26, 1.08, 0.19);
      });
      // the grey board under the navy sheet, with the vehicle's number
      m.scope("number board", () => {
        const w = wallAt(s, 1.445);
        surfacePanel(m, "frameGrey", w, n, rect(1.78, 1.5, 3.93, CAB_FOOT), -0.05, 0.088);
        const text = "CZ-CDC 92 54 2 " + CD744_NUMBER, h = 0.12, st = { width: 0.5, weight: 0.17, gap: 0.12 };
        const u = s > 0 ? 2.17 : 3.62;
        m.facets("white", letters(text, 0, 1.56, h, false, st).map(([p, v]) => w(u + s * p, v, 0.094)), n);
      });
    });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const at = onEnd(CAB, e), n: Vec3 = [e, 0, 0];
      // the windscreen fills one half of the end and runs round to the corner; the walkway's door has the other half
      const scr = (g: number): Ring[] => [
        [[-0.4 + g, 2.98 + g], [bend(2.98 + g), 2.98 + g], [bend(3.8 - g), 3.8 - g], [-0.4 + g, 3.8 - g]],
        [[bend(3.06 + g), 3.06 + g], [1.31 - g, 3.14 + g], [1.03 - g, 3.76 - g], [bend(3.79 - g), 3.79 - g]],
      ];
      const door: Ring[] = [[[-1.4, 1.8], [-0.44, 1.8], [-0.44, WAIST], [-1.4, WAIST]], [[-1.0, WAIST], [-0.44, WAIST], [-0.44, 3.74], [-bend(3.74), 3.74]], [[-1.4, WAIST], [-1.0, WAIST], [-bend(3.74), 3.74], [-1.05, 3.74]]];
      const pane: Ring[] = [[[-1.27, 2.42], [-0.6, 2.42], [-0.6, WAIST], [-1.27, WAIST]], [[-1.0, WAIST], [-0.6, WAIST], [-0.6, 3.62], [-bend(3.62), 3.62]], [[-1.27, WAIST], [-1.0, WAIST], [-bend(3.62), 3.62], [-0.98, 3.62]]];
      const turn = (r: Ring[]): Ring[] => r.map((q) => q.map(([z, y]): [number, number] => [e * z, y]));
      m.scope("windscreen", () => {
        m.scope("rubber", () => surfaceDecal(m, "rubber", at, n, turn(scr(0)), 0.006));
        m.scope("glass", () => surfaceDecal(m, "glass", at, n, turn(scr(0.025)), 0.012));
        m.rod("black", at(e * 0.2, 3.8, 0.03), at(e * 0.62, 3.3, 0.03), 0.012, 4);
      });
      m.scope("door", () => {
        m.scope("seam", () => surfaceDecal(m, "roofNavy", at, n, turn(door), 0.005));
        m.scope("rubber", () => surfaceDecal(m, "rubber", at, n, turn(pane), 0.01));
        m.scope("glass", () => surfaceDecal(m, "glass", at, n, turn(pane.map((q) => shrink(q, 0.02))), 0.016));
      });
      m.scope("corner rail", () => rail(m, [at(e * 0.72, 3.83, 0.03), at(e * 0.84, 3.76, 0.07), at(e * 1.24, 3.2, 0.09), at(e * 1.33, 3.1, 0.07), at(e * 1.36, 3.08, 0.0)], 0.018));
      m.scope("wall steps", () => {
        for (const y of [1.93, 2.31, 2.76]) {
          const [a, b] = span(e * (CAB_X[e > 0 ? 1 : 0] * e - 0.01), e * (CAB_X[e > 0 ? 1 : 0] * e + 0.06));
          block(m, "pipeGrey", a, b, y, y + 0.17, ...side(e, 1.06, 1.27));
        }
        surfaceDecal(m, "yellow", at, n, [rect(e * 1.04, 2.955, e * 1.3, 2.99)], 0.01);
      });
    });
}

/** A ring drawn in towards its middle by about g. */
function shrink(q: Ring, g: number): Ring {
  const u = q.reduce((a, p) => a + p[0], 0) / q.length, v = q.reduce((a, p) => a + p[1], 0) / q.length;
  return q.map(([a, b]): [number, number] => [a + Math.sign(u - a) * Math.min(g, Math.abs(u - a)), b + Math.sign(v - b) * Math.min(g, Math.abs(v - b))]);
}

/** The roof: a thin hood drawn out into a visor over each end and over the panes, the white air conditioner, the aerials. */
function cabRoof(m: MeshBuilder): void {
  const xc = 2.88;
  const oval = (l: number, w: number, k: number, j: number): Ring => upward([[xc + l, -w + j], [xc + l, w - j], [xc + l - k, w], [xc - l + k, w], [xc - l, w - j], [xc - l, -w + j], [xc - l + k, -w], [xc + l - k, -w]]);
  const under = oval(1.5, 1.11, 0.36, 0.3), mid = oval(1.13, 1.0, 0.25, 0.2), top = oval(0.95, 0.72, 0.2, 0.15);
  m.cap("roofNavy", under, 3.845, false);
  m.loft("roofNavy", under, 3.845, under, 3.885, false);
  m.loft("roofNavy", under, 3.885, mid, 3.98, false);
  m.loft("roofNavy", mid, 3.98, top, 4.03, true);
  m.scope("air conditioning", () => {
    const at = (l: number, w: number): Ring => upward([[3.22 + l, -w + 0.12], [3.22 + l, w - 0.12], [3.22 + l - 0.12, w], [3.22 - l + 0.12, w], [3.22 - l, w - 0.12], [3.22 - l, -w + 0.12], [3.22 - l + 0.12, -w], [3.22 + l - 0.12, -w]]);
    m.loft("acUnit", at(0.6, 0.52), 4.02, at(0.56, 0.48), 4.14, false);
    m.loft("acUnit", at(0.56, 0.48), 4.14, at(0.44, 0.36), 4.23, true);
    // its dark intake faces the front
    face(m, "louvre", [[3.818, 4.05, -0.33], [3.818, 4.05, 0.33], [3.788, 4.132, 0.33], [3.788, 4.132, -0.33]], [1, 0.3, 0]);
  });
  m.scope("aerials", () => {
    m.prism("navy", ngon(6, 0.035, 0, 4.2, -0.4), 3.9, 4.24);
    m.prism("navy", ngon(6, 0.02, 0, 1.6, 0.38), 3.92, 4.22);
  });
}

// ---------------------------------------------------------------------------
// The guards on the walkway's edge

/** An opening of a guard at height row [y0, y1]: the x of its two edges there. */
type Edge = (y: number) => number;

/**
 * A guard: a navy sheet with a white-edged ladder of cut-outs, one plate seen from both sides. `edges` lists its
 * boundaries along x in order with the paint between them in the cut-outs' rows: the sheet's edge, the white
 * frame's, then opening edges in pairs, the white frame's and the sheet's far edge.
 */
function guard(m: MeshBuilder, s: number, sheet: readonly [Edge, Edge], white: readonly [Edge, Edge], holes: ReadonlyArray<readonly [Edge, Edge]>): void {
  const zo = s * GUARD_Z, zi = s * (GUARD_Z - 0.0005);
  const cell = (mat: string, a: Edge, b: Edge, y0: number, y1: number) => {
    if (Math.abs(a(y0) - b(y0)) < 1e-6 && Math.abs(a(y1) - b(y1)) < 1e-6) return;
    for (const [z, k] of [[zo, s], [zi, -s]] as const) face(m, mat, [[a(y0), y0, z], [b(y0), y0, z], [b(y1), y1, z], [a(y1), y1, z]], [0, 0, k]);
  };
  const rows: ReadonlyArray<readonly [number, number, "navy" | "white" | "open"]> = [
    [DECK, 1.78, "navy"], [1.78, 1.84, "white"], [1.84, 1.885, "open"], [1.885, 2.015, "open"], [2.015, 2.06, "open"],
    [2.06, 2.205, "white"], [2.205, 2.25, "open"], [2.25, 2.385, "open"], [2.385, 2.43, "open"], [2.43, 2.5, "white"], [2.5, GUARD_TOP, "navy"],
  ];
  // the openings' corners are cut by 0.045 m where they meet a white upright
  const cut = (y: number): number => (([1.84, 2.06, 2.205, 2.43].some((k) => Math.abs(k - y) < 1e-6)) ? 0.045 : 0);
  const dir = Math.sign(sheet[1](DECK) - sheet[0](DECK));
  for (const [y0, y1, kind] of rows) {
    if (kind === "navy") { cell("navy", sheet[0], sheet[1], y0, y1); continue; }
    cell("navy", sheet[0], white[0], y0, y1);
    cell("navy", white[1], sheet[1], y0, y1);
    if (kind === "white") { cell("white", white[0], white[1], y0, y1); continue; }
    let from: Edge = white[0];
    for (const [a, b] of holes) {
      const open = Math.abs(a(2) - white[0](2)) < 1e-6;
      const lo: Edge = (y) => a(y) + (open ? 0 : dir * cut(y)), hi: Edge = (y) => b(y) - dir * cut(y);
      cell("white", from, lo, y0, y1);
      from = hi;
    }
    cell("white", from, white[1], y0, y1);
  }
  // the sheet's edge all round
  for (const [k, n] of [[0, -dir], [1, dir]] as const) {
    const q = sheet[k]!;
    face(m, "navy", [[q(DECK), DECK, zi], [q(DECK), DECK, zo], [q(GUARD_TOP), GUARD_TOP, zo], [q(GUARD_TOP), GUARD_TOP, zi]], [n, 0, 0]);
  }
  face(m, "navy", [[sheet[0](GUARD_TOP), GUARD_TOP, zi], [sheet[1](GUARD_TOP), GUARD_TOP, zi], [sheet[1](GUARD_TOP), GUARD_TOP, zo], [sheet[0](GUARD_TOP), GUARD_TOP, zo]], [0, 1, 0]);
}

/** An edge at x0 at the deck, leaning to x1 at the guard's top. */
const edge = (x0: number, x1: number): Edge => (y) => x0 + ((x1 - x0) * (y - DECK)) / (GUARD_TOP - DECK);

function guards(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const at = wallAt(s, GUARD_Z), n: Vec3 = [0, 0, s], z = s * (GUARD_Z - 0.004);
      m.scope("front guard", () => guard(m, s, [edge(4.18, 4.18), edge(5.92, 5.76)], [edge(4.18, 4.18), edge(5.82, 5.67)], [[edge(4.18, 4.18), edge(5.75, 5.6)]]));
      m.scope("cab guard", () => guard(m, s, [edge(1.6, 1.6), edge(-2.14, -2.14)], [edge(1.6, 1.6), edge(-2.09, -2.09)], [[edge(1.6, 1.6), edge(0.62, 0.44)], [edge(0.29, 0.11), edge(-2.02, -2.02)]]));
      m.scope("rear guard", () => guard(m, s, [edge(-2.24, -2.24), edge(-5.9, -5.73)], [edge(-2.32, -2.32), edge(-5.8, -5.64)], [[edge(-2.385, -2.385), edge(-3.76, -3.94)], [edge(-4.09, -4.27), edge(-5.73, -5.58)]]));
      m.scope("slogan", () => {
        for (const x of [0.43, -4.0]) {
          const u = x - s * 0.68;
          const w = script(m, "textBlue", at, n, "Cokoliv", u, 1.635, s, 0.125, 1.35, 0.12);
          script(m, "white", at, n, "Kamkoliv", u + s * (w + 0.06), 1.635, s, 0.125, 1.35, 0.12);
        }
      });
      m.scope("handrails", () => {
        // ahead of the cab: a loop at the cab, along the guard's top, down to the ladder and its foot
        rail(m, [[4.2, 1.79, z], [4.06, 1.82, z], [4.03, 1.88, z], [4.03, 2.6, z], [4.09, RAIL_TOP, z], [6.03, RAIL_TOP, z], [6.1, 2.65, z], [6.44, 2.22, z], [6.47, 2.14, z], [6.47, 1.02, s * GUARD_Z]]);
        rail(m, [[4.2, 1.56, z], [4.2, RAIL_TOP, z]]);
        rail(m, [[5.935, 1.58, z], [5.76, RAIL_TOP, z]]);
        rail(m, [[5.845, 2.14, z], [6.1, 2.14, z], [6.47, 1.68, z]], 0.017);
        // behind the cab: over both guards, down to the rear ladder
        rail(m, [[1.6, 1.56, z], [1.6, 2.62, z], [1.52, RAIL_TOP, z], [-2.05, RAIL_TOP, z], [-2.14, 2.62, z], [-2.14, 1.56, z]]);
        rail(m, [[-2.24, 1.56, z], [-2.24, 2.62, z], [-2.33, RAIL_TOP, z], [-6.0, RAIL_TOP, z], [-6.08, 2.65, z], [-6.44, 2.22, z], [-6.47, 2.14, z], [-6.47, 1.02, s * GUARD_Z]]);
        rail(m, [[-5.915, 1.58, z], [-5.74, RAIL_TOP, z]]);
        rail(m, [[-5.825, 2.14, z], [-6.1, 2.14, z], [-6.47, 1.68, z]], 0.017);
        for (const x of [0.2, -4.0]) rail(m, [[x, GUARD_TOP - 0.01, z], [x, RAIL_TOP, z]], 0.016);
      });
    });
}

// ---------------------------------------------------------------------------
// The ends

/** A lamp unit's outline (|z|, y): the thin inner tip, the crest, the outer end (744 111-6, 744 110-8). */
const UNIT: Table = [[0.64, 1.71], [0.82, 1.79], [1.03, 1.875], [1.2, 1.91], [1.42, 1.905], [1.47, 1.8], [1.38, 1.56], [1.2, 1.535], [0.98, 1.545], [0.71, 1.62]];
/** How far forward the unit's face stands by |z|: nearly flat, a little back at the platform's corner. */
const unitX: Table = [[0.64, 7.86], [0.95, 7.95], [1.2, 7.95], [1.38, 7.91], [1.47, 7.86]];

function lampUnits(m: MeshBuilder, e: number): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right unit" : "left unit", () => {
      const cz = 1.06, cy = 1.71;
      const ring = (k: number, dx: number): Vec3[] => UNIT.map(([z, y]): Vec3 => { const zz = cz + (z - cz) * k; return [e * (lerpTable(unitX, zz) + dx), cy + (y - cy) * k, s * zz]; });
      const f = ring(0.84, 0.0), r = ring(1, -0.05), q = ring(0.97, 0);
      const back = q.map((p): Vec3 => [e * (Math.abs(p[2]) > 1.3 ? 7.83 : Math.abs(p[2]) > 1.1 ? 7.74 : 7.64), p[1], p[2]]);
      const c0: Vec3 = [e * 7.84, cy, s * 1.08];
      const out = (mat: string, p: Vec3[]) => {
        const g: Vec3 = [0, 0, 0];
        for (const v of p) for (let i = 0; i < 3; i++) g[i] = g[i]! + v[i]! / p.length;
        face(m, mat, p, [g[0] - c0[0], g[1] - c0[1], g[2] - c0[2]]);
      };
      const mid: Vec3 = [e * 7.95, cy, s * cz];
      for (let i = 0; i < f.length; i++) {
        const j = (i + 1) % f.length;
        out("pod", [mid, f[i]!, f[j]!]);
        out("pod", [f[i]!, f[j]!, r[j]!, r[i]!]);
        out("pod", [r[i]!, r[j]!, back[j]!, back[i]!]);
      }
      face(m, "pod", back, [-e, 0, 0]);
      disc(m, "black", e, 7.93, 7.972, s * cz, cy, 0.122, 14);
      disc(m, "lampHead", e, 7.972, 7.984, s * cz, cy, 0.092, 14);
      // the two marker bars toward the tip
      const bar = (mat: string, y0: number, y1: number, a: number, b: number) =>
        face(m, mat, [[e * 7.958, y0, s * a], [e * 7.958, y0, s * b], [e * 7.958, y1, s * b], [e * 7.946, y1, s * (a + 0.03)]], [e, 0, 0]);
      bar("lampRed", 1.722, 1.752, 0.76, 0.925);
      bar("pipeGrey", 1.665, 1.698, 0.74, 0.925);
    });
}

/** The plough's section: |x| and y from its upper edge down to the lip, a hollow blade. */
const BLADE: Table = [[7.62, 0.7], [7.565, 0.6], [7.56, 0.5], [7.6, 0.42]];
const LIP: Table = [[7.6, 0.42], [7.68, 0.2]];
/** The blade bows: how far its ends stand behind its middle. */
const BOW = 0.17;

function plough(m: MeshBuilder, e: number): void {
  // half widths by height: rounded at the top corner, cut aslant below
  const w = (y: number): number => lerpTable([[0.2, 1.12], [0.42, 1.36], [0.6, 1.42], [0.7, 1.36]], y);
  const cuts = [-1, -0.4, 0.4, 1];
  const at = (x: number, y: number, k: number, d: number): Vec3 => [e * (x + d - BOW * (Math.abs(k) < 1 ? 0.12 : 1)), y, k * w(y)];
  const run = (mat: string, t: Table) => {
    for (let i = 1; i < t.length; i++)
      for (let j = 1; j < cuts.length; j++) {
        const [xa, ya] = t[i - 1]!, [xb, yb] = t[i]!, p = cuts[j - 1]!, q = cuts[j]!;
        for (const [d, n] of [[0, 1], [-0.0005, -1]] as const) face(m, mat, [at(xa, ya, p, d), at(xa, ya, q, d), at(xb, yb, q, d), at(xb, yb, p, d)], [n * e, n * 0.3, 0]);
      }
  };
  run("frameGrey", BLADE);
  run("yellow", LIP);
  // its two carriers up to the beam
  const [a, b] = span(e * 7.3, e * 7.47);
  for (const s of [-1, 1]) block(m, "recess", a, b, 0.42, 0.8, ...side(s, 0.5, 0.62));
}

function end(m: MeshBuilder, e: number): void {
  m.scope("platform", () => {
    // the platform's edge, the dark hollow under it, the beam
    const [a, b] = span(e * 7.03, e * 7.6);
    block(m, "frameGrey", a, b, 1.49, DECK, -1.4, 1.4);
    const [c0, c1] = span(e * 6.4, e * 7.34);
    block(m, "recess", c0, c1, 0.75, 1.5, -0.98, 0.98);
    block(m, "recess", ...span(e * 6.03, e * 6.41), 1.0, 1.51, -0.98, 0.98);
    block(m, "recess", ...span(e * 7.06, e * 7.29), 0.78, 1.49, -1.4, 1.4);
    const [d0, d1] = span(e * 7.3, e * 7.58);
    for (const s of [-1, 1]) block(m, "frameDark", d0, d1, 1.36, 1.41, ...side(s, 0.36, 1.38));
    for (const s of [-1, 1]) for (const z of [0.42, 0.72, 1.02, 1.3]) block(m, "recess", d0, d1, 1.41, 1.49, ...side(s, z, z + 0.05));
    for (const s of [-1, 1]) {
      block(m, "recess", ...span(e * 7.3, e * 7.55), 0.76, 1.3, ...side(s, 0.62, 1.2));
      block(m, "frameDark", ...span(e * 7.55, e * 7.6), 0.8, 1.27, ...side(s, 0.66, 1.16));
    }
    block(m, "recess", ...span(e * 7.3, e * 7.52), 0.8, 1.2, -0.4, 0.4);
  });
  m.scope("side plates", () => {
    // the frame's end beside the ladder, notched under the platform, and the bracket on it
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 1.4, FRAME_HW);
      plateOf(m, "frameGrey", ([[7.05, 0.74, DECK - 0.01], [7.38, 0.74, DECK - 0.01], [7.4, 1.1, DECK - 0.01], [7.5, 1.28, DECK - 0.01], [7.6, 1.36, DECK - 0.01]] as const).map(([x, l, h]): Station => [e * x, l, h]), z0, z1);
      const [p0, p1] = side(s, FRAME_HW - 0.012, FRAME_HW + 0.025);
      plateOf(m, "frameLight", ([[7.07, 0.72, 1.1], [7.16, 0.7, 1.1], [7.36, 0.72, 0.93]] as const).map(([x, l, h]): Station => [e * x, l, h]), p0, p1);
      sweepZ(m, "frameDark", ngon(8, 0.045, 0, e * 7.24, 0.88), side(s, FRAME_HW + 0.025, FRAME_HW + 0.03));
    }
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * 0.895, y = 1.03;
        disc(m, "pod", e, 7.6, 7.93, z, y, 0.135, 12);
        disc(m, "gearLight", e, 7.93, 8.15, z, y, 0.105, 12);
        const [a, b] = span(e * (BUFFERS - 0.05), e * BUFFERS);
        const h = roundRect(z - 0.295, z + 0.295, y - 0.185, y + 0.185, 0.06, 1);
        m.sweep("frameLight", "x", h, a, h, b);
        // the shunter's yellow grip under it
        rail(m, [[e * 7.62, 0.8, z + 0.17], [e * 7.86, 0.79, z + 0.15], [e * 7.86, 0.79, z - 0.15], [e * 7.62, 0.8, z - 0.17]], 0.016, "yellow", 4);
      });
  });
  m.scope("coupling", () => {
    const [a, b] = span(e * 7.5, e * 7.93);
    block(m, "recess", a, b, 0.97, 1.1, -0.07, 0.07);
    block(m, "gearGrey", ...span(e * 7.93, e * 8.0), 0.93, 1.15, -0.05, 0.05);
    for (const z of [-0.09, 0.09]) m.rod("gearGrey", [e * 7.9, 1.03, z], [e * 7.93, 0.55, z * 0.8], 0.018, 5);
    block(m, "gearGrey", ...span(e * 7.89, e * 7.96), 0.5, 0.56, -0.12, 0.12);
    for (const s of [-1, 1])
      for (const [z, tap] of [[0.24, "hoseRed"], [0.4, "yellow"]] as const) {
        block(m, tap, ...span(e * 7.52, e * 7.62), 1.12, 1.2, s * z - 0.03, s * z + 0.03);
        rail(m, [[e * 7.6, 1.14, s * z], [e * 7.78, 1.0, s * z], [e * 7.86, 0.7, s * z], [e * 7.82, 0.48, s * (z - 0.05)], [e * 7.8, 0.4, s * (z - 0.09)]], 0.024, "black", 4);
        block(m, "hoseRed", ...span(e * 7.76, e * 7.84), 0.35, 0.41, s * (z - 0.09) - 0.035, s * (z - 0.09) + 0.035);
      }
  });
  m.scope("plough", () => plough(m, e));
  m.scope("railings", () => {
    // the lower rail runs from the ladder round the corner, bends up before the shield into the top rail across the end
    for (const s of [-1, 1]) {
      const x = (y: number) => e * (7.76 + (y - 1.8) * 0.24);
      rail(m, [[e * 7.08, 1.06, s * GUARD_Z], [e * 7.08, 2.08, s * 1.47], [e * 7.15, 2.15, s * 1.46], [e * 7.72, 2.15, s * 1.42], [x(2.15), 2.15, s * 1.32], [x(2.15), 2.15, s * 0.42], [x(2.22), 2.22, s * 0.37], [x(RAIL_TOP), RAIL_TOP, s * 0.34]]);
      rail(m, [[e * 7.21, 2.15, s * 1.46], [e * 7.34, 2.51, s * 1.45], [e * 7.42, 2.55, s * 1.44], [e * 7.82, 2.55, s * 1.4], [x(2.55), 2.55, s * 1.22]], 0.019);
      rail(m, [[x(1.85), 1.85, s * 1.27], [x(2.55), 2.55, s * 1.22], [x(2.66), 2.66, s * 1.15], [x(RAIL_TOP), RAIL_TOP, s * 1.07], [x(RAIL_TOP), RAIL_TOP, 0]]);
      rail(m, [[x(1.8), 1.8, s * 0.81], [x(RAIL_TOP), RAIL_TOP, s * 0.8]], 0.019);
      block(m, "railWhite", ...span(x(2.6) + e * 0.02, x(2.6) + e * 0.06), 2.57, 2.7, ...side(s, 0.36, 0.5));
    }
  });
  m.scope("lamp units", () => lampUnits(m, e));
}

// ---------------------------------------------------------------------------
// The frame

/** The frame's lower edge, middle to end: deep between the bogies, up over each bogie and once more over its spring. */
const SILL: readonly Station[] = [[0, 1.0, DECK - 0.02], [2.28, 1.0, DECK - 0.02], [2.58, 1.19, DECK - 0.02], [3.62, 1.19, DECK - 0.02], [3.78, 1.31, DECK - 0.02], [4.62, 1.31, DECK - 0.02], [4.78, 1.19, DECK - 0.02], [6.04, 1.19, DECK - 0.02]];
/** The slanting plate from the walkway's end down to the ladder. */
const SLANT: readonly Station[] = [[6.04, 1.19, 1.555], [6.12, 1.17, 1.41], [6.36, 0.81, 1.01], [6.47, 0.81, 0.83]];
const TREADS = [[0.54, 1.48], [0.84, 1.48], [1.09, 1.36], [1.335, 1.22]] as const;

function frame(m: MeshBuilder): void {
  m.scope("sills", () => {
    const mirror = (st: readonly Station[]): Station[] => [...st.map(([x, l, h]): Station => [-x, l, h]), ...st.filter(([x]) => x > 0)];
    plateOf(m, "frameGrey", mirror(SILL), -FRAME_HW, FRAME_HW, false);
    for (const e of [-1, 1]) for (const s of [-1, 1]) plateOf(m, "frameGrey", SLANT.map(([x, l, h]): Station => [e * x, l, h]), ...side(s, 1.42, FRAME_HW));
  });
  m.scope("deck", () => {
    // the walkways' chequer plate, its edge a lighter lip; narrowed beside the ladders
    block(m, "frameLight", -6.06, 6.06, DECK - 0.085, DECK, -FRAME_HW - 0.02, FRAME_HW + 0.02);
    for (const e of [-1, 1]) {
      block(m, "frameLight", ...span(e * 6.04, e * 7.05), DECK - 0.085, DECK - 0.002, -1.06, 1.06);
      for (const s of [-1, 1]) block(m, "yellow", ...span(e * 6.0, e * 7.04), DECK - 0.07, DECK + 0.006, ...side(s, 1.04, 1.075));
    }
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right fittings" : "left fittings", () => {
      const at = wallAt(s, FRAME_HW), n: Vec3 = [0, 0, s];
      // the lids along the frame, the round load marks over the bogies' springs
      const lid = (a: number, b: number, y0: number, y1: number) => surfacePanel(m, a > 4.5 && s < 0 ? "recess" : "frameLid", at, n, rect(a, y0, b, y1), -0.01, 0.012);
      for (const [a, b] of [[4.86, 5.9], [2.68, 3.55], [-3.55, -2.62], [-5.9, -4.86]] as const) lid(a, b, 1.225, 1.455);
      for (const e of [-1, 1]) sweepZ(m, "frameLight", ngon(14, 0.105, 0, e * PIVOT, 1.41), side(s, FRAME_HW + 0.02, FRAME_HW + 0.05));
      if (s < 0) {
        // the left side's louvred lid behind the cab (744 113-2)
        lid(0.98, 1.92, 1.02, 1.43);
        const q: Ring[] = [];
        for (let i = 0; i < 6; i++) for (let k = 0; k < 8; k++) if (!(k > 4 && i % 5 === 0)) q.push(rect(1.04 + i * 0.15, 1.07 + k * 0.04, 1.15 + i * 0.15, 1.085 + k * 0.04));
        surfaceDecal(m, "pipeGrey", at, n, q, 0.016);
        lid(0.42, 0.88, 1.03, 1.4);
      } else lid(0.4, 1.9, 1.03, 1.44);
      warnings(m, at, n, [s > 0 ? 1.55 : 2.9], 1.27, 0.13);
      // the small white label fields
      surfaceDecal(m, "white", at, n, [rect(6.0, 1.27, 6.07, 1.34), rect(2.34, 1.1, 2.43, 1.18), rect(2.1, 1.22, 2.42, 1.29), rect(-6.02, 1.27, -5.95, 1.34), rect(-2.5, 1.22, -2.42, 1.3), rect(-4.98, 1.34, -5.3, 1.37), rect(-3.2, 1.34, -2.9, 1.37)].map((r) => r), 0.015);
    });
  m.scope("ladders", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1])
        m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          const [a, b] = span(e * 6.5, e * 7.03);
          for (const [y, z] of TREADS) {
            block(m, "gearGrey", a, b, y - 0.035, y, ...side(s, z - 0.24, z - 0.02));
            block(m, "yellow", a, b, y - 0.04, y + 0.004, ...side(s, z - 0.02, z + 0.008));
          }
          // the dark back of the recess and the two stringers down to the lowest tread
          block(m, "frameGrey", a, b, 0.84, DECK - 0.09, ...side(s, 0.99, 1.03));
          for (const [p, q] of [[6.47, 6.5], [7.03, 7.06]] as const) block(m, "frameGrey", ...span(e * p, e * q), 0.5, p < 7 ? 1.0 : 0.95, ...side(s, 1.22, 1.485));
        });
  });
  m.scope("fuel tank", () => {
    // the 4,200 l tank hung low between the bogies: a wide shoulder, the underside drawn in
    const q: Ring = [[-1.22, 0.3], [1.22, 0.3], [1.46, 0.58], [1.46, 0.8], [1.4, 0.86], [-1.4, 0.86], [-1.46, 0.8], [-1.46, 0.58]];
    m.sweep("frameGrey", "x", q, -1.9, q, 1.68);
    const p: Ring = [[-0.9, 0.42], [0.9, 0.42], [1.3, 0.62], [1.38, 0.72], [1.36, 0.85], [-1.36, 0.85], [-1.38, 0.72], [-1.3, 0.62]];
    m.sweep("frameLight", "x", p, 1.68, p, 2.08);
    block(m, "recess", -2.1, 2.2, 0.8, 1.02, -1.2, 1.2);
    for (const s of [-1, 1]) {
      const at = wallAt(s, 1.46), n: Vec3 = [0, 0, s], bars: Ring[] = [];
      for (let i = 0; i < 12; i++) bars.push(rect(-1.82 + i * 0.075, 0.6, -1.78 + i * 0.075, 0.79));
      surfaceDecal(m, "louvre", at, n, bars, 0.006);
      for (const x of [-0.45, 1.1]) sweepZ(m, "frameLight", ngon(10, 0.08, 0, x, 0.69), side(s, 1.46, 1.475));
      sweepZ(m, "pipeGrey", ngon(8, 0.07, 0, 1.85, 0.75), side(s, 1.37, 1.41));
    }
  });
}

// ---------------------------------------------------------------------------
// The bogies

/** Half of the bogie frame's outline about the pivot: a yoke, high over the axles and hung low in the middle. */
const YOKE: readonly Station[] = [[0, 0.24, 0.635], [0.14, 0.245, 0.64], [0.27, 0.31, 0.68], [0.38, 0.44, 0.77], [0.5, 0.63, 0.88], [0.62, 0.745, 0.965], [0.8, 0.79, 1.0], [1.55, 0.775, 1.0], [1.72, 0.79, 0.965]];
/** An axle's carrier about the axle, u pointing away from the pivot: both coils' seats and the arm to the yoke. */
const CARRIER: readonly Station[] = [[-0.66, 0.41, 0.5], [-0.5, 0.37, 0.46], [-0.28, 0.33, 0.42], [-0.12, 0.31, 0.6], [0.12, 0.28, 0.6], [0.26, 0.22, 0.42], [0.48, 0.23, 0.42]];

/** An upright coil spring: its turns catch the light from above and are dark between. */
function spring(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, turns: number, n: number): void {
  const wide = ngon(n, r, 0, x, z), thin = ngon(n, r * 0.84, 0, x, z), p = (y1 - y0) / turns;
  for (let i = 0; i < turns; i++) {
    const y = y0 + i * p;
    m.loft("recess", thin, y, wide, y + p * 0.4, false);
    m.loft("gearLight", wide, y + p * 0.4, thin, y + p, false);
  }
}

function bogie(m: MeshBuilder, xc: number, inner: number): void {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N);
  m.bogie(() => {
    for (const d of [-1, 1])
      m.scope("wheelset", () => {
        const x = xc + d * HALF_BASE, axle = ngon(8, 0.08, 0, x, ay);
        m.sweep("steel", "z", axle, -1.0, axle, 1.0);
        for (const s of [-1, 1]) {
          sweepZ(m, "wheel", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
          sweepZ(m, "gearGrey", ngon(12, WHEEL_R * 0.8, 0, x, ay), side(s, 0.8, 0.82));
          m.scope("axle box", () => {
            plateOf(m, "gearGrey", CARRIER.map(([u, l, h]): Station => [x + d * u, l, h]), ...side(s, 1.0, 1.2));
            sweepZ(m, "gearLight", ngon(10, 0.145, 0, x, ay), side(s, 0.86, 1.23));
            sweepZ(m, "gearGrey", ngon(8, 0.08, 0, x, ay), side(s, 1.23, 1.27));
            block(m, "gearGrey", x - 0.06, x + 0.06, ay + 0.14, 0.86, ...side(s, 1.21, 1.245));
            sweepZ(m, "gearLight", ngon(8, 0.065, 0, x - d * 0.6, 0.455), side(s, 1.2, 1.24));
          });
          m.scope("primary suspension", () => { for (const u of [-0.36, 0.33]) spring(m, x + d * u, s * 1.1, 0.42, 0.79, 0.15, 3, 6); });
        }
        const motor = ngon(10, 0.28, 0, x - d * 0.47, ay + 0.02);
        m.sweep("recess", "z", motor, -0.55, motor, 0.55);
      });
    m.scope("frame", () => {
      const st: Station[] = [...YOKE.map(([u, l, h]): Station => [xc - u, l, h]), ...YOKE.filter(([u]) => u > 0).map(([u, l, h]): Station => [xc + u, l, h])];
      for (const s of [-1, 1]) {
        plateOf(m, "gearGrey", st, ...side(s, 1.02, 1.2));
        // the lifting lugs and the axle marks' ribs on the arms
        for (const u of [-0.66, 0.66]) sweepZ(m, "gearLight", ngon(8, 0.055, 0, xc + u, 0.88), side(s, 1.2, 1.25));
        for (const u of [-1.5, -1.05, 1.05, 1.5]) block(m, "gearLight", xc + u - 0.012, xc + u + 0.012, 0.8, 0.97, ...side(s, 1.2, 1.225));
      }
      for (const u of [-1.66, 1.66]) block(m, "gearGrey", xc + u - 0.05, xc + u + 0.05, 0.8, 0.95, -1.02, 1.02);
      block(m, "recess", xc - 0.18, xc + 0.18, 0.45, 0.95, -1.02, 1.02);
    });
    m.scope("secondary suspension", () => {
      for (const s of [-1, 1]) {
        block(m, "gearLight", xc - 0.2, xc + 0.2, 0.64, 0.665, ...side(s, 0.96, 1.3));
        spring(m, xc, s * 1.13, 0.665, 1.3, 0.16, 5, 8);
        m.prism("recess", ngon(6, 0.13, 0, xc + inner * 0.08, s * 0.78), 0.665, 1.25, false);
        // the damper beside it, toward the middle of the locomotive
        m.prism("frameLight", ngon(6, 0.05, 0, xc + inner * 0.35, s * 1.16), 0.84, 1.12);
        m.prism("gearLight", ngon(6, 0.032, 0, xc + inner * 0.35, s * 1.16), 1.12, 1.24);
      }
    });
    m.scope("sand pipes", () => { for (const u of [-1.8, 1.8]) for (const s of [-1, 1]) rail(m, [[xc + u, 0.92, s * 1.05], [xc + u, 0.35, s * 1.0], [xc + u * 0.98, 0.18, s * 0.92]], 0.022, "gearGrey", 4); });
  });
}

/** The CD Cargo 744 111-6. */
export function cdCargo744(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => {
    hoods(m);
    m.scope("cab", () => cab(m));
    m.scope("exhaust", () => {
      // the pipe stands right of the middle and turns to the rear
      const z = 0.26;
      block(m, "lightBlue", -0.17, 0.17, HOOD_TOP - 0.01, 3.37, z - 0.17, z + 0.17);
      m.prism("pipeGrey", ngon(10, 0.115, 0, 0, z), 3.37, 4.12, false);
      m.rod("pipeGrey", [0.005, 4.08, z], [-0.05, 4.18, z], 0.117, 10);
      m.rod("pipeGrey", [-0.02, 4.165, z], [-0.17, 4.205, z], 0.115, 10);
      disc(m, "exhaust", -1, 0.168, 0.185, z, 4.205, 0.095, 10);
    });
    m.emit("smoke", [-0.18, 4.21, 0.26], 0.1);
    m.scope("guards", () => guards(m));
    m.scope("front end", () => end(m, 1));
    m.scope("rear end", () => end(m, -1));
  });
  m.scope("underframe", () => {
    m.scope("frame", () => frame(m));
    m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * PIVOT, -e)); });
  });
  return m;
}

/** The distant model (docs/models/lod.md, lodLocos.ts): the hoods behind their guards, the cab with its windows, the frame and the gear. */
export function cdCargo744Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  const low = (sp: ShellSpec, bands: Band[]): ShellSpec => ({ ...sp, heights: [DECK, CREASE, HOOD_TOP], side: bands });
  const guarded: Band[] = [[DECK, 1.8, "navy"], [1.8, 2.5, "white"], [2.5, HOOD_TOP, "lightBlue"]];
  return locoLod({
    palette: PALETTE,
    shells: [
      czShellLod(low(LONG, guarded)), czShellLod(low(SHORT, LIGHT)),
      czShellLod(CAB, { endWindows: screen(0.02, 1.0, 3.02, 3.78), sideWindows: sideWindows([{ u: [1.9, 3.82] as const, y: [3.0, 3.78] as const }]) }),
    ],
    boxes: [
      { name: "frame", mat: "frameGrey", x: [-7.55, 7.55], y: [1.1, DECK], w: FRAME_HW },
      { name: "roof", mat: "roofNavy", x: [1.4, 4.4], y: [EAVE, 3.98], w: 1.1 },
      { name: "fuel tank", mat: "frameGrey", x: [-1.9, 2.08], y: [0.3, 1.1], w: 1.4, top: false },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: HALF_BASE + WHEEL_R + 0.1, top: 1.1 })),
  }, budget);
}

/** The design (registered in czModern.ts): 80 t, 895 kW, 100 km/h. */
export const CD_CARGO_744_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-cd-cargo-744", title: "CD Cargo 744.1 EffiShunter", build: cdCargo744, buildLod: cdCargo744Lod,
  game: { weight: 80, power: 895, maxspeed: 100, accel: null }, catalog: DIESEL_LOCO_CATALOG, references: "cd-cargo-744",
};
