// The Renfe 269's running gear, the equipment between the bogies and the roof (es269.ts),
// from the cameras solved for es269Body.ts and the close views of 269-601 and 269-263:
//
// - single-motor bogies 5.28 m from the centre, axles +-1.17 m: each side hangs two tall
//   coil springs and a damper canister between the body and a low boat-shaped cradle
//   (0.42 - 0.62 m), a sandbox stands at each end (1.80 m out), a short coil beside every axle
//   box, a brake cylinder high over the inner wheel;
// - both pantographs hinge at the inner end of their base with the knee toward the rear (269-805: knee
//   3.0, hinge 4.1, head 5.05 m), the front one raised, the rear one folded;
// - the resistor housing ahead of the folded one: two barrels side by side on the first
//   subseries (269-038, 269-045), one tall hood with leaning louvred sides on 269-307.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { coil, pushRod } from "./cd163.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { roundRect, sweepZ } from "./czElectricKit.ts";
import { CROWN, N, pipe, stubZ } from "./es269Body.ts";
import { liftable } from "./liftable.ts";
import { block, side } from "./vehicleParts.ts";

export const BOGIE_X = 5.28;
export const HALF_BASE = 1.17;
export const WHEEL_R = 0.625;

const SIDES = 16;
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / SIDES);

/** A post insulator: a core, one broad shed and a cap. */
function insulator(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  m.prism("insulator", ngon(6, 0.05, 0, x, z), y0, y1);
  m.prism("insulator", ngon(6, 0.085, 0, x, z), y0 + (y1 - y0) * 0.42, y0 + (y1 - y0) * 0.68);
}

/** A louvre's slat on an upright side: one face leaning out to its foot. */
function slat(m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, y1: number, s: number, zTop: number, zFoot: number): void {
  m.facets(mat, [[x0, y0, s * zFoot], [x1, y0, s * zFoot], [x1, y1, s * zTop], [x0, y0, s * zFoot], [x1, y1, s * zTop], [x0, y1, s * zTop]], [0, 0, s]);
}

/** One bogie about x = xc; `o` is +1 when its outer end looks toward +x. */
export function bogie269(m: MeshBuilder, xc: number, o: number): void {
  m.bogie(() => {
    for (const dx of [-HALF_BASE, HALF_BASE]) wheelset(m, xc + dx);
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        // a deep welded side: high over the axle boxes, down to the cradle in the middle
        const low: Ring = [[-1.72, 0.86], [-0.72, 0.86], [-0.5, 0.6], [0.5, 0.6], [0.72, 0.86], [1.72, 0.86]];
        for (let i = 1; i < low.length; i++) {
          const [a, b] = [low[i - 1]!, low[i]!];
          const ta = Math.abs(a[0]) > 1.7 ? 1.04 : 1.14, tb = Math.abs(b[0]) > 1.7 ? 1.04 : 1.14;
          const q: Ring = [[xc + a[0], a[1]], [xc + b[0], b[1]], [xc + b[0], tb], [xc + a[0], ta]];
          m.sweep("gear", "z", q, side(s, 0.93, 1.08)[0], q, side(s, 0.93, 1.08)[1], i === 1 || i === low.length - 1);
        }
      }
      for (const x of [xc - 1.66, xc + 1.66]) block(m, "gear", x - 0.05, x + 0.05, 0.88, 1.02, -0.93, 0.93);
      block(m, "gear", xc - 0.3, xc + 0.3, 0.72, 1.1, -0.93, 0.93);
    });
    for (const s of [-1, 1]) m.scope(s > 0 ? "right suspension" : "left suspension", () => suspension(m, xc, o, s));
  });
}

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(6, 0.085, 0, x, AXLE_Y);
    m.sweep("steel", "z", axle, -0.85, axle, 0.85);
    for (const s of [-1, 1]) {
      // a flat down, its lowest points on the rail
      sweepZ(m, "tyre", ngon(SIDES, WHEEL_R, Math.PI / SIDES, x, AXLE_Y), side(s, 0.665, 0.8));
      stubZ(m, "wheel", 14, WHEEL_R * 0.83, x, AXLE_Y, s, 0.8, 0.81);
      stubZ(m, "wheel", 8, 0.2, x, AXLE_Y, s, 0.81, 0.9);
    }
  });
  m.scope("axle boxes", () => {
    for (const s of [-1, 1]) {
      // the cast housing, its round cover with a flat cap, the arm to the spring seats either side
      const box: Ring = [[x - 0.2, AXLE_Y - 0.16], [x - 0.12, AXLE_Y - 0.24], [x + 0.12, AXLE_Y - 0.24], [x + 0.2, AXLE_Y - 0.16], [x + 0.2, AXLE_Y + 0.2], [x - 0.2, AXLE_Y + 0.2]];
      m.sweep("gearLight", "z", box, side(s, 0.9, 1.14)[0], box, side(s, 0.9, 1.14)[1]);
      stubZ(m, "gearLight", 10, 0.17, x, AXLE_Y, s, 1.14, 1.2);
      stubZ(m, "gear", 6, 0.09, x, AXLE_Y, s, 1.2, 1.235);
      block(m, "gear", x - 0.5, x + 0.5, 0.45, 0.51, ...side(s, 0.97, 1.13));
      for (const d of [-0.37, 0.37]) {
        coil(m, "spring", x + d, s * 1.05, 0.51, 0.865, 0.1, 1, 6);
      }
    }
  });
}

function suspension(m: MeshBuilder, xc: number, o: number, s: number): void {
  const X = (d: number): number => xc + o * d;
  const xs = (a: number, b: number): [number, number] => (o > 0 ? [xc + a, xc + b] : [xc - b, xc - a]);
  m.scope("cradle", () => {
    const boat: Ring = [[X(-0.5), 0.6], [X(-0.42), 0.42], [X(0.36), 0.42], [X(0.44), 0.6]];
    m.sweep("gearLight", "z", boat, side(s, 1.08, 1.43)[0], boat, side(s, 1.08, 1.43)[1]);
    block(m, "gear", ...xs(-0.54, 0.48), 0.6, 0.635, ...side(s, 1.06, 1.45));
  });
  m.scope("springs", () => {
    for (const d of [-0.2, 0.2]) {
      coil(m, "spring", X(d), s * 1.27, 0.635, 1.33, 0.145, 6, 6);
    }
    block(m, "gear", ...xs(-0.35, 0.35), 1.325, 1.365, ...side(s, 1.13, 1.41));
  });
  m.scope("dampers", () => {
    // the canister beside the springs, a slim damper outside each axle box
    m.prism("gearLight", ngon(8, 0.085, 0, X(-0.44), s * 1.3), 0.63, 1.2);
    m.prism("gear", ngon(6, 0.045, 0, X(-0.44), s * 1.3), 1.19, 1.36);
    for (const d of [0.72, 1.48]) {
      m.prism("gear", ngon(6, 0.055, 0, X(d), s * 1.19), 0.62, 1.0);
      m.prism("steel", ngon(4, 0.03, 0, X(d), s * 1.19), 0.99, 1.16);
    }
  });
  m.scope("brake cylinder", () => {
    // high over the inner wheel, its rod to the spring post
    m.rod("gearPale", [X(-1.45), 1.2, s * 1.28], [X(-0.98), 1.2, s * 1.28], 0.085, 8);
    m.rod("steel", [X(-0.99), 1.2, s * 1.28], [X(-0.62), 1.2, s * 1.28], 0.035, 4);
    block(m, "gear", ...xs(-0.64, -0.56), 0.95, 1.3, ...side(s, 1.05, 1.34));
    m.rod("gearPale", [X(0.56), 1.16, s * 1.24], [X(0.86), 1.16, s * 1.24], 0.07, 6);
  });
  m.scope("sandboxes", () => {
    for (const d of [-1.84, 1.82]) {
      const [a, b] = xs(d - 0.19, d + 0.19);
      // the lid slopes down outward
      const [z0, z1] = [1.12, 1.45];
      const q: Ring = [[s * z0, 0.82], [s * z1, 0.82], [s * z1, 1.12], [s * z0, 1.21]];
      m.sweep("gearLight", "x", q, a, q, b);
      const lid: Ring = [[s * z0, 1.215], [s * (z1 + 0.02), 1.118], [s * (z1 + 0.02), 1.14], [s * z0, 1.238]];
      m.sweep("gear", "x", lid, a - 0.015, lid, b + 0.015);
      // the pipe down to the rail before the wheel
      const w = d > 0 ? 1 : -1;
      pipe(m, "gearLight", [[X(d), 0.83, s * 1.14], [X(d), 0.45, s * 1.02], [X(d - 0.04 * w), 0.16, s * 0.82]], 0.024, 4);
    }
  });
}

/** What hangs between the bogies: the louvred box and the plain one of each side, the reservoir, brackets and pipes. */
export function underBody(m: MeshBuilder): void {
  m.scope("equipment", () => {
    block(m, "underframe", -3.0, 3.0, 0.78, 1.385, -0.98, 0.98);
    // right side (269-038, 269-805): louvred box, panelled box, then open pipework
    block(m, "gear", -1.82, -0.42, 0.6, 1.38, 0.97, 1.32);
    for (let i = 0; i < 6; i++) slat(m, "gearLight", -1.76, -0.48, 0.66 + i * 0.11, 0.73 + i * 0.11, 1, 1.322, 1.345);
    block(m, "gearPale", -0.41, 0.98, 0.64, 1.33, 0.97, 1.36);
    for (const x of [0.28, 0.72]) block(m, "gear", x - 0.008, x + 0.008, 0.67, 1.3, 1.355, 1.367);
    m.rod("gear", [1.35, 0.95, 1.12], [2.3, 0.95, 1.12], 0.15, 10);
    for (const x of [1.5, 2.1]) block(m, "gearLight", x - 0.04, x + 0.04, 0.78, 1.38, 0.97, 1.3);
    // left side (269-307): a long plain box ahead, a deeper one behind the middle
    block(m, "gearPale", 0.1, 2.3, 0.74, 1.35, -1.36, -0.97);
    for (const x of [0.8, 1.55]) block(m, "gear", x - 0.008, x + 0.008, 0.77, 1.32, -1.367, -1.355);
    block(m, "gearLight", -2.9, -0.95, 0.55, 1.36, -1.34, -0.97);
    m.rod("gear", [-0.75, 1.0, -1.12], [-0.05, 1.0, -1.12], 0.15, 10);
    for (const s of [-1, 1]) {
      // the traction rods' brackets, hung from the sill toward each bogie
      for (const e of [-1, 1]) {
        const q: Ring = [[e * 2.72, 1.385], [e * 2.98, 1.385], [e * 2.92, 0.68], [e * 2.8, 0.6]];
        m.sweep("gearLight", "z", q, side(s, 1.2, 1.3)[0], q, side(s, 1.2, 1.3)[1]);
      }
      pipe(m, "gear", [[-2.7, 1.33, s * 1.4], [2.7, 1.33, s * 1.4]], 0.022, 5);
    }
  });
}

// --- the roof -------------------------------------------------------------------------

/** The hinges of the front (raised) and the rear (folded) pantograph. */
const HINGE_FRONT = 4.1, HINGE_REAR = -5.8;
const LOWER = 1.35, UPPER = 2.3;

interface Pose { kx: number; ky: number; hx: number; hy: number }
function pose(xh: number, lift: number): Pose {
  const y0 = CROWN + 0.25;
  const folded = y0 + 0.12;
  const hx = xh - Math.sqrt(LOWER * LOWER - 0.1 * 0.1) + Math.sqrt(UPPER * UPPER - 0.02 * 0.02);
  const hy = folded + (RAIL_COLLECTOR_TOP - 0.07 - folded) * lift;
  const dx = hx - xh, dy = hy - y0, d = Math.hypot(dx, dy);
  const along = (LOWER * LOWER - UPPER * UPPER + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, LOWER * LOWER - along * along));
  // the knee stands on the rear side of the line from the hinge to the head
  return { kx: xh + (along * dx - off * dy) / d, ky: y0 + (along * dy + off * dx) / d, hx, hy };
}

function pantograph(m: MeshBuilder, xh: number, lift: number, base: number): void {
  const y = CROWN + 0.12;
  m.scope("insulators", () => {
    for (const x of [xh + 0.05, xh + base - 0.15]) for (const z of [-0.5, 0.5]) insulator(m, x, z, CROWN - 0.01, y);
  });
  m.scope("base", () => {
    for (const z of [-0.5, 0.5]) block(m, "pantograph", xh - 0.1, xh + base, y, y + 0.07, z - 0.035, z + 0.035);
    for (const x of [xh + 0.05, xh + base - 0.1]) block(m, "pantograph", x - 0.04, x + 0.04, y + 0.005, y + 0.065, -0.47, 0.47);
    // the spring box and the lifting drive
    block(m, "pantograph", xh + 0.35, xh + 0.95, y + 0.01, y + 0.13, -0.16, 0.16);
    for (const s of [-1, 1]) m.rod("pantograph", [xh + 0.1, y + 0.1, s * 0.27], [xh + 0.95, y + 0.1, s * 0.27], 0.03, 6);
  });
  const p = pose(xh, lift), yh = CROWN + 0.25;
  m.scope("arms", () => {
    for (const s of [-1, 1]) block(m, "pantograph", xh - 0.05, xh + 0.05, y + 0.05, y + 0.18, ...side(s, 0.36, 0.44));
    const shaft = ngon(8, 0.045, 0, xh, yh);
    m.sweep("pantograph", "z", shaft, -0.42, shaft, 0.42);
    for (const s of [-1, 1]) m.rod("pantograph", [xh, yh, s * 0.3], [p.kx, p.ky, s * 0.1], 0.042, 6);
    pushRod(m, "pantograph", 0.016, [xh + 0.3, y + 0.14], (l) => {
      const q = pose(xh, l);
      return [q.kx + (xh - q.kx) * 0.05, q.ky + (yh - q.ky) * 0.05 + 0.03];
    }, lift);
    const knee = ngon(8, 0.065, 0, p.kx, p.ky);
    m.sweep("pantograph", "z", knee, -0.16, knee, 0.16);
    for (const s of [-1, 1]) {
      m.rod("armDark", [p.kx, p.ky, s * 0.12], [p.hx, p.hy, s * 0.42], 0.019, 6);
      m.rod("armDark", [p.kx, p.ky, s * 0.04], [p.hx, p.hy, s * 0.16], 0.014, 5);
    }
  });
  m.scope("head", () => {
    for (const s of [-1, 1]) block(m, "armDark", p.hx - 0.24, p.hx + 0.24, p.hy - 0.02, p.hy + 0.02, ...side(s, 0.38, 0.44));
    const bar = ngon(6, 0.022, 0, p.hx, p.hy);
    m.sweep("armDark", "z", bar, -0.5, bar, 0.5);
    for (const d of [-0.2, 0.2]) {
      const x = p.hx + d, h = p.hy;
      block(m, "carbon", x - 0.03, x + 0.03, h + 0.018, h + 0.07, -0.58, 0.58);
      for (const s of [-1, 1]) {
        // the horns bend down in two steps
        m.rod("horn", [x, h + 0.044, s * 0.57], [x, h + 0.01, s * 0.78], 0.02, 4);
        m.rod("horn", [x, h + 0.01, s * 0.775], [x, h - 0.11, s * 0.93], 0.02, 4);
      }
    }
  });
}

export function pantographs(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    m.scope("front pantograph", () => liftable(m, "pantograph", (mm, lift) => pantograph(mm, HINGE_FRONT, lift, 1.5)));
    m.scope("rear pantograph", () => pantograph(m, HINGE_REAR, 0, 1.2));
  });
}

/** The roof between the pantographs and over the cabs, by the photographed unit. */
export function roof(m: MeshBuilder, kind: "taxi" | "estrella"): void {
  m.scope("hatch", () => {
    const r = (x0: number, x1: number, w: number): Ring => [[x1, w], [x1, -w], [x0, -w], [x0, w]];
    m.loft("hatch", r(-1.1, 2.5, 0.92), CROWN - 0.01, r(-1.06, 2.46, 0.88), CROWN + 0.09);
    for (const x of [0.1, 1.3]) block(m, "roofLine", x - 0.02, x + 0.02, CROWN + 0.085, CROWN + 0.11, -0.87, 0.87);
    // the high-voltage bar from the raised pantograph to the breaker
    for (const x of [0.6, 2.1]) insulator(m, x, -0.55, CROWN + 0.08, CROWN + 0.32);
    m.rod("copper", [-1.0, CROWN + 0.34, -0.55], [2.5, CROWN + 0.34, -0.55], 0.018, 6);
    m.rod("copper", [2.5, CROWN + 0.34, -0.55], [4.05, CROWN + 0.17, -0.5], 0.018, 6);
    block(m, "pantograph", 5.85, 6.25, CROWN - 0.01, CROWN + 0.2, -0.35, 0.05);
    m.rod("hatch", [0.1, CROWN + 0.2, 0.35], [1.2, CROWN + 0.2, 0.35], 0.13, 8);
  });
  if (kind === "taxi") m.scope("resistor housings", () => {
    const x0 = -4.35, x1 = -2.0;
    for (const s of [-1, 1]) {
      // flat louvred outside, the lid arched over to the middle gap
      const q: Ring = [[s * 0.99, CROWN - 0.01], [s * 0.99, 4.24], [s * 0.8, 4.32], [s * 0.55, 4.36], [s * 0.33, 4.31], [s * 0.17, 4.18], [s * 0.1, CROWN - 0.01]];
      m.sweep("housing", "x", q, x0, q, x1);
      for (let i = 0; i < 5; i++) {
        const y = 3.93 + i * 0.06;
        slat(m, "housingSlat", x0 + 0.06, x1 - 0.06, y, y + 0.045, s, 0.992, 1.012);
      }
    }
  });
  else m.scope("resistor hood", () => {
    // leaning sides and ends; the louvres fill the rear two thirds of each side (269-307, 269-601)
    const base: Ring = [[-1.25, 1.06], [-1.25, -1.06], [-4.52, -1.06], [-4.52, 1.06]];
    const top: Ring = [[-2.1, 0.72], [-2.1, -0.72], [-4.42, -0.72], [-4.42, 0.72]];
    m.loft("housing", base, CROWN - 0.01, top, 4.5);
    for (const s of [-1, 1]) {
      const at = (x: number, t: number, d: number): [number, number, number] => [x, CROWN + 0.64 * t + d * 0.47, s * (1.06 - 0.34 * t + d * 0.88)];
      const quad = (mat: string, xa: number, xb: number, t0: number, t1: number, d0: number, d1: number): void =>
        m.facets(mat, [at(xa, t0, d0), at(xb, t0, d0), at(xb, t1, d1), at(xa, t0, d0), at(xb, t1, d1), at(xa, t1, d1)], [0, 0.47, s]);
      quad("louvre", -4.3, -2.35, 0.2, 0.86, 0.006, 0.006);
      for (let i = 0; i < 6; i++) quad("housingSlat", -4.28, -2.37, 0.22 + i * 0.108, 0.285 + i * 0.108, 0.045, 0.012);
      for (const x of [-3.65, -3.0]) quad("housing", x - 0.03, x + 0.03, 0.2, 0.86, 0.05, 0.05);
    }
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front brow" : "rear brow", () => brow(m, kind, e));
}

/** The top headlight on the brow with the two pointed covers beside it; the first subseries' cooler box behind. */
function brow(m: MeshBuilder, kind: "taxi" | "estrella", e: number): void {
  const taxi = kind === "taxi";
  const xs = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const along = (mat: string, q: Ring, a: number, b: number): void => m.sweep(mat, "x", q, e * a, q, e * b);
  const disc = (r: number, z: number, y: number, k = 14): Ring => ngon(k, r, Math.PI / k, z, y);
  if (taxi) {
    m.scope("top headlight", () => {
      const y = 3.97;
      along("yellow", roundRect(-0.24, 0.24, y - 0.165, y + 0.165, 0.15, 2), 7.7, N + 0.03);
      along("podFace", roundRect(-0.215, 0.215, y - 0.14, y + 0.14, 0.13, 2), N + 0.02, N + 0.04);
      for (const z of [-0.105, 0.105]) { along("rim", disc(0.1, z, y, 12), N + 0.03, N + 0.052); along("lampHead", disc(0.085, z, y, 12), N + 0.04, N + 0.062); }
      // the cowl under the lamps, down the brow
      along("yellow", disc(0.13, 0, y - 0.16, 10), 7.8, N + 0.01);
    });
    m.scope("cooler box", () => {
      block(m, "yellow", ...xs(7.29, 7.8), CROWN - 0.01, 4.15, -0.62, 0.62);
      block(m, "hatch", ...xs(7.27, 7.82), 4.145, 4.17, -0.64, 0.64);
      block(m, "podFace", ...xs(7.79, 7.812), CROWN + 0.05, 4.1, -0.57, 0.57);
    });
  } else m.scope("top headlight", () => {
    // one big lamp in a deep drum that overhangs the face
    const y = 3.93;
    along("podBody", disc(0.215, 0, y, 18), 7.56, N + 0.02);
    along("podFace", disc(0.165, 0, y, 16), N + 0.01, N + 0.03);
    along("rim", disc(0.115, 0, y, 14), N + 0.02, N + 0.05);
    along("lampHead", disc(0.095, 0, y, 14), N + 0.04, N + 0.062);
    block(m, "marker", ...xs(N - 0.03, N + 0.03), 3.64, 3.7, -0.05, 0.05);
  });
  m.scope("horn covers", () => {
    for (const z of taxi ? [-0.82, 0.82] : [-0.52, 0.52]) {
      const x = e * (taxi ? 7.52 : 7.46), r = 0.15;
      const ring: Ring = [[x + r, z + r], [x + r, z - r], [x - r, z - r], [x - r, z + r]];
      m.spire("hornCover", ring, CROWN - 0.02, CROWN + 0.27);
    }
  });
}
