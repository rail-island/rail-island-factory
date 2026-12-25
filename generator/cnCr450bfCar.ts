// The CR450BF's cars behind the nose (cnCr450bfNose.ts): the deep skirts that hide the bogies down
// to 0.22 m over the rail, the bays and the floor between them, the white lines at the joints, the
// gutters, displays, louvres and vents, the canopy's tail on the roof, and the bogies. Places
// measured with the cameras fitted to the two bridge views (docs/models/china-units-2.md): body d
// runs from the coach body's front end, the end car's 9.75 m behind its tip, an intermediate car's
// 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { LeafShape } from "./usTransit.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BODY, HEM, JOIN } from "./cnCr450bfNose.ts";

type At = (d: number) => number;

/** The roof's arc, k eighths of a quarter turn up from the shoulder: [y, half width]. */
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The side by height: the skirt from its edge to the ledge, the body over it, the roof's first facets. */
const SIDE: readonly Pt[] = [HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], arcAt(1), arcAt(2), arcAt(3), arcAt(4), arcAt(5)];

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  const [a, b] = [facing(Math.max(0, i - 1)), facing(Math.min(SIDE.length - 2, i))], k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!];
    let p: Pt[] = [...poly];
    for (const [lim, up] of [[y0, 1], [y1, -1]] as const) {
      const q: Pt[] = [];
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length]!, [f, g] = [(a[1] - lim) * up, (b[1] - lim) * up];
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      });
      p = q;
    }
    if (p.length < 3) continue;
    const [ny, nz] = facing(i), [n0, n1] = [foldAt(i), foldAt(i + 1)];
    const at = ([d, y]: Pt): Vec3 => {
      const k = (y - y0) / (y1 - y0);
      return [X(d), y + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, ny, s * nz]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const zAt = (y: number): number => edgeAt(SIDE, y);
/** Loose painted triangles [d, y]. */
function decal(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map(([d, y]): Vec3 => [X(d), y, s * (zAt(y) + proud)]), [0, 0, s]);
}

// ---------------------------------------------------------------------------
// layout (body d)

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];
export const DOOR_Y: Pt = [1.13, 3.3];
/** The end car: the one passenger door between the second and the third window, six windows, the last narrow. */
export const END_DOOR: Pt = tip(14.38, 15.42);
export const END_WINDOWS: readonly Pt[] = [tip(9.95, 11.42), tip(11.97, 13.44), tip(17.66, 19.06), tip(19.98, 21.47), tip(22.32, 23.8), tip(24.66, 25.42)];
/** An intermediate car: a door at each end, two windows apart (the second narrow) and seven in a row. */
export const MID_DOORS: readonly Pt[] = [[0.35, 1.4], [23.75, 24.8]];
export const MID_WINDOWS: readonly Pt[] = [[4.8, 5.6], [6.48, 7.15], [8.75, 10.03], [10.62, 11.98], [12.58, 14.01], [14.64, 15.95], [16.64, 17.96], [18.62, 19.94], [20.57, 21.89]];
/** Half a bogie bay in the skirts. */
const BAY = 1.9;

// ---------------------------------------------------------------------------
// skirts

/** The skirts along a car: their gunmetal outsides with the pale ledge line, the bays' inner faces, the floor between the bays, the ends. */
function skirts(m: MeshBuilder, X: At, length: number, bays: readonly Pt[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const zOf = (y: number): number => edgeAt(SIDE, y);
  const strips: ReadonlyArray<readonly [number, number, string]> = [[0.965, 0.985, "gunmetal"], [0.945, 0.965, "ledge"], [0.55, 0.945, "gunmetal"], [0.3, 0.55, "gunmetal"], [0.22, 0.3, "gunmetal"]];
  m.scope("skirts", () => {
    for (const s of [1, -1]) {
      for (const [y0, y1, mat] of strips) quad(mat, [X(0), y0, s * zOf(y0)], [X(length), y0, s * zOf(y0)], [X(length), y1, s * zOf(y1)], [X(0), y1, s * zOf(y1)], [0, zOf(y0) < zOf(y1) ? -0.2 : 0, s]);
      for (const [a, b] of bays) {
        for (let k = 0; k < 3; k++) {
          const [p, q] = [HEM[k]!, HEM[k + 1]!];
          quad("under", [X(a), p[0], s * (p[1] - T)], [X(b), p[0], s * (p[1] - T)], [X(b), q[0], s * (q[1] - T)], [X(a), q[0], s * (q[1] - T)], [0, 0, -s]);
        }
        const [y, z] = HEM[3]!;
        quad("under", [X(a), y, s * z], [X(b), y, s * z], [X(b), y, s * (z - T)], [X(a), y, s * (z - T)], [0, -1, 0]);
      }
    }
    // the floor's plates between the bays, and every wall across the car
    const walls = (d: number, w: number, top = HEM[0]![0]): void => {
      for (let k = 0; k < 3; k++) { const p: Pt = k ? HEM[k]! : [top, zOf(top)], q = HEM[k + 1]!; quad("under", [X(d), p[0], p[1]], [X(d), p[0], -p[1]], [X(d), q[0], -q[1]], [X(d), q[0], q[1]], [w * e, 0, 0]); }
    };
    let from = 0;
    const [y, z] = HEM[3]!;
    for (const [a, b] of [...bays, [length, length] as Pt]) {
      if (a > from) quad("under", [X(from), y, z], [X(a), y, z], [X(a), y, -z], [X(from), y, -z], [0, -1, 0]);
      if (b > a) { walls(a, -1); walls(b, 1); }
      from = b;
    }
    // under the body's own end walls
    walls(0, 1, 0.958);
    walls(length, -1, 0.958);
  });
}

/** What the skirts carry: the flaps' seams, the slanting louvres, red and yellow marks in a row under the ledge. */
function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, louvres: readonly Pt[]): void {
  const n = Math.round(length / 2.1), w = length / n;
  for (let i = 1; i < n; i++) paint(m, X, s, "skirtSeam", rect(i * w - 0.006, i * w + 0.006, 0.23, 0.94));
  for (const [a, b] of louvres) {
    // leaning back toward the top, their slats level
    const lean = (y: number): number => (y - 0.3) * 0.4, y0 = 0.31, y1 = 0.67;
    paint(m, X, s, "grille", [[a + lean(y0), y0], [b - 0.2 + lean(y0), y0], [b - 0.2 + lean(y1), y1], [a + lean(y1), y1]], 0.005);
    for (const y of [0.43, 0.6]) paint(m, X, s, "grilleSlat", [[a + 0.03 + lean(y), y], [b - 0.23 + lean(y), y], [b - 0.23 + lean(y + 0.012), y + 0.012], [a + 0.03 + lean(y + 0.012), y + 0.012]], 0.009);
  }
  for (let i = 0; i < n; i++) paint(m, X, s, i % 3 === 0 ? "markRed" : "markYellow", rect((i + 0.4) * w, (i + 0.4) * w + 0.13, 0.9, 0.93), 0.005);
}

// ---------------------------------------------------------------------------
// the white lines at the joints

const LINES = 9;
const LINE_Y = (i: number): number => 1.785 + i * 0.112;
const LINE_H = 0.05, GAP_H = 0.018, TOP_Y = 2.76, FOOT_Y = 1.755;
/** How far from the body's end a line reaches, and the silver between the lines: both slant, the end car's (and every rear end's) longer at the foot, a front end's at the top. */
const reach = (front: boolean, y: number): number => { const t = (y - 1.78) / 0.92; return front ? 1.2 + 0.9 * t : 1.95 - 0.95 * t; };
const silver = (front: boolean, y: number): number => { const t = (y - 1.78) / 0.92; return front ? 0.25 + 0.8 * t : 1.05 - 0.8 * t; };
/** The lines' and the silver's convex pieces [q, y], q from the body's end, none over another. */
function jointPieces(front: boolean, wordmark = false): Array<{ mat: string; pts: Pt[] }> {
  const out: Array<{ mat: string; pts: Pt[] }> = [];
  const bar = (mat: string, y0: number, y1: number, f: (front: boolean, y: number) => number): void => { out.push({ mat, pts: [[0, y0], [f(front, y0), y0], [f(front, y1), y1], [0, y1]] }); };
  bar("silver", FOOT_Y, LINE_Y(0), silver);
  for (let i = 0; i < LINES; i++) {
    const y = LINE_Y(i);
    // the end car's third and fourth lines stop short: CR 450 stands there
    bar("white", y, y + LINE_H, wordmark && (i === 3 || i === 4) ? silver : reach);
    bar("silver", y + LINE_H + GAP_H, i + 1 < LINES ? LINE_Y(i + 1) : TOP_Y, silver);
  }
  return out;
}
/** The part of a convex polygon between q0 and q1. */
function clip(p: readonly Pt[], q0: number, q1: number): Pt[] {
  let out: Pt[] = [...p];
  for (const [lim, up] of [[q0, 1], [q1, -1]] as const) {
    const q: Pt[] = [];
    out.forEach((a, k) => {
      const b = out[(k + 1) % out.length]!, [f, g] = [(a[0] - lim) * up, (b[0] - lim) * up];
      if (f >= -1e-9) q.push(a);
      if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([lim, a[1] + ((b[1] - a[1]) * f) / (f - g)]);
    });
    out = q;
  }
  return out.length > 2 ? out : [];
}
/** The same lines across the intermediate cars' door leaves (0 the front one, 1 the rear one), u from the leaf's edge nearer the car's end. */
export const DOOR_LINES: LeafShape[] = [0, 1].flatMap((door) => jointPieces(door === 0).map(({ mat, pts }): LeafShape => ({ door, mat, inner: true, pts: clip(pts, MID_DOORS[0]![0] + 0.025, MID_DOORS[0]![1] - 0.025).map(([q, y]): Pt => [q - MID_DOORS[0]![0], y]) }))).filter((q) => q.pts.length > 2);

function jointLines(m: MeshBuilder, X: At, s: number, length: number, end: boolean): void {
  for (const front of end ? [false] : [true, false]) for (const { mat, pts } of jointPieces(front, end)) {
    const [a, b] = MID_DOORS[0]!;
    for (const part of end ? [[0.05, 9]] : [[0.05, a], [b, 9]]) {
      const p = clip(pts, part[0]!, part[1]!);
      if (p.length) paint(m, X, s, mat, p.map(([q, y]): Pt => [front ? q : length - q, y]), 0.005);
    }
  }
}

// ---------------------------------------------------------------------------
// the sides' fittings

/** The gold name's three characters as strokes [u0, v0, u1, v1] in a unit square. */
const NAME: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [[0.3, 1, 0.12, 0.78], [0.24, 0.9, 0.9, 0.9], [0.27, 0.76, 0.27, 0.42], [0.76, 0.76, 0.76, 0.42], [0.27, 0.76, 0.76, 0.76], [0.27, 0.59, 0.76, 0.59], [0.27, 0.42, 0.76, 0.42], [0.36, 0.42, 0.14, 0.18], [0.32, 0.32, 0.76, 0.32], [0.76, 0.32, 0.1, 0], [0.32, 0.26, 0.92, 0]],
  [[0.16, 0.94, 0.26, 0.68], [0.45, 1, 0.52, 0.72], [0.86, 0.96, 0.66, 0.6], [0.02, 0.48, 0.98, 0.48], [0.34, 0.34, 0.08, 0.02], [0.64, 0.34, 0.92, 0.02]],
  [[0.26, 0.96, 0.26, 0.66], [0.74, 0.96, 0.74, 0.66], [0.26, 0.96, 0.74, 0.96], [0.26, 0.66, 0.74, 0.66], [0.04, 0.5, 0.96, 0.5], [0.36, 0.5, 0.28, 0.28], [0.28, 0.28, 0.76, 0.28], [0.76, 0.28, 0.68, 0.02], [0.68, 0.02, 0.48, 0.06]],
];
const stroke = ([u0, v0, u1, v1]: readonly [number, number, number, number], t: number): Pt[] => {
  const [dx, dy] = [u1 - u0, v1 - v0], l = Math.hypot(dx, dy) || 1, [nx, ny] = [(-dy / l) * t, (dx / l) * t];
  const p: Pt[] = [[u0 - nx, v0 - ny], [u1 - nx, v1 - ny], [u1 + nx, v1 + ny], [u0 + nx, v0 + ny]];
  return [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!];
};

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, length: number): void {
  // seen from outside the +Z side reads toward the nose
  const run = s * Math.sign(X(0) - X(1)) < 0;
  m.scope("joint lines", () => jointLines(m, X, s, length, end));
  m.scope("door frames", () => {
    for (const [a, b] of end ? [END_DOOR] : MID_DOORS) {
      paint(m, X, s, "slot", rect(a - 0.05, b + 0.05, 3.375, 3.405), 0.012);
      // the dark joint round the leaf
      for (const r of [rect(a - 0.03, a, DOOR_Y[0], DOOR_Y[1]), rect(b, b + 0.03, DOOR_Y[0], DOOR_Y[1]), rect(a - 0.03, b + 0.03, DOOR_Y[1], DOOR_Y[1] + 0.03)]) paint(m, X, s, "slot", r, 0.009);
      // the opening button beside the door
      const d = (a + b) / 2 < length / 2 && !end ? b + 0.12 : a - 0.12;
      paint(m, X, s, "slot", rect(d - 0.03, d + 0.03, 1.38, 1.54), 0.006);
    }
  });
  m.scope("displays", () => {
    for (const [a, b] of end ? [tip(17.98, 18.73)] : [[4.97, 5.76], [20.86, 21.62]] as Pt[]) {
      paint(m, X, s, "paneRim", rect(a, b, 2.715, 2.935), 0.007);
      paint(m, X, s, "display", rect(a + 0.035, b - 0.035, 2.745, 2.905), 0.011);
    }
  });
  m.scope("vents", () => {
    for (const [a, b] of end ? [tip(25.7, 26.9)] : [[2.35, 3.55], [length - 3.55, length - 2.35]] as Pt[]) {
      paint(m, X, s, "paneRim", rect(a, b, 3.3, 3.51), 0.006);
      paint(m, X, s, "grille", rect(a + 0.14, b - 0.14, 3.345, 3.465), 0.01);
      for (const y of [3.385, 3.425]) paint(m, X, s, "paneRim", rect(a + 0.14, b - 0.14, y - 0.006, y + 0.006), 0.014);
    }
  });
  m.scope("skirt marks", () => skirtMarks(m, X, s, length, end ? [tip(17.0, 17.8), tip(18.4, 19.2), tip(19.95, 20.75)] : [[8.06, 8.7], [9.19, 9.85], [10.43, 11.08], [11.81, 12.5], [13.7, 14.42], [15.4, 16.08]]));
  m.scope("slits", () => {
    // pairs of short black slits over the ledge, near the cars' ends and middle
    for (const d of end ? [2.6, 9.9, 15.2] : [3.1, 9.6, 15.5, 22.3]) for (const k of [0, 0.42]) paint(m, X, s, "slot", rect(d + k, d + k + 0.022, 1.04, 1.18 - k * 0.1), 0.005);
  });
  if (!end) return;
  // CR 450 slanting on the band's end, the train's name in gold over the windows
  m.scope("wordmark", () => {
    const put = (text: string, u0: number, h: number, w: number, gap: number, t: number): Pt[] => strokeText(text, 0, 0, h, w, gap, false, t).map(([u, v]): Pt => [u0 + u + v * 0.45, v]);
    const pts = [...put("CR", 0, 0.22, 0.5, 0.13, 0.075), ...put("450", 1.32, 0.13, 0.16, 0.06, 0.042)];
    const [d0, w] = [25.56 - JOIN, 1.96];
    decal(m, X, s, "white", pts.map(([u, v]): Pt => [run ? d0 + u : d0 + w - u, 2.095 + v]), 0.008);
  });
  m.scope("name", () => {
    const [d0, w, h] = [19.55 - JOIN, 0.36, 0.33];
    NAME.forEach((glyph, i) => {
      const u = i * 0.76;
      decal(m, X, s, "gold", glyph.flatMap((q) => stroke(q, 0.05)).map(([a, v]): Pt => [run ? d0 + u + a * w : d0 + 1.88 - u - a * w, 2.86 + v * h]), 0.012);
    });
  });
}

// ---------------------------------------------------------------------------
// roof

/** The canopy's tail behind the nose: its edge [u, d] (u over the crown's quarter turn) closing over the crown. */
const TAIL: readonly Pt[] = [[0.5, 0], [0.375, 0.7], [0.25, 1.32], [0.125, 1.95], [0, 2.7]];
function canopyTail(m: MeshBuilder, X: At): void {
  const at = (k: number, d: number, s: number): Vec3 => { const [y, z] = arcAt(8 - k), a = (k / 8) * (Math.PI / 2); return [X(d), y + 0.005 * Math.cos(a), s * (z + 0.005 * Math.sin(a))]; };
  m.scope("canopy tail", () => {
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) {
      const [d0, d1] = [TAIL[4 - k]![1], TAIL[3 - k]![1]], pts = [at(k, 0, s), at(k, d0, s), at(k + 1, d1, s), at(k + 1, 0, s)];
      m.facets("canopy", [pts[0]!, pts[1]!, pts[2]!, ...(d1 > 0 ? [pts[0]!, pts[2]!, pts[3]!] : [])], [0, 1, s * 0.4]);
    }
  });
}

/** Aerials along the crown: a blade and low domes; the panels' joints across the roof. */
function roof(m: MeshBuilder, X: At, end: boolean, length: number): void {
  if (end) canopyTail(m, X);
  m.scope("aerials", () => {
    const C = BODY.C, e = Math.sign(X(0) - X(1));
    if (end) {
      const x = X(3.4), fin: Ring = [[x + e * 0.2, C - 0.02], [x - e * 0.2, C - 0.02], [x - e * 0.13, C + 0.15], [x - e * 0.03, C + 0.16]];
      extrude(m, "aerial", "z", e > 0 ? [...fin].reverse() : fin, [-0.03, 0.03]);
    }
    for (const d of end ? [4.6, 5.3, 6.0, 6.7, 7.4] : [3.9, length - 3.9]) {
      const r = (q: number): Ring => ngon(8, q, 0, X(d), 0);
      m.loft("aerial", r(0.11), C - 0.02, r(0.06), C + 0.055, true);
    }
  });
  m.scope("roof seams", () => {
    for (const d of end ? [8.2, 12.4, 16.6] : [4.6, 8.8, 13.0, 17.2, 21.0]) for (const s of [1, -1]) for (let k = 0; k < 6; k++) {
      const p = (j: number, dd: number): Vec3 => { const [y, z] = arcAt(8 - j), a = (j / 8) * (Math.PI / 2); return [X(dd), y + 0.004 * Math.cos(a), s * (z + 0.004 * Math.sin(a))]; };
      m.facets("roofSeam", [p(k, d), p(k, d + 0.014), p(k + 1, d + 0.014), p(k, d), p(k + 1, d + 0.014), p(k + 1, d)], [0, 1, s * 0.4]);
    }
  });
}

/** The pantograph car's gear beside the arm: insulators, the busbar, the breaker's box, low screens on both sides. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  const post = (px: number, z: number, h: number): void => {
    m.rod("grille", [px, C - 0.1, z], [px, C + 0.05, z], 0.085, 8);
    for (let k = 0; k < 4; k++) m.rod("insulator", [px, C + 0.06 + k * 0.06, z], [px, C + 0.095 + k * 0.06, z], 0.08, 8);
    m.rod("insulator", [px, C + 0.04, z], [px, C + h, z], 0.045, 6);
  };
  for (const px of [x + 2.0, x + 3.2, x - 2.0]) post(px, 0.42, 0.32);
  post(x + 2.0, -0.42, 0.32);
  m.rod("pantograph", [x + 3.25, C + 0.33, 0.42], [x + 1.2, C + 0.33, 0.42], 0.022, 6);
  m.rod("pantograph", [x + 2.0, C + 0.33, 0.42], [x + 2.0, C + 0.33, -0.42], 0.022, 6);
  block(m, "grille", x + 2.45, x + 3.05, C - 0.1, C + 0.14, -0.7, -0.15);
}

/** Everything the bodies carry besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  // the end car's leading bogie stands under the nose, in a bay of its own
  const bays = car.trucks.filter((d) => d > 0).map((d): Pt => [d - BAY, d + BAY]);
  skirts(m, X, car.length, bays);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length));
  m.scope("roof", () => roof(m, X, car.end, car.length));
}

// ---------------------------------------------------------------------------
// the bogie behind the skirts: a welded frame with drooped side beams, coil springs over the axle
// boxes, air springs, yaw dampers along the beams, disc-braked 0.92 m wheels

export const BOGIE = { half: 1.25, r: 0.46 } as const;

export function drawBogie(m: MeshBuilder, xc: number, at: { cab?: boolean; half?: number } = {}): void {
  const N = 18, r = BOGIE.r, half = at.half ?? BOGIE.half, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "wheel", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.86));
      extrude(m, "brakeDisc", "z", ngon(10, 0.3, 0, x, ay), side(s, 0.2, 0.28));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: top and bottom lines, down between the axles
      const top: Pt[] = [[0, 0.6], [0.5, 0.62], [0.85, 0.86], [half + 0.3, 0.88], [half + 0.42, 0.8]];
      const low: Pt[] = [[0, 0.36], [0.55, 0.38], [0.9, 0.66], [half + 0.3, 0.7], [half + 0.42, 0.68]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const [t, l] = [at(top), at(low)], x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.06)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.06));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.19, Math.PI / 8, x, ay), side(s, 0.88, 1.1));
          extrude(m, "steel", "z", ngon(8, 0.11, 0, x, ay), side(s, 1.1, 1.13));
          const arm: Ring = [[x - e * 0.05, ay - 0.12], [x - e * 0.05, ay + 0.12], [xc + e * 0.62, 0.56], [xc + e * 0.62, 0.4]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.93, 1.03));
        });
        m.scope("primary suspension", () => {
          m.prism("spring", ngon(8, 0.11, Math.PI / 8, x, s * 0.98), 0.62, 0.72);
          m.rod("damper", [x + e * 0.24, 0.42, s * 1.1], [x + e * 0.24, 0.84, s * 1.1], 0.035, 6);
        });
        // the brake's caliper inside the wheel's rim
        block(m, "spring", ...(e > 0 ? [x - 0.6, x - 0.48] : [x + 0.48, x + 0.6]) as [number, number], 0.4, 0.6, ...side(s, 0.68, 0.88));
      }
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.6, 0.72, s * 1.11], [xc + 0.1, 0.72, s * 1.11], 0.05, 8);
        m.rod("steel", [xc + 0.1, 0.72, s * 1.11], [xc + 0.62, 0.72, s * 1.11], 0.03, 6);
        for (const dx of [-0.6, 0.62]) block(m, "bogieFrame", xc + dx - 0.05, xc + dx + 0.05, 0.56, 0.78, ...side(s, 1.05, 1.16));
      });
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, 0.4, 0.6, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.cap("spring", ngon(12, 0.27, 0, xc, s * 0.85), 0.6, false);
      m.prism("spring", ngon(12, 0.27, 0, xc, s * 0.85), 0.6, 0.7);
      m.loft("rubberSpring", ngon(12, 0.27, 0, xc, s * 0.85), 0.7, ngon(12, 0.31, 0, xc, s * 0.85), 0.85, false);
      m.prism("spring", ngon(12, 0.31, 0, xc, s * 0.85), 0.85, BODY.B - 0.012);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.24, 0, xc + e * (half - 0.48), 0.5);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.26, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
