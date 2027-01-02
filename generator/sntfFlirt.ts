// The Algerian SNTF's FLIRT (Stadler, class 541, 64 four-car trains of 2008 - 2010 for the suburban lines
// of Algiers): the same body, cab and bogies as SBB's RABe 523 (sbbFlirtNose.ts, sbbFlirtCar.ts) with its
// own paint, doors, windows and roof, measured on the photographs in assets/sntf-flirt/SOURCES.md.
// See docs/models/sntf-flirt.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c } from "./seriesHelpers.ts";
import type { Pt } from "./sliceLoft.ts";
import { PAINT as SBB_PAINT, SBB_FLIRT } from "./sbbFlirt.ts";
import { BODY, drawFlirtNose, JOIN, type FlirtNoseStyle } from "./sbbFlirtNose.ts";
import { carFittings, END_DOORS, END_TALL, flat, letters, MIDDLE_DOORS, MIDDLE_TALL, read, rect, rounded, type FlirtCarStyle } from "./sbbFlirtCar.ts";

/** The lower paint's top edge, along the seam over the bumper and on along the train. */
const FOOT = 1.38;
/** The stripe's lower edge over the windows, its upper edge on the roof's slope. */
const STRIPE: Pt = [2.81, 3.62];
/** The windows' sills and head, the doors. */
const TALL = 1.45, SHORT = 1.93, HEAD = 2.72;
const DOOR: Pt = [0.6, 3.1], LEAF: Pt = [1.5, 2.72];

/** The stripe's lower edge from the cab's joint down to its corner over the first window, [d, y]. */
const SWEEP: readonly Pt[] = [[JOIN, 3.319], [3.08, 3.319], [3.35, 3.3], [3.55, 3.265], [3.8, 3.18], [4.05, 3.07], [4.25, 2.955], [4.47, STRIPE[0]]];
/** The stripe beside the windscreen, station by station from the lamp to the joint. */
const EDGES: ReadonlyArray<readonly [number, number]> = [
  [0.25, 1.1], [0.32, 1.35], [0.4, 1.5], [0.5, 1.6], [0.62, 1.66], [0.75, 1.72], [0.88, 1.77], [1.0, 1.82], [1.1, 1.86], [1.2, 1.9], [1.3, 1.93], [1.36, 1.95], [1.415, 1.96],
];

interface Unit { number: string; logo: boolean }
/** Unit 119 of photo-rbe-541-119.jpg; no free photograph shows a blue train's number, so the class's first stands for it. */
export const UNITS: Readonly<Record<string, Unit>> = { blue: { number: "101", logo: false }, redGreen: { number: "119", logo: true } };

const noseStyle = (unit: Unit): FlirtNoseStyle => ({
  foot: "base", seam: FOOT, stripe: { mat: "stripe", edges: EDGES }, panel: "maskBlack", crown: "roofWhite",
  number: { text: unit.number, mat: "signWhite", y: 1.74, h: 0.17, w: 0.085, gap: 0.03, stroke: 0.03 },
});

/** The railway's emblem, two bundles of four lines bent to one point, and its letters behind them. */
function logo(m: MeshBuilder, X: (d: number) => number, e: number, s: number): void {
  m.scope("company", () => {
    const left = s * e > 0 ? 3.63 : 2.57, tris: Pt[] = [];
    for (let i = 0; i < 4; i++) for (const k of [1, -1]) {
      const line: Pt[] = [[0.01 + i * 0.055, 0.29], [0.07 + i * 0.05, 0.15], [0.15 + i * 0.035, 0.075], [0.27, 0.06 - i * 0.016]];
      for (let j = 0; j + 1 < line.length; j++) {
        const a = line[j]!, b = line[j + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(-(b[1] - a[1]) / l) * 0.01, ((b[0] - a[0]) / l) * 0.01];
        const q: Pt[] = [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]];
        for (const t of [0, 1, 2, 0, 2, 3]) tris.push([q[t]![0], 0.285 + k * (q[t]![1] + 0.004)]);
      }
    }
    read(m, X, e, s, "logoBlue", tris, left, 2.57, 0.006);
    read(m, X, e, s, "logoBlue", letters("SNTF", 0.12, 0.13, 0.045, 0.028), left - s * e * 0.36, 2.56, 0.006);
  });
}

const carStyle = (unit: Unit): FlirtCarStyle => ({
  skirt: "base",
  slopes: [{ mat: "stripe", to: STRIPE[1] }, { mat: "roofWhite", to: BODY.edge[0] }],
  crown: "roofWhite",
  panels: [[6.4, 7.25], [7.5, 8.4], [8.65, 9.6]], panelY: [3.66, 3.95],
  side: (m, X, e, s, car) => {
    const end = car !== "middle";
    m.scope("window rails", () => { for (const w of end ? [END_TALL[1]!, END_TALL[3]!] : [MIDDLE_TALL[0]!, MIDDLE_TALL[2]!]) flat(m, X, s, "frameBlack", rect(w[0] + 0.05, w[1] - 0.05, 2.3, 2.335), 0.016); });
    m.scope("door gutters", () => { for (const o of end ? END_DOORS : MIDDLE_DOORS) m.rod("rail", [X(o[0] - 0.4), 3.17, s * (BODY.W + 0.012)], [X(o[1] + 0.4), 3.17, s * (BODY.W + 0.012)], 0.012, 4); });
    if (!end) return;
    // the white of the cab runs on under the stripe's sweep
    m.scope("sweep", () => { for (let i = 0; i + 1 < SWEEP.length; i++) { const a = SWEEP[i]!, b = SWEEP[i + 1]!; flat(m, X, s, "white", i + 2 < SWEEP.length ? [[a[0], STRIPE[0] - 0.01], [b[0], STRIPE[0] - 0.01], b, a] : [[a[0], STRIPE[0] - 0.01], b, a], 0.0025); } });
    m.scope("cab locker", () => {
      flat(m, X, s, "seamDark", rounded(3.55, 4.45, 1.46, 2.45, 0.13), 0.005);
      flat(m, X, s, "white", rounded(3.565, 4.435, 1.475, 2.435, 0.118), 0.008);
      flat(m, X, s, "seamDark", rect(3.88, 4.12, 2.18, 2.25), 0.011);
      // five rows of slots
      for (let i = 0; i < 5; i++) flat(m, X, s, "slotGrey", rect(3.66, 4.34, 1.56 + i * 0.09, 1.62 + i * 0.09), 0.011);
      for (const y of [1.52, 2.36]) flat(m, X, s, "seamDark", ngon(8, 0.02, 0, 3.64, y).map((p): Pt => [p[0], p[1]]), 0.011);
    });
    if (unit.logo) logo(m, X, e, s);
    m.scope("cab joint", () => flat(m, X, s, "seamDark", rect(JOIN - 0.007, JOIN + 0.007, BODY.B + 0.01, BODY.S), 0.0045));
  },
});

const PALETTE: Record<string, MaterialSpec> = {
  ...SBB_PAINT,
  white: c("#e2e2dc", 0.4), roofWhite: c("#d2d6d6", 0.45), doorWhite: c("#dcddd8", 0.4), slotGrey: c("#77797a", 0.6), logoBlue: c("#2b5f9e", 0.45), display: c("#7f8f97", 0.2),
};
const livery = (title: string, number: string, stripe: string, base: string): ShinkansenLivery => ({
  title, number, palette: { ...PALETTE, stripe: c(stripe, 0.35), base: c(base, 0.35) },
  bands: [[0, FOOT, "base"], [FOOT, STRIPE[0], "white"], [STRIPE[0], 9, "stripe"]], doors: [[0, 9, "doorWhite"]], roof: "roofWhite", skirt: "base",
});
const LIVERIES: Record<string, ShinkansenLivery> = {
  blue: livery("Blue", UNITS.blue!.number, "#3a80c2", "#3f8ac8"),
  redGreen: livery("Red and green", UNITS.redGreen!.number, "#ad2b3a", "#1f8566"),
};

const face = SBB_FLIRT.cabFace!, layout = SBB_FLIRT.layout!;

const series = (unit: Unit): ShinkansenSeries => {
  const nose = noseStyle(unit), cars = carStyle(unit);
  return {
    ...SBB_FLIRT,
    cabFace: {
      ...face, fittings: (m, n) => drawFlirtNose(m, (d) => n.s.e * (n.s.xTip - d), nose),
      lodBands: [[0, FOOT, "base"], [FOOT, 3.2, "white"], [3.2, 3.6, "stripe"], [3.6, 9, "roofWhite"]],
    },
    windows: [[TALL, HEAD], [SHORT, HEAD]], door: [DOOR[0], DOOR[1], LEAF[0], LEAF[1]], layout,
    ownNumbers: true, cars: [4], minCars: 4,
    fittings: (m, _b, X, at) => carFittings(m, X, at.end ? "lead" : "middle", at.length, at.trucks, cars),
    liveries: LIVERIES,
    lodRoof: { d: [1.5, 20.7], hw: 0.98, y: [3.7, 4.12], mat: "roofWhite" },
    lodMiddleRoofBlocks: [{ d: [0.15, 15.45], hw: 0.98, y: [3.7, 4.08], mat: "roofGrey" }],
    maxspeed: 120,
  };
};
const SERIES: Readonly<Record<string, ShinkansenSeries>> = { blue: series(UNITS.blue!), redGreen: series(UNITS.redGreen!) };
export const SNTF_FLIRT = SERIES.blue!;
const P = seriesParams(SNTF_FLIRT);
const of = (v?: ParamValues): ShinkansenSeries => SERIES[String(v?.livery ?? "blue")] ?? SNTF_FLIRT;

export function sntfFlirt(v?: ParamValues): MeshBuilder { return buildSeries(of(v), P, v); }
export function sntfFlirtLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(of(v), P, v); }

export const SNTF_UNITS = [seriesDesign("proc-vehicle-sntf-flirt", "SNTF FLIRT", SNTF_FLIRT, P, sntfFlirt, sntfFlirtLod, "sntf-flirt", "uic")];
