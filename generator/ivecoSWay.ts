// The Iveco S-Way (2019-) under its cab (ivecoSWayCab.ts): the 4x2 tractor, its wheels and its two
// semi-trailers on the world truck kit (docs/models/world-trucks-detail.md, veh-iveco-s-way), drawn
// through the kit's hooks (`ownFittings`, `ownWheel`, `TrailerSpec.trailerOwnBody`, `ownTail`).
//
// The tractor: side deflectors, the side fairings to the drive wheels (Vilanova de Arousa), a round
// guard over each drive wheel (Denain). The trailers: a European curtainsider in the blue of the
// S-Way curtainsider photographed for Palletways, and a European multi-compartment aluminium fuel
// tanker (Stokota, Pforzheim, and the S-Way's own at Capiovi: a flattened elliptical section raised
// over the fifth wheel, bulkhead bands, walkway, manholes and folding rails, the loading cabinets and
// hose tubes, valve box and ladder). Both stand on the same running gear: two deep frame beams, an
// axle hanger, brake drums and air bags and a round guard at every wheel, and a tail of its own.
// Measured on the photographs in assets/iveco-s-way/. Metres, +X forward, `u` back from a unit's front.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rollWheels } from "./rolling.ts";
import { axleY, ord, tyreWidth, type BodySpec, type Kit, type OwnFittingsAt, type TrailerBodyPlace } from "./truckKit.ts";
import type { Pt } from "./truckSkin.ts";
import { archPlate } from "./volvoFh16Cab.ts";

/** A box on side `s`, |z| from a to b. */
function sideBox(k: Kit, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void {
  const z = ord(s * a, s * b);
  k.blk(mat, x0, x1, y0, y1, z[0], z[1]);
}
/** A flat marking on side `s`, one-sided. */
function mark(k: Kit, mat: string, s: number, z: number, x0: number, x1: number, y0: number, y1: number, proud = 0.005): void {
  const at = (x: number, y: number): Vec3 => [x, y, s * (z + proud)];
  k.m.facets(mat, [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y0), at(x1, y1), at(x0, y1)], [0, 0, s]);
}
/** A round guard over a wheel at x: its radius, its lowest ends' angle, flattened at height `lid` over the axle. */
function wheelGuard(k: Kit, mat: string, s: number, x: number, ay: number, r: number, lid: number, zi: number, zo: number, degs: readonly number[]): void {
  const arc = (rad: number, top: number): Pt[] => degs.map((d): Pt => [x + rad * Math.cos((d * Math.PI) / 180), ay + Math.min(top, rad * Math.sin((d * Math.PI) / 180))]);
  archPlate(k, mat, arc(r + 0.045, lid), arc(r, lid - 0.04), s, zi, zo);
}

// ---------------------------------------------------------------------------
// the tractor

/** The tractor behind and under the cab. */
export function sWayTractor(k: Kit, f: OwnFittingsAt): void {
  const c = k.spec.chassis;
  const X = (u: number): number => f.ox - u;
  const r = f.r;
  const w = c.tyre ?? tyreWidth(r);
  const ay = axleY(r);
  const [a1, a2] = [c.axles[0]!.at, c.axles[1]!.at];
  k.m.scope("side deflectors", () => {
    for (const s of [-1, 1]) {
      // upright to the roof's joint, then leaning in with its shoulder; a rubber edge behind
      const sheet = (mat: string, y0: number, z0: number, y1: number, z1: number, u0: number, u1: number, v0: number, v1: number): void =>
        k.slab(mat, [[X(u0), y0, s * z0], [X(u1), y0, s * z0], [X(v1), y1, s * z1], [X(v0), y1, s * z1]], [0, 0, -s * 0.035]);
      sheet("cab", 1.14, 1.236, 3.2, 1.206, 2.225, 2.69, 2.225, 2.64);
      sheet("cab", 3.2, 1.206, 3.62, 1.1, 2.225, 2.64, 2.225, 2.6);
      sheet("cab", 3.62, 1.1, 3.88, 0.9, 2.225, 2.6, 2.225, 2.5);
      sheet("seam", 1.14, 1.231, 3.2, 1.201, 2.685, 2.755, 2.635, 2.7);
      sheet("seam", 3.2, 1.201, 3.62, 1.095, 2.635, 2.7, 2.595, 2.65);
      // the joint carried on across it from the cab's roof
      k.m.facets("seam", [[2.23, 3.17], [2.64, 3.17], [2.64, 3.185], [2.23, 3.17], [2.64, 3.185], [2.23, 3.185]].map((q): Vec3 => [X(q[0]!), q[1]!, s * 1.212]), [0, 0, s]);
      k.keep("cab", X(2.68), X(2.25), 1.14, 3.7, Math.min(s * 1.08, s * 1.22), Math.max(s * 1.08, s * 1.22), 24);
    }
    // the roof's rear deflector between them, rising to the trailer's height
    k.slab("cab", [[X(1.98), 3.955, -0.55], [X(1.98), 3.955, 0.55], [X(2.42), 3.99, 0.72], [X(2.42), 3.99, -0.72]], [0, -0.04, 0]);
    for (const s of [-1, 1]) k.slab("cab", [[X(1.98), 3.95, s * 0.54], [X(2.21), 3.8, s * 0.94], [X(2.42), 3.86, s * 0.94], [X(2.42), 3.985, s * 0.71]], [0, -0.04, 0]);
  });
  k.m.scope("behind the cab", () => {
    // the exhaust box, the air lines hanging to the trailer, the catwalk
    k.blk("steel", X(2.5), X(2.32), 1.05, 2.0, 0.42, 0.98);
    k.blk("chassis", X(2.44), X(2.32), 1.05, 2.6, -0.9, 0.3);
    for (const z of [-0.24, 0, 0.24]) {
      // (down the wall and back under the trailer's floor: its front corners swing past here)
      k.rod(z < 0 ? "reflector" : "seam", [X(2.46), 1.9, z], [X(2.47), 1.09, z], 0.018, 4);
      k.rod(z < 0 ? "reflector" : "seam", [X(2.47), 1.1, z], [X(3.35), 1.09, z * 0.6], 0.018, 4);
    }
    k.blk("alloy", X(3.62), X(2.35), 1.0, 1.045, -0.62, 0.62);
  });
  const t0 = 2.16;
  const t1 = a2 - r - 0.16;
  k.m.scope("side fairings", () => {
    // each side's tanks behind a painted fairing over a dark foot, a step cut in behind the cab
    const ring = (s: number, zi: number, y0: number, y1: number, zo: number, e: number): Ring => ([[zi, y0], [zo - e, y0], [zo, y0 + e], [zo, y1 - e], [zo - e, y1], [zi, y1]] as Pt[]).map((q): [number, number] => [s * q[0], q[1]]);
    const mid = t0 + 0.62;
    for (const s of [-1, 1]) {
      const [panel, foot, inner] = [ring(s, 0.62, 0.47, 1.1, 1.225, 0.07), ring(s, 0.645, 0.3, 0.48, 1.2, 0.05), ring(s, 0.67, 0.32, 1.02, 1.08, 0.03)];
      k.m.sweep("cab", "x", panel, X(t1), panel, X(mid));
      k.m.sweep("trim", "x", foot, X(t1 - 0.02), foot, X(t0 + 0.02));
      k.m.sweep("seam", "x", inner, X(mid + 0.01), inner, X(t0 + 0.03));
      // the treads of the step behind the cab in their frame
      for (const y of [0.62, 0.9]) sideBox(k, "steel", s, X(mid - 0.03), X(t0 + 0.05), y, y + 0.03, 1.0, 1.2);
      sideBox(k, "trim", s, X(t0 + 0.07), X(t0 + 0.02), 0.47, 1.09, 1.0, 1.215);
      for (const u of [mid + 0.62, mid + 1.22]) if (u < t1 - 0.1) mark(k, "seam", s, 1.225, X(u + 0.007), X(u - 0.007), 0.55, 1.03);
      mark(k, "seam", s, 1.225, X(t1 - 0.02), X(mid + 0.02), 0.8, 0.812, 0.004);
      for (const u of [mid + 0.12, t1 - 0.12]) mark(k, "marker", s, 1.225, X(u + 0.05), X(u - 0.05), 0.6, 0.66, 0.012);
      k.keep("cab", X(t1), X(t0), 0.34, 1.1, Math.min(s * 0.7, s * 1.22), Math.max(s * 0.7, s * 1.22), 14);
    }
  });
  const under = c.frame - 0.28;
  k.m.scope("running gear", () => {
    k.blk("chassis", X(a1) - 0.08, X(a1) + 0.08, ay - 0.13, ay + 0.05, -0.72, 0.72);
    k.pair("chassis", X(a1) - 0.62, X(a1) + 0.62, under - 0.06, under + 0.01, 0.28, 0.37);
    // the drive axle's beams with their air bags, the shaft to it, the frame's cross members
    k.pair("chassis", X(a2) - 0.55, X(a2) + 0.55, ay + 0.02, ay + 0.12, 0.3, 0.42);
    for (const s of [-1, 1]) for (const d of [-0.42, 0.42]) k.cylY("rubber", X(a2) + d, s * 0.38, ay + 0.1, under + 0.02, 0.11, 8);
    k.rod("steel", [X(a1 + 1.1), 0.78, 0], [X(a2), ay + 0.05, 0], 0.055, 8);
    for (const u of [2.5, 3.7, 6.0]) k.blk("chassis", X(u + 0.05), X(u - 0.05), under + 0.03, c.frame - 0.03, -0.36, 0.36);
    // the tail: the cross member with its lamps
    k.blk("chassis", X(c.length + 0.02), X(c.length - 0.08), under - 0.12, c.frame - 0.02, -0.8, 0.8);
    for (const s of [-1, 1]) {
      const lamp = (mat: string, a: number, b: number): void => {
        const z = ord(s * a, s * b);
        k.endPanel(mat, -1, X(c.length + 0.02), z[0], z[1], under - 0.06, under + 0.08, 0.012);
      };
      lamp("lampTail", 0.42, 0.6);
      lamp("lampAmber", 0.62, 0.74);
    }
    k.endPanel("plate", -1, X(c.length + 0.02), -0.26, 0.26, under - 0.09, under + 0.02, 0.012);
  });
  k.m.scope("drive mudguards", () => {
    const [zi, zo] = [f.zo - 2 * w - 0.06, f.zo + 0.025];
    for (const s of [-1, 1]) {
      wheelGuard(k, "trim", s, X(a2), ay, r + 0.055, c.fifth!.y - 0.035 - ay, zi, zo, [4, 28, 52, 76, 104, 128, 152, 176]);
      sideBox(k, "trim", s, X(a2 + r + 0.115), X(a2 + r + 0.085), 0.2, 0.62, zi, zo);
      mark(k, "marker", s, zo, X(a2 - r - 0.02), X(a2 - r - 0.08), 0.58, 0.66, 0.006);
    }
  });
}

const ROLLING: readonly string[] = ["wheel-front-left-spin", "wheel-front-right-spin", "wheel-rear-1-left", "wheel-rear-1-right"];
/** Adds the rolling clip to a built tractor whose wheels fh16Wheel (volvoFh16.ts) drew. */
export function rollSWay(m: MeshBuilder, r: number): MeshBuilder {
  rollWheels(m, [...ROLLING], 2 * r);
  return m;
}

// ---------------------------------------------------------------------------
// the trailers' common running gear

/** Under either trailer: frame beams, cross members, axle hangers, brakes, guards, landing legs' bracing, side guards and the tail. */
function trailerGear(k: Kit, p: TrailerBodyPlace, floor: number, guardTo: number): void {
  const ay = axleY(p.wheel);
  const zi = 1.25 - p.tyre;
  const front = Math.max(...p.axles);
  const legs = p.ox - 3.9;
  k.m.scope("trailer frame", () => {
    // two beams, shallow over the tractor and deep behind the legs
    const web: Pt[] = [[p.rear + 0.12, p.frame + 0.02], [p.ox - 3.3, p.frame + 0.02], [p.ox - 3.75, 0.86], [p.rear + 0.5, 0.86], [p.rear + 0.12, 0.98]];
    const ring = web.map((q): [number, number] => [q[0], q[1]]);
    for (const s of [-1, 1]) {
      const z = ord(s * 0.44, s * 0.52);
      k.m.sweep("chassis", "z", ring, z[0], ring, z[1]);
    }
    for (let i = 0; i < 7; i++) {
      // the outriggers that carry the floor's edge
      const x = p.ox - 4.4 - i * 1.4;
      if (x < p.rear + 0.4) break;
      for (const s of [-1, 1]) k.slab("chassis", [[x, floor - 0.02, s * 0.5], [x, floor - 0.02, s * 1.18], [x, floor - 0.09, s * 1.18], [x, p.frame - 0.16, s * 0.5]], [-0.05, 0, 0]);
    }
    k.blk("chassis", legs - 0.05, legs + 0.05, 0.72, 0.8, -0.86, 0.86);
    for (const s of [-1, 1]) k.rod("chassis", [legs, 0.45, s * 0.9], [legs - 0.75, 0.95, s * 0.5], 0.025, 4);
  });
  k.m.scope("trailer axles", () => {
    for (const x of p.axles) for (const s of [-1, 1]) {
      // the hanger, the trailing arm, the air bag, the brake drum
      sideBox(k, "chassis", s, x + 0.42, x + 0.58, 0.5, 0.9, 0.42, 0.56);
      k.slab("chassis", [[x + 0.55, 0.56, s * 0.55], [x - 0.44, 0.46, s * 0.55], [x - 0.44, 0.54, s * 0.55], [x + 0.55, 0.67, s * 0.55]], [0, 0, -s * 0.09]);
      k.cylY("rubber", x - 0.36, s * 0.5, 0.52, 0.88, 0.13, 6);
      const z = ord(s * (zi - 0.12), s * (zi + 0.01));
      k.cylZ("hub", x, ay, z[0], z[1], 0.24, 8);
      wheelGuard(k, "trim", s, x, ay, p.wheel + 0.045, p.frame - 0.03 - ay, zi - 0.03, 1.262, [24, 58, 90, 122, 156]);
      // the rim's lip, the dark dish and the hub's drum over the kit's plain disc
      const o = (d: number): number => s * (1.25 + d);
      const lip = (r0: number, r1: number, d0: number, d1: number, mat: string): void => {
        const n = 10;
        for (let j = 0; j < n; j++) {
          const [a, b] = [(j * 2 * Math.PI) / n, ((j + 1) * 2 * Math.PI) / n];
          const at = (q: number, d: number, g: number): Vec3 => [x + q * p.wheel * Math.cos(g), ay + q * p.wheel * Math.sin(g), o(d)];
          k.m.facets(mat, [at(r0, d0, a), at(r0, d0, b), at(r1, d1, b), at(r0, d0, a), at(r1, d1, b), at(r1, d1, a)], [0, 0, s]);
        }
      };
      lip(0.63, 0.6, 0.004, 0.035, "alloy");
      lip(0.6, 0.5, 0.035, 0.018, "steel");
      const drum = ngon(10, p.wheel * 0.29, Math.PI / 10, x, ay);
      const zd = ord(o(0.008), o(0.075));
      k.m.sweep("hub", "z", drum, zd[0], drum, zd[1]);
    }
  });
  k.m.scope("side guards", () => {
    const [g0, g1] = [front + p.wheel + 0.2, guardTo];
    if (g1 - g0 > 0.8) for (const s of [-1, 1]) {
      for (const y of [0.45, 0.72]) sideBox(k, "alloy", s, g0, g1, y, y + 0.1, 1.17, 1.21);
      const n = Math.max(2, Math.round((g1 - g0) / 1.4) + 1);
      for (let i = 0; i < n; i++) {
        const x = g0 + 0.15 + ((g1 - g0 - 0.3) * i) / (n - 1);
        sideBox(k, "chassis", s, x - 0.035, x + 0.035, 0.44, floor - 0.02, 1.1, 1.172);
      }
    }
  });
  k.m.scope("trailer tail", () => {
    const x = p.rear;
    // the lamp beam under the floor, the underrun bar on its hangers, flaps, buffers, plate
    k.mass("chassis", x + 0.02, x + 0.14, 0.86, 1.1, -1.22, 1.22, 30);
    k.blk("alloy", x + 0.16, x + 0.28, 0.42, 0.54, -1.2, 1.2);
    for (const s of [-1, 1]) {
      sideBox(k, "chassis", s, x + 0.1, x + 0.2, 0.44, 0.95, 0.5, 0.6);
      sideBox(k, "rubber", s, x + 0.3, x + 0.33, 0.22, 0.84, 0.78, 1.22);
      sideBox(k, "seam", s, x - 0.07, x + 0.04, 0.98, 1.16, 0.4, 0.56);
      const lens = (mat: string, a: number, b: number): void => {
        const z = ord(s * a, s * b);
        k.endPanel(mat, -1, x + 0.02, z[0], z[1], 0.9, 1.05, 0.014);
      };
      lens("trim", 0.62, 1.2);
      const z = (a: number, b: number): [number, number] => ord(s * a, s * b);
      k.endPanel("lampTail", -1, x + 0.02, ...z(0.8, 1.02), 0.92, 1.03, 0.026, 0.02);
      k.endPanel("lampAmber", -1, x + 0.02, ...z(1.04, 1.18), 0.92, 1.03, 0.026, 0.02);
      k.endPanel("plate", -1, x + 0.02, ...z(0.66, 0.78), 0.92, 1.03, 0.026, 0.02);
      k.endPanel("reflector", -1, x + 0.16, ...z(0.75, 1.15), 0.45, 0.51, 0.008, 0.02);
    }
    k.endPanel("plate", -1, x + 0.02, -0.26, 0.26, 0.91, 1.02, 0.014);
  });
}

// ---------------------------------------------------------------------------
// the curtainsider

/** A European curtainsider body (TrailerSpec.trailerOwnBody). */
export function sWayCurtain(k: Kit, b: BodySpec, p: TrailerBodyPlace): void {
  const x0 = p.ox - b.to;
  const x1 = p.ox - b.from;
  const hw = b.hw ?? 1.27;
  const { floor, top } = b;
  // the body: roof and walls in the body colour, the curtains on the sides
  k.blk("body", x0, x1, floor, top, -hw, hw);
  k.keep("canvas", x0 + 0.08, x1 - 0.08, floor, top - 0.07, -hw, hw);
  k.keep("body", x0 + 0.08, x1 - 0.08, top - 0.07, top, -hw, hw, 26);
  k.keep("body", x1 - 0.08, x1, floor, top, -hw, hw, 24);
  for (const s of [-1, 1]) {
    // the bottom rail and the roof rail, the corner posts
    k.sidePanel("body2", s, hw, x0 + 0.005, x1 - 0.005, floor + 0.005, floor + 0.17, 0.02, 0.03);
    k.sidePanel("body2", s, hw, x0 + 0.005, x1 - 0.005, top - 0.12, top - 0.005, 0.02, 0.03);
    k.sidePanel("body2", s, hw, x1 - 0.09, x1 - 0.005, floor + 0.17, top - 0.12, 0.02, 0.03);
    k.sidePanel("body2", s, hw, x0 + 0.005, x0 + 0.09, floor + 0.17, top - 0.12, 0.02, 0.03);
    // the curtain
    k.sidePanel("canvas", s, hw, x0 + 0.09, x1 - 0.09, floor + 0.17, top - 0.12, 0.01, 0.02);
    // its tensioning straps down to their buckles on the bottom rail
    const n = Math.round((x1 - x0 - 0.3) / 0.6);
    for (let i = 0; i <= n; i++) {
      const x = x0 + 0.15 + ((x1 - x0 - 0.3) * i) / n;
      mark(k, "trim", s, hw, x - 0.022, x + 0.022, floor + 0.17, floor + 0.6, 0.016);
      mark(k, "steel", s, hw, x - 0.032, x + 0.032, floor + 0.05, floor + 0.2, 0.026);
    }
    // the side marker lamps along the bottom rail
    for (let i = 1; i <= 4; i++) {
      const x = x0 + ((x1 - x0) * i) / 5 + 0.3;
      k.sidePanel("marker", s, hw, x - 0.04, x + 0.04, floor + 0.06, floor + 0.12, 0.03, 0.02);
    }
  }
  trailerGear(k, p, floor, p.ox - 6.1);
  k.m.scope("pallet box", () => {
    // the pallet box between the legs and the guards, the spare wheel's cradle behind it
    k.mass("bumper", p.ox - 6.0, p.ox - 4.2, 0.5, 1.0, -1.18, 1.18, 12);
    for (const s of [-1, 1]) {
      mark(k, "seam", s, 1.18, p.ox - 5.106, p.ox - 5.094, 0.52, 0.98);
      for (const x of [p.ox - 5.6, p.ox - 4.6]) mark(k, "trim", s, 1.18, x - 0.08, x + 0.08, 0.72, 0.78, 0.008);
    }
    for (const s of [-1, 1]) for (const x of [p.ox - 5.7, p.ox - 4.5]) sideBox(k, "chassis", s, x - 0.04, x + 0.04, 0.98, floor - 0.02, 0.9, 1.0);
  });
  // the front wall: its corner posts and the clearance lamps at its top
  for (const s of [-1, 1]) {
    k.endPanel("body2", 1, x1, ...ord(s * (hw - 0.09), s * (hw - 0.005)), floor + 0.005, top - 0.005, 0.012);
    k.endPanel("marker", 1, x1, ...ord(s * (hw - 0.3), s * (hw - 0.18)), top - 0.1, top - 0.04, 0.02);
  }
  k.endPanel("body2", 1, x1, -hw + 0.09, hw - 0.09, top - 0.12, top - 0.005, 0.012);
  // the rear portal: posts, header and sill; the two doors' seam and their four locking bars
  for (const s of [-1, 1]) k.endPanel("body2", -1, x0, ...ord(s * (hw - 0.1), s * (hw - 0.005)), floor + 0.005, top - 0.005, 0.012);
  k.endPanel("body2", -1, x0, -hw + 0.1, hw - 0.1, top - 0.16, top - 0.005, 0.012);
  k.endPanel("body2", -1, x0, -hw + 0.1, hw - 0.1, floor + 0.005, floor + 0.14, 0.012);
  k.endPanel("seam", -1, x0, -0.012, 0.012, floor + 0.14, top - 0.16, 0.012, 0.02);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) sideBox(k, "steel", s, x0 - 0.03, x0 + 0.01, floor + 0.3 + i * 0.68, floor + 0.36 + i * 0.68, hw - 0.2, hw - 0.02);
  for (const z of [-0.78, -0.3, 0.3, 0.78]) {
    k.blk("steel", x0 - 0.045, x0 - 0.015, floor + 0.08, top - 0.1, z - 0.02, z + 0.02);
    // the bar's handle, folded across the door
    k.blk("trim", x0 - 0.065, x0 - 0.03, floor + 0.95, floor + 1.0, Math.min(z, z - Math.sign(z) * 0.24), Math.max(z, z - Math.sign(z) * 0.24));
  }
}

// ---------------------------------------------------------------------------
// the fuel tanker

/** The tank's section: a flattened ellipse (superellipse) between `bottom` and `top`, half width hw, scaled by f about its centre. */
function tankRing(hw: number, bottom: number, top: number, f = 1): Ring {
  const n = 20;
  const e = 2 / 3.4;
  const ry = (top - bottom) / 2;
  const yc = (top + bottom) / 2;
  const pow = (v: number): number => Math.sign(v) * Math.pow(Math.abs(v), e);
  return ngon(n, 1, Math.PI / n).map(([a, b]) => [pow(a) * hw * f, yc + pow(b) * ry * f]);
}

/** The tank's lower surface at |z|: its height above the road. */
function tankUnder(hw: number, bottom: number, top: number, z: number): number {
  const ry = (top - bottom) / 2;
  const u = Math.min(1, Math.abs(z) / hw);
  return (top + bottom) / 2 - ry * Math.pow(1 - Math.pow(u, 3.4), 1 / 3.4);
}

/** The tank's front section's bottom (raised over the fifth wheel) and where it drops to the main bottom, metres back of the trailer's front. */
const RAISED = { bottom: 1.52, to: 3.0, drop: 3.5 };

/** A European multi-compartment aluminium fuel tank semi-trailer body (TrailerSpec.trailerOwnBody). */
export function sWayTank(k: Kit, b: BodySpec, p: TrailerBodyPlace): void {
  const x0 = p.ox - b.to;
  const x1 = p.ox - b.from;
  const hw = b.hw ?? 1.235;
  const { floor, top } = b;
  const xRaise = p.ox - RAISED.to;
  const xDrop = p.ox - RAISED.drop;
  const main = (f = 1): Ring => tankRing(hw, floor, top, f);
  const front = (f = 1): Ring => tankRing(hw, RAISED.bottom, top, f);
  // the shell: the rear head, the main barrel, the step up, the raised front barrel, the front head
  const m = k.m;
  m.sweep("alloy", "x", main(0.82), x0, main(0.97), x0 + 0.12);
  m.sweep("alloy", "x", main(0.97), x0 + 0.12, main(1), x0 + 0.26, false);
  m.sweep("alloy", "x", main(1), x0 + 0.26, main(1), xDrop, false);
  m.sweep("alloy", "x", main(1), xDrop, front(1), xRaise, false);
  m.sweep("alloy", "x", front(1), xRaise, front(1), x1 - 0.26, false);
  m.sweep("alloy", "x", front(1), x1 - 0.26, front(0.97), x1 - 0.12, false);
  m.sweep("alloy", "x", front(0.97), x1 - 0.12, front(0.82), x1);
  k.keep("alloy", x0, xDrop, floor, top, -hw, hw);
  k.keep("alloy", xDrop, x1, RAISED.bottom, top, -hw, hw);
  // the bulkhead bands between the five compartments
  for (let i = 1; i < 5; i++) {
    const x = x1 - ((x1 - x0) * i) / 5;
    if (x > xDrop - 0.1 && x < xRaise + 0.1) continue;
    const r = x > xRaise ? tankRing(hw, RAISED.bottom, top, 1.01) : tankRing(hw, floor, top, 1.01);
    m.sweep("body2", "x", r, x - 0.04, r, x + 0.04);
  }
  // the saddle under the raised front, down to the underframe
  k.blk("chassis", xRaise + 0.1, x1 - 0.15, p.frame + 0.005, RAISED.bottom + 0.06, -0.55, 0.55);
  // the walkway along the top, the manhole domes, the folded rails on their posts
  k.blk("steel", x0 + 0.45, x1 - 0.45, top - 0.02, top + 0.05, -0.3, 0.3);
  for (let i = 0; i < 5; i++) {
    const x = x1 - ((x1 - x0) * (i + 0.5)) / 5;
    k.cylY("steel", x, 0, top - 0.02, top + 0.11, 0.27, 10);
    k.cylY("trim", x, 0, top + 0.11, top + 0.14, 0.12, 8);
  }
  const posts = 6;
  for (const z of [-0.6, 0.6]) {
    k.rod("alloy", [x0 + 0.55, top + 0.3, z], [x1 - 0.55, top + 0.3, z], 0.027, 4);
    for (let i = 0; i < posts; i++) {
      const x = x0 + 0.6 + ((x1 - x0 - 1.2) * i) / (posts - 1);
      k.m.rod("alloy", [x, top - 0.05, z], [x, top + 0.3, z], 0.024, 4, false);
    }
  }
  k.keep("steel", x0 + 0.45, x1 - 0.45, top - 0.02, top + 0.3, -0.62, 0.62, 10);
  // underneath: the loading cabinets ahead of the axles and the hose tubes over them
  const frontAxle = Math.max(...p.axles);
  const cab0 = frontAxle + p.wheel + 0.25;
  const cabEnd = Math.min(xDrop - 0.2, cab0 + 2.1);
  const tubeEnd = Math.min(xDrop - 0.1, p.ox - 4.25);
  for (const s of [-1, 1]) {
    const [za, zb] = ord(s * 0.68, s * 1.15);
    k.blk("body2", cab0, cabEnd, 0.55, 0.98, za, zb);
    k.sidePanel("seam", s, 1.15, (cab0 + cabEnd) / 2 - 0.01, (cab0 + cabEnd) / 2 + 0.01, 0.58, 0.95, 0.008, 0.02);
    k.sidePanel("trim", s, 1.15, cab0 + 0.15, cab0 + 0.35, 0.8, 0.86, 0.012, 0.02);
    k.sidePanel("trim", s, 1.15, cabEnd - 0.35, cabEnd - 0.15, 0.8, 0.86, 0.012, 0.02);
    for (const y of [1.12, 1.3]) {
      const zt = s * 0.95;
      const r = Math.min(0.085, tankUnder(hw, floor, top, 0.95 + 0.085) - y - 0.01);
      if (r > 0.04) k.cylX("alloy", frontAxle + p.wheel + 0.2, tubeEnd, y, zt, r, 10);
    }
  }
  k.keep("body2", cab0, cabEnd, 0.55, 0.98, -1.15, 1.15, 14);
  trailerGear(k, p, floor + 0.02, cab0 - 0.1);
  // the rear: the valve box over the underrun, the ADR plate on it, the ladder up the rear head
  const rx = p.rear;
  k.blk("chassis", rx + 0.06, x0 + 0.2, 0.84, tankUnder(hw, floor, top, 0.9) - 0.02, -0.9, 0.9);
  k.endPanel("art", -1, rx + 0.06, 0.32, 0.72, 1.12, 1.33, 0.012);
  const lx = x0 - 0.06;
  for (const z of [-0.2, 0.2]) k.rod("steel", [lx, 1.32, z], [lx, top + 0.32, z], 0.022, 4);
  for (let i = 0; i < 8; i++) {
    const y = 1.45 + ((top + 0.2 - 1.45) * i) / 7;
    k.m.rod("steel", [lx, y, -0.2], [lx, y, 0.2], 0.018, 3, false);
  }
}
