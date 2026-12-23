// The Citroen Type H (HY) panel van's own body and wheels (docs/models/world-trucks.md), drawn for
// the world truck kit by `typeHShell: true` on its CabSpec (`typeHVanCab`) and by
// `TruckSpec.ownWheel` (`typeHWheel`).
//
// The van drawn is the one of 1964-1969: the one-piece windscreen (from 1964), the round rear wheel
// arches (squared rear wings came in 1969) and the rear-hinged cab doors, which the grey van of
// 1981 has too. Measured on the photographs in assets/citroen-h-van/: seven cameras and the body's
// corners solved together, scaled by the published 2.53 m wheelbase (the corners agree to about
// 3 px). What the photographs say and the first model missed: the cab narrows forwards in plan,
// from 1.95 m at the door's rear edge to 1.51 m at the windscreen's head and 1.38 m at its foot, so
// the front wings stand out beside it; the nose is a truncated wedge standing on the cab's raked
// front, 0.53 m wide at its top and 0.73 m at its foot, its ribbed cheeks running down to the bumper.
//
// Lengths below are `u`, metres back from a plane 45 mm behind the front bumper's face (the front axle
// at 1.10, the rear one at 3.63); heights are the photographs', 2.30 m to the crown, and `H` brings
// them to the 2.22 m the catalog states (Y_SCALE 1 would give the measured height).

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rollWheels } from "./rolling.ts";
import { axleY, type CabPlace, type CabResult, type CabSpec, type Kit, type WheelPlace } from "./truckKit.ts";

const SHIFT = 0.045;
const SILL = 0.345;
const Y_SCALE = 0.959;
const H = (y: number): number => (y <= SILL ? y : SILL + (y - SILL) * Y_SCALE);

/** Half widths of the body, the sliding door, the front wings. */
const HW = 0.976;
const SLIDE = 1.018;
const WING = 0.995;
/** u of the cab's rear edge and of the rear wall; the axles. */
const PILLAR = 1.5;
const REAR = 4.18;
const FRONT_AXLE = 1.1;
const REAR_AXLE = 3.63;
const HUB = 0.335;
/** The cab's gutter, the ribs' pitch. */
const GUTTER = 1.945;
const PITCH = 0.0432;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** The cab's raked front: its u and half width at height y. */
const frontU = (y: number): number => 0.27 + (y - 0.491) * 0.344;
const frontZ = (y: number): number => 0.688 + (y - 0.491) * 0.0473;
/** The seam between the nose and the cheek. */
const seamU = (y: number): number => 0.056 + (y - 0.503) * 0.109;
const seamZ = (y: number): number => 0.479 - (y - 0.503) * 0.158;
/** The nose's flat front face, and where it bends back. */
const noseU = (y: number): number => 0.01 + (y - 0.513) * 0.085;
const noseZ = (y: number): number => 0.272 + (1.357 - y) * 0.121;
/** The cab door's half width at (u, y): straight from the front's edge to the pillar. */
const doorZ = (u: number, y: number): number => lerp(frontZ(y), HW, Math.min(1, (u - frontU(y)) / (PILLAR - frontU(y))));

/** The roof's section over the gutter: half width and height, crown last. */
const ROOF: ReadonlyArray<readonly [number, number]> = [[HW, 2.0], [0.962, 2.06], [0.931, 2.1], [0.877, 2.145], [0.713, 2.195], [0.423, 2.255], [0.2, 2.288], [0, 2.3]];
/** The cab roof's dome, level by level: height, its front's u, its half width at the hoop, the plan's squareness, how much it narrows forwards. */
const DOME: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [GUTTER, 0.768, 0.966, 18, 0.212], [2.0, 0.768, 0.966, 12, 0.2], [2.06, 0.782, 0.95, 7, 0.18], [2.11, 0.815, 0.91, 5, 0.15], [2.16, 0.885, 0.83, 3.8, 0.1],
  [2.205, 0.985, 0.66, 3, 0.05], [2.25, 1.115, 0.44, 2.6, 0], [2.28, 1.25, 0.25, 2.3, 0], [2.298, 1.44, 0.06, 2, 0],
];

/** A face of the van: (a along it, height or across b, metres out of it) to a point. */
type Face = (a: number, b: number, out: number) => Vec3;
type P2 = readonly [number, number];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** A convex outline with its corners rounded by r (n steps a corner). */
function rounded(pts: readonly P2[], r: number, n = 3): P2[] {
  const out: P2[] = [];
  pts.forEach((p, i) => {
    const q = pts[(i + pts.length - 1) % pts.length]!;
    const s = pts[(i + 1) % pts.length]!;
    const la = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const lb = Math.hypot(s[0] - p[0], s[1] - p[1]);
    const ra = Math.min(r, la * 0.48) / la;
    const rb = Math.min(r, lb * 0.48) / lb;
    const a: P2 = [lerp(p[0], q[0], ra), lerp(p[1], q[1], ra)];
    const b: P2 = [lerp(p[0], s[0], rb), lerp(p[1], s[1], rb)];
    for (let j = 0; j <= n; j++) {
      // a circular arc from a to b, as the rational curve pulled to the corner
      const t = j / n;
      const [wa, wp, wb] = [(1 - t) * (1 - t), 2 * Math.SQRT1_2 * t * (1 - t), t * t];
      const w = wa + wp + wb;
      out.push([(a[0] * wa + p[0] * wp + b[0] * wb) / w, (a[1] * wa + p[1] * wp + b[1] * wb) / w]);
    }
  });
  return out;
}
const rect = (a0: number, a1: number, b0: number, b1: number): P2[] => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];

/** The van's drawing tools over the kit. */
class Van {
  constructor(readonly k: Kit, readonly ox: number) {}
  pt(u: number, y: number, z: number): Vec3 { return [this.ox - SHIFT - u, H(y), z]; }
  x(u: number): number { return this.ox - SHIFT - u; }
  side(s: number, hw = HW): Face { return (u, y, o) => this.pt(u, y, s * (hw + o)); }
  door(s: number): Face { return (u, y, o) => this.pt(u, y, s * (doorZ(u, y) + o)); }
  /** A cheek: a from the nose's seam (0) to the cab's front edge (1). */
  cheek(s: number): Face {
    return (a, y, o) => {
      const du = frontU(y) - seamU(y);
      const dz = frontZ(y) - seamZ(y);
      const l = Math.hypot(du, dz);
      return this.pt(seamU(y) + du * a - (dz / l) * o, y, s * (seamZ(y) + dz * a + (du / l) * o));
    };
  }
  readonly front: Face = (z, y, o) => this.pt(frontU(y) - o, y, z);
  readonly nose: Face = (z, y, o) => this.pt(noseU(y) - o, y, z);
  readonly rear: Face = (z, y, o) => this.pt(REAR + o, y, z);

  /** Two triangles over four corners, seen from the side `out` points to. */
  quad(mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3): void { this.k.m.facets(mat, [a, b, c, a, c, d], out); }
  /** A panel on a face, `out` proud of it, its edges going `depth` in; its back lies hidden in the van and is not drawn. */
  panel(mat: string, f: Face, outline: readonly P2[], out: number, depth = 0.02): void {
    const top = outline.map((p) => f(p[0], p[1], out));
    const low = outline.map((p) => f(p[0], p[1], out - depth));
    const n = top.length;
    const normal = sub(top[0]!, low[0]!);
    for (let i = 1; i + 1 < n; i++) this.k.m.facets(mat, [top[0]!, top[i]!, top[i + 1]!], normal);
    const c = [0, 1, 2].map((t) => top.reduce((a, q) => a + q[t]!, 0) / n) as Vec3;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const mid: Vec3 = [(top[i]![0] + top[j]![0]) / 2, (top[i]![1] + top[j]![1]) / 2, (top[i]![2] + top[j]![2]) / 2];
      this.quad(mat, top[i]!, top[j]!, low[j]!, low[i]!, sub(mid, c));
    }
  }
  /** The face's skin between a0(b) and a1(b) over the heights `bs`. */
  skin(mat: string, f: Face, bs: readonly number[], a0: (b: number) => number, a1: (b: number) => number): void {
    for (let i = 0; i + 1 < bs.length; i++) {
      const [p, q] = [bs[i]!, bs[i + 1]!];
      const out = sub(f(a0(p), p, 1), f(a0(p), p, 0));
      this.quad(mat, f(a0(p), p, 0), f(a1(p), p, 0), f(a1(q), q, 0), f(a0(q), q, 0), out);
    }
  }
  /** A pressed rib along the face at height b: a rounded bar running out to a point at each end. */
  rib(f: Face, a0: number, a1: number, b: number, h = 0.034, proud = 0.016, tip = 0.03): void {
    if (a1 - a0 < 2.4 * tip) return;
    const m = this.k.m;
    const out = sub(f(a0, b, 1), f(a0, b, 0));
    const up: Vec3 = [out[0], out[1] + 0.9, out[2]];
    const dn: Vec3 = [out[0], out[1] - 0.9, out[2]];
    const e0 = f(a0, b, -0.002);
    const e1 = f(a1, b, -0.002);
    const at = (a: number, s: number, o: number): Vec3 => f(a, b + s * h, o);
    const [i0, i1] = [a0 + tip, a1 - tip];
    this.quad("cab", at(i0, 0.5, -0.002), at(i1, 0.5, -0.002), at(i1, 0.11, proud), at(i0, 0.11, proud), up);
    this.quad("cab", at(i0, 0.11, proud), at(i1, 0.11, proud), at(i1, -0.11, proud), at(i0, -0.11, proud), out);
    this.quad("cab", at(i0, -0.11, proud), at(i1, -0.11, proud), at(i1, -0.5, -0.002), at(i0, -0.5, -0.002), dn);
    for (const [e, i] of [[e0, i0], [e1, i1]] as const) {
      m.facets("cab", [e, at(i, 0.5, -0.002), at(i, 0.11, proud)], up);
      m.facets("cab", [e, at(i, 0.11, proud), at(i, -0.11, proud)], out);
      m.facets("cab", [e, at(i, -0.11, proud), at(i, -0.5, -0.002)], dn);
    }
  }
  /** A line of width w along the points of a face (a seam or a rubber), each piece a thin panel. */
  line(mat: string, f: Face, pts: readonly P2[], w: number, out = 0.004): void {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [p, q] = [pts[i]!, pts[i + 1]!];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const [n0, n1] = [(-(q[1] - p[1]) / l) * w * 0.5, ((q[0] - p[0]) / l) * w * 0.5];
      const [e0, e1] = [((q[0] - p[0]) / l) * w * 0.3, ((q[1] - p[1]) / l) * w * 0.3];
      const c: P2[] = [[p[0] + n0 - e0, p[1] + n1 - e1], [q[0] + n0 + e0, q[1] + n1 + e1], [q[0] - n0 + e0, q[1] - n1 + e1], [p[0] - n0 - e0, p[1] - n1 - e1]];
      const o = out + (i % 2) * 0.0015;
      const v = c.map((r) => f(r[0], r[1], o));
      this.quad(mat, v[0]!, v[1]!, v[2]!, v[3]!, sub(f(p[0], p[1], 1), f(p[0], p[1], 0)));
    }
  }
  /** A block in u, y, z. */
  block(mat: string, u0: number, u1: number, y0: number, y1: number, z0: number, z1: number): void {
    this.k.blk(mat, this.x(u1), this.x(u0), H(y0), H(y1), Math.min(z0, z1), Math.max(z0, z1));
  }
}

// ---------------------------------------------------------------------------
// the shell

function drawNose(v: Van): void {
  const k = v.k;
  const TOP = 1.362;
  const FOOT = 0.5;
  k.m.scope("nose", () => {
    /** Half the nose's plan at height y, from its middle to the seam. */
    const plan = (y: number): Vec3[] => [v.pt(noseU(y), y, 0), v.pt(noseU(y), y, noseZ(y) - 0.014), v.pt(noseU(y) + 0.013, y, noseZ(y) + 0.014), v.pt(seamU(y), y, seamZ(y))];
    const outs: Vec3[] = [[1, 0, 0], [1, 0, 0.5], [0.2, 0, 1]];
    const flip = (p: Vec3): Vec3 => [p[0], p[1], -p[2]];
    const [lo, hi] = [plan(FOOT), plan(TOP)];
    const back = v.pt(seamU(TOP), TOP + 0.012, 0);
    for (let i = 0; i < 3; i++) {
      v.quad("cab", lo[i]!, lo[i + 1]!, hi[i + 1]!, hi[i]!, outs[i]!);
      v.quad("cab", flip(lo[i]!), flip(lo[i + 1]!), flip(hi[i + 1]!), flip(hi[i]!), flip(outs[i]!));
      k.m.facets("cab", [back, hi[i]!, hi[i + 1]!], [0, 1, 0]);
      k.m.facets("cab", [back, flip(hi[i]!), flip(hi[i + 1]!)], [0, 1, 0]);
    }
    // the grille: a dark opening in its bead, two columns of slats, the bar between them
    const f = v.nose;
    const [g0, g1, gz] = [0.655, 1.268, 0.278];
    v.panel("alloy", f, rounded(rect(-gz, gz, g0, g1), 0.055), 0.012, 0.03);
    v.panel("grille", f, rounded(rect(-gz + 0.012, gz - 0.012, g0 + 0.012, g1 - 0.012), 0.046), 0.015, 0.03);
    const slats = 26;
    for (let i = 0; i < slats; i++) {
      const y = lerp(g0 + 0.035, g1 - 0.035, i / (slats - 1));
      const in0 = i === 0 || i === slats - 1 ? 0.035 : 0.02;
      for (const s of [-1, 1]) {
        const [a, b] = [s * 0.018, s * (gz - in0)];
        v.quad("cab", f(a, y - 0.006, 0.024), f(b, y - 0.006, 0.024), f(b, y + 0.005, 0.017), f(a, y + 0.005, 0.017), [1, 0.3, 0]);
      }
    }
    v.panel("cab", f, rect(-0.017, 0.017, g0 + 0.014, g1 - 0.014), 0.03, 0.03);
    // the double chevron, each arm a ridge from a broad apex to a pointed foot
    for (const [apex, foot] of [[1.176, 0.995], [1.069, 0.888]] as const) for (const s of [-1, 1]) {
      const [p, q, r, m] = [f(0, apex, 0.034), f(s * 0.131, foot, 0.03), f(0, apex - 0.056, 0.034), f(0, apex - 0.022, 0.046)];
      k.m.facets("chrome", [p, q, m], [1, 0.4, s * 0.4]);
      k.m.facets("chrome", [m, q, r], [1, -0.4, -s * 0.4]);
    }
    for (const s of [-1, 1]) {
      const m = (pts: P2[]): P2[] => pts.map(([z, y]) => [s * z, y]);
      v.panel("cab2", f, m(rounded(rect(0.02, 0.238, 1.287, 1.334), 0.012, 1)), 0.004);
      v.panel("cab2", f, m(rounded([[0.302, 0.565], [0.349, 0.565], [0.333, 0.7], [0.302, 0.7]], 0.014, 1)), 0.004);
    }
    v.panel("plate", f, rect(-0.258, 0.258, 0.532, 0.642), 0.022, 0.03);
  });
  k.m.scope("bonnet", () => {
    const y0 = 1.363;
    const [a, b, c] = [v.pt(seamU(y0), y0, -seamZ(y0)), v.pt(seamU(y0), y0 + 0.012, 0), v.pt(seamU(y0), y0, seamZ(y0))];
    const rear = (z: number, y: number): Vec3 => v.pt(frontU(y), y, z);
    const zr = frontZ(1.41);
    const r = [rear(-zr, 1.41), rear(-0.34, 1.444), rear(0.34, 1.444), rear(zr, 1.41)];
    k.m.facets("cab", [a, r[0]!, r[1]!, a, r[1]!, b, b, r[1]!, r[2]!, b, r[2]!, c, c, r[2]!, r[3]!], [0, 1, 0]);
    // the joint between the nose's shell and the bonnet
    const j = (p: Vec3, du: number): Vec3 => [p[0] + 0.004 - du, p[1] + 0.004 + du * 0.3, p[2]];
    for (const [p, q] of [[a, b], [b, c]] as const) v.quad("seam", j(p, 0.012), j(q, 0.012), j(q, 0), j(p, 0), [0, 1, 0]);
  });
  k.m.scope("cheeks", () => {
    for (const s of [-1, 1]) {
      const f = v.cheek(s);
      v.skin("cab", f, [FOOT, 0.8, 1.1, 1.34], () => 0, () => 1);
      const out = sub(f(0, 1, 1), f(0, 1, 0));
      v.quad("cab", f(0, 1.34, 0), f(1, 1.34, 0), f(1, 1.41, 0), f(0, 1.363, 0), out);
      v.panel("seam", f, [[0.003, 0.505], [0.03, 0.505], [0.03, 1.36], [0.003, 1.36]], 0.004, 0.012);
      // the vents under the bonnet's edge
      const vb = (t: number): number => 1.287 + 0.045 * t;
      for (const [t0, t1] of [[0.07, 0.49], [0.53, 0.95]] as const) v.panel("cab2", f, rounded([[t0, vb(t0)], [t1, vb(t1)], [t1, vb(t1) + 0.048], [t0, vb(t0) + 0.048]], 0.012, 1), 0.004);
      for (let i = 0; i < 14; i++) v.rib(f, 0.07, 0.88, 0.7 + i * 0.0402, 0.032, 0.016, 0.05);
      // the plain panel at the foot, with the indicator
      v.panel("cab", f, rounded(rect(0.1, 0.84, 0.545, 0.665), 0.02, 1), 0.006);
      const [t, y] = [0.72, 0.607];
      const c = f(t, y, 0);
      k.cylX("alloy", c[0] - 0.03, f(t, y, 0.014)[0], c[1], c[2], 0.042, 12);
      k.cylX("lampAmber", c[0], f(t, y, 0.042)[0], c[1], c[2], 0.033, 12);
      // the head lamp: a bullet-shaped bucket standing clear of the cheek on its bracket
      const yl = 1.08;
      const [lx, zl] = [v.x(0.128), s * 0.6];
      const ring = (r: number): Ring => Array.from({ length: 12 }, (_, i): [number, number] => [zl + r * Math.cos((i / 6) * Math.PI), H(yl) + r * Math.sin((i / 6) * Math.PI)]);
      const row = [[0, 0.077], [0.03, 0.08], [0.1, 0.07], [0.155, 0.045], [0.185, 0.012]] as const;
      for (let i = 0; i + 1 < row.length; i++) k.m.sweep(i ? "cab" : "chrome", "x", ring(row[i]![1]), lx - row[i]![0], ring(row[i + 1]![1]), lx - row[i + 1]![0], false);
      k.cylX("lampHead", lx - 0.03, lx + 0.008, H(yl), zl, 0.073, 12);
      k.m.sweep("cab", "x", rect(zl - 0.035, zl + 0.035, H(yl) - 0.15, H(yl) - 0.06).map(([a, b]): [number, number] => [a, b]), lx - 0.24, rect(zl - 0.03, zl + 0.03, H(yl) - 0.13, H(yl) - 0.06).map(([a, b]): [number, number] => [a, b]), lx - 0.09);
    }
  });
}

/** The front wing's edge at angle a (0 the rear foot, pi the front one): its opening or its outer contour. */
const wing = (a: number, outer: number): P2 => {
  const c = Math.cos(a);
  return [FRONT_AXLE + c * lerp(0.375, c > 0 ? 0.405 : 0.43, outer), HUB + Math.sin(a) * lerp(0.425, 0.532, outer)];
};
/** The rear arch's band likewise. */
const arch = (a: number, outer: number): P2 => [REAR_AXLE + 0.005 + Math.cos(a) * lerp(0.388, 0.442, outer), HUB + Math.sin(a) * lerp(0.45, 0.512, outer)];
/** Where a contour stands at height y: its u ahead of the axle (side -1) and behind it (1). */
const cut = (at: number, a: number, b: number, y: number, side: number): number => at + side * a * Math.sqrt(Math.max(0, 1 - ((y - HUB) / b) ** 2));

function drawCab(v: Van): void {
  const k = v.k;
  k.m.scope("cab", () => {
    v.skin("cab", v.front, [1.4, GUTTER], (y) => -frontZ(y), (y) => frontZ(y));
    for (const s of [-1, 1]) {
      const f = v.door(s);
      const low = [0.5, 0.58, 0.65, 0.71, 0.76, 0.8, 0.83];
      v.skin("cab", f, low, frontU, (y) => cut(FRONT_AXLE, 0.405, 0.51, y, -1));
      v.skin("cab", f, low, (y) => cut(FRONT_AXLE, 0.38, 0.51, y, 1), () => PILLAR);
      v.quad("cab", f(cut(FRONT_AXLE, 0.405, 0.51, 0.83, -1), 0.83, 0), f(cut(FRONT_AXLE, 0.38, 0.51, 0.83, 1), 0.83, 0), f(1.2, 0.845, 0), f(1.0, 0.845, 0), [0, 0, s]);
      v.skin("cab", f, [0.83, 1.1, 1.4, 1.7, GUTTER], frontU, () => PILLAR);
    }
  });
  k.m.scope("cab roof", () => {
    const n = 8;
    const at = (l: readonly [number, number, number, number, number], i: number): Vec3 => {
      const [y, uf, hz, p, taper] = l;
      const a = ((i / n) * Math.PI) / 2;
      const c = Math.cos(a) ** (2 / p);
      const s = Math.sin(a) ** (2 / p);
      return v.pt(PILLAR - (PILLAR - uf) * c, y, hz * s * (1 - taper * c));
    };
    for (let j = 0; j + 1 < DOME.length; j++) for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const m = (p: Vec3): Vec3 => [p[0], p[1], s * p[2]];
      const a = m(at(DOME[j]!, i));
      const q = [a, m(at(DOME[j]!, i + 1)), m(at(DOME[j + 1]!, i + 1)), m(at(DOME[j + 1]!, i))];
      v.quad("cab", q[0]!, q[1]!, q[2]!, q[3]!, [a[0] - v.x(PILLAR), 0.25, a[2]]);
    }
    const top = DOME[DOME.length - 1]!;
    for (let i = 0; i < n; i++) k.m.facets("cab", [v.pt(PILLAR, top[0], 0), at(top, i), at(top, i + 1), v.pt(PILLAR, top[0], 0), ...[at(top, i), at(top, i + 1)].map((p): Vec3 => [p[0], p[1], -p[2]])], [0, 1, 0]);
    // the pressings along the roof's side
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const u = 0.98 + i * 0.105;
      const z = (y: number): number => lerp(0.8, 0.957, (u - 0.768) / (PILLAR - 0.768)) - (y > 2.02 ? 0.018 : 0) + 0.012;
      v.k.slab("cab", [v.pt(u, 1.985, s * z(1.985)), v.pt(u + 0.028, 1.985, s * (z(1.985) + 0.006)), v.pt(u + 0.028, 2.045, s * (z(2.045) + 0.006)), v.pt(u, 2.045, s * z(2.045))], [0, 0, -s * 0.03]);
    }
  });
  k.m.scope("gutter", () => {
    v.panel("cab", v.front, [[-0.768, GUTTER - 0.012], [0.768, GUTTER - 0.012], [0.768, GUTTER + 0.012], [-0.768, GUTTER + 0.012]], 0.016, 0.04);
    for (const s of [-1, 1]) v.panel("cab", v.door(s), rect(frontU(GUTTER) - 0.012, PILLAR, GUTTER - 0.012, GUTTER + 0.012), 0.014, 0.04);
  });
  k.m.scope("windscreen", () => {
    const f = v.front;
    v.panel("rubber", f, rounded([[-0.703, 1.476], [0.703, 1.476], [0.72, 1.893], [-0.72, 1.893]], 0.11, 3), 0.012, 0.03);
    v.panel("glass", f, rounded([[-0.678, 1.5], [0.678, 1.5], [0.694, 1.868], [-0.694, 1.868]], 0.092, 3), 0.017, 0.03);
    for (const [z0, z1] of [[0.236, 0.56], [-0.364, -0.04]] as const) {
      k.rod("alloy", f(z0, 1.462, 0.015), f(z0, 1.476, 0.036), 0.014, 6);
      k.rod("alloy", f(z0, 1.476, 0.034), f(z1, 1.645, 0.028), 0.006, 4);
    }
    // the grab handles on the pillars
    for (const s of [-1, 1]) {
      const z = (y: number): number => s * (frontZ(y) - 0.012);
      const p = [f(z(1.655), 1.655, 0.0), f(z(1.655), 1.665, 0.035), f(z(1.79), 1.785, 0.035), f(z(1.79), 1.795, 0.0)];
      for (let i = 0; i < 3; i++) k.rod("cab", p[i]!, p[i + 1]!, 0.008, 4);
    }
  });
  k.m.scope("cab doors", () => {
    for (const s of [-1, 1]) {
      const f = v.door(s);
      const win: P2[] = [[0.712, 1.383], [1.462, 1.383], [1.462, 1.866], [0.842, 1.866]];
      v.panel("rubber", f, rounded(win, 0.1, 3), 0.014, 0.03);
      v.panel("glass", f, rounded([[0.745, 1.406], [1.438, 1.406], [1.438, 1.843], [0.862, 1.843]], 0.084, 3), 0.019, 0.03);
      v.panel("rubber", f, rect(1.105, 1.12, 1.41, 1.84), 0.022, 0.02);
      // the door's edge in its rubber: down the raked front, round over the wing, back to the pillar
      const e = (y: number): number => frontU(y) + 0.028;
      v.line("seam", f, [[PILLAR - 0.02, 1.922], [e(1.922), 1.922], [e(1.4), 1.4], [e(0.76), 0.76], [0.5, 0.708], [0.6, 0.686], [0.695, 0.69], [0.752, 0.752], [0.86, 0.852], [0.985, 0.92], [1.11, 0.943], [PILLAR - 0.02, 0.94]], 0.014);
      v.panel("cab", f, rect(1.02, PILLAR, 0.846, 0.862), 0.012, 0.03);
      // the ribs under the window, the lower ones cut short over the wing
      for (let i = 0; i < 10; i++) v.rib(f, frontU(1.366 - i * PITCH) + 0.075, 1.47, 1.366 - i * PITCH);
      for (const [y, u0, u1] of [[0.934, 0.5, 0.94], [0.891, 0.485, 0.83], [0.848, 0.475, 0.785], [0.805, 0.472, 0.745], [0.762, 0.48, 0.72], [0.722, 0.53, 0.695]] as const) v.rib(f, u0, u1, y);
      v.rib(f, frontU(1.895) + 0.07, 1.46, 1.895, 0.022, 0.008);
      // the handle at the door's front edge (the hinges are at the pillar), the hinges' strip
      k.rod("chrome", f(0.65, 1.338, 0), f(0.65, 1.338, 0.045), 0.014, 6);
      k.rod("chrome", f(0.65, 1.338, 0.04), f(0.745, 1.35, 0.04), 0.009, 5);
      v.panel("cab", v.side(s), rect(1.482, 1.512, 0.36, 1.98), 0.012, 0.03);
      // the mirror on its arm from the door's top corner
      const arm = [v.pt(0.9, 1.888, s * 0.79), v.pt(0.99, 1.885, s * 0.945), v.pt(1.017, 1.76, s * 0.955)];
      k.rod("alloy", arm[0]!, arm[1]!, 0.009, 5);
      k.rod("alloy", arm[1]!, arm[2]!, 0.009, 5);
      const head = (w: number, h: number, d: number): Vec3[] => rounded(rect(-w, w, 1.727 - h, 1.727 + h), 0.035, 2).map(([a, y]) => v.pt(1.017 + d - a * 0.42, y, s * (0.965 + a * 0.9)));
      k.slab("cab", head(0.072, 0.1, 0.012), [0.022, 0, 0]);
      k.slab("alloy", head(0.063, 0.091, 0.016), [0.006, 0, 0]);
    }
  });
}

function drawWings(v: Van): void {
  const k = v.k;
  const sheet = (edge: (a: number, o: number) => P2, rows: ReadonlyArray<readonly [number, (u: number, y: number) => number]>, a0: number, a1: number, n: number, s: number, mat = "cab", c: P2 = [0, 0]): void => {
    for (let i = 0; i < n; i++) for (let j = 0; j + 1 < rows.length; j++) {
      const p = (g: number, r: number): Vec3 => {
        const [u, y] = edge(lerp(a0, a1, g / n), rows[r]![0]);
        return v.pt(u, y, s * rows[r]![1](u, y));
      };
      const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)];
      const m: Vec3 = [0, 1, 2].map((t) => (q[0]![t]! + q[2]![t]!) / 2) as Vec3;
      const hub = v.pt(c[0], c[1], 0);
      // the first row turns in to the wheel, the others look away from it and out
      v.quad(mat, q[0]!, q[1]!, q[2]!, q[3]!, j === 0 ? [hub[0] - m[0], hub[1] - m[1], 0] : [(m[0] - hub[0]) * 1.2, (m[1] - hub[1]) * 1.2, s * 0.5]);
    }
  };
  const well = (at: number, a: number, b: number, zi: number, zo: number): void => {
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
      const p = (g: number, z: number): Vec3 => { const t = (g / 8) * Math.PI; return v.pt(at + a * Math.cos(t), HUB + b * Math.sin(t), s * z); };
      const m = p(i + 0.5, 0);
      v.quad("trim", p(i, zi), p(i + 1, zi), p(i + 1, zo), p(i, zo), [v.x(at) - m[0], H(HUB) - m[1], 0]);
    }
  };
  k.m.scope("front wings", () => {
    const deg = Math.PI / 180;
    for (const s of [-1, 1]) {
      const inner = (u: number, y: number): number => doorZ(Math.max(u, frontU(y)), y) - 0.012;
      sheet(wing, [[0, () => 0.92], [0, () => WING - 0.006], [0.1, () => WING], [0.42, (u, y) => lerp(WING, inner(u, y), 0.08)], [0.75, (u, y) => lerp(WING, inner(u, y), 0.4)], [1, inner]], 1.5 * deg, 166 * deg, 14, s, "cab", [FRONT_AXLE, HUB]);
      // the stone guard on the wing's front foot
      const g = (o: number) => (u: number, y: number): number => lerp(WING, inner(u, y), o) + 0.004;
      sheet((a, o) => { const [u, y] = wing(a, o); return [u - 0.006, y]; }, [[0.2, g(0.03)], [0.2, g(0.03)], [0.42, g(0.08)], [0.7, g(0.35)]], 149 * deg, 163 * deg, 2, s, "steel", [FRONT_AXLE, HUB]);
      // the step from the cab's front corner to the wing's foot
      const step: P2[] = [[0.27, 0.68], [0.335, 0.785], [0.43, 0.885], [0.54, 0.955], [0.69, 0.985], [0.69, 0.7]];
      k.slab("cab", step.map(([u, z]) => v.pt(u, lerp(0.5, 0.47, (u - 0.27) / 0.42), s * z)), [0, -0.045, 0]);
      const f = v.door(s);
      v.panel("steel", f, rounded([[0.4, 0.515], [0.655, 0.51], [0.632, 0.607], [0.425, 0.645]], 0.045, 3), 0.008);
      for (let i = 0; i < 6; i++) v.line("cab2", f, [[0.45 + i * 0.034, 0.53], [0.455 + i * 0.032, 0.62 - i * 0.004]], 0.007, 0.011);
    }
    well(FRONT_AXLE, 0.385, 0.435, 0.38, 0.92);
  });
  k.m.scope("rear arches", () => {
    for (const s of [-1, 1]) sheet(arch, [[0, () => 0.9], [0, () => 0.998], [0.45, () => 1.0], [1, () => HW - 0.006]], 1.5 * (Math.PI / 180), Math.PI * 0.99, 14, s, "cab", [REAR_AXLE, HUB]);
    well(REAR_AXLE, 0.4, 0.46, 0.6, 0.92);
  });
}

function drawBody(v: Van): void {
  const k = v.k;
  k.m.scope("body", () => {
    for (const s of [-1, 1]) {
      const f = v.side(s);
      const low = [SILL, 0.45, 0.55, 0.64, 0.71, 0.76, 0.79, 0.808];
      v.skin("cab", f, low, () => PILLAR, (y) => cut(REAR_AXLE + 0.005, 0.415, 0.476, y, -1));
      v.skin("cab", f, low, (y) => cut(REAR_AXLE + 0.005, 0.415, 0.476, y, 1), () => REAR);
      v.skin("cab", f, [0.808, 2.0], () => PILLAR, () => REAR);
    }
    // the roof, its rear edge turned down over the wall
    const ends = [[PILLAR, 0], [REAR - 0.05, 0], [REAR - 0.012, 0.016], [REAR, 0.045]] as const;
    const sec = (i: number, j: number, s: number): Vec3 => {
      const [z, y] = ROOF[i]!;
      const [u, d] = ends[j]!;
      const e = i === 0 ? 0 : d;
      return v.pt(u, Math.max(2.0, y - e), s * (z - (i === 0 || z < 0.5 ? 0 : e * 0.6)));
    };
    for (const s of [-1, 1]) for (let i = 0; i + 1 < ROOF.length; i++) {
      for (let j = 0; j + 1 < ends.length; j++) v.quad("cab", sec(i, j, s), sec(i, j + 1, s), sec(i + 1, j + 1, s), sec(i + 1, j, s), [-j * 0.4, i > 1 ? 1 : 0.2, s * (i > 4 ? 0.1 : 0.8)]);
      k.m.facets("cab", [v.pt(REAR, 2.0, 0), sec(i, 3, s), sec(i + 1, 3, s)], [-1, 0, 0]);
    }
    v.skin("cab", v.rear, [SILL, 2.0], () => -HW, () => HW);
    // the hoop between the cab's roof and the body's
    for (const s of [-1, 1]) for (let i = 0; i + 1 < ROOF.length; i++) {
      const h = (j: number, u: number, o: number): Vec3 => { const [z, y] = ROOF[j]!; return v.pt(u, y + (j ? o : 0), s * (z + (z > 0.6 ? o : 0))); };
      const [a, b] = [1.482, 1.522];
      v.quad("cab", h(i, a, 0.014), h(i + 1, a, 0.014), h(i + 1, b, 0.014), h(i, b, 0.014), [0, i > 1 ? 1 : 0.1, s * (i > 4 ? 0.1 : 0.8)]);
      v.quad("cab", h(i, a, 0.014), h(i + 1, a, 0.014), h(i + 1, a, -0.01), h(i, a, -0.01), [1, 0, 0]);
      v.quad("cab", h(i, b, 0.014), h(i + 1, b, 0.014), h(i + 1, b, -0.01), h(i, b, -0.01), [-1, 0, 0]);
    }
    // the low floor and what the arches would let through
    v.block("chassis", 1.49, 3.2, 0.3, 0.352, -0.972, 0.972);
    v.block("chassis", 4.05, REAR - 0.012, 0.3, 0.352, -0.972, 0.972);
    v.block("chassis", 0.66, 1.5, 0.26, 0.86, -0.385, 0.385);
    for (const s of [-1, 1]) v.block("chassis", 0.675, 0.7, 0.3, 0.74, s * 0.38, s * 0.7);
    v.block("chassis", 3.19, 4.07, 0.28, 0.86, -0.61, 0.61);
    k.slab("chassis", ([[0.06, 0.36], [0.1, 0.45], [0.29, 0.67], [0.68, 0.68], [0.68, -0.68], [0.29, -0.67], [0.1, -0.45], [0.06, -0.36]] as const).map(([u, z]) => v.pt(u, 0.499, z)), [0, -0.02, 0]);
    v.block("hub", 0.3, 0.67, 0.34, 0.47, -0.24, 0.24);
    for (const s of [-1, 1]) v.block("rubber", 1.525, 1.54, 0.16, 0.345, s * 0.72, s * 0.94);
  });

  k.m.scope("sides", () => {
    for (const s of [-1, 1]) {
      const f = v.side(s);
      const u0 = s > 0 ? 2.425 : 1.53;
      const u1 = REAR - 0.05;
      // the drip rail, the belt's ledge, the ledge between the two ribbed panels
      v.panel("cab", f, rect(1.53, REAR - 0.006, 2.005, 2.03), 0.03, 0.05);
      v.panel("cab", f, rect(u0, REAR - 0.004, 1.352, 1.386), 0.024, 0.04);
      v.panel("cab", f, rect(u0, REAR - 0.004, 0.925, 0.952), 0.018, 0.03);
      v.line("seam", f, [[u0 + 0.01, 1.394], [REAR - 0.02, 1.394]], 0.013, 0.005);
      // the smooth upper panel, and on the left the pillar's pressed strip
      const p0 = s > 0 ? 2.44 : 1.69;
      v.panel("cab", f, rounded(rect(p0, u1, 1.405, 1.97), 0.015, 1), 0.01);
      if (s < 0) v.panel("cab", f, rounded(rect(1.562, 1.655, 1.42, 1.965), 0.035, 2), 0.008);
      for (let i = 0; i < 9; i++) v.rib(f, u0 + 0.015, u1, 1.327 - i * PITCH);
      // the lower panels, the ribs broken by the arch
      const row = (i: number): number => 0.892 - i * PITCH;
      const ahead = s > 0 ? [[2.45, 3.1]] as const : [[1.545, 2.425], [2.475, 3.115]] as const;
      for (const [a, b] of ahead) for (let i = 0; i < 12; i++) {
        const short = i > 9 && a > 2.4;
        if (s > 0 && i > 0 && i < 5) v.rib(f, a, 2.8, row(i));
        else v.rib(f, a + (short ? 0.11 : 0), b - (short ? 0.11 : 0), row(i));
      }
      for (let i = 0; i < 6; i++) {
        const y = row(i);
        v.rib(f, 3.17, Math.min(cut(REAR_AXLE, 0.45, 0.53, y, -1) - 0.02, REAR_AXLE - 0.12), y);
        v.rib(f, Math.max(cut(REAR_AXLE, 0.45, 0.53, y, 1) + 0.02, REAR_AXLE + 0.12), 4.12, y);
      }
      for (const u of s > 0 ? [3.14] : [2.45, 3.14]) v.panel("cab", f, rect(u - 0.012, u + 0.012, 0.35, 0.925), 0.016, 0.03);
      for (const u of s > 0 ? [2.5, 3.07] : [2.54, 3.05]) v.panel("seam", f, rect(u - 0.01, u + 0.01, 0.41, 0.435), 0.014);
    }
    // the sliding door on the right, standing proud of the side, under its rail
    const [d0, d1] = [1.625, 2.405];
    v.block("cab", d0, d1, SILL, 1.99, 0.95, SLIDE);
    v.block("cab", 1.6, 3.08, 1.985, 2.022, 0.96, SLIDE + 0.016);
    const f = v.side(1, SLIDE);
    for (let i = 0; i < 37; i++) {
      const y = 1.94 - i * PITCH;
      v.rib(f, y > 1.06 && y < 1.3 ? 1.83 : 1.665, 2.385, y);
    }
    k.rod("chrome", f(1.755, 1.27, 0), f(1.755, 1.26, 0.04), 0.012, 6);
    k.rod("chrome", f(1.755, 1.265, 0.036), f(1.77, 1.09, 0.036), 0.012, 6);
    k.rod("chrome", f(1.77, 1.09, 0.04), f(1.77, 1.08, 0), 0.012, 6);
    for (const u of [d0, d1]) v.line("seam", v.side(1), [[u + (u > 2 ? 0.008 : -0.008), 0.36], [u + (u > 2 ? 0.008 : -0.008), 1.98]], 0.01, 0.003);
    // the fuel filler's recess behind it
    v.panel("cab2", v.side(1), rounded(rect(2.85, 2.94, 0.715, 0.87), 0.04, 3), 0.006);
    k.rod("alloy", v.pt(2.895, 0.79, HW), v.pt(2.895, 0.785, HW + 0.03), 0.022, 8);
  });
}

function drawRear(v: Van): void {
  const k = v.k;
  const f = v.rear;
  k.m.scope("rear", () => {
    const DZ = 0.735;
    // the openings' joints: the tailgate over the two doors
    v.line("seam", f, [[-DZ, 0.35], [-DZ, 1.992]], 0.015);
    v.line("seam", f, [[DZ, 0.35], [DZ, 1.992]], 0.015);
    v.line("seam", f, [[-DZ, 1.09], [DZ, 1.09]], 0.018, 0.007);
    v.line("seam", f, [[0, 0.35], [0, 1.085]], 0.012, 0.0055);
    v.panel("cab", f, rect(-HW + 0.01, HW - 0.01, 1.992, 2.016), 0.022, 0.04);
    // the tailgate: its window, the ribs round it, its handle
    v.panel("rubber", f, rounded(rect(-0.285, 0.285, 1.322, 1.8), 0.09, 3), 0.012);
    v.panel("glass", f, rounded(rect(-0.262, 0.262, 1.345, 1.777), 0.075, 3), 0.017);
    for (let i = 0; i < 16; i++) {
      const y = 1.868 - i * 0.0488;
      if (y < 1.83 && y > 1.29) for (const s of [-1, 1]) v.rib(f, Math.min(s * 0.32, s * 0.69), Math.max(s * 0.32, s * 0.69), y, 0.038, 0.017);
      else v.rib(f, -0.69, 0.69, y, 0.038, 0.017);
    }
    k.rod("chrome", f(0, 1.21, 0), f(0, 1.21, 0.045), 0.016, 6);
    k.rod("chrome", f(0.01, 1.21, 0.04), f(-0.09, 1.205, 0.04), 0.01, 5);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 12; i++) v.rib(f, Math.min(s * 0.045, s * 0.69), Math.max(s * 0.045, s * 0.69), 0.985 - i * 0.053, 0.04, 0.017);
      // the hinge strap from the door over the corner pillar
      v.panel("cab", f, rect(Math.min(s * 0.63, s * 0.965), Math.max(s * 0.63, s * 0.965), 1.026, 1.062), 0.02);
      // the pillar's pressings, the round lamps on the lowest
      const [z0, z1] = [Math.min(s * 0.79, s * 0.928), Math.max(s * 0.79, s * 0.928)];
      for (const [y0, y1] of [[1.605, 1.925], [1.26, 1.575], [1.085, 1.225], [0.89, 1.0], [0.43, 0.86]] as const) v.panel("cab", f, rounded(rect(z0, z1, y0, y1), 0.022, 1), 0.007);
      for (const [mat, y, z, r] of [["lampAmber", 0.815, 0.866, 0.034], ["lampTail", 0.697, 0.866, 0.036], ["reflector", 0.465, 0.93, 0.026]] as const) {
        const c = f(s * z, y, 0);
        k.cylX("alloy", c[0] - 0.014, c[0] + 0.01, c[1], c[2], r + 0.006, 12);
        k.cylX(mat, c[0] - (mat === "reflector" ? 0.022 : 0.034), c[0], c[1], c[2], r, 12);
      }
    }
    // the roof's end: its pressings and the number plate between its lamps
    for (const s of [-1, 1]) for (const [a, b, y] of [[0.36, 0.62, 2.165], [0.67, 0.84, 2.115]] as const) v.panel("cab", f, rounded(([[a, 2.045], [b, 2.045], [b, y - 0.02], [a, y + 0.01]] as const).map(([z, q]): P2 => [s * z, q]), 0.02, 1), 0.007);
    v.panel("plate", f, rect(-0.26, 0.26, 2.07, 2.178), 0.014);
    for (const s of [-1, 1]) v.panel("hub", f, rect(Math.min(s * 0.275, s * 0.305), Math.max(s * 0.275, s * 0.305), 2.075, 2.17), 0.03, 0.04);
  });
  k.m.scope("rear bumper", () => {
    // a thin channel turned forward round the corners
    const plan = [[4.03, 1.012], [4.17, 1.012], [4.215, 0.94], [4.215, -0.94], [4.17, -1.012], [4.03, -1.012]] as const;
    bar(v, plan, 0.262, 0.32);
  });
}

/** A flat bar bent along a plan line of [u, z], its outer faces on the line. */
function bar(v: Van, plan: ReadonlyArray<readonly [number, number]>, y0: number, y1: number): void {
  const T = 0.028;
  const mid = plan.reduce((a, p) => a + p[0], 0) / plan.length;
  const inn = plan.map((p, i): P2 => {
    const q = plan[Math.max(0, i - 1)]!;
    const r = plan[Math.min(plan.length - 1, i + 1)]!;
    const l = Math.hypot(r[0] - q[0], r[1] - q[1]);
    let n: P2 = [(r[1] - q[1]) / l, -(r[0] - q[0]) / l];
    if (n[0] * (1.9 + (mid > 2 ? 1 : 0) - p[0]) + n[1] * -p[1] < 0) n = [-n[0], -n[1]];
    return [p[0] + n[0] * T, p[1] + n[1] * T];
  });
  for (let i = 0; i + 1 < plan.length; i++) {
    const c = [plan[i]!, plan[i + 1]!, inn[i + 1]!, inn[i]!];
    v.k.slab("bumper", c.map(([u, z]) => v.pt(u, y1, z)), [0, H(y0) - H(y1), 0]);
  }
}

/** The Citroen Type H's body, nose to tail; see the file's head. */
export function typeHVanCab(k: Kit, _c: CabSpec, p: CabPlace, _rearAxle: number | null): CabResult {
  const v = new Van(k, p.ox);
  drawNose(v);
  drawCab(v);
  drawWings(v);
  drawBody(v);
  drawRear(v);
  k.m.scope("bumper", () => {
    bar(v, [[0.24, 0.725], [-0.045 + 0.02, 0.47], [-0.045, 0.43], [-0.045, -0.43], [-0.045 + 0.02, -0.47], [0.24, -0.725]], 0.39, 0.456);
    for (const s of [-1, 1]) k.rod("bumper", v.pt(-0.02, 0.42, s * 0.3), v.pt(0.3, 0.45, s * 0.24), 0.018, 6);
  });
  // what the distant model keeps
  const box = (mat: string, u0: number, u1: number, y0: number, y1: number, hw: number, rank?: number): void => k.keep(mat, v.x(u1), v.x(u0), H(y0), H(y1), -hw, hw, rank);
  box("cab", 1.5, REAR, SILL, 2.27, HW);
  box("cab", 0.66, 1.5, 0.86, 2.2, 0.86);
  const cab = k.boxes.length - 1;
  box("cab", 0.05, 0.66, 0.5, 1.4, 0.5);
  box("cab", 0.62, 1.5, 0.72, 0.86, 0.98, 24);
  box("grille", 0.02, 0.06, 0.66, 1.26, 0.27, 26);
  box("bumper", -0.045, 0.0, 0.39, 0.456, 0.7, 12);
  k.lastShell = cab;
  k.pane("front", [v.x(0.7), v.x(0.68)], [H(1.5), H(1.87)], [-0.69, 0.69]);
  k.pane("side", [v.x(1.44), v.x(0.8)], [H(1.41), H(1.84)], [-HW, HW], 20);
  return { back: v.x(REAR), top: H(2.3), hw: HW, front: v.x(-SHIFT), steps: v.x(REAR), roof: v.x(1.3), drewOwnBody: true };
}

// ---------------------------------------------------------------------------
// the wheels

/** A turned shape about the axle: rows of depth from the wheel's inner face and radius. */
function lathe(k: Kit, x: number, y: number, zi: number, face: number, rows: ReadonlyArray<readonly [number, number, string]>, n: number): void {
  for (let i = 1; i < rows.length; i++) {
    const [pd, pr] = rows[i - 1]!;
    const [qd, qr, mat] = rows[i]!;
    for (let j = 0; j < n; j++) {
      const [a, b] = [((j - 0.5) * 2 * Math.PI) / n, ((j + 0.5) * 2 * Math.PI) / n];
      const at = (d: number, r: number, g: number): Vec3 => [x + r * Math.cos(g), y + r * Math.sin(g), zi + face * d];
      const m = (a + b) / 2;
      const out: Vec3 = [(qd - pd) * Math.cos(m), (qd - pd) * Math.sin(m), face * (pr - qr)];
      if (pr > 0) k.m.facets(mat, [at(pd, pr, a), at(pd, pr, b), at(qd, qr, b)], out);
      if (qr > 0) k.m.facets(mat, [at(pd, pr, a), at(qd, qr, b), at(qd, qr, a)], out);
    }
  }
}

const spinName = (steer: boolean, side: number): string => `${steer ? "wheel-front" : "wheel-rear-1"}-${side < 0 ? "left" : "right"}${steer ? "-spin" : ""}`;

/** A wheel (TruckSpec.ownWheel): the narrow 16-inch tyre and, rolling in it, the pressed cream disc with its five nuts round the bright hub cap. */
export function typeHWheel(k: Kit, x: number, r: number, z0: number, z1: number, at: WheelPlace): void {
  const ay = axleY(r);
  const n = 24;
  // the radius at the corners of a 24-gon whose flat side stands on the road
  const R = ay / Math.cos(Math.PI / n);
  const W = z1 - z0;
  const f = at.side;
  const zi = f > 0 ? z0 : z1;
  lathe(k, x, ay, zi, f, [[0, 0.2, "rubber"], [0, R, "rubber"], [W - 0.03, R, "rubber"], [W - 0.004, R - 0.028, "rubber"], [W, R - 0.07, "rubber"], [W - 0.012, 0.222, "rubber"]], n);
  k.m.spin(spinName(at.steer, f), [x, ay, (z0 + z1) / 2], () => {
    lathe(k, x, ay, zi, f, [[W - 0.02, 0.226, "rim"], [W + 0.002, 0.218, "rim"], [W + 0.002, 0.207, "rim"], [W - 0.06, 0.186, "rim"], [W - 0.03, 0.128, "rim"], [W - 0.036, 0.062, "rim"], [W + 0.006, 0.058, "alloy"], [W + 0.021, 0.036, "alloy"], [W + 0.021, 0, "alloy"]], 16);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const [cx, cy] = [x + 0.1 * Math.cos(a), ay + 0.1 * Math.sin(a)];
      const c = (j: number, d: number, q: number): Vec3 => [cx + q * Math.cos(a + (j * Math.PI) / 2), cy + q * Math.sin(a + (j * Math.PI) / 2), zi + f * d];
      for (let j = 0; j < 4; j++) k.m.facets("hub", [c(j, W - 0.036, 0.015), c(j + 1, W - 0.036, 0.015), c(j + 1, W - 0.012, 0.012), c(j, W - 0.036, 0.015), c(j + 1, W - 0.012, 0.012), c(j, W - 0.012, 0.012)], [Math.cos(a + ((j + 0.5) * Math.PI) / 2), Math.sin(a + ((j + 0.5) * Math.PI) / 2), 0]);
      k.m.facets("hub", [c(0, W - 0.012, 0.012), c(1, W - 0.012, 0.012), c(2, W - 0.012, 0.012), c(0, W - 0.012, 0.012), c(2, W - 0.012, 0.012), c(3, W - 0.012, 0.012)], [0, 0, f]);
    }
  });
}

/** Adds the rolling clip to a built van. */
export function rollTypeH(m: MeshBuilder, r: number): MeshBuilder {
  rollWheels(m, [spinName(true, -1), spinName(true, 1), spinName(false, -1), spinName(false, 1)], 2 * r);
  return m;
}
