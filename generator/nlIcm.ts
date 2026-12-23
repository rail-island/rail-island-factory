// The NS ICM "Koploper" (Intercitymaterieel, Talbot 1977 - 1994), drawn on the series kit
// (shinkansen.ts) with a head of its own (nlIcmFace.ts: the gangway panel, the tapering yellow front,
// the scooped skirt and the grey hood with the raised cab) and its own side fittings, roof, underfloor
// and bogies (nlIcmCar.ts). Three-car (ICM-III) and four-car (ICM-IV) units, two double doors a side on
// every car, the two pantographs on the second car, one of them up. `yellowBlue` is the rebuilt ICMm
// (4011, four cars 4237: the closed panel, two lamps a housing, the blue band's half round, displays);
// `yellowGrey` the unit as built (4064, four cars as 4201: the two gangway leaves, one lamp glass, the
// band's square end, the roller blind). Matched to the photographs in assets/ns-icm/ (SOURCES.md) and
// the published figures (nl.wikipedia "Intercitymaterieel": 80.6 m over a three-car unit, 107.1 m over
// a four-car one, 2.844 m wide, 4.65 m high over the cab, floor 1.23 m). See
// docs/models/netherlands-trains.md.
//
// Heights over the rail; on the head d behind its tip, on the body d behind the body's front end.

import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { BAND, CROWN, FOOT, HALF_W, icmFace, JOIN, LEAN, SHOULDER } from "./nlIcmFace.ts";
import { END_DOORS, endWindows, icmBogie, MIDDLE_DOORS, MIDDLE_WINDOWS, pantographFittings, PITCH, roof, sideFittings, underfloor, WHEEL_R, WHEELBASE, WINDOW_W, WINDOW_Y } from "./nlIcmCar.ts";

type Kind = "yellowBlue" | "yellowGrey";
/** The running numbers: 4011 and 4237 rebuilt, 4064 as built (photographed); the four-car unit as built keeps the class's first number. */
const NUMBERS: Record<Kind, readonly [string, string]> = { yellowBlue: ["4011", "4237"], yellowGrey: ["4064", "4201"] };

/** The grey frames round the door leaves' windows, one a leaf. */
const LEAF_FRAMES = [0.67, 0.67, 0.5, 0.5].flatMap((w, door) => [true, false].map((inner) => {
  const pts: Array<[number, number]> = [];
  for (const [su, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]] as const)
    for (let j = 0; j <= 2; j++) { const a = ((a0 + 45 * j) * Math.PI) / 180, r = 0.125; pts.push([w / 2 + su * (0.19 - r) + r * Math.cos(a), 2.685 + sy * (0.455 - r) + r * Math.sin(a)]); }
  return { mat: "frameGrey", inner, pts, door };
}));

/** NS's yellow with the blue window band under a grey roof. */
function icmLivery(kind: Kind, four: boolean): ShinkansenLivery {
  const original = kind === "yellowGrey";
  return {
    title: original ? "NS yellow, grey" : "NS yellow, blue", number: NUMBERS[kind][four ? 1 : 0],
    palette: {
      yellow: c("#ffb406", 0.35), steel: c("#77716a", 0.6), wheel: c("#5f5348", 0.7), blue: c(original ? "#2f48a0" : "#1f3f8f", 0.35), roofG: c(original ? "#5f6265" : "#6f7376", 0.6), roofDark: c("#494c4e", 0.75),
      chinG: c("#43474b", 0.6), skirtG: c("#505457", 0.55), recess: c("#121314", 0.9), seam: c("#26282a", 0.7), rubber: c("#1d1e20", 0.6),
      frameGrey: c("#4b4a47", 0.5), panelGrey: c("#77706a", 0.6), grilleFrame: c("#6d7072", 0.55), ventBack: c("#1a1b1c", 0.8), slat: c("#5f6264", 0.6),
      chrome: c("#b4b8bb", 0.25), lampUnit: { color: "#3a3f42", metallic: 0.3, roughness: 0.12, glass: true }, cabRim: c("#232527", 0.5), cabFrame: c("#5f6366", 0.5),
      display: { color: "#2a1210", metallic: 0.2, roughness: 0.15, glass: true }, displayLit: c("#ff7a2a", 0.4), signWhite: c("#f4f4f0", 0.4), wiper: c("#1a1b1c", 0.6),
      couplerGrey: c("#5c6164", 0.55), couplerPlate: c("#8a8780", 0.55), flash: c("#ffd21a", 0.5),
      bogie: c("#4d423a", 0.85), bogieLight: c("#685a4e", 0.85), equipBrown: c("#5b4e44", 0.85), equipDark: c("#383430", 0.85), tank: c("#6e6053", 0.7), spring: c("#453c35", 0.8),
      damper: c("#a5a6a4", 0.35), cable: c("#2b2724", 0.8), treadEdge: c("#d9a21a", 0.6), insulator: c("#7a4a3c", 0.5),
    },
    bands: [[0, BAND[0], "yellow"], [BAND[0], BAND[1], "blue"], [BAND[1], SHOULDER, "yellow"], [SHOULDER, 9, "roofG"]],
    leafShapes: LEAF_FRAMES,
    roof: "roofG", skirt: "chinG",
    // the yellow ahead of the band's end in the distant model
    lodSideFields: { end: [{ d: [0, original ? 1.97 : 1.2], bands: [[0, SHOULDER, "yellow"]] }] },
    // as built the band ends square, its corners rounded, just ahead of the crew's door; the ICMm's half round is the head's own
    ...(original ? { endSweeps: [{ mat: "yellow", front: [[BAND[0], 0], [BAND[1], 0]] as Array<[number, number]>, back: [[BAND[0], 2.06], [BAND[0] + 0.03, 1.99], [BAND[0] + 0.1, 1.965], [BAND[1] - 0.1, 1.965], [BAND[1] - 0.03, 1.99], [BAND[1], 2.06]] as Array<[number, number]> }] } : {}),
  };
}

/** A door's two leaves, d behind the body's own front. */
const leaves = (doors: ReadonlyArray<readonly [number, number]>, from: number): Array<readonly [number, number, number]> =>
  doors.flatMap(([d, w]): Array<readonly [number, number, number]> => [[d - from - w / 2, d - from, -1], [d - from, d - from + w / 2, 1]]);

function icm(kind: Kind, four: boolean): ShinkansenSeries {
  const o = { original: kind === "yellowGrey", four };
  return {
    // 80.6 m over a three-car unit and 107.1 m over a four-car one: end cars 27.05 m, intermediate 26.5 m; 2.844 m wide
    endLength: 27.05, midLength: 26.5, W: HALF_W, Y: 1.6, S: SHOULDER, C: CROWN, lean: LEAN, B: 0.965, A: FOOT, tiltSection: { wa: 1, wl: 0.985 },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: icmFace({ original: o.original, number: NUMBERS[kind][four ? 1 : 0] }, four),
    windows: [WINDOW_Y], windowW: WINDOW_W, pitch: PITCH, windowCornerR: 0.12, windowFrameMat: "frameGrey",
    door: [FOOT + 0.04, 3.4, 2.27, 3.1], doorW: 0.67, doorGlassW: 0.3, doorGlassR: 0.09,
    layout: {
      end: { doors: leaves(END_DOORS, JOIN), windows: endWindows(four).map(([a, e]): [number, number] => [a - JOIN, e - JOIN]) },
      middle: { doors: leaves(MIDDLE_DOORS, 0), windows: MIDDLE_WINDOWS.map(([a, e]): [number, number] => [a, e]) },
    },
    // bogies 19 m apart, the end car's leading one 3.97 m behind the panel
    bogieCentres: 19.0, wheelR: WHEEL_R, wheelbase: WHEELBASE, endBogies: [3.97 - JOIN, 22.97 - JOIN], drawBogie: icmBogie,
    // the second car's two single-arm pantographs: the forward one up, the other folded behind it
    onePantograph: true, pantographAt: 22.0, pantographFittings,
    roofRibs: { pitch: 0.14, zMax: 0.75, mat: "roofDark" },
    // the class's side number is on the head's apron alone; a small one by the inner end
    numberAt: [8.3, 1.13, 0.06],
    // the cab's glass, the hood behind it in two steps
    lodRoof: false,
    lodEndPatches: [
      { d: [1.35, 3.2], hw: 0.82, y: [4.0, 4.63], mat: LOD_GLASS }, { d: [3.2, 7.4], hw: 0.95, y: [3.95, 4.5], mat: "roofG" },
    ],
    fittings: (m, b, X, car) => {
      for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, b, X, car.end, s, o));
      m.scope("roof", () => roof(m, b, X, car.end));
      m.scope("underfloor", () => underfloor(m, b, X, car.end));
    },
    cars: [3, 4],
    liveries: { yellowBlue: icmLivery("yellowBlue", four), yellowGrey: icmLivery("yellowGrey", four) },
    // 144 t over three cars and 192 t over four (nl.wikipedia)
    weight: { end: 50, middle: 44 }, power: 320, maxspeed: 160,
  };
}

export const ICM: ShinkansenSeries = icm("yellowBlue", false);
const ICM_FOUR = icm("yellowBlue", true), ICM_BUILT = icm("yellowGrey", false), ICM_BUILT_FOUR = icm("yellowGrey", true);
/** The unit of a set of values: its state by the livery, its layout by the train's length (four cars by default). */
export function icmSeries(v?: { unit?: string; cars?: string; livery?: string }): ShinkansenSeries {
  const four = v?.unit === "train" && (v.cars ?? "4") === "4";
  if (v?.livery === "yellowGrey") return four ? ICM_BUILT_FOUR : ICM_BUILT;
  return four ? ICM_FOUR : ICM;
}
