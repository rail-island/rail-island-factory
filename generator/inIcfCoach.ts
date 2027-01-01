// Indian Railways' ICF coach (Integral Coach Factory, Perambur, on the Schlieren design, built 1955-2018), non-AC second
// class. Each choice is one photographed coach (assets/ir-icf-coach/SOURCES.md), number, windows and lettering together:
// - blue sleeper: NR 05281/C, 18 windows, the railway's code and number in turquoise, SLEEPER, empty board brackets
// - blue general: NR 171024/C, a third door mid-side, narrower windows, open, the orange line with its step, the name board
// - maroon: NR 014133, nine wide windows with three rows of louvres, code and number in yellow and nothing else. Its class
//   is not written on it, so both types show this coach; the general one has some shutters up.
//
// Measured (e = metres from the reader's left end, d = metres from the +X end):
// - published: body 21.337 m, 22.3 m over the buffers, crown 4.025 m, pivots 14.783 m, wheelbase 2.896 m, wheels 915 mm
// - along the side, projective fits: sleeper windows 0.66 m at 0.91 m from 2.93 (18 windows, 24 mm rms), door leaf 1.58 - 2.27
//   in a recess 1.37 - 2.43, toilet window 0.15 - 0.87, code 5.43 - 5.89, number 5.97 - 7.04, SLEEPER 14.34 - 15.45, boards
//   8.70 - 10.03 and 11.34 - 12.54; maroon windows 1.29 m at 1.82 m (17 mm rms), code 6.82, number 7.47 - 8.70
// - general: windows 0.6 m at 0.85 m, eight on one side of the middle door and ten on the other (seats 1 - 40, 41 - 90)
// - heights, 200 px/m on the Saurashtra Mail side: eaves 3.30, band 1.85 - 2.585, windows 1.955 - 2.535, side's foot 0.87
// - bogie (NR 014133 and ER 964043): two coils 0.27 m across beside each axle box, two of 0.30 m under the bolster's plate
//   0.58 m apart with an upright damper between them, on a plank hung from the frame
// The body is 3.21 m wide (published 3.245 m) so that the grab rails stay in the 3.3 m gauge.
// See docs/models/india-trains.md.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { halfSlice, sideAt, sideDecal, surfaceDisc, surfacePoint, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { doorLeaves, openable } from "./doors.ts";
import { coil } from "./cd163.ts";
import { carLodBody, drawCar, roundedOutline, truckSpec, type CarDef } from "./usTransit.ts";
import { bogieParts, fitUnit } from "./lodUnits.ts";
import type { CoachLivery, WorldCoach } from "./worldCoaches.ts";

const c = (hex: string, r = 0.45) => paint(hex, r);
type At = (d: number) => number;

const BAND = [1.85, 2.585] as const;
const SILL = 1.955, HEAD = 2.535;
const ROOF_BLUE = c("#efebdd", 0.6), ROOF_WHITE = c("#eef2f4", 0.5);

export const IR_ICF: WorldCoach = {
  length: 22.3, W: 1.605, Y: 1.42, S: 3.3, C: 4.025, B: 0.87, A: 1.02, rows: [[SILL, HEAD]], doorIn: 1.42, doorW: 0.96, door: [1.28, 3.14],
  bogieCentres: 14.783, wheelR: 0.4575, wheelbase: 2.896, coupler: "buffers", maxspeed: 110,
  types: {
    sleeper: { title: "Sleeper class", windows: 18, windowW: 0.66, number: "05281/C", weight: 48 },
    general: { title: "General class", windows: 18, windowW: 0.6, number: "171024/C", weight: 46 },
  },
  liveries: {
    // mid blue with the light turquoise band round the windows, the toilet windows and the doors
    blue: { title: "IR blue", palette: { blue: c("#2a68ab"), pale: c("#b6f0ea", 0.5), roofG: ROOF_BLUE, jamb: c("#2c4258", 0.6), endWall: c("#23508a", 0.6) }, bands: [[0, BAND[0], "blue"], [BAND[0], BAND[1], "pale"], [BAND[1], 9, "blue"]], roof: "roofG", skirt: "blue" },
    // the older scheme: maroon all over, the silver roof, black ends
    maroon: { title: "Maroon", palette: { maroon: c("#b02431"), roofG: ROOF_WHITE, jamb: c("#8a1c27", 0.6), endWall: c("#26292c", 0.7) }, bands: [[0, 9, "maroon"]], roof: "roofG", skirt: "maroon" },
  },
};

/** The body over its ends; the buffer faces stand GAP beyond it. */
const L = 21.337;
const GAP = (IR_ICF.length - L) / 2;
const X: At = (d) => L / 2 - d;
/** The bogie centres. */
const PIVOTS = [L / 2 - IR_ICF.bogieCentres / 2, L / 2 + IR_ICF.bogieCentres / 2] as const;

/** A door's recess, its leaf in it, how deep it stands. */
const DOOR = [1.42, 2.38] as const, LEAF_IN = 0.1, RECESS = 0.085;
const DOOR_Y = [1.28, 3.14] as const;
/** The general coach's middle door (opposite each other on both sides). */
const MIDDLE = 9.83;
const TOILET = [0.16, 0.86] as const;

type Span = readonly [number, number];
const mirror = (sp: Span): Span[] => [[sp[0], sp[1]], [L - sp[1], L - sp[0]]];

/** What differs from coach to coach. */
interface Plan {
  maroon: boolean;
  windows: Span[];
  doors: Span[];
  /** The louvres' columns in a window. */
  columns: number;
  /** Each window's shutter on a side, from the reader's left: S down, H half, O up. */
  shutters: string;
}

function planOf(unit: string, livery: string): Plan {
  const maroon = livery === "maroon", ends = mirror(DOOR);
  const row = (n: number, first: number, pitch: number, w: number): Span[] => Array.from({ length: n }, (_, i): Span => [first + i * pitch - w / 2, first + i * pitch + w / 2]);
  if (maroon) return { maroon, windows: row(9, L / 2 - 4 * 1.82, 1.82, 1.29), doors: ends, columns: 3, shutters: unit === "sleeper" ? "SSSSSSSSS" : "SHOSSOHSS" };
  if (unit === "sleeper") return { maroon, windows: row(18, 2.93, 0.91, 0.66), doors: ends, columns: 2, shutters: "SSSOSSOOHHOSSSHSSS" };
  return { maroon, windows: [...row(8, 2.93, 0.85, 0.6), ...row(10, 10.78, 0.85, 0.6)], doors: [ends[0]!, [MIDDLE - 0.48, MIDDLE + 0.48], ends[1]!], columns: 2, shutters: "OOOOHOOOOOOOHOOOOO" };
}

/** The distance d of the point e metres from the reader's left on side s. */
const read = (s: number, e: number): number => (s > 0 ? L - e : e);

const PALETTE: Record<string, MaterialSpec> = {
  ...INTERIOR_PALETTE, ...CARBODY_PALETTE,
  under: c("#2b2a29", 0.85), rim: c("#33383b", 0.7), rimLight: c("#cfd3d4", 0.45), frost: c("#8f918c", 0.5), shutter: c("#d3e6ee", 0.45), shutterWhite: c("#f2f5f7", 0.45), slat: c("#8a9ca6", 0.6), slatWhite: c("#b4bcc2", 0.6), bar: c("#b9c0c2", 0.4),
  teal: c("#93e3d8", 0.5), signYellow: c("#ecc668", 0.5), letterW: c("#e8ebe8", 0.5), signRed: c("#b2323a", 0.5), orange: c("#ec7f2c", 0.5), board: c("#e2a72a", 0.5), boardText: c("#2b2320", 0.6), holder: c("#30353a", 0.7), plate: c("#5b6b78", 0.6),
  endYellow: c("#e2a128", 0.45), rail: c("#aeb0ac", 0.35), steps: c("#a59c90", 0.75), stepsRed: c("#bd7579", 0.7), box: c("#b9bcb8", 0.6), boxDark: c("#34373a", 0.75), seam: c("#8f8c84", 0.7), gutterShade: c("#23282d", 0.8),
  bellows: c("#4a4b48", 0.85), endDoor: c("#56626b", 0.6), treadPlate: c("#6f6f6a", 0.6), tailRed: c("#a3202a", 0.45), emblemRed: c("#c43a30", 0.45), emblemW: c("#f0e6c0", 0.45),
  bogie: c("#3d3a37", 0.8), bogieLight: c("#5b5650", 0.8), spring: c("#7b746b", 0.7), plank: c("#857d75", 0.8), axleCap: c("#8c857b", 0.7), axleCapWhite: c("#d9d8d0", 0.55), capSpot: c("#dcb22c", 0.5), damper: c("#4b5a63", 0.6),
  wheelRim: c("#77736e", 0.5), wheelDark: c("#46423f", 0.75), bufferSteel: c("#4c4b49", 0.6), bufferFace: c("#5f5b56", 0.6), hose: c("#1d1e20", 0.8), bufferCase: c("#85837d", 0.6),
};

function icfDef(unit: string, livery: string, l: CoachLivery, lod: boolean): CarDef {
  const s = IR_ICF, p = planOf(unit, livery), reach = s.wheelbase / 2 + s.wheelR + 0.25;
  return {
    spec: {
      length: L, W: s.W, Y: s.Y, S: s.S, C: s.C, lean: 0.99, arc: 7, roofPower: 2.35, B: s.B, wl: s.W - 0.1, A: s.A, wa: s.W - 0.055, edges: [], step: 1.6,
      cuts: PIVOTS.map((d) => [d - reach, d + reach] as const),
    },
    bands: l.bands, roof: l.roof, skirt: l.skirt, under: "under", ends: { d: 0, bands: l.bands, cap: "endWall" },
    // the windows are this module's own; the kit only needs their row from afar and for the cabin behind them
    windows: lod ? [{ y: [SILL, HEAD], spans: p.windows, frame: "rim" }] : [],
    doors: { spans: p.doors, y: DOOR_Y, glass: [2, 2.5], noStep: true },
    drawDoor: (m, b, Xb, sd, d0, d1) => { if (!lod) door(m, b, Xb, sd, d0, d1, p, l); return !lod; },
    // no cab: this only leaves the kit's narrow buffers out
    cabEnds: [1, -1], noCabCoupler: true, diaphragm: null,
    trucks: PIVOTS, truck: truckSpec(s.wheelbase, s.wheelR, s.B), drawTruck: (m, xc) => bogie(m, xc, p.maroon),
    coupler: "buffers", couplerY: 1.105, gap: [GAP, GAP],
    extras: (m, b, Xb) => { if (!lod) fittings(m, b, Xb, unit, p, l); },
  };
}

// --- drawing on the side -------------------------------------------------------------------------------------------

/** A convex polygon in (d, y) on the side, `off` its skin (negative: behind it). */
function flat(m: MeshBuilder, b: SliceBody, Xb: At, s: number, mat: string, pts: readonly Pt[], off: number): void {
  const tris: Pt[] = [];
  for (let k = 1; k + 1 < pts.length; k++) tris.push(pts[0]!, pts[k]!, pts[k + 1]!);
  sideDecal(m, b, Xb, s, mat, tris, off);
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** The same between two distances from the reader's left. */
const sign = (m: MeshBuilder, b: SliceBody, Xb: At, s: number, mat: string, e0: number, e1: number, y0: number, y1: number, off = 0.004): void => {
  const [p, q] = [read(s, e0), read(s, e1)];
  flat(m, b, Xb, s, mat, rect(Math.min(p, q), Math.max(p, q), y0, y1), off);
};

/** Letters from e0 to e1 (the reader's left to right), h high. */
function letters(m: MeshBuilder, b: SliceBody, Xb: At, s: number, mat: string, text: string, e0: number, e1: number, y: number, h: number, off = 0.004, bold = 0.15): void {
  const w = (e1 - e0) / strokeWidth(text, 1, 0.3), tris = strokeText(text.replace("/", " "), 0, y, h, w, 0.3 * w, false, h * bold);
  // the font has no slash
  const k = text.indexOf("/") * 1.3 * w, t = h * bold * 0.6;
  if (k >= 0) tris.push([k + 0.15 * w - t, y], [k + 0.15 * w + t, y], [k + 0.85 * w + t, y + h], [k + 0.15 * w - t, y], [k + 0.85 * w + t, y + h], [k + 0.85 * w - t, y + h]);
  sideDecal(m, b, Xb, s, mat, tris.map(([u, v]): Pt => [read(s, e0 + u), v]), off);
}

/** Devanagari letters as pen strokes in a box 1 by 1 under the head line; what stands beside the stem at 0.8. */
const HINDI: Record<string, ReadonlyArray<readonly Pt[]>> = {
  u: [[[0.5, 1], [0.5, 0.8], [0.25, 0.72]], [[0.4, 0.66], [0.72, 0.56], [0.76, 0.25], [0.45, 0.05], [0.12, 0.25]]],
  r: [[[0.45, 1], [0.6, 0.78], [0.5, 0.55], [0.22, 0.5], [0.65, 0]]],
  re: [[[0.45, 1], [0.6, 0.78], [0.5, 0.55], [0.22, 0.5], [0.65, 0]], [[0.5, 1], [0.2, 1.34]]],
  sh: [[[0.8, 1], [0.8, 0]], [[0.8, 0.86], [0.42, 0.88], [0.14, 0.76], [0.3, 0.56], [0.5, 0.7], [0.36, 0.4], [0.12, 0.32], [0.55, 0.04]]],
  y: [[[0.8, 1], [0.8, 0]], [[0.2, 1], [0.38, 0.7], [0.18, 0.5], [0.4, 0.3], [0.8, 0.38]]],
  n: [[[0.8, 1], [0.8, 0]], [[0.8, 0.55], [0.3, 0.55], [0.2, 0.38], [0.36, 0.3]]],
  aa: [[[0.5, 1], [0.5, 0]]],
  s: [[[0.8, 1], [0.8, 0]], [[0.35, 1], [0.4, 0.62], [0.12, 0.5], [0.45, 0.08]], [[0.34, 0.52], [0.8, 0.52]]],
  h: [[[0.5, 1], [0.5, 0.82], [0.2, 0.7], [0.65, 0.55], [0.3, 0.32], [0.62, 0.02]]],
  pu: [[[0.8, 1], [0.8, 0], [0.4, -0.26]], [[0.18, 1], [0.18, 0.55], [0.42, 0.42], [0.8, 0.5]]],
  di: [[[0.1, 0], [0.1, 1], [0.35, 1.3], [0.7, 1.05]], [[0.66, 1], [0.66, 0.8], [0.36, 0.7], [0.32, 0.42], [0.58, 0.38], [0.74, 0.04]]],
  l: [[[0.12, 0.35], [0.25, 0.65], [0.42, 0.35], [0.55, 0.62], [0.95, 0.45]]],
  lii: [[[0.05, 0.35], [0.18, 0.65], [0.34, 0.35], [0.46, 0.62], [0.62, 0.5]], [[0.62, 1], [0.62, 0]], [[0.9, 0], [0.9, 1], [0.66, 1.3], [0.4, 1]]],
};

/** A Hindi word from e0 to e1 under one head line at y + h. */
function hindi(m: MeshBuilder, b: SliceBody, Xb: At, s: number, mat: string, word: readonly string[], e0: number, e1: number, y: number, h: number, off = 0.004, bold = 0.14): void {
  const w = (e1 - e0) / word.length, t = h * bold, tris: Pt[] = [];
  const bar = (p: Pt, q: Pt): void => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]), [dx, dy] = [((q[0] - p[0]) / len) * (t / 2), ((q[1] - p[1]) / len) * (t / 2)];
    const k: Pt[] = [[p[0] - dx - dy, p[1] - dy + dx], [p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx]];
    tris.push(k[0]!, k[1]!, k[2]!, k[0]!, k[2]!, k[3]!);
  };
  word.forEach((g, i) => { for (const line of HINDI[g]!) for (let j = 1; j < line.length; j++) bar([(i + line[j - 1]![0]) * w, line[j - 1]![1] * h], [(i + line[j]![0]) * w, line[j]![1] * h]); });
  bar([0.02, h], [e1 - e0 - 0.02, h]);
  sideDecal(m, b, Xb, s, mat, tris.map(([u, v]): Pt => [read(s, e0 + u), y + v]), off);
}

/** An upright prism with both its ends, whichever way its outline (x, z) winds. */
function post(m: MeshBuilder, mat: string, outline: readonly Pt[], y0: number, y1: number): void {
  let area = 0;
  outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]!; area += p[0] * q[1] - q[0] * p[1]; });
  const ring = area > 0 ? outline.map((_, i) => outline[outline.length - 1 - i]!) : [...outline];
  m.prism(mat, ring, y0, y1);
  m.cap(mat, ring, y0, false);
}

/** The roof's outline on side s at d from ya up to yb, `off` its skin: every corner of the arc between them. */
function roofLine(b: SliceBody, Xb: At, s: number, d: number, ya: number, yb: number, off: number): Vec3[] {
  const ys = [ya, ...halfSlice(b, d).map((p) => p[1]).filter((y) => y > Math.max(ya, b.S(d)) + 0.02 && y < yb - 0.02), yb];
  return ys.map((y) => { const q = surfacePoint(b, d, y, s); return [Xb(d), y + q.n[1] * off, s * q.p[0] + q.n[2] * off]; });
}

/** A strip of the roof between two of its lines. */
function roofStrip(m: MeshBuilder, mat: string, p: readonly Vec3[], q: readonly Vec3[], s: number): void {
  for (let k = 0; k + 1 < p.length; k++) m.facets(mat, [p[k]!, q[k]!, q[k + 1]!, p[k]!, q[k + 1]!, p[k + 1]!], [0, 0.7, s]);
}

/** The cover over a door: a plate bulging off the roof, its lower lip flush with the gutter, the pressed edge round its arch. */
function doorCover(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d0: number, d1: number): void {
  const [ya, yb] = [3.35, 3.7], out = 0.035, g = 0.03;
  const line = (d: number, y1: number, off: number): Vec3[] => roofLine(b, Xb, s, d, ya, y1, off);
  // the plate, its top corners cut
  const cols: readonly Span[] = [[d0, 3.52], [d0 + 0.16, yb], [d1 - 0.16, yb], [d1, 3.52]];
  const top = cols.map(([d, y]) => { const q = surfacePoint(b, d, y, s); return { hi: [Xb(d), y + q.n[1] * out, s * q.p[0] + q.n[2] * out] as Vec3, lo: [Xb(d), y + q.n[1] * 0.004 + g, s * q.p[0] + q.n[2] * 0.004] as Vec3 }; });
  roofStrip(m, "roofG", line(d0 + 0.16, yb, out), line(d1 - 0.16, yb, out), s);
  for (const [a, e] of [[d0, d0 + 0.16], [d1, d1 - 0.16]] as const) {
    const p = line(a, 3.52, out), q = line(e, 3.52, out);
    roofStrip(m, "roofG", p, q, s);
    const inner = line(e, yb, out);
    m.facets("roofG", [p[p.length - 1]!, q[q.length - 1]!, inner[inner.length - 1]!], [0, 0.7, s]);
    // the side edge
    const skin = line(a, 3.52, 0), dir = Math.sign(Xb(a) - Xb(e));
    for (let k = 0; k + 1 < p.length; k++) m.facets("seam", [p[k]!, p[k + 1]!, skin[k + 1]!, p[k]!, skin[k + 1]!, skin[k]!], [dir, 0, 0]);
  }
  // the shadow of its pressed edge, round the arch
  const lip = (d: number, y: number): Vec3 => { const q = surfacePoint(b, d, y, s); return [Xb(d), y + q.n[1] * (out + 0.006), s * q.p[0] + q.n[2] * (out + 0.006)]; };
  for (let k = 0; k + 1 < cols.length; k++) { const [p, q] = [cols[k]!, cols[k + 1]!]; m.facets("seam", [lip(p[0], p[1]), lip(q[0], q[1]), lip(q[0], q[1] - 0.022), lip(p[0], p[1]), lip(q[0], q[1] - 0.022), lip(p[0], p[1] - 0.022)], [0, 0.7, s]); }
  for (let k = 0; k + 1 < top.length; k++) m.facets("seam", [top[k]!.hi, top[k + 1]!.hi, top[k + 1]!.lo, top[k]!.hi, top[k + 1]!.lo, top[k]!.lo], [0, 1, 0.2 * s]);
}

// --- windows and doors ---------------------------------------------------------------------------------------------

/** One window: its dark rim, the pane or the louvred shutter behind it, the bars across. `lift` moves it with a recessed leaf. */
function oneWindow(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d0: number, d1: number, state: string, p: Plan, bars: number, lift = 0): void {
  const sh = p.maroon ? "shutterWhite" : "shutter", r = 0.1;
  const at = (mat: string, a: number, e: number, y0: number, y1: number, off: number): void => flat(m, b, Xb, s, mat, rect(a, e, y0, y1), lift + off);
  const inner = (y0: number, mat: string): void => flat(m, b, Xb, s, mat, roundedOutline(d0 + 0.025, d1 - 0.025, y0, HEAD - 0.035, r - 0.02), lift + 0.006);
  flat(m, b, Xb, s, p.maroon ? "rimLight" : "rim", roundedOutline(d0, d1, SILL, HEAD, r), lift + 0.003);
  inner(SILL + 0.02, state === "S" ? sh : "glass");
  // where the louvres hang: the whole window, its upper half, or only the raised pane's foot in its head
  const foot = state === "S" ? SILL + 0.11 : state === "H" ? HEAD - 0.3 : HEAD - 0.1;
  if (state !== "S") at(sh, d0 + 0.06, d1 - 0.06, foot, HEAD - 0.045, 0.009);
  if (state !== "O") {
    const cw = (d1 - d0 - 0.1) / p.columns, n = Math.round((HEAD - 0.06 - foot) / 0.064);
    for (let k = 0; k < p.columns; k++)
      for (let i = 0; i < n; i++) { const y = foot + 0.012 + i * 0.064; at(p.maroon ? "slatWhite" : "slat", d0 + 0.05 + k * cw + 0.022, d0 + 0.05 + (k + 1) * cw - 0.022, y, y + 0.02, 0.0115); }
  }
  for (let k = 0; k < bars; k++) {
    const y = SILL + 0.1 + ((HEAD - SILL - 0.2) * k) / (bars - 1);
    at("bar", d0 - 0.012, d1 + 0.012, y - 0.008, y + 0.008, 0.03);
  }
}

/** A door: the leaf set back between dark jambs, hinged at the side toward the car's end; it swings into the vestibule. */
function door(m: MeshBuilder, b: SliceBody, Xb: At, s: number, d0: number, d1: number, p: Plan, l: CoachLivery): void {
  const [y0, y1] = [DOOR_Y[0] + 0.02, DOOR_Y[1] - 0.02], [a, e] = [d0 + 0.02, d1 - 0.02];
  const pt = (d: number, y: number, off: number): Vec3 => [Xb(d), y, sideAt(b, d, y, s).z + s * off];
  const quad = (mat: string, q: Vec3[], n: Vec3): void => m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
  m.scope("doorway", () => {
    const fwd = Math.sign(Xb(0) - Xb(1));
    // the jambs slope in to the leaf, the head and the sill close the recess
    quad("jamb", [pt(a, y0, 0), pt(a, y1, 0), pt(a + LEAF_IN, y1, -RECESS), pt(a + LEAF_IN, y0, -RECESS)], [-fwd * 0.6, 0, s]);
    quad("jamb", [pt(e, y0, 0), pt(e, y1, 0), pt(e - LEAF_IN, y1, -RECESS), pt(e - LEAF_IN, y0, -RECESS)], [fwd * 0.6, 0, s]);
    quad("jamb", [pt(a, y1, 0), pt(e, y1, 0), pt(e - LEAF_IN, y1, -RECESS), pt(a + LEAF_IN, y1, -RECESS)], [0, -1, 0]);
    quad("treadPlate", [pt(a, y0, 0), pt(e, y0, 0), pt(e - LEAF_IN, y0, -RECESS), pt(a + LEAF_IN, y0, -RECESS)], [0, 1, 0]);
    // under the sill: the dark well over the first step
    flat(m, b, Xb, s, "jamb", rect(a, e, 1.03, y0 - 0.005), 0.003);
  });
  const [u0, u1] = [a + LEAF_IN, e - LEAF_IN], xs = [Xb(u0), Xb(u1)].sort((q, w) => q - w) as [number, number];
  // toward the nearer end of the car
  const hinge = (d0 + d1) / 2 < L / 2 ? u0 : u1;
  const leaf = doorLeaves(xs[0], xs[1], s, { kind: "swing", leaves: 1, from: Xb(hinge) === xs[0] ? "low" : "high" })[0]!;
  const hz = sideAt(b, u0, 2, s).z - s * RECESS;
  openable(m, (mm, o) => mm.moved(leaf.move(o, hz), () => {
    const face = (mat: string, d: Span, y: Span, off: number): void => flat(mm, b, Xb, s, mat, rect(d[0], d[1], y[0], y[1]), -RECESS + off);
    mm.scope("leaf", () => {
      for (const [q, w, mat] of l.bands) { const [lo, hi] = [Math.max(q, y0), Math.min(w, y1)]; if (hi > lo + 1e-6) face(mat, [u0, u1], [lo, hi], 0); }
      // its back, seen when it stands open
      quadBack(mm, [pt(u0, y0, -RECESS - 0.03), pt(u1, y0, -RECESS - 0.03), pt(u1, y1, -RECESS - 0.03), pt(u0, y1, -RECESS - 0.03)], s);
      if (!p.maroon && p.doors.length > 2) face("orange", [u0, u1], [1.68, 1.78], 0.003);
      const h = hinge === u0 ? u1 - 0.08 : u0 + 0.08;
      face(p.maroon ? "capSpot" : "endYellow", [h - 0.045, h + 0.045], [1.72, 1.75], 0.012);
    });
    mm.scope("glass", () => oneWindow(mm, b, Xb, s, u0 + 0.05, u1 - 0.05, p.shutters.includes("OO") && p.doors.length > 2 ? "H" : "S", p, 7, -RECESS));
  }));
}
function quadBack(m: MeshBuilder, q: Vec3[], s: number): void { m.facets("jamb", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 0, -s]); }

function windows(m: MeshBuilder, b: SliceBody, Xb: At, p: Plan): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right windows" : "left windows", () => {
      p.windows.forEach(([a, e], i) => m.scope(`window ${i + 1}`, () => {
        const k = s > 0 ? p.windows.length - 1 - i : i;
        // the general coach's windows beside its middle door have more bars
        const beside = p.doors.length > 2 && (i === 7 || i === 8);
        oneWindow(m, b, Xb, s, a, e, p.shutters[k]!, p, beside ? 7 : 4);
      }));
      for (const [a, e] of mirror(TOILET)) m.scope("toilet window", () => {
        if (p.maroon) return oneWindow(m, b, Xb, s, a, e, "S", { ...p, columns: 2 }, 5);
        flat(m, b, Xb, s, "rim", roundedOutline(a, e, SILL - 0.01, HEAD + 0.01, 0.12), 0.003);
        flat(m, b, Xb, s, "frost", roundedOutline(a + 0.025, e - 0.025, SILL + 0.015, HEAD - 0.03, 0.1), 0.006);
        for (let k = 0; k < 6; k++) { const d = a + 0.09 + ((e - a - 0.18) * k) / 5; flat(m, b, Xb, s, "bar", rect(d - 0.009, d + 0.009, SILL - 0.03, HEAD + 0.03), 0.03); }
      });
    });
}

// --- lettering -----------------------------------------------------------------------------------------------------

function marks(m: MeshBuilder, b: SliceBody, Xb: At, s: number, unit: string, p: Plan): void {
  const put = (mat: string, e0: number, e1: number, y0: number, y1: number, off = 0.004): void => sign(m, b, Xb, s, mat, e0, e1, y0, y1, off);
  const roundel = (e: number, y: number): void => m.scope("emblem", () => {
    surfaceDisc(m, b, Xb, read(s, e), y, s, "emblemRed", 0.13, 0.005, 0.004, 14);
    surfaceDisc(m, b, Xb, read(s, e), y, s, "emblemW", 0.085, 0.008, 0.002, 10);
  });
  const holder = (e0: number, e1: number, y0: number, y1: number): void => m.scope("holder", () => { put("plate", e0, e1, y0 + 0.02, y1 - 0.02); for (const e of [e0, e1]) put("holder", e - 0.03, e + 0.03, y0, y1, 0.03); });
  if (p.maroon) {
    m.scope("number", () => { hindi(m, b, Xb, s, "signYellow", ["u", "re"], 6.82, 7.2, 2.985, 0.145); letters(m, b, Xb, s, "signYellow", "NR", 6.84, 7.2, 2.735, 0.17); letters(m, b, Xb, s, "signYellow", "014133", 7.47, 8.7, 2.83, 0.17); });
    roundel(13.42, 1.72);
    // LIFT HERE, SIDE FILLING: small print by the side's foot
    put("signYellow", 6.75, 7.05, 1.28, 1.3);
    put("signYellow", 9.35, 9.65, 1.28, 1.3);
    return;
  }
  if (unit === "sleeper") {
    m.scope("number", () => { hindi(m, b, Xb, s, "teal", ["u", "re"], 5.42, 5.88, 2.93, 0.19); letters(m, b, Xb, s, "teal", "NR", 5.46, 5.88, 2.65, 0.2); letters(m, b, Xb, s, "teal", "05281/C", 6.0, 7.06, 2.87, 0.215); });
    m.scope("class", () => { hindi(m, b, Xb, s, "teal", ["sh", "y", "n", "y", "aa", "n"], 14.4, 15.4, 2.99, 0.13); letters(m, b, Xb, s, "teal", "SLEEPER", 14.36, 15.44, 2.75, 0.17); });
    holder(8.7, 10.03, 3.04, 3.22);
    holder(11.34, 12.54, 3.04, 3.22);
    holder(10.6, 10.82, 2.63, 2.88);
    m.scope("small print", () => {
      // the berths over every other window, the emergency windows in red, the seat panels by the doors
      for (let k = 0; k < 9; k++) for (const q of [-0.07, 0.02]) put("letterW", 3.385 + k * 1.82 + q, 3.385 + k * 1.82 + q + 0.06, 2.6, 2.655);
      for (const e of [6.57, 14.76]) { put("signRed", e - 0.33, e + 0.33, 2.605, 2.64); put("signRed", e - 0.33, e + 0.33, 1.79, 1.825); }
      for (const e of [2.6, L - 2.95]) { put("teal", e, e + 0.36, 2.72, 2.9); put("blue", e + 0.02, e + 0.34, 2.74, 2.88, 0.007); put("teal", e + 0.05, e + 0.31, 2.795, 2.825, 0.01); }
      letters(m, b, Xb, s, "teal", "ENTRY", 0.94, 1.28, 2.82, 0.07);
      letters(m, b, Xb, s, "teal", "RESERVATION", 0.78, 1.34, 2.61, 0.06);
      put("letterW", 0.6, 0.9, 2.7, 2.84);
      put("signRed", 0.62, 0.84, 3.0, 3.16, 0.05);
    });
    roundel(10.68, 1.6);
    return;
  }
  // NR 171024/C: everything set out from the middle door, as far as the photograph reaches
  const e = s > 0 ? L - MIDDLE : MIDDLE, at = (off: number): number => e - off;
  m.scope("number", () => { hindi(m, b, Xb, s, "letterW", ["u", "re"], at(5.2), at(4.8), 2.93, 0.17); letters(m, b, Xb, s, "letterW", "NR", at(5.17), at(4.78), 2.66, 0.18); letters(m, b, Xb, s, "letterW", "171024/C", at(4.05), at(2.75), 2.87, 0.195); });
  m.scope("name board", () => {
    put("holder", at(2.64), at(1.1), 2.97, 3.25, 0.012);
    put("board", at(2.6), at(1.14), 2.99, 3.23, 0.03);
    hindi(m, b, Xb, s, "boardText", ["s", "h", "aa", "r", "n", "pu", "r"], at(2.54), at(1.98), 3.06, 0.1, 0.034, 0.17);
    hindi(m, b, Xb, s, "boardText", ["di", "l", "lii"], at(1.55), at(1.2), 3.06, 0.1, 0.034, 0.17);
    for (const y of [3.09, 3.13]) put("boardText", at(1.9), at(1.63), y, y + 0.014, 0.034);
  });
  m.scope("orange line", () => {
    const hi: Span = [1.68, 1.78], lo: Span = [1.35, 1.44], step = at(4.5), tip = at(3.75), w = 0.26;
    // the left edge of the stroke between the two lines
    const edge = (y: number): number => step + ((tip - w - step) * (hi[1] - y)) / (hi[1] - lo[0]);
    const run = (e0: number, e1: number, y: Span): void => {
      // broken at the doors' recesses
      const cuts = p.doors.map(([a, q]): Span => (s > 0 ? [L - q, L - a] : [a, q])).sort((f, g) => f[0] - g[0]);
      let from = e0;
      for (const [a, q] of cuts) { if (q < e0 || a > e1) continue; put("orange", from, a, y[0], y[1]); from = q; }
      put("orange", from, e1, y[0], y[1]);
    };
    run(tip, L - 0.13, hi);
    const poly = (pts: readonly Pt[]): void => flat(m, b, Xb, s, "orange", pts.map(([q, y]): Pt => [read(s, q), y]), 0.004);
    poly([[step + w, hi[1]], [tip, hi[1]], [tip, hi[0]], [edge(hi[0]) + w, hi[0]]]);
    poly([[step, hi[1]], [step + w, hi[1]], [tip, lo[0]], [tip - w, lo[0]]]);
    poly([[step, lo[1]], [edge(lo[1]), lo[1]], [tip - w, lo[0]], [step, lo[0]]]);
    run(0.13, step, lo);
  });
}

// --- the ends ------------------------------------------------------------------------------------------------------

/** One end, drawn at +X: v runs to the right of a reader standing on the track. */
function endWall(m: MeshBuilder, p: Plan): void {
  const x = L / 2;
  const at = (v: number, y: number, out: number): Vec3 => [x + out, y, -v];
  const bar = (mat: string, v0: number, v1: number, y0: number, y1: number, a: number, q: number): void => block(m, mat, x + a, x + q, y0, y1, -v1, -v0);
  const hose = (mat: string, r: number, n: number, pts: readonly Vec3[]): void => { for (let k = 0; k + 1 < pts.length; k++) m.rod(mat, at(...pts[k]!), at(...pts[k + 1]!), r, n, k === 0 || k + 2 === pts.length); };
  const letter = (text: string, v0: number, y: number, h: number, w: number): void => m.facets("letterW", strokeText(text, v0, y, h, w, w * 0.3, false, h * 0.15).map(([v, q]) => at(v, q, 0.004)), [1, 0, 0]);
  m.scope("vestibule", () => {
    // the fat rubber tubes either side and over the doorway, squeezed flat between two coaches
    for (const v of [-1, 1]) {
      const ring: Pt[] = [[-0.02, 0.5], [0.3, 0.5], [0.4, 0.54], [0.44, 0.62], [0.44, 0.7], [0.4, 0.78], [0.3, 0.82], [-0.02, 0.82]].map(([o, w]): Pt => [x + o!, v * w!]);
      post(m, "bellows", ring, 1.2, 3.28);
    }
    const over: Pt[] = [[-0.02, 3.28], [0.3, 3.28], [0.4, 3.32], [0.44, 3.4], [0.44, 3.46], [0.4, 3.54], [0.3, 3.58], [-0.02, 3.58]].map(([o, y]): Pt => [x + o!, y!]);
    m.sweep("bellows", "z", over, -0.82, over, 0.82);
    // the end door in its frame and the bridge plate before it
    bar("rim", -0.5, 0.5, 1.28, 3.28, 0, 0.012);
    bar("endDoor", -0.39, 0.39, 1.3, 3.2, 0.012, 0.03);
    bar("rim", -0.24, 0.24, 2.1, 2.8, 0.03, 0.036);
    bar("glass", -0.2, 0.2, 2.14, 2.76, 0.036, 0.042);
    bar("treadPlate", -0.5, 0.5, 1.2, 1.27, 0, 0.4);
  });
  m.scope("ladder", () => {
    // bent irons up the wall beside the gangway
    for (let k = 0; k < 5; k++) { const y = 1.98 + k * 0.32; hose("rail", 0.013, 4, [[-1.2, y, 0], [-1.2, y, 0.07], [-0.88, y, 0.07], [-0.88, y, 0]]); }
  });
  m.scope("conduit", () => {
    // the lighting box in the upper corner, its pipe down the wall
    bar("box", 1.14, 1.4, 2.96, 3.24, 0, 0.16);
    bar("rim", 1.2, 1.32, 2.84, 2.96, 0.02, 0.12);
    hose("rail", 0.018, 5, [[1.27, 2.84, 0.06], [1.36, 2.0, 0.05], [1.36, 1.35, 0.05]]);
    bar("box", 0.98, 1.2, 1.72, 1.9, 0, 0.07);
  });
  m.scope("tail lamp", () => {
    const drum = (r: number): Pt[] => ngon(12, r, 0, 1.08, 1.62).map(([z, y]): Pt => [z, y]);
    m.sweep("tailRed", "x", drum(0.085), x, drum(0.1), x + 0.17);
    m.sweep("lampRed", "x", drum(0.075), x + 0.17, drum(0.06), x + 0.185);
  });
  m.scope("data panel", () => {
    if (p.maroon) { letter("DLI", -1.52, 2.62, 0.1, 0.052); letter("DIVN", -1.52, 2.45, 0.1, 0.052); }
    // the overhaul tables stencilled under it
    for (const y of [2.32, 2.24, 2.16, 1.94, 1.86, 1.78]) bar("letterW", -1.5, -1.27, y, y + 0.014, 0, 0.004);
    for (const v of [-1.5, -1.385, -1.284]) for (const y of [2.174, 1.794]) bar("letterW", v, v + 0.014, y, y + 0.146, 0, 0.0035);
  });
  m.scope("draw gear", () => {
    // the headstock under the wall
    bar("under", -1.42, 1.42, 0.8, 0.87, -0.3, 0.02);
    for (const v of [-0.978, 0.978])
      m.scope(v < 0 ? "left buffer" : "right buffer", () => {
        const tube = (mat: string, r0: number, a: number, r1: number, q: number, n: number): void => { const ring = (r: number): Pt[] => ngon(n, r, Math.PI / n, -v, 1.105); m.sweep(mat, "x", ring(r0), x + a, ring(r1), x + q); };
        bar("bufferSteel", v - 0.19, v + 0.19, 0.93, 1.28, 0, 0.03);
        tube("bufferCase", 0.125, 0.03, 0.115, 0.25, 10);
        tube("bufferSteel", 0.085, 0.25, 0.085, GAP - 0.07, 8);
        tube("bufferSteel", 0.13, GAP - 0.07, 0.228, GAP - 0.035, 16);
        tube("bufferFace", 0.228, GAP - 0.035, 0.215, GAP, 16);
      });
    m.scope("screw coupling", () => {
      bar("bufferSteel", -0.17, 0.17, 0.94, 1.18, 0, 0.05);
      bar("bufferCase", -0.035, 0.035, 1.0, 1.1, 0.05, 0.3);
      bar("bufferCase", -0.035, 0.035, 1.06, 1.19, 0.26, 0.33);
      // the links hang from the hook, the screw between them
      for (const v of [-0.075, 0.075]) { hose("bufferCase", 0.018, 5, [[v, 1.07, 0.2], [v, 0.78, 0.24]]); hose("bufferCase", 0.018, 5, [[v, 0.7, 0.25], [v * 0.8, 0.42, 0.24]]); }
      bar("bufferCase", -0.1, 0.1, 0.75, 0.81, 0.21, 0.27);
      bar("bufferCase", -0.1, 0.1, 0.67, 0.73, 0.22, 0.28);
      hose("spring", 0.026, 6, [[0, 0.94, 0.225], [0, 0.55, 0.25]]);
      bar("bufferCase", -0.08, 0.08, 0.4, 0.44, 0.22, 0.26);
    });
    m.scope("brake hoses", () => {
      for (const v of [-0.42, 0.42, -0.6, 0.6]) {
        bar("bufferCase", v - 0.04, v + 0.04, 0.98, 1.08, 0, 0.1);
        hose("hose", 0.03, 4, [[v, 1.02, 0.1], [v, 0.88, 0.2], [v, 0.55, 0.21], [v * 0.9, 0.42, 0.12]]);
      }
    });
  });
}

// --- the bogie -----------------------------------------------------------------------------------------------------

/** One side of the ICF bogie, drawn at +Z round x = xc. */
function bogieSide(m: MeshBuilder, xc: number, maroon: boolean): void {
  const R = IR_ICF.wheelR, half = IR_ICF.wheelbase / 2;
  const bar = (mat: string, a: number, q: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, xc + a, xc + q, y0, y1, z0, z1);
  m.scope("side frame", () => {
    bar("bogie", -2.0, 2.0, 0.75, 0.93, 0.98, 1.16);
    // the hanger brackets either side of the bolster, their links down to the plank
    for (const k of [-1, 1]) {
      for (const q of [0.76, 0.9]) bar("bogieLight", k * q - 0.022, k * q + 0.022, 0.24, 0.76, 1.24, 1.29);
      bar("bogieLight", Math.min(k * 0.74, k * 0.93), Math.max(k * 0.74, k * 0.93), 0.2, 0.27, 1.12, 1.31);
      bar("bogie", Math.min(k * 0.72, k * 0.95), Math.max(k * 0.72, k * 0.95), 0.74, 0.86, 1.16, 1.32);
      bar("bogieLight", k * 0.6 - 0.025, k * 0.6 + 0.025, 0.28, 0.8, 1.2, 1.25);
    }
  });
  for (const k of [-1, 1])
    m.scope(k < 0 ? "axle box 1" : "axle box 2", () => {
      const x = xc + k * half;
      const drum = (mat: string, r: number, z0: number, z1: number, n: number): void => { const ring = ngon(n, r, Math.PI / n, x, R); m.sweep(mat, "z", ring, z0, ring, z1); };
      drum("bogieLight", 0.17, 0.9, 1.19, 10);
      drum(maroon ? "axleCapWhite" : "axleCap", 0.145, 1.19, 1.25, 12);
      drum(maroon ? "capSpot" : "axleCap", 0.05, 1.25, 1.262, 6);
      for (const w of [-1, 1]) {
        // the wing the spring stands on, falling away from the box
        const wing: Pt[] = w > 0 ? [[x + 0.1, 0.25], [x + 0.46, 0.25], [x + 0.46, 0.3], [x + 0.13, 0.5]] : [[x - 0.13, 0.5], [x - 0.46, 0.3], [x - 0.46, 0.25], [x - 0.1, 0.25]];
        m.sweep("bogie", "z", wing, 0.99, wing, 1.15);
        coil(m, "spring", x + w * 0.31, 1.08, 0.3, 0.75, 0.138, 4, 7);
        // the safety strap outside it
        bar("bogieLight", k * half + w * 0.48 - 0.02, k * half + w * 0.48 + 0.02, 0.21, 0.76, 1.04, 1.12);
      }
      // the brake block on the wheel's inner side
      bar("bogieLight", k * (half - R - 0.06) - 0.045, k * (half - R - 0.06) + 0.045, 0.3, 0.62, 0.67, 0.79);
    });
  m.scope("bolster springs", () => {
    const Z = 1.27;
    const oval = (a: number, w: number): Pt[] => [[-a, -w * 0.5], [-a + 0.09, -w], [a - 0.09, -w], [a, -w * 0.5], [a, w * 0.5], [a - 0.09, w], [-a + 0.09, w], [-a, w * 0.5]].map(([u, v]): Pt => [xc + u!, Z + v!]);
    const slab = (mat: string, a: number, w: number, y0: number, y1: number): void => post(m, mat, oval(a, w), y0, y1);
    slab("plank", 0.7, 0.18, 0.225, 0.27);
    for (const k of [-1, 1]) coil(m, "spring", xc + k * 0.29, Z, 0.27, 0.62, 0.155, 3, 9);
    // the bolster's end over both: a web between two flanges
    slab("bogieLight", 0.48, 0.165, 0.62, 0.73);
    slab("plank", 0.5, 0.18, 0.73, 0.75);
    // the damper before them
    const tube = (mat: string, r: number, y0: number, y1: number): void => post(m, mat, ngon(8, r, Math.PI / 8, xc, 1.49), y0, y1);
    tube("damper", 0.052, 0.27, 0.46);
    tube("damper", 0.07, 0.46, 0.76);
    tube("bogieLight", 0.03, 0.76, 0.81);
    bar("plank", -0.07, 0.07, 0.235, 0.27, 1.43, 1.55);
  });
}

function bogie(m: MeshBuilder, xc: number, maroon: boolean): void {
  const R = IR_ICF.wheelR, half = IR_ICF.wheelbase / 2;
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    // on a flat of the tread
    const x = xc + k * half, y = R * Math.cos(Math.PI / 24), axle = ngon(8, 0.08, 0, x, y);
    m.sweep("bogie", "z", axle, -0.95, axle, 0.95, false);
    for (const s of [1, -1]) {
      const tyre = ngon(24, R, Math.PI / 24, x, y), [a, q] = side(s, 0.665, 0.8);
      m.sweep("wheelRim", "z", tyre, a, tyre, q);
      const web = ngon(14, R * 0.84, 0, x, y).map(([u, h]): Vec3 => [u, h, s * 0.803]);
      m.facets("wheelDark", web.slice(1, -1).flatMap((v, i) => [web[0]!, v, web[i + 2]!]), [0, 0, s]);
    }
  });
  m.scope("side 1", () => bogieSide(m, xc, maroon));
  m.scope("side 2", () => m.turned(xc, () => bogieSide(m, xc, maroon)));
  m.scope("cross members", () => {
    block(m, "bogie", xc - 0.24, xc + 0.24, 0.5, 0.94, -1.1, 1.1);
    for (const k of [-1, 1]) {
      block(m, "bogie", xc + k * 0.66 - 0.07, xc + k * 0.66 + 0.07, 0.62, 0.9, -0.98, 0.98);
      block(m, "bogie", xc + k * 1.95 - 0.05, xc + k * 1.95 + 0.05, 0.76, 0.92, -0.98, 0.98);
      block(m, "bogieLight", xc + k * 0.93 - 0.04, xc + k * 0.93 + 0.04, 0.38, 0.46, -0.67, 0.67);
    }
  });
}

// --- everything else -----------------------------------------------------------------------------------------------

function fittings(m: MeshBuilder, b: SliceBody, Xb: At, unit: string, p: Plan, l: CoachLivery): void {
  const s0 = IR_ICF, body = l.bands[0]![2];
  const across = (d0: number, d1: number): [number, number] => [Math.min(Xb(d0), Xb(d1)), Math.max(Xb(d0), Xb(d1))];
  windows(m, b, Xb, p);
  m.scope("side skirts", () => {
    // the side's foot runs on over the bogies, whose bays are cut out of the floor behind it
    const reach = s0.wheelbase / 2 + s0.wheelR + 0.251;
    for (const c0 of PIVOTS) for (const s of [1, -1]) {
      const [x0, x1] = across(c0 - reach, c0 + reach), [lo, hi] = [s * (s0.W - 0.1), s * (s0.W - 0.055)];
      m.slab(body, [[x0, s0.B, lo], [x1, s0.B, lo], [x1, s0.A, hi], [x0, s0.A, hi]], [0, 0, -s * 0.05]);
    }
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right lettering" : "left lettering", () => marks(m, b, Xb, s, unit, p));
  if (!p.maroon) m.scope("end stripes", () => { for (const s of [1, -1]) for (const [a, e] of mirror([0.005, 0.125])) flat(m, b, Xb, s, "endYellow", rect(a, e, 1.42, s0.S - 0.02), 0.004); });
  if (!p.maroon) m.scope("end stripes' feet", () => {
    for (const s of [1, -1]) for (const [a, e] of mirror([0.005, 0.125])) {
      const P = (d: number, y: number, z: number): Vec3 => [Xb(d), y, s * (z + 0.004)];
      for (const [y0, z0, y1, z1] of [[s0.B, s0.W - 0.1, s0.A, s0.W - 0.055], [s0.A, s0.W - 0.055, s0.Y, s0.W]] as const) m.facets("endYellow", [P(a, y0, z0), P(e, y0, z0), P(e, y1, z1), P(a, y0, z0), P(e, y1, z1), P(a, y1, z1)], [0, -0.1, s]);
    }
  });
  m.scope("grab rails", () => {
    for (const [d0, d1] of p.doors) for (const s of [1, -1]) for (const d of [d0 - 0.01, d1 + 0.01]) {
      const z = s * (s0.W + 0.022), pt = (y: number, w: number): Vec3 => [Xb(d), y, w];
      m.rod("rail", pt(1.36, z), pt(2.62, z), 0.017, 6, false);
      for (const y of [1.36, 2.62]) m.rod("rail", pt(y, z), pt(y + (y < 2 ? -0.05 : 0.05), s * (s0.W - 0.03)), 0.016, 4, false);
    }
  });
  m.scope("steps", () => {
    const mat = p.maroon ? "stepsRed" : "steps";
    for (const [d0, d1] of p.doors) for (const s of [1, -1]) {
      const [x0, x1] = across(d0 + 0.03, d1 - 0.03);
      for (const x of [x0, x1 - 0.035]) block(m, mat, x, x + 0.035, 0.27, 0.93, ...side(s, 1.44, 1.52));
      for (const y of [0.27, 0.48, 0.69, 0.92]) block(m, mat, x0 + (y > 0.9 ? 0 : 0.035), x1 - (y > 0.9 ? 0 : 0.035), y, y + 0.03, ...side(s, 1.36, y > 0.9 ? 1.57 : 1.55));
    }
  });
  m.scope("roof", () => {
    for (const s of [1, -1]) {
      for (const [d0, d1] of p.doors) doorCover(m, b, Xb, s, d0 - 0.16, d1 + 0.16);
      flat(m, b, Xb, s, "gutterShade", rect(0, L, 3.27, 3.298), 0.003);
      // the joints of the roof sheets
      for (const d of [3.4, 6.95, L / 2 - 1.9, L / 2 + 1.9, L - 6.95, L - 3.4]) roofStrip(m, "seam", roofLine(b, Xb, s, d - 0.011, 3.33, 4.0, 0.006), roofLine(b, Xb, s, d + 0.011, 3.33, 4.0, 0.006), s);
    }
  });
  m.scope("underfloor", () => {
    // the tank box between each end and its steps, the pipe beside it
    for (const e of [0, L]) for (const s of [1, -1]) {
      const at = (q: number): number => (e === 0 ? q : L - q), [x0, x1] = across(at(0.32), at(1.12));
      block(m, p.maroon ? "boxDark" : "box", x0, x1, 0.4, 0.8, ...side(s, 0.75, 1.4));
      block(m, "under", x0 + 0.05, x1 - 0.05, 0.8, 0.88, ...side(s, 0.8, 1.3));
      const xp = Xb(at(1.25));
      m.rod("bogieLight", [xp, 0.38, s * 1.36], [xp, 0.9, s * 1.42], 0.025, 5);
    }
    // the battery box, long and black, a door in each half
    for (const s of [1, -1]) {
      const [x0, x1] = across(read(s, p.maroon ? 11.3 : 11.9), read(s, p.maroon ? 14.6 : 13.6));
      block(m, "boxDark", x0, x1, p.maroon ? 0.33 : 0.46, 0.865, ...side(s, 0.72, p.maroon ? 1.42 : 1.15));
      if (p.maroon) for (const [u, v] of [[x0 + 0.05, (x0 + x1) / 2 - 0.03], [(x0 + x1) / 2 + 0.03, x1 - 0.05]] as const) block(m, "holder", u, v, 0.38, 0.8, ...side(s, 1.42, 1.435));
    }
    // the sole bars' cross ties, the reservoirs and the brake cylinder between the bogies
    for (const z of [-0.45, 0.45]) block(m, "under", -4.6, 4.6, 0.72, 0.88, z - 0.06, z + 0.06);
    for (const x of [-4.1, -2.6, 0.4, 2.6, 4.1]) block(m, "under", x - 0.06, x + 0.06, 0.76, 0.88, -1.4, 1.4);
    for (const [x0, x1, z] of [[2.9, 4.4, 0.95], [-4.4, -2.9, -0.95]] as const) { const q = ngon(10, 0.19, 0, z, 0.64); m.sweep("boxDark", "x", q, x0, q, x1); }
    for (const x of [-3.4, 1.4]) { const q = ngon(10, 0.17, 0, 0, 0.62); m.sweep("bogieLight", "x", q, x, q, x + 0.6); }
    m.rod("bogieLight", [-4.7, 0.6, 0.2], [4.7, 0.6, 0.2], 0.025, 5);
    // the lifting pads under the sides
    if (p.maroon) for (const e of [4.95, L - 4.95]) for (const s of [1, -1]) block(m, body, ...across(e - 0.25, e + 0.25), 0.8, 0.87, ...side(s, 1.3, 1.49));
  });
  m.scope("front end", () => endWall(m, p));
  m.scope("rear end", () => m.turned(0, () => endWall(m, p)));
}

function pick(params: readonly ParamSpec[], v: ParamValues | undefined): { unit: string; key: string; l: CoachLivery } {
  const p = resolveParams(params, v), key = p.livery ?? Object.keys(IR_ICF.liveries)[0]!;
  return { unit: p.unit!, key, l: IR_ICF.liveries[key]! };
}

export function icfCoach(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder {
  const { unit, key, l } = pick(params, v);
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  drawCar(m, icfDef(unit, key, l, false), X);
  return m;
}

/** The distant model: the body with its bands, the window row (the maroon coach's white shutters apart, seven for the nine: the budget), the bogies. */
export function icfCoachLod(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder {
  const { unit, key, l } = pick(params, v), def = icfDef(unit, key, l, true);
  const body = carLodBody(def, X), far = Array.from({ length: 7 }, (_, i) => L / 2 + (i - 3) * 2.36);
  const windows = key === "maroon" ? far.map((d) => ({ u: [X(d) - 0.8, X(d) + 0.8] as const, y: [SILL, HEAD] as const, mat: "shutterWhite" })) : body.windows;
  return fitUnit({
    palette: { ...CARBODY_PALETTE, under: PALETTE.under!, shutterWhite: PALETTE.shutterWhite!, ...l.palette },
    bodies: [{ ...body, windows, front: { ...body.front, paint: [[IR_ICF.B, IR_ICF.C, "endWall"]] }, rear: { ...body.rear, paint: [[IR_ICF.B, IR_ICF.C, "endWall"]] } }],
    parts: [...bogieParts(PIVOTS.map((d) => [X(d), 2.0] as const), IR_ICF.B)],
  }, 100);
}
