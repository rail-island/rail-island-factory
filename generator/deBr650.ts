// The Stadler (Adtranz) Regio-Shuttle RS1 of DB Regio (class 650) and of the Ostdeutsche Eisenbahn (ODEG): a single
// diesel railcar with a low floor between its two double doors a side, its sides a truss whose slanting posts show
// through the window bands. The railcar itself is rs1Nose.ts (the cab end) and rs1Car.ts (the sides' fittings, the
// roof, the bogies) on the series kit; here are the two German paints, numbers and signs, and the distant model.
// See docs/models/germany-trains.md and assets/db-650/SOURCES.md.
//
// Measured with cameras solved for four photographs from the kit's own points (lamps, windscreen, window bands),
// within about 2 px of 1280 px pictures: DB 650 322, ODEG VT 650.62 and VT 650.77, 650 077. d runs back from the front
// cab's seam (rs1Car.ts), on the cab from behind the coupling plane (rs1Nose.ts); y up from the rail.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { strokeText } from "./strokeFont.ts";
import { bars } from "./cd844Nose.ts";
import { block } from "./vehicleParts.ts";
import { BODY, drawRs1Nose, fan, JOIN, REACH, type Lay, type Rs1Front } from "./rs1Nose.ts";
import { BAY, DOOR, DOOR_C, END_BAND, END_Y, LEN, LENGTH, MID_BAND, MID_Y, onSide, PIVOTS, rect, ROOF_POINTS, RS1_PAINT, rs1Bogie, rs1Fittings, UNDERSIDE, type OnSide, type Rs1Kind } from "./rs1Car.ts";

type At = (d: number) => number;

/** The doors' sill, head and glass: 650 322 and VT 650.62 alike, lower at the head than the Czech cars'. */
const DOOR_Y = [0.45, 2.87, 1.06, 2.47] as const;
/** What a German unit has otherwise on its sides and roof: the broad posts, the louvres, the fairings' ramps down to the cab, the exhaust's horn. */
const KIND: Rs1Kind = {
  pillar: 0.13, halfLouvres: true, lintel: 2.93, horns: true, capsAt: [0.95],
  cooler: [0.05, 2.1, 3.08, 5.84, 5.93, 6.02], climate: [10.6, 13.9, 15.3, 18.08, 18.2, 18.32],
};

// ---------------------------------------------------------------------------
// signs

/** Triangles [u, v] read from the left, u 0 at the sign's left end. */
type Put = (mat: string, tris: readonly Pt[]) => void;
const ring = (w: number, h: number, r: number): Pt[] => [[r, 0], [w - r, 0], [w, r], [w, h - r], [w - r, h], [r, h], [0, h - r], [0, r]];
/** The DB's box, w by h: a white line round a field of the ground's paint, the white plate and the red letters in it. */
function dbBox(put: Put, w: number, h: number): void {
  const t = h * 0.06, k = h * 0.14;
  put("signWhite", bars([ring(w, h, h * 0.16)], t, true));
  const x0 = k, x1 = w - k, y0 = k, y1 = h - k;
  put("signWhite", fan(rect(x0, x1, y0, y1)));
  // the letters over the plate: each a stem and its bows
  const H = (y1 - y0) * 0.72, a = (x1 - x0) * 0.37, b = y0 + (y1 - y0 - H) / 2, s = H * 0.2, l = x0 + (x1 - x0) * 0.1, m = x0 + (x1 - x0) * 0.55;
  const move = (u: number, p: readonly Pt[]): Pt[] => p.map((q): Pt => [u + q[0] * a, b + q[1] * H]);
  put("logoRed", bars([move(l, [[0.1, 0], [0.1, 1], [0.62, 1], [0.95, 0.72], [0.95, 0.28], [0.62, 0], [0.1, 0]]), move(m, [[0.1, 0], [0.1, 1], [0.7, 1], [0.9, 0.84], [0.9, 0.64], [0.7, 0.52], [0.95, 0.36], [0.95, 0.16], [0.7, 0], [0.1, 0]]), move(m, [[0.1, 0.52], [0.7, 0.52]])], s));
}
/** The ODEG's letters `h` tall with three yellow wings on either side: its width is 4.9 h. */
function odegMark(put: Put, h: number): void {
  const w = h * 0.5, gap = h * 0.13, x0 = h * 1.25;
  put("odegGreen", strokeText("ODEG", x0, 0, h, w, gap, false, h * 0.17).map((t): Pt => [t[0], t[1]]));
  const x1 = x0 + 4 * w + 3 * gap;
  for (let i = 0; i < 3; i++) {
    const y = h * (0.08 + i * 0.34), long = h * (0.75 + i * 0.12);
    put("odegYellow", fan(rect(x0 - h * 0.18 - long, x0 - h * 0.18, y, y + h * 0.15)));
    put("odegYellow", fan(rect(x1 + h * 0.18, x1 + h * 0.18 + long, y, y + h * 0.15)));
  }
}
const ODEG_W = 4.89;

/** What the sides of one unit show. */
type Signs = (at: { read: (d: number, y: number, proud?: number) => Put; lay: OnSide; s: number; D: At; m: MeshBuilder; X: At }) => void;

/** Signs on both sides: the halves alike turned about, what the right side shows at d the left side shows at LEN - d. */
function signs(m: MeshBuilder, X: At, draw: Signs): void {
  const lay = onSide(m, X), e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) m.scope(s > 0 ? "right signs" : "left signs", () => draw({
    read: (d, y, proud = 0.007) => (mat, tris) => lay(mat, tris.map((t): Pt => [d - s * e * t[0], y + t[1]]), s, mat === "logoRed" ? proud + 0.004 : proud),
    lay, s, D: (d) => (s > 0 ? d : LEN - d), m, X,
  }));
}
const text = (t: string, h: number, w = h * 0.5, stroke = h * 0.15): Pt[] => strokeText(t, 0, 0, h, w, w * 0.3, false, stroke).map((q): Pt => [q[0], q[1]]);
/** Beside every door: the class and the small signs under it, [d, ink]; the emergency release. */
function doorSigns(lay: OnSide, read: (d: number, y: number, proud?: number) => Put, s: number, e: number, ink: string, figure: number): void {
  for (const k of [1, -1]) for (const d of [3.95, 6.03]) {
    const at = k > 0 ? d : LEN - d;
    if (figure > 0) read(at + (s * e * figure) / 4, 2.3)(ink, text("2", figure, figure * 0.46, figure * 0.16));
    for (const [y = 0, h = 0] of [[2.235, 0.012], [1.98, 0.012], [1.72, 0.012], [1.6, 0.012]].slice(figure > 0 ? 0 : 2)) lay(ink, fan(rect(at - 0.07, at + 0.07, y, y + h)), s, 0.006);
    for (const [u = 0, y = 0] of [[-0.035, 2.11], [0.03, 2.06], [-0.01, 1.87], [0.035, 1.81], [-0.02, 1.66]].slice(figure > 0 ? 0 : 3)) lay(ink, fan(rect(at + u - 0.022, at + u + 0.022, y, y + 0.05)), s, 0.006);
  }
}
/** A line of small groups along the skirt, not to be read: the full number, the keeper, the data. */
const smallPrint = (lay: OnSide, s: number, at: At, ink: string): void => {
  for (const [a, w] of [[6.5, 0.34], [6.9, 0.12], [7.55, 0.3], [8.4, 0.2], [10.3, 0.1], [11.9, 0.24], [13.2, 0.3], [14.2, 0.12]] as const) lay(ink, fan(rect(Math.min(at(a), at(a + w)), Math.max(at(a), at(a + w)), 0.61, 0.65)), s, 0.006);
};

// ---------------------------------------------------------------------------
// the cab end's own pieces

/** The front's number and marks, the destination in the display's yellow-green dots. */
function destination(lay: Lay, words: string, w: number): void {
  // the brackets and the i, whose dot would run into its stem at this size, are drawn apart
  const t = strokeText(words.replace(/[()i]/g, " "), 0, 0, 0.085, w, w * 0.34, false, 0.0155).map((q): Pt => [q[0], q[1]]), pitch = w * 1.34, half = (words.length * pitch) / 2;
  const put = (p: readonly Pt[]): void => lay("displayLit", "front", p.map((q): Pt => [half - q[0], 3.215 + q[1]]), 1, 0.014);
  put(t);
  for (let i = 0; i < words.length; i++) {
    if (words[i] === "i") put([...fan(rect(i * pitch + w * 0.5 - 0.008, i * pitch + w * 0.5 + 0.008, -0.007, 0.052)), ...fan(rect(i * pitch + w * 0.5 - 0.008, i * pitch + w * 0.5 + 0.008, 0.07, 0.086))]);
    if (words[i] === "(") put(bars([[[i * pitch + w * 0.8, 0.095], [i * pitch + w * 0.5, 0.06], [i * pitch + w * 0.5, 0.02], [i * pitch + w * 0.8, -0.012]]], 0.0145));
    if (words[i] === ")") put(bars([[[i * pitch + w * 0.2, 0.095], [i * pitch + w * 0.5, 0.06], [i * pitch + w * 0.5, 0.02], [i * pitch + w * 0.2, -0.012]]], 0.0145));
  }
}
/** The brake pipes' letters over the recess, the slots in the desk's front seen through the glass, seven less what a sign covers on the left. */
function frontMarks(lay: Lay, ink: string, slots: number): void {
  for (const s of [1, -1]) for (const [v, w] of [[0.64, 0.06], [0.42, 0.045]] as const) for (let i = 0; i < 3; i++) lay(ink, "front", fan(rect(s * v - w + i * w * 0.72, s * v - w + i * w * 0.72 + w * 0.42, 1.392, 1.432)), 1, 0.006);
  for (let i = -3; i <= slots; i++) lay("slot", "front", fan(rect(i * 0.27 - 0.085, i * 0.27 + 0.085, 2.005, 2.027)), 1, 0.006);
}
/** In the recess over the beam: the riveted plate sloping back, the two horns, the cable from the corner's box. */
function recessFittings(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), p = (d: number, y: number, v: number): Vec3 => [X(d), y, e * v];
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, v: number, w: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, e * v - w, e * v + w);
  m.scope("recess fittings", () => {
    m.facets("plateGrey", [p(0.3, 1.215, 0.56), p(0.3, 1.215, -0.56), p(0.49, 1.335, -0.56), p(0.3, 1.215, 0.56), p(0.49, 1.335, -0.56), p(0.49, 1.335, 0.56)], [e, 1, 0]);
    for (const v of [0.4, -0.37]) { m.rod("hornGrey", p(0.06, 1.305, v), p(0.3, 1.305, v), 0.046, 6); m.rod("handle", p(0.045, 1.305, v), p(0.07, 1.305, v), 0.02, 6); }
    const cable: readonly Vec3[] = [p(0.05, 1.25, -0.625), p(0.0, 1.16, -0.62), p(-0.05, 1.06, -0.585), p(-0.02, 0.98, -0.54)];
    for (let i = 0; i + 1 < cable.length; i++) m.rod("hose", cable[i]!, cable[i + 1]!, 0.024, 5);
    // the notch in the beam behind the brake pipes' cocks
    cube("recess", -0.008, 0.02, 0.83, 1.12, -0.42, 0.17);
    // the dark plate behind the hanging screw, the panel's two brackets at its foot
    cube("bufferDark", -0.082, -0.04, 0.3, 0.335, 0, 0.17);
    cube("bufferDark", -0.082, -0.04, 0.505, 0.66, 0, 0.17);
    for (const s of [1, -1]) cube("bufferDark", -0.082, -0.04, 0.3, 0.66, s * 0.13, 0.04);
  });
}

// ---------------------------------------------------------------------------
// the liveries

interface Unit { livery: ShinkansenLivery; front: Rs1Front; bay: string; over: Pt; signs: Signs; extra?: (m: MeshBuilder, X: At) => void }

/** The windscreen's surround with its upper corners left sharp. */
const SQUARE_MASK: readonly Pt[] = [[0, 1.79], [1.05, 1.79], [1.077, 1.82], [1.19, 3.335], [1.183, 3.355], [0, 3.355]];
/** What of it lies further back than the front's paint reaches: the strip along its upper edge. */
const MASK_TOP: readonly [string, readonly Pt[]] = ["frameBlack", [[0.69, 3.288], [0.752, 3.355], [0.69, 3.355]]];
/** The driver's desk through the windscreen: its grey front, and the blue hood over it. */
const DESK: Rs1Front["behindScreen"] = [
  ["deskShelf", [[0, 1.845], [1.0, 1.845], [1.03, 1.875], [1.05, 2.12], [0, 2.12]]],
  ["deskHood", [[0, 2.12], [0.83, 2.12], [0.76, 2.3], [0.5, 2.43], [0, 2.43]]],
];
const pane = (color: string) => ({ color, metallic: 0.25, roughness: 0.12, glass: true });
/** Paints alike on both units: the glass light enough for the dark posts to stand out of it. */
const GERMAN = {
  ...RS1_PAINT, glass: pane("#586870"), screen: pane("#7b8f9a"), cabGlass: pane("#39464d"), display: pane("#4f5e62"), deskShelf: pane("#a3b0b2"), deskHood: pane("#7ba6c8"),
  displayLit: c("#c3d65a", 0.4), cockYellow: c("#c0232b", 0.5), lampStrip: c("#1d2124", 0.4), hornGrey: c("#7d8486", 0.5), couplerSteel: c("#555a5e", 0.5), plateGrey: c("#33393d", 0.7), printGrey: c("#9aa0a3", 0.6), stepYellow: c("#5f6467", 0.6), bufferPlate: c("#45484b", 0.6), exhaustPipe: c("#94897b", 0.5), fairing: c("#e4e6e3", 0.45), signYellow: c("#dbae2c", 0.5),
};
/** The heights DB's stripe runs at: over the dark skirt's edge, 0.25 m high on body and face alike. */
const DB_STRIPE = 0.985;

/** DB Regio 650 322 (Radolfzell): traffic red up over the roof, a light grey stripe over the dark skirt, light grey doors. */
const DB_REGIO: Unit = {
  livery: {
    title: "DB Regio", number: "650 322",
    palette: {
      ...GERMAN, red: c("#d8121f", 0.4), lightG: c("#d3d7d9", 0.4), dark: c("#4a4f54", 0.65), louvre: c("#a3131d", 0.5), flap: c("#c3c7c9", 0.5), line: c("#9c0f19", 0.5), logoRed: c("#d8121f", 0.4),
      beamGrey: c("#50595f", 0.6), panelDark: c("#43484c", 0.65), skirtDark: c("#2c2f32", 0.75), lampBezel: c("#b3121c", 0.45), lampHead: { color: "#f0dfd4", roughness: 0.2, lamp: { role: "head" } },
    },
    bands: [[0, BODY.Y, "dark"], [BODY.Y, DB_STRIPE, "lightG"], [DB_STRIPE, 9, "red"]],
    doors: [[0, 9, "lightG"]], roof: "red", skirt: "dark",
  },
  front: {
    bands: [[0, BODY.Y, "dark"], [BODY.Y, DB_STRIPE, "lightG"], [DB_STRIPE, 9, "red"]],
    panel: "panelDark", lip: "panelDark", recessFoot: 0.78, panelTop: 0.87, beam: "beamGrey", housing: "red", housingTop: "recess", skirtField: "skirtDark",
    lampBar: null, lampRing: "lampBezel", headDisplay: true, displayBox: [0.9, 3.19, 3.325], tallCrest: true, number: "650 322", numberAt: [0.67, 1.685, 0.088], ink: "signWhite", print: "signWhite",
    wiper: -1.12, closedHoses: true, mask: SQUARE_MASK, onFlank: [MASK_TOP], behindScreen: DESK,
    marks: (lay) => {
      destination(lay, "Friedrichshf Stadt", 0.053);
      frontMarks(lay, "signWhite", 3);
      dbBox((mat, tris) => lay(mat, "front", tris.map((t): Pt => [0.11 - t[0], 1.4 + t[1]]), 1, mat === "logoRed" ? 0.011 : 0.007), 0.3, 0.205);
      for (const s of [1, -1]) lay("signYellow", "side", fan(rect(1.37, 1.47, 0.83, 0.93)), s, 0.006);
    },
  },
  bay: "red", over: [DOOR_C, DOOR_C],
  signs: ({ read, lay, s, D, X }) => {
    const e = Math.sign(X(0) - X(1));
    doorSigns(lay, read, s, e, "signWhite", 0.3);
    // REGIO and the DB's box under the end band: by the right side's front cab and the left side's rear one
    // (650 322's right side is photographed; the left side as the car turned about)
    const at = s > 0 ? 2.95 : LEN - 1.35;
    read(at, 1.135)("signWhite", strokeText("REGIO", 0, 0, 0.262, 0.175, 0.045, false, 0.05).map((q): Pt => [q[0], q[1]]));
    dbBox(read(at - s * e * 1.13, 1.105), 0.47, 0.32);
    smallPrint(lay, s, D, "printGrey");
    for (const k of [1, -1]) {
      // the signs on the light stripe by the bogie, the lifting points' marks over the end bands and the middle's
      const q = (d: number): number => (k > 0 ? d : LEN - d);
      lay("signYellow", fan(rect(q(1.95) - 0.045, q(1.95) + 0.045, 0.79, 0.88)), s, 0.006);
      lay("slot", fan(rect(q(1.72) - 0.07, q(1.72) + 0.07, 0.79, 0.9)), s, 0.006);
      lay("lightG", fan(rect(q(1.72) - 0.045, q(1.72) + 0.045, 0.79, 0.865)), s, 0.01);
      lay("signGreen", fan(rect(q(0.42) - 0.015, q(0.42) + 0.015, 0.8, 0.9)), s, 0.006);
      for (const d of k > 0 ? [1.57, LEN / 2] : [1.57]) lay("signWhite", [...bars([rect(q(d) - 0.045, q(d) + 0.045, 2.8, 2.97)], 0.01, true), ...bars([[[q(d) - 0.02, 2.93], [q(d) + 0.02, 2.885], [q(d) - 0.01, 2.84]]], 0.014)], s, 0.006);
    }
  },
};

/** ODEG's green stripes, along the whole car and round the cab's corners, and the skirt's edge. */
const THIN: Pt = [1.02, 1.09];
const BROAD: Pt = [1.19, 1.371];
/** The yellow lines on the end sections, [y0, y1, how far back from the seam they reach]: over the window and under it (VT 650.62, both ends alike). */
const LINES: ReadonlyArray<readonly [number, number, number]> = [
  [3.325, 3.366, 2.81], [3.23, 3.28, 2.97], [3.112, 3.142, 2.49], [2.96, 3.03, 1.71], [2.85, 2.925, 1.72], [2.76, 2.8, 1.84], [2.67, 2.716, 2.03],
  [1.466, 1.502, 2.31], [1.392, 1.428, 2.15], [1.116, 1.16, 2.34], [0.935, 0.99, 2.96], [0.86, 0.905, 2.75], [0.77, 0.814, 3.46],
];
/** The body's half width at y: upright to the shoulder, leaning in over it. */
const halfAt = (y: number): number => {
  let a: Pt = [BODY.W, BODY.S];
  for (const b of ROOF_POINTS) { if (y <= b[1]) return y <= a[1] ? a[0] : a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); a = b; }
  return a[0];
};
const ODEG_BANDS: ShinkansenLivery["bands"] = [[0, BODY.Y, "odegGreen"], [BODY.Y, THIN[0], "silver"], [THIN[0], THIN[1], "odegGreen"], [THIN[1], BROAD[0], "silver"], [BROAD[0], BROAD[1], "odegGreen"], [BROAD[1], 9, "silver"]];

/** ODEG VT 650.62 "Amt Schlaubetal" (Berlin-Lichtenberg): yellow cab ends and door bays, a light body with two green stripes, yellow lines running out from the ends. */
const ODEG: Unit = {
  livery: {
    title: "ODEG", number: "VT 650.62",
    palette: {
      ...GERMAN, silver: c("#dfe1dd", 0.35), odegYellow: c("#f2a516", 0.4), odegGreen: c("#0e6e5d", 0.45), louvre: c("#8f8d84", 0.5), flap: c("#eceeec", 0.5), line: c("#a8700c", 0.5),
      beamGrey: c("#50595f", 0.6), skirtDark: c("#0b4f45", 0.7), ink: c("#1d4a3f", 0.5), shieldBlack: c("#20251f", 0.5), shieldGold: c("#d8c568", 0.5), lampHead: { color: "#dcdcd4", roughness: 0.2, lamp: { role: "head" } },
    },
    bands: ODEG_BANDS,
    doors: [[0, 9, "odegYellow"]], overDoors: [[DOOR_Y[1], BODY.S - 0.002, "odegYellow"]], roof: "silver", skirt: "odegGreen",
    lodSides: [[0, 1.0, "odegGreen"], [1.0, BROAD[0], "silver"], [BROAD[0], BROAD[1], "odegGreen"], [BROAD[1], 9, "silver"]],
  },
  front: {
    bands: [[0, BODY.Y, "odegGreen"], [BODY.Y, 9, "odegYellow"]],
    panel: "odegGreen", lip: "odegGreen", recessFoot: 0.78, panelTop: 0.83, beam: "beamGrey", housing: "odegYellow", housingTop: "recess", skirtField: "skirtDark",
    lampBar: null, headDisplay: true, displayBox: [0.9, 3.19, 3.325], number: "VT 650.62", numberAt: [-0.06, 1.495, 0.118], ink: "ink", print: "ink",
    closedHoses: true, mask: SQUARE_MASK, onFlank: [MASK_TOP, ["odegGreen", rect(0.69, 1.61, THIN[0], THIN[1])], ["odegGreen", rect(0.69, 1.61, BROAD[0], BROAD[1])]], behindScreen: DESK,
    // the stripes begin at the corners
    onFace: [["odegGreen", rect(1.19, 1.47, THIN[0], THIN[1])], ["odegGreen", rect(1.19, 1.47, BROAD[0], BROAD[1])]],
    marks: (lay) => {
      destination(lay, "OE36 Frankfurt (Oder)", 0.045);
      frontMarks(lay, "ink", 0);
      odegMark((mat, tris) => lay(mat, "front", tris.map((t): Pt => [0.96 - t[0], 1.875 + t[1]]), 1, 0.007), 0.145);
      for (const s of [1, -1]) shield((mat, tris, proud) => lay(mat, "side", tris, s, proud), s);
    },
  },
  bay: "odegYellow", over: [BAY[0] + 0.007, BAY[1] - 0.007],
  signs: ({ read, lay, s, D, X }) => {
    const e = Math.sign(X(0) - X(1));
    doorSigns(lay, read, s, e, "ink", 0);
    odegMark(read(LEN / 2 + s * e * ((0.47 * ODEG_W) / 2), 2.69), 0.47);
    // "Ostdeutsche Eisenbahn" under it, and the address under the stripes
    for (const [u, w] of [[-0.47, 0.4], [0.42, 0.46]] as const) { const d = LEN / 2 + u; lay("ink", fan(rect(d - w, d + w, 2.57, 2.595)), s, 0.006); }
    const www = bars([0, 1, 2].map((i): Pt[] => [0, 1, 2, 3, 4].map((k): Pt => [i * 0.11 + k * 0.021, k % 2 ? 0.008 : 0.085])), 0.016);
    read(LEN / 2 + s * e * 0.66, 0.84)("ink", [...www, ...text(".odeg.info", 0.13, 0.075, 0.016).map((q): Pt => [q[0] + 0.31, q[1]])]);
    smallPrint(lay, s, D, "printGrey");
  },
  extra: (m, X) => {
    const lay = onSide(m, X);
    for (const s of [1, -1]) for (const k of [1, -1]) {
      const at = (d: number): number => (k > 0 ? d : LEN - d);
      // the bays beside the doors, from the skirt to the shoulder
      for (const [a, b] of [[BAY[0] + 0.007, DOOR[0] - 0.002], [DOOR[1] + 0.002, BAY[1] - 0.007]] as const) lay("odegYellow", fan(rect(at(a), at(b), BODY.Y + 0.001, BODY.S - 0.002)), s, 0.0025);
      for (const [y0, y1, d] of LINES) {
        const z0 = halfAt(y0) + 0.0035, z1 = halfAt(y1) + 0.0035;
        m.facets("odegYellow", fan([[at(0.026), 0], [at(d), 0], [at(d), 1], [at(0.026), 1]]).map((q): Vec3 => [X(q[0]), q[1] ? y1 : y0, s * (q[1] ? z1 : z0)]), [0, 0.2, s]);
      }
    }
  },
};

/** The arms of the Amt Schlaubetal on the cab's side: the white brook on green, the cog on black, the leaves on yellow. */
function shield(put: (mat: string, tris: readonly Pt[], proud: number) => void, s: number): void {
  // u from the shield's left edge as read, v over its point, 0.46 m wide and tall
  const D = (u: number): number => 0.945 - s * (u - 0.2), on = (p: readonly Pt[]): Pt[] => p.map((q): Pt => [D(q[0]), 1.65 + q[1]]);
  put("odegGreen", on(fan([[0.0, 0.46], [0.0, 0.17], [0.05, 0.08], [0.2, 0.0], [0.2, 0.46]])), 0.006);
  put("shieldBlack", on(fan([[0.2, 0.22], [0.4, 0.22], [0.4, 0.46], [0.2, 0.46]])), 0.006);
  put("shieldGold", on(fan([[0.2, 0.22], [0.2, 0.0], [0.35, 0.08], [0.4, 0.17], [0.4, 0.22]])), 0.006);
  const brook: Pt[] = [];
  for (let i = 0; i <= 8; i++) brook.push([0.1 + (i % 2 ? 0.03 : -0.03), 0.43 - i * 0.045]);
  put("signWhite", on(bars([brook], 0.035)), 0.01);
  put("signYellow", on(bars([Array.from({ length: 6 }, (_, i): Pt => [0.3 + 0.055 * Math.cos((i * Math.PI) / 3), 0.345 + 0.065 * Math.sin((i * Math.PI) / 3)])], 0.024, true)), 0.01);
  put("odegGreen", on(bars([[[0.27, 0.06], [0.3, 0.18]], [[0.24, 0.13], [0.34, 0.16]], [[0.25, 0.19], [0.35, 0.1]]], 0.025)), 0.01);
}

// ---------------------------------------------------------------------------
// the series

const FACE = (u: Unit): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: DOOR[0] + JOIN, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[0.6, JOIN], [BODY.C, JOIN]], corner: [[0.6, 0.5], [BODY.C, 0.5]], rows: [0.6, BODY.C],
  panes: [], lodGlass: { hw: 1.0, y: [1.8, 3.107] },
  own: (m, e, xTip) => { const X = (d: number): number => e * (xTip - d); drawRs1Nose(m, X, u.front); recessFittings(m, X); },
  lodBands: u === ODEG ? [[0, 0.8, "odegGreen"], [0.8, 9, "odegYellow"]] : [[0, 0.85, "dark"], [0.85, 9, "red"]],
  lod: { profile: [[0.6, 0], [1.8, 0], [3.107, 0.55], [BODY.C, 1.3]], corner: [[0.6, 0.4], [3.107, 0.35], [BODY.C, 0.3]], cornerDepth: [[0.6, 1.0], [3.107, 0.8], [BODY.C, 0.25]], rows: [0.6, 1.8, 3.107, BODY.C] },
});

const leaves = (d: number): Array<[number, number, number]> => { const w = (DOOR[1] - DOOR[0]) / 2; return [[d - w, d, -1], [d, d + w, 1]]; };
const mirrorOf = (p: Pt): [number, number] => [LEN - p[1], LEN - p[0]];

function series(u: Unit): ShinkansenSeries {
  return {
    // 25.5 m over the buffers, 2.9 m wide, 3.7 m high; low floor 0.6 m between the doors (de.wikipedia)
    endLength: LENGTH, midLength: LENGTH, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: 1, B: 0.6, A: 0.68, tiltSection: { wa: 0.99, wl: 0.984, roof: ROOF_POINTS },
    railcarUnderside: UNDERSIDE, wholeSkirt: true,
    // straight between the foot's bends: no slices but there
    reshape: (b) => ({ ...b, stations: [0, ...UNDERSIDE.B.map((p) => p[0]).filter((d) => d > 1e-6 && d < b.length - 1e-6), b.length] }),
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE(u),
    windows: [END_Y, MID_Y], windowW: 1.2, pitch: 1.6, windowFrameMat: "frameBlack",
    door: DOOR_Y, doorW: (DOOR[1] - DOOR[0]) / 2, doorGlassW: 0.35, noDoorStep: true,
    layout: {
      end: { doors: [...leaves(DOOR_C), ...leaves(LEN - DOOR_C)], windows: [], rows: [[[END_BAND[0], END_BAND[1]], mirrorOf(END_BAND)], [[MID_BAND[0], MID_BAND[1]]]] },
      middle: { doors: [], windows: [] },
    },
    endNumberAt: [LEN / 2 - 0.62, 0.66, 0.05],
    // B'B': 17.1 m between the bogies, 1.8 m wheelbase (the kit's own bogie needs 2.05 m: only its skirt and cabin read it), 770 mm wheels
    bogieCentres: PIVOTS, wheelR: 0.385, wheelbase: 2.05, drawBogie: rs1Bogie, traction: "diesel", exhaustInFittings: true, single: true,
    endCoupler: "buffers", bufferGap: REACH, ownCabCoupler: true, bufferBeam: false, noGangways: true,
    fittings: (m, b, X) => {
      rs1Fittings(m, b, X, u.bay, u.over, true, KIND);
      m.scope("signs", () => signs(m, X, u.signs));
      if (u.extra) m.scope("side paint", () => u.extra!(m, X));
    },
    // the cooler's fairing in the distant model
    lodRoof: { d: [JOIN + 2.1, JOIN + 6.0], hw: 1.0, y: [BODY.C - 0.1, 3.87], mat: "fairing" },
    liveries: { dbRegio: DB_REGIO.livery, odeg: ODEG.livery },
    weight: { end: 40, middle: 40 }, power: 514, maxspeed: 120,
  };
}

const BY_LIVERY: Record<string, ShinkansenSeries> = { dbRegio: series(DB_REGIO), odeg: series(ODEG) };
export const BR650: ShinkansenSeries = BY_LIVERY.dbRegio!;
export const BR650_PARAMS = seriesParams(BR650);
const seriesOf = (v?: ParamValues): ShinkansenSeries => BY_LIVERY[String(v?.livery ?? "dbRegio")] ?? BR650;
export function db650(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), BR650_PARAMS, v); }
export function db650Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), BR650_PARAMS, v); }
