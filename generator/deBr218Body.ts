// The body of the DB class 218 (deBr218.ts) on its skin (deBr218Skin.ts): the face with its two raked windscreens, the lamp
// panel, the emblem and the number, the walls with the flush band of panes and grilles, the cab doors, the grilles below,
// and the roof with the lamp in its own housing. The two cabs are the same turned half round (the driver's wide window on the
// right of each, the narrow one on the left); the machine room is not: its cooling group stands at the "2" end, +X, on
// both walls. Positions are measured on photographs through solved cameras (assets/db-218/SOURCES.md).
// Metres, +X forward, +Y up, +Z right. No `node:` imports.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { block } from "./vehicleParts.ts";
import {
  CROWN, FOOT, HW, drawFloor, drawGutter, drawRoof, drawSkin, facePoint, onFace, onWall, ROOF_JOINTS, roofFacetY, type P2, type Zone,
} from "./deBr218Skin.ts";

/** The frame's joint under the body; the pebble grey field of the orient red livery. */
export const SEAM = 1.56, PEBBLE: P2 = [1.225, 1.97];
/** The windscreens' corners [lateral, y]: the inner and outer foot, the outer and inner head. */
export const SCREEN: readonly P2[] = [[0.055, 2.885], [1.09, 2.885], [0.93, 3.485], [0.055, 3.485]];
/** The lamp in the roof's front: its glass's x, its height and radius. */
export const TOP_LAMP = { x: 7.3, y: 3.765, r: 0.088 } as const;
/** The lamp panel on the face: half its length, its heights, the lamps' lateral places and the lamp glass's radius. */
export const PANEL = { half: 1.04, y: [1.61, 1.925], head: 0.88, tail: 0.62, r: 0.085, off: 0.045 } as const;

/** The band's window kinds: clear glass, a grille of upright slats, the radiators' fine mesh. */
export type PaneKind = "pane" | "slats" | "mesh";
export interface Opening { x: P2; kind: PaneKind }
/** The band under the roof, from the "2" end back, by side. */
export const BAND: Record<"right" | "left", readonly Opening[]> = {
  right: [
    { x: [2.86, 3.6], kind: "pane" }, { x: [1.0, 2.16], kind: "slats" }, { x: [-0.47, 0.69], kind: "slats" }, { x: [-1.16, -0.76], kind: "pane" },
    { x: [-2.4, -1.38], kind: "mesh" }, { x: [-3.33, -2.64], kind: "mesh" }, { x: [-3.97, -3.57], kind: "pane" }, { x: [-4.97, -4.26], kind: "pane" },
  ],
  left: [
    { x: [4.24, 4.97], kind: "pane" }, { x: [2.86, 3.6], kind: "pane" }, { x: [1.0, 2.16], kind: "slats" }, { x: [-0.47, 0.69], kind: "slats" },
    { x: [-1.07, -0.7], kind: "pane" }, { x: [-2.27, -1.33], kind: "mesh" }, { x: [-3.3, -2.56], kind: "mesh" }, { x: [-3.88, -3.46], kind: "pane" },
  ],
};
/** The grilles in the wall below; `wide` ones belong to the cooling group. */
export const LOWER: Record<"right" | "left", ReadonlyArray<{ x: P2; wide: boolean }>> = {
  right: [{ x: [2.82, 3.5], wide: true }, { x: [0.94, 2.08], wide: true }, { x: [-0.53, 0.58], wide: true }, { x: [-3.43, -2.74], wide: false }, { x: [-5.09, -4.37], wide: false }],
  left: [{ x: [4.25, 4.95], wide: false }, { x: [2.88, 3.57], wide: true }, { x: [1.02, 2.15], wide: true }, { x: [-0.42, 0.74], wide: true }, { x: [-3.2, -2.48], wide: false }],
};
/** The cab's doors between the middles of their handrail niches: behind the wide window and behind the narrow one. */
export const DOOR = { wide: [4.03, 4.83], narrow: [5.42, 6.24] } as const;
/** The band's ends and heights, the cab windows' heights and corners: rear edge, front edge at the foot and at the head. */
export const BAND_Y: P2 = [2.88, 3.505];
export const BAND_END = { wide: 5.36, narrow: 6.27 } as const;
export const CAB_WINDOW = { y: [2.905, 3.47], foot: 7.24, head: 6.9, wide: 5.6, narrow: 6.55 } as const;

export interface Look {
  /** The paint by height on the wall and the face below the crease, and above it. */
  low: ReadonlyArray<readonly [number, number, string]>;
  /** The colour of the frame round the panes' band and of the windows' rims. */
  bandFrame: string;
  /** The lower grilles: the frame round them (none: the plain wall), their field, their slats. */
  grille: { frame?: string; field: string; slats: string; cooling?: string };
  /** The radiators' mesh in the band. */
  mesh: string;
  ledge: string;
  /** The cream line along the frame's joint. */
  line?: string;
  emblem: "keks" | "ag";
  /** The emblem's colours: the plate's field, its border and letters, an outer edge. */
  mark: { field?: string; ink: string; edge?: string };
  /** The white field either side of the face's emblem. */
  faceBand?: string;
  /** The number's paint, on the face and on the wall; where it stands on each. */
  digits: string;
  number: string;
  numberOnFace: "under" | "over";
  numberOnWall: "under" | "frame";
  /** The exhausts' deflecting hoods, fitted from the eighties on. */
  hoods: boolean;
  /** The lateral places of the brackets for the signal discs. */
  brackets: readonly number[];
  /** Whether the cabs' numbers stand on the doors or ahead of them. */
  digitOnDoor?: boolean;
  /** The rubber round the windscreens. */
  screenRim: string;
}

/** The DB's DIN-like figures. */
const INK: LetterStyle = { width: 0.67, weight: 0.17, gap: 0.18 };

const triples = (t: ReadonlyArray<readonly [number, number]>): P2[][] => {
  const out: P2[][] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([[t[i]![0], t[i]![1]], [t[i + 1]![0], t[i + 1]![1]], [t[i + 2]![0], t[i + 2]![1]]]);
  return out;
};
/** A convex outline with rounded corners. */
export function rounded(q: readonly P2[], r: number, n = 3): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < q.length; i++) {
    const p = q[i]!, a = q[(i + q.length - 1) % q.length]!, b = q[(i + 1) % q.length]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(r, la / 2), rb = Math.min(r, lb / 2);
    const s: P2 = [p[0] + ((a[0] - p[0]) * ra) / la, p[1] + ((a[1] - p[1]) * ra) / la], t: P2 = [p[0] + ((b[0] - p[0]) * rb) / lb, p[1] + ((b[1] - p[1]) * rb) / lb];
    for (let k = 0; k <= n; k++) {
      const u = k / n, v = 1 - u;
      out.push([v * v * s[0] + 2 * u * v * p[0] + u * u * t[0], v * v * s[1] + 2 * u * v * p[1] + u * u * t[1]]);
    }
  }
  return out;
}
/** A convex counter-clockwise outline drawn in by g. */
export function inset(q: readonly P2[], g: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[(i + q.length - 1) % q.length]!, p = q[i]!, b = q[(i + 1) % q.length]!;
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const n1: P2 = [-(p[1] - a[1]) / la, (p[0] - a[0]) / la], n2: P2 = [-(b[1] - p[1]) / lb, (b[0] - p[0]) / lb];
    const k = g / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    out.push([p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k]);
  }
  return out;
}
const flipX = (q: readonly P2[]): P2[] => { const out: P2[] = []; for (let i = q.length - 1; i >= 0; i--) out.push([-q[i]![0], q[i]![1]]); return out; };
const shift = (q: readonly P2[], u: number, v: number, k = 1): P2[] => q.map(([a, b]): P2 => [u + a * k, v + b]);
/** The four strips of a rectangle's outline, w thick inside it. */
const frame = (a: number, b: number, c: number, d: number, w: number): P2[][] =>
  [rect(a, c, b, c + w), rect(a, d - w, b, d), rect(a, c + w, a + w, d - w), rect(b - w, c + w, b, d - w)].map((q) => q.map(([u, v]): P2 => [u, v]));
const box = (a: number, b: number, c: number, d: number): P2[] => [[a, c], [b, c], [b, d], [a, d]];
const soft = (a: number, b: number, c: number, d: number, r: number, n = 2): P2[] => roundRect(a, b, c, d, r, n).map(([u, v]): P2 => [u, v]);

type Put = (mat: string, polys: ReadonlyArray<readonly P2[]>, d: number) => void;

/**
 * The emblem's two letters, h high about the origin, as convex pieces: each bowl is a ring of quads between two rounded outlines
 * on a stem; `serif` adds the old emblem's slab serifs at the stems' heads and feet.
 */
function monogram(h: number, serif: boolean): { polys: P2[][]; width: number } {
  const w = h * 0.21, thin = h * 0.13, gap = h * (serif ? 0.2 : 0.17), polys: P2[][] = [];
  const bowl = (x: number, y0: number, y1: number, reach: number, n: number): void => {
    // from the stem along the top, round the bowl and back along the foot
    const r = Math.min((y1 - y0) / 2, reach);
    const out: P2[] = [[x, y1]], inn: P2[] = [[x, y1 - thin]], cx = x + reach - r, cy = (y0 + y1) / 2, hy = (y1 - y0) / 2;
    for (let i = 0; i <= n; i++) {
      const th = Math.PI / 2 - (i * Math.PI) / n;
      out.push([cx + r * Math.cos(th), cy + hy * Math.sin(th)]);
      inn.push([cx + Math.max(0, r - w) * Math.cos(th), cy + (hy - thin) * Math.sin(th)]);
    }
    out.push([x, y0]);
    inn.push([x, y0 + thin]);
    for (let i = 0; i + 1 < out.length; i++) polys.push([out[i]!, inn[i]!, inn[i + 1]!, out[i + 1]!]);
  };
  const stem = (x: number): void => {
    polys.push(box(x, x + w, -h / 2, h / 2));
    if (serif) for (const y of [-h / 2, h / 2 - thin * 0.8]) polys.push(box(x - w * 0.45, x, y, y + thin * 0.8));
  };
  const dw = h * 0.74, bw = h * 0.66, width = dw + gap + bw + (serif ? w * 0.9 : 0), x0 = -width / 2 + (serif ? w * 0.45 : 0), x1 = x0 + dw + gap + (serif ? w * 0.45 : 0);
  stem(x0);
  bowl(x0 + w, -h / 2, h / 2, dw - w, 6);
  stem(x1);
  bowl(x1 + w, h * 0.02 - thin / 2, h / 2, bw - w - h * 0.04, 4);
  bowl(x1 + w, -h / 2, h * 0.02 + thin / 2, bw - w, 4);
  return { polys, width };
}
/** The emblem centred at (u, v), k the direction the reader's right runs in: the old "Keks" or the DB AG's. */
function emblem(put: Put, look: Look, u: number, v: number, k: number, h: number): void {
  const w = h * 1.38, at = (q: readonly P2[]): P2[] => (k > 0 ? shift(q, u, v) : shift(flipX(q), u, v));
  const plate = (g: number, r: number): P2[] => at(soft(-w / 2 + g, w / 2 - g, -h / 2 + g, h / 2 - g, r, 3));
  const { field, ink, edge } = look.mark;
  const word = (size: number, serif: boolean): P2[][] => monogram(size, serif).polys.map((q) => at(q));
  if (look.emblem === "keks") {
    // a dark plate with a light edge, or the bare outline on the body's paint
    let d = 0.004;
    if (edge) { put(edge, [plate(0, h * 0.24)], d); d += 0.004; }
    if (field) { put(field, [plate(h * 0.035, h * 0.21)], d); d += 0.004; }
    const g = edge ? h * 0.13 : 0;
    put(ink, [plate(g, h * 0.18)], d);
    put(field ?? "body", [plate(g + h * 0.09, h * 0.1)], d + 0.004);
    put(ink, word(h * (edge ? 0.42 : 0.5), true), d + 0.008);
  } else {
    put("white", [plate(0, h * 0.14)], 0.006);
    put(ink, [plate(h * 0.035, h * 0.12)], 0.01);
    put("white", [plate(h * 0.115, h * 0.06)], 0.014);
    put(ink, word(h * 0.56, false), 0.018);
  }
}
function lettering(put: Put, mat: string, text: string, u: number, v: number, h: number, k: number, d: number, style: LetterStyle = INK): void {
  put(mat, triples(letters(text, u - (k * wordWidth(text, h, style)) / 2, v - h / 2, h, k < 0, style)), d);
}

// --- the face -----------------------------------------------------------------------------

function face(m: MeshBuilder, e: number, look: Look): void {
  const put = (z: Zone): Put => (mat, polys, d) => onFace(m, e, z, mat, polys, d);
  const up = put("up"), low = put("low");
  const bar = (mat: string, z: Zone, pts: ReadonlyArray<readonly [number, number, number]>, r: number, n = 5): void => {
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1]!, pts[i]!]; m.rod(mat, facePoint(e, z, a[0], a[1], a[2]), facePoint(e, z, b[0], b[1], b[2]), r, n); }
  };
  m.scope("windscreens", () => {
    for (const k of [-1, 1]) {
      const q = k > 0 ? SCREEN : flipX(SCREEN);
      up(look.screenRim, [rounded(q, 0.15, 4)], 0.003);
      up("rubber", [rounded(inset(q, 0.032), 0.13, 4)], 0.007);
      up("glass", [rounded(inset(q, 0.046), 0.12, 4)], 0.011);
    }
  });
  m.scope("wipers", () => {
    // hung from the gutter over the middle of each pane
    for (const u of [-0.62, 0.42]) {
      bar("wiper", "up", [[u, 3.52, 0.04], [u + 0.2, 3.25, 0.05]], 0.016, 4);
      bar("wiper", "up", [[u + 0.05, 3.5, 0.03], [u + 0.23, 3.23, 0.04]], 0.009, 4);
      bar("wiper", "up", [[u + 0.12, 3.4, 0.028], [u + 0.29, 3.04, 0.028]], 0.013, 4);
    }
  });
  m.scope("handrail", () => bar("body", "up", [[-0.66, 2.775, 0.0], [-0.62, 2.8, 0.06], [0.56, 2.8, 0.06], [0.6, 2.775, 0.0]], 0.016));
  m.scope("flash", () => up("flash", [[[-0.014, 3.36], [0.02, 3.27], [0.0, 3.27], [-0.028, 3.345]], [[-0.02, 3.285], [0.028, 3.285], [0.006, 3.19]]], 0.006));
  m.scope("signal brackets", () => {
    for (const u of look.brackets) {
      const p = facePoint(e, "low", u, 2.53, 0);
      block(m, "bracket", ...(e > 0 ? [p[0] - 0.02, p[0] + 0.07] : [p[0] - 0.07, p[0] + 0.02]) as [number, number], 2.455, 2.585, p[2] - 0.026, p[2] + 0.026);
    }
  });
  m.scope("grab handle", () => bar(look.emblem === "ag" ? "chrome" : "body", "low", [[-0.74, 2.12, 0], [-0.74, 2.13, 0.06], [-0.55, 2.4, 0.06], [-0.55, 2.41, 0]], 0.014));
  m.scope("emblem", () => {
    if (look.faceBand) for (const k of [-1, 1]) low(look.faceBand, [k > 0 ? box(0.24, 1.2, 2.14, 2.42) : box(-1.2, -0.24, 2.14, 2.42)], 0.004);
    emblem(low, look, 0, look.emblem === "ag" ? 2.275 : 2.36, 1, look.mark.edge ? 0.32 : 0.3);
  });
  m.scope("number", () => {
    if (look.numberOnFace === "under") lettering(low, look.digits, look.number, -0.02, 2.08, 0.125, 1, 0.005);
    else lettering(up, look.digits, look.number, -0.725, 2.71, 0.12, 1, 0.005);
  });
  m.scope("lamp panel", () => lampPanel(m, e));
  m.scope("side rails", () => {
    // a loop standing forward of the face beside each end of the panel
    for (const k of [-1, 1]) {
      const p = (y: number, lat: number, d: number): Vec3 => facePoint(e, "low", k * lat, y, d);
      const pts = [p(1.96, 1.13, -0.01), p(1.95, 1.11, 0.1), p(1.88, 1.1, 0.13), p(1.67, 1.1, 0.13), p(1.6, 1.11, 0.1), p(1.59, 1.13, -0.01)];
      for (let i = 1; i < pts.length; i++) m.rod(look.grille.frame ?? "body", pts[i - 1]!, pts[i]!, 0.017, 5);
    }
  });
}

/** The long panel with rounded ends that carries the lamps and the horns' grille, standing off the face and bowed with it. */
function lampPanel(m: MeshBuilder, e: number): void {
  const { half, y: [y0, y1], head, tail, r, off } = PANEL;
  const yc = (y0 + y1) / 2, h = (y1 - y0) / 2;
  const put = (mat: string, polys: ReadonlyArray<readonly P2[]>, d: number): void => onFace(m, e, "low", mat, polys, off + d);
  const oval = (a: number, v: number, q: number): P2[] => soft(-a, a, yc - v, yc + v, q, 5);
  const rim = oval(half, h, h);
  for (let i = 0; i < rim.length; i++) {
    const [a, b] = [rim[i]!, rim[(i + 1) % rim.length]!];
    // the long edges follow the face's bow over the middle
    const mid: P2[] = a[0] * b[0] < -0.01 ? [a, [0, a[1]], b] : [a, b];
    for (let j = 1; j < mid.length; j++) {
      const [p, q] = [mid[j - 1]!, mid[j]!], P = (w: P2, d: number): Vec3 => facePoint(e, "low", w[0], w[1], d);
      m.facets("lampSide", [P(p, -0.02), P(q, -0.02), P(q, off), P(p, -0.02), P(q, off), P(p, off)], [0, (p[1] + q[1]) / 2 - yc, (-e * (p[0] + q[0])) / 2]);
    }
  }
  put("lampEdge", [rim], 0);
  put("lampPanel", [oval(half - 0.02, h - 0.02, h - 0.02)], 0.005);
  for (const k of [-1, 1])
    for (const [u, name] of [[k * head, "headlight"], [k * tail, "tail lamp"]] as Array<[number, string]>)
      m.scope(name, () => {
        const c = facePoint(e, "low", u, yc, off + 0.004), lat = Math.abs(u), z = c[2];
        const g = facePoint(e, "low", u + 0.05, yc, off + 0.004), f = facePoint(e, "low", u - 0.05, yc, off + 0.004), t = Math.hypot(g[0] - f[0], g[2] - f[2]);
        // the lamp looks square to the bowed panel: a short tube on that axis
        const w: Vec3 = [(g[0] - f[0]) / t, 0, (g[2] - f[2]) / t], n: Vec3 = [e * Math.abs(w[2]), 0, -e * w[0] * Math.sign(w[2])];
        const F = 12, at = (rad: number, i: number, d: number): Vec3 => { const q = (i / F) * 2 * Math.PI, s = rad * Math.cos(q); return [c[0] + w[0] * s + n[0] * d, yc + rad * Math.sin(q), z + w[2] * s + n[2] * d]; };
        const disc = (mat: string, rad: number, d: number): void => { const pts: Vec3[] = []; for (let i = 1; i + 1 < F; i++) pts.push(at(rad, 0, d), at(rad, i, d), at(rad, i + 1, d)); m.facets(mat, pts, n); };
        for (let i = 0; i < F; i++) {
          m.facets("lampRing", [at(r, i, 0.028), at(r + 0.024, i, 0.028), at(r + 0.024, i + 1, 0.028), at(r, i, 0.028), at(r + 0.024, i + 1, 0.028), at(r, i + 1, 0.028)], n);
          const o = at(1, i, 0), o2 = at(1, i + 1, 0), dir: Vec3 = [o[0] + o2[0] - 2 * c[0], o[1] + o2[1] - 2 * yc, o[2] + o2[2] - 2 * z];
          m.facets("lampRing", [at(r + 0.024, i, -0.035), at(r + 0.024, i + 1, -0.035), at(r + 0.024, i + 1, 0.028), at(r + 0.024, i, -0.035), at(r + 0.024, i + 1, 0.028), at(r + 0.024, i, 0.028)], dir);
        }
        disc("hollow", r + 0.001, 0.02);
        if (lat > 0.7) disc("lampHead", r * 0.92, 0.024);
        else disc("lampRed", r * 0.62, 0.024);
      });
  m.scope("horn grille", () => {
    put("lampEdge", [oval(0.47, 0.105, 0.09)], 0.01);
    put("hollow", [oval(0.445, 0.083, 0.07)], 0.015);
    put("lampEdge", [-0.035, 0.035].map((v) => box(-0.43, 0.43, yc + v - 0.007, yc + v + 0.007)), 0.02);
  });
}

// --- the walls ------------------------------------------------------------------------------

/** The half of side s that lies at end e reads its x mirrored for e < 0. */
const at = (e: number, q: readonly P2[]): P2[] => (e > 0 ? q.map((p): P2 => [p[0], p[1]]) : flipX(q));

function wall(m: MeshBuilder, s: number, look: Look): void {
  const name = s > 0 ? "right" : "left";
  const up: Put = (mat, polys, d) => onWall(m, s, "up", mat, polys, d), low: Put = (mat, polys, d) => onWall(m, s, "low", mat, polys, d);
  // the driver sits on the right of each cab
  const wideEnd = s;
  m.scope("window band", () => {
    const [y0, y1] = BAND_Y, a = wideEnd > 0 ? -BAND_END.narrow : -BAND_END.wide, b = wideEnd > 0 ? BAND_END.wide : BAND_END.narrow;
    up(look.bandFrame, [rounded(box(a, b, y0, y1), 0.12, 3)], 0.004);
    up("band", [rounded(box(a + 0.028, b - 0.028, y0 + 0.026, y1 - 0.026), 0.1, 3)], 0.008);
    for (const o of BAND[name])
      m.scope(o.kind, () => {
        const [x0, x1] = o.x, r = 0.085;
        up("rubber", [soft(x0 - 0.02, x1 + 0.02, 2.925, 3.468, r + 0.015, 3)], 0.012);
        const field = o.kind === "pane" ? "glass" : o.kind === "slats" ? "louvre" : look.mesh;
        up(field, [soft(x0, x1, 2.943, 3.45, r, 3)], 0.016);
        const n = o.kind === "slats" ? Math.round((x1 - x0) / 0.095) : o.kind === "mesh" ? Math.round((x1 - x0) / 0.13) : 0;
        const bars: P2[][] = [];
        for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / n, g = o.kind === "slats" ? 0.022 : 0.006; bars.push(box(x - g, x + g, 2.985, 3.41)); }
        if (n) up(o.kind === "slats" ? "slat" : "meshLine", bars, 0.02);
      });
    // the panel over each door, cut in the band as a hairline
    for (const e of [1, -1]) {
      const [d0, d1] = e === wideEnd ? DOOR.wide : DOOR.narrow, top = 3.31;
      up("bandSeam", [box(d0 + 0.16, d0 + 0.172, y0 + 0.03, top), box(d1 - 0.112, d1 - 0.1, y0 + 0.03, top), box(d0 + 0.172, d1 - 0.112, top - 0.012, top)].map((q) => at(e, q)), 0.012);
    }
  });
  for (const e of [1, -1]) {
    const wide = e === wideEnd;
    m.scope(e > 0 ? "front cab window" : "rear cab window", () => {
      const W = CAB_WINDOW, x0 = wide ? W.wide : W.narrow;
      const q: P2[] = [[x0, W.y[0]], [W.foot, W.y[0]], [W.head, W.y[1]], [x0, W.y[1]]];
      const put = (mat: string, g: number, r: number, d: number): void => up(mat, [at(e, rounded(inset(q, g), r, 3))], d);
      put("rubber", 0, 0.12, 0.004);
      put(look.bandFrame, 0.018, 0.11, 0.008);
      put("glass", 0.046, 0.09, 0.012);
      // the sliding pane's bar and the fixed quarter light's, both upright to the raked front edge
      const lean = (W.foot - W.head) / (W.y[1] - W.y[0]);
      const post = (x: number, w: number, k: number): P2[] => at(e, [[x, W.y[0] + 0.045], [x + w, W.y[0] + 0.045], [x + w - k * 0.47, W.y[1] - 0.047], [x - k * 0.47, W.y[1] - 0.047]]);
      up(look.bandFrame, wide ? [post(6.2, 0.04, 0), post(6.82, 0.026, lean * 0.35)] : [post(7.1, 0.028, lean * 0.95)], 0.017);
      if (wide) up("rubber", [post(6.24, 0.022, 0)], 0.017);
    });
    m.scope(e > 0 ? "front door" : "rear door", () => door(m, s, e, wide ? DOOR.wide : DOOR.narrow, look, low));
  }
  m.scope("grilles", () => {
    for (const g of LOWER[name]) {
      const [x0, x1] = g.x, y0 = 1.765, y1 = 2.47, G = look.grille;
      if (G.frame) {
        low("lowSeam", [soft(x0 - 0.068, x1 + 0.068, y0 - 0.073, y1 + 0.083, 0.125, 3)], 0.004);
        low(G.frame, [soft(x0 - 0.06, x1 + 0.06, y0 - 0.065, y1 + 0.075, 0.12, 3)], 0.007);
      } else low("bodySeam", [soft(x0 - 0.06, x1 + 0.06, y0 - 0.065, y1 + 0.075, 0.12, 3)], 0.004);
      if (!G.frame) low("body", [soft(x0 - 0.052, x1 + 0.052, y0 - 0.057, y1 + 0.067, 0.112, 3)], 0.007);
      low(g.wide ? (G.cooling ?? G.field) : G.field, [g.wide ? box(x0, x1, y0, y1) : soft(x0, x1, y0, y1, 0.08, 2)], 0.011);
      low("hollow", [box(x0 + 0.02, x1 - 0.02, y1 - 0.016, y1)], 0.015);
      const n = Math.round((x1 - x0) / (g.wide ? 0.1 : 0.12)), bars: P2[][] = [];
      for (let i = 1; i < n; i++) { const x = x0 + (i * (x1 - x0)) / n, w = g.wide ? 0.011 : 0.007; bars.push(box(x - w, x + w, y0 + 0.015, y1 - 0.03)); }
      low(G.slats, bars, 0.016);
    }
  });
  m.scope("seam", () => {
    if (look.line) low(look.line, [box(-7.1, 7.1, SEAM - 0.035, SEAM + 0.025)], 0.004);
    else for (const e of [1, -1]) low("lowSeam", [at(e, box(3.9, 7.1, SEAM - 0.007, SEAM + 0.007))], 0.004);
  });
  m.scope("lettering", () => {
    const x = s > 0 ? -1.65 : -1.5, k = s;
    emblem(low, look, x, 2.315, k, look.mark.edge ? 0.31 : 0.28);
    if (look.numberOnWall === "under") lettering(low, look.digits, look.number, x, 2.05, 0.11, k, 0.005);
    else lettering(low, "smallText", look.number, s > 0 ? x - 0.65 : x + 0.1, 1.32, 0.115, k, 0.005);
    // the cabs' numbers by their doors
    for (const e of [1, -1]) lettering(low, look.digits, e > 0 ? "2" : "1", e * ((e === wideEnd ? DOOR.wide : DOOR.narrow)[look.digitOnDoor ? 0 : 1] + 0.36), look.digitOnDoor ? 2.1 : 1.95, 0.11, k, 0.005);
    // the filler's round hole, the data panels as small rows
    low("hollow", [soft(1.88, 2.04, 1.33, 1.53, 0.08, 4)], 0.005);
    const rows: P2[][] = [], o = s > 0 ? 0 : 1.3;
    for (let i = 0; i < 4; i++) for (const u of [0, 0.13, 0.24]) rows.push(box(o - 5.05 + u, o - 4.99 + u, 1.24 + i * 0.05, 1.262 + i * 0.05));
    for (const [a, b] of [[-4.6, -4.24], [-4.1, -3.84]] as P2[]) rows.push(...frame(o + a, o + b, 1.33, 1.43, 0.01));
    low("smallText", rows, 0.005);
  });
}

function door(m: MeshBuilder, s: number, e: number, [d0, d1]: readonly [number, number], look: Look, low: Put): void {
  const z = (d: number): number => s * (HW + d);
  const lay = (mat: string, polys: ReadonlyArray<readonly P2[]>, d: number): void => low(mat, polys.map((q) => at(e, q)), d);
  const split = look.grille.frame ? PEBBLE[1] : 1.6, cut = (a: number): void => {
    lay("bodySeam", [box(a, a + 0.01, split, 2.855)], 0.004);
    if (split > 1.6) lay("lowSeam", [box(a, a + 0.01, 1.6, split)], 0.004);
  };
  // the handrails in their niches, the short ones by the step below
  for (const x of [d0, d1]) {
    lay("bodyShade", [box(x - 0.075, x + 0.075, split, 2.845)], 0.004);
    if (split > 1.6) lay("frameShade", [box(x - 0.075, x + 0.075, 1.6, split)], 0.004);
    lay("frameShade", [box(x - 0.075, x + 0.075, FOOT + 0.01, 1.53)], 0.004);
    m.rod("chrome", [e * x, 1.66, z(0.015)], [e * x, 2.79, z(0.015)], 0.021, 6);
    m.rod(look.emblem === "ag" ? "chrome" : "frameRail", [e * x, 1.2, z(0.012)], [e * x, 1.5, z(0.012)], 0.019, 5);
  }
  cut(d0 + 0.17);
  cut(d1 - 0.13);
  lay(split > 1.6 ? "lowSeam" : "bodySeam", [box(d0 + 0.18, d1 - 0.13, 1.82, 1.83)], 0.004);
  for (const y of [2.56, 2.0]) {
    if (e === s && y < 2.3) continue;
    lay("chrome", [soft(d1 - 0.215, d1 - 0.165, y - 0.13, y + 0.1, 0.024, 2)], 0.006);
    m.rod("chrome", [e * (d1 - 0.19), y + 0.05, z(0.035)], [e * (d1 - 0.33), y + 0.06, z(0.035)], 0.014, 4);
  }
  lay("hollow", [soft(d0 + 0.19, d1 - 0.13, 1.345, 1.53, 0.05, 2)], 0.005);
  lay("stepEdge", [box(d0 + 0.2, d1 - 0.14, 1.345, 1.368)], 0.009);
  // the ladder hanging from the frame, clear of the bogie
  m.scope("ladder", () => {
    const [a, b] = [d0 + 0.09, d1 - 0.1], w = (t: number, u: number): [number, number] => (s > 0 ? [t, u] : [-u, -t]);
    const v = (t: number, u: number): [number, number] => (e > 0 ? [t, u] : [-u, -t]);
    for (const x of [a, b]) block(m, "ladder", ...v(x - 0.022, x + 0.022), 0.53, FOOT + 0.02, ...w(1.42, 1.48));
    for (const y of [0.54, 0.95]) {
      block(m, "ladder", ...v(a, b), y - 0.022, y, ...w(1.415, 1.47));
      block(m, "stepEdge", ...v(a - 0.02, b + 0.02), y, y + 0.016, ...w(1.41, 1.495));
    }
  });
}

// --- the roof -----------------------------------------------------------------------------------

function roof(m: MeshBuilder, look: Look): void {
  m.scope("dome", () => drawRoof(m, "roof"));
  m.scope("gutter", () => drawGutter(m, "body"));
  for (const e of [1, -1]) {
    const v = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
    m.scope(e > 0 ? "front top lamp" : "rear top lamp", () => {
      const { x, y, r } = TOP_LAMP;
      // the housing runs back into the dome, its cone widening to the lamp's ring
      m.sweep("roof", "x", e > 0 ? ngon(14, r * 0.95, 0, 0, y + 0.02) : ngon(14, r + 0.034, 0, 0, y), v(x - 0.62, x - 0.05)[0], e > 0 ? ngon(14, r + 0.034, 0, 0, y) : ngon(14, r * 0.95, 0, 0, y + 0.02), v(x - 0.62, x - 0.05)[1]);
      m.tube("topRing", "x", 0, y, r + 0.03, r, ...v(x - 0.05, x), 16);
      const lens = ngon(16, r, 0, 0, y);
      m.facets("lampHead", lens.slice(2).flatMap((_, i): Vec3[] => [lens[0]!, lens[i + 1]!, lens[i + 2]!].map(([zz, yy]): Vec3 => [e * (x - 0.02), yy, zz])), [e, 0, 0]);
    });
    m.scope("whistle", () => m.loft("whistle", ngon(8, 0.05, 0, e * 6.62, 0), 3.9, ngon(8, 0.035, 0, e * 6.62, 0), 4.15));
    // the cab's round ventilators
    m.scope("ventilators", () => {
      for (const [x, r, h] of look.hoods ? [[5.55, 0.27, 4.12], [6.2, 0.2, 4.06]] as Array<[number, number, number]> : [[5.35, 0.34, 4.18]] as Array<[number, number, number]>) {
        m.loft("roofDark", ngon(10, r * 0.8, 0, e * x, 0), h - 0.14, ngon(10, r * 0.8, 0, e * x, 0), h - 0.05, false);
        m.loft("roof", ngon(10, r, 0, e * x, 0), h - 0.05, ngon(10, r * 0.55, 0, e * x, 0), h);
        m.cap("roofDark", ngon(10, r, 0, e * x, 0), h - 0.05, false);
      }
    });
  }
  m.scope("hatches", () => {
    const Z = 0.86, on = (x: number, z: number, d: number): Vec3 => [x, roofFacetY(z) + d, z];
    const strip = (mat: string, x0: number, x1: number, z0: number, z1: number, d: number): void => {
      // laid on the roof's facets, broken where they meet
      const pts: Vec3[] = [], a = Math.min(Math.abs(z0), Math.abs(z1)), b = Math.max(Math.abs(z0), Math.abs(z1)), s = Math.sign(z0);
      const cuts = [a, ...ROOF_JOINTS.filter((z) => z > a + 0.01 && z < b - 0.01), b].sort((p, q) => p - q);
      for (let i = 0; i + 1 < cuts.length; i++) {
        const [u, w] = [s * cuts[i]!, s * cuts[i + 1]!];
        pts.push(on(x0, u, d), on(x1, u, d), on(x1, w, d), on(x0, u, d), on(x1, w, d), on(x0, w, d));
      }
      m.facets(mat, pts, [0, 1, 0]);
    };
    for (const s of [1, -1]) {
      // the long joint of the removable roof, its cross joints
      strip("roofSeam", -5.7, 5.0, s * Z, s * (Z + 0.018), 0.004);
      for (const x of [-5.7, -5.0, 2.45, 3.4, 4.98]) strip("roofSeam", x, x + 0.016, s * 0.36, s * Z, 0.004);
      // the cooling fans' openings, slatted
      for (const [x0, x1] of [[-0.75, 0.62], [0.78, 2.2]] as P2[]) {
        strip("roofDark", x0, x1, s * 0.38, s * 0.74, 0.004);
        for (let i = 1; i < 7; i++) { const x = x0 + ((x1 - x0) * i) / 7; strip("roof", x - 0.02, x + 0.02, s * 0.4, s * 0.72, 0.008); }
      }
      for (const x of [2.7, 3.7, 4.4]) m.rod("roofSeam", on(x, s * 0.62, 0.0), on(x + 0.05, s * 0.62, 0.05), 0.012, 4);
    }
    // the raised ducts along the crown
    for (const [x0, x1, w, h] of look.hoods ? [[-5.0, -0.95, 0.3, 4.135], [-0.9, 2.3, 0.34, 4.165], [3.9, 4.75, 0.24, 4.125]] : [[-5.6, -2.45, 0.34, 4.17], [-2.3, -1.25, 0.28, 4.15], [-1.1, 2.5, 0.34, 4.18]] as Array<[number, number, number, number]>) {
      const q = (g: number): Ring => [[x0! + g, w! - g], [x1! - g, w! - g], [x1! - g, -w! + g], [x0! + g, -w! + g]];
      m.loft("roofDuct", q(0), CROWN - 0.06, q(0.03), h!);
    }
  });
  m.scope("exhausts", () => {
    for (const [x, k] of [[-4.08, -1], [-3.42, 1]] as P2[]) {
      m.emit("smoke", look.hoods ? [x + k * 0.06, 4.52, 0] : [x, 4.2, 0], 0.19);
      if (!look.hoods) { m.loft("exhaust", rect(x - 0.2, -0.2, x + 0.2, 0.2).reverse() as Ring, 4.1, rect(x - 0.19, -0.19, x + 0.19, 0.19).reverse() as Ring, 4.2); continue; }
      // a square stack flaring away from its twin, open at the top
      const foot = [x - 0.17, x + 0.17], head = k > 0 ? [x - 0.2, x + 0.32] : [x - 0.32, x + 0.2], w0 = 0.16, w1 = 0.24, y0 = CROWN, y1 = 4.52;
      const P = (i: number, j: number, top: boolean): Vec3 => (top ? [head[i]!, y1 - (i === (k > 0 ? 0 : 1) ? 0.02 : 0), (j ? 1 : -1) * w1] : [foot[i]!, y0, (j ? 1 : -1) * w0]);
      const ring: P2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (let a = 0; a < 4; a++) {
        const [p, q] = [ring[a]!, ring[(a + 1) % 4]!];
        const [A, B, C, D] = [P(p[0], p[1], false), P(q[0], q[1], false), P(q[0], q[1], true), P(p[0], p[1], true)];
        const n: Vec3 = a === 0 ? [0, 0, -1] : a === 1 ? [1, 0, 0] : a === 2 ? [0, 0, 1] : [-1, 0, 0];
        m.facets("exhaust", [A, B, C, A, C, D], n);
        m.facets("exhaustIn", [A, B, C, A, C, D].map((v): Vec3 => [v[0] - n[0] * 0.015, v[1], v[2] - n[2] * 0.015]), [-n[0], 0, -n[2]]);
      }
      m.cap("hollow", [[foot[0]! + 0.02, w0 - 0.02], [foot[1]! - 0.02, w0 - 0.02], [foot[1]! - 0.02, -w0 + 0.02], [foot[0]! + 0.02, -w0 + 0.02]], y0 + 0.08);
    }
  });
}

export function br218Body(m: MeshBuilder, look: Look): void {
  m.scope("skin", () => drawSkin(m, look.low, "body"));
  m.scope("floor", () => drawFloor(m, "underframe"));
  for (const e of [1, -1]) m.scope(e > 0 ? "front face" : "rear face", () => face(m, e, look));
  for (const s of [1, -1]) m.scope(s > 0 ? "right wall" : "left wall", () => wall(m, s, look));
  m.scope("roof", () => roof(m, look));
}
