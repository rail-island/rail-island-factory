// The GE P42DC's shell (usP42dc.ts; docs/models/us-carbodies.md). The Genesis monocoque is
// flat plate: the vee of the lower nose, the headlight panel bent back from it, the raked
// face with the windscreen, the long cheeks narrowing the cab, the upright sides with the
// band that leans in over them, and the roof. The plates are gathered as convex patches;
// openings and paint are cut into them (`openings`, `cutPaint`), and `drawShell` gives
// neighbours the same corners, so that no edge shows a crack.
//
// d is metres back from the nose's foremost point, y the height over rail, z the model's.
// The planes were solved from six photographs at once (assets/ge-p42dc/SOURCES.md).

import { type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { type Pt } from "./sliceLoft.ts";
import { type Flat } from "./usF40phNose.ts";

/** Over the couplers: 69 ft. The front coupler reaches REACH before the nose. */
export const P42_LENGTH = 21.031;
const REACH = 0.33;
export const P42_TIP = P42_LENGTH / 2 - REACH;
export const p42X = (d: number): number => P42_TIP - d;
/** The body's rear wall; the half width; the sides' foot, the crease under the leaning band, the eaves. */
export const P42_REAR = 20.43;
export const P42_W = 1.524;
export const P42_FOOT = 1.18;
export const P42_CREASE = 3.34;
export const P42_EAVE = 3.98;
/** Where the cheek ends and the full width starts. */
export const P42_CHEEK = 1.608;
/** The nose's corner: the lower plate's rear edge. */
export const P42_CORNER: Readonly<{ d: number; z: number; knee: number; top: number }> = { d: 0.428, z: 1.229, knee: 2.368, top: 2.51 };

const CHEEK = 0.25;
const LEAN = 0.303;
/** The roof's section from the centre line out to the eaves' upper edge. */
const ROOF: readonly Pt[] = [[0, 4.37], [0.35, 4.355], [0.7, 4.3], [1.0, 4.22], [1.25, 4.1]];

const unit = (v: Vec3): Vec3 => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };

// --- the face ---------------------------------------------------------------------------------

/** The bend between the lower plate and the headlight panel, and that between the panel and the raked face. */
const kneeY = (z: number): number => 2.116 + 0.205 * Math.abs(z);
const arcAt = (z: number): number => 2.69 - 0.18 * (z / 1.229) * (z / 1.229);
/** The face is drawn in upright strips between these half widths. */
const STRIPS: readonly number[] = [0, 0.35, 0.7, 1.0, 1.229];
/** Straight across each strip. */
function across(z: number, f: (z: number) => number): number {
  const a = Math.abs(z);
  let i = 1;
  while (i < STRIPS.length - 1 && a > STRIPS[i]!) i++;
  const p = STRIPS[i - 1]!, q = STRIPS[i]!;
  return f(p) + ((f(q) - f(p)) * (a - p)) / (q - p);
}
const arcY = (z: number): number => across(z, arcAt);
/** The raked face leans back 0.72 m a metre and bows a little to either side. */
export const rakedD = (z: number, y: number): number => -1.53 + 0.72 * y + across(z, (a) => (a < 0.1 ? 0 : 0.14 * (a - 0.15)));
/** The face's distance behind the nose's tip at (z, y). */
export function faceD(z: number, y: number): number {
  const a = Math.abs(z), k = kneeY(a), t = arcY(a);
  if (y <= k) return 0.348 * a;
  if (y >= t) return rakedD(a, y);
  // the panel's strip as its two triangles
  let i = 1;
  while (i < STRIPS.length - 1 && a > STRIPS[i]!) i++;
  const p = STRIPS[i - 1]!, q = STRIPS[i]!, u = (a - p) / (q - p);
  const kp: Pt = [0.348 * p, kneeY(p)], kq: Pt = [0.348 * q, kneeY(q)], ap: Pt = [rakedD(p, arcY(p)), arcY(p)], aq: Pt = [rakedD(q, arcY(q)), arcY(q)];
  // below the diagonal from the knee's outer to the bend's inner end, or above it
  const diagonal = ap[1] + (kq[1] - ap[1]) * u;
  if (y <= diagonal) { const v = (y - kp[1] - (kq[1] - kp[1]) * u) / (ap[1] - kp[1]); return kp[0] + (kq[0] - kp[0]) * u + (ap[0] - kp[0]) * v; }
  const w = 1 - u, v = (y - aq[1] - (ap[1] - aq[1]) * w) / (kq[1] - aq[1]);
  return aq[0] + (ap[0] - aq[0]) * w + (kq[0] - aq[0]) * v;
}
/** The surface of the face touching it at (z, y), in the model's (z, y). */
export function faceFlat(z: number, y: number): Flat {
  const h = 0.01, dz = (faceD(z + h, y) - faceD(z - h, y)) / (2 * h), dy = (faceD(z, y + h) - faceD(z, y - h)) / (2 * h);
  return { o: [P42_TIP - faceD(z, y) + dz * z + dy * y, 0, 0], u: [-dz, 0, 1], v: [-dy, 1, 0], n: unit([1, dy, dz]) };
}
/** Half the lower plate, and half the raked face, in (z, y). */
export const lowerFlat = (s: number): Flat => ({ o: [P42_TIP, 0, 0], u: [-0.348 * s, 0, 1], v: [0, 1, 0], n: unit([1, 0, 0.348 * s]) });
export const rakedFlat = (s: number): Flat => ({ o: [P42_TIP + 1.53 + 0.021, 0, 0], u: [-0.14 * s, 0, 1], v: [-0.72, 1, 0], n: unit([1, 0.72, 0.14 * s]) });
/** The cheek, the side, the band over it and the eaves' facet, in (d, y). */
export const cheekZ = (d: number): number => 1.229 + CHEEK * (d - P42_CORNER.d);
export const cheekFlat = (s: number): Flat => ({ o: [P42_TIP, 0, s * cheekZ(0)], u: [-1, 0, s * CHEEK], v: [0, 1, 0], n: unit([CHEEK, 0, s]) });
export const sideFlat = (s: number): Flat => ({ o: [P42_TIP, 0, s * P42_W], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, s] });
export const bandFlat = (s: number): Flat => ({ o: [P42_TIP, 0, s * (P42_W + P42_CREASE * LEAN)], u: [-1, 0, 0], v: [0, 1, -s * LEAN], n: unit([0, LEAN, s]) });
export const rearFlat = (): Flat => ({ o: [p42X(P42_REAR), 0, 0], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0] });
/** The roof's height at z. */
export function roofY(z: number): number {
  const a = Math.abs(z);
  for (let i = 1; i < ROOF.length; i++) {
    const p = ROOF[i - 1]!, q = ROOF[i]!;
    if (a <= q[0]) return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]);
  }
  return ROOF[ROOF.length - 1]![1];
}

// --- patches ----------------------------------------------------------------------------------

export type Zone = "lower" | "panel" | "raked" | "brow" | "cheek" | "pillar" | "side" | "band" | "eave" | "roof" | "rear" | "corner" | "tank" | "belly";
/** A flat convex piece of the shell: its corners [d, y, z], the way it faces in the model. */
export interface Patch { zone: Zone; pts: Vec3[]; n: Vec3 }

const EPS = 1e-6;
/** The part of a patch where f >= 0 (f linear over it). */
function clip(p: Patch, f: (q: Vec3) => number): Patch {
  const out: Vec3[] = [];
  for (let i = 0; i < p.pts.length; i++) {
    const a = p.pts[i]!, b = p.pts[(i + 1) % p.pts.length]!;
    const fa = f(a), fb = f(b);
    if (fa >= -EPS) out.push(a);
    if ((fa > EPS && fb < -EPS) || (fa < -EPS && fb > EPS)) {
      const t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
  }
  return { zone: p.zone, pts: out, n: p.n };
}
function area(p: readonly Vec3[]): number {
  let x = 0, y = 0, z = 0;
  for (let i = 1; i + 1 < p.length; i++) {
    const a = p[0]!, b = p[i]!, c = p[i + 1]!;
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    x += u[1] * v[2] - u[2] * v[1]; y += u[2] * v[0] - u[0] * v[2]; z += u[0] * v[1] - u[1] * v[0];
  }
  return Math.hypot(x, y, z) / 2;
}
/** Both parts of every patch either side of f = 0. */
function halve(ps: readonly Patch[], f: (q: Vec3) => number): Patch[] {
  const out: Patch[] = [];
  for (const p of ps) {
    let lo = false, hi = false;
    for (const q of p.pts) { const v = f(q); if (v > EPS) hi = true; if (v < -EPS) lo = true; }
    if (!lo || !hi) { out.push(p); continue; }
    for (const k of [1, -1]) { const c = clip(p, (q) => k * f(q)); if (c.pts.length > 2 && area(c.pts) > 1e-8) out.push(c); }
  }
  return out;
}

/** What a cut's first coordinate runs along: d along the sides, |z| across the nose, z over a whole width. */
export type Axis = "d" | "z" | "signed";
const along = (q: Vec3, axis: Axis): number => (axis === "d" ? q[0] : axis === "z" ? Math.abs(q[2]) : q[2]);

/** A paint boundary: a polyline of (along, y) over the named zones. */
export interface PaintLine { zones: readonly Zone[]; axis: Axis; path: readonly Pt[]; side?: number }
/** The polyline's height at a; flat beyond its ends. */
export function heightAt(path: readonly Pt[], a: number): number {
  if (a <= path[0]![0]) return path[0]![1];
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1]!, q = path[i]!;
    if (a <= q[0]) return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]);
  }
  return path[path.length - 1]![1];
}
/** Cuts the patches along a paint boundary, only where it crosses them. */
export function cutPaint(ps: readonly Patch[], l: PaintLine): Patch[] {
  const out: Patch[] = [];
  const first = l.path[0]![0], last = l.path[l.path.length - 1]![0];
  for (const p of ps) {
    let a0 = Infinity, a1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const q of p.pts) { const a = along(q, l.axis); a0 = Math.min(a0, a); a1 = Math.max(a1, a); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const inside = l.zones.includes(p.zone) && a1 > first + EPS && a0 < last - EPS && (l.side === undefined || p.pts.every((q) => q[2] * l.side! > -EPS));
    if (!inside) { out.push(p); continue; }
    let parts: Patch[] = [p];
    for (const q of l.path) {
      const h = heightAt(l.path, q[0]);
      if (q[0] > a0 + EPS && q[0] < a1 - EPS && h > y0 - 0.4 && h < y1 + 0.4) parts = halve(parts, (v) => along(v, l.axis) - q[0]);
    }
    for (const part of parts) {
      let b0 = Infinity, b1 = -Infinity;
      for (const q of part.pts) { const a = along(q, l.axis); b0 = Math.min(b0, a); b1 = Math.max(b1, a); }
      const mid = (b0 + b1) / 2;
      if (mid < first || mid > last) { out.push(part); continue; }
      // the segment this part lies under, drawn on as a straight line
      let i = 1;
      while (i < l.path.length - 1 && mid > l.path[i]![0]) i++;
      const u = l.path[i - 1]!, w = l.path[i]!, k = (w[1] - u[1]) / (w[0] - u[0]);
      for (const c of halve([part], (v) => v[1] - u[1] - k * (along(v, l.axis) - u[0]))) out.push(c);
    }
  }
  return out;
}
/** Takes a convex opening (corners in (along, y)) out of the patches of a zone. */
export function opening(ps: readonly Patch[], zones: readonly Zone[], axis: Axis, hole: readonly Pt[], onSide?: number): Patch[] {
  let turn = 0;
  for (let i = 0; i < hole.length; i++) { const a = hole[i]!, b = hole[(i + 1) % hole.length]!; turn += a[0] * b[1] - b[0] * a[1]; }
  const k = turn > 0 ? 1 : -1;
  const out: Patch[] = [];
  for (const p of ps) {
    if (!zones.includes(p.zone) || (onSide !== undefined && p.pts.some((q) => q[2] * onSide < -EPS))) { out.push(p); continue; }
    let rest: Patch = p;
    const kept: Patch[] = [];
    for (let i = 0; i < hole.length; i++) {
      const a = hole[i]!, b = hole[(i + 1) % hole.length]!;
      const f = (q: Vec3) => k * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (along(q, axis) - a[0]));
      const outer = clip(rest, (q) => -f(q));
      if (outer.pts.length > 2 && area(outer.pts) > 1e-8) kept.push(outer);
      rest = clip(rest, f);
      if (rest.pts.length < 3 || area(rest.pts) <= 1e-8) break;
    }
    if (rest.pts.length < 3 || area(rest.pts) <= 1e-8) out.push(p);
    else for (const q of kept) out.push(q);
  }
  return out;
}

/** The shell's bare plates. */
export function p42Shell(): Patch[] {
  const out: Patch[] = [];
  const C = P42_CORNER;
  const add = (zone: Zone, n: Vec3, ...pts: Vec3[]) => { out.push({ zone, pts, n }); };
  const F = (z: number, y: number): Vec3 => [faceD(z, y), y, z];
  /** Where the raked face turns into the roof: its last point, the bend's middle, the roof's first point. */
  const crown = (i: number): Vec3[] => {
    const [z, y] = ROOF[i]!;
    const d = rakedD(z, y), low = y - 0.11;
    const foot: Vec3 = [rakedD(z, low), low, z], back: Vec3 = [d + 0.13, y, z];
    return [foot, [(foot[0] + back[0]) / 2 - 0.022, (foot[1] + back[1]) / 2 + 0.03, z], back];
  };
  // the corners behind: the wall turns in over 0.1 m
  const R0 = P42_REAR - 0.12, R1 = P42_REAR - 0.035;
  const section: Pt[] = [[P42_W, P42_FOOT], [P42_W, P42_CREASE], [P42_W - (P42_EAVE - P42_CREASE) * LEAN, P42_EAVE], ROOF[4]!, ROOF[3]!, ROOF[2]!, ROOF[1]!, ROOF[0]!];
  const inset = (z: number, k: number): number => Math.max(0, z - k * Math.min(1, z / 1.25));
  for (const s of [1, -1]) {
    const M = (p: Vec3): Vec3 => [p[0], p[1], s * p[2]];
    const zs = STRIPS;
    for (let i = 0; i + 1 < zs.length; i++) {
      const a = zs[i]!, b = zs[i + 1]!;
      add("lower", [1, 0, 0], M(F(a, P42_FOOT)), M(F(b, P42_FOOT)), M(F(b, kneeY(b))), M(F(a, kneeY(a))));
      const p = [F(a, kneeY(a)), F(b, kneeY(b)), F(b, arcY(b)), F(a, arcY(a))];
      add("panel", [1, 0.5, 0], M(p[0]!), M(p[1]!), M(p[3]!));
      add("panel", [1, 0.5, 0], M(p[1]!), M(p[2]!), M(p[3]!));
      const u = crown(i), v = crown(i + 1);
      add("raked", [1, 0.7, 0], M(p[3]!), M(p[2]!), M(v[0]!), M(u[0]!));
      for (let k = 0; k < 2; k++) {
        add("brow", [1, 1, 0], M(u[k]!), M(v[k]!), M(v[k + 1]!));
        add("brow", [1, 1, 0], M(u[k]!), M(v[k + 1]!), M(u[k + 1]!));
      }
    }
    const Q: Vec3 = [C.d, C.top, C.z], K: Vec3 = [P42_CHEEK, P42_CREASE, P42_W], T: Vec3 = [1.63, P42_EAVE, section[2]![0]];
    const r = crown(4);
    add("cheek", [0.25, 0, s], M([C.d, P42_FOOT, C.z]), M([P42_CHEEK, P42_FOOT, P42_W]), M(K), M(Q), M([C.d, C.knee, C.z]));
    add("pillar", [0.3, 0.3, s], M(Q), M(K), M(T));
    add("pillar", [0.3, 0.3, s], M(Q), M(T), M(r[0]!));
    add("pillar", [0.3, 0.6, s], M(r[0]!), M(T), M(r[1]!));
    add("pillar", [0.3, 0.6, s], M(r[1]!), M(T), M(r[2]!));
    const fronts: number[] = [P42_CHEEK, P42_CHEEK, T[0], r[2]![0], crown(3)[2]![0], crown(2)[2]![0], crown(1)[2]![0], crown(0)[2]![0]];
    const zone: Zone[] = ["side", "band", "eave", "roof", "roof", "roof", "roof"];
    const zone2: Zone[] = ["corner", "corner", "corner", "corner", "corner", "corner", "corner"];
    for (let i = 0; i + 1 < section.length; i++) {
      const a = section[i]!, b = section[i + 1]!;
      const n: Vec3 = [0, i < 1 ? 0 : i < 3 ? LEAN : 1, i < 3 ? s : 0.1 * s];
      add(zone[i]!, n, M([fronts[i]!, a[1], a[0]]), M([R0, a[1], a[0]]), M([R0, b[1], b[0]]), M([fronts[i + 1]!, b[1], b[0]]));
      const rows: Array<[number, number, number]> = [[R0, 0, 0], [R1, 0.04, 0.012], [P42_REAR, 0.13, 0.05]];
      const at = (p: Pt, k: number): Vec3 => [rows[k]![0], p[1] - (p[1] > P42_EAVE ? rows[k]![2] : 0), inset(p[0], rows[k]![1])];
      for (let k = 0; k < 2; k++) {
        add(zone2[i]!, [-0.5, n[1], n[2]], M(at(a, k)), M(at(a, k + 1)), M(at(b, k + 1)));
        add(zone2[i]!, [-0.5, n[1], n[2]], M(at(a, k)), M(at(b, k + 1)), M(at(b, k)));
      }
      if (i > 0) add("rear", [-1, 0, 0], [P42_REAR, 2, 0], M(at(a, 2)), M(at(b, 2)));
      else {
        add("rear", [-1, 0, 0], [P42_REAR, 2, 0], M(at(a, 2)), M(at(b, 2)));
        add("rear", [-1, 0, 0], [P42_REAR, 2, 0], [P42_REAR, P42_FOOT, 0], M(at(a, 2)));
      }
    }
    // the tank's side between the trucks, flush with the body's
    const tank: Pt[] = [[6.24, P42_FOOT], [7.28, 0.786], [13.52, 0.786], [14.53, P42_FOOT]];
    add("tank", [0, 0, s], ...tank.map(([d, y]): Vec3 => [d, y, s * P42_W]));
    for (let i = 0; i < 3; i++) {
      const a = tank[i]!, b = tank[i + 1]!;
      add("belly", [i === 0 ? 0.4 : i === 2 ? -0.4 : 0, -1, 0], [a[0], a[1], 0], [a[0], a[1], s * P42_W], [b[0], b[1], s * P42_W], [b[0], b[1], 0]);
    }
    const y = P42_FOOT;
    add("belly", [0, -1, 0], [0, y, 0], [C.d, y, s * C.z], [P42_CHEEK, y, s * P42_W], [6.24, y, s * P42_W], [6.24, y, 0]);
    add("belly", [0, -1, 0], [14.53, y, 0], [14.53, y, s * P42_W], [R0, y, s * P42_W], [R1, y, s * inset(P42_W, 0.04)], [P42_REAR, y, s * inset(P42_W, 0.13)], [P42_REAR, y, 0]);
  }
  return out;
}

// --- drawing ----------------------------------------------------------------------------------

const cell = (v: number): number => Math.round(v * 20000);
/**
 * Draws the patches, each in its paint. A corner that lies on another patch's edge becomes a
 * corner of that patch too, so that every shared edge has the same points on both sides.
 */
export function drawShell(m: MeshBuilder, ps: readonly Patch[], paint: (p: Patch, mid: Vec3) => string): void {
  const points: Vec3[] = [];
  const known = new Map<string, number>();
  const ids = ps.map((p) => {
    const out: number[] = [];
    for (const q of p.pts) {
      const key = `${cell(q[0])},${cell(q[1])},${cell(q[2])}`;
      let id = known.get(key);
      if (id === undefined) { id = points.length; known.set(key, id); points.push(q); }
      if (out.length === 0 || (out[out.length - 1] !== id && out[0] !== id)) out.push(id);
    }
    return out;
  });
  const order = points.map((_, i) => i).sort((a, b) => points[a]![0] - points[b]![0] || a - b);
  const ds = order.map((i) => points[i]![0]);
  const from = (d: number): number => { let lo = 0, hi = ds.length; while (lo < hi) { const k = (lo + hi) >> 1; if (ds[k]! < d) lo = k + 1; else hi = k; } return lo; };
  const T = 6e-5;
  // plates of one paint that face one way are drawn together
  const groups: Array<{ key: string; mat: string; n: Vec3; pts: Vec3[] }> = [];
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i]!, ring = ids[i]!;
    const loop: Vec3[] = [];
    for (let j = 0; j < ring.length; j++) {
      const a = points[ring[j]!]!, b = points[ring[(j + 1) % ring.length]!]!;
      loop.push(a);
      const e: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(e[0], e[1], e[2]);
      const on: Array<{ t: number; p: Vec3 }> = [];
      const d1 = Math.max(a[0], b[0]) + T;
      for (let k = from(Math.min(a[0], b[0]) - T); k < ds.length && ds[k]! <= d1; k++) {
        const q = points[order[k]!]!;
        const w: Vec3 = [q[0] - a[0], q[1] - a[1], q[2] - a[2]];
        const t = (w[0] * e[0] + w[1] * e[1] + w[2] * e[2]) / (l * l);
        if (t * l <= T || (1 - t) * l <= T) continue;
        if (Math.hypot(w[0] - e[0] * t, w[1] - e[1] * t, w[2] - e[2] * t) < T) on.push({ t, p: q });
      }
      on.sort((u, v) => u.t - v.t);
      for (const q of on) loop.push(q.p);
    }
    const mid: Vec3 = [0, 0, 0];
    for (const q of p.pts) for (let k = 0; k < 3; k++) mid[k] = mid[k]! + q[k]! / p.pts.length;
    const mat = paint(p, mid);
    if (mat === "") continue;
    const key = `${mat} ${p.zone} ${p.n[0]} ${p.n[1]} ${p.n[2]}`;
    let g = groups.find((u) => u.key === key);
    if (!g) { g = { key, mat, n: p.n, pts: [] }; groups.push(g); }
    for (const q of triangles(loop)) g.pts.push([P42_TIP - q[0], q[1], q[2]]);
  }
  for (const g of groups) m.facets(g.mat, g.pts, g.n);
}
/** A convex loop, corners on its straight edges included, as well-shaped triangles. */
function triangles(loop: readonly Vec3[]): Vec3[] {
  const ring = loop.slice(), out: Vec3[] = [];
  while (ring.length > 3) {
    let best = -1, score = 0;
    const whole = area(ring);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[i]!, c = ring[(i + 1) % ring.length]!;
      const s = area([a, b, c]);
      const ab = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), bc = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), ca = Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
      const long = Math.max(ab, bc, ca), q = s / (long * long);
      if (s > 1e-9 && whole - s > 1e-9 && q > score) { score = q; best = i; }
    }
    if (best < 0) break;
    out.push(ring[(best + ring.length - 1) % ring.length]!, ring[best]!, ring[(best + 1) % ring.length]!);
    ring.splice(best, 1);
  }
  if (ring.length === 3 && area(ring) > 1e-9) out.push(ring[0]!, ring[1]!, ring[2]!);
  return out;
}
