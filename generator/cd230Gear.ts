// What the CD 230 family's two bodies share (cd230Body.ts, cd242Body.ts): the livery type, the
// buffer beam's fittings, the bogies and underframe, and the roof's pantographs and high voltage
// gear. Running gear measured on photo-bogie-class-242.jpg (274 px/m, square on), the roof on
// photo-230-029-side.jpg and photo-340-062-three-quarter.jpg through fitted cameras.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { arc, block, side } from "./vehicleParts.ts";
import { coil, tubeX, type Band } from "./cd163.ts";
import { liftable } from "./liftable.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";

/**
 * A livery. Bands run from the sole's step up to the roof: `side` covers the walls, `face` the
 * rounded noses, `cab` (where given) the side walls beside the cab doors.
 */
export interface Cd230Livery {
  title: string;
  /** The glass-fibre "laminatka" (230, 240, 340) or the steel-bodied 242. */
  body: "laminate" | "steel";
  /** The vlakosimdb directory under db/train/loco/electric; a livery read from photographs names its photo instead. */
  source?: string;
  /** The reference photograph a livery without a vlakosimdb model is read from (assets/cd-230/). */
  photo?: string;
  number: string;
  numberSource: string;
  palette?: Record<string, MaterialSpec>;
  side: readonly Band[];
  cab?: readonly Band[];
  face: readonly Band[];
  /** The buffer beam and the sole. */
  frame: string;
  /** The moulding along the sole's upper edge. */
  trim: string;
  plough: string;
  /** The plough's lower edge in another colour. */
  ploughEdge?: string;
  /** The front number plate: between the lamps, or on the buffer beam's edge with a socket cover between the lamps. */
  frontPlate: "between" | "beam";
  /** Twin small lenses (the original 230s) or one large one in the roof-edge housing. */
  headlamp: "twin" | "single";
  /** The 240 family's louvred roof box between the switchgear and the front pantograph. */
  roofBox: boolean;
  /** The CD emblem on the sides at the reader's left, in `logo`. */
  sideEmblem?: boolean;
  /** The CD emblem on the noses, in this material. */
  frontEmblem?: string;
}

const rect = (x0: number, y0: number, x1: number, y1: number): Ring => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
function sweepZ(m: MeshBuilder, mat: string, q: Ring, z: [number, number]): void {
  m.sweep(mat, "z", q, z[0], q, z[1]);
}

// --- the buffer beam ----------------------------------------------------------------------

/** Buffers, screw coupling and brake hoses on a beam whose face stands at `x`, for the end `e`. */
export function beamFittings(m: MeshBuilder, e: number, x: number): void {
  const along = (x0: number, x1: number): [number, number] => (e > 0 ? [x0, x1] : [-x1, -x0]);
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875])
      m.scope(z > 0 ? "right" : "left", () => {
        const ram = ngon(10, 0.12, 0, z, 1.05), socket = ngon(10, 0.155, 0, z, 1.05);
        const s = along(x - 0.03, x + 0.24), r = along(x + 0.24, 8.15);
        m.sweep("underframe", "x", socket, s[0], socket, s[1]);
        m.sweep("steel", "x", ram, r[0], ram, r[1]);
        // photographs: rectangular heads with rounded corners
        const head: Ring = [[z - 0.27, 0.88], [z + 0.27, 0.88], [z + 0.31, 0.92], [z + 0.31, 1.18], [z + 0.27, 1.22], [z - 0.27, 1.22], [z - 0.31, 1.18], [z - 0.31, 0.92]];
        const c = along(8.15, 8.22);
        m.scope("head", () => m.sweep("underframe", "x", head, c[0], head, c[1]));
      });
  });
  m.scope("coupling", () => {
    const p = along(x - 0.02, x + 0.03), h = along(x + 0.03, x + 0.3), t = along(x + 0.22, x + 0.3);
    block(m, "louvre", p[0], p[1], 0.93, 1.17, -0.2, 0.2);
    block(m, "underframe", h[0], h[1], 1.0, 1.1, -0.06, 0.06);
    block(m, "underframe", t[0], t[1], 1.1, 1.17, -0.05, 0.05);
    for (const z of [-0.075, 0.075]) m.rod("underframe", [e * (x + 0.2), 1.04, z], [e * (x + 0.14), 0.6, z], 0.022, 5, false);
    m.rod("underframe", [e * (x + 0.14), 0.62, -0.11], [e * (x + 0.14), 0.62, 0.11], 0.035, 6);
  });
  m.scope("brake hoses", () => {
    for (const z of [-0.42, 0.42]) {
      const p: Vec3[] = [[x, 1.02, z], [x + 0.13, 0.94, z], [x + 0.14, 0.66, z * 1.05], [x + 0.06, 0.5, z * 1.15]];
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1]!, b = p[i]!;
        m.rod("rubber", [e * a[0], a[1], a[2]], [e * b[0], b[1], b[2]], 0.026, 5);
      }
    }
  });
}

// --- the bogies ---------------------------------------------------------------------------

export const BOGIE_X = 3.9; // 7.80 m between the pivots
export const HALF_BASE = 1.4; // 2.80 m bogie wheelbase
export const WHEEL_R = 0.625;
const WHEEL_N = 20;

/**
 * The Skoda bogie as the photograph shows it: each axle box a round cover in a casting that stands
 * on a low bowed equalizer beam, coil springs on the beam's ends, and between the axles the leaf
 * spring on swing hangers under the bolster's bracket.
 */
export function bogie(m: MeshBuilder, xc: number): void {
  m.bogie(() => {
    const ay = WHEEL_R * Math.cos(Math.PI / WHEEL_N);
    for (const o of [-1, 1])
      m.scope("wheelset", () => {
        const x = xc + o * HALF_BASE;
        const axle = ngon(6, 0.09, 0, x, ay);
        m.sweep("steel", "z", axle, -0.67, axle, 0.67, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "steel", ngon(WHEEL_N, WHEEL_R, Math.PI / WHEEL_N, x, ay), side(s, 0.665, 0.8));
          const disc = ngon(16, 0.5, 0, x, ay);
          const pts: Vec3[] = [];
          for (let i = 1; i + 1 < disc.length; i++) for (const q of [disc[0]!, disc[i]!, disc[i + 1]!]) pts.push([q[0], q[1], s * 0.804]);
          m.facets("wheel", pts, [0, 0, s]);
        }
        // the traction motor beside the axle, dark behind the wheels
        block(m, "underframe", x - o * 0.95, x - o * 0.2, 0.26, 0.86, -0.6, 0.6);
      });
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("frame", () => {
          // the frame's side plate, stepped down between the axles
          block(m, "bogie", xc - 2.0, xc + 2.0, 0.74, 0.92, ...side(s, 0.84, 0.98));
          block(m, "bogie", xc - 0.95, xc + 0.95, 0.5, 0.74, ...side(s, 0.84, 0.94));
        });
        for (const o of [-1, 1]) {
          const x = xc + o * HALF_BASE;
          m.scope("axle box", () => {
            // the casting: broad at the beam, narrow over the axle
            sweepZ(m, "bogie", [[x - 0.32, 0.3], [x + 0.32, 0.3], [x + 0.2, 0.72], [x + 0.1, 0.84], [x - 0.1, 0.84], [x - 0.2, 0.72]], side(s, 0.82, 1.06));
            sweepZ(m, "spring", ngon(10, 0.14, 0, x, ay), side(s, 1.06, 1.14));
          });
          m.scope("equalizer beam", () => {
            for (const w of [-1, 1]) {
              const q: Ring = [[x + w * 0.2, 0.3], [x + w * 0.72, 0.2], [x + w * 0.72, 0.28], [x + w * 0.2, 0.44]];
              sweepZ(m, "bogie", q, side(s, 0.88, 1.08));
            }
          });
          m.scope("springs", () => {
            for (const w of [-0.6, 0.58]) coil(m, "spring", x + o * w, s * 0.99, 0.28, 0.75, 0.125, 2, 7);
          });
          m.scope("damper", () => m.rod("steel", [x + o * 0.24, 0.32, s * 1.12], [x + o * 0.44, 0.72, s * 1.12], 0.045, 6));
        }
        m.scope("leaf spring", () => {
          const leaves: ReadonlyArray<readonly [number, number, number]> = [[0.66, 0.48, 0.54], [0.5, 0.44, 0.48], [0.32, 0.4, 0.44]];
          for (const [w, y0, y1] of leaves) block(m, "spring", xc - w, xc + w, y0, y1, ...side(s, 1.08, 1.2));
          for (const o of [-1, 1]) {
            const x = xc + o * 0.72;
            for (const d of [-0.045, 0.045]) block(m, "bogie", x + d - 0.02, x + d + 0.02, 0.38, 0.84, ...side(s, 1.1, 1.18));
            for (const y of [0.42, 0.8]) sweepZ(m, "bogie", ngon(8, 0.065, 0, x, y), side(s, 0.98, 1.22));
          }
          // the bolster's bracket on the spring's buckle
          sweepZ(m, "bogie", [[xc - 0.1, 0.38], [xc + 0.1, 0.38], [xc + 0.2, 0.68], [xc + 0.2, 0.84], [xc - 0.2, 0.84], [xc - 0.2, 0.68]], side(s, 0.94, 1.24));
        });
      });
    m.scope("cross beams", () => {
      for (const x of [xc - 1.95, xc + 1.95]) block(m, "bogie", x - 0.05, x + 0.05, 0.72, 0.9, -0.84, 0.84);
      block(m, "bogie", xc - 0.3, xc + 0.3, 0.5, 0.88, -0.84, 0.84);
    });
  });
}

/** The transformer's box between the bogies, the air reservoirs, the step plates and ladders. */
export function underframe(m: MeshBuilder, soleY: number, l: Cd230Livery, reservoirX: number): void {
  m.scope("tank", () => {
    block(m, "tank", -0.08, 1.4, 0.44, soleY, -1.35, 1.35);
    for (const s of [-1, 1]) block(m, "tank", -0.11, 1.43, 0.78, 0.82, ...side(s, 1.34, 1.38));
  });
  m.scope("air reservoirs", () => {
    for (const z of [-0.5, 0.5]) {
      const r = ngon(8, 0.2, 0, z, 0.66);
      m.sweep("underframe", "x", r, -1.75, r, -0.15);
    }
    // the reservoirs across the frame behind the ploughs show their round ends on both sides
    for (const e of [-1, 1]) {
      const r = ngon(14, 0.265, 0, e * reservoirX, 0.56), cap = ngon(14, 0.16, 0, e * reservoirX, 0.56);
      m.sweep("reservoir", "z", r, -1.16, r, 1.16, false);
      for (const s of [-1, 1]) m.sweep("reservoir", "z", s > 0 ? r : cap, s > 0 ? 1.16 : -1.25, s > 0 ? cap : r, s > 0 ? 1.25 : -1.16);
    }
  });
  m.scope("steps", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const x0 = Math.min(e * 5.94, e * 6.38), x1 = Math.max(e * 5.94, e * 6.38);
        for (const y of [0.74, 0.45]) block(m, "tread", x0 + 0.01, x1 - 0.01, y - 0.02, y + 0.015, ...side(s, 1.24, 1.5));
        for (const x of [x0, x1 - 0.03]) block(m, "underframe", x, x + 0.03, 0.43, soleY + 0.02, ...side(s, 1.4, 1.45));
      }
  });
  m.scope("jacking plates", () => {
    // a hinged step plate over each bogie and the lifting bracket beside it
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const x0 = Math.min(e * 3.52, e * 4.32), x1 = Math.max(e * 3.52, e * 4.32), xb = e * 4.45;
        const q: Ring = s > 0 ? [[1.495, 0.93], [1.545, 0.86], [1.545, 0.89], [1.495, 0.99]] : [[-1.495, 0.93], [-1.495, 0.99], [-1.545, 0.89], [-1.545, 0.86]];
        m.sweep(l.frame, "x", q, x0, q, x1);
        const f: Ring = s > 0 ? [[1.495, 0.88], [1.545, 0.88], [1.52, 1.27], [1.495, 1.27]] : [[-1.495, 0.88], [-1.495, 1.27], [-1.52, 1.27], [-1.545, 0.88]];
        for (const d of [-0.05, 0.03]) m.sweep(l.frame, "x", f, xb + d, f, xb + d + 0.02);
      }
  });
}

// --- the roof -------------------------------------------------------------------------------

/** A round plan for a prism or a loft, wound the way they take it. */
const upright = (n: number, r: number, x: number, z: number): Ring => ngon(n, r, 0, x, z);
/** A ribbed post insulator from y0 to y1: a stack of skirts, each a cone. */
export function insulator(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r = 0.095, mat = "insulator"): void {
  const n = Math.max(3, Math.round((y1 - y0) / 0.075));
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    m.loft(mat, upright(8, r, x, z), y0 + i * h, upright(8, r * 0.5, x, z), y0 + (i + 1) * h, i === n - 1);
    m.cap(mat, upright(8, r, x, z), y0 + i * h, false);
  }
}

export const PANTO_X = 4.2;
const PANTO_INS = 0.8; // the insulators' distance from the pantograph's centre along the roof
const PANTO_BASE = 4.34; // the base frame's top, on its insulators
const PANTO_ARM = 1.3;
const PANTO_A = 0.3; // the pivots' distance from the pantograph's centre
/** The diamond pantograph: four arm pairs about two knees on a base frame over four insulators. */
export function pantograph(m: MeshBuilder, xc: number, roofY: number, raised: boolean): void {
  m.scope("insulators", () => {
    for (const d of [-PANTO_INS, PANTO_INS]) for (const z of [-0.5, 0.5]) insulator(m, xc + d, z, roofY - 0.02, PANTO_BASE - 0.09, 0.105);
  });
  if (raised) liftable(m, "pantograph", (mm, lift) => pantographAt(mm, xc, lift));
  else pantographAt(m, xc, 0);
}

/** The diamond pantograph at `lift`, 0 folded to 1 raised: every arm keeps its length. */
function pantographAt(m: MeshBuilder, xc: number, lift: number): void {
  const h = 0.16 + (RAIL_COLLECTOR_TOP - 0.05 - PANTO_BASE - 0.16) * lift; // raised: the strips' top at the contact wire
  const w = PANTO_A + Math.sqrt(PANTO_ARM * PANTO_ARM - (h / 2) * (h / 2) - 0.01);
  const top = PANTO_BASE + h;
  const inner = xc > 0 ? -1 : 1; // toward the roof's middle
  m.scope("base", () => {
    for (const z of [-0.42, 0.42]) block(m, "pantograph", xc - 0.95, xc + 0.95, PANTO_BASE - 0.09, PANTO_BASE - 0.01, z - 0.04, z + 0.04);
    for (const d of [-PANTO_INS, PANTO_INS]) block(m, "pantograph", xc + d - 0.05, xc + d + 0.05, PANTO_BASE - 0.1, PANTO_BASE - 0.02, -0.58, 0.58);
    for (const d of [-PANTO_A, PANTO_A]) m.rod("pantographArm", [xc + d, PANTO_BASE, -0.46], [xc + d, PANTO_BASE, 0.46], 0.045, 6);
    // the drive's cylinder, hung at the frame's inner end
    const x0 = xc + inner * 0.7, x1 = xc + inner * 1.6;
    tubeX(m, "drive", 0.085, Math.min(x0, x1), PANTO_BASE - 0.12, 0, Math.max(x0, x1), PANTO_BASE - 0.12, 0, 10);
  });
  m.scope("arms", () => {
    for (const k of [-1, 1])
      for (const s of [-1, 1]) {
        // the lower arm from the base pivot out to the knee, the upper arm back in to the head
        m.rod("pantograph", [xc + k * PANTO_A, PANTO_BASE, s * 0.42], [xc + k * w, PANTO_BASE + h / 2, s * 0.32], 0.034, 6);
        m.rod("pantographArm", [xc + k * w, PANTO_BASE + h / 2, s * 0.32], [xc + k * PANTO_A, top, s * 0.22], 0.02, 6);
      }
  });
  m.scope("knees", () => {
    for (const k of [-1, 1]) m.rod("pantographArm", [xc + k * w, PANTO_BASE + h / 2, -0.36], [xc + k * w, PANTO_BASE + h / 2, 0.36], 0.024, 6);
  });
  m.scope("head", () => {
    for (const d of [-0.15, 0.15]) {
      block(m, "carbon", xc + d - 0.03, xc + d + 0.03, top, top + 0.05, -0.6, 0.6);
      for (const s of [-1, 1]) {
        // the horns bow down past the strips' ends
        m.rod("pantographArm", [xc + d, top + 0.02, s * 0.58], [xc + d, top - 0.02, s * 0.76], 0.018, 5);
        m.rod("pantographArm", [xc + d, top - 0.02, s * 0.75], [xc + d, top - 0.14, s * 0.9], 0.018, 5);
      }
    }
    for (const z of [-0.22, 0.22]) block(m, "pantographArm", xc - PANTO_A, xc + PANTO_A, top - 0.03, top, z - 0.02, z + 0.02);
  });
}

/**
 * The high voltage gear between the pantographs, about x = `xc`: the main breaker lying on two
 * posts and a group of tall ribbed insulators on one base plate, and the bars to both pantographs.
 */
export function switchgear(m: MeshBuilder, xc: number, roofY: number): void {
  const y0 = roofY + 0.05, top = 4.56;
  m.scope("breaker", () => {
    m.scope("base plate", () => {
      const r: Ring = [[xc + 1.1, -0.35], [xc + 0.85, -0.6], [xc - 0.85, -0.6], [xc - 1.1, -0.35], [xc - 1.1, 0.35], [xc - 0.85, 0.6], [xc + 0.85, 0.6], [xc + 1.1, 0.35]];
      m.prism("roofPlate", r, roofY - 0.02, y0);
    });
    m.scope("posts", () => {
      const posts: ReadonlyArray<readonly [number, number, number]> = [[-0.8, 0.12, 0.09], [-0.18, 0.12, 0.09], [0.12, -0.32, 0.085], [0.42, 0.3, 0.085], [0.72, -0.1, 0.085], [-0.5, -0.38, 0.085]];
      for (const [dx, z, r] of posts) insulator(m, xc + dx, z, y0, z === 0.12 ? top - 0.08 : top, r);
      for (const [dx, z] of [[0.12, -0.32], [0.42, 0.3], [0.72, -0.1], [-0.5, -0.38]] as const) m.prism("steel", upright(6, 0.05, xc + dx, z), top - 0.005, top + 0.05);
    });
    m.scope("chamber", () => {
      tubeX(m, "insulator", 0.095, xc - 0.72, top, 0.12, xc - 0.26, top, 0.12, 10);
      for (const [a, b] of [[-1.0, -0.72], [-0.26, 0.0]] as const) tubeX(m, "ceramic", 0.075, xc + a, top, 0.12, xc + b, top, 0.12, 8);
    });
    m.scope("current transformer", () => m.prism("olive", upright(10, 0.17, xc - 0.12, -0.12), y0 - 0.01, y0 + 0.22));
  });
  m.scope("busbars", () => {
    const y = top + 0.02;
    m.rod("busbar", [xc, y - 0.02, 0.12], [xc + 0.42, y + 0.02, 0.3], 0.016, 5);
    m.rod("busbar", [xc + 0.42, y + 0.02, 0.3], [xc + 0.72, y + 0.02, -0.1], 0.016, 5);
    m.rod("busbar", [xc + 0.12, y + 0.02, -0.32], [xc - 0.5, y + 0.02, -0.38], 0.016, 5);
    // out to the pantographs' base frames
    const outer = PANTO_X - PANTO_INS;
    for (const [x, z, e] of [[xc + 0.72, -0.1, 1], [xc - 0.5, -0.38, -1]] as const) {
      const bend = x + e * 0.35;
      m.rod("busbar", [x, y + 0.02, z], [bend, PANTO_BASE + 0.03, z - 0.1], 0.016, 5);
      m.rod("busbar", [bend, PANTO_BASE + 0.03, z - 0.1], [e * outer, PANTO_BASE - 0.05, -0.42], 0.016, 5);
    }
  });
}

/** An arc of (x, y) points turned into a (z, y) section, for the headlight housings. */
export const domeSection = (hw: number, y0: number, y1: number, n = 6): Ring => arc(0, y0, 1, 0, Math.PI, n).map((p): [number, number] => [p[0] * hw, y0 + (p[1] - y0) * (y1 - y0)]);
export { rect };
