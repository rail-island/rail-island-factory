// Taiwan Railway's blue ordinary coaches with opening windows, today the "Breezy Blue" train between
// Fangliao and Taitung (docs/models/tra-blue-coach.md), on the coach kit (worldCoaches.ts) with their own
// layout and drawing (traBlueCoachBody.ts):
// - 40TPK32200, built by the Integral Coach Factory in Madras in 1971: wide double doors set in from the
//   ends over step wells, a side folded in under a crease, TR-40 bogies. Drawn as 40TPK32202.
// - 35SPK32700, built in Japan in 1970: a hinged door at each corner over folding steps, sixteen wide
//   windows, TR-35 bogies. Drawn as 35SPK32757.
//
// Published for both: 20,000 x 2,865 x 3,953 mm, 40 t and 35 t loaded; 68 and 62 seats; 100 km/h.
// Measured on photographs taken square on to both sides (assets/tra-blue-coach/SOURCES.md), 35.9 px/m
// from the 20 m between the couplings; d = metres from the +X end, the toilet's.

import { buildCoach, buildCoachLod, coachDesign, coachParams, type WorldCoach } from "./worldCoaches.ts";
import { carLodBody, type CarDef } from "./usTransit.ts";
import type { MeshBuilder, MaterialSpec } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { paint } from "./dieselParts.ts";
import type { SliceBody } from "./sliceBody.ts";
import { sideDecal } from "./sliceBody.ts";
import { lodSideBox, type LodPart } from "./lodKit.ts";
import { emblem } from "./traE1000Loco.ts";
import type { Pt } from "./sliceLoft.ts";
import {
  CREASE, CROWN, EAVES, FOOT, GAP, HALF, L, TR35_BASE, TR40_BASE, WELL, WHEEL,
  blueDoor, boardMark, dataMarks, endSteps, endWall, guardMark, gutters, patch, rect, reshapeBlue, roofFittings, runningNumber, stepWell, tr35, tr40, underframe,
  type Along, type DoorSpec, type Span, type Under,
} from "./traBlueCoachBody.ts";

const c = (hex: string, r = 0.45): MaterialSpec => paint(hex, r);
type Band = readonly [number, number, string];

/** The windows' sill and head; the white line under them. */
const ROW: Span = [1.945, 2.685];
const LINE: Span = [1.735, 1.888];
const BANDS: readonly Band[] = [[0, LINE[0], "blue"], [LINE[0], LINE[1], "white"], [LINE[1], 9, "blue"]];

/** One kind of car. */
interface Kind {
  /** The opening windows of both sides, those of the +Z side alone, the fixed ones in rubber beside the doors, the toilet's and the guard's. */
  sash: readonly Span[];
  right: readonly Span[];
  fixed: readonly Span[];
  toilet: Span;
  doors: readonly [Span, Span];
  door: DoorSpec;
  /** The step wells: at the crease d0..d1, at the foot d0..d1. */
  wells: ReadonlyArray<readonly [number, number, number, number]>;
  crease: boolean;
  small: readonly number[];
  large: readonly number[];
  /** The toilet's ventilator on the +Z slope of the roof. */
  filler: number;
  under: Under;
  number: ReadonlyArray<{ text: string; h: number }>;
  brake: string;
  /** The guard's compartment at the -X end: the d of its mark on the line. */
  guard: number | null;
  /** The table of data from the reader's left edge, the brake's name: d on the +Z and on the -Z side. */
  data: readonly [Span, Span];
}

const row = (from: number, n: number, pitch: number, w: number): Span[] => Array.from({ length: n }, (_, i): Span => [from + i * pitch, from + i * pitch + w]);

const TPK32200: Kind = {
  sash: [[2.01, 2.725], [2.865, 3.58], ...row(6.855, 7, 0.848, 0.715), [15.91, 16.625], [16.76, 17.475], [18.46, 19.175]],
  right: [[17.63, 18.345]],
  fixed: [[3.725, 4.455], [5.99, 6.715], [12.79, 13.515], [15.03, 15.765]],
  toilet: [0.33, 1.045],
  doors: [[4.63, 5.83], [13.69, 14.885]],
  door: { y: [CREASE + 0.003, 2.9], glass: [1.94, 2.68], glassW: 0.375, sliding: true },
  wells: [[3.76, 6.56, 3.9, 6.45], [12.92, 15.7, 13.04, 15.56]],
  crease: true,
  small: [0.69, 3.25, 7.2, 12.26, 16.2, 18.75],
  large: [5.22, 9.73, 14.22],
  filler: 0.82,
  under: {
    tank: [7.7, 9.78], drum: [7.2, 9.78], generator: 14.5, brake: [10.5, 11.6], brakeSide: -1,
    cases: [
      { s: 1, d: [11.91, 12.91], y: [0.22, 0.84], z: [0.45, 1.25], lids: 2 }, { s: 1, d: [10.88, 11.66], y: [0.27, 0.84], z: [0.45, 1.25], lids: 1 },
      { s: -1, d: [12.0, 12.88], y: [0.26, 0.84], z: [0.45, 1.25], lids: 1 }, { s: 1, d: [5.03, 5.48], y: [0.13, 0.52], z: [0.1, 0.9], lids: 1 },
      { s: -1, d: [4.98, 5.45], y: [0.13, 0.52], z: [0.1, 0.9], lids: 1 },
    ],
  },
  number: [{ text: "40TPK", h: 0.058 }, { text: "32202", h: 0.115 }, { text: "T", h: 0.058 }],
  brake: "EV",
  guard: 18.8,
  data: [[0.52, 19.2], [18.72, 0.32]],
};

const SPK32700: Kind = {
  sash: row(3.04, 16, 0.953, 0.805),
  right: [], fixed: [],
  toilet: [1.42, 2.2],
  doors: [[0.12, 0.89], [18.6, 19.38]],
  door: { y: [1.15, 3.02], glass: [2.03, 2.88], glassW: 0.46, sliding: false },
  wells: [], crease: false,
  small: [3.08, 4.97, 6.86, 8.75, 10.64, 12.53, 14.42, 16.33, 18.25],
  large: [],
  filler: 1.7,
  under: {
    tank: [10.54, 12.6], drum: [10.54, 13.05], generator: 14.65, brake: [6.9, 8.2], brakeSide: -1,
    cases: [
      { s: -1, d: [6.06, 6.87], y: [0.24, 0.86], z: [0.45, 1.25], lids: 1 }, { s: -1, d: [13.3, 14.3], y: [0.24, 0.84], z: [0.45, 1.25], lids: 2 },
      { s: 1, d: [13.3, 14.27], y: [0.2, 0.84], z: [0.45, 1.25], lids: 2 }, { s: 1, d: [5.9, 6.95], y: [0.35, 0.8], z: [0.7, 1.2], lids: 1 },
      { s: -1, d: [5.03, 5.64], y: [0.27, 0.84], z: [0.1, 1.15], lids: 1 }, { s: 1, d: [5.03, 5.62], y: [0.27, 0.84], z: [0.1, 1.15], lids: 1 },
    ],
  },
  number: [{ text: "35SPK", h: 0.058 }, { text: "32757", h: 0.115 }, { text: "T", h: 0.058 }],
  brake: "AV",
  guard: null,
  data: [[1.36, 18.45], [18.05, 1.05]],
};

const KINDS: Record<string, Kind> = { tpk32200: TPK32200, spk32700: SPK32700 };

function layout(c0: CarDef, unit: string): CarDef {
  const k = KINDS[unit]!;
  const rounded = { y: ROW, frame: "white", cornerR: 0.06 };
  return {
    ...c0,
    spec: { ...c0.spec, B: FOOT, A: FOOT + 0.006, Y: k.crease ? CREASE : FOOT + 0.03, lean: 0.996 },
    reshape: (b) => reshapeBlue(b, k.crease),
    windows: [
      { ...rounded, spans: k.sash },
      ...(k.right.length ? [{ ...rounded, spans: k.right, onSide: 1 }] : []),
      ...(k.fixed.length ? [{ y: [ROW[0] - 0.02, ROW[1]] as const, frame: "rubber", cornerR: 0.1, spans: k.fixed }] : []),
      { ...rounded, cornerR: 0.1, spans: [k.toilet] },
    ],
    doors: { spans: k.doors, y: k.door.y, glass: k.door.glass, noStep: true },
    drawDoor: (m, _b, X, s, d0, d1) => { blueDoor(m, X, s, d0, d1, k.door, BANDS); return true; },
    diaphragm: null,
    drawTruck: (m, xc) => (k.crease ? tr40(m, xc) : tr35(m, xc)),
    lettering: [],
    extras: (m, b, X) => fittings(m, b, X, k),
  };
}

const EMBLEM = emblem(0.21);

function fittings(m: MeshBuilder, b: SliceBody, X: Along, k: Kind): void {
  for (const s of [1, -1]) {
    const i = s > 0 ? 0 : 1;
    m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("step wells", () => k.wells.forEach((w, n) => stepWell(m, X, s, k.doors[n]!, w, "blue")));
      if (!k.crease)
        m.scope("folding steps", () => k.doors.forEach((d) => endSteps(m, X, s, d)));
      if (!k.crease)
        m.scope("seat signs", () => {
          for (const d of [1.13, 18.36]) {
            for (const y of [1.96, 2.03]) patch(m, b, X, s, "white", rect(d - 0.09, d + 0.03, y, y + 0.04), 0.004);
          }
        });
      if (!k.crease)
        m.scope("grab rails", () => {
          for (const [d0, d1] of k.doors) for (const d of [d0 - 0.05, d1 + 0.05]) {
            m.rod("edgeGrey", [X(d), 1.45, s * (HALF + 0.035)], [X(d), 2.25, s * (HALF + 0.035)], 0.012, 5);
            for (const y of [1.45, 2.25]) m.rod("edgeGrey", [X(d), y, s * (HALF - 0.01)], [X(d), y, s * (HALF + 0.045)], 0.012, 5);
          }
        });
      // the toilet window: frosted white below its rail
      m.scope("toilet window", () => {
        const [a, e] = k.toilet;
        patch(m, b, X, s, "frosted", rect(a + 0.05, e - 0.05, ROW[0] + 0.055, 2.42), 0.0145);
        patch(m, b, X, s, "white", rect(a + 0.05, e - 0.05, 2.42, 2.455), 0.0165);
      });
      m.scope("emblem", () => sideDecal(m, b, X, s, "white", EMBLEM.map(([u, v]): Pt => [9.75 - s * u, 1.485 + v]), 0.004));
      m.scope("running number", () => runningNumber(m, b, X, s, 9.75, 1.14, k.number, "white"));
      m.scope("destination board", () => boardMark(m, b, X, s, 9.75));
      m.scope("data", () => dataMarks(m, b, X, s, k.data[i]![0], k.data[i]![1], k.data[i]![1] + (s > 0 ? -1.3 : 1.3), k.brake, "white"));
      if (k.guard !== null) m.scope("guard's mark", () => guardMark(m, b, X, s, k.guard!, "ink"));
      // the door lamp over the windows
      m.scope("door lamp", () => {
        const g = Array.from({ length: 8 }, (_, n): Pt => [10.17 + 0.05 * Math.cos((n * Math.PI) / 4), 2.84 + 0.05 * Math.sin((n * Math.PI) / 4)]);
        patch(m, b, X, s, "white", g, 0.004);
        patch(m, b, X, s, "lampRed", g.map(([d, y]): Pt => [10.17 + (d - 10.17) * 0.55, 2.84 + (y - 2.84) * 0.55]), 0.0065);
      });
    });
  }
  m.scope("gutters", () => gutters(m, X, "blue"));
  m.scope("roof", () => roofFittings(m, X, k.small, k.large, k.filler));
  m.scope("underframe", () => underframe(m, X, k.under));
  for (const e of [1, -1]) m.scope(e > 0 ? "front gangway" : "rear gangway", () => endWall(m, X, e, "blue"));
}

/** The distant model: the arched roof, the step wells, the ventilators as one low ridge. */
function lod(c0: CarDef, X: Along): ReturnType<NonNullable<WorldCoach["lod"]>> {
  const wide = c0.doors.spans[0]![0] > 2;
  const k = wide ? TPK32200 : SPK32700;
  const body = carLodBody({ ...c0, windows: [{ y: ROW, frame: "white", spans: [[k.sash[0]![0], k.sash[k.sash.length - 1]![1]]] }] }, X);
  const parts: LodPart[] = [{
    draw: (m: MeshBuilder) => m.scope("body", () => {
      for (const [t0, t1, f0, f1] of k.wells)
        for (const s of [1, -1]) {
          const [z0, z1] = s > 0 ? [HALF - 0.3, HALF - 0.01] : [-HALF + 0.01, -HALF + 0.3];
          const sec: Pt[] = [[X(f0), WELL], [X(t0), CREASE], [X(t1), CREASE], [X(f1), WELL]];
          lodSideBox(m, "blue", sec, z0!, z1!);
        }
    }),
  }];
  return { body: { ...body, hw: [[FOOT, HALF - 0.03], [CREASE, HALF], [EAVES, HALF], [CROWN, 0.45]] }, bogieTop: FOOT, parts };
}

export const TRA_BLUE: WorldCoach = {
  length: L + 2 * GAP, gap: GAP, W: HALF, Y: CREASE, S: EAVES, C: CROWN, B: FOOT, A: FOOT + 0.006, rows: [ROW], doorIn: 0.12, doorW: 0.77, door: [1.15, 3.02],
  bogieCentres: 14.0, wheelR: WHEEL, wheelbase: Math.min(TR40_BASE, TR35_BASE), coupler: "knuckle", maxspeed: 100,
  types: {
    tpk32200: { title: "TPK32200", windows: 13, windowW: 0.715, number: "40TPK32202", weight: 33.6 },
    spk32700: { title: "SPK32700", windows: 16, windowW: 0.805, number: "35SPK32757", weight: 29.6 },
  },
  liveries: {
    // the first blue, as the Breezy Blue cars were repainted in 2021: a white line under the windows, white window frames, a grey roof
    breezyBlue: {
      title: "Breezy Blue",
      palette: {
        blue: c("#23688f", 0.4), white: c("#f2f3f1", 0.4), roofGrey: c("#a3a4a8", 0.6), gutter: c("#d6d8d8", 0.5), seam: c("#17384a", 0.7), frosted: c("#e6ebeb", 0.35), plateWhite: c("#e9eae7", 0.5), ink: c("#26313a", 0.6),
        plate: c("#24526e", 0.6), canvas: c("#a58259", 0.9), canvasDark: c("#6f5437", 0.95), lampRim: c("#c4262c", 0.45), sill: c("#56585b", 0.75), steelDark: c("#3a3c3f", 0.7), cockRed: c("#c0302b"), edgeGrey: c("#a9adae", 0.45), stepDark: c("#2d2f32", 0.8), tread: c("#5b4a3e", 0.85),
        vent: c("#b4b6b9", 0.5), ventDark: c("#2c2e31", 0.85), caseGrey: c("#4a4d51", 0.7), bogieGrey: c("#46453f", 0.75), wheelRim: c("#5a5651", 0.55), wheelDisc: c("#403d3a", 0.7),
      },
      bands: BANDS, roof: "roofGrey", skirt: "blue", ends: { bands: BANDS, cap: "blue" },
    },
  },
  details: {},
  layout,
  lod: (_b, c0, X) => lod(c0, X),
};

export const TRA_BLUE_PARAMS: ParamSpec[] = coachParams(TRA_BLUE);
export const traBlueCoach = (v?: ParamValues): MeshBuilder => buildCoach(TRA_BLUE, TRA_BLUE_PARAMS, v);
export const traBlueCoachLod = (v?: ParamValues): MeshBuilder => buildCoachLod(TRA_BLUE, TRA_BLUE_PARAMS, v);

export const TRA_BLUE_DESIGNS: ProceduralDesign[] = [
  coachDesign("proc-vehicle-tra-blue-coach", "TRA blue coach", TRA_BLUE, TRA_BLUE_PARAMS, traBlueCoach, traBlueCoachLod, "tra-blue-coach"),
];
