// The curved skin the CD 230 family's cabs are built on (cd230Body.ts, cd242Body.ts): a body
// lofted in plan. At every height a ring whose two ends are rounded noses - a superelliptic
// quarter that meets the sides tangentially - and whose sides follow a half-width table. Panels
// are laid on the nose by (s, y): s the arc length around it from its centre line, so panes, lamps
// and grilles follow the surface instead of floating on a flat plane.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";

export type Profile = ReadonlyArray<readonly [number, number]>;

export interface Skin {
  /** The nose's centre line: [y, x]. */
  tip: Profile;
  /** Half the body's width: [y, z]. */
  half: Profile;
  /** How far behind the centre line the nose turns into the straight side, m. */
  setback: number;
  /** The heights where either table changes its slope: a panel's face splits there. */
  kinks: number[];
  /** The nose's arc length at REF_Y, which every (s, y) position is measured in. */
  refArc: number;
  /** The shell's samples around half a nose, as fractions of its arc. */
  steps: readonly number[];
}

const REF_Y = 3.0;
const PLAN_POWER = 2.2;
const PLAN_N = 48;

export function lerpTable(table: Profile, y: number): number {
  if (y <= table[0]![0]) return table[0]![1];
  for (let i = 1; i < table.length; i++) {
    const [y0, v0] = table[i - 1]!;
    const [y1, v1] = table[i]!;
    if (y <= y1) return v0 + ((v1 - v0) * (y - y0)) / (y1 - y0);
  }
  return table[table.length - 1]![1];
}

export function makeSkin(tip: Profile, half: Profile, setback: number, steps: readonly number[]): Skin {
  const kinks = [...new Set([...tip, ...half].map((p) => p[0]))].sort((a, b) => a - b);
  const sk: Skin = { tip, half, setback, kinks, refArc: 1, steps };
  sk.refArc = noseArc(sk, REF_Y);
  return sk;
}

/** The nose's plan curve at height y (+z half), as points and cumulative arc lengths from its centre line. */
function noseCurve(sk: Skin, y: number): { pts: Array<[number, number]>; arc: number[] } {
  const tip = lerpTable(sk.tip, y), hw = lerpTable(sk.half, y);
  const pts: Array<[number, number]> = [];
  const arc: number[] = [];
  for (let k = 0; k <= PLAN_N; k++) {
    // denser toward the side, where the curve turns
    const t = 1 - Math.pow(1 - k / PLAN_N, 1.5);
    pts.push([tip - sk.setback * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(t, PLAN_POWER)))), t * hw]);
    arc.push(k === 0 ? 0 : arc[k - 1]! + Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]));
  }
  return { pts, arc };
}
/** How far out along x the nose stands at (z, y). */
export function noseX(sk: Skin, z: number, y: number): number {
  const t = Math.min(1, Math.abs(z) / lerpTable(sk.half, y));
  return lerpTable(sk.tip, y) - sk.setback * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(t, PLAN_POWER))));
}
/** The arc length from the nose's centre line to the start of the straight side, at height y. */
export function noseArc(sk: Skin, y: number): number {
  const { arc } = noseCurve(sk, y);
  return arc[arc.length - 1]!;
}
/**
 * The point `d` off the skin at end `e` (+1 front), `s` around the nose from its centre line
 * (s > 0 toward +z; past the nose it runs back along the side), height y, and the skin's
 * horizontal outward normal. s is measured at REF_Y and scaled with the nose's own arc at other
 * heights: the shell and the panels then join the same fractions of the curve from height to height.
 */
export function onNose(sk: Skin, e: number, s: number, y: number, d: number): { p: Vec3; n: Vec3 } {
  const zs = s < 0 ? -1 : 1;
  const { pts, arc } = noseCurve(sk, y);
  const last = arc.length - 1;
  const a = (Math.abs(s) * arc[last]!) / sk.refArc;
  let x = 0, z = 0, nx = 0, nz = 1;
  if (a >= arc[last]!) {
    x = pts[last]![0] - (a - arc[last]!);
    z = pts[last]![1];
  } else {
    let k = 1;
    while (arc[k]! < a) k++;
    const p0 = pts[k - 1]!, p1 = pts[k]!;
    const f = (a - arc[k - 1]!) / (arc[k]! - arc[k - 1]!);
    const tx = p1[0] - p0[0], tz = p1[1] - p0[1];
    const l = Math.hypot(tx, tz);
    x = p0[0] + f * tx;
    z = p0[1] + f * tz;
    nx = tz / l;
    nz = -tx / l;
  }
  return { p: [e * (x + d * nx), y, zs * (z + d * nz)], n: [e * nx, 0, zs * nz] };
}

export type SY = [number, number];
/** A rounded rectangle in (s, y), counter-clockwise. */
export function roundRect(s0: number, s1: number, y0: number, y1: number, r: number, n = 3): SY[] {
  const rr = Math.min(r, (s1 - s0) / 2, (y1 - y0) / 2);
  if (rr <= 1e-6) return [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
  const out: SY[] = [];
  const corner = (cs: number, cy: number, a0: number): void => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + (Math.PI / 2) * (i / n);
      out.push([cs + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
  };
  corner(s1 - rr, y0 + rr, -Math.PI / 2);
  corner(s1 - rr, y1 - rr, 0);
  corner(s0 + rr, y1 - rr, Math.PI / 2);
  corner(s0 + rr, y0 + rr, Math.PI);
  return out;
}
/** The outline mirrored to the other side of the nose's centre line when s is -1. */
export const mirrored = (poly: readonly SY[], s: number): SY[] => poly.map((p): SY => [s * p[0], p[1]]);

/** The y span of a convex (s, y) outline at s. */
function spanAt(poly: readonly SY[], s: number): [number, number] {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!;
    if ((a[0] - s) * (b[0] - s) > 0 || a[0] === b[0]) {
      if (a[0] === s) {
        lo = Math.min(lo, a[1]);
        hi = Math.max(hi, a[1]);
      }
      continue;
    }
    const y = a[1] + ((s - a[0]) * (b[1] - a[1])) / (b[0] - a[0]);
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return [lo, hi];
}

/**
 * The same point on the shell as it is drawn, flat between its samples: the panels' faces then
 * run parallel to the shell's and to each other, however thin the layers are.
 */
function onFacet(sk: Skin, e: number, s: number, y: number, d: number): Vec3 {
  const zs = s < 0 ? -1 : 1, a = Math.abs(s) / sk.refArc;
  let k = 1;
  while (k < sk.steps.length && sk.steps[k]! < a) k++;
  if (k >= sk.steps.length) return onNose(sk, e, s, y, d).p;
  const s0 = sk.steps[k - 1]!, s1 = sk.steps[k]!, f = (a - s0) / (s1 - s0);
  const p = onNose(sk, e, zs * s0 * sk.refArc, y, d).p, q = onNose(sk, e, zs * s1 * sk.refArc, y, d).p;
  return [p[0] + f * (q[0] - p[0]), y, p[2] + f * (q[2] - p[2])];
}

/** Wound triangles in groups that one normal of six can face. */
function split(tris: readonly Vec3[]): Array<[Vec3, Vec3[]]> {
  const dirs: Vec3[] = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
  const out = dirs.map((d): [Vec3, Vec3[]] => [d, []]);
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const a = tris[i]!, b = tris[i + 1]!, c = tris[i + 2]!;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    let k = 0, best = -Infinity;
    dirs.forEach((d, j) => {
      const q = d[0] * n[0]! + d[1] * n[1]! + d[2] * n[2]!;
      if (q > best + 1e-12) {
        best = q;
        k = j;
      }
    });
    out[k]![1].push(a, b, c);
  }
  return out.filter((g) => g[1].length > 0);
}

export interface PanelOptions {
  /** false leaves the edge walls out: a pane inside its frame, whose edge nobody sees. */
  walls?: boolean;
}
/**
 * A panel laid on the nose: the convex (s, y) outline from `d0` (sunk into the skin) out to
 * `d1`, its face cut where the shell's samples stand and split where the profile kinks.
 */
export function nosePanel(m: MeshBuilder, sk: Skin, mat: string, e: number, poly: readonly SY[], d0: number, d1: number, o: PanelOptions = {}): void {
  const s0 = Math.min(...poly.map((p) => p[0])), s1 = Math.max(...poly.map((p) => p[0]));
  const all: number[] = poly.map((p) => p[0]);
  for (const f of sk.steps)
    for (const s of [-f * sk.refArc, f * sk.refArc]) if (s > s0 && s < s1) all.push(s);
  // and where the outline crosses a kink, so that no column's face bridges one
  for (const h of sk.kinks)
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length]!;
      if ((a[1] - h) * (b[1] - h) < 0) all.push(a[0] + ((h - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
    });
  all.sort((a, b) => a - b);
  const ss = all.filter((s, i) => i === 0 || s - all[i - 1]! > 1e-3);
  const spans = ss.map((s) => spanAt(poly, s));
  const at = (s: number, y: number, d: number): Vec3 => onFacet(sk, e, s, y, d);
  const front: Vec3[] = [], edges: Vec3[] = [];
  const quad = (out: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => { out.push(a, b, c, a, c, d); };
  for (let i = 1; i < ss.length; i++) {
    const a = ss[i - 1]!, b = ss[i]!;
    const la = spans[i - 1]![0], ha = spans[i - 1]![1], lb = spans[i]![0], hb = spans[i]![1];
    const ys = sk.kinks.filter((h) => h > Math.max(la, lb) - 1e-6 && h < Math.min(ha, hb) + 1e-6 && h > Math.min(la, lb) + 1e-4 && h < Math.max(ha, hb) - 1e-4);
    const rows: Array<[number, number]> = [[la, lb], ...ys.map((h): [number, number] => [h, h]), [ha, hb]];
    for (let r = 1; r < rows.length; r++) {
      const q0 = rows[r - 1]!, q1 = rows[r]!;
      quad(front, at(a, q0[0], d1), at(b, q0[1], d1), at(b, q1[1], d1), at(a, q1[0], d1));
    }
    if (o.walls === false) continue;
    // each wall faces away from the outline within the surface: up or down, and along the nose
    const t = onNose(sk, e, (a + b) / 2, (la + ha) / 2, 0).n;
    const wall = (ya: number, yb: number, sign: number): void => {
      const n: Vec3 = [t[2] * e * (yb - ya) * sign, (b - a) * sign, -t[0] * e * (yb - ya) * sign];
      const w: Vec3[] = [];
      quad(w, at(a, ya, d0), at(b, yb, d0), at(b, yb, d1), at(a, ya, d1));
      edges.push(...facing(w[0]!, w[1]!, w[2]!, n), ...facing(w[3]!, w[4]!, w[5]!, n));
    };
    wall(la, lb, -1);
    wall(ha, hb, 1);
  }
  const mid = onNose(sk, e, (s0 + s1) / 2, (poly[0]![1] + poly[1]![1]) / 2, 0).n;
  m.facets(mat, front, mid);
  if (o.walls === false) return;
  // already wound; the leaf's normal only has to agree with each of them
  for (const [n, pts] of split(edges)) m.facets(mat, pts, n);
  // the end walls, facing along the skin away from the panel
  for (const dir of [-1, 1]) {
    const i = dir < 0 ? 0 : ss.length - 1;
    const lo = spans[i]![0], hi = spans[i]![1];
    if (hi - lo < 1e-4) continue;
    const s = ss[i]!;
    const p = at(s, (lo + hi) / 2, 0), q = at(s + 0.01, (lo + hi) / 2, 0);
    const wall: Vec3[] = [];
    quad(wall, at(s, lo, d0), at(s, hi, d0), at(s, hi, d1), at(s, lo, d1));
    m.facets(mat, wall, [(q[0] - p[0]) * dir, 0, (q[2] - p[2]) * dir]);
  }
}

// --- the sides --------------------------------------------------------------------------

/** The side wall's z at height y on side s, d off the skin. */
export const sideZ = (sk: Skin, s: number, y: number, d: number): number => s * (lerpTable(sk.half, y) + d);
/** Splits an (x, y) outline where the side wall's lean changes. */
function splitAtBreaks(sk: Skin, q: Ring): Ring[] {
  let rings: Ring[] = [q];
  for (const p of sk.half) {
    const h = p[0];
    rings = rings.flatMap((r) => {
      const ys = r.map((v) => v[1]);
      if (Math.min(...ys) >= h - 1e-9 || Math.max(...ys) <= h + 1e-9) return [r];
      const clip = (above: boolean): Ring => {
        const out: Ring = [];
        const inside = (y: number): boolean => (above ? y >= h : y <= h);
        for (let i = 0; i < r.length; i++) {
          const a = r[i]!, b = r[(i + 1) % r.length]!;
          if (inside(a[1])) out.push(a);
          if (inside(a[1]) !== inside(b[1])) {
            const t = (h - a[1]) / (b[1] - a[1]);
            out.push([a[0] + t * (b[0] - a[0]), h]);
          }
        }
        return out;
      };
      return [clip(false), clip(true)];
    });
  }
  return rings;
}
/** A flat panel on side s: the (x, y) outline from d - depth to d, split where the wall's lean changes. */
export function sidePanel(m: MeshBuilder, sk: Skin, mat: string, s: number, q: Ring, d: number, depth = 0.035): void {
  for (const ring of splitAtBreaks(sk, q)) m.slab(mat, ring.map(([x, y]): Vec3 => [x, y, sideZ(sk, s, y, d)]), [0, 0, -s * depth]);
}
/** One-sided outlines painted `d` off side s's wall (a seam, a rib's face, a pane in its frame). */
export function sideDecal(m: MeshBuilder, sk: Skin, mat: string, s: number, qs: Ring[], d: number): void {
  const pts: Vec3[] = [];
  for (const q of qs)
    for (const ring of splitAtBreaks(sk, q)) {
      const p = ring.map(([x, y]): Vec3 => [x, y, sideZ(sk, s, y, d)]);
      for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
    }
  m.facets(mat, pts, [0, 0, s]);
}

// --- the shell --------------------------------------------------------------------------

export type Region = "front" | "rear" | "cab" | "side";
/** What an edge of the plan is painted at a height: the painted strip's name (one leaf each) and its material. */
export interface Paint {
  strip: string;
  mat: string;
}
interface RingPoint {
  x: number;
  z: number;
  /** The region of the edge from this point to the next, the side or end it belongs to, and how far round the nose it is (0 to 1). */
  region: Region;
  sign: number;
  f: number;
}
/** The shell's plan at height y; `cabX` splits the sides into cab sections and machine room. */
function shellRing(sk: Skin, y: number, cabX: number | null): RingPoint[] {
  const out: RingPoint[] = [];
  const n = sk.steps.length;
  const nose = (e: number, i: number, zs: number, region: Region, sign: number): void => {
    const p = onNose(sk, e, zs * sk.steps[i]! * sk.refArc, y, 0).p;
    const j = Math.min(n - 1, zs === e ? Math.max(0, i - 1) : i + 1);
    out.push({ x: p[0], z: p[2], region, sign, f: (sk.steps[i]! + sk.steps[j]!) / 2 });
  };
  const hw = lerpTable(sk.half, y);
  const side = (zs: number): void => {
    if (cabX === null) return;
    out.push({ x: -zs * cabX, z: zs * hw, region: "side", sign: zs, f: 1 });
    out.push({ x: zs * cabX, z: zs * hw, region: "cab", sign: zs, f: 1 });
  };
  const wall: Region = cabX === null ? "side" : "cab";
  for (let i = 0; i < n - 1; i++) nose(1, i, -1, "front", 1);
  nose(1, n - 1, -1, wall, -1);
  side(-1);
  for (let i = n - 1; i > 0; i--) nose(-1, i, -1, "rear", -1);
  for (let i = 0; i < n - 1; i++) nose(-1, i, 1, "rear", -1);
  nose(-1, n - 1, 1, wall, 1);
  side(1);
  for (let i = n - 1; i > 0; i--) nose(1, i, 1, "front", 1);
  return out;
}

/** The triangle wound to face along n. */
function facing(a: Vec3, b: Vec3, c: Vec3, n: Vec3): Vec3[] {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const nn = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  return nn[0]! * n[0] + nn[1]! * n[1] + nn[2]! * n[2] >= 0 ? [a, b, c] : [a, c, b];
}

export interface ShellSpec {
  heights: readonly number[];
  cabX: number | null;
  paint: (region: Region, y: number, f: number) => Paint;
  /**
   * The sole's step at the cab's corner: between these heights the last strip of the nose is cut
   * along its diagonal, the lower rear half painted as the side.
   */
  step?: readonly [number, number];
  /** The cap over the top ring. */
  cap: string;
}
export function drawShell(m: MeshBuilder, sk: Skin, spec: ShellSpec): void {
  // one leaf per region and strip: a stable id for each painted strip
  const groups = new Map<string, { where: string; strip: string; mat: string; normal: Vec3; pts: Vec3[] }>();
  const add = (where: string, paint: Paint, normal: Vec3, pts: Vec3[]): void => {
    const key = `${where}|${paint.strip}`;
    let g = groups.get(key);
    if (!g) {
      g = { where, strip: paint.strip, mat: paint.mat, normal, pts: [] };
      groups.set(key, g);
    }
    g.pts.push(...pts);
  };
  const last = sk.steps.length - 1;
  const lastF = (sk.steps[last]! + sk.steps[last - 1]!) / 2;
  for (let i = 1; i < spec.heights.length; i++) {
    const y0 = spec.heights[i - 1]!, y1 = spec.heights[i]!;
    const lo = shellRing(sk, y0, spec.cabX), hi = shellRing(sk, y1, spec.cabX);
    const ym = (y0 + y1) / 2;
    for (let j = 0; j < lo.length; j++) {
      const k = (j + 1) % lo.length;
      const edge = lo[j]!;
      const nose = edge.region === "front" || edge.region === "rear";
      const where = nose ? edge.region : `${edge.region} ${edge.sign > 0 ? "right" : "left"}`;
      const normal: Vec3 = nose ? [edge.sign, 0, 0] : [0, 0, edge.sign];
      const a: Vec3 = [lo[j]!.x, y0, lo[j]!.z], b: Vec3 = [lo[k]!.x, y0, lo[k]!.z];
      const c: Vec3 = [hi[k]!.x, y1, hi[k]!.z], d: Vec3 = [hi[j]!.x, y1, hi[j]!.z];
      // wound by the edge's own outward normal
      const en: Vec3 = [b[2] - a[2], 0, -(b[0] - a[0])];
      const paint = spec.paint(edge.region, ym, edge.f);
      if (spec.step && nose && ym > spec.step[0] && ym < spec.step[1] && Math.abs(edge.f - lastF) < 1e-9) {
        // the corner's end stands at b when |x| falls from a to b
        const rearAtB = Math.abs(b[0]) < Math.abs(a[0]);
        const zs = a[2] > 0 ? 1 : -1;
        const sole = spec.paint("side", ym, 1);
        const sideWhere = `side ${zs > 0 ? "right" : "left"}`;
        const lower = rearAtB ? facing(a, b, c, en) : facing(a, b, d, en);
        const upper = rearAtB ? facing(a, c, d, en) : facing(b, c, d, en);
        add(sideWhere, { strip: `${sole.strip} step`, mat: sole.mat }, [0, 0, zs], lower);
        add(where, paint, normal, upper);
        continue;
      }
      add(where, paint, normal, [...facing(a, b, c, en), ...facing(a, c, d, en)]);
    }
  }
  const keys = [...groups.keys()].sort();
  const wheres = [...new Set(keys.map((key) => groups.get(key)!.where))];
  for (const where of wheres)
    m.scope(where, () => {
      for (const key of keys) {
        const g = groups.get(key)!;
        if (g.where !== where) continue;
        m.scope(g.strip, () => {
          if (g.normal[2] !== 0) return m.facets(g.mat, g.pts, g.normal);
          // a nose's two halves apart: near the sides the wall hardly faces along x
          for (const zs of [-1, 1]) {
            const half: Vec3[] = [];
            for (let i = 0; i < g.pts.length; i += 3) if ((g.pts[i]![2] + g.pts[i + 1]![2] + g.pts[i + 2]![2]) * zs > 0) half.push(g.pts[i]!, g.pts[i + 1]!, g.pts[i + 2]!);
            m.facets(g.mat, half, [g.normal[0], 0, zs]);
          }
        });
      }
    });
  const top = spec.heights[spec.heights.length - 1]!;
  m.cap(spec.cap, shellRing(sk, top, spec.cabX).map((p): [number, number] => [p.x, p.z]), top);
}
