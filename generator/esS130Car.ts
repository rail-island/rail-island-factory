// The Renfe S-130's cars behind the nose (esS130Nose.ts). The power car: the windowless crew door
// between its long handrails, the panels in the sloped roof edge, the pantographs, the skirt between the
// bogies. The Talgo coaches, low and short on single axles: the plug door, the recess over the axle at
// the joint, the raised roof of the coach beside a power car. Both kinds' running gear. See
// docs/models/spain-trains.md.
//
// Measured through the nose's cameras and on photo-l04-222 (the end coach side-on: with the axle 3.4 m
// and the far end 12.6 m from its end, windows 1.58 m at 2.07 m), photo-l04-218 (door, recess),
// photo-renfe-reihe-130 (the bogie, 2.86 m between the axles). Tip d (`tip`) on the power car, a coach's d
// from its own end wall; assets/renfe-s130/SOURCES.md.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { BODY, JOIN, SKIRT_W } from "./esS130Nose.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";

type At = (d: number) => number;

// ---------------------------------------------------------------------------
// the two sections and paint laid on them

/** The coach's shoulder and crown: 3.36 m high. */
export const COACH = { S: 3.0, C: 3.36 } as const;
/** A section from the skirt's foot to the crown, [y, half width]. */
const sectionOf = (S: number, C: number): Pt[] => {
  const q = 2 / BODY.roofPower, out: Pt[] = [[BODY.B, BODY.W * SKIRT_W.wl], [BODY.A, BODY.W * SKIRT_W.wa], [BODY.Y, BODY.W], [S, BODY.W * BODY.lean]];
  for (let k = 1; k <= BODY.arc; k++) { const a = (k / BODY.arc) * (Math.PI / 2); out.push([S + (C - S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]); }
  return out;
};
const POWER = sectionOf(BODY.S, BODY.C), TRAILER = sectionOf(COACH.S, COACH.C);

/** The outward normal [y, z] of a section's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (sec: readonly Pt[], i: number): Pt => { const [y0, z0] = sec[i]!, [y1, z1] = sec[i + 1]!, l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (sec: readonly Pt[], i: number): Pt => {
  if (i === sec.length - 1) return [1, 0];
  const a = facing(sec, Math.max(0, i - 1)), b = facing(sec, i), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s of a section, `proud` off it, cut where the section folds. */
export function paint(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, inward = false): void {
  for (let i = 0; i + 1 < sec.length; i++) {
    const [y0, z0] = sec[i]!, [y1, z1] = sec[i + 1]!;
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
    const n = facing(sec, i), n0 = foldAt(sec, i), n1 = foldAt(sec, i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * Math.max(0, z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, inward ? [0, -n[0], -s * n[1]] : [0, n[0], s * n[1]]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle with its corners cut. */
export const plaque = (d0: number, d1: number, y0: number, y1: number, r: number): Pt[] => [[d0 + r, y0], [d1 - r, y0], [d1, y0 + r], [d1, y1 - r], [d1 - r, y1], [d0 + r, y1], [d0, y1 - r], [d0, y0 + r]];
/** The outline of a plaque, w wide. */
export function outline(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, mat: string, p: readonly Pt[], w: number, proud = 0.004): void {
  const d = p.map((q) => q[0]), y = p.map((q) => q[1]), c: Pt = [(Math.min(...d) + Math.max(...d)) / 2, (Math.min(...y) + Math.max(...y)) / 2];
  const hd = Math.max(...d) - c[0], hy = Math.max(...y) - c[1], inner = p.map((q): Pt => [c[0] + ((q[0] - c[0]) * (hd - w)) / hd, c[1] + ((q[1] - c[1]) * (hy - w)) / hy]);
  p.forEach((a, k) => { const j = (k + 1) % p.length; paint(m, sec, X, s, mat, [a, p[j]!, inner[j]!, inner[k]!], proud); });
}
/** Loose painted triangles [d, y] on the flat side. */
export function decal(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map((q): Vec3 => [X(q[0]), q[1], s * (edgeAt(sec, q[1]) + proud)]), [0, 0, s]);
}
/** "renfe" on side s from d0 to d1, its small letters standing on y; read left to right on both sides. */
function name(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, d0: number, d1: number, y: number): void {
  // the +Z side reads toward the front (+X)
  const back = s * Math.sign(X(0) - X(1)) < 0, k = (d1 - d0) / RENFE_WIDTH;
  decal(m, sec, X, s, "purple", renfeLetters(0.25, 1).map((q): Pt => [back ? d0 + q[0] * k : d1 - q[0] * k, y + q[1] * k]), 0.006);
}
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

// ---------------------------------------------------------------------------
// the power car (d behind the body's front end; `tip` from a distance behind the nose's tip)

const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
/** The crew's door leaf, its sill and where it runs up into the roof's edge. */
export const CAB_DOOR = { d: [tip(5.45), tip(5.95)], y: [1.69, 3.42] } as const;
/** The two pantographs' centres: the raised one ahead. */
export const PANTOGRAPHS = [tip(11.0), tip(14.4)] as const;
/** The panels in the sloped roof edge, right and left side (they differ). */
const ROOF_PANELS: readonly Pt[][] = [[[6.88, 8.2], [13.75, 15.15]], [[6.88, 8.2], [13.75, 15.35], [17.35, 18.75]]];

function crewDoor(m: MeshBuilder, X: At, s: number): void {
  const [d0, d1] = CAB_DOOR.d, [y0, y1] = CAB_DOOR.y;
  m.scope("crew door", () => {
    // the leaf runs up over the roof's edge in the side's white
    paint(m, POWER, X, s, "white", rect(d0, d1, BODY.S - 0.03, y1), 0.008);
    paint(m, POWER, X, s, "seam", plaque(d0 - 0.018, d1 + 0.018, y0 - 0.018, y0 + 0.02, 0.012), 0.005);
    for (const d of [d0 - 0.018, d1]) paint(m, POWER, X, s, "seam", rect(d, d + 0.018, y0, y1), 0.009);
    paint(m, POWER, X, s, "seam", rect(d0 - 0.018, d1 + 0.018, y1, y1 + 0.018), 0.009);
    // the gutter over it
    paint(m, POWER, X, s, "slot", rect(tip(5.27), tip(6.12), 3.475, 3.5), 0.012);
    // two half-round recesses behind the front handrail
    for (const y of [2.56, 1.98]) {
      const p: Pt[] = [];
      for (let k = 0; k <= 6; k++) { const a = -Math.PI / 2 + (Math.PI * k) / 6; p.push([d0 + 0.03 + 0.12 * Math.cos(a), y + 0.2 * Math.sin(a)]); }
      paint(m, POWER, X, s, "recess", p, 0.005);
      paint(m, POWER, X, s, "slot", rect(d0 + 0.03, d0 + 0.05, y - 0.19, y + 0.19), 0.009);
    }
    // the long handrails on their feet
    for (const d of [tip(5.28), tip(6.04)]) {
      const z = (y: number): number => s * (edgeAt(POWER, y) + 0.045);
      m.rod("rail", [X(d), 1.07, z(1.07)], [X(d), 3.0, z(3.0)], 0.02, 6);
      for (const y of [1.09, 2.05, 2.98]) block(m, "rail", X(d) - 0.018, X(d) + 0.018, y - 0.02, y + 0.02, ...side(s, edgeAt(POWER, y) - 0.02, edgeAt(POWER, y) + 0.045));
    }
    // the lamp's torpedo behind the rear rail
    const y = 3.03, z = edgeAt(POWER, y);
    const ring = (d: number, r: number): Vec3[] => Array.from({ length: 6 }, (_, k): Vec3 => { const a = -Math.PI / 2 + (Math.PI * k) / 5; return [X(d), y + r * Math.sin(a), s * (z + 0.75 * r * Math.cos(a))]; });
    const rows: Vec3[][] = [ring(tip(6.14), 0.02), ring(tip(6.18), 0.06), ring(tip(6.34), 0.055), ring(tip(6.56), 0.01)], e = Math.sign(X(0) - X(1));
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < 5; k++) {
      const p = rows[i]!, q = rows[i + 1]!, a = -Math.PI / 2 + (Math.PI * (k + 0.5)) / 5;
      m.facets("white", [p[k]!, p[k + 1]!, q[k + 1]!, p[k]!, q[k + 1]!, q[k]!], [i === 0 ? e : 0, Math.sin(a), s * Math.cos(a)]);
    }
    m.facets("slot", rows[0]!.slice(1, 5).flatMap((q, k) => (k === 0 ? [] : [rows[0]![0]!, rows[0]![k]!, q])), [e, 0, 0]);
    // the set's number under the door, a socket's lid
    const run = s * e < 0;
    decal(m, POWER, X, s, "seam", strokeText("07", 0.02, 0.17, 0.09, 0.08, 0.02).map((q): Pt => [run ? tip(5.6) + q[0]! : tip(5.8) - q[0]!, 1.45 + q[1]!]), 0.005);
  });
  m.scope("steps", () => {
    // the foothold in the stripes, the ladder under it
    paint(m, POWER, X, s, "slot", plaque(tip(5.42), tip(5.92), 1.06, 1.24, 0.03), 0.006);
    paint(m, POWER, X, s, "steel", rect(tip(5.45), tip(5.89), 1.075, 1.095), 0.01);
    const [a, b] = span(X(tip(5.34)), X(tip(6.0)));
    for (const x of [a, b - 0.03]) m.slab("bogieFrame", [[x, 0.42, s * 1.4], [x, 0.98, s * 1.36], [x, 0.98, s * 1.43], [x, 0.42, s * 1.45]], [0.03, 0, 0]);
    for (const y of [0.42, 0.72]) block(m, "steel", a, b, y, y + 0.025, ...side(s, 1.29, 1.47));
  });
}

/** A small ribbed insulator standing on the roof. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  const h = y1 - y0;
  m.prism("pantograph", ngon(6, 0.035, 0, x, z), y0, y1);
  for (const k of [0.3, 0.68]) {
    m.loft("post", ngon(6, 0.045, 0, x, z), y0 + h * (k - 0.2), ngon(6, 0.085, 0, x, z), y0 + h * (k + 0.1), false);
    m.cap("post", ngon(6, 0.085, 0, x, z), y0 + h * (k + 0.1), true);
  }
}

function powerRoof(m: MeshBuilder, X: At, length: number): void {
  const C = BODY.C, at = (d: number): number => X(tip(d));
  m.scope("roof panels", () => {
    for (const s of [1, -1]) for (const [a, b] of ROOF_PANELS[s > 0 ? 0 : 1]!) {
      const [d0, d1] = [tip(a), tip(b)], [y0, y1] = [3.5, 3.76];
      paint(m, POWER, X, s, "roofFrame", rect(d0 - 0.05, d1 + 0.05, y0 - 0.03, y1 + 0.02), 0.004);
      paint(m, POWER, X, s, "mesh", rect(d0, d1, y0, y1), 0.008);
      const n = Math.round((d1 - d0) / 0.17);
      for (let k = 1; k < n; k++) { const d = d0 + ((d1 - d0) * k) / n; paint(m, POWER, X, s, "meshBar", rect(d - 0.012, d + 0.012, y0, y1), 0.012); }
    }
    // the small scoop between the left side's rear panels
    const y0 = 3.6, z0 = -edgeAt(POWER, y0), y1 = 3.79, z1 = -edgeAt(POWER, y1);
    m.facets("slot", [[at(16.55), y0, z0 - 0.01], [at(16.2), y1 + 0.01, z1], [at(16.55), y1 + 0.03, z1 - 0.12]], [X(1) - X(0), 0, 0]);
    m.facets("roofG", [[at(15.95), y0, z0 - 0.004], [at(16.55), y0, z0 - 0.01], [at(16.55), y1 + 0.03, z1 - 0.12], [at(15.95), y0, z0 - 0.004], [at(16.55), y1 + 0.03, z1 - 0.12], [at(16.2), y1 + 0.01, z1]], [0, 0.6, -1]);
  });
  m.scope("roof seams", () => {
    for (const s of [1, -1]) {
      paint(m, POWER, X, s, "seam", rect(0, length, BODY.S - 0.008, BODY.S + 0.008), 0.004);
      for (const d of [6.62, 10.0, 12.75, 15.75, 18.95]) paint(m, POWER, X, s, "seam", rect(tip(d) - 0.007, tip(d) + 0.007, BODY.S + 0.008, C), 0.003);
    }
  });
  m.scope("roof gear", () => {
    // the pantographs' frames on the crown, the folded one's arm, the line between the two
    for (const p of PANTOGRAPHS) for (const s of [1, -1]) {
      block(m, "roofFrame", ...span(X(p - 1.15), X(p + 1.15)), C - 0.09, C + 0.06, ...side(s, 0.5, 0.62));
      for (const e of [-1, 1]) post(m, X(p + e * 0.95), s * 0.56, C + 0.04, C + 0.28);
    }
    singleArm(m, { xc: X(PANTOGRAPHS[1]), roofY: C + 0.02, baseY: C + 0.3, h: -1, raised: false });
    const [a, b] = [PANTOGRAPHS[0] + 1.25, PANTOGRAPHS[1] - 1.25];
    m.rod("pantograph", [X(a - 0.2), C + 0.27, 0.35], [X(b + 0.2), C + 0.27, 0.35], 0.022, 6);
    for (const d of [a, (a + b) / 2, b]) post(m, X(d), 0.35, C - 0.03, C + 0.26);
    // the breaker behind them and the cable to the coaches
    block(m, "roofFrame", ...span(at(16.6), at(17.7)), C - 0.04, C + 0.12, -0.42, 0.42);
    for (const d of [16.85, 17.45]) post(m, at(d), 0, C + 0.1, C + 0.36);
    m.rod("pantograph", [at(16.8), C + 0.35, 0], [at(17.5), C + 0.35, 0], 0.03, 6);
  });
}

/** The power car's skirt between the bogies and behind the second one: joints, bolts, openings; the dark trough under it. */
function powerSkirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[], reach: number): void {
  const a = trucks[0]! + reach, b = trucks[1]! - reach, c = trucks[1]! + reach;
  m.scope("skirt marks", () => {
    for (const s of [1, -1]) {
      paint(m, POWER, X, s, "seam", rect(a, b, BODY.A + 0.004, BODY.A + 0.014), 0.004);
      const n = 6;
      for (let k = 1; k < n; k++) { const d = a + ((b - a) * k) / n; paint(m, POWER, X, s, "seam", rect(d - 0.006, d + 0.006, BODY.B + 0.01, BODY.A), 0.004); }
      for (let k = 0; k < n; k++) for (const q of [0.12, 0.88]) for (const y of [0.63, 0.92]) { const d = a + ((b - a) * (k + q)) / n; paint(m, POWER, X, s, "slot", rect(d - 0.012, d + 0.012, y - 0.012, y + 0.012), 0.005); }
      for (const d of [a + 0.62, b - 1.1]) paint(m, POWER, X, s, "slot", plaque(d, d + 0.17, 0.8, 0.95, 0.02), 0.006);
      paint(m, POWER, X, s, "seam", rect(tip(18.95) - 0.006, tip(18.95) + 0.006, BODY.B + 0.01, BODY.S), 0.004);
      paint(m, POWER, X, s, "seam", rect(c + 0.02, length, 0.72, 0.73), 0.004);
      // the joint over the stripes
      paint(m, POWER, X, s, "seam", rect(0, length, 1.415, 1.426), 0.004);
    }
  });
  m.scope("underfloor", () => {
    // the transformer's trough, its ends sloping
    const w = 1.36, lo = 0.33, u0 = a + 0.04, u1 = b - 0.04, y = BODY.B + 0.002;
    m.slab("under", [[X(u0), y, w], [X(u1), y, w], [X(u1 - 0.3), lo, w], [X(u0 + 0.3), lo, w]], [0, 0, -2 * w]);
    for (const s of [1, -1]) for (let k = 1; k < 7; k++) { const x = X(u0 + 0.3 + ((u1 - u0 - 0.6) * k) / 7); block(m, "slot", x - 0.02, x + 0.02, lo + 0.03, BODY.B - 0.02, ...side(s, w - 0.01, w + 0.02)); }
    block(m, "under", ...span(X(c + 0.05), X(length - 0.05)), 0.4, y, -1.3, 1.3);
  });
}

export function powerFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }, reach: number): void {
  powerSkirts(m, X, car.length, car.trucks, reach);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    crewDoor(m, X, s);
    name(m, POWER, X, s, tip(10.55), tip(13.45), 2.07);
  });
  m.scope("roof", () => powerRoof(m, X, car.length));
}

// ---------------------------------------------------------------------------
// the coaches (d behind the end wall at +X)

export const COACH_LENGTH = 13.14 - 0.5;
/** The coach's plug door, sill and head; five windows behind it. */
export const DOOR: Pt = [1.0, 1.85];
export const DOOR_Y: Pt = [0.62, 2.86];
export const WINDOW_Y: Pt = [1.53, 2.33];
export const WINDOWS: Pt[] = Array.from({ length: 5 }, (_, i): Pt => [2.83 + 2.0 * i, 2.83 + 2.0 * i + 1.58]);
/** The coach beside a power car: three windows in its far half, no door; its axle and the length of its raised roof. */
export const END_WINDOWS: Pt[] = Array.from({ length: 3 }, (_, i): Pt => [6.05 + 2.07 * i, 6.05 + 2.07 * i + 1.58]);
export const END_AXLE = 3.4;
const RAISED = 3.4;
/** Which ends of a coach stand beside a power car. */
export type Beside = "front" | "rear" | "both" | "none";

/** The raised roof at a coach's end beside a power car: as high as that car at the end, running out on the coach's crown in a point. */
function raisedRoof(m: MeshBuilder, X: At, f: At): void {
  // [d, crown, half width at its foot]
  const rows: ReadonlyArray<readonly [number, number, number]> = [[0.02, 3.86, 1.36], [0.12, 3.93, 1.4], [0.9, 3.91, 1.405], [1.5, 3.82, 1.4], [2.0, 3.69, 1.36], [2.5, 3.55, 1.24], [3.0, 3.43, 0.98], [RAISED, 3.37, 0.5]];
  const roof = TRAILER.slice(3).map((q): Pt => [-q[1], q[0]]), foot = (z: number): number => { for (let i = 0; i + 1 < roof.length; i++) { const [z0, y0] = roof[i]!, [z1, y1] = roof[i + 1]!; if (-z <= z1) return y0 + ((y1 - y0) * (-z - z0)) / (z1 - z0); } return COACH.C; };
  const n = 7, e = Math.sign(X(f(0)) - X(f(1)));
  /** The surface at row values (h, w), k steps from its foot to the crown. */
  const at = (d: number, h: number, w: number, k: number, proud: number): Vec3 => {
    const a = (k / n) * (Math.PI / 2), y = foot(w) - 0.012, q = 2 / 2.3;
    return [X(f(d)), y + (h - y) * Math.sin(a) ** q + proud * Math.sin(a), w * Math.max(0, Math.cos(a)) ** q + proud * Math.cos(a)];
  };
  const flip = (p: Vec3, s: number): Vec3 => [p[0], p[1], s * p[2]];
  m.scope("raised roof", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) {
        const a = rows[i]!, b = rows[i + 1]!, ang = ((k + 0.5) / n) * (Math.PI / 2);
        const p = flip(at(a[0], a[1], a[2], k, 0), s), q = flip(at(b[0], b[1], b[2], k, 0), s), r = flip(at(b[0], b[1], b[2], k + 1, 0), s), t = flip(at(a[0], a[1], a[2], k + 1, 0), s);
        m.facets("roofG", [p, q, r, p, r, t], [i === 0 ? e * 0.5 : 0, Math.sin(ang), s * Math.cos(ang)]);
      }
      // its end wall
      const end: Vec3[] = [], h = rows[0]!, mid: Vec3 = [X(f(h[0])), COACH.S, 0];
      for (let k = 0; k < n; k++) end.push(mid, flip(at(h[0], h[1], h[2], k, 0), s), flip(at(h[0], h[1], h[2], k + 1, 0), s));
      m.facets("roofG", end, [e, 0, 0]);
      // the grille in its side
      const g = (d: number, t: number, proud: number): Vec3 => flip(at(d, 3.912, 1.404, t, proud), s);
      const panel = (mat: string, d0: number, d1: number, t0: number, t1: number, proud: number): void => m.facets(mat, [g(d0, t0, proud), g(d1, t0, proud), g(d1, t1, proud), g(d0, t0, proud), g(d1, t1, proud), g(d0, t1, proud)], [0, 0.6, s]);
      panel("mesh", 0.25, 0.86, 2, 3, 0.008);
      for (let k = 0; k < 4; k++) panel("meshBar", 0.28, 0.83, 2.1 + k * 0.23, 2.2 + k * 0.23, 0.013);
    }
  });
}

/** What a coach's end beside a power car carries: the raised roof, the pale rounded fender, the wall's seam, the grilles, the name. */
function besideEnd(m: MeshBuilder, X: At, f: At, turned: boolean): void {
  raisedRoof(m, X, f);
  const R = (d0: number, d1: number, y0: number, y1: number): Pt[] => rect(...span(f(d0), f(d1)), y0, y1);
  for (const s of [1, -1]) m.scope("equipment end", () => {
    const x = X(f(0)), e = Math.sign(X(f(0)) - X(f(1))), p: Pt[] = [[0, 1.44], [0.08, 1.425], [0.14, 1.375], [0.16, 1.3], [0, 1.3]];
    // the fender round the end wall's edge
    for (let k = 0; k + 1 < p.length; k++) {
      const a = p[k]!, b = p[k + 1]!, at = (q: Pt, y: number): Vec3 => [x + e * q[0], y, s * q[1]];
      if (k < 3) m.facets("fender", [at(a, 0.62), at(b, 0.62), at(b, 3.1), at(a, 0.62), at(b, 3.1), at(a, 3.1)], [e * (a[1] - b[1]), 0, s * (b[0] - a[0])]);
      else m.facets("under", [at(a, 0.62), at(b, 0.62), at(b, 3.1), at(a, 0.62), at(b, 3.1), at(a, 3.1)], [0, 0, -s]);
      if (k > 0 && k < 4) for (const y of [0.62, 3.1]) m.facets("fender", [at(p[0]!, y), at(a, y), at(b, y)], [0, y > 2 ? 1 : -1, 0]);
    }
    paint(m, TRAILER, X, s, "seam", R(0.44, 0.455, BODY.B + 0.01, COACH.S), 0.004);
    paint(m, TRAILER, X, s, "seam", R(0.01, RAISED, COACH.S - 0.012, COACH.S - 0.002), 0.004);
    // the two sides differ: one with the tall grille, the other with the small vent
    if (s > 0 === turned) {
      paint(m, TRAILER, X, s, "roofFrame", plaque(...span(f(1.24), f(1.94)), 1.62, 2.84, 0.03), 0.005);
      paint(m, TRAILER, X, s, "mesh", R(1.29, 1.89, 1.67, 2.79), 0.009);
      for (let k = 1; k < 8; k++) { const d = 1.29 + (0.6 * k) / 8; paint(m, TRAILER, X, s, "white", R(d - 0.02, d + 0.02, 1.67, 2.79), 0.013); }
    } else {
      paint(m, TRAILER, X, s, "roofFrame", plaque(...span(f(4.42), f(4.98)), 1.62, 2.22, 0.03), 0.005);
      for (let k = 0; k < 6; k++) paint(m, TRAILER, X, s, "seam", R(4.48, 4.92, 1.68 + k * 0.085, 1.71 + k * 0.085), 0.009);
    }
    paint(m, TRAILER, X, s, "slot", R(5.5, 5.545, 1.55, 2.3), 0.005);
    name(m, TRAILER, X, s, ...span(f(2.75), f(3.65)), 2.5);
    outline(m, TRAILER, X, s, "seam", plaque(...span(f(3.75), f(4.05)), 1.62, 1.9, 0.02), 0.01);
    // the skirt's foot beside its axle
    paint(m, TRAILER, X, s, "seam", R(0.46, END_AXLE - 0.75, 0.71, 0.72), 0.004);
  });
}

function coachSide(m: MeshBuilder, X: At, s: number, windows: readonly Pt[], door: boolean, L: number): void {
  m.scope("window band", () => {
    // the grey pillars between the windows
    for (let i = 0; i + 1 < windows.length; i++) paint(m, TRAILER, X, s, "pillar", rect(windows[i]![1] + 0.004, windows[i + 1]![0] - 0.004, WINDOW_Y[0] - 0.02, WINDOW_Y[1] + 0.02), 0.004);
  });
  m.scope("lines", () => {
    paint(m, TRAILER, X, s, "seam", rect(0, L, 1.415, 1.424), 0.003);
    for (const d of [L - 0.3, ...(door ? [0.3] : [])]) paint(m, TRAILER, X, s, "seam", rect(d - 0.005, d + 0.005, BODY.A, COACH.S), 0.004);
  });
  if (door) m.scope("door marks", () => {
    const [a, b] = DOOR;
    outline(m, TRAILER, X, s, "seam", plaque(a - 0.045, b + 0.045, DOOR_Y[0] - 0.02, DOOR_Y[1] + 0.03, 0.05), 0.014, 0.004);
    paint(m, TRAILER, X, s, "seam", rect(a - 0.05, b + 0.75, DOOR_Y[1] + 0.05, DOOR_Y[1] + 0.065), 0.005);
    // the display ahead of the door, the button, the lock; the slit behind it
    paint(m, TRAILER, X, s, "slot", plaque(0.43, 0.85, 2.1, 2.33, 0.04), 0.005);
    paint(m, TRAILER, X, s, "slot", rect(0.72, 0.8, 1.72, 1.92), 0.005);
    paint(m, TRAILER, X, s, "recess", plaque(0.4, 0.52, 1.72, 1.84, 0.035), 0.005);
    paint(m, TRAILER, X, s, "slot", rect(2.42, 2.465, 1.55, 2.3), 0.005);
  });
}

export function coachFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }, beside: Beside, reach: number): void {
  const L = car.length, C = COACH.C, own = beside === "none";
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => coachSide(m, X, s, own ? WINDOWS : beside === "rear" ? turnedSpans(END_WINDOWS) : END_WINDOWS, own, L));
  if (beside === "front" || beside === "both") m.scope("front equipment", () => besideEnd(m, X, (d) => d, false));
  if (beside === "rear" || beside === "both") m.scope("rear equipment", () => besideEnd(m, X, (d) => L - d, true));
  m.scope("underfloor", () => {
    // the low floor's dark pan between the axles, tucked in under the white
    const lone = car.trucks[0]! < 1, front = beside === "front" || beside === "both" || lone ? car.trucks[0]! : -0.25, rear = beside === "rear" || beside === "both" || lone ? car.trucks[1]! : L + 0.25;
    const a = front + reach + 0.05, b = rear - reach - 0.05, w = 1.34, lo = 0.32, y = BODY.B + 0.002;
    m.slab("under", [[X(a), y, w], [X(b), y, w], [X(b - 0.2), lo, w], [X(a + 0.2), lo, w]], [0, 0, -2 * w]);
    for (const s of [1, -1]) for (let k = 1; k < 6; k++) { const x = X(a + ((b - a) * k) / 6); block(m, "slot", x - 0.05, x + 0.05, lo + 0.04, BODY.B - 0.03, ...side(s, w - 0.01, w + 0.03)); }
    for (const [p, q] of [[0.05, front - reach - 0.05], [rear + reach + 0.05, L - 0.05]] as Pt[]) if (q - p > 0.3) block(m, "under", ...span(X(p), X(q)), 0.4, y, -1.3, 1.3);
  });
  m.scope("roof", () => {
    // the cable's insulators at the ends that couple to another coach
    const ends: Pt[] = [];
    if (own || beside === "rear") ends.push([0.18, 0.62]);
    if (own || beside === "front") ends.push([L - 0.18, L - 0.62]);
    for (const [p, q] of ends) {
      for (const z of [-0.1, 0.1]) {
        m.rod("insulatorBrown", [X(q), C - 0.02, z], [X(p + (q - p) * 0.25), C + 0.27, z], 0.055, 6);
        m.rod("cable", [X(p + (q - p) * 0.25), C + 0.26, z], [X(p - (q - p) * 0.2), C + 0.12, z], 0.025, 5);
      }
      block(m, "roofFrame", ...span(X(q - 0.12), X(q + 0.12)), C - 0.03, C + 0.03, -0.2, 0.2);
    }
  });
}
/** Window spans turned end for end. */
export const turnedSpans = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = p.length - 1; i >= 0; i--) out.push([COACH_LENGTH - p[i]![1], COACH_LENGTH - p[i]![0]]); return out; };

// ---------------------------------------------------------------------------
// the running gear

export const BOGIE = { half: 1.43, r: 0.52 } as const;
export const AXLE_R = 0.44;

/** The power car's bogie: a tall welded frame outside the wheels, rubber-and-coil springs either side of each axle box, upright dampers, a yaw damper on its bracket. */
export function drawPowerBogie(m: MeshBuilder, xc: number): void {
  const { half, r } = BOGIE, N = 20, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx;
    m.sweep("steel", "z", ngon(8, 0.1, 0, x, ay), -0.95, ngon(8, 0.1, 0, x, ay), 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.82));
      extrude(m, "wheel", "z", ngon(8, r * 0.4, 0, x, ay), side(s, 0.82, 0.86));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: deep between the axles, arched over the boxes
      const top: Pt[] = [[0, 0.93], [0.5, 0.95], [0.95, 0.97], [half + 0.5, 0.97]], low: Pt[] = [[0, 0.42], [0.5, 0.45], [0.95, 0.79], [half + 0.5, 0.82]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const t = at(top), l = at(low), x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.93, 1.1)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.93, 1.1));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.19, Math.PI / 8, x, ay), side(s, 0.88, 1.16));
          extrude(m, "steel", "z", ngon(10, 0.12, 0, x, ay), side(s, 1.16, 1.19));
          // the rocker under it carrying the springs
          const arm: Ring = [[x - 0.52, 0.4], [x + 0.52, 0.4], [x + 0.52, 0.5], [x + 0.16, 0.6], [x - 0.16, 0.6], [x - 0.52, 0.5]];
          extrude(m, "axleBox", "z", arm, side(s, 0.92, 1.12));
        });
        m.scope("primary suspension", () => {
          for (const q of [-0.36, 0.36]) {
            const ring = (rr: number): Ring => ngon(6, rr, 0, x + q, s * 1.02);
            m.prism("rubberSpring", ring(0.13), 0.49, 0.7);
            m.prism("brass", ring(0.15), 0.7, 0.735);
            m.prism("rubberSpring", ring(0.11), 0.735, 0.82);
            m.rod("damper", [x + q * 0.62, 0.45, s * 1.2], [x + q * 0.62, 0.88, s * 1.2], 0.045, 6);
            block(m, "bogieFrame", x + q * 0.62 - 0.05, x + q * 0.62 + 0.05, 0.84, 0.92, ...side(s, 1.09, 1.23));
          }
        });
      }
      m.scope("dampers", () => {
        // the yaw damper from the body's bracket to the frame, the upright one beside it
        m.slab("bogieFrame", [[xc - 0.72, 1.0, s * 1.16], [xc - 0.4, 1.0, s * 1.16], [xc - 0.5, 0.76, s * 1.16], [xc - 0.66, 0.76, s * 1.16]], [0, 0, s * 0.05]);
        m.rod("damper", [xc - 0.52, 0.8, s * 1.24], [xc - 0.08, 0.8, s * 1.24], 0.06, 8);
        m.rod("steel", [xc - 0.08, 0.8, s * 1.24], [xc + 0.12, 0.8, s * 1.24], 0.03, 6);
        block(m, "bogieFrame", xc + 0.1, xc + 0.16, 0.7, 0.9, ...side(s, 1.09, 1.28));
        m.rod("damper", [xc + 0.36, 0.5, s * 1.19], [xc + 0.36, 0.98, s * 1.19], 0.06, 8);
        for (const e of [-1, 1]) m.rod("hose", [xc + e * 0.62, 0.95, s * 1.13], [xc + e * 0.72, 0.62, s * 1.15], 0.014, 4);
        block(m, "brass", xc + 0.52, xc + 0.7, 0.66, 0.76, ...side(s, 1.1, 1.108));
      });
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.16, xc + dx + 0.16, 0.5, 0.86, -0.95, 0.95);
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const q = ngon(10, 0.27, 0, xc + e * (half - 0.6), 0.55);
      m.sweep("bogieFrame", "z", q, -0.55, q, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.3, 0, xc + e * half, ay), [0.36, 0.52]);
    }
  });
}

/** A Talgo axle: two wheels turning each on its own in a yoke, the guide rods and dampers that steer it from the two cars. */
export function drawCoachAxle(m: MeshBuilder, xc: number): void {
  const r = AXLE_R, N = 20, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, xc, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.78, 0, xc, ay), side(s, 0.8, 0.82));
      extrude(m, "brakeDisc", "z", ngon(12, 0.32, 0, xc, ay), side(s, 0.42, 0.5));
    }
  });
  m.scope("yoke", () => {
    for (const s of [-1, 1]) {
      // the stub axle's box between two uprights, the leg up to the suspension
      m.sweep("steel", "z", ngon(8, 0.08, 0, xc, ay), s > 0 ? 0.36 : -1.0, ngon(8, 0.08, 0, xc, ay), s > 0 ? 1.0 : -0.36);
      extrude(m, "axleBox", "z", ngon(8, 0.17, Math.PI / 8, xc, ay), side(s, 0.86, 1.1));
      extrude(m, "steel", "z", ngon(8, 0.1, 0, xc, ay), side(s, 1.1, 1.13));
      const leg: Ring = [[xc - 0.3, 0.3], [xc + 0.3, 0.3], [xc + 0.34, 0.4], [xc + 0.2, 0.62], [xc + 0.16, 0.99], [xc - 0.16, 0.99], [xc - 0.2, 0.62], [xc - 0.34, 0.4]];
      extrude(m, "bogieFrame", "z", leg, side(s, 0.9, 1.04));
      for (const e of [-1, 1]) {
        m.rod("steel", [xc + e * 0.26, 0.36, s * 1.1], [xc + e * 0.47, 0.62, s * 1.12], 0.03, 6);
        block(m, "bogieFrame", ...span(xc + e * 0.42, xc + e * 0.49), 0.54, 0.7, ...side(s, 1.04, 1.18));
      }
      // the damper lying across the recess
      m.rod("damper", [xc - 0.44, 0.84, s * 1.24], [xc + 0.15, 0.84, s * 1.24], 0.065, 8);
      m.rod("steel", [xc + 0.15, 0.84, s * 1.24], [xc + 0.44, 0.84, s * 1.24], 0.035, 6);
      for (const e of [-1, 1]) block(m, "bogieFrame", ...span(xc + e * 0.42, xc + e * 0.49), 0.75, 0.98, ...side(s, 1.14, 1.31));
    }
    block(m, "bogieFrame", xc - 0.14, xc + 0.14, 0.2, 0.34, -0.9, 0.9);
    block(m, "bogieFrame", xc - 0.12, xc + 0.12, 0.82, 0.99, -0.9, 0.9);
  });
}
