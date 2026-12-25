// The frame, buffer beams, plough and running gear of the "Bardotka" (cd749.ts). Measured as
// cd749Body.ts, whose frame of reference this uses; the bogie on photo-bogie-ckd-t4781011.jpg, the
// bogie of T 478.1011 square on (297 px/m on its frame, the axles 2.4 m apart): a deep plate whose
// belly hangs 0.35 m over the rail between two arms, the axle boxes in cast guides under them.
//
// 749 107 hangs its body on that bogie by swing links between brackets; 749 264 and 749 121 stand on
// rubber stacks over the same plates.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { coil } from "./cd163.ts";
import { FOOT, type BardotkaLivery } from "./cd749Body.ts";
import { quadTris } from "./cd750Body.ts";
import { along, block, extrude, lerpTable, plate, rect, side } from "./dieselParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

export const PIVOT = 4.5;
export const OVER_BUFFERS = 8.25;
/** The buffer beam's front, flat to |z| 1.1, its corners back to the sides at 7.3; the frame's half width. */
const BEAM = 7.65;
const HALF = 1.5;
const CORNER: readonly [number, number] = [1.1, 7.3];
const SILL = 1.3;
const DEEP = 0.955;
/** The deep part's rear edge. */
const REAR = 7.1;

/** The frame: a 0.38 m sill along the body, 0.73 m deep round each end, a tapering bracket behind it. */
export function frame(m: MeshBuilder, l: BardotkaLivery): void {
  const [cz, cx] = CORNER;
  const plan: Ring = [[BEAM, -cz], [cx, -HALF], [-cx, -HALF], [-BEAM, -cz], [-BEAM, cz], [-cx, HALF], [cx, HALF], [BEAM, cz]];
  m.scope("sill", () => {
    m.prism(l.frame, plan, SILL, FOOT, false);
    m.cap(l.frame, plan, FOOT, true);
    m.cap("underframe", plan, SILL, false);
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const at = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
      m.facets(l.frame, quadTris(at(BEAM, DEEP, -cz), at(BEAM, DEEP, cz), at(BEAM, SILL, cz), at(BEAM, SILL, -cz)), [e, 0, 0]);
      for (const s of [1, -1]) {
        m.facets(l.frame, quadTris(at(BEAM, DEEP, s * cz), at(cx, DEEP, s * HALF), at(cx, SILL, s * HALF), at(BEAM, SILL, s * cz)), [e, 0, s]);
        m.facets(l.frame, quadTris(at(cx, DEEP, s * HALF), at(REAR, DEEP, s * HALF), at(REAR, SILL, s * HALF), at(cx, SILL, s * HALF)), [0, 0, s]);
      }
      const foot: Ring = [[BEAM, -cz], [cx, -HALF], [REAR, -HALF], [REAR, HALF], [cx, HALF], [BEAM, cz]];
      m.cap("underframe", foot.map(([x, z]): [number, number] => [e * x, e * z]), DEEP, false);
      m.facets("underframe", quadTris(at(REAR, DEEP, -HALF), at(REAR, DEEP, HALF), at(REAR, SILL, HALF), at(REAR, SILL, -HALF)), [-e, 0, 0]);
      m.scope("brackets", () => {
        for (const s of [1, -1]) {
          const q: Ring = [[e * 6.5, SILL], [e * 6.69, 0.65], [e * 7.05, 0.65], [e * REAR, SILL]];
          extrude(m, l.frame, "z", q, side(s, HALF - 0.11, HALF - 0.012));
          block(m, l.gear, ...along(e, 6.72, 6.94), 0.88, 1.13, ...side(s, HALF - 0.02, HALF + 0.02));
        }
      });
    });
  m.scope("fittings", () => fittings(m, l));
}

/** On the frame's sides: the round pivot covers, the step niches with their grab irons, the ladders, the painted number. */
function fittings(m: MeshBuilder, l: BardotkaLivery): void {
  for (const s of [1, -1]) {
    const z = (d0: number, d1: number) => side(s, HALF + d0, HALF + d1);
    for (const e of [1, -1]) {
      m.scope("pivot cover", () => extrude(m, l.frame, "z", ngon(16, 0.115, 0, e * PIVOT, 1.49), z(-0.01, 0.045)));
      m.scope("step niche", () => {
        block(m, "gap", ...along(e, 5.975, 6.335), 1.385, 1.55, ...z(-0.02, 0.004));
        block(m, "tread", ...along(e, 5.98, 6.33), 1.362, 1.386, ...z(-0.02, 0.012));
        for (const x of [5.85, 6.46]) m.rod("bufferGrey", [e * x, 1.36, s * (HALF + 0.03)], [e * x, 1.63, s * (HALF + 0.03)], 0.014, 5);
      });
      m.scope("ladder", () => {
        for (const x of [5.875, 6.45]) block(m, l.gear, ...along(e, x - 0.03, x + 0.03), 0.54, SILL + 0.01, ...z(-0.07, -0.015));
        for (const y of [0.545, 0.96]) block(m, "tread", ...along(e, 5.9, 6.425), y, y + 0.03, ...z(-0.19, -0.018));
      });
    }
    const t = l.frameText;
    if (t)
      m.scope("frame lettering", () => {
        const w = 0.042, gap = 0.017, tw = strokeWidth(t, w, gap), xc = s * 2.0;
        m.facets("white", strokeText(t, s > 0 ? xc - tw / 2 : xc + tw / 2, 1.44, 0.11, w, gap, s < 0).map(([x, v]): Vec3 => [x, v, s * (HALF + 0.004)]), [0, 0, s]);
      });
    // the two boxed notes by the pivot of cab 2
    m.scope("notes", () => {
      for (const y of [1.39, 1.505]) for (const d of [0, 1]) m.facets(d === 0 ? "white" : l.frame, rectAt(3.02 + 0.012 * d, y + 0.012 * d, 3.3 - 0.012 * d, y + 0.095 - 0.012 * d, s * (HALF + 0.004 + 0.003 * d)), [0, 0, s]);
    });
  }
}

const rectAt = (x0: number, y0: number, x1: number, y1: number, z: number): Vec3[] => quadTris([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);

/** One lamp each side of the number plate: a clear lens with the red lamp's paler core. */
export function beamFace(m: MeshBuilder, e: number, l: BardotkaLivery): void {
  m.scope("lamps", () => {
    for (const z of [-0.82, 0.82]) {
      const disc = (mat: string, r: number, n: number, d0: number, d1: number) => extrude(m, mat, "x", ngon(n, r, 0, z, 1.475), along(e, BEAM + d0, BEAM + d1));
      m.scope("head lamp", () => {
        m.scope("rim", () => disc("rim", 0.108, 16, -0.01, 0.04));
        m.scope("lens", () => disc("lampHead", 0.088, 16, 0.04, 0.05));
      });
      m.scope("tail lamp", () => disc("lampTail", 0.04, 10, 0.05, 0.056));
    }
  });
  m.scope("number plate", () => {
    const at = (u: number, v: number, d: number): Vec3 => [e * (BEAM + d), v, -e * u];
    extrude(m, "white", "x", rect(-0.452, 1.378, 0.452, 1.578), along(e, BEAM - 0.01, BEAM + 0.02));
    m.facets("plate", quadTris(at(-0.438, 1.392, 0.024), at(0.438, 1.392, 0.024), at(0.438, 1.564, 0.024), at(-0.438, 1.564, 0.024)), [e, 0, 0]);
    const w = 0.072, gap = 0.024, tw = strokeWidth(l.number, w, gap);
    m.facets("white", strokeText(l.number, -tw / 2, 1.412, 0.132, w, gap, false).map(([u, v]) => at(u, v, 0.028)), [e, 0, 0]);
  });
  m.scope("bars", () => {
    for (const s of [1, -1]) {
      m.rod(l.bars, [e * 7.7, 1.63, s * 0.11], [e * 7.7, 1.63, s * 1.0], 0.012, 5);
      m.rod(l.bars, [e * 7.7, 1.63, s * 1.0], [e * 7.7, 1.33, s * 1.03], 0.012, 5);
    }
    // the ridge across the beam under the lamps
    block(m, l.frame, ...along(e, BEAM - 0.01, BEAM + 0.014), 1.318, 1.334, -1.07, 1.07);
  });
}

/** The plough, the rectangular buffers, the coupling and the hoses at end e. */
export function lowerEnd(m: MeshBuilder, e: number, l: BardotkaLivery): void {
  plough(m, e, l);
  for (const z of [-0.892, 0.892])
    m.scope(z * e < 0 ? "left buffer" : "right buffer", () => {
      const y = 1.1;
      extrude(m, "gearDark", "x", rect(z - 0.17, y - 0.17, z + 0.17, y + 0.17), along(e, BEAM, BEAM + 0.05));
      extrude(m, "gearDark", "x", ngon(12, 0.12, 0, z, y), along(e, BEAM + 0.05, OVER_BUFFERS - 0.05));
      const [a, b, k] = [0.338, 0.186, 0.05];
      m.scope("head", () => extrude(m, "bufferGrey", "x", [[z - a + k, y - b], [z + a - k, y - b], [z + a, y - b + k], [z + a, y + b - k], [z + a - k, y + b], [z - a + k, y + b], [z - a, y + b - k], [z - a, y - b + k]], along(e, OVER_BUFFERS - 0.05, OVER_BUFFERS)));
    });
  m.scope("coupling", () => {
    block(m, "gearDark", ...along(e, BEAM, BEAM + 0.06), 1.0, 1.28, -0.17, 0.17);
    block(m, "steel", ...along(e, BEAM + 0.06, BEAM + 0.34), 1.08, 1.18, -0.04, 0.04);
    block(m, "steel", ...along(e, BEAM + 0.27, BEAM + 0.34), 1.18, 1.25, -0.04, 0.04);
    for (const z of [-0.085, 0.085]) m.rod("gearDark", [e * (BEAM + 0.25), 1.13, z], [e * (BEAM + 0.22), 0.68, z * 0.6], 0.024, 6);
    m.rod("gearDark", [e * (BEAM + 0.22), 0.68, -0.11], [e * (BEAM + 0.22), 0.68, 0.11], 0.042, 6);
  });
  m.scope("hoses", () => {
    const hose = (cock: string, z: number, z1: number) => {
      const p: Vec3[] = [[e * (BEAM + 0.02), 1.2, z], [e * (BEAM + 0.14), 1.17, z], [e * (BEAM + 0.2), 0.86, z1], [e * (BEAM + 0.13), 0.62, (z + z1) / 2]];
      for (let i = 1; i < p.length; i++) m.rod(i === 1 ? cock : "rubber", p[i - 1]!, p[i]!, i === 1 ? 0.04 : 0.028, 6);
      m.rod(cock, [e * (BEAM + 0.11), 1.19, z], [e * (BEAM + 0.13), 1.32, z], 0.016, 4);
    };
    // the main pipe's yellow cock and the brake pipe's red one to the right of the coupling, a heating hose to its left
    hose("hose", -e * 0.32, -e * 0.4);
    hose("tread", -e * 0.45, -e * 0.55);
    hose("gearDark", e * 0.4, e * 0.32);
  });
  m.scope("shunter step", () => {
    const z = e * 1.2;
    m.rod("bufferGrey", [e * 7.7, 1.0, z], [e * 7.73, 0.495, z], 0.024, 5);
    block(m, "bufferGrey", ...along(e, 7.63, 7.95), 0.478, 0.498, z - 0.16, z + 0.16);
  });
}

/** The plough's surface by columns out from the middle: [z, X] at each height; its lower corners are cut off. */
const PLOUGH_Y: readonly number[] = [DEEP, 0.71, 0.53, 0.42, 0.24];
type ZX = readonly [number, number];
const PLOUGH: ReadonlyArray<readonly ZX[]> = [
  [[0, 7.46], [0.4, 7.44], [0.8, 7.4], [1.1, 7.34], [1.28, 7.27], [1.44, 7.16]],
  [[0, 7.51], [0.4, 7.49], [0.8, 7.44], [1.1, 7.36], [1.3, 7.27], [1.475, 7.13]],
  [[0, 7.59], [0.4, 7.57], [0.8, 7.51], [1.1, 7.41], [1.3, 7.31], [1.46, 7.18]],
  [[0, 7.67], [0.4, 7.645], [0.8, 7.58], [1.1, 7.465], [1.25, 7.385], [1.37, 7.285]],
  [[0, 7.84], [0.4, 7.81], [0.8, 7.725], [1.1, 7.59], [1.135, 7.57], [1.17, 7.55]],
];

/** The plough's X at z and y, between the columns. */
function ploughX(z: number, y: number): number {
  const at = (r: number): number => lerpTable(PLOUGH[r]!, Math.abs(z));
  let r = 1;
  while (r < PLOUGH_Y.length - 1 && y < PLOUGH_Y[r]!) r++;
  const t = (y - PLOUGH_Y[r - 1]!) / (PLOUGH_Y[r]! - PLOUGH_Y[r - 1]!);
  return at(r - 1) + (at(r) - at(r - 1)) * t;
}

/** Six slots, 0.248 m apart, slanting with the plough's face. */
const SLOTS: readonly number[] = [-0.62, -0.372, -0.124, 0.124, 0.372, 0.62];

function plough(m: MeshBuilder, e: number, l: BardotkaLivery): void {
  const at = (r: number, i: number, s: number, d: number): Vec3 => [e * (PLOUGH[r]![i]![1] + d), PLOUGH_Y[r]!, s * PLOUGH[r]![i]![0]];
  m.scope("plough", () => {
    for (const s of [1, -1])
      for (let r = 1; r < PLOUGH.length; r++) {
        const mat = r === PLOUGH.length - 1 && l.ploughFoot ? l.ploughFoot : l.plough;
        for (let i = 1; i < PLOUGH[r]!.length; i++) {
          const n: Vec3 = [e, 0.5, i > 3 ? s : 0];
          m.facets(mat, quadTris(at(r - 1, i - 1, s, 0), at(r - 1, i, s, 0), at(r, i, s, 0), at(r, i - 1, s, 0)), n);
          m.facets("underframe", quadTris(at(r - 1, i - 1, s, -0.03), at(r - 1, i, s, -0.03), at(r, i, s, -0.03), at(r, i - 1, s, -0.03)), [-n[0], -n[1], -n[2]]);
          // the lower edge
          if (r === PLOUGH.length - 1) m.facets(mat, quadTris(at(r, i - 1, s, 0), at(r, i, s, 0), at(r, i, s, -0.03), at(r, i - 1, s, -0.03)), [0, -1, 0]);
        }
        const last = PLOUGH[r]!.length - 1;
        m.facets(mat, quadTris(at(r - 1, last, s, 0), at(r, last, s, 0), at(r, last, s, -0.03), at(r - 1, last, s, -0.03)), [0, -0.3, s]);
      }
  });
  m.scope("plough slots", () => {
    const [y0, y1, w] = [0.285, 0.62, 0.046];
    for (const z of SLOTS) {
      const p = (u: number, y: number): Vec3 => [e * (ploughX(z, y) + 0.006), y, z + u];
      const ys = [y0 + w, 0.42, 0.53, y1 - w];
      for (let i = 1; i < ys.length; i++) m.facets("gap", quadTris(p(-w, ys[i - 1]!), p(w, ys[i - 1]!), p(w, ys[i]!), p(-w, ys[i]!)), [e, 0.5, 0]);
      m.facets("gap", quadTris(p(-w, y1 - w), p(w, y1 - w), p(w * 0.4, y1), p(-w * 0.4, y1)), [e, 0.5, 0]);
      m.facets("gap", quadTris(p(-w, y0 + w), p(w, y0 + w), p(w * 0.4, y0), p(-w * 0.4, y0)), [e, 0.5, 0]);
    }
  });
}

// ---------------------------------------------------------------------------
// The bogies and the underframe

/** The bogie plate's lower edge by the distance from the pivot, and its flat top, clipped at the ends. */
const BELLY: ReadonlyArray<readonly [number, number]> = [[-1.75, 0.68], [-1.05, 0.63], [-0.49, 0.36], [0.49, 0.36], [1.05, 0.63], [1.75, 0.68]];
const PLATE_TOP = 0.88;

/** A disc closed below too: the kit's prisms are open there. */
function puck(m: MeshBuilder, mat: string, q: Ring, y0: number, y1: number): void {
  m.prism(mat, q, y0, y1);
  m.cap(mat, q, y0, false);
}

/** A bogie about xc: 2.4 m between the axles, 1.0 m wheels. */
export function bogieOf(m: MeshBuilder, xc: number, l: BardotkaLivery): void {
  const n = 20, r = 0.5, ay = r * Math.cos(Math.PI / n);
  m.bogie(() => {
    for (const dx of [-1.2, 1.2])
      m.scope("wheelset", () => {
        const x = xc + dx;
        const axle = ngon(8, 0.08, 0, x, ay);
        m.sweep("steel", "z", axle, -0.9, axle, 0.9);
        for (const s of [-1, 1]) {
          extrude(m, "steel", "z", ngon(n, r, Math.PI / n, x, ay), side(s, 0.665, 0.8));
          extrude(m, "wheel", "z", ngon(16, r * 0.82, 0, x, ay), side(s, 0.8, 0.82));
          // the cast guide: round about the axle, an arm to the spring's foot, one to the belly
          const out = Math.sign(dx);
          m.scope("axle box", () => {
            const q: Ring = [[x + out * 0.5, 0.3], [x + out * 0.5, 0.4], [x + out * 0.2, 0.62], [x - out * 0.17, 0.62], [x - out * 0.72, 0.36], [x - out * 0.72, 0.3], [x - out * 0.2, 0.3], [x + out * 0.2, 0.28]];
            extrude(m, "gearDark", "z", q, side(s, 0.93, 1.05));
            extrude(m, l.gear, "z", ngon(14, 0.195, 0, x, ay), side(s, 1.05, 1.16));
          });
          m.scope("box cover", () => extrude(m, "gearDark", "z", ngon(10, 0.09, 0, x, ay), side(s, 1.16, 1.19)));
        }
      });
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        plate(m, l.gear, BELLY.map(([x]): [number, number] => [xc + x, Math.abs(x) > 1.7 ? PLATE_TOP - 0.05 : PLATE_TOP]), BELLY.map(([x, y]): [number, number] => [xc + x, y]), ...side(s, 1.03, 1.17));
        // the ends drop to the dampers' feet
        for (const d of [-1, 1]) {
          const x = xc + d * 1.71;
          block(m, l.gear, x - 0.045, x + 0.045, 0.6, 0.83, ...side(s, 1.0, 1.19));
          m.rod(l.gear, [x, 0.8, s * 1.21], [x - d * 0.04, 0.4, s * 1.2], 0.03, 6);
        }
        for (const d of [-0.42, 0.42]) extrude(m, l.gear, "z", ngon(10, 0.085, 0, xc + d, 0.52), side(s, 1.17, 1.2));
        if (l.bogieEdge)
          m.scope("edge", () => {
            for (let i = 1; i < BELLY.length; i++) {
              const a = BELLY[i - 1]!, b = BELLY[i]!;
              const p = (q: readonly [number, number], d: number): Vec3 => [xc + q[0], q[1] + d, s * 1.174];
              m.facets(l.bogieEdge!, quadTris(p(a, 0.003), p(b, 0.003), p(b, 0.03), p(a, 0.03)), [0, 0, s]);
            }
          });
      }
      for (const dx of [-0.4, 0.4]) block(m, "gearDark", xc + dx - 0.1, xc + dx + 0.1, 0.5, 0.84, -1.03, 1.03);
      for (const dx of [-1.71, 1.71]) block(m, "gearDark", xc + dx - 0.04, xc + dx + 0.04, 0.68, 0.8, -1.0, 1.0);
    });
    m.scope("primary suspension", () => {
      for (const dx of [-1.5, 1.5]) for (const s of [-1, 1]) {
        coil(m, "spring", xc + dx, s * 1.0, 0.36, 0.7, 0.1, 3, 6);
        m.cap("spring", ngon(6, 0.078, Math.PI / 6, xc + dx, s * 1.0), 0.36, false);
      }
    });
    m.scope("secondary suspension", () => {
      for (const s of [-1, 1]) for (const d of [-0.53, 0.53]) {
        if (l.hangers) {
          // a swing link: rubber discs on the bogie plate's lug, the rod, the discs under the yoke
          for (const [y0, y1, q] of [[1.0, 1.06, 0.12], [1.09, 1.2, 0.105], [0.5, 0.6, 0.105]] as const) puck(m, q === 0.12 ? l.gear : "rubber", ngon(8, q, 0, xc + d, s * 1.32), y0, y1);
          m.rod("spring", [xc + d, 0.42, s * 1.32], [xc + d, 1.1, s * 1.32], 0.035, 6);
          block(m, l.gear, xc + d - 0.14, xc + d + 0.14, 0.84, 0.9, ...side(s, 1.12, 1.36));
        } else {
          for (const [y0, y1, q] of [[0.86, 0.98, 0.17], [0.98, 1.12, 0.135], [1.12, 1.3, 0.17]] as const) puck(m, "rubber", ngon(10, q, 0, xc + d * 0.9, s * 1.12), y0, y1);
        }
      }
    });
    m.scope("brake cylinders", () => {
      for (const s of [-1, 1]) for (const dx of [-0.95, 0.95]) extrude(m, "gearDark", "z", ngon(8, 0.09, 0, xc + dx, 0.98), side(s, 0.84, 1.1));
    });
    m.scope("traction motors", () => {
      for (const dx of [-0.66, 0.66]) extrude(m, "gearDark", "z", ngon(10, 0.28, 0, xc + dx, 0.56), [-0.5, 0.5]);
    });
  });
}

/** 749 107: the brackets under the sill the swing links' yokes hang in, about each pivot. */
export function hangers(m: MeshBuilder, l: BardotkaLivery): void {
  if (!l.hangers) return;
  m.scope("hangers", () => {
    for (const xc of [-PIVOT, PIVOT])
      for (const s of [-1, 1]) {
        const z = side(s, 1.24, 1.4);
        for (const d of [-1, 1]) {
          const outer: Ring = [[xc + d * 1.22, SILL], [xc + d * 0.93, 0.76], [xc + d * 0.82, 0.76], [xc + d * 0.79, SILL]];
          extrude(m, l.gear, "z", outer, z);
          // the yoke from the outer bracket to the middle one
          const yoke: Ring = [[xc + d * 0.93, 0.78], [xc + d * 0.93, 0.66], [xc + d * 0.62, 0.63], [xc + d * 0.44, 0.63], [xc + d * 0.13, 0.66], [xc + d * 0.13, 0.78], [xc + d * 0.44, 0.82], [xc + d * 0.62, 0.82]];
          extrude(m, l.gear, "z", yoke, side(s, 1.2, 1.44));
        }
        extrude(m, l.gear, "z", rect(xc - 0.25, 0.8, xc + 0.25, SILL), z);
      }
  });
}

/** The fuel tank with its battery doors, the air reservoirs lying across behind it. */
export function underframe(m: MeshBuilder, l: BardotkaLivery): void {
  const [x0, x1] = [-2.32, 0.93], hw = 1.45;
  m.scope("fuel tank", () => {
    const sec: Ring = [[-hw, 0.48], [-1.2, 0.34], [1.2, 0.34], [hw, 0.48], [hw, 1.02], [-hw, 1.02]];
    m.sweep(l.gear, "x", sec, x0, sec, x1);
    // the filler's end toward the reservoirs is cut back
    const cut: Ring = [[-1.3, 0.42], [-1.15, 0.36], [1.15, 0.36], [1.3, 0.42], [1.3, 0.98], [-1.3, 0.98]];
    m.sweep(l.gear, "x", sec, x1, cut, x1 + 0.27);
    block(m, l.gear, x0 + 0.1, x1 - 0.1, 1.01, SILL + 0.005, -1.15, 1.15);
    for (const s of [-1, 1]) {
      const z = (d: number) => side(s, hw - 0.03, hw + d);
      block(m, l.gear, -1.56, 0.45, 0.62, 1.19, ...z(0.03));
      m.scope("doors", () => {
        const f = (a: number, b: number, c: number, d: number, k: number): Vec3[] => rectAt(a, c, b, d, s * (hw + k));
        for (const x of [-1.05, -0.02]) {
          for (const y of [0.98, 1.02, 1.06]) block(m, "gap", x - 0.18, x + 0.18, y, y + 0.018, ...side(s, hw + 0.02, hw + 0.045));
          // the yellow warning triangle
          m.facets("tread", [[x - 0.05, 0.8, s * (hw + 0.034)], [x + 0.05, 0.8, s * (hw + 0.034)], [x, 0.89, s * (hw + 0.034)]], [0, 0, s]);
        }
        m.facets("seam", f(-0.562, -0.55, 0.64, 1.18, 0.034), [0, 0, s]);
        for (const x of [-1.42, -0.72, -0.4, 0.3]) block(m, "hose", x - 0.014, x + 0.014, 1.05, 1.17, ...side(s, hw + 0.025, hw + 0.05));
      });
    }
  });
  m.scope("air reservoirs", () => {
    const [xs, r]: readonly [readonly number[], number] = l.reservoirs === 2 ? [[1.585, 2.15], 0.262] : [[1.8], 0.33];
    for (const x of xs) {
      const q = ngon(16, r, 0, x, 0.775), cap = ngon(16, r * 0.62, 0, x, 0.775), tip = ngon(16, r * 0.16, 0, x, 0.775);
      m.sweep(l.reservoir, "z", q, -1.26, q, 1.26, false);
      m.sweep(l.reservoir, "z", cap, -1.36, q, -1.26, false);
      m.sweep(l.reservoir, "z", q, 1.26, cap, 1.36, false);
      m.sweep(l.reservoir, "z", tip, -1.4, cap, -1.36);
      m.sweep(l.reservoir, "z", cap, 1.36, tip, 1.4);
      for (const z of [-0.9, 0.9]) block(m, "gearDark", x - 0.03, x + 0.03, 0.775 + r - 0.03, SILL + 0.005, z - 0.03, z + 0.03);
    }
  });
}
