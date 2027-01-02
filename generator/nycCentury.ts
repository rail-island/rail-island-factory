// The cars of the New York Central's 20th Century Limited of 15 June 1938 (Pullman-Standard, styled by Henry
// Dreyfuss), for its J-3a Hudson (nycHudson.ts): an Imperial sleeper, a Cascade sleeper, the dining car and the
// round-ended Island observation car. Drawn on the coach kit (worldCoaches.ts) with their own layout; the ends,
// trucks, roof and tail in nycCenturyParts.ts. See docs/models/nyc-20th-century-limited.md.
//
// Measured on builder's photographs through a one-dimensional projective map of each side
// (assets/nyc-20th-century-limited/SOURCES.md). d = metres from the body's +X end, the vestibule's (the dining
// room's on the diner); +z the right side.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { paint } from "./dieselParts.ts";
import type { Painter } from "./carbodyKit.ts";
import { buildCoach, buildCoachLod, coachDesign, coachParams, type WorldCoach } from "./worldCoaches.ts";
import type { CarDef } from "./usTransit.ts";
import {
  BAND, BELT, CROWN, EAVES, GAP, HALF, L, SKIRT_FOOT, SKIRT_TOP, STRIPES, TAIL_GAP, TAIL_L, TAIL_SHAPE, TRUCK_BASE, TRUCK_CUT, WHEEL_R,
  endFairing, letterboard, loungeEnd, pullmanTruck, roofAerial, roofGrille, sideVents, underframe,
} from "./nycCenturyParts.ts";

type Span = readonly [number, number];
type Band = readonly [number, number, string];
const c = (hex: string, r = 0.45, metallic = 0): MaterialSpec => (metallic ? { ...paint(hex, r), metallic } : paint(hex, r));

/** The window row: sill and head. */
const ROW: Span = [2.02, 2.81];
/** The side from the skirt up: grey, the dark window band with its two aluminium stripes, grey, a stripe at the belt and the eaves. */
const BANDS: readonly Band[] = [
  [0, BELT[0], "side"], [BELT[0], BELT[1], "silver"], [BELT[1], BAND[0], "side"],
  [BAND[0], STRIPES[0]![0], "band"], [STRIPES[0]![0], STRIPES[0]![1], "silver"], [STRIPES[0]![1], STRIPES[1]![0], "band"],
  [STRIPES[1]![0], STRIPES[1]![1], "silver"], [STRIPES[1]![1], BAND[1], "band"], [BAND[1], EAVES - 0.045, "side"], [EAVES - 0.045, 9, "silver"],
];

interface Car {
  /** Windows on the right and on the left side. */
  right: readonly Span[];
  left: readonly Span[];
  door: Span;
  /** Where the stripes start behind the +X end: the vestibule beyond is plain grey. */
  plain: number;
  board: { text: string; d: number; span: number };
  name: { text: string; d: number };
  /** The small vents in the letterboard. */
  vents: readonly number[];
  trucks: readonly [number, number];
  round?: boolean;
}

const VESTIBULE: Span = [0.25, 1.13];
const TRUCKS = [3.53, L - 3.53] as const;
const CASCADE: readonly Span[] = [[2.33, 2.84], [4.24, 5.28], [6.37, 7.41], [8.52, 9.56], [10.7, 11.74], [12.91, 13.97], [16.36, 17.42], [19.63, 20.7], [22.58, 23.66]];
const DINER: readonly Span[] = [[1.55, 2.6], [3.75, 4.8], [5.27, 6.32], [6.77, 7.82], [8.27, 9.32], [10.65, 11.7], [14.92, 15.5], [16.8, 17.38], [18.3, 18.78], [19.36, 19.9], [20.5, 20.98], [21.6, 21.95]];
const ISLAND: readonly Span[] = [[2.35, 2.95], [3.65, 4.25], [5.35, 6.2], [6.55, 7.4], [8.05, 8.6], [9.4, 10.0], [12.5, 13.45], [13.95, 15.35], [15.95, 16.9], [19.0, 20.1], [21.95, 22.9]];

export const CENTURY_CARS: Readonly<Record<string, Car>> = {
  sleeper: {
    right: [[2.63, 3.25], [3.62, 4.28], [5.65, 6.33], [7.01, 8.07], [8.99, 9.88], [10.24, 11.14], [12.0, 12.88], [13.24, 14.13], [15.04, 16.09], [16.94, 17.98], [18.84, 19.92], [20.57, 21.24], [22.59, 23.27]],
    left: [[2.82, 3.42], [4.55, 5.6], [7.03, 8.08], [9.72, 10.77], [12.2, 13.25], [14.95, 16.0], [16.88, 17.93], [18.83, 19.88], [21.35, 22.4]],
    door: VESTIBULE, plain: 1.35, board: { text: "PULLMAN", d: 12.2, span: 6.7 }, name: { text: "IMPERIAL COURT", d: 12.25 },
    vents: [6.98, 7.74, 14.98, 15.75, 16.9, 17.66], trucks: TRUCKS,
  },
  roomette: {
    right: CASCADE, left: CASCADE, door: VESTIBULE, plain: 1.35,
    board: { text: "PULLMAN", d: 12.3, span: 6.7 }, name: { text: "CASCADE VALLEY", d: 12.3 }, vents: [], trucks: TRUCKS,
  },
  dining: {
    right: DINER, left: DINER, door: [22.3, 23.08], plain: 0.35,
    board: { text: "NEW YORK CENTRAL", d: 12.6, span: 7.6 }, name: { text: "680", d: 12.6 }, vents: [15.2, 17.1, 18.5], trucks: TRUCKS,
  },
  observation: {
    right: ISLAND, left: ISLAND, door: VESTIBULE, plain: 1.35,
    board: { text: "PULLMAN", d: 11.2, span: 6.7 }, name: { text: "MANHATTAN ISLAND", d: 11.1 }, vents: [], trucks: [3.53, 21.3], round: true,
  },
};

function layout(base: CarDef, unit: string): CarDef {
  const car = CENTURY_CARS[unit]!;
  const len = car.round ? TAIL_L : L;
  const repaint = (p: Painter): Painter => (d, y, r) => {
    if (r === "cap") return y < BELT[0] ? "recess" : car.round && d > len / 2 ? p(d, y, "side") : "side";
    const plain = d < car.plain || (!car.round && d > len - 0.35);
    return plain && (r === "side" || r === "lower") ? "side" : p(d, y, r);
  };
  return {
    ...base,
    spec: {
      length: len, W: HALF, Y: BELT[0], S: EAVES, C: CROWN, lean: 0.985, arc: 8, B: SKIRT_FOOT, wl: 1.3, A: SKIRT_TOP, wa: 1.51, edges: [], step: 40, cutRadius: 0.5,
      stations: [car.plain, ...(car.round ? [len - 0.02, len - 0.05, len - 0.1] : [len - 0.35])],
      cuts: car.trucks.map((d): Span => [d - TRUCK_CUT, d + TRUCK_CUT]),
      ...(car.round ? { rear: TAIL_SHAPE, noseStep: 0.15 } : {}),
    },
    // the skirt leans in below its top: where an arch cuts it short it stands on the same slope
    reshape: (b) => ({ ...b, wl: (d) => b.wa(d) - ((1.51 - 1.3) * (b.A(d) - b.B(d))) / (SKIRT_TOP - SKIRT_FOOT) }),
    repaint,
    windows: [
      { y: ROW, spans: car.right, frame: "sash", cornerR: 0.09, onSide: 1 },
      { y: ROW, spans: car.left, frame: "sash", cornerR: 0.09, onSide: -1 },
    ],
    doors: { spans: [car.door], y: [1.16, 3.3], glass: [2.2, 2.98], glassW: 0.5, glassCornerR: 0.08, noStep: true },
    doorBands: [[0, 9, "side"]],
    diaphragm: null, trucks: car.trucks, drawTruck: (m, xc) => pullmanTruck(m, xc), couplerY: 0.88, gap: [GAP, car.round ? TAIL_GAP : GAP],
    // the tail's coupler is the lounge end's own, without the lever the kit puts beside it
    ...(car.round ? { cabEnds: [-1], noCabCoupler: true as const } : {}),
    cabin: [0.1, len - (car.round ? 1.6 : 0.1)],
    lettering: [],
    extras: (m, b, X) => {
      for (const s of [1, -1])
        m.scope(s > 0 ? "right side" : "left side", () => {
          letterboard(m, b, X, s, car.board, car.name);
          if (car.vents.length) m.scope("vents", () => sideVents(m, b, X, s, car.vents));
        });
      m.scope("front fairing", () => endFairing(m, b, X, 1));
      if (car.round) m.scope("lounge end", () => loungeEnd(m, b, X));
      else m.scope("rear fairing", () => endFairing(m, b, X, -1));
      m.scope("roof", () => {
        roofGrille(m, b, X, 0.4, 1.08);
        if (car.round) { roofGrille(m, b, X, 18.9, 19.3); roofAerial(m, X); } else roofGrille(m, b, X, len - 1.2, len - 0.85);
      });
      m.scope("underframe", () => underframe(m, b, X, car.trucks));
    },
  };
}

const PALETTE: Record<string, MaterialSpec> = {
  // the greys of the J-3a's tender (nycHudson.ts), the roof as dark as the photographs show it
  side: c("#8d9296"), band: c("#363b41", 0.5), roofGrey: c("#565b61", 0.6), silver: c("#d3d7da", 0.3, 0.35), sash: c("#858b90", 0.45, 0.2),
  fairing: c("#82878c", 0.6), curtain: c("#c8cac6", 0.8), recess: c("#17181a", 0.9), grille: c("#25282b", 0.8), vent: c("#26292c", 0.8),
  letter: c("#e3e5e6", 0.4), truckFrame: c("#2e3033", 0.75), truckDark: c("#1f2123", 0.8), hub: c("#8b8f92", 0.5, 0.2), box: c("#3a3d40", 0.75),
  sign: c("#e9e6da", 0.5), signInk: c("#1d2026", 0.5), signRib: c("#b9bab4", 0.4), lampRed: c("#a3151d", 0.25), handrail: c("#c9ccce", 0.5, 0.2),
};

const types: WorldCoach["types"] = {
  sleeper: { title: "Sleeper", windows: 13, windowW: 1, number: "", weight: 61 },
  roomette: { title: "Roomette sleeper", windows: 9, windowW: 1, number: "", weight: 60 },
  dining: { title: "Dining car", windows: 12, windowW: 1, number: "", weight: 65 },
  observation: { title: "Observation", windows: 11, windowW: 1, number: "", weight: 61 },
};

export const NYC_CENTURY: WorldCoach = {
  length: L + 2 * GAP, gap: GAP, W: HALF, Y: BELT[0], S: EAVES, C: CROWN, B: SKIRT_FOOT, A: SKIRT_TOP, rows: [ROW], doorIn: 0.25, doorW: 0.88, door: [1.16, 3.3],
  bogieCentres: 18.14, wheelR: WHEEL_R, wheelbase: TRUCK_BASE, coupler: "knuckle", maxspeed: 161,
  types,
  liveries: { century: { title: "1938", roof: "roofGrey", skirt: "side", bands: BANDS, palette: PALETTE } },
  layout: (base, unit) => layout(base, unit),
  // far away: the dark band with one light stripe in it, no panes
  lod: (b) => ({
    body: {
      ...b, windows: [],
      side: [[SKIRT_FOOT, BAND[0], "side"], [BAND[0], STRIPES[0]![0], "band"], [STRIPES[0]![0], STRIPES[1]![1], "silver"], [STRIPES[1]![1], BAND[1], "band"], [BAND[1], EAVES, "side"], [EAVES, CROWN, "roofGrey"]],
    },
    bogieTop: SKIRT_TOP,
  }),
};

export const NYC_CENTURY_PARAMS: ParamSpec[] = coachParams(NYC_CENTURY);
export const nycCentury = (v?: ParamValues): MeshBuilder => buildCoach(NYC_CENTURY, NYC_CENTURY_PARAMS, v);
export const nycCenturyLod = (v?: ParamValues): MeshBuilder => buildCoachLod(NYC_CENTURY, NYC_CENTURY_PARAMS, v);

export const NYC_CENTURY_DESIGNS: ProceduralDesign[] = [
  coachDesign("proc-vehicle-nyc-20th-century-limited", "NYC 20th Century Limited", NYC_CENTURY, NYC_CENTURY_PARAMS, nycCentury, nycCenturyLod, "nyc-20th-century-limited", "us"),
];
