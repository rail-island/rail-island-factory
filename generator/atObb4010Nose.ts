// The cab end of the OBB 4010 and its driving trailer 6010 (atObb4010.ts), drawn on the series
// kit's cab face (seriesCab.ts). What makes it: a bowed front with broad round corners leaning back
// over two big windscreens, a deep dome over a gutter lip with the top lamp in a cowl growing out
// of it, the lamp pairs in tapering housings that run back into the corners, and under it a wide
// straight-cornered bumper ledge that stands ahead of the cab, open in the middle over the screw
// coupling, with the big rectangular buffer plates and a deep swept-back plough below.
//
// Measured with one camera per photograph solved over the car's known lengths (assets/obb-4010,
// residual 2 to 5 px): 4010 009, 4010 019, 4010 008, 4010 021, 4010 027, 6010 006, 6010 008,
// 6010 002 and 6010 012. Heights over the rail; d behind the buffer plates' faces; lat to the
// viewer's right from ahead.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import { inRoundRect, NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** Half width; the sides' lower edge, the gutter's top where the roof starts, the crown. */
export const W = 1.4;
export const FOOT = 0.9;
export const GUTTER = 3.22;
export const CROWN = 3.8;
/** The roof over the gutter, [half width, y]. */
export const ROOF: readonly Pt[] = [[1.357, 3.36], [1.305, 3.456], [1.218, 3.53], [1.07, 3.61], [0.9, 3.68], [0.72, 3.735], [0.42, 3.78]];
/** The ledge's front edge behind the buffer faces, and where the face meets the body. */
export const TIP = 0.2;
export const JOIN = 1.7;
/** The red scheme's white band and grey window band; the blue scheme's lines and window band. */
export const WHITE: Pt = [1.14, 1.64];
export const GREY: Pt = [1.81, 2.99];
export const LINE: Pt = [1.745, 1.83];
export const BLUE: Pt = [1.88, 2.905];
export const EAVE: Pt = [3.165, 3.205];

const LEDGE = 1.27;
const PROFILE: Pt[] = ([
  [FOOT, 0.2], [1.14, 0.2], [LEDGE, 0.33], [2.17, 0.37], [3.04, 0.57], [3.14, 0.6], [3.165, 0.585], [3.205, 0.585], [3.225, 0.63],
  [3.36, 0.7], [3.456, 0.79], [3.53, 0.88], [3.61, 1.0], [3.68, 1.14], [3.735, 1.3], [3.78, 1.5], [CROWN, JOIN],
] as Pt[]).map(([y, d]): Pt => [y, d - TIP]);
const BOW: Pt[] = [[FOOT, 0.05], [1.14, 0.05], [LEDGE, 0.16], [2.17, 0.16], [3.04, 0.165], [3.36, 0.16], [3.53, 0.14], [3.68, 0.09], [3.78, 0.03], [CROWN, 0]];
const CORNER: Pt[] = [[FOOT, 0.24], [1.14, 0.24], [LEDGE, 0.55], [3.36, 0.52], [3.53, 0.48], [3.68, 0.38], [3.78, 0.2], [CROWN, 0.05]];
const DEPTH: Pt[] = [[FOOT, 0.55], [1.14, 0.55], [LEDGE, 0.75], [3.04, 0.75], [3.36, 0.66], [3.53, 0.58], [3.68, 0.4], [3.78, 0.15], [CROWN, 0]];

/** The coupling's bay in the ledge (half width) and the notch at its corners: lat of its inner wall, its depth, its top. */
const BAY = 0.696;
const NOTCH = { lat: 1.16, d: 0.57, y: 1.13 };

/** The windscreens over their rubber: inner edge, outer edge by height, sill and head. */
const SCREEN = { in: 0.05, out: [[2.17, 1.115], [3.04, 1.045]] as Pt[], y: [2.17, 3.04] as Pt };
/** The corner windows of the delivery state: front edge by height and rear edge (d), round the corner onto the cab side. */
const CORNER_WINDOW = { front: [[2.2, 0.7], [2.98, 0.82]] as Pt[], rear: 1.17, y: [2.2, 2.98] as Pt };
/** The lamps' red field as delivered: inner and outer edge by height, leaning in to a rounded head. */
const LAMP_FIELD = { in: [[LEDGE, 0.72], [2.07, 0.83]] as Pt[], out: [[LEDGE, 1.26], [2.07, 1.21]] as Pt[] };
/** Heights of a patch with corners of radius r, and how far its edges come in at each. */
function rounded(y0: number, y1: number, r: number, foot = true): Pt[] {
  const cut: Pt[] = [[0, r], [0.3 * r, 0.286 * r], [r, 0]], low = foot ? cut.map(([t, e]): Pt => [y0 + t, e]) : [[y0, 0] as Pt];
  return [...low, ...[2, 1, 0].map((i): Pt => [y1 - cut[i]![0], cut[i]![1]])];
}
/** A patch laid on the skin between two edges given as u by row, in strips that follow its curve. */
function patch(m: MeshBuilder, n: CabNose, mat: string, rows: ReadonlyArray<readonly [number, number, number]>, cols: number, proud: number): void {
  const p = (r: readonly [number, number, number], i: number): Vec3 => {
    const u = r[1] + ((r[2] - r[1]) * i) / cols, a = n.at(u, r[0]).p, k = n.normal(u, r[0]);
    return [a[0] + k[0] * proud, a[1] + k[1] * proud, a[2] + k[2] * proud];
  };
  for (let i = 0; i < cols; i++) {
    const t: Vec3[] = [];
    for (let j = 0; j + 1 < rows.length; j++) { const [a, b, c, d] = [p(rows[j]!, i), p(rows[j]!, i + 1), p(rows[j + 1]!, i + 1), p(rows[j + 1]!, i)]; t.push(a, b, c, a, c, d); }
    const mid = rows[rows.length >> 1]!;
    m.facets(mat, t, n.normal(mid[1] + ((mid[2] - mid[1]) * (i + 0.5)) / cols, mid[0]));
  }
}
/** u on the corner or the cab side at a depth behind the buffer faces. */
function uAtDepth(n: CabNose, d: number, y: number): number {
  let lo = 1, hi = 4;
  for (let i = 0; i < 24; i++) { const u = (lo + hi) / 2; if (n.at(u, y).d + TIP < d) lo = u; else hi = u; }
  return (lo + hi) / 2;
}
/** The windows and, as delivered, the lamps' fields. */
function windows(m: MeshBuilder, n: CabNose, red: boolean): void {
  for (const k of [-1, 1]) m.scope(k > 0 ? "right" : "left", () => {
    const flip = (y: number, a: number, b: number): [number, number, number] => (k > 0 ? [y, a, b] : [y, -b, -a]);
    for (const [g, mat] of [[0, "rubber"], [0.03, "cabGlass"]] as const) {
      patch(m, n, mat, rounded(SCREEN.y[0] + g, SCREEN.y[1] - g, 0.13 - g).map(([y, e]) => flip(y, n.uAt(SCREEN.in + g + e, y), n.uAt(edgeAt(SCREEN.out, y) - g - e, y))), 5, 0.008 + g * 0.2);
      if (!red) patch(m, n, mat, rounded(CORNER_WINDOW.y[0] + g, CORNER_WINDOW.y[1] - g, 0.09 - g).map(([y, e]) => flip(y, uAtDepth(n, edgeAt(CORNER_WINDOW.front, y) + g + e, y), uAtDepth(n, CORNER_WINDOW.rear - g - e, y))), 5, 0.008 + g * 0.2);
    }
    if (!red) for (const [g, mat] of [[0.055, "ivory"], [0, "red"]] as const)
      patch(m, n, mat, [[LEDGE + 0.004, 0] as Pt, [WHITE[1], 0] as Pt, ...rounded(WHITE[1], 2.07 + g, 0.06 + g, false).slice(1)].map(([y, e]) => flip(y, n.uAt(edgeAt(LAMP_FIELD.in, y) - g + e, y), n.uAt(edgeAt(LAMP_FIELD.out, y) + g - e, y))), 4, g ? 0.006 : 0.024);
  });
}
/** The rebuilt face's grey field: back to an edge leaning forward to its foot. */
const FIELD: Pt = [2.135, 3.1];
const FIELD_BACK: Pt[] = [[2.135, 0.99], [3.1, 1.24]];

/**
 * The delivery livery's curve: the lower edges, by d, of the blue field, of the ivory line and of
 * the blue line under it, from the ledge up to the level lines along the sides; and the blue
 * field's upper edge, rising to the gutter over the corner window.
 */
export const CURVES: { field: Pt[]; ivory: Pt[]; line: Pt[]; top: Pt[] } = {
  field: [[0.8, 1.27], [0.95, 1.42], [1.15, 1.58], [1.45, 1.71], [JOIN, 1.77], [2.1, 1.83], [2.6, 1.868], [3.2, BLUE[0]]],
  ivory: [[0.87, 1.27], [1.03, 1.395], [1.24, 1.53], [1.52, 1.65], [JOIN, 1.695], [2.1, 1.76], [2.6, 1.81], [3.2, LINE[1]]],
  line: [[0.97, 1.27], [1.14, 1.37], [1.36, 1.48], [JOIN, 1.6], [2.1, 1.68], [2.6, 1.725], [3.2, LINE[0]]],
  top: [[0.95, 3.14], [1.2, 3.09], [1.45, 3.0], [JOIN, 2.945], [2.0, 2.915], [2.3, BLUE[1]]],
};

/** The lamp pairs: lat, heights of the white and the red one. */
const LAMP = { lat: 0.975, head: 1.82, tail: 1.535 };

/** The Pflatsch (1974): one rounded hook, the other the same turned half round about its centre, as quads [u, v] in metres, 0.66 by 0.4. */
export const PFLATSCH: readonly Pt[][] = (() => {
  const outer: Pt[] = [[78, 59], [12, 59], [-16, 53], [-34, 38], [-43, 16], [-45, -7]];
  const inner: Pt[] = [[51, 16], [6, 14], [-2, 11], [-6, 6], [-7, 1], [-7, -7]];
  const quads = outer.slice(1).map((_, i): Pt[] => [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!]);
  return [1, -1].flatMap((k) => quads.map((q) => q.map(([x, y]): Pt => [k * x * 0.0042, k * y * 0.0034])));
})();

const fan = (p: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!);
  return out;
};

/** The lamp pairs in their housings, which run back into the round corners. */
function lamps(m: MeshBuilder, n: CabNose, red: boolean): void {
  const at = (d: number): number => n.s.e * (n.s.xTip - (d - TIP));
  const along = (mat: string, r0: Pt[], d0: number, r1: Pt[], d1: number) => (at(d0) < at(d1) ? m.sweep(mat, "x", r0, at(d0), r1, at(d1)) : m.sweep(mat, "x", r1, at(d1), r0, at(d0)));
  const round = (mat: string, k: number, r: number, l: number, y: number, d0: number, d1: number) => { const q = ngon(k, r, 0, -n.s.e * l, y); along(mat, q, d0, q, d1); };
  for (const k of [-1, 1]) m.scope(`lamps ${k}`, () => {
    const l = k * LAMP.lat;
    // the housing's outline, half over and half under the paint's edge; narrower at the back
    const half = (up: boolean, g: number, cut: number): Pt[] => {
      const a = up ? LAMP.head + 0.015 : LAMP.tail - 0.02, r = up ? 0.175 - g : 0.15 - g, out: Pt[] = [];
      for (let i = 0; i <= 6; i++) { const t = (up ? 0 : Math.PI) + (i * Math.PI) / 6; out.push([-n.s.e * l + r * Math.cos(t), a + r * Math.sin(t)]); }
      out.push([-n.s.e * l - (up ? 1 : -1) * (0.165 - g), cut], [-n.s.e * l + (up ? 1 : -1) * (0.165 - g), cut]);
      return out;
    };
    m.scope("housing", () => {
      along(red ? "red" : "ivory", half(true, 0, WHITE[1]), 0.475, half(true, 0.03, WHITE[1]), 0.98);
      along(red ? "white" : "ivory", half(false, 0, WHITE[1]), 0.475, half(false, 0.03, WHITE[1]), 0.98);
    });
    m.scope("head lamp", () => { round("frameSilver", 16, 0.137, l, LAMP.head, 0.42, 0.5); round("lampHead", 16, 0.113, l, LAMP.head, 0.408, 0.43); });
    m.scope("tail lamp", () => { round("frameSilver", 12, 0.085, l, LAMP.tail, 0.435, 0.5); round("lampRed", 12, 0.07, l, LAMP.tail, 0.415, 0.44); });
  });
  m.scope("top lamp", () => {
    // the cowl: a drop seen from ahead, narrowing back into the dome
    const cowl: Pt[] = [[0.06, 3.235], [0.11, 3.32], [0.17, 3.53], [0.155, 3.66], [0.085, 3.735], [0, 3.755], [-0.085, 3.735], [-0.155, 3.66], [-0.17, 3.53], [-0.11, 3.32], [-0.06, 3.235]];
    along(red ? "roofR" : "roofI", cowl, 0.63, cowl.map(([z, y]): Pt => [z * 0.35, 3.72 + (y - 3.235) * 0.16]), 1.72);
    round("frameSilver", 16, 0.137, 0, 3.58, 0.585, 0.64);
    round("lampHead", 16, 0.112, 0, 3.58, 0.573, 0.595);
    round("frameSilver", 12, 0.071, 0, 3.335, 0.605, 0.64);
    round("lampRed", 12, 0.062, 0, 3.335, 0.59, 0.61);
  });
}

/** The ledge's bay, buffers, screw coupling, hoses, heating cable and plough. */
function bufferEnd(m: MeshBuilder, n: CabNose, box: string): void {
  const at = (d: number): number => n.s.e * (n.s.xTip - (d - TIP));
  const z = (l: number): number => -n.s.e * l;
  const b = (mat: string, d0: number, d1: number, y0: number, y1: number, l0: number, l1: number) => block(m, mat, Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), y0, y1, Math.min(z(l0), z(l1)), Math.max(z(l0), z(l1)));
  const P = (d: number, y: number, l: number): Vec3 => [at(d), y, z(l)];
  const hose = (mat: string, r: number, pts: ReadonlyArray<readonly [number, number, number]>) => { for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, P(...pts[i]!), P(...pts[i + 1]!), r, 6); };
  m.scope("bay", () => {
    // the headstock behind the opening, its roof and cheeks
    b("under", 0.62, 0.72, FOOT - 0.18, 1.2, -BAY - 0.04, BAY + 0.04);
    b("under", 0.3, 0.62, 1.135, 1.175, -BAY - 0.04, BAY + 0.04);
    for (const k of [-1, 1]) {
      b(box, 0.265, 0.62, FOOT + 0.004, 1.136, k * BAY, k * (BAY + 0.035));
      // the corner's notch: the box's outer cheek and the wall behind it
      b(box, 0.275, NOTCH.d, FOOT + 0.004, NOTCH.y + 0.006, k * (NOTCH.lat - 0.035), k * (NOTCH.lat + 0.001));
      b("under", NOTCH.d, NOTCH.d + 0.03, FOOT + 0.004, NOTCH.y + 0.02, k * NOTCH.lat, k * 1.325);
      b("under", 0.3, NOTCH.d, NOTCH.y + 0.001, NOTCH.y + 0.012, k * NOTCH.lat, k * 1.27);
    }
  });
  for (const k of [-1, 1]) m.scope(`buffer ${k}`, () => {
    const c = z(k * 0.875), shank = ngon(10, 0.105, 0, c, 1.06), plate: Pt[] = [];
    for (const [su, sv] of [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const) {
      const p: Pt[] = [[0.3, 0.15], [0.288, 0.178], [0.26, 0.19]];
      for (const [u, v] of su * sv > 0 ? p : [...p].reverse()) plate.push([c + su * u, 1.065 + sv * v]);
    }
    const sweep = (mat: string, q: Pt[], d0: number, d1: number) => m.sweep(mat, "x", q, Math.min(at(d0), at(d1)), q, Math.max(at(d0), at(d1)));
    sweep("carbon", shank, 0.04, 0.3);
    sweep("bufferPlate", plate, 0, 0.045);
    // the socket in the notch with its bow
    m.scope("heating socket", () => {
      const l = k * 1.235;
      b("fitting", 0.37, 0.52, 1.0, 1.1, l - 0.055, l + 0.055);
      b("fitting", 0.4, 0.49, 0.912, 1.0, l - 0.035, l + 0.035);
      hose("fitting", 0.012, [[0.36, 1.12, l - 0.075], [0.36, 0.98, l - 0.075], [0.37, 0.93, l - 0.03], [0.37, 0.93, l + 0.03], [0.36, 0.98, l + 0.075], [0.36, 1.12, l + 0.075]]);
    });
  });
  m.scope("coupling", () => {
    b("steel", 0.16, 0.66, 0.99, 1.1, -0.06, 0.06);
    b("steel", 0.1, 0.18, 1.0, 1.2, -0.04, 0.04);
    for (const l of [-0.075, 0.075]) m.rod("steel", P(0.17, 1.06, l), P(0.2, 0.68, l), 0.02, 6);
    b("steel", 0.15, 0.25, 0.79, 0.86, -0.11, 0.11);
    b("steel", 0.15, 0.25, 0.62, 0.7, -0.12, 0.12);
    m.rod("steel", P(0.2, 0.86, 0), P(0.2, 0.44, 0), 0.018, 6);
  });
  m.scope("hoses", () => {
    // the brake and main pipes, two and two, hanging and hooked back; yellow-tipped cocks
    for (const [l, k] of [[0.3, 1], [0.43, 1], [-0.27, -1], [-0.4, -1]] as const) {
      b("fitting", 0.4, 0.6, 0.99, 1.06, l - 0.035, l + 0.035);
      hose("carbon", 0.028, [[0.42, 1.02, l], [0.3, 0.9, l + k * 0.04], [0.28, 0.72, l + k * 0.05], [0.34, 0.58, l], [0.44, 0.54, l - k * 0.1]]);
    }
    for (const k of [-1, 1]) { hose("steel", 0.014, [[0.5, 0.95, k * 0.62], [0.46, 0.72, k * 0.64]]); b("cock", 0.44, 0.48, 0.62, 0.72, k * 0.64 - 0.018, k * 0.64 + 0.018); }
    // the heating cable looped from its socket to the plug under the buffer
    hose("carbon", 0.022, [[0.44, 0.9, -1.235], [0.42, 0.6, -1.22], [0.4, 0.42, -1.12], [0.4, 0.33, -0.95], [0.4, 0.4, -0.78], [0.42, 0.62, -0.73]]);
    b("carbon", 0.37, 0.47, 0.62, 0.86, -0.775, -0.685);
  });
  m.scope("plough", () => {
    // one deep plate between the wheels, bowed in plan, its foot ahead of its head
    const ls = [-1.16, -0.82, -0.42, 0, 0.42, 0.82, 1.16], back = [0.62, 0.3, 0.08, 0, 0.08, 0.3, 0.62];
    for (let i = 0; i + 1 < ls.length; i++) {
      const p = (k: number, y: number, d: number): Vec3 => P(d + back[k]!, y, ls[k]!);
      m.slab("plough", [p(i, 0.12, 0.68), p(i + 1, 0.12, 0.68), p(i + 1, 0.5, 0.86), p(i, 0.5, 0.86)], [-n.s.e * 0.03, 0, 0]);
    }
    for (const l of [-0.62, 0.62]) b("under", 1.02, 1.14, 0.42, FOOT + 0.02, l - 0.05, l + 0.05);
    b("under", 0.72, 1.6, 0.62, FOOT + 0.02, -0.66, 0.66);
    for (const k of [-1, 1]) b("under", 0.68, 1.62, 0.74, FOOT + 0.02, k * 0.74, k * 1.15);
  });
}

/** The face: the red and grey rebuild, or the delivery state with its glazed corners, with the car's number. */
export function face(red: boolean, number: string): SeriesCabFace {
  const onLedge = (q: NoseQuery) => q.y <= LEDGE && Math.abs(q.u) >= 0.9999;
  const m = (d: number): number => d + TIP;
  const paint: NoseLayer[] = red
    ? [
      { mat: "umbra", name: "grey field", where: { y: FIELD }, inside: (q) => q.y >= FIELD[0] && q.y <= FIELD[1] && inRoundRect(Math.max(0, m(q.d) - edgeAt(FIELD_BACK, q.y) + 1), q.y, 0, (FIELD[0] + FIELD[1]) / 2, 1, (FIELD[1] - FIELD[0]) / 2, 0.1) },
    ]
    : [
      { mat: "ivory", name: "ledge side", where: { y: [0, LEDGE] }, inside: onLedge },
      { mat: "ivory", name: "side", where: { y: [LEDGE, 1.9] }, inside: (q) => m(q.d) >= CURVES.field[0]![0] && q.y >= LEDGE && q.y <= edgeAt(CURVES.field, m(q.d)) },
      { mat: "blue", name: "curve", where: { y: [LEDGE, 1.9] }, inside: (q) => m(q.d) >= CURVES.ivory[0]![0] && q.y >= LEDGE && q.y >= (m(q.d) < CURVES.line[0]![0] ? LEDGE : edgeAt(CURVES.line, m(q.d))) && q.y <= edgeAt(CURVES.ivory, m(q.d)) },
      { mat: "ivory", name: "under the gutter", where: { y: [2.8, 3.14] }, inside: (q) => m(q.d) >= CURVES.top[0]![0] && q.y <= 3.14 && q.y >= edgeAt(CURVES.top, m(q.d)) },
    ];
  const layers: NoseLayer[] = [
    ...paint,
    { mat: NOSE_HOLE, name: "bay", where: { face: true, y: [0, 1.14] }, inside: (q) => q.y <= 1.14 && Math.abs(q.u) <= 0.6001 },
    { mat: NOSE_HOLE, name: "notch", where: { face: true, y: [0, NOTCH.y] }, inside: (q) => q.y <= NOTCH.y && Math.abs(q.u) >= 0.9999 && m(q.d) <= NOTCH.d },
  ];
  const bands: Array<[number, number, string]> = red
    ? [[0, WHITE[0], "red"], [WHITE[0], WHITE[1], "white"], [WHITE[1], 9, "red"]]
    : [[0, 1.14, "blue"], [1.14, LEDGE, "ivory"], [LEDGE, 3.14, "blue"], [3.14, EAVE[0], "ivory"], [EAVE[0], EAVE[1], "blue"], [EAVE[1], 9, "ivory"]];
  return {
    dJoin: JOIN - TIP, dSide: 1.3, reach: TIP, roofFrom: 3.225, first: 3.2, tolerance: red ? 0.014 : 0.022, cols: [5, 4, 1, 1], rowCrossings: true, wrap: true,
    profile: PROFILE, bulge: BOW, corner: CORNER, cornerDepth: DEPTH, lowerHalf: [[FOOT, W]],
    rows: [FOOT, WHITE[0], LEDGE, WHITE[1], 2.17, 2.6, 3.04, 3.14, 3.165, 3.205, 3.225, 3.36, 3.456, 3.53, 3.61, 3.68, 3.735, 3.78, CROWN],
    bands: () => bands, lodBands: bands, panes: [], layers,
    lodGlass: { hw: 1.05, y: [2.2, 3.02] },
    lod: { profile: PROFILE, corner: CORNER, cornerDepth: DEPTH, bulge: BOW, rows: [FOOT, LEDGE, 2.17, 3.04, 3.225, 3.53, CROWN] },
    fittings: (mb, n) => {
      const decal = (mat: string, quads: readonly Pt[][], l: number, y: number) => {
        const t: Pt[] = [];
        for (const q of quads) for (const [u, v] of fan(q)) t.push([l + u, y + v]);
        n.decal(mat, t, 0.007);
      };
      mb.scope("windows", () => windows(mb, n, red));
      mb.scope("emblem", () => decal("emblem", PFLATSCH, 0.01, 1.87));
      mb.scope("number", () => n.decal("faceNumber", strokeText(number, -0.5, red ? 1.455 : 1.42, 0.125, 0.078, 0.0235, false, 0.02), 0.007));
      lamps(mb, n, red);
      mb.scope("wipers", () => {
        for (const k of [-1, 1]) {
          const p = (l: number, y: number, up: number): Vec3 => { const f = n.frameAt(k * l, y); return [f.p[0] + f.n[0] * up, f.p[1] + f.n[1] * up, f.p[2] + f.n[2] * up]; };
          mb.rod("carbon", p(0.56, 3.13, 0.0), p(0.56, 3.13, 0.06), 0.03, 8);
          mb.rod("carbon", p(0.56, 3.12, 0.05), p(0.93, 2.7, 0.045), 0.013, 5);
          mb.rod("carbon", p(0.6, 3.1, 0.05), p(0.93, 2.76, 0.045), 0.008, 4);
          mb.rod("carbon", p(0.925, 2.98, 0.03), p(0.93, 2.42, 0.03), 0.013, 5);
        }
      });
      bufferEnd(mb, n, red ? "red" : "blue");
    },
  };
}
