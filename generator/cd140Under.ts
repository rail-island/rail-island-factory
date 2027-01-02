// What the CD 140 (cd140.ts) stands on, measured on the same photographs as the body (cd140Body.ts;
// photo-140-004-praha-vrsovice-2019-05-02-01 to -03.jpg side on): the blue buffer beam flush with the
// body's sides, its riveted coupler plate, round buffers, hoses and the heating cable, the plough with
// its ridge and slots, and the bogies: round axle boxes between winged spring seats with a coil on each,
// the body's long leaf pack slung from hangers, brake gear, spoked wheels with pale tyres; between them
// the battery box, the sand boxes and the junction boxes under the jacking brackets.
// Metres over the rail and from the middle: beam 0.90 to 1.29, buffers 0.44 round at 1.023, plough 2.6
// wide from 0.12, wheels 1.25, wheelbase 3.33, pivots 8.17 apart.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { FOOT, words } from "./cd140Body.ts";
import { boss } from "./cd130Body.ts";

export const BUFFERS = 15.74 / 2, PIVOT = 8.17 / 2, HALF_BASE = 1.665, WHEEL = 0.625;
const BEAM = 7.34;
/** Half the beam's width at its front; it runs back to the body's side. */
const SIDE = 1.385;

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

function beam(m: MeshBuilder, e: number): void {
  const n: Vec3 = [e, 0, 0];
  m.scope("beam", () => {
    // tapering from the body's sides, its lower corners cut
    const q = (w: number): Ring => [[-w + 0.1, 0.9], [w - 0.1, 0.9], [w, 0.99], [w, 1.29], [-w, 1.29], [-w, 0.99]];
    m.sweep("blue", "x", q(1.468), e * 6.5, q(SIDE), e * BEAM);
  });
  m.scope("beam marks", () => {
    for (const s of [-1, 1]) {
      const at: Place = (x, y, d) => [x, y, s * (1.468 - ((Math.abs(x) - 6.5) / (BEAM - 6.5)) * (1.468 - SIDE) + d)];
      if (s === e) {
        // the maker's red plate, on the side with the cab window
        const [a, b] = pair(e, 6.93, 7.3);
        surfacePanel(m, "white", at, [0, 0, s], rect(a, 1.1, b, 1.26), -0.004, 0.006);
        surfacePanel(m, "plateRed", at, [0, 0, s], rect(a + 0.01, 1.11, b - 0.01, 1.25), 0, 0.01);
        words(m, "white", at, [0, 0, s], "PLZEN", (a + b) / 2, 1.16, 0.036, 0.013, s < 0);
        const line: Ring[] = [];
        for (let i = 0; i < 15; i++) if (i !== 6) line.push(rect(a + 0.035 + i * 0.0205, 1.197, a + 0.049 + i * 0.0205, 1.227));
        surfaceDecal(m, "white", at, [0, 0, s], line, 0.013);
      } else {
        // the painter's table
        const [a, b] = pair(e, 6.72, 7.13), lines: Ring[] = [];
        for (const y of [1.125, 1.173, 1.221]) lines.push(rect(a, y - 0.003, b, y + 0.003));
        for (let i = 0; i <= 4; i++) { const x = a + ((b - a) * i) / 4; lines.push(rect(x - 0.003, 1.129, x + 0.003, 1.217)); }
        surfaceDecal(m, "white", at, [0, 0, s], lines, 0.005);
        surfaceDecal(m, "white", at, [0, 0, s], [rect(a, 1.08, b, 1.1)], 0.005);
      }
    }
  });
  m.scope("riveted plate", () => {
    surfacePanel(m, "blue", faceAt(e, BEAM), n, rect(-0.36, 0.855, 0.36, 1.218), -0.02, 0.02);
    const plate = faceAt(e, BEAM + 0.02), bolts: Ring[] = [];
    for (const y of [0.885, 1.188]) for (let i = 0; i < 7; i++) bolts.push(ngon(3, 0.025, 0, -0.322 + i * 0.1073, y));
    for (const z of [-0.322, 0.322]) for (const y of [0.985, 1.085]) bolts.push(ngon(4, 0.02, 0, z, y));
    surfaceDecal(m, "blueSeam", plate, n, bolts, 0.004);
    surfaceDecal(m, "blueSeam", plate, n, [roundRect(-0.285, 0.285, 0.955, 1.15, 0.08, 2)], 0.004);
    surfaceDecal(m, "blue", plate, n, [roundRect(-0.268, 0.268, 0.972, 1.133, 0.07, 2)], 0.008);
    surfaceDecal(m, "slot", plate, n, [rect(-0.075, 0.99, 0.075, 1.115)], 0.012);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * 0.875, y = 1.023;
        const tube = (mat: string, r0: number, r1: number, a: number, b: number, caps: boolean): void => m.sweep(mat, "x", ngon(9, r0, 0, z, y), e * a, ngon(9, r1, 0, z, y), e * b, caps);
        block(m, "bufferBlack", ...pair(e, BEAM - 0.01, BEAM + 0.03), y - 0.17, y + 0.17, z - 0.17, z + 0.17);
        surfaceDecal(m, "rivet", faceAt(e, BEAM + 0.03), n, [[-0.145, -0.145], [0.145, -0.145], [0.145, 0.145], [-0.145, 0.145]].map(([a, b]): Ring => ngon(4, 0.02, 0, z + a!, y + b!)), 0.004);
        tube("bufferBlack", 0.14, 0.11, BEAM + 0.03, BUFFERS - 0.11, false);
        tube("bufferBlack", 0.11, 0.2, BUFFERS - 0.11, BUFFERS - 0.04, false);
        m.scope("head", () => m.sweep("bufferFace", "x", ngon(16, 0.225, 0, z, y), e * (BUFFERS - 0.04), ngon(16, 0.225, 0, z, y), e * BUFFERS));
      });
  });
  m.scope("coupling", () => {
    const x = e * (BEAM + 0.17);
    // the hook, its links down to the screw and the shackle hanging from it
    m.sweep("coupler", "z", [[e * (BEAM + 0.02), 1.02], [e * (BEAM + 0.17), 1.0], [e * (BEAM + 0.24), 1.05], [e * (BEAM + 0.15), 1.09], [e * (BEAM + 0.02), 1.085]], -0.035, [[e * (BEAM + 0.02), 1.02], [e * (BEAM + 0.17), 1.0], [e * (BEAM + 0.24), 1.05], [e * (BEAM + 0.15), 1.09], [e * (BEAM + 0.02), 1.085]], 0.035);
    m.rod("coupler", [e * (BEAM + 0.2), 1.03, 0], [e * (BEAM + 0.24), 1.15, 0], 0.03, 4);
    for (const z of [-0.06, 0.06]) m.rod("coupler", [x, 1.07, z], [x, 0.74, z], 0.02, 4, false);
    m.rod("coupler", [x, 1.06, -0.08], [x, 1.06, 0.08], 0.024, 4);
    m.rod("coupler", [x, 0.74, -0.1], [x, 0.74, 0.1], 0.032, 4);
    m.rod("coupler", [x, 0.78, 0], [x, 0.4, 0], 0.026, 5, false);
    m.rod("coupler", [x, 0.43, -0.1], [x, 0.43, 0.1], 0.034, 4);
    m.rod("coupler", [x, 0.43, -e * 0.08], [x + e * 0.02, 0.46, -e * 0.24], 0.014, 4);
    for (const z of [-0.07, 0.07]) m.rod("coupler", [x, 0.43, z], [x + e * 0.01, 0.22, z * 0.5], 0.018, 4, false);
    m.rod("coupler", [x + e * 0.01, 0.22, -0.05], [x + e * 0.01, 0.22, 0.05], 0.022, 4);
  });
  const hose = (mat: string, r: number, pts: ReadonlyArray<readonly [number, number, number]>): void => {
    for (let i = 1; i < pts.length; i++) {
      // each length runs on a little into the next, so that the bends close
      const [a, b] = [pts[i - 1]!, pts[i]!], k = (r * 0.45) / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [(b[0] - a[0]) * k, (b[1] - a[1]) * k, (b[2] - a[2]) * k] as const;
      m.rod(mat, [e * (a[0] - d[0]), a[1] - d[1], -e * (a[2] - d[2])], [e * (b[0] + d[0]), b[1] + d[1], -e * (b[2] + d[2])], r, 4, false);
    }
  };
  m.scope("hoses", () => {
    // the main pipe along the beam's foot and the cocks on it; z to the viewer's right
    m.rod("blue", [e * (BEAM - 0.03), 0.87, -1.1], [e * (BEAM - 0.03), 0.87, 1.1], 0.022, 5);
    for (const [z, mat, lean] of [[-0.51, "cockRed", -0.03], [0.47, "cockRed", 0.05], [0.66, "cockYellow", 0.05]] as const) {
      const x = BEAM + 0.05;
      hose(mat, 0.03, [[BEAM - 0.02, 0.9, z], [x + 0.04, 0.885, z], [x + 0.06, 0.84, z]]);
      hose(mat, 0.014, [[x, 0.9, z - 0.05], [x + 0.02, 1.0, z - 0.04]]);
      hose("hose", 0.03, [[x + 0.06, 0.84, z], [x + 0.1, 0.72, z + lean], [x + 0.08, 0.55, z + lean * 1.6], [x + 0.03, 0.44, z + lean]]);
      hose(mat, 0.032, [[x + 0.03, 0.45, z + lean], [x + 0.02, 0.37, z + lean * 0.6]]);
    }
  });
  m.scope("heating cable", () => {
    const x = BEAM - 0.1, z = -e * 1.19;
    m.prism("bufferBlack", ngon(8, 0.06, 0, e * x, z), 1.285, 1.49);
    block(m, "bufferBlack", ...pair(e, x - 0.03, x + 0.03), 1.33, 1.38, z - 0.1, z + 0.1);
    hose("cockRed", 0.034, [[x + 0.02, 1.33, 1.19], [x + 0.14, 1.27, 1.2], [x + 0.15, 1.08, 1.2]]);
    hose("hose", 0.03, [[x + 0.15, 1.08, 1.2], [x + 0.16, 0.7, 1.24], [x + 0.14, 0.45, 1.2], [x + 0.12, 0.35, 1.07], [x + 0.11, 0.42, 0.93], [x + 0.09, 0.62, 0.86], [x + 0.05, 0.76, 0.85]]);
    block(m, "bufferBlack", ...pair(e, x - 0.05, x + 0.1), 0.74, 0.83, -e * 0.85 - 0.08, -e * 0.85 + 0.08);
  });
  m.scope("shunter's step", () => {
    // on its strut by the plough, on the viewer's left
    const z = e * 1.17;
    m.rod("steel", [e * (BEAM - 0.05), 0.92, z - e * 0.06], [e * (BEAM + 0.06), 0.46, z], 0.022, 5);
    block(m, "coupler", ...pair(e, BEAM - 0.02, BEAM + 0.2), 0.44, 0.46, z - 0.14, z + 0.14);
  });
}

/** Keeps the part of a convex outline where a u + b v <= c. */
function cut(poly: Ring, a: number, b: number, c: number): Ring {
  const out: Ring = [];
  const f = (q: [number, number]) => a * q[0] + b * q[1] - c;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!, fp = f(p), fq = f(q);
    if (fp <= 1e-9) out.push(p);
    if ((fp < -1e-9 && fq > 1e-9) || (fp > 1e-9 && fq < -1e-9)) { const t = fp / (fp - fq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
  }
  return out;
}

const KNEE = 0.38, WRAP = 1.05;
/** The plough: nearly straight across behind its low ridge, its ends bent back, hollow from top to foot. */
function plough(m: MeshBuilder, e: number): void {
  const lean = (y: number): number => (y <= KNEE ? ((y - 0.12) / (KNEE - 0.12)) * 0.13 : 0.13 + ((y - KNEE) / 0.42) * 0.08);
  const at: Place = (z, y, d) => { const a = Math.abs(z); return [e * (7.34 - 0.2 * a - 1.05 * Math.max(0, a - WRAP) - lean(y) + d), y, z]; };
  const half: Ring = [[0, 0.12], [1.17, 0.175], [1.355, 0.34], [1.365, 0.79], [0, 0.85]];
  const halves = (q: Ring): Ring[] => [cut(q, 0, 1, KNEE), cut(q, 0, -1, -KNEE)].flatMap((r) => [cut(r, 1, 0, WRAP), cut(r, -1, 0, -WRAP)]).filter((r) => r.length >= 3);
  const mirror = (q: Ring): Ring => q.map(([u, v]): [number, number] => [-u, v]).reverse();
  const both = (qs: Ring[]): Ring[] => qs.flatMap((q) => [q, mirror(q)]);
  const cells = both(halves(half));
  m.scope("plate", () => {
    surfaceDecal(m, "blue", at, [e, 0, 0], cells, 0.03);
    surfaceDecal(m, "underframe", at, [-e, 0, 0], cells, 0);
    const foot = 0.12 + (0.055 * WRAP) / 1.17, head = 0.85 - (0.06 * WRAP) / 1.365;
    const edge: Ring = [[0, 0.12], [WRAP, foot], [1.17, 0.175], [1.355, 0.34], [1.355 + (0.01 * 0.04) / 0.45, KNEE], [1.365, 0.79], [WRAP, head], [0, 0.85]];
    for (const s of [-1, 1]) for (let i = 1; i < edge.length; i++) {
      const [a, b] = [edge[i - 1]!, edge[i]!];
      const nn: Vec3 = [0, -(b[0] - a[0]), s * (b[1] - a[1])];
      const q = (u: number, v: number, d: number) => at(s * u, v, d);
      m.facets("blue", [q(...a, 0), q(...b, 0), q(...b, 0.03), q(...a, 0), q(...b, 0.03), q(...a, 0.03)], nn);
    }
    surfaceDecal(m, "blueSeam", at, [e, 0, 0], [cut([[-0.006, 0.13], [0.006, 0.13], [0.006, 0.84], [-0.006, 0.84]], 0, 1, KNEE), cut([[-0.006, 0.13], [0.006, 0.13], [0.006, 0.84], [-0.006, 0.84]], 0, -1, -KNEE)], 0.0325);
  });
  m.scope("slots", () => surfaceDecal(m, "slot", at, [e, 0, 0], [0.16, 0.32, 0.475].flatMap((z) => both(halves(roundRect(z - 0.036, z + 0.036, 0.18, 0.46, 0.034, 2)))), 0.034));
  m.scope("cheeks", () => {
    // plates from its outer edges up to the beam
    for (const s of [-1, 1]) sweepZ(m, "blue", [[e * 6.53, 0.6], [e * 6.64, 0.6], [e * 6.76, 0.95], [e * 6.53, 0.95]], side(s, 1.31, 1.345));
    for (const z of [-0.6, 0.6]) block(m, "underframe", ...pair(e, 6.7, 6.84), 0.6, 0.94, z - 0.05, z + 0.05);
  });
}

// --- the bogies ------------------------------------------------------------------------------

/** A coil spring as a stack of waists, its ends in the seat below and the frame above. */
function coils(m: MeshBuilder, x: number, z: number): void {
  const ring = (i: number): Ring => ngon(5, i % 2 ? 0.14 : 0.1, 0.3, x, z);
  for (let i = 0; i < 4; i++) m.loft("spring", ring(i), 0.55 + i * 0.077, ring(i + 1), 0.55 + (i + 1) * 0.077, false);
}

function wheel(m: MeshBuilder, x: number, s: number): void {
  const N = 20, ay = WHEEL * Math.cos(Math.PI / N);
  const tread = ngon(N, WHEEL, Math.PI / N, x, ay), [z0, z1] = side(s, 0.665, 0.8);
  m.sweep("steel", "z", tread, z0, tread, z1, false);
  surfaceDecal(m, "wheel", (u, v) => [u, v, s * 0.665], [0, 0, -s], [tread], 0);
  const at: Place = (u, v, d) => [u, v, s * (0.8 + d)], n: Vec3 = [0, 0, s];
  surfaceDecal(m, "tyre", at, n, [tread], 0);
  surfaceDecal(m, "slot", at, n, [ngon(14, 0.52, 0, x, ay)], 0.008);
  const spokes: Ring[] = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8 + 0.03) * 2 * Math.PI, [u, v] = [Math.cos(a), Math.sin(a)], q = (r: number, w: number): [number, number] => [x + u * r - v * w, ay + v * r + u * w];
    spokes.push([q(0.14, -0.04), q(0.5, -0.026), q(0.5, 0.026), q(0.14, 0.04)]);
  }
  surfaceDecal(m, "wheel", at, n, spokes, 0.014);
  surfaceDecal(m, "wheel", at, n, [ngon(8, 0.17, 0, x, ay)], 0.018);
}

function bogie(m: MeshBuilder, xc: number): void {
  const N = 20, ay = WHEEL * Math.cos(Math.PI / N), out = Math.sign(xc);
  for (const dx of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = xc + dx;
      m.rod("steel", [x, ay, -0.67], [x, ay, 0.67], 0.09, 4, false);
      for (const s of [-1, 1]) {
        m.scope("wheel", () => wheel(m, x, s));
        m.scope("axle box", () => {
          // round and flanged, a six-sided cover with its red cap in the middle
          boss(m, "bogieLight", "z", ngon(11, 0.265, 0, x, ay + 0.01), s * 0.9, s * 1.11);
          surfaceDecal(m, "bogie", wallAt(s, 1.11), [0, 0, s], [ngon(10, 0.205, 0, x, ay + 0.01)], 0.004);
          boss(m, "bogieLight", "z", ngon(6, 0.14, Math.PI / 6, x, ay + 0.01), s * 1.11, s * 1.18);
          surfaceDecal(m, "capRed", wallAt(s, 1.18), [0, 0, s], [ngon(6, 0.04, 0, x, ay + 0.01)], 0.004);
          // a block on its top, under the frame
          block(m, "bogieLight", x - 0.07, x + 0.07, ay + 0.17, ay + 0.27, ...side(s, 1.06, 1.16));
        });
        m.scope("spring seats", () => {
          // wings either side, falling from the box to a flat seat with the coil on it
          for (const k of [-1, 1]) {
            sweepZ(m, "bogieLight", [[x + k * 0.2, 0.44], [x + k * 0.4, 0.44], [x + k * 0.4, 0.59], [x + k * 0.2, 0.8]], side(s, 1.0, 1.07));
            sweepZ(m, "bogieLight", [[x + k * 0.4, 0.44], [x + k * 0.64, 0.44], [x + k * 0.64, 0.545], [x + k * 0.4, 0.59]], side(s, 0.8, 1.07));
          }
        });
        m.scope("coils", () => { for (const d of [-0.44, 0.44]) coils(m, x + d, s * 0.92); });
      }
      const motor = ngon(6, 0.38, 0, x - Math.sign(dx) * 0.58, ay + 0.03);
      m.sweep("bogie", "z", motor, -0.6, motor, 0.6);
    });
  m.scope("frame", () => {
    const L = HALF_BASE + 0.72;
    for (const s of [-1, 1]) {
      // a deep beam along the coils' tops, dropping between the axles
      const q: Ring = [[xc - 1.0, 0.62], [xc + 1.0, 0.62], [xc + 1.12, 0.84], [xc - 1.12, 0.84]];
      sweepZ(m, "bogie", q, side(s, 0.84, 0.98));
      block(m, "bogie", xc - L, xc + L, 0.84, 0.91, ...side(s, 0.8, 1.06));
      // guides between each box and its coils
      for (const dx of [-HALF_BASE, HALF_BASE]) block(m, "bogieLight", xc + dx * 1.41 - 0.03, xc + dx * 1.41 + 0.03, 0.48, 0.85, ...side(s, 0.96, 1.04));
    }
    for (const d of [-L + 0.05, L - 0.05]) block(m, "bogie", xc + d - 0.06, xc + d + 0.06, 0.66, 0.86, -0.84, 0.84);
    block(m, "bogie", xc - 0.3, xc + 0.3, 0.5, 0.86, -0.85, 0.85);
  });
  m.scope("body support", () => {
    for (const s of [-1, 1]) {
      for (const d of [-0.7, 0.7]) {
        // a console tapering down to a pair of hanger plates with their pins
        sweepZ(m, "bogieLight", [[xc + d - 0.19, 0.84], [xc + d + 0.19, 0.84], [xc + d + 0.08, 0.64], [xc + d - 0.08, 0.64]], side(s, 1.06, 1.24));
        block(m, "bogieLight", xc + d - 0.07, xc + d + 0.07, 0.23, 0.66, ...side(s, 1.14, 1.24));
        surfaceDecal(m, "slot", wallAt(s, 1.24), [0, 0, s], [rect(xc + d - 0.03, 0.34, xc + d + 0.03, 0.52)], 0.004);
        surfaceDecal(m, "bogie", wallAt(s, 1.24), [0, 0, s], [0.28, 0.58].map((y): Ring => ngon(6, 0.045, 0, xc + d, y)), 0.004);
        // the safety strap beside it
        m.rod("bogieLight", [xc + d * 0.79, 0.86, s * 1.27], [xc + d * 0.79, 0.17, s * 1.27], 0.02, 4, false);
      }
      // the leaf pack, its clip in the middle
      for (const [k, len] of [0.66, 0.5, 0.32].entries()) block(m, "leaf", xc - len, xc + len, 0.225 + k * 0.06, 0.277 + k * 0.06, ...side(s, 1.08, 1.22));
      block(m, "bogieLight", xc - 0.055, xc + 0.055, 0.2, 0.56, ...side(s, 1.06, 1.24));
    }
  });
  m.scope("brake gear", () => {
    for (const s of [-1, 1]) {
      // blocks against the treads and the long pull rod
      for (const dx of [-HALF_BASE, HALF_BASE]) {
        const x = xc + dx;
        // the ones between the axles hide behind the motors
        for (const k of [Math.sign(dx)]) {
          const q = (r: number, a: number): [number, number] => [x + k * r * Math.cos(a), ay + r * Math.sin(a)];
          sweepZ(m, "brake", [q(0.635, -0.32), q(0.7, -0.28), q(0.71, 0.2), q(0.635, 0.24)], side(s, 0.67, 0.79));
        }
      }
      m.rod("bogieLight", [xc - HALF_BASE - 0.75, 0.3, s * 0.87], [xc + HALF_BASE + 0.75, 0.3, s * 0.87], 0.018, 4, false);
    }
  });
  m.scope("sand pipes", () => { for (const s of [-1, 1]) for (const k of [-1, 1]) { const x = xc + k * (HALF_BASE + 0.72); m.rod("bogieLight", [x, 0.6, s * 0.76], [x - k * 0.1, 0.13, s * 0.74], 0.024, 4); } });
  m.scope("earthing cables", () => {
    for (const s of [-1, 1]) {
      const x = xc - out * HALF_BASE, k = out;
      const pts: Vec3[] = [[x + k * 0.7, 0.9, s * 1.08], [x + k * 0.69, 0.66, s * 1.14], [x + k * 0.5, 0.53, s * 1.18], [x + k * 0.12, 0.74, s * 1.17]];
      for (let i = 1; i < pts.length; i++) m.rod("hose", pts[i - 1]!, pts[i]!, 0.017, 4, false);
    }
  });
}

// --- between and beside the bogies, on the body ------------------------------------------------

/** A sand box: a funnel with a sloping shoulder and an oval lid on it. */
function sandBox(m: MeshBuilder, x0: number, x1: number, s: number): void {
  const mid = (x0 + x1) / 2, z = s * 1.38;
  // in section across the body: the sloping shoulder, the front, the funnel back to its spout
  const r = (x: number, t: number): Ring => { const a = mid + (x0 - mid) * t, b = mid + (x1 - mid) * t; const f = z - s * (1 - t) * 0.25 + x, [p, q] = s < 0 ? [a, b] : [b, a]; return [[p, s * 0.95], [q, s * 0.95], [q, f], [p, f]]; };
  m.cap("equipGrey", r(0, 0.24), 0.42, false);
  m.loft("equipGrey", r(0, 0.24), 0.42, r(0, 1), 0.62, false);
  m.loft("equipGrey", r(0, 1), 0.62, r(0, 1), 0.74, false);
  m.loft("equipGrey", r(0, 1), 0.74, r(-s * 0.16, 1), 0.86);
  const slope: Place = (u, v, d) => [u, 0.74 + v * 0.12 + d * 0.8, z - s * v * 0.16 + s * d * 0.6];
  surfaceDecal(m, "equipEdge", slope, [0, 0.8, s * 0.6], [roundRect(mid - 0.165, mid + 0.165, 0.18, 0.88, 0.3, 1)], 0.006);
  surfaceDecal(m, "equipLight", slope, [0, 0.8, s * 0.6], [roundRect(mid - 0.15, mid + 0.15, 0.25, 0.81, 0.24, 1)], 0.011);
  surfaceDecal(m, "equipEdge", wallAt(s, 1.38), [0, 0, s], [rect(x0, 0.725, x1, 0.74)], 0.004);
  m.rod("equipEdge", [mid, 0.44, s * 1.08], [mid, 0.3, s * 1.0], 0.038, 4, false);
}

function middle(m: MeshBuilder): void {
  block(m, "underframe", -1.72, 1.72, 0.5, FOOT + 0.01, -0.8, 0.8);
  for (const e of [-1, 1]) block(m, "underframe", ...pair(e, 6.55, 6.68), 0.62, FOOT + 0.02, -0.9, 0.9);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right boxes" : "left boxes", () => {
      const span = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      m.scope("battery box", () => {
        const [x0, x1] = span(-0.92, 0.7), at = wallAt(s, 1.38), n: Vec3 = [0, 0, s];
        block(m, "equipGrey", x0, x1, 0.42, 0.9, ...side(s, 0.8, 1.38));
        block(m, "equipEdge", x0 - 0.04, x1 + 0.04, 0.36, 0.42, ...side(s, 0.85, 1.36));
        // three ribs, the rivets, hinges along the foot, the warning triangle
        for (const y of [0.51, 0.655, 0.8]) surfacePanel(m, "equipLight", at, n, rect(x0 + 0.1, y - 0.019, x1 - 0.1, y + 0.019), 0, 0.016);
        const dots: Ring[] = [];
        for (let i = 0; i < 7; i++) for (const y of [0.45, 0.875]) dots.push(ngon(3, 0.014, 0, x0 + 0.05 + (i * (x1 - x0 - 0.1)) / 6, y));
        surfaceDecal(m, "equipEdge", at, n, dots, 0.004);
        surfaceDecal(m, "equipEdge", at, n, [0.2, 0.6, 1.0, 1.4].map((d): Ring => rect(x0 + d - 0.045, 0.421, x0 + d + 0.045, 0.452)), 0.008);
        const u = span(-0.16, -0.16)[0];
        surfaceDecal(m, "slot", at, n, [[[u - 0.066, 0.69], [u + 0.066, 0.69], [u, 0.776]]], 0.005);
        surfaceDecal(m, "warnYellow", at, n, [[[u - 0.053, 0.697], [u + 0.053, 0.697], [u, 0.764]]], 0.008);
        surfaceDecal(m, "white", at, n, [rect(u + s * 0.1, 0.722, u + s * 0.26, 0.75), rect(u + s * 0.28, 0.708, u + s * 0.32, 0.764)], 0.005);
      });
      for (const [k, [a, b]] of ([[0.97, 1.49], [-1.72, -1.2], [6.08, 6.48], [-6.48, -6.08]] as const).entries())
        m.scope(k < 2 ? "sand box" : "outer sand box", () => sandBox(m, ...span(a, b), s));
      for (const e of [-1, 1])
        m.scope("junction box", () => {
          // hung under the jacking bracket, a pipe out of either end
          const x = e * 4.085;
          block(m, "equipGrey", x - 0.195, x + 0.195, 0.515, 0.775, ...side(s, 1.27, 1.42));
          block(m, "equipEdge", x - 0.21, x + 0.21, 0.765, 0.79, ...side(s, 1.26, 1.435));
          surfaceDecal(m, "equipEdge", wallAt(s, 1.42), [0, 0, s], [[-0.17, 0.54], [0, 0.54], [0.17, 0.54], [-0.17, 0.735], [0.17, 0.735]].map(([u, v]): Ring => ngon(3, 0.017, 0, x + u!, v!)), 0.004);
          m.rod("equipEdge", [x - 0.28, 0.73, s * 1.34], [x + 0.28, 0.73, s * 1.34], 0.02, 4);
          // the lantern by the ladder
          const l = e * 4.9;
          m.loft("equipLight", ngon(6, 0.03, 0, l, s * 1.4), 0.78, ngon(6, 0.052, 0, l, s * 1.4), FOOT + 0.01, false);
          m.cap("equipLight", ngon(6, 0.03, 0, l, s * 1.4), 0.78, false);
        });
    });
  m.scope("reservoirs", () => { for (const z of [-0.5, 0.5]) { const q = ngon(10, 0.19, 0, z, 0.4); m.sweep("bogie", "x", q, -1.5, q, 1.5); } });
}

export function cd140Under(m: MeshBuilder): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => { beam(m, e); m.scope("plough", () => plough(m, e)); });
  m.scope("middle", () => middle(m));
}
export function cd140Bogies(m: MeshBuilder): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT)));
}
