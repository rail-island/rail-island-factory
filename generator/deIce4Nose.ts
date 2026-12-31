// The ICE 4's nose drawn on its surface (deIce4Shape.ts): the stripe round the hatch and up the cab's side,
// the black mask of the windscreen between its grey bands with the white dome over it, the framed lamp panels
// with their slats, the pointed window band, the skirt with the arched fairing over the bogie. Every outline is
// the photographs' pixels traced back onto the surface (assets/db-ice4/SOURCES.md): the same corner found in
// two to five photographs lies within about 3 cm. d metres behind the tip, y over the rail, z from the centre
// line. Two sets: 9026 in the red stripe (Fulda) and 9034 with the green one (JM 1505).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { between, cross, dot, strip, sub, type PaintField } from "./noseChart.ts";
import { BODY, bodySection, CHART, HEM, JOIN, NOSE_BOGIE, ROWS, section } from "./deIce4Shape.ts";

type At = (d: number) => number;

/** The stripe and the window band along the cars. */
export const STRIPE: Pt = [1.515, 1.765];
export const BAND: Pt = [2.01, 2.805];
/** What differs between the two sets: the number, the stripe's paint on the end cars. */
export interface NoseKind { mark: string; stripe: string }
export const NOSE_9026: NoseKind = { mark: "9026", stripe: "stripe" };
export const NOSE_9034: NoseKind = { mark: "9034", stripe: "green" };

/** The stripe's edges: across the hatch's front [z, y], then along the side [d, y] to the "ICE". */
const STRIPE_FRONT: { top: readonly Pt[]; foot: readonly Pt[] } = { top: [[0, 1.075], [0.15, 1.077], [0.35, 1.08], [0.55, 1.087], [0.72, 1.094]], foot: [[0, 0.95], [0.15, 0.952], [0.35, 0.955], [0.55, 0.962], [0.72, 0.97]] };
const STRIPE_TOP: readonly Pt[] = [[0.1, 1.1], [0.45, 1.148], [0.89, 1.25], [1.29, 1.338], [1.65, 1.416], [2.25, 1.54], [2.82, 1.642], [3.39, 1.72], [3.95, 1.762], [4.4, STRIPE[1]], [JOIN, STRIPE[1]]];
const STRIPE_FOOT: readonly Pt[] = [[0.1, 0.976], [0.45, 1.018], [0.89, 1.115], [1.29, 1.171], [1.65, 1.23], [2.25, 1.345], [2.82, 1.422], [3.39, 1.482], [3.95, 1.506], [4.4, STRIPE[0]], [JOIN, STRIPE[0]]];
/** The gap in it for the "ICE". */
const GAP: Pt = [5.32, 6.9];

/** The windscreen's mask, its glass, a grey band beside it, from the middle or the front end round [z, d]. */
const MASK: readonly Pt[] = [[0, 1.33], [0.56, 1.335], [0.735, 3.4], [0.4, 3.43], [0, 3.44]];
const SCREEN: readonly Pt[] = [[0, 1.69], [0.44, 1.69], [0.505, 1.76], [0.535, 2.72], [0.47, 2.83], [0, 2.85]];
const SIDE_BAND: readonly Pt[] = [[0.56, 1.335], [0.83, 1.43], [0.98, 3.48], [0.735, 3.4]];
/** A lamp panel in its black frame, the slats' field over it, the lamps [z, d, radius]. */
const PANEL: readonly Pt[] = [[0.46, 0.61], [0.705, 0.59], [0.8, 1.19], [0.535, 1.14]];
const SLATS: readonly Pt[] = [[0.535, 1.14], [0.8, 1.19], [0.83, 1.43], [0.56, 1.335]];
const LAMP: readonly [number, number, number] = [0.605, 0.785, 0.075];
const HIGH_LAMP: readonly [number, number, number] = [0.66, 1.0, 0.082];

/** The window band's pointed front, its panes and the louvres behind the module's joint [d, y]. */
const BAND_TOP: readonly Pt[] = [[2.465, 2.27], [3.02, 2.49], [3.59, 2.63], [4.1, 2.745], [4.64, BAND[1]], [JOIN - 0.09, BAND[1]]];
const BAND_FOOT: readonly Pt[] = [[2.465, 2.27], [2.833, 1.888], [3.44, 1.955], [4.16, BAND[0]], [JOIN - 0.09, BAND[0]]];
const QUARTER: { top: readonly Pt[]; foot: readonly Pt[] } = { top: [[2.5, 2.262], [3.02, 2.468], [3.52, 2.592]], foot: [[2.5, 2.262], [2.843, 1.908], [3.52, 1.982]] };
const OPENING: readonly Pt[] = [[3.575, 2.055], [4.09, 2.095], [4.095, 2.735], [3.585, 2.62]];
const FIRST_WINDOW = { frame: [6.09, 7.5, 2.03, 2.77], glass: [6.17, 7.42, 2.1, 2.7] } as const;
const VENT: readonly Pt[] = [[4.45, 2.035], [4.94, 2.035], [4.945, 2.415], [4.74, 2.42], [4.45, 2.18]];
const GRILLE: readonly [number, number, number, number] = [4.43, 4.94, 1.55, 1.92];

/** The joint between the cab module and the car [d, y], from the roof's edge to the skirt. */
const JOINT: readonly Pt[] = [[5.92, 3.72], [5.89, 3.39], [5.127, 2.804], [4.163, 2.025], [3.667, 1.616], [3.382, 1.391], [3.26, 1.25], [3.2, 1.12], [3.183, 1.0], [3.183, 0.845]];
/** The grey skirt's slanting front edge. */
const SKIRT_FRONT: readonly Pt[] = [[2.63, 0.36], [3.183, 0.845]];

/** The skirt's edge over a bogie [d from its centre, y], and the line where the fairing leaves the skirt over it. */
export const ARCH: readonly Pt[] = [[-1.76, 0.34], [-1.72, 0.435], [-0.88, 0.435], [-0.59, 0.583], [0.5, 0.581], [0.61, 0.436], [1.45, 0.43], [1.6, 0.34]];
const LIP_TOP: readonly Pt[] = [[-1.74, 0.45], [-1.55, 0.6], [-1.31, 0.69], [-0.93, 0.726], [0.1, 0.728], [0.67, 0.7], [1.05, 0.637], [1.28, 0.55], [1.44, 0.45]];

const HOLE = "hole";
/** A place given by its half width, down to the widest line. */
function over(z: number, d: number): Pt {
  if (z <= 0) return [0, d];
  let a = 0, b = 3;
  for (let i = 0; i < 26; i++) { const k = (a + b) / 2; if (section(k, d)[1] < z) a = k; else b = k; }
  return [(a + b) / 2, d];
}
const places = (t: readonly Pt[]): Pt[] => t.map(([z, d]) => over(z, d));
const place = (p: Pt): Pt => CHART.ofSide(p);
const middle = (ring: readonly Pt[]): Pt => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
/** A closed outline about its middle as triangles, its long edges bent with the surface. */
const fan = (ring: readonly Pt[], c: Pt = middle(ring)): Pt[][] => ring.map((p, i): Pt[] => [c, p, ring[(i + 1) % ring.length]!]);
/** An outline with points between its corners, `n` a side. */
const dense = (ring: readonly Pt[], n: number): Pt[] => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length]!; return Array.from({ length: n }, (_, k): Pt => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); });
const disc = ([z, d, r]: readonly [number, number, number], k = 1): Pt[] => Array.from({ length: 12 }, (_, i): Pt => { const a = (i / 12) * 2 * Math.PI; return over(z + r * k * Math.sin(a), d + r * k * 0.84 * Math.cos(a)); });
/** An outline moved out by w metres (in for a negative w). */
const grown = (ring: readonly Pt[], w: number): Pt[] => {
  const turn = Math.sign(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0));
  return ring.map((p, i): Pt => {
    // each corner on both its edges moved out
    const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[(i + 1) % ring.length]!, la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const na: Pt = [(p[1] - a[1]) / la, -(p[0] - a[0]) / la], nb: Pt = [(b[1] - p[1]) / lb, -(b[0] - p[0]) / lb], k = (w * turn) / (1 + na[0] * nb[0] + na[1] * nb[1]);
    return [p[0] + (na[0] + nb[0]) * k, p[1] + (na[1] + nb[1]) * k];
  });
};
/** A rounded rectangle [d, y]. */
export const rounded = (d0: number, d1: number, y0: number, y1: number, r: number, n = 3): Pt[] => ([[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 1], [d0 + r, y0 + r, 2], [d1 - r, y0 + r, 3]] as const).flatMap(([cd, cy, q]) => Array.from({ length: n }, (_, k): Pt => { const t = (q + k / (n - 1)) * (Math.PI / 2); return [cd + r * Math.cos(t), cy + r * Math.sin(t)]; }));
/** The field between two lines [d, y] on the side. */
const sideBand = (top: readonly Pt[], foot: readonly Pt[]): Pt[][] => strip(CHART.side(top, foot), CHART.side(foot, top));
const boxOf = (d0: number, d1: number, y0: number, y1: number): Pt[][] => sideBand([[d0, y1], [d1, y1]], [[d0, y0], [d1, y0]]);
/** The part of a line [d, y] between two d. */
const part = (t: readonly Pt[], a: number, b: number): Pt[] => [[a, edgeAt(t, a)], ...t.filter((p) => p[0] > a + 1e-6 && p[0] < b - 1e-6), [b, edgeAt(t, b)]];

/** The stripe: round the tip (every ray from its middle out to the edge), then along the side. */
function stripeParts(): Pt[][] {
  const front = (t: readonly Pt[], u: number): Pt[] => Array.from({ length: 13 }, (_, i): Pt => [i * 0.06, edgeAt(t, i * 0.06)]).map(([z, y]): Pt => (z === 0 ? [u, CHART.ofFront(0.004, y)[1]] : CHART.ofFront(z, y)));
  const top = [...front(STRIPE_FRONT.top, 0), place(STRIPE_TOP[0]!)], foot = [...front(STRIPE_FRONT.foot, CHART.nose.uMax), place(STRIPE_FOOT[0]!)];
  const ring = [...top, ...foot.reverse()], out: Pt[][] = [];
  for (let i = 0; i + 1 < ring.length; i++) { const p = ring[i]!, q = ring[i + 1]!; if (q[0] - p[0] > 1e-5) out.push([[p[0], 0], [q[0], 0], q, p]); }
  out.push(...sideBand(part(STRIPE_TOP, 0.1, GAP[0]), part(STRIPE_FOOT, 0.1, GAP[0])), ...sideBand(part(STRIPE_TOP, GAP[1], JOIN), part(STRIPE_FOOT, GAP[1], JOIN)));
  return out;
}

/** The nose's paint, the first field over the later ones; the body's colour is the skin's own. */
function fieldsOf(k: NoseKind): PaintField[] {
  const arch = ARCH.map(([d, y]): Pt => [d + NOSE_BOGIE, y]), [a, b] = [arch[0]![0], arch[arch.length - 1]![0]];
  const window = rounded(FIRST_WINDOW.frame[0], FIRST_WINDOW.frame[1], FIRST_WINDOW.frame[2], FIRST_WINDOW.frame[3], 0.12, 4), pane = rounded(FIRST_WINDOW.glass[0], FIRST_WINDOW.glass[1], FIRST_WINDOW.glass[2], FIRST_WINDOW.glass[3], 0.08, 4);
  const onSide = (ring: readonly Pt[], n: number): Pt[][] => fan(dense(ring, n).map(place), place(middle(ring)));
  /** Five dark slots standing side by side in the slats' field. */
  const slots: Pt[][] = Array.from({ length: 5 }, (_, i): Pt[] => {
    const at = (f: number, g: number): Pt => { const p = SLATS[0]!, q = SLATS[1]!, r = SLATS[2]!, t = SLATS[3]!, lo: Pt = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], hi: Pt = [t[0] + (r[0] - t[0]) * f, t[1] + (r[1] - t[1]) * f]; return over(lo[0] + (hi[0] - lo[0]) * g, lo[1] + (hi[1] - lo[1]) * g); };
    const f = 0.1 + i * 0.17;
    return [at(f, 0.16), at(f + 0.105, 0.16), at(f + 0.105, 0.86), at(f, 0.86)];
  });
  const [g0, g1, h0, h1] = GRILLE, grille: Pt[][] = Array.from({ length: 9 }, (_, i) => { const d = g0 + 0.035 + (i * (g1 - g0 - 0.07)) / 9; return boxOf(d, d + 0.026, h0 + 0.03, h1 - 0.03); }).flat();
  const grey = [...SKIRT_FRONT, ...ROWS.filter((d) => d > 3.3).map((d): Pt => [d, HEM[1]![0]])];
  return [
    // the bogie's box is open below, the skirt's edge arched over it
    { mat: HOLE, parts: [[[7, a], [8, a], [8, b], [7, b]], ...strip(CHART.side(arch), [[7, a], ...ROWS.filter((d) => d > a && d < b).map((d): Pt => [7, d]), [7, b]])] },
    { mat: "lampHead", parts: [...fan(disc(LAMP)), ...fan(disc([0, 3.2, 0.09]))] },
    { mat: "lampTail", parts: fan(disc(HIGH_LAMP)) },
    { mat: "lampClear", parts: [...fan(places(dense([[0.505, 0.655], [0.68, 0.64], [0.715, 0.875], [0.548, 0.875]], 2))), ...fan(places(dense([[0.552, 0.895], [0.72, 0.895], [0.765, 1.145], [0.565, 1.11]], 2)))] },
    { mat: "lampG", parts: fan(places(dense(PANEL, 2))) },
    { mat: "slot", parts: slots },
    { mat: "slatG", parts: fan(places(dense(SLATS, 2))) },
    { mat: "lampRim", parts: fan(places(dense(grown(PANEL, 0.018), 2))) },
    { mat: "screenGlass", parts: fan(places([...SCREEN.slice(0, 3), [0.515, 2.05], [0.525, 2.4], ...SCREEN.slice(3)]), [0, 2.2]) },
    { mat: "mask", parts: fan(places([MASK[0]!, [0.3, 1.332], MASK[1]!, [0.6, 1.7], [0.65, 2.3], [0.695, 2.9], ...MASK.slice(2)]), [0, 2.2]) },
    { mat: "bandG", parts: between(places([[0.56, 1.335], [0.6, 1.7], [0.65, 2.3], [0.695, 2.9], [0.735, 3.4]]), places([[0.83, 1.43], [0.855, 1.76], [0.9, 2.35], [0.945, 2.95], [SIDE_BAND[2]![0], SIDE_BAND[2]![1]]])) },
    { mat: "sideGlass", parts: [...sideBand(QUARTER.top, QUARTER.foot), ...onSide(grown(OPENING, -0.045), 2), ...onSide(pane, 1)] },
    { mat: "frameG", parts: onSide(OPENING, 2) },
    { mat: "rubberN", parts: onSide(window, 1) },
    { mat: "louvre", parts: onSide(VENT, 2) },
    { mat: "band", parts: sideBand(BAND_TOP, BAND_FOOT) },
    { mat: "slatDark", parts: grille },
    { mat: k.stripe, parts: stripeParts() },
    { mat: "skirtG", parts: strip(CHART.side(grey), [[7, SKIRT_FRONT[0]![0]], [7, JOIN]]) },
    { mat: "under", parts: [[[7, 3.0], [8, 3.0], [8, a], [7, a]], [[7, b], [8, b], [8, JOIN], [7, JOIN]]] },
  ];
}

// ---------------------------------------------------------------------------
// lines and lettering, on the skin's own flat facets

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
/** Hairlines and small patches laid on the skin: chart places, each piece convex. */
function lay(m: MeshBuilder, X: At, mat: string, parts: readonly Pt[][], proud = 0.007, sides: readonly number[] = [1, -1]): void {
  for (const s of sides) {
    const tris: Vec3[] = [];
    for (const p of parts) for (let i = 1; i + 1 < p.length; i++) tris.push(onSkin(X, p[0]!, s, proud), onSkin(X, p[i]!, s, proud), onSkin(X, p[i + 1]!, s, proud));
    // each facet's own outward direction
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i]!, b = tris[i + 1]!, c = tris[i + 2]!, n = cross(sub(b, a), sub(c, a)), l = Math.hypot(n[0], n[1], n[2]);
      if (l > 1e-7) m.facets(mat, [a, b, c], n[1] * (a[1] - 1.1) * 0.3 + n[2] * a[2] + n[0] * Math.sign(X(0) - X(1)) * 0.2 < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  }
}
/** A line [d, y] on the side, w wide, in pieces short enough to follow the skin. */
function pen(t: readonly Pt[], w: number, step = 0.3): Pt[][] {
  const pts: Pt[] = [];
  for (let i = 0; i + 1 < t.length; i++) { const p = t[i]!, q = t[i + 1]!, n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let k = 0; k < n; k++) pts.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); }
  pts.push(t[t.length - 1]!);
  const off = (i: number, k: number): Pt => { const p = pts[Math.max(0, i - 1)]!, q = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return place([pts[i]![0] - ((q[1] - p[1]) / l) * k, pts[i]![1] + ((q[0] - p[0]) / l) * k]); };
  return pts.slice(1).map((_, i): Pt[] => [off(i, w / 2), off(i + 1, w / 2), off(i + 1, -w / 2), off(i, -w / 2)]);
}
/** A joint round the front, from the crown down [u, d], w wide. */
const round = (t: readonly Pt[], w: number): Pt[][] => {
  const at = (u: number): number => edgeAt(t, u), us = [t[0]![0], ...COLS.filter((u) => u > t[0]![0] && u < t[t.length - 1]![0]), t[t.length - 1]![0]];
  return us.slice(1).map((u, i): Pt[] => [[us[i]!, at(us[i]!)], [us[i]!, at(us[i]!) + w], [u, at(u) + w], [u, at(u)]]);
};
/** A line round an outline [d, y], w wide inside it. */
const outlineOf = (ring: readonly Pt[], w: number): Pt[][] => { const inner = grown(ring, -w); return ring.map((p, i): Pt[] => { const j = (i + 1) % ring.length; return [place(p), place(ring[j]!), place(inner[j]!), place(inner[i]!)]; }); };
const dot3 = (d: number, y: number, r: number): Pt[] => [place([d - r, y - r]), place([d + r, y - r]), place([d + r, y + r]), place([d - r, y + r])];

/** The nose's joints: the hatch, the module's ring behind the lamps, the service flap, the joint to the car, the skirt's covers. */
function hairlines(m: MeshBuilder, X: At): void {
  m.scope("joints", () => {
    lay(m, X, "seamBlack", round([[0, 0.565], [1, 0.553], [2, 0.527], [3, 0.492], [4, 0.462], [5, 0.44], [5.6, 0.42]], 0.02));
    lay(m, X, "seamBlack", round([[5.6, 0.41], [6, 0.385], [6.5, 0.34], [7, 0.3], [8, 0.275]], 0.034));
    lay(m, X, "seam", round([[over(0.64, 1.62)[0], 1.62], [2.2, 1.63], [3, 1.652], [5, 1.652], [7, 1.645]], 0.016));
    // the joint to the car: over the roof, then slanting down the side
    const [d0, y0] = JOINT[0]!, u0 = place([d0, y0])[0];
    lay(m, X, "seamBlack", round([[0, 5.86], [1.6, 5.87], [u0, d0 - 0.018]], 0.036));
    lay(m, X, "seamBlack", pen(JOINT, 0.036), 0.008);
    lay(m, X, "seam", pen([[1.66, 0.962], [3.18, 0.995]], 0.014));
    lay(m, X, "seam", pen([[3.2, 1.005], [6.8, 1.005], [7.45, 1.005], [JOIN - 0.02, 0.96]], 0.011));
    lay(m, X, "seamDark", pen([[6.79, 1.0], [6.79, 0.845], [6.83, 0.66], [6.76, 0.35]], 0.016));
    lay(m, X, "seam", [...pen([[2.86, 0.97], [2.86, 0.76], [3.02, 0.755]], 0.012), ...pen([[1.09, 1.31], [1.145, 1.69], [1.645, 1.97]], 0.012), ...pen([[1.09, 1.31], [1.65, 1.432]], 0.012)]);
    lay(m, X, "frameG", outlineOf(VENT, 0.02));
    lay(m, X, "seam", outlineOf([[GRILLE[0], GRILLE[2]], [GRILLE[1], GRILLE[2]], [GRILLE[1], GRILLE[3]], [GRILLE[0], GRILLE[3]]], 0.014));
    // the crease along the module's foot
    lay(m, X, "crease", pen([[0.72, 0.6], [1.2, 0.665], [1.65, 0.72], [2.7, 0.797]], 0.02));
    lay(m, X, "bolt", [dot3(1.18, 1.6, 0.017), dot3(1.57, 1.865, 0.017), ...[[2.0, 0.93], [2.47, 0.94], [3.06, 0.93], [3.35, 0.76], [6.6, 0.76], [7.1, 0.965]].map(([d, y]) => dot3(d!, y!, 0.015))]);
    // the drawbar's slot under the stripe, off the middle to the train's left
    const front = (z: number, y: number): Pt => CHART.ofFront(z, y);
    lay(m, X, "slot", [[0.95, 0.87, 0.1, 0.245], [0.87, 0.78, 0.105, 0.24], [0.78, 0.7, 0.135, 0.23]].map(([y1, y0, z0, z1], i) => [front(z0!, y1!), front(z1!, y1!), front(i === 2 ? 0.215 : z1!, y0!), front(i === 0 ? 0.105 : i === 1 ? 0.135 : 0.18, y0!)]), 0.008, [-1]);
    // the two bolts beside the emblem
    lay(m, X, "bolt", [[-0.012, -0.016], [0.012, -0.016], [0.012, 0.016], [-0.012, 0.016]].map(([a, b]) => over(0.375 + a!, 0.693 + b!)).reduce<Pt[][]>((o, p) => { o[0]!.push(p); return o; }, [[]]));
  });
}

/** The strokes of "ICE" standing upright, in metres from its left foot: convex pieces [a, b]. */
function iceLetters(): Pt[][] {
  const w = 0.115, box = (a: number, b: number, c: number, d: number): Pt[] => [[a, c], [b, c], [b, d], [a, d]];
  const out: Pt[][] = [box(0, w, 0, 0.6), box(0.785, 0.785 + w, 0, 0.6), box(0.785 + w, 1.13, 0, w), box(0.785 + w, 1.1, 0.25, 0.25 + w), box(0.785 + w, 1.13, 0.6 - w, 0.6)];
  // the C: a tall round bow, open to the right
  const arc = (rx: number, ry: number): Pt[] => Array.from({ length: 11 }, (_, i): Pt => { const t = ((58 + (244 * i) / 10) * Math.PI) / 180; return [0.52 + rx * Math.cos(t) * (Math.cos(t) > 0 ? 0.95 : 1), 0.3 + ry * Math.sin(t)]; });
  const o = arc(0.25, 0.31), n = arc(0.25 - w, 0.31 - w);
  for (let i = 0; i + 1 < o.length; i++) out.push([o[i]!, o[i + 1]!, n[i + 1]!, n[i]!]);
  return out;
}

function lettering(m: MeshBuilder, X: At, k: NoseKind): void {
  for (const s of [1, -1]) {
    // a to the reader's right, from the lettering's left foot
    const page = (left: number, right: number, y: number) => (a: number, b: number): Pt => place([s > 0 ? right - a : left + a, y + b]);
    m.scope(s > 0 ? "right lettering" : "left lettering", () => {
      const ice = page(5.44, 6.725, 1.24), number = page(3.52, 3.98, 0);
      lay(m, X, "iceGrey", iceLetters().map((p) => p.map(([a, b]) => ice(a + b * 0.26, b))), 0.009, [s]);
      const t = strokeText(k.mark, 0.02, 0, 0.13, 0.08, 0.034, false, 0.022), tris: Pt[][] = [];
      // the number climbs with the joint's foot
      for (let i = 0; i + 2 < t.length; i += 3) tris.push([0, 1, 2].map((q): Pt => number(t[i + q]![0], t[i + q]![1] + 1.262)));
      lay(m, X, "iceGrey", tris, 0.009, [s]);
    });
  }
  // the emblem on the bonnet, seen from ahead
  m.scope("emblem", () => {
    const e = Math.sign(X(0) - X(1)), up: Vec3 = [e * 0.8, 1, 0];
    // a to the reader's right, b up the bonnet
    const at = (a: number, b: number): Vec3 => onSkin(X, over(Math.abs(a), 0.774 + b * 0.8), a > 0 ? -1 : 1, 0.007);
    const put = (tris: readonly Pt[]): void => m.facets("logoRed", tris.map((p) => at(p[0], p[1])), up);
    const o = rounded(-0.18, 0.18, -0.122, 0.122, 0.035), n = rounded(-0.158, 0.158, -0.1, 0.1, 0.022);
    put(o.flatMap((p, i): Pt[] => { const j = (i + 1) % o.length; return [p, o[j]!, n[j]!, p, n[j]!, n[i]!]; }));
    put(strokeText("DB", -0.115, -0.066, 0.132, 0.1, 0.03, false, 0.032).map((p): Pt => [p[0], p[1]]));
  });
}

// ---------------------------------------------------------------------------
// under and on the skin

/** The box over the leading bogie inside the skirt: walls, ceiling, front and rear. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.03, top = 0.925, a = NOSE_BOGIE + ARCH[0]![0], b = NOSE_BOGIE + ARCH[ARCH.length - 1]![0], ds = [...new Set([...ARCH.map((p) => p[0] + NOSE_BOGIE), ...ROWS.filter((d) => d > a + 1e-6 && d < b - 1e-6)])].sort((p, q) => p - q);
  const quad = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets("under", [p, q, r, p, r, t], n);
  // the lining behind the skirt down to just over its arched edge
  const ring = (d: number): Pt[] => [...[top, Math.max(0.36, edgeAt(ARCH, d - NOSE_BOGIE) + 0.016)].map((y): Pt => [y, CHART.point(CHART.ofSide([d, y])[0], d)[2] - T]), section(7, d)];
  m.scope("bogie box", () => {
    for (let i = 0; i + 1 < ds.length; i++) {
      const p = ds[i]!, q = ds[i + 1]!, f = ring(p), g = ring(q);
      quad([X(p), top, f[0]![1]], [X(q), top, g[0]![1]], [X(q), top, -g[0]![1]], [X(p), top, -f[0]![1]], [0, -1, 0]);
      for (const s of [1, -1]) quad([X(p), f[0]![0], s * f[0]![1]], [X(q), g[0]![0], s * g[0]![1]], [X(q), g[1]![0], s * g[1]![1]], [X(p), f[1]![0], s * f[1]![1]], [0, 0, -s]);
    }
    for (const [d, w] of [[a, -1], [b, 1]] as Pt[]) {
      const f = ring(d);
      for (let k = 0; k < 2; k++) quad([X(d), f[k]![0], f[k]![1]], [X(d), f[k]![0], -f[k]![1]], [X(d), f[k + 1]![0], -f[k + 1]![1]], [X(d), f[k + 1]![0], f[k + 1]![1]], [w * e, 0, 0]);
    }
  });
}

/**
 * The arched fairing standing off the skirt over a bogie centred at c: a rounded upper face from its line on the
 * skirt out to its edge, a face under it back to the skirt's own edge. `zAt` is the skirt's half width at (d, y).
 */
export function fairing(m: MeshBuilder, X: At, c: number, zAt: (d: number, y: number) => number): void {
  const ds: readonly number[] = [-1.72, -1.55, -1.31, -0.93, -0.88, -0.59, 0.1, 0.5, 0.61, 0.85, 1.05, 1.28, 1.44];
  m.scope("bogie fairing", () => {
    for (const s of [1, -1]) {
      const rows = ds.map((q): Vec3[] => {
        const d = c + q, top = edgeAt(LIP_TOP, q), foot = Math.min(edgeAt(ARCH, q), top - 0.012), k = Math.min(1, (q + 1.72) / 0.5, (1.44 - q) / 0.45), out = 0.075 * Math.max(0, k), h = top - foot;
        // on the skirt, over the edge, round it, under the skirt's edge
        const at = (y: number, o: number): Vec3 => [X(d), y, s * (zAt(d, y) + o)];
        return [at(top, 0.002), at(top - h * 0.16, out * 0.8 + 0.003), at(top - h * 0.34, out + 0.004), at(foot + 0.002, out * 0.35 + 0.003), at(foot + 0.002, -0.035)];
      });
      for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < 4; k++) {
        const p = rows[i]![k]!, q = rows[i + 1]![k]!, r = rows[i + 1]![k + 1]!, t = rows[i]![k + 1]!, dir: Vec3 = k < 2 ? [0, 0.7, s] : k === 2 ? [0, -0.2, s] : [0, -1, 0];
        for (const tri of [[p, q, r], [p, r, t]] as const) { const n = cross(sub(tri[1], tri[0]), sub(tri[2], tri[0])); if (Math.hypot(n[0], n[1], n[2]) > 1e-7) m.facets(k === 0 ? "fairingTop" : "skirtG", [tri[0], tri[1], tri[2]], dot(n, dir) < 0 ? [-n[0], -n[1], -n[2]] : n); }
      }
    }
  });
}

function details(m: MeshBuilder, X: At, kind: NoseKind): void {
  hairlines(m, X);
  lettering(m, X, kind);
  fairing(m, X, NOSE_BOGIE, (d, y) => CHART.point(CHART.ofSide([d, y])[0], d)[2]);
  // the one wiper on its two arms, parked upright at the screen's edge (the train's left)
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, over(Math.abs(z), d)[0], d, z < 0 ? -1 : 1, proud);
  m.scope("wiper", () => {
    m.rod("wiperArm", onTop(0.03, 1.52, -0.01), onTop(0.03, 1.52, 0.075), 0.05, 8);
    m.rod("wiperArm", onTop(0.1, 1.56, 0.05), onTop(-0.09, 1.5, 0.05), 0.032, 6);
    const arm: Pt[] = [[0.03, 1.53], [-0.3, 1.9], [-0.4, 2.36]], stay: Pt[] = [[-0.07, 1.5], [-0.37, 1.87], [-0.44, 2.3]], blade: Pt[] = [[-0.45, 1.74], [-0.455, 2.05], [-0.465, 2.4], [-0.475, 2.76]];
    for (const [run, h, r] of [[arm, 0.055, 0.014], [stay, 0.05, 0.009], [blade, 0.026, 0.015]] as const) for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", onTop(run[i]![0], run[i]![1], h), onTop(run[i + 1]![0], run[i + 1]![1], h), r, 5);
    m.rod("wiperArm", onTop(-0.38, 2.36, 0.045), onTop(-0.475, 2.36, 0.03), 0.02, 5);
  });
  // the aerial's stub over the joint
  m.scope("aerial", () => m.rod("body", [X(6.0), BODY.FRONT_C - 0.02, 0], [X(6.0), BODY.FRONT_C + 0.13, 0], 0.035, 6));
}

/** The joint of nose and body: a strip in the car's paint close behind the skin, so that no light shows through the hairline. */
function lap(m: MeshBuilder, X: At): void {
  const us = [0, 0.8, 1.6, 2.2, 2.6, 3, 3.5, 4, 5, 6, 6.5, 7];
  const at = (u: number, d: number, s: number): Vec3 => { const p = bodySection(u, BODY.FRONT_C); return [X(d), p[0] - (u < 4 ? 0.0015 : 0), s * Math.max(0, p[1] - 0.0015)]; };
  m.scope("lap", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < us.length; i++) {
      const u0 = us[i]!, u1 = us[i + 1]!, a = at(u0, JOIN - 0.03, s), b = at(u0, JOIN + 0.03, s), c = at(u1, JOIN + 0.03, s), d = at(u1, JOIN - 0.03, s);
      m.facets(u0 >= 6 ? "skirtG" : "body", [a, b, c, a, c, d], u0 < 4 ? [0, 1, s * 0.6] : [0, u0 >= 6 ? -0.2 : 0, s]);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawIce4Nose(m: MeshBuilder, X: At, kind: NoseKind): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(kind), "body", HOLE));
    lap(m, X);
    bay(m, X);
    details(m, X, kind);
  });
}
