// The Volvo FH16's tractor under the cab (volvoFh16Cab.ts), its wheels and its two trailers
// (docs/models/world-trucks-detail.md, veh-volvo-fh16). Metres, +X forward; on the tractor `u`
// is metres back from the bumper's front, on a trailer metres back from the trailer's front.
//
// The tractor behind the low loader is photo-sattel-tieflader's heavy haulage one: deep side
// deflectors with the steel cupboards and the tank between them, open tanks along the frame. With
// the curtainsider it wears the fairings of the Biotta and Kysucke Nove Mesto photographs. The low
// loader is the Langendorf of photo-sattel-tieflader: the gooseneck's upright frame with its wooden
// boards, the plank floor between blue beams with white reflectors, the two tread-plate decks over
// the wheels with the trough between them, arched sides, the red band and lamps across the tail.
// Its heights stay the published configuration's: well 0.92 m, rear deck 1.43 m.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Step } from "./loadPart.ts";
import { rollWheels } from "./rolling.ts";
import { strokeText } from "./strokeFont.ts";
import { flatbedLoads } from "./truckBodies.ts";
import { flatLogs, flatTubes } from "./truckLoads.ts";
import { axleY, ord, sweepR, tyreWidth, TYRE_SIDES, type BodySpec, type Kit, type OwnFittingsAt, type TrailerBodyPlace, type WheelPlace } from "./truckKit.ts";
import type { Pt } from "./truckSkin.ts";
import { archPlate } from "./volvoFh16Cab.ts";

/** A box on side `s`, |z| from a to b. */
function sideBox(k: Kit, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void {
  const z = ord(s * a, s * b);
  k.blk(mat, x0, x1, y0, y1, z[0], z[1]);
}

/** A flat marking on side `s`, one-sided: a reflector, a strap, a shut line. */
function mark(k: Kit, mat: string, s: number, z: number, x0: number, x1: number, y0: number, y1: number, proud = 0.005): void {
  const at = (x: number, y: number): Vec3 => [x, y, s * (z + proud)];
  k.m.facets(mat, [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y0), at(x1, y1), at(x0, y1)], [0, 0, s]);
}
/** The same on a wall facing the rear. */
function rearMark(k: Kit, mat: string, x: number, za: number, zb: number, y0: number, y1: number, proud = 0.005): void {
  const at = (z: number, y: number): Vec3 => [x - proud, y, z];
  k.m.facets(mat, [at(za, y0), at(zb, y0), at(zb, y1), at(za, y0), at(zb, y1), at(za, y1)], [-1, 0, 0]);
}

/** A tank or locker along the frame on side `s`, |z| zi to zo, its outer edges chamfered by `e`. */
function tank(k: Kit, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, zi: number, zo: number, e: number): void {
  const ring = ([[zi, y0], [zo - e, y0], [zo, y0 + e], [zo, y1 - e], [zo - e, y1], [zi, y1]] as Pt[]).map((q): [number, number] => [s * q[0], q[1]]);
  k.m.sweep(mat, "x", ring, x0, ring, x1);
}

// ---------------------------------------------------------------------------
// the tractor

export function fh16Tractor(k: Kit, f: OwnFittingsAt): void {
  const c = k.spec.chassis;
  const X = (u: number): number => f.ox - u;
  const r = f.r;
  const w = c.tyre ?? tyreWidth(r);
  const ay = axleY(r);
  const heavy = k.spec.trailers?.[0]?.body.kind === "lowLoader";
  const [a1, b1, b2] = [c.axles[0]!.at, c.axles[1]!.at, c.axles[2]!.at];
  k.m.scope("side deflectors", () => {
    for (const s of [-1, 1]) {
      // the dark gap behind the cab, then the deflector: upright to the roof's shoulder, leaning in over it
      const sheet = (y0: number, z0: number, y1: number, z1: number, u0: number, u1: number, v0: number, v1: number): void =>
        k.slab("cab", [[X(u0), y0, s * z0], [X(u1), y0, s * z0], [X(v1), y1, s * z1], [X(v0), y1, s * z1]], [0, 0, -s * 0.035]);
      sheet(1.24, 1.236, 3.2, 1.222, 2.4, 2.96, 2.4, 2.96);
      sheet(3.2, 1.222, 3.7, 1.137, 2.4, 2.96, 2.4, 2.9);
      sheet(3.7, 1.137, 3.86, 1.025, 2.4, 2.9, 2.4, 2.8);
      sideBox(k, "seam", s, X(2.95), X(2.34), 1.3, 3.6, 1.06, 1.12);
      k.keep("cab", X(2.96), X(2.36), 1.24, 3.85, Math.min(s * 1.06, s * 1.24), Math.max(s * 1.06, s * 1.24), 24);
      k.m.facets("seam", [[2.405, 3.11], [2.955, 3.06], [2.955, 3.074], [2.405, 3.11], [2.955, 3.074], [2.405, 3.124]].map((q): Vec3 => [X(q[0]!), q[1]!, s * 1.2275]), [0, 0, s]);
    }
  });
  k.m.scope("behind the cab", () => {
    if (heavy) {
      // the cupboards with their four doors, the round-cornered tank under them, the row of black tubes on top
      k.blk("steel", X(2.72), X(2.4), 2.5, 3.48, -0.98, 0.98);
      for (const z of [-0.735, -0.245, 0.245, 0.735]) {
        rearMark(k, "alloy", X(2.72), z - 0.23, z + 0.23, 2.54, 3.44);
        rearMark(k, "seam", X(2.725), z + (z > 0 ? -0.17 : 0.13), z + (z > 0 ? -0.13 : 0.17), 2.94, 3.04);
      }
      const tk: Pt[] = [[X(2.4), 1.5], [X(2.66), 1.5], [X(2.74), 1.62], [X(2.74), 2.3], [X(2.66), 2.42], [X(2.4), 2.42]];
      k.m.sweep("alloy", "z", tk.map((q): [number, number] => [q[0], q[1]]), -0.96, tk.map((q): [number, number] => [q[0], q[1]]), 0.96);
      for (let i = -2; i <= 2; i++) k.cylX("seam", X(2.72), X(2.4), 3.59, i * 0.38, 0.12, 6);
    } else {
      k.blk("chassis", X(2.62), X(2.4), 1.35, 2.3, -0.7, 0.7);
      for (const z of [-0.3, 0, 0.3]) k.rod(z ? "reflector" : "art", [X(2.62), 1.9, z], [X(3.4), 1.22, z * 0.6], 0.02, 5);
    }
    // the catwalk on the frame
    k.blk("alloy", X(3.72), X(2.42), 1.02, 1.06, -0.62, 0.62);
  });
  const t0 = a1 + sweepR(r, w) + 0.13;
  const t1 = b1 - r - 0.17;
  k.m.scope("tanks", () => {
    for (const s of [-1, 1]) {
      const mid = t0 + 0.62;
      if (!heavy) {
        // the fairing from the step box to the drive wheels, in the cab's colour over a dark foot
        tank(k, "cab", s, X(t1), X(mid), 0.46, 1.1, 0.7, 1.225, 0.06);
        tank(k, "cab", s, X(mid + 0.01), X(t0), 0.36, 1.1, 0.7, 1.225, 0.06);
        sideBox(k, "bumper", s, X(t1 - 0.02), X(mid + 0.02), 0.38, 0.47, 0.72, 1.2);
        mark(k, "seam", s, 1.225, X(mid + 0.012), X(mid - 0.012), 0.48, 1.04, 0.004);
        mark(k, "seam", s, 1.225, X((mid + t1) / 2 + 0.01), X((mid + t1) / 2 - 0.01), 0.52, 1.04, 0.004);
        mark(k, "seam", s, 1.225, X(t1 - 0.02), X(t0 + 0.02), 0.785, 0.797, 0.004);
        mark(k, "alloy", s, 1.225, X(mid - 0.12), X(t0 + 0.12), 0.88, 1.0, 0.006);
        for (const u of [t0 + 0.06, t1 - 0.12]) mark(k, "marker", s, 1.225, X(u + 0.05), X(u - 0.02), 0.6, 0.67, 0.012);
        k.keep("cab", X(t1), X(t0), 0.38, 1.1, Math.min(s * 0.7, s * 1.225), Math.max(s * 0.7, s * 1.225), 14);
        continue;
      }
      // the locker with the maker's name on the right, the batteries and two air tanks on the left
      if (s > 0) {
        tank(k, "alloy", s, X(mid), X(t0), 0.42, 1.06, 0.6, 1.215, 0.09);
        mark(k, "steel", s, 1.215, X(mid - 0.05), X(t0 + 0.05), 0.72, 0.735, 0.005);
        k.m.facets("steel", strokeText("VOLVO", X(mid - 0.12), 0.56, 0.075, 0.062, 0.016, false, 0.014).map((q): Vec3 => [q[0], q[1], 1.2195]), [0, 0, 1]);
      } else {
        tank(k, "bumper", s, X(mid), X(t0), 0.74, 1.08, 0.6, 1.16, 0.03);
        sideBox(k, "chassis", s, X(mid - 0.04), X(t0 + 0.05), 0.5, 0.75, 0.63, 0.8);
        for (const u of [t0 + 0.17, t0 + 0.44]) k.cylZ("steel", X(u), 0.56, -1.14, -0.62, 0.125, 10);
        mark(k, "steel", s, 1.16, X(mid - 0.08), X(t0 + 0.1), 0.84, 0.98, 0.012);
      }
      mark(k, "marker", s, s > 0 ? 1.215 : 1.16, X(t0 + 0.13), X(t0 + 0.05), 0.88, 0.95, 0.018);
      // the fuel tank with its straps and cap
      tank(k, "alloy", s, X(t1), X(mid + 0.05), 0.42, 1.06, 0.6, 1.2, 0.13);
      for (const u of [mid + 0.22, t1 - 0.17]) tank(k, "trim", s, X(u + 0.03), X(u - 0.03), 0.408, 1.072, 0.61, 1.212, 0.13);
      k.cylY("trim", X(mid + 0.33), s * 0.95, 1.05, 1.1, 0.06, 8);
      k.keep("alloy", X(t1), X(t0), 0.42, 1.06, Math.min(s * 0.6, s * 1.2), Math.max(s * 0.6, s * 1.2), 14);
    }
  });
  const under = c.frame - 0.28;
  k.m.scope("running gear", () => {
    // the front axle's springs and beam, the bogie's springs on their trunnion, the torque rods, the shafts
    k.blk("chassis", X(a1) - 0.08, X(a1) + 0.08, ay - 0.13, ay + 0.05, -0.74, 0.74);
    k.pair("chassis", X(a1) - 0.62, X(a1) + 0.62, under - 0.06, under + 0.01, 0.28, 0.37);
    const mid = (b1 + b2) / 2;
    k.pair("chassis", X(b2) - 0.14, X(b1) + 0.14, ay + 0.08, ay + 0.2, 0.28, 0.4);
    k.pair("chassis", X(mid) - 0.4, X(mid) + 0.4, ay - 0.1, under + 0.02, 0.27, 0.43);
    k.rod("steel", [X(a1 + 1.1), 0.8, 0], [X(b1), ay + 0.05, 0], 0.055, 8);
    k.rod("steel", [X(b1), ay + 0.05, 0], [X(b2), ay + 0.05, 0], 0.05, 8);
    for (const u of [2.5, 6.5]) k.blk("chassis", X(u + 0.05), X(u - 0.05), under + 0.03, c.frame - 0.03, -0.36, 0.36);
    // the round exhaust silencer across the frame ahead of the bogie
    k.cylZ("steel", X(3.62), 0.62, -0.56, 0.56, 0.17, 8);
    for (const u of [b1, b2]) k.m.cap("chassis", ngon(8, 0.2, Math.PI / 8, X(u), 0), ay - 0.2, false);
    // the tail: the cross member and its lamps between the trailer's sweep
    k.blk("chassis", X(c.length + 0.02), X(c.length - 0.08), under - 0.1, c.frame - 0.02, -0.76, 0.76);
    for (const s of [-1, 1]) {
      const lamp = (mat: string, a: number, b: number): void => {
        const z = ord(s * a, s * b);
        k.endPanel(mat, -1, X(c.length + 0.02), z[0], z[1], under - 0.04, under + 0.09, 0.012);
      };
      lamp("lampTail", 0.44, 0.6);
      lamp("lampAmber", 0.62, 0.72);
    }
    k.endPanel("plate", -1, X(c.length + 0.02), -0.26, 0.26, under - 0.07, under + 0.04, 0.012);
  });
  k.m.scope("drive mudguards", () => {
    // a ribbed guard over each drive axle, flattened under the fifth wheel's height
    const lid = c.fifth!.y - 0.035 - ay;
    const arc = (u: number, rad: number, top: number): Pt[] => [14, 50, 77, 103, 130, 166].map((d): Pt =>
      [X(u) + rad * Math.cos((d * Math.PI) / 180), ay + Math.min(top, rad * Math.sin((d * Math.PI) / 180))]);
    const [zi, zo] = [f.zo - 2 * w - 0.06, f.zo + 0.03];
    for (const s of [-1, 1]) {
      for (const u of [b1, b2]) {
        archPlate(k, "bumper", arc(u, r + 0.11, lid), arc(u, r + 0.065, lid - 0.045), s, zi, zo);
      }
      sideBox(k, "trim", s, X(b2 + r + 0.13), X(b2 + r + 0.1), 0.22, 0.68, zi, zo);
      sideBox(k, "trim", s, X(b1 - r - 0.1), X(b1 - r - 0.13), 0.24, 0.68, zi, zo);
      mark(k, "marker", s, zo + 0.008, X((b1 + b2) / 2 + 0.05), X((b1 + b2) / 2 - 0.05), 0.76, 0.82, 0.012);
    }
  });
}

// ---------------------------------------------------------------------------
// the wheels

/** Surfaces of revolution about a wheel's axle: rows of depth out from the inner face, radius and the material filling up to the row. */
function lathe(k: Kit, x: number, y: number, zi: number, face: number, rows: ReadonlyArray<{ d: number; r: number; mat: string }>, n: number): void {
  for (let i = 1; i < rows.length; i++) {
    const [p, q] = [rows[i - 1]!, rows[i]!];
    for (let j = 0; j < n; j++) {
      const [a, b] = [((j - 0.5) * 2 * Math.PI) / n, ((j + 0.5) * 2 * Math.PI) / n];
      const at = (o: { d: number; r: number }, g: number): Vec3 => [x + o.r * Math.cos(g), y + o.r * Math.sin(g), zi + face * o.d];
      const m = (a + b) / 2;
      const out: Vec3 = [(q.d - p.d) * Math.cos(m), (q.d - p.d) * Math.sin(m), face * (p.r - q.r)];
      if (p.r > 0) k.m.facets(q.mat, [at(p, a), at(p, b), at(q, b)], out);
      if (q.r > 0) k.m.facets(q.mat, [at(p, a), at(q, b), at(q, a)], out);
    }
  }
}

/** The rolling part of a wheel. */
const spinName = (steer: boolean, nth: number, side: number): string => (steer ? `wheel-front-${side < 0 ? "left" : "right"}-spin` : `wheel-rear-${nth}-${side < 0 ? "left" : "right"}`);

/** A wheel: the tyre with its shoulders and in it, rolling, the silver rim with ten nuts - the steered one's disc bulging out, a drive wheel's dished round its hub drum. */
export function fh16Wheel(k: Kit, x: number, r: number, z0: number, z1: number, at: WheelPlace): void {
  const ay = axleY(r);
  const W = z1 - z0;
  const f = at.side;
  const zi = f > 0 ? z0 : z1;
  const row = (d: number, rr: number, mat: string): { d: number; r: number; mat: string } => ({ d, r: rr, mat });
  if (!at.outer) {
    // a pair's inner tyre runs on into the outer one, so neither needs the wall between them
    lathe(k, x, ay, zi, f, [row(0, 0, "rubber"), row(0, r, "rubber"), row(W + 0.05, r, "rubber")], TYRE_SIDES);
    return;
  }
  const wall = at.steer ? [row(0, 0, "rubber")] : [];
  lathe(k, x, ay, zi, f, [...wall, row(0, r, "rubber"), row(W - 0.04, r, "rubber"), row(W, 0.92 * r, "rubber"), row(W - 0.006, 0.58 * r, "rubber")], TYRE_SIDES);
  k.m.spin(spinName(at.steer, at.nth, at.side), [x, ay, (z0 + z1) / 2], () => {
    const nut = at.steer ? W - 0.004 : W - 0.13;
    lathe(k, x, ay, zi, f, at.steer
      ? [row(W - 0.02, 0.62 * r, "alloy"), row(W + 0.008, 0.595 * r, "alloy"), row(W - 0.055, 0.52 * r, "steel"), row(nut, 0.42 * r, "alloy"), row(nut, 0.22 * r, "alloy"), row(W - 0.03, 0.19 * r, "hub"), row(W + 0.012, 0.15 * r, "hub"), row(W + 0.012, 0, "hub")]
      : [row(W - 0.02, 0.62 * r, "alloy"), row(W + 0.008, 0.595 * r, "alloy"), row(nut, 0.46 * r, "steel"), row(nut, 0.25 * r, "alloy"), row(W - 0.02, 0.22 * r, "hub"), row(W - 0.02, 0, "hub")], 12);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const rc = 0.33 * r;
      const [cx, cy] = [x + rc * Math.cos(a), ay + rc * Math.sin(a)];
      if (!at.steer) {
        // deep in the dish a flat square does
        const e = [0, 1, 2, 3].map((j): Vec3 => [cx + 0.028 * Math.cos(a + (j * Math.PI) / 2), cy + 0.028 * Math.sin(a + (j * Math.PI) / 2), zi + f * (nut + 0.006)]);
        k.m.facets("chrome", [e[0]!, e[1]!, e[2]!, e[0]!, e[2]!, e[3]!], [0, 0, f]);
        continue;
      }
      // a nut as a blunt point: three faces from its foot on the disc to its tip
      const foot = [0, 1, 2].map((j): Vec3 => [cx + 0.028 * Math.cos(a + (j * 2 * Math.PI) / 3), cy + 0.028 * Math.sin(a + (j * 2 * Math.PI) / 3), zi + f * (nut - 0.003)]);
      for (let j = 0; j < 3; j++) k.m.facets("chrome", [foot[j]!, foot[(j + 1) % 3]!, [cx, cy, zi + f * (nut + 0.022)]], [0, 0, f]);
    }
  });
}

/** Adds the rolling clip to a built tractor whose wheels fh16Wheel drew. */
export function rollFh16(m: MeshBuilder, r: number): MeshBuilder {
  rollWheels(m, [spinName(true, 1, -1), spinName(true, 1, 1), spinName(false, 1, -1), spinName(false, 1, 1), spinName(false, 2, -1), spinName(false, 2, 1)], 2 * r);
  return m;
}

// ---------------------------------------------------------------------------
// the trailers

/** The curtainsider's own fittings (TruckSpec.ownFittings.trailer): the curtain's straps, the framed side guards. */
export function fh16Trailer(k: Kit, f: OwnFittingsAt): void {
  const t = f.trailer;
  if (!t || t.body.kind !== "curtain") return;
  const b = t.body;
  const hw = b.hw ?? 1.27;
  k.m.scope("curtain straps", () => {
    const xa = f.ox - b.to;
    const xb = f.ox - b.from;
    const n = Math.round((xb - xa) / 0.62);
    for (const s of [-1, 1]) for (let i = 1; i < n; i++) {
      const x = xa + ((xb - xa) * i) / n;
      mark(k, "seam", s, hw, x - 0.02, x + 0.02, b.floor + 0.08, b.floor + 0.55, 0.02);
      mark(k, "steel", s, hw, x - 0.03, x + 0.03, b.floor + 0.12, b.floor + 0.2, 0.03);
    }
  });
  k.m.scope("side guards", () => {
    // the guard's end posts and hangers round the kit's rails, the frame's outriggers
    const [g0, g1] = [f.ox - (t.legs ?? t.pin + 2.3) - 0.4, f.ox - t.axles[0]!.at + 0.85];
    for (const s of [-1, 1]) {
      for (const x of [g0, (g0 + g1) / 2, g1]) sideBox(k, "alloy", s, x - 0.04, x + 0.04, 0.45, 1.3, 1.088, 1.142);
      for (let i = 0; i < 9; i++) {
        const x = f.rear + 0.5 + i * 1.5;
        sideBox(k, "chassis", s, x - 0.04, x + 0.04, b.floor - 0.12, b.floor - 0.002, 0.45, hw - 0.05);
      }
    }
    // the hangers of the bar with the lamps, the handles of the doors' lock rods, the hinges
    for (const s of [-1, 1]) {
      sideBox(k, "chassis", s, f.rear + 0.06, f.rear + 0.16, 0.6, b.floor - 0.1, 0.45, 0.55);
      for (const z of [0.24, 0.66]) {
        const a = s * z;
        k.blk("steel", f.rear - 0.05, f.rear + 0.01, b.floor + 0.62, b.floor + 0.66, Math.min(a, a + s * 0.24), Math.max(a, a + s * 0.24));
      }
      for (let i = 0; i < 4; i++) sideBox(k, "steel", s, f.rear - 0.02, f.rear + 0.01, b.floor + 0.3 + i * 0.68, b.floor + 0.36 + i * 0.68, hw - 0.18, hw - 0.01);
    }
    // the air tanks and the spare wheel under the frame
    for (const s of [-1, 1]) k.cylX("chassis", f.ox - 8.6, f.ox - 7.7, 0.92, s * 0.6, 0.14, 8);
    k.cylY("rubber", f.ox - 6.9, 0, 0.72, 1.0, 0.5, 14);
    k.m.cap("rubber", ngon(14, 0.5, Math.PI / 14, f.ox - 6.9, 0), 0.72, false);
    // the rear buffers and the roof's edge at the tail
    for (const s of [-1, 1]) sideBox(k, "seam", s, f.rear - 0.06, f.rear + 0.02, b.floor - 0.12, b.floor + 0.04, 0.9, 1.1);
  });
}

/** The semi-low-loader (TrailerSpec.trailerOwnBody), its own tail included. */
export function fh16LowLoader(k: Kit, b: BodySpec, p: TrailerBodyPlace): void {
  const X = (u: number): number => p.ox - u;
  const len = p.ox - p.rear;
  const hw = b.hw ?? 1.27;
  const ay = axleY(p.wheel);
  const neckTop = b.floor + 0.45;
  const deckTop = ay + p.wheel + 0.38;
  // the well stands where the loads are measured from: 4.5 m back to the wheels
  const [w0, w1] = [4.5, p.ox - p.axles[0]! - p.wheel - 0.4];
  const [wy, wt] = [0.62, 0.92];
  k.m.scope("gooseneck", () => {
    k.blk("steel", X(1.65), X(1.55), p.frame - 0.08, b.floor + 0.02, -0.05, 0.05);
    // the neck: a flat beam on the fifth wheel, its nose drawn in, its deck lower than the frame's head
    const plan: Array<[number, number]> = [[X(0.02), -0.85], [X(0.3), -1.15], [X(3.8), -1.15], [X(3.8), 1.15], [X(0.3), 1.15], [X(0.02), 0.85]];
    k.m.prism("body", plan, b.floor + 0.005, neckTop - 0.06);
    k.m.cap("body", plan, b.floor + 0.005, false);
    k.keep("body", X(4), X(0.02), b.floor + 0.005, neckTop, -1.15, 1.15);
    k.blk("deck", X(3.6), X(0.45), neckTop - 0.07, neckTop - 0.045, -0.72, 0.72);
    k.pair("body", X(3.8), X(0.32), neckTop - 0.07, neckTop, 0.86, 1.145);
    for (const s of [-1, 1]) {
      // the recess along the neck's side with its hoses' couplings, the white reflectors
      mark(k, "chassis", s, 1.15, X(3.3), X(0.9), b.floor + 0.09, b.floor + 0.25, 0.004);
      for (const u of [0.5, 1.7, 2.9]) mark(k, "plate", s, 1.15, X(u + 0.34), X(u), neckTop - 0.115, neckTop - 0.07, 0.008);
      mark(k, "marker", s, 1.15, X(0.5), X(0.4), b.floor + 0.14, b.floor + 0.2, 0.012);
    }
    for (const z of [-0.35, 0.35]) k.endPanel(z < 0 ? "reflector" : "art", 1, X(0.02), z - 0.05, z + 0.05, b.floor + 0.15, b.floor + 0.25, 0.03, 0.05);
  });
  k.m.scope("neck frame", () => {
    // the frame the neck locks to the well with: two posts in wooden boards, the beam across their heads
    const [f0, f1, top] = [3.78, 4.24, 1.86];
    for (const s of [-1, 1]) {
      sideBox(k, "body", s, X(f1), X(f0), wy, top, 0.78, 1.25);
      rearMark(k, "deck", X(f1), Math.min(s * 0.84, s * 1.0), Math.max(s * 0.84, s * 1.0), wt + 0.02, top - 0.2, 0.01);
      rearMark(k, "deck", X(f1), Math.min(s * 1.01, s * 1.16), Math.max(s * 1.01, s * 1.16), wt + 0.02, top - 0.2, 0.01);
      for (let i = 0; i < 7; i++) mark(k, "seam", s, 1.25, X(f1 - 0.03), X(f0 + 0.03), wt + i * 0.13, wt + 0.014 + i * 0.13);
      // the locking pins' lugs
      sideBox(k, "body", s, X(4.42), X(4.2), wt - 0.02, wt + 0.3, 0.3, 0.42);
      k.rod("chrome", [X(4.0), wt + 0.1, s * 0.6], [X(3.86), top - 0.3, s * 0.6], 0.05, 6);
    }
    k.blk("body", X(f1 - 0.03), X(f0), top - 0.26, top - 0.004, -0.8, 0.8);
    const hump: Pt[] = [[-0.48, wt], [0.48, wt], [0.48, 1.36], [0.36, 1.5], [-0.36, 1.5], [-0.48, 1.36]];
    k.slab("body", hump.map((q): Vec3 => [X(4.2), q[1], q[0]]), [0.38, 0, 0]);
    rearMark(k, "chassis", X(4.2), -0.4, 0.4, wt + 0.34, wt + 0.36);
    k.keep("body", X(f1), X(f0), wy, top, -1.25, 1.25);
  });
  k.m.scope("well", () => {
    // blue side beams, planks between them, the white reflectors and lashing lugs along the beams
    k.pair("body", X(w1), X(w0 - 0.72), wy, wt, 1.0, hw);
    k.blk("deck", X(w1), X(w0 - 0.3), wt - 0.06, wt - 0.012, -1.01, 1.01);
    k.blk("chassis", X(w1) + 0.01, X(w0 - 0.69), wy + 0.04, wt - 0.05, -1.02, 1.02);
    for (const z of [-0.6, -0.2, 0.2, 0.6]) k.blk("seam", X(w1 - 0.02), X(w0 - 0.28), wt - 0.02, wt - 0.0095, z - 0.006, z + 0.006);
    k.keep("body", X(w1), X(w0 - 0.7), wy, wt, -hw, hw);
    const n = 7;
    for (let i = 0; i < n; i++) {
      const u = w0 - 0.3 + ((w1 - w0 + 0.1) * (i + 0.5)) / n;
      for (const s of [-1, 1]) {
        mark(k, "plate", s, hw, X(u + 0.36), X(u - 0.36), wt - 0.085, wt - 0.03, 0.008);
        mark(k, "chassis", s, hw, X(u + 0.4), X(u - 0.4), wy + 0.055, wy + 0.13, 0.004);
        if (i % 2) mark(k, "marker", s, hw, X(u + 0.05), X(u - 0.05), wy + 0.14, wy + 0.19, 0.014);
      }
      if (i % 2 === 0) k.blk("chassis", X(u + 0.07), X(u - 0.07), wy - 0.09, wy + 0.05, -hw + 0.12, hw - 0.12);
    }
    k.pair("chassis", X(w1) + 0.02, X(w0 - 0.6), wy - 0.12, wy + 0.05, 0.32, 0.44);
  });
  rearDeck(k, X, p, w1, len, wt, deckTop, hw, ay);
  // the flat loads on the well deck (docs/models/loads.md): the excavator stands for goods
  const [d0, d1] = [X(w1) + 0.1, X(w0) - 0.1];
  k.load(["goods"], (d0 + d1) / 2, wt, (step) => k.m.scope("excavator", () => excavator(k, (d0 + d1) / 2, wt, step)), { steps: 2 });
  flatbedLoads(k, d0, d1, hw - 0.04, wt, false);
  flatLogs(k, d0, d1, hw - 0.04, wt);
  flatTubes(k, d0, d1, hw - 0.04, wt);
}

/** The deck over the three axles: tread-plate beams each side of the trough, arched sides down past the wheels, the tail. */
function rearDeck(k: Kit, X: (u: number) => number, p: TrailerBodyPlace, w1: number, len: number, wt: number, top: number, hw: number, ay: number): void {
  const inner = 0.44;
  const under = ay + p.wheel + 0.075;
  const trough = under + 0.02;
  const e = 1.5 * (p.axles[0]! - p.axles[1]!);
  k.m.scope("rear deck", () => {
    for (const s of [-1, 1]) {
      // the beam with its sloping front, the tread plate on it, the arched side
      const z = ord(s * inner, s * (hw - 0.02));
      const prof: Array<[number, number]> = [[X(w1) - 0.12, under], [X(w1) - 0.42, top - 0.004], [X(len) + 0.01, top - 0.004], [X(len) + 0.01, under]];
      k.m.sweep("body", "z", prof, z[0], prof, z[1]);
      const foot: Array<[number, number]> = [[X(w1) + 0.02, wt + 0.05], [X(w1) - 0.125, under + 0.004], [X(w1) - 0.3, under + 0.004], [X(w1) - 0.3, wt + 0.05]];
      k.m.sweep("body", "z", foot, z[0], foot, z[1]);
      const tread = (x: number, a: number): Vec3 => [x, top + 0.003, s * a];
      const [t0, t1] = [X(len - 0.1), X(w1 + 0.52)];
      k.m.facets("body2", [tread(t0, inner + 0.07), tread(t1, inner + 0.07), tread(t1, hw - 0.11), tread(t0, inner + 0.07), tread(t1, hw - 0.11), tread(t0, hw - 0.11)], [0, 1, 0]);
      for (let i = 0; i < 3; i++) {
        const x = p.axles[i]!;
        const h = e / 3;
        const [b0, b1] = [i === 0 ? X(w1) : x + h, i === 2 ? X(len) + 0.62 : x - h];
        const outer: Pt[] = [[b0, ay + 0.13], [b0, top], [x + 0.25, top], [x - 0.25, top], [b1, top], [b1, ay + 0.13]];
        const arc = [13, 46, 77, 103, 134, 167].map((d): Pt => [x + 0.605 * Math.cos((d * Math.PI) / 180), ay + 0.605 * Math.sin((d * Math.PI) / 180)]);
        archPlate(k, "body", outer, arc, s, 1.262, hw + 0.012);
        mark(k, "plate", s, hw + 0.012, x - 0.3, x + 0.3, top - 0.115, top - 0.06, 0.008);
      }
      // the side's tail behind the last wheel
      k.slab("body", [[X(len) + 0.63, ay + 0.13, s * (hw + 0.012)], [X(len) + 0.63, top, s * (hw + 0.012)], [X(len), top, s * (hw + 0.012)], [X(len), 0.72, s * (hw + 0.012)], [X(len) + 0.2, 0.58, s * (hw + 0.012)]], [0, 0, -s * 0.05]);
      mark(k, "marker", s, hw + 0.012, X(len) + 0.3, X(len) + 0.4, 0.84, 0.92, 0.014);
      // the warning boards on the deck's front corners
      const zb = ord(s * (hw - 0.44), s * (hw - 0.02));
      k.blk("plate", X(w1 + 0.5), X(w1 + 0.47), top - 0.04, top + 0.17, zb[0], zb[1]);
      for (const face of [-1, 1]) for (const q of [0.02, 0.17, 0.32]) {
        const a = zb[0] + q;
        const xf = face > 0 ? X(w1 + 0.47) + 0.008 : X(w1 + 0.5) - 0.008;
        k.m.facets("reflector", [[xf, top + 0.01, a], [xf, top + 0.01, a + 0.075], [xf, top + 0.165, a + 0.09], [xf, top + 0.01, a], [xf, top + 0.165, a + 0.09], [xf, top + 0.165, a + 0.015]], [face, 0, 0]);
      }
    }
    // the trough's floor and its lashing rings, the frame over the axles
    k.blk("body", X(len) + 0.02, X(w1) - 0.05, trough - 0.1, trough, -inner - 0.02, inner + 0.02);
    for (const x of p.axles) for (const s of [-1, 1]) sideBox(k, "steel", s, x + 0.24, x + 0.34, trough + 0.08, trough + 0.16, inner - 0.04, inner + 0.01);
    k.pair("chassis", X(len) + 0.1, X(w1) + 0.4, ay + 0.1, trough - 0.06, 0.4, 0.55);
    k.keep("body", X(len), X(w1), under, top, -hw, hw);
  });
  k.m.scope("tail", () => {
    // the end wall under the trough, the red band, the maker's plates, the lamps and the number plate
    const x = X(len);
    const wall: Pt[] = [[-hw, 0.72], [-hw + 0.1, 0.56], [hw - 0.1, 0.56], [hw, 0.72], [hw, trough], [-hw, trough]];
    k.slab("body", wall.map((q): Vec3 => [x - 0.03, q[1], q[0]]), [0.07, 0, 0]);
    for (const s of [-1, 1]) {
      const z = ord(s * inner, s * hw);
      k.blk("body", x - 0.03, x + 0.03, trough - 0.01, top, z[0], z[1]);
      const at = (mat: string, a: number, b: number, y0: number, y1: number, proud = 0.005): void => {
        const q = ord(s * a, s * b);
        rearMark(k, mat, x - 0.03, q[0], q[1], y0, y1, proud);
      };
      at("plate", 0.55, 0.98, trough + 0.03, trough + 0.15);
      at("reflector", 0.56, 0.97, trough + 0.085, trough + 0.145, 0.01);
      const round = (mat: string, z0: number, y: number, r: number, proud: number): void => {
        const v = ngon(8, r, Math.PI / 8, s * z0, y).map((q): Vec3 => [x - 0.03 - proud, q[1], q[0]]);
        const fan: Vec3[] = [];
        for (let i = 1; i + 1 < 8; i++) fan.push(v[0]!, v[i]!, v[i + 1]!);
        k.m.facets(mat, fan, [-1, 0, 0]);
      };
      for (const zl of [1.13, 0.96]) {
        round("seam", zl, 0.79, 0.085, 0.004);
        round(zl > 1 ? "lampAmber" : "lampTail", zl, 0.79, 0.068, 0.009);
      }
      round("reflector", 0.72, 0.8, 0.05, 0.005);
      for (const zl of [0.56, 0.42]) at("plate", zl - 0.055, zl + 0.055, 0.75, 0.86);
      // the beacon on its bracket, the pull bar
      k.cylY("chassis", x - 0.1, s * 0.84, 0.66, 0.78, 0.045, 6);
      k.cylY("marker", x - 0.1, s * 0.84, 0.775, 0.88, 0.055, 6);
      sideBox(k, "chassis", s, x - 0.11, x - 0.02, 0.66, 0.7, 0.72, 0.89);
      k.rod("steel", [x - 0.08, top - 0.09, s * 0.52], [x - 0.08, top - 0.09, s * 0.98], 0.025, 6);
      for (const a of [0.54, 0.96]) sideBox(k, "steel", s, x - 0.09, x - 0.02, top - 0.11, top - 0.07, a - 0.02, a + 0.02);
      sideBox(k, "trim", s, x + 0.12, x + 0.15, 0.24, 0.62, 0.86, 1.24);
    }
    // the 80 km/h disc
    k.m.facets("plate", [1, 2, 3, 4, 5, 6].flatMap((i): Vec3[] => [0, i, i + 1].map((q): Vec3 => [x - 0.034, 1.3 + 0.1 * Math.sin((q * Math.PI) / 4), 1.13 + 0.1 * Math.cos((q * Math.PI) / 4)])), [-1, 0, 0]);
    k.m.facets("seam", strokeText("80", 1.075, 1.26, 0.08, 0.045, 0.02, false, 0.014).map((q): Vec3 => [x - 0.038, q[1], q[0]]), [-1, 0, 0]);
    rearMark(k, "reflector", x - 0.03, -hw + 0.02, hw - 0.02, 0.94, 1.0);
    rearMark(k, "plate", x - 0.03, -0.34, 0.34, 1.02, 1.085);
    k.endPanel("plate", -1, x - 0.03, -0.26, 0.26, 0.7, 0.81, 0.02);
    k.blk("chassis", x + 0.03, x + 0.14, 0.5, 0.64, -hw + 0.12, hw - 0.12);
  });
}

/** A tracked excavator facing the tail, its boom folded over the deck: the machine, then its boom. */
function excavator(k: Kit, x: number, y: number, step: Step): void {
  step(0, () => {
    for (const s of [-1, 1]) {
      const z = ord(s * 0.62, s * 1.16);
      // the track round its frame: a hexagon with rounded ends
      const ring: Pt[] = [[x - 1.9, y + 0.3], [x - 1.6, y + 0.002], [x + 1.6, y + 0.002], [x + 1.9, y + 0.3], [x + 1.86, y + 0.58], [x + 1.55, y + 0.76], [x - 1.55, y + 0.76], [x - 1.86, y + 0.58]];
      k.m.sweep("loadDark", "z", ring.map((q): [number, number] => [q[0], q[1]]), z[0], ring.map((q): [number, number] => [q[0], q[1]]), z[1]);
      mark(k, "steel", s, 1.16, x - 1.45, x + 1.45, y + 0.2, y + 0.56, 0.01);
      for (let i = 0; i < 5; i++) mark(k, "trim", s, 1.16, x - 1.25 + i * 0.6, x - 1.05 + i * 0.6, y + 0.08, y + 0.28, 0.02);
    }
    k.blk("trim", x - 0.9, x + 0.9, y + 0.3, y + 0.7, -0.63, 0.63);
    k.cylY("trim", x, 0, y + 0.69, y + 0.9, 0.62, 12);
    // the house: its deck, the engine cover with the counterweight's round back to the front, the cab on the left
    k.m.prism("load", ([[x - 1.35, -1.15], [x + 1.0, -1.15], [x + 1.55, -0.75], [x + 1.75, -0.2], [x + 1.75, 0.2], [x + 1.55, 0.75], [x + 1.0, 1.15], [x - 1.35, 1.15]] as Pt[]).map((q): [number, number] => [q[0], -q[1]]), y + 0.89, y + 1.5);
    k.m.prism("load", ([[x + 0.1, -1.12], [x + 0.95, -1.12], [x + 1.45, -0.72], [x + 1.62, 0], [x + 1.45, 0.72], [x + 0.95, 1.12], [x + 0.1, 1.12]] as Pt[]).map((q): [number, number] => [q[0], -q[1]]), y + 1.49, y + 1.95);
    k.blk("trim", x + 0.25, x + 1.1, y + 1.94, y + 2.0, -0.7, 0.7);
    k.blk("trim", x - 0.4, x + 0.05, y + 1.47, y + 1.9, 0.3, 1.1);
    k.blk("load", x - 1.3, x - 0.05, y + 1.49, y + 2.72, 0.22, 1.12);
    k.blk("trim", x - 1.26, x - 0.09, y + 2.71, y + 2.77, 0.26, 1.08);
    k.sidePanel("glass", 1, 1.12, x - 1.2, x - 0.15, y + 1.75, y + 2.62, 0.008, 0.02);
    k.sidePanel("glass", -1, -0.22, x - 1.2, x - 0.15, y + 1.95, y + 2.62, 0.008, 0.02);
    k.endPanel("glass", -1, x - 1.3, 0.28, 1.06, y + 1.65, y + 2.64, 0.008, 0.02);
    k.endPanel("glass", 1, x - 0.05, 0.3, 1.04, y + 2.05, y + 2.62, 0.008, 0.02);
    for (const s of [-1, 1]) mark(k, "trim", s, 1.12, x + 0.3, x + 0.85, y + 1.6, y + 1.85, 0.008);
    k.keep("load", x - 1.9, x + 1.75, y, y + 1.95, -1.15, 1.15, 18);
  });
  // the boom up out of the house and down to the arm, the arm folded back under it, the bucket on the deck
  step(1, () => {
    const bar = (mat: string, pts: Pt[], z0: number, w: number): void => k.slab(mat, pts.map((q): Vec3 => [x + q[0], y + q[1], z0]), [0, 0, w]);
    bar("load", [[-0.35, 1.2], [-0.1, 1.5], [-1.25, 2.62], [-1.45, 2.3]], -0.42, 0.4);
    bar("load", [[-1.45, 2.3], [-1.25, 2.62], [-2.75, 1.92], [-2.72, 1.66]], -0.42, 0.4);
    bar("load", [[-2.88, 1.98], [-2.6, 1.98], [-1.95, 0.72], [-2.12, 0.64]], -0.37, 0.3);
    bar("trim", [[-2.2, 0.8], [-1.9, 0.86], [-1.96, 0.2], [-2.35, 0.004], [-2.85, 0.02], [-2.75, 0.45]], -0.72, 1.0);
    k.rod("chrome", [x - 1.0, y + 1.3, -0.5], [x - 1.5, y + 2.2, -0.5], 0.05, 6);
    k.rod("chrome", [x - 1.0, y + 1.3, 0.06], [x - 1.5, y + 2.2, 0.06], 0.05, 6);
    k.rod("chrome", [x - 1.55, y + 2.62, -0.22], [x - 2.7, y + 2.12, -0.22], 0.05, 6);
  });
}
