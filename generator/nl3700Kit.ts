// What the NS 3700's engine (nl3700Engine.ts) and tender (nl3700Tender.ts) share:
// 3737's paints, the sheet cut to any outline, painted bands, lettering and the
// oil lamp of the Dutch State Railways. See nl3700.ts and docs/models/world-steam.md.

import { ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

/** NS olive green as 3737 carries it in the museum, the black works, the red beams. */
export const GREEN = "#3a4a28";
export const BLACK = "#1b1c1e";
export const RED = "#c8281c";

export const PALETTE: Record<string, MaterialSpec> = {
  paint: mat(GREEN, 0.4),
  wheel: mat("#202225", 0.55),
  frame: mat("#1d1f21", 0.65),
  beam: mat(RED, 0.5),
  smokebox: mat("#1c1c1e", 0.6),
  black: mat("#17181a", 0.7),
  // the sheets' dark bands inside their edges
  band: mat("#191c14", 0.5),
  roof: mat("#2a2b28", 0.85),
  interior: mat("#14150f", 0.9),
  plate: mat("#17130f", 0.5),
  plateText: { color: "#e0bd62", metallic: 0.45, roughness: 0.35 },
  white: mat("#e9e2cf", 0.5),
  // the polished dome, safety valve casing, splasher beading and lamps
  brass: { color: "#cfa645", metallic: 0.65, roughness: 0.25 },
  copper: { color: "#bf7344", metallic: 0.6, roughness: 0.3 },
  teak: mat("#8a4a22", 0.45),
  steel: { color: "#9a9ea3", metallic: 0.45, roughness: 0.35 },
  doorRing: { color: "#b3b7bb", metallic: 0.5, roughness: 0.3 },
  // the cylinders' planished sheets
  casing: { color: "#3b3d40", metallic: 0.5, roughness: 0.3 },
  rod: { color: "#c3c6c9", metallic: 0.45, roughness: 0.3 },
  tyre: { color: "#4b4e52", metallic: 0.35, roughness: 0.45 },
  // the same clear glass, showing red at the tail of a train
  lampTail: { color: "#efe9dc", roughness: 0.2, lamp: { role: "tail", lit: "#ff3a2a" } },
  coal: { color: "#2e2f32", metallic: 0.15, roughness: 0.6 },
  coalLump: { color: "#4c4d52", metallic: 0.2, roughness: 0.45 },
};

export const NUMBER = "3737";

/** A station of a sheet: source x, its lower and its upper edge. */
export interface Station { x: number; lo: number; hi: number }

/**
 * A sheet on side s, its outer face at |z| = z and `depth` thick, between the
 * lower and upper edges of its stations: any outline a wavy edge, a cut-out or a
 * step needs, without walls inside it. Two stations at one x make a step.
 */
export function sheet(t: Steam, mt: string, s: number, list: readonly Station[], z: number, depth = 0.03): void {
  const m = t.m;
  const [zo, zi] = [s * z, s * (z - depth)];
  const P = (x: number, y: number, w: number): Vec3 => [t.X(x), y, w];
  const tris = (p: Vec3[], n: Vec3) => m.facets(mt, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
  const wall = (x: number, y0: number, y1: number, e: number) => {
    if (Math.abs(y1 - y0) > 1e-6) tris([P(x, y0, zo), P(x, y1, zo), P(x, y1, zi), P(x, y0, zi)], [e, 0, 0]);
  };
  for (let i = 0; i + 1 < list.length; i++) {
    const a = list[i]!;
    const b = list[i + 1]!;
    if (b.x - a.x < 1e-6) {
      // a step: the wall looks away from the side that has the sheet
      wall(a.x, a.lo, b.lo, b.lo > a.lo ? -1 : 1);
      wall(a.x, a.hi, b.hi, b.hi > a.hi ? 1 : -1);
      continue;
    }
    tris([P(a.x, a.lo, zo), P(b.x, b.lo, zo), P(b.x, b.hi, zo), P(a.x, a.hi, zo)], [0, 0, s]);
    tris([P(a.x, a.lo, zi), P(b.x, b.lo, zi), P(b.x, b.hi, zi), P(a.x, a.hi, zi)], [0, 0, -s]);
    tris([P(a.x, a.hi, zo), P(b.x, b.hi, zo), P(b.x, b.hi, zi), P(a.x, a.hi, zi)], [b.hi - a.hi, b.x - a.x, 0]);
    tris([P(a.x, a.lo, zo), P(b.x, b.lo, zo), P(b.x, b.lo, zi), P(a.x, a.lo, zi)], [a.lo - b.lo, a.x - b.x, 0]);
  }
  const first = list[0]!;
  const last = list[list.length - 1]!;
  wall(first.x, first.lo, first.hi, 1);
  wall(last.x, last.lo, last.hi, -1);
}

/** The convex outline (u, v) as one flat face in `at`'s plane facing `normal`: a pane or plate laid on a sheet. */
export function face(t: Steam, mt: string, outline: readonly Pt[], at: (u: number, v: number) => Vec3, normal: Vec3): void {
  const p = outline.map(([u, v]) => at(u, v));
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  t.m.facets(mt, pts, normal);
}

/** The convex outline (x, y) laid on side s at |z| = z, looking outward. */
export function sideFace(t: Steam, mt: string, s: number, outline: readonly Pt[], z: number): void {
  face(t, mt, outline, (x, y) => [t.X(x), y, s * z], [0, 0, s]);
}

/** A painted band `w` wide along the closed (u, v) polyline, as triangles in `at`'s plane facing `normal`; each corner mitred. */
export function bandLoop(t: Steam, mt: string, pts: readonly Pt[], w: number, at: (u: number, v: number) => Vec3, normal: Vec3): void {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i]!;
    const q = pts[(i + 1) % n]!;
    area += p[0] * q[1] - q[0] * p[1];
  }
  const turn = area > 0 ? 1 : -1;
  const inner = pts.map((p, i): Pt => {
    const a = pts[(i + n - 1) % n]!;
    const b = pts[(i + 1) % n]!;
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]);
    const lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    // the inward normals of the two edges that meet here
    const na: Pt = [(-turn * (p[1] - a[1])) / la, (turn * (p[0] - a[0])) / la];
    const nb: Pt = [(-turn * (b[1] - p[1])) / lb, (turn * (b[0] - p[0])) / lb];
    const k = w / (1 + na[0] * nb[0] + na[1] * nb[1]);
    return [p[0] + (na[0] + nb[0]) * k, p[1] + (na[1] + nb[1]) * k];
  });
  const out: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const p = at(pts[i]![0], pts[i]![1]);
    const q = at(pts[j]![0], pts[j]![1]);
    const r = at(inner[j]![0], inner[j]![1]);
    const o = at(inner[i]![0], inner[i]![1]);
    out.push(p, q, r, p, r, o);
  }
  t.m.facets(mt, out, normal);
}

/** Lettering on side s centred on source x, its foot at y, reading from outside at |z| = z. */
export function sideText(t: Steam, mt: string, s: number, text: string, x: number, y: number, h: number, z: number): void {
  const [w, gap] = [h * 0.58, h * 0.18];
  const width = strokeWidth(text, w, gap);
  const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
  t.m.facets(mt, strokeText(text, u0, y, h, w, gap, s < 0, h * 0.13).map(([u, v]): Vec3 => [u, v, s * z]), [0, 0, s]);
}

/** Lettering on an end face at source x looking along e, centred on z, its foot at y. */
export function endText(t: Steam, mt: string, e: number, text: string, x: number, z: number, y: number, h: number): void {
  const [w, gap] = [h * 0.6, h * 0.2];
  const width = strokeWidth(text, w, gap);
  // from ahead the text runs toward -z, from behind toward +z
  const u0 = e > 0 ? z + width / 2 : z - width / 2;
  t.m.facets(mt, strokeText(text, u0, y, h, w, gap, e > 0, h * 0.15).map(([u, v]): Vec3 => [t.X(x), v, u]), [e, 0, 0]);
}

/** An oval plate on side s, its rim `a` by `b` in `rim`, the ground in `ground`. */
export function ovalPlate(t: Steam, s: number, x: number, y: number, a: number, b: number, z: number, rim: string, ground: string): void {
  const oval = (k: number): Pt[] => ngon(18, 1, 0, 0, 0).map(([u, v]): Pt => [x + u * (a - k), y + v * (b - k)]);
  sideFace(t, rim, s, oval(0), z + 0.006);
  sideFace(t, ground, s, oval(0.018), z + 0.011);
}

/**
 * The State Railways' oil lamp: a brass drum with a copper rim round the big
 * lens, the housing behind it, the chimney and its wire handle. `x` is the lens's
 * face, y the lamp's foot, e the end it looks out of.
 * `tail`: it can show red (the lamps on the beams).
 */
export function oilLamp(t: Steam, e: number, x: number, y: number, z: number, tail = true): void {
  const m = t.m;
  const c = y + 0.2;
  m.scope("lamp", () => {
    t.box("brass", x + e * 0.03, x + e * 0.27, y, y + 0.03, z - 0.12, z + 0.12);
    t.box("brass", x + e * 0.1, x + e * 0.27, y + 0.03, y + 0.36, z - 0.11, z + 0.11);
    t.cylX("brass", x + e * 0.02, x + e * 0.13, z, c, 0.155, 12);
    t.cylY("brass", x + e * 0.18, z, y + 0.36, y + 0.46, 0.06, 6);
    t.cylY("brass", x + e * 0.18, z, y + 0.46, y + 0.52, 0.04, 6);
    const X = t.X(x);
    const lens = ngon(12, 0.128, Math.PI / 12, z, c);
    m.sweep("lampHead", "x", lens, X - e * 0.03, lens, X - e * 0.008);
    // the lens's core: the tail light when this end is the last
    if (tail) face(t, "lampTail", ngon(10, 0.06, 0, 0, 0), (u, v) => [X - e * 0.004, c + v, z + u], [e, 0, 0]);
    m.tube("copper", "x", z, c, 0.162, 0.126, X - e * 0.035, X + e * 0.002, 12, Math.PI / 12);
    for (const d of [-0.1, 0.1]) m.rod("steel", [t.X(x + e * 0.18), y + 0.34, z + d], [t.X(x + e * 0.18), y + 0.6, z + d], 0.008, 3);
    m.rod("steel", [t.X(x + e * 0.18), y + 0.6, z - 0.107], [t.X(x + e * 0.18), y + 0.6, z + 0.107], 0.008, 3);
  });
}

/** The points of a quarter of an ellipse about (cx, cy), from angle a0 to a1 in degrees, n segments. */
export function arcPts(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): Pt[] {
  return Array.from({ length: n + 1 }, (_, i): Pt => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
}

/** Rivet heads on side s at |z| = z: source (x, y) points, each a low pyramid. */
export function rivets(t: Steam, mt: string, pts: readonly Pt[], at: (u: number, v: number, h: number) => Vec3, normal: Vec3): void {
  const k = 0.013;
  const out: Vec3[] = [];
  for (const [u, v] of pts) {
    const top = at(u, v, 0.012);
    const ring = [at(u - k, v - k, 0), at(u + k, v - k, 0), at(u, v + k * 1.3, 0)];
    for (let i = 0; i < 3; i++) out.push(ring[i]!, ring[(i + 1) % 3]!, top);
  }
  t.m.facets(mt, out, normal);
}
