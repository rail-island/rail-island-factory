// The Shinkansen 0 series' nose, from its tip to the crew door: the round bullet with its cap,
// the cab standing on it with framed panes, the plough under it with the V-shaped vane, the lamps.
//
// Measured with cameras fitted to five photographs of 21-1, 22-1, 21-120 and the set R61
// (assets/shinkansen-0/SOURCES.md; residuals mostly under 3 px on 960 px pictures). d runs back
// from the nose tip, y up from the rail, z is the real car's half width (1.69 m), scaled by `KZ`
// to the 3.06 m body: not at all at the cap, so that its seam stays a circle, fully from 3.2 m on.
//   tip d 0 y 1.75; cap seam d 0.47, a circle of 0.68 m radius about y 1.755
//   bonnet's crown y 2.44 / 2.64 / 2.80 / 2.94 / 3.04 / 3.11 at d 0.43 / 0.78 / 1.08 / 1.45 / 1.83 / 2.2
//   half width 0.67 / 0.915 / 1.22 / 1.43 / 1.585 / 1.66 / 1.69 at d 0.47 / 0.845 / 1.5 / 2.2 / 3.0 / 3.7 / 4.4
//   windscreen's middle d 2.24 y 3.11 to d 2.76 y 3.65; its corner post d 3.0 to 3.39 at z 1.3;
//   the post between the side panes d 3.70 to 3.86, the last one d 4.14 to 4.26, all foot y 3.05, head y 3.46
//   lamp d 0.845 y 1.764, 0.235 m radius; the paint's lower edge level at y 1.02 all round
//   plough foot y 0.17, d 0.03 in the middle, half width 1.1 at d 1.25; vane's point d 0.1 y 0.70,
//   its ends d 0.92 y 1.04 z 0.73; skirt's edge y 0.62

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText } from "./strokeFont.ts";
import { add, cross, dot, lerp, loftQuad, mul, sub, unit, type Pt } from "./sliceLoft.ts";

export type At = (d: number) => number;

/** The car body's section behind the nose: half width, the paint's lower edge, the widest line, the shoulder and the crown. */
export const BODY = { W: 1.53, A: 1.02, wa: 0.98, Y: 1.6, S: 3.15, C: 3.975, lean: 0.985, arc: 9, power: 2.7 } as const;
/** Behind this the body is the plain car section (shinkansen0.ts). */
export const JOIN = 5.2;
/** The light cap's seam. */
export const CAP = 0.47;
/** The cab stands between the bonnet's sections and the first full side. */
const CAB_END = 4.3;
const HEAD_Y = 3.465;

/** The side's half width at height y, belly to shoulder and beyond. */
export const sideZ = (y: number): number => BODY.W * (1 - ((1 - BODY.lean) * (y - BODY.Y)) / (BODY.S - BODY.Y));
/** The car section's point i (0 the shoulder .. arc the crown). */
export const arcPoint = (i: number): Pt => {
  if (i >= BODY.arc) return [0, BODY.C];
  const a = (i / BODY.arc) * (Math.PI / 2), q = 2 / BODY.power;
  return [BODY.W * BODY.lean * Math.cos(a) ** q, BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q];
};

/** A smooth curve through a table without overshoot (Fritsch-Carlson), over the square root of d: a round tip starts straight in it. */
function curve(table: readonly Pt[]): At {
  const x = table.map((p) => Math.sqrt(p[0])), y = table.map((p) => p[1]);
  const slope = x.slice(1).map((v, i) => (y[i + 1]! - y[i]!) / (v - x[i]!));
  const t = x.map((_, i) => {
    if (i === 0) return slope[0]!;
    if (i === x.length - 1) return slope[i - 1]!;
    const [a, b] = [slope[i - 1]!, slope[i]!];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (d) => {
    const u = Math.sqrt(Math.max(0, d));
    if (u >= x[x.length - 1]!) return y[y.length - 1]!;
    let i = 0;
    while (i + 2 < x.length && x[i + 1]! < u) i++;
    const h = x[i + 1]! - x[i]!, s = (u - x[i]!) / h;
    return y[i]! * (1 + 2 * s) * (1 - s) ** 2 + t[i]! * h * s * (1 - s) ** 2 + y[i + 1]! * s * s * (3 - 2 * s) + t[i + 1]! * h * s * s * (s - 1);
  };
}

const KZ: Pt[] = [[0.5, 1], [3.2, BODY.W / 1.69]];
const kz = (d: number): number => lerp(KZ, d);
const crown = curve([[0, 1.75], [0.04, 1.95], [0.12, 2.11], [0.27, 2.29], [0.43, 2.42], [0.56, 2.51], [0.78, 2.64], [1.08, 2.79], [1.45, 2.93], [1.83, 3.035], [2.2, 3.11], [3.0, 3.19], [3.7, 3.25], [4.3, 3.3]]);
const halfWidth = curve([[0, 0], [0.04, 0.2], [0.12, 0.36], [0.27, 0.53], [0.47, 0.68], [0.845, 0.915], [1.5, 1.22], [2.2, 1.43], [3.0, 1.585], [3.7, 1.66], [4.3, 1.69]]);
/** The bullet's underside down to the paint's edge, and from there on the edge's half width. */
const chin = curve([[0, 1.75], [0.03, 1.6], [0.08, 1.47], [0.18, 1.3], [0.33, 1.15], [0.47, 1.07], [0.56, BODY.A]]);
const CHIN_END = 0.56;
const edgeHalf = curve([[0.56, 0], [0.6, 0.22], [0.7, 0.42], [0.92, 0.7], [1.25, 0.98], [1.74, 1.25], [2.2, 1.4], [3.0, 1.54], [3.7, 1.61], [4.3, 1.69 * BODY.wa]]);
const belly = curve([[0, 1.75], [0.47, 1.75], [1.0, 1.74], [2.0, 1.7], [3.2, 1.62], [4.3, BODY.Y]]);
/** The upper section's superellipse exponent: round at the cap, a full shoulder at the cab. */
const FULL: Pt[] = [[0.47, 2], [1.0, 2.35], [1.5, 2.8], [2.2, 3.7], [3.0, 4.8], [3.7, 7], [4.3, 10]];

const LOW = 7;
const UP = 13;
/** The lower quarter's points by height, so that their lines run smoothly along the nose. */
const LEVEL = [0, 0.045, 0.13, 0.26, 0.42, 0.6, 0.8, 1];
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The bullet's half section at d, its lower edge (or underside) to its crown: [z, y]. */
function bullet(d: number): Pt[] {
  const w = halfWidth(d) * kz(d), yb = belly(d), top = crown(d), n = 2 / lerp(FULL, d);
  const open = d > CHIN_END;
  const wa = open ? edgeHalf(d) * kz(d) : 0;
  // the lower quarter is an ellipse, cut at the paint's edge
  const a1 = Math.acos(Math.min(1, wa / Math.max(1e-9, w))), low = open ? BODY.A : chin(d), h = (yb - low) / Math.max(1e-9, Math.sin(a1));
  const side = smooth(3.3, CAB_END, d);
  const pts: Pt[] = [];
  for (let i = 0; i <= LOW; i++) {
    const drop = (yb - low) * (1 - LEVEL[i]!);
    pts.push([w * Math.sqrt(Math.max(0, 1 - (drop / Math.max(1e-9, h)) ** 2)), yb - drop]);
  }
  for (let i = 1; i <= UP; i++) {
    const a = (i / UP) * (Math.PI / 2);
    if (i === UP) { pts.push([0, top]); continue; }
    const z = w * Math.cos(a) ** n, y = yb + (top - yb) * Math.sin(a) ** n;
    pts.push([y < 3.07 ? z + (sideZ(y) - z) * side : z, y]);
  }
  return pts;
}

/** The section between the cab's last post and the plain car: the lower quarter, the shoulder and the roof's arc. */
function behindCab(d: number): Pt[] {
  const t = smooth(CAB_END, JOIN, d), q = 2 / 2.2, h = 1.45 * kz(CAB_END), c0 = 3.945;
  const cab: Pt[] = [[sideZ(3.06), 3.06], [1.57 * kz(CAB_END), 3.27]];
  for (let i = 2; i <= BODY.arc; i++) {
    const a = ((i - 2) / (BODY.arc - 2)) * (Math.PI / 2);
    cab.push(i === BODY.arc ? [0, c0] : [h * Math.cos(a) ** q, HEAD_Y + (c0 - HEAD_Y) * Math.sin(a) ** q]);
  }
  const low = bullet(CAB_END), out: Pt[] = [];
  for (let i = 0; i <= LOW; i++) {
    const f = LEVEL[i]!, line: Pt = [BODY.W * (BODY.wa + (1 - BODY.wa) * f), BODY.A + (BODY.Y - BODY.A) * f];
    out.push([low[i]![0] + (line[0] - low[i]![0]) * t, low[i]![1] + (line[1] - low[i]![1]) * t]);
  }
  for (let i = 0; i <= BODY.arc; i++) {
    const e = arcPoint(i);
    out.push([cab[i]![0] + (e[0] - cab[i]![0]) * t, cab[i]![1] + (e[1] - cab[i]![1]) * t]);
  }
  return out;
}

interface Ring { d: number; pts: Pt[] }
const FRONT: Ring[] = [0, 0.005, 0.02, 0.045, 0.08, 0.125, 0.18, 0.245, 0.315, 0.39, CAP, 0.56, 0.64, 0.74, 0.88, 1.04, 1.26, 1.52, 1.82, 2.2, 2.6, 3.0, 3.4, 3.8, CAB_END].map((d) => ({ d, pts: bullet(d) }));
/** The crew door's leaf, d and y. */
export const CREW: Pt = [4.47, 5.03];
export const CREW_Y: Pt = [1.38, 3.12];
const REAR: Ring[] = [CAB_END, CREW[0], 4.72, 4.95, CREW[1], JOIN].map((d) => ({ d, pts: behindCab(d) }));

/** The half width of the nose at (d, y) on the drawn facets. */
export function noseZ(d: number, y: number): number {
  if (d >= JOIN) return sideZ(y);
  const rings = d < CAB_END ? FRONT : REAR;
  let i = 0;
  while (i + 2 < rings.length && rings[i + 1]!.d < d) i++;
  const at = (r: Ring): number => {
    for (let k = 0; k + 1 < r.pts.length; k++) {
      const p = r.pts[k]!, q = r.pts[k + 1]!;
      if (y >= p[1] - 1e-9 && y <= q[1] + 1e-9) return q[1] - p[1] < 1e-9 ? p[0] : p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]);
    }
    return y < r.pts[0]![1] ? r.pts[0]![0] : 0;
  };
  const a = rings[i]!, b = rings[i + 1]!, t = Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d)));
  return at(a) + (at(b) - at(a)) * t;
}
/** The bonnet's height at (d, half width z). */
function bonnetY(d: number, z: number): number {
  let i = 0;
  while (i + 2 < FRONT.length && FRONT[i + 1]!.d < d) i++;
  const at = (r: Ring): number => {
    for (let k = r.pts.length - 1; k > LOW; k--) {
      const q = r.pts[k]!, p = r.pts[k - 1]!;
      if (z <= p[0] + 1e-9) return p[0] - q[0] < 1e-9 ? q[1] : q[1] + ((p[1] - q[1]) * (z - q[0])) / (p[0] - q[0]);
    }
    return r.pts[LOW]![1];
  };
  const a = FRONT[i]!, b = FRONT[i + 1]!, t = Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d)));
  return at(a) + (at(b) - at(a)) * t;
}

/** The nose's frame: d to model x, and which way the car looks. */
class Skin {
  readonly e: number;
  constructor(readonly m: MeshBuilder, readonly X: At) { this.e = Math.sign(X(0) - X(1)); }
  p(d: number, y: number, z: number): Vec3 { return [this.X(d), y, z]; }
  /** The side's outward normal at (d, y), side s. */
  normal(d: number, y: number, s: number): Vec3 {
    const fd = (noseZ(d + 0.03, y) - noseZ(Math.max(0, d - 0.03), y)) / (d + 0.03 - Math.max(0, d - 0.03)), fy = (noseZ(d, y + 0.03) - noseZ(d, y - 0.03)) / 0.06;
    const n = unit([this.e * fd, -fy, 1]);
    return [n[0], n[1], s * n[2]];
  }
  /** A point on the side, `proud` off it. */
  on(d: number, y: number, s: number, proud: number): Vec3 { return add(this.p(d, y, s * noseZ(d, y)), mul(this.normal(d, y, s), proud)); }
  /** A point on the bonnet. */
  top(d: number, z: number, proud: number): Vec3 {
    const y = (a: number, b: number): number => bonnetY(a, Math.abs(b));
    const n = unit([(this.e * (y(d + 0.04, z) - y(d - 0.04, z))) / 0.08, 1, -(y(d, z + 0.03) - y(d, z - 0.03)) / 0.06]);
    return add(this.p(d, y(d, z), z), mul(n, proud));
  }
  quad(mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3): void { this.m.facets(mat, [a, b, c, a, c, d], out); }
}

/** Painted between the curves `lo` and `hi` over d0..d1 on both sides, leaving `gap` free (a door that opens). */
export function nosePaint(m: MeshBuilder, X: At, mat: string, lo: readonly Pt[], hi: readonly Pt[], d1: number, proud: number, gap?: Pt): void {
  const k = new Skin(m, X), d0 = lo[0]![0];
  const cuts = [...lo.map((p) => p[0]), ...hi.map((p) => p[0]), ...FRONT.map((r) => r.d), ...REAR.map((r) => r.d), d1, ...(gap ? [gap[0], gap[1]] : [])];
  const ds = cuts.filter((d) => d >= d0 && d <= d1).sort((a, b) => a - b).filter((d, i, a) => i === 0 || d - a[i - 1]! > 1e-6);
  const rows = 6;
  for (const s of [1, -1]) for (let i = 0; i + 1 < ds.length; i++) {
    const [a, b] = [ds[i]!, ds[i + 1]!];
    if (gap && a >= gap[0] - 1e-6 && b <= gap[1] + 1e-6) continue;
    const at = (d: number, j: number): Vec3 => { const l = lerp(lo, d), h = lerp(hi, d); return k.on(d, l + ((h - l) * j) / rows, s, proud); };
    for (let j = 0; j < rows; j++) k.quad(mat, at(a, j), at(b, j), at(b, j + 1), at(a, j + 1), [0, 0, s]);
  }
}

/** Lettering on the nose's side, centred at d and moved by `shift` along the reading direction, its foot at y. */
export function noseLettering(m: MeshBuilder, X: At, text: string, d: number, y: number, h: number, mat: string, shift = 0): void {
  const k = new Skin(m, X), tris = strokeText(text, 0, y, h, h * 0.58, h * 0.18, false, h * 0.13), w = Math.max(...tris.map((p) => p[0]));
  for (const s of [1, -1]) m.facets(mat, tris.map(([u, v]) => k.on(d - k.e * s * (u - w / 2 + shift), v, s, 0.005)), [0, 0, s]);
}

// --- the body --------------------------------------------------------------------------------------

/** The lofted skin: the cap, the bonnet and the sides, the roof behind the cab; `doorway` leaves the crew door's open. */
function skin(k: Skin, doorway: boolean, stripe: string): void {
  const { m } = k;
  const loft = (rings: readonly Ring[], mat: (d: number, j: number) => string, hole: boolean): void => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < rings.length; i++) {
      const [a, b] = [rings[i]!, rings[i + 1]!], dm = (a.d + b.d) / 2;
      const cut: Pt | null = hole && a.d >= CREW[0] - 1e-6 && b.d <= CREW[1] + 1e-6 ? CREW_Y : null;
      for (let j = 0; j + 1 < a.pts.length; j++) {
        const at = (r: Ring, q: number): Vec3 => k.p(r.d, r.pts[q]![1], s * r.pts[q]![0]);
        const [p0, p1, p2, p3] = [at(a, j), at(a, j + 1), at(b, j + 1), at(b, j)];
        const c = mul(add(add(p0, p1), add(p2, p3)), 0.25);
        const o = sub(c, k.p(dm + 0.7, 1.9, 0));
        // split along the diagonal that lies further out: the bullet is round everywhere
        if (!cut && dot(sub(add(p1, p3), add(p0, p2)), o) > 0) m.facets(mat(dm, j), [p1, p2, p3, p1, p3, p0], o);
        else loftQuad(m, mat(dm, j), [p0, p1, p2, p3], o, cut);
      }
    }
  };
  m.scope("bullet", () => loft(FRONT, (d) => (d < CAP ? "cap" : "body"), false));
  m.scope("behind the cab", () => loft(REAR, (d, j) => (j >= LOW + 3 && d > 4.72 ? "roof" : j === LOW + 2 && d > 4.95 ? stripe : "body"), doorway));
  m.scope("cowl", () => {
    // the first louvre behind the cab, and the dark step under the cowl's edge
    const at = (d: number, u: number, s: number, proud: number): Vec3 => { const r = behindCab(d), i = Math.min(BODY.arc - 1, Math.floor(u + 1e-9)), f = u - i, a = r[LOW + 1 + i]!, b = r[LOW + 2 + i]!, n = unit([0, a[0] - b[0], b[1] - a[1]]); return k.p(d, a[1] + (b[1] - a[1]) * f + n[1] * proud, s * (a[0] + (b[0] - a[0]) * f + n[2] * proud)); };
    for (const s of [1, -1]) {
      const patch = (mat: string, d0: number, d1: number, u0: number, u1: number, proud: number): void => k.quad(mat, at(d0, u0, s, proud), at(d1, u0, s, proud), at(d1, u1, s, proud), at(d0, u1, s, proud), [0, 1, s * 0.6]);
      patch("slot", 4.955, 5.195, 2.01, 2.09, 0.006);
      for (const [a, b] of [[4.78, 4.945], [4.955, 5.16]] as const) { patch("slot", a, b, 3.05, 4, 0.008); patch("slot", a, b, 4, 4.95, 0.008); patch("roof", a, b, 3.45, 3.62, 0.016); patch("roof", a, b, 4.35, 4.52, 0.016); }
    }
  });
  m.scope("floor", () => {
    const rings = [...FRONT.filter((r) => r.d >= CHIN_END), ...REAR.slice(1)];
    for (let i = 0; i + 1 < rings.length; i++) {
      const [a, b] = [rings[i]!, rings[i + 1]!], [za, zb] = [a.pts[0]![0], b.pts[0]![0]];
      k.quad("under", k.p(a.d, BODY.A, -za), k.p(a.d, BODY.A, za), k.p(b.d, BODY.A, zb), k.p(b.d, BODY.A, -zb), [0, -1, 0]);
    }
  });
}

/** The cap's seam and its catches, the hatch's joint on the bonnet. */
function joints(k: Skin): void {
  const { m } = k;
  m.scope("cap seam", () => {
    for (const s of [1, -1]) for (let j = 0; j + 1 <= LOW + UP; j++) {
      const at = (d: number, q: number): Vec3 => { const [z, y] = bullet(d)[q]!; const v = unit([0.35 * k.e, y - 1.755, s * z]); return add(k.p(d, y, s * z), mul(v, 0.004)); };
      const [a, b, c, d] = [at(CAP - 0.012, j), at(CAP - 0.012, j + 1), at(CAP + 0.004, j + 1), at(CAP + 0.004, j)];
      k.quad("seam", a, b, c, d, sub(a, k.p(1.2, 1.755, 0)));
    }
  });
  m.scope("cap catches", () => {
    for (const s of [1, -1]) {
      for (const y of [1.5, 1.98]) {
        const at = (d: number, dy: number): Vec3 => k.on(d, y + dy, s, 0.045);
        m.slab("cap", [at(0.3, -0.026), at(0.44, -0.034), at(0.44, 0.034), at(0.3, 0.026)], mul(k.normal(0.38, y, s), -0.07));
      }
      m.slab("seam", [[0.36, 1.71], [0.42, 1.7], [0.42, 1.78], [0.36, 1.77]].map(([d, y]): Vec3 => k.on(d!, y!, s, 0.012)), mul(k.normal(0.39, 1.74, s), -0.02));
    }
  });
  m.scope("bonnet hatch", () => {
    const line: Array<[number, number]> = [];
    for (let i = 0; i <= 8; i++) { const z = 0.52 * Math.sin((i / 8) * (Math.PI / 2)); line.push([0.6 + 0.42 * (1 - Math.cos((i / 8) * (Math.PI / 2))), z]); }
    for (const d of [1.3, 1.6, 1.95, 2.24]) line.push([d, 0.52 + (d - 1.02) * 0.03]);
    for (const s of [1, -1]) for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!], g = 0.009;
      // the joint's width lies across its run
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nd = (-(b[1] - a[1]) / l) * g, nz = ((b[0] - a[0]) / l) * g;
      k.quad("seam", k.top(a[0], s * a[1], 0.009), k.top(b[0], s * b[1], 0.009), k.top(b[0] + nd, s * (b[1] + nz), 0.009), k.top(a[0] + nd, s * (a[1] + nz), 0.009), [0, 1, 0]);
    }
  });
}

// --- the cab ---------------------------------------------------------------------------------------

/** The roof's edge over the panes, corner post to the last one: side point [d, y, real z], the roof's middle over it [d, y], and the sill under it (d). */
const EDGE: ReadonlyArray<{ h: Vec3; c: Pt; sill: number }> = [
  { h: [3.39, 3.49, 1.25], c: [2.76, 3.65], sill: 3.0 },
  { h: [3.62, 3.47, 1.33], c: [2.98, 3.765], sill: 3.35 },
  { h: [3.86, 3.45, 1.4], c: [3.3, 3.85], sill: 3.7 },
  { h: [4.2, 3.45, 1.44], c: [3.9, 3.915], sill: 4.12 },
];
const SILL_Y = 3.05;
const ROOF = BODY.arc - 2;

/** The roof over the cab, row r (the panes' edge) from the side (i 0) to the middle. */
function roofPoint(r: number, i: number): Vec3 {
  if (r === EDGE.length) { const p = behindCab(CAB_END)[LOW + 3 + i]!; return [CAB_END, p[1], p[0]]; }
  const { h, c } = EDGE[r]!, a = (i / ROOF) * (Math.PI / 2), q = 2 / 2.2;
  const u = i === ROOF ? 0 : Math.cos(a) ** q;
  // over the windscreen the edge falls almost straight from the middle to the corner, a flat V from ahead
  const lift = r === 0 ? 1 - u ** 1.4 : i === ROOF ? 1 : Math.sin(a) ** q;
  return [c[0] + (h[0] - c[0]) * u * u, h[1] + (c[1] - h[1]) * lift, h[2] * BODY.W / 1.69 * u];
}

/** Where the panes stand on the bonnet: under column i of the windscreen, and under edge r of the side. */
const screenFoot = (i: number): Vec3 => {
  const z = (roofPoint(0, i)[2] / roofPoint(0, 0)[2]), zf = 1.306 * (BODY.W / 1.69) * z, d = 2.24 + 0.76 * z ** 1.9;
  return [d, bonnetY(d, zf) - 0.012, zf];
};
const sideFoot = (r: number): Vec3 => {
  if (r === 0) return screenFoot(0);
  const d = EDGE[r]!.sill;
  return [d, SILL_Y, noseZ(d, SILL_Y) - 0.004];
};

interface CabLook { frame: string; /** The frames' width beside the glass (m). */ rim: number }

function cab(k: Skin, look: CabLook): void {
  const { m } = k;
  const P = (v: Vec3, s: number): Vec3 => k.p(v[0], v[1], s * v[2]);
  m.scope("cab roof", () => {
    for (const s of [1, -1]) for (let r = 0; r < EDGE.length; r++) for (let i = 0; i < ROOF; i++)
      k.quad("body", P(roofPoint(r, i), s), P(roofPoint(r + 1, i), s), P(roofPoint(r + 1, i + 1), s), P(roofPoint(r, i + 1), s), [0, 1, s * 0.5]);
  });
  m.scope("cab corners", () => {
    // from the last post to the first full side: sill, middle, head
    const sec = behindCab(CAB_END), r = EDGE.length - 1, foot = sideFoot(r), head = roofPoint(r, 0);
    const mid: Vec3 = [(foot[0] + head[0]) / 2, (foot[1] + head[1]) / 2, (foot[2] + head[2]) / 2];
    const back = [LOW + 1, LOW + 2, LOW + 3].map((j): Vec3 => [CAB_END, sec[j]![1], sec[j]![0]]);
    for (const s of [1, -1]) [foot, mid].forEach((a, j) => k.quad("body", P(a, s), P(back[j]!, s), P(back[j + 1]!, s), P(j ? head : mid, s), [0, 0, s]));
  });
  // a pane: its frame over the whole field, then rubber and glass inside it, between a foot and a head curve
  const pane = (s: number, feet: readonly Vec3[], heads: readonly Vec3[], out: Vec3, inset: readonly [number, number]): void => {
    const n = feet.length - 1, F = feet.map((v) => P(v, s)), H = heads.map((v) => P(v, s));
    const len = (row: readonly Vec3[]): number[] => { const l: number[] = [0]; for (let i = 0; i < n; i++) l.push(l[i]! + Math.hypot(...sub(row[i + 1]!, row[i]!))); return l; };
    const fl = len(F), hl = len(H), height = Math.hypot(...sub(H[0]!, F[0]!));
    /** The field's point u along (0 .. 1) and v up. */
    const at = (u: number, v: number): Vec3 => {
      const on = (row: readonly Vec3[], l: readonly number[]): Vec3 => { const t = u * l[n]!; let i = 0; while (i + 1 < n && l[i + 1]! < t) i++; return add(row[i]!, mul(sub(row[i + 1]!, row[i]!), (t - l[i]!) / (l[i + 1]! - l[i]!))); };
      return add(mul(on(F, fl), 1 - v), mul(on(H, hl), v));
    };
    const layer = (mat: string, gap: number, r: number, proud: number): void => {
      const u0 = (inset[0] + gap) / fl[n]!, u1 = 1 - (inset[1] + gap) / fl[n]!, v0 = (0.022 + gap) / height, v1 = 1 - (0.012 + gap) / height;
      const us = [...new Set([u0, u0 + r / fl[n]!, ...fl.map((l) => l / fl[n]!).filter((u) => u > u0 + 1e-3 + r / fl[n]! && u < u1 - 1e-3 - r / fl[n]!), u1 - r / fl[n]!, u1])];
      const cutV = (r * 0.8) / height;
      for (let i = 0; i + 1 < us.length; i++) {
        const c = (u: number): number => (Math.abs(u - u0) < 1e-9 || Math.abs(u - u1) < 1e-9 ? cutV : 0);
        const [a, b] = [us[i]!, us[i + 1]!];
        const raw = [at(a, v0 + c(a)), at(b, v0 + c(b)), at(b, v1 - c(b)), at(a, v1 - c(a))];
        let nn = unit(cross(sub(raw[2]!, raw[0]!), sub(raw[3]!, raw[1]!)));
        if (dot(nn, out) < 0) nn = mul(nn, -1);
        const q = raw.map((v) => add(v, mul(nn, proud)));
        k.quad(mat, q[0]!, q[1]!, q[2]!, q[3]!, nn);
      }
    };
    for (let i = 0; i < n; i++) k.quad(look.frame, F[i]!, F[i + 1]!, H[i + 1]!, H[i]!, out);
    layer("rubber", look.rim, 0.05, 0.006);
    layer("cabGlass", look.rim + 0.022, 0.045, 0.012);
  };
  const cols = Array.from({ length: ROOF + 1 }, (_, i) => ROOF - i);
  m.scope("windscreen", () => { for (const s of [1, -1]) pane(s, cols.map(screenFoot), cols.map((i) => roofPoint(0, i)), [k.e, 0.6, s * 0.3], [0.0, 0.012]); });
  m.scope("side windows", () => {
    for (const s of [1, -1]) {
      pane(s, [0, 1, 2].map(sideFoot), [0, 1, 2].map((r) => roofPoint(r, 0)), [k.e * 0.3, 0.2, s], [0.012, 0]);
      pane(s, [2, 3].map(sideFoot), [2, 3].map((r) => roofPoint(r, 0)), [k.e * 0.1, 0.2, s], [0, 0]);
    }
  });
  m.scope("gutter", () => {
    // the drip rail over the panes, round the front
    const run: Vec3[] = [...cols.map((i) => roofPoint(0, i)), ...[1, 2, 3].map((r) => roofPoint(r, 0))];
    for (const s of [1, -1]) for (let i = 0; i + 1 < run.length; i++) m.rod(look.frame, P(run[i]!, s), P(run[i + 1]!, s), 0.016, 4, false);
  });
  m.scope("wipers", () => {
    for (const s of [1, -1]) for (const z of [0.3, 0.72]) {
      const f = 2.24 + 0.76 * (z / 1.306) ** 1.9, foot = k.top(f - 0.09, s * z, 0.02);
      const tip = k.p(f + 0.27, 3.42, s * (z - 0.16));
      m.rod("rubber", foot, tip, 0.012, 4);
      m.rod("rubber", add(tip, [-k.e * 0.13, 0.13, s * 0.03]), add(tip, [k.e * 0.17, -0.18, -s * 0.03]), 0.012, 4);
    }
  });
  m.scope("aerial", () => {
    // a swept mast with its blade lying back from the top
    m.slab("body", [k.p(4.1, 3.9, 0.035), k.p(4.44, 3.92, 0.035), k.p(4.56, 4.25, 0.022), k.p(4.38, 4.25, 0.022)], [0, 0, -0.07]);
    m.slab("body", [k.p(4.36, 4.245, 0.09), k.p(4.84, 4.245, 0.07), k.p(4.84, 4.245, -0.07), k.p(4.36, 4.245, -0.09)], [0, 0.03, 0]);
    for (const s of [1, -1]) m.rod("frame", k.p(3.02, 3.79, s * 0.3), k.p(3.02, 3.79, s * 0.52), 0.014, 4);
  });
}

// --- the lamps -------------------------------------------------------------------------------------

function lamps(k: Skin): void {
  const { m } = k, D = 0.845, Y = 1.764;
  for (const s of [1, -1])
    m.scope(s > 0 ? "right lamp" : "left lamp", () => {
      const n = k.normal(D, Y, s), u0 = unit(cross([0, 1, 0], n)), u = mul(u0, u0[0] * k.e < 0 ? -1 : 1), v = unit(cross(n, u)), up = mul(v, v[1] < 0 ? -1 : 1);
      // a point of the lamp's face: f forward, h up in its tangent plane, laid back on the skin
      const at = (f: number, h: number, proud: number): Vec3 => k.on(D - k.e * (u[0] * f + up[0] * h), Y + u[1] * f + up[1] * h, s, proud);
      const N = 22, c = (i: number): number => Math.cos((i / N) * 2 * Math.PI), q = (i: number): number => Math.sin((i / N) * 2 * Math.PI);
      const ring = (mat: string, r0: number, p0: number, r1: number, p1: number): void => { for (let i = 0; i < N; i++) k.quad(mat, at(r0 * c(i), r0 * q(i), p0), at(r0 * c(i + 1), r0 * q(i + 1), p0), at(r1 * c(i + 1), r1 * q(i + 1), p1), at(r1 * c(i), r1 * q(i), p1), n); };
      ring("lampBowl", 0, 0.006, 0.11, 0.006);
      ring("lampBowl", 0.11, 0.006, 0.212, 0.006);
      ring("chrome", 0.207, 0.016, 0.236, 0.02);
      ring("chrome", 0.236, 0.02, 0.246, 0.002);
      const disc = (mat: string, f: number, h: number, r: number, sides: number, proud: number): void => { for (let i = 0; i < sides; i++) { const [a, b] = [(i / sides) * 2 * Math.PI, ((i + 1) / sides) * 2 * Math.PI]; m.facets(mat, [at(f, h, proud), at(f + r * Math.cos(a), h + r * Math.sin(a), proud), at(f + r * Math.cos(b), h + r * Math.sin(b), proud)], n); } };
      // two head lamps one over the other behind, the tail lamp's filter ahead of them
      for (const h of [-0.097, 0.097]) { disc("lampRim", -0.07, h, 0.09, 14, 0.01); disc("lampGlass", -0.07, h, 0.076, 14, 0.014); }
      for (let i = 0; i < 10; i++) {
        const [a, b] = [-1.25 + 0.25 * i, -1.25 + 0.25 * (i + 1)], r = 0.195, x = 0.045;
        k.quad("lampRed", at(x, r * Math.sin(a), 0.011), at(x, r * Math.sin(b), 0.011), at(Math.max(x, r * Math.cos(b)), r * Math.sin(b), 0.011), at(Math.max(x, r * Math.cos(a)), r * Math.sin(a), 0.011), n);
      }
    });
}

// --- the plough ------------------------------------------------------------------------------------

/** The plough's upright lines: where each starts under the paint's edge (d) and where it ends [d, y, real z]; behind them the skirts go on. */
const PLOUGH: ReadonlyArray<{ top: number; foot: Vec3 }> = [
  { top: 0.565, foot: [0.03, 0.17, 0] }, { top: 0.6, foot: [0.06, 0.17, 0.24] }, { top: 0.68, foot: [0.15, 0.17, 0.46] }, { top: 0.8, foot: [0.31, 0.17, 0.66] },
  { top: 0.98, foot: [0.55, 0.17, 0.84] }, { top: 1.22, foot: [0.88, 0.17, 0.99] }, { top: 1.48, foot: [1.14, 0.17, 1.08] }, { top: 1.74, foot: [1.42, 0.38, 1.17] },
  { top: 2.1, foot: [1.85, 0.54, 1.27] }, { top: 2.65, foot: [2.52, 0.605, 1.41] }, { top: 3.4, foot: [3.38, 0.62, 1.54] }, { top: 4.35, foot: [4.35, 0.62, 1.589] },
];
/** The skirt's lower edge and its half width there. */
export const SKIRT = { y: 0.62, deep: 0.55, w: 0.94 * BODY.W } as const;

/** The plough's point: line i (whole or between two), t up from the foot (0) to the paint's edge (1). */
function ploughPoint(i: number, t: number): Vec3 {
  const at = (j: number): Vec3 => {
    const { top, foot } = PLOUGH[j]!, bow = lerp([[0, 1.9], [6, 1.6], [9, 1]], j);
    const zt = j ? edgeHalf(top) * kz(top) - 0.008 : 0, zf = foot[2] * kz(foot[0]);
    return [foot[0] + (top - foot[0]) * t ** bow, foot[1] + (BODY.A - 0.002 - foot[1]) * t, zf + (zt - zf) * t ** lerp([[0, 1.25], [9, 1]], j)];
  };
  const j = Math.min(PLOUGH.length - 2, Math.floor(i)), a = at(j), b = at(j + 1), f = i - j;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

function plough(k: Skin): void {
  const { m } = k, P = (v: Vec3, s: number): Vec3 => k.p(v[0], v[1], s * v[2]);
  const outward = (i: number, s: number): Vec3 => { const v = ploughPoint(i, 0.5); return [k.e * Math.max(0.05, 1.6 - v[0]) , 0, s * v[2]]; };
  const mat = (i: number): string => (i < 9 ? "plough" : "skirt");
  const rows = [0, 0.14, 0.32, 0.52, 0.75, 1];
  m.scope("sheet", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < PLOUGH.length; i++) {
      const o = outward(i + 0.5, s);
      for (let r = 0; r + 1 < rows.length; r++) k.quad(mat(i), P(ploughPoint(i, rows[r]!), s), P(ploughPoint(i + 1, rows[r]!), s), P(ploughPoint(i + 1, rows[r + 1]!), s), P(ploughPoint(i, rows[r + 1]!), s), o);
      // its inner face and the thickness of its foot
      const inner = (j: number, t: number): Vec3 => { const v = ploughPoint(j, t); return [v[0] + 0.045, v[1] + (t === 0 ? 0.0 : 0), Math.max(0, v[2] - 0.04)]; };
      for (const [a, b] of [[0, 0.32], [0.32, 1]] as const) k.quad("under", P(inner(i, a), s), P(inner(i + 1, a), s), P(inner(i + 1, b), s), P(inner(i, b), s), mul(o, -1));
      k.quad(mat(i), P(ploughPoint(i, 0), s), P(ploughPoint(i + 1, 0), s), P(inner(i + 1, 0), s), P(inner(i, 0), s), [0, -1, 0]);
    }
  });
  m.scope("vane", () => {
    // the V: a blade standing out of the plough from a point in its middle up to the paint's edge
    // seen from ahead both its halves are straight: 0.47 m up for each metre out
    const line = [0, 0.6, 1.3, 2, 2.7, 3.3, 3.85].map((j): [number, number] => {
      let t = 0.62;
      for (let q = 0; q < 6; q++) t = Math.min(0.985, (0.7 + 0.45 * ploughPoint(j, t)[2] - 0.17) / (BODY.A - 0.172));
      return [j, t];
    });
    for (const s of [1, -1]) for (let i = 0; i + 1 < line.length; i++) {
      const pt = ([j, t]: [number, number], reach: number, dy: number): Vec3 => {
        const v = ploughPoint(j, t), l = Math.hypot(1.0, v[2] * 0.75);
        return [v[0] - (reach * 1.0) / l, v[1] + dy, v[2] + (reach * v[2] * 0.75) / l];
      };
      const reach = (q: number): number => [0.16, 0.16, 0.155, 0.145, 0.125, 0.09, 0.03][q]!;
      const [a, b] = [line[i]!, line[i + 1]!];
      const up = [pt(a, -0.03, 0.03), pt(b, -0.03, 0.03), pt(b, reach(i + 1), 0.018), pt(a, reach(i), 0.018)].map((v) => P(v, s));
      const low = [pt(a, -0.03, -0.045), pt(b, -0.03, -0.045), pt(b, reach(i + 1), -0.025), pt(a, reach(i), -0.025)].map((v) => P(v, s));
      k.quad("plough", up[0]!, up[1]!, up[2]!, up[3]!, [0, 1, 0]);
      k.quad("plough", low[0]!, low[1]!, low[2]!, low[3]!, [0, -1, 0]);
      k.quad("plough", up[3]!, up[2]!, low[2]!, low[3]!, [k.e, 0, s * 0.4]);
    }
  });
  m.scope("side plates", () => {
    // the swept plates behind the plough's foot, down from the skirt
    for (const s of [1, -1]) {
      const z = (v: number): number => v * (BODY.W / 1.69);
      m.slab("fin", [k.p(1.06, 0.178, s * z(1.13)), k.p(1.4, 0.178, s * z(1.36)), k.p(1.84, 0.66, s * z(1.45)), k.p(1.52, 0.66, s * z(1.24))], [0, 0, -s * 0.03]);
    }
  });
  m.scope("rail guards", () => {
    for (const s of [1, -1]) {
      const a = ploughPoint(2.4, 0), b = ploughPoint(4.2, 0), n = unit([-(b[2] - a[2]), 0, b[0] - a[0]]);
      const at = (v: Vec3, y: number, off: number): Vec3 => k.p(v[0] + n[0] * off, y, s * (v[2] + n[2] * off));
      m.slab("plough", [at(a, 0.16, 0.05), at(b, 0.16, 0.05), at(b, 0.34, 0.05), at(a, 0.34, 0.05)], sub(at(a, 0.16, -0.02), at(a, 0.16, 0.05)));
      m.slab("bogieFrame", [at(a, 0.05, 0.075), at(b, 0.05, 0.075), at(b, 0.2, 0.075), at(a, 0.2, 0.075)], sub(at(a, 0.05, 0.03), at(a, 0.05, 0.075)));
      for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, v: Vec3 = [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t]; m.rod("bolt", at(v, 0.27, 0.045), at(v, 0.27, 0.064), 0.016, 6); }
    }
  });
  m.scope("bolts", () => {
    for (const s of [1, -1]) for (const [t, from, to, step] of [[0.94, 4.1, 9.6, 0.42], [0.8, 3.7, 7.8, 0.5]] as const)
      for (let i = from; i <= to; i += step) {
        const v = ploughPoint(i, t), o = unit(cross(sub(ploughPoint(i + 0.1, t), v), sub(ploughPoint(i, t - 0.05), v))), n = mul(o, o[2] < 0 ? -1 : 1);
        m.rod("bolt", P(add(v, mul(n, -0.004)), s), P(add(v, mul(n, 0.012)), s), 0.015, 5);
      }
  });
}

export interface NoseLook extends CabLook {
  /** The roof edge's paint behind the cab. */
  stripe: string;
  /** Leaves the crew door's doorway open in the skin: the caller draws an opening door. */
  doorway: boolean;
}

/** The whole nose, tip to JOIN; the caller paints the livery on it. */
export function drawNose(m: MeshBuilder, X: At, look: NoseLook): void {
  const k = new Skin(m, X);
  m.scope("skin", () => skin(k, look.doorway, look.stripe));
  m.scope("joints", () => joints(k));
  cab(k, look);
  m.scope("headlights", () => lamps(k));
  m.scope("plough", () => plough(k));
}

/** The crew door: a narrow leaf's joint, its tall window, the handrails beside it (drawn shut). */
export function crewDoor(m: MeshBuilder, X: At, fixed: boolean): void {
  const k = new Skin(m, X), [a, b] = CREW, [y0, y1] = CREW_Y;
  for (const s of [1, -1]) {
    if (fixed) {
      const strip = (mat: string, d0: number, d1: number, v0: number, v1: number, proud: number, rows = 1): void => { for (let j = 0; j < rows; j++) { const [p, q] = [v0 + ((v1 - v0) * j) / rows, v0 + ((v1 - v0) * (j + 1)) / rows]; k.quad(mat, k.on(d0, p, s, proud), k.on(d1, p, s, proud), k.on(d1, q, s, proud), k.on(d0, q, s, proud), [0, 0, s]); } };
      strip("doorSeam", a, a + 0.02, y0, y1, 0.018, 6);
      strip("doorSeam", b - 0.02, b, y0, y1, 0.012, 4);
      strip("doorSeam", a + 0.02, b - 0.02, y1 - 0.02, y1, 0.018);
      strip("frame", a + 0.022, b - 0.022, y0, y0 + 0.03, 0.012);
      strip("rubber", a + 0.1, b - 0.1, 2.17, 2.91, 0.009, 2);
      strip("glass", a + 0.125, b - 0.125, 2.2, 2.88, 0.014, 2);
      strip("frame", b - 0.1, b - 0.05, 1.98, 2.1, 0.012);
    }
    for (const d of [a - 0.085, b + 0.085]) m.rod("rail", k.on(d, 1.5, s, 0.004), k.on(d, 2.72, s, 0.004), 0.012, 4);
  }
}
