// The TGV M's cars behind the nose (frTgvMNose.ts). The power car: the windowless cab door between
// its handrail recesses, the grey skirts running uncut past the bogies, the louvred roof shoulders and
// the pantograph well near the rear. The double-deck trailers: the air-conditioning panels, the door
// frames, the cable along the roof; the trailer beside a power car with its windowless equipment
// section. The bogies. See docs/models/france-trains.md.
//
// Measured on 1402 at Tournai (cameras of the nose), 1008 from above, 998 at Poitiers (side-on);
// assets/sncf-tgv-m/SOURCES.md. Body d runs from the body's front end: a power car's 6.02 m behind
// its tip (`tip`), a trailer's 0.25 m behind its joint.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { insulator, singleArm } from "./czElectricKit.ts";
import { BODY, JOIN, SKIRT_FOOT } from "./frTgvMNose.ts";

type At = (d: number) => number;

// ---------------------------------------------------------------------------
// the section and paint laid on it

/** The roof's arc, k steps up from the shoulder: [y, half width]. */
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The skirt's half widths at its foot and top, over W (the body's `tiltSection`). */
export const SKIRT_W = { wl: 1.436 / BODY.W, wa: 1.447 / BODY.W } as const;
const SIDE: readonly Pt[] = [[SKIRT_FOOT, BODY.W * SKIRT_W.wl], [BODY.A, BODY.W * SKIRT_W.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...Array.from({ length: BODY.arc }, (_, k): Pt => arcAt(k + 1))];

/** The outward normal [y, z] of the section's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!, l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  if (i === SIDE.length - 1) return [1, 0];
  const a = facing(Math.max(0, i - 1)), b = facing(i), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the section folds; y runs up the side and on over the roof to the crown. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!;
    let p: Pt[] = [...poly];
    for (const up of [1, -1]) {
      const lim = up > 0 ? y0 : y1, q: Pt[] = [];
      for (let k = 0; k < p.length; k++) {
        const a = p[k]!, b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      }
      p = q;
    }
    if (p.length < 3) continue;
    const n = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * Math.max(0, z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, n[0], s * n[1]]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle with its corners cut. */
const plaque = (d0: number, d1: number, y0: number, y1: number, r: number): Pt[] => [[d0 + r, y0], [d1 - r, y0], [d1, y0 + r], [d1, y1 - r], [d1 - r, y1], [d0 + r, y1], [d0, y1 - r], [d0, y0 + r]];
/** The outline of a plaque, w wide. */
function outline(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], w: number, proud = 0.004): void {
  const d = p.map((q) => q[0]), y = p.map((q) => q[1]), c: Pt = [(Math.min(...d) + Math.max(...d)) / 2, (Math.min(...y) + Math.max(...y)) / 2];
  const hd = Math.max(...d) - c[0], hy = Math.max(...y) - c[1], inner = p.map((q): Pt => [c[0] + ((q[0] - c[0]) * (hd - w)) / hd, c[1] + ((q[1] - c[1]) * (hy - w)) / hy]);
  p.forEach((a, k) => { const j = (k + 1) % p.length; paint(m, X, s, mat, [a, p[j]!, inner[j]!, inner[k]!], proud); });
}
/** Loose painted triangles [d, y] on the flat side. */
function decal(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map((q): Vec3 => [X(q[0]), q[1], s * (edgeAt(SIDE, q[1]) + proud)]), [0, 0, s]);
}
/** A dark hoop over the whole section at d, w wide. */
function hoop(m: MeshBuilder, X: At, mat: string, d: number, w: number, y0: number): void {
  for (const s of [1, -1]) paint(m, X, s, mat, rect(d - w / 2, d + w / 2, y0, BODY.C), 0.005);
}

// ---------------------------------------------------------------------------
// layout (body d)

const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
/** The power car's crew door, d behind the body's front, sill and head. */
export const CAB_DOOR = { d: [tip(6.89), tip(7.46)], y: [1.49, 3.37] } as const;
/** The trailers' windows: five on the upper deck, four on the lower under the last four, the landing's small one behind the door. */
export const UPPER: Pt[] = Array.from({ length: 5 }, (_, i): Pt => [0.95 + i * 2.18, 0.95 + i * 2.18 + 1.92]);
export const LOWER: Pt[] = UPPER.slice(1).map((q): Pt => [q[0] + 0.08, q[1] - 0.08]);
export const LANDING: Pt = [15.55, 16.35];
export const TRAILER_DOOR: Pt = [13.35, 14.45];
export const TRAILER_DOOR_Y: Pt = [0.84, 2.72];
/** The windowless equipment section of the trailer beside a power car, from its end. */
export const EQUIPMENT = 2.55;

// ---------------------------------------------------------------------------
// SNCF's names

/** Loose triangles of a slanting or upright bar between two points, w wide. */
const bar = (a: Pt, b: Pt, w: number): Pt[] => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: Pt = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
  const p: Pt[] = [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]];
  return [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!];
};
/** A band round part of an ellipse, turns t0 -> t1 counted from the right, anticlockwise. */
const band = (c: Pt, r: Pt, w: number, t0: number, t1: number, n: number): Pt[] => {
  const at = (t: number, k: number): Pt => [c[0] + (r[0] - k) * Math.cos(t * 2 * Math.PI), c[1] + (r[1] - k) * Math.sin(t * 2 * Math.PI)], out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = t0 + ((t1 - t0) * i) / n, b = t0 + ((t1 - t0) * (i + 1)) / n;
    out.push(at(a, 0), at(b, 0), at(b, w), at(a, 0), at(b, w), at(a, w));
  }
  return out;
};
/** "inOui" in its own letters: the i with its dot at the foot, the n, the big O, the u, the i; unit: the small letters' height, the text 3.75 wide. */
const INOUI_LETTERS: Pt[] = [
  ...bar([0.1, 0.3], [0.1, 1], 0.17), ...bar([0.1, 0], [0.1, 0.17], 0.17),
  ...bar([0.5, 0], [0.5, 0.62], 0.17), ...band([0.79, 0.62], [0.375, 0.38], 0.17, 0, 0.5, 6), ...bar([1.08, 0], [1.08, 0.62], 0.17),
  ...band([1.98, 0.5], [0.66, 0.92], 0.2, 0, 1, 16),
  ...bar([2.86, 0.38], [2.86, 1], 0.17), ...band([3.09, 0.38], [0.315, 0.38], 0.17, 0.5, 1, 6), ...bar([3.32, 0.38], [3.32, 1], 0.17),
  ...bar([3.65, 0], [3.65, 0.8], 0.17), ...bar([3.65, 0.93], [3.65, 1.1], 0.17),
];
/** "TGV inOui" on side s between d0 and d1, the small letters standing on y. */
function inoui(m: MeshBuilder, X: At, s: number, d0: number, d1: number, y: number): void {
  // the +Z side reads toward the front (+X)
  const e = Math.sign(X(0) - X(1)), run = s * e < 0, k = (d1 - d0) / 3.75;
  const at = (q: Pt): Pt => [run ? d0 + q[0] * k : d1 - q[0] * k, y + q[1] * k];
  decal(m, X, s, "carmine", INOUI_LETTERS.map(at), 0.006);
  decal(m, X, s, "slot", strokeText("TGV", 0.02, 1.5, 0.42, 0.34, 0.07, false, 0.06).map((q): Pt => at([q[0]!, q[1]!])), 0.006);
}

// ---------------------------------------------------------------------------
// the power car

const LEVELS = { foot: SKIRT_FOOT, top: 0.985 } as const;

/** The skirts over the bogies' cuts, the closed floor between the bogies, the seams and bolts along the skirt, the step. */
function powerSkirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[], reach: number): void {
  const T = 0.05, zf = BODY.W * SKIRT_W.wl, za = BODY.W * SKIRT_W.wa;
  m.scope("skirts", () => {
    for (const t of trucks) {
      const a = Math.max(0, t - reach), b = Math.min(length, t + reach);
      for (const s of [1, -1]) {
        const q = (mat: string, p: readonly Vec3[], n: Vec3): void => m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
        q("skirtG", [[X(a), LEVELS.foot, s * zf], [X(b), LEVELS.foot, s * zf], [X(b), BODY.A, s * za], [X(a), BODY.A, s * za]], [0, 0, s]);
        q("under", [[X(a), LEVELS.foot, s * (zf - T)], [X(b), LEVELS.foot, s * (zf - T)], [X(b), BODY.A, s * (za - T)], [X(a), BODY.A, s * (za - T)]], [0, 0, -s]);
        q("skirtG", [[X(a), LEVELS.foot, s * zf], [X(b), LEVELS.foot, s * zf], [X(b), LEVELS.foot, s * (zf - T)], [X(a), LEVELS.foot, s * (zf - T)]], [0, -1, 0]);
        for (const [d, n] of [[a, X(0) - X(1)], [b, X(1) - X(0)]] as const) q("under", [[X(d), LEVELS.foot, s * zf], [X(d), BODY.A, s * za], [X(d), BODY.A, s * (za - T)], [X(d), LEVELS.foot, s * (zf - T)]], [n, 0, 0]);
      }
    }
  });
  const u0 = trucks[0]! + reach + 0.03, u1 = trucks[1]! - reach - 0.03;
  m.scope("underfloor", () => {
    // the transformer's trough between the bogies, its ends sloping
    const w = 1.3, lo = 0.36;
    m.slab("under", [[X(u0), SKIRT_FOOT, w], [X(u1), SKIRT_FOOT, w], [X(u1 - 0.35), lo, w], [X(u0 + 0.35), lo, w]], [0, 0, -2 * w]);
    for (const s of [1, -1]) for (let k = 1; k < 5; k++) { const x = X(u0 + 0.35 + ((u1 - u0 - 0.7) * k) / 5); block(m, "slot", x - 0.012, x + 0.012, lo + 0.04, SKIRT_FOOT - 0.04, ...side(s, w - 0.01, w + 0.012)); }
  });
  m.scope("skirt marks", () => {
    for (const s of [1, -1]) {
      paint(m, X, s, "skirtSeam", rect(0, length, 0.975, 0.997), 0.005);
      const n = 8, w = length / n;
      for (let k = 1; k < n; k++) {
        paint(m, X, s, "skirtSeam", rect(k * w - 0.007, k * w + 0.007, SKIRT_FOOT + 0.01, 0.975));
        paint(m, X, s, "slot", plaque(k * w + 0.12, k * w + 0.2, 0.84, 0.9, 0.015));
      }
    }
  });
  m.scope("steps", () => {
    const x0 = X(CAB_DOOR.d[1] - 0.02), x1 = X(CAB_DOOR.d[0] + 0.02), a = Math.min(x0, x1), b = Math.max(x0, x1);
    for (const s of [1, -1]) {
      paint(m, X, s, "slot", plaque(CAB_DOOR.d[0] + 0.03, CAB_DOOR.d[1] - 0.03, 0.72, 0.94, 0.03), 0.006);
      paint(m, X, s, "steel", rect(CAB_DOOR.d[0] + 0.06, CAB_DOOR.d[1] - 0.06, 0.73, 0.75), 0.01);
      block(m, "steel", a, b, 0.4, 0.43, ...side(s, 1.24, 1.47));
      for (const x of [a, b - 0.03]) m.slab("steel", [[x, 0.43, s * 1.3], [x, SKIRT_FOOT + 0.02, s * 1.38], [x, SKIRT_FOOT + 0.02, s * 1.42], [x, 0.43, s * 1.44]], [0.03, 0, 0]);
    }
  });
}

/** The crew's door: the leaf in the body's paint with two handles, a tall handrail recess at each side, the head line. */
function crewDoor(m: MeshBuilder, X: At, s: number): void {
  const [d0, d1] = CAB_DOOR.d, [y0, y1] = CAB_DOOR.y;
  m.scope("crew door", () => {
    outline(m, X, s, "jointLine", plaque(d0 - 0.015, d1 + 0.015, y0 - 0.015, y1 + 0.015, 0.09), 0.022, 0.005);
    paint(m, X, s, "jointLine", rect(d0 - 0.36, d1 + 0.33, 3.4, 3.415), 0.005);
    // the recessed handles, one over the other
    for (const [y, h] of [[2.62, 0.14], [1.62, 0.3]] as const) {
      outline(m, X, s, "seam", plaque(d0 + 0.17, d1 - 0.17, y, y + h, 0.03), 0.014, 0.005);
      paint(m, X, s, "slot", rect(d0 + 0.2, d1 - 0.2, y + 0.04, y + h - 0.04), 0.006);
    }
    for (const c of [d0 - 0.2, d1 + 0.18]) {
      paint(m, X, s, "jointLine", plaque(c - 0.055, c + 0.055, 1.33, 3.26, 0.05), 0.005);
      m.rod("steel", [X(c), 1.42, s * (edgeAt(SIDE, 1.42) + 0.012)], [X(c), 3.17, s * (edgeAt(SIDE, 3.17) + 0.012)], 0.02, 6);
    }
    // the maker's plate, a socket flap, the data panel
    paint(m, X, s, "jointLine", plaque(tip(6.17), tip(6.46), 2.28, 2.35, 0.02), 0.006);
    outline(m, X, s, "seam", plaque(tip(6.17), tip(6.42), 1.56, 1.85, 0.03), 0.013, 0.005);
    outline(m, X, s, "slot", rect(tip(6.12), tip(6.4), 1.06, 1.3), 0.014, 0.005);
  });
}

/** One louvre group on the roof's shoulder: a dark field with bright slats along it. */
function louvres(m: MeshBuilder, X: At, s: number, d0: number, d1: number): void {
  const [y0, y1] = [3.79, 4.285], n = 10;
  paint(m, X, s, "louvreDark", rect(d0, d1, y0, y1), 0.004);
  // even along the arc, so closer together in height toward the crown
  const at = (t: number): number => y0 + (y1 - y0) * (1 - (1 - t) ** 1.75);
  for (let k = 0; k < n; k++) paint(m, X, s, "louvre", rect(d0, d1, at((k + 0.25) / n), at((k + 0.72) / n)), 0.012);
}

/** The well holding the pantographs, d behind the body's front, and the raised one's centre. */
const WELL: Pt = [tip(12.55), tip(17.35)];
export const PANTOGRAPH = tip(14.2);

function powerRoof(m: MeshBuilder, X: At, length: number): void {
  const C = BODY.C, e = Math.sign(X(0) - X(1));
  m.scope("louvres", () => {
    for (const s of [1, -1]) for (const g of [[7.55, 8.55], [8.78, 12.3]] as const) louvres(m, X, s, tip(g[0]), tip(g[1]));
    // the last group stands on the right side only, a smooth cover on the left
    louvres(m, X, 1, tip(15.55), tip(17.55));
    outline(m, X, -1, "seam", plaque(tip(14.7), tip(17.35), 3.8, 4.26, 0.03), 0.016, 0.005);
  });
  m.scope("roof seams", () => {
    for (const s of [1, -1]) for (const [y, w] of [[3.61, 0.016], [3.715, 0.022]] as const) paint(m, X, s, y > 3.7 ? "slot" : "seam", rect(0, length, y - w / 2, y + w / 2), 0.004);
    hoop(m, X, "slot", 0.012, 0.024, 3.66);
    for (const d of [tip(8.66), tip(12.42)]) hoop(m, X, "seam", d, 0.016, 3.74);
  });
  m.scope("roof hatches", () => {
    // the round fan ahead of the hatches
    const disc = (mat: string, r: number, h: number): void => m.cap(mat, ngon(16, r, 0, X(tip(7.0)), 0), C + h, true);
    m.prism("louvre", ngon(16, 0.36, 0, X(tip(7.0)), 0), C - 0.03, C + 0.02);
    disc("louvreDark", 0.3, 0.026);
    for (const k of [-1, 0, 1]) block(m, "louvre", X(tip(7.0)) - 0.28, X(tip(7.0)) + 0.28, C + 0.022, C + 0.034, k * 0.14 - 0.02, k * 0.14 + 0.02);
    // two air outlets, their dark mouths turned to the rear
    for (const d of [8.9, 9.8]) {
      const x0 = X(tip(d)), x1 = X(tip(d + 0.42));
      m.slab("roofG", [[x0, C - 0.02, 0.62], [x0, C + 0.005, 0.62], [x1, C + 0.075, 0.5], [x1, C - 0.02, 0.5]], [0, 0, -1.12]);
      block(m, "slot", Math.min(x1, x1 - e * 0.02), Math.max(x1, x1 - e * 0.02), C, C + 0.062, -0.47, 0.47);
    }
    block(m, "roofG", ...span(X(tip(10.7)), X(tip(11.9))), C - 0.03, C + 0.03, -0.6, 0.6);
    outline2(m, X, "seam", [tip(10.8), tip(11.8)], 0.5, C + 0.034);
  });
  m.scope("pantograph well", () => {
    const a = X(WELL[0]), b = X(WELL[1]), hw = 0.87, top = C + 0.056;
    // its dark floor flush with the pantographs' feet, the roof carried up to it on every side
    m.facets("wellFloor", [[a, top, hw], [b, top, hw], [b, top, -hw], [a, top, hw], [b, top, -hw], [a, top, -hw]], [0, 1, 0]);
    for (const s of [1, -1]) {
      const z = 1.12, y = edgeAt(SIDE.slice(3).map((q): Pt => [-q[1], q[0]]), -z) - 0.03;
      m.facets("roofG", [[a, top, s * hw], [b, top, s * hw], [b, y, s * z], [a, top, s * hw], [b, y, s * z], [a, y, s * z]], [0, 1, s]);
      for (const [x, n] of [[a, e], [b, -e]] as const) m.facets("roofG", [[x, top, s * hw], [x, y, s * z], [x, C - 0.02, 0], [x, top, s * hw], [x, C - 0.02, 0], [x, top, 0]], [n, 0, 0]);
      block(m, "roofG", ...span(a, b), top - 0.02, top + 0.035, ...side(s, hw - 0.02, hw + 0.03));
    }
    for (const x of [a, b]) block(m, "roofG", x - 0.03, x + 0.03, top - 0.02, top + 0.035, -hw, hw);
  });
  // the second pantograph (the other current), folded behind the raised one, and the line between them
  m.scope("folded pantograph", () => {
    singleArm(m, { xc: X(tip(16.35)), roofY: C + 0.06, baseY: C + 0.29, h: 1, raised: false });
    for (const d of [12.85, 15.35]) insulator(m, X(tip(d)), 0.55, C + 0.05, C + 0.24);
    m.rod("pantograph", [X(tip(12.85)), C + 0.25, 0.55], [X(tip(15.35)), C + 0.25, 0.55], 0.02, 5);
  });
}
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
/** A thin rectangular outline lying flat at height y. */
function outline2(m: MeshBuilder, X: At, mat: string, d: Pt, hw: number, y: number): void {
  const w = 0.016;
  for (const s of [1, -1]) block(m, mat, ...span(X(d[0]), X(d[1])), y - 0.006, y, ...side(s, hw - w, hw));
  for (const q of d) block(m, mat, X(q) - w / 2, X(q) + w / 2, y - 0.006, y + 0.001, -hw + w, hw - w);
}

export function powerFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }, reach: number, name: boolean): void {
  powerSkirts(m, X, car.length, car.trucks, reach);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    crewDoor(m, X, s);
    // sockets and lifting points along the foot of the side
    for (const d of [8.1, 9.6, 11.9, 15.4, 17.5]) paint(m, X, s, "slot", rect(tip(d), tip(d) + 0.16, 1.07, 1.11), 0.005);
    if (name) inoui(m, X, s, tip(8.25), tip(11.05), 1.95);
  });
  m.scope("roof", () => powerRoof(m, X, car.length));
}

// ---------------------------------------------------------------------------
// the trailers

/** Which end of a trailer stands beside a power car, carrying the windowless equipment section: the front, the rear, neither. */
export type EquipmentEnd = "front" | "rear" | "none";

/** A panel with its grilles standing on the side: a fine screen in two frames, or a few wide louvres. */
function panel(m: MeshBuilder, X: At, s: number, d0: number, d1: number, y0: number, y1: number, fine: boolean): void {
  paint(m, X, s, "body", plaque(d0, d1, y0, y1, 0.07), 0.008);
  outline(m, X, s, "seam", plaque(d0, d1, y0, y1, 0.07), 0.014, 0.012);
  const w = d1 - d0, [a, b] = [d0 + w * 0.12, d1 - w * 0.14], ya = y0 + 0.2, yb = y1 - 0.17;
  if (fine) {
    const c = a + (b - a) * 0.6;
    for (const q of [[a, c - 0.03], [c + 0.03, b]] as const) {
      paint(m, X, s, "screen", rect(q[0], q[1], ya, yb), 0.013);
      const n = Math.round((q[1] - q[0]) / 0.1);
      for (let k = 1; k < n; k++) { const d = q[0] + ((q[1] - q[0]) * k) / n; paint(m, X, s, "screenBar", rect(d - 0.012, d + 0.012, ya + 0.01, yb - 0.01), 0.017); }
    }
  } else {
    paint(m, X, s, "slot", rect(a, b, ya, yb), 0.013);
    for (let k = 0; k < 6; k++) { const y = ya + ((yb - ya) * (k + 0.25)) / 6; paint(m, X, s, "louvre", rect(a + 0.02, b - 0.02, y, y + ((yb - ya) / 6) * 0.55), 0.018); }
  }
}

function trailerSide(m: MeshBuilder, X: At, s: number, eq: EquipmentEnd, length: number, name: boolean): void {
  // a rear equipment section: the whole layout turned end for end
  const f = (d: number): number => (eq === "rear" ? length - d : d), R = (d0: number, d1: number, y0: number, y1: number): Pt[] => rect(Math.min(f(d0), f(d1)), Math.max(f(d0), f(d1)), y0, y1);
  const put = (d0: number, d1: number, y0: number, y1: number, fine: boolean): void => panel(m, X, s, Math.min(f(d0), f(d1)), Math.max(f(d0), f(d1)), y0, y1, fine);
  const u = UPPER[eq === "none" ? 0 : 1]!;
  m.scope("panels", () => {
    put(u[0] - 0.02, u[1] - 0.12, 1.03, 1.83, true);
    put(LANDING[0] - 0.08, LANDING[1] + 0.02, 1.03, 1.8, false);
  });
  m.scope("door frame", () => {
    const [a, b] = TRAILER_DOOR, [y0, y1] = TRAILER_DOOR_Y;
    for (const r of [R(a - 0.035, a, y0, y1 + 0.03), R(b, b + 0.035, y0, y1 + 0.03), R(a, b, y1, y1 + 0.03)]) paint(m, X, s, "slot", r, 0.006);
    paint(m, X, s, "seam", R(a - 0.08, b + 0.08, y1 + 0.13, y1 + 0.16), 0.012);
    block(m, "steel", ...span(X(f(a + 0.02)), X(f(b - 0.02))), y0 - 0.06, y0 - 0.025, ...side(s, 1.4, 1.5));
    // the opening button, the seat display
    paint(m, X, s, "slot", R(a - 0.32, a - 0.24, 1.42, 1.62), 0.006);
    paint(m, X, s, "slot", R(b + 0.2, b + 0.62, 2.2, 2.42), 0.006);
  });
  m.scope("lines", () => {
    paint(m, X, s, "seam", rect(0, length, 0.985, 0.999), 0.005);
    paint(m, X, s, "seam", rect(0, length, 3.7, 3.714), 0.004);
    // lifting points and their arrows near the ends
    for (const d of [0.5, 0.9, 12.7, 14.95, 16.8]) paint(m, X, s, "slot", R(d, d + 0.1, 1.035, 1.055), 0.005);
  });
  if (eq !== "none") m.scope("equipment section", () => {
    paint(m, X, s, "slot", R(EQUIPMENT - 0.03, EQUIPMENT, BODY.A + 0.02, 3.66), 0.006);
    paint(m, X, s, "seam", R(0.62, 0.636, 1.0, 3.6), 0.005);
    for (const y of [1.72, 3.6]) paint(m, X, s, "seam", R(0.03, EQUIPMENT - 0.03, y, y + 0.016), 0.005);
    for (const y of [1.5, 2.6, 3.4]) for (const d of [0.72, EQUIPMENT - 0.12]) paint(m, X, s, "slot", R(d, d + 0.03, y, y + 0.03), 0.006);
    // the slots in the raised cover over it
    for (const d of [1.5, 1.72, 1.94]) paint(m, X, s, "slot", R(d, d + 0.05, 3.86, 4.1), 0.006);
  });
  if (name) { const a = f(u[0] + 0.35), b = f(u[0] + 1.12); inoui(m, X, s, Math.min(a, b), Math.max(a, b), 2.12); }
}

export function trailerFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }, eq: EquipmentEnd, name: boolean, reach: number): void {
  const L = car.length, C = BODY.C, f = (d: number): number => (eq === "rear" ? L - d : d);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => trailerSide(m, X, s, eq, L, name));
  m.scope("underfloor", () => {
    // the grey underframe between the bogies, lower than the skirts, its bottom edges and ends turned in
    const a = car.trucks[0]! + reach + 0.03, b = car.trucks[1]! - reach - 0.03, w = 1.425, y = 0.4;
    const at = (d: number, yy: number, z: number): Vec3 => [X(d), yy, z];
    for (const s of [1, -1]) {
      m.facets("skirtG", [at(a, SKIRT_FOOT, s * w), at(b, SKIRT_FOOT, s * w), at(b, y, s * (w - 0.05)), at(a, SKIRT_FOOT, s * w), at(b, y, s * (w - 0.05)), at(a, y, s * (w - 0.05))], [0, -0.2, s]);
      for (let k = 1; k < 5; k++) { const d = a + ((b - a) * k) / 5; m.facets("skirtSeam", [at(d, SKIRT_FOOT, s * (w + 0.003)), at(d + 0.014, SKIRT_FOOT, s * (w + 0.003)), at(d + 0.014, y, s * (w - 0.047)), at(d, SKIRT_FOOT, s * (w + 0.003)), at(d + 0.014, y, s * (w - 0.047)), at(d, y, s * (w - 0.047))], [0, 0, s]); }
    }
    m.facets("under", [at(a, y, w - 0.05), at(b, y, w - 0.05), at(b, y, 0.05 - w), at(a, y, w - 0.05), at(b, y, 0.05 - w), at(a, y, 0.05 - w)], [0, -1, 0]);
    for (const [d, n] of [[a, X(0) - X(1)], [b, X(1) - X(0)]] as const) m.facets("under", [at(d, SKIRT_FOOT, w), at(d, SKIRT_FOOT, -w), at(d, y, 0.05 - w), at(d, SKIRT_FOOT, w), at(d, y, 0.05 - w), at(d, y, w - 0.05)], [n, 0, 0]);
  });
  m.scope("roof", () => {
    // the 25 kV cable along the crown on its feet, from joint to joint
    const from = eq === "front" ? EQUIPMENT - 0.2 : 0.1, to = eq === "rear" ? L - EQUIPMENT + 0.2 : L - 0.1;
    m.rod("cable", [X(from), C + 0.07, 0], [X(to), C + 0.07, 0], 0.035, 6);
    const n = Math.round((to - from) / 0.9);
    for (let k = 0; k <= n; k++) { const x = X(from + ((to - from) * k) / n); block(m, "cable", x - 0.035, x + 0.035, C - 0.015, C + 0.05, -0.07, 0.07); }
    for (const d of [from + 0.12, to - 0.12]) { const x = X(d); block(m, "cable", x - 0.16, x + 0.16, C - 0.015, C + 0.1, -0.12, 0.12); }
    for (const s of [1, -1]) paint(m, X, s, "seam", rect(from, to, 4.262, 4.268), 0.004);
    if (eq !== "none") hoop(m, X, "slot", f(EQUIPMENT - 0.015), 0.03, 3.66);
    for (const d of [4.4, 8.75, 13.1]) hoop(m, X, "seam", f(d), 0.014, 3.72);
  });
}

// ---------------------------------------------------------------------------
// the bogies: a welded frame with drooped side beams outside the wheels, coil springs over the axle
// boxes, air springs, yaw dampers, 920 mm wheels on a 3 m wheelbase; the power cars' motored, the
// trailers' with brake discs on the axles

export const BOGIE = { half: 1.5, r: 0.46 } as const;

function wheelsets(m: MeshBuilder, xc: number, discs: boolean): void {
  const N = 18, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "wheel", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.86));
      if (discs) extrude(m, "brakeDisc", "z", ngon(12, 0.32, 0, x, ay), side(s, 0.24, 0.34));
    }
  });
}

function frame(m: MeshBuilder, xc: number, motored: boolean): void {
  const { half, r } = BOGIE, ay = r * Math.cos(Math.PI / 18);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: top and bottom lines, down between the axles
      const top: Pt[] = [[0, 0.64], [0.55, 0.66], [0.95, 0.9], [half + 0.3, 0.92], [half + 0.46, 0.84]];
      const low: Pt[] = [[0, 0.32], [0.62, 0.34], [1.02, 0.66], [half + 0.3, 0.7], [half + 0.46, 0.7]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const t = at(top), l = at(low), x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.1)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.1));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.2, Math.PI / 8, x, ay), side(s, 0.88, 1.14));
          extrude(m, "steel", "z", ngon(8, 0.12, 0, x, ay), side(s, 1.14, 1.17));
          const arm: Ring = [[x - e * 0.05, ay - 0.13], [x - e * 0.05, ay + 0.13], [xc + e * 0.7, 0.58], [xc + e * 0.7, 0.38]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.93, 1.06));
        });
        m.scope("primary suspension", () => {
          m.cap("spring", ngon(8, 0.13, Math.PI / 8, x, s * 1.015), 0.62, false);
          m.prism("spring", ngon(8, 0.13, Math.PI / 8, x, s * 1.015), 0.62, 0.72);
          m.rod("damper", [x + e * 0.27, 0.42, s * 1.13], [x + e * 0.27, 0.86, s * 1.13], 0.04, 6);
        });
        // the brake's caliper inside the wheel's rim
        const c0 = x - e * 0.6, c1 = x - e * 0.47;
        block(m, "spring", Math.min(c0, c1), Math.max(c0, c1), 0.4, 0.62, ...side(s, 0.68, 0.87));
      }
      m.scope("dampers", () => {
        // two yaw dampers over each other, the anti-roll bar's arm
        for (const [y, z] of [[0.76, 1.16], [0.5, 1.15]] as const) {
          m.rod("damper", [xc - 0.72, y, s * z], [xc + 0.05, y, s * z], 0.055, 8);
          m.rod("steel", [xc + 0.05, y, s * z], [xc + 0.72, y, s * z], 0.032, 6);
          for (const dx of [-0.74, 0.74]) block(m, "bogieFrame", xc + dx - 0.05, xc + dx + 0.05, y - 0.09, y + 0.09, ...side(s, 1.06, 1.21));
        }
      });
    }
    for (const dx of [-0.36, 0.36]) block(m, "bogieFrame", xc + dx - 0.14, xc + dx + 0.14, 0.38, 0.64, -0.95, 0.95);
  });
  if (motored) m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const q = ngon(10, 0.26, 0, xc + e * (half - 0.55), 0.5);
      m.sweep("bogieFrame", "z", q, -0.5, q, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.28, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}

/** The air springs up to the body's underside at `top`. */
function airSprings(m: MeshBuilder, xc: number, dx: number, top: number): void {
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) for (const e of dx > 0 ? [-1, 1] : [0]) {
      const x = xc + e * dx, r = (q: number): Ring => ngon(12, q, 0, x, s * 0.88);
      m.cap("spring", r(0.27), 0.63, false);
      m.prism("spring", r(0.27), 0.63, 0.7);
      m.loft("rubberSpring", r(0.27), 0.7, r(0.31), 0.84, false);
      m.prism("spring", r(0.31), 0.84, top);
    }
  });
}

/** A car's own bogie: a power car's motored one, and the one under a trailer's end beside a power car. */
export function drawBogie(m: MeshBuilder, xc: number): void {
  wheelsets(m, xc, false);
  frame(m, xc, true);
  airSprings(m, xc, 0, BODY.A + 0.12);
}

/** The Jacobs bogie under a joint: the two cars' ends each on its own pair of air springs, brake discs on the axles, the dampers' and links' brackets between them. */
export function drawJacobsBogie(m: MeshBuilder, xc: number): void {
  wheelsets(m, xc, true);
  frame(m, xc, false);
  airSprings(m, xc, 0.46, BODY.A + 0.12);
  m.scope("links", () => {
    for (const s of [-1, 1]) {
      block(m, "bogieFrame", xc - 0.14, xc + 0.14, 0.62, 1.12, ...side(s, 0.9, 1.08));
      for (const [y, e] of [[1.04, 1], [0.92, -1]] as const) m.rod("damper", [xc, y, s * 1.14], [xc + e * 0.85, y, s * 1.14], 0.05, 8);
    }
  });
}
