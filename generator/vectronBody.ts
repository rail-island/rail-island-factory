// The Siemens Vectron between its cab ends (vectron.ts; docs/models/vectron.md): the smooth sides
// over the deep grey frame, the cab doors, the raised cab roofs, the leaning roof fairings with their
// louvres that differ from side to side, the roof equipment with the four single-arm pantographs, the
// bogies with their slanted yaw dampers and the boxes between them.
//
// Cab 1 is at +X. Seen from the side with cab 1 on the left (-z) each fairing starts with a pair of
// louvres at both ends; on the other side one stands at cab 1 and one a panel away from cab 2.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./cabNose.ts";
import { edgeAt } from "./seriesCab.ts";
import { insulator, singleArm, sweepZ } from "./czElectricKit.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { EAVE, HW, SEAM, SECTION } from "./vectronFace.ts";

/** The frame's lower edge between the cabs, its lower lip under them and the paint's lower edge. */
export const SILL = 1.05;
export const LIP = 0.85;
export const FRAME_TOP = 1.486;
/** The frame's top under the cab module, just below the module's foot. */
const FOOT_TOP = 1.392;
/** The cab door, its window, and the cab roof's rear end at the eave. */
export const DOOR: readonly [number, number] = [6.28, 6.92];
const CAB_ROOF = 5.76;
const LEAN = 0.55;
/** The roof deck between the fairings. */
const DECK = 3.7;

/** A side paint area below an edge over |x| (the same table the cab end takes), base first. */
export interface SideArea {
  mat: string;
  edge: readonly Pt[];
}

const face = (m: MeshBuilder, mat: string, sd: number, pts: readonly Pt[], proud: number): void => {
  const p = pts.map(([x, y]): Vec3 => [x, y, sd * (HW + proud)]);
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) tris.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, tris, [0, 0, sd]);
};
/** The x span a..b (|x|) at end e. */
const ahead = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const rect = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const rounded = ([x0, x1]: [number, number], y0: number, y1: number, r: number): Pt[] => {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180], [x1 - r, y0 + r, 270]] as const)
    for (const k of [0, 45, 90]) { const a = ((a0 + k) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
};

/** Lettering or an emblem on a side: triangles in the reader's [u, y], u from the middle to the reader's right. */
export interface SideMark {
  name: string;
  mat: string;
  tris: ReadonlyArray<readonly [number, number]>;
  /** Its layer over the paint (0 unless it lies on another mark). */
  layer?: number;
  /** Only on this side; both when left out. */
  side?: 1 | -1;
}

/** Draws a mark on side `sd` (+1 the +z side, whose reader's right is +x). */
export function sideMark(m: MeshBuilder, k: SideMark, sd: number): void {
  m.scope(k.name, () => m.facets(k.mat, k.tris.map(([u, y]): Vec3 => [sd * u, y, sd * (HW + 0.003 + 0.003 * (k.layer ?? 0))]), [0, 0, sd]));
}

/** The painted walls between the seams: each area's exact share of the side, nothing laid over another. */
function walls(m: MeshBuilder, base: string, areas: readonly SideArea[], frame: string): void {
  // the columns: the seams and every kink of every edge
  const xs = new Set<number>([-SEAM, SEAM]);
  for (const a of areas) for (const [x] of a.edge) if (x < SEAM) { xs.add(x); xs.add(-x); }
  const cols = [...xs].sort((a, b) => a - b);
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right" : "left", () => {
      m.scope("frame", () => {
        face(m, frame, sd, rect(-SEAM, SEAM, SILL, FRAME_TOP), 0);
        for (const e of [-1, 1]) face(m, frame, sd, [[e * SEAM, SILL], [e * 6.85, SILL], [e * 7.3, LIP], [e * SEAM, LIP]], 0);
      });
      const levels = [() => FRAME_TOP, ...[...areas].reverse().map((a) => (x: number) => Math.min(EAVE, Math.max(FRAME_TOP, edgeAt(a.edge, Math.abs(x))))), () => EAVE];
      const mats = [...[...areas].reverse().map((a) => a.mat), base];
      mats.forEach((mat, k) =>
        m.scope(`area ${k + 1}`, () => {
          for (let i = 0; i + 1 < cols.length; i++) {
            const [a, b] = [cols[i]!, cols[i + 1]!];
            const q: Pt[] = [[a, levels[k]!(a)], [b, levels[k]!(b)], [b, levels[k + 1]!(b)], [a, levels[k + 1]!(a)]];
            if (q[2]![1] - q[1]![1] > 1e-6 || q[3]![1] - q[0]![1] > 1e-6) face(m, mat, sd, q, 0);
          }
        }));
    });
}

/** Walls and end caps between two cross-sections given as point rings, the first toward -x. */
function between(m: MeshBuilder, mat: string, a: readonly Vec3[], b: readonly Vec3[], capA: boolean, capB: boolean): void {
  for (let i = 0; i + 1 < a.length; i++) {
    const [p, q, r, s] = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!];
    const n: Vec3 = [0, Math.abs(p[2] - q[2]) + 1e-3, ((p[2] + q[2]) / 2) * Math.abs(p[1] - q[1])];
    m.facets(mat, [p, q, r, p, r, s], n);
  }
  const fan = (ring: readonly Vec3[], n: Vec3) => {
    const t: Vec3[] = [];
    for (let i = 1; i + 1 < ring.length; i++) t.push(ring[0]!, ring[i]!, ring[i + 1]!);
    m.facets(mat, t, n);
  };
  if (capA) fan(a, [-1, 0.2, 0]);
  if (capB) fan(b, [1, 0.2, 0]);
}

/** The fairing's plane: its half width at height y. */
const FAIR: readonly Pt[] = [[3.28, 1.54], [3.345, 1.54], [DECK, 1.2]];
const fairZ = (y: number) => edgeAt(FAIR, y);

function roofs(m: MeshBuilder, cab: string, fairing: string, dome: string): void {
  const half = SECTION.filter(([, y]) => y >= EAVE - 1e-9);
  const ring: Pt[] = [...half.map(([z, y]): Pt => [z, y]), ...[...half].reverse().map(([z, y]): Pt => [-z, y])];
  for (const e of [-1, 1])
    m.scope(e > 0 ? "cab roof front" : "cab roof rear", () => {
      const at = (x: (y: number) => number) => ring.map(([z, y]): Vec3 => [e * x(y), y, z]);
      const inner = at((y) => CAB_ROOF + LEAN * (y - EAVE)), outer = at(() => SEAM);
      // the slopes in the cab's colour, the crown between the kinks in the dome's
      const k = half.findIndex(([, y]) => y >= 3.9 - 1e-9);
      const n = ring.length;
      const part = (i0: number, i1: number) => [inner.slice(i0, i1 + 1), outer.slice(i0, i1 + 1)] as const;
      for (const [i0, i1, mat] of [[0, k, cab], [k, n - 1 - k, dome], [n - 1 - k, n - 1, cab]] as const) {
        const [a, b] = part(i0, i1);
        between(m, mat, a, b, false, false);
      }
      const t: Vec3[] = [];
      for (let i = 1; i + 1 < n; i++) t.push(inner[0]!, inner[i]!, inner[i + 1]!);
      m.facets(cab, t, [-e, 0.3, 0]);
      m.scope("seams", () => {
        for (const s of [-1, 1]) block(m, "seam", ...ahead(e, CAB_ROOF + 0.02, SEAM - 0.01), EAVE - 0.012, EAVE + 0.012, ...side(s, HW - 0.02, HW + 0.006));
      });
    });
  m.scope("fairings", () => {
    const end = (y: number) => CAB_ROOF - 0.02 + LEAN * (y - EAVE);
    const r: Pt[] = [[FAIR[0]![1], FAIR[0]![0]], [FAIR[1]![1], FAIR[1]![0]], [FAIR[2]![1], FAIR[2]![0]], [-FAIR[2]![1], FAIR[2]![0]], [-FAIR[1]![1], FAIR[1]![0]], [-FAIR[0]![1], FAIR[0]![0]]];
    const at = (s: number) => r.map(([z, y]): Vec3 => [s * end(y), y, z]);
    between(m, fairing, at(-1), at(1), true, true);
    for (const s of [-1, 1]) {
      // the overhang's underside
      m.facets(fairing, [[-end(3.28), 3.28, s * 1.5], [end(3.28), 3.28, s * 1.5], [end(3.28), 3.28, s * 1.54], [-end(3.28), 3.28, s * 1.5], [end(3.28), 3.28, s * 1.54], [-end(3.28), 3.28, s * 1.54]], [0, -1, 0]);
      const on = (x: number, y: number, d: number): Vec3 => {
        const z = fairZ(y), l = Math.hypot(DECK - 3.345, 0.34);
        return [x, y + (d * 0.34) / l, s * (z + (d * (DECK - 3.345)) / l)];
      };
      const n: Vec3 = [0, 0.7, s];
      const quad = (mat: string, x0: number, x1: number, y0: number, y1: number, d: number, k = 0) =>
        m.facets(mat, [on(x0, y0, d), on(x1, y0, d), on(x1 + k, y1, d), on(x0, y0, d), on(x1 + k, y1, d), on(x0 + k, y1, d)], n);
      m.scope(s > 0 ? "right" : "left", () => {
        // the dark bolted flange along the foot
        m.scope("flange", () => {
          face(m, "flange", s, rect(-end(3.283), end(3.283), 3.284, 3.342), 0.04);
          for (let i = 0; i < 15; i++) face(m, "bolt", s, rect(-5.25 + i * 0.75 - 0.025, -5.25 + i * 0.75 + 0.025, 3.296, 3.33), 0.043);
        });
        // the panel joints
        for (const x of s < 0 ? [1.24, -2.43] : [1.9, -1.7]) m.scope("joint", () => quad("seam", x - 0.012, x + 0.012, 3.35, DECK - 0.004, 0.004));
        const louvres = s < 0 ? [[4.62, 5.62], [3.52, 4.52], [-4.52, -3.52], [-5.62, -4.62]] : [[4.55, 5.62], [-4.35, -3.1]];
        for (const [x0, x1] of louvres)
          m.scope("louvre", () => {
            quad("fairFrame", x0!, x1!, 3.375, 3.685, 0.006);
            quad("louvre", x0! + 0.05, x1! - 0.05, 3.41, 3.655, 0.01);
            const c = 9;
            for (let i = 0; i < c; i++) { const x = x0! + 0.05 + ((x1! - x0! - 0.1) * (i + 0.5)) / c; quad("slat", x - 0.016, x + 0.016, 3.41, 3.655, 0.014); }
          });
      });
    }
  });
}

/** The cab doors, their rails, steps and what stands beside them, on both sides and both ends. */
function doors(m: MeshBuilder, numbers: string): void {
  for (const sd of [-1, 1])
    for (const e of [-1, 1])
      m.scope(`${sd > 0 ? "right" : "left"} ${e > 0 ? "cab 1" : "cab 2"}`, () => {
        const X = (a: number, b: number) => ahead(e, a, b);
        const flat = (mat: string, x0: number, x1: number, y0: number, y1: number, d: number) => face(m, mat, sd, rect(...X(x0, x1), y0, y1), d);
        const [d0, d1] = DOOR;
        m.scope("seam", () => {
          flat("seam", SEAM - 0.012, SEAM + 0.006, FRAME_TOP, EAVE, 0.003);
          for (const q of [[d0, d1, 1.6, 1.622], [d0, d1, 3.283, 3.305], [d0, d0 + 0.022, 1.622, 3.283], [d1 - 0.022, d1, 1.622, 3.283]] as const) flat("seam", q[0], q[1], q[2], q[3], 0.004);
        });
        m.scope("window", () => {
          face(m, "screenBlack", sd, rounded(X(6.35, 6.85), 2.53, 3.21, 0.09), 0.006);
          face(m, "glass", sd, rounded(X(6.395, 6.805), 2.575, 3.165, 0.06), 0.009);
        });
        m.scope("handle", () => block(m, "steel", ...X(6.84, 6.875), 1.72, 1.98, ...side(sd, HW, HW + 0.03)));
        m.scope("handrails", () => {
          for (const x of [d0 - 0.06, d1 + 0.06]) {
            const z = sd * (HW + 0.03);
            m.rod("handrail", [e * x, 1.27, z], [e * x, 2.92, z], 0.015, 6);
            for (const y of [1.25, 2.9]) block(m, "handrail", e * x - 0.02, e * x + 0.02, y, y + 0.05, ...side(sd, HW, HW + 0.035));
          }
        });
        m.scope("steps", () => {
          flat("recess", 6.43, 6.78, 1.18, 1.37, 0.003);
          block(m, "tread", ...X(6.45, 6.76), 1.185, 1.205, ...side(sd, HW + 0.004, HW + 0.03));
          for (const x of [6.43, 6.74]) block(m, "frame", ...X(x, x + 0.04), 0.55, 1.04, ...side(sd, HW - 0.09, HW - 0.03));
          for (const y of [0.56, 0.88]) block(m, "tread", ...X(6.471, 6.739), y, y + 0.03, ...side(sd, HW - 0.2, HW - 0.02));
        });
        m.scope("fittings", () => {
          face(m, "recess", sd, rounded(X(7.17, 7.45), 1.25, 1.39, 0.065), 0.003);
          face(m, "steel", sd, rounded(X(7.26, 7.38), 1.27, 1.37, 0.045), 0.006);
          m.sweep("steel", "z", ngon(8, 0.085, 0, e * 5.97, 3.03), sd * (HW - 0.01), ngon(8, 0.05, 0, e * 5.97, 3.05), sd * (HW + 0.04));
          // the cab's number beside the door
          sideMark(m, { name: "cab number", mat: numbers, tris: strokeText(e > 0 ? "1" : "2", sd * e * 7.12 - 0.04, 1.62, 0.13, 0.08, 0.02, false, 0.018) }, sd);
        });
      });
  m.scope("frame fittings", () => {
    for (const sd of [-1, 1])
      for (const x of [2.55, 1.75, -1.75, -2.55]) face(m, "recess", sd, ngon(8, 0.075, Math.PI / 8, x, 1.3) as Pt[], 0.003);
  });
}

/** A two-axle bogie: discs, axle boxes on trailing arms, thick primary springs, the swan-neck frame and the slanted yaw damper. */
function bogie(m: MeshBuilder, e: number): void {
  const xc = e * 4.75, R = 0.625, N = 20, ay = R * Math.cos(Math.PI / N);
  m.bogie(() => {
    for (const dx of [-1.5, 1.5])
      m.scope("wheelset", () => {
        const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
        m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
          sweepZ(m, "wheel", ngon(12, R * 0.82, 0, x, ay), side(s, 0.795, 0.82));
          sweepZ(m, "wheelDisc", ngon(8, R * 0.5, 0, x, ay), side(s, 0.815, 0.835));
        }
      });
    for (const dx of [-1.5, 1.5]) {
      const x = xc + dx, inb = -Math.sign(dx);
      for (const s of [-1, 1])
        m.scope("axle box", () => {
          sweepZ(m, "bogie", ngon(8, 0.2, Math.PI / 8, x, ay), side(s, 0.84, 1.08));
          sweepZ(m, "axleCap", ngon(8, 0.125, 0, x, ay), side(s, 1.07, 1.14));
          // the arm that guides the box from the frame
          const arm: Ring = inb > 0 ? [[x + 0.1, ay - 0.1], [x + 0.62, ay - 0.06], [x + 0.62, ay + 0.1], [x + 0.1, ay + 0.12]] : [[x - 0.62, ay - 0.06], [x - 0.1, ay - 0.1], [x - 0.1, ay + 0.12], [x - 0.62, ay + 0.1]];
          sweepZ(m, "bogie", arm, side(s, 0.88, 1.0));
          for (const d of [-0.27, 0.27]) {
            m.prism("spring", ngon(8, 0.095, 0, x + d, s * 0.97), ay + 0.02, ay + 0.36);
            // the outboard spring's foot stands clear of the guiding arm: its seat closes it below
            if (d * dx > 0) block(m, "bogie", x + d - 0.1, x + d + 0.1, ay - 0.02, ay + 0.03, ...side(s, 0.87, 1.07));
          }
        });
    }
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const half: Pt[] = [[2.02, 0.97], [1.2, 0.97], [0.8, 0.8], [0.62, 0.42]];
        const top: Ring = [[-2.02, 1.03], [-1.1, 1.03], [-0.6, 0.98], [0.6, 0.98], [1.1, 1.03], [2.02, 1.03]].map(([u, v]) => [xc + u!, v!]);
        const bottom: Ring = [[-half[0]![0], half[0]![1]], [-half[1]![0], half[1]![1]], [-half[3]![0], half[3]![1]], [half[3]![0], half[3]![1]], [half[1]![0], half[1]![1]], [half[0]![0], half[0]![1]]].map(([u, v]) => [xc + u!, v!]);
        for (let i = 0; i + 1 < top.length; i++)
          sweepZ(m, "bogie", [bottom[i]!, bottom[i + 1]!, top[i + 1]!, top[i]!], side(s, 0.9, 1.04));
        for (const d of [-0.2, 0.2]) m.prism("spring", ngon(8, 0.12, 0, xc + d, s * 1.2), 0.62, 1.05);
        block(m, "bogie", xc - 0.42, xc + 0.42, 0.52, 0.62, ...side(s, 1.0, 1.34));
      }
      for (const x of [-0.5, 0.5]) block(m, "bogie", xc + x - 0.1, xc + x + 0.1, 0.55, 0.85, -0.91, 0.91);
      for (const x of [-0.95, 0.95]) { const g = ngon(10, 0.26, 0, xc + x, ay); m.sweep("bogie", "z", g, -0.6, g, 0.6); }
    });
    m.scope("dampers", () => {
      for (const s of [-1, 1]) {
        const z = s * 1.32;
        // the yaw damper lies from the bogie's middle up to its bracket on the frame, away from the cab
        m.rod("damper", [xc - e * 0.05, 0.74, z], [xc - e * 0.72, 0.79, z], 0.07, 8);
        m.rod("steel", [xc - e * 0.72, 0.79, z], [xc - e * 0.95, 0.81, z], 0.035, 6);
        m.rod("damper", [xc + e * 0.52, 0.45, z], [xc + e * 0.52, 0.98, z], 0.055, 8);
      }
    });
  });
}

function running(m: MeshBuilder): void {
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e)); });
  m.scope("equipment", () => {
    // the transformer's tank low in the middle, the grey apparatus boxes either side of the pumps
    block(m, "underframe", -2.2, 2.2, 0.42, SILL - 0.01, -1.12, 1.12);
    for (const s of [-1, 1]) {
      for (const [x0, x1] of [[0.75, 1.75], [-1.95, -0.95]] as const) block(m, "apparatus", x0!, x1!, 0.5, 1.04, ...side(s, 1.13, 1.42));
      for (const [x0, x1] of [[0.75, 1.75], [-1.95, -0.95]] as const)
        for (const k of [0.3, 0.7]) {
          const x = x0 + (x1 - x0) * k, z = s * 1.423;
          m.facets("hazard", [[x - 0.045, 0.74, z], [x + 0.045, 0.74, z], [x, 0.82, z]], [0, 0, s]);
        }
      const pump = ngon(10, 0.17, 0, 0.1, 0.76);
      sweepZ(m, "damper", pump, side(s, 1.13, 1.4));
      block(m, "bogie", -0.6, -0.2, 0.55, 0.95, ...side(s, 1.13, 1.36));
    }
    // the brackets that carry the yaw dampers on the frame
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const x = e * (4.75 - 0.95);
      sweepZ(m, "frame", e > 0 ? [[x - 0.09, 0.72], [x + 0.05, 0.72], [x + 0.14, 1.049], [x - 0.22, 1.049]] : [[x - 0.05, 0.72], [x + 0.09, 0.72], [x + 0.22, 1.049], [x - 0.14, 1.049]], side(s, 1.36, 1.44));
    }
  });
}

/** The outer pantographs (the AC pair, their knees over the cabs) and the inner ones (the DC pair, their knees toward the middle). */
export const OUTER = { x: 5.75, lower: 1.75, upper: 1.72 } as const;
export const INNER = { x: 3.3, lower: 1.5, upper: 1.45 } as const;

function roofEquipment(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1]) {
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        singleArm(m, { xc: e * OUTER.x, roofY: DECK, baseY: 4.04, h: -e, raised: e < 0, lower: OUTER.lower, upper: OUTER.upper });
        // the red carrier beams the collector stands on
        for (const z of [-0.45, 0.45]) block(m, "roofRed", e * OUTER.x - 0.6, e * OUTER.x + 0.6, 4.0, 4.039, z - 0.05, z + 0.05);
      });
    }
  });
  m.scope("dc pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front" : "rear", () => {
        singleArm(m, { xc: e * INNER.x, roofY: DECK, baseY: 3.95, h: e, raised: false, lower: INNER.lower, upper: INNER.upper });
        for (const z of [-0.45, 0.45]) block(m, "roofRed", e * INNER.x - 0.6, e * INNER.x + 0.6, 3.9, 3.949, z - 0.05, z + 0.05);
      });
  });
  m.scope("high voltage line", () => {
    // the busbar on its insulators across the middle, the main switch and the voltage transformers beside it
    for (const x of [-1.7, -0.75, 0.75, 1.7]) insulator(m, x, 0.32, DECK - 0.005, 4.02);
    m.rod("busbar", [-2.5, 4.04, 0.32], [2.5, 4.04, 0.32], 0.025, 6);
    for (const [x, z] of [[1.2, -0.4], [-1.2, -0.4]] as const) { insulator(m, x, z, DECK - 0.005, 4.06); }
    block(m, "roofGear", -1.35, 1.35, 4.05, 4.1, -0.44, -0.36);
    m.scope("main switch", () => { block(m, "roofGear", -0.45, 0.45, DECK + 0.002, 3.92, -0.3, 0.1); block(m, "roofGear", 0.95, 1.45, DECK + 0.002, 3.85, -0.15, 0.2); });
    m.scope("cable drum", () => { const r = ngon(12, 0.15, 0, -0.95, 3.86); m.sweep("roofGear", "z", r, -0.8, r, -0.66); });
  });
  m.scope("aerials", () => { for (const e of [-1, 1]) m.prism("roofGear", ngon(6, 0.045, 0, e * 7.95, 0), 3.98, 4.08); });
}

/** Everything between the cab ends. */
export function vectronBody(m: MeshBuilder, p: { base: string; areas: readonly SideArea[]; cabRoof: string; dome: string; fairing: string; numbers: string }): void {
  m.scope("body", () => {
    m.scope("sides", () => walls(m, p.base, p.areas, "frame"));
    m.scope("roof", () => roofs(m, p.cabRoof, p.fairing, p.dome));
    m.scope("underframe", () => {
      m.facets("underframe", [[-6.85, SILL, -HW], [6.85, SILL, -HW], [6.85, SILL, HW], [-6.85, SILL, -HW], [6.85, SILL, HW], [-6.85, SILL, HW]], [0, -1, 0]);
      for (const e of [-1, 1]) {
        m.facets("frame", [[e * 6.85, SILL, -HW], [e * 7.3, LIP, -HW], [e * 7.3, LIP, HW], [e * 6.85, SILL, -HW], [e * 7.3, LIP, HW], [e * 6.85, SILL, HW]], [-e, -1, 0]);
        m.facets("underframe", [[e * 7.3, LIP, -HW], [e * SEAM, LIP, -HW], [e * SEAM, LIP, HW], [e * 7.3, LIP, -HW], [e * SEAM, LIP, HW], [e * 7.3, LIP, HW]], [0, -1, 0]);
        // the frame under the cab module, a little inside the module's sides
        block(m, "frame", ...ahead(e, SEAM - 0.05, 8.28), LIP + 0.004, FOOT_TOP, -HW + 0.006, HW - 0.006);
      }
    });
  });
  m.scope("doors", () => doors(m, p.numbers));
  running(m);
  m.scope("roof equipment", () => roofEquipment(m));
}
