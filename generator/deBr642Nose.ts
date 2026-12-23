// The cab of the DB class 642 (Siemens Desiro Classic). The body shell is the OBB 5022's: cameras fitted to four
// photographs of the class (assets/db-642/SOURCES.md: Annaberg, Augsburg, Scharfenstein, Paunsdorf; mostly within
// 3 px) put its corners on the sister's surface (atObb5022Nose.ts), so the flank, the apron and the coupler are drawn on
// that surface; everything painted or glazed on it is the 642's own. Heights above the rail, d behind the coupler's face.
//
// What differs, measured: the grey number strip is thinner (1.42 - 1.535 m), a black seam at 2.28 m parts the lamp
// panel from the windscreen (no grey bar), each lamp pair is a lit unit outside (0.68 m from the middle) and a clear
// reflector inside (0.46 m), the DB sign stands between them, the white stripe (0.91 - 1.1 m) runs to the recess, and
// the cab's quarter pane reaches 2.31 m back.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { APRON_SKIN, between, BODY, cells, disc, EDGE, FLANK_T, frontGear, fullHalf, type Grid, grown, HIGH_BAND, JOIN, lay, put, rect, SHARES, STATIONS, swell, threes, type Tri } from "./atObb5022Nose.ts";

type At = (d: number) => number;
/** What one livery writes on the cab: the number, the display, the sign's and the number's places right of the middle (seen from ahead), the operator's marks. */
export interface CabMarks { number: string; display: string; signAt: number; numberAt: number; erzgebirge: boolean }

// ---------------------------------------------------------------------------
// tables

/** The white stripe over the skirt. */
export const STRIPE_TOP = 1.1;

/** A station: the dividing curve's point [d, y, z] and the front's centre [d, y] (atObb5022Nose.ts). */
type Station = (typeof STATIONS)[number];
/** The station a share t of the way from a to b. */
function mix(a: Station, b: Station, t: number): Station {
  const k = (p: number, q: number): number => p + (q - p) * t;
  return { edge: [k(a.edge[0], b.edge[0]), k(a.edge[1], b.edge[1]), k(a.edge[2], b.edge[2])], mid: [k(a.mid[0], b.mid[0]), k(a.mid[1], b.mid[1])], back: k(a.back, b.back), down: k(a.down, b.down) };
}
const at = (i: number): Station => STATIONS[i]!;
/** The front's rows from the recess up: the number strip, the panel's frame, its glass, its head, the seam, the windscreen, its black head line, the dome. */
const ROWS: readonly Station[] = [
  at(0), mix(at(0), at(1), 0.82), mix(at(1), at(2), 0.06), at(2), mix(at(3), at(4), 0.78), mix(at(3), at(4), 0.955), mix(at(4), at(5), 0.33),
  at(6), at(7), at(8), mix(at(8), at(9), 0.82), at(9), at(10), at(11), at(12), at(13), at(14), at(15),
];
const STRIP_TOP = 1, PANE_FOOT = 2, PANE_HEAD = 4, SEAM = 5, SCREEN = 6, SCREEN_HEAD = 10, DOME = 11;
/** The front's columns: the glass ends short of the edge, the black frame round it. */
const COLUMNS: readonly number[] = [...SHARES.slice(0, 5), 0.9, 0.95, 1];
const GLASS_COLUMNS = 6;

const FRONT: Grid = ROWS.map((s) => COLUMNS.map((f): Vec3 => [s.mid[0] + (s.edge[0] - s.mid[0]) * f ** s.back, s.mid[1] + (s.edge[1] - s.mid[1]) * f ** s.down, s.edge[2] * f]));
const PANEL_SKIN: readonly Tri[] = cells(FRONT.slice(0, SEAM + 1), -1, () => "maskBlack");
const SCREEN_SKIN: readonly Tri[] = cells(FRONT.slice(SCREEN, DOME + 1), -1, () => "maskBlack");
const DOME_SKIN: readonly Tri[] = cells(FRONT.slice(DOME, DOME + 4), -1, () => "capG");

/** The flank's rows: the recess's side, cut where the white stripe ends, then the dividing curve. */
const SIDE_EDGE: Vec3[] = ((): Vec3[] => {
  const a = EDGE[0]!, b = EDGE[1]!, t = (STRIPE_TOP - a[1]) / (b[1] - a[1]);
  const cut: Vec3 = [a[0] + (b[0] - a[0]) * t, STRIPE_TOP, a[2] + (b[2] - a[2]) * t];
  return [a, cut, ...EDGE.slice(2)];
})();
const FLANK: Grid = SIDE_EDGE.map((p) => FLANK_T.map((t): Vec3 => { const d = p[0] + (JOIN - p[0]) * t; return [d, p[1], t === 1 ? fullHalf(p[1]) : swell(p, d)]; }));
const FLANK_SKIN: readonly Tri[] = cells(FLANK, -1, () => "flank");

/** The cab window's dark arch from its low front point to the window band at the joint, [d, y]. */
const ARCH: Pt[] = [[1.5, HIGH_BAND[0]], [1.63, 2.2], [1.82, 2.4], [2.07, 2.6], [2.4, 2.8], [2.77, 2.95], [3.18, 3.06], [JOIN, HIGH_BAND[1]]];
/** Its panes: the fixed quarter pane, the drop window with the arch's slant over it. */
const QUARTER: Pt[] = [[1.6, 2.11], [2.31, 2.11], [2.31, 2.69], [2.06, 2.535], [1.85, 2.375], [1.7, 2.225]];
const DROP: Pt[] = [[2.5, 2.16], [3.05, 2.16], [3.05, 2.94], [3.01, 2.98], [2.78, 2.91], [2.5, 2.8]];

const X_HEIGHT = 0.65;
const flipX = (s: number, e: number, polys: ReadonlyArray<readonly Pt[]>): Pt[][] => polys.map((q) => q.map((p): Pt => [-s * e * p[0], p[1]]));
/** A letter's share of the full width: the round sans the railway writes is proportional. */
const share = (ch: string): number => (ch === "i" ? 0.5 : ch === "r" ? 0.78 : 1);
/** A text's points in threes, its middle at u, its foot at y0, leaning `slant` per unit of height; the stroke font has no small z, so that is a capital at the small letters' height. */
export function wordPoints(text: string, u: number, y0: number, h: number, w: number, gap: number, stroke: number, slant = 0): Pt[] {
  const out: Pt[] = [];
  let whole = -gap, x = 0;
  for (let i = 0; i < text.length; i++) whole += w * share(text.charAt(i)) + gap;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i), small = ch === "z", k = w * share(ch);
    // a narrow letter keeps its own shape, only its room is less
    for (const t of strokeText(small ? "Z" : ch, u - whole / 2 + x - (w - k) / 2, 0, small ? X_HEIGHT * h : h, w, gap, false, stroke)) out.push([t[0] + t[1] * slant, y0 + t[1]]);
    x += k + gap;
  }
  return out;
}
const words = (text: string, u: number, y0: number, h: number, w: number, gap: number, stroke: number, slant = 0): Pt[][] => threes(wordPoints(text, u, y0, h, w, gap, stroke, slant));

/** The railway's sign h high and 1.43 h wide, centred on [u, y]: the frame's four bars and the letters D and B; the plate is `rect`. */
export function dbSign(u: number, y: number, h: number): { plate: Pt[]; ink: Pt[][] } {
  const w = 0.715 * h, v = h / 2, t = 0.085 * h, i = 0.035 * h;
  const bars = [rect(u - w + i, u + w - i, y - v + i, y - v + i + t), rect(u - w + i, u + w - i, y + v - i - t, y + v - i), rect(u - w + i, u - w + i + t, y - v + i + t, y + v - i - t), rect(u + w - i - t, u + w - i, y - v + i + t, y + v - i - t)];
  return { plate: rect(u - w, u + w, y - v, y + v), ink: [...bars, ...words("DB", u, y - 0.265 * h, 0.53 * h, 0.5 * h, 0.02 * h, 0.115 * h)] };
}

// ---------------------------------------------------------------------------
// the parts

function skins(m: MeshBuilder, X: At, e: number): void {
  for (const s of [1, -1]) {
    m.scope("front", () => put(m, X, e, cells(FRONT, -1, (i, j) => {
      if (i < STRIP_TOP) return "numStrip";
      if (i < SEAM) return i >= PANE_FOOT && i < PANE_HEAD && j < GLASS_COLUMNS ? "panelGlass" : "maskBlack";
      if (i < SCREEN) return "seamBlack";
      if (i < DOME) return i < SCREEN_HEAD && j < GLASS_COLUMNS ? "screenGlass" : "maskBlack";
      return "capG";
    }), s));
    m.scope("flank", () => put(m, X, e, cells(FLANK, -1, (i) => (i === 0 ? "white" : "red")), s));
    m.scope("apron", () => put(m, X, e, APRON_SKIN, s));
  }
  m.scope("dome edge", () => {
    // the dome stands a little over the body's roof
    const last = FRONT[FRONT.length - 1]!;
    for (const s of [1, -1]) for (let j = 0; j + 1 < last.length; j++) {
      const a = last[j]!, b = last[j + 1]!, p = (q: Vec3, k: number): Vec3 => [X(q[0]), q[1] - k, s * q[2]];
      m.facets("capG", [p(a, 0), p(b, 0), p(b, 0.13), p(a, 0), p(b, 0.13), p(a, 0.13)], [-e, 0, 0]);
    }
  });
}

/** The cab side's window, joints and marks. */
function flank(m: MeshBuilder, X: At, e: number, marks: CabMarks): void {
  for (const s of [1, -1]) {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, FLANK_SKIN, 0, mat, polys, proud);
    /** [u, y] read from the left on side s, u from the middle at d. */
    const write = (mat: string, polys: ReadonlyArray<readonly Pt[]>, d: number, proud: number): void => on(mat, polys.map((q) => q.map((p): Pt => [d - s * e * p[0], p[1]])), proud);
    m.scope("cab side window", () => {
      on("band", between([[ARCH[0]![0], HIGH_BAND[0]], [JOIN, HIGH_BAND[0]]], ARCH), 0.004);
      on("frameBlack", [QUARTER, DROP].map((q) => grown(q, 0.03)), 0.0065);
      on("cabGlass", [QUARTER, DROP], 0.0095);
      on("frameBlack", [rect(2.5, 3.05, 2.16, 2.2)], 0.0125);
    });
    m.scope("cab joints", () => {
      on("seamDark", [rect(0.6, JOIN - 0.02, 1.36, 1.373)], 0.004);
      on("seamDark", [rect(JOIN - 0.02, JOIN - 0.006, BODY.grey, 2.05), rect(JOIN - 0.02, JOIN - 0.006, HIGH_BAND[1] + 0.005, 3.5)], 0.007);
    });
    m.scope("cab marks", () => {
      if (!marks.erzgebirge) {
        // the network's blue plate under the window
        on("signBlue", [rect(2.2, 3.06, 1.585, 1.83)], 0.006);
        const back = -0.3, front = -0.43;
        write("signPale", [[[front, 1.585], [back - 0.06, 1.585], [back, 1.83], [front, 1.83]]], 2.63, 0.0085);
        write("signWhite", [...words("BAHNLAND", 0.06, 1.725, 0.068, 0.058, 0.01, 0.013), ...words("BAYERN", 0.015, 1.63, 0.068, 0.058, 0.01, 0.013)], 2.63, 0.0085);
      } else if (s * e > 0) {
        // on the right side the operator's name under the window's point, Saxony's arms behind it
        write("signWhite", words("Erzgebirgsbahn", 0, 1.9, 0.09, 0.064, 0.007, 0.016, 0.2), 1.88, 0.006);
        const arms: Pt[] = [[-0.14, 1.83], [-0.14, 1.63], [-0.09, 1.56], [0, 1.53], [0.09, 1.56], [0.14, 1.63], [0.14, 1.83]];
        write("signWhite", [arms], 2.85, 0.006);
        write("armsGreen", [0, 1, 2].map((k) => rect(-0.12, 0.12, 1.775 - k * 0.06, 1.805 - k * 0.06)), 2.85, 0.0085);
        write("armsGreen", [[[-0.085, 1.6], [0.085, 1.6], [0, 1.55]]], 2.85, 0.0085);
      }
    });
    m.scope("apron marks", () => {
      const low = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, APRON_SKIN, 0, mat, polys, proud);
      // the coupler cover's joint and the one behind it, both curving forward to the hem
      for (const line of [[[1.5, 0.905], [1.48, 0.72], [1.4, 0.6], [1.3, 0.5], [1.24, 0.36], [1.23, 0.27]], [[2.9, 0.905], [2.92, 0.72], [2.88, 0.6], [2.8, 0.5], [2.7, 0.38]]] as Pt[][]) {
        const quads: Pt[][] = [];
        for (let i = 0; i + 1 < line.length; i++) { const a = line[i]!, b = line[i + 1]!; quads.push([[a[0] - 0.007, a[1]], [b[0] - 0.007, b[1]], [b[0] + 0.007, b[1]], [a[0] + 0.007, a[1]]]); }
        low("seamDark", quads, 0.004);
      }
      // the small white notices, the round socket by the joint
      low("signWhite", [rect(2.05, 2.11, 0.78, 0.84), rect(2.5, 2.56, 0.77, 0.85), ...[0, 1, 2].map((k) => rect(2.14, 2.34, 0.82 - k * 0.03, 0.832 - k * 0.03))], 0.005);
      low("frameBlack", [disc(3.12, 0.79, 0.07, 0.07, 10)], 0.005);
      low("steelPale", [disc(3.12, 0.79, 0.045, 0.045, 10)], 0.008);
      low("signYellow", [rect(3.27, 3.36, 0.82, 0.87)], 0.005);
      // the bolts of the lower edge
      low("steelPale", [disc(0.95, 0.4, 0.016, 0.016, 6), disc(1.06, 0.4, 0.016, 0.016, 6)], 0.005);
    });
  }
}

/** The place on the windscreen or the panel at half width z and height y, `proud` off it. */
function onFront(z: number, y: number, proud: number): Vec3 {
  const a = Math.abs(z);
  const area = (p: Pt, q: Pt, r: Pt): number => (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
  for (const t of [...SCREEN_SKIN, ...cells(FRONT.slice(SEAM, SCREEN + 1), -1, () => "maskBlack"), ...PANEL_SKIN]) {
    const p = t.p[0]!, q = t.p[1]!, r = t.p[2]!, A: Pt = [p[2], p[1]], B: Pt = [q[2], q[1]], C: Pt = [r[2], r[1]], w = area(A, B, C);
    if (Math.abs(w) < 1e-9) continue;
    const k1 = area(A, [a, y], C) / w, k2 = area(A, B, [a, y]) / w, k0 = 1 - k1 - k2;
    if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
    return [p[0] * k0 + q[0] * k1 + r[0] * k2 + t.n[0] * proud, y + t.n[1] * proud, z];
  }
  return [0.8, y, z];
}

/** The number, the lamps, the display, the sign, the stickers, the wiper and the dome's lamp. */
function face(m: MeshBuilder, X: At, e: number, marks: CabMarks): void {
  for (const s of [1, -1]) {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, PANEL_SKIN, 2, mat, polys, proud);
    /** Read from ahead, u to the viewer's right. */
    const write = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => on(mat, flipX(s, e, polys), proud);
    m.scope(s > 0 ? "lamp right" : "lamp left", () => {
      // the dark unit behind the panel's glass: outside the diode lamp, white ahead and red behind, inside a clear reflector
      on("lampUnit", [[[0.35, 1.59], [0.862, 1.59], [0.9, 1.8], [0.41, 1.8]]], 0.004);
      on("lampRing", [disc(0.68, 1.7, 0.096, 0.09, 14)], 0.0075);
      on("lampHead", [disc(0.68, 1.7, 0.082, 0.077, 14)], 0.011);
      on("lampRed", [0, 1, 2, 3, 4, 5].map((k) => disc(0.68 + 0.052 * Math.cos((k * Math.PI) / 3), 1.7 + 0.049 * Math.sin((k * Math.PI) / 3), 0.013, 0.013, 5)), 0.0145);
      on("lampRing", [disc(0.46, 1.7, 0.074, 0.07, 12)], 0.0075);
      on("lampClear", [disc(0.46, 1.7, 0.058, 0.055, 12)], 0.011);
      on("lampRing", [disc(0.46, 1.7, 0.02, 0.02, 6)], 0.0145);
    });
    m.scope("letters", () => {
      const sign = dbSign(marks.signAt, 1.695, 0.155);
      write("signWhite", [sign.plate], 0.006);
      write("logoRed", sign.ink, 0.0095);
    });
    m.scope("number", () => write("signWhite", words(marks.number, marks.numberAt, 1.44, 0.078, 0.048, 0.008, 0.0145), 0.005));
    m.scope("destination", () => {
      on("shelf", [[[0, 1.828], [0.92, 1.828], [0.923, 1.842], [0, 1.842]]], 0.0045);
      on("displayBack", [[[0, 1.9], [0.72, 1.9], [0.74, 2.14], [0, 2.14]]], 0.0045);
      write("displayLit", words(marks.display, 0, 1.955, 0.125, 0.062, 0.016, 0.0145), 0.0075);
    });
    m.scope("stickers", () => {
      const pane = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, SCREEN_SKIN, 2, mat, flipX(s, e, polys), proud);
      if (!marks.erzgebirge) pane("signOrange", [disc(0.87, 2.47, 0.09, 0.075, 12)], 0.005);
      else { pane("signWhite", [disc(-0.92, 2.42, 0.085, 0.075, 12)], 0.005); pane("seamBlack", words("S", -0.92, 2.375, 0.09, 0.09, 0, 0.026), 0.008); }
    });
    m.scope("roof lamp", () => {
      // the third headlight behind its square pane in the dome
      const y0 = 3.375, y1 = 3.6;
      lay(m, X, e, s, DOME_SKIN, 2, "frameBlack", [rect(0, 0.18, y0, y1)], 0.003);
      lay(m, X, e, s, DOME_SKIN, 2, "roofLampPane", [rect(0, 0.163, y0 + 0.012, y1 - 0.012)], 0.0085);
      lay(m, X, e, s, DOME_SKIN, 2, "lampHead", [disc(0, 3.48, 0.08, 0.06, 10)], 0.014);
    });
  }
  m.scope("wiper", () => {
    const on = (u: number, y: number, proud: number): Vec3 => { const p = onFront(-e * u, y, proud); return [X(p[0]), p[1], p[2]]; };
    // the drive's hood on the seam, the two arms, the blade leaning right
    const hood = on(0.04, 2.32, 0), h: Pt[] = [[-0.24, 2.3], [-0.19, 2.38], [-0.11, 2.42], [0.11, 2.42], [0.19, 2.38], [0.24, 2.3]];
    const slab = h.map((p): Pt => [p[0] - e * 0.04, p[1]]);
    m.sweep("wiperBlack", "x", slab, Math.min(hood[0] - e * 0.16, hood[0] + e * 0.03), slab, Math.max(hood[0] - e * 0.16, hood[0] + e * 0.03));
    const joint = on(0.6, 2.8, 0.05);
    m.rod("wiperBlack", on(0.02, 2.37, 0.06), joint, 0.017, 5);
    m.rod("wiperBlack", on(0.13, 2.36, 0.06), on(0.575, 2.7, 0.05), 0.012, 5);
    const run = [2.37, 2.56, 2.8, 3.05].map((y) => on(0.47 + (y - 2.37) * 0.34, y, 0.028));
    for (let i = 0; i + 1 < run.length; i++) m.rod("wiperBlack", run[i]!, run[i + 1]!, 0.015, 4);
  });
}

/** The cab from the coupler's face to its joint with the body, X the place of d behind the coupler's face. */
export function drawBr642Nose(m: MeshBuilder, X: At, marks: CabMarks): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    skins(m, X, e);
    flank(m, X, e, marks);
    face(m, X, e, marks);
    frontGear(m, X, e);
  });
}
