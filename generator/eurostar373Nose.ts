// The Eurostar e300's nose (eurostar373Shape.ts) with its paint and fittings: the bulging coupler hatch,
// the tall slanting lamps with the punched grille between them, the hood's seam over the bonnet, the
// dark cap with the visor's lip under the rounded windscreen, the plough. Both schemes: the yellow
// face of the original (3104, 3308) and the 2011 scheme's grey nose under a narrower yellow (3211, 3015).
//
// Outlines traced on the photographs and cast onto the surface (its header names them): side views are
// [d, y], from above [z, d], from ahead [z, y].

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { beyond, convex, cross, dot, drawPainted, grown, line, painted, placer, star, sub, type At, type Field, type View } from "./eurostar373Skin.ts";
import { CUT, halfSkin, inner, JOIN, point } from "./eurostar373Shape.ts";

/** Whether the palette is the 2011 scheme's. */
export const isBlue = (m: MeshBuilder): boolean => m.materials()["blue"] !== undefined;

// ---------------------------------------------------------------------------
// outlines

/** The cap's edge from above, centre line first, and on along the side to its rear seam. */
const CAP: Pt[] = [[0, 1.74], [0.25, 1.77], [0.47, 1.87], [0.62, 1.97], [0.74, 2.14], [0.83, 2.29], [0.93, 2.47], [1.03, 2.75], [1.1, 3.0]];
const CAP_SIDE: Pt[] = [[3.0, 2.945], [3.36, 3.1], [3.65, 3.2], [4.1, 3.34], [4.6, 3.43], [JOIN, 3.46]];
const CAP_SIDE_BLUE: Pt[] = [[3.0, 2.945], [3.36, 3.09], [3.65, 3.17], [4.1, 3.24], [4.6, 3.28], [JOIN, 3.29]];
/** The windscreen, a small rounded trapeze well inside the cap. */
const PANE: Pt[] = [[0, 3.21], [0.3, 3.22], [0.46, 3.22], [0.545, 3.16], [0.565, 3.02], [0.58, 2.7], [0.58, 2.4], [0.555, 2.22], [0.5, 2.11], [0.4, 2.055], [0.2, 2.03], [0, 2.025]];
/** The round light in the cap's roof. */
const ROOF_LAMP: Pt = [0, 3.76];
/** Yellow lies over this line: the original's from under the lamps, the 2011 scheme's from over them. */
const YELLOW: Pt[] = [[0.3, 1.53], [0.83, 1.53], [0.93, 1.565], [1.13, 1.68], [1.45, 1.845], [1.85, 2.05], [2.33, 2.29], [2.8, 2.55], [3.2, 2.76], [3.6, 2.93], [4.0, 3.07], [4.4, 3.17], [4.8, 3.23], [JOIN, 3.25]];
const YELLOW_BLUE: Pt[] = [[0.9, 1.93], [1.24, 1.93], [1.44, 1.99], [1.92, 2.25], [2.3, 2.45], [2.9, 2.78], [3.34, 2.98], [3.79, 3.14], [4.2, 3.22], [4.6, 3.25]];
/** The white edge under the 2011 yellow, running on as the stripe along the cantrail. */
const WHITE_BLUE: Pt[] = [[0.8, 1.885], [1.28, 1.885], [1.42, 1.92], [1.9, 2.16], [2.5, 2.5], [3.15, 2.83], [3.6, 3.0], [3.95, 3.08], [4.3, 3.12], [JOIN, 3.12]];
/** The blue's front edge leaning over the cab side, foot first; the yellow line under it. */
const BLUE_EDGE: Pt[] = [[1.95, 1.47], [2.06, 1.68], [2.41, 2.035], [2.88, 2.41], [3.44, 2.8], [4.16, 3.12]];
export const LINE_BLUE: Pt = [1.355, 1.47];
/** The original's lower yellow rising from the bogie's opening, and its level behind. */
export const LOW_YELLOW: Pt = [1.07, 1.33];
/** The lamps' glazing from ahead: square against the grille, its lower outer corner round. */
const LAMP: Pt[] = [[0.215, 1.57], [0.6, 1.553], [0.74, 1.565], [0.84, 1.605], [0.91, 1.69], [0.95, 1.8], [0.935, 1.82], [0.215, 1.82]];
/** The coupler hatch's seam from ahead: a flat top with round shoulders; from the side: leaning out to the round lower corners. */
const HATCH: Pt[] = [[0, 1.475], [0.3, 1.482], [0.58, 1.482], [0.7, 1.468], [0.755, 1.445]];
const HATCH_SIDE: Pt[] = [[0.585, 1.452], [0.605, 1.415], [0.622, 1.35], [0.652, 1.24], [0.71, 1.1], [0.765, 0.97], [0.8, 0.89], [0.86, 0.82], [0.93, 0.78]];
/** The hood's seam over the bonnet and down the sides. */
const HOOD_TOP: Pt[] = [[0, 1.47], [0.2, 1.47], [0.47, 1.44], [0.76, 1.42], [0.92, 1.425]];
const HOOD_SIDE: Pt[] = [[1.425, 1.965], [1.44, 1.84], [1.435, 1.6], [1.4, 1.4], [1.39, 1.27], [1.43, 1.1], [1.52, 0.97]];
/** The hatch in the cab's side with the number on it. */
const NUMBER_HATCH: Pt[] = [[1.62, 1.37], [1.62, 1.9], [1.66, 1.97], [2.3, 2.31], [2.38, 2.29], [2.42, 2.16], [2.42, 1.6], [2.37, 1.42], [2.28, 1.33], [1.67, 1.32]];
/** The porthole beside the driver. */
const PORTHOLE: Pt[] = [[4.49, 2.72], [4.51, 2.66], [4.565, 2.63], [4.62, 2.66], [4.64, 2.72], [4.64, 2.96], [4.62, 3.02], [4.565, 3.05], [4.51, 3.02], [4.49, 2.96]];

/** From above, the half of an outline that stands on the +Z half, closed on the centre line. */
const halfOval = (c: Pt, a: number, b: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const t = -Math.PI / 2 + (Math.PI * i) / n; return [c[0] + a * Math.cos(t), c[1] + b * Math.sin(t)]; });

function fields(blue: boolean): Field[] {
  const capSide = blue ? CAP_SIDE_BLUE : CAP_SIDE;
  return [
    // the windscreen in its dark rubber, the roof light, the red line over the cap
    { mat: "cabGlass", parts: star("top", PANE, [0, 2.6]) },
    { mat: "rubber", parts: star("top", grown(PANE, 0.028), [0, 2.6]) },
    { mat: "roofLamp", parts: star("top", halfOval(ROOF_LAMP, 0.25, 0.27, 8), ROOF_LAMP) },
    { mat: "lampRim", parts: star("top", halfOval(ROOF_LAMP, 0.31, 0.34, 8), ROOF_LAMP) },
    { mat: "red", parts: [...line("front", [[-0.02, 3.4], [0.35, 3.395], [0.6, 3.38], [0.82, 3.345], [1.05, 3.295], [1.2, 3.264], [1.3, 3.258]], 0.022).map((p) => ({ ...p, d: [2.9, 4.4] as const })), ...line("side", [[4.05, 3.262], [blue ? JOIN : 4.3, 3.262]], 0.022)] },
    { mat: "canopy", parts: [...star("top", [...CAP, [0, 3.0]], [0.02, 2.9]), ...beyond(capSide, 4.2)] },
    { mat: "cabPane", parts: [convex("side", PORTHOLE)] },
    { mat: "rubber", parts: [convex("side", grown(PORTHOLE, 0.025))] },
    // the lamps, the grille's plate, the seams
    { mat: "lampBowl", parts: star("front", LAMP, [0.55, 1.69]).map((p) => ({ ...p, d: [0, 1.6] as const })) },
    { mat: "seam", parts: star("front", grown(LAMP, 0.02), [0.55, 1.69]).map((p) => ({ ...p, d: [0, 1.6] as const })) },
    { mat: "noseGrille", parts: [{ view: "front", poly: [[-0.02, 1.575], [0.195, 1.575], [0.195, 1.815], [-0.02, 1.815]], d: [0, 1.6] }] },
    { mat: "seam", parts: [...line("front", HATCH, 0.024).map((p) => ({ ...p, d: [0, 1.05] as const })), ...line("side", HATCH_SIDE, 0.02), { view: "front", poly: [[-0.02, 0.72], [0.012, 0.72], [0.012, 1.475], [-0.02, 1.475]], d: [0, 0.6] }] },
    { mat: "seam", parts: [...line("top", HOOD_TOP, 0.014), ...line("side", HOOD_SIDE, 0.014), ...line("side", NUMBER_HATCH, 0.016, true), ...line("side", [[4.4, 2.42], [4.3, 2.3], [4.3, 1.62], [JOIN, 1.62]], 0.012), ...line("side", [[4.4, 3.02], [4.4, 2.42]], 0.012), ...line("side", [[2.62, 1.15], [2.78, 1.25], [3.05, 1.3], [3.6, 1.31]], 0.012)] },
    ...(blue
      ? [
        { mat: "noseYellow", parts: beyond(YELLOW_BLUE, 4) },
        { mat: "white", parts: beyond(WHITE_BLUE, 4) },
        { mat: "blue", parts: [...BLUE_EDGE.slice(1).map((b, i) => { const a = BLUE_EDGE[i]!; return convex("side", [a, b, [JOIN + 0.01, b[1]], [JOIN + 0.01, a[1]]]); })] },
        { mat: "noseYellow", parts: [convex("side", [[1.9, 1.355], [JOIN + 0.01, 1.355], [JOIN + 0.01, 1.47], [1.9, 1.47]]), convex("side", [[1.9, 1.355], [2.02, 1.61], [1.84, 1.57], [1.795, 1.45], [1.82, 1.38], [1.86, 1.355]])] },
      ]
      : [
        { mat: "noseYellow", parts: beyond(YELLOW, 4) },
        { mat: "lowYellow", parts: [convex("side", [[CUT + 0.1, 1.06], [3.6, 1.2], [4.0, 1.28], [4.35, 1.33], [JOIN + 0.01, 1.33], [JOIN + 0.01, 1.06]])] },
      ]),
  ];
}

// ---------------------------------------------------------------------------
// the skin and what closes it

const SKIN = halfSkin();
const CENTRE: Vec3 = [2.4, 1.6, 0];

/** Loose triangles facing away from a point (or toward it). */
function away(m: MeshBuilder, X: At, mat: string, tris: readonly Vec3[], from: Vec3, k = 1): void {
  for (let i = 0; i < tris.length; i += 3) {
    const at = (p: Vec3): Vec3 => [X(p[0]), p[1], p[2]];
    const a = at(tris[i]!), b = at(tris[i + 1]!), c = at(tris[i + 2]!), f = at(from), n = cross(sub(b, a), sub(c, a));
    if (Math.hypot(n[0], n[1], n[2]) < 1e-7) continue;
    const s = dot(n, sub([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], f)) * k < 0 ? -1 : 1;
    m.facets(mat, [a, b, c], [n[0] * s, n[1] * s, n[2] * s]);
  }
}
const quads = (a: readonly Vec3[], b: readonly Vec3[]): Vec3[] => a.slice(1).flatMap((q, i): Vec3[] => [a[i]!, q, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!]);

/** The wall ahead of the leading bogie. */
function bulkhead(m: MeshBuilder, X: At): void {
  m.scope("bulkhead", () => {
    const pts: Vec3[] = [];
    for (const s of [1, -1]) {
      const ring = [2, 2.2, 2.4, 2.6, 2.8, 3, 3.4, 4].map((u): Vec3 => { const p = point(u, CUT, false); return [p[0], p[1], s * p[2]]; });
      for (let i = 1; i < ring.length; i++) pts.push([CUT, 1.05, 0], ring[i - 1]!, ring[i]!);
    }
    away(m, X, "under", pts, CENTRE);
  });
}

/** The recess under the bulge and the plough: rings [d, half width] at a height along the ring's length, tip first. */
const LEDGE: Pt[] = [[0.5, 0], [0.505, 0.18], [0.545, 0.36], [0.65, 0.54], [0.9, 0.7], [1.3, 0.86], [1.8, 1.03], [2.4, 1.17], [CUT - 0.03, 1.25]];
const FOOT: Array<readonly [number, number, number]> = [[0.36, 0, 0.23], [0.375, 0.2, 0.232], [0.44, 0.42, 0.24], [0.6, 0.63, 0.27], [0.87, 0.81, 0.31], [1.25, 0.98, 0.355], [1.8, 1.12, 0.405], [2.4, 1.21, 0.43], [CUT - 0.03, 1.25, 0.45]];
function plough(m: MeshBuilder, X: At): void {
  const deck = 0.63, ring = (f: (i: number) => Vec3): Vec3[] => LEDGE.map((_, i) => f(i));
  m.scope("plough", () => {
    for (const s of [1, -1]) {
      const ledge = ring((i) => [LEDGE[i]![0], deck, s * LEDGE[i]![1]]);
      const back = ring((i) => [LEDGE[i]![0] + (i < 6 ? 0.045 : 0), deck, s * Math.max(0, LEDGE[i]![1] - 0.035)]);
      const top = ring((i) => [back[i]![0], i < 3 ? 0.8 : i < 6 ? 0.84 : 0.96, back[i]![2]]);
      // the blade, hollow between the ledge and its foot
      const mid = ring((i) => { const a = LEDGE[i]!, f = FOOT[i]!; return [a[0] + (f[0] - a[0]) * 0.32, deck + (f[2] - deck) * 0.55, s * (a[1] + (f[1] - a[1]) * 0.32)]; });
      const foot = ring((i) => [FOOT[i]![0], FOOT[i]![2], s * FOOT[i]![1]]);
      const lip = ring((i) => [FOOT[i]![0] + 0.01, FOOT[i]![2] - 0.035, s * Math.max(0, FOOT[i]![1] - 0.006)]);
      away(m, X, "faceBase", quads(top, back), [1.7, 0.75, 0]);
      away(m, X, "plough", quads(back, ledge), [1.7, 0, 0]);
      away(m, X, "plough", [...quads(ledge, mid), ...quads(mid, foot), ...quads(foot, lip)], [1.9, 0.5, 0]);
      // its underside and rear end, dark
      const n = lip.length, under: Vec3[] = [];
      for (let i = 1; i < n; i++) under.push([CUT - 0.03, 0.4, 0], lip[i - 1]!, lip[i]!);
      away(m, X, "under", under, [1.7, 1.5, 0]);
      const end = [top, back, ledge, mid, foot, lip].map((r) => r[n - 1]!), hub: Vec3 = [CUT - 0.03, 0.7, 0];
      away(m, X, "under", [...quads(end, end.map((): Vec3 => hub)), hub, top[n - 1]!, [CUT - 0.03, 0.96, 0], hub, lip[n - 1]!, [CUT - 0.03, 0.4, 0]], [1.7, 0.7, 0]);
    }
  });
}

// ---------------------------------------------------------------------------
// what stands on the skin

type Place = (view: View, p: Pt, s: number, proud: number) => Vec3;

/** A flat disc laid on the skin. */
function disc(m: MeshBuilder, on: Place, mat: string, view: View, c: Pt, r: number, s: number, proud: number, n = 8, k: Pt = [1, 1]): void {
  const mid = on(view, c, s, proud), ring = ngon(n, 1).map(([a, b]): Vec3 => on(view, [c[0] + a * r * k[0], c[1] + b * r * k[1]], s, proud));
  const pts: Vec3[] = [], base = on(view, c, s, proud - 0.05), out = sub(mid, base);
  for (let i = 0; i < n; i++) {
    const a = ring[i]!, b = ring[(i + 1) % n]!;
    pts.push(...(dot(cross(sub(a, mid), sub(b, mid)), out) > 0 ? [mid, a, b] : [mid, b, a]));
  }
  m.facets(mat, pts, out);
}

/** Loose ink triangles [d, y] on the cab's side. */
export function sideInk(m: MeshBuilder, on: Place, mat: string, tris: readonly Pt[], s: number, proud = 0.008): void {
  if (tris.length) m.facets(mat, tris.map((q) => on("side", q, s, proud)), [0, 0, s]);
}

/** The visor: a lip standing out of the cap under the windscreen, black in its middle, its flat top running back to the pane. */
function visor(m: MeshBuilder, X: At, on: Place): void {
  m.scope("visor", () => {
    const edge: Pt[] = [[0, 1.8], [0.15, 1.803], [0.3, 1.835], [0.44, 1.895], [0.56, 1.97], [0.66, 2.07], [0.74, 2.17]], high = [0.16, 0.16, 0.155, 0.14, 0.11, 0.065, 0];
    for (const s of [1, -1]) {
      const foot = edge.map((p): Vec3 => on("top", p, s, 0.002)), brow = foot.map((p, i): Vec3 => [p[0], p[1] + high[i]!, p[2]]);
      const back = brow.map((p, i): Vec3 => (high[i] ? on("front", [edge[i]![0], p[1]], s, 0.002) : p));
      const put = (mat: string, tris: readonly Vec3[], up: boolean): void => {
        for (let i = 0; i < tris.length; i += 3) {
          const [a, b, c] = [tris[i]!, tris[i + 1]!, tris[i + 2]!], n = cross(sub(b, a), sub(c, a)), k = Math.hypot(n[0], n[1], n[2]);
          if (k < 1e-7) continue;
          const f = up ? Math.sign(n[1]) : Math.sign(n[0] * (X(0) - X(1)));
          m.facets(mat, [a, b, c], [(n[0] * f) / k, (n[1] * f) / k, (n[2] * f) / k]);
        }
      };
      put("intake", quads(foot.slice(0, 4), brow.slice(0, 4)), false);
      put("canopy", quads(foot.slice(3), brow.slice(3)), false);
      put("canopy", quads(brow, back), true);
    }
  });
}

/** The grille's punched holes, the lamps in their bowls, the wipers, the hatch's bolts and the towing eye. */
function details(m: MeshBuilder, X: At, on: Place): void {
  m.scope("lamp grille", () => {
    // four rows of six holes
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) disc(m, on, "hole", "front", [-0.155 + k * 0.062, 1.608 + r * 0.059], 0.024, 1, 0.004, 6, [0.8, 1]);
  });
  m.scope("lamps", () => {
    for (const s of [1, -1]) {
      disc(m, on, "lampRing", "front", [0.79, 1.7], 0.092, s, 0.004, 12);
      disc(m, on, "lampHead", "front", [0.79, 1.7], 0.078, s, 0.01, 12);
      disc(m, on, "lampRing", "front", [0.54, 1.69], 0.074, s, 0.004, 12);
      disc(m, on, "lampRed", "front", [0.54, 1.69], 0.062, s, 0.01, 12);
    }
    disc(m, on, "lampRing", "top", ROOF_LAMP, 0.14, 1, 0.006, 14);
  });
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      m.rod("wiper", on("top", [0.1, 1.98], s, 0.03), on("top", [0.44, 2.3], s, 0.045), 0.013, 5);
      m.rod("wiper", on("top", [0.44, 2.3], s, 0.045), on("top", [0.5, 2.62], s, 0.035), 0.011, 5);
      const blade: Pt[] = [[0.5, 2.18], [0.52, 2.62], [0.5, 3.08]];
      blade.slice(1).forEach((b, i) => m.rod("wiper", on("top", blade[i]!, s, 0.02), on("top", b, s, 0.02), 0.014, 5));
    }
  });
  m.scope("bolts", () => {
    for (const s of [1, -1]) {
      for (const p of [[0.3, 1.2], [0.66, 1.2], [0.3, 0.87], [0.8, 0.9]] as Pt[]) disc(m, on, "bolt", "front", p, 0.014, s, 0.004, 6);
      for (const p of [[0.18, 1.41], [0.46, 1.385], [0.74, 1.365]] as Pt[]) disc(m, on, "bolt", "top", p, 0.013, s, 0.004, 6);
      for (const p of [[1.38, 1.76], [1.37, 1.5], [1.34, 1.3], [1.47, 0.94]] as Pt[]) disc(m, on, "bolt", "side", p, 0.012, s, 0.004, 6);
    }
  });
  m.scope("towing eye", () => m.rod("hole", [X(0.3), 0.79, 0.06], [X(0.12), 0.69, 0.06], 0.03, 6));
}

/** The hatches' hinges and flaps, the number, the maker's marks on the cab's sides. */
function sides(m: MeshBuilder, X: At, on: Place, number: string, blue: boolean): void {
  const e = Math.sign(X(0) - X(1));
  const box = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];
  const frame = (d0: number, d1: number, y0: number, y1: number, w = 0.012): Pt[] => [...box(d0, d1, y0, y0 + w), ...box(d0, d1, y1 - w, y1), ...box(d0, d0 + w, y0 + w, y1 - w), ...box(d1 - w, d1, y0 + w, y1 - w)];
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    // the hatch's hinges ahead of the number and the flap with its two locks ahead of the hatch
    for (const y of [1.785, 1.7, 1.425]) sideInk(m, on, "hole", box(1.66, 1.78, y, y + 0.024), s);
    sideInk(m, on, "seam", frame(1.24, 1.345, 1.49, 1.69), s);
    for (const y of [1.54, 1.61]) sideInk(m, on, "seam", box(1.275, 1.31, y, y + 0.035), s);
    // the filler flap low behind it
    sideInk(m, on, "seam", frame(2.56, 2.86, 1.21, 1.49), s);
    for (const y of [1.72, 2.02]) sideInk(m, on, "seam", box(2.56, 2.6, y, y + 0.1), s);
    // the number: on the hatch, or in white on the blue
    const [d0, d1, y, h] = blue ? [2.6, 2.98, 1.6, 0.115] : [1.88, 2.29, 1.7, 0.115], w = (d1 - d0) / (number.length + (number.length - 1) * 0.24);
    sideInk(m, on, blue ? "white" : "lettering", strokeText(number, 0, 0, h, w, w * 0.24, false, 0.02).map(([u, v]): Pt => [s * e > 0 ? d1 - u : d0 + u, y + v]), s, 0.009);
  });
}

/** The nose from its tip to the joint, X the place of d behind the tip. */
export function drawE300Nose(m: MeshBuilder, X: At, number: string): void {
  const blue = isBlue(m), on = placer(X, SKIN);
  m.scope("nose", () => {
    m.scope("skin", () => drawPainted(m, X, painted(SKIN, fields(blue), "faceBase"), inner));
    bulkhead(m, X);
    plough(m, X);
    visor(m, X, on);
    details(m, X, on);
    sides(m, X, on, number, blue);
  });
}
/** A place on the cab's side for the lettering that runs over the joint, X the body's (d there from the joint). */
export const cabSide = (X: At): Place => placer((d) => X(d - JOIN), SKIN);
