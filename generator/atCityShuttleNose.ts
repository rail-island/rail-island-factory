// The cab of the OBB double-deck driving trailer (class 86-33): a wide, nearly upright red face with a
// folded corner each side, the raked windscreen, the cap over it and the round dome of the roof behind
// the cap's level edge. Measured with cameras fitted jointly to five photographs - head-on at Graz
// (86-33 100), both front corners (102, 033) and the cityjet repaint (113, 097) - to 1 to 3 px
// (assets/obb-cityshuttle-dd/SOURCES.md, docs/models/austria-units.md). Heights above the rail, d metres
// behind the buffers' faces, z across; the published lengths and the 4.632 m crown set the scale.
//
// Every height v has a plan curve: a nearly flat front out to the crease, the corner's facet back to the
// seam where the car has its full width, then the straight side to the join with the coach body. The
// paint lies on a flat chart (u, v) of it, u the way out along that curve, and cuts the skin exactly
// (atWestbahnKissPaint.ts).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { areaOf, between, cutCell, fit, type Field } from "./atWestbahnKissPaint.ts";
import { obbLogo } from "./atCityShuttleText.ts";

export type Paint = "cityShuttle" | "cityjet";
type At = (d: number) => number;

/** The body's section, [y, half width]: upright to the upper deck's sills, then curving in to the crown. */
export const SECTION: readonly Pt[] = [
  [3.25, 1.4], [3.4, 1.398], [3.6, 1.36], [3.82, 1.292], [4.035, 1.203], [4.11, 1.145], [4.28, 0.95], [4.42, 0.76], [4.51, 0.6], [4.58, 0.4], [4.632, 0],
];
/** The paint's edge between the side and the grey roof; the hem over the bogies; the fold above it. */
export const EDGE = 4.11;
export const HEM = 1.02;
export const FOLD = 1.195;
/** The nose's join with the coach body, just ahead of the first window. */
export const JOIN = 3.72;
const CROWN = 4.632;

/** The centre line, [v, d]: tucked in under the crease at 1.45 m, upright to the ledge, 32 degrees back over the glass, the cap, the dome. */
const CENTRE: readonly Pt[] = [
  [1.2, 1.1], [1.43, 0.8], [1.5, 0.7], [1.76, 0.68], [2.0, 0.69], [2.345, 0.72], [2.42, 0.76], [3.25, 1.345], [3.45, 1.49], [EDGE, 2.03], [4.28, 2.13], [4.42, 2.26], [4.51, 2.38], [4.58, 2.52], [CROWN, 2.8],
];
/** The crease beside the lamps and the windscreen: [v, z], [v, d]. */
const CREASE_Z: readonly Pt[] = [[1.2, 1.02], [1.43, 1.08], [1.5, 1.1], [1.76, 1.12], [2.345, 1.13], [3.25, 1.13], [EDGE, 0.95], [4.28, 0.79], [4.42, 0.62], [4.51, 0.48], [4.58, 0.3], [CROWN, 0]];
const CREASE_D: readonly Pt[] = [[1.2, 1.17], [1.43, 0.86], [1.5, 0.78], [1.76, 0.77], [2.345, 0.8], [2.42, 0.83], [3.25, 1.425], [EDGE, 2.05], [4.28, 2.16], [4.42, 2.3], [4.51, 2.42], [4.58, 2.56], [CROWN, 2.8]];
/** The seam behind the corner's facet, where the full width begins, [v, d]. */
const SEAM: readonly Pt[] = [[1.2, 1.3], [2.36, 1.56], [3.25, 1.78], [EDGE, 2.08], [4.28, 2.23], [4.42, 2.38], [4.51, 2.5], [4.58, 2.63], [CROWN, 2.805]];

const half = (v: number): number => (v <= 3.25 ? 1.4 : edgeAt(SECTION, v));
/** The plan at height v: the crease, the seam's half width, the depths and the facet's length on the chart. */
interface Plan { zc: number; hw: number; d0: number; dc: number; ds: number; run: number }
function plan(v: number): Plan {
  const hw = Math.max(0.004, half(v)), zc = Math.max(0.002, Math.min(edgeAt(CREASE_Z, v), hw * 0.9)), d0 = edgeAt(CENTRE, v), dc = edgeAt(CREASE_D, v), ds = edgeAt(SEAM, v);
  return { zc, hw, d0, dc, ds, run: Math.hypot(ds - dc, hw - zc) };
}
/** The facet bulges a little outward: share of its width at share t of its depth. */
const BULGE = 1.6;
const wide = (t: number): number => 1 - (1 - t) ** BULGE;

/** A point of the nose at chart place (u, v): [d, y, z >= 0]. */
export function nosePoint(u: number, v: number): Vec3 {
  const p = plan(v);
  if (u <= p.zc) return [p.d0 + (p.dc - p.d0) * (Math.max(0, u) / p.zc) ** 2.5, v, Math.max(0, u)];
  if (u >= p.zc + p.run) return [p.ds + u - p.zc - p.run, v, p.hw];
  const t = (u - p.zc) / p.run;
  return [p.dc + (p.ds - p.dc) * t, v, p.zc + (p.hw - p.zc) * wide(t)];
}
/** The chart place of the point z across at height y, on the front and the corner. */
export function ofFront(z: number, y: number): Pt {
  const p = plan(y);
  if (z <= p.zc) return [z, y];
  const q = Math.min(1, (z - p.zc) / (p.hw - p.zc));
  return [p.zc + p.run * (1 - (1 - q) ** (1 / BULGE)), y];
}
/** The chart place of the point d behind the buffers at height y, on the corner and the side. */
export function ofSide(d: number, y: number): Pt {
  const p = plan(y);
  if (d >= p.ds) return [p.zc + p.run + d - p.ds, y];
  return [p.zc + p.run * Math.max(0, (d - p.dc) / (p.ds - p.dc)), y];
}

// ---------------------------------------------------------------------------
// the paint

const ROWS: readonly number[] = [1.2, 1.43, 1.5, 1.76, 2.345, 2.42, 2.84, 3.25, 3.4, 3.6, 3.82, 4.035, EDGE, 4.28, 4.42, 4.51, 4.58, CROWN];
type Edge = (y: number) => number;
/** A field between two edges, chart u by height, split at the skin's own rows so that both edges run true. */
function strip(y0: number, y1: number, left: Edge, right: Edge, more: readonly number[] = []): Pt[][] {
  const ys = [y0, ...[...ROWS, ...more].filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1].sort((a, b) => a - b);
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    out.push([[left(a), a], [right(a), a], [right(b), b], [left(b), b]]);
  }
  return out;
}
const atZ = (z: number): Edge => (y) => ofFront(z, y)[0];
const atD = (d: number): Edge => (y) => ofSide(d, y)[0];
const slanted = (line: readonly Pt[]): Edge => (y) => ofSide(edgeAt(line, y), y)[0];
const CORNER: Edge = (y) => { const p = plan(y); return p.zc + p.run; };
const REAR: Edge = (y) => ofSide(JOIN + 0.05, y)[0];
const NONE: Edge = () => -0.01;

/** The windscreen's opening; the lamp panels, set 3 cm into the face; the cab's side pane. */
const SCREEN = { z: 1.09, y0: 2.42, y1: 3.235 } as const;
export const PANEL = { z0: 0.45, z1: 1.09, y0: 1.5, y1: 1.755, deep: 0.03 } as const;
const PANE: readonly [number, number, number, number] = [2.48, 2.79, 2.43, 3.14];

/** What both liveries share, on top: the panels' openings, the grille, the marker lamp, the windscreen. */
function shared(): Field[] {
  return [
    { mat: "", parts: strip(PANEL.y0, PANEL.y1, atZ(PANEL.z0), atZ(PANEL.z1)) },
    { mat: "comb", parts: strip(1.53, 1.75, NONE, atZ(0.145)) },
    { mat: "lampHead", parts: strip(3.41, 3.5, NONE, atZ(0.07)) },
    { mat: "lampPlate", parts: strip(3.375, 3.53, NONE, atZ(0.14)) },
    { mat: "vent", parts: strip(3.85, 3.97, atZ(0.29), atZ(0.425)) },
    { mat: "screenGlass", parts: strip(SCREEN.y0 + 0.045, SCREEN.y1 - 0.04, NONE, atZ(SCREEN.z - 0.045)) },
  ];
}

/** CityShuttle: red face and cap, the grey belt of the windscreen running back over the cab's side window. */
function cityShuttleFields(): Field[] {
  return [
    ...shared(),
    { mat: "frameBlack", parts: strip(SCREEN.y0, SCREEN.y1, NONE, atZ(SCREEN.z)) },
    { mat: "cabGlass", parts: strip(PANE[2], PANE[3], atD(PANE[0]), atD(PANE[1])) },
    { mat: "frameBlack", parts: strip(PANE[2] - 0.04, PANE[3] + 0.04, atD(PANE[0] - 0.05), atD(PANE[1] + 0.04)) },
    { mat: "bandG", parts: strip(2.345, 3.25, NONE, (y) => ofSide(2.9, y)[0]) },
    { mat: "seam", parts: strip(2.322, 2.345, NONE, CORNER) },
    { mat: "red", parts: strip(1.2, EDGE, NONE, CORNER) },
    { mat: "roofG", parts: strip(EDGE, CROWN + 0.01, NONE, REAR) },
  ];
}

/** The cityjet's red line: out along the crease to the cap's shoulder, then back to the roof's edge, [y, d] by its outer edge. */
const LINE_OUT: readonly Pt[] = [[3.4, 1.69], [3.6, 1.83], [3.82, 2.03], [4.035, 2.3], [EDGE, 2.46], [4.2, 2.8], [4.28, 2.88], [CROWN, 2.9]];
const LINE_IN: readonly Pt[] = [[3.4, 1.62], [3.6, 1.75], [3.82, 1.94], [4.035, 2.2], [EDGE, 2.35], [4.2, 2.68], [4.28, 2.88], [CROWN, 2.9]];
/** The cab window's black wedge, [y, d] of its front and rear edges: the point low by the red line, the top under the roof's curve. */
const WEDGE_FRONT: readonly Pt[] = [[2.14, 1.0], [2.2, 0.99], [2.6, 1.32], [3.02, 1.66], [3.09, 1.75], [3.125, 1.84]];
const WEDGE_REAR: readonly Pt[] = [[2.14, 1.02], [2.22, 1.56], [2.36, 2.84], [3.125, 3.175]];
/** The top of the red, [d, y]: level round the front, rising along the side. */
const RED_TOP: readonly Pt[] = [[1.52, 2.0], [2.3, 2.14], [3.0, 2.24], [JOIN + 0.05, 2.325]];

/** cityjet: red below, white over it, the black cap and dome inside a red line, the wedge of the cab's side window. */
function cityjetFields(): Field[] {
  const lean = (y: number): number => Math.max(0, (y - 2.42) / 0.83);
  const out: Edge = (y) => (y < 3.3 ? plan(y).zc + 0.09 + 0.12 * lean(y) : slanted(LINE_OUT)(y)), inner: Edge = (y) => (y < 3.3 ? plan(y).zc + 0.015 + 0.115 * lean(y) : slanted(LINE_IN)(y));
  const more = [2.14, 2.2, 2.22, 2.36, 2.6, 3.02, 3.09, 3.125, 4.2];
  const top: Pt[] = [...[0, 0.6, 1.12, 1.25].map((z): Pt => ofFront(z, 1.92 + z * 0.012)), ...RED_TOP.map(([d, y]): Pt => ofSide(d, y))];
  return [
    ...shared(),
    { mat: "frameBlack", parts: strip(2.425, 4.2, NONE, inner, more) },
    { mat: "frameBlack", parts: strip(4.2, CROWN + 0.01, NONE, inner, more) },
    { mat: "red", parts: strip(2.35, CROWN + 0.01, NONE, out, more) },
    { mat: "cabGlass", parts: strip(2.42, 3.07, (y) => ofSide(Math.max(1.84, edgeAt(WEDGE_FRONT, y) + 0.09), y)[0], atD(2.8), more) },
    { mat: "frameBlack", parts: strip(2.14, 3.125, slanted(WEDGE_FRONT), slanted(WEDGE_REAR), more) },
    { mat: "red", parts: [...strip(1.2, 1.76, NONE, REAR), ...between(top, top.map((p): Pt => [p[0], 1.76]))] },
    { mat: "roofG", parts: strip(EDGE, CROWN + 0.01, NONE, REAR) },
  ];
}

const SHARES: readonly number[] = [0, 0.4, 0.7, 0.88, 1];
const FACET: readonly number[] = [0.12, 0.28, 0.48, 0.72, 1];
function column(v: number, j: number): number {
  const p = plan(v);
  if (j < SHARES.length) return p.zc * SHARES[j]!;
  if (j < SHARES.length + FACET.length) return p.zc + p.run * FACET[j - SHARES.length]!;
  return p.zc + p.run + JOIN - p.ds;
}
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];

/** The skin: every grid triangle cut by the paint. */
function skin(m: MeshBuilder, X: At, paint: Paint): void {
  const fields = fit(paint === "cityjet" ? cityjetFields() : cityShuttleFields()), found = new Map<string, Vec3[]>(), cols = SHARES.length + FACET.length + 1;
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < cols; j++) {
    const v0 = ROWS[i]!, v1 = ROWS[i + 1]!;
    const a: Pt = [column(v0, j), v0], b: Pt = [column(v0, j + 1), v0], c: Pt = [column(v1, j + 1), v1], d: Pt = [column(v1, j), v1];
    for (const t of [[a, b, c], [a, c, d]] as Pt[][]) {
      const area = areaOf(t);
      if (area < 1e-6) continue;
      const P = t.map((q) => nosePoint(q[0], q[1]));
      const at = (q: Pt): Vec3 => {
        const k1 = areaOf([t[0]!, q, t[2]!]) / area, k2 = areaOf([t[0]!, t[1]!, q]) / area, k0 = 1 - k1 - k2;
        return [P[0]![0] * k0 + P[1]![0] * k1 + P[2]![0] * k2, P[0]![1] * k0 + P[1]![1] * k1 + P[2]![1] * k2, P[0]![2] * k0 + P[1]![2] * k1 + P[2]![2] * k2];
      };
      cutCell(t, fields, "body", (mat, poly) => {
        if (mat === "") return;
        const list = found.get(mat) ?? [];
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
        found.set(mat, list);
      });
    }
  }
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const place = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]];
      const a = place(list[i]!), b = place(list[i + 1]!), c = place(list[i + 2]!), n = cross(sub(b, a), sub(c, a));
      const k = n[0] * ((a[0] + b[0] + c[0]) / 3 - X(3.4)) + n[1] * ((a[1] + b[1] + c[1]) / 3 - 2.2) + (n[2] * (a[2] + b[2] + c[2])) / 3 < 0 ? -1 : 1;
      m.facets(mat, [a, b, c], [n[0] * k, n[1] * k, n[2] * k]);
    }
  });
}

/** A point `proud` off the skin at chart place (u, v) on side s (u may run negative across the centre line). */
function off(X: At, u: number, v: number, s: number, proud: number): Vec3 {
  const q = Math.abs(u), sd = u < 0 ? -s : s, h = 0.02, p = nosePoint(q, v);
  const n = cross(sub(nosePoint(q + h, v), nosePoint(Math.max(0, q - h), v)), sub(nosePoint(q, Math.min(CROWN, v + h)), nosePoint(q, Math.max(1.2, v - h))));
  const l = Math.hypot(n[0], n[1], n[2]) || 1, k = ((n[0] * (p[0] - 3.4) + n[1] * (p[1] - 2.2) + n[2] * p[2] < 0 ? -1 : 1) / l) * proud;
  return [X(p[0] + n[0] * k), p[1] + n[1] * k, sd * (p[2] + n[2] * k)];
}

// ---------------------------------------------------------------------------
// what stands on the skin

const quad = (z0: number, z1: number, y0: number, y1: number): Pt[] => [[z0, y0], [z1, y0], [z1, y1], [z0, y0], [z1, y1], [z0, y1]];

function details(m: MeshBuilder, X: At, paint: Paint, number: string): void {
  const e = Math.sign(X(0) - X(1)), jet = paint === "cityjet";
  // r runs to the right of a viewer facing the train, which is z = -e
  const at = (r: number, y: number, proud: number): Vec3 => { const q = ofFront(Math.abs(r), y); return off(X, r < 0 ? -q[0] : q[0], y, -e, proud); };
  const face = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([r, y]) => at(r, y, proud)), [e, 0.2, 0]);
  const text = (mat: string, word: string, r: number, y: number, h: number, w: number, gap: number, stroke: number): void => face(mat, strokeText(word, r, y, h, w, gap, false, stroke), 0.005);
  m.scope("lamps", () => {
    for (const s of [1, -1]) {
      const p = (z: number, y: number, deep: number): Vec3 => { const q = nosePoint(ofFront(z, y)[0], y); return [X(q[0] + deep), y, s * z]; };
      const { z0, z1, y0, y1, deep } = PANEL;
      // the riveted panel at the back of its recess, and the recess's four sides
      const c: Vec3[] = [p(z0, y0, deep), p(z1, y0, deep), p(z1, y1, deep), p(z0, y1, deep)], o: Vec3[] = [p(z0, y0, 0), p(z1, y0, 0), p(z1, y1, 0), p(z0, y1, 0)];
      m.facets("redDeep", [c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!], [e, 0, 0]);
      const inward: Vec3[] = [[0, 1, 0], [0, 0, -s], [0, -1, 0], [0, 0, s]];
      for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; m.facets("redDeep", [o[k]!, o[j]!, c[j]!, o[k]!, c[j]!, c[k]!], inward[k]!); }
      const plate = (mat: string, za: number, zb: number, ya: number, yb: number, d: number): void => m.facets(mat, [p(za, ya, d), p(zb, ya, d), p(zb, yb, d), p(za, ya, d), p(zb, yb, d), p(za, yb, d)], [e, 0, 0]);
      for (const z of [0.691, 0.947]) {
        const outer = z > 0.8, x = nosePoint(z, 1.64)[0];
        block(m, "lampPlate", Math.min(X(x + deep), X(x + 0.004)), Math.max(X(x + deep), X(x + 0.004)), 1.555, 1.725, ...side(s, z - 0.105, z + 0.105));
        const f = X(x), put = (mat: string, za: number, zb: number, ya: number, yb: number, d: number): void => m.facets(mat, [[f + e * d, ya, s * za], [f + e * d, ya, s * zb], [f + e * d, yb, s * zb], [f + e * d, ya, s * za], [f + e * d, yb, s * zb], [f + e * d, yb, s * za]], [e, 0, 0]);
        put(outer ? "lampHead" : "lampTail", z - 0.082, z + 0.082, 1.575, 1.705, 0);
        // the rows of diodes
        for (const w of [-0.027, 0.027]) put(outer ? "lampRim" : "lampTailRim", z + w - 0.004, z + w + 0.004, 1.575, 1.705, 0.003);
        put(outer ? "lampRim" : "lampTailRim", z - 0.082, z + 0.082, 1.636, 1.644, 0.005);
      }
      for (const z of [0.48, 0.56, 1.075]) for (const y of [1.525, 1.63, 1.73]) plate("rivet", z - 0.008, z + 0.008, y - 0.008, y + 0.008, deep - 0.003);
    }
  });
  m.scope("grilles", () => {
    // the honeycomb between the lamps as crossed bars, slats over the cap's two vents
    for (let k = 0; k < 5; k++) face("combBar", quad(-0.12 + k * 0.06 - 0.007, -0.12 + k * 0.06 + 0.007, 1.54, 1.74), 0.004);
    for (let k = 0; k < 4; k++) face("combBar", quad(-0.14, 0.14, 1.565 + k * 0.05, 1.577 + k * 0.05), 0.006);
    for (const s of [1, -1]) for (let k = 0; k < 3; k++) face(jet ? "lampPlate" : "combBar", quad(s * 0.357 - 0.055, s * 0.357 + 0.055, 3.872 + k * 0.033, 3.885 + k * 0.033), 0.004);
  });
  m.scope("lettering", () => {
    if (jet) {
      face("red", obbLogo(0.12).map(([u, v]): Pt => [u - 0.12, 2.0 + v]), 0.005);
      text("numberG", number, 0.22, 3.64, 0.075, 0.045, 0.013, 0.013);
      // the square operator's mark over the screen's inner corner
      face("red", quad(-0.12, 0.0, 3.6, 3.69), 0.005); face("white", quad(0.0, 0.07, 3.6, 3.69), 0.005);
    } else {
      face("white", obbLogo(0.16).map(([u, v]): Pt => [u - 0.24, 1.895 + v]), 0.005);
      text("white", number, 0.42, 1.795, 0.085, 0.048, 0.013, 0.016);
    }
    // the glass's upright bar, off the middle
    face("frameBlack", quad(-0.262, -0.242, 2.465, 3.195), 0.004);
  });
  m.scope("handrails", () => {
    const rail = jet ? "railDark" : "rail";
    for (const s of [1, -1]) {
      m.rod(rail, at(s * 0.14, 2.292, 0.05), at(s * 1.1, 2.292, 0.05), 0.013, 5);
      m.rod(rail, at(s * 1.13, 2.24, 0.05), at(s * 1.13, 1.5, 0.05), 0.013, 5);
      m.rod(rail, at(s * 1.13, 1.5, 0.05), at(s * 1.08, 1.26, 0.04), 0.013, 5);
      for (const [r, y] of [[0.14, 2.292], [1.1, 2.292], [1.13, 2.23], [1.08, 1.27]] as Pt[]) m.rod(rail, at(s * r, y, 0), at(s * r, y, 0.05), 0.011, 4);
    }
    // the camera in the gap between the two upper rails, the socket box on the viewer's left, a cable on the right
    const box = (mat: string, r0: number, r1: number, y0: number, y1: number, d: number): void => { const x = nosePoint(Math.abs(r0), y0)[0], z = [-e * r0, -e * r1]; block(m, mat, Math.min(X(x - d), X(x + 0.02)), Math.max(X(x - d), X(x + 0.02)), y0, y1, Math.min(...z), Math.max(...z)); };
    box("lampPlate", -0.21, -0.12, 2.24, 2.33, 0.09);
    if (!jet) box("redDeep", -1.03, -0.86, 2.03, 2.22, 0.11);
    m.rod("hose", at(0.3, 1.74, 0.02), at(0.34, 1.6, 0.03), 0.014, 4);
    m.rod("hose", at(0.34, 1.6, 0.03), at(0.2, 1.47, 0.03), 0.014, 4);
  });
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      const root = at(s * 0.49, 3.49, 0.03), tip = at(s * 0.98, 2.86, 0.03);
      m.rod("frameBlack", at(s * 0.49, 3.49, 0), at(s * 0.49, 3.49, 0.05), 0.03, 6);
      m.rod("frameBlack", root, tip, 0.012, 4);
      m.rod("frameBlack", at(s * 0.52, 3.49, 0.03), at(s * 0.99, 2.92, 0.03), 0.009, 4);
      m.rod("frameBlack", at(s * 0.88, 3.17, 0.018), at(s * 1.02, 2.56, 0.018), 0.013, 4);
    }
  });
  m.scope("horn", () => {
    m.prism("roofFit", ngon(8, 0.085, 0, X(2.12), 0), 4.12, 4.3);
    m.loft("roofFit", ngon(8, 0.085, 0, X(2.12), 0), 4.3, ngon(8, 0.05, 0, X(2.16), 0), 4.42, true);
    m.rod("roofFit", [X(2.16), 4.42, 0], [X(2.16), 4.56, 0], 0.022, 6);
  });
  // the CityShuttle's mirror housings beside the cab window, seen from ahead as tall grey boxes
  if (!jet) m.scope("mirrors", () => {
    for (const s of [1, -1]) {
      const ring: Pt[] = [[X(1.76), s * 1.36], [X(1.7), s * 1.51], [X(1.8), s * 1.545], [X(2.46), s * 1.47], [X(2.46), s * 1.36]];
      const wound = areaOf(ring) < 0 ? ring : [...ring].reverse();
      m.prism("mirrorG", wound, 2.44, 3.12);
      m.cap("mirrorG", wound, 2.44, false);
    }
  });
  else m.scope("cab camera", () => { for (const s of [1, -1]) block(m, "frameBlack", Math.min(X(1.95), X(2.12)), Math.max(X(1.95), X(2.12)), 3.13, 3.2, ...side(s, 1.38, 1.47)); });
}

/** The lower side: the pale strip under the red face back to the join, its fold's fine line. */
function lowerSide(m: MeshBuilder, X: At, paint: Paint): void {
  const mat = paint === "cityjet" ? "red" : "body";
  m.scope("lower side", () => {
    for (const s of [1, -1]) {
      const q = (a: Pt, b: Pt, c: Pt, d: Pt): void => { const P = [a, b, c, d].map(([dd, y]): Vec3 => [X(dd), y, s * (y < 1.1 ? 1.385 : 1.4)]); m.facets(mat, [P[0]!, P[1]!, P[2]!, P[0]!, P[2]!, P[3]!], [0, 0, s]); };
      q([0.7, HEM], [1.3, HEM], [1.3, 1.165], [0.7, 1.165]);
      q([1.3, HEM], [JOIN, HEM], [JOIN, 1.2], [1.3, 1.2]);
      const f = (y: number): Vec3[] => [[X(1.36), y, s * 1.403], [X(JOIN), y, s * 1.403]];
      const a = f(FOLD - 0.006), b = f(FOLD + 0.006);
      m.facets("seam", [a[0]!, a[1]!, b[1]!, a[0]!, b[1]!, b[0]!], [0, 0, s]);
    }
    // the floor over the leading bogie
    block(m, "under", Math.min(X(1.32), X(JOIN)), Math.max(X(1.32), X(JOIN)), HEM + 0.002, 1.19, -1.383, 1.383);
  });
}

// ---------------------------------------------------------------------------
// the headstock and what hangs from it

/** A plate or box standing upright, its plan [d, z] on the +z side mirrored to -z. */
function planBox(m: MeshBuilder, X: At, mat: string, plan0: readonly Pt[], y0: number, plan1: readonly Pt[], y1: number): void {
  const ring = (p: readonly Pt[]): Pt[] => [...p.map(([d, z]): Pt => [X(d), z]), ...[...p].reverse().map(([d, z]): Pt => [X(d), -z])];
  const a = ring(plan0), b = ring(plan1), turn = areaOf(a) > 0;
  const wind = (r: Pt[]): Ring => (turn ? [...r].reverse() : r);
  m.loft(mat, wind(a), y0, wind(b), y1, true);
  m.cap(mat, wind(a), y0, false);
}

function headstock(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  m.scope("headstock", () => {
    // the beam with its folded corners, the tread plate on it closing the gutter under the red face
    const beam: Pt[] = [[0.64, 1.3], [0.76, 1.38], [1.5, 1.38]];
    planBox(m, X, "beamG", beam, 0.62, beam, 1.014);
    planBox(m, X, "beamG", [[0.62, 1.31], [0.7, 1.383], [1.31, 1.383]], 1.018, [[0.62, 1.31], [0.7, 1.383], [1.31, 1.383]], 1.196);
    // the dark opening between the buffers with the draw gear's plates
    block(m, "pit", ...span(0.612, 0.638), 0.66, 1.15, -0.5, 0.5);
    for (const z of [-0.36, 0.36]) block(m, "beamG", ...span(0.55, 0.611), 0.7, 1.13, z - 0.05, z + 0.05);
    block(m, "beamG", ...span(0.56, 0.611), 1.06, 1.13, -0.3, 0.3);
    block(m, "beamG", ...span(0.56, 0.611), 0.7, 0.78, -0.3, 0.3);
  });
  m.scope("buffers", () => {
    for (const s of [1, -1]) {
      const c = ngon(12, 0.15, 0, s * 0.94, 1.05), t = ngon(12, 0.1, 0, s * 0.94, 1.05);
      const [a, b] = span(0.24, 0.63), [p, q] = span(0.05, 0.24);
      m.sweep("beamG", "x", c, a, c, b);
      m.sweep("plateG", "x", t, p, t, q);
      // the plate: wide, its inner edge slanting out as it rises
      const pl: Ring = [[s * 0.56, 0.9], [s * 0.6, 0.865], [s * 1.18, 0.865], [s * 1.23, 0.91], [s * 1.23, 1.19], [s * 1.19, 1.235], [s * 0.74, 1.235], [s * 0.695, 1.205]];
      const [u, v] = span(0, 0.05), w = s > 0 ? pl : [...pl].reverse();
      m.sweep("bufferG", "x", w, u, w, v);
    }
  });
  m.scope("coupling", () => {
    // the hook, the screw coupling hanging in its shackle, the yellow handle
    block(m, "steel", ...span(0.3, 0.612), 0.98, 1.05, -0.045, 0.045);
    block(m, "steel", ...span(0.26, 0.36), 1.0, 1.12, -0.04, 0.04);
    for (const s of [1, -1]) m.rod("steel", [X(0.42), 1.0, s * 0.075], [X(0.44), 0.62, s * 0.06], 0.02, 5);
    m.rod("steel", [X(0.44), 0.63, -0.12], [X(0.44), 0.63, 0.12], 0.035, 6);
    m.rod("steel", [X(0.44), 0.63, 0], [X(0.46), 0.4, 0], 0.026, 6);
    m.rod("steel", [X(0.46), 0.4, -0.13], [X(0.46), 0.4, 0.13], 0.035, 6);
    m.rod("cockYellow", [X(0.36), 0.97, -e * 0.07], [X(0.35), 0.82, -e * 0.09], 0.032, 6);
  });
  m.scope("hoses", () => {
    for (const s of [1, -1]) for (const [k, z] of [[0, 0.38], [1, 0.5]] as Pt[]) {
      block(m, k ? "cockYellow" : "cockRed", ...span(0.47, 0.549), 0.86, 0.97, ...side(s, z - 0.018, z + 0.018));
      m.rod("hose", [X(0.6), 0.84, s * z], [X(0.42), 0.78, s * z], 0.026, 6);
      m.rod("hose", [X(0.42), 0.78, s * z], [X(0.4), 0.5, s * (z - 0.02)], 0.026, 6);
      m.rod("hose", [X(0.4), 0.5, s * (z - 0.02)], [X(0.58), 0.34, s * (z - 0.05)], 0.026, 6);
    }
  });
  m.scope("lamp brackets", () => {
    for (const s of [1, -1]) {
      block(m, "cockRed", ...span(0.58, 0.61), 0.54, 0.7, ...side(s, 0.79, 0.95));
      block(m, "pit", ...span(0.572, 0.579), 0.57, 0.67, ...side(s, 0.82, 0.92));
      block(m, "beamG", ...span(0.611, 0.66), 0.54, 0.618, ...side(s, 0.8, 0.94));
    }
  });
  m.scope("steps", () => {
    for (const s of [1, -1]) {
      // the tread before the beam on its bracket, and the lower one under the side box
      block(m, "stepG", ...span(0.5, 0.86), 0.5, 0.535, ...side(s, 1.0, 1.4));
      block(m, "stepG", ...span(0.84, 0.86), 0.535, 0.619, ...side(s, 1.02, 1.37));
      block(m, "stepG", ...span(1.0, 1.45), 0.3, 0.335, ...side(s, 1.12, 1.4));
      block(m, "beamG", ...span(1.2, 1.24), 0.335, 0.5, ...side(s, 1.15, 1.3));
      // the box behind the step with the round axle-end cover
      const box: Ring = [[X(0.88), 1.013], [X(1.52), 1.013], [X(1.52), 0.5], [X(1.08), 0.5], [X(0.96), 0.6]], w = areaOf(box) > 0 ? box : [...box].reverse();
      extrude(m, "beamG", "z", w, side(s, 0.95, 1.379));
      extrude(m, "plateG", "z", ngon(14, 0.145, 0, X(1.12), 0.87), side(s, 1.379, 1.41));
      extrude(m, "beamG", "z", ngon(8, 0.04, 0, X(1.12), 0.87), side(s, 1.41, 1.425));
      block(m, "plateG", ...span(1.02, 1.22), 0.66, 0.725, ...side(s, 1.379, 1.4));
    }
  });
  m.scope("plough", () => {
    const at = (f: number, hw: number): Pt[] => [[f, 0.55], [f + 0.1, hw * 0.8], [f + 0.36, hw], [1.35, hw]];
    planBox(m, X, "ploughG", at(0.74, 0.93), 0.2, at(0.68, 1.08), 0.37);
    planBox(m, X, "ploughG", at(0.68, 1.08), 0.3701, at(0.78, 1.17), 0.615);
  });
}

/** The nose from the buffers' faces to the join, X the place of d behind that plane. */
export function drawCityShuttleNose(m: MeshBuilder, X: At, paint: Paint, number: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X, paint));
    details(m, X, paint, number);
    lowerSide(m, X, paint);
    headstock(m, X);
  });
}
