// The cab of the MI 09 (assets/ratp-mi09/SOURCES.md), measured with cameras fitted jointly to four
// photographs: 1622 head-on (Houilles), 1640 from its cab corner (Sartrouville), 1739 from above
// (Noisy-Champs) and 1858 (Fontenay-sous-Bois); most landmarks agree within 3 px, 1 - 4 cm. Heights
// above the rail, d metres behind a plane 0.08 m ahead of the bonnet (the kit's tip), z across.
//
// Its surfaces: the big windscreen, bowed and leaning back 20 degrees, in a dark grey mask whose sides
// are widest at 3.08 m; the crease at 2.36 m, a ledge under the screen's rubber; under it the bonnet
// bulging forward between two hairline joints and hanging free over the coupler, the slanting flanks
// beside it with the headlights; the white cheeks outside them, drawn in to a point at the headlight
// and cut away again diagonally down to their hem; the tail lamps in flared round mouths; the white
// brow over the mask; below the cheeks the dark skirt, open in front round the coupler and the two
// ribbed buffer blocks.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { laid, put, ribbon, threes, type Face, type Poly } from "./frRegiolisNose.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

type At = (d: number) => number;

/** The joint between the cab's moulding and the body, just ahead of the cab door. */
export const JOIN = 1.5;
/** The coupler's face ahead of the tip's plane. */
export const REACH = 0.2;
/** The body's half width at its belly, the belly's and the shoulder's heights, the shoulder's share of the width, the crown. */
export const BODY = { W: 1.45, Y: 0.95, S: 3.95, lean: 0.97, C: 4.32 } as const;
/** Segments of the roof's quarter arc. */
export const ARC = 6;
/** The crease under the windscreen, the cheeks' hem, the skirt's foot. */
export const CREASE = 2.36;
export const HEM = 1.25;
const SKIRT = 0.8;

const bodyZ = (y: number): number => BODY.W * (1 - ((1 - BODY.lean) * Math.max(0, y - BODY.Y)) / (BODY.S - BODY.Y));

// ---------------------------------------------------------------------------
// grids

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const norm = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A triangle whose normal points along `w`. */
function facing(mat: string, a: Vec3, b: Vec3, c: Vec3, w: Vec3, out: Face[]): void {
  const q = cross(minus(b, a), minus(c, a)), l = norm(q);
  if (l < 1e-6) return;
  const k = q[0] * w[0] + q[1] * w[1] + q[2] * w[2] < 0 ? -1 / l : 1 / l;
  out.push({ mat, p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k] });
}
/** The way out of the cab at a place. */
const outOf = (p: Vec3): Vec3 => [p[0] - Math.max(1.6, p[0]), p[1] - Math.min(3.0, Math.max(1.3, p[1])), p[2]];
/** A grid's cells, each split along its shorter diagonal; `paint` names the cell's colour. */
function cells(g: ReadonlyArray<readonly Vec3[]>, paint: (i: number, j: number) => string): Face[] {
  const out: Face[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const mat = paint(i, j), a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!, w = outOf(mix(a, c, 0.5));
    if (norm(minus(a, c)) <= norm(minus(b, d))) { facing(mat, a, b, c, w, out); facing(mat, a, c, d, w, out); }
    else { facing(mat, a, b, d, w, out); facing(mat, b, c, d, w, out); }
  }
  return out;
}
/** A strip between two lines, facing along w. */
function strip(mat: string, a: readonly Vec3[], b: readonly Vec3[], w: Vec3): Face[] {
  const out: Face[] = [];
  for (let i = 0; i + 1 < a.length; i++) { facing(mat, a[i]!, b[i]!, b[i + 1]!, w, out); facing(mat, a[i]!, b[i + 1]!, a[i + 1]!, w, out); }
  return out;
}
/** A table [y, d, z] at height y. */
function lineAt(t: readonly Vec3[], y: number): Vec3 {
  let i = 0;
  while (i + 2 < t.length && t[i + 1]![0] < y) i++;
  const a = t[i]!, b = t[i + 1]!, p = mix(a, b, Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))));
  return [p[1], y, p[2]];
}

// ---------------------------------------------------------------------------
// the outlines, [y, d, z] bottom up

/** The mask's edge against the white: the cheek's diagonal cut, its point at the headlight, the crease, the widest place, the brow. */
export const MASK: Vec3[] = [[HEM, 0.34, 1.17], [1.63, 0.205, 0.9], [CREASE, 0.42, 1.08], [3.08, 0.755, 1.26], [3.94, 1.03, 1.11]];
/** The windscreen's middle line, and its edge at z 0.96. */
const SCREEN_MIDDLE: Vec3[] = [[CREASE, 0.25, 0], [2.42, 0.27, 0], [3.08, 0.495, 0], [3.6, 0.675, 0], [3.82, 0.765, 0], [4.06, 0.9, 0]];
const SCREEN_EDGE: Vec3[] = [[CREASE, 0.42, 0.96], [2.42, 0.44, 0.96], [3.08, 0.68, 0.96], [3.6, 0.865, 0.96], [3.94, 0.99, 0.96]];
/** The glass: its half width, foot and head; the rubber round it. */
const GLASS = { hw: 0.93, y0: 2.43, y1: 3.6, rim: 0.045 } as const;
/** The bonnet's middle line and its joint with the flank. */
const BONNET_MIDDLE: Vec3[] = [[1.49, 0.12, 0], [1.6, 0.085, 0], [1.83, 0.08, 0], [2.08, 0.1, 0], [CREASE - 0.03, 0.18, 0]];
const BONNET_EDGE: Vec3[] = [[1.49, 0.15, 0.68], [1.6, 0.125, 0.61], [1.83, 0.125, 0.6], [2.08, 0.17, 0.665], [CREASE - 0.03, 0.27, 0.765]];
/** The flank's foot under the bonnet's corner. */
const FLANK_FOOT: Vec3 = [0.21, HEM, 0.76];

/** A place on the cheek at height y: s from the mask's edge back to the body's joint. */
function cheekAt(y: number, s: number): Vec3 {
  const a = lineAt(MASK, y), b: Vec3 = [JOIN, y, bodyZ(y)], k: Vec3 = [a[0] + (b[0] - a[0]) * 0.3, y, a[2] + (b[2] - a[2]) * 0.88];
  return mix(mix(a, k, s), mix(k, b, s), s);
}

const SHARES: readonly number[] = [0, 0.33, 0.66, 1];
const across = (middle: readonly Vec3[], edge: readonly Vec3[], y: number, f: number): Vec3 => {
  const a = lineAt(middle, y), b = lineAt(edge, y);
  return [a[0] + (b[0] - a[0]) * f * f, y, b[2] * f];
};

/** The mask round the screen: rows up to the brow, columns from the middle past the glass and its rubber to the edge. */
const SCREEN_ROWS: readonly number[] = [CREASE, GLASS.y0 - GLASS.rim, GLASS.y0, 2.76, 3.08, 3.34, GLASS.y1, GLASS.y1 + GLASS.rim, 3.8];
const SCREEN_COLUMNS: readonly number[] = [0, 0.31, 0.62, GLASS.hw, GLASS.hw + GLASS.rim];
/** The mask's arched top edge, z over its share of the width. */
const browAt = (z: number): Vec3 => { const q = (z / 1.11) * (z / 1.11); return [0.9 + 0.13 * q, 4.06 - 0.12 * q, z]; };
const SCREEN: Vec3[][] = [...SCREEN_ROWS.map((y): Vec3[] => {
  return [...SCREEN_COLUMNS.map((z) => across(SCREEN_MIDDLE, SCREEN_EDGE, y, z / 0.96)), lineAt(MASK, y)];
}), [...SCREEN_COLUMNS.map((z): Vec3 => browAt(z)), browAt(1.11)]];
const screenMat = (i: number, j: number): string => (i >= 2 && i < 6 && j < 3 ? "screenGlass" : i >= 1 && i < 7 && j < 4 ? "seal" : "mask");
const SCREEN_SKIN = cells(SCREEN, screenMat);

const BONNET_ROWS: readonly number[] = BONNET_MIDDLE.map((p) => p[0]);
const BONNET_SKIN = cells(BONNET_ROWS.map((y): Vec3[] => SHARES.map((f) => across(BONNET_MIDDLE, BONNET_EDGE, y, f))), () => "bonnet");
/** The flanks from the bonnet's joint out to the cheek's edge, down to their foot beside the coupler. */
const FLANK: Vec3[][] = [[FLANK_FOOT, lineAt(MASK, HEM)], ...[1.49, 1.63, 1.83, 2.08, CREASE - 0.03].map((y): Vec3[] => [lineAt(BONNET_EDGE, y), lineAt(MASK, y)])];
const FLANK_SKIN = cells(FLANK, () => "flank");
const CHEEK_ROWS: readonly number[] = [HEM, 1.42, 1.63, 1.83, 2.08, CREASE, 2.7, 3.08, 3.5, 3.94];
const CHEEK_COLUMNS: readonly number[] = [0, 0.14, 0.3, 0.5, 0.74, 1];
const CHEEK_SKIN = cells(CHEEK_ROWS.map((y): Vec3[] => CHEEK_COLUMNS.map((s) => cheekAt(y, s))), () => "body");

// ---------------------------------------------------------------------------
// drawing

const discAt = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);
const flip = (p: Poly): Pt[] => p.map((_, i): Pt => p[p.length - 1 - i]!);

/** A round mouth at p (side s) facing `n` ([d, z], unit): its flared wall from radius r0 to r1 at `proud`, the dark bore inside its lip, the lens at `off` toward the car's side. */
function mouth(m: MeshBuilder, X: At, e: number, s: number, p: Vec3, n: Pt, o: { wall: string; r0: number; r1: number; bore: number; proud: number; lens: string; lensR: number; off: number }): void {
  const t: Pt = [-n[1], n[0]], N = 16;
  // about the axis: `a` across toward the car's side, `v` up, `h` out
  const at = (a: number, v: number, h: number): Vec3 => [X(p[0] + t[0] * a + n[0] * h), p[1] + v, s * (p[2] + t[1] * a + n[1] * h)];
  const ring = (r: number, h: number, c = 0): Vec3[] => Array.from({ length: N }, (_, i) => at(c + r * Math.cos((2 * Math.PI * i) / N), r * Math.sin((2 * Math.PI * i) / N), h));
  const out: Vec3 = [-e * n[0], 0, s * n[1]], axis = (h: number): Vec3 => at(0, 0, h);
  const wall = (mat: string, a: readonly Vec3[], b: readonly Vec3[], h: number): void => {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, q = cross(minus(b[i]!, a[i]!), minus(a[j]!, a[i]!)), c = mix(a[i]!, b[j]!, 0.5), w = minus(c, axis(h)), l = norm(q);
      const k = q[0] * w[0] + q[1] * w[1] + q[2] * w[2] < 0 ? -1 / l : 1 / l;
      m.facets(mat, [a[i]!, b[i]!, b[j]!, a[i]!, b[j]!, a[j]!], [q[0] * k, q[1] * k, q[2] * k]);
    }
  };
  const flat = (mat: string, r: readonly Vec3[]): void => m.facets(mat, r.slice(1, -1).flatMap((q, i): Vec3[] => [r[0]!, q, r[i + 2]!]), out);
  m.scope("mouth", () => {
    wall(o.wall, ring(o.r0, -0.09), ring(o.r1, o.proud), -0.4);
    const lip = ring(o.r1, o.proud), inner = ring(o.bore, o.proud);
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; m.facets(o.wall, [lip[i]!, inner[i]!, inner[j]!, lip[i]!, inner[j]!, lip[j]!], out); }
    flat("bore", inner);
  });
  m.scope("lens", () => flat(o.lens, ring(o.lensR, o.proud + 0.006, o.off)));
}

/** The RATP's emblem on the bonnet: the letters, the ring and the river's line through it. */
function emblem(m: MeshBuilder, lay: (mat: string, polys: readonly Poly[], proud: number) => void): void {
  const y = 1.885, r = 0.115, w = 0.055, gap = 0.03, h = 0.062;
  const ring: Poly[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 2 * Math.PI, b = ((i + 1) / 16) * 2 * Math.PI, k = r * 0.68;
    ring.push([[k * Math.cos(a), y + k * Math.sin(a)], [r * Math.cos(a), y + r * Math.sin(a)], [r * Math.cos(b), y + r * Math.sin(b)], [k * Math.cos(b), y + k * Math.sin(b)]]);
  }
  m.scope("emblem", () => {
    lay("silver", ring, 0.004);
    lay("silver", ribbon([[-0.15, y + 0.06], [-0.05, y + 0.045], [0.0, y + 0.005], [0.045, y - 0.03], [0.025, y - 0.15]], 0.032), 0.007);
    lay("silver", threes(strokeText("RATP", -strokeWidth("RATP", w, gap) / 2, y + 0.175, h, w, gap, false, 0.017)), 0.004);
  });
}

/** Both halves of the paint on the bonnet and the screen, u toward the viewer's right as seen from ahead. */
const layFront = (m: MeshBuilder, X: At, e: number, faces: readonly Face[]) => (mat: string, polys: readonly Poly[], proud: number): void => {
  for (const s of [1, -1]) put(m, X, e, laid(faces, "front", mat, polys.map((p) => (e * s < 0 ? p : flip(p.map((q): Pt => [-q[0], q[1]])))), proud), s);
};

/** The cab from the coupler to its joint with the body, X the place of d behind the bonnet's tip. */
export function drawMi09Nose(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  const both = (name: string, draw: (s: number) => void): void => { for (const s of [1, -1]) m.scope(name, () => draw(s)); };
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => {
    const x: Pt = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))], z: Pt = [Math.min(z0, z1), Math.max(z0, z1)];
    const q: Pt[] = [[x[0], y0], [x[1], y0], [x[1], y1], [x[0], y1]];
    m.sweep(mat, "z", q, z[0], q, z[1]);
  };
  m.scope("nose", () => {
    both("windscreen", (s) => put(m, X, e, SCREEN_SKIN, s));
    both("bonnet", (s) => put(m, X, e, BONNET_SKIN, s));
    both("flank", (s) => {
      put(m, X, e, FLANK_SKIN, s);
      // the hairline joint between bonnet and flank
      put(m, X, e, laid(FLANK_SKIN, "front", "seam", ribbon(BONNET_EDGE.map((p): Pt => [p[2] + 0.012, p[0]]), 0.012), 0.003), s);
    });
    // the ledge of the crease under the screen's rubber
    both("crease", (s) => {
      const y = CREASE - 0.03, low = [...SHARES.map((f) => across(BONNET_MIDDLE, BONNET_EDGE, y, f)), lineAt(MASK, y)];
      const f = (z: number): Vec3 => across(SCREEN_MIDDLE, SCREEN_EDGE, CREASE, z / 0.96), top = [...low.slice(0, 4).map((p) => f(p[2])), lineAt(MASK, CREASE)];
      put(m, X, e, strip("ledge", low, top, [-0.4, 1, 0]), s);
    });
    both("cheek", (s) => {
      put(m, X, e, CHEEK_SKIN, s);
      const seams: Poly[] = [...ribbon([[0.4, CREASE], [JOIN - 0.02, CREASE]], 0.016), ...ribbon([[JOIN - 0.014, HEM], [JOIN - 0.014, 3.94]], 0.022)];
      put(m, X, e, laid(CHEEK_SKIN, "side", "seam", seams, 0.003), s);
      // the sockets under their labels, the two buttons
      const marks: Poly[] = [];
      for (const p of [[1.31, 1.83], [1.11, 1.83], [1.12, 1.56]] as Pt[]) marks.push([[p[0] - 0.04, p[1] - 0.035], [p[0] + 0.04, p[1] - 0.035], [p[0] + 0.04, p[1] + 0.035], [p[0] - 0.04, p[1] + 0.035]]);
      marks.push(discAt(1.36, 1.36, 0.026, 0.026, 8), discAt(1.27, 1.36, 0.026, 0.026, 8));
      put(m, X, e, laid(CHEEK_SKIN, "side", "bore", marks, 0.004), s);
      // the number, read from outside
      const h = 0.125, w = 0.07, gap = 0.024, dir = e * s, tris = strokeText(number, -strokeWidth(number, w, gap) / 2, 1.36, h, w, gap, false, 0.021);
      const at = threes(tris.map((q): Pt => [0.92 - dir * q[0], q[1]]));
      m.scope("running number", () => put(m, X, e, laid(CHEEK_SKIN, "side", "lettering", at.map((p) => (dir > 0 ? flip(p) : p)), 0.004), s));
    });
    // the white brow back to the body's crown: from the mask's arch and the cheek's upper edge to the body's own arc
    const arc: Pt[] = Array.from({ length: ARC + 1 }, (_, i): Pt => { const a = (i / ARC) * (Math.PI / 2); return i === ARC ? [BODY.C, 0] : [BODY.S + (BODY.C - BODY.S) * Math.sin(a), BODY.W * BODY.lean * Math.cos(a)]; }), rows: readonly number[] = [0, 0.3, 0.65, 1];
    const zS = arc[0]![1];
    const cap = arc.map((p): Vec3[] => {
      const a = browAt((p[1] / zS) * 1.11), b: Vec3 = [JOIN, p[0], p[1]];
      return rows.map((r): Vec3 => { return mix(a, b, r); });
    });
    const capSkin = cells(cap, () => "body");
    both("brow", (s) => {
      put(m, X, e, capSkin, s);
      // the cheek's own upper edge is straight, the brow's follows it
      const edge = CHEEK_COLUMNS.map((k) => cheekAt(3.94, k)), low = CHEEK_COLUMNS.map((k): Vec3 => mix(cap[0]![0]!, cap[0]![3]!, (edge[CHEEK_COLUMNS.indexOf(k)]![0] - 1.03) / (JOIN - 1.03)));
      put(m, X, e, strip("body", low, edge, [0, 1, 0.4]), s);
    });
    m.scope("marker lamp", () => {
      const p = lineAt(SCREEN_MIDDLE, 3.86);
      const x = X(p[0]), k = e * 0.84;
      m.rod("seal", [x - k * 0.05, p[1] - 0.03, 0], [x + k * 0.03, p[1] + 0.54 * 0.03, 0], 0.1, 14);
      m.rod("lampHead", [x, p[1], 0], [x + k * 0.038, p[1] + 0.54 * 0.038, 0], 0.076, 14);
      // the stub aerial on the brow
      m.prism("seal", ngon(8, 0.05, 0, X(1.28), 0), 4.2, 4.33);
    });
    emblem(m, layFront(m, X, e, BONNET_SKIN));
    m.scope("screen", () => {
      const lay = layFront(m, X, e, SCREEN_SKIN.filter((f) => f.mat === "screenGlass"));
      // the destination blind's case behind the head of the glass, the edge of the sun blind under it
      lay("blindCase", [[[-0.62, 3.37], [0.62, 3.37], [0.62, 3.56], [-0.62, 3.56]]], 0.003);
      lay("displayLit", threes(strokeText("NATO 20", -strokeWidth("NATO 20", 0.08, 0.028) / 2 - 0.1, 3.4, 0.12, 0.08, 0.028, false, 0.018)), 0.006);
      lay("seal", [[[-0.93, 3.25], [0.93, 3.25], [0.93, 3.275], [-0.93, 3.275]]], 0.003);
    });
    m.scope("wiper", () => {
      // u toward the viewer's right, off the glass
      const on = (u: number, y: number, h: number): Vec3 => { const p = across(SCREEN_MIDDLE, SCREEN_EDGE, y, Math.abs(u) / 0.96); return [X(p[0] - h * 0.93), y + h * 0.36, -e * u]; };
      m.rod("seal", on(-0.05, 2.28, -0.02), on(-0.05, 2.28, 0.17), 0.035, 8);
      m.rod("seal", on(-0.07, 2.28, 0.15), on(-0.5, 2.96, 0.07), 0.014, 5);
      m.rod("seal", on(-0.01, 2.29, 0.15), on(-0.45, 2.99, 0.07), 0.012, 5);
      m.rod("seal", on(-0.47, 2.55, 0.03), on(-0.47, 3.4, 0.03), 0.018, 5);
    });
    both("headlight", (s) => mouth(m, X, e, s, [0.17, 1.74, 0.815], [-0.96, 0.28], { wall: "flank", r0: 0.16, r1: 0.152, bore: 0.142, proud: 0.035, lens: "lampHead", lensR: 0.09, off: -0.045 }));
    both("tail-lamp", (s) => mouth(m, X, e, s, [0.385, 1.815, 1.14], [-0.8, 0.6], { wall: "body", r0: 0.215, r1: 0.182, bore: 0.162, proud: 0.065, lens: "lampRed", lensR: 0.08, off: -0.065 }));
    both("skirt", (s) => {
      // the dark skirt under the cheek's hem, open in front
      const plan = [0, 0.3, 0.55, 0.78, 1].map((k) => cheekAt(HEM, k)), inside = (p: Vec3, y: number): Vec3 => [p[0] + 0.05, y, p[2] - 0.012];
      const top = plan.map((p) => inside(p, HEM)), foot = plan.map((p) => inside(p, SKIRT));
      foot[4] = [JOIN, SKIRT, plan[4]![2] - 0.012]; top[4] = [JOIN, HEM, plan[4]![2] - 0.012];
      const outer = strip("skirtG", top, foot, [-0.2, 0, 1]);
      put(m, X, e, outer, s);
      // its front return, the hem's underside, the floor
      const a = top[0]!, b = foot[0]!, wall = 0.6;
      put(m, X, e, strip("skirtG", [a, b], [[a[0], HEM, 1.05], [b[0], SKIRT, 1.05]], [-1, 0, 0]), s);
      put(m, X, e, strip("recess", [[a[0], HEM, 1.05], [a[0], SKIRT, 1.05]], [[wall, HEM, 1.05], [wall, SKIRT, 1.05]], [0, 0, -1]), s);
      put(m, X, e, strip("body", plan, top.map((p, i): Vec3 => (i === 0 ? [p[0], HEM, p[2]] : p)), [0, -1, 0]), s);
      put(m, X, e, strip("skirtG", foot, foot.map((p): Vec3 => [p[0], SKIRT, 1.05]), [0, -1, 0]), s);
      // the flank's underside back to the bulkhead, its inner cheek beside the coupler
      put(m, X, e, strip("recess", [FLANK_FOOT, plan[0]!], [[wall, HEM, 0.76], [wall, HEM, 1.17]], [0, -1, 0]), s);
      put(m, X, e, strip("recess", [FLANK_FOOT, lineAt(BONNET_EDGE, 1.49)], [[wall, HEM, 0.76], [wall, 1.49, 0.68]], [0, 0, -1]), s);
    });
    m.scope("recess", () => {
      const lip = (s: number): Vec3[] => SHARES.map((f): Vec3 => { const p = across(BONNET_MIDDLE, BONNET_EDGE, 1.49, f); return [p[0], p[1], s * p[2]]; });
      for (const s of [1, -1]) put(m, X, e, strip("recess", lip(1), lip(1).map((p): Vec3 => [0.6, 1.49, p[2]]), [0, -1, 0]), s);
      box("recess", 0.6, 0.66, 0.62, 1.6, -1.06, 1.06);
      box("under", 0.66, JOIN + 0.05, 0.66, SKIRT, -1.05, 1.05);
    });
    both("buffer", (s) => {
      // the block on its round stem, its face swept back outward, five ribs across it
      const at = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
      const a = 0.68, b = 1.23, y0 = 0.86, y1 = 1.21, f0 = 0.06, f1 = 0.17;
      m.rod("rubber", at(0.7, 1.03, 0.97), at(0.2, 1.03, 0.97), 0.13, 12);
      const plan = (i: number): Array<[number, number]> => { const q: Pt[] = [[X(f0 + i), s * (a + i * 0.2)], [X(f1 + i), s * (b - i * 0.2)], [X(0.28 - i * 0.2), s * (b - i * 0.2)], [X(0.28 - i * 0.2), s * (a + i * 0.2)]]; return area(q) < 0 ? q : flip(q); };
      const plate = (mat: string, p: ReadonlyArray<readonly [number, number]>, low: number, high: number): void => {
        const v = p.map((q): Vec3 => [q[0], low, q[1]]);
        m.prism(mat, p.map((q): [number, number] => [q[0], q[1]]), low, high);
        m.facets(mat, [v[0]!, v[1]!, v[2]!, v[0]!, v[2]!, v[3]!], [0, -1, 0]);
      };
      plate("buffer", plan(0.05), y0 + 0.012, y1 - 0.012);
      for (let i = 0; i < 5; i++) { const y = y0 + ((y1 - y0 - 0.035) * i) / 4; plate("bufferRib", plan(0), y, y + 0.035); }
    });
    m.scope("coupler", () => {
      // the head's box and its drum and cone, the electric coupler's hood over it, the draw gear behind
      box("coupler", 0.0, 0.62, 0.98, 1.14, -0.14, 0.14);
      box("couplerHead", -0.12, 0.08, 0.89, 1.24, -0.28, 0.28);
      box("coupler", -0.17, 0.06, 1.25, 1.38, -0.31, 0.31);
      for (const z of [-0.33, 0.33]) box("silver", -0.1, 0.02, 1.27, 1.35, z - 0.018, z + 0.018);
      const plateX = X(-0.12), face = X(-REACH);
      m.rod("coupler", [plateX, 1.05, e * 0.13], [face, 1.05, e * 0.13], 0.1, 12);
      m.rod("bore", [plateX, 1.05, -e * 0.13], [X(-0.135), 1.05, -e * 0.13], 0.1, 12);
      box("silver", -0.178, -0.165, 1.29, 1.34, -0.05, 0.05);
    });
    m.scope("hoses", () => {
      const run = (pts: ReadonlyArray<Vec3>): void => { for (let i = 0; i + 1 < pts.length; i++) m.rod("hose", [X(pts[i]![0]), pts[i]![1], pts[i]![2]], [X(pts[i + 1]![0]), pts[i + 1]![1], pts[i + 1]![2]], 0.022, 4); };
      for (const s of [1, -1]) {
        run([[0.3, 1.15, s * 0.52], [0.12, 0.8, s * 0.5], [0.14, 0.62, s * 0.56], [0.35, 0.58, s * 0.7], [0.55, 0.75, s * 0.85]]);
        run([[0.3, 1.1, s * 0.42], [0.08, 0.74, s * 0.4], [0.16, 0.56, s * 0.44], [0.45, 0.6, s * 0.5], [0.58, 0.8, s * 0.55]]);
      }
    });
  });
}
const area = (p: readonly Pt[]): number => p.reduce((sum, a, i) => { const b = p[(i + 1) % p.length]!; return sum + a[0] * b[1] - b[0] * a[1]; }, 0);
