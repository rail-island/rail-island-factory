// The Regio 2N's cars behind the cab (frRegio2nNose.ts), from the same photographs
// (assets/sncf-regio2n/SOURCES.md): the paint of the sides and the roof, one layer cut along its
// outlines and running on round the shoulder; the upper deck's windows, which lie on that shoulder; the
// roof's equipment; what hangs under the floor. An end car is measured by d behind the nose's tip (the
// fitted cameras of 003XL, 050R and Z 55503), an intermediate one by d behind its front coupling plane
// (003XL and 050R farther along the train, scaled to Bombardier's car lengths).
//
// The two schemes' units differ in more than paint: 003XL (Hauts-de-France) has the blank panel ahead of
// the lower windows and the window over the rear bogie; 050R (Ile-de-France) starts both rows at the
// door, has none over the end car's rear bogie, and its double-deck intermediate car stands the other way
// round, with a tall narrow window between the access car's doors.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { between, rect, ribbon, word, type Field, type Poly } from "./frRegiolisNose.ts";
import { ARC, BODY, JOIN, quad, rounded, sect, turnedLeft } from "./frRegio2nNose.ts";

type At = (d: number) => number;
/** Double-deck end and intermediate car, single-deck intermediate and end car. */
export type Kind = "dEnd" | "dMid" | "sMid" | "sEnd";
export type Scheme = "ter" | "transilien";

/** The car lengths over the couplers (Bombardier's data sheet). */
export const LENGTHS = { dEnd: 19.215, dMid: 15.445, sMid: 10.02, sEnd: 14.3 } as const;
/** The joints lie this far beyond a car's body. */
export const GAP = 0.25;
/** The single-deck cars: 3.05 m wide, upright to the roof's edge, a low flat roof under the equipment. */
export const SINGLE = { W: 1.525, S: 3.35, C: 3.56 } as const;

// ---------------------------------------------------------------------------
// layout

/** The window rows' sills and heads: the lower deck's, over the bogies, the cab section's, the access cars' tall one, the upper deck's on the shoulder. */
export const LOWER: Pt = [0.88, 1.76];
export const OVER: Pt = [1.62, 2.56];
export const VESTIBULE: Pt = [2.2, 2.78];
export const TALL: Pt = [1.15, 2.08];
export const UPPER: Record<Scheme, Pt> = { ter: [2.92, 3.66], transilien: [3.0, 3.74] };
/** The doors' sill and head, their leaves' windows. */
export const DOOR = [0.5, 2.88, 1.47, 2.47] as const;
export interface Layout { doors: Pt[]; lower: Pt[]; over: Pt[]; vestibule: Pt[]; tall: Pt[]; upper: Pt[] }
const flipped = (list: readonly Pt[], L: number): Pt[] => list.map((_, i): Pt => { const w = list[list.length - 1 - i]!; return [L - w[1], L - w[0]]; });
const DMID: Layout = {
  doors: [], vestibule: [], tall: [], over: [[13.6, 14.85]],
  lower: [[3.45, 4.85], [5.2, 6.6], [6.95, 8.35], [8.7, 10.1], [10.45, 11.85], [12.2, 12.8]],
  upper: [[3.95, 4.5], [4.85, 6.25], [6.6, 8.0], [8.35, 9.75], [10.1, 11.5], [11.85, 12.4]],
};
const SMID: Layout = { doors: [[2.45, 4.05], [5.97, 7.57]], lower: [], vestibule: [], upper: [], tall: [], over: [[0.68, 2.02], [8.0, 9.34]] };
const SEND: Layout = { doors: [[9.9, 11.5]], lower: [], upper: [], vestibule: [[4.52, 5.36]], tall: [[6.2, 7.45]], over: [[12.1, 13.3]] };
export const LAYOUTS: Record<Scheme, Record<Kind, Layout>> = {
  ter: {
    dEnd: { doors: [[5.9, 7.5]], vestibule: [[4.52, 5.36]], tall: [], over: [[17.5, 18.55]], lower: [[10.4, 11.75], [12.15, 13.5], [13.9, 15.25], [15.65, 16.2]], upper: [[11.25, 11.9], [12.25, 13.7], [14.05, 15.5], [15.85, 16.45]] },
    dMid: DMID, sMid: SMID, sEnd: SEND,
  },
  transilien: {
    dEnd: { doors: [[5.9, 7.5]], vestibule: [[4.52, 5.36]], tall: [], over: [], lower: [[8.55, 9.8], [10.2, 11.5], [11.9, 13.2], [13.6, 14.8]], upper: [[8.6, 9.85], [10.25, 11.55], [11.95, 13.25], [13.65, 14.2]] },
    dMid: { doors: [], vestibule: [], tall: [], over: flipped(DMID.over, LENGTHS.dMid), lower: flipped(DMID.lower, LENGTHS.dMid), upper: flipped(DMID.upper, LENGTHS.dMid) },
    sMid: { ...SMID, tall: [[4.53, 5.49]] }, sEnd: SEND,
  },
};
export const lengthOf = (kind: Kind): number => LENGTHS[kind] - (kind === "dEnd" || kind === "sEnd" ? 0.2 : 0);
/** Where a car's own body starts, and where it ends. */
export const spanOf = (kind: Kind): Pt => [kind === "dEnd" || kind === "sEnd" ? JOIN : GAP, lengthOf(kind) - GAP];
/** The well between a double-deck car's bogies. */
export const WELL: Record<"dEnd" | "dMid", Pt> = { dEnd: [7.55, 16.95], dMid: [1.95, 13.5] };
/** The pantographs on the single-deck cars' roofs. */
export const PANTOGRAPH = { sMid: 6.55, sEnd: 9.2 } as const;

// ---------------------------------------------------------------------------
// the paint

const fieldOf = (mat: string, ...polys: Poly[]): Field => ({ mat, polys });
/** The painted side's upper edge: high along the upper deck, down in the notches over the ends, over the vestibule between. */
const EDGES: Record<Kind, Pt[]> = {
  dEnd: [[JOIN, 3.48], [5.85, 3.46], [6.1, 3.23], [7.4, 3.23], [7.85, 3.8], [16.55, 3.8], [17.05, 3.24], [19.1, 3.24]],
  dMid: [[0, 3.24], [1.2, 3.24], [1.7, 3.8], [12.95, 3.8], [13.45, 3.24], [15.5, 3.24]],
  sEnd: [[JOIN, 3.46], [14.2, 3.46]],
  sMid: [[0, 4], [10.1, 4]],
};
/** Everything over an edge up past the crown. */
const over = (edge: readonly Pt[], y = 5): Poly[] => between(edge, edge.map((p): Pt => [p[0], y]));
const under = (edge: readonly Pt[], y: number): Poly[] => between(edge.map((p): Pt => [p[0], y]), edge);

/** TER Hauts-de-France, 003XL. */
function terFields(kind: Kind): Field[] {
  if (kind === "dEnd") return [
    fieldOf("white", rect(4.42, 5.38, 1.06, 2.07), [[9.42, 1.83], [9.7, 1.83], [10.78, 2.88], [10.5, 2.88]]),
    fieldOf("winBand", rect(8.57, 16.5, 0.8, 1.83)),
    // the block round the vestibule's door, stepped down behind it to the lower windows' panel
    fieldOf("green", rect(JOIN, 8.57, 0.8, 1.83), [[JOIN, 1.83], [9.42, 1.83], [10.5, 2.88], [JOIN, 2.88]], [[JOIN, 2.88], [8.66, 2.88], [8.45, 3.13], [JOIN, 3.13]]),
    fieldOf("green", [[16.5, 0.8], [19.1, 0.8], [19.1, 1.83], [16.5, 1.83]], [[15.55, 1.83], [19.1, 1.83], [19.1, 3.24], [16.95, 3.24]]),
    fieldOf("blue", rect(JOIN, 19.1, 1.83, 3.81)),
  ];
  if (kind === "dMid") return [
    fieldOf("white", rect(0.5, 2.05, 0.98, 2.92), [[3.0, 1.87], [3.28, 1.87], [4.4, 2.97], [4.12, 2.97]], [[10.45, 1.87], [12.95, 1.87], [12.95, 2.3], [10.85, 2.3]], rect(12.95, 13.42, 0.98, 2.3)),
    fieldOf("winBand", rect(2.4, 12.95, 0.8, 1.87)),
    fieldOf("green", rect(0, 2.4, 0.8, 1.87), [[0, 1.87], [3.0, 1.87], [4.12, 2.97], [0, 2.97]], [[0, 2.97], [2.1, 2.97], [1.9, 3.24], [0, 3.24]]),
    fieldOf("green", rect(12.95, 15.5, 0.8, 1.87), [[9.3, 1.87], [15.5, 1.87], [15.5, 3.24], [10.6, 3.24], [10.35, 2.97]]),
    fieldOf("blue", rect(0, 15.5, 1.87, 3.81)),
  ];
  if (kind === "sMid") return [fieldOf("blue", rect(0, 10.1, 3.16, 3.4))];
  return [fieldOf("winBand", rect(5.95, 9.5, 0.98, 2.2)), fieldOf("blue", rect(JOIN, 14.2, 3.13, 3.47))];
}

const LINE: Pt = [2.86, 2.96];
/** Ile-de-France Mobilites, 050R and 008R: two anthracites, the light blue line over them, white; the line turns down in a round corner at the cab door. */
function idfmFields(kind: Kind): Field[] {
  const end = kind === "dEnd" || kind === "sEnd", L = lengthOf(kind) + 0.1, out: Field[] = [];
  const doors = LAYOUTS.transilien[kind].doors;
  out.push(fieldOf("blue", ...doors.map((d): Poly => rect((d[0] + d[1]) / 2 - 0.2, (d[0] + d[1]) / 2 + 0.2, 2.7, 3.49))));
  out.push(fieldOf("white", ...doors.map((d): Poly => rect(d[0] - 0.09, d[1] + 0.09, 0.8, 3.49))));
  if (end) {
    const c: Pt = [JOIN + 0.52, LINE[1] - 0.5], arc = (r: number): Pt[] => [0, 1, 2, 3, 4, 5].map((i): Pt => { const a = Math.PI - (i * Math.PI) / 10; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
    out.push(fieldOf("blue", ...between(arc(0.4), arc(0.5))));
    out.push(fieldOf("white", ...over(arc(0.5), LINE[1]), rect(JOIN, JOIN + 0.021, 1.5, 3.0)));
  }
  if (kind === "dMid") out.push(fieldOf("blue", rect(12.9, 14.45, 1.02, 3.3)));
  out.push(fieldOf("blue", rect(0, L, LINE[0], LINE[1])));
  out.push(fieldOf("anthraciteLow", rect(0, L, 0.8, 1.46)));
  out.push(fieldOf("anthracite", rect(0, L, 1.46, LINE[0])));
  out.push(fieldOf("white", rect(0, L, LINE[1], 3.81)));
  return out;
}

/** The roof's own joints and gaps between the equipment's plates, over the painted side. */
function roofFields(kind: Kind): Field[] {
  const cut = (a: number, b: number, y0: number, y1: number): Poly => rect(a, b, y0, y1);
  const row = (a: number, b: number, pitch: number, w: number, y0: number, y1: number): Poly[] => { const n = Math.floor((b - a) / pitch); return Array.from({ length: n }, (_, i): Poly => cut(a + (i + 0.5) * pitch - w / 2, a + (i + 0.5) * pitch + w / 2, y0, y1)); };
  if (kind === "dEnd") return [
    // the vestibule's roof: plates with cut-outs along their foot, the open frames over the door, the arched collar of the deck
    fieldOf("gapDark", ...row(JOIN + 0.15, 5.7, 0.75, 0.3, 3.58, 3.76), rect(5.62, 5.75, 3.4, 5), rect(6.02, 6.62, 3.2, 3.95), rect(6.7, 7.32, 3.36, 4.05), rect(7.4, 7.56, 3.2, 5)),
    fieldOf("gapDark", rect(16.95, 17.1, 3.2, 5), rect(17.35, 17.95, 3.36, 3.95), rect(18.15, 18.7, 3.36, 3.95)),
    fieldOf("roofE", rect(JOIN, 7.72, 3.2, 5), rect(16.75, 19.1, 3.2, 5)),
  ];
  if (kind === "dMid") return [
    fieldOf("gapDark", rect(1.1, 1.24, 3.2, 5), rect(0.32, 0.92, 3.36, 3.95), rect(13.2, 13.34, 3.2, 5), rect(13.6, 14.2, 3.36, 3.95), rect(14.4, 14.95, 3.36, 3.95)),
    fieldOf("roofE", rect(0, 1.45, 3.2, 5), rect(13.1, 15.5, 3.2, 5)),
  ];
  return [];
}

type LayFn = (mat: string, polys: readonly Poly[], proud: number) => void;
/** The region's outline over its name, about (u, y), h tall. */
function regionMap(lay: LayFn, blue: string, u: number, y: number, h: number): void {
  const shape: Pt[] = [[0.16, 0.02], [0.32, 0.06], [0.36, 0.2], [0.46, 0.4], [0.5, 0.62], [0.42, 0.72], [0.3, 0.8], [0.22, 0.96], [0.06, 0.98], [0.0, 0.8], [0.08, 0.66], [0.02, 0.52], [0.1, 0.36], [0.06, 0.16], [0.16, 0.02]];
  const at = (p: Pt): Pt => [u + (p[0] - 0.25) * h * 1.3, y + p[1] * h];
  lay(blue, ribbon(shape.map(at), h * 0.045), 0.005);
  lay("lime", ribbon(([[0.12, 0.62], [0.25, 0.4], [0.4, 0.68]] as Pt[]).map(at), h * 0.045), 0.008);
}
/** Ile-de-France Mobilites' blue square with its walking figure. */
export function pictogram(lay: LayFn, u: number, y: number, h: number, ground = true): void {
  if (ground) lay("blue", [rounded(u - h * 0.32, u + h * 0.32, y, y + h, h * 0.06, 2)], 0.005);
  const at = (p: Pt): Pt => [u + p[0] * h, y + p[1] * h];
  lay("white", [...ribbon(([[-0.14, 0.12], [-0.02, 0.44], [0.0, 0.62]] as Pt[]).map(at), h * 0.055), ...ribbon(([[0.14, 0.12], [0.02, 0.4]] as Pt[]).map(at), h * 0.055), ...ribbon(([[-0.16, 0.56], [0.0, 0.68], [0.15, 0.5]] as Pt[]).map(at), h * 0.05), rounded(-0.055, 0.055, 0.76, 0.87, 0.05, 2).map(at)], 0.009);
}
/** "ile de France" from u - w / 2 to u + w / 2, h tall, the small line under it. */
export function regionName(lay: LayFn, u: number, y: number, h: number, w: number, small = "white"): void {
  const a = u - w / 2, mid = (text: string, u0: number, u1: number, stroke: number): void => {
    const n = text.length, g = ((u1 - u0) * 0.16) / n, cw = (u1 - u0 - g * (n - 1)) / n;
    lay("blue", word(text, (u0 + u1) / 2, y, h, cw, g, stroke), 0.005);
  };
  mid("ile", a, a + w * 0.17, w * 0.018); mid("de", a + w * 0.2, a + w * 0.33, w * 0.011); mid("France", a + w * 0.36, a + w, w * 0.018);
  // under 10 cm the small line is a stroke with its l and t standing over it
  if (h > 0.25) lay(small, word("mobilites", a + w * 0.76, y - h * 0.62, h * 0.4, w * 0.04, w * 0.013, w * 0.0085), 0.005);
  else { const u0 = a + w * 0.53, q = y - h * 0.6; lay(small, [rect(u0, a + w, q, q + h * 0.2), rect(u0 + w * 0.2, u0 + w * 0.23, q + h * 0.2, q + h * 0.36), rect(u0 + w * 0.32, u0 + w * 0.35, q + h * 0.2, q + h * 0.36)], 0.005); }
}

/** One flat strip along the car between two heights, [y, z] at its foot and head; `n` its normal across the car, `na` and `nb` the ones it shares with its neighbours at the folds. */
interface Strip { a: Pt; b: Pt; n: Pt; na: Pt; nb: Pt }
/** An outline on a strip, d along the car and the height. */
interface Piece { mat: string; strip: Strip; poly: Pt[] }
const stripsOf = (rows: readonly Pt[]): Strip[] => {
  const n: Pt[] = [], out: Strip[] = [];
  for (let i = 0; i + 1 < rows.length; i++) { const p = rows[i]!, q = rows[i + 1]!, l = Math.hypot(q[0] - p[0], p[1] - q[1]); n.push([(p[1] - q[1]) / l, (q[0] - p[0]) / l]); }
  const fold = (i: number): Pt => { const p = n[Math.max(0, i - 1)]!, q = n[Math.min(n.length - 1, i)]!, k = 1 + p[0] * q[0] + p[1] * q[1]; return [(p[0] + q[0]) / k, (p[1] + q[1]) / k]; };
  for (let i = 0; i < n.length; i++) out.push({ a: rows[i]!, b: rows[i + 1]!, n: n[i]!, na: fold(i), nb: fold(i + 1) });
  return out;
};
const pieceOf = (mat: string, strip: Strip, d0: number, d1: number): Piece => ({ mat, strip, poly: [[d0, strip.a[0]], [d1, strip.a[0]], [d1, strip.b[0]], [d0, strip.b[0]]] });
const areaOf = (p: Poly): number => { let sum = 0; for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; } return sum / 2; };
/** The part of a convex outline on the left of a - b (`k` 1) or on its right (-1). */
function clip(poly: Poly, a: Pt, b: Pt, k: number): Pt[] {
  const dx = (b[0] - a[0]) * k, dy = (b[1] - a[1]) * k, out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const f = dx * (p[1] - a[1]) - dy * (p[0] - a[0]), g = dx * (q[1] - a[1]) - dy * (q[0] - a[0]);
    if (f >= -1e-9) out.push([p[0], p[1]]);
    if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) out.push([p[0] + ((q[0] - p[0]) * f) / (f - g), p[1] + ((q[1] - p[1]) * f) / (f - g)]);
  }
  return out;
}
/** The pieces cut along the fields' outlines; the first field over a place gives its paint. */
function cutPieces(pieces: readonly Piece[], fields: readonly Field[]): Piece[] {
  const out: Piece[] = [];
  for (const t of pieces) {
    let rest: Pt[][] = [t.poly];
    for (const f of fields) for (const raw of f.polys) {
      const poly = turnedLeft(raw), next: Pt[][] = [];
      for (const r of rest) {
        let q: Pt[] = r;
        const off: Pt[][] = [];
        for (let k = 0; k < poly.length && q.length > 2; k++) {
          const a = poly[k]!, b = poly[(k + 1) % poly.length]!;
          if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) continue;
          const o = clip(q, a, b, -1);
          if (o.length > 2 && areaOf(o) > 1e-6) off.push(o);
          q = clip(q, a, b, 1);
        }
        if (q.length < 3 || areaOf(q) < 1e-6) { next.push(r); continue; }
        out.push({ mat: f.mat, strip: t.strip, poly: q });
        for (const o of off) next.push(o);
      }
      rest = next;
    }
    for (const r of rest) out.push({ mat: t.mat, strip: t.strip, poly: r });
  }
  return out;
}
/** Outlines laid on the strips, cut along the folds between them. */
function laidOn(strips: readonly Strip[], mat: string, polys: readonly Poly[]): Piece[] {
  const out: Piece[] = [];
  for (const st of strips) for (const raw of polys) {
    let q = clip(turnedLeft(raw), [0, st.a[0]], [1, st.a[0]], 1);
    if (q.length > 2) q = clip(q, [0, st.b[0]], [1, st.b[0]], -1);
    if (q.length > 2 && areaOf(q) > 1e-6) out.push({ mat, strip: st, poly: q });
  }
  return out;
}
/** Draws pieces on one side of the car, `proud` off their strips. */
function putPieces(m: MeshBuilder, X: At, pieces: readonly Piece[], s: number, proud = 0): void {
  for (const t of pieces) {
    const a = t.strip.a, b = t.strip.b, n = t.strip.n, na = t.strip.na, nb = t.strip.nb;
    const at = (p: Pt): Vec3 => { const k = (p[1] - a[0]) / (b[0] - a[0]); return [X(p[0]), p[1] + proud * (na[0] + (nb[0] - na[0]) * k), s * (a[1] + (b[1] - a[1]) * k + proud * (na[1] + (nb[1] - na[1]) * k))]; };
    const pts: Vec3[] = [];
    for (let i = 1; i + 1 < t.poly.length; i++) pts.push(at(t.poly[0]!), at(t.poly[i]!), at(t.poly[i + 1]!));
    m.facets(t.mat, pts, [0, n[0], s * n[1]]);
  }
}

/** The painted section's strips from the skirt to the crown, 4 mm off the body: the first the upright side. */
function shellStrips(kind: Kind): Strip[] {
  const low = BODY.A - 0.02;
  const rows: Pt[] = kind === "sMid" ? [[low, SINGLE.W], [SINGLE.S, SINGLE.W]]
    : kind === "sEnd" ? [[low, BODY.W], ...ARC.filter((p) => p[0] < 3.5)]
    : [[low, BODY.W], ...ARC, [BODY.C, 0]];
  // the seams of neighbouring strips meet: each row stands off along the section, not its strip
  return stripsOf(rows.map((r): Pt => { const t = r[0] <= 3.05 ? 0 : Math.min(1, (r[0] - 3.05) / (BODY.C - 3.05)), a = kind === "sMid" ? 0 : Math.asin(t); return [r[0] + 0.004 * Math.sin(a), r[1] === 0 ? 0 : r[1] + 0.004 * Math.cos(a)]; }));
}

/** Everything on one side of a car. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, kind: Kind, scheme: Scheme, from: number, to: number): void {
  const layout = LAYOUTS[scheme][kind], ter = scheme === "ter", strips = shellStrips(kind), end = kind === "dEnd" || kind === "sEnd";
  const doorway = fieldOf("", ...layout.doors.map((d): Poly => rect(d[0], d[1], 0, DOOR[1])));
  // over the painted edge the roof's fields, under it the livery's; a doorway stays open
  const edge = EDGES[kind], sky = over(edge), roof = roofFields(kind);
  const clipSky: Field[] = kind === "sMid" ? [] : [...roof, fieldOf("roofG", ...sky)];
  // a roof field reaching below the edge gives way to the paint
  const sole = kind === "sMid" ? [] : [fieldOf("skirtG", ...(end ? [rect(from, 5.74, 0.8, 0.93)] : [rect(from, 1.9, 0.8, 0.93)]), rect(to - 1.75, to, 0.8, 0.93))];
  const paint = [...sole, ...(ter ? terFields(kind) : idfmFields(kind))];
  m.scope("paint", () => {
    putPieces(m, X, cutPieces([pieceOf("body", strips[0]!, from, to)], [doorway, ...paint]).filter((t) => t.mat !== ""), s);
    if (kind === "dEnd" || kind === "dMid") {
      // the sole bar along the well
      const [a, b] = WELL[kind], z = BODY.W + 0.004, y = BODY.A - 0.02;
      quad(m, "skirtG", [X(a + 0.32), 0.485, s * z], [X(b - 0.32), 0.485, s * z], [X(b - 0.02), y, s * z], [X(a + 0.02), y, s * z], [0, 0, s]);
    }
    const both = cutPieces(strips.slice(1).map((st): Piece => pieceOf("roofG", st, from, to)), [fieldOf("*", ...under(edge, 2.5))]);
    putPieces(m, X, cutPieces(both.filter((t) => t.mat === "*").map((t): Piece => ({ mat: "body", strip: t.strip, poly: t.poly })), paint), s);
    putPieces(m, X, cutPieces(both.filter((t) => t.mat !== "*"), clipSky), s);
  });
  const lay: LayFn = (mat, polys, proud) => putPieces(m, X, laidOn(strips, mat, polys), s, proud);
  /** Outlines read from the left, u from d. */
  const read = (d: number): LayFn => (mat, polys, proud) => lay(mat, polys.map((p): Poly => p.map((t): Pt => [d - s * e * t[0], t[1]])), proud);
  const line = (mat: string, pts: Poly, w: number, proud = 0.004): void => lay(mat, ribbon(pts, w), proud);
  if (layout.upper.length) m.scope("upper windows", () => {
    const [y0, y1] = UPPER[scheme];
    for (const w of layout.upper) {
      const r = Math.min(ter ? 0.16 : 0.09, (w[1] - w[0]) * 0.3);
      lay("frameUpper", [rounded(w[0], w[1], y0, y1, r)], 0.005);
      lay("glass", [rounded(w[0] + 0.045, w[1] - 0.045, y0 + 0.045, y1 - 0.045, r - 0.03)], 0.01);
    }
    // one of them opens: its bar
    if (ter) { const o = layout.upper[layout.upper.length - 2]!; lay("frameUpper", [rect(o[0] + 0.04, o[1] - 0.04, 3.4, 3.45)], 0.014); }
  });
  m.scope("opening lights", () => {
    const W = kind === "sMid" ? SINGLE.W : BODY.W, bar = (w: Pt, y: number): void => block(m, "frameLight", Math.min(X(w[0] + 0.03), X(w[1] - 0.03)), Math.max(X(w[0] + 0.03), X(w[1] - 0.03)), y, y + 0.075, ...side(s, W - 0.03, W + 0.02));
    if (layout.over.length > 0) bar(layout.over[layout.over.length - 1]!, 2.2);
    if (kind === "sEnd") bar(layout.tall[0]!, 1.75);
    if (!ter && kind === "dEnd") { bar(layout.lower[1]!, 1.46); bar(layout.lower[3]!, 1.46); }
  });
  m.scope("door headers", () => {
    // the rail the leaves hang on, the lamp and the loudspeaker over each door
    const W = kind === "sMid" ? SINGLE.W : BODY.W;
    for (const d of layout.doors) {
      const mid = (d[0] + d[1]) / 2;
      block(m, "headerRail", Math.min(X(d[0] - 0.35), X(d[1] + 0.35)), Math.max(X(d[0] - 0.35), X(d[1] + 0.35)), 3.0, 3.035, ...side(s, W - 0.03, W + 0.02));
      block(m, "header", X(mid) - 0.09, X(mid) + 0.09, 3.05, 3.15, ...side(s, W - 0.05, W + 0.02));
      line("seamDark", [[d[0] - 0.02, 0.83], [d[0] - 0.02, DOOR[1] + 0.02], [d[1] + 0.02, DOOR[1] + 0.02], [d[1] + 0.02, 0.83]], 0.02);
      for (const k of [-0.32, 0.2]) line("seamDark", [[d[1] + 0.2, 1.4 + k], [d[1] + 0.26, 1.4 + k]], 0.06);
    }
  });
  if (end) m.scope("cab section", () => {
    // the locker under the window, the exterior camera, the push buttons by the door
    if (!ter || kind === "sEnd") line("seamDark", [[4.2, 1.17], [5.45, 1.17], [5.45, 1.8], [4.2, 1.8], [4.2, 1.17]], 0.012);
    block(m, "header", X(3.85) - 0.05, X(3.85) + 0.05, 2.62, 2.72, ...side(s, BODY.W - 0.01, BODY.W + 0.05));
    lay("header", [rect(5.6, 5.68, 1.38, 1.5), rect(5.6, 5.68, 1.6, 1.68)], 0.005);
  });
  if (kind === "sEnd") m.scope("toilet window", () => { lay("frosted", [rounded(7.6, 9.1, TALL[0], TALL[1], 0.08)], 0.005); });
  m.scope("marks", () => {
    if (ter) {
      if (kind === "dEnd") {
        regionMap(read(4.9), "blue", 0, 1.38, 0.6);
        read(4.9)("blue", word("Hauts-de-France", 0, 1.15, 0.075, 0.038, 0.011, 0.012), 0.005);
        regionMap(read(13.4), "white", -1.3, 2.03, 0.72);
        read(13.4)("lime", word("Region", -0.42, 2.5, 0.16, 0.085, 0.03, 0.02), 0.005);
        read(13.4)("white", word("Hauts-de-France", 0, 2.17, 0.24, 0.1, 0.026, 0.032), 0.005);
      } else if (kind === "dMid") {
        regionMap(read(1.27), "blue", 0, 1.5, 1.25);
        read(1.27)("blue", word("Hauts-de-France", 0, 1.13, 0.13, 0.066, 0.018, 0.019), 0.005);
        regionMap(read(7.25), "white", -1.3, 2.06, 0.75);
        read(7.25)("lime", word("Region", -0.42, 2.56, 0.16, 0.085, 0.03, 0.02), 0.005);
        read(7.25)("white", word("Hauts-de-France", 0, 2.22, 0.24, 0.1, 0.026, 0.032), 0.005);
      } else if (kind === "sMid") {
        regionMap(read(5.01), "blue", 0, 1.35, 1.2);
        read(5.01)("blue", word("Hauts-de-France", 0, 1.05, 0.11, 0.055, 0.016, 0.017), 0.005);
      } else {
        read(4.9)("print", word("TER", 0, 1.98, 0.13, 0.08, 0.03, 0.02), 0.005);
      }
    } else if (kind === "dMid") {
      pictogram(read(13.67), 0, 1.1, 2.1, false);
      regionName(read(10.9), 0, 2.2, 0.5, 3.1, "print");
    } else if (kind === "dEnd") {
      regionName(read(12.07), -0.43, 2.26, 0.4, 3.0, "print");
      pictogram(read(12.07), 1.72, 2.04, 0.68);
    }
    if (!ter && end) { regionName(read(4.76), -0.21, 1.95, 0.21, 1.5, "print"); pictogram(read(4.76), 0.83, 1.82, 0.42); }
  });
}

// ---------------------------------------------------------------------------
// the roof

/** A plate standing proud over the shoulder between two heights, its edges closed. */
function plate(m: MeshBuilder, X: At, e: number, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, h: number): void {
  const ys = [y0, ...ARC.map((p) => p[0]).filter((y) => y > y0 + 0.05 && y < y1 - 0.05), y1];
  const at = (y: number, k: number): Pt => { const a = Math.asin(Math.min(1, Math.max(0, (y - 3.05) / (BODY.C - 3.05)))); return [y + k * Math.sin(a), sect(y) + k * Math.cos(a)]; };
  const v = (d: number, p: Pt): Vec3 => [X(d), p[0], s * p[1]];
  for (let i = 0; i + 1 < ys.length; i++) {
    const p = at(ys[i]!, h), q = at(ys[i + 1]!, h), a = at(ys[i]!, 0), b = at(ys[i + 1]!, 0);
    quad(m, mat, v(d0, p), v(d1, p), v(d1, q), v(d0, q), [0, p[1] - q[1], s * (q[0] - p[0])]);
    quad(m, mat, v(d0, a), v(d0, p), v(d0, q), v(d0, b), [e, 0, 0]);
    quad(m, mat, v(d1, a), v(d1, p), v(d1, q), v(d1, b), [-e, 0, 0]);
  }
  const lo = at(y0, 0), lp = at(y0, h), hi = at(y1, 0), hp = at(y1, h);
  quad(m, mat, v(d0, lo), v(d1, lo), v(d1, lp), v(d0, lp), [0, -1, 0]);
  quad(m, mat, v(d0, hi), v(d1, hi), v(d1, hp), v(d0, hp), [0, 1, 0]);
}

/** A hood over a single-deck car's roof: the double-deck cars' arch on a low foot, its ends closed, cut-outs along its foot. */
function hood(m: MeshBuilder, X: At, e: number, mat: string, d0: number, d1: number, foot: number, top: number, W: number, cuts: boolean): void {
  const k = (top - foot) / (BODY.C - 3.48), z0 = sect(3.48);
  const rows: Pt[] = [...[3.48, ...ARC.map((p) => p[0]).filter((y) => y > 3.5)].map((y): Pt => [foot + (y - 3.48) * k, (sect(y) / z0) * W]), [top, 0]];
  const plates = stripsOf(rows).map((st): Piece => pieceOf(mat, st, d0, d1));
  const slots: Poly[] = [];
  if (cuts) { const n = Math.max(2, Math.round((d1 - d0) / 0.75)), w = (d1 - d0) / n; for (let i = 0; i < n; i++) slots.push(rect(d0 + (i + 0.3) * w, d0 + (i + 0.7) * w, foot + 0.1, foot + 0.27)); }
  slots.push(rect(d0 + 0.06, d0 + 0.1, foot + 0.02, top + 1), rect(d1 - 0.1, d1 - 0.06, foot + 0.02, top + 1));
  for (const s of [1, -1]) {
    putPieces(m, X, cutPieces(plates, [fieldOf("gapDark", ...slots)]), s);
    for (const [d, n] of [[d0, e], [d1, -e]] as Array<[number, number]>) {
      const pts: Vec3[] = [];
      for (let i = 0; i + 1 < rows.length; i++) pts.push([X(d), foot, 0], [X(d), rows[i]![0], s * rows[i]![1]], [X(d), rows[i + 1]![0], s * rows[i + 1]![1]]);
      m.facets("roofDark", pts, [n, 0, 0]);
    }
  }
}

function roof(m: MeshBuilder, X: At, e: number, kind: Kind, panto: boolean): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  if (kind === "dEnd" || kind === "dMid") {
    // the plates over the notches, standing off the dark frames under them; the collar where the deck starts
    const list: Array<[number, number, number, number]> = kind === "dEnd"
      ? [[2.42, 5.55, 3.82, 4.12], [6.08, 6.56, 3.42, 3.7], [6.76, 7.26, 3.62, 3.98], [17.4, 17.9, 3.42, 3.7], [18.2, 18.65, 3.62, 3.95]]
      : [[0.38, 0.86, 3.42, 3.75], [13.65, 14.15, 3.42, 3.7], [14.45, 14.9, 3.62, 3.95]];
    for (const s of [1, -1]) m.scope("plates", () => {
      for (const p of list) plate(m, X, e, s, "roofE", p[0], p[1], p[2], p[3], 0.03);
      for (const d of kind === "dEnd" ? [7.58, 16.7] : [1.26, 12.95]) plate(m, X, e, s, "roofDark", d, d + 0.14, 3.86, 4.16, 0.02);
      for (const d of kind === "dEnd" ? [6.3, 18.4] : [0.62, 14.7]) m.rod("roofPipe", [X(d), 3.33, s * (sect(3.33) - 0.02)], [X(d + 0.25), 3.95, s * (sect(3.95) + 0.03)], 0.022, 6);
    });
    return;
  }
  const mid = kind === "sMid", foot = mid ? SINGLE.S + 0.02 : 3.45, W = mid ? 1.42 : 1.36, top = mid ? 4.18 : 4.22, C = SINGLE.C;
  const pipe = (d0: number, d1: number, y: number, z: number): void => m.rod("roofPipe", [X(d0), y, z], [X(d1), y, z], 0.03, 6);
  const drum = (d: number, r: number, hw: number): void => { const at = (q: number): Array<[number, number]> => Array.from({ length: 10 }, (_, i): [number, number] => [X(d) + q * Math.cos((i / 10) * 2 * Math.PI), C + r + 0.03 + q * Math.sin((i / 10) * 2 * Math.PI)]); m.sweep("roofE", "z", at(r), -hw, at(r), hw); m.sweep("gapDark", "z", at(r * 0.7), -hw - 0.006, at(r * 0.7), hw + 0.006); };
  const post = (d: number, z: number): void => m.rod("insulator", [X(d), C - 0.02, z], [X(d), C + 0.36, z], 0.05, 8);
  m.scope("roof equipment", () => {
    if (mid) {
      hood(m, X, e, "roofE", 0.35, 3.2, foot, top, W, true);
      cube("roofBox", 3.35, 4.35, C - 0.02, 4.02, -0.95, 0.95);
      cube("gapDark", 3.5, 4.2, 4.015, 4.028, -0.7, 0.7);
      if (panto) { for (const z of [0.85, -0.85]) { post(4.7, z); post(8.4, z); pipe(4.7, 8.4, C + 0.36, z); } }
      else { hood(m, X, e, "roofE", 5.0, 7.9, foot, top, W, true); drum(4.68, 0.2, 0.75); }
      drum(8.7, 0.22, 0.8); cube("roofBox", 9.05, 9.6, C - 0.02, 3.95, -0.9, 0.9);
    } else {
      hood(m, X, e, "roofE", JOIN + 0.02, 6.7, foot, top + 0.06, W, true);
      // the cab dome's rear edge, standing a little over the hood
      for (const s of [1, -1]) {
        const rim: Pt[] = [...ARC.filter((p) => p[0] > 3.4), [BODY.C, 0]], pts: Vec3[] = [];
        for (let i = 0; i + 1 < rim.length; i++) pts.push([X(JOIN + 0.006), 3.4, 0], [X(JOIN + 0.006), rim[i]![0], s * rim[i]![1]], [X(JOIN + 0.006), rim[i + 1]![0], s * rim[i + 1]![1]]);
        m.facets("roofDark", pts, [-e, 0, 0]);
      }
      drum(6.98, 0.22, 0.85);
      if (panto) { for (const z of [0.85, -0.85]) { post(7.35, z); post(11.05, z); pipe(7.35, 11.05, C + 0.36, z); } }
      hood(m, X, e, "roofE", 11.3, 13.8, foot, top - 0.04, W, true);
    }
    // the low rail with its cable clips along the roof's edge
    for (const s of [1, -1]) {
      const z = side(s, W - 0.09, W - 0.02), a = mid ? 3.25 : 6.75, b = mid ? (panto ? 9.6 : 4.95) : 11.25;
      cube("roofE", a, b, C - 0.05, C + 0.09, z[0], z[1]);
      for (let d = a + 0.2; d + 0.12 < b; d += 0.62) cube("gapDark", d, d + 0.2, C + 0.01, C + 0.05, ...side(s, W - 0.03, W - 0.012));
    }
  });
}

// ---------------------------------------------------------------------------
// under the floor and at the ends

function underfloor(m: MeshBuilder, X: At, kind: Kind, trucks: readonly number[], from: number, to: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const r = 1.98, a = trucks[0]! + r, b = trucks[1]! - r, H = BODY.A, deck = kind === "dEnd" || kind === "dMid", W = kind === "sMid" ? SINGLE.W : BODY.W;
  m.scope("frame", () => {
    cube("under", a, b, 0.5, H, -1.25, 1.25);
    // the floor over the bogies between its two sole bars
    for (const s of [1, -1]) {
      const z = side(s, 1.27, W - 0.025);
      cube("under", from + 0.02, a, H - 0.05, H + 0.02, z[0], z[1]);
      cube("under", b, to - 0.02, H - 0.05, H + 0.02, z[0], z[1]);
    }
  });
  m.scope("cases", () => {
    if (deck) {
      // the stays and covers along the well's foot
      const w = WELL[kind];
      for (const s of [1, -1]) for (const d of [w[0] + 0.5, w[1] - 0.8]) cube("skirtSeam", d, d + 0.03, 0.42, 0.8, ...side(s, W - 0.01, W + 0.006));
      return;
    }
    const n = Math.max(2, Math.floor((b - a - 0.3) / 1.4)), w = (b - a - 0.3) / n;
    for (let i = 0; i < n; i++) cube(i % 2 ? "caseDark" : "caseGrey", a + 0.15 + i * w, a + 0.15 + (i + 0.86) * w, 0.3, 0.5, -1.18, 1.18);
  });
  m.scope("bogie cases", () => {
    // the grey boxes on the sole bar beside the leading bogie, the pipe run behind it
    for (const s of [1, -1]) {
      cube("skirtG", a - 0.5, a + 0.02, 0.49, 0.846, ...side(s, 1.2, W - 0.01));
      cube("caseDark", a - 0.4, a - 0.15, 0.58, 0.72, ...side(s, W - 0.012, W - 0.004));
      cube("skirtG", b - 0.02, b + 0.42, 0.49, 0.846, ...side(s, 1.2, W - 0.01));
    }
  });
}

/** The gangway's side of an inner end: corner posts, the dampers and cables between the cars. */
function endWall(m: MeshBuilder, X: At, d: number, out: number, kind: Kind): void {
  const cube = (mat: string, k0: number, k1: number, y0: number, y1: number, z0: number, z1: number): void => { const p = X(d + out * k0), q = X(d + out * k1); block(m, mat, Math.min(p, q), Math.max(p, q), y0, y1, z0, z1); };
  const W = kind === "sMid" ? SINGLE.W : BODY.W;
  m.scope("end wall", () => {
    for (const s of [1, -1]) {
      // the black weather strip that closes the joint at the sides
      cube("jointDark", -0.02, 0.215, 0.88, 3.1, ...side(s, W - 0.12, W - 0.045));
      const at = (k: number, y: number, z: number): Vec3 => [X(d + out * k), y, s * z];
      m.rod("damper", at(0, 0.98, 0.7), at(0.2, 0.98, 0.7), 0.05, 8);
      m.rod("damper", at(0, 3.0, 1.12), at(0.2, 3.0, 1.12), 0.045, 8);
      m.rod("hose", at(0.05, 2.5, 1.2), at(0.17, 1.9, 1.24), 0.022, 6); m.rod("hose", at(0.17, 1.9, 1.24), at(0.05, 1.3, 1.2), 0.022, 6);
    }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, kind: Kind, scheme: Scheme, trucks: readonly number[], panto: boolean): void {
  const [from, to] = spanOf(kind), X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1));
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, kind, scheme, from, to)); });
  m.scope("roof", () => roof(m, X, e, kind, panto));
  m.scope("underfloor", () => underfloor(m, X, kind, trucks.map((d) => d + from), from, to));
  if (kind === "dMid" || kind === "sMid") endWall(m, X, from, -1, kind);
  endWall(m, X, to, 1, kind);
}
