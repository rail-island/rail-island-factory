// What the 740 / 742 / 743 (cd742.ts) stand on, measured on the same photographs: the
// end boxes with the steps cut in behind them, the ribbed or cut-away side
// sills, the flared plough, wide buffer plates, the bogies' trough-shaped plate
// frames, the tank, and the walkway rails that run down beside the steps.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { faceAt, numberText, plate, wallAt } from "./smallDieselKit.ts";
import { CAB, DECK, type Cd742Class } from "./cd742Body.ts";

export const BUFFERS = 13.6 / 2, PIVOT = 3.35, FRAME = 6.25;
const BOX = 5.86, STAIR = 5.4, SILL = 1.25;

export interface Cd742UnderPaint {
  frame: string;
  bogie: string;
  tank: string;
  /** The line along the bogie frame's lower edge. */
  edge: string;
  buffer: string;
  /** White edges on the buffer plates. */
  bufferEdge: boolean;
  step: string;
  plough: string;
  /** Stripes over the whole plough (the 743's chevron) or only along its foot. */
  stripe: string;
  chevron: boolean;
}

/** Keeps the part of a convex outline where a u + b v <= c. */
function cut(poly: Ring, a: number, b: number, c: number): Ring {
  const out: Ring = [];
  const f = (p: [number, number]) => a * p[0] + b * p[1] - c;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!, fp = f(p), fq = f(q);
    if (fp <= 1e-9) out.push(p);
    if ((fp < -1e-9 && fq > 1e-9) || (fp > 1e-9 && fq < -1e-9)) {
      const t = fp / (fp - fq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
}

const PLOUGH: Ring = [[0, 0.14], [1.0, 0.14], [1.42, 0.46], [1.47, 0.86], [0, 0.86]];
function plough(m: MeshBuilder, e: number, p: Cd742UnderPaint): void {
  // a plate raked forward at its foot, its wings swept back
  const at: Place = (z, y, d) => [e * (6.42 - 0.2 * Math.min(1, (y - 0.14) / 0.5) - Math.max(0, Math.abs(z) - 0.95) * 0.6 + d), y, z];
  const cells = (q: Ring): Ring[] => [
    cut(cut(q, 1, 0, 0.95), 0, 1, 0.64), cut(cut(q, 1, 0, 0.95), 0, -1, -0.64),
    cut(cut(q, -1, 0, -0.95), 0, 1, 0.64), cut(cut(q, -1, 0, -0.95), 0, -1, -0.64),
  ].filter((r) => r.length >= 3);
  const both = (qs: Ring[]): Ring[] => qs.flatMap(cells).flatMap((q) => [q, q.map(([u, v]): [number, number] => [-u, v]).reverse()]);
  m.scope("plate", () => {
    const face = both([PLOUGH]);
    surfaceDecal(m, p.plough, at, [e, 0, 0], face, 0.03);
    surfaceDecal(m, "underframe", at, [-e, 0, 0], face, 0);
    // the edge all round
    const ring: Ring = [[-1.0, 0.14], [-0.95, 0.14], [0.95, 0.14], [1.0, 0.14], [1.42, 0.46], [1.4425, 0.64], [1.47, 0.86], [0.95, 0.86], [-0.95, 0.86], [-1.47, 0.86], [-1.4425, 0.64], [-1.42, 0.46]];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
      const n: Vec3 = [0, a[1] > 0.8 && b[1] > 0.8 ? 1 : a[1] < 0.5 && b[1] < 0.5 && Math.abs(b[1] - a[1]) < 0.01 ? -1 : 0, 0];
      if (n[1] === 0) n[2] = Math.sign(a[0] + b[0]);
      m.facets(p.plough, [at(...a, 0), at(...b, 0), at(...b, 0.03), at(...a, 0), at(...b, 0.03), at(...a, 0.03)], n);
    }
  });
  m.scope("stripes", () => {
    const qs: Ring[] = [];
    if (p.chevron) for (let i = 0; i < 4; i++) {
      // bars falling from the outside to the middle
      const u = -0.42 + i * 0.52, w = 0.26;
      let q: Ring = [[u, 0.14], [u + w, 0.14], [u + w + 0.42, 0.86], [u + 0.42, 0.86]];
      q = cut(q, -1, 0, 0);
      for (const [a, b, c] of [[(0.46 - 0.14), -0.42, 0.32 * 1.0 - 0.42 * 0.14], [0.4, -0.05, 0.4 * 1.42 - 0.05 * 0.46]] as const) q = cut(q, a, b, c);
      if (q.length >= 3) qs.push(q);
    } else for (const u of [0.06, 0.36, 0.66]) qs.push([[u, 0.15], [u + 0.15, 0.15], [u + 0.26, 0.29], [u + 0.11, 0.29]]);
    surfaceDecal(m, p.stripe, at, [e, 0, 0], both(qs), 0.034);
  });
  if (!p.chevron) m.scope("slots", () => surfaceDecal(m, "slot", at, [e, 0, 0], [-0.6, -0.2, 0.2, 0.6].flatMap((z) => [rect(z - 0.045, 0.36, z + 0.045, 0.6)]), 0.034));
  m.scope("brackets", () => { for (const z of [-0.7, 0.7]) block(m, "underframe", ...pair(e, 5.95, 6.2), 0.55, 1.0, z - 0.05, z + 0.05); });
}
const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

function end(m: MeshBuilder, e: number, p: Cd742UnderPaint, number: string): void {
  const n: Vec3 = [e, 0, 0], at = faceAt(e, FRAME);
  m.scope("end box", () => {
    const r: Ring = [[BOX, 1.47], [FRAME - 0.2, 1.47], [FRAME, 1.22], [FRAME, -1.22], [FRAME - 0.2, -1.47], [BOX, -1.47]];
    const ring: Ring = e > 0 ? r : r.map(([x, z]): [number, number] => [-x, -z]);
    m.prism(p.frame, ring, 0.88, DECK, false);
    m.cap("deck", ring, DECK);
    m.cap("underframe", ring, 0.88, false);
    // the dark riveted plate round the hook
    plate(m, p.chevron ? p.frame : "underframe", at, n, -0.34, 0.34, 0.92, 1.42, 0.015);
    if (p.chevron) surfaceDecal(m, "underframe", at, n, [-0.29, -0.15, 0, 0.15, 0.29].flatMap((z) => [0.97, 1.37].map((y) => ngon(6, 0.016, 0, z, y))), 0.018);
  });
  m.scope("number plate", () => {
    plate(m, "plateWhite", at, n, -0.45, 0.45, 1.46, 1.7, 0.02);
    plate(m, "plateRed", at, n, -0.435, 0.435, 1.475, 1.685, 0.026);
    numberText(m, "white", at, n, number, 0, 1.58, 0.145, 0.03, e > 0);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * 0.875, y = 1.06;
        const tube = (mat: string, r: number, a: number, b: number) => { const q = ngon(12, r, 0, z, y), [x0, x1] = pair(e, a, b); m.sweep(mat, "x", q, x0, q, x1); };
        tube("buffer", 0.14, FRAME - 0.01, FRAME + 0.3);
        tube("steel", 0.1, FRAME + 0.3, BUFFERS - 0.05);
        // a wide plate with its upper inner corner cut
        const w = 0.32, h = 0.19;
        const q: Ring = [[z - w, y - h], [z + w, y - h], [z + w, y + h], [z - w, y + h]];
        const head: Ring = s > 0 ? [q[0]!, q[1]!, q[2]!, [z - w + 0.14, y + h], [z - w, y + h - 0.2]] : [q[0]!, q[1]!, [z + w, y + h - 0.2], [z + w - 0.14, y + h], q[3]!];
        const [x0, x1] = pair(e, BUFFERS - 0.05, BUFFERS - 0.004);
        m.scope("head", () => m.sweep("buffer", "x", head, x0, head, x1));
        const inner = head.map(([a, b]): [number, number] => [z + (a - z) * 0.88, y + (b - y) * 0.8]);
        const f = faceAt(e, BUFFERS);
        if (p.bufferEdge) { surfaceDecal(m, "white", f, n, [head], -0.002); surfaceDecal(m, "buffer", f, n, [inner], 0); }
        else surfaceDecal(m, "bufferWear", f, n, [ngon(12, 0.13, 0, z, y)], 0);
      });
  });
  m.scope("coupling", () => {
    const [x0, x1] = pair(e, FRAME - 0.01, FRAME + 0.3);
    block(m, "steel", x0, x1, 1.02, 1.12, -0.05, 0.05);
    m.rod("steel", [e * (FRAME + 0.27), 1.1, 0], [e * (FRAME + 0.3), 1.24, 0], 0.035, 6);
    m.rod("steel", [e * (FRAME + 0.22), 1.03, 0], [e * (FRAME + 0.27), 0.52, 0], 0.03, 6);
    for (const z of [-0.07, 0.07]) m.rod("steel", [e * (FRAME + 0.25), 0.85, z], [e * (FRAME + 0.29), 0.45, z], 0.018, 5);
  });
  m.scope("hoses", () => {
    for (const z of [-0.52, 0.52]) {
      const pts: Vec3[] = [[FRAME - 0.01, 1.3, z], [FRAME + 0.1, 1.25, z], [FRAME + 0.16, 0.95, z * 1.04], [FRAME + 0.2, 0.62, z * 0.96]].map(([x, y, w]) => [e * x!, y!, w!]);
      for (let i = 1; i < pts.length; i++) m.rod("hose", pts[i - 1]!, pts[i]!, 0.026, 6);
      m.rod("cock", [e * (FRAME + 0.03), 1.32, z - 0.05], [e * (FRAME + 0.09), 1.32, z + 0.05], 0.028, 6);
    }
  });
  m.scope("cable sockets", () => { for (const s of [-1, 1]) block(m, "underframe", ...pair(e, FRAME - 0.01, FRAME + 0.1), 1.64, 1.72, ...side(s, 0.54, 0.76)); });
  m.scope("plough", () => plough(m, e, p));
  m.scope("steps", () => {
    for (const s of [-1, 1]) {
      const [x0, x1] = pair(e, STAIR, BOX - 0.006);
      for (const y of [0.76, 1.12, 1.47]) {
        block(m, "underframe", x0, x1, y - 0.03, y, ...side(s, 1.12, 1.4));
        block(m, p.step, x0, x1, y - 0.035, y + 0.005, ...side(s, 1.4, 1.46));
      }
      block(m, "underframe", ...pair(e, STAIR, BOX - 0.004), 0.72, DECK - 0.02, ...side(s, 1.08, 1.12));
      // the string on the inner side of the steps
      block(m, "underframe", ...pair(e, STAIR - 0.03, STAIR), 0.72, SILL + 0.02, ...side(s, 1.12, 1.44));
      block(m, p.frame, ...pair(e, BOX, BOX + 0.03), 0.72, 0.89, ...side(s, 1.12, 1.44));
    }
  });
}

function frame(m: MeshBuilder, p: Cd742UnderPaint, k: Cd742Class): void {
  m.scope("deck", () => {
    block(m, "deck", -STAIR + 0.01, STAIR - 0.01, DECK - 0.05, DECK, -1.49, 1.49);
    block(m, "deck", ...pair(1, STAIR, BOX + 0.01), DECK - 0.05, DECK - 0.001, -1.1, 1.1);
    block(m, "deck", ...pair(-1, STAIR, BOX + 0.01), DECK - 0.05, DECK - 0.001, -1.1, 1.1);
  });
  block(m, "underframe", -5.95, 5.95, 1.2, DECK - 0.04, -0.85, 0.85);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right sill" : "left sill", () => {
      const at = wallAt(s, 1.5), n: Vec3 = [0, 0, s], z = side(s, 1.42, 1.5);
      const lines: Ring[] = [];
      if (k.plain) {
        // 740 550: solid under the cab and the far end, only a strip and hanging tabs between
        block(m, p.frame, 2.05, STAIR, SILL, DECK - 0.01, ...z);
        block(m, p.frame, -STAIR, -3.4, SILL + 0.04, DECK - 0.01, ...z);
        block(m, p.frame, -3.4, 2.05, 1.66, DECK - 0.01, ...z);
        for (const [a, b, c, d] of [[1.1, 1.5, 1.2, 1.45], [-2.75, -2.35, -2.7, -2.45]] as const) {
          const q: Ring = [[c, SILL], [d, SILL], [b, 1.66], [a, 1.66]];
          sweepZ(m, p.frame, q, z);
        }
        m.scope("air reservoir", () => {
          const q = ngon(12, 0.2, 0, s * 1.2, 1.42);
          m.sweep("tank", "x", q, -1.95, q, 0.75);
        });
      } else {
        block(m, p.frame, -STAIR, STAIR, SILL, DECK - 0.01, ...z);
        for (const y of [1.36, 1.4, 1.52, 1.64, 1.68]) for (const [a, b] of [[-5.3, -3.9], [-3.0, -0.8], [-0.7, 1.5], [1.6, 2.7]] as const) lines.push(rect(a, y - 0.007, b, y + 0.007));
        for (const x of [-3.95, -2.95, -0.75, 1.55, 2.8, 4.6]) lines.push(rect(x - 0.007, SILL + 0.01, x + 0.007, DECK - 0.02));
      }
      if (lines.length) surfaceDecal(m, `${p.frame}Seam`, at, n, lines, 0.004);
      m.scope("jacking bosses", () => { for (const x of [-3.45, 3.45]) sweepZ(m, p.frame, ngon(12, 0.1, 0, x, 1.52), side(s, 1.49, 1.545)); });
    });
}

function tank(m: MeshBuilder, p: Cd742UnderPaint, k: Cd742Class): void {
  const [x0, x1] = k.twinLamp ? [-0.95, 1.3] : [-1.35, 0.95];
  // a long box with its lower (and on the 740 and 742 its upper) edges cut off
  const h = k.twinLamp ? [[0.42, 0.95], [0.78, 1.36], [1.2, 1.36]] : [[0.42, 1.12], [0.52, 1.3], [0.96, 1.36], [1.18, 1.1]];
  const q: Ring = [...h.map(([y, z]): [number, number] => [z!, y!]), ...[...h].reverse().map(([y, z]): [number, number] => [-z!, y!])];
  m.sweep(p.tank, "x", q, x0!, q, x1!);
  if (k.twinLamp)
    for (const s of [-1, 1]) {
      const at = wallAt(s, 1.36), n: Vec3 = [0, 0, s];
      surfaceDecal(m, `${p.tank}Seam`, at, n, [rect(0.17, 0.79, 0.184, 1.19), ...[-0.4, 0.75].flatMap((x) => [0, 1, 2].map((i) => rect(x - 0.17, 1.02 + i * 0.045, x + 0.17, 1.04 + i * 0.045)))], 0.004);
    }
  block(m, "underframe", x0! + 0.1, x1! - 0.1, 1.16, 1.22, -0.8, 0.8);
}

function bogie(m: MeshBuilder, xc: number, p: Cd742UnderPaint, k: Cd742Class): void {
  const R = 0.5, N = 20, ay = R * Math.cos(Math.PI / N);
  for (const dx of [-1.2, 1.2])
    m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -1.0, axle, 1.0);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        sweepZ(m, "wheel", ngon(16, R * 0.8, 0, x, ay), side(s, 0.8, 0.82));
        m.scope("axle box", () => {
          sweepZ(m, p.bogie, ngon(10, 0.17, 0, x, ay), side(s, 0.82, 1.08));
          sweepZ(m, "steel", ngon(8, 0.08, 0, x, ay), side(s, 1.08, 1.1));
          coil(m, "spring", x + Math.sign(dx) * 0.27, s * 0.97, ay - 0.12, 0.9, 0.09, 3, 6);
        });
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const top = 1.04, end = 0.82, low = 0.42;
      const at = wallAt(s, 1.14), n: Vec3 = [0, 0, s];
      const q: Ring = [[-1.72, end], [-1.05, end], [-0.55, low], [0.55, low], [1.05, end], [1.72, end], [1.72, top], [-1.72, top]];
      sweepZ(m, p.bogie, q.map(([u, v]): [number, number] => [xc + u, v]), side(s, 1.08, 1.14));
      const line = (a: [number, number], b: [number, number]): Ring => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * 0.022, ny = ((b[0] - a[0]) / l) * 0.022;
        return [[xc + a[0], a[1]], [xc + b[0], b[1]], [xc + b[0] + nx, b[1] + ny], [xc + a[0] + nx, a[1] + ny]];
      };
      m.scope("edge line", () => surfaceDecal(m, p.edge, at, n, [line([-1.7, end], [-1.05, end]), line([-1.05, end], [-0.55, low]), line([-0.55, low], [0.55, low]), line([0.55, low], [1.05, end]), line([1.05, end], [1.7, end])], 0.004));
      for (const d of [-0.42, 0.42]) sweepZ(m, p.bogie, ngon(8, 0.07, 0, xc + d, 0.62), side(s, 1.13, 1.18));
      // the 743's sand boxes over the frame's ends
      if (k.twinLamp) for (const d of [-1, 1]) {
        const [a, b] = d > 0 ? [xc + 1.02, xc + 1.6] : [xc - 1.6, xc - 1.02];
        m.scope("sand box", () => block(m, p.bogie, a, b, 0.78, 1.12, ...side(s, 1.12, 1.36)));
      }
    }
    for (const x of [xc - 0.45, xc + 0.45]) block(m, "bogie", x - 0.08, x + 0.08, 0.7, 0.95, -1.09, 1.09);
    for (const x of [xc - 1.68, xc + 1.68]) block(m, "bogie", x - 0.03, x + 0.03, 0.84, 1.0, -1.09, 1.09);
  });
  m.scope("secondary suspension", () => { for (const s of [-1, 1]) for (const d of [-0.32, 0.32]) coil(m, "spring", xc + d, s * 1.05, 0.98, 1.3, 0.14, 3, 8); });
}

/** The walkway rails: a loop at each corner of both ends, one down each side of the steps, and the long ones beside the hood. */
function railings(m: MeshBuilder, rail: string): void {
  const run = (pts: Vec3[], r = 0.019) => { for (let i = 1; i < pts.length; i++) m.rod(rail, pts[i - 1]!, pts[i]!, r, 6); };
  const Z = 1.49, T = 2.9, M = 2.36;
  for (const s of [-1, 1]) {
    for (const e of [-1, 1])
      m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
        const x = e * 6.17, y0 = DECK - 0.01;
        run([[x, y0, s * 0.62], [x, 2.38, s * 0.62], [x, 2.58, s * 0.48], [x, T - 0.07, s * 0.48], [x, T, s * 0.55], [x, T, s * 1.38], [e * 6.08, T, s * Z], [e * 5.92, T, s * Z], [e * 5.84, T - 0.08, s * Z], [e * 5.84, 0.98, s * Z]]);
        run([[x, y0, s * 1.36], [x, T, s * 1.36]], 0.016);
        run([[x, M, s * 0.62], [x, M, s * 1.36]], 0.014);
        run([[e * 5.84, 1.0, s * Z], [e * 5.84, 1.0, s * 1.4]], 0.016);
      });
    m.scope(`cab door ${s > 0 ? "right" : "left"}`, () => {
      run([[5.38, 1.0, s * Z], [5.38, T - 0.08, s * Z], [5.3, T, s * Z], [CAB[1] + 0.14, T, s * Z], [CAB[1] + 0.06, T - 0.08, s * Z], [CAB[1] + 0.06, DECK - 0.01, s * Z]]);
      run([[5.38, M, s * Z], [CAB[1] + 0.06, M, s * Z]], 0.014);
    });
    m.scope(`walkway ${s > 0 ? "right" : "left"}`, () => {
      const a = CAB[0] - 0.08;
      run([[a, DECK - 0.01, s * Z], [a, T - 0.08, s * Z], [a - 0.08, T, s * Z], [-5.3, T, s * Z], [-5.38, T - 0.08, s * Z], [-5.38, 1.0, s * Z]]);
      run([[a, M, s * Z], [-5.38, M, s * Z]], 0.014);
      for (const x of [1.5, 0.35, -0.8, -1.95, -3.1, -4.25]) run([[x, DECK - 0.01, s * Z], [x, T, s * Z]], 0.016);
    });
  }
  m.scope("chains", () => {
    for (const e of [-1, 1]) {
      const x = e * 6.17;
      run([[x, 2.72, -0.48], [x, 2.6, -0.28], [x, 2.55, 0], [x, 2.6, 0.28], [x, 2.72, 0.48]], 0.011);
    }
  });
}

export function cd742Under(m: MeshBuilder, p: Cd742UnderPaint, k: Cd742Class, rail: string, number: string): void {
  m.scope("frame", () => frame(m, p, k));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => end(m, e, p, number));
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT, p, k))); });
  m.scope("fuel tank", () => tank(m, p, k));
  m.scope("railings", () => railings(m, rail));
}
