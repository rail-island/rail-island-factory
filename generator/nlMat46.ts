// The NS Mat '46 two-car unit (ELD2, 1949 - 1983), nicknamed the "Muizenneus", the mouse nose, on the
// series kit (shinkansen.ts) with its own face (nlMat46Face.ts) and cars (nlMat46Car.ts): two cars on three
// bogies (Bo'2'Bo', a motor bogie under each cab and a Jacobs bogie under the joint), 44.7 m over the
// Scharfenberg couplers; the ABDk leads (its pantograph raised), the Bk follows (its own folded). Two units:
// - "green": the museum unit 273 as restored, olive green with red lines over the silver skirt;
// - "yellowGrey": 279, one of the four painted yellow about 1970: a dark skirt, grey passenger doors, twin
//   lamps in a dark panel on each side of the front, the NS emblem.
// Not the Mat '40 before it nor the Mat '54 "Hondekop" (nlMat54.ts). Measured on the photographs in
// assets/ns-mat46/ (SOURCES.md; how: nlMat46Face.ts) and the published figures (nl.wikipedia "Mat '46").
// The photographs' own ratio of width to length gives a body some 2.6 m wide at 44.7 m; the model keeps its
// 2.94 m. See docs/models/netherlands-trains.md.

import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { Pt } from "./sliceLoft.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { bowl, coupler, COUPLER_Y, CROWN, CROWN_AT_JOIN, FOOT, HALF_W, HEM, HIGH_RED, JOIN, LEAN, LINE, LOW_RED, mat46Face, rounded, SHOULDER } from "./nlMat46Face.ts";
import {
  BOGIE, cabStep, CAR_DOORS, CAR_WINDOWS, DOOR_W, DOOR_Y, jacobsBogie, JOINT, loneAxle, motorBogie, PANTO, PANTO_BASE, pantographFittings, roof, sideFittings, skirt, skirtGrilles, TRANSOM, WHEEL_R, WHEELBASE, WINDOW_Y, type Mat46Car,
} from "./nlMat46Car.ts";
import { diamond } from "./czElectricKit.ts";

type Kind = "green" | "yellowGrey";

/** A leaf's window: its width, sill and head, and how far apart a door's two stand. */
const LEAF = { w: 0.36, y: [2.19, 3.05] as const, pair: 0.68 };
/** The silver frames and transoms of the doors' two windows, u from the door's edge. */
const LEAF_FRAMES = [true, false].flatMap((inner) => [-1, 1].flatMap((k) => {
  const u = DOOR_W / 2 + (k * LEAF.pair) / 2, h = LEAF.w / 2, t = 0.03;
  return [
    { mat: "frameLight", inner, pts: rounded([[u - h - t, LEAF.y[0] - t], [u + h + t, LEAF.y[0] - t], [u + h + t, LEAF.y[1] + t], [u - h - t, LEAF.y[1] + t]], 0.1) },
    { mat: "frameLight", inner, proud: 0.015, pts: [[u - h + 0.005, TRANSOM], [u + h - 0.005, TRANSOM], [u + h - 0.005, TRANSOM + 0.035], [u - h + 0.005, TRANSOM + 0.035]] as Pt[] },
  ];
}));

function mat46Livery(kind: Kind): ShinkansenLivery {
  const museum = kind === "green";
  const body = museum ? "green" : "yellow", line = museum ? "red" : "yellow";
  return {
    title: museum ? "NS green" : "NS yellow, grey", number: museum ? "273" : "279",
    palette: {
      green: c("#22402a", 0.3), yellow: c("#ffc917", 0.4), red: c("#c9242c", 0.35), grey: c("#6a6f73", 0.5),
      silver: c(museum ? "#b4b8ba" : "#3b3d40", museum ? 0.4 : 0.7), silverDark: c(museum ? "#85898b" : "#2b2d2f", 0.55), stepLight: c(museum ? "#a4a7a7" : "#4a4c4e", 0.55),
      roofG: c(museum ? "#b9bec2" : "#878c90", 0.45), roofPipe: c(museum ? "#a3a8ac" : "#74787b", 0.5), under: c("#232323", 0.85), recess: c("#151617", 0.9),
      rubber: c(museum ? "#152a1b" : "#2c2e30", 0.5), seam: c(museum ? "#14261a" : "#8c7218", 0.6), frameLight: c(museum ? "#c6cacc" : "#8b9093", 0.35), grille: c("#191b1c", 0.6),
      screen: { color: "#36424a", metallic: 0.35, roughness: 0.08, glass: true }, frosted: { color: "#dfe3e3", metallic: 0.05, roughness: 0.4, glass: true },
      lampRim: c(museum ? "#1b2a20" : "#26282a", 0.4), lampRing: c("#d2d5d6", 0.35), lampBar: c("#b9964a", 0.4),
      lampHead: { color: "#ecd894", roughness: 0.2, lamp: { role: "head" } }, lampWhite: { color: "#dfe3dc", roughness: 0.2, lamp: { role: "head" } },
      lampTail: { color: museum ? "#d9b9b2" : "#a5272a", roughness: 0.25, lamp: { role: "tail" } },
      couplerRed: c("#c8242a", 0.4), couplerDark: c("#1c1e20", 0.6), couplerGrey: c("#4a4f53", 0.6), couplerPale: c("#d5d8d8", 0.5), hose: c("#17181a", 0.75),
      lettering: c(museum ? "#eef0ee" : "#1d1e20", 0.5), logo: c("#1d1e20", 0.5),
      pantographFrame: c("#8e9396", 0.5), pantograph: c("#7f8487", 0.5), insulator: c("#4a4541", 0.6), insulatorPale: c("#d8d3c4", 0.5),
      bogie: c(museum ? "#4a423b" : "#38342f", 0.85), bogieLight: c(museum ? "#5f564d" : "#48423c", 0.85), bolt: c("#79706a", 0.7), spring: c("#6a625a", 0.75), wheel: c("#3a3633", 0.8), steel: c("#6b6763", 0.5), shroud: c("#1b1d1e", 0.85),
    },
    bands: [[0, HEM, "silver"], [HEM, LINE, museum ? "red" : "silver"], [LINE, SHOULDER - 0.045, body], [SHOULDER - 0.045, SHOULDER, line], [SHOULDER, 9, "roofG"]],
    front: museum ? [[0, LOW_RED[0], "silver"], [LOW_RED[0], LOW_RED[1], "red"], [LOW_RED[1], HIGH_RED, "green"], [HIGH_RED, 9, "red"]] : [[0, LINE, "silver"], [LINE, 9, "yellow"]],
    // the red bands end with the face, at the cab's door
    frontD: 0,
    ...(museum ? {} : { doors: [[0, 9, "grey"] as const] }),
    leafShapes: LEAF_FRAMES,
    roof: "roofG", skirt: "under",
  };
}

const at = (spans: readonly Pt[]): Pt[] => spans.map(([a, e]): Pt => [a - JOIN, e - JOIN]);
const layoutOf = (car: Mat46Car): SeriesLayout => ({ doors: at(CAR_DOORS[car]).map(([a, e], i) => [a, e, i === 0 ? 1 : -1] as const), windows: at(CAR_WINDOWS[car]) });

function mat46(kind: Kind): ShinkansenSeries {
  const museum = kind === "green";
  const liveries = { green: mat46Livery("green"), yellowGrey: mat46Livery("yellowGrey") };
  return {
    // 44.7 m over the couplers for the two cars (nl.wikipedia), 22.35 m a car
    endLength: 22.35, midLength: 22.35, W: HALF_W, Y: 0.985, S: SHOULDER, C: CROWN, lean: LEAN, B: FOOT, A: FOOT + 0.01, tiltSection: { wa: 1, wl: 1 }, bodyStep: 4,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: mat46Face(museum),
    // the dome still rises behind the face
    endCrown: [[0, CROWN_AT_JOIN], [0.3, 3.84], [0.65, 3.9], [1.1, 3.942], [1.6, CROWN]], endCrownStep: 0.4,
    windows: [WINDOW_Y], windowW: 1.22, pitch: 1.6, windowCornerR: 0.19, windowFrameMat: "frameLight",
    door: [DOOR_Y[0], DOOR_Y[1], LEAF.y[0], LEAF.y[1]], doorW: DOOR_W, doorGlassW: LEAF.w, doorGlassPair: LEAF.pair, doorGlassR: 0.075,
    layout: { end: layoutOf("ABDk"), middle: { doors: [], windows: [] } },
    rearEnd: { layout: layoutOf("Bk") },
    // the luggage room's door keeps the body's yellow
    leadEnd: { liveries: { green: liveries.green, yellowGrey: { ...liveries.yellowGrey, endCarDoorsEach: [[[0, 9, "yellow"]], undefined] } } },
    jacobs: true, bogieCentres: JOINT - BOGIE, wheelR: WHEEL_R, wheelbase: WHEELBASE, couplerY: COUPLER_Y, wholeSkirt: true, noDoorStep: true,
    drawBogie: motorBogie, drawJacobsBogie: jacobsBogie, drawLoneAxle: loneAxle,
    // the black bellows close the whole section between the cars
    jointShroudProfile: [[-1.42, FOOT + 0.02], [1.42, FOOT + 0.02], [1.4, SHOULDER], [0.85, 3.8], [0, CROWN - 0.03], [-0.85, 3.8], [-1.4, SHOULDER]],
    // a diamond pantograph over each cab, on the humps' long frame: the leading one raised
    pantograph: "diamond", pantographD: PANTO, endPantograph: true, trailingLowered: true, pantographSeat: CROWN,
    drawPantograph: (m, x, roofY, raised) => diamond(m, { xc: x, roofY, baseY: PANTO_BASE, raised, arm: 1.22, posts: false }), pantographFittings,
    // the small side number behind the cab's door
    numberAt: [2.56 - (JOIN + 21.7) / 2, 1.13, 0.075],
    fittings: (m, b, X, car) => {
      if (!car.end) return;
      const kindOf: Mat46Car = car.rearEndCar ? "Bk" : "ABDk", T = (d: number): number => X(d - JOIN);
      for (const s of [1, -1] as const) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, b, X, s, kindOf, museum));
      m.scope("roof", () => roof(m, b, X));
      m.scope("skirt", () => { skirt(m, X); m.scope("grilles", () => skirtGrilles(m, X, kindOf)); });
      m.scope("nose bowl", () => bowl(m, T));
      m.scope("coupler", () => coupler(m, T));
      m.scope("cab step", () => cabStep(m, X));
    },
    // the skirt between the bogies and the bowl in the distant model
    lodEndPatches: [{ d: [6.4, 19.4], hw: 1.4, y: [0.4, FOOT + 0.01], mat: "silver" }, { d: [0.25, 1.7], hw: 1.15, y: [0.42, FOOT + 0.01], mat: "silver" }],
    cars: [2],
    liveries,
    // 89 t, 796 kW (four 199 kW Heemaf motors) for the two cars; 140 km/h allowed (nl.wikipedia)
    weight: { end: 45, middle: 45 }, power: 398, maxspeed: 140,
  };
}

export const MAT46: ShinkansenSeries = mat46("green");
const MAT46_LATE = mat46("yellowGrey");
/** The unit of a set of values: 273 or 279, by the livery. */
export function mat46Series(v?: { livery?: string }): ShinkansenSeries { return v?.livery === "yellowGrey" ? MAT46_LATE : MAT46; }
