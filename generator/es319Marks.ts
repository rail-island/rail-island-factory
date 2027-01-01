// The Renfe 319's lettering (es319.ts), placed by the cameras of es319Body.ts:
// - the big number: on 319.254 "319" 1.29 m high from -2.62 m and ".254" half as high behind it (to
//   1.69 m); on 319.310 "319.3", every digit 1.36 m high, from -2.05 to 1.75 m; the small running
//   number under it near the middle;
// - Renfe's mark of the 1970s: a disc 0.52 - 0.55 m across broken by a slanted double arrow - two
//   segments joined by a thin bar, and the two small triangles behind the arrows' barbs. The arrow
//   itself is the cab's yellow on 319.310 and white on 319.254;
// - the running number 0.15 m high and 1.07 m long under the face's grab rail.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { onEnd, onSide, surfaceDecal, type ShellSpec } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import type { BodyStyle } from "./es319Body.ts";

type Pt = readonly [number, number];

/** An arc of an ellipse about (cu, cv), angles in quarter turns. */
function arc(cu: number, cv: number, ru: number, rv: number, q0: number, q1: number, n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((q0 + ((q1 - q0) * i) / n) * Math.PI) / 2;
    out.push([cu + ru * Math.cos(a), cv + rv * Math.sin(a)]);
  }
  return out;
}

/** The digits' centre lines in a unit box, round where the painted ones are. */
const NINE: readonly Pt[][] = [[...arc(0.5, 0.69, 0.5, 0.31, 0, 4, 18)], [[1, 0.69], [1, 0.4], ...arc(0.52, 0.36, 0.48, 0.36, 0, -1.85, 10)]];
const DIGITS: Record<string, readonly Pt[][]> = {
    d2: [[...arc(0.5, 0.7, 0.47, 0.3, 2, -0.55, 12), [0.14, 0.13], [0.04, 0.0]], [[0.0, 0], [1.0, 0]]],
  d3: [[...arc(0.48, 0.745, 0.44, 0.255, 1.9, -0.95, 14), [0.36, 0.525]], [[0.36, 0.525], ...arc(0.48, 0.265, 0.52, 0.265, 0.98, -1.92, 15)]],
  d4: [[[0.74, -0.055], [0.74, 1.0], [0.0, 0.29], [1.08, 0.29]]],
  d5: [[[0.94, 1], [0.2, 1], [0.08, 0.5]], [[0.08, 0.5], ...arc(0.48, 0.32, 0.52, 0.32, 1.25, -1.8, 11)]],
  d9: NINE,
};

/** One digit in the box from (u0, v0), as mitred strokes t wide; a line ending where it began is closed. */
function digit(ch: string, u0: number, v0: number, w: number, h: number, t: number): Ring[] {
  const out: Ring[] = [];
  if (ch === "1") {
    // a flat flag running up into the stem
    const s = u0 + w - t, f = v0 + h * 0.7;
    return [[[s, v0], [u0 + w, v0], [u0 + w, v0 + h], [s, v0 + h]], [[u0, f], [s, f], [s, f + t * 0.66], [u0, f + t * 0.66]], [[s - t * 0.55, f + t * 0.66], [s, f + t * 0.66], [s, v0 + h], [s - t * 0.08, v0 + h]]];
  }
  for (const line of DIGITS[`d${ch}`] ?? []) {
    const pts = line.map(([a, b]): Pt => [u0 + t / 2 + a * (w - t), v0 + t / 2 + b * (h - t)]);
    const k = pts.length, closed = Math.hypot(pts[0]![0] - pts[k - 1]![0], pts[0]![1] - pts[k - 1]![1]) < 1e-6;
    const normal = (i: number): Pt => {
      const a = pts[i]!, b = pts[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    };
    const edge: Pt[] = pts.map((_, i): Pt => {
      const before = i > 0 ? normal(i - 1) : closed ? normal(k - 2) : normal(0);
      const after = i < k - 1 ? normal(i) : closed ? normal(0) : normal(k - 2);
      const su = before[0] + after[0], sv = before[1] + after[1], f = t / Math.max(0.6, su * su + sv * sv);
      return [su * f, sv * f];
    });
    for (let i = 1; i < k; i++) {
      const a = pts[i - 1]!, b = pts[i]!, p = edge[i - 1]!, q = edge[i]!;
      out.push([[a[0] - p[0], a[1] - p[1]], [b[0] - q[0], b[1] - q[1]], [b[0] + q[0], b[1] + q[1]], [a[0] + p[0], a[1] + p[1]]]);
    }
  }
  return out;
}
const dot = (u: number, v: number, s: number): Ring => [[u, v], [u + s, v], [u + s, v + s], [u, v + s]];

/** Reader-space outlines (u to the reader's right) on one side about x = cx. */
function laySide(m: MeshBuilder, sp: ShellSpec, sd: number, mat: string, polys: readonly Ring[], d: number, cx: number): void {
  surfaceDecal(m, mat, onSide(sp, sd), [0, 0, sd], polys.map((q): Ring => q.map(([u, v]): [number, number] => [cx + sd * u, v])), d);
}
function layEnd(m: MeshBuilder, sp: ShellSpec, e: number, mat: string, polys: readonly Ring[], d: number): void {
  const n: Vec3 = [e, 0, 0];
  surfaceDecal(m, mat, onEnd(sp, e), n, polys.map((q): Ring => q.map(([u, v]): [number, number] => [-e * u, v])), d);
}
/** A word centred on u = cu as outlines. */
function word(text: string, cu: number, v: number, h: number, style: LetterStyle): Ring[] {
  const pts = letters(text, cu - wordWidth(text, h, style) / 2, v, h, false, style);
  const out: Ring[] = [];
  for (let i = 0; i + 2 < pts.length; i += 3) out.push([[pts[i]![0], pts[i]![1]], [pts[i + 1]![0], pts[i + 1]![1]], [pts[i + 2]![0], pts[i + 2]![1]]]);
  return out;
}

/** Renfe's mark of radius r: what is blue of the disc. */
function mark(cu: number, cv: number, r: number): Ring[] {
  const a = Math.acos(-0.37) / (Math.PI / 2);
  const segment: Pt[] = [...arc(0, 0, 1, 1, a, -0.045, 10), [0.624, -0.07]];
  const triangle: Pt[] = [[-0.907, 0.44], [-0.53, 0.44], [-0.744, 0.69]];
  const out: Ring[] = [];
  for (const q of [segment, triangle]) for (const s of [1, -1]) out.push(q.map(([x, y]): [number, number] => [cu + s * x * r, cv + s * y * r]));
  out.push([[cu - 0.624 * r, cv + 0.07 * r], [cu - 0.49 * r, cv - 0.07 * r], [cu + 0.624 * r, cv - 0.07 * r], [cu + 0.49 * r, cv + 0.07 * r]]);
  return out;
}
/** The full disc under it, for a white arrow. */
const disc = (cu: number, cv: number, r: number): Ring => arc(cu, cv, r, r, 0, 3.8, 19).map(([x, y]): [number, number] => [x, y]);

function faces(m: MeshBuilder, sp: ShellSpec, st: BodyStyle, white: boolean): void {
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front face" : "rear face", () => {
      if (white) layEnd(m, sp, e, "white", [disc(0.03, 2.285, 0.28)], 0.003);
      layEnd(m, sp, e, "logoBlue", mark(0.03, 2.285, white ? 0.285 : 0.28), 0.006);
      layEnd(m, sp, e, "ink", word(st.number, 0, 2.7, 0.155, { width: 0.94, weight: 0.17, gap: 0.17 }), 0.006);
    });
}

/** The mark with RENFE under it on a cab side. */
function cabMark(m: MeshBuilder, sp: ShellSpec, sd: number, e: number, white: boolean): void {
  const cx = e * 8.49;
  if (white) laySide(m, sp, sd, "white", [disc(0, 2.43, 0.255)], 0.005, cx);
  laySide(m, sp, sd, "logoBlue", mark(0, 2.43, 0.26), 0.008, cx);
  laySide(m, sp, sd, "cabWord", word("RENFE", 0, 1.94, 0.155, { width: 0.62, weight: 0.17, gap: 0.16 }), 0.006, cx);
}

/** 319.254's: white numerals, the mark at the -x cab, Renfe Mercancias' pictogram at the +x cab. */
export function mercanciasMarks(m: MeshBuilder, sp: ShellSpec, st: BodyStyle): void {
  faces(m, sp, st, true);
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right side" : "left side", () => {
      // the class starts at the reader's left on either side
      const cx = -0.47, h = 1.28, v = 2.15, t = 0.235;
      const big: Ring[] = [...digit("3", -2.15, v, 0.96, h, t), ...digit("1", -1.17, v, 0.52, h, t), ...digit("9", -0.5, v, 0.95, h, t), dot(0.5, v, 0.2)];
      "254".split("").forEach((ch, i) => big.push(...digit(ch, 0.78 + i * 0.48, v, 0.43, 0.63, 0.12)));
      laySide(m, sp, sd, "numeral", big, 0.008, cx);
      laySide(m, sp, sd, "numeral", word(st.number, 0.38, 1.88, 0.16, { width: 0.82, weight: 0.18, gap: 0.16 }), 0.006, cx);
      laySide(m, sp, sd, "numeral", [[[-0.95, 1.93], [-0.6, 1.93], [-0.6, 1.945], [-0.95, 1.945]], [[-0.95, 2.01], [-0.6, 2.01], [-0.6, 2.025], [-0.95, 2.025]], [[1.12, 1.92], [1.34, 1.92], [1.34, 2.03], [1.12, 2.03]]], 0.006, cx);
      cabMark(m, sp, sd, -1, true);
      const px = 8.43;
      laySide(m, sp, sd, "white", [[[-0.17, 2.3], [0.17, 2.3], [0.17, 2.36], [-0.17, 2.36]], [[-0.17, 2.36], [-0.14, 2.36], [-0.14, 2.44], [-0.17, 2.44]], [[0.14, 2.36], [0.17, 2.36], [0.17, 2.44], [0.14, 2.44]]], 0.006, px);
      laySide(m, sp, sd, "mGreen", [[[-0.13, 2.36], [0.13, 2.36], [0.13, 2.68], [-0.13, 2.68]]], 0.006, px);
      laySide(m, sp, sd, "mPale", [[[-0.13, 2.5], [-0.02, 2.575], [-0.02, 2.61], [-0.13, 2.535]], [[-0.02, 2.575], [0.13, 2.46], [0.13, 2.495], [-0.02, 2.61]], [[-0.13, 2.36], [0.13, 2.36], [0.13, 2.39], [-0.13, 2.39]]], 0.009, px);
      for (const [text, y] of [["RENFE", 2.215], ["MERCANCIAS", 2.135]] as const) laySide(m, sp, sd, "white", word(text, 0, y, 0.055, { width: 0.6, weight: 0.16, gap: 0.14 }), 0.006, px);
    });
}

/** 319.310's: yellow "319.3" over the ribs, the white running number, the mark on every cab side. */
export function estrellaMarks(m: MeshBuilder, sp: ShellSpec, st: BodyStyle): void {
  faces(m, sp, st, false);
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right side" : "left side", () => {
      const cx = -0.14, h = 1.36, v = 2.14, t = 0.225;
      const big: Ring[] = [...digit("3", -1.9, v, 0.93, h, t), ...digit("1", -0.93, v, 0.53, h, t), ...digit("9", -0.3, v, 0.94, h, t), dot(0.72, v, 0.22), ...digit("3", 1.0, v, 0.9, h, t)];
      laySide(m, sp, sd, "numeral", big, 0.027, cx);
      laySide(m, sp, sd, "white", word(st.number, 0.2, 1.885, 0.14, { width: 0.92, weight: 0.17, gap: 0.16 }), 0.006, cx);
      laySide(m, sp, sd, "white", [[[-0.75, 1.9], [-0.45, 1.9], [-0.45, 1.915], [-0.75, 1.915]], [[-0.75, 1.985], [-0.45, 1.985], [-0.45, 2.0], [-0.75, 2.0]], [[0.9, 1.9], [0.98, 1.955], [0.9, 2.01], [0.82, 1.955]], [[1.15, 1.9], [1.33, 1.9], [1.33, 2.0], [1.15, 2.0]]], 0.006, cx);
      for (const e of [-1, 1]) cabMark(m, sp, sd, e, false);
    });
}
