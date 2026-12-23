// The Indian Railways WDM-2 (ALCO DL560C, 1962 - 1998), drawn on its own from
// photographs (assets/ir-wdm2/): both hoods and the cab under one trapezoid crown
// (a flat middle, sloping shoulders), the hoods' ends rounded in plan; the short
// hood's face with the body-coloured louvred grille, the winged crest or the V,
// the headlight and one marker beside it; the full-width cab, its door left of the
// short hood and right of the long one, the sand box with its louvre right of the
// short hood; the long hood with the dynamic brake and radiator grilles; the frame
// wide under the cab and narrower behind; hooped handrails at the four corners and
// no railing along the side; and the ALCO trimount trucks with their swan-neck
// bars. +X is the short hood ("F") end; docs/models/india-trains.md.
//
// Measured with the cameras of seven photographs solved together (17508 side-on,
// 18040, 17182, 16881, 16090, 17573, 17860; about 2 px a point), scaled by the published
// 17.12 m over the buffers, 12.834 m total wheelbase and 1,092 mm wheels.

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { block, coil, exhaust, extrude, paint, plate, side, tankX } from "./dieselParts.ts";
import { US_PALETTE, decalX, decalZ, endText, sideText, type UsHoodSpec, type UsLivery } from "./usHoodKit.ts";
import { LOD_GLASS, lodBands, type LodBand, type LodShell } from "./lodKit.ts";
import { locoLod } from "./lodLocos.ts";
import { MUGHALSARAI, PU, RE, VIJAYAWADA, WDM_HINDI, devanagariWord } from "./inWdm2Text.ts";

type P2 = readonly [number, number];

// ---------------------------------------------------------------------------
// Measures

const BUFFER = 17.12 / 2; // the buffer heads
const L = 7.97; // the headstock faces
const DECK = 1.73, SILL = 1.43;
/** The frame's half width under the cab and beside the long hood's front, and behind x = STEP. */
const WIDE = 1.35, NARROW = 1.22, STEP = 1.5;
const HEADSTOCK = { half: 1.27, y0: 0.87 };
const BUFFER_Y = 1.105, BUFFER_Z = 0.978;
/** The hoods: half width, the ends' corner radius in plan, the crown and the shoulder. */
const HALF = 0.87, R = 0.24, FLAT = HALF - R;
const CROWN = 4.06;
/** The roof's section over one half: height by |z|; its bend lies on the plan's middle corner point. */
const BEND = FLAT + R * Math.SQRT1_2;
const HOOD_ROOF: readonly P2[] = [[0, CROWN], [0.35, CROWN], [BEND, 3.835], [HALF, 3.77]];
const CAB_ROOF: readonly P2[] = [[0, 4.085], [0.35, 4.085], [1.29, 3.615], [1.38, 3.51], [1.38, 3.34]];
const CAB = { x0: 4.13, x1: 6.24, half: 1.37, eave: 3.36, foot: 1.68 };
const FRONT_FACE = 7.75, REAR_FACE = 7.73;
const BOX = { x1: 7.1, top: 2.52 };
const GRILLE = { half: 0.53, y0: 1.84, y1: 2.67 };
const RADIATOR = { x0: -7.17, x1: -4.62, y0: 1.86, y1: 3.33 };
/** The upper grilles: the radiator's and the dynamic brake's. */
const VENTS: ReadonlyArray<readonly [x0: number, x1: number, panes: number]> = [[-4.32, -3.26, 2], [1.71, 3.21, 3]];
const VENT_Y: P2 = [3.14, 3.64];
/** The small dark openings in the hood doors. */
const HATCHES: ReadonlyArray<readonly [number, number]> = [[-4.27, -3.84], [-3.6, -3.15], [2.78, 3.25]];
const DOOR_SEAMS = [-3.72, -2.97, -2.4, -1.84, -1.38, -0.88, -0.36, 0.08, 0.58, 0.99, 1.55, 2.0, 2.6, 3.36];
const RAIL_Y = 3.385;
const EXHAUST_X = -2.78;
const WHEEL_R = 1.092 / 2;
/** The axles' x from the middle, front truck (1.702 and 2.108 m apart, the short gap outward); the rear truck mirrors them. */
const AXLES = [6.417, 4.715, 2.607] as const;
const TRUCK_C = (AXLES[0] + AXLES[2]) / 2;

/** The body's measures in the hood kit's terms. */
export const WDM2_BODY: UsHoodSpec = {
  length: 17.12, endSill: L, deck: DECK, sillBottom: SILL, deckHalf: WIDE,
  hood: { x0: -REAR_FACE, x1: CAB.x0, half: HALF, top: CROWN, r: 0.29 },
  front: { kind: "highHood", x0: CAB.x1, x1: FRONT_FACE },
  cab: { x0: CAB.x0, x1: CAB.x1, half: CAB.half, top: 4.085, kind: "classic" },
  radiator: { x0: RADIATOR.x0, x1: RADIATOR.x1, kind: "grilles", fans: [-5.8], fanR: 0.8 },
  exhaustX: EXHAUST_X,
  trucks: {
    centre: TRUCK_C, sideFrame: "htc",
    spec: { axles: [AXLES[0] - TRUCK_C, AXLES[1] - TRUCK_C, AXLES[2] - TRUCK_C], wheelR: WHEEL_R, frameHalf: 2.4, frameTop: 1.05, frameBottom: 0.3, frameZ: [0.98, 1.14], primary: "coil", secondary: [], secondaryZ: 1.0, bolster: 1.1 },
  },
  tank: { x0: -1.5, x1: 1.5, y0: 0.45, half: 0.75 },
  ditchLights: false,
};

// ---------------------------------------------------------------------------
// Paint

export interface Wdm2Livery extends UsLivery {
  /** What the ends show: the Eastern Railway's winged crest, or the V hanging from the light band. */
  mark: "crest" | "vee";
  /** The headstocks' paint, and the lettering's on them and on the cab. */
  beam: string;
  sign: string;
}

const RAIL_YELLOW = paint("#d8ac24", 0.5);

/**
 * The maroon of 16090 of Mughalsarai shed (Eastern Railway, 1993; its long hood end from
 * 16537 beside it): a cream-yellow line high on the hoods that turns down into the crest
 * on both ends, the number in a lozenge on the long hood; the cab roof grey.
 */
function maroon(): Wdm2Livery {
  const body: Band[] = [[0, 9, "irBody"]];
  return {
    title: "Maroon, cream", railroad: "", letterH: 0.4, letterY: 1.0, number: "16090",
    palette: {
      irBody: paint("#6a2124", 0.6), irBand: paint("#e2c46a"), irRoof: paint("#5b2022", 0.7), irCabRoof: paint("#8f9396", 0.5), irFrame: paint("#242526", 0.85),
      irBeam: paint("#7a2422", 0.6), irRail: RAIL_YELLOW, irSeam: paint("#431416", 0.7), irSign: paint("#e2c46a"), irAmber: paint("#c98a1e", 0.3), irTruck: paint("#3b3632", 0.9), irAir: paint("#5b5046", 0.8), irGrid: paint("#4a4440", 0.8),
    },
    body, roof: "irRoof", cabRoof: "irCabRoof", frame: "irFrame",
    trucks: "irTruck", pilot: "irFrame", letter: "irBand", numberMat: "irBand", rails: "irRail",
    mark: "crest", beam: "irBeam", sign: "irSign",
  };
}

/**
 * Blue and cream (17182 of Vijayawada shed): dark blue, a cream band from the
 * door handles to the grab rail over the hoods and the cab, on the ends a cream V
 * hanging from it with a blue one let into its top; the headstocks red. No photograph
 * shows its short hood's face: it repeats the long hood's.
 */
function blue(): Wdm2Livery {
  const body: Band[] = [[0, 2.6, "irBody"], [2.6, 3.33, "irBand"], [3.33, 9, "irBody"]];
  return {
    title: "Blue, cream", railroad: "", letterH: 0.37, letterY: 1.06, number: "017182",
    palette: {
      irBody: paint("#1f3462", 0.55), irBand: paint("#dcd8b8"), irRoof: paint("#2a3550", 0.7), irCabRoof: paint("#8f9396", 0.5), irFrame: paint("#242526", 0.85),
      irBeam: paint("#a8322a", 0.6), irRail: RAIL_YELLOW, irSeam: paint("#152444", 0.7), irSign: paint("#d8ac24"), irAmber: paint("#c98a1e", 0.3), irTruck: paint("#36373a", 0.9), irAir: paint("#5b5046", 0.8), irDisc: paint("#e4e29a", 0.6), irGrid: paint("#454442", 0.8),
    },
    body, roof: "irRoof", cabRoof: "irCabRoof", frame: "irFrame",
    trucks: "irTruck", pilot: "irFrame", letter: "irBody", numberMat: "irBody", rails: "irRail",
    mark: "vee", beam: "irBeam", sign: "irSign",
  };
}

/** The WDM-2's schemes by the `livery` value (keys and titles as shipped). */
export const WDM2_LIVERIES: Record<string, Wdm2Livery> = { maroon: maroon(), blue: blue() };

// ---------------------------------------------------------------------------
// Helpers

/** A height table read at u. */
function heightAt(table: readonly P2[], u: number): number {
  for (let i = 1; i < table.length; i++) {
    const a = table[i - 1]!, b = table[i]!;
    if (u <= b[0] + 1e-9 && b[0] > a[0]) return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
  }
  return table[table.length - 1]![1];
}

/** The part of a convex polygon where coordinate `k` is at least (sign 1) or at most (sign -1) `at`. */
function cut(poly: readonly P2[], k: 0 | 1, at: number, sign: 1 | -1): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const dp = (p[k] - at) * sign, dq = (q[k] - at) * sign;
    if (dp >= 0) out.push(p);
    if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) {
      const t = dp / (dp - dq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

/** Whether a polygon has an area worth drawing. */
function solid(poly: readonly P2[]): boolean {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) > 2e-6;
}

/** A convex polygon (z, y) on the plane x = x facing e. */
function polyX(m: MeshBuilder, mat: string, x: number, e: number, poly: readonly P2[]): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < poly.length; i++) for (const q of [poly[0]!, poly[i]!, poly[i + 1]!]) pts.push([x, q[1], q[0]]);
  m.facets(mat, pts, [e, 0, 0]);
}

/** A wall (z, y) on the plane x = x facing e, painted by height. */
function wallX(m: MeshBuilder, bands: readonly Band[], x: number, e: number, poly: readonly P2[]): void {
  for (const b of bands) {
    const p = cut(cut(poly, 1, b[0], 1), 1, b[1], -1);
    if (p.length > 2 && solid(p)) polyX(m, b[2], x, e, p);
  }
}

/** A bent pipe through the points. */
function pipe(m: MeshBuilder, mat: string, r: number, pts: readonly Vec3[], n = 6): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n, i === 1 || i === pts.length - 1);
}

/** A strip of `w` across along a line in (x, y), as the two edges `plate` takes. */
function strip(line: readonly P2[], w: number): [Ring, Ring] {
  const a: Ring = [], b: Ring = [];
  for (let i = 0; i < line.length; i++) {
    const p = line[Math.max(0, i - 1)]!, q = line[Math.min(line.length - 1, i + 1)]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const nx = (-(q[1] - p[1]) / l) * w * 0.5, ny = ((q[0] - p[0]) / l) * w * 0.5;
    a.push([line[i]![0] + nx, line[i]![1] + ny]);
    b.push([line[i]![0] - nx, line[i]![1] - ny]);
  }
  return [a, b];
}

/** A rectangle with rounded corners in (u, v). */
function rounded(u0: number, u1: number, v0: number, v1: number, r: number, n = 3): P2[] {
  const out: P2[] = [];
  const corners: ReadonlyArray<readonly [number, number, number]> = [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 1], [u0 + r, v0 + r, 2], [u1 - r, v0 + r, 3]];
  for (const c of corners)
    for (let i = 0; i <= n; i++) {
      const a = ((c[2] + i / n) * Math.PI) / 2;
      out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
    }
  return out;
}

const rectOf = (u0: number, u1: number, v0: number, v1: number): P2[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

// ---------------------------------------------------------------------------
// A hood: from the cab to its end, the end's corners rounded in plan. `X` runs
// outward (x = e * X); a point of the wall is (s, y), s along the wall from the middle of
// the face, positive toward +z.

interface WallPoint {
  X: number;
  z: number;
  s: number;
  /** The outward normal. */
  nX: number;
  nz: number;
}

/** The hood's wall in plan from the cab on +z round the end to the cab on -z. */
function hoodPlan(face: number, cab: number): WallPoint[] {
  const right: WallPoint[] = [];
  const arc = (R * Math.PI) / 2;
  right.push({ X: cab, z: HALF, s: FLAT + arc + (face - R - cab), nX: 0, nz: 1 });
  for (let i = 0; i <= 4; i++) {
    const a = (i * Math.PI) / 8;
    right.push({ X: face - R + R * Math.sin(a), z: FLAT + R * Math.cos(a), s: FLAT + arc * (1 - i / 4), nX: Math.sin(a), nz: Math.cos(a) });
  }
  right.push({ X: face, z: 0.35, s: 0.35, nX: 1, nz: 0 });
  const left = right.map((p): WallPoint => ({ X: p.X, z: -p.z, s: -p.s, nX: p.nX, nz: -p.nz }));
  left.reverse();
  return [...right, ...left];
}

const FRONT_PLAN = hoodPlan(FRONT_FACE, CAB.x1);
const REAR_PLAN = hoodPlan(REAR_FACE, -CAB.x0);

/** A convex polygon (s, y) laid on the hood's wall, `d` off it, bent round the corners. */
function onWall(m: MeshBuilder, mat: string, e: number, plan: readonly WallPoint[], poly: readonly P2[], d: number): void {
  for (let i = 1; i < plan.length; i++) {
    const a = plan[i - 1]!, b = plan[i]!;
    const p = cut(cut(poly, 0, a.s, -1), 0, b.s, 1);
    if (p.length < 3 || !solid(p)) continue;
    const at = (q: P2): Vec3 => {
      const t = (q[0] - a.s) / (b.s - a.s);
      return [e * (a.X + a.nX * d + (b.X + b.nX * d - a.X - a.nX * d) * t), q[1], a.z + a.nz * d + (b.z + b.nz * d - a.z - a.nz * d) * t];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    m.facets(mat, pts, [e * (a.nX + b.nX), 0, a.nz + b.nz]);
  }
}

/** The hood's painted walls and its trapezoid roof. */
function hoodShell(m: MeshBuilder, l: Wdm2Livery, e: number, plan: readonly WallPoint[], cab: number): void {
  for (const b of l.body)
    for (let i = 1; i < plan.length; i++) {
      const p = plan[i - 1]!, q = plan[i]!;
      const wall: P2[] = [[p.s, DECK], [q.s, DECK], [q.s, heightAt(HOOD_ROOF, Math.abs(q.z))], [p.s, heightAt(HOOD_ROOF, Math.abs(p.z))]];
      const piece = cut(cut(wall, 1, b[0], 1), 1, b[1], -1);
      if (piece.length > 2 && solid(piece)) onWall(m, b[2], e, [p, q], piece, 0);
    }
  for (let i = 2; i + 1 < plan.length; i++) {
    const p = plan[i - 1]!, q = plan[i]!;
    const yp = heightAt(HOOD_ROOF, Math.abs(p.z)), yq = heightAt(HOOD_ROOF, Math.abs(q.z));
    const a: Vec3 = [e * p.X, yp, p.z], b: Vec3 = [e * q.X, yq, q.z], c: Vec3 = [e * cab, yq, q.z], d: Vec3 = [e * cab, yp, p.z];
    m.facets(l.roof, [a, b, c, a, c, d], [0, 1, 0]);
  }
}

/** Triangles read as a sign (u to the reader's right) on the hood's face. */
function signOnFace(m: MeshBuilder, mat: string, e: number, plan: readonly WallPoint[], quads: ReadonlyArray<ReadonlyArray<P2>>, d: number): void {
  for (const q of quads) onWall(m, mat, e, plan, q.map((p): P2 => [-e * p[0], p[1]]), d);
}

// ---------------------------------------------------------------------------
// The design

export function buildWdm2(l: Wdm2Livery): MeshBuilder {
  const m = new MeshBuilder({ ...US_PALETTE, ...l.palette });
  m.scope("frame", () => frame(m, l));
  m.scope("long hood", () => longHood(m, l));
  m.scope("short hood", () => shortHood(m, l));
  m.scope("cab", () => cab(m, l));
  m.scope("trucks", () => {
    m.scope("front truck", () => trimount(m, 1, l));
    m.scope("rear truck", () => trimount(m, -1, l));
  });
  m.scope("underframe", () => underframe(m, l));
  return m;
}

/** The distant model: the hoods and the cab under the trapezoid crown, the frame and the trucks. */
export function wdm2Lod(l: Wdm2Livery): MeshBuilder {
  const light: LodBand[] = l.mark === "crest" ? [[DECK, 3.6, "irBody"], [3.6, 3.77, "irBand"]] : lodBands(l.body, DECK, 3.77);
  const shell = (x0: number, x1: number, half: number, eave: number, side: readonly LodBand[], roof: string, extra: Partial<LodShell>): LodShell => ({
    y0: DECK, xc: (x0 + x1) / 2, tip: [[DECK, (x1 - x0) / 2], [CROWN, (x1 - x0) / 2]],
    hw: [[DECK, half], [eave, half], [CROWN, 0.35]],
    side: [...lodBands(side, DECK, eave), [eave, CROWN, roof]], end: [...lodBands(side, DECK, eave), [eave, CROWN, "irBody"]], roof, ...extra,
  });
  const cabRoof = l.cabRoof ?? l.roof;
  return locoLod({
    palette: { ...US_PALETTE, ...l.palette },
    shells: [
      shell(-REAR_FACE, CAB.x0, HALF, 3.77, light, l.roof, { ends: [-1] }),
      shell(CAB.x1, FRONT_FACE, HALF, 3.77, light, l.roof, { ends: [1] }),
      shell(CAB.x0, CAB.x1, CAB.half, 3.4, l.mark === "crest" ? l.body : [[DECK, 2.6, "irBody"], [2.6, 3.4, "irBand"]], cabRoof, { end: [[DECK, 3.4, "irBody"], [3.4, CROWN, cabRoof]], sideWindows: [{ u: [4.78, 5.59], y: [2.6, 3.28], mat: LOD_GLASS }] }),
    ],
    boxes: [
      { name: "frame", mat: l.frame, x: [-L, L], y: [SILL, DECK], w: 1.3 },
      { name: "front grille", mat: "irSeam", x: [FRONT_FACE - 0.1, FRONT_FACE + 0.02], y: [GRILLE.y0, GRILLE.y1], w: GRILLE.half, top: false, optional: 25 },
      { name: "tank", mat: l.frame, x: [-1.4, 1.1], y: [0.5, SILL], w: 1.15, top: false, optional: 35 },
      ...[-1, 1].map((e) => ({ name: "headstock", mat: l.beam, x: (e > 0 ? [L - 0.2, L + 0.01] : [-L - 0.01, -L + 0.2]) as [number, number], y: [0.3, SILL + 0.2] as [number, number], w: HEADSTOCK.half, top: false as const, optional: 30 })),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * TRUCK_C, half: 2.4, top: 1.05 })),
  }, 100);
}

// ---------------------------------------------------------------------------
// The frame, the headstocks and the corners

function frame(m: MeshBuilder, l: Wdm2Livery): void {
  m.scope("deck", () => {
    block(m, "walk", STEP, L - 0.1, DECK - 0.04, DECK, -WIDE, WIDE);
    block(m, "walk", -L + 0.1, STEP, DECK - 0.04, DECK, -NARROW - 0.02, NARROW + 0.02);
  });
  m.scope("sills", () => {
    block(m, l.frame, STEP, L - 0.55, SILL, DECK - 0.04, -WIDE + 0.01, WIDE - 0.01);
    block(m, l.frame, -L + 0.55, STEP, SILL, DECK - 0.04, -NARROW, NARROW);
    // the frame's middle over the trucks
    block(m, "underframe", -L + 0.58, L - 0.58, 1.15, SILL, -0.84, 0.84);
    for (const sd of [-1, 1]) {
      // the deeper plate under the wide part, and the drain where the frame narrows
      block(m, l.frame, STEP, 4.1, 1.23, SILL, ...side(sd, WIDE - 0.08, WIDE - 0.02));
      extrude(m, "black", "x", ngon(8, 0.05, 0, sd * (NARROW + 0.07), 1.58), [STEP - 0.012, STEP]);
    }
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      m.scope("headstock", () => {
        block(m, l.beam, ...along(L - 0.1, L), HEADSTOCK.y0, DECK - 0.05, -HEADSTOCK.half, HEADSTOCK.half);
        // the frame's dark end behind it, between the steps
        block(m, "underframe", ...along(L - 0.57, L - 0.1), 0.84, DECK - 0.045, -0.93, 0.93);
        // the deck's lip, bowed out over the beam
        const lip: Ring = [[L - 0.1, -1.34], [L + 0.04, -1.34], [L + 0.2, -0.95], [L + 0.2, 0.95], [L + 0.04, 1.34], [L - 0.1, 1.34]];
        m.slab(l.beam, lip.map(([x, z]): Vec3 => [e * x, DECK + 0.01, z]), [0, -0.06, 0]);
        // the oval eyes in the upper corners
        for (const sd of [-1, 1]) {
          const z = sd * 1.12;
          extrude(m, l.beam, "x", ngon(10, 0.105, 0, z, 1.47), along(L, L + 0.018));
          extrude(m, "black", "x", ngon(8, 0.062, 0, z, 1.47), along(L + 0.018, L + 0.022));
        }
        endText(m, l.sign, l.number, e, L + 0.004, e * 0.6, 1.33, 0.15, 0.076, 0.022);
        if (l.mark === "crest") endText(m, l.sign, "WDM2", e, L + 0.004, e * -0.6, 1.33, 0.15, 0.1, 0.022);
        else signOnBeam(m, l.sign, e, devanagariWord(WDM_HINDI, 0.6, 1.46, 0.13, 0.02, 0.95));
      });
      m.scope("lamps", () => {
        // the two lamps on the lip: a clear ring round the red tail lamp
        for (const z of [e * 0.93, e * -0.72]) {
          const y = DECK + 0.13;
          block(m, l.beam, ...along(L + 0.0, L + 0.15), DECK + 0.01, DECK + 0.24, z - 0.105, z + 0.105);
          extrude(m, "steel", "x", ngon(10, 0.088, 0, z, y), along(L + 0.15, L + 0.165));
          extrude(m, "lampHead", "x", ngon(10, 0.074, 0, z, y), along(L + 0.165, L + 0.172));
          extrude(m, "lampRed", "x", ngon(8, 0.036, 0, z, y), along(L + 0.172, L + 0.178));
        }
      });
      m.scope("jumper box", () => {
        const z = e * 0.66;
        block(m, l.beam, ...along(L - 0.14, L), DECK + 0.01, DECK + 0.5, z - 0.13, z + 0.13);
        extrude(m, l.beam, "x", ngon(8, 0.08, 0, z, DECK + 0.37), along(L, L + 0.11));
      });
      m.scope("buffers", () => {
        for (const z of [-BUFFER_Z, BUFFER_Z])
          m.scope(z * e < 0 ? "left buffer" : "right buffer", () => {
            block(m, "underframe", ...along(L, L + 0.03), BUFFER_Y - 0.19, BUFFER_Y + 0.17, z - 0.19, z + 0.19);
            extrude(m, "underframe", "x", ngon(10, 0.145, 0, z, BUFFER_Y), along(L + 0.03, L + 0.33));
            extrude(m, "steel", "x", ngon(8, 0.105, 0, z, BUFFER_Y), along(L + 0.33, BUFFER - 0.045));
            m.scope("head", () => extrude(m, "spring", "x", ngon(18, 0.23, 0, z, BUFFER_Y), along(BUFFER - 0.045, BUFFER)));
          });
      });
      m.scope("coupling", () => {
        block(m, "underframe", ...along(L, L + 0.22), BUFFER_Y - 0.16, BUFFER_Y + 0.17, -0.27, 0.27);
        block(m, "bogie", ...along(L + 0.22, L + 0.46), BUFFER_Y - 0.12, BUFFER_Y + 0.13, -0.14, 0.17);
        block(m, "spring", ...along(L + 0.3, L + 0.42), BUFFER_Y - 0.36, BUFFER_Y - 0.12, -0.05, 0.05);
      });
      m.scope("hoses", () => {
        for (const z of [-0.46, -0.36, 0.44])
          pipe(m, "black", 0.028, [[e * (L + 0.02), 1.02, z], [e * (L + 0.16), 0.94, z], [e * (L + 0.22), 0.66, z * 0.92], [e * (L + 0.16), 0.46, z * 0.72]], 5);
      });
      m.scope("cattle guard", () => cattleGuard(m, e));
      m.scope("steps", () => {
        for (const sd of [-1, 1]) {
          const z: [number, number] = side(sd, 0.95, 1.33);
          for (const y of [0.5, 0.9, 1.31]) block(m, "spring", ...along(L - 0.55, L - 0.1), y, y + 0.03, ...z);
          block(m, l.frame, ...along(L - 0.58, L - 0.55), 0.46, SILL, ...z);
          block(m, l.frame, ...along(L - 0.54, L - 0.1), 0.5, 0.84, ...side(sd, 0.9, 0.95));
        }
      });
      m.scope("handrails", () => cornerRails(m, l, e));
    });
}

/** Quads read as a sign on the headstock's face. */
function signOnBeam(m: MeshBuilder, mat: string, e: number, quads: ReadonlyArray<ReadonlyArray<P2>>): void {
  for (const q of quads) polyX(m, mat, e * (L + 0.004), e, q.map((p): P2 => [-e * p[0], p[1]]));
}

/** The cattle guard: a grid of bars bowed out under the headstock, its side plates and the two rail guards. */
function cattleGuard(m: MeshBuilder, e: number): void {
  const plan: readonly P2[] = [[L - 0.03, -1.24], [L + 0.1, -0.78], [L + 0.1, 0.78], [L - 0.03, 1.24]];
  const at = (k: number, y: number): Vec3 => [e * plan[k]![0], y, plan[k]![1]];
  for (const y of [0.3, 0.42, 0.54, 0.66, 0.78]) {
    const r = y === 0.3 ? 0.03 : 0.018;
    for (let k = 1; k < plan.length; k++) m.rod("underframe", at(k - 1, y), at(k, y), r, 4);
  }
  for (let i = 0; i <= 10; i++) {
    const z = -1.2 + (2.4 * i) / 10;
    const x = Math.abs(z) <= 0.78 ? L + 0.1 : L + 0.1 - ((Math.abs(z) - 0.78) / 0.46) * 0.13;
    m.rod("underframe", [e * (x - 0.02), 0.3, z], [e * (x - 0.02), 0.88, z], 0.016, 4);
  }
  for (const sd of [-1, 1]) {
    block(m, "underframe", ...(e > 0 ? [L - 0.4, L - 0.02] as [number, number] : [-L + 0.02, -L + 0.4] as [number, number]), 0.3, HEADSTOCK.y0, ...side(sd, 1.22, 1.26));
    block(m, "underframe", ...(e > 0 ? [L + 0.12, L + 0.15] as [number, number] : [-L - 0.15, -L - 0.12] as [number, number]), 0.2, 0.5, ...side(sd, 0.6, 0.79));
  }
}

/** The hooped handrails over a corner's steps; nothing runs on along the side. */
function cornerRails(m: MeshBuilder, l: Wdm2Livery, e: number): void {
  const x1 = e * (L - 0.05), x2 = e * (L - 0.55), top = DECK + 0.9, r = 0.022;
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right" : "left", () => {
      const zo = sd * 1.405, zi = sd * 1.2;
      m.scope("outer hoop", () => {
        pipe(m, l.rails, r, [[x1, 1.19, sd * 1.27], [x1, 1.19, zo], [x1, top - 0.08, zo], [x1, top, sd * 1.35], [x1, top, sd * 1.26], [x1, top - 0.08, zi], [x1, DECK, zi]]);
        m.rod(l.rails, [x1, DECK + 0.5, zi], [x1, DECK, sd * 0.98], 0.018, 5);
      });
      m.scope("inner rail", () => {
        const start: Vec3[] = [[x2, 1.19, sd * 1.3], [x2, 1.19, zo], [x2, top - 0.08, zo], [x2 - e * 0.07, top, zo]];
        if (e < 0) pipe(m, l.rails, r, [...start, [x2 + 0.42, top, sd * 1.29], [x2 + 0.5, top - 0.08, sd * 1.24], [x2 + 0.5, DECK, sd * 1.21]]);
        else if (sd > 0) pipe(m, l.rails, r, [...start, [BOX.x1 - 0.04, top, zo], [BOX.x1 - 0.04, BOX.top, sd * 1.3]]);
        else {
          pipe(m, l.rails, r, [...start, [CAB.x1 - 0.08, top, zo], [CAB.x1 - 0.08, top, -CAB.half]]);
          m.rod(l.rails, [6.95, DECK, zo + 0.06], [6.95, top, zo], 0.018, 5);
        }
      });
    });
}

// ---------------------------------------------------------------------------
// The hoods

/** The Eastern Railway's crest on a hood end: the hood's line turning down into two legs, bars between them. */
function crest(m: MeshBuilder, l: Wdm2Livery, e: number, plan: readonly WallPoint[], sEnd: number): void {
  const mat = l.letter, d = 0.005;
  const wing: ReadonlyArray<readonly [top: P2, low: P2]> = [
    [[sEnd, 3.58], [sEnd, 3.48]], [[0.66, 3.58], [0.66, 3.48]], [[0.55, 3.555], [0.6, 3.46]], [[0.47, 3.48], [0.545, 3.4]], [[0.42, 3.38], [0.5, 3.28]], [[0.37, 3.2], [0.445, 3.14]], [[0.215, 2.69], [0.325, 2.69]],
    ...(e < 0 ? [[[0.02, 1.8], [0.115, 1.8]] as const] : []),
  ];
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right wing" : "left wing", () => {
      for (let i = 1; i < wing.length; i++) {
        const a = wing[i - 1]!, b = wing[i]!;
        onWall(m, mat, e, plan, [a[0], a[1], b[1], b[0]].map((p): P2 => [sd * p[0], p[1]]), d);
      }
    });
  m.scope("bars", () => {
    const bar = (y1: number, w1: number, y0: number, w0: number): void => onWall(m, mat, e, plan, [[-w0, y0], [w0, y0], [w1, y1], [-w1, y1]], d);
    bar(3.58, 0.39, 3.47, 0.285);
    bar(3.32, 0.255, 3.215, 0.225);
    bar(3.05, 0.175, 2.94, 0.145);
    bar(2.79, 0.13, 2.69, 0.095);
    if (e < 0) bar(2.3, 0.07, 2.18, 0.035);
  });
  m.scope("shed name", () => signOnFace(m, mat, e, plan, devanagariWord(MUGHALSARAI, 0, 3.19, 0.12, 0.02, 1.1), 0.006));
  if (e > 0)
    m.scope("railway", () => {
      // "E" and "R" either side of the crest, broad letters of their own
      const w = 0.026;
      const E: P2[][] = [rectOf(-0.045, -0.045 + w, 3.03, 3.21), rectOf(-0.045, 0.045, 3.03, 3.03 + w), rectOf(-0.045, 0.035, 3.107, 3.107 + w), rectOf(-0.045, 0.045, 3.21 - w, 3.21)];
      const Rr: P2[][] = [
        rectOf(-0.05, -0.05 + w, 3.03, 3.21), rectOf(-0.05, 0.035, 3.21 - w, 3.21), rectOf(-0.05, 0.035, 3.107, 3.107 + w), rectOf(0.024, 0.05, 3.118, 3.2),
        [[-0.01, 3.107], [0.022, 3.107], [0.055, 3.03], [0.022, 3.03]],
      ];
      signOnFace(m, mat, e, plan, E.map((q) => q.map((p): P2 => [p[0] - 0.585, p[1]])), 0.006);
      signOnFace(m, mat, e, plan, Rr.map((q) => q.map((p): P2 => [p[0] + 0.585, p[1]])), 0.006);
    });
}

/** The V on a hood end: the light band hangs down in a point, a dark one let into its top; the shed's disc between. */
function vee(m: MeshBuilder, e: number, plan: readonly WallPoint[]): void {
  onWall(m, "irBody", e, plan, [[-0.3, 3.33], [0, 3.02], [0.3, 3.33]], 0.005);
  const low = e > 0 ? GRILLE.y1 : 2.11;
  const w = VEE_HALF(low);
  if (e < 0) onWall(m, "irBand", e, plan, [[-0.355, 2.6], [0, 2.11], [0.355, 2.6]], 0.005);
  else onWall(m, "irBand", e, plan, [[-w, low], [w, low], [0.355, 2.6], [-0.355, 2.6]], 0.005);
  m.scope("shed disc", () => {
    const disc = (r: number, n: number): P2[] => ngon(n, r, 0, 0, 2.79).map(([u, v]): P2 => [u, v]);
    onWall(m, "irDisc", e, plan, disc(0.17, 16), 0.008);
    onWall(m, "white", e, plan, disc(0.115, 12), 0.011);
    onWall(m, "irBody", e, plan, [[-0.05, 2.72], [0.04, 2.7], [0.075, 2.78], [0.03, 2.86], [-0.02, 2.8]], 0.014);
  });
}
/** The hanging V's half width at a height. */
const VEE_HALF = (y: number): number => Math.max(0, Math.min(0.355, ((y - 2.11) / 0.49) * 0.355));

/** What both hood ends carry: the headlight, one marker beside it, the grab rail bent round the corners. */
function hoodEnd(m: MeshBuilder, l: Wdm2Livery, e: number, plan: readonly WallPoint[], face: number, railBack: number): void {
  const along = (a: number, b: number): [number, number] => (e > 0 ? [face + a, face + b] : [-face - b, -face - a]);
  const visor = (z: number, y: number, r: number, reach: number): void => {
    for (let i = 0; i < 6; i++) {
      const a0 = 0.12 * Math.PI + (i * 0.76 * Math.PI) / 6, a1 = a0 + (0.76 * Math.PI) / 6;
      const q: Ring = [[z + r * Math.cos(a0), y + r * Math.sin(a0)], [z + r * Math.cos(a1), y + r * Math.sin(a1)], [z + (r + 0.014) * Math.cos(a1), y + (r + 0.014) * Math.sin(a1)], [z + (r + 0.014) * Math.cos(a0), y + (r + 0.014) * Math.sin(a0)]];
      extrude(m, "black", "x", q, along(0.02, reach));
    }
  };
  m.scope("headlight", () => {
    const y = 3.83;
    if (l.mark === "crest") {
      // one large lamp under a visor
      extrude(m, "black", "x", ngon(16, 0.185, 0, 0, y), along(-0.01, 0.07));
      extrude(m, "steel", "x", ngon(16, 0.165, 0, 0, y), along(0.07, 0.082));
      extrude(m, "lampHead", "x", ngon(16, 0.142, 0, 0, y), along(0.082, 0.09));
      visor(0, y, 0.18, 0.24);
    } else {
      // the twin beam lamps in a round plate
      extrude(m, "steel", "x", ngon(18, 0.205, 0, 0, y), along(-0.01, 0.1));
      const oval: Ring = [...ngon(12, 0.098, 0, 0, y)].map(([z, v]): [number, number] => [z + (z > 1e-6 ? 0.085 : z < -1e-6 ? -0.085 : 0), v]);
      extrude(m, "black", "x", oval, along(0.1, 0.115));
      for (const z of [-0.087, 0.087]) extrude(m, "lampHead", "x", ngon(12, 0.077, 0, z, y), along(0.115, 0.123));
    }
  });
  m.scope("marker", () => {
    const z = e * 0.47, y = 3.8;
    block(m, "black", ...along(-0.01, 0.02), y - 0.12, y + 0.1, z - 0.11, z + 0.11);
    extrude(m, "black", "x", ngon(10, 0.082, 0, z, y), along(0.02, 0.1));
    extrude(m, "irAmber", "x", ngon(10, 0.062, 0, z, y), along(0.1, 0.107));
    visor(z, y, 0.08, 0.17);
  });
  m.scope("grab rail", () => {
    const y = RAIL_Y, off = 0.075;
    const pts: Vec3[] = [];
    for (let i = 0; i < plan.length; i++) {
      const p = plan[i]!;
      if (i === 0 || i === plan.length - 1) pts.push([e * railBack, y, p.z + p.nz * off]);
      else if (Math.abs(p.z) > 0.36) pts.push([e * (p.X + p.nX * off), y, p.z + p.nz * off]);
    }
    pipe(m, l.rails, 0.017, pts);
    m.rod(l.rails, [e * (face + off), y, 0], [e * face, y, 0], 0.014, 4);
    for (const sd of [-1, 1]) m.rod(l.rails, [e * (railBack + 0.02), y, sd * (HALF + off)], [e * (railBack + 0.02), y, sd * HALF], 0.014, 4);
  });
  m.scope("corner grabs", () => {
    for (const sd of [-1, 1]) {
      const x = e * (face + 0.075);
      m.rod(l.rails, [x, 2.64, sd * 0.6], [x, 2.64, sd * 0.99], 0.015, 5);
      m.rod(l.rails, [x, 2.64, sd * 0.62], [e * face, 2.64, sd * 0.62], 0.013, 4);
    }
  });
}

function shortHood(m: MeshBuilder, l: Wdm2Livery): void {
  m.scope("shell", () => hoodShell(m, l, 1, FRONT_PLAN, CAB.x1));
  const seam = (poly: P2[]): void => onWall(m, "irSeam", 1, FRONT_PLAN, poly, 0.003);
  m.scope("seams", () => {
    for (const y of [2.705, 3.605]) seam(rectOf(-0.99, 0.99, y - 0.006, y + 0.006));
    seam(rectOf(-0.006, 0.006, 2.71, 3.6));
    for (const s of [-0.99, 0.99]) seam(rectOf(s - 0.006, s + 0.006, DECK + 0.02, 3.76));
  });
  m.scope(l.mark, () => (l.mark === "crest" ? crest(m, l, 1, FRONT_PLAN, FLAT + (R * Math.PI) / 2 + FRONT_FACE - R - CAB.x1) : vee(m, 1, FRONT_PLAN)));
  // the louvred grille in the body's paint, in two columns
  m.scope("grille", () => {
    const g = GRILLE, x = FRONT_FACE, n = 15, pitch = (g.y1 - g.y0) / n;
    decalX(m, "irSeam", x + 0.004, 1, -g.half - 0.05, g.half + 0.05, g.y0 - 0.05, g.y1 + 0.03);
    decalX(m, "louvre", x + 0.007, 1, -g.half, g.half, g.y0, g.y1);
    const slat = (mat: string, z0: number, z1: number, y: number): void => {
      const lo = y + pitch * 0.12, hi = y + pitch * 0.8;
      m.facets(mat, [[x + 0.05, lo, z0], [x + 0.05, lo, z1], [x + 0.012, hi, z1], [x + 0.05, lo, z0], [x + 0.012, hi, z1], [x + 0.012, hi, z0]], [1, 0.5, 0]);
      m.facets(mat, [[x + 0.05, lo, z0], [x + 0.05, lo, z1], [x + 0.008, lo, z1], [x + 0.05, lo, z0], [x + 0.008, lo, z1], [x + 0.008, lo, z0]], [0, -1, 0]);
    };
    m.scope("slats", () => {
      for (let i = 0; i < n; i++) {
        const y = g.y0 + pitch * i;
        const body = l.body.find((b) => y + pitch / 2 < b[1])![2];
        const w = l.mark === "vee" ? VEE_HALF(y + pitch / 2) : 0;
        for (const sd of [-1, 1]) {
          if (body !== "irBand" && w > 0.02) {
            slat("irBand", ...side(sd, 0.014, w), y);
            slat(body, ...side(sd, w, g.half - 0.01), y);
          } else slat(body, ...side(sd, 0.014, g.half - 0.01), y);
        }
      }
    });
    block(m, l.mark === "crest" ? "irSeam" : "irBody", x, x + 0.055, g.y0, g.y1, -0.013, 0.013);
  });
  m.scope("lifting hooks", () => {
    for (const z of [-0.62, -0.2, 0.2, 0.62]) if (l.mark === "vee" || Math.abs(z) > 0.7) m.rod("irSeam", [FRONT_FACE + 0.02, 3.1, z], [FRONT_FACE + 0.02, 3.22, z], 0.012, 4);
  });
  m.scope("end fittings", () => hoodEnd(m, l, 1, FRONT_PLAN, FRONT_FACE, 6.71));
  // the meshed hatches on the roof's slopes
  m.scope("roof hatches", () => {
    for (const sd of [-1, 1]) {
      const at = (x: number, z: number, d: number): Vec3 => [x, heightAt(HOOD_ROOF, z) + d, sd * z];
      m.slab("irGrid", [at(6.72, 0.76, 0.05), at(7.5, 0.76, 0.05), at(7.5, 0.38, 0.05), at(6.72, 0.38, 0.05)], [0, -0.07, 0]);
      m.facets("louvre", [at(6.77, 0.71, 0.054), at(7.45, 0.71, 0.054), at(7.45, 0.43, 0.054), at(6.77, 0.71, 0.054), at(7.45, 0.43, 0.054), at(6.77, 0.43, 0.054)], [0, 1, 0]);
      for (const x of [6.94, 7.11, 7.28]) m.facets("irGrid", [at(x - 0.012, 0.71, 0.058), at(x + 0.012, 0.71, 0.058), at(x + 0.012, 0.43, 0.058), at(x - 0.012, 0.71, 0.058), at(x + 0.012, 0.43, 0.058), at(x - 0.012, 0.43, 0.058)], [0, 1, 0]);
    }
  });
}

/** Where the hood's cream-yellow line and the number's lozenge run on the long hood of the maroon livery. */
function lozenge(m: MeshBuilder, l: Wdm2Livery, s: number): void {
  const z = HALF + 0.005, mat = l.letter;
  const poly = (pts: readonly P2[]): void => {
    const out: Vec3[] = [];
    for (let i = 1; i + 1 < pts.length; i++) for (const q of [pts[0]!, pts[i]!, pts[i + 1]!]) out.push([q[0], q[1], s * z]);
    m.facets(mat, out, [0, 0, s]);
  };
  const xc = -0.54, hx = 1.39, y0 = 2.66, y1 = 3.235, ym = (y0 + y1) / 2;
  const outer: P2[] = [[xc + hx, ym], [xc + hx - 0.08, ym + 0.16], [xc + hx - 0.32, y1], [xc - hx + 0.32, y1], [xc - hx + 0.08, ym + 0.16], [xc - hx, ym], [xc - hx + 0.08, ym - 0.16], [xc - hx + 0.32, y0], [xc + hx - 0.32, y0], [xc + hx - 0.08, ym - 0.16]];
  const kx = (hx - 0.1) / hx, ky = 0.74;
  const inner = outer.map((p): P2 => [xc + (p[0] - xc) * kx, ym + (p[1] - ym) * ky]);
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    poly([outer[i]!, outer[j]!, inner[j]!, inner[i]!]);
  }
  // the line steps down to the lozenge on both sides
  poly([[xc + hx - 0.01, 2.905], [1.33, 2.905], [1.3, 2.99], [xc + hx - 0.01, 2.99]]);
  poly([[1.33, 2.905], [1.12, 3.33], [1.03, 3.33], [1.2, 2.99]]);
  poly([[xc - hx + 0.01, 2.905], [-2.8, 2.905], [-2.77, 2.99], [xc - hx + 0.01, 2.99]]);
  poly([[-2.8, 2.905], [-2.59, 3.33], [-2.5, 3.33], [-2.67, 2.99]]);
  poly([[1.0, 3.48], [1.68, 3.48], [1.68, 3.58], [1.0, 3.58]]);
  poly([[-2.47, 3.48], [-3.23, 3.48], [-3.23, 3.58], [-2.47, 3.58]]);
  poly([[3.25, 3.48], [CAB.x0, 3.48], [CAB.x0, 3.58], [3.25, 3.58]]);
  poly([[-4.36, 3.48], [-4.56, 3.48], [-4.56, 3.58], [-4.36, 3.58]]);
}

function longHood(m: MeshBuilder, l: Wdm2Livery): void {
  m.scope("shell", () => hoodShell(m, l, -1, REAR_PLAN, -CAB.x0));
  // the radiator's grille: upright bars over a dark screen, one rail across
  m.scope("radiator", () => {
    const g = RADIATOR;
    for (const sd of [-1, 1]) {
      const z = sd * HALF;
      block(m, "irGrid", g.x0, g.x1, g.y0, g.y1, ...side(sd, HALF - 0.02, HALF + 0.018));
      decalZ(m, "louvre", sd * (HALF + 0.022), sd, g.x0 + 0.05, g.x1 - 0.05, g.y0 + 0.05, g.y1 - 0.04);
      for (let i = 0; i < 16; i++) {
        const x = g.x0 + 0.12 + (i * (g.x1 - g.x0 - 0.24)) / 15;
        block(m, "irGrid", x - 0.014, x + 0.014, g.y0 + 0.05, g.y1 - 0.04, ...side(sd, HALF + 0.022, HALF + 0.045));
      }
      m.rod("irGrid", [g.x0, 2.62, z + sd * 0.055], [g.x1, 2.62, z + sd * 0.055], 0.018, 4);
    }
  });
  m.scope("vents", () => {
    for (const sd of [-1, 1])
      for (const [x0, x1, panes] of VENTS) {
        decalZ(m, "irSeam", sd * (HALF + 0.007), sd, x0 - 0.03, x1 + 0.03, VENT_Y[0] - 0.03, VENT_Y[1] + 0.03);
        const w = (x1 - x0) / panes;
        for (let i = 0; i < panes; i++) decalZ(m, "louvre", sd * (HALF + 0.01), sd, x0 + w * i + 0.015, x0 + w * (i + 1) - 0.015, VENT_Y[0], VENT_Y[1]);
        for (let y = VENT_Y[0] + 0.05; y < VENT_Y[1] - 0.02; y += 0.09) decalZ(m, "irGrid", sd * (HALF + 0.013), sd, x0 + 0.02, x1 - 0.02, y, y + 0.02);
      }
  });
  m.scope("doors", () => {
    for (const sd of [-1, 1]) {
      const z = sd * (HALF + 0.003);
      for (const x of DOOR_SEAMS) decalZ(m, "irSeam", z, sd, x - 0.007, x + 0.007, DECK + 0.05, VENTS.some((v) => x > v[0] && x < v[1]) ? VENT_Y[0] - 0.04 : 3.32);
      decalZ(m, "irSeam", z, sd, -4.55, 3.36, 3.32, 3.332);
      for (const [x0, x1] of HATCHES) {
        decalZ(m, "irSeam", sd * (HALF + 0.007), sd, x0 - 0.02, x1 + 0.02, 2.52, 3.02);
        decalZ(m, "louvre", sd * (HALF + 0.01), sd, x0, x1, 2.54, 3.0);
      }
      decalZ(m, "louvre", sd * (HALF + 0.007), sd, 1.8, 1.89, 1.97, 2.5);
      // the doors' hooked handles
      for (const x of [-3.0, -2.1, -1.1, -0.1, 0.8, 1.7, 2.68]) {
        const h = sd * (HALF + 0.035);
        pipe(m, l.rails, 0.011, [[x - 0.05, 2.555, sd * HALF], [x - 0.04, 2.56, h], [x + 0.03, 2.545, h], [x + 0.03, 2.46, h]], 4);
      }
    }
  });
  m.scope("number", () => {
    for (const sd of [-1, 1]) {
      if (l.mark === "crest") {
        lozenge(m, l, sd);
        sideText(m, l.numberMat, l.number, sd, HALF + 0.008, -0.54, 2.742, 0.41, 0.255, 0.2);
        sideText(m, l.numberMat, "WDM2", sd, HALF + 0.008, -0.5, 2.44, 0.12, 0.075, 0.02);
      } else sideText(m, l.numberMat, l.number, sd, HALF + 0.008, -1.13, 2.79, l.letterH, 0.25, 0.17);
    }
  });
  m.scope("lifting eyes", () => {
    for (const sd of [-1, 1]) for (const x of [-2.42, 1.5, 3.46]) extrude(m, "irSeam", "z", ngon(6, 0.05, 0, x, 3.76), side(sd, HALF - 0.03, HALF + 0.03));
  });
  m.scope("rear end", () => {
    const seam = (poly: P2[]): void => onWall(m, "irSeam", -1, REAR_PLAN, poly, 0.003);
    // the door to the radiator room in the middle of the end, a small hatch each side
    for (const s of [-0.24, 0.24]) seam(rectOf(s - 0.007, s + 0.007, DECK + 0.03, 3.32));
    seam(rectOf(-0.24, 0.24, 3.313, 3.327));
    for (const s of [-0.99, 0.99]) seam(rectOf(s - 0.006, s + 0.006, DECK + 0.02, 3.76));
    m.scope(l.mark, () => (l.mark === "crest" ? crest(m, l, -1, REAR_PLAN, FLAT + (R * Math.PI) / 2 + 0.3) : vee(m, -1, REAR_PLAN)));
    const body = l.body.find((b) => 2.87 < b[1])![2];
    for (const sd of [-1, 1]) {
      block(m, body, -REAR_FACE - 0.03, -REAR_FACE, 2.77, 2.96, ...side(sd, 0.5, 0.66));
      m.rod("irSeam", [-REAR_FACE - 0.03, 2.87, sd * 0.68], [-REAR_FACE - 0.03, 2.87, sd * 0.74], 0.015, 4);
    }
    m.rod("steel", [-REAR_FACE - 0.04, 2.5, -0.17], [-REAR_FACE - 0.04, 2.38, -0.17], 0.016, 5);
    hoodEnd(m, l, -1, REAR_PLAN, REAR_FACE, -3.55);
  });
  m.scope("roof", () => longRoof(m, l));
}

/** The long hood's roof: the fan's round screen over crown and slopes, the covers, the stack. */
function longRoof(m: MeshBuilder, l: Wdm2Livery): void {
  m.scope("fan", () => {
    // the disc in plan, laid on each facet of the roof
    const xc = -5.8, r = 0.8;
    const facets: ReadonlyArray<P2> = [[-HALF, -BEND], [-BEND, -0.35], [-0.35, 0.35], [0.35, BEND], [BEND, HALF]];
    const disc = (rr: number, mat: string, d: number): void => {
      const ring = ngon(24, rr, 0, xc, 0).map(([x, z]): P2 => [x, z]);
      for (const f of facets) {
        const p = cut(cut(ring, 1, f[0], 1), 1, f[1], -1);
        if (p.length < 3 || !solid(p)) continue;
        const at = (q: P2): Vec3 => [q[0], heightAt(HOOD_ROOF, Math.min(HALF, Math.abs(q[1]))) + d, q[1]];
        const pts: Vec3[] = [];
        for (let i = 1; i + 1 < p.length; i++) pts.push(at(p[0]!), at(p[i]!), at(p[i + 1]!));
        m.facets(mat, pts, [0, 1, 0]);
      }
    };
    disc(r, "irGrid", 0.012);
    disc(r - 0.05, "louvre", 0.018);
    for (let i = -4; i <= 4; i++) {
      const z = i * 0.16, w = Math.sqrt((r - 0.05) ** 2 - z * z), y = heightAt(HOOD_ROOF, Math.abs(z)) + 0.02;
      m.rod("irGrid", [xc - w, y, z], [xc + w, y, z], 0.009, 4);
    }
    for (const x of [-0.4, 0, 0.4]) m.rod("irGrid", [xc + x, CROWN + 0.028, -0.35], [xc + x, CROWN + 0.028, 0.35], 0.012, 4);
  });
  m.scope("covers", () => {
    block(m, l.roof, -7.36, -6.68, CROWN - 0.02, CROWN + 0.12, -0.33, 0.33);
    extrude(m, "black", "x", ngon(8, 0.05, 0, 0.1, CROWN + 0.16), [-7.1, -6.95]);
    block(m, l.roof, -4.9, -3.98, CROWN - 0.02, CROWN + 0.1, -0.32, 0.32);
    for (const x of [-2.42, -1.44, -0.42, 1.5, 3.46]) for (const sd of [-1, 1]) {
      const at = (dx: number, z: number): Vec3 => [x + dx, heightAt(HOOD_ROOF, z) + 0.004, sd * z];
      m.facets("irSeam", [at(-0.012, 0.35), at(0.012, 0.35), at(0.012, BEND), at(-0.012, 0.35), at(0.012, BEND), at(-0.012, BEND)], [0, 1, 0]);
    }
  });
  m.scope("exhaust", () => {
    block(m, "exhaust", EXHAUST_X - 0.33, EXHAUST_X + 0.33, CROWN - 0.02, CROWN + 0.04, -0.3, 0.3);
    exhaust(m, EXHAUST_X, 0, CROWN + 0.04, CROWN + 0.25, 0.5, 0.42);
  });
}

// ---------------------------------------------------------------------------
// The cab

/** A trumpet along x with its bell toward e. */
function trumpet(m: MeshBuilder, mat: string, x: number, e: number, y: number, z: number, len: number, r: number): void {
  m.sweep(mat, "x", ngon(8, r * 0.35, 0, z, y), x, ngon(8, r, 0, z, y), x + e * len);
}

function cab(m: MeshBuilder, l: Wdm2Livery): void {
  const c = CAB;
  const roof = l.cabRoof ?? l.roof;
  const bands = l.body;
  m.scope("sides", () => {
    for (const sd of [-1, 1])
      for (const b of bands) {
        const y0 = Math.max(b[0], c.foot), y1 = Math.min(b[1], c.eave);
        if (y1 > y0 + 1e-6) decalZ(m, b[2], sd * c.half, sd, c.x0, c.x1, y0, y1);
      }
  });
  // the end walls beside the hoods
  m.scope("end walls", () => {
    for (const e of [-1, 1])
      for (const sd of [-1, 1]) {
        const wall: P2[] = [[HALF - 0.01, c.foot], [c.half, c.foot], [c.half, 3.52], [1.29, 3.6], [HALF - 0.01, 3.81]];
        wallX(m, bands, e > 0 ? c.x1 : c.x0, e, wall.map((p): P2 => [sd * p[0], p[1]]));
      }
  });
  // the roof: the hoods' crown carried on to the cab's eaves, its edge turned down over the walls
  m.scope("roof", () => {
    const x0 = c.x0 - 0.02, x1 = c.x1 + 0.02;
    for (const sd of [-1, 1])
      for (let i = 1; i < CAB_ROOF.length; i++) {
        const a = CAB_ROOF[i - 1]!, b = CAB_ROOF[i]!;
        const n: Vec3 = [0, b[0] - a[0], sd * (a[1] - b[1])];
        m.facets(roof, [[x0, a[1], sd * a[0]], [x1, a[1], sd * a[0]], [x1, b[1], sd * b[0]], [x0, a[1], sd * a[0]], [x1, b[1], sd * b[0]], [x0, b[1], sd * b[0]]], n);
        for (const e of [-1, 1]) {
          const x = e > 0 ? x1 : x0;
          const inA: P2 = i < 4 ? [a[0], a[1] - 0.06] : [a[0] - 0.03, a[1] - 0.06], inB: P2 = i < 3 ? [b[0], b[1] - 0.06] : i === 3 ? [b[0] - 0.03, b[1] - 0.06] : [b[0] - 0.03, b[1]];
          polyX(m, roof, x, e, ([a, b, inB, inA] as P2[]).map((p): P2 => [sd * p[0], p[1]]));
        }
        if (i === CAB_ROOF.length - 1) m.facets(roof, [[x0, b[1], sd * b[0]], [x1, b[1], sd * b[0]], [x1, b[1], sd * (c.half - 0.02)], [x0, b[1], sd * b[0]], [x1, b[1], sd * (c.half - 0.02)], [x0, b[1], sd * (c.half - 0.02)]], [0, -1, 0]);
      }
  });
  const pane = (x: number, e: number, z0: number, z1: number, y0: number, y1: number, r: number): void => {
    polyX(m, "rubber", x + e * 0.005, e, rounded(z0, z1, y0, y1, r));
    polyX(m, "glass", x + e * 0.009, e, rounded(z0 + 0.025, z1 - 0.025, y0 + 0.025, y1 - 0.025, r - 0.025));
  };
  const doorway = (x: number, e: number, sd: number): void => {
    // a door's outline, its tall window, the louvre low in it and the handle
    const zi = sd * 0.9, zo = sd * 1.33, z = x + e * 0.004;
    for (const zz of [zi, zo]) decalX(m, "irSeam", z, e, zz - 0.008, zz + 0.008, DECK + 0.05, 3.5);
    decalX(m, "irSeam", z, e, Math.min(zi, zo), Math.max(zi, zo), 3.5, 3.515);
    for (let i = 0; i < 4; i++) decalX(m, "louvre", z, e, ...side(sd, 0.99, 1.23), 2.14 + i * 0.05, 2.165 + i * 0.05);
    m.rod("steel", [x + e * 0.03, 2.45, sd * 0.96], [x + e * 0.03, 2.57, sd * 0.96], 0.014, 5);
  };
  // the driver's door: left of the short hood, right of the long one
  m.scope("front door", () => {
    doorway(c.x1, 1, -1);
    pane(c.x1, 1, ...side(-1, 0.98, 1.26), 2.74, 3.45, 0.13);
  });
  m.scope("rear door", () => {
    doorway(c.x0, -1, 1);
    pane(c.x0, -1, ...side(1, 0.98, 1.26), 2.74, 3.45, 0.13);
  });
  m.scope("front window", () => pane(c.x1, 1, ...side(1, 0.94, 1.27), 2.72, 3.45, 0.09));
  m.scope("rear window", () => pane(c.x0, -1, ...side(-1, 0.92, 1.3), 2.6, 3.42, 0.09));
  m.scope("side windows", () => {
    const x0 = 4.78, x1 = 5.58, y0 = 2.6, y1 = 3.29, xm = (x0 + x1) / 2;
    for (const sd of [-1, 1]) {
      const z = sd * c.half;
      block(m, "steel", x0 - 0.03, x1 + 0.03, y0 - 0.03, y1 + 0.03, ...side(sd, c.half - 0.02, c.half + 0.008));
      decalZ(m, "rubber", z + sd * 0.012, sd, x0, x1, y0, y1);
      decalZ(m, "glass", z + sd * 0.016, sd, x0 + 0.03, xm - 0.02, y0 + 0.03, y1 - 0.03);
      decalZ(m, "glass", z + sd * 0.016, sd, xm + 0.02, x1 - 0.03, y0 + 0.03, y1 - 0.03);
    }
  });
  // the sand box right of the short hood, a louvred door in its side, a shelf in front
  m.scope("sand box", () => {
    const z0 = HALF, z1 = c.half;
    wallX(m, bands, BOX.x1, 1, rectOf(z0, z1, c.foot, BOX.top));
    for (const b of bands) {
      const y0 = Math.max(b[0], c.foot), y1 = Math.min(b[1], BOX.top);
      if (y1 > y0 + 1e-6) decalZ(m, b[2], z1, 1, c.x1, BOX.x1, y0, y1);
    }
    m.facets("walk", [[c.x1, BOX.top, z0], [BOX.x1, BOX.top, z0], [BOX.x1, BOX.top, z1], [c.x1, BOX.top, z0], [BOX.x1, BOX.top, z1], [c.x1, BOX.top, z1]], [0, 1, 0]);
    const f = z1 + 0.004;
    decalZ(m, "irSeam", f, 1, c.x1 - 0.006, c.x1 + 0.006, c.foot + 0.02, BOX.top);
    decalZ(m, "irSeam", f, 1, c.x1 + 0.01, BOX.x1 - 0.01, 1.8, 1.812);
    for (let i = 0; i < 4; i++) decalZ(m, "louvre", f, 1, 6.48, 6.74, 2.26 + i * 0.045, 2.282 + i * 0.045);
    block(m, l.frame, BOX.x1, BOX.x1 + 0.28, 2.09, 2.13, z0 + 0.04, z1 - 0.02);
  });
  m.scope("handrails", () => {
    // from the deck behind the rear door up and across to the cab
    const z = 1.32, y = 2.68;
    pipe(m, l.rails, 0.02, [[3.62, DECK, z], [3.62, y - 0.07, z], [3.69, y, z], [c.x0 + 0.1, y, z + 0.07], [c.x0 + 0.1, y, c.half]]);
  });
  m.scope("lettering", () => {
    const xc = l.mark === "crest" ? 5.37 : 5.18;
    for (const sd of [-1, 1]) {
      const zw = c.half + 0.006;
      const sign = (quads: ReadonlyArray<ReadonlyArray<P2>>): void => {
        for (const q of quads) {
          const p = q.map((v): Vec3 => [xc + sd * v[0], v[1], sd * zw]);
          m.facets(l.sign, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 0, sd]);
        }
      };
      if (l.mark === "crest") {
        // the railway's initials in an oval ring, the works plate, the shed
        const ring = (a: number, b: number, k: number): P2 => [a * Math.cos((k * Math.PI) / 10), 2.36 + b * Math.sin((k * Math.PI) / 10)];
        const quads: P2[][] = [];
        for (let k = 0; k < 20; k++) quads.push([ring(0.19, 0.215, k), ring(0.19, 0.215, k + 1), ring(0.172, 0.197, k + 1), ring(0.172, 0.197, k)]);
        sign(quads);
        sign(devanagariWord(PU, -0.075, 2.43, 0.14, 0.024));
        sign(devanagariWord(RE, 0.085, 2.43, 0.14, 0.024));
        decalZ(m, "black", sd * zw, sd, xc - 0.12, xc + 0.12, 2.04, 2.1);
        sign(devanagariWord(MUGHALSARAI, 0, 1.965, 0.095, 0.015, 0.95));
      } else {
        sideText(m, l.sign, l.number, sd, zw, xc, 2.16, 0.23, 0.11, 0.032);
        sign(devanagariWord(VIJAYAWADA, 0, 2.05, 0.085, 0.014));
      }
    }
  });
  if (l.mark === "crest") {
    // the hood's line over the front window, and the pair of horns beside it
    m.scope("line", () => {
      for (const sd of [-1, 1]) decalX(m, l.letter, c.x1 + 0.007, 1, ...side(sd, HALF + 0.01, 1.3), 3.48, 3.58);
    });
    m.scope("horns", () => {
      const z = 1.07;
      m.rod("horn", [c.x1, 3.52, z], [c.x1 + 0.1, 3.52, z], 0.02, 5);
      trumpet(m, "horn", c.x1 + 0.06, 1, 3.58, z - 0.03, 0.42, 0.085);
      trumpet(m, "horn", c.x1 + 0.06, 1, 3.44, z + 0.02, 0.32, 0.065);
    });
  } else
    m.scope("horns", () => {
      for (const [x, e] of [[3.6, -1], [6.0, 1]] as const) {
        const y = x > c.x0 ? 4.085 : CROWN;
        block(m, "black", x - 0.05, x + 0.05, y - 0.01, y + 0.08, -0.22, 0.22);
        for (const z of [-0.17, 0, 0.17]) trumpet(m, "black", x - e * 0.1, e, y + 0.13, z, z === 0 ? 0.32 : 0.24, 0.07);
      }
    });
}

// ---------------------------------------------------------------------------
// The running gear

/**
 * An ALCO trimount truck under end e: three axles, the short gap outward. A cast top
 * frame with a hump over the middle axle; under it on each side two bars that dip
 * deep between the axles and rise in swan necks over the boxes, each carrying a nest of
 * coil springs next to the outer or inner axle; the brake cylinders on the frame.
 */
function trimount(m: MeshBuilder, e: number, l: Wdm2Livery): void {
  const mat = l.trucks;
  const [a1, a2, a3] = AXLES;
  const N = 20, R0 = WHEEL_R, ay = R0 * Math.cos(Math.PI / N);
  const on = (p: readonly P2[]): Ring => p.map((q): [number, number] => [e * q[0], q[1]]);
  const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  m.bogie(() => {
    for (const x of AXLES)
      m.scope("wheelset", () => {
        extrude(m, "steel", "z", ngon(8, 0.08, 0, e * x, ay), [-0.9, 0.9]);
        for (const sd of [-1, 1]) {
          extrude(m, "wheel", "z", ngon(N, R0, Math.PI / N, e * x, ay), side(sd, 0.665, 0.8));
          extrude(m, "bogie", "z", ngon(14, R0 * 0.82, 0, e * x, ay), side(sd, 0.8, 0.812));
        }
      });
    for (const sd of [-1, 1])
      m.scope(sd * e > 0 ? "right frame" : "left frame", () => {
        const z = side(sd, 1.0, 1.15), back = side(sd, 0.86, 0.98);
        // the cast top frame, set back behind the bars
        m.scope("top frame", () => {
          const top: P2[] = [[a1 + 0.42, 0.98], [a1 + 0.2, 1.04], [a2 + 0.62, 1.04], [a2 + 0.3, 1.15], [a2 - 0.3, 1.15], [a2 - 0.65, 1.04], [a3 - 0.1, 1.04], [a3 - 0.36, 0.96]];
          const low: P2[] = [[a1 + 0.42, 0.84], [a1 + 0.2, 0.84], [a2 + 0.62, 0.84], [a2 + 0.3, 0.84], [a2 - 0.3, 0.84], [a2 - 0.65, 0.84], [a3 - 0.1, 0.84], [a3 - 0.36, 0.84]];
          plate(m, mat, on(top), on(low), ...side(sd, 0.86, 1.08));
          block(m, "underframe", ...along(a3 - 0.2, a1 + 0.2), 0.64, 0.835, ...side(sd, 0.87, 0.97));
          // the jaws down to the boxes
          for (const x of AXLES) for (const d of [-0.25, 0.25]) block(m, mat, e * (x + d) - 0.045, e * (x + d) + 0.045, 0.36, 0.83, ...back);
        });
        m.scope("bars", () => {
          const outer = strip([[a1 + 0.2, 0.56], [a1 + 0.17, 0.72], [a1 + 0.04, 0.83], [a1 - 0.12, 0.81], [a1 - 0.24, 0.66], [a1 - 0.34, 0.46], [a1 - 0.52, 0.385], [a2 + 0.62, 0.375], [a2 + 0.46, 0.44], [a2 + 0.36, 0.62], [a2 + 0.25, 0.8], [a2 + 0.1, 0.87]], 0.19);
          const inner = strip([[a2 - 0.1, 0.87], [a2 - 0.25, 0.8], [a2 - 0.36, 0.62], [a2 - 0.48, 0.44], [a2 - 0.66, 0.37], [a3 + 0.6, 0.35], [a3 + 0.44, 0.41], [a3 + 0.33, 0.6], [a3 + 0.22, 0.77], [a3 + 0.06, 0.82], [a3 - 0.12, 0.74], [a3 - 0.18, 0.58]], 0.19);
          for (const [p, q] of [outer, inner]) plate(m, mat, on(p), on(q), ...z);
        });
        for (const x of AXLES)
          m.scope("axle box", () => {
            block(m, "bogie", e * x - 0.15, e * x + 0.15, ay - 0.17, ay + 0.17, ...side(sd, 0.83, 1.12));
            extrude(m, "spring", "z", ngon(12, 0.15, 0, e * x, ay), side(sd, 1.12, 1.18));
            extrude(m, "bogie", "z", ngon(8, 0.075, 0, e * x, ay), side(sd, 1.18, 1.2));
          });
        m.scope("springs", () => {
          for (const x of [a1 - 0.46, a1 - 0.64, a3 + 0.52, a3 + 0.73]) coil(m, "spring", e * x, sd * 1.075, 0.46, 0.86, 0.085, 3, 6);
        });
        m.scope("brake cylinders", () => {
          for (const [x0, x1] of [[a1 - 0.18, a1 + 0.18], [a3 - 0.45, a3 - 0.12]] as const) {
            extrude(m, "spring", "x", ngon(10, 0.115, 0, sd * 1.14, 1.13), along(x0, x1));
            m.rod("steel", [e * x0, 1.13, sd * 1.14], [e * (x0 - 0.35), 1.1, sd * 1.12], 0.022, 5);
          }
          for (const x of [a1 - 0.62, a2 - 0.62, a3 + 0.62]) block(m, "underframe", e * x - 0.05, e * x + 0.05, 0.36, 0.72, ...side(sd, 0.68, 0.8));
        });
      });
    m.scope("transoms", () => {
      for (const x of [a1 - 0.85, a2 - 1.05, a3 - 0.3]) block(m, "underframe", e * x - 0.12, e * x + 0.12, 0.6, 1.02, -0.88, 0.88);
      block(m, "underframe", ...along(a3 - 0.1, a1 + 0.1), 1.02, 1.1, -0.6, 0.6);
    });
    m.scope("traction motors", () => {
      for (const d of [a1 - 0.5, a2 - 0.52, a3 + 0.52]) extrude(m, "bogie", "z", ngon(10, 0.3, 0, e * d, ay + 0.03), [-0.52, 0.52]);
    });
  });
}

function underframe(m: MeshBuilder, l: Wdm2Livery): void {
  const t = WDM2_BODY.tank;
  m.scope("fuel tank", () => {
    const top = SILL + 0.02, hw = t.half;
    const sec: Ring = [[-hw, top], [hw, top], [hw, t.y0 + 0.2], [hw - 0.15, t.y0], [-(hw - 0.15), t.y0], [-hw, t.y0 + 0.2]];
    m.sweep(l.frame, "x", sec, t.x0, sec, t.x1);
  });
  m.scope("air reservoirs", () => {
    for (const sd of [-1, 1]) {
      const z = sd * 1.0;
      tankX(m, "irAir", -1.32, 1.0, z, 0.8, 0.23, 12);
      for (const x of [-0.75, 0.4]) tankX(m, "spring", x - 0.03, x + 0.03, z, 0.8, 0.24, 12);
      for (const x of [-0.75, 0.4]) block(m, l.frame, x - 0.022, x + 0.022, 1.0, SILL + 0.01, ...side(sd, 0.95, 1.05));
      // the pipes under the sill beside the rear truck
      m.rod("tank", [-5.3, 1.33, sd * 1.1], [-2.2, 1.33, sd * 1.1], 0.035, 6);
      m.rod("tank", [-4.9, 1.23, sd * 1.12], [-2.2, 1.23, sd * 1.12], 0.035, 6);
      for (const x of [-4.8, -3.5, -2.3]) block(m, l.frame, x - 0.03, x + 0.03, 1.19, SILL + 0.01, ...side(sd, 1.03, 1.08));
    }
  });
  // on the right: the way up to the side doors between two hoops, and the hanging plate beside it
  m.scope("side ladder", () => {
    for (const x of [-0.08, 0.27]) block(m, "spring", x - 0.02, x + 0.02, 0.55, SILL + 0.1, 1.26, 1.29);
    for (const y of [0.57, 0.88, 1.2]) block(m, "spring", -0.06, 0.25, y, y + 0.03, 1.25, 1.34);
    for (const x of [-0.18, 0.48]) {
      const z = NARROW - 0.01, y = 2.37;
      pipe(m, l.rails, 0.021, [[x - 0.11, DECK, z], [x - 0.11, y - 0.08, z], [x - 0.05, y, z], [x + 0.05, y, z], [x + 0.11, y - 0.08, z], [x + 0.11, DECK, z]]);
    }
  });
  m.scope("hanging plate", () => {
    block(m, l.frame, 1.17, 1.48, 0.6, SILL + 0.01, 1.23, 1.27);
    block(m, "spring", 1.2, 1.45, 0.7, 1.3, 1.27, 1.275);
  });
}
