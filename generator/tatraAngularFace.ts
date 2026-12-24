// The ends of CKD's angular trams, the Tatra T6A5 and KT8D5 (trams.ts;
// docs/models/recognisable-trams.md): three flat facets - a face and a cab side on
// each hand narrowing toward it - meeting at sharp corner posts. A crease crosses the
// face under the windscreen; above it the face leans back, so the posts splay outward
// as they rise, and below it the face leans in to the bumper. The band under the glass
// steps down from the saloon's height along the cab sides. The facets are cut into
// their paint's own strips (a cabNose.ts surface of the same shape places what stands on them);
// the body volume takes over at `join`, behind the cab side.
//
// `d` is metres back from the tip, `lat` metres from the centre line, the viewer's right
// positive as seen from ahead of that end.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Volume } from "./csdCoachParts.ts";
import { CabNose, type Pt } from "./cabNose.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** The end's shape and paint heights, in metres. */
export interface AngularShape {
  /** Where the body volume takes over (a kink of its plan). */
  join: number;
  /** The face's half width at the tip. */
  tip: number;
  /** The windscreen's foot and head, and the crease under it. */
  glass: readonly [number, number];
  crease: number;
  /** How far the windscreen's head stands behind the crease, and the bumper's height behind it. */
  rake: number;
  chin: number;
  /** The bumper's foot and head. */
  bumper: readonly [number, number];
  /** Where the side skirt starts behind the tip, at the bumper and at its foot. */
  skirt: readonly [number, number];
  /** The belt's top on the face, the white line's over it, and both at the join. */
  belt: readonly [number, number];
  sideBelt: readonly [number, number];
  /** The belt's foot, the white cornice over the glass. */
  beltFoot: number;
  cornice: number;
}

export interface AngularPaint {
  skirt: string;
  belt: string;
  line: string;
  /** Round the glass, and the corner posts between the panes. */
  surround: string;
  post: string;
  cornice: string;
  roof: string;
}

/** Colours the ends' fittings use beside TRAM_PALETTE. */
export const ANGULAR_PALETTE: Record<string, MaterialSpec> = {
  darkGrey: { color: "#46494c", roughness: 0.7 },
  bumperGrey: { color: "#b3b6b5", roughness: 0.55 },
  numberGold: { color: "#e6bf3c", roughness: 0.5 },
  lampClear: { color: "#dfe3e4", roughness: 0.25 },
  reflector: { color: "#b3202a", roughness: 0.4 },
  signGlass: { color: "#2b4a43", roughness: 0.3, glass: true },
  ledYellow: { color: "#cfe04a", roughness: 0.3 },
  coverGrey: { color: "#3d4144", roughness: 0.7 },
  coverLight: { color: "#a9adae", roughness: 0.6 },
  pilot: { color: "#3a3c3e", roughness: 0.8 },
};

const R = 0.03;

/** One painted region of a flat facet: a convex outline in the facet's (across, up). */
interface Patch {
  mat: string;
  name: string;
  outline: Pt[];
}

/** Where the outline's two edges that cross the height `ym` stand at the height y, left first; null if none does. */
function spanAt(outline: readonly Pt[], ym: number, y: number): [number, number] | null {
  const at: Array<[number, number]> = [];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    if ((a[1] - ym) * (b[1] - ym) >= 0) return;
    const x = (h: number) => a[0] + ((h - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
    at.push([x(ym), x(y)]);
  });
  if (at.length < 2) return null;
  at.sort((p, q) => p[0] - q[0]);
  return [at[0]![1], at[at.length - 1]![1]];
}

/** A pane's outline: `a` its sides' foot and head, [left, right] each, its corners cut round (feet left and right, heads left and right). */
function rounded(y0: number, y1: number, foot: readonly [number, number], head: readonly [number, number], r: readonly [number, number, number, number]): Pt[] {
  const c: Pt[] = [[foot[0], y0], [foot[1], y0], [head[1], y1], [head[0], y1]];
  const rr = [r[0], r[1], r[3], r[2]];
  return c.flatMap((p, i): Pt[] => {
    const to = (q: Pt): Pt => { const k = rr[i]! / Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
    const [a, b] = [to(c[(i + 3) % 4]!), to(c[(i + 1) % 4]!)];
    const n = rr[i]! > 0.1 ? 4 : 2;
    // a quadratic arc through the corner's two tangent points
    return Array.from({ length: n + 1 }, (_, k): Pt => { const t = k / n, u = 1 - t; return [0, 1].map((x) => u * u * a[x]! + 2 * u * t * p[x]! + t * t * b[x]!) as Pt; });
  });
}

export class AngularEnd {
  readonly n: CabNose;
  private readonly full: number;
  private readonly edge: number;
  private readonly half: Pt[];

  constructor(readonly m: MeshBuilder, readonly e: 1 | -1, readonly tip: number, mid: Volume, readonly s: AngularShape, readonly p: AngularPaint) {
    // the saloon's cross-section where it ends: [y, half width], from its underside to its crown
    const plan = e > 0 ? mid.plan[mid.plan.length - 1]! : mid.plan[0]!;
    const k = plan[1] / Math.max(...mid.section.map(([z]) => z));
    const bottom = e > 0 ? mid.bottom![mid.bottom!.length - 1]![1] : mid.bottom![0]![1];
    const right = mid.section.filter(([z]) => z > 0).map(([z, y]): Pt => [y, z * k]).sort((a, b) => a[0] - b[0]);
    const half = this.half = [[bottom, right[0]![1]] as Pt, ...right.filter(([y]) => y > bottom + 1e-6)];
    this.full = plan[1];
    const top = half[half.length - 1]![0];
    const edge = this.edge = half.filter(([, h]) => h > this.full - 1e-6).pop()![0];
    const head = this.lean(s.cornice);
    const profile: Pt[] = [[bottom, s.chin + 0.02], [s.bumper[0], s.chin], [s.crease, 0], [s.cornice, head], [edge, head - 0.01], ...half.filter(([y]) => y > edge + 1e-6 && y < top - 1e-6).map(([y]): Pt => [y, head + 0.07]), [top, s.join - 0.1]];
    const rows = profile.map(([y]) => y);
    const inset = rows.map((y): Pt => { const h = edgeAt(half, y); return [y, h - (this.wide(edgeAt(profile, y)) * h) / this.full]; });
    this.n = new CabNose(m, { e, xTip: tip, dJoin: s.join, dSide: s.join, profile, half, corner: [[bottom, R], [top, R]], planInset: inset, rows, base: p.skirt, layers: [] });
  }

  /** How far the leaning windscreen stands behind the crease at height y. */
  private lean(y: number): number {
    return (this.s.rake * (y - this.s.crease)) / (this.s.glass[1] - this.s.crease);
  }

  /** The cab side's half width `d` behind the tip. */
  private wide(d: number): number {
    return this.s.tip + ((this.full - this.s.tip) * d) / this.s.join;
  }

  /**
   * Paints a flat facet: its base from left(y) to right(y) between the heights `ys` its edges bend at,
   * the patches over it, later ones on top. It is cut into strips at every height an outline
   * bends or two cross, each strip's quads mapped onto the facet by `at`.
   */
  private facet(base: { mat: string; name: string }, ys: readonly number[], left: (y: number) => number, right: (y: number) => number, patches: readonly Patch[], at: (x: number, y: number) => Vec3, normal: Vec3): void {
    const [lo, hi] = [ys[0]!, ys[ys.length - 1]!];
    const cuts = [...ys, ...patches.flatMap((q) => q.outline.map(([, y]) => y))];
    const edges = patches.map((q) => q.outline.map((a, i): [Pt, Pt] => [a, q.outline[(i + 1) % q.outline.length]!]));
    edges.push(ys.slice(1).flatMap((b, i): Array<[Pt, Pt]> => { const a = ys[i]!; return [[[left(a), a], [left(b), b]], [[right(a), a], [right(b), b]]]; }));
    edges.forEach((A, i) => edges.slice(i + 1).forEach((B) => A.forEach(([p, q]) => B.forEach(([r, t]) => {
      const [ux, uy, vx, vy] = [q[0] - p[0], q[1] - p[1], t[0] - r[0], t[1] - r[1]];
      const D = ux * vy - uy * vx;
      if (Math.abs(D) < 1e-9) return;
      const [f, g] = [((r[0] - p[0]) * vy - (r[1] - p[1]) * vx) / D, ((r[0] - p[0]) * uy - (r[1] - p[1]) * ux) / D];
      if (f > 1e-6 && f < 1 - 1e-6 && g > 1e-6 && g < 1 - 1e-6) cuts.push(p[1] + f * uy);
    }))));
    const rows = cuts.filter((y) => y >= lo - 1e-9 && y <= hi + 1e-9).sort((a, b) => a - b).filter((y, i, l) => i === 0 || y - l[i - 1]! > 1e-6);
    const out = new Map<string, { mat: string; tris: Vec3[] }>();
    for (let k = 0; k + 1 < rows.length; k++) {
      const [ya, yb] = [rows[k]!, rows[k + 1]!], ym = (ya + yb) / 2;
      // a side's edge is straight within a strip: its line through the strip's heights
      const line = (f: (y: number) => number, y: number) => f(ym) + ((f(ym + (yb - ya) / 4) - f(ym - (yb - ya) / 4)) / ((yb - ya) / 2)) * (y - ym);
      const [L, H] = [left(ym), right(ym)];
      const spans = patches.map((q) => { const M = spanAt(q.outline, ym, ym); return M && { q, M, A: spanAt(q.outline, ym, ya)!, B: spanAt(q.outline, ym, yb)! }; }).filter((x) => x !== null);
      const stops: Array<[number, number, number]> = [[L, line(left, ya), line(left, yb)], [H, line(right, ya), line(right, yb)], ...spans.flatMap(({ M, A, B }) => [0, 1].map((i): [number, number, number] => [M[i]!, A[i]!, B[i]!]))]
        .filter(([x]) => x >= L - 1e-9 && x <= H + 1e-9).sort((a, b) => a[0] - b[0]) as Array<[number, number, number]>;
      const runs: Array<{ mat: string; name: string; from: [number, number, number]; to: [number, number, number] }> = [];
      for (let i = 0; i + 1 < stops.length; i++) {
        const [a, b] = [stops[i]!, stops[i + 1]!];
        if (b[0] - a[0] < 1e-7) continue;
        const x = (a[0] + b[0]) / 2;
        const over = [...spans].reverse().find(({ M }) => M[0] < x && x < M[1])?.q ?? base;
        const last = runs[runs.length - 1];
        if (last && last.name === over.name) last.to = b;
        else runs.push({ mat: over.mat, name: over.name, from: a, to: b });
      }
      for (const { mat, name, from, to } of runs) {
        const [a, b, c, d] = [at(from[1], ya), at(to[1], ya), at(to[2], yb), at(from[2], yb)];
        const o = out.get(name) ?? { mat, tris: [] };
        if (Math.abs(to[1] - from[1]) > 1e-7) o.tris.push(a, b, c);
        if (Math.abs(to[2] - from[2]) > 1e-7) o.tris.push(a, c, d);
        out.set(name, o);
      }
    }
    for (const [name, { mat, tris }] of out) this.m.scope(name, () => this.m.facets(mat, tris, normal));
  }

  /** The three facets of the end with their paint, the cornice and the roof's front. */
  private surface(): void {
    const { m, e, s, p, n } = this;
    const [g0, g1] = s.glass;
    const f = (y: number) => edgeAt(n.s.profile, y);
    const foot = s.bumper[0] - 0.0101, J = s.join;
    const quad = (y0: number, y1: number, x: number): Pt[] => [[-x, y0], [x, y0], [x, y1], [-x, y1]];
    const upper = { mat: p.surround, name: "surround" };
    const zone = (mat: string, name: string, outline: Pt[]): Patch => ({ mat, name, outline });
    const beltName = `${p.belt} band`;
    const w = (y: number) => this.wide(f(y)), minus = (y: number) => -w(y);
    // seen from ahead of the end: across, viewer's right positive
    const front = (lat: number, y: number): Vec3 => [this.x(f(y)), y, -e * lat];
    this.facet({ mat: p.belt, name: beltName }, [foot, s.crease], minus, w, [zone(p.line, "line", quad(s.belt[0], s.belt[1], 2)), ...(s.crease > s.belt[1] + 1e-6 ? [zone(p.surround, "surround", quad(s.belt[1], s.crease + 0.1, 2))] : [])], front, [e, -0.05, 0]);
    const h = (y: number, grow: number) => this.wide(this.lean(y)) - 0.055 + grow;
    const screen = (g: number) => rounded(g0 - g, g1 + g, [-h(g0, g), h(g0, g)], [-h(g1, g), h(g1, g)], [0.07, 0.07, 0.06, 0.06]);
    const posts = p.post !== p.surround;
    this.facet(upper, [s.crease, s.cornice], minus, w, [
      ...(posts ? [zone(p.post, "posts", quad(g0, g1 + 0.02, 2))] : []),
      zone("rubber", "windscreen rubber", screen(0.02)), zone("glass", "glass band", screen(0)),
    ], front, [e, 0.2, 0]);
    // the cab sides: across, metres back from the tip
    const d0 = 0.05, step = (i: 0 | 1): [number, number] => [s.belt[i], s.sideBelt[i]];
    const wedge = (lo: number, [a, b]: [number, number]): Pt[] => [[-1, lo], [d0, lo], [J + 0.1, lo], [J + 0.1, b + ((b - a) * 0.1) / (J - d0)], [d0, a], [-1, a]].filter(([, y], i) => i !== 1 || y !== lo) as Pt[];
    const lower = (y: number) => (y < foot ? this.skirtAt(y) : f(y));
    const gs = g0 + 0.03;
    const side = (g: number) => rounded(gs - g, g1 + g, [this.lean(gs) + 0.085 - g, J - 0.13 + g], [this.lean(g1) + 0.085 - g, J - 0.13 + g], [0.06, 0.06, 0.04, 0.24]);
    for (const sg of [-1, 1]) m.scope(sg * e < 0 ? "right" : "left", () => {
      const at = (d: number, y: number): Vec3 => [this.x(d), y, -e * sg * this.wide(d)];
      const nm = this.onSide(sg, 0, 0);
      this.facet(upper, [n.yBot, foot, s.crease, s.cornice], lower, () => J, [
        zone(p.line, "line", wedge(0, step(1))), zone(p.belt, beltName, wedge(0, step(0))), zone(p.skirt, "skirt", [[-1, 0], [J + 1, 0], [J + 1, s.beltFoot], [-1, s.beltFoot]]),
        ...(posts ? [zone(p.post, "posts", [[-1, g0], [this.lean(g0) + 0.1, g0], [this.lean(g1) + 0.1, g1 + 0.02], [-1, g1 + 0.02]])] : []),
        zone("rubber", "side rubber", side(0.018)), zone("glass", "glass band", side(0)),
      ], at, [nm.nx, 0, nm.nz]);
    });
    // the cornice, then the roof rounding over to the body's crown
    const rows = n.s.rows.filter((y) => y >= s.cornice - 1e-9);
    const z = (d: number, y: number) => (this.wide(d) * edgeAt(this.half, y)) / this.full;
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!], mat = b <= this.edge + 1e-6 ? p.cornice : p.roof;
      m.scope(mat === p.cornice ? "cornice" : "roof", () => {
        const P = (sg: number, d: number, y: number): Vec3 => [this.x(d), y, sg * z(d, y)];
        const q = (u: Vec3, v: Vec3, r: Vec3, t: Vec3, nn: Vec3) => m.facets(mat, [u, v, r, u, r, t], nn);
        q(P(-1, f(a), a), P(1, f(a), a), P(1, f(b), b), P(-1, f(b), b), [e, 0.5, 0]);
        for (const g of [-1, 1]) q(P(g, f(a), a), P(g, J, a), P(g, J, b), P(g, f(b), b), [0, 0.3, g]);
      });
    }
    const top = n.yTop, P = (g: number, d: number): Vec3 => [this.x(d), top, g * z(d, top)];
    m.scope("roof", () => m.facets(p.roof, [P(-1, f(top)), P(1, f(top)), P(1, J), P(-1, f(top)), P(1, J), P(-1, J)], [0, 1, 0]));
  }

  /** Where the skirt starts behind the tip at height y: its front edge slopes back to its foot. */
  private skirtAt(y: number): number {
    const { skirt, bumper } = this.s, y0 = 0.36;
    return skirt[1] + ((skirt[0] - skirt[1]) * (y - y0)) / (bumper[0] - y0);
  }

  private x(d: number): number {
    return this.e * (this.tip - d);
  }

  /** The surface, and the dark space between the skirts, open below, that the coupler hangs in. */
  draw(): void {
    const { m, s, e } = this;
    this.surface();
    const [y0, y1] = [this.n.yBot, s.bumper[0] - 0.0101];
    const deep = Math.min(s.join - 0.05, 0.62);
    const zAt = (d: number) => this.wide(d);
    m.scope("coupler space", () => {
      const back = zAt(this.skirtAt(y0));
      m.facets("underframe", [[this.x(deep), y0, -back], [this.x(deep), y0, back], [this.x(deep), y1, back], [this.x(deep), y0, -back], [this.x(deep), y1, back], [this.x(deep), y1, -back]], [e, 0, 0]);
      const chin = edgeAt(this.n.s.profile, y1);
      // the ceiling behind the bumper: out to the cab sides as far as they are open
      const open = this.skirtAt(y1), zc = zAt(chin), zo = zAt(open);
      const C = (d: number, z: number): Vec3 => [this.x(d), y1, z];
      m.facets("underframe", [C(chin, -zc), C(chin, zc), C(open, zo), C(chin, -zc), C(open, zo), C(open, -zo), C(open, -zo), C(open, zo), C(deep, back), C(open, -zo), C(deep, back), C(deep, -back)], [0, -1, 0]);
      for (const g of [-1, 1]) {
        const [a, b] = [y1, y0].map((y): Vec3 => { const d = this.skirtAt(y); return [this.x(d), y, g * zAt(d)]; }) as [Vec3, Vec3];
        const [c, d]: [Vec3, Vec3] = [[this.x(deep), y0, g * back], [this.x(deep), y1, g * back]];
        m.facets("underframe", [a, b, c, a, c, d], [0, 0, -g]);
        const J: Vec3 = [this.x(s.join), y0, g * this.full], O: Vec3 = [this.x(s.join), y0, 0], D: Vec3 = [this.x(deep), y0, 0];
        m.facets("underframe", [b, J, c, c, J, O, c, O, D], [0, -1, 0]);
      }
    });
  }

  /** A point of the cab side `d` behind the tip at height y, and the facet's outward normal in plan. */
  private onSide(sg: number, d: number, y: number): { p: Vec3; nx: number; nz: number } {
    const z = (h: number) => this.wide(h);
    const k = Math.hypot(this.s.join, this.full - this.s.tip);
    return { p: [this.x(d), y, -this.e * sg * z(d)], nx: (this.e * (this.full - this.s.tip)) / k, nz: (-this.e * sg * this.s.join) / k };
  }

  /** A flat box on the cab side, `d0..d1` behind the tip, y0..y1 up. */
  sideBox(mat: string, sg: number, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void {
    const at = (d: number, y: number): Vec3 => { const f = this.onSide(sg, d, y); return [f.p[0] + f.nx * proud, y, f.p[2] + f.nz * proud]; };
    const f = this.onSide(sg, d0, y0);
    this.m.slab(mat, [at(d0, y0), at(d1, y0), at(d1, y1), at(d0, y1)], [-f.nx * depth, 0, -f.nz * depth]);
  }

  /** The cab side window's bar at mid height and the post under it. */
  sideBars(mat: string): void {
    const { s } = this, y = s.glass[0] + 0.37;
    const lean = (s.rake * (y - s.crease)) / (s.glass[1] - s.crease);
    for (const sg of [-1, 1]) {
      this.sideBox(mat, sg, lean + 0.08, s.join - 0.135, y, y + 0.028, 0.012, 0.02);
      this.sideBox(mat, sg, s.join - 0.4, s.join - 0.375, s.glass[0] + 0.01, y - 0.004, 0.01, 0.02);
    }
  }

  /** The grey bumper bent round the corners: one beam, or two with a gap `gap` wide at the coupler hook. */
  bumper(mat: string, gap = 0): void {
    const { s } = this, [y0, y1] = s.bumper, dF = s.chin, w = this.wide(dF);
    const out = (sg: number): Array<[number, number]> => [[sg * (w - 0.1), dF - 0.085], [sg * (w + 0.022), dF - 0.01], [sg * (w + 0.05), dF + 0.1], [sg * (w - 0.02), dF + 0.12]];
    const beam = (pts: Array<[number, number]>) => this.m.slab(mat, pts.map(([z, d]): Vec3 => [this.x(d), y1, z]), [0, y0 - y1, 0]);
    if (!gap) return beam([...out(1), ...out(-1).reverse()]);
    for (const sg of [-1, 1]) beam([[sg * gap, dF - 0.085], ...out(sg), [sg * gap, dF + 0.12]]);
  }

  /** A round disc on the bumper's face. */
  bumperDisc(mat: string, lat: number, r: number): void {
    const [y0, y1] = this.s.bumper, x = this.x(this.s.chin - 0.085);
    this.m.slab(mat, ngon(10, r, 0, -this.e * lat, (y0 + y1) / 2).map(([z, y]): Vec3 => [x + this.e * 0.012, y, z]), [-this.e * 0.03, 0, 0]);
  }

  headlight(lat: number, y: number, r: number, lens: string): void {
    const ring = (rr: number): Pt[] => Array.from({ length: 14 }, (_, i) => [rr * Math.cos((2 * Math.PI * i) / 14), rr * Math.sin((2 * Math.PI * i) / 14)]);
    this.m.scope("housing", () => this.n.plate("rubber", lat, y, ring(r * 1.18), 0.03, 0.06));
    this.m.scope("bezel", () => this.n.plate("steel", lat, y, ring(r), 0.042, 0.02));
    this.m.scope("lens", () => this.n.plate(lens, lat, y, ring(r * 0.84), 0.05, 0.012));
  }

  /** An upright lamp cluster on the cab side: its lenses from the top down. */
  cluster(sg: number, d: number, top: number, lenses: readonly string[]): void {
    const h = 0.14, w = 0.115;
    this.m.scope("housing", () => this.sideBox("bumperGrey", sg, d, d + w, top - lenses.length * h, top, 0.02, 0.05));
    lenses.forEach((mat, i) => this.m.scope(mat === "lampAmber" ? "amber" : mat === "lampRed" ? "red" : "lens", () => this.sideBox(mat, sg, d + 0.012, d + w - 0.012, top - (i + 1) * h + 0.008, top - i * h - 0.008, 0.035, 0.02)));
  }

  plate(mat: string, lat: number, y: number, w: number, h: number, proud: number, depth: number): void {
    this.n.plate(mat, lat, y, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], proud, depth);
  }

  text(mat: string, text: string, lat: number, y: number, h: number, proud = 0.008): void {
    const w = h * 0.58, gap = h * 0.2;
    this.n.decal(mat, strokeText(text, lat - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.17), proud);
  }

  /** A wiper: its arm from the crease to the glass's middle and the upright blade there. */
  wiper(foot: Pt, elbow: Pt, blade: number): void {
    const at = ([lat, y]: Pt, off: number): Vec3 => { const f = this.n.frameAt(lat, y); return [f.p[0] + f.n[0] * off, f.p[1] + f.n[1] * off, f.p[2] + f.n[2] * off]; };
    this.m.rod("rubber", at(foot, 0.03), at(elbow, 0.045), 0.022, 5);
    this.m.rod("rubber", at([elbow[0], elbow[1] - blade * 0.55], 0.03), at([elbow[0], elbow[1] + blade * 0.45], 0.03), 0.014, 5);
  }

  /** The small mirrors on white arms at the windscreen's lower corners, and the driver's large one hung from the roof over the door. */
  mirrors(head: string, arm: string, roofArm?: number): void {
    const { m, s, e } = this, w = this.wide(0);
    const X = (d: number) => this.x(d);
    const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => m.slab(mat, [[X(d0), y0, z0], [X(d0), y1, z0], [X(d0), y1, z1], [X(d0), y0, z1]], [X(d1) - X(d0), 0, 0]);
    for (const g of [-1, 1]) m.scope(g * e > 0 ? "door side" : "driver side", () => {
      const root = this.n.at(this.n.uAt(-e * g * (w - 0.14), s.crease + 0.08), s.crease + 0.08).p;
      m.rod(arm, root, [X(-0.09), s.crease + 0.12, g * (w + 0.02)], 0.011, 5);
      m.rod(arm, [X(-0.09), s.crease + 0.12, g * (w + 0.02)], [X(-0.07), s.crease + 0.26, g * (w + 0.035)], 0.011, 5);
      box(head, -0.1, -0.03, s.crease + 0.22, s.crease + 0.44, g > 0 ? w - 0.03 : -w - 0.1, g > 0 ? w + 0.1 : -w + 0.03);
    });
    if (roofArm !== undefined) m.scope("roof arm", () => {
      const g = e, y = this.n.yTop, z = g * (this.full + 0.1);
      const pts: Vec3[] = [[X(roofArm), y - 0.01, g * 0.62], [X(roofArm - 0.1), y + 0.1, g * 0.68], [X(0.2), y + 0.05, g * 0.98], [X(0.08), y - 0.22, z], [X(0.08), y - 0.85, z]];
      for (let i = 0; i + 1 < pts.length; i++) m.rod("rubber", pts[i]!, pts[i + 1]!, 0.018, 5);
      box("rubber", 0, 0.07, y - 1.02, y - 0.62, z - 0.1, z + 0.1);
      box("rubber", 0, 0.07, y - 0.47, y - 0.27, z - 0.09, z + 0.09);
    });
  }

  /** The two track-clearing plates under the end, low over the rails. */
  pilot(d: number): void {
    const w = this.wide(d) + 0.05;
    for (const g of [-1, 1])
      this.m.slab("pilot", ([[0.06, 0.08], [0.98, 0.08], [0.95, 0.34], [0.06, 0.34]] as const).map(([k, y]): Vec3 => [this.x(d + (y - 0.08) * 0.5 + (k - 0.1) * 0.1), y, g * k * w]), [-this.e * 0.03, 0, 0]);
  }
}

/** A roof cover: a box with sloping sides and ends over Factory x0..x1, `half` wide at its foot; `ribs` cut its flanks. */
export function roofCover(m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, y1: number, half: number, slope: number, ribs = 0): void {
  const P = (x: number, y: number, z: number): Vec3 => [x, y, z];
  const [a, b, h] = [x0 + slope, x1 - slope, half - slope];
  const quad = (p: Vec3, q: Vec3, r: Vec3, s: Vec3, n: Vec3) => m.facets(mat, [p, q, r, p, r, s], n);
  quad(P(a, y1, -h), P(b, y1, -h), P(b, y1, h), P(a, y1, h), [0, 1, 0]);
  for (const g of [-1, 1]) {
    quad(P(x0, y0, g * half), P(x1, y0, g * half), P(b, y1, g * h), P(a, y1, g * h), [0, slope, g]);
    const [xa, xb] = g > 0 ? [x1, b] : [x0, a];
    quad(P(xa, y0, -half), P(xa, y0, half), P(xb, y1, h), P(xb, y1, -h), [g, slope, 0]);
    const at = (x: number, t: number, off: number): Vec3 => P(x, y0 + (y1 - y0) * t + off * 0.6, g * (half - slope * t + off * 0.8));
    for (let i = 0; i < ribs; i++) {
      const x = a + ((b - a) * (i + 0.5)) / ribs, w = ((b - a) / ribs) * 0.28;
      m.facets("rubber", [at(x - w, 0.15, 0.006), at(x + w, 0.15, 0.006), at(x + w, 0.85, 0.006), at(x - w, 0.15, 0.006), at(x + w, 0.85, 0.006), at(x - w, 0.85, 0.006)], [0, slope, g]);
    }
  }
}
