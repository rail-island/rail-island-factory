// The engine of the BBO 214 as the preserved 12.10 stands: the wide smokebox door set 0.9 m
// behind the front edges of the tall deflectors, whose tops bend in; the sloping front apron with
// its step openings, the hooded lamps and their hoops; the long casing over the domes; the pipes,
// ladder, pumps and drum along the boiler; the cab that carries on the boiler's round; and the
// heavy red rods under the big return crank, link and hanging lever.
//
// Measured with one set of points and three cameras fitted together (12.10 in 1980, 2002 and 2007,
// assets/bbo-214/SOURCES.md; scale from the 22.58 m over the buffers and the 1.94 m drivers, most
// points within 4 px): axles at 1.57, 4.52, 6.61, 8.71, 10.80, 12.39 and 14.53 m; deflectors 1.55
// to 4.13 m, bent in from 3.50 to 3.83 m; smokebox from 2.42 m, 2.1 m across, centre 3.46 m; running
// board 2.33 m; casing 5.95 to 13.5 m, top 4.64 m; cylinder 2.55 to 3.66 m; cab 13.5 to 15.15 m.
//
// Every length is in metres along the engine from its front buffer heads, y up from the rail top,
// z across: +z the right side (the one with the drum), -z the left (ladder and pumps).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { bar, type RodName } from "./steamGear.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { annulus, disc, sidePlate, turned, tyreBack } from "./deSteam01Parts.ts";
import { PALETTE, doorNumber, drawGear, hoodedLamp, innerDrawGear, rivets, sideNumber, sidePlates } from "./atBbo214Parts.ts";

const END = 16.13;
const XC = END / 2;
const LEAD = 1.57;
const COUPLED = [4.52, 6.613, 8.706, 10.799];
const TRAIL = [12.39, 14.53];
/** Boiler centre, the smokebox's, barrel's and firebox's radii; the running board's top and half width. */
const BY = 3.46, SR = 1.05, BR = 1.0, FR = 1.12;
const RB = 2.33, HALF = 1.47;
const SMOKE0 = 2.42, FIREBOX = 11.3;
const CAB0 = 13.5, CAB1 = 15.15, ROOF1 = 15.92;
const N = 24;
/** The deflectors: plane, ends, the fold, the top. */
const DZ = 1.49, D0 = 1.55, D1 = 4.13, FOLD = 3.5, DTOP = 3.83, DTZ = 1.365;
/** The apron's slope from the platform up to the running board. */
const SLOPE: readonly [Pt, Pt] = [[1.05, 1.27], [2.16, RB]];
const slopeY = (x: number): number => SLOPE[0][1] + ((x - SLOPE[0][0]) / (SLOPE[1][0] - SLOPE[0][0])) * (SLOPE[1][1] - SLOPE[0][1]);
const slopeX = (y: number): number => SLOPE[0][0] + ((y - SLOPE[0][1]) / (SLOPE[1][1] - SLOPE[0][1])) * (SLOPE[1][0] - SLOPE[0][0]);

/** The cab's right half section: upright to the sill, then leaning in with the boiler's round. */
const CAB_HALF: Pt[] = [[1.46, 1.83], [1.47, 3.07], [1.3, 3.72], [1.12, 4.0], [0.86, 4.24], [0.6, 4.41], [0, 4.5]];

/** A pipe through the points (source x, y, z): thin ones four-sided, only the thick ones closed at their ends. */
function pipe(t: Steam, material: string, pts: ReadonlyArray<readonly [number, number, number]>, r: number): void {
  const n = r < 0.022 ? 3 : r < 0.034 ? 4 : r < 0.05 ? 5 : 6;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    t.m.rod(material, [t.X(a[0]), a[1], a[2]], [t.X(b[0]), b[1], b[2]], r, n, r >= 0.034 && (i === 0 || i + 2 === pts.length));
  }
}

/** A flat rectangle (x, y) on side s at z, for paint and slots. */
const patch = (t: Steam, material: string, s: number, x0: number, x1: number, y0: number, y1: number, z: number): void =>
  t.m.facets(material, quad([t.X(x0), y0, s * z], [t.X(x1), y0, s * z], [t.X(x1), y1, s * z], [t.X(x0), y1, s * z]), [0, 0, s]);

const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];

function deflectors(t: Steam): void {
  const m = t.m;
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      // the plate standing on the running board, its foot cut along the apron's slope
      const foot = slopeY(D0) + 0.02;
      sidePlates(t, "sheet", s, [[[D0, foot], [slopeX(RB), RB + 0.02], [D1, RB + 0.02], [D1, FOLD], [D0, FOLD]]], DZ - 0.022, DZ);
      // its top bent in, the front corner cut away
      const P = (x: number, y: number, z: number): Vec3 => [t.X(x), y, s * z];
      const tilt = Math.atan2(DZ - DTZ, DTOP - FOLD);
      const [ny, nz] = [Math.sin(tilt), Math.cos(tilt)];
      m.slab("sheet", [P(D0, FOLD, DZ), P(D1, FOLD, DZ), P(D1 - 0.06, DTOP, DTZ), P(1.95, DTOP, DTZ)], [0, -ny * 0.022, -s * nz * 0.022]);
      // the rivets along its foot, the joint, the stiffening edge inside
      rivets(t, [2.2, RB + 0.06, s * DZ], [D1 - 0.05, RB + 0.06, s * DZ], [0, 0, s], 0.095);
      for (const x of [2.55, 3.7]) rivets(t, [x, RB + 0.2, s * DZ], [x, FOLD - 0.06, s * DZ], [0, 0, s], 0.3);
      for (const y of [2.95]) t.sideBox("seam", s, D0 + 0.05, D1 - 0.05, y, y + 0.035, DZ - 0.07, DZ - 0.02);
      for (const x of [2.5, 3.8]) {
        t.sideBox("seam", s, x - 0.02, x + 0.02, RB, FOLD - 0.02, DZ - 0.075, DZ - 0.021);
        // the stays from the smokebox
        pipe(t, "black", [[x, 4.16, s * 0.78], [x, DTOP - 0.05, s * (DTZ - 0.01)]], 0.02);
      }
      // the bright grip standing ahead of the front edge, and the long rail inside the plate
      pipe(t, "rail", [[D0 + 0.03, 3.14, s * (DZ - 0.012)], [D0 - 0.1, 3.1, s * (DZ - 0.012)], [D0 - 0.13, 3.02, s * (DZ - 0.012)], [D0 - 0.13, 2.4, s * (DZ - 0.012)], [D0 - 0.1, 2.34, s * (DZ - 0.012)], [D0 + 0.03, 2.33, s * (DZ - 0.012)]], 0.02);
      pipe(t, "rail", [[D0 + 0.02, 3.06, s * 1.42], [2.3, 3.46, s * 1.4]], 0.02);
    }
  });
}

function front(t: Steam): void {
  const m = t.m;
  m.scope("front apron", () => {
    for (const s of [-1, 1]) {
      // each wing: a plate sloping up from the platform to the running board, 0.7 m wide
      const [z0, z1] = [0.75, HALF - 0.01];
      const L = Math.hypot(SLOPE[1][0] - SLOPE[0][0], SLOPE[1][1] - SLOPE[0][1]);
      const [ux, uy] = [(SLOPE[1][0] - SLOPE[0][0]) / L, (SLOPE[1][1] - SLOPE[0][1]) / L];
      const n: Vec3 = [uy, ux, 0];
      const at = (k: number, z: number, d = 0): Vec3 => [t.X(SLOPE[0][0] + ux * k) + n[0] * d, SLOPE[0][1] + uy * k + n[1] * d, s * z];
      m.slab("sheet", [at(0, z0), at(0, z1), at(L, z1), at(L, z0)], [-n[0] * 0.03, -n[1] * 0.03, 0]);
      // its two step openings, a tread in the foot of each
      for (const [k0, k1, a, b] of [[0.42, 0.79, 0.84, 1.36], [1.03, 1.36, 0.98, 1.36]] as const) {
        m.facets("dark", quad(at(k0, a, 0.004), at(k0, b, 0.004), at(k1, b, 0.004), at(k1, a, 0.004)), n);
        m.facets("seam", quad(at(k0, a, 0.008), at(k0, b, 0.008), at(k0 + 0.1, b, 0.008), at(k0 + 0.1, a, 0.008)), n);
        m.facets("edge", quad(at(k1, a, 0.008), at(k1, b, 0.008), at(k1 + 0.02, b, 0.008), at(k1 + 0.02, a, 0.008)), n);
      }
      // the cheek down to the platform along its inner edge
      sidePlate(t, "black", s, [[SLOPE[0][0], 1.24], [2.16, 1.24], [2.16, RB - 0.03], [SLOPE[0][0] + 0.02, 1.27]], z0 + 0.006, z0 + 0.03);
      // the outer skirt under the slope, widening into the sheet over the valve chest
      sidePlates(t, "sheet", s, [
        [[1.05, 1.16], [1.15, 1.15], [2.12, 1.84], [2.12, RB - 0.04], [1.05, 1.25]],
        [[2.12, 1.4], [3.6, 1.4], [3.6, RB - 0.04], [2.12, RB - 0.04]],
      ], HALF - 0.045, HALF - 0.02);
      t.sideBox("seam", s, 2.13, 2.16, 1.42, RB - 0.06, HALF - 0.022, HALF - 0.012);
      rivets(t, [2.25, 2.18, s * (HALF - 0.02)], [3.5, 2.18, s * (HALF - 0.02)], [0, 0, s], 0.25);
      // the box's walls ahead and behind, up to the board
      t.sideBox("black", s, 2.14, 2.2, 1.42, RB - 0.05, 0.75, HALF - 0.05);
      t.sideBox("black", s, 3.52, 3.58, 1.42, RB - 0.05, 0.7, HALF - 0.05);
    }
    // between the wings: the riveted wall under the smokebox, the slope below it and the box step
    t.box("sheet", 2.04, 2.12, 1.24, RB, -0.73, 0.73);
    rivets(t, [2.04, RB - 0.06, -0.68], [2.04, RB - 0.06, 0.68], [1, 0, 0], 0.11);
    rivets(t, [2.04, 1.93, -0.68], [2.04, 1.93, 0.68], [1, 0, 0], 0.17);
    for (const z of [-0.42, 0.42]) { t.box("black", 1.99, 2.04, 2.08, 2.26, z - 0.03, z + 0.03); t.box("edge", 1.97, 2.0, 2.14, 2.18, z - 0.07, z + 0.07); }
    const q: Ring = ([[1.12, 1.27], [1.12, 1.6], [1.5, 1.68], [2.05, 1.86], [2.05, 1.27]] as Pt[]).map(([x, y]) => [t.X(x), y]);
    m.sweep("black", "z", q, -0.74, q, 0.74);
    t.box("seam", 1.1, 1.52, 1.655, 1.69, -0.5, 0.5);
    t.box("edge", 1.095, 1.12, 1.56, 1.6, -0.74, 0.74);
    // the platform behind the beam
    t.box("sheet", 0.6, 1.14, 1.235, 1.268, -1.064, 1.064);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.81;
      hoodedLamp(t, 1, 0.68, 1.61, z, 1.266);
      // the bright hoop over it, its legs drawn in at the foot
      const pts: Array<[number, number, number]> = [[0.7, 1.27, z - 0.27], [0.7, 1.45, z - 0.27], [0.7, 1.54, z - 0.33]];
      for (let k = 0; k <= 6; k++) pts.push([0.7, 1.78 + 0.32 * Math.sin((k * Math.PI) / 6), z - 0.33 * Math.cos((k * Math.PI) / 6)]);
      pts.push([0.7, 1.54, z + 0.33], [0.7, 1.45, z + 0.27], [0.7, 1.27, z + 0.27]);
      pipe(t, "rail", pts, 0.021);
    }
  });
  m.scope("front steps", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 0.88, 0.93, 0.51, 1.24, 1.0, 1.05);
      for (const y of [0.5, 0.88]) t.sideBox("seam", s, 0.76, 1.08, y, y + 0.03, 1.0, 1.32);
      sidePlate(t, "black", s, [[0.88, 0.53], [0.93, 0.53], [0.93, 0.75], [0.88, 0.75]], 1.05, 1.12);
    }
  });
}

function smokebox(t: Steam): void {
  const m = t.m;
  m.scope("smokebox", () => {
    turned(t, "smokebox", [[SMOKE0, SR - 0.02], [SMOKE0 + 0.02, SR], [5.0, SR], [5.02, BR]], 0, BY, N, [false, false]);
    annulus(t, "smokebox", SMOKE0, 0, BY, SR - 0.02, 0.8, N, 1);
    // the riveted joint ahead of the barrel, and the rivets round the front edge
    turned(t, "seam", [[4.88, SR + 0.008], [4.98, SR + 0.008]], 0, BY, N, [false, false]);
    for (let k = 0; k < 24; k++) {
      const a = ((k + 0.5) * Math.PI) / 12;
      if (Math.sin(a) < -0.8) continue;
      const c = (r: number, d: number): Vec3 => [t.X(SMOKE0 - 0.004), BY + r * Math.sin(a + d), r * Math.cos(a + d)];
      m.facets("rivet", [c(0.985, 0), c(1.0, 0.014), c(1.015, 0), c(0.985, 0), c(1.015, 0), c(1.0, -0.014)], [1, 0, 0]);
    }
  });
  m.scope("smokebox door", () => {
    // the wide pressed door: its rounded rim, then a shallow dome nearly flat in the middle
    turned(t, "door", [[2.2, 0.42], [2.24, 0.69], [2.33, 0.86], [SMOKE0, 0.89]], 0, BY, N, [true, false]);
    // the clamps round the rim
    for (let k = 0; k < 10; k++) {
      const a = Math.PI / 2 + (k * Math.PI) / 5;
      const u: Pt = [Math.cos(a), Math.sin(a)], v: Pt = [-u[1], u[0]];
      const at = (r: number, w: number, x: number): Vec3 => [t.X(x), BY + u[1] * r + v[1] * w, u[0] * r + v[0] * w];
      m.slab("seam", [at(0.8, -0.028, 2.27), at(0.985, -0.028, 2.33), at(0.985, 0.028, 2.33), at(0.8, 0.028, 2.27)], [-0.05, 0, 0]);
      m.rod("edge", at(0.92, -0.075, 2.28), at(0.92, 0.075, 2.28), 0.024, 4, false);
    }
    // the two heavy hinges on the engine's left
    for (const y of [BY + 0.47, BY - 0.26]) {
      m.slab("seam", [[t.X(2.29), y - 0.05, -1.0], [t.X(2.29), y + 0.05, -1.0], [t.X(2.23), y + 0.05, -0.74], [t.X(2.23), y - 0.05, -0.74]], [-0.07, 0, 0]);
      t.box("black", 2.3, SMOKE0 + 0.01, y - 0.08, y + 0.08, -1.03, -0.94);
    }
    pipe(t, "edge", [[2.31, BY - 0.36, -0.985], [2.31, BY + 0.56, -0.985]], 0.022);
    // the small irons over the number, and the crescent sill under the door
    for (const z of [-0.17, 0.17]) for (const y of [3.7, 3.84]) m.facets("dark", quad([t.X(2.196), y, z - 0.014], [t.X(2.196), y, z + 0.014], [t.X(2.196), y + 0.05, z + 0.014], [t.X(2.196), y + 0.05, z - 0.014]), [1, 0, 0]);
    for (const [a, b] of [[-0.61, -0.32], [-0.32, 0], [0, 0.32], [0.32, 0.61]] as const) {
      const y = (z: number): number => BY - Math.sqrt(0.97 * 0.97 - z * z);
      m.slab("seam", [[t.X(2.32), y(a) - 0.035, a], [t.X(2.32), y(b) - 0.035, b], [t.X(2.32), y(b) + 0.02, b], [t.X(2.32), y(a) + 0.02, a]], [-0.1, 0, 0]);
    }
  });
  doorNumber(t, 2.2, 3.4, 0.13);
  m.scope("smokebox saddle", () => {
    t.box("black", 2.35, 5.4, 1.7, 2.75, -0.62, 0.62);
    // the box and valve on the board beside it, right of the door
    t.box("black", 2.25, 2.62, RB, 2.62, 0.82, 1.18);
    t.box("black", 2.32, 2.5, 2.62, 2.7, 0.92, 1.05);
  });
  m.scope("chimney", () => {
    const x = 3.84;
    m.emit("smoke", [t.X(x), 4.66, 0], 0.27);
    const st: Pt[] = [[4.36, 0.4], [4.5, 0.315], [4.58, 0.315], [4.595, 0.35], [4.66, 0.345]];
    const ring = (r: number): Ring => ngon(16, r, 0, t.X(x), 0);
    for (let i = 0; i + 1 < st.length; i++) m.loft("smokebox", ring(st[i]![1]), st[i]![0], ring(st[i + 1]![1]), st[i + 1]![0], false);
    const [a, b] = [ring(0.345), ring(0.28)];
    for (let k = 0; k < 16; k++) {
      const j = (k + 1) % 16;
      const P = (p: readonly number[], y: number): Vec3 => [p[0]!, y, p[1]!];
      m.facets("edge", quad(P(a[k]!, 4.66), P(a[j]!, 4.66), P(b[j]!, 4.66), P(b[k]!, 4.66)), [0, 1, 0]);
      m.facets("dark", quad(P(b[k]!, 4.66), P(b[j]!, 4.66), P(b[j]!, 4.55), P(b[k]!, 4.55)), [t.X(x) - (b[k]![0] + b[j]![0]) / 2, 0, -(b[k]![1] + b[j]![1]) / 2]);
    }
    m.cap("dark", b, 4.55);
  });
}

/** Half the boiler's width at height y for a radius. */
const roundZ = (r: number, y: number): number => Math.sqrt(Math.max(0, r * r - (y - BY) ** 2));

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => {
    // the barrel, widening from the third ring to the firebox
    turned(t, "paint", [[5.02, BR], [8.9, BR], [10.7, FR - 0.02], [FIREBOX, FR - 0.02]], 0, BY, N, [false, false]);
    const top: Pt[] = Array.from({ length: 8 }, (_, i): Pt => { const a = (i / 7) * (Math.PI / 2); return [FR * Math.cos(a), BY + FR * Math.sin(a)]; });
    t.section("paint", FIREBOX, CAB0 + 0.02, mirrored([[FR + 0.01, RB - 0.03], ...top.map(([z, y]): Pt => [z, Math.min(y, 4.5)])]));
    // the lagging sheet over the firebox's side, its joints
    for (const s of [-1, 1]) {
      t.sideBox("sheet", s, FIREBOX - 0.02, CAB0, RB, 3.13, 1.05, FR + 0.035);
      t.sideBox("seam", s, 12.35, 12.38, RB + 0.02, 3.12, FR + 0.02, FR + 0.042);
      t.sideBox("seam", s, FIREBOX - 0.03, CAB0, 3.11, 3.145, FR, FR + 0.05);
    }
    for (const [x, r] of [[6.55, BR], [8.88, BR], [10.72, FR - 0.02]] as const) turned(t, "seam", [[x, r + 0.01], [x + 0.05, r + 0.01]], 0, BY, N, [false, false]);
  });
  m.scope("casing", () => {
    // the long flat casing over the domes, its front falling to a point on the boiler's top
    const zc = 0.6, y1 = 4.64, y0 = 4.18;
    t.box("sheet", 5.95, 10.98, y0, y1, -zc, zc);
    t.box("sheet", 11.02, CAB0 - 0.02, y0, y1 - 0.015, -zc, zc);
    t.box("dark", 10.97, 11.03, y0 + 0.01, y1 - 0.03, -zc + 0.02, zc - 0.02);
    const [a, b, c]: Vec3[] = [[t.X(5.95), y1, -zc], [t.X(5.95), y1, zc], [t.X(4.98), 4.47, 0]];
    const [d, e]: Vec3[] = [[t.X(5.42), 4.22, -zc], [t.X(5.42), 4.22, zc]];
    m.facets("roof", [a!, b!, c!], [0.3, 1, 0]);
    m.facets("sheet", [a!, c!, d!], [0.5, 0.6, -0.7]);
    m.facets("sheet", [b!, c!, e!], [0.5, 0.6, 0.7]);
    for (const s of [-1, 1]) {
      const P = (x: number, y: number): Vec3 => [t.X(x), y, s * zc];
      m.facets("sheet", [P(5.95, y1), P(5.42, 4.22), P(5.95, 4.18)], [0, 0, s]);
      // the angle along its foot, the turned top edge
      t.sideBox("seam", s, 5.6, CAB0 - 0.02, 4.3, 4.325, zc, zc + 0.05);
      t.sideBox("edge", s, 5.97, CAB0 - 0.02, y1 - 0.03, y1 + 0.008, zc - 0.02, zc + 0.012);
      for (const x of [7.0, 8.4, 9.8, 12.3]) patch(t, "seam", s, x, x + 0.03, 4.33, y1 - 0.03, zc + 0.005);
      // the washout plugs along the firebox's shoulder
      for (const x of [11.7, 12.5]) t.sideBox("seam", s, x, x + 0.11, 4.12, 4.22, 0.8, 0.94);
    }
    // the grating in its right side
    t.sideBox("edge", 1, 8.55, 9.1, 4.38, 4.58, zc, zc + 0.014);
    for (let i = 0; i < 4; i++) patch(t, "dark", 1, 8.57, 9.08, 4.4 + i * 0.045, 4.422 + i * 0.045, zc + 0.018);
    // dome lids flush in its top, the safety valves between them
    for (const x of [7.2, 9.9]) t.box("seam", x - 0.45, x + 0.45, y1 - 0.01, y1 + 0.012, -0.4, 0.4);
    for (const z of [-0.14, 0.14]) t.cylY("edge", 11.45, z, y1 - 0.03, y1 + 0.045, 0.07, 8);
  });
  // the upper handrails: the left one higher, both over the smokebox to the cab
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const y = s > 0 ? 3.92 : 4.2;
      const z = (r: number): number => roundZ(r + 0.075, y);
      pipe(t, "rail", [[s > 0 ? 4.5 : 4.2, y, s * z(SR)], [5.6, y, s * z(SR)], [9.0, y, s * z(BR + 0.03)], [10.8, y, s * z(FR)], [CAB0 - 0.02, y, s * z(FR)]], 0.017);
      for (const x of [4.6, 6.6, 8.3, 10.4, 12.2]) { const r = x < 5 ? SR : x < 9 ? BR : FR - 0.04; m.rod("steel", [t.X(x), y, s * roundZ(r - 0.03, y)], [t.X(x), y, s * roundZ(r + 0.09, y)], 0.022, 3, false); }
    }
  });
}

/** The fittings on the right side: the drum, the box behind the deflector, the feed valve's pipes, the bright steam pipes. */
function rightSide(t: Steam): void {
  const m = t.m;
  m.scope("reservoir drum", () => {
    turned(t, "sheet", [[7.08, 0.09], [7.12, 0.14], [7.2, 0.165], [11.0, 0.165], [11.06, 0.12]], 1.25, 2.5, 12);
    turned(t, "paint", [[6.86, 0.1], [6.92, 0.17], [11.05, 0.17]], 1.08, 2.62, 8);
    for (const x of [7.7, 10.4]) { turned(t, "seam", [[x, 0.172], [x + 0.05, 0.172]], 1.25, 2.5, 12, [false, false]); t.sideBox("black", 1, x - 0.02, x + 0.07, RB - 0.01, 2.4, 1.05, 1.42); }
    pipe(t, "steel", [[7.1, 2.52, 1.2], [6.8, 2.56, 1.25], [6.6, 2.46, 1.3], [6.55, RB - 0.1, 1.3]], 0.03);
  });
  m.scope("tool box", () => {
    const q: Pt[] = [[0.95, RB], [1.41, RB], [1.41, 2.84], [1.35, 2.93], [0.95, 2.93]];
    t.section("sheet", 4.5, 5.72, q);
    t.section("seam", 4.48, 4.53, q.map(([z, y]): Pt => [z + 0.01, y + 0.01]));
    t.sideBox("seam", 1, 4.6, 5.64, 2.76, 2.78, 1.4, 1.418);
    for (const x of [4.85, 5.35]) t.sideBox("edge", 1, x, x + 0.05, 2.7, 2.84, 1.405, 1.425);
  });
  m.scope("feed valve", () => {
    // the valve cluster on the boiler's shoulder under its plate, four pipes spreading down from it
    m.slab("sheet", [[t.X(6.1), 4.6, 0.63], [t.X(6.75), 4.6, 0.63], [t.X(6.65), 4.1, 0.93], [t.X(6.2), 4.1, 0.93]], [0, -0.03, -0.03]);
    t.box("black", 6.15, 6.75, 4.02, 4.14, 0.78, 1.02);
    for (const [x, y] of [[6.25, 4.16], [6.45, 4.12], [6.65, 4.16]] as const) { turned(t, "seam", [[x - 0.07, 0.06], [x + 0.07, 0.06]], 1.0, y, 6); t.cylZ("edge", x, y, 0.95, 1.1, 0.035, 4); }
    pipe(t, "black", [[6.6, 4.08, 1.0], [7.05, 3.8, 1.09], [7.5, 3.45, 1.12]], 0.035);
    pipe(t, "edge", [[6.5, 4.06, 1.0], [6.62, 3.6, 1.12], [6.82, 2.98, 1.1]], 0.026);
    pipe(t, "edge", [[6.35, 4.05, 1.0], [5.9, 3.55, 1.13], [5.4, 2.98, 1.12]], 0.034);
    pipe(t, "edge", [[6.25, 4.08, 1.0], [5.4, 3.4, 1.16], [4.6, 2.7, 1.14], [4.3, 2.5, 1.12]], 0.034);
    for (const [x, y] of [[5.75, 3.4], [5.5, 3.46]] as const) t.box("seam", x - 0.06, x + 0.06, y - 0.06, y + 0.06, 1.09, 1.2);
  });
  m.scope("steam pipes", () => {
    // from the cab along the firebox, up in a jog and on to the smokebox
    pipe(t, "rail", [[CAB0 - 0.02, 3.03, 1.24], [8.93, 3.07, 1.24], [8.85, 3.12, 1.24], [8.82, 3.46, 1.22]], 0.034);
    turned(t, "rail", [[8.72, 0.06], [8.95, 0.06]], 1.22, 3.48, 8);
    pipe(t, "rail", [[9.08, 3.07, 1.23], [9.1, 3.45, 1.2], [9.24, 3.9, 1.1], [9.25, 3.98, 0.95]], 0.045);
    pipe(t, "steel", [[8.75, 3.32, 1.21], [4.2, 3.33, 1.2]], 0.03);
    for (const x of [8.1, 5.05]) turned(t, "steel", [[x, 0.045], [x + 0.1, 0.045]], 1.21, 3.325, 8);
    pipe(t, "black", [[CAB0 - 0.02, 2.79, 1.29], [5.72, 2.8, 1.29]], 0.028);
    for (const x of [12.6, 10.3, 8.2, 6.4]) t.sideBox("seam", 1, x, x + 0.04, 2.74, 2.86, 1.0, 1.31);
    t.box("steel", 10.1, 10.25, 2.86, 3.02, 1.17, 1.3);
    // the pipe under the board to the injector
    pipe(t, "steel", [[12.7, 1.87, 1.2], [11.35, 1.84, 1.2]], 0.045);
  });
}

/** The left side: the ladder, the sand pipes, the feed pump, lubricator boxes and the big air pump with its looped pipe. */
function leftSide(t: Steam): void {
  const m = t.m;
  m.scope("ladder", () => {
    const P = (x: number, k: number): [number, number, number] => [x, RB + k * 1.75, -1.36 + k * 0.42];
    for (const x of [6.08, 6.86]) { pipe(t, "black", [P(x, 0), P(x, 1)], 0.033); pipe(t, "black", [P(x, 1), [x, 4.36, -0.62]], 0.033); }
    for (let i = 1; i < 7; i++) t.box("black", 6.08, 6.86, P(0, i / 7)[1] - 0.012, P(0, i / 7)[1] + 0.012, P(0, i / 7)[2] - 0.035, P(0, i / 7)[2] + 0.035);
    m.slab("sheet", [[t.X(5.9), 4.6, -0.63], [t.X(6.45), 4.6, -0.63], [t.X(6.75), 4.14, -0.9], [t.X(6.05), 4.14, -0.9]], [0, -0.03, 0.03]);
  });
  m.scope("feed valve", () => {
    t.box("black", 5.3, 6.9, 3.8, 3.9, -1.09, -0.92);
    for (const x of [5.4, 5.62, 6.35, 6.85, 7.1]) { t.cylZ("seam", x, 3.86, -1.16, -0.95, 0.06, 6); }
    pipe(t, "seam", [[5.4, 3.92, -1.08], [5.0, 3.86, -1.12], [4.6, 3.6, -1.16], [4.2, 3.55, -1.15]], 0.026);
    // the pair of bright pipes slanting down behind the deflector
    pipe(t, "rail", [[6.3, 3.82, -1.12], [5.4, 3.3, -1.18], [4.4, 2.76, -1.22], [4.1, 2.62, -1.22]], 0.023);
    pipe(t, "rail", [[6.42, 3.8, -1.13], [5.6, 3.15, -1.2], [4.75, 2.55, -1.24], [4.55, 2.4, -1.24]], 0.023);
    pipe(t, "rail", [[6.3, 3.9, -1.1], [8.9, 3.88, -1.12], [CAB0 - 0.02, 3.83, -1.21]], 0.026);
    pipe(t, "black", [[7.0, 3.82, -1.1], [7.6, 3.3, -1.12], [8.4, 2.7, -1.12]], 0.036);
  });
  m.scope("turret valve", () => {
    // the small valve standing on the smokebox's rear shoulder
    t.cylY("black", 4.62, -0.42, 4.36, 4.5, 0.07, 7);
    t.cylY("seam", 4.62, -0.42, 4.5, 4.64, 0.045, 6);
    t.box("black", 4.56, 4.68, 4.53, 4.58, -0.52, -0.32);
  });
  m.scope("feed pump", () => {
    // the horizontal pump on the board and its pipes ahead
    turned(t, "sheet", [[5.32, 0.08], [5.36, 0.12], [5.7, 0.12], [5.72, 0.155], [6.0, 0.155], [6.05, 0.1]], -1.24, 2.52, 9);
    t.box("black", 5.3, 6.02, RB, 2.42, -1.36, -1.1);
    for (const [y, z] of [[2.4, -1.35], [2.47, -1.2]] as const) pipe(t, "black", [[5.3, y, z], [4.7, y + 0.03, z], [4.2, y - 0.02, z]], 0.035);
    pipe(t, "steel", [[5.35, 2.62, -1.24], [5.3, 2.85, -1.2], [5.05, 2.95, -1.14]], 0.022);
  });
  m.scope("lubricators", () => {
    t.box("sheet", 6.9, 7.78, RB, 2.78, -1.41, -1.05);
    t.box("seam", 6.88, 7.8, 2.76, 2.8, -1.425, -1.03);
    // the lubricator bodies over it, a handful of short cylinders and unions
    for (const [x, y, r] of [[7.05, 3.02, 0.1], [7.32, 3.06, 0.12], [7.6, 3.02, 0.1]] as const) { t.cylY("black", x, -1.2, 2.79, y, r, 7); t.cylY("edge", x, -1.2, y, y + 0.09, r * 0.5, 5); t.cylZ("steel", x, y - 0.1, -1.36, -1.2, 0.04, 4); }
    t.box("black", 7.0, 7.7, 2.9, 2.96, -1.3, -1.1);
  });
  m.scope("air pump", () => {
    // the pipe frame ahead of the pump, down from the casing to the board
    pipe(t, "black", [[8.6, 4.3, -0.72], [8.5, 4.2, -0.95], [8.62, 3.7, -1.12], [8.68, 2.9, -1.16], [8.8, 2.79, -1.18], [9.6, 2.77, -1.24], [9.76, 2.66, -1.26], [9.8, RB, -1.26]], 0.05);
    t.box("black", 8.45, 8.9, 4.0, 4.2, -0.95, -0.78);
    // the thick loop round the pump's front
    pipe(t, "sheet", [[10.2, 3.5, -1.05], [9.95, 3.36, -1.14], [9.84, 3.05, -1.22], [9.88, 2.72, -1.26], [10.02, 2.48, -1.28], [10.25, 2.36, -1.28]], 0.065);
    // two cylinders one over the other, finned, with the valve heads, reaching below the board
    t.cylY("black", 10.32, -1.2, 2.0, 2.2, 0.13, 10);
    t.cylY("sheet", 10.32, -1.2, RB - 0.01, 2.68, 0.17, 10);
    for (let i = 0; i < 2; i++) t.cylY("seam", 10.32, -1.2, 2.4 + i * 0.13, 2.45 + i * 0.13, 0.2, 10);
    t.cylY("steel", 10.32, -1.2, 2.68, 2.8, 0.07, 6);
    t.cylY("sheet", 10.32, -1.2, 2.8, 3.12, 0.16, 10);
    t.cylY("seam", 10.32, -1.2, 3.12, 3.16, 0.19, 10);
    t.cylY("edge", 10.32, -1.2, 3.16, 3.26, 0.08, 6);
    for (const x of [10.14, 10.5]) t.cylZ("steel", x, 3.04, -1.36, -1.2, 0.05, 5);
    t.box("black", 10.52, 10.7, 2.4, 3.0, -1.3, -1.05);
    pipe(t, "steel", [[10.6, 3.0, -1.2], [10.7, 3.25, -1.2], [10.9, 3.3, -1.18], [11.2, 3.2, -1.2]], 0.024);
    t.sideBox("black", 1, 10.0, 10.65, 2.02, 2.08, -1.42, -1.0);
  });
  m.scope("pipes under the board", () => {
    pipe(t, "sheet", [[10.6, 2.1, -1.38], [13.0, 2.1, -1.38], [13.18, 2.02, -1.38], [13.22, 1.85, -1.38], [13.22, 0.98, -1.38]], 0.045);
    pipe(t, "steel", [[10.8, 1.98, -1.3], [12.4, 1.96, -1.3]], 0.026);
  });
}

function boards(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    t.box("black", 2.12, CAB0 + 0.03, RB - 0.035, RB, -HALF, HALF);
    for (const s of [-1, 1]) {
      t.sideBox("seam", s, 3.6, CAB0 + 0.01, RB - 0.11, RB - 0.034, HALF - 0.03, HALF - 0.004);
      // the plate that carries the motion, arched over the first driver
      const arch = (x0: number, dir: number): Pt[] => [[x0, 1.93], [x0 + dir * 0.03, 2.03], [x0 + dir * 0.1, 2.12], [x0 + dir * 0.22, 2.18], [x0 + dir * 0.22, RB - 0.1], [x0 - dir * 0.02, RB - 0.1]];
      sidePlates(t, "paint", s, [arch(3.6, 1), [[3.8, 2.17], [5.9, 2.17], [5.9, RB - 0.1], [3.8, RB - 0.1]], [[5.9, 2.17], [6.05, 2.12], [6.22, 1.9], [6.42, 1.9], [6.6, 2.12], [6.6, RB - 0.1], [5.9, RB - 0.1]]], HALF - 0.05, HALF - 0.025);
      // the brackets under the long board, and the pipe along them
      for (const x of [7.65, 9.75, 11.65]) sidePlate(t, "black", s, [[x, RB - 0.04], [x + 0.05, RB - 0.04], [x + 0.05, 1.95], [x, 1.95]], 0.55, HALF - 0.06);
      pipe(t, "black", [[6.7, 2.13, s * 1.34], [CAB0 - 0.4, 2.13, s * 1.34]], 0.024);
      // the reversing rod down from the link's lifting arm to its shaft
      pipe(t, "rail", [[6.0, 1.86, s * 1.16], [7.1, 1.97, s * 1.2], [7.16, 2.2, s * 1.2]], 0.025);
    }
  });
  m.scope("inside the frames", () => {
    t.box("dark", 3.6, 11.74, 0.62, 2.5, -0.585, 0.585);
    t.box("dark", 2.1, 3.62, 0.5, 1.75, -0.585, 0.585);
    for (const s of [-1, 1]) for (const x of COUPLED) tyreBack(t, s, x, 0.97, 7, 1.75);
  });
  m.scope("ashpan", () => {
    // the grate's bearer and the ashpan over the trailing truck
    t.box("black", 11.9, 13.42, 1.75, RB - 0.03, -1.1, 1.1);
    for (const s of [-1, 1]) {
      sidePlate(t, "paint", s, [[11.98, 1.8], [13.41, 1.8], [13.41, 1.42], [13.1, 1.14], [12.3, 1.14], [11.98, 1.42]], 0.55, 1.0);
      sidePlate(t, "seam", s, [[12.25, 1.7], [13.0, 1.7], [13.0, 1.4], [12.25, 1.4]], 0.99, 1.04);
      sidePlate(t, "sheet", s, [[12.2, 1.2], [13.25, 1.2], [13.35, 1.06], [12.1, 1.06]], 0.95, 1.12);
      t.cylZ("edge", 12.6, 1.55, s * 1.03, s * 1.1, 0.06, 8);
      pipe(t, "edge", [[12.15, 1.7, s * 1.08], [12.1, 1.35, s * 1.1], [12.3, 1.15, s * 1.15]], 0.022);
    }
  });
}

function cab(t: Steam): void {
  const m = t.m;
  const sec = mirrored(CAB_HALF);
  m.scope("cab", () => {
    t.section("paint", CAB0, CAB1, sec);
    // the roof carries on over the open rear, on the same round
    const over: Pt[] = [[1.3, 3.72], [1.12, 4.0], [0.86, 4.24], [0.6, 4.41], [0, 4.5]];
    t.section("roof", CAB1 - 0.01, ROOF1, mirrored(over.map(([z, y]): Pt => [z - 0.002, y - 0.002])));
    m.scope("roof", () => {
      const lift = (k: number): Pt[] => over.map(([z, y]): Pt => [z + k * 0.8, y + k * 0.6]);
      for (const x of [CAB0, 14.6, ROOF1 - 0.05]) { const a = lift(0.008); for (let i = 0; i + 1 < a.length; i++) for (const s of [-1, 1]) m.facets("seam", quad([t.X(x), a[i]![1], s * a[i]![0]], [t.X(x + 0.05), a[i]![1], s * a[i]![0]], [t.X(x + 0.05), a[i + 1]![1], s * a[i + 1]![0]], [t.X(x), a[i + 1]![1], s * a[i + 1]![0]]), [0, 1, s * 0.7]); }
      // the raised ventilator along the ridge, slotted at the sides
      t.box("sheet", CAB0 - 0.01, 15.86, 4.4, 4.6, -0.55, 0.55);
      t.box("roof", CAB0 - 0.02, 15.9, 4.6, 4.625, -0.6, 0.6);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) patch(t, "dark", s, 13.65 + i * 0.55, 14.1 + i * 0.55, 4.48, 4.57, 0.555);
    });
    for (const s of [-1, 1]) {
      m.scope("side windows", () => {
        for (const [a, b] of [[13.82, 14.25], [14.64, 15.07]] as const) {
          t.sidePanel(sec, "steel", s, a - 0.03, b + 0.03, 3.14, 3.68, 0.008);
          t.sidePanel(sec, "glass", s, a, b, 3.17, 3.65, 0.015);
        }
        t.sideBox("seam", s, CAB0, CAB1, 3.05, 3.08, 1.45, 1.482);
        pipe(t, "rail", [[13.75, 3.13, s * 1.5], [15.3, 3.13, s * 1.5]], 0.014);
      });
      m.scope("cab front window", () => {
        // the round-topped pane beside the boiler in its bright frame, under a hood
        const ring = (k: number): Pt[] => {
          const [w, h, r] = [0.14 * k, 0.27 - 0.14 * (1 - k), 0.07 * k];
          const out: Pt[] = [];
          for (const [cx, cy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) for (let q = 0; q <= 1; q++) {
            const a = ((a0 + q) * Math.PI) / 2, [dz, dy] = [cx * (w - r) + r * Math.cos(a), cy * (h - r) + r * Math.sin(a)];
            out.push([s * (1.27 + dz - dy * 0.24), 3.42 + dy]);
          }
          return out;
        };
        const [o, i] = [ring(1), ring(0.74)];
        const [xf, xg] = [CAB0 - 0.12, CAB0 - 0.03];
        m.sweep("paint", "x", o, t.X(CAB0 + 0.01), o, t.X(xf), false);
        const pane: Vec3[] = [], rim: Vec3[] = [];
        for (let k = 0; k < o.length; k++) {
          const j = (k + 1) % o.length;
          const P = (p: Pt, x: number): Vec3 => [t.X(x), p[1], p[0]];
          rim.push(...quad(P(o[k]!, xf), P(o[j]!, xf), P(i[j]!, xf), P(i[k]!, xf)));
          m.facets("black", quad(P(i[k]!, xf), P(i[j]!, xf), P(i[j]!, xg), P(i[k]!, xg)), [0, 3.42 - (i[k]![1] + i[j]![1]) / 2, s * 1.27 - (i[k]![0] + i[j]![0]) / 2]);
          if (k > 0 && k + 1 < o.length) pane.push(P(i[0]!, xg), P(i[k]!, xg), P(i[k + 1]!, xg));
        }
        m.facets("rail", rim, [1, 0, 0]);
        m.facets("glass", pane, [1, 0, 0]);
        const top: Pt[] = [[1.02, 3.72], [1.2, 3.78], [1.38, 3.66]];
        for (let k = 0; k < 2; k++) { const [p, q] = [top[k]!, top[k + 1]!]; m.slab("paint", [[t.X(CAB0 - 0.2), p[1], s * p[0]], [t.X(CAB0 - 0.2), q[1], s * q[0]], [t.X(CAB0 + 0.01), q[1], s * q[0]], [t.X(CAB0 + 0.01), p[1], s * p[0]]], [0, -0.02, 0]); }
      });
      // the sheet under the cab, cut away at the trailing wheel, the yellow plate on it
      m.scope("cab skirt", () => {
        sidePlates(t, "paint", s, [[[14.02, 0.92], [15.08, 0.92], [15.1, 1.84], [14.02, 1.84]], [[CAB0, 1.38], [13.9, 1.36], [14.02, 1.25], [14.02, 1.84], [CAB0, 1.84]]], 1.41, 1.44);
        t.sideBox("seam", s, CAB0 - 0.01, CAB1 + 0.01, 1.82, 1.9, 1.44, 1.47);
        t.sideBox("black", s, 14.1, 15.05, 0.95, 1.8, 0.7, 1.41);
        rivets(t, [14.1, 1.0, s * 1.44], [15.0, 1.0, s * 1.44], [0, 0, s], 0.15);
        t.sideBox("yellow", s, 14.88, 15.04, 1.46, 1.64, 1.43, 1.45);
        // the front corner post down from the cab
        t.sideBox("black", s, CAB0 - 0.03, CAB0 + 0.04, 1.36, RB, 1.3, 1.432);
      });
      sideNumber(t, s, 14.5, 2.64, 1.4665, 0.14);
      m.scope("cab lettering", () => {
        for (let i = 0; i < 4; i++) patch(t, "plateText", s, 13.68, 13.68 + [0.26, 0.2, 0.27, 0.16][i]!, 2.72 - i * 0.05, 2.737 - i * 0.05, 1.471);
      });
      m.scope("entrance rails", () => {
        // the post with its ring, the loop by the roof, the steps
        pipe(t, "rail", [[15.4, 1.5, s * 1.5], [15.4, 3.02, s * 1.5]], 0.026);
        m.tube("rail", "z", t.X(15.4), 3.1, 0.085, 0.045, s * 1.5 - 0.025, s * 1.5 + 0.025, 8);
        pipe(t, "rail", [[15.55, 3.72, s * 1.32], [15.8, 3.72, s * 1.32], [15.82, 3.25, s * 1.42], [15.5, 3.2, s * 1.45], [15.4, 3.16, s * 1.48]], 0.02);
        for (const x of [15.42, 15.82]) t.sideBox("black", s, x, x + 0.03, 0.46, 1.84, 1.34, 1.38);
        for (const y of [0.46, 0.9, 1.38]) t.sideBox("seam", s, 15.38, 15.9, y, y + 0.03, 1.2, 1.46);
      });
    }
    m.scope("open rear", () => {
      const x = CAB1;
      t.box("dark", x - 0.03, x + 0.012, 1.95, 3.95, -1.1, 1.1);
      disc(t, "black", x + 0.02, 0, 3.0, 0.75, 14, -1);
      turned(t, "steel", [[x + 0.05, 0.2], [x + 0.022, 0.2]], 0, 2.6, 10, [true, false]);
      for (const z of [-0.3, 0, 0.3]) disc(t, "rail", x + 0.03, z, 3.52, 0.075, 8, -1);
      pipe(t, "red", [[x + 0.03, 3.1, 0.1], [x + 0.045, 3.25, -0.35]], 0.018);
      t.box("black", x - 0.01, 16.0, 1.78, 1.84, -1.4, 1.4);
      for (const s of [-1, 1]) t.sideBox("paint", s, x - 0.02, x + 0.02, 1.84, 3.72, 1.05, 1.3);
    });
  });
}

function extras(t: Steam): void {
  front(t);
  smokebox(t);
  deflectors(t);
  boiler(t);
  rightSide(t);
  leftSide(t);
  boards(t);
  cab(t);
  t.m.scope("front draw gear", () => drawGear(t, 1, 0, 0.62, 1.06));
  t.m.scope("rear draw gear", () => innerDrawGear(t, -1, END));
}

// --- cylinders and motion, on the engine's turning unit ---

const X = (x: number): number => XC - x;
const CYL = { x0: 2.55, x1: 3.66, y: 0.98, r: 0.42 };
const CYL_Z = 1.115;
const BAR = [1.18, 1.31] as const;
const VALVE_Y = 1.62;
const TRUNNION = { x: 5.95, y: 1.62, foot: 0.5 };

/** The lagged cylinder with its bolted cover, the tail rod's tube, the red slide bar and the brackets of side s. */
function cylinderDressing(m: MeshBuilder, s: number): void {
  const box = (material: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number): void => {
    m.slab(material, [[X(a), y0, s * z1], [X(b), y0, s * z1], [X(b), y1, s * z1], [X(a), y1, s * z1]], [0, 0, -s * (z1 - z0)]);
  };
  const plate = (material: string, pts: readonly Pt[], z0: number, z1: number): void => m.slab(material, pts.map(([x, y]): Vec3 => [X(x), y, s * z1]), [0, 0, -s * (z1 - z0)]);
  const round = (material: string, st: ReadonlyArray<readonly [number, number]>, y: number, n: number, front: boolean, back: boolean): void => {
    const ring = (r: number): Ring => ngon(n, r, Math.PI / n, s * CYL_Z, y);
    for (let i = 0; i + 1 < st.length; i++) m.sweep(material, "x", ring(st[i]![1]), X(st[i]![0]), ring(st[i + 1]![1]), X(st[i + 1]![0]), false);
    for (const [[x, r], e, on] of [[st[0]!, 1, front], [st[st.length - 1]!, -1, back]] as const) {
      if (!on) continue;
      const q = ring(r), pts: Vec3[] = [];
      for (let k = 1; k + 1 < n; k++) for (const p of [q[0]!, q[k]!, q[k + 1]!]) pts.push([X(x), p[1], p[0]]);
      m.facets(material, pts, [e, 0, 0]);
    }
  };
  round("sheet", [[CYL.x0, CYL.r], [CYL.x1, CYL.r]], CYL.y, 18, true, true);
  for (const x of [CYL.x0 + 0.03, CYL.x1 - 0.07]) {
    const ring = ngon(18, CYL.r + 0.008, Math.PI / 18, s * CYL_Z, CYL.y);
    m.sweep("seam", "x", ring, X(x), ring, X(x + 0.04), false);
  }
  // the front cover inside its ring of studs, the rear one
  round("black", [[2.44, 0.2], [2.47, 0.32], [2.56, 0.34]], CYL.y, 14, true, false);
  round("black", [[3.67, 0.33], [3.76, 0.16]], CYL.y, 12, false, true);
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) * Math.PI) / 6;
    // a nut's hexagon end and its flanks
    const [cy, cz] = [CYL.y + 0.378 * Math.sin(a), s * CYL_Z + 0.378 * Math.cos(a)];
    const nut = ngon(4, 0.032, a, cz, cy);
    m.sweep("edge", "x", nut, X(CYL.x0 + 0.005), nut, X(CYL.x0 - 0.04), false);
    m.facets("edge", [0, 1, 2, 0, 2, 3].map((q): Vec3 => [X(CYL.x0 - 0.04), nut[q]![1], nut[q]![0]]), [1, 0, 0]);
  }
  // the tail rod's tube, reaching forward past the leading wheel's top
  round("black", [[1.02, 0.075], [2.1, 0.075], [2.12, 0.13], [2.3, 0.13], [2.45, 0.13]], CYL.y, 8, true, false);
  round("steel", [[3.76, 0.11], [3.85, 0.08]], CYL.y, 8, false, true);
  // the valve chest behind the sheet, its rear cover and the spindle's guide
  round("black", [[3.3, 0.24], [3.72, 0.24], [3.74, 0.12]], VALVE_Y, 10, false, true);
  round("steel", [[3.74, 0.09], [3.95, 0.07]], VALVE_Y, 6, false, true);
  box("black", 2.6, 3.5, 1.3, 1.5, 0.75, 1.3);
  // the heavy slide bar over the crosshead, red between its bright ends
  box("rod", 3.7, 5.42, BAR[0], BAR[1], 1.03, 1.15);
  box("red", 3.76, 5.3, BAR[0] + 0.018, BAR[1] - 0.018, 1.02, 1.156);
  box("black", 5.36, 5.46, 1.1, 2.2, 0.62, 1.06);
  // the link's bracket under the arched plate, behind the link
  plate("black", [[5.35, 2.2], [6.2, 2.2], [6.04, 1.56], [5.86, 1.56]], 1.02, 1.07);
  plate("steel", ngon(8, 0.06, 0, TRUNNION.x, TRUNNION.y) as Pt[], 1.127, 1.165);
  // the hanger the combination lever swings from
  box("black", 4.0, 4.26, 2.08, 2.2, 1.12, 1.24);
  // the brake hangers, blocks and rod
  for (const x of COUPLED) {
    box("black", x - 1.1, x - 1.04, 0.45, 1.5, 0.72, 0.79);
    plate("seam", [[x - 1.025, 0.75], [x - 1.025, 1.15], [x - 0.975, 1.13], [x - 0.99, 0.95], [x - 0.975, 0.77]], 0.69, 0.81);
  }
  box("black", 3.45, 11.2, 0.36, 0.42, 0.6, 0.66);
}

type P2 = readonly [number, number];

/** A forged rod: a bright bar with its broad flute painted red. */
function fluted(m: MeshBuilder, s: number, a: P2, b: P2, wa: number, wb: number, z0: number, z1: number, inset: number): void {
  bar(m, "rod", s, [a[0], a[1]], [b[0], b[1]], wa, wb, z0, z1, false);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], v: P2 = [-u[1], u[0]];
  const w = (k: number): number => (wa + ((wb - wa) * k) / L) * 0.8;
  for (const [z, e] of [[z1 + 0.004, 1], [z0 - 0.003, -1]] as const) {
    const P = (k: number, d: number): Vec3 => [a[0] + u[0] * k + v[0] * d, a[1] + u[1] * k + v[1] * d, s * z];
    m.facets("red", quad(P(inset, -w(inset)), P(L - inset, -w(L - inset)), P(L - inset, w(L - inset)), P(inset, w(inset))), [0, 0, s * e]);
  }
}

/** An eye of a rod: its rim and outer face, its back closed against the parts behind it. */
function knuckle(m: MeshBuilder, s: number, p: P2, r: number, z0: number, z1: number, n = 8, mat = "rod"): void {
  const ring = ngon(n, r, Math.PI / n, p[0], p[1]);
  m.sweep(mat, "z", ring, s * z0, ring, s * z1, false);
  m.facets(mat, Array.from({ length: n - 2 }, (_, k) => [ring[0]!, ring[k + 1]!, ring[k + 2]!]).flat().map(([x, y]): Vec3 => [x!, y!, s * z1]), [0, 0, s]);
}

/** The motion: deep fluted main rod with a squared big end, block-like coupling ends, the long link and the lever on its hanger. */
function rodShape(m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<P2>, z0: number, z1: number): void {
  const [a, b] = [at[0]!, at[at.length - 1]!];
  const block = (x0: number, x1: number, y0: number, y1: number, za: number, zb: number, mat = "rod"): void => m.slab(mat, [[x0, y0, s * zb], [x1, y0, s * zb], [x1, y1, s * zb], [x0, y1, s * zb]], [0, 0, -s * (zb - za)]);
  if (name === "coupling-rod") {
    for (let i = 0; i + 1 < at.length; i++) fluted(m, s, at[i]!, at[i + 1]!, 0.075, 0.075, z0 + 0.005, z1 - 0.005, 0.2);
    for (const p of at) {
      block(p[0] - 0.17, p[0] + 0.17, p[1] - 0.115, p[1] + 0.115, z0 - 0.001, z1 + 0.002);
      block(p[0] - 0.08, p[0] + 0.08, p[1] - 0.17, p[1] + 0.17, z0 - 0.003, z1);
      const q = ngon(8, 0.075, 0, p[0], p[1]).map(([x, y]): Vec3 => [x, y, s * (z1 + 0.006)]);
      m.facets("dark", [1, 2, 3, 4, 5, 6].flatMap((k) => [q[0]!, q[k]!, q[k + 1]!]), [0, 0, s]);
    }
  } else if (name === "main-rod") {
    fluted(m, s, a, b, 0.095, 0.145, z0, z1, 0.27);
    knuckle(m, s, a, 0.125, z0 - 0.002, z1 + 0.003);
    // the big end: a squared strap, its wedge and oil cup
    block(b[0] - 0.17, b[0] + 0.25, b[1] - 0.18, b[1] + 0.18, z0 - 0.003, z1 + 0.003);
    block(b[0] + 0.15, b[0] + 0.19, b[1] - 0.23, b[1] + 0.23, z0 + 0.004, z1 - 0.004, "steel");
    block(b[0] - 0.05, b[0] + 0.06, b[1] + 0.17, b[1] + 0.25, z0 + 0.006, z1 - 0.006, "steel");
  } else if (name === "crosshead") {
    // the frame round the slide bar with its two windows, the pin's boss under it
    const [y0, y1] = [BAR[0], BAR[1]];
    block(a[0] - 0.33, a[0] + 0.33, y1 + 0.004, y1 + 0.07, 1.0, 1.185, "black");
    block(a[0] - 0.33, a[0] + 0.33, y0 - 0.075, y0 - 0.004, 1.0, 1.185, "black");
    for (const x of [-0.29, 0, 0.29]) block(a[0] + x - 0.045, a[0] + x + 0.045, y0 - 0.01, y1 + 0.01, 1.158, 1.184, "black");
    m.slab("black", [[a[0] - 0.11, a[1] - 0.1, s * 1.15], [a[0] + 0.11, a[1] - 0.1, s * 1.15], [a[0] + 0.24, y0 - 0.07, s * 1.15], [a[0] - 0.24, y0 - 0.07, s * 1.15]], [0, 0, -s * 0.13]);
    knuckle(m, s, a, 0.1, 1.14, 1.19, 8, "steel");
  } else if (name === "eccentric-rod") {
    fluted(m, s, a, b, 0.055, 0.045, z0, z1, 0.15);
    knuckle(m, s, a, 0.1, z0 - 0.002, z1 + 0.012);
    knuckle(m, s, b, 0.075, z0 - 0.002, z1 + 0.003);
  } else if (name === "radius-rod") {
    fluted(m, s, a, b, 0.045, 0.045, z0, z1, 0.13);
    for (const p of at) knuckle(m, s, p, 0.065, z0 - 0.002, z1 + 0.002);
  } else if (name === "expansion-link") {
    // the long slotted link: two cheeks with the dark slot between, curved about the valve
    const n = 6, top = 0.42, F = TRUNNION.foot;
    const u: P2 = [(b[0] - a[0]) / F, (b[1] - a[1]) / F], v: P2 = [-u[1], u[0]];
    const p2 = (k: number, w: number): [number, number] => { const d = -top + (F + top - 0.02) * k, c = 0.16 * (k - 0.5) ** 2 - 0.04; return [a[0] + u[0] * d + v[0] * (w - c), a[1] + u[1] * d + v[1] * (w - c)]; };
    for (let i = 0; i < n; i++) {
      m.slab("rod", [p2(i / n, -0.105), p2((i + 1) / n, -0.105), p2((i + 1) / n, 0.105), p2(i / n, 0.105)].map(([x, y]): Vec3 => [x, y, s * z1]), [0, 0, -s * (z1 - z0)]);
      if (i < n - 1) { const f = [p2(i / n + 0.05, -0.036), p2((i + 1) / n + 0.05, -0.036), p2((i + 1) / n + 0.05, 0.036), p2(i / n + 0.05, 0.036)].map(([x, y]): Vec3 => [x, y, s * (z1 + 0.003)]); m.facets("dark", quad(f[0]!, f[1]!, f[2]!, f[3]!), [0, 0, s]); }
    }
    knuckle(m, s, b, 0.08, z0 - 0.004, z1 + 0.005, 6, "steel");
  } else if (name === "combination-lever") {
    // the bright lever carried on up to its hanger under the board
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const c: P2 = [a[0] - u[0] * 0.33, a[1] - u[1] * 0.33];
    bar(m, "rod", s, [c[0], c[1]], [b[0], b[1]], 0.042, 0.036, z0, z1, false);
    knuckle(m, s, c, 0.06, z0 - 0.002, z1 + 0.003, 6, "steel");
    knuckle(m, s, a, 0.075, z0 - 0.004, z1 + 0.005, 6, "steel");
    knuckle(m, s, b, 0.06, z0 - 0.002, z1 + 0.003, 6, "steel");
  } else {
    bar(m, "rod", s, [a[0], a[1]], [b[0], b[1]], 0.036, 0.036, z0, z1, false);
    for (const p of at) knuckle(m, s, p, 0.062, z0 - 0.002, z1 + 0.003, 6, "steel");
  }
}

/** The leading and trailing trucks: inside frames, the wheels in full view. */
function truckFrame(t: Steam, f: { x0: number; x1: number; y: number }): void {
  t.m.scope("truck frame", () => {
    const lead = f.x0 < 5;
    for (const s of [-1, 1]) {
      for (const x of lead ? [LEAD] : TRAIL) tyreBack(t, s, x, 0.517, 10);
      t.sideBox("black", s, f.x0 + 0.1, f.x1 - 0.1, 0.36, 0.72, 0.46, 0.56);
      if (!lead) {
        // the equalizer, springs and brake gear between the trailing wheels
        t.sideBox("seam", s, 13.0, 13.92, 0.62, 0.74, 0.6, 0.84);
        t.sideBox("black", s, 13.1, 13.82, 0.42, 0.62, 0.56, 0.78);
        t.sideBox("black", s, 13.4, 13.52, 0.74, 1.12, 0.6, 0.76);
        for (const x of [12.99, 13.87]) t.sideBox("black", s, x, x + 0.06, 0.3, 0.95, 0.72, 0.8);
      } else for (const x of [0.98, 2.14]) t.sideBox("black", s, x, x + 0.06, 0.28, 0.95, 0.72, 0.8);
    }
    if (lead) t.box("frame", LEAD - 0.12, LEAD + 0.12, 0.62, 1.0, -0.5, 0.5);
    else t.box("frame", 13.2, 13.7, 0.45, 0.95, -0.55, 0.55);
  });
}

/** What the full model and the distant one share: palette, heads, wheels, trucks and engine. */
const BASE = {
  title: "BBO 214",
  palette: PALETTE,
  heads: [0, END] as [number, number],
  bogies: [
    { x0: LEAD - 0.65, x1: LEAD + 0.65, y: 0.55 },
    { x0: TRAIL[0]! - 0.62, x1: TRAIL[1]! + 0.62, y: 0.6 },
  ],
  gear: {
    wheels: [
      { x: LEAD, d: 1.034, spokes: 10 },
      ...COUPLED.map((x) => ({ x, d: 1.94, spokes: 20, sides: 30 })),
      ...TRAIL.map((x) => ({ x, d: 1.034, spokes: 10 })),
    ],
    // two outside cylinders 650 x 720 mm; the main rods drive the third coupled axle; the
    // right crank low behind the axle's foot as 12.10 stood in 1980
    engines: [{
      coupled: [1, 2, 3, 4], main: 3, cylinder: CYL, crank: 0.36, phase: -1.15, valveGear: true,
      gap: 0.58, trunnion: TRUNNION, valve: { x: 4.12, y: VALVE_Y }, unionDrop: 0.0,
      returnCrank: { r: 0.25, lead: -2.3, half: [0.085, 0.07] as [number, number] },
    }],
    cylinderZ: CYL_Z, reference: 1, wheelMaterial: "wheel",
  },
};

export function engine(): LocoSpec {
  return {
    ...BASE,
    beams: { front: false, rear: false },
    frame: { x0: 0.8, x1: 15.9, top: 1.5 },
    ownTruckFrames: true, drawOnTruckFrame: truckFrame,
    gear: { ...BASE.gear, outerFacesOnly: true, treadMat: "tread", ownCylinders: true, ownSlideBars: true, cylinderDressing: (m, s) => cylinderDressing(m, s), rodShape },
    extras,
  };
}

/** The engine as the distant model's adapter (lodSteam.ts) reads it. */
export function engineLod(): LocoSpec {
  return {
    ...BASE,
    beams: { y0: 0.6, y1: 1.27, length: [0.62, 0.22], half: 1.06 },
    boiler: { x0: SMOKE0 - 0.1, x1: CAB0, y: BY, r: 1.04, smokebox: 2.6 },
    chimney: { x: 3.84, top: 4.66, r: 0.3 },
    domes: [{ x: 9.5, top: 4.64, r: 0.6, len: 8.0, mat: "sheet" }],
    runningBoard: { profile: [[0.6, 1.27], [1.05, 1.27], [2.16, RB], [CAB0, RB]], half: HALF - 0.01, valance: 0.1 },
    frame: { x0: 0.8, x1: 15.9, top: 1.75 },
    cab: { x0: CAB0, x1: 15.6, half: CAB_HALF, roofY: 3.72, windows: [{ x0: 13.82, x1: 15.07, y0: 3.17, y1: 3.65 }] },
    deflectors: { outlines: [[[1.05, 1.2], [2.16, RB - 0.02], [2.16, 1.9], [1.2, 1.2]], [[D0, 1.8], [D1, RB], [D1, DTOP], [1.95, DTOP], [D0, FOLD]]], z: 1.45 },
  };
}
