// The measures of the Indian Railways WP class, its two paints and the drawing tools its modules share (inWp.ts,
// inWpNose.ts, inWpBody.ts, inWpMotion.ts, inWpTender.ts). Lengths in metres along the engine from its front buffer
// heads (the tender: from its own), y up from the rail, z across (+z the right side).
//
// Measured with cameras solved together for four photographs (assets/ir-wp: 7200 at Delhi, 7161 from its right, a
// WP at Howrah in 1966, one at Moradabad from the left): the wheels on the rail (5 ft 6 in gauge, 5 ft 7 in
// drivers) and the buffer heads fix each camera, and the four agree within 4 cm on every height and width below.
// The cab, bands and tender are read from the maker's side view of 3024 (Fablok, 1959). The photographs put the
// trailing axle and the cab about a metre further back than the axles and the 13.75 m of the engine here allow;
// that metre is taken from the firebox between the third driver and the cab, nothing else is squeezed.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

export const WP = {
  /** Rear buffer heads of the engine and of the tender. */
  end: 13.75,
  tenderEnd: 9.85,
  /** Bogie, coupled and trailing axles; their wheels (3 ft 7 in, 5 ft 7 in). */
  lead: [1.7, 3.9],
  coupled: [5.9, 7.88, 9.86],
  trail: 12.0,
  leadD: 1.092,
  driverD: 1.702,
  /** The boiler's axis; the smokebox, its front ring and end; the barrel behind it, to the cab front. */
  boiler: { y: 3.05, r: 1.16, ring: 1.9, step: 4.5, barrel: 1.14, x1: 11.06 },
  /** The nose: an ellipsoid this deep ahead of the ring; the headlamp in its point. */
  nose: { depth: 1.0, lampY: 3.05, lampR: 0.27, lampX: 0.84 },
  /** The casing along the boiler's top: where its foot lies on the boiler (angle), its crown over x. */
  casing: { foot: (40 * Math.PI) / 180, crown: [[2.3, 4.32], [2.75, 4.38], [4.6, 4.37], [8, 4.29], [11.06, 4.2]] },
  chimney: { x: 2.72, top: 4.7 },
  /** The running board's top and the foot of its level valance; the outer faces of the valance and of the board. */
  board: { y: 2.3, foot: 2.15, x1: 11.5, z: 1.5 },
  beam: { x: 0.62, y0: 0.87, y1: 1.37, half: 1.47 },
  buffer: { y: 1.09, z: 0.95, r: 0.235 },
  cylinder: { x0: 2.44, x1: 3.5, y: 0.92, z: 1.12, valveY: 1.52 },
  /** The cab: the side sheet's front, the doorway's two posts, the roof's rear edge; foot, eaves, crown; half width. */
  cab: { x0: 11.5, door: 12.95, x1: 13.5, foot: 1.68, eaves: 3.47, crown: 4.2, half: 1.55, nose: 11.05, noseZ: 1.1 },
  tender: { x0: 0.38, x1: 9.2, foot: 1.34, top: 3.54, low: 3.27, half: 1.55, axles: [1.35, 3.05, 6.8, 8.5], wheel: 0.95 },
};

/** A livery: one photographed engine, its paint and what differs in its shape. */
export interface WpLivery {
  /** The cab and tender; the swept valance; the edge of the level running board; the cylinders' cladding. */
  paint: string;
  trim: string;
  edge: string;
  clad: string;
  lining: string;
  wheel: string;
  frame: string;
  /** The rods: bright, or dark with oil. */
  rod: string;
  /** Pipes along the frame and other small red parts. */
  pipe: string;
  /** The chimney's crown. */
  crown: string;
  number: string;
  /** The nameboard over the buffer beam, if any. */
  name?: string;
  /** The first WPs of 1947 (7200): the valance falls straight, its apron slopes, two drivers have spokes. */
  prototype: boolean;
}

/** The two liveries (WORLD_STEAM keys `black` and `greenYellow`). */
export const WP_LIVERIES: Record<string, WpLivery> = {
  // 7200, the Baldwin prototype, black with its star and gilt crown at the head of a steam special (photo-wp7200); shapes from its two photographs at Delhi
  black: { paint: "#1d1e20", trim: "#7d2a22", edge: "#7d2a22", clad: "#77291f", lining: "#d9a72e", wheel: "#74281f", frame: "#232326", rod: "#c3c8cc", pipe: "#4a4f50", crown: "#c9973a", number: "7200", prototype: true },
  // 7161 'Akbar' (Chittaranjan 1965): green cab, tender and valance lined in yellow, dark cylinders, wheels black with white tyres
  greenYellow: { paint: "#1a4a3e", trim: "#1a4a3e", edge: "#a07c3c", clad: "#3a3931", lining: "#d0a03c", wheel: "#232323", frame: "#1e1f21", rod: "#6a6660", pipe: "#b52a2c", crown: "#8f6a34", number: "7161", name: "AKBAR", prototype: false },
};

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

export function wpPalette(l: WpLivery): Record<string, MaterialSpec> {
  return {
    paint: mat(l.paint, 0.5),
    trim: mat(l.trim, 0.5),
    edge: mat(l.edge, 0.6),
    clad: mat(l.clad, 0.55),
    lining: mat(l.lining, 0.5),
    // the boiler, smokebox and nose: glossy black in both liveries
    jacket: mat("#1b1c20", 0.35),
    casing: mat("#222327", 0.45),
    smokebox: mat("#17181a", 0.7),
    wheel: mat(l.wheel, 0.6),
    frame: mat(l.frame, 0.75),
    beam: mat(l.prototype ? "#94201f" : "#b3261f", 0.5),
    tyre: { color: "#d2d6d9", metallic: 0.3, roughness: 0.4 },
    // the star, rails, struts, bands, buffers and cowcatcher: silver paint
    chrome: { color: "#d0d4d8", metallic: 0.45, roughness: 0.3 },
    chromeShade: { color: "#a9aeb4", metallic: 0.45, roughness: 0.35 },
    steel: { color: "#9ba1a6", metallic: 0.4, roughness: 0.4 },
    rod: { color: l.rod, metallic: 0.45, roughness: 0.35 },
    pipe: mat(l.pipe, 0.55),
    crown: { color: l.crown, metallic: 0.45, roughness: 0.4 },
    gilt: { color: "#e0b85a", metallic: 0.5, roughness: 0.35 },
    red: mat("#b3261f", 0.5),
    numberYellow: mat("#ecb52f", 0.45),
    cream: mat("#e9e6da", 0.6),
    castEdge: mat("#3b3e41", 0.7),
    duct: { color: "#3a3d40", metallic: 0.3, roughness: 0.6 },
    dark: mat("#0e0f10", 0.9),
    flute: mat(l.prototype ? "#8d9296" : "#4a4742", 0.5),
    firebox: mat(l.prototype ? "#4d2620" : "#2b2522", 0.8),
    louvre: mat(l.prototype ? "#2c2d30" : "#a9aba6", 0.6),
    coal: { color: "#26272a", metallic: 0.1, roughness: 0.85 },
    lampTail: { color: "#b3161a", roughness: 0.3, lamp: { role: "tail", lit: "#ff3b30" } },
  };
}

/** A point of the ring of radius r about the boiler's axis at angle a (0 the right side, 90 degrees the top). */
export const onBoiler = (r: number, a: number): Pt => [r * Math.cos(a), WP.boiler.y + r * Math.sin(a)];

/** The roof's height over |z| when it rises `rise` over the eaves: flat across the middle, falling to upright sides. */
export function roofY(z: number, rise: number = WP.cab.crown - WP.cab.eaves): number {
  const k = Math.min(1, Math.abs(z) / WP.cab.half);
  return WP.cab.eaves + rise * (1 - Math.pow(k, 2.4));
}

/** Across the roof from the right eaves to the left. */
export const ROOF_Z: number[] = [1.55, 1.4, 1.1, 0.75, 0.38, 0, -0.38, -0.75, -1.1, -1.4, -1.55];

/** One station of a curved roof: its x at the eaves and across the middle (within 1.1 m), its rise over the eaves. */
export interface RoofStation {
  side: number;
  mid: number;
  rise: number;
  /** No edge from here to the next station: the sheet runs down inside the sides. */
  bare?: boolean;
}

/** A roof station's x at z. */
export const roofX = (st: RoofStation, z: number): number => st.mid + (st.side - st.mid) * Math.max(0, (Math.abs(z) - WP.cab.noseZ) / (WP.cab.half - WP.cab.noseZ));

/** A roof of thin plate through its stations: both faces and the edges all round. */
export function roof(t: Steam, matName: string, stations: RoofStation[], inner: string, thick = 0.035): void {
  const m = t.m;
  const P = (st: RoofStation, z: number, d: number): Vec3 => [t.X(roofX(st, z)), roofY(z, st.rise) - d, z];
  for (let i = 0; i + 1 < stations.length; i++) {
    const [a, b] = [stations[i]!, stations[i + 1]!];
    for (let k = 0; k + 1 < ROOF_Z.length; k++) {
      const [z0, z1] = [ROOF_Z[k]!, ROOF_Z[k + 1]!];
      const n: Vec3 = [0, 1, (z0 + z1) * 0.3];
      m.facets(matName, [P(a, z0, 0), P(b, z0, 0), P(b, z1, 0), P(a, z0, 0), P(b, z1, 0), P(a, z1, 0)], n);
      m.facets(inner, [P(a, z0, thick), P(b, z0, thick), P(b, z1, thick), P(a, z0, thick), P(b, z1, thick), P(a, z1, thick)], [0, -n[1], -n[2]]);
    }
    if (!a.bare) for (const s of [1, -1]) {
      const z = s * WP.cab.half;
      m.facets(matName, [P(a, z, thick), P(b, z, thick), P(b, z, 0), P(a, z, thick), P(b, z, 0), P(a, z, 0)], [0, 0, s]);
    }
  }
  const ends: Array<[RoofStation, number]> = [[stations[0]!, 1], [stations[stations.length - 1]!, -1]];
  for (const [st, e] of ends) for (let k = 0; k + 1 < ROOF_Z.length; k++) {
    const [z0, z1] = [ROOF_Z[k]!, ROOF_Z[k + 1]!];
    m.facets(matName, [P(st, z0, thick), P(st, z1, thick), P(st, z1, 0), P(st, z0, thick), P(st, z1, 0), P(st, z0, 0)], [e, 0, 0]);
  }
}

/** Painted text on the side s at |z| = face, its middle at x, its foot at y. */
export function sideText(t: Steam, matName: string, s: number, text: string, x: number, y: number, h: number, face: number, stroke = h * 0.13): void {
  const w = h * 0.6, gap = h * 0.2;
  const width = strokeWidth(text, w, gap);
  const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
  t.m.facets(matName, strokeText(text, u0, y, h, w, gap, s < 0, stroke).map(([u, v]): Vec3 => [u, v, s * face]), [0, 0, s]);
}

/** Painted text on an end looking forward (e = 1) or rearward (-1) at x, its middle at z, its foot at y. */
export function endText(t: Steam, matName: string, e: number, text: string, x: number, y: number, z: number, h: number, stroke = h * 0.13): void {
  const w = h * 0.6, gap = h * 0.2;
  const width = strokeWidth(text, w, gap);
  const u0 = e > 0 ? z + width / 2 : z - width / 2;
  const X = t.X(x);
  t.m.facets(matName, strokeText(text, u0, y, h, w, gap, e > 0, stroke).map(([u, v]): Vec3 => [X, v, u]), [e, 0, 0]);
}

/** A band from `outer` to `inner` (x, y; as many points each) on side s between |z| = z0 and z1: both faces and every edge. */
export function ribbon(t: Steam, matName: string, s: number, outer: Pt[], inner: Pt[], z0: number, z1: number, back = matName): void {
  const m = t.m;
  const P = (p: Pt, z: number): Vec3 => [t.X(p[0]), p[1], s * z];
  const quad = (name: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(name, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < outer.length; i++) {
    const [a, b, c, d] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
    quad(matName, P(a, z1), P(b, z1), P(c, z1), P(d, z1), [0, 0, s]);
    quad(back, P(a, z0), P(b, z0), P(c, z0), P(d, z0), [0, 0, -s]);
    // the edges look away from the band's other edge
    const mid: Pt = [(a[0] + b[0] - c[0] - d[0]) / 2, (a[1] + b[1] - c[1] - d[1]) / 2];
    const up: Vec3 = [-mid[0], mid[1], 0];
    quad(matName, P(a, z0), P(b, z0), P(b, z1), P(a, z1), up);
    quad(matName, P(d, z0), P(c, z0), P(c, z1), P(d, z1), [-up[0], -up[1], 0]);
  }
  const last = outer.length - 1;
  const ends: Array<[Pt, Pt, number]> = [[outer[0]!, inner[0]!, 0], [outer[last]!, inner[last]!, last]];
  for (const [a, b, k] of ends) {
    // away from the band's next point
    const nextK = k === 0 ? 1 : last - 1;
    const c: Pt = [(outer[nextK]![0] + inner[nextK]![0]) / 2, (outer[nextK]![1] + inner[nextK]![1]) / 2];
    quad(matName, P(a, z0), P(b, z0), P(b, z1), P(a, z1), [(a[0] + b[0]) / 2 - c[0] > 0 ? -1 : 1, (a[1] + b[1]) / 2 - c[1], 0]);
  }
}

/** A flat stripe on side s from `outer` toward `inner`, between the shares f0 and f1 of the way, at |z| = z. */
export function stripe(t: Steam, matName: string, s: number, outer: Pt[], inner: Pt[], f0: number, f1: number, z: number): void {
  const at = (i: number, f: number): Vec3 => {
    const [a, b] = [outer[i]!, inner[i]!];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [t.X(a[0] + ((b[0] - a[0]) * f) / L), a[1] + ((b[1] - a[1]) * f) / L, s * z];
  };
  const pts: Vec3[] = [];
  for (let i = 0; i + 1 < outer.length; i++) pts.push(at(i, f0), at(i + 1, f0), at(i + 1, f1), at(i, f0), at(i + 1, f1), at(i, f1));
  t.m.facets(matName, pts, [0, 0, s]);
}

/**
 * A turned surface about an axis along x (centre: y, z) or z (centre: x, y in model space): `profile` lists (position
 * along the axis, radius) from the hidden end over the rim to the middle of the seen face, positions growing toward
 * the viewer; e = -1 for a face that looks the other way along the axis. Only the surface itself: no hidden caps.
 */
export function lathe(m: MeshBuilder, matName: string, axis: "x" | "z", a: number, b: number, e: number, profile: Pt[], n: number, rot = Math.PI / n): void {
  const P = (p: Pt, k: number): Vec3 => {
    const w = rot + (k * 2 * Math.PI) / n;
    return axis === "x" ? [p[0], a + p[1] * Math.sin(w), b + p[1] * Math.cos(w)] : [a + p[1] * Math.cos(w), b + p[1] * Math.sin(w), p[0]];
  };
  for (let i = 0; i + 1 < profile.length; i++) {
    const [p, q] = [profile[i]!, profile[i + 1]!];
    const along = -(q[1] - p[1]) * e, out = (q[0] - p[0]) * e;
    for (let k = 0; k < n; k++) {
      const pts: Vec3[] = [];
      const w = rot + ((k + 0.5) * 2 * Math.PI) / n;
      const nv: Vec3 = axis === "x" ? [along, out * Math.sin(w), out * Math.cos(w)] : [out * Math.cos(w), out * Math.sin(w), along];
      if (p[1] > 1e-6) pts.push(P(p, k), P(p, k + 1), P(q, k));
      if (q[1] > 1e-6) pts.push(P(p, k + 1), P(q, k + 1), P(q, k));
      m.facets(matName, pts, nv);
    }
  }
}

/** A boss or pin on side s standing out along z from z0 to z1: its rim and its outer face. */
export function boss(m: MeshBuilder, matName: string, s: number, x: number, y: number, r: number, z0: number, z1: number, n = 8): void {
  lathe(m, matName, "z", x, y, s, [[s * z0, r], [s * z1, r]], n);
  m.facets(matName, fan(ngon(n, r, Math.PI / n, x, y).map(([u, v]): Vec3 => [u, v, s * z1])), [0, 0, s]);
}

/** A convex polygon as triangles. */
export function fan(pts: Vec3[]): Vec3[] {
  const out: Vec3[] = [];
  for (let k = 1; k + 1 < pts.length; k++) out.push(pts[0]!, pts[k]!, pts[k + 1]!);
  return out;
}
