// The San Francisco cable cars (proc-vehicle-sf-cable-car, registered in usFreight.ts): the
// single-ended Powell Street car 24 - an open grip section ahead of the closed saloon, an open
// platform behind it, turned on turntables - and the longer double-ended California Street car 58
// with a grip section at both ends. This file holds the saloon, the grip section, the running gear
// and the distant model; the ends are in sfCableCarEnds.ts, the roof in sfCableCarRoof.ts, the
// measures, paint and lettering in sfCableCarKit.ts. +X is the Powell car's grip end.
// See docs/models/us-freight.md and docs/models/recognisable-trams.md.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { onSide, rectTris } from "./horsecarParts.ts";
import { LOD_GLASS, type LodBand, type LodPart, type Table } from "./lodKit.ts";
import { bogieParts, fitUnit, type UnitBody } from "./lodUnits.ts";
import { gripEnd, rearPlatform } from "./sfCableCarEnds.ts";
import { archTris, carNumber, CC, CC_PALETTE, END_BOW, endPlan, grabPole, ironBracket, onWall, SIDE_PROFILE, sidePaint, smallText, type Uv } from "./sfCableCarKit.ts";
import { clerestory, cornerLamps, hoodedEnd, letterboards, lowerRoof, roofBell, routeBoards } from "./sfCableCarRoof.ts";
import { paintedSweep, US_PALETTE } from "./usHoodKit.ts";
import { block, side } from "./vehicleParts.ts";

const ft = (feet: number, inches = 0): number => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;

export const CABLE_CAR_PARAMS: readonly ParamSpec[] = [{
  name: "livery", title: "Livery", default: "powell",
  values: [{ value: "powell", title: "Powell Street" }, { value: "california", title: "California St" }],
}];

/** One line's car: its length over the bumpers, its saloon, its trucks and its paint. */
interface CableLine {
  length: number;
  /** The closed saloon's ends (model x). */
  saloon: readonly [number, number];
  /** The -X end: false for the Powell car's open rear platform, true for the California car's second grip section. */
  doubleEnded: boolean;
  /** The posts of the +X grip section between the saloon and the corner (model x). */
  posts: readonly number[];
  /** The trucks' centres (model x) and half their wheelbase. */
  trucks: readonly [number, number];
  axle: number;
  number: string;
  palette: Record<string, MaterialSpec>;
}

const CABLE_LINES: Record<string, CableLine> = {
  // car 5 side-on at 172 px/m: the saloon 3.02 m behind the bumper and 4.17 m long, posts 0.70, 1.45 and 2.21 m behind it;
  // the trucks from cars 21 and 23, the rear one well forward under the saloon
  powell: { length: ft(27, 6), saloon: [-3.0, 1.17], doubleEnded: false, posts: [1.98, 2.74, 3.48], trucks: [2.65, -1.25], axle: 0.62, number: "24", palette: { ccBody: paint("#6a1b23") } },
  // car 55's side by its four known stations: grip sections of 2.8 m round a saloon of 3.3 m, two posts each
  california: { length: ft(30, 3), saloon: [-1.65, 1.65], doubleEnded: true, posts: [2.5, 3.42], trucks: [2.8, -2.8], axle: 0.68, number: "58", palette: { ccBody: paint("#701822"), ccFrame: paint("#a8742c", 0.45) } },
};
/** The Powell car's length; the California car's is in CABLE_CAR_LENGTHS. */
export const CABLE_CAR_LENGTH = CABLE_LINES.powell!.length;
export const CABLE_CAR_LENGTHS: Record<string, number> = { powell: CABLE_LINES.powell!.length, california: CABLE_LINES.california!.length };

/** A four-wheel truck: wheelsets, the arch-bar side frames with their coil springs, the pine track brakes pressed on the rail between the wheels. */
function cableTruck(m: MeshBuilder, xc: number, ax: number): void {
  const r = 0.29, N = 16;
  const ay = r * Math.cos(Math.PI / N);
  for (const dx of [-ax, ax])
    m.scope("wheelset", () => {
      const x = xc + dx;
      const axle = ngon(6, 0.05, 0, x, ay);
      m.sweep("steel", "z", axle, -0.66, axle, 0.66, false);
      for (const s of [-1, 1]) {
        const tread = ngon(N, r, Math.PI / N, x, ay), web = ngon(12, r * 0.78, 0, x, ay);
        const [t0, t1] = side(s, 0.665, 0.8), [d0, d1] = side(s, 0.795, 0.812);
        m.sweep("steel", "z", tread, t0, tread, t1);
        m.sweep("wheel", "z", web, d0, web, d1);
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z0 = 0.84, z1 = 0.9, zm = s * (z0 + z1) / 2;
      // the top bar, the arch bars falling to the spring plank and the tie bar under the boxes
      block(m, "bogie", xc - ax - 0.14, xc + ax + 0.14, ay + 0.1, ay + 0.15, ...side(s, z0, z1));
      for (const d of [-1, 1]) {
        m.rod("bogie", [xc + d * (ax - 0.08), ay + 0.1, zm], [xc + d * 0.17, 0.13, zm], 0.03, 4, false);
        block(m, "bogie", xc + d * ax - 0.1, xc + d * ax + 0.1, ay - 0.1, ay + 0.1, ...side(s, 0.82, 0.94));
        const lid = ngon(8, 0.05, 0, xc + d * ax, ay), [l0, l1] = side(s, 0.94, 0.955);
        m.sweep("steel", "z", lid, l0, lid, l1);
        m.loft("spring", ngon(7, 0.055, 0, xc + d * 0.09, zm), 0.17, ngon(7, 0.055, 0, xc + d * 0.09, zm), ay + 0.1, false);
      }
      block(m, "bogie", xc - 0.2, xc + 0.2, 0.11, 0.17, ...side(s, z0 - 0.02, z1 + 0.02));
    }
    block(m, "bogie", xc - 0.14, xc + 0.14, ay + 0.15, 0.525, -0.9, 0.9);
    for (const d of [-1, 1]) block(m, "bogie", xc + d * (ax + 0.36) - 0.03, xc + d * (ax + 0.36) + 0.03, ay - 0.05, ay + 0.1, -0.88, 0.88);
    for (const s of [-1, 1]) block(m, "bogie", xc - ax - 0.38, xc + ax + 0.38, ay + 0.02, ay + 0.08, ...side(s, 0.6, 0.64));
  });
  m.scope("track brakes", () => {
    for (const s of [-1, 1]) {
      block(m, "ccWood", xc - 0.27, xc + 0.27, 0.02, 0.1, ...side(s, 0.68, 0.79));
      for (const dx of [-0.16, 0.16]) block(m, "steel", xc + dx - 0.02, xc + dx + 0.02, 0.1, ay + 0.16, ...side(s, 0.715, 0.755));
    }
  });
}

/** An outward-facing slatted bench on side s from xa to xb: the seat on its panelled apron, the back toward the grip well. */
function bench(m: MeshBuilder, xa: number, xb: number, s: number): void {
  const zq = (pts: readonly Uv[]): Uv[] => pts.map(([z, y]): Uv => [s * z, y]);
  const apron = zq([[0.3, CC.floor], [0.57, CC.floor], [0.64, 1.02], [0.3, 1.02]]);
  m.sweep("ccWood", "x", apron, xa, apron, xb);
  const seat = zq([[0.27, 1.02], [0.7, 1.02], [0.71, 1.075], [0.27, 1.05]]);
  m.sweep("ccWood", "x", seat, xa - 0.02, seat, xb);
  const back = zq([[0.27, 1.05], [0.32, 1.05], [0.265, 1.44], [0.23, 1.44]]);
  m.sweep("ccWood", "x", back, xa - 0.02, back, xb);
  // the grooves between the slats, and the apron's sunk panels
  const face = (y: number): number => (y < 1.03 ? 0.57 + ((y - CC.floor) / (1.02 - CC.floor)) * 0.07 : 0.32 - ((y - 1.05) / 0.39) * 0.055);
  const strip = (mat: string, x0: number, x1: number, y0: number, y1: number, off: number): void => {
    const p = (x: number, y: number): Vec3 => [x, y, s * (face(y) + off)];
    m.facets(mat, [p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y0), p(x1, y1), p(x0, y1)], [0, 0, s]);
  };
  for (const y of [1.13, 1.19, 1.25, 1.31, 1.37]) strip("ccWoodDark", xa, xb - 0.01, y, y + 0.012, 0.004);
  const n = Math.round((xb - xa) / 0.66), p = (xb - xa) / n;
  for (let i = 0; i < n; i++) {
    strip("ccWoodDark", xa + i * p + 0.06, xa + (i + 1) * p - 0.06, 0.74, 0.95, 0.004);
    strip("ccWood", xa + i * p + 0.085, xa + (i + 1) * p - 0.075, 0.755, 0.93, 0.008);
  }
  m.facets("ccWoodDark", rectTris(xa, xb - 0.01, 0.48, 0.49).map(([x, z]): Vec3 => [x, 1.066, s * z]), [0, 1, 0]);
}

/** An open grip section on the +X side from the saloon's end xa to the corner posts at xb. */
function gripSection(m: MeshBuilder, xa: number, xb: number, posts: readonly number[], rods: boolean): void {
  const W = CC.half;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("bench", () => bench(m, xa + 0.14, xb - 0.02, s));
      for (const x of posts) {
        // the post: stout below, turned slimmer from the seat up; its iron brackets and its grab pole
        block(m, "ccFrame", x - 0.036, x + 0.036, CC.sill + 0.02, 1.34, ...side(s, W - 0.06, W + 0.008));
        block(m, "ccFrame", x - 0.026, x + 0.026, 1.34, 2.57, ...side(s, W - 0.05, W - 0.004));
        grabPole(m, x - 0.03, s, 1.24, 1.98, [1.26, 1.97], rods ? CC.step : undefined);
        for (const d of [-1, 1]) ironBracket(m, x + d * 0.02, 2.17, s, d, 0.27);
      }
      for (const [x, d] of [[xa, 1], [xb - 0.1, -1]] as const) ironBracket(m, x, 2.17, s, d, 0.27);
      // the eave rail along the open side
      block(m, "ccFrame", xa, xb - 0.1, 2.5, 2.575, ...side(s, W - 0.055, W - 0.015));
    });
}

/** The saloon: its sides with four tall lights, the drawn-in lower panel, the bulkheads with their doors. */
function saloon(m: MeshBuilder, l: CableLine, powell: boolean): void {
  const W = CC.half;
  const [x0, x1] = l.saloon;
  const len = x1 - x0;
  const prof = SIDE_PROFILE;
  const ring: Uv[] = [...prof.map(([y, z]): Uv => [z, y]), [W, 2.57], [-W, 2.57], ...prof.map(([y, z]): Uv => [-z, y]).reverse()];
  paintedSweep(m, "x", ring, x0, x1, { bands: [[0, CC.blue, "ccTrim"], [CC.blue, CC.belt, "ccBody"], [CC.belt, 9, "ccPanel"]], ends: [[0, CC.blue, "ccTrim"], [CC.blue, 9, "ccBody"]], roofFrom: 9, roof: "ccBody" });
  const n = 4, edge = 0.06, p = (len - 2 * edge) / n;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      // the pale sill and the moulding over the windows
      block(m, "ccPole", x0, x1, CC.belt - 0.012, CC.belt + 0.022, ...side(s, W - 0.01, W + 0.02));
      block(m, "ccPole", x0, x1, 2.455, 2.478, ...side(s, W - 0.01, W + 0.024));
      for (let i = 0; i < n; i++) {
        const a = x0 + edge + i * p + 0.024, b = a + p - 0.048;
        const on = (mat: string, tris: readonly Uv[], off: number): void => m.facets(mat, tris.map(([x, y]): Vec3 => [x, y, s * (W + off)]), [0, 0, s]);
        on("ccFrame", archTris(a, b, CC.belt + 0.022, CC.head, 0.085, 8), 0.006);
        on("ccReveal", archTris(a + 0.047, b - 0.047, 1.602, CC.head - 0.042, 0.072, 8), 0.01);
        on("glass", archTris(a + 0.055, b - 0.055, 1.61, CC.head - 0.05, 0.07, 8), 0.014);
      }
      // the white posts between the windows and at the corners, and the battens that carry them down the side
      for (let i = 0; i <= n; i++) {
        const x = i === 0 ? x0 + 0.025 : i === n ? x1 - 0.025 : x0 + edge + i * p;
        block(m, "ccPanel", x - 0.022, x + 0.022, CC.belt + 0.022, 2.455, ...side(s, W - 0.01, W + 0.02));
        if (i > 0 && i < n) {
          sidePaint(m, "ccSkirt", s, x - 0.006, x + 0.006, CC.cap, CC.blue - 0.005, 0.008);
          sidePaint(m, "ccInside", s, x - 0.005, x + 0.005, CC.blue + 0.01, CC.belt - 0.03, 0.004);
        }
      }
      // gold lining on the maroon, the railway's name on a white label along the blue
      const [g0, g1, h0, h1] = [x0 + 0.06, x1 - 0.06, CC.blue + 0.045, CC.belt - 0.06];
      for (const [a, b, c, d] of [[g0, g1, h0, h0 + 0.01], [g0, g1, h1, h1 + 0.01], [g0, g0 + 0.01, h0 + 0.01, h1], [g1 - 0.01, g1, h0 + 0.01, h1]] as const) sidePaint(m, "ccGold", s, a, b, c, d, 0.006);
      sidePaint(m, "ccPanel", s, x0 + 0.14, x1 - 0.14, 0.68, 0.815, 0.011);
      onSide(m, "black", s, (x0 + x1) / 2, prof, smallText("SAN FRANCISCO MUNICIPAL RAILWAY", 0, 0.705, 0.085, powell ? 0.95 : 0.72, 0.24, powell ? 0.3 : 0.24), 0.015);
      if (powell) {
        // the car number toward the grip end, the framed advertisement, the small notice frame at the rear
        onSide(m, "ccGold", s, x1 - 0.42, prof, carNumber(l.number, 0, 1.0, 0.145), 0.008);
        const face = (y: number): number => W - 0.02 + 0.04 * ((y - 0.92) / 0.51);
        const board = (mat: string, a: number, b: number, y0: number, y1: number, off: number): void => {
          const z = (y: number): number => face(y) + off;
          m.facets(mat, [[a, y0, s * z(y0)], [b, y0, s * z(y0)], [b, y1, s * z(y1)], [a, y0, s * z(y0)], [b, y1, s * z(y1)], [a, y1, s * z(y1)]], [0, 0, s]);
        };
        const [a, b] = [x0 + 0.72, x1 - 0.8];
        const r: Uv[] = [[s * (W - 0.06), 0.92], [s * (W - 0.02), 0.92], [s * (W + 0.02), 1.43], [s * (W - 0.02), 1.43]];
        m.sweep("ccInside", "x", r, a, r, b);
        const mid = a + (b - a) * 0.42;
        board("ccSky", a + 0.03, mid, 0.95, 1.4, 0.005);
        board("ccPanel", mid, b - 0.03, 0.95, 1.4, 0.005);
        // a fish on the plain half, the catch on the other
        const fish = (k: number, q: number): Vec3 => { const y = 1.2 + q * 0.11; return [(a + mid) / 2 + k * 0.3, y, s * (face(y) + 0.01)]; };
        m.facets("ccNavy", [fish(-1, 0), fish(-0.3, 1), fish(0.6, 0), fish(-1, 0), fish(0.6, 0), fish(-0.3, -1), fish(0.5, 0), fish(1, 0.8), fish(1, -0.8)], [0, 0, s]);
        board("ccRed", mid + 0.5, mid + 0.95, 1.1, 1.37, 0.009);
        board("ccRed", mid + 0.12, mid + 0.4, 0.98, 1.16, 0.009);
        board("ccSign", mid + 0.3, mid + 0.62, 0.97, 1.07, 0.013);
        sidePaint(m, "ccFrame", s, x0 + 0.24, x0 + 0.54, 0.98, 1.38, 0.008);
        sidePaint(m, "ccInside", s, x0 + 0.29, x0 + 0.49, 1.04, 1.32, 0.012);
      }
    });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front bulkhead" : "rear bulkhead", () => {
      const x = e > 0 ? x1 : x0;
      // the doorway's dark opening in its varnished frame, the door's light within
      onWall(m, "ccFrame", x, e, archTris(-0.34, 0.34, CC.cap, 2.4, 0.16), 0.004);
      onWall(m, "ccInside", x, e, archTris(-0.29, 0.29, CC.cap, 2.35, 0.14), 0.008);
      onWall(m, "ccFrame", x, e, rectTris(-0.25, 0.25, CC.cap + 0.01, 2.1), 0.012);
      onWall(m, "glass", x, e, archTris(-0.19, 0.19, 1.5, 2.04, 0.05), 0.016);
      onWall(m, "ccReveal", x, e, rectTris(-0.18, 0.18, 0.78, 1.38, 0.014), 0.016);
      for (const q of [-1, 1]) {
        const uc = q * 0.66;
        onWall(m, "ccPanel", x, e, rectTris(uc - 0.3, uc + 0.3, 1.49, 2.34), 0.004);
        onWall(m, "ccFrame", x, e, archTris(uc - 0.265, uc + 0.265, 1.5, 2.3, 0.08), 0.008);
        onWall(m, "glass", x, e, archTris(uc - 0.21, uc + 0.21, 1.6, 2.25, 0.06), 0.012);
        // the brass guard bars
        for (const y of [1.7, 1.77, 1.84, 1.91]) onWall(m, "brass", x, e, rectTris(uc - 0.27, uc + 0.27, y, y + 0.014), 0.018);
        onWall(m, "ccGold", x, e, [...rectTris(uc - 0.27, uc + 0.27, 1.4, 1.41), ...rectTris(uc - 0.27, uc + 0.27, 0.93, 0.94), ...rectTris(uc - 0.27, uc - 0.26, 0.94, 1.4), ...rectTris(uc + 0.26, uc + 0.27, 0.94, 1.4)], 0.004);
      }
      // the corner poles by the entrance
      for (const s of [-1, 1]) grabPole(m, x + e * 0.03, s, 1.05, 1.98, [1.07, 1.97]);
    });
}

/** The running board along a grip section from xa to xb: the tread with its pale edge, the kick plate behind, the straps from the posts. */
function runningBoard(m: MeshBuilder, xa: number, xb: number, straps: readonly number[]): void {
  for (const s of [-1, 1]) {
    block(m, "ccStep", xa, xb, CC.step - 0.03, CC.step, ...side(s, 0.93, CC.bumper - 0.012));
    block(m, "ccPole", xa, xb, CC.step - 0.034, CC.step + 0.003, ...side(s, CC.bumper - 0.014, CC.bumper));
    m.facets("ccTread", rectTris(xa + 0.02, xb - 0.02, 1.0, CC.bumper - 0.025).map(([x, z]): Vec3 => [x, CC.step + 0.004, s * z]), [0, 1, 0]);
    block(m, "ccStep", xa + 0.03, xb - 0.03, CC.step, CC.step + 0.11, ...side(s, 0.93, 0.955));
    for (const x of straps) {
      block(m, "ccStep", x - 0.022, x + 0.022, CC.step, CC.cap - 0.02, ...side(s, CC.half + 0.008, CC.half + 0.022));
      block(m, "ccStep", x + 0.06, x + 0.1, CC.step + 0.05, CC.sill + 0.02, ...side(s, 0.9, 0.93));
    }
  }
}

/** The grip and brake levers in the well between the benches, about model x: leaned back, their grips black. */
function levers(m: MeshBuilder, x: number, e: number, red: boolean): void {
  const lever = (x0: number, z: number, top: number, lean: number, mat: string, r: number): void => {
    const knee: Vec3 = [x0 + e * lean * 0.5, 1.2, z], tip: Vec3 = [x0 + e * lean, top, z];
    m.rod("steel", [x0, CC.floor, z], knee, r, 5);
    m.rod(mat, knee, [tip[0] - e * 0.02, top - 0.14, z], r * 1.15, 5);
    m.rod(mat, [tip[0] - e * 0.02, top - 0.14, z], [tip[0] - e * 0.07, top, z], r * 1.25, 5);
  };
  lever(x, 0, 1.88, 0.24, "black", 0.026);
  lever(x - e * 0.07, 0.03, 1.7, 0.2, "black", 0.014);
  lever(x + e * 0.62, -0.12, 1.72, -0.3, red ? "ccRed" : "black", 0.024);
  lever(x + e * 0.7, 0.13, 1.68, -0.26, "black", 0.024);
  // the quadrant the grip's pawl holds in
  block(m, "black", x - 0.24, x + 0.24, CC.floor, CC.floor + 0.16, -0.05, 0.05);
}

export function cableCar(params?: ParamValues): MeshBuilder {
  const line = resolveParams(CABLE_CAR_PARAMS, params).livery!;
  const l = CABLE_LINES[line]!;
  const powell = line === "powell";
  const half = l.length / 2, W = CC.half;
  const [x0, x1] = l.saloon;
  const m = new MeshBuilder({ ...US_PALETTE, ...CC_PALETTE, ...l.palette });
  // the corner posts at the grip ends, behind the dash's corners
  const xc = half - 0.1 - END_BOW;
  const rear = l.doubleEnded ? -xc : -(half - 0.16 - END_BOW);
  m.scope("underframe", () => {
    // the floor following the bowed ends, the blue side sills, the pale edge of the open floor, the saloon's dark skirt
    const nose = endPlan(half - 0.15, W - 0.05).map(([x, z]): Uv => [x, z]);
    const ring = [...nose, ...nose.map(([x, z]): Uv => [-x, -z])].reverse();
    m.prism("ccDeck", ring, 0.53, CC.floor);
    m.cap("ccDeck", ring, 0.53, false);
    for (const s of [-1, 1]) {
      block(m, "ccTrim", l.doubleEnded ? -xc + 0.01 : x0, xc - 0.01, CC.sill, CC.cap - 0.02, ...side(s, W - 0.05, W));
      if (!l.doubleEnded) block(m, "black", rear, x0, 0.53, CC.cap - 0.02, ...side(s, W - 0.05, W - 0.01));
      block(m, "ccPole", x1, xc - 0.1, CC.cap - 0.02, CC.cap, ...side(s, W - 0.1, W + 0.006));
      if (l.doubleEnded) block(m, "ccPole", -xc + 0.1, x0, CC.cap - 0.02, CC.cap, ...side(s, W - 0.1, W + 0.006));
      block(m, "ccSkirt", x0, x1, CC.skirt, CC.sill, ...side(s, W - 0.07, W - 0.03));
    }
    // the frames' timbers between the trucks, and the grip's shank down to the slot
    for (const s of [-1, 1]) block(m, "black", l.doubleEnded ? -xc : rear, xc, 0.42, 0.53, ...side(s, 0.36, 0.46));
    for (const x of [x0 + 0.03, x1 - 0.03]) block(m, "black", x - 0.05, x + 0.05, 0.38, 0.53, -W + 0.07, W - 0.07);
    const gx = l.trucks[0];
    block(m, "steel", gx - 0.16, gx + 0.16, 0.06, 0.1, -0.035, 0.035);
    block(m, "steel", gx - 0.05, gx + 0.05, 0.1, 0.53, -0.012, 0.012);
  });
  m.scope("saloon", () => saloon(m, l, powell));
  m.scope("front grip section", () => gripSection(m, x1, xc, l.posts, !powell));
  m.scope("front running boards", () => runningBoard(m, x1 - 0.14, xc - 0.14, l.posts));
  m.scope("front end", () => gripEnd(m, half, powell, l.number));
  if (l.doubleEnded) {
    m.scope("rear grip section", () => m.turned(0, () => gripSection(m, -x0, xc, l.posts, true)));
    m.scope("rear running boards", () => m.turned(0, () => runningBoard(m, -x0 - 0.14, xc - 0.14, l.posts)));
    m.scope("rear end", () => m.turned(0, () => gripEnd(m, half, false, l.number)));
  } else m.scope("rear platform", () => m.turned(0, () => rearPlatform(m, half, -x0, l.number)));
  m.scope("levers", () => {
    levers(m, powell ? 2.5 : 2.3, 1, powell);
    if (l.doubleEnded) levers(m, -2.3, -1, false);
  });
  m.scope("roof", () => {
    lowerRoof(m, half, "ccBody", powell ? 0.045 : 0.08);
    // the clerestory stands from 1.45 m behind the grip end's corner to over the saloon's rear
    const c1 = powell ? 2.52 : half - 1.0, c0 = powell ? -2.95 : -(half - 1.0);
    clerestory(m, c0, c1, !powell);
    if (powell) {
      hoodedEnd(m, c1, 3.28);
      hoodedEnd(m, c0, -3.52);
      roofBell(m, 2.98, 0.16, 2.82, 3.03);
      routeBoards(m, -1.45, 2.14);
    } else {
      for (const e of [1, -1]) roofBell(m, e * (c1 - 0.35), 0, CC.top - 0.05, 3.2);
      letterboards(m, half, l.number);
    }
    cornerLamps(m, half, powell ? "ccAmber" : "lampRed");
    m.turned(0, () => cornerLamps(m, half, "lampRed"));
  });
  m.scope("trucks", () => {
    m.scope("front truck", () => m.bogie(() => cableTruck(m, l.trucks[0], l.axle)));
    m.scope("rear truck", () => m.bogie(() => cableTruck(m, l.trucks[1], l.axle)));
  });
  return m;
}

export function cableCarLod(params?: ParamValues): MeshBuilder {
  const line = resolveParams(CABLE_CAR_PARAMS, params).livery!;
  const l = CABLE_LINES[line]!;
  const half = l.length / 2, W = CC.half;
  const [x0, x1] = l.saloon;
  const powell = line === "powell", dash = powell ? "ccPanel" : "ccBody";
  // two bodies: the upright car - the open sections' benches under a dark opening, the saloon's maroon panel and
  // window band - and over it the roofs, drawn together from the overhanging eave up to the clerestory
  const open: LodBand[] = [[CC.skirt, 0.67, "ccTrim"], [0.67, 1.44, "ccWood"], [1.44, CC.eave, LOD_GLASS]];
  const closed: LodBand[] = [[CC.skirt, CC.blue, "ccTrim"], [CC.blue, CC.belt, "ccBody"], [CC.belt, 2.34, LOD_GLASS], [2.34, CC.eave, "ccPanel"]];
  const ends: LodBand[] = [[CC.skirt, 0.67, "black"], [0.67, 1.47, dash], [1.47, CC.eave, LOD_GLASS]];
  const upright = (e: number): Table => [[CC.skirt, e * (half - 0.05)], [CC.eave, e * (half - 0.05)]];
  const body: UnitBody = {
    y0: CC.skirt, hw: [[CC.skirt, W + 0.02], [CC.eave, W + 0.02]], side: open, roof: "ccRoof",
    front: { tip: upright(1), paint: ends }, rear: { tip: upright(-1), paint: ends }, cabs: [{ x0, x1, side: closed }],
  };
  const slope = (e: number, x: number): Table => [[CC.eave, e * half], [2.74, x], [CC.top, x]];
  const roofs: UnitBody = {
    y0: CC.eave, hw: [[CC.eave, CC.roof], [2.74, CC.clereHalf + 0.12], [CC.top, CC.clereHalf + 0.06]], side: [[CC.eave, CC.top, "ccRoof"]], roof: "ccRoof",
    front: { tip: slope(1, powell ? 3.0 : half - 0.8) }, rear: { tip: slope(-1, powell ? -3.3 : 0.8 - half) },
  };
  const parts: LodPart[] = bogieParts([[l.trucks[0], 0.9], [l.trucks[1], 0.9]], CC.skirt);
  return fitUnit({ palette: { ...US_PALETTE, ...CC_PALETTE, ...l.palette }, bodies: [body, roofs], parts }, 100);
}
