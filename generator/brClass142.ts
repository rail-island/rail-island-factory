// The British Rail Class 142 "Pacer" (BREL Derby and Leyland, 1985-87): a
// two-car diesel unit whose cars are Leyland National bus bodies, widened to
// 2.80 m, on four-wheeled wagon underframes. Built for the series design
// `proc-vehicle-br-class-142` (ukUnits.ts), which keeps the series kit's
// parameters (`unit`: one car or the two-car unit; `livery`) and figures; the
// cars are drawn here on the railcar kit (dmuKit.ts): the body, its 1.42 m
// window bays, folding doors, paint and lettering. The cab end is
// brClass142Face.ts, the axles, underframe and roof pod are brClass142Gear.ts.
// See docs/models/uk-trains.md.
//
// Measured from the photographs in assets/br-class-142/ (SOURCES.md): the
// cameras of 142080 and 142075 solved together over the window bays (pitch
// 1.42 m, a pane 1.19 m, sill 2.21 m, head 2.96 m), the axles 9.0 m apart and
// the 2.80 m width, then those of 142066, 142088, 142096 and 142017 over the
// same points. A car has a door by the cab on both sides and one by the inner
// end on its right side only; its left side has an eighth window there.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { COACH_PALETTE, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { Car, DMU_PALETTE, type CarFrame, type PxBox, type SideItem } from "./dmuKit.ts";
import { articulate } from "./tramKit.ts";
import { LOD_GLASS, lodSideBox, type LodPart, type LodSections } from "./lodKit.ts";
import { axleParts, dmuBody, fitUnit, noseEnd, paintOver, roofPart, shiftBody, turnBody, underPart, type UnitBody } from "./lodUnits.ts";
import {
  C142_BOTTOM as BOTTOM, C142_CORNER, C142_CROWN as CROWN, C142_EAVE as EAVE, C142_HALF as HALF, C142_JOIN, C142_LEDGE as LEDGE,
  C142_PROFILE, C142_ROWS, cabEnd142, type C142FacePaint,
} from "./brClass142Face.ts";
import { axle142, roofPod142, underframe142 } from "./brClass142Gear.ts";

export type C142Livery = "provincial" | "northern" | "walesTeal" | "provincialBlue" | "metro" | "walesWrap";
export type C142Unit = "endCar" | "train";

/** One car over its coupling planes (m): the coupler's head at the cab end, the bar coupling at the inner end. */
export const C142_CAR = 15.45;
/** Body length from the inner end wall to the cab face; the couplers' reach beyond the cab face and the inner end. */
const LB = 14.93;
const FRONT = 0.3;
const INNER = 0.22;
/** The source x (0 at the inner end wall) of the car's centre between its coupling planes. */
const CENTRE = (LB + FRONT - INNER) / 2;
/** The axles: 9.0 m apart about the car's centre, wheels 0.84 m. */
export const C142_WHEELBASE = 9.0;
const WHEEL_R = 0.42;
const COUPLER_Y = 1.0;

// ---------------------------------------------------------------------------
// The liveries

interface Paint {
  palette: Record<string, MaterialSpec>;
  /** The sides' bands, bottom first; the last is the roof. */
  bands: Array<[number, number, string]>;
  roof: string;
  /** The door leaves' frames and their kick panels; four narrow folding leaves as built, or two swinging ones. */
  door: string;
  kick: string;
  leaves: 2 | 4;
  /** The poles beside the doors, and whether one stands on the cab side of the door too. */
  pole: string;
  poles: 1 | 2;
  /** The windows' frames and the hoppers' bars. */
  frame: string;
  /** The door leaves' grab handles. */
  handle: string;
  /** The door button's plate and the steps. */
  button: string;
  step: string;
  /** The rubbing strip along the ledge and the fine seams. */
  rub: string;
  seam: string;
  face: C142FacePaint;
  /** The two cars' numbers, front and rear, with their ink, place (source x, foot y) and height. */
  cars: [string, string];
  ink: string;
  numberAt: [number, number, number];
}

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });

/** The body's shell stops at the cab nose. */
const XJ = LB - C142_JOIN;
/** The doorways along the car: behind the cab on both sides, by the inner end on the right side only. */
const CAB_DOOR: [number, number] = [12.12, 13.22];
const INNER_DOOR: [number, number] = [0.87, 1.87];
const DOOR_Y: [number, number] = [1.1, 3.0];

const TEAL = "#0a8593";
const CREAM = "#e9dfc4";
const walesFace = (destination: string, number: string): C142FacePaint =>
  ({ visor: "cabYellow", field: "fieldBlack", wrap: false, lip: "lipLine", lamps: "cluster", slots: "yellowShade", early: false, destination, number });

const PAINTS: Record<C142Livery, Paint> = {
  // the West of England's "Skipper" chocolate and cream, photo-142017-leaving-edale.jpg and
  // photo-inverness-to-kyle-exetertmd1420152x33210985-16304054314.jpg: the brown band under the windows, brown roof and doors
  provincial: {
    palette: { brown: c("#4b3023"), cream: c("#ece6d2"), roofBrown: c("#665450", 0.65), doorBrown: c("#33241d"), bodySeam: c("#b9b29c"), rub: c("#f3eedd") },
    bands: [[BOTTOM, LEDGE, "cream"], [LEDGE, 1.92, "brown"], [1.92, EAVE, "cream"], [EAVE, 3.8, "roofBrown"]],
    roof: "roofBrown", door: "doorBrown", kick: "doorBrown", frame: "paneTrim", handle: "black", leaves: 4, pole: "black", poles: 1, button: "black", step: "steel", rub: "rub", seam: "bodySeam",
    face: { visor: "cabYellow", field: "fieldBlack", wrap: false, lip: "yellowShade", lamps: "round", slots: "yellowShade", early: true, destination: "", number: "142017" },
    cars: ["55608", "55558"], ink: "lettering", numberAt: [2.45, 1.62, 0.1],
  },
  // Northern Rail, photo-halifax-pacer.jpg and photo-hugh-llewelyn-142-066-6420163195.jpg: deep blue ends,
  // the purple between them, the pale sweep behind the cab door
  northern: {
    palette: { nBlue: c("#2b2d8e"), nPurple: c("#7d4c9c"), nWhite: c("#d9dae4"), roofGrey: c("#5f676d", 0.6), hoodGrey: c("#4a535a", 0.5), doorPale: c("#c3c6d8"), poleYellow: c("#e5c21c"), bodySeam: c("#23246f"), rub: c("#8f8cc6") },
    bands: [[BOTTOM, EAVE - 0.02, "nBlue"], [EAVE - 0.02, EAVE, "cantrail"], [EAVE, 3.8, "roofGrey"]],
    roof: "roofGrey", door: "nBlue", kick: "doorPale", frame: "rubber", handle: "black", leaves: 2, pole: "poleYellow", poles: 2, button: "poleYellow", step: "stepWorn", rub: "rub", seam: "bodySeam",
    face: { visor: "hoodGrey", field: "fieldGrey", wrap: false, lip: "lipLine", lamps: "round", slots: "yellowShade", early: false, destination: "Leeds", number: "142096" },
    cars: ["55792", "55746"], ink: "lettering", numberAt: [14.35, 1.63, 0.12],
  },
  // Arriva Trains Wales, photo-142080-at-cardiff-central-29805614596.jpg: teal, the cream panel
  // from behind the cab door to the cab, the yellow line, the wordmark by the inner door
  walesTeal: {
    palette: { teal: c(TEAL), panelCream: c(CREAM), lineYellow: c("#e9bd2c"), doorPale: c("#9fc0d4"), roofDark: c("#625f5e", 0.65), buttonBrown: c("#a4552c"), bodySeam: c("#086b77"), rub: c("#7cc0c4") },
    bands: [[BOTTOM, EAVE - 0.02, "teal"], [EAVE - 0.02, EAVE, "cantrail"], [EAVE, 3.8, "roofDark"]],
    roof: "roofDark", door: "doorPale", kick: "doorPale", frame: "paneTrim", handle: "handleCream", leaves: 2, pole: "black", poles: 1, button: "buttonBrown", step: "stepWorn", rub: "rub", seam: "bodySeam",
    face: walesFace("Cheltenham", "142080"), cars: ["55776", "55730"], ink: "lettering", numberAt: [2.2, 1.25, 0.11],
  },
  // BR Provincial's blue, photo-castleford-railway-station-geograph-org-uk-332898.jpg: light blue,
  // the white line under the windows, the dark blue band, a pale roof
  provincialBlue: {
    palette: { darkBlue: c("#27408c"), lightBlue: c("#93b1d8"), white: c("#eef0f2"), doorGrey: c("#8593a3"), roofPale: c("#c3c8ce", 0.6), bodySeam: c("#7f9cc4"), rub: c("#b9cde8") },
    bands: [[BOTTOM, LEDGE, "lightBlue"], [LEDGE, 1.91, "darkBlue"], [1.91, 2.06, "white"], [2.06, EAVE, "lightBlue"], [EAVE, 3.8, "roofPale"]],
    roof: "roofPale", door: "doorGrey", kick: "doorGrey", frame: "paneTrim", handle: "black", leaves: 4, pole: "black", poles: 1, button: "buttonDull", step: "steel", rub: "rub", seam: "bodySeam",
    face: { visor: "cabYellow", field: "fieldBlack", wrap: false, lip: "yellowShade", lamps: "round", slots: "yellowShade", early: true, destination: "Leeds", number: "142088" },
    cars: ["55784", "55738"], ink: "lettering", numberAt: [2.3, 1.66, 0.1],
  },
  // West Yorkshire Metro, photo-wakefield-kirkgate-2.jpg: teal with the two greens' great N, a dark
  // foot, the black window panel running round the corners, the visor in the roof's paint
  metro: {
    palette: { mTeal: c("#1896ab"), lime: c("#a3d04a"), leaf: c("#86cf83"), footDark: c("#33302f", 0.8), roofDark: c("#5b6165", 0.6), poleYellow: c("#e5b52c"), doorTeal: c("#17788a"), bodySeam: c("#127c8e"), rub: c("#a5dbe2") },
    bands: [[BOTTOM, 1.2, "footDark"], [1.2, EAVE - 0.02, "mTeal"], [EAVE - 0.02, EAVE, "cantrail"], [EAVE, 3.8, "roofDark"]],
    roof: "roofDark", door: "doorTeal", kick: "doorTeal", frame: "paneTrim", handle: "black", leaves: 2, pole: "poleYellow", poles: 2, button: "buttonDull", step: "steel", rub: "rub", seam: "bodySeam",
    face: { visor: "roofDark", field: "fieldBlack", wrap: true, lip: "lipLine", lamps: "round", slots: "yellowShade", early: false, destination: "Sheffield", number: "142066" },
    cars: ["55762", "55716"], ink: "lettering", numberAt: [2.3, 1.82, 0.1],
  },
  // Transport for Wales' wrap over Arriva's teal, photo-142075-to-cardiff-central-at-treforest-
  // 48476252042.jpg: the navy panel from door to door, its Welsh slogan and web address
  walesWrap: {
    palette: { teal: c(TEAL), panelCream: c(CREAM), wrapNavy: c("#2a2836"), wrapRed: c("#c8202c"), doorPale: c("#a9cfe0"), roofDark: c("#8b8a8c", 0.6), buttonBrown: c("#c8622c"), stepYellow: c("#dcae34"), bodySeam: c("#086b77"), rub: c("#eef0ee") },
    bands: [[BOTTOM, EAVE - 0.02, "teal"], [EAVE - 0.02, EAVE, "cantrail"], [EAVE, 3.8, "roofDark"]],
    roof: "roofDark", door: "doorPale", kick: "doorPale", frame: "paneTrim", handle: "handleCream", leaves: 2, pole: "black", poles: 1, button: "buttonBrown", step: "stepYellow", rub: "rub", seam: "bodySeam",
    face: walesFace("Cardiff Central", "142075"), cars: ["55771", "55725"], ink: "lettering", numberAt: [2.2, 1.25, 0.11],
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  cabYellow: c("#f3b71d"),
  yellowShade: c("#b9820f"),
  lipLine: c("#c2501f"),
  cantrail: c("#c0603a"),
  fieldBlack: c("#1c1c20", 0.35),
  fieldGrey: c("#59626a", 0.45),
  panelBlack: c("#2a2b33", 0.45),
  frameBlack: c("#18181c", 0.6),
  screenGlass: { color: "#93a6b0", metallic: 0.1, roughness: 0.15, glass: true },
  deskCream: c("#d9d8c8", 0.7),
  blindGlass: { color: "#33392f", roughness: 0.2, glass: true },
  blindWhite: c("#b4b8b6", 0.5),
  blindText: c("#d6e04a", 0.4),
  lampHousing: c("#17171a", 0.4),
  marker: c("#dcdcd4", 0.3),
  buttonDull: c("#8d5a35"),
  paneTrim: c("#c9ced0", 0.35),
  bodySeam: c("#8a8a88"),
  ledLens: { color: "#e3cfca", roughness: 0.3, lamp: { role: "tail" } },
  lampRed: { color: "#a81e26", roughness: 0.3, lamp: { role: "tail" } },
  blindInk: c("#1e1f20", 0.5),
  handleCream: c("#e6e2d2"),
  roofSeam: c("#4d4f52", 0.8),
  hazard: c("#e2b62c"),
  beacon: c("#e07a3a", 0.4),
  wiper: c("#0d0d0f", 0.8),
  hoseRed: c("#a5241e", 0.6),
  hose: c("#54636b", 0.7),
  bellows: c("#26272a", 0.95),
  plough: c("#2c2a2b", 0.8),
  ploughEdge: c("#4a4038", 0.85),
  stepWorn: c("#6f665b", 0.8),
  plateLight: c("#d8d8d2", 0.5),
  recessBlack: c("#0c0c0d", 0.9),
  couplerHead: c("#45454a", 0.6),
  endGrey: c("#3e4145", 0.75),
  gear: c("#443d37", 0.85),
  gearLight: c("#6b6258", 0.8),
  spring: c("#574c42", 0.75),
  frameGrey: c("#5b534a", 0.8),
  cabinet: c("#524b44", 0.8),
  stay: c("#a9a59c", 0.7),
  rust: c("#6b4331", 0.85),
  engine: c("#2b2927", 0.85),
  tank: c("#565452", 0.65),
  underframe: c("#2b2826", 0.85),
  steel: c("#7d776f", 0.6),
  wheel: c("#4b453f", 0.7),
};

// ---------------------------------------------------------------------------
// The body (source metres: x from the inner end wall to the cab face)

/** A box in source metres as the kit's native pixels (the side canvas 4 m tall). */
const px = (x0: number, x1: number, y0: number, y1: number): PxBox => [x0 * 10, (4 - y1) * 10, x1 * 10, (4 - y0) * 10];
const bx = (x0: number, x1: number, y0: number, y1: number): Box => ({ x0, x1, y0, y1 });

/** The body's section as [z, y], round from the right side's foot, over the crown and down the left side. */
const SECTION: Pt[] = [
  ...HALF.slice(0, -1).map((q): Pt => [q[1], q[0]]),
  [0, CROWN],
  ...[...HALF.slice(0, -1)].reverse().map((q): Pt => [-q[1], q[0]]),
];
const HW = 1.38;

const FRAME: CarFrame = { kx: 1, ky: 1, kz: 1, centre: CENTRE, sideH: 4, frontH: 4 };
/** The model x of the cab face. */
const X_TIP = LB - CENTRE;

/** The window row: seven opening bays behind the cab door, the eighth fixed one on the left side. */
const SILL = 2.2;
const HEAD = 2.97;
const PITCH = 1.42;
const PANE_W = 1.2;
const FIRST = 11.745;
const HOPPER = 2.755;
const CAB_WINDOW: [number, number] = [13.37, 14.53];
const BAYS: Pt[] = Array.from({ length: 8 }, (_, k): Pt => [FIRST - PITCH * k - PANE_W, FIRST - PITCH * k]);
/** The windows as the distant model reads them. */
const WINDOWS: SideItem[] = [CAB_WINDOW as Pt, ...BAYS.slice(0, 7)].map((w): SideItem => ({ kind: "window", box: px(w[0], w[1], SILL, HEAD) }));

/** The doors of side s. */
const doorsOf = (s: number): Array<[number, number]> => (s > 0 ? [CAB_DOOR, INNER_DOOR] : [CAB_DOOR]);

function bodyVolume(p: Paint): Volume {
  return { name: "body", section: SECTION, plan: [[0, HW], [XJ, HW]], bands: p.bands };
}

/** The value of a table [y, v] at y, held beyond its ends. */
function tableAt(t: readonly Pt[], y: number): number {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [ya, va] = t[i - 1]!;
    const [yb, vb] = t[i]!;
    if (y <= yb + 1e-9) return va + ((y - ya) / (yb - ya)) * (vb - va);
  }
  return t[t.length - 1]![1];
}

const halfAt = (y: number): number => tableAt(HALF, y);

/**
 * Paint on side s between heights y0 and y1, from the source x `rear` to `front` (tables by height,
 * [y, x], or one x), 2 mm off the skin and following its facets, the doorways left clear.
 */
function sidePaint(car: Car, s: number, mat: string, rear: number | readonly Pt[], front: number | readonly Pt[], y0: number, y1: number, proud = 0.002): void {
  const a: readonly Pt[] = typeof rear === "number" ? [[0, rear]] : rear;
  const b: readonly Pt[] = typeof front === "number" ? [[0, front]] : front;
  const cuts = [...a, ...b, ...HALF].map((q) => q[0]).concat(DOOR_Y).filter((y) => y > y0 + 1e-4 && y < y1 - 1e-4);
  const ys = [...new Set([y0, ...cuts, y1])].sort((p, q) => p - q);
  for (let i = 1; i < ys.length; i++) {
    const [ya, yb] = [ys[i - 1]!, ys[i]!];
    const [za, zb] = [halfAt(ya), halfAt(yb)];
    const l = Math.hypot(yb - ya, zb - za);
    const [nz, ny] = [(yb - ya) / l, -(zb - za) / l];
    const P = (x: number, y: number, z: number): Vec3 => [car.X(x), y, s * (z + proud)];
    const [r0, r1, f0, f1] = [tableAt(a, ya), tableAt(a, yb), tableAt(b, ya), tableAt(b, yb)];
    // the free stretches of this row, front to rear, between the doorways it crosses
    const stretches: Pt[] = [];
    let hi = 99;
    for (const d of doorsOf(s)) {
      if (ya < DOOR_Y[0] - 1e-6 || yb > DOOR_Y[1] + 1e-6) continue;
      stretches.push([d[1], hi]);
      hi = d[0];
    }
    stretches.push([-99, hi]);
    for (const w of stretches) {
      const k = (x: number): number => Math.min(w[1], Math.max(w[0], x));
      const [b0, b1] = [k(f0), k(f1)];
      const [a0, a1] = [Math.min(k(r0), b0), Math.min(k(r1), b1)];
      if (b0 - a0 < 1e-4 && b1 - a1 < 1e-4) continue;
      const tris: Vec3[] = [];
      if (b0 - a0 > 1e-4) tris.push(P(a0, ya, za), P(b0, ya, za), P(b1, yb, zb));
      if (b1 - a1 > 1e-4) tris.push(P(a0, ya, za), P(b1, yb, zb), P(a1, yb, zb));
      car.m.facets(mat, tris, [0, ny, s * nz]);
    }
  }
}

/** Flat triangles (source x, y) laid on side s, each corner `proud` off the skin at its height. */
function sideDecal(car: Car, s: number, mat: string, tris: Pt[], proud: number): void {
  car.m.facets(mat, tris.map((q): Vec3 => [car.X(q[0]), q[1], s * (halfAt(q[1]) + proud)]), [0, 0, s]);
}

/** Lettering on side s on the baseline y, from the stretch xa..xb's reader's left edge: characters h high and w wide. */
function lettering(car: Car, s: number, mat: string, text: string, xa: number, xb: number, y: number, h: number, w: number, stroke: number): void {
  const tris: Pt[] = [];
  let u = s > 0 ? xa : xb;
  for (const ch of text) {
    // the stroke font has no w and no full stop: two v side by side, a dot
    if (ch === "w") for (const d of [0, 0.5]) tris.push(...strokeText("v", u + s * d * w, y, h, w * 0.55, 0, s < 0, stroke));
    else if (ch === ".") {
      const [a, b] = [u + s * (w * 0.5 - stroke * 0.6), u + s * (w * 0.5 + stroke * 0.6)];
      tris.push([a, y], [b, y], [b, y + stroke * 1.2], [a, y], [b, y + stroke * 1.2], [a, y + stroke * 1.2]);
    } else tris.push(...strokeText(ch, u, y, h, w, 0, s < 0, stroke));
    u += s * w * 1.24;
  }
  sideDecal(car, s, mat, tris, 0.008);
}

/** A ring on side s about (x, y), between radii r0 and r1, squeezed across by `k`. */
function sideRing(car: Car, s: number, mat: string, x: number, y: number, r0: number, r1: number, k: number, from = 0, to = 14): void {
  const at = (i: number, r: number): Pt => [x + s * k * r * Math.cos((i * Math.PI) / 7), y + r * Math.sin((i * Math.PI) / 7)];
  const tris: Pt[] = [];
  for (let i = from; i < to; i++) tris.push(at(i, r0), at(i, r1), at(i + 1, r1), at(i, r0), at(i + 1, r1), at(i + 1, r0));
  sideDecal(car, s, mat, tris, 0.008);
}

// ---------------------------------------------------------------------------
// The liveries' paint on the sides

/** Arriva's cream panel: its rear edge crossing the first window, its foot sweeping down towards the cab. */
const CREAM_REAR: Pt[] = [[2.31, 12.12], [2.43, 11.94], [2.51, 11.81], [3.01, 11.2], [EAVE - 0.02, 11.08]];
const CREAM_FOOT: Pt[] = [[1.7, 14.9], [1.72, 14.35], [1.75, 14.0], [1.8, 13.74], [1.86, 13.48], [1.92, 13.22]];

function walesPanel(car: Car, s: number): void {
  car.m.scope("cream panel", () => {
    sidePaint(car, s, "panelCream", CREAM_REAR, 12.4, 2.31, EAVE - 0.02);
    sidePaint(car, s, "panelCream", CREAM_FOOT, XJ, 1.705, 1.92);
    sidePaint(car, s, "panelCream", 12.9, XJ, 1.92, EAVE - 0.02);
    sidePaint(car, s, "panelCream", 12.4, 12.9, DOOR_Y[1], EAVE - 0.02);
  });
}

/** Northern's sweep, its rear and front edge; where the purple begins behind it. */
const SWEEP_REAR: Pt[] = [[1.48, 10.75], [1.52, 10.36], [1.56, 10.09], [1.63, 9.85], [1.71, 9.66], [1.85, 9.45], [2.02, 9.26], [2.24, 8.98], [2.6, 8.68], [EAVE - 0.02, 8.4]];
const SWEEP_FRONT: Pt[] = [[1.62, 11.72], [1.65, 11.5], [1.69, 11.31], [1.76, 11.12], [1.83, 10.97], [2.04, 10.62], [2.24, 10.36], [2.6, 10.1], [EAVE - 0.02, 9.86]];
const PURPLE_REAR: Pt[] = [[BOTTOM, 7.0], [1.19, 6.4], [1.41, 5.72], [1.58, 5.36], [1.76, 5.1], [2.0, 4.86], [2.28, 4.7], [EAVE - 0.02, 4.55]];

/** Metro's diagonals: the rising edges run 0.94 m up a metre, the falling ones 1.0. */
const rise = (x: number, y: number): Pt[] => [[1.2, x + (1.2 - y) / 0.94], [EAVE - 0.02, x + (EAVE - 0.02 - y) / 0.94]];
const fall = (x: number, y: number): Pt[] => [[1.2, x + (y - 1.2)], [EAVE - 0.02, x + y - (EAVE - 0.02)]];

function liveryPaint(car: Car, livery: C142Livery, s: number, which: 0 | 1): void {
  const m = car.m;
  const top = EAVE - 0.02;
  if (livery === "walesTeal") {
    walesPanel(car, s);
    m.scope("line", () => sidePaint(car, s, "lineYellow", s > 0 ? 5.2 : 2.0, s > 0 ? 11.55 : 8.35, 1.738, 1.772));
    m.scope("wordmark", () => {
      // the ring with its two strokes, the name, the two lines after it
      const x = s > 0 ? 2.62 : 11.1;
      sideRing(car, s, "lettering", x, 1.83, 0.135, 0.18, 0.95, 0, 14);
      sideDecal(car, s, "lettering", [[x - s * 0.07, 1.74], [x - s * 0.02, 1.74], [x + s * 0.08, 1.92], [x - s * 0.07, 1.74], [x + s * 0.08, 1.92], [x + s * 0.03, 1.92]], 0.008);
      const [a, b] = s > 0 ? [2.9, 4.1] : [9.62, 10.82];
      lettering(car, s, "lettering", "ARRIVA", a, b, 1.735, 0.19, 0.155, 0.047);
      const [d, e] = s > 0 ? [4.17, 5.1] : [8.62, 9.55];
      lettering(car, s, "lettering", "Trains Wales", d, e, 1.86, 0.085, 0.05, 0.012);
      lettering(car, s, "lettering", "Trenau Arriva Cymru", d, e, 1.735, 0.085, 0.04, 0.012);
    });
    return;
  }
  if (livery === "walesWrap") {
    walesPanel(car, s);
    const [a, b] = s > 0 ? [2.02, 11.86] : [0.6, 11.86];
    m.scope("wrap", () => sidePaint(car, s, "wrapNavy", a, b, 1.2, 2.03));
    m.scope("slogan", () => {
      // the operator's mark, the slogan and four lines of small print: Welsh on the front car, English on the rear
      const at = (d: number, w: number): [number, number] => (s > 0 ? [a + d, a + d + w] : [b - d - w, b - d]);
      const [r0, r1] = at(0.22, 0.24);
      sidePaint(car, s, "wrapRed", r0, r1, 1.68, 1.94, 0.004);
      const small = at(0.54, 1.3);
      lettering(car, s, "lettering", "TRAFNIDIAETH CYMRU", small[0], small[1], 1.82, 0.09, 0.05, 0.015);
      lettering(car, s, "lettering", "TRANSPORT FOR WALES", small[0], small[1], 1.68, 0.09, 0.05, 0.015);
      const big = at(1.95, 3.2);
      lettering(car, s, "lettering", which === 0 ? "DECHRAU TAITH NEWYDD" : "THE START OF A NEW JOURNEY", big[0], big[1], 1.67, 0.27, which === 0 ? 0.132 : 0.105, 0.042);
      for (const [i, w] of [1.5, 1.25, 1.4, 0.9].entries()) {
        const [l0, l1] = at(5.7, w);
        sidePaint(car, s, "lettering", l0, l1, 1.9 - i * 0.07, 1.918 - i * 0.07, 0.004);
      }
      const web = at(3.3, 1.9);
      lettering(car, s, "lettering", which === 0 ? "www.trc.cymru" : "www.tfw.wales", web[0], web[1], 1.24, 0.11, 0.085, 0.022);
    });
    return;
  }
  if (livery === "northern") {
    m.scope("purple", () => {
      sidePaint(car, s, "nPurple", PURPLE_REAR, SWEEP_REAR, 1.48, top);
      sidePaint(car, s, "nPurple", PURPLE_REAR, CAB_DOOR[0], BOTTOM + 0.003, 1.44);
      sidePaint(car, s, "nPurple", CAB_DOOR[1], XJ, BOTTOM + 0.003, 1.44);
    });
    m.scope("sweep", () => {
      sidePaint(car, s, "nWhite", SWEEP_REAR, SWEEP_FRONT, 1.62, top);
      sidePaint(car, s, "nWhite", SWEEP_REAR, 11.72, 1.48, 1.62);
      sidePaint(car, s, "nWhite", CAB_DOOR[1] + 0.06, XJ, 1.48, 1.6);
    });
    m.scope("wordmark", () => {
      const x = s > 0 ? 2.4 : 4.75;
      sideRing(car, s, "rub", x, 1.75, 0.06, 0.18, 1, 0, 14);
      const [a, b] = s > 0 ? [2.64, 4.59] : [2.54, 4.49];
      lettering(car, s, "lettering", "northern", a, b, 1.64, 0.27, 0.198, 0.048);
      const [d, e] = [6.13, 8.7];
      lettering(car, s, "lettering", "www.northernrail.org", d, e, 1.6, 0.15, 0.104, 0.027);
    });
    return;
  }
  if (livery === "metro") {
    m.scope("great N", () => {
      // the edges of the strokes; the greens change at the body's panel joints
      const [A, B, C, F] = [rise(6.46, 1.24), rise(8.34, 1.24), rise(11.05, 1.24), fall(9.03, 1.91)];
      const [J1, J2, J3] = [7.6, 9.02, 10.43];
      const [apex, head] = [2.45, 2.97];
      const [L, R] = [fall(J3, apex), rise(J3, apex)];
      m.scope("left stroke", () => {
        sidePaint(car, s, "leaf", A, J1, 1.202, 2.3);
        sidePaint(car, s, "lime", J1, B, 1.202, 1.9);
        sidePaint(car, s, "lime", J1, J2, 1.9, 2.3);
        sidePaint(car, s, "lime", A, J2, 2.3, head);
      });
      m.scope("falling stroke", () => {
        sidePaint(car, s, "leaf", F, J3, 1.202, 1.9);
        sidePaint(car, s, "leaf", J2, J3, 1.9, apex);
        sidePaint(car, s, "leaf", J2, L, apex, head);
        sidePaint(car, s, "lime", A, L, head, top);
      });
      m.scope("right stroke", () => {
        sidePaint(car, s, "lime", J3, C, 1.202, apex);
        sidePaint(car, s, "lime", R, CAB_DOOR[0], apex, DOOR_Y[1]);
        sidePaint(car, s, "lime", R, CAB_DOOR[1], DOOR_Y[1], top);
      });
    });
    return;
  }
  // British Rail's double arrow behind the cab door: two bars crossed by the zigzag of their heads
  m.scope("double arrow", () => {
    const [cx, cy, t] = [11.15, 1.665, 0.021];
    const lines: Pt[][] = [[[-0.225, 0.056], [0.225, 0.056]], [[-0.225, -0.056], [0.225, -0.056]], [[-0.1, 0.14], [0.1, 0.056], [-0.1, -0.056], [0.1, -0.14]]];
    const tris: Pt[] = [];
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const [p, q] = [line[i - 1]!, line[i]!];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const [dx, dy] = [((q[0] - p[0]) / l) * t, ((q[1] - p[1]) / l) * t];
        const at = (o: Pt, e: number, n: number): Pt => [cx + s * (o[0] + e * dx - n * dy), cy + o[1] + e * dy + n * dx];
        const [A, B, C, D] = [at(p, -0.6, -1), at(q, 0.6, -1), at(q, 0.6, 1), at(p, -0.6, 1)];
        tris.push(A, B, C, A, C, D);
      }
    sideDecal(car, s, "lettering", tris, 0.008);
  });
}

// ---------------------------------------------------------------------------
// Windows, doors and fittings

/** A saloon bay: a rounded pane in rubber, the hopper's silver bar and head. */
function bay(car: Car, body: Volume, p: Paint, s: number, w: Pt, opens: boolean): void {
  car.c.window(body, s, bx(w[0], w[1], SILL, HEAD), { frame: p.frame, fw: 0.024, round: 0.075, thin: true });
  if (!opens) return;
  car.m.scope("hopper", () => {
    car.c.sidePanel(body, "paneTrim", s, bx(w[0] + 0.034, w[1] - 0.034, HOPPER, HOPPER + 0.045), 0.02, 0.008);
    car.c.sidePanel(body, "paneTrim", s, bx(w[0] + 0.06, w[1] - 0.06, HEAD - 0.052, HEAD - 0.036), 0.018, 0.006);
  });
}

/** The cab's side window: a fixed head over two sliding panes. */
function cabWindow(car: Car, body: Volume, p: Paint, s: number): void {
  const [a, b] = CAB_WINDOW;
  car.c.window(body, s, bx(a, b, SILL - 0.02, HEAD), { frame: p.frame, fw: 0.026, round: 0.085, thin: true });
  car.m.scope("sliders", () => {
    car.c.sidePanel(body, "paneTrim", s, bx(a + 0.036, b - 0.036, 2.835, 2.858), 0.02, 0.008);
    for (const x of [13.72, 14.09]) car.c.sidePanel(body, "paneTrim", s, bx(x, x + 0.022, SILL + 0.02, 2.835), 0.018, 0.006);
    car.c.sidePanel(body, "paneTrim", s, bx(a + 0.06, b - 0.06, SILL + 0.018, SILL + 0.034), 0.02, 0.006);
  });
}

/** A door: narrow leaves glazed from the kick panel to their heads, the grab handles on the middle leaf's edge. */
function door(car: Car, body: Volume, p: Paint, s: number, d: readonly [number, number]): void {
  const [a, b] = [d[0], d[1]];
  const n = p.leaves;
  const w = (b - a - 0.06) / n;
  const lights = Array.from({ length: n }, (_, k): Box => bx(a + 0.03 + k * w + 0.03, a + 0.03 + (k + 1) * w - 0.03, n === 4 ? 1.36 : 1.46, 2.935));
  car.c.door(body, s, bx(a, b, DOOR_Y[0], DOOR_Y[1]), p.door, {
    seam: 0.03,
    opens: n === 4 ? { kind: "fold", leaves: 4 } : { kind: "swing", leaves: 2 },
    leafWork: (clip) => {
      // the coach's builder is the leaf's while a leaf is drawn
      lights.forEach((g, j) => {
        const r = clip(g);
        if (r) car.c.m.scope(`light ${j + 1}`, () => car.c.sidePanel(body, "glass", s, r, 0.016, 0.004));
      });
      if (p.kick !== p.door) {
        const r = clip(bx(a + 0.05, b - 0.05, DOOR_Y[0] + 0.05, 1.42));
        if (r) car.c.m.scope("kick panel", () => car.c.sidePanel(body, p.kick, s, r, 0.014, 0.003));
      }
      if (n === 2) {
        // two grab rails on the rear leaf's edge
        const r = clip(bx(a + 0.03 + w - 0.09, a + 0.03 + w - 0.03, 1.3, 2.42));
        if (r && r.x1 - r.x0 > 0.04) car.c.m.scope("handles", () => {
          for (const y of [1.36, 2.02]) {
            const z = halfAt(y + 0.2);
            block(car.c.m, p.handle, car.X(r.x0 + 0.008), car.X(r.x0 + 0.032), y, y + 0.38, ...side(s, z + 0.012, z + 0.028));
            for (const h of [y + 0.004, y + 0.352]) block(car.c.m, p.handle, car.X(r.x0 + 0.01), car.X(r.x0 + 0.03), h, h + 0.024, ...side(s, z + 0.005, z + 0.016));
          }
        });
      }
    },
  });
  car.m.scope("step", () => block(car.m, p.step, car.X(a - 0.05), car.X(b + 0.1), 1.045, 1.075, ...side(s, 1.0, 1.402)));
  car.m.scope("poles", () => {
    for (const x of p.poles === 2 ? [a - 0.12, b + 0.05] : [a - 0.12]) {
      const at = (y: number): Vec3 => [car.X(x), y, s * (halfAt(y) + 0.014)];
      car.m.rod(p.pole, at(1.43), at(2.72), 0.013, 6);
      for (const y of [1.55, 2.5]) block(car.m, "black", car.X(x) - 0.02, car.X(x) + 0.02, y, y + 0.06, ...side(s, 1.35, 1.392));
    }
  });
}

/** The ledge, the seams, the door buttons, the grille, the filler and the roof lamp along one side. */
function sideFittings(car: Car, body: Volume, p: Paint, livery: C142Livery, s: number): void {
  const m = car.m;
  const free: Pt[] = s > 0 ? [[0.02, INNER_DOOR[0] - 0.03], [INNER_DOOR[1] + 0.03, CAB_DOOR[0] - 0.03], [CAB_DOOR[1] + 0.03, XJ]] : [[0.02, CAB_DOOR[0] - 0.03], [CAB_DOOR[1] + 0.03, XJ]];
  m.scope("ledge", () => { for (const w of free) car.c.sidePanel(body, p.rub, s, bx(w[0], w[1], 1.402, 1.428), 0.012, 0.012); });
  m.scope("seams", () => {
    for (const w of free) for (const y of [1.515, 2.075]) if (livery !== "walesWrap" || y < 2 || w[0] > 12) car.c.sidePanel(body, p.seam, s, bx(w[0], w[1], y, y + 0.009), 0.0055, 0.003);
  });
  m.scope("gutter", () => block(m, p.roof, car.X(0.02), car.X(XJ - 0.01), EAVE + 0.02, EAVE + 0.04, ...side(s, 1.31, 1.352)));
  m.scope("buttons", () => {
    const xs = s > 0 ? [11.58, INNER_DOOR[1] + 0.16] : [11.58];
    if (p.poles === 2) xs.push(13.32);
    for (const x of xs) {
      car.c.sidePanel(body, p.button, s, bx(x, x + 0.13, 1.86, 2.06), 0.014, 0.006);
      car.c.sidePanel(body, "black", s, bx(x + 0.035, x + 0.095, 1.91, 2.01), 0.019, 0.004);
    }
  });
  if (s > 0 && livery !== "walesWrap") m.scope("grille", () => { for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) car.c.sidePanel(body, p.seam, s, bx(7.82 + k * 0.25, 8.02 + k * 0.25, 1.785 + j * 0.032, 1.8 + j * 0.032), 0.011, 0.004); });
  m.scope("filler", () => {
    car.c.sidePanel(body, "black", s, bx(9.28, 9.4, 1.24, 1.36), 0.01, 0.005);
    car.c.sidePanel(body, "plateLight", s, bx(9.42, 9.53, 1.29, 1.36), 0.01, 0.005);
  });
  m.scope("hazard lamp", () => {
    const x = car.X(7.0);
    m.slab("beacon", [[x - 0.07, 3.26, s * 1.292], [x + 0.07, 3.26, s * 1.292], [x + 0.07, 3.36, s * 1.225], [x - 0.07, 3.36, s * 1.225]], [0, -0.03, -s * 0.04]);
  });
}

// ---------------------------------------------------------------------------
// The inner end and the roof

/** The exhaust's stub over the roof's edge by the inner end, its smoke at the top. */
const EXHAUST: { x: number; z: number; r: number; top: number } = { x: 0.58, z: 0.95, r: 0.065, top: 3.7 };

function innerEnd(car: Car, lone: boolean): void {
  const m = car.m;
  // the plain end wall over the bands' ends, a hair inside the body's outline
  m.scope("end wall", () => m.slab("endGrey", SECTION.map((q): Vec3 => [car.X(-0.004), 2.3 + (q[1] - 2.3) * 0.998, q[0] * 0.998]), [0.01, 0, 0]));
  if (lone)
    m.scope("gangway", () => {
      // three folds of the bellows round the passage, the dark opening in the last
      for (const [i, d] of [0.02, 0.075, 0.13].entries()) block(m, "bellows", car.X(-d - 0.035), car.X(-d), 1.0 + i * 0.01, 3.02 - i * 0.01, -0.56 + i * 0.01, 0.56 - i * 0.01);
      block(m, "rubber", car.X(-0.14), car.X(0), 1.04, 2.98, -0.51, 0.51);
      block(m, "recessBlack", car.X(-0.171), car.X(-0.15), 1.1, 2.9, -0.38, 0.38);
    });
  m.scope("coupling bar", () => block(m, "coupler", car.X(-INNER), car.X(0.3), 0.72, 0.88, -0.09, 0.09));
  m.scope("headstock", () => block(m, "underframe", car.X(0.015), car.X(0.1), 0.6, BOTTOM + 0.004, -1.05, 1.05));
  m.scope("lamp brackets", () => { for (const s of [-1, 1]) block(m, "underframe", car.X(-0.05), car.X(0), 1.05, 2.9, ...side(s, 0.72, 0.76)); });
}

function roof(car: Car, p: Paint): void {
  const m = car.m;
  m.scope("ribs", () => {
    // the roof sheets' joints at every second bay, hairlines from eave to eave
    const arc: Pt[] = [...HALF.filter((q) => q[0] > EAVE + 0.02)];
    for (let k = 0; k < 9; k++) {
      const x = 1.8 + k * PITCH;
      for (const s of [-1, 1])
        for (let i = 1; i < arc.length; i++) {
          const [a, b] = [arc[i - 1]!, arc[i]!];
          const P = (dx: number, q: Pt): Vec3 => [car.X(x + dx), q[0] + 0.003, s * (q[1] + (q[1] > 0 ? 0.003 : 0))];
          m.facets("roofSeam", [P(-0.01, a), P(0.01, a), P(0.01, b), P(-0.01, a), P(0.01, b), P(-0.01, b)], [0, 1, s * 0.4]);
        }
    }
  });
  m.scope("pod", () => roofPod142(m, (x) => car.X(x), p.roof));
  m.scope("horn plate", () => {
    // the low ribbed plate behind the visor
    block(m, "black", car.X(13.62), car.X(14.4), 3.6, 3.685, -0.52, 0.52);
    m.sweep(p.roof, "z", [[car.X(13.2), 3.6], [car.X(13.62), 3.6], [car.X(13.62), 3.68]], -0.52, [[car.X(13.2), 3.6], [car.X(13.62), 3.6], [car.X(13.62), 3.68]], 0.52);
  });
  // the stack and its smoke, both through the builder's frame (the car's place in the train)
  m.scope("exhaust", () => {
    const u = EXHAUST;
    m.emit("smoke", [car.X(u.x), u.top, -u.z], u.r);
    m.prism("exhaust", ngon(8, u.r, Math.PI / 8, car.X(u.x), -u.z), 3.45, u.top);
  });
}

// ---------------------------------------------------------------------------
// A car

/** Draws one car, cab at +X and centred between its coupling planes, into `m`; `lone` draws its gangway, `which` its number (0 the front car). */
function drawCar(m: MeshBuilder, livery: C142Livery, lone: boolean, which: 0 | 1): void {
  const p = PAINTS[livery];
  const car = new Car(p.palette, FRAME, m);
  const openings = [1, -1].flatMap((s) => doorsOf(s).map((d) => car.c.doorOpening(s, bx(d[0], d[1], DOOR_Y[0], DOOR_Y[1]), 0.03)));
  const body = car.volume(bodyVolume(p), openings);
  m.scope("body", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("paint", () => liveryPaint(car, livery, s, which));
        m.scope("windows", () => {
          BAYS.forEach((w, i) => { if (i < 7 || s < 0) m.scope(`window ${i + 1}`, () => bay(car, body, p, s, w, i < 7)); });
          m.scope("cab window", () => cabWindow(car, body, p, s));
        });
        doorsOf(s).forEach((d, i) => m.scope(`door ${i + 1}`, () => door(car, body, p, s, d)));
        m.scope("running number", () => {
          const [x, y, h] = [p.numberAt[0], p.numberAt[1], p.numberAt[2]];
          const text = p.cars[which];
          const w = strokeWidth(text, h * 0.6, h * 0.144);
          lettering(car, s, p.ink, text, x - w / 2, x + w / 2, y, h, h * 0.6, h * 0.17);
        });
        m.scope("fittings", () => sideFittings(car, body, p, livery, s));
      });
  });
  m.scope("cab end", () => cabEnd142(m, p.face, X_TIP, X_TIP + FRONT));
  m.scope("inner end", () => innerEnd(car, lone));
  m.scope("running gear", () => {
    for (const [i, d] of [-1, 1].entries()) m.scope(`axle ${i + 1}`, () => axle142(car.c, car.X(CENTRE + (d * C142_WHEELBASE) / 2), d, WHEEL_R, 0.9));
  });
  m.scope("underframe", () => underframe142(m, (x) => car.X(x), BOTTOM, LB));
  m.scope("roof equipment", () => roof(car, p));
}

const builder = (livery: C142Livery) => new MeshBuilder({ ...INTERIOR_PALETTE, ...COACH_PALETTE, ...DMU_PALETTE, ...PALETTE, ...PAINTS[livery].palette });

/** A two-car unit's section spans and hinge: the front car on x > 0, the rear one turned on x < 0. */
const BELLOWS: Array<[number, number]> = [[-0.6, 1.0], [0.6, 1.0], [0.6, 2.95], [-0.6, 2.95]];

/** The Class 142: one car (default) or the two-car unit, in a livery. */
export function class142(unit: C142Unit, livery: C142Livery): MeshBuilder {
  const m = builder(livery);
  if (unit === "endCar") {
    drawCar(m, livery, true, 0);
    return m;
  }
  const h = C142_CAR / 2;
  articulate({ m }, [
    { x0: INNER, x1: C142_CAR, draw: () => m.scope("car 1", () => m.moved(([x, y, z]) => [x + h, y, z], () => drawCar(m, livery, false, 0))) },
    { x0: -C142_CAR, x1: -INNER, draw: () => m.scope("car 2", () => m.turned(0, () => m.moved(([x, y, z]) => [x + h, y, z], () => drawCar(m, livery, false, 1)))) },
  ], COUPLER_Y, { profile: BELLOWS, folds: 4, depth: 0.03 }, 10, [0]);
  return m;
}

// ---------------------------------------------------------------------------
// The distant model

function carLod(livery: C142Livery, inner: boolean): UnitBody {
  const p = PAINTS[livery];
  const face = paintOver([[BOTTOM, EAVE, "cabYellow"], [EAVE, CROWN, p.face.visor]], [2.0, 3.0, "panelBlack"]);
  const nose = noseEnd({ e: 1, xTip: X_TIP, profile: C142_PROFILE, half: HALF, corner: C142_CORNER, rows: C142_ROWS }, face, [{ u: [-1.12, 1.12], y: [2.03, 2.93], mat: LOD_GLASS }]);
  const body = dmuBody(FRAME, bodyVolume(p), { y0: BOTTOM, items: WINDOWS, front: nose, gap: 1.0 });
  return inner ? body : { ...body, rear: { ...body.rear, hidden: true } };
}

/** What stands off a car's body from afar: the axles, the underframe between them, the plough and the roof pod. */
function carParts(livery: C142Livery, dx: number, turned: boolean, section?: number): LodPart[] {
  const p = PAINTS[livery];
  const T = (x: number): number => (turned ? -(x + dx) : x + dx);
  const sec = section !== undefined ? { section } : {};
  const [a, b] = [T(X_TIP - 0.4), T(X_TIP - 0.13)];
  const [v0, v1] = [Math.min(a, b), Math.max(a, b)];
  return [
    { ...axleParts([[T(-C142_WHEELBASE / 2), WHEEL_R], [T(C142_WHEELBASE / 2), WHEEL_R]], BOTTOM), ...sec },
    { ...sec, optional: 40, draw: (m) => m.scope("plough", () => lodSideBox(m, "plough", [[v0, PLOUGH_FOOT], [v1, PLOUGH_FOOT], [v1, BOTTOM], [v0, BOTTOM]], -1.1, 1.1)) },
    underPart(T(3.9 - CENTRE), T(11.3 - CENTRE), 0.4, BOTTOM, 1.0, 50, section),
    roofPart(p.roof, T(5.9 - CENTRE), T(9.8 - CENTRE), 0.75, 0.75, 3.55, 3.84, section),
  ];
}
const PLOUGH_FOOT = 0.32;

export function class142Lod(unit: C142Unit, livery: C142Livery): MeshBuilder {
  const palette = { ...DMU_PALETTE, ...PALETTE, ...PAINTS[livery].palette };
  if (unit === "endCar") return fitUnit({ palette, bodies: [carLod(livery, true)], parts: carParts(livery, 0, false) }, 100);
  const h = C142_CAR / 2;
  const b = carLod(livery, false);
  const sections: LodSections = {
    pivots: [[0, 0, 0], [0, COUPLER_Y, 0]],
    joints: [{ sections: [0, 1], front: INNER, rear: -INNER, profile: BELLOWS }],
    maxBendDeg: 10,
  };
  return fitUnit({
    palette,
    bodies: [{ ...shiftBody(b, h), section: 0 }, { ...turnBody(shiftBody(b, h), 0), section: 1 }],
    parts: [...carParts(livery, h, false, 0), ...carParts(livery, h, true, 1)],
    sections,
  }, 200);
}
