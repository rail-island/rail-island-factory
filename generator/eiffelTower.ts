// The Eiffel Tower (tower-eiffel): the 1889 wrought-iron lattice tower in metres,
// 330 m to the antenna tip, its four piers on a 125 m square. Node-free; see
// docs/models/towers.md. A landmark: 20,000-30,000 triangles.
import { MeshBuilder, ngon, rect } from './meshBuilder.ts';
import type { MaterialSpec } from './meshBuilder.ts';
import type { Vec3 } from './meshCore.ts';
import { resolveParams, type ParamValues } from './design.ts';
import { arch, beam, face, TOWER_PALETTE } from './towerParts.ts';

const PALETTE: Record<string, MaterialSpec> = {
  ...TOWER_PALETTE,
  deck: { color: '#5f4c3d', metallic: .35 },
  glass: { color: '#3e5560', metallic: .3, glass: true },
};
const model = (): MeshBuilder => new MeshBuilder(PALETTE);

/** Monotone cubic (Fritsch-Carlson) through the points: a smooth profile with no overshoot. */
function profile(pts: [number, number][]): (y: number) => number {
  const n = pts.length, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1]! - ys[i]!) / (xs[i + 1]! - xs[i]!));
  const t: number[] = [d[0]!];
  for (let i = 1; i < n - 1; i++) t.push(d[i - 1]! * d[i]! <= 0 ? 0 : 2 / (1 / d[i - 1]! + 1 / d[i]!));
  t.push(d[n - 2]!);
  return (y) => {
    let i = 0;
    while (i < n - 2 && y > xs[i + 1]!) i++;
    const h = xs[i + 1]! - xs[i]!, s = Math.min(1, Math.max(0, (y - xs[i]!) / h));
    const s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * ys[i]! + (s3 - 2 * s2 + s) * h * t[i]! + (-2 * s3 + 3 * s2) * ys[i + 1]! + (s3 - s2) * h * t[i + 1]!;
  };
}

/** Half-width of the tower's outer edge at a height: the concave curve of the piers. */
export const EIFFEL_OUTER = profile([[0, 62.5], [30, 47], [57.6, 35], [90, 25.5], [115.7, 19.5], [160, 13.6], [200, 10.2], [240, 7.6], [276, 5.6], [284, 5.15]]);
/** Width of one pier (and, above the second floor, of one corner column). */
export const EIFFEL_PIER = profile([[0, 24], [57.6, 16], [115.7, 10], [200, 5.5], [276, 3.2], [284, 3]]);
const O = EIFFEL_OUTER, W = EIFFEL_PIER;
const inner = (y: number): number => O(y) - W(y);
const FIRST = 57.6, SECOND = 115.7, THIRD = 276, CROWN = 284;
/** Panel levels: twelve on the separate piers, fourteen on the joined shaft. */
const PIER_LEVELS = [4, 12, 20.5, 29.5, 38.5, 48, FIRST, 67, 76.5, 86, 96, 105.8, SECOND];
const SHAFT_LEVELS = [SECOND, 128.5, 141, 153.5, 166, 178.5, 191, 203.5, 216, 228.5, 241, 253.5, 265, THIRD, CROWN];

/** A light lattice member: a triangular tube with open ends (6 triangles). */
function strut(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, width: number): void {
  const d = b.map((v, i) => v - a[i]!) as Vec3, len = Math.hypot(...d);
  const n = d.map((v) => v / len) as Vec3;
  const up: Vec3 = Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
  const u0: Vec3 = [n[1] * up[2] - n[2] * up[1], n[2] * up[0] - n[0] * up[2], n[0] * up[1] - n[1] * up[0]];
  const ul = Math.hypot(...u0), u = u0.map((v) => v / ul) as Vec3;
  const v: Vec3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const r = width * .58;
  const ring = [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6].map((t) => a.map((x, i) => x + r * (Math.cos(t) * u[i]! + Math.sin(t) * v[i]!)) as Vec3);
  for (let j = 0; j < 3; j++) {
    const p = ring[j]!, q = ring[(j + 1) % 3]!;
    m.quad(mat, p, q, q.map((x, i) => x + d[i]!) as Vec3, p.map((x, i) => x + d[i]!) as Vec3);
  }
}
const mid = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const chord = (y: number): number => .5 + W(y) * .045;

/** The four corners of one pier's square section, outer corner first. */
function pierCorners(sx: number, sz: number, y: number): Vec3[] {
  const o = O(y), i = inner(y);
  return [[sx * o, y, sz * o], [sx * i, y, sz * o], [sx * i, y, sz * i], [sx * o, y, sz * i]];
}

/** One pier from the plinth to the crown: chords on its corners, braced faces between levels. */
function pier(m: MeshBuilder, sx: number, sz: number, levels: number[], faces: number[]): void {
  for (let k = 0; k + 1 < levels.length; k++) {
    const y0 = levels[k]!, y1 = levels[k + 1]!, a = pierCorners(sx, sz, y0), b = pierCorners(sx, sz, y1);
    const cw = chord((y0 + y1) / 2), dw = cw * .42;
    for (let c = 0; c < 4; c++) beam(m, 'iron', a[c]!, b[c]!, cw);
    for (const f of faces) {
      const q = (f + 1) % 4;
      strut(m, 'iron', a[f]!, a[q]!, cw * .6);
      if (W((y0 + y1) / 2) > 11) {
        // a wide face: two crossed bays either side of a vertical post
        const ma = mid(a[f]!, a[q]!), mb = mid(b[f]!, b[q]!);
        strut(m, 'iron', ma, mb, dw);
        strut(m, 'iron', a[f]!, mb, dw); strut(m, 'iron', ma, b[f]!, dw);
        strut(m, 'iron', ma, b[q]!, dw); strut(m, 'iron', a[q]!, mb, dw);
      } else {
        strut(m, 'iron', a[f]!, b[q]!, dw); strut(m, 'iron', a[q]!, b[f]!, dw);
      }
    }
  }
}

/** A square ring of floor between two half-widths. */
function ringFloor(m: MeshBuilder, mat: string, outer: number, innerHalf: number, y0: number, y1: number): void {
  const w = outer - innerHalf;
  for (const s of [-1, 1]) {
    m.box(mat, 0, s * (outer - w / 2), outer * 2, w, y0, y1);
    m.box(mat, s * (outer - w / 2), 0, w, outer * 2 - 2 * w, y0, y1);
  }
}

/** Posts and two rails round a square deck edge. */
function railing(m: MeshBuilder, half: number, y: number, h: number, spacing: number): void {
  for (let s = 0; s < 4; s++) {
    const n = Math.round(2 * half / spacing);
    for (let j = 0; j < n; j++) {
      const x = -half + j * 2 * half / n;
      strut(m, 'iron', face(s, x, y, half), face(s, x, y + h, half), .14);
    }
    beam(m, 'iron', face(s, -half, y + h, half), face(s, half, y + h, half), .16);
    strut(m, 'iron', face(s, -half, y + h * .5, half), face(s, half, y + h * .5, half), .08);
  }
}

/** The great lattice arch under the first floor on one face, with its spandrel posts. */
function greatArch(m: MeshBuilder, s: number): void {
  const spring = 9, crown = 50.5, depth = 3.2, a = inner(spring) + .6, segs = 24;
  const z = (y: number): number => O(y) - .8;
  const top = (t: number): Vec3 => { const y = spring + (crown - spring) * Math.sin(t); return face(s, a * Math.cos(t), y, z(y)); };
  const low = (t: number): Vec3 => { const y = spring - depth + (crown - spring) * Math.sin(t); return face(s, a * Math.cos(t), y, z(y)); };
  for (let i = 0; i < segs; i++) {
    const t0 = i * Math.PI / segs, t1 = (i + 1) * Math.PI / segs;
    beam(m, 'iron', top(t0), top(t1), 1.2);
    beam(m, 'iron', low(t0), low(t1), 1.0);
    strut(m, 'iron', low(t0), top(t0), .5);
    strut(m, 'iron', i % 2 ? low(t0) : top(t0), i % 2 ? top(t1) : low(t1), .45);
    // spandrel posts from the arch to the frieze over the middle of the span
    const x = a * Math.cos(t0);
    if (i > 0 && i % 2 === 0 && Math.abs(x) < 30) {
      const p = top(t0), yTop = 51.5;
      strut(m, 'iron', p, face(s, x, yTop, z(yTop)), .4);
    }
  }
}

export function eiffelTower(given?: ParamValues): MeshBuilder {
  resolveParams([], given);
  const m = model();
  m.scope('Masonry plinths', () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const c = 62.5 - 13;
      m.box('stone', sx * c, sz * c, 26, 26, 0, 2.5);
      m.box('stone', sx * (c - .4), sz * (c - .4), 24, 24, 2.5, 4);
    }
  });
  m.scope('Four curved lattice piers', () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) pier(m, sx, sz, PIER_LEVELS, [0, 1, 2, 3]);
  });
  m.scope('Great arches', () => { for (let s = 0; s < 4; s++) greatArch(m, s); });
  m.scope('First floor', () => {
    const half = O(FIRST) + .4;
    // the frieze girder round the floor, with its arcade of small arches
    for (let s = 0; s < 4; s++) {
      const zf = O(53.5) - .6, x0 = -zf;
      m.slab('deck', [face(s, x0, 51.5, zf), face(s, -x0, 51.5, zf), face(s, -x0, FIRST, zf), face(s, x0, FIRST, zf)], face(s, 0, 0, -1.1));
      for (let j = 0; j < 16; j++) {
        const x = x0 + (j + .5) * (2 * -x0) / 16;
        arch(m, 'iron', s, x, 52.3, 2.8, 4.2, zf + .05);
      }
    }
    ringFloor(m, 'deck', half, inner(FIRST) - .5, FIRST, FIRST + 1);
    railing(m, half - .3, FIRST + 1, 1.5, 3);
    // the glazed pavilions along each side, between the piers
    for (let s = 0; s < 4; s++) {
      const zi = inner(FIRST) + 2, zo = half - 3, xh = inner(FIRST) - 1.5;
      const corners = (y: number): Vec3[] => [face(s, -xh, y, zi), face(s, xh, y, zi), face(s, xh, y, zo), face(s, -xh, y, zo)];
      m.slab('glass', corners(FIRST + 1), [0, 4.2, 0]);
      m.slab('deck', [face(s, -xh - .4, FIRST + 5.2, zi - .4), face(s, xh + .4, FIRST + 5.2, zi - .4), face(s, xh + .4, FIRST + 5.2, zo + .4), face(s, -xh - .4, FIRST + 5.2, zo + .4)], [0, .5, 0]);
      for (let x = -xh + 2.4; x < xh - 1; x += 2.4) strut(m, 'iron', face(s, x, FIRST + 1, zo + .12), face(s, x, FIRST + 5.2, zo + .12), .16);
    }
  });
  m.scope('Joined shaft', () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) pier(m, sx, sz, SHAFT_LEVELS, [0, 3]);
    for (let s = 0; s < 4; s++) for (let k = 0; k + 1 < SHAFT_LEVELS.length; k++) {
      const y0 = SHAFT_LEVELS[k]!, y1 = SHAFT_LEVELS[k + 1]!, i0 = inner(y0), i1 = inner(y1);
      const p = (x: number, y: number): Vec3 => face(s, x, y, O(y) - chord(y) * .3);
      const w = .25 + W(y0) * .03;
      beam(m, 'iron', p(-i0, y0), p(i0, y0), w * 1.2);
      beam(m, 'iron', p(-i0, y0), p(i1, y1), w);
      beam(m, 'iron', p(i0, y0), p(-i1, y1), w);
      if (i0 > 6) {
        // the wider lower bays carry a centre post and a finer cross in each half
        strut(m, 'iron', p(0, y0), p(0, y1), w * .8);
        strut(m, 'iron', p(-i0, y0), p(0, y1), w * .6); strut(m, 'iron', p(0, y0), p(-i1, y1), w * .6);
        strut(m, 'iron', p(i0, y0), p(0, y1), w * .6); strut(m, 'iron', p(0, y0), p(i1, y1), w * .6);
      }
    }
  });
  m.scope('Second floor', () => {
    const half = O(SECOND) + .9;
    for (let s = 0; s < 4; s++) {
      const zf = O(113.5) - .2;
      m.slab('deck', [face(s, -zf, 112.6, zf), face(s, zf, 112.6, zf), face(s, zf, SECOND, zf), face(s, -zf, SECOND, zf)], face(s, 0, 0, -.9));
      for (let j = 0; j < 8; j++) arch(m, 'iron', s, -zf + (j + .5) * zf / 4, 113, 2.6, 2.4, zf + .05);
    }
    ringFloor(m, 'deck', half, 4.6, SECOND, SECOND + .9);
    // the enclosed lower level, the upper deck and the lift machinery house
    m.box('glass', 0, 0, 2 * (half - 2.6), 2 * (half - 2.6), SECOND + .9, 122.4, 0, false);
    m.box('deck', 0, 0, 2 * (half - 1.2), 2 * (half - 1.2), 122.4, 123.2);
    railing(m, half - .3, SECOND + .9, 1.4, 2.6);
    railing(m, half - 1.5, 123.2, 1.4, 2.6);
    m.box('deck', 0, 0, 8, 8, 123.2, 131.5);
    for (let s = 0; s < 4; s++) for (const x of [-2, 0, 2]) arch(m, 'glass', s, x, 126, 1.2, 3.6, 4.04);
  });
  m.scope('Third floor and summit', () => {
    m.box('deck', 0, 0, 17, 17, THIRD, THIRD + 1);
    m.box('glass', 0, 0, 13.2, 13.2, THIRD + 1, 280.2, 0, false);
    for (let s = 0; s < 4; s++) for (let x = -5.6; x < 6; x += 1.6) strut(m, 'iron', face(s, x, THIRD + 1, 6.72), face(s, x, 280.2, 6.72), .14);
    m.box('deck', 0, 0, 17.4, 17.4, 280.2, 281);
    railing(m, 8.5, 281, 2.2, 1.2);
    // Eiffel's apartment, then the campanile ribs carrying the lantern
    m.box('iron', 0, 0, 8.8, 8.8, 281, 285.5);
    for (let s = 0; s < 4; s++) for (const x of [-2.6, 0, 2.6]) arch(m, 'glass', s, x, 282, 1.3, 2.6, 4.44);
    m.box('deck', 0, 0, 9.6, 9.6, 285.5, 286.1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const rib = (t: number): Vec3 => { const r = 4.2 * (1 - Math.sin(t * Math.PI / 2)) + .9 * Math.sin(t * Math.PI / 2); return [sx * r, 286.1 + 4.9 * t, sz * r]; };
      for (let j = 0; j < 6; j++) beam(m, 'iron', rib(j / 6), rib((j + 1) / 6), .45);
    }
    for (let s = 0; s < 4; s++) beam(m, 'iron', face(s, -2.9, 288.6, 2.9), face(s, 2.9, 288.6, 2.9), .3);
    m.prism('deck', ngon(8, 1.5), 291, 291.4);
    m.prism('glass', ngon(8, 1.25), 291.4, 293.6, false);
    m.prism('deck', ngon(8, 1.55), 293.6, 294.1);
    m.spire('iron', ngon(8, 1.35), 294.1, 296.4);
    m.prism('steel', ngon(8, .62), 296, 300.5);
  });
  m.scope('Antennas', () => {
    m.prism('white', ngon(8, 2.1), 300.5, 301);
    for (let s = 0; s < 4; s++) m.box('white', face(s, 0, 0, 1.6)[0], face(s, 0, 0, 1.6)[2], s % 2 ? .5 : 1.6, s % 2 ? 1.6 : .5, 301, 304.5);
    for (let j = 0; j < 6; j++) m.prism(j % 2 ? 'white' : 'red', ngon(8, .55 - j * .03), 301 + j * 2, 303 + j * 2, j === 5);
    m.prism('white', ngon(6, .28), 313, 324);
    m.prism('steel', ngon(6, .12), 324, 330);
    for (const [x, z] of [[1.4, 0], [-.7, 1.2], [-.7, -1.2]] as const) m.prism('steel', ngon(4, .06, 0, x!, z!), 301, 307.5);
  });
  return m;
}

/** Distant silhouette: four curved solid piers, the floors and the shaft (within 500 triangles). */
export function eiffelTowerLod(given?: ParamValues): MeshBuilder {
  resolveParams([], given);
  const m = model();
  const square = (y: number, sx: number, sz: number) => rect(W(y), W(y), sx * (O(y) - W(y) / 2), sz * (O(y) - W(y) / 2));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    m.box('stone', sx * 49.5, sz * 49.5, 26, 26, 0, 4);
    const ys = [4, 30, FIRST, 86, SECOND];
    for (let k = 0; k + 1 < ys.length; k++) m.loft('iron', square(ys[k]!, sx, sz), ys[k]!, square(ys[k + 1]!, sx, sz), ys[k + 1]!, false);
  }
  // the arches as a band per face
  for (let s = 0; s < 4; s++) {
    const a = inner(9), pts: Vec3[] = [];
    for (let i = 0; i <= 6; i++) { const t = i * Math.PI / 6, y = 9 + 41.5 * Math.sin(t); pts.push(face(s, a * Math.cos(t), y, O(y) - .8)); }
    for (let i = 0; i < 6; i++) strut(m, 'iron', pts[i]!, pts[i + 1]!, 2.5);
  }
  m.box('deck', 0, 0, 2 * O(FIRST) + 1, 2 * O(FIRST) + 1, 51.5, FIRST + 1);
  m.box('deck', 0, 0, 2 * O(SECOND) + 2, 2 * O(SECOND) + 2, 112.6, 123.2);
  const ys = [SECOND, 160, 220, THIRD];
  for (let k = 0; k + 1 < ys.length; k++) m.loft('iron', rect(2 * O(ys[k]!), 2 * O(ys[k]!)), ys[k]!, rect(2 * O(ys[k + 1]!), 2 * O(ys[k + 1]!)), ys[k + 1]!, false);
  m.box('deck', 0, 0, 17, 17, THIRD, 281);
  m.box('iron', 0, 0, 8.8, 8.8, 281, 286);
  m.loft('iron', rect(8.4, 8.4), 286, rect(2.6, 2.6), 294);
  m.spire('iron', ngon(4, 1.4), 294, 296.4);
  m.prism('steel', ngon(4, .62), 296, 313);
  m.prism('steel', ngon(4, .2), 313, 330);
  return m;
}
