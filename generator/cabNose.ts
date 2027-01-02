// A railcar's cab nose as one painted surface (docs/models/czech-dmus.md): the
// front, its rounded corners and the cab sides back to the body, lofted through
// horizontal slices and painted by regions instead of by horizontal bands, so a
// face can carry a rounded windscreen, a lamp mask, a livery sweep over the
// corner and the cab side window as exact paint boundaries on a curved skin.
//
// The surface is a grid over (u, y). y is the height; every slice is a rounded
// rectangle seen from above: its centreline face `d` (the distance back from the
// tip plane, `profile`), its half width (`half`, the body's section) and the
// corner radius. u runs across the slice, viewer's left to right as seen from
// ahead of the end: |u| <= 1 the face (optionally bulged), 1..2 the corner arc,
// 2..3 a straight run back to `dSide`, 3..4 the cab side back to `dJoin`, where
// the slice is the body's own section and the body volume takes over.
//
// Paint is a list of layers over a base material, later layers on top. A layer
// is a predicate on a surface point, which must hold on at most one y-interval
// at each u; the grid's columns are refined until each layer's boundary is
// straight within a tolerance, and each grid cell is cut along the boundaries,
// so the boundaries are exact up to that tolerance. Points inside a cell are
// mapped bilinearly from the cell's corners, so cells meet without cracks.
// No `node:` imports.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";

export type Pt = [number, number];

/** A surface point as a layer predicate sees it. */
export interface NoseQuery {
  u: number;
  y: number;
  /** Distance back from the tip plane. */
  d: number;
  /** Signed lateral position, viewer's right positive, seen from ahead of the end. */
  lat: number;
  /** Half width of the body at this height. */
  hw: number;
  /** On the flat cab side (|u| >= 2). */
  side: boolean;
}

/** A layer's material that leaves its region of the surface open (a wheel arch cut into the cab sides). */
export const NOSE_HOLE = "__hole__";

export interface NoseLayer {
  mat: string;
  /** The scope its pieces are drawn in (the material's name when omitted). */
  name?: string;
  inside: (q: NoseQuery) => boolean;
  /**
   * Where `inside` can hold at all, a promise that saves the scan the points it cannot
   * hold on: only on the face and its corners (|u| <= 2), only on the cab sides (|u| >= 2),
   * only between two heights (closed).
   */
  where?: { face?: boolean; side?: boolean; y?: readonly [number, number] };
}

/**
 * A nose's scan, shareable between noses that differ only in their end (`e`) and tip (`xTip`):
 * the layers' intervals and the scan's queries depend on neither (only the model points do), so a
 * design drawing the same face at several places along a train works it out once (the same values,
 * so the same bytes). The caller keys it; CabNose fills it.
 */
export interface NoseScan {
  memo: Map<string, [number, number] | null>;
  scanCols: Map<string, NoseQuery[]>;
  cols?: { base: number[]; all: number[] };
}

export interface NoseSpec {
  /** Shares the scan with other noses of the same shape and layers (see NoseScan). */
  shared?: NoseScan;
  /** +1 the +X end, -1 the -X end. */
  e: number;
  /** Model x of the +X end's tip plane (mirrored for e = -1). */
  xTip: number;
  /** Where the slices meet the body volume, back from the tip. */
  dJoin: number;
  /**
   * The join by height, [y, d back from the tip], ascending y (default `dJoin` at every height, which is
   * then its largest d): a body whose end leans back over a door close behind the face (busFace.ts).
   */
  joinBack?: Pt[];
  /** Where the cab side starts at the latest (the straight run's end), back from the tip. */
  dSide: number;
  /** The centreline face: [y, d], ascending y, from the bottom row to the crown. */
  profile: Pt[];
  /** The body's half width: [y, hw], ascending y; the last point is the crown. */
  half: Pt[];
  /** The plan's corner radius: [y, r], ascending y. */
  corner: Pt[];
  /** The corner's depth back along the car: [y, depth], ascending y (default its radius; deeper, an elliptic corner: a face tapering in plan). */
  cornerDepth?: Pt[];
  /** Extra recess of the face at its edges (|u| = 1) over its centre: a parabolic plan bulge; by height ([y, bulge], ascending) for a face whose vee deepens or flattens. */
  bulge?: number | readonly Pt[];
  /** The corner arc's depth over its radius by height, [y, k] (default 1, a quarter circle): an elliptic corner, a nose rounded to a point in plan (the Giruno's; `cornerDepth` states the depth itself). */
  cornerRatio?: Pt[];
  /** How far the face and its corners stand inside the body's half width, by height ([y, inset], ascending; default none): a cab narrower than the body, its straight run flaring out to the body's side by dSide (the Shinkansen 700's hump over its beak). */
  planInset?: Pt[];
  /** The grid's rows, ascending; the first is the bottom, the last the crown. */
  rows: number[];
  base: string;
  /** The base paint of a row by the height of its middle, where it differs from `base`: level bands whose edges are rows, without a layer each. */
  rowBase?: (y: number) => string;
  layers: NoseLayer[];
  /** Base columns per half: face, corner arc, straight run, side. */
  cols?: [number, number, number, number];
  /**
   * Further base columns (|u|) where a layer's edge stands upright (`inside` turning on |u| itself): the
   * layers are read just inside each column, so such an edge costs no refinement.
   */
  cuts?: number[];
  /** How far (m) a layer boundary may depart from a straight line within a column. */
  tolerance?: number;
  /** Where two boundaries cross within a sliver, only the rows holding the crossing take one paint (else the sliver's every row does). */
  rowCrossings?: boolean;
  /** The material of the crown cap and the bottom cap. */
  capTop?: string;
  capBottom?: string;
  /** No bottom cap (default one): a face opened over a wheel (seriesCab `wheelCut`), closed by the arch instead. */
  noBottomCap?: boolean;
  /**
   * The face's and corners' depth reshaped (default unchanged): given a point's lateral position
   * (unsigned), height and the depth the slice gives it, the depth drawn - a relief across the face
   * that no rounded slice holds (a canopy standing forward of grooves and wing edges, the N700S's).
   * The straight run starts at the corner's reshaped depth; the depth stays clamped to `dJoin`.
   */
  reshape?: (lat: number, y: number, d: number) => number;
}

const lerp = (pts: Pt[], y: number): number => {
  if (y <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const b = pts[i]!, yb = b[0];
    if (y <= yb + 1e-12) {
      const a = pts[i - 1]!, ya = a[0], va = a[1], vb = b[1];
      return yb - ya < 1e-12 ? vb : va + ((y - ya) / (yb - ya)) * (vb - va);
    }
  }
  return pts[pts.length - 1]![1];
};

/** A face's bulge at height y: one value, or a [y, bulge] table. */
export const bulgeAt = (b: number | readonly Pt[] | undefined, y: number): number => (b === undefined ? 0 : typeof b === "number" ? b : lerp(b as Pt[], y));

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return l < 1e-12 ? [0, 0, 0] : mul(a, 1 / l);
};

interface Interval {
  id: number;
  y0: number;
  y1: number;
}

export class CabNose {
  readonly yBot: number;
  readonly yTop: number;
  private readonly memo: Map<string, [number, number] | null>;
  /** The scan's surface points by column (see `column`). */
  private readonly scanCols: Map<string, NoseQuery[]>;
  /**
   * The heights every interval() scan samples, the same for every layer and
   * column, with the slice there (half width, corner radius, centreline face):
   * looked up once, not once a scan (the lookups were most of a nose's build).
   */
  private scan?: { n: number; y: Float64Array; hw: Float64Array; r: Float64Array; dF: Float64Array; rd: Float64Array };
  /** The pieces drawn so far, by scope name: material, triangles, normal. */
  private readonly out = new Map<string, Array<[string, Vec3[], Vec3]>>();

  /** How far inside a base column its cells read the layers (only with `cuts`). */
  private nudge = 0;

  constructor(readonly m: MeshBuilder, readonly s: NoseSpec) {
    if (s.cuts) this.nudge = 1e-5;
    this.yBot = s.rows[0]!;
    this.yTop = s.rows[s.rows.length - 1]!;
    this.memo = s.shared?.memo ?? new Map();
    this.scanCols = s.shared?.scanCols ?? new Map();
  }

  /** The surface at (u, y): the query a layer sees and the model point. */
  at(u: number, y: number): NoseQuery & { p: Vec3 } {
    const s = this.s;
    return this.atSlice(u, y, lerp(s.half, y), lerp(s.corner, y), lerp(s.profile, y), s.cornerDepth ? lerp(s.cornerDepth, y) : -1);
  }

  /** at(u, y) given the slice at y: its half width, its plan's corner radius, its centreline face and the corner's depth (negative: its radius). */
  private atSlice(u: number, y: number, hwBody: number, corner: number, dF: number, depth: number, withP = true): NoseQuery & { p: Vec3 } {
    const s = this.s;
    // a face narrower than the body (planInset): its face and corners within hw, the straight run flaring out to the body's side
    const hw = s.planInset ? hwBody - lerp(s.planInset, y) : hwBody;
    const r = Math.min(corner, hw * 0.98);
    // the corner's depth along the car: stated, or its radius times a ratio, else its radius (a round corner)
    const rd = depth >= 0 ? depth : s.cornerRatio ? lerp(s.cornerRatio, y) * r : r;
    const a = hw - r;
    const b = bulgeAt(s.bulge, y);
    const dJ = s.joinBack ? lerp(s.joinBack, y) : s.dJoin;
    const au = Math.min(4, Math.abs(u));
    const sg = u < 0 ? -1 : 1;
    let lat: number;
    let d: number;
    if (au <= 1) {
      lat = au * a;
      d = dF + b * au * au;
      if (s.reshape) d = s.reshape(lat, y, d);
    } else if (au <= 2) {
      const th = ((au - 1) * Math.PI) / 2;
      lat = a + r * Math.sin(th);
      d = dF + b + rd * (1 - Math.cos(th));
      if (s.reshape) d = s.reshape(lat, y, d);
    } else {
      lat = s.planInset && au <= 3 ? hw + (au - 2) * (hwBody - hw) : hwBody;
      const dA = s.reshape ? s.reshape(hw, y, dF + b + rd) : dF + b + rd;
      const dS = Math.min(Math.max(dA, s.dSide), dJ);
      d = au <= 3 ? dA + (au - 2) * (dS - dA) : dS + (au - 3) * (dJ - dS);
    }
    d = Math.min(d, dJ);
    const e = s.e;
    // the scan's queries skip the model point (no layer reads it): the same numbers, far fewer allocations
    if (!withP) return { u, y, d, lat: sg * lat, hw: hwBody, side: au >= 2 } as NoseQuery & { p: Vec3 };
    return { u, y, d, lat: sg * lat, hw: hwBody, side: au >= 2, p: [e * (s.xTip - d), y, -e * sg * lat] };
  }

  /** The outward normal at (u, y). */
  normal(u: number, y: number): Vec3 {
    const h = 1e-3;
    const du = sub(this.at(Math.min(4, u + h), y).p, this.at(Math.max(-4, u - h), y).p);
    const dy = sub(this.at(u, Math.min(this.yTop, y + h)).p, this.at(u, Math.max(this.yBot, y - h)).p);
    return this.outward(cross(du, dy), this.at(u, y).p);
  }

  /** u of a lateral position on the face or its corner arc at height y. */
  uAt(lat: number, y: number): number {
    const s = this.s;
    const hw = lerp(s.half, y) - (s.planInset ? lerp(s.planInset, y) : 0);
    const r = Math.min(lerp(s.corner, y), hw * 0.98);
    const a = hw - r;
    const al = Math.abs(lat);
    const sg = lat < 0 ? -1 : 1;
    if (al <= a) return (sg * al) / Math.max(a, 1e-9);
    const th = Math.asin(Math.min(1, (al - a) / r));
    return sg * (1 + th / (Math.PI / 2));
  }

  private outward(n: Vec3, p: Vec3): Vec3 {
    const s = this.s;
    const inner: Vec3 = [s.e * (s.xTip - s.dJoin - 1.5), (this.yBot + this.yTop) / 2, 0];
    const k = dot(n, sub(p, inner)) < 0 ? -1 : 1;
    return unit(mul(n, k));
  }

  /** The y-interval where a layer holds at u, or null. */
  private interval(li: number, u: number): [number, number] | null {
    const key = `${li}:${u.toFixed(7)}`;
    if (this.memo.has(key)) return this.memo.get(key) ?? null;
    const L = this.s.layers[li]!;
    const s = this.s;
    const test = (y: number) => L.inside(this.atSlice(u, y, lerp(s.half, y), lerp(s.corner, y), lerp(s.profile, y), s.cornerDepth ? lerp(s.cornerDepth, y) : -1, false));
    const S = this.samples();
    const n = S.n;
    let first = -1;
    let last = -1;
    const w = L.where;
    if (w && ((w.face && Math.abs(u) > 2) || (w.side && Math.abs(u) < 2))) {
      this.memo.set(key, null);
      return null;
    }
    const Q = this.column(u);
    // the samples within the layer's heights (the others cannot hold)
    let i0 = 0, i1 = n;
    if (w?.y) {
      while (i0 <= n && S.y[i0]! < w.y[0]) i0++;
      while (i1 >= 0 && S.y[i1]! > w.y[1]) i1--;
    }
    for (let i = i0; i <= i1; i++) {
      if (L.inside(Q[i]!)) {
        if (first < 0) first = i;
        last = i;
      }
    }
    let out: [number, number] | null = null;
    if (first >= 0) {
      const step = (this.yTop - this.yBot) / n;
      const edge = (inY: number, outY: number): number => {
        for (let k = 0; k < 14; k++) {
          const mid = (inY + outY) / 2;
          if (test(mid)) inY = mid;
          else outY = mid;
        }
        return (inY + outY) / 2;
      };
      const y0 = this.yBot + first * step;
      const y1 = this.yBot + last * step;
      out = [first > 0 ? edge(y0, y0 - step) : y0, last < n ? edge(y1, y1 + step) : y1];
    }
    this.memo.set(key, out);
    return out;
  }

  /**
   * The surface points of the scan's samples at u: every layer's interval() at a column
   * tests the same points, so they are worked out once a column (the scan was most of
   * a face's build when a face carries many layers).
   */
  private column(u: number): NoseQuery[] {
    const key = u.toFixed(7);
    let q = this.scanCols.get(key);
    if (!q) {
      const S = this.samples();
      q = new Array(S.n + 1);
      for (let i = 0; i <= S.n; i++) q[i] = this.atSlice(u, S.y[i]!, S.hw[i]!, S.r[i]!, S.dF[i]!, S.rd[i]!, false);
      this.scanCols.set(key, q);
    }
    return q;
  }

  /** The scan's sample heights and the slice at each (see `scan`). */
  private samples(): NonNullable<CabNose["scan"]> {
    if (!this.scan) {
      const s = this.s;
      const n = Math.max(80, Math.ceil((this.yTop - this.yBot) / 0.006));
      const y = new Float64Array(n + 1);
      const hw = new Float64Array(n + 1);
      const r = new Float64Array(n + 1);
      const dF = new Float64Array(n + 1);
      const rd = new Float64Array(n + 1);
      for (let i = 0; i <= n; i++) {
        y[i] = this.yBot + ((this.yTop - this.yBot) * i) / n;
        hw[i] = lerp(s.half, y[i]!);
        r[i] = lerp(s.corner, y[i]!);
        dF[i] = lerp(s.profile, y[i]!);
        rd[i] = s.cornerDepth ? lerp(s.cornerDepth, y[i]!) : -1;
      }
      this.scan = { n, y, hw, r, dF, rd };
    }
    return this.scan;
  }

  /** The base columns, refined where a layer boundary bends or a layer starts or ends. */
  private columns(): { base: number[]; all: number[] } {
    const [cf, cc, cs, cd] = this.s.cols ?? [8, 4, 1, 2];
    const half: number[] = [];
    for (let i = 0; i <= cf; i++) half.push(i / cf);
    for (let i = 1; i <= cc; i++) half.push(1 + i / cc);
    for (let i = 1; i <= cs; i++) half.push(2 + i / cs);
    for (let i = 1; i <= cd; i++) half.push(3 + i / cd);
    if (this.s.cuts) {
      half.push(...this.s.cuts);
      half.sort((p, q) => p - q);
    }
    const base = [...half.slice(1).map((u) => -u).reverse(), ...half];
    const tol = this.s.tolerance ?? 0.012;
    const out = new Set(base.map((u) => +u.toFixed(7)));
    const refine = (li: number, ua: number, ub: number, depth: number): void => {
      if (depth > 8 || ub - ua < 0.008) return;
      const um = (ua + ub) / 2;
      const [a, b, c] = [this.interval(li, ua), this.interval(li, ub), this.interval(li, um)];
      let split = false;
      if (!a !== !b || !a !== !c) split = true;
      else if (a && b && c)
        split = Math.abs(c[0] - (a[0] + b[0]) / 2) > tol || Math.abs(c[1] - (a[1] + b[1]) / 2) > tol;
      if (!split) return;
      out.add(+um.toFixed(7));
      refine(li, ua, um, depth + 1);
      refine(li, um, ub, depth + 1);
    };
    for (let li = 0; li < this.s.layers.length; li++)
      for (let i = 0; i + 1 < base.length; i++) refine(li, base[i]! + this.nudge, base[i + 1]! - this.nudge, 0);
    return { base, all: [...out].sort((p, q) => p - q) };
  }

  /** The painted intervals at u: the base, then each active layer laid over it. */
  private paint(u: number, active: number[], mid: Map<number, [number, number]>): Interval[] {
    let iv: Interval[] = [{ id: -1, y0: this.yBot, y1: this.yTop }];
    for (const li of active) {
      const got = this.interval(li, u);
      const m = mid.get(li)!;
      let [lo, hi] = got ?? [(m[0] + m[1]) / 2, (m[0] + m[1]) / 2];
      if (hi < lo) hi = lo;
      // what lies below the layer, the layer, what lies above it; zero-length
      // intervals outside the layer survive, so both edges of a column match
      const below = iv.filter((I) => I.y0 < lo).map((I) => ({ ...I, y1: Math.min(I.y1, lo) }));
      const above = iv.filter((I) => I.y1 > hi).map((I) => ({ ...I, y0: Math.max(I.y0, hi) }));
      iv = [...below, { id: li, y0: lo, y1: hi }, ...above];
    }
    return iv;
  }

  /** The paint of a layer, or of the base (id < 0) in row j. */
  private mat(id: number, j: number): string {
    return id < 0 ? this.baseOf(j) : this.s.layers[id]!.mat;
  }

  private baseOf(j: number): string {
    return this.s.rowBase ? this.s.rowBase((this.s.rows[j]! + this.s.rows[j + 1]!) / 2) : this.s.base;
  }

  private scopeName(id: number, j: number): string {
    return id < 0 ? this.baseOf(j) : (this.s.layers[id]!.name ?? this.s.layers[id]!.mat);
  }

  /** Draws the nose: the painted surface and the crown and bottom caps. */
  draw(): void {
    const sh = this.s.shared;
    const { base, all } = sh ? (sh.cols ??= this.columns()) : this.columns();
    const rows = this.s.rows;
    const P = (u: number, y: number) => this.at(u, y).p;
    for (let c = 0; c + 1 < base.length; c++) {
      const ua = base[c]!;
      const ub = base[c + 1]!;
      // the base cell's corners, row by row: everything inside is mapped bilinearly
      // onto them, so the refined columns add no cracks between rows
      const corners = rows.map((y) => [P(ua, y), P(ub, y)] as const);
      const cuts = [ua, ...all.filter((u) => u > ua + 1e-6 && u < ub - 1e-6), ub];
      // per row, the sub-columns' pieces; a cell painted all one colour is kept whole
      type SubCell = { sa: number; sb: number; uniform?: number; pieces: Array<[number, Pt[]]> };
      const perRow: SubCell[][] = rows.slice(1).map((): SubCell[] => []);
      const emit = (sa: number, sb: number, depth: number): void => {
        const um = (sa + sb) / 2;
        const mid = new Map<number, [number, number]>();
        const active: number[] = [];
        this.s.layers.forEach((_, li) => {
          const iv = this.interval(li, um);
          if (iv) {
            active.push(li);
            mid.set(li, iv);
          }
        });
        const A = this.paint(sa === ua ? sa + this.nudge : sa, active, mid);
        const B = this.paint(sb === ub ? sb - this.nudge : sb, active, mid);
        const same = A.length === B.length && A.every((x, i) => x.id === B[i]!.id);
        if (!same && depth < 5) {
          emit(sa, um, depth + 1);
          emit(um, sb, depth + 1);
          return;
        }
        for (let j = 0; j + 1 < rows.length; j++) {
          const [y0, y1] = [rows[j]!, rows[j + 1]!];
          const full = (sb - sa) * (y1 - y0);
          const pieces: Array<[number, Pt[]]> = [];
          const [a, b] = !same && this.s.rowCrossings ? [A, B].map((l) => l.filter((x) => Math.min(x.y1, y1) - Math.max(x.y0, y0) > 1e-6)) : [A, B];
          if (!same && !(this.s.rowCrossings && a!.length === b!.length && a!.every((x, i) => x.id === b![i]!.id))) {
            // a crossing too narrow to resolve: the cell takes its centre's paint
            const M = this.paint(um, active, mid);
            const yc = (y0 + y1) / 2;
            const at = M.find((x) => x.y0 <= yc && yc <= x.y1) ?? M[0]!;
            pieces.push([at.id, [[sa, y0], [sb, y0], [sb, y1], [sa, y1]]]);
          } else
            for (let i = 0; i < a!.length; i++) {
              const poly = clipSlab([[sa, a![i]!.y0], [sb, b![i]!.y0], [sb, b![i]!.y1], [sa, a![i]!.y1]], y0, y1);
              if (poly.length >= 3 && Math.abs(polyArea(poly)) > 1e-9) pieces.push([a![i]!.id, poly]);
            }
          const uniform = pieces.length === 1 && Math.abs(Math.abs(polyArea(pieces[0]![1])) - full) < full * 1e-6 ? pieces[0]![0] : undefined;
          perRow[j]!.push({ sa, sb, pieces, ...(uniform !== undefined ? { uniform } : {}) });
        }
      };
      for (let k = 0; k + 1 < cuts.length; k++) emit(cuts[k]!, cuts[k + 1]!, 0);
      perRow.forEach((cells, j) => {
        const [y0, y1] = [rows[j]!, rows[j + 1]!];
        for (let k = 0; k < cells.length; ) {
          const cell = cells[k]!;
          if (cell.uniform !== undefined) {
            let l = k;
            while (l + 1 < cells.length && cells[l + 1]!.uniform === cell.uniform) l++;
            this.piece(cell.uniform, [[cell.sa, y0], [cells[l]!.sb, y0], [cells[l]!.sb, y1], [cell.sa, y1]], ua, ub, j, corners);
            k = l + 1;
          } else {
            for (const [id, poly] of cell.pieces) this.piece(id, poly, ua, ub, j, corners);
            k++;
          }
        }
      });
    }
    for (const [name, list] of this.out) this.m.scope(name, () => list.forEach(([mat, tris, n]) => this.m.facets(mat, tris, n)));
    this.out.clear();
    this.caps(base);
  }

  /** One convex piece of a cell (u, y points), mapped bilinearly onto the cell. */
  private piece(id: number, poly: Pt[], ua: number, ub: number, j: number, corners: ReadonlyArray<readonly [Vec3, Vec3]>): void {
    if (Math.abs(polyArea(poly)) < 1e-9) return;
    // an opening in the surface (NOSE_HOLE): nothing drawn
    if (this.mat(id, j) === NOSE_HOLE) return;
    const rows = this.s.rows;
    const [y0, y1] = [rows[j]!, rows[j + 1]!];
    const [a0, b0] = corners[j]!;
    const [a1, b1] = corners[j + 1]!;
    const map = ([u, y]: Pt): Vec3 => {
      const t = (u - ua) / (ub - ua);
      const v = (y - y0) / (y1 - y0);
      const lo = add(mul(a0, 1 - t), mul(b0, t));
      const hi = add(mul(a1, 1 - t), mul(b1, t));
      return add(mul(lo, 1 - v), mul(hi, v));
    };
    const pts = poly.map(map);
    const n = cross(add(sub(b0, a0), sub(b1, a1)), add(sub(a1, a0), sub(b1, b0)));
    if (Math.hypot(...n) < 1e-10) return;
    const centre = mul(pts.reduce((s, p) => add(s, p), [0, 0, 0] as Vec3), 1 / pts.length);
    const normal = this.outward(n, centre);
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
    const key = this.scopeName(id, j);
    if (!this.out.has(key)) this.out.set(key, []);
    this.out.get(key)!.push([this.mat(id, j), tris, normal]);
  }

  /** The crown and bottom caps: each slice outline closed along the join. */
  private caps(cols: number[]): void {
    for (const [y, up, mat] of [[this.yTop, true, this.s.capTop], [this.yBot, false, this.s.capBottom]] as const) {
      const ring = cols.map((u) => this.at(u, y).p);
      // a crown that closes to a ridge or a point has no cap
      if (Math.abs(polyArea(ring.map((p): Pt => [p[0], p[2]]))) < 1e-6) continue;
      if (!up && this.s.noBottomCap) continue;
      const tris: Vec3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) tris.push(ring[0]!, ring[i]!, ring[i + 1]!);
      this.m.scope(up ? "crown" : "bottom", () => this.m.facets(mat ?? this.s.base, tris, [0, up ? 1 : -1, 0]));
    }
  }

  /** A frame in the surface at (lat, y) on the face: the point, the outward normal, across (viewer's right) and up along the surface. */
  frameAt(lat: number, y: number): { p: Vec3; n: Vec3; t: Vec3; b: Vec3 } {
    const u = this.uAt(lat, y);
    const p = this.at(u, y).p;
    const n = this.normal(u, y);
    const right: Vec3 = [0, 0, -this.s.e];
    const t = unit(sub(right, mul(n, dot(right, n))));
    const b = unit(cross(n, t));
    return { p, n, t, b: b[1] < 0 ? mul(b, -1) : b };
  }

  /**
   * A flat disc or polygon standing `proud` off the surface at (lat, y), its
   * outline in the local frame (across, up), `depth` deep into the surface.
   */
  plate(mat: string, lat: number, y: number, outline: Pt[], proud: number, depth: number, at: { lat: number; y: number } = { lat, y }): void {
    const f = this.frameAt(at.lat, at.y);
    f.p = add(f.p, add(mul(f.t, lat - at.lat), mul(f.b, y - at.y)));
    const pts = outline.map(([a, b]): Vec3 => add(add(f.p, mul(f.n, proud)), add(mul(f.t, a), mul(f.b, b))));
    this.m.slab(mat, pts, mul(f.n, -depth));
  }

  /** A round lamp: a bezel and its lens, radius r, at (lat, y). */
  lamp(lat: number, y: number, r: number, lens: string, bezel = "frame", sides = 12, lift = 0): void {
    const ring = (rr: number): Pt[] => Array.from({ length: sides }, (_, i) => [rr * Math.cos((2 * Math.PI * i) / sides), rr * Math.sin((2 * Math.PI * i) / sides)]);
    this.m.scope("bezel", () => this.plate(bezel, lat, y, ring(r), lift + 0.03, 0.05));
    this.m.scope("lens", () => this.plate(lens, lat, y, ring(r * 0.78), lift + 0.036, 0.008));
  }

  /**
   * Flat triangles (lat, y pairs, three per triangle) laid on the face `proud`
   * off it: an emblem or lettering. Each point follows the surface.
   */
  decal(mat: string, tris: Pt[], proud = 0.004): void {
    if (!tris.length) return;
    const pts = tris.map(([lat, y]): Vec3 => {
      const u = this.uAt(lat, y);
      return add(this.at(u, y).p, mul(this.normal(u, y), proud));
    });
    const cl = tris.reduce((s, p) => s + p[0], 0) / tris.length;
    const cy = tris.reduce((s, p) => s + p[1], 0) / tris.length;
    this.m.facets(mat, pts, this.normal(this.uAt(cl, cy), cy));
  }
}

const polyArea = (poly: Pt[]): number =>
  poly.reduce((s, p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0) / 2;

/** A convex polygon (u, y) clipped to y0 <= y <= y1. */
function clipSlab(poly: Pt[], y0: number, y1: number): Pt[] {
  const cut = (ring: Pt[], h: number, above: boolean): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!;
      const b = ring[(i + 1) % ring.length]!;
      const inA = above ? a[1] >= h - 1e-12 : a[1] <= h + 1e-12;
      const inB = above ? b[1] >= h - 1e-12 : b[1] <= h + 1e-12;
      if (inA) out.push(a);
      if (inA !== inB) {
        const t = (h - a[1]) / (b[1] - a[1]);
        out.push([a[0] + t * (b[0] - a[0]), h]);
      }
    }
    return out;
  };
  return cut(cut(poly, y0, true), y1, false);
}

/** Inside a rounded rectangle centred (cx, cy), half sizes (hx, hy), corner radius r. */
export function inRoundRect(x: number, y: number, cx: number, cy: number, hx: number, hy: number, r: number): boolean {
  const dx = Math.abs(x - cx) - (hx - r);
  const dy = Math.abs(y - cy) - (hy - r);
  if (dx <= 0 || dy <= 0) return Math.abs(x - cx) <= hx && Math.abs(y - cy) <= hy;
  return dx * dx + dy * dy <= r * r;
}
