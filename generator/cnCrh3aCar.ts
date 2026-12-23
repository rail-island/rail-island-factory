// The CRH3A's cars behind the nose (cnCrh3aNose.ts): the seam along the sides and the deep white
// skirts under it with their brown grilles, open over the bogies in bays, the doors' black rubber,
// displays, the train's name, the roof's fairings, hatches and aerials, the pantograph's housing and
// the bogies. Measured on elevations rectified with the cameras fitted to the photographs (5238 and
// 5244 the left side, 5253 the right side at both ends of the train): doors, windows and grilles agree
// within 0.1 m (docs/models/china-units-3.md). Body d runs from the coach body's front end, the end
// car's JOIN behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { hexie } from "./cnCrh380aNose.ts";
import { cross, dot, sub } from "./noseChart.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BAY_Y, BODY, HEM, JOIN } from "./cnCrh3aNose.ts";

type At = (d: number) => number;

/** The roof's arc, k eighths of a quarter turn up from the shoulder: [y, half width]. */
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The side by height: the skirt from its edge to the seam, the body over it, the roof's first facets. */
const SIDE: readonly Pt[] = [HEM[4]!, HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], arcAt(1), arcAt(2), arcAt(3), arcAt(4), arcAt(5)];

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

const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;
const tip = (a: number, b: number): Pt => [r4(a - JOIN), r4(b - JOIN)];
export const DOOR_Y: Pt = [1.15, 3.25];
export const END_DOOR: Pt = tip(8.03, 9.07);
/** The leading end car's six windows; the rear end car's, a narrow pane ahead of six (5238, 5253 at Guilin). */
export const END_WINDOWS: readonly Pt[] = [0, 1, 2, 3, 4, 5].map((i) => tip(11.02 + i * 2.2, 12.29 + i * 2.2));
export const REAR_WINDOWS: readonly Pt[] = [tip(10.92, 11.45), ...[0, 1, 2, 3, 4, 5].map((i) => tip(12.1 + i * 1.98, 13.37 + i * 1.98))];
/** An intermediate car: a door at each end, nine windows between them. */
export const MID_DOORS: readonly Pt[] = [[0.43, 1.49], [23.66, 24.72]];
export const MID_WINDOWS: readonly Pt[] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i): Pt => [r4(5.55 + i * 1.97), r4(6.81 + i * 1.97)]);

/** A bay in the skirts: its front and its rear edge, each [at the top, at the skirt's foot]; `flap` the end an angled plate closes. */
interface Bay { front: Pt; rear: Pt; flap: 1 | -1 | 0 }
const END_BAYS: readonly Bay[] = [{ front: [-1, -1], rear: tip(8.0, 8.0), flap: 1 }, { front: tip(21.62, 21.78), rear: tip(25.68, 26.1), flap: 0 }];
const MID_BAYS: readonly Bay[] = [{ front: [1.55, 1.18], rear: [5.78, 5.78], flap: 1 }, { front: [19.3, 19.42], rear: [23.36, 23.8], flap: 0 }];
/** The seam between the sides and the skirts. */
const SEAM = 0.965;

// ---------------------------------------------------------------------------
// the skirts

function skirts(m: MeshBuilder, X: At, length: number, bays: readonly Bay[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.05, roofY = 0.95, low = HEM[4]![0];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  /** A bay's edge at height y: straight down, then out to the foot's corner. */
  const edge = (p: Pt, y: number): number => p[0] + (p[1] - p[0]) * Math.min(1, Math.max(0, (BAY_Y - y) / (BAY_Y - low))) ** 1.5;
  const ys: readonly number[] = [BAY_Y, HEM[2]![0], HEM[3]![0], low];
  m.scope("skirts", () => {
    for (const s of [1, -1]) {
      quad("body", [X(0), SEAM, s * zAt(SEAM)], [X(length), SEAM, s * zAt(SEAM)], [X(length), BAY_Y, s * zAt(BAY_Y)], [X(0), BAY_Y, s * zAt(BAY_Y)], [0, 0, s]);
      for (let i = 0; i < 3; i++) {
        const [y0, y1] = [ys[i + 1]!, ys[i]!];
        let from: Pt = [0, 0];
        for (let k = 0; k <= bays.length; k++) {
          const b = bays[k], to: Pt = b ? b.front : [length, length];
          const [a0, a1, b0, b1] = [edge(from, y0), edge(from, y1), edge(to, y0), edge(to, y1)];
          if (b0 > a0) quad("body", [X(a0), y0, s * zAt(y0)], [X(b0), y0, s * zAt(y0)], [X(b1), y1, s * zAt(y1)], [X(a1), y1, s * zAt(y1)], [0, -0.4, s]);
          if (b) from = b.rear;
        }
      }
    }
    // the bays: end walls across the car, the hem's thickness and its inner face, the ceiling
    for (const b of bays) {
      const [a, z] = [Math.max(0, b.front[0]), b.rear[0]];
      for (const [p, w] of [[b.front, -1], [b.rear, 1]] as const) {
        if (p[0] < 0) continue;
        quad("under", [X(p[0]), roofY, zAt(roofY)], [X(p[0]), roofY, -zAt(roofY)], [X(p[0]), BAY_Y, -zAt(BAY_Y)], [X(p[0]), BAY_Y, zAt(BAY_Y)], [w * e, 0, 0]);
        for (let i = 0; i < 3; i++) { const [y0, y1] = [ys[i]!, ys[i + 1]!]; quad("under", [X(edge(p, y0)), y0, zAt(y0)], [X(edge(p, y0)), y0, -zAt(y0)], [X(edge(p, y1)), y1, -zAt(y1)], [X(edge(p, y1)), y1, zAt(y1)], [w * e, -0.2, 0]); }
      }
      quad("under", [X(a), roofY, zAt(roofY) - T], [X(z), roofY, zAt(roofY) - T], [X(z), roofY, T - zAt(roofY)], [X(a), roofY, T - zAt(roofY)], [0, -1, 0]);
      for (const s of [1, -1]) {
        quad("under", [X(a), roofY, s * (zAt(roofY) - T)], [X(z), roofY, s * (zAt(roofY) - T)], [X(z), BAY_Y, s * (zAt(BAY_Y) - T)], [X(a), BAY_Y, s * (zAt(BAY_Y) - T)], [0, 0, -s]);
        quad("under", [X(a), BAY_Y, s * zAt(BAY_Y)], [X(z), BAY_Y, s * zAt(BAY_Y)], [X(z), BAY_Y, s * (zAt(BAY_Y) - T)], [X(a), BAY_Y, s * (zAt(BAY_Y) - T)], [0, -1, 0]);
        // the plate behind the wheels leans in toward the track: a brown louvre over a white foot
        if (b.flap) {
          const foot = low + 0.02, half = (y: number): number => zAt(foot) + ((zAt(BAY_Y) - zAt(foot)) * (y - foot)) / (BAY_Y - foot);
          const at = (y: number, k: number): Vec3 => [X(z - 0.4 * k), y, s * (half(y) - 0.01 - 0.38 * k)], back = (y: number): Vec3 => [X(z), y, s * (half(y) - 0.39)];
          for (const [mat, y0, y1] of [["body", foot, 0.42], ["grille", 0.42, BAY_Y]] as const) quad(mat, at(y0, 0), at(y0, 1), at(y1, 1), at(y1, 0), [e, 0, s]);
          quad("under", at(foot, 1), back(foot), back(BAY_Y), at(BAY_Y, 1), [0, 0, -s]);
          m.facets("under", [at(foot, 0), at(foot, 1), back(foot)], [0, -1, 0]);
        }
      }
    }
    // the floor between the bays, and the ends
    let from = 0;
    const zf = HEM[4]![1];
    for (let k = 0; k <= bays.length; k++) {
      const b = bays[k], to = b ? b.front[1] : length;
      if (to > from) quad("under", [X(from), low, zf], [X(to), low, zf], [X(to), low, -zf], [X(from), low, -zf], [0, -1, 0]);
      if (b) from = b.rear[1];
    }
    const down: readonly number[] = [0.958, BAY_Y, HEM[2]![0], HEM[3]![0], low];
    for (const [d, w] of [[0, 1], [length, -1]] as const) if (d > 0 || bays[0]!.front[0] > 0) for (let i = 0; i < 4; i++) {
      const [p, q] = [down[i]!, down[i + 1]!];
      quad("under", [X(d), p, zAt(p)], [X(d), p, -zAt(p)], [X(d), q, -zAt(q)], [X(d), q, zAt(q)], [w * e, 0, 0]);
    }
  });
}

/** What the skirts carry: the seam and its bolts, the panels' joints, the grilles of each side. */
function skirtMarks(m: MeshBuilder, X: At, s: number, end: boolean, length: number, bays: readonly Bay[]): void {
  const at = (d: number): number => (end ? d - JOIN : d);
  const inBay = (d: number, r: number): boolean => bays.some((b) => d > b.front[0] - r - 0.45 && d < b.rear[0] + r);
  paint(m, X, s, "seam", rect(0, length, SEAM - 0.007, SEAM + 0.007), 0.004);
  const joints = end ? [8.47, 9.47, 10.87, 12.47, 13.75, 15.07, 16.7, 18.67, 20.2, 21.35] : [6.0, 7.1, 8.3, 9.1, 10.5, 11.8, 13.2, 14.6, 15.9, 17.1, 18.3];
  for (const d of joints.map(at)) {
    // each joint bends forward at its middle
    const q = (y0: number, y1: number, a: number, b: number): Pt[] => [[d + a - 0.006, y0], [d + a + 0.006, y0], [d + b + 0.006, y1], [d + b - 0.006, y1]];
    paint(m, X, s, "seamSoft", q(0.29, 0.6, -0.08, 0), 0.004);
    paint(m, X, s, "seamSoft", q(0.6, SEAM - 0.01, 0, 0.05), 0.004);
  }
  const n = Math.round(length / 0.85);
  for (let i = 1; i < n; i++) { const d = (length * i) / n; if (!inBay(d, 0.1)) for (const o of [-0.07, 0.07]) paint(m, X, s, "seamSoft", rect(d + o - 0.013, d + o + 0.013, 0.9, 0.926), 0.004); }
  /** A brown grille of upright slats. */
  const grille = (d0: number, d1: number): void => {
    paint(m, X, s, "grille", rect(d0, d1, 0.33, 0.73), 0.005);
    const k = Math.round((d1 - d0) / 0.1);
    for (let i = 0; i <= k; i++) { const d = d0 + 0.012 + ((d1 - d0 - 0.024) * i) / k; paint(m, X, s, i % k ? "grilleRib" : "seam", rect(d - 0.012, d + 0.012, 0.335, 0.725), 0.009); }
  };
  /** Three columns of white louvres. */
  const louvres = (d0: number, d1: number): void => {
    const w = (d1 - d0) / 3;
    for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { const y = 0.36 + k * 0.066, d = d0 + i * w + k * 0.012; paint(m, X, s, "slot", rect(d, d + w - 0.05, y, y + 0.02), 0.005); }
  };
  const darks = (list: ReadonlyArray<readonly [number, number]>, y0: number, y1: number): void => { for (const [a, b] of list) paint(m, X, s, "slot", [[at(a) - 0.04, y0], [at(b) - 0.04, y0], [at(b) + 0.03, y1], [at(a) + 0.03, y1]], 0.005); };
  m.scope("grilles", () => {
    const right: Pt[] = end ? [[8.97, 9.29], [11.32, 11.94], [12.77, 13.39], [19.12, 19.74], [20.65, 21.27]] : [[9.4, 10.0], [10.85, 11.45], [12.35, 12.97], [17.38, 17.98]];
    const left: Pt[] = end ? [[8.92, 9.27], [19.02, 19.64], [20.6, 21.18]] : [[9.3, 9.92], [10.8, 11.45], [17.48, 18.1]];
    for (const [a, b] of s > 0 ? right : left) grille(at(a), at(b));
    // the leaning louvre ahead of them, a small hatch
    const k = at(end ? 9.72 : 6.2);
    paint(m, X, s, "slot", [[k - 0.06, 0.55], [k + 0.02, 0.55], [k + 0.09, 0.8], [k + 0.01, 0.8]], 0.005);
    if (s > 0) {
      const h = at(end ? 10.12 : 6.7);
      for (const r of [rect(h, h + 0.42, 0.46, 0.468), rect(h, h + 0.42, 0.792, 0.8), rect(h, h + 0.008, 0.468, 0.792), rect(h + 0.412, h + 0.42, 0.468, 0.792)]) paint(m, X, s, "seamSoft", r, 0.004);
      for (const o of [0.12, 0.3]) paint(m, X, s, "slot", rect(h + o - 0.02, h + o + 0.02, 0.5, 0.53), 0.004);
      darks(end ? [[17.75, 17.99]] : [[16.05, 16.32]], 0.72, 0.8);
    } else {
      if (end) { louvres(at(11.27), at(12.2)); louvres(at(12.52), at(13.45)); }
      darks(end ? [[17.02, 17.37], [17.52, 17.87], [18.02, 18.37]] : [[15.55, 15.9], [16.12, 16.45], [16.62, 16.95]], 0.4, 0.62);
      darks(end ? [[17.72, 17.97]] : [[16.1, 16.34]], 0.72, 0.8);
    }
    // the seams over the leading deflector: two brown louvres in white
    if (end) for (const y of [0.42, 0.72]) paint(m, X, s, "grille", [[at(8.02), y], [at(8.4), y + 0.02], [at(8.44), y + 0.12], [at(8.02), y + 0.1]], 0.005);
  });
}

// ---------------------------------------------------------------------------
// the sides' fittings

/** A door's black rubber: a frame `w` wide round the leaf with rounded corners. */
function rubber(m: MeshBuilder, X: At, s: number, a: number, b: number, w: number): void {
  const [y0, y1] = DOOR_Y, r = 0.09, o: Pt[] = [], i: Pt[] = [];
  for (const [cd, cy, a0] of [[b, y1, 0], [a, y1, 1], [a, y0, 2], [b, y0, 3]] as const) for (let k = 0; k <= 3; k++) {
    const t = ((a0 + k / 3) * Math.PI) / 2, [c, n] = [Math.cos(t), Math.sin(t)], [dx, dy] = [a0 === 0 || a0 === 3 ? -r : r, a0 < 2 ? -r : r];
    o.push([cd + dx + (r + w) * c, cy + dy + (r + w) * n]);
    i.push([cd + dx + r * c, cy + dy + r * n]);
  }
  for (let k = 0; k < o.length; k++) { const j = (k + 1) % o.length; paint(m, X, s, "trim", [o[k]!, o[j]!, i[j]!, i[k]!], 0.019); }
}

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, length: number, bays: readonly Bay[], rear: boolean): void {
  const run = s * Math.sign(X(0) - X(1)) < 0;
  m.scope("door frames", () => {
    for (const [a, b] of end ? [END_DOOR] : MID_DOORS) {
      // the handle toward the car's near end
      const near = (a + b) / 2 < length / 2;
      rubber(m, X, s, a - 0.006, b + 0.006, 0.048);
      paint(m, X, s, "seam", rect(a - 0.09, b + 0.09, 3.36, 3.385), 0.012);
      const h = near ? a + 0.13 : b - 0.13;
      paint(m, X, s, "chrome", [[h - 0.035, 2.33], [h, 2.295], [h + 0.035, 2.33], [h + 0.035, 2.39], [h, 2.425], [h - 0.035, 2.39]], 0.009);
      const g = near ? b + 0.2 : a - 0.2;
      if (!end) paint(m, X, s, "chrome", rect(near ? a - 0.24 : b + 0.2, near ? a - 0.2 : b + 0.24, 1.5, 1.73), 0.009);
      paint(m, X, s, "slot", rect(g - 0.02, g + 0.02, 1.05, 1.13), 0.006);
    }
  });
  m.scope("displays", () => {
    for (const [a, b] of end ? [rear ? tip(12.32, 13.02) : tip(11.27, 11.97)] : [[5.85, 6.55], [21.65, 22.32]] as Pt[]) {
      paint(m, X, s, "band", rect(a, b, BODY.S, 3.04), 0.004);
      paint(m, X, s, "display", rect(a + 0.05, b - 0.05, 2.915, 3.0), 0.009);
    }
  });
  m.scope("skirt marks", () => skirtMarks(m, X, s, end, length, bays));
  m.scope("small marks", () => {
    // the data lines low on the side near the car's inner end, the lifting marks
    const d0 = end ? 23.55 - JOIN : length - 3.55;
    for (const [a, w] of [[0, 0.62], [0.7, 0.42]] as const) for (const y of [1.36, 1.405]) paint(m, X, s, "lettering", rect(d0 + a, d0 + a + w, y, y + 0.022), 0.004);
    for (const d of end ? [15.0 - JOIN, 23.1 - JOIN, 25.1 - JOIN] : [2.3, length - 2.3]) paint(m, X, s, "slot", rect(d - 0.02, d + 0.02, 1.03, 1.12), 0.004);
  });
  if (!end) return;
  // the railway's emblem and the train's name over the windows
  m.scope("name", () => {
    const d0 = (rear ? 16.5 : 15.95) - JOIN;
    decal(m, X, s, "lettering", hexie(0.27, 0.6, 0.032).map(([u, v]): Pt => [run ? d0 + u : d0 - u, 3.15 + v]), 0.012);
    const c: Pt = [d0 - 1.3, 3.285], ring: Pt[] = [];
    for (let i = 0; i < 10; i++) {
      const [t0, t1] = [-0.7 + (i / 10) * 4.55, -0.7 + ((i + 1) / 10) * 4.55], q = (r: number, t: number): Pt => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)];
      ring.push(q(0.13, t0), q(0.13, t1), q(0.105, t1), q(0.13, t0), q(0.105, t1), q(0.105, t0));
    }
    for (const r of [rect(c[0] - 0.05, c[0] + 0.05, 3.28, 3.305), rect(c[0] - 0.012, c[0] + 0.012, 3.16, 3.28), rect(c[0] - 0.08, c[0] + 0.08, 3.135, 3.16)]) ring.push(r[0]!, r[1]!, r[2]!, r[0]!, r[2]!, r[3]!);
    decal(m, X, s, "lettering", ring, 0.012);
  });
}

// ---------------------------------------------------------------------------
// roof

/** A patch over the roof's arc: half widths z0..z1 on side s, d0..d1, `proud` off it. */
function onRoof(m: MeshBuilder, X: At, mat: string, s: number, z0: number, z1: number, d: readonly [number, number, number, number], proud: number): void {
  const zs = [z0, ...arcZ.filter((z) => z > z0 + 1e-4 && z < z1 - 1e-4), z1];
  for (let i = 0; i + 1 < zs.length; i++) {
    const [a, b] = [zs[i]!, zs[i + 1]!], k = (z: number): number => (z1 > z0 ? (z - z0) / (z1 - z0) : 0);
    const at = (z: number, r: 0 | 1): Vec3 => [X(d[r]! + (d[r + 2]! - d[r]!) * k(z)), roofY(z) + proud, s * (z + proud * 0.4)];
    m.facets(mat, [at(a, 0), at(a, 1), at(b, 1), at(a, 0), at(b, 1), at(b, 0)], [0, 1, s * 0.4]);
  }
}
/** The arc's folds from the crown out, and the height of its facets at half width z. */
const arcZ: readonly number[] = [8, 7, 6, 5, 4, 3, 2, 1, 0].map((k) => arcAt(k)[1]);
const roofY = (z: number): number => {
  for (let k = 8; k > 0; k--) { const [p, q] = [arcAt(k), arcAt(k - 1)]; if (z <= q[1]) return p[0] + ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]); }
  return BODY.S;
};

/** A fairing standing on the roof: stations [d, height over the crown, half width of its top], its sides falling to the roof 0.3 m further out; closed at both ends. */
function fairing(m: MeshBuilder, X: At, mat: string, st: ReadonlyArray<readonly [number, number, number]>, spread = 0.3): void {
  const C = BODY.C, core: Vec3 = [(X(st[0]![0]) + X(st[st.length - 1]![0])) / 2, C - 1.2, 0];
  const ring = ([d, h, w]: readonly [number, number, number]): Vec3[] => {
    const [r, zb] = [Math.min(1, Math.max(0, h) / 0.12), w + spread];
    const y = (z: number, k: number): number => roofY(z) - 0.012 + k * (h + 0.012 + r * 0.8 * (C - roofY(z)));
    return [[X(d), y(0, 1), 0], [X(d), y(w * 0.6, 1), w * 0.6], [X(d), y(w, 0.94), w], [X(d), y(w + spread * 0.45, 0.6), w + spread * 0.45], [X(d), roofY(zb) - 0.012, zb]];
  };
  const put = (a: Vec3, b: Vec3, c: Vec3): void => {
    const n = cross(sub(b, a), sub(c, a));
    if (Math.hypot(n[0], n[1], n[2]) < 1e-7) return;
    const k = dot(n, sub([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], core)) < 0 ? -1 : 1;
    m.facets(mat, [a, b, c], [n[0] * k, n[1] * k, n[2] * k]);
  };
  const rings = st.map((p) => ring(p));
  for (const s of [1, -1]) {
    const at = (p: Vec3): Vec3 => [p[0], p[1], s * p[2]];
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < 4; j++) {
      const [a, b, c, d] = [at(rings[i]![j]!), at(rings[i + 1]![j]!), at(rings[i + 1]![j + 1]!), at(rings[i]![j + 1]!)];
      put(a, b, c);
      put(a, c, d);
    }
    for (const r of [rings[0]!, rings[rings.length - 1]!]) { const foot: Vec3 = [r[0]![0], r[4]![1], 0]; for (let j = 0; j < 4; j++) put(at(r[j]!), at(r[j + 1]!), foot); }
  }
}
/** The dark intake in a fairing's sloping end: louvres across it, from d0 (h0 over the crown) to d1 (h1). */
function intake(m: MeshBuilder, X: At, d0: number, h0: number, d1: number, h1: number, w: number): void {
  const C = BODY.C, y = (d: number, z: number): number => C + h0 + ((h1 - h0) * (d - d0)) / (d1 - d0) - 0.2 * (C - roofY(z));
  const slab = (mat: string, a: number, b: number, z: number, o: number): void => {
    const f = w * 0.6, zs = z > f ? [-z, -f, 0, f, z] : [-z, 0, z];
    for (let i = 0; i + 1 < zs.length; i++) { const p = (d: number, q: number): Vec3 => [X(d), y(d, Math.abs(q)) + o, q]; const [z0, z1] = [zs[i]!, zs[i + 1]!]; m.facets(mat, [p(a, z0), p(b, z0), p(b, z1), p(a, z0), p(b, z1), p(a, z1)], [0, 1, 0]); }
  };
  slab("slot", d0, d1, w * 0.9, 0.007);
  const n = 7;
  for (let i = 1; i < n; i++) { const d = d0 + ((d1 - d0) * i) / n; slab("roofEdge", d - 0.035, d + 0.035, w * 0.86, 0.012); }
}

function roof(m: MeshBuilder, X: At, end: boolean, length: number): void {
  const e = Math.sign(X(0) - X(1)), C = BODY.C;
  // a flange behind the joint, where the nose's facets stand a little inside the car's
  if (end) m.scope("nose joint", () => {
    const ring: Pt[] = [...SIDE.filter((p) => p[0] > 0.9), arcAt(6), arcAt(7), arcAt(8)], tris: Vec3[] = [];
    for (const s of [1, -1]) for (let i = 0; i + 1 < ring.length; i++) {
      const [[y0, z0], [y1, z1]] = [ring[i]!, ring[i + 1]!], k = 0.96, o = 1.9;
      const at = (y: number, z: number, q: number): Vec3 => [X(0.004), o + (y - o) * q, s * z * q];
      const [a, b, c, d] = [at(y0, z0, 0.9995), at(y1, z1, 0.9995), at(y1, z1, k), at(y0, z0, k)];
      tris.push(a, b, c, a, c, d);
    }
    m.facets("body", tris, [e, 0, 0]);
  });
  m.scope("air conditioning", () => {
    if (end) {
      const [a, b] = tip(21.6, 27.35);
      fairing(m, X, "roofG", [[a, -0.02, 0.5], [a + 0.55, 0.09, 0.62], [a + 1.05, 0.165, 0.7], [a + 3.5, 0.17, 0.72], [b, 0.06, 0.72]]);
      intake(m, X, a + 3.7, 0.159, b - 0.25, 0.073, 0.6);
    } else {
      fairing(m, X, "roofG", [[0.12, 0.12, 0.72], [0.5, 0.165, 0.72], [2.7, 0.17, 0.72], [4.6, 0.08, 0.66], [5.6, -0.02, 0.5]]);
      intake(m, X, 2.85, 0.163, 4.45, 0.087, 0.6);
    }
  });
  m.scope("aerials", () => {
    // the low box over the nose's joint with a grille in each side, three fins along the crown
    if (end) {
      const [a, b] = tip(7.98, 9.05), [xa, xb] = [X(a), X(b)];
      const base: Ring = [[Math.min(xa, xb), -0.42], [Math.max(xa, xb), -0.42], [Math.max(xa, xb), 0.42], [Math.min(xa, xb), 0.42]];
      const top: Ring = base.map(([x, z]): [number, number] => [x + (x < (xa + xb) / 2 ? 0.25 : -0.25), z * 0.82]);
      m.loft("roofG", base, C - 0.08, top, C + 0.06, true);
      for (const s of [1, -1]) block(m, "slot", Math.min(X(b - 0.75), X(b - 0.35)), Math.max(X(b - 0.75), X(b - 0.35)), C + 0.01, C + 0.04, ...side(s, 0.34, 0.39));
    }
    for (const d of end ? [16.7 - JOIN, 18.7 - JOIN, 20.7 - JOIN] : [length * 0.36]) {
      const x = X(d), fin: Ring = [[x + e * 0.17, C - 0.02], [x - e * 0.17, C - 0.02], [x - e * 0.12, C + 0.12], [x - e * 0.03, C + 0.13]];
      extrude(m, "roofEdge", "z", e > 0 ? fin.slice().reverse() : fin, [-0.03, 0.03]);
      block(m, "roofEdge", x - 0.2, x + 0.2, C - 0.02, C + 0.012, -0.08, 0.08);
    }
  });
  m.scope("roof hatches", () => {
    // the dark hatch on the roof's edge beside the air conditioning
    const h = end ? 25.05 - JOIN : 4.55;
    for (const s of [1, -1]) {
      onRoof(m, X, "slot", s, 1.24, 1.4, [h - 0.3, h + 0.3, h - 0.3, h + 0.3], 0.006);
    }
  });
}

/** Everything the bodies carry besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; rear: boolean }): void {
  const bays = car.end ? END_BAYS : MID_BAYS;
  skirts(m, X, car.length, bays);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length, bays, car.rear));
  m.scope("roof", () => roof(m, X, car.end, car.length));
}

/** Where an intermediate car's pantograph stands, body d. */
export const PANTOGRAPH_AT = 20.7;
/**
 * The pantograph car's roof (car 2, 5253 and 5244): a long rounded housing over the high-voltage gear
 * ahead of the arm, whose knee stands over it, its sides running on back as screens on both sides; red insulators and the
 * busbar on the deck behind it. x is the arm's middle, the car's front toward +X.
 */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  const X = (d: number): number => x - (d - PANTOGRAPH_AT);
  m.scope("housing", () => fairing(m, X, "roofG", [[12.2, -0.02, 0.5], [13.2, 0.08, 0.62], [14.4, 0.2, 0.72], [15.8, 0.28, 0.76], [17.1, 0.29, 0.76], [18.2, 0.22, 0.76], [19.0, 0.08, 0.76]], 0.36));
  m.scope("screens", () => {
    for (const s of [1, -1]) {
      const [z0, z1] = side(s, 1.0, 1.05), foot = C - 0.22, line: Pt[] = [[16.9, -0.17], [17.9, 0.08], [19.0, 0.13], [20.4, 0.08], [22.6, 0.02], [23.7, -0.15]];
      const low = line.map(([d]): [number, number] => [X(d), foot]), up = line.map(([d, h]): [number, number] => [X(d), C + h]);
      plate(m, "roofG", low, up, z0, z1);
    }
  });
  m.scope("insulators", () => {
    const post = (px: number, z: number, h: number): void => {
      m.rod("slot", [px, C - 0.1, z], [px, C + 0.03, z], 0.085, 8);
      for (let k = 0; k < 4; k++) m.rod("insulator", [px, C + 0.04 + k * 0.06, z], [px, C + 0.075 + k * 0.06, z], 0.085, 8);
      m.rod("insulator", [px, C + 0.02, z], [px, C + h, z], 0.045, 6);
    };
    for (const px of [X(22.7), X(23.3)]) for (const z of [0.45, -0.45]) post(px, z, 0.3);
    m.rod("pantograph", [X(23.3), C + 0.31, 0.45], [X(23.3), C + 0.31, -0.45], 0.022, 6);
    for (const z of [0.45, -0.45]) m.rod("pantograph", [X(23.35), C + 0.31, z], [X(22.1), C + 0.31, z], 0.022, 6);
  });
}

// ---------------------------------------------------------------------------
// the bogie seen in the bays: a welded frame with deep drooped side beams, coil springs over the axle
// boxes, air springs, yaw dampers along the beams, disc-braked 0.92 m wheels

export const BOGIE = { half: 1.25, r: 0.46 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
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
      const low: Pt[] = [[0, 0.3], [0.55, 0.32], [0.88, 0.6], [half + 0.3, 0.66], [half + 0.42, 0.66]];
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
