// The front of the WP class (inWp.ts): the deep bullet nose with its star and the headlamp in its point, the
// swept valances with the steps behind them, the apron under the nose, the silver struts and rails, the buffer
// beam with its buffers, coupling and hoses, the barred cowcatcher and, on 7161, the board AKBAR.
// Measures and photographs: inWpParts.ts.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { onSide, pipe, rivet } from "./inDhrBParts.ts";
import { WP, endText, fan, lathe, ribbon, stripe, type WpLivery } from "./inWpParts.ts";

const B = WP.boiler;
const N = WP.nose;

/** The nose's stations: angles of the ellipsoid from the ring toward the point, cut where the headlamp sits. */
const NOSE_A: number[] = [0, 17, 33, 48, 62, 76.5];
const rad = (deg: number): number => (deg * Math.PI) / 180;

/** The distance ahead of the ring at which the nose has radius rho. */
export const noseD = (rho: number): number => N.depth * Math.sqrt(Math.max(0, 1 - (rho / B.r) ** 2));

/** A point of the nose at radius rho and angle a (0 the right side, 90 degrees up), `off` out along its normal. */
function nosePoint(t: Steam, rho: number, a: number, off: number): Vec3 {
  const d = noseD(rho);
  const nd = d / N.depth ** 2, nr = rho / B.r ** 2;
  const l = Math.hypot(nd, nr) || 1;
  const [dd, rr] = [d + (off * nd) / l, rho + (off * nr) / l];
  return [t.X(B.ring - dd), B.y + rr * Math.sin(a), rr * Math.cos(a)];
}

/** One long blade of the star along the nose at angle a: a ridge from the lamp to the tip, two faces falling to the edges. */
function blade(t: Steam, a: number, tip: number, half: number, curve: number, ridge: number): void {
  const steps = 5, base = 0.24;
  const right: Vec3[] = [], left: Vec3[] = [];
  const at = (j: number, side: number): Vec3 => {
    const f = j / steps, rho = base + (tip - base) * f;
    const w = half * Math.pow(1 - f, curve);
    return nosePoint(t, rho, a + (side * w) / rho, side === 0 ? 0.01 + ridge * (1 - f) : 0.01);
  };
  for (let j = 0; j < steps; j++) {
    const [c0, c1] = [at(j, 0), at(j + 1, 0)];
    for (const side of [1, -1]) {
      const [e0, e1] = [at(j, side), at(j + 1, side)];
      const into = side > 0 ? left : right;
      into.push(c0, e0, c1);
      if (j + 1 < steps) into.push(e0, e1, c1);
    }
  }
  const n: Vec3 = [1, 0, 0];
  // the two halves catch the light differently, as the folded plates do
  for (let i = 0; i + 2 < left.length; i += 3) t.m.facets("chrome", [left[i]!, left[i + 1]!, left[i + 2]!], n);
  for (let i = 0; i + 2 < right.length; i += 3) t.m.facets(ridge > 0 ? "chromeShade" : "chrome", [right[i]!, right[i + 1]!, right[i + 2]!], n);
}

/** A small gilt five-pointed star on the nose. */
function giltStar(t: Steam, rho: number, deg: number, r: number): void {
  const a = rad(deg);
  const pts: Vec3[] = [];
  for (let k = 0; k < 10; k++) {
    const b = Math.PI / 2 + (k * Math.PI) / 5, q = k % 2 === 0 ? r : r * 0.42;
    // offsets across and up in the end view
    const [z, y] = [rho * Math.cos(a) + q * Math.cos(b), rho * Math.sin(a) + q * Math.sin(b)];
    pts.push(nosePoint(t, Math.min(B.r * 0.985, Math.hypot(z, y)), Math.atan2(y, z), 0.02));
  }
  const c = nosePoint(t, rho, a, 0.04);
  for (let k = 0; k < 10; k++) t.m.facets("gilt", [c, pts[k]!, pts[(k + 1) % 10]!], [1, 0, 0]);
}

export function nose(t: Steam, l: WpLivery): void {
  const m = t.m, n = 36;
  const X = (deg: number) => t.X(B.ring - N.depth * Math.sin(rad(deg)));
  m.scope("bullet nose", () => {
    lathe(m, "jacket", "x", B.y, 0, 1, NOSE_A.map((deg): Pt => [X(deg), B.r * Math.cos(rad(deg))]), n);
    // the strap over the joint between the nose and the smokebox
    lathe(m, "casing", "x", B.y, 0, 1, [[t.X(B.ring + 0.05), B.r + 0.012], [t.X(B.ring - 0.03), B.r + 0.01]], n);
    // the door's dogs round the nose
    for (const deg of [62, 118, 25, 155]) {
      const p = nosePoint(t, 0.93, rad(deg), 0.0), q = nosePoint(t, 0.93, rad(deg), 0.05);
      m.rod("smokebox", p, q, 0.022, 4);
    }
  });
  m.scope("star", () => {
    for (let k = 0; k < 8; k++) {
      const long = k % 2 === 0;
      if (l.prototype) blade(t, (k * Math.PI) / 4, long ? 0.93 : 0.8, long ? 0.17 : 0.15, 0.72, 0);
      else blade(t, (k * Math.PI) / 4, long ? (k === 2 || k === 6 ? 0.99 : 0.93) : 0.68, long ? 0.115 : 0.13, 1, 0.045);
    }
    if (l.prototype) for (const [rho, deg] of [[1.04, 90], [1.0, 143], [0.98, 34], [1.03, 184], [1.03, -8], [0.9, -52], [0.9, 228]] as Pt[]) giltStar(t, rho, deg, 0.085);
  });
  m.scope("headlamp", () => {
    // a drum in the nose's point, its rim, the lens set back behind the bars
    const x0 = N.lampX, x1 = B.ring - noseD(0.27) + 0.05;
    const y = N.lampY, r = N.lampR, sides = 20;
    lathe(m, l.prototype ? "smokebox" : "chromeShade", "x", y, 0, 1, [[t.X(x1), r], [t.X(x0 + 0.05), r]], sides);
    lathe(m, l.prototype ? "smokebox" : "chrome", "x", y, 0, 1, [[t.X(x0 + 0.05), r + 0.018], [t.X(x0), r + 0.01], [t.X(x0), r - 0.05]], sides);
    lathe(m, "chrome", "x", y, 0, 1, [[t.X(x0), r - 0.05], [t.X(x0 + 0.075), r - (l.prototype ? 0.1 : 0.055)]], sides);
    m.facets("lampHead", fan(ngon(sides, r - (l.prototype ? 0.1 : 0.055), Math.PI / sides, 0, y).map(([z, yy]): Vec3 => [t.X(x0 + 0.075), yy, z])), [1, 0, 0]);
    if (!l.prototype) for (let k = -2; k <= 2; k++) {
      const z = k * 0.075, h = Math.sqrt((r - 0.05) ** 2 - z * z);
      m.rod("chromeShade", [t.X(x0 + 0.035), y - h, z], [t.X(x0 + 0.035), y + h, z], 0.008, 4, false);
    }
  });
  m.scope("nose rail", () => {
    // the rail across the nose under the lamp: straight on two brackets, or bent close round it
    const y = B.y - 0.47;
    if (l.prototype) {
      const path: Vec3[] = [-0.6, -0.4, 0, 0.4, 0.6].map((z): Vec3 => {
        const rho = Math.hypot(z, 0.45);
        return [B.ring - noseD(rho) - (Math.abs(z) > 0.5 ? 0.02 : 0.07), y + 0.02 + (Math.abs(z) > 0.5 ? 0.05 : 0), z];
      });
      pipe(t, "chrome", path, 0.018, 6);
    } else {
      const x = B.ring - noseD(0.62) - 0.12;
      m.rod("chrome", [t.X(x), y, -0.72], [t.X(x), y, 0.72], 0.02, 6);
      for (const z of [-0.42, 0.42]) m.rod("chrome", [t.X(x - 0.03), y, z], [t.X(x + 0.13), y, z], 0.03, 6);
    }
  });
}

/** The valance's falling front, outer and inner edge from the level board down to the beam. */
export function sweepEdges(prototype: boolean): { outer: Pt[]; inner: Pt[] } {
  return prototype
    ? {
      outer: [[2.4, 2.32], [2.06, 2.33], [1.86, 2.33], [1.74, 2.28], [1.24, 1.85], [0.79, 1.46], [0.7, 1.37]],
      inner: [[2.4, 2.15], [2.18, 2.12], [2.08, 1.98], [1.92, 1.93], [1.42, 1.6], [0.98, 1.22], [0.79, 0.98]],
    }
    : {
      outer: [[2.4, 2.31], [2.02, 2.31], [1.74, 2.26], [1.43, 2.13], [1.15, 1.93], [0.96, 1.72], [0.82, 1.5], [0.735, 1.3], [0.71, 1.08], [0.71, 0.87]],
      inner: [[2.4, 2.15], [2.2, 2.02], [2.08, 1.88], [1.82, 1.81], [1.58, 1.66], [1.41, 1.46], [1.28, 1.22], [1.18, 1.05], [1.08, 0.94], [0.95, 0.87]],
    };
}

export function frontSteps(t: Steam, l: WpLivery): void {
  const m = t.m;
  const { outer, inner } = sweepEdges(l.prototype);
  const z = WP.board.z;
  m.scope("swept valance", () => {
    for (const s of [1, -1]) {
      ribbon(t, "trim", s, outer, inner, z - 0.03, z, "smokebox");
      if (!l.prototype) {
        stripe(t, "lining", s, outer, inner, 0.0, 0.035, z + 0.004);
        stripe(t, "lining", s, inner, outer, 0.0, 0.03, z + 0.004);
      }
    }
  });
  m.scope("front steps", () => {
    // a black plank inside each valance and the treads between the two
    const line: Pt[] = l.prototype ? [[1.95, 2.26], [1.7, 2.17], [0.8, 1.38]] : [[1.95, 2.26], [1.62, 2.14], [1.3, 1.92], [1.02, 1.6], [0.86, 1.38]];
    const low: Pt[] = line.map(([x, y], i): Pt => (i === line.length - 1 ? [x + 0.32, y] : [x + 0.17, y - 0.2]));
    for (const s of [1, -1]) {
      ribbon(t, "smokebox", s, line, low, 1.06, 1.085);
      for (const [x, y] of (l.prototype ? [[1.62, 2.02], [1.24, 1.68]] : [[1.5, 1.98], [1.18, 1.66]]) as Pt[]) {
        t.sideBox("smokebox", s, x, x + 0.26, y - 0.025, y, 1.085, z - 0.03);
        t.sideBox("chromeShade", s, x - 0.012, x, y - 0.045, y + 0.004, 1.09, z - 0.035);
      }
    }
  });
  m.scope("apron", () => {
    const [y0, half] = [WP.beam.y1, 0.96];
    if (l.prototype) {
      // one sloping plate from the beam up under the nose
      const side: Pt[] = [[t.X(1.9), y0 - 0.1], [t.X(0.8), y0 - 0.1], [t.X(0.8), y0 + 0.02], [t.X(1.72), 1.84], [t.X(1.9), 1.84]];
      m.sweep("smokebox", "z", side, -half, side, half);
      m.facets("casing", [[t.X(0.83), y0 + 0.041, -half + 0.05], [t.X(0.83), y0 + 0.041, half - 0.05], [t.X(1.69), 1.829, half - 0.12], [t.X(0.83), y0 + 0.041, -half + 0.05], [t.X(1.69), 1.829, half - 0.12], [t.X(1.69), 1.829, -half + 0.12]], [0.5, 1, 0]);
    } else {
      t.box("smokebox", 1.2, 1.9, y0 - 0.1, 1.84, -1.05, 1.05);
      // the box standing out of the wall under the nose
      t.box("casing", 0.98, 1.2, y0 + 0.01, 1.79, -0.62, 0.62);
      t.box("smokebox", 0.78, 1.2, y0 - 0.1, y0 + 0.01, -1.05, 1.05);
    }
    // the saddle the smokebox stands on
    t.box("smokebox", 1.9, 3.6, 1.25, 2.1, -0.66, 0.66);
  });
  if (l.name) nameboard(t, l.name);
}

/** The arched board over the beam, lettered in gold (7161). */
function nameboard(t: Steam, name: string): void {
  const m = t.m;
  m.scope("nameboard", () => {
    const board = (w: number, y0: number, shoulder: number, top: number): Pt[] => {
      const right: Pt[] = [[w, y0], [w, shoulder], [w * 0.74, shoulder + 0.02]];
      for (const a of [68, 45, 22]) right.push([w * 0.7 * Math.sin(rad(a)), shoulder + 0.02 + (top - shoulder - 0.02) * Math.cos(rad(a))]);
      return [...right, [0, top], ...right.slice().reverse().map(([z, y]): Pt => [-z, y])];
    };
    const [x, y] = [0.86, WP.beam.y1 + 0.01];
    const plate = (matName: string, pts: Pt[], x0: number, x1: number) => {
      // a fan about the middle of the foot: the outline is not convex at its shoulders
      const c: Pt = [0, y + 0.1];
      for (let i = 0; i < pts.length; i++) {
        const [a, b] = [pts[i]!, pts[(i + 1) % pts.length]!];
        const P = (p: Pt, xx: number): Vec3 => [t.X(xx), p[1], p[0]];
        m.facets(matName, [P(c, x0), P(a, x0), P(b, x0)], [1, 0, 0]);
        m.facets("smokebox", [P(c, x1), P(a, x1), P(b, x1)], [-1, 0, 0]);
        m.facets(matName, [P(a, x0), P(b, x0), P(b, x1), P(a, x0), P(b, x1), P(a, x1)], [0, (a[1] + b[1]) / 2 - c[1] - 0.05, (a[0] + b[0]) / 2]);
      }
    };
    plate("lining", board(0.605, y, y + 0.29, y + 0.47), x, x + 0.03);
    plate("trim", board(0.575, y + 0.025, y + 0.268, y + 0.445), x - 0.006, x + 0.002);
    endText(t, "lining", 1, name, x - 0.01, y + 0.055, 0, 0.22, 0.04);
    for (const z of [-0.45, 0.45]) t.box("steel", x + 0.03, x + 0.07, y - 0.005, y + 0.25, z - 0.03, z + 0.03);
  });
}

/** The struts from the smokebox to the beam and the rails that fall past the nose. */
export function frontRails(t: Steam, l: WpLivery): void {
  const m = t.m;
  m.scope("struts", () => {
    for (const s of [1, -1]) {
      const [a, b]: [Vec3, Vec3] = [[t.X(2.3), 2.72, s * 1.13], [t.X(1.06), WP.beam.y1 + 0.02, s * 0.9]];
      m.rod("chrome", a, b, 0.05, 6);
      m.rod("chrome", [t.X(2.3), 2.72, s * 1.05], [t.X(2.3), 2.72, s * 1.2], 0.075, 8);
      t.box("chrome", 0.96, 1.16, WP.beam.y1 + 0.005, WP.beam.y1 + 0.035, s * 0.9 - 0.1, s * 0.9 + 0.1);
    }
  });
  m.scope("front rails", () => {
    for (const s of [1, -1]) {
      pipe(t, "chrome", onSide(s, [[11.0, 3.9, 0.98], [2.05, 3.9, 0.98], [1.9, 3.85, 1.0], [1.07, 2.96, 1.06], [0.82, 2.7, 1.08], [0.74, 2.42, 1.09], [0.74, WP.beam.y1, 1.1]]), 0.024, 6);
      m.rod("chrome", [t.X(1.07), 2.94, s * 1.06], [t.X(1.86), WP.board.y, s * 1.1], 0.018, 5);
      for (const x of [2.3, 3.4, 4.5, 5.6, 6.7, 7.8, 8.9, 10.0, 10.9]) m.rod("chromeShade", [t.X(x), 3.9, s * 0.97], [t.X(x), 3.84, s * 0.82], 0.014, 4, false);
    }
  });
  if (!l.prototype) m.scope("corner lamps", () => {
    // 7161's red lamp at the top of the right rail, the silver one on the left
    m.rod("red", [t.X(2.12), 4.18, 1.0], [t.X(1.84), 4.18, 1.0], 0.13, 8);
    m.rod("dark", [t.X(1.85), 4.18, 1.0], [t.X(1.832), 4.18, 1.0], 0.1, 8);
    m.rod("red", [t.X(1.98), 3.9, 1.0], [t.X(1.98), 4.1, 1.0], 0.025, 5);
    m.rod("chrome", [t.X(2.1), 4.06, -1.06], [t.X(1.88), 4.06, -1.06], 0.12, 8);
    m.rod("lampHead", [t.X(1.89), 4.06, -1.06], [t.X(1.872), 4.06, -1.06], 0.095, 8);
  });
}

/** The marker lamps on the beam: round and silver, or 7161's red lanterns with their handles. */
function marker(t: Steam, l: WpLivery, z: number): void {
  const m = t.m, y0 = WP.beam.y1;
  m.scope("marker lamp", () => {
    if (l.prototype) {
      lathe(m, "chrome", "x", y0 + 0.15, z, 1, [[t.X(0.88), 0], [t.X(0.86), 0.1], [t.X(0.66), 0.1], [t.X(0.66), 0.07]], 12);
      m.facets("lampHead", fan(ngon(12, 0.072, Math.PI / 12, z, y0 + 0.15).map(([zz, yy]): Vec3 => [t.X(0.662), yy, zz])), [1, 0, 0]);
      t.box("smokebox", 0.7, 0.8, y0, y0 + 0.07, z - 0.05, z + 0.05);
      return;
    }
    t.cylY("red", 0.79, z, y0, y0 + 0.2, 0.09, 8);
    m.loft("red", ngon(8, 0.09, 0, t.X(0.79), z), y0 + 0.2, ngon(8, 0.045, 0, t.X(0.79), z), y0 + 0.27);
    lathe(m, "chrome", "x", y0 + 0.11, z, 1, [[t.X(0.76), 0.095], [t.X(0.65), 0.095], [t.X(0.65), 0.07]], 12);
    m.facets("lampHead", fan(ngon(12, 0.072, Math.PI / 12, z, y0 + 0.11).map(([zz, yy]): Vec3 => [t.X(0.652), yy, zz])), [1, 0, 0]);
    for (const [a, b] of [[[-0.07, 0.24], [-0.06, 0.36]], [[-0.06, 0.36], [0.06, 0.36]], [[0.06, 0.36], [0.07, 0.24]]] as Array<[Pt, Pt]>) m.rod("red", [t.X(0.79), y0 + a[1], z + a[0]], [t.X(0.79), y0 + b[1], z + b[0]], 0.009, 4, false);
  });
}

/** One buffer at end e (1 the front) from the beam's face at x to the head: its square foot, tapered stock, shank and dished head. */
function buffer(t: Steam, e: number, face: number, head: number, z: number, sleeve: string): void {
  const m = t.m, y = WP.buffer.y;
  const k = Math.abs(face - head) / 0.62;
  const at = (d: number): number => face - e * d * k;
  t.box(sleeve, face, at(0.05), y - 0.2, y + 0.2, z - 0.17, z + 0.17);
  const turned = (name: string, n: number, profile: Pt[]): void => lathe(m, name, "x", y, z, e, profile.map(([d, r]): Pt => [t.X(at(d)), r]), n);
  turned(sleeve, 12, [[0.05, 0.155], [0.36, 0.135], [0.36, 0.08]]);
  turned("steel", 10, [[0.36, 0.085], [0.56, 0.1]]);
  turned("chrome", 18, [[0.56, 0.1], [0.585, WP.buffer.r], [0.615, WP.buffer.r - 0.008], [0.62, 0.125]]);
  turned("dark", 18, [[0.62, 0.125], [0.62, 0]]);
}

/** A buffer beam at end e with its face at x: rivetted plate, buffers, figures, screw coupling and hoses. */
export function drawGear(t: Steam, e: number, face: number, head: number, l: WpLivery): void {
  const m = t.m, W = WP.beam;
  const front = e > 0;
  m.scope(front ? "buffer beam" : "rear buffer beam", () => {
    // deeper at its ends, cut up in the middle over the coupling's swing
    const y1 = W.y1;
    t.box("beam", face, face + e * 0.16, 1.0, y1, -W.half, W.half);
    for (const s of [1, -1]) {
      t.sideBox("beam", s, face, face + e * 0.16, W.y0, 1.0, 1.16, W.half);
      m.sweep("beam", "x", [[s * 0.95, 1.0], [s * 1.16, W.y0 + 0.02], [s * 1.16, 1.0]] as Pt[], t.X(face), [[s * 0.95, 1.0], [s * 1.16, W.y0 + 0.02], [s * 1.16, 1.0]] as Pt[], t.X(face + e * 0.16));
      for (const [z, y] of [[1.4, 1.3], [1.4, 1.1], [1.4, 0.92], [1.24, 0.92]] as Pt[]) rivet(t, "beam", face, y, s * z, [e, 0, 0], 0.024);
    }
    t.box("beam", face - e * 0.015, face, 1.0, y1 - 0.01, -0.27, 0.27);
    for (const z of [-0.2, 0.2]) for (const y of [1.07, 1.18, 1.3]) rivet(t, "beam", face - e * 0.015, y, z, [e, 0, 0], 0.03);
    endText(t, "numberYellow", e, l.number, face - e * 0.006, 1.14, 0.52, 0.17, 0.028);
    endText(t, "numberYellow", e, l.prototype ? "WP" : "WP 1", face - e * 0.006, 1.14, -0.51, 0.17, 0.028);
    if (!l.prototype) {
      // the stroke font has no slash: WP/1
      const c = -0.51 - e * 0.068, X = t.X(face - e * 0.006);
      const P = (z: number, y: number): Vec3 => [X, y, c - e * z];
      m.facets("numberYellow", [P(-0.045, 1.14), P(-0.015, 1.14), P(0.045, 1.31), P(-0.045, 1.14), P(0.045, 1.31), P(0.015, 1.31)], [e, 0, 0]);
    }
  });
  m.scope(front ? "buffers" : "rear buffers", () => {
    for (const z of [-WP.buffer.z, WP.buffer.z]) buffer(t, e, face, head, z, front && l.prototype ? "chromeShade" : "dark");
  });
  m.scope(front ? "coupling" : "rear coupling", () => {
    const at = (d: number): number => face - e * d;
    // the hook, the shackle over it, the screw and the loop hanging
    t.box("steel", at(-0.02), at(0.2), 1.12, 1.21, -0.045, 0.045);
    t.box("steel", at(0.2), at(0.27), 1.12, 1.29, -0.04, 0.04);
    t.box("steel", at(0.09), at(0.2), 1.25, 1.3, -0.035, 0.035);
    for (const s of [1, -1]) m.rod("steel", [t.X(at(0.14)), 1.2, s * 0.065], [t.X(at(0.17)), 0.8, s * 0.075], 0.018, 5);
    m.rod("steel", [t.X(at(0.17)), 0.8, -0.13], [t.X(at(0.17)), 0.8, 0.13], 0.04, 6);
    m.rod("steel", [t.X(at(0.17)), 0.8, 0], [t.X(at(0.19)), 0.46, 0], 0.028, 6);
    m.rod("steel", [t.X(at(0.19)), 0.46, -0.12], [t.X(at(0.19)), 0.46, 0.12], 0.035, 6);
  });
  m.scope(front ? "hoses" : "rear hoses", () => {
    const at = (d: number): number => face - e * d;
    if (front) {
      pipe(t, "dark", [[at(0.02), 1.12, 0.31], [at(0.07), 1.16, 0.31], [at(0.08), 0.98, 0.31], [at(0.09), 0.74, 0.29]], 0.03, 6);
      pipe(t, "steel", [[at(-0.1), 0.98, 0.17], [at(0.1), 0.95, 0.19], [at(0.17), 0.82, 0.24], [at(0.19), 0.62, 0.22], [at(0.18), 0.48, 0.13], [at(0.16), 0.42, 0.04]], 0.036, 8);
    } else {
      for (const [z, foot] of [[0.33, 0.28], [0.14, 0.34], [-0.3, 0.3]] as Pt[]) pipe(t, "dark", [[at(-0.05), 1.1, z], [at(0.1), 1.12, z], [at(0.14), 0.95, z], [at(0.15), foot, z * 0.92]], 0.034, 6);
    }
  });
}

/** The cowcatcher: flat bars bent back at the ends, uprights behind them, the plates at its sides, two step irons under it. */
export function cowcatcher(t: Steam): void {
  const m = t.m;
  m.scope("cowcatcher", () => {
    // the bars' line in plan: across the middle, back at the ends
    const plan = (half: number): Pt[] => [[0.6, -half], [0.47, -0.62], [0.45, 0], [0.47, 0.62], [0.6, half]];
    const bars: number[] = [0.79, 0.68, 0.57, 0.46, 0.35, 0.25];
    bars.forEach((y, i) => {
      const last = i === bars.length - 1;
      const h = last ? 0.036 : 0.024, d = last ? 0.035 : 0.014;
      const p = plan(1.24 - i * 0.012);
      // bent forward a little toward the foot
      const lean = (0.79 - y) * 0.1;
      for (let k = 0; k + 1 < p.length; k++) {
        const [a, b] = [p[k]!, p[k + 1]!];
        const A: Vec3 = [t.X(a[0] - lean), y - h, a[1]], C: Vec3 = [t.X(b[0] - lean), y - h, b[1]];
        const [D, E]: [Vec3, Vec3] = [[C[0], y + h, C[2]], [A[0], y + h, A[2]]];
        const back = (v: Vec3): Vec3 => [v[0] - d, v[1], v[2]];
        m.facets("chrome", fan([A, C, D, E]), [1, 0, 0]);
        m.facets("chrome", fan([E, D, back(D), back(E)]), [0, 1, 0]);
        m.facets("chrome", fan([back(A), back(C), back(D), back(E)]), [-1, 0, 0]);
      }
    });
    const xAt = (z: number): number => (Math.abs(z) > 0.62 ? 0.47 + ((Math.abs(z) - 0.62) / 0.62) * 0.13 : 0.45 + (Math.abs(z) / 0.62) * 0.02);
    for (const z of [-1.17, -0.92, -0.67, -0.42, -0.15, 0.15, 0.42, 0.67, 0.92, 1.17]) {
      const X0 = t.X(xAt(z)) - 0.015, X1 = X0 + 0.05;
      m.slab("chromeShade", [[X0, 0.83, z - 0.03], [X0, 0.83, z + 0.03], [X1, 0.25, z + 0.03], [X1, 0.25, z - 0.03]], [-0.014, 0, 0]);
    }
    for (const s of [1, -1]) {
      // the side plate running back to the beam's end, and the hangers from the beam
      const z = s * 1.25;
      m.slab("chrome", [[t.X(0.57), 0.88, z], [t.X(0.6), 0.24, z], [t.X(0.66), 0.24, z], [t.X(0.8), 0.88, z]], [0, 0, -s * 0.02]);
      for (const q of [0.5, 1.02]) t.sideBox("chromeShade", s, 0.53, 0.63, 0.76, 1.02, q - 0.04, q + 0.04);
      t.sideBox("chrome", s, 0.44, 0.47, 0.13, 0.25, 0.8, 0.96);
      t.sideBox("chrome", s, 0.36, 0.47, 0.115, 0.135, 0.79, 0.97);
    }
  });
}

export function front(t: Steam, l: WpLivery): void {
  nose(t, l);
  frontSteps(t, l);
  frontRails(t, l);
  drawGear(t, 1, WP.beam.x, 0, l);
  for (const z of [-0.92, 0.92]) marker(t, l, z);
  cowcatcher(t);
}

