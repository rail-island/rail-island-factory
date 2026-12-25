// The first CRH2E (CSR Sifang, 2008): the 16-car sleeper train of the CRH2 family with the original E2-1000
// nose - not the later CRH2E of 2015 - 2017 (2461 on) with longitudinal berths and the CRH2G's nose. The set
// is CRH2E-2122 of the first batch (CRH2-121E to 126E, renumbered CRH2E-2121 to 2126). It stands on the CRH2A's
// drawing (cnCrh2aTrain.ts), the same body, with its own nose fittings and roof cover (cnCrh2eNose.ts) and cars
// (cnCrh2eCar.ts); the paint and the train here. See docs/models/china-units-3.md, "The CRH2E's body".
// Published: 25.7 m end cars and 25.0 m intermediate cars, 3.38 m wide (drawn 3.26 m in the gauge), 3.7 m high,
// 2.5 m wheelbase; 8M8T, 9,600 kW (300 kW motors), 250 km/h; 13 soft sleepers of ten four-berth compartments,
// two seat cars at the ends and a dining car (car 8, not drawn).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c } from "./seriesHelpers.ts";
import { K } from "./cnCrh2aNose.ts";
import { WINDOW_Y } from "./cnCrh2aCar.ts";
import { CRH2A_LIVERY, CRH2A_TRAIN, crh2aDistant, crh2aFace } from "./cnCrh2aTrain.ts";
import { COVER, drawCrh2eNose, NUMBER } from "./cnCrh2eNose.ts";
import { carFittings, END_DOOR, END_WINDOWS, MID_DOOR, MID_WINDOWS, pantographGearFront, pantographGearRear } from "./cnCrh2eCar.ts";

const LIVERY: ShinkansenLivery = {
  ...CRH2A_LIVERY, number: NUMBER,
  palette: {
    ...CRH2A_LIVERY.palette,
    eyeRim: c("#23272c", 0.4), eyeLens: c("#a9bccb", 0.15), eyeBulb: c("#e3e9ec", 0.15),
    rail: c("#4d5053", 0.45), cover: c("#aeafab", 0.55), coverTop: c("#c3c4c1", 0.5), coverBox: c("#dcdcd8", 0.45), recess: c("#3b3b3a", 0.8),
    louvre: c("#9b9b93", 0.6), roofLine: c("#6b7076", 0.6), damperBox: c("#17181a", 0.5), doorLamp: c("#8d3a34", 0.4), bellows: c("#a89a7a", 0.8),
  },
};

/** The two cars carrying a pantograph: the fourth from either end as on the real train, nearer the middle in a short one. */
const pantographCars = (n: number): [number, number] => { const a = Math.min(3, Math.floor((n - 1) / 2)); return [a, n - 1 - a]; };

export const CRH2E: ShinkansenSeries = {
  ...CRH2A_TRAIN,
  cabFace: crh2aFace((m, X) => drawCrh2eNose(m, X)),
  // the two sides' windows apart: the seat car's differ
  windows: [[WINDOW_Y[0], WINDOW_Y[1]], [WINDOW_Y[0], WINDOW_Y[1]]], windowW: 1.195, pitch: 1.985,
  layout: {
    end: { doors: [[END_DOOR[0], END_DOOR[1], 1]], windows: END_WINDOWS.right, rows: [END_WINDOWS.right, END_WINDOWS.left], rowSides: [1, -1] },
    middle: { doors: [[MID_DOOR[0], MID_DOOR[1], -1]], windows: MID_WINDOWS, rows: [MID_WINDOWS, []] },
  },
  // the pantograph stands by the joint toward the nearer end of the train, its knee toward it; the leading one raised
  pantographSlots: (n) => { const [a, b] = pantographCars(n); return a === b ? [{ k: a }] : [{ k: a }, { k: b, lowered: true }]; },
  pantographAt: 2.9, pantographKneeForward: true, pantographFittings: pantographGearFront,
  middleCarAt: (n, k) => ({
    fittings: (m, _b, X, car) => carFittings(m, X, car, `WR 2122${String(k + 1).padStart(2, "0")}`),
    ...(k === pantographCars(n)[1] && k !== pantographCars(n)[0] ? { pantographAt: 24.5 - 2.9, pantographKneeForward: false, pantographFittings: pantographGearRear } : {}),
  }),
  ownNumbers: true,
  liveries: { crh: LIVERY },
  fittings: (m, _b, X, car) => carFittings(m, X, car, car.end ? "ZE 212201" : "WR 212204"),
  // 9,600 kW from eight motor cars of sixteen, given as each car's share
  weight: { end: 46, middle: 45 }, power: 600, maxspeed: 250,
};

/** The distant model: the CRH2A's with the end car's roof cover. */
const DISTANT: ShinkansenSeries = {
  ...crh2aDistant(CRH2E), middleCarAt: undefined,
  lodRoof: { d: [6.9, COVER.rear - 0.1], hw: 0.72 * K, y: [3.6, COVER.top], mat: "cover" },
};
export const crh2eLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
