// The DF8B's (cnDf8b.ts) lower half: under each cab the grey apron with the red plough and the
// automatic coupler; between them the DF8 family's three-axle bogies with their brackets, the
// boxes and air cylinders beside them and the battery and fuel tank.
//
// Read through the cameras fitted in cnDf8bCab.ts (5034 and 5458 agree within 10 cm): brackets under
// the side sill 5.45 - 6.6 m from the middle, the eye at 5.87; the tall box ahead of the outer axle
// 8.35 - 8.95 m, the low one behind the inner axle 3.0 - 3.5 m; the cylinders' domed ends at 2.7 m,
// 0.52 m across; the tank -2.38 .. 2.05 m. A wheel's outer and inner spring stand at different heights.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { c, rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { DF8B_FOOT, DF8B_W, DF8B_Y0, atX, df8bSkirt, onCab, paintCab } from "./cnDf8bCab.ts";

/** Half the length over the coupler faces (22.0 m). */
export const DF8B_HALF = 11.0;
export const DF8B_PIVOT = 6.0;
export const DF8B_COUPLER_Y = 0.88;
const WHEEL_R = 0.525, AXLES: readonly number[] = [-1.8, 0, 1.8];

export const DF8B_GEAR_PALETTE: Record<string, MaterialSpec> = {
  gear: c("#64625a", 0.8),
  gearLight: c("#969489", 0.7),
  gearDark: c("#34332f", 0.85),
  tank: c("#8c9088", 0.65),
  apron: c("#92918b", 0.6),
  pilot: c("#c8232c", 0.55),
  knuckle: c("#54483e", 0.75),
  hose: c("#2f2d2a", 0.85),
  cock: c("#d9c3a0", 0.6),
  tyre: c("#5f5145", 0.6),
  wheelDisc: c("#3b332c", 0.8),
};

// --- under the cab ----------------------------------------------------------------------------------------

/** The apron's skin: 5 cm behind the body's foot, upright. */
const onApron: Place = (s, y, d) => { const p = onCab(s, DF8B_FOOT, d - 0.05); return [p[0] + (DF8B_FOOT - y) * 0.06, y, p[2]]; };

/** Everything under the face of the +x cab. */
export function df8bFront(m: MeshBuilder): void {
  m.scope("apron", () => {
    df8bSkirt(m, "apron", onApron, 0.19, DF8B_FOOT + 0.002, atX(9.96, DF8B_FOOT), atX(9.47, DF8B_FOOT));
    // three slots a side, longer toward the corners
    const slots: Ring[] = [];
    for (const g of [-1, 1])
      for (const [z, y0, y1] of [[0.76, 0.425, 0.575], [1.0, 0.345, 0.58], [1.24, 0.26, 0.575]] as const) slots.push(roundRect(g * z - 0.042, g * z + 0.042, y0, y1, 0.042, 2));
    paintCab(m, "black", slots, 0.006, onApron);
    // the pocket's plate over the coupler, the draft gear behind
    block(m, "apron", 10.05, 10.2, 0.99, 1.045, -0.36, 0.3);
    block(m, "gearDark", 9.3, 10.02, 0.72, 1.12, -0.95, 0.95);
  });
  m.scope("plough", () => plough(m));
  m.scope("coupler", () => coupler(m));
  m.scope("brake cocks", () => {
    for (const z of [-0.9, -0.55, 0.55, 0.9]) {
      m.rod("cock", [10.05, 0.95, z], [10.17, 0.945, z], 0.05, 5);
      m.rod("cock", [10.15, 0.95, z], [10.245, 0.892, z], 0.036, 5);
      m.rod("pilot", [10.24, 0.895, z], [10.256, 0.885, z], 0.028, 4);
    }
  });
  m.scope("brake hose", () => {
    m.rod("pilot", [10.08, 0.8, 0.4], [10.2, 0.78, 0.36], 0.04, 5);
    const pts: Vec3[] = [[10.18, 0.785, 0.37], [10.36, 0.68, 0.26], [10.44, 0.5, 0.12], [10.42, 0.36, -0.06], [10.3, 0.32, -0.22]];
    for (let i = 1; i < pts.length; i++) m.rod("hose", pts[i - 1]!, pts[i]!, 0.034, 5);
  });
  m.scope("uncoupling rod", () => {
    m.rod("gearLight", [10.17, 0.73, -0.3], [10.17, 0.74, -1.12], 0.014, 4);
    m.rod("pilot", [10.17, 0.74, -1.12], [10.18, 0.52, -1.15], 0.016, 4);
  });
}

/** The red plough: a triangle over the apron's foot, eight upright slots, a ledge standing out under it. */
function plough(m: MeshBuilder): void {
  const Y0 = 0.17, top = 0.655, w = 1.36;
  const x = (y: number): number => 10.13 + ((top - y) / (top - Y0)) * 0.05;
  const pt = (z: number, y: number, d: number): Vec3 => [x(y) + d, y, z];
  m.slab("pilot", [pt(-w, Y0, 0), pt(w, Y0, 0), pt(w, 0.2, 0), pt(0.07, top, 0), pt(-0.07, top, 0), pt(-w, 0.2, 0)], [-0.06, 0, 0]);
  const slots: Ring[] = [];
  for (const [z, h] of [[0.09, 0.31], [0.28, 0.27], [0.47, 0.19], [0.66, 0.11]] as const)
    for (const g of [-1, 1]) slots.push(roundRect(g * z - 0.042, g * z + 0.042, 0.23, 0.23 + h, 0.042, 2));
  surfaceDecal(m, "black", pt, [1, 0, 0], slots, 0.005);
  m.slab("pilot", [[10.1, 0.175, -1.4], [10.36, 0.175, -1.42], [10.36, 0.175, 1.42], [10.1, 0.175, 1.4]], [0, -0.045, 0]);
}

function coupler(m: MeshBuilder): void {
  const y = DF8B_COUPLER_Y, X = DF8B_HALF;
  block(m, "knuckle", 10.0, X - 0.3, y - 0.1, y + 0.1, -0.13, 0.13);
  // a chamfered casting with the jaw open to one side and the knuckle in it
  const head: ReadonlyArray<readonly [number, number]> = [[0.44, -0.15], [0.34, -0.23], [0.1, -0.23], [0, -0.15], [0, -0.03], [0.12, 0.01], [0.12, 0.13], [0.34, 0.23], [0.44, 0.15]];
  const ring = head.map(([d, z]): [number, number] => [X - d, -z]);
  m.scope("head", () => {
    m.prism("knuckle", ring, y - 0.2, y + 0.16);
    m.cap("knuckle", ring, y - 0.2, false);
    const k = ngon(6, 0.085, 0, X - 0.1, -0.14);
    m.prism("knuckle", k, y - 0.24, y + 0.2);
    m.cap("knuckle", k, y - 0.24, false);
    block(m, "knuckle", X - 0.42, X - 0.3, y + 0.15, y + 0.24, -0.05, 0.05);
  });
  // the carrier round the shank
  for (const s of [-1, 1]) block(m, "gear", 10.1, 10.3, y - 0.25, y + 0.115, ...side(s, 0.2, 0.25));
  block(m, "gear", 10.1, 10.3, y - 0.25, y - 0.15, -0.25, 0.25);
}

// --- the bogies ---------------------------------------------------------------------------------------------

/** One wheelset with its boxes: the casting under each box carries a spring low on its outer side and one high on the inner. */
function wheelset(m: MeshBuilder, x: number, o: number): void {
  const N = 16, ay = WHEEL_R * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    m.sweep("gearDark", "z", ngon(6, 0.09, 0, x, ay), -0.7, ngon(6, 0.09, 0, x, ay), 0.7, false);
    for (const s of [-1, 1]) {
      sweepZ(m, "tyre", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      surfaceDecal(m, "wheelDisc", (u, y, d) => [u, y, s * (0.8 + d)], [0, 0, s], [ngon(12, WHEEL_R * 0.87, 0, x, ay) as Ring], 0.005);
      m.scope("axle box", () => {
        sweepZ(m, "gearLight", ngon(8, 0.19, Math.PI / 8, x, ay), side(s, 0.82, 1.2));
        sweepZ(m, "gear", ngon(6, 0.12, 0, x, ay), side(s, 1.19, 1.27));
        // the belly hanging under the box from the low seat to the high one
        const belly: Ring = [[0.52, 0.28], [0.52, 0.34], [-0.5, 0.52], [-0.5, 0.44], [-0.12, 0.22], [0.2, 0.2]];
        sweepZ(m, "gear", belly.map(([a, y]): [number, number] => [x + o * a, y]), side(s, 0.94, 1.14));
      });
    }
  });
}

function springs(m: MeshBuilder, x: number, o: number, s: number): void {
  const z = s * 1.12;
  coil(m, "gearLight", x + o * 0.36, z, 0.335, 0.7, 0.13, 3, 6);
  coil(m, "gearLight", x - o * 0.33, z, 0.505, 0.83, 0.12, 2, 6);
  // the caps the springs push up against
  block(m, "gear", x + o * 0.36 - 0.15, x + o * 0.36 + 0.15, 0.69, 0.84, ...side(s, 0.98, 1.26));
}

function bogie(m: MeshBuilder, e: number): void {
  const xc = e * DF8B_PIVOT;
  m.bogie(() => {
    for (const a of AXLES) wheelset(m, xc + a, a === 0 ? e : Math.sign(a));
    for (const s of [-1, 1]) {
      m.scope("frame", () => {
        sweepZ(m, "gear", [[xc - 2.55, 0.86], [xc - 2.4, 0.8], [xc + 2.4, 0.8], [xc + 2.55, 0.86], [xc + 2.55, 1.04], [xc - 2.55, 1.04]], side(s, 0.9, 1.19));
        // the pedestals and brake gear between the wheels
        for (const dx of [-0.9, 0.9]) {
          sweepZ(m, "gear", [[xc + dx - 0.13, 0.36], [xc + dx + 0.13, 0.36], [xc + dx + 0.27, 0.81], [xc + dx - 0.27, 0.81]], side(s, 0.86, 1.06));
          sweepZ(m, "gearDark", [[xc + dx - 0.3, 0.3], [xc + dx + 0.3, 0.3], [xc + dx + 0.24, 0.62], [xc + dx - 0.24, 0.62]], side(s, 0.68, 0.87));
        }
      });
      m.scope("springs", () => { for (const a of AXLES) springs(m, xc + a, a === 0 ? e : Math.sign(a), s); });
      m.scope("dampers", () => {
        for (const a of [-1.8, 1.8]) {
          m.prism("gearLight", ngon(6, 0.055, 0, xc + a, s * 1.3), 0.6, 1.0);
          m.cap("gearLight", ngon(6, 0.055, 0, xc + a, s * 1.3), 0.6, false);
          m.rod("gear", [xc + a, 0.98, s * 1.1], [xc + a, 0.98, s * 1.32], 0.04, 5);
        }
      });
    }
    m.scope("traction motors", () => {
      for (const dx of [-0.9, 0.9]) block(m, "gearDark", xc + dx - 0.12, xc + dx + 0.12, 0.6, 1.02, -0.9, 0.9);
      for (const a of AXLES) { const q = ngon(6, 0.32, 0, xc + a + (a > 0.1 ? -0.55 : 0.55), 0.6); m.sweep("gearDark", "z", q, -0.6, q, 0.6); }
      for (const g of [-1, 1]) block(m, "gearDark", xc + g * 2.46 - 0.08, xc + g * 2.46 + 0.08, 0.8, 1.03, -0.9, 0.9);
    });
  });
}

// --- beside and between them --------------------------------------------------------------------------------

/** The bogies and what hangs between and beside them. */
export function df8bUnderframe(m: MeshBuilder): void {
  const top = DF8B_Y0 + 0.03; // the hangers end inside the body
  m.scope("frame", () => {
    for (const s of [-1, 1]) block(m, "gearDark", -9.4, 9.4, 1.04, top - 0.01, ...side(s, 0.7, 1.23));
    for (const x of [-9.0, -3.1, 3.1, 9.0]) block(m, "gearDark", x - 0.22, x + 0.22, 0.9, top - 0.015, -0.93, 0.93);
  });
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e)); });
  m.scope("bogie brackets", () => {
    // a plate under each side sill with a red-rimmed eye, its flange running on outward, and the
    // link from its foot to the middle axle's outer side
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const q = (pts: Ring): Ring => pts.map(([x, y]) => [e * x, y]);
        const z = side(s, 1.24, 1.44);
        sweepZ(m, "gearLight", q([[5.45, top], [5.45, 1.08], [5.66, 0.86], [5.78, 0.6], [5.96, 0.6], [6.12, 0.9], [6.14, top]]), z);
        sweepZ(m, "gearLight", q([[6.13, 0.98], [6.26, 1.04], [6.6, 1.07], [6.6, top], [6.13, top]]), z);
        const pl: Place = (x, y, d) => [x, y, s * (1.44 + d)];
        surfaceDecal(m, "pilot", pl, [0, 0, s], [ngon(10, 0.08, 0, e * 5.87, 1.03) as Ring], 0.005);
        surfaceDecal(m, "gearDark", pl, [0, 0, s], [ngon(8, 0.055, 0, e * 5.87, 1.03) as Ring], 0.01);
        m.rod("gearLight", [e * 5.9, 0.73, s * 1.4], [e * 6.85, 0.735, s * 1.4], 0.045, 6);
        block(m, "gear", ...side(e, 6.8, 7.06), 0.65, 0.82, ...side(s, 1.16, 1.46));
        // the sand pipes' drums over the outer and the inner axle
        for (const x of [4.86, 7.15]) {
          m.prism("gearLight", ngon(7, 0.12, 0, e * x, s * 1.32), 0.86, top);
          m.cap("gearLight", ngon(7, 0.12, 0, e * x, s * 1.32), 0.86, false);
        }
      }
  });
  m.scope("bogie boxes", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        // ahead of the outer axle: a tall open-framed box standing before a closed one
        const [x0, x1] = side(e, 8.4, 8.95);
        block(m, "gearLight", x0, x1, 0.38, 0.88, ...side(s, 0.96, 1.4));
        const pl: Place = (x, y, d) => [x, y, s * (1.4 + d)];
        surfaceDecal(m, "gearDark", pl, [0, 0, s], [rect(x0 + 0.05, 0.46, x1 - 0.05, 0.81)], 0.004);
        surfaceDecal(m, "gear", pl, [0, 0, s], [rect(x0 + 0.11, 0.48, x1 - 0.11, 0.79)], 0.009);
        for (const y of [0.36, 0.88]) block(m, "gearLight", x0 - 0.03, x1 + 0.03, y, y + 0.035, ...side(s, 0.95, 1.45));
        block(m, "gear", ...side(e, 8.95, 9.2), 0.5, 1.05, ...side(s, 0.8, 1.2));
        block(m, "gearDark", ...side(e, 8.46, 8.9), 0.9, 1.06, ...side(s, 0.97, 1.23));
        // behind the inner axle: the low square one
        block(m, "gearLight", ...side(e, 3.04, 3.5), 0.47, 0.78, ...side(s, 0.85, 1.4));
        block(m, "gear", ...side(e, 3.12, 3.42), 0.77, top, ...side(s, 0.9, 1.2));
      }
  });
  m.scope("air cylinders", () => {
    // lying across, their domed ends outward
    for (const x of [-2.68, 2.72])
      for (const s of [-1, 1]) {
        const r = (k: number): Ring => ngon(12, 0.265 * k, Math.PI / 12, x, 0.75);
        sweepZ(m, "tank", r(1), side(s, 0.2, 1.24));
        m.sweep("tank", "z", r(1), s * 1.24, r(0.8), s * 1.33);
        m.sweep("tank", "z", r(0.8), s * 1.33, r(0.35), s * 1.38);
        block(m, "gearDark", x - 0.06, x + 0.06, 0.95, top, ...side(s, 0.5, 1.1));
      }
  });
  m.scope("battery and fuel box", () => tank(m, top));
}

function tank(m: MeshBuilder, top: number): void {
  const [x0, x1] = [-2.38, 2.05], w = 1.39;
  const sec: Ring = [[-1.0, 0.21], [1.0, 0.21], [w, 0.4], [w, 1.0], [-w, 1.0], [-w, 0.4]];
  m.sweep("tank", "x", sec, x0, sec, x1);
  for (const s of [-1, 1]) {
    const pl: Place = (x, y, d) => [x, y, s * (w + d)];
    const n: Vec3 = [0, 0, s];
    // two rows of three battery doors either side of the filler, each with its latch and three vents
    surfaceDecal(m, "gearDark", pl, n, [...[-2.2, -1.64, -1.1, -0.54, 0.16, 0.72, 1.28, 1.84].map((x) => rect(x - 0.007, 0.44, x + 0.007, 0.96)), rect(-2.2, 0.435, -0.54, 0.45), rect(0.16, 0.435, 1.84, 0.45)], 0.004);
    for (const x of [-1.92, -1.37, -0.82, 0.44, 1.0, 1.56]) {
      block(m, "latch", x - 0.022, x + 0.022, 0.83, 0.98, ...side(s, w - 0.01, w + 0.035));
      surfaceDecal(m, "white", pl, n, [0.67, 0.72, 0.77].map((y) => rect(x - 0.045, y, x + 0.045, y + 0.018)), 0.005);
    }
    for (const [a, b] of [[-2.2, -0.54], [0.16, 1.84]] as const) block(m, "gearLight", a, b, 0.985, 1.02, ...side(s, w - 0.02, w + 0.04));
    surfaceDecal(m, "gear", pl, n, [ngon(10, 0.1, 0, -0.19, 0.68) as Ring], 0.004);
    // the hangers up to the side sill
    for (const x of [x0 + 0.1, -0.19, x1 - 0.1]) block(m, "gearDark", x - 0.07, x + 0.07, 0.99, top, ...side(s, 0.9, Math.min(1.3, DF8B_W)));
  }
}
