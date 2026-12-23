// The funitel cabin of the Grand Fond, Val Thorens (docs/models/world-cabins.md): Poma's first
// funitel, 2001, twenty Sigma cabins for 33, drawn in its own shape on the cabin kit's datums
// (cabinKit.ts `own`): two haul ropes 3.2 m apart at 3.55, the door sill at 0.42, the top at 4.205.
//
// Measured on assets/poma-funitel (axes as the kit's: rope along x, platform side +z) by one fit of
// the cabin and three cameras, scaled by the 3.2 m between the ropes; residuals 1-2 px:
// - Funitel Fond.JPG, an end, 57 px/m: the pane 1.84 m wide at its head and 2.08 at its foot, the
//   bumpers 0.87-1.23 over the underside and 0.6 m in from the corners, the beam 3.42-3.64, the legs
//   pierced and 0.97-1.17 either side of the middle, the levers leaning in to 1.2 at 4.0, the lettering;
// - Grand Fond Funitel, Val Thorens (Flickr), both long sides, 15-17 px/m: half lengths 1.2
//   (roof), 1.47 (belt) and 1.2 (floor), half widths 1.18, 1.28 and 1.15, the roof's edge at 2.38,
//   the legs' feet 2.1 m long, two grips to a rope about 1.3 m apart.
// With the rope's height left free the fit puts it at 3.86 and the cabin 8% larger, the game's 3.55 makes it
// 2% smaller than drawn; the photographs are too small to tell, so the cabin is drawn between the two.

import type { CabinSpec } from "./cabinKit.ts";
import { bar, disc, roundRect } from "./cableCabins.ts";
import { lodBar } from "./lodAir.ts";
import { LOD_GLASS, LOD_PALETTE, lodPolygon } from "./lodKit.ts";
import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";

type Pt = readonly [number, number];

const ROPE = 3.55;
const SILL = 0.42;
const GAP = 3.2;
/** The highest point, a datum of the game's: the levers' wheels (photographed about 0.15 lower). */
const TOP = 4.205;
const ROOF = 2.38;
const CORNER = 0.17;

const PALETTE: Record<string, MaterialSpec> = {
  body: { color: "#e6e9ea", metallic: 0.05, roughness: 0.4 },
  bumper: { color: "#20349b", metallic: 0.05, roughness: 0.5 },
  glass: { color: "#1f292e", metallic: 0.3, roughness: 0.06, glass: true },
  frame: { color: "#15181b", metallic: 0.2, roughness: 0.5 },
  slat: { color: "#8d9499", metallic: 0.3, roughness: 0.5 },
  hanger: { color: "#74818a", metallic: 0.35, roughness: 0.5 },
  leg: { color: "#454d53", metallic: 0.35, roughness: 0.5 },
  gear: { color: "#33393e", metallic: 0.35, roughness: 0.5 },
  cover: { color: "#c3cacd", metallic: 0.35, roughness: 0.35 },
  hatch: { color: "#596168", metallic: 0.3, roughness: 0.45 },
  yellow: { color: "#d9b021", metallic: 0.02, roughness: 0.6 },
  orange: { color: "#ee8a1d", metallic: 0.02, roughness: 0.5 },
  sky: { color: "#1c77c3", metallic: 0.02, roughness: 0.5 },
};

/** Half length and half width by height: widest at the bumpers, leaning in to the floor and the roof. */
const HULL: ReadonlyArray<readonly [y: number, hx: number, hz: number]> = [
  [0.035, 1.16, 1.11], [0.08, 1.23, 1.17], [0.58, 1.38, 1.255], [0.87, 1.455, 1.283], [1.23, 1.47, 1.285],
  [1.65, 1.42, 1.265], [2.02, 1.32, 1.235], [2.28, 1.21, 1.195], [ROOF, 1.14, 1.14],
];

export function funitelHalf(y: number): [number, number] {
  for (let i = 0; i + 1 < HULL.length; i++) {
    const [a, b] = [HULL[i]!, HULL[i + 1]!];
    if (y <= b[0]) {
      const t = (y - a[0]) / (b[0] - a[0]);
      return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
  }
  const l = HULL[HULL.length - 1]!;
  return [l[1], l[2]];
}

type Face = "+x" | "-x" | "+z" | "-z";
const NORMAL: Record<Face, Vec3> = { "+x": [1, 0, 0], "-x": [-1, 0, 0], "+z": [0, 0, 1], "-z": [0, 0, -1] };

/** A point of a face: `u` to the right as read from outside, height y, `out` metres proud of the hull. */
function at(f: Face, u: number, y: number, out: number): Vec3 {
  const [hx, hz] = funitelHalf(y);
  switch (f) {
    case "+x": return [hx + out, y, -u];
    case "-x": return [-hx - out, y, u];
    case "+z": return [u, y, hz + out];
    case "-z": return [-u, y, -hz - out];
  }
}

const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);

/** An edge by height. */
type Edge = number | ((y: number) => number);
const edge = (e: Edge, y: number): number => (typeof e === "number" ? e : e(y));

/** A field on a face following its curve; with `rim`, a plate standing on the hull with its four flanks. */
function field(m: MeshBuilder, mat: string, f: Face, u0: Edge, u1: Edge, y0: number, y1: number, out: number, rim = false, more: readonly number[] = []): void {
  const ys = [y0, ...[...HULL.map((r) => r[0]), ...more].filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6).sort((a, b) => a - b), y1];
  const n = NORMAL[f];
  const p = (e: Edge, y: number, o: number): Vec3 => at(f, edge(e, y), y, o);
  const right: Vec3 = f === "+x" ? [0, 0, -1] : f === "-x" ? [0, 0, 1] : f === "+z" ? [1, 0, 0] : [-1, 0, 0];
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    quad(m, mat, p(u0, a, out), p(u1, a, out), p(u1, b, out), p(u0, b, out), n);
    if (rim) {
      quad(m, mat, p(u1, a, out), p(u1, a, -0.01), p(u1, b, -0.01), p(u1, b, out), right);
      quad(m, mat, p(u0, a, out), p(u0, a, -0.01), p(u0, b, -0.01), p(u0, b, out), [-right[0], 0, -right[2]]);
    }
  }
  if (rim) for (const [y, s] of [[y0, -1], [y1, 1]] as const) quad(m, mat, p(u0, y, out), p(u1, y, out), p(u1, y, -0.01), p(u0, y, -0.01), [0, s, 0]);
}

// ---------------------------------------------------------------------------
// the cabin

/** The end pane's half width by height, its head's corners rounded. */
const PANE_HEAD = 2.28;
const paneHalf = (by: number) => (y: number): number => {
  const w = 1.07 - (y - 1.23) * 0.13 - by;
  const over = y - (PANE_HEAD - by - 0.1);
  return over > 0 ? w - 0.1 + Math.sqrt(Math.max(0, 0.01 - over * over)) : w;
};
const PANE_YS = [0.1, 0.065, 0.03, 0.01].map((d) => PANE_HEAD - d);
/** The side windows reach from corner post to corner post. */
const sideEdge = (by: number) => (y: number): number => funitelHalf(y)[0] - CORNER - 0.02 - by;

function hull(m: MeshBuilder): void {
  const ring = (i: number) => roundRect(HULL[i]![1], HULL[i]![2], CORNER, 4);
  m.cap("body", ring(0), HULL[0]![0], false);
  for (let i = 0; i + 1 < HULL.length; i++) m.loft("body", ring(i), HULL[i]![0], ring(i + 1), HULL[i + 1]![0], i + 2 === HULL.length);
}

function end(m: MeshBuilder, f: Face): void {
  m.scope("pane", () => {
    const rim = paneHalf(0);
    const g = paneHalf(0.03);
    field(m, "frame", f, (y) => -rim(y), rim, 1.0, PANE_HEAD, 0.006, true, PANE_YS);
    field(m, "glass", f, (y) => -g(y), g, 1.16, PANE_HEAD - 0.03, 0.012, true, PANE_YS.map((y) => y - 0.03));
  });
  // between the bumpers the black goes on down, with two bright slats
  m.scope("grille", () => {
    field(m, "frame", f, -0.68, 0.68, 0.84, 1.19, 0.024, true);
    for (const y of [0.915, 1.005]) field(m, "slat", f, -0.56, 0.56, y, y + 0.018, 0.034, true);
  });
  m.scope("lettering", () => lettering(m, f));
}

/** A blue bumper round one corner, bevelled above and below, its ends rounded off. */
function bumper(m: MeshBuilder, sx: number, sz: number): void {
  const [hx, hz] = funitelHalf(1.05);
  const [cx, cz] = [hx - CORNER, hz - CORNER];
  const path: Array<{ x: number; z: number; n: Pt; k: number }> = [{ x: hx, z: 0.56, n: [1, 0], k: 0.35 }, { x: hx, z: 0.63, n: [1, 0], k: 1 }];
  for (let i = 0; i <= 4; i++) {
    const n: Pt = [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)];
    path.push({ x: cx + CORNER * n[0], z: cz + CORNER * n[1], n, k: 1 });
  }
  path.push({ x: hx - 0.42, z: hz, n: [0, 1], k: 1 }, { x: hx - 0.47, z: hz, n: [0, 1], k: 0.35 });
  const sec: Pt[] = [[-0.02, 0.87], [0.045, 0.885], [0.075, 0.95], [0.075, 1.15], [0.045, 1.22], [-0.02, 1.235]];
  const pt = (p: (typeof path)[number], [o, y]: Pt): Vec3 => {
    const out = o < 0 ? o : o * p.k;
    return [sx * (p.x + p.n[0] * out), 1.05 + (y - 1.05) * (p.k < 1 ? 0.72 : 1), sz * (p.z + p.n[1] * out)];
  };
  for (let i = 0; i + 1 < path.length; i++) {
    const [a, b] = [path[i]!, path[i + 1]!];
    const n: Pt = [a.n[0] + b.n[0], a.n[1] + b.n[1]];
    for (let k = 0; k + 1 < sec.length; k++) {
      const [s, t] = [sec[k]!, sec[k + 1]!];
      const [dy, dn] = [t[1] - s[1], t[0] - s[0]];
      quad(m, "bumper", pt(a, s), pt(b, s), pt(b, t), pt(a, t), [sx * n[0] * dy, -2 * dn, sz * n[1] * dy]);
    }
  }
  for (const [p, n] of [[path[0]!, [0, 0, -sz]], [path[path.length - 1]!, [-sx, 0, 0]]] as const) {
    const q = sec.map((s) => pt(p, s));
    m.facets("bumper", q.slice(2).flatMap((c, i) => [q[0]!, q[i + 1]!, c]), [...n]);
  }
}

const DOOR = 0.78;
const DOOR_HEAD = 2.21;

/** The platform side: two glazed leaves down to the sill, a pane either side of them over the white. */
function doorSide(m: MeshBuilder): void {
  const f: Face = "+z";
  m.scope("side panes", () => {
    for (const k of [-1, 1]) {
      const e = (by: number): [Edge, Edge] => { const o = (y: number): number => k * sideEdge(by)(y); const i = k * (DOOR + 0.03 + by); return k > 0 ? [i, o] : [o, i]; };
      field(m, "frame", f, ...e(0), 0.86, DOOR_HEAD, 0.006, true);
      field(m, "glass", f, ...e(0.025), 0.89, DOOR_HEAD - 0.03, 0.012, true);
    }
  });
  m.scope("doors", () => {
    field(m, "frame", f, -DOOR - 0.03, DOOR + 0.03, 0.12, DOOR_HEAD + 0.004, 0.008, true);
    for (const k of [-1, 1]) m.scope(k > 0 ? "right leaf" : "left leaf", () => {
      const u = (a: number, b: number): [number, number] => (k > 0 ? [a, b] : [-b, -a]);
      field(m, "glass", f, ...u(0.07, DOOR - 0.07), SILL + 0.09, DOOR_HEAD - 0.07, 0.02);
      field(m, "gear", f, ...u(0.012, 0.07), SILL + 0.01, DOOR_HEAD, 0.035, true);
      field(m, "gear", f, ...u(DOOR - 0.07, DOOR), SILL + 0.01, DOOR_HEAD, 0.035, true);
      field(m, "gear", f, ...u(0.07, DOOR - 0.07), SILL + 0.01, SILL + 0.09, 0.035, true);
      field(m, "gear", f, ...u(0.07, DOOR - 0.07), DOOR_HEAD - 0.07, DOOR_HEAD, 0.035, true);
    });
    field(m, "gear", f, -1.0, 1.0, DOOR_HEAD + 0.005, DOOR_HEAD + 0.065, 0.05, true);
  });
  m.scope("sill", () => {
    const z = funitelHalf(SILL)[1];
    block(m, "steel", -DOOR, DOOR, SILL - 0.04, SILL, z - 0.03, z + 0.07);
    field(m, "gear", f, -DOOR, DOOR, 0.17, SILL - 0.045, 0.03, true);
  });
}

function windowSide(m: MeshBuilder): void {
  const [a, b] = [sideEdge(0), sideEdge(0.03)];
  field(m, "frame", "-z", (y) => -a(y), a, 0.86, DOOR_HEAD, 0.006, true);
  field(m, "glass", "-z", (y) => -b(y), b, 0.89, DOOR_HEAD - 0.03, 0.012, true);
}

// the resort's lettering, black over a sun half orange, half blue: each letter as strokes in cells of
// its x-height, [x, y] from its foot
const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i): Pt => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const O = arc(0.45, 0.5, 0.45, 0, 360, 10);
const LETTERS: Record<string, { w: number; strokes: readonly (readonly Pt[])[] }> = {
  V: { w: 1.15, strokes: [[[0, 1.5], [0.57, 0], [1.15, 1.5]]] },
  T: { w: 1.1, strokes: [[[0, 1.45], [1.1, 1.45]], [[0.55, 1.45], [0.55, 0]]] },
  a: { w: 0.9, strokes: [O, [[0.9, 1], [0.9, 0]]] },
  l: { w: 0.1, strokes: [[[0.05, 1.5], [0.05, 0]]] },
  h: { w: 0.8, strokes: [[[0.05, 1.5], [0.05, 0]], [[0.05, 0.6], ...arc(0.42, 0.6, 0.37, 150, 0, 4), [0.79, 0]]] },
  o: { w: 0.9, strokes: [O] },
  r: { w: 0.5, strokes: [[[0.05, 1], [0.05, 0]], [[0.05, 0.6], [0.2, 0.88], [0.5, 0.97]]] },
  e: { w: 0.9, strokes: [[[0.05, 0.5], [0.88, 0.5], ...arc(0.45, 0.5, 0.43, 30, 320, 8)]] },
  n: { w: 0.8, strokes: [[[0.05, 1], [0.05, 0]], [[0.05, 0.6], ...arc(0.42, 0.6, 0.37, 150, 0, 4), [0.79, 0]]] },
  s: { w: 0.7, strokes: [[[0.66, 0.85], [0.4, 0.98], [0.1, 0.82], [0.15, 0.58], [0.58, 0.42], [0.64, 0.18], [0.35, 0.02], [0.04, 0.15]]] },
};

function lettering(m: MeshBuilder, f: Face): void {
  const n = NORMAL[f];
  const [cu, cy, r] = [0.27, 0.305, 0.19];
  for (const [mat, a0, dy] of [["orange", 0, 0.025], ["sky", 180, -0.025]] as const) {
    const p = arc(cu, cy + dy, r, a0, a0 + 180, 12).map(([u, y]) => at(f, u, y, 0.005));
    m.facets(mat, p.slice(2).flatMap((q, i) => [p[0]!, p[i + 1]!, q]), n);
  }
  const write = (text: string, u0: number, y0: number, x: number, gap: number): void => {
    let u = u0;
    const t = 0.018;
    for (const c of text) {
      const g = LETTERS[c]!;
      for (const s of g.strokes) for (let i = 0; i + 1 < s.length; i++) {
        const [a, b] = [s[i]!, s[i + 1]!].map(([gx, gy]): Pt => [u + gx * x, y0 + gy * x]) as [Pt, Pt];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [dx, dy] = [((b[0] - a[0]) / l) * t, ((b[1] - a[1]) / l) * t];
        // every other stroke a hair prouder, so that joints never share a plane
        const o = 0.009 + (i % 2) * 0.0015 + g.strokes.indexOf(s) * 0.003;
        const p = ([v, y]: Pt, e: number, k: number): Vec3 => at(f, v + dx * e * 0.6 - dy * k, y + dy * e * 0.6 + dx * k, o);
        quad(m, "frame", p(a, -1, -1), p(b, 1, -1), p(b, 1, 1), p(a, -1, 1), n);
      }
      u += (g.w + gap) * x;
    }
  };
  write("Val", -0.37, 0.375, 0.106, 0.4);
  write("Thorens", -0.5, 0.2, 0.106, 0.4);
}

function cabin(m: MeshBuilder): void {
  m.scope("shell", () => hull(m));
  m.scope("front end", () => end(m, "+x"));
  m.scope("rear end", () => end(m, "-x"));
  m.scope("platform side", () => doorSide(m));
  m.scope("window side", () => windowSide(m));
  m.scope("bumpers", () => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) bumper(m, sx, sz); });
  m.scope("feet", () => {
    for (const x of [-0.92, 0.92]) for (const z of [-0.74, 0.74]) {
      const foot = Array.from({ length: 10 }, (_, i): [number, number] => [x + 0.07 * Math.cos((i * Math.PI) / 5), z - 0.07 * Math.sin((i * Math.PI) / 5)]);
      m.cap("gear", foot, 0, false);
      m.prism("gear", foot, 0, 0.05);
    }
    // the skids the cabin is led by in the stations
    for (const z of [-0.42, 0.42]) block(m, "gear", -0.85, 0.85, 0.015, 0.05, z - 0.04, z + 0.04);
  });
}

// ---------------------------------------------------------------------------
// the roof and the hanger

/** A convex plate in the x-y or z-y plane, extruded between two places along the other axis. */
function slab(m: MeshBuilder, mat: string, plane: "x" | "z", pts: readonly Pt[], a: number, b: number): void {
  const p = (t: number) => pts.map(([u, y]): Vec3 => (plane === "x" ? [u, y, t] : [t, y, u]));
  m.slab(mat, p(b), plane === "x" ? [0, 0, a - b] : [a - b, 0, 0]);
}

function roof(m: MeshBuilder): void {
  block(m, "hatch", -0.55, 0.55, ROOF - 0.01, 2.72, -0.93, 0.93);
  // the bright cover on the door side, the hatch with its yellow edge on the other: both sloped at the ends
  const sec = (y0: number, y: number): Pt[] => [[-0.98, y0], [0.98, y0], [0.76, y], [-0.76, y]];
  slab(m, "cover", "x", sec(ROOF - 0.015, 2.76), 0.03, 0.72);
  slab(m, "hatch", "x", sec(ROOF - 0.02, 2.74), -0.72, -0.03);
  for (const s of [-1, 1]) {
    const x = (y: number): number => s * (0.98 - ((y - ROOF + 0.02) / 0.38) * 0.22 + 0.006);
    quad(m, "yellow", [x(2.42), 2.42, -0.68], [x(2.42), 2.42, -0.08], [x(2.48), 2.48, -0.08], [x(2.48), 2.48, -0.68], [s, 0.4, 0]);
    quad(m, "slat", [x(2.63), 2.63, -0.6], [x(2.6), 2.6, -0.38], [x(2.63), 2.63, -0.16], [x(2.655), 2.655, -0.38], [s, 0.4, 0]);
  }
}

/** A leg's side view, right half [x, y]: the neck under the beam, flaring into a foot as long as the roof. */
const LEG_OUT: readonly Pt[] = [[0.2, 3.44], [0.2, 3.05], [0.25, 2.91], [0.42, 2.76], [0.98, 2.57], [1.08, 2.51], [1.08, 2.42]];
const LEG_IN: readonly Pt[] = [[0, 3.44], [0, 3.05], [0, 2.9], [0.16, 2.72], [0.6, 2.56], [0.78, 2.5], [0.8, 2.42]];
/** The legs' two cheeks either side of the middle, and what they stand on. */
export const LEG_Z = [0.97, 1.17] as const;

function cheek(m: MeshBuilder, k: number, za: number, zb: number): void {
  const p = ([x, y]: Pt, z: number): Vec3 => [k * x, y, z];
  const [z0, z1] = [Math.min(za, zb), Math.max(za, zb)];
  for (let i = 0; i + 1 < LEG_OUT.length; i++) {
    const [a, b, c, d] = [LEG_OUT[i]!, LEG_OUT[i + 1]!, LEG_IN[i + 1]!, LEG_IN[i]!];
    for (const [z, n] of [[z0, -1], [z1, 1]] as const) quad(m, "leg", p(a, z), p(b, z), p(c, z), p(d, z), [0, 0, n]);
    const n: Pt = [a[1] - b[1], b[0] - a[0]];
    quad(m, "leg", p(a, z0), p(b, z0), p(b, z1), p(a, z1), [k * n[0], n[1], 0]);
    if (c[0] > 0) {
      const o: Pt = [d[1] - c[1], c[0] - d[0]];
      quad(m, "leg", p(d, z0), p(c, z0), p(c, z1), p(d, z1), [-k * o[0], -o[1], 0]);
    }
  }
}

function leg(m: MeshBuilder, s: number): void {
  const z = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
  for (const k of [-1, 1]) for (const [a, b] of [[LEG_Z[0], LEG_Z[0] + 0.04], [LEG_Z[1] - 0.04, LEG_Z[1]]] as const) cheek(m, k, s * a, s * b);
  // the rungs between the cheeks: seen from the ends, daylight between them
  const gap = z(LEG_Z[0] + 0.035, LEG_Z[1] - 0.035);
  for (const y of [2.93, 3.01, 3.09, 3.18, 3.27, 3.37]) block(m, "leg", -0.16, 0.16, y, y + 0.045, ...gap);
  block(m, "leg", -0.36, 0.36, 2.71, 2.83, ...gap);
  // the rail the foot is bolted to, and its bolts
  block(m, "gear", -1.12, 1.12, 2.3, 2.43, ...z(LEG_Z[0] - 0.02, LEG_Z[1] + 0.02));
  for (const x of [-0.94, 0.94]) block(m, "gear", x - 0.07, x + 0.07, 2.43, 2.49, ...z(LEG_Z[0] + 0.045, LEG_Z[1] - 0.045));
  // the haunch under the beam and the damper hung inside the leg
  slab(m, "leg", "z", ([[0.74, 3.41], [0.97, 3.24], [0.97, 3.41]] as const).map(([a, y]): Pt => [s * a, y]), -0.05, 0.05);
  bar(m, "gear", [0.13, 3.42, s * 0.85], [0.13, 3.18, s * 0.85], 0.012);
  block(m, "gear", 0.05, 0.21, 3.1, 3.2, ...z(0.74, 0.95));
}

/** The grips' places along each rope. */
export const GRIP_X = 0.65;

function grip(m: MeshBuilder, x: number, s: number): void {
  const zr = (s * GAP) / 2;
  const z = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
  m.scope("jaws", () => {
    disc(m, "gear", "x", zr, ROPE, 0.075, x - 0.15, x + 0.15, 10);
    // the tongues that lead the rope over the towers' wheels
    for (const k of [-1, 1]) {
      const r = (q: number): [number, number][] => Array.from({ length: 8 }, (_, i): [number, number] => [zr + q * Math.cos((i * Math.PI) / 4), ROPE + q * Math.sin((i * Math.PI) / 4)]);
      const [a, b] = [r(0.055), r(0.03)];
      if (k > 0) m.sweep("gear", "x", a, x + 0.15, b, x + 0.42); else m.sweep("gear", "x", b, x - 0.42, a, x - 0.15);
    }
    block(m, "gear", x - 0.12, x + 0.12, ROPE - 0.13, ROPE - 0.02, ...z(1.4, 1.6));
  });
  m.scope("spring", () => {
    disc(m, "slat", "x", s * 1.42, 3.7, 0.05, x - 0.2, x + 0.2, 10);
    for (const k of [-1, 1]) disc(m, "gear", "x", s * 1.42, 3.7, 0.065, x + k * 0.2 - 0.025, x + k * 0.2 + 0.025, 10);
  });
  m.scope("lever", () => {
    // two cheeks leaning in over the beam to the wheel that rides the stations' rail
    const pts = ([[1.33, 3.58], [1.6, 3.58], [1.41, 3.96], [1.31, 4.07], [1.18, 4.06], [1.17, 3.9]] as const).map(([a, y]): Pt => [s * a, y]);
    for (const k of [-1, 1]) slab(m, "gear", "z", pts, x + k * 0.075 - 0.02, x + k * 0.075 + 0.02);
    block(m, "gear", x - 0.06, x + 0.06, 3.72, 3.92, ...z(1.3, 1.42));
    disc(m, "gear", "z", x, TOP - 0.1, 0.1, ...z(1.12, 1.19), 14);
    disc(m, "slat", "z", x, TOP - 0.1, 0.04, ...z(1.1, 1.12), 8);
    disc(m, "gear", "z", x, TOP - 0.1, 0.03, ...z(1.19, 1.32), 6);
    block(m, "gear", x - 0.045, x + 0.045, 3.66, 3.82, ...z(1.6, 1.67));
    block(m, "gear", x - 0.045, x + 0.045, 3.66, 3.72, ...z(1.5, 1.6));
  });
}

function hanger(m: MeshBuilder): void {
  m.scope("beam", () => {
    slab(m, "hanger", "z", [[-1.12, 3.42], [1.12, 3.42], [1.5, 3.54], [1.5, 3.64], [-1.5, 3.64], [-1.5, 3.54]], -0.21, 0.21);
    block(m, "hanger", -0.28, 0.28, 3.63, 3.665, -1.36, 1.36);
    block(m, "hanger", -0.26, 0.26, 3.4, 3.425, -1.1, 1.1);
    for (const x of [-0.235, 0.235]) for (const z of [-0.5, 0, 0.5]) block(m, "hanger", x - 0.03, x + 0.03, 3.42, 3.64, z - 0.012, z + 0.012);
  });
  m.scope("housing", () => {
    slab(m, "hanger", "z", [[-0.3, 3.66], [0.31, 3.66], [0.08, 3.81], [-0.27, 3.81]], -0.32, 0.32);
    m.prism("cover", Array.from({ length: 12 }, (_, i): [number, number] => [0.12 * Math.cos((i * Math.PI) / 6), -0.08 - 0.12 * Math.sin((i * Math.PI) / 6)]), 3.8, 3.9);
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "platform side" : "far side", () => {
    m.scope("leg", () => leg(m, s));
    // the longitudinal beam that carries the rope's two grips
    m.scope("grip beam", () => {
      const p: Pt[] = [[-1.0, 3.5], [-0.8, 3.43], [0.8, 3.43], [1.0, 3.5], [1.0, 3.58], [-1.0, 3.58]];
      slab(m, "gear", "x", p, Math.min(s * 1.31, s * 1.47), Math.max(s * 1.31, s * 1.47));
    });
    for (const k of [1, -1]) m.scope(k > 0 ? "front grip" : "rear grip", () => grip(m, k * GRIP_X, s));
  });
}

export function drawPomaFunitel(m: MeshBuilder): void {
  m.scope("body", () => cabin(m));
  m.scope("roof", () => roof(m));
  m.scope("hanger", () => hanger(m));
}

/** The distant model: the leaning body, one pane an end, the blue bumpers, the flared legs, the beam and the grips. */
export function pomaFunitelLod(palette: Record<string, MaterialSpec>): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...palette });
  const ys = [0, 1.05, ROOF] as const;
  const half = (y: number): [number, number] => (y === 0 ? [1.17, 1.14] : funitelHalf(y));
  /** The straight-sided body the bands lie on. */
  const flat = (y: number): [number, number] => {
    const [a, b] = y < ys[1] ? [ys[0], ys[1]] : [ys[1], ys[2]];
    const [p, q] = [half(a), half(b)];
    const t = (y - a) / (b - a);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  };
  /** A quad on an end (x) or a side (z), its half widths at foot and head. */
  const on = (mat: string, ax: "x" | "z", s: number, y0: number, y1: number, a: Pt, b: Pt, d: number): void => {
    const p = (u: number, y: number): Vec3 => (ax === "x" ? [s * (flat(y)[0] + d), y, u] : [u, y, s * (flat(y)[1] + d)]);
    lodPolygon(m, mat, [p(a[0], y0), p(a[1], y0), p(b[1], y1), p(b[0], y1)], ax === "x" ? [s, 0, 0] : [0, 0, s]);
  };
  m.scope("body", () => {
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) {
      const [a, b] = [flat(ys[i]!), flat(ys[i + 1]!)];
      on("body", "x", s, ys[i]!, ys[i + 1]!, [-a[1], a[1]], [-b[1], b[1]], 0);
      on("body", "z", s, ys[i]!, ys[i + 1]!, [-a[0], a[0]], [-b[0], b[0]], 0);
    }
    const [b, t] = [half(0), half(ROOF)];
    lodPolygon(m, "body", [[-b[0], 0, -b[1]], [b[0], 0, -b[1]], [b[0], 0, b[1]], [-b[0], 0, b[1]]], [0, -1, 0]);
    lodPolygon(m, "hatch", [[-t[0], ROOF, -t[1]], [t[0], ROOF, -t[1]], [t[0], ROOF, t[1]], [-t[0], ROOF, t[1]]], [0, 1, 0]);
    for (const s of [-1, 1]) {
      on(LOD_GLASS, "x", s, 1.06, 2.28, [-1.07, 1.07], [-0.92, 0.92], 0.03);
      for (const k of [-1, 1]) on("bumper", "x", s, 0.87, 1.23, [k * 0.58, k * 1.32], [k * 0.58, k * 1.32], 0.1);
    }
    on(LOD_GLASS, "z", -1, 1.06, 2.21, [-1.29, 1.29], [-1.02, 1.02], 0.03);
    on(LOD_GLASS, "z", 1, 1.06, 2.21, [-1.29, 1.29], [-1.02, 1.02], 0.03);
    on(LOD_GLASS, "z", 1, 0.2, 1.04, [-DOOR, DOOR], [-DOOR, DOOR], 0.03);
  });
  m.scope("hanger", () => {
    for (const s of [-1, 1]) {
      lodBar(m, "leg", [0, 2.8, s * 1.07], [0, 3.45, s * 1.07], 0.17, 3);
      for (const n of [-1, 1]) lodPolygon(m, "leg", [[-1.08, 2.36, s * 1.07], [1.08, 2.36, s * 1.07], [0.2, 2.9, s * 1.07], [-0.2, 2.9, s * 1.07]], [0, 0, n]);
      // the grips along the rope: a three-sided bar, mirrored so that the ropes stay over the middle
      const sec = ([[1.34, 3.6], [1.67, 3.57], [1.5, 3.42]] as const).map(([z, y]): Pt => [s * z, y]);
      ([[0, 1, 0], [0, -1, s], [0, -1, -s]] as const).forEach((n, k) => {
        const [a, b] = [sec[k]!, sec[(k + 1) % 3]!];
        lodPolygon(m, "gear", [[-1.05, a[1], a[0]], [1.05, a[1], a[0]], [1.05, b[1], b[0]], [-1.05, b[1], b[0]]], [...n]);
      });
      for (const e of [-1, 1]) lodPolygon(m, "gear", sec.map(([z, y]): Vec3 => [e * 1.05, y, z]), [e, 0, 0]);
      // the levers as plates leaning in, seen from both sides
      for (const n of [-1, 1]) for (const x of [-GRIP_X, GRIP_X]) lodPolygon(m, "gear", [[x - 0.13, 3.6, s * 1.48], [x + 0.13, 3.6, s * 1.48], [x + 0.13, TOP, s * 1.2], [x - 0.13, TOP, s * 1.2]], [0, 0, n]);
    }
    for (const n of [-1, 1]) {
      lodPolygon(m, "hanger", [[n * 0.22, 3.42, -1.1], [n * 0.22, 3.42, 1.1], [n * 0.22, 3.66, 1.5], [n * 0.22, 3.66, -1.5]], [n, 0, 0]);
      lodPolygon(m, "hanger", [[-0.22, n > 0 ? 3.66 : 3.42, -1.3], [0.22, n > 0 ? 3.66 : 3.42, -1.3], [0.22, n > 0 ? 3.66 : 3.42, 1.3], [-0.22, n > 0 ? 3.66 : 3.42, 1.3]], [0, n, 0]);
    }
  });
  return m;
}

/** The cabin's spec: its datums and ropes as every kit cabin states them, its drawing this module's own. */
export function pomaFunitelSpec(): CabinSpec {
  return {
    hx: 1.47, hz: 1.285, corner: CORNER, sill: SILL,
    stations: [[0.035, 0.2, "body"], [ROOF, 0.2, "body"]],
    glass: { y0: 0.89, y1: 2.25 },
    posts: { xs: [], zs: [], mat: "body" },
    doors: { x: [[-DOOR, DOOR]], y1: DOOR_HEAD, mat: "frame" },
    hanger: { kind: "funitel", rope: ROPE, gap: GAP, gripX: GRIP_X },
    palette: PALETTE,
    own: { draw: drawPomaFunitel, lod: pomaFunitelLod },
  };
}
