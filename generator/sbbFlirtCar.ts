// The FLIRT's cars behind the cab (sbbFlirtNose.ts): the window bands, the doors' surrounds, the
// lettering, the white slope and the red stripe under the dark roof with the panels let into them, the
// roof equipment, the grey skirts and the bogies, from the photographs in assets/sbb-flirt/SOURCES.md.
// End cars are measured by d behind the bumper's corners, middle cars by d behind their front end wall.
//
// Three kinds of car: `lead` with second-class seats, `rear`, the end car at the other end with the
// first class behind its cab (the yellow line over its windows), `middle`.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { BODY, JOIN } from "./sbbFlirtNose.ts";

type At = (d: number) => number;
export type FlirtCar = "lead" | "rear" | "middle";

/** Another railway's paint on the same cars (the SNTF FLIRT's, sntfFlirt.ts); without it they are SBB's. */
export interface FlirtCarStyle {
  skirt: string;
  /** The roof's slopes from the side's top edge up to the crown's, and the crown. */
  slopes: ReadonlyArray<{ mat: string; to: number }>;
  crown: string;
  /** The dark panels behind the cab: spans at the foot, heights of foot and head. */
  panels: readonly Pt[];
  panelY: Pt;
  /** All the paint on one side of a car. */
  side: (m: MeshBuilder, X: At, e: number, s: number, car: FlirtCar, length: number) => void;
}

// ---------------------------------------------------------------------------
// layout: the car joints at 20.58, 36.68 and 52.78 m, the sides fitted between them

/** The black band all windows stand in, the tall and the short windows' sills. */
export const BAND: Pt = [1.8, 2.87];
export const TALL_SILL = 1.42;
export const SHORT_SILL = 1.92;
export const DOOR_Y: Pt = [0.6, 2.88];
/** The rounded windows in the doors' leaves: sill, head, width. */
export const LEAF_GLASS = [1.36, 2.74, 0.42] as const;
export const END_DOORS: Pt[] = [[8.88, 10.42], [14.56, 16.08]];
export const END_TALL: Pt[] = [[7.07, 8.54], [10.89, 12.34], [12.69, 14.13], [16.58, 18.01]];
export const END_SHORT: Pt[] = [[5.24, 6.7], [18.36, 19.96]];
const END_BANDS: Pt[] = [[4.71, 8.88], [10.42, 14.56], [16.08, 20.31]];
export const MIDDLE_DOORS: Pt[] = [[4.28, 5.8], [9.98, 11.52]];
export const MIDDLE_TALL: Pt[] = [[2.46, 3.92], [6.32, 7.73], [8.08, 9.55], [12.06, 13.48]];
export const MIDDLE_SHORT: Pt[] = [[0.3, 2.0], [13.78, 15.3]];
const MIDDLE_BANDS: Pt[] = [[0.02, 4.28], [5.8, 9.98], [11.52, 15.58]];

// ---------------------------------------------------------------------------
// paint on the upright sides

/** A convex polygon [d, y] on side s, `proud` off the side. */
export function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  const z = s * (BODY.W + proud), pts: Vec3[] = [];
  for (let i = 1; i + 1 < poly.length; i++) for (const k of [0, i, i + 1]) pts.push([X(poly[k]![0]), poly[k]![1], z]);
  m.facets(mat, pts, [0, 0, s]);
}
export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
export function rounded(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [], c: ReadonlyArray<readonly [number, number, number]> = [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]];
  for (const k of c) for (let i = 0; i <= 3; i++) { const a = ((k[2] + 30 * i) * Math.PI) / 180; out.push([k[0] + r * Math.cos(a), k[1] + r * Math.sin(a)]); }
  return out;
}
/** Triangles read from the left, [u, v] from (d, y) on side s of a car whose front lies at e. */
export function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void {
  m.facets(mat, tris.map((t): Vec3 => [X(d - s * e * t[0]), y + t[1], s * (BODY.W + proud)]), [0, 0, s]);
}
export const letters = (text: string, h: number, w: number, gap: number, stroke: number): Pt[] => strokeText(text, 0, 0, h, w, gap, false, stroke).map((t): Pt => [t[0], t[1]]);
const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };

/** The railway's red field with its white arrows and "SBB CFF FFS" behind it, `d` its left end as read. */
function company(m: MeshBuilder, X: At, e: number, s: number, d: number): void {
  m.scope("company", () => {
    const y = 1.03;
    read(m, X, e, s, "red", fan(rect(0, 0.82, 0, 0.27)), d, y, 0.003);
    const u = 0.55, v = 0.135;
    const mark: Pt[] = [...fan(rect(u - 0.12, u + 0.12, v - 0.018, v + 0.018)), ...fan(rect(u - 0.02, u + 0.02, v - 0.09, v + 0.09))];
    for (const k of [1, -1]) mark.push(...fan([[u + k * 0.05, v + 0.09], [u + k * 0.095, v + 0.09], [u + k * 0.18, v], [u + k * 0.13, v]]), ...fan([[u + k * 0.05, v - 0.09], [u + k * 0.095, v - 0.09], [u + k * 0.18, v], [u + k * 0.13, v]]));
    read(m, X, e, s, "white", mark, d, y, 0.007);
    read(m, X, e, s, "lettering", letters("SBB CFF FFS", 0.2, 0.125, 0.05, 0.034), d - s * e * 0.95, y + 0.035, 0.004);
  });
}

/** Everything on one side of a car. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: FlirtCar, length: number): void {
  const end = car !== "middle", bands = end ? END_BANDS : MIDDLE_BANDS, doors = end ? END_DOORS : MIDDLE_DOORS;
  m.scope("window band", () => { for (const b of bands) flat(m, X, s, "frameBlack", rect(b[0], b[1], BAND[0], BAND[1]), 0.0025); });
  // the windows' upper opening panes
  m.scope("window rails", () => { for (const w of end ? [END_SHORT[0]!, END_TALL[1]!, END_TALL[3]!] : [MIDDLE_TALL[0]!, MIDDLE_TALL[2]!]) flat(m, X, s, "frameBlack", rect(w[0] + 0.05, w[1] - 0.05, 2.5, 2.535), 0.016); });
  if (car === "rear") m.scope("first class", () => {
    // the yellow line over the first class from its first window over the door to behind the cab
    flat(m, X, s, "yellow", rect(BAND_START, END_DOORS[0]![0], 2.785, BAND[1] + 0.01), 0.0045);
    flat(m, X, s, "yellow", rect(END_DOORS[0]![0], END_DOORS[0]![1], 2.8, BAND[1] + 0.01), 0.03);
    flat(m, X, s, "yellow", rect(END_DOORS[0]![1], 12.52, 2.785, BAND[1] + 0.01), 0.0045);
  });
  m.scope("door panels", () => doors.forEach((o, i) => {
    const mid = (o[0] + o[1]) / 2, first = car === "rear" && i === 0;
    for (const k of [-1, 1]) flat(m, X, s, "panelBlue", rect(k < 0 ? o[0] : mid + 0.008, k < 0 ? mid - 0.008 : o[1], 2.9, 3.065), 0.005);
    // the class's figure, white-framed pictograms, the eye on yellow
    const left = mid + s * e * 0.7;
    read(m, X, e, s, "signWhite", letters(first ? "1" : "2", 0.11, 0.055, 0.02, 0.018), left, 2.925, 0.009);
    for (const u of [0.13, 0.27, 0.8, 0.94]) read(m, X, e, s, "signWhite", fan(rect(u, u + 0.1, 0, 0.105)), left, 2.93, 0.009);
    read(m, X, e, s, "yellow", fan(rect(0.41, 0.52, 0, 0.105)), left, 2.93, 0.009);
    for (const u of [0.13, 0.27, 0.8, 0.94]) read(m, X, e, s, "panelBlue", fan(rect(u + 0.014, u + 0.086, 0.014, 0.091)), left, 2.93, 0.012);
    // the gutter over the door, the grab handles beside it
    m.rod("rail", [X(o[0] - 0.4), 3.092, s * (BODY.W + 0.012)], [X(o[1] + 0.4), 3.092, s * (BODY.W + 0.012)], 0.012, 4);
    for (const d of [o[0] - 0.09, o[1] + 0.09]) flat(m, X, s, "signWhite", rect(d - 0.022, d + 0.022, 2.08, 2.42), 0.006);
  }));
  company(m, X, e, s, s * e > 0 ? length - 0.4 : (end ? 4.78 : 0.14));
  if (!end) return;
  m.scope("cab locker", () => {
    // the locker's lid behind the cab with its card, the white joint line's foot
    flat(m, X, s, "seamDark", rounded(3.55, 4.45, 1.4, 2.4, 0.13), 0.003);
    flat(m, X, s, "white", rounded(3.563, 4.437, 1.413, 2.387, 0.118), 0.006);
    flat(m, X, s, "seamPale", rect(3.86, 4.12, 1.98, 2.16), 0.009);
    flat(m, X, s, "lockPale", rect(3.875, 4.105, 1.995, 2.145), 0.012);
    for (const y of [1.55, 2.25]) flat(m, X, s, "seamDark", rect(3.62, 3.66, y, y + 0.04), 0.009);
  });
  m.scope("line disc", () => {
    // the regional network's green disc
    flat(m, X, s, "discGreen", ngon(20, 0.245, 0, 3.0, 2.46).map((p): Pt => [p[0], p[1]]), 0.004);
    read(m, X, e, s, "signWhite", letters("rer", 0.15, 0.1, 0.035, 0.03), 3.0 + s * e * 0.185, 2.4, 0.008);
  });
  // the cab's joint down the side
  m.scope("cab joint", () => flat(m, X, s, "seamDark", rect(JOIN - 0.007, JOIN + 0.007, BODY.B + 0.01, BODY.S), 0.0035));
}
const BAND_START = END_BANDS[0]![0];

// ---------------------------------------------------------------------------
// the roof

/** Half width on the white slope and the red band at height y. */
const slopeZ = (y: number): number => (y <= BODY.red[0] ? BODY.W - ((y - BODY.S) * (BODY.W - BODY.red[1])) / (BODY.red[0] - BODY.S) : BODY.red[1] - ((y - BODY.red[0]) * (BODY.red[1] - BODY.edge[1])) / (BODY.edge[0] - BODY.red[0]));
const WHITE_N: Pt = [0.427, 0.904], RED_N: Pt = [0.531, 0.847];
/** A panel lying over the slope and the band, slanting forward as it rises: its span at the foot, how far ahead its head lies. */
function onSlope(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, lead: number, y0: number, y1: number, proud: number): void {
  const cuts = y0 < BODY.red[0] - 1e-6 && y1 > BODY.red[0] + 1e-6 ? [y0, BODY.red[0], y1] : [y0, y1];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i]!, b = cuts[i + 1]!, n = (a + b) / 2 < BODY.red[0] ? WHITE_N : RED_N;
    const at = (d: number, y: number): Vec3 => [X(d - (lead * (y - y0)) / (y1 - y0)), y + n[0] * proud, s * (slopeZ(y) + n[1] * proud)];
    const p = at(d0, a), q = at(d1, a), r = at(d1, b), t = at(d0, b);
    m.facets(mat, [p, q, r, p, r, t], [0, n[0], s * n[1]]);
  }
}
/** Where the end car's full crown behind the cab gives way to the roof's well. */
const COWL_END = 6.0;
/** The well between the red bands. */
const WELL = 3.955, LIP = 0.98;

function roof(m: MeshBuilder, X: At, car: FlirtCar, length: number, own?: FlirtCarStyle): void {
  const dark = own ? own.crown : "roofDark";
  const end = car !== "middle", from = end ? JOIN : 0, e = Math.sign(X(0) - X(1));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  /** A strip along the roof between two points of its section. */
  const strip = (mat: string, s: number, d0: number, d1: number, p: Pt, q: Pt): void => {
    const a: Vec3 = [X(d0), p[0], s * p[1]], b: Vec3 = [X(d1), p[0], s * p[1]], c: Vec3 = [X(d1), q[0], s * q[1]], d: Vec3 = [X(d0), q[0], s * q[1]];
    m.facets(mat, [a, b, c, a, c, d], [0, p[1] - q[1], s * (q[0] - p[0])]);
  };
  const crown: Pt[] = [BODY.edge, ...BODY.deck], well: Pt[] = [BODY.edge, [BODY.edge[0] + 0.028, 1.06], [BODY.edge[0] + 0.03, 1.0], [WELL, LIP], [WELL, 0]];
  for (const s of [1, -1]) m.scope(s > 0 ? "slope right" : "slope left", () => {
    if (own) {
      let foot: number = BODY.S;
      for (const q of own.slopes) {
        const cuts = foot < BODY.red[0] && q.to > BODY.red[0] ? [foot, BODY.red[0], q.to] : [foot, q.to];
        for (let i = 0; i + 1 < cuts.length; i++) strip(q.mat, s, from, length, [cuts[i]!, slopeZ(cuts[i]!)], [cuts[i + 1]!, slopeZ(cuts[i + 1]!)]);
        foot = q.to;
      }
    } else {
      strip("white", s, from, length, [BODY.S, BODY.W], BODY.red);
      strip("red", s, from, length, BODY.red, BODY.edge);
    }
    if (end) for (let i = 0; i + 1 < crown.length; i++) strip(dark, s, JOIN, COWL_END, crown[i]!, crown[i + 1]!);
    for (let i = 0; i + 1 < well.length; i++) strip(i < 3 ? dark : "roofGrey", s, end ? COWL_END : 0, length, well[i]!, well[i + 1]!);
    // the long joint in the white slope, the rivets behind the cab
    if (!own) onSlope(m, X, s, "seamDark", from, length - 0.01, 0, 3.525, 3.537, 0.003);
    if (end) {
      onSlope(m, X, s, "seamDark", JOIN - 0.007, JOIN + 0.007, 0, BODY.S + 0.001, 3.525, 0.003);
      onSlope(m, X, s, "seamDark", 4.6, 4.612, 0, BODY.S + 0.02, 3.52, 0.003);
      for (let i = 0; i < 6; i++) onSlope(m, X, s, "slotDark", 2.75 + i * 0.4, 2.785 + i * 0.4, 0, 3.66, 3.685, 0.004);
      // four dark panels slanting over the stripe, the crown's edge black over them
      if (own) for (const p of own.panels) { onSlope(m, X, s, "seamDark", p[0], p[1], 0.62, own.panelY[0], own.panelY[1], 0.004); onSlope(m, X, s, "roofPanel", p[0] + 0.03, p[1] - 0.03, 0.58, own.panelY[0] + 0.02, own.panelY[1] - 0.012, 0.009); }
      else for (const p of ROOF_PANELS) { onSlope(m, X, s, "seamDark", p[0], p[1], 0.68, 3.62, BODY.edge[0] - 0.002, 0.004); onSlope(m, X, s, "roofPanel", p[0] + 0.03, p[1] - 0.03, 0.64, 3.64, BODY.edge[0] - 0.012, 0.009); }
      vent(m, X, s, 15.6);
    } else {
      vent(m, X, s, 1.9); vent(m, X, s, length - 1.3);
      for (const d of [5.2, 10.4]) onSlope(m, X, s, "seamDark", d, d + 0.012, 0, 3.545, 3.79, 0.003);
    }
  });
  if (end) m.scope("cowl end", () => {
    const x = X(COWL_END), pts: Vec3[] = [], ring: Pt[] = [...crown, ...[...crown].reverse().map((p): Pt => [p[0], -p[1]])];
    for (let i = 1; i + 1 < ring.length; i++) pts.push([x, ring[0]![0], ring[0]![1]], [x, ring[i]![0], ring[i]![1]], [x, ring[i + 1]![0], ring[i + 1]![1]]);
    m.facets(dark, pts, [-e, 0, 0]);
  });
  for (const d of end ? [length] : [0, length]) m.scope("end wall", () => endWall(m, X, d, d === 0 ? -1 : 1, e));
  const fanAt = (d: number, y: number, r: number): void => { m.prism("slotDark", ngon(14, r, 0, X(d), 0), y - 0.05, y + 0.012); m.prism("roofGrey", ngon(8, r * 0.28, 0, X(d), 0), y, y + 0.03); };
  /** A long unit with chamfered sides, louvres along them, one or two fans. */
  const unit = (d0: number, d1: number, y1: number, hw: number, fans: number): void => {
    const x0 = Math.min(X(d0), X(d1)), x1 = Math.max(X(d0), X(d1)), ring: Ring = [[-hw, WELL], [hw, WELL], [hw, y1 - 0.08], [hw - 0.12, y1], [-hw + 0.12, y1], [-hw, y1 - 0.08]];
    m.sweep("roofPale", "x", ring, x0, ring, x1);
    for (let i = 0; i < fans; i++) fanAt(d0 + ((d1 - d0) * (i + 0.5)) / fans, y1, 0.32);
    const n = Math.round((d1 - d0) / 0.8);
    for (const s of [1, -1]) for (let i = 0; i < n; i++) { const w = (d1 - d0) / n, z = side(s, hw - 0.01, hw + 0.004); cube("slotDark", d0 + w * (i + 0.06), d0 + w * (i + 0.94), WELL + 0.03, y1 - 0.1, z[0], z[1]); }
    for (let i = 1; i < 3; i++) cube("seamDark", d0 + ((d1 - d0) * i) / 3 - 0.01, d0 + ((d1 - d0) * i) / 3 + 0.01, y1 - 0.01, y1 + 0.006, -hw + 0.13, hw - 0.13);
  };
  const post = (d: number, z: number, h: number): void => {
    m.rod("insulatorRed", [X(d), WELL - 0.01, z], [X(d), WELL + h, z], 0.035, 8);
    for (let k = 0; k < 2; k++) m.rod("insulatorRed", [X(d), WELL + 0.06 + k * 0.09, z], [X(d), WELL + 0.09 + k * 0.09, z], 0.062, 8);
  };
  const line = (d0: number, d1: number, z: number): void => m.rod("rail", [X(d0), WELL + 0.26, z], [X(d1), WELL + 0.26, z], 0.016, 6);
  m.scope("roof equipment", () => {
    if (end) {
      // the aerials and the horn's cover behind the cab's crown
      cube("slotDark", 2.95, 3.75, 4.12, 4.185, -0.22, 0.22); cube("slotDark", 4.15, 4.5, 4.12, 4.2, 0.2, 0.55); cube("slotDark", 4.15, 4.5, 4.12, 4.2, -0.55, -0.2);
      m.prism("plugYellow", ngon(10, 0.09, 0, X(5.2), 0.42), 4.1, 4.19); m.prism("slotDark", ngon(10, 0.09, 0, X(5.2), -0.42), 4.1, 4.19);
      // the transformer's cooler, the converters, the passenger room's air conditioning
      unit(6.35, 8.7, 4.16, 0.86, 2);
      cube("caseGrey", 8.95, 10.9, WELL, 4.12, -0.78, 0.78); cube("roofPale", 9.05, 9.85, 4.115, 4.135, -0.66, 0.66); cube("roofPale", 9.98, 10.8, 4.115, 4.135, -0.66, 0.66);
      unit(11.5, 15.4, 4.15, 0.88, 2);
      cube("caseGrey", 16.0, 17.0, WELL, 4.09, -0.6, 0.6);
      for (const z of [0.42, -0.42]) { post(17.6, z, 0.26); post(19.6, z, 0.26); line(17.6, 19.6, z); }
      cube("caseGrey", 17.3, 18.4, WELL, 4.02, -0.24, 0.24);
      return;
    }
    // behind the pantograph's place its switch and arresters, the air conditioning, a second case, the line to the next car
    cube("caseGrey", 4.0, 4.6, WELL, 4.08, -0.3, 0.3);
    for (const z of [0.55, -0.55]) post(4.3, z, 0.26);
    unit(5.3, 9.3, 4.15, 0.88, 2);
    cube("caseGrey", 9.7, 11.3, WELL, 4.1, -0.7, 0.7); cube("roofPale", 9.8, 11.2, 4.095, 4.113, -0.58, 0.58);
    cube("roofPale", 11.8, 13.2, WELL, 4.06, -0.5, 0.5);
    for (const z of [0.42, -0.42]) { post(13.6, z, 0.26); post(15.1, z, 0.26); line(13.6, 15.1, z); }
    // the plinth over the pantograph's bed
    cube("roofGrey", 0.27, 3.53, 3.86, WELL + 0.012, -0.87, 0.87);
  });
}
/** The end car's dark roof panels, their spans at the foot. */
const ROOF_PANELS: Pt[] = [[6.84, 7.86], [8.02, 9.04], [9.2, 10.24], [10.44, 11.5]];
/** A slanting field of small vent holes over the red band, `d` its rear end at the foot. */
function vent(m: MeshBuilder, X: At, s: number, d: number): void {
  m.scope("vent", () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const y = 3.72 + j * 0.056; onSlope(m, X, s, "slotDark", d - i * 0.2 - j * 0.12 - 0.09, d - i * 0.2 - j * 0.12, 0.02, y, y + 0.03, 0.004); } });
}
/** A car's inner end over the kit's wall: dark, closed up to the roof, the gangway's frame and the black deflectors at the corners. */
function endWall(m: MeshBuilder, X: At, d: number, out: number, e: number): void {
  const n: Vec3 = [-out * e, 0, 0], x = X(d + out * 0.004);
  const half: Pt[] = [[BODY.S, BODY.W], BODY.red, BODY.edge, [BODY.edge[0] + 0.03, 1.0], [WELL, LIP]];
  const ring: Pt[] = [[1.0, BODY.W], ...half, ...[...half].reverse().map((p): Pt => [p[0], -p[1]]), [1.0, -BODY.W]], pts: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) pts.push([x, ring[0]![0], ring[0]![1]], [x, ring[i]![0], ring[i]![1]], [x, ring[i + 1]![0], ring[i + 1]![1]]);
  m.facets("endDark", pts, n);
  const cube = (mat: string, k0: number, k1: number, y0: number, y1: number, z0: number, z1: number): void => { const p = X(d + out * k0), q = X(d + out * k1); block(m, mat, Math.min(p, q), Math.max(p, q), y0, y1, z0, z1); };
  for (const s of [1, -1]) {
    const z = side(s, 1.36, 1.41), b = side(s, 0.95, 1.2);
    cube("rubber", -0.02, 0.11, 0.62, 3.3, z[0], z[1]);
    cube("caseGrey", 0.0, 0.1, 0.62, 0.95, b[0], b[1]); cube("caseDark", 0.0, 0.09, 2.95, 3.25, b[0], b[1]);
    m.rod("rubber", [X(d + out * 0.05), 2.95, s * 1.08], [X(d + out * 0.05), 0.95, s * 1.08], 0.025, 6);
  }
}

// ---------------------------------------------------------------------------
// under the floor

/** An outline [d, y] drawn as a plate between z0 and z1 on side s. */
function sheet(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], z0: number, z1: number): void {
  const ring = poly.map((p): [number, number] => [X(p[0]), p[1]]);
  let sum = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i]!, b = ring[(i + 1) % ring.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  extrude(m, mat, "z", sum > 0 ? ring : ring.map((_, i): [number, number] => ring[ring.length - 1 - i]!), side(s, z0, z1));
}

/** Half the kit's opening in the skirt over a bogie: the skirts are closed again outside the wheels' arch and in front of the joints' bogies. */
export const OPENING = 2.03;
function underfloor(m: MeshBuilder, X: At, car: FlirtCar, trucks: readonly number[], length: number, skirt = "grey"): void {
  const end = car !== "middle", H = BODY.grey, W = BODY.W, B = BODY.B;
  const a = trucks[0]! + OPENING, b = trucks[1]! - OPENING;
  for (const s of [1, -1]) m.scope("skirt", () => {
    if (end) {
      // the motor bogie's arch, 0.93 m high, its ends slanting down to the hem
      const d = trucks[0]!;
      sheet(m, X, s, skirt, [[JOIN, B], [d - 1.75, B], [d - 0.92, 0.93], [d - 0.92, H], [JOIN, H]], W - 0.045, W);
      sheet(m, X, s, skirt, [[d + 1.68, B], [a, B], [a, H], [d + 0.74, H], [d + 0.74, 0.93]], W - 0.045, W);
      sheet(m, X, s, skirt, [[d - 0.92, 0.93], [d + 0.74, 0.93], [d + 0.74, H], [d - 0.92, H]], W - 0.045, W);
    } else sheet(m, X, s, skirt, rect(0, a, B, H), W - 0.045, W);
    sheet(m, X, s, skirt, rect(b, length, B, H), W - 0.045, W);
    // the round filler caps and labels along the grey
    for (const d of end ? [7.75, 13.2] : [3.2, 12.6]) { flat(m, X, s, "seamDark", ngon(12, 0.08, 0, d, 0.75).map((p): Pt => [p[0], p[1]]), 0.004); flat(m, X, s, skirt, ngon(12, 0.066, 0, d, 0.75).map((p): Pt => [p[0], p[1]]), 0.007); }
    for (const d of end ? [6.75, 7.2, 12.0, 17.3] : [2.6, 6.8, 9.0, 14.2]) flat(m, X, s, "signWhite", rect(d, d + 0.07, 0.86, 0.9), 0.004);
  });
  m.scope("frame", () => {
    // the shallow equipment pan under the low floor, its edges turned up, the beams over the bogies
    const pan: Ring = [[-1.2, 0.3], [1.2, 0.3], [1.37, 0.4], [1.37, B + 0.004], [-1.37, B + 0.004], [-1.37, 0.4]];
    const x0 = Math.min(X(a - 0.02), X(b + 0.02)), x1 = Math.max(X(a - 0.02), X(b + 0.02));
    m.sweep("under", "x", pan, x0, pan, x1);
    const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
    const panels = end ? 6 : 5;
    for (const s of [1, -1]) for (let i = 0; i < panels; i++) { const w = (b - a) / panels, z = side(s, 1.36, 1.385); cube("caseDark", a + w * i + 0.05, a + w * (i + 1) - 0.05, 0.41, 0.485, z[0], z[1]); }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, car: FlirtCar, bodyLength: number, trucks: readonly number[], own?: FlirtCarStyle): void {
  const end = car !== "middle", from = end ? JOIN : 0;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), length = bodyLength + from;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => (own ? own.side(m, X, e, s, car, length) : sidePaint(m, X, e, s, car, length))); });
  m.scope("roof", () => roof(m, X, car, length, own));
  m.scope("underfloor", () => underfloor(m, X, car, trucks.map((d) => d + from), length, own?.skirt));
}

// ---------------------------------------------------------------------------
// the bogies: 2.7 m between the axles, driving wheels 860 mm, the joints' trailing wheels 750 mm

export const HALF = 1.35;
const DRIVING = 0.43, TRAILING = 0.375;

function wheelset(m: MeshBuilder, x: number, r: number, discs: boolean): void {
  const N = 18, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, r * 0.8, 0, x, ay), side(s, 0.8, 0.818));
      extrude(m, "wheel", "z", ngon(8, 0.12, 0, x, ay), side(s, 0.818, 0.855));
      if (discs) extrude(m, "damper", "z", ngon(12, 0.29, 0, x, ay), side(s, 0.3, 0.4));
    }
  });
}
/** The axle box at x with its guiding arm toward `k`, the coil over it and the upright damper outside it. */
function axleBox(m: MeshBuilder, x: number, s: number, r: number, k: number, top: number): void {
  const ay = r * Math.cos(Math.PI / 18);
  m.scope("axle box", () => {
    extrude(m, "bogieLight", "z", ngon(10, 0.175, 0, x, ay), side(s, 0.862, 1.14));
    extrude(m, "bogieFrame", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.14, 1.19));
    const arm: Array<[number, number]> = [[x + k * 0.1, ay - 0.1], [x + k * 0.1, ay + 0.1], [x + k * 0.78, 0.47], [x + k * 0.78, 0.33]];
    extrude(m, "bogieLight", "z", k < 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.92, 1.08));
    m.prism("rubberSpring", ngon(10, 0.13, 0, x, s * 1.0), ay + 0.13, top - 0.15, false);
    const xd = x - k * 0.3;
    m.rod("damper", [xd, 0.3, s * 1.16], [xd, top - 0.06, s * 1.16], 0.04, 8);
    block(m, "bogieLight", Math.min(x, xd - k * 0.04), Math.max(x, xd - k * 0.04), 0.27, 0.35, ...side(s, 1.0, 1.21));
  });
}
function airSpring(m: MeshBuilder, x: number, s: number, y0: number): void {
  m.scope("air spring", () => {
    const at = (q: number): Ring => ngon(12, q, 0, x, s * 1.0);
    m.loft("rubberSpring", at(0.23), y0, at(0.28), y0 + 0.1, false);
    m.loft("rubberSpring", at(0.28), y0 + 0.1, at(0.24), y0 + 0.2, false);
    m.prism("spring", at(0.27), y0 + 0.2, BODY.grey - 0.006);
  });
}

function bogie(m: MeshBuilder, xc: number, r: number, motors: boolean): void {
  const top = r + 0.37, half = HALF;
  for (const k of [-1, 1]) wheelset(m, xc + k * half, r, !motors);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the welded side beam, dropped between the axles, in one outline
      const hi: readonly Pt[] = [[0, 0.56], [0.5, 0.56], [0.74, top], [half + 0.38, top]], lo: readonly Pt[] = [[half + 0.38, top - 0.15], [half - 0.26, top - 0.2], [0.56, 0.25], [0, 0.25]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.9, 1.11));
        axleBox(m, xc + k * half, s, r, -k, top);
        // the brake's calliper, the sand pipe, the cable looping to the axle box
        block(m, "caseDark", xc + k * (half - 0.62) - 0.08, xc + k * (half - 0.62) + 0.08, 0.28, 0.6, ...side(s, 0.56, 0.89));
        const x = xc + k * (half + 0.12);
        const loop: Vec3[] = [[x, top - 0.02, s * 1.13], [x + k * 0.1, 0.55, s * 1.2], [x, 0.36, s * 1.21]];
        for (let i = 0; i < 2; i++) m.rod("hose", loop[i]!, loop[i + 1]!, 0.016, 5);
        if (motors) {
          m.rod("rail", [xc + k * (half + 0.45), 0.64, s * 0.9], [xc + k * (half + 0.49), 0.22, s * 0.76], 0.02, 6);
          m.rod("rail", [xc + k * (half + 0.49), 0.22, s * 0.76], [xc + k * (half + 0.39), 0.09, s * 0.74], 0.02, 6);
          block(m, "caseGrey", xc + k * (half + 0.42) - 0.05, xc + k * (half + 0.42) + 0.05, 0.62, 0.9, ...side(s, 0.8, 1.02));
        }
      }
      // the magnetic rail brake between the wheels on its hangers
      block(m, "caseGrey", xc - 0.6, xc + 0.6, 0.07, 0.18, ...side(s, 0.68, 0.8));
      for (const k of [-0.48, 0.42]) block(m, "bogieFrame", xc + k, xc + k + 0.06, 0.18, 0.28, ...side(s, 0.7, 0.94));
      // the yaw damper along the beam between its brackets, the upright one beside the spring
      m.rod("damper", [xc - 0.62, 0.62, s * 1.2], [xc + 0.05, 0.62, s * 1.2], 0.055, 8);
      m.rod("rail", [xc + 0.05, 0.62, s * 1.2], [xc + 0.4, 0.62, s * 1.2], 0.03, 8);
      block(m, "bogieLight", xc + 0.36, xc + 0.48, 0.38, 0.68, ...side(s, 1.1, 1.25));
      block(m, "bogieLight", xc - 0.7, xc - 0.58, 0.55, BODY.grey - 0.012, ...side(s, 1.09, 1.25));
      m.rod("damper", [xc + (motors ? 0.42 : 0), 0.4, s * 1.17], [xc + (motors ? 0.42 : 0), 0.95, s * 1.17], 0.045, 8);
      for (const x of motors ? [0] : [-0.44, 0.44]) airSpring(m, xc + x, s, 0.56);
    }
    // the motors and their gear fill the frame, so that no daylight shows under the floor
    if (motors) block(m, "caseDark", xc - 0.85, xc + 0.85, 0.55, 0.93, -0.72, 0.72);
    for (const x of [-0.3, 0.3]) block(m, "bogieFrame", xc + x - 0.13, xc + x + 0.13, 0.28, 0.54, -0.9, 0.9);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (half + 0.32) - 0.04, xc + k * (half + 0.32) + 0.04, top - 0.14, top - 0.02, -0.9, 0.9);
  });
  if (motors) m.scope("motors", () => { for (const k of [-1, 1]) { const c = ngon(10, 0.24, 0, xc + k * (half - 0.42), 0.46); m.sweep("caseDark", "z", c, -0.52, c, 0.52); } });
}
/** The end car's motor bogie behind the cab. */
export function motorBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, DRIVING, true); }
/** The trailing bogie under a joint, two air springs a side for each car. */
export function jointBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, TRAILING, false); }
/** A lone car's half of the joint's bogie: one axle at x, `k` the direction to the joint, the frame ending under the car's own end. */
export function loneAxle(m: MeshBuilder, x: number, k: number): void {
  const r = TRAILING, top = r + 0.37;
  wheelset(m, x, r, true);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const p: Array<[number, number]> = [[-0.38, top], [0.61, top], [0.85, 0.56], [1.02, 0.56], [1.02, 0.25], [0.79, 0.25], [0.26, top - 0.2], [-0.38, top - 0.15]].map((q): [number, number] => [x + k * q[0]!, q[1]!]);
      extrude(m, "bogieFrame", "z", k > 0 ? p.map((_, i): [number, number] => p[p.length - 1 - i]!) : p, side(s, 0.9, 1.11));
      axleBox(m, x, s, r, k, top);
      m.rod("damper", [x + k * 0.95, 0.4, s * 1.17], [x + k * 0.95, 0.95, s * 1.17], 0.045, 8);
      block(m, "bogieLight", Math.min(x + k * 0.89, x + k * 1.01), Math.max(x + k * 0.89, x + k * 1.01), 0.3, 0.42, ...side(s, 1.1, 1.22));
      airSpring(m, x + k * 0.76, s, 0.56);
      block(m, "caseDark", x + k * 0.62 - 0.08, x + k * 0.62 + 0.08, 0.28, 0.6, ...side(s, 0.56, 0.89));
    }
    block(m, "bogieFrame", Math.min(x + k * 0.8, x + k * 1.02), Math.max(x + k * 0.8, x + k * 1.02), 0.28, 0.54, -0.9, 0.9);
    block(m, "bogieFrame", Math.min(x - k * 0.36, x - k * 0.28), Math.max(x - k * 0.36, x - k * 0.28), top - 0.14, top - 0.02, -0.9, 0.9);
  });
}
