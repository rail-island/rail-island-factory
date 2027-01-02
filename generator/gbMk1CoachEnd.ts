// The end of the British Railways Mark 1 coach (gbMk1CoachBody.ts), drawn at the low end and turned for
// the other one: the black wall bowed in three flats under the roof's rim, the Pullman gangway with its
// rusty faceplate over the dropped buckeye, oval buffers drawn back behind it, pipes, brackets, steps
// and the tail lamp (photo-br-mk1-brake-corridor-second-35207.jpg, photo-coach-number-m35070-*.jpg).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side as zs } from "./vehicleParts.ts";
import type { Pt } from "./csdCoachParts.ts";
import { strokeText } from "./strokeFont.ts";
import { fan, plug, ringFace } from "./deIcCoachBody.ts";
import { tube } from "./gbMk1CoachParts.ts";
import { BOW, FOOT, REACH, SECTION, X } from "./gbMk1CoachShape.ts";

/** The roof's rim stands this far over the wall, and the wall this far inside the section. */
const RIM = 0.022;
const INSET = 0.014;
const HALF = 1.372;
/** How far the bowed wall stands back at z. */
const bow = (z: number): number => (Math.abs(z) <= BOW.half ? 0 : ((Math.abs(z) - BOW.half) / (HALF - BOW.half)) * BOW.back);

/** The section's outline with points where the wall's flats meet, `e` inside it. */
function outline(e: number): Pt[] {
  const k = (HALF - e) / HALF;
  const pts = SECTION.map(([z, y]): Pt => [z * k, y > FOOT + 0.01 ? y - (e * (y - FOOT)) / 2.6 : y]);
  const out: Pt[] = [];
  pts.forEach((a, i) => {
    out.push(a);
    const b = pts[(i + 1) % pts.length]!;
    for (const h of a[0] > b[0] ? [BOW.half, -BOW.half] : [-BOW.half, BOW.half])
      if ((a[0] - h) * (b[0] - h) < -1e-9) out.push([h, a[1] + ((b[1] - a[1]) * (h - a[0])) / (b[0] - a[0])]);
  });
  return out;
}

/** The wall, the roof's run out to it and its rim. */
function wall(m: MeshBuilder, roofPaint: string, sideAt: (y: number) => string): void {
  const inner = outline(INSET);
  const outer = outline(0);
  const at = ([z, y]: Pt, d: number): Vec3 => [X(bow(z) + d), y, z];
  m.scope("wall", () => {
    fan(m, "endBlack", inner.filter(([z]) => Math.abs(z) < BOW.half + 1e-6).map((q) => at(q, 0)), [-1, 0, 0]);
    for (const s of [-1, 1]) fan(m, "endBlack", inner.filter(([z]) => s * z > BOW.half - 1e-6).map((q) => at(q, 0)), [-1, 0, 0]);
  });
  m.scope("rim", () => {
    outer.forEach((a, i) => {
      const j = (i + 1) % outer.length;
      const b = outer[j]!;
      const low = a[1] < FOOT + 1e-6 && b[1] < FOOT + 1e-6;
      const mid = (a[1] + b[1]) / 2;
      const mat = low ? "dark" : mid > 3.17 ? roofPaint : sideAt(mid);
      const back = BOW.back + 0.01;
      const n: Vec3 = low ? [0, -1, 0] : [0, mid - 2.2, (a[0] + b[0]) * 2];
      const [p, q] = [at(a, -RIM), at(b, -RIM)];
      const [g, h]: Vec3[] = [[X(back), a[1], a[0]], [X(back), b[1], b[0]]];
      m.facets(mat, [p, q, h!, p, h!, g!], n);
      // the rim's own edge and its dark underside back to the wall
      const [c, e] = [inner[i]!, inner[j]!];
      m.facets(mat === roofPaint ? roofPaint : "endBlack", [p, q, at(e, -RIM), p, at(e, -RIM), at(c, -RIM)], [-1, 0, 0]);
      m.facets("dark", [at(c, -RIM), at(e, -RIM), at(e, 0), at(c, -RIM), at(e, 0), at(c, 0)], [0, -n[1], -n[2]]);
    });
  });
}

/** The gangway's outlines in step: the faceplate's outer edge from its right foot over the top, and its opening's. */
const PLATE: readonly Pt[] = [[0.68, 0.94], [0.68, 1.2], [0.68, 2.55], [0.665, 2.9], [0.6, 3.17], [0.46, 3.32], [0.2, 3.37], [0, 3.375]];
const ARCHWAY: readonly Pt[] = [[0.44, 1.26], [0.44, 1.27], [0.44, 2.55], [0.42, 2.76], [0.35, 2.92], [0.24, 3.03], [0.1, 3.08], [0, 3.085]];
const both = (half: readonly Pt[]): Pt[] => [...half, ...half.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])];

function gangway(m: MeshBuilder): void {
  const outer = both(PLATE);
  const inner = both(ARCHWAY);
  const [a, b] = [X(-REACH), X(-REACH + 0.05)];
  const on = (x: number) => ([z, y]: Pt): Vec3 => [x, y, z];
  m.scope("faceplate", () => {
    for (let i = 0; i + 1 < outer.length; i++) {
      const [p, q, r, t] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
      for (const [x, n] of [[a, -1], [b, 1]] as const) m.facets("plate", [on(x)(p), on(x)(q), on(x)(r), on(x)(p), on(x)(r), on(x)(t)], [n, 0, 0]);
      const mid: Vec3 = [0, (p[1] + q[1]) / 2 - 2.2, p[0] + q[0]];
      m.facets("plate", [on(a)(p), on(a)(q), on(b)(q), on(a)(p), on(b)(q), on(b)(p)], Math.abs(p[0] - q[0]) < 1e-6 ? [0, 0, p[0]] : mid);
      m.facets("plateDark", [on(a)(t), on(a)(r), on(b)(r), on(a)(t), on(b)(r), on(b)(t)], Math.abs(t[0] - r[0]) < 1e-6 ? [0, 0, -t[0]] : [0, -mid[1], -mid[2]]);
    }
    // its foot, cut out over the coupler
    for (const s of [-1, 1]) {
      const foot: Pt[] = [[0.68, 0.94], [0.44, 1.26], [0.34, 1.26], [0.34, 1.13], [0.43, 1.06], [0.47, 0.95], [0.53, 0.9], [0.63, 0.9]];
      for (const [x, n] of [[a, -1], [b, 1]] as const) {
        fan(m, "plate", [foot[0]!, foot[1]!, foot[4]!, foot[5]!, foot[6]!, foot[7]!].map(([z, y]) => on(x)([s * z, y])), [n, 0, 0]);
        fan(m, "plate", [foot[1]!, foot[2]!, foot[3]!, foot[4]!].map(([z, y]) => on(x)([s * z, y])), [n, 0, 0]);
      }
      for (const [i, j] of [[3, 4], [4, 5], [5, 6], [6, 7], [7, 0]] as const) {
        const [p, q] = [foot[i]!, foot[j]!];
        m.facets("plate", [on(a)([s * p[0], p[1]]), on(a)([s * q[0], q[1]]), on(b)([s * q[0], q[1]]), on(a)([s * p[0], p[1]]), on(b)([s * q[0], q[1]]), on(b)([s * p[0], p[1]])], i === 7 ? [0, -0.6, s] : [0, -1, -s * 0.6]);
      }
    }
    for (const [x, n] of [[a, -1], [b, 1]] as const) fan(m, "plate", [[-0.34, 1.13], [0.34, 1.13], [0.34, 1.26], [-0.34, 1.26]].map(([z, y]) => on(x)([z!, y!])), [n, 0, 0]);
    fan(m, "plate", [[a, 1.13, -0.34], [b, 1.13, -0.34], [b, 1.13, 0.34], [a, 1.13, 0.34]], [0, -1, 0]);
    // the worn tread over the sill
    block(m, "treadPlate", a + 0.004, X(0.004), 1.245, 1.27, -0.439, 0.439);
  });
  m.scope("bellows", () => {
    // the box in two folds, inside and out
    const grow = (half: readonly Pt[], e: number): Pt[] => both(half.map(([z, y]): Pt => [Math.max(0, z + (z > 0.01 ? e : 0)), y > 2.6 ? y + e * 0.8 : y]));
    const xs: ReadonlyArray<readonly [number, number]> = [[-REACH + 0.05, -0.09], [-0.2, -0.05], [-0.13, -0.09], [-0.06, -0.05], [0, -0.09]];
    for (let k = 0; k + 1 < xs.length; k++) {
      const [da, ea] = xs[k]!;
      const [db, eb] = xs[k + 1]!;
      const [ra, rb] = [grow(PLATE.slice(1), ea), grow(PLATE.slice(1), eb)];
      for (let i = 0; i + 1 < ra.length; i++) {
        const [p, q] = [ra[i]!, ra[i + 1]!];
        const [g, h] = [rb[i]!, rb[i + 1]!];
        m.facets("bellows", [[X(da), p[1], p[0]], [X(da), q[1], q[0]], [X(db), h[1], h[0]], [X(da), p[1], p[0]], [X(db), h[1], h[0]], [X(db), g[1], g[0]]], [0, Math.abs(p[0] - q[0]) < 1e-6 ? 0 : (p[1] + q[1]) / 2 - 2.2, p[0] + q[0]]);
      }
    }
    for (let i = 0; i + 1 < inner.length; i++) {
      const [p, q] = [inner[i]!, inner[i + 1]!];
      const n: Vec3 = Math.abs(p[0] - q[0]) < 1e-6 ? [0, 0, -p[0]] : [0, 2.2 - (p[1] + q[1]) / 2, -(p[0] + q[0])];
      m.facets("bellowsIn", [[b, p[1], p[0]], [b, q[1], q[0]], [X(0), q[1], q[0]], [b, p[1], p[0]], [X(0), q[1], q[0]], [X(0), p[1], p[0]]], n);
    }
    block(m, "bellows", b, X(0), 1.186, 1.202, -0.632, 0.632);
  });
  m.scope("hood", () => {
    // the canvas over the top, down to the shoulders
    const top: readonly Pt[] = [[0.73, 2.84], [0.7, 3.0], [0.62, 3.2], [0.48, 3.37], [0.2, 3.425], [0, 3.43]];
    const o = both(top);
    for (let i = 0; i + 1 < o.length; i++) {
      const [p, q] = [o[i]!, o[i + 1]!];
      const n: Vec3 = [0, (p[1] + q[1]) / 2 - 2.5, p[0] + q[0]];
      const [x0, x1] = [X(-REACH + 0.045), X(0.01)];
      const lift = 0.05;
      // the canvas is 18 mm thick: its inner face and its edges
      const thin = ([z, y]: Pt): Pt => [z - Math.sign(z) * (Math.abs(z) > 0.5 ? 0.018 : 0), y - (Math.abs(z) > 0.65 ? 0 : 0.018)];
      const [g, h] = [thin(p), thin(q)];
      const sheet = (mat: string, e: Pt, f: Pt, out: Vec3) => m.facets(mat, [[x0, e[1], e[0]], [x0, f[1], f[0]], [x1, f[1] + lift, f[0]], [x0, e[1], e[0]], [x1, f[1] + lift, f[0]], [x1, e[1] + lift, e[0]]], out);
      sheet("hood", p, q, n);
      sheet("dark", g, h, [0, -n[1], -n[2]]);
      m.facets("hood", [[x0, p[1], p[0]], [x0, q[1], q[0]], [x0, h[1], h[0]], [x0, p[1], p[0]], [x0, h[1], h[0]], [x0, g[1], g[0]]], [-1, 0, 0]);
    }
    for (const s of [-1, 1]) fan(m, "hood", [[X(-REACH + 0.045), 2.84, s * 0.73], [X(0.01), 2.89, s * 0.73], [X(0.01), 2.89, s * 0.712], [X(-REACH + 0.045), 2.84, s * 0.712]], [0, -1, 0]);
  });
  m.scope("end door", () => {
    // the sliding door of the gangway shut in the wall, its square light
    fan(m, "gangDoor", ARCHWAY.slice(1).concat(ARCHWAY.slice(1, -1).reverse().map(([z, y]): Pt => [-z, y])).map(([z, y]): Vec3 => [X(-0.004), y, z]), [-1, 0, 0]);
    block(m, "doorBar", X(-0.02), X(-0.004), 1.3, 2.95, 0.3, 0.33);
    block(m, "doorBar", X(-0.03), X(-0.004), 1.95, 2.13, -0.36, -0.32);
    const r = [[-0.2, 2.12], [0.2, 2.12], [0.2, 2.74], [-0.2, 2.74]] as const;
    ringFace(m, "doorBar", r.map(([z, y]): Vec3 => [X(-0.008), y + Math.sign(y - 2.4) * 0.03, z + Math.sign(z) * 0.03]), r.map(([z, y]): Vec3 => [X(-0.008), y, z]), [-1, 0, 0]);
    m.scope("glass", () => fan(m, "glass", r.map(([z, y]): Vec3 => [X(-0.007), y, z]), [-1, 0, 0]));
  });
  m.scope("gangway brackets", () => {
    for (const s of [-1, 1]) {
      // the springs' brackets over the hood, the white tipped lamp irons beside the plate
      m.slab("endBlack", [[X(0), 3.62, s * 0.29], [X(-0.15), 3.6, s * 0.29], [X(0), 3.5, s * 0.29]], [0, 0, 0.03]);
      block(m, "endBlack", X(-0.15), X(0), 3.6, 3.615, s * 0.29 - 0.05, s * 0.29 + 0.05);
      block(m, "endBlack", X(-0.2), X(0), 2.1, 2.14, ...zs(s, 0.76, 0.775));
      block(m, "ironTip", X(-0.215), X(-0.2), 2.02, 2.2, ...zs(s, 0.745, 0.79));
    }
  });
}

/** An oval disc across x from x0 (the face) to x1. */
function oval(m: MeshBuilder, mat: string, z: number, y: number, rz: number, ry: number, x0: number, x1: number, n: number): void {
  const ring = ngon(n, 1, Math.PI / n, 0, 0).map(([a, b]): Pt => [z + a * rz, y + b * ry]);
  m.sweep(mat, "x", ring, Math.min(x0, x1), ring, Math.max(x0, x1));
}

function drawGear(m: MeshBuilder): void {
  m.scope("headstock", () => {
    block(m, "underframe", X(0.165), X(0.24), 0.86, FOOT - 0.003, -1.27, 1.27);
    for (const s of [-1, 1]) block(m, "underframe", X(0.05), X(0.24), FOOT - 0.03, FOOT - 0.004, ...zs(s, 1.0, 1.3));
    for (const s of [-1, 1]) block(m, "dark", X(0.24), X(1.2), 0.9, 1.06, ...zs(s, 0.5, 0.62));
  });
  m.scope("buffers", () => {
    for (const [i, s] of [-1, 1].entries())
      m.scope(`buffer ${i + 1}`, () => {
        const [z, y] = [s * 0.867, 1.055];
        // drawn back: the heads stand behind the gangway's face
        oval(m, "buffer", z, y, 0.3, 0.215, X(-0.19), X(-0.15), 14);
        fan(m, "bufferWorn", ngon(10, 1, 0, 0, 0).map(([a, b]): Vec3 => [X(-0.193), y + b * 0.14, z + a * 0.2]), [-1, 0, 0]);
        m.rod("gear", [X(-0.15), y, z], [X(0.02), y, z], 0.062, 8, false);
        plug(m, "underframe", "x", 9, 0.105, z, y, X(0.1), X(0));
        plug(m, "underframe", "x", 9, 0.145, z, y, X(0.17), X(0.09));
      });
  });
  m.scope("coupler", () => {
    // the drawhook and the buckeye hanging from it
    const hook: Pt[] = [[X(-0.06), 1.03], [X(-0.02), 1.0], [X(0.17), 1.0], [X(0.17), 1.1], [X(-0.03), 1.1], [X(-0.07), 1.07]];
    m.sweep("gear", "z", hook, -0.035, hook, 0.035);
    const shank: Pt[] = [[X(-0.01), 0.66], [X(0.12), 0.66], [X(0.11), 1.0], [X(0), 1.0]];
    m.sweep("gear", "z", shank, -0.07, shank, 0.07);
    const jaw: Pt[] = [[X(-0.07), 0.47], [X(0.06), 0.43], [X(0.15), 0.52], [X(0.14), 0.68], [X(-0.04), 0.7]];
    m.sweep("coupler", "z", jaw, -0.14, jaw, 0.06);
    const knuckle: Pt[] = [[X(-0.1), 0.5], [X(0.02), 0.44], [X(0.07), 0.56], [X(-0.06), 0.63]];
    m.sweep("coupler", "z", knuckle, 0.06, knuckle, 0.16);
  });
  m.scope("hoses", () => {
    // the brake's ribbed hose, the steam pipe with its cock
    tube(m, "hose", 0.038, [[X(0.1), 1.02, -0.36], [X(-0.09), 0.92, -0.36], [X(-0.12), 0.66, -0.345], [X(-0.06), 0.44, -0.33], [X(0.05), 0.4, -0.32]], 6);
    for (const [d, y] of [[-0.105, 0.82], [-0.117, 0.72], [-0.11, 0.6], [-0.085, 0.52]] as const) block(m, "hose", X(d) - 0.046, X(d) + 0.046, y - 0.01, y + 0.01, -0.395, -0.3);
    tube(m, "gear", 0.032, [[X(0.15), 0.98, 0.34], [X(-0.05), 0.9, 0.34], [X(-0.08), 0.6, 0.35], [X(-0.02), 0.36, 0.36]], 5);
    block(m, "gear", X(-0.1), X(0), 0.8, 0.88, 0.3, 0.38);
    block(m, "gear", X(-0.06), X(0.03), 0.3, 0.38, 0.31, 0.41);
  });
}

/** The pipes, boxes and steps of the wall; the filler pipes stand at the lavatories' end. */
function fittings(m: MeshBuilder, filler: boolean): void {
  const off = (z: number, e: number): number => X(bow(z) - e);
  for (const s of [-1, 1])
    m.scope(s < 0 ? "pipe 1" : "pipe 2", () => {
      if (filler) {
        tube(m, "pipeBlack", 0.02, [[X(0.32), 3.8, s * 0.22], [X(0.05), 3.84, s * 0.32], [X(-0.07), 3.79, s * 0.55], [X(-0.08), 3.5, s * 1.03], [X(-0.06), 3.15, s * 1.2], [X(-0.03), 2.75, s * 1.235], [X(-0.02), 1.62, s * 1.235]], 5);
        m.rod("gear", [X(-0.02), 1.5, s * 1.235], [X(-0.02), 1.62, s * 1.235], 0.03, 6);
        for (const y of [2.9, 1.85]) block(m, "pipeBlack", X(-0.04), off(1.235, -0.01), y, y + 0.03, ...zs(s, 1.22, 1.25));
      } else {
        // a long grab rail instead
        tube(m, "pipeBlack", 0.016, [[off(1.2, 0), 2.72, s * 1.2], [off(1.2, 0.07), 2.68, s * 1.2], [off(1.2, 0.07), 1.62, s * 1.2], [off(1.2, 0), 1.56, s * 1.2]], 5);
      }
      // the gutter's outlet at the corner
      plug(m, "endBlack", "x", 8, 0.05, s * 1.27, 3.1, off(1.27, -0.01), off(1.27, 0.06));
    });
  m.scope("control gear", () => {
    // on the reader's left: two cocks with their pipes, the jumper's socket and its cable, the plates
    for (const [z, w] of [[-1.0, 0.09], [-0.84, 0.065]] as const) {
      block(m, "endBlack", off(z, 0.07), off(z, -0.01), 2.98, 3.06, z - w, z + w);
      m.rod("pipeBlack", [off(z, 0.04), 2.8, z], [off(z, 0.04), 2.99, z], 0.028, 5);
    }
    tube(m, "pipeBlack", 0.018, [[off(1.0, 0.04), 2.82, -1.0], [off(0.95, 0.04), 2.66, -0.96], [X(-0.04), 2.5, -0.73], [X(-0.04), 1.22, -0.72]], 5);
    tube(m, "pipeBlack", 0.014, [[off(0.84, 0.04), 2.82, -0.84], [off(0.84, 0.03), 1.22, -0.84]], 5);
    plug(m, "endBlack", "x", 10, 0.085, -0.93, 1.83, off(0.93, 0), off(0.93, 0.05));
    plug(m, "pipeBlack", "x", 10, 0.058, -0.93, 1.83, off(0.93, 0.05), off(0.93, 0.1));
    tube(m, "hose", 0.014, [[off(0.93, 0.09), 1.79, -0.93], [off(0.9, 0.1), 1.58, -0.88], [X(-0.06), 1.36, -0.74], [X(-0.06), 1.27, -0.71]], 5);
    block(m, "endBlack", off(1.1, 0.14), off(1.1, -0.02), 1.59, 1.615, -1.19, -0.97);
    for (const z of [-1.17, -1.0]) m.slab("endBlack", [[off(1.1, 0), 1.59, z], [off(1.1, 0.12), 1.59, z], [off(1.1, 0), 1.48, z]], [0, 0, 0.015]);
    block(m, "plateGrey", off(1.09, 0.012), off(1.09, -0.02), 1.79, 1.9, -1.17, -1.02);
  });
  m.scope("marks", () => {
    // the route restriction laid on the bowed wall, the size and weight on its plate
    const put = (text: string, z: number, y: number, h: number, w: number, stroke: number) =>
      m.facets("endWhite", strokeText(text, z, y, h, w, w * 0.3, false, stroke).map(([u, t]): Vec3 => [off(u, 0.006), t, u]), [-1, 0, 0]);
    put("RESTRICTION", -1.17, 2.155, 0.042, 0.016, 0.008);
    put("C1", -0.91, 2.13, 0.15, 0.07, 0.024);
    for (const y of [1.87, 1.835, 1.8]) fan(m, "endWhite", [[off(1.02, 0.02), y, -1.155], [off(1.02, 0.02), y, -1.035], [off(1.02, 0.02), y + 0.014, -1.035], [off(1.02, 0.02), y + 0.014, -1.155]], [-1, 0, 0]);
  });
  m.scope("corner steps", () => {
    for (const s of [-1, 1]) {
      block(m, "gear", X(-0.1), X(0.1), FOOT - 0.004, FOOT + 0.018, ...zs(s, 1.02, 1.28));
      block(m, "gear", X(0.06), X(0.085), 0.42, FOOT - 0.03, ...zs(s, 1.14, 1.18));
      block(m, "gear", X(-0.03), X(0.17), 0.4, 0.425, ...zs(s, 1.03, 1.3));
    }
  });
  m.scope("tail lamp", () => {
    // the oil lamp on the lamp iron beside the gangway
    const [x, z, y] = [X(-0.21), 0.83, 1.62];
    block(m, "lampBody", x - 0.07, x + 0.07, y, y + 0.17, z - 0.07, z + 0.07);
    plug(m, "lampBody", "x", 8, 0.066, z, y + 0.085, x - 0.06, x - 0.085);
    plug(m, "tailLens", "x", 10, 0.05, z, y + 0.085, x - 0.085, x - 0.097);
    const cap = ngon(8, 0.05, 0, x, z);
    m.loft("lampBody", cap, y + 0.17, ngon(8, 0.032, 0, x, z), y + 0.24);
    tube(m, "lampBody", 0.008, [[x, y + 0.2, z - 0.05], [x, y + 0.32, z - 0.03], [x, y + 0.32, z + 0.03], [x, y + 0.2, z + 0.05]], 4);
    block(m, "endBlack", x + 0.07, X(0.02), y + 0.05, y + 0.08, z - 0.02, z + 0.02);
  });
}

/** One end at the low end of the body; `filler` with the water pipes of the lavatories' end. */
export function mk1End(m: MeshBuilder, roofPaint: string, sideAt: (y: number) => string, filler: boolean): void {
  wall(m, roofPaint, sideAt);
  m.scope("gangway", () => gangway(m));
  drawGear(m);
  m.scope("fittings", () => fittings(m, filler));
}
