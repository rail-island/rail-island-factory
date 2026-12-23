// The GE ES44AC Evolution (2005), drawn from photographs (assets/ge-es44ac/): the prow of its wide nose, two planes
// meeting on the centre line, under a hipped top; the safety cab with a windscreen on either side of the same ridge;
// open stairs at the four corners with their handrails sloping down over them, the curved snow plough; the long
// hood's blower and intake compartments, the inverter cabinet bulging out to the full width on the left and the duct
// under a raised walkway on the right; the radiator's wings over the rear; the deep fuel tank with two fat air
// reservoirs on a shelf on the right side; the Hi-Ad truck (BNSF, UP) or the steerable one (CSX).
// The measures are in geEs44Parts.ts. Drawn on the hood unit kit's helpers (usHoodKit.ts); usDiesels.ts registers it.
// Metres, +X toward the nose, +Z right, wheel contact at y = 0. See docs/models/us-diesels.md.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, exhaust, extrude, paint, side, tankX } from "./dieselParts.ts";
import { US_PALETTE, decalX, decalZ, knuckleCoupler, paintedSweep, type Band } from "./usHoodKit.ts";
import { LOD_GLASS, lodBands, type LodBand, type LodShell } from "./lodKit.ts";
import { locoLod, sideWindows, type LocoBox } from "./lodLocos.ts";
import {
  CSX_WIDTH, D, DECK_HALF, FACE_CORNER, H, HOOD_HALF, HOOD_REAR, LENGTH, NOSE_X, PROW, RIDGE, STEP_X, TRUCK_CENTRE,
  bandAt, bnsfLetters, csxLetters, endWords, flat, geTruck, mz, noseAt, noseFacets, nosePoly, noseWords, outward, paintedPolygon, planeText, polygon,
  sidePoly, sideWords,
} from "./geEs44Parts.ts";

// ---------------------------------------------------------------------------
// Measures along the body (CSX 755; the scale and checks in geEs44Parts.ts)

/** The end sill's face, the coupler's draft gear behind it. */
const SILL = 10.58;
const SILL_BOTTOM = 1.5;
/** The cab: its rear wall, eaves and flat roof (its half width). */
const CAB_X0 = 6.38;
const EAVE = 4.36;
const CAB_TOP = 4.7;
const ROOF_HALF = 0.95;
/** The windscreens' foot: height at the cab's corner and on the centre line. */
const FOOT_CORNER = 3.63;
const FOOT_RIDGE = 3.72;
/** The cab front's two planes: x at height y and z, raked back and meeting on the centre line like the nose. */
const cabAt = (y: number, z: number): number => 9.9367 - 0.2329 * y - 0.2058 * Math.abs(z);
/** The hood from the cab back: the blowers' and air intake's compartments, the engine's, the raised part, the radiator's front. */
const BLOWER = { x0: 0.72, x1: CAB_X0, top: 4.66 };
const ENGINE = { x0: -2.36, x1: 0.72, top: 4.43 };
const RAISED = { x0: -3.95, x1: -2.36, top: 4.58 };
/** The radiator: its wings' face heights, half width, rear corner and prow; the flares under the wings end at `flare`. */
const WING = { y0: 4.04, y1: 4.5, top: 4.62, half: 1.5, rear: -10.15, prow: -10.35, front: -4.3, tip: -3.75, mid: -6.55, flare: 1.42 };
/** The left side's inverter cabinet, out to the cab's width. */
const BULGE = { x0: 1.88, top: 3.45 };
/** The right side's duct with the raised walkway on it. */
const DUCT = { x0: 2.8, top: 2.38 };
const TANK = { x0: -4.15, x1: 4.4, y0: 0.2, top: 1.24, half: 1.5, shelf: 0.62 };

// ---------------------------------------------------------------------------
// Paint

export interface Es44Livery {
  title: string;
  number: string;
  palette: Record<string, MaterialSpec>;
  /** By height: the hood's sides, the blower and intake compartments' (default the hood's), the cab's and nose's sides, the cab front, the rear face, the wings' face. */
  body: readonly Band[];
  high?: readonly Band[];
  /** The radiator's sides, when the hood's bands end ahead of it (BNSF). */
  radiator?: readonly Band[];
  cab: readonly Band[];
  front: readonly Band[];
  rear: readonly Band[];
  wing: readonly Band[];
  /** The same with fewer bands for the distant model. */
  far: { body: readonly Band[]; cab: readonly Band[]; rear?: readonly Band[] };
  /** The nose's face and its hipped top. */
  face: string;
  noseTop: string;
  roof: string;
  cabRoof: string;
  /** The side sill, a stripe on it (offsets under the deck) and the platform's front edge. */
  frame: string;
  sillStripe?: readonly [number, number, string];
  /** Yellow patches along the sill. */
  patches?: boolean;
  platform: string;
  pilot: string;
  plough: string;
  trucks: string;
  steerable?: boolean;
  tank: string;
  reservoir: string;
  /** The side handrails, the corner rails over the stairs and the platforms' posts, the stairs' edges. */
  rails: string;
  cornerRails: string;
  posts: string;
  treads: string;
  frameMat: string;
  numberMat: string;
  numberEdge?: string;
  /** Number boards over the windscreens (default) or on the nose (CSX), and their paint. */
  boards?: "nose";
  board: string;
  boardHousing?: string;
  boardText: string;
  /** Three windows a cab side (BNSF) instead of two, the nose door's window, a third blower opening. */
  threeWindows?: boolean;
  doorWindow?: boolean;
  thirdBlower?: boolean;
  /** The radiator doors: groups of louvres (CSX) instead of five louvres and a square screen. */
  groupedLouvres?: boolean;
  /** The rear headlights in the wings' rear face (default) or on the hood's (BNSF). */
  rearLampLow?: boolean;
  lettering: (m: MeshBuilder) => void;
  marks: (m: MeshBuilder) => void;
}

const P = {
  upYellow: paint("#eeb02c"), upGrey: paint("#6f7377"), upRed: paint("#c22a34"), upBlue: paint("#2448a0"), upWhite: paint("#eceeec"), upNavy: paint("#26365f"),
  bnsfOrange: paint("#e9581d"), bnsfBlack: paint("#1f2124"), bnsfYellow: paint("#eeac2a"),
  csxBlue: paint("#46535f"), csxYellow: paint("#dd9a26"),
  truckGrey: paint("#4e4d4a", 0.85), truckGrime: paint("#7d7667", 0.9), truckBlack: paint("#36373a", 0.85),
  tankGrey: paint("#9b9b90", 0.7), tankDark: paint("#3a3c3f", 0.8), tankTaupe: paint("#77726c", 0.75), airTank: paint("#aeada5", 0.5), airTaupe: paint("#8b8680", 0.6), airDark: paint("#505356", 0.6),
  ploughGrey: paint("#4b4c4e", 0.85), boardBlack: paint("#151517", 0.4), silver: paint("#d4d6d6", 0.4), cream: paint("#d9d5c4", 0.7),
  screen: paint("#2a2826", 0.9), knuckle: paint("#62493c", 0.9),
};
const pick = (...names: Array<keyof typeof P>): Record<string, MaterialSpec> => Object.fromEntries(names.map((n) => [n, P[n]]));

// ---------------------------------------------------------------------------
// The design

export function buildEs44ac(l: Es44Livery): MeshBuilder {
  const m = new MeshBuilder({ ...US_PALETTE, ...pick("boardBlack", "silver", "cream", "screen", "knuckle"), ...l.palette });
  m.scope("frame", () => frame(m, l));
  m.scope("long hood", () => longHood(m, l));
  m.scope("front", () => nose(m, l));
  m.scope("cab", () => cab(m, l));
  m.scope("walkways", () => walkways(m, l));
  m.scope("trucks", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front truck" : "rear truck", () => m.bogie(() => geTruck(m, l.trucks, e, l.steerable === true)));
  });
  m.scope("underframe", () => underframe(m, l));
  m.scope("markings", () => l.marks(m));
  return m;
}

const across = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** A bent handrail through the points. */
function rail(m: MeshBuilder, mat: string, pts: readonly Vec3[], r = 0.022, n = 6): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n);
}

function frame(m: MeshBuilder, l: Es44Livery): void {
  m.scope("deck", () => {
    block(m, "walk", -STEP_X, STEP_X, D - 0.05, D, -DECK_HALF + 0.05, DECK_HALF - 0.05);
    for (const s of [-1, 1]) block(m, l.frame, -STEP_X, STEP_X, SILL_BOTTOM, D, ...side(s, DECK_HALF - 0.05, DECK_HALF));
    // the main sills, dark behind the piping
    for (const s of [-1, 1]) block(m, "underframe", -STEP_X, STEP_X, 1.0, D - 0.05, ...side(s, 0.25, 0.6));
    // the left side's deep skirt under the cab and the inverter cabinet
    extrude(m, l.frame, "z", [[2.0, SILL_BOTTOM], [2.4, 1.24], [8.9, 1.24], [9.2, SILL_BOTTOM]], [-DECK_HALF, -DECK_HALF + 0.05]);
  });
  m.scope("piping", () => {
    for (const s of [-1, 1]) for (const [y, z] of [[1.42, 1.4], [1.33, 1.3]] as const) m.rod("underframe", [-9.5, y, s * z], [9.5, y, s * z], 0.03, 5);
  });
  if (l.sillStripe)
    m.scope("sill stripe", () => {
      const [a, b, mat] = l.sillStripe!;
      for (const s of [-1, 1]) decalZ(m, mat, s * (DECK_HALF + 0.007), s, -STEP_X, STEP_X, D - b, D - a);
    });
  if (l.patches)
    m.scope("reflective patches", () => {
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++) decalZ(m, "bnsfYellow", s * (DECK_HALF + 0.004), s, -9.4 + i * 2.25, -8.95 + i * 2.25, D - 0.15, D - 0.04);
    });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => frameEnd(m, l, e));
}

function frameEnd(m: MeshBuilder, l: Es44Livery, e: number): void {
  const X = (a: number, b: number) => across(e, a, b);
  m.scope("platform", () => {
    // between the stairs, its edge a shallow prow
    const plan = ([[STEP_X, -0.93], [STEP_X, 0.93], [SILL - 0.06, 0.93], [SILL, 0.4], [SILL, -0.4], [SILL - 0.06, -0.93]] as const).map(([x, z]): [number, number] => [e * x, e * z]);
    m.prism("walk", plan, D - 0.18, D, true);
    m.cap("underframe", plan, D - 0.18, false);
    const edge: Vec3[] = [];
    for (const [a, b] of [[2, 3], [3, 4], [4, 5]] as const) {
      const p = plan[a]!, q = plan[b]!, o = e * 0.006;
      edge.push([p[0] + o, D - 0.17, p[1]], [q[0] + o, D - 0.17, q[1]], [q[0] + o, D - 0.005, q[1]], [p[0] + o, D - 0.17, p[1]], [q[0] + o, D - 0.005, q[1]], [p[0] + o, D - 0.005, p[1]]);
    }
    m.facets(e > 0 ? l.platform : l.sillStripe ? l.sillStripe[2] : l.platform, edge, [e, 0, 0]);
  });
  m.scope("pilot", () => {
    // the end plate between the stairs, its lower corners cut
    const p = ([[-0.92, 0.55], [-0.6, 0.3], [0.6, 0.3], [0.92, 0.55], [0.92, D - 0.18], [-0.92, D - 0.18]] as const).map(([z, y]): Vec3 => [e * (SILL - 0.06), y, z]);
    m.slab(l.pilot, p, [-e * 0.06, 0, 0]);
    // the class lamps and the red cap of the emergency valve
    for (const z of [-0.4, 0.22]) extrude(m, "cream", "x", ngon(8, 0.065, 0, z, 1.42), X(SILL - 0.07, SILL - 0.03));
    extrude(m, "plate", "x", ngon(8, 0.075, 0, -0.62, 1.42), X(SILL - 0.07, SILL - 0.02));
  });
  if (e > 0) m.scope("snow plough", () => plough(m, l.plough));
  m.scope("coupler", () => knuckleCoupler(m, e, SILL - 0.04, LENGTH / 2, 0.88));
  m.scope("hoses", () => {
    // three jumper hoses hanging on either side, the train's air hose beside the coupler
    for (const s of [-1, 1])
      for (const k of [0, 1, 2]) {
        const z = s * (0.66 + k * 0.085), x = e > 0 ? 10.92 : 10.62;
        rail(m, "rubber", [[e * (SILL - 0.05), 1.08, z], [e * (x - 0.02), 1.0, z], [e * x, 0.52, z + s * 0.02]], 0.022, 5);
      }
    rail(m, "rubber", [[e * (SILL - 0.05), 0.8, -0.4], [e * (SILL + 0.24), 0.72, -0.42], [e * (SILL + 0.32), 0.36, -0.36]], 0.032, 6);
    rail(m, "rubber", [[e * SILL, 1.4, -0.4], [e * (SILL + 0.12), 1.2, -0.28], [e * (SILL + 0.12), 1.18, -0.05], [e * SILL, 1.4, 0.22]], 0.024, 5);
  });
  m.scope("stairs", () => {
    for (const s of [-1, 1]) {
      // the side panel behind the stair, wider at the deck, and the well's rear wall
      extrude(m, l.pilot, "z", [[e * 9.8, 0.3], [e * (STEP_X + 0.004), 0.3], [e * (STEP_X + 0.004), D - 0.004], [e * 9.62, D - 0.004]], side(s, DECK_HALF - 0.08, DECK_HALF + 0.003));
      block(m, l.pilot, ...X(STEP_X - 0.04, STEP_X + 0.002), 0.3, D - 0.05, ...side(s, 0.9, DECK_HALF - 0.08));
      block(m, l.pilot, ...X(STEP_X, SILL - 0.12), 0.45, D - 0.18, ...side(s, 0.88, 0.92));
      for (let i = 0; i < 5; i++) {
        const y = 0.3 + i * 0.285;
        block(m, "underframe", ...X(STEP_X, SILL - 0.04), y - 0.035, y, ...side(s, 0.92, DECK_HALF - 0.02));
        // the painted edges
        block(m, l.treads, ...X(STEP_X, SILL - 0.02), y - 0.03, y + 0.004, ...side(s, DECK_HALF - 0.02, DECK_HALF + 0.005));
        block(m, l.treads, ...X(SILL - 0.04, SILL - 0.015), y - 0.03, y + 0.004, ...side(s, 0.92, DECK_HALF - 0.02));
      }
      // the red marker on the well's rear wall
      extrude(m, "lampRed", "x", ngon(8, 0.045, 0, s * 1.22, 1.45), X(STEP_X - 0.01, STEP_X + 0.012));
    }
  });
  m.scope("corner rails", () => {
    for (const s of [-1, 1]) {
      // the rail over the stair's rear edge: from the nose's face down to the panel, or on from the walkway's rail
      const back: Vec3[] = e > 0
        ? [[noseAt(1.12) + 0.01, 2.62, 1.12], [10.02, 2.62, 1.12], [10.02, 2.3, 1.13], [10.0, 1.78, DECK_HALF], [10.0, 0.9, DECK_HALF + 0.015]]
        : [[-9.5, 2.8, DECK_HALF - 0.02], [-9.86, 2.8, DECK_HALF - 0.02], [-9.93, 2.45, DECK_HALF], [-10.0, 1.75, DECK_HALF + 0.015], [-10.0, 0.9, DECK_HALF + 0.015]];
      rail(m, l.cornerRails, back.map((p) => mz(p, s)));
      // the one over its outer edge, from the platform's posts out and down to the pilot
      const out: Vec3[] = [[e * 10.44, 2.74, 0.34], [e * 10.44, 2.74, 0.8], [e * 10.5, 1.8, 1.46], [e * 10.52, 1.14, 1.5], [e * 10.54, 1.02, 1.16], [e * 10.5, 1.02, 0.92]];
      rail(m, l.cornerRails, out.map((p) => mz(p, s)));
      for (const z of [0.38, 0.66]) block(m, l.posts, ...X(10.4, 10.47), D, 2.72, ...side(s, z - 0.03, z + 0.03));
      // the uncoupling lever's loop at the platform's corner
      rail(m, l.cornerRails, [[e * 10.54, 1.5, s * 0.98], [e * 10.62, 1.78, s * 0.94], [e * 10.62, 1.72, s * 0.84], [e * 10.54, 1.4, s * 0.86]], 0.016, 5);
    }
    rail(m, "steel", [[e * 10.44, 2.62, -0.35], [e * 10.44, 2.5, 0], [e * 10.44, 2.62, 0.35]], 0.012, 4);
  });
  if (e > 0)
    m.scope("ditch lights", () => {
      for (const s of [-1, 1]) {
        const z = s * 0.86;
        block(m, l.posts, 10.3, 10.52, D, D + 0.34, z - 0.15, z + 0.15);
        block(m, l.posts, 10.28, 10.6, D - 0.03, D + 0.012, z - 0.19, z + 0.19);
        m.tube("silver", "x", z, D + 0.18, 0.125, 0.095, 10.52, 10.6, 12);
        extrude(m, "ditch", "x", ngon(12, 0.095, 0, z, D + 0.18), [10.52, 10.57]);
      }
    });
}

/**
 * The snow plough (UP 5304 and 5395, CSX 795): a mouldboard over the stairs' full width, hollow from its foot to
 * its rim, swept back toward the sides, its rim climbing outward, cut out round the coupler and at the lower corners.
 */
function plough(m: MeshBuilder, mat: string): void {
  const stations = [0, 0.42, 0.78, 1.1, 1.34, 1.56];
  const foot = [0.1, 0.1, 0.1, 0.1, 0.24, 0.5];
  const rim = [0.56, 1.0, 1.05, 1.1, 1.15, 1.2];
  const rows = 4;
  const xAt = (z: number, y: number): number => {
    const v = (y - 0.1) / 1.1;
    return 10.72 + 0.2 * (1 - (z / 1.56) * (z / 1.56)) + 0.17 * (2 * v - 1) * (2 * v - 1);
  };
  for (const s of [-1, 1])
    for (let i = 0; i + 1 < stations.length; i++) {
      const za = stations[i]!, zb = stations[i + 1]!;
      const ta = i === 0 ? rim[0]! : rim[i]!, tb = i === 0 ? rim[0]! : rim[i + 1]!;
      const p = (z: number, y0: number, y1: number, k: number, back: number): Vec3 => {
        const y = y0 + ((y1 - y0) * k) / rows;
        return [xAt(z, y) - back, y, s * z];
      };
      const front: Vec3[] = [], rear: Vec3[] = [];
      for (let k = 0; k < rows; k++)
        for (const [out, back] of [[front, 0], [rear, 0.035]] as const) {
          const a = p(za, foot[i]!, ta, k, back), b = p(zb, foot[i + 1]!, tb, k, back), c = p(zb, foot[i + 1]!, tb, k + 1, back), d = p(za, foot[i]!, ta, k + 1, back);
          out.push(a, b, c, a, c, d);
        }
      m.facets(mat, front, [1, 0, 0]);
      m.facets(mat, rear, [-1, 0, 0]);
      for (const [k, up] of [[0, -1], [rows, 1]] as const) {
        const a = p(za, foot[i]!, ta, k, 0), b = p(zb, foot[i + 1]!, tb, k, 0), c = p(zb, foot[i + 1]!, tb, k, 0.035), d = p(za, foot[i]!, ta, k, 0.035);
        m.facets(mat, [a, b, c, a, c, d], [0, up, 0]);
      }
    }
  // the outer edges and the coupler pocket's
  for (const s of [-1, 1])
    for (const [z, y0, y1, dir] of [[1.56, 0.5, 1.2, 1], [0.42, 0.56, 1.0, -1]] as const) {
      const pts: Vec3[] = [];
      for (let k = 0; k < rows; k++) {
        const a = y0 + ((y1 - y0) * k) / rows, b = y0 + ((y1 - y0) * (k + 1)) / rows;
        const q: Vec3[] = [[xAt(z, a), a, s * z], [xAt(z, b), b, s * z], [xAt(z, b) - 0.035, b, s * z], [xAt(z, a) - 0.035, a, s * z]];
        pts.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
      }
      m.facets(mat, pts, [0, 0, s * dir]);
    }
  // its brackets, and the footboards on its rim
  for (const s of [-1, 1]) {
    for (const z of [0.6, 1.0]) block(m, mat, SILL - 0.08, 10.74, 0.5, 0.95, s * z - 0.03, s * z + 0.03);
    block(m, "silver", 10.8, 10.86, 1.08, 1.11, ...side(s, 0.62, 1.12));
  }
}

/** A box section of the hood, its roof corners chamfered. */
function hoodBox(m: MeshBuilder, l: Es44Livery, bands: readonly Band[], x0: number, x1: number, top: number, ends: readonly number[]): void {
  const h = HOOD_HALF, r = 0.1;
  paintedSweep(m, "x", [[-h, D], [h, D], [h, top - r], [h - r, top], [-(h - r), top], [-h, top - r]], x0, x1, { bands, ends: bands, roofFrom: top - 0.02, roof: l.roof }, ends);
}

/** A dark screen in the side s of the hood with upright bars. */
function screen(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, zw = HOOD_HALF, bars = 0): void {
  decalZ(m, "screen", s * (zw + 0.005), s, x0, x1, y0, y1);
  for (let i = 0; i < bars; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / bars;
    decalZ(m, "grille", s * (zw + 0.009), s, x - 0.016, x + 0.016, y0 + 0.03, y1 - 0.03);
  }
}

function longHood(m: MeshBuilder, l: Es44Livery): void {
  const high = l.high ?? l.body;
  m.scope("engine hood", () => hoodBox(m, l, l.body, ENGINE.x0, ENGINE.x1, ENGINE.top, []));
  m.scope("raised hood", () => hoodBox(m, l, l.body, RAISED.x0, RAISED.x1, RAISED.top, [1]));
  m.scope("intake", () => {
    screen(m, 1, 1.14, 2.15, 3.96, 4.47, HOOD_HALF, 9);
    screen(m, -1, 0.95, 1.55, 3.96, 4.47, HOOD_HALF, 5);
  });
  m.scope("dynamic brake", () => {
    hoodBox(m, l, high, BLOWER.x0, BLOWER.x1, BLOWER.top, [-1]);
    for (const s of [-1, 1]) {
      const open = s > 0 ? [[2.95, 3.5], [3.78, 4.33]] : [[3.75, 4.45], [4.85, 5.55]];
      if (l.thirdBlower) open.push(s > 0 ? [5.2, 5.77] : [2.95, 3.5]);
      for (const [a, b] of open as Array<[number, number]>) {
        decalZ(m, "screen", s * (HOOD_HALF + 0.005), s, a, b, 3.9, 4.52);
        // the resistor banks behind the opening, its bright frame
        for (let k = 0; k < 6; k++) decalZ(m, "grille", s * (HOOD_HALF + 0.009), s, a + 0.05, b - 0.05, 3.94 + k * 0.095, 3.985 + k * 0.095);
        for (const x of [a, b]) block(m, l.thirdBlower ? "black" : "silver", x - 0.02, x + 0.02, 3.88, 4.54, ...side(s, HOOD_HALF, HOOD_HALF + 0.03));
      }
    }
    // the door onto the raised walkway and its seams
    for (const x of [4.5, 5.05]) decalZ(m, "black", HOOD_HALF + 0.004, 1, x - 0.01, x + 0.01, DUCT.top + 0.05, 4.3);
    decalZ(m, "black", HOOD_HALF + 0.004, 1, 4.5, 5.05, 4.29, 4.31);
    block(m, l.cabRoof, 5.8, CAB_X0 - 0.1, BLOWER.top, BLOWER.top + 0.05, -0.8, 0.8);
  });
  m.scope("inverter cabinet", () => inverterCabinet(m, l));
  m.scope("air duct", () => {
    // the duct along the right walkway between the cab and the intake, with louvres; the walkway climbs over it
    paintedSweep(m, "x", [[HOOD_HALF - 0.02, D], [H, D], [H, DUCT.top], [HOOD_HALF - 0.02, DUCT.top]], DUCT.x0, CAB_X0, { bands: l.cab, roofFrom: DUCT.top - 0.001, roof: "walk" }, [-1]);
    for (const [a, b] of [[4.3, 4.78], [5.58, 6.05]] as const) louvres(m, l, 1, a, b, 1.98, 2.24, 4);
    // the step up to it
    block(m, l.frame, DUCT.x0 - 0.3, DUCT.x0, D, D + 0.34, HOOD_HALF + 0.05, H - 0.06);
  });
  m.scope("battery box", () => paintedSweep(m, "x", [[-H + 0.08, D], [-HOOD_HALF + 0.02, D], [-HOOD_HALF + 0.02, 2.2], [-H + 0.08, 2.2]], 0.55, BULGE.x0, { bands: l.body, roofFrom: 2.199, roof: "walk" }, [-1]));
  m.scope("radiator", () => radiator(m, l));
  m.scope("exhaust", () => {
    exhaust(m, -2.82, 0, RAISED.top - 0.02, RAISED.top + 0.17, 0.52, 0.8);
    block(m, "black", -3.16, -2.48, RAISED.top, RAISED.top + 0.04, -0.52, 0.52);
  });
  m.scope("horn", () => {
    // the horn stands on the engine hood, amidships: three bells ahead, two back
    const x = -0.95, y = ENGINE.top;
    block(m, "black", x - 0.05, x + 0.05, y - 0.01, y + 0.16, -0.05, 0.05);
    block(m, "black", x - 0.04, x + 0.04, y + 0.14, y + 0.2, -0.32, 0.32);
    for (const [z, d, len] of [[-0.27, 1, 0.38], [0, 1, 0.3], [0.27, 1, 0.42], [-0.14, -1, 0.3], [0.14, -1, 0.34]] as const)
      m.sweep("black", "x", ngon(8, 0.035, 0, z, y + 0.21), x, ngon(8, 0.085, 0, z, y + 0.21), x + d * len);
  });
  m.scope("doors", () => {
    const seams = [-3.37, -2.88, -2.36, -1.86, -1.38, -0.92, -0.43, 0.06, 0.55];
    for (const s of [-1, 1]) {
      const zz = s * (HOOD_HALF + 0.004);
      for (const x of seams) decalZ(m, "black", zz, s, x - 0.009, x + 0.009, D + 0.12, 4.27);
      for (const x of [1.2, 1.63, 1.98, 2.34]) if (s > 0) decalZ(m, "black", zz, s, x - 0.009, x + 0.009, D + 0.12, 3.86);
      // the latches at the doors' foot and head
      for (const x of [-3.12, -1.12, 0.3, ...(s > 0 ? [0.95, 2.5] : [])]) for (const y of [1.95, 3.35]) block(m, "black", x - 0.04, x + 0.04, y - 0.05, y + 0.05, ...side(s, HOOD_HALF, HOOD_HALF + 0.02));
    }
  });
  m.scope("lettering", () => l.lettering(m));
  m.scope("rear headlight", () => {
    // in a box on the wings' rear prow, or on the hood's rear face under a plain box
    const low = l.rearLampLow === true;
    block(m, bandAt(l.wing, 4.4), WING.prow - 0.06, WING.prow + 0.16, 3.98, 4.56, -0.17, 0.17);
    const x = low ? HOOD_REAR : WING.prow - 0.06, ys = low ? [2.78, 2.98] : [4.15, 4.36];
    block(m, "black", x - 0.03, x + 0.002, ys[0]! - 0.12, ys[1]! + 0.12, -0.13, 0.13);
    for (const y of ys) extrude(m, "lampHead", "x", ngon(12, 0.085, 0, 0, y), [x - 0.05, x - 0.03]);
  });
  m.scope("rear markers", () => {
    for (const s of [-1, 1]) extrude(m, "lampRed", "x", ngon(8, 0.055, 0, s * 0.92, 2.32), [HOOD_REAR - 0.03, HOOD_REAR + 0.002]);
    // the grab irons beside the rear door
    for (const s of [-1, 1]) m.rod(l.cornerRails, [HOOD_REAR - 0.05, 2.1, s * 0.62], [HOOD_REAR - 0.05, 3.2, s * 0.62], 0.016, 5);
    for (const z of [-0.42, 0.42]) decalX(m, "black", HOOD_REAR - 0.004, -1, z - 0.009, z + 0.009, D + 0.1, 3.5);
  });
}

/** Horizontal louvres in the side's own paint over a dark field. */
function louvres(m: MeshBuilder, l: Es44Livery, s: number, x0: number, x1: number, y0: number, y1: number, n: number): void {
  decalZ(m, "screen", s * (H + 0.004), s, x0, x1, y0, y1);
  const p = (y1 - y0) / n;
  for (let i = 0; i < n; i++) decalZ(m, bandAt(l.cab, y0 + (i + 0.35) * p), s * (H + 0.008), s, x0 + 0.03, x1 - 0.03, y0 + (i + 0.1) * p, y0 + (i + 0.62) * p);
}

/** The left side's cabinet at the cab's width: two pressed pyramids over a row of doors; the blowers' catwalk on top. */
function inverterCabinet(m: MeshBuilder, l: Es44Livery): void {
  const { x0, top } = BULGE;
  paintedSweep(m, "x", [[-H, D], [-HOOD_HALF + 0.02, D], [-HOOD_HALF + 0.02, top], [-H, top]], x0, CAB_X0, { bands: l.cab, roofFrom: top - 0.001, roof: "walk" }, [-1]);
  const paintMat = bandAt(l.cab, 2.9);
  for (const [a, b] of [[2.15, 3.6], [3.6, 5.05]] as const) {
    const y0 = 2.3, y1 = top - 0.06, ap: Vec3 = [(a + b) / 2, y1 - 0.4, -H - 0.08];
    const c: Vec3[] = [[a, y0, -H - 0.003], [b, y0, -H - 0.003], [b, y1, -H - 0.003], [a, y1, -H - 0.003]];
    for (let i = 0; i < 4; i++) {
      const tri = [c[i]!, c[(i + 1) % 4]!, ap];
      m.facets(paintMat, tri, outward(tri, [0, 0, -1]));
    }
  }
  const zz = -(H + 0.005);
  for (const x of [3.05, 4.25, 5.4]) decalZ(m, "black", zz, -1, x - 0.008, x + 0.008, D + 0.04, 2.2);
  decalZ(m, "black", zz, -1, x0 + 0.1, CAB_X0 - 0.05, 2.2, 2.216);
  decalZ(m, "black", zz, -1, 5.5, 5.516, 2.22, top - 0.08);
  // the catwalk's rail with its brackets, and the grab rail down to the walkway
  const z = -H + 0.06;
  for (const y of [3.92, 4.46]) m.rod(l.rails, [CAB_X0 - 0.04, y, z], [2.35, y, z], 0.018, 6);
  for (const x of [6.2, 5.0, 3.7, 2.4]) block(m, l.rails, x - 0.03, x + 0.03, top - 0.1, 4.47, z - 0.03, z + 0.005);
  rail(m, l.rails, [[2.35, 4.46, z], [1.95, 4.4, z], [1.05, 3.2, -HOOD_HALF - 0.14], [0.4, 3.12, -HOOD_HALF - 0.14], [0.4, 2.8, -HOOD_HALF - 0.02]], 0.02, 6);
}

/** The radiator: the hood flaring out under the wings over screened intakes, the wings' deep face and rear prow, the cores on top. */
function radiator(m: MeshBuilder, l: Es44Livery): void {
  const w = WING, F = w.flare, hh = HOOD_HALF;
  const flares = [
    { x0: HOOD_REAR, x1: w.mid, foot: 3.35, screens: [[-9.46, -8.23], [-8.1, -6.9]] },
    { x0: w.mid, x1: RAISED.x0, foot: 3.66, screens: [[-6.2, -4.95]] },
  ];
  for (const { x0, x1, foot, screens } of flares) {
    const sides = l.radiator ?? l.body, paintIt = { bands: sides, ends: l.rear, roofFrom: w.y0 + 0.01, roof: l.roof }, rearEnd = x0 === HOOD_REAR ? [-1] : [];
    paintedSweep(m, "x", [[-hh, D], [hh, D], [hh, foot], [-hh, foot]], x0, x1, paintIt, rearEnd);
    paintedSweep(m, "x", [[-hh, foot], [hh, foot], [F, w.y0 + 0.02], [-F, w.y0 + 0.02]], x0, x1, paintIt, rearEnd);
    // the flare's front end, a step out from the next one or from the hood
    for (const s of [-1, 1]) m.facets(bandAt(sides, foot + 0.2), [[x1, foot, s * hh], [x1, w.y0 + 0.02, s * F], [x1, x0 === HOOD_REAR ? 3.66 : w.y0 + 0.02, s * hh]], [1, 0, 0]);
    const dy = w.y0 - foot, dz = F - hh, len = Math.hypot(dy, dz);
    for (const s of [-1, 1]) {
      const n: Vec3 = [0, -dz / len, (s * dy) / len];
      const at = (x: number, t: number, off: number): Vec3 => [x, foot + dy * t + n[1] * off, s * (hh + dz * t) + n[2] * off];
      const quad = (mat: string, a: number, b: number, t0: number, t1: number, off: number) =>
        m.facets(mat, [at(a, t0, off), at(b, t0, off), at(b, t1, off), at(a, t0, off), at(b, t1, off), at(a, t1, off)], n);
      for (const [a, b] of screens as Array<[number, number]>) {
        quad("screen", a, b, 0.08, 0.94, 0.005);
        for (let i = 1; i < 7; i++) quad("grille", a + 0.03, b - 0.03, 0.08 + i * 0.122 - 0.012, 0.08 + i * 0.122 + 0.012, 0.009);
      }
    }
  }
  m.scope("wings", () => {
    const ring = (inset: number): Array<[number, number]> => {
      const h = w.half - inset;
      return [[w.prow + inset, 0], [w.rear + inset, h], [w.front, h], [w.tip, hh - inset], [w.tip, -(hh - inset)], [w.front, -h], [w.rear + inset, -h]];
    };
    m.cap(bandAt(l.wing, w.y0), ring(0), w.y0, false);
    const cuts = l.wing.filter((b) => b[1] > w.y0 && b[0] < w.y1);
    for (const [a, b, mat] of cuts) m.prism(mat, ring(0), Math.max(a, w.y0), Math.min(b, w.y1), false);
    m.loft(l.roof, ring(0), w.y1, ring(0.28), w.top);
  });
  m.scope("cores", () => {
    // the radiator cores under their screens, and the plain cover ahead of them
    const plan = (x0: number, x1: number, z: number): Array<[number, number]> => [[x0, -z], [x0, z], [x1, z], [x1, -z]];
    m.loft("screen", plan(-9.7, -6.95, 1.1), w.top, plan(-9.6, -6.95, 0.92), w.top + 0.09);
    for (let i = 1; i < 6; i++) block(m, "grille", -9.6 + i * 0.44 - 0.025, -9.6 + i * 0.44 + 0.025, w.top + 0.08, w.top + 0.1, -0.92, 0.92);
    m.loft(l.roof, plan(-6.95, -4.1, 1.1), w.top, plan(-6.95, -4.5, 0.92), w.top + 0.09);
  });
  m.scope("radiator doors", () => {
    for (const s of [-1, 1]) {
      const tall: Array<[number, number, number, number]> = l.groupedLouvres
        ? [[-9.16, -8.85, 1.94, 3.1], [-8.75, -8.45, 2.12, 2.95], [-8.34, -8.03, 1.94, 3.1], [-7.82, -7.51, 1.94, 3.1], [-7.29, -6.98, 1.94, 3.1]]
        : [[-9.2, -8.9, 1.98, 3.16], [-8.73, -8.44, 2.12, 2.95], [-8.3, -8.0, 1.98, 3.16], [-7.8, -7.42, 1.92, 3.14], [-6.94, -6.58, 1.92, 3.1]];
      if (l.groupedLouvres && s > 0) tall.push([-6.72, -6.41, 1.94, 3.1], [-6.28, -6.01, 2.12, 2.95], [-5.9, -5.59, 1.94, 3.1]);
      // the left side's rear end holds the hand brake instead of the first louvres
      const shift = s < 0 ? 1.05 : 0;
      if (!l.groupedLouvres) tall.push([-6.3, -5.5, 2.12, 3.42], [-5.28, -4.86, 2.95, 3.4]);
      for (const [a, b, y0, y1] of s < 0 && !l.groupedLouvres ? tall.filter((_, i) => i !== 3 && i !== 4) : tall) {
        const d = s < 0 && b < -6.4 ? shift : 0;
        screen(m, s, a + d, b + d, y0, y1, hh, Math.max(3, Math.round((b - a) / 0.1)));
        // the door's frame
        for (const x of [a + d - 0.05, b + d + 0.05]) decalZ(m, "black", s * (hh + 0.004), s, x - 0.008, x + 0.008, y0 - 0.12, Math.min(3.32, y1 + 0.1));
      }
      for (const x of [-9.4, -4.6, -4.2]) decalZ(m, "black", s * (hh + 0.004), s, x - 0.008, x + 0.008, D + 0.12, 3.28);
    }
  });
  m.scope("hand brake", () => {
    const x = -8.85, y = 2.78, z = -(hh + 0.12);
    decalZ(m, "black", -(hh + 0.004), -1, x - 0.36, x + 0.36, 2.05, 3.3);
    decalZ(m, bandAt(l.body, 2.7), -(hh + 0.008), -1, x - 0.34, x + 0.34, 2.07, 3.28);
    m.tube(bandAt(l.body, 2.7), "z", x, y, 0.29, 0.255, z - 0.02, z + 0.02, 14);
    for (const a of [0.4, 0.4 + (Math.PI * 2) / 3, 0.4 + (Math.PI * 4) / 3]) m.rod(bandAt(l.body, 2.7), [x, y, z], [x + Math.cos(a) * 0.26, y + Math.sin(a) * 0.26, z], 0.022, 4);
    m.rod("black", [x, y, z - 0.03], [x, y, -hh], 0.05, 6);
  });
}

/** The nose: its prow, the hipped top, the headlights beside the ridge, the door, the grab irons. */
function nose(m: MeshBuilder, l: Es44Livery): void {
  m.scope("nose", () => {
    for (const s of [-1, 1]) {
      const A: Vec3 = [noseAt(0), RIDGE, 0], B: Vec3 = [NOSE_X, FACE_CORNER, s * H];
      polygon(m, l.face, [[NOSE_X, D, s * H], B, A, [noseAt(0), D, 0]], [1, 0, (s * PROW) / H]);
      const C: Vec3 = [cabAt(FOOT_CORNER, H), FOOT_CORNER, s * H], F: Vec3 = [cabAt(FOOT_RIDGE, 0), FOOT_RIDGE, 0];
      for (const tri of [[A, B, C], [A, C, F]]) polygon(m, l.noseTop, tri, outward(tri, [0.1, 1, s * 0.3]));
      // the grab rail at the windscreens' foot
      m.rod("black", [9.35, 3.72, s * 0.35], [9.05, 3.68, s * 1.2], 0.014, 5);
    }
  });
  m.scope("headlights", () => {
    // the pair stands beside the ridge, on the right-hand plane
    const z = 0.15, x = noseAt(z);
    nosePoly(m, "black", [[0.02, 3.02], [0.28, 3.02], [0.28, 3.5], [0.02, 3.5]]);
    for (const y of [3.14, 3.37]) {
      m.tube("silver", "x", z, y, 0.105, 0.085, x - 0.02, x + 0.045, 12);
      extrude(m, "lampHead", "x", ngon(12, 0.085, 0, z, y), [x - 0.02, x + 0.032]);
    }
  });
  m.scope("nose door", () => {
    // left of the ridge: its seams, three hinges, and on some a rounded window
    nosePoly(m, "black", [[-0.03, 1.85], [-0.018, 1.85], [-0.018, 3.5], [-0.03, 3.5]], 0.006);
    nosePoly(m, "black", [[-0.63, 1.85], [-0.618, 1.85], [-0.618, 3.42], [-0.63, 3.42]], 0.006);
    for (const y of [2.05, 2.62, 3.22]) block(m, l.face, noseAt(0.64) - 0.03, noseAt(0.64) + 0.05, y - 0.07, y + 0.07, -0.69, -0.59);
    if (l.doorWindow) {
      const pane = (r: number): Array<[number, number]> => [[-0.38 - r, 3.06], [-0.38 - r, 3.24], [-0.38 - r * 0.6, 3.24 + r * 0.6], [-0.38 + r * 0.6, 3.24 + r * 0.6], [-0.38 + r, 3.24], [-0.38 + r, 3.06], [-0.38 + r * 0.6, 3.06 - r * 0.6], [-0.38 - r * 0.6, 3.06 - r * 0.6]];
      nosePoly(m, "rubber", pane(0.165), 0.008);
      nosePoly(m, "glass", pane(0.125), 0.012);
    }
  });
  m.scope("grab irons", () => {
    // the ladder of grab irons right of the headlights, one more on the door side
    for (const [z0, z1, y] of [[0.36, 0.72, 3.3], [0.36, 0.72, 2.92], [0.36, 0.72, 2.45], [0.36, 0.72, 2.1], [-1.2, -0.85, 2.2]] as const) {
      const a = noseAt(z0), b = noseAt(z1);
      rail(m, l.face, [[a, y, z0], [a + 0.07, y - 0.03, z0], [b + 0.07, y - 0.03, z1], [b, y, z1]], 0.013, 4);
    }
  });
  if (l.boards === "nose")
    m.scope("number boards", () => {
      for (const s of [-1, 1]) {
        const at = (z: number, y: number, d: number): Vec3 => [noseAt(z) + d, y, s * z];
        m.slab("black", [at(0.76, 2.72, 0.04), at(1.44, 2.72, 0.04), at(1.44, 3.0, 0.04), at(0.76, 3.0, 0.04)], [-0.05, 0, 0]);
        nosePoly(m, l.board, ([[0.79, 2.75], [1.41, 2.75], [1.41, 2.97], [0.79, 2.97]] as const).map(([z, y]): [number, number] => [s * z, y]), 0.045);
        noseWords(m, l.boardText, l.number, s * 1.1, 2.785, 0.15, 0.12, 0.05, 0, 0.032, 0.05);
      }
    });
}

function cab(m: MeshBuilder, l: Es44Livery): void {
  const top = (z: number) => cabAt(CAB_TOP, z);
  const N = (s: number): Vec3 => [1, 0.2329, s * 0.2058];
  const nl = Math.hypot(...N(1));
  /** A point of the front plane at (z, y), standing `off` proud of it. */
  const at = (z: number, y: number, off: number): Vec3 => [cabAt(y, z) + off / nl, y + (off * 0.2329) / nl, z + (Math.sign(z) * off * 0.2058) / nl];
  m.scope("shell", () => {
    for (const s of [-1, 1]) {
      // the side with the nose's behind it, up to the eaves
      const wall: Vec3[] = [[CAB_X0, D, s * H], [NOSE_X, D, s * H], [NOSE_X, FACE_CORNER, s * H], [cabAt(FOOT_CORNER, H), FOOT_CORNER, s * H], [cabAt(EAVE, H), EAVE, s * H], [CAB_X0, EAVE, s * H]];
      paintedPolygon(m, l.cab, wall, [0, 0, s]);
      const half: Vec3[] = [[cabAt(FOOT_RIDGE, 0), FOOT_RIDGE, 0], [cabAt(FOOT_CORNER, H), FOOT_CORNER, s * H], [cabAt(EAVE, H), EAVE, s * H], [top(ROOF_HALF), CAB_TOP, s * ROOF_HALF], [top(0), CAB_TOP, 0]];
      paintedPolygon(m, l.front, half, N(s));
      const slope: Vec3[] = [[CAB_X0, EAVE, s * H], [cabAt(EAVE, H), EAVE, s * H], [top(ROOF_HALF), CAB_TOP, s * ROOF_HALF], [CAB_X0, CAB_TOP, s * ROOF_HALF]];
      polygon(m, l.cabRoof, slope, outward(slope, [0, 1, s]));
      polygon(m, l.cabRoof, [[CAB_X0, CAB_TOP, 0], [CAB_X0, CAB_TOP, s * ROOF_HALF], [top(ROOF_HALF), CAB_TOP, s * ROOF_HALF], [top(0), CAB_TOP, 0]], [0, 1, 0]);
    }
    paintedPolygon(m, l.cab, [[CAB_X0, D, -H], [CAB_X0, D, H], [CAB_X0, EAVE, H], [CAB_X0, CAB_TOP, ROOF_HALF], [CAB_X0, CAB_TOP, -ROOF_HALF], [CAB_X0, EAVE, -H]], [-1, 0, 0]);
  });
  m.scope("windscreen", () => {
    for (const s of [-1, 1]) {
      const pane = (mat: string, g: number, off: number, r: number) => {
        const [a, b, c, d] = [0.1 + g, 1.45 - g, 3.8 + g, 4.27 - g];
        const q: Array<[number, number]> = [[a + r, c], [b - r, c], [b, c + r], [b, d - r], [b - r, d], [a + r, d], [a, d - r], [a, c + r]];
        polygon(m, mat, q.map(([z, y]) => at(s * z, y, off)), N(s));
      };
      pane("rubber", 0, 0.004, 0.09);
      pane("glass", 0.035, 0.009, 0.07);
      // the wipers hang from a bar over the pane
      m.rod("black", at(s * 0.2, 4.33, 0.07), at(s * 1.35, 4.33, 0.07), 0.011, 4);
      for (const z of [0.5, 1.02]) m.rod("black", at(s * z, 4.33, 0.07), at(s * (z + 0.2), 3.98, 0.025), 0.01, 4);
    }
  });
  if (l.boards !== "nose")
    m.scope("number boards", () => {
      for (const s of [-1, 1]) {
        const [y0, y1] = [4.4, 4.66];
        const f = (z: number, y: number, d: number): Vec3 => [cabAt(y0, z) + 0.03 + d, y, s * z];
        m.slab(l.boardHousing ?? bandAt(l.front, 4.6), [f(0.3, y0, 0), f(1.0, y0, 0), f(1.0, y1, 0), f(0.3, y1, 0)], [-0.16, 0, 0]);
        polygon(m, l.board, [f(0.32, y0 + 0.02, 0.004), f(0.98, y0 + 0.02, 0.004), f(0.98, y1 - 0.02, 0.004), f(0.32, y1 - 0.02, 0.004)], [1, 0, s * 0.2]);
        planeText(m, l.boardText, l.number, [cabAt(y0, 0.65) + 0.04, y0 + 0.055, s * 0.65], [s * 0.2058 * 0.98, 0, -0.98], [1, 0, s * 0.2], 0.15, 0.115, 0.03, 0, 0.03);
      }
    });
  m.scope("side windows", () => {
    for (const s of [-1, 1]) {
      const zz = s * (H + 0.004), y0 = 3.6, y1 = 4.24;
      const panes: Array<[number, number]> = l.threeWindows ? [[6.55, 6.89], [6.98, 7.86], [7.92, 8.27]] : [[6.68, 7.98], [8.1, 8.42]];
      panes.forEach(([a, b], i) => {
        const wide = b - a > 0.6;
        decalZ(m, wide || l.threeWindows ? l.frameMat : "rubber", zz, s, a, b, y0, y1);
        decalZ(m, "glass", zz + s * 0.004, s, a + 0.035, b - 0.035, y0 + 0.035, y1 - 0.035);
        if (!wide) return;
        decalZ(m, l.frameMat, zz + s * 0.008, s, (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, y0 + 0.035, y1 - 0.035);
        // the sunshade over the sliding pair, the mirror at its front
        m.slab(bandAt(l.cab, 4.3), [[a - 0.05, 4.33, s * H], [b + 0.05, 4.33, s * H], [b - 0.1, 4.22, s * (H + 0.07)], [a + 0.1, 4.22, s * (H + 0.07)]], [0, -0.02, 0]);
        if (i >= 0) block(m, "silver", b - 0.1, b - 0.06, 3.68, 4.08, ...side(s, H + 0.005, H + 0.075));
      });
    }
  });
  m.scope("cab doors", () => {
    // the louvred doors under the cab: two broad ones on the right, one screen on the left
    louvres(m, l, 1, 6.82, 7.62, 1.84, 2.42, 8);
    louvres(m, l, 1, 7.84, 8.58, 1.84, 2.42, 8);
    decalZ(m, "screen", -(H + 0.004), -1, 7.1, 7.58, 1.86, 2.44);
    for (const s of [-1, 1]) decalZ(m, "black", s * (H + 0.004), s, 6.5, 8.72, 2.56, 2.58);
    for (const x of [6.72, 8.0]) decalZ(m, "black", -(H + 0.004), -1, x - 0.008, x + 0.008, D + 0.04, 2.56);
  });
  m.scope("number", () => {
    for (const s of [-1, 1]) {
      // heavy figures 0.47 m tall, UP's with a dark edge
      const at = (mat: string, stroke: number, off: number) =>
        planeText(m, mat, l.number, [7.6, l.boards === "nose" ? 2.96 : 2.84, s * (H + off)], [s, 0, 0], [0, 0, s], 0.47, 0.34, 0.06, 0, stroke);
      if (l.numberEdge) at(l.numberEdge, 0.106, 0.006);
      at(l.numberMat, 0.08, 0.01);
    }
  });
  m.scope("rear windows", () => {
    for (const s of [-1, 1]) {
      decalX(m, "rubber", CAB_X0 - 0.004, -1, ...side(s, HOOD_HALF + 0.07, H - 0.07), 3.6, 4.2);
      decalX(m, "glass", CAB_X0 - 0.008, -1, ...side(s, HOOD_HALF + 0.1, H - 0.1), 3.64, 4.16);
    }
  });
  m.scope("roof fittings", () => {
    // the air conditioner's pale cover, the aerials
    m.loft("cream", [[6.75, -0.5], [6.75, 0.5], [8.2, 0.5], [8.2, -0.5]], CAB_TOP, [[6.85, -0.4], [6.85, 0.4], [8.05, 0.4], [8.05, -0.4]], CAB_TOP + 0.1);
    for (const z of [-0.72, 0.72]) block(m, "silver", 8.28, 8.46, CAB_TOP, CAB_TOP + 0.09, z - 0.08, z + 0.08);
    m.prism("black", ngon(6, 0.02, 0, 6.6, 0.7), CAB_TOP, CAB_TOP + 0.18);
  });
}

function walkways(m: MeshBuilder, l: Es44Livery): void {
  const z = DECK_HALF - 0.02;
  const post = (x: number, s: number, y0: number, y1: number) => block(m, l.rails, x - 0.025, x + 0.025, y0, y1, ...side(s, z - 0.01, z + 0.035));
  m.scope("right rail", () => {
    // along the walkway, up beside the step and over the duct to the cab
    rail(m, l.rails, [[-9.5, 2.8, z], [2.35, 2.8, z], [2.85, 3.42, z - 0.03], [CAB_X0, 3.42, z - 0.03]]);
    for (const x of [-9.35, -7.87, -6.5, -5.1, -3.9, -2.55, -1.07, 0.5, 1.95]) post(x, 1, SILL_BOTTOM + 0.02, 2.8);
    for (const x of [2.98, 3.84, 5.18]) block(m, l.rails, x - 0.02, x + 0.02, DUCT.top - 0.3, 3.42, z - 0.03, z + 0.012);
  });
  m.scope("left rail", () => {
    rail(m, l.rails, [[-9.5, 2.8, -z], [BULGE.x0 + 0.3, 2.8, -z - 0.03]]);
    for (const x of [-9.35, -7.87, -6.5, -5.1, -3.9, -2.55, -1.07, 0.5, 1.75]) post(x, -1, SILL_BOTTOM + 0.02, 2.8);
  });
}

/**
 * The 5,000 gallon tank, one metre deep to 0.2 m over the rail, its lower edges cut and its ends raked. The left
 * side is plain; the right one drops to a shelf between two end blocks, and there lie the main reservoirs, two
 * short fat cylinders end to end (CSX 755, UP 5320, BNSF 5947).
 */
function underframe(m: MeshBuilder, l: Es44Livery): void {
  const t = TANK, R = 0.12;
  m.scope("fuel tank", () => {
    const low = (z: number): Array<[number, number]> => [[0, t.y0], [z - 0.45, t.y0], [z, t.y0 + 0.44], [z, t.shelf], [0, t.shelf]];
    const mirror = (q: Array<[number, number]>, s: number): Array<[number, number]> => q.map(([a, b]) => [s * a, b]);
    const solid = (q: Array<[number, number]>, x0: number, x1: number) => {
      const end = q.map(([a, b]): [number, number] => [a, Math.max(b, t.y0 + 0.13)]);
      m.sweep(l.tank, "x", end, x0, q, x0 + R);
      m.sweep(l.tank, "x", q, x0 + R, q, x1 - R);
      m.sweep(l.tank, "x", q, x1 - R, end, x1);
    };
    // left of the centre line the full depth, right of it the body under the shelf
    solid([[0, t.y0], [-(t.half - 0.45), t.y0], [-t.half, t.y0 + 0.44], [-t.half, t.top - 0.04], [-t.half + 0.05, t.top], [0, t.top]], t.x0, t.x1);
    solid(mirror(low(t.half).map(([a, b]): [number, number] => [a, b === t.shelf ? t.y0 + 0.441 : b]), 1), t.x0, t.x1);
    block(m, "underframe", t.x0 + 0.2, t.x1 - 0.2, t.shelf - 0.02, t.top - 0.02, 0.001, 0.72);
    for (const [a, b] of [[t.x0, -3.2], [2.55, t.x1]] as const) block(m, l.tank, a + 0.001, b, t.y0 + 0.44, t.top, 0.0015, t.half + 0.001);
    // the fuel gauge, the fillers with their red caps, the seams
    for (const s of [-1, 1]) {
      const x = s > 0 ? 2.95 : 1.2, zz = s * (t.half + 0.006);
      decalZ(m, "plate", zz, s, x - 0.05, x + 0.05, 0.72, 1.18);
      decalZ(m, "white", zz + s * 0.004, s, x - 0.025, x + 0.025, 0.75, 1.15);
      for (const f of s > 0 ? [-3.7, 3.5] : [-2.9, 2.6]) {
        m.prism("steel", ngon(8, 0.07, 0, f, s * 1.36), t.top - 0.01, t.top + 0.09);
        m.prism("plate", ngon(8, 0.055, 0, f, s * 1.36), t.top + 0.09, t.top + 0.13);
      }
    }
  });
  m.scope("air reservoirs", () => {
    for (const [a, b] of [[-2.86, -0.72], [-0.02, 2.12]] as const) {
      const y = 0.99, z = 1.17, r = 0.3, dome = 0.13;
      const q = ngon(14, r, Math.PI / 14, z, y), c = ngon(14, r * 0.62, Math.PI / 14, z, y);
      m.sweep(l.reservoir, "x", c, a, q, a + dome);
      m.sweep(l.reservoir, "x", q, a + dome, q, b - dome, false);
      m.sweep(l.reservoir, "x", q, b - dome, c, b);
      for (const x of [a + 0.4, b - 0.4]) {
        block(m, l.tank, x - 0.05, x + 0.05, t.y0 + 0.43, 0.82, 0.95, 1.4);
        m.tube("steel", "x", z, y, r + 0.012, r - 0.02, x - 0.025, x + 0.025, 14);
      }
    }
    // the drain between them
    block(m, "black", -0.5, -0.24, t.y0 + 0.43, 1.05, 0.75, 1.32);
  });
  m.scope("air dryer", () => {
    for (const s of [-1, 1]) {
      block(m, "black", -4.68, t.x0 - 0.06, 0.78, 1.4, ...side(s, 0.8, 1.36));
      tankX(m, "airDryer", -4.62, t.x0 - 0.1, s * 1.42, 1.18, 0.09, 8);
    }
  });
}

// ---------------------------------------------------------------------------
// The distant model (docs/models/lod.md)

export function buildEs44acLod(l: Es44Livery, budget = 100): MeshBuilder {
  const shell = (x0: number, x1: number, half: number, y1: number, sides: readonly LodBand[], end: readonly LodBand[], roof: string, extra: Partial<LodShell> = {}): LodShell => ({
    y0: D, xc: (x0 + x1) / 2, tip: [[D, (x1 - x0) / 2], [y1, (x1 - x0) / 2]],
    hw: [[D, half], [y1, half]],
    side: sides, end, roof, ...extra,
  });
  const wingMat = bandAt(l.wing, 4.45);
  const hood = shell(HOOD_REAR, CAB_X0, HOOD_HALF, 4.58, lodBands(l.far.body, D, 4.58), lodBands(l.far.rear ?? l.far.body, D, 4.58), l.roof, { ends: [-1] });
  const cabBox = shell(CAB_X0, 8.7, H, CAB_TOP, lodBands(l.far.cab, D, CAB_TOP), [[D, CAB_TOP, bandAt(l.front, 4.4)]], l.cabRoof, {
    endWindows: [-1, 1].map((s) => ({ u: s > 0 ? [0.08, 1.4] as const : [-1.4, -0.08] as const, y: [3.8, 4.27] as const, mat: LOD_GLASS, ends: [1], optional: 50 })),
    sideWindows: sideWindows([{ u: [6.7, 8.2], y: [3.6, 4.24] }]),
    hw: [[D, H], [4.4, H], [CAB_TOP, ROOF_HALF]],
  });
  const front = shell(8.7, NOSE_X + 0.15, H, 3.45, lodBands(l.far.cab, D, 3.45), [[D, 3.45, l.face]], l.noseTop, { ends: [1] });
  const boxes: LocoBox[] = [
    { name: "frame", mat: l.sillStripe ? l.sillStripe[2] : l.frame, x: [-SILL, SILL], y: [SILL_BOTTOM - 0.15, D], w: DECK_HALF },
    { name: "wings", mat: wingMat, x: [WING.prow, WING.front], y: [WING.y0, WING.top], w: WING.half },
    { name: "fuel tank", mat: l.tank, x: [TANK.x0, TANK.x1], y: [TANK.y0, SILL_BOTTOM - 0.15], w: TANK.half, top: false },
    { name: "plough", mat: l.plough, x: [SILL - 0.25, SILL + 0.3], y: [0.12, SILL_BOTTOM - 0.15], w: 1.5, top: false, optional: 30 },
  ];
  return locoLod({
    palette: { ...US_PALETTE, ...l.palette },
    shells: [hood, front, cabBox],
    boxes,
    gear: [-1, 1].map((e) => ({ xc: e * TRUCK_CENTRE, half: 2.7, top: 1.05 })),
  }, budget);
}

// ---------------------------------------------------------------------------
// Liveries: each railroad's scheme from photographs of the class (assets/ge-es44ac/SOURCES.md)

/** A yellow band from y0 to y1 with black pinstripes: its edges toward the orange and two inside. */
function pinstriped(y0: number, y1: number, edgeLow: boolean): Band[] {
  const w = 0.018, p = (y1 - y0) / 3, out: Band[] = [];
  if (edgeLow) out.push([y0 - w, y0, "bnsfBlack"]);
  for (let i = 0; i < 3; i++) {
    out.push([y0 + i * p, y0 + (i + 1) * p - (i < 2 ? w : 0), "bnsfYellow"]);
    if (i < 2) out.push([y0 + (i + 1) * p - w, y0 + (i + 1) * p, "bnsfBlack"]);
  }
  if (!edgeLow) out.push([y1, y1 + w, "bnsfBlack"]);
  return out;
}

/** BNSF 5824, Heritage III: orange between pinstriped yellow bands, the hood's top black, the nose's top black, the yellow band across the nose dipping to its ridge over a black foot. */
function bnsf(number: string): Es44Livery {
  const low = pinstriped(1.72, 2.08, false), mid: Band = [2.098, 3.382, "bnsfOrange"], hi = pinstriped(3.4, 3.76, true);
  const body: Band[] = [[0, 1.72, "bnsfYellow"], ...low, mid, ...hi, [3.76, 9, "bnsfBlack"]];
  const cabSide: Band[] = [[0, 1.86, "bnsfBlack"], ...pinstriped(1.86, 2.16, false), [2.178, 9, "bnsfOrange"]];
  const words = (m: MeshBuilder, s: number) => {
    // the letters over their yellow edge, the tapering stroke under them, both full at the reader's left
    const z = HOOD_HALF + 0.008, xc = -1.75;
    for (const [mat, g, off] of [["bnsfYellow", 0.028, 0], ["bnsfBlack", 0, 0.004]] as const)
      m.facets(mat, bnsfLetters(0.52, 0.88, 0.18, g).map(([a, v]): Vec3 => [xc + s * a, 2.75 + v, s * (z + off)]), [0, 0, s]);
    const u = (a: number) => xc + s * a;
    sidePoly(m, "bnsfYellow", s, z, [[u(-2.5), 2.27], [u(2.35), 2.52], [u(-2.3), 2.55]]);
    sidePoly(m, "bnsfBlack", s, z + 0.004, [[u(-2.42), 2.3], [u(2.1), 2.51], [u(-2.27), 2.525]]);
  };
  return {
    title: "BNSF", number, palette: { ...pick("bnsfOrange", "bnsfBlack", "bnsfYellow", "truckGrime", "tankGrey", "airTank"), airDryer: P.airTank },
    body, radiator: [[0, 1.72, "bnsfYellow"], ...low, [2.098, 9, "bnsfOrange"]], cab: cabSide, front: [[0, 9, "bnsfOrange"]], rear: body, wing: [[0, 9, "bnsfBlack"]],
    far: { body: [[0, 2.08, "bnsfYellow"], [2.08, 3.4, "bnsfOrange"], [3.4, 3.76, "bnsfYellow"], [3.76, 9, "bnsfBlack"]], cab: [[0, 9, "bnsfOrange"]], rear: [[0, 9, "bnsfOrange"]] },
    face: "bnsfOrange", noseTop: "bnsfBlack", roof: "bnsfBlack", cabRoof: "bnsfOrange", frame: "bnsfBlack", patches: true, platform: "bnsfYellow", pilot: "bnsfBlack", plough: "bnsfBlack",
    trucks: "truckGrime", tank: "tankGrey", reservoir: "airTank", rails: "bnsfBlack", cornerRails: "silver", posts: "bnsfYellow", treads: "silver",
    frameMat: "silver", numberMat: "bnsfBlack", board: "boardBlack", boardText: "white", threeWindows: true, doorWindow: true, rearLampLow: true,
    lettering: (m) => { for (const s of [-1, 1]) words(m, s); },
    marks: (m) => {
      // the nose: the letters across both planes, the stroke under them, the dipping band and the black foot
      noseFacets(m, "bnsfBlack", bnsfLetters(0.33, 0.55, 0.1).map(([a, v]): [number, number] => [0.04 - a, 2.58 + v]));
      nosePoly(m, "bnsfBlack", [[1.38, 2.36], [-1.05, 2.45], [1.26, 2.49]]);
      const v = (y: number, z: number) => y - 0.22 * (1 - Math.abs(z) / H);
      for (const s of [-1, 1]) {
        const strip = (mat: string, a: number, b: number, off: number) => nosePoly(m, mat, [[s * H, v(a, H)], [0, v(a, 0)], [0, v(b, 0)], [s * H, v(b, H)]], off);
        nosePoly(m, "bnsfBlack", [[s * H, D], [0, D], [0, v(2.0, 0)], [s * H, 2.0]]);
        strip("bnsfYellow", 2.0, 2.15, 0.004);
        strip("bnsfBlack", 2.15, 2.18, 0.004);
      }
      endWords(m, "bnsfBlack", number, -1, -HOOD_REAR + 0.005, -0.76, 3.02, 0.24, 0.13, 0.03);
    },
  };
}

/** Union Pacific's shield, u to the reader's right from its centre, v from its foot, `h` tall. */
function shield(draw: (mat: string, pts: Array<[number, number]>, layer: number) => void, h: number): void {
  const k = (pts: ReadonlyArray<readonly [number, number]>): Array<[number, number]> => pts.map(([u, v]) => [u * h, v * h]);
  const outline = (g: number) => k([[0, g], [0.2, 0.06 + g], [0.36 - g, 0.2 + g * 0.6], [0.41 - g, 0.42], [0.34 - g, 0.72], [0.43 - g, 0.84 - g * 0.4], [0.26, 0.97 - g], [0.12, 0.92 - g], [0, 1 - g], [-0.12, 0.92 - g], [-0.26, 0.97 - g], [-0.43 + g, 0.84 - g * 0.4], [-0.34 + g, 0.72], [-0.41 + g, 0.42], [-0.36 + g, 0.2 + g * 0.6], [-0.2, 0.06 + g]]);
  draw("upWhite", outline(0), 0);
  draw("upNavy", outline(0.025), 1);
  draw("upWhite", k([[0.02, 0.05], [0.2, 0.1], [0.32, 0.23], [0.365, 0.42], [0.335, 0.56], [-0.335, 0.56], [-0.365, 0.42], [-0.32, 0.23], [-0.2, 0.1]]), 2);
  for (const u of [-0.27, -0.135, 0, 0.135, 0.27]) draw("upRed", k([[u - 0.034, 0.06 + Math.abs(u) * 0.55], [u + 0.034, 0.06 + Math.abs(u) * 0.55], [u + 0.034, 0.56], [u - 0.034, 0.56]]), 3);
}

/** Union Pacific 5304: armour yellow, the grey top over a red stripe at the windscreens' foot on the cab and blowers and higher along the hood; the winged shield, the waving flag. */
function unionPacific(number: string): Es44Livery {
  const cabSide: Band[] = [[0, 3.74, "upYellow"], [3.74, 3.82, "upRed"], [3.82, 9, "upGrey"]];
  const body: Band[] = [[0, 4.14, "upYellow"], [4.14, 4.22, "upRed"], [4.22, 9, "upGrey"]];
  return {
    title: "Union Pacific", number, palette: { ...pick("upYellow", "upGrey", "upRed", "upBlue", "upWhite", "upNavy", "truckGrey", "tankTaupe", "airTaupe", "ploughGrey"), airDryer: P.airTaupe },
    body, high: cabSide, cab: cabSide, front: [[0, 3.8, "upYellow"], [3.8, 3.88, "upRed"], [3.88, 9, "upGrey"]], rear: [[0, 9, "upYellow"]],
    wing: [[0, 4.18, "upYellow"], [4.18, 4.26, "upRed"], [4.26, 9, "upGrey"]],
    far: { body: [[0, 4.18, "upYellow"], [4.18, 9, "upGrey"]], cab: [[0, 3.74, "upYellow"], [3.74, 9, "upGrey"]], rear: [[0, 9, "upYellow"]] },
    face: "upYellow", noseTop: "upYellow", roof: "upGrey", cabRoof: "upGrey", frame: "upGrey", sillStripe: [0.005, 0.11, "upYellow"], platform: "upYellow", pilot: "ploughGrey", plough: "ploughGrey",
    trucks: "truckGrey", tank: "tankTaupe", reservoir: "airTaupe", rails: "ploughGrey", cornerRails: "silver", posts: "ploughGrey", treads: "silver",
    frameMat: "silver", numberMat: "upRed", numberEdge: "upNavy", boardHousing: "black", board: "boardBlack", boardText: "white",
    lettering: (m) => {
      sideWords(m, "ploughGrey", "BUILDING AMERICA", 1, HOOD_HALF + 0.008, 4.0, 2.98, 0.18, 0.115, 0.035);
      sideWords(m, "ploughGrey", "BUILDING AMERICA", -1, H + 0.062, 3.6, 2.62, 0.18, 0.115, 0.035);
    },
    marks: (m) => {
      for (const s of [-1, 1]) {
        const xc = s > 0 ? 5.6 : 5.78, z = s > 0 ? HOOD_HALF + 0.006 : H + 0.006;
        shield((mat, pts, layer) => sidePoly(m, mat, s, z + layer * 0.004, pts.map(([u, v]): [number, number] => [xc + s * u, 2.55 + v])), 0.72);
        flag(m, s);
        // the wings: blue feathers in three tiers on a white edge
        const w = (g: number): Array<[number, number]> => [[0.2, 2.24 + g], [0.5, 2.24 + g], [0.74 - g, 2.34 + g], [0.82 - g, 2.46 + g], [1.14 - g, 2.47 + g], [1.28 - g, 2.63 + g], [1.36 - g, 2.66 + g], [1.52 - g * 1.6, 2.86 - g], [0.42, 2.84 - g], [0.2, 2.78 - g]];
        nosePoly(m, "upWhite", w(0).map(([a, b]) => [s * a, b]));
        nosePoly(m, "upBlue", w(0.028).map(([a, b]) => [s * a, b]), 0.008);
        for (const [y, a, b] of [[2.755, 0.5, 1.4], [2.665, 0.55, 1.25], [2.575, 0.55, 1.14], [2.49, 0.5, 1.02], [2.4, 0.42, 0.72], [2.32, 0.38, 0.62]] as const) nosePoly(m, "upWhite", [[s * a, y], [s * b, y], [s * (b + 0.03), y + 0.03], [s * a, y + 0.03]], 0.012);
      }
      shield((mat, pts, layer) => nosePoly(m, mat, pts.map(([u, v]): [number, number] => [-u, 2.19 + v]), 0.016 + layer * 0.004), 0.76);
      for (const [text, y] of [["UNION", 2.77], ["PACIFIC", 2.65]] as const) noseWords(m, "upWhite", text, 0, y, 0.085, text.length > 5 ? 0.052 : 0.062, 0.018, 0, 0.018, 0.03);
    },
  };
}

/** The flag waving on its pole along the engine hood, the canton toward the cab on both sides (UP 5320, 5395). */
function flag(m: MeshBuilder, s: number): void {
  const x0 = -3.45, x1 = 0.02, rows = 13, cols = 8, z = HOOD_HALF;
  const y = (u: number, v: number): number => 2.3 + 0.12 * Math.sin(u * 8.2 + 0.6) - 0.12 * u + v * (0.93 + 0.22 * u);
  const cell = (mat: string, a: number, b: number, c: number, d: number, off: number) => {
    // the hoist leans with the pole
    const p = (u: number, v: number): Vec3 => [x0 + (x1 - x0) * u - 0.34 * u * v, y(u, v), s * (z + off)];
    m.facets(mat, [p(a, c), p(b, c), p(b, d), p(a, c), p(b, d), p(a, d)], [0, 0, s]);
  };
  for (let i = 0; i < cols; i++) {
    cell("upWhite", i / cols, (i + 1) / cols, 0, 1, 0.006);
    for (let r = 0; r < rows; r += 2) cell("upRed", i / cols, (i + 1) / cols, r / rows, (r + 1) / rows, 0.01);
  }
  for (let i = 5; i < cols; i++) {
    cell("upNavy", i / cols, (i + 1) / cols, 6 / rows, 1, 0.014);
    for (const [du, dv] of [[0.02, 0.55], [0.07, 0.68], [0.02, 0.8], [0.07, 0.92]] as const) cell("upWhite", i / cols + du, i / cols + du + 0.018, dv, dv + 0.035, 0.018);
  }
  sidePoly(m, "tankTaupe", s, z + 0.018, [[0.36, 1.98], [0.41, 1.98], [-0.33, 3.68], [-0.38, 3.68]]);
}

/** CSX 795, YN3b: weathered grey-blue all round, only the nose's face and the rear face yellow; the heavy slab letters; the number boards on the nose; the steerable trucks. */
function csx(number: string): Es44Livery {
  const blue: Band[] = [[0, 9, "csxBlue"]];
  return {
    title: "CSX", number, palette: { ...pick("csxBlue", "csxYellow", "truckBlack", "tankDark", "airDark", "ploughGrey"), airDryer: P.airDark },
    body: blue, cab: blue, front: blue, rear: [[0, 2.18, "csxBlue"], [2.18, 9, "csxYellow"]], wing: blue, far: { body: blue, cab: blue, rear: [[0, 9, "csxYellow"]] },
    face: "csxYellow", noseTop: "csxBlue", roof: "csxBlue", cabRoof: "csxBlue", frame: "tankDark", sillStripe: [0.01, 0.2, "csxYellow"], platform: "csxYellow", pilot: "tankDark", plough: "ploughGrey",
    trucks: "truckBlack", steerable: true, tank: "tankDark", reservoir: "airDark", rails: "csxBlue", cornerRails: "csxYellow", posts: "csxYellow", treads: "csxYellow",
    frameMat: "silver", numberMat: "csxYellow", boards: "nose", board: "white", boardText: "black", thirdBlower: true, doorWindow: true, groupedLouvres: true,
    lettering: (m) => {
      const h = 1.46, { letters, darts } = csxLetters(h);
      for (const s of [-1, 1]) {
        const lay = (mat: string, pts: ReadonlyArray<readonly [number, number]>, off: number) => m.facets(mat, pts.map(([u, v]): Vec3 => [-1.8 + s * (u - (CSX_WIDTH * h) / 2), 2.42 + v, s * (HOOD_HALF + off)]), [0, 0, s]);
        lay("csxYellow", letters, 0.008);
        lay("csxBlue", darts, 0.012);
      }
    },
    marks: (m) => {
      const bolt = flat([[0, 0.62], [0.36, 0], [0.34, 0.36], [0.68, 0], [0.65, 0.36], [1, 0.33], [0.94, 0.9], [0.6, 1], [0.58, 0.62], [0.3, 0.92], [0.28, 0.5]]);
      for (const s of [-1, 1]) m.facets("csxYellow", bolt.map(([u, v]): Vec3 => [7.6 + s * (u - 0.55) * 0.95, 2.61 + v * 0.25, s * (H + 0.006)]), [0, 0, s]);
      const n = csxLetters(0.42);
      noseFacets(m, "csxBlue", n.letters.map(([u, v]): [number, number] => [0.57 - u, 2.47 + v]));
      noseFacets(m, "csxYellow", n.darts.map(([u, v]): [number, number] => [0.57 - u, 2.47 + v]), 0.008);
      const r = csxLetters(0.5);
      m.facets("csxBlue", r.letters.map(([u, v]): Vec3 => [HOOD_REAR - 0.008, 2.5 + v, u - 0.68]), [-1, 0, 0]);
      endWords(m, "csxBlue", number, -1, -HOOD_REAR + 0.008, -0.62, 3.42, 0.2, 0.12, 0.04);
    },
  };
}

export const ES44AC_LIVERIES: Record<string, Es44Livery> = {
  bnsf: bnsf("5824"),
  unionPacific: unionPacific("5304"),
  csx: csx("795"),
};
