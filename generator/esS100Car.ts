// The AVE S-100's cars behind the nose (esS100Nose.ts). The power car: the plain cab door between its
// handrails, the long framed machine-room panel, the grey hood over the gutter with its louvred bays, the
// slot and the notch beside the pantograph's well. The trailers: the plug doors with their tall narrow
// panes, the roof set in over the gutter, the hood that runs on from the power car over the first metres
// of the trailer beside it.
//
// Measured through the nose's cameras (esS100Shape.ts), mostly on photo-j29-336: gutter y 3.37; louvres
// d 6.95 - 13.6; slot d 13.4 - 16.4 y 3.78; notch d 18.1 - 19.5, y 3.79 - 4.07; panel d 6.28 - 21.5,
// y 1.58 - 2.63; handrails d 5.34 and 6.12, y 1.27 - 2.61; the trailers' purple y 1.13 - 1.29 under the
// grey to 1.37, windows y 1.9 - 2.55, their hood 3.99 m high 2.2 m behind the joint. The real end
// trailer is 21.85 m long; the series draws it 18.70 m, so its spare lengths of wall are shorter.
// Body d runs from the body's front end: a power car's JOIN behind its tip (`tip`).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { decal, outline, paint, plaque } from "./esS130Car.ts";
import { BODY, JOIN, JOIN_CROWN, JOIN_ROOF } from "./esS100Shape.ts";
import { openable, plugMove } from "./doors.ts";
import { BANDS, isAvlo, ribbon, RIBBONS } from "./esS100Nose.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";

type At = (d: number) => number;
export const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;

// ---------------------------------------------------------------------------
// the two bodies

/** The hood's section over the gutter, its crown 4.1 m. */
const HOOD: readonly Pt[] = [[1.2, 3.44], [1.06, 3.86], [0.97, 3.96], [0.75, 4.04], [0.4, 4.085]];
export const CROWN = 4.1;
/** The roof swelling from the cab's canopy into the hood: [body d, share of the hood's section, crown]. */
const SWELL: ReadonlyArray<readonly [number, number, number]> = [[0, 0, JOIN_CROWN], [0.4, 0.18, 3.87], [0.8, 0.5, 3.92], [1.2, 0.82, 3.96], [1.7, 1, 4.0], [3, 1, 4.06], [5, 1, CROWN]];
/** The power car's roof points at d, straight between SWELL's rows. */
function roofAt(d: number): Pt[] {
  const share = edgeAt(SWELL.map((r): Pt => [r[0], r[1]]), d), crown = edgeAt(SWELL.map((r): Pt => [r[0], r[2]]), d);
  const out: Pt[] = [[BODY.GUTTER, BODY.S]];
  for (let i = 0; i < HOOD.length; i++) { const a = JOIN_ROOF[i]!, b = HOOD[i]!, y = b[1] - (CROWN - crown) * [0, 0.55, 0.75, 0.95, 1][i]!; out.push([a[0] + (b[0] - a[0]) * share, a[1] + (y - a[1]) * share]); }
  out.push([0, crown]);
  return out;
}
/** The well the pantographs stand in: a real drop of the roof between the hood's edges, d span and floor. */
const WELL: Pt = [tip(14.4), tip(20.95)];
export const SEAT = 3.74;
/** The body's roof points at d, sunk in the well. */
function bodyRoof(d: number): Pt[] {
  const p = roofAt(d);
  return d > WELL[0] && d < WELL[1] ? [...p.slice(0, 4), [0.75, 4.04], [0.72, SEAT]] : p.slice(0, -1);
}
/** The trailer: its upright side's top, the gutter as high as the power car's, the low roof set in over it. */
export const TRAILER = { W: 1.452, KNEE: 2.95, lean: 0.965, S: 3.37, C: 3.55, FOOT: 1.3 } as const;
const TRAILER_ROOF: readonly Pt[] = [[1.25, TRAILER.S], [1.16, 3.43], [0.75, 3.51], [0.4, 3.54]];
export const TRAILER_BANDS = { grey: [1.29, 1.37], purple: [1.13, 1.29] } as const;

/** The kit's body given the real section: an upright side with the shoulder leaning in to the gutter, then the roof. */
export function s100Body(b: SliceBody, end: boolean): SliceBody {
  if (!end) return { ...b, wl: () => TRAILER.FOOT, wa: () => TRAILER.W, w: () => TRAILER.W, S: () => TRAILER.KNEE, lean: TRAILER.lean, C: () => TRAILER.C, arcProfile: () => TRAILER_ROOF };
  const st: number[] = [];
  for (const d of [...b.stations, ...SWELL.map((r) => r[0]), WELL[0], WELL[0] + 0.02, WELL[1] - 0.02, WELL[1]]) if (!st.some((q) => Math.abs(q - d) < 1e-6)) st.push(d);
  st.sort((p, q) => p - q);
  return { ...b, wl: () => BODY.FOOT, wa: () => BODY.W, w: () => BODY.W, S: () => BODY.KNEE, lean: 1, C: (d) => (d > WELL[0] && d < WELL[1] ? SEAT : edgeAt(SWELL.map((r): Pt => [r[0], r[2]]), d)), arcProfile: bodyRoof, stations: st };
}
/** The sides as sections [y, half width] for paint, up to the gutter. */
const POWER: readonly Pt[] = [[BODY.B, BODY.FOOT], [BODY.A, BODY.W], [BODY.KNEE, BODY.W], [BODY.S, BODY.GUTTER]];
const COACH: readonly Pt[] = [[BODY.B, TRAILER.FOOT], [BODY.A, TRAILER.W], [BODY.Y, TRAILER.W], [TRAILER.KNEE, TRAILER.W * TRAILER.lean], [TRAILER.S, TRAILER_ROOF[0]![0]]];

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

// ---------------------------------------------------------------------------
// the power car

/** The crew's door between its handrails. */
export const CREW = { d: [tip(5.47), tip(6.0)], y: [1.16, 3.2] } as const;
const PANEL = { d: [tip(6.28), tip(21.5)], y: [1.58, 2.63] } as const;
export const PANTOGRAPH = tip(19.7);

/** Paint on the hood behind d 1.7: between facet points i0 .. i1 of the roof (0 the gutter, 6 the crown), `f` a share within one facet. */
function onHood(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, i0: number, i1: number, proud: number, f: Pt = [0, 1]): void {
  const ds = [d0, ...SWELL.map((r) => r[0]).filter((d) => d > d0 + 1e-6 && d < d1 - 1e-6), d1];
  for (let k = 0; k + 1 < ds.length; k++) {
    const p = roofAt(ds[k]!), q = roofAt(ds[k + 1]!);
    for (let i = i0; i < i1; i++) {
      const u = i === i0 ? f[0] : 0, v = i === i1 - 1 ? f[1] : 1, a = p[i]!, b = p[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ny = (a[0] - b[0]) / l, nz = (b[1] - a[1]) / l;
      const at = (r: readonly Pt[], d: number, t: number): Vec3 => { const g = r[i]!, h = r[i + 1]!; return [X(d), g[1] + (h[1] - g[1]) * t + ny * proud, s * Math.max(0, g[0] + (h[0] - g[0]) * t + nz * proud)]; };
      const A = at(p, ds[k]!, u), B = at(q, ds[k + 1]!, u), C = at(q, ds[k + 1]!, v), D = at(p, ds[k]!, v);
      m.facets(mat, [A, B, C, A, C, D], [0, ny, s * nz]);
    }
  }
}

/** The Avlo swashes between two body d. */
function swashes(m: MeshBuilder, X: At, s: number, d0: number, d1: number, proud: number): void {
  for (const r of RIBBONS) for (const p of ribbon(r.run, d0 + JOIN, d1 + JOIN)) paint(m, POWER, X, s, r.mat, p.map((q): Pt => [q[0] - JOIN, q[1]]), proud);
}

/** The crew door's plain leaf up to the gutter's rain strip, sliding back along the panel: the kit's own doors stop at the upright side. */
export function crewLeaf(m: MeshBuilder, _b: SliceBody, X: At, s: number, d0: number, d1: number, _i: number): boolean {
  if (Math.abs(d0 - CREW.d[0]) > 1e-6 || Math.abs(d1 - CREW.d[1]) > 1e-6) return false;
  const a = d0 + 0.012, b = d1 - 0.012, y0 = CREW.y[0], [g0, g1] = BANDS.grey, y1 = CREW.y[1] - 0.012;
  openable(m, (mm, o) => mm.moved(plugMove(o, s, X(d1) - X(d0)), () => mm.scope("leaf", () => {
    // the upright leaf and its head leaning in over the knee, each with an inner face
    const lean = (y: number): number => (y <= BODY.KNEE ? BODY.W : BODY.W + ((y - BODY.KNEE) / (BODY.S - BODY.KNEE)) * (BODY.GUTTER - BODY.W));
    const sheet = (q: readonly Pt[]): void => mm.slab("faceBase", q.map((p): Vec3 => [X(p[0]), p[1], s * (lean(p[1]) + 0.009)]), [0, 0, -s * 0.005]);
    sheet(rect(a, b, y0, BODY.KNEE));
    sheet([[a, BODY.KNEE], [b, BODY.KNEE], [d1 - 0.034, y1], [d0 + 0.064, y1]]);
    paint(mm, POWER, X, s, "greyLine", rect(a, b, g0, g1), 0.011);
    paint(mm, POWER, X, s, "slot", plaque(d1 - 0.13, d1 - 0.06, 1.72, 1.88, 0.02), 0.016);
    if (isAvlo(m)) swashes(mm, X, s, a, b, 0.012);
  })));
  return true;
}

function crewDoor(m: MeshBuilder, X: At, s: number): void {
  const [d0, d1] = CREW.d, [y0, y1] = CREW.y;
  m.scope("crew door", () => {
    // the plain leaf's joint, narrowing to its head under the rain strip
    for (const [a, b] of [[[d0, y0], [d0, 2.62]], [[d0, 2.62], [d0 + 0.05, y1]], [[d1, y0], [d1, 2.62]], [[d1, 2.62], [d1 - 0.02, y1]]] as const) paint(m, POWER, X, s, "seam", [[a[0] - 0.007, a[1]], [a[0] + 0.007, a[1]], [b[0] + 0.007, b[1]], [b[0] - 0.007, b[1]]], 0.004);
    paint(m, POWER, X, s, "seam", rect(d0 + 0.04, d1 - 0.01, y1, y1 + 0.014), 0.004);
    paint(m, POWER, X, s, "slot", rect(d0 - 0.02, d1 + 0.05, 3.27, 3.292), 0.006);
    // the long handrails on their feet
    for (const d of [tip(5.34), tip(6.12)]) {
      const z = BODY.W + 0.035;
      m.rod("handrail", [X(d), 1.27, s * z], [X(d), 2.61, s * z], 0.017, 6);
      for (const y of [1.29, 1.94, 2.59]) block(m, "handrail", X(d) - 0.017, X(d) + 0.017, y - 0.017, y + 0.017, ...side(s, BODY.W - 0.01, z));
      paint(m, POWER, X, s, "seam", rect(d - 0.035, d - 0.025, 1.24, 2.64), 0.003);
    }
    // the footholds in the bands, the ladder past the bogie
    paint(m, POWER, X, s, "slot", plaque(d0 + 0.03, d1 - 0.03, 0.97, 1.115, 0.02), 0.006);
    for (const y of [0.44, 0.72]) block(m, "steel", ...span(X(d0 + 0.02), X(d1 - 0.02)), y, y + 0.028, ...side(s, 1.24, 1.4));
    for (const d of [d0 + 0.02, d1 - 0.02]) block(m, "steel", X(d) - 0.014, X(d) + 0.014, 0.44, 0.96, ...side(s, 1.36, 1.39));
  });
}

function powerSide(m: MeshBuilder, X: At, s: number, length: number, avlo: boolean): void {
  crewDoor(m, X, s);
  m.scope("machine room panel", () => {
    const [d0, d1] = PANEL.d, [y0, y1] = PANEL.y;
    paint(m, POWER, X, s, "panelGrey", rect(d0, d1, y0, y1), 0.003);
    for (const r of [rect(d0 - 0.03, d1 + 0.03, y1, y1 + 0.022), rect(d0 - 0.03, d1 + 0.03, y0 - 0.022, y0), rect(d0 - 0.03, d0, y0, y1), rect(d1, d1 + 0.03, y0, y1)]) paint(m, POWER, X, s, "seam", r, 0.004);
    // its fasteners, the joint of its two lengths
    for (let k = 0; k < 12; k++) for (const y of [y0 + 0.07, y1 - 0.07]) { const d = d0 + ((d1 - d0) * (k + 0.5)) / 12; paint(m, POWER, X, s, "seam", rect(d - 0.022, d + 0.022, y - 0.01, y + 0.01), 0.005); }
    paint(m, POWER, X, s, "seam", rect(tip(13.9), tip(13.9) + 0.012, y0, y1), 0.005);
  });
  m.scope("side marks", () => {
    paint(m, POWER, X, s, "slot", rect(0, length, BODY.S - 0.02, BODY.S - 0.001), 0.006);
    // the lids under the panel, the data beside the door
    for (const d of [7.1, 12.2, 19.2]) outline(m, POWER, X, s, "seam", plaque(tip(d), tip(d + 0.42), 1.33, 1.5, 0.02), 0.01, 0.004);
    paint(m, POWER, X, s, "seam", rect(tip(21.6), tip(21.612), BODY.A, BODY.S - 0.02), 0.004);
  });
  if (avlo) m.scope("swashes", () => {
    // broken at the crew door, whose leaf carries its own stretch
    swashes(m, X, s, 0, CREW.d[0], 0.008);
    swashes(m, X, s, CREW.d[1], 25, 0.008);
    // the name in its light blue, "renfe" small over it
    const back = s * Math.sign(X(0) - X(1)) < 0, put = (mat: string, tris: readonly Pt[], d: number, w: number, y: number): void => decal(m, POWER, X, s, mat, tris.map((q): Pt => [back ? d + q[0] : d + w - q[0], y + q[1]]), 0.012);
    put("skyBlue", strokeText("avlo", 0, 0, 0.42, 0.42, 0.13, false, 0.085), tip(9.6), 2.07, 1.98);
    put("markWhite", renfeLetters(0.26, 1).map((q): Pt => [(q[0] * 0.75) / RENFE_WIDTH, q[1] * 0.11]), tip(10.2), 0.75, 2.49);
  });
}

/** The louvred bays along the hood's slope, the slot behind them, the notch beside the pantograph. */
function hoodSide(m: MeshBuilder, X: At, s: number): void {
  m.scope("louvres", () => {
    const [d0, d1] = [tip(6.95), tip(13.45)], n = 8, w = (d1 - d0) / n;
    onHood(m, X, s, "louvre", d0, d1, 1, 2, 0.004, [0.02, 0.95]);
    for (let k = 0; k <= n; k++) { const d = d0 + k * w; onHood(m, X, s, "hoodRib", Math.max(d0, d - 0.095), Math.min(d1, d + 0.095), 1, 2, 0.022, [0, 0.97]); }
    // their blades
    for (let k = 0; k < n; k++) for (let r = 0; r < 5; r++) onHood(m, X, s, "blade", d0 + k * w + 0.1, d0 + (k + 1) * w - 0.1, 1, 2, 0.012, [0.12 + r * 0.17, 0.16 + r * 0.17]);
  });
  m.scope("slot", () => onHood(m, X, s, "slot", tip(13.55), tip(16.4), 1, 2, 0.006, [0.7, 0.88]));
  m.scope("notch", () => {
    // the cut in the hood where the high-voltage gear stands, round at its corners
    onHood(m, X, s, "slot", tip(18.1), tip(19.5), 1, 2, 0.006, [0.72, 1]);
    onHood(m, X, s, "slot", tip(18.25), tip(19.35), 2, 3, 0.006);
    onHood(m, X, s, "slot", tip(18.4), tip(19.2), 3, 4, 0.006);
  });
  m.scope("hood joints", () => {
    for (const d of [6.7, 13.5, 16.6, 20.95]) onHood(m, X, s, "seam", tip(d) - 0.008, tip(d) + 0.008, 0, 6, 0.004);
  });
}

/** A single-arm pantograph at x on the well's floor, its knee toward the rear. */
export function wellPantograph(m: MeshBuilder, x: number, raised: boolean): void {
  const y = SEAT + 0.12;
  m.scope("feet", () => { for (const dx of [-0.55, 0.55]) for (const z of [-0.45, 0.45]) block(m, "insulator", x + dx - 0.05, x + dx + 0.05, SEAT - 0.01, y, z - 0.05, z + 0.05); });
  singleArm(m, { xc: x, roofY: SEAT, baseY: y, h: 1, raised, ownInsulators: true });
}

function powerRoof(m: MeshBuilder, X: At): void {
  m.scope("pantograph well", () => {
    // its dark floor
    const [a, b] = [WELL[0] + 0.03, WELL[1] - 0.03], y = SEAT + 0.005;
    m.facets("wellDark", [[X(a), y, -0.7], [X(b), y, -0.7], [X(b), y, 0.7], [X(a), y, -0.7], [X(b), y, 0.7], [X(a), y, 0.7]], [0, 1, 0]);
  });
  // the other current's pantograph, folded ahead of the raised one, the line and the breaker between them
  m.scope("folded pantograph", () => wellPantograph(m, X(tip(16.0)), false));
  m.scope("roof line", () => {
    const y = SEAT + 0.3;
    const post = (d: number, z: number, y0: number, y1: number): void => block(m, "insulator", X(tip(d)) - 0.05, X(tip(d)) + 0.05, y0, y1, z - 0.05, z + 0.05);
    for (const d of [14.7, 17.7, 20.7]) post(d, 0.6, SEAT - 0.01, y);
    m.rod("pantograph", [X(tip(14.7)), y, 0.6], [X(tip(20.7)), y, 0.6], 0.02, 4);
    block(m, "hoodRib", ...span(X(tip(17.4)), X(tip(18.2))), SEAT - 0.01, SEAT + 0.16, -0.5, 0.35);
    post(17.8, 0, SEAT + 0.15, SEAT + 0.38);
  });
  m.scope("aerial", () => m.rod("handrail", [X(tip(5.35)), 3.84, 0], [X(tip(5.38)), 4.08, 0], 0.02, 4));
}

/** The skirts' joints between two bogies, and the dark trough under them. */
function skirts(m: MeshBuilder, sec: readonly Pt[], X: At, d0: number, d1: number): void {
  m.scope("skirts", () => {
    const n = Math.max(2, Math.round((d1 - d0) / 1.5));
    for (const s of [1, -1]) {
      for (let k = 1; k < n; k++) { const d = d0 + ((d1 - d0) * k) / n; paint(m, sec, X, s, "skirtSeam", rect(d - 0.007, d + 0.007, BODY.B + 0.01, BODY.A - 0.02), 0.004); }
      paint(m, sec, X, s, "skirtSeam", rect(d0, d1, BODY.A - 0.02, BODY.A - 0.008), 0.004);
      for (const k of [0.3, 0.62]) { const d = d0 + (d1 - d0) * k; for (let r = 0; r < 4; r++) paint(m, sec, X, s, "slot", rect(d, d + 0.5, 0.55 + r * 0.06, 0.575 + r * 0.06), 0.005); }
    }
    block(m, "under", ...span(X(d0 + 0.25), X(d1 - 0.25)), BODY.B - 0.12, BODY.B, -1.05, 1.05);
  });
}

export function powerFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }, reach: number): void {
  const avlo = isAvlo(m);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => { powerSide(m, X, s, car.length, avlo); hoodSide(m, X, s); });
  m.scope("roof", () => powerRoof(m, X));
  skirts(m, POWER, X, car.trucks[0]! + reach, car.trucks[1]! - reach);
}

// ---------------------------------------------------------------------------
// the trailers

export const LENGTH = 18.7 - 0.5;
export const WINDOW_Y: Pt = [1.9, 2.55];
/** The doors' sill and head; the leaf's joint runs on over the shoulder above it. */
export const DOOR_Y: Pt = [1.16, 2.93];
const HEAD = 3.2;
/** Six windows behind the door at the front end. */
export const DOOR: Pt = [1.75, 2.6];
export const WINDOWS: Pt[] = Array.from({ length: 6 }, (_, i): Pt => [3.55 + 2.0 * i, 3.55 + 2.0 * i + 1.52]);
/** The trailer beside a power car: two doors either side of its first bogie, five windows. */
export const END_DOORS: Pt[] = [[0.65, 1.5], [4.6, 5.45]];
export const END_WINDOWS: Pt[] = Array.from({ length: 5 }, (_, i): Pt => [6.7 + 2.13 * i, 6.7 + 2.13 * i + 1.63]);
/** Which ends of a trailer stand beside a power car. */
export type Beside = "front" | "rear" | "both" | "none";
export const turned = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = p.length - 1; i >= 0; i--) out.push([LENGTH - p[i]![1], LENGTH - p[i]![0]]); return out; };

/** The hood running on from the power car's: [d, crown, half width at the gutter], and the dark collar closing the gap ahead of it. */
const FAIRING: ReadonlyArray<readonly [number, number, number]> = [[0.01, 4.09, 1.235], [0.9, 4.08, 1.235], [1.7, 4.03, 1.23], [2.3, 3.94, 1.215], [2.9, 3.79, 1.17], [3.4, 3.62, 1.08], [3.75, 3.46, 0.95]];
function fairing(m: MeshBuilder, X: At, f: At): void {
  const foot = TRAILER.S + 0.006, ring = (r: readonly [number, number, number], s: number, shrink: number): Vec3[] => {
    const k = (r[1] - foot) / (CROWN - foot), x = X(f(r[0]));
    const out: Vec3[] = [[x, foot, s * (r[2] - shrink)]];
    for (const h of HOOD) out.push([x, foot + (h[1] - foot) * k - shrink, s * Math.max(0, h[0] * (r[2] / BODY.GUTTER) - shrink)]);
    out.push([x, r[1] - shrink, 0]);
    return out;
  };
  const e = Math.sign(X(f(0)) - X(f(1)));
  const skin = (mat: string, p: readonly Vec3[], q: readonly Vec3[], s: number): void => {
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i]!, b = p[i + 1]!, l = Math.hypot(b[1] - a[1], b[2] - a[2]);
      m.facets(mat, [a, b, q[i + 1]!, a, q[i + 1]!, q[i]!], [0, Math.abs(a[2] - b[2]) / l + 0.01, (s * (b[1] - a[1])) / l]);
    }
  };
  m.scope("hood", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < FAIRING.length; i++) skin("hood", ring(FAIRING[i]!, s, 0), ring(FAIRING[i + 1]!, s, 0), s);
      const first = ring(FAIRING[0]!, s, 0), hub: Vec3 = [first[0]![0], foot, 0], wall: Vec3[] = [];
      for (let i = 0; i + 1 < first.length; i++) wall.push(hub, first[i]!, first[i + 1]!);
      m.facets("jointDark", wall, [e, 0, 0]);
      // the collar in the gap to the power car
      const near = ring([-0.2, 4.09, 1.235], s, 0.05), far = ring([0.01, 4.09, 1.235], s, 0.05), h2: Vec3 = [near[0]![0], foot, 0], cap: Vec3[] = [];
      skin("jointDark", near, far, s);
      for (let i = 0; i + 1 < near.length; i++) cap.push(h2, near[i]!, near[i + 1]!);
      m.facets("jointDark", cap, [e, 0, 0]);
      m.facets("jointDark", [h2, near[0]!, far[0]!, h2, far[0]!, [far[0]![0], foot, 0]], [0, -1, 0]);
      // the joints of its panels
      for (const d of [0.62, 2.05]) {
        const row = (dd: number): Vec3[] => ring([dd, edgeAt(FAIRING.map((r): Pt => [r[0], r[1]]), dd), edgeAt(FAIRING.map((r): Pt => [r[0], r[2]]), dd)], s, -0.004);
        skin("seam", row(d), row(d + 0.014), s);
      }
    }
  });
}

/** A door's joint over the kit's leaf, its handle, buttons and the display beside it. */
function doorMarks(m: MeshBuilder, X: At, s: number, a: number, b: number, ahead: number): void {
  for (const d of [a, b]) paint(m, COACH, X, s, "seam", rect(d - 0.006, d + 0.006, DOOR_Y[1], HEAD), 0.004);
  paint(m, COACH, X, s, "slot", rect(a - 0.02, b + 0.02, HEAD, HEAD + 0.022), 0.005);
  paint(m, COACH, X, s, "slot", rect(a - 0.09, b + 0.09, HEAD + 0.09, HEAD + 0.105), 0.005);
  for (const d of [a - 0.1, b + 0.1]) {
    m.rod("handrail", [X(d), 1.62, s * (TRAILER.W - 0.004)], [X(d), 1.86, s * (TRAILER.W - 0.004)], 0.014, 6);
    paint(m, COACH, X, s, "slot", rect(d - 0.035, d + 0.035, 1.6, 1.88), 0.004);
  }
  if (ahead === 0) return;
  const at = ahead > 0 ? a - 0.42 : b + 0.2;
  paint(m, COACH, X, s, "greyLine", plaque(at, at + 0.22, 2.3, 2.5, 0.03), 0.005);
  paint(m, COACH, X, s, "display", rect(at + 0.045, at + 0.175, 2.34, 2.46), 0.009);
}

export function trailerFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }, beside: Beside, reach: number): void {
  const L = car.length, own = beside === "none", rear = beside === "rear", doors = own ? [DOOR] : rear ? turned(END_DOORS) : END_DOORS;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    m.scope("door marks", () => doors.forEach((p, i) => { if (own || i === (rear ? 0 : 1)) doorMarks(m, X, s, p[0], p[1], rear ? -1 : 1); else doorMarks(m, X, s, p[0], p[1], 0); }));
    m.scope("lines", () => {
      paint(m, COACH, X, s, "slot", rect(0, L, TRAILER.S - 0.02, TRAILER.S - 0.001), 0.006);
      paint(m, COACH, X, s, "seam", rect(0.05, L - 0.05, 1.5, 1.507), 0.004);
      // the coach's data and class at its far end
      const d = rear ? 0.45 : L - 1.25;
      for (let r = 0; r < 3; r++) paint(m, COACH, X, s, "greyLine", rect(d, d + 0.75 - r * 0.2, 2.82 - r * 0.09, 2.855 - r * 0.09), 0.004);
    });
  });
  if (beside === "front" || beside === "both") m.scope("front hood", () => fairing(m, X, (d) => d));
  if (beside === "rear" || beside === "both") m.scope("rear hood", () => fairing(m, X, (d) => L - d));
  // open over the joint's bogie at an end that couples to another trailer
  const lone = own && car.trucks[0]! > 1, front = own && !lone ? -0.25 : rear ? -0.25 : car.trucks[0]!, back = own && !lone ? L + 0.25 : beside === "front" ? L + 0.25 : car.trucks[1]!;
  skirts(m, COACH, X, front + reach, back - reach);
  m.scope("roof", () => {
    const y = (z: number): number => edgeAt([[-TRAILER_ROOF[1]![0], TRAILER_ROOF[1]![1]], [-0.75, 3.51], [-0.4, 3.54], [0, TRAILER.C]], -z);
    const a = beside === "front" || beside === "both" ? 4.2 : 0.3, b = beside === "rear" || beside === "both" ? L - 4.2 : L - 0.3;
    for (const s of [1, -1]) {
      for (const z of [0.95, 0.55]) m.facets("seam", [[X(a), y(z) + 0.004, s * z], [X(b), y(z) + 0.004, s * z], [X(b), y(z - 0.014) + 0.004, s * (z - 0.014)], [X(a), y(z) + 0.004, s * z], [X(b), y(z - 0.014) + 0.004, s * (z - 0.014)], [X(a), y(z - 0.014) + 0.004, s * (z - 0.014)]], [0, 1, s * 0.05]);
    }
    // the aerial's round dome on its plate, on the first trailer behind the power car (100 210)
    if (beside === "front" || beside === "both") {
      const d = 13.6, oval = (k: number): Pt[] => ngon(14, 0.6 * k, 0, X(d), 0), rings: Pt[] = [[1, 0.12], [1.03, 0.24], [0.9, 0.31], [0.5, 0.35]];
      block(m, "cableBox", X(d) - 1.0, X(d) + 1.0, TRAILER.C - 0.05, TRAILER.C + 0.12, -0.7, 0.7);
      for (let i = 0; i + 1 < rings.length; i++) m.loft("dome", oval(rings[i]![0]), TRAILER.C + rings[i]![1], oval(rings[i + 1]![0]), TRAILER.C + rings[i + 1]![1], i === rings.length - 2);
    }
    // the cable's posts at the ends that couple to another trailer
    for (const d of [...(beside === "front" || beside === "both" ? [] : [0.3]), ...(beside === "rear" || beside === "both" ? [] : [L - 0.3])]) {
      block(m, "cableBox", X(d) - 0.16, X(d) + 0.16, TRAILER.C - 0.04, TRAILER.C + 0.05, -0.3, 0.3);
      for (const z of [-0.15, 0.15]) m.prism("cableBox", ngon(6, 0.06, 0, X(d), z), TRAILER.C + 0.04, TRAILER.C + 0.11);
    }
  });
}
