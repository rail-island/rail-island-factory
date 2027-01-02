// The GE P42DC's three paint schemes (usP42dc.ts; docs/models/us-carbodies.md): where each
// boundary runs, which paint lies where, and the lettering. Every boundary is cut into the
// shell's plates (usP42dcShell.ts); only letters and emblems lie on them. Positions were read
// on the photographs of Amtrak 78 (Phase V), 145 (the 40th anniversary's Phase III) and
// VIA 915 with 910 for its nose (assets/ge-p42dc/SOURCES.md).

import { type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { paint } from "./dieselParts.ts";
import { type Pt } from "./sliceLoft.ts";
import { line } from "./emdF7Nose.ts";
import { AMTRAK_WIDTH, box, field, laid, wordmark, type Flat } from "./usF40phNose.ts";
import { P42_CHEEK, P42_CORNER, P42_CREASE, P42_EAVE, P42_REAR, P42_TIP, cheekFlat, faceD, heightAt, sideFlat, type PaintLine, type Patch, type Zone } from "./usP42dcShell.ts";

export const P42_PAL = {
  silver: paint("#c3c8ce", 0.4), sillGrey: paint("#b1b3b2", 0.5), amBlue: paint("#195b8f", 0.4), amRed: paint("#c63238", 0.4), letterBlue: paint("#1a5580", 0.4),
  roofBlue: paint("#34597a", 0.5), skirtGrey: paint("#5b6369", 0.6), white: paint("#eef0ee", 0.4),
  oldSilver: paint("#c6c6c0", 0.4), oldRed: paint("#ea4014", 0.4), oldBlue: paint("#1480c0", 0.4), black: paint("#22252a", 0.5), roofBlack: paint("#343a42", 0.6),
  teal: paint("#1d78a6", 0.4), tealDark: paint("#1b5878", 0.5), yellow: paint("#eab020", 0.4), viaGrey: paint("#9a9fa1", 0.45), viaPale: paint("#b9c3c4", 0.4), viaLine: paint("#b88f38", 0.45), viaRed: paint("#c8202f", 0.4), viaBlue: paint("#27364b", 0.45),
  flagBlue: paint("#2b3c6e", 0.5), flagRed: paint("#b8323a", 0.5),
} satisfies Record<string, MaterialSpec>;

export interface P42Livery {
  id: "phaseV" | "phaseIII" | "via";
  title: string;
  number: string;
  /** Roof hatches, doors' seams, the sides' posts beside the left filters, the plough and the skirt. */
  roof: string;
  seam: string;
  post: string;
  rail: string;
  plough: string;
  skirt: string;
  /** The number board's plate and figures. */
  board: string;
  figure: string;
  /** The distant model's bands: [foot, top, paint] and its leaning band: [rear end, paint]. */
  far: ReadonlyArray<readonly [number, number, string]>;
  farBand: ReadonlyArray<readonly [number, string]>;
  /** The distant nose: the cheek's lower paint, the raked face's, the lower plate's; where the cheek's boundary meets the side; stripes under it. */
  farNose: readonly [string, string, string];
  farRise: number;
  farStripes: Array<[number, number, number, string, string]>;
  rearWall: string;
}
export const P42_LIVERIES: Record<string, P42Livery> = {
  // Amtrak 78 as photographed
  phaseV: {
    id: "phaseV", title: "Amtrak Phase V", number: "78", roof: "roofBlue", seam: "seamGrey", post: "sash", rail: "rail", plough: "ploughGrey", skirt: "skirtGrey", board: "boardBlack", figure: "figurePale",
    far: [[1.18, 1.265, "amRed"], [1.265, P42_CREASE, "silver"]], farBand: [[4.15, "amBlue"], [12.5, "silver"], [30, "roofBlue"]], farNose: ["silver", "amBlue", "silver"], farRise: 2.9, farStripes: [], rearWall: "silver",
  },
  // Amtrak 145, one of the units painted for the 40th anniversary in 2011
  phaseIII: {
    id: "phaseIII", title: "Amtrak Phase III", number: "145", roof: "roofBlack", seam: "seamGrey", post: "sash", rail: "rail", plough: "ploughBlack", skirt: "black", board: "boardBlack", figure: "figurePale",
    far: [[1.18, 1.51, "black"], [1.51, 2.084, "oldSilver"], [2.084, 2.28, "oldBlue"], [2.28, 2.5, "white"], [2.5, 2.714, "oldRed"], [2.714, P42_CREASE, "oldSilver"]], farBand: [[4.15, "black"], [30, "oldSilver"]], farNose: ["oldRed", "black", "oldRed"], farRise: 2.714, farStripes: [[1.96, 2.13, 2.5, "oldSilver", "oldSilver"]], rearWall: "oldSilver",
  },
  // VIA Rail 915 in the paint the type was delivered in
  via: {
    id: "via", title: "VIA Rail", number: "915", roof: "teal", seam: "seamDark", post: "sash", rail: "railDark", plough: "ploughGrey", skirt: "tealDark", board: "boardWhite", figure: "letterBlack",
    far: [[1.18, 1.49, "tealDark"], [1.49, 1.84, "yellow"], [1.84, 3.15, "viaGrey"], [3.15, P42_CREASE, "yellow"]], farBand: [[30, "teal"]], farNose: ["yellow", "teal", "teal"], farRise: 2.8, farStripes: [], rearWall: "viaGrey",
  },
};

// --- where the paint changes -------------------------------------------------------------------

const C = P42_CORNER;
/** From the corner up the cheek and the side to the eaves behind the cab. */
const CAB_V: readonly Pt[] = [[C.d, C.knee], [P42_CHEEK, 2.855], [2.95, P42_CREASE], [4.45, P42_EAVE]];
/** The blue of the roof hanging down over the rear half's band. */
const SWOOSH: readonly Pt[] = [[12.1, P42_EAVE], [13.2, 3.83], [14.4, 3.68], [15.5, 3.57], [16.8, 3.48], [18.0, 3.44], [18.8, 3.47], [19.6, 3.62], [20.1, 3.8], [P42_REAR, P42_EAVE]];
const CAB_III: readonly Pt[] = [[C.d, C.knee], [0.74, 2.54], [1.16, 2.72], [P42_CHEEK, 2.905], [2.9, P42_CREASE], [4.05, P42_CREASE], [4.3, P42_EAVE]];
/** The level stripes' edges, and how far each has dropped at the nose's corner and at its tip. */
const STRIPES: ReadonlyArray<{ y: number; corner: number; tip: number }> = [
  { y: 2.714, corner: C.knee, tip: 2.116 }, { y: 2.5, corner: 2.19, tip: 1.936 }, { y: 2.28, corner: 2.04, tip: 1.8 }, { y: 2.084, corner: 1.9, tip: 1.66 },
];
const DS: readonly number[] = [C.d, 0.6, 0.8, 1.0, 1.25, P42_CHEEK, 2.0, 2.7];
const curved = (s: { y: number; corner: number }): Pt[] => [...DS.map((d): Pt => [d, s.y - (s.y - s.corner) * Math.pow(Math.max(0, (2.7 - d) / (2.7 - C.d)), 3.1)]), [P42_REAR, s.y]];
const CURVES: readonly Pt[][] = STRIPES.map((s) => curved(s));
/** VIA's teal over the yellow, and the yellow's stepped end over the grey. */
const TEAL: readonly Pt[] = [[C.d, 1.95], [0.8, 2.2], [1.2, 2.41], [P42_CHEEK, 2.57], [2.1, 2.74], [2.8, 2.92], [3.5, 3.05], [4.2, 3.18], [4.87, 3.28], [5.6, P42_CREASE], [P42_REAR, P42_CREASE]];
const PALE: readonly Pt[] = [[C.d, 1.92], [0.8, 2.165], [1.2, 2.37], [P42_CHEEK, 2.525], [2.1, 2.695], [2.8, 2.87], [3.5, 3.0], [4.2, 3.12], [4.87, 3.2], [5.6, 3.24], [8.0, 3.24], [11.5, 3.29], [P42_REAR, 3.29]];
/** The same edges across the nose, in |z|. */
const TEAL_NOSE: readonly Pt[] = [[0, 1.765], [1.0, 1.78], [C.z, 1.95]];
const PALE_NOSE: readonly Pt[] = [[0, 1.764], [1.0, 1.765], [C.z, 1.92]];
/** The thin lines between the yellow bars: height, front and rear end. */
const BARS: ReadonlyArray<readonly [number, number, number]> = [[2.0, 0.85, 4.25], [2.25, 1.2, 4.88], [2.49, 1.9, 5.97], [2.78, 3.0, 8.0], [2.94, 3.9, 9.4]];
const BAR = 0.035;
const LAST_BAR = 3.17;
const FEATHER: readonly Pt[] = [[4.1, 1.84], [4.25, 2.0], [4.56, 2.17], [4.88, 2.25], [5.24, 2.43], [5.97, 2.49], [6.29, 2.59], [7.0, 2.64], [7.25, 2.73], [8.0, 2.78], [8.4, 2.89], [9.4, 2.94], [9.8, 3.04], [11.0, 3.08], [11.4, LAST_BAR], [P42_REAR, LAST_BAR]];

const FLANK: readonly Zone[] = ["cheek", "side", "band", "corner", "pillar"];
const level = (y: number): PaintLine[] => [{ zones: ["lower"], axis: "z", path: [[0, y], [C.z, y]] }, { zones: ["cheek", "side", "corner"], axis: "d", path: [[C.d, y], [P42_REAR, y]] }];
const flank = (path: readonly Pt[]): PaintLine => ({ zones: FLANK, axis: "d", path });

/** The boundaries a scheme cuts into the shell. */
export function paintLines(l: P42Livery): PaintLine[] {
  switch (l.id) {
    case "phaseV": return [...level(1.265), ...level(1.51), flank(CAB_V), flank(SWOOSH)];
    case "phaseIII": return [
      ...level(1.51), ...level(1.545), flank(CAB_III), ...CURVES.map((c) => flank(c)),
      ...STRIPES.slice(1).map((s): PaintLine => ({ zones: ["lower"], axis: "z", path: [[0, s.tip], [C.z, s.corner]] })),
    ];
    default: return [
      ...level(1.49), { zones: ["side", "corner"], axis: "d", path: [[4.1, 1.84], [P42_REAR, 1.84]] }, flank(TEAL), flank(PALE), { zones: ["side", "corner"], axis: "d", path: FEATHER },
      { zones: ["rear"], axis: "z", path: [[0, P42_CREASE], [1.6, P42_CREASE]] },
      { zones: ["lower"], axis: "z", path: TEAL_NOSE }, { zones: ["lower"], axis: "z", path: PALE_NOSE },
      ...BARS.flatMap(([y, d0, d1]): PaintLine[] => [y - BAR, y].map((h): PaintLine => ({ zones: ["cheek", "side"], axis: "d", path: [[d0, h], [d1, h]] }))),
    ];
  }
}

const FACE: readonly Zone[] = ["panel", "raked", "pillar"];
/** The paint of a plate of the shell; `mid` its middle as [d, y, z]. */
export function paintOf(l: P42Livery, p: Patch, mid: Vec3): string {
  const d = mid[0], y = mid[1], z = Math.abs(mid[2]);
  if (p.zone === "belly") return "underframe";
  const low = p.zone === "lower", top = p.zone === "roof" || p.zone === "brow" || (p.zone === "corner" && y > P42_EAVE);
  switch (l.id) {
    case "phaseV":
      if (p.zone === "tank") return "skirtGrey";
      if (top || p.zone === "eave") return d > 4.6 ? "roofBlue" : "amBlue";
      if (FACE.includes(p.zone)) return "amBlue";
      if (p.zone !== "rear" && y < 1.265) return "amRed";
      if (p.zone !== "rear" && y < 1.51) return "sillGrey";
      if (low || p.zone === "rear") return "silver";
      if (d < 4.45 && y > heightAt(CAB_V, d)) return "amBlue";
      return d > 12.1 && y > heightAt(SWOOSH, d) ? "roofBlue" : "silver";
    case "phaseIII": {
      if (p.zone === "tank") return "black";
      if (top || p.zone === "eave") return "roofBlack";
      if (FACE.includes(p.zone)) return "black";
      if (p.zone === "rear") return "oldSilver";
      if (y < 1.51) return "black";
      if (y < 1.545) return "white";
      if (!low && d < 4.3 && y > heightAt(CAB_III, d)) return "black";
      const edge = (i: number): number => { const s = STRIPES[i]!; return low ? s.tip + ((s.corner - s.tip) * z) / C.z : heightAt(CURVES[i]!, d); };
      if (y > edge(0)) return "oldSilver";
      return y > edge(1) ? "oldRed" : y > edge(2) ? "white" : y > edge(3) ? "oldBlue" : "oldSilver";
    }
    default:
      if (p.zone === "tank") return "tealDark";
      if (top || p.zone === "eave" || FACE.includes(p.zone) || p.zone === "band") return "teal";
      if (p.zone === "rear") return y > P42_CREASE ? "teal" : "viaGrey";
      if (y < 1.49) return "tealDark";
      if (low) return y > heightAt(TEAL_NOSE, z) ? "teal" : y > heightAt(PALE_NOSE, z) ? "viaPale" : "yellow";
      if (y > heightAt(TEAL, d)) return "teal";
      if (y > heightAt(PALE, d)) return "viaPale";
      for (const b of BARS) if (d > b[1] && d < b[2] && y > b[0] - BAR && y < b[0]) return "viaLine";
      return d < 4.1 || y < 1.84 || y > heightAt(FEATHER, d) ? "yellow" : "viaGrey";
  }
}

// --- lettering -----------------------------------------------------------------------------------

/** How far lettering stands off its plate. */
const INK = 0.005;
/** Lays a figure given in (u, v), u rightward as read, on a flat whose first coordinate runs along `dir`. */
type Lay = (mat: string, polys: readonly Pt[][], p?: number) => void;
const layer = (m: MeshBuilder, f: Flat, a0: number, dir: number, b: number, h: number, wide = 1): Lay =>
  (mat, polys, p = INK) => { for (const q of polys) field(m, mat, f, q.map(([u, v]): Pt => [a0 + dir * u * h * wide, b + v * h]), p); };

const oval = (x: number, y: number, rx: number, ry: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [x + rx * Math.cos((2 * Math.PI * i) / n), y + ry * Math.sin((2 * Math.PI * i) / n)]);
/** The figures of the painted numbers as centre lines in a unit box. */
const FIGURES: Record<string, { ring: Pt[][]; lines: Pt[][] }> = {
  "1": { ring: [], lines: [[[0.12, 0.76], [0.56, 0.985]], [[0.56, 1], [0.56, 0]]] },
  "4": { ring: [], lines: [[[1, 0.25], [0.02, 0.25]], [[0.06, 0.27], [0.72, 1]], [[0.74, 1], [0.74, 0]]] },
  "5": { ring: [], lines: [[[0.92, 1], [0.16, 1], [0.06, 0.52]], [[0.06, 0.54], [0.3, 0.63], [0.62, 0.62], [0.9, 0.5], [0.98, 0.31], [0.88, 0.12], [0.62, 0], [0.34, 0], [0.1, 0.1], [0, 0.24]]] },
  "7": { ring: [], lines: [[[0, 1], [1, 1]], [[0.98, 0.97], [0.62, 0.55], [0.38, 0]]] },
  "8": { ring: [oval(0.5, 0.26, 0.5, 0.26, 14), oval(0.5, 0.77, 0.43, 0.23, 14)], lines: [] },
  "9": { ring: [oval(0.5, 0.69, 0.5, 0.31, 14)], lines: [[[1, 0.69], [0.96, 0.36], [0.84, 0.14], [0.6, 0.01], [0.32, 0.01], [0.12, 0.13]]] },
};
/** An open stroke `grow` wider and longer than its weight. */
function stroke(path: readonly Pt[], weight: number, grow: number): Pt[][] {
  const q = path.slice(), a = q[0]!, b = q[1]!, c = q[q.length - 1]!, d = q[q.length - 2]!;
  const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - d[0], c[1] - d[1]);
  q[0] = [a[0] + (((a[0] - b[0]) / la) * grow) / 2, a[1] + (((a[1] - b[1]) / la) * grow) / 2];
  q[q.length - 1] = [c[0] + (((c[0] - d[0]) / lc) * grow) / 2, c[1] + (((c[1] - d[1]) / lc) * grow) / 2];
  return line(q, weight + grow);
}
/** Figures on a flat, centred at a, foot at b, running along `dir`; `halo` a line of another paint round them. */
export function p42Figures(m: MeshBuilder, f: Flat, text: string, a: number, dir: number, b: number, h: number, w: number, gap: number, weight: number, mat: string, halo?: string, p = INK): void {
  const lay = (mt: string, grow: number, off: number) => {
    for (let i = 0; i < text.length; i++) {
      const u0 = i * (w + gap) - (text.length * (w + gap) - gap) / 2 + weight / 2;
      const at = ([x, y]: Pt): Pt => [a + dir * (u0 + x * (w - weight)), b + weight / 2 + y * (h - weight)];
      const g = FIGURES[text.charAt(i)]!;
      for (const r of g.ring) for (const q of line(r.map(at), weight + grow, true)) field(m, mt, f, q, off);
      for (const t of g.lines) for (const q of stroke(t.map(at), weight, grow)) field(m, mt, f, q, off);
    }
  };
  if (halo) lay(halo, h * 0.14, p);
  lay(mat, 0, halo ? p + 0.004 : p);
}

/** Roman letters as strokes whose weight changes along them: [x, y, weight] in units of the capitals' height. */
type Nib = readonly [number, number, number];
const THIN = 0.045, FAT = 0.17;
const ARC_A: readonly Nib[] = [[0.4, 0.44, THIN], [0.24, 0.4, 0.1], [0.11, 0.3, FAT], [0.11, 0.17, FAT], [0.2, 0.05, 0.08], [0.33, 0.05, THIN], [0.42, 0.15, THIN]];
const ROMAN: Record<string, { w: number; strokes: ReadonlyArray<readonly Nib[]> }> = {
  C: { w: 0.82, strokes: [[[0.78, 0.68, THIN], [0.72, 0.84, 0.06], [0.58, 0.95, 0.07], [0.44, 0.975, THIN], [0.27, 0.92, 0.09], [0.14, 0.74, 0.16], [0.1, 0.5, 0.19], [0.14, 0.26, 0.16], [0.27, 0.08, 0.09], [0.44, 0.025, THIN], [0.62, 0.06, 0.06], [0.78, 0.22, THIN]], [[0.765, 0.98, 0.04], [0.765, 0.66, 0.04]]] },
  a: { w: 0.62, strokes: [[[0.08, 0.5, 0.12], [0.16, 0.62, 0.07], [0.3, 0.655, 0.05], [0.42, 0.6, 0.1], [0.46, 0.48, 0.15], [0.46, 0.14, 0.15], [0.5, 0.04, 0.07], [0.6, 0.05, 0.04]], ARC_A] },
  n: { w: 0.7, strokes: [[[0.14, 0.64, 0.15], [0.14, 0, 0.15]], [[0.02, 0.64, 0.05], [0.16, 0.64, 0.05]], [[0.02, 0.022, THIN], [0.26, 0.022, THIN]], [[0.2, 0.5, THIN], [0.32, 0.63, 0.06], [0.46, 0.62, 0.11], [0.54, 0.48, 0.15], [0.54, 0, 0.15]], [[0.42, 0.022, THIN], [0.66, 0.022, THIN]]] },
  d: { w: 0.7, strokes: [[[0.52, 1, 0.15], [0.52, 0, 0.15]], [[0.38, 0.98, THIN], [0.56, 0.98, THIN]], [[0.5, 0.022, THIN], [0.66, 0.022, THIN]], [[0.46, 0.56, THIN], [0.32, 0.65, 0.05], [0.18, 0.57, 0.12], [0.1, 0.42, FAT], [0.1, 0.22, FAT], [0.18, 0.07, 0.12], [0.3, 0.025, 0.05], [0.46, 0.11, THIN]]] },
  V: { w: 0.86, strokes: [[[0.12, 0.98, FAT], [0.45, 0.02, 0.12]], [[0.76, 0.98, 0.06], [0.45, 0.02, 0.06]]] },
  I: { w: 0.3, strokes: [[[0.15, 1, FAT], [0.15, 0, FAT]]] },
  A: { w: 0.86, strokes: [[[0.08, 0, 0.06], [0.42, 1, 0.06]], [[0.42, 1, 0.12], [0.76, 0, FAT]], [[0.2, 0.33, 0.05], [0.62, 0.33, 0.05]]] },
  R: { w: 0.84, strokes: [[[0.15, 1, FAT], [0.15, 0, FAT]], [[0.15, 0.97, 0.05], [0.45, 0.96, 0.07], [0.6, 0.84, 0.15], [0.6, 0.66, 0.15], [0.45, 0.52, 0.07], [0.15, 0.5, 0.05]], [[0.38, 0.5, 0.12], [0.74, 0, 0.15]]] },
  i: { w: 0.3, strokes: [[[0.14, 0.64, 0.15], [0.14, 0, 0.15]], [[0.14, 0.95, 0.15], [0.14, 0.8, 0.15]]] },
  l: { w: 0.3, strokes: [[[0.14, 1, 0.15], [0.14, 0, 0.15]]] },
  "0": { w: 0.68, strokes: [[[0.3, 0.98, 0.05], [0.14, 0.82, 0.13], [0.1, 0.5, FAT], [0.14, 0.18, 0.13], [0.3, 0.02, 0.05], [0.46, 0.18, 0.13], [0.5, 0.5, FAT], [0.46, 0.82, 0.13], [0.3, 0.98, 0.05]]] },
  "1": { w: 0.5, strokes: [[[0.24, 1, FAT], [0.24, 0, FAT]], [[0.06, 0.84, 0.06], [0.24, 0.97, 0.06]], [[0.06, 0.025, 0.05], [0.42, 0.025, 0.05]]] },
  "2": { w: 0.68, strokes: [[[0.1, 0.74, 0.13], [0.16, 0.92, 0.07], [0.32, 0.98, 0.06], [0.48, 0.88, 0.13], [0.5, 0.68, FAT], [0.38, 0.42, 0.1], [0.08, 0.06, 0.06]], [[0.06, 0.05, 0.1], [0.58, 0.05, 0.12]]] },
  "7": { w: 0.62, strokes: [[[0.04, 0.94, 0.12], [0.56, 0.94, 0.12]], [[0.54, 0.92, 0.06], [0.34, 0.5, 0.11], [0.24, 0, FAT]]] },
  "9": { w: 0.68, strokes: [[[0.3, 0.98, 0.05], [0.14, 0.86, 0.13], [0.1, 0.68, FAT], [0.16, 0.48, 0.11], [0.32, 0.4, 0.05], [0.46, 0.54, 0.08], [0.5, 0.7, FAT], [0.44, 0.88, 0.12], [0.3, 0.98, 0.05]], [[0.5, 0.62, FAT], [0.46, 0.3, 0.13], [0.34, 0.08, 0.08], [0.12, 0.02, 0.06]]] },
};
/** A stroke whose weight changes along it, as quads. */
function nib(path: readonly Nib[]): Pt[][] {
  const edge = path.map((p, i): Pt[] => {
    const a = path[Math.max(0, i - 1)]!, b = path[Math.min(path.length - 1, i + 1)]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * (p[2] / 2), ny = ((b[0] - a[0]) / l) * (p[2] / 2);
    return [[p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny]];
  });
  return Array.from({ length: path.length - 1 }, (_, i): Pt[] => [edge[i]![0]!, edge[i + 1]![0]!, edge[i + 1]![1]!, edge[i]![1]!]);
}
const romanWidth = (text: string, gap: number): number => { let w = -gap; for (let i = 0; i < text.length; i++) w += text.charAt(i) === " " ? 0.3 : ROMAN[text.charAt(i)]!.w + gap; return w; };
/** Roman lettering `long` metres long, centred at a. */
function roman(m: MeshBuilder, f: Flat, text: string, a: number, dir: number, b: number, h: number, long: number, mat: string, gap = 0.04): void {
  const wide = long / (romanWidth(text, gap) * h), lay = layer(m, f, a - (dir * long) / 2, dir, b, h, wide);
  let u = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.charAt(i) === " ") { u += 0.3; continue; }
    const g = ROMAN[text.charAt(i)]!, at = u;
    for (const s of g.strokes) lay(mat, nib(s).map((q) => q.map(([x, y]): Pt => [x + at, y])));
    u += g.w + gap;
  }
}

/** The same lettering as bare quads, one unit wide and one tall. */
function nibs(text: string, gap: number): Pt[][] {
  const out: Pt[][] = [], k = 1 / romanWidth(text, gap);
  let u = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.charAt(i) === " ") { u += 0.3; continue; }
    const g = ROMAN[text.charAt(i)]!, at = u;
    for (const s of g.strokes) for (const q of nib(s)) out.push(q.map(([x, y]): Pt => [(x + at) * k, y]));
    u += g.w + gap;
  }
  return out;
}

/** "AMTRAK" in broad capitals: centre lines in a unit box 1.5 wide, each letter's width. */
const CAPITALS: Record<string, Pt[][]> = {
  A: [[[0, 0], [0.72, 1]], [[0.72, 1], [1.44, 0]], [[0.3, 0.27], [1.14, 0.27]]],
  M: [[[0, 0], [0, 1]], [[0.03, 1], [0.8, 0.12]], [[0.8, 0.12], [1.57, 1]], [[1.6, 1], [1.6, 0]]],
  T: [[[0, 1], [1.32, 1]], [[0.66, 1], [0.66, 0]]],
  R: [[[0, 0], [0, 1], [0.95, 1], [1.16, 0.86], [1.16, 0.58], [0.95, 0.42], [0, 0.42]], [[0.68, 0.42], [1.22, 0]]],
  K: [[[0, 0], [0, 1]], [[1.16, 1], [0.05, 0.4]], [[0.42, 0.62], [1.24, 0]]],
};
const ADVANCE: Record<string, number> = { A: 1.44, M: 1.6, T: 1.32, R: 1.2, K: 1.22 };
/** The name `long` metres long from a0 on, capitals h tall. */
function capitals(m: MeshBuilder, f: Flat, a0: number, dir: number, b: number, h: number, long: number, mat: string): void {
  const text = "AMTRAK", W = 0.28, gap = 0.2 + W;
  let total = -gap + W;
  for (let i = 0; i < text.length; i++) total += ADVANCE[text.charAt(i)]! + gap;
  const wide = long / (total * h);
  const tris: Pt[] = [];
  let u = W / 2;
  for (let i = 0; i < text.length; i++) {
    const at = u;
    for (const l of CAPITALS[text.charAt(i)]!)
      for (const q of line(l.map(([x, y]): Pt => [x + at, W / 2 + y * (1 - W)]), W)) {
        const r = q.map(([x, y]): Pt => [a0 + dir * x * h * wide, b + Math.max(0, Math.min(1, y)) * h]);
        tris.push(r[0]!, r[1]!, r[2]!, r[0]!, r[2]!, r[3]!);
      }
    u += ADVANCE[text.charAt(i)]! + gap;
  }
  laid(m, mat, f, tris, INK);
}
/** The travel mark's three sails, upper and lower edge from the broad end to the point, in units of its width (read on Amtrak 167's side). */
const SAILS: ReadonlyArray<{ up: readonly Pt[]; low: readonly Pt[] }> = [
  { up: [[0, 0.277], [0.06, 0.305], [0.122, 0.325], [0.2, 0.338], [0.276, 0.34], [0.345, 0.339], [0.42, 0.335], [0.5, 0.326], [0.56, 0.318], [0.633, 0.308]], low: [[0.122, 0.208], [0.17, 0.231], [0.22, 0.25], [0.28, 0.269], [0.34, 0.282], [0.4, 0.293], [0.46, 0.301], [0.52, 0.306], [0.57, 0.308], [0.633, 0.306]] },
  { up: [[0.188, 0.169], [0.26, 0.203], [0.337, 0.235], [0.43, 0.264], [0.52, 0.286], [0.6, 0.299], [0.684, 0.308], [0.76, 0.311], [0.847, 0.312]], low: [[0.333, 0.1], [0.363, 0.13], [0.398, 0.157], [0.455, 0.191], [0.52, 0.222], [0.59, 0.252], [0.663, 0.28], [0.75, 0.299], [0.847, 0.308]] },
  { up: [[0.408, 0.067], [0.46, 0.109], [0.52, 0.151], [0.59, 0.198], [0.663, 0.245], [0.745, 0.278], [0.827, 0.306], [0.91, 0.327], [1, 0.343]], low: [[0.592, 0.004], [0.624, 0.055], [0.663, 0.106], [0.712, 0.157], [0.765, 0.204], [0.815, 0.24], [0.867, 0.27], [0.93, 0.305], [1, 0.339]] },
];
function sails(m: MeshBuilder, f: Flat, a0: number, dir: number, b: number, w: number, mat: string, p = INK): void {
  const lay = layer(m, f, a0, dir, b, w);
  for (const s of SAILS) lay(mat, Array.from({ length: s.up.length - 1 }, (_, i): Pt[] => [s.low[i]!, s.low[i + 1]!, s.up[i + 1]!, s.up[i]!]), p);
}

/** VIA's three slanted letters in a field 2.12 wide and 1 tall. */
const VIA: readonly Pt[][] = [
  [[0, 0], [0.34, 0], [0.34, 1], [0, 1]], [[0.34, 0], [0.44, 0], [1.06, 1], [0.68, 1], [0.34, 0.45]],
  [[0.56, 0], [0.94, 0], [1.56, 1], [1.18, 1]],
  [[1.78, 0], [2.12, 0], [2.12, 1], [1.78, 1]], [[1.06, 0], [1.44, 0], [1.78, 0.55], [1.78, 1], [1.68, 1]],
];
/** Half a maple leaf about its heart, from its tip round to the stalk. */
const LEAF: readonly Pt[] = [[0, 0.5], [0.1, 0.3], [0.2, 0.35], [0.15, 0.08], [0.29, 0.21], [0.33, 0.13], [0.47, 0.16], [0.42, 0.03], [0.5, -0.04], [0.25, -0.24], [0.28, -0.33], [0.03, -0.29], [0.03, -0.52], [0, -0.52]];
function leaf(m: MeshBuilder, mat: string, f: Flat, a: number, b: number, h: number, p = INK): void {
  const tris: Pt[] = [];
  for (const s of [1, -1]) for (let i = 0; i + 1 < LEAF.length; i++) tris.push([a, b - 0.02 * h], [a + s * LEAF[i]![0] * h, b + LEAF[i]![1] * h], [a + s * LEAF[i + 1]![0] * h, b + LEAF[i + 1]![1] * h]);
  laid(m, mat, f, tris, p);
}
/** The United States' flag as its stripes and field read at this size; the field always toward the nose. */
function flag(m: MeshBuilder, f: Flat, d0: number, d1: number, y0: number, y1: number): void {
  const h = (y1 - y0) / 7, df = d0 + (d1 - d0) * 0.42;
  for (let i = 0; i < 7; i++) field(m, i % 2 ? "white" : "flagRed", f, box(i > 2 ? df : d0, d1, y0 + i * h, y0 + (i + 1) * h), INK);
  field(m, "flagBlue", f, box(d0, df, y0 + 3 * h, y1), INK);
}
/** Words too small to read: a row of short dashes as long as the letters. */
function smallPrint(m: MeshBuilder, mat: string, f: Flat, d0: number, d1: number, y: number, h: number, letters: number): void {
  const w = (d1 - d0) / letters;
  const tris: Pt[] = [];
  for (let i = 0; i < letters; i++) { const a = d0 + (i + 0.14) * w, b = d0 + (i + 0.86) * w, k = y + (i % 3 === 1 ? 0.62 : 1) * h; tris.push([a, y], [b, y], [b, k], [a, y], [b, k], [a, k]); }
  laid(m, mat, f, tris, INK);
}

/** The lettering of one side. `dir` is the way reading runs along d: back on the left side, forward on the right. */
function sideLetters(m: MeshBuilder, l: P42Livery, s: number): void {
  const f = sideFlat(s), dir = s > 0 ? -1 : 1;
  const start = (d0: number, d1: number) => (s > 0 ? d1 : d0);
  const cheek = cheekFlat(s);
  if (l.id === "phaseV") {
    m.scope("travel mark", () => sails(m, f, start(4.25, 7.0), dir, 1.96, 2.75, "letterBlue"));
    m.scope("name", () => capitals(m, f, s > 0 ? 6.55 : 4.7, dir, 2.96, 0.195, 2.25, "letterBlue"));
    m.scope("number", () => p42Figures(m, f, l.number, 14.55, dir, 1.72, 0.62, 0.34, 0.07, 0.085, "amBlue"));
    smallPrint(m, "amBlue", f, 2.15, 2.9, 1.37, 0.075, 11);
    smallPrint(m, "amBlue", cheek, 0.72, 0.9, 1.39, 0.07, 3);
  } else if (l.id === "phaseIII") {
    const w = 2.28;
    m.scope("wordmark", () => wordmark(m, f, start(9.53, 9.53 + w), dir, 2.74, 0.47, "oldBlue", undefined, w / (AMTRAK_WIDTH * 0.47), INK));
    m.scope("years", () => { const k = [8.79, 12.53]; roman(m, f, s > 0 ? "2011" : "1971", k[0]!, dir, 2.78, 0.29, 0.76, "letterBlack"); roman(m, f, s > 0 ? "1971" : "2011", k[1]!, dir, 2.78, 0.29, 0.76, "letterBlack"); });
    m.scope("number", () => p42Figures(m, f, l.number, 10.7, dir, 2.19, 0.36, 0.27, 0.06, 0.07, "letterBlack", "white"));
    m.scope("flag", () => flag(m, f, 2.13, 2.56, 2.83, 3.07));
    smallPrint(m, "white", f, 2.15, 2.9, 1.37, 0.075, 11);
    smallPrint(m, "white", cheek, 0.72, 0.9, 1.39, 0.07, 3);
  } else {
    const long = 1.95, a = start(13.43, 13.43 + long);
    m.scope("logo", () => {
      layer(m, f, a, dir, 2.43, 0.55, 1.45 / (2.12 * 0.55))("yellow", VIA);
      leaf(m, "viaRed", f, a + dir * 1.72, 2.71, 0.44);
      roman(m, f, "VIA Rail Canada", a + (dir * long) / 2, dir, 2.1, 0.19, long, "viaBlue");
    });
    m.scope("Canada", () => {
      // on the skirt, its flag over the last letter
      const c = s > 0 ? 10.6 : 10.24;
      roman(m, f, "Canada", c, dir, 0.85, 0.49, 2.0, "white", 0.07);
      const at = c + dir * 0.93, e = (x: number) => at + dir * x;
      field(m, "viaRed", f, box(e(0.0), e(0.045), 1.335, 1.45), INK); field(m, "viaRed", f, box(e(0.135), e(0.18), 1.335, 1.45), INK); field(m, "white", f, box(e(0.045), e(0.135), 1.335, 1.45), INK);
    });
    m.scope("number", () => p42Figures(m, f, l.number, 2.06, dir, 3.045, 0.27, 0.175, 0.035, 0.055, "white"));
    smallPrint(m, "white", f, 1.88, 2.22, 2.95, 0.045, 6);
  }
}
/** "Amtrak" as on the sides (usF40phNose.ts `wordmark`): each letter's width and centre lines, for the folded face. */
const LOWER_CASE: ReadonlyArray<readonly [number, Pt[][]]> = [
  [0.72, [[[0, 0], [0.36, 0.93], [0.72, 0]], [[0.15, 0.3], [0.57, 0.3]]]],
  [0.84, [[[0, 0], [0, 0.72]], [[0, 0.46], [0.08, 0.59], [0.2, 0.64], [0.33, 0.6], [0.4, 0.47], [0.4, 0]], [[0.4, 0.46], [0.48, 0.59], [0.61, 0.64], [0.74, 0.6], [0.81, 0.47], [0.81, 0]]]],
  [0.32, [[[0.14, 0.92], [0.14, 0]], [[0.14, 0.09], [0.31, 0.09]], [[0, 0.64], [0.31, 0.64]]]],
  [0.23, [[[0, 0], [0, 0.72]], [[0, 0.42], [0.08, 0.57], [0.18, 0.64], [0.32, 0.64]]]],
  [0.56, [[[0.02, 0.5], [0.09, 0.61], [0.25, 0.65], [0.41, 0.61], [0.47, 0.5], [0.47, 0.12], [0.55, 0.05]], [[0.47, 0.38], [0.18, 0.34], [0.04, 0.25], [0.04, 0.14], [0.14, 0.06], [0.28, 0.07], [0.42, 0.16], [0.47, 0.26]]]],
  [0.5, [[[0, 0], [0, 1]], [[0.43, 0.7], [0.03, 0.28]], [[0.16, 0.41], [0.48, 0]]]],
];
/** The lettering on the nose, read from the front: under the number board, or on VIA's lower plate. */
function noseLetters(m: MeshBuilder, l: P42Livery): void {
  /** Each half of the face is its own plane there: a polygon in (z, y) is cut at the centre line. */
  const both = (mat: string, polys: readonly Pt[][]) => {
    for (const q of polys) for (const s of [1, -1]) {
      const c: Pt[] = [];
      for (let i = 0; i < q.length; i++) {
        const a = q[i]!, b = q[(i + 1) % q.length]!;
        if (a[0] * s >= 0) c.push(a);
        if (a[0] * b[0] < 0) c.push([0, a[1] + ((b[1] - a[1]) * a[0]) / (a[0] - b[0])]);
      }
      const tris: Vec3[] = [];
      for (let i = 1; i + 1 < c.length; i++) for (const v of [c[0]!, c[i]!, c[i + 1]!]) tris.push([P42_TIP - faceD(v[0], v[1]) + 0.007, v[1] + 0.004, v[0]]);
      if (tris.length > 0) m.facets(mat, tris, [1, 0.5, 0]);
    }
  };
  if (l.id === "phaseV") {
    m.scope("travel mark", () => both("white", SAILS.flatMap((s) => Array.from({ length: s.up.length - 1 }, (_, i): Pt[] => [s.low[i]!, s.low[i + 1]!, s.up[i + 1]!, s.up[i]!].map(([u, v]): Pt => [0.35 - u * 0.7, 2.735 + v * 0.6])))));
    const text = "AMTRAK", W = 0.29, k = 0.052;
    let u = -0.3;
    for (let i = 0; i < text.length; i++) {
      const c = text.charAt(i), at = u;
      both("white", CAPITALS[c]!.flatMap((t) => line(t.map(([x, y]): Pt => [-(at + x * k), 2.968 + y * 0.062]), W * 0.062)));
      u += ADVANCE[c]! * k + 0.029;
    }
  } else if (l.id === "phaseIII") {
    const k = 1.14 / AMTRAK_WIDTH;
    m.scope("wordmark", () => {
      let u = 0.09;
      for (const [w, strokes] of LOWER_CASE) {
        const at = u;
        // the letters lean a little
        for (const t of strokes) both("white", stroke(t.map(([x, y]): Pt => [at + x + 0.1 * y, 0.02 + y * 0.96]), 0.185, 0).map((q) => q.map(([x, y]): Pt => [0.57 - x * k, 2.77 + y * 0.215])));
        u += w + 0.2;
      }
    });
  } else {
    m.scope("logo", () => {
      both("yellow", VIA.map((q) => q.map(([x, y]): Pt => [0.66 - x * 0.255, 1.93 + y * 0.2])));
      both("viaRed", LEAF.slice(1).map((q, i): Pt[] => [[0, -0.02], LEAF[i]!, q]).flatMap((t) => [1, -1].map((s) => t.map(([x, y]): Pt => [s * x * 0.17, 2.03 + y * 0.17]))));
      both("white", nibs("VIA Rail Canada", 0.045).map((q) => q.map(([x, y]): Pt => [0.66 - x * 0.72, 1.825 + y * 0.07])));
    });
  }
}
/** Every letter and emblem on the nose and the sides. */
export function drawLettering(m: MeshBuilder, l: P42Livery): void {
  m.scope("nose", () => noseLetters(m, l));
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideLetters(m, l, s));
}
/** The rear wall's number. */
export function rearNumber(m: MeshBuilder, l: P42Livery, f: Flat): void {
  p42Figures(m, f, l.number, 0.68, 1, 3.42, 0.27, 0.16, 0.035, 0.05, l.id === "via" ? "white" : l.id === "phaseIII" ? "letterBlack" : "amBlue");
}
