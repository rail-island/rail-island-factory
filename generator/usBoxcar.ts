// The 50 ft boxcar: a 1970s 70-ton Plate C car with exterior posts, drawn after the two
// cars its liveries name (assets/us-boxcar/SOURCES.md). Southern Pacific 245516 is a
// Hydra-Cushion car with a 16 ft double door, six deep Dreadnaught ribs and a shallow
// side sill; Railbox 33646 has one black 10 ft door, ten ribs and a deep side sill that
// rises in two steps to the trucks. Metres, +X forward, +Y up, +Z right; the B end with
// the hand brake is the -X end. Along a side u runs from the viewer's left to right
// (x = s * u), across an end likewise (z = -e * u), so both sides and both ends read alike.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { US_PALETTE } from "./usHoodKit.ts";
import { rectUV, roofShell } from "./usCabooseParts.ts";
import { bogieParts, fitUnit, type UnitBody } from "./lodUnits.ts";
import { lodPolygon, type LodPart } from "./lodKit.ts";
import { centred, clipU, line, lineWidth, railboxMarks, RB_DOOR, RB_SILL, ringUV, SP_SILL, spMarks, type Mark } from "./usBoxcarPaint.ts";
import { boxcarCoupler, boxcarTruck, boxcarUnderframe } from "./usBoxcarUnder.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;

export const BOXCAR_PARAMS: readonly ParamSpec[] = [{
  name: "livery", title: "Livery", default: "boxcarRed",
  values: [{ value: "boxcarRed", title: "Boxcar red" }, { value: "railbox", title: "Railbox" }],
}];
export const BOXCAR_LENGTH = ft(55, 4);

/**
 * The body (m): the sheets' half width and the body's half length; the floor; the chord
 * under the eave (foot, top); the eave, ridge and overhang of the roof; the truck centres;
 * the end sill's face; the coupler's height; how far the posts and the door stand out.
 */
const B = {
  half: 1.44, body: 7.85, floor: 1.0, chord0: 4.31, chord1: 4.425, eave: 4.47, ridge: 4.6, roofHalf: 1.575, roofEnd: 7.93,
  centre: ft(40, 6) / 2, sill: 7.95, coupler: 0.88, post: 0.1, door: 0.15, doorFoot: 1.02, doorTop: 4.29,
};

interface BoxcarLivery {
  body: string; door: string; roof: string;
  palette: Record<string, MaterialSpec>;
  /** The door leaves u0 .. u1, each with the edge its lock stands at, and the reach of the tracks. */
  leaves: ReadonlyArray<readonly [u0: number, u1: number, lock: number]>; track: readonly [number, number];
  /** The pressed ribs of a leaf: their middle height and half height. */
  ribs: ReadonlyArray<readonly [v: number, half: number]>;
  /** The exterior posts' |u| from the door outward; the door post's inner and outer edge; the posts' foot. */
  posts: readonly number[]; doorPost: readonly [number, number]; foot: number;
  /** The side sill's lower edge as [|u|, v] from the middle outward; its last point is where the plate ends. */
  sill: ReadonlyArray<readonly [number, number]>;
  reflectors: ReadonlyArray<readonly [u: number, v: number]>; reflector: string;
  /** The ends' ribs, and the number on the ends. */
  endRibs: number; endNumber: string; endInk: string;
  marks: () => Mark[];
}

const pitched = (first: number, pitch: number, n: number): number[] => Array.from({ length: n }, (_, i) => Math.round((first + i * pitch) * 1000) / 1000);

/** What both cars share below the paint. */
const COMMON: Record<string, MaterialSpec> = {
  ...US_PALETTE,
  bxWhite: paint("#efece4"), bxBlack: paint("#222326"), bxPanel: paint("#3a2c2a", 0.8),
  bxTruck: paint("#4a423d", 0.9), bxCap: paint("#6b5c52", 0.85), bxSpring: paint("#70655c", 0.7), bxWheel: paint("#5a4a41", 0.9),
  bxTread: { color: "#9a9a98", metallic: 0.35, roughness: 0.4 },
  bxUnder: paint("#2f2b2a", 0.9), bxTank: paint("#47403c", 0.85), bxPipe: paint("#54504c", 0.8), bxGrate: paint("#6a6661", 0.8), bxTack: paint("#7d6a55", 0.95), bxBoard: paint("#a39b8c", 0.95),
};

const LIVERIES: Record<string, BoxcarLivery> = {
  boxcarRed: {
    body: "bxRed", door: "bxRed", roof: "bxRoof",
    palette: {
      bxRed: paint("#824536", 0.75), bxRoof: paint("#a69e9b", 0.6), bxRail: paint("#703c30", 0.7), bxCushion: paint("#dda52f", 0.6), bxStencil: paint("#b9764d", 0.7),
    },
    leaves: [[-2.62, -0.03, -0.17], [0.03, 2.62, 0.17]], track: [-5.2, 5.2],
    ribs: [[3.95, 0.05], [3.8, 0.05], [3.65, 0.05], [3.5, 0.05], [3.35, 0.05], [3.17, 0.075], [2.99, 0.05], [2.84, 0.05], [2.69, 0.05], [2.54, 0.05], [2.39, 0.05], [2.21, 0.075], [2.03, 0.05], [1.88, 0.05], [1.73, 0.05], [1.58, 0.05], [1.43, 0.05], [1.28, 0.05]],
    posts: pitched(3.47, 0.734, 6), doorPost: [2.64, 2.86], foot: 0.985,
    sill: [[0, 0.82], [5.38, 0.82], [5.5, 0.875], [7.04, 0.875], [7.1, 0.99]],
    reflectors: SP_SILL, reflector: "safety", endRibs: 6, endNumber: "SP 245516", endInk: "bxWhite", marks: spMarks,
  },
  railbox: {
    body: "bxYellow", door: "bxDoor", roof: "bxRoof",
    palette: {
      bxYellow: paint("#f4bb4c", 0.65), bxDoor: paint("#34363c", 0.75), bxRoof: paint("#c3c5c3", 0.5), bxRail: paint("#d29d3c", 0.7), rbRed: paint("#c4352c"), rbBlue: paint("#3c58a8"),
    },
    leaves: [[-1.615, 1.615, -1.56]], track: [-1.66, 5.05],
    ribs: pitched(1.27, 0.178, 17).reverse().map((v): [number, number] => [v, 0.055]),
    posts: pitched(2.68, 0.87, 6), doorPost: [1.63, 1.86], foot: 1.04,
    sill: [[0, 0.648], [5.06, 0.648], [5.78, 0.855], [6.66, 0.855], [6.74, 0.99]],
    reflectors: RB_SILL, reflector: "bxWhite", endRibs: 10, endNumber: "RBOX 33646", endInk: "bxBlack", marks: railboxMarks,
  },
};

// ---------------------------------------------------------------------------
// Flat surfaces of the body to press ribs into and stand boxes on

/** A surface: the point at (a across, b up, h off it), and the direction (a, b, h) on it. */
interface Plane { at: (a: number, b: number, h: number) => Vec3; to: (a: number, b: number, h: number) => Vec3 }

const sidePlane = (s: number): Plane => ({ at: (a, b, h) => [s * a, b, s * (B.half + h)], to: (a, b, h) => [s * a, b, s * h] });
const endPlane = (e: number): Plane => ({ at: (a, b, h) => [e * (B.body + h), b, -e * a], to: (a, b, h) => [e * h, b, -e * a] });
/** The roof's slope on side s: a = x, b from the eave up to the ridge. */
function roofPlane(s: number): Plane {
  const rise = B.ridge - B.eave, run = B.roofHalf, l = Math.hypot(rise, run);
  const [cu, su] = [run / l, rise / l];
  return {
    at: (a, b, h) => [a, B.eave + b * su + h * cu, s * (B.roofHalf - b * cu + h * su)],
    to: (a, b, h) => [a, b * su + h * cu, s * (-b * cu + h * su)],
  };
}
const ROOF_RUN = Math.hypot(B.ridge - B.eave, B.roofHalf);

function facet4(m: MeshBuilder, mat: string, p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void {
  m.facets(mat, [p, q, r, p, r, t], n);
}

/** A box standing on a plane from h0 to h1 off it; its back is left open against the plane. */
function stand(m: MeshBuilder, mat: string, p: Plane, a0: number, a1: number, b0: number, b1: number, h0: number, h1: number): void {
  facet4(m, mat, p.at(a0, b0, h1), p.at(a1, b0, h1), p.at(a1, b1, h1), p.at(a0, b1, h1), p.to(0, 0, 1));
  facet4(m, mat, p.at(a0, b0, h0), p.at(a1, b0, h0), p.at(a1, b0, h1), p.at(a0, b0, h1), p.to(0, -1, 0));
  facet4(m, mat, p.at(a0, b1, h0), p.at(a1, b1, h0), p.at(a1, b1, h1), p.at(a0, b1, h1), p.to(0, 1, 0));
  facet4(m, mat, p.at(a0, b0, h0), p.at(a0, b1, h0), p.at(a0, b1, h1), p.at(a0, b0, h1), p.to(-1, 0, 0));
  facet4(m, mat, p.at(a1, b0, h0), p.at(a1, b1, h0), p.at(a1, b1, h1), p.at(a1, b0, h1), p.to(1, 0, 0));
}

/** A rib pressed out of a plane: b0 .. b1 high at its foot, its crest c0 .. c1 standing h1 off, its ends sloping in over `tip`. */
function press(m: MeshBuilder, mat: string, p: Plane, a0: number, a1: number, b0: number, c0: number, c1: number, b1: number, h0: number, h1: number, tip: number): void {
  const [i0, i1] = [a0 + tip, a1 - tip];
  facet4(m, mat, p.at(i0, c0, h1), p.at(i1, c0, h1), p.at(i1, c1, h1), p.at(i0, c1, h1), p.to(0, 0, 1));
  facet4(m, mat, p.at(a0, b0, h0), p.at(a1, b0, h0), p.at(i1, c0, h1), p.at(i0, c0, h1), p.to(0, -1, 0.2));
  facet4(m, mat, p.at(a0, b1, h0), p.at(a1, b1, h0), p.at(i1, c1, h1), p.at(i0, c1, h1), p.to(0, 1, 0.2));
  facet4(m, mat, p.at(a0, b0, h0), p.at(a0, b1, h0), p.at(i0, c1, h1), p.at(i0, c0, h1), p.to(-1, 0, 0.2));
  facet4(m, mat, p.at(a1, b0, h0), p.at(a1, b1, h0), p.at(i1, c1, h1), p.at(i1, c0, h1), p.to(1, 0, 0.2));
}

/** A round rail through points off a plane, standing on it at its two ends. */
function rail(m: MeshBuilder, mat: string, p: Plane, pts: ReadonlyArray<readonly [number, number]>, h0: number, h1: number, r = 0.014): void {
  for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, p.at(pts[i]![0], pts[i]![1], h1), p.at(pts[i + 1]![0], pts[i + 1]![1], h1), r, 6);
  for (const q of [pts[0]!, pts[pts.length - 1]!]) m.rod(mat, p.at(q[0], q[1], h0), p.at(q[0], q[1], h1 - r * 0.3), r * 0.9, 4, false);
}

// ---------------------------------------------------------------------------
// The sides

/** The side sill: a plate with its stepped lower edge, the ledge along its top. */
function sideSill(m: MeshBuilder, l: BoxcarLivery, s: number): void {
  const p = sidePlane(s), top = 1.085, d = 0.05;
  const low: Array<readonly [number, number]> = [...l.sill.slice(1).reverse().map(([u, v]) => [-u, v] as const), ...l.sill.slice(1)];
  for (let i = 0; i + 1 < low.length; i++) {
    const [a, va] = low[i]!, [b, vb] = low[i + 1]!;
    facet4(m, l.body, p.at(a, va, d), p.at(b, vb, d), p.at(b, top, d), p.at(a, top, d), p.to(0, 0, 1));
    facet4(m, l.body, p.at(a, va, -0.02), p.at(b, vb, -0.02), p.at(b, top, -0.02), p.at(a, top, -0.02), p.to(0, 0, -1));
    facet4(m, l.body, p.at(a, va, -0.02), p.at(b, vb, -0.02), p.at(b, vb, d), p.at(a, va, d), p.to(0, -1, 0));
  }
  const end = low[low.length - 1]!;
  for (const k of [-1, 1]) facet4(m, l.body, p.at(k * end[0], end[1], -0.02), p.at(k * end[0], top, -0.02), p.at(k * end[0], top, d), p.at(k * end[0], end[1], d), p.to(k, 0, 0));
  stand(m, l.body, p, -end[0], end[0], top - 0.012, top + 0.012, 0, 0.062);
  // the flange along its foot between the trucks, the jacking pads over the trucks' inner wheels
  const flat = l.sill[1]!;
  if (flat[1] < 0.7) {
    m.sweep(l.body, "x", [[s * (B.half + d - 0.005), flat[1] - 0.012], [s * (B.half + d + 0.022), flat[1] - 0.012], [s * (B.half + d + 0.022), flat[1] + 0.016], [s * (B.half + d - 0.005), flat[1] + 0.016]], -flat[0], [[s * (B.half + d - 0.005), flat[1] - 0.012], [s * (B.half + d + 0.022), flat[1] - 0.012], [s * (B.half + d + 0.022), flat[1] + 0.016], [s * (B.half + d - 0.005), flat[1] + 0.016]], flat[0]);
  }
  for (const k of [-1, 1]) stand(m, "bxTank", p, k * 5.38 - 0.13, k * 5.38 + 0.13, 0.94, 0.99, d, d + 0.045);
  for (const [u, v] of l.reflectors) m.facets(l.reflector, rectUV(u - 0.24, u + 0.24, v - 0.055, v + 0.055).map(([a, b]) => p.at(a, b, d + 0.004)), p.to(0, 0, 1));
}

/** The hat section of a post: its crest's half width, its foot's, its depth. */
const HAT = { crest: 0.042, foot: 0.085, d: B.post };

function posts(m: MeshBuilder, l: BoxcarLivery, s: number): void {
  const p = sidePlane(s), top = B.chord0;
  for (const k of [-1, 1]) {
    for (const u0 of l.posts) {
      const u = k * u0, { crest: f, foot: w, d } = HAT;
      facet4(m, l.body, p.at(u - f, l.foot, d), p.at(u + f, l.foot, d), p.at(u + f, top, d), p.at(u - f, top, d), p.to(0, 0, 1));
      for (const j of [-1, 1]) facet4(m, l.body, p.at(u + j * w, l.foot, 0), p.at(u + j * f, l.foot, d), p.at(u + j * f, top, d), p.at(u + j * w, top, 0), p.to(j, 0, 0.3));
      facet4(m, l.body, p.at(u - w, l.foot, 0), p.at(u + w, l.foot, 0), p.at(u + f, l.foot, d), p.at(u - f, l.foot, d), p.to(0, -1, 0));
    }
    // the door post's broad plate, the corner post wrapping the body's edge
    const [a, b] = l.doorPost;
    stand(m, l.body, p, Math.min(k * a, k * b), Math.max(k * a, k * b), 1.06, top, 0, 0.095);
  }
}

/** The height off the sheet of what is painted at u, lines between [u, h]. */
function wallProfile(l: BoxcarLivery): Array<[number, number]> {
  const out: Array<[number, number]> = [[-7.7, 0]];
  const all = [...l.posts.map((u) => -u), ...l.posts].sort((a, b) => a - b);
  for (const u of all) out.push([u - HAT.foot, 0], [u - HAT.crest, HAT.d], [u + HAT.crest, HAT.d], [u + HAT.foot, 0]);
  out.push([7.7, 0]);
  return out;
}

/** The lettering on side s, laid over sheets and posts alike. */
function lettering(m: MeshBuilder, l: BoxcarLivery, s: number): void {
  const p = sidePlane(s), wall = wallProfile(l);
  for (const k of l.marks()) {
    const lift = 0.003 * (1 + (k.layer ?? 0));
    for (let i = 0; i + 1 < wall.length; i++) {
      const [a, ha] = wall[i]!, [b, hb] = wall[i + 1]!;
      const on = clipU(k.tris, a, b);
      if (!on.length) continue;
      const len = Math.hypot(b - a, hb - ha), nu = -(hb - ha) / len;
      // lifted square to the sheet or the flank, alike on both sides of an edge's line
      m.facets(k.mat, on.map(([u, v]): Vec3 => p.at(u, v, ha + ((hb - ha) * (u - a)) / (b - a) + lift)), p.to(nu, 0, 1));
    }
  }
}

function doors(m: MeshBuilder, l: BoxcarLivery, s: number, railbox: boolean): void {
  const p = sidePlane(s), d = B.door;
  const [t0, t1] = l.track;
  for (const [u0, u1, lock] of l.leaves) {
    block(m, l.door, Math.min(s * u0, s * u1), Math.max(s * u0, s * u1), B.doorFoot, B.doorTop, ...side(s, B.half + 0.1, B.half + d));
    const inset = railbox ? 0.17 : 0.13;
    // the leaf's edge members and its plain top and foot rails
    for (const [a, b] of [[u0, u0 + 0.075], [u1 - 0.075, u1]] as const) stand(m, l.door, p, a, b, B.doorFoot + 0.02, B.doorTop - 0.02, d, d + 0.03);
    stand(m, l.door, p, u0 + 0.075, u1 - 0.075, B.doorFoot + 0.02, B.doorFoot + 0.085, d, d + 0.022);
    stand(m, l.door, p, u0 + 0.075, u1 - 0.075, B.doorTop - 0.06, B.doorTop - 0.02, d, d + 0.022);
    for (const [v, h] of l.ribs) press(m, l.door, p, u0 + inset, u1 - inset, v - h, v - h * 0.45, v + h * 0.5, v + h, d, d + 0.03, 0.045);
    // the lock bar with its keepers and handle
    if (!railbox) {
      m.rod("bxRail", p.at(lock * 0.7, 1.12, d + 0.033), p.at(lock * 0.7, 4.2, d + 0.033), 0.015, 6);
      for (const v of [1.3, 2.1, 2.9, 3.7]) stand(m, "bxRail", p, lock * 0.7 - 0.045, lock * 0.7 + 0.045, v - 0.03, v + 0.03, d + 0.03, d + 0.048);
      m.rod("bxPipe", p.at(lock * 0.7, 1.72, d + 0.033), p.at(lock * 0.7 + Math.sign(lock) * 0.42, 1.82, d + 0.033), 0.015, 5);
    }
    // the hangers over the top, the rollers' housings at the foot
    for (const u of [u0 + 0.3, u1 - 0.3]) {
      stand(m, railbox ? "bxDoor" : "bxRail", p, u - 0.05, u + 0.05, B.doorTop - 0.16, B.doorTop + 0.02, d + 0.03, d + 0.045);
      stand(m, railbox ? "bxDoor" : "bxRail", p, u - 0.11, u + 0.11, B.doorFoot + 0.01, B.doorFoot + 0.13, d + 0.03, d + 0.045);
    }
  }
  if (railbox) {
    // the hasps and the starting bar on the door post's left edge
    for (const v of [2.98, 1.75, 1.33]) {
      stand(m, "bxTank", p, -1.74, -1.6, v - 0.075, v + 0.075, 0.09, d + 0.036);
      m.rod("bxTank", p.at(-1.67, v - 0.12, d + 0.03), p.at(-1.67, v + 0.12, d + 0.03), 0.018, 6);
    }
    m.rod(l.body, p.at(-2.27, 1.24, 0.14), p.at(-1.7, 1.33, 0.14), 0.02, 6);
    stand(m, l.body, p, -2.6, -2.5, 1.24, 1.37, 0.1, 0.15);
    // the routing board on the sheet left of the door, in its frame
    stand(m, "bxTank", p, -3.43, -2.78, 1.48, 1.9, 0, 0.02);
    stand(m, "bxBoard", p, -3.41, -2.8, 1.5, 1.88, 0.02, 0.032);
    // the white notices on the ribs' crests
    for (const [text, u, rib, h] of RB_DOOR) m.facets("bxWhite", line(text, u, l.ribs[rib]![0] - h * 0.5, h, h * 0.2, 0.74, h * 0.13).map(([a, b]) => p.at(a, b, d + 0.033)), p.to(0, 0, 1));
    m.facets("bxWhite", ringUV(-0.04, l.ribs[11]![0], 0.052, 0.55, 10).map(([a, b]) => p.at(a, b, d + 0.033)), p.to(0, 0, 1));
  } else for (const [text, rib] of [["CLOSE AND LOCK DOORS", 5], ["BEFORE MOVING CAR", 11]] as const) m.facets("bxWhite", centred(text, 1.35, l.ribs[rib]![0] - 0.027, 0.055, 0.012, 0.8).map(([a, b]) => p.at(a, b, d + 0.033)), p.to(0, 0, 1));
  // the top track under the chord, the bottom track on its brackets, the stops at their ends
  block(m, railbox ? "bxTank" : l.body, Math.min(s * t0, s * t1), Math.max(s * t0, s * t1), B.doorTop + 0.01, B.doorTop + 0.085, ...side(s, B.half + 0.11, B.half + d + 0.035));
  block(m, l.body, Math.min(s * t0, s * t1), Math.max(s * t0, s * t1), 0.975, 1.012, ...side(s, B.half + 0.04, B.half + d + 0.025));
  const n = Math.round((t1 - t0) / 0.48);
  for (let i = 0; i <= n; i++) {
    const u = t0 + 0.08 + ((t1 - t0 - 0.16) * i) / n;
    press(m, l.body, p, u - 0.05, u + 0.05, 0.935, 0.955, 0.976, 0.976, 0.05, d, 0.02);
  }
  for (const u of railbox ? [t1] : [t0, t1]) {
    stand(m, "bxTank", p, u - 0.07, u + 0.05, 1.012, 1.13, 0.05, d + 0.02);
    stand(m, "bxTank", p, u - 0.09, u + 0.07, B.doorTop - 0.02, B.doorTop + 0.075, 0.09, d + 0.042);
  }
}

/** The rungs at both ends of a side between the corner and the first post, the sill steps under them. */
function sideLadders(m: MeshBuilder, l: BoxcarLivery, s: number): void {
  const p = sidePlane(s), last = l.posts[l.posts.length - 1]!;
  for (const k of [-1, 1]) {
    for (const v of [1.11, 1.56, 2.04, 2.52]) {
      const [a, b] = [k * last, k * 7.8];
      m.rod("bxRail", p.at(a, v, 0.172), p.at(b, v, 0.172), 0.015, 6);
      for (const u of [a, b]) {
        m.rod("bxRail", p.at(u, v, 0.09), p.at(u, v, 0.168), 0.0145, 4, false);
      }
    }
    // a flat bar bent to a U, bolted to the body's edge
    const [a, b] = [k * 7.27, k * 7.66].sort((c, d) => c - d) as [number, number];
    for (const u of [a, b]) stand(m, "bxRail", p, u - 0.028, u + 0.028, 0.56, 1.06, 0.0, 0.03);
    for (const u of [a, b]) facet4(m, "bxRail", p.at(u - 0.028, 0.56, 0), p.at(u + 0.028, 0.56, 0), p.at(u + 0.028, 1.0, 0), p.at(u - 0.028, 1.0, 0), p.to(0, 0, -1));
    block(m, "bxRail", Math.min(s * (a - 0.028), s * (b + 0.028)), Math.max(s * (a - 0.028), s * (b + 0.028)), 0.52, 0.56, ...side(s, B.half - 0.035, B.half + 0.04));
  }
}

// ---------------------------------------------------------------------------
// The roof

/** The diagonal-panel roof: nine panels between standing seams, each with two cross ribs and a chevron, a plain sheet at each end. */
function roof(m: MeshBuilder, l: BoxcarLivery): void {
  roofShell(m, {
    y: (z) => B.ridge - ((B.ridge - B.eave) * Math.abs(z)) / B.roofHalf, half: B.roofHalf, breaks: [-B.roofHalf, 0, B.roofHalf],
    x0: -B.roofEnd, x1: B.roofEnd, wall: B.half, wall0: -B.body, wall1: B.body, sideDrop: 0.05, endDrop: 0.05, mat: l.roof, edge: l.roof, under: l.body,
  });
  const pitch = 1.62, R = ROOF_RUN;
  for (const s of [-1, 1]) {
    const p = roofPlane(s);
    for (let i = 0; i < 10; i++) stand(m, l.roof, p, (i - 4.5) * pitch - 0.022, (i - 4.5) * pitch + 0.022, 0.0, R - 0.002, 0, 0.032);
    for (let i = 0; i < 9; i++) {
      const x = (k: number): number => (i - 4.5 + k) * pitch;
      for (const k of [0.16, 0.84]) press(m, l.roof, p, x(k) - 0.055, x(k) + 0.055, 0.1, 0.17, R - 0.08, R - 0.01, 0, 0.027, 0.018);
      // the chevron: two low ridges meeting near the ridge
      const apex: [number, number] = [x(0.5), R - 0.2];
      for (const k of [-1, 1]) {
        const foot: [number, number] = [x(0.5 + k * 0.17), 0.25], w = 0.036;
        const top = p.at(apex[0], apex[1], 0.016), low = p.at(foot[0], foot[1], 0.016);
        const at = (q: readonly [number, number], j: number): Vec3 => p.at(q[0] + j * w, q[1], 0);
        for (const j of [-1, 1]) facet4(m, l.roof, at(foot, j), at(apex, j), top, low, p.to(j, 0, 0.5));
        m.facets(l.roof, [at(foot, -1), at(foot, 1), low], p.to(0, -1, 0.5));
      }
    }
  }
}

// ---------------------------------------------------------------------------
// The ends

function end(m: MeshBuilder, l: BoxcarLivery, e: number): void {
  const p = endPlane(e), d = 0.115;
  m.scope("corrugations", () => {
    const y0 = 1.07, y1 = 4.08, pitch = (y1 - y0) / l.endRibs;
    for (let i = 0; i < l.endRibs; i++) {
      // a broad pressed roll: a long slope up to its crest, a steep one under it, a flat valley between
      const b = y0 + i * pitch;
      press(m, l.body, p, -1.33, 1.33, b + pitch * 0.06, b + pitch * 0.3, b + pitch * 0.68, b + pitch * 0.94, 0, d, 0.12);
    }
  });
  m.scope("corners", () => {
    for (const s of [-1, 1]) block(m, l.body, Math.min(e * 7.72, e * 7.93), Math.max(e * 7.72, e * 7.93), B.floor - 0.01, B.chord0, ...side(s, 1.35, B.half + 0.105));
    // the gable's flanges over the ribs and along the floor
    stand(m, l.body, p, -1.35, 1.35, 4.1, 4.135, 0, 0.055);
  });
  m.scope("end sill", () => {
    block(m, l.body, Math.min(e * 7.8, e * B.sill), Math.max(e * 7.8, e * B.sill), 0.962, 1.05, -1.42, 1.42);
    block(m, "bxUnder", Math.min(e * 7.74, e * 7.9), Math.max(e * 7.74, e * 7.9), 0.83, 0.962, -1.38, 1.38);
    block(m, "bxUnder", Math.min(e * 7.76, e * 8.0), Math.max(e * 7.76, e * 8.0), 0.655, 1.045, -0.25, 0.25);
  });
  const number = l.endNumber, h = 0.105;
  m.facets(l.endInk, line(number, 1.22 - lineWidth(number, h, 0.8, 0.015), 4.17, h, 0.02, 0.8, 0.015, 2).map(([a, b]) => p.at(a, b, 0.003)), p.to(0, 0, 1));
  m.scope("platform", () => {
    // the crossing platform over the coupler, its brackets
    block(m, "bxGrate", Math.min(e * 7.94, e * 8.23), Math.max(e * 7.94, e * 8.23), 1.075, 1.1, -0.78, 0.78);
    for (let i = 0; i < 13; i++) for (const q of [8.0, 8.09, 8.18]) m.facets("bxUnder", rectUV(-0.72 + i * 0.12 - 0.035, -0.72 + i * 0.12 + 0.035, q - 0.02, q + 0.02).map(([z, x]): Vec3 => [e * x, 1.103, z]), [0, 1, 0]);
    for (const z of [-0.6, 0.6]) m.slab("bxUnder", [[e * 7.94, 0.9, z - 0.02], [e * 7.94, 1.075, z - 0.02], [e * 8.2, 1.075, z - 0.02], [e * 8.2, 1.05, z - 0.02]], [0, 0, 0.04]);
  });
  m.scope("ladder", () => {
    // at the right corner, seen from the end: two stiles from the platform up, four rungs; short holds at the left corner
    const [a, b] = [0.92, 1.3], off = d + 0.1;
    for (const u of [a, b]) {
      stand(m, "bxRail", p, u - 0.018, u + 0.018, 1.0, 2.62, off - 0.012, off + 0.018);
      facet4(m, "bxRail", p.at(u - 0.018, 1.0, off - 0.012), p.at(u + 0.018, 1.0, off - 0.012), p.at(u + 0.018, 2.62, off - 0.012), p.at(u - 0.018, 2.62, off - 0.012), p.to(0, 0, -1));
      for (const v of [1.02, 2.58]) m.rod("bxRail", p.at(u, v, 0.03), p.at(u, v, off), 0.014, 4, false);
    }
    for (const v of [1.11, 1.56, 2.04, 2.52]) {
      m.rod("bxRail", p.at(a, v, off), p.at(b, v, off), 0.013, 6, false);
      rail(m, "bxRail", p, [[-1.41, v], [-1.02, v]], 0.03, off, 0.013);
    }
    // the long hold across the end over the platform
    rail(m, "bxRail", p, [[-1.42, 2.74], [1.34, 2.74]], 0.05, off, 0.014);
    for (const u of [-0.5, 0.45]) m.rod("bxRail", p.at(u, 2.74, 0.05), p.at(u, 2.74, off), 0.012, 4, false);
  });
  // the routing board by the ladder
  stand(m, "bxTack", p, 0.3, 0.74, 1.62, 2.02, 0.05, d + 0.045);
  m.facets("bxWhite", rectUV(0.4, 0.55, 1.74, 1.93).map(([a, b]) => p.at(a, b, d + 0.049)), p.to(0, 0, 1));
  if (e < 0)
    m.scope("hand brake", () => {
      // the B end: the housing left of the middle, its spoked wheel standing off it, the chain's rod down to the gear
      const [u, v] = [-0.72, 2.05], x = -(B.body + 0.36), z = u;
      stand(m, l.body, p, u - 0.16, u + 0.16, v - 0.27, v + 0.2, 0.05, 0.27);
      press(m, l.body, p, u - 0.13, u + 0.13, v - 0.2, v - 0.1, v + 0.1, v + 0.15, 0.27, 0.32, 0.06);
      m.tube(l.body, "x", z, v, 0.28, 0.245, x - 0.015, x + 0.015, 18);
      for (let i = 0; i < 5; i++) {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / 5;
        m.rod(l.body, [x, v + 0.03 * Math.sin(a), z + 0.03 * Math.cos(a)], [x, v + 0.255 * Math.sin(a), z + 0.255 * Math.cos(a)], 0.013, 5, false);
      }
      m.rod(l.body, [-(B.body + 0.3), v, z], [x - 0.03, v, z], 0.042, 8);
      m.rod("bxPipe", p.at(u + 0.08, v - 0.25, 0.2), p.at(u + 0.08, 0.72, 0.2), 0.014, 5);
      // the brake pipe's retaining valve and its pipe
      stand(m, "bxTank", p, -0.34, -0.22, 1.7, 1.86, 0.05, d + 0.07);
      m.rod("bxPipe", p.at(-0.28, 1.7, d + 0.02), p.at(-0.28, 1.06, d + 0.02), 0.01, 4, false);
    });
}

// ---------------------------------------------------------------------------

export function boxcar(params?: ParamValues): MeshBuilder {
  const livery = resolveParams(BOXCAR_PARAMS, params).livery!;
  const l = LIVERIES[livery]!, railbox = livery === "railbox";
  const m = new MeshBuilder({ ...COMMON, ...l.palette });
  m.scope("underframe", () => boxcarUnderframe(m, { floor: B.floor, low: 0.62, centre: B.centre, end: 7.9, half: B.half - 0.02, sill: l.sill[0]![1] }));
  m.scope("body", () => {
    const sec: Array<[number, number]> = [[-B.half, B.floor], [B.half, B.floor], [B.half, 4.445], [0, 4.57], [-B.half, 4.445]];
    m.scope("shell", () => m.sweep(l.body, "x", sec, -B.body, sec, B.body));
    m.scope("roof", () => roof(m, l));
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("side sill", () => sideSill(m, l, s));
        m.scope("posts", () => posts(m, l, s));
        block(m, l.body, -7.92, 7.92, B.chord0, B.chord1, ...side(s, B.half - 0.05, B.half + 0.115));
        m.scope("door", () => doors(m, l, s, railbox));
        m.scope("lettering", () => lettering(m, l, s));
        m.scope("ladders", () => sideLadders(m, l, s));
      });
    for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => end(m, l, e));
  });
  m.scope("trucks", () => {
    m.scope("front truck", () => m.bogie(() => boxcarTruck(m, B.centre)));
    m.scope("rear truck", () => m.bogie(() => boxcarTruck(m, -B.centre)));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front coupler" : "rear coupler", () => boxcarCoupler(m, e, 8.0, BOXCAR_LENGTH / 2, B.coupler));
  return m;
}

/** The distant model: the body with its side sill and bare roof, the doors, the ends' dark ladders left out. */
export function boxcarLod(params?: ParamValues): MeshBuilder {
  const l = LIVERIES[resolveParams(BOXCAR_PARAMS, params).livery!]!;
  const w = B.half + 0.09;
  const body: UnitBody = {
    y0: B.floor, hw: [[B.floor, w], [B.eave, w], [B.ridge, 0.1]], side: [[B.floor, B.eave, l.body], [B.eave, B.ridge, l.roof]], roof: l.roof,
    front: { tip: [[B.floor, B.body + 0.08]] }, rear: { tip: [[B.floor, -B.body - 0.08]] },
    windows: l.door === l.body ? [] : l.leaves.map(([u0, u1]) => ({ u: [u0, u1] as const, y: [B.doorFoot, B.doorTop] as const, mat: l.door })),
  };
  // the side sill hanging under the body, its ends rising to the trucks
  const sill: LodPart = {
    draw: (m) => m.scope("side sill", () => {
      const [, flat, rise] = l.sill;
      for (const s of [-1, 1]) lodPolygon(m, l.body, [[-rise![0], B.floor, s * w], [-flat![0], flat![1], s * w], [flat![0], flat![1], s * w], [rise![0], B.floor, s * w]], [0, 0, s]);
    }),
  };
  const parts: LodPart[] = [sill, ...bogieParts([[B.centre, 1.28], [-B.centre, 1.28]], B.floor)];
  return fitUnit({ palette: { ...COMMON, ...l.palette }, bodies: [body], parts }, 100);
}
