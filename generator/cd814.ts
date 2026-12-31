// The CD 814 + 914 "Regionova" (Pars nova Sumperk, 2005-2012): the two-car
// diesel units rebuilt from the CSD M 152.0 / class 810 railcar and its class
// 010 (Btax 780) trailer, and the three-car "Regionova Trio" (814.2 + 014 +
// 814.2). One design `proc-vehicle-cd-814` whose `unit` picks the 814 motor car
// (default), the 914 driving trailer with its low-floor middle, the 014 middle
// trailer of the Trio, or the full unit (`cars`: the two-car 814 + 914 or the
// three-car Trio), and whose `livery` paints it in the original Regionova
// yellow with the green arcs or in CD's current blue (the Najbrt scheme).
//
// The body keeps the 810's length and axles; its windows, doors, lower edge and
// paint are measured on the two photographs of one unit, 814 060-0 and
// 914 060-9, through their solved cameras (cd814Cab.ts), the other sides on
// 814 020, 914 012 and the Trio 814 240 (assets/cd-814/SOURCES.md). The cab end
// is cd814Cab.ts, the lettering cd814Marks.ts. All lengths are model metres,
// x forward from the car's centre between its buffer faces. See
// docs/models/cd-814.md.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { sectionHalf, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { COACH_PALETTE } from "./csdCoachParts.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { DoorMotion } from "./doors.ts";
import { block } from "./vehicleParts.ts";
import { emblem } from "./cd163.ts";
import { letters, wordWidth } from "./letters.ts";
import { Car, DMU_CATALOG, DMU_PALETTE, cdSideLogo, enumParam, exhaust, tractionNumber, type CarFrame, type PxBox, type SideItem } from "./dmuKit.ts";
import { articulate } from "./tramKit.ts";
import { LOD_GLASS, lodPolygon, type LodPart, type LodSections } from "./lodKit.ts";
import { axleParts, dmuBody, fitUnit, noseEnd, paintOver, shiftBody, turnBody, underPart, type UnitBody } from "./lodUnits.ts";
import { CROWN, D_JOIN, EAVE, FRONT_LOW, HALF, SHOULDER, cd814Cab, noseSpec, type CabPaint } from "./cd814Cab.ts";
import { regioNova, regionova, type Mark } from "./cd814Marks.ts";

export type Cd814Unit = "motorCar" | "drivingTrailer" | "trailer" | "train";
export type Cd814Livery = "regionova" | "cdBlue";
/** The kinds of car: the 814 (and the Trio's 814.2), the 914, the 014. */
export type Cd814Kind = "motor" | "control" | "middle";

export const CD814_CARS = [2, 3] as const;

export const CD814_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", { motorCar: "Motor car 814", drivingTrailer: "Control car 914", trailer: "Middle car 014", train: "Full unit" }),
  { ...enumParam("cars", "Cars", { "2": "2 cars", "3": "3 cars (Trio)" }), when: { name: "unit", values: ["train"] } },
  enumParam("livery", "Livery", { regionova: "Regionova", cdBlue: "CD blue" }),
];

// ---------------------------------------------------------------------------
// Dimensions (cs.wikipedia "CD rada 814"; the 810's body, assets/cd-810)

/** Over the buffers: the 814 and 914 with their new cab end 14.22 m (28.44 m the unit), the 014 the 810's 13.97 m. */
export const CD814_CAR = 14.22;
export const CD014_CAR = 13.97;
/** The buffers' reach beyond the body at a gangway end (the 810's) and beyond the cab face. */
const BUF = 0.4335;
/** The cab face (model x of the tip) and the gangway end of a cab car; the 014's ends. */
const X_TIP = CD814_CAR / 2 - BUF;
const X_END_MID = CD014_CAR / 2 - BUF;
/** The original body's centre in a cab car (the new cab end added 0.25 m at the front). */
const ORIG = -(CD814_CAR - CD014_CAR) / 2;
/** The axles: the 810's, 8.38 m apart about the original body's centre; 840 mm wheels. */
const AXLE_HALF = 4.19;
const WHEEL_R = 0.42;
/** The sole over the wheels, the lowered middle and the inner ends' skirts. */
const SOLE = 0.95;
const LOW = 0.55;
/** The buffers' and couplings' hinge height (the rig's). */
const COUPLER_Y = 1.0;
/** How far a car's body reaches on toward the next one inside the unit: the real gap is about 0.45 m. */
const EXT = 0.21;

/** The section: flat sides to the gutter at 3.04 m, the painted shoulder, the roof to its 3.43 m crown. */
const SECTION: Pt[] = [
  [-1.5, 0], [1.5, 0], ...HALF.slice(1, -1).map(([y, z]): Pt => [z, y]), [0, CROWN],
  ...HALF.slice(1, -1).map(([y, z]): Pt => [-z, y]).reverse(),
];

// ---------------------------------------------------------------------------
// The liveries

interface Paint {
  palette: Record<string, MaterialSpec>;
  /** The sides' bands, bottom first; the last is the roof. */
  bands: Array<[number, number, string]>;
  roof: string;
  door: string;
  cab: CabPaint;
  /** The lime fields and green arcs laid on the sides (the Regionova paint). */
  shapes: boolean;
  /** The side's lettering, the bulged apron between the 814's axles, the hairline over the sole. */
  ink: string;
  apron: string;
  line: string;
  numbers: Record<"pair" | "trio", { motor: string; control: string; middle: string; rearMotor: string }>;
}

const c = (color: string, roughness = 0.5, metallic = 0): MaterialSpec => ({ color, roughness, ...(metallic ? { metallic } : {}) });

const PAINTS: Record<Cd814Livery, Paint> = {
  // the original Regionova paint as unit 060 wears it: orange ends and doors, the lime passenger part,
  // the green hump on the 814 and the green field with its yellow bowl on the trailers, the silver mask
  // with the regionova sign and the silver cap, black numbers on the cab, white ones on the sides
  regionova: {
    palette: {
      yellow: c("#f8a01c"), yellowShade: c("#a8640c"), lime: c("#eed351"), green: c("#0d8550"), greenDark: c("#0a5c39"), silver: c("#b9c0c8", 0.4, 0.2), silverDark: c("#7e858c", 0.5, 0.2),
      roofGrey: c("#c4b9a2", 0.8), signBlue: c("#1f2f86"), signOrange: c("#f5a41f"), bellows: c("#d5861d", 0.8),
    },
    bands: [[LOW - 0.05, SHOULDER, "yellow"], [SHOULDER, CROWN, "roofGrey"]],
    roof: "roofGrey", door: "yellow", shapes: true, ink: "lettering", apron: "green", line: "greenDark",
    cab: { face: "yellow", mask: "silver", maskShade: "silverDark", slot: "yellowShade", cap: "silver", roof: "roofGrey", ink: "letteringDark", panel: "yellow", sign: { regio: "signBlue", nova: "signOrange", emblem: "signBlue", under: "signBlue" } },
    numbers: {
      pair: { motor: tractionNumber("814", "060"), control: tractionNumber("914", "060"), middle: tractionNumber("014", "020"), rearMotor: tractionNumber("814", "060") },
      trio: { motor: tractionNumber("814", "240"), control: tractionNumber("914", "060"), middle: tractionNumber("014", "020"), rearMotor: tractionNumber("814", "239") },
    },
  },
  // CD's current blue, read from photo-814-016-..., photo-motorova-jednotka-814-v-novem-... (914 109) and
  // photo-rd-240714-...: navy below the sole and on the doors, white to the navy line under the windows, sky
  // blue to the gutter, white shoulders and a slate roof; on the cab white pillars, the sky-blue mask, the
  // slate cap, navy below the bumper with the yellow strip along the front panel's foot
  cdBlue: {
    palette: { navy: c("#22356f"), skyBlue: c("#2f8bd6"), skyShade: c("#1f66a8"), white: c("#eceef0"), roofSlate: c("#8a90a0", 0.7), capSlate: c("#4c5474", 0.6), apronYellow: c("#e9b21d"), hairline: c("#9aa0a8"), bellows: c("#22356f", 0.8) },
    bands: [[LOW - 0.05, SOLE + 0.01, "navy"], [SOLE + 0.01, 1.765, "white"], [1.765, 1.91, "navy"], [1.91, EAVE, "skyBlue"], [EAVE, SHOULDER, "white"], [SHOULDER, CROWN, "roofSlate"]],
    roof: "roofSlate", door: "navy", shapes: false, ink: "navy", apron: "navy", line: "hairline",
    cab: {
      face: "white", lower: [0.98, "navy"], mask: "skyBlue", maskShade: "skyShade", slot: "black", cap: "capSlate", roof: "roofSlate", ink: "navy", panel: "navy", panelEdge: "apronYellow", sign: "lettering",
      cabSide: [[1.765, 1.91, "navy"], [1.91, EAVE, "skyBlue"]],
    },
    numbers: {
      pair: { motor: tractionNumber("814", "016"), control: tractionNumber("914", "016"), middle: tractionNumber("014", "007"), rearMotor: tractionNumber("814", "016") },
      trio: { motor: tractionNumber("814", "213"), control: tractionNumber("914", "016"), middle: tractionNumber("014", "007"), rearMotor: tractionNumber("814", "214") },
    },
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  hoseRed: c("#a5241e", 0.6),
  endDoor: c("#5d6266", 0.6),
  // the roller blind half down behind the windscreen
  sunBlind: c("#c9bda2", 0.85),
  // the upper lamps shine white or red through one clear lens (docs/models/lamps.md)
  lampTail: { color: "#d9b9b6", roughness: 0.3, lamp: { role: "tail" } },
  // the trim inside the cab side window's rubber
  cabTrim: c("#cfc49a", 0.7),
  louvre: c("#5a544c", 0.85),
  holder: c("#d8571c", 0.6),
  aerial: c("#2f6fa8", 0.6),
};

// ---------------------------------------------------------------------------
// The sides (model x; heights over the rail)

/** A side window: model x and heights; `bar` the transom of a half-drop light. */
interface Win { x0: number; x1: number; y0: number; y1: number; bar?: number; side?: number; name: string }
/** A door: model x and heights, its lights, how it opens. */
interface DoorSpec { x0: number; x1: number; y0: number; y1: number; glass: Array<[number, number, number, number]>; opens: DoorMotion }
interface Layout {
  /** The body's ends (model x): the front end (the cab face or a gangway end) and the rear. */
  front: number;
  rear: number;
  cab: boolean;
  windows: Win[];
  doors: DoorSpec[];
  /** The body's bottom, model x ascending. */
  bottom: Pt[];
  /** The Regionova paint, all [.., ..] tables: the lime field's rear and front edges, x by height ascending;
   * the green's upper edge, height by x ascending, and the green's own ends below the lime, x by height. */
  limeRear: Pt[];
  limeFront: Pt[];
  green: Pt[];
}

const lerp = (pts: readonly Pt[], x: number): number => {
  if (x <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    if (x <= b[0]) return a[1] + ((x - a[0]) / Math.max(1e-9, b[0] - a[0])) * (b[1] - a[1]);
  }
  return pts[pts.length - 1]![1];
};

/** The window row: frames 2.02 to 2.865 m, the transom's foot at 2.41 m. */
const SILL = 2.015;
const HEAD = 2.865;
const BAR = 2.41;
/** The trailers' low windows beside the double door. */
const LOW_SILL = 1.49;
const LOW_HEAD = 2.69;
const win = (x0: number, x1: number, name: string, bar = true): Win => ({ x0, x1, y0: SILL, y1: HEAD, ...(bar ? { bar: BAR } : {}), name });
const lowWin = (x0: number, x1: number, bar: boolean, side: number): Win => ({ x0, x1, y0: LOW_SILL, y1: LOW_HEAD, ...(bar ? { bar: 2.29 } : {}), side, name: "low window" });
/** A single-leaf door from the gutter to the lower edge, its narrow light 0.42 m wide. */
const single = (x0: number, x1: number, toward: "low" | "high"): DoorSpec => {
  const m = (x0 + x1) / 2;
  return { x0, x1, y0: 0.8, y1: 3.02, glass: [[m - 0.22, m + 0.22, 1.62, 2.76]], opens: { kind: "plug", leaves: 1, toward } };
};

/**
 * The 814: the cab, the front door, six windows 1.48 m apart (the first without a transom), a narrow
 * window and the rear door. The lower edge: 0.78 m under the front door, the sole between, 0.55 m at the
 * rear end. The green hump runs from the front door's foot over a peak just behind the middle down to the
 * rear end's skirt, the same on both sides (814 060 right, 814 020 left).
 */
const MOTOR: Layout = {
  front: X_TIP, rear: -X_TIP, cab: true,
  windows: [
    win(2.9, 4.15, "window", false),
    ...[1.43, -0.05, -1.52, -3.0, -4.5].map((x) => win(x, x + 1.23, "window")),
    win(-5.33, -4.84, "narrow window", false),
  ],
  doors: [single(4.47, 5.33, "high"), single(-6.32, -5.48, "low")],
  bottom: [[-X_TIP - EXT, LOW], [-4.96, LOW], [-4.91, SOLE], [4.27, SOLE], [4.3, FRONT_LOW], [X_TIP, FRONT_LOW]],
  limeRear: [[LOW, -4.95], [1.0, -4.8], [1.55, -4.6], [2.03, -4.53], [SHOULDER, -4.52]],
  limeFront: [[0.95, 4.27], [1.21, 4.17], [1.59, 4.06], [2.0, 4.02], [2.85, 4.09], [SHOULDER, 4.17]],
  green: [[-4.95, 0.62], [-4.8, 1.0], [-4.23, 1.27], [-3.6, 1.44], [-3.04, 1.59], [-2.5, 1.72], [-1.95, 1.82], [-0.94, 1.94], [-0.19, 1.965], [0.52, 1.92], [1.0, 1.85], [1.51, 1.755], [2.42, 1.56], [3.12, 1.37], [3.78, 1.17], [4.27, 0.95]],
};

/** The trailers' double door and the lowered middle between the ramps over the wheels. */
const DOUBLE: DoorSpec = { x0: -0.857, x1: 0.676, y0: 0.56, y1: 2.77, glass: [[-0.65, -0.23, 1.49, 2.56], [0.1, 0.51, 1.49, 2.56]], opens: { kind: "plug", leaves: 2 } };

/**
 * The 914: a narrow window where the 010 had its door, a window, the lowered middle with the double door
 * between low windows (on the right side the WC's blank wall ahead of the door, 914 012), two windows of
 * the raised rear part. The green field rises to a point at the sills near both ends, the lime sagging
 * between them in a bowl whose foot crosses the door at 1.02 m (914 060 left, 914 012 and 914 020 right).
 */
const CONTROL: Layout = {
  front: X_TIP, rear: -X_TIP, cab: true,
  windows: [
    win(4.55, 5.07, "narrow window", false),
    win(2.96, 4.18, "window"),
    lowWin(1.29, 2.54, true, -1),
    lowWin(-2.7, -1.47, false, 1), lowWin(-2.7, -1.47, false, -1),
    win(-4.38, -3.16, "window"),
    win(-5.77, -4.76, "window"),
  ],
  doors: [DOUBLE],
  bottom: [[-X_TIP - EXT, LOW], [-4.94, LOW], [-4.89, SOLE], [-3.24, SOLE], [-2.88, LOW], [2.74, LOW], [3.08, SOLE], [4.65, SOLE], [4.68, FRONT_LOW], [X_TIP, FRONT_LOW]],
  limeRear: [[LOW, -4.9], [1.19, -4.76], [2.01, -4.86], [2.86, -5.18], [EAVE, -5.24], [SHOULDER, -5.26]],
  limeFront: [[FRONT_LOW, 4.72], [1.16, 4.54], [1.58, 4.39], [2.06, 4.35], [2.71, 4.4], [EAVE, 4.47], [SHOULDER, 4.52]],
  green: [[-4.86, 2.02], [-4.3, 1.8], [-3.66, 1.575], [-3.0, 1.39], [-2.35, 1.22], [-1.75, 1.12], [-1.15, 1.055], [-0.55, 1.025], [-0.03, 1.02], [0.5, 1.035], [1.0, 1.07], [1.5, 1.125], [1.95, 1.21], [2.4, 1.31], [2.85, 1.435], [3.3, 1.58], [3.68, 1.74], [4.35, 2.07]],
};

/**
 * The 014 (the Trios 814 240 left, 814 223 and 814 217 right): the 914's inner half at both ends,
 * symmetric about the double door; one low window a side has a transom (the front left, the rear right).
 */
const MIDDLE: Layout = (() => {
  const half: Pt[] = [[-4.77, 2.02], [-4.21, 1.8], [-3.57, 1.575], [-2.91, 1.39], [-2.26, 1.22], [-1.66, 1.12], [-1.06, 1.055], [-0.46, 1.025]];
  const edge: Pt[] = [[LOW, 4.83], [1.19, 4.7], [2.01, 4.77], [2.86, 5.09], [EAVE, 5.15], [SHOULDER, 5.17]];
  return {
    front: X_END_MID, rear: -X_END_MID, cab: false,
    windows: [
      win(4.67, 5.68, "window"), win(3.07, 4.29, "window"),
      lowWin(1.38, 2.61, true, -1), lowWin(1.38, 2.61, false, 1),
      lowWin(-2.61, -1.38, false, -1), lowWin(-2.61, -1.38, true, 1),
      win(-4.29, -3.07, "window"), win(-5.68, -4.67, "window"),
    ],
    doors: [{ ...DOUBLE, x0: -0.766, x1: 0.766, glass: [[-0.58, -0.17, 1.49, 2.56], [0.17, 0.58, 1.49, 2.56]] }],
    bottom: [[-X_END_MID - EXT, LOW], [-4.83, LOW], [-4.78, SOLE], [-3.14, SOLE], [-2.79, LOW], [2.79, LOW], [3.14, SOLE], [4.78, SOLE], [4.83, LOW], [X_END_MID + EXT, LOW]],
    limeRear: edge.map(([y, x]): Pt => [y, -x]),
    limeFront: edge,
    green: [...half, ...half.map(([x, y]): Pt => [-x, y]).reverse()],
  };
})();

const LAYOUTS: Record<Cd814Kind, Layout> = { motor: MOTOR, control: CONTROL, middle: MIDDLE };
const carLength = (k: Cd814Kind): number => (k === "middle" ? CD014_CAR : CD814_CAR);
const frameOf = (k: Cd814Kind): CarFrame => ({ kx: 1, ky: 1, kz: 1, centre: carLength(k) / 2, sideH: 4, frontH: 4 });

/** A box in model x as the coach builder's (source x from the rear buffer face). */
const bx = (k: Cd814Kind, x0: number, x1: number, y0: number, y1: number): Box => {
  const o = carLength(k) / 2;
  return { x0: x0 + o, x1: x1 + o, y0, y1 };
};
/** The same as the kit's native pixels (a 4 m side canvas, 0.1 m a pixel). */
const px = (k: Cd814Kind, x0: number, x1: number, y0: number, y1: number): PxBox => {
  const o = carLength(k) / 2;
  return [(x0 + o) * 10, (4 - y1) * 10, (x1 + o) * 10, (4 - y0) * 10];
};

/** The body's shell; inside a unit (`lone` false) its gangway ends reach on toward the next car. */
function bodyVolume(k: Cd814Kind, p: Paint, lone: boolean): Volume {
  const L = LAYOUTS[k];
  const o = carLength(k) / 2;
  const more = lone ? 0 : EXT;
  const front = L.cab ? L.front - D_JOIN : L.front + more;
  const rear = L.rear - more;
  return {
    name: "body",
    section: SECTION,
    plan: [[rear + o, 1.5], [front + o, 1.5]],
    bottom: L.bottom.map(([x, y]): Pt => [Math.min(front, Math.max(rear, x)) + o, y]).filter((q, i, a) => i === 0 || q[0] > a[i - 1]![0] + 1e-9),
    bands: p.bands,
  };
}

/** A gangway end on end e: the rubber frame and the end door with its light, a lone car's bellows folded back. */
function gangwayEnd(car: Car, v: Volume, e: number, lone: boolean): void {
  const m = car.m;
  m.scope("gangway", () => {
    m.scope("frame", () => car.c.endPanel(v, "rubber", e, { x0: -0.62, x1: 0.62, y0: 1.0, y1: 2.98 }, 0.006, 0.003));
    m.scope("door", () => car.c.endPanel(v, "endDoor", e, { x0: -0.42, x1: 0.42, y0: 1.05, y1: 2.9 }, 0.012, 0.003));
    m.scope("door light", () => car.c.endPanel(v, "glass", e, { x0: -0.28, x1: 0.28, y0: 2.0, y1: 2.72 }, 0.018, 0.004));
    if (!lone) return;
    const x = car.c.X(e > 0 ? v.plan[v.plan.length - 1]![0] : v.plan[0]![0]);
    const put = (d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, "rubber", Math.min(x + e * d0, x + e * d1), Math.max(x + e * d0, x + e * d1), y0, y1, z0, z1);
    m.scope("diaphragm", () => {
      for (const s of [-1, 1]) put(0.008, 0.16, 1.02, 2.98, s > 0 ? 0.5 : -0.64, s > 0 ? 0.64 : -0.5);
      put(0.008, 0.16, 2.84, 2.98, -0.5, 0.5);
      put(0.008, 0.16, 1.02, 1.1, -0.5, 0.5);
    });
  });
}

// ---------------------------------------------------------------------------
// The paint laid on the sides

/** How far the paint stands off the skin. */
const PAINT_OFF = 0.004;

/** A convex piece of paint (x, y) laid on side s, following the section over the shoulder, `proud` off it. */
function laid(m: MeshBuilder, mat: string, s: number, piece: readonly Pt[], proud = PAINT_OFF): void {
  const flats: Pt[] = [[0, EAVE], [EAVE, 3.14], [3.14, SHOULDER]];
  for (const [y0, y1] of flats) {
    const poly = keep(keep(piece, (_x, y) => y - y0), (_x, y) => y1 - y);
    if (poly.length < 3 || area(poly) < 1e-6) continue;
    const [za, zb] = [y0 === 0 ? 1.5 : sectionHalf(SECTION, y0), sectionHalf(SECTION, y1)];
    const l = Math.hypot(y1 - y0, zb - za);
    const pts = poly.map(([x, y]): Vec3 => [x, y - ((zb - za) / l) * proud, s * (za + ((y - y0) / (y1 - y0)) * (zb - za) + ((y1 - y0) / l) * proud)]);
    const tris: Vec3[] = [];
    for (let j = 1; j + 1 < pts.length; j++) tris.push(pts[0]!, pts[j]!, pts[j + 1]!);
    m.facets(mat, tris, [0, za - zb, s * (y1 - y0)]);
  }
}
const area = (poly: readonly Pt[]): number => {
  let t = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!;
    t += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(t) / 2;
};
/** The stations of a set of edges between two ends. */
const stationsOf = (x0: number, x1: number, ...tables: ReadonlyArray<readonly number[]>): number[] =>
  [...new Set([x0, x1, ...tables.flatMap((t) => [...t])].filter((x) => x >= x0 - 1e-9 && x <= x1 + 1e-9).map((x) => +x.toFixed(5)))].sort((a, b) => a - b);

/** The part of a convex polygon where f(x, y) >= 0, f linear. */
function keep(ring: readonly Pt[], f: (x: number, y: number) => number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
    const fa = f(a[0], a[1]), fb = f(b[0], b[1]);
    if (fa >= -1e-9) out.push(a);
    if (fa >= -1e-9 !== fb >= -1e-9) out.push([a[0] + (fa / (fa - fb)) * (b[0] - a[0]), a[1] + (fa / (fa - fb)) * (b[1] - a[1])]);
  }
  return out;
}

/** The Regionova paint on side s: the lime field and the green under it, side by side in one sheet, the double door left out. */
function regionovaPaint(m: MeshBuilder, L: Layout, s: number): void {
  const door = L.doors.find((d) => d.x0 < 0 && d.x1 > 0);
  const [xr, xf] = [Math.max(...L.limeRear.map((q) => q[1])), Math.min(...L.limeFront.map((q) => q[1]))];
  // the field in convex pieces: strips between the bends of its two edges and the rectangle between them
  const pieces: Pt[][] = [[[xr, 0], [xf, 0], [xf, SHOULDER], [xr, SHOULDER]]];
  for (const [edge, inner] of [[L.limeRear, xr], [L.limeFront, xf]] as Array<[Pt[], number]>)
    for (let i = 0; i + 1 < edge.length; i++) pieces.push([[inner, edge[i]![0]], [edge[i]![1], edge[i]![0]], [edge[i + 1]![1], edge[i + 1]![0]], [inner, edge[i + 1]![0]]]);
  for (const piece of pieces) {
    const [x0, x1] = [Math.min(...piece.map((q) => q[0])), Math.max(...piece.map((q) => q[0]))];
    const xs = stationsOf(x0, x1, L.green.map((q) => q[0]), L.bottom.map((q) => q[0]), door ? [door.x0, door.x1] : []);
    for (let i = 0; i + 1 < xs.length; i++) {
      const [xa, xb] = [xs[i]!, xs[i + 1]!];
      if (xb - xa < 1e-5) continue;
      const line = (table: readonly Pt[], lift: number) => {
        const [ya, yb] = [lerp(table, xa) + lift, lerp(table, xb) + lift];
        return (x: number, y: number): number => y - ya - ((x - xa) / (xb - xa)) * (yb - ya);
      };
      const foot = line(L.bottom, 0.002), top = line(L.green, 0);
      const cell = keep(keep(keep(piece, (x) => x - xa), (x) => xb - x), foot);
      const inDoor = door !== undefined && xa >= door.x0 - 1e-6 && xb <= door.x1 + 1e-6;
      if (!inDoor) m.scope("green", () => laid(m, "green", s, keep(cell, (x, y) => -top(x, y))));
      m.scope("lime", () => laid(m, "lime", s, inDoor ? keep(cell, (_x, y) => y - door!.y1) : keep(cell, top)));
    }
  }
}

/** Marks (u to the reader's right from its left edge `x`, v up from `y`) on side s, `proud` off the flat side. */
function putMarks(m: MeshBuilder, s: number, x: number, y: number, marks: readonly Mark[], proud = 0.008): void {
  for (const k of marks) m.facets(k.mat, k.tris.map(([u, v]): Vec3 => [x + s * u, y + v, s * (1.5 + proud)]), [0, 0, s]);
}
const emblemMark = (mat: string, h: number): Mark => ({ mat, tris: emblem(0, 0, h, false) });
const textMark = (mat: string, text: string, h: number, w: number): Mark => {
  const st = { width: 0.55, weight: 0.17, gap: 0.16 };
  return { mat, tris: letters(text, 0, 0, h, false, { ...st, width: (0.55 * w) / wordWidth(text, h, st), gap: (0.16 * w) / wordWidth(text, h, st) }) };
};

/** The lettering of side s: each group's left edge as the reader sees it, measured on the photographs of that side. */
function sideMarks(car: Car, v: Volume, k: Cd814Kind, livery: Cd814Livery, s: number, number: string, region: boolean): void {
  const m = car.m;
  const ink = PAINTS[livery].ink;
  const full = `CZ-\u010CD 95 54 5 ${number}`;
  const sign = (word: string, region: boolean): Mark[] => regionova(1.42, { regio: word, nova: "signOrange", emblem: word, under: word }, region);
  if (livery === "regionova") {
    // [emblem x, foot, height], [number x, foot, width], the regionova sign [x, foot]
    const E: Record<Cd814Kind, readonly [number, number]> = { motor: s > 0 ? [-2.69, 1.13] : [2.35, 1.13], control: s > 0 ? [3.5, 1.13] : [4.1, 1.13], middle: s > 0 ? [-4.55, 1.13] : [4.55, 1.13] };
    m.scope("emblem", () => putMarks(m, s, ...E[k], [emblemMark(ink, 0.37)]));
    const N: Record<Cd814Kind, readonly [number, number, number]> = { motor: s > 0 ? [-0.98, 1.12, 1.65] : [0.85, 1.12, 1.75], control: s > 0 ? [-2.6, 0.82, 1.6] : [2.45, 0.83, 1.6], middle: s > 0 ? [-2.5, 0.82, 1.6] : [2.5, 0.82, 1.6] };
    m.scope("running number", () => putMarks(m, s, N[k][0], N[k][1], [textMark(ink, full, 0.11, N[k][2])]));
    if (k === "motor" && s > 0) m.scope("regionova sign", () => putMarks(m, s, 0.85, 1.4, sign(ink, region)));
    if (k === "control" && s > 0) m.scope("regionova sign", () => putMarks(m, s, 1.05, 1.72, sign("signBlue", region)));
    return;
  }
  // the blue scheme: RegioNova on the 814's right side, CD's name on its left (814 141) and on the 914's left (914 109)
  if (k === "motor" && s > 0) m.scope("logo", () => putMarks(m, s, 0.95, 1.27, regioNova(0.33, "skyBlue", "navy")));
  else if (k === "control" && s > 0) m.scope("logo", () => putMarks(m, s, 1.6, 1.27, regioNova(0.33, "skyBlue", "navy")));
  else m.scope("logo", () => cdSideLogo(car, v, s, k === "motor" ? px(k, 1.2, 1.8, 1.3, 1.62) : px(k, 2.75, 3.3, 1.3, 1.62), ink, { wordmark: true }));
  const N: readonly [number, number, string] = k === "motor" ? (s > 0 ? [-1.1, 1.12, ink] : [-0.6, 1.12, ink]) : s > 0 ? [-2.6, 0.78, "lettering"] : [2.45, 0.78, "lettering"];
  m.scope("running number", () => putMarks(m, s, N[0], N[1], [textMark(N[2], full, 0.1, 1.55)]));
}

// ---------------------------------------------------------------------------
// The running gear and the underframe

/** One axle at model x `x`: the wheelset, its boxes in the guides, a pair of coil springs a side, the damper and the frame over them. */
function axle(car: Car, x: number, toward: number): void {
  const m = car.m;
  const ay = WHEEL_R * Math.cos(Math.PI / 24);
  m.scope("wheelset", () => car.c.wheelset(x, WHEEL_R));
  m.scope("suspension", () => {
    for (const s of [-1, 1]) {
      const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      // the box with its cover, the arms carrying the springs
      m.sweep("bogie", "z", ngon(8, 0.17, Math.PI / 8, x, ay), z(0.84, 1.1)[0], ngon(8, 0.17, Math.PI / 8, x, ay), z(0.84, 1.1)[1]);
      m.sweep("steel", "z", ngon(8, 0.09, 0, x, ay), z(1.1, 1.13)[0], ngon(8, 0.09, 0, x, ay), z(1.1, 1.13)[1]);
      block(m, "bogie", x - 0.43, x + 0.43, ay - 0.16, ay - 0.07, ...z(0.86, 1.08));
      for (const d of [-0.31, 0.31]) {
        // the coil as light and dark turns, from the arm to the frame
        const [sx, sz, n] = [x + d, s * 0.98, 7];
        const [y0, y1] = [ay - 0.075, 0.77];
        for (let i = 0; i < n; i++) m.prism(i % 2 === 0 ? "spring" : "underframe", ngon(6, 0.09, 0, sx, sz), y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 1)) / n, false);
      }
      // the guide plates either side and the frame beam over them
      for (const d of [-0.52, 0.52]) block(m, "underframe", x + d - 0.05, x + d + 0.05, 0.3, 0.94, ...z(0.92, 1.05));
      block(m, "underframe", x - 0.62, x + 0.62, 0.765, 0.94, ...z(0.84, 1.12));
      m.rod("coupler", [x + toward * 0.2, ay + 0.02, s * 1.14], [x + toward * 0.66, 0.86, s * 1.14], 0.03, 6);
      // the brake shoe and its hanger
      block(m, "coupler", x + toward * 0.46 - 0.025, x + toward * 0.46 + 0.025, 0.28, 0.56, ...z(0.68, 0.79));
      m.rod("coupler", [x + toward * 0.47, 0.5, s * 0.735], [x + toward * 0.5, 0.92, s * 0.735], 0.02, 5);
    }
  });
}

/** The 814's bulged apron between the axles on side s: out to 1.53 m under the windows, curving in to its foot at 0.48 m. */
function apron(car: Car, p: Paint, s: number): void {
  const m = car.m;
  const OUT: Pt[] = [[1.494, 0.972], [1.524, 0.93], [1.532, 0.83], [1.515, 0.72], [1.46, 0.6], [1.37, 0.51], [1.27, 0.475]];
  // the rear end is cut back round the corner, the front one stands upright
  const st: Array<readonly [number, number]> = [[-2.62, 0.1], [-2.5, 0.45], [-2.3, 0.75], [-2.05, 0.95], [-1.85, 1], [2.45, 1]];
  const ring = (t: number): Vec3[] => OUT.map(([z, y]): Vec3 => [0, 0.972 - (0.972 - y) * t, s * (1.494 + (z - 1.494) * t)]);
  m.scope("apron", () => {
    for (let i = 0; i + 1 < st.length; i++) {
      const [a, b] = [st[i]!, st[i + 1]!];
      const [ra, rb] = [ring(a[1]), ring(b[1])];
      for (let j = 0; j + 1 < OUT.length; j++) {
        const A: Vec3 = [a[0], ra[j]![1], ra[j]![2]], B: Vec3 = [a[0], ra[j + 1]![1], ra[j + 1]![2]];
        const C: Vec3 = [b[0], rb[j + 1]![1], rb[j + 1]![2]], D: Vec3 = [b[0], rb[j]![1], rb[j]![2]];
        const dz = Math.abs(rb[j]![2]) - Math.abs(rb[j + 1]![2]), dy = rb[j]![1] - rb[j + 1]![1];
        m.facets(p.apron, [A, B, C, A, C, D], [i < 4 ? -0.3 : 0, -dz, s * Math.max(dy, 1e-6)]);
      }
    }
    // the floor between its feet
    for (let i = 0; i + 1 < st.length; i++) {
      const [a, b] = [st[i]!, st[i + 1]!];
      const [fa, fb] = [ring(a[1])[OUT.length - 1]!, ring(b[1])[OUT.length - 1]!];
      m.facets("underframe", [[a[0], fa[1], fa[2]], [a[0], fa[1], 0], [b[0], fb[1], 0], [a[0], fa[1], fa[2]], [b[0], fb[1], 0], [b[0], fb[1], fb[2]]], [0, -1, 0]);
    }
    // the front end's plate and the floor under the engine room
    const f = OUT.map(([z, y]): Vec3 => [2.45, y, s * z]);
    const inner: Vec3 = [2.45, 0.972, s * 1.0], innerLow: Vec3 = [2.45, 0.475, s * 1.0];
    const face = [...f, innerLow, inner];
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < face.length; i++) tris.push(face[0]!, face[i]!, face[i + 1]!);
    m.facets("underframe", tris, [1, 0, 0]);
    // the joints between its three covers
    for (const x of [-1.55, -0.1, 1.25]) {
      const pts = OUT.slice(1);
      for (let j = 0; j + 1 < pts.length; j++) {
        const [a, b] = [pts[j]!, pts[j + 1]!];
        const n: Vec3 = [0, -(a[0] - b[0]), s * (a[1] - b[1])];
        const l = Math.hypot(n[1], n[2]);
        const o = ([z, y]: Pt, dx: number): Vec3 => [x + dx, y + (n[1] / l) * 0.004, s * z + (n[2] / l) * 0.004];
        m.facets(p.line, [o(a, -0.006), o(b, -0.006), o(b, 0.006), o(a, -0.006), o(b, 0.006), o(a, 0.006)], n);
      }
    }
    // the cooler's grille in the left cover (814 020, 814 240)
    if (s < 0) {
      m.slab("louvre", [[-1.35, 0.9, -1.533], [-0.4, 0.9, -1.533], [-0.4, 0.735, -1.524], [-1.35, 0.735, -1.524]], [0, 0, 0.02]);
      m.slab("louvre", [[-1.35, 0.73, -1.524], [-0.4, 0.73, -1.524], [-0.4, 0.61, -1.472], [-1.35, 0.61, -1.472]], [0, 0, 0.02]);
    }
  });
}

/** What hangs under the floor of a car of kind k. */
function underframe(car: Car, k: Cd814Kind, p: Paint): void {
  const m = car.m;
  const L = LAYOUTS[k];
  m.scope("underframe", () => {
    // the sills along the car, seen over the wheels, and the floor equipment between them
    const wheelX = [ORIG_OF(k) - AXLE_HALF, ORIG_OF(k) + AXLE_HALF];
    for (const s of [-1, 1]) block(m, "underframe", L.cab ? -4.9 : -4.77, L.cab ? 4.6 : 4.77, 0.8, SOLE - 0.004, ...((s > 0 ? [1.14, 1.3] : [-1.3, -1.14]) as [number, number]));
    for (const x of wheelX) block(m, "engine", x - 0.75, x + 0.75, 0.62, SOLE - 0.006, -0.55, 0.55);
    if (k === "motor") {
      for (const s of [-1, 1]) m.scope(s > 0 ? "right covers" : "left covers", () => apron(car, p, s));
      m.scope("engine", () => block(m, "engine", -1.75, 2.44, 0.42, SOLE - 0.008, -1.262, 1.262));
      m.scope("silencer", () => {
        for (const s of [-1, 1]) m.sweep("grey", "x", ngon(10, 0.12, 0, s * 1.28, 0.8), -3.55, ngon(10, 0.12, 0, s * 1.28, 0.8), -2.9);
      });
      m.scope("battery boxes", () => {
        for (const s of [-1, 1]) {
          const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
          // the sand box behind the front wheel, the louvred cooler ahead of it under the door
          block(m, "bogie", 2.75, 3.3, 0.56, SOLE - 0.01, ...z(1.0, 1.36));
          block(m, "engine", 2.85, 3.2, 0.38, 0.56, ...z(1.02, 1.3));
          block(m, "underframe", 4.72, 5.18, 0.36, FRONT_LOW - 0.004, ...z(0.9, 1.34));
          for (let i = 0; i < 4; i++) block(m, "louvre", 4.76 + i * 0.105, 4.82 + i * 0.105, 0.39, 0.73, ...z(1.34, 1.36));
          m.rod("coupler", [4.7, 0.42, s * 1.2], [4.45, 0.24, s * 1.2], 0.03, 6);
          m.rod("coupler", [4.45, 0.24, s * 1.2], [3.65, 0.24, s * 1.2], 0.03, 6);
          m.rod("coupler", [3.65, 0.24, s * 1.2], [3.35, 0.6, s * 1.2], 0.03, 6);
        }
      });
    } else {
      const end = L.cab ? [4.75] : [];
      m.scope("boxes", () => {
        for (const x of end)
          for (const s of [-1, 1]) block(m, "underframe", x + 0.05, x + 0.45, 0.36, FRONT_LOW - 0.004, ...((s > 0 ? [0.95, 1.3] : [-1.3, -0.95]) as [number, number]));
        block(m, "engine", -2.6, 2.5, 0.42, LOW - 0.004, -1.25, 1.25);
      });
    }
    // the belly: everything under the lower edge is dark
    m.scope("belly", () => {
      const e = L.cab ? L.front - D_JOIN - 0.01 : L.front - 0.01;
      const pts = L.bottom.map(([x, y]): Pt => [Math.min(e, Math.max(L.rear + 0.01, x)), y]).filter((q, i, a) => i === 0 || q[0] > a[i - 1]![0] + 1e-6);
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i]!, pts[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [nx, ny] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
        const q = (t: Pt, z: number): Vec3 => [t[0] + nx * 0.005, t[1] + ny * 0.005, z];
        m.facets("underframe", [q(a, -1.49), q(a, 1.49), q(b, 1.49), q(a, -1.49), q(b, 1.49), q(b, -1.49)], [nx, ny, 0]);
      }
    });
    // the dark step wells in the skirts under the rear door of the 814
    for (const d of L.doors) {
      if (d.x1 - d.x0 > 1.2) continue;
      if (d.x0 > 0) continue;
      for (const s of [-1, 1]) m.slab("black", [[d.x0 + 0.02, LOW + 0.012, s * 1.505], [d.x1 - 0.02, LOW + 0.012, s * 1.505], [d.x1 - 0.02, d.y0 - 0.01, s * 1.505], [d.x0 + 0.02, d.y0 - 0.01, s * 1.505]], [0, 0, -s * 0.003]);
    }
  });
}

/** The original body's centre in a car of kind k. */
const ORIG_OF = (k: Cd814Kind): number => (k === "middle" ? 0 : ORIG);

// ---------------------------------------------------------------------------
// A car

/** Draws one car of kind k, front (+X) at the cab or the 014's front gangway, centred between its buffer faces, into `m`. */
function drawCar(m: MeshBuilder, k: Cd814Kind, livery: Cd814Livery, number: string, lone: boolean): void {
  const p = PAINTS[livery];
  const L = LAYOUTS[k];
  // only the pairs of the south wear the region's sign: the photographed Trio 814 240 has the bare emblem
  const trio = PAINTS.regionova.numbers.trio;
  const plain = number === trio.motor || number === trio.rearMotor;
  const cab: CabPaint = plain ? { ...p.cab, sign: "letteringDark" } : p.cab;
  const car = new Car({ ...PALETTE, ...p.palette }, frameOf(k), m);
  const B = (x0: number, x1: number, y0: number, y1: number) => bx(k, x0, x1, y0, y1);
  const doorLeaf = (d: DoorSpec) => B(d.x0, d.x1, d.y0, d.y1);
  const openings = [1, -1].flatMap((s) => L.doors.map((d) => car.c.doorOpening(s, doorLeaf(d), 0.02)));
  const body = car.volume(bodyVolume(k, p, lone), openings);
  const o = carLength(k) / 2;
  m.scope("body", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        if (p.shapes) m.scope("paint", () => regionovaPaint(m, L, s));
        // the gutter over the windows and the hairline of the sole's cover strip
        m.scope("gutter", () => block(m, "seam", body.plan[0]![0] - o + 0.01, body.plan[1]![0] - o - 0.002, EAVE - 0.012, EAVE + 0.012, ...((s > 0 ? [1.49, 1.514] : [-1.514, -1.49]) as [number, number])));
        m.scope("cover strip", () => {
          const doors = L.doors.map((d): Pt => [d.x0, d.x1]).sort((a, b) => a[0] - b[0]);
          let x = body.plan[0]![0] - o + 0.02;
          for (const [a, b] of [...doors, [body.plan[1]![0] - o - 0.02, 0] as Pt]) {
            if (a - x > 0.1) {
              const [q0, q1, z] = [x, a - 0.005, s * 1.5065];
              m.facets(p.line, [[q0, 1.056, z], [q1, 1.056, z], [q1, 1.066, z], [q0, 1.056, z], [q1, 1.066, z], [q0, 1.066, z]], [0, 0, s]);
            }
            x = b + 0.005;
          }
        });
        m.scope("windows", () => {
          const counts = new Map<string, number>();
          for (const w of L.windows) {
            if (w.side !== undefined && w.side !== s) continue;
            const i = (counts.get(w.name) ?? 0) + 1;
            counts.set(w.name, i);
            m.scope(`${w.name} ${i}`, () => car.c.window(body, s, B(w.x0, w.x1, w.y0, w.y1), { fw: 0.05, round: 0.09, frame: livery === "cdBlue" ? "white" : "frame", ...(w.bar !== undefined ? { sash: w.bar } : {}) }));
          }
        });
        m.scope("doors", () =>
          L.doors.forEach((d, i) =>
            m.scope(`door ${i + 1}`, () =>
              car.c.door(body, s, doorLeaf(d), p.door, {
                seam: 0.02,
                opens: d.opens,
                leafWork: (clipTo) => {
                  // the green field's foot runs on over the double door's leaves
                  if (p.shapes && d.x1 - d.x0 > 1.2) {
                    const g = clipTo(B(d.x0, d.x1, d.y0, d.y1));
                    if (g) {
                      const xs = stationsOf(g.x0 - 0.01 - o, g.x1 + 0.01 - o, L.green.map((q) => q[0]));
                      car.c.m.scope("green", () => {
                        for (let i = 0; i + 1 < xs.length; i++) {
                          const [xa, xb, y0] = [xs[i]!, xs[i + 1]!, d.y0 + 0.02];
                          laid(car.c.m, "green", s, [[xa, y0], [xb, y0], [xb, lerp(L.green, xb)], [xa, lerp(L.green, xa)]], 0.0115);
                        }
                      });
                    }
                  }
                  d.glass.forEach(([a, b, y0, y1], j) => {
                    const g = clipTo(B(a, b, y0, y1));
                    if (g) car.c.m.scope(`light ${j + 1}`, () => car.c.window(body, s, g, { fw: 0.03, frame: "rubber", round: 0.09 }));
                    // the class figure under the first light
                    if (g && j === (s > 0 ? 0 : d.glass.length - 1)) car.c.m.scope("class", () => putMarks(car.c.m, s, (a + b) / 2 - s * 0.055, 1.27, [textMark(livery === "cdBlue" ? "lettering" : "letteringDark", "2", 0.22, 0.11)], 0.0145));
                  });
                },
              }),
            ),
          ),
        );
        m.scope("lamp holders", () => {
          // the orange tail signal holder beside the paint's end
          const x = k === "motor" ? 3.75 : k === "control" ? 1.02 : 1.1;
          m.slab("holder", [[x - 0.04, 1.14, s * 1.52], [x + 0.04, 1.14, s * 1.52], [x + 0.04, 1.36, s * 1.52], [x - 0.04, 1.36, s * 1.52]], [0, 0, -s * 0.014]);
        });
        sideMarks(car, body, k, livery, s, number, !plain);
      });
  });
  const innerEnd = (e: number) => {
    gangwayEnd(car, body, e, lone);
    const face = e > 0 ? carLength(k) : 0, beam = e > 0 ? carLength(k) - BUF : BUF;
    if (lone)
      m.scope("buffers", () => {
        car.c.buffers(e, car.sx(face), car.sx(beam), COUPLER_Y);
        m.scope("coupling", () => car.c.coupling(e, car.sx(face), car.sx(beam), COUPLER_Y));
      });
    // inside the unit the cars are close coupled: one short drawbar
    else m.scope("drawbar", () => block(m, "coupler", Math.min(car.c.X(face), car.c.X(beam)) + 0.02, Math.max(car.c.X(face), car.c.X(beam)) - 0.02, 0.66, 0.78, -0.09, 0.09));
  };
  if (L.cab) m.scope("cab end", () => cd814Cab(m, X_TIP, BUF, cab, number, k === "motor"));
  else m.scope("front end", () => innerEnd(1));
  m.scope("rear end", () => innerEnd(-1));
  m.scope("running gear", () => {
    for (const [i, d] of [1, -1].entries()) m.scope(`axle ${i + 1}`, () => axle(car, ORIG_OF(k) + d * AXLE_HALF, -d));
  });
  underframe(car, k, p);
  m.scope("roof equipment", () => {
    // twin ventilators along the ridge, their rounded lids side by side
    const vent = (x: number) => {
      for (const d of [-0.24, 0.24]) {
        const lid: Pt[] = [[-0.2, 3.38], [0.2, 3.38], [0.2, 3.47], [0.13, 3.51], [-0.13, 3.51], [-0.2, 3.47]];
        m.sweep("roof", "x", lid, x + d - 0.21, lid, x + d + 0.21);
      }
    };
    for (const [i, x] of (k === "motor" ? [5.05, 2.7, -4.9] : k === "control" ? [3.6, -4.2] : [3.4, -3.4]).entries()) m.scope(`ventilator ${i + 1}`, () => vent(x));
    if (k === "motor") {
      m.scope("exhaust", () => {
        exhaust(car, -3.6 + CD814_CAR / 2, 0.45, 3.36, 3.66, 0.1);
        m.prism("grey", ngon(10, 0.125, Math.PI / 10, -3.6, 0.45), 3.36, 3.6);
      });
      m.scope("cooler fan", () => m.prism("roof", ngon(12, 0.33, 0, -2.4, -0.1), 3.38, 3.5));
    } else
      m.scope("aerials", () => {
        for (const [x, z] of [[1.0, 0], [-1.0, 0]] as Pt[]) {
          m.prism("aerial", ngon(6, 0.07, 0, x, z), 3.42, 3.52);
          m.prism("aerial", ngon(6, 0.035, 0, x, z), 3.52, 3.71);
        }
      });
  });
}

const builder = (livery: Cd814Livery) => new MeshBuilder({ ...INTERIOR_PALETTE, ...COACH_PALETTE, ...DMU_PALETTE, ...PALETTE, ...PAINTS[livery].palette });

// ---------------------------------------------------------------------------
// The unit

/** One car of a formation: its kind, its span between buffer faces (model x) and whether it is turned. */
export interface Cd814Slot { kind: Cd814Kind; x0: number; x1: number; turned: boolean }

/**
 * The full unit front to back, centred on x = 0: the two-car Regionova (814 + 914, the 914 turned,
 * cab at the rear) or the three-car Trio (814.2 + 014 + 814.2, the rear motor car turned).
 */
export function cd814Train(cars: number): Cd814Slot[] {
  const kinds: Array<[Cd814Kind, boolean]> = cars === 3 ? [["motor", false], ["middle", false], ["motor", true]] : [["motor", false], ["control", true]];
  const total = kinds.reduce((a, [k]) => a + carLength(k), 0);
  let x = total / 2;
  return kinds.map(([kind, turned]) => {
    const x1 = x;
    x -= carLength(kind);
    return { kind, x0: x, x1, turned };
  });
}

/** The cover over the gap: nearly the body's section, in the ends' paint (the real one is a painted hood). */
const BELLOWS: Array<[number, number]> = [[-1.43, 1.2], [1.43, 1.2], [1.43, 3.0], [1.28, 3.2], [0.9, 3.33], [-0.9, 3.33], [-1.28, 3.2], [-1.43, 3.0]];

/** The numbers a formation's cars carry. */
function numbersOf(livery: Cd814Livery, cars: number): string[] {
  const n = PAINTS[livery].numbers[cars === 3 ? "trio" : "pair"];
  return cars === 3 ? [n.motor, n.middle, n.rearMotor] : [n.motor, n.control];
}

export function cd814(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD814_PARAMS, params);
  const livery = p.livery as Cd814Livery;
  const m = builder(livery);
  const unit = p.unit as Cd814Unit;
  const nums = PAINTS[livery].numbers.pair;
  if (unit !== "train") {
    const kind: Cd814Kind = unit === "motorCar" ? "motor" : unit === "drivingTrailer" ? "control" : "middle";
    drawCar(m, kind, livery, kind === "motor" ? nums.motor : kind === "control" ? nums.control : PAINTS[livery].numbers.trio.middle, true);
    return m;
  }
  const cars = Number(p.cars);
  const slots = cd814Train(cars);
  const numbers = numbersOf(livery, cars);
  articulate({ m }, slots.map((s, i) => ({
    x0: s.x0 + (i === slots.length - 1 ? BUF : BUF - EXT), x1: s.x1 - (i === 0 ? 0 : BUF - EXT),
    draw: () => m.scope(`car ${i + 1}`, () => {
      const c = (s.x0 + s.x1) / 2;
      const draw = () => m.moved(([x, y, z]) => [x + (s.turned ? -c : c), y, z], () => drawCar(m, s.kind, livery, numbers[i]!, false));
      if (s.turned) m.turned(0, draw);
      else draw();
    }),
  })), COUPLER_Y, { profile: BELLOWS, folds: 2, depth: 0.03 }, 10, slots.slice(1).map((s) => s.x1));
  return m;
}

// ---------------------------------------------------------------------------
// The distant model

function carLod(k: Cd814Kind, livery: Cd814Livery, lone: boolean): UnitBody {
  const p = PAINTS[livery];
  const L = LAYOUTS[k];
  // the low windows count with the row beside them from afar; the Regionova's orange ends stay clear of glass
  const items: SideItem[] = L.windows.filter((w) => w.name !== "narrow window" && w.side !== -1 && !(p.shapes && Math.abs((w.x0 + w.x1) / 2) > 5)).map((w): SideItem => ({ kind: "window", box: px(k, w.x0, w.x1, SILL, HEAD) }));
  const glass = p.shapes && k === "motor" ? [] : L.doors.flatMap((d) => d.glass.map(([a, b]) => px(k, a, b, SILL, HEAD)));
  const v0 = bodyVolume(k, p, lone);
  const y0 = lodFoot(k);
  // the Regionova's ends and green are parts laid on the lime side (lodPaint)
  const v: Volume = p.shapes ? { ...v0, bands: [[y0, EAVE, "lime"], [EAVE, CROWN, p.roof]] } : v0;
  // the trailers' windows and door lights read as one band
  const ends = p.shapes ? { rearPaint: [[y0, EAVE, "yellow"], [EAVE, CROWN, p.roof]] as LodBandList } : {};
  const o = { y0, items, glass, gap: k === "motor" ? 0.6 : 1.0, ...ends };
  if (!L.cab) {
    const body = dmuBody(frameOf(k), v, { ...o, ...(p.shapes ? { frontPaint: ends.rearPaint! } : {}) });
    return lone ? body : { ...body, front: { ...body.front, hidden: true }, rear: { ...body.rear, hidden: true } };
  }
  const low = p.cab.lower;
  const base: LodBandList = low ? [[y0, low[0], low[1]], [low[0], EAVE, p.cab.face], [EAVE, CROWN, p.roof]] : [[y0, EAVE, p.cab.face], [EAVE, CROWN, p.roof]];
  const face = paintOver(base, [1.42, 2.03, p.cab.mask]);
  // upright to the mask, the raked screen, the crown's edge; the corners' rounding is lost from afar
  const nose = noseEnd({ ...noseSpec(X_TIP), profile: LOD_PROFILE, corner: [[0.18, 0.02], [CROWN, 0.02]], cornerDepth: [[0.18, 0.02], [CROWN, 0.02]], bulge: 0 }, face, [{ u: [-1.2, 1.2], y: [2.07, 3.02], mat: LOD_GLASS }]);
  const body = dmuBody(frameOf(k), v, { ...o, front: nose });
  return lone ? body : { ...body, rear: { ...body.rear, hidden: true } };
}
/** The distant cab's centre line. */
const LOD_PROFILE: Pt[] = [[0.18, 0.02], [2.03, 0.02], [EAVE, 0.27], [CROWN, 0.6]];
const lodFoot = (k: Cd814Kind): number => (k === "motor" ? 0.8 : LOW);

/** The distant Regionova paint: the orange ends and the green field in a few pieces a side, laid on the lime. */
function lodPaint(k: Cd814Kind, lone: boolean, T: (x: number) => number, section?: number): LodPart {
  const L = LAYOUTS[k];
  const y0 = lodFoot(k) + 0.002, y1 = EAVE - 0.02;
  const green: Pt[] = k === "motor" ? [[-4.55, 1.0], [-1.5, 1.92], [0.9, 1.89], [4.2, 0.97]] : k === "control" ? [[-4.86, 2.02], [-1.6, 1.09], [1.1, 1.07], [4.35, 2.07]] : [[-4.77, 2.02], [-1.3, 1.07], [1.3, 1.07], [4.77, 2.02]];
  const [gr, gf] = [green[0]![0], green[green.length - 1]![0]];
  const rear = L.rear - (lone ? 0 : EXT) + 0.01;
  const pieces: Array<[string, Pt[]]> = [
    ["yellow", [[rear, y0], [gr, y0], [gr, y1], [rear, y1]]],
    ["yellow", L.cab ? [[gf, y0], [X_TIP - 0.07, y0], [X_TIP - 0.42, y1], [gf, y1]] : [[gf, y0], [-rear, y0], [-rear, y1], [gf, y1]]],
  ];
  for (let i = 0; i + 1 < green.length; i++) {
    const [a, b] = [green[i]!, green[i + 1]!];
    pieces.push(["green", [[a[0], y0], [b[0], y0], b, a]]);
  }
  return {
    ...(section !== undefined ? { section } : {}),
    draw: (m) => m.scope("paint", () => {
      for (const s of [-1, 1]) for (const [mat, poly] of pieces) lodPolygon(m, mat, poly.map(([x, y]): Vec3 => [T(x), y, s * 1.51]), [0, 0, s]);
    }),
  };
}
type LodBandList = Array<[number, number, string]>;

const carParts = (k: Cd814Kind, livery: Cd814Livery, lone: boolean, dx: number, turned: boolean, section?: number) => {
  const T = (x: number) => (turned ? -(x + dx) : x + dx);
  const sec = section !== undefined ? { section } : {};
  const orig = ORIG_OF(k);
  const parts: LodPart[] = [{ ...axleParts([[T(orig - AXLE_HALF), WHEEL_R], [T(orig + AXLE_HALF), WHEEL_R]], SOLE), ...sec }];
  if (k === "motor") parts.push(underPart(Math.min(T(-2.2), T(2.45)), Math.max(T(-2.2), T(2.45)), 0.48, SOLE, 1.45, 50, section));
  // the front panel under the bumper, down to the rail
  if (k !== "middle") parts.push(underPart(T(X_TIP - 0.6), T(X_TIP - 0.06), 0.22, SOLE, 1.3, 40, section, "front"));
  if (PAINTS[livery].shapes) parts.push(lodPaint(k, lone, T, section));
  return parts;
};

export function cd814Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD814_PARAMS, params);
  const livery = p.livery as Cd814Livery;
  const pl = PAINTS[livery].palette;
  const palette = { ...DMU_PALETTE, ...PALETTE, ...pl, front: livery === "regionova" ? pl.yellow! : pl.navy! };
  const unit = p.unit as Cd814Unit;
  if (unit !== "train") {
    const kind: Cd814Kind = unit === "motorCar" ? "motor" : unit === "drivingTrailer" ? "control" : "middle";
    return fitUnit({ palette, bodies: [carLod(kind, livery, true)], parts: carParts(kind, livery, true, 0, false) }, 100);
  }
  const slots = cd814Train(Number(p.cars));
  const bodies: UnitBody[] = [];
  const parts = slots.flatMap((s, i) => {
    const c = (s.x0 + s.x1) / 2;
    const b = carLod(s.kind, livery, false);
    bodies.push({ ...(s.turned ? turnBody(shiftBody(b, -c), 0) : shiftBody(b, c)), section: i });
    return carParts(s.kind, livery, false, s.turned ? -c : c, s.turned, i);
  });
  const sections: LodSections = {
    pivots: slots.map((s, i): Vec3 => (i === 0 ? [0, 0, 0] : [s.x1, COUPLER_Y, 0])),
    joints: slots.slice(1).map((s, i) => ({ sections: [i, i + 1] as [number, number], front: slots[i]!.x0 + BUF - EXT, rear: s.x1 - BUF + EXT, profile: BELLOWS })),
    maxBendDeg: 10,
  };
  return fitUnit({ palette, bodies, parts, sections }, 100 * slots.length);
}

// ---------------------------------------------------------------------------
// The design

/** Empty weights (t): the two-car unit 39.6, the Trio 62.3 (cs.wikipedia); the split between the cars is estimated. */
const WEIGHT: Record<Cd814Kind, number> = { motor: 23.4, control: 16.2, middle: 15.5 };
const POWER = 242;

function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const livery of ["regionova", "cdBlue"] as const) {
    const base: ParamValues = livery === "regionova" ? {} : { livery };
    variants.push({ params: { ...base, unit: "drivingTrailer" }, weight: WEIGHT.control, power: 0 });
    variants.push({ params: { ...base, unit: "trailer" }, weight: WEIGHT.middle, power: 0 });
    for (const n of CD814_CARS) {
      const slots = cd814Train(n);
      variants.push({
        params: { ...base, unit: "train", ...(n === 2 ? {} : { cars: String(n) }) },
        weight: Math.round(slots.reduce((a, s) => a + WEIGHT[s.kind], 0) * 10) / 10,
        power: POWER * slots.filter((s) => s.kind === "motor").length,
      });
    }
  }
  return { weight: WEIGHT.motor, power: POWER, maxspeed: 80, accel: null, variants };
}

export const CD814_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-cd-814", title: "CD 814 Regionova", build: cd814, buildLod: cd814Lod, params: CD814_PARAMS,
  lodTriangles: 300, game: game(), catalog: DMU_CATALOG, references: "cd-814",
};
