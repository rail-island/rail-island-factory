// The Skoda RegioPanter family of Czech Railways (CD) on the series kit (shinkansen.ts): the class 640
// (three cars, Skoda 7Ev), the class 650 (two cars) and the class 660 InterPanter (Skoda 10Ev, the
// long-distance version: three cars 660.0, five cars 660.1). Aluminium cars on conventional bogies (no
// Jacobs bogies), 26.45 m end cars and 26.5 m intermediate cars over the couplers, 2.82 m wide; a high
// floor over both bogies and the low floor between them. The cab is drawn by regioPanterNose.ts, the
// sides of each class and car, the roof, the bogies and the lettering by regioPanterCar.ts; the kit gives
// the body, the windows and doors, the pantograph and the trains. Matched to the photographs in
// assets/cd-640/, assets/cd-650/ and assets/cd-660/ (SOURCES.md). See docs/models/skoda-7ev.md.
// One design (`proc-vehicle-cd-640`): the class is its `variant`, each class a series of its own.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { JOIN, REACH, SIDE } from "./regioPanterNose.ts";
import { DOOR_Y, HIGH, LEAF, LEAF_GLASS, LOW, MID_L, panterBogie, panterFittings, panterLayout, type PanterClass } from "./regioPanterCar.ts";

/** The hidden ridge the kit's roof rises to under the equipment deck. */
const C = 3.7;


/** The kit's cab face left open: the cab is drawn with the fittings. The distant model keeps a face of its own. */
export const PANTER_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, reach: REACH, first: 7.2, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[SIDE.B, JOIN], [C, JOIN]], corner: [[SIDE.B, 0.5], [C, 0.5]], rows: [SIDE.B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.7, y: [2.18, 3.35] },
  lodBands: [[0, SIDE.grey, "navy"], [SIDE.grey, 9, "white"]],
  lodPaint: [{ lat: [-0.62, 0.62], y: [1.44, 2.18], mat: "blueF" }, { lat: [-0.72, 0.72], y: [3.35, 4.3], mat: "navy" }],
  lod: { profile: [[SIDE.B, 0.05], [1.17, 0], [2.18, 0.12], [3.43, 0.7], [C, 1.05]], corner: [[SIDE.B, 0.55], [C, 0.6]], cornerDepth: [[SIDE.B, 0.4], [C, 0.5]], rows: [SIDE.B, 1.17, 2.18, 3.43, C] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** The CD paint by Najbrt (2013 on), and the equipment's. */
const PAINT: Record<string, MaterialSpec> = {
  white: c("#eef0f1", 0.3), wingInner: c("#c4c9cd", 0.4), blue: c("#1f78c4", 0.35), blueF: c("#1a8bd4", 0.35), lineBlue: c("#8cc6ef", 0.4), navy: c("#13244f", 0.4), navyRoof: c("#182c5c", 0.4), grey: c("#d3d7da", 0.4), gutter: c("#bfc4c8", 0.5),
  yellow: c("#f3c000", 0.4), lettering: c("#f4f6f7", 0.4), signWhite: c("#f4f6f7", 0.45), signPale: c("#dfe5ea", 0.45), signDim: c("#8d949a", 0.6), signGreen: c("#1f8a4c", 0.5), signRed: c("#cf2a24", 0.45), euBlue: c("#24408e", 0.5),
  glass: pane("#232a31"), cabGlass: pane("#2b343c"), screenGlass: pane("#33424e"),
  maskBlack: c("#13161c", 0.25), frameBlack: c("#15171a", 0.4), displayBox: c("#191b1c", 0.35), displayLit: c("#f08a2a", 0.4),
  seamDark: c("#23262b", 0.7), seamPale: c("#a4a9ac", 0.6), hollow: c("#b9bec2", 0.5), gutterBlue: c("#1b4a86", 0.5),
  lampPod: c("#14171c", 0.3), lampRing: c("#8a9095", 0.3), lampHead: { color: "#f5f2e4", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#c4302a", roughness: 0.25, lamp: { role: "tail" } },
  hornRim: c("#9da2a5", 0.35), hornMouth: c("#5f6569", 0.5), wiper: c("#0c0d0f", 0.6), rubber: c("#1a1b1d", 0.85), rail: c("#c4c8ca", 0.35),
  blockDark: c("#1c1e21", 0.8), blockRib: c("#33363a", 0.75), recess: c("#17191c", 0.85), couplerDark: c("#1b1d20", 0.8), couplerGrey: c("#6b7074", 0.5),
  roofW: c("#dfe2e4", 0.5), equip: c("#2b3752", 0.55), equipDark: c("#1c2334", 0.65), equipLid: c("#3b4662", 0.6), equipLight: c("#a9b0b6", 0.55), slotDark: c("#11141a", 0.8), tank: c("#35466e", 0.4), steel: c("#9ba1a6", 0.45), insulator: c("#56607a", 0.5),
  under: c("#26282b", 0.85), underGrey: c("#4a4f54", 0.7), bogieFrame: c("#3f4246", 0.8), bogieLight: c("#575b5f", 0.75), axleCap: c("#7d7a6c", 0.6), coil: c("#3a3d41", 0.6), coilGap: c("#131416", 0.9), damper: c("#6f7478", 0.6), damperPale: c("#a3a8ab", 0.5), hose: c("#1f2124", 0.8), tread: c("#54504c", 0.55), wheelPlate: c("#4b4844", 0.7),
};

/** One livery: the navy skirt, the light-grey line, a navy line, blue to the grey gutter under the white slope; navy doors. The numbers are written car by car with the fittings. */
const LIVERY: ShinkansenLivery = {
  title: "CD", number: " ", palette: PAINT,
  bands: [[0, SIDE.skirt, "navy"], [SIDE.skirt, SIDE.grey, "grey"], [SIDE.grey, SIDE.navy, "navy"], [SIDE.navy, SIDE.blue, "blue"], [SIDE.blue, SIDE.gutter, "gutter"], [SIDE.gutter, 9, "white"]],
  lodSides: [[0, SIDE.navy, "navy"], [SIDE.navy, SIDE.blue, "blue"], [SIDE.blue, 9, "white"]],
  doors: [[0, 9, "navy"]], overDoors: [[DOOR_Y[1], SIDE.blue, "navy"]],
  roof: "roofW", skirt: "navy",
};

/** The photographed set of each class: lead, rear and middle car's numbers. */
const NUMBERS: Record<PanterClass, { lead: string; rear: string; middle: string; destination?: readonly [string, string] }> = {
  // 640 006 at Blansko (its display too), 650 005 in Brno, 660 002 in Brno; the other cars' check digits by the UIC's rule
  "640": { lead: "640 006-3", rear: "641 006-2", middle: "642 006-1", destination: ["S2", "LETOVICE"] },
  "650": { lead: "650 005-2", rear: "651 005-1", middle: "650 005-2" },
  "660": { lead: "660 002-7", rear: "661 002-6", middle: "662 002-5", destination: ["R13", "OLOMOUC"] },
};

const fittings = (cls: PanterClass, plain: boolean): NonNullable<ShinkansenSeries["fittings"]> => (m, _b, X, at) => {
  const car = at.end ? (at.rearEndCar ? "rear" : "lead") : "middle", n = NUMBERS[cls];
  panterFittings(m, X, { cls, car, number: n[car], plain, ...(n.destination ? { destination: n.destination } : {}) }, at.length, at.trucks);
};

/** The body, bogies, doors and roof shared by the three classes, and a class's own sides and lettering. */
const panter = (cls: PanterClass, own: Pick<ShinkansenSeries, "cars" | "weight" | "middleCarAt">): ShinkansenSeries => ({
  // 26.45 m end cars and 26.5 m intermediate cars over the couplers (the two-car 650 52.9 m, the three-car
  // 79.4 m, the five-car 660.1 132.4 m; cs.wikipedia); 2.82 m wide
  endLength: 26.45, midLength: MID_L + 0.5, W: SIDE.W, Y: 1.25, S: SIDE.gutter, C, lean: 1, B: SIDE.B, A: SIDE.skirt, arc: 2, bodyStep: 9, tiltSection: { wa: 1, wl: 1, roofPower: 1 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: PANTER_FACE,
  windows: [HIGH, LOW, LOW, LOW], windowW: 1.3, pitch: 1.75, windowFrameMat: "frameBlack", windowCornerR: 0.13,
  door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS[0], LEAF_GLASS[1]], doorW: 2 * LEAF, doorGlassW: LEAF_GLASS[2], doorGlassR: 0.12,
  layout: { end: panterLayout(cls, "lead"), middle: panterLayout(cls, "middle") }, rearEnd: { layout: panterLayout(cls, "rear") },
  // the motor bogie under the cab, the other under the inner end: 840 mm wheels, 2.5 m wheelbase, about 19.5 m apart
  endBogies: [2.8 - JOIN, 22.3 - JOIN], midBogies: [3.4, MID_L - 3.4],
  bogieCentres: 19.5, wheelR: 0.42, wheelbase: 2.5, drawBogie: panterBogie,
  // one single-arm pantograph, on the leading end car ahead of its inner bogie, the knee toward the cab
  endPantograph: "lead", pantographAt: 20.45 - JOIN, pantographKneeForward: true, pantographSeat: 3.75,
  numberAt: [-2.4, 0.62, 0.12],
  lodRoof: { d: [JOIN + 0.05, 25.6], hw: 0.95, y: [3.45, 4.08], mat: "equip" },
  lodMiddleRoofBlocks: [{ d: [0.7, 25.0], hw: 0.95, y: [3.45, 4.08], mat: "equip" }],
  power: 680, maxspeed: 160, liveries: { najbrt: LIVERY }, fittings: fittings(cls, false), ...own,
});

/** CD 640: three cars 640 + 642 + 641, 79.4 m, 159.5 t, 2,040 kW; the pantograph car leads with first class behind its cab. */
const CD640 = panter("640", { cars: [3], weight: { end: 53, middle: 53.5 } });
/** CD 650: two cars 650 + 651, 52.9 m, 106.5 t, 1,360 kW. */
const CD650 = panter("650", { cars: [2], weight: { end: 53, middle: 53 } });
/**
 * CD 660 InterPanter: 660.0 (three cars, 79.4 m, 154 t) and 660.1 (five cars 660 + 662 + 064 + 662 + 661,
 * 132.4 m, 242.3 t, 2,720 kW): one door a side on every car; first class in the 661 and the 662s, none in the 064.
 */
const CD660 = panter("660", { cars: [3, 5], weight: { end: 52, middle: 50 }, middleCarAt: (n, k) => (n === 5 && k === 2 ? { fittings: fittings("660", true) } : undefined) });

const P640 = seriesParams(CD640);
const P650 = seriesParams(CD650);
const P660 = seriesParams(CD660);

/** The classes as values of the one design's `variant`: each its series and the kit's own parameters. */
const TYPES = {
  cd640: { series: CD640, params: P640, title: "640 RegioPanter" },
  cd650: { series: CD650, params: P650, title: "650 RegioPanter" },
  cd660: { series: CD660, params: P660, title: "660 InterPanter" },
} as const;
type PanterType = keyof typeof TYPES;

/**
 * The one design's parameters: the class (`variant`), then the car (`unit`; the 650 has no middle car),
 * then the 660's train length (3 the 660.0, 5 the 660.1, 4 offered between them; the kit's rule) - only
 * on the 660, whose end and middle cars are the same at every length, so only its full train offers more.
 */
export const PANTER_PARAMS: ParamSpec[] = [
  enumParam("variant", "Variant", Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, t.title]))),
  {
    name: "unit", title: "Car", default: "endCar",
    values: [
      { value: "endCar", title: "End car" },
      { value: "middleCar", title: "Middle car", when: { name: "variant", values: ["cd640", "cd660"] } },
      { value: "train", title: "Full train" },
    ],
  },
  {
    name: "cars", title: "Cars", default: "3", when: { name: "variant", values: ["cd660"] },
    values: [
      { value: "3", title: "3 cars" },
      { value: "4", title: "4 cars", when: { name: "unit", values: ["train"] } },
      { value: "5", title: "5 cars", when: { name: "unit", values: ["train"] } },
    ],
  },
];

/** The class's series and its own kit values for a selection of the one design. */
function panterSelection(v?: ParamValues): { series: ShinkansenSeries; params: ParamSpec[]; values: ParamValues } {
  const p = resolveParams(PANTER_PARAMS, v);
  const t = TYPES[p.variant as PanterType];
  return { series: t.series, params: t.params, values: { unit: p.unit!, ...(p.cars && p.unit === "train" ? { cars: p.cars } : {}) } };
}

export function cdPanter(v?: ParamValues): MeshBuilder { const s = panterSelection(v); return buildSeries(s.series, s.params, s.values); }
export function cdPanterLod(v?: ParamValues): MeshBuilder { const s = panterSelection(v); return buildSeriesLod(s.series, s.params, s.values); }

/**
 * The game's figures of every selection: each class's own (the kit's per car and train), keyed by the one
 * design's non-default values, matched exactly (docs/models/game-properties.md).
 */
function panterGame(): GameProperties {
  const gameOf = (s: ShinkansenSeries, p: ParamSpec[]) => seriesDesign("x", "x", s, p, cdPanter, cdPanterLod, "cd-640", "uic").game!;
  const base = gameOf(CD640, P640);
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const [key, t] of Object.entries(TYPES)) {
    const g = gameOf(t.series, t.params);
    for (const o of [{ params: {} as ParamValues }, ...(g.variants ?? [])] as NonNullable<GameProperties["variants"]>) {
      const unit = o.params.unit ?? "endCar";
      const cars = key === "cd660" && unit === "train" ? (o.params.cars ?? "3") : "3";
      const sel: ParamValues = { ...(key !== "cd640" ? { variant: key } : {}), ...(unit !== "endCar" ? { unit } : {}), ...(cars !== "3" ? { cars } : {}) };
      const fig = { weight: o.weight ?? g.weight, power: o.power ?? g.power, maxspeed: o.maxspeed ?? g.maxspeed };
      const diff = Object.fromEntries(Object.entries(fig).filter(([k, val]) => val !== base[k as keyof typeof fig]));
      if (Object.keys(sel).length && Object.keys(diff).length) variants.push({ params: sel, ...diff });
    }
  }
  return { weight: base.weight, power: base.power, maxspeed: base.maxspeed, accel: base.accel, variants };
}

/** The RegioPanter family as one design: the class a parameter, its cars and trains the kit's. */
export const CD_PANTER_DESIGN: ProceduralDesign = {
  ...seriesDesign("proc-vehicle-cd-640", "CD RegioPanter / InterPanter", CD640, P640, cdPanter, cdPanterLod, "cd-640", "uic"),
  params: PANTER_PARAMS,
  game: panterGame(),
  references: ["cd-640", "cd-650", "cd-660"],
};
