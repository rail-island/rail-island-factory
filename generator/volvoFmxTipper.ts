// The Volvo FMX 8x4 tipper's body, running gear and wheels (docs/models/world-trucks-detail.md);
// the cab is worldTruckVolvoFmx.ts. Metres, +X forward; `u` back from the bumper's front.
//
// The body is the tall steel bin of photo-volvo-truck-with-gravel-minsk (160 px/m along the
// truck): floor 1.40 m, rail 3.00 m, the canopy's lip 3.45 m over the cab's back; steep sides
// of three leaning ribs between broad end posts, a 0.3 m rail and a 0.33 m lower band, the
// panels sunk 8 cm between them over a sloping ledge; both ends lean, the bottom further back
// (front wall u 2.36 to 2.95, tailgate 8.85 to 9.20). The spare wheel behind the cab
// is photo-volvo-fmx-420-tipper's; the tanks, the guard rails and the box between the
// steered axles both photographs'; the blue ring on the steered wheels photo-20200507's.

import type { Vec3 } from "./meshCore.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { BULK_LOOKS } from "./loadKit.ts";
import { rollWheels } from "./rolling.ts";
import { strokeText } from "./strokeFont.ts";
import { axleY, ord, sweepR, tyreWidth, TYRE_SIDES, type BodySpec, type Kit, type OwnBodyPlace, type TruckSpec, type WheelPlace } from "./truckKit.ts";

/** The bin's front and rear edges, u at its rail and at its floor. */
const FRONT: [number, number] = [2.36, 2.95];
const REAR: [number, number] = [8.85, 9.2];
/** The side's half width at the rail and at the floor; how deep the panels are sunk. */
const HALF: [number, number] = [1.25, 1.13];
const SUNK = 0.08;
const RAIL = 0.3;
const BAND = 0.33;

/** The tipping body with its loads, everything between the cab and the tail that is not the kit's frame. */
export function volvoFmxBin(k: Kit, b: BodySpec, p: OwnBodyPlace): void {
  const X = (u: number): number => p.ox - u;
  const [F, T] = [b.floor, b.top];
  /** From the rail (0) down to the floor (1). */
  const f = (y: number): number => (T - y) / (T - F);
  const mix = ([a, c]: readonly [number, number], y: number): number => a + (c - a) * f(y);
  const zo = (y: number): number => mix(HALF, y);
  const uf = (y: number): number => mix(FRONT, y);
  const ur = (y: number): number => mix(REAR, y);
  /** A flat piece of a side's frame, u0..u1 at its foot and head, standing `out` of the outer plane. */
  const frame = (mat: string, s: number, y0: number, y1: number, foot: [number, number], head: [number, number], out = 0, depth = SUNK + 0.01): void =>
    k.slab(mat, ([[foot[0], y0], [foot[1], y0], [head[1], y1], [head[0], y1]] as const).map(([u, y]): Vec3 => [X(u), y, s * (zo(y) + out)]), [0, 0, -s * depth]);

  k.m.scope("bin", () => {
    // the panels, the sides' sheet: closed from the front wall to the tailgate
    for (const s of [-1, 1]) {
      frame("body2", s, F + 0.01, T - 0.02, [uf(F) + 0.02, ur(F) - 0.02], [uf(T - 0.02) + 0.02, ur(T - 0.02) - 0.02], -SUNK, 0.05);
      const [yb, yr] = [F + BAND, T - RAIL];
      frame("body", s, yr, T, [uf(yr), ur(yr)], [uf(T), ur(T)]);
      frame("body", s, F, yb, [uf(F), ur(F)], [uf(yb), ur(yb)]);
      // the end posts and the ribs, wider at the foot, leaning back towards it, their flanks sloping to the panels
      const rib = (foot: [number, number], head: [number, number], flare: [number, number]): void => {
        const at = (u: number, y: number, out: number): Vec3 => [X(u), y, s * (zo(y) + out)];
        const [a, c, d, e] = [at(foot[0], yb, 0), at(foot[1], yb, 0), at(head[1], yr, 0), at(head[0], yr, 0)];
        const flank = (u0: number, u1: number, by: number, p0: Vec3, p1: Vec3): void =>
          k.m.facets("body", [p0, p1, at(u1 + by, yr, -SUNK - 0.005), p0, at(u1 + by, yr, -SUNK - 0.005), at(u0 + by, yb, -SUNK - 0.005)], [-Math.sign(by), 0, s]);
        k.m.facets("body", [a, c, d, a, d, e], [0, 0, s]);
        if (flare[0]) flank(foot[0], head[0], -flare[0], a, e);
        if (flare[1]) flank(foot[1], head[1], flare[1], c, d);
      };
      rib([uf(yb), uf(yb) + 0.36], [uf(yr), uf(yr) + 0.36], [0, 0.09]);
      rib([ur(yb) - 0.34, ur(yb)], [ur(yr) - 0.36, ur(yr)], [0.09, 0]);
      for (const u of [4.28, 5.72, 7.16]) rib([u + 0.16, u + 0.4], [u + 0.02, u + 0.2], [0.08, 0.08]);
      for (const [u, e] of [[uf, 1], [ur, -1]] as const) k.m.facets("body", [[X(u(yb)), yb, s * zo(yb)], [X(u(yr)), yr, s * zo(yr)], [X(u(yr)), yr, s * (zo(yr) - 0.12)], [X(u(yb)), yb, s * zo(yb)], [X(u(yr)), yr, s * (zo(yr) - 0.12)], [X(u(yb)), yb, s * (zo(yb) - 0.12)]], [e, 0, 0]);
      // the ledge under the panels
      const [zi, ze] = [zo(yb) - SUNK - 0.01, zo(yb) - 0.004];
      const ledge: Ring = [[s * zi, yb + 0.13], [s * zi, yb - 0.02], [s * ze, yb - 0.02]];
      k.m.sweep("body", "x", s > 0 ? ledge : [...ledge].reverse(), X(ur(yb) - 0.3), s > 0 ? ledge : [...ledge].reverse(), X(uf(yb) + 0.35));
      // the rail's edge, the reflecting strips along the band
      k.blk("body2", X(ur(T) - 0.005), X(uf(T) + 0.4), T - 0.05, T + 0.015, ...ord(s * (HALF[0] - 0.075), s * (HALF[0] + 0.02)));
      for (const [a, c] of [[3.05, 5.9], [6.0, 8.95]] as const) frame("plate", s, F + 0.07, F + 0.125, [a, c], [a, c], 0.008, 0.02);
    }
    k.blk("body", X(ur(F) - 0.02), X(uf(F) + 0.02), F - 0.02, F + 0.05, -HALF[1] + 0.06, HALF[1] - 0.06);
    // the front wall and the tailgate, each a leaning sheet with its stiffeners
    const across = (mat: string, u: (y: number) => number, y0: number, y1: number, z0: number, z1: number, out: number, depth: number): void =>
      k.slab(mat, [[X(u(y0)) + out, y0, z0], [X(u(y0)) + out, y0, z1], [X(u(y1)) + out, y1, z1], [X(u(y1)) + out, y1, z0]], [depth, 0, 0]);
    const wall = (u: (y: number) => number, e: number): void => {
      k.slab("body", [[X(u(F)), F - 0.01, -zo(F) + 0.012], [X(u(F)), F - 0.01, zo(F) - 0.012], [X(u(T)), T - 0.01, zo(T) - 0.012], [X(u(T)), T - 0.01, -zo(T) + 0.012]], [-e * 0.06, 0, 0]);
      for (const z of [-0.98, -0.36, 0.36, 0.98]) across("body", u, F + 0.03, T - 0.06, z - 0.05, z + 0.05, e * 0.06, -e * 0.08);
      for (const y of [F + 0.08, (F + T) / 2, T - 0.2]) across("body2", u, y, y + 0.12, -1.06, 1.06, e * 0.075, -e * 0.1);
    };
    wall(uf, 1);
    wall(ur, -1);
    // the tailgate's top hinges and foot latches
    for (const s of [-1, 1]) {
      k.blk("body2", X(REAR[0] + 0.1), X(REAR[0] - 0.2), T + 0.005, T + 0.075, ...ord(s * 1.17, s * 1.235));
      k.blk("steel", X(REAR[1] + 0.1), X(REAR[1] - 0.06), F - 0.07, F + 0.03, ...ord(s * 0.8, s * 0.94));
    }
    // the canopy: a board leaning forward over the cab's back, its gussets on the rails, its lip
    const lip = T + 0.45;
    const [ub, ul] = [FRONT[0], 2.03];
    const zc = HALF[0] - 0.01;
    k.slab("body", [[X(ub) - 0.01, T - 0.03, -zc], [X(ub) - 0.01, T - 0.03, zc], [X(ul), lip, zc], [X(ul), lip, -zc]], [-0.06, 0, 0]);
    k.blk("body", X(ul + 0.12), X(ul) + 0.03, lip - 0.03, lip + 0.02, -zc - 0.015, zc + 0.015);
    for (const z of [-0.8, -0.27, 0.27, 0.8]) k.slab("body2", [[X(ub) + 0.03, T - 0.03, z - 0.03], [X(ub) + 0.03, T - 0.03, z + 0.03], [X(ul) + 0.03, lip - 0.06, z + 0.03], [X(ul) + 0.03, lip - 0.06, z - 0.03]], [-0.06, 0, 0]);
    for (const s of [-1, 1]) {
      k.slab("body", [[X(ub + 0.55), T - 0.02, s * (zc + 0.004)], [X(ub + 0.0), T - 0.02, s * (zc + 0.004)], [X(ul + 0.01), lip - 0.02, s * (zc + 0.004)], [X(ul + 0.36), lip - 0.02, s * (zc + 0.004)]], [0, 0, -s * 0.05]);
      k.sidePanel("plate", s, zc + 0.004, X(ul + 0.36), X(ul + 0.1), lip - 0.12, lip - 0.07, 0.006, 0.02);
    }
    k.keep("body", X(ur(F)), X(FRONT[1]), F, T, -HALF[0], HALF[0]);
    k.keep("body", X(FRONT[1]), X(FRONT[0]), (F + T) / 2, T, -HALF[0], HALF[0], 26);
    k.keep("body", X(2.6), X(ul), T, lip, -zc, zc, 29);
  });

  // the bulk heaps, one per look, inside the leaning walls (docs/models/loads.md)
  const fl = F + 0.05;
  const zi = (y: number): number => zo(y) - SUNK - 0.06;
  if (b.load === "gravel") {
    const [y0, ys] = [fl + 0.004, T - 0.12];
    // a section of the heap: its crown `c` above the shoulder line
    const sec = (c: number): Ring => [[-zi(y0), y0], [zi(y0), y0], [zi(ys), ys], [0.62, ys + c * 0.78], [0, ys + c], [-0.62, ys + c * 0.78], [-zi(ys), ys]];
    for (const look of BULK_LOOKS) k.load(look.commodities, X((FRONT[1] + REAR[0]) / 2), fl, () => k.m.scope("heap", () => {
      const a = X(REAR[0] - 0.02);
      const z = X(FRONT[1] + 0.09);
      const cuts: Array<[number, number]> = [[a, 0.05], [a + 1.0, 0.3], [(a + z) / 2, 0.4], [z - 0.9, 0.34], [z, 0.1]];
      for (let i = 0; i + 1 < cuts.length; i++) k.m.sweep(look.mat, "x", sec(cuts[i]![1]), cuts[i]![0], sec(cuts[i + 1]![1]), cuts[i + 1]![0], false);
      // the ends, and the wedge up the front wall's slope
      const end = (x: number, c: number, e: number): void => {
        const r = sec(c).map(([w, y]): Vec3 => [x, y, w]);
        k.m.facets(look.mat, r.slice(1, -1).flatMap((q, i) => [r[0]!, q, r[i + 2]!]), [e, 0, 0]);
      };
      end(a, 0.05, -1);
      end(z, 0.1, 1);
      const yw = F + 0.9;
      k.slab(look.mat, [[z - 0.02, yw, -zi(yw) + 0.02], [z - 0.02, yw, zi(yw) - 0.02], [X(uf(ys) + 0.1), ys, zi(ys) - 0.02], [X(uf(ys) + 0.1), ys, -zi(ys) + 0.02]], [-0.05, 0, 0]);
      k.slab(look.mat, [[z - 0.03, ys + 0.09, -0.6], [z - 0.03, ys + 0.09, 0.6], [X(uf(ys) + 0.11), ys - 0.002, zi(ys) - 0.02], [X(uf(ys) + 0.11), ys - 0.002, -zi(ys) + 0.02]], [0, -0.05, 0]);
      k.keep(look.mat, a, z, ys - 0.1, ys + 0.3, -0.95, 0.95);
    }));
  }

  k.m.scope("subframe", () => {
    // the tipping frame's two beams on the truck's, the bearers under the floor, the rear hinge
    k.pair("chassis", X(9.1), X(2.75), p.frame - 0.01, F - 0.08, 0.27, 0.41);
    for (let u = 3.15; u < 9.1; u += 0.72) k.blk("body2", X(u + 0.05), X(u - 0.05), F - 0.1, F - 0.01, -1.02, 1.02);
    k.cylZ("steel", X(9.0), p.frame + 0.08, -0.62, 0.62, 0.06, 8);
    // the telescopic ram ahead of the front wall, on its cross beam
    k.blk("chassis", X(2.42), X(2.16), p.frame - 0.12, p.frame + 0.12, -0.5, 0.5);
    k.rod("steel", [X(2.27), p.frame, 0.12], [X(2.33), 2.1, 0.12], 0.115, 8);
    k.rod("chrome", [X(2.33), 2.08, 0.12], [X(2.36), 2.62, 0.12], 0.085, 8);
    k.blk("steel", X(2.62), X(2.3), 2.56, 2.72, -0.02, 0.26);
  });
  behindCab(k, X, p);
}

/** The spare wheel, the oil tank and the exhaust stack between the cab and the bin. */
function behindCab(k: Kit, X: (u: number) => number, p: OwnBodyPlace): void {
  k.m.scope("spare wheel", () => {
    const ring = (r: number): Ring => Array.from({ length: 16 }, (_, i) => [-0.66 + r * Math.cos((i * Math.PI) / 8), 1.86 + r * Math.sin((i * Math.PI) / 8)]);
    k.m.sweep("rubber", "x", ring(0.5), X(2.36), ring(0.5), X(2.05));
    k.m.sweep("alloy", "x", ring(0.31), X(2.2), ring(0.31), X(2.05) + 0.012);
    k.m.sweep("hub", "x", ring(0.12), X(2.15), ring(0.12), X(2.05) + 0.03);
    k.blk("chassis", X(2.4), X(2.1), 1.14, 1.4, -0.95, -0.4);
  });
  k.blk("chassis", X(2.5), X(2.08), 1.14, 1.78, 0.32, 0.82);
  k.blk("steel", X(2.32), X(2.24), 1.76, 1.84, 0.5, 0.62);
  k.m.scope("exhaust stack", () => {
    const x = X(1.96);
    k.rod("steel", [x, p.frame - 0.1, 1.02], [x, 3.18, 1.02], 0.062, 8);
    k.rod("steel", [x, 3.16, 1.02], [x - 0.01, 3.34, 1.05], 0.062, 8);
    k.rod("steel", [x - 0.01, 3.32, 1.045], [x - 0.02, 3.46, 1.14], 0.06, 8);
    k.blk("trim", x - 0.075, x + 0.075, 1.75, 2.7, 1.05, 1.1);
    k.blk("chassis", x - 0.05, x + 0.12, 1.3, 1.38, 0.9, 1.0);
  });
  k.keep("steel", X(2.03), X(1.89), p.frame, 3.45, 0.95, 1.09, 10);
  k.keep("rubber", X(2.36), X(2.05), 1.4, 2.36, -1.16, -0.16, 9);
}

/** What hangs on the frame between and beside the wheels: springs, shafts, tanks, boxes, guards, arches. */
export function volvoFmxUnderframe(k: Kit, s: TruckSpec, p: OwnBodyPlace): void {
  const X = (u: number): number => p.ox - u;
  const c = s.chassis;
  const r = c.wheel;
  const [w, zo, ay] = [tyreWidth(r), s.cab.width / 2 - 0.02, axleY(r)];
  const R = sweepR(r, w);
  const under = p.frame - 0.28;
  const [a1, a2, b1, b2] = c.axles.map((a) => a.at) as [number, number, number, number];
  k.m.scope("springs and axles", () => {
    for (const u of [a1, a2]) {
      k.blk("chassis", X(u) - 0.075, X(u) + 0.075, ay - 0.12, ay + 0.05, -0.74, 0.74);
      for (const [l, y0, y1] of [[0.62, under - 0.055, under + 0.01], [0.42, under - 0.11, under - 0.05], [0.2, ay + 0.04, under - 0.1]] as const) k.pair("chassis", X(u) - l, X(u) + l, y0, y1, 0.29, 0.38);
    }
    // the bogie: a spring pack across both axles on its trunnion, the torque rods, the shafts
    const mid = (b1 + b2) / 2;
    k.pair("chassis", X(b2) - 0.12, X(b1) + 0.12, ay + 0.1, ay + 0.24, 0.3, 0.41);
    k.pair("chassis", X(mid) - 0.45, X(mid) + 0.45, ay + 0.22, under + 0.02, 0.3, 0.41);
    k.pair("chassis", X(mid) - 0.16, X(mid) + 0.16, ay - 0.12, ay + 0.12, 0.28, 0.46);
    for (const [u, e] of [[b1, -1], [b2, 1]] as const) for (const z of [-0.24, 0.24]) k.rod("steel", [X(u), ay - 0.1, z], [X(mid + e * -0.1), ay - 0.08, z], 0.035, 5);
    k.rod("steel", [X(a2 - 0.9), 0.82, 0], [X(b1), ay + 0.05, 0], 0.055, 8);
    k.rod("steel", [X(b1), ay + 0.05, 0], [X(b2), ay + 0.05, 0], 0.05, 8);
    for (const u of [2.9, 4.4, 5.6, 8.9]) k.blk("chassis", X(u + 0.05), X(u - 0.05), p.frame - 0.25, p.frame - 0.03, -0.36, 0.36);
    // the drive axles' differentials, closed below
    for (const u of [b1, b2]) k.m.cap("chassis", ngon(8, 0.2, Math.PI / 8, X(u), 0), ay - 0.2, false);
    // the tail: the brackets that carry the underrun bar
    k.pair("chassis", X(9.24), X(9.02), 0.42, p.frame - 0.2, 0.3, 0.41);
    // the front plate's number again, on the kit's rear plate
    k.m.facets("seam", strokeText("FMX-420", -0.215, 0.48, 0.062, 0.044, 0.018, false, 0.01).map(([z, y]): Vec3 => [X(c.length) - 0.016, y, z]), [-1, 0, 0]);
  });
  k.m.scope("arches", () => {
    for (const s1 of [-1, 1]) {
      const across = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void => {
        const [z0, z1] = ord(s1 * a, s1 * b);
        k.blk(mat, x0, x1, y0, y1, z0, z1);
      };
      // a broad lip on the second steered axle's guard, then a round guard over each drive axle
      const arc = (u: number, rad: number, a0: number, a1: number, n: number): Array<[number, number]> => Array.from({ length: n + 1 }, (_, i) => {
        const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
        return [X(u) + rad * Math.cos(a), ay + rad * Math.sin(a)];
      });
      archBand(k, "bumper", arc(a2, R + 0.1, 34, 150, 6), arc(a2, R + 0.045, 34, 150, 6), s1, 1.05, 1.274);
      for (const u of [b1, b2]) {
        archBand(k, "bumper", arc(u, r + 0.12, 14, 166, 7), arc(u, r + 0.08, 14, 166, 7), s1, zo - 2 * w - 0.05, zo + 0.04);
        across("steel", X(u) - 0.03, X(u) + 0.03, ay + r + 0.06, p.frame - 0.01, 0.38, 0.6);
      }
      for (const u of [a2 + R + 0.03, b2 + r + 0.1]) across("trim", X(u) - 0.03, X(u), 0.22, 0.75, zo - (u > 8 ? 2 * w : w), zo + 0.02);
    }
  });
  k.m.scope("tanks and guards", () => {
    /** A tank or box along the frame, its edges chamfered by `e`. */
    const tank = (mat: string, s1: number, u0: number, u1: number, y0: number, y1: number, z1: number, e: number, zi = 0.56): void => {
      const pts: Array<[number, number]> = [[zi, y0], [z1 - e, y0], [z1, y0 + e], [z1, y1 - e], [z1 - e, y1], [zi, y1]];
      const ring = pts.map(([a, y]): [number, number] => [s1 * a, y]);
      if (s1 < 0) ring.reverse();
      k.m.sweep(mat, "x", ring, X(u1), ring, X(u0));
    };
    for (const s1 of [-1, 1]) {
      const across = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void => {
        const [z0, z1] = ord(s1 * a, s1 * b);
        k.blk(mat, x0, x1, y0, y1, z0, z1);
      };
      const keepAcross = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, b: number, rank: number): void => {
        const [z0, z1] = ord(s1 * a, s1 * b);
        k.keep(mat, x0, x1, y0, y1, z0, z1, rank);
      };
      // the box between the steered axles: its cover with raised pads, the maker's name, a side marker
      const [u0, u1] = [a1 + R + 0.12, a2 - R - 0.06];
      tank("steel", s1, u0, u1, 0.5, 1.2, 1.17, 0.05);
      k.sidePanel("alloy", s1, 1.17, X(u1 - 0.04), X(u0 + 0.04), 0.56, 1.14, 0.025, 0.04);
      k.sidePanel("steel", s1, 1.195, X(u1 - 0.08), X(u0 + 0.08), 0.62, 0.8, 0.01, 0.02);
      k.sidePanel("steel", s1, 1.195, X(u1 - 0.08), X(u0 + 0.08), 0.96, 1.09, 0.01, 0.02);
      const um = (u0 + u1) / 2;
      k.m.facets("trim", strokeText("VOLVO", X(um) - s1 * 0.13, 0.85, 0.05, 0.04, 0.015, s1 < 0, 0.01).map(([x, y]): Vec3 => [x, y, s1 * 1.199]), [0, 0, s1]);
      k.sidePanel("marker", s1, 1.195, X(u0 + 0.15), X(u0 + 0.06), 1.1, 1.135, 0.012, 0.02);
      // the fuel tank with its straps on the right, tank and battery box on the left
      const [t0, t1] = [a2 + R + 0.1, b1 - R - 0.02];
      const cut = s1 > 0 ? t0 + 1.12 : t0 + 0.92;
      tank("alloy", s1, t0, cut, 0.5, 1.1, 1.13, 0.12);
      for (const u of [t0 + 0.2, cut - 0.2]) tank("trim", s1, u - 0.03, u + 0.03, 0.488, 1.112, 1.142, 0.12, 0.57);
      k.cylY("trim", X(t0 + 0.42), s1 * 0.9, 1.09, 1.14, 0.06, 8);
      if (s1 > 0) for (const y of [0.62, 0.92]) k.cylX("steel", X(t1), X(cut + 0.06), y, 0.92, 0.13, 8);
      else tank("steel", s1, cut + 0.06, t1, 0.52, 1.1, 1.12, 0.03);
      // the side guard: two rails on posts
      for (const y of [0.48, 0.84]) across("alloy", X(t1 + 0.02), X(t0 - 0.06), y, y + 0.09, 1.165, 1.195);
      for (const u of [t0 + 0.1, t1 - 0.12]) across("steel", X(u + 0.03), X(u - 0.03), 0.46, p.frame - 0.06, 1.14, 1.168);
      for (const u of [t0 + 0.02, t1 - 0.06]) across("marker", X(u + 0.04), X(u - 0.04), 0.97, 1.02, 1.13, 1.18);
      for (const u of [t0 + 0.1, t1 - 0.12]) across("chassis", X(u + 0.03), X(u - 0.03), p.frame - 0.16, p.frame - 0.06, 0.35, 1.15);
      keepAcross("alloy", X(t1), X(t0), 0.48, 1.1, 0.56, 1.17, 14);
      keepAcross("steel", X(u1), X(u0), 0.5, 1.2, 0.56, 1.17, 12);
    }
  });
}

/** An arch over a wheel between two polylines in (x, y), front to back, standing across |z| `za` to `zb` on side `s`; closed. */
export function archBand(k: Kit, mat: string, outer: ReadonlyArray<readonly [number, number]>, inner: ReadonlyArray<readonly [number, number]>, s: number, za: number, zb: number): void {
  const n = outer.length;
  const P = ([x, y]: readonly [number, number], z: number): Vec3 => [x, y, s * z];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3): void => k.m.facets(mat, [a, b, c, a, c, d], out);
  for (let i = 0; i + 1 < n; i++) {
    const [a, b, c, d] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
    const out: Vec3 = [a[0] + b[0] - c[0] - d[0], a[1] + b[1] - c[1] - d[1], 0];
    quad(P(a, za), P(b, za), P(b, zb), P(a, zb), out);
    quad(P(d, za), P(c, za), P(c, zb), P(d, zb), [-out[0], -out[1], 0]);
    quad(P(a, zb), P(b, zb), P(c, zb), P(d, zb), [0, 0, s]);
    quad(P(a, za), P(b, za), P(c, za), P(d, za), [0, 0, -s]);
  }
  for (const [i, j] of [[0, 1], [n - 1, n - 2]] as const)
    quad(P(outer[i]!, za), P(outer[i]!, zb), P(inner[i]!, zb), P(inner[i]!, za), [outer[i]![0] - outer[j]![0], outer[i]![1] - outer[j]![1], 0]);
}

/** Surfaces of revolution about a wheel's axle: `[d, r, mat]` rows, d outwards from the inner face; row i's material fills i-1 to i. */
export function lathe(k: Kit, x: number, y: number, zi: number, face: number, rows: ReadonlyArray<readonly [number, number, string?]>, n: number): void {
  const P = ([d, r]: readonly [number, number, string?], a: number): Vec3 => [x + r * Math.cos(a), y + r * Math.sin(a), zi + face * d];
  for (let i = 1; i < rows.length; i++) {
    const [p, q] = [rows[i - 1]!, rows[i]!];
    for (let j = 0; j < n; j++) {
      const [a, b] = [((j - 0.5) * 2 * Math.PI) / n, ((j + 0.5) * 2 * Math.PI) / n];
      const m = (a + b) / 2;
      const out: Vec3 = [(q[0] - p[0]) * Math.cos(m), (q[0] - p[0]) * Math.sin(m), face * (p[1] - q[1])];
      const quad = [P(p, a), P(p, b), P(q, b), P(q, a)] as const;
      k.m.facets(q[2]!, [...(p[1] > 0 ? [quad[0], quad[1], quad[2]] : []), ...(q[1] > 0 ? [quad[0], quad[2], quad[3]] : [])], out);
    }
  }
}

/** The rolling part of a wheel. */
const spinName = (w: WheelPlace): string => `wheel-${w.steer ? "front" : "rear"}${w.steer && w.nth === 1 ? "" : `-${w.nth}`}-${w.side < 0 ? "left" : "right"}${w.steer ? "-spin" : ""}`;

/**
 * A wheel: the tyre with its shoulders, and in it as a rolling part the rim - a steered wheel's
 * with the cab-coloured ring of ten nuts near its face, a drive wheel's deep dish round its hub drum.
 */
export function volvoFmxWheel(k: Kit, x: number, r: number, z0: number, z1: number, at: WheelPlace): void {
  const ay = axleY(r);
  const W = z1 - z0;
  const f = at.side;
  const zi = f > 0 ? z0 : z1;
  if (!at.outer) {
    lathe(k, x, ay, zi, f, [[0, 0], [0, r, "rubber"], [W, r, "rubber"], [W, 0, "rubber"]], TYRE_SIDES);
    return;
  }
  lathe(k, x, ay, zi, f, [[0, 0], [0, r, "rubber"], [W - 0.045, r, "rubber"], [W, 0.92 * r, "rubber"], [W - 0.004, 0.6 * r, "rubber"]], TYRE_SIDES);
  k.m.spin(spinName(at), [x, ay, (z0 + z1) / 2], () => {
    const nut = at.steer ? W - 0.012 : W - 0.125;
    lathe(k, x, ay, zi, f, at.steer
      ? [[W - 0.02, 0.635 * r], [W + 0.006, 0.61 * r, "alloy"], [W - 0.05, 0.54 * r, "alloy"], [W - 0.07, 0.42 * r, "seam"], [nut, 0.42 * r, "rim"], [nut, 0.21 * r, "rim"], [W + 0.006, 0.19 * r, "hub"], [W + 0.006, 0, "hub"]]
      : [[W - 0.02, 0.635 * r], [W + 0.006, 0.61 * r, "alloy"], [W - 0.12, 0.53 * r, "alloy"], [nut, 0.27 * r, "steel"], [W - 0.03, 0.23 * r, "hub"], [W - 0.03, 0, "hub"]], 12);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const rc = (at.steer ? 0.315 : 0.35) * r;
      const c: [number, number] = [x + rc * Math.cos(a), ay + rc * Math.sin(a)];
      // a nut as a blunt point: four faces from its foot on the ring to its tip
      const foot = Array.from({ length: 4 }, (_, j): Vec3 => [c[0] + 0.025 * Math.cos(a + (j * Math.PI) / 2), c[1] + 0.025 * Math.sin(a + (j * Math.PI) / 2), zi + f * (nut - 0.003)]);
      foot.forEach((v, j) => k.m.facets("chrome", [v, foot[(j + 1) % 4]!, [c[0], c[1], zi + f * (nut + 0.02)]], [0, 0, f]));
    }
  });
}

/** Adds the rolling clip to a built truck whose wheels volvoFmxWheel drew. */
export function rollFmx(m: MeshBuilder, r: number): MeshBuilder {
  const names = (steer: boolean, nth: number): string[] => [-1, 1].map((side) => spinName({ steer, nth, side, outer: true }));
  rollWheels(m, [...names(true, 1), ...names(true, 2), ...names(false, 1), ...names(false, 2)], 2 * r);
  return m;
}
