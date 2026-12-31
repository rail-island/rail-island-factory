// The Shinkansen N700S's nose drawn on its surface (shinkansenN700sShape.ts): the paints of the white
// Tokaido and Sanyo sets (J30) and of the red "Kamome" of the Nishi Kyushu Shinkansen (Y4), the windscreen,
// the headlights, the crew door, the lettering. Every outline is the photographs' pixels traced back onto the
// surface (assets/shinkansen-n700s/SOURCES.md): d behind the tip, y over the rail, z from the centre line,
// in the real sizes.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { cross, curve, dot, strip, sub, type PaintField } from "./noseChart.ts";
import { arcOf, BODY, bodySection, BOX, CHART, HEM, JOIN, KZ, ROWS, section } from "./shinkansenN700sShape.ts";

type At = (d: number) => number;

/** The side's thin and wide bands of the white sets, and the red line of the Kamome. */
export const BANDS = { thin: [1.62, 1.7], wide: [1.795, 2.005], red: [1.58, 1.62] } as const;

/** The windscreen's frame from the middle of its foot out and up round the side pane to the middle of its top [z, d]. */
const FRAME_FOOT: readonly Pt[] = [[0, 3.7], [0.2, 3.77], [0.33, 3.89], [0.5, 4.11]];
const FRAME_SIDE: readonly Pt[] = [[0.5, 4.11], [0.675, 4.43], [0.78, 4.77], [0.838, 5.15], [0.858, 5.5], [0.825, 5.79], [0.735, 5.93], [0.625, 5.935], [0.54, 5.86], [0.475, 5.7], [0.444, 5.53], [0.438, 5.36]];
const FRAME_TOP: readonly Pt[] = [[0.438, 5.36], [0.24, 5.07], [0, 4.9]];
/** The wide centre glass and the side pane behind its pillar [z, d]. */
const GLASS: readonly Pt[] = [[0, 3.745], [0.2, 3.815], [0.31, 3.935], [0.455, 4.15], [0.42, 5.26], [0.24, 5.02], [0, 4.855]];
const PANE: readonly Pt[] = [[0.53, 4.38], [0.59, 4.345], [0.69, 4.65], [0.787, 5.05], [0.828, 5.45], [0.79, 5.75], [0.705, 5.885], [0.595, 5.89], [0.515, 5.76], [0.483, 5.49]];
/** The Kamome's black canopy round the windscreen, from the middle of its foot to the middle of its top [z, d]. */
const CANOPY: readonly Pt[] = [[0, 3.09], [0.3, 3.17], [0.56, 3.4], [0.76, 3.92], [0.9, 4.55], [0.985, 5.1], [1.035, 5.65], [1.035, 6.2], [0.975, 6.67], [0.86, 7.08], [0.7, 7.42], [0.5, 7.67], [0.26, 7.83], [0, 7.88]];
/** A headlight's glass from its rear corner along the inner edge to its point in front and back along the outer edge [z, d]. */
const LAMP: readonly Pt[] = [[1.215, 1.5], [1.15, 1.42], [1.065, 1.285], [0.985, 1.15], [0.935, 0.99], [0.905, 0.85], [0.912, 0.64], [0.925, 0.48], [0.99, 0.53], [1.055, 0.62], [1.13, 0.835], [1.178, 1.04], [1.208, 1.24], [1.225, 1.4]];
/** The two round lamps in it, the small one between them [z, d], and their radius. */
const LAMPS: ReadonlyArray<readonly [number, number, number]> = [[1.158, 1.29, 0.062], [1.072, 1.09, 0.06], [1.112, 1.2, 0.026]];
/** The blue blade over the crew door's foot, and the front ends of the wide and of the thin band [d, y]. */
const BLADE: { top: readonly Pt[]; foot: readonly Pt[] } = { top: [[4.05, 1.9], [5.2, 2.015], [5.95, 2.125], [6.75, 2.225], [7.4, 2.165], [8.14, 2.075]], foot: [[4.05, 1.9], [5.3, 1.953], [6.1, 1.99], [7.0, 2.03], [8.14, 2.075]] };
const WIDE: { top: readonly Pt[]; foot: readonly Pt[] } = { top: [[6.97, 1.982], [JOIN, BANDS.wide[1]]], foot: [[6.97, 1.982], [7.37, 1.92], [7.86, BANDS.wide[0]], [JOIN, BANDS.wide[0]]] };
const THIN: { top: readonly Pt[]; foot: readonly Pt[] } = { top: [[8.12, BANDS.thin[1]], [JOIN, BANDS.thin[1]]], foot: [[8.12, BANDS.thin[1]], [JOIN, 1.656]] };
/** The Kamome's red line ahead of the crew door, sinking to the lettering [d, y]. */
const SWOOSH: readonly Pt[] = [[7.15, 1.6], [6.75, 1.592], [6.35, 1.562], [5.85, 1.485], [5.4, 1.42], [5.0, 1.383], [4.65, 1.373]];
/** The crew door's outline, from its foot round clockwise seen from the train's right [d, y]. */
const CREW_DOOR: readonly Pt[] = [[7.52, 1.36], [7.49, 1.42], [7.462, 1.8], [7.45, 2.25], [7.45, 2.76], [7.48, 2.85], [7.56, 2.92], [7.68, 2.95], [7.82, 2.955], [7.91, 2.93], [7.955, 2.86], [7.965, 2.75], [7.968, 1.9], [7.985, 1.42], [7.95, 1.36]];

/** What differs between the two trains: the set's number, their paint. */
export interface NoseKind { mark: string; kamome: boolean }
export const NOSE_J30: NoseKind = { mark: "J30", kamome: false };
export const NOSE_Y4: NoseKind = { mark: "Y4", kamome: true };

const HOLE = "hole";
/** A place given by its half width, down to the widest line. */
function over(z: number, d: number): Pt {
  if (z === 0) return [0, d];
  let a = 0, b = 5;
  for (let i = 0; i < 26; i++) { const k = (a + b) / 2; if (section(k, d)[1] < z * KZ) a = k; else b = k; }
  return [(a + b) / 2, d];
}
const places = (t: readonly Pt[]): Pt[] => t.map(([z, d]) => over(z, d));
const fan = (c: Pt, ring: readonly Pt[]): Pt[][] => ring.map((p, i): Pt[] => [c, p, ring[(i + 1) % ring.length]!]);
const disc = (z: number, d: number, r: number): Pt[] => Array.from({ length: 12 }, (_, i): Pt => { const a = (i / 12) * 2 * Math.PI; return over(z + r * 0.8 * Math.sin(a), d + r * 1.45 * Math.cos(a)); });
/** A closed smooth outline through its points. */
const ring = (t: readonly Pt[]): Pt[] => curve([...t, t[0]!], 3).slice(0, -1);
/** The middle of an outline. */
const middle = (ring: readonly Pt[]): Pt => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
/** A closed outline [d, y] on the side moved out by w metres. */
const grown = (ring: readonly Pt[], w: number): Pt[] => {
  const turn = Math.sign(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0));
  return ring.map((p, i): Pt => { const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[(i + 1) % ring.length]!, x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] + (y / l) * w * turn, p[1] - (x / l) * w * turn]; });
};
const place = (p: Pt): Pt => CHART.ofSide(p);
const rounded = (d0: number, d1: number, y0: number, y1: number, r: number, n = 3): Pt[] => ([[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 1], [d0 + r, y0 + r, 2], [d1 - r, y0 + r, 3]] as const).flatMap(([cd, cy, q]) => Array.from({ length: n }, (_, k): Pt => { const t = (q + k / (n - 1)) * (Math.PI / 2); return [cd + r * Math.cos(t), cy + r * Math.sin(t)]; }));
/** The nose's paint, the first field over the later ones; the body's colour is the skin's own. */
function fieldsOf(k: NoseKind): PaintField[] {
  const foot = places(curve(FRAME_FOOT)), side = places(curve(FRAME_SIDE)), top = places(FRAME_TOP);
  const pane = places(ring(PANE)), lamp = places(ring(LAMP)), core = over(1.07, 0.98);
  const band = (b: { top: readonly Pt[]; foot: readonly Pt[] }): Pt[][] => strip(CHART.side(b.top, b.foot), CHART.side(b.foot, b.top));
  /** The white's lower edge: round the front, then along the control line. */
  const edge = [[5, 0] as Pt, ...CHART.side([[0.01, 0.785], [0.07, 0.795], [0.2, 0.806], [0.5, 0.822], [0.7, 0.828]]), ...ROWS.filter((d) => d > 0.8).map((d): Pt => [6, d])];
  const canopy = places(curve(CANOPY));
  return [
    // the leading bogie's box is open below
    { mat: HOLE, parts: [[[7, BOX[0]], [8, BOX[0]], [8, BOX[1]], [7, BOX[1]]]] },
    { mat: "lampHead", parts: LAMPS.slice(0, 2).map(([z, d, r]) => disc(z, d, r)) },
    { mat: "lampTail", parts: [disc(LAMPS[2]![0], LAMPS[2]![1], LAMPS[2]![2])] },
    { mat: "lampPane", parts: fan(core, places(ring(LAMP).map(([z, d]): Pt => { const s = k.kamome ? 0.86 : 0.965; return [1.07 + (z - 1.07) * s, 0.98 + (d - 0.98) * s]; }))) },
    { mat: "lampRim", parts: fan(core, lamp) },
    { mat: "n7Glass", parts: fan([0, 4.4], places(GLASS)) },
    { mat: "sideGlass", parts: fan(middle(pane), pane) },
    { mat: "screenRim", parts: [...fan([0, 4.4], [...foot, ...top]), ...fan(over(0.62, 5.1), side)] },
    ...(k.kamome ? [{ mat: "canopy", parts: fan([0, 5.6], canopy) }] : []),
    ...(k.kamome ? [{ mat: "red", parts: strip([...CHART.side([...SWOOSH].reverse().map((p): Pt => [p[0], p[1] + 0.017]))], [...CHART.side([...SWOOSH].reverse().map((p): Pt => [p[0], p[1] - 0.017]))]) }]
      : [{ mat: "blue", parts: [...band(BLADE), ...band(WIDE), ...band(THIN)] }]),
    { mat: "skirtG", parts: strip(edge, [[8, 0], [8, JOIN]]) },
  ];
}

// ---------------------------------------------------------------------------
// lettering and emblems, on the skin's own flat facets

const COLS = CHART.nose.cols;
/** A place `proud` off the facet of the skin at the chart place p, on side s. */
function onSkin(X: At, p: Pt, s: number, proud: number): Vec3 {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < p[1]) i++;
  while (j + 2 < COLS.length && COLS[j + 1]! < p[0]) j++;
  const u0 = COLS[j]!, u1 = COLS[j + 1]!, d0 = ROWS[i]!, d1 = ROWS[i + 1]!, ku = (p[0] - u0) / (u1 - u0), kd = (p[1] - d0) / (d1 - d0);
  const a = CHART.point(u0, d0), c = CHART.point(u1, d1), b = ku >= kd ? CHART.point(u1, d0) : CHART.point(u0, d1);
  const [k0, kb, kc] = ku >= kd ? [1 - ku, ku - kd, kd] : [1 - kd, kd - ku, ku];
  const n = cross(sub(b, a), sub(c, a)), l = Math.hypot(n[0], n[1], n[2]) || 1, q: Vec3 = [a[0] * k0 + b[0] * kb + c[0] * kc, a[1] * k0 + b[1] * kb + c[1] * kc, a[2] * k0 + b[2] * kb + c[2] * kc];
  const w = ((n[0] * -0.5 + n[1] * (q[1] - CHART.nose.core(p[1])) + n[2] * q[2] < 0 ? -1 : 1) * proud) / l;
  return [X(q[0] + n[0] * w), q[1] + n[1] * w, s * (q[2] + n[2] * w)];
}
/** A flat drawing's place on the nose: a to the reader's right, b up. */
type Page = (a: number, b: number) => Vec3;
/** On side s about d0, seen from beside the train (the nose to the right of the train's right side, s = 1). */
const sidePage = (X: At, s: number, d0: number, proud = 0.005): Page => (a, b) => onSkin(X, CHART.ofSide([d0 - s * a, b]), s, proud);
/** On the front, seen from ahead. */
const frontPage = (X: At, proud = 0.005): Page => (a, b) => onSkin(X, CHART.ofFront(Math.abs(a) * KZ, b), a > 0 ? -1 : 1, proud);
/** On the bonnet and the canopy, b back along the car. */
const topPage = (X: At, proud = 0.005): Page => (a, b) => onSkin(X, over(Math.abs(a), b), a > 0 ? -1 : 1, proud);

/** Hairlines and small patches laid on the skin: chart places, each piece convex. */
function lay(m: MeshBuilder, X: At, mat: string, parts: readonly Pt[][], proud = 0.007): void {
  for (const s of [1, -1]) {
    const tris: Vec3[] = [];
    for (const p of parts) for (let i = 1; i + 1 < p.length; i++) tris.push(onSkin(X, p[0]!, s, proud), onSkin(X, p[i]!, s, proud), onSkin(X, p[i + 1]!, s, proud));
    // each facet's own outward direction
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i]!, b = tris[i + 1]!, c = tris[i + 2]!, n = cross(sub(b, a), sub(c, a)), l = Math.hypot(n[0], n[1], n[2]);
      if (l > 1e-7) m.facets(mat, [a, b, c], n[1] * (a[1] - 1.1) * 0.3 + n[2] * a[2] + n[0] * Math.sign(X(0) - X(1)) * 0.2 < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  }
}
/** Pieces of a line [d, y] on the side, w high, short enough to follow the skin. */
const level = (d0: number, d1: number, y0: number, y1: number): Pt[][] => {
  const ds = [d0, ...ROWS.filter((d) => d > d0 + 0.02 && d < d1 - 0.02), d1];
  return ds.slice(1).map((d, i): Pt[] => [place([ds[i]!, y0]), place([d, y0]), place([d, y1]), place([ds[i]!, y1])]);
};
/** An upright or slanting joint on the side, broken at the skirt's fold. */
const joint = (d0: number, y0: number, d1: number, y1: number, w = 0.012): Pt[][] => {
  const cuts = [y0, ...[0.6, 0.94, 1.32, 1.6, 1.88, 2.14, 2.4, 2.67].filter((y) => y > y0 + 0.03 && y < y1 - 0.03), y1], at = (y: number): number => d0 + ((d1 - d0) * (y - y0)) / (y1 - y0);
  return cuts.slice(1).map((y, i): Pt[] => [place([at(cuts[i]!), cuts[i]!]), place([at(cuts[i]!) + w, cuts[i]!]), place([at(y) + w, y]), place([at(y), y])]);
};
const box = (d0: number, d1: number, y0: number, y1: number): Pt[][] => [...level(d0, d1, y0, y0 + 0.009), ...level(d0, d1, y1 - 0.009, y1), ...joint(d0, y0, d0, y1, 0.009), ...joint(d1 - 0.009, y0, d1 - 0.009, y1, 0.009)];
/** A hairline round an outline [d, y], w wide inside it. */
const outline = (ring: readonly Pt[], w: number): Pt[][] => { const inner = grown(ring, -w); return ring.map((p, i): Pt[] => { const j = (i + 1) % ring.length; return [place(p), place(ring[j]!), place(inner[j]!), place(inner[i]!)]; }); };
/** A joint round the front, from the crown down [u, d], w wide. */
const round = (t: readonly Pt[], w: number): Pt[][] => {
  const at = (u: number): number => edgeAt(t, u), us = [t[0]![0], ...COLS.filter((u) => u > t[0]![0] && u < t[t.length - 1]![0]), t[t.length - 1]![0]];
  return us.slice(1).map((u, i): Pt[] => [[us[i]!, at(us[i]!)], [us[i]!, at(us[i]!) + w], [u, at(u) + w], [u, at(u)]]);
};

/** The nose's joints: the hood round the front and the coupler's hatch in it, the crew door with its window, lock and handrails, the skirt's covers. */
function hairlines(m: MeshBuilder, X: At, kamome: boolean): void {
  const slot = (d: number): Pt[][] => joint(d, 1.5, d, 2.53, 0.036);
  m.scope("hood", () => {
    lay(m, X, "seam", round([[0, 0.5], [0.12, 0.505], [0.5, 0.455], [1.2, 0.435], [2.2, 0.43], [3.2, 0.452], [4, 0.51], [4.7, 0.55], [5.4, 0.55], [6, 0.545]], 0.007));
    if (!kamome) lay(m, X, "seam", round([[0, 0.172], [1, 0.172], [1.9, 0.18], [3.2, 0.198], [4.3, 0.216], [5.05, 0.262], [6, 0.283]], 0.005));
    lay(m, X, "panelSeam", round([[6, 0.545], [6.5, 0.535], [7, 0.5], [7.9, 0.48]], 0.007));
  });
  m.scope("crew door", () => {
    // the pane in level slices, so that the curved skin does not come through it
    const wide = (y: number): Pt => { const t = Math.max(0, 0.1 - Math.min(y - 2.233, 2.8 - y)), i = 0.1 - Math.sqrt(Math.max(0, 0.01 - t * t)); return [7.55 + i, 7.8 - i]; };
    const ys: readonly number[] = [0, 0.012, 0.04, 0.1, 0.22, 0.345, 0.467, 0.527, 0.555, 0.567];
    lay(m, X, "sideGlass", ys.slice(1).map((t, i): Pt[] => { const y0 = 2.233 + ys[i]!, y1 = 2.233 + t, a = wide(y0), b = wide(y1); return [place([a[0], y0]), place([a[1], y0]), place([b[1], y1]), place([b[0], y1])]; }), 0.008);
    lay(m, X, "doorSeam", [...outline(CREW_DOOR, 0.012), ...outline(rounded(7.515, 7.865, 2.185, 2.845, 0.14), 0.006), ...box(7.695, 7.915, 1.85, 2.105), ...level(7.75, 7.87, 2.01, 2.05), ...box(7.235, 7.37, 1.465, 2.565), ...box(8.05, 8.185, 1.465, 2.565)]);
    lay(m, X, "slot", [...slot(7.285), ...slot(8.1), ...level(7.53, 7.94, 1.322, 1.346)]);
    const over: readonly Pt[] = [[7.41, 2.94], [7.85, 3.05], [JOIN, 3.14]], ds: readonly number[] = [7.41, 7.52, 7.63, 7.74, 7.85, 7.96, 8.06, 8.17, JOIN];
    lay(m, X, "seam", ds.slice(1).map((d, i): Pt[] => { const c = ds[i]!, p = edgeAt(over, c), q = edgeAt(over, d); return [place([c, p]), place([d, q]), place([d, q + 0.012]), place([c, p + 0.012])]; }), 0.01);
  });
  m.scope("covers", () => {
    lay(m, X, "slot", [...level(3.68, JOIN, 0.872, 0.888), ...level(7.32, 7.52, 0.815, 0.872), [[-0.05, -0.025], [-0.05, 0.025], [0.05, 0.025], [0.05, -0.025]].map(([a, b]): Pt => CHART.ofFront((0.5 + a!) * KZ, 0.465 + b!))]);
    lay(m, X, "panelSeam", [...joint(3.68, 0.21, 3.68, 0.87), ...joint(4.915, 0.345, 4.915, 0.87), ...joint(6.56, 0.37, 6.56, 0.87), ...joint(7.7, 0.27, 7.8, 0.87), ...box(4.24, 4.77, 0.4, 0.635), ...box(6.69, 7.06, 0.48, 0.665), ...joint(3.17, 0.24, 3.17, 0.64), ...joint(2.95, 0.25, 2.95, 0.64), ...level(2.96, 3.17, 0.632, 0.64)]);
    lay(m, X, "bolt", [3.9, 4.55, 5.2, 6.35, 6.75, 7.2, 7.62].flatMap((d) => [[place([d, 0.8]), place([d + 0.024, 0.8]), place([d + 0.024, 0.824]), place([d, 0.824])]]));
  });
}

/** Plain capitals of few strokes for lettering a hand high and less: lines through points on a grid four wide and six high. */
const PLAIN: Record<string, readonly string[]> = {
  A: ["002640", "1232"], C: ["45260040"], E: ["46060040", "0333"], H: ["0006", "4046", "0343"], I: ["2026"], K: ["0006", "4602", "1340"], L: ["060040"], M: ["0006234640"], N: ["00064046"], O: ["0006464000"], P: ["0006464303"], R: ["0006464303", "2340"], S: ["4606034340", "4000"], U: ["06004046"], W: ["0610243046"], Y: ["0623", "4623", "2320"], "2": ["0646430300", "0040"], "0": ["0006464000"], " ": [],
};
/** How far a capital reaches on, in widths: an I narrow, a gap between words shorter than a letter. */
const advance = (ch: string): number => (ch === "I" ? 0.62 : ch === " " ? 0.9 : 1.36);
/** A line of small capitals from a0 to a1, h high from the foot y. */
export function smallLetters(m: MeshBuilder, mat: string, page: Page, what: string, a0: number, a1: number, y: number, h: number, out: Vec3, bold = 0.17): void {
  let all = -0.36;
  for (const ch of what) all += advance(ch);
  const w = (a1 - a0) / all, pen = h * bold, tris: Pt[] = [];
  let from = a0;
  for (const ch of what) {
    // an I's stroke stands in the middle of the grid: moved to its own narrow place
    const left = ch === "I" ? from - 0.37 * w : from;
    for (const line of PLAIN[ch]!) for (let k = 0; k + 3 < line.length; k += 2) {
      const at = (q: number): Pt => [left + (Number(line[q]!) / 4) * w, y + (Number(line[q + 1]!) / 6) * h], p = at(k), q = at(k + 2), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = (((q[1] - p[1]) / l) * pen) / 2, z = (((q[0] - p[0]) / l) * pen) / 2;
      tris.push([p[0] - x, p[1] + z], [p[0] + x, p[1] - z], [q[0] + x, q[1] - z], [p[0] - x, p[1] + z], [q[0] + x, q[1] - z], [q[0] - x, q[1] + z]);
    }
    from += advance(ch) * w;
  }
  draw(m, mat, page, tris, out);
}

function draw(m: MeshBuilder, mat: string, page: Page, tris: ReadonlyArray<readonly [number, number]>, out: Vec3): void {
  const pts = tris.map((p) => page(p[0], p[1]));
  if (pts.length) m.facets(mat, pts, out);
}
/** A line of capitals from a0 to a1, h high from the foot y. */
function letters(m: MeshBuilder, mat: string, page: Page, what: string, a0: number, a1: number, y: number, h: number, out: Vec3, bold = 0.13): void {
  const w = (a1 - a0) / (what.length * 1.3 - 0.3);
  draw(m, mat, page, strokeText(what, a0, y, h, w, w * 0.3, false, h * bold), out);
}
/** The Kamome's emblem: `rings` rings side by side and the gull with its wings spread across them; r a ring's radius, k the drawing's stretch upwards. */
export function emblem(m: MeshBuilder, ring: string, gull: string, page: Page, a0: number, y: number, r: number, w: number, out: Vec3, n = 14, k = 1, rings = 3): void {
  for (let e = 0; e < rings; e++) {
    const mid = a0 + (e - (rings - 1) / 2) * r * 1.7, tris: Pt[] = [], at = (i: number, q: number): Pt => { const t = (i / n) * 2 * Math.PI; return [mid + q * Math.cos(t), y + q * k * Math.sin(t)]; };
    for (let i = 0; i < n; i++) tris.push(at(i, r - w), at(i, r), at(i + 1, r), at(i, r - w), at(i + 1, r), at(i + 1, r - w));
    draw(m, ring, page, tris, out);
  }
  // the wings: fine and level at their tips, broad where they fall to the body in the middle ring [across, up, breadth]
  const reach = rings > 1 ? 1 : 0.55, wing: ReadonlyArray<readonly [number, number, number]> = [[3.65, 0.52, 0.04], [2.7, 0.5, 0.08], [1.8, 0.41, 0.13], [0.85, 0.17, 0.22], [0, -0.22, 0.36]], bird: Pt[] = [];
  for (const s of [-1, 1]) for (let i = 0; i + 1 < wing.length; i++) {
    const p = wing[i]!, q = wing[i + 1]!, P = (v: readonly [number, number, number], o: number): Pt => [a0 + s * v[0] * r * reach, y + (v[1] + v[2] * o) * r * k];
    bird.push(P(p, 0.5), P(p, -0.5), P(q, -0.5), P(p, 0.5), P(q, -0.5), P(q, 0.5));
  }
  draw(m, gull, page, bird, out);
}

const NAME = "NISHI KYUSHU SHINKANSEN KAMOME";
function kamomeLettering(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), ahead: Vec3 = [e, 0.3, 0], up: Vec3 = [e * 0.4, 1, 0];
  m.scope("emblems", () => {
    for (const s of [1, -1]) {
      const n: Vec3 = [0, 0.2, s], page = sidePage(X, s, 6.335);
      emblem(m, "ringRed", "red", page, 0, 2.222, 0.147, 0.009, n, 18, 1.04);
      smallLetters(m, "darkText", page, "KAMOME", -0.35, 0.35, 2.0, 0.046, n, 0.2);
      smallLetters(m, "darkText", sidePage(X, s, 3.43), `${NAME} SINCE 2022`, -1.1, 1.1, 1.355, 0.037, n, 0.2);
      letters(m, "whiteText", sidePage(X, s, 2.02), "KAMOME", -0.44, 0.44, 0.655, 0.075, n, 0.18);
    }
  });
  m.scope("front badge", () => {
    const page = frontPage(X, 0.006), tris: Pt[] = [];
    // in slices, bent with the front
    for (let i = 0; i < 10; i++) {
      const y0 = 0.755 + i * 0.029, y1 = y0 + 0.029, half = (y: number): number => edgeAt([[0.755, 0.004], [0.79, 0.045], [0.82, 0.075], [0.87, 0.104], [0.92, 0.125], [0.97, 0.135], [1.03, 0.14], [1.045, 0.105]], y);
      for (const [a, b, c, d] of [[-half(y0), -half(y1), 0, 0], [0, 0, half(y0), half(y1)]] as const) tris.push([a, y0], [b, y1], [d, y1], [a, y0], [d, y1], [c, y0]);
    }
    draw(m, "canopy", page, tris, ahead);
    const face = frontPage(X, 0.012);
    emblem(m, "gold", "gold", frontPage(X, 0.011), 0, 0.955, 0.028, 0.005, ahead, 8);
    smallLetters(m, "gold", frontPage(X, 0.011), "KAMOME", -0.06, 0.06, 0.89, 0.02, ahead, 0.2);
    for (const s of [1, -1]) {
      smallLetters(m, "darkText", face, NAME, s > 0 ? 0.21 : -0.87, s > 0 ? 0.87 : -0.21, 0.855, 0.027, ahead, 0.18);
      smallLetters(m, "whiteText", face, "KYUSHU RAILWAY COMPANY", s > 0 ? 0.22 : -0.87, s > 0 ? 0.87 : -0.22, 0.73, 0.045, ahead, 0.18);
    }
  });
  m.scope("canopy lettering", () => {
    // the railway's name ahead of the canopy, bent with its edge; the emblem behind the edge, the red one over the screen
    const edge = (z: number): number => edgeAt([[0, 3.09], [0.3, 3.17], [0.45, 3.28], [0.56, 3.4], [0.62, 3.55]], Math.abs(z));
    const name: Page = (a, b) => topPage(X, 0.005)(a, edge(a) - 0.13 + b);
    smallLetters(m, "darkText", name, "KYUSHU RAILWAY COMPANY", -0.47, 0.47, 0, 0.075, up, 0.16);
    const flat: Page = (a, b) => topPage(X, 0.006)(a, 3.5 + b * 1.6);
    emblem(m, "gold", "gold", flat, 0, 0, 0.055, 0.007, up, 10, 0.5);
    emblem(m, "redLamp", "redLamp", (a, b) => topPage(X, 0.006)(a, 5.22 + b * 2), 0, 0, 0.026, 0.005, up, 8);
    // the gold line of capitals round the canopy's lower edge, on each side from the reader's left
    const run = curve([[1.0, 6.15], [0.985, 5.65], [0.94, 5.1], [0.855, 4.55], [0.73, 4.05]], 4), len = [0];
    for (let i = 1; i < run.length; i++) len.push(len[i - 1]! + Math.hypot(run[i]![0] - run[i - 1]![0], run[i]![1] - run[i - 1]![1]));
    const all = len[len.length - 1]!;
    for (const s of [1, -1]) {
      const page: Page = (a, b) => {
        const t = s > 0 ? a : all - a;
        let i = 0;
        while (i + 2 < run.length && len[i + 1]! < t) i++;
        const p = run[i]!, q = run[i + 1]!, k = (t - len[i]!) / (len[i + 1]! - len[i]!), l = len[i + 1]! - len[i]!;
        const nz = (q[1] - p[1]) / l, nd = -(q[0] - p[0]) / l; // toward the glass
        return onSkin(X, over(p[0] + (q[0] - p[0]) * k + nz * b, p[1] + (q[1] - p[1]) * k + nd * b), s, 0.005);
      };
      smallLetters(m, "gold", page, `${NAME} SINCE 2022`, 0.02, all - 0.02, 0, 0.05, [0, 0.5, s], 0.17);
    }
  });
}

// ---------------------------------------------------------------------------
// under and on the skin

/** The box over the leading bogie inside the covers: walls, ceiling, front and rear. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.035, top = 0.88, ys = [top, 0.6], ds = ROWS.filter((d) => d > BOX[0] - 1e-6 && d < BOX[1] + 1e-6);
  const quad = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets("under", [p, q, r, p, r, t], n);
  const ring = (d: number): Pt[] => [...ys.map((y): Pt => [y, CHART.point(CHART.ofSide([d, y])[0], d)[2] - T]), section(7, d)];
  m.scope("bogie box", () => {
    for (let i = 0; i + 1 < ds.length; i++) {
      const p = ds[i]!, q = ds[i + 1]!, f = ring(p), g = ring(q);
      quad([X(p), top, f[0]![1]], [X(q), top, g[0]![1]], [X(q), top, -g[0]![1]], [X(p), top, -f[0]![1]], [0, -1, 0]);
      for (const s of [1, -1]) for (let k = 0; k < 2; k++) quad([X(p), f[k]![0], s * f[k]![1]], [X(q), g[k]![0], s * g[k]![1]], [X(q), g[k + 1]![0], s * g[k + 1]![1]], [X(p), f[k + 1]![0], s * f[k + 1]![1]], [0, 0, -s]);
    }
    for (const [d, w] of [[BOX[0], -1], [BOX[1], 1]] as Pt[]) {
      const f = ring(d);
      for (let k = 0; k < 2; k++) quad([X(d), f[k]![0], f[k]![1]], [X(d), f[k]![0], -f[k]![1]], [X(d), f[k + 1]![0], -f[k + 1]![1]], [X(d), f[k + 1]![0], f[k + 1]![1]], [w * e, 0, 0]);
    }
  });
}

/** The rounded cover standing off the skirt over the bogie, just under the body's edge. */
function lugs(m: MeshBuilder, X: At): void {
  const c: Pt = [5.722, 0.828], ring = (k: number): Pt[] => rounded(c[0] - 0.255 * k, c[0] + 0.255 * k, c[1] - 0.086 * k, c[1] + 0.066 * k, 0.05 * k, 2);
  m.scope("side covers", () => {
    for (const s of [1, -1]) {
      const rows = ([[1, -0.01], [1, 0.03], [0.9, 0.05]] as const).map(([k, p]) => ring(k).map((q) => onSkin(X, CHART.ofSide(q), s, p))), mid = onSkin(X, CHART.ofSide(c), s, 0), n = rows[0]!.length;
      const put = (t: Vec3[]): void => {
        const f = cross(sub(t[1]!, t[0]!), sub(t[2]!, t[0]!)), g: Vec3 = [(t[0]![0] + t[1]![0] + t[2]![0]) / 3, (t[0]![1] + t[1]![1] + t[2]![1]) / 3, (t[0]![2] + t[1]![2] + t[2]![2]) / 3], w = dot(f, sub(g, mid)) < 0 ? -1 : 1;
        m.facets("pod", t, [f[0] * w, f[1] * w, f[2] * w]);
      };
      for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = rows[r]![i]!, b = rows[r]![j]!, d = rows[r + 1]![j]!, f = rows[r + 1]![i]!; put([a, b, d]); put([a, d, f]); }
      const last = rows[2]!;
      for (let i = 1; i + 1 < n; i++) put([last[0]!, last[i]!, last[i + 1]!]);
    }
  });
}

function details(m: MeshBuilder, X: At, kind: NoseKind): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, over(Math.abs(z), d)[0], d, z < 0 ? -1 : 1, proud);
  lugs(m, X);
  hairlines(m, X, kind.kamome);
  // the one wiper: its foot in the middle of the screen's sill, its blade upright at the driver's right hand
  m.scope("wiper", () => {
    m.rod("wiperArm", onTop(0.04, 3.7, -0.01), onTop(0.04, 3.7, 0.06), 0.042, 8);
    m.rod("wiperArm", onTop(0.02, 3.68, 0.045), onTop(0.09, 3.77, 0.045), 0.028, 6);
    const arm: Pt[] = [[0.06, 3.74], [0.2, 4.15], [0.34, 4.6]], stay: Pt[] = [[0.1, 3.75], [0.23, 4.05], [0.36, 4.42]], blade: Pt[] = [[0.378, 4.2], [0.365, 4.42], [0.35, 4.63], [0.338, 4.85]];
    for (const [run, h, r] of [[arm, 0.05, 0.013], [stay, 0.045, 0.008], [blade, 0.024, 0.014]] as const) for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", onTop(run[i]![0], run[i]![1], h), onTop(run[i + 1]![0], run[i + 1]![1], h), r, 5);
  });
  m.scope("lifting eye", () => { for (const [a, b] of [[4.99, 5.01], [5.01, 5.06], [5.06, 5.08]] as Pt[]) m.rod("wiperArm", onTop(0.1, a, a < 5 ? -0.005 : 0.045), onTop(0.1, b, b > 5.07 ? -0.005 : 0.045), 0.012, 5); });
  // the set's number inside the screen's upper corner and in the crew door's window
  m.scope("set number", () => {
    const page: Page = (a, b) => {
      // the glass at half width -a, b high
      let p = 4.2, q = 5.3;
      for (let i = 0; i < 22; i++) { const d = (p + q) / 2; if (section(over(Math.abs(a), d)[0], d)[0] < b) p = d; else q = d; }
      return onSkin(X, over(Math.abs(a), (p + q) / 2), a > 0 ? -1 : 1, 0.006);
    };
    letters(m, "mark", page, kind.mark, -0.385, kind.mark.length > 2 ? -0.17 : -0.2, 2.775, 0.055, [e, 0.6, 0], 0.17);
    for (const s of [1, -1]) letters(m, "whiteText", sidePage(X, s, 7.67, 0.0125), kind.mark, -0.075, 0.075, 2.275, 0.055, [0, 0, s], 0.18);
  });
  if (kind.kamome) kamomeLettering(m, X);
}

/** The joint of nose and body: a strip in the car's paint close behind the skin, so that no light shows through the hairline. */
function lap(m: MeshBuilder, X: At): void {
  const us = [0, 0.33, 0.67, 1, 1.25, 1.5, 1.67, 1.83, 2, 3, 4, 5, 6];
  const at = (u: number, d: number, s: number): Vec3 => { const p = bodySection(u, d); return [X(d), p[0] - (u < 2 ? 0.0015 : 0), s * Math.max(0, p[1] - 0.0015)]; };
  m.scope("lap", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < us.length; i++) {
      const u0 = us[i]!, u1 = us[i + 1]!, a = at(u0, JOIN - 0.03, s), b = at(u0, JOIN + 0.03, s), c = at(u1, JOIN + 0.03, s), d = at(u1, JOIN - 0.03, s);
      m.facets("body", [a, b, c, a, c, d], u0 < 2 ? [0, 1, s * 0.6] : [0, 0, s]);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawN700sNose(m: MeshBuilder, X: At, kind: NoseKind): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(kind), "body", HOLE));
    lap(m, X);
    bay(m, X);
    details(m, X, kind);
  });
}
export { arcOf, BODY, HEM };
