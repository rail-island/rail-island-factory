// The EMD SD40-2 (1972), drawn from photographs (assets/emd-sd40-2/): the standard cab under a roof bevelled to both
// sides, its front wall flat with a round-cornered window at either corner, a door on the left only; the brow over the
// windscreens, two planes meeting under the twin headlight with the number boards flush in them; the low nose with the
// same shallow ridge. Behind it the inertial filter's grilles, the dynamic brake's flared housing, the slanted radiator
// intakes and five fans standing clear of the roof. The sides differ: on the left the blower's duct bulges out over a
// raised walkway, on the right a level walkway leads up steps to the cab's rear door.
// Measures and lettering are in usSd40Parts.ts; usDiesels.ts registers it. Metres, +X toward the nose, +Z right,
// wheel contact at y = 0. See docs/models/us-diesels.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, exhaust, extrude, paint, plate, side, tankX } from "./dieselParts.ts";
import { US_PALETTE, decalZ, paintedSweep, type Band } from "./usHoodKit.ts";
import { bandAt, mz, outward, paintedPolygon, polygon } from "./geEs44Parts.ts";
import { LOD_GLASS, lodBands, type LodBand, type LodShell } from "./lodKit.ts";
import { locoLod, sideWindows, type LocoBox } from "./lodLocos.ts";
import {
  BROW, CAB, D, DECK_HALF, HOOD_HALF, HOOD_REAR, LENGTH, NOSE, REAR_RIDGE, TRUCK_CENTRE,
  bnHerald, browAt, crWheel, htcTruck, noseAt, prowPoly, prowText, rearAt, rounded, upShield, wallPoly, wallText,
} from "./usSd40Parts.ts";

export { LENGTH as SD40_2_LENGTH, TRUCK_CENTRE as SD40_2_TRUCK_CENTRE } from "./usSd40Parts.ts";

// ---------------------------------------------------------------------------
// Measures along the body (the scale and the photographs behind them in usSd40Parts.ts)

/** The stair wells' inner edge at the front and the rear end, the pilot plates, the front platform's ridge. */
const WELL = { front: 9.4, rear: 9.55 };
const PILOT = 10.0;
const PLATFORM = 10.32;
const ROOF = 4.5;
/** The hood's section above the sides: its roof's rounded edge. */
const EDGE: ReadonlyArray<readonly [number, number]> = [[HOOD_HALF, ROOF - 0.18], [HOOD_HALF - 0.05, ROOF - 0.06], [HOOD_HALF - 0.17, ROOF]];
/** The filter compartment behind the cab, square-edged, and its grille. */
const FILTER = { x0: 2.17, g0: 2.2, g1: 4.24, y0: 3.8, y1: 4.46 };
/** The dynamic brake's housing: where its full section stands, the tapered ends, the grille in its slanting face. */
const BRAKE = { x0: -2.5, rear: -2.93, x1: 2.17, front: 0.95, g0: -2.42, g1: 0.36 };
const FLARE: ReadonlyArray<readonly [number, number]> = [[HOOD_HALF, 3.96], [1.28, 4.27], [1.28, 4.38], [1.19, 4.47], [1.02, ROOF + 0.003]];
const FLAT_END: ReadonlyArray<readonly [number, number]> = [[HOOD_HALF, 4.24], [HOOD_HALF, 4.27], [HOOD_HALF, ROOF - 0.18], [HOOD_HALF - 0.05, ROOF - 0.06], [HOOD_HALF - 0.17, ROOF]];
const RADIATOR = { x0: -7.9, x1: -3.3, mid: -5.6, y0: 3.7, y1: 4.35, top: 1.115, lip: 1.185 };
const RADIATOR_FANS = [-7.18, -5.66, -4.15];
const BRAKE_FANS = [-1.81, -0.39];
const EXHAUST_X = -2.95;
/** The left side's raised walkway and the blower's duct standing on it. */
const RAISED = { x0: -5.3, y: 1.93 };
const DUCT = { x0: 2.18, x1: 3.46, half: 1.48, y: 3.7 };
/** The boxes beside the nose, level with the doors under the cab. */
const LOCKER = { x1: 8.14, y: 2.31 };
const TANK = { x0: -3.05, x1: 3.1, y0: 0.22, top: 1.1, half: 1.42 };
const RAIL_Z = 1.52;

/** Where the upper colour begins: the hairlines change shade with it. */
const SEAM_TOP = 3.53;

const sides = [-1, 1] as const;

// ---------------------------------------------------------------------------
// Paint

/** One railroad's paint on the SD40-2. Bands are absolute heights above the rail. */
export interface Sd40Paint {
  title: string;
  number: string;
  palette: Record<string, MaterialSpec>;
  hood: readonly Band[];
  /** The rear end's face, when its bands differ from the hood's. */
  rear?: readonly Band[];
  cabSide: readonly Band[];
  cabFront: readonly Band[];
  nose: string;
  /** The brow with its number boards and headlight. */
  brow: string;
  roof: string;
  cabRoof: string;
  /** The side sills and the raised walkway's side, a stripe along the sill's top. */
  frame: string;
  sillStripe?: string;
  pilot: string;
  plough: string;
  trucks: string;
  tank: string;
  /** The side rails and their posts, the corner rails over the stairs. */
  rails: string;
  cornerRails: string;
  grille: string;
  /** Sunshades over the side windows. */
  awning?: string;
  /** Ditch lights under the front platform (the later units). */
  ditchLights?: boolean;
  /** The hand brake's wheel on the nose's left side; the horn on a mast amidships instead of on the cab. */
  brakeWheel?: boolean;
  mastHorn?: boolean;
  /** Class lights on the nose; without them a small red marker stands on the pilot. */
  noseLamps?: boolean;
  /** Two number boards and a flat pair of headlights on the rear face; one board and a barrel otherwise. */
  rearBoards?: boolean;
  /** The railroad's lettering and emblems. */
  decorate: (m: MeshBuilder) => void;
}

const P = {
  upYellow: paint("#eba823"), upGrey: paint("#74777a"), upRed: paint("#c2262f"), upBlue: paint("#24479a"), upWhite: paint("#eceae4"), upRoof: paint("#8d8d8b", 0.7),
  bnGreen: paint("#1f7146"), bnBlack: paint("#25282a"), bnWhite: paint("#eceae2"), bnShade: paint("#a9b0ae"),
  crBlue: paint("#1658a8"), crWhite: paint("#efefea"),
  truckGrime: paint("#68615a", 0.9), truckBlack: paint("#303235", 0.85), tankGrime: paint("#77726b", 0.75), tankBlack: paint("#2b2d30", 0.8),
  ploughGrey: paint("#555350", 0.85), ploughRust: paint("#5d5049", 0.9), silver: paint("#d6d7d5", 0.4),
  screen: paint("#17191a", 0.9), barDark: paint("#4b4f52", 0.7), barGrey: paint("#6d7069", 0.7), rim: paint("#6a625a", 0.7), boardBlack: paint("#17181a", 0.4), draft: paint("#5a4438", 0.9),
};
const pick = (...names: Array<keyof typeof P>): Record<string, MaterialSpec> => Object.fromEntries(names.map((n) => [n, P[n]]));

// ---------------------------------------------------------------------------
// The design

export function buildSd40_2(p: Sd40Paint): MeshBuilder {
  const m = new MeshBuilder({ ...US_PALETTE, ...pick("silver", "screen", "boardBlack", "draft", "rim"), ...p.palette });
  m.scope("frame", () => frame(m, p));
  m.scope("long hood", () => {
    longHood(m, p);
    m.scope("lettering", () => p.decorate(m));
  });
  m.scope("front", () => nose(m, p));
  m.scope("cab", () => cab(m, p));
  m.scope("walkways", () => walkways(m, p));
  m.scope("trucks", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front truck" : "rear truck", () => m.bogie(() => htcTruck(m, p.trucks, e)));
  });
  m.scope("underframe", () => underframe(m, p));
  return m;
}

/** a..b measured outward at end e, low x first. */
const out = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** A bent rail through the points. */
function rail(m: MeshBuilder, mat: string, pts: readonly Vec3[], r = 0.02, n = 5): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n);
}

/** A round lens at x, facing e. */
function disc(m: MeshBuilder, mat: string, x: number, z: number, y: number, r: number, e: number): void {
  polygon(m, mat, ngon(12, r, 0, z, y).map(([zz, yy]): Vec3 => [x, yy, zz]), [e, 0, 0]);
}

/** A quad painted by height, facing roughly `dir`. */
function skin(m: MeshBuilder, bands: readonly Band[], a: Vec3, b: Vec3, c: Vec3, d: Vec3, dir: Vec3): void {
  for (const t of [[a, b, c], [a, c, d]]) paintedPolygon(m, bands, t, outward(t, dir));
}

// ---------------------------------------------------------------------------
// The frame: walkways, sills, stairs, pilots

/** The side sill's lower edge: deep by the trucks, shallower over the tank. */
const SILL_FOOT: ReadonlyArray<readonly [number, number]> = [[-WELL.rear + 0.006, 1.41], [-4.3, 1.41], [-3.9, 1.5], [4.05, 1.5], [4.5, 1.45], [WELL.front - 0.006, 1.45]];

function frame(m: MeshBuilder, p: Sd40Paint): void {
  m.scope("deck", () => {
    const top = SILL_FOOT.map(([x]): [number, number] => [x, D]);
    const foot = SILL_FOOT.map(([x, y]): [number, number] => [x, y]);
    for (const s of sides) plate(m, p.frame, top, foot, ...side(s, DECK_HALF - 0.05, DECK_HALF));
    block(m, "walk", -WELL.rear, WELL.front, D - 0.05, D - 0.002, -DECK_HALF + 0.05, DECK_HALF - 0.05);
    // the main sills and the piping behind the side sills
    for (const s of sides) block(m, "underframe", -PILOT + 0.06, PILOT - 0.06, 1.12, D - 0.05, ...side(s, 0.3, 0.7));
    for (const s of sides) m.rod("underframe", [-WELL.rear, 1.36, s * 1.36], [WELL.front, 1.36, s * 1.36], 0.035, 5);
  });
  m.scope("raised walkway", () => {
    block(m, p.frame, RAISED.x0, CAB.x0 + 0.01, D - 0.01, RAISED.y, -DECK_HALF + 0.004, -HOOD_HALF + 0.02);
    block(m, "walk", RAISED.x0 + 0.01, CAB.x0 + 0.02, RAISED.y - 0.01, RAISED.y + 0.012, -DECK_HALF + 0.03, -HOOD_HALF + 0.03);
  });
  if (p.sillStripe)
    m.scope("sill stripe", () => {
      for (const s of sides) decalZ(m, p.sillStripe!, s * (DECK_HALF + 0.004), s, -WELL.rear, WELL.front, D - 0.1, D);
    });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => frameEnd(m, p, e));
}

function frameEnd(m: MeshBuilder, p: Sd40Paint, e: number): void {
  const X = (a: number, b: number) => out(e, a, b);
  const well = e > 0 ? WELL.front : WELL.rear;
  const edge = (z: number): number => e * (PLATFORM - (0.24 * Math.abs(z)) / 1.1);
  m.scope("platform", () => {
    // between the stairs, its edge a shallow prow over the coupler
    const plan: Array<[number, number]> = [[e * well, -0.96], [e * well, 0.96], [e * PILOT, 0.96], [edge(0.96), 0.96], [e * PLATFORM, 0], [edge(-0.96), -0.96], [e * PILOT, -0.96]];
    polygon(m, "walk", plan.map(([x, z]): Vec3 => [x, D, z]), [0, 1, 0]);
    polygon(m, "underframe", plan.map(([x, z]): Vec3 => [x, D - 0.17, z]), [0, -1, 0]);
    polygon(m, "underframe", ([[-0.96, D - 0.17], [0.96, D - 0.17], [0.96, D - 0.01], [-0.96, D - 0.01]] as const).map(([z, y]): Vec3 => [e * (well + 0.003), y, z]), [-e, 0, 0]);
    for (const s of sides) {
      skin(m, [[0, 9, p.pilot]], [edge(0), D - 0.17, 0], [edge(0.96), D - 0.17, s * 0.96], [edge(0.96), D, s * 0.96], [edge(0), D, 0], [e, 0, 0]);
      skin(m, [[0, D - 0.1, p.pilot], [D - 0.1, 9, p.sillStripe ?? p.pilot]], [edge(0.96), D - 0.17, s * 0.96], [e * well, D - 0.17, s * 0.96], [e * well, D, s * 0.96], [edge(0.96), D, s * 0.96], [0, 0, s]);
    }
  });
  m.scope("pilot", () => {
    m.slab(p.pilot, ([[-1.0, 0.5], [-0.75, 0.34], [0.75, 0.34], [1.0, 0.5], [1.0, D - 0.17], [-1.0, D - 0.17]] as const).map(([z, y]): Vec3 => [e * PILOT, y, z]), [-e * 0.05, 0, 0]);
    // the coupler's pocket, the footboard's brackets, the jumper receptacles
    m.slab("black", rounded(-0.3, 0.3, 0.62, 1.16, 0.06, 1).map(([z, y]): Vec3 => [e * (PILOT + 0.006), y, z]), [-e * 0.02, 0, 0]);
    for (const z of [-0.72, 0.72]) extrude(m, "steel", "x", ngon(10, 0.09, 0, z, 1.34), X(PILOT - 0.01, PILOT + 0.07));
    if (e > 0 && !p.noseLamps) for (const z of [-0.9, 0.9]) {
      extrude(m, "black", "x", ngon(8, 0.055, 0, z, 1.34), [PILOT - 0.01, PILOT + 0.04]);
      extrude(m, "lampRed", "x", ngon(8, 0.04, 0, z, 1.34), [PILOT + 0.01, PILOT + 0.055]);
    }
    if (e < 0) block(m, p.pilot, ...X(PILOT, PILOT + 0.22), 0.4, 0.45, -0.95, -0.45);
    if (e < 0) block(m, p.pilot, ...X(PILOT, PILOT + 0.22), 0.4, 0.45, 0.45, 0.95);
  });
  if (e > 0) m.scope("snow plough", () => plough(m, p.plough));
  m.scope("coupler", () => {
    block(m, "draft", ...X(PILOT - 0.2, 10.2), 0.79, 0.97, -0.1, 0.1);
    // the head, its guard arm on one side, the knuckle on the other
    const head = (y0: number, y1: number, pts: ReadonlyArray<readonly [number, number]>) => m.slab("draft", pts.map(([x, z]): Vec3 => [e * x, y1, e * z]), [0, y0 - y1, 0]);
    head(0.72, 1.06, [[10.16, -0.14], [10.36, -0.25], [10.36, 0.245], [10.28, 0.24], [10.16, 0.12]]);
    head(0.74, 1.04, [[10.34, 0.09], [10.46, 0.14], [10.46, 0.25], [10.34, 0.245]]);
    head(0.73, 1.05, [[10.34, -0.24], [LENGTH / 2, -0.2], [LENGTH / 2, -0.09], [10.34, -0.05]]);
    rail(m, "steel", [[e * (PILOT + 0.05), 1.22, -1.2], [e * (PILOT + 0.05), 1.22, 0.1], [e * 10.24, 1.08, 0.12]], 0.014, 4);
  });
  m.scope("hoses", () => {
    for (const s of sides)
      for (const k of [0, 1, 2]) {
        const z = s * (0.52 + k * 0.1), x = e > 0 ? 10.32 : 10.14;
        rail(m, "rubber", [[e * PILOT, 1.14, z], [e * (x - 0.05), 1.02, z], [e * x, 0.5, z + s * 0.03]], 0.022, 5);
      }
    // the multiple unit cable looped between its receptacles
    rail(m, "rubber", [[e * (PILOT + 0.07), 1.34, -0.72], [e * 10.18, 1.2, -0.5], [e * 10.2, 1.13, -0.2], [e * 10.2, 1.2, 0.25], [e * (PILOT + 0.07), 1.34, 0.72]], 0.026, 5);
  });
  m.scope("stairs", () => {
    for (const s of sides) {
      // the sheet behind the stair at the walkway's edge, the well's back and the treads between it and the pilot
      extrude(m, p.pilot, "z", [[e * (well - 0.13), 0.42], [e * well, 0.42], [e * well, D - 0.004], [e * (well - 0.26), D - 0.004]], side(s, DECK_HALF - 0.07, DECK_HALF + 0.003));
      block(m, p.pilot, ...X(well - 0.04, well + 0.002), 0.42, D - 0.05, ...side(s, 0.9, DECK_HALF - 0.07));
      block(m, p.pilot, ...X(well, PILOT - 0.05), 0.4, D - 0.17, ...side(s, 0.93, 0.955));
      block(m, p.pilot, ...X(PILOT - 0.05, PILOT), 0.4, 1.3, ...side(s, 1.0, 1.42));
      for (const y of [0.42, 0.81, 1.22]) {
        block(m, "underframe", ...X(well, PILOT - 0.05), y - 0.03, y, ...side(s, 0.955, DECK_HALF - 0.05));
        block(m, p.cornerRails, ...X(well, PILOT - 0.05), y - 0.025, y + 0.003, ...side(s, DECK_HALF - 0.05, DECK_HALF - 0.025));
      }
    }
  });
  m.scope("corner rails", () => {
    for (const s of sides) {
      // the one behind the stair, on from the walkway's rail and down to the sheet; the one over its outer edge from the end post
      const y = 2.6, w = well;
      rail(m, p.cornerRails, ([[w - 0.45, y, RAIL_Z], [w - 0.04, y - 0.01, RAIL_Z], [w + 0.07, y - 0.18, RAIL_Z], [w + 0.05, 2.15, RAIL_Z + 0.02], [w - 0.12, 1.72, 1.59], [w - 0.1, 1.05, 1.59], [w - 0.1, 1.0, DECK_HALF]] as const).map(([x, yy, z]): Vec3 => [e * x, yy, s * z]));
      rail(m, p.cornerRails, ([[10.36, 2.63, 0.36], [10.06, 2.6, 1.02], [10.05, 2.52, 1.14], [10.05, 1.76, 1.5], [10.05, 0.98, 1.52], [10.02, 0.92, 1.4]] as const).map(([x, yy, z]): Vec3 => [e * x, yy, s * z]));
      for (const [x, z] of [[10.01, 1.02], [10.18, 0.36]] as const) block(m, p.rails, ...X(x - 0.025, x + 0.025), D, 2.62, ...side(s, z - 0.03, z + 0.03));
      if (p.cornerRails !== p.rails) block(m, p.rails, ...X(10.18, 10.36), 2.6, 2.64, ...side(s, 0.34, 0.38));
      // the uncoupling lever's handle
      rail(m, p.cornerRails, [[e * (PILOT + 0.05), 1.2, s * 1.2], [e * 10.2, 1.52, s * 1.24], [e * 10.2, 1.5, s * 1.1], [e * (PILOT + 0.05), 1.16, s * 1.06]], 0.014, 4);
    }
    // the chain across the way through
    rail(m, "steel", [[e * 10.19, 2.56, -0.34], [e * 10.19, 2.44, 0], [e * 10.19, 2.56, 0.34]], 0.012, 4);
  });
  if (e > 0 && p.ditchLights)
    m.scope("ditch lights", () => {
      for (const s of sides) {
        const z = s * 0.78, y = 1.55;
        m.tube("silver", "x", z, y, 0.09, 0.072, 10.1, 10.3, 12);
        disc(m, "ditch", 10.28, z, y, 0.072, 1);
      }
    });
}

/** The snow plough (UP 3741, ISRR 3382): a mouldboard hollow from foot to rim, its toe forward, cut out round the coupler and at the lower corners. */
function plough(m: MeshBuilder, mat: string): void {
  const z = [0, 0.6, 0.601, 1.0, 1.26, 1.44];
  const foot = [0.1, 0.1, 0.1, 0.1, 0.17, 0.42], rim = [0.47, 0.47, 0.86, 0.98, 1.04, 1.08];
  const rows = 4;
  const xAt = (y: number): number => { const v = (y - 0.1) / 0.98; return 10.4 - 0.36 * v + 0.12 * v * v; };
  const at = (i: number, k: number, back: number, s: number): Vec3 => {
    const y = foot[i]! + ((rim[i]! - foot[i]!) * k) / rows;
    return [xAt(y) - back, y, s * z[i]!];
  };
  for (const s of sides) {
    for (let i = 0; i + 1 < z.length; i++) {
      if (i === 1) continue;
      for (const [back, dir] of [[0, 1], [0.04, -1]] as const)
        for (let k = 0; k < rows; k++) {
          const a = at(i, k, back, s), b = at(i + 1, k, back, s), c = at(i + 1, k + 1, back, s), d = at(i, k + 1, back, s);
          m.facets(mat, [a, b, c, a, c, d], [dir, 0, 0]);
        }
      for (const [k, up] of [[0, -1], [rows, 1]] as const) {
        const a = at(i, k, 0, s), b = at(i + 1, k, 0, s), c = at(i + 1, k, 0.04, s), d = at(i, k, 0.04, s);
        m.facets(mat, [a, b, c, a, c, d], [0, up, 0]);
      }
    }
    for (const [i, dir] of [[2, -1], [5, 1]] as const)
      for (let k = 0; k < rows; k++) m.facets(mat, [at(i, k, 0, s), at(i, k + 1, 0, s), at(i, k + 1, 0.04, s), at(i, k, 0, s), at(i, k + 1, 0.04, s), at(i, k, 0.04, s)], [0, 0, s * dir]);
    // its brackets back to the pilot, the footboard's grip on the rim
    for (const w of [0.66, 1.05]) block(m, mat, PILOT - 0.02, 10.16, 0.45, 0.9, s * w - 0.025, s * w + 0.025);
    rail(m, "silver", [[10.18, 0.9, s * 0.72], [10.22, 1.06, s * 0.72], [10.22, 1.09, s * 1.08], [10.18, 1.0, s * 1.1]], 0.014, 4);
  }
}

// ---------------------------------------------------------------------------
// The long hood

/** Upright bars over a dark field in a plane: `at(x, t, off)` a point t = 0..1 up it. */
function grille(m: MeshBuilder, mat: string, at: (x: number, t: number, off: number) => Vec3, n: Vec3, x0: number, x1: number, pitch: number): void {
  const quad = (ma: string, a: number, b: number, t0: number, t1: number, off: number) => m.facets(ma, [at(a, t0, off), at(b, t0, off), at(b, t1, off), at(a, t0, off), at(b, t1, off), at(a, t1, off)], n);
  quad("screen", x0, x1, 0, 1, 0.004);
  const count = Math.round((x1 - x0) / pitch);
  for (let i = 0; i < count; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / count;
    quad(mat, x - pitch * 0.2, x + pitch * 0.2, 0.02, 0.98, 0.012);
  }
}

function longHood(m: MeshBuilder, p: Sd40Paint): void {
  const roofBand = (bands: readonly Band[]): Band[] => [...bands.filter((b) => b[0] < ROOF - 0.01).map((b): Band => [b[0], Math.min(b[1], ROOF - 0.01), b[2]]), [ROOF - 0.01, 9, p.roof]];
  const hood = roofBand(p.hood), rear = roofBand(p.rear ?? p.hood);
  const upper = bandAt(p.hood, 4.2);
  m.scope("hood", () => {
    const sec: Array<[number, number]> = [[HOOD_HALF, D], ...EDGE.map(([z, y]): [number, number] => [z, y]), [0, ROOF]];
    for (const s of sides) {
      for (let i = 0; i + 1 < sec.length; i++) {
        const [za, ya] = sec[i]!, [zb, yb] = sec[i + 1]!;
        skin(m, hood, [rearAt(za), ya, s * za], [FILTER.x0, ya, s * za], [FILTER.x0, yb, s * zb], [rearAt(zb), yb, s * zb], [0, i === 0 ? 0 : 1, i === sec.length - 2 ? 0 : s]);
      }
      // the rear end: two planes meeting on the centre line
      paintedPolygon(m, rear, [[REAR_RIDGE, D, 0], ...sec.map(([z, y]): Vec3 => [rearAt(z), y, s * z])], [-1, 0, s * 0.23]);
    }
  });
  m.scope("filter compartment", () => {
    const h = HOOD_HALF, r = 0.05;
    paintedSweep(m, "x", [[-h, D], [h, D], [h, ROOF - r], [h - r, ROOF + 0.02], [-(h - r), ROOF + 0.02], [-h, ROOF - r]], FILTER.x0, CAB.x0 + 0.02, { bands: p.hood, roofFrom: ROOF - r + 0.01, roof: p.roof }, [-1, 1]);
    for (const s of sides) {
      const z = HOOD_HALF + 0.05;
      block(m, upper, FILTER.g0 - 0.02, FILTER.g1 + 0.02, FILTER.y0 - 0.03, FILTER.y1 + 0.02, ...side(s, HOOD_HALF - 0.01, z));
      grille(m, p.grille, (x, t, off) => [x, FILTER.y0 + (FILTER.y1 - FILTER.y0) * t, s * (z + off)], [0, 0, s], FILTER.g0, FILTER.g1, 0.088);
    }
    // the raised cover over it, sloping down to the cab
    m.loft(p.roof, [[2.22, -0.8], [2.22, 0.8], [4.62, 0.8], [4.62, -0.8]], ROOF + 0.02, [[2.26, -0.72], [2.26, 0.72], [4.02, 0.72], [4.02, -0.72]], ROOF + 0.13);
  });
  m.scope("dynamic brake", () => {
    // its housing flares out of the hood's upper side, tapering away at the rear; on the left also at the front
    for (const s of sides) {
      const run = (x0: number, a: ReadonlyArray<readonly [number, number]>, x1: number, b: ReadonlyArray<readonly [number, number]>) => {
        for (let i = 0; i + 1 < FLARE.length; i++)
          skin(m, [[0, 9, upper]], [x0, a[i]![1], s * a[i]![0]], [x1, b[i]![1], s * b[i]![0]], [x1, b[i + 1]![1], s * b[i + 1]![0]], [x0, a[i + 1]![1], s * a[i + 1]![0]], [0, i === 0 ? -0.6 : i > 1 ? 1 : 0, s]);
      };
      run(BRAKE.rear, FLAT_END, BRAKE.x0, FLARE);
      run(BRAKE.x0, FLARE, s > 0 ? BRAKE.x1 : BRAKE.front, FLARE);
      if (s < 0) run(BRAKE.front, FLARE, BRAKE.x1 - 0.06, FLAT_END);
      else polygon(m, upper, [...FLARE, [HOOD_HALF - 0.17, ROOF - 0.04] as const, [HOOD_HALF - 0.01, 4.2] as const].map(([z, y]): Vec3 => [BRAKE.x1, y, z]), [1, 0, 0]);
      const [z0, y0] = FLARE[0]!, [z1, y1] = FLARE[1]!, len = Math.hypot(z1 - z0, y1 - y0);
      const n: Vec3 = [0, -(z1 - z0) / len, (s * (y1 - y0)) / len];
      const at = (x: number, t: number, off: number): Vec3 => [x, y0 + (y1 - y0) * t + n[1] * off, s * (z0 + (z1 - z0) * t) + n[2] * off];
      grille(m, p.grille, (x, t, off) => at(x, 0.06 + 0.9 * t, off), n, BRAKE.g0, BRAKE.g1, 0.1);
      for (const x of [BRAKE.g1 + 0.3, BRAKE.g1 + 0.62]) m.facets("black", [at(x - 0.006, 0.05, 0.004), at(x + 0.006, 0.05, 0.004), at(x + 0.006, 0.95, 0.004), at(x - 0.006, 0.05, 0.004), at(x + 0.006, 0.95, 0.004), at(x - 0.006, 0.95, 0.004)], n);
    }
  });
  m.scope("radiator intakes", () => {
    // a box a side leaning out toward its foot, two panels of shutters in it
    const r = RADIATOR;
    for (const s of sides) {
      const lean = r.lip - r.top, len = Math.hypot(lean, r.y1 - r.y0);
      const n: Vec3 = [0, lean / len, (s * (r.y1 - r.y0)) / len];
      const P0 = (x: number, y: number, z: number): Vec3 => [x, y, s * z];
      const y0 = r.y0 - 0.05, y1 = r.y1 + 0.03, a = r.x0 - 0.05, b = r.x1 + 0.05, zt = r.top - 0.004, zl = r.lip + 0.005, zi = HOOD_HALF - 0.01;
      const face = [P0(a, y0, zl), P0(b, y0, zl), P0(b, y1, zt), P0(a, y1, zt)];
      polygon(m, upper, face, n);
      polygon(m, upper, [P0(a, y0, zl), P0(b, y0, zl), P0(b, y0, zi), P0(a, y0, zi)], [0, -1, 0]);
      polygon(m, upper, [P0(a, y1, zt), P0(b, y1, zt), P0(b, y1, zi), P0(a, y1, zi)], [0, 1, 0]);
      for (const [x, d] of [[a, -1], [b, 1]] as const) polygon(m, upper, [P0(x, y0, zl), P0(x, y1, zt), P0(x, y1, zi), P0(x, y0, zi)], [d, 0, 0]);
      for (const [x0, x1] of [[r.x0, r.mid - 0.04], [r.mid + 0.04, r.x1]] as const)
        grille(m, p.grille, (x, t, off) => [x, r.y0 + (r.y1 - r.y0) * t + n[1] * off, s * (r.lip + (r.top - r.lip) * t) + n[2] * off], n, x0, x1, 0.09);
    }
  });
  m.scope("fans", () => {
    for (const x of RADIATOR_FANS) fan(m, x, ROOF + 0.31, p.roof);
    for (const x of BRAKE_FANS) fan(m, x, ROOF + 0.25, p.roof);
  });
  m.scope("exhaust", () => {
    exhaust(m, EXHAUST_X, 0, ROOF - 0.02, ROOF + 0.15, 0.3, 0.72);
    block(m, "black", EXHAUST_X - 0.22, EXHAUST_X + 0.22, ROOF - 0.01, ROOF + 0.03, -0.45, 0.45);
  });
  m.scope("roof fittings", () => {
    block(m, p.roof, 1.2, 1.72, ROOF - 0.02, ROOF + 0.13, -0.5, 0.5);
    block(m, "black", 1.24, 1.68, ROOF + 0.13, ROOF + 0.15, -0.44, 0.44);
    for (const x of [-7.95, -3.35, 0.45, 1.95]) for (const s of sides) block(m, p.roof, x - 0.04, x + 0.04, ROOF - 0.01, ROOF + 0.06, s * 0.82 - 0.02, s * 0.82 + 0.02);
  });
  m.scope("blower duct", () => {
    // on the left: rounded over into the hood under the filter's grille, standing on the raised walkway
    const h = -HOOD_HALF + 0.02, w = -DUCT.half;
    const sec: Array<[number, number]> = [[h, RAISED.y], [h, DUCT.y], [-1.24, DUCT.y - 0.035], [-1.37, DUCT.y - 0.13], [-1.45, DUCT.y - 0.27], [w, DUCT.y - 0.46], [w, RAISED.y]];
    paintedSweep(m, "x", sec, DUCT.x0, DUCT.x1, { bands: p.hood, roofFrom: 9, roof: p.roof }, [-1, 1]);
    for (const y of [2.51, 3.1]) block(m, bandAt(p.hood, y), DUCT.x0 - 0.004, DUCT.x1 + 0.004, y - 0.012, y + 0.012, w - 0.012, w + 0.05);
  });
  m.scope("cabinet", () => block(m, bandAt(p.hood, 2.4), 4.34, CAB.x0, RAISED.y, 2.87, -1.44, -HOOD_HALF + 0.02));
  if (p.mastHorn)
    m.scope("horn", () => {
      m.prism("black", ngon(6, 0.05, 0, -2.44, -0.3), ROOF - 0.02, ROOF + 0.32);
      hornCluster(m, -2.44, -0.3, ROOF + 0.33);
    });
  m.scope("doors", () => doors(m));
  m.scope("rear headlight", () => {
    if (p.rearBoards) {
      m.slab("silver", rounded(-0.2, 0.2, 3.96, 4.18, 0.06, 2).map(([z, y]): Vec3 => [REAR_RIDGE - 0.05, y, z]), [0.16, 0, 0]);
      for (const z of [-0.095, 0.095]) disc(m, "lampHead", REAR_RIDGE - 0.07, z, 4.07, 0.082, -1);
    } else {
      // a barrel standing off the ridge
      extrude(m, "black", "x", rounded(-0.23, 0.23, 4.0, 4.3, 0.12, 3).map(([z, y]): [number, number] => [z, y]), [REAR_RIDGE - 0.33, REAR_RIDGE + 0.15]);
      for (const z of [-0.105, 0.105]) disc(m, "lampHead", REAR_RIDGE - 0.35, z, 4.15, 0.09, -1);
    }
  });
  m.scope("rear number boards", () => {
    const y0 = p.rearBoards ? 3.56 : 3.62;
    for (const s of sides) numberBoard(m, p.number, rearAt, -1, s, 0.14, 0.92, y0, y0 + 0.28);
  });
  m.scope("rear fittings", () => {
    // the class lights, the ladder of grab irons beside the left corner, the sand filler's lid
    for (const s of sides) {
      const z = s * 0.72, y = 3.3, x = rearAt(0.72);
      m.tube("black", "x", z, y, 0.1, 0.06, x - 0.05, x + 0.03, 12);
      extrude(m, "lampRed", "x", ngon(10, 0.06, 0, z, y), [x - 0.035, x + 0.02]);
    }
    for (const y of [2.0, 2.4, 2.8, 3.2, 3.55, 4.0]) {
      const x = rearAt(0.95);
      rail(m, bandAt(p.rear ?? p.hood, y), [[x + 0.02, y, -1.02], [x - 0.07, y - 0.04, -1.02], [x - 0.09, y - 0.04, -0.7], [rearAt(0.7), y, -0.7]], 0.013, 4);
    }
    rail(m, p.rails, [[-8.05, ROOF, -0.75], [-8.05, ROOF + 0.12, -0.75], [-8.05, ROOF + 0.12, -0.35], [-8.05, ROOF, -0.35]], 0.012, 4);
  });
}

/** The engine room's doors: hairlines, latches at foot and head; the door into the electrical compartment on the right. */
function doors(m: MeshBuilder): void {
  const seams = [-7.95, -7.4, -6.83, -6.2, -5.5, -4.84, -4.15, -3.66, -3.05, -2.5, -2.04, -1.55, -0.97, -0.48, 0, 0.48, 0.98, 1.46, 1.95];
  for (const s of sides) {
    const zz = s * (HOOD_HALF + 0.004), foot = s < 0 ? 2.02 : 1.86;
    for (const x of seams) {
      decalZ(m, "seam", zz, s, x - 0.007, x + 0.007, x < RAISED.x0 ? 1.86 : foot, SEAM_TOP);
      decalZ(m, "seamTop", zz, s, x - 0.007, x + 0.007, SEAM_TOP, x < -3.1 ? 3.6 : 3.92);
    }
    decalZ(m, "seam", zz, s, HOOD_REAR + 0.1, 1.95, 1.846, 1.86);
    for (let i = 0; i + 1 < seams.length; i += 1) {
      const x = i % 2 ? seams[i]! + 0.09 : seams[i + 1]! - 0.09;
      for (const y of [foot + 0.13, seams[i]! < -3.1 ? 3.5 : 3.78]) decalZ(m, "black", zz + s * 0.004, s, x - 0.022, x + 0.022, y - 0.045, y + 0.045);
    }
  }
  const zz = HOOD_HALF + 0.004;
  for (const x of [3.02, 3.62]) decalZ(m, "seam", zz, 1, x - 0.008, x + 0.008, 1.95, 3.5);
  decalZ(m, "seam", zz, 1, 3.02, 3.62, 3.484, 3.5);
  block(m, "black", 3.09, 3.13, 2.6, 2.74, HOOD_HALF, HOOD_HALF + 0.03);
}

/** A 48 in roof fan: the flared foot, the drum, the dark well under a guard of spokes. */
function fan(m: MeshBuilder, x: number, top: number, mat: string): void {
  m.scope("fan", () => {
    const n = 18;
    m.loft(mat, ngon(n, 0.69, 0, x, 0), ROOF - 0.01, ngon(n, 0.64, 0, x, 0), ROOF + 0.08, false);
    m.prism(mat, ngon(n, 0.64, 0, x, 0), ROOF + 0.08, top - 0.05, false);
    m.prism("fanGuard", ngon(n, 0.64, 0, x, 0), top - 0.05, top, false);
    m.cap("screen", ngon(n, 0.64, 0, x, 0), top);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI, c = Math.cos(a) * 0.62, d = Math.sin(a) * 0.62;
      m.rod("fanGuard", [x - c, top, -d], [x + c, top, d], 0.014, 4);
    }
    m.prism("fanGuard", ngon(8, 0.11, 0, x, 0), top - 0.01, top + 0.02);
  });
}

/** Three bells on a bar, one of them turned back. */
function hornCluster(m: MeshBuilder, x: number, z: number, y: number): void {
  block(m, "black", x - 0.03, x + 0.03, y - 0.03, y + 0.03, z - 0.2, z + 0.2);
  for (const [dz, d, len] of [[-0.18, 1, 0.34], [0, -1, 0.26], [0.18, 1, 0.28]] as const) m.sweep("black", "x", ngon(8, 0.03, 0, z + dz, y), x - d * 0.06, ngon(8, 0.08, 0, z + dz, y), x + d * len);
}

/** A black board with rounded ends flush in a prow, |z| from a to b on side s, its number in white. */
function numberBoard(m: MeshBuilder, number: string, at: (z: number) => number, e: number, s: number, a: number, b: number, y0: number, y1: number): void {
  prowPoly(m, "rubber", at, e, rounded(a, b, y0, y1, 0.07).map(([z, y]): [number, number] => [s * z, y]), 0.004);
  prowPoly(m, "boardBlack", at, e, rounded(a + 0.018, b - 0.018, y0 + 0.018, y1 - 0.018, 0.055).map(([z, y]): [number, number] => [s * z, y]), 0.009);
  const h = y1 - y0 - 0.11;
  prowText(m, "white", at, e, number, (s * (a + b)) / 2, y0 + 0.055, h, h * 0.72, h * 0.2, h * 0.21, 0.014);
}

// ---------------------------------------------------------------------------
// The nose and the cab

function nose(m: MeshBuilder, p: Sd40Paint): void {
  const n = NOSE;
  // plans with the corners rounded, drawn in toward the top's rounded edge
  const ring = (inset: number): Ring => {
    const hw = n.half - inset, cx = noseAt(n.half) - inset;
    const half: Array<[number, number]> = [[noseAt(hw - 0.17) - inset, hw - 0.17], [cx - 0.015, hw - 0.07], [cx - 0.06, hw - 0.02], [cx - 0.14, hw]];
    return [[n.ridge - inset, 0], ...half.map(([x, z]): [number, number] => [x, -z]), [CAB.x1 - 0.02, -hw], [CAB.x1 - 0.02, hw], ...half.slice().reverse()];
  };
  m.scope("nose", () => {
    const stations: ReadonlyArray<readonly [number, number]> = [[D, 0], [n.top - 0.15, 0], [n.top - 0.06, 0.03], [n.top - 0.015, 0.085], [n.top, 0.17]];
    for (let i = 0; i + 1 < stations.length; i++) m.loft(p.nose, ring(stations[i]![1]), stations[i]![0], ring(stations[i + 1]![1]), stations[i + 1]![0], false);
    m.cap(p.nose, ring(0.17), n.top);
  });
  m.scope("nose fittings", () => {
    // the sand filler's lid on the right, the class lights, the grab irons on the front, the hatch along its foot
    extrude(m, p.nose, "z", ngon(12, 0.11, 0, 7.95, 3.12), [n.half, n.half + 0.09]);
    for (const s of sides) {
      if (p.noseLamps) {
        const z = s * 0.6, y = 3.09, x = noseAt(0.6);
        m.tube(p.nose, "x", z, y, 0.1, 0.06, x - 0.04, x + 0.04, 12);
        extrude(m, "lampRed", "x", ngon(10, 0.06, 0, z, y), [x - 0.03, x + 0.022]);
      }
      const y0 = 2.6;
      rail(m, p.nose, [[noseAt(0.3), y0, s * 0.3], [noseAt(0.3) + 0.08, y0 - 0.03, s * 0.3], [noseAt(0.72) + 0.08, y0 - 0.03, s * 0.72], [noseAt(0.72), y0, s * 0.72]], 0.014, 4);
      prowPoly(m, "seam", noseAt, 1, [[s * 0.03, 2.066], [s * 0.76, 2.066], [s * 0.76, 2.08], [s * 0.03, 2.08]]);
      prowPoly(m, "seam", noseAt, 1, [[s * 0.752, 1.72], [s * 0.766, 1.72], [s * 0.766, 2.066], [s * 0.752, 2.066]]);
      rail(m, p.nose, [[7.5, 2.86, s * n.half], [7.5, 2.84, s * (n.half + 0.08)], [7.85, 2.84, s * (n.half + 0.08)], [7.85, 2.86, s * n.half]], 0.013, 4);
    }
  });
  if (p.brakeWheel)
    m.scope("hand brake", () => {
      const x = 8.1, y = 2.85, z = -(n.half + 0.09);
      m.tube(p.nose, "z", x, y, 0.27, 0.235, z - 0.018, z + 0.018, 16);
      for (const a of [0.5, 0.5 + (Math.PI * 2) / 3, 0.5 + (Math.PI * 4) / 3]) m.rod(p.nose, [x, y, z], [x + Math.cos(a) * 0.25, y + Math.sin(a) * 0.25, z], 0.018, 4);
      m.rod("black", [x, y, z - 0.03], [x, y, -n.half], 0.045, 6);
    });
  m.scope("lockers", () => {
    // the boxes beside the nose, their sides flush with the cab's lower doors
    for (const s of sides) {
      const mat = bandAt(p.cabSide, 2), z = side(s, n.half - 0.02, CAB.half);
      block(m, mat, CAB.x1 - 0.01, LOCKER.x1, D, LOCKER.y, ...z);
      block(m, "walk", CAB.x1, LOCKER.x1 - 0.02, LOCKER.y, LOCKER.y + 0.012, ...side(s, n.half - 0.02, CAB.half - 0.03));
      latches(m, s, [7.02, 7.95], [6.79, 8.02]);
      // the step up to it, seen beside the nose
      block(m, mat, LOCKER.x1, LOCKER.x1 + 0.22, 1.95, 1.99, ...side(s, n.half, CAB.half - 0.12));
      block(m, mat, LOCKER.x1, LOCKER.x1 + 0.2, D, 1.95, ...side(s, CAB.half - 0.15, CAB.half - 0.12));
    }
  });
}

/** The lower doors on the cab's side plane: latches at `xs`, hairlines at `cuts`. */
function latches(m: MeshBuilder, s: number, xs: readonly number[], cuts: readonly number[]): void {
  for (const x of xs) block(m, "black", x - 0.025, x + 0.025, 2.11, 2.23, ...side(s, CAB.half, CAB.half + 0.012));
  for (const x of cuts) decalZ(m, "seam", s * (CAB.half + 0.004), s, x - 0.006, x + 0.006, D + 0.02, 2.31);
}

function cab(m: MeshBuilder, p: Sd40Paint): void {
  const c = CAB, H = c.half;
  m.scope("shell", () => {
    for (const s of sides) paintedPolygon(m, p.cabSide, [[c.x0, D, s * H], [c.x1, D, s * H], [c.x1, c.eave, s * H], [c.x0, c.eave, s * H]], [0, 0, s]);
    const wall = (x: number): Vec3[] => [[x, D, -H], [x, D, H], [x, c.eave - 0.02, H], [x, c.top - 0.01, c.flat], [x, c.top - 0.01, -c.flat], [x, c.eave - 0.02, -H]];
    paintedPolygon(m, p.cabFront, wall(c.x1), [1, 0, 0]);
    paintedPolygon(m, p.cabSide, wall(c.x0), [-1, 0, 0]);
  });
  m.scope("roof", () => {
    // flat over the middle, bevelled down to the eaves
    const e = 0.03, sec: Array<[number, number]> = [[-H - e, c.eave - 0.035], [H + e, c.eave - 0.035], [H + e, c.eave], [c.flat, c.top], [-c.flat, c.top], [-H - e, c.eave]];
    paintedSweep(m, "x", sec, c.x0 - 0.03, c.x1 + 0.03, { bands: [[0, 9, p.cabRoof]], ends: [[0, 9, bandAt(p.cabFront, 4.2)]], roofFrom: c.top - 0.001, roof: p.cabRoof });
    for (const s of sides) polygon(m, p.cabRoof, [[c.x0 - 0.03, c.eave - 0.035, s * (H - 0.01)], [c.x1 + 0.03, c.eave - 0.035, s * (H - 0.01)], [c.x1 + 0.03, c.eave - 0.035, s * (H + e)], [c.x0 - 0.03, c.eave - 0.035, s * (H + e)]], [0, -1, 0]);
    // the front's trim of the bevel reaches back to the wall
    polygon(m, p.brow, [[c.x1 - 0.01, c.eave - 0.035, -H], [c.x1 + 0.03, c.eave - 0.035, -H], [c.x1 + 0.03, c.eave - 0.035, H], [c.x1 - 0.01, c.eave - 0.035, H]], [0, -1, 0]);
  });
  m.scope("brow", () => {
    const f = c.flat, y0 = BROW.y0 + 0.004, y1 = c.top;
    for (const s of sides) {
      polygon(m, p.brow, [[browAt(0), y0, 0], [browAt(f), y0, s * f], [browAt(f), y1 - 0.05, s * f], [browAt(0), y1 - 0.05, 0]], [1, 0, s * 0.4]);
      const slope: Vec3[] = [[browAt(0), y1 - 0.05, 0], [browAt(f), y1 - 0.05, s * f], [c.x1, y1 + 0.002, s * (f - 0.04)], [browAt(0) - 0.08, y1 + 0.002, 0]];
      for (const t of [[slope[0]!, slope[1]!, slope[2]!], [slope[0]!, slope[2]!, slope[3]!]]) polygon(m, p.brow, t, outward(t, [0.3, 1, 0]));
      polygon(m, p.cabRoof, [[c.x1, y1 + 0.002, 0], [browAt(0) - 0.08, y1 + 0.002, 0], [c.x1, y1 + 0.002, s * (f - 0.04)]], [0, 1, 0]);
      polygon(m, p.brow, [[c.x1, y0, 0], [browAt(0), y0, 0], [c.x1, y0, s * f]], [0, -1, 0]);
    }
  });
  m.scope("number boards", () => { for (const s of sides) numberBoard(m, p.number, browAt, 1, s, 0.16, 0.87, 4.05, 4.36); });
  m.scope("headlight", () => {
    const x = BROW.ridge;
    m.slab(p.brow, rounded(-0.135, 0.135, 4.0, 4.47, 0.12, 3).map(([z, y]): Vec3 => [x + 0.045, y, z]), [-0.14, 0, 0]);
    for (const y of [4.13, 4.34]) {
      m.tube(p.brow, "x", 0, y, 0.1, 0.082, x + 0.04, x + 0.075, 12);
      disc(m, "lampHead", x + 0.065, 0, y, 0.082, 1);
    }
  });
  m.scope("windscreen", () => {
    // two panes under the brow and a tall round-cornered window at either corner, all in the flat front wall
    const pane = (s: number, z0: number, z1: number, y0: number, y1: number, r: number) => {
      const at = (g: number, off: number): Vec3[] => rounded(z0 + g, z1 - g, y0 + g, y1 - g, r - g * 0.6).map(([z, y]): Vec3 => [c.x1 + off, y, s * z]);
      polygon(m, "rubber", at(0, 0.004), [1, 0, 0]);
      polygon(m, "glass", at(0.03, 0.009), [1, 0, 0]);
    };
    for (const s of sides) {
      pane(s, 0.07, 0.83, 3.5, 3.94, 0.08);
      pane(s, 1.02, 1.45, 3.18, 3.95, 0.09);
      m.rod("steel", [c.x1 + 0.05, 3.94, s * 1.2], [c.x1 + 0.03, 3.6, s * 1.28], 0.012, 4);
      m.rod("steel", [c.x1 + 0.05, 3.92, s * 0.46], [c.x1 + 0.03, 3.62, s * 0.5], 0.01, 4);
    }
  });
  m.scope("front door", () => {
    // on the left only: hairlines round it, the latch and two hinges
    for (const [mat, y0, y1] of [["seam", LOCKER.y, SEAM_TOP], ["seamTop", SEAM_TOP, 3.96]] as const)
      for (const z of [-0.98, -1.512]) polygon(m, mat, [[c.x1 + 0.004, y0, z], [c.x1 + 0.004, y0, z + 0.012], [c.x1 + 0.004, y1, z + 0.012], [c.x1 + 0.004, y1, z]], [1, 0, 0]);
    block(m, bandAt(p.cabFront, 2.9), c.x1, c.x1 + 0.07, 2.9, 3.03, -1.08, -0.97);
    for (const y of [2.5, 3.05]) block(m, "black", c.x1, c.x1 + 0.02, y, y + 0.12, -1.53, -1.49);
  });
  m.scope("side windows", () => {
    for (const s of sides) {
      const z = s * (H + 0.004), y0 = 3.13, y1 = 3.79;
      decalZ(m, "rubber", z, s, 5.3, 6.31, y0 - 0.02, y1 + 0.02);
      for (const [a, b] of [[5.34, 5.77], [5.81, 6.27]] as const) decalZ(m, "glass", z + s * 0.005, s, a, b, y0 + 0.02, y1 - 0.02);
      decalZ(m, "silver", z + s * 0.005, s, 5.775, 5.805, y0 + 0.02, y1 - 0.02);
      block(m, "black", 5.28, 6.33, y0 - 0.06, y0 - 0.02, ...side(s, H, H + 0.05));
      // the wind deflector's pane at the front edge
      m.slab("silver", [[6.33, y0 + 0.02, s * (H + 0.012)], [6.5, y0 + 0.02, s * (H + 0.07)], [6.5, y1 - 0.02, s * (H + 0.07)], [6.33, y1 - 0.02, s * (H + 0.012)]], [0, 0, -s * 0.012]);
      const d = [[6.35, y0 + 0.12, s * (H + 0.0235)], [6.48, y0 + 0.12, s * (H + 0.068)], [6.48, y1 - 0.05, s * (H + 0.068)], [6.35, y1 - 0.05, s * (H + 0.0235)]] as Vec3[];
      polygon(m, "glass", d, outward(d, [0, 0, s]));
      if (p.awning) m.slab(p.awning, [[4.95, 3.965, s * (H + 0.004)], [6.6, 3.965, s * (H + 0.004)], [6.36, 3.83, s * (H + 0.095)], [5.2, 3.83, s * (H + 0.095)]], [0, -0.015, 0]);
      else block(m, bandAt(p.cabSide, 3.9), 5.0, 6.62, 3.88, 3.93, ...side(s, H, H + 0.045));
    }
  });
  m.scope("lower doors", () => {
    for (const s of sides) {
      block(m, bandAt(p.cabSide, 2.33), c.x0 + 0.02, c.x1 - 0.06, 2.32, 2.345, ...side(s, H, H + 0.025));
      latches(m, s, [4.85, 6.65], []);
    }
  });
  m.scope("rear wall", () => {
    // a window on the left; on the right a door with its window, reached by two steps behind a sloping sheet
    for (const s of sides) {
      const g = (z0: number, z1: number, y0: number, y1: number, r: number, off: number) => rounded(z0, z1, y0, y1, r).map(([z, y]): Vec3 => [c.x0 - off, y, s * z]);
      const y0 = s > 0 ? 3.05 : 3.35;
      polygon(m, "rubber", g(1.15, 1.48, y0, 3.88, 0.07, 0.004), [-1, 0, 0]);
      polygon(m, "glass", g(1.175, 1.455, y0 + 0.025, 3.855, 0.055, 0.009), [-1, 0, 0]);
    }
    const mat = bandAt(p.cabSide, 2);
    extrude(m, mat, "z", [[4.31, D], [c.x0, D], [c.x0, 2.32], [4.62, 2.32]], [H - 0.03, H - 0.002]);
    block(m, "walk", 4.38, c.x0, D, 1.94, HOOD_HALF - 0.01, H - 0.03);
    block(m, "walk", 4.58, c.x0, 1.94, 2.2, HOOD_HALF - 0.01, H - 0.03);
  });
  m.scope("roof fittings", () => {
    m.prism("black", ngon(6, 0.025, 0, 5.12, 0.1), c.top - 0.01, c.top + 0.24);
    block(m, "silver", 6.15, 6.5, c.top, c.top + 0.06, -0.2, 0.2);
    rail(m, p.rails, [[6.8, c.top, -0.75], [6.8, c.top + 0.08, -0.7], [6.8, c.top + 0.08, -0.35], [6.8, c.top, -0.3]], 0.013, 4);
  });
  if (!p.mastHorn)
    m.scope("horn", () => {
      m.prism("black", ngon(6, 0.05, 0, 6.72, 0), c.top - 0.01, c.top + 0.2);
      hornCluster(m, 6.72, 0, c.top + 0.22);
    });
  m.scope("grab irons", () => {
    // from the cab's rear corner sloping down to the walkway's rail: in `walkways`; here the upright ones
    for (const s of sides) rail(m, p.rails, [[c.x1, 2.75, s * 1.5], [c.x1 + 0.07, 2.75, s * 1.5], [c.x1 + 0.07, 3.1, s * 1.5], [c.x1, 3.1, s * 1.5]], 0.013, 4);
  });
}

// ---------------------------------------------------------------------------
// Rails, tank

function walkways(m: MeshBuilder, p: Sd40Paint): void {
  const z = RAIL_Z, y = 2.65;
  const post = (x: number, s: number, y0: number, y1: number) => block(m, p.rails, x - 0.028, x + 0.028, y0, y1, ...side(s, DECK_HALF, DECK_HALF + 0.03));
  const foot = (x: number, s: number, y1: number) => { post(x, s, 1.53, y1 - 0.12); m.rod(p.rails, [x, y1 - 0.14, s * (DECK_HALF + 0.015)], [x, y1, s * z], 0.022, 5); };
  m.scope("right rail", () => {
    rail(m, p.rails, [[-WELL.rear + 0.45, y, z], [4.17, y, z], [4.68, 3.33, z], [CAB.x0, 3.35, z]]);
    for (const x of [-9.1, -8.0, -6.9, -5.7, -4.45, -3.2, -1.95, -0.7, 0.6, 1.95, 3.3, 4.15]) foot(x, 1, y);
  });
  m.scope("left rail", () => {
    // 0.2 m higher along the raised walkway, a kink down to the rear
    const hi = 2.85;
    rail(m, p.rails, [[-WELL.rear + 0.45, 2.62, -z], [-5.45, 2.63, -z], [-5.16, hi, -z], [4.05, hi, -z], [4.62, 3.33, -z], [CAB.x0, 3.35, -z]]);
    for (const x of [-9.1, -8.05, -6.95, -5.9]) foot(x, -1, 2.62);
    for (const x of [-4.85, -3.56, -2.32, -1.05, 0.19, 1.43, 2.67, 3.92]) foot(x, -1, hi);
  });
  m.scope("nose rails", () => {
    // from the cab level to a post on the locker's corner, then down to the platform's height
    for (const s of sides) {
      const pts: Vec3[] = [[CAB.x1, 3.32, 1.5], [8.1, 3.31, 1.5], [8.62, 2.62, RAIL_Z], [8.95, 2.6, RAIL_Z]];
      rail(m, p.rails, pts.map((q) => mz(q, s)));
      block(m, p.rails, 8.08, 8.13, 2.0, 3.3, ...side(s, CAB.half, CAB.half + 0.025));
      m.rod(p.rails, [8.105, 3.22, s * (CAB.half + 0.01)], [8.1, 3.31, s * 1.5], 0.022, 5);
      foot(8.92, s, 2.6);
    }
  });
}

/** The tank, its shoulders rounded, its foot drawn in; over it a long air reservoir a side; the bell of dark gear between the trucks. */
function underframe(m: MeshBuilder, p: Sd40Paint): void {
  const t = TANK;
  m.scope("fuel tank", () => {
    const sec = (g: number): Ring => {
      const h = t.half - g, right: Array<[number, number]> = [[h - 0.2, t.top - g], [h - 0.05, t.top - 0.06 - g * 0.6], [h, t.top - 0.2], [h, 0.66], [h - 0.09, 0.42], [h - 0.28, t.y0 + 0.05 + g * 0.6], [h - 0.48, t.y0 + g]];
      return [...right, ...right.slice().reverse().map(([z, y]): [number, number] => [-z, y])];
    };
    const r = 0.07;
    m.sweep(p.tank, "x", sec(r), t.x0, sec(0), t.x0 + r);
    m.sweep(p.tank, "x", sec(0), t.x0 + r, sec(0), t.x1 - r, false);
    m.sweep(p.tank, "x", sec(0), t.x1 - r, sec(r), t.x1);
    for (const s of sides) {
      // weld seams, the gauge, the filler with its red cap
      for (const x of [-2.27, 2.45]) decalZ(m, "seam", s * (t.half + 0.004), s, x - 0.01, x + 0.01, 0.66, t.top - 0.2);
      decalZ(m, "black", s * (t.half + 0.004), s, 1.86, 2.02, 0.62, 0.86);
      decalZ(m, "white", s * (t.half + 0.008), s, 1.91, 1.97, 0.65, 0.83);
      m.rod("steel", [2.2, t.top - 0.1, s * 1.3], [2.2, t.top + 0.16, s * 1.42], 0.05, 8);
      m.rod("plate", [2.2, t.top + 0.16, s * 1.42], [2.2, t.top + 0.21, s * 1.445], 0.065, 8);
    }
  });
  m.scope("air reservoirs", () => {
    for (const s of sides) {
      const [a, b] = s < 0 ? [-2.31, 1.57] : [-2.95, 0.95], z = s * 1.28, y = 1.3;
      const q = ngon(10, 0.165, 0, z, y), c = ngon(10, 0.1, 0, z, y);
      m.sweep(p.tank, "x", c, a, q, a + 0.07);
      m.sweep(p.tank, "x", q, a + 0.07, q, b - 0.07, false);
      m.sweep(p.tank, "x", q, b - 0.07, c, b);
      for (const x of [a + 0.6, b - 0.6]) extrude(m, "black", "x", ngon(8, 0.18, 0, z, y), [x - 0.02, x + 0.02]);
    }
  });
  m.scope("pipes", () => {
    block(m, "underframe", t.x0 + 0.1, t.x1 - 0.1, t.top - 0.08, 1.45, -1.05, 1.05);
    for (const s of sides) {
      tankX(m, "black", 3.25, 3.55, s * 1.2, 1.2, 0.11, 8);
      tankX(m, "black", -3.55, -3.22, s * 1.2, 1.2, 0.11, 8);
      m.rod("black", [2.35, 1.3, s * 1.36], [3.3, 1.26, s * 1.3], 0.025, 5);
    }
    // the bell under the front of the frame
    m.loft("steel", ngon(10, 0.15, 0, 4.35, 1.25), 1.12, ngon(10, 0.07, 0, 4.35, 1.25), 1.34);
    m.cap("steel", ngon(10, 0.15, 0, 4.35, 1.25), 1.12, false);
  });
}

// ---------------------------------------------------------------------------
// The distant model (docs/models/lod.md)

export function sd40_2Lod(p: Sd40Paint, budget = 100): MeshBuilder {
  const shell = (x0: number, x1: number, hw: ReadonlyArray<readonly [number, number]>, y1: number, sideBands: readonly LodBand[], end: readonly LodBand[], roof: string, extra: Partial<LodShell> = {}): LodShell => ({
    y0: D, xc: (x0 + x1) / 2, tip: [[D, (x1 - x0) / 2], [y1, (x1 - x0) / 2]], hw: hw.map(([y, h]) => [y, h] as const), side: sideBands, end, roof, ...extra,
  });
  const hood = shell(HOOD_REAR - 0.12, CAB.x0, [[D, HOOD_HALF], [ROOF, HOOD_HALF]], ROOF, lodBands(p.hood, D, ROOF), lodBands(p.rear ?? p.hood, D, ROOF), p.roof, { ends: [-1] });
  const front = bandAt(p.cabFront, 4.2);
  const box = shell(CAB.x0, CAB.x1 + 0.12, [[D, CAB.half], [CAB.eave, CAB.half], [CAB.top, CAB.flat]], CAB.top, [[D, CAB.eave, bandAt(p.cabSide, 2.8)], [CAB.eave, CAB.top, p.cabRoof]], [[D, 3.4, bandAt(p.cabFront, 2.8)], [3.4, CAB.top, front]], p.cabRoof, {
    endWindows: [-1, 1].map((s) => ({ u: s > 0 ? [0.08, 1.45] as const : [-1.45, -0.08] as const, y: [3.45, 3.94] as const, mat: LOD_GLASS, ends: [1], optional: 50 })),
    sideWindows: sideWindows([{ u: [5.3, 6.5], y: [3.13, 3.79] }]),
  });
  const low = shell(CAB.x1 + 0.12, NOSE.ridge - 0.08, [[D, NOSE.half], [NOSE.top, NOSE.half]], NOSE.top, [[D, NOSE.top, p.nose]], [[D, NOSE.top, p.nose]], p.nose, { ends: [1] });
  const boxes: LocoBox[] = [
    { name: "frame", mat: p.frame, x: [-PILOT - 0.1, PILOT + 0.1], y: [1.42, D], w: DECK_HALF },
    { name: "fuel tank", mat: p.tank, x: [TANK.x0, TANK.x1], y: [TANK.y0, 1.42], w: TANK.half, top: false },
    { name: "plough", mat: p.plough, x: [PILOT - 0.15, PILOT + 0.3], y: [0.12, 1.42], w: 1.42, top: false, optional: 30 },
    { name: "fans", mat: p.roof, x: [-7.8, -3.5], y: [ROOF, ROOF + 0.28], w: 0.6, optional: 25 },
  ];
  return locoLod({
    palette: { ...US_PALETTE, ...p.palette },
    shells: [hood, low, box],
    boxes,
    gear: [-1, 1].map((e) => ({ xc: e * TRUCK_CENTRE, half: 2.7, top: 1.1 })),
  }, budget);
}

// ---------------------------------------------------------------------------
// Liveries: each railroad's scheme with the number of its photographed unit (assets/emd-sd40-2/SOURCES.md)

/** Burlington Northern 7812: Cascade green under a black hood top that runs on round the cab, green sills; the slanting herald over the name on the cab, the big number at the hood's rear. */
function burlingtonNorthern(number: string): Sd40Paint {
  const black = 3.52, side: Band[] = [[0, black, "bnGreen"], [black, 9, "bnBlack"]];
  return {
    title: "BN Cascade", number, palette: { ...pick("bnGreen", "bnBlack", "bnWhite", "bnShade", "truckBlack", "tankBlack", "barDark"), seam: paint("#14482d"), seamTop: paint("#14181a") },
    hood: side, cabSide: side, cabFront: side, nose: "bnGreen", brow: "bnBlack", roof: "bnBlack", cabRoof: "bnBlack",
    frame: "bnGreen", pilot: "bnBlack", plough: "bnBlack", trucks: "truckBlack", tank: "tankBlack", rails: "bnBlack", cornerRails: "bnWhite", grille: "barDark",
    awning: "bnShade", brakeWheel: true, mastHorn: true,
    decorate: (m) => {
      m.scope("number", () => { for (const s of sides) wallText(m, "bnWhite", number, s, HOOD_HALF + 0.01, -6.15, 2.38, 0.68, 0.53, 0.13, 0.145); });
      m.scope("herald", () => { for (const s of sides) bnHerald(m, "bnWhite", s, CAB.half + 0.006, 5.76, 2.385, 1.13); });
      m.scope("name", () => {
        for (const s of sides) {
          // set flush left under the herald
          for (const [text, y, w] of [["BURLINGTON", 2.03, 1.08], ["NORTHERN", 1.84, 0.94]] as const) wallText(m, "bnWhite", text, s, CAB.half + 0.008, 5.725 - s * (0.54 - w / 2), y, 0.13, 0.094, 0.021, 0.026);
        }
      });
      m.scope("sight glass", () => { for (const s of sides) { decalZ(m, "bnWhite", s * (HOOD_HALF + 0.005), s, -1.93, -1.71, 2.16, 2.68); decalZ(m, "black", s * (HOOD_HALF + 0.009), s, -1.915, -1.725, 2.175, 2.665); decalZ(m, "bnWhite", s * (HOOD_HALF + 0.013), s, -1.88, -1.76, 2.3, 2.34); decalZ(m, "bnWhite", s * (HOOD_HALF + 0.013), s, -1.88, -1.76, 2.48, 2.56); } });
      m.scope("patches", () => { for (const s of sides) for (const x of [-5.15, -1.45, 1.9, 5.3, 8.75]) decalZ(m, "bnWhite", s * (DECK_HALF + 0.005), s, x - 0.13, x + 0.13, D - 0.13, D - 0.04); });
    },
  };
}

/** Conrail 6469: blue all over, the white wheel on its rails, the name at the hood's rear, on the nose and on the rear end under two number boards. */
function conrail(number: string): Sd40Paint {
  const blue: Band[] = [[0, 9, "crBlue"]];
  return {
    title: "Conrail", number, palette: { ...pick("crBlue", "crWhite", "truckBlack", "tankBlack", "ploughRust", "barGrey"), seam: paint("#0e3a72"), seamTop: paint("#0e3a72") },
    hood: blue, cabSide: blue, cabFront: blue, nose: "crBlue", brow: "crBlue", roof: "crBlue", cabRoof: "crBlue",
    frame: "crBlue", pilot: "truckBlack", plough: "ploughRust", trucks: "truckBlack", tank: "tankBlack", rails: "crBlue", cornerRails: "crWhite", grille: "barGrey", rearBoards: true, noseLamps: true,
    decorate: (m) => {
      m.scope("number", () => { for (const s of sides) wallText(m, "crWhite", number, s, CAB.half + 0.006, 5.8, 2.42, 0.48, 0.35, 0.075, 0.09); });
      m.scope("logo", () => {
        for (const s of sides) crWheel(m, "crWhite", s, HOOD_HALF + 0.012, s < 0 ? DUCT.x0 : 4.2);
        // on the left the rails run on over the blower's duct
        for (const [a, b] of [[2.42, 2.67], [1.98, 2.24]] as const) wallPoly(m, "crWhite", -1, DUCT.half + 0.016, [[DUCT.x0, a], [DUCT.x1, a], [DUCT.x1, b], [DUCT.x0, b]]);
      });
      m.scope("name", () => { for (const s of sides) wallText(m, "crWhite", "CONRAIL", s, HOOD_HALF + 0.01, -6.42, 2.62, 0.48, 0.34, 0.06, 0.095); });
      m.scope("nose name", () => prowText(m, "crWhite", noseAt, 1, "CONRAIL", 0, 2.72, 0.24, 0.18, 0.03, 0.055));
      m.scope("rear name", () => prowText(m, "crWhite", rearAt, -1, "CONRAIL", 0, 3.18, 0.24, 0.16, 0.026, 0.05));
    },
  };
}

/** Union Pacific 3741: armour yellow, grey above a red stripe that runs round the cab and along the hood, red sill, the shield on the nose; ditch lights, silver sunshades. */
function unionPacific(number: string): Sd40Paint {
  const bands: Band[] = [[0, 3.53, "upYellow"], [3.53, 3.62, "upRed"], [3.62, 9, "upGrey"]];
  return {
    title: "Union Pacific", number, palette: { ...pick("upYellow", "upGrey", "upRed", "upBlue", "upWhite", "upRoof", "truckGrime", "tankGrime", "ploughGrey", "barDark"), seam: paint("#a87414"), seamTop: paint("#505356") },
    hood: bands, cabSide: bands, cabFront: bands, nose: "upYellow", brow: "upGrey", roof: "upGrey", cabRoof: "upRoof",
    frame: "upGrey", sillStripe: "upRed", pilot: "ploughGrey", plough: "ploughGrey", trucks: "truckGrime", tank: "tankGrime", rails: "ploughGrey", cornerRails: "silver", grille: "barDark",
    awning: "silver", ditchLights: true,
    decorate: (m) => {
      m.scope("number", () => { for (const s of sides) wallText(m, "upRed", number, s, CAB.half + 0.006, 5.76, 2.38, 0.53, 0.36, 0.08, 0.085); });
      m.scope("name", () => { for (const s of sides) wallText(m, "upRed", "UNION PACIFIC", s, HOOD_HALF + 0.01, s < 0 ? -1.75 : -0.9, 2.92, 0.48, 0.42, 0.15, 0.085); });
      m.scope("shields", () => {
        upShield((mat, pts, layer) => prowPoly(m, mat, noseAt, 1, pts.map(([u, v]): [number, number] => [-u, 2.67 + v]), 0.004 + layer * 0.004), 0.6);
        for (const s of sides) upShield((mat, pts, layer) => wallPoly(m, mat, s, CAB.half + 0.005 + layer * 0.004, pts.map(([u, v]): [number, number] => [5.45 + s * u, 1.74 + v])), 0.33);
        for (const [text, y] of [["UNION", 3.14], ["PACIFIC", 3.055]] as const) prowText(m, "upWhite", noseAt, 1, text, 0, y, 0.066, text.length > 5 ? 0.05 : 0.055, 0.012, 0.014, 0.013);
      });
    },
  };
}

export const SD40_2_PAINT: Record<string, Sd40Paint> = {
  burlingtonNorthern: burlingtonNorthern("7812"),
  conrail: conrail("6469"),
  unionPacific: unionPacific("3741"),
};
