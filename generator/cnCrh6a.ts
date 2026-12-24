// The CRH6A (CRRC Qingdao Sifang's 200 km/h intercity unit of the Cinova family) on the series kit's cars
// (shinkansen.ts): the nose of cnCrh6aNose.ts, the doors, fittings and inscriptions of cnCrh6aCar.ts, both on
// the body it shares with the CRH6F (cnCrh6fNose.ts, cnCrh6fCar.ts, cnCrh6fBogie.ts), the first Pearl River
// Delta sets' paint here. Measured on the photographs in assets/cr-crh6a/ (SOURCES.md); see
// docs/models/china-units.md, "The CRH6A's body".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c } from "./seriesHelpers.ts";
import { CRH6F, HOOD_LOD } from "./cnCrh6f.ts";
import { BODY } from "./cnCrh6fNose.ts";
import { DOOR, PANE_Y } from "./cnCrh6fCar.ts";
import { BAND, drawCrh6aNose, LINE } from "./cnCrh6aNose.ts";
import { crh6aFittings, DOOR_W, END_DOORS, END_WINDOWS, MID_DOORS, MID_WINDOWS, PANTOGRAPH } from "./cnCrh6aCar.ts";

/** The first Pearl River Delta sets' paint (0407, 0403): white, the dark band with its point ahead of the cab door, the orange line over it, grey skirts, a grey hood. */
const CRH: ShinkansenLivery = {
  title: "CRH orange line", number: "CRH6A-0407",
  palette: {
    ...CRH6F.liveries.jinshan!.palette,
    lampRed: { ...c("#c4202a", 0.3), lamp: { role: "tail" } },
    white: c("#f0f1ee"), band: c("#2c2f35", 0.25), orange: c("#e2701e", 0.4), skirtG: c("#8b8f92", 0.45), fairing: c("#969a9e", 0.5), bellows: c("#dcdad0", 0.6),
  },
  bands: [[0, BODY.A, "skirtG"], [BODY.A, BAND[0], "white"], [BAND[0], BAND[1], "band"], [BAND[1], LINE[0], "white"], [LINE[0], LINE[1], "orange"], [LINE[1], 9, "white"]],
  roof: "roofG", skirt: "skirtG",
};

/** The nose is drawn as the open cab face's fitting, as the CRH6F's. */
const FACE: SeriesCabFace = { ...CRH6F.cabFace!, bands: () => [[0, 9, NOSE_HOLE]], fittings: (m, n) => drawCrh6aNose(m, (d) => n.s.e * (n.s.xTip - d)) };

export const CRH6A: ShinkansenSeries = {
  // the CRH6F's lengths, section, bogies and joints: 201.4 m for eight, 3.3 m wide, drawn 3.24 m, 3.86 m high
  ...CRH6F, cabFace: FACE,
  // wide single plug doors, the narrow pane in the leaf's middle
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.28, pitch: 1.83, windowCornerR: 0.1,
  door: DOOR, doorW: DOOR_W, doorGlassW: 0.5, doorGlassPair: 0, doorGlassR: 0.12,
  layout: {
    end: { doors: [[...END_DOORS[0]!, -1], [...END_DOORS[1]!, 1]], windows: END_WINDOWS },
    middle: { doors: [[...MID_DOORS[0]!, -1], [...MID_DOORS[1]!, 1]], windows: MID_WINDOWS },
  },
  // the end car's number stands with its inscriptions, beside the cab door
  endNumberOnly: true, endNumberAt: [-10.255, 1.335, 0.125],
  // Tc M M Tp T Mp M Tc: single arms at the front of the fourth and sixth cars, the first of them raised; a shorter train has one
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : n <= 5 ? [{ k: 2 }] : n < 8 ? [{ k: 3 }] : [{ k: 3 }, { k: 5, lowered: true }]),
  pantographAt: PANTOGRAPH, pantographKneeForward: true,
  fittings: (m, _b, X, car) => crh6aFittings(m, X, car),
  middleCarAt: (n, k) => ({ fittings: (m, _b, X, car) => crh6aFittings(m, X, car, n >= 8 ? k === 2 || k === 4 : n >= 6 ? k === 2 : n >= 4 && k === 1) }),
  liveries: { crh: CRH },
  // 5,520 kW from four motor cars of eight, given as each car's share
  weight: { end: 52, middle: 48 }, power: 690, maxspeed: 200,
};

/** Two end cars back to back have no pantograph car: the rear one's stands between its hood and the cable's insulators. */
const PAIR: ShinkansenSeries = { ...CRH6A, pantographAt: 16.0 };
export const crh6a = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeries(v?.cars === "2" ? PAIR : CRH6A, params, v);

/** The distant model: its section goes down to the skirts' edge, over the bogies; its joints without bellows. */
const DISTANT: ShinkansenSeries = {
  ...CRH6A, cabFace: { ...FACE, lodBands: [[0, 0.75, "skirtG"], [0.75, 3.4, "white"], [3.4, BODY.C, "cabMask"]] }, B: 0.33, tiltSection: { wa: 0.97, wl: 0.93 }, noGangways: true,
  middleCarAt: (n) => (n <= 6 ? { lodMiddleRoofBlocks: HOOD_LOD } : undefined),
};
export const crh6aLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
