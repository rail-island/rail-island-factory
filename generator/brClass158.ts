// The British Rail Class 158 "Express Sprinter" (BREL Derby, 1989-92): a
// two-car diesel unit of 22.57 m aluminium cars on air-sprung bogies. Built for
// the series design `proc-vehicle-br-class-158` (ukUnits.ts), which keeps the
// series kit's parameters (`unit`: one car or the two-car unit; `livery`) and
// figures; the cars are drawn here on the railcar kit the Class 142 uses
// (dmuKit.ts): the body, its windows, plug doors and paint. The cab end is
// brClass158Face.ts, the bogies, underfloor equipment and roof units are
// brClass158Gear.ts. See docs/models/uk-trains.md.
//
// Measured from the photographs in assets/br-class-158/ (SOURCES.md). Along the
// car: a projective fit x = f(k) over the nine equally spaced saloon windows of
// 158784 and 158774, scaled by the car's length (window pitch 1.74 m, the first
// window's front edge at 18.48 m from the inner end wall, 1.40 m wide). Heights:
// 87 and 99 px/m beside the first window (glass 2.00 to 2.80 m, eave 3.30 m).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { COACH_PALETTE, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { block } from "./vehicleParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { Car, DMU_PALETTE, sideNumber, type CarFrame, type PxBox, type SideItem } from "./dmuKit.ts";
import { articulate } from "./tramKit.ts";
import { LOD_GLASS, lodSideBox, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, dmuBody, fitUnit, noseEnd, paintOver, shiftBody, turnBody, underPart, type UnitBody } from "./lodUnits.ts";
import {
  C158_BOTTOM as BOTTOM, C158_CORNER, C158_CROWN as CROWN, C158_EAVE as EAVE, C158_GANGWAY as GANGWAY, C158_HALF as HALF,
  C158_JOIN, C158_PROFILE, C158_ROWS, cabEnd158, coupler158, gangway158, type C158FacePaint,
} from "./brClass158Face.ts";
import { bogie158, roofUnit158, underfloor158 } from "./brClass158Gear.ts";

export type C158Livery = "regional" | "northern";
export type C158Unit = "endCar" | "train";

/** One car over its coupling planes (m). */
export const C158_CAR = 22.57;
/** Body length from the inner end wall to the cab face; the couplers' reach beyond the cab face and the inner end. */
const LB = 21.9;
const FRONT = 0.33;
const INNER = 0.34;
/** The source x (0 at the inner end wall) of the car's centre between its coupling planes. */
const CENTRE = (LB + FRONT - INNER) / 2;
/** The bogies: centres 16.0 m apart about the car's centre, 2.6 m wheelbase, 0.84 m wheels. */
export const C158_BOGIES = 16.0;
const WHEELBASE = 2.6;
const WHEEL_R = 0.42;
const COUPLER_Y = 0.9;

// ---------------------------------------------------------------------------
// The liveries

interface Paint {
  palette: Record<string, MaterialSpec>;
  /** The sides' bands, bottom first; the last is the roof. */
  bands: Array<[number, number, string]>;
  roof: string;
  /** The door leaves' paint, the cab door then the inner one ("bands": the sides' own). */
  doors: [string, string];
  /** The step under each door. */
  step: string;
  /** The windows' frames. */
  frame: string;
  face: C158FacePaint;
  /** The side number's ink and the running number. */
  ink: string;
  number: string;
}

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });

const PAINTS: Record<C158Livery, Paint> = {
  // Regional Railways Express, photo-class-158-dmu-158819-...jpg and the diagram: two greys, the
  // navy window band, a navy and a light blue line under it, all of it carried over the door
  // leaves; the yellow end with one black window assembly, the valance's lip and sides grey
  regional: {
    palette: { rrGrey: c("#d3d6d8"), rrDark: c("#a3a7ab"), rrLow: c("#8f9398"), rrNavy: c("#1b2650"), rrLine: c("#27368a"), rrBlue: c("#4f86cc"), roofGrey: c("#6f7579", 0.6), leaf: c("#d28a2a") },
    bands: [
      [BOTTOM, 1.42, "rrLow"], [1.42, 1.6, "rrGrey"], [1.6, 1.7, "rrBlue"], [1.7, 1.745, "rrGrey"], [1.745, 1.83, "rrLine"], [1.83, 1.87, "rrGrey"],
      [1.87, 2.85, "rrNavy"], [2.85, 2.95, "rrGrey"], [2.95, 3.14, "rrDark"], [3.14, EAVE, "rrGrey"], [EAVE, EAVE + 0.035, "cantrail"], [EAVE + 0.035, 3.9, "roofGrey"],
    ],
    roof: "roofGrey", doors: ["bands", "bands"], step: "steel", frame: "rubber", ink: "letteringDark", number: "158 819",
    face: { side: "rrGrey", roof: "roofGrey", mask: true, leaf: "leaf", leafLight: true, plate: "plateBlack", valance: "cabYellow", valanceSide: "rrGrey", valanceLip: "rrGrey", number: "158819" },
  },
  // Northern, photo-20230929-northern-158784-brough.jpg: white sides, the blue panel over the cab
  // end back to a curve behind the first saloon window, white leaves in it and blue ones in the
  // white, the yellow end with three openings, the dark grey valance
  northern: {
    palette: { nWhite: c("#eceae6"), nBlue: c("#2f2d78"), nTeal: c("#35bccb"), nAmber: c("#f3bf55"), nPurple: c("#a857a6"), roofGrey: c("#6c7277", 0.6), lowGrey: c("#565860", 0.6) },
    bands: [[BOTTOM, EAVE, "nWhite"], [EAVE, EAVE + 0.035, "cantrail"], [EAVE + 0.035, 3.9, "roofGrey"]],
    roof: "roofGrey", doors: ["nWhite", "nBlue"], step: "stepYellow", frame: "rubber", ink: "letteringDark", number: "158 784",
    face: { side: "nBlue", roof: "roofGrey", mask: false, leaf: "cabYellow", leafLight: false, plate: "plateWorn", valance: "lowGrey", valanceSide: "lowGrey", valanceLip: "lowGrey", number: "158784" },
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  cabYellow: c("#f6b719"),
  cantrail: c("#d0693a"),
  numberWhite: c("#f3f4f2", 0.4),
  railWhite: c("#e4e6e6", 0.4),
  bellows: c("#26272a", 0.95),
  plateBlack: c("#232427", 0.75),
  plateWorn: c("#3d3f42", 0.7),
  recessBlack: c("#131416", 0.9),
  lampUnit: c("#565b60", 0.35),
  marker: c("#b5ad9c", 0.3),
  plateLight: c("#77797c", 0.6),
  stepYellow: c("#e3b024"),
  louvre: c("#4a4e52", 0.7),
  beacon: c("#e07a22", 0.4),
  endGrey: c("#4a4d51", 0.7),
  bag: c("#3a3835", 0.9),
  guard: c("#5a544b", 0.8),
  silencer: c("#5a4638", 0.75),
  roofUnit: c("#53575b", 0.7),
  bogie: c("#4b4640", 0.8),
  spring: c("#5f584e", 0.7),
  engine: c("#33322f", 0.85),
  tank: c("#4d4943", 0.8),
  grey: c("#66625b", 0.75),
  underframe: c("#2c2b29", 0.85),
  steel: c("#77726a", 0.6),
  wheel: c("#4a453f", 0.7),
};

// ---------------------------------------------------------------------------
// The body (source metres: x from the inner end wall to the cab face)

/** A box in source metres as the kit's native pixels (the side canvas 4 m tall). */
const px = (x0: number, x1: number, y0: number, y1: number): PxBox => [x0 * 10, (4 - y1) * 10, x1 * 10, (4 - y0) * 10];
const bx = (x0: number, x1: number, y0: number, y1: number): Box => ({ x0, x1, y0, y1 });

/** The body's section as [z, y], round from the right side's foot, over the crown and down the left side. */
const SECTION: Pt[] = [
  ...HALF.slice(0, -1).map(([y, z]): Pt => [z, y]),
  [0, CROWN],
  ...[...HALF.slice(0, -1)].reverse().map(([y, z]): Pt => [-z, y]),
];
const HW = 1.35;

const FRAME: CarFrame = { kx: 1, ky: 1, kz: 1, centre: CENTRE, sideH: 4, frontH: 4 };
/** The model x of the cab face, and the source x where the nose takes over. */
const X_TIP = LB - CENTRE;
const XJ = LB - C158_JOIN;

/** The window row: nine saloon windows, the cab's drop window, the narrow one by the inner end. */
const SILL = 2.0;
const HEAD = 2.8;
const PITCH = 1.74;
const FIRST = 18.48;
const GLASS_W = 1.4;
const CAB_DOOR: [number, number] = [19.22, 20.24];
const INNER_DOOR: [number, number] = [1.6, 2.62];
const CAB_WINDOW: [number, number] = [20.7, 21.42];
const SALOON: Array<[number, number]> = Array.from({ length: 9 }, (_, k): [number, number] => [FIRST - PITCH * k - GLASS_W, FIRST - PITCH * k]);
/** The windows with a hopper, counted from the cab: the car reads alike from both sides, so the right side's run from the other end. */
const hopper = (s: number, i: number): boolean => (s > 0 ? i === 3 || i === 8 : i === 0 || i === 5);
const DOOR_Y: [number, number] = [1.05, 3.24];
const DOORS = [CAB_DOOR, INNER_DOOR];
/** The windows as the distant model reads them. */
const WINDOWS: SideItem[] = SALOON.map(([a, b]): SideItem => ({ kind: "window", box: px(a, b, SILL, HEAD) }));

function bodyVolume(p: Paint): Volume {
  return { name: "body", section: SECTION, plan: [[0, HW], [XJ, HW]], bands: p.bands };
}

/** The body's half width at height y (below the eave). */
function halfAt(y: number): number {
  for (let i = 1; i < HALF.length; i++) {
    const [ya, za] = HALF[i - 1]!;
    const [yb, zb] = HALF[i]!;
    if (y <= yb + 1e-9) return za + ((y - ya) / (yb - ya)) * (zb - za);
  }
  return 0;
}

/**
 * Paint laid on the side's facets `proud` out from them (so neighbours meet) between heights y0 and y1, from its front
 * edge to its rear edge, each edge source x at the foot y0 and the top y1 (it may lean):
 * two triangles per facet of the section.
 */
function facetPanel(car: Car, s: number, mat: string, front: readonly [number, number], rear: readonly [number, number], y0: number, y1: number, proud = 0.002): void {
  const at = (e: readonly [number, number], y: number) => e[0] + ((y - y0) / (y1 - y0)) * (e[1] - e[0]);
  const ys = [y0, ...HALF.map((q) => q[0]).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
  for (let i = 1; i < ys.length; i++) {
    const [ya, yb] = [ys[i - 1]!, ys[i]!];
    const [za, zb] = [halfAt(ya), halfAt(yb)];
    // the facet's outward normal in the (z, y) plane
    const l = Math.hypot(yb - ya, zb - za);
    const [nz, ny] = [(yb - ya) / l, -(zb - za) / l];
    const P = (x: number, y: number, z: number): Vec3 => [car.X(x), y, s * (z + proud)];
    const [q0, q1, q2, q3] = [P(at(front, ya), ya, za), P(at(rear, ya), ya, za), P(at(rear, yb), yb, zb), P(at(front, yb), yb, zb)];
    car.m.facets(mat, [q0, q1, q2, q0, q2, q3], [0, ny, s * nz]);
  }
}

/** Flat triangles (source x, y) laid on side s, each corner `proud` off the skin at its height. */
function sideDecal(car: Car, s: number, mat: string, tris: Pt[], proud: number): void {
  car.m.facets(mat, tris.map(([x, y]): Vec3 => [car.X(x), y, s * (halfAt(y) + proud)]), [0, 0, s]);
}

/** Lettering on side s, centred at source x on the baseline y, reading left to right from outside. */
function lettering(car: Car, s: number, mat: string, text: string, x: number, y: number, h: number, w: number, gap: number, stroke: number): void {
  const half = strokeWidth(text, w, gap) / 2;
  sideDecal(car, s, mat, strokeText(text, x - s * half, y, h, w, gap, s < 0, stroke), 0.009);
}

/** Northern's sign: a disc of radius r about (x, y) with the white arch of its n. */
function roundel(car: Car, s: number, mat: string, x: number, y: number, r: number, proud: number): void {
  const disc: Pt[] = [];
  const at = (a: number, q: number): Pt => [x + q * Math.cos(a), y + q * Math.sin(a)];
  for (let i = 0; i < 16; i++) disc.push([x, y], at((i * Math.PI) / 8, r), at(((i + 1) * Math.PI) / 8, r));
  car.m.scope("disc", () => sideDecal(car, s, mat, disc, proud));
  // the arch: a half ring over two legs
  const arch: Pt[] = [];
  const [ro, ri, cy] = [r * 0.52, r * 0.3, y + r * 0.08];
  const bar = (p: Pt, q: Pt, u: Pt, v: Pt): void => { arch.push(p, q, u, p, u, v); };
  const on = (a: number, q: number): Pt => [x + q * Math.cos(a), cy + q * Math.sin(a)];
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(i * Math.PI) / 6, ((i + 1) * Math.PI) / 6];
    bar(on(a, ri), on(a, ro), on(b, ro), on(b, ri));
  }
  for (const k of [-1, 1]) bar([x + k * ri, y - r * 0.5], [x + k * ro, y - r * 0.5], [x + k * ro, cy], [x + k * ri, cy]);
  car.m.scope("arch", () => sideDecal(car, s, "numberWhite", arch, proud + 0.012));
}

/** The rear edge of Northern's blue panel by height: upright past the windows, sweeping forward below them. */
const SWEEP: Pt[] = [[BOTTOM, 17.12], [1.2, 16.86], [1.45, 16.6], [1.75, 16.36], [2.1, 16.15], [2.6, 15.98], [EAVE + 0.002, 15.88]];

/** The paint a livery lays over the bands of one side. */
function sidePaint(car: Car, livery: C158Livery, s: number): void {
  const m = car.m;
  // a hand over the nose's flat side, across the join
  const nose = XJ + 0.12;
  const [d0, d1] = [CAB_DOOR[0] + 0.01, CAB_DOOR[1] - 0.01];
  if (livery === "northern") {
    m.scope("end panel", () => {
      facetPanel(car, s, "nBlue", [nose, nose], [d1, d1], BOTTOM + 0.003, EAVE + 0.002);
      for (let i = 1; i < SWEEP.length; i++) {
        const [a, b] = [SWEEP[i - 1]!, SWEEP[i]!];
        facetPanel(car, s, "nBlue", [d0, d0], [a[1], b[1]], i === 1 ? BOTTOM + 0.003 : a[0], b[0]);
      }
      facetPanel(car, s, "nBlue", [d1, d1], [d0, d0], DOOR_Y[1] - 0.01, EAVE + 0.002);
      facetPanel(car, s, "nBlue", [d1, d1], [d0, d0], BOTTOM + 0.003, DOOR_Y[0] + 0.01);
    });
    m.scope("signs", () => {
      m.scope("amber", () => roundel(car, s, "nAmber", 18.4, 1.55, 0.22, 0.014));
      m.scope("teal", () => roundel(car, s, "nTeal", 17.72, 1.58, 0.28, 0.014));
      m.scope("purple", () => roundel(car, s, "nPurple", 17.22, 1.42, 0.13, 0.014));
    });
    m.scope("wordmark", () => {
      // the sign stands before the word as each side reads
      roundel(car, s, "nBlue", 13.6 - s * 1.25, 1.47, 0.29, 0.009);
      m.scope("name", () => lettering(car, s, "nBlue", "NORTHERN", 13.6 + s * 0.3, 1.36, 0.25, 0.2, 0.055, 0.045));
    });
    return;
  }
  // Regional Railways: the greys, the lines and the window band stop short of the yellow end
  m.scope("cab end paint", () => {
    facetPanel(car, s, "rrGrey", [nose, nose], [21.2, 20.75], BOTTOM + 0.003, 1.426);
    facetPanel(car, s, "rrGrey", [nose, nose], [20.95, 20.76], 1.596, 1.876);
    facetPanel(car, s, "rrGrey", [nose, nose], [21.44, 21.44], 1.876, 2.856);
    facetPanel(car, s, "rrGrey", [nose, nose], [d1, d1], 2.946, 3.146);
  });
  m.scope("name", () => lettering(car, s, "letteringDark", "REGIONAL RAILWAYS", 17.6, 1.465, 0.1, 0.075, 0.03, 0.017));
}

/** A window with rounded corners on side s: its frame, the glass, and a hopper's bar. */
function sideWindow(car: Car, body: Volume, s: number, [a, b]: readonly [number, number], y0: number, y1: number, frame: string, opens: boolean): void {
  car.c.window(body, s, bx(a, b, y0, y1), { frame, fw: 0.035, round: 0.09, thin: true });
  if (opens) car.m.scope("hopper", () => car.c.sidePanel(body, "frame", s, bx(a + 0.03, b - 0.03, 2.54, 2.575), 0.03, 0.01));
}

/** The cab's side: the drop window with its middle bar and the light under it, slanting to its foot. */
function cabWindow(car: Car, body: Volume, s: number, frame: string): void {
  const m = car.m;
  const [a, b] = CAB_WINDOW;
  m.scope("drop window", () => car.c.window(body, s, bx(a, b, 2.08, 2.84), { frame, fw: 0.035, round: 0.03, thin: true }));
  m.scope("bar", () => car.c.sidePanel(body, "rubber", s, bx((a + b) / 2 - 0.012, (a + b) / 2 + 0.012, 2.12, 2.8), 0.029, 0.008));
  const light = (mat: string, d: number, proud: number, deep: number): void => {
    const P = (x: number, y: number): Vec3 => [car.X(x), y, s * (halfAt(y) + proud)];
    m.slab(mat, [P(a + 0.02 + d, 1.9 - d), P(b - d, 1.9 - d), P(b - d, 1.66 + d), P(b - 0.06 - d, 1.61 + d), P(a + 0.2 + d * 0.6, 1.61 + d)], [0, 0, -s * deep]);
  };
  m.scope("quarter light", () => {
    m.scope("frame", () => light("rubber", 0, 0.012, 0.02));
    m.scope("glass", () => light("glass", 0.035, 0.02, 0.006));
  });
}

/** A double plug door: its leaves in the livery's paint, each with one tall round-ended light. */
function plugDoor(car: Car, body: Volume, p: Paint, s: number, i: number): void {
  const [a, b] = DOORS[i]!;
  const mid = (a + b) / 2;
  const w = 0.23;
  const lights = [mid - 0.255, mid + 0.255].map((x) => bx(x - w / 2, x + w / 2, 1.98, 2.82));
  car.c.door(body, s, bx(a, b, DOOR_Y[0], DOOR_Y[1]), p.doors[i]!, {
    seam: 0.03,
    opens: { kind: "plug", leaves: 2 },
    leafWork: (clip) =>
      lights.forEach((g, j) => {
        const r = clip(g);
        if (r) car.m.scope(`light ${j + 1}`, () => car.c.window(body, s, r, { frame: "rubber", fw: 0.03, round: 0.11, thin: true }));
      }),
  });
  car.m.scope("step", () => {
    const [z0, z1] = s > 0 ? [1.0, 1.33] : [-1.33, -1.0];
    block(car.m, p.step, car.X(a - 0.04), car.X(b + 0.04), 0.985, 1.02, z0, z1);
  });
}

/** The louvres and the hazard lamp under the eave, the brackets hanging over the bogies. */
function sideFittings(car: Car, body: Volume, s: number, paint: string): void {
  const m = car.m;
  for (const [i, x] of [12.55, 9.1].entries())
    m.scope(`louvre ${i + 1}`, () => {
      car.c.sidePanel(body, "louvre", s, bx(x - 0.2, x + 0.2, 2.98, 3.13), 0.01, 0.01);
      for (let k = 0; k < 3; k++) car.c.sidePanel(body, "black", s, bx(x - 0.17, x + 0.17, 3.0 + k * 0.045, 3.022 + k * 0.045), 0.017, 0.005);
    });
  m.scope("hazard lamp", () => car.c.sidePanel(body, "beacon", s, bx(10.79, 10.92, 2.98, 3.13), 0.03, 0.035));
  m.scope("gutter", () => {
    const [z0, z1] = s > 0 ? [1.235, 1.268] : [-1.268, -1.235];
    block(m, "roofDark", car.X(0.02), car.X(XJ - 0.05), EAVE + 0.041, EAVE + 0.064, z0, z1);
  });
  for (const [i, x] of [18.52, 3.37].entries())
    m.scope(`bolster bracket ${i + 1}`, () => {
      const [z0, z1] = s > 0 ? [1.2, 1.29] : [-1.29, -1.2];
      block(m, paint, car.X(x - 0.07), car.X(x + 0.07), 0.86, 1.16, z0, z1);
      block(m, "bogie", car.X(x - 0.05), car.X(x + 0.05), 0.5, 0.86, s > 0 ? 1.205 : -1.27, s > 0 ? 1.27 : -1.205);
      block(m, paint, car.X(x + 0.07), car.X(x + 0.32), 1.0, 1.06, z0, z1);
    });
}

// ---------------------------------------------------------------------------
// The inner end and the roof

/** The exhaust standing on the inner end wall beside the gangway, its smoke at the top. */
const EXHAUST: { x: number; z: number; r: number; top: number } = { x: -0.13, z: 0.92, r: 0.085, top: 3.6 };

function innerEnd(car: Car, lone: boolean): void {
  const m = car.m;
  // the plain end wall over the bands' ends, a hair inside the body's outline
  m.scope("end wall", () => m.slab("endGrey", SECTION.map(([z, y]): Vec3 => [car.X(-0.004), 2.4 + (y - 2.4) * 0.998, z * 0.998]), [0.01, 0, 0]));
  if (lone) m.scope("gangway", () => gangway158(m, -1, car.X(0), 0.3, "plateBlack", "endGrey", false));
  m.scope("coupler", () => coupler158(m, -1, car.X(-INNER), car.X(0.3)));
  m.scope("exhaust", () => {
    const u = EXHAUST;
    m.emit("smoke", [car.X(u.x), u.top, u.z], u.r);
    m.rod("exhaust", [car.X(u.x), 0.62, u.z], [car.X(u.x), u.top, u.z], u.r, 10);
    for (const y of [1.3, 2.3, 3.2]) block(m, "underframe", car.X(-0.13), car.X(0.02), y, y + 0.05, u.z - 0.1, u.z + 0.1);
    m.rod("exhaust", [car.X(-0.13), 0.7, u.z], [car.X(0.9), 0.75, 0.6], 0.08, 8);
  });
  // the buffing plates and the steps beside the coupler
  m.scope("headstock", () => block(m, "underframe", car.X(0.02), car.X(0.2), 0.6, BOTTOM + 0.004, -1.0, 1.0));
}

function roof(car: Car): void {
  const m = car.m;
  m.scope("ribs", () => {
    // the roof sheets' joints, hairlines from eave to eave
    const top = [...HALF.filter(([y]) => y > EAVE + 0.05), [CROWN, 0] as Pt];
    for (let k = 0; k < 6; k++) {
      const x = 2.76 + k * 3.52;
      for (const s of [-1, 1])
        for (let i = 1; i < top.length - 1; i++) {
          const [a, b] = [top[i - 1]!, top[i]!];
          const P = (dx: number, q: Pt): Vec3 => [car.X(x + dx), q[0] + 0.004, s * (q[1] + 0.003)];
          m.facets("roofDark", [P(-0.015, a), P(0.015, a), P(0.015, b), P(-0.015, a), P(0.015, b), P(-0.015, b)], [0, 1, s * 0.4]);
        }
    }
  });
  for (const [i, x] of [19.95, 2.1].entries())
    for (const s of [-1, 1]) m.scope(`air conditioning ${i * 2 + (s > 0 ? 2 : 1)}`, () => roofUnit158(m, car.X(x), s));
  m.scope("aerials", () => {
    // small cowls along the right of the crown
    for (const x of [14.6, 12.9, 9.8, 5.4]) block(m, "roofDark", car.X(x - 0.14), car.X(x + 0.14), 3.62, 3.79, 0.42, 0.62);
    block(m, "black", car.X(20.75), car.X(20.9), 3.7, 3.8, 0.4, 0.44);
  });
}

// ---------------------------------------------------------------------------
// A car

/** Draws one car, cab at +X and centred between its coupling planes, into `m`; `inner` draws its gangway (a lone car). */
function drawCar(m: MeshBuilder, livery: C158Livery, inner: boolean): void {
  const p = PAINTS[livery];
  const car = new Car(p.palette, FRAME, m);
  const body = car.volume(bodyVolume(p), car.doorways(DOORS.map(([a, b]) => px(a, b, DOOR_Y[0], DOOR_Y[1])), 0.03));
  m.scope("body", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        sidePaint(car, livery, s);
        m.scope("windows", () => {
          SALOON.forEach((w, i) => m.scope(`window ${i + 1}`, () => sideWindow(car, body, s, w, SILL, HEAD, p.frame, hopper(s, i))));
          m.scope("inner end window", () => sideWindow(car, body, s, [0.93, 1.23], SILL, HEAD, p.frame, false));
          m.scope("cab window", () => cabWindow(car, body, s, p.frame));
        });
        for (let i = 0; i < DOORS.length; i++) m.scope(`door ${i + 1}`, () => plugDoor(car, body, p, s, i));
        m.scope("running number", () => sideNumber(car, body, s, px(3.0, 4.3, 1.3, 1.4), p.number, p.ink));
        m.scope("fittings", () => sideFittings(car, body, s, livery === "northern" ? "nBlue" : "rrLow"));
      });
  });
  m.scope("cab end", () => cabEnd158(m, p.face, X_TIP, X_TIP + FRONT));
  m.scope("inner end", () => innerEnd(car, inner));
  m.scope("running gear", () => {
    m.scope("bogie 1", () => bogie158(car.c, car.X(CENTRE - C158_BOGIES / 2), -1, WHEELBASE, WHEEL_R, false));
    m.scope("bogie 2", () => bogie158(car.c, car.X(CENTRE + C158_BOGIES / 2), 1, WHEELBASE, WHEEL_R, true));
  });
  m.scope("underframe", () => underfloor158(m, (x) => car.X(x), BOTTOM));
  m.scope("roof equipment", () => roof(car));
}

const builder = (livery: C158Livery) => new MeshBuilder({ ...INTERIOR_PALETTE, ...COACH_PALETTE, ...DMU_PALETTE, ...PALETTE, ...PAINTS[livery].palette });

/** The bellows between the two cars' gangways. */
const BELLOWS: Array<[number, number]> = [[-GANGWAY.hw, GANGWAY.y0], [GANGWAY.hw, GANGWAY.y0], [GANGWAY.hw, 3.38], [GANGWAY.hw - 0.12, GANGWAY.y1], [-GANGWAY.hw + 0.12, GANGWAY.y1], [-GANGWAY.hw, 3.38]];

/** The Class 158: one car (default) or the two-car unit, in a livery. */
export function class158(unit: C158Unit, livery: C158Livery): MeshBuilder {
  const m = builder(livery);
  if (unit === "endCar") {
    drawCar(m, livery, true);
    return m;
  }
  const h = C158_CAR / 2;
  articulate({ m }, [
    { x0: INNER, x1: C158_CAR, draw: () => m.scope("car 1", () => m.moved(([x, y, z]) => [x + h, y, z], () => drawCar(m, livery, false))) },
    { x0: -C158_CAR, x1: -INNER, draw: () => m.scope("car 2", () => m.turned(0, () => m.moved(([x, y, z]) => [x + h, y, z], () => drawCar(m, livery, false)))) },
  ], COUPLER_Y, { profile: BELLOWS, folds: 4, depth: 0.03 }, 10, [0]);
  return m;
}

// ---------------------------------------------------------------------------
// The distant model

function carLod(livery: C158Livery, inner: boolean): UnitBody {
  const p = PAINTS[livery];
  const face = paintOver([[BOTTOM, 3.5, "cabYellow"], [3.5, CROWN, p.roof]]);
  const nose = noseEnd({ e: 1, xTip: X_TIP, profile: C158_PROFILE, half: HALF, corner: C158_CORNER, rows: C158_ROWS }, face, [{ u: [-1.17, 1.17], y: [1.7, 3.28], mat: LOD_GLASS }]);
  const body = dmuBody(FRAME, bodyVolume(p), { y0: BOTTOM, items: WINDOWS, front: nose, gap: 1.0 });
  return inner ? body : { ...body, rear: { ...body.rear, hidden: true } };
}

/** What stands off a car's body from afar: the bogies, the underfloor equipment, the valance and the gangway. */
function carParts(livery: C158Livery, dx: number, turned: boolean, section?: number): LodPart[] {
  const T = (x: number) => (turned ? -(x + dx) : x + dx);
  const sec = section !== undefined ? { section } : {};
  const f = PAINTS[livery].face;
  const span = (a: number, b: number): [number, number] => [Math.min(T(a), T(b)), Math.max(T(a), T(b))];
  const [v0, v1] = span(X_TIP - 0.5, X_TIP - 0.004);
  const [g0, g1] = span(X_TIP - 0.05, X_TIP + GANGWAY.reach);
  return [
    ...bogieParts([-1, 1].map((d) => [T((d * C158_BOGIES) / 2), WHEELBASE / 2 + WHEEL_R, section] as const), BOTTOM),
    underPart(T(5.2 - CENTRE), T(17.0 - CENTRE), 0.3, BOTTOM, 1.1, 60, section),
    { ...sec, optional: 55, draw: (m) => m.scope("valance", () => lodSideBox(m, f.valance, [[v0, VALANCE_FOOT], [v1, VALANCE_FOOT], [v1, BOTTOM], [v0, BOTTOM]], -1.02, 1.02)) },
    { ...sec, optional: 70, draw: (m) => m.scope("gangway", () => lodSideBox(m, "gangway", [[g0, GANGWAY.y0], [g1, GANGWAY.y0], [g1, GANGWAY.y1], [g0, GANGWAY.y1]], -GANGWAY.hw, GANGWAY.hw)) },
  ];
}
const VALANCE_FOOT = 0.25;

export function class158Lod(unit: C158Unit, livery: C158Livery): MeshBuilder {
  const paints: Record<string, MaterialSpec> = { ...DMU_PALETTE, ...PALETTE, ...PAINTS[livery].palette };
  const palette = { ...paints, gangway: paints.rubber! };
  if (unit === "endCar") return fitUnit({ palette, bodies: [carLod(livery, true)], parts: carParts(livery, 0, false) }, 100);
  const h = C158_CAR / 2;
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
