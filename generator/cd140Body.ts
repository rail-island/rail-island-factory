// The Skoda 12E body of the CD 140 (cd140.ts), measured on photographs of 140 004 with fitted
// cameras (assets/cd-140/PHOTOS.md): the cab rounded in plan, its domed roof over a red rim, the
// silver "whiskers" that fall from the waist band in two curves, the framed screens, the portholes,
// and the sides, which are one drawing turned end for end: a door by the viewer's left end, a cab
// window by the right one, each with its rails and its ladder.
//
// Measured, metres over the rail and from the middle: the body 0.93 to the rim at 3.51, 2.95 wide;
// its end foremost at 2.55, 0.1 m back at the rim; corners from 0.47 m off the centre, 0.95 m deep;
// the roof 3.985, its dome low over the face. Band 2.20 to 2.345 between red lines; stripes 2.73 to 2.84 and 3.03 to 3.14; screens'
// frames 0.07 to 1.25 m across, 2.53 to 3.37 up; lamps at 0.873, 1.756 up; the headlamp at 3.615;
// portholes 0.79 round at 0.77, 2.29 and 3.88, 3.0 up; the rim over the cab ends at 4.80.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { drawFaceOn } from "./busFace.ts";
import { edgeAt } from "./seriesCab.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { boss } from "./cd130Body.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";

export const BODY = 14.5 / 2;
export const JOIN = 1.8;
export const FOOT = 0.93, GUTTER = 3.51, CROWN = 3.985;
/** Half the body's width. */
export const W = 1.475;
/** Half the body's width by height: upright to the rim, then the domed roof. */
export const HALF: Pt[] = [[FOOT, W], [GUTTER, W], [3.62, 1.462], [3.71, 1.425], [3.8, 1.335], [3.885, 1.17], [3.95, 0.9], [CROWN, 0.4]];
/** The end's centre line behind its foremost point. */
export const PROFILE: Pt[] = [[FOOT, 0.03], [2.55, 0], [GUTTER, 0.1], [3.62, 0.135], [3.71, 0.235], [3.8, 0.5], [3.885, 0.94], [3.95, 1.38], [CROWN, JOIN]];
const CORNER = 1.0, DEPTH = 0.95, BOW = 0.05;
/** The roof's height at a distance from the centre line. */
export const roofAt = (z: number): number => {
  const t = HALF.slice(1).map(([y, w]) => [w, y] as const).reverse();
  return Math.abs(z) <= t[0]![0] ? CROWN : lerpTable(t, Math.abs(z));
};

/** Bands of paint by height: [y0, y1, material]. */
export type Band140 = readonly [number, number, string];
const LINE = 0.011, LOW = 2.2, HIGH = 2.345;
/** The paint of the sides, and of the end beside the whiskers; the red lines and the stripes lie on it. */
export const BANDS: readonly Band140[] = [[FOOT, LOW, "blue"], [LOW, HIGH, "silver"], [HIGH, GUTTER, "pale"]];
/** The two blue stripes round the cab and along the sides. */
export const STRIPES: ReadonlyArray<readonly [number, number]> = [[2.73, 2.84], [3.03, 3.14]];

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, metallic: 0.1, roughness });
/** `<paint>Seam` is a darker shade of a paint for its joints. */
export const CD140_PALETTE: Record<string, MaterialSpec> = {
  blue: c("#1f55ab", 0.4), blueSeam: c("#143874", 0.5), pale: c("#b6cfa8", 0.45), paleSeam: c("#7f9476", 0.5),
  silver: c("#b4b7ba", 0.4), silverSeam: c("#7b7e82", 0.5), silverEdge: c("#e1e3e4", 0.4), redLine: c("#c8372b", 0.45),
  rimRed: c("#c8402c", 0.5), rimShade: c("#5c201a", 0.8), frameSilver: c("#cdd0d2", 0.35), rivet: c("#8f9396", 0.5), gasket: c("#26282a", 0.8),
  lampRim: c("#9fa3a5", 0.4), roof: c("#8a8a84", 0.75), roofEdge: c("#6c6d69", 0.8), roofJoint: c("#66675f", 0.8), slot: c("#15171a", 0.9), rail: c("#c6c9ca", 0.4),
  plateRed: c("#bf2a2c", 0.5), white: c("#f0f0ec", 0.5), starRed: c("#c02824", 0.5), worn: c("#b79f63", 0.7),
  louvreDark: c("#25282b", 0.85), boxGrey: c("#6a6d6e", 0.7), boxPale: c("#a2a8ab", 0.65), deck: c("#55585a", 0.8), boxEdge: c("#3f4244", 0.8),
  red: c("#b3322b", 0.5), redDark: c("#8a2620", 0.6), horn: c("#2a2a2b", 0.7), porcelain: c("#4a3a33", 0.5), porcelainWhite: c("#cfd0cb", 0.5), cable: c("#1f2022", 0.8),
};

type P3 = Vec3;
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A four-cornered facet turned to face away from `inner`. */
function quadOut(m: MeshBuilder, mat: string, a: P3, b: P3, cc: P3, d: P3, inner: P3): void {
  const n = cross(sub(cc, a), sub(d, b));
  const o = sub(a, inner);
  const k = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? -1 : 1;
  m.facets(mat, [a, b, cc, a, cc, d], [n[0] * k, n[1] * k, n[2] * k]);
}

/** The ring between two outlines of as many points, `d` off a surface, and the outer one's wall down to it. */
export function annulus(m: MeshBuilder, mat: string, at: Place, n: Vec3, outer: Ring, inner: Ring, d: number): void {
  const pts: Vec3[] = [];
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const a = at(outer[i]![0], outer[i]![1], d), b = at(outer[j]![0], outer[j]![1], d), q = at(inner[j]![0], inner[j]![1], d), p = at(inner[i]![0], inner[i]![1], d);
    pts.push(a, b, q, a, q, p);
  }
  m.facets(mat, pts, n);
}

/** Words in strokes on a surface, centred at (u, v); `flip` reads them toward -u. */
export function words(m: MeshBuilder, mat: string, at: Place, n: Vec3, text: string, u: number, v: number, h: number, d: number, flip: boolean, k = 0.58): void {
  const w = h * k, gap = h * 0.2, width = strokeWidth(text, w, gap);
  const tris = strokeText(text, flip ? u + width / 2 : u - width / 2, v - h / 2, h, w, gap, flip, h * 0.15);
  m.facets(mat, tris.map(([a, b]) => at(a, b, d)), n);
}

/** Print too small to read: a bar for each letter, as far apart and as high as the letters. */
function print(text: string, u: number, v: number, h: number, flip: boolean): Ring[] {
  const step = h * 0.68, k = flip ? -1 : 1, u0 = u - (k * step * (text.length - 1)) / 2, out: Ring[] = [];
  for (let i = 0; i < text.length; i++) if (text[i] !== " " && text[i] !== ".") { const x = u0 + k * step * i; out.push(rect(x - h * 0.2, v - h / 2, x + h * 0.2, v + h / 2)); }
  return out;
}

/** The red cast plate "E499 004", its last three figures smaller, on a white edge; `w` and `h` its size. */
export function castPlate(m: MeshBuilder, at: Place, n: Vec3, u: number, v: number, w: number, h: number, flip: boolean): void {
  surfacePanel(m, "white", at, n, rect(u - w / 2, v - h / 2, u + w / 2, v + h / 2), -0.01, 0.014);
  surfacePanel(m, "plateRed", at, n, rect(u - w / 2 + 0.013, v - h / 2 + 0.013, u + w / 2 - 0.013, v + h / 2 - 0.013), 0, 0.019);
  const big = h * 0.68, small = h * 0.52, bw = big * 0.56, sw = small * 0.58, gap = big * 0.14;
  const wide = strokeWidth("E499", bw, gap) + gap + strokeWidth("004", sw, gap);
  const k = flip ? -1 : 1, foot = v - big / 2, u0 = u - (k * wide) / 2;
  m.facets("white", strokeText("E499", u0, foot, big, bw, gap, flip, big * 0.12).map(([a, b]) => at(a, b, 0.023)), n);
  m.facets("white", strokeText("004", u0 + k * (strokeWidth("E499", bw, gap) + gap), foot, small, sw, gap, flip, small * 0.13).map(([a, b]) => at(a, b, 0.023)), n);
}

// --- the ends --------------------------------------------------------------------------------

/** The whiskers' two edges, right half, by the distance from the centre line: the red lines' middles. */
const LOWER: readonly Pt[] = [[0.05, 1.18], [0.078, 1.29], [0.12, 1.56], [0.15, 1.645], [0.2, 1.745], [0.3, 1.88], [0.425, 2.0], [0.57, 2.09], [0.735, 2.153], [0.925, 2.183], [1.04, 2.193], [1.15, LOW]];
const UPPER: readonly Pt[] = [[0, 2.15], [0.068, 2.2], [0.19, 2.268], [0.33, 2.305], [0.5, 2.325], [0.8, 2.34], [1.0, HIGH]];
export const WHISKER = { lower: LOWER, upper: UPPER };

/** One end's painted surface; the whiskers, the red lines and the stripes lie on it. */
function face(): SeriesCabFace {
  return {
    dJoin: JOIN, dSide: 1.02, profile: PROFILE, roofFrom: GUTTER,
    corner: [[FOOT, CORNER], [CROWN, CORNER]], cornerDepth: [[FOOT, DEPTH], [3.71, DEPTH], [CROWN, 0.25]], bulge: BOW,
    rows: [FOOT, 2.55, GUTTER], cols: [2, 6, 1, 1], tolerance: 0.012,
    // square under the frames that stand on them
    panes: [-1, 1].map((s) => ({ lat: side(s, 0.13, 1.19), y: [2.61, 3.285] as const, r: 0, mat: "glass" })),
  };
}

type Strand = readonly [P3, P3];
/** The corner and the cab's side at height y beyond u0, each as a point and its level normal, back to the join. */
function roundCorner(n: CabNose, s: number, u0: number, y: number, steps: number): Strand[] {
  const out: Strand[] = [];
  for (let i = 1; i <= steps; i++) { const u = s * (u0 + ((2 - u0) * i) / steps); out.push([n.at(u, y).p, n.normal(u, y)]); }
  const e = n.s.e;
  out.push([[e * (BODY - JOIN), y, -e * s * W], [0, 0, -e * s]]);
  return out;
}
/** A painted strip along strands, its two edges given for each. */
function strip(m: MeshBuilder, mat: string, low: readonly Strand[], high: readonly Strand[], d: number): void {
  const at = (q: Strand): P3 => [q[0][0] + q[1][0] * d, q[0][1] + q[1][1] * d, q[0][2] + q[1][2] * d];
  for (let i = 1; i < low.length; i++) {
    const [a, b, q, p] = [at(low[i - 1]!), at(low[i]!), at(high[i]!), at(high[i - 1]!)];
    const k = low[i]![1];
    m.facets(mat, [a, b, q, a, q, p], [k[0], k[1], k[2]]);
  }
}

/** The whiskers, the red lines along them and the band, and the stripes from the screens' frames round the corners. */
function lines(m: MeshBuilder, n: CabNose): void {
  const on = (s: number, l: number, y: number): Strand => { const u = n.uAt(s * l, y); return [n.at(u, y).p, n.normal(u, y)]; };
  for (const s of [-1, 1]) {
    // the silver fallen from the band, and the pale paint in the V over it, as far as the lines that edge them
    m.scope("field", () => {
      const ls = [0, ...LOWER.map((q) => q[0]), 0.064, 0.099, 0.135, 0.25, 0.36, 0.5, 0.65, 0.83].sort((a, b) => a - b), up = UPPER.flatMap((q, i) => (i ? [(q[0] + UPPER[i - 1]![0]) / 2, q[0]] : [q[0]]));
      strip(m, "silver", ls.map((l) => on(s, l, edgeAt(LOWER, l))), ls.map((l) => on(s, l, LOW + 0.005)), 0.005);
      strip(m, "pale", up.map((l) => on(s, l, edgeAt(UPPER, l))), up.map((l) => on(s, l, HIGH + 0.005)), 0.005);
    });
    for (const [name, edge, level, fine] of [["lower line", LOWER, LOW, 1], ["upper line", UPPER, HIGH, 2]] as const)
      m.scope(name, () => {
        const pts: Pt[] = [];
        edge.forEach((q, i) => { if (i) { const a = edge[i - 1]!; for (let k = 1; k < fine; k++) pts.push([a[0] + ((q[0] - a[0]) * k) / fine, a[1] + ((q[1] - a[1]) * k) / fine]); } pts.push(q); });
        const low: Strand[] = [], high: Strand[] = [];
        pts.forEach(([l, y], i) => {
          // as wide across where the line falls steeply as where it runs level; the two halves of the V meet on the centre line
          const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, k = Math.hypot(b[0] - a[0], b[1] - a[1]), [tl, ty] = [(b[0] - a[0]) / k, (b[1] - a[1]) / k];
          const edgeOf = (d: number): Strand => (l < 1e-9 ? on(s, 0, y + d / tl) : on(s, l - ty * d, y + tl * d));
          low.push(edgeOf(-LINE)); high.push(edgeOf(LINE));
        });
        const u0 = Math.abs(n.uAt(edge[edge.length - 1]![0], level)), left = Math.max(2, Math.round((2 - u0) * 9));
        low.push(...roundCorner(n, s, u0, level - LINE, left)); high.push(...roundCorner(n, s, u0, level + LINE, left));
        strip(m, "redLine", low, high, 0.01);
      });
    m.scope("stripes", () => {
      for (const [y0, y1] of STRIPES) {
        const u0 = Math.abs(n.uAt(1.2, y0));
        const [low, high] = [y0, y1].map((y) => [[n.at(s * u0, y).p, n.normal(s * u0, y)] as Strand, ...roundCorner(n, s, u0, y, 7)]) as [Strand[], Strand[]];
        strip(m, "blue", low, high, 0.006);
      }
    });
  }
}

/** A screen's frame, upright on the skin: its outline a little wider at the foot, rivets round it. */
function screenFrame(m: MeshBuilder, n: CabNose, s: number): void {
  const slant = (y: number): number => ((3.37 - y) / 0.84) * 0.03;
  // both outlines point for point: corners in three steps, the long edges cut so that they follow the curve
  const outline = (a: number, b: number, y0: number, y1: number, r: number): Ring => {
    const out: Ring = [];
    const arc = (cx: number, cy: number, a0: number): void => { for (let i = 0; i <= 2; i++) { const t = ((a0 + i * 45) * Math.PI) / 180; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } };
    const run = (x0: number, x1: number, y: number): void => { for (let i = 1; i < 3; i++) out.push([x0 + ((x1 - x0) * i) / 3, y]); };
    arc(b - r, y0 + r, -90); arc(b - r, y1 - r, 0); run(b - r, a + r, y1); arc(a + r, y1 - r, 90); arc(a + r, y0 + r, 180); run(a + r, b - r, y0);
    return out.map(([u, v]): [number, number] => [s * (u + slant(v) * ((u - a) / (b - a))), v]);
  };
  const outer = outline(0.07, 1.22, 2.53, 3.37, 0.13), inner = outline(0.16, 1.14, 2.645, 3.25, 0.07);
  const inside: P3 = [n.s.e * (BODY - 1.2), 2.95, 0];
  const at = (q: [number, number], d: number): P3 => {
    const u = n.uAt(q[0], q[1]), p = n.at(u, q[1]).p, k = n.normal(u, q[1]);
    return [p[0] + k[0] * d, p[1] + k[1] * d, p[2] + k[2] * d];
  };
  const top = 0.024;
  const o0 = outer.map((q) => at(q, -0.004)), o1 = outer.map((q) => at(q, top)), i1 = inner.map((q) => at(q, top)), i0 = inner.map((q) => at(q, -0.004));
  const mid = at([s * 0.66, 2.95], 0.01);
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    quadOut(m, "frameSilver", o1[i]!, o1[j]!, i1[j]!, i1[i]!, inside);
    quadOut(m, "frameSilver", o0[i]!, o0[j]!, o1[j]!, o1[i]!, mid);
    // the reveal round the pane looks inward
    const nn = cross(sub(i1[j]!, i0[i]!), sub(i1[i]!, i0[j]!)), to = sub(mid, i0[i]!), k = nn[0] * to[0] + nn[1] * to[1] + nn[2] * to[2] < 0 ? -1 : 1;
    m.facets("gasket", [i0[i]!, i0[j]!, i1[j]!, i0[i]!, i1[j]!, i1[i]!], [nn[0] * k, nn[1] * k, nn[2] * k]);
  }
  const rivets: Pt[] = [];
  for (let i = 0; i < outer.length; i += 2) {
    const u = (outer[i]![0] + inner[i]![0]) / 2, v = (outer[i]![1] + inner[i]![1]) / 2, r = 0.011;
    rivets.push([u - r, v - r], [u + r, v - r], [u, v + r]);
  }
  n.decal("rivet", rivets, top + 0.004);
}

/** The red rim at the dome's foot: out of the skin, its shaded underside over the screens, interrupted by the headlamp. */
export const RIM = { out: 0.045, low: 3.49, high: 3.528, end: 4.8, lamp: 0.175 };
function rim(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, us: number[] = [];
  for (let i = 0; i <= 11; i++) us.push(0.35 + (i / 11) * 1.65);
  const [lo, hi] = [RIM.low, RIM.high];
  // a little lower across the face than along the sides
  const at = (q: readonly [P3, P3], y: number, d: number): P3 => [q[0][0] + q[1][0] * d, y - 0.022 * Math.min(1, Math.max(0, (Math.abs(q[0][0]) - 6.3) / 0.6)), q[0][2] + q[1][2] * d];
  for (const s of [-1, 1]) {
    // from beside the headlamp round the corner, then straight back along the cab's side
    const pts: Array<[P3, P3]> = [];
    const level = (u: number): [P3, P3] => { const f = n.normal(s * u, 3.3), k = Math.hypot(f[0], f[2]); return [n.at(s * u, GUTTER).p, [f[0] / k, 0, f[2] / k]]; };
    pts.push(level(Math.abs(n.uAt(RIM.lamp, GUTTER))));
    for (const u of us) if (u > Math.abs(n.uAt(RIM.lamp, GUTTER)) + 0.02) pts.push(level(u));
    pts.push([[e * RIM.end, GUTTER, -e * s * W], [0, 0, -e * s]]);
    const inner: P3 = [e * (BODY - 1.6), GUTTER, 0];
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!];
      quadOut(m, "rimRed", at(a, lo, RIM.out), at(b, lo, RIM.out), at(b, hi, RIM.out), at(a, hi, RIM.out), inner);
      m.facets("rimRed", [at(a, hi + 0.008, -0.03), at(b, hi + 0.008, -0.03), at(b, hi, RIM.out), at(a, hi + 0.008, -0.03), at(b, hi, RIM.out), at(a, hi, RIM.out)], [0, 1, 0]);
      m.facets("rimShade", [at(a, lo, -0.03), at(b, lo, -0.03), at(b, lo, RIM.out), at(a, lo, -0.03), at(b, lo, RIM.out), at(a, lo, RIM.out)], [0, -1, 0]);
    }
    for (const [q, to] of [[pts[0]!, [0, 0, e * s]], [pts[pts.length - 1]!, [-e, 0, 0]]] as ReadonlyArray<readonly [[P3, P3], P3]>)
      m.facets("rimRed", [at(q, lo, -0.03), at(q, lo, RIM.out), at(q, hi, RIM.out), at(q, lo, -0.03), at(q, hi, RIM.out), at(q, hi, -0.03)], [to[0], to[1], to[2]]);
  }
}

const LAMP_Z = 0.873, LAMP_Y = 1.756;
function lamps(m: MeshBuilder, e: number): void {
  m.scope("lamps", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right lamp" : "left lamp", () => {
        const disc = (r: number, n = 12) => ngon(n, r, Math.PI / n, s * LAMP_Z, LAMP_Y);
        // the housing stands out of the rounded corner, level
        m.scope("housing", () => m.sweep("blue", "x", disc(0.133), e * 6.9, disc(0.133), e * 7.172, false));
        boss(m, "lampRim", "x", disc(0.134), e * 7.17, e * 7.215);
        surfaceDecal(m, "lampHead", faceAt(e, 7.215), [e, 0, 0], [disc(0.098)], 0.005);
        // the red lamp, a small lens in the foot of the same housing
        surfaceDecal(m, "lampRed", faceAt(e, 7.215), [e, 0, 0], [ngon(8, 0.03, 0, s * LAMP_Z, LAMP_Y - 0.058)], 0.009);
      });
    m.scope("top lamp", () => {
      const Y = 3.615, disc = (r: number, y = Y) => ngon(14, r, Math.PI / 14, 0, y);
      // its housing tapers back into the dome
      m.sweep("roof", "x", disc(0.165), e * 7.13, disc(0.09, 3.7), e * 6.5, false);
      boss(m, "lampRim", "x", disc(0.172), e * 7.09, e * 7.205);
      const at = faceAt(e, 7.205), nn: Vec3 = [e, 0, 0];
      surfaceDecal(m, "rivet", at, nn, Array.from({ length: 8 }, (_, i): Ring => ngon(3, 0.016, 0, 0.146 * Math.cos(0.4 + (i * Math.PI) / 4), Y + 0.146 * Math.sin(0.4 + (i * Math.PI) / 4))), 0.003);
      surfaceDecal(m, "lampHead", at, nn, [disc(0.119)], 0.005);
    });
  });
}

function endFittings(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e;
  const off = (lat: number, y: number, d: number): P3 => {
    const f = n.frameAt(lat, y);
    return [f.p[0] + f.n[0] * d, f.p[1] + f.n[1] * d, f.p[2] + f.n[2] * d];
  };
  m.scope("screens", () => { for (const s of [1, -1]) m.scope(s * -e > 0 ? "right frame" : "left frame", () => screenFrame(m, n, s)); });
  m.scope("lines", () => lines(m, n));
  m.scope("rim", () => rim(m, n));
  lamps(m, e);
  m.scope("number plate", () => {
    block(m, "blue", ...(e > 0 ? [BODY - 0.05, 7.295] : [-7.295, -BODY + 0.05]) as [number, number], 1.47, 1.55, -0.2, 0.2);
    castPlate(m, faceAt(e, 7.3), [e, 0, 0], 0, 1.511, 0.69, 0.2, e > 0);
  });
  m.scope("knob", () => { boss(m, "white", "x", ngon(8, 0.018, 0, 0, 1.945), e * (BODY - 0.02), e * (BODY + 0.016)); n.decal("gasket", [[-0.01, 2.06], [0, 2.05], [0.01, 2.06], [-0.01, 2.06], [0.01, 2.06], [0, 2.07]], 0.004); });
  m.scope("handrail", () => {
    // across the end under the screens, bent in at both ends
    const lats = [-1.21, -1.0, -0.75, -0.4, 0, 0.4, 0.75, 1.0, 1.21];
    for (let i = 1; i < lats.length; i++) m.rod("rail", off(lats[i - 1]!, 2.395, 0.055), off(lats[i]!, 2.395, 0.055), 0.016, 4, false);
    for (const l of [-1.2, 0, 1.2]) m.rod("rail", off(l, 2.395, -0.015), off(l, 2.395, 0.066), 0.016, 4, l !== 0);
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      m.rod("gasket", off(s * 0.685, 3.3, 0.012), off(s * 0.685, 3.3, 0.06), 0.02, 4, false);
      m.rod("gasket", off(s * 0.685, 3.3, 0.048), off(s * 1.0, 3.14, 0.034), 0.009, 3);
      m.rod("gasket", off(s * 0.78, 3.215, 0.03), off(s * 1.13, 3.075, 0.022), 0.013, 3);
    }
  });
  m.scope("lower grip", () => {
    // the upright post on the beam, on the viewer's left
    const z = e * 1.18;
    m.rod("rail", [e * 7.14, 1.285, z], [e * 7.14, 1.99, z], 0.019, 5);
  });
  m.scope("whistle", () => {
    // a whistle on the dome's shoulder, on the viewer's left
    const z = e * 1.01, x = e * 6.59, ring = (r: number) => ngon(6, r, 0, x, z);
    m.loft("roofEdge", ring(0.026), 3.7, ring(0.03), 3.86, false); m.loft("roofEdge", ring(0.03), 3.86, ring(0.048), 3.875, false); m.prism("roofEdge", ring(0.048), 3.875, 4.0);
  });
}

// --- the sides -------------------------------------------------------------------------------

const X = BODY - JOIN;
/** The body between the ends: walls by their paint, and the roof. */
function middle(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "side right" : "side left", () => {
      for (const [i, [y0, y1, mat]] of BANDS.entries())
        m.scope(`band ${i + 1}`, () => m.facets(mat, [[-X, y0, s * W], [X, y0, s * W], [X, y1, s * W], [-X, y0, s * W], [X, y1, s * W], [-X, y1, s * W]], [0, 0, s]));
      m.scope("roof", () => {
        for (let i = 1; i + 1 < HALF.length; i++) {
          const [ya, wa] = HALF[i]!, [yb, wb] = HALF[i + 1]!;
          m.facets("roof", [[-X, ya, s * wa], [X, ya, s * wa], [X, yb, s * wb], [-X, ya, s * wa], [X, yb, s * wb], [-X, yb, s * wb]], [0, 1, s]);
        }
      });
      // between the cabs' red rims the roof sheet's own thin edge
      m.scope("roof edge", () => block(m, "roofEdge", -RIM.end + 0.002, RIM.end - 0.002, GUTTER - 0.01, GUTTER + 0.02, ...side(s, W - 0.02, W + 0.022)));
    });
  const t = HALF[HALF.length - 1]![1];
  m.scope("roof", () => m.facets("roof", [[-X, CROWN, -t], [X, CROWN, -t], [X, CROWN, t], [-X, CROWN, -t], [X, CROWN, t], [-X, CROWN, t]], [0, 1, 0]));
  m.scope("floor", () => m.facets("underframe", [[-X, FOOT, -W], [X, FOOT, -W], [X, FOOT, W], [-X, FOOT, -W], [X, FOOT, W], [-X, FOOT, W]], [0, -1, 0]));
  m.scope("roof joints", () => {
    for (const x of [-4.77, 4.77]) for (const s of [-1, 1]) for (let i = 1; i + 1 < HALF.length; i++) {
      const [ya, wa] = HALF[i]!, [yb, wb] = HALF[i + 1]!, l = Math.hypot(yb - ya, wb - wa), [ny, nz] = [((wa - wb) / l) * 0.003, ((yb - ya) / l) * 0.003];
      const a = (xx: number): P3 => [xx, ya + ny, s * (wa + nz)], b = (xx: number): P3 => [xx, yb + ny, s * (wb + nz)];
      m.facets("roofJoint", [a(x - 0.012), a(x + 0.012), b(x + 0.012), a(x - 0.012), b(x + 0.012), b(x - 0.012)], [0, 1, s]);
    }
  });
}

/** The portholes' middles along either side. */
export const PORTHOLES: readonly number[] = [-3.88, -2.29, -0.77, 0.77, 2.29, 3.88];
export const PORTHOLE_Y = 3.0;
/** The cab door and its window, from the middle toward the viewer's left end of a side. */
export const DOOR = [5.53, 6.23, 1.69, 3.465] as const;
export const DOOR_WINDOW = [5.645, 6.175, 2.58, 3.335] as const;
/** The cab window at the viewer's right end. */
export const CAB_WINDOW = [5.61, 6.08, 2.585, 3.38] as const;
/** The ladder under either, over the outer axle. */
export const LADDER = [5.485, 5.91, 0.53, 1.26] as const;

function sideOf(m: MeshBuilder, s: number, number: string): void {
  const at = wallAt(s, W), n: Vec3 = [0, 0, s];
  // t runs to the viewer's right on either side
  const span = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
  const seam = (y: number): string => `${BANDS.find(([a, b]) => y >= a && y < b)![2]}Seam`;
  // a line of the paint's own darker shade, cut where the paint changes
  const upright = (x: number, y0: number, y1: number, w = 0.012): void => { for (const [a, b] of BANDS) { const [lo, hi] = [Math.max(a, y0), Math.min(b, y1)]; if (hi > lo) surfaceDecal(m, seam((lo + hi) / 2), at, n, [rect(x - w / 2, lo, x + w / 2, hi)], 0.0085); } };
  const level = (y: number, x0: number, x1: number, w = 0.012): void => surfaceDecal(m, seam(y), at, n, [rect(x0, y - w / 2, x1, y + w / 2)], 0.009);
  m.scope("lines", () => {
    for (const y of [LOW, HIGH]) surfaceDecal(m, "redLine", at, n, [rect(-X, y - LINE, X, y + LINE)], 0.006);
    for (const [y0, y1] of STRIPES) surfaceDecal(m, "blue", at, n, [rect(-X, y0, X, y1)], 0.006);
  });
  m.scope("moulding", () => {
    // the band is a pressed moulding: two bright beads along it
    for (const y of [LOW + 0.03, HIGH - 0.032]) surfacePanel(m, "silverEdge", at, n, rect(-X, y - 0.011, X, y + 0.011), -0.002, 0.008);
  });
  m.scope("portholes", () => {
    const N = 16;
    for (const [i, t] of PORTHOLES.entries())
      m.scope(`porthole ${i + 1}`, () => {
        const x = s * t, hinged = i === PORTHOLES.length - 1;
        const r = hinged ? 0.41 : 0.398, ri = 0.333, d = hinged ? 0.03 : 0.02;
        const outer = ngon(N, r, 0, x, PORTHOLE_Y), inner = ngon(N, ri, 0, x, PORTHOLE_Y);
        m.scope("rim", () => {
          m.sweep("frameSilver", "z", outer, s * (W - 0.002), outer, s * (W + d), false);
          annulus(m, "frameSilver", at, n, outer, inner, d);
          surfaceDecal(m, "rivet", at, n, Array.from({ length: 8 }, (_, k): Ring => ngon(3, 0.014, 0, x + 0.365 * Math.cos(0.39 + k * (Math.PI / 4)), PORTHOLE_Y + 0.365 * Math.sin(0.39 + k * (Math.PI / 4)))), d + 0.003);
        });
        // the pane lies back in its rim
        m.scope("glass", () => surfaceDecal(m, "glass", at, n, [ngon(N, ri + 0.01, 0, x, PORTHOLE_Y)], 0.008));
      });
  });
  const win = (x0: number, x1: number, y0: number, y1: number): void => {
    surfaceDecal(m, "gasket", at, n, [roundRect(x0, x1, y0, y1, 0.07, 2)], 0.01);
    m.scope("glass", () => surfaceDecal(m, "glass", at, n, [roundRect(x0 + 0.022, x1 - 0.022, y0 + 0.022, y1 - 0.022, 0.055, 2)], 0.014));
  };
  const rails = (ts: readonly number[], y1: number): void => {
    for (const t of ts) {
      const x = s * t, z = s * (W + 0.055);
      m.rod("rail", [x, 1.59, z], [x, y1, z], 0.018, 5, false);
      for (const y of [1.59, y1]) m.rod("rail", [x, y, s * (W - 0.01)], [x, y, z + s * 0.018], 0.018, 4);
    }
  };
  const ladder = (t0: number, t1: number): void => {
    const [x0, x1] = span(t0, t1), [, , y0, y1] = LADDER;
    surfaceDecal(m, "slot", at, n, [[[x0, FOOT + 0.002], [x1, FOOT + 0.002], [x1, y1 - 0.05], [x1 - 0.05, y1], [x0 + 0.05, y1], [x0, y1 - 0.05]]], 0.004);
    for (const x of [x0, x1]) m.sweep("steel", "z", rect(x - 0.012, y0, x + 0.012, y1 - 0.04), s * (W + 0.006), rect(x - 0.012, y0, x + 0.012, y1 - 0.04), s * (W + 0.05));
    for (const y of [y0 + 0.01, 0.84, 1.1]) block(m, "worn", x0, x1, y - 0.013, y + 0.01, ...side(s, W - 0.1, W + 0.047));
  };
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      const ex = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      if (s !== e) {
        m.scope("door", () => {
          const [x0, x1] = ex(DOOR[0], DOOR[1]), [, , y0, y1] = DOOR;
          for (const x of [x0, x1]) upright(x, y0, y1, 0.014);
          level(y1, x0, x1, 0.014);
          m.scope("sill", () => block(m, "blue", x0, x1, y0 - 0.005, y0 + 0.028, ...side(s, W - 0.01, W + 0.03)));
          m.scope("window", () => win(...ex(DOOR_WINDOW[0], DOOR_WINDOW[1]), DOOR_WINDOW[2], DOOR_WINDOW[3]));
          m.scope("handle", () => { block(m, "rail", ...ex(6.09, 6.2), 2.375, 2.395, ...side(s, W, W + 0.035)); });
          const mid = (x0 + x1) / 2;
          m.scope("lettering", () => { surfaceDecal(m, "white", at, n, [...print("PRI ODSTAVENI", mid, 1.83, 0.036, s < 0), ...print("ZAJISTETE KLINEM", mid, 1.772, 0.036, s < 0)], 0.005); });
        });
        m.scope("handrails", () => rails([e * s * 5.48, e * s * 6.32], 3.13));
        m.scope("step", () => {
          // a step cut into the side: its opening to the viewer's right, a pressed lip round it
          const [a, b] = ex(5.51, 6.08);
          surfaceDecal(m, "blueSeam", at, n, [roundRect(a, b, 1.374, 1.53, 0.035, 1)], 0.005);
          surfaceDecal(m, "blue", at, n, [roundRect(a + 0.012, b - 0.012, 1.386, 1.518, 0.03, 1)], 0.0095);
          surfaceDecal(m, "slot", at, n, [roundRect(...ex(5.53, 5.9), 1.392, 1.512, 0.03, 1)], 0.014);
          block(m, "worn", ...ex(5.54, 5.89), 1.392, 1.408, ...side(s, W + 0.01, W + 0.024));
        });
        m.scope("maker's emblem", () => {
          const [x, y] = [-5.02 * s, 1.85];
          surfaceDecal(m, "gasket", at, n, [ngon(14, 0.088, 0, x, y)], 0.004);
          surfaceDecal(m, "white", at, n, [ngon(14, 0.08, 0, x, y)], 0.007);
          const tip = (k: number, r: number): [number, number] => [x + r * Math.cos(Math.PI / 2 + k * (Math.PI / 5)), y + r * Math.sin(Math.PI / 2 + k * (Math.PI / 5))];
          surfaceDecal(m, "starRed", at, n, [0, 2, 4, 6, 8].map((k): Ring => [[x, y], tip(k - 1, 0.026), tip(k, 0.066), tip(k + 1, 0.026)]), 0.01);
          // the letters round it, PLZEN over ZAVODY V.I.LENINA
          const marks: Ring[] = [];
          for (let k = 0; k < 20; k++) {
            const a = (k / 20) * 2 * Math.PI + 0.16;
            if (Math.abs(Math.sin(a) - 0.25) < 0.12) continue;
            const [u, v] = [Math.cos(a), Math.sin(a)], q = (r: number, w: number): [number, number] => [x + u * r - v * w, y + v * r + u * w];
            marks.push([q(0.098, -0.009), q(0.124, -0.009), q(0.124, 0.009), q(0.098, 0.009)]);
          }
          surfaceDecal(m, "white", at, n, marks, 0.004);
        });
        m.scope("weighed", () => surfaceDecal(m, "white", at, n, print("VAZENO PV 13.10.11", -3.66 * s, 1.235, 0.04, s < 0), 0.005));
      } else {
        m.scope("cab window", () => win(...ex(CAB_WINDOW[0], CAB_WINDOW[1]), CAB_WINDOW[2], CAB_WINDOW[3]));
        m.scope("sill", () => block(m, "blue", ...ex(5.475, 6.15), 1.745, 1.773, ...side(s, W - 0.01, W + 0.022)));
        m.scope("handrails", () => rails([e * s * 5.4, e * s * 6.27], 2.727));
        m.scope("lettering", () => {
          surfaceDecal(m, "white", at, n, print("CZ-CD 90 54 3", 3.25 * s, 1.24, 0.042, s < 0), 0.005);
          words(m, "white", at, n, number, 3.62 * s, 1.24, 0.05, 0.005, s < 0, 0.45);
          surfaceDecal(m, "white", at, n, print("DKV: OLOMOUC", 6.28 * s, 1.37, 0.045, s < 0), 0.005);
          const rows: Ring[] = [];
          // the brake weights' table: short words and figures
          for (let k = 0; k < 5; k++) { const y = 1.455 - k * 0.045; rows.push(rect(4.77 * s, y - 0.012, (k ? 4.84 : 4.92) * s, y + 0.012)); rows.push(rect(4.97 * s, y - 0.012, 5.04 * s, y + 0.012)); }
          surfaceDecal(m, "white", at, n, rows, 0.005);
        });
      }
      m.scope("ladder", () => ladder(e * s > 0 ? LADDER[0] : -LADDER[1], e * s > 0 ? LADDER[1] : -LADDER[0]));
      m.scope("jacking bracket", () => {
        const x = e * 4.085;
        block(m, "blue", x - 0.13, x - 0.05, FOOT + 0.004, 1.25, ...side(s, W - 0.01, W + 0.028));
        block(m, "blue", x + 0.05, x + 0.13, FOOT + 0.004, 1.25, ...side(s, W - 0.01, W + 0.028));
        surfaceDecal(m, "blueSeam", at, n, [rect(x - 0.05, FOOT + 0.01, x + 0.05, 1.22)], 0.004);
        m.sweep("blue", "x", ngon(6, 0.035, 0, s * (W + 0.02), 1.19), x - 0.06, ngon(6, 0.035, 0, s * (W + 0.02), 1.19), x + 0.06, false);
        m.scope("foot", () => m.sweep("blue", "z", [[x - 0.13, 0.79], [x + 0.13, 0.79], [x + 0.27, FOOT + 0.002], [x - 0.27, FOOT + 0.002]], s * 1.36, [[x - 0.13, 0.79], [x + 0.13, 0.79], [x + 0.27, FOOT + 0.002], [x - 0.27, FOOT + 0.002]], s * (W + 0.012)));
        surfaceDecal(m, "white", at, n, [rect(x - 0.05, 1.315, x + 0.05, 1.327), rect(x - 0.006, 1.275, x + 0.006, 1.315)], 0.005);
      });
    });
  m.scope("number plate", () => castPlate(m, at, n, 0, 1.9, 0.68, 0.23, s < 0));
  m.scope("lion shield", () => {
    const q = (k: number): Ring => [[-0.065 * k, 2.1 + 0.07 * k], [-0.065 * k, 2.1 - 0.02 * k], [0, 2.1 - 0.085 * k], [0.065 * k, 2.1 - 0.02 * k], [0.065 * k, 2.1 + 0.07 * k]];
    surfacePanel(m, "white", at, n, q(1), 0, 0.01);
    surfacePanel(m, "plateRed", at, n, q(0.8), 0, 0.014);
    surfaceDecal(m, "white", at, n, [[[-0.02, 2.05], [0.022, 2.06], [0.03, 2.115], [0.012, 2.145], [-0.022, 2.14], [-0.034, 2.1]]], 0.018);
  });
  m.scope("dimensions", () => { for (const [text, t] of [["W-GP", -0.45], ["8.17m", 0.0], ["15.60m", 0.45]] as const) surfaceDecal(m, "white", at, n, print(text, t * s, 1.35, 0.05, s < 0), 0.005); });
}

export function cd140Body(m: MeshBuilder): void {
  m.scope("shell", () => middle(m));
}
export function cd140Sides(m: MeshBuilder, number: string): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(m, s, number));
}
export function cd140End(m: MeshBuilder, e: 1 | -1): void {
  const f: SeriesCabFace = { ...face(), fittings: (mm, n) => endFittings(mm, n) };
  drawFaceOn(m, { face: f, bands: BANDS, roof: "roof" }, e, e * BODY, HALF.map(([y, z]) => [z, y] as const));
}
