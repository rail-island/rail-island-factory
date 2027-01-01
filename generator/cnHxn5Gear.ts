// The HXN5's (cnHxn5.ts) lower half: the pilot with the ribbed anticlimber under the cab and the deep
// plate under the rear platform, two three-axle GE bogies, the cabinet with four louvred doors and the two
// bright air tanks between them.
//
// Read through the cameras fitted for cnHxn5.ts (0272 and 0096 for the left side, 0408 for the right):
// springs 1.84 m apart on the rear bogie, 0.3 m across, from 0.30 to 0.71 m; the frame's top at 0.96 m, its
// ends 2.8 m from the pivot; the cabinet -1.3 .. 2.68 m, 0.58 - 1.26 m; the tanks -1.42 .. 2.54 m.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { coil } from "./cd163.ts";
import { rect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { block, extrude, paint, side } from "./dieselParts.ts";

/** Half the length over the coupler faces (22.295 m). */
export const HXN5_HALF = 22.295 / 2;
export const HXN5_PIVOT = 6.56;
const AXLES: readonly number[] = [-1.8, 0, 1.8];
/** 1,050 mm wheels (the maker's figure). */
const WHEEL_R = 0.525, N = 16, AY = WHEEL_R * Math.cos(Math.PI / N);
const COUPLER_Y = 0.88;
const SILL = 1.395;

export const HXN5_GEAR_PALETTE: Record<string, MaterialSpec> = {
  cnYellow: paint("#dba51f", 0.5),
  cnRed: paint("#cf2430", 0.5),
  pilot: paint("#4c5052", 0.8),
  pilotRib: paint("#5f6464", 0.75),
  gear: paint("#57503f", 0.85),
  gearLight: paint("#857d68", 0.8),
  gearDark: paint("#322f29", 0.9),
  coilSteel: paint("#4a4337", 0.7),
  tyre: paint("#6b5c4c", 0.6),
  wheelDisc: paint("#3b342c", 0.85),
  cabinet: paint("#8d8871", 0.7),
  airTank: paint("#a9adae", 0.35),
  knuckle: paint("#4a3f36", 0.8),
  chrome: paint("#c9cdcc", 0.35),
  hose: paint("#26241f", 0.9),
};

// --- the ends -------------------------------------------------------------------------------------------

function coupler(m: MeshBuilder, e: number, face: number): void {
  const y = COUPLER_Y, X = HXN5_HALF;
  const along = (a: number, b: number): [number, number] => side(e, a, b);
  // the pocket, its frame, the shank
  const pl: Place = (z, yy, d) => [e * (face + d), yy, z];
  surfaceDecal(m, "black", pl, [e, 0, 0], [rect(-0.32, 0.56, 0.32, 1.1)], 0.004);
  for (const s of [-1, 1]) block(m, "pilotRib", ...along(face, face + 0.05), 0.54, 1.12, ...side(s, 0.31, 0.35));
  block(m, "knuckle", ...along(face - 0.2, X - 0.3), y - 0.1, y + 0.1, -0.13, 0.13);
  block(m, "knuckle", ...along(face, face + 0.16), y - 0.24, y - 0.12, -0.26, 0.26);
  const head: ReadonlyArray<readonly [number, number]> = [[0.44, -0.15], [0.34, -0.23], [0.1, -0.23], [0, -0.15], [0, -0.03], [0.12, 0.01], [0.12, 0.13], [0.34, 0.23], [0.44, 0.15]];
  const ring = head.map(([d, z]): [number, number] => [e * (X - d), -e * z]);
  m.scope("head", () => {
    m.prism("knuckle", ring, y - 0.2, y + 0.16);
    m.cap("knuckle", ring, y - 0.2, false);
    const k = ngon(6, 0.085, 0, e * (X - 0.1), -e * 0.14);
    m.prism("knuckle", k, y - 0.24, y + 0.2);
    m.cap("knuckle", k, y - 0.24, false);
  });
}

/** One deep plate: full width to the knee, then in to the foot; the cheeks run back behind it. */
function pilotPlate(m: MeshBuilder, e: number, face: number, half: number, top: number, foot: number): void {
  const q: Ring = [[-foot, 0.14], [foot, 0.14], [half, 0.5], [half, top], [-half, top], [-half, 0.5]];
  m.slab("pilot", q.map(([z, y]): Vec3 => [e * face, y, z]), [-e * 0.08, 0, 0]);
  for (const s of [-1, 1]) {
    // the cheek: a plate along the side, cut away at its rear foot
    m.slab("pilot", ([[0.08, 0.52], [0.34, 0.66], [0.62, 1.05], [0.62, SILL - 0.01], [0.08, SILL - 0.01]] as Ring).map(([d, y]): Vec3 => [e * (face - d), y, s * half]), [0, 0, -s * 0.05]);
    // the bent grab handle at the corner
    m.rod("gearDark", [e * face, 0.98, s * (half - 0.24)], [e * (face + 0.07), 0.98, s * (half - 0.14)], 0.014, 4);
    m.rod("cnYellow", [e * (face + 0.07), 0.98, s * (half - 0.14)], [e * (face + 0.07), 0.7, s * (half - 0.14)], 0.018, 5);
  }
}

/** Hoses, cocks with their labels, the uncoupling lever, the red marker disc. */
function pipework(m: MeshBuilder, e: number, face: number): void {
  const x = (d: number): number => e * (face + d);
  const hose = (pts: readonly Vec3[], r = 0.026): void => { for (let i = 1; i < pts.length; i++) m.rod("hose", pts[i - 1]!, pts[i]!, r, 5); };
  m.scope("hoses", () => {
    for (const u of [-0.98, -0.66, 0.66]) {
      const z = -e * u;
      m.rod("gearLight", [x(0), 1.04, z], [x(0.1), 1.02, z], 0.04, 5);
      const pl: Place = (zz, y, d) => [x(d), y, zz];
      surfaceDecal(m, "chrome", pl, [e, 0, 0], [rect(z - 0.07, 1.1, z + 0.07, 1.19)], 0.004);
    }
    const a = -e * 0.42, b = e * 0.08;
    m.rod("cnRed", [x(0), 1.06, a], [x(0.14), 1.0, a], 0.04, 5);
    hose([[x(0.13), 1.0, a], [x(0.2), 0.82, a], [x(0.18), 0.6, (a * 2 + b) / 3], [x(0.1), 0.44, (a + b * 2) / 3], [x(0.05), 0.4, b]]);
  });
  m.scope("uncoupling lever", () => {
    for (const s of [-1, 1]) m.rod("gearLight", [x(0.06), 0.97, s * 1.2], [x(0.1), 0.72, s * 0.3], 0.016, 4);
  });
  // the disc on the train's left corner at either end
  extrude(m, "lampRed", "x", ngon(12, 0.085, 0, -e * 1.06, 1.02), side(e, face, face + 0.05));
}

export function hxn5Ends(m: MeshBuilder): void {
  m.scope("front", () => {
    const F = 10.53;
    pilotPlate(m, 1, F, 1.48, 1.3, 1.24);
    m.scope("anticlimber", () => {
      // three broad ribs across the whole face
      block(m, "pilot", F - 0.3, 10.585, 1.26, 1.6, -1.49, 1.49);
      for (const y of [1.28, 1.385, 1.49]) block(m, "pilotRib", 10.585, 10.63, y, y + 0.085, -1.47, 1.47);
      block(m, "pilotRib", 10.585, 10.625, 1.58, 1.64, -0.56, -0.38);
      block(m, "pilotRib", 10.585, 10.625, 1.58, 1.64, 0.38, 0.56);
      const pl: Place = (z, y, d) => [10.63 + d, y, z];
      surfaceDecal(m, "chrome", pl, [1, 0, 0], [rect(-0.11, 1.395, 0.11, 1.465), rect(-0.11, 1.5, 0.11, 1.57)], 0.004);
    });
    for (const s of [-1, 1]) block(m, "pilotRib", F, F + 0.16, 0.3, 0.35, ...side(s, 0.7, 1.24));
    coupler(m, 1, F);
    pipework(m, 1, F);
  });
  m.scope("rear", () => {
    const F = 10.55;
    pilotPlate(m, -1, F, 1.545, 1.6, 1.27);
    block(m, "pilotRib", -F - 0.03, -F + 0.02, 1.6, 1.655, -1.55, 1.55);
    for (const z of [-1.0, -0.45, 0.45, 1.0]) m.slab("pilot", [[-F, 1.59, z], [-F - 0.03, 1.59, z], [-F, 1.33, z]], [0, 0, 0.02]);
    coupler(m, -1, F);
    pipework(m, -1, F);
  });
}

// --- the bogies -------------------------------------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    m.sweep("gearDark", "z", ngon(6, 0.09, 0, x, AY), -0.7, ngon(6, 0.09, 0, x, AY), 0.7, false);
    for (const s of [-1, 1]) {
      sweepZ(m, "tyre", ngon(N, WHEEL_R, Math.PI / N, x, AY), side(s, 0.665, 0.8));
      surfaceDecal(m, "wheelDisc", (u, y, d) => [u, y, s * (0.8 + d)], [0, 0, s], [ngon(12, WHEEL_R * 0.87, 0, x, AY) as Ring], 0.005);
      m.scope("axle box", () => {
        // the box between its pedestal legs, its round cover; the yoke under it carries a spring on either side
        sweepZ(m, "gearLight", rect(x - 0.17, 0.36, x + 0.17, 0.72), side(s, 0.83, 1.14));
        sweepZ(m, "gear", ngon(10, 0.14, 0, x, AY), side(s, 1.14, 1.2));
        sweepZ(m, "gearLight", ngon(8, 0.08, 0, x, AY), side(s, 1.2, 1.235));
        const yoke: Ring = [[x - 0.58, 0.31], [x - 0.58, 0.25], [x - 0.2, 0.19], [x + 0.2, 0.19], [x + 0.58, 0.25], [x + 0.58, 0.31], [x + 0.2, 0.38], [x - 0.2, 0.38]];
        sweepZ(m, "gear", yoke, side(s, 0.92, 1.18));
      });
    }
  });
}

/** One bogie; `e` is its end of the locomotive. */
function bogie(m: MeshBuilder, e: number): void {
  const xc = e * HXN5_PIVOT;
  for (const a of AXLES) wheelset(m, xc + a);
  for (const s of [-1, 1]) {
    m.scope("frame", () => {
      // the deep box beam, stepped up over the middle, with its flanges
      const beam: Ring = [[-2.8, 0.82], [-2.62, 0.72], [2.62, 0.72], [2.8, 0.82], [2.8, 0.97], [-2.8, 0.97]];
      sweepZ(m, "gear", beam.map(([a, y]): [number, number] => [xc + a, y]), side(s, 0.88, 1.2));
      block(m, "gearLight", xc - 2.8, xc + 2.8, 0.97, 1.0, ...side(s, 0.87, 1.23));
      block(m, "gear", xc - 2.55, xc + 2.55, 0.715, 0.745, ...side(s, 0.87, 1.235));
      block(m, "gear", xc - 1.25, xc + 1.25, 1.0, 1.07, ...side(s, 0.9, 1.18));
      // pedestal legs either side of every box, tied at the foot
      for (const a of AXLES)
        for (const d of [-1, 1]) sweepZ(m, "gearLight", [[xc + a + d * 0.18, 0.3], [xc + a + d * 0.27, 0.3], [xc + a + d * 0.3, 0.72], [xc + a + d * 0.18, 0.72]], side(s, 0.86, 1.17));
      // between the axles: the web with the brake block hangers in front of the wheels
      for (const a of [-0.9, 0.9]) {
        sweepZ(m, "gearDark", [[xc + a - 0.34, 0.34], [xc + a + 0.34, 0.34], [xc + a + 0.34, 0.74], [xc + a - 0.34, 0.74]], side(s, 0.84, 0.93));
      }
    });
    m.scope("springs", () => {
      for (const a of AXLES)
        for (const d of [-0.435, 0.435]) {
          coil(m, "coilSteel", xc + a + d, s * 1.05, 0.31, 0.715, 0.145, 3, 6);
        }
    });
    m.scope("dampers", () => {
      // the upright dampers beside the outer axles' boxes
      for (const a of [-1.8, 1.8]) {
        const x = xc + a + Math.sign(a) * 0.02;
        m.prism("gearLight", ngon(7, 0.06, 0, x, s * 1.31), 0.62, 0.99);
        m.cap("gearLight", ngon(7, 0.06, 0, x, s * 1.31), 0.62, false);
        m.prism("gearDark", ngon(6, 0.032, 0, x, s * 1.31), 0.32, 0.62);
        m.cap("gearDark", ngon(6, 0.032, 0, x, s * 1.31), 0.32, false);
        for (const y of [0.34, 0.92]) block(m, "gear", x - 0.05, x + 0.05, y, y + 0.06, ...side(s, 1.16, 1.33));
      }
    });
    m.scope("brake gear", () => {
      for (const [a, d] of [[-0.9, -1], [0.9, 1]] as const) {
        // the cylinder lying on the beam, its bracket, the rod to the next hanger, the sand pipe
        sweepZ(m, "gearLight", ngon(9, 0.11, 0, xc + a, 0.86), side(s, 1.2, 1.36));
        sweepZ(m, "gear", ngon(7, 0.05, 0, xc + a, 0.86), side(s, 1.36, 1.4));
        m.rod("gear", [xc + a - d * 0.1, 0.84, s * 1.27], [xc + a - d * 0.62, 0.8, s * 1.27], 0.03, 5);
        m.rod("hose", [xc + a + d * 0.42, 1.05, s * 1.24], [xc + a + d * 0.42, 0.78, s * 1.26], 0.018, 4);
        m.rod("hose", [xc + a + d * 0.42, 0.78, s * 1.26], [xc + a + d * 0.3, 0.3, s * 1.2], 0.018, 4);
      }
      m.rod("gearDark", [xc - 2.5, 1.06, s * 1.1], [xc + 2.5, 1.06, s * 1.1], 0.022, 5);
      // the rubber stops the body rests on
      for (const a of [-0.62, 0.62]) m.prism("gearDark", ngon(8, 0.14, 0, xc + a, s * 1.04), 1.07, SILL);
    });
  }
  m.scope("cross members", () => {
    for (const a of [-2.72, -0.9, 0.9, 2.72]) block(m, "gearDark", xc + a - 0.07, xc + a + 0.07, 0.74, 0.95, -0.9, 0.9);
    for (const a of AXLES) { const q = ngon(8, 0.33, 0, xc + a + (a > 0.1 ? -0.56 : 0.56), 0.58); m.sweep("gearDark", "z", q, -0.6, q, 0.6); }
  });
}

export function hxn5Trucks(m: MeshBuilder): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e)));
}

// --- between the bogies -----------------------------------------------------------------------------------

export function hxn5Underframe(m: MeshBuilder): void {
  m.scope("bolsters", () => {
    for (const s of [-1, 1]) block(m, "gearDark", -10.1, 9.9, 1.2, SILL, ...side(s, 0.72, 1.27));
    for (const e of [-1, 1]) block(m, "gearDark", ...side(e, HXN5_PIVOT - 0.4, HXN5_PIVOT + 0.4), 0.98, SILL, -0.72, 0.72);
  });
  m.scope("fuel tank", () => {
    // its foot drawn in, its rear end sloping up
    const sec: Ring = [[-0.95, 0.4], [0.95, 0.4], [1.2, 0.56], [1.2, SILL - 0.02], [-1.2, SILL - 0.02], [-1.2, 0.56]];
    m.sweep("gear", "x", sec, -1.6, sec, 3.3);
    const end: Ring = [[-0.9, 0.5], [0.9, 0.5], [1.2, 0.95], [1.2, SILL - 0.02], [-1.2, SILL - 0.02], [-1.2, 0.95]];
    m.sweep("gear", "x", end, -2.78, sec, -1.6);
  });
  m.scope("equipment cabinet", () => {
    // the left side only: four tall doors, three slots at the head of each and one at its foot
    const z = -1.5, x0 = -1.3, x1 = 2.68, w = (x1 - x0) / 4;
    block(m, "cabinet", x0, x1, 0.57, 1.27, z, -1.19);
    block(m, "gear", x0 - 0.03, x1 + 0.03, 1.27, 1.3, z - 0.02, -1.19);
    block(m, "gear", x0 - 0.02, x1 + 0.02, 0.54, 0.57, z - 0.02, -1.19);
    for (const x of [x0 + 0.3, x1 - 0.3]) block(m, "gear", x - 0.06, x + 0.06, 1.3, SILL, -1.48, -1.3);
    for (let i = 0; i < 4; i++) {
      const a = x0 + i * w + 0.04, b = a + w - 0.08;
      block(m, "cabinet", a, b, 0.62, 1.22, z - 0.025, z);
      const pl: Place = (x, y, d) => [x, y, z - 0.025 - d];
      surfaceDecal(m, "gearDark", pl, [0, 0, -1], [rect(a + 0.16, 1.04, b - 0.16, 1.07), rect(a + 0.16, 1.095, b - 0.16, 1.125), rect(a + 0.16, 1.15, b - 0.16, 1.18), rect(a + 0.16, 0.665, b - 0.16, 0.685)], 0.004);
      block(m, "chrome", b - 0.05, b - 0.01, 0.86, 0.94, z - 0.045, z - 0.025);
    }
    // behind it the wedge-ended box and the cross pipe
    const q: Ring = [[-1.5, 0.94], [-2.75, 0.94], [-2.75, 0.56], [-1.95, 0.5], [-1.5, 0.62]];
    sweepZ(m, "gearLight", q, [-1.46, -1.19]);
    m.rod("gearLight", [-2.15, 1.12, -1.36], [-3.3, 1.12, -1.36], 0.055, 7);
    m.rod("gear", [-2.98, 1.12, -1.36], [-3.02, 0.6, -1.34], 0.035, 6);
    block(m, "gear", -2.4, -2.3, 1.05, SILL, -1.42, -1.28);
    block(m, "gear", -3.2, -3.1, 1.05, SILL, -1.42, -1.28);
  });
  m.scope("air tanks", () => {
    // the right side only: two bright cylinders one over the other, domed ends, straps
    for (const y of [1.08, 0.66]) {
      const r = (k: number): Ring => ngon(14, 0.17 * k, Math.PI / 14, 1.37, y);
      m.sweep("airTank", "x", r(1), -1.36, r(1), 2.48, false);
      for (const [a, b, c, d] of [[2.48, 2.55, 1, 0.8], [2.55, 2.59, 0.8, 0.35], [-1.36, -1.43, 1, 0.8], [-1.43, -1.47, 0.8, 0.35]] as const) m.sweep("airTank", "x", r(c), a, r(d), b);
      for (const x of [-0.72, 1.9]) m.sweep("gearDark", "x", r(1.05), x - 0.025, r(1.05), x + 0.025);
    }
    for (const x of [-0.72, 1.9]) block(m, "gearDark", x - 0.05, x + 0.05, 0.5, SILL, 1.19, 1.3);
    block(m, "gearDark", -2.6, -1.7, 0.7, 1.25, 1.19, 1.42);
    block(m, "gear", 2.75, 3.2, 0.75, 1.2, 1.19, 1.44);
  });
}
