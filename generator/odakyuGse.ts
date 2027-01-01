// Odakyu's 70000 series Romancecar "GSE" (2018) on the series kit's cars (shinkansen.ts): the
// observation nose of odakyuGseNose.ts, the paint, doors, roof, covers and bogies of odakyuGseCar.ts,
// measured on the photographs in assets/odakyu-gse/SOURCES.md. Used by jpEmus.ts. See
// docs/models/jp-emus.md, "The GSE".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawGseNose, JOIN, ROOF, type GseLivery } from "./odakyuGseNose.ts";
import { BOGIE, carFittings, CARS, DOOR_Y, drawBogie, gseDoor, PANE_Y, PANTOGRAPH_AT, pantographGear, type GseCar } from "./odakyuGseCar.ts";

// Published (ja.wikipedia, SUBWAY 2018/5): 21.3 m end and 20.0 m intermediate cars on their own bogies
// (not articulated), 2,878 mm wide, roof 3,700 mm, 4,057 mm over the raised cab, floor 1,150 mm, side
// windows 1.0 m tall, 860 mm wheels, 2.1 m wheelbase.
const { W, Y, S, C, lean, B, A } = BODY;
/** The coupling plane ahead of the tip. */
const REACH = 0.02;
/** An intermediate car's body. */
const MID = 19.5;

/** The kit's cab face left open: it draws the nose as its fitting. The distant model keeps a face of its own under the dome's block. */
const faceOf = (livery: GseLivery): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.0, reach: REACH, roofFrom: BODY.C, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.08, y: [1.74, 3.03] },
  fittings: (m, n) => drawGseNose(m, (d) => n.s.e * (n.s.xTip - d), livery),
  lodPaint: [{ lat: [-0.9, 0.9], y: [1.2, 1.72], mat: "facePanel" }],
  lodBands: [[0, 9, "body"]],
  lod: { profile: [[B, 0.1], [1.2, 0.0], [1.72, 0.4], [3.04, 1.75], [C, 3.6]], corner: [[B, 0.6], [1.2, 0.55], [1.72, 0.45], [3.04, 0.3], [C, 0.3]], cornerDepth: [[B, 1.6], [1.72, 1.6], [3.04, 1.4], [C, 0.4]], rows: [B, 1.2, 1.72, 3.04, C] },
});

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const COMMON: Record<string, MaterialSpec> = {
  white: c("#f2f2ef", 0.35), ink: c("#efe9e4", 0.4), inkDim: c("#d8a49b", 0.4), black: c("#16181b", 0.3), seam: c("#5a1512", 0.6), seamPale: c("#8f9296", 0.6), slot: c("#2a2c30", 0.7),
  glass: pane("#2c3a40"), cabGlass: pane("#2b3a44"), screenGlass: pane("#3c505a"), saloonGlass: pane("#31424a"),
  silver: c("#c9cbcd", 0.35), bevel: c("#eef0f1", 0.25), stepGrey: c("#8b8e91", 0.6), wiper: c("#101113", 0.6),
  lampRim: c("#17191d", 0.35), lampHead: { color: "#f7f6ee", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#8e1f1a", roughness: 0.3, lamp: { role: "tail" } },
  display: c("#4b5a72", 0.3), displayLit: c("#c6d2e0", 0.4),
  under: c("#1f2124", 0.85), caseDark: c("#33363a", 0.75), caseGrey: c("#a4a7aa", 0.6), insulatorGrey: c("#d5d7d6", 0.4),
  bogieFrame: c("#4d4f52", 0.7), bogieLight: c("#7c7f82", 0.6), damper: c("#b5ad9f", 0.5), rubberSpring: c("#1a1b1d", 0.9), tread: c("#4a4745", 0.6), wheelPlate: c("#4b4d50", 0.65),
};

const livery = (title: string, number: string, own: Record<string, MaterialSpec>, lodSides: ReadonlyArray<readonly [number, number, string]>): ShinkansenLivery => ({
  title, number, palette: { ...COMMON, ...own }, bands: [[0, 9, "body"]], roof: "roof", skirt: "body", lodSides,
  // the side's paint over the shoulder up to the roof's edge
  bodyStrips: (_end, length) => [{ d: [0, length], y: [S, ROOF[1]![1]], mat: "body" }],
});
// the distant model's sides in the body's colour alone, its windows on them (with more bands a long train's
// budget paints the cars over in the windows' black)
const LIVERIES: Record<string, ShinkansenLivery> = {
  // "rose vermilion" with the "rouge bordeaux" roof, the vermilion-orange line under the windows and the
  // "moonlight silver" covers: the body from the sunlit photographs, a deep red that leans to rose where
  // the sky lies on it; the panel under the windscreen catches the light and reads orange
  rose: livery("Rose vermilion", "70051", {
    body: c("#d62c20", 0.28), facePanel: c("#ec4824", 0.28), line: c("#fb5a21", 0.3), doorEdge: c("#ef3a16", 0.35), joint: c("#8c1511", 0.5),
    roof: c("#96293a", 0.35), domeRim: c("#a81c30", 0.3), fairing: c("#74273a", 0.5), rib: c("#53192a", 0.6),
  }, [[0, 9, "body"]]),
  // the LSE's (7000 series) Romancecar colours: vermilion orange with two white lines low on the
  // body and a grey window band (a livery the GSE never carried)
  lse: livery("LSE colours", "70052", {
    body: c("#ef2300", 0.3), facePanel: c("#f5380f", 0.3), line: c("#f2f2ef", 0.3), grey: c("#6a6a6a", 0.35), doorEdge: c("#c01c00", 0.4), joint: c("#8f1600", 0.5),
    roof: c("#9a9da1", 0.4), domeRim: c("#8c9094", 0.35), fairing: c("#83878b", 0.5), rib: c("#5d6165", 0.6),
  }, [[0, 9, "body"]]),
};

type Door = [number, number, -1 | 1];
/** A car's doors and panes on its body, turned end for end behind the train's middle; each leaf slides toward the car's middle. */
function layoutOf(car: GseCar, turned: boolean): SeriesLayout {
  const k = CARS[car], from = car === "end" ? JOIN : 0;
  const doors = k.doors.map((d): Door => { const a = turned ? MID - d[1] : d[0] - from, e = turned ? MID - d[0] : d[1] - from; return [a, e, (a + e) / 2 < 9 ? 1 : -1]; });
  const windows = k.panes.map((w): [number, number] => (turned ? [MID - w[1], MID - w[0]] : [w[0] - from, w[1] - from]));
  return { doors: turned ? doors.map((_, i) => doors[doors.length - 1 - i]!) : doors, windows: turned ? windows.map((_, i) => windows[windows.length - 1 - i]!) : windows };
}
const END = layoutOf("end", false), PLAIN = layoutOf("plain", false), PLAIN_TURNED = layoutOf("plain", true), SERVICE = layoutOf("service", false);

/** The sets run 1 (observation car) to 7: pantographs on cars 2, 4 and 6, car 4 the service car, the doors toward the nearer observation car. A shorter or longer train keeps that order. */
interface Place { car: GseCar; turned: boolean }
function placeOf(n: number, k: number): Place {
  const mid = Math.floor((n - 1) / 2), turned = k > mid;
  if (n >= 5 && k === mid) return { car: "service", turned: false };
  return { car: k === 1 || k === n - 2 ? "pantograph" : "plain", turned };
}
/** All its pantographs, the leading one raised, the others folded. */
const slotsOf = (n: number): Array<{ k: number; lowered?: boolean }> => {
  const out: Array<{ k: number; lowered?: boolean }> = [];
  for (let k = 1; k < n - 1; k++) if (placeOf(n, k).car !== "plain") out.push(k === 1 ? { k } : { k, lowered: true });
  return out;
};
const two = (k: number): string => `0${k}`;

const seriesIn = (paint: GseLivery): ShinkansenSeries => {
  type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
  const middle = (p: Place, number: string): Fittings => (m, _b, X, at) => {
    const L = at.length;
    if (p.turned) carFittings(m, (d) => X(L - d), paint, p.car, number, L); else carFittings(m, X, paint, p.car, number, L);
  };
  const own: Fittings = (m, _b, X, at) => carFittings(m, X, paint, at.end ? "end" : "pantograph", at.end ? two(at.rearEndCar ? 7 : 1) : two(2), at.length);
  return {
    endLength: 21.3, midLength: 20.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, foldLower: true, roof: ROOF },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(paint), ownCabCoupler: true,
    windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.6, pitch: 1.9, windowFrameMat: "black",
    door: DOOR_Y, doorW: 0.6, doorGlassW: 0.29, noDoorStep: true, ownNumbers: true,
    drawDoor: (m, b, X, s, d0, d1) => gseDoor(m, b, X, s, d0, d1, paint),
    layout: { end: END, middle: PLAIN }, rearEnd: { layout: END },
    middleCarAt: (n, k) => {
      const p = placeOf(n, k), at = p.turned ? MID - PANTOGRAPH_AT : PANTOGRAPH_AT;
      return {
        layout: { end: END, middle: p.car === "service" ? SERVICE : p.turned ? PLAIN_TURNED : PLAIN }, fittings: middle(p, two(k + 1)),
        ...(p.car === "plain" ? {} : { pantographAt: at, pantographKneeForward: !p.turned, pantographFittings: (m: MeshBuilder, x: number, crown: number): void => pantographGear(m, x, crown, p.turned ? 1 : -1) }),
      };
    },
    // the bogies 13.8 m apart
    endBogies: [CARS.end.trucks[0] - JOIN, CARS.end.trucks[1] - JOIN], midBogies: [CARS.plain.trucks[0], CARS.plain.trucks[1]],
    bogieCentres: 13.8, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
    pantographAt: PANTOGRAPH_AT, pantographKneeForward: true, pantographSlots: slotsOf, pantographFittings: (m, x, crown) => pantographGear(m, x, crown, -1),
    fittings: own,
    liveries: LIVERIES,
    // the distant dome, and the fairings along the middle cars
    lodRoof: { d: [2.75, 7.2], hw: 0.98, y: [3.45, 4.02], mat: "roof" },
    lodMiddleRoofBlocks: [{ d: [0.1, 5.6], hw: 1.0, y: [3.45, 3.93], mat: "roof" }],
    // 268.7 t a 7-car set (Tc about 35 t); 4 of 7 cars motored, 4 x 190 kW each: 435 kW a car on average
    weight: { end: 35, middle: 40 }, power: 435, maxspeed: 110,
  };
};

export const GSE: ShinkansenSeries = seriesIn("rose");
const GSE_LSE: ShinkansenSeries = seriesIn("lse");
const painted = (v?: ParamValues): ShinkansenSeries => (v?.livery === "lse" ? GSE_LSE : GSE);
const P = seriesParams(GSE);

export function odakyuGse(v?: ParamValues): MeshBuilder { return buildSeries(painted(v), P, v); }
export function odakyuGseLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(painted(v), P, v); }
