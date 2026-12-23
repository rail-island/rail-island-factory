// The TGV M (Alstom Avelia Horizon, SNCF classes TGV 22000 / 42000; in service from 2026) on the
// series kit's cars (shinkansen.ts): the nose of frTgvMNose.ts, the skirts, roofs, fittings and bogies
// of frTgvMCar.ts, the paint and the formation here. A power car at each end, the double-deck
// trailers between them on Jacobs bogies, as high as the power cars. Matched to the photographs in
// assets/sncf-tgv-m/ (SOURCES.md). See docs/models/france-trains.md.
//
// Published (fr.wikipedia "Avelia Horizon"): 2.904 m wide, 4.318 m high, 11 bodies 202 m (two
// power cars of about 18 m, the trailers 1 m shorter than the Duplex's 18.7 m), Bo'Bo' power cars
// on 920 mm wheels, 7,760 kW under 25 kV, 320 km/h, 413.5 t.
//
// Heights over the rail; d behind the body's front end (6.02 m behind the tip on the power car, the
// coupling gap behind the joint on a trailer).

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { BODY, CROWN_RISE, drawTgvMNose, JOIN, NOSE_BOGIE, SKIRT_FOOT } from "./frTgvMNose.ts";
import { BOGIE, drawBogie, drawJacobsBogie, type EquipmentEnd, LANDING, LOWER, PANTOGRAPH, powerFittings, SKIRT_W, TRAILER_DOOR, TRAILER_DOOR_Y, trailerFittings, UPPER } from "./frTgvMCar.ts";

const { W, Y, S, C, lean, A } = BODY;
/** Half the skirt's opening round a bogie, the series kit's rule. */
const REACH = BOGIE.half + BOGIE.r + 0.25;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0.07, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[SKIRT_FOOT, JOIN], [C, JOIN]], corner: [[SKIRT_FOOT, 0.5], [C, 0.5]], rows: [SKIRT_FOOT, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.75, 3.6] },
  fittings: (m, n) => drawTgvMNose(m, (d) => n.s.e * (n.s.xTip - d), isOuigo(m) ? "1403" : "1005"),
  // the distant model's nose: the blunt round tip, the one long rising line, the mask over it
  lodBands: [[0, 1.3, "body"], [1.3, 4.15, "mask"], [4.15, 9, "body"]],
  lod: {
    profile: [[SKIRT_FOOT, 0.3], [1.05, 0], [1.3, 0.1], [1.56, 0.58], [2.7, 2.87], [3.69, 4.5], [4.15, 5.45], [C, JOIN]],
    corner: [[SKIRT_FOOT, 0.75], [C, 0.9]], cornerDepth: [[SKIRT_FOOT, 2.4], [1.56, 2.9], [2.7, 2.6], [3.69, 1.4], [4.15, 0.5], [C, 0.02]],
    rows: [SKIRT_FOOT, 1.05, 1.3, 1.56, 2.7, 3.69, 4.15, C],
  },
};

interface TgvMPaint {
  body: string; skirt: string; under: string; roof: string; door: string;
  /** Pale grey facets on the power car's and the trailers' sides, [d, y] corners. */
  facets?: { end: ReadonlyArray<{ mat: string; pts: readonly Pt[] }>; middle: ReadonlyArray<{ mat: string; pts: readonly Pt[] }> };
  /** The trailers' side bands, bottom first. */
  trailer: Array<[number, number, string]>;
  extra: Record<string, string>;
}
const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });

function tgvMLivery(title: string, number: string, p: TgvMPaint, lettering?: NonNullable<ShinkansenLivery["endLettering"]>): ShinkansenLivery {
  return {
    title, number,
    palette: {
      body: c(p.body, 0.32), skirtG: c(p.skirt, 0.45), skirtSeam: c("#4a4e53", 0.6), bib: c(p.under, 0.6), under: c("#26292d", 0.85), roofG: c(p.roof, 0.45), doorPaint: c(p.door, 0.4),
      mask: c("#1a2029", 0.16), apron: c("#1f262f", 0.24), maskSeam: c("#05070a", 0.4), intake: c("#07090b", 0.7),
      cabGlass: pane("#0d1319"), clearPane: pane("#3d4f5e"), cabPane: pane("#2f3b45"), glass: pane("#1b252e", 0.1),
      lampLens: c("#4d5a66", 0.1), lampRim: c("#8d969e", 0.35), lampTail: c("#0b0e12", 0.12), roofLamp: c("#566370", 0.12), lampCore: c("#a9b5c0", 0.15), lampHead: { color: "#f3f6fb", roughness: 0.12, lamp: { role: "head" } },
      seam: c("#9298a0", 0.6), slot: c("#1b1e22", 0.6), brass: c("#b5a47c", 0.4), jointLine: c("#5d6369", 0.6), lettering: c("#17191c"), white: c("#fbfbfa"), carmine: c("#a3173a", 0.4),
      louvre: c("#d9dcde", 0.4), louvreDark: c("#3a3f45", 0.7), wellFloor: c("#33373b", 0.8), cable: c("#24272a", 0.7), screen: c("#6f7880", 0.5), screenBar: c("#8f989f", 0.5), bellows: c("#1f2225", 0.85),
      bogieFrame: c("#33373b", 0.7), axleBox: c("#42474c", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#5f6973", 0.5), brakeDisc: c("#6a655c", 0.6), tread: c("#3f3e3b", 0.5),
      ...Object.fromEntries(Object.entries(p.extra).map(([k, v]) => [k, c(v, 0.35)])),
    },
    bands: p.trailer, endBands: [[0, 0.985, "skirtG"], [0.985, 9, "body"]], roof: "roofG", skirt: "skirtG",
    doors: [[0, 9, "doorPaint"]],
    ...(lettering ? { endLettering: lettering } : {}),
    ...(p.facets ? { sideFields: p.facets } : {}),
    // the distant model's upper deck: its window band over the five big windows
    lodSideFields: { middle: [{ d: [UPPER[0]![0], UPPER[4]![1]], bands: [...p.trailer.filter(([y0]) => y0 < 2.95).map(([y0, y1, mt]): [number, number, string] => [y0, Math.min(y1, 2.95), mt]), [2.95, 3.6, LOD_GLASS], [3.6, 9, p.trailer[p.trailer.length - 1]![2]]] }] },
  };
}

/** SNCF's inOui scheme on the TGV M (1005, 1008, 1011): white, the grey skirts, the black mask, carmine doors and the carmine inOui name, grey facets on the sides. */
const INOUI: TgvMPaint = {
  body: "#e9ebec", skirt: "#7d8288", under: "#565b61", roof: "#d8dbdd", door: "#a3173a",
  trailer: [[0, 0.95, "skirtG"], [0.95, 9, "body"]],
  // photo 1008 from above: the power car's rear end in two greys, their front edges leaning forward to the foot; a facet between the trailers' decks
  facets: {
    end: [{ mat: "facet", pts: [[7.2, 1.0], [9.9, 1.0], [10.75, 3.58], [10.4, 3.58]] }, { mat: "facetDark", pts: [[9.9, 1.0], [11.9, 1.0], [11.9, 3.58], [10.75, 3.58]] }],
    middle: [{ mat: "facetDark", pts: [[4.75, 1.85], [11.95, 1.85], [11.5, 2.86], [4.0, 2.86]] }],
  },
  extra: { facet: "#dcdfe1", facetDark: "#cdd1d5" },
};

/** Ouigo on the TGV M, after the Ouigo Duplex sets (no TGV M in Ouigo colours has run yet): sky blue, the navy skirt, a magenta line between the decks, magenta doors. */
const OUIGO: TgvMPaint = {
  body: "#21a6d8", skirt: "#26367a", under: "#1b2759", roof: "#f4f6f7", door: "#e0115f",
  trailer: [[0, 0.95, "skirtG"], [0.95, 2.35, "body"], [2.35, 2.43, "magenta"], [2.43, 9, "body"]],
  extra: { magenta: "#e0115f" },
};

/** A single door leaf, sliding toward the car's front. */
const DOOR: readonly [number, number, number] = [TRAILER_DOOR[0], TRAILER_DOOR[1], -1];
/** A trailer's length between its end walls. */
const TRAILER = 17.7 - 0.5;
/** The trailers' sides: five big windows on the upper deck, four on the lower under the last four, the door toward the rear, the landing's small window behind it. */
const MIDDLE: SeriesLayout = { doors: [DOOR], windows: LOWER, rows: [LOWER, [...UPPER, LANDING]] };
/**
 * The trailer beside a power car: its windowless equipment section takes the place of the first
 * windows (the real one is 3 m longer than the others; the game's trailers are all 17.7 m).
 */
const BESIDE: SeriesLayout = { doors: [DOOR], windows: LOWER.slice(1), rows: [LOWER.slice(1), [...UPPER.slice(1), LANDING]] };
const turned = (p: readonly Pt[]): Pt[] => p.map((q): Pt => [TRAILER - q[1], TRAILER - q[0]]).reverse();
const BESIDE_REAR: SeriesLayout = { doors: [[TRAILER - DOOR[1], TRAILER - DOOR[0], 1]], windows: turned(LOWER.slice(1)), rows: [turned(LOWER.slice(1)), turned([...UPPER.slice(1), LANDING])] };

const END_SIDES: SeriesLayout = { doors: [], windows: [] };

/** The Ouigo sets carry their own name (`endLettering`) and number. */
const isOuigo = (m: MeshBuilder): boolean => m.materials()["magenta"] !== undefined;
type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
/** A power car's fittings, or a trailer's by the end its equipment section stands at. */
const fittings = (eq: EquipmentEnd, name: boolean): Fittings => (m, _b, X, car) => {
  if (car.end) powerFittings(m, X, car, REACH, !isOuigo(m));
  else trailerFittings(m, X, car, eq, name && !isOuigo(m), REACH);
};

export const TGV_M: ShinkansenSeries = {
  // power car 18.25 m over its coupler (18 m body, fr.wikipedia), trailers 17.7 m joint to joint; 2.904 m wide, 4.318 m high
  endLength: 18.25, midLength: 17.7, W, Y, S, C, lean, B: SKIRT_FOOT, A, arc: BODY.arc, tiltSection: { ...SKIRT_W, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE, endCrown: CROWN_RISE, endCrownStep: 0.3,
  // the double-deck rows: the lower deck's low windows, the upper deck's under the shoulder
  windows: [[1.06, 1.76], [2.94, 3.6]], windowW: 1.8, pitch: 2.18, windowCornerR: 0.13,
  // the single door leaf low toward the trailer's rear end, its tall window
  door: [TRAILER_DOOR_Y[0], TRAILER_DOOR_Y[1], 1.5, 2.5], doorW: 1.1, doorGlassW: 0.42, doorGlassR: 0.08,
  layout: { end: END_SIDES, middle: MIDDLE },
  // the power car has no passenger windows; its crew door without a window is drawn with its fittings
  endSides: { windows: [], doors: [] },
  // Bo'Bo' power car: the wheels 4.2, 7.25, 14.0 and 16.9 m behind the tip; 3.0 m wheelbase, 920 mm wheels
  bogieCentres: 9.73, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half,
  endBogies: [NOSE_BOGIE - JOIN, 15.45 - JOIN], drawBogie, drawJacobsBogie,
  // the pantograph of the trailing power car raised, in the well near its rear end
  endPantograph: "trail", pantographAt: PANTOGRAPH,
  // the trailers on Jacobs bogies, the end ones on their own bogie 2.2 m inside the end beside the power car
  jacobsTrailers: 2.2,
  // the dark bellows close the whole section, a little inside the sides
  jointShroudProfile: [[-1.36, 1.0], [1.36, 1.0], [1.33, 3.6], [1.2, 3.98], [0.82, 4.2], [-0.82, 4.2], [-1.2, 3.98], [-1.33, 3.6]],
  // the number low on the side: ahead of a trailer's door, toward a power car's rear
  numberAt: [3.75, 1.0, 0.09],
  fittings: fittings("none", true),
  middleCarAt: (n, k) => (k === 1 ? { layout: { end: END_SIDES, middle: BESIDE }, fittings: fittings("front", true) } : k === n - 2 ? { layout: { end: END_SIDES, middle: BESIDE_REAR }, fittings: fittings("rear", true), numberAt: [-4.1, 1.0, 0.09] as const } : { fittings: fittings("none", false) }),
  liveries: {
    inoui: tgvMLivery("TGV inOui", "1005", INOUI),
    ouigo: tgvMLivery("Ouigo", "1403", OUIGO, [
      { text: "OUIGO", d: 9.7 - JOIN, y: 2.1, h: 0.5, mat: "white" },
    ]),
  },
  // per car for the kit; the design's game figures are set by tgvMGame
  weight: { end: 62, middle: 32 }, power: 3880, maxspeed: 320,
};

const FIRST_FIGURES = { endWeight: 62, midWeight: 32, power: 3880 };

/**
 * The game's figures (fr.wikipedia): a power car 62 t and 3,880 kW (half the train's 7,760 kW
 * under 25 kV), a trailer 32 t and unpowered; a train two power cars and its trailers (413.5 t for
 * eleven bodies). The series kit counts every car as motored, so its figures are replaced here.
 */
export function tgvMGame(d: ProceduralDesign): ProceduralDesign {
  const g = d.game;
  if (!g) return d;
  const f = FIRST_FIGURES;
  const variants = (g.variants ?? []).map((v) => {
    const p = v.params as Record<string, string>;
    if (p.unit === "middleCar") return { ...v, weight: f.midWeight, power: 0 };
    if (p.unit === "train") {
      const n = Number(p.cars ?? "4");
      return { ...v, weight: 2 * f.endWeight + (n - 2) * f.midWeight, power: 2 * f.power };
    }
    return v;
  });
  return { ...d, game: { ...g, weight: f.endWeight, power: f.power, maxspeed: TGV_M.maxspeed, variants } };
}
