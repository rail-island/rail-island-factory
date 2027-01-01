// The Shinkansen 100 series' nose drawn on its surface (shinkansen100Shape.ts): the round cap over the
// coupler, the slanted headlights in their chrome rims, the cab of flat panes between thin posts, the crew
// door with its handrails, the livery's slanted ends, and under it the deep flared skirt with its bevelled
// rear edge. Every outline is the photographs' pixels traced back onto the surface
// (assets/shinkansen-100/SOURCES.md): d behind the tip, y over the rail, z from the centre line, real sizes.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { cross, curve, dot, strip, sub, type PaintField } from "./noseChart.ts";
import { APRON, arcOf, bodyHalf, CAB, CHART, COLS, CROWN, JOIN, KZ, ROWS, section, smoothstep } from "./shinkansen100Shape.ts";

type At = (d: number) => number;

/** The JNR livery's thin line and window band, the JR West one's green stripe and grey band (heights). */
export const BANDS = { line: [1.905, 1.98], blue: [2.066, 2.84], green: [1.81, 2.06], grey: [2.06, 2.82] } as const;
/** What differs between the two trains: the set's number and its place on the screen, their paint. */
export interface NoseKind { mark: string; west: boolean }
export const NOSE_X2: NoseKind = { mark: "X2", west: false };
export const NOSE_K55: NoseKind = { mark: "K55", west: true };

/** The headlight's chrome rim [d, y] from its front end over its top and back along its foot (X2, K55 and 123-1, 2 cm apart). */
const LAMP: readonly Pt[] = [[0.776, 1.568], [0.785, 1.605], [0.81, 1.636], [0.86, 1.656], [0.92, 1.664], [1.21, 1.683], [1.545, 1.706], [1.61, 1.703], [1.655, 1.686], [1.683, 1.66], [1.69, 1.634], [1.68, 1.6], [1.655, 1.572], [1.61, 1.55], [1.56, 1.54], [1.22, 1.512], [0.88, 1.486], [0.835, 1.49], [0.8, 1.51], [0.78, 1.538]];
/** The cap's joint, how far back it runs at u (planar but for a hand's breadth). */
const CAP: readonly Pt[] = [[0, 0.563], [0.3, 0.555], [0.6, 0.537], [1, 0.53], [1.35, 0.52], [1.6, 0.545], [1.85, 0.585], [2, 0.605]];
/** The joint from the cap down to the skirt [d, y]. */
const CHIN: readonly Pt[] = [[0.535, 1.06], [0.72, 0.957], [0.86, 0.88], [1.0, 0.812]];
/** The hood's lip in front of the screens [z, d]. */
const LIP: readonly Pt[] = [[0, 3.155], [0.3, 3.17], [0.577, 3.215], [0.72, 3.245], [0.85, 3.29], [0.95, 3.37], [1.05, 3.52], [1.2, 3.79], [1.29, 3.97]];
/** The crew door's leaf and its window [d0, d1, y0, y1]. */
const CREW: readonly [number, number, number, number] = [5.72, 6.24, 1.33, 3.1];
const CREW_GLASS: readonly [number, number, number, number] = [5.87, 6.12, 2.12, 2.85];

const HOLE = "hole";
/** A place given by its half width above the widest line. */
function over(z: number, d: number): Pt {
  if (z === 0) return [0, d];
  let a = 0, b = 1;
  for (let i = 0; i < 26; i++) { const k = (a + b) / 2; if (section(k, d)[1] < z * KZ) a = k; else b = k; }
  return [(a + b) / 2, d];
}
const fan = (c: Pt, ring: readonly Pt[]): Pt[][] => ring.map((p, i): Pt[] => [c, p, ring[(i + 1) % ring.length]!]);
const place = (p: Pt): Pt => CHART.ofSide(p);
/** An outline [d, y] drawn in by w metres toward its long axis' middle line. */
const inside = (t: readonly Pt[], w: number, m: Pt, half: number, high: number): Pt[] => t.map((p): Pt => [m[0] + (p[0] - m[0]) * (1 - w / half), m[1] + (p[1] - m[1]) * (1 - w / high)]);
const rounded = (d0: number, d1: number, y0: number, y1: number, r: number, n = 3): Pt[] => ([[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 1], [d0 + r, y0 + r, 2], [d1 - r, y0 + r, 3]] as const).flatMap(([cd, cy, q]) => Array.from({ length: n }, (_, k): Pt => { const t = (q + k / (n - 1)) * (Math.PI / 2); return [cd + r * Math.cos(t), cy + r * Math.sin(t)]; }));

/** The line round the cab's foot, a hand outside its walls, where the nose's skin stops: chart places with the foot's own point at each. */
function sill(): Array<{ skin: Pt; foot: Vec3 }> {
  const F = CAB.foot, out: Array<{ skin: Pt; foot: Vec3 }> = [], n = 6, w = 0.03;
  for (let i = 0; i < 2; i++) {
    const a = F[i]!, b = F[i + 1]!, l = Math.hypot(b[0] - a[0], b[2] - a[2]), nd = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l;
    for (let k = i; k <= n; k++) {
      if (i === 1 && k === n) break;
      const t = k / n, f: Vec3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], m = i === 0 && k === 0 ? 0 : 1;
      out.push({ skin: over((f[2] + nz * w * m) / KZ, f[0] + nd * w), foot: f });
    }
  }
  return out;
}
/** The fold that runs back from the side window's foot and fades into the car's shoulder [d, y]: above it the cab's flat wall, below it the nose. */
const FOLD: readonly Pt[] = [[CAB.foot[2]![0], CAB.foot[2]![1]], [JOIN, 3.42]];
const foldLine = (): Pt[] => CHART.side(FOLD);
/** Everything the cab stands on, left open in the skin. */
function opening(): Pt[][] {
  const ring = sill().map((p) => p.skin), fold = foldLine(), d0 = fold[0]![1];
  ring.push(fold[0]!, [0, d0]);
  const out = fan([0, 4.6], ring).slice(0, -1);
  for (let i = 1; i < fold.length; i++) { const a = fold[i - 1]!, b = fold[i]!; out.push([[0, a[1]], [0, b[1]], b, a]); }
  return out;
}

/** The nose's paint, the first field over the later ones; the body's colour is the skin's own. */
function fieldsOf(k: NoseKind): PaintField[] {
  const mid: Pt = [1.233, 1.597], core = place(mid);
  const lamp = (w: number): Pt[] => inside(LAMP, w, mid, 0.45, 0.085);
  /** The part of the lamp's pane between two places along it. */
  const lens = (d0: number, d1: number, w: number): Pt[][] => {
    const t = lamp(w), at = (d: number, up: boolean): number => { const c = t.filter((p) => (up ? p[1] > edgeAt([[0.7, 1.565], [1.8, 1.64]], p[0]) : p[1] < edgeAt([[0.7, 1.565], [1.8, 1.64]], p[0]))).sort((p, q) => p[0] - q[0]); return edgeAt(c, d); };
    const ds = [0, 0.12, 0.3, 0.6, 1].map((s) => d0 + (d1 - d0) * s);
    return ds.slice(1).map((d, i): Pt[] => { const c = ds[i]!; return [place([c, at(c, false)]), place([d, at(d, false)]), place([d, at(d, true)]), place([c, at(c, true)])]; });
  };
  const band = (top: readonly Pt[], foot: readonly Pt[]): Pt[][] => strip(CHART.side(top, foot), CHART.side(foot, top));
  const cream = k.west
    ? [{ mat: "green", parts: band([[4.08, BANDS.green[0]], [4.335, BANDS.green[1]], [JOIN, BANDS.green[1]]], [[4.08, BANDS.green[0]], [JOIN, BANDS.green[0]]]) },
      { mat: "dark", parts: band([[4.335, BANDS.grey[0]], [4.746, 2.455], [5.05, 2.73], [5.1, 2.77], [5.16, 2.803], [5.24, BANDS.grey[1]], [JOIN, BANDS.grey[1]]], [[4.335, BANDS.grey[0]], [JOIN, BANDS.grey[0]]]) }]
    : [{ mat: "blue", parts: [
      ...band([[4.165, BANDS.line[0]], [4.215, BANDS.line[1]], [JOIN, BANDS.line[1]]], [[4.165, BANDS.line[0]], [JOIN, BANDS.line[0]]]),
      ...band([[4.283, BANDS.blue[0]], [4.704, 2.441], [5.04, 2.725], [5.1, 2.775], [5.17, 2.815], [5.26, BANDS.blue[1]], [JOIN, BANDS.blue[1]]], [[4.283, BANDS.blue[0]], [JOIN, BANDS.blue[0]]])] }];
  return [
    { mat: HOLE, parts: opening() },
    // the headlight in the front third and the tail light at the back, all under one dark pane
    { mat: "lampHead", parts: lens(0.84, 1.1, 0.03) },
    { mat: "lampTail", parts: lens(1.4, 1.6, 0.034) },
    { mat: "lampPane", parts: fan(core, lamp(0.013).map(place)) },
    { mat: "lampRim", parts: fan(core, LAMP.map(place)) },
    ...cream,
    { mat: "under", parts: [[[2, 2.5], [3, 2.5], [3, JOIN], [2, JOIN]]] },
  ];
}

// ---------------------------------------------------------------------------
// hairlines and lettering, on the skin's own flat facets

/** The place on the skin's own flat facet at the chart place p: [d, y, z]. */
const skinAt = (p: Pt): Vec3 => onSkin((d) => d, p, 1, 0);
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
function lay(m: MeshBuilder, X: At, mat: string, parts: readonly Pt[][], proud = 0.007): void {
  for (const s of [1, -1]) for (const p of parts) for (let i = 1; i + 1 < p.length; i++) {
    const a = onSkin(X, p[0]!, s, proud), b = onSkin(X, p[i]!, s, proud), c = onSkin(X, p[i + 1]!, s, proud), n = cross(sub(b, a), sub(c, a)), l = Math.hypot(n[0], n[1], n[2]);
    if (l > 1e-7) m.facets(mat, [a, b, c], sub(a, onSkin(X, p[0]!, s, 0)));
  }
}
/** Pieces of a level line [d, y] on the side, short enough to follow the skin. */
const level = (d0: number, d1: number, y0: number, y1: number): Pt[][] => {
  const ds = [d0, ...ROWS.filter((d) => d > d0 + 0.02 && d < d1 - 0.02), d1];
  return ds.slice(1).map((d, i): Pt[] => [place([ds[i]!, y0]), place([d, y0]), place([d, y1]), place([ds[i]!, y1])]);
};
const FOLDS: readonly number[] = [1.5, 1.7, 1.95, 2.2, 2.45, 2.7, 2.95];
const joint = (d: number, y0: number, y1: number, w: number): Pt[][] => {
  const cuts = [y0, ...FOLDS.filter((y) => y > y0 + 0.03 && y < y1 - 0.03), y1];
  return cuts.slice(1).map((y, i): Pt[] => [place([d, cuts[i]!]), place([d + w, cuts[i]!]), place([d + w, y]), place([d, y])]);
};
/** A hairline round an outline [d, y], w wide inside it. */
const outline = (ring: readonly Pt[], w: number): Pt[][] => {
  const inner = ring.map((p, i): Pt => { const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[(i + 1) % ring.length]!, x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] - (y / l) * w, p[1] + (x / l) * w]; });
  const out: Pt[][] = [];
  ring.forEach((p, i) => {
    const j = (i + 1) % ring.length, q = ring[j]!, a = inner[i]!, b = inner[j]!, n = Math.max(1, Math.ceil(Math.abs(q[1] - p[1]) / 0.3));
    for (let k = 0; k < n; k++) { const f = (v: Pt, u: Pt, t: number): Pt => place([v[0] + (u[0] - v[0]) * t, v[1] + (u[1] - v[1]) * t]); out.push([f(p, q, k / n), f(p, q, (k + 1) / n), f(a, b, (k + 1) / n), f(a, b, k / n)]); }
  });
  return out;
};

function details(m: MeshBuilder, X: At, kind: NoseKind): void {
  m.scope("cap", () => {
    const us = [0, ...COLS.filter((u) => u > 0 && u < 2), 2], at = (u: number): number => edgeAt(CAP, u);
    lay(m, X, "seam", us.slice(1).map((u, i): Pt[] => { const v = us[i]!; return [[v, at(v)], [v, at(v) + 0.009], [u, at(u) + 0.009], [u, at(u)]]; }), 0.004);
    const t = curve(CHIN, 3).map(place);
    lay(m, X, "seam", t.slice(1).map((p, i): Pt[] => { const q = t[i]!; return [q, [q[0], q[1] + 0.012], [p[0], p[1] + 0.012], p]; }), 0.004);
    // the K sets' cooling slots under the cap
    if (kind.west) lay(m, X, "slot", [1.93, 1.82, 1.72, 1.63].flatMap((u) => [0.64, 0.7].map((d): Pt[] => [[u - 0.032, d], [u + 0.032, d], [u + 0.032, d + 0.028], [u - 0.032, d + 0.028]])), 0.005);
  });
  m.scope("hood", () => {
    const t = curve(LIP, 2).map(([z, d]) => over(z, d));
    lay(m, X, "lip", t.slice(1).map((p, i): Pt[] => { const q = t[i]!; return [q, [q[0], q[1] - 0.02], [p[0], p[1] - 0.02], p]; }), 0.006);
  });
  m.scope("crew door", () => {
    const [d0, d1, y0, y1] = CREW, [g0, g1, h0, h1] = CREW_GLASS;
    lay(m, X, "doorSeam", outline(rounded(d0, d1, y0, y1, 0.1), 0.022), 0.012);
    const wide = (y: number): Pt => { const t = Math.max(0, 0.1 - Math.min(y - h0, h1 - y)), i = 0.1 - Math.sqrt(Math.max(0, 0.01 - t * t)); return [g0 + i, g1 - i]; };
    const panes = (mat: string, w: number, proud: number): void => { const ys = [0, 0.012, 0.04, 0.1, 0.3, 0.5, h1 - h0 - 0.1, h1 - h0 - 0.04, h1 - h0 - 0.012, h1 - h0]; lay(m, X, mat, ys.slice(1).map((t, i): Pt[] => { const a = h0 + ys[i]!, b = h0 + t, p = wide(a), q = wide(b), e = (y: number): number => y + ((y - (h0 + h1) / 2) / ((h1 - h0) / 2)) * w; return [place([p[0] - w, e(a)]), place([p[1] + w, e(a)]), place([q[1] + w, e(b)]), place([q[0] - w, e(b)])]; }), proud); };
    panes("rubber", 0.014, 0.005);
    panes("sideGlass", 0, 0.01);
    lay(m, X, "sill", level(d0 + 0.05, d1 - 0.05, y0 - 0.04, y0 - 0.012), 0.016);
    lay(m, X, "slot", joint(d0 + 0.02, 1.93, 2.07, 0.075), 0.017);
    // the long handrails either side of it, standing off the side
    for (const s of [1, -1]) for (const d of [d0 - 0.06, d1 + 0.05]) {
      const p = (y: number, o: number): Vec3 => onSkin(X, place([d, y]), s, o), ys = [1.47, 2.1, 2.71];
      for (let i = 1; i < ys.length; i++) m.rod("rail", p(ys[i - 1]!, 0.015), p(ys[i]!, 0.015), 0.011, 6);
      for (const y of [1.47, 2.71]) m.rod("rail", p(y, -0.01), p(y, 0.015), 0.011, 6);
    }
    const e = Math.sign(X(0) - X(1));
    for (const s of [1, -1]) {
      const w = kind.mark.length * 0.036, page = (a: number, b: number): Vec3 => onSkin(X, place([(g0 + g1) / 2 - s * e * e * a, b]), s, 0.014);
      m.facets("mark", strokeText(kind.mark, -w, h0 + 0.09, 0.075, (2 * w) / (kind.mark.length * 1.3 - 0.3), (0.6 * w) / (kind.mark.length * 1.3 - 0.3), false, 0.013).map((p) => page(p[0], p[1])), [0, 0, s]);
    }
  });
}

// ---------------------------------------------------------------------------
// the cab

const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const plus = (a: Vec3, n: Vec3, k: number): Vec3 => [a[0] + n[0] * k, a[1] + n[1] * k, a[2] + n[2] * k];
const unit = (n: Vec3): Vec3 => { const l = Math.hypot(n[0], n[1], n[2]); return [n[0] / l, n[1] / l, n[2] / l]; };

function cab(m: MeshBuilder, X: At, kind: NoseKind): void {
  const F = CAB.foot, H = CAB.head;
  /** A drawing of side s in chart metres [d, y, z]. */
  const put = (mat: string, s: number, pts: readonly Vec3[], n: Vec3): void => {
    const e = X(1) - X(0);
    for (let i = 1; i + 1 < pts.length; i++) m.facets(mat, [pts[0]!, pts[i]!, pts[i + 1]!].map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [n[0] * e, n[1], s * n[2]]);
  };
  /** The flat side between two uprights: its frame, and on it the pane a, b of the way in, c, e up. */
  const pane = (i: number, glass: string, edge: readonly [number, number, number, number]): { at: (a: number, b: number, o: number) => Vec3; n: Vec3 } => {
    const f0 = F[i]!, f1 = F[i + 1]!, h0 = H[i]!, h1 = H[i + 1]!, g = unit(cross(sub(f1, f0), sub(h0, f0))), n: Vec3 = dot(g, [-0.6, 0.3, 1]) < 0 ? [-g[0], -g[1], -g[2]] : g;
    const at = (a: number, b: number, o: number): Vec3 => plus(lerp(lerp(f0, f1, a), lerp(h0, h1, a), b), n, o);
    const [a0, a1, b0, b1] = edge;
    for (const s of [1, -1]) {
      put("cabFrame", s, [at(0, 0, 0), at(1, 0, 0), at(1, 1, 0), at(0, 1, 0)], n);
      put("rubber", s, [at(a0 - 0.012, b0 - 0.022, 0.004), at(a1 + 0.012, b0 - 0.022, 0.004), at(a1 + 0.012, b1 + 0.022, 0.004), at(a0 - 0.012, b1 + 0.022, 0.004)], n);
      put(glass, s, [at(a0, b0, 0.008), at(a1, b0, 0.008), at(a1, b1, 0.008), at(a0, b1, 0.008)], n);
    }
    return { at, n };
  };
  m.scope("cab", () => {
    m.scope("screens", () => {
      const p = pane(0, "cabGlass", [0.036, 0.962, 0.07, 0.935]);
      // the wiper lying along the foot of each screen
      for (const s of [1, -1]) {
        const w = (a: number, b: number, o: number): Vec3 => { const q = p.at(a, b, o); return [X(q[0]), q[1], s * q[2]]; };
        m.rod("wiperArm", w(0.4, 0.06, 0.0), w(0.4, 0.06, 0.05), 0.02, 6);
        m.rod("wiperArm", w(0.4, 0.06, 0.045), w(0.5, 0.16, 0.035), 0.011, 5);
        m.rod("wiperArm", w(0.5, 0.16, 0.035), w(0.8, 0.15, 0.03), 0.011, 5);
        m.rod("wiperArm", w(0.45, 0.1, 0.02), w(0.9, 0.1, 0.02), 0.012, 5);
      }
      // the set's number on the train's right screen, at the reader's left
      const page = (a: number, b: number): Vec3 => { const q = p.at(0.95 - a, b, 0.012); return [X(q[0]), q[1], (X(0) > X(1) ? 1 : -1) * q[2]]; };
      const y = kind.west ? 0.16 : 0.78, k = kind.mark.length, cw = 0.062;
      m.facets("mark", strokeText(kind.mark, 0.045, y, 0.13, cw, cw * 0.45, false, 0.022).map((q) => page(q[0], q[1])), [(X(0) - X(1)) * 0.75, 0.6, 0]);
      if (k === 0) throw new Error("a set has a number");
    });
    m.scope("side windows", () => pane(1, "sideGlass", [0.055, 0.945, 0.075, 0.925]));
    // the sill between the bonnet's skin and the walls' foot
    const fold = foldLine().map((p): Vec3 => skinAt(p)), tri = (mat: string, a: Vec3, b: Vec3, c0: Vec3, up: Vec3): void => {
      const n = cross(sub(b, a), sub(c0, a));
      if (Math.hypot(n[0], n[1], n[2]) < 1e-9) return;
      for (const s of [1, -1]) put(mat, s, [a, b, c0], dot(n, up) < 0 ? [-n[0], -n[1], -n[2]] : n);
    };
    m.scope("sill", () => {
      const t = sill(), rows = t.map((p): readonly [Vec3, Vec3] => [skinAt(p.skin), p.foot]);
      rows.push([fold[0]!, F[2]!]);
      for (let i = 0; i + 1 < rows.length; i++) { const a = rows[i]!, b = rows[i + 1]!; tri("body", a[0], b[0], b[1], [-0.2, 1, 0.2]); tri("body", a[0], b[1], a[1], [-0.2, 1, 0.2]); }
    });
    // the roof from the screens' heads back to the side windows' end
    m.scope("roof", () => {
      const N = 8, q = 2 / 2.3, ds: readonly number[] = [3.774, 3.79, 3.82, 3.87, 3.94, 4.03, 4.15, 4.3, 4.45, 4.6, 4.8, 5.03, 5.275];
      const head = (d: number): Pt => { const i = d <= H[1]![0] ? 0 : 1, a = H[i]!, b = H[i + 1]!, t = (d - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
      const ring = (d: number): Vec3[] => { const h = head(d), C = CROWN(d); return Array.from({ length: N + 1 }, (_, i): Vec3 => { const a = (i / N) * (Math.PI / 2); return [d, h[0] + (C - h[0]) * Math.sin(a) ** q, h[1] * Math.max(0, Math.cos(a)) ** q]; }); };
      const between = (a: readonly Vec3[], b: readonly Vec3[], up: Vec3): void => { for (let j = 0; j + 1 < a.length; j++) { tri("body", a[j]!, b[j]!, b[j + 1]!, up); tri("body", a[j]!, b[j + 1]!, a[j + 1]!, up); } };
      for (let i = 0; i + 1 < ds.length; i++) between(ring(ds[i]!), ring(ds[i + 1]!), [0, 1, 0.3]);
      // behind them the flat wall over the fold and the roof run straight back into the car's shoulder and roof
      const last = ring(5.275), M = 4, YT = 3.78, zt = edgeAt(ARC_Y, YT), f = F[2]!, h = H[2]!, rows: Vec3[][] = [];
      const lineAt = (t: number, s: Vec3): Vec3[] => {
        const out: Vec3[] = [];
        for (let j = 0; j <= M + N; j++) {
          const v = Math.min(1, j / M), a = j <= M ? lerp(f, h, v) : last[j - M]!, zz = zt * Math.max(0, Math.cos((Math.max(0, j - M) / N) * (Math.PI / 2))) ** q, y = 3.42 + (YT - 3.42) * v;
          out.push(lerp(a, j <= M ? [JOIN, y, bodyHalf(y)] : [JOIN, arcTop(zz), zz], t));
        }
        // its foot is the skin's own edge
        const o = sub(s, out[0]!);
        if (t > 0) for (let j = 0; j < M; j++) out[j] = plus(out[j]!, o, 1 - j / M);
        return out;
      };
      for (const p of fold) rows.push(lineAt(Math.min(1, Math.max(0, (p[0] - f[0]) / (JOIN - f[0]))), p));
      for (let k = 0; k + 1 < rows.length; k++) between(rows[k]!, rows[k + 1]!, [0, 1, 0.9]);
      tri("body", fold[0]!, fold[1]!, f, [0, 1, 0.9]);
    });
    // a grab handle on the brow over each screen, the radio fin behind it
    for (const s of [1, -1]) {
      const z = (o: number): number => s * (0.52 + o) * KZ, on = (o: number, up: number): Vec3 => { const d = 4.2, h = headAt(d, 0.52 * KZ); return [X(d - up * 0.6), h + up, z(o)]; };
      m.scope("handle", () => { m.rod("rail", on(-0.085, -0.02), on(-0.075, 0.035), 0.009, 5); m.rod("rail", on(-0.075, 0.035), on(0.075, 0.035), 0.009, 5); m.rod("rail", on(0.075, 0.035), on(0.085, -0.02), 0.009, 5); });
    }
    m.scope("radio fin", () => {
      const fin: readonly Pt[] = [[4.94, 3.95], [5.42, 3.95], [5.36, 4.1], [5.45, 4.285], [5.7, 4.27], [5.72, 4.3], [5.42, 4.335], [5.24, 4.335]];
      const parts: ReadonlyArray<readonly number[]> = [[0, 1, 2, 7], [7, 2, 3, 6], [6, 3, 4, 5]];
      for (const s of [1, -1]) for (const q of parts) put("fin", s, q.map((i): Vec3 => [fin[i]![0], fin[i]![1], 0.016]), [0, 0, 1]);
      const e = X(1) - X(0);
      for (const [i, j, nd, ny] of [[7, 0, -1, 0.4], [6, 7, 0, 1], [5, 6, 0, 1], [4, 5, 1, 0], [3, 4, 0, -1], [2, 3, 1, -0.4], [1, 2, 1, 0.3]] as ReadonlyArray<readonly [number, number, number, number]>) {
        const p = fin[i]!, q = fin[j]!;
        m.facets("fin", [[X(p[0]), p[1], 0.016], [X(q[0]), q[1], 0.016], [X(q[0]), q[1], -0.016], [X(p[0]), p[1], 0.016], [X(q[0]), q[1], -0.016], [X(p[0]), p[1], -0.016]], [nd * e, ny, 0]);
      }
    });
  });
}
/** The car's roof over a half width. */
const ARC: readonly Pt[] = [8, 7, 6, 5, 4, 3, 2, 1, 0].map((k): Pt => { const p = arcOf(k); return [p[1], p[0]]; });
/** The roof's half width over a height. */
const ARC_Y: readonly Pt[] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k): Pt => arcOf(k));
const arcTop = (z: number): number => edgeAt(ARC, z);
/** The cab roof's height at (d, z) over the screens. */
function headAt(d: number, z: number): number {
  const a = CAB.head[0]!, b = CAB.head[1]!, hw = (b[2] * (d - a[0])) / (b[0] - a[0]), y = a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]);
  return y + (CROWN(d) - y) * Math.max(0, 1 - (Math.min(1, z / hw)) ** 2.3) ** (1 / 2.3);
}

// ---------------------------------------------------------------------------
// the skirt: a flared fence under the nose, its side panels ending in a bevel out to the aprons

/** The skirt's plan at its foot and under the white [d, z], from the middle round to its rear crease. */
const SKIRT_FOOT: readonly Pt[] = [[0.45, 0], [0.475, 0.15], [0.54, 0.28], [0.64, 0.41], [0.765, 0.55], [0.935, 0.7], [1.13, 0.84], [1.46, 1.05], [1.74, 1.2]];
const SKIRT_TOP: readonly Pt[] = [[0.65, 0], [0.69, 0.15], [0.76, 0.28], [0.88, 0.4], [1.05, 0.52], [1.26, 0.65], [1.5, 0.79], [1.84, 1.02], [2.1, 1.18]];
const Y_FOOT = 0.14, Y_TOP = 0.81;
/** The rear crease and the bevel's rear edge [d, y, z]. */
const CREASE: readonly Vec3[] = [[2.06, 0.14, 1.31], [2.17, 0.4, 1.345], [2.3, 0.6, 1.375], [2.5, 0.81, 1.405], [2.74, 0.95, 1.45]];
const BEVEL: readonly Vec3[] = [[2.26, 0.14, 1.38], [2.48, 0.4, 1.49], [2.78, 0.6, 1.57], [3.28, 0.81, 1.62], [3.66, 0.965, 1.64]];
/** The end of the skirt's bevel, where the apron over the leading bogie begins. */
function skirt(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), V = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2] * KZ];
  const quad = (mat: string, s: number, a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3): void => {
    for (const t of [[a, b, c], [a, c, d]] as const) { const p = t.map((q) => V(q, s)), n = cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!)); if (Math.hypot(n[0], n[1], n[2]) > 1e-8) m.facets(mat, p, dot(n, [out[0] * e, out[1], out[2] * s]) < 0 ? [-n[0], -n[1], -n[2]] : n); }
  };
  /** A ledge from the skirt's top edge in under the white, dark below. */
  const ledge = (s: number, a: Vec3, b: Vec3): void => {
    const w = (p: Vec3): Vec3 => { const q = CHART.point(2, p[0]); return [p[0], q[1] - 0.012, q[2] / KZ - 0.1]; }, low = (p: Vec3): Vec3 => [p[0], p[1] - 0.008, p[2] - 0.004];
    quad("skirtG", s, a, b, w(b), w(a), [0, 1, 0]);
    quad("under", s, low(a), low(b), low(w(b)), low(w(a)), [0, -1, 0]);
  };
  const at = (i: number, y: number): Vec3 => { const a = SKIRT_FOOT[i]!, b = SKIRT_TOP[i]!, t = (y - Y_FOOT) / (Y_TOP - Y_FOOT); return [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]; };
  const ys = CREASE.map((p) => p[1]), n = SKIRT_FOOT.length, topOf = (i: number): number => 0.83 + 0.12 * (i / (n - 1)) ** 2;
  m.scope("skirt", () => {
    for (const s of [1, -1]) {
      // the front and the side are straight from foot to top; only the crease bends
      for (let i = 0; i + 1 < n; i++) quad("skirtG", s, at(i, Y_FOOT), at(i + 1, Y_FOOT), at(i + 1, topOf(i + 1)), at(i, topOf(i)), [1, 0, 1]);
      for (let k = 0; k + 1 < ys.length; k++) {
        quad("skirtG", s, at(n - 1, ys[k]!), CREASE[k]!, CREASE[k + 1]!, at(n - 1, ys[k + 1]!), [1, 0, 1]);
        // the crease's welded seam
        const o = (p: Vec3, d: number): Vec3 => [p[0] - 0.004 + d, p[1], p[2] + 0.005 + d * 0.4];
        quad("bolt", s, o(CREASE[k]!, -0.016), o(CREASE[k]!, 0), o(CREASE[k + 1]!, 0), o(CREASE[k + 1]!, -0.016), [1, 0, 1]);
      }
      for (let k = 0; k + 1 < ys.length; k++) {
        const a = CREASE[k]!, b = BEVEL[k]!, c = BEVEL[k + 1]!, d = CREASE[k + 1]!, i = (p: Vec3): Vec3 => [p[0], p[1], p[2] - 0.03];
        quad("skirtG", s, b, c, d, a, [1, 0, 1]);
        quad("under", s, i(a), i(b), i(c), i(d), [-1, 0, -1]);
        quad("under", s, b, c, i(c), i(b), [-1, -0.5, 0]);
      }
      quad("under", s, CREASE[0]!, BEVEL[0]!, [BEVEL[0]![0], 0.14, BEVEL[0]![2] - 0.03], [CREASE[0]![0], 0.14, CREASE[0]![2] - 0.03], [0, -1, 0]);
      // the ledge where the bevel stands out from the white
      ledge(s, CREASE[4]!, BEVEL[4]!);
      // the bolts it hangs by
      m.scope("bolts", () => {
        const row = (y: number, ds: readonly number[]): void => ds.forEach((d) => {
          // the panel's place at (d, y)
          let i = 0;
          const pt = (j: number): Vec3 => (j < n ? at(j, y) : [edgeAt(CREASE.map((c): Pt => [c[1], c[0]]), y), y, edgeAt(CREASE.map((c): Pt => [c[1], c[2]]), y)]);
          while (i + 1 < n && pt(i + 1)[0] < d) i++;
          const a = pt(i), b = pt(i + 1), t = (d - a[0]) / (b[0] - a[0]), z = a[2] + (b[2] - a[2]) * t, l0 = Math.hypot(b[0] - a[0], b[2] - a[2]), nd = -(b[2] - a[2]) / l0, nz = (b[0] - a[0]) / l0;
          m.rod("bolt", V([d - nd * 0.01, y, z - nz * 0.01], s), V([d + nd * 0.022, y - 0.004, z + nz * 0.022], s), 0.021, 6);
        });
        row(0.8, [1.01, 1.21, 1.41, 1.58, 1.77, 1.91, 2.1, 2.27, 2.4]);
        row(0.885, [1.86, 2.0, 2.17, 2.32, 2.47]);
      });
      // the box on each front corner, seven bolts on its face, the guard under it
      m.scope("snow box", () => {
        const c0: Pt = [0.62, 0.6], c1: Pt = [1.0, 0.98], l0 = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), t: Pt = [(c1[0] - c0[0]) / l0, (c1[1] - c0[1]) / l0], o: Pt = [-t[1], t[0]];
        const p = (a: number, y: number, k: number): Vec3 => [c0[0] + t[0] * a + o[0] * k, y, c0[1] + t[1] * a + o[1] * k], L = l0, back = -0.22;
        const face: readonly Vec3[] = [p(0, 0.13, 0), p(L, 0.13, 0), p(L, 0.3, 0), p(0, 0.3, 0)], top: readonly Vec3[] = [p(-0.1, 0.35, back), p(L + 0.1, 0.35, back)], low: readonly Vec3[] = [p(-0.1, 0.13, back), p(L + 0.1, 0.13, back)];
        quad("skirtG", s, face[0]!, face[1]!, face[2]!, face[3]!, [1, 0, 1]);
        quad("skirtG", s, face[3]!, face[2]!, top[1]!, top[0]!, [0.2, 1, 0.2]);
        quad("skirtG", s, face[0]!, face[3]!, top[0]!, low[0]!, [t[0], 0, -t[1]]);
        quad("skirtG", s, face[1]!, face[2]!, top[1]!, low[1]!, [-t[0], 0, t[1]]);
        quad("skirtG", s, face[0]!, face[1]!, low[1]!, low[0]!, [0, -1, 0]);
        for (let i = 0; i < 7; i++) m.rod("bolt", V(p(0.05 + (i * (L - 0.1)) / 6, 0.215, -0.01), s), V(p(0.05 + (i * (L - 0.1)) / 6, 0.215, 0.014), s), 0.02, 6);
        const g = (a: number, y: number, k: number): Vec3 => p(a, y, k - 0.03);
        quad("guard", s, g(0.03, 0.045, 0), g(L - 0.03, 0.045, 0), g(L - 0.03, 0.13, 0), g(0.03, 0.13, 0), [1, 0, 1]);
        quad("guard", s, g(0.03, 0.045, 0), g(0.03, 0.13, 0), g(0.03, 0.13, -0.05), g(0.03, 0.045, -0.05), [t[0], 0, -t[1]]);
        quad("guard", s, g(L - 0.03, 0.045, 0), g(L - 0.03, 0.13, 0), g(L - 0.03, 0.13, -0.05), g(L - 0.03, 0.045, -0.05), [-t[0], 0, t[1]]);
        quad("guard", s, g(0.03, 0.045, -0.05), g(L - 0.03, 0.045, -0.05), g(L - 0.03, 0.13, -0.05), g(0.03, 0.13, -0.05), [-1, 0, -1]);
        quad("guard", s, g(0.03, 0.045, 0), g(L - 0.03, 0.045, 0), g(L - 0.03, 0.045, -0.05), g(0.03, 0.045, -0.05), [0, -1, 0]);
      });
      // its floor and its dark rear wall
      for (let i = 0; i < n; i++) { const a = at(i, Y_FOOT), b = i + 1 < n ? at(i + 1, Y_FOOT) : CREASE[0]!; quad("under", s, a, b, [b[0], Y_FOOT, 0], [a[0], Y_FOOT, 0], [0, -1, 0]); }
      for (let k = 0; k + 1 < ys.length; k++) { const a = CREASE[k]!, b = CREASE[k + 1]!; quad("under", s, a, b, [b[0], b[1], 0], [a[0], a[1], 0], [-1, 0, 0]); }
    }
  });
  // the apron over the leading bogie, from the bevel to the joint, flush with the cars'
  m.scope("apron", () => {
    const foot = (d: number): number => edgeAt([[2.78, 0.6], [6.42, 0.6]], d), T = 0.03, ds: readonly number[] = [3.66, 4.4, 5.3, JOIN];
    const row = (d: number): Vec3[] => { const t = smoothstep(3.6, 5.6, d), z = (y: number, own: number): number => own + (edgeAt(APRON, y) / KZ - own) * t; return [[d, 0.965 + 0.012 * t, z(0.965 + 0.012 * t, 1.64)], [d, 0.81, z(0.81, 1.635)], [d, foot(d), z(foot(d), 1.6)]]; };
    for (const s of [1, -1]) {
      const lead: Vec3[] = [BEVEL[4]!, BEVEL[3]!, BEVEL[2]!], rows = ds.map(row);
      rows[0] = [BEVEL[4]!, [3.66, 0.81, 1.635], [3.66, foot(3.66), 1.6]];
      quad("skirtG", s, lead[0]!, lead[1]!, rows[0]![1]!, rows[0]![0]!, [0, 0, 1]);
      quad("skirtG", s, lead[1]!, lead[2]!, rows[0]![2]!, rows[0]![1]!, [0, 0, 1]);
      const i = (p: Vec3): Vec3 => [p[0], p[1], p[2] - T];
      quad("under", s, i(lead[1]!), i(lead[2]!), i(rows[0]![2]!), i(rows[0]![1]!), [0, 0, -1]);
      quad("under", s, lead[2]!, rows[0]![2]!, i(rows[0]![2]!), i(lead[2]!), [0, -1, 0]);
      for (let k = 0; k + 1 < rows.length; k++) {
        const a = rows[k]!, b = rows[k + 1]!;
        for (let j = 0; j < 2; j++) quad("skirtG", s, a[j]!, a[j + 1]!, b[j + 1]!, b[j]!, [0, 0, 1]);
        for (let j = 0; j < 2; j++) quad("under", s, i(a[j]!), i(a[j + 1]!), i(b[j + 1]!), i(b[j]!), [0, 0, -1]);
        quad("under", s, a[2]!, b[2]!, i(b[2]!), i(a[2]!), [0, -1, 0]);
        // the ledge under the white
        ledge(s, a[0]!, b[0]!);
      }
    }
  });
}

/** The joint of nose and body: a strip in the car's paint close behind the skin, so that no light shows through the hairline. */
function lap(m: MeshBuilder, X: At): void {
  const ring: Pt[] = [[0.985, bodyHalf(0.985)], [1.5, bodyHalf(1.5)], [2.2, bodyHalf(2.2)], [2.8, bodyHalf(2.8)], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => arcOf(k))];
  m.scope("lap", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < ring.length; i++) {
      const p = (r: Pt, d: number): Vec3 => [X(d), r[0] - (r[0] > 3.4 ? 0.003 : 0), s * Math.max(0, r[1] - 0.003)], a = ring[i]!, b = ring[i + 1]!, u: Vec3 = i > 2 ? [0, 1, s * 0.6] : [0, 0, s];
      m.facets("body", [p(a, JOIN - 0.03), p(a, JOIN + 0.03), p(b, JOIN + 0.03), p(a, JOIN - 0.03), p(b, JOIN + 0.03), p(b, JOIN - 0.03)], u);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawS100Nose(m: MeshBuilder, X: At, kind: NoseKind): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(kind), "body", HOLE));
    lap(m, X);
    details(m, X, kind);
    cab(m, X, kind);
    skirt(m, X);
  });
}
