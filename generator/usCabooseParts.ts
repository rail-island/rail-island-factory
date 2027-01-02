// Parts of the cupola cabooses (usCaboose.ts): flat painting on a side or an end
// (lettering, the two heralds, rivet rows), the roof shell with its eaves, and the
// two caboose trucks. Metres, +X forward, +Y up, +Z right.
// Measurements: assets/us-caboose/SOURCES.md.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil, extrude } from "./dieselParts.ts";

/** A point (u, v) of a flat marking, metres; its triangles are three points each. */
export type UV = [number, number];

/** A four-cornered face turned to look along n. */
export function face4(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  m.facets(mat, [a, b, c, a, c, d], n);
}

/** Flat triangles on the side z = s * z, u running to the viewer's right from x = xc. */
export function onSide(m: MeshBuilder, mat: string, tris: readonly UV[], s: number, z: number, xc: number): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => [xc + s * u, v, s * z]), [0, 0, s]);
}

/** Flat triangles on the end x = e * x, u running to the viewer's right from z = zc. */
export function onEnd(m: MeshBuilder, mat: string, tris: readonly UV[], e: number, x: number, zc: number): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => [e * x, v, zc - e * u]), [e, 0, 0]);
}

/** A rectangle as two triangles. */
export const rectUV = (u0: number, u1: number, v0: number, v1: number): UV[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]];

/** A convex ring as a fan. */
export function fanUV(ring: readonly UV[]): UV[] {
  const out: UV[] = [];
  for (let i = 1; i + 1 < ring.length; i++) out.push(ring[0]!, ring[i]!, ring[i + 1]!);
  return out;
}

/** A rounded rectangle as a convex ring, its corners `seg` facets each. */
export function roundUV(u0: number, u1: number, v0: number, v1: number, r: number, seg = 3): UV[] {
  const out: UV[] = [];
  const corners: Array<[number, number, number]> = [[u1 - r, v0 + r, -Math.PI / 2], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, Math.PI / 2], [u0 + r, v0 + r, Math.PI]];
  for (const [cu, cv, a0] of corners)
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2);
      out.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]);
    }
  return out;
}

/** A band of width t along a polyline, its joints mitred. */
export function ribbonUV(p: readonly UV[], t: number): UV[] {
  const L: UV[] = [], R: UV[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[Math.min(p.length - 1, i + 1)]!;
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const n1: UV = l1 > 1e-9 ? [-(b[1] - a[1]) / l1, (b[0] - a[0]) / l1] : [-(c[1] - b[1]) / l2, (c[0] - b[0]) / l2];
    const n2: UV = l2 > 1e-9 ? [-(c[1] - b[1]) / l2, (c[0] - b[0]) / l2] : n1;
    const k = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    const mu = ((n1[0] + n2[0]) / k) * (t / 2), mv = ((n1[1] + n2[1]) / k) * (t / 2);
    L.push([b[0] + mu, b[1] + mv]);
    R.push([b[0] - mu, b[1] - mv]);
  }
  const out: UV[] = [];
  for (let i = 0; i + 1 < p.length; i++) out.push(L[i]!, R[i]!, R[i + 1]!, L[i]!, R[i + 1]!, L[i + 1]!);
  return out;
}

// ---------------------------------------------------------------------------
// Lettering: strokes [weight, points] over a capital height of 1

/** `c`: a curve through the points, not a broken line. */
interface Stroke { t: number; p: ReadonlyArray<readonly [number, number]>; c?: boolean }
interface Glyph { w: number; s: readonly Stroke[] }

const S_LINE: ReadonlyArray<readonly [number, number]> = [[0.58, 0.72], [0.52, 0.87], [0.34, 0.91], [0.16, 0.84], [0.13, 0.68], [0.26, 0.56], [0.44, 0.47], [0.53, 0.32], [0.46, 0.15], [0.28, 0.09], [0.11, 0.15], [0.06, 0.3]];

/** The heavy serif letters of the cross herald's "Santa Fe". */
const HERALD: Record<string, Glyph> = {
  S: { w: 0.64, s: [{ t: 0.19, p: S_LINE, c: true }] },
  a: { w: 0.58, s: [{ t: 0.15, c: true, p: [[0.07, 0.49], [0.15, 0.61], [0.31, 0.64], [0.42, 0.52], [0.43, 0.3]] }, { t: 0.15, p: [[0.43, 0.32], [0.43, 0.07], [0.57, 0.06]] }, { t: 0.15, p: [[0.43, 0.4], [0.24, 0.37], [0.1, 0.25], [0.14, 0.1], [0.28, 0.08], [0.43, 0.2]], c: true }] },
  n: { w: 0.68, s: [{ t: 0.17, p: [[0.17, 0.02], [0.17, 0.68]] }, { t: 0.16, c: true, p: [[0.17, 0.46], [0.29, 0.6], [0.43, 0.61], [0.51, 0.47], [0.51, 0.25]] }, { t: 0.16, p: [[0.51, 0.27], [0.51, 0.02]] }, { t: 0.1, p: [[0.02, 0.05], [0.31, 0.05]] }, { t: 0.1, p: [[0.38, 0.05], [0.67, 0.05]] }, { t: 0.1, p: [[0.03, 0.63], [0.17, 0.63]] }] },
  t: { w: 0.46, s: [{ t: 0.17, p: [[0.2, 0.92], [0.2, 0.2], [0.28, 0.09], [0.43, 0.13]] }, { t: 0.11, p: [[0.02, 0.63], [0.42, 0.63]] }] },
  F: { w: 0.7, s: [{ t: 0.19, p: [[0.19, 0.02], [0.19, 0.98]] }, { t: 0.13, p: [[0.03, 0.92], [0.64, 0.92]] }, { t: 0.1, p: [[0.61, 0.95], [0.61, 0.68]] }, { t: 0.13, p: [[0.19, 0.5], [0.48, 0.5]] }, { t: 0.09, p: [[0.46, 0.64], [0.46, 0.36]] }, { t: 0.1, p: [[0.03, 0.06], [0.37, 0.06]] }] },
  e: { w: 0.58, s: [{ t: 0.1, p: [[0.1, 0.36], [0.55, 0.36]] }, { t: 0.15, c: true, p: [[0.49, 0.34], [0.46, 0.53], [0.33, 0.64], [0.19, 0.58], [0.1, 0.38], [0.14, 0.19], [0.28, 0.08], [0.42, 0.09], [0.52, 0.19]] }] },
  " ": { w: 0.2, s: [] },
};
/** The extended roman of the reporting mark and number. */
const ROMAN: Record<string, Glyph> = {
  A: { w: 0.94, s: [{ t: 0.1, p: [[0.13, 0.04], [0.45, 0.97]] }, { t: 0.2, p: [[0.44, 0.97], [0.79, 0.04]] }, { t: 0.08, p: [[0.24, 0.33], [0.66, 0.33]] }, { t: 0.08, p: [[0, 0.04], [0.28, 0.04]] }, { t: 0.08, p: [[0.6, 0.04], [0.94, 0.04]] }] },
  T: { w: 0.82, s: [{ t: 0.19, p: [[0.41, 0.02], [0.41, 0.95]] }, { t: 0.09, p: [[0.02, 0.95], [0.8, 0.95]] }, { t: 0.08, p: [[0.05, 0.98], [0.05, 0.72]] }, { t: 0.08, p: [[0.77, 0.98], [0.77, 0.72]] }, { t: 0.08, p: [[0.22, 0.04], [0.6, 0.04]] }] },
  S: { w: 0.64, s: [{ t: 0.16, p: S_LINE, c: true }] },
  F: { w: 0.72, s: [{ t: 0.19, p: [[0.2, 0.02], [0.2, 0.98]] }, { t: 0.09, p: [[0.04, 0.95], [0.69, 0.95]] }, { t: 0.08, p: [[0.67, 0.98], [0.67, 0.7]] }, { t: 0.09, p: [[0.2, 0.5], [0.5, 0.5]] }, { t: 0.08, p: [[0.49, 0.63], [0.49, 0.37]] }, { t: 0.08, p: [[0.04, 0.04], [0.38, 0.04]] }] },
  "4": { w: 0.68, s: [{ t: 0.17, p: [[0.46, 0.02], [0.46, 0.98]] }, { t: 0.1, p: [[0.44, 0.94], [0.05, 0.32], [0.66, 0.32]] }, { t: 0.08, p: [[0.3, 0.04], [0.62, 0.04]] }] },
  "5": { w: 0.64, s: [{ t: 0.13, p: [[0.57, 0.92], [0.17, 0.92]] }, { t: 0.1, p: [[0.17, 0.97], [0.12, 0.52], [0.3, 0.6]] }, { t: 0.16, p: [[0.2, 0.56], [0.4, 0.58], [0.53, 0.44], [0.53, 0.25], [0.4, 0.1], [0.22, 0.08], [0.07, 0.17]], c: true }] },
  "7": { w: 0.62, s: [{ t: 0.14, p: [[0.03, 0.91], [0.58, 0.91]] }, { t: 0.08, p: [[0.05, 0.96], [0.05, 0.72]] }, { t: 0.16, p: [[0.54, 0.9], [0.34, 0.5], [0.26, 0.02]] }] },
  "9": { w: 0.66, s: [{ t: 0.15, p: [[0.55, 0.66], [0.46, 0.85], [0.32, 0.92], [0.17, 0.86], [0.1, 0.7], [0.15, 0.53], [0.3, 0.46], [0.46, 0.52], [0.55, 0.66], [0.53, 0.42], [0.42, 0.2], [0.25, 0.08], [0.09, 0.1]], c: true }] },
};
/** Union Pacific's plain block letters. */
const BLOCK: Record<string, Glyph> = {
  U: { w: 0.78, s: [{ t: 0.17, p: [[0.1, 1], [0.1, 0.38]] }, { t: 0.17, p: [[0.68, 0.38], [0.68, 1]] }, { t: 0.17, c: true, p: [[0.1, 0.4], [0.17, 0.18], [0.39, 0.085], [0.61, 0.18], [0.68, 0.4]] }] },
  N: { w: 0.82, s: [{ t: 0.17, p: [[0.1, 0], [0.1, 1]] }, { t: 0.17, p: [[0.72, 0], [0.72, 1]] }, { t: 0.17, p: [[0.13, 0.9], [0.69, 0.1]] }] },
  I: { w: 0.22, s: [{ t: 0.17, p: [[0.11, 0], [0.11, 1]] }] },
  O: { w: 0.96, s: [{ t: 0.17, p: [[0.88, 0.5], [0.77, 0.79], [0.48, 0.915], [0.19, 0.79], [0.08, 0.5], [0.19, 0.21], [0.48, 0.085], [0.77, 0.21], [0.88, 0.5]], c: true }] },
  P: { w: 0.64, s: [{ t: 0.17, p: [[0.1, 0], [0.1, 1]] }, { t: 0.16, p: [[0.1, 0.92], [0.33, 0.92]] }, { t: 0.16, p: [[0.1, 0.5], [0.33, 0.5]] }, { t: 0.16, c: true, p: [[0.32, 0.92], [0.48, 0.87], [0.55, 0.71], [0.48, 0.55], [0.32, 0.5]] }] },
  A: { w: 0.84, s: [{ t: 0.17, p: [[0.09, 0], [0.42, 0.96], [0.75, 0]] }, { t: 0.14, p: [[0.2, 0.28], [0.64, 0.28]] }] },
  C: { w: 0.84, s: [{ t: 0.17, p: [[0.78, 0.78], [0.62, 0.89], [0.42, 0.9], [0.19, 0.77], [0.08, 0.5], [0.19, 0.23], [0.42, 0.1], [0.62, 0.11], [0.78, 0.22]], c: true }] },
  F: { w: 0.6, s: [{ t: 0.17, p: [[0.1, 0], [0.1, 1]] }, { t: 0.16, p: [[0.1, 0.92], [0.58, 0.92]] }, { t: 0.15, p: [[0.1, 0.52], [0.52, 0.52]] }] },
  "2": { w: 0.66, s: [{ t: 0.17, c: true, p: [[0.09, 0.7], [0.16, 0.86], [0.32, 0.915], [0.49, 0.85], [0.54, 0.68], [0.43, 0.46]] }, { t: 0.17, p: [[0.47, 0.52], [0.12, 0.08], [0.62, 0.08]] }] },
  "5": { w: 0.68, s: [{ t: 0.16, p: [[0.58, 0.92], [0.2, 0.92], [0.15, 0.54]] }, { t: 0.16, c: true, p: [[0.14, 0.53], [0.33, 0.6], [0.52, 0.51], [0.57, 0.33], [0.47, 0.15], [0.28, 0.08], [0.09, 0.18]] }] },
  "6": { w: 0.7, s: [{ t: 0.16, p: [[0.5, 0.93], [0.24, 0.62], [0.1, 0.32], [0.18, 0.14], [0.36, 0.08], [0.54, 0.15], [0.6, 0.32], [0.52, 0.49], [0.36, 0.55], [0.2, 0.47]], c: true }] },
  "7": { w: 0.64, s: [{ t: 0.17, p: [[0.04, 0.915], [0.55, 0.915], [0.22, 0]] }] },
  "8": { w: 0.7, s: [{ t: 0.16, p: [[0.35, 0.54], [0.17, 0.62], [0.14, 0.78], [0.25, 0.91], [0.45, 0.91], [0.56, 0.78], [0.53, 0.62], [0.35, 0.54], [0.14, 0.43], [0.09, 0.26], [0.2, 0.1], [0.35, 0.08], [0.5, 0.1], [0.61, 0.26], [0.56, 0.43], [0.35, 0.54]], c: true }] },
  " ": { w: 0.34, s: [] },
};
const FONTS: Record<string, Record<string, Glyph>> = { herald: HERALD, roman: ROMAN, block: BLOCK };

/** A curve through the points: each stretch halved by a Catmull-Rom spline. */
function smoothUV(p: readonly UV[]): UV[] {
  const out: UV[] = [p[0]!];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!;
    out.push([(9 * (b[0] + c[0]) - a[0] - d[0]) / 16, (9 * (b[1] + c[1]) - a[1] - d[1]) / 16], c);
  }
  return out;
}

/** A word centred on u = 0 from v0 up, h high, spread over `width`; `bold` widens every stroke (metres). */
export function wordUV(font: string, text: string, v0: number, h: number, width: number, gap = 0.12, bold = 0): UV[] {
  const glyphs = [...text].map((ch): Glyph => {
    const g = FONTS[font]![ch];
    if (!g) throw new Error(`no ${font} glyph for "${ch}"`);
    return g;
  });
  const total = glyphs.reduce((t, g) => t + g.w, 0) + gap * (glyphs.length - 1);
  const k = width / total;
  const out: UV[] = [];
  let u = -width / 2;
  for (const g of glyphs) {
    for (const st of g.s) {
      const at = u;
      const line = st.p.map(([a, b]): UV => [at + a * k, v0 + b * h]);
      out.push(...ribbonUV(st.c ? smoothUV(line) : line, st.t * h + bold));
    }
    u += (g.w + gap) * k;
  }
  return out;
}

// ---------------------------------------------------------------------------
// The two heralds

/** The Santa Fe cross in its ring, centred at v = vc: the yellow field (the quadrants left open). */
export function crossHerald(vc: number, r: number): UV[] {
  const N = 40, ri = r * 0.825, h = r * 0.295;
  const out: UV[] = [];
  const at = (q: number, i: number): UV => [q * Math.cos((2 * Math.PI * i) / N), vc + q * Math.sin((2 * Math.PI * i) / N)];
  for (let i = 0; i < N; i++) out.push(at(ri, i), at(r, i), at(r, i + 1), at(ri, i), at(r, i + 1), at(ri, i + 1));
  const reach = r * 0.84;
  out.push(...rectUV(-h, h, vc - reach, vc + reach), ...rectUV(-reach, -h, vc - h, vc + h), ...rectUV(h, reach, vc - h, vc + h));
  return out;
}

/** The Union Pacific shield's half width by height, both over its height of 1. */
const SHIELD: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.05, 0.13], [0.13, 0.27], [0.26, 0.37], [0.45, 0.41], [0.64, 0.375], [0.8, 0.43], [0.95, 0.35], [1, 0.33]];
function shieldHalf(v: number): number {
  for (let i = 1; i < SHIELD.length; i++) {
    const a = SHIELD[i - 1]!, b = SHIELD[i]!;
    if (v <= b[0]) return a[1] + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0]);
  }
  return SHIELD[SHIELD.length - 1]![1];
}
/** The shield between heights a and b, drawn in by `inset`. */
function shieldRows(v0: number, h: number, a: number, b: number, inset: number): UV[] {
  const levels = [a, ...SHIELD.map(([v]) => v).filter((v) => v > a + 1e-6 && v < b - 1e-6), b];
  const out: UV[] = [];
  for (let i = 0; i + 1 < levels.length; i++) {
    const p = levels[i]!, q = levels[i + 1]!;
    const wp = Math.max(0, shieldHalf(p) * h - inset), wq = Math.max(0, shieldHalf(q) * h - inset);
    out.push([-wp, v0 + p * h], [wp, v0 + p * h], [wq, v0 + q * h], [-wp, v0 + p * h], [wq, v0 + q * h], [-wq, v0 + q * h]);
  }
  return out;
}
export interface ShieldArt { white: UV[]; blue: UV[]; red: UV[]; text: UV[] }
/** The shield from v0 up, h high: its white field, the blue chief, the red pales and the railroad's name. */
export function shieldHerald(v0: number, h: number): ShieldArt {
  const red: UV[] = [];
  const pitch = (0.41 * 2 * h) / 13;
  // the lowest height where the shield is at least |u| wide (its foot widens upward)
  const foot = (u: number): number => {
    let v = 0;
    while (v < 0.45 && shieldHalf(v) * h - 0.02 < Math.abs(u)) v += 0.005;
    return v0 + v * h;
  };
  for (let i = -6; i <= 6; i += 2) {
    const a = (i - 0.5) * pitch, b = (i + 0.5) * pitch, top = v0 + 0.53 * h;
    if (i === 0) red.push([a, foot(a)], [0, foot(0)], [0, top], [a, foot(a)], [0, top], [a, top], [0, foot(0)], [b, foot(b)], [b, top], [0, foot(0)], [b, top], [0, top]);
    else red.push([a, foot(a)], [b, foot(b)], [b, top], [a, foot(a)], [b, top], [a, top]);
  }
  return {
    white: shieldRows(v0, h, 0, 1, 0), blue: shieldRows(v0, h, 0.56, 0.965, 0.018), red,
    text: [...wordUV("block", "UNION", v0 + 0.78 * h, 0.105 * h, 0.5 * h), ...wordUV("block", "PACIFIC", v0 + 0.625 * h, 0.105 * h, 0.62 * h)],
  };
}

/** A rivet on the side s at (x, y): a low pyramid. */
export function rivet(m: MeshBuilder, mat: string, x: number, y: number, s: number, z: number, r = 0.013): void {
  const tip: Vec3 = [x, y, s * (z + 0.009)];
  const ring: Vec3[] = [[x - r, y, s * z], [x, y - r, s * z], [x + r, y, s * z], [x, y + r, s * z]];
  for (let i = 0; i < 4; i++) {
    const a = ring[i]!, b = ring[(i + 1) % 4]!;
    m.facets(mat, [a, b, tip], [(a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y, s * r]);
  }
}

/** A bent pipe: rods from point to point. */
export function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 6): void {
  for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, r, n, i === 0 || i + 2 === pts.length);
}

/** The coupler on end e: its shank, the guard arm and the knuckle closing on `face`, the uncoupling rod on the end beam. */
export function cabooseCoupler(m: MeshBuilder, e: number, sill: number, face: number, y: number): void {
  const piece = (pts: ReadonlyArray<readonly [number, number]>, y0: number, y1: number): void => {
    // listed from the shank round by the jaw, which a prism wants the other way round
    const ring = pts.map(([d, z]): [number, number] => [e * (sill + d), e * z]).reverse();
    m.prism("knuckle", ring, y0, y1);
    m.cap("knuckle", ring, y0, false);
  };
  const f = face - sill;
  piece([[-0.2, -0.1], [0.2, -0.1], [0.2, 0.1], [-0.2, 0.1]], y - 0.095, y + 0.085);
  piece([[0.16, -0.1], [0.28, -0.19], [f - 0.02, -0.19], [f - 0.02, -0.12], [0.33, -0.01], [0.16, -0.01]], y - 0.17, y + 0.14);
  // the knuckle: its hub, and its nose reaching forward
  piece([[0.16, -0.012], [0.33, -0.012], [0.37, 0.05], [0.37, 0.175], [0.24, 0.13]], y - 0.14, y + 0.115);
  piece([[0.34, 0.05], [f, 0.05], [f, 0.13], [0.39, 0.18], [0.34, 0.16]], y - 0.135, y + 0.11);
  const x = e * (sill + 0.045);
  pipe(m, "spring", [[x, 0.72, e * 1.3], [x, 0.84, e * 1.2], [x, 0.84, e * 0.3], [e * (sill + 0.2), y + 0.12, e * 0.08]], 0.014, 5);
}

// ---------------------------------------------------------------------------
// The roofs: an arched or gabled sheet across the car with its eaves

export interface RoofShell {
  /** The sheet's height at z, z at the eaves, and the break lines between them. */
  y: (z: number) => number; half: number; breaks: readonly number[];
  x0: number; x1: number;
  /** The walls under it: the side walls' z and the end walls' x; an end at the sheet's own x is open against another wall. */
  wall: number; wall0: number; wall1: number;
  /** The depth of the fascia along the sides and across the ends. */
  sideDrop: number; endDrop: number;
  /** The overhanging ends are a canopy open from below: a sheet with a dropped rim, `rim` thick. */
  rim?: number;
  mat: string; edge: string; under: string;
}

export function roofShell(m: MeshBuilder, r: RoofShell): void {
  const zs = r.breaks;
  for (let i = 0; i + 1 < zs.length; i++) {
    const a = zs[i]!, b = zs[i + 1]!, ya = r.y(a), yb = r.y(b);
    face4(m, r.mat, [r.x0, ya, a], [r.x0, yb, b], [r.x1, yb, b], [r.x1, ya, a], [0, 1, 0]);
  }
  const eave = r.y(r.half), low = eave - r.sideDrop;
  for (const s of [-1, 1]) {
    const z = s * r.half, w = s * r.wall;
    face4(m, r.edge, [r.x0, low, z], [r.x1, low, z], [r.x1, eave, z], [r.x0, eave, z], [0, 0, s]);
    face4(m, r.under, [r.x0, low, w], [r.x1, low, w], [r.x1, low, z], [r.x0, low, z], [0, -1, 0]);
  }
  for (const e of [-1, 1]) {
    const x = e < 0 ? r.x0 : r.x1, w = e < 0 ? r.wall0 : r.wall1;
    // where the sheet ends against a wall only the eaves' boxes need closing
    if (Math.abs(x - w) < 1e-6) {
      for (const s of [-1, 1]) face4(m, r.edge, [x, low, s * r.wall], [x, low, s * r.half], [x, eave, s * r.half], [x, r.y(r.wall), s * r.wall], [e, 0, 0]);
      continue;
    }
    for (let i = 0; i + 1 < zs.length; i++) {
      const a = zs[i]!, b = zs[i + 1]!, ya = r.y(a), yb = r.y(b), d = r.endDrop;
      face4(m, r.edge, [x, ya - d, a], [x, yb - d, b], [x, yb, b], [x, ya, a], [e, 0, 0]);
      if (r.rim !== undefined) {
        const xi = x - e * r.rim;
        face4(m, r.under, [x, ya - d, a], [x, yb - d, b], [xi, yb - d, b], [xi, ya - d, a], [0, -1, 0]);
        face4(m, r.under, [xi, ya - d, a], [xi, yb - d, b], [xi, yb - 0.04, b], [xi, ya - 0.04, a], [-e, 0, 0]);
        face4(m, r.under, [xi, ya - 0.04, a], [xi, yb - 0.04, b], [w, yb - 0.04, b], [w, ya - 0.04, a], [0, -1, 0]);
      } else face4(m, r.under, [x, ya - d, a], [x, yb - d, b], [w, yb - d, b], [w, ya - d, a], [0, -1, 0]);
    }
    for (const s of [-1, 1]) {
      // the side fascia's own end below the end fascia, and its inner face over the platform
      if (r.sideDrop > r.endDrop + 1e-6) face4(m, r.edge, [x, low, s * r.wall], [x, low, s * r.half], [x, eave - r.endDrop, s * r.half], [x, r.y(r.wall) - r.endDrop, s * r.wall], [e, 0, 0]);
      if (r.rim !== undefined) {
        const zi = s * r.wall, xi = x - e * r.rim;
        face4(m, r.under, [xi, low, zi], [w, low, zi], [w, r.y(r.wall) - 0.04, zi], [xi, r.y(r.wall) - 0.04, zi], [0, 0, -s]);
      }
    }
  }
}

/** A wall across the car on x = e * x between the heights lo(z) and hi(z), over the break lines zs. */
export function endWall(m: MeshBuilder, mat: string, e: number, x: number, zs: readonly number[], lo: (z: number) => number, hi: (z: number) => number): void {
  for (let i = 0; i + 1 < zs.length; i++) {
    const a = zs[i]!, b = zs[i + 1]!;
    face4(m, mat, [e * x, lo(a), a], [e * x, lo(b), b], [e * x, hi(b), b], [e * x, hi(a), a], [e, 0, 0]);
  }
}

// ---------------------------------------------------------------------------
// The caboose trucks: 33 in wheels on a 5 ft 6 in wheelbase

const WHEEL_R = 0.419, TRUCK_A = 0.838;

/** Wheelsets with a flat under each tread; `friction` marks the journal boxes with lids. */
function wheelsets(m: MeshBuilder, xc: number, lid: string): number {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N);
  for (const k of [-1, 1])
    m.scope("wheelset", () => {
      const x = xc + k * TRUCK_A, axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -0.95, axle, 0.95);
      for (const s of [-1, 1]) {
        extrude(m, "wheel", "z", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        extrude(m, "bogie", "z", ngon(16, WHEEL_R * 0.8, 0, x, ay), side(s, 0.8, 0.815));
      }
    });
  m.scope("journals", () => {
    for (const k of [-1, 1]) for (const s of [-1, 1]) {
      const x = xc + k * TRUCK_A;
      block(m, "bogie", x - 0.13, x + 0.13, ay - 0.15, ay + 0.14, ...side(s, 0.9, 1.11));
      const box: Array<[number, number]> = [[x - 0.085, ay - 0.06], [x - 0.04, ay - 0.13], [x + 0.04, ay - 0.13], [x + 0.085, ay - 0.06], [x + 0.085, ay + 0.1], [x - 0.085, ay + 0.1]];
      extrude(m, lid, "z", box, side(s, 1.11, 1.145));
    }
  });
  return ay;
}

/** A plate in the side frame's plane: convex (u, y) outline, u from the truck's centre toward the end k. */
function framePiece(m: MeshBuilder, xc: number, k: number, pts: ReadonlyArray<readonly [number, number]>, z: [number, number], mat = "bogie"): void {
  const q = pts.map(([u, y]): [number, number] => [xc + k * u, y]);
  extrude(m, mat, "z", k > 0 ? q : q.reverse(), z);
}

/** Santa Fe's cast side frames: the open triangles each side of the window, a pack of leaf springs in it. */
export function leafTruck(m: MeshBuilder, xc: number, lid: string): void {
  const a = TRUCK_A, ay = wheelsets(m, xc, lid);
  m.scope("side frames", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.95, 1.08);
      for (const k of [-1, 1]) {
        // the lobe over the journal, the level top chord, the raked tension member, the column beside the window
        framePiece(m, xc, k, [[a - 0.24, ay + 0.14], [a + 0.16, ay + 0.14], [a + 0.19, ay + 0.2], [a + 0.1, ay + 0.28], [a - 0.24, ay + 0.28]], z);
        framePiece(m, xc, k, [[0.2, 0.62], [a - 0.24, ay + 0.19], [a - 0.24, ay + 0.28], [0.2, 0.71]], z);
        framePiece(m, xc, k, [[0.2, 0.15], [0.26, 0.15], [a - 0.14, ay + 0.02], [a - 0.14, ay + 0.14], [a - 0.24, ay + 0.19], [0.2, 0.27]], z);
        framePiece(m, xc, k, [[0.2, 0.27], [0.3, 0.3], [0.3, 0.62], [0.2, 0.62]], z);
        framePiece(m, xc, k, [[a + 0.13, ay - 0.1], [a + 0.18, ay - 0.06], [a + 0.18, ay + 0.14], [a + 0.13, ay + 0.14]], z);
      }
      block(m, "bogie", xc - 0.2, xc + 0.2, 0.15, 0.25, ...z);
      block(m, "bogie", xc - 0.2, xc + 0.2, 0.62, 0.71, ...z);
      // the elliptic springs across the window, their leaves stepped
      m.scope("leaf springs", () => {
        for (let i = 0; i < 4; i++) {
          const w = 0.17 - i * 0.03, d = 0.022;
          block(m, "spring", xc - w, xc + w, 0.36 - (i + 1) * d, 0.358 - i * d, ...side(s, 0.93, 1.06));
          block(m, "spring", xc - w, xc + w, 0.38 + i * d, 0.378 + (i + 1) * d, ...side(s, 0.93, 1.06));
        }
      });
    }
  });
  m.scope("bolster", () => block(m, "bogie", xc - 0.16, xc + 0.16, 0.48, 0.7, -1.05, 1.05));
  brakes(m, xc);
}

/** Union Pacific's truck: side frames dropped between the wheels to a low beam, a pair of coil springs on it under the bolster, swing hangers and a tie rod. */
export function coilTruck(m: MeshBuilder, xc: number): void {
  const a = TRUCK_A, ay = wheelsets(m, xc, "spring");
  m.scope("side frames", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.95, 1.08);
      for (const k of [-1, 1]) {
        framePiece(m, xc, k, [[a - 0.25, ay + 0.14], [a + 0.15, ay + 0.14], [a + 0.15, ay + 0.24], [a + 0.08, ay + 0.3], [a - 0.25, ay + 0.3]], z);
        framePiece(m, xc, k, [[0.47, 0.4], [0.57, 0.4], [a - 0.16, ay + 0.14], [a - 0.25, ay + 0.3], [0.52, 0.66]], z);
        framePiece(m, xc, k, [[0.43, 0.15], [0.52, 0.2], [0.57, 0.28], [0.57, 0.4], [0.47, 0.4], [0.43, 0.3]], z);
        // the swing hanger
        m.rod("spring", [xc + k * 0.39, 0.24, s * 1.1], [xc + k * 0.36, 0.72, s * 1.1], 0.018, 6);
      }
      block(m, "bogie", xc - 0.43, xc + 0.43, 0.15, 0.27, ...z);
      m.scope("springs", () => { for (const k of [-1, 1]) coil(m, "spring", xc + k * 0.17, s * 1.02, 0.27, 0.56, 0.085, 3, 7); });
      m.rod("spring", [xc - 0.38, 0.5, s * 1.13], [xc + 0.38, 0.5, s * 1.13], 0.022, 6);
      block(m, "bogie", xc - 0.34, xc + 0.34, 0.56, 0.72, ...side(s, 0.93, 1.09));
    }
  });
  m.scope("bolster", () => block(m, "bogie", xc - 0.2, xc + 0.2, 0.5, 0.7, -0.93, 0.93));
  brakes(m, xc);
}

function brakes(m: MeshBuilder, xc: number): void {
  m.scope("brake beams", () => { for (const d of [-1, 1]) block(m, "bogie", xc + d * 0.37 - 0.04, xc + d * 0.37 + 0.04, 0.32, 0.44, -0.82, 0.82); });
}
