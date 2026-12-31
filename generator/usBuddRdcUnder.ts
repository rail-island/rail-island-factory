// The Budd RDC below its floor (usBuddRdc.ts; docs/models/us-transit.md): the two trucks and the equipment
// between them. The car is drawn with its A end at +X: p is metres from that end's coupling plane, l metres
// left of the centre line looking out of the A end (z = -l).
//
// The trucks are measured on the CB drawing (2.591 m wheelbase, 838 mm wheels, frame 0.76 - 0.91 m) and
// drawn after the photographs of Lehigh Valley 40; the equipment's places come from the plan in Budd's
// operator's manual (47.9 px/m), its shapes from the same photographs, which show the A end's left side.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { line } from "./emdF7Nose.ts";
import { RDC_HALF } from "./usBuddRdcEnd.ts";

/** The trucks' centres from either coupling plane, half the wheelbase, the wheel. */
export const RDC_TRUCK_P = 3.886;
const AXLE = 1.2955, WHEEL = 0.419;

const X = (p: number): number => RDC_HALF - p;
/** A box over p0..p1, y0..y1, l0..l1. */
const crate = (m: MeshBuilder, mat: string, p0: number, p1: number, y0: number, y1: number, l0: number, l1: number): void => block(m, mat, X(p1), X(p0), y0, y1, -l1, -l0);
/** A tank lying along the car. */
function tank(m: MeshBuilder, mat: string, p0: number, p1: number, y: number, l: number, r: number, n = 12): void {
  const a = ngon(n, r, 0, -l, y), b = ngon(n, r * 0.7, 0, -l, y);
  m.sweep(mat, "x", b, X(p1), a, X(p1 - 0.07));
  m.sweep(mat, "x", a, X(p1 - 0.07), a, X(p0 + 0.07), false);
  m.sweep(mat, "x", a, X(p0 + 0.07), b, X(p0));
}

/** One truck about model x xc. */
export function drawRdcTruck(m: MeshBuilder, xc: number): void {
  const ay = WHEEL * Math.cos(Math.PI / 20);
  for (const dx of [-AXLE, AXLE])
    m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(8, 0.085, 0, x, ay);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9);
      for (const s of [-1, 1]) {
        extrude(m, "steel", "z", ngon(20, WHEEL, Math.PI / 20, x, ay), side(s, 0.665, 0.8));
        extrude(m, "wheel", "z", ngon(16, WHEEL * 0.8, 0, x, ay), side(s, 0.8, 0.83));
        // the disc brake on the axle inside each wheel
        extrude(m, "steel", "z", ngon(12, 0.3, 0, x, ay), side(s, 0.34, 0.44));
        // the roller bearing's box and its round cover
        extrude(m, "rdcTruck", "z", ngon(10, 0.155, 0, x, ay), side(s, 0.83, 1.09));
        extrude(m, "rdcBox", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.09, 1.14));
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const cut = (mat: string, q: readonly Pt[], z0: number, z1: number) => extrude(m, mat, "z", q.map((t): Pt => [xc + t[0], t[1]]), side(s, z0, z1));
      // the top member: an I section, its flanges standing out of its web, the ends sloping down
      cut("rdcTruck", [[-1.7, 0.745], [1.7, 0.745], [1.76, 0.8], [1.62, 0.9], [-1.62, 0.9], [-1.76, 0.8]], 0.86, 1.08);
      cut("rdcTruckLight", [[-1.64, 0.9], [1.64, 0.9], [1.62, 0.925], [-1.62, 0.925]], 0.83, 1.13);
      cut("rdcTruckLight", [[-1.72, 0.735], [1.72, 0.735], [1.725, 0.76], [-1.725, 0.76]], 0.84, 1.12);
      for (const k of [-1, 1]) {
        const at = (u: number) => k * (AXLE + u);
        // the pedestal round the box: the outer leg leaning out, the inner one upright, the tie below
        cut("rdcTruck", [[at(0.2), 0.2], [at(0.33), 0.2], [at(0.42), 0.74], [at(0.24), 0.74]], 0.88, 1.09);
        cut("rdcTruck", [[at(-0.33), 0.2], [at(-0.2), 0.2], [at(-0.2), 0.74], [at(-0.4), 0.74]], 0.88, 1.09);
        cut("rdcTruckLight", [[at(-0.34), 0.135], [at(0.34), 0.135], [at(0.34), 0.2], [at(-0.34), 0.2]], 0.87, 1.1);
        // the pad between the box and the frame
        cut("rdcDark", [[at(-0.13), 0.55], [at(0.13), 0.55], [at(0.13), 0.74], [at(-0.13), 0.74]], 0.88, 1.03);
      }
      // the drop equalizer: a deep cradle slung between the inner legs
      for (const q of line([[-0.93, 0.72], [-0.88, 0.42], [-0.74, 0.24], [-0.5, 0.19], [0.5, 0.19], [0.74, 0.24], [0.88, 0.42], [0.93, 0.72]], 0.13)) cut("rdcTruckLight", q, 0.96, 1.1);
      for (const u of [-0.55, 0.55]) {
        cut("rdcTruck", [[u - 0.13, 0.25], [u + 0.13, 0.25], [u + 0.1, 0.3], [u - 0.1, 0.3]], 0.9, 1.12);
        coil(m, "rdcSpring", xc + u, s * 1.01, 0.3, 0.735, 0.115, 3, 8);
      }
      // the bolster's springs on their plank, seen through the frame
      cut("rdcTruck", [[-0.4, 0.27], [0.4, 0.27], [0.4, 0.34], [-0.4, 0.34]], 0.72, 0.94);
      for (const u of [-0.15, 0.15]) coil(m, "rdcSpring", xc + u, s * 0.83, 0.34, 0.66, 0.11, 1, 6);
      cut("rdcDark", [[-0.34, 0.66], [0.34, 0.66], [0.34, 0.745], [-0.34, 0.745]], 0.5, 0.95);
      // the brake cylinder over the equalizer and its pipe
      m.rod("rdcBox", [xc - 0.72, 0.6, s * 1.13], [xc + 0.12, 0.6, s * 1.13], 0.03, 6);
      for (const u of [-0.74, 0.12]) m.rod("rdcTruckLight", [xc + u - 0.03, 0.6, s * 1.13], [xc + u + 0.03, 0.6, s * 1.13], 0.075, 8);
    }
    // across the truck: the spring plank, the bolster, the transoms and the end pieces
    block(m, "rdcDark", xc - 0.38, xc + 0.38, 0.28, 0.335, -0.72, 0.72);
    block(m, "rdcDark", xc - 0.3, xc + 0.3, 0.7, 0.96, -0.86, 0.86);
    for (const u of [-0.5, 0.5]) block(m, "rdcDark", xc + u - 0.09, xc + u + 0.09, 0.52, 0.86, -0.86, 0.86);
    for (const u of [-1.66, 1.66]) block(m, "rdcDark", xc + u - 0.05, xc + u + 0.05, 0.76, 0.89, -0.86, 0.86);
  });
}

/** A power pack in its pan under the floor: l from the middle (`in`) to the side it is serviced from (`out`). */
function power(m: MeshBuilder, p0: number, p1: number, inner: number, outer: number, axle: number): void {
  const k = Math.sign(outer - inner);
  const sec: Pt[] = [[-inner, 1.0], [-outer, 1.0], [-outer, 0.62], [-(outer - 0.16 * k), 0.36], [-(inner + 0.1 * k), 0.36], [-inner, 0.5]];
  m.sweep("rdcPan", "x", sec, X(p1), sec, X(p0));
  // the louvred doors in its side
  const pm = (p0 + p1) / 2, z0 = -(outer + 0.012 * k), z1 = -(outer - 0.05 * k);
  for (const a of [p0 + 0.12, pm + 0.05]) {
    const b = a + (p1 - p0) / 2 - 0.17;
    block(m, "rdcBox", X(b), X(a), 0.64, 0.95, Math.min(z0, z1), Math.max(z0, z1));
    for (const y of [0.7, 0.79, 0.88]) for (let i = 0; i < 5; i++) {
      const c = a + 0.12 + ((b - a - 0.24) * (i + 0.5)) / 5, z = -(outer + 0.016 * k);
      m.facets("rdcDark", [[X(c + 0.08), y - 0.025, z], [X(c - 0.08), y - 0.025, z], [X(c - 0.08), y + 0.025, z], [X(c + 0.08), y - 0.025, z], [X(c - 0.08), y + 0.025, z], [X(c + 0.08), y + 0.025, z]], [0, 0, -k]);
    }
  }
  // the torque converter's end and the shaft to the truck's inner axle
  const near = Math.abs(p0 - axle) < Math.abs(p1 - axle) ? p0 : p1, d = Math.sign(near - axle);
  const mid = (inner + 0.45 * k) * 0.4;
  crate(m, "rdcDark", Math.min(near, near - 0.35 * d), Math.max(near, near - 0.35 * d), 0.46, 0.92, mid - 0.3, mid + 0.3);
  m.rod("steel", [X(near - 0.35 * d), 0.62, -mid], [X(axle + 0.12 * d), 0.44, 0], 0.05, 6);
  crate(m, "rdcDark", axle - 0.2, axle + 0.2, 0.3, 0.62, -0.22, 0.22);
}

/** Everything under the floor between the trucks, and the sand hoppers beside the steps. */
export function drawRdcUnderfloor(m: MeshBuilder): void {
  const a1 = RDC_TRUCK_P + AXLE, a2 = 2 * RDC_HALF - a1;
  m.scope("centre sill", () => crate(m, "rdcDark", 5.6, 20.3, 0.86, 0.99, -0.4, 0.4));
  m.scope("engine 2", () => power(m, 6.54, 9.4, 0.43, -1.36, a1));
  m.scope("engine 1", () => power(m, 16.5, 19.3, -0.43, 1.36, a2));
  m.scope("fuel tank", () => tank(m, "rdcPan", 11.0, 14.8, 0.66, 0, 0.3));
  m.scope("air reservoirs", () => {
    tank(m, "rdcBox", 5.85, 7.45, 0.72, 0.98, 0.24, 14);
    for (const p of [6.15, 7.15]) crate(m, "rdcDark", p - 0.03, p + 0.03, 0.9, 1.0, 0.8, 1.16);
    tank(m, "rdcBox", 16.4, 17.25, 0.76, -1.14, 0.2);
    // the two by the engine stand ahead of the truck's wheels
    for (const l of [-1.18, -0.76]) tank(m, "rdcBox", 18.7, 19.75, 0.8, l, 0.17, 10);
  });
  m.scope("water tanks", () => { tank(m, "rdcPan", 10.4, 11.65, 0.7, -0.86, 0.28); tank(m, "rdcPan", 14.25, 15.6, 0.7, 0.92, 0.28); });
  m.scope("control cabinet", () => {
    crate(m, "rdcBox", 8.25, 9.25, 0.48, 1.0, 0.6, 1.33);
    for (const p of [8.27, 8.77]) crate(m, "rdcTruckLight", p, p + 0.46, 0.53, 0.94, 1.32, 1.35);
    crate(m, "rdcBox", 9.35, 9.6, 0.62, 1.0, 0.85, 1.3);
    m.rod("rdcBox", [X(7.55), 0.95, -1.2], [X(8.25), 0.56, -1.2], 0.03, 5);
  });
  m.scope("battery box", () => {
    crate(m, "rdcBox", 9.7, 11.65, 0.42, 1.0, 0.5, 1.33);
    for (const p of [9.73, 10.69]) {
      crate(m, "rdcTruckLight", p, p + 0.93, 0.46, 0.96, 1.32, 1.355);
      for (const q of [0.3, 0.55]) m.rod("rdcDark", [X(p + q), 0.83, -1.35], [X(p + q), 0.83, -1.365], 0.06, 8);
    }
  });
  m.scope("air cleaners", () => { for (const l of [1.12, -1.16]) m.prism("rdcBox", ngon(10, 0.19, 0, X(12.05), -l), 0.5, 1.0); });
  for (const l of [1.12, -1.16]) m.cap("rdcBox", ngon(10, 0.19, 0, X(12.05), -l), 0.5, false);
  m.scope("air conditioning", () => {
    crate(m, "rdcBox", 12.6, 13.75, 0.44, 1.0, -1.32, -0.42);
    for (const p of [12.9, 13.45]) m.rod("rdcDark", [X(p), 0.72, 1.3], [X(p), 0.72, 1.335], 0.2, 12);
    crate(m, "rdcPan", 13.94, 15.0, 0.5, 1.0, -1.28, -0.42);
    crate(m, "rdcBox", 15.2, 15.55, 0.6, 1.0, -1.25, -0.7);
  });
  m.scope("generators", () => { tank(m, "rdcPan", 9.75, 10.35, 0.74, -0.25, 0.22, 10); tank(m, "rdcPan", 15.5, 16.15, 0.74, 0.25, 0.22, 10); });
  m.scope("compressor", () => { crate(m, "rdcPan", 15.85, 16.3, 0.55, 1.0, -1.2, -0.45); });
  // a hopper with its filler and pipe behind each flight of steps
  m.scope("sand hoppers", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const x = e * (RDC_HALF - 2.02), top: Pt[] = [[x - 0.16, s * 1.02], [x + 0.16, s * 1.02], [x + 0.16, s * 1.36], [x - 0.16, s * 1.36]];
      const foot: Pt[] = [[x - 0.05, s * 1.1], [x + 0.05, s * 1.1], [x + 0.05, s * 1.24], [x - 0.05, s * 1.24]];
      const wind = (q: Pt[]): Pt[] => (s > 0 ? [...q].reverse() : q);
      m.loft("rdcBox", wind(foot), 0.6, wind(top), 0.76, false);
      m.prism("rdcBox", wind(top), 0.76, 1.0, false);
      m.rod("rdcDark", [x, 0.88, s * 1.35], [x, 0.88, s * 1.39], 0.08, 8);
      const pipe: Vec3 = [e * (RDC_HALF - 2.1), 0.2, s * 0.86];
      m.rod("rdcDark", [x, 0.62, s * 1.17], pipe, 0.025, 5);
    }
  });
}
