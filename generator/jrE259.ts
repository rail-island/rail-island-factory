// JR East's E259 series "Narita Express" (2009) on the series kit's cars (shinkansen.ts): the nose of
// jrE259Nose.ts, the paint, roof, underfloor and bogies of jrE259Car.ts, measured on the photographs
// in assets/jr-e259/SOURCES.md. Two liveries: the renewed one of 2023 (`nex`: the gangway door silver
// with "SERIES E259", silver shoulders beside the dome) and the original of 2009 (`original`: the door black with the upright N'EX and
// its aeroplane, the red lettering along the roof's edge, the grey sign behind the windows). Set Ne001
// is photographed in both. Used by jpEmus.ts. See docs/models/jp-emus.md, "JR E259".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawE259Nose, JOIN, shoulderOf, type E259Livery } from "./jrE259Nose.ts";
import { BOGIE, bogieBrackets, carFittings, CARS, DOOR_Y, drawBogie, PANE_Y, pantographGear, type E259Car } from "./jrE259Car.ts";

// Published figures (the Japanese Wikipedia article on the series): 21,430 mm end car and 20,500 mm
// intermediate car over the couplers (bodies 21.0 and 20.0 m), body 2,946 mm wide, roof
// 3,655 mm and floor 1,140 mm above the rail; single-leaf doors 935 mm wide.
const { W, Y, S, C, lean, B, A } = BODY;
/** The coupling plane ahead of the tip. */
const REACH = 0.18;

/** The kit's cab face left open: it draws the nose as its fitting. The distant model keeps a face of its own under the dome's block. */
const faceOf = (livery: E259Livery): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.0, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.72, y: [3.27, C - 0.02] },
  fittings: (m, n) => drawE259Nose(m, (d) => n.s.e * (n.s.xTip - d), livery),
  lodPaint: [{ lat: [-0.7, 0.7], y: [B, 3.27], mat: "facePanel" }],
  lodBands: [[0, S, "white"], [S, 9, "noseBlack"]],
  lod: { profile: [[B, -0.15], [2.5, -0.13], [S, 0.0], [C, 0.3]], corner: [[B, 0.8], [S, 0.75], [C, 0.6]], cornerDepth: [[B, 1.4], [S, 2.3], [C, 2.4]], rows: [B, 2.5, S, C] },
});

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** Both liveries' common paints; the carmine as the photographs show it, a red leaning to crimson. */
const COMMON: Record<string, MaterialSpec> = {
  white: c("#f4f5f3", 0.35), red: c("#d93354", 0.35), nexRed: c("#d92b45", 0.4), black: c("#0b0c0e", 0.3), noseBlack: c("#14171c", 0.22), bandBlack: c("#1b1f25", 0.22), seam: c("#2b2e33", 0.6), seamPale: c("#c3c6c8", 0.5),
  glass: pane("#2a3138"), cabGlass: pane("#252c33"), screenGlass: pane("#33495a"), lampGlass: pane("#39424a"),
  lampRim: c("#17191d", 0.35), lampRing: c("#6f787f", 0.3), lampHead: { color: "#f7f6ee", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#c9382f", roughness: 0.3, lamp: { role: "tail" } },
  wiper: c("#0c0d0f", 0.6), rail: c("#8d9195", 0.35), rubber: c("#74787c", 0.7), stepGrey: c("#7d8184", 0.6), guard: c("#23262a", 0.7), display: c("#30363c", 0.3), displayLit: c("#cfe3d6", 0.4),
  sideInk: c("#2b2e35", 0.4), signGrey: c("#5b626b", 0.4), noticeRed: c("#c9423c"), noticeGrey: c("#70767c"), noticeGreen: c("#2f8a57"),
  skirtG: c("#33373c", 0.55), pocket: c("#0e0f11", 0.8), cooler: c("#38484c", 0.75), couplerSteel: c("#55504c", 0.55), couplerDark: c("#2c2f33", 0.7), couplerRust: c("#7a6243", 0.7), electricBox: c("#45494e", 0.6),
  aerialWhite: c("#e6e7e6", 0.45), aerialGrey: c("#8d9296", 0.55), insulatorGrey: c("#c9cccd", 0.4), pantograph: c("#a9adb0", 0.45),
  under: c("#2b2e32", 0.85), caseDark: c("#3b3f45", 0.75), caseDarkLid: c("#474c52", 0.7), caseGrey: c("#6a7076", 0.65), caseGreyLid: c("#7a8086", 0.6), casePale: c("#a7a99f", 0.7), slot: c("#15171a", 0.7), cockYellow: c("#e39a24", 0.5),
  bogieFrame: c("#4a4e53", 0.7), bogieLight: c("#74797e", 0.6), damper: c("#a4aaaf", 0.45), rubberSpring: c("#1a1b1d", 0.9), tread: c("#4a4745", 0.6), wheelPlate: c("#4b4d50", 0.65),
};

/** White bodies and the red roof of both; the numbers and lettering are the cars' own (jrE259Car.ts), not the kit's. */
const livery = (title: string, own: Record<string, MaterialSpec>): ShinkansenLivery => ({
  title, number: "", palette: { ...COMMON, ...own }, bands: [[0, 9, "white"]], roof: "red", skirt: "white",
  // the distant model's black band runs on up to the shoulder
  lodSideFields: { end: [{ d: [CARS.kuro.band[0], CARS.kuro.band[1]], bands: [[0, 2.67, "white"], [2.67, S, "black"]] }], middle: [{ d: [CARS.moha259.band[0], CARS.moha259.band[1]], bands: [[0, 2.67, "white"], [2.67, S, "black"]] }] },
});

type Span = [number, number];
type Door = [number, number, -1 | 1];
/** A car's doors and panes on its body; each leaf slides toward the car's middle. */
function layoutOf(car: E259Car, from: number): { doors: Door[]; windows: Span[] } {
  const k = CARS[car];
  return {
    doors: k.doors.map((d): Door => [d[0] - from, d[1] - from, d[0] < 10 ? 1 : -1]),
    windows: [...k.panes, ...(k.lone ? [k.lone] : [])].map((w): Span => [w[0] - from, w[1] - from]),
  };
}
const KURO = layoutOf("kuro", JOIN), KUHA = layoutOf("kuha", JOIN), M259 = layoutOf("moha259", 0), M258 = layoutOf("moha258", 0);

/** The sets run Kuro E259, Moha E258, Moha E259 (pantograph), Moha E258-500, Moha E259-500 (pantograph), Kuha E258: every other intermediate car is an E259. */
const isE259 = (n: number, k: number): boolean => n === 3 || k % 2 === 0;

const seriesIn = (paint: E259Livery): ShinkansenSeries => {
  type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
  const middle = (car: E259Car, number: string): Fittings => (m, _b, X, at) => { carFittings(m, X, paint, car, number, at.length, at.trucks); bogieBrackets(m, X, at.trucks); };
  const own: Fittings = (m, _b, X, at) => {
    const car: E259Car = at.end ? (at.rearEndCar ? "kuha" : "kuro") : "moha259";
    carFittings(m, X, paint, car, CARS[car].number, at.length, at.trucks);
    bogieBrackets(m, X, at.trucks);
  };
  return {
    endLength: 21.43, midLength: 20.5, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(paint),
    windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.4, pitch: 1.75, windowFrameMat: "bandBlack",
    door: DOOR_Y, doorW: 0.92, doorGlassW: 0.46,
    layout: { end: KURO, middle: M259 }, rearEnd: { layout: KUHA },
    middleCarAt: (n, k) => (isE259(n, k)
      ? { fittings: middle("moha259", k > 2 ? "E259-501" : "E259-1") }
      : { layout: { end: KURO, middle: M258 }, fittings: middle("moha258", k > 2 ? "E258-501" : "E258-1") }),
    // the bogies 13.8 m apart
    endBogies: [4.0 - JOIN, 17.8 - JOIN], midBogies: [3.1, 16.9],
    bogieCentres: 13.8, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
    // the PS33D single arm over the rear bogie of the Moha E259
    pantographAt: 17.0, pantographCars: (n) => Array.from({ length: n - 2 }, (_, i) => i + 1).filter((k) => isE259(n, k)), pantographFittings: pantographGear,
    fittings: own,
    liveries: {
      // 2023: the door silver with "SERIES E259" in navy, the shoulders beside the dome silver too
      nex: livery("Narita Express", { facePanel: c("#a3a9ac", 0.3), shoulderSilver: c("#a9b0b5", 0.28), seriesInk: c("#1f3445", 0.4) }),
      // 2009: the door black with the white N'EX, its red diamond and the grey aeroplane
      original: livery("NEX 2009", { facePanel: c("#1d2127", 0.25), nexInk: c("#eeefed", 0.35), nexPlane: c("#4d545d", 0.4), jrInk: c("#8f969c", 0.4) }),
    },
// the distant dome, and the shoulders' paint over the red roof's edge back to the window band
    lodRoof: { d: [0.28, 3.9], hw: 1.02, y: [3.3, 4.0], mat: "noseBlack" },
    lodEndPatches: [{ d: [0.25, 6.7], hw: W * lean + 0.004, y: [S, 3.5], mat: shoulderOf(paint) }],
    weight: { end: 44, middle: 41 }, power: 560, maxspeed: 130,
  };
};

export const E259: ShinkansenSeries = seriesIn("nex");
const E259_ORIGINAL: ShinkansenSeries = seriesIn("original");
const painted = (v?: ParamValues): ShinkansenSeries => (v?.livery === "original" ? E259_ORIGINAL : E259);
const P = seriesParams(E259);

export function jrE259(v?: ParamValues): MeshBuilder { return buildSeries(painted(v), P, v); }
export function jrE259Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(painted(v), P, v); }
