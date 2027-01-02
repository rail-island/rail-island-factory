// The 5000-series below its floor (cta5000.ts; docs/models/us-transit.md), after car 5003 in the sun: trucks with
// their frames inside the wheels, so that the whole wheel shows, and between the two wheels of a side the red beam
// with the third-rail shoe; the equipment cases between the trucks (the right side off 5003 and the car over
// E Randolph St, the left side off 5636).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { box, field, plateOn, type Flat } from "./usF40phNose.ts";
import { CTA_BODY, ctaX } from "./cta5000Body.ts";

/** Truck centres 33 ft 8 in, the wheelbase 6 ft 6 in, 28 in wheels. */
const CENTRES = 10.262, AXLE = 0.9906, WHEEL = 0.3556;
export const CTA_TRUCK_D: readonly number[] = [(CTA_BODY - CENTRES) / 2, (CTA_BODY + CENTRES) / 2];

/** One truck about model x xc. */
export function ctaTruck(m: MeshBuilder, xc: number): void {
  const N = 24, ay = WHEEL * Math.cos(Math.PI / N);
  for (const k of [-1, 1])
    m.scope("wheelset", () => {
      const x = xc + k * AXLE, disc = (r: number, n: number) => ngon(n, r, 0, x, ay).map((q): Pt => [q[0], q[1]]);
      m.sweep("steel", "z", ngon(8, 0.07, 0, x, ay), -0.67, ngon(8, 0.07, 0, x, ay), 0.67);
      for (const s of [-1, 1]) {
        const face = (c: number): Flat => ({ o: [0, 0, s * c], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, s] });
        extrude(m, "steel", "z", ngon(N, WHEEL, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        // the rusty plate inside the bright tyre, the hub and its cap
        field(m, "wheelWeb", face(0.8), disc(WHEEL * 0.86, 20), 0.003);
        field(m, "boxDark", face(0.8), disc(WHEEL * 0.74, 16), 0.006);
        field(m, "wheelWeb", face(0.8), disc(WHEEL * 0.71, 16), 0.009);
        extrude(m, "wheelWeb", "z", ngon(10, 0.095, 0, x, ay), side(s, 0.8, 0.84));
        extrude(m, "ssShade", "z", ngon(8, 0.045, 0, x, ay), side(s, 0.84, 0.865));
        // the axle box of the inside frame
        extrude(m, "truck", "z", ngon(8, 0.16, 0, x, ay), side(s, 0.44, 0.6));
      }
      // the traction motor and its gear case, towards the truck's middle
      const inn = (a: number, b: number): [number, number] => (k < 0 ? [x + a, x + b] : [x - b, x - a]);
      block(m, "truck", ...inn(0.1, 0.62), 0.2, 0.6, -0.28, 0.24);
      block(m, "truckOrange", ...inn(-0.2, 0.3), 0.17, 0.56, -0.12, 0.06);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const part = (mat: string, q: readonly Pt[], z0: number, z1: number) => extrude(m, mat, "z", q.map((t): Pt => [xc + t[0], t[1]]), side(s, z0, z1));
      part("truck", [[-1.16, 0.46], [-0.82, 0.3], [0.82, 0.3], [1.16, 0.46], [1.16, 0.56], [-1.16, 0.56]], 0.46, 0.58);
      m.rod("gasket", [xc, 0.54, s * 0.56], [xc, 0.82, s * 0.56], 0.2, 12);
      // the arms that carry the beam between the wheels
      for (const u of [-0.42, 0.42]) block(m, "truck", xc + u - 0.06, xc + u + 0.06, 0.34, 0.5, ...side(s, 0.56, 0.98));
    }
    for (const u of [-0.24, 0.24]) block(m, "truck", xc + u - 0.1, xc + u + 0.1, 0.34, 0.56, -0.6, 0.6);
    block(m, "truck", xc - 0.2, xc + 0.2, 0.6, 0.78, -0.42, 0.42);
  });
  m.scope("shoe beam", () => {
    for (const s of [-1, 1]) {
      const crate = (mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, xc + u0, xc + u1, y0, y1, ...side(s, z0, z1));
      const F = (c: number): Flat => ({ o: [xc, 0, s * c], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, s] });
      // the red plate from wheel to wheel, its boxes and the clamps at its ends
      crate("truckRed", -0.6, 0.6, 0.27, 0.74, 0.96, 1.0);
      crate("truck", -0.6, 0.6, 0.23, 0.27, 0.9, 1.0);
      for (const k of [-1, 1]) {
        const c = (a: number, b: number): [number, number] => (k > 0 ? [a, b] : [-b, -a]);
        crate("truckOrange", ...c(0.17, 0.43), 0.56, 0.73, 1.0, 1.07);
        crate("truckClamp", ...c(0.49, 0.6), 0.4, 0.62, 1.0, 1.12);
        field(m, "label", F(1.12), box(...c(0.505, 0.525), 0.44, 0.58), 0.003);
        // the insulated bar with its bolts
        crate("insulator", ...c(0.12, 0.52), 0.47, 0.57, 1.02, 1.1);
        for (const u of [0.24, 0.42]) field(m, "ssShade", F(1.1), box(k * u - 0.02, k * u + 0.02, 0.49, 0.53), 0.003);
        m.rod("ssShade", [xc + k * 0.635, 0.36, s * 0.97], [xc + k * 0.635, 0.84, s * 0.97], 0.022, 6);
        // the power cable looping over to the fuse
        const q: Pt[] = [[0.3, 0.74], [0.24, 0.8], [0.15, 0.77], [0.1, 0.66], [0.09, 0.56]];
        for (let i = 0; i + 1 < q.length; i++) m.rod("cable", [xc + k * q[i]![0], q[i]![1], s * 1.09], [xc + k * q[i + 1]![0], q[i + 1]![1], s * 1.09], 0.018, 4, i === 0);
      }
      // the white fuse box over its red foot in the middle, the shoe's arms and the shoe
      crate("insulator", -0.13, 0.12, 0.5, 0.64, 1.02, 1.16);
      crate("truckClamp", -0.13, 0.12, 0.45, 0.5, 1.02, 1.165);
      crate("truckRed", -0.07, 0.07, 0.64, 0.7, 1.0, 1.08);
      for (const u of [-0.12, 0.1]) { m.rod("truck", [xc + u, 0.45, s * 1.1], [xc + u * 1.2, 0.24, s * 1.15], 0.035, 6); m.rod("wheelWeb", [xc + u * 1.2, 0.3, s * 1.11], [xc + u * 1.2, 0.3, s * 1.19], 0.05, 6); }
      crate("truck", -0.15, 0.13, 0.19, 0.24, 1.08, 1.2);
      crate("steel", -0.17, 0.15, 0.165, 0.19, 1.1, 1.34);
      // the yellow tags on the body's brackets
      for (const k of [-1, 1]) crate("insulator", k * 0.5 - 0.03, k * 0.5 + 0.03, 0.72, 0.8, 0.98, 1.01);
    }
  });
}

/** The equipment between the trucks, each side as photographed. */
export function ctaUnderfloor(m: MeshBuilder): void {
  const L = CTA_BODY, T = 0.845;
  const draw = (s: number) => {
    const crate = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(ctaX(d0), ctaX(d1)), Math.max(ctaX(d0), ctaX(d1)), y0, y1, ...side(s, z0, z1));
    const face = (z: number): Flat => ({ o: [ctaX(0), 0, s * z], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, s] });
    // a case with its raised lid, the label and the latches
    const cased = (name: string, mat: string, d0: number, d1: number, y0: number, lid: string, label = true) => m.scope(name, () => {
      crate(mat, d0, d1, y0, T, 0.25, 1.17);
      plateOn(m, lid, face(1.17), box(d0 + 0.035, d1 - 0.035, y0 + 0.04, T - 0.05), -0.004, 0.02);
      if (label) field(m, "label", face(1.17), box((d0 + d1) / 2 - 0.06, (d0 + d1) / 2 + 0.06, y0 + 0.14, y0 + 0.25), 0.024);
      for (const d of [d0 + 0.12, d1 - 0.12]) for (const y of [y0 + 0.035, T - 0.055]) field(m, "ssShade", face(1.17), box(d - 0.025, d + 0.025, y - 0.012, y + 0.02), 0.024);
    });
    // the open box of a step, beige, bent out at the top
    const step = (d0: number, d1: number) => m.scope("step", () => {
      for (const d of [d0, d1 - 0.045]) { crate("stepBeige", d, d + 0.045, 0.34, 0.7, 1.09, 1.24); m.slab("stepBeige", [[ctaX(d), 0.7, s * 1.24], [ctaX(d + 0.045), 0.7, s * 1.24], [ctaX(d + 0.045), 0.84, s * 1.14], [ctaX(d), 0.84, s * 1.14]], [0, 0, -s * 0.1]); }
      crate("stepBeige", d0 + 0.045, d1 - 0.045, 0.34, 0.375, 1.09, 1.24);
      crate("stepBeige", d0 + 0.045, d1 - 0.045, 0.66, 0.69, 1.11, 1.24);
      crate("boxDark", d0 + 0.045, d1 - 0.045, 0.375, 0.84, 1.0, 1.09);
    });
    // the steel case by the front truck with the square holes of its grille
    m.scope("resistor case", () => {
      const d0 = 3.36, d1 = 4.24;
      crate("boxSteel", d0, d1, 0.27, 0.8, 0.3, 1.2);
      field(m, "boxDark", face(1.2), box(d0 + 0.14, d1 - 0.2, 0.33, 0.75), 0.004);
      for (let i = 1; i < 7; i++) field(m, "boxSteel", face(1.2), box(d0 + 0.14 + i * 0.0771 - 0.01, d0 + 0.14 + i * 0.0771 + 0.01, 0.33, 0.75), 0.008);
      for (let i = 1; i < 7; i++) field(m, "boxSteel", face(1.2), box(d0 + 0.14, d1 - 0.2, 0.33 + i * 0.06 - 0.008, 0.33 + i * 0.06 + 0.008), 0.011);
      plateOn(m, "ssShade", face(1.2), box(d1 - 0.13, d1 - 0.06, 0.6, 0.72), 0, 0.012);
      for (const d of [d0 + 0.1, d1 - 0.1]) crate("ssShade", d - 0.03, d + 0.03, 0.8, T, 0.6, 1.1);
    });
    step(4.4, 4.69);
    const ribbed = (mat: string, d0: number, d1: number, y0: number) => { for (let y = y0 + 0.05; y < T - 0.06; y += 0.05) plateOn(m, mat, face(1.15), box(d0 + 0.03, d1 - 0.03, y, y + 0.022), 0, 0.016); };
    if (s > 0) {
      cased("inverter", "boxBlue", 5.05, 5.7, 0.36, "boxBlue");
      m.scope("valves", () => {
        crate("boxDark", 5.72, 5.78, 0.36, T, 0.6, 1.12);
        for (const [d, y, r] of [[6.0, 0.66, 0.09], [6.25, 0.72, 0.07], [6.5, 0.62, 0.1], [6.7, 0.74, 0.06]] as const) { const q = ngon(8, r, 0, ctaX(d), y); extrude(m, "ssShade", "z", q, side(s, 0.7, 1.06)); }
        crate("truck", 5.85, 6.85, 0.78, T, 0.5, 1.1);
        crate("boxSteel", 5.9, 6.15, 0.4, 0.56, 0.7, 1.1);
        m.rod("cable", [ctaX(5.82), 0.58, s * 1.08], [ctaX(6.8), 0.53, s * 1.08], 0.018, 6);
      });
      m.scope("air case", () => { crate("boxSteel", 6.9, 7.5, 0.4, T, 0.35, 1.16); field(m, "ctaSeam", face(1.16), box(6.92, 7.48, 0.66, 0.67), 0.003); for (const d of [6.96, 7.44]) for (const y of [0.45, 0.61, 0.79]) field(m, "ssShade", face(1.16), box(d - 0.012, d + 0.012, y - 0.012, y + 0.012), 0.003); });
      m.scope("condenser", () => { crate("boxGreen", 7.52, 9.3, 0.37, T, 0.3, 1.15); ribbed("boxGreen", 7.9, 9.28, 0.37); field(m, "ctaAmber", face(1.15), [[7.68, 0.6], [7.76, 0.6], [7.72, 0.67]], 0.004); });
      step(9.37, 9.68);
      cased("auxiliary inverter", "boxBlue", 9.86, 10.75, 0.38, "boxBlue");
    } else {
      cased("auxiliary inverter", "boxBlue", 5.05, 6.44, 0.36, "boxBlue");
      m.scope("battery case", () => { crate("boxSteel", 6.47, 7.5, 0.38, T, 0.35, 1.16); plateOn(m, "boxSteel", face(1.16), box(6.52, 7.45, 0.43, 0.8), 0, 0.016); m.rod("ssShade", [ctaX(6.66), 0.5, s * 1.2], [ctaX(6.66), 0.74, s * 1.2], 0.012, 5); });
      m.scope("compressor", () => { crate("boxGreen", 7.56, 9.35, 0.37, T, 0.3, 1.15); ribbed("boxGreen", 7.6, 8.9, 0.37); });
      cased("converter", "boxSteel", 9.52, 10.62, 0.36, "boxSteel");
    }
    m.scope("conduit", () => m.rod("cable", [ctaX(3.1), 0.815, s * 1.26], [ctaX(L - 3.1), 0.815, s * 1.26], 0.018, 5));
  };
  m.scope("right", () => draw(1));
  m.scope("left", () => draw(-1));
  m.scope("centre sill", () => block(m, "under", ctaX(L - 1.2), ctaX(1.2), 0.79, 0.84, -1.0, 1.0));
}
