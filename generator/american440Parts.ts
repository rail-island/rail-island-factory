// Parts the Golden Spike 4-4-0s and their tenders share (american440.ts,
// american440Tender.ts): the two liveries, bodies of revolution, painted outlines,
// pierced walls, the wheels and their fenders. Source coordinates as the steam kit's
// (steamParts.ts): x from the front coupler face rearward, y up from the rail, z across
// (+z the engine's right). See docs/models/us-steam.md, "The 4-4-0's shape".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { tyreSides, type SteamWheel } from "./steamGear.ts";
import type { Pt, Steam } from "./steamParts.ts";

export type AmericanLivery = "jupiter" | "no119";

const gold: MaterialSpec = { color: "#dcb65c", metallic: 0.35, roughness: 0.35 };
const brass: MaterialSpec = { color: "#d2aa4c", metallic: 0.45, roughness: 0.28 };
/** What both engines and their tenders are painted in alike. */
const SHARED: Record<string, MaterialSpec> = {
  lining: gold, plateText: gold, brass,
  smokebox: { color: "#26272b", roughness: 0.6 }, smokeFront: { color: "#303136", roughness: 0.6 }, soot: { color: "#0d0d0e", roughness: 1 },
  frame: { color: "#1c1d1f", roughness: 0.65 }, tread: { color: "#232427", metallic: 0.2, roughness: 0.5 },
  chrome: { color: "#c9ccc8", metallic: 0.5, roughness: 0.25 }, bellMetal: { color: "#c2b489", metallic: 0.5, roughness: 0.3 },
  wood: { color: "#7a5532", roughness: 0.9 }, woodEnd: { color: "#a9814f", roughness: 0.9 }, turned: { color: "#a8632c", roughness: 0.5 },
  sash: { color: "#93a7b3", metallic: 0.1, roughness: 0.15, glass: true },
  cabInside: { color: "#2f2a25", roughness: 0.9 }, knuckle: { color: "#3a3b3d", roughness: 0.7 },
};

const blue = "#1b48b5", red = "#c5221f", maroon = "#651720";
// paint: the Russian iron jacket; cabPaint, trim, roof: the cab; tyreFace, fender, fenderEdge: the wheels;
// livery, panel: the painted fittings and their panels; pilot, pilotLine: the cowcatcher;
// tank, coping, sill, truck: the tender
export const AMERICAN_PALETTE: Record<AmericanLivery, Record<string, MaterialSpec>> = {
  // Jupiter: royal blue and vermilion with gold leaf; the drivers red to the tread; brass edges
  jupiter: {
    ...SHARED,
    paint: { color: "#474b54", metallic: 0.3, roughness: 0.4 },
    cabPaint: { color: blue, roughness: 0.4 }, trim: { color: red, roughness: 0.45 }, roof: { color: "#b41f1f", roughness: 0.5 },
    wheel: { color: "#d0191f", roughness: 0.45 }, tyreFace: { color: "#d0191f", roughness: 0.45 }, tyre: { color: "#d0191f", roughness: 0.45 },
    fender: { color: "#17255e", roughness: 0.45 }, fenderEdge: gold,
    livery: { color: blue, roughness: 0.4 }, panel: { color: red, roughness: 0.45 },
    pilot: { color: "#1c4cc0", roughness: 0.45 }, pilotLine: gold, plate: { color: "#183a8c", roughness: 0.4 },
    tank: { color: blue, roughness: 0.4 }, coping: { color: blue, roughness: 0.4 }, sill: { color: blue, roughness: 0.45 }, truck: { color: "#1b3f9c", roughness: 0.5 },
    crate: { color: "#c98a33", roughness: 0.7 }, scroll: { color: "#c98b35", metallic: 0.2, roughness: 0.5 },
  },
  // No. 119: maroon with vermilion lines, a varnished walnut cab, white tyres and fender edges
  no119: {
    ...SHARED,
    paint: { color: "#4f545e", metallic: 0.3, roughness: 0.4 },
    cabPaint: { color: "#8a5426", roughness: 0.45 }, trim: { color: "#54301a", roughness: 0.5 }, roof: { color: "#50301d", roughness: 0.55 },
    wheel: { color: "#cf1d28", roughness: 0.45 }, tyreFace: { color: "#e9e7e1", roughness: 0.5 }, tyre: { color: "#e9e7e1", roughness: 0.5 },
    fender: { color: "#1c1d1f", roughness: 0.6 }, fenderEdge: { color: "#e9e7e1", roughness: 0.5 },
    livery: { color: maroon, roughness: 0.4 }, panel: { color: "#c8281f", roughness: 0.45 },
    pilot: { color: maroon, roughness: 0.45 }, pilotLine: { color: "#ef4a33", roughness: 0.5 }, plate: { color: "#1c211f", roughness: 0.5 },
    tank: { color: "#8f1a20", roughness: 0.45 }, coping: { color: "#6b431f", roughness: 0.5 }, sill: { color: "#6d2c1c", roughness: 0.5 }, truck: { color: "#242527", roughness: 0.65 },
    crate: { color: "#8c5a2a", roughness: 0.7 }, scroll: gold,
  },
};

/** The point at source x, height y, z. */
export const at = (t: Steam, x: number, y: number, z: number): Vec3 => [t.X(x), y, z];

/** A flat convex outline as a one-sided fan facing `n`. */
export function fan(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  const out: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, out, n);
}

/** A strip of quads between two rings of points, its faces along `n(i)`; `closed` joins the last pair to the first. */
function strip(m: MeshBuilder, mat: string, a: readonly Vec3[], b: readonly Vec3[], n: (i: number) => Vec3, closed = true): void {
  for (let i = 0; i < (closed ? a.length : a.length - 1); i++) {
    const j = (i + 1) % a.length;
    m.facets(mat, [a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!], n(i));
  }
}

/** A profile station of a body of revolution: where along the axis, the radius, and the paint of the face reaching it. */
export type Station = readonly [number, number, string];

/**
 * A body of revolution: `prof` walks its outline with the outside on the left of the
 * walk (axis drawn to the right: forward along the axis, then in toward it), faces painted by the
 * station they reach. `point(k, a, r)` places axis position k, angle a and radius r; `axis` is the axis' direction.
 */
function revolve(m: MeshBuilder, prof: readonly Station[], n: number, rot: number, point: (k: number, a: number, r: number) => Vec3, axis: Vec3): void {
  const centre = point(0, 0, 0);
  const ring = (k: number, r: number): Vec3[] => Array.from({ length: n }, (_, i) => point(k, rot + (i / n) * Math.PI * 2, r));
  for (let i = 0; i + 1 < prof.length; i++) {
    const [ka, ra] = prof[i]!;
    const [kb, rb, mat] = prof[i + 1]!;
    if (Math.abs(ka - kb) < 1e-9 && Math.abs(ra - rb) < 1e-9) continue;
    const [nr, nk] = [kb - ka, ra - rb];
    const normal = (j: number): Vec3 => {
      const p = point(0, rot + ((j + 0.5) / n) * Math.PI * 2, 1);
      return [0, 1, 2].map((c) => (p[c]! - centre[c]!) * nr + axis[c]! * nk) as Vec3;
    };
    if (rb < 1e-6) fan(m, mat, ring(ka, ra), [axis[0] * nk, axis[1] * nk, axis[2] * nk]);
    else if (ra < 1e-6) fan(m, mat, ring(kb, rb), [axis[0] * nk, axis[1] * nk, axis[2] * nk]);
    else strip(m, mat, ring(ka, ra), ring(kb, rb), normal);
  }
}

/** About the vertical at source x, z: stations [y, r, paint] bottom to top. */
export function turnY(t: Steam, x: number, z: number, prof: readonly Station[], n = 16): void {
  const X = t.X(x);
  revolve(t.m, prof, n, Math.PI / n, (y, a, r) => [X + r * Math.cos(a), y, z + r * Math.sin(a)], [0, 1, 0]);
}

/** About a lengthwise axis at (z, y), seen from ahead: stations [source x, r, paint] from the rear forward (x falling). */
export function turnX(t: Steam, z: number, y: number, prof: readonly Station[], n = 20): void {
  revolve(t.m, prof.map(([x, r, mat]): Station => [-x, r, mat]), n, Math.PI / n, (k, a, r) => [t.xc + k, y + r * Math.sin(a), z + r * Math.cos(a)], [1, 0, 0]);
}

/** About a cross axis at model (X, y) on side s: stations [|z|, r, paint] outward. */
export function turnZ(m: MeshBuilder, X: number, y: number, s: number, prof: readonly Station[], n: number, rot = -Math.PI / 2 + Math.PI / n): void {
  revolve(m, prof, n, rot, (z, a, r) => [X + r * Math.cos(a), y + r * Math.sin(a), s * z], [0, 0, s]);
}

// --- painted outlines ------------------------------------------------------------------------

/** Where a flat face stands: a point (u, v) of it, `off` metres proud, and its outward normal. */
export interface Face { at: (u: number, v: number, off: number) => Vec3; n: Vec3; /** u's sense as the reader sees it: +1 rightward. */ reads: number }

/** The side face at |z| = face on side s; u is source x. */
export const sideFace = (t: Steam, s: number, face: number): Face => ({ at: (u, v, off) => [t.X(u), v, s * (face + off)], n: [0, 0, s], reads: -s });
/** A face across the vehicle at source x looking forward (e = 1) or rearward (-1); u is z. */
export const endFace = (t: Steam, e: number, x: number): Face => ({ at: (u, v, off) => [t.X(x) + e * off, v, u], n: [e, 0, 0], reads: -e });

/** A painted convex outline, `off` proud of its face (each layer a few millimetres more). */
export function paint(m: MeshBuilder, mat: string, f: Face, pts: readonly Pt[], off: number): void {
  fan(m, mat, pts.map(([u, v]) => f.at(u, v, off)), f.n);
}

/** Lettering centred at u, its foot at v, `h` high; `k` the letters' width to height. */
export function letter(m: MeshBuilder, f: Face, u: number, v: number, text: string, h: number, off: number, mat = "plateText", k = 0.58, bar = 0.15): void {
  const w = h * k, gap = h * 0.22;
  const width = strokeWidth(text, w, gap);
  m.facets(mat, strokeText(text, u - (f.reads * width) / 2, v, h, w, gap, f.reads < 0, h * bar).map(([p, q]) => f.at(p, q, off)), f.n);
}

/** A rectangle's outline. */
export const rectPts = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** An ellipse of n points about (u, v), half sizes a and b. */
export const oval = (u: number, v: number, a: number, b: number, n = 8): Pt[] =>
  Array.from({ length: n }, (_, k): Pt => [u + a * Math.cos(((k + 0.5) * 2 * Math.PI) / n), v + b * Math.sin(((k + 0.5) * 2 * Math.PI) / n)]);
/** A rectangle with its corners cut by c (a capsule when c is half its height). */
export const cutRect = (u0: number, u1: number, v0: number, v1: number, c: number): Pt[] =>
  [[u0 + c, v0], [u1 - c, v0], [u1 - c * 0.3, v0 + c * 0.3], [u1, v0 + c], [u1, v1 - c], [u1 - c * 0.3, v1 - c * 0.3], [u1 - c, v1], [u0 + c, v1], [u0 + c * 0.3, v1 - c * 0.3], [u0, v1 - c], [u0, v0 + c], [u0 + c * 0.3, v0 + c * 0.3]];
/** A round-topped opening: u0..u1, from v0 to its springing v1 and an arch `rise` high. */
export const arch = (u0: number, u1: number, v0: number, v1: number, rise = (u1 - u0) / 2, n = 6): Pt[] => {
  const top: Pt[] = [];
  for (let k = 0; k <= n; k++) top.push([(u0 + u1) / 2 + ((u1 - u0) / 2) * Math.cos((k * Math.PI) / n), v1 + rise * Math.sin((k * Math.PI) / n)]);
  return [[u0, v0], [u1, v0], ...top];
};

/** A painted line of width w along a closed convex outline, inside it. */
export function outline(m: MeshBuilder, mat: string, f: Face, pts: readonly Pt[], w: number, off: number): void {
  const n = pts.length;
  const c: Pt = [pts.reduce((a, p) => a + p[0], 0) / n, pts.reduce((a, p) => a + p[1], 0) / n];
  const hu = Math.max(...pts.map((p) => Math.abs(p[0] - c[0]))), hv = Math.max(...pts.map((p) => Math.abs(p[1] - c[1])));
  const inner = pts.map(([u, v]): Pt => [c[0] + (u - c[0]) * (1 - w / hu), c[1] + (v - c[1]) * (1 - w / hv)]);
  strip(m, mat, pts.map(([u, v]) => f.at(u, v, off)), inner.map(([u, v]) => f.at(u, v, off)), () => f.n);
}

/**
 * A wall `thick` deep behind its face over the rectangle u0..u1, v0..v1, pierced by the
 * convex opening `hole`: both faces, the opening's reveal and the wall's own edges. The
 * inside is painted `inside`.
 */
export function piercedWall(m: MeshBuilder, mat: string, f: Face, r: readonly [number, number, number, number], hole: readonly Pt[], thick: number, inside = mat): void {
  const [u0, u1, v0, v1] = r;
  const n = hole.length;
  const c: Pt = [(Math.min(...hole.map((p) => p[0])) + Math.max(...hole.map((p) => p[0]))) / 2, (Math.min(...hole.map((p) => p[1])) + Math.max(...hole.map((p) => p[1]))) / 2];
  // the rectangle's point on the ray from the opening's centre through p
  const out = (p: Pt): Pt => {
    const [du, dv] = [p[0] - c[0], p[1] - c[1]];
    const ku = du > 1e-9 ? (u1 - c[0]) / du : du < -1e-9 ? (u0 - c[0]) / du : Infinity;
    const kv = dv > 1e-9 ? (v1 - c[1]) / dv : dv < -1e-9 ? (v0 - c[1]) / dv : Infinity;
    const k = Math.min(ku, kv);
    return [c[0] + du * k, c[1] + dv * k];
  };
  const corners: Pt[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const cross = (a: Pt, b: Pt) => (a[0] - c[0]) * (b[1] - c[1]) - (a[1] - c[1]) * (b[0] - c[0]);
  const neg: Vec3 = [-f.n[0], -f.n[1], -f.n[2]];
  for (let i = 0; i < n; i++) {
    const [p, q] = [hole[i]!, hole[(i + 1) % n]!];
    const turn = Math.sign(cross(p, q)) || 1;
    const between = corners.filter((k) => cross(p, k) * turn > 1e-9 && cross(k, q) * turn > 1e-9);
    const poly = [p, out(p), ...between, out(q), q];
    for (const [off, normal, mt] of [[0, f.n, mat], [-thick, neg, inside]] as const) {
      const tris: Vec3[] = [];
      for (let k = 1; k + 1 < poly.length; k++) {
        const [a, b, d] = [poly[0]!, poly[k]!, poly[k + 1]!];
        if (Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])) < 1e-7) continue;
        tris.push(f.at(a[0], a[1], off), f.at(b[0], b[1], off), f.at(d[0], d[1], off));
      }
      if (tris.length) m.facets(mt, tris, normal);
    }
    edge(m, mat, f, p, q, thick, c, 1);
  }
  for (let i = 0; i < 4; i++) edge(m, mat, f, corners[i]!, corners[(i + 1) % 4]!, thick, c, -1);
}

/** The wall's edge face between p and q, looking toward (k = 1) or away from (k = -1) c. */
function edge(m: MeshBuilder, mat: string, f: Face, p: Pt, q: Pt, thick: number, c: Pt, k: number): void {
  const [a, b, d, e] = [f.at(p[0], p[1], 0), f.at(q[0], q[1], 0), f.at(q[0], q[1], -thick), f.at(p[0], p[1], -thick)];
  // square to p-q within the face's plane, toward c
  const [du, dv] = [q[0] - p[0], q[1] - p[1]];
  let [nu, nv] = [-dv, du];
  if (nu * (c[0] - p[0]) + nv * (c[1] - p[1]) < 0) [nu, nv] = [-nu, -nv];
  const [o, w] = [f.at(0, 0, 0), f.at(nu * k, nv * k, 0)];
  m.facets(mat, [a, b, d, a, d, e], [w[0] - o[0], w[1] - o[1], w[2] - o[2]]);
}

/** A solid between two quads listed alike (a slat, a raked plate): all six faces, turned away from its middle. */
export function hexa(m: MeshBuilder, mat: string, a: readonly Vec3[], b: readonly Vec3[]): void {
  const mid = (ps: readonly Vec3[]): Vec3 => [0, 1, 2].map((i) => ps.reduce((s, p) => s + p[i]!, 0) / ps.length) as Vec3;
  const c = mid([...a, ...b]);
  const face = (q: readonly Vec3[]): void => {
    const o = mid(q);
    fan(m, mat, q, [o[0] - c[0], o[1] - c[1], o[2] - c[2]]);
  };
  face(a);
  face(b);
  for (let i = 0; i < 4; i++) face([a[i]!, a[(i + 1) % 4]!, b[(i + 1) % 4]!, b[i]!]);
}

// --- wheels ----------------------------------------------------------------------------------

/** A five-pointed star (the Jupiter's hubs) about model (X, y) at |z| = z on side s. */
function star(m: MeshBuilder, X: number, y: number, s: number, z: number, r: number): void {
  const p = (k: number): Vec3 => {
    const a = Math.PI / 2 + (k * Math.PI) / 5, q = k % 2 ? r * 0.42 : r;
    return [X + q * Math.cos(a), y + q * Math.sin(a), s * z];
  };
  const pts: Vec3[] = [];
  for (let k = 0; k < 10; k++) pts.push([X, y, s * z], p(k), p((k + 1) % 10));
  m.facets("lining", pts, [0, 0, s]);
}

/**
 * One wheel at rest, for RunningGearSpec.ownWheel: a black tread behind a painted tyre face;
 * a dished plate centre with a raised hub on the trucks, tapered spokes and a riveted
 * counterweight between them on the drivers; a gold star (Jupiter) or a white disc (No. 119) on the hub.
 * `weights`: source-independent test of which drivers carry a counterweight, by model X.
 */
export function americanWheel(livery: AmericanLivery, weight: (X: number) => number) {
  const starred = livery === "jupiter";
  return (m: MeshBuilder, s: number, w: SteamWheel, X: number, ay: number, phi: number | null): void => {
    const R = w.d / 2;
    const n = tyreSides(w);
    const cap = (z: number, r: number) => (starred ? star(m, X, ay, s, z, r * 1.25) : turnZ(m, X, ay, s, [[z, r, "tyreFace"], [z, 0, "tyreFace"]], 10));
    if (phi === null) {
      m.scope("tyre", () => turnZ(m, X, ay, s, [[0.68, 0.1, "tread"], [0.68, R, "tread"], [0.803, R, "tread"], [0.815, R - 0.012, "tyreFace"], [0.815, R * 0.87, "tyreFace"]], n));
      m.scope("plate", () => turnZ(m, X, ay, s, [[0.815, R * 0.87, "wheel"], [0.797, R * 0.83, "wheel"], [0.797, R * 0.74, "wheel"], [0.775, R * 0.66, "wheel"], [0.8, R * 0.42, "wheel"], [0.83, R * 0.39, "wheel"], [0.83, 0, "wheel"]], n));
      m.scope("hub cap", () => cap(0.834, 0.05));
      return;
    }
    const ri = R * 0.855;
    m.scope("tyre", () => {
      const face = starred ? ri : R * 0.925;
      turnZ(m, X, ay, s, [[0.68, ri, "tread"], [0.68, R, "tread"], [0.803, R, "tread"], [0.815, R - 0.012, "tyreFace"], [0.815, face, "tyreFace"], ...(starred ? [] : [[0.815, ri, "wheel"] as const]), [0.68, ri, "wheel"]], n);
    });
    const hubR = 0.165;
    m.scope("hub", () => turnZ(m, X, ay, s, [[0.69, 0, "wheel"], [0.69, hubR, "wheel"], [0.845, hubR, "wheel"], [0.86, hubR - 0.02, "wheel"], [0.86, 0, "wheel"]], w.spokes));
    m.scope("hub cap", () => cap(0.864, 0.06));
    const along = (r: number, a: number): Pt => [X + r * Math.cos(a), ay + r * Math.sin(a)];
    m.scope("spokes", () => {
      const [w0, w1] = starred ? [0.042, 0.026] : [0.058, 0.032];
      for (let k = 0; k < w.spokes; k++) {
        const a = ((k + 0.5) / w.spokes) * Math.PI * 2;
        const [c, d] = [Math.cos(a), Math.sin(a)];
        const q = (r: number, h: number, z: number): Vec3 => [X + c * r - d * h, ay + d * r + c * h, s * z];
        // the front face bevelled toward the rim, its sides and its back; the ends lie in hub and rim
        const [r0, r1] = [hubR - 0.02, ri + 0.012];
        const ring = (r: number, h: number, zf: number): Vec3[] => [q(r, -h, 0.7), q(r, -h * 0.5, zf), q(r, h * 0.5, zf), q(r, h, 0.7)];
        const [i0, i1] = [ring(r0, w0, 0.825), ring(r1, w1, 0.79)];
        const sides: Vec3[] = [[-d * -1, c * -1, s * 0.3], [0, 0, s], [d * -1, c, s * 0.3], [0, 0, -s]];
        strip(m, "wheel", i0, i1, (i) => sides[i]!);
      }
    });
    const span = weight(X);
    if (span > 0) m.scope("counterweight", () => {
      const a = phi + Math.PI;
      const pts: Pt[] = [along(hubR * 0.9, a + span * 0.9), along(hubR * 0.9, a - span * 0.9)];
      for (let k = 0; k <= 4; k++) pts.push(along(ri + 0.005, a - span + (k * span) / 2));
      m.slab("wheel", pts.map(([x, y]): Vec3 => [x, y, s * 0.832]), [0, 0, -s * 0.11]);
      // the plates' joint and their rivets
      const P = (r: number, da: number): Vec3 => [...along(r, a + da), s * 0.836] as Vec3;
      fan(m, "tread", [P(hubR + 0.02, 0.02), P(hubR + 0.02, -0.02), P(ri - 0.02, -0.006), P(ri - 0.02, 0.006)], [0, 0, s]);
    });
  };
}

/**
 * A wheel's fender on side s: a narrow plate bent round the wheel at radius R from angle
 * a0 to a1 (model angles, 0 = forward), its outer edge a painted ring `rim` deep.
 */
export function fender(m: MeshBuilder, s: number, X: number, ay: number, R: number, a0: number, a1: number, rim: number, z: readonly [number, number], n = 14): void {
  const P = (r: number, k: number, w: number): Vec3 => {
    const a = a0 + ((a1 - a0) * k) / n;
    return [X + r * Math.cos(a), ay + r * Math.sin(a), s * w];
  };
  const ring = (r: number, w: number) => Array.from({ length: n + 1 }, (_, k) => P(r, k, w));
  const rad = (d: number) => (i: number): Vec3 => { const a = a0 + ((a1 - a0) * (i + 0.5)) / n; return [d * Math.cos(a), d * Math.sin(a), 0]; };
  const [z0, z1] = z;
  strip(m, "fender", ring(R, z0), ring(R, z1), rad(1), false);
  strip(m, "fender", ring(R - 0.012, z0), ring(R - 0.012, z1 - 0.012), rad(-1), false);
  strip(m, "fender", ring(R, z0), ring(R - 0.012, z0), () => [0, 0, -s], false);
  strip(m, "fenderEdge", ring(R, z1), ring(R - rim, z1), () => [0, 0, s], false);
  strip(m, "fender", ring(R - rim, z1), ring(R - rim, z1 - 0.012), rad(-1), false);
  strip(m, "fender", ring(R - rim, z1 - 0.012), ring(R - 0.012, z1 - 0.012), () => [0, 0, -s], false);
}

// --- the two engines' measures ------------------------------------------------------------------

/** Engine length: the coupler face to the drawbar's pin. */
export const HEADS: [number, number] = [0, 10.7];
export const XC = (HEADS[0] + HEADS[1]) / 2;
export const TRUCK = [2.0, 3.9] as const;
export const DRIVERS = [6.6, 8.75] as const;
export const DRIVER_D = 1.524;
export const TRUCK_D = 0.762;
/** The cylinder: axis height, radius of its lagging, z. */
export const CYL = { x0: 2.42, x1: 3.5, y: 0.88, r: 0.28, z: 1.05 };
/** The cab: its side walls, their outer face, floor and eave. */
export const CAB = { x0: 8.3, x1: 9.95, half: 1.2, floor: 1.82, eave: 3.03 };
/** The cowcatcher: the beam, its half width, and the foot's corner and prow. */
export const PILOT = { x0: 1.14, x1: 1.68, y0: 0.88, y1: 1.12, half: 1.25, corner: [1.2, 1.18] as Pt, prow: 0.05, foot: [0.09, 0.2] as Pt };

/** What the two engines do not share. */
export interface Engine {
  livery: AmericanLivery;
  number: string;
  /** Boiler: smokebox front and rear, centre height, smokebox and barrel radius, the wagon top's start, end and radius. */
  sb: Pt;
  y: number;
  sr: number;
  r: number;
  top: [number, number, number];
  bands: number[];
  stack: number;
  /** The headlamp's box: x, y, half width. */
  lamp: { x: Pt; y: Pt; half: number };
  bell: number;
  sand: number;
  steam: number;
  /** Where the running board starts. */
  board: number;
  spokes: number;
}

export const ENGINES: Record<AmericanLivery, Engine> = {
  jupiter: {
    livery: "jupiter", number: "60", sb: [2.32, 3.5], y: 1.97, sr: 0.64, r: 0.59, top: [6.0, 6.9, 0.63], bands: [3.54, 4.35, 5.05, 6.02, 6.62, 7.08],
    stack: 3.08, lamp: { x: [1.63, 2.12], y: [2.82, 3.55], half: 0.37 }, bell: 4.0, sand: 5.66, steam: 7.68, board: 4.1, spokes: 14,
  },
  no119: {
    livery: "no119", number: "119", sb: [1.66, 3.34], y: 1.98, sr: 0.66, r: 0.62, top: [6.0, 6.75, 0.72], bands: [3.38, 4.3, 4.95, 5.6, 6.02, 8.16],
    stack: 2.8, lamp: { x: [1.75, 2.33], y: [2.8, 3.56], half: 0.38 }, bell: 3.95, sand: 5.45, steam: 7.5, board: 3.7, spokes: 12,
  },
};

/** The boiler's radius at source x. */
export const radiusAt = (e: Engine, x: number): number => {
  const [a, b, r] = e.top;
  return x <= a ? e.r : x >= b ? r : e.r + ((x - a) / (b - a)) * (r - e.r);
};
/** The running board's height: along the boiler, and the cab's deck. */
export const BOARD: Pt = [1.83, 1.79];
