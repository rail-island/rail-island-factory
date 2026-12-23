// The CD 470, the Studenka double-deck electric unit of 1991 (two prototype
// sets, in service until 2009): one design `veh-cd-470` whose `unit` picks the
// single-deck 470 motor car with its cab (default), the 070 double-deck
// trailer, both in the dark green and yellow of the first set, 470 001/002, or
// the full train (`cars` 2 .. 8: a motor car at each end, the rear one turned,
// trailers between; `cd470Train`).
//
// Began as a transfer of the native vlakosimdb XML and BMPs in assets/cd-470/native (db/train/emu/cd 470/
// cd_470 and cd_070), which still give the sections, the trailer's layout, the pantographs' and bogies'
// places and the colour bands; the cab end (cd470Face.ts) and the sides, roofs and running gear
// (cd470Body.ts) are measured on photographs. The length is scaled to the published 132 m of the five-car
// set (26.4 m a car against the XML's 24.5 m); heights and widths are the XML's. Every car faces +X: the
// motor car's cab is its +X end. See docs/models/czech-emus-classic.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { articulate } from "./tramKit.ts";
import type { LodPart, LodSections } from "./lodKit.ts";
import { shiftBody, turnBody, type UnitBody } from "./lodUnits.ts";
import type { GameProperties } from "./design.ts";
import { Coach, type Box, type Opening, type Pt, type Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, roofPart, shifted, sideGlass } from "./lodUnits.ts";
import { EMU_CATALOG, enumParam, pantograph, tractionNumber } from "./emuParts.ts";
import { bOf, CLASSIC_PALETTE, gangwayEnd, sb, toB, type CarFrame, type PxBox } from "./emuClassicKit.ts";
import { cab470, FIELD_470, JOIN_470 } from "./cd470Face.ts";
import { bogie470, csdEmblem, DOORS_470, flank, ladder, motorRoof, motorSide, trailerRoof, underframe, windows470 } from "./cd470Body.ts";

/** The published 132 m of the five-car set over the XML's 5 x 24.5 m. */
export const K_X = 132 / (5 * 24.5);

export type Unit470 = "motorCar" | "trailer";

/** The full train's vehicle counts: two motor cars and 0 .. 3 trailers, up to the prototype's five cars; four by default. */
export const CD470_MIN_CARS = 2;
export const CD470_MAX_CARS = 5;
export const CD470_DEFAULT_CARS = 4;

export const CD470_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    motorCar: "Motor car",
    trailer: "Trailer",
    train: "Full train",
  }),
  {
    ...enumParam("cars", "Cars", Object.fromEntries(Array.from({ length: CD470_MAX_CARS - CD470_MIN_CARS + 1 }, (_, i) => [String(i + CD470_MIN_CARS), `${i + CD470_MIN_CARS} cars`]))),
    default: String(CD470_DEFAULT_CARS),
    when: { name: "unit", values: ["train"] },
  },
];

/** The green set 470 001/002 (photographed at Ostrava-Svinov in 1991) and its first trailer. */
export const NUMBERS_470: Record<Unit470, string> = { motorCar: tractionNumber("470", "001"), trailer: tractionNumber("070", "001") };

const PALETTE: Record<string, MaterialSpec> = {
  ...CLASSIC_PALETTE,
  // the green set's paint, from its colour photograph of 2010 with the haze and fading taken off
  green: { color: "#3a694b", roughness: 0.5 },
  darkGreen: { color: "#366347", roughness: 0.55 },
  yellow: { color: "#e6c62e", roughness: 0.5 },
  seamGreen: { color: "#1f3a2a", roughness: 0.8 },
  seamYellow: { color: "#a88f22", roughness: 0.8 },
  pocketYellow: { color: "#b89e25", roughness: 0.7 },
  screenFrame: { color: "#e9eae6", roughness: 0.45 },
  lip: { color: "#b9bbb6", metallic: 0.2, roughness: 0.5 },
  skirt: { color: "#a8a691", roughness: 0.7 },
  underSkirt: { color: "#4c4d45", roughness: 0.85 },
  roofGrey: { color: "#75716a", roughness: 0.75 },
  roofRib: { color: "#5f5c56", roughness: 0.8 },
  roofFrame: { color: "#a9a796", roughness: 0.6 },
  doorRed: { color: "#c33a2b", roughness: 0.5 },
  frame: { color: "#c9ccc8", metallic: 0.1, roughness: 0.45 },
  logoRed: { color: "#c0281c", roughness: 0.5 },
  mirror: { color: "#e4e4de", roughness: 0.5 },
  lampClear: { color: "#b9beb9", roughness: 0.25 },
  bufferPlate: { color: "#5b5a56", metallic: 0.2, roughness: 0.6 },
  couplingSteel: { color: "#6a6862", metallic: 0.3, roughness: 0.55 },
  ploughOlive: { color: "#7a7860", roughness: 0.75 },
  ploughYellow: { color: "#c9b437", roughness: 0.7 },
  ploughGrey: { color: "#a3a193", roughness: 0.7 },
  stepYellow: { color: "#c9b437", roughness: 0.7 },
  bogieFrame: { color: "#3b3933", roughness: 0.8 },
  bogieLight: { color: "#67634f", roughness: 0.75 },
};

interface Car {
  F: CarFrame;
  rear: number;
  front: number;
}
const CARS: Record<Unit470, Car> = {
  // buffers at source x 0 (the cab) and 24.5 (the inner end); walls at 0.2 .. 24.3
  motorCar: { F: { srcEnd: 24.3, kx: K_X, H: 6 }, rear: -0.2 * K_X, front: 24.3 * K_X },
  trailer: { F: { srcEnd: 24.3, kx: K_X, H: 5 }, rear: -0.2 * K_X, front: 24.3 * K_X },
};
export const length470 = (unit: Unit470): number => CARS[unit].front - CARS[unit].rear;

/** The motor car's section (XML alongx): walls to 3.3 m, the cant leaning in to the gutter, the roof's flat arch to 4.1 m (photographs). */
const HALF_470: Pt[] = [[1.3, 0.3], [1.5, 0.5], [1.5, 3.3], [1.4, 3.78], [1.3, 3.88], [1.1, 3.98], [0.75, 4.05], [0.3, 4.1]];
const SECTION_470: Pt[] = [...HALF_470, ...HALF_470.map(([z, y]): Pt => [-z, y]).reverse()];
/** The distant model's section, without the finer steps of the roof. */
const FAR_470: Pt[] = [[-1.5, 0.3], [1.5, 0.3], [1.5, 3.3], [1.4, 3.78], [0.9, 4.1], [-0.9, 4.1], [-1.4, 3.78], [-1.5, 3.3]];
/** The trailer's double-deck section: the upper wall leaning in from 3.8 m to the 4.7 m roof. */
const SECTION_070: Pt[] = [[-1.3, 0.3], [1.3, 0.3], [1.5, 0.5], [1.5, 3.3], [1.4, 3.8], [0.8, 4.6], [0.6, 4.7], [-0.6, 4.7], [-0.8, 4.6], [-1.4, 3.8], [-1.5, 3.3], [-1.5, 0.5]];

/** The distant cab: the windscreen raked from source x 0.32 at the fold to 0.5 at 3.6 m; the face below leaning back under it. */
const upperAt = (y: number): Pt => [0.32 + (0.18 * (y - 1.8)) / 1.8, y];
const lowerAt = (y: number): Pt => [0.42 - (0.1 * (y - 0.9)) / 0.9, y];
const CAB_PLAN: Pt[] = [[0.32, 1.0], [0.44, 1.38], [0.56, 1.5], [1.1, 1.5]];

/** A car of the CD 470 set, or the full train. */
export function cd470(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD470_PARAMS, params);
  if (p.unit === "train") return train470(Number(p.cars));
  const unit = p.unit as Unit470;
  return unit === "motorCar" ? motorCar() : trailer();
}

/** The motor car's body behind the cab's moulding (cd470Face.ts). */
function motorVolume(): Volume {
  const F = CARS.motorCar.F, x0 = JOIN_470 / K_X;
  return {
    name: "body",
    section: SECTION_470,
    plan: toB(F, [[x0, 1.5], [24.3, 1.5]]),
    bottom: toB(F, [[x0, 0.9], [5.6, 0.9], [6.44, 0.3], [18.2, 0.3], [18.95, 0.9], [24.3, 0.9]]),
    bands: [[0.3, 0.9, "skirt"], [0.9, 2.7, "green"], [2.7, 3.3, "yellow"], [3.3, 4.1, "darkGreen"]],
    endPaint: "green",
  };
}

/** The distant motor car's volumes: the body, the cab above the windscreen's foot and the face below it. */
function farVolumes(): { body: Volume; upper: Volume; lower: Volume } {
  const F = CARS.motorCar.F;
  const body: Volume = {
    name: "body",
    section: FAR_470,
    plan: toB(F, [[1.1, 1.5], [24.3, 1.5]]),
    bottom: toB(F, [[1.1, 0.9], [5.6, 0.9], [6.44, 0.3], [18.2, 0.3], [18.95, 0.9], [24.3, 0.9]]),
    bands: [[0.3, 0.9, "skirt"], [0.9, 2.7, "green"], [2.7, 3.3, "yellow"], [3.3, 4.1, "darkGreen"]],
    endPaint: "green",
  };
  const upper: Volume = {
    name: "cab",
    section: FAR_470,
    plan: toB(F, CAB_PLAN),
    top: toB(F, [upperAt(1.8), upperAt(2.24), upperAt(3.6), [0.62, 3.9], [0.7, 4.1], [1.1, 4.1]]),
    bottom: toB(F, [[0.32, 1.8], [1.1, 1.8]]),
    bands: [[1.8, FIELD_470[1], "yellow"], [FIELD_470[1], 4.1, "green"]],
  };
  const lower: Volume = {
    name: "lower front",
    section: FAR_470,
    plan: toB(F, CAB_PLAN),
    top: toB(F, [[0.32, 1.8], [1.1, 1.8]]),
    bottom: toB(F, [lowerAt(1.8), lowerAt(1.4), lowerAt(0.9), [1.1, 0.9]]),
    bands: [[0.9, FIELD_470[0], "green"], [FIELD_470[0], 1.8, "yellow"]],
  };
  return { body, upper, lower };
}

/** The trailer's double-deck body. */
function trailerVolume(): Volume {
  const F = CARS.trailer.F;
  return {
    name: "body",
    section: SECTION_070,
    plan: toB(F, [[0.2, 1.5], [24.3, 1.5]]),
    bottom: toB(F, [[0.2, 0.9], [5.0, 0.9], [5.6, 0.3], [18.9, 0.3], [19.5, 0.9], [24.3, 0.9]]),
    bands: [[0.3, 0.9, "skirt"], [0.9, 2.7, "green"], [2.7, 3.3, "yellow"], [3.3, 4.2, "darkGreen"], [4.2, 4.7, "roofGrey"]],
    endPaint: "green",
  };
}

/** The trailer's upper, lower and end windows (native boxes; the upper ones reach over the wall's fold), and its narrow end windows. */
const UPPER_070: PxBox[] = Array.from({ length: 9 }, (_, i): PxBox => [56 + 15 * i, 7, 69 + 15 * i, 16.6]);
const LOWER_070: PxBox[] = Array.from({ length: 7 }, (_, i): PxBox => [71.2 + 15 * i, 26, 83.6 + 15 * i, 37]);
const END_070: PxBox[] = [[8, 19, 20, 30], [23.5, 19, 35.5, 30], [38.8, 19, 43.6, 30], [201.4, 19, 206.2, 30], [209.5, 19, 221.5, 30], [225, 19, 237, 30]];

/** The passenger doors of the trailer: the door box and its leaves' windows (native boxes). */
const DOORS_070: Array<[PxBox, PxBox[]]> = ([54, 176] as number[]).map((x): [PxBox, PxBox[]] => [[x, 23, x + 15, 45], [[x + 2, 26.5, x + 5.8, 38], [x + 9.2, 26.5, x + 13, 38]]]);

/** The doorways of `doors` on both sides (`Volume.openings`), so an open door shows the interior (doors.ts). */
function doorways(c: Coach, doors: Array<[PxBox, PxBox[]]>, box: (b: PxBox) => Box): Opening[] {
  return [1, -1].flatMap((s) => doors.map(([d]) => c.doorOpening(s, box(d), 0.03)));
}

/** A passenger door: two sliding plug leaves, a window riding on each (doors.ts). */
function passengerDoor(c: Coach, body: Volume, s: number, b: Box, glass: Box[]): void {
  c.door(body, s, b, "doorRed", {
    seam: 0.03,
    opens: { kind: "plug", leaves: 2 },
    leafWork: (clip) => {
      for (const g of glass) {
        const w = clip(g);
        if (w) c.window(body, s, w, { frame: "rubber", fw: 0.03, round: 0.09, depth: 0.02 });
      }
    },
  });
}

/** A side window in its light frame with the bar of its drop light; a narrow one plain in rubber. */
function sideWindow(c: Coach, body: Volume, s: number, b: Box, bar?: number): void {
  const narrow = b.x1 - b.x0 < 0.8;
  c.window(body, s, b, { frame: narrow && bar === undefined ? "rubber" : "frame", fw: 0.045, ...(bar === undefined || narrow ? { round: 0.08 } : { sash: bar }) });
}

/** The motor car, into its own builder or into `into` (a car of the full train: no gangway frame at its inner end). */
function motorCar(into?: MeshBuilder): MeshBuilder {
  const car = CARS.motorCar;
  const F = car.F;
  const c = new Coach(PALETTE, (car.front + car.rear) / 2, into);
  const m = c.m;
  const box = (b: PxBox) => sb(F, b);
  const X = (x: number) => c.X(bOf(F, x));
  const body = motorVolume();
  body.openings = doorways(c, DOORS_470, box);
  m.scope("body", () => {
    c.volume(body);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        motorSide(flank(c, body, F, s), NUMBERS_470.motorCar);
        m.scope("windows", () => {
          windows470(s).forEach((b, i) => m.scope(`window ${i + 1}`, () => {
            const w = box(b);
            sideWindow(c, body, s, w, i === 0 ? 0 : i === 6 ? undefined : w.y0 + (i === 7 ? 0.43 : 0.5));
          }));
        });
        m.scope("doors", () =>
          DOORS_470.forEach(([d, glass], i) =>
            m.scope(`door ${i + 1}`, () => passengerDoor(c, body, s, box(d), glass.map(box))),
          ),
        );
      });
  });
  m.scope("cab", () => cab470(m, X(0), NUMBERS_470.motorCar));
  m.scope("rear end", () => gangwayEnd(c, body, { wall: 0, e: -1, face: 0.2 * K_X, door: { x0: -0.6, x1: 0.6, y0: 1.4, y1: 3.3 }, doorPaint: "green", couplerY: 1.0, buffers: { y: 1.0, head: "rect" }, ...(into ? { frame: false } : {}) }));
  m.scope("roof equipment", () => {
    motorRoof(m, X);
    m.scope("pantographs", () => {
      // where z_both draws them (the XML pant1 inlines stand at their ends, 3.7 and 21.2 m): over the cab bogie folded, over the inner one raised; the knee toward the cab
      m.scope("pantograph 1", () => pantograph(m, { x: X(2.8), roof: 4.16, hinge: -1, raised: false }));
      m.scope("pantograph 2", () => pantograph(m, { x: X(20.4), roof: 4.16, hinge: -1, raised: true }));
    });
  });
  m.scope("running gear", () => {
    [3.55, 20.95].forEach((x, i) => m.scope(`bogie ${i + 1}`, () => bogie470(c, X(x), 0.5, true)));
    m.scope("underframe", () => underframe(c, F, [{ x0: 22.75, x1: 23.5, y0: 0.5, mat: "bogieFrame", z: 1.3 }, { x0: 23.62, x1: 24.2, y0: 0.6, mat: "underframe", z: 1.24 }, { x0: 5.25, x1: 5.55, y0: 0.5, mat: "bogieLight", z: 1.3 }]));
    m.scope("ladders", () => { for (const s of [1, -1]) ladder(m, X(1.56), s); });
  });
  return m;
}

/** The trailer, into its own builder or into `into` (a car of the full train: no gangway frames). */
function trailer(into?: MeshBuilder): MeshBuilder {
  const car = CARS.trailer;
  const F = car.F;
  const c = new Coach(PALETTE, (car.front + car.rear) / 2, into);
  const m = c.m;
  const box = (b: PxBox) => sb(F, b);
  const body = trailerVolume();
  body.openings = doorways(c, DOORS_070, box);
  m.scope("body", () => {
    c.volume(body);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("upper windows", () => {
          UPPER_070.forEach((b, i) => m.scope(`window ${i + 1}`, () => sideWindow(c, body, s, box(b), 3.765)));
        });
        m.scope("lower windows", () => {
          LOWER_070.forEach((b, i) => m.scope(`window ${i + 1}`, () => sideWindow(c, body, s, box(b), 1.8)));
        });
        m.scope("end windows", () =>
          END_070.forEach((b, i) => m.scope(`window ${i + 1}`, () => sideWindow(c, body, s, box(b), b[2] - b[0] < 8 ? undefined : 2.5))),
        );
        m.scope("door rails", () => { for (const [d] of DOORS_070) c.sidePanel(body, "seam", s, box([d[0] - 0.5, 22.3, d[2] + 0.5, 22.7]), 0.02, 0.03); });
        m.scope("doors", () =>
          DOORS_070.forEach(([d, glass], i) =>
            m.scope(`door ${i + 1}`, () => passengerDoor(c, body, s, box(d), glass.map(box))),
          ),
        );
        m.scope("emblem", () => csdEmblem(flank(c, body, F, s), "logoRed", s < 0 ? 7.8 : 16.24, 3.0, 0.38));
        m.scope("running number", () => {
          c.numeral(body, s, NUMBERS_470.trailer, bOf(F, 12.5), 0.63, 0.15, 0.006, "letteringDark");
        });
      });
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () =>
      gangwayEnd(c, body, { wall: e > 0 ? bOf(F, 0.2) : 0, e, face: 0.2 * K_X, door: { x0: -0.6, x1: 0.6, y0: 1.4, y1: 3.3 }, doorPaint: "green", couplerY: 1.0, buffers: { y: 1.0, head: "rect" }, ...(into ? { frame: false } : {}) }),
    );
  m.scope("roof equipment", () => trailerRoof(m, (x) => c.X(bOf(F, x)), SECTION_070));
  m.scope("running gear", () => {
    [3.05, 21.45].forEach((x, i) => m.scope(`bogie ${i + 1}`, () => bogie470(c, c.X(bOf(F, x)), 0.45, false)));
    m.scope("underframe", () => underframe(c, F, [{ x0: 0.35, x1: 1.0, y0: 0.55, mat: "underframe", z: 1.24 }, { x0: 23.5, x1: 24.15, y0: 0.55, mat: "underframe", z: 1.24 }, { x0: 4.65, x1: 4.95, y0: 0.5, mat: "bogieLight", z: 1.3 }, { x0: 19.55, x1: 19.85, y0: 0.5, mat: "bogieLight", z: 1.3 }]));
  });
  return m;
}

/**
 * A car of the 470 for distant views (lodUnits.ts): the motor car's raked cab
 * with its windscreen and paint, the trailer's double-deck section with both
 * window rows, the bands, the bogies and the motor car's raised roof over its
 * inner end (no pantograph).
 */
export function cd470Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD470_PARAMS, params);
  if (p.unit === "train") return train470Lod(Number(p.cars));
  const { body, parts } = lodCar(p.unit as Unit470);
  return fitUnit({ palette: PALETTE, bodies: [body], parts }, 100);
}

/**
 * A car's distant body (lone-car coordinates) and its parts; in the train
 * (`slot`, `section`) the parts are placed by `T` from lone-car x to the
 * train's and the inner ends are hidden. No pantograph is drawn from afar.
 */
function lodCar(unit: Unit470, train?: { T: (x: number) => number; section: number }): { body: UnitBody; parts: LodPart[] } {
  const car = CARS[unit];
  const F = car.F;
  const centre = (car.front + car.rear) / 2;
  const T = train?.T ?? ((x: number) => x);
  const sec = train ? [train.section] as const : ([] as const);
  const X = (x: number) => bOf(F, x) - centre;
  const place = (v: Volume) => ({ v, X: (b: number) => b - centre });
  const glass = (boxes: PxBox[], rows = 1) => sideGlass(shifted(boxes.map((b) => sb(F, b)), centre), 0.6, rows);
  if (unit === "trailer") {
    const body = coachBody([place(trailerVolume())], { y0: 0.9, windows: glass([...UPPER_070, ...LOWER_070, ...END_070], 2) });
    return { body, parts: bogieParts([[T(X(3.05)), 1.85, ...sec], [T(X(21.45)), 1.85, ...sec]], 0.9) };
  }
  const { body, upper, lower } = farVolumes();
  const shell = coachBody([place(body), place(upper), place(lower)], {
    y0: 0.9, main: 0, windows: glass(windows470(1)), frontWindows: [{ u: [-0.97, 0.97], y: [2.45, 3.54], mat: LOD_GLASS }],
  });
  return {
    body: shell,
    parts: [
      ...bogieParts([[T(X(3.55)), 1.9, ...sec], [T(X(20.95)), 1.9, ...sec]], 0.9),
      // the raised roof over the inner end: given up before a colour band
      { ...roofPart("roofGrey", T(X(24.27)), T(X(21.7)), 1.17, 0.6, 4.1, 4.7, train?.section), optional: 45 },
      roofPart("roofGrey", T(X(7.6)), T(X(5.8)), 0.4, 0.4, 4.1, 4.4, train?.section),
    ],
  };
}

// --- the full train ---------------------------------------------------------------------------

/** One vehicle of the train: its span lo..hi over its coupling planes (model x) and whether it is turned. */
export interface Slot470 {
  car: Unit470;
  lo: number;
  hi: number;
  turned: boolean;
}

/**
 * The vehicles of a train of `n` (2 .. 8), front first: a motor car at each
 * end, the rear one turned (its cab facing -X), and n - 2 trailers between
 * them (the prototype's five-car set 470 + 3 x 070 + 470). Each with its span
 * over its coupling planes, the train centred on x = 0.
 */
export function cd470Train(n: number): Slot470[] {
  if (!Number.isInteger(n) || n < CD470_MIN_CARS || n > CD470_MAX_CARS) throw new Error(`CD 470: no ${n}-car train`);
  const cars: Unit470[] = ["motorCar", ...Array.from({ length: n - 2 }, (): Unit470 => "trailer"), "motorCar"];
  let hi = cars.reduce((t, car) => t + length470(car), 0) / 2;
  return cars.map((car, i) => {
    const lo = hi - length470(car);
    const out = { car, lo, hi, turned: i === n - 1 };
    hi = lo;
    return out;
  });
}

/** The bellows over a gap between two cars' end walls (round the end door), and the hinges' height (the buffers'). */
const BELLOWS_470: Array<[number, number]> = [[-0.78, 1.26], [0.78, 1.26], [0.78, 3.44], [-0.78, 3.44]];
const COUPLER_Y = 1.0;
const BELLOWS_PAINT: MaterialSpec = { color: "#26272a", roughness: 0.95 };
const MAX_BEND_DEG = 10;

/** A slot's mapping from lone-car x to train x, and its end walls in train x [low, high]. */
function placement(slot: Slot470): { T: (x: number) => number; walls: [number, number] } {
  const cx = (slot.lo + slot.hi) / 2;
  const car = CARS[slot.car];
  const centre = (car.front + car.rear) / 2;
  const T = (x: number) => (slot.turned ? cx - x : cx + x);
  // the inner end wall at body 0; the trailer's other wall at source 0.2, the motor car's cab out to its coupling plane
  const front = slot.car === "trailer" ? bOf(car.F, 0.2) : car.front;
  const [a, b] = [T(0 - centre), T(front - centre)];
  return { T, walls: [Math.min(a, b), Math.max(a, b)] };
}

function train470(n: number): MeshBuilder {
  const slots = cd470Train(n);
  const m = new Coach({ ...PALETTE, bellows: BELLOWS_PAINT }, 0).m;
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const { walls } = placement(slot);
    return {
      x0: walls[0],
      x1: walls[1],
      draw: () =>
        m.scope(`car ${k + 1}`, () => {
          const draw = () => m.moved(([x, y, z]) => [x + cx, y, z], () => (slot.car === "motorCar" ? motorCar(m) : trailer(m)));
          if (slot.turned) m.turned(cx, draw);
          else draw();
        }),
    };
  });
  articulate({ m }, sections, COUPLER_Y, { profile: BELLOWS_470, folds: 3, depth: 0.03 }, MAX_BEND_DEG, slots.slice(0, -1).map((slot) => slot.lo));
  return m;
}

/** The distant model's budget: 100 triangles a car, 500 for the longest trains. */
export const CD470_LOD = 500;

function train470Lod(n: number): MeshBuilder {
  const slots = cd470Train(n);
  const built = slots.map((slot, k) => {
    const { T } = placement(slot);
    const { body, parts } = lodCar(slot.car, { T, section: k });
    const cx = (slot.lo + slot.hi) / 2;
    // the inner ends stay under the bellows
    const inner: UnitBody = { ...body, rear: { ...body.rear, hidden: true }, ...(slot.car === "trailer" ? { front: { ...body.front, hidden: true } } : {}), section: k };
    return { body: slot.turned ? turnBody(shiftBody(inner, cx), cx) : shiftBody(inner, cx), parts };
  });
  const walls = slots.map((slot) => placement(slot).walls);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: slots.slice(0, -1).map((_, i) => ({ sections: [i, i + 1] as [number, number], front: walls[i]![0], rear: walls[i + 1]![1], profile: BELLOWS_470 })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: PALETTE, bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(CD470_LOD, 100 * n));
}

/** A car's source mapping and the body x of its centre, for the comparison. */
export const frame470 = (unit: Unit470): { F: CarFrame; centre: number } => ({ F: CARS[unit].F, centre: (CARS[unit].front + CARS[unit].rear) / 2 });

/** Every car, for the tests. */
export const CARS_470: readonly Unit470[] = ["motorCar", "trailer"];

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
/** A car's weight (t) and power (kW). */
const WEIGHT_470: Record<Unit470, number> = { motorCar: 70, trailer: 55 };
const POWER_470: Record<Unit470, number> = { motorCar: 1000, trailer: 0 };

const CD_470_GAME: GameProperties = {
  weight: WEIGHT_470.motorCar,
  power: POWER_470.motorCar,
  maxspeed: 120,
  accel: null,
  variants: [
    { params: { unit: "trailer" }, weight: WEIGHT_470.trailer, power: POWER_470.trailer },
    // every train length: its cars' weights and the motor cars' power added up; the default length named by the unit alone
    ...Array.from({ length: CD470_MAX_CARS - CD470_MIN_CARS + 1 }, (_, i) => {
      const n = i + CD470_MIN_CARS;
      const slots = cd470Train(n);
      return {
        params: { unit: "train", ...(n === CD470_DEFAULT_CARS ? {} : { cars: String(n) }) },
        weight: slots.reduce((t, s) => t + WEIGHT_470[s.car], 0),
        power: slots.reduce((t, s) => t + POWER_470[s.car], 0),
      };
    }),
  ],
};

export const EMU470_DESIGNS: ProceduralDesign[] = [{ id: "proc-vehicle-cd-470", game: CD_470_GAME, title: "CD 470", build: cd470, buildLod: cd470Lod, lodTriangles: CD470_LOD, params: CD470_PARAMS, catalog: EMU_CATALOG, references: "cd-470" }];
