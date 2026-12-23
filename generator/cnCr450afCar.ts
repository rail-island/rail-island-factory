// The CR450AF's cars behind the nose (cnCr450afNose.ts): the closed dark skirts that hide the bogies
// down to 0.2 m over the rail, the bays and the floor between them, the red and orange slashes at the
// joints, gutters, displays, louvres and vents, the canopy's tail on the roof, and the bogies. Places
// measured with the cameras fitted to five photographs (docs/models/china-units-2.md): body d runs
// from the coach body's front end, the end car's JOIN behind its tip, an intermediate car's 0.25 m
// behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { LeafShape } from "./usTransit.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BODY, CHART, HEM, JOIN, SIDES } from "./cnCr450afNose.ts";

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
export const DOOR_Y: Pt = [1.17, 3.3];
/** The end car: three windows, the one passenger door, a blank stretch, four windows. */
export const END_DOOR: Pt = tip(14.26, 15.32);
export const END_WINDOWS: readonly Pt[] = [tip(9.31, 10.35), tip(10.79, 11.86), tip(12.26, 13.27), tip(17.57, 18.91), tip(19.5, 20.99), tip(21.48, 22.92), tip(23.41, 24.8)];
/** An intermediate car: a door at each end, two windows and after a gap seven more. */
export const MID_DOORS: readonly Pt[] = [[0.24, 1.29], [23.86, 24.91]];
export const MID_WINDOWS: readonly Pt[] = [[4.74, 5.84], [6.49, 7.42], [9.17, 10.47], [11.04, 12.47], [13.07, 14.24], [15.03, 16.34], [17.26, 18.46], [19.05, 20.29], [20.91, 22.11]];
/** Half a bogie bay in the skirts. */
const BAY = 1.9;

// ---------------------------------------------------------------------------
// skirts

/** The skirts along a car: their dark outsides under the silver sides' foot, the bays' inner faces, the floor between the bays, the ends. */
function skirts(m: MeshBuilder, X: At, length: number, bays: readonly Pt[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const zOf = (y: number): number => edgeAt(SIDE, y);
  const strips: ReadonlyArray<readonly [number, number, string]> = [[0.764, 0.985, "silver"], [0.75, 0.764, "seam"], [0.45, 0.75, "skirtG"], [0.2, 0.45, "skirtG"]];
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

/** What the skirts carry: the flaps' seams, the louvres leaning back toward the top, the yellow marks. */
function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, louvres: readonly Pt[], high: readonly number[], low: readonly number[]): void {
  const n = Math.round(length / 2.1), w = length / n;
  for (let i = 1; i < n; i++) if (louvres.every(([a, b]) => i * w < a - 0.1 || i * w > b + 0.3)) paint(m, X, s, "skirtSeam", rect(i * w - 0.006, i * w + 0.006, 0.21, 0.745));
  for (const [a, b] of louvres) {
    const lean = (y: number): number => (y - 0.3) * 0.5, y0 = 0.29, y1 = 0.64;
    paint(m, X, s, "grille", [[a + lean(y0), y0], [b + lean(y0), y0], [b + lean(y1), y1], [a + lean(y1), y1]], 0.005);
  }
  for (const d of high) paint(m, X, s, "markYellow", rect(d - 0.07, d + 0.07, 0.69, 0.715), 0.005);
  for (const d of low) paint(m, X, s, "markYellow", rect(d - 0.06, d + 0.06, 0.455, 0.48), 0.005);
}

// ---------------------------------------------------------------------------
// the slashes at the joints

const [BAND0, BAND1] = SIDES.band;
/**
 * The band's coloured ends as convex pieces [q, y], q from the body's end: orange at the end, two reds
 * toward the windows. All slant one way along the train: an end car's (and every rear end's) reach
 * farther at the foot, a front end's at the top.
 */
type Slash = readonly [string, Pt, Pt, Pt, Pt];
const piece = (mat: string, foot: Pt, top: Pt): Slash => [mat, [foot[0], BAND0], [foot[1], BAND0], [top[1], BAND1], [top[0], BAND1]];
const END_SLASH: readonly Slash[] = [piece("orange", [0, 2.34], [0, 1.09]), piece("redDeep", [2.34, 2.95], [1.09, 1.68]), piece("red", [2.95, 3.65], [1.68, 2.29])];
const FRONT_SLASH: readonly Slash[] = [piece("orange", [0, 1.21], [0, 2.16]), piece("redDeep", [1.21, 1.86], [2.16, 2.9]), piece("red", [1.86, 2.61], [2.9, 3.72])];
const REAR_SLASH: readonly Slash[] = [piece("orange", [0, 1.58], [0, 0.77]), piece("redDeep", [1.58, 2.24], [0.77, 1.22]), piece("red", [2.24, 2.96], [1.22, 1.68])];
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
/** The same slashes across the intermediate cars' orange door leaves (0 the front one, 1 the rear one), u from the leaf's edge nearer the car's end. */
export const DOOR_SLASHES: LeafShape[] = [0, 1].flatMap((door) => (door === 0 ? FRONT_SLASH : REAR_SLASH).filter((q) => q[0] !== "orange").map(([mat, a, b, c, d]): LeafShape => ({ door, mat, inner: true, pts: clip([a, b, c, d], MID_DOORS[0]![0] + 0.025, MID_DOORS[0]![1] - 0.025).map(([q, y]): Pt => [q - MID_DOORS[0]![0], y]) }))).filter((q) => q.pts.length > 2);

function slashes(m: MeshBuilder, X: At, s: number, length: number, end: boolean): void {
  const [a, b] = MID_DOORS[0]!;
  const parts: readonly Pt[] = end ? [[0.012, 9]] : [[0.012, a], [b, 9]];
  const put = (list: readonly Slash[], front: boolean): void => {
    for (const [mat, p0, p1, p2, p3] of list) for (const [q0, q1] of parts) {
      const p = clip([p0, p1, p2, p3], q0, q1);
      if (p.length) paint(m, X, s, mat, p.map(([q, y]): Pt => [front ? q : length - q, y]), 0.004);
    }
  };
  if (!end) put(FRONT_SLASH, true);
  put(end ? END_SLASH : REAR_SLASH, false);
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
  m.scope("slashes", () => slashes(m, X, s, length, end));
  // the band's top still rises behind the crew door
  if (end) paint(m, X, s, "silver", [[0, 2.705], [3.2, BAND1 + 0.002], [0, BAND1 + 0.002]], 0.004);
  m.scope("door frames", () => {
    for (const [a, b] of end ? [END_DOOR] : MID_DOORS) {
      paint(m, X, s, "slot", rect(a - 0.05, b + 0.05, 3.375, 3.4), 0.012);
      // the dark joint round the leaf, up to where the roof turns in
      for (const r of [rect(a - 0.022, a, DOOR_Y[0], BODY.S), rect(b, b + 0.022, DOOR_Y[0], BODY.S), rect(a - 0.022, b + 0.022, DOOR_Y[0] - 0.016, DOOR_Y[0])]) paint(m, X, s, "slot", r, 0.009);
      // the opening button beside the door
      const d = (a + b) / 2 < length / 2 ? b + 0.45 : a - 0.45;
      paint(m, X, s, "slot", rect(d - 0.05, d + 0.05, 1.41, 1.55), 0.006);
    }
  });
  m.scope("displays", () => {
    for (const [a, b] of end ? [tip(17.62, 18.32)] : [[4.7, 5.43], [21.52, 22.29]] as Pt[]) {
      paint(m, X, s, "paneRim", rect(a, b, 2.9, 3.13), 0.007);
      paint(m, X, s, "display", rect(a + 0.035, b - 0.035, 2.93, 3.1), 0.011);
    }
  });
  m.scope("vents", () => {
    // slanting parallelograms on the roof's shoulder, a thin slit under each
    for (const [a, b] of end ? [tip(25.54, 26.78)] : [[1.6, 2.8], [length - 2.8, length - 1.6]] as Pt[]) {
      const k = (a + b) / 2 < length / 2 ? 0.28 : -0.28, q = (g: number): Pt[] => [[a + g + Math.max(0, -k), 3.38 + g * 0.7], [b - g - Math.max(0, k), 3.38 + g * 0.7], [b - g - Math.max(0, -k), 3.55 - g * 0.7], [a + g + Math.max(0, k), 3.55 - g * 0.7]];
      paint(m, X, s, "paneRim", q(0), 0.006);
      paint(m, X, s, "vent", q(0.03), 0.01);
      paint(m, X, s, "slot", rect(a + 0.05, b - 0.3, 3.315, 3.33), 0.006);
    }
  });
  m.scope("skirt marks", () => {
    if (end) skirtMarks(m, X, s, length, [tip(11.4, 11.85), tip(15.5, 16.3), tip(16.9, 17.3), tip(20, 20.4)], [12.8, 14.2, 15.35, 16.7, 18.2, 19.75, 21.1, 27].map((d) => d - JOIN), [23.3, 24.5, 25.75].map((d) => d - JOIN));
    else skirtMarks(m, X, s, length, [[7.1, 7.5], [9.6, 10.0], [10.5, 10.9], [11.35, 11.75], [12.2, 12.6], [13.4, 13.8], [14.3, 14.7], [15.2, 15.6]], [0.5, 5.7, 8.3, 13.1, 16.1, 17.45, 24.4], [2, 3.2, 4.5, 19.7, 20.9, 22.1]);
  });
  // the small legends low on the flank
  m.scope("legends", () => {
    for (const d of end ? [tip(24.3, 24.9)[0]] : [2.4, length - 3]) for (const [q, w, y] of [[0, 0.34, 1.42], [0.42, 0.2, 1.42], [0, 0.5, 1.36]] as const) paint(m, X, s, "legend", rect(d + q, d + q + w, y, y + 0.032), 0.004);
  });
  if (!end) return;
  // CR 450 slanting over the slash, the train's name in gold over the windows
  m.scope("wordmark", () => {
    const put = (text: string, u0: number, h: number, w: number, gap: number, t: number): Pt[] => strokeText(text, 0, 0, h, w, gap, false, t).map(([u, v]): Pt => [u0 + u + v * 0.45, v]);
    const pts = [...put("CR", 0, 0.32, 0.62, 0.06, 0.075), ...put("450", 1.46, 0.19, 0.19, 0.06, 0.05)];
    const [d0, w] = [25.5 - JOIN, 2.36];
    decal(m, X, s, "white", pts.map(([u, v]): Pt => [run ? d0 + u : d0 + w - u, 2.07 + v]), 0.009);
  });
  m.scope("name", () => {
    const [d0, w, h] = [20.3 - JOIN, 0.38, 0.36];
    NAME.forEach((glyph, i) => {
      const u = i * 0.75;
      decal(m, X, s, "gold", glyph.flatMap((q) => stroke(q, 0.05)).map(([a, v]): Pt => [run ? d0 + u + a * w : d0 + 1.88 - u - a * w, 2.95 + v * h]), 0.014);
    });
  });
}

// ---------------------------------------------------------------------------
// roof

/** The arc's folds from the crown out, and the height of its facets at half width z. */
const arcZ: readonly number[] = [8, 7, 6, 5, 4, 3, 2, 1, 0].map((k) => arcAt(k)[1]);
const roofY = (z: number): number => {
  for (let k = 8; k > 0; k--) { const [p, q] = [arcAt(k), arcAt(k - 1)]; if (z <= q[1]) return p[0] + ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]); }
  return BODY.S;
};
/** A patch over the roof's arc on side s between two lines [d, z] of as many points, cut where the arc folds. */
function onRoof(m: MeshBuilder, X: At, mat: string, s: number, inner: readonly Pt[], outer: readonly Pt[], proud: number): void {
  const put = (p: Pt): Vec3 => [X(p[0]), roofY(p[1]) + proud, s * (p[1] + (p[1] > 0 ? proud * 0.4 : 0))], tris: Vec3[] = [];
  for (let i = 0; i + 1 < inner.length; i++) for (const t of [[inner[i]!, inner[i + 1]!, outer[i + 1]!], [inner[i]!, outer[i + 1]!, outer[i]!]] as Pt[][]) for (let k = 0; k + 1 < arcZ.length; k++) {
    let p: Pt[] = [...t];
    for (const [lim, up] of [[arcZ[k]!, 1], [arcZ[k + 1]!, -1]] as const) {
      const q: Pt[] = [];
      p.forEach((a, j) => {
        const b = p[(j + 1) % p.length]!, [f, g] = [(a[1] - lim) * up, (b[1] - lim) * up];
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      });
      p = q;
    }
    for (let j = 1; j + 1 < p.length; j++) if (Math.abs((p[j]![0] - p[0]![0]) * (p[j + 1]![1] - p[0]![1]) - (p[j + 1]![0] - p[0]![0]) * (p[j]![1] - p[0]![1])) > 1e-6) tris.push(put(p[0]!), put(p[j]!), put(p[j + 1]!));
  }
  if (tris.length) m.facets(mat, tris, [0, 1, s * 0.5]);
}

/** The canopy and the lamp panel run on over the roof behind the nose: the one closing over the crown 3.4 m back, the other in a point 2.2 m back. */
function canopyTail(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), z = (u: number): number => CHART.point(u, JOIN)[2];
  const edge: readonly Pt[] = [[-0.02, z(0.95)], [0.9, 1.18], [1.8, 1.07], [2.5, 0.9], [3, 0.62], [3.3, 0.3], [3.4, 0]];
  const low: readonly Pt[] = [[-0.02, z(1.03)], [0.9, 1.255], [1.7, 1.2], [2.4, 1.16]], out: readonly Pt[] = [[-0.02, z(2.14)], [0.9, 1.405], [1.7, 1.31], [2.4, 1.16]];
  m.scope("canopy tail", () => {
    for (const s of [1, -1]) {
      onRoof(m, X, "canopy", s, edge.map((p): Pt => [p[0], 0]), edge, 0.005);
      onRoof(m, X, "canopy", s, low, out, 0.005);
    }
  });
  // a flange behind the joint, where the nose's facets stand a little inside the car's
  m.scope("nose joint", () => {
    const ring: Pt[] = [...SIDE, arcAt(6), arcAt(7), arcAt(8)];
    for (const s of [1, -1]) for (let i = 0; i + 1 < ring.length; i++) {
      const [[y0, z0], [y1, z1]] = [ring[i]!, ring[i + 1]!], k = 0.96, o = 1.9;
      const at = (y: number, q: number, w: number): Vec3 => [X(0.004), o + (y - o) * w, s * q * w];
      const [a, b, c, d] = [at(y0, z0, 0.9995), at(y1, z1, 0.9995), at(y1, z1, k), at(y0, z0, k)];
      m.facets(y1 < 0.76 ? "skirtG" : y0 > 3.45 ? "canopy" : "silver", [a, b, c, a, c, d], [e, 0, 0]);
    }
  });
}

/** Low aerials along the crown, the panels' joints across the roof. */
function roof(m: MeshBuilder, X: At, end: boolean, length: number): void {
  if (end) canopyTail(m, X);
  const C = BODY.C, e = Math.sign(X(0) - X(1));
  m.scope("aerials", () => {
    for (const d of end ? [4.6, 5.7, 6.8, 7.9, 9.0] : [length / 2]) {
      const x = X(d), fin: Ring = [[x + e * 0.19, C - 0.02], [x - e * 0.19, C - 0.02], [x - e * 0.12, C + 0.09], [x - e * 0.02, C + 0.1]];
      extrude(m, "aerial", "z", e > 0 ? [...fin].reverse() : fin, [-0.045, 0.045]);
    }
  });
  m.scope("roof seams", () => {
    for (const d of end ? [8.2, 12.4, 16.6] : [4.6, 8.8, 13.0, 17.2, 21.0]) for (const s of [1, -1]) onRoof(m, X, "roofSeam", s, [[d, 0], [d + 0.014, 0]], [[d, 1.5], [d + 0.014, 1.5]], 0.004);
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

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 14, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(10, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "wheel", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.86));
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
      m.cap("spring", ngon(8, 0.27, 0, xc, s * 0.85), 0.6, false);
      m.prism("spring", ngon(8, 0.27, 0, xc, s * 0.85), 0.6, 0.7);
      m.loft("rubberSpring", ngon(8, 0.27, 0, xc, s * 0.85), 0.7, ngon(8, 0.31, 0, xc, s * 0.85), 0.85, false);
      m.prism("spring", ngon(8, 0.31, 0, xc, s * 0.85), 0.85, BODY.B - 0.012);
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
