// The JNR OHaFu 33: the third (later second) class coach with a guard's compartment of the OHa 35 series, 606
// built 1939 - 1948 (docs/models/jnr-ohafu33.md). The pre-war car with the round roof is drawn, on the coach kit
// (worldCoaches.ts) with its own layout and drawing (jnrOhafu33Body.ts).
//
// Published: 20,000 mm over the couplers, body 19,500 x 2,805 mm, 4,040 mm high, bogie centres 14,000 mm, TR23
// bogies of 2,450 mm, 860 mm wheels; 80 seats. Along the car: measured on a photograph of OHaFu 33 48 through a
// fitted camera (assets/jnr-ohafu33/SOURCES.md); d = metres from the +X end, the toilet's.

import { buildCoach, buildCoachLod, coachDesign, coachParams, type WorldCoach } from "./worldCoaches.ts";
import { carLodBody, type CarDef } from "./usTransit.ts";
import type { MeshBuilder, MaterialSpec } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { paint } from "./dieselParts.ts";
import type { SliceBody } from "./sliceBody.ts";
import {
  CROWN, DOOR, EAVES, FOOT, GAP, HALF, L, ROW, TR23_BASE,
  cornice, entrance, ohafuEnd, ohafuNumber, ohafuUnderframe, reshapeOhafu, smallMarks, strips, tr23, ventilators, vestibuleDoor,
} from "./jnrOhafu33Body.ts";
import type { Along, Span } from "./traBlueCoachBody.ts";

const c = (hex: string, r = 0.45): MaterialSpec => paint(hex, r);

/** Ten windows a metre wide, one to a bay of facing seats. */
export const OHAFU_WINDOWS: readonly Span[] = Array.from({ length: 10 }, (_, i): Span => [2.75 + i * 1.48, 3.75 + i * 1.48]);
/** The toilet's and washroom's window, the guard's at the other end: narrow, frosted. */
export const OHAFU_SMALL: readonly Span[] = [[1.4, 2.12], [L - 2.02, L - 1.3]];
const DOORS: readonly Span[] = [[0.12, 0.8], [L - 0.8, L - 0.12]];
export const OHAFU_VENTS: readonly number[] = [2.0, 4.2, 6.4, 8.6, 10.8, 13.0, 15.2, 17.4];

const layout = (number: string) => (c0: CarDef): CarDef => ({
  ...c0,
  spec: { ...c0.spec, B: FOOT, A: FOOT + 0.006, Y: FOOT + 0.03, lean: 1 },
  reshape: reshapeOhafu,
  windows: [
    { y: ROW, frame: "sash", spans: OHAFU_WINDOWS },
    { y: ROW, frame: "sash", glass: "frosted", spans: OHAFU_SMALL },
  ],
  doors: { spans: DOORS, y: DOOR, glass: [2.2, 2.78], noStep: true },
  drawDoor: (m, _b, X, s, d0, d1) => { vestibuleDoor(m, X, s, d0, d1); return true; },
  diaphragm: null,
  drawTruck: (m, xc) => tr23(m, xc),
  lettering: [],
  extras: (m, b, X) => fittings(m, b, X, number),
});

function fittings(m: MeshBuilder, b: SliceBody, X: Along, number: string): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      strips(m, b, X, s, OHAFU_WINDOWS);
      m.scope("running number", () => ohafuNumber(m, b, X, s, 10.1, 1.14, number));
      m.scope("marks", () => smallMarks(m, b, X, s));
      for (const near of [true, false]) m.scope(near ? "front entrance" : "rear entrance", () => entrance(m, X, s, near));
    });
  m.scope("cornice", () => cornice(m, X));
  m.scope("roof", () => ventilators(m, X, OHAFU_VENTS));
  m.scope("underframe", () => ohafuUnderframe(m, X));
  for (const e of [1, -1]) m.scope(e > 0 ? "front end wall" : "rear end wall", () => ohafuEnd(m, X, e));
}

const COMMON: Record<string, MaterialSpec> = {
  frosted: c("#dfe6e6", 0.35), letter: c("#eceeea", 0.5), ink: c("#1f2326", 0.6), canvas: c("#5b5750", 0.95), canvasDark: c("#34322f", 0.95),
  sill: c("#2f3033", 0.8), steelDark: c("#36383b", 0.7), lampRed: c("#a3151d", 0.25), edgeGrey: c("#a9adae", 0.45), stepDark: c("#2d2f32", 0.8), pipe: c("#77756f", 0.8),
  vent: c("#33363b", 0.7), ventLid: c("#474b51", 0.65), caseGrey: c("#46484b", 0.75), wheelRim: c("#5a5651", 0.55), wheelDisc: c("#403d3a", 0.7),
};
/** Each livery and the photographed car that wears it. */
const NUMBERS: Record<string, string> = { brown: "33 48", blue: "33 364" };

const spec = (number: string): WorldCoach => ({
  length: L + 2 * GAP, gap: GAP, W: HALF, Y: FOOT + 0.03, S: EAVES, C: CROWN, B: FOOT, A: FOOT + 0.006, rows: [ROW], doorIn: 0.12, doorW: 0.68, door: DOOR,
  bogieCentres: 14.0, wheelR: 0.43, wheelbase: TR23_BASE, coupler: "knuckle", maxspeed: 95,
  types: { ohafu33: { title: "OHaFu 33", windows: 10, windowW: 1.0, number, weight: 32 } },
  liveries: {
    // Grape Brown No. 2, the coaches' colour from 1959, under a canvas roof
    brown: {
      title: "Brown", roof: "roofCanvas", skirt: "side", bands: [[0, 9, "side"]],
      palette: { ...COMMON, side: c("#655150", 0.5), strip: c("#6d5856", 0.5), door: c("#5b4846", 0.5), sash: c("#3c2c29", 0.55), seam: c("#2c1c19", 0.7), sillPale: c("#b9a9a2", 0.5), gutter: c("#534240", 0.55), rim: c("#c9cbc6", 0.5), roofCanvas: c("#847b68", 0.9) },
    },
    // Blue No. 15, for the cars modernised from 1964
    blue: {
      title: "Blue", roof: "roofCanvas", skirt: "side", bands: [[0, 9, "side"]],
      palette: { ...COMMON, side: c("#33516f", 0.45), strip: c("#3a5978", 0.45), door: c("#2e4a66", 0.45), sash: c("#1c324b", 0.5), seam: c("#12283e", 0.7), sillPale: c("#c6ccce", 0.45), gutter: c("#1f4266", 0.5), rim: c("#3a3e42", 0.6), roofCanvas: c("#6e7276", 0.85) },
    },
  },
  details: {},
  layout: layout(number),
  lod: (_b, c0, X) => ({ body: { ...carLodBody({ ...c0, windows: [{ y: ROW, frame: "sash", spans: [[OHAFU_SMALL[0]![0], OHAFU_SMALL[1]![1]]] }] }, X), hw: [[FOOT, HALF - 0.012], [EAVES, HALF], [3.56, 1.03], [CROWN, 0.25]] }, bogieTop: FOOT }),
});

export const OHAFU33: WorldCoach = spec(NUMBERS.brown!);
const ALL_PARAMS: ParamSpec[] = coachParams(OHAFU33);
/** One kind of car: the design offers its liveries only. */
export const OHAFU33_PARAMS: ParamSpec[] = ALL_PARAMS.filter((p) => p.name === "livery");
const numbered = (v?: ParamValues): WorldCoach => spec(NUMBERS[v?.livery ?? "brown"] ?? NUMBERS.brown!);
export const jnrOhafu33 = (v?: ParamValues): MeshBuilder => buildCoach(numbered(v), ALL_PARAMS, v);
export const jnrOhafu33Lod = (v?: ParamValues): MeshBuilder => buildCoachLod(OHAFU33, ALL_PARAMS, v);

export const OHAFU33_DESIGNS: ProceduralDesign[] = [
  { ...coachDesign("proc-vehicle-jnr-ohafu33", "JNR OHaFu 33", OHAFU33, OHAFU33_PARAMS, jnrOhafu33, jnrOhafu33Lod, "jnr-ohafu33"), game: { weight: 32, power: 0, maxspeed: 95, accel: null } },
];
