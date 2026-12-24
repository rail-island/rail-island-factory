// NS's VIRM double-deck InterCity unit (Talbot / Bombardier, 1994 - 2009; the IRM lengthened to
// four and six cars) on the series kit (shinkansen.ts), with its own cab front (nlVirmNose.ts) and its
// own sides, doors, roof fittings and bogies (nlVirmCar.ts): each car's double deck between two end
// sections over the bogies (floor 1.16 m), two doors a side on every car. Matched to NS's own side
// drawings of the cars (poster "Intercity (VIRM)", 20.85 px/m) and the photographs in assets/ns-virm/
// (SOURCES.md). See docs/models/netherlands-trains.md.
//
// Each livery shows one state of the units: `yellowBlue` the original one, after 9585 (Horst-Sevenum and
// Deventer Colmschate, 2018 - 2019); `yellowGrey` ("NS VIRMm") the refurbished one of 2016 - 2020, after
// 9404 (Haarlem) and 9409 (Duivendrecht). The state changes the paint, the doors' paint and the lower
// windows, so each has its own series (`virmSeries`).

import type { ParamValues } from "./design.ts";
import type { SliceBody } from "./sliceBody.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { C, CAB_RISE, FLOOR, FOLD, JOIN, roofPoints, S, VIRM_FACE, W } from "./nlVirmNose.ts";
import { bogie, CAB_CROWN, carFittings, door, DOOR, END, LOWER, MIDDLE, MODERN_LOWER, UPPER, type VirmState, WELLS } from "./nlVirmCar.ts";

const PALETTE = {
  yellow: c("#ffc917"), blue: c("#003082"), hood: c("#474e56", 0.4), hoodLow: c("#24272b", 0.5), roofG: c("#4b4b4a", 0.65), roofE: c("#5d6063", 0.6),
  skirtG: c("#35322e", 0.8), lipG: c("#3a3e42", 0.6), black: c("#151618", 0.45), seamDark: c("#1d1f22", 0.6), frameDark: c("#25282b", 0.4), frameGrey: c("#5b5d5e", 0.5), louvreDark: c("#1c1f23", 0.25),
  lampBox: c("#a87c10", 0.4), recessDark: c("#141517", 0.9), gearGrey: c("#6d7073", 0.6), gearDark: c("#26282a", 0.7), stepGrey: c("#4a4c4e", 0.7), hoseYellow: c("#d8a51c", 0.6), signWhite: c("#f3f3f0"), endDark: c("#303336", 0.8), doorGrey: c("#8b8f92", 0.6),
  steel: c("#7b7d80", 0.5), tread: c("#5a5048", 0.6), bogieFrame: c("#393634", 0.8), bogieLight: c("#4e4a46", 0.8), rubberSpring: c("#1f2022", 0.9), damper: c("#2b2c2e", 0.5),
};

/** The distant model's sides beside the cab: no bands. */
const LOD_FRONT = { end: [{ d: [0, 4.2] as const, bands: [[0, 9, "yellow"]] as const }] };
/** The original scheme: yellow, the decks' and end sections' window bands blue, across the door leaves too; the front dark grey. */
const ORIGINAL: ShinkansenLivery = {
  title: "NS yellow, blue", number: "9585",
  palette: { ...PALETTE, doorBand: PALETTE.blue, doorCorner: PALETTE.yellow },
  bands: [[0, 9, "yellow"]], roof: "roofG", skirt: "skirtG",
  lodSides: [[0, 1.01, "yellow"], [1.01, 2.02, "blue"], [2.02, 3.12, "yellow"], [3.12, 9, "blue"]], lodSideFields: LOD_FRONT,
};
/** The refurbished VIRMm: the blue field from door to door, yellow doors in blue frames. */
const MODERN: ShinkansenLivery = {
  title: "NS VIRMm", number: "9404",
  palette: { ...PALETTE, doorBand: PALETTE.yellow, doorCorner: PALETTE.blue },
  bands: [[0, 9, "yellow"]], roof: "roofG", skirt: "skirtG",
  lodSides: [[0, 1.0, "yellow"], [1.0, 2.25, "blue"], [2.25, 3.12, "yellow"], [3.12, 9, "blue"]], lodSideFields: LOD_FRONT,
};
const LIVERIES = { yellowBlue: ORIGINAL, yellowGrey: MODERN };

/** The bogies' centres behind the body's front end: the end car's, an intermediate car's. */
const END_BOGIES: [number, number] = [3.33 - JOIN, 23.43 - JOIN], MID_BOGIES: [number, number] = [3.35, 23.15];

/**
 * The kit's body with the unit's own section: the sides folding at 2.4 m, the roof's measured curve, and
 * under the double deck, between the bogies, the low floor's side down to 0.61 m over the dark pan
 * slanting in to 0.25 m, both rising at their ends to the end sections' floor over the bogies.
 */
function section(b: SliceBody, end: boolean): SliceBody {
  const t = end ? END_BOGIES : MID_BOGIES, from = 1.74, to = 2.14;
  const low = (d: number): number => (d <= t[0] || d >= t[1] ? 0 : Math.min(1, Math.max(0, (Math.min(d - t[0], t[1] - d) - from) / (to - from))));
  const A = (d: number): number => FLOOR - 0.35 * low(d);
  const wa = (d: number): number => 1.37 + ((A(d) - 0.61) * (W - 1.37)) / (FOLD - 0.61);
  // the kit's own cuts over the bogies give way to these ends
  const cuts = t.flatMap((x) => [x - 1.96, x + 1.96]);
  const stations = [...b.stations.filter((d) => !cuts.some((x) => Math.abs(d - x) < 0.002)), t[0] + from, t[0] + to, t[1] - to, t[1] - from].sort((p, q) => p - q);
  return {
    ...b, stations, foldLower: true, A, wa,
    B: (d) => (low(d) > 0 ? FLOOR - 0.71 * low(d) : A(d)),
    wl: (d) => wa(d) - 0.17 * low(d),
    arcProfile: (d) => roofPoints(b.C(d), end ? 1 - d / CAB_RISE : 0),
  };
}

/** A door's two leaves, 1.3 m wide, sliding apart. */
const leaves = (dc: number): Array<[number, number, number]> => [[dc - DOOR.half, dc, -1], [dc, dc + DOOR.half, 1]];
const back = (w: readonly (readonly [number, number])[]): Array<[number, number]> => w.map((p): [number, number] => [p[0] - JOIN, p[1] - JOIN]);

function series(state: VirmState): ShinkansenSeries {
  const livery = state === "modern" ? MODERN : ORIGINAL, lower = back(state === "modern" ? MODERN_LOWER : END.lower);
  return {
    // VIRM-IV 108.56 m: end cars mBvk 27.28 m, intermediate cars ABv 26.5 / 27.5 m (here 27.0 m each); 3.02 m
    // wide, 4.67 m high (nl.wikipedia "VIRM"); the decks' floors 0.36 and 2.44 m, the end sections' 1.16 m
    endLength: 27.28, midLength: 27.0, W, Y: FOLD, S, C, lean: 1.36 / W, B: 0.25, A: FLOOR,
    // (`section` draws the roof; the points here give the distant model its crown)
    tiltSection: { wa: 0.866, wl: 0.8, foldLower: true, roof: [[1.07, 4.06], [0.75, 4.6]] }, reshape: section,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: VIRM_FACE,
    endCrown: CAB_CROWN, endCrownStep: 1.0,
    // the lower deck's windows are the kit's; the upper deck's bend with the sides (nlVirmCar.ts)
    windows: [LOWER, UPPER], windowW: 1.55, pitch: 1.97, windowCornerR: 0.1, windowFrameMat: "frameGrey",
    door: [DOOR.y0, DOOR.y1, DOOR.glass[0], DOOR.glass[1]], doorW: 2 * DOOR.half, drawDoor: door,
    layout: {
      end: { doors: [...leaves(END.doors[0] - JOIN), ...leaves(END.doors[1] - JOIN)], windows: lower, rows: [lower, []] },
      middle: { doors: [...leaves(MIDDLE.doors[0]), ...leaves(MIDDLE.doors[1])], windows: MIDDLE.lower, rows: [MIDDLE.lower, []] },
    },
    // 2'Bo' + 2'2' + 2'2' + Bo'2': the bogies under the end sections, 920 mm wheels
    bogieCentres: 19.8, wheelR: 0.46, wheelbase: 2.5, endBogies: END_BOGIES, midBogies: MID_BOGIES, drawBogie: bogie,
    // the single-arm pantograph over an intermediate car's front end section (NS's drawing; one per four cars)
    onePantograph: true, pantographAt: 2.0,
    roofWells: WELLS,
    numberAt: [MIDDLE.length / 2 - 1.75, 1.26, 0.13], endNumberAt: [(END.length - JOIN) / 2 - 1.2, 1.26, 0.13],
    fittings: (m, _b, X, car) => carFittings(m, X, car.end, car.length, state, livery.number),
    cars: [4, 6],
    liveries: LIVERIES,
    // 1,608 kW a four-car unit, 2,412 kW a six-car one (402 kW a car); 234 t / 349 t
    weight: { end: 62, middle: 55 }, power: 402, maxspeed: 160,
  };
}

/** The original units' series; its parameters, sizes and game properties are the refurbished ones' too. */
export const VIRM: ShinkansenSeries = series("original");
const VIRM_M: ShinkansenSeries = series("modern");
/** The series of the state a livery shows. */
export function virmSeries(v?: ParamValues): ShinkansenSeries { return v?.livery === "yellowGrey" ? VIRM_M : VIRM; }
