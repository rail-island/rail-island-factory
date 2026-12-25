// The CRH380B (CNR Tangshan and Changchun, the Velaro CN's 380 km/h development, 2010) on the series kit's cars
// (shinkansen.ts). Its nose, glass, collar, chevron and body are the CRH3C's (cnCrh3cNose.ts, cnCrh3cTrain.ts), its
// lamps, places and roof its own (cnCrh380bCar.ts). Measured on the photographs in assets/cr-crh380b/ (SOURCES.md);
// see docs/models/china-units.md, "The CRH380B's body".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c } from "./seriesHelpers.ts";
import { drawCrh3cNose, JOIN } from "./cnCrh3cNose.ts";
import { MID_BODY, MID_WINDOWS, PANTOGRAPH } from "./cnCrh3cCar.ts";
import { CRH3C_TRAIN, distantOf, pairOf } from "./cnCrh3cTrain.ts";
import { carFittings, CRH380B_LOOK, END_DOOR, END_WINDOWS, MID_DOORS, SIDE_FIELDS } from "./cnCrh380bCar.ts";

/** The CRH livery on unit CRH380B-3632 (photo-crh380b-3632-bjx, photo-20230325-crh380b-3632-at-zaf). */
const BASE: ShinkansenLivery = CRH3C_TRAIN.liveries.crh!;
const LIVERY: ShinkansenLivery = { ...BASE, number: "CRH380B-3632", palette: { ...BASE.palette, lensRib: c("#d3dadd", 0.3), bellows: c("#ddd6c2", 0.7) }, sideFields: SIDE_FIELDS };

const mirrored = ([a, b]: readonly [number, number]): readonly [number, number] => [MID_BODY - b, MID_BODY - a];
const END: SeriesLayout = { doors: [[...END_DOOR, 1]], windows: END_WINDOWS };
/** An intermediate car as the second one stands: a window and then the door at its front, the rear door at the joint. */
const MIDDLE: SeriesLayout = { doors: [[...MID_DOORS[0]!, 1], [...MID_DOORS[1]!, -1]], windows: MID_WINDOWS };
/** The same car standing the other way round. */
const TURNED: SeriesLayout = { doors: [[...mirrored(MID_DOORS[1]!), 1], [...mirrored(MID_DOORS[0]!), -1]], windows: [...MID_WINDOWS].reverse().map(mirrored) };
const TURNED_FIELDS: ShinkansenLivery = { ...LIVERY, sideFields: { end: SIDE_FIELDS.end, middle: SIDE_FIELDS.middle.map((f) => ({ mat: f.mat, pts: [...f.pts].reverse().map(([d, y]): [number, number] => [MID_BODY - d, y]) })) } };

export const CRH380B: ShinkansenSeries = {
  ...CRH3C_TRAIN,
  cabFace: { ...CRH3C_TRAIN.cabFace!, first: 9.505, fittings: (m, n) => drawCrh3cNose(m, (d) => n.s.e * (n.s.xTip - d), CRH380B_LOOK) },
  layout: { end: END, middle: MIDDLE }, windows: [[1.99, 2.765], [1.99, 2.765]],
  endNumberAt: [6.92 - JOIN - (CRH3C_TRAIN.endLength - 0.25 - 0.07 - JOIN) / 2, 1.32, 0.13],
  fittings: (m, _b, X, car) => carFittings(m, X, car),
  // the cars stand in pairs, the doors of the second and third at their joint; pantographs on the second and the next to last
  middleCarAt: (n, k) => (k === 1 ? undefined : k === n - 2
    ? { layout: { end: END, middle: TURNED }, liveries: { crh: TURNED_FIELDS }, pantographAt: MID_BODY - PANTOGRAPH, pantographKneeForward: false, fittings: (m, _b, X, car) => carFittings(m, X, car, true) }
    : (k < n / 2 ? k % 2 === 0 : (n - 1 - k) % 2 === 1)
      ? { layout: { end: END, middle: TURNED }, liveries: { crh: TURNED_FIELDS }, fittings: (m, _b, X, car) => carFittings(m, X, car, true, true) }
      : { fittings: (m, _b, X, car) => carFittings(m, X, car, false, true) }),
  liveries: { crh: LIVERY },
  // 9,200 kW over eight cars (four motor cars); 380 km/h design, 350 km/h in service
  weight: { end: 57, middle: 50 }, power: 1150, maxspeed: 350,
};

const PAIR: ShinkansenSeries = pairOf(CRH380B);
export const crh380bTrain = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeries(v?.cars === "2" ? PAIR : CRH380B, params, v);
const DISTANT: ShinkansenSeries = distantOf(CRH380B);
/** Eight cars keep their blue band and window field within 500 triangles by leaving out the joints' bellows. */
const DISTANT_LONG: ShinkansenSeries = { ...DISTANT, noGangways: true };
export const crh380bTrainLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(v?.cars === "8" ? DISTANT_LONG : DISTANT, params, v);
