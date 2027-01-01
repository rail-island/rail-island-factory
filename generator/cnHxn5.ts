// The China Railways HXN5 (GE ES59ACi, CNR Qishuyan and GE, 2008-2010), HXN5 0433, measured from the
// photographs in assets/cr-hxn5/ (SOURCES.md) through four cameras fitted together (0433 and 0096 from the
// front left, 0272 from the rear left, 0408 from the rear right; most points within 6 px) and the published figures
// 22.295 m over the couplers, 3.119 m wide, 4.775 m high. The cameras give 2 x 6.56 m between the bogie
// centres and 1.8 m between the axles. The ES44AC's published 50 ft 4 in (15.34 m) is NOT followed: with it
// the same photographs make the body 24 m long, and the rear ladder would stand in the last wheel.
//
// Front to back: one full-width Chinese cab, its face raked back above a waist at 3.19 m and its lamps set
// into the sloped brow; the lamp niches open at the corners; the cab's rear edge leaning back over the door
// onto the steps; a narrow hood 1.9 m wide with three tall slatted openings a side; a housing rising to the
// radiator, whose roof is a wide gable: eaves 1.36 m from the middle, a ridge 0.43 m wide at 4.75 m, mesh on
// both slopes. The gable's end stands half a metre behind the hood's, over the rear platform.
// The running gear is in cnHxn5Gear.ts. Metres, +X toward the cab, wheel contact at y = 0.
// See docs/models/china-locos.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { tubeX } from "./cd163.ts";
import { roundRect } from "./czElectricKit.ts";
import { block, extrude, paint, side } from "./dieselParts.ts";
import { US_PALETTE, decalX, decalZ, type Band } from "./usHoodKit.ts";
import { LOD_GLASS, lodBands, type LodShell } from "./lodKit.ts";
import { locoLod, sideWindows, type LocoBox } from "./lodLocos.ts";
import { HXN5_GEAR_PALETTE, HXN5_HALF, HXN5_PIVOT, hxn5Ends, hxn5Trucks, hxn5Underframe } from "./cnHxn5Gear.ts";

// ---------------------------------------------------------------------------
// Measures

export const HXN5_LENGTH = 2 * HXN5_HALF;
/** The lower face, the crease at the waist, the shoulder, the brow's top, where the roof is level. */
const FACE = 10.58;
const CREASE = { x: 10.52, y: 3.19, half: 1.5 };
const SHOULDER = { x: 10.17, y: 4.19, half: 1.19 };
const BROW = { x: 10.07, y: 4.45, half: 0.71 };
const ROOF = { x: 9.72, y: 4.55 };
const CUT = 0.07;
/** The cab's rear wall, and the corners of its side's rear edge, leaning back over the door. */
const WALL = 8.2;
const EDGE = { y: 3.65, x1: 7.6, y1: 4.27, roof: 6.95 };
const CAB_FOOT = 1.6;
/** The walkway's two levels: the higher one from the cab to STEP. */
const DECK1 = 1.72, DECK0 = 1.65, STEP = 1.4;
const SILL_FOOT = 1.39, DECK_HALF = 1.56;
const HOOD = { half: 0.95, top: 4.33, front: 4.42, split: 1.55, r: 0.1 };
const GRILLES: ReadonlyArray<readonly [number, number]> = [[3.98, 4.66], [2.62, 3.32], [1.64, 2.36]];
/** The radiator: the hood's rear end, the gable's, its front; the screens' foot, knee and head; eaves and ridge. */
const RAD = { rear: -10.04, end: -10.56, front: -5.52, foot: 3.12, knee: 3.44, kneeHalf: 1.17, eave0: 3.68, eave1: 4.04, half: 1.363, ridge: 4.775, ridgeHalf: 0.21 };
/** The silver-grey panel: both edges lean, the foot longer than the head. */
const PANEL = { front0: 5.33, front1: 4.66, rear0: -5.3, rear1: -4.5, y1: 3.62 };
const BAND = [2.11, 2.53] as const;

// ---------------------------------------------------------------------------
// Paint

export interface Hxn5Livery {
  /** The value's title (the game's button: 16 characters at most). */
  title: string;
  /** The running number's digits: 5, the class, then the unit. */
  number: string;
  palette: Record<string, MaterialSpec>;
  body: string;
  band: string;
  panel: string;
  roof: string;
  frame: string;
  rails: string;
  railEnds: string;
  letter: string;
  emblem: string;
}

/** CR's dark green (between the samples of 0287, 0272 and 0470), the light grey band, the hood's silver-grey. */
export const HXN5_LIVERIES: Record<string, Hxn5Livery> = {
  orange: {
    title: "CR green", number: "50433",
    palette: {
      cnGreen: paint("#22624f", 0.55), cnSeam: paint("#153f35", 0.7), cnBand: paint("#d2d5d4", 0.5), cnPanel: paint("#c0c7c7", 0.5), cnPanelSeam: paint("#7b8382", 0.7),
      cnRoof: paint("#56625e", 0.7), cnMesh: paint("#25292a", 0.9), cnMeshRib: paint("#3d4344", 0.8),
      cnFrame: paint("#77745f", 0.75), cnRail: paint("#55513f", 0.6),
      cnEmblem: paint("#ecece6", 0.4), lampAmber: paint("#cfa35a", 0.3), cnSticker: paint("#e6e4c6", 0.6),
      cnRib: paint("#3b7566", 0.6), cnNiche: paint("#174639", 0.7), cnStack: paint("#8b7f6b", 0.8),
    },
    body: "cnGreen", band: "cnBand", panel: "cnPanel", roof: "cnRoof", frame: "cnFrame",
    rails: "cnRail", railEnds: "cnYellow", letter: "cnRed", emblem: "cnEmblem",
  },
};

/** The face's paint by height. */
const faceBands = (l: Hxn5Livery): Band[] => [[0, BAND[0], l.body], [BAND[0], BAND[1], l.band], [BAND[1], 9, l.body]];

// ---------------------------------------------------------------------------
// Planar polygons painted by height (as geEs44ac.ts draws its faces)

function project(n: Vec3): (p: Vec3) => [number, number] {
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  if (ax >= ay && ax >= az) return (p) => [p[2], p[1]];
  if (ay >= az) return (p) => [p[0], p[2]];
  return (p) => [p[0], p[1]];
}

function triangulate(pts: readonly Vec3[], n: Vec3): Vec3[] {
  const q = pts.map(project(n));
  let area = 0;
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!, b = q[(i + 1) % q.length]!;
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sgn = area >= 0 ? 1 : -1;
  const idx = q.map((_, i) => i);
  const out: Vec3[] = [];
  const cross = (a: [number, number], b: [number, number], c: [number, number]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (idx.length > 3 && guard++ < 1000) {
    let cut = false;
    for (let k = 0; k < idx.length; k++) {
      const ia = idx[(k + idx.length - 1) % idx.length]!, ib = idx[k]!, ic = idx[(k + 1) % idx.length]!;
      const a = q[ia]!, b = q[ib]!, c = q[ic]!;
      if (sgn * cross(a, b, c) <= 1e-12) continue;
      let inside = false;
      for (const j of idx) {
        if (j === ia || j === ib || j === ic) continue;
        const p = q[j]!;
        if (sgn * cross(a, b, p) >= 0 && sgn * cross(b, c, p) >= 0 && sgn * cross(c, a, p) >= 0) { inside = true; break; }
      }
      if (inside) continue;
      out.push(pts[ia]!, pts[ib]!, pts[ic]!);
      idx.splice(k, 1);
      cut = true;
      break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push(pts[idx[0]!]!, pts[idx[1]!]!, pts[idx[2]!]!);
  return out;
}

function polygon(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  m.facets(mat, triangulate(pts, n), n);
}

function clipY3(poly: readonly Vec3[], lo: number, hi: number): Vec3[] {
  const cut = (pts: readonly Vec3[], keep: (y: number) => boolean, at: number): Vec3[] => {
    const out: Vec3[] = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]!, q = pts[(i + 1) % pts.length]!;
      const kp = keep(p[1]), kq = keep(q[1]);
      if (kp) out.push(p);
      if (kp !== kq) {
        const t = (at - p[1]) / (q[1] - p[1]);
        out.push([p[0] + (q[0] - p[0]) * t, at, p[2] + (q[2] - p[2]) * t]);
      }
    }
    return out;
  };
  return cut(cut(poly, (y) => y >= lo, lo), (y) => y <= hi, hi);
}

function bandAt(bands: readonly Band[], y: number): string {
  for (const b of bands) if (y >= b[0] - 1e-9 && y < b[1] - 1e-9) return b[2];
  return y < bands[0]![0] ? bands[0]![2] : bands[bands.length - 1]![2];
}

/** A planar polygon painted by the bands at each height (split exactly at the band edges). */
function paintedPolygon(m: MeshBuilder, bands: readonly Band[], pts: readonly Vec3[], n: Vec3): void {
  const tris = triangulate(pts, n);
  const cuts = [-Infinity, ...[...new Set(bands.flatMap((b) => [b[0], b[1]]))].sort((a, b) => a - b), Infinity];
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    const ys = t.map((p) => p[1]);
    for (let k = 0; k + 1 < cuts.length; k++) {
      const lo = cuts[k]!, hi = cuts[k + 1]!;
      if (hi <= Math.min(...ys) + 1e-9 || lo >= Math.max(...ys) - 1e-9) continue;
      const piece = clipY3(t, lo, hi);
      if (piece.length < 3) continue;
      const py = piece.map((p) => p[1]);
      const mat = bandAt(bands, (Math.min(...py) + Math.max(...py)) / 2);
      const fan: Vec3[] = [];
      for (let j = 1; j + 1 < piece.length; j++) fan.push(piece[0]!, piece[j]!, piece[j + 1]!);
      m.facets(mat, fan, n);
    }
  }
}

function normalOf(pts: readonly Vec3[]): Vec3 {
  const nv: Vec3 = [0, 0, 0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
    nv[0] += (a[1] - b[1]) * (a[2] + b[2]);
    nv[1] += (a[2] - b[2]) * (a[0] + b[0]);
    nv[2] += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const len = Math.hypot(...nv) || 1;
  return [nv[0] / len, nv[1] / len, nv[2] / len];
}

/** The outward normal of a polygon, flipped to agree with the rough direction `out`. */
function outward(pts: readonly Vec3[], out: Vec3): Vec3 {
  const n = normalOf(pts);
  return n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0 ? n : [-n[0], -n[1], -n[2]];
}

const mz = (p: Vec3, s: number): Vec3 => [p[0], p[1], s * p[2]];
/** Text laid on a plane from its bottom centre o, u along ux, facing n. */
function planeText(m: MeshBuilder, mat: string, text: string, o: Vec3, ux: Vec3, n: Vec3, h: number, w: number, gap: number): void {
  const tw = strokeWidth(text, w, gap);
  const pts = strokeText(text, -tw / 2, 0, h, w, gap, false, h * 0.16).map(([u, v]): Vec3 => [o[0] + ux[0] * u, o[1] + v, o[2] + ux[2] * u]);
  m.facets(mat, pts, n);
}

// ---------------------------------------------------------------------------
// Lettering

type Seg = readonly [number, number, number, number];
/** The red "Hexie" characters as brush strokes in a unit cell (u right, v up). */
const HE: readonly Seg[] = [
  // the grain radical: the top stroke, the cross bar, the stem, the falling strokes; the mouth
  [0.08, 0.85, 0.42, 0.97], [0.0, 0.66, 0.5, 0.7], [0.25, 0.92, 0.25, 0.0], [0.24, 0.64, 0.0, 0.24], [0.28, 0.58, 0.48, 0.4],
  [0.58, 0.74, 0.97, 0.76], [0.6, 0.24, 0.95, 0.24], [0.6, 0.76, 0.6, 0.14], [0.95, 0.76, 0.93, 0.14],
];
const XIE: readonly Seg[] = [
  // the speech radical; the two "bi" halves over "bai"
  [0.08, 0.96, 0.17, 0.84], [0.0, 0.62, 0.18, 0.64], [0.18, 0.64, 0.17, 0.1], [0.17, 0.1, 0.3, 0.26],
  [0.4, 0.98, 0.39, 0.62], [0.4, 0.82, 0.56, 0.86], [0.39, 0.62, 0.58, 0.68], [0.7, 0.99, 0.69, 0.66], [0.69, 0.66, 0.99, 0.64], [0.7, 0.8, 0.93, 0.93],
  [0.68, 0.6, 0.6, 0.48], [0.42, 0.48, 0.92, 0.48], [0.43, 0.05, 0.91, 0.05], [0.43, 0.48, 0.43, 0.0], [0.91, 0.48, 0.91, 0.0], [0.43, 0.27, 0.9, 0.27],
];

/** The two characters from o (the left one's bottom left), h tall and w wide each, along ux on the plane facing n. */
function hexie(m: MeshBuilder, mat: string, o: Vec3, ux: Vec3, n: Vec3, h: number, w: number, pitch: number): void {
  const pts: Vec3[] = [];
  [HE, XIE].forEach((glyph, k) => {
    for (const [u0, v0, u1, v1] of glyph) {
      const ax = k * pitch + u0 * w, ay = v0 * h, bx = k * pitch + u1 * w, by = v1 * h;
      const len = Math.hypot(bx - ax, by - ay) || 1, t = 0.058 * h;
      const du = ((bx - ax) / len) * t, dv = ((by - ay) / len) * t;
      const at = (u: number, v: number): Vec3 => [o[0] + ux[0] * u, o[1] + v, o[2] + ux[2] * u];
      // a brush stroke: heavier where it starts, lighter where it leaves
      const p0 = at(ax - du - dv * 1.15, ay - dv + du * 1.15), p1 = at(ax - du + dv * 1.15, ay - dv - du * 1.15);
      const p2 = at(bx + du + dv * 0.8, by + dv - du * 0.8), p3 = at(bx + du - dv * 0.8, by + dv + du * 0.8);
      pts.push(p0, p1, p2, p0, p2, p3);
    }
  });
  m.facets(mat, pts, n);
}

/** "HX", a small N at its foot, the digits: centred on o. */
function classNumber(m: MeshBuilder, mat: string, digits: string, o: Vec3, ux: Vec3, n: Vec3, h: number, width: number): void {
  // in units of the width: HX 0.25, N 0.07, digits 0.62, the gaps between
  const part = (text: string, u0: number, u1: number, hh: number) => {
    const k = text.length, gap = ((u1 - u0) * width * 0.2) / k, w = ((u1 - u0) * width - gap * (k - 1)) / k;
    planeText(m, mat, text, [o[0] + ux[0] * ((u0 + u1) / 2 - 0.5) * width, o[1], o[2] + ux[2] * ((u0 + u1) / 2 - 0.5) * width], ux, n, hh, w, gap);
  };
  part("HX", 0, 0.25, h);
  part("N", 0.27, 0.34, h * 0.5);
  part(digits, 0.36, 1, h);
}

/** The CR emblem: a ring with a knob at its top, open at the foot, where a rail stands in section. r is the ring's radius. */
function emblem(m: MeshBuilder, mat: string, c: Vec3, ux: Vec3, n: Vec3, r: number): void {
  const at = (u: number, v: number): Vec3 => [c[0] + ux[0] * u * r, c[1] + v * r, c[2] + ux[2] * u * r];
  const pts: Vec3[] = [];
  const N = 18, inner = 0.76, open = 0.72;
  const poly = (q: Ring): void => { for (let i = 1; i + 1 < q.length; i++) pts.push(at(...q[0]!), at(...q[i]!), at(...q[i + 1]!)); };
  for (let i = 0; i < N; i++) {
    const a0 = -Math.PI / 2 + open + ((2 * Math.PI - 2 * open) * i) / N, a1 = -Math.PI / 2 + open + ((2 * Math.PI - 2 * open) * (i + 1)) / N;
    poly([[Math.cos(a0), Math.sin(a0)], [Math.cos(a1), Math.sin(a1)], [inner * Math.cos(a1), inner * Math.sin(a1)], [inner * Math.cos(a0), inner * Math.sin(a0)]]);
  }
  poly([[0.24, 0.98], [0.17, 1.17], [-0.17, 1.17], [-0.24, 0.98]]);
  // the rail: a deep rounded head, the web widening into the foot
  poly([[-0.36, 0.06], [-0.15, -0.06], [0.15, -0.06], [0.36, 0.06], [0.36, 0.24], [0.27, 0.34], [-0.27, 0.34], [-0.36, 0.24]]);
  poly([[-0.11, -0.06], [-0.11, -0.82], [0.11, -0.82], [0.11, -0.06]]);
  poly([[-0.11, -0.82], [-0.62, -1.02], [-0.62, -1.16], [0.62, -1.16], [0.62, -1.02], [0.11, -0.82]]);
  m.facets(mat, pts, n);
}

// ---------------------------------------------------------------------------
// The design

export function buildHxn5(l: Hxn5Livery): MeshBuilder {
  const m = new MeshBuilder({ ...US_PALETTE, ...HXN5_GEAR_PALETTE, ...l.palette });
  m.scope("frame", () => frame(m, l));
  m.scope("ends", () => hxn5Ends(m));
  m.scope("hood", () => hood(m, l));
  m.scope("radiator", () => radiator(m, l));
  m.scope("cab", () => cab(m, l));
  m.scope("walkways", () => walkways(m, l));
  m.scope("trucks", () => hxn5Trucks(m));
  m.scope("underframe", () => hxn5Underframe(m));
  m.scope("markings", () => markings(m, l));
  return m;
}

/** The distant model (docs/models/lod.md): the raked cab, the hood with its panel, the gabled radiator, frame, tank and trucks. */
export function buildHxn5Lod(l: Hxn5Livery, budget = 100): MeshBuilder {
  const green: Band[] = [[0, 9, l.body]];
  const face = faceBands(l);
  const hoodShell: LodShell = {
    y0: DECK0, xc: (RAD.front + WALL) / 2, tip: [[DECK0, (WALL - RAD.front) / 2], [HOOD.front, (WALL - RAD.front) / 2]],
    hw: [[DECK0, HOOD.half], [HOOD.front, HOOD.half]], side: lodBands([[0, PANEL.y1, l.panel], [PANEL.y1, 9, l.body]], DECK0, HOOD.front), roof: l.roof, ends: [],
  };
  const radiatorFoot: LodShell = {
    y0: DECK0, xc: (RAD.rear + RAD.front) / 2, tip: [[DECK0, (RAD.front - RAD.rear) / 2], [RAD.eave0, (RAD.front - RAD.rear) / 2]],
    hw: [[DECK0, 1.02], [RAD.eave0, 1.02]], side: lodBands([[0, 9, "cnMesh"]], DECK0, RAD.eave0), end: lodBands(green, DECK0, RAD.eave0), roof: l.body, ends: [-1],
  };
  const gable: LodShell = {
    y0: RAD.eave0, xc: (RAD.end + RAD.front) / 2, tip: [[RAD.eave0, (RAD.front - RAD.end) / 2], [RAD.ridge, (RAD.front - RAD.end) / 2]],
    hw: [[RAD.eave0, RAD.half], [RAD.eave1, RAD.half], [RAD.ridge, RAD.ridgeHalf]],
    side: [[RAD.eave0, RAD.eave1, l.body], [RAD.eave1, RAD.ridge, "cnMesh"]], end: lodBands(green, RAD.eave0, RAD.ridge), roof: "cnMesh", ends: [-1, 1],
  };
  const cabShell: LodShell = {
    y0: CAB_FOOT, hw: [[CAB_FOOT, CREASE.half], [CREASE.y, CREASE.half], [SHOULDER.y, SHOULDER.half], [ROOF.y, BROW.half]],
    front: { tip: [[CAB_FOOT, FACE], [CREASE.y, CREASE.x], [SHOULDER.y, SHOULDER.x], [ROOF.y, BROW.x]], paint: lodBands(face, CAB_FOOT, ROOF.y) },
    rear: { tip: [[CAB_FOOT, WALL], [ROOF.y, WALL]] },
    side: lodBands(green, CAB_FOOT, ROOF.y), end: lodBands(green, CAB_FOOT, ROOF.y),
    roof: l.roof,
    endWindows: [-1, 1].map((sd) => ({ u: sd > 0 ? [0.18, 1.14] as const : [-1.14, -0.18] as const, y: [3.36, 4.1] as const, mat: LOD_GLASS, ends: [1] })),
    sideWindows: sideWindows([{ u: [8.78, 9.95], y: [3.44, 4.06] }]),
  };
  const boxes: LocoBox[] = [
    { name: "frame", mat: l.frame, x: [-10.5, 10.5], y: [SILL_FOOT, DECK0], w: DECK_HALF },
    { name: "fuel tank", mat: "gearLight", x: [-2.7, 3.3], y: [0.45, SILL_FOOT], w: 1.4, top: false, optional: 35 },
    { name: "pilot", mat: "pilot", x: [10.15, 10.55], y: [0.15, CAB_FOOT], w: 1.46, top: false, optional: 30 },
    { name: "rear pilot", mat: "pilot", x: [-10.56, -10.2], y: [0.15, SILL_FOOT], w: 1.5, top: false, optional: 30 },
  ];
  return locoLod({
    palette: { ...US_PALETTE, ...HXN5_GEAR_PALETTE, ...l.palette },
    shells: [hoodShell, radiatorFoot, gable, cabShell],
    boxes,
    gear: [-1, 1].map((e) => ({ xc: e * HXN5_PIVOT, half: 2.75, top: 1.0 })),
  }, budget);
}

/** A convex ring (x, y) on the plane z = s * zw. */
function sideFace(m: MeshBuilder, mat: string, s: number, zw: number, q: Ring): void {
  polygon(m, mat, q.map(([x, y]): Vec3 => [x, y, s * zw]), [0, 0, s]);
}

function frame(m: MeshBuilder, l: Hxn5Livery): void {
  const box = (x0: number, x1: number, y1: number): void => {
    const sec: Ring = [[-DECK_HALF, SILL_FOOT], [DECK_HALF, SILL_FOOT], [DECK_HALF, y1], [-DECK_HALF, y1]];
    m.sweep(l.frame, "x", sec, x0, sec, x1);
    block(m, "walk", x0 + 0.02, x1 - 0.02, y1, y1 + 0.006, -DECK_HALF + 0.03, DECK_HALF - 0.03);
  };
  m.scope("deck", () => {
    box(-10.5, STEP, DECK0);
    box(STEP, 10.45, DECK1);
  });
  m.scope("brackets", () => {
    for (const s of [-1, 1]) {
      // the jacking pads standing down over each bogie, each on its stop
      for (const [a, b] of [[7.27, 7.85], [-8.05, -7.35]] as const) {
        block(m, l.frame, a, b, 1.15, SILL_FOOT + 0.01, ...side(s, 1.36, DECK_HALF - 0.005));
        block(m, "gear", (a + b) / 2 - 0.1, (a + b) / 2 + 0.1, 1.03, 1.15, ...side(s, 1.38, 1.52));
      }
      // white stencils and reflectors along the sill
      const zz = s * (DECK_HALF + 0.004);
      for (const [x, y, w, h] of [[10.1, 1.49, 0.13, 0.1], [9.5, 1.5, 0.14, 0.1], [9.0, 1.5, 0.14, 0.08], [8.5, 1.48, 0.1, 0.14], [8.05, 1.47, 0.17, 0.14], [1.05, 1.5, 0.22, 0.14], [-1.1, 1.5, 0.26, 0.14], [-5.9, 1.5, 0.14, 0.12], [-8.5, 1.5, 0.12, 0.12]] as const)
        decalZ(m, "cnSticker", zz, s, x - w / 2, x + w / 2, y - h / 2, y + h / 2);
      // the opening over each ladder
      for (const [a, b] of [[5.8, 6.22], [-10.2, -9.74]] as const) decalZ(m, "black", zz, s, a, b, SILL_FOOT + 0.01, 1.58);
    }
  });
  m.scope("ladders", () => {
    for (const s of [-1, 1])
      for (const [a, b, foot] of [[5.72, 6.3, 0.34], [-10.28, -9.66, 0.34]] as const) {
        for (const x of [a, b]) block(m, l.frame, x - 0.03, x + 0.03, foot, SILL_FOOT, ...side(s, 1.4, 1.54));
        for (let i = 0; i < 4; i++) {
          const y = foot + 0.05 + i * 0.27;
          block(m, l.railEnds, a + 0.03, b - 0.03, y, y + 0.04, ...side(s, 1.34, 1.53));
        }
      }
  });
}

/** The hood from the cab to the radiator. */
function hood(m: MeshBuilder, l: Hxn5Livery): void {
  const h = HOOD.half, r = HOOD.r;
  const x0 = RAD.front;
  m.scope("shell", () => {
    for (const s of [-1, 1]) {
      // the green above and ahead of the panel, the panel itself flush in the wall
      const B = DECK0;
      sideFace(m, l.panel, s, h, [[PANEL.rear0, B], [PANEL.front0, B], [PANEL.front1, PANEL.y1], [PANEL.rear1, PANEL.y1]]);
      sideFace(m, l.body, s, h, [[PANEL.front0, B], [WALL, B], [WALL, PANEL.y1], [PANEL.front1, PANEL.y1]]);
      sideFace(m, l.body, s, h, [[x0, B], [PANEL.rear0, B], [PANEL.rear1, PANEL.y1], [x0, PANEL.y1]]);
      sideFace(m, l.body, s, h, [[x0, PANEL.y1], [HOOD.split, PANEL.y1], [HOOD.split, HOOD.top - r], [x0, HOOD.top - r]]);
      sideFace(m, l.body, s, h, [[HOOD.split, PANEL.y1], [WALL, PANEL.y1], [WALL, HOOD.front - r], [HOOD.split, HOOD.front - r]]);
      for (const [a, b, t] of [[x0, HOOD.split, HOOD.top], [HOOD.split, WALL, HOOD.front]] as const) {
        const q: Vec3[] = [[a, t - r, s * h], [b, t - r, s * h], [b, t, s * (h - r)], [a, t, s * (h - r)]];
        polygon(m, l.body, q, [0, Math.SQRT1_2, s * Math.SQRT1_2]);
      }
    }
    for (const [a, b, t] of [[x0, HOOD.split, HOOD.top], [HOOD.split, WALL, HOOD.front]] as const) polygon(m, l.roof, [[a, t, -(h - r)], [b, t, -(h - r)], [b, t, h - r], [a, t, h - r]], [0, 1, 0]);
    polygon(m, l.body, [[HOOD.split, HOOD.top - r, -h], [HOOD.split, HOOD.front - r, -h], [HOOD.split, HOOD.front, -(h - r)], [HOOD.split, HOOD.front, h - r], [HOOD.split, HOOD.front - r, h], [HOOD.split, HOOD.top - r, h], [HOOD.split, HOOD.top, h - r], [HOOD.split, HOOD.top, -(h - r)]], [-1, 0, 0]);
  });
  m.scope("intake openings", () => {
    for (const s of [-1, 1])
      for (const [a, b] of GRILLES) {
        // a raised frame round a black opening, deep slats across it, two posts behind
        const zz = s * (h + 0.004);
        decalZ(m, "black", zz, s, a, b, 3.68, 4.27);
        for (const [x, y, w, v] of [[a - 0.03, 3.65, 0.05, 0.65], [b - 0.02, 3.65, 0.05, 0.65], [a, 3.65, b - a, 0.04], [a, 4.26, b - a, 0.04]] as const) block(m, l.body, x, x + w, y, y + v, ...side(s, h, h + 0.035));
        for (let i = 0; i < 5; i++) {
          const y = 3.72 + i * 0.112;
          m.slab("louvre", [[a + 0.02, y, s * (h + 0.03)], [b - 0.02, y, s * (h + 0.03)], [b - 0.02, y + 0.055, s * (h + 0.008)], [a + 0.02, y + 0.055, s * (h + 0.008)]], [0, -0.014, 0]);
        }
      }
  });
  m.scope("electrical cabinet window", () => {
    for (const s of [-1, 1]) {
      // a small one on the left, a wide one on the right (0272 and 0408)
      const [a, b] = s < 0 ? [6.27, 6.76] : [4.9, 6.1];
      decalZ(m, "cnSeam", s * (h + 0.004), s, a - 0.04, b + 0.04, 3.63, 4.24);
      decalZ(m, "cnMesh", s * (h + 0.008), s, a, b, 3.67, 4.2);
    }
  });
  m.scope("doors", () => {
    for (const s of [-1, 1]) {
      const zz = s * (h + 0.005);
      const seam = (x: number, y0: number, y1: number, w = 0.011) => {
        // split where the panel's leaning edges and its head cross it
        const green = (y: number): boolean => y > PANEL.y1 || x > PANEL.front0 + ((PANEL.front1 - PANEL.front0) * (y - DECK0)) / (PANEL.y1 - DECK0) || x < PANEL.rear0 + ((PANEL.rear1 - PANEL.rear0) * (y - DECK0)) / (PANEL.y1 - DECK0);
        const ye = x > PANEL.front1 ? DECK0 + ((PANEL.front0 - x) / (PANEL.front0 - PANEL.front1)) * (PANEL.y1 - DECK0) : x < PANEL.rear1 ? DECK0 + ((x - PANEL.rear0) / (PANEL.rear1 - PANEL.rear0)) * (PANEL.y1 - DECK0) : PANEL.y1;
        const cuts = [y0, ...(ye > y0 && ye < y1 ? [ye] : []), y1];
        for (let i = 0; i + 1 < cuts.length; i++) decalZ(m, green((cuts[i]! + cuts[i + 1]!) / 2) ? "cnSeam" : "cnPanelSeam", zz, s, x - w, x + w, cuts[i]!, cuts[i + 1]!);
      };
      // the engine's tall doors: pairs, from the sill to the roof, behind the openings; shorter ones under them
      for (const x of [1.2, 0.62, 0.04, -0.55, -1.13, -1.72, -2.3, -2.88, -3.46, -4.04, -4.62]) seam(x, 1.78, 4.14);
      seam(1.5, 1.75, 4.28, 0.018);
      for (const x of [2.2, 2.9, 3.6, 4.0]) seam(x, 1.82, 3.5);
      seam(4.1, 1.82, 3.62, 0.016);
      for (const x of [4.95, 6.1, 7.3]) seam(x, 1.82, 3.5);
      decalZ(m, "cnPanelSeam", zz, s, 1.55, 4.08, 3.535, 3.555);
      decalZ(m, "cnSeam", zz, s, 4.72, 6.85, 3.1, 3.125);
      decalZ(m, "cnPanelSeam", zz, s, 4.14, 4.7, 3.1, 3.125);
      // latches: dark pulls in two rows, hinge tags at the head
      for (const x of [0.33, -0.84, -2.01, -3.17, 2.55, 3.25]) {
        for (const y of [1.98, 3.3]) decalZ(m, "gearDark", s * (h + 0.009), s, x - 0.02, x + 0.02, y, y + 0.15);
      }
      for (const x of [4.55, 5.5, 6.6]) for (const y of [2.0, 2.85]) decalZ(m, "gearDark", s * (h + 0.009), s, x - 0.02, x + 0.02, y, y + 0.12);
      for (const x of [0.9, -0.25, -1.45, -2.6]) decalZ(m, "cnSticker", zz, s, x, x + 0.09, 3.36, 3.47);
      // a low two-leaf door with a frame near the panel's rear end, the trunking along the hood's foot
      for (const [a, b, c, d] of [[-4.25, -3.2, 2.74, 2.78], [-3.24, -3.2, 1.9, 2.74], [-3.7, -3.67, 1.9, 2.74]] as const) block(m, "cnPanelSeam", a, b, c, d, ...side(s, h, h + 0.03));
      block(m, l.panel, -4.2, 1.3, DECK0 + 0.006, 1.76, ...side(s, h, h + 0.07));
      for (const x of [4.35, 4.75]) decalZ(m, "cnPanelSeam", zz, s, x - 0.11, x + 0.11, 2.2, 2.62);
    }
  });
  m.scope("horn", () => {
    block(m, "gearDark", -0.16, 0.16, HOOD.top, HOOD.top + 0.08, -0.42, 0.42);
    for (const z of [-0.28, 0.0, 0.28]) {
      const a = ngon(10, 0.07, 0, z, 4.5), b = ngon(10, 0.115, 0, z, 4.5);
      m.sweep("gearDark", "x", b, -0.3, a, -0.06);
      m.sweep("gearDark", "x", a, 0.06, b, 0.3);
      m.sweep("gearDark", "x", a, -0.06, a, 0.06, false);
      decalX(m, "black", 0.304, 1, z - 0.06, z + 0.06, 4.44, 4.56);
      decalX(m, "black", -0.304, -1, z - 0.06, z + 0.06, 4.44, 4.56);
    }
  });
  m.scope("exhaust housing", () => {
    // the long flat box over the engine with its lifting eyes, the stack's slot in its lid
    block(m, "cnStack", -3.5, -1.75, HOOD.top - 0.01, 4.56, -0.5, 0.5);
    block(m, "gearDark", -3.56, -1.69, 4.52, 4.545, -0.55, 0.55);
    m.scope("stack", () => {
      block(m, "exhaust", -3.02, -2.2, 4.56, 4.66, -0.26, 0.26);
      decalY(m, "black", 4.664, -2.94, -2.28, -0.19, 0.19);
    });
    m.emit("smoke", [-2.61, 4.66, 0], 0.2);
    for (const x of [-3.38, -1.87]) for (const z of [-0.42, 0.42]) m.rod("gearDark", [x, 4.55, z], [x, 4.64, z], 0.03, 5);
  });
  m.scope("roof rails", () => {
    for (const s of [-1, 1]) block(m, "gearDark", 1.75, 7.0, HOOD.front - 0.001, HOOD.front + 0.03, ...side(s, 0.56, 0.62));
    block(m, "cnMesh", 2.0, 4.6, HOOD.front, HOOD.front + 0.025, -0.5, 0.5);
  });
}

/** A flat rectangle facing up. */
function decalY(m: MeshBuilder, mat: string, y: number, x0: number, x1: number, z0: number, z1: number): void {
  m.facets(mat, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z0], [x1, y, z1], [x0, y, z1]], [0, 1, 0]);
}

/** The radiator: the housing rising to it, the screened room flaring out, the wide gable over both. */
function radiator(m: MeshBuilder, l: Hxn5Livery): void {
  const h = HOOD.half, R = RAD;
  m.scope("front housing", () => {
    // from the hood's roof up to just under the ridge, black with soot
    const low: Ring = [[-0.9, HOOD.top - 0.06], [0.9, HOOD.top - 0.06], [0.62, HOOD.top + 0.1], [-0.62, HOOD.top + 0.1]];
    const high: Ring = [[-1.02, HOOD.top - 0.06], [1.02, HOOD.top - 0.06], [0.3, 4.69], [-0.3, 4.69]];
    m.sweep("cnMesh", "x", high, R.front - 0.01, high, -4.75);
    m.sweep("cnMesh", "x", high, -4.75, low, -3.72);
  });
  m.scope("room", () => {
    for (const s of [-1, 1]) {
      sideFace(m, l.body, s, h, [[R.rear, DECK0], [R.front, DECK0], [R.front, R.foot], [R.rear, R.foot]]);
      const slope: Vec3[] = [[R.rear, R.foot, s * h], [R.front, R.foot, s * h], [R.front, R.knee, s * R.kneeHalf], [R.rear, R.knee, s * R.kneeHalf]];
      polygon(m, l.body, slope, outward(slope, [0, -1, s]));
      sideFace(m, l.body, s, R.kneeHalf, [[R.rear, R.knee], [R.front, R.knee], [R.front, R.eave0], [R.rear, R.eave0]]);
    }
    const end: Ring = [[h, DECK0], [h, R.foot], [R.kneeHalf, R.knee], [R.kneeHalf, R.eave0], [-R.kneeHalf, R.eave0], [-R.kneeHalf, R.knee], [-h, R.foot], [-h, DECK0]];
    polygon(m, l.body, end.map(([z, y]): Vec3 => [R.rear, y, z]), [-1, 0, 0]);
    for (const s of [-1, 1]) polygon(m, l.body, ([[h, R.foot], [R.kneeHalf, R.knee], [R.kneeHalf, R.eave0], [h, R.eave0]] as Ring).map(([z, y]): Vec3 => [R.front, y, s * z]), [1, 0, 0]);
  });
  m.scope("gable", () => {
    const sec: Ring = [[-R.half, R.eave0], [R.half, R.eave0], [R.half, R.eave1], [R.ridgeHalf, R.ridge - 0.03], [-R.ridgeHalf, R.ridge - 0.03], [-R.half, R.eave1]];
    m.sweep(l.body, "x", sec, R.end, sec, R.front);
  });
  m.scope("roof mesh", () => {
    // two mesh panels a side in raised frames from the ridge to a ledge above the eave
    const dz = R.half - R.ridgeHalf, dy = R.eave1 - (R.ridge - 0.03);
    const len = Math.hypot(dz, dy);
    for (const s of [-1, 1]) {
      const nv: Vec3 = [0, dz / len, (-s * dy) / len];
      const at = (x: number, t: number, d: number): Vec3 => [x, R.ridge - 0.03 + dy * t + nv[1] * d, s * (R.ridgeHalf + dz * t) + nv[2] * d];
      const quad = (mat: string, a: number, b: number, t0: number, t1: number, d: number, depth: number) => m.slab(mat, [at(a, t0, d), at(b, t0, d), at(b, t1, d), at(a, t1, d)], [0, -nv[1] * depth, -nv[2] * depth]);
      for (const [a, b] of [[R.end + 0.14, -8.08], [-8.02, R.front - 0.06]] as const) {
        quad("cnMesh", a, b, 0.0, 0.84, 0.035, 0.034);
        for (const t of [0.005, 0.8]) quad("cnMeshRib", a, b, t, t + 0.035, 0.05, 0.014);
        for (const x of [a, b - 0.05]) quad("cnMeshRib", x, x + 0.05, 0.045, 0.795, 0.05, 0.014);
        for (let i = 1; i < 4; i++) { const x = a + ((b - a) * i) / 4; quad("cnMeshRib", x - 0.012, x + 0.012, 0.045, 0.795, 0.044, 0.008); }
        quad("gearDark", a, b, 0.86, 0.915, 0.05, 0.049);
      }
    }
    block(m, "cnMesh", R.end + 0.14, R.front - 0.06, R.ridge - 0.04, R.ridge, -R.ridgeHalf, R.ridgeHalf);
  });
  m.scope("screens", () => {
    // three rows: tall doors in frames below, the leaning row, the upright row under the eave
    const cols: ReadonlyArray<readonly [number, number]> = [[-6.27, -5.6], [-7.06, -6.36], [-7.82, -7.15], [-8.58, -7.91], [-9.36, -8.67], [-9.97, -9.45]];
    const sl = Math.hypot(R.kneeHalf - h, R.knee - R.foot), ny = -(R.kneeHalf - h) / sl, nz = (R.knee - R.foot) / sl;
    for (const s of [-1, 1]) {
      const zz = s * (h + 0.005);
      cols.forEach(([a, b], i) => {
        // the door with the step-up grab stands between two screens
        const y1 = i === 3 ? 2.84 : 3.03;
        for (const [y0, yt] of [[1.78, 2.33], [2.39, y1]] as const) decalZ(m, "cnMesh", zz, s, a, b, y0, yt);
        decalZ(m, "cnRib", zz, s, b + 0.03, b + 0.05, 1.72, 3.08);
      });
      const at = (x: number, t: number, d: number): Vec3 => [x, R.foot + (R.knee - R.foot) * t + ny * d, s * (h + (R.kneeHalf - h) * t + nz * d)];
      const n: Vec3 = [0, ny, s * nz];
      for (let i = 0; i < 4; i++) {
        const a = -9.94 + i * 1.07, b = a + 1.0;
        polygon(m, "cnMesh", [at(a, 0.08, 0.005), at(b, 0.08, 0.005), at(b, 0.93, 0.005), at(a, 0.93, 0.005)], n);
        decalZ(m, "cnMesh", s * (R.kneeHalf + 0.005), s, a, b, R.knee + 0.03, R.eave0 - 0.03);
      }
      block(m, l.body, R.rear + 0.05, R.front - 0.05, R.knee - 0.018, R.knee + 0.018, ...side(s, R.kneeHalf - 0.01, R.kneeHalf + 0.025));
      decalZ(m, "cnMesh", zz, s, -5.5, -5.0, 2.74, 3.26);
      // the corrugated pipe in front of the doors, the box beside it, a small screen on the panel's edge
      for (let y = 1.74; y < 2.72; y += 0.065) decalZ(m, "cnRib", s * (h + 0.085), s, -7.52, -7.3, y, y + 0.034);
      block(m, "cnSeam", -7.53, -7.29, 1.72, 2.72, ...side(s, h + 0.005, h + 0.08));
      block(m, l.body, -6.95, -6.55, DECK0 + 0.006, 2.08, ...side(s, h + 0.005, h + 0.2));
      decalZ(m, "cnSticker", zz + s * 0.004, s, -8.645, -8.6, 2.86, 3.04);
    }
  });
  m.scope("gable end", () => {
    const x = R.end;
    // two pressed panels, their faces folded to a low peak
    for (const s of [-1, 1]) {
      const [a, b] = [0.09, 1.27], y0 = 3.74, y1 = 4.1;
      const foot = x - 0.004, peak: Vec3 = [x - 0.06, 3.93, s * 0.9];
      const ring: Vec3[] = [[foot, y0, s * a], [foot, y0, s * b], [foot, y1, s * b], [foot, y1, s * a]];
      for (let i = 0; i < 4; i++) { const t = [ring[i]!, ring[(i + 1) % 4]!, peak]; m.facets(l.body, t, outward(t, [-1, 0, 0])); }
    }
    m.scope("lamps", () => {
      // four headlights in one shallow box
      block(m, "cnSeam", x - 0.07, x + 0.002, 4.19, 4.49, -0.57, 0.57);
      for (const z of [-0.41, -0.137, 0.137, 0.41]) {
        extrude(m, "steel", "x", ngon(12, 0.128, 0, z, 4.34), [x - 0.1, x - 0.07]);
        extrude(m, "lampHead", "x", ngon(10, 0.1, 0, z, 4.34), [x - 0.112, x - 0.1]);
      }
    });
  });
  m.scope("rear wall", () => {
    const x = R.rear;
    for (const z of [-0.565, 0.565]) {
      extrude(m, "steel", "x", ngon(12, 0.12, 0, z, 3.37), [x - 0.045, x - 0.002]);
      extrude(m, "lampHead", "x", ngon(10, 0.092, 0, z, 3.37), [x - 0.055, x - 0.045]);
      extrude(m, "steel", "x", ngon(10, 0.07, 0, z + Math.sign(z) * 0.215, 3.37), [x - 0.035, x - 0.002]);
      extrude(m, "lampAmber", "x", ngon(10, 0.05, 0, z + Math.sign(z) * 0.215, 3.37), [x - 0.043, x - 0.035]);
    }
    for (const s of [-1, 1]) {
      // a flap door above, the sand box's recess below with its lid
      for (const [z0, z1, y0, y1] of [[0.08, 0.82, 3.0, 3.016], [0.08, 0.82, 2.62, 2.636], [0.08, 0.096, 2.636, 3.0], [0.804, 0.82, 2.636, 3.0]] as const) decalX(m, "cnSeam", x - 0.004, -1, ...side(s, z0, z1), y0, y1);
      decalX(m, "black", x - 0.004, -1, ...side(s, 0.37, 0.7), 2.22, 2.57);
      extrude(m, l.body, "x", ngon(8, 0.12, 0, s * 0.535, 2.4), [x - 0.05, x - 0.005]);
      decalX(m, "cnSeam", x - 0.004, -1, ...side(s, 0.38, 0.69), 1.94, 1.955);
    }
  });
}

function cab(m: MeshBuilder, l: Hxn5Livery): void {
  const face = faceBands(l), c = CUT, H = CREASE.half;
  const N = { z: 0.66, y0: 2.8, y1: 3.13, depth: 0.13 };
  const all = (pts: readonly Vec3[], s: number) => pts.map((p) => mz(p, s));
  m.scope("shell", () => {
    // the upright face: below the lamp niches full width, between them the middle, the lip over them
    const front = (za: number, zb: number, y0: number, y1: number) => paintedPolygon(m, face, [[FACE, y0, za], [FACE, y0, zb], [FACE, y1, zb], [FACE, y1, za]], [1, 0, 0]);
    front(-(H - c), H - c, CAB_FOOT, N.y0);
    front(-N.z, N.z, N.y0, N.y1);
    const fold: Vec3[] = [[FACE, N.y1, -(H - c)], [FACE, N.y1, H - c], [CREASE.x, CREASE.y, H - c], [CREASE.x, CREASE.y, -(H - c)]];
    polygon(m, l.body, fold, outward(fold, [1, 0.3, 0]));
    const xb = FACE - N.depth;
    for (const s of [-1, 1]) {
      // the niche, open at the cab's corner: its back, its inner cheek, the sloped floor, the ceiling
      const back: Vec3[] = all([[xb, N.y0 + 0.05, N.z], [xb, N.y0 + 0.05, H], [xb, N.y1, H], [xb, N.y1, N.z]], s);
      polygon(m, "cnNiche", back, [1, 0, 0]);
      polygon(m, "cnNiche", all([[xb, N.y0 + 0.05, N.z], [FACE, N.y0, N.z], [FACE, N.y1, N.z], [xb, N.y1, N.z]], s), [0, 0, s]);
      const floor = all([[xb, N.y0 + 0.05, N.z], [FACE, N.y0, N.z], [FACE, N.y0, H - c], [FACE - c, N.y0, H], [xb, N.y0, H], [xb, N.y0 + 0.05, H]], s);
      for (const t of [[0, 1, 2], [0, 2, 3], [0, 3, 5]]) { const q = t.map((i) => floor[i]!); m.facets("cnNiche", q, outward(q, [0, 1, 0])); }
      m.facets("cnNiche", [floor[3]!, floor[4]!, floor[5]!], [0, 0, s]);
      polygon(m, "cnNiche", all([[xb, N.y1, N.z], [FACE, N.y1, N.z], [FACE, N.y1, H - c], [FACE - c, N.y1, H], [xb, N.y1, H]], s), [0, -1, 0]);
      // the corner's cut, below and above the niche
      const cut = (y0: number, y1: number) => { const q = all([[FACE, y0, H - c], [FACE - c, y0, H], [FACE - c, y1, H], [FACE, y1, H - c]], s); paintedPolygon(m, face, q, outward(q, [1, 0, s])); };
      cut(CAB_FOOT, N.y0);
      const lip = all([[FACE, N.y1, H - c], [FACE - c, N.y1, H], [CREASE.x - c, CREASE.y, H], [CREASE.x, CREASE.y, H - c]], s);
      polygon(m, l.body, lip, outward(lip, [1, 0, s]));
      // the side: upright to the waist, its band, the opening of the niche
      const w = (q: Ring, mat = l.body) => sideFace(m, mat, s, H, q);
      const [b0, b1] = BAND;
      w([[WALL, CAB_FOOT], [FACE - c, CAB_FOOT], [FACE - c, b0], [WALL, b0]]);
      w([[WALL, b0], [9.97, b0], [10.13, b1], [WALL, b1]]);
      w([[9.97, b0], [FACE - c, b0], [FACE - c, b1], [10.13, b1]], l.band);
      w([[WALL, b1], [FACE - c, b1], [FACE - c, N.y0], [WALL, N.y0]]);
      w([[WALL, N.y0], [xb, N.y0], [xb, N.y1], [WALL, N.y1]]);
      w([[WALL, N.y1], [FACE - c, N.y1], [CREASE.x - c, CREASE.y], [WALL, CREASE.y]]);
      w([[WALL, CREASE.y], [8.72, CREASE.y], [WALL, EDGE.y]]);
      // the leaning side above, its rear part turning out to the upright edge
      const S = SHOULDER;
      const lean: Vec3[] = all([[CREASE.x - c, CREASE.y, H], [8.72, CREASE.y, H], [8.72, S.y, S.half], [S.x - c, S.y, S.half]], s);
      polygon(m, l.body, lean, outward(lean, [0, 0.3, s]));
      const t1 = all([[8.72, CREASE.y, H], [WALL, EDGE.y, H], [8.72, S.y, S.half]], s), t2 = all([[WALL, EDGE.y, H], [WALL, S.y, S.half], [8.72, S.y, S.half]], s);
      for (const t of [t1, t2]) m.facets(l.body, t, outward(t, [0, 0.2, s]));
      // the raked corner and the brow's
      const rake = all([[CREASE.x, CREASE.y, H - c], [CREASE.x - c, CREASE.y, H], [S.x - c, S.y, S.half], [S.x, S.y, S.half - c]], s);
      polygon(m, l.body, rake, outward(rake, [1, 0.2, s]));
      const cheek = all([[S.x, S.y, S.half - c], [S.x - c, S.y, S.half], [BROW.x - c, BROW.y, BROW.half]], s);
      m.facets(l.body, cheek, outward(cheek, [1, 1, s]));
      // the roof's wide chamfer
      const ch1 = all([[S.x - c, S.y, S.half], [WALL, S.y, S.half], [WALL, ROOF.y, BROW.half], [ROOF.x, ROOF.y, BROW.half], [BROW.x - c, BROW.y, BROW.half]], s);
      for (const t of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) { const q = t.map((i) => ch1[i]!); m.facets(l.roof, q, outward(q, [0, 1, s])); }
    }
    const S = SHOULDER;
    const screen: Vec3[] = [[CREASE.x, CREASE.y, -(H - c)], [CREASE.x, CREASE.y, H - c], [S.x, S.y, S.half - c], [S.x, S.y, -(S.half - c)]];
    polygon(m, l.body, screen, outward(screen, [1, 0.3, 0]));
    const brow: Vec3[] = [[S.x, S.y, -(S.half - c)], [S.x, S.y, S.half - c], [BROW.x - c, BROW.y, BROW.half], [BROW.x - c, BROW.y, -BROW.half]];
    polygon(m, l.body, brow, outward(brow, [1, 0.3, 0]));
    const slope: Vec3[] = [[BROW.x - c, BROW.y, -BROW.half], [BROW.x - c, BROW.y, BROW.half], [ROOF.x, ROOF.y, BROW.half], [ROOF.x, ROOF.y, -BROW.half]];
    polygon(m, l.roof, slope, outward(slope, [0, 1, 0]));
    polygon(m, l.roof, [[WALL, ROOF.y, -BROW.half], [ROOF.x, ROOF.y, -BROW.half], [ROOF.x, ROOF.y, BROW.half], [WALL, ROOF.y, BROW.half]], [0, 1, 0]);
    // the rear wall
    for (const s of [-1, 1]) polygon(m, l.body, all([[WALL, CAB_FOOT, 0], [WALL, CAB_FOOT, H], [WALL, EDGE.y, H], [WALL, S.y, S.half], [WALL, ROOF.y, BROW.half], [WALL, ROOF.y, 0]], s), [-1, 0, 0]);
  });
  m.scope("canopy", () => {
    // the roof and the sides' rear edges running on over the doors
    const S = SHOULDER, E = EDGE;
    m.slab(l.roof, [[WALL, ROOF.y, -BROW.half], [WALL, ROOF.y, BROW.half], [E.roof, ROOF.y, BROW.half], [E.roof, ROOF.y, -BROW.half]], [0, -0.13, 0]);
    for (const s of [-1, 1]) {
      const a = all([[WALL, S.y, S.half], [E.x1, E.y1, S.half], [E.roof, ROOF.y, BROW.half], [WALL, ROOF.y, BROW.half]], s);
      for (const t of [[0, 1, 2], [0, 2, 3]]) { const q = t.map((i) => a[i]!); const n = outward(q, [0, 1, s]); m.facets(l.roof, q, n); const u = q.map((p): Vec3 => [p[0], p[1] - 0.04, p[2]]); m.facets(l.body, u, [-n[0], -n[1], -n[2]]); }
      const g = all([[WALL, E.y, H], [E.x1, E.y1, S.half], [WALL, S.y, S.half]], s);
      const gn = outward(g, [0, 0.2, s]);
      m.facets(l.body, g, gn);
      m.facets(l.body, g.map((p): Vec3 => [p[0], p[1], p[2] - s * 0.04]), [-gn[0], -gn[1], -gn[2]]);
      // the pale flange along the edge
      m.rod("cnRoof", [WALL, E.y, s * (H - 0.012)], [E.x1, E.y1, s * (S.half - 0.012)], 0.028, 5);
      m.rod("cnRoof", [E.x1, E.y1, s * (S.half - 0.012)], [E.roof, ROOF.y - 0.025, s * (BROW.half - 0.01)], 0.028, 5);
    }
  });
  const rakeN = outward([[CREASE.x, CREASE.y, 0], [CREASE.x, CREASE.y, 1], [SHOULDER.x, SHOULDER.y, 1]], [1, 0, 0]);
  const onRake = (z: number, y: number, d: number): Vec3 => [CREASE.x + ((SHOULDER.x - CREASE.x) * (y - CREASE.y)) / (SHOULDER.y - CREASE.y) + rakeN[0] * d, y + rakeN[1] * d, z];
  m.scope("windscreen", () => {
    for (const s of [-1, 1]) {
      // a trapezoid with rounded corners: its outer edge leans in with the cab's side
      const pane = (mat: string, g: number, d: number) => {
        const q: Ring = roundRect(0, 1, 0, 1, 0.13, 3).map(([u, v]) => {
          const inner = 0.2 - 0.05 * v + g, outer = 1.34 - 0.29 * v - g;
          return [s * (inner + (outer - inner) * u), 3.33 + g + (0.8 - 2 * g) * v];
        });
        polygon(m, mat, q.map(([z, y]) => onRake(z, y, d)), rakeN);
      };
      pane("rubber", -0.02, 0.004);
      pane("chrome", 0, 0.008);
      pane("glass", 0.035, 0.012);
      // the wiper hangs from the brow
      m.rod("black", onRake(s * 0.62, 4.2, 0.03), onRake(s * 0.34, 3.72, 0.025), 0.013, 4);
      m.rod("black", onRake(s * 0.42, 4.02, 0.035), onRake(s * 0.3, 3.5, 0.025), 0.013, 4);
    }
  });
  m.scope("roof lamps", () => {
    // two pairs set into the brow between the screens and the roof, each in a housing growing out of the slope
    const X = 10.235, y = 4.36;
    for (const s of [-1, 1]) {
      const ring: Ring = [[0.06, 4.24], [0.55, 4.24], [0.56, 4.47], [0.5, 4.52], [0.08, 4.52], [0.05, 4.47]];
      const f = ring.map(([z, yy]): Vec3 => [X, yy, s * z]);
      m.slab(l.body, f, [-0.34, 0, 0]);
      for (const z of [0.175, 0.425]) {
        extrude(m, "steel", "x", ngon(12, 0.122, 0, s * z, y), [X - 0.01, X + 0.03]);
        extrude(m, "lampHead", "x", ngon(10, 0.096, 0, s * z, y), [X + 0.03, X + 0.042]);
      }
    }
    block(m, l.body, 9.95, X - 0.06, 4.26, 4.46, -0.06, 0.06);
  });
  m.scope("lower lamps", () => {
    const xb = FACE - N.depth;
    for (const s of [-1, 1]) {
      extrude(m, "steel", "x", ngon(12, 0.125, 0, s * 0.84, 2.96), [xb, xb + 0.09]);
      extrude(m, "lampHead", "x", ngon(10, 0.098, 0, s * 0.84, 2.96), [xb + 0.09, xb + 0.1]);
      extrude(m, "steel", "x", ngon(10, 0.075, 0, s * 1.06, 2.95), [xb, xb + 0.07]);
      extrude(m, "lampAmber", "x", ngon(10, 0.055, 0, s * 1.06, 2.95), [xb + 0.07, xb + 0.08]);
      // the sand box's lid at the corner, a flat oval knob
      m.sweep(l.body, "x", ngon(8, 0.1, 0, s * 1.34, 2.95).map(([z, yy]): [number, number] => [s * 1.34 + (z - s * 1.34) * 1.15, 2.95 + (yy - 2.95) * 0.5]), xb, ngon(8, 0.1, 0, s * 1.34, 2.95).map(([z, yy]): [number, number] => [s * 1.34 + (z - s * 1.34) * 0.8, 2.95 + (yy - 2.95) * 0.3]), xb + 0.15);
    }
  });
  m.scope("face fittings", () => {
    for (const s of [-1, 1]) {
      // the lower lockers: a yellow grab rail over each, its seam, latch and sticker
      m.rod(l.railEnds, [FACE + 0.045, 2.05, s * 0.66], [FACE + 0.045, 2.05, s * 1.36], 0.018, 6);
      for (const z of [0.68, 1.34]) block(m, "gearDark", FACE, FACE + 0.05, 2.035, 2.065, ...side(s, z - 0.02, z + 0.02));
      decalX(m, "cnSeam", FACE + 0.004, 1, ...side(s, 0.62, 1.4), 1.975, 1.99);
      decalX(m, "cnSeam", FACE + 0.004, 1, ...side(s, 0.605, 0.62), 1.62, 1.99);
      decalX(m, "cnSticker", FACE + 0.004, 1, ...side(s, 0.97, 1.08), 1.73, 1.85);
      block(m, "gearDark", FACE, FACE + 0.02, 1.9, 1.96, ...side(s, 1.0, 1.05));
      block(m, "gearDark", FACE, FACE + 0.03, 1.76, 1.84, ...side(s, 0.26, 0.31));
    }
  });
  m.scope("side windows", () => {
    const [y0, w0, y1, w1] = [CREASE.y, CREASE.half, SHOULDER.y, SHOULDER.half];
    const zAt = (y: number) => w0 + ((w1 - w0) * (y - y0)) / (y1 - y0);
    for (const s of [-1, 1]) {
      const n = outward([[0, y0, s * w0], [1, y0, s * w0], [0, y1, s * w1]], [0, 0.2, s]);
      const P = (x: number, y: number, d: number): Vec3 => [x, y + n[1] * d, s * zAt(y) + n[2] * d];
      const pane = (mat: string, q: Ring, d: number) => polygon(m, mat, q.map(([x, y]) => P(x, y, d)), n);
      pane("rubber", [[8.78, 3.42], [10.0, 3.42], [9.97, 4.1], [8.78, 4.1]], 0.004);
      for (const [a, b] of [[8.84, 9.37], [9.45, 9.92]] as const) {
        pane("chrome", [[a, 3.46], [b, 3.46], [b, 4.05], [a, 4.05]], 0.008);
        pane("glass", [[a + 0.04, 3.5], [b - 0.04, 3.5], [b - 0.04, 4.01], [a + 0.04, 4.01]], 0.012);
      }
      // the sill shelf and the drip strip, the mirror folded ahead of the glass
      m.slab(l.body, [P(8.74, 3.4, 0.05), P(10.04, 3.4, 0.05), P(10.04, 3.4, 0), P(8.74, 3.4, 0)], [0, -0.04, 0]);
      m.slab(l.body, [P(8.74, 4.15, 0.04), P(10.0, 4.15, 0.04), P(10.0, 4.15, 0), P(8.74, 4.15, 0)], [0, -0.025, 0]);
      const g: Vec3[] = [P(10.02, 3.52, 0.03), P(10.02, 4.02, 0.03), P(10.02, 4.02, 0.16), P(10.02, 3.52, 0.16)];
      m.slab("black", g, [0.05, 0, 0]);
    }
  });
  m.scope("side fittings", () => {
    for (const s of [-1, 1]) {
      const zz = s * (H + 0.004);
      // one dark slot low on the left side, two louvred openings on the right
      if (s < 0) decalZ(m, "cnMesh", zz, s, 9.05, 9.55, 1.78, 2.33);
      else for (const a of [8.5, 9.2]) {
        decalZ(m, "cnSeam", zz, s, a, a + 0.52, 1.72, 2.28);
        for (let y = 1.75; y < 2.25; y += 0.062) decalZ(m, "gearLight", s * (H + 0.009), s, a + 0.04, a + 0.48, y, y + 0.03);
      }
      block(m, l.body, WALL, 10.1, 2.4, 2.425, ...side(s, H, H + 0.03));
      decalZ(m, "cnSeam", zz, s, WALL, FACE - 0.12, 1.64, 1.655);
      block(m, "gearDark", 9.0, 9.14, 2.68, 2.72, ...side(s, H, H + 0.02));
    }
  });
  m.scope("steps and doors", () => {
    for (const s of [-1, 1]) {
      // the landing at the cab floor and two treads down to the walkway, the door over it in the rear wall
      const z = side(s, HOOD.half + 0.004, 1.49);
      block(m, l.body, 7.78, WALL - 0.002, DECK1 + 0.007, 2.4, ...z);
      block(m, "walk", 7.76, WALL - 0.004, 2.4, 2.425, ...z);
      [[7.38, 2.19], [6.98, 1.96]].forEach(([x, y]) => block(m, "walk", x!, x! + 0.38, y! - 0.03, y!, ...z));
      for (const zz of [0.99, 1.47]) m.slab(l.body, [[7.78, 2.38, s * zz], [6.96, 1.9, s * zz], [6.96, 1.8, s * zz], [7.78, 2.24, s * zz]], [0, 0, -s * 0.02]);
      const x = WALL - 0.004;
      for (const [a, b, c0, d] of [[1.0, 1.015, 2.45, 4.0], [1.455, 1.47, 2.45, 3.7], [1.0, 1.3, 3.985, 4.0]] as const) decalX(m, "cnSeam", x, -1, ...side(s, a, b), c0, d);
      polygon(m, "rubber", roundRect(1.05, 1.36, 3.3, 3.93, 0.08, 2).map(([a, b]): Vec3 => [x, b, s * a]), [-1, 0, 0]);
      polygon(m, "glass", roundRect(1.08, 1.33, 3.33, 3.9, 0.06, 2).map(([a, b]): Vec3 => [x - 0.004, b, s * a]), [-1, 0, 0]);
      block(m, "steel", x - 0.05, x, 2.95, 3.0, ...side(s, 1.3, 1.44));
      // the bent grab rail from the waist down to the railing
      m.rod(l.rails, [WALL - 0.02, 3.3, s * 1.5], [7.95, 3.3, s * 1.5], 0.018, 6);
      m.rod(l.rails, [7.95, 3.3, s * 1.5], [7.5, 2.9, s * 1.51], 0.018, 6);
      m.rod(l.rails, [7.5, 2.9, s * 1.51], [7.5, 2.68, s * 1.515], 0.018, 6);
    }
  });
  m.scope("antenna", () => {
    m.prism("gearDark", ngon(8, 0.05, 0, 8.6, 0), ROOF.y, ROOF.y + 0.13);
    block(m, "gearDark", 7.3, 7.5, ROOF.y, ROOF.y + 0.05, -0.1, 0.1);
  });
}

function walkways(m: MeshBuilder, l: Hxn5Livery): void {
  const zr = DECK_HALF - 0.035;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right rail" : "left rail", () => {
      const z = s * zr;
      const run = (a: number, b: number, y: number, posts: readonly number[], foot: number) => {
        tubeX(m, l.rails, 0.022, a, y, z, b, y, z, 6);
        tubeX(m, l.rails, 0.018, a, y - 0.45, z, b, y - 0.45, z, 5);
        for (const x of posts) block(m, l.rails, x - 0.024, x + 0.024, foot, y, z - 0.014, z + 0.014);
      };
      const yellow = (x: number, y: number, foot: number) => m.rod(l.railEnds, [x, foot, z], [x, y + 0.022, z], 0.026, 6);
      // the landing's rail, the gap at the ladder, the high walkway's, the lower one's to the rear ladder
      run(6.5, WALL - 0.01, 2.69, [7.45], DECK1);
      yellow(6.48, 2.69, DECK1);
      yellow(5.62, 2.69, DECK1);
      run(1.3, 5.62, 2.69, [4.35, 3.1, 1.95, 1.3], DECK1);
      m.rod(l.rails, [1.3, 2.69, z], [0.9, 2.62, z], 0.022, 6);
      m.rod(l.rails, [1.3, 2.24, z], [0.9, 2.17, z], 0.018, 5);
      run(-9.58, 0.9, 2.62, [0.1, -1.3, -2.7, -4.1, -5.5, -6.9, -8.3], DECK0);
      yellow(-9.6, 2.62, DECK0);
      yellow(-10.3, 2.62, DECK0);
      m.rod("steel", [-9.6, 2.3, z], [-10.3, 2.3, z], 0.01, 4);
      m.rod("steel", [5.62, 2.36, z], [6.48, 2.36, z], 0.01, 4);
      tubeX(m, l.rails, 0.022, -10.49, 2.62, z, -10.3, 2.62, z, 6);
    });
  m.scope("end rails", () => {
    const x = -10.49;
    for (const y of [2.62, 2.2]) m.rod(l.rails, [x, y, -zr], [x, y, zr], y > 2.5 ? 0.022 : 0.018, 6);
    for (const z of [-zr, -0.88, 0.34, zr]) block(m, l.rails, x - 0.024, x + 0.024, DECK0, 2.62, z - 0.024, z + 0.024);
    m.rod(l.railEnds, [x + 0.03, DECK0, 1.3], [x + 0.03, 2.62, 1.3], 0.024, 6);
  });
}

function markings(m: MeshBuilder, l: Hxn5Livery): void {
  m.scope("face", () => {
    const x = FACE + 0.005;
    emblem(m, l.emblem, [x, 2.845, 0], [0, 0, -1], [1, 0, 0], 0.195);
    hexie(m, l.letter, [x, 2.335, 0.36], [0, 0, -1], [1, 0, 0], 0.18, 0.28, 0.43);
    classNumber(m, l.letter, l.number, [x + 0.003, 2.14, 0], [0, 0, -1], [1, 0, 0], 0.145, 0.92);
  });
  m.scope("hood lettering", () => {
    for (const s of [-1, 1]) {
      const zz = s * (HOOD.half + 0.012);
      // both sides read away from the cab on the left, toward it on the right: the characters amidships first
      hexie(m, l.letter, [-s * 1.26, 2.28, zz], [s, 0, 0], [0, 0, s], 0.7, 1.08, 1.43);
      classNumber(m, l.letter, l.number, [s * 2.45, 2.28, zz], [s, 0, 0], [0, 0, s], 0.25, 2.05);
    }
  });
  m.scope("rear", () => {
    const x = RAD.rear - 0.005;
    hexie(m, l.letter, [x, 3.31, -0.36], [0, 0, 1], [-1, 0, 0], 0.19, 0.29, 0.43);
    classNumber(m, l.letter, l.number, [x, 3.07, 0], [0, 0, 1], [-1, 0, 0], 0.17, 0.92);
    emblem(m, l.emblem, [x, 2.28, 0], [0, 0, 1], [-1, 0, 0], 0.2);
  });
}
