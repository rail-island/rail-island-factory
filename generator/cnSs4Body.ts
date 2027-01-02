// The body of one SS4G section (cnSs4.ts), measured through cameras solved together for the five photographs in
// assets/cr-ss4/ (SOURCES.md; most residuals below 3 px), scaled to the published 8.2 m between the bogies and
// 2.9 m wheelbase. x in metres ahead of the coupler plane between the sections, the front coupler at 16.416:
//
// - the face: a crease at 2.57 m stands 16.08 m out; above it the screens lean back 0.26 m to the roof's rim
//   (15 degrees), below it the lamps' plane leans in 0.21 m to the ledge at 1.58 m (12 degrees); the blue skirt
//   stands upright from there to 0.70 m, its corners rounder than the cab's;
// - the rim stands 0.05 m out over the face and along the cab's sides, dark below; the cap slopes in over it
//   to 4.07 m, 0.3 m back in front and 0.27 m in at each side; the blue roof follows in two slopes;
// - a thin ledge runs round the skirt's top, 0.16 m out, two pieces of it red;
// - the sill: 1.155 m high between 1.83 and 14.20 m, falling over a short slope to the skirt's 0.70 m ahead of
//   the front bogie (15.09 m) and behind the rear one (1.28 m); at the joint a recess 0.6 m long, 1.46 m high;
// - windows, doors, portholes and grille as the tables below; both sides alike.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, type Place } from "./czElectricKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";
import { boss, ccw, fan, glyphs, inset, pane, patch, pipe, plateOn, ringOn, strip, zip, type Glyph, type Table } from "./cnSs4Kit.ts";

type Span = readonly [number, number];

/** The running number: the unit of photo-ss4-1072-on-no-1-bridge-20171023103611.jpg. */
export const SS4_NUMBER = "SS4 1072";
/** Half the body's width, the rim's and the ledge's reach. */
export const W = 1.5;
export const RIM_Z = 1.545;
/** A section's body: its inner end and the coupler faces at both ends. */
export const INNER = 0.15;
export const FRONT = 16.416;
export const COUPLER_Y = 0.89;

// heights
export const FOOT = 0.7;
export const SILL = 1.155;
export const LEDGE_Y = 1.58;
export const STRIPE_Y = 1.73;
export const CREASE = 2.57;
export const RIM = 3.585;
const CAP_FOOT = 3.61;
export const EDGE = 4.07;
export const CROWN = 4.1;
/** The cab's rear edge on the walls and on the roof's edge. */
export const CAB_X = 13.46;
const CAB_TOP_X = 13.56;

/** The face's middle line above the ledge, [y, x]; the skirt below it is upright. */
export const FACE: Table = [[LEDGE_Y, 15.868], [CREASE, 16.08], [RIM, 15.82]];
export const SKIRT_X = 15.83;
/** How far the face, and the skirt, fall back at z. */
const BOW: Table = [[0, 0], [1.33, 0.082], [1.42, 0.105], [1.48, 0.16], [W, 0.24]];
const SKIRT_BOW: Table = [[0, 0], [1.2, 0.072], [1.36, 0.12], [1.46, 0.22], [W, 0.36]];

const faceX = (y: number): number => lerpTable(FACE, y);
const bow = (z: number): number => lerpTable(BOW, Math.abs(z));
/** The front end of the side wall at height y. */
export const wallEnd = (y: number): number => (y < LEDGE_Y ? SKIRT_X - 0.36 : faceX(y) - 0.24);

const mirrored = (t: Table): number[] => [...t.slice(1).map((p) => -p[0]).reverse(), ...t.map((p) => p[0])];
const COLS = mirrored(BOW), SKIRT_COLS = mirrored(SKIRT_BOW);

/** The sill's line: [x, y] from the recess at the joint to the front skirt. */
export const SILL_LINE: Table = [[0.6, 0.71], [1.28, 0.71], [1.5, 1.03], [1.83, SILL], [14.2, SILL], [14.88, 1.05], [15.09, FOOT]];
/** The recess at the joint: how deep it goes in from the side, and its outline [x, y]. */
const RECESS_Z = 1.15;
const RECESS: Ring = [[INNER, 0.71], [0.6, 0.71], [0.6, 1.33], [0.45, 1.46], [INNER, 1.46]];

export const BAND: Span = [3.23, RIM];
const BAND_END = 12.9;
export const PORTHOLES = [11.3, 9.25, 7.18, 5.13, 3.08, 1.05] as const;
export const GRILLE = { x: [1.475, 12.87], y: [2.125, 3.055] } as const;
export const DOOR: Span = [13.69, 14.2];

const OUT: Vec3 = [0, 0, 1];
const AHEAD: Vec3 = [1, 0, 0];
const DOWN: Vec3 = [0, -1, 0];
const UP: Vec3 = [0, 1, 0];

// --- the shell -------------------------------------------------------------------------------

const row = (y: number): Vec3[] => COLS.map((z): Vec3 => [faceX(y) - bow(z), y, z]);
const WALL_ROWS = [LEDGE_Y, STRIPE_Y, CREASE, BAND[0], 3.33, 3.48, RIM] as const;

function face(m: MeshBuilder): void {
  m.scope("lamp plane", () => {
    strip(m, "ssStripe", row(LEDGE_Y), row(STRIPE_Y), AHEAD);
    strip(m, "ssCream", row(STRIPE_Y), row(CREASE), AHEAD);
  });
  m.scope("screen plane", () => {
    for (let i = 3; i < WALL_ROWS.length; i++) strip(m, "ssCream", row(WALL_ROWS[i - 1]!), row(WALL_ROWS[i]!), AHEAD);
  });
  m.scope("skirt", () => {
    const at = (y: number): Vec3[] => SKIRT_COLS.map((z): Vec3 => [SKIRT_X - lerpTable(SKIRT_BOW, Math.abs(z)), y, z]);
    strip(m, "ssBlue", at(FOOT), at(LEDGE_Y), AHEAD);
    fan(m, "underframe", [[15.09, FOOT, -W], ...at(FOOT), [15.09, FOOT, W]], DOWN);
  });
}

/** The walls' columns; the rim's and the sill's undersides break at the same ones. */
const WALL_COLS = [INNER, 0.45, 0.6, 1.28, 1.5, 1.83, BAND_END - 0.12, BAND_END, CAB_X, 14.2, 14.88, 15.09] as const;

/** One side wall, in columns between the sill and the rim: every shared edge has the same corners. */
function wall(m: MeshBuilder): void {
  const xs = WALL_COLS;
  const foot = (x: number, left: boolean): number => (x < 0.6 || (x === 0.6 && left) ? lerpTable([[INNER, 1.46], [0.45, 1.46], [0.6, 1.33]], x) : lerpTable(SILL_LINE, x));
  const quad = (mat: string, ...p: ReadonlyArray<readonly [number, number]>): void => fan(m, mat, p.map(([x, y]): Vec3 => [x, y, W]), OUT);
  for (let i = 0; i < xs.length; i++) {
    const x0 = xs[i]!, last = i === xs.length - 1, x1 = last ? 0 : xs[i + 1]!;
    const right = (y: number): number => (last ? wallEnd(y) : x1);
    const skirt = last ? SKIRT_X - 0.36 : x1;
    quad("ssBlue", [x0, foot(x0, false)], [skirt, last ? FOOT : foot(x1, true)], [skirt, LEDGE_Y], [x0, LEDGE_Y]);
    for (let k = 1; k < WALL_ROWS.length; k++) {
      const y0 = WALL_ROWS[k - 1]!, y1 = WALL_ROWS[k]!;
      const cab = x0 >= CAB_X - 1e-9;
      const mat = cab ? (k === 1 ? "ssStripe" : "ssCream") : y0 >= BAND[0] && x1 <= BAND_END + 1e-9 ? "ssCream" : "ssBlue";
      const a: [number, number] = [x0, y0], b: [number, number] = [right(y0), y0], c: [number, number] = [right(y1), y1], d: [number, number] = [x0, y1];
      // the band's front end is rounded
      if (Math.abs(x1 - BAND_END) < 1e-9 && k === 4) { quad("ssCream", a, c, d); quad("ssBlue", a, b, c); }
      else if (Math.abs(x1 - BAND_END) < 1e-9 && k === 6) { quad("ssCream", a, b, d); quad("ssBlue", b, c, d); }
      else quad(mat, a, b, c, d);
    }
  }
}

/** The roof's section beside the cab: the rim's lip, the lower and the upper slope, [z, y]. */
const SLOPES: Table = [[1.53, CAP_FOOT], [1.43, 3.79], [1.28, EDGE]];
const capX = (y: number): number => CAB_X + ((y - CAP_FOOT) / (EDGE - CAP_FOOT)) * (CAB_TOP_X - CAB_X);
const deckRow = (x: number): Vec3[] => [[x, EDGE, -1.28], [x, CROWN, -0.6], [x, CROWN, 0.6], [x, EDGE, 1.28]];

const capTop = (): Vec3[] => COLS.map((z): Vec3 => [15.55 - bow(z), EDGE, (z * 1.28) / W]);

/** The cab's rim with its dark underside and the cap sloping in over it. */
function cap(m: MeshBuilder): void {
  const k = RIM_Z / W;
  const under = row(RIM);
  const lip = (y: number): Vec3[] => COLS.map((z): Vec3 => [faceX(RIM) - bow(z) + 0.05, y, z * k]);
  const top = capTop();
  m.scope("rim", () => {
    strip(m, "shade", under, lip(RIM), DOWN);
    strip(m, "ssCream", lip(RIM), lip(CAP_FOOT), AHEAD);
    for (const s of [-1, 1]) {
      const e = lip(RIM)[s > 0 ? COLS.length - 1 : 0]!, w = under[s > 0 ? COLS.length - 1 : 0]!;
      fan(m, "shade", [[CAB_X, RIM, s * RIM_Z], ...WALL_COLS.filter((x) => x >= CAB_X).map((x): Vec3 => [x, RIM, s * W]), w, e], DOWN);
      fan(m, "ssCream", [[CAB_X, RIM, s * RIM_Z], e, [e[0], CAP_FOOT, e[2]], [CAB_X, CAP_FOOT, s * RIM_Z]], [0, 0, s]);
      fan(m, "shade", [[CAB_X, RIM, s * W], [CAB_X, RIM, s * RIM_Z], [CAB_X, CAP_FOOT, s * RIM_Z], [CAB_X, CAP_FOOT, s * W]], [-1, 0, 0]);
    }
  });
  m.scope("cap", () => {
    strip(m, "ssCap", lip(CAP_FOOT), top, AHEAD);
    for (const s of [-1, 1]) {
      const i = s > 0 ? COLS.length - 1 : 0, e = lip(CAP_FOOT)[i]!, t = top[i]!;
      fan(m, "ssCap", [[CAB_X, CAP_FOOT, s * RIM_Z], e, t, [CAB_TOP_X, EDGE, s * 1.28]], [0, 0.5, s]);
      // the step down to the blue roof
      const r = SLOPES.map(([z, y]): Vec3 => [capX(y), y, s * z]);
      fan(m, "ssCap", [[CAB_X, CAP_FOOT, s * RIM_Z], r[0]!, r[1]!, r[2]!], [-1, 0, 0]);
    }
    zip(m, "ssCap", deckRow(CAB_TOP_X), top, UP);
  });
}

/** The roof panels' joints. */
export const SEAMS = [9.53, 6.76, 3.77] as const;

function roof(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right slope" : "left slope", () => {
      const n: Vec3 = [0, 0.5, s];
      const p = (x: number, k: number): Vec3 => [x, SLOPES[k]![1], s * SLOPES[k]![0]];
      fan(m, "shade", [[INNER, RIM, s * 1.53], ...WALL_COLS.filter((x) => x <= CAB_X).map((x): Vec3 => [x, RIM, s * W]), [CAB_X, RIM, s * 1.53]], DOWN);
      fan(m, "ssFrame", [[INNER, RIM, s * 1.53], [CAB_X, RIM, s * 1.53], p(CAB_X, 0), p(INNER, 0)], [0, 0, s]);
      for (const k of [1, 2]) fan(m, "ssRoof", [p(INNER, k - 1), p(capX(SLOPES[k - 1]![1]), k - 1), p(capX(SLOPES[k]![1]), k), p(INNER, k)], n);
      m.scope("seams", () => {
        const at = (x: number, t: number, d: number): Vec3 => [x, 3.79 + t * (EDGE - 3.79) + d * 0.47, s * (1.43 - 0.15 * t + d * 0.88)];
        for (const x of SEAMS) fan(m, "seam", [at(x - 0.012, 0.03, 0.005), at(x + 0.012, 0.03, 0.005), at(x + 0.012, 1, 0.005), at(x - 0.012, 1, 0.005)], n);
        fan(m, "seam", [at(INNER + 0.02, 0, 0.005), at(13.46, 0, 0.005), at(13.46, 0.06, 0.005), at(INNER + 0.02, 0.06, 0.005)], n);
      });
      // the raised edge the covers are bolted to, in lengths with gaps between them
      m.scope("edge strips", () => { for (const [a, b] of [[0.4, 3.4], [4.1, 6.5], [7.0, 9.3], [9.75, 13.2]] as const) block(m, "ssFrame", a, b, EDGE - 0.01, EDGE + 0.022, Math.min(s * 1.2, s * 1.275), Math.max(s * 1.2, s * 1.275)); });
    });
  m.scope("deck", () => strip(m, "ssRoof", deckRow(INNER), deckRow(CAB_TOP_X), UP));
}

/** The blunt inner end, the recess in its lower corners, and the underside. */
function innerEnd(m: MeshBuilder): void {
  const BACK: Vec3 = [-1, 0, 0];
  m.scope("end wall", () => {
    const half: Ring = [[W, 1.46], ...WALL_ROWS.map((y): [number, number] => [W, y]), [1.53, RIM], [1.53, CAP_FOOT], [1.43, 3.79], [1.28, EDGE], [0.6, CROWN]];
    const ring: Ring = [...half, ...half.map(([z, y]): [number, number] => [-z, y]).reverse()];
    const pts: Vec3[] = [];
    for (let i = 0; i < ring.length; i++) { const a = ring[i]!, b = ring[(i + 1) % ring.length]!; pts.push([INNER, 2.8, 0], [INNER, a[1], a[0]], [INNER, b[1], b[0]]); }
    m.facets("ssFrame", pts, BACK);
    fan(m, "recess", [[INNER, 0.71, -RECESS_Z], [INNER, 0.71, RECESS_Z], [INNER, 1.46, RECESS_Z], [INNER, 1.46, -RECESS_Z]], BACK);
  });
  m.scope("recess", () => {
    for (const s of [-1, 1]) {
      const a = s * RECESS_Z, b = s * W;
      fan(m, "recess", RECESS.map(([x, y]): Vec3 => [x, y, a]), [0, 0, s]);
      fan(m, "recess", [[0.6, 0.71, a], [0.6, 0.71, b], [0.6, 1.33, b], [0.6, 1.33, a]], BACK);
      fan(m, "shade", [[0.6, 1.33, a], [0.6, 1.33, b], [0.45, 1.46, b], [0.45, 1.46, a]], [-1, -1, 0]);
      fan(m, "shade", [[0.45, 1.46, a], [0.45, 1.46, b], [INNER, 1.46, b], [INNER, 1.46, a]], DOWN);
    }
  });
  m.scope("underside", () => {
    fan(m, "underframe", [[INNER, 0.71, -RECESS_Z], [0.6, 0.71, -RECESS_Z], [0.6, 0.71, RECESS_Z], [INNER, 0.71, RECESS_Z]], DOWN);
    const sill = WALL_COLS.filter((x) => x >= 0.6).map((x): [number, number] => [x, lerpTable(SILL_LINE, x)]);
    for (let i = 1; i < sill.length; i++) {
      const a = sill[i - 1]!, b = sill[i]!;
      fan(m, "underframe", [[a[0], a[1], -W], [b[0], b[1], -W], [b[0], b[1], W], [a[0], a[1], W]], DOWN);
    }
  });
}

// --- lettering -------------------------------------------------------------------------------

/** "SS4 1072B" as the plates carry it: the 4 and the section's letter small. Centred at (u, v); `flip` reads toward -u. */
function number(m: MeshBuilder, at: Place, n: Vec3, letter: string, u: number, v: number, h: number, w: number, flip: boolean, d: number): void {
  const gap = w * 0.2, sw = w * 0.66, sh = h * 0.6;
  const a = strokeWidth("SS", w, gap), e = strokeWidth("1072", w, gap);
  const all = a + e + sw * 2 + gap * 5;
  const f = flip ? -1 : 1;
  const parts: ReadonlyArray<readonly [string, number, number, number]> = [["SS", 0, h, w], ["4", a + gap, sh, sw], ["1072", a + sw + gap * 3, h, w], [letter, all - sw, sh, sw]];
  for (const [text, u0, hh, ww] of parts)
    m.facets("silver", strokeText(text, 0, v - h / 2, hh, ww, gap, false, h * 0.15).map(([p, q]) => at(u + f * (u0 - all / 2 + p), q, d)), n);
}

/** "Hu ju Bao duan": Hohhot bureau, Baotou depot. */
const DEPOT: readonly Glyph[] = [
  [[[0.05, 0.78], [0.3, 0.78], [0.3, 0.3], [0.05, 0.3], [0.05, 0.78]], [[0.45, 0.9], [0.92, 0.96]], [[0.4, 0.5], [1, 0.5]], [[0.7, 0.92], [0.7, 0.05], [0.55, 0.1]], [[0.5, 0.8], [0.58, 0.62]], [[0.9, 0.8], [0.82, 0.62]]],
  [[[0.2, 0.92], [0.85, 0.92], [0.85, 0.7], [0.2, 0.7]], [[0.2, 0.92], [0.18, 0.4], [0.04, 0.02]], [[0.2, 0.52], [0.92, 0.52], [0.88, 0.05], [0.74, 0.08]], [[0.36, 0.36], [0.68, 0.36], [0.68, 0.14], [0.36, 0.14], [0.36, 0.36]]],
  [[[0.35, 1], [0.08, 0.65]], [[0.25, 0.82], [0.92, 0.82], [0.88, 0.3], [0.72, 0.34]], [[0.25, 0.62], [0.65, 0.62], [0.65, 0.4], [0.25, 0.4]], [[0.25, 0.62], [0.25, 0.08], [0.95, 0.08], [0.95, 0.25]]],
  [[[0.4, 0.95], [0.16, 0.84], [0.16, 0.02]], [[0.16, 0.6], [0.4, 0.6]], [[0.16, 0.38], [0.4, 0.38]], [[0.04, 0.14], [0.42, 0.22]], [[0.58, 0.55], [0.58, 0.92], [0.82, 0.92], [0.82, 0.6], [0.95, 0.58]], [[0.54, 0.44], [0.9, 0.44], [0.5, 0.02]], [[0.6, 0.32], [0.95, 0.02]]],
];
/** The warning beside the lamps, "electrified section, climbing strictly forbidden", two characters a group. */
const WARNING: ReadonlyArray<readonly Glyph[]> = [
  [
    [[[0.15, 0.85], [0.85, 0.85], [0.85, 0.35], [0.15, 0.35], [0.15, 0.85]], [[0.15, 0.6], [0.85, 0.6]], [[0.5, 1], [0.5, 0.08], [0.95, 0.08]]],
    [[[0.35, 1], [0.05, 0.5]], [[0.22, 0.7], [0.22, 0]], [[0.55, 0.95], [0.55, 0.08], [0.95, 0.08]], [[0.9, 0.75], [0.55, 0.5]]],
  ],
  [
    [[[0.95, 0.92], [0.08, 0.92], [0.08, 0.06], [0.98, 0.06]], [[0.75, 0.78], [0.25, 0.25]], [[0.28, 0.72], [0.78, 0.25]]],
    [[[0.3, 0.95], [0.1, 0.85], [0.1, 0.02]], [[0.1, 0.5], [0.38, 0.5]], [[0.58, 0.58], [0.58, 0.92], [0.85, 0.92], [0.85, 0.6]], [[0.52, 0.44], [0.9, 0.44], [0.5, 0.02]], [[0.6, 0.32], [0.95, 0.02]]],
  ],
  [
    [[[0.05, 0.9], [0.95, 0.9]], [[0.35, 0.9], [0.35, 0.55]], [[0.65, 0.9], [0.65, 0.55]], [[0.95, 0.55], [0.15, 0.55], [0.05, 0]]],
    [[[0.02, 0.82], [0.46, 0.82]], [[0.54, 0.82], [0.98, 0.82]], [[0.24, 1], [0.24, 0.52]], [[0.76, 1], [0.76, 0.52]], [[0.2, 0.78], [0.04, 0.58]], [[0.8, 0.78], [0.96, 0.58]], [[0.2, 0.42], [0.8, 0.42]], [[0.05, 0.26], [0.95, 0.26]], [[0.5, 0.26], [0.5, 0]]],
  ],
  [
    [[[0.05, 0.85], [0.95, 0.85]], [[0.25, 1], [0.25, 0.6]], [[0.75, 1], [0.75, 0.6]], [[0.05, 0.5], [0.95, 0.5]], [[0.1, 0.22], [0.9, 0.22]], [[0.5, 0.5], [0.5, 0]]],
    [[[0.12, 0.9], [0.5, 0.62], [0.88, 0.9]], [[0.25, 0.48], [0.75, 0.48], [0.75, 0.28], [0.25, 0.28], [0.25, 0.48]], [[0.1, 0.05], [0.9, 0.05]]],
  ],
];

// --- the face's fittings -----------------------------------------------------------------------

/** A point of the face at z, height y, `d` off it along its normal. */
const onFace: Place = (z, y, d) => {
  const e = 0.01, yy = y >= CREASE ? Math.max(y, CREASE + e) : Math.min(y, CREASE - e);
  const k = (faceX(yy + e / 2) - faceX(yy - e / 2)) / e; // dx/dy
  const l = Math.hypot(1, k);
  return [faceX(y) - bow(z) + d / l, y - (d * k) / l, z];
};
const SCREEN_N: Vec3 = [1, 0.25, 0];
const LAMP_N: Vec3 = [1, -0.2, 0];
/** An upright plane ahead of the face. */
const upright = (x: number): Place => (z, y, d) => [x + d, y, z];

export const SCREEN = { z: [0.087, 1.3], y: [2.67, 3.38] } as const;

/** The railway's emblem on its disc: an open ring with a knob on top round a rail's section. */
function emblem(m: MeshBuilder): void {
  const cy = 2.325, r = 0.215;
  const at = upright(16.09);
  plateOn(m, "silver", at, AHEAD, ngon(20, r, 0, 0, cy), -0.09, 0.03);
  patch(m, "ssRed", at, AHEAD, ngon(20, r - 0.014, 0, 0, cy), 0.034);
  const pts: Vec3[] = [];
  const P = (rr: number, a: number): Vec3 => at(rr * Math.cos(a), cy + 0.005 + rr * Math.sin(a), 0.039);
  const a0 = -0.25 * Math.PI, a1 = 1.25 * Math.PI, n = 14;
  for (let i = 0; i < n; i++) {
    const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n;
    pts.push(P(0.158, p), P(0.158, q), P(0.126, q), P(0.158, p), P(0.126, q), P(0.126, p));
  }
  const shapes: readonly Ring[] = [
    rect(-0.03, cy + 0.16, 0.03, cy + 0.18),
    [[-0.055, cy - 0.005], [0.055, cy - 0.005], [0.055, cy + 0.035], [0.035, cy + 0.05], [-0.035, cy + 0.05], [-0.055, cy + 0.035]],
    rect(-0.018, cy - 0.12, 0.018, cy - 0.005),
    [[-0.105, cy - 0.165], [0.105, cy - 0.165], [0.1, cy - 0.145], [0.018, cy - 0.12], [-0.018, cy - 0.12], [-0.1, cy - 0.145]],
  ];
  for (const q of shapes) for (let i = 1; i + 1 < q.length; i++) pts.push(at(q[0]![0], q[0]![1], 0.039), at(q[i]![0], q[i]![1], 0.039), at(q[i + 1]![0], q[i + 1]![1], 0.039));
  m.facets("silver", pts, AHEAD);
}

function lamps(m: MeshBuilder, s: number): void {
  // an upright box of body colour standing off the leaning plane, a grey bezel, two white lenses outboard, the red one inboard
  const o = roundRect(Math.min(s * 0.74, s * 1.25), Math.max(s * 0.74, s * 1.25), 1.897, 2.16, 0.035, 2);
  const at = upright(16.05);
  m.scope("box", () => plateOn(m, "ssCream", at, AHEAD, o, -0.3, 0));
  m.scope("bezel", () => {
    ringOn(m, "silver", at, AHEAD, inset(o, 0.004), inset(o, 0.026), -0.01, 0.022, true, true);
    patch(m, "housing", at, AHEAD, inset(o, 0.026), 0.008);
  });
  for (const z of [1.15, 1.018]) boss(m, "lampHead", at, AHEAD, s * z, 2.03, 0.068, 0, 0.018, 10);
  boss(m, "lampRed", at, AHEAD, s * 0.852, 2.03, 0.066, 0, 0.018, 10);
}

function windscreen(m: MeshBuilder, s: number): void {
  const o = roundRect(Math.min(s * SCREEN.z[0], s * SCREEN.z[1]), Math.max(s * SCREEN.z[0], s * SCREEN.z[1]), SCREEN.y[0], SCREEN.y[1], 0.075);
  pane(m, "rubber", onFace, SCREEN_N, o, 0.035, 0);
  m.scope("wiper", () => {
    const a = onFace(s * 0.68, 3.5, 0.06), b = onFace(s * 0.46, 3.06, 0.05);
    boss(m, "rubber", onFace, SCREEN_N, s * 0.68, 3.5, 0.035, -0.01, 0.07, 6);
    m.rod("rubber", a, b, 0.019, 4);
    m.rod("rubber", onFace(s * 0.475, 3.2, 0.036), onFace(s * 0.43, 2.78, 0.036), 0.016, 4);
    m.rod("rubber", onFace(s * 0.84, 3.52, 0.02), onFace(s * 0.7, 3.53, 0.05), 0.007, 4);
  });
}

function ledge(m: MeshBuilder): void {
  // round the skirt's top, drawn in along the sides to the loading gauge; over the emblem's sides two red lengths
  const half: ReadonlyArray<readonly [number, number, number, number]> = [
    // outer x, z; inner x, z
    [15.99, 0, 15.7, 0], [15.942, 0.8, 15.7, 0.8], [15.918, 1.2, 15.65, 1.2], [15.86, 1.38, 15.55, 1.35], [15.73, 1.5, 15.45, 1.42], [15.5, RIM_Z, 15.35, 1.42], [14.4, RIM_Z, 14.4, 1.42],
  ];
  const Y = LEDGE_Y, T = 0.024;
  for (const s of [-1, 1])
    for (let i = 1; i < half.length; i++) {
      const a = half[i - 1]!, b = half[i]!;
      const mat = i === 2 ? "ssRed" : "ledge";
      const oa: Vec3 = [a[0], Y, s * a[1]], ob: Vec3 = [b[0], Y, s * b[1]], ia: Vec3 = [a[2], Y, s * a[3]], ib: Vec3 = [b[2], Y, s * b[3]];
      const low = (p: Vec3): Vec3 => [p[0], Y - T, p[2]];
      fan(m, mat, [oa, ob, ib, ia], UP);
      fan(m, "shade", [low(oa), low(ob), low(ib), low(ia)], DOWN);
      fan(m, mat, [oa, ob, low(ob), low(oa)], [b[0] < 15.6 ? 0 : 1, 0, i > 2 ? s : 0]);
      if (i === half.length - 1) fan(m, mat, [ob, ib, low(ib), low(ob)], [-1, 0, 0]);
    }
}

function headlight(m: MeshBuilder): void {
  const y = 4.055;
  m.scope("drum", () => {
    // a cream drum that tapers back into the cap, and the low casing behind it on the cab's roof
    m.sweep("ssCap", "x", ngon(18, 0.19, 0, 0, 4.06), 15.3, ngon(18, 0.245, 0, 0, y), 15.62);
    m.sweep("ssCap", "x", ngon(18, 0.245, 0, 0, y), 15.62, ngon(18, 0.245, 0, 0, y), 15.74, false);
    m.sweep("ssCap", "x", [[-0.19, 4.0], [0.19, 4.0], [0.15, 4.27], [-0.15, 4.27]], 14.98, [[-0.19, 4.0], [0.19, 4.0], [0.15, 4.25], [-0.15, 4.25]], 15.4);
  });
  const at = upright(15.74);
  m.scope("rim", () => ringOn(m, "silver", at, AHEAD, ngon(18, 0.251, 0, 0, y), ngon(18, 0.215, 0, 0, y), -0.05, 0.05, true, true));
  m.scope("bowl", () => { ringOn(m, "lampDark", at, AHEAD, ngon(18, 0.215, 0, 0, y), ngon(18, 0.1, 0, 0, y), 0, 0.044, false); patch(m, "lampDark", at, AHEAD, ngon(18, 0.1, 0, 0, y), 0.044); });
  m.scope("lenses", () => { for (const a of [-1, 1]) for (const b of [-1, 1]) boss(m, "lampHead", at, AHEAD, a * 0.079, y + b * 0.082, 0.072, 0.04, 0.056, 10); });
}

function faceFittings(m: MeshBuilder, letter: string): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right windscreen" : "left windscreen", () => windscreen(m, s));
  m.scope("headlight", () => headlight(m));
  for (const s of [-1, 1]) {
    const name = s > 0 ? "right" : "left";
    m.scope(`${name} lamps`, () => lamps(m, s));
    // the small visored socket between the lamp box and the emblem
    m.scope(`${name} socket lamp`, () => {
      const x = onFace(s * 0.505, 2.09, 0)[0];
      const o = ngon(10, 0.077, 0, s * 0.505, 2.095), at = upright(x);
      ringOn(m, "ssCream", at, AHEAD, o, ngon(10, 0.062, 0, s * 0.505, 2.09), -0.05, 0.05, true, true);
      patch(m, "lampDark", at, AHEAD, ngon(10, 0.064, 0, s * 0.505, 2.09), 0.02);
      m.sweep("lampDark", "x", ngon(6, 0.035, 0, s * 0.505, 2.08), x, ngon(6, 0.04, 0, s * 0.505, 2.08), x + 0.09);
    });
    // the rain strip under each windscreen
    m.scope(`${name} strip`, () => plateOn(m, "ssCap", onFace, LAMP_N, rect(Math.min(s * 0.265, s * 1.3), 2.484, Math.max(s * 0.265, s * 1.3), 2.51), -0.005, 0.03));
    m.scope(`${name} warning`, () => {
      const u = s > 0 ? 1.19 : -0.81;
      const at: ReadonlyArray<readonly [number, number]> = [[0, 2.365], [0.205, 2.365], [0, 2.27], [0.205, 2.27]];
      for (let k = 0; k < 4; k++) glyphs(m, "ssRed", onFace, LAMP_N, WARNING[k]!, u - at[k]![0], at[k]![1], 0.066, 0.072, 0.082, 0.009, true, 0.004);
      patch(m, "ssRed", onFace, LAMP_N, ccw([[u - 0.165, 2.4], [u - 0.185, 2.4], [u - 0.2, 2.335], [u - 0.18, 2.34]]), 0.004);
      patch(m, "ssRed", onFace, LAMP_N, ccw([[u - 0.175, 2.352], [u - 0.2, 2.358], [u - 0.19, 2.285]]), 0.0055);
    });
  }
  m.scope("emblem", () => emblem(m));
  m.scope("ledge", () => ledge(m));
  m.scope("number plate", () => {
    const at = upright(SKIRT_X);
    plateOn(m, "ssPlate", at, AHEAD, rect(-0.505, 1.268, 0.505, 1.488), -0.05, 0.014);
    number(m, at, AHEAD, letter, 0, 1.378, 0.14, 0.088, true, 0.018);
  });
}

// --- the sides, drawn on the +z side -------------------------------------------------------------

/** `X` maps x to the side's own frame: the left side is drawn turned. */
function sideItems(m: MeshBuilder, e: number, letter: string): void {
  const at: Place = (x, y, d) => [e * x, y, W + d];
  const flip = e < 0; // each side reads from its own left
  const q = (p: Ring): Ring => (e > 0 ? p : ccw(p));
  m.scope("cab windows", () => {
    // the front one's leading edge leans with the face
    m.scope("front window", () => {
      const o = roundRect(15.28, 15.62, 2.72, 3.34, 0.07).map(([x, y]): [number, number] => [x + (x > 15.45 ? 0.06 * (3.0 - y) : 0), y]);
      pane(m, "rubber", at, OUT, q(o), 0.03, 0);
    });
    m.scope("sliding window", () => pane(m, "silver", at, OUT, q(roundRect(14.62, 15.16, 2.69, 3.36, 0.1)), 0.03, 0.025));
  });
  m.scope("strip", () => plateOn(m, "ssCap", at, OUT, q([[14.42, 2.485], [15.86, 2.485], [15.84, 2.515], [14.44, 2.515]]), -0.005, 0.035));
  m.scope("number plate", () => {
    const o = q(rect(14.72, 2.195, 15.61, 2.405));
    ringOn(m, "silver", at, OUT, ccw(o), inset(o, 0.018), -0.005, 0.02);
    patch(m, "ssPlate", at, OUT, inset(o, 0.018), 0.02);
    number(m, at, OUT, letter, 15.165, 2.3, 0.12, 0.078, flip, 0.024);
  });
  m.scope("cab door", () => {
    const o = q(roundRect(DOOR[0], DOOR[1], 1.765, 3.49, 0.08, 2));
    ringOn(m, "seam", at, OUT, ccw(o), inset(o, 0.016), 0, 0.004, false);
    for (const y of [1.95, 2.8]) {
      boss(m, "rubber", at, OUT, 14.12, y, 0.035, 0, 0.012, 6);
      patch(m, "rubber", at, OUT, ccw([[14.02, y - 0.012], [14.12, y - 0.012], [14.12, y + 0.012], [14.02, y + 0.012]]), 0.02);
    }
  });
  m.scope("handrails", () => {
    for (const x of [14.3, 13.565]) {
      pipe(m, "handrail", [[e * x, 1.47, W - 0.01], [e * x, 1.52, W + 0.028], [e * x, 3.28, W + 0.028], [e * x, 3.33, W - 0.01]], 0.019, 6);
      for (const y of [1.47, 3.33]) boss(m, "housing", at, OUT, x, y, 0.04, 0, 0.012, 8);
    }
  });
  m.scope("foothold", () => {
    const o = q(roundRect(13.73, 14.17, 1.3, 1.45, 0.05, 2));
    patch(m, "black", at, OUT, ccw(o), 0.004);
  });
  m.scope("grille", () => grille(m, at));
  m.scope("portholes", () => {
    for (const [i, x] of PORTHOLES.entries()) m.scope(`porthole ${i + 1}`, () => pane(m, "rubber", at, OUT, q(roundRect(x - 0.3, x + 0.3, 3.275, 3.525, 0.09, 2)), 0.025, 0));
  });
  // a long handle beside the joint, on the left side only
  if (e < 0) m.scope("inner handle", () => pipe(m, "railBlue", [[e * 1.12, 1.27, W - 0.01], [e * 1.12, 1.29, W + 0.03], [e * 1.12, 2.1, W + 0.03], [e * 1.12, 2.12, W - 0.01]], 0.013, 5));
  m.scope("lettering", () => {
    glyphs(m, "ssWhite", at, OUT, DEPOT, flip ? 8.85 : 8.11, 1.71, 0.15, 0.165, 0.197, 0.016, flip, 0.004);
    // the builder's plate under it, on the leading section only
    if (letter === "A") { const o = q(rect(8.25, 1.26, 8.68, 1.395)); ringOn(m, "silver", at, OUT, ccw(o), inset(o, 0.012), -0.004, 0.01); patch(m, "plateRed", at, OUT, inset(o, 0.012), 0.01); }
    for (const x of [3.95, 6.05, 10.0, 12.05]) patch(m, "ssWhite", at, OUT, ccw([[x, 1.2], [x + 0.03, 1.2], [x + 0.03, 1.3], [x, 1.3]]), 0.004);
  });
}

function grille(m: MeshBuilder, at: Place): void {
  const x0 = GRILLE.x[0], x1 = GRILLE.x[1], y0 = GRILLE.y[0], y1 = GRILLE.y[1], out = 0.045;
  const o = ccw(rect(x0, y0, x1, y1)), i = inset(o, 0.05);
  m.scope("casing", () => ringOn(m, "ssBlue", at, OUT, o, i, -0.01, out, true, true));
  // the dark joint round the casing, heavier below the hood and over the foot
  m.scope("joints", () => {
    for (const [a, b] of [[y1 - 0.034, y1 - 0.016], [y0 + 0.016, y0 + 0.034]] as const) patch(m, "seam", at, OUT, ccw(rect(x0 + 0.02, a, x1 - 0.02, b)), out + 0.004);
    ringOn(m, "seam", at, OUT, ccw(rect(x0 - 0.02, y0 - 0.02, x1 + 0.02, y1 + 0.02)), o, 0, 0.004, false);
  });
  // upright pleats from end to end
  m.scope("pleats", () => {
    const a = x0 + 0.045, b = x1 - 0.045, n = 60, p = (b - a) / n, v0 = y0 + 0.045, v1 = y1 - 0.045;
    const lit: Vec3[] = [], dim: Vec3[] = [];
    for (let k = 0; k < n; k++) {
      const u = a + k * p, t = u + p * 0.55, w = u + p;
      lit.push(at(u, v0, 0.006), at(t, v0, 0.032), at(t, v1, 0.032), at(u, v0, 0.006), at(t, v1, 0.032), at(u, v1, 0.006));
      dim.push(at(t, v0, 0.032), at(w, v0, 0.006), at(w, v1, 0.006), at(t, v0, 0.032), at(w, v1, 0.006), at(t, v1, 0.032));
    }
    m.facets("pleat", lit, OUT);
    m.facets("pleatDark", dim, OUT);
  });
}

export function body(m: MeshBuilder, letter: string): void {
  m.scope("body", () => {
    m.scope("face", () => face(m));
    m.scope("right wall", () => wall(m));
    m.scope("left wall", () => m.turned(0, () => m.mirroredX(() => wall(m))));
    m.scope("cab roof", () => cap(m));
    m.scope("roof", () => roof(m));
    m.scope("inner end", () => innerEnd(m));
  });
  m.scope("front", () => faceFittings(m, letter));
  m.scope("sides", () => {
    m.scope("right side", () => sideItems(m, 1, letter));
    m.scope("left side", () => m.turned(0, () => sideItems(m, -1, letter)));
  });
}
