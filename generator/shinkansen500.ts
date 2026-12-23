// The 500 series Shinkansen (JR West, 1996) on the series kit's cars (shinkansen.ts): the nose of
// shinkansen500Nose.ts, the moulding, skirts, doors and pantograph fairings of shinkansen500Car.ts,
// the paint and the layout here. Matched to the photographs in assets/shinkansen-500/ (SOURCES.md).
// See docs/models/shinkansen.md, "The 500 series".
//
// Heights over the rail; d behind the body's front end (9.65 m behind the tip on an end car, the
// coupling gap behind the joint on an intermediate one).

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, CROWN_RISE, drawNose, JOIN, NOSE_BOGIE } from "./shinkansen500Nose.ts";
import { BANDS, type CarPlan, carFittings, DOOR, drawBogie, drawDoor, FIRST_DOOR, PANTOGRAPH, pantographCowl } from "./shinkansen500Car.ts";

const { W, Y, S, C, lean, A } = BODY;
/** The body's underside, over the bogies; the skirts hang from it. */
const FLOOR = 0.905;

/** The V sets' top paint: also how the fittings tell the sets apart. */
const V_TOP = "#55739f";
const isKodama = (m: MeshBuilder): boolean => m.materials()["tongue"]?.color === V_TOP;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * joint, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.5, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[FLOOR, JOIN], [C, JOIN]], corner: [[FLOOR, 0.5], [C, 0.5]], rows: [FLOOR, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.75, y: [2.2, 2.85] },
  fittings: (m, n) => drawNose(m, (d) => n.s.e * (n.s.xTip - d), isKodama(m) ? "V2" : "W1"),
  lodBands: [[0, 1.15, "silver"], [1.15, 9, "tongue"]],
  lod: {
    profile: [[0.25, 1.3], [0.63, 0], [0.93, 0.32], [1.45, 1.55], [1.84, 2.76], [2.92, 5.76], [3.2, 7.6], [C, JOIN]],
    corner: [[0.25, 1.4], [C, 1.55]], cornerDepth: [[0.25, 4.5], [1.45, 6.5], [1.84, 5.5], [2.92, 3], [3.2, 1.5], [C, 0.02]],
    rows: [0.25, 0.63, 0.93, 1.45, 1.84, 2.92, 3.2, C],
  },
};

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });
const palette = (top: string, stripe: string, band: string, cowl: string): Record<string, MaterialSpec> => ({
  silver: c("#c6cbcf", 0.3), dark: c("#43474b", 0.35), blue: c(band, 0.35), stripe: c(stripe, 0.4), tongue: c(top, 0.3), roofG: c("#c6cbcf", 0.3), skirtG: c("#b4b9bd", 0.42),
  canopy: c("#454a56", 0.25), canopySeam: c("#2c3038", 0.4), cabGlass: pane("#1b2227"), paneFrame: c("#8f949c", 0.35), glass: pane("#36444a", 0.1),
  lampLens: c("#d9d6c6", 0.12), lampRim: c("#2a2e36", 0.3), lampHead: { color: "#fbf6e2", roughness: 0.12, lamp: { role: "head" } },
  seam: c("#83898f", 0.6), slot: c("#25282b", 0.7), portRim: c("#8a9096", 0.35), groove: c("#7e848a", 0.5), under: c("#2a2c2f", 0.85),
  cowl: c(cowl, 0.4), cowlIn: c("#4a4d55", 0.7), cable: c("#33363b", 0.7), wiper: c("#1b1d20", 0.5), rail: c("#33373b", 0.4),
  setNumber: c("#dfe6ea", 0.5), lettering: c("#2a2c30"), jrBlue: c("#2f63b5", 0.4), nameGrey: c("#6f7a92", 0.5), sign: c("#4a5057", 0.4), signText: c("#f2f3f4", 0.5), display: c("#23262a", 0.2),
});
const SIDES = BANDS.map((q): [number, number, string] => [q[0], q[1], q[2]]);
// plain silver round the first door, on either side of its opening
const SWEEPS: ShinkansenLivery["endSweeps"] = [
  { mat: "silver", front: [[1.6, -9], [2.795, -9]], back: [[1.6, JOIN + FIRST_DOOR[0] - 0.005], [2.795, JOIN + FIRST_DOOR[0] - 0.005]] },
  { mat: "silver", front: [[1.6, JOIN + FIRST_DOOR[1] + 0.005], [2.795, JOIN + FIRST_DOOR[1] + 0.005]], back: [[1.6, 11.23], [2.795, 11.27]] },
];
/** The blue-grey roof's half width. */
const STRIPE = 1.28;

/** Windows 1.003 m apart, `n` of them from the centre of the first. */
const row = (first: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [first + i * 1.003 - 0.357, first + i * 1.003 + 0.357]);
const END = 27 - 0.25 - JOIN, MID = 25 - 0.5;
/** A square door 0.8 m from a body end. */
const REAR: Pt = [END - 0.8 - DOOR.w / 2, END - 0.8 + DOOR.w / 2];
const MID_DOORS: readonly Pt[] = [[0.8 - DOOR.w / 2, 0.8 + DOOR.w / 2], [MID - 0.8 - DOOR.w / 2, MID - 0.8 + DOOR.w / 2]];
const LAYOUT_END: SeriesLayout = { doors: [[FIRST_DOOR[0], FIRST_DOOR[1], 1], [REAR[0], REAR[1], 1]], windows: row(2.28, 13) };
const LAYOUT: { end: SeriesLayout; middle: SeriesLayout } = {
  end: LAYOUT_END,
  // the 525: 18 windows, the last 3.9 m from the end the pantograph stands at
  middle: { doors: [[MID_DOORS[0]![0], MID_DOORS[0]![1], -1], [MID_DOORS[1]![0], MID_DOORS[1]![1], 1]], windows: row(MID - 3.9 - 17 * 1.003, 18) },
};

// Running numbers, all from photographs: 521-1 (W1, Kyoto) and 522-1 (Hitachi), 525-3 (W2); 521-7002
// (V2), 522-7005 (V5, Himeji), 526-7004 and 525-7004 (V4). Each car letters its own.
type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
const endPlan = (front: string, rear: string, last: number): CarPlan => ({ doors: [FIRST_DOOR, REAR], numbers: { front, rear }, cars: { front: 1, rear: last }, first: true, numberD: 2.5 });
const midPlan = (no: string, place: number): CarPlan => ({ doors: MID_DOORS, numbers: { front: no, rear: no }, cars: { front: place, rear: place }, first: false, numberD: 6.2 });
const ENDS = { w: carFittings(endPlan("521-1", "522-1", 16)), v: carFittings(endPlan("521-7002", "522-7005", 8)) };
const middles = (w: CarPlan, v: CarPlan): Fittings => { const a = carFittings(w), b = carFittings(v); return (m, body, X, car) => car.end ? (isKodama(m) ? ENDS.v : ENDS.w)(m, body, X, car) : (isKodama(m) ? b : a)(m, body, X, car); };
const FITTINGS = middles(midPlan("525-3", 5), midPlan("526-7004", 2));
const OTHERS = middles(midPlan("525-3", 5), midPlan("525-7004", 5));

export const S500: ShinkansenSeries = {
  endLength: 27, midLength: 25, W, Y, S, C, lean, B: FLOOR, A, arc: BODY.arc, tiltSection: { wa: BODY.wa / W, wl: 0.9, roofPower: BODY.power }, wholeSkirt: true,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE, endCrown: CROWN_RISE, endCrownStep: 0.6,
  windows: [[2.16, 2.68]], windowW: 0.714, pitch: 1.003, windowCornerR: 0.09, windowFrameMat: "paneFrame",
  // plug doors with a tall window; the first one's head slants down toward the nose
  door: [DOOR.y[0], DOOR.y[1], 2.3, 2.92], doorW: DOOR.w, doorGlassW: 0.4, drawDoor,
  endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE - JOIN + 17.5], bogieCentres: 17.5, wheelR: 0.43, wheelbase: 2.5, drawBogie,
  layout: LAYOUT, rearEnd: { layout: LAYOUT_END },
  fittings: FITTINGS, middleCarAt: (n, k) => (k === 1 || k === n - 2 ? undefined : { fittings: OTHERS }),
  pantographAt: PANTOGRAPH, pantographFittings: pantographCowl,
  liveries: {
    // the W sets: a lavender-grey top and roof, the T-shaped wing pantographs
    original: { title: "Nozomi", palette: palette("#7f8cb4", "#7f88ac", "#3450a0", "#8b92ad"), bands: SIDES, roof: "roofG", skirt: "skirtG", number: "", endSweeps: SWEEPS, roofStripe: { z: STRIPE, mat: "stripe" }, pantograph: "wing" },
    // the V sets: a deeper blue top over a grey roof, single-arm pantographs in the same fairings
    kodama: { title: "Kodama", palette: palette(V_TOP, "#6a7b9d", "#3a5fa6", "#8d939d"), bands: SIDES, roof: "roofG", skirt: "skirtG", number: "", endSweeps: SWEEPS, roofStripe: { z: STRIPE, mat: "stripe" }, pantograph: "single" },
  },
  weight: { end: 41, middle: 40 }, power: 1140, maxspeed: 300,
};
