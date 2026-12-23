// The ends of the Tatra T3 family (trams.ts; docs/models/recognisable-trams.md): each a
// painted surface (cabNose.ts) in place of the faceted cab volumes. The front is Kardaus's:
// a bowed face curving without a corner into sides that keep widening back to the first
// door, a one-piece windscreen with two corner panes wrapping round it and leaning back
// under the visor, and the visor rounding over into the roof. The body volume stops at one
// plane, `join` behind the tip, where the surface meets its cross-section.
//
// `d` is metres back from the tip, `lat` metres from the centre line, the viewer's right
// positive as seen from ahead of that end (the tram's left at the front, its right at the rear).

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, NOSE_HOLE, type NoseLayer, type Pt } from "./cabNose.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** One end's surface, in metres. */
export interface T3Shape {
  /** Where the body volume takes over. */
  join: number;
  /** The centre line: [y, d], from the body's underside at the join to its roof there. */
  profile: Pt[];
  /** The plan: how much the sides narrow per metre toward the tip, the depth of the rounded corner and the face's bow within it. */
  taper: number;
  corner: number;
  bow: number;
  /** The bumper's foot and head; below it the apron, open in the middle for the coupler. */
  bumper: readonly [number, number];
  /** The glass's back edge round the corner, [y, d], from its foot to its head: its ends rounded. */
  glass: Pt[];
  /** The heights between which a visor overhangs the glass: its underside, which no outward-facing slice draws. */
  soffit?: readonly [number, number];
  /** The corner panes' pillars: lat at the glass's foot and head. */
  pillars?: readonly [number, number];
}

/** The end's paint: material keys. */
export interface T3EndPaint {
  skirt: string;
  belt: string;
  /** The belt's top on the face, and on the sides at the join (a step up behind the glass on the Prague cars). */
  beltTop: number;
  sideTop: number;
  /** A sill line from the belt's top to this height. */
  sill?: readonly [number, string];
  upper: string;
  /** Over the glass, above a strip of `upper`. */
  visor: string;
  roof: string;
  glass: string;
  /** A lit display painted in the visor: lat and height ranges. */
  display?: { lat: readonly [number, number]; y: readonly [number, number] };
}

/** Colours the ends' fittings use beside TRAM_PALETTE. */
export const T3_FACE_PALETTE: Record<string, MaterialSpec> = {
  numberGold: { color: "#e6bf3c", roughness: 0.5 },
  routeBlue: { color: "#2a5ea8", roughness: 0.5 },
  reflector: { color: "#b3202a", roughness: 0.4 },
  lampClear: { color: "#dfe3e4", roughness: 0.25 },
  ledYellow: { color: "#cfe04a", roughness: 0.3 },
};

const FLAT = 0.56;

/** The T3's front: upright to the belt, the windscreen leaning 0.24 m back over its height, the visor standing a little proud of its head, then the dome. */
const FRONT_PROFILE: Pt[] = [
  [0.3588, 0.1], [0.69, 0.05], [0.7, 0.02], [1.62, 0], [2.2, 0.125], [2.655, 0.262],
  [2.691, 0.225], [2.83, 0.275], [2.945, 0.385], [3.022, 0.57], [3.05, 0.8],
];
const REAR_PROFILE: Pt[] = [...FRONT_PROFILE.slice(0, 7), [2.83, 0.315], [2.945, 0.405], [3.022, 0.575], [3.05, 0.8]];
const T3_GLASS: Pt[] = [[1.72, 0.47], [1.74, 0.54], [1.78, 0.59], [1.84, 0.615], [2.46, 0.615], [2.55, 0.585], [2.615, 0.52], [2.655, 0.42]];
const T3_COMMON = { join: 0.84, taper: 0.23, corner: 0.42, bow: 0.1, bumper: [0.7, 0.86] as const, glass: T3_GLASS, pillars: [0.68, 0.64] as const };
export const T3_FRONT: T3Shape = { ...T3_COMMON, profile: FRONT_PROFILE };
export const T3_REAR: T3Shape = { ...T3_COMMON, profile: REAR_PROFILE };
/** The prototype's blunter ends in plan (tram_ckd_t3x). */
const PROTO = { taper: 0.25, corner: 0.3, bow: 0.05 };
export const T3X_FRONT: T3Shape = { ...T3_FRONT, ...PROTO };
export const T3X_REAR: T3Shape = { ...T3_REAR, ...PROTO };

/** The Vario LF's ends (its type drawing): a windscreen raked 0.635 m back under a visor that juts forward again, and a rear leaning 0.255 m. */
export const VARIO_FRONT_END: T3Shape = {
  join: 0.9, taper: 0.2, corner: 0.4, bow: 0.09, bumper: [0.7, 0.85], soffit: [2.54, 2.57],
  profile: [[0.35, 0.31], [0.69, 0.16], [0.7, 0.06], [1.633, 0], [2.19, 0.357], [2.54, 0.635], [2.57, 0.45], [2.722, 0.44], [2.86, 0.46], [2.94, 0.56], [2.98, 0.86]],
  glass: [[1.69, 0.2], [1.73, 0.29], [1.8, 0.37], [2.19, 0.62], [2.45, 0.79], [2.54, 0.79]],
};
export const VARIO_REAR_END: T3Shape = {
  join: 0.88, taper: 0.2, corner: 0.4, bow: 0.06, bumper: [0.7, 0.85],
  profile: [[0.35, 0.25], [0.69, 0.13], [0.7, 0.08], [1.633, 0], [2.2, 0.115], [2.54, 0.19], [2.722, 0.23], [2.86, 0.28], [2.92, 0.38], [2.96, 0.84]],
  glass: [[1.69, 0.47], [1.71, 0.54], [1.75, 0.59], [1.81, 0.615], [2.36, 0.615], [2.45, 0.585], [2.51, 0.52], [2.54, 0.42]],
};

/** Triangles in (lat, y) cut along the height `r`. */
function splitAt(tris: readonly Pt[], r: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    for (const above of [true, false]) {
      const poly: Pt[] = [];
      t.forEach((a, k) => {
        const b = t[(k + 1) % 3]!;
        const [inA, inB] = above ? [a[1] >= r, b[1] >= r] : [a[1] <= r, b[1] <= r];
        if (inA) poly.push(a);
        if (inA !== inB && a[1] !== r && b[1] !== r) poly.push([a[0] + ((r - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), r]);
      });
      if (Math.max(...poly.map((p) => p[1])) - Math.min(...poly.map((p) => p[1])) > 1e-6)
        for (let k = 1; k + 1 < poly.length; k++) out.push(poly[0]!, poly[k]!, poly[k + 1]!);
    }
  }
  return out;
}

/** One end, drawn: its surface and what its fittings need. */
export class T3End {
  readonly n: CabNose;
  /** Where the rounded corner ends and the side begins, by height. */
  private readonly side: Pt[] = [];

  /** @param half the body's half widths by height at the join, [y, half width], ascending from its underside to its roof. */
  constructor(readonly m: MeshBuilder, readonly e: 1 | -1, tip: number, readonly half: Pt[], readonly s: T3Shape, readonly p: T3EndPaint) {
    const full = Math.max(...half.map(([, h]) => h));
    const [y0, y1] = [half[0]![0], half[half.length - 1]![0]];
    const fixed = [...half.map(([y]) => y), ...s.profile.map(([y]) => y), p.beltTop].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);
    const rows = fixed.filter((y, i) => i === 0 || y - fixed[i - 1]! > 0.004 || i === fixed.length - 1);
    const mid = Math.max(...half.filter(([, h]) => h > full - 1e-6).map(([y]) => y));
    // the corner ends on the side's own tapering line, further back where the face leans
    const inset: Pt[] = [], radius: Pt[] = [], end: Pt[] = [], depth: Pt[] = [];
    for (const y of [...rows, ...rows.slice(1).map((y, i) => (y + rows[i]!) / 2)].sort((a, b) => a - b)) {
      const dF = edgeAt(s.profile, y), h = edgeAt(half, y);
      const dc = Math.max(0, Math.min(s.corner, s.join - 0.02 - dF));
      const he = Math.max(FLAT + 0.02, ((full - s.taper * (s.join - dF - dc)) * h) / full);
      end.push([y, he]);
      inset.push([y, h - he]);
      radius.push([y, he - FLAT]);
      depth.push([y, dc]);
      this.side.push([y, dF + dc]);
    }
    this.n = new CabNose(m, {
      e, xTip: e * tip, dJoin: s.join, dSide: s.join, profile: s.profile, half, corner: radius, planInset: inset, rows,
      base: p.skirt, capTop: p.roof, noBottomCap: true, cols: [4, 6, 1, 1], tolerance: 0.02,
      layers: this.layers(mid),
      reshape: (lat, y) => {
        const t = Math.min(1, lat / edgeAt(end, y)), dc = edgeAt(depth, y);
        const bow = Math.min(s.bow, dc / 2);
        return edgeAt(s.profile, y) + bow * t * t + (dc - bow) * t ** 8;
      },
    });
  }

  /** Draws the surface, the coupler's opening under the bumper and the apron halves' undersides back to the join. */
  draw(): void {
    this.n.draw();
    const { n, e, m } = this, y0 = n.yBot, y1 = this.s.bumper[0] - 0.01;
    const X = (d: number) => e * (n.s.xTip - d);
    const deep = X(this.s.join - 0.3);
    const us = [1, ...[1, 2, 3, 4, 5, 6].map((i) => 1 + i / 6), 3];
    const so = this.s.soffit;
    if (so) m.scope("visor", () => {
      const cs = [...[0, 1, 2, 3, 4].map((i) => i / 4), ...[1, 2, 3, 4, 5, 6].map((i) => 1 + i / 6), 3];
      const all = [...cs.slice(1).map((u) => -u).reverse(), ...cs];
      for (let i = 0; i + 1 < all.length; i++) {
        const [a, b, c, d] = [n.at(all[i]!, so[0]).p, n.at(all[i + 1]!, so[0]).p, n.at(all[i + 1]!, so[1]).p, n.at(all[i]!, so[1]).p];
        m.facets(this.p.visor, [a, b, c, a, c, d], [0, -1, (a[2] + b[2]) / 4]);
      }
    });
    m.scope("bottom", () => {
      for (const sg of [-1, 1]) {
        const pts = us.map((u) => n.at(sg * u, y0).p);
        const inner: Vec3 = [X(this.s.join), y0, pts[0]![2]];
        const tris: Vec3[] = [];
        for (let i = 0; i + 1 < pts.length; i++) tris.push(inner, pts[i]!, pts[i + 1]!);
        m.facets("underframe", tris, [0, -1, 0]);
      }
    });
    m.scope("coupler opening", () => {
      const z = FLAT;
      for (const s of [-1, 1]) {
        const [a, b] = [n.at(s, y0).p, n.at(s, y1).p];
        m.facets("underframe", [a, b, [deep, y1, a[2]], a, [deep, y1, a[2]], [deep, y0, a[2]]], [0, 0, -Math.sign(a[2])]);
      }
      m.facets("underframe", [[deep, y0, -z], [deep, y0, z], [deep, y1, z], [deep, y0, -z], [deep, y1, z], [deep, y1, -z]], [e, 0, 0]);
      // its ceiling behind the bumper, and the floor over the drawbar's root
      const front = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((u) => n.at(u / 4, y1).p);
      m.facets("underframe", front.slice(1).flatMap((b, i): Vec3[] => { const a = front[i]!; return [[deep, y1, a[2]], a, b, [deep, y1, a[2]], b, [deep, y1, b[2]]]; }), [0, -1, 0]);
      const back = X(this.s.join);
      m.facets("underframe", [[deep, y0, -z], [deep, y0, z], [back, y0, z], [deep, y0, -z], [back, y0, z], [back, y0, -z]], [0, -1, 0]);
    });
  }

  private layers(mid: number): NoseLayer[] {
    const { s, p } = this;
    const [g0, g1] = [s.glass[0]![0], s.glass[s.glass.length - 1]![0]];
    const band = (mat: string, y0: number, y1: number, name = `${mat} band`): NoseLayer => ({ mat, name, where: { y: [y0, y1] }, inside: (q) => q.y >= y0 && q.y < y1 });
    // the belt from behind the bumper up, then the bands over it, neighbours of one colour as one layer
    // (every edge inside a grid row costs its whole row)
    const over: Array<[string, number]> = [];
    for (const [mat, y0] of [[p.upper, p.sill ? p.sill[0] : p.beltTop], [p.visor, g1 + 0.075], [p.roof, mid + 0.225]] as const)
      if (!over.length || over[over.length - 1]![0] !== mat) over.push([mat, y0]);
    const out: NoseLayer[] = [band(p.belt, s.bumper[0], p.beltTop), ...over.map(([mat, y0], i) => band(mat, y0, i + 1 < over.length ? over[i + 1]![1] : 9, i ? `${mat} top` : `${mat} upper`))];
    if (p.sideTop > p.beltTop + 1e-6)
      out.push({ mat: p.belt, name: `${p.belt} side`, where: { side: true, y: [p.beltTop, p.sideTop] }, inside: (q) => q.y >= p.beltTop - 0.01 && q.y < p.sideTop && q.d >= 0.7 + 0.8 * (q.y - p.beltTop) });
    if (p.sill) out.push(band(p.sill[1], p.beltTop, p.sill[0], "sill"));
    // the glass in its black rubber
    const pane = (mat: string, name: string, grow: number): NoseLayer => ({
      mat, name, where: { y: [g0 - grow, g1 + grow] },
      inside: (q) => q.y >= g0 - grow && q.y <= g1 + grow && q.d <= edgeAt(s.glass, q.y) + grow,
    });
    out.push(pane("rubber", "windscreen rubber", 0.025), pane(p.glass, `${p.glass} band`, 0));
    const w = p.display;
    if (w) out.push({ mat: "display", name: "display", where: { face: true, y: w.y }, inside: (q) => q.lat >= w.lat[0] && q.lat <= w.lat[1] && q.y >= w.y[0] && q.y <= w.y[1] });
    // left open: the visor's underside and the coupler's opening, drawn apart
    if (s.soffit) out.push({ mat: NOSE_HOLE, name: "soffit", where: { y: s.soffit }, inside: (q) => q.y >= s.soffit![0] && q.y <= s.soffit![1] });
    out.push({ mat: NOSE_HOLE, name: "coupler opening", where: { face: true, y: [-1, s.bumper[0]] }, inside: (q) => q.y < s.bumper[0] - 0.0101 && Math.abs(q.u) <= 1 });
    return out;
  }

  /** The surface's u at `d` behind the tip on the side `lat` is on (+1 / -1), at height y. */
  private sideU(sg: number, d: number, y: number): number {
    const d0 = edgeAt(this.side, y);
    return sg * (2 + Math.min(1, Math.max(0, (d - d0) / (this.s.join - d0))));
  }

  /** A flat box on the side of the end, centred `d` behind the tip: `w` along, `h` up. */
  sideBox(mat: string, sg: number, d: number, y: number, w: number, h: number, proud: number, depth: number): void {
    const u = this.sideU(sg, d, y);
    const p = this.n.at(u, y).p, n = this.n.normal(u, y);
    const k = Math.hypot(n[0], n[2]);
    const [nx, nz] = [n[0] / k, n[2] / k];
    const at = (a: number, b: number): Vec3 => [p[0] + nx * proud - nz * a, y + b, p[2] + nz * proud + nx * a];
    this.m.slab(mat, [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)], [-nx * depth, 0, -nz * depth]);
  }

  /** The bumper: a strip standing off the skin round the whole end, back to `d` on the sides. */
  bumper(mat: string, d: number, proud = 0.045): void {
    const [y0, y1] = this.s.bumper;
    const ym = (y0 + y1) / 2;
    const us = [2 + (this.sideU(1, d, ym) - 2), 1.95, 1.75, 1.5, 1.25, 1, 0.5];
    const all = [...us.map((u) => -u), 0, ...us.reverse()];
    const inner: Vec3[] = [], outer: Vec3[] = [];
    for (const u of all) {
      const p = this.n.at(u, ym).p, n = this.n.normal(u, ym), k = Math.hypot(n[0], n[2]);
      inner.push([p[0] - (n[0] / k) * 0.02, 0, p[2] - (n[2] / k) * 0.02]);
      outer.push([p[0] + (n[0] / k) * proud, 0, p[2] + (n[2] / k) * proud]);
    }
    const at = (p: Vec3, y: number): Vec3 => [p[0], y, p[2]];
    const quad = (a: Vec3, b: Vec3, c: Vec3, q: Vec3, out: Vec3) => this.m.facets(mat, [a, b, c, a, c, q], out);
    for (let i = 0; i + 1 < all.length; i++) {
      const [a, b, c, q] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
      const mid: Vec3 = [(a[0] + b[0] - c[0] - q[0]) / 2, 0, (a[2] + b[2] - c[2] - q[2]) / 2];
      quad(at(a, y0), at(b, y0), at(b, y1), at(a, y1), mid);
      quad(at(a, y1), at(b, y1), at(c, y1), at(q, y1), [0, 1, 0]);
      quad(at(a, y0), at(b, y0), at(c, y0), at(q, y0), [0, -1, 0]);
    }
    for (const i of [0, all.length - 1]) quad(at(outer[i]!, y0), at(inner[i]!, y0), at(inner[i]!, y1), at(outer[i]!, y1), [-this.e, 0, 0]);
  }

  /** A strip painted on the glass or paint between two points of the face, `w` wide, in `k` steps up. */
  strip(mat: string, a: Pt, b: Pt, w: number, k: number, proud: number): void {
    const tris: Pt[] = [];
    for (let i = 0; i < k; i++) {
      const P = (t: number, s: number): Pt => [a[0] + (b[0] - a[0]) * t + (s * w) / 2, a[1] + (b[1] - a[1]) * t];
      const [t0, t1] = [i / k, (i + 1) / k];
      tris.push(P(t0, -1), P(t0, 1), P(t1, 1), P(t0, -1), P(t1, 1), P(t1, -1));
    }
    this.n.decal(mat, tris, proud);
  }

  /** Lettering laid on the skin, centred at `lat`, its foot at y. */
  text(mat: string, text: string, lat: number, y: number, h: number, proud = 0.013): void {
    const w = h * 0.56, gap = h * 0.2;
    let tris = strokeText(text, lat - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.17);
    // cut where the face's slope changes, so a stroke across the bend does not sink into it
    for (const r of this.n.s.rows) if (r > y && r < y + h) tris = splitAt(tris, r);
    this.n.decal(mat, tris, proud);
  }

  /** A route-number plate on the visor: its board, a border and the number. */
  plate(board: string, border: string, ink: string, text: string, y: number, w: number, h: number): void {
    const round = (hw: number, hh: number, r: number): Pt[] =>
      ([[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]] as const).flatMap(([a, b, deg]) =>
        [0, 45, 90].map((x): Pt => { const t = ((deg + x) * Math.PI) / 180; return [a * (hw - r) + r * Math.cos(t), b * (hh - r) + r * Math.sin(t)]; }));
    const lift = 0.03;
    this.m.scope("border", () => this.n.plate(border, 0, y, round(w / 2, h / 2, 0.05), lift, 0.07));
    this.m.scope("board", () => this.n.plate(board, 0, y, round(w / 2 - 0.02, h / 2 - 0.02, 0.035), lift + 0.006, 0.01));
    this.m.scope("number", () => {
      const f = this.n.frameAt(0, y), th = h * 0.66, tw = th * 0.56, gap = th * 0.2;
      const tris = strokeText(text, -strokeWidth(text, tw, gap) / 2, -th / 2, th, tw, gap, false, th * 0.18);
      this.m.facets(ink, tris.map(([a, b]): Vec3 => [0, 1, 2].map((i) => f.p[i]! + f.n[i]! * (lift + 0.01) + f.t[i]! * a + f.b[i]! * b) as Vec3), f.n);
    });
  }

  /** A headlight in its collar of body paint. */
  headlight(lat: number, y: number, r: number, collar: string): void {
    const ring = (rr: number): Pt[] => Array.from({ length: 12 }, (_, i) => [rr * Math.cos((2 * Math.PI * i) / 12), rr * Math.sin((2 * Math.PI * i) / 12)]);
    this.m.scope("collar", () => this.n.plate(collar, lat, y, ring(r * 1.12), 0.035, 0.09));
    this.m.scope("bezel", () => this.n.plate("steel", lat, y, ring(r), 0.055, 0.03));
    this.m.scope("lens", () => this.n.plate("lampHead", lat, y, ring(r * 0.82), 0.061, 0.01));
  }

  /** The rear's oval cluster of the first cars: red between two amber lamps in a bright rim (assets/tatra-t3/photo-t3-6102-rear.jpg): the rim and the red lamp, or its `ambers`. */
  oval(sg: number, y: number, ambers = false): void {
    const lat = sg * 0.665, k = 5;
    const half = (hw: number, r: number, side: number): Pt[] => Array.from({ length: k + 1 }, (_, i): Pt => { const a = (-90 + (180 * i) / k) * (Math.PI / 180); return [side * (hw - r + r * Math.cos(a)), r * Math.sin(a)]; });
    const rim: Pt[] = [...half(0.14, 0.055, 1), ...half(0.14, 0.055, -1).reverse()];
    if (!ambers) this.m.scope("rim", () => this.n.plate("steel", lat, y, rim, 0.02, 0.05));
    const at = { lat, y };
    const lens = (mat: string, pts: Pt[]) => this.n.plate(mat, lat, y, pts, 0.028, 0.014, at);
    if (!ambers) this.m.scope("tail", () => lens("lampRed", [[-0.038, -0.042], [0.038, -0.042], [0.038, 0.042], [-0.038, 0.042]]));
    else for (const side of [-1, 1]) this.m.scope(side < 0 ? "left lens" : "right lens", () => lens("lampAmber", [[side * 0.045, 0.042], [side * 0.045, -0.042], ...half(0.126, 0.042, side)]));
  }

  /** The driver's mirror over the door: an arm from the roof's edge down to the mirror ahead of the corner (the tram's right); `plate` its route number. */
  mirrorArm(roofY: number, plate?: { board: string; ink: string; text: string }): void {
    const { m, e } = this;
    const X = (d: number) => this.n.s.e * (this.n.s.xTip - d);
    const path: Vec3[] = [[X(1.0), roofY - 0.05, 0.72], [X(0.95), roofY + 0.09, 0.78], [X(0.25), roofY + 0.05, 0.98], [X(-0.02), roofY - 0.27, 1.12]];
    for (let i = 0; i + 1 < path.length; i++) m.rod("rubber", path[i]!, path[i + 1]!, 0.016, 5);
    const box = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
      m.slab(mat, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [x0 - x1, 0, 0]);
    const [z0, z1] = [1.02, 1.21];
    m.scope("head", () => box("rubber", X(0.05), X(-0.03), roofY - 0.62, roofY - 0.26, z0, z1));
    if (plate)
      m.scope("route plate", () => {
        box(plate.board, X(-0.031), X(-0.045), roofY - 0.5, roofY - 0.25, z0 - 0.02, z1 + 0.02);
        const h = 0.15, w = plate.text.length > 1 ? 0.06 : 0.085;
        const tris = strokeText(plate.text, -strokeWidth(plate.text, w, 0.03) / 2, roofY - 0.45, h, w, 0.03, false, 0.026);
        m.facets(plate.ink, tris.map(([a, b]): Vec3 => [X(-0.049), b, (z0 + z1) / 2 - e * a]), [e, 0, 0]);
      });
  }
}

/**
 * The Tatra (PCC) bogie: inside bearings, so its wheels stand clear of any frame, the axle
 * tubes with their gearboxes between them, two beams inside the wheels, the motors along the
 * car and the track brakes hung low between the wheels (assets/tatra-t3/photo-t3sucs-bogie.jpg).
 */
export function t3Bogie(m: MeshBuilder, xc: number, wb: number, r: number, top: number): void {
  const N = 20, ay = r * Math.cos(Math.PI / N);
  const box = (mat: string, x: number, hx: number, y0: number, y1: number, z0: number, z1: number) =>
    m.sweep(mat, "x", [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], xc + x - hx, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], xc + x + hx);
  m.bogie(() => {
    for (const dx of [-wb / 2, wb / 2]) m.scope("wheelset", () => {
      const x = xc + dx;
      m.sweep("bogie", "z", ngon(8, 0.12, 0, x, ay), -0.664, ngon(8, 0.12, 0, x, ay), 0.664);
      for (const s of [-1, 1]) {
        const at = (rr: number, n: number, a: number, b: number, mat: string) => { const g = ngon(n, rr, Math.PI / n, x, ay); m.sweep(mat, "z", g, s > 0 ? a : -b, g, s > 0 ? b : -a); };
        at(r, N, 0.665, 0.8, "steel");
        at(r * 0.76, 12, 0.79, 0.812, "wheel");
      }
    });
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const [a, b] = s > 0 ? [0.46, 0.6] : [-0.6, -0.46];
        box("bogie", 0, wb / 2 + 0.12, ay + 0.1, ay + 0.2, a, b);
        // the track brake and its hangers
        const [c, d] = s > 0 ? [0.67, 0.79] : [-0.79, -0.67];
        box("underframe", 0, wb / 2 - r - 0.1, 0.07, 0.19, c, d);
        for (const x of [-0.3, 0.3]) box("bogie", x, 0.03, 0.18, ay + 0.15, c + 0.03, d - 0.03);
      }
      box("bogie", 0, 0.17, ay + 0.12, top, -0.75, 0.75);
    });
    m.scope("motors", () => { for (const s of [-1, 1]) m.sweep("bogie", "x", ngon(8, 0.17, 0, s * 0.24, ay + 0.02), xc - wb / 2 + 0.2, ngon(8, 0.17, 0, s * 0.24, ay + 0.02), xc + wb / 2 - 0.2); });
  });
}
