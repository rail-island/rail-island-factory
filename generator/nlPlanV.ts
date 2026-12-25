// The NS Mat '64 Plan V (Werkspoor, Talbot, Duewag 1966 - 1976), the two-car electric stopping train, on
// the series kit (shinkansen.ts) with its own face (nlPlanVFace.ts) and cars (nlPlanVCar.ts). Two units,
// each kept to one state:
// - "yellowGrey": museum unit 876 (sub-series V9) as restored to the look of about 1980: ABk + BDk with the
//   luggage door, glazed quarter windows, dark window lights, darker blue, a red coupler;
// - "yellowBlue": 454 (V4) in its last years, about 2009: ABk + Bk, the quarter windows painted over, bright
//   window lights, light blue, a dark coupler and the yellow jumper box.
// Not the four-car Plan T. Measured on the photographs in assets/ns-plan-v/ (SOURCES.md, how: nlPlanVFace.ts).
// See docs/models/netherlands-trains.md.

import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { Pt } from "./sliceLoft.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { CROWN, FOOT, HALF_W, JOIN, planVFace, PLINTH, SHOULDER } from "./nlPlanVFace.ts";
import {
  BOGIES, CAR_DOORS, CAR_WINDOWS, DOOR_Y, NARROW, NARROW_Y, pantographFittings, planVBogie, roof, sideFittings, underfloor, WHEEL_R, WHEELBASE, WINDOW_Y, type PlanVCar,
} from "./nlPlanVCar.ts";

const NS_YELLOW = "#ffc917";
type Kind = "yellowGrey" | "yellowBlue";

/** NS yellow with grey doors, roof and plinth, the dark lamp band and the slanted stripes; the quarter windows glazed or painted over. */
function planVLivery(kind: Kind): ShinkansenLivery {
  const museum = kind === "yellowGrey";
  return {
    title: museum ? "NS yellow, grey" : "NS yellow, blue", number: museum ? "876" : "454",
    palette: {
      yellow: c(NS_YELLOW), grey: c("#575d62", 0.5), roofG: c("#62676b", 0.6), skirtG: c("#474c50", 0.7), band: c("#42474b", 0.45), slat: c(museum ? "#6b7074" : "#8a8f93", 0.4),
      black: c("#101214", 0.5), stripDark: c("#a98a1c", 0.5), stripe: c(museum ? "#2f7cc4" : "#55b4e8"), logo: c("#1d1e20"), carbon: c("#33363a", 0.6),
      lampRim: c("#2a2d30", 0.4), lightFrame: c(museum ? "#4d5357" : "#c3c7ca", 0.35), rib: c("#7d1a1c", 0.5), coverDark: c(museum ? "#c01f2a" : "#a32026", 0.5), coverRed: c("#c01f2a", 0.45),
      screen: { color: "#3b4851", metallic: 0.35, roughness: 0.08, glass: true }, frosted: { color: "#d3dadd", metallic: 0.05, roughness: 0.35, glass: true },
      ...(museum ? { knuckle: c("#c01f2a", 0.45) } : {}), rail: c("#3a3c3f", 0.4), grille: c("#2c2f32", 0.7), louvreFrame: c("#82878b", 0.6), seam: c("#4a3c0c", 0.6), signGrey: c("#c9b04a", 0.5), signWhite: c("#e8eaea", 0.5),
      underLight: c("#54585b", 0.7), shroud: c("#1f2123", 0.8), equipBrown: c(museum ? "#474c51" : "#3f3a35", 0.8), equipDark: c("#2c2d2e", 0.8), bogie: c(museum ? "#34373a" : "#3b3733", 0.8), bogieLight: c(museum ? "#4a4e52" : "#544c44", 0.8), cabMask: c("#1d1f22", 0.3), insulator: c("#6e4a3a", 0.5), steel: c("#625e5a", 0.6), spring: c(museum ? "#565a5e" : "#645a50", 0.7), wheel: c("#4a4643", 0.8),
    },
    bands: [[0, FOOT, "skirtG"], [FOOT, 9, "yellow"]],
    doors: [[0, 9, "grey"]],
    roof: "roofG", skirt: "skirtG",
  };
}

const at = (spans: readonly Pt[]): Pt[] => spans.map(([a, e]): Pt => [a - JOIN, e - JOIN]);
const layoutOf = (car: PlanVCar): SeriesLayout => ({
  doors: at(CAR_DOORS[car]).map(([a, e], i) => [a, e, i === 0 ? 1 : -1] as const),
  windows: at(CAR_WINDOWS[car]), rows: [undefined, car === "ABk" ? [] : at([NARROW])],
});

function planV(kind: Kind): ShinkansenSeries {
  const museum = kind === "yellowGrey", rear: PlanVCar = museum ? "BDk" : "Bk";
  return {
    // 52.1 m over the couplers for the two cars (en.wikipedia "Mat '64")
    endLength: 26.05, midLength: 26.05, W: HALF_W, Y: 1.2, S: SHOULDER, C: CROWN, lean: 0.978, B: PLINTH, A: FOOT, tiltSection: { wa: 1, wl: 1 }, bodyStep: 4,
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: planVFace({ redCoupler: museum, jumper: !museum, quarterGlass: museum }),
    // the dome still rises behind the face
    endCrown: [[0, 3.87], [0.4, 3.945], [0.9, 4.005], [1.6, CROWN]], endCrownStep: 0.4,
    windows: [WINDOW_Y, NARROW_Y], windowW: 1.22, pitch: 1.7, windowCornerR: 0.13,
    door: [DOOR_Y[0], DOOR_Y[1], 2.09, 2.97], doorW: 1.15, doorGlassW: 0.29, doorGlassPair: 0.56, doorGlassR: 0.12,
    layout: { end: layoutOf("ABk"), middle: { doors: [], windows: [] } },
    rearEnd: { layout: layoutOf(rear) },
    bogieCentres: BOGIES[1] - BOGIES[0], endBogies: [BOGIES[0] - JOIN, BOGIES[1] - JOIN], wheelR: WHEEL_R, wheelbase: WHEELBASE, drawBogie: planVBogie, wholeSkirt: true, noDoorStep: true,
    // one single-arm pantograph over the ABk's inner end, its hinge toward the other car
    endPantograph: "lead", pantographAt: 22.45 - JOIN, pantographKneeForward: true, pantographFittings,
    // the small side number by the inner end
    numberAt: [22.62 - 13.85, 1.36, 0.07],
    fittings: (m, b, X, car) => {
      if (!car.end) return;
      const kindOf: PlanVCar = car.rearEndCar ? rear : "ABk";
      for (const s of [1, -1] as const) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, b, X, s, kindOf, museum));
      m.scope("roof", () => roof(m, b, X));
      m.scope("underfloor", () => underfloor(m, X));
    },
    // the apron under the nose in the distant model
    lodRoof: { d: [0.2, 1.35], hw: 1.0, y: [0.3, PLINTH + 0.01], mat: "skirtG" },
    cars: [2],
    liveries: { yellowGrey: planVLivery("yellowGrey"), yellowBlue: planVLivery("yellowBlue") },
    weight: { end: 52, middle: 52 }, power: 310, maxspeed: 140,
  };
}

export const PLAN_V: ShinkansenSeries = planV("yellowGrey");
const PLAN_V_LATE = planV("yellowBlue");
/** The unit of a set of values: 876 or 454, by the livery. */
export function planVSeries(v?: { livery?: string }): ShinkansenSeries { return v?.livery === "yellowBlue" ? PLAN_V_LATE : PLAN_V; }
