// The SBB's tilting train RABDe 500 "ICN" (Bombardier, Alstom and Schindler, 2000 on): seven cars, both
// end cars with a cab, on the series kit's cars (shinkansen.ts): the nose of sbbIcnNose.ts, the sides,
// roofs, skirts and bogies of sbbIcnCar.ts, measured on the photographs in assets/sbb-icn/SOURCES.md.
// Set 500 001 "Jean Piaget" in the present red livery.
// Used by chUnits.ts. See docs/models/switzerland-trains.md, "ICN".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { LeafShape } from "./usTransit.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawIcnNose, JOIN, NOSE_BOGIE } from "./sbbIcnNose.ts";
import { BAND, BOGIE, carFittings, DOOR_Y, END_LENGTH, FRONT_DOOR, type IcnCar, icnBogie, LEAF, LEAF_GLASS, lonePlinth, MIDDLE_LENGTH, PANTOGRAPH, rearDoor, WINDOWS } from "./sbbIcnCar.ts";

/** The kit's cab face left open: it draws the nose as its fitting. The distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 7.08, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [3.8, JOIN]], corner: [[BODY.B, 0.5], [3.8, 0.5]], rows: [BODY.B, 3.8],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.68, y: [2.2, 3.0] },
  fittings: (m, n) => drawIcnNose(m, (d) => n.s.e * (n.s.xTip - d), "Jean Piaget"),
  lodBands: [[0, 1, "chin"], [1, 1.35, "white"], [1.35, 3.2, "red"], [3.2, 9, "roofCap"]],
  lod: {
    profile: [[BODY.B, 0.45], [1, 0.1], [1.35, 0.2], [2.2, 0.93], [3.0, 1.98], [3.8, 5.0]],
    corner: [[BODY.B, 0.8], [3.0, 0.9], [3.8, 0.9]], cornerDepth: [[BODY.B, 1.4], [2.2, 1.9], [3.0, 1.6], [3.8, 0.4]],
    rows: [BODY.B, 1, 1.35, 2.2, 3.0, 3.8],
  },
};

const pane = (color: string, roughness = 0.1): MaterialSpec => ({ color, metallic: 0.3, roughness, glass: true });
const PAINT: Record<string, MaterialSpec> = {
  white: c("#ecebe7", 0.35), red: c("#d3202a", 0.32), skirt: c("#383f47", 0.5), yellow: c("#efc01c"), signBlue: c("#1f3d8f", 0.45), signWhite: c("#f4f4f0"), lettering: c("#26282c", 0.6),
  glass: pane("#2a333c"), cabGlass: pane("#1d242c"), cabPaneGlass: pane("#4b5d6c"), screenGlass: pane("#26313c", 0.08), blindGlass: pane("#55616b", 0.12), roofLampGlass: pane("#8798a4", 0.1),
  mask: c("#14171c", 0.22), maskSeam: c("#050608", 0.5), screw: c("#8d949a", 0.4), roofCap: c("#41474e", 0.45), frameBlack: c("#171a1e", 0.3), frameDark: c("#2b2f35", 0.4), display: c("#15181b", 0.25), displayRed: c("#e0382c", 0.4),
  lampPod: c("#121519", 0.2), lampRim: c("#7c858c", 0.3), lampHead: { color: "#f6f3e6", roughness: 0.15, lamp: { role: "head" } }, lampRed: { color: "#5c3a3a", roughness: 0.2, lamp: { role: "tail" } },
  seam: c("#a2a29e", 0.6), seamPale: c("#b9b9b4", 0.6), seamDark: c("#4a4d50", 0.7), jointDark: c("#2a2c2f", 0.7), redSeam: c("#7f1a1c", 0.5), chin: c("#2f363e", 0.38), chinDark: c("#15181c", 0.6), lip: c("#434c54", 0.35),
  slotDark: c("#1a1c1f", 0.8), insulatorRed: c("#8b3029", 0.5), cable: c("#17191b", 0.75), endDark: c("#24272b", 0.8), rubber: c("#1b1d1f", 0.85), wiper: c("#0c0d0f", 0.6), rail: c("#a9aeb1", 0.4), bellows: c("#4b4d50", 0.8),
  under: c("#26282b", 0.85), caseDark: c("#2d3136", 0.75), caseGrey: c("#5a6066", 0.7),
  bogieFrame: c("#383634", 0.8), bogieLight: c("#4a4642", 0.75), damper: c("#6d675f", 0.6), spring: c("#1d1e20", 0.85), tread: c("#4c4946", 0.55), wheelPlate: c("#403d3a", 0.7),
};

const box = (u0: number, u1: number, y0: number, y1: number): Pt[] => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
/** The destination display under a door's window, cut round its red lines of text. */
const DISPLAY: LeafShape[] = ([
  ["display", box(0.21, 0.69, 1.42, 1.5)], ["display", box(0.21, 0.24, 1.5, 1.54)], ["displayRed", box(0.24, 0.46, 1.5, 1.54)], ["display", box(0.46, 0.69, 1.5, 1.54)],
  ["display", box(0.21, 0.69, 1.54, 1.6)], ["display", box(0.21, 0.24, 1.6, 1.64)], ["displayRed", box(0.24, 0.62, 1.6, 1.64)], ["display", box(0.62, 0.69, 1.6, 1.64)], ["display", box(0.21, 0.69, 1.64, 1.71)],
] as Array<[string, Pt[]]>).map(([mat, pts]): LeafShape => ({ mat, inner: true, pts }));
/** The white bicycle over the window of an end car's first door. */
const BICYCLE: LeafShape[] = (() => {
  const out: Pt[][] = [], bar = (a: Pt, b: Pt, w = 0.03): void => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
    out.push([[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]);
  };
  for (const u of [0.2, 0.7]) for (let i = 0; i < 10; i++) {
    const at = (k: number, r: number): Pt => [u + r * Math.cos((k / 10) * 2 * Math.PI), 2.18 + r * Math.sin((k / 10) * 2 * Math.PI)];
    out.push([at(i, 0.165), at(i + 1, 0.165), at(i + 1, 0.137), at(i, 0.137)]);
  }
  bar([0.2, 2.18], [0.33, 2.4]); bar([0.35, 2.4], [0.6, 2.4]); bar([0.34, 2.38], [0.45, 2.19]); bar([0.47, 2.2], [0.605, 2.38]); bar([0.7, 2.2], [0.6, 2.42]); bar([0.59, 2.44], [0.56, 2.52]); bar([0.5, 2.54], [0.62, 2.54]); bar([0.27, 2.46], [0.37, 2.46]);
  return out.map((pts): LeafShape => ({ mat: "signWhite", inner: true, pts, door: 0, proud: 0.015 }));
})();

type Bands = NonNullable<ShinkansenLivery["doors"]>;
const doorBands = (first: boolean): Bands => [[0, BODY.A, "skirt"], [BODY.A, BAND[0], "white"], [BAND[0], first ? 2.43 : BAND[1], "red"], ...(first ? [[2.43, BAND[1], "yellow"] as const] : []), [BAND[1], 9, "white"]];
const LIVERY: ShinkansenLivery = {
  title: "SBB", number: "500 001", palette: PAINT,
  bands: [[0, BODY.A, "skirt"], [BODY.A, 9, "white"]], doors: doorBands(false), leafShapes: DISPLAY, endCarLeafShapes: [...DISPLAY, ...BICYCLE],
  roof: "white", skirt: "skirt",
};
const FIRST_LIVERIES: ShinkansenSeries["liveries"] = { sbb: { ...LIVERY, doors: doorBands(true) } };

/** A car's doors and windows on its body, turned end for end if it stands so. */
function layoutOf(car: IcnCar, turned = false): SeriesLayout {
  const end = car === "end", from = end ? JOIN : 0, length = end ? END_LENGTH : MIDDLE_LENGTH, rear = rearDoor(length);
  const spans: Pt[] = car === "service" || car === "restaurant" ? [rear] : [end ? FRONT_DOOR : [length - rear[1], length - rear[1] + LEAF], rear];
  const place = (p: Pt): Pt => (turned ? [length - p[1], length - p[0]] : [p[0] - from, p[1] - from]);
  const order = (list: Pt[]): Pt[] => (turned ? list.map((_, i): Pt => list[list.length - 1 - i]!) : list);
  // every leaf slides toward the car's middle
  return { doors: order(spans.map(place)).map((p): readonly [number, number, number] => [p[0], p[1], p[0] < length / 2 - from ? 1 : -1]), windows: order(WINDOWS[car].map(place)) };
}

type Own = Partial<ShinkansenSeries>;
const own = (car: IcnCar, turned = false): Own => ({
  layout: { end: layoutOf("end"), middle: layoutOf(car, turned) },
  fittings: (m, _b, X, at) => carFittings(m, X, at.end ? "end" : car, at.length, at.trucks, turned),
  pantographAt: turned ? MIDDLE_LENGTH - PANTOGRAPH : PANTOGRAPH, pantographKneeForward: turned,
  ...(car === "first" || car === "service" ? { liveries: FIRST_LIVERIES } : {}),
});
/**
 * The cars between the ends, by the seven-car set at Lausanne and Olten: second class, the first-class
 * car with the front pantograph, first class, the restaurant with the rear pantograph turned the other
 * way, second class. A shorter train leaves out the cars that carry no pantograph.
 */
export function icnCarAt(n: number, k: number): { car: IcnCar; turned: boolean } {
  // the kit's rule: the pantographs on the third car from either end, on the only one there is in between
  const a = n === 3 ? 1 : Math.min(2, n - 3), b = n === 3 ? 1 : Math.max(2, n - 3);
  if (k === a) return { car: "service", turned: false };
  if (k === b) return { car: "restaurant", turned: true };
  return { car: k > a && k < b ? "first" : "second", turned: false };
}

export const ICN: ShinkansenSeries = {
  // RABDe 500: 188.8 m over seven cars, 2.83 m wide, 3.95 m high over the roof's fittings (de.wikipedia); the roof itself lies at 3.84 m
  endLength: 27.0, midLength: 26.9, W: BODY.W, Y: BODY.Y, S: BODY.S, C: 3.8, lean: BODY.lean, B: BODY.B, A: BODY.A, arc: 2, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: 1 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: [[BAND[0] + 0.012, BAND[1] - 0.012]], windowW: 1.38, pitch: 1.93, windowFrameMat: "caseDark", windowCornerR: 0.12,
  door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS[0], LEAF_GLASS[1]], doorW: LEAF, doorGlassW: LEAF_GLASS[2], doorGlassR: 0.14,
  layout: { end: layoutOf("end"), middle: layoutOf("second") },
  middleCarAt: (n, k) => { const at = icnCarAt(n, k); return own(at.car, at.turned); },
  numberAt: [-7.35, 1.46, 0.075],
  // the wheels 2.46 and 5.16 m behind the nose, the outer axle 2.25 m from a square end
  endBogies: [NOSE_BOGIE - JOIN, 23.15 - JOIN], midBogies: [3.6, MIDDLE_LENGTH - 3.6], bogieCentres: 19.2, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie: icnBogie, bolster: BODY.A,
  pantographAt: PANTOGRAPH,
  // the grey bellows filling the joint between the skirts and the gutter
  jointShroudProfile: [[-1.2, 0.56], [1.2, 0.56], [1.2, 3.05], [1.08, 3.13], [-1.08, 3.13], [-1.2, 3.05]],
  cars: [7],
  // a middle car standing alone is the plain second-class car under the kit's pantograph
  fittings: (m, _b, X, at) => { carFittings(m, X, at.end ? "end" : "second", at.length, at.trucks); if (!at.end) lonePlinth(m, X); },
  liveries: { sbb: LIVERY },
  // the distant model's dark roof between the white slopes
  lodRoof: { d: [5.1, 26.6], hw: 0.92, y: [3.6, 3.84], mat: "roofCap" },
  lodMiddleRoofBlocks: [{ d: [0.1, 26.3], hw: 0.92, y: [3.6, 3.84], mat: "roofCap" }],
  weight: { end: 50, middle: 50 }, power: 740, maxspeed: 200,
};
const P = seriesParams(ICN);

export function sbbIcn(v?: ParamValues): MeshBuilder { return buildSeries(ICN, P, v); }
export function sbbIcnLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(ICN, P, v); }
