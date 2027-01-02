// The R160 below its floor (nycR160.ts; docs/models/us-transit.md): the trucks and the equipment between them,
// after car 8539 on its delivery (the truck and the left side in full view) and 9184 (the same side).
// The axles stand 0.89 m and 3.02 m behind the body's end on the fitted camera: a 7 ft wheelbase, 34 in wheels.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { box, field, plateOn, type Flat } from "./usF40phNose.ts";
import { R160_BODY, R160_X } from "./nycR160Body.ts";

export const R160_TRUCK_D: readonly number[] = [1.95, R160_BODY - 1.95];
const AXLE = 1.067, WHEEL = 0.432;

/** One truck about model x xc; `e` +1 for the front one: the traction side of each faces its own end. */
export function r160Truck(m: MeshBuilder, xc: number, e: number): void {
  const ay = WHEEL * Math.cos(Math.PI / 24);
  for (const k of [-1, 1])
    m.scope("wheelset", () => {
      const x = xc + k * AXLE, axle = ngon(8, 0.085, 0, x, ay);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9);
      for (const s of [-1, 1]) {
        extrude(m, "steel", "z", ngon(24, WHEEL, Math.PI / 24, x, ay), side(s, 0.665, 0.8));
        const face = (c: number): Flat => ({ o: [0, 0, s * c], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, s] }), disc = (r: number, n: number) => ngon(n, r, 0, x, ay).map((q): Pt => [q[0], q[1]]);
        field(m, "r160Truck", face(0.8), disc(WHEEL * 0.8, 16), 0.003);
        // the round axle box with the bright ring of its cover
        extrude(m, "r160Truck", "z", ngon(10, 0.16, 0, x, ay), side(s, 0.79, 1.04));
        extrude(m, "r160Bracket", "z", ngon(10, 0.125, 0, x, ay), side(s, 1.03, 1.065));
        field(m, "r160Truck", face(1.065), disc(0.08, 8), 0.005);
      }
      // the traction motor and its gear case
      const inn = (a: number, b: number): [number, number] => (k < 0 ? [x + a, x + b] : [x - b, x - a]);
      block(m, "r160Truck", ...inn(0.12, 0.72), 0.24, 0.66, -0.45, 0.4);
      block(m, "r160TruckLight", ...inn(-0.24, 0.3), 0.2, 0.68, 0.42, 0.62);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const part = (mat: string, q: readonly Pt[], z0: number, z1: number) => extrude(m, mat, "z", q.map((t): Pt => [xc + t[0], t[1]]), side(s, z0, z1));
      // the side frame: high over the boxes, dropped between them
      part("r160Truck", [[-1.32, 0.7], [-0.82, 0.68], [-0.82, 0.83], [-1.28, 0.83]], 0.86, 1.04);
      part("r160Truck", [[0.82, 0.68], [1.32, 0.7], [1.28, 0.83], [0.82, 0.83]], 0.86, 1.04);
      part("r160Truck", [[-0.84, 0.68], [-0.58, 0.42], [-0.44, 0.62], [-0.82, 0.83]], 0.87, 1.03);
      part("r160Truck", [[0.58, 0.42], [0.84, 0.68], [0.82, 0.83], [0.44, 0.62]], 0.87, 1.03);
      part("r160Truck", [[-0.6, 0.4], [0.6, 0.4], [0.46, 0.64], [-0.46, 0.64]], 0.88, 1.02);
      for (const k of [-1, 1]) {
        const at = (u: number) => k * (AXLE + u);
        // the chevron rubber springs either side of the box, the legs they bear on
        for (const q of [-1, 1]) {
          const leg: Pt[] = [[at(q * 0.15), 0.34], [at(q * 0.25), 0.34], [at(q * 0.27), 0.72], [at(q * 0.12), 0.72]];
          part("rubber", leg, 0.875, 1.0);
        }
        // the cap over the box with its bolts
        part("r160TruckLight", [[at(-0.1), 0.58], [at(0.1), 0.58], [at(0.1), 0.69], [at(-0.1), 0.69]], 0.9, 1.05);
      }
      // the air spring on the dropped frame
      m.rod("rubber", [xc, 0.64, s * 0.95], [xc, 0.88, s * 0.95], 0.22, 12);
      m.rod("r160TruckLight", [xc, 0.745, s * 0.95], [xc, 0.775, s * 0.95], 0.235, 12);
      // the third-rail beam under the axle boxes, the shoe's fuse box and the shoe itself
      block(m, "shoeBeam", xc - 0.95, xc + 0.95, 0.215, 0.3, ...side(s, 1.09, 1.15));
      for (const k of [-1, 1]) block(m, "shoeBeam", xc + k * 0.88 - 0.05, xc + k * 0.88 + 0.05, 0.215, 0.52, ...side(s, 0.99, 1.1));
      for (const u of [-0.22, 0.0]) { m.rod("fuse", [xc + u, 0.2, s * 1.21], [xc + u, 0.44, s * 1.21], 0.075, 8); }
      block(m, "fuse", xc - 0.28, xc + 0.06, 0.29, 0.36, ...side(s, 1.14, 1.27));
      block(m, "r160Hazard", xc - 0.14, xc - 0.08, 0.2, 0.43, ...side(s, 1.2, 1.29));
      block(m, "r160Truck", xc + 0.16, xc + 0.3, 0.19, 0.4, ...side(s, 1.14, 1.24));
      block(m, "steel", xc + 0.12, xc + 0.34, 0.165, 0.195, ...side(s, 1.16, 1.43));
      // the levelling valve's upright rod by the axle towards the car's middle
      m.rod("ssBright", [xc - e * 0.66, 0.84, s * 1.09], [xc - e * 0.66, 0.56, s * 1.09], 0.016, 5);
      m.rod("r160TruckLight", [xc - e * 0.66, 0.57, s * 1.09], [xc - e * 0.4, 0.55, s * 1.0], 0.016, 5);
    }
    // across the truck
    for (const u of [-0.25, 0.25]) block(m, "r160Truck", xc + u - 0.1, xc + u + 0.1, 0.44, 0.63, -0.9, 0.9);
    block(m, "r160Truck", xc - 0.28, xc + 0.28, 0.86, 0.925, -1.18, 1.18);
  });
}

/** What the body carries down beside each truck: the slanted bracket and the bolster's end with its label. */
function anchor(m: MeshBuilder, d: number, e: number): void {
  const x = (u: number) => R160_X(d) + e * u;
  for (const s of [1, -1]) {
    extrude(m, "r160Bracket", "z", [[x(0.7), 0.95], [x(0.2), 0.95], [x(0.2), 0.56], [x(0.42), 0.56]], side(s, 1.33, 1.38));
    block(m, "r160Bracket", Math.min(x(0.2), x(0.26)), Math.max(x(0.2), x(0.26)), 0.56, 0.95, ...side(s, 1.12, 1.33));
    block(m, "r160Truck", Math.min(x(0.17), x(-0.33)), Math.max(x(0.17), x(-0.33)), 0.62, 0.86, ...side(s, 1.14, 1.34));
    block(m, "r160TruckLight", Math.min(x(0.12), x(-0.27)), Math.max(x(0.12), x(-0.27)), 0.84, 0.95, ...side(s, 1.16, 1.3));
    block(m, "numberWhite", Math.min(x(-0.02), x(-0.14)), Math.max(x(-0.02), x(-0.14)), 0.74, 0.79, ...side(s, 1.33, 1.346));
  }
}

/** The equipment between the trucks: the left side from the front as photographed, the right side the same turned end for end. */
export function r160Underfloor(m: MeshBuilder): void {
  const L = R160_BODY;
  for (const s of [1, -1]) {
    const at = (d: number) => R160_X(s < 0 ? d : L - d), k = s < 0 ? 1 : -1;
    const crate = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), y0, y1, ...side(s, z0, z1));
    const face = (z: number): Flat => ({ o: [at(0), 0, s * z], u: [-k, 0, 0], v: [0, 1, 0], n: [0, 0, s] });
    // a cased box: its body, a lid plate a panel, a label
    const cased = (name: string, d0: number, d1: number, y0: number, panels: number, mat = "r160Box") => m.scope(name, () => {
      crate(mat, d0, d1, y0, 0.945, 0.3, 1.24);
      crate("r160Boxlid", d0 - 0.015, d1 + 0.015, 0.88, 0.91, 0.5, 1.262);
      const w = (d1 - d0) / panels;
      for (let i = 0; i < panels; i++) {
        plateOn(m, "r160Boxlid", face(1.24), box(d0 + i * w + 0.04, d0 + (i + 1) * w - 0.04, y0 + 0.05, 0.85), -0.005, 0.014);
        field(m, "numberWhite", face(1.24), box(d0 + (i + 0.5) * w - 0.05, d0 + (i + 0.5) * w + 0.05, y0 + 0.2, y0 + 0.26), 0.018);
      }
    });
    cased("propulsion inverter", 3.68, 6.0, 0.46, 2);
    // the cable glands under the inverters
    m.scope("glands", () => { for (const d of [4.0, 5.1, 6.6]) crate("r160Crate", d, d + 0.3, 0.4, 0.5, 1.05, 1.17); });
    cased("auxiliary inverter", 6.25, 7.15, 0.46, 1);
    m.scope("battery box", () => {
      crate("r160Yellow", 7.45, 8.2, 0.52, 0.945, 0.4, 1.26);
      for (const y of [0.64, 0.7, 0.76]) field(m, "r160Crate", face(1.26), box(7.6, 8.05, y, y + 0.022), 0.006);
      crate("r160Truck", 7.43, 8.22, 0.87, 0.9, 0.5, 1.28);
    });
    cased("converter", 8.45, 10.85, 0.42, 2);
    m.scope("braking resistors", () => {
      for (const d of [11.35, 12.1]) {
        crate("r160Slot", d + 0.012, d + 0.648, 0.46, 0.94, 0.4, 1.19);
        for (const q of [[d, d + 0.05, 0.44, 0.93], [d + 0.61, d + 0.66, 0.44, 0.93], [d + 0.05, d + 0.61, 0.44, 0.49], [d + 0.05, d + 0.61, 0.88, 0.93]] as const) crate("r160Crate", q[0], q[1], q[2], q[3], 1.17, 1.235);
        for (let i = 1; i < 4; i++) field(m, "r160Crate", face(1.19), box(d + 0.05, d + 0.61, 0.49 + i * 0.0975 - 0.01, 0.49 + i * 0.0975 + 0.01), 0.008);
        for (let i = 1; i < 5; i++) field(m, "r160Crate", face(1.19), box(d + 0.05 + i * 0.112 - 0.009, d + 0.05 + i * 0.112 + 0.009, 0.49, 0.88), 0.012);
      }
    });
    m.scope("air reservoir", () => {
      const x = at(13.18), y = 0.68, r = 0.2;
      m.sweep("r160Box", "z", ngon(12, r, 0, x, y), s * 0.3, ngon(12, r, 0, x, y), s * 1.06);
      m.sweep("r160Box", "z", ngon(12, r, 0, x, y), s * 1.06, ngon(12, r * 0.55, 0, x, y), s * 1.14);
      crate("under", 13.1, 13.26, 0.86, 0.95, 0.4, 1.0);
    });
    m.scope("valves", () => {
      crate("r160Boxlid", 13.62, 13.9, 0.6, 0.945, 0.8, 1.16);
      crate("numberWhite", 13.71, 13.8, 0.7, 0.77, 1.1, 1.168);
      crate("r160Truck", 13.98, 14.2, 0.66, 0.945, 0.7, 1.05);
    });
    // the conduit along the sill
    m.scope("conduit", () => m.rod("r160Truck", [at(3.5), 0.88, s * 1.3], [at(14.2), 0.88, s * 1.3], 0.016, 5));
  }
  m.scope("centre sill", () => block(m, "under", R160_X(L - 3.4), R160_X(3.4), 0.62, 0.95, -0.24, 0.24));
  m.scope("truck anchors", () => { anchor(m, R160_TRUCK_D[0]!, 1); anchor(m, R160_TRUCK_D[1]!, -1); });
}
