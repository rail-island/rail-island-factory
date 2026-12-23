// The body of the British Rail Class 55 Deltic (brClass55.ts), measured through the solved cameras of
// eight photographs of the class (assets/br-class-55/SOURCES.md, "Measured on photographs"): the arched
// section, the two long grilles rolled up into the roof with their ribs, three windows either side of a
// louvre and the nameplate, the doors behind the cabs with a foothole below, and on the roof the two
// radiator fans of each engine room. The locomotive is point symmetric: seen square on, both sides read
// the same, so everything on a side is placed by u, the distance from the middle toward the reader's
// right. The cabs are brClass55Nose.ts.
//
// Metres, +X forward, +Y up, +Z right, rail top at y = 0.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { lerpTable, rect, roundRect, surfacePanel, type Place } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";

type Pt = [number, number];

export interface C55Livery {
  number: string;
  name: string;
  /** The nose's headcode box: the four-character blind, or plated over with two marker lamps. */
  form: "headcode" | "lamps";
  /** The code on the blind. */
  code: string;
  /** Two greens with a lime band along the foot, or one colour. */
  mark: "roundel" | "arrow";
  /** The filter hatch drawn on the nose's side that has no louvre. */
  hatch: boolean;
  /** The round cap low on the nose's side, |x|. */
  cap: number;
}

/** The half width by height: the foot tucks in, the shoulder and the roof are one curve. */
export const SECTION: Pt[] = [[1.04, 1.215], [1.3, 1.25], [1.55, 1.285], [1.67, 1.3], [2.1, 1.335], [2.6, 1.315], [3.0, 1.285], [3.2, 1.25], [3.35, 1.19], [3.46, 1.12], [3.55, 1.035], [3.65, 0.9], [3.77, 0.67], [3.84, 0.5], [3.9, 0.3], [3.937, 0.08]];
export const FOOT = 1.04, WAIST = 2.6, CROWN = 3.937;
/** The lime band's top, and where the roof's grey begins on the green locomotive. */
export const BAND = 1.55, GREY = 3.72;
export const half = (y: number): number => lerpTable(SECTION, y);

/** Where the cabs meet the straight body: the front jamb of the doors. */
export const CAB_BACK = 6.65;
export const DOOR = { x: [5.98, CAB_BACK], y: [1.67, 3.55], r: 0.12, set: 0.075 } as const;

/** The windows' centres (|u|) and half sizes over the silver frame; the louvre between them. */
export const WINDOWS = { u: [1.92, 3.46, 5.03], hw: 0.385, y: [2.395, 2.81] } as const;
export const LOUVRE = { hw: 0.765, y: [2.37, 2.82] } as const;
/** The roof grilles, |u| and height. */
export const GRILLE = { u: [1.12, 5.43], y: [3.06, 3.74] } as const;
/** The radiator fans' centres and radius. */
export const FANS = { u: [2.47, 4.4], r: 0.62 } as const;

export const wall = (s: number): Place => (x, y, d) => [x, y, s * (half(y) + d)];
/** Off the section's own slope at side s. */
export const roofAt = (s: number): Place => (x, y, d) => {
  const k = (half(y - 0.015) - half(y + 0.015)) / 0.03, l = Math.hypot(1, k);
  return [x, y + (k / l) * d, s * (half(y) + d / l)];
};

/** A convex polygon cut to y0..y1. */
function slab(poly: readonly Pt[], y0: number, y1: number): Pt[] {
  let ring: Pt[] = [...poly];
  for (const [h, up] of [[y0, 1], [y1, -1]] as const) {
    const out: Pt[] = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!, b = ring[(i + 1) % ring.length]!, da = (a[1] - h) * up, db = (b[1] - h) * up;
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) out.push([a[0] + ((b[0] - a[0]) * da) / (da - db), h]);
    }
    ring = out;
  }
  return ring;
}

/** Flat convex figures in (u, y) laid `d` off side s, cut where the section bends so that they follow it. */
export function lay(m: MeshBuilder, mat: string, s: number, polys: ReadonlyArray<readonly Pt[]>, d: number, roof = false): void {
  const at = roof ? roofAt(s) : wall(s), pts: Vec3[] = [];
  for (const q of polys)
    for (let i = 1; i < SECTION.length; i++) {
      const p = slab(q, SECTION[i - 1]![0], SECTION[i]![0]).map(([u, y]) => at(s * u, y, d));
      for (let k = 1; k + 1 < p.length; k++) {
        const [a, b, c] = [p[0]!, p[k]!, p[k + 1]!];
        const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (nx * nx + ny * ny + nz * nz > 1e-12) pts.push(a, b, c);
      }
    }
  m.facets(mat, pts, [0, 0.3, s]);
}

export const box = (u0: number, u1: number, y0: number, y1: number): Pt[] => rect(u0, y0, u1, y1) as Pt[];
const round = (u: number, hw: number, y0: number, y1: number, r: number, n = 2): Pt[] => roundRect(u - hw, u + hw, y0, y1, r, n) as Pt[];

/** A strip `w` wide along a polyline in (u, y). */
export function strip(line: readonly Pt[], w: number): Pt[][] {
  const out: Pt[][] = [];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
    out.push([[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]);
  }
  return out;
}

/** A louvred panel: the dark behind it and `n` leaning slats, each foot standing off the wall. */
export function louvre(m: MeshBuilder, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, n: number): void {
  const at = wall(s), pts: Vec3[] = [], p = (y1 - y0) / n;
  m.scope("behind", () => lay(m, "deep", s, [box(u0, u1, y0, y1)], 0.0035));
  for (let i = 0; i < n; i++) {
    const a = y0 + (i + 0.12) * p, b = a + p * 0.62, [q, r, v, w] = [at(s * u0, a, 0.0055), at(s * u1, a, 0.0055), at(s * u1, b, 0.005), at(s * u0, b, 0.005)];
    pts.push(q, r, v, q, v, w);
  }
  m.scope("slats", () => m.facets(mat, pts, [0, 0.4, s]));
}

/** Lettering on side s centred at u, read from outside. */
export function word(m: MeshBuilder, mat: string, s: number, text: string, u: number, y: number, h: number, d: number, style: { width: number; weight: number; gap: number }): void {
  const w = wordWidth(text, h, style), at = wall(s);
  m.facets(mat, letters(text, s * u - (s * w) / 2, y, h, s < 0, style).map(([a, v]) => at(a, v, d)), [0, 0, s]);
}

// --- the shell -----------------------------------------------------------------------

function shell(m: MeshBuilder, l: C55Livery): void {
  const green = l.mark === "roundel", [d0, d1] = DOOR.x;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      for (let i = 1; i < SECTION.length; i++) {
        const y0 = SECTION[i - 1]![0], y1 = SECTION[i]![0], mat = green && y1 <= BAND ? "band" : y0 < DOOR.y[1] - 1e-6 ? "body" : "roofSide";
        const at = wall(s), quad = (a: number, b: number) => m.facets(mat, [at(a, y0, 0), at(b, y0, 0), at(b, y1, 0), at(a, y0, 0), at(b, y1, 0), at(a, y1, 0)], [0, 0.3, s]);
        m.scope(y0 < DOOR.y[1] - 1e-6 ? "side" : "roof", () => { if (y0 < DOOR.y[0] - 1e-6 || y0 >= DOOR.y[1] - 1e-6) quad(-d1, d1); else quad(-d0, d0); });
      }
    });
  m.scope("crown", () => m.cap("roofPaint", [[-d1, -0.08], [-d1, 0.08], [d1, 0.08], [d1, -0.08]], CROWN));
  m.scope("floor", () => m.cap("under", [[-9.55, -1.215], [-9.55, 1.215], [9.55, 1.215], [9.55, -1.215]], FOOT + 0.003, false));
}

/** The door behind the cab at the reader's e side: a leaf set into a round-cornered frame, rails, lock, sill and foothole. */
function doorway(m: MeshBuilder, l: C55Livery, s: number, e: number): void {
  const [x0, x1] = DOOR.x, [y0, y1] = DOOR.y, r = DOOR.r, a = Math.min(e * x0, e * x1), b = Math.max(e * x0, e * x1), at = wall(s), set = DOOR.set;
  m.scope("frame corners", () => {
    const polys: Pt[][] = [];
    for (const [cu, cy, p, q] of [[a, y0, 1, 1], [b, y0, -1, 1], [b, y1, -1, -1], [a, y1, 1, -1]] as const)
      for (let i = 0; i < 3; i++) { const A = (k: number): Pt => [cu + p * r * (1 - Math.cos((k * Math.PI) / 6)), cy + q * r * (1 - Math.sin((k * Math.PI) / 6))]; polys.push([[cu, cy], A(i), A(i + 1)]); }
    lay(m, "body", s, polys, 0);
  });
  m.scope("leaf", () => lay(m, "doorPaint", s, [box(a, b, y0, y1)], -set));
  m.scope("leaf joint", () => lay(m, "rubber", s, strip([[a + 0.03, y0 + 0.05], [a + 0.03, y1 - 0.08], [b - 0.03, y1 - 0.08], [b - 0.03, y0 + 0.05]], 0.02), -set + 0.004));
  m.scope("jambs", () => {
    const ys = [y0, ...SECTION.map(([y]) => y).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
    for (const [u, n] of [[a, 1], [b, -1]] as const) {
      const pts: Vec3[] = [];
      for (let i = 1; i < ys.length; i++) { const [p, q, v, w] = [at(s * u, ys[i - 1]!, 0), at(s * u, ys[i]!, 0), at(s * u, ys[i]!, -set), at(s * u, ys[i - 1]!, -set)]; pts.push(p, q, v, p, v, w); }
      m.facets("rubber", pts, [s * n, 0, 0]);
    }
    for (const [y, n] of [[y0, 1], [y1, -1]] as const) { const [p, q, v, w] = [at(s * a, y, 0), at(s * b, y, 0), at(s * b, y, -set), at(s * a, y, -set)]; m.facets("rubber", [p, q, v, p, v, w], [0, n, 0]); }
  });
  m.scope("rails", () => {
    for (const x of [x0 + 0.02, x1 - 0.03]) for (const [p, q] of [[2.93, 3.24], [1.83, 2.63]] as const) {
      m.rod("rail", at(s * e * x, p, 0.03), at(s * e * x, q, 0.03), 0.013, 4);
      for (const y of [p + 0.01, q - 0.01]) m.rod("rail", at(s * e * x, y, -0.02), at(s * e * x, y, 0.03), 0.011, 3, false);
    }
  });
  m.scope("lock", () => { const c = e * (x0 + 0.065), p = Math.min(s * (c - 0.045), s * (c + 0.045)); surfacePanel(m, "steel", at, [0, 0, s], rect(p, 2.68, p + 0.09, 2.85), -set, -0.02); m.rod("steel", at(s * c, 2.7, 0.0), at(s * c, 2.93, 0.03), 0.014, 4); });
  m.scope("sill", () => surfacePanel(m, "steel", at, [0, 0, s], rect(Math.min(s * (a + 0.09), s * (b - 0.09)), y0 - 0.022, Math.max(s * (a + 0.09), s * (b - 0.09)), y0 + 0.018), -0.05, 0.02));
  m.scope("foothole", () => {
    const c = e * 6.33;
    lay(m, "holeRim", s, [round(c, 0.315, 1.228, 1.482, 0.07)], 0.004);
    lay(m, "recess", s, [round(c, 0.285, 1.255, 1.455, 0.05)], 0.008);
    lay(m, "steel", s, [box(c - 0.25, c + 0.25, 1.26, 1.3)], 0.013);
    if (l.mark === "roundel") { lay(m, "kickPlate", s, [box(c - 0.25, c + 0.25, 1.492, 1.645)], 0.006); lay(m, "kickDark", s, [box(c - 0.24, c + 0.24, 1.075, 1.222)], 0.006); }
  });
}

// --- the engine rooms ----------------------------------------------------------------

function grille(m: MeshBuilder, s: number, e: number): void {
  const [u0, u1] = GRILLE.u, [y0, y1] = GRILLE.y, X = (a: number, b: number) => [Math.min(e * a, e * b), Math.max(e * a, e * b)] as const;
  const bar = (mat: string, c: number, w: number, d: number) => lay(m, mat, s, [box(...X(c - w, c + w), y0, y1)], d, true);
  m.scope("grille", () => {
    // the openings and the slats side by side in one plane
    m.scope("slats", () => {
      const n = 13, p = (y1 - y0) / n, row = (a: number, b: number) => Array.from({ length: n }, (_, i) => box(...X(u0, u1), y0 + (i + a) * p, y0 + (i + b) * p));
      lay(m, "deep", s, row(0.42, 1), 0.003, true);
      lay(m, "slat", s, row(0, 0.42), 0.003, true);
    });
    // seven bays: from the cab a single one, then three pairs; broad ribs between the pairs, thin ones within them
    m.scope("ribs", () => {
      const w = (u1 - u0) / 7;
      for (let i = 1; i < 7; i++) bar("ribPaint", u0 + i * w, i % 2 === 0 ? 0.042 : 0.014, i % 2 === 0 ? 0.006 : 0.005);
    });
    m.scope("sill", () => { const [a, b] = X(u0, u1); surfacePanel(m, "sillPaint", wall(s), [0, 0, s], rect(Math.min(s * a, s * b), y0 - 0.065, Math.max(s * a, s * b), y0 + 0.012), -0.01, 0.022); });
    m.scope("top rail", () => lay(m, "sillPaint", s, [box(...X(u0, u1), y1 - 0.012, y1 + 0.02)], 0.0075, true));
  });
}

function windows(m: MeshBuilder, s: number): void {
  const [y0, y1] = WINDOWS.y;
  for (const e of [-1, 1]) for (const c of WINDOWS.u)
    m.scope("engine room light", () => {
      const u = e * c;
      m.scope("frame", () => lay(m, "engineFrame", s, [round(u, WINDOWS.hw, y0, y1, 0.06)], 0.006));
      m.scope("pane", () => lay(m, "glass", s, [round(u, WINDOWS.hw - 0.028, y0 + 0.028, y1 - 0.028, 0.045)], 0.011));
      m.scope("bar", () => lay(m, "winBar", s, [box(u - 0.01, u + 0.01, y0 + 0.028, y1 - 0.028)], 0.016));
    });
}

const PLATE = { width: 0.62, weight: 0.13, gap: 0.2 };

function middle(m: MeshBuilder, l: C55Livery, s: number): void {
  m.scope("boiler louvre", () => {
    m.scope("frame", () => lay(m, l.mark === "roundel" ? "winFrame" : "joint", s, [round(0, LOUVRE.hw, LOUVRE.y[0], LOUVRE.y[1], 0.05)], 0.002));
    louvre(m, "slat", s, -LOUVRE.hw + 0.035, LOUVRE.hw - 0.035, LOUVRE.y[0] + 0.03, LOUVRE.y[1] - 0.03, 10);
  });
  m.scope("small vents", () => { for (const e of [-1, 1]) for (let i = 0; i < 3; i++) lay(m, "ventPaint", s, [box(e * 0.495 - 0.235, e * 0.495 + 0.235, 2.175 + i * 0.045, 2.202 + i * 0.045)], 0.012); });
  m.scope("nameplate", () => {
    const two = l.name.split("|"), W = two.length > 1 ? 1.08 : 0.53, [y0, y1] = two.length > 1 ? [1.67, 2.04] : [1.83, 2.015], at = wall(s), n: Vec3 = [0, 0, s];
    m.scope("rim", () => surfacePanel(m, "plateRim", at, n, rect(-W, y0, W, y1), -0.01, 0.02));
    m.scope("field", () => lay(m, "plateRed", s, [box(-W + 0.015, W - 0.015, y0 + 0.015, y1 - 0.015)], 0.025));
    m.scope("lettering", () => two.forEach((t, i) => word(m, "plateInk", s, t, 0, two.length > 1 ? (i ? 1.71 : 1.89) : 1.866, 0.113, 0.029, PLATE)));
    // the regiment's badge over the plate
    if (two.length > 1) m.scope("badge", () => { lay(m, "plateInk", s, [ngon(8, 0.055, 0, 0, 2.125) as Pt[], [[-0.035, 2.17], [0.035, 2.17], [0.055, 2.24], [0, 2.3], [-0.055, 2.24]]], 0.014); });
  });
}

function marks(m: MeshBuilder, l: C55Livery, s: number): void {
  if (l.mark === "roundel")
    for (const e of [-1, 1])
      m.scope("crest and number", () => {
        const c = e * 7.485, y = 1.815;
        word(m, "white", s, l.number, c, 2.08, 0.16, 0.007, { width: 0.62, weight: 0.19, gap: 0.16 });
        const disc = (r: number, u = c, v = y, n = 16) => ngon(n, r, 0, u, v) as Pt[];
        lay(m, "crestCream", s, [box(c - 0.395, c + 0.395, y - 0.045, y + 0.045)], 0.005);
        lay(m, "crestDark", s, [box(c - 0.385, c + 0.385, y - 0.035, y + 0.035)], 0.008);
        lay(m, "crestCream", s, [disc(0.187)], 0.011);
        lay(m, "crestDark", s, [disc(0.175)], 0.014);
        // BRITISH and RAILWAYS on the bar, too small to spell out
        lay(m, "crestCream", s, [box(c - 0.365, c - 0.215, y - 0.012, y + 0.012), box(c + 0.215, c + 0.365, y - 0.012, y + 0.012)], 0.011);
        // the lion holding the wheel, the crown under it; it faces the reader's left on both sides
        lay(m, "crestRed", s, [[[c - 0.03, y - 0.05], [c + 0.1, y - 0.05], [c + 0.13, y + 0.03], [c + 0.06, y + 0.07], [c - 0.05, y + 0.04]], [[c - 0.02, y + 0.03], [c + 0.07, y + 0.05], [c + 0.06, y + 0.15], [c - 0.02, y + 0.15], [c - 0.07, y + 0.09]]], 0.018);
        lay(m, "crestBlue", s, [disc(0.055, c - 0.085, y + 0.035, 10)], 0.022);
        lay(m, "crestDark", s, [disc(0.03, c - 0.085, y + 0.035, 8)], 0.026);
        lay(m, "crestCream", s, [[[c - 0.09, y - 0.14], [c + 0.09, y - 0.14], [c + 0.12, y - 0.055], [c - 0.12, y - 0.055]]], 0.018);
      });
  else {
    for (const e of [-1, 1]) m.scope("double arrow", () => doubleArrow(m, s, e * 7.57, 1.92, 0.47));
    m.scope("running number", () => word(m, "white", s, l.number, -4.99, 1.86, 0.17, 0.007, { width: 0.56, weight: 0.17, gap: 0.14 }));
    m.scope("data panel", () => {
      lay(m, "dataInk", s, [...strip([[-5.12, 1.64], [-5.12, 1.79], [-4.92, 1.79], [-4.92, 1.64], [-5.12, 1.64]], 0.014), box(-5.09, -4.95, 1.73, 1.75), box(-5.09, -4.95, 1.68, 1.7), box(-5.05, -4.99, 1.54, 1.63)], 0.006);
      lay(m, "white", s, [[[-5.03, 2.09], [-4.97, 2.09], [-4.95, 2.18], [-5.0, 2.15], [-5.05, 2.18]]], 0.006);
    });
  }
}

/** The British Rail double arrow, centred at (u, y), `h` high: two bars and the arrows' barbs, read alike on both sides. */
function doubleArrow(m: MeshBuilder, s: number, u: number, y: number, h: number): void {
  const k = h / 62, P = (a: number, v: number): Pt => [u + (a - 50) * k, y + (v - 31) * k];
  lay(m, "white", s, [
    [P(0, 36), P(100, 36), P(100, 45), P(0, 45)],
    [P(0, 17), P(100, 17), P(100, 26), P(0, 26)],
    [P(33, 62), P(20, 62), P(58, 36), P(71, 36)],
    [P(42, 26), P(29, 26), P(67, 0), P(80, 0)],
    [P(29, 26), P(42, 26), P(71, 36), P(58, 36)],
  ], 0.007);
}

// --- the roof ------------------------------------------------------------------------

/** The roof's height at z. */
const roofY = (z: number): number => {
  const a = Math.abs(z);
  for (let i = 1; i < SECTION.length; i++) { const [y0, w0] = SECTION[i - 1]!, [y1, w1] = SECTION[i]!; if (y0 >= WAIST && a <= w0 && a >= w1) return y0 + ((w0 - a) / (w0 - w1)) * (y1 - y0); }
  return CROWN;
};
/** The slices of the roof's curve across, z. */
const ACROSS = SECTION.filter(([y]) => y >= 3.6).map(([, w]) => w).reverse();

/** A disc lying in the roof's curve, cut in strips where the curve bends. */
function disc(m: MeshBuilder, mat: string, cx: number, cz: number, rx: number, rz: number, d: number, collar = false): void {
  const at = (x: number, z: number, o = d): Vec3 => [x, roofY(z) + o, z], t: Vec3[] = [];
  const zs = [...new Set([-1, -0.92, -0.72, -0.4, 0, 0.4, 0.72, 0.92, 1].map((k) => cz + k * rz).concat(ACROSS.flatMap((z) => [z, -z]).filter((z) => Math.abs(z - cz) < rz - 0.02)))].sort((a, b) => a - b);
  const w = (z: number) => rx * Math.sqrt(Math.max(0, 1 - ((z - cz) / rz) ** 2));
  for (let i = 1; i < zs.length; i++) { const [a, b] = [zs[i - 1]!, zs[i]!], [p, q, u, v] = [at(cx - w(a), a), at(cx + w(a), a), at(cx + w(b), b), at(cx - w(b), b)]; if (w(a) > 1e-5) t.push(p, q, u); if (w(b) > 1e-5) t.push(p, u, v); }
  m.facets(mat, t, [0, 1, 0]);
  // its edge stands on the roof where that falls away
  if (collar)
    for (let i = 1; i < zs.length; i++) {
      const [a, b] = [zs[i - 1]!, zs[i]!], z = (a + b) / 2;
      if (Math.abs(z) > 0.45) for (const k of [-1, 1]) { const [p, q, u, v] = [at(cx + k * w(a), a), at(cx + k * w(b), b), at(cx + k * w(b), b, -0.01), at(cx + k * w(a), a, -0.01)]; m.facets(mat, [p, q, u, p, u, v], [k * w(z), 0, 2 * (z - cz)]); }
    }
}

/** A band across the whole section at x0..x1, down to height y0 on both sides. */
function arc(m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, d: number): void {
  for (const s of [-1, 1]) lay(m, mat, s, [box(Math.min(s * x0, s * x1), Math.max(s * x0, s * x1), y0, CROWN)], d, true);
  m.cap(mat, [[x0, -0.08], [x0, 0.08], [x1, 0.08], [x1, -0.08]], CROWN + d);
}

function roof(m: MeshBuilder, l: C55Livery): void {
  const paint = (a: number, b: number, mat: string, y0: number) => { for (const s of [-1, 1]) lay(m, mat, s, [box(Math.min(s * a, s * b), Math.max(s * a, s * b), y0, CROWN)], 0.0015, true); };
  // the grey crown between the grilles, and over the middle and the vestibules
  if (l.mark === "roundel") m.scope("crown paint", () => { for (const [a, b] of [[-CAB_BACK, -5.5], [-1.05, 1.05], [5.5, CAB_BACK]] as const) paint(a, b, "roofPaint", GREY); });
  m.scope("deck", () => { for (const e of [-1, 1]) paint(e * GRILLE.u[0], e * GRILLE.u[1], "deckPaint", GRILLE.y[1]); });
  m.scope("bulkhead bands", () => { for (const e of [-1, 1]) for (const u of [1.075, 5.475]) arc(m, "ribPaint", e * u - 0.04, e * u + 0.04, 2.995, 0.003); });
  m.scope("warning lines", () => { for (const s of [-1, 1]) lay(m, "warn", s, [box(-CAB_BACK, -5.52, 3.585, 3.6), box(-1.03, 1.03, 3.585, 3.6), box(5.52, CAB_BACK, 3.585, 3.6)], 0.004, true); });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front engine room" : "rear engine room", () => {
      for (const u of FANS.u)
        m.scope("radiator fan", () => {
          const x = e * u, r = FANS.r;
          disc(m, "ribPaint", x, 0, r, r, 0.005, true);
          m.scope("well", () => disc(m, "deep", x, 0, r - 0.045, 0.49, 0.0065));
          m.scope("fan", () => { disc(m, "fanRed", x, 0, 0.38, 0.36, 0.009); });
          m.scope("guard", () => {
            // the mesh as wires both ways, thinned
            for (const k of [-0.38, 0.38]) { const w = Math.sqrt((r - 0.05) ** 2 - k * k); for (const [a, b] of [[-w, 0], [0, w]] as const) m.rod("mesh", [x + a, roofY(k) + 0.027, k], [x + b, roofY(k) + 0.027, k], 0.006, 3, false); }
            for (const k of [-0.3, 0.3]) m.rod("mesh", [x + k, CROWN + 0.02, -0.38], [x + k, CROWN + 0.02, 0.38], 0.006, 3, false);
          });
          m.scope("walkway", () => {
            for (const z of [-0.15, 0.15]) m.rod("deckEdge", [x - 0.6, roofY(z) + 0.034, z], [x + 0.6, roofY(z) + 0.034, z], 0.018, 5);
            block(m, "deckEdge", x - 0.18, x + 0.2, CROWN + 0.028, CROWN + 0.044, -0.14, 0.14);
          });
        });
      m.scope("exhaust plate", () => {
        const c = e * 3.435;
        for (const o of [-0.17, 0.17]) for (const s of [-1, 1]) lay(m, "deckEdge", s, [box(s * (c + o) - 0.012, s * (c + o) + 0.012, 3.8, CROWN)], 0.004, true);
        m.rod("deckEdge", [c - 0.07, CROWN - 0.02, 0.1], [c - 0.07, 3.965, 0.1], 0.075, 10);
        disc(m, "deep", c - 0.02, -0.24, 0.03, 0.2, 0.01);
        m.emit("smoke", [c, CROWN + 0.04, -0.2], 0.14);
      });
    });
  m.scope("boiler port", () => {
    disc(m, "ribPaint", 0.45, 0.45, 0.24, 0.24, 0.003);
    disc(m, "deep", 0.45, 0.45, 0.185, 0.185, 0.005);
    m.rod("white", [-0.1, CROWN - 0.12, 0.6], [-0.1, 3.93, 0.6], 0.045, 8);
  });
}

export function brClass55Body(m: MeshBuilder, l: C55Livery): void {
  m.scope("shell", () => shell(m, l));
  m.scope("roof", () => roof(m, l));
  m.scope("sides", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        for (const e of [-1, 1]) { grille(m, s, e); m.scope(s * e > 0 ? "front doorway" : "rear doorway", () => doorway(m, l, s, e)); }
        windows(m, s);
        middle(m, l, s);
        marks(m, l, s);
        m.scope("foot", () => {
          // the notches over the bogies' safety chains and the lifting traps
          for (const e of [-1, 1]) {
            lay(m, "deep", s, [[[e * 7.8, FOOT], [e * 8.2, FOOT], [e * 8.2, 1.17], [e * 8.16, 1.2], [e * 7.97, 1.2]].map((p): Pt => p as Pt)], 0.006);
            lay(m, "joint", s, [...strip([[e * 7.7, 1.06], [e * 7.7, 1.43], [e * 7.96, 1.43], [e * 7.96, 1.21]], 0.008), ...strip([[e * 5.66, 1.07], [e * 5.62, 1.375], [e * 5.85, 1.375], [e * 5.86, 1.07]], 0.008)], 0.004);
          }
        });
      });
  });
}
