// The CD 814 + 914 "Regionova" (Pars nova Sumperk, 2005-2012): the two-car
// diesel units rebuilt from the CSD M 152.0 / class 810 railcar and its class
// 010 (Btax 780) trailer, and the three-car "Regionova Trio" (814.2 + 014 +
// 814.2). One design `proc-vehicle-cd-814` whose `unit` picks the 814 motor car
// (default), the 914 driving trailer with its low-floor middle, the 014 middle
// trailer of the Trio, or the full unit (`cars`: the two-car 814 + 914 or the
// three-car Trio), and whose `livery` paints it in the original Regionova
// yellow with the green arcs or in CD's current blue (the Najbrt scheme).
//
// Built on the two-axle railcar kit the CD 810 uses (dmuKit.ts, the coach
// builder, cabNose.ts), but none of the 810's own geometry: the body keeps the
// 810's section, length and axles, the new laminate cab end, its windows and
// doors, the 914's lowered middle with its double door, and the paint are this
// module's, measured on the photographs in assets/cd-814/ (SOURCES.md). All
// lengths are model metres, x forward from the car's centre between its buffer
// faces. See docs/models/cd-814.md.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Box, Pt, Volume } from "./csdCoachParts.ts";
import { COACH_PALETTE } from "./csdCoachParts.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { DoorMotion } from "./doors.ts";
import { block } from "./vehicleParts.ts";
import { emblem } from "./cd163.ts";
import { strokeText } from "./strokeFont.ts";
import { CabNose, inRoundRect, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import { Car, DMU_CATALOG, DMU_PALETTE, cdSideLogo, enumParam, exhaust, tankX, tractionNumber, type CarFrame, type PxBox, type SideItem } from "./dmuKit.ts";
import { articulate } from "./tramKit.ts";
import { LOD_GLASS, type LodSections } from "./lodKit.ts";
import { axleParts, dmuBody, fitUnit, noseEnd, paintOver, roofPart, shiftBody, turnBody, underPart, type UnitBody } from "./lodUnits.ts";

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
/** The body's bottom (the sole), the 914's lowered middle, the eave and the crown. */
const SOLE = 0.88;
const LOW = 0.5;
const EAVE = 3.0;
const CROWN = 3.3;
/** Where the cab nose meets the body, back from the face. */
const D_JOIN = 1.35;
const COUPLER_Y = 1.0;

/** The 810's section: flat sides to the eave, the roof's shoulders and crown. */
const SECTION: Pt[] = [[-1.5, 0], [1.5, 0], [1.5, EAVE], [1.4, 3.15], [1.2, 3.2], [0, CROWN], [-1.2, 3.2], [-1.4, 3.15], [-1.5, EAVE]];
const HALF: Pt[] = [[SOLE, 1.5], [EAVE, 1.5], [3.15, 1.4], [3.2, 1.2], [CROWN, 0]];

// ---------------------------------------------------------------------------
// The liveries

interface Paint {
  palette: Record<string, MaterialSpec>;
  /** The sides' bands, bottom first; the last is the roof. */
  bands: Array<[number, number, string]>;
  roof: string;
  door: string;
  /** The cab face: its base, the paint below the buffer beam's top, the lamp mask, the cap over the windscreen. */
  face: string;
  lower?: readonly [number, string];
  mask: string;
  cap: string;
  /** The face's lettering (number) and the emblem on the mask. */
  ink: string;
  maskInk: string;
  /** The apron's paint and its bottom edge. */
  apron: string;
  apronEdge?: string;
  /** The cab sides' paint behind the corner, over the face's base: [y0, y1, mat]. */
  cabSide?: ReadonlyArray<readonly [number, number, string]>;
  /** The arcs and panels laid on the flat of the sides (the Regionova paint). */
  shapes: boolean;
  /** CD's logo and wordmark on the white band (the blue scheme). */
  logo?: string;
  numbers: Record<"pair" | "trio", { motor: string; control: string; middle: string; rearMotor: string }>;
}

const c = (color: string, roughness = 0.5, metallic = 0): MaterialSpec => ({ color, roughness, ...(metallic ? { metallic } : {}) });

const PAINTS: Record<Cd814Livery, Paint> = {
  // the original Regionova paint, read from photo-814-020-..., photo-kurim-..., photo-regionova-914-012-0.jpg:
  // orange-yellow ends and doors, the passenger part lime yellow, the green arcs low on the sides,
  // the silver lamp mask and the silver cap over the windscreen, a grey roof
  regionova: {
    palette: { yellow: c("#f2b40c"), lime: c("#e2dc52"), green: c("#1f9a48"), silver: c("#b7bbbd", 0.35, 0.35), roofGrey: c("#b9bab3", 0.75) },
    bands: [[LOW, EAVE, "yellow"], [EAVE, 3.4, "roofGrey"]],
    roof: "roofGrey", door: "yellow", face: "yellow", mask: "silver", cap: "silver", ink: "lettering", maskInk: "letteringDark",
    apron: "yellow", shapes: true,
    numbers: {
      pair: { motor: tractionNumber("814", "023"), control: tractionNumber("914", "023"), middle: tractionNumber("014", "020"), rearMotor: tractionNumber("814", "023") },
      trio: { motor: tractionNumber("814", "240"), control: tractionNumber("914", "023"), middle: tractionNumber("014", "020"), rearMotor: tractionNumber("814", "239") },
    },
  },
  // CD's current blue, read from photo-814-016-mlada-boleslav.jpg and photo-rd-240714-...jpg: navy
  // foot to 1.01 m, white to the navy line under the windows, sky blue to the eave, a light roof,
  // navy doors; on the cab the white face and corners, the sky-blue lamp mask, navy below the
  // buffer beam, the yellow edge of the apron, the sky-blue cab sides
  cdBlue: {
    palette: { navy: c("#1f3a7a"), skyBlue: c("#3c97de"), white: c("#eef0f2"), roofLight: c("#d3d7d8", 0.7), apronYellow: c("#f0c419") },
    bands: [[LOW, 1.01, "navy"], [1.01, 1.78, "white"], [1.78, 1.91, "navy"], [1.91, EAVE, "skyBlue"], [EAVE, 3.4, "roofLight"]],
    roof: "roofLight", door: "navy", face: "white", lower: [1.01, "navy"], mask: "skyBlue", cap: "white", ink: "navy", maskInk: "white",
    apron: "navy", apronEdge: "apronYellow", shapes: false, logo: "navy",
    cabSide: [[1.78, 1.91, "navy"], [1.91, EAVE, "skyBlue"]],
    numbers: {
      pair: { motor: tractionNumber("814", "016"), control: tractionNumber("914", "016"), middle: tractionNumber("014", "007"), rearMotor: tractionNumber("814", "016") },
      trio: { motor: tractionNumber("814", "213"), control: tractionNumber("914", "016"), middle: tractionNumber("014", "007"), rearMotor: tractionNumber("814", "214") },
    },
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  hoseRed: c("#a5241e", 0.6),
  bellows: c("#26272a", 0.95),
  endDoor: c("#5d6266", 0.6),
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
  /** The Regionova's green arcs: [x, y] polygons over the bottom; the lime panels: [x0, x1]. */
  arcs: Pt[][];
  lime: Array<[number, number]>;
  /** Where the side's emblem and number sit (model x of the group's left end as seen from +Z). */
  emblemX: number;
  numberX: number;
}

/** The window row (photo-814-016-...): frames 2.02 to 2.82 m, the transom at 2.38 m. */
const SILL = 2.02;
const HEAD = 2.82;
const BAR = 2.36;
/** The 914's low windows beside its double door. */
const LOW_SILL = 1.55;
const LOW_HEAD = 2.6;
const win = (x0: number, x1: number, name: string, bar = true, side?: number): Win => ({ x0, x1, y0: SILL, y1: HEAD, ...(bar ? { bar: BAR } : {}), ...(side ? { side } : {}), name });
const lowWin = (x0: number, x1: number, side?: number): Win => ({ x0, x1, y0: LOW_SILL, y1: LOW_HEAD, ...(side ? { side } : {}), name: "low window" });
/** A single-leaf door with its narrow light, 0.95 to 2.88 m. */
const single = (x0: number, x1: number, toward: "low" | "high"): DoorSpec => {
  const m = (x0 + x1) / 2;
  return { x0, x1, y0: 0.95, y1: 2.88, glass: [[m - 0.18, m + 0.18, 1.62, 2.72]], opens: { kind: "plug", leaves: 1, toward } };
};

/** A Regionova arc: from (x0, y0) to (x1, y1) along the side, `rise` over that line at its middle, down to the bottom. */
function arc(x0: number, y0: number, x1: number, y1: number, rise: number, bottom: number, n = 14): Pt[] {
  const pts: Pt[] = [[x0, bottom]];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + rise * Math.sin(Math.PI * t)]);
  }
  pts.push([x1, bottom]);
  return x1 < x0 ? pts.reverse() : pts;
}

/** An arc rising from the bottom at x0 to `top` at x1 (a quarter sine), level from there to x2. */
function rise(x0: number, x1: number, x2: number, top: number, bottom: number, n = 10): Pt[] {
  const pts: Pt[] = [[x0, bottom]];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    pts.push([x0 + (x1 - x0) * t, bottom + (top - bottom) * Math.sin((Math.PI / 2) * t)]);
  }
  pts.push([x2, top], [x2, bottom]);
  return x1 < x0 ? pts.reverse() : pts;
}

/**
 * The 814 (photo-814-016-..., photo-814-020-..., photo-kurim-...; a projective fit along the
 * window row, 1.48 m pitch): the cab, the front door, six windows (the first without a transom),
 * a narrow window and the rear door against the gangway end.
 */
const MOTOR: Layout = {
  front: X_TIP, rear: -X_TIP, cab: true,
  windows: [
    win(2.74, 3.98, "window", false),
    ...[1.26, -0.22, -1.7, -3.18, -4.66].map((x) => win(x, x + 1.24, "window")),
    win(-5.47, -4.97, "narrow window", false),
  ],
  doors: [single(4.3, 5.13, "high"), single(-6.4, -5.62, "low")],
  bottom: [[-X_TIP, SOLE], [X_TIP, SOLE]],
  arcs: [arc(4.25, SOLE, -5.6, SOLE, 1.07, SOLE - 0.005, 18)],
  lime: [[-5.6, 4.25]],
  emblemX: 1.7, numberX: -1.2,
};

/** The 914's lowered middle: its bottom (model x of the original body), the double door and its low windows. */
const LOW_X: readonly [number, number] = [-3.42, 2.22];
const DOUBLE: DoorSpec = { x0: -1.25, x1: 0.25, y0: 0.62, y1: 2.66, glass: [[-1.12, -0.6, 1.55, 2.5], [-0.4, 0.12, 1.55, 2.5]], opens: { kind: "plug", leaves: 2 } };
const lowBottom = (dx: number, x0: number, x1: number): Pt[] => [
  [x0, SOLE], [LOW_X[0] + dx - 0.15, SOLE], [LOW_X[0] + dx, LOW], [LOW_X[1] + dx, LOW], [LOW_X[1] + dx + 0.15, SOLE], [x1, SOLE],
];

/**
 * The 914 (photo-motorova-jednotka-814-zeleznice-desna.jpg, its left side; photo-regionova-914-012-0.jpg,
 * its right side): the cab, a narrow window where the 010 had its door, a window, the lowered middle
 * with the double door between low windows (on the right side the WC's blank wall ahead of the door),
 * two windows of the raised rear compartment and the gangway end.
 */
const CONTROL: Layout = {
  front: X_TIP, rear: -X_TIP, cab: true,
  windows: [
    win(4.27, 4.86, "narrow window", false),
    win(2.74, 3.98, "window"),
    lowWin(0.98, 2.2, -1),
    lowWin(-3.1, -1.9),
    win(-4.75, -3.58, "window"),
    win(-6.2, -5.1, "window"),
  ],
  doors: [DOUBLE],
  bottom: lowBottom(0, -X_TIP, X_TIP),
  arcs: [arc(5.3, SOLE, 0.33, 1.25, 0.9, SOLE - 0.005, 16), rise(-1.33, -4.1, -X_TIP + 0.03, 1.96, LOW - 0.005)],
  lime: [[-X_TIP + 0.03, -1.33], [0.33, 4.12]],
  emblemX: 2.6, numberX: -5.0,
};

/** The 014: the 914's body on the original centre, two windows where the cab was, gangways at both ends. */
const MIDDLE: Layout = (() => {
  const dx = -ORIG;
  const sh = (w: Win): Win => ({ ...w, x0: w.x0 + dx, x1: w.x1 + dx });
  return {
    front: X_END_MID, rear: -X_END_MID, cab: false,
    windows: [win(4.4, 5.64, "window"), ...CONTROL.windows.slice(1).map(sh)],
    doors: [{ ...DOUBLE, x0: DOUBLE.x0 + dx, x1: DOUBLE.x1 + dx, glass: DOUBLE.glass.map(([a, b, y0, y1]) => [a + dx, b + dx, y0, y1] as [number, number, number, number]) }],
    bottom: lowBottom(dx, -X_END_MID, X_END_MID),
    arcs: [rise(0.33 + dx, 3.2, X_END_MID - 0.03, 1.96, LOW - 0.005), rise(-1.33 + dx, -4.0, -X_END_MID + 0.03, 1.96, LOW - 0.005)],
    lime: [[-X_END_MID + 0.03, -1.33 + dx], [0.33 + dx, X_END_MID - 0.03]],
    emblemX: 3.6, numberX: -5.0,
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

function bodyVolume(k: Cd814Kind, p: Paint): Volume {
  const L = LAYOUTS[k];
  const o = carLength(k) / 2;
  const front = L.cab ? L.front - D_JOIN : L.front;
  return {
    name: "body",
    section: SECTION,
    plan: [[L.rear + o, 1.5], [front + o, 1.5]],
    bottom: L.bottom.map(([x, y]): Pt => [Math.min(front, Math.max(L.rear, x)) + o, y]),
    bands: p.bands,
  };
}

// ---------------------------------------------------------------------------
// The cab end (d back from the face, lat to the viewer's right)

/**
 * The centreline face (photos 814 001, 814 016, 814 023): upright from the buffer beam to the lamp
 * mask, the mask leaning back 30 mm, the windscreen raked about 7 degrees to the cap, the cap
 * rounding into the roof.
 */
const PROFILE: Pt[] = [[SOLE, 0.03], [1.0, 0.0], [1.44, 0.0], [1.99, 0.03], [3.1, 0.17], [3.16, 0.22], [3.22, 0.3], [3.27, 0.42], [CROWN, D_JOIN]];
const CORNER: Pt[] = [[SOLE, 0.42], [2.0, 0.42], [3.1, 0.38], [3.2, 0.3], [CROWN, 0.05]];
const ROWS = [SOLE, 1.0, 1.2, 1.44, 1.6, 1.78, 1.91, 1.99, 2.3, 2.7, 3.0, 3.1, 3.16, 3.22, 3.27, CROWN];

/** The windscreen nearly the face's width, its frame wrapping onto the corners. */
const WS = { hw: 1.32, y0: 1.99, y1: 3.1, r: 0.16, rb: 0.06 };
function inWindscreen(q: NoseQuery, inset: number): boolean {
  if (q.side) return false;
  const al = Math.abs(q.lat);
  const [hw, y0, y1] = [WS.hw - inset, WS.y0 + inset, WS.y1 - inset];
  if (al > hw || q.y < y0 || q.y > y1) return false;
  const r = Math.max(0.02, WS.r - inset);
  if (al > hw - r && q.y > y1 - r) return Math.hypot(al - (hw - r), q.y - (y1 - r)) <= r;
  const rb = Math.max(0.02, WS.rb - inset / 2);
  if (al > hw - rb && q.y < y0 + rb) return Math.hypot(al - (hw - rb), q.y - (y0 + rb)) <= rb;
  return true;
}
/** The lamp mask under the windscreen, its foot's corners rounded. */
const MASK = { hw: 1.28, y0: 1.44, y1: 2.0, r: 0.24 };
function inMask(q: NoseQuery): boolean {
  if (q.side) return false;
  const al = Math.abs(q.lat);
  if (al > MASK.hw || q.y < MASK.y0 || q.y >= MASK.y1) return false;
  if (al > MASK.hw - MASK.r && q.y < MASK.y0 + MASK.r) return Math.hypot(al - (MASK.hw - MASK.r), q.y - (MASK.y0 + MASK.r)) <= MASK.r;
  return true;
}
/** The cab side window behind the corner. */
const CAB_WIN = { d0: 0.5, d1: 1.2, y0: 2.04, y1: 2.9, r: 0.1 };
const inCabWin = (q: NoseQuery, inset: number) =>
  q.side && inRoundRect(q.d, q.y, (CAB_WIN.d0 + CAB_WIN.d1) / 2, (CAB_WIN.y0 + CAB_WIN.y1) / 2, (CAB_WIN.d1 - CAB_WIN.d0) / 2 - inset, (CAB_WIN.y1 - CAB_WIN.y0) / 2 - inset, CAB_WIN.r - inset / 2);

function layers(p: Paint): NoseLayer[] {
  const out: NoseLayer[] = [];
  if (p.lower) {
    const [y1, mat] = p.lower;
    out.push({ mat, name: "lower", inside: (q) => q.y < y1 });
  }
  for (const [y0, y1, mat] of p.cabSide ?? []) out.push({ mat, name: `cab side ${mat}`, inside: (q) => q.side && q.y >= y0 && q.y < y1 });
  out.push(
    { mat: p.roof, name: "roof", inside: (q) => q.y >= EAVE && (q.side || q.d >= 0.55) },
    { mat: p.cap, name: "cap", inside: (q) => !q.side && q.d < 0.55 && Math.abs(q.lat) < WS.hw - 0.02 && q.y > WS.y1 },
    { mat: p.mask, name: "mask", inside: inMask },
    { mat: "black", name: "windscreen frame", inside: (q) => inWindscreen(q, 0) },
    { mat: "glass", name: "windscreen glass", inside: (q) => inWindscreen(q, 0.05) },
    { mat: "black", name: "cab window frame", inside: (q) => inCabWin(q, 0) },
    { mat: "glass", name: "cab window glass", inside: (q) => inCabWin(q, 0.04) },
  );
  return out;
}

function apronLayers(p: Paint): NoseLayer[] {
  const out: NoseLayer[] = [];
  if (p.apronEdge) out.push({ mat: p.apronEdge, name: "edge", inside: (q) => q.y < 0.37 });
  out.push({ mat: "black", name: "marker slots", inside: (q) => !q.side && Math.abs(q.lat) > 0.92 && Math.abs(q.lat) < 1.18 && q.y > 0.52 && q.y < 0.6 });
  return out;
}

/** The cab end at the +X end of car `car` (its face at X_TIP). */
function cabEnd(car: Car, p: Paint, number: string): void {
  const m = car.m;
  const e = 1;
  const n = new CabNose(m, {
    e, xTip: X_TIP, dJoin: D_JOIN, dSide: 0.45, profile: PROFILE, half: HALF, corner: CORNER,
    rows: ROWS, base: p.face, layers: layers(p), cols: [6, 3, 1, 2], capTop: p.roof, capBottom: "black",
  });
  m.scope("skin", () => n.draw());
  // the apron under the buffer beam, down to 0.24 m, tucked 5 mm inside the skin at its top
  const apron = new CabNose(m, {
      e, xTip: X_TIP, dJoin: 0.62, dSide: 0.5, profile: [[0.24, 0.1], [0.37, 0.07], [0.6, 0.045], [0.885, 0.035]],
      half: [[0.24, 1.36], [0.6, 1.46], [0.885, 1.494]], corner: [[0.24, 0.5], [0.885, 0.45]],
      rows: [0.24, 0.37, 0.52, 0.6, 0.885], base: p.apron, layers: apronLayers(p), cols: [5, 3, 1, 1], capBottom: "black", capTop: p.apron,
  });
  m.scope("apron", () => {
    apron.draw();
    const x = X_TIP - 0.62;
    m.scope("back", () => m.slab("black", [[x, 0.24, -1.35], [x, 0.24, 1.35], [x, 0.88, 1.49], [x, 0.88, -1.49]], [0.01, 0, 0]));
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      m.scope(s < 0 ? "upper left" : "upper right", () => n.lamp(s * 1.01, 1.84, 0.095, "lampWhite", "frame", 12, 0.01));
      m.scope(s < 0 ? "lower left" : "lower right", () => n.lamp(s * 0.97, 1.6, 0.075, "lampWhite", "frame", 12, 0.01));
      m.scope(s < 0 ? "tail left" : "tail right", () => apron.plate("lampRed", s * 1.05, 0.56, [[-0.11, -0.03], [0.11, -0.03], [0.11, 0.03], [-0.11, 0.03]], 0.004, 0.02));
    }
    m.scope("top", () => n.lamp(0, 3.17, 0.06, "lampWhite", "frame", 10, 0.0));
  });
  m.scope("emblem", () => {
    const h = 0.16;
    const w = h * 1.5385;
    n.decal(p.maskInk, emblem(-w / 2, 1.66, h, false));
    n.plate("black", 0, 1.53, [[-0.035, -0.05], [0.035, -0.05], [0.035, 0.05], [-0.035, 0.05]], 0.006, 0.01);
  });
  m.scope("running number", () => {
    const h = 0.1;
    n.decal(p.ink, strokeText(number, -1.28, 1.27, h, h * 0.58, h * 0.16));
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      const a: Pt = [s * 0.55, 2.08];
      const b: Pt = [s * 0.1, 2.25];
      const t = 0.012;
      n.decal("black", [[a[0], a[1] - t], [b[0], b[1] - t], [b[0], b[1] + t], [a[0], a[1] - t], [b[0], b[1] + t], [a[0], a[1] + t]], 0.06);
    }
  });
  // the mirrors folded against the cab sides, inside the 3.1 m envelope
  m.scope("mirrors", () => {
    for (const s of [-1, 1]) {
      const x = X_TIP - 0.44;
      block(m, "black", x - 0.2, x, 2.42, 2.7, ...(s > 0 ? [1.49, 1.545] : [-1.545, -1.49]) as [number, number]);
    }
  });
  // the buffers' square rubber heads on their housings, the screw coupling and the hoses
  m.scope("buffers", () => {
    const head = X_TIP + BUF;
    for (const [i, z] of [-0.875, 0.875].entries())
      m.scope(`buffer ${i + 1}`, () => {
        const pad = ngon(8, 0.215, Math.PI / 8, z, COUPLER_Y);
        m.sweep("rubber", "x", pad, head - 0.09, pad, head);
        const stock = ngon(10, 0.11, 0, z, COUPLER_Y);
        m.sweep("underframe", "x", stock, X_TIP - 0.01, stock, head - 0.09);
      });
    m.scope("coupling", () => car.c.coupling(e, car.sx(CD814_CAR), car.sx(CD814_CAR - BUF + 0.01), COUPLER_Y));
  });
  m.scope("hoses", () => {
    for (const lat of [-0.46, -0.36, 0.36, 0.46]) m.prism(Math.abs(lat) > 0.4 ? "hoseRed" : "black", ngon(6, 0.025, 0, X_TIP + 0.06, -lat), 0.42, 0.95);
  });
}

/** A gangway end on end e at model x `x`: the rubber frame and the end door with its light. */
function gangwayEnd(car: Car, v: Volume, e: number, lone: boolean): void {
  const m = car.m;
  m.scope("gangway", () => {
    m.scope("frame", () => car.c.endPanel(v, "rubber", e, { x0: -0.62, x1: 0.62, y0: 1.0, y1: 2.98 }, 0.006, 0.003));
    m.scope("door", () => car.c.endPanel(v, "endDoor", e, { x0: -0.42, x1: 0.42, y0: 1.05, y1: 2.9 }, 0.012, 0.004));
    m.scope("door light", () => car.c.endPanel(v, "glass", e, { x0: -0.28, x1: 0.28, y0: 2.0, y1: 2.72 }, 0.018, 0.004));
    const x = car.c.X(e > 0 ? v.plan[v.plan.length - 1]![0] : v.plan[0]![0]);
    if (lone) m.scope("diaphragm", () => block(m, "bellows", Math.min(x + e * 0.002, x + e * 0.16), Math.max(x + e * 0.002, x + e * 0.16), 1.12, 2.95, -0.6, 0.6));
  });
}

// ---------------------------------------------------------------------------
// A car

/** The Regionova's paint on the flat of side s: the lime panels, then the green arcs 2 mm prouder. */
function regionovaShapes(car: Car, L: Layout, s: number): void {
  const m = car.m;
  const z = (layer: number) => s * (1.5 + 0.004 + 0.002 * layer);
  m.scope("lime", () => {
    for (const [a, b] of L.lime) {
      // 1 cm inside the arcs' ends, so no end wall meets theirs
      const [x0, x1] = [a + 0.01, b - 0.01];
      m.slab("lime", [[x0, 0.9, z(0)], [x1, 0.9, z(0)], [x1, EAVE - 0.005, z(0)], [x0, EAVE - 0.005, z(0)]], [0, 0, -s * 0.003]);
    }
  });
  m.scope("arcs", () => {
    for (const a of L.arcs) m.slab("green", a.map(([x, y]): Vec3 => [x, y, z(1)]), [0, 0, -s * 0.003]);
  });
}

/** Draws one car of kind k, front (+X) at the cab or the 014's front gangway, centred between its buffer faces, into `m`. */
function drawCar(m: MeshBuilder, k: Cd814Kind, livery: Cd814Livery, number: string, lone: boolean): void {
  const p = PAINTS[livery];
  const L = LAYOUTS[k];
  const car = new Car({ ...p.palette, ...PALETTE }, frameOf(k), m);
  const B = (x0: number, x1: number, y0: number, y1: number) => bx(k, x0, x1, y0, y1);
  const doorLeaf = (d: DoorSpec) => B(d.x0, d.x1, d.y0, d.y1);
  const openings = [1, -1].flatMap((s) => L.doors.map((d) => car.c.doorOpening(s, doorLeaf(d), 0.03)));
  const body = car.volume(bodyVolume(k, p), openings);
  m.scope("body", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        if (p.shapes) m.scope("paint", () => regionovaShapes(car, L, s));
        m.scope("windows", () => {
          const counts = new Map<string, number>();
          for (const w of L.windows) {
            if (w.side !== undefined && w.side !== s) continue;
            const i = (counts.get(w.name) ?? 0) + 1;
            counts.set(w.name, i);
            m.scope(`${w.name} ${i}`, () => car.c.window(body, s, B(w.x0, w.x1, w.y0, w.y1), { fw: 0.055, round: 0.07, ...(w.bar !== undefined ? { sash: w.bar } : {}) }));
          }
        });
        m.scope("doors", () =>
          L.doors.forEach((d, i) =>
            m.scope(`door ${i + 1}`, () =>
              car.c.door(body, s, doorLeaf(d), p.door, {
                seam: 0.03,
                opens: d.opens,
                leafWork: (clip) => d.glass.forEach(([a, b, y0, y1], j) => {
                  const g = clip(B(a, b, y0, y1));
                  if (g) car.c.m.scope(`light ${j + 1}`, () => car.c.window(body, s, g, { fw: 0.035, frame: "rubber" }));
                }),
              }),
            ),
          ),
        );
        m.scope("steps", () => {
          for (const d of L.doors) block(m, "black", d.x0 + 0.06, d.x1 - 0.06, d.y0 - 0.33, d.y0 - 0.29, ...(s > 0 ? [1.2, 1.46] : [-1.46, -1.2]) as [number, number]);
        });
        if (p.logo) m.scope("logo", () => cdSideLogo(car, body, s, px(k, L.emblemX - 0.6, L.emblemX, 1.36, 1.62), p.logo!, { wordmark: true, number }));
        else {
          // the white CD emblem on the green arc, the running number beside it
          m.scope("emblem", () => {
            const h = 0.3;
            const w = h * 1.5385;
            const x0 = s > 0 ? L.emblemX - w / 2 : L.emblemX + w / 2;
            m.facets("lettering", emblem(x0, 1.12, h, s < 0).map(([u, y]): Vec3 => [u, y, s * 1.5085]), [0, 0, s]);
          });
          m.scope("running number", () => car.c.inscription(body, s, L.numberX + carLength(k) / 2, [{ text: number, y: 1.4, h: 0.09 }], 0.0085, "lettering"));
        }
      });
  });
  if (L.cab) m.scope("cab end", () => cabEnd(car, p, number));
  else m.scope("front end", () => {
    gangwayEnd(car, body, 1, lone);
    m.scope("buffers", () => {
      car.c.buffers(1, car.sx(CD014_CAR), car.sx(CD014_CAR - BUF), COUPLER_Y);
      m.scope("coupling", () => car.c.coupling(1, car.sx(CD014_CAR), car.sx(CD014_CAR - BUF), COUPLER_Y));
    });
  });
  m.scope("rear end", () => {
    gangwayEnd(car, body, -1, lone);
    m.scope("buffers", () => {
      car.c.buffers(-1, car.sx(0), car.sx(BUF), COUPLER_Y);
      m.scope("coupling", () => car.c.coupling(-1, car.sx(0), car.sx(BUF), COUPLER_Y));
    });
  });
  // the axles of the original body
  const orig = k === "middle" ? 0 : ORIG;
  m.scope("running gear", () => {
    for (const [i, d] of [1, -1].entries()) m.scope(`axle ${i + 1}`, () => car.c.axle(car.sx(orig + d * AXLE_HALF + carLength(k) / 2), WHEEL_R, SOLE));
  });
  // blocks below in model x
  const X = (x: number) => x;
  m.scope("underframe", () => {
    if (k === "motor") {
      m.scope("engine", () => block(m, "engine", X(-1.6), X(1.3), 0.3, SOLE - 0.01, -0.95, 0.95));
      m.scope("gearbox", () => block(m, "engine", X(1.3), X(2.4), 0.36, SOLE - 0.01, -0.6, 0.6));
      m.scope("cooler", () => block(m, "grey", X(-3.3), X(-1.9), 0.42, SOLE - 0.01, -1.25, 1.25));
      m.scope("fuel tank", () => tankX(car, 2.6 + CD814_CAR / 2, 3.5 + CD814_CAR / 2, 0.66, 0.6, 0.22));
      m.scope("batteries", () => block(m, "grey", X(-6.0), X(-5.3), 0.5, SOLE - 0.01, -1.1, 1.1));
    } else {
      // the raised ends' equipment either side of the lowered middle
      const dx = k === "middle" ? -ORIG : 0;
      m.scope("tanks", () => tankX(car, LOW_X[1] + dx + 0.35 + carLength(k) / 2, LOW_X[1] + dx + 1.3 + carLength(k) / 2, 0.66, 0.55, 0.2));
      m.scope("boxes", () => block(m, "grey", X(-6.0 + dx), X(-5.3 + dx), 0.5, SOLE - 0.01, -1.1, 1.1));
    }
  });
  m.scope("roof equipment", () => {
    if (k === "motor") {
      m.scope("exhaust", () => exhaust(car, -2.6 + CD814_CAR / 2, 0.35, 3.22, 3.45, 0.08));
      m.scope("cooler fan", () => block(m, "grey", X(-3.4), X(-2.8), 3.2, 3.33, -0.4, 0.4));
    }
    for (const [i, x] of (k === "motor" ? [2.0, -0.8] : [2.6, -2.4]).entries())
      m.scope(`ventilator ${i + 1}`, () => block(m, "grey", X(x - 0.25), X(x + 0.25), 3.22, 3.34, -0.25, 0.25));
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

const BELLOWS: Array<[number, number]> = [[-0.6, 1.0], [0.6, 1.0], [0.6, 2.98], [-0.6, 2.98]];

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
    x0: s.x0 + BUF, x1: s.x1 - (i === 0 ? 0 : BUF),
    draw: () => m.scope(`car ${i + 1}`, () => {
      const c = (s.x0 + s.x1) / 2;
      const draw = () => m.moved(([x, y, z]) => [x + (s.turned ? -c : c), y, z], () => drawCar(m, s.kind, livery, numbers[i]!, false));
      if (s.turned) m.turned(0, draw);
      else draw();
    }),
  })), COUPLER_Y, { profile: BELLOWS, folds: 4, depth: 0.03 }, 10, slots.slice(1).map((s) => s.x1));
  return m;
}

// ---------------------------------------------------------------------------
// The distant model

function carLod(k: Cd814Kind, livery: Cd814Livery, lone: boolean): UnitBody {
  const p = PAINTS[livery];
  const L = LAYOUTS[k];
  const items: SideItem[] = L.windows.filter((w) => w.side === undefined).map((w): SideItem => ({ kind: "window", box: px(k, w.x0, w.x1, w.y0, w.y1) }));
  const glass = L.doors.flatMap((d) => d.glass.map(([a, b, y0, y1]) => px(k, a, b, y0, y1)));
  // the Regionova's arcs and lime from afar: a green foot under the lime
  const v0 = bodyVolume(k, p);
  const v: Volume = p.shapes ? { ...v0, bands: [[LOW, 1.4, "green"], [1.4, EAVE, "lime"], [EAVE, 3.4, p.roof]] } : v0;
  const y0 = Math.min(...L.bottom.map(([, y]) => y));
  if (!L.cab) {
    const body = dmuBody(frameOf(k), v, { y0, items, glass });
    return lone ? body : { ...body, front: { ...body.front, hidden: true }, rear: { ...body.rear, hidden: true } };
  }
  const base: Array<[number, number, string]> = p.lower ? [[SOLE, p.lower[0], p.lower[1]], [p.lower[0], EAVE, p.face], [EAVE, CROWN, p.roof]] : [[SOLE, EAVE, p.face], [EAVE, CROWN, p.roof]];
  const face = paintOver(base, [MASK.y0, MASK.y1, p.mask], [WS.y1, EAVE + 0.15, p.cap]);
  const nose = noseEnd({ e: 1, xTip: X_TIP, profile: PROFILE, half: HALF, corner: CORNER, rows: ROWS }, face, [{ u: [-WS.hw, WS.hw], y: [WS.y0 + 0.03, WS.y1 - 0.03], mat: LOD_GLASS }]);
  const body = dmuBody(frameOf(k), v, { y0, items, glass, front: nose });
  return lone ? body : { ...body, rear: { ...body.rear, hidden: true } };
}

const carParts = (k: Cd814Kind, livery: Cd814Livery, dx: number, turned: boolean, section?: number) => {
  const p = PAINTS[livery];
  const T = (x: number) => (turned ? -(x + dx) : x + dx);
  const sec = section !== undefined ? { section } : {};
  const orig = k === "middle" ? 0 : ORIG;
  const parts = [{ ...axleParts([[T(orig - AXLE_HALF), WHEEL_R], [T(orig + AXLE_HALF), WHEEL_R]], SOLE), ...sec }];
  if (k === "motor") parts.push(underPart(Math.min(T(-3.3), T(2.4)), Math.max(T(-3.3), T(2.4)), 0.35, SOLE, 1.1, 50, section), roofPart(p.roof, Math.min(T(-3.4), T(-2.8)), Math.max(T(-3.4), T(-2.8)), 0.4, 0.4, 3.2, 3.33, section));
  return parts;
};

export function cd814Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD814_PARAMS, params);
  const livery = p.livery as Cd814Livery;
  const palette = { ...DMU_PALETTE, ...PALETTE, ...PAINTS[livery].palette };
  const unit = p.unit as Cd814Unit;
  if (unit !== "train") {
    const kind: Cd814Kind = unit === "motorCar" ? "motor" : unit === "drivingTrailer" ? "control" : "middle";
    return fitUnit({ palette, bodies: [carLod(kind, livery, true)], parts: carParts(kind, livery, 0, false) }, 100);
  }
  const slots = cd814Train(Number(p.cars));
  const bodies: UnitBody[] = [];
  const parts = slots.flatMap((s, i) => {
    const c = (s.x0 + s.x1) / 2;
    const b = carLod(s.kind, livery, false);
    bodies.push({ ...(s.turned ? turnBody(shiftBody(b, -c), 0) : shiftBody(b, c)), section: i });
    return carParts(s.kind, livery, s.turned ? -c : c, s.turned, i);
  });
  const sections: LodSections = {
    pivots: slots.map((s, i): Vec3 => (i === 0 ? [0, 0, 0] : [s.x1, COUPLER_Y, 0])),
    joints: slots.slice(1).map((s, i) => ({ sections: [i, i + 1] as [number, number], front: slots[i]!.x0 + BUF, rear: s.x1 - BUF, profile: BELLOWS })),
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
