// The SNCF X 73500 "A TER" (Alstom / De Dietrich with LHB, 1999 - 2004): a single diesel railcar on the
// series kit (shinkansen.ts) with a cab of its own at both ends (frX73500Nose.ts) and its body's own
// glazing bands, louvres, fairings and roof (frX73500Car.ts). The two MAN engines sit under the cabs
// behind the grilles; the body stands high over the two bogies and comes down to a low floor between
// them, a single-leaf door a side at each end of it. Measured on the photographs in
// assets/sncf-x73500/ (SOURCES.md). See docs/models/france-trains.md.
//
// 28.90 m over the couplers (27.9 m from tip to tip, the couplers 0.5 m out), 2.90 m wide, 3.70 m
// high; bogie centres 17.5 m, 2.1 m wheelbase, 840 mm wheels (fr.wikipedia "X 73500").
//
// Two schemes, each one photographed unit's: `ter` X 73529 (Chartres) - silver, the blue band and cap,
// the number on the lip over the coupler; `alsace` X 73908 - the stripes of TER Alsace, blue doors, the
// number on the blue corners, a fin aerial in place of the box on the cab. X 73908 is an X 73900, the
// Alsace units fitted out for Germany; the body is the same moulding.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { sideDecal, type SliceBody } from "./sliceBody.ts";
import { rect, type Field } from "./frRegiolisNose.ts";
import { motorBogieOf } from "./frRegiolisCar.ts";
import { BAND, drawX73500Nose, JOIN, REACH, ROOF, sncfBadge, star, terMark, word, type NoseLayer, type NosePaint } from "./frX73500Nose.ts";
import { BODY, carFittings, DOOR, HIGH_ALL, LOW_BAND, LOW_PANES, plainStations, TIP, undersideTable, type CarPaint } from "./frX73500Car.ts";

type Scheme = "ter" | "alsace";
/** The body between the cabs. */
const L = TIP - 2 * JOIN;
const spans = (list: readonly Pt[]): Array<[number, number]> => list.map((p): [number, number] => [p[0] - JOIN, p[1] - JOIN]);

// ---------------------------------------------------------------------------
// the liveries' paint

const TER_NOSE: NosePaint = {
  fields: [],
  marks: (lay) => {
    badge(lay, 1.47, 1.88, 0.52);
    const [letters, stroke] = terMark(-0.475, 1.24, 0.95), d = lay.side > 0 ? 2.6 : 2.55;
    lay.flank("terBlue", letters, d); lay.flank("yellow", stroke, d, 0.008);
    lay.front("white", word("73529", 0, 1.468, 0.095, 0.062, 0.02, 0.018));
  },
};
function badge(lay: NoseLayer, d: number, y: number, w: number): void {
  const [plate, letters] = sncfBadge(0, y, w);
  lay.flank("sncfRed", plate, d); lay.flank("white", letters, d, 0.009);
}
const TER_CAR: CarPaint = { fields: [], slope: [], crownBox: true, marks: () => undefined };

/** The stripes of TER Alsace under the glazing and over it, [paint, d from, to], read off X 73908. */
const LOW_STRIPES: ReadonlyArray<readonly [string, number, number]> = [
  ["olive", 2.66, 3.18], ["brown", 3.18, 3.34], ["beige", 3.34, 3.485], ["brown", 3.52, 3.74], ["yellow", 3.74, 4.13], ["green", 4.39, 4.75], ["greyGreen", 5.3, 5.55],
];
const HIGH_STRIPES: ReadonlyArray<readonly [string, number, number]> = [["brown", 2.88, 3.12], ["yellow", 3.12, 3.485], ["lightGreen", 3.7, 4.15]];
const zone = (list: ReadonlyArray<readonly [string, number, number]>, y0: number, y1: number): Field[] => list.filter((q) => q[1] < JOIN).map((q): Field => ({ mat: q[0], polys: [rect(q[1], q[2], y0, y1)] }));
const ALSACE_NOSE: NosePaint = {
  fields: [
    { mat: "magenta", polys: [rect(2.26, 2.41, 0.9, BAND[0] - 0.004)] },
    ...zone(LOW_STRIPES, 0.9, BAND[0] - 0.004),
    { mat: "lightGreen", polys: [rect(0.5, 2.66, 0.9, 1.823)] },
    ...zone(HIGH_STRIPES, BAND[1], 3.46),
    { mat: "lightGreen", polys: [rect(1.6, 1.98, 2.905, 3.3)] },
    { mat: "beige", polys: [rect(1.98, 2.88, BAND[1], 3.46)] },
  ],
  marks: (lay) => {
    badge(lay, 1.47, 1.92, 0.5);
    const [letters, stroke] = terMark(-0.42, 1.98, 0.48);
    lay.flank("white", letters, 2.44); lay.flank("yellow", stroke, 2.44, 0.008);
    lay.flank("white", word("ALSACE", 0.24, 2.01, 0.085, 0.045, 0.014, 0.013), 2.44);
    // the region's plate
    lay.flank("white", [rect(-0.21, 0.21, 1.93, 2.54)], 3.27);
    lay.flank("terBlue", star(-0.02, 2.37, 0.15), 3.27, 0.009);
    lay.flank("yellow", [[[0.06, 2.41], [0.18, 2.47], [0.09, 2.36]]], 3.27, 0.009);
    lay.flank("print", [rect(-0.13, 0.14, 2.1, 2.135), rect(-0.15, 0.16, 1.985, 2.04)], 3.27, 0.009);
    // the number on the blue corners
    const u = 1.015;
    for (const k of [-1, 1]) lay.front("white", word("908", k * u, 1.52, 0.125, 0.058, 0.016, 0.017, 0.1));
  },
};
const ALSACE_CAR: CarPaint = {
  fields: LOW_STRIPES.filter((q) => q[1] > JOIN).map((q) => ({ mat: q[0], d: [q[1], q[2]] as Pt, y: [0.93, BAND[0]] as Pt })),
  slope: HIGH_STRIPES.filter((q) => q[1] > JOIN).map((q) => ({ mat: q[0], d: [q[1], q[2]] as Pt })),
  crownBox: false,
  marks: (m: MeshBuilder, sb: SliceBody, X: (d: number) => number, s: number) => {
    // the wordmark high on the low floor's glazing
    const t: Pt[] = [];
    for (const p of terMark(-0.45, 2.45, 0.7)[0]) for (let k = 1; k + 1 < p.length; k++) for (const q of [p[0]!, p[k]!, p[k + 1]!]) t.push([L / 2 - s * q[0], q[1]]);
    sideDecal(m, sb, X, s, "white", t, 0.015);
  },
};

// ---------------------------------------------------------------------------
// colours

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const COMMON: Record<string, MaterialSpec> = {
  silver: c("#b9bec1", 0.3), sill: c("#a4a9ac", 0.32), fairing: c("#b3b8bb", 0.28), cowl: c("#c6cacc", 0.28), louvre: c("#b0b5b8", 0.35), blue: c("#2545b0", 0.28), housing: c("#777b7e", 0.4), housingSlat: c("#8b8f91", 0.4), ploughGrey: c("#808487", 0.45),
  panel: c("#3a3f44", 0.18), bandDark: c("#32373c", 0.2), maskBlack: c("#1f2327", 0.2), strip: c("#5c6165", 0.35), hatchDark: c("#1c2d6c", 0.3), paneEdge: c("#969b9e", 0.35), hatchEdge: c("#a5aaac", 0.4), blind: c("#8c9aa0", 0.4),
  glass: pane("#22282d"), cabGlass: pane("#22282d"), screenGlass: pane("#2c363d"), lampPanel: pane("#33383d"), domeGlass: pane("#a9b4bb"), display: pane("#1b1d1f"),
  lampField: c("#9fa4a6", 0.35), lampRing: c("#5a6064", 0.35), lampHead: { color: "#f7f4e8", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#a4504a", roughness: 0.3, lamp: { role: "tail" } },
  white: c("#f2f3f3", 0.4), print: c("#33383c", 0.5), terBlue: c("#2440a6", 0.4), sncfRed: c("#c4184a", 0.4), yellow: c("#e2c52f", 0.4),
  seamDark: c("#2a2d30", 0.7), slotGrey: c("#54595d", 0.7), grille: c("#1e2022", 0.75), recessDark: c("#121315", 0.9), rim: c("#606467", 0.5), cheek: c("#8d9193", 0.5), stepLight: c("#c9cccd", 0.4), wiper: c("#0e0f11", 0.6),
  couplerSteel: c("#4c4d4a", 0.6), couplerDark: c("#1e2022", 0.75), couplerPale: c("#8f9395", 0.45), contactBox: c("#7d7266", 0.6), plateYellow: c("#e3b51f", 0.5), hose: c("#17181a", 0.8),
  roofG: c("#c4c8ca", 0.5), roofCase: c("#aeb3b5", 0.5), roofRib: c("#b7bbbd", 0.5), roofBrown: c("#5b4d42", 0.7), exhaustPipe: c("#6a5140", 0.65), roofPipe: c("#6f7274", 0.5),
  under: c("#232528", 0.85), caseDark: c("#33373a", 0.75), caseGrey: c("#4d5255", 0.7), damper: c("#777a78", 0.5),
  bogieFrame: c("#4b4640", 0.75), bogieLight: c("#615b53", 0.7), rubberSpring: c("#1a1b1d", 0.9), spring: c("#6b6862", 0.6), tread: c("#4a4745", 0.6), wheelPlate: c("#4b4a47", 0.65), wheel: c("#3e3d3b", 0.65),
};
/** What the two schemes share in paint. */
const livery = (title: string, number: string, own: Partial<ShinkansenLivery>, more: Record<string, MaterialSpec> = {}): ShinkansenLivery => ({
  title, number, palette: { ...COMMON, ...more },
  bands: [[0, BODY.Y, "sill"], [BODY.Y, 9, "silver"]],
  roof: "roofG", skirt: "sill",
  lodSides: [[0, 9, "silver"]],
  ...own,
});
const TER = livery("TER", "X 73529", { doors: [[0, BODY.Y, "sill"], [BODY.Y, LOW_BAND[0], "silver"], [LOW_BAND[0], 9, "bandDark"]] });
const ALSACE = livery("TER Alsace", "X 73908", { doors: [[0, BODY.Y, "doorBlue"], [BODY.Y, 9, "doorBlue"]] }, {
  doorBlue: c("#263f86", 0.35), lightGreen: c("#a9cf96", 0.4), greyGreen: c("#a3aca2", 0.35), green: c("#4fae3c", 0.4), brown: c("#8f6b35", 0.45), beige: c("#c2bb8c", 0.4), olive: c("#8c8468", 0.4), magenta: c("#b81f4c", 0.4),
});

// ---------------------------------------------------------------------------
// the series

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own. */
const faceOf = (paint: NosePaint): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 8.81, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[0.5, JOIN], [3.3, JOIN]], corner: [[0.5, 0.5], [3.3, 0.5]], rows: [0.5, 3.3],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.84, y: [2.2, 3.38] },
  fittings: (m, n) => drawX73500Nose(m, (d) => n.s.e * (n.s.xTip - d), paint),
  lodBands: [[0, 9, "blue"]],
  lod: { profile: [[0.5, 0.1], [2.2, 0.57], [3.39, 1.93], [3.73, 3.4]], corner: [[0.5, 0.4], [2.2, 0.42], [3.73, 0.4]], cornerDepth: [[0.5, 0.6], [2.2, 0.7], [3.73, 0.1]], rows: [0.5, 2.2, 3.39, 3.73] },
});
const seriesOf = (scheme: Scheme): ShinkansenSeries => {
  const nose = scheme === "ter" ? TER_NOSE : ALSACE_NOSE, car = scheme === "ter" ? TER_CAR : ALSACE_CAR, over = BODY.over;
  return {
    endLength: TIP + 2 * REACH, midLength: TIP + 2 * REACH, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, B: over[1], A: over[0], arc: 2,
    tiltSection: { wa: 0.95, wl: 0.86, foldLower: true, roof: ROOF.slice(0, -1) },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(nose),
    railcarUnderside: { Y: [[0, BODY.Y], [L, BODY.Y]], A: undersideTable(0), B: undersideTable(1) },
    windows: [BAND, LOW_BAND], windowW: 1.6, pitch: 1.6, windowFrameMat: "bandDark",
    door: [DOOR.y[0], DOOR.y[1], DOOR.glass[0], DOOR.glass[1]], doorW: DOOR.d[1] - DOOR.d[0], doorGlassW: scheme === "ter" ? 1.36 : 0.86, noDoorStep: true,
    layout: {
      end: { doors: [[DOOR.d[0] - JOIN, DOOR.d[1] - JOIN, -1], [L - (DOOR.d[1] - JOIN), L - (DOOR.d[0] - JOIN), 1]], windows: [], rows: [spans(HIGH_ALL), spans(LOW_PANES)] },
      middle: { doors: [], windows: [] },
    },
    couplerY: 0.85, ownCabCoupler: true, ownNumbers: true,
    // B'2' + 2'B' in service: one powered axle a bogie, under the engines' ends
    bogieCentres: 17.5, wheelR: 0.42, wheelbase: 2.1, drawBogie: (m, xc) => motorBogieOf(m, xc, 2.1), traction: "diesel", single: true, exhaustInFittings: true, wholeSkirt: true,
    reshape: plainStations,
    fittings: (m, sb, X) => carFittings(m, sb, X, car),
    // the distant model: the low floor's body between the bogies
    lodEndPatches: [{ d: [6.92, TIP - 6.92], hw: 1.3, y: [0.38, BODY.over[1]], mat: "sill" }],
    liveries: { ter: TER, alsace: ALSACE },
    weight: { end: 50, middle: 50 }, power: 514, maxspeed: 140,
  };
};
export const X73500: ShinkansenSeries = seriesOf("ter");
const STRIPED: ShinkansenSeries = seriesOf("alsace");
const built = (v?: ParamValues): ShinkansenSeries => (v?.livery === "alsace" ? STRIPED : X73500);

export const X73500_PARAMS = seriesParams(X73500);
export function sncfX73500(v?: ParamValues): MeshBuilder { return buildSeries(built(v), X73500_PARAMS, v); }
/** The distant model: a plain section and a straight face, so that its triangles go to the blue round the windscreen and the low floor. */
const farOf = (s: ShinkansenSeries): ShinkansenSeries => ({ ...s, lean: 1, tiltSection: { wa: 1, wl: 1, roof: [[1.0, 3.7]] } });
export function sncfX73500Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(farOf(built(v)), X73500_PARAMS, v); }
