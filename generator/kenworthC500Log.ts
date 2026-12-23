// What the Kenworth C500 log truck carries behind its cab (docs/models/world-trucks-detail.md; the
// cab is kenworthC500.ts): the steps, tanks and headache rack, the tandem's springs and
// the log bolster, the pole trailer, its logs, and the wheels.
//
// Metres, `u` back from the unit's front. From the photographs in assets/kenworth-c500-log/: the
// Main Street Bridge C500 (the polished step box and the strapped tank between the front wheel and the
// tandem), the Sky Londa and California log trucks (the pole trailer: the high bunk on its turntable,
// the tapering stakes, the square reach with its hoses, the lamp box between two tube arms with their
// white mud flaps, alloy wheels with round hand holes, a dozen logs of all sizes bulging over the
// stakes' feet), the Oregon log truck (its ochre stakes, the tube rack behind the cab).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { underside } from "./kenworthC500.ts";
import { rollWheels } from "./rolling.ts";
import { axleY, ord, TYRE_SIDES, type CabResult, type Kit, type TrailerSpec, type WheelPlace } from "./truckKit.ts";

/** The load, twelve logs: centre z and y, radius; bottom first, each resting on those below or a stake. */
const LOGS: number[][] = [
  [0.92, 2.0, 0.25], [-0.93, 1.99, 0.24], [0.363, 2.06, 0.31], [-0.359, 2.09, 0.34], [0.773, 2.602, 0.37], [-0.832, 2.521, 0.3],
  [0.054, 2.643, 0.35], [-0.456, 2.85, 0.2], [-0.89, 3.098, 0.28], [0.425, 3.127, 0.26], [0.99, 3.108, 0.18], [-0.177, 3.164, 0.22],
];
/** The bunks: the beam's bottom, the stakes' top and inner face. */
const BUNK = { y0: 1.47, top: 3.55, z: 1.18 };

/** The truck behind its cab: steps, tanks, rack, springs, bolster, tail. */
export function kenworthC500Rear(k: Kit, at: { ox: number; rear: number; bunk: number; cab: CabResult }): void {
  const X = (u: number): number => at.ox - u;
  const c = k.spec.chassis;
  const [r, F] = [c.wheel, c.frame];
  const ay = axleY(r);
  const [a1, a2] = c.axles.filter((a) => !a.steer).map((a) => a.at) as [number, number];
  k.m.scope("steps and tanks", () => {
    for (const s of [-1, 1]) {
      // the polished box under the door, its two treads
      k.mass("alloy", X(3.2), X(2.42), 0.5, 1.04, ...ord(s * 0.5, s * 1.1), 16);
      k.blk("chrome", X(3.22), X(2.4), 1.035, 1.065, ...ord(s * 0.48, s * 1.18));
      for (const y of [0.46, 0.76]) k.blk("trim", X(3.12), X(2.5), y, y + 0.035, ...ord(s * 1.08, s * 1.2));
      k.sidePanel("steel", s, 1.1, X(3.08), X(2.54), 0.56, 0.7, 0.008, 0.02);
      // the fuel tank, its straps, cap and cradles
      const [t0, t1] = [3.34, 4.86];
      k.cylX("alloy", X(t1), X(t0), 0.75, s * 0.87, 0.33, 12);
      for (const u of [t0 + 0.32, t1 - 0.32]) {
        k.cylX("trim", X(u + 0.03), X(u - 0.03), 0.75, s * 0.87, 0.338, 12);
        k.blk("chassis", X(u + 0.05), X(u - 0.05), 0.72, F - 0.03, ...ord(s * 0.4, s * 0.62));
      }
      k.cylY("chrome", X(t0 + 0.55), s * 0.87, 1.06, 1.11, 0.055, 6);
      k.keep("alloy", X(t1), X(t0), 0.45, 1.05, ...ord(s * 0.56, s * 1.18), 26);
    }
  });
  k.m.scope("headache rack", () => {
    // a bent-tube hoop on outriggers, its rails and bars, a plate low between them, the braces back to the frame
    const x = X(3.88);
    const [hw, top, foot] = [1.12, 3.72, F + 0.06];
    for (const s of [-1, 1]) {
      k.m.rod("steel", [x, foot, s * hw], [x, top - 0.34, s * hw], 0.05, 6, false);
      k.rod("steel", [x, top - 0.36, s * hw], [x, top - 0.1, s * (hw - 0.1)], 0.05, 6);
      k.rod("steel", [x, top - 0.11, s * (hw - 0.09)], [x, top, s * (hw - 0.34)], 0.05, 6);
      k.rod("steel", [x - 0.02, 2.3, s * (hw - 0.03)], [X(4.42), foot, s * (hw - 0.4)], 0.032, 4);
      for (const z of [0.24, 0.72]) k.m.rod("steel", [x, 1.95, s * z], [x, top - 0.02, s * z], 0.024, 4, false);
      k.blk("lampTail", x - 0.075, x - 0.045, 3.3, 3.42, ...ord(s * 0.86, s * 0.98));
    }
    k.rod("steel", [x, top, -hw + 0.33], [x, top, hw - 0.33], 0.05, 6);
    for (const y of [1.98, 2.55, 3.12]) k.rod("steel", [x, y, -hw], [x, y, hw], 0.032, 4);
    k.blk("alloy", x - 0.015, x + 0.015, F + 0.1, 1.97, -hw + 0.03, hw - 0.03);
    k.blk("chassis", X(4.46), x + 0.09, F - 0.01, foot, -hw - 0.05, hw + 0.05);
    k.keep("steel", x - 0.05, x + 0.05, F, top, -hw, hw, 20);
    // the hoses' coils on the rack's back, down to the frame
    for (const [z, m] of [[-0.08, "reflector"], [0.08, "art2"]] as const) {
      const pts: Vec3[] = [[x - 0.03, 1.8, z], [x - 0.22, 1.5, z], [x - 0.45, 1.36, z], [X(5.0), 1.2, z]];
      for (let i = 0; i + 1 < pts.length; i++) k.m.rod(m, pts[i]!, pts[i + 1]!, 0.02, 4, false);
    }
  });
  k.m.scope("frame and tandem", () => {
    const mid = (a1 + a2) / 2;
    // cross members, the propeller shafts, the drive axles' cases
    for (const u of [4.42, 5.2, mid]) k.blk("chassis", X(u + 0.07), X(u - 0.07), F - 0.25, F - 0.03, -0.38, 0.38);
    k.rod("steel", [X(3.4), 0.86, 0], [X(a1), ay + 0.04, 0], 0.06, 6);
    k.rod("steel", [X(a1), ay + 0.04, 0], [X(a2), ay + 0.04, 0], 0.055, 6);
    for (const u of [a1, a2]) {
      k.cylX("hub", X(u) - 0.24, X(u) + 0.26, ay + 0.02, 0, 0.21, 8);
      k.pair("chassis", X(u) - 0.09, X(u) + 0.09, ay - 0.1, ay + 0.1, 0.2, 0.5);
    }
    // the walking beams from axle to axle under the springs on their trunnion, the torque rods
    for (const s of [-1, 1]) {
      const beam: Ring = [[X(a2) - 0.14, ay - 0.13], [X(a2) - 0.14, ay + 0.02], [X(mid) - 0.2, ay + 0.12], [X(mid) + 0.2, ay + 0.12], [X(a1) + 0.14, ay + 0.02], [X(a1) + 0.14, ay - 0.13], [X(mid) + 0.2, ay - 0.16], [X(mid) - 0.2, ay - 0.16]];
      k.m.sweep("chassis", "z", [...beam].reverse(), Math.min(s * 0.37, s * 0.47), [...beam].reverse(), Math.max(s * 0.37, s * 0.47));
      k.blk("chassis", X(mid) - 0.15, X(mid) + 0.15, ay + 0.05, F - 0.27, ...ord(s * 0.35, s * 0.46));
      for (const [l, y] of [[0.52, 0.0], [0.4, -0.05], [0.26, -0.1]] as const) k.blk("steel", X(mid) - l, X(mid) + l, F - 0.33 + y, F - 0.285 + y, ...ord(s * 0.36, s * 0.45));
      k.rod("steel", [X(a1), ay + 0.17, s * 0.1], [X(mid), F - 0.16, s * 0.3], 0.03, 5);
      // the brake chambers behind the axles
      for (const u of [a1, a2]) k.cylX("trim", X(u) - 0.34, X(u) - 0.12, ay + 0.12, s * 0.27, 0.08, 6);
      // the mud flaps on their spring arms
      k.rod("steel", [X(7.52), F - 0.08, s * 0.42], [X(7.7), F - 0.08, s * 1.24], 0.025, 5);
      k.blk("rubber", X(7.735), X(7.715), 0.3, F - 0.07, ...ord(s * 0.6, s * 1.22));
    }
    k.blk("chassis", X(7.6), X(7.5), F - 0.42, F - 0.03, -0.44, 0.44);
    // the hitch jaw at the frame's end
    k.blk("chassis", X(7.76), X(7.56), 0.72, 0.94, -0.14, 0.14);
    k.cylY("steel", X(7.76), 0, 0.68, 0.98, 0.05, 8);
    // an air tank between the rails and the step box, the deck behind the cab
    k.cylX("trim", X(5.08), X(4.52), F - 0.16, 0, 0.14, 8);
    k.blk("alloy", X(3.8), X(3.38), F + 0.002, F + 0.03, -0.8, 0.8);
  });
  k.m.scope("bolster", () => {
    const x = at.bunk;
    const ring = (w: number, d: number): Ring => [[x + d, -w], [x + d, w], [x - d, w], [x - d, -w]];
    k.m.loft("chassis", [...ring(0.62, 0.44)].reverse(), F - 0.01, [...ring(0.42, 0.37)].reverse(), 1.4);
    underside(k, "chassis", ring(0.62, 0.44), F - 0.01);
    k.cylY("steel", x, 0, 1.4, 1.465, 0.36, 12);
    k.pair("chassis", x - 0.5, x + 0.5, F - 0.02, F + 0.05, 0.3, 0.5);
    k.keep("chassis", x - 0.35, x + 0.35, F, 1.46, -0.5, 0.5, 8);
  });
}

/** A bunk across the logs' foot: the deep beam, the tapering stakes with their flanges, the chain over the load. */
function bunk(k: Kit, x: number): void {
  k.m.scope("bunk", () => {
    const { y0, top, z } = BUNK;
    k.blk("body", x - 0.13, x + 0.13, y0, 1.744, -z - 0.06, z + 0.06);
    k.blk("chassis", x - 0.16, x + 0.16, y0 + 0.04, y0 + 0.1, -z - 0.03, z + 0.03);
    // the turntable's cover on the beam's faces
    for (const e of [-1, 1]) k.slab("body2", [[x + e * 0.17, y0 + 0.02, -0.34], [x + e * 0.17, y0 + 0.02, 0.34], [x + e * 0.17, 1.7, 0.12], [x + e * 0.17, 1.7, -0.12]], [-e * 0.06, 0, 0]);
    for (const s of [-1, 1]) {
      const stake = (mat: string, foot: number, head: number, ya: number, yb: number, za: number, zb: number): void =>
        k.slab(mat, [[x - foot, ya, s * zb], [x + foot, ya, s * zb], [x + head, yb, s * zb], [x - head, yb, s * zb]], [0, 0, s * (za - zb)]);
      stake("body", 0.15, 0.065, y0 - 0.04, top, z + 0.004, z + 0.07);
      stake("body", 0.06, 0.03, y0, top - 0.02, z + 0.06, z + 0.12);
      // the gusset at the foot, the release's bracket and its chain
      k.slab("body", [[x + 0.02, 1.73, s * (z + 0.03)], [x + 0.02, 1.73, s * (z - 0.22)], [x + 0.02, 1.95, s * (z + 0.03)]], [-0.04, 0, 0]);
      k.blk("chassis", x - 0.09, x + 0.09, y0 - 0.02, y0 + 0.2, ...ord(s * (z + 0.05), s * (z + 0.13)));
      k.keep("body", x - 0.08, x + 0.08, y0, top, ...ord(s * z, s * (z + 0.12)), 36);
    }
    k.keep("body", x - 0.13, x + 0.13, y0, 1.74, -z, z, 9);
  });
}

/** The pole trailer: the logs on both bunks, the reach, the trailer's frame, springs, lamps and flaps. */
export function kenworthC500Pole(k: Kit, t: TrailerSpec, at: { ox: number; rear: number; pivot: Vec3 }): void {
  const X = (u: number): number => at.ox - u;
  const r = t.wheel ?? 0.5;
  const ay = axleY(r);
  const [a1, a2] = t.axles.map((a) => a.at) as [number, number];
  const mid = (a1 + a2) / 2;
  const front = at.pivot[0];
  bunk(k, front);
  bunk(k, X(mid));
  logs(k, at);
  k.m.scope("reach", () => {
    // the arm under the front bunk, the square tube to the trailer, its clamp and hoses
    k.blk("chassis", front - 0.78, front - 0.12, 1.5, 1.64, -0.1, 0.1);
    k.blk("chassis", front - 0.86, front - 0.7, 1.22, 1.64, -0.11, 0.11);
    k.mass("body2", X(mid) + 0.3, front - 0.72, 1.24, 1.4, -0.085, 0.085, 17);
    k.blk("chassis", X(mid) + 0.55, X(mid) + 1.0, 1.21, 1.43, -0.12, 0.12);
    const n = 9;
    const [h0, h1] = [front - 1.9, X(mid) + 1.0];
    const p = (i: number): Vec3 => [h0 + ((h1 - h0) * i) / n, 1.26 - (i % 3 ? 0.22 : 0), 0.06 - 0.12 * (i % 2)];
    for (let i = 0; i < n; i++) k.m.rod("rubber", p(i), p(i + 1), 0.022, 4, false);
  });
  k.m.scope("trailer frame", () => {
    const [f0, f1] = [a1 - 0.55, a2 + 0.86];
    k.pair("body2", X(f1), X(f0), 0.92, 1.12, 0.32, 0.42);
    for (const u of [f0 + 0.1, mid, f1 - 0.08]) k.blk("body2", X(u + 0.08), X(u - 0.08), 0.94, 1.1, -0.36, 0.36);
    // the bolster under the bunk with its struts, the turntable
    const ring = (w: number, d: number): Ring => [[X(mid) - d, -w], [X(mid) - d, w], [X(mid) + d, w], [X(mid) + d, -w]];
    k.m.loft("body2", ring(0.7, 0.4), 1.11, ring(0.42, 0.35), 1.41);
    underside(k, "body2", ring(0.7, 0.4), 1.11);
    k.cylY("steel", X(mid), 0, 1.4, 1.475, 0.34, 12);
    k.rod("chassis", [X(f0 + 0.1), 1.08, 0], [X(mid) + 0.35, 1.32, 0], 0.07, 6);
    for (const s of [-1, 1]) {
      // the springs over the axles, their hangers and the radius rods
      for (const a of [a1, a2]) {
        for (const [l, y] of [[0.52, 0.79], [0.32, 0.72]] as const) k.blk("steel", X(a) - l, X(a) + l, y, y + 0.075, ...ord(s * 0.35, s * 0.44));
        k.blk("chassis", X(a) - 0.09, X(a) + 0.09, ay - 0.1, 0.86, ...ord(s * 0.34, s * 0.46));
        k.rod("steel", [X(a) + 0.05, ay - 0.08, s * 0.3], [X(a) + 0.55, 0.84, s * 0.3], 0.03, 5);
        k.cylX("trim", X(a) - 0.32, X(a) - 0.12, ay + 0.05, s * 0.2, 0.08, 6);
      }
      for (const u of [a1 - 0.52, mid, a2 + 0.52]) k.blk("chassis", X(u + 0.06), X(u - 0.06), 0.76, 0.95, ...ord(s * 0.34, s * 0.45));
    }
    k.keep("body2", X(f1), X(f0), 0.6, 1.12, -0.44, 0.44, 30);
  });
  k.m.scope("tail", () => {
    // the lamp box between the frame's ends, the tube arms with their white flaps
    const x = X(a2 + 0.86);
    k.mass("body2", x - 0.1, x + 0.05, 0.9, 1.13, -0.5, 0.5, 12);
    for (const s of [-1, 1]) {
      for (const [z, m] of [[0.41, "lampTail"], [0.25, "lampAmber"]] as const) {
        const ring = ngon(8, 0.062, 0, s * z, 1.02);
        k.m.sweep(m, "x", ring, x - 0.125, ring, x - 0.09);
      }
      k.rod("alloy", [x - 0.03, 1.07, s * 0.49], [x - 0.03, 1.09, s * 1.27], 0.045, 6);
      k.blk("plate", x - 0.045, x - 0.02, 0.27, 1.06, ...ord(s * 0.58, s * 1.24));
      k.endPanel("reflector", -1, x - 0.045, ...ord(s * 0.7, s * 1.12), 0.56, 0.72, 0.008, 0.015);
      k.keep("plate", x - 0.05, x - 0.01, 0.3, 1.1, ...ord(s * 0.58, s * 1.24), 11);
    }
    k.endPanel("plate", -1, x - 0.1, -0.15, 0.15, 0.93, 1.08, 0.01, 0.02);
    k.cylZ("steel", x + 0.02, 0.72, -0.42, 0.42, 0.05, 6);
    k.pair("chassis", x - 0.02, x + 0.06, 0.7, 0.93, 0.34, 0.41);
  });
}

/** The logs, the load: each tapers from butt to top, a rough round with a pale sawn face at both ends. */
function logs(k: Kit, at: { ox: number; rear: number }): void {
  const floor = 1.75;
  k.itemLoad(["wood"], (at.ox + at.rear) / 2, floor, LOGS.length, (item) => k.m.scope("logs", () => {
    LOGS.forEach(([z, y, r], i) => item(i, () => {
      const xa = at.ox - ((i * 5) % 7) * 0.07;
      const xb = at.rear + ((i * 3) % 8) * 0.17;
      // every other log lies with its butt forward; the bark's round is a little uneven
      const [ra, rb] = i % 2 ? [r! * 0.985, r! * 0.86] : [r! * 0.88, r! * 0.985];
      const n = r! > 0.23 ? 9 : 7;
      const ring = (q: number, g = 1): Ring => Array.from({ length: n }, (_, j): [number, number] => {
        const a = ((j + 0.3 * (i % 3)) * 2 * Math.PI) / n;
        const f = q * g * (1 - 0.045 * ((j * 3 + i) % 3));
        // the log rests on its underside whatever its taper
        return [z! + f * Math.cos(a), y! - (r! - q) * 0.6 + f * Math.sin(a)];
      });
      const mat = i % 2 ? "loadBark" : "loadBarkDark";
      k.m.sweep(mat, "x", ring(rb), xb, ring(ra), xa, false);
      const face = (x: number, q: number, e: number): void => {
        const rim = ring(q).map(([a, b]): Vec3 => [x, b, a]);
        // the bark's edge shows round the sawn face of the thick logs
        const edge = r! > 0.25 ? 0.9 : 1;
        const saw = ring(q, edge).map(([a, b]): Vec3 => [x + e * (edge < 1 ? 0.006 : 0), b, a]);
        for (let j = 0; j < n; j++) {
          const g = (j + 1) % n;
          if (edge < 1) k.m.facets(mat, [rim[j]!, rim[g]!, saw[g]!, rim[j]!, saw[g]!, saw[j]!], [e, 0, 0]);
          if (j > 0 && j < n - 1) k.m.facets("loadLogEnd", [saw[0]!, saw[j]!, saw[g]!], [e, 0, 0]);
        }
      };
      face(xa, ra, 1);
      face(xb, rb, -1);
    }));
    k.keep("loadBark", at.rear + 0.5, at.ox - 0.2, floor, 2.95, -1.16, 1.16);
    k.keep("loadBarkDark", at.rear + 0.5, at.ox - 0.2, 2.9, 3.36, -0.95, 0.7, 13);
  }));
}

/** Surfaces of revolution about a wheel's axle: `[d, r, mat]` rows, d outwards from the inner face; row i's material fills i-1 to i. */
function turned(k: Kit, x: number, y: number, zi: number, face: number, rows: ReadonlyArray<readonly [number, number, string?]>, n: number): void {
  const P = ([d, r]: readonly [number, number, string?], a: number): Vec3 => [x + r * Math.cos(a), y + r * Math.sin(a), zi + face * d];
  for (let i = 1; i < rows.length; i++) {
    const [p, q] = [rows[i - 1]!, rows[i]!];
    for (let j = 0; j < n; j++) {
      const [a, b] = [((j - 0.5) * 2 * Math.PI) / n, ((j + 0.5) * 2 * Math.PI) / n];
      const m = (a + b) / 2;
      const out: Vec3 = [(q[0] - p[0]) * Math.cos(m), (q[0] - p[0]) * Math.sin(m), face * (p[1] - q[1])];
      if (p[1] > 0) k.m.facets(q[2]!, [P(p, a), P(p, b), P(q, b)], out);
      if (q[1] > 0) k.m.facets(q[2]!, [P(p, a), P(q, b), P(q, a)], out);
    }
  }
}

/** A wheel's rolling part. */
const spinName = (w: WheelPlace): string => (w.steer ? `wheel-front-${w.side < 0 ? "left" : "right"}-spin` : `wheel-rear-${w.nth}-${w.side < 0 ? "left" : "right"}`);

/** A wheel: the tyre with its shoulders; rolling in it the alloy disc with eight hand holes and ten nuts, dished on the drive axles. */
export function kenworthC500Wheel(k: Kit, x: number, r: number, z0: number, z1: number, at: WheelPlace): void {
  const ay = axleY(r);
  const W = z1 - z0;
  const f = at.side;
  const zi = f > 0 ? z0 : z1;
  if (!at.outer) {
    turned(k, x, ay, zi, f, [[0, 0], [0, r, "rubber"], [W, r, "rubber"], [W, 0, "rubber"]], TYRE_SIDES);
    return;
  }
  const wall: Array<readonly [number, number, string?]> = [[0, 0], [0, r, "rubber"], [W - 0.05, r, "rubber"], [W, 0.9 * r, "rubber"], [W - 0.012, 0.58 * r, "rubber"]];
  turned(k, x, ay, zi, f, wall, TYRE_SIDES);
  k.m.spin(spinName(at), [x, ay, (z0 + z1) / 2], () => {
    // the disc's plane at the nuts: near the face on the steered wheels, deep in the others
    const d = at.steer ? W - 0.03 : W - 0.13;
    const holes = d - (at.steer ? 0.05 : -0.035);
    turned(k, x, ay, zi, f, [[W - 0.035, 0.62 * r], [W + 0.004, 0.59 * r, "rim"], [holes, 0.5 * r, "alloy"], [d, 0.3 * r, "rim"], [d, 0.17 * r, "rim"], [W, 0.13 * r, "hub"], [W, 0, "hub"]], 10);
    for (let i = 0; i < 8; i++) {
      // a hand hole lies on the slope between the rim and the nuts' ring
      const a = ((i + 0.5) * Math.PI) / 4;
      const g = (rad: number): number => zi + f * (d + ((holes - d) * (rad - 0.3 * r)) / (0.2 * r) + 0.004);
      const hole = Array.from({ length: 4 }, (_, j): Vec3 => {
        const [p, q] = [0.4 * r + 0.038 * Math.cos((j * Math.PI) / 2), 0.038 * Math.sin((j * Math.PI) / 2)];
        return [x + p * Math.cos(a) - q * Math.sin(a), ay + p * Math.sin(a) + q * Math.cos(a), g(p)];
      });
      for (let j = 1; j < 3; j++) k.m.facets("seam", [hole[0]!, hole[j]!, hole[j + 1]!], [0, 0, f]);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const c: [number, number] = [x + 0.24 * r * Math.cos(a), ay + 0.24 * r * Math.sin(a)];
      const foot = Array.from({ length: 3 }, (_, j): Vec3 => [c[0] + 0.024 * Math.cos(a + (j * 2 * Math.PI) / 3), c[1] + 0.024 * Math.sin(a + (j * 2 * Math.PI) / 3), zi + f * (d + (at.steer ? -0.003 : 0.005))]);
      // the nuts stand out on the steered wheels; in the dished ones they are dots
      if (at.steer) for (let j = 0; j < 3; j++) k.m.facets("chrome", [foot[j]!, foot[(j + 1) % 3]!, [c[0], c[1], zi + f * (d + 0.03)]], [0, 0, f]);
      else k.m.facets("chrome", foot, [0, 0, f]);
    }
  });
}

/** Adds the rolling clip to the built truck, its wheels kenworthC500Wheel's. */
export function rollC500(m: MeshBuilder, r: number): MeshBuilder {
  const names: string[] = ["wheel-front-left-spin", "wheel-front-right-spin"];
  for (let i = 1; i <= 4; i++) names.push(`wheel-rear-${i}-left`, `wheel-rear-${i}-right`);
  rollWheels(m, names, 2 * r);
  return m;
}
