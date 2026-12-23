// The Allegra's cars behind the cab (rhbAllegraNose.ts): doors' and windows' surrounds, lettering,
// the red slope and the silver fairings over the sides with the equipment between them, the skirts,
// the underfloor cases and the bogies, from the same photographs (assets/rhb-allegra/SOURCES.md).
// End cars are measured by d behind the shield, the middle car by d behind its front end wall.
//
// Three kinds of car: `lead` with three second-class windows behind the door, `rear`, the end car at
// the other end with two and a blank wall, `middle` with the low floor, its tall window and, on its
// -Z side, a blank panel (the toilet) before the double door.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { BODY, HOOD_END, JOIN } from "./rhbAllegraNose.ts";

type At = (d: number) => number;
export type AllegraCar = "lead" | "rear" | "middle";

// ---------------------------------------------------------------------------
// layout

/** Sill and head of the big windows; the doors' spans, their sill and head. */
export const PANE_Y: Pt = [1.812, 2.984];
export const DOOR_Y: Pt = [0.72, 2.965];
/** The narrow windows in the doors' leaves: sill, head, width. */
export const LEAF_GLASS = { end: [1.8, 2.69, 0.5], middle: [1.3, 2.68, 0.2] } as const;
export const END_DOOR: Pt = [7.23, 8.24];
export const MIDDLE_DOOR: Pt = [7.42, 8.86];
/** The cab door's narrow window behind the cab's joint. */
export const CAB_PANE: readonly [number, number, number, number] = [1.44, 1.93, 1.81, 2.96];
export const FIRST_CLASS: Pt[] = [[2.76, 4.61], [4.65, 6.5]];
export const SECOND_CLASS: Pt[] = [[9.72, 11.52], [11.56, 13.36], [13.4, 15.2]];
/** The middle car's windows on both sides; the tall one, and the fourth on its +Z side alone. */
export const MIDDLE_PANES: Pt[] = [[0.56, 2.04], [2.08, 3.52], [10.34, 11.78], [11.82, 13.24]];
export const TALL_PANE: Pt = [3.56, 5.08];
export const FOURTH_PANE: Pt = [5.12, 6.62];
const TALL_SILL = 1.325;

// ---------------------------------------------------------------------------
// paint on the upright sides

/** A convex polygon [d, y] on side s, `proud` off the side. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  const z = s * (BODY.W + proud), pts: Vec3[] = [];
  for (let i = 1; i + 1 < poly.length; i++) for (const k of [0, i, i + 1]) pts.push([X(poly[k]![0]), poly[k]![1], z]);
  m.facets(mat, pts, [0, 0, s]);
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
function rounded(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [], c: ReadonlyArray<readonly [number, number, number]> = [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]];
  for (const k of c) for (let i = 0; i <= 3; i++) { const a = ((k[2] + 30 * i) * Math.PI) / 180; out.push([k[0] + r * Math.cos(a), k[1] + r * Math.sin(a)]); }
  return out;
}
/** A thin outline of a rectangle. */
function outline(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, w: number, proud: number): void {
  flat(m, X, s, mat, rect(d0, d1, y0, y0 + w), proud);
  flat(m, X, s, mat, rect(d0, d1, y1 - w, y1), proud);
  flat(m, X, s, mat, rect(d0, d0 + w, y0 + w, y1 - w), proud);
  flat(m, X, s, mat, rect(d1 - w, d1, y0 + w, y1 - w), proud);
}
/** Triangles read from the left, [u, v] from (d, y) on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void {
  m.facets(mat, tris.map((t): Vec3 => [X(d - s * e * t[0]), y + t[1], s * (BODY.W + proud)]), [0, 0, s]);
}
/** A word centred on u = 0. */
function word(text: string, h: number, w: number, gap: number, stroke: number): Pt[] {
  return strokeText(text, -strokeWidth(text, w, gap) / 2, 0, h, w, gap, false, stroke).map((t): Pt => [t[0], t[1]]);
}
const two = (p: ReadonlyArray<readonly [number, number, number, number]>): Pt[] => p.flatMap((b): Pt[] => [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[2]], [b[1], b[3]], [b[0], b[3]]]);

/** The railway's mark, three slanting bars closed into its arrow, and the company's name behind it, from u = 0. */
function company(m: MeshBuilder, X: At, e: number, s: number, name: string, d: number): void {
  const slant = (t: Pt): Pt => [t[0] + t[1] * 0.45, t[1]];
  const mark: Pt[] = two([[0, 0.4, 0, 0.045], [0.05, 0.16, 0.075, 0.2], [0.16, 0.47, 0.075, 0.12], [0.16, 0.47, 0.155, 0.2]]);
  const letters = strokeText(name, 0.6, 0.0, 0.2, 0.08, 0.03, false, 0.031).map((t): Pt => [t[0], t[1]]);
  const width = 0.6 + strokeWidth(name, 0.08, 0.03);
  m.scope("company", () => {
    read(m, X, e, s, "lettering", mark.map(slant).map((t): Pt => [t[0] - width / 2, t[1]]), d, 1.4);
    read(m, X, e, s, "lettering", letters.map((t): Pt => [t[0] - width / 2, t[1]]), d, 1.4);
    // the dots of the German name's umlaut
    if (name.startsWith("Rha")) read(m, X, e, s, "lettering", two([[0.835, 0.857, 0.165, 0.195], [0.878, 0.9, 0.165, 0.195]]).map((t): Pt => [t[0] - width / 2, t[1]]), d, 1.4);
  });
}

/** A window drawn whole: its black rubber frame and the pane, rounded. */
function pane(m: MeshBuilder, X: At, s: number, d0: number, d1: number, y0: number, y1: number, r: number, k: number): void {
  flat(m, X, s, "frameBlack", rounded(d0, d1, y0, y1, r), 0.008);
  flat(m, X, s, "glass", rounded(d0 + k, d1 - k, y0 + k, y1 - k, Math.max(0.02, r - k * 0.6)), 0.013);
}
/** The posts between windows standing in one black field. */
function posts(m: MeshBuilder, X: At, s: number, spans: readonly Pt[]): void {
  for (let i = 0; i + 1 < spans.length; i++) flat(m, X, s, "frameBlack", rect(spans[i]![1] - 0.05, spans[i + 1]![0] + 0.05, PANE_Y[0] + 0.01, PANE_Y[1] - 0.01), 0.004);
}

/** Everything on one side of a car. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: AllegraCar): void {
  const end = car !== "middle";
  const line = (d0: number, d1: number, y0: number, y1: number): void => outline(m, X, s, "seamRed", d0, d1, y0, y1, 0.011, 0.003);
  /** The class's figure, `d` its middle. */
  const figure = (text: string, d: number): void => read(m, X, e, s, "lettering", word(text, 0.28, 0.12, 0.02, 0.045), d, 2.41);
  /** The small framed destination display. */
  const sign = (d: number, w: number): void => {
    line(d - w * 0.68, d + w * 0.68, 1.27, 1.59);
    flat(m, X, s, "maskBlack", rect(d - w / 2, d + w / 2, 1.32, 1.47), 0.005);
    flat(m, X, s, "display", rect(d - w / 2 + 0.03, d + w / 2 - 0.03, 1.345, 1.445), 0.009);
  };
  const button = (d: number): void => { flat(m, X, s, "plugYellow", rect(d - 0.035, d + 0.035, 1.42, 1.52), 0.006); line(d - 0.09, d + 0.09, 1.8, 2.06); };
  if (end) {
    m.scope("cab door", () => {
      // the narrow window in its black surround, the leaf's outline, its recessed handle
      pane(m, X, s, CAB_PANE[0], CAB_PANE[1], CAB_PANE[2], CAB_PANE[3], 0.09, 0.05);
      line(1.35, 2.0, 1.21, 3.04);
      flat(m, X, s, "redLow", rounded(1.37, 1.55, 1.52, 1.76, 0.05), 0.005);
      m.rod("rail", [X(1.39), 1.68, s * 1.345], [X(1.54), 1.68, s * 1.345], 0.012, 4);
    });
    m.scope("number", () => {
      read(m, X, e, s, "lettering", word("Benedetg", 0.045, 0.024, 0.009, 0.007), 2.39, 2.7);
      read(m, X, e, s, "lettering", word("Fontana", 0.045, 0.024, 0.009, 0.007), 2.39, 2.62);
    });
    // the opening panes' rails across the first window behind each door
    m.scope("window rails", () => { for (const w of car === "lead" ? [FIRST_CLASS[1]!, SECOND_CLASS[2]!] : [FIRST_CLASS[1]!, SECOND_CLASS[0]!]) flat(m, X, s, "frameBlack", rect(w[0] + 0.03, w[1] - 0.03, 2.385, 2.415), 0.016); });
    m.scope("first class", () => flat(m, X, s, "yellow", rect(2.74, 6.52, 3.0, 3.08), 0.005));
    const second = car === "lead" ? SECOND_CLASS : SECOND_CLASS.slice(0, 2);
    m.scope("window posts", () => { posts(m, X, s, FIRST_CLASS); posts(m, X, s, second); });
    m.scope("marks", () => { figure("1", 6.88); figure("2", 9.08); button(7.0); sign(5.95, 0.82); });
    company(m, X, e, s, s > 0 ? "Ferrovia retica" : "Rhatische Bahn", 10.75);
    m.scope("hatches", () => {
      const last = car === "lead" ? 15.6 : 14.2;
      line(last + (car === "lead" ? 0.42 : 1.3), last + (car === "lead" ? 0.9 : 1.78), 1.5, 2.78);
      if (car === "rear") { line(13.75, 14.6, 1.9, 2.75); line(13.75, 14.6, 1.32, 1.7); }
      // the drop panels in the skirt before and behind the door
      line(4.4, 6.62, 0.7, 0.93); line(9.1, 11.85, 0.7, 0.93);
      flat(m, X, s, "slotDark", rect(9.0, 9.17, 0.73, 0.81), 0.006);
    });
  } else {
    m.scope("tall window", () => {
      const spans: Pt[] = s > 0 ? [MIDDLE_PANES[0]!, MIDDLE_PANES[1]!, TALL_PANE, FOURTH_PANE] : [MIDDLE_PANES[0]!, MIDDLE_PANES[1]!, TALL_PANE];
      posts(m, X, s, spans); posts(m, X, s, [MIDDLE_PANES[2]!, MIDDLE_PANES[3]!]);
      pane(m, X, s, TALL_PANE[0], TALL_PANE[1], TALL_SILL, PANE_Y[1], 0.07, 0.06);
      if (s > 0) pane(m, X, s, FOURTH_PANE[0], FOURTH_PANE[1], PANE_Y[0], PANE_Y[1], 0.07, 0.06);
      else line(5.3, 7.05, 1.4, 2.95);
    });
    m.scope("marks", () => { figure("2", 9.25); if (s > 0) sign(6.1, 0.8); else sign(10.0, 0.6); flat(m, X, s, "plugYellow", rect(7.2, 7.27, 1.42, 1.52), 0.006); });
    company(m, X, e, s, "Viafier retica", s > 0 ? 1.75 : 2.0);
  }
}

// ---------------------------------------------------------------------------
// the roof

/** The fairing's half width at height y on its slope. */
const slopeZ = (y: number): number => BODY.edge[1] - ((y - BODY.edge[0]) * (BODY.edge[1] - BODY.top[1])) / (BODY.top[0] - BODY.edge[0]);
const SLOPE_N: Pt = [0.699, 0.715];
/** A quadrilateral on the slope between two spans: [d at the foot], [d at the top], heights. */
function onSlope(m: MeshBuilder, X: At, s: number, mat: string, foot: Pt, top: Pt, y0: number, y1: number, proud: number): void {
  const at = (d: number, y: number): Vec3 => [X(d), y + SLOPE_N[0] * proud, s * (slopeZ(y) + SLOPE_N[1] * proud)];
  const a = at(foot[0], y0), b = at(foot[1], y0), c = at(top[1], y1), d = at(top[0], y1);
  m.facets(mat, [a, b, c, a, c, d], [0, SLOPE_N[0], s * SLOPE_N[1]]);
}
/** The silver fairing along one side: its top edge [d, y] from station to station, the lip and the wall down into the well. */
function fairing(m: MeshBuilder, X: At, s: number, stations: readonly Pt[]): void {
  const y0 = BODY.edge[0], zi = BODY.lip;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < stations.length; i++) {
    const p = stations[i]!, q = stations[i + 1]!, xp = X(p[0]), xq = X(q[0]), zp = slopeZ(p[1]), zq = slopeZ(q[1]);
    if (q[0] - p[0] < 1e-6) {
      // a step: the wedge standing across the car
      const lo = Math.min(p[1], q[1]), hi = Math.max(p[1], q[1]);
      quad("roofSilver", [xp, lo, s * slopeZ(lo)], [xp, hi, s * slopeZ(hi)], [xp, hi, s * zi], [xp, lo, s * zi], [(q[1] > p[1] ? 1 : -1) * Math.sign(X(0) - X(1)), 0, 0]);
      continue;
    }
    quad("roofSilver", [xp, y0, s * BODY.edge[1]], [xq, y0, s * BODY.edge[1]], [xq, q[1], s * zq], [xp, p[1], s * zp], [0, SLOPE_N[0], s * SLOPE_N[1]]);
    quad("roofSilver", [xp, p[1], s * zp], [xq, q[1], s * zq], [xq, q[1], s * zi], [xp, p[1], s * zi], [0, 1, 0]);
    quad("roofGrey", [xp, p[1], s * zi], [xq, q[1], s * zi], [xq, BODY.floor, s * zi], [xp, BODY.floor, s * zi], [0, 0, -s]);
  }
  for (const k of [0, stations.length - 1]) {
    const p = stations[k]!, x = X(p[0]), n = (k === 0 ? 1 : -1) * Math.sign(X(0) - X(1));
    quad("roofGrey", [x, y0, s * BODY.edge[1]], [x, p[1], s * slopeZ(p[1])], [x, p[1], s * zi], [x, y0, s * zi], [n, 0, 0]);
  }
}

/** The dark meshes and louvred panels let into an end car's fairing: [kind, foot's span, top's span]. */
const END_PANELS: ReadonlyArray<readonly ["mesh" | "louvre" | "pale", number, number, number, number]> = [
  ["mesh", 3.55, 4.45, 3.62, 4.52], ["louvre", 5.2, 6.52, 5.48, 6.74], ["mesh", 7.42, 9.05, 7.46, 9.22], ["pale", 11.2, 11.5, 11.22, 11.52],
  ["mesh", 11.75, 12.6, 11.85, 12.72], ["louvre", 13.0, 14.35, 13.25, 14.6], ["mesh", 14.65, 15.75, 15.0, 16.1],
];
function roof(m: MeshBuilder, X: At, car: AllegraCar, length: number): void {
  const end = car !== "middle", from = end ? JOIN : 0, e = Math.sign(X(0) - X(1));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const edge = length - 0.03, F = BODY.floor, T = BODY.top[0];
  for (const s of [1, -1]) m.scope(s > 0 ? "fairing right" : "fairing left", () => {
    // the red slope over the side, the joint's dark line over it
    const a: Vec3 = [X(from), BODY.S, s * BODY.W], b: Vec3 = [X(length), BODY.S, s * BODY.W], c: Vec3 = [X(length), BODY.edge[0], s * BODY.edge[1]], d: Vec3 = [X(from), BODY.edge[0], s * BODY.edge[1]];
    m.facets("red", [a, b, c, a, c, d], [0, 0.715, s * 0.699]);
    onSlope(m, X, s, "seamDark", [from, edge], [from, edge], BODY.edge[0] + 0.001, BODY.edge[0] + 0.014, 0.003);
    fairing(m, X, s, end ? [[HOOD_END, 3.82], [1.85, T], [2.45, T], [2.88, 3.62], [3.28, 3.62], [3.28, T], [edge, T]] : [[0.03, T], [3.0, T], [edge, T]]);
    if (end) {
      for (const p of END_PANELS) {
        onSlope(m, X, s, p[0] === "louvre" ? "roofBlue" : p[0] === "mesh" ? "roofMesh" : "rubber", [p[1], p[2]], [p[3], p[4]], p[0] === "louvre" ? 3.42 : 3.53, 3.815, 0.004);
        if (p[0] === "louvre") for (let i = 0; i < 4; i++) {
          const y = i < 2 ? 3.45 + i * 0.05 : 3.68 + i * 0.05 - 0.1, k = (y - 3.42) / 0.395, q = (y + 0.03 - 3.42) / 0.395;
          onSlope(m, X, s, "slotDark", [p[1] + (p[3] - p[1]) * k + 0.08, p[2] + (p[4] - p[2]) * k - 0.08], [p[1] + (p[3] - p[1]) * q + 0.08, p[2] + (p[4] - p[2]) * q - 0.08], y, y + 0.03, 0.007);
        }
      }
      for (const j of [5.05, 9.85, 12.85, 14.5]) onSlope(m, X, s, "seamDark", [j, j + 0.012], [j + 0.1, j + 0.112], 3.41, 3.838, 0.004);
    } else {
      for (const j of [2.3, 4.6, 6.9, 9.2, 11.5]) onSlope(m, X, s, "seamDark", [j, j + 0.012], [j + 0.1, j + 0.112], 3.41, 3.838, 0.004);
      onSlope(m, X, s, "slotDark", [10.7, 10.95], [10.95, 11.25], 3.47, 3.82, 0.005);
    }
    // the short drain slots along the foot
    const slots = end ? [6.95, 10.3, 11.0, 12.0, 16.2] : Array.from({ length: 13 }, (_, i): number => 1.0 + i * 0.74);
    for (const j of slots) onSlope(m, X, s, "slotDark", [j, j + 0.035], [j + 0.04, j + 0.075], 3.45, 3.53, 0.005);
  });
  m.scope("roof well", () => {
    const d0 = end ? HOOD_END + 0.1 : 0.02;
    cube("roofGrey", d0, length - 0.02, F - 0.03, F, -BODY.lip - 0.01, BODY.lip + 0.01);
    // the end wall under the well's floor, out to the slope
    for (const d of end ? [length] : [0, length]) {
      const x = X(d), n = (d === 0 ? 1 : -1) * e;
      m.facets("red", [[x, 3.1, BODY.W], [x, BODY.S, BODY.W], [x, BODY.edge[0], BODY.edge[1]], [x, 3.1, BODY.W], [x, BODY.edge[0], BODY.edge[1]], [x, BODY.edge[0], -BODY.edge[1]], [x, 3.1, BODY.W], [x, BODY.edge[0], -BODY.edge[1]], [x, BODY.S, -BODY.W], [x, 3.1, BODY.W], [x, BODY.S, -BODY.W], [x, 3.1, -BODY.W]].map((p): Vec3 => [p[0]! + n * 0.004, p[1]!, p[2]!]), [n, 0, 0]);
    }
  });
  const fan = (d: number, y: number): void => { m.prism("slotDark", ngon(14, 0.29, 0, X(d), 0), y - 0.05, y + 0.012); m.prism("roofGrey", ngon(8, 0.08, 0, X(d), 0), y, y + 0.03); };
  const slats = (d0: number, d1: number, y: number, n: number): void => { for (let i = 0; i < n; i++) { const w = (d1 - d0) / n; cube("slotDark", d0 + w * (i + 0.25), d0 + w * (i + 0.8), y - 0.01, y + 0.008, -0.42, 0.42); } };
  const post = (d: number, z: number, h: number): void => {
    m.rod("insulatorRed", [X(d), F - 0.01, z], [X(d), F + h, z], 0.035, 8);
    for (let k = 0; k < 3; k++) m.rod("insulatorRed", [X(d), F + 0.05 + k * 0.07, z], [X(d), F + 0.075 + k * 0.07, z], 0.062, 8);
  };
  if (end) {
    m.scope("roof equipment", () => {
      // brake resistor, converter cooler, the long pale cover with the air conditioning's fan, a second resistor, the high-voltage gear
      cube("roofPale", 3.65, 4.85, F, 3.76, -0.5, 0.5); slats(3.72, 4.78, 3.76, 6);
      cube("roofPale", 5.15, 6.75, F, 3.79, -0.52, 0.52); cube("plugPale", 5.35, 5.75, 3.785, 3.8, -0.4, 0.4); cube("slotDark", 6.0, 6.5, 3.78, 3.8, -0.3, 0.3);
      cube("roofPale", 6.95, 12.0, F, 3.8, -0.53, 0.53); fan(9.4, 3.8);
      cube("roofGrey", 7.9, 7.94, 3.79, 3.808, -0.53, 0.53); cube("roofGrey", 10.6, 10.64, 3.79, 3.808, -0.53, 0.53);
      cube("roofPale", 12.2, 13.9, F, 3.77, -0.5, 0.5); slats(12.28, 13.82, 3.77, 8);
      cube("caseGrey", 14.15, 14.95, F, 3.72, -0.42, 0.1); cube("caseDark", 14.2, 14.75, F, 3.66, 0.18, 0.5);
      cube("caseGrey", 15.6, 16.2, F, 3.64, -0.5, -0.05);
      for (const p of [[15.2, 0.35], [15.2, -0.2], [16.45, 0.3], [16.45, -0.3]]) post(p[0]!, p[1]!, 0.29);
      m.rod("rail", [X(15.2), 3.72, 0.35], [X(16.45), 3.72, 0.3], 0.016, 6);
      m.rod("rail", [X(15.2), 3.72, -0.2], [X(16.45), 3.72, -0.3], 0.016, 6);
      // the direct current's arresters beside the pantograph
      post(3.1, 0.38, 0.29); post(3.1, -0.38, 0.29);
    });
    return;
  }
  m.scope("roof equipment", () => {
    cube("roofPale", 0.75, 5.75, F, 3.8, -0.53, 0.53); cube("roofGrey", 3.2, 3.24, 3.79, 3.808, -0.53, 0.53); cube("plugPale", 4.9, 5.4, 3.79, 3.81, -0.48, -0.05);
    cube("roofPale", 5.95, 8.0, F, 3.8, -0.53, 0.53); fan(7.0, 3.8); cube("plugPale", 6.2, 6.6, 3.79, 3.81, -0.45, 0.45);
    // the alternating current's switchgear before the pantograph, air tanks beside its frame
    for (const z of [0.44, -0.44]) { m.rod("roofPale", [X(8.35), 3.58, z], [X(9.15), 3.58, z], 0.12, 10); m.rod("roofPale", [X(11.75), 3.58, z], [X(12.5), 3.58, z], 0.12, 10); }
    post(8.75, 0, 0.32); post(12.95, 0.3, 0.29); post(12.95, -0.3, 0.29);
    m.rod("rail", [X(8.75), 3.75, 0], [X(9.6), 3.7, 0], 0.016, 6);
    cube("caseGrey", 12.0, 12.6, F, 3.62, -0.28, 0.28);
  });
  m.scope("pantograph", () => singleArm(m, { xc: X(10.4), roofY: F, baseY: F + 0.18, h: 1, raised: false }));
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
/** The skirt let down under the hem from d0 to d1, its ends slanting by a and b, a grey rail along its foot. */
function skirt(m: MeshBuilder, X: At, s: number, d0: number, d1: number, a: number, b: number, door?: Pt): void {
  const y0 = 0.52, y1 = 0.6, H = BODY.B, k = (y1 - y0) / (H - y0), W = BODY.W;
  sheet(m, X, s, "skirtGrey", [[d0 + a, y0], [d1 - b, y0], [d1 - b * (1 - k), y1], [d0 + a * (1 - k), y1]], W - 0.05, W - 0.002);
  sheet(m, X, s, "redLow", [[d0 + a * (1 - k), y1], [d1 - b * (1 - k), y1], [d1, H], [d0, H]], W - 0.05, W);
  // the door's leaf reaches down over it
  if (door) flat(m, X, s, "doorWhite", rect(door[0] + 0.02, door[1] - 0.02, 0.56, 0.742), 0.0072);
  for (let d = d0 + a + 0.15; d < d1 - b; d += 1.6) flat(m, X, s, "rail", rect(d - 0.012, d + 0.012, 0.55, 0.574), 0.002);
}

/** The cases under an end car and the middle car: [from, to, foot, kind]. */
const END_CASES: ReadonlyArray<readonly [number, number, number, "box" | "grille"]> = [[4.55, 6.45, 0.3, "box"], [6.55, 7.1, 0.36, "grille"], [8.45, 9.0, 0.36, "box"], [9.1, 11.1, 0.33, "box"], [11.2, 11.7, 0.38, "grille"]];
const MIDDLE_CASES: ReadonlyArray<readonly [number, number, number, "box" | "grille"]> = [[4.2, 5.9, 0.34, "box"], [6.0, 7.0, 0.36, "grille"], [8.95, 9.4, 0.36, "box"]];

function underfloor(m: MeshBuilder, X: At, car: AllegraCar, trucks: readonly number[], length: number): void {
  const end = car !== "middle", H = BODY.B - 0.006, r = end ? 1.62 : 1.5;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const a = trucks[0]! + r, b = trucks[1]! - r;
  m.scope("frame", () => {
    cube("under", a, b, 0.47, H, -1.2, 1.2);
    // headstock beams over the bogies and at the inner ends
    for (const s of [1, -1]) {
      const z = side(s, 1.16, 1.26);
      cube("under", a - 2 * r + 0.05, a, 0.6, H, z[0], z[1]); cube("under", b, b + 2 * r - 0.05, 0.6, H, z[0], z[1]);
    }
    cube("under", trucks[1]! + r, length - 0.1, 0.5, H, -1.2, 1.2);
    if (!end) cube("under", 0.1, trucks[0]! - r, 0.5, H, -1.2, 1.2);
    else cube("under", 0.85, trucks[0]! - r + 0.12, 0.45, H, -1.1, 1.1);
  });
  m.scope("cases", () => {
    for (const c of end ? END_CASES : MIDDLE_CASES) {
      const ring: Ring = [[-1.12, c[2]], [1.12, c[2]], [1.22, c[2] + 0.07], [1.22, 0.475], [-1.22, 0.475], [-1.22, c[2] + 0.07]];
      const x0 = Math.min(X(c[0]), X(c[1])), x1 = Math.max(X(c[0]), X(c[1]));
      m.sweep("caseDark", "x", ring, x0, ring, x1);
      for (const s of [1, -1]) {
        const z = side(s, 1.215, 1.235);
        if (c[3] === "grille") for (let i = 0; i < 4; i++) block(m, "caseGrey", x0 + 0.05 + (i * (x1 - x0 - 0.1)) / 4, x0 + 0.05 + ((i + 0.6) * (x1 - x0 - 0.1)) / 4, c[2] + 0.09, 0.465, z[0], z[1]);
        else { const n = Math.max(1, Math.round((x1 - x0) / 0.95)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) block(m, "caseGrey", x0 + i * w + 0.04, x0 + (i + 1) * w - 0.04, c[2] + 0.085, 0.462, z[0], z[1]); }
      }
    }
  });
  for (const s of [1, -1]) m.scope("skirt", () => {
    if (end) {
      skirt(m, X, s, a - 0.1, b + 0.1, 0.2, 0.12, END_DOOR);
      skirt(m, X, s, trucks[1]! + r + 0.35, length - 0.02, 0.06, 0.0);
    } else {
      skirt(m, X, s, a + 0.02, b - 0.02, 0.12, 0.12, MIDDLE_DOOR);
      skirt(m, X, s, 0.02, trucks[0]! - r + 0.02, 0.0, 0.06); skirt(m, X, s, trucks[1]! + r - 0.02, length - 0.02, 0.06, 0.0);
    }
    // the folding step under the door
    const d = (end ? END_DOOR[0] + END_DOOR[1] : MIDDLE_DOOR[0] + MIDDLE_DOOR[1]) / 2, z = side(s, 1.22, 1.3);
    cube("underGrey", d - 0.34, d + 0.34, 0.33, 0.36, z[0], z[1]);
    for (const k of [-0.33, 0.29]) cube("underGrey", d + k, d + k + 0.04, 0.36, 0.52, z[0], z[1]);
  });
}

/** The red boxes, rails and cables on an inner end wall beside the gangway. */
function endWall(m: MeshBuilder, X: At, d: number, out: number): void {
  const cube = (mat: string, k0: number, k1: number, y0: number, y1: number, z0: number, z1: number): void => { const p = X(d + out * k0), q = X(d + out * k1); block(m, mat, Math.min(p, q), Math.max(p, q), y0, y1, z0, z1); };
  m.scope("end wall", () => {
    // the wall red over the side's white line, the gangway's door between the bellows' frame
    const face = (mat: string, k: number, z: number, y0: number, y1: number): void => { const x = X(d + out * k); m.facets(mat, [[x, y0, -z], [x, y0, z], [x, y1, z], [x, y0, -z], [x, y1, z], [x, y1, -z]], [-out * Math.sign(X(0) - X(1)), 0, 0]); };
    face("red", 0.006, 1.24, 0.72, 3.09);
    face("gangwayGrey", 0.011, 0.5, 0.76, 2.95); face("glass", 0.016, 0.26, 1.6, 2.6);
    for (const s of [1, -1]) {
      for (const y of [[2.62, 3.02], [1.5, 1.92], [0.95, 1.35]]) { const z = side(s, 0.95, 1.14); cube("red", 0.0, 0.17, y[0]!, y[1]!, z[0], z[1]); }
      // the corner post's raised edge
      const p = side(s, 1.245, 1.312); cube("red", -0.02, 0.05, 0.72, 3.12, p[0], p[1]);
      const at = (k: number, y: number, z: number): Vec3 => [X(d + out * k), y, s * z];
      m.rod("rubber", at(0.12, 2.62, 1.04), at(0.18, 2.25, 1.08), 0.02, 6); m.rod("rubber", at(0.18, 2.25, 1.08), at(0.12, 1.92, 1.04), 0.02, 6);
      m.rod("rubber", at(0.12, 1.5, 1.04), at(0.12, 1.35, 1.04), 0.02, 6);
      m.rod("couplerSteel", at(0.0, 0.62, 0.9), at(0.2, 0.62, 0.9), 0.05, 8);
    }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, car: AllegraCar, bodyLength: number, trucks: readonly number[]): void {
  const end = car !== "middle", from = end ? JOIN : 0;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), length = bodyLength + from;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, car)); });
  m.scope("roof", () => roof(m, X, car, length));
  m.scope("underfloor", () => underfloor(m, X, car, trucks.map((d) => d + from), length));
  if (!end) endWall(m, X, 0, -1);
  endWall(m, X, length, 1);
}

// ---------------------------------------------------------------------------
// the bogies: the end cars' motor bogies on 810 mm wheels, the middle car's on 685 mm wheels

export const MOTOR = { half: 1.03, r: 0.405 } as const;
export const TRAILER = { half: 0.95, r: 0.343 } as const;

function bogie(m: MeshBuilder, xc: number, half: number, r: number, motors: boolean): void {
  const N = 18, ay = r * Math.cos(Math.PI / N), top = 0.64;
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.075, 0, x, ay);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, r * 0.8, 0, x, ay), side(s, 0.8, 0.818));
      extrude(m, "wheel", "z", ngon(8, 0.12, 0, x, ay), side(s, 0.818, 0.855));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the welded side beam, dropped between the axles, in one outline
      const hi: readonly Pt[] = [[0, 0.5], [0.34, 0.5], [0.52, top], [half + 0.36, top]], lo: readonly Pt[] = [[half + 0.36, top - 0.15], [half - 0.2, top - 0.17], [0.42, 0.23], [0, 0.23]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.9, 1.1));
        const x = xc + k * half;
        m.scope("axle box", () => {
          extrude(m, "bogieLight", "z", ngon(8, 0.165, Math.PI / 8, x, ay), side(s, 0.862, 1.13));
          extrude(m, "bogieFrame", "z", ngon(8, 0.09, 0, x, ay), side(s, 1.13, 1.165));
          // the guiding arm in to the beam, the rubber springs on the box
          const arm: Array<[number, number]> = [[x - k * 0.1, ay - 0.09], [x - k * 0.1, ay + 0.09], [xc + k * 0.42, 0.42], [xc + k * 0.42, 0.3]];
          extrude(m, "bogieLight", "z", k > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.93, 1.07));
          m.prism("rubberSpring", ngon(8, 0.12, Math.PI / 8, x, s * 1.0), ay + 0.12, top - 0.14, false);
        });
        // the upright damper at the beam's end, the brake's calliper behind the wheel, the sand pipe
        const xd = xc + k * (half + 0.27);
        m.rod("damper", [xd, 0.27, s * 1.15], [xd, 0.58, s * 1.15], 0.035, 8);
        block(m, "bogieFrame", xd - 0.04, xd + 0.04, 0.55, 0.61, ...side(s, 1.09, 1.19));
        block(m, "bogieFrame", Math.min(x, xd + k * 0.03), Math.max(x, xd + k * 0.03), 0.25, 0.32, ...side(s, 0.98, 1.17));
        block(m, "caseDark", xc + k * (half - 0.58) - 0.07, xc + k * (half - 0.58) + 0.07, 0.26, 0.56, ...side(s, 0.56, 0.89));
        if (motors) {
          m.rod("rail", [xc + k * (half + 0.42), 0.6, s * 0.9], [xc + k * (half + 0.45), 0.2, s * 0.76], 0.018, 6);
          m.rod("rail", [xc + k * (half + 0.45), 0.2, s * 0.76], [xc + k * (half + 0.36), 0.09, s * 0.74], 0.018, 6);
        }
      }
      // the magnetic rail brake between the wheels on its hangers
      block(m, "caseGrey", xc - 0.5, xc + 0.5, 0.07, 0.17, ...side(s, 0.68, 0.8));
      for (const k of [-0.42, 0.36]) block(m, "bogieFrame", xc + k, xc + k + 0.06, 0.17, 0.26, ...side(s, 0.7, 0.94));
      // the yaw damper along the beam, the anchor on its middle
      m.rod("damper", [xc - 0.5, 0.37, s * 1.17], [xc + 0.2, 0.38, s * 1.17], 0.045, 8);
      block(m, "bogieLight", xc + 0.16, xc + 0.27, 0.3, 0.46, ...side(s, 1.1, 1.22));
      block(m, "bogieLight", xc - 0.57, xc - 0.47, 0.3, 0.46, ...side(s, 1.09, 1.22));
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc, s * 1.0);
        m.loft("rubberSpring", at(0.24), 0.49, at(0.28), 0.56, false);
        m.loft("rubberSpring", at(0.28), 0.56, at(0.25), 0.632, false);
        m.prism("spring", at(0.28), 0.632, BODY.B - 0.008);
      });
    }
    for (const x of [-0.26, 0.26]) block(m, "bogieFrame", xc + x - 0.12, xc + x + 0.12, 0.27, 0.49, -0.9, 0.9);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (half + 0.3) - 0.04, xc + k * (half + 0.3) + 0.04, 0.5, 0.6, -0.9, 0.9);
  });
  if (motors) m.scope("motors", () => {
    for (const k of [-1, 1]) { const c = ngon(10, 0.2, 0, xc + k * (half - 0.34), 0.4); m.sweep("caseDark", "z", c, -0.5, c, 0.5); }
  });
}
export function motorBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, MOTOR.half, MOTOR.r, true); }
export function trailerBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, TRAILER.half, TRAILER.r, false); }
