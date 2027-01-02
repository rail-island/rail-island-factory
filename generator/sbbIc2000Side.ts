// What the side of the SBB IC 2000 carries (sbbIc2000.ts): windows, doors, the equipment panels over the
// bogies with their grilles, the skirt panels, class marks, emblem and lettering. u is the reader's
// (sbbIc2000Shell.ts says how it was measured).

import type { MeshBuilder } from "./meshBuilder.ts";
import { letters } from "./letters.ts";
import { openable, plugMove } from "./doors.ts";
import type { Pt } from "./sliceLoft.ts";
import {
  IC_BLUE, IC_FLOOR, IC_LEAF, IC_LEAF_Y, IC_LINE, IC_LOWER, IC_PANE, IC_SECTION, IC_STRIP, IC_UPPER, IC_WELL,
  ic2000Side, icAt, icField, icLine, icPanel, icRounded, icShape, icStrokes, type Ic2000Unit, type Span,
} from "./sbbIc2000Shell.ts";

const STYLE = { width: 0.6, weight: 0.155, gap: 0.17 };
/** Letters with their left edge at the reader's u0 and their foot at y. */
function write(m: MeshBuilder, mat: string, s: number, text: string, u0: number, y: number, h: number, style = STYLE, p = 0.006): void {
  icStrokes(m, mat, s, letters(text, u0, y, h, false, style), p);
}

/** A window in its broad rubber with round corners, bent with the side; a hopper's bar under its top quarter. */
function window(m: MeshBuilder, s: number, [u0, u1]: Span, [y0, y1]: Span, hopper: boolean): void {
  icShape(m, "icRubber", s, icRounded(u0, u1, y0, y1, 0.14), 0.003);
  icShape(m, "icBead", s, icRounded(u0 + 0.05, u1 - 0.05, y0 + 0.05, y1 - 0.05, 0.1), 0.006);
  icShape(m, "glass", s, icRounded(u0 + 0.06, u1 - 0.06, y0 + 0.06, y1 - 0.06, 0.09), 0.009);
  if (hopper) icField(m, "icRubber", s, u0 + 0.055, u1 - 0.055, y1 - 0.27, y1 - 0.225, 0.012);
  if (hopper) icField(m, "icBead", s, u0 + 0.06, u1 - 0.06, y1 - 0.255, y1 - 0.24, 0.015);
}

/** The plug door at the end k (+1 the reader's right): one broad leaf with a tall pane, the gutter over it, the step. */
function door(m: MeshBuilder, unit: Ic2000Unit, s: number, k: number): void {
  const [a, b] = k > 0 ? IC_LEAF : [-IC_LEAF[1], -IC_LEAF[0]];
  const [p, q] = k > 0 ? IC_PANE : [-IC_PANE[1], -IC_PANE[0]];
  const [y0, y1] = IC_LEAF_Y;
  m.scope("frame", () => {
    icField(m, "icRubber", s, a - 0.035, a - 0.002, y0 - 0.02, y1 + 0.03, 0.005);
    icField(m, "icRubber", s, b + 0.002, b + 0.035, y0 - 0.02, y1 + 0.03, 0.005);
    icField(m, "icRubber", s, a - 0.002, b + 0.002, y1 + 0.002, y1 + 0.03, 0.005);
    // the doorway's reveal, a hand deep behind the leaf's joint
    const ys = [y0, ...IC_SECTION.map((c) => c[1]).filter((y) => y > y0 && y < y1), y1], D = -0.07;
    for (let i = 0; i + 1 < ys.length; i++)
      for (const [u, n] of [[a, 1], [b, -1]] as const) {
        const [c, d, e, f] = [icAt(s, u, ys[i]!, 0), icAt(s, u, ys[i + 1]!, 0), icAt(s, u, ys[i + 1]!, D), icAt(s, u, ys[i]!, D)];
        m.facets("icRubber", [c, d, e, c, e, f], [s * n, 0, 0]);
      }
    for (const [y, n] of [[y0, 1], [y1, -1]] as const) {
      const [c, d, e, f] = [icAt(s, a, y, 0), icAt(s, b, y, 0), icAt(s, b, y, D), icAt(s, a, y, D)];
      m.facets("icRubber", [c, d, e, c, e, f], [0, n, 0]);
    }
    // the stop behind the joint over the leaf
    const [c, d, e, f] = [icAt(s, a, y1, D), icAt(s, b, y1, D), icAt(s, b, y1 - 0.03, D), icAt(s, a, y1 - 0.03, D)];
    m.facets("icRubber", [c, d, e, c, e, f], [0, 0, s]);
  });
  m.scope("leaf", () => {
    // it plugs out and slides toward the car's end, clear of the class strip
    openable(m, (mm, o) =>
      mm.moved(plugMove(o, s, s * k * (b - a + 0.02)), () => {
        const g = 0.003;
        for (const [c, d, mat] of [[y0 + g, 0.72, "icRed"], [0.72, 0.95, "icRed"], [0.95, IC_LINE[0], "icRed"], [IC_LINE[0], y1 - g, unit === "a" ? "icYellow" : "icRed"]] as const)
          icPanel(mm, mat, s, a + g, b - g, c, d, 0.012, 0.028);
        mm.scope("pane", () => {
          icShape(mm, "icRubber", s, icRounded(p, q, 1.055, 2.285, 0.13), 0.017);
          icShape(mm, "icBead", s, icRounded(p + 0.045, q - 0.045, 1.1, 2.24, 0.095), 0.021);
          icShape(mm, "glass", s, icRounded(p + 0.055, q - 0.055, 1.11, 2.23, 0.085), 0.025);
          // the "no smoking, stairs" notice stuck in the pane's upper left corner
          icField(mm, "icLetter", s, p + 0.09, p + 0.33, 1.77, 2.12, 0.029);
          icField(mm, "icBlue", s, p + 0.12, p + 0.3, 1.82, 2.07, 0.033);
          icShape(mm, "icLetter", s, [[p + 0.14, 1.85], [p + 0.28, 1.85], [p + 0.28, 2.03]], 0.037);
        });
        mm.scope("handles", () => {
          icShape(mm, "icSteel", s, icRounded(b - 0.24, b - 0.18, 1.62, 1.68, 0.02, 1), 0.018);
          icField(mm, "icBlue", s, a + 0.06, a + 0.24, 1.69, 1.78, 0.017);
        });
      }),
    );
  });
  m.scope("gutter", () => {
    // it stands off the side over the strip and a little beyond, dark below
    const [g0, g1] = k > 0 ? [IC_BLUE[0] - 0.05, IC_STRIP[1] + 0.16] : [-IC_STRIP[1] - 0.16, -IC_BLUE[0] + 0.05];
    const [r0, r1] = k > 0 ? [IC_STRIP[0], IC_STRIP[1]] : [-IC_STRIP[1], -IC_STRIP[0]];
    for (const [c, d, mat] of [[g0, r0, k > 0 ? "icBlue" : "icWhite"], [r0, r1, "icRed"], [r1, g1, k > 0 ? "icWhite" : "icBlue"]] as const) icPanel(m, mat, s, c, d, 2.708, 2.738, 0.05);
    icPanel(m, "icRubber", s, g0 + 0.02, g1 - 0.02, 2.69, 2.706, 0.036);
  });
  m.scope("step", () => {
    icPanel(m, "icUnder", s, a - 0.02, b + 0.02, 0.57, 0.605, 0.035);
    icPanel(m, "icYellow", s, a + 0.02, b - 0.02, 0.548, 0.567, 0.04);
    icField(m, "icUnder", s, a - 0.02, b + 0.02, 0.43, 0.535, 0.005);
  });
}

/** Louvres: a pale frame round dark slots, bars upright or both ways. */
function louvre(m: MeshBuilder, s: number, [u0, u1]: Span, [y0, y1]: Span): void {
  icField(m, "icFrame", s, u0, u1, y0, y1, 0.006);
  icField(m, "icSlot", s, u0 + 0.018, u1 - 0.018, y0 + 0.022, y1 - 0.022, 0.01);
  const n = 5;
  for (let i = 1; i <= n; i++) { const c = u0 + 0.018 + ((u1 - u0 - 0.036) * i) / (n + 1); icField(m, "icFrame", s, c - 0.008, c + 0.008, y0 + 0.022, y1 - 0.022, 0.014); }
}
function grille(m: MeshBuilder, s: number, [u0, u1]: Span, [y0, y1]: Span): void {
  icField(m, "icSlot", s, u0, u1, y0, y1, 0.006);
  const rows = Math.round((y1 - y0) / 0.042);
  for (let i = 0; i <= rows; i++) { const y = y0 + 0.005 + ((y1 - y0 - 0.01) * i) / rows; icField(m, "icFrame", s, u0, u1, y - 0.006, y + 0.006, 0.01); }
  for (let i = 1; i < 8; i++) { const c = u0 + ((u1 - u0) * i) / 8; icField(m, "icFrame", s, c - 0.006, c + 0.006, y0, y1, 0.014); }
}

/** The louvred oval by each end of the upper deck, bent with the side. */
function oval(m: MeshBuilder, s: number, c: number): void {
  const [y0, y1] = [3.07, 3.965];
  icShape(m, "icFrameDark", s, icRounded(c - 0.14, c + 0.14, y0 - 0.008, y1 + 0.008, 0.139), 0.003);
  icShape(m, "icFrame", s, icRounded(c - 0.13, c + 0.13, y0, y1, 0.129), 0.006);
  for (let i = -2; i <= 2; i++) { const u = c + i * 0.036, e = 0.06 + Math.abs(i) * 0.022; icField(m, "icSlot", s, u - 0.01, u + 0.01, y0 + e, y1 - e, 0.009); }
}

/** The joint of an equipment panel from `y0` to `y1`, its corners round, with the seam across its white part. */
function hatch(m: MeshBuilder, s: number, u0: number, u1: number): void {
  const q = icRounded(u0, u1, 1.28, 2.258, 0.13);
  // white hairlines on the white, lighter ones on the dark foot
  for (let i = 0; i < q.length; i++) { const [a, b] = [q[i]!, q[(i + 1) % q.length]!]; icLine(m, "icSeam", s, [a, b]); }
  icLine(m, "icSeamDark", s, [[u0, 1.713], [u1, 1.713]], 0.014);
  for (const u of [u0 + 0.05, u1 - 0.05]) icShape(m, "icSeamDark", s, icRounded(u - 0.018, u + 0.018, 1.77, 1.82, 0.016, 1), 0.006);
}

/** The sheet over the bogie from the well to the corner, its foot bottom up along u (mirrored for the left end). */
const APRON: readonly Pt[] = [[IC_WELL, 0.645], [8.55, 0.722], [11.2, 0.722], [11.48, 0.566], [12.1, 0.53], [12.65, 0.53], [12.97, 1.03]];

/** The same line with a point at every height the side folds at, so the sheet's edge folds with it. */
function folded(line: readonly Pt[]): Pt[] {
  const out: Pt[] = [line[0]!];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const ts = IC_SECTION.map(([, y]) => (y - a[1]) / (b[1] - a[1])).filter((t) => t > 1e-3 && t < 1 - 1e-3).sort((p, q) => p - q);
    for (const t of ts) out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    out.push(b);
  }
  return out;
}

function apron(m: MeshBuilder, s: number, k: number): void {
  const T = 0.045;
  const line = folded(APRON);
  for (let i = 0; i + 1 < line.length; i++) {
    const [[a, ya], [b, yb]] = [line[i]!, line[i + 1]!];
    const q: Pt[] = [[k * a, ya], [k * b, yb], [k * b, IC_FLOOR], [k * a, IC_FLOOR]];
    icShape(m, "icDark", s, q, 0);
    icShape(m, "icUnder", s, q, -T, true);
    // its lower edge
    const [p, r, t, v] = [icAt(s, k * a, ya, 0), icAt(s, k * b, yb, 0), icAt(s, k * b, yb, -T), icAt(s, k * a, ya, -T)];
    m.facets("icDark", [p, r, t, p, t, v], [s * k * (yb - ya), -(b - a), 0]);
  }
  for (const [u, y, e] of [[IC_WELL, 0.645, -1], [12.97, 1.03, 1]] as const) {
    const [p, r, t, v] = [icAt(s, k * u, y, 0), icAt(s, k * u, IC_FLOOR, 0), icAt(s, k * u, IC_FLOOR, -T), icAt(s, k * u, y, -T)];
    if (e > 0) m.facets("icDark", [p, r, t, p, t, v], [s * k * e, 0, 0]);
  }
}

/** The couplings' recess at the corner: two pale boxes in a dark hole, the red cock, the sign WC. */
function corner(m: MeshBuilder, s: number, k: number): void {
  const f = (mat: string, a: number, b: number, y0: number, y1: number, p: number): void => icField(m, mat, s, Math.min(k * a, k * b), Math.max(k * a, k * b), y0, y1, p);
  f("icUnder", 11.68, 12.5, 0.82, 1.05, 0.006);
  f("icBox", 11.9, 12.47, 0.84, 1.03, 0.012);
  f("icUnder", 12.09, 12.5, 0.58, 0.82, 0.006);
  f("icBox", 12.14, 12.47, 0.6, 0.8, 0.012);
  for (const u of [12.06, 12.27]) f("icUnder", u - 0.006, u + 0.006, 0.84, 1.03, 0.016);
  for (const u of [12.31, 12.37, 12.43]) f("icGreen", u - 0.018, u + 0.018, 0.92, 0.96, 0.016);
  for (const u of [11.94, 12.03]) f("icSlot", u - 0.02, u + 0.02, 0.9, 0.97, 0.016);
  f("icSlot", 12.12, 12.2, 0.89, 0.97, 0.016);
  f("icRed", 12.2, 12.225, 0.62, 0.74, 0.016);
  f("icYellow", 12.28, 12.42, 0.635, 0.66, 0.016);
  icLine(m, "icLetter", s, [[k * 11.82, 0.61], [k * 11.99, 0.61], [k * 11.99, 0.74], [k * 11.82, 0.74], [k * 11.82, 0.61]], 0.01, 0.006);
  write(m, "icLetter", s, "WC", Math.min(k * 11.82, k * 11.99) + 0.03, 0.645, 0.06, { width: 0.7, weight: 0.17, gap: 0.14 });
  // the pocket of the jack point and the dark socket by the well
  f("icSlot", 11.42, 11.58, 0.96, 1.0, 0.006);
  f("icSlot", 7.99, 8.1, 0.77, 0.97, 0.006);
}

/** The end section's lower half: panels, grilles, hairlines and the skirt over the bogie. */
function equipment(m: MeshBuilder, unit: Ic2000Unit, s: number): void {
  const l = ic2000Side(unit);
  hatch(m, s, 8.11, 9.81);
  hatch(m, s, 10.08, 12.68);
  hatch(m, s, -12.52, -10.2);
  // the cupboard left of the left door, its corner cut
  icLine(m, "icSeam", s, [[-9.73, 1.28], [-9.73, 1.97], [-9.69, 2.015], [-9.37, 2.015], [-9.1, 1.68], [-9.05, 1.5], [-9.05, 1.28], [-9.73, 1.28]]);
  icShape(m, "icSeamDark", s, icRounded(-9.14, -9.1, 1.6, 1.67, 0.016, 1), 0.006);
  for (const d of l.displays) { icField(m, "icSlot", s, d.u[0], d.u[1], d.y[0], d.y[1], 0.006); icField(m, "icDusk", s, d.u[0] + 0.02, d.u[1] - 0.02, d.y[0] + 0.02, d.y[1] - 0.02, 0.01); }
  for (const d of l.louvres) louvre(m, s, d.u, d.y);
  for (const d of l.grilles) grille(m, s, d.u, d.y);
  for (const k of [1, -1]) {
    m.scope(k > 0 ? "right apron" : "left apron", () => {
      apron(m, s, k);
      corner(m, s, k);
      icLine(m, "icSeam", s, [[k * 7.23, 1.255], [k * 13.02, 1.255], [k * 13.02, 1.078]], 0.01);
      icLine(m, "icSlot", s, [[k * 8.26, 0.72], [k * 8.29, 0.88], [k * 8.4, 1.0], [k * 8.6, 1.062], [k * 12.95, 1.062]], 0.014, 0.007);
      for (const u of [9.2, 10.4, 10.62]) icLine(m, "icSlot", s, [[k * u, 0.73], [k * u, 1.055]], 0.008, 0.007);
      icPanel(m, "icBox", s, k * 10.62 - 0.05, k * 10.62 + 0.05, 1.1, 1.2, 0.006);
      icField(m, "icYellow", s, k * 10.62 - 0.02, k * 10.62 + 0.02, 1.125, 1.175, 0.01);
      for (const u of [8.07, 12.62]) { icField(m, "icLetter", s, k * u - 0.05, k * u + 0.05, 1.145, 1.16); icShape(m, "icLetter", s, [[k * u - 0.03, 1.1], [k * u + 0.03, 1.1], [k * u, 1.14]], 0.004); }
    });
  }
}

/** The name's letters as centre lines in a unit box, drawn with mitred bends; B's bowls close on its stem. */
const NAME: Readonly<Record<string, ReadonlyArray<readonly Pt[]>>> = {
  S: [[[1, 0.76], [0.9, 0.92], [0.7, 1], [0.3, 1], [0.1, 0.92], [0, 0.77], [0.08, 0.62], [0.28, 0.55], [0.72, 0.45], [0.92, 0.38], [1, 0.24], [0.9, 0.08], [0.7, 0], [0.3, 0], [0.1, 0.08], [0, 0.24]]],
  B: [[[0, 0.5], [0, 1], [0.65, 1], [0.88, 0.93], [0.95, 0.76], [0.88, 0.58], [0.65, 0.5], [0, 0.5]], [[0, 0.5], [0.7, 0.5], [0.93, 0.42], [1, 0.25], [0.93, 0.08], [0.7, 0], [0, 0], [0, 0.5]]],
  C: [[[1, 0.72], [0.9, 0.91], [0.68, 1], [0.34, 1], [0.1, 0.88], [0, 0.66], [0, 0.34], [0.1, 0.12], [0.34, 0], [0.68, 0], [0.9, 0.09], [1, 0.28]]],
  F: [[[0, -0.09], [0, 1], [1.02, 1]], [[0, 0.5], [0.9, 0.5]]],
};

/** A line `t` thick with mitred bends, as triangles. */
function mitred(pts: readonly Pt[], t: number): Pt[] {
  const n = pts.length;
  const closed = Math.hypot(pts[0]![0] - pts[n - 1]![0], pts[0]![1] - pts[n - 1]![1]) < 1e-9;
  const normal = (i: number): Pt => {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  const offset = pts.map((_, i): Pt => {
    const before = i > 0 ? normal(i - 1) : closed ? normal(n - 2) : normal(0);
    const after = i < n - 1 ? normal(i) : closed ? normal(0) : normal(n - 2);
    const k = t / 2 / (1 + before[0] * after[0] + before[1] * after[1]);
    return [(before[0] + after[0]) * k, (before[1] + after[1]) * k];
  });
  const out: Pt[] = [];
  for (let i = 0; i + 1 < n; i++) {
    const at = (j: number, k: number): Pt => [pts[j]![0] + k * offset[j]![0], pts[j]![1] + k * offset[j]![1]];
    out.push(at(i, 1), at(i, -1), at(i + 1, -1), at(i, 1), at(i + 1, -1), at(i + 1, 1));
  }
  return out;
}

/** The operator's three names from the reader's u0, `h` high on the foot y. */
function operator(m: MeshBuilder, s: number, u0: number, y: number, h: number): void {
  const t = 0.18 * h, w = 0.76 * h - t;
  let u = u0 + t / 2;
  for (const ch of "SBB CFF FFS") {
    const glyph = NAME[ch];
    for (const line of glyph ?? []) icStrokes(m, "icInk", s, mitred(line.map(([a, b]): Pt => [u + a * w, y + t / 2 + b * (h - t)]), t));
    u += glyph ? w + t + 0.1 * h : 0.34 * h;
  }
}

/** The emblem's half outline: one arrowhead's bar over the axis, in units of half the emblem's width and height. */
const ARROW: readonly Pt[] = [[-1, 0], [-0.5, 1], [-0.24, 1], [-0.62, 0.24], [-0.62, 0]];

function emblem(m: MeshBuilder, s: number): void {
  icField(m, "icRed", s, -12.22, -11.2, 2.785, 3.095, 0.005);
  const [c, y, w, h] = [-11.48, 2.94, 0.225, 0.107];
  const P = (a: number, b: number): Pt => [c + a * w, y + b * h];
  for (const k of [1, -1])
    for (const j of [1, -1]) {
      icShape(m, "icLetter", s, [ARROW[0]!, ARROW[1]!, ARROW[2]!, ARROW[3]!].map(([a, b]) => P(k * a, j * b)), 0.009);
      icShape(m, "icLetter", s, [ARROW[0]!, ARROW[3]!, ARROW[4]!].map(([a, b]) => P(k * a, j * b)), 0.009);
    }
  icShape(m, "icLetter", s, [P(-0.62, -0.24), P(0.62, -0.24), P(0.62, 0.24), P(-0.62, 0.24)], 0.009);
  for (const j of [1, -1]) icShape(m, "icLetter", s, [P(-0.12, j * 0.24), P(0.12, j * 0.24), P(0.12, j), P(-0.12, j)], 0.009);
  operator(m, s, -11.07, 2.838, 0.222);
}

/** One side with all it carries. */
export function icSide(m: MeshBuilder, unit: Ic2000Unit, s: number, number: string): void {
  const l = ic2000Side(unit);
  m.scope("upper windows", () => l.upper.forEach((w, i) => m.scope(`window ${i + 1}`, () => window(m, s, w, IC_UPPER, l.hoppers.upper.some((h) => h[0] === w[0])))));
  m.scope("lower windows", () => l.lower.forEach((w, i) => m.scope(`window ${i + 1}`, () => window(m, s, w, IC_LOWER, l.hoppers.lower.some((h) => h[0] === w[0])))));
  m.scope("end louvres", () => { oval(m, s, -12.71); oval(m, s, 12.71); });
  for (const k of [1, -1]) m.scope(k > 0 ? "right door" : "left door", () => door(m, unit, s, k));
  m.scope("equipment", () => equipment(m, unit, s));
  if (l.cover)
    m.scope("cover", () => {
      const q = icRounded(4.45, 4.75, 1.435, 1.755, 0.149);
      q.forEach((a, i) => icLine(m, "icSeam", s, [a, q[(i + 1) % q.length]!]));
      for (let i = -2; i <= 2; i++) icLine(m, "icSeam", s, [[4.6 + i * 0.045, 1.52], [4.6 + i * 0.045, 1.67]], 0.008);
    });
  m.scope("paint", () => {
    // the red dashes over each door strip, broken by its window
    for (const k of [1, -1]) {
      const w = l.upper.find(([a, b]) => k * (a + b) > 11 && k * (a + b) < 14)!;
      const [a, b] = k > 0 ? IC_STRIP : [-IC_STRIP[1], -IC_STRIP[0]];
      icField(m, "icRed", s, a, w[0], 3.765, 3.94);
      icField(m, "icRed", s, w[1], b, 3.765, 3.94);
      icField(m, "icRed", s, a, b, 4.06, 4.18);
      icField(m, "icRed", s, a, b, 4.285, 4.38);
      if (unit === "a") {
        // first class: the line turns yellow past the door, its ends slanted
        const [g0, g1] = k > 0 ? [4.93, 7.44] : [-7.66, -5.15];
        const [y0, y1] = IC_LINE;
        const slant = 0.2;
        const piece = (c: number, d: number, e: number, f: number): void => icShape(m, "icYellow", s, [[c, y0], [d, y0], [e, y1], [f, y1]], 0.004);
        piece(g0, a, a, g0 + slant);
        piece(b, g1, g1 + slant, b);
      }
      // the blue strip's numerals and its small signs
      const c = k * (IC_BLUE[0] + IC_BLUE[1]) / 2;
      for (const y of [2.19, 3.28]) write(m, "icLetter", s, unit === "a" ? "1" : "2", c - (unit === "a" ? 0.055 : 0.06), y, 0.22, { width: 0.68, weight: 0.18, gap: 0 });
      icField(m, "icYellow", s, c - 0.05, c + 0.04, 1.82, 1.9);
      icField(m, "icLetter", s, c - 0.08, c + 0.08, 1.675, 1.69);
      icShape(m, "icLetter", s, [[c - k * 0.1, 1.682], [c - k * 0.04, 1.64], [c - k * 0.04, 1.725]], 0.004);
    }
  });
  m.scope("emblem", () => emblem(m, s));
  m.scope("seams", () => {
    // the rib along the line between the decks, broken by the doors
    for (const [a, b] of [[-13.02, -7.68], [-4.95, 4.9], [7.68, 13.02]] as const) icLine(m, "icSeam", s, [[a, 2.63], [b, 2.63]], 0.01, 0.006);
  });
  m.scope("lettering", () => {
    const u = unit === "a" ? -2.43 : -3.22, y = 0.885;
    write(m, "icLetter", s, number, u, y, 0.085, { width: 0.58, weight: 0.17, gap: 0.16 });
    // the technical signs after it, too small to read on any photograph
    const v = u + 1.72;
    icLine(m, "icLetter", s, [[v, y - 0.02], [v + 0.24, y - 0.02], [v + 0.24, y + 0.1], [v, y + 0.1], [v, y - 0.02]], 0.01, 0.006);
    for (const [a, b, c] of [[0.05, 0.19, 0.055], [0.05, 0.19, 0.015], [0.32, 0.38, 0.03], [0.45, 0.51, 0.03], [0.58, 0.64, 0.03], [0.78, 1.28, 0.03], [1.4, 1.6, 0.085], [1.4, 1.6, 0.03], [1.4, 1.6, -0.025], [1.75, 2.05, 0.06], [1.75, 2.05, 0.0]] as const) icField(m, "icLetter", s, v + a, v + b, y + c, y + c + 0.022, 0.006);
    icLine(m, "icLetter", s, [[v + 2.17, y - 0.01], [v + 2.75, y - 0.01], [v + 2.75, y + 0.085], [v + 2.17, y + 0.085], [v + 2.17, y - 0.01]], 0.01, 0.006);
    icField(m, "icLetter", s, v + 2.22, v + 2.7, y + 0.027, y + 0.049, 0.006);
  });
  m.scope("handles", () => {
    // the emergency handle beside the left door
    icField(m, "icSteel", s, -5.23, -5.15, 1.58, 1.78, 0.005);
    icField(m, "icRed", s, -5.215, -5.165, 1.6, 1.68, 0.009);
  });
}
