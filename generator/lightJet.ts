// The light business jet (docs/models/aircraft.md): a Learjet 45XR, the aircraft of the user's picture
// (N45XR on its nacelle), drawn from photographs of the type (assets/light-jet/SOURCES.md).
//
// `d` is metres behind the nose, h above the ground, z across (starboard +). The side photograph of
// "258" was measured at 51 px/m, turned 11 degrees from square-on (its two main legs, 2.8 m apart, stand
// 0.55 m apart in it), so d = x / 50 on the centre line, less 0.2 z on the near side. With the published
// 17.56 m length, 14.58 m span and 4.31 m height:
//   fuselage 1.73 m deep (h 0.69 to 2.42), full only from d 3.6; nose tip at h 1.02, crown 1.36 at d 0.7,
//   1.77 at the windscreen's foot (d 2.0), 2.21 at its head (d 2.7); its sill level at h 1.78, the panes
//   running round to d 3.41 with one post in the middle; the tail rises from d 10.3 to h 1.80 at d 16.2;
//   eight windows a side, 0.25 x 0.37 m, at d 4.78 to 8.82, h 1.88; the door d 3.72 to 4.52, port only,
//   the escape hatch round the sixth window, starboard only;
//   wing (LN-AWF from below): straight trailing edge at d 10.97, chord 3.0 m at the root and 1.1 m at the
//   tip, 2.4 degrees of dihedral; winglet from h 1.1 (d 10.0) to 2.15 (d 11.3);
//   engines 1.05 m across at z 1.5, h 1.97, d 10.1 to 12.8; fin foot d 12.8 to 16.1, leading edge from
//   d 14.2 (h 2.8) to 15.6 (h 4.3); tailplane 5.24 m across, 0.4 m under the fin's top; two delta fins
//   under the tail; a single nose wheel at d 1.70, twin main wheels at d 9.55, track 2.8 m.
//
// Paint: the works scheme of the user's picture and of the photographed PP- aircraft, without any name,
// number or emblem: white, dark red fin, winglets red outside and striped inside, thin red, gold and grey lines.
//
// Axes and datum as before: nose at +X, wings along Z, wheels on y = -2.55.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { PALETTE, curve, fanTris, lerp, ovalOutline, rod, unit, cross3, sub3, type P2 } from "./airframeShapes.ts";
import { airLod } from "./lodAir.ts";
import { lodPolygon } from "./lodKit.ts";

const LENGTH = 17.56;
const GROUND = -2.55;
/** The model point of (d, h, z). */
const at = (d: number, h: number, z: number): Vec3 => [LENGTH / 2 - d, GROUND + h, z];

const COLOURS: Record<string, MaterialSpec> = {
  ...PALETTE,
  finRed: { color: "#8c1220", roughness: 0.35 },
  lineRed: { color: "#8c1220", roughness: 0.4 },
  gold: { color: "#d8a83a", roughness: 0.4 },
  lineGrey: { color: "#6e6b78", roughness: 0.45 },
  wingSkin: { color: "#dfe3e7", metallic: 0.1, roughness: 0.4 },
  seam: { color: "#8b9198", roughness: 0.5 },
  finSeam: { color: "#5f0c16", roughness: 0.45 },
  frame: { color: "#8f979f", metallic: 0.3, roughness: 0.35 },
  duct: { color: "#8c8578", metallic: 0.2, roughness: 0.45 },
  well: { color: "#2b2e32", roughness: 0.8 },
  beacon: { color: "#d23a2a", roughness: 0.3 },
  navGreen: { color: "#1fae62", roughness: 0.3 },
};

// --- faces and what is cut out of them --------------------------------------------------------

type Poly = Vec3[]; // points in (d, h, |z|)
/** A half space: a d + b h + c |z| >= e. */
type Half = [a: number, b: number, c: number, e: number];

const value = (p: Vec3, q: Half): number => {
  const v = q[0] * p[0] + q[1] * p[1] + q[2] * p[2] - q[3];
  return Math.abs(v) < 1e-7 ? 0 : v;
};

/** The part of a convex polygon inside the half space, and the part outside. */
function cut(poly: Poly, q: Half): [Poly, Poly] {
  const v = poly.map((p) => value(p, q));
  if (v.every((s) => s >= 0)) return [poly, []];
  if (v.every((s) => s <= 0)) return [[], poly];
  const inside: Poly = [];
  const outside: Poly = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    const p = poly[i]!;
    const w = poly[j]!;
    if (v[i]! >= 0) inside.push(p);
    if (v[i]! <= 0) outside.push(p);
    if (v[i]! * v[j]! < 0) {
      const t = v[i]! / (v[i]! - v[j]!);
      const x: Vec3 = [lerp(p[0], w[0], t), lerp(p[1], w[1], t), lerp(p[2], w[2], t)];
      inside.push(x);
      outside.push(x);
    }
  }
  return [inside, outside];
}

/** A convex outline in (d, h), either way round, as half spaces. */
function within(pts: P2[]): Half[] {
  let turn = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    const q = pts[(i + 1) % pts.length]!;
    turn += p[0] * q[1] - q[0] * p[1];
  }
  const s = turn > 0 ? 1 : -1;
  return pts.map((p, i): Half => {
    const q = pts[(i + 1) % pts.length]!;
    const a = s * (p[1] - q[1]);
    const b = s * (q[0] - p[0]);
    return [a, b, 0, a * p[0] + b * p[1]];
  });
}

/** Splits every polygon into what lies in the convex region and the rest. */
function carve(polys: Poly[], region: Half[]): [Poly[], Poly[]] {
  const held: Poly[] = [];
  const rest: Poly[] = [];
  for (const poly of polys) {
    let piece = poly;
    const left: Poly[] = [];
    for (const q of region) {
      const parts = cut(piece, q);
      if (parts[1].length >= 3) left.push(parts[1]);
      piece = parts[0];
      if (piece.length < 3) break;
    }
    if (piece.length < 3) rest.push(poly);
    else {
      held.push(piece);
      for (const l of left) rest.push(l);
    }
  }
  return [held, rest];
}

// --- the fuselage --------------------------------------------------------------------------------

const crown = curve([[0, 1.04], [0.015, 1.085], [0.06, 1.15], [0.23, 1.24], [0.72, 1.37], [1.38, 1.59], [1.98, 1.775], [2.36, 2.0], [2.72, 2.21], [2.98, 2.33], [3.3, 2.395], [3.7, 2.42], [12.3, 2.42], [13.5, 2.32], [15.5, 2.12], [16.2, 2.06]]);
const keel = curve([[0, 1.0], [0.015, 0.955], [0.06, 0.89], [0.23, 0.835], [0.5, 0.805], [0.85, 0.78], [1.84, 0.72], [3.37, 0.69], [10.2, 0.69], [11.2, 0.8], [12.3, 1.02], [14.15, 1.43], [15.5, 1.7], [16.2, 1.82]]);
const half = curve([[0, 0.02], [0.015, 0.075], [0.06, 0.145], [0.23, 0.255], [0.5, 0.345], [0.85, 0.42], [1.38, 0.52], [2, 0.625], [2.7, 0.75], [3.3, 0.825], [4, 0.86], [4.6, 0.87], [11, 0.87], [12.3, 0.8], [13.5, 0.62], [15, 0.36], [16.2, 0.14]]);
const waist = (d: number): number => lerp(keel(d), crown(d), 0.48);
const STATIONS = [0.008, 0.035, 0.09, 0.18, 0.34, 0.6, 1, 1.5, 2, 2.35, 2.72, 3.05, 3.4, 3.8, 4.6, 10.3, 11.2, 12.2, 13.3, 14.6, 15.6, 16.2];
const HALF_SIDES = 22;

/** The half section at d from the crown down to the keel: (z, h). */
function halfSection(d: number): P2[] {
  const out: P2[] = [];
  const mid = waist(d);
  for (let k = 0; k <= HALF_SIDES; k++) {
    const t = Math.PI / 2 - (k / HALF_SIDES) * Math.PI;
    const c = Math.max(0, Math.cos(t));
    const s = Math.sin(t);
    const r = Math.pow(Math.pow(c, 2.12) + Math.pow(Math.abs(s), 2.12), -1 / 2.12);
    const z = k === 0 || k === HALF_SIDES ? 0 : half(d) * r * c;
    out.push([z, mid + (s >= 0 ? crown(d) - mid : mid - keel(d)) * r * s]);
  }
  return out;
}

/** The skin of one side, two triangles a cell. */
function skinFaces(): Poly[] {
  const out: Poly[] = [];
  const secs = STATIONS.map((d) => halfSection(d));
  const p = (i: number, k: number): Vec3 => [STATIONS[i]!, secs[i]![k]![1], secs[i]![k]![0]];
  for (let i = 0; i + 1 < STATIONS.length; i++) {
    for (let k = 0; k < HALF_SIDES; k++) out.push([p(i, k), p(i + 1, k), p(i + 1, k + 1)], [p(i, k), p(i + 1, k + 1), p(i, k + 1)]);
  }
  return out;
}

/** A face's outward normal in (d, h, |z|): away from the fuselage's axis. */
function normalOf(p: Poly): Vec3 {
  let n: Vec3 = [0, 0, 0];
  for (let i = 1; i + 1 < p.length; i++) {
    const c = cross3(sub3(p[i]!, p[0]!), sub3(p[i + 1]!, p[0]!));
    n = [n[0] + c[0], n[1] + c[1], n[2] + c[2]];
  }
  n = unit(n);
  const d = (p[0]![0] + p[1]![0] + p[2]![0]) / 3;
  const out = n[1] * ((p[0]![1] + p[1]![1] + p[2]![1]) / 3 - waist(d)) + n[2] * (p[0]![2] + p[1]![2] + p[2]![2]) / 3;
  return out < 0 ? [-n[0], -n[1], -n[2]] : n;
}

/** The point `off` proud of the hull: outward from its axis, by its place alone, so that the pieces of a decal stay joined. */
function proud(v: Vec3, off: number): Vec3 {
  const h = v[1] - waist(v[0]);
  const l = Math.hypot(h, v[2]) || 1;
  return [v[0], v[1] + (h / l) * off, v[2] + (v[2] / l) * off];
}

/** Draws polygons given in (d, h, |z|), `off` proud of the faces they lie on, on each of `sides`. */
function lay(m: MeshBuilder, mat: string, polys: Poly[], off: number, sides: number[]): void {
  for (const p of polys) {
    const n = normalOf(p);
    for (const s of sides) m.facets(mat, fanTris(p.map((v) => { const q = proud(v, off); return at(q[0], q[1], s * q[2]); })), [-n[0], n[1], s * n[2]]);
  }
}

/** One pane a side, from the middle post round to the aft edge; `g` widens it by its frame. */
function pane(g: number): Half[] {
  return [
    [0, 1, 0, 1.78 - g], // the sill
    [-0.06, -1, 0, -(2.225 + 0.06 * 2.72) - g], // the head, falling a little aft
    [-1, 0.16, 0, -3.41 + 0.16 * 2.17 - g], // the aft edge
    [-1, -1, 0, -(3.34 + 2.17) - 1.3 * g], // its upper corner
    [-1, 1, 0, -(3.29 - 1.78) - 1.3 * g], // its lower corner
    [0, 0, 1, g > 0 ? 0 : 0.03], // the middle post
    [1, 0, 0, 1.5],
  ];
}

function roundRect(d: number, h: number, hw: number, hh: number, r: number): P2[] {
  const out: P2[] = [];
  for (let q = 0; q < 4; q++) {
    const cd = (q === 0 || q === 3 ? 1 : -1) * (hw - r);
    const ch = (q < 2 ? 1 : -1) * (hh - r);
    for (let k = 0; k < 3; k++) {
      const t = (q + k / 2) * (Math.PI / 2);
      out.push([d + cd + r * Math.cos(t), h + ch + r * Math.sin(t)]);
    }
  }
  return out;
}

const WINDOWS = [4.78, 5.4, 6.02, 6.65, 7.25, 7.77, 8.32, 8.82];
const PORT = -1;
const STARBOARD = 1;

function fuselage(m: MeshBuilder): void {
  const faces = skinFaces();
  const both = [PORT, STARBOARD];
  m.scope("skin", () => {
    const glass = carve(faces, pane(0));
    const frame = carve(glass[1], pane(0.055));
    lay(m, "glass", glass[0], 0, both);
    lay(m, "frame", frame[0], 0, both);
    lay(m, "paint", frame[1], 0, both);
    const last = STATIONS.length - 1;
    for (const s of both) {
      const nose = halfSection(STATIONS[0]!);
      const tail = halfSection(STATIONS[last]!);
      for (let k = 0; k < HALF_SIDES; k++) {
        m.facets("paint", [at(STATIONS[0]!, nose[k]![1], s * nose[k]![0]), at(STATIONS[0]!, nose[k + 1]![1], s * nose[k + 1]![0]), at(0, 1.02, 0)], [1, 0, 0]);
        m.facets("paint", [at(STATIONS[last]!, tail[k]![1], s * tail[k]![0]), at(STATIONS[last]!, tail[k + 1]![1], s * tail[k + 1]![0]), at(16.3, 1.94, 0)], [-1, 0, 0]);
      }
    }
  });
  // everything laid on the sides is cut along the skin's faces, so it never sinks into them
  const sides = faces.filter((f) => normalOf(f)[2] > 0.12);
  const on = (mat: string, outline: P2[], off: number, where: number[]): void => lay(m, mat, carve(sides, within(outline))[0], off, where);
  /** The rim between two outlines of as many points. */
  const rim = (mat: string, outer: P2[], inner: P2[], off: number, where: number[]): void => {
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length;
      on(mat, [outer[i]!, outer[j]!, inner[j]!, inner[i]!], off, where);
    }
  };
  const line = (mat: string, path: P2[], w: number, off: number, where: number[]): void => {
    for (let i = 0; i + 1 < path.length; i++) {
      const p = path[i]!;
      const q = path[i + 1]!;
      on(mat, [[p[0], p[1] - w / 2], [q[0], q[1] - w / 2], [q[0], q[1] + w / 2], [p[0], p[1] + w / 2]], off, where);
    }
  };
  m.scope("cabin windows", () => {
    for (const d of WINDOWS) {
      const glass = roundRect(d, 1.88, 0.115, 0.175, 0.075);
      on("glass", glass, 0.012, both);
      rim("frame", roundRect(d, 1.88, 0.14, 0.2, 0.095), glass, 0.012, both);
    }
  });
  m.scope("door", () => {
    rim("seam", roundRect(4.12, 1.62, 0.41, 0.71, 0.09), roundRect(4.12, 1.62, 0.385, 0.685, 0.07), 0.012, [PORT]);
    on("seam", [[3.735, 1.5], [4.505, 1.5], [4.505, 1.52], [3.735, 1.52]], 0.012, [PORT]);
    on("darkGrey", [[4.22, 1.58], [4.4, 1.58], [4.4, 1.63], [4.22, 1.63]], 0.012, [PORT]);
    rim("seam", roundRect(7.77, 1.79, 0.28, 0.42, 0.07), roundRect(7.77, 1.79, 0.258, 0.398, 0.055), 0.012, [STARBOARD]);
  });
  m.scope("lines", () => {
    for (const s of both) {
      const from = s === PORT ? 4.58 : 3.9;
      line("lineGrey", [[0.75, 1.0], [2, 1.11], [s === PORT ? 3.66 : 3.8, 1.24]], 0.026, 0.01, [s]);
      line("lineRed", [[from, 1.19], [7, 1.3], [10.6, 1.5]], 0.045, 0.008, [s]);
      line("lineGrey", [[6.1, 1.42], [8, 1.5], [10.6, 1.7]], 0.028, 0.02, [s]);
      line("gold", [[6, 0.98], [6.9, 1.24], [8, 1.48], [8.95, 1.63], [9.6, 1.76], [10.6, 1.9]], 0.04, 0.032, [s]);
      line("gold", [[13.1, 1.98], [14.4, 1.93], [15.9, 1.9]], 0.04, 0.01, [s]);
      line("lineRed", [[12.3, 1.5], [13.4, 1.66], [14.2, 1.72]], 0.04, 0.01, [s]);
    }
  });
}

/** A symmetrical body of half sections (d, top, bottom, half width), closed at both ends. */
function pod(m: MeshBuilder, mat: string, rings: Array<[d: number, top: number, bot: number, hw: number]>, z: number, n: number, e: number): void {
  const pts = rings.map(([d, top, bot, hw]) => {
    const ring: Vec3[] = [];
    for (let k = 0; k < n; k++) {
      const t = ((k + 0.5) / n) * 2 * Math.PI;
      const c = Math.cos(t);
      const s = Math.sin(t);
      const r = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e);
      ring.push(at(d, (top + bot) / 2 + ((top - bot) / 2) * r * s, z + hw * r * c));
    }
    return ring;
  });
  for (let i = 0; i + 1 < pts.length; i++) {
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const t = ((k + 1) / n) * 2 * Math.PI;
      m.facets(mat, fanTris([pts[i]![k]!, pts[i]![j]!, pts[i + 1]![j]!, pts[i + 1]![k]!]), [0, Math.sin(t), Math.cos(t)]);
    }
  }
  m.facets(mat, fanTris(pts[0]!), [1, 0, 0]);
  m.facets(mat, fanTris(pts[pts.length - 1]!), [-1, 0, 0]);
}

// --- the wings, the tail ----------------------------------------------------------------------------

/** An airfoil in space: where its chord line stands (z, h), how far it is turned up (cant, radians), its leading edge, chord and thickness. */
interface Rib { z: number; h: number; cant: number; lead: number; chord: number; thick: number }
/** (fraction of the chord, fraction of the thickness), the upper side from the leading edge, then the lower side back. */
const FOIL: P2[] = [[0, 0], [0.025, 0.24], [0.1, 0.42], [0.32, 0.54], [0.65, 0.36], [1, 0.03], [1, -0.03], [0.65, -0.24], [0.32, -0.42], [0.1, -0.34], [0.025, -0.2]];
const UPPER = 5;

const onRib = (r: Rib, f: number, t: number, side: number): Vec3 => at(r.lead + f * r.chord, r.h + t * r.thick * Math.cos(r.cant), side * (r.z - t * r.thick * Math.sin(r.cant)));

/** A lifting surface through its ribs; `paint` names each strip's material by rib and foil point. */
function surface(m: MeshBuilder, ribs: Rib[], side: number, paint: (rib: number, k: number) => string): void {
  const n = FOIL.length;
  const pts = ribs.map((r) => FOIL.map((p) => onRib(r, p[0], p[1], side)));
  for (let i = 0; i + 1 < ribs.length; i++) {
    const c = (ribs[i]!.cant + ribs[i + 1]!.cant) / 2;
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const p = FOIL[k]!;
      const q = FOIL[j]!;
      // across the strip in the foil's own plane: forward, and up or down
      const chord = (ribs[i]!.chord + ribs[i + 1]!.chord) / 2;
      const thick = (ribs[i]!.thick + ribs[i + 1]!.thick) / 2;
      const back = (q[1] - p[1]) * thick;
      const up = (q[0] - p[0]) * chord;
      m.facets(paint(i, k), fanTris([pts[i]![k]!, pts[i]![j]!, pts[i + 1]![j]!, pts[i + 1]![k]!]), [back, up * Math.cos(c), -side * up * Math.sin(c)]);
    }
  }
  const tip = ribs[ribs.length - 1]!;
  m.facets(paint(ribs.length - 2, 0), fanTris(pts[ribs.length - 1]!), [0, Math.sin(tip.cant), side * Math.cos(tip.cant)]);
}

const WING: Rib[] = [
  { z: 0.55, h: 0.84, cant: 0.042, lead: 7.88, chord: 3.09, thick: 0.4 },
  { z: 2.6, h: 0.926, cant: 0.042, lead: 8.54, chord: 2.43, thick: 0.29 },
  { z: 6.72, h: 1.1, cant: 0.06, lead: 9.86, chord: 1.11, thick: 0.12 },
  { z: 6.9, h: 1.125, cant: 0.35, lead: 9.95, chord: 1.02, thick: 0.1 },
  { z: 7.01, h: 1.2, cant: 0.95, lead: 10.07, chord: 0.9, thick: 0.085 },
  { z: 7.06, h: 1.3, cant: 1.36, lead: 10.2, chord: 0.8, thick: 0.075 },
];
const WINGLET_TIP: Rib = { z: 7.28, h: 2.2, cant: 1.36, lead: 11.17, chord: 0.2, thick: 0.025 };
/** The winglet's stripes on its inner side: five red, four white between them. */
const STRIPES = 9;

function wingRibs(): Rib[] {
  const foot = WING[WING.length - 1]!;
  const out = [...WING];
  for (let i = 1; i <= STRIPES; i++) {
    const t = i / STRIPES;
    out.push({ z: lerp(foot.z, WINGLET_TIP.z, t), h: lerp(foot.h, WINGLET_TIP.h, t), cant: foot.cant, lead: lerp(foot.lead, WINGLET_TIP.lead, t), chord: lerp(foot.chord, WINGLET_TIP.chord, t), thick: lerp(foot.thick, WINGLET_TIP.thick, t) });
  }
  return out;
}

/** The wing between two of its ribs. */
function wingAt(z: number): Rib {
  const a = z < WING[1]!.z ? WING[0]! : WING[1]!;
  const b = z < WING[1]!.z ? WING[1]! : WING[2]!;
  const t = (z - a.z) / (b.z - a.z);
  return { z, h: lerp(a.h, b.h, t), cant: a.cant, lead: lerp(a.lead, b.lead, t), chord: lerp(a.chord, b.chord, t), thick: lerp(a.thick, b.thick, t) };
}

function wing(m: MeshBuilder, side: number): void {
  const flat = WING.length - 1;
  m.scope("skin", () => surface(m, wingRibs(), side, (i, k) => {
    if (i >= flat) return k < UPPER && (i - flat) % 2 === 1 ? "paint" : "finRed";
    if (i === flat - 1 && k >= UPPER) return "finRed";
    return k < 1 || k > 9 ? "alloy" : "wingSkin";
  }));
  // the hinge lines of the flap, the aileron and the spoiler, on the upper side
  m.scope("hinge lines", () => {
    const seam = (z0: number, f0: number, z1: number, f1: number, w: number): void => {
      const height = (f: number): number => (f < 0.65 ? lerp(0.54, 0.36, (f - 0.32) / 0.33) : lerp(0.36, 0.03, (f - 0.65) / 0.35));
      const p = (z: number, f: number): Vec3 => {
        const q = onRib(wingAt(z), f, height(f), side);
        return [q[0], q[1] + 0.012, q[2]];
      };
      const a = [p(z0, f0), p(z1, f1)];
      const along = Math.abs(z1 - z0) > 0.2;
      const b = along ? [p(z1, f1 + w), p(z0, f0 + w)] : [p(z1 + w, f1), p(z0 + w, f0)];
      m.facets("seam", fanTris([a[0]!, a[1]!, b[0]!, b[1]!]), [0, 1, 0]);
    };
    seam(1.05, 0.76, 2.6, 0.745, 0.012);
    seam(2.6, 0.745, 4.3, 0.72, 0.014);
    seam(4.35, 0.72, 6.5, 0.68, 0.02);
    seam(4.3, 0.72, 4.3, 0.99, 0.03);
    seam(6.5, 0.68, 6.5, 0.99, 0.03);
  });
  m.scope("navigation light", () => rod(m, side === PORT ? "beacon" : "navGreen", at(9.96, 1.12, side * 6.84), at(10.0, 1.135, side * 6.93), 0.03, 6));
}

const TAILPLANE: Rib[] = [
  { z: 0, h: 3.9, cant: 0.03, lead: 15.62, chord: 1.36, thick: 0.13 },
  { z: 2.62, h: 3.98, cant: 0.03, lead: 16.94, chord: 0.62, thick: 0.055 },
];

/** The fin and its dorsal fillet: (h, leading edge, trailing edge, thickness), the fairing behind the tailplane in one with it. */
const FIN: Array<[number, number, number, number]> = [
  [1.95, 12.85, 16.02, 0.17], [2.45, 12.85, 16.27, 0.19], [2.52, 13.5, 16.31, 0.19], [2.6, 13.95, 16.35, 0.19], [2.8, 14.26, 16.45, 0.185],
  [3.68, 15.09, 16.88, 0.16], [3.78, 15.18, 17.2, 0.17], [4.0, 15.39, 17.26, 0.17], [4.2, 15.58, 17.05, 0.13], [4.31, 15.78, 16.7, 0.06],
];
const FIN_FOIL: P2[] = [[0, 0], [0.03, 0.26], [0.12, 0.42], [0.35, 0.5], [0.69, 0.33], [1, 0.04]];

function finFaces(): Poly[] {
  const out: Poly[] = [];
  const p = (i: number, k: number): Vec3 => {
    const r = FIN[i]!;
    return [lerp(r[1], r[2], FIN_FOIL[k]![0]), r[0], r[3] * FIN_FOIL[k]![1]];
  };
  for (let i = 0; i + 1 < FIN.length; i++) for (let k = 0; k + 1 < FIN_FOIL.length; k++) out.push([p(i, k), p(i, k + 1), p(i + 1, k + 1)], [p(i, k), p(i + 1, k + 1), p(i + 1, k)]);
  return out;
}

function tail(m: MeshBuilder): void {
  const both = [PORT, STARBOARD];
  m.scope("fin", () => {
    const faces = finFaces();
    for (const s of both) for (const f of faces) m.facets("finRed", f.map((v) => at(v[0], v[1], s * v[2])), [0, 0, s]);
    const edge = FIN.map((r): [number, number, number] => [r[2], r[0], r[3] * 0.04]);
    for (let i = 0; i + 1 < edge.length; i++) {
      const a = edge[i]!;
      const b = edge[i + 1]!;
      m.facets("finRed", fanTris([at(a[0], a[1], a[2]), at(b[0], b[1], b[2]), at(b[0], b[1], -b[2]), at(a[0], a[1], -a[2])]), [-1, 0, 0]);
    }
    const top = FIN[FIN.length - 1]!;
    const row = FIN_FOIL.map((p): P2 => [lerp(top[1], top[2], p[0]), top[3] * p[1]]);
    m.facets("finRed", fanTris([...row.map((p) => at(p[0], top[0], p[1])), ...row.slice(1).reverse().map((p) => at(p[0], top[0], -p[1]))]), [0, 1, 0]);
    const on = (mat: string, outline: P2[], off: number): void => {
      for (const p of carve(faces, within(outline))[0]) for (const s of both) m.facets(mat, fanTris(p.map((v) => at(v[0], v[1], s * (v[2] + off)))), [0, 0, s]);
    };
    on("finSeam", [[15.6, 2.3], [15.625, 2.3], [16.325, 3.66], [16.3, 3.66]], 0.01);
    // the scheme's two thin swooshes, white over gold
    on("paint", [[14.93, 3.43], [15.7, 3.6], [15.7, 3.63], [14.95, 3.46]], 0.02);
    on("paint", [[15.7, 3.6], [16.8, 3.68], [16.82, 3.7], [15.7, 3.63]], 0.02);
    on("gold", [[15.3, 3.12], [15.8, 3.36], [15.8, 3.4], [15.31, 3.14]], 0.02);
    on("gold", [[15.8, 3.36], [16.78, 3.59], [16.79, 3.61], [15.8, 3.4]], 0.02);
  });
  // the ram air inlet at the fillet's foot
  m.scope("inlet", () => {
    m.slab("paint", [at(12.62, 2.38, -0.09), at(12.62, 2.38, 0.09), at(12.62, 2.53, 0.07), at(12.62, 2.53, -0.07)], [-0.5, -0.01, 0]);
    m.facets("darkGrey", fanTris([at(12.61, 2.42, -0.07), at(12.61, 2.42, 0.07), at(12.61, 2.515, 0.055), at(12.61, 2.515, -0.055)]), [1, 0, 0]);
  });
  m.scope("tailplane", () => {
    for (const s of both) surface(m, TAILPLANE, s, (_, k) => (k < 1 || k > 9 ? "alloy" : "paint"));
  });
  m.scope("delta fins", () => {
    // (d, h, z) of the root and the tip edge, leaning out and down from the tail cone
    for (const s of both) {
      const pts = [at(13.35, 1.55, s * 0.36), at(14.95, 1.33, s * 0.86), at(16.17, 1.33, s * 0.86), at(15.98, 1.86, s * 0.1)];
      const n = unit(cross3(sub3(pts[1]!, pts[0]!), sub3(pts[2]!, pts[0]!)));
      m.slab("paint", [pts[0]!, pts[1]!, pts[2]!], [n[0] * 0.045, n[1] * 0.045, n[2] * 0.045]);
      m.slab("paint", [pts[0]!, pts[2]!, pts[3]!], [n[0] * 0.045, n[1] * 0.045, n[2] * 0.045]);
    }
  });
}

// --- the engines -------------------------------------------------------------------------------------

const ENGINE = { z: 1.5, h: 1.98 };

function engine(m: MeshBuilder, side: number): void {
  const n = 24;
  const ring = (d: number, r: number): Vec3[] => {
    const out: Vec3[] = [];
    for (let k = 0; k < n; k++) {
      const t = ((k + 0.5) / n) * 2 * Math.PI;
      out.push(at(d, ENGINE.h + r * Math.sin(t), side * ENGINE.z + r * Math.cos(t)));
    }
    return out;
  };
  /** The profile (d, r) turned about the axis, facing out (1), in (-1), or forward or aft (0, `face`). */
  const turned = (mat: string, prof: P2[], out: number, face: number): void => {
    for (let i = 0; i + 1 < prof.length; i++) {
      const a = ring(prof[i]![0], prof[i]![1]);
      const b = ring(prof[i + 1]![0], prof[i + 1]![1]);
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        const t = ((k + 1) / n) * 2 * Math.PI;
        m.facets(mat, fanTris([a[k]!, a[j]!, b[j]!, b[k]!]), [face, out * Math.sin(t), out * Math.cos(t)]);
      }
    }
  };
  const cone = (mat: string, d: number, r: number, tip: number, face: number): void => {
    const a = ring(d, r);
    for (let k = 0; k < n; k++) m.facets(mat, [a[k]!, a[(k + 1) % n]!, at(tip, ENGINE.h, side * ENGINE.z)], [face, 0, 0]);
  };
  m.scope("cowl", () => turned("paint", [[10.2, 0.475], [10.42, 0.51], [10.9, 0.53], [11.6, 0.525], [12.15, 0.47], [12.72, 0.375]], 1, 0));
  m.scope("intake", () => {
    turned("alloy", [[10.2, 0.475], [10.12, 0.44]], 1, 0.3);
    turned("alloy", [[10.12, 0.44], [10.1, 0.41]], 0, 1);
    turned("duct", [[10.1, 0.41], [10.5, 0.37]], -1, 0);
    cone("darkGrey", 10.5, 0.37, 10.5, 1);
    const pts: Vec3[] = [];
    for (let k = 0; k < 18; k++) {
      const p = (r: number, t: number): Vec3 => at(10.47, ENGINE.h + r * Math.sin(t), side * ENGINE.z + r * Math.cos(t));
      const t = (k / 18) * 2 * Math.PI;
      pts.push(p(0.1, t), p(0.35, t + 0.1), p(0.35, t + 0.27));
    }
    m.facets("metalGrey", pts, [1, 0, 0]);
    cone("darkGrey", 10.45, 0.12, 10.24, 1);
  });
  m.scope("exhaust", () => {
    turned("alloy", [[12.72, 0.375], [12.9, 0.34]], 1, 0);
    turned("alloy", [[12.9, 0.34], [12.9, 0.31]], 0, -1);
    turned("darkGrey", [[12.9, 0.31], [12.6, 0.31]], -1, 0);
    cone("darkGrey", 12.6, 0.31, 12.6, -1);
    cone("metalGrey", 12.62, 0.17, 13.0, -1);
  });
  // the pylon from the tail's side to the nacelle: a slim airfoil lying flat
  m.scope("pylon", () => {
    const sec: P2[] = [[10.85, 1.98], [11.1, 2.07], [11.9, 2.09], [13.15, 1.99], [11.9, 1.9], [11.1, 1.9]];
    m.slab("paint", sec.map((p) => at(p[0], p[1], side * 0.55)), [0, 0, side * 0.62]);
  });
}

// --- the gear -------------------------------------------------------------------------------------------

const WHEEL_SIDES = 18;
/** A wheel standing on the ground between z0 and z1: a tyre with rounded shoulders, a dished light hub on both faces. */
function wheel(m: MeshBuilder, d: number, z0: number, z1: number, r: number, hub: number): void {
  const n = WHEEL_SIDES;
  const h = r * Math.cos(Math.PI / n);
  const ring = (z: number, rr: number): Vec3[] => {
    const out: Vec3[] = [];
    for (let k = 0; k < n; k++) {
      const t = ((k + 0.5) / n) * 2 * Math.PI - Math.PI / 2;
      out.push(at(d - rr * Math.cos(t), h + rr * Math.sin(t), z));
    }
    return out;
  };
  const w = z1 - z0;
  const rows: P2[] = [[z0, r * 0.86], [z0 + 0.22 * w, r], [z1 - 0.22 * w, r], [z1, r * 0.86]];
  for (let i = 0; i < 3; i++) {
    const a = ring(rows[i]![0], rows[i]![1]);
    const b = ring(rows[i + 1]![0], rows[i + 1]![1]);
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const t = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2;
      m.facets("tyre", fanTris([a[k]!, a[j]!, b[j]!, b[k]!]), [Math.cos(t), Math.sin(t), (i - 1) * 0.5]);
    }
  }
  for (const s of [-1, 1]) {
    const z = s < 0 ? z0 : z1;
    m.facets("tyre", fanTris(ring(z, r * 0.86)), [0, 0, s]);
    m.facets("metalGrey", fanTris(ovalOutline(d, h, hub, hub, 12).map((p) => at(p[0], p[1], z + s * 0.012))), [0, 0, s]);
    m.facets("darkGrey", fanTris(ovalOutline(d, h, hub * 0.4, hub * 0.4, 8).map((p) => at(p[0], p[1], z + s * 0.024))), [0, 0, s]);
  }
}

function gear(m: MeshBuilder): void {
  m.scope("nose gear", () => {
    const d = 1.7;
    const r = 0.225;
    const h = r * Math.cos(Math.PI / WHEEL_SIDES);
    wheel(m, d, -0.06, 0.06, r, 0.125);
    rod(m, "metalGrey", at(d - 0.1, 0.95, 0), at(d - 0.03, 0.52, 0), 0.055, 10);
    rod(m, "metalGrey", at(d - 0.03, 0.52, -0.105), at(d - 0.03, 0.52, 0.105), 0.04, 8);
    for (const s of [-1, 1]) {
      rod(m, "metalGrey", at(d - 0.03, 0.53, s * 0.095), at(d, h - 0.03, s * 0.095), 0.026, 8);
      // the bay's long doors, hanging open beside the leg
      m.slab("paint", [at(0.78, 0.8, s * 0.17), at(1.9, 0.76, s * 0.19), at(1.88, 0.5, s * 0.25), at(0.8, 0.55, s * 0.23)], [0, 0, s * 0.022]);
    }
    rod(m, "metalGrey", at(d - 0.75, 0.82, 0), at(d - 0.07, 0.62, 0), 0.03, 6);
    // the open bay, a dark plate just under the keel
    m.slab("well", [at(0.86, 0.74, -0.15), at(1.86, 0.69, -0.15), at(1.86, 0.69, 0.15), at(0.86, 0.74, 0.15)], [0, 0.05, 0]);
  });
  for (const s of [-1, 1]) {
    m.scope(s === STARBOARD ? "right main gear" : "left main gear", () => {
      const d = 9.55;
      const z = s * 1.4;
      const r = 0.28;
      const h = r * Math.cos(Math.PI / WHEEL_SIDES);
      wheel(m, d, z - 0.24, z - 0.075, r, 0.15);
      wheel(m, d, z + 0.075, z + 0.24, r, 0.15);
      rod(m, "metalGrey", at(d, h, z - 0.1), at(d, h, z + 0.1), 0.06, 8);
      // the trailing link: the leg ahead of the axle, the link back to it, the shock absorber behind the leg
      rod(m, "metalGrey", at(d - 0.22, 0.95, z), at(d - 0.27, 0.4, z), 0.06, 10);
      rod(m, "metalGrey", at(d - 0.29, 0.38, z), at(d + 0.02, h, z), 0.05, 8);
      rod(m, "darkGrey", at(d - 0.02, 0.9, z), at(d - 0.03, 0.55, z), 0.05, 8);
      rod(m, "metalGrey", at(d - 0.03, 0.56, z), at(d - 0.06, h + 0.05, z), 0.032, 8);
      rod(m, "metalGrey", at(d - 0.2, 0.78, s * 0.85), at(d - 0.25, 0.6, z), 0.032, 6);
      // the leg's door on the outer side and the open bay in the wing's underside
      m.slab("paint", [at(d - 0.5, 0.86, s * 1.7), at(d + 0.32, 0.86, s * 1.7), at(d + 0.26, 0.36, s * 1.72), at(d - 0.42, 0.36, s * 1.72)], [0, 0, s * 0.025]);
      m.slab("well", [at(d - 0.48, 0.665, s * 1.02), at(d + 0.3, 0.7, s * 1.02), at(d + 0.3, 0.735, s * 1.66), at(d - 0.48, 0.7, s * 1.66)], [0, 0.09, 0]);
    });
  }
}

// --- the aircraft ---------------------------------------------------------------------------------------

function airframe(m: MeshBuilder): void {
  m.scope("fuselage", () => {
    fuselage(m);
    m.scope("wing fairing", () => pod(m, "paint", [
      [6.35, 0.8, 0.68, 0.22], [6.9, 0.94, 0.605, 0.6], [7.5, 1.05, 0.55, 0.85], [8.3, 1.12, 0.53, 0.98], [10.2, 1.14, 0.53, 0.98], [11, 1.13, 0.62, 0.93], [11.9, 1.18, 0.9, 0.68], [12.4, 1.2, 1.04, 0.4],
    ], 0, 24, 2.3));
    m.scope("antennas", () => {
      const blade = (d: number, h0: number, h1: number, len: number): void => {
        const back = 0.14;
        m.slab("paint", [at(d, h0, -0.015), at(d + len, h0, -0.015), at(d + len * 0.8 + back, h1, -0.015), at(d + back, h1, -0.015)], [0, 0, 0.03]);
      };
      blade(7.35, 2.38, 2.7, 0.2);
      blade(5.8, 0.72, 0.43, 0.2);
      m.scope("domes", () => {
        pod(m, "paint", [[5.18, 2.45, 2.36, 0.03], [5.25, 2.49, 2.34, 0.1], [5.4, 2.51, 2.32, 0.12], [5.56, 2.48, 2.34, 0.09], [5.62, 2.45, 2.36, 0.03]], 0, 10, 2);
        pod(m, "beacon", [[4.3, 2.45, 2.36, 0.03], [4.36, 2.49, 2.34, 0.05], [4.44, 2.45, 2.36, 0.03]], 0, 8, 2);
      });
      // the pitot heads and the vane on the nose
      for (const s of [PORT, STARBOARD]) {
        rod(m, "metalGrey", at(1.95, 1.57, s * 0.5), at(1.93, 1.6, s * 0.66), 0.014, 4);
        rod(m, "metalGrey", at(1.96, 1.6, s * 0.65), at(1.74, 1.6, s * 0.65), 0.014, 6);
        rod(m, "metalGrey", at(1.9, 1.13, s * 0.55), at(1.88, 1.1, s * 0.7), 0.016, 4);
        rod(m, "metalGrey", at(1.91, 1.1, s * 0.69), at(1.68, 1.1, s * 0.69), 0.014, 6);
      }
    });
  });
  m.scope("wings", () => {
    for (const s of [PORT, STARBOARD]) m.scope(s === STARBOARD ? "right wing" : "left wing", () => wing(m, s));
  });
  m.scope("engines", () => {
    for (const s of [PORT, STARBOARD]) m.scope(s === STARBOARD ? "right engine" : "left engine", () => engine(m, s));
  });
  m.scope("tail", () => tail(m));
}

export function learjet(): MeshBuilder {
  const m = new MeshBuilder(COLOURS);
  m.part("airframe", [0, 0, 0], () => airframe(m));
  m.part("gear", [0, 0, 0], () => gear(m));
  return m;
}

/** The distant model, from the same tables. */
export function learjetLod(): MeshBuilder {
  const x = (d: number): number => LENGTH / 2 - d;
  const y = (h: number): number => GROUND + h;
  const stations = [...STATIONS].reverse().map((d) => {
    const s = halfSection(d);
    return { a: x(d), sec: [...s.map((p): P2 => [p[0], y(p[1])]), ...s.slice(1, -1).reverse().map((p): P2 => [-p[0], y(p[1])])] };
  });
  const far = (ribs: Rib[]) => ribs.map((r) => ({ s: r.z, lead: x(r.lead), chord: r.chord, thick: r.thick, mid: y(r.h) }));
  // a winglet from afar: a plate, a face each way
  const winglets = (m: MeshBuilder): void => {
    const foot = WING[4]!;
    for (const s of [-1, 1]) {
      for (const o of [-1, 1]) {
        const p = (r: Rib, f: number): Vec3 => at(r.lead + f * r.chord, r.h, s * r.z + o * 0.03);
        lodPolygon(m, "finRed", [p(foot, 0), p(foot, 1), p(WINGLET_TIP, 1), p(WINGLET_TIP, 0)], [0, 0, o]);
      }
    }
  };
  const foil = (h: number, lead: number, trail: number, t: number): [number, number, number, number, number] => [y(h), x(lead), trail - lead, t, 0];
  return airLod({
    palette: COLOURS, axis: "x", fuselage: stations, nose: [x(0), y(1.02), 0], tail: [x(16.3), y(1.94), 0],
    paint: () => "paint", windscreen: { a0: x(3.41), a1: x(2), s: 0.3 }, keep: [x(3.4), x(2)],
    wings: [
      { axis: "z", stations: far([WING[0]!, WING[3]!]), mirror: true, mat: "wingSkin" },
      { axis: "z", stations: far(TAILPLANE), mirror: true, mat: "paint" },
    ],
    fins: [
      { chordAxis: "x", rings: [foil(2.1, 13.3, 16.1, 0.19), foil(2.75, 14.2, 16.42, 0.19), foil(4.31, 15.68, 17.1, 0.14)], bands: [[-1e3, "finRed"]] },
    ],
    parts: [{ draw: winglets }],
    engines: [-1, 1].map((s) => ({ axis: "x", c: [s * ENGINE.z, y(ENGINE.h)], front: x(10.1), back: x(12.9), r: 0.53, cowl: "paint", intake: "darkGrey", nozzle: "darkGrey" })),
  });
}
