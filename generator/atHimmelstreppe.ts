// The NOVOG ET 1 - ET 9 "Die Himmelstreppe" (Stadler, 2012 - 2013), the three-car low-floor electric
// unit of the Mariazellerbahn (760 mm gauge, 6.5 kV 25 Hz), drawn on the series kit (shinkansen.ts)
// with its own head (atHimmelstreppeNose.ts) and script (atHimmelstreppeScript.ts): two motor end cars,
// each on one motor bogie under its high-floor cab section, and the low-floor middle car with the two
// single-arm pantographs (Bo'2'2'Bo', 50.74 m over the couplers, 2.65 m wide). The gold body with the
// grey window band, stepping down behind each end car's door where the floor drops to 400 mm; upright
// sides, a fold at 2.75 m, a flank leaning in to a dark seam and the roof fairing over it. See
// docs/models/austria-units.md.
//
// Measured on photo-himmelstreppe1.jpg (the whole unit side-on; the 3840 px original at 91.3 px/m: every
// car's windows, doors, joints and paint heights) and on photo-himmelstreppe-in-wienerbruck-okt-2020.jpg,
// its side taken out of perspective (250 px/m: script, emblem, cab window, hatches, sockets). d behind the
// crease's middle (the tip) for the end cars, behind the body's +X end for the middle car.
//
// The unit's two sides differ: seen with the cab at the right, one end car has three low windows behind
// its door (ET 5, ET 6), the other a blank stretch and two (ET 5 at Weissenbach); side-on the blank
// stretches lie on one side of the unit. So the leading car carries the three on its +Z side and the rear
// one on its -Z side.
//
// Narrow gauge: drawn on the kit's running gear (the game lays one track); the body's 2.65 m and the
// 770 mm wheels are the prototype's.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamValues, ProceduralDesign } from "./design.ts";
import { add, type Pt } from "./sliceLoft.ts";
import type { Vec3 } from "./meshCore.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { sideAt, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { B, C, GREY_HIGH, HIMMELSTREPPE_FACE, JOIN, LEAN, REACH, ROOF, S, W, Y } from "./atHimmelstreppeNose.ts";
import { SCRIPT_WIDTH, scriptTriangles } from "./atHimmelstreppeScript.ts";

/** Lengths over the couplers: each end car 17.07 m, the middle car 16.6 m, 50.74 m the unit (de.wikipedia; the side photograph's three bodies alike, 16.6 m between joints). */
const END_LENGTH = 17.07;
const MID_LENGTH = 16.6;
/** d behind the body's front end of a d behind the tip. */
const at = (d: number): number => d - JOIN;
/** The end car's body from its join to its inner end. */
const END_BODY = END_LENGTH - REACH - JOIN - 0.25;
/** The skirt's top: the sides run straight down to 0.2 m over the rail and hide the bogies. */
const A = 0.3;

/** The grey window band: down to 1.0 m in the low-floor sections, to GREY_HIGH in the end car's high-floor section; up to the fold. */
const GREY_LOW = 1.0;
/** The windows' sill and head: the high-floor sections' (floor 980 mm) and the low-floor sections' (floor 400 mm). */
const WIN_HIGH: readonly [number, number] = [1.67, 2.58];
const WIN_LOW: readonly [number, number] = [1.08, 2.58];
/** The end car's door, d behind the tip: the high-floor section ends at it. */
const DOOR_TIP: readonly [number, number] = [8.63, 10.25];

/** The paint (all photographs) and the running number of the photographed ET 5. */
const NOVOG: ShinkansenLivery = {
  title: "NOVOG", number: "ET5",
  palette: {
    gold: c("#c89a45", 0.3), goldDark: c("#94713a", 0.45), grey: c("#8f959b", 0.35), greyDark: c("#64696f", 0.45), doorG: c("#cdd0d3", 0.35), white: c("#f3f1ea"),
    emblem: c("#d2a247", 0.3), emblemLine: c("#33456f", 0.5), goldInk: c("#c08a35", 0.4),
    crash: c("#c3c6c9", 0.4), steelDark: c("#565b60", 0.45), coupler: c("#3b3d40", 0.6), couplerPlate: c("#8d8277", 0.6), couplerCone: c("#a8a49c", 0.45), couplerBox: c("#343432", 0.6),
    socket: c("#6c6a4c", 0.6), label: c("#e8c623", 0.5), label2: c("#e9e8e4", 0.5), redMark: c("#c32a22", 0.5), blueMark: c("#2c4d9a", 0.5),
    vent: c("#4f4230", 0.7), display: c("#2f6236", 0.2), hood: c("#59616a", 0.25), reflector: c("#a9b0b6", 0.2), wiper: c("#17181a", 0.6), mirror: c("#3c4046", 0.3),
    lettering: c("#f3f1ea"), roofDark: c("#45484c", 0.6), roofPanel: c("#a9adb0", 0.45),
  },
  bands: [[0, GREY_LOW, "gold"], [GREY_LOW, S, "grey"], [S, 9, "gold"]],
  doors: [[0, 9, "doorG"]],
  roof: "gold", skirt: "gold",
  // the high-floor section's gold up to its windows, from the cab back to the door
  endSweeps: [{ mat: "gold", front: [[A, -1], [GREY_HIGH, -1]], back: [[A, DOOR_TIP[0] - 0.02], [GREY_HIGH, DOOR_TIP[0] - 0.02]] }],
  lodSideFields: { end: [{ d: [0, DOOR_TIP[0]], bands: [[0, GREY_HIGH, "gold"], [GREY_HIGH, S, "grey"], [S, 9, "gold"]] }] },
};

/** The end car's windows: a narrow and two wide ones ahead of the door, two low ones to the joint, a third behind the door on one side (`three`, +1 the +Z side). */
const endLayout = (three: number): SeriesLayout => ({
  doors: [[at(DOOR_TIP[0]), at(DOOR_TIP[1]), 1]],
  windows: [[at(3.93), at(4.57)], [at(4.79), at(6.34)], [at(6.56), at(8.13)]],
  rows: [
    [[at(3.93), at(4.57)], [at(4.79), at(6.34)], [at(6.56), at(8.13)]],
    [[at(12.54), at(14.1)], [at(14.32), at(15.86)]],
    [[at(10.76), at(12.32)]],
  ],
  rowSides: [0, 0, three],
});
/** The middle car, alike on both sides: two high windows at each end over the trailer bogies, low ones between, the door behind the fourth. */
const MIDDLE: SeriesLayout = {
  doors: [[8.44, 10.06, 1]],
  windows: [],
  rows: [[[0.39, 1.94], [2.18, 3.73], [12.37, 13.92], [14.14, 15.69]], [[3.97, 5.53], [5.75, 7.32], [10.59, 12.13]], []],
};

/** The pantographs' base frames, d behind the middle car's ends: the raised one's head 2.5 m inside the joint, its knee toward the car's middle. */
const PANTOGRAPH_D = 2.7;

const fan = (pts: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!);
  return out;
};

/**
 * Artwork on side `sd`, [u, v] with u to the reader's right: its left edge at d0 + w on the +Z side (the
 * cab at the reader's right), at d0 on the other. The script and the emblem read the same way on both.
 */
const readable = (sd: number, tris: readonly Pt[], d0: number, w: number, v0: number): Pt[] => tris.map((p): Pt => [sd > 0 ? d0 + w - p[0] : d0 + p[0], v0 + p[1]]);

/**
 * The emblem behind the cab window (ET 6 out of perspective at 1000 px/m): a gold drop leaning to the
 * reader's right with its point up, its left flank cut into steps, blue lines along them, and the white
 * sickle against the steps. [u, v] from the sickle's left edge and the drop's foot, m.
 */
const DROP: readonly Pt[][] = [
  [[0.02, 0.24], [0.045, 0.155], [0.105, 0.075], [0.185, 0.02], [0.275, 0], [0.375, 0.005], [0.475, 0.04], [0.565, 0.105], [0.625, 0.175], [0.655, 0.275], [0.12, 0.295]],
  [[0.12, 0.295], [0.655, 0.275], [0.66, 0.395], [0.12, 0.39]], [[0.21, 0.44], [0.12, 0.39], [0.66, 0.395], [0.632, 0.5], [0.21, 0.52]],
  [[0.21, 0.52], [0.632, 0.5], [0.595, 0.56], [0.285, 0.565]], [[0.285, 0.565], [0.595, 0.56], [0.585, 0.63], [0.285, 0.625]],
  [[0.285, 0.625], [0.585, 0.63], [0.59, 0.73], [0.615, 0.79], [0.515, 0.78], [0.37, 0.67]],
];
const SICKLE: readonly Pt[][] = [
  [[0.005, 0.255], [0, 0.315], [0.015, 0.425], [0.12, 0.39], [0.12, 0.295]], [[0.015, 0.425], [0.06, 0.535], [0.135, 0.615], [0.21, 0.52], [0.21, 0.44], [0.12, 0.39]],
  [[0.135, 0.615], [0.225, 0.66], [0.315, 0.673], [0.37, 0.67], [0.285, 0.625], [0.285, 0.565], [0.21, 0.52]],
];
const STEPS: ReadonlyArray<readonly [Pt, Pt]> = [
  [[0.02, 0.25], [0.475, 0.045]], [[0.12, 0.293], [0.62, 0.17]], [[0.145, 0.38], [0.655, 0.3]], [[0.225, 0.433], [0.66, 0.4]], [[0.225, 0.515], [0.63, 0.5]],
  [[0.28, 0.56], [0.59, 0.56]], [[0.3, 0.625], [0.585, 0.625]], [[0.37, 0.663], [0.585, 0.663]], [[0.43, 0.7], [0.585, 0.7]], [[0.455, 0.735], [0.59, 0.735]], [[0.515, 0.767], [0.605, 0.767]],
];
const EMBLEM_W = 0.66;
function emblem(m: MeshBuilder, b: SliceBody, X: (d: number) => number, sd: number, d0: number, v0: number, k: number, lines: boolean): void {
  const put = (tris: Pt[]): Pt[] => readable(sd, tris.map((p): Pt => [p[0] * k, p[1] * k]), d0, EMBLEM_W * k, v0);
  sideDecal(m, b, X, sd, "emblem", put(DROP.flatMap((p) => fan(p))), 0.006);
  sideDecal(m, b, X, sd, "white", put(SICKLE.flatMap((p) => fan(p))), 0.006);
  if (lines) sideDecal(m, b, X, sd, "emblemLine", put(STEPS.flatMap(([p, q]) => fan([[p[0], p[1] - 0.006], [q[0], q[1] - 0.006], [q[0], q[1] + 0.006], [p[0], p[1] + 0.006]]))), 0.01);
}

/** A polygon with its corners rounded, two cuts each. */
function rounded(pts: readonly Pt[], r: number): Pt[] {
  const out: Pt[] = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i]!, a = pts[(i + n - 1) % n]!, b = pts[(i + 1) % n]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const q: Pt = [p[0] + ((a[0] - p[0]) * r) / la, p[1] + ((a[1] - p[1]) * r) / la], s: Pt = [p[0] + ((b[0] - p[0]) * r) / lb, p[1] + ((b[1] - p[1]) * r) / lb];
    out.push(q, [(q[0] + s[0]) * 0.16 + p[0] * 0.68, (q[1] + s[1]) * 0.16 + p[1] * 0.68], s);
  }
  return out;
}

/** The cab's side window: its raked front following the pillar, a rubber frame, the sliding pane's bar; and the mirror on its arm between two gold brackets. */
function cabSide(m: MeshBuilder, b: SliceBody, X: (d: number) => number, sd: number): void {
  const P = (d: number, y: number, off: number): Vec3 => add([X(at(d)), y, sideAt(b, 0, y, sd).z], [0, 0, sd * off]);
  m.scope("cab window", () => {
    const o: Pt[] = [[1.73, 1.66], [1.73, 2.6], [0.8, 2.6], [0.41, 1.66]], g: Pt[] = [[1.665, 1.725], [1.665, 2.535], [0.845, 2.535], [0.51, 1.725]];
    const put = (pts: Pt[]): Pt[] => fan(pts).map((p): Pt => [at(p[0]), p[1]]);
    sideDecal(m, b, X, sd, "rubber", put(rounded(o, 0.11)), 0.008);
    sideDecal(m, b, X, sd, "cabGlass", put(rounded(g, 0.07)), 0.014);
    sidePanel(m, b, X, sd, "rubber", at(1.255), at(1.22), 1.725, 2.535, 0.02, 0.01);
    // the inner frame's bright line under the panes
    sidePanel(m, b, X, sd, "greyDark", at(1.64), at(0.6), 1.725, 1.74, 0.018, 0.01);
  });
  m.scope("mirror", () => {
    const box = (mat: string, d0: number, d1: number, y0: number, y1: number, o0: number, o1: number): void => {
      const z = sd * W;
      block(m, mat, Math.min(X(at(d0)), X(at(d1))), Math.max(X(at(d0)), X(at(d1))), y0, y1, Math.min(z + sd * o0, z + sd * o1), Math.max(z + sd * o0, z + sd * o1));
    };
    box("gold", 0.68, 0.78, 2.47, 2.56, -0.04, 0.09);
    box("gold", 0.56, 0.7, 1.38, 1.54, -0.02, 0.09);
    // the housing, its front edges rounded off
    const [d0, d1, y0, y1] = [0.8, 1.0, 2.02, 2.42];
    const ring = (f: number): Vec3[] => rounded([[d0, y0], [d1, y0], [d1, y1], [d0, y1]], 0.05).map((p) => P((d0 + d1) / 2 + (p[0] - (d0 + d1) / 2) * f, (y0 + y1) / 2 + (p[1] - (y0 + y1) / 2) * f, 0.19));
    m.slab("mirror", ring(1), [0, 0, -sd * 0.12]);
    // its glass looks back along the train
    const back = Math.min(X(at(d1)), X(at(d1 + 0.012))), fore = Math.max(X(at(d1)), X(at(d1 + 0.012))), zs = [P(0.9, 2.2, 0.09)[2], P(0.9, 2.2, 0.17)[2]];
    block(m, "greyDark", back, fore, y0 + 0.07, y1 - 0.07, Math.min(...zs), Math.max(...zs));
    const rod = (a: Vec3, q: Vec3): void => m.rod("wiper", a, q, 0.014, 6);
    rod(P(0.72, 2.5, 0.07), P(0.72, 2.38, 0.1)); rod(P(0.72, 2.38, 0.1), P(0.88, 2.36, 0.1));
    rod(P(0.88, 2.07, 0.1), P(0.66, 2.05, 0.1)); rod(P(0.66, 2.05, 0.1), P(0.63, 1.53, 0.05));
  });
}

/** A patch on the roof fairing's flank over the seam: along d, across t from 0 at the seam to 1 at the roof's edge. */
function flank(m: MeshBuilder, X: (d: number) => number, sd: number, mat: string, pts: ReadonlyArray<Pt>, proud: number): void {
  const [z0, y0] = ROOF[0]!, [z1, y1] = ROOF[1]!, l = Math.hypot(z0 - z1, y1 - y0), n: Pt = [(y1 - y0) / l, (z0 - z1) / l];
  const P = (p: Pt): Vec3 => [X(p[0]), y0 + (y1 - y0) * p[1] + n[1] * proud, sd * (z0 + (z1 - z0) * p[1] + n[0] * proud)];
  m.facets(mat, fan(pts).map(P), [0, n[1], sd * n[0]]);
}
const box4 = (d0: number, d1: number, t0: number, t1: number): Pt[] => [[d0, t0], [d1, t0], [d1, t1], [d0, t1]];

/** The roof's seam and panels, the artwork, the cab side and the small signs; the middle car's pantograph wells and its folded pantograph. */
function fittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const x = (d0: number, d1: number) => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))] as const;
  const L = car.length;
  m.scope("roof seam", () => { for (const sd of [1, -1]) flank(m, X, sd, "rubber", box4(0, L - 0.01, 0.0, 0.055), 0.006); });
  // a joint line across the fairing every few metres, the brown ventilation grille
  const joints = (ds: readonly number[]): void => { for (const sd of [1, -1]) for (const d of ds) flank(m, X, sd, "goldDark", box4(d, d + 0.02, 0.07, 0.99), 0.005); };
  const grille = (d0: number, d1: number): void => { for (const sd of [1, -1]) for (let k = 0; k < 4; k++) flank(m, X, sd, "vent", box4(d0, d1, 0.3 + k * 0.15, 0.38 + k * 0.15), 0.006); };
  const sign = (mat: string, d0: number, d1: number, y0: number, y1: number, proud = 0.006): void => { for (const sd of [1, -1]) sidePanel(m, b, X, sd, mat, d0, d1, y0, y1, proud, 0.01); };
  if (car.end) {
    m.scope("roof equipment", () => {
      joints([at(3.1), at(5.0), at(8.9), at(11.3), at(13.6)]);
      grille(at(9.3), at(10.9));
      // the grey hatches over the high-floor section
      for (const sd of [1, -1]) for (const [d0, d1] of [[5.1, 6.78], [6.86, 8.54]] as const) flank(m, X, sd, "roofPanel", box4(at(d0), at(d1), 0.2, 0.9), 0.008);
      const [x0, x1] = x(at(3.9), at(8.8));
      block(m, "gold", x0, x1, C - 0.06, C + 0.05, -0.32, 0.32);
    });
    for (const sd of [1, -1]) {
      m.scope("emblem", () => emblem(m, b, X, sd, at(2.5), 1.69, 1, true));
      m.scope("script", () => sideDecal(m, b, X, sd, "white", readable(sd, scriptTriangles(SCRIPT_WIDTH), at(1.97), SCRIPT_WIDTH, 0.72), 0.009));
      m.scope("cab side", () => cabSide(m, b, X, sd));
    }
    m.scope("side fittings", () => {
      // the three jacking sockets, the hatches' outlines behind the corner
      for (const d of [1.28, 1.45, 1.63]) sign("coupler", at(d), at(d + 0.1), 0.58, 0.67);
      const hatch = (d0: number, d1: number, y0: number, y1: number): void => { sign("goldDark", at(d0), at(d0 + 0.012), y0, y1); sign("goldDark", at(d1 - 0.012), at(d1), y0, y1); sign("goldDark", at(d0 + 0.012), at(d1 - 0.012), y1 - 0.012, y1); sign("goldDark", at(d0 + 0.012), at(d1 - 0.012), y0, y0 + 0.012); };
      hatch(0.95, 1.18, 0.53, 0.79); hatch(0.42, 0.66, 0.94, 1.33);
      // the red emergency handle ahead of the door, the yellow and blue sign behind it
      sign("redMark", at(8.2), at(8.4), 1.2, 1.3);
    });
  } else {
    m.scope("roof equipment", () => {
      joints([4.4, 6.6, 9.4, 11.7]);
      grille(7.4, 8.9);
      // the fairing cut open where each pantograph stands: the dark well across the roof and down its flanks
      for (const [d0, d1] of [[1.2, 4.0], [L - 4.0, L - 1.2]] as const) {
        const [x0, x1] = x(d0, d1);
        block(m, "roofDark", x0, x1, C - 0.08, C + 0.035, -0.62, 0.62);
        const mid = d0 < L / 2 ? [1.95, 2.6] as const : [L - 2.6, L - 1.95] as const;
        for (const sd of [1, -1]) flank(m, X, sd, "roofDark", [[mid[0] + 0.12, 0.22], [mid[1] - 0.12, 0.22], [mid[1] + 0.12, 1], [mid[0] - 0.12, 1]], 0.009);
      }
    });
    // the small gold script and emblem under the outermost high windows
    for (const sd of [1, -1]) for (const d0 of [0.95, 12.85]) m.scope("script", () => {
      sideDecal(m, b, X, sd, "goldInk", readable(sd, scriptTriangles(2.3, true), d0, 2.3, 1.08), 0.009);
      emblem(m, b, X, sd, sd > 0 ? d0 + 1.06 : d0 + 1.06, 1.425, 0.24, false);
    });
    const xc = X(L - PANTOGRAPH_D);
    m.scope("pantograph", () => singleArm(m, { xc, roofY: C + 0.035, baseY: C + 0.3, h: -1, raised: false }));
  }
  // the yellow and blue sign beside every door
  const s = car.end ? at(10.42) : 8.1;
  m.scope("door sign", () => { sign("label", s, s + 0.14, 1.94, 2.06); sign("blueMark", s, s + 0.14, 1.86, 1.94); });
}

export const HIMMELSTREPPE: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean: LEAN, B, A, tiltSection: { wa: 0.999, wl: 0.98, roof: ROOF },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: HIMMELSTREPPE_FACE, ownCabCoupler: true,
  windows: [WIN_HIGH, WIN_LOW, WIN_LOW], windowW: 1.55, pitch: 1.78, windowCornerR: 0.1,
  // two leaves, each with a tall round-ended window
  door: [0.32, 2.65, 1.1, 2.4], doorW: 1.62, doorGlassW: 0.4, doorGlassPair: 0.81, doorGlassR: 0.1, noDoorStep: true,
  layout: { end: endLayout(1), middle: MIDDLE }, rearEnd: { layout: endLayout(-1) },
  // the number small beside the emblem's foot is the face's; on the side at the car's inner end
  numberAt: [END_BODY / 2 - 0.45, 0.5, 0.09], endNumberOnly: true,
  // the motor bogie under the high-floor section, the middle car's trailer bogies drawn under the
  // joints (the end cars hang on the middle car); a lone car stands on its own bogie 2.0 m inside its
  // inner end. 770 mm wheels; the kit's 2.2 m bogies (the motor bogies' wheelbase; the trailers' 1.9 m).
  // The skirts run whole over them: only the wheels' feet show
  bogieCentres: 9.5, endBogies: [at(4.48), END_BODY - 2.0], jacobsInset: 2.0, wheelR: 0.385, wheelbase: 2.2, wholeSkirt: true,
  couplerY: 0.42,
  // the bellows close the joint over the body's whole height
  jointShroudProfile: [[-1.2, 0.3], [1.2, 0.3], [1.22, 2.7], [0.86, 3.2], [-0.86, 3.2], [-1.22, 2.7]],
  cars: [3], pantographAt: PANTOGRAPH_D, pantographSeat: C + 0.035,
  fittings,
  liveries: { novog: NOVOG },
  weight: { end: 26, middle: 23 }, power: 600, maxspeed: 80,
};

export const HIMMELSTREPPE_PARAMS = seriesParams(HIMMELSTREPPE);

export function noevogHimmelstreppe(v?: ParamValues): MeshBuilder { return buildSeries(HIMMELSTREPPE, HIMMELSTREPPE_PARAMS, v); }
export function noevogHimmelstreppeLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(HIMMELSTREPPE, HIMMELSTREPPE_PARAMS, v); }

/**
 * The game's figures (de.wikipedia): 75 t in service, 1,200 kW from four motors on the end cars' two
 * motor bogies, 80 km/h, 0.9 m/s2; an end car taken as 26 t with half the power, the middle car 23 t.
 */
export function himmelstreppeGame(g: GameProperties): GameProperties {
  return {
    ...g, weight: 26, power: 600, accel: 0.9,
    variants: g.variants?.map((v) => (v.params.unit === "middleCar" ? { ...v, weight: 23, power: 0 } : v.params.unit === "train" ? { ...v, weight: 75, power: 1200 } : v)),
  };
}

/** The design (generator/atUnits.ts lists it). */
export const HIMMELSTREPPE_DESIGN: ProceduralDesign = ((d) => ({ ...d, game: himmelstreppeGame(d.game!) }))(
  seriesDesign("proc-vehicle-noevog-himmelstreppe", "Himmelstreppe", HIMMELSTREPPE, HIMMELSTREPPE_PARAMS, noevogHimmelstreppe, noevogHimmelstreppeLod, "noevog-himmelstreppe", "uic"),
);
