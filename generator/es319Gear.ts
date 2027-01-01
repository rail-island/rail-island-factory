// The Renfe 319's running gear and what hangs between the bogies (es319.ts), from 319.254's side
// view and the close lower views of 319.310 and 319.201 (assets/renfe-319/SOURCES.md):
//
// - GM three-axle bogies 5.78 m from the centre, axles 1.86 out, 0.20 out and 1.86 in (the long gap
//   inboard), 1,067 mm wheels; a heavy cast side that hangs low between the axles (0.65 - 0.98 m) and
//   arches over the boxes, pierced in pairs; deep boxes in their jaws; two nests of coil springs on top;
//   a brake cylinder by each end axle, a deep sandbox at each end with a hopper foot;
// - the fuel tank 2.4 m long and as wide as the body (-2.49 - -0.09 m, 0.36 - 1.25 m), rounded below,
//   a box against it; then two round air reservoirs (319.254) or tall cabinets (319.310).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { coil } from "./cd163.ts";
import { roundRect, sweepZ } from "./czElectricKit.ts";
import { pipe, stubZ } from "./es269Body.ts";
import { Y0, sheet, type BodyStyle } from "./es319Body.ts";
import { block, side } from "./vehicleParts.ts";

export const BOGIE_X = 5.78;
/** The axles from the pivot, outward positive. */
export const AXLES = [1.86, 0.2, -1.86] as const;
export const WHEEL_R = 0.534;

const SIDES = 16;
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / SIDES);

/** The cast side [d, bottom, top], inner end first. */
const CAST: ReadonlyArray<readonly [number, number, number]> = [
  [-2.4, 0.86, 1.08], [-1.66, 0.88, 1.13], [-1.42, 0.72, 1.04], [-1.15, 0.65, 0.98], [-0.55, 0.65, 0.98], [-0.26, 0.76, 1.08], [-0.06, 0.88, 1.14],
  [0.46, 0.88, 1.14], [0.64, 0.76, 1.04], [0.85, 0.72, 0.98], [1.2, 0.72, 0.98], [1.45, 0.78, 1.03], [1.64, 0.88, 1.1], [2.2, 0.86, 1.07],
];

/** One bogie about x = xc; `o` is +1 when its outer end looks toward +x. */
export function bogie319(m: MeshBuilder, xc: number, o: number): void {
  const X = (d: number): number => xc + o * d;
  const xs = (a: number, b: number): [number, number] => (o > 0 ? [xc + a, xc + b] : [xc - b, xc - a]);
  m.bogie(() => {
    for (const d of AXLES) wheelset(m, X(d), xs(d - 0.24, d + 0.24));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const [za, zb] = side(s, 0.98, 1.17);
        for (let i = 1; i < CAST.length; i++) {
          const a = CAST[i - 1]!, b = CAST[i]!;
          const q: Ring = [[X(a[0]), a[1]], [X(b[0]), b[1]], [X(b[0]), b[2]], [X(a[0]), a[2]]];
          m.sweep("gear", "z", q, za, q, zb);
        }
        // the cast's holes, the rib along its foot
        for (const d of [-1.05, -0.78, -0.45, 0.78, 1.02]) {
          const small = d === -0.45 ? 0.6 : 1;
          const r = roundRect(X(d) - 0.05 * small, X(d) + 0.05 * small, 0.82 - 0.075 * small, 0.82 + 0.075 * small, 0.035, 1);
          sheet(m, "louvre", r.map(([x, y]): Vec3 => [x, y, s * 1.174]), [0, 0, s]);
        }
        // the ear over the middle axle
        const ear: Ring = [[X(-0.12), 1.13], [X(0.52), 1.13], [X(0.34), 1.3], [X(0.06), 1.3]];
        m.sweep("gear", "z", ear, side(s, 1.02, 1.13)[0], ear, side(s, 1.02, 1.13)[1]);
        for (const d of [0.1, 0.3]) sheet(m, "louvre", ngon(6, 0.045, 0, X(d), 1.2).map(([x, y]): Vec3 => [x, y, s * 1.134]), [0, 0, s]);
      }
      for (const d of [-2.3, -0.85, 1.05, 2.12]) block(m, "gear", ...xs(d - 0.09, d + 0.09), 0.78, 1.02, -0.99, 0.99);
      block(m, "gear", ...xs(-1.35, 1.35), 1.02, 1.3, -0.6, 0.6);
    });
    m.scope("traction motors", () => {
      for (const d of [1.3, -0.36, -1.3]) m.sweep("gear", "z", ngon(8, 0.3, 0, X(d), 0.56), -0.55, ngon(8, 0.3, 0, X(d), 0.56), 0.55);
    });
    for (const s of [-1, 1]) m.scope(s > 0 ? "right suspension" : "left suspension", () => suspension(m, xc, o, s));
  });
}

function wheelset(m: MeshBuilder, x: number, jaw: [number, number]): void {
  m.scope("wheelset", () => {
    const axle = ngon(6, 0.085, 0, x, AXLE_Y);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      // a flat down, its lowest points on the rail
      sweepZ(m, "tyre", ngon(SIDES, WHEEL_R, Math.PI / SIDES, x, AXLE_Y), side(s, 0.665, 0.8));
      stubZ(m, "wheel", 12, WHEEL_R * 0.83, x, AXLE_Y, s, 0.8, 0.81);
      stubZ(m, "wheel", 8, 0.17, x, AXLE_Y, s, 0.81, 0.95);
    }
  });
  m.scope("axle boxes", () => {
    for (const s of [-1, 1]) {
      // the jaw's two legs and the tie bar under them, the box between them with its round cover
      const [a, b] = jaw;
      for (const [l, r] of [[a, a + 0.08], [b - 0.08, b]] as const) block(m, "gear", l, r, 0.27, 0.9, ...side(s, 1.0, 1.2));
      block(m, "gearLight", a - 0.03, b + 0.03, 0.23, 0.28, ...side(s, 1.0, 1.21));
      block(m, "gearLight", a + 0.08, b - 0.08, 0.33, 0.8, ...side(s, 0.95, 1.18));
      stubZ(m, "gearLight", 12, 0.135, x, AXLE_Y, s, 1.18, 1.24);
      stubZ(m, "gear", 6, 0.06, x, AXLE_Y, s, 1.24, 1.265);
    }
  });
}

function suspension(m: MeshBuilder, xc: number, o: number, s: number): void {
  const X = (d: number): number => xc + o * d;
  const xs = (a: number, b: number): [number, number] => (o > 0 ? [xc + a, xc + b] : [xc - b, xc - a]);
  m.scope("spring nests", () => {
    for (const c of [-0.97, 0.98]) {
      // two coils between the cast and the seat, held by a post at each end
      for (const d of [-0.15, 0.15]) coil(m, "spring", X(c + d), s * 1.1, 0.96, 1.27, 0.115, 2, 6);
      block(m, "gearLight", ...xs(c - 0.33, c + 0.33), 1.265, 1.31, ...side(s, 0.97, 1.24));
      for (const d of [-0.33, 0.27]) block(m, "gear", ...xs(c + d, c + d + 0.06), 0.96, 1.27, ...side(s, 1.04, 1.2));
    }
  });
  m.scope("brake cylinders", () => {
    const cyl = (a: number, b: number, y: number, r: number): void => {
      m.rod("gearLight", [X(a), y, s * 1.3], [X(b), y, s * 1.3], r, 10);
      m.rod("gear", [X(a), y, s * 1.3], [X(a + (a - b) * 0.12), y, s * 1.3], r * 0.55, 8);
    };
    cyl(2.02, 1.5, 1.0, 0.155);
    cyl(-2.28, -1.78, 1.06, 0.165);
    block(m, "gearLight", ...xs(1.36, 2.1), 1.2, 1.235, ...side(s, 1.1, 1.42));
    block(m, "gear", ...xs(1.3, 1.37), 0.98, 1.22, ...side(s, 1.12, 1.36));
  });
  m.scope("rigging", () => {
    // the step along the outer wheel, the brake rods low between the wheels with their hangers
    block(m, "gearLight", ...xs(1.02, 2.16), 0.635, 0.665, ...side(s, 1.2, 1.42));
    block(m, "gear", ...xs(0.5, 1.56), 0.34, 0.4, ...side(s, 1.06, 1.12));
    block(m, "gear", ...xs(-1.56, -0.1), 0.36, 0.42, ...side(s, 1.06, 1.12));
    for (const d of [0.62, 1.42, -0.2, -1.4]) block(m, "gear", ...xs(d - 0.035, d + 0.035), 0.34, 0.8, ...side(s, 1.02, 1.08));
    pipe(m, "hose", [[X(-0.2), 1.3, s * 1.22], [X(-0.02), 0.98, s * 1.25], [X(0.02), 0.7, s * 1.26], [X(0.14), 0.56, s * 1.25]], 0.016, 4);
  });
  m.scope("sandboxes", () => {
    for (const [a, b] of [[2.17, 2.62], [-2.87, -2.42]] as const) {
      const q = (x: number): Vec3[] => [[x, 1.13, s * 1.04], [x, 1.1, s * 1.46], [x, 0.66, s * 1.46], [x, 0.56, s * 1.34], [x, 0.56, s * 1.1]];
      const l = q(X(a)), r = q(X(b)), n = l.length;
      sheet(m, "gearLight", l, [-o, 0, 0]);
      sheet(m, "gearLight", r, [o, 0, 0]);
      const out: readonly Vec3[] = [[0, 1, 0], [0, 0, s], [0, -0.5, s], [0, -1, 0], [0, 0, -s]];
      for (let i = 0; i < n; i++) sheet(m, "gearLight", [l[i]!, r[i]!, r[(i + 1) % n]!, l[(i + 1) % n]!], out[i]!);
      block(m, "gear", ...xs(a + 0.06, b - 0.06), 1.1, 1.15, ...side(s, 1.16, 1.36));
      // the pipe down to the rail before the wheel
      const w = a > 0 ? -0.12 : 0.12;
      pipe(m, "gear", [[X((a + b) / 2), 0.57, s * 1.2], [X((a + b) / 2), 0.36, s * 1.05], [X((a + b) / 2 + w), 0.14, s * 0.84]], 0.024, 4);
    }
  });
}

/** The recessed frame between the bogies with its slanted brackets, the tank and what follows it. */
export function underBody(m: MeshBuilder, st: BodyStyle): void {
  m.scope("frame between the bogies", () => {
    block(m, "underframe", -5.3, 5.3, 1.26, Y0, -1.12, 1.12);
    for (const s of [-1, 1]) {
      pipe(m, "gear", [[-5.2, 1.42, s * 1.2], [5.2, 1.42, s * 1.2]], 0.03, 5);
      pipe(m, "gear", [[-5.2, 1.34, s * 1.17], [5.2, 1.34, s * 1.17]], 0.022, 5);
      for (let i = 0; i < 12; i++) {
        const x = -4.95 + i * 0.9;
        // a gusset leaning out from the frame to the hood's foot
        sheet(m, "underframe", [[x, 1.3, s * 1.125], [x, Y0 - 0.004, s * 1.47], [x, Y0 - 0.004, s * 1.125]], [-1, 0, 0]);
        sheet(m, "underframe", [[x + 0.03, 1.3, s * 1.125], [x + 0.03, Y0 - 0.004, s * 1.47], [x + 0.03, Y0 - 0.004, s * 1.125]], [1, 0, 0]);
        sheet(m, "gear", [[x, 1.3, s * 1.125], [x + 0.03, 1.3, s * 1.125], [x + 0.03, Y0 - 0.004, s * 1.47], [x, Y0 - 0.004, s * 1.47]], [0, -0.5, s]);
      }
    }
    m.facets("underframe", [[-5.72, Y0, -1.5], [5.72, Y0, -1.5], [5.72, Y0, 1.5], [-5.72, Y0, -1.5], [5.72, Y0, 1.5], [-5.72, Y0, 1.5]], [0, -1, 0]);
  });
  m.scope("fuel tank", () => {
    const half: ReadonlyArray<readonly [number, number]> = [[0.8, 0.36], [1.12, 0.42], [1.33, 0.58], [1.41, 0.82], [1.38, 1.1], [1.22, 1.26]];
    const ring: Ring = [];
    for (const [z, y] of half) ring.push([z, y]);
    for (let i = half.length - 1; i >= 0; i--) ring.push([-half[i]![0], half[i]![1]]);
    m.sweep("tank", "x", ring, -2.49, ring, -0.09);
    for (const s of [-1, 1]) {
      stubZ(m, "gear", 10, 0.075, -1.45, 0.92, s, 1.38, 1.425);
      stubZ(m, "silver", 8, 0.045, -1.45, 0.92, s, 1.42, 1.43);
      for (const x of [-2.1, -0.45]) block(m, "gear", x - 0.03, x + 0.03, 1.2, 1.3, ...side(s, 1.1, 1.3));
    }
    block(m, "gearLight", -0.06, 1.09, 0.42, 1.24, -1.4, 1.4);
    for (const s of [-1, 1]) for (const x of [0.16, 0.9]) stubZ(m, "gear", 6, 0.03, x, 1.13, s, 1.4, 1.415);
  });
  if (st.kind === "mercancias") m.scope("air reservoirs", () => {
    for (const x of [1.5, 2.14]) {
      const r = ngon(12, 0.3, Math.PI / 12, x, 0.93);
      m.sweep("tank", "z", r, -1.3, r, 1.3);
    }
    block(m, "gear", 1.2, 2.5, 1.1, 1.27, -1.25, 1.25);
  });
  else m.scope("equipment cabinets", () => {
    block(m, "gearLight", 1.2, 2.66, 0.42, 1.24, -1.4, 1.4);
    for (const s of [-1, 1]) {
      block(m, "groove", 1.94, 1.955, 0.45, 1.21, ...side(s, 1.395, 1.406));
      block(m, "gearLight", 1.5, 2.55, 1.27, 1.66, ...side(s, 1.1, 1.44));
      for (const y of [1.44, 1.54]) block(m, "amber", 2.38, 2.46, y, y + 0.06, ...side(s, 1.43, 1.445));
    }
  });
}
