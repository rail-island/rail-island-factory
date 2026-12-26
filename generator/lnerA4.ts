// The LNER class A4 Pacific (2'C1' h3, 1935 - 1938) with its eight-wheeled
// tender, drawn on the steam kit (steamLoco.ts) from photographs of 4468
// 'Mallard', 60022 (the same engine under British Railways), 60007 and 60009
// (assets/lner-a4/SOURCES.md). The whole engine is one streamlined casing: the
// wedge front with its flat centre panel and the cod's-mouth joint across it,
// the flat flanks flaring out over the footplate's long curve, the valance or
// "aerofoil" under that curve, and the wedge-fronted cab the casing runs into.
// See docs/models/uk-trains.md and docs/models/recognisable-trains.md.
//
// `garterBlue` is Mallard as preserved in its 1938 state: the valance whole, a
// tender without a corridor. `brGreen` is 60022 about 1960: the valance cut away
// over the wheels and in front of the cylinders, the corridor tender.
//
// Every length is in metres along the locomotive from its front buffer heads
// (the tender: from its own front buffer heads), y up from the rail top.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { BUFFER_Y, STEAM_PALETTE, type Pt, type Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { wheelBlocks } from "./lodSteam.ts";
import { LOD_GLASS, LOD_PALETTE, fitParts, lodPolygon, lodRoofBox, lodSideBox, type LodPart } from "./lodKit.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

/** A livery and the state of the engine that carried it. */
export interface A4Livery {
  paint: string;
  lining: string;
  wheel: string;
  tyre: MaterialSpec;
  /** The seams between the casing's sheets, or the lined boiler bands. */
  band: "seam" | "lined";
  number: string;
  name: string;
  /** The valance over cylinders and wheels whole (as built) or cut away (from 1942). */
  valance: "whole" | "cut";
  /** The tender's end: the corridor's gangway, or plain. */
  corridor: boolean;
}

/** The two liveries (WORLD_STEAM keys). */
export const A4_LIVERIES: Record<string, A4Livery> = {
  garterBlue: { paint: "#1a4a7d", lining: "#e8e6df", wheel: "#6c1a22", tyre: { color: "#c9c6bb", metallic: 0.4, roughness: 0.35 }, band: "seam", number: "4468", name: "MALLARD", valance: "whole", corridor: false },
  brGreen: { paint: "#25492f", lining: "#d9803a", wheel: "#1f2321", tyre: { color: "#5c5f62", metallic: 0.35, roughness: 0.45 }, band: "lined", number: "60022", name: "MALLARD", valance: "cut", corridor: true },
};

function palette(l: A4Livery): Record<string, MaterialSpec> {
  return {
    paint: mat(l.paint, 0.4),
    casing: mat("#232429", 0.4),
    black: mat("#18181a", 0.75),
    dark: mat("#101012", 0.95),
    line: mat(l.lining, 0.5),
    seam: mat(l.band === "seam" ? "#143a63" : "#101112", 0.5),
    joint: mat("#45474d", 0.5),
    wheel: mat(l.wheel, 0.6),
    frame: mat("#1b1b1d", 0.75),
    tyre: l.tyre,
    beam: mat("#1b1b1d", 0.7),
    red: mat("#b5261f", 0.6),
    roof: mat("#2a2b2e", 0.8),
    figures: mat(l.valance === "whole" ? "#dba43a" : "#ece3c4", 0.5),
    shade: mat("#9c2a22", 0.6),
    lampWhite: mat("#e9e8e2", 0.5),
    wood: mat("#5b3d26", 0.7),
    rubber: mat("#1d1d1f", 0.95),
    faceplate: mat("#7d8186", 0.7),
    cover: mat("#4a4d53", 0.5),
    coal: { color: "#2a2b2e", metallic: 0.1, roughness: 0.8 },
  };
}

// --- the engine: 21.65 m over the buffers with its tender (71 ft 0 3/8 in) ---

/** Bogie (3 ft 2 in wheels, 6 ft 3 in apart), the drivers (6 ft 8 in, 7 ft 3 in apart), the Cartazzi axle (3 ft 8 in). */
export const A4_AXLES = { lead: [1.65, 3.555], coupled: [5.231, 7.441, 9.651], trail: 12.547 } as const;
const LEAD_D = 0.965, DRIVER_D = 2.032, TRAIL_D = 1.118;
/** The engine's rear buffer heads, where the tender's meet them. */
const END = 14.0;
/** The cab: the front corners of its sides, its rear edge. */
const CAB0 = 12.15, CAB1 = 13.75;
/** Where the wedge-shaped cab front leaves the casing. */
const WEDGE = 11.3;
const CAB_HALF = 1.365;

/** A piecewise linear table (x, value), held beyond its ends. */
export type Tab = readonly (readonly [number, number])[];
export const at = (t: Tab, x: number): number => {
  if (x <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [xa, ya] = t[i - 1]!, [xb, yb] = t[i]!;
    if (x <= xb) return ya + ((x - xa) / (xb - xa)) * (yb - ya);
  }
  return t[t.length - 1]![1];
};
/** The x at which a rising table reaches the value y. */
const inverse = (t: Tab, y: number): number => at(t.map(([x, v]) => [v, x] as const), y);

/** The casing's height on the centre line: the wedge's convex curve up to the crest. */
export const A4_TOP: Tab = [
  [0.6, 1.27], [0.615, 1.45], [0.65, 1.6], [0.7, 1.735], [0.78, 1.9], [0.88, 2.06], [1.02, 2.235], [1.24, 2.455], [1.45, 2.64], [1.68, 2.825],
  [1.95, 3.01], [2.25, 3.185], [2.55, 3.33], [2.85, 3.455], [3.15, 3.56], [3.45, 3.645], [3.75, 3.71], [4.1, 3.76], [4.6, 3.79], [6, 3.8], [CAB1, 3.8],
];
/** The chin under the wedge, curving back to the drag beam. */
const CHIN: Tab = [[0.6, 1.13], [0.625, 1.02], [0.66, 0.93], [0.72, 0.85], [0.82, 0.78], [1.0, 0.73], [1.2, 0.71]];
/** Half the flat centre panel; the flank's half width at the shoulder; the shoulder's depth. */
const FLAT: Tab = [[0.6, 0.62], [1.24, 0.65], [1.68, 0.665], [2.25, 0.66], [2.55, 0.52], [2.85, 0.36], [3.45, 0.12], [4.1, 0]];
const SHOULDER: Tab = [[0.6, 0.63], [0.615, 0.69], [0.65, 0.735], [0.7, 0.765], [0.78, 0.79], [0.88, 0.805], [1.24, 0.83], [1.68, 0.865], [2.25, 0.915], [2.85, 0.955], [3.45, 0.985], [4.1, 1.0]];
const ROUND: Tab = [[0.6, 0.02], [0.615, 0.08], [0.65, 0.12], [0.7, 0.16], [0.88, 0.24], [1.24, 0.3], [1.68, 0.36], [2.25, 0.46], [2.55, 0.56], [2.85, 0.7], [3.45, 0.9], [4.1, 1.0], [4.6, 1.05]];
/** The footplate's edge, the crease the casing flares out to: one long curve from the buffers over the drivers down to the cab. */
export const A4_CREASE: Tab = [
  [0.6, 1.19], [0.615, 1.24], [0.65, 1.32], [0.7, 1.38], [0.78, 1.43], [0.88, 1.47], [1.02, 1.51], [1.24, 1.56], [1.68, 1.63], [2.25, 1.71], [2.85, 1.785], [3.45, 1.845], [4.1, 1.89], [4.6, 1.91], [5.2, 1.92],
  [6, 1.905], [7.44, 1.84], [8.6, 1.775], [9.65, 1.7], [10.3, 1.64], [10.95, 1.56], [11.5, 1.46], [12.15, 1.33], [12.7, 1.22], [13.05, 1.175], [CAB1, 1.175],
];
const CREASE_Z: Tab = [[0.6, 0.66], [0.615, 0.76], [0.65, 0.89], [0.7, 0.99], [0.78, 1.09], [0.88, 1.165], [1.02, 1.235], [1.24, 1.295], [1.6, 1.33], [10, 1.335], [CAB0, CAB_HALF]];
/** How high above the crease the flare starts. */
const FLARE: Tab = [[0.6, 0.02], [0.65, 0.08], [0.7, 0.13], [0.88, 0.2], [1.24, 0.27], [4, 0.3], [9.65, 0.3], [CAB0, 0.02]];

/** The casing's stations. */
const STATIONS = [0.6, 0.615, 0.65, 0.7, 0.78, 0.88, 1.02, 1.24, 1.45, 1.68, 1.95, 2.25, 2.55, 2.85, 3.15, 3.45, 3.75, 4.1, 4.6, 5.2, 6, 7.44, 9.65, 10.3, 10.95, WEDGE, 11.72, CAB0, 12.7, 13.05, CAB1];
const ARC = 9;
/** Ring indices: the cab eave (the wedge window's top) and the wedge window's foot. */
const EAVE = 5, SILL = 7;
const EAVE_Y = 3.43, SILL_Y = 2.93;
const ROOF_Y = 3.87;

/** The casing's half section at x: [z, y] from the crown out to the crease. */
export function a4Ring(x: number): Pt[] {
  if (x > WEDGE + 1e-9) {
    // from the casing into the cab along straight rulings
    const from = body(WEDGE), to = cab(Math.max(x, CAB0));
    if (x >= CAB0 - 1e-9) return to;
    const k = (x - WEDGE) / (CAB0 - WEDGE);
    const out = from.map((p, i): Pt => [p[0] + (to[i]![0] - p[0]) * k, p[1] + (to[i]![1] - p[1]) * k]);
    // the footplate's edge keeps its curve
    const dy = at(A4_CREASE, x) - out[out.length - 1]![1];
    return out.map(([z, y], i): Pt => [z, i > ARC + 1 ? y + dy : y]);
  }
  return body(x);
}

function body(x: number): Pt[] {
  const T = at(A4_TOP, x), a = at(FLAT, x), w = at(SHOULDER, x), c = at(ROUND, x);
  const yc = at(A4_CREASE, x), zc = at(CREASE_Z, x), f = at(FLARE, x);
  const out: Pt[] = [];
  for (let i = 0; i <= ARC; i++) {
    // the flat panel's edge is a point of the ring, so the crease beside it stays sharp
    const phi = i === 0 ? 0 : ((i - (a > 0 ? 1 : 0)) / (ARC - (a > 0 ? 1 : 0))) * (Math.PI / 2);
    out.push(i === 0 ? [0, T] : [a + (w - a) * Math.sin(phi), T - c * (1 - Math.cos(phi))]);
  }
  // the flank: flat, near the cab spreading out toward the footplate; then the flare
  const spread = Math.max(0, (x - 9.65) / (CAB0 - 9.65));
  const foot = Math.min(zc - 0.02, w + 0.02 + spread * spread * 0.55);
  const y0 = T - c, y1 = Math.min(yc + f, y0 - 0.01);
  out.push([w + (foot - w) * 0.5, y0 + (y1 - y0) * 0.5], [foot, y1]);
  const cz = foot + (zc - foot) * 0.12, cy = yc + (y1 - yc) * 0.16;
  for (const t of [0.35, 0.65, 1]) {
    const q = (p: number, k: number, r: number) => (1 - t) ** 2 * p + 2 * t * (1 - t) * k + t * t * r;
    out.push([q(foot, cz, zc), q(y1, cy, yc)]);
  }
  return out;
}

function cab(x: number): Pt[] {
  const yc = at(A4_CREASE, x);
  const out: Pt[] = [];
  for (let i = 0; i <= EAVE; i++) {
    const z = (CAB_HALF * i) / EAVE;
    out.push([z, EAVE_Y + (ROOF_Y - EAVE_Y) * (1 - (z / CAB_HALF) ** 2.2)]);
  }
  for (let i = EAVE + 1; i <= ARC; i++) out.push([CAB_HALF, i <= SILL ? EAVE_Y + ((SILL_Y - EAVE_Y) * (i - EAVE)) / (SILL - EAVE) : SILL_Y - (0.25 * (i - SILL)) / (ARC - SILL)]);
  const top = SILL_Y - 0.25;
  for (const k of [0.45, 0.8, 0.87, 0.94, 1]) out.push([CAB_HALF, top + (yc - top) * k]);
  return out;
}

/** The casing's half width at (x, y), below its shoulder's crown. */
function sideZ(x: number, y: number): number {
  const r = a4Ring(x);
  for (let i = 0; i + 1 < r.length; i++) {
    const [a, b] = [r[i]!, r[i + 1]!];
    if (y <= a[1] + 1e-9 && y >= b[1] - 1e-9) return a[1] - b[1] < 1e-9 ? Math.max(a[0], b[0]) : a[0] + ((a[1] - y) / (a[1] - b[1])) * (b[0] - a[0]);
  }
  return r[r.length - 1]![0];
}

/** The wedge front's x at height y on its centre panel. */
const frontX = (y: number): number => (y >= 1.27 ? inverse(A4_TOP.slice(0, 19), y) : y <= 1.13 ? inverse(CHIN.map(([x, v]) => [x, -v] as const), -y) : 0.6);

// --- painting a skin along any line ----------------------------------------------------------

/** A skin's vertex: its place (z of the right side), and its flat coordinates (x, girth) for the paint's lines. */
export interface V { p: Vec3; u: number; v: number }

/** The side of a closed line a point lies on: the distance to it, positive inside. */
export function inside(poly: readonly Pt[], u: number, v: number): number {
  let d = Infinity, odd = false;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i]!, [bx, by] = poly[(i + 1) % poly.length]!;
    const [ex, ey] = [bx - ax, by - ay];
    const t = Math.min(1, Math.max(0, ((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, Math.hypot(u - ax - t * ex, v - ay - t * ey));
    if (ay > v !== by > v && u < ax + ((v - ay) / (by - ay)) * ex) odd = !odd;
  }
  return odd ? d : -d;
}

/** Cuts a convex polygon of vertices where `f` changes sign; both halves keep its winding. */
export function cut(poly: V[], f: (q: V) => number): { yes: V[]; no: V[] } {
  const yes: V[] = [], no: V[] = [];
  const val = poly.map((q) => { const d = f(q); return Math.abs(d) < 0.002 ? 0 : d; });
  poly.forEach((a, i) => {
    const j = (i + 1) % poly.length, b = poly[j]!;
    const [fa, fb] = [val[i]!, val[j]!];
    if (fa >= 0) yes.push(a);
    if (fa <= 0) no.push(a);
    if (fa * fb < 0) {
      // the crossing itself, found on the edge: the paint's line bends between two stations
      let [lo, hi] = [0, 1];
      const on = (k: number): V => ({ p: [0, 1, 2].map((c) => a.p[c]! + (b.p[c]! - a.p[c]!) * k) as Vec3, u: a.u + (b.u - a.u) * k, v: a.v + (b.v - a.v) * k });
      for (let n = 0; n < 24; n++) { const k = (lo + hi) / 2; if (f(on(k)) * fa > 0) lo = k; else hi = k; }
      const m = on((lo + hi) / 2);
      yes.push(m);
      no.push(m);
    }
  });
  const real = (list: V[], sign: number) => (list.length >= 3 && val.some((d) => d * sign > 0) ? list : []);
  return { yes: real(yes, 1), no: real(no, -1) };
}

/** A triangle as four. */
function quarter(tri: V[]): V[][] {
  const [a, b, c] = tri as [V, V, V];
  const mid = (p: V, q: V): V => ({ p: [0, 1, 2].map((k) => (p.p[k]! + q.p[k]!) / 2) as Vec3, u: (p.u + q.u) / 2, v: (p.v + q.v) / 2 });
  const [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)];
  return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]];
}

/** Draws a convex polygon as a fan, on side s mirrored. */
export function fan(m: MeshBuilder, material: string, pts: readonly Vec3[], s: number): void {
  const at3 = (p: Vec3): Vec3 => [p[0], p[1], s * p[2]];
  for (let i = 1; i + 1 < pts.length; i++) {
    const [a, b, c] = [at3(pts[0]!), at3(pts[i]!), at3(pts[i + 1]!)];
    if (s > 0) m.tri(material, a, b, c);
    else m.tri(material, a, c, b);
  }
}

/**
 * The wall between half sections, both sides: `rings[k]` at station `xs[k]`, listed from the
 * crown outward and down, so it faces out; `flip` turns it inward (a lining).
 */
export function wall(t: Steam, material: string | ((i: number, k: number) => string), xs: readonly number[], rings: readonly Pt[][], flip = false): void {
  for (let k = 0; k + 1 < xs.length; k++) for (let i = 0; i + 1 < rings[k]!.length; i++) {
    const P = (kk: number, ii: number): Vec3 => [t.X(xs[kk]!), rings[kk]![ii]![1], rings[kk]![ii]![0]];
    const name = typeof material === "string" ? material : material(i, k);
    const q = [P(k, i), P(k + 1, i), P(k + 1, i + 1), P(k, i + 1)];
    for (const s of [-1, 1]) fan(t.m, name, flip ? [...q].reverse() : q, s);
  }
}

/** The painted part of the casing in (x, girth): behind the black wedge's swept line, its foot along the footplate. */
const PAINTED: Pt[] = [
  [3.86, 5.2], [3.86, 4.5], [3.7, 4.32], [3.3, 3.93], [2.8, 3.5], [2.35, 3.15], [1.95, 2.84], [1.7, 2.63], [1.53, 2.45], [1.43, 2.3], [1.395, 2.19], [1.4, 2.1], [1.45, 2.02], [1.54, 1.97], [1.68, 1.95],
  [2.6, 1.985], [3.6, 2.0], [4.3, 1.975], [4.9, 1.9], [5.1, 1.0], [15, 1.0], [15, 5.2],
];

/** The girth coordinate of a ring's points: the height on the flank, the length along the shoulder above it. */
function girths(r: readonly Pt[]): number[] {
  const g = r.map((p) => p[1]);
  for (let i = ARC - 1; i >= 0; i--) g[i] = g[i + 1]! + Math.hypot(r[i]![0] - r[i + 1]![0], r[i]![1] - r[i + 1]![1]);
  return g;
}

function casing(t: Steam, l: A4Livery): void {
  const m = t.m;
  // the line round the paint: finer in the blue
  const half = l.valance === "whole" ? 0.01 : 0.013;
  const rings = STATIONS.map(a4Ring), g = rings.map(girths);
  m.scope("streamlined casing", () => {
    for (let k = 0; k + 1 < STATIONS.length; k++) for (let i = 0; i + 1 < rings[k]!.length; i++) {
      const [x0, x1] = [STATIONS[k]!, STATIONS[k + 1]!];
      const P = (kk: number, ii: number): V => ({ p: [t.X(STATIONS[kk]!), rings[kk]![ii]![1], rings[kk]![ii]![0]], u: STATIONS[kk]!, v: g[kk]![ii]! });
      const [a, b, c, d] = [P(k, i), P(k + 1, i), P(k + 1, i + 1), P(k, i + 1)];
      for (const tri of [[a, b, c], [a, c, d]]) {
        const put = (name: string, q: V[]) => { if (q.length) for (const s of [-1, 1]) fan(m, name, q.map((v) => v.p), s); };
        if (x0 >= 5.2) {
          // behind the wedge: all paint, but the cab roof, whose front edge runs back in a vee
          if (i >= EAVE || x1 <= 10.95) put("paint", tri);
          else if (x0 >= WEDGE - 1e-9) put("roof", tri);
          else {
            const roof = cut(tri, (q) => q.u - (10.96 + (0.33 * Math.abs(q.p[2])) / rings[STATIONS.indexOf(WEDGE)]![EAVE]![0]));
            put("roof", roof.yes);
            put("paint", roof.no);
          }
          continue;
        }
        // round the paint's front corner the mesh is halved, so the line stays round
        const round = tri.some((q) => q.u > 1.3 && q.u < 1.9 && q.v > 1.85 && q.v < 2.6) && tri.every((q) => q.v < 3);
        for (const piece of round ? quarter(tri) : [tri]) {
        const body = cut(piece, (q) => inside(PAINTED, q.u, q.v) - half);
        const line = cut(body.no, (q) => inside(PAINTED, q.u, q.v) + half);
        put("paint", body.yes);
        put("line", line.yes);
        put("casing", line.no);
        }
      }
    }
    // the front edge between wedge and chin
    const edge: Vec3[] = [[t.X(0.6), 1.13, -0.63], [t.X(0.6), 1.13, 0.63], [t.X(0.6), 1.19, 0.66], [t.X(0.6), 1.25, 0.63], [t.X(0.6), 1.27, 0.62], [t.X(0.6), 1.27, -0.62], [t.X(0.6), 1.25, -0.63], [t.X(0.6), 1.19, -0.66]];
    m.facets("casing", edge.slice(1, -1).flatMap((p, k) => [edge[0]!, p, edge[k + 2]!]), [1, 0, 0]);
  });
  m.scope("chin", () => {
    const xs = CHIN.map(([x]) => x);
    const ring = (x: number): Pt[] => {
      const b = at(CHIN, x), w = Math.min(at(CREASE_Z, x), 0.8), y = at(A4_CREASE, x) - 0.002, r = Math.min(0.12, (y - b) * 0.4);
      return [[w, y], [w, b + r], [w - r * 0.35, b + r * 0.3], [w - Math.max(r, 0.03), b], [0, b]];
    };
    wall(t, "casing", xs, xs.map(ring));
    // closed behind
    const last = ring(1.2);
    const pts: Vec3[] = [[t.X(1.2), last[0]![1], 0], ...last.map(([z, y]): Vec3 => [t.X(1.2), y, z])];
    for (const s of [-1, 1]) m.facets("dark", pts.slice(1, -1).flatMap((p, k) => [pts[0]!, p, pts[k + 2]!]).map((p): Vec3 => [p[0], p[1], s * p[2]]), [-1, 0, 0]);
  });
}

// --- the valance: the aerofoil under the footplate's edge -------------------------------------

/** The rounded cheeks beside the wedge that carry the buffers: their foot. */
const CHEEK_FOOT: Tab = [[0.615, 1.03], [0.65, 0.93], [0.7, 0.87], [0.78, 0.82], [0.88, 0.78], [1.02, 0.75], [1.24, 0.73]];
const CHEEK_END = 1.15;
/** The whole valance's lower edge: low over the bogie, sweeping up behind the cylinders to run straight past the axles. */
export const A4_VALANCE: Tab = [[CHEEK_END, 0.735], [3.45, 0.735], [3.75, 0.755], [4.0, 0.8], [4.25, 0.88], [4.5, 0.975], [4.75, 1.055], [5.0, 1.1], [5.3, 1.12], [CAB1, 1.12]];
/** Cut away: an arched opening before the cylinder, the panel over it, then only a rim under the footplate. */
export const A4_VALANCE_CUT: Tab = [
  [CHEEK_END, 0.735], [CHEEK_END + 0.004, 1.2], [1.19, 1.34], [1.28, 1.43], [1.42, 1.48], [1.85, 1.54], [1.98, 1.51], [2.07, 1.42], [2.1, 1.28], [2.104, 0.735],
  [3.196, 0.735], [3.2, 1.1], [3.23, 1.35], [3.32, 1.54], [3.48, 1.66], [3.75, 1.73], [4.6, 1.8], [5.2, 1.81], [6, 1.8], [7.44, 1.735], [9.65, 1.6], [10.95, 1.46], [11.5, 1.36], [CAB0, 1.24], [12.7, 1.13], [CAB1, 1.12],
];

function valance(t: Steam, l: A4Livery): void {
  const m = t.m;
  const paint = l.valance === "whole" ? "paint" : "casing";
  m.scope("valance", () => {
    const front = [0.615, 0.65, 0.7, 0.78, 0.88, 1.02, CHEEK_END];
    const cheek = (x: number): Pt[] => {
      const yc = at(A4_CREASE, x), zc = at(CREASE_Z, x), b = at(CHEEK_FOOT, x);
      const zo = zc + Math.min(0.035, (zc - 0.7) * 0.25), h = yc - b;
      // the foot is rounded at the front and runs out into the valance's flat edge
      const k = (CHEEK_END - x) / (CHEEK_END - 0.615);
      return [[zc, yc], [zo, yc - (h * 0.14 * k + 0.04 * (1 - k))], [zo, b + h * 0.3], [zo - 0.02 * k, b + h * 0.1], [Math.max(0.745, zo - 0.09 * k), b], [0.74, b]];
    };
    wall(t, (i) => (i === 4 ? "black" : paint), front, front.map(cheek));
    const cap = (x: number, e: number) => {
      const r = cheek(x).map(([z, y]): Vec3 => [t.X(x), y, z]);
      const all: Vec3[] = [...r, [t.X(x), r[0]![1], 0.74]];
      for (const s of [-1, 1]) m.facets(e > 0 ? paint : "dark", all.slice(1, -1).flatMap((p, i) => [all[0]!, p, all[i + 2]!]).map((p): Vec3 => [p[0], p[1], s * p[2]]), [e, 0, 0]);
    };
    cap(0.615, 1);
    cap(CHEEK_END, -1);
    const low = l.valance === "whole" ? A4_VALANCE : A4_VALANCE_CUT;
    const xs = [...new Set([...low.map(([x]) => x), ...STATIONS.filter((x) => x > CHEEK_END && x <= 12.7)])].filter((x) => x <= 12.7).sort((a, b) => a - b);
    const outer = (x: number): Pt[] => {
      const yc = at(A4_CREASE, x), zc = at(CREASE_Z, x), zo = zc + Math.max(0.01, 0.035 - (x - CHEEK_END) * 0.05), b = Math.min(at(low, x), yc - 0.045);
      return [[zc, yc], [zo, yc - 0.04], [zo, b]];
    };
    wall(t, paint, xs, xs.map(outer));
    wall(t, "dark", xs, xs.map((x): Pt[] => { const [, a, b] = outer(x); return [[a![0] - 0.025, a![1]], [b![0] - 0.025, b![1]]]; }), true);
    wall(t, paint, xs, xs.map((x): Pt[] => { const b = outer(x)[2]!; return [b, [b[0] - 0.025, b[1]]]; }));
    const [, a, b] = outer(12.7), X = t.X(12.7);
    for (const s of [-1, 1]) m.facets(paint, ([[a![0], a![1]], [b![0], b![1]], [b![0] - 0.025, b![1]], [a![0], a![1]], [b![0] - 0.025, b![1]], [a![0] - 0.025, a![1]]] as Pt[]).map(([z, y]): Vec3 => [X, y, s * z]), [-1, 0, 0]);
  });
  m.scope("inside the casing", () => {
    // the boiler's and firebox's dark mass between the wheels, so nothing shows through over them
    t.box("dark", 1.25, 1.7, 0.8, 1.6, -0.46, 0.46);
    t.box("dark", 1.7, 10.8, 0.95, 2.45, -0.46, 0.46);
    t.box("dark", 10.8, 12.0, 0.7, 2.45, -0.62, 0.62);
    for (const s of [-1, 1]) t.sideBox("black", s, 10.86, 11.72, 0.72, 1.5, 0.6, 1.02);
    // the underside: from the footplate's edge up over the drivers' tops, one skin from the chin to the cab
    const xs = [CHEEK_END, ...STATIONS.filter((x) => x > CHEEK_END)];
    const under = (x: number): Pt[] => {
      const yc = at(A4_CREASE, x), high = x > 3.9 && x < 10.6 ? 2.09 : Math.min(2.09, x < 2 ? yc - 0.002 : yc + 0.03);
      return [[0, high], [x < 2 ? 0.8 : 0.9, high], [x < 2 ? 0.82 : 0.95, x < 2 ? yc - 0.001 : yc], [at(CREASE_Z, x), yc]];
    };
    wall(t, "dark", xs, xs.map(under), true);
  });
}

// --- fittings --------------------------------------------------------------------------------

/** Lettering on side s: `text` centred at source x, its foot at y, on the plane or skin whose half width is `z(x, y)`. */
export function sideText(t: Steam, material: string, s: number, text: string, x: number, y: number, h: number, z: (x: number, y: number) => number, o: { w?: number; gap?: number; stroke?: number } = {}): void {
  const w = o.w ?? h * 0.6, gap = o.gap ?? h * 0.24;
  const width = strokeWidth(text, w, gap);
  const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
  t.m.facets(material, strokeText(text, u0, y, h, w, gap, s < 0, o.stroke ?? h * 0.14).map(([u, v]): Vec3 => [u, v, s * z(t.xc - u, v)]), [0, 0, s]);
}

/** Lettering on the wedge front centred at z, its foot at y. */
function frontText(t: Steam, material: string, text: string, z: number, y: number, h: number, off: number, stroke = h * 0.14): void {
  const w = h * 0.6, gap = h * 0.24;
  const width = strokeWidth(text, w, gap);
  t.m.facets(material, strokeText(text, z + width / 2, y, h, w, gap, true, stroke).map(([u, v]): Vec3 => [t.X(frontX(v)) + off, v, u]), [1, 0.2, 0]);
}

/** A flat strip on both sides following the skin: from (xa, y) to (xb, y) points, `w` wide. */
export function sideStrip(t: Steam, material: string, s: number, pts: readonly Pt[], w: number, z: (x: number, y: number) => number, closed = false): void {
  const n = pts.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b] = [pts[i]!, pts[(i + 1) % n]!];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // lengthened by half a width at each end, so corners close
    const [dx, dy] = [((b[0] - a[0]) / L) * (w / 2), ((b[1] - a[1]) / L) * (w / 2)];
    const q: Pt[] = [[a[0] - dx - dy, a[1] - dy + dx], [a[0] - dx + dy, a[1] - dy - dx], [b[0] + dx + dy, b[1] + dy - dx], [b[0] + dx - dy, b[1] + dy + dx]];
    const P = q.map(([x, y]): Vec3 => [t.X(x), y, s * z(x, y)]);
    t.m.facets(material, [P[0]!, P[1]!, P[2]!, P[0]!, P[2]!, P[3]!], [0, 0, s]);
  }
}

/** A band round the casing at x, `half` wide each way, `off` proud. */
function girthBand(t: Steam, material: string, x: number, half: number, off: number): void {
  const full = (xx: number): Pt[] => {
    const r = a4Ring(xx), g = girths(r);
    const keep = r.filter((_, i) => inside(PAINTED, xx, g[i]!) > 0.02);
    return keep.map(([z, y], i): Pt => {
      const p = keep[Math.max(0, i - 1)]!, q = keep[Math.min(keep.length - 1, i + 1)]!;
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [i === 0 ? 0 : z - ((q[1] - p[1]) / L) * off, y + ((q[0] - p[0]) / L) * off];
    });
  };
  const [a, b] = [full(x - half), full(x + half)];
  const n = Math.min(a.length, b.length);
  wall(t, material, [x - half, x + half], [a.slice(0, n), b.slice(0, n)]);
}

function chimney(t: Steam): void {
  const m = t.m;
  // the plan: a round front, straight sides, drawn in toward the tail
  const half: Pt[] = [[2.28, 0.03], [2.3, 0.12], [2.36, 0.19], [2.46, 0.245], [2.6, 0.265], [2.95, 0.255], [3.25, 0.225], [3.5, 0.18], [3.68, 0.12], [3.74, 0.03]];
  const top: Tab = [[2.28, 3.985], [2.95, 3.98], [3.25, 3.945], [3.5, 3.88], [3.74, 3.79]];
  const plan = [...half, ...[...half].reverse().map(([x, z]): Pt => [x, -z])];
  const mid = 2.95;
  const skin = (x: number, z: number): number => {
    const r = a4Ring(x);
    for (let i = 0; i + 1 < r.length; i++) if (Math.abs(z) <= r[i + 1]![0] + 1e-9) { const [p, q] = [r[i]!, r[i + 1]!]; return p[1] + ((Math.abs(z) - p[0]) / Math.max(1e-9, q[0] - p[0])) * (q[1] - p[1]); }
    return 0;
  };
  // the foot flares onto the casing, the walls rise straight
  const layers = [
    plan.map(([x, z]): Vec3 => { const [xx, zz] = [mid + (x - mid) * 1.1, z * 1.55]; return [t.X(xx), skin(xx, zz) - 0.015, zz]; }),
    plan.map(([x, z]): Vec3 => [t.X(mid + (x - mid) * 1.02), Math.min(skin(x, z) + 0.12, at(top, x) - 0.02), z * 1.08]),
    plan.map(([x, z]): Vec3 => [t.X(x), at(top, x), z]),
  ];
  m.scope("chimney", () => {
    const n = plan.length;
    for (let k = 0; k + 1 < layers.length; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [a, b, c, d] = [layers[k]![i]!, layers[k]![j]!, layers[k + 1]![j]!, layers[k + 1]![i]!];
      const out: Vec3 = [(a[0] + b[0]) / 2 - t.X(mid), 0.05, (a[2] + b[2]) / 2 * 4];
      m.facets("casing", [a, b, c, a, c, d], out);
    }
    // the rim, and the mouths inside it
    const rim = layers[2]!, inner = plan.map(([x, z]): Vec3 => { const xx = mid + (x - mid) * 0.94; return [t.X(xx), at(top, x), z * 0.86]; });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      m.facets("casing", [rim[i]!, rim[j]!, inner[j]!, rim[i]!, inner[j]!, inner[i]!], [0, 1, 0]);
    }
    for (let i = 0; i + 1 < half.length; i++) {
      const [a, b] = [inner[i]!, inner[i + 1]!], [c, d] = [inner[n - 2 - i]!, inner[n - 1 - i]!];
      m.facets("dark", [a, b, c, a, c, d], [0, 1, 0]);
    }
    m.emit("smoke", [t.X(2.75), 3.98, 0], 0.22);
  });
  m.scope("chime whistle", () => {
    const x = 2.14, y = at(A4_TOP, x);
    t.cylY("brass", x, 0, y - 0.05, y + 0.2, 0.03, 6);
    t.cylY("brass", x, 0, y + 0.2, y + 0.46, 0.055, 8);
  });
}

function fittings(t: Steam, l: A4Livery): void {
  const m = t.m;
  chimney(t);
  m.scope("casing bands", () => {
    for (const x of [3.95, 5.4, 6.85, 8.2, 9.5]) {
      if (l.band === "lined") {
        girthBand(t, "line", x, 0.034, 0.005);
        girthBand(t, "seam", x, 0.02, 0.009);
      } else girthBand(t, "seam", x, 0.009, 0.005);
    }
  });
  m.scope("cod's-mouth joints", () => {
    // the casing opens like a mouth: the hinge of the lower door, the joint across the upper one, the panel's edges
    for (const [y, w, half] of [[1.74, 0.014, 0.7], [2.28, 0.01, 0.63], [3.17, 0.01, 0.64]] as const) {
      const q = (yy: number, z: number): Vec3 => [t.X(frontX(yy)) + 0.006, yy + 0.003, z];
      m.facets("joint", [q(y - w / 2, -half), q(y - w / 2, half), q(y + w / 2, half), q(y - w / 2, -half), q(y + w / 2, half), q(y + w / 2, -half)], [1, 0.5, 0]);
    }
    for (const s of [-1, 1]) for (const [ya, yb] of [[1.27, 1.45], [1.45, 1.6], [1.6, 1.735], [1.735, 1.9], [1.9, 2.06], [2.06, 2.235], [2.235, 2.455], [2.455, 2.64], [2.64, 2.825], [2.825, 3.01], [3.01, 3.17]] as const) {
      const z = (y: number) => s * (at(FLAT, frontX(y)) - 0.02);
      const q = (y: number, d: number): Vec3 => [t.X(frontX(y)) + 0.006, y + 0.003, z(y) + d];
      m.facets("joint", [q(ya, -0.006), q(ya, 0.006), q(yb, 0.006), q(ya, -0.006), q(yb, 0.006), q(yb, -0.006)], [1, 0.5, 0]);
    }
    for (const z of [-0.42, 0, 0.42]) t.box("steel", frontX(1.74) - 0.025, frontX(1.74) + 0.05, 1.725, 1.755, z - 0.06, z + 0.06);
  });
  m.scope("handrails", () => {
    const pts: Pt[] = [[1.78, 2.62], [1.98, 2.9], [2.25, 3.06], [2.6, 3.14], [4, 3.14], [6, 3.13], [8.2, 3.11], [10.3, 3.08], [11.2, 3.05]];
    const P = ([x, y]: Pt, s: number): Vec3 => [t.X(x), y, s * (sideZ(x, y) + 0.06)];
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < pts.length; i++) m.rod("steel", P(pts[i]!, s), P(pts[i + 1]!, s), 0.018, 5, i === 0 || i + 2 === pts.length);
      for (const x of [2.0, 3.2, 4.7, 6.1, 7.5, 8.85, 10.2, 11.1]) {
        const y = at(pts, x), z = sideZ(x, y);
        m.rod("steel", [t.X(x), y, s * (z - 0.01)], [t.X(x), y, s * (z + 0.06)], 0.011, 4, false);
      }
      m.rod("steel", [t.X(1.78), 2.62, s * (sideZ(1.78, 2.62) - 0.02)], P(pts[0]!, s), 0.02, 6);
    }
  });
  m.scope("ejector pipe", () => {
    // on the driver's side only, its horn ahead of the nameplate
    const y = 2.93, pts = [2.75, 4, 6, 8.2, 10.3, 11.35];
    const P = (x: number): Vec3 => [t.X(x), y, -(sideZ(x, y) + 0.055)];
    for (let i = 0; i + 1 < pts.length; i++) m.rod("paint", P(pts[i]!), P(pts[i + 1]!), 0.045, 6, i === 0 || i + 2 === pts.length);
    m.rod("brass", P(2.55), P(2.75), 0.05, 8);
    m.rod("brass", P(2.51), P(2.56), 0.075, 10);
  });
  m.scope("nameplate", () => {
    const [x0, x1, y0, y1] = [2.72, 3.86, 2.5, 2.74];
    for (const s of [-1, 1]) {
      // flat, standing just proud of the flank
      const z0 = Math.max(sideZ(x0, y0), sideZ(x0, y1)) + 0.03, z1 = Math.max(sideZ(x1, y0), sideZ(x1, y1)) + 0.03;
      const z = (x: number) => z0 + ((x - x0) / (x1 - x0)) * (z1 - z0);
      const plate = (d: number, off: number): Vec3[] => ([[x0 + d, y0 + d], [x1 - d, y0 + d], [x1 - d, y1 - d], [x0 + d, y1 - d]] as Pt[]).map(([x, y]) => [t.X(x), y, s * (z(x) + off)]);
      m.slab("brass", plate(0, 0), [0, 0, -s * 0.045]);
      const p = plate(0.02, 0.004);
      m.facets("black", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 0, s]);
      sideText(t, "brass", s, l.name, (x0 + x1) / 2, 2.555, 0.13, (x) => z(x) + 0.008, { gap: 0.05, stroke: 0.02 });
      // the record plaque on the flank
      const c: Pt = [7.45, 2.45];
      const oval = (k: number, off: number): Vec3[] => Array.from({ length: 12 }, (_, i): Vec3 => {
        const [x, y] = [c[0] + 0.13 * k * Math.cos((i * Math.PI) / 6), c[1] + 0.18 * k * Math.sin((i * Math.PI) / 6)];
        return [t.X(x), y, s * (sideZ(7.45, 2.45) + off)];
      });
      m.slab("brass", oval(1, 0.02), [0, 0, -s * 0.03]);
      const q = oval(0.8, 0.024);
      m.facets(l.valance === "whole" ? "plateText" : "black", q.slice(1, -1).flatMap((p2, i) => [q[0]!, p2, q[i + 2]!]), [0, 0, s]);
    }
  });
  m.scope("front number", () => {
    if (l.valance === "whole") {
      // painted across the lower door, shaded in red
      frontText(t, "shade", "4468", -0.212, 1.338, 0.17, 0.006, 0.032);
      frontText(t, "figures", "4468", -0.2, 1.35, 0.17, 0.011, 0.028);
      frontText(t, "shade", "N", 0.328, 1.338, 0.17, 0.006, 0.032);
      frontText(t, "figures", "N", 0.34, 1.35, 0.17, 0.011, 0.028);
      frontText(t, "figures", "o", 0.23, 1.44, 0.1, 0.011, 0.02);
      frontText(t, "lampWhite", "CLASS", 0.36, 1.2, 0.055, 0.008);
      frontText(t, "lampWhite", "A4", -0.36, 1.2, 0.055, 0.008);
    } else {
      // the smokebox number plate high on the wedge, the shed plate, the class
      const h0 = 2.78, h1 = 2.96;
      const [xa, xb] = [frontX(h0) - 0.05, frontX(h1) - 0.05];
      const lean = (y: number) => xa + ((y - h0) / (h1 - h0)) * (xb - xa);
      m.slab("black", ([[-0.3, h0], [0.3, h0], [0.3, h1], [-0.3, h1]] as Pt[]).map(([z, y]): Vec3 => [t.X(lean(y)), y, z]), [-0.06, -0.05, 0]);
      const w = 0.075, gap = 0.03, width = strokeWidth(l.number, w, gap);
      m.facets("lampWhite", strokeText(l.number, width / 2, h0 + 0.03, 0.12, w, gap, true, 0.022).map(([u, v]): Vec3 => [t.X(lean(v)) + 0.006, v, u]), [1, 0.5, 0]);
      const y = 2.02, oval = (k: number, off: number): Vec3[] => Array.from({ length: 10 }, (_, i): Vec3 => {
        const [z, yy] = [0.1 * k * Math.cos((i * Math.PI) / 5), y + 0.06 * k * Math.sin((i * Math.PI) / 5)];
        return [t.X(frontX(yy)) + off, yy, z];
      });
      for (const [name, k, off] of [["lampWhite", 1, 0.01], ["black", 0.78, 0.014]] as const) { const q = oval(k, off); m.facets(name, q.slice(1, -1).flatMap((p, i) => [q[0]!, p, q[i + 2]!]), [1, 0.6, 0]); }
      frontText(t, "lampWhite", "A4", 0.4, 1.4, 0.06, 0.008);
    }
  });
  m.scope("lamp irons", () => {
    t.box("steel", frontX(1.52) - 0.06, frontX(1.52) + 0.02, 1.52, 1.55, -0.03, 0.03);
    t.box("steel", frontX(1.52) - 0.06, frontX(1.52) - 0.04, 1.52, 1.68, -0.03, 0.03);
    t.box("steel", frontX(3.06) - 0.05, frontX(3.06) - 0.03, 3.03, 3.2, -0.03, 0.03);
    t.box("steel", frontX(3.06) - 0.05, frontX(3.06) + 0.03, 3.03, 3.06, -0.03, 0.03);
  });
  m.scope("lamps", () => {
    // the express headcode: a white lamp over each buffer, on the cheeks
    for (const s of [-1, 1]) {
      const [x, z] = [0.84, s * 0.99], y = 1.47;
      t.cylY("lampWhite", x, z, y, y + 0.2, 0.075, 8);
      t.cylY("lampWhite", x, z, y + 0.2, y + 0.29, 0.045, 8);
      for (const d of [-0.05, 0.05]) m.rod("steel", [t.X(x), y + 0.27, z + d], [t.X(x), y + 0.37, z + d * 0.6], 0.008, 4, false);
      m.rod("steel", [t.X(x), y + 0.37, z - 0.035], [t.X(x), y + 0.37, z + 0.035], 0.008, 4);
      t.cylX("black", x - 0.1, x, z, y + 0.11, 0.055, 8);
      const lens = ngon(8, 0.045, 0, z, y + 0.11);
      m.sweep("lampHead", "x", lens, t.X(x - 0.1) - 0.01, lens, t.X(x - 0.1) + 0.006);
    }
  });
}

function drawGear(t: Steam, l: A4Livery): void {
  const m = t.m;
  m.scope("buffers", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.8635;
      t.cylX(l.valance === "whole" ? "paint" : "casing", 0.3, 0.8, z, BUFFER_Y, 0.09, 10);
      t.cylX("steel", 0.05, 0.32, z, BUFFER_Y, 0.065, 10);
      t.cylX("steel", 0, 0.05, z, BUFFER_Y, 0.215, 18);
    }
  });
  m.scope("coupling", () => {
    // the hook out of the chin and the screw coupling hanging from it
    t.box("steel", 0.36, 0.64, 1.02, 1.1, -0.03, 0.03);
    t.box("steel", 0.34, 0.42, 1.08, 1.17, -0.03, 0.03);
    for (const z of [-0.06, 0.06]) m.rod("steel", [t.X(0.42), 1.05, z], [t.X(0.46), 0.72, z], 0.016, 5);
    m.rod("steel", [t.X(0.46), 0.72, -0.09], [t.X(0.46), 0.72, 0.09], 0.028, 6);
    for (const z of [-0.045, 0.045]) m.rod("steel", [t.X(0.46), 0.72, z], [t.X(0.49), 0.42, z], 0.014, 5);
    m.rod("steel", [t.X(0.49), 0.42, -0.06], [t.X(0.49), 0.42, 0.06], 0.02, 6);
  });
  m.scope("vacuum pipe", () => {
    const hose: Vec3[] = [[t.X(0.68), 0.9, 0.42], [t.X(0.5), 0.94, 0.42], [t.X(0.44), 0.82, 0.43], [t.X(0.47), 0.6, 0.42], [t.X(0.62), 0.48, 0.38]];
    for (let i = 0; i + 1 < hose.length; i++) m.rod("rubber", hose[i]!, hose[i + 1]!, 0.036, 7);
  });
  m.scope("drag beam", () => {
    t.box("black", 0.78, 1.3, 0.5, 0.76, -0.62, 0.62);
    t.box("black", 0.7, 0.78, 0.44, 0.7, -0.24, 0.24);
    // the guard irons ahead of the bogie wheels
    for (const s of [-1, 1]) {
      t.sideBox("steel", s, 1.0, 1.04, 0.32, 0.76, 0.7, 0.8);
      m.slab("steel", [[t.X(1.0), 0.34, s * 0.7], [t.X(1.0), 0.34, s * 0.8], [t.X(1.1), 0.09, s * 0.8], [t.X(1.1), 0.09, s * 0.7]], [-0.03, 0, 0]);
    }
  });
}

function cabFittings(t: Steam, l: A4Livery): void {
  const m = t.m;
  m.scope("cab windows", () => {
    for (const s of [-1, 1]) {
      // two lights in wooden frames, the rear one the sliding one
      for (const [x0, x1] of [[12.36, 12.86], [12.92, 13.44]] as const) {
        t.sideBox("wood", s, x0 - 0.035, x1 + 0.035, 2.58, 3.3, CAB_HALF - 0.01, CAB_HALF + 0.007);
        t.sideBox("glass", s, x0, x1, 2.615, 3.265, CAB_HALF - 0.005, CAB_HALF + 0.013);
      }
      // the wedge window between the casing and the cab side
      const [a, b] = [a4Ring(WEDGE), a4Ring(CAB0)];
      const P = (u: number, v: number, off: number): Vec3 => {
        const lo = a[SILL]!.map((c, k) => c + (b[SILL]![k]! - c) * u), hi = a[EAVE]!.map((c, k) => c + (b[EAVE]![k]! - c) * u);
        return [t.X(WEDGE + (CAB0 - WEDGE) * u) + off * 0.45, lo[1]! + (hi[1]! - lo[1]!) * v, s * (lo[0]! + (hi[0]! - lo[0]!) * v + off)];
      };
      const pane = (d: number, off: number) => [P(0.27 + d * 0.8, 0.05 + d, off), P(0.96 - d, 0.05 + d, off), P(0.96 - d, 0.95 - d, off), P(0.17 + d * 1.2, 0.95 - d, off)];
      const [o, g] = [pane(0, 0.026), pane(0.07, 0.026)];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        m.facets(l.valance === "whole" ? "line" : "black", [o[i]!, o[j]!, g[j]!, o[i]!, g[j]!, g[i]!], [0.5, 0.2, s]);
      }
      m.facets("glass", [g[0]!, g[1]!, g[2]!, g[0]!, g[2]!, g[3]!], [0.5, 0.2, s]);
    }
  });
  m.scope("cab numbers", () => {
    for (const s of [-1, 1]) {
      const x = 12.95;
      if (l.valance === "whole") {
        sideText(t, "shade", s, l.number, x - s * 0.018, 2.1, 0.31, () => CAB_HALF + 0.005, { stroke: 0.052 });
        sideText(t, "figures", s, l.number, x, 2.115, 0.31, () => CAB_HALF + 0.01, { stroke: 0.048 });
      } else {
        sideText(t, "figures", s, l.number, x, 2.02, 0.26, () => CAB_HALF + 0.008, { stroke: 0.04 });
        // the lined panel, its foot following the footplate
        sideStrip(t, "line", s, [[12.36, 2.42], [13.5, 2.42], [13.5, 1.36], [13.05, 1.34], [12.72, 1.4], [12.36, 1.47]], 0.018, () => CAB_HALF + 0.006, true);
      }
      t.sideBox("brass", s, x - 0.09, x + 0.09, 1.72, 1.8, CAB_HALF - 0.005, CAB_HALF + 0.012);
    }
  });
  m.scope("cab roof", () => {
    // past the cab's end over the tender's front, with its rim and two ventilators
    const sec = cab(CAB1).slice(0, EAVE + 1);
    const outer = sec.map(([w, y]): Pt => [w, y]), xs = [CAB1, CAB1 + 0.2];
    wall(t, "roof", xs, [outer, outer.map(([w, y]): Pt => [w * 0.985, y - 0.01])]);
    const under = outer.map(([w, y]): Pt => [w * 0.98, y - 0.05]);
    wall(t, "dark", [13.2, CAB1 + 0.2], [under, under], true);
    // the eaves, closed below
    for (const s of [-1, 1]) {
      const [e, u] = [outer[EAVE]!, under[EAVE]!];
      const q = ([[CAB1, e[1], e[0]], [CAB1 + 0.2, e[1] - 0.01, e[0] * 0.985], [CAB1 + 0.2, u[1], u[0]], [CAB1, u[1], u[0]]] as Vec3[]).map(([a, b, c]): Vec3 => [t.X(a), b, s * c]);
      m.facets("roof", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -1, s]);
    }
    for (let i = 0; i < EAVE; i++) for (const s of [-1, 1]) {
      const q = [outer[i]!, outer[i + 1]!, under[i + 1]!, under[i]!].map(([w, y], j): Vec3 => [t.X(CAB1 + 0.2), j < 2 ? y - 0.01 : y, s * w * (j < 2 ? 0.985 : 1)]);
      m.facets("roof", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [-1, 0, 0]);
    }
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 12.55, 13.05, 3.72, 3.84, 0.42, 0.74);
      m.rod("roof", [t.X(CAB0), EAVE_Y, s * (CAB_HALF + 0.012)], [t.X(CAB1 + 0.2), EAVE_Y - 0.01, s * (CAB_HALF - 0.005)], 0.018, 6);
    }
  });
  m.scope("footplate", () => {
    // the open back of the cab: its floor, the backhead, the lining of the sides
    const x = 13.2;
    const ring = cab(CAB1);
    const pts = ring.map(([w, y]): Vec3 => [t.X(x), y, w - 0.03]);
    pts.push([t.X(x), 1.175, 0]);
    for (const s of [-1, 1]) m.facets("dark", pts.slice(1, -1).flatMap((p, i) => [pts[0]!, p, pts[i + 2]!]).map((p): Vec3 => [p[0], p[1], s * p[2]]), [-1, 0, 0]);
    wall(t, "black", [x, CAB1], [0, 1].map(() => ring.slice(EAVE).map(([w, y]): Pt => [w - 0.03, y])), true);
    t.box("black", x, CAB1 - 0.004, 1.13, 1.3, -1.35, 1.35);
    for (const s of [-1, 1]) {
      m.facets("paint", ring.slice(EAVE, -1).flatMap(([w, y], i) => {
        const [w1, y1] = ring[EAVE + i + 1]!, X = t.X(CAB1);
        return [[X, y, s * w], [X, y1, s * w1], [X, y1, s * (w1 - 0.03)], [X, y, s * w], [X, y1, s * (w1 - 0.03)], [X, y, s * (w - 0.03)]] as Vec3[];
      }), [-1, 0, 0]);
      m.rod("steel", [t.X(CAB1 + 0.03), 1.45, s * (CAB_HALF - 0.02)], [t.X(CAB1 + 0.03), 2.75, s * (CAB_HALF - 0.02)], 0.015, 6);
    }
    t.cylX("black", x + 0.1, x, 0, 2.25, 0.78, 16);
    t.box("steel", x + 0.1, x + 0.14, 1.75, 2.05, -0.24, 0.24);
    for (const [gz, gy] of [[-0.3, 2.75], [0.02, 2.85], [0.3, 2.75]] as const) t.cylX("brass", x + 0.1, x + 0.13, gz, gy, 0.08, 8);
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 13.12, 13.62, 0.42, 1.17, 1.12, 1.15);
      for (const y of [0.42, 0.78]) t.sideBox("black", s, 13.12, 13.62, y, y + 0.035, 1.12, 1.34);
      t.cylZ("brass", 12.95, 0.72, ...(s > 0 ? [0.98, 1.16] : [-1.16, -0.98]) as [number, number], 0.1, 8);
    }
  });
}

function engine(l: A4Livery): LocoSpec {
  const wheels = [
    ...A4_AXLES.lead.map((x) => ({ x, d: LEAD_D, spokes: 10 })),
    ...A4_AXLES.coupled.map((x) => ({ x, d: DRIVER_D, spokes: 20 })),
    { x: A4_AXLES.trail, d: TRAIL_D, spokes: 10, outsideBoxes: true },
  ];
  return {
    title: "LNER A4",
    palette: palette(l),
    heads: [0, END],
    beams: { front: false, y0: 0.78, y1: 1.12, length: [0.62, 0.2], half: 1.1 },
    frame: { x0: 1.3, x1: 13.6, top: 1.1 },
    bogies: [{ x0: A4_AXLES.trail - 0.72, x1: A4_AXLES.trail + 0.72, y: 0.62 }],
    gear: {
      wheels,
      // the outside cylinders (18 1/2 x 26 in) lie over the bogie; every rod drives the middle axle
      engines: [{ coupled: [2, 3, 4], main: 3, cylinder: { x0: 2.14, x1: 3.12, y: 1.05, r: 0.265 }, crank: 0.33, phase: 0.3, valveGear: true }],
      cylinderZ: 1.0, reference: 3, wheelMaterial: "wheel", leanWheels: true, cylinderMat: "black", cylinderCoverMat: "cover",
    },
    extras: (t) => {
      casing(t, l);
      valance(t, l);
      fittings(t, l);
      drawGear(t, l);
      cabFittings(t, l);
    },
  };
}

// --- the tender: eight wheels in one rigid frame ------------------------------------------------

const T_END = 7.65;
/** 5 ft 3 in, 5 ft 3 in and 5 ft 6 in apart, 4 ft 2 in wheels. */
export const A4_TENDER_AXLES = [1.33, 2.93, 4.53, 6.207] as const;
const T_D = 1.27;
const T0 = 0.42, T1 = 7.08;
const T_FOOT = 1.17;
const T_HALF = 1.345;
/** The body's half section: flat sides, the top rolled in to the coal space. */
const T_SEC: Pt[] = [[T_HALF, T_FOOT], [T_HALF, 3.28], [1.325, 3.38], [1.26, 3.47], [1.15, 3.54], [0.98, 3.59]];

function tenderBody(t: Steam, l: A4Livery): void {
  const m = t.m;
  const down = [...T_SEC].reverse();
  m.scope("tender body", () => {
    // the rolled top is painted with the sides in blue, black in green
    wall(t, (i) => (i < 4 && !l.corridor ? "paint" : i < 4 ? "roof" : "paint"), [T0, T1], [down, down]);
    // the front: the sheets reach on toward the cab, lower, round the opening for the crew
    const fore = (x: number): Pt[] => [[T_HALF, Math.min(2.98, 2.72 + (x - 0.2) * 1.2)], [T_HALF, T_FOOT]];
    wall(t, "paint", [0.16, 0.24, T0], [[[T_HALF, 2.55], [T_HALF, T_FOOT]], fore(0.24), fore(T0)]);
    wall(t, "dark", [0.16, 0.24, T0], [[[T_HALF - 0.03, 2.55], [T_HALF - 0.03, T_FOOT]], fore(0.24), fore(T0)].map((r) => (r as Pt[]).map(([, y]): Pt => [T_HALF - 0.03, y])), true);
    for (const s of [-1, 1]) {
      // the sheet's edges round the opening
      const rim: Pt[] = [[T0, T_FOOT], [0.16, T_FOOT], [0.16, 2.55], [0.24, fore(0.24)[0]![1]], [T0, fore(T0)[0]![1]]];
      for (let i = 0; i + 1 < rim.length; i++) {
        const [[xa, ya], [xb, yb]] = [rim[i]!, rim[i + 1]!];
        const q = ([[xa, ya, 0], [xb, yb, 0], [xb, yb, 0.03], [xa, ya, 0.03]] as Vec3[]).map(([x, y, d]): Vec3 => [t.X(x), y, s * (T_HALF - d)]);
        m.facets("paint", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], i === 0 ? [0, -1, 0] : [1, i > 1 ? 1 : 0, 0]);
      }
    }
    // the ends, the deck behind the coal, the floor plate
    const end = (x: number, e: number, name: string) => {
      const pts: Vec3[] = [[t.X(x), T_FOOT, 0], ...T_SEC.map(([w, y]): Vec3 => [t.X(x), y, w]), [t.X(x), 3.6, 0]];
      for (const s of [-1, 1]) m.facets(name, pts.slice(1, -1).flatMap((p, i) => [pts[0]!, p, pts[i + 2]!]).map((p): Vec3 => [p[0], p[1], s * p[2]]), [e, 0, 0]);
    };
    // its floor
    m.facets("black", ([[T0, -1], [T1, -1], [T1, 1], [T0, -1], [T1, 1], [T0, 1]] as Pt[]).map(([x, k]): Vec3 => [t.X(x), T_FOOT, k * T_HALF]), [0, -1, 0]);
    end(T0, 1, "black");
    end(T1, -1, "paint");
    wall(t, "roof", [T0, T1], [[[0, 3.6], [0.98, 3.59]], [[0, 3.6], [0.98, 3.59]]]);
  });
  m.scope("coal", () => {
    // a rough heap: heights from a fixed pattern
    const [x0, x1, n, k] = [0.75, 4.75, 13, 6];
    const h = (i: number, j: number): number => {
      if (i === 0 || i === n || j === 0 || j === k) return 3.6;
      const edge = Math.min(1, i / 2, (n - i) / 3) * Math.min(1, j / 1.5, (k - j) / 1.5);
      return Math.min(3.92, 3.6 + edge * (0.24 + 0.1 * Math.sin(i * 12.9 + j * 7.3)));
    };
    const P = (i: number, j: number): Vec3 => [t.X(x0 + ((x1 - x0) * i) / n), h(i, j), -0.93 + (1.86 * j) / k];
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.facets("coal", (i + j) % 2 ? [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j), P(i + 1, j + 1), P(i, j + 1)] : [P(i, j), P(i + 1, j), P(i, j + 1), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [0, 1, 0]);
  });
  m.scope("coal bulkheads", () => {
    // the arched plate behind the coal, the water dome and filler
    for (const [x, top] of [[4.8, 3.9], [T0 + 0.1, 3.84]] as const) {
      const arch: Vec3[] = [[-0.98, 3.58], [-0.75, 3.58 + (top - 3.58) * 0.6], [-0.4, 3.58 + (top - 3.58) * 0.92], [0, top], [0.4, 3.58 + (top - 3.58) * 0.92], [0.75, 3.58 + (top - 3.58) * 0.6], [0.98, 3.58]].map(([z, y]): Vec3 => [t.X(x), y!, z!]);
      m.slab("black", arch, [-0.05, 0, 0]);
    }
    t.cylY("black", 5.7, 0, 3.58, 3.72, 0.42, 14);
    t.cylY("black", 6.5, 0.45, 3.58, 3.68, 0.2, 10);
  });
}

function tenderRear(t: Steam, l: A4Livery): void {
  const m = t.m;
  m.scope("rear draw gear", () => {
    t.box("red", T1 - 0.02, T1 + 0.1, 0.8, 1.2, -1.24, 1.24);
    for (const s of [-1, 1]) {
      t.cylX("red", T1 + 0.08, T1 + 0.34, s * 0.8635, BUFFER_Y, 0.1, 10);
      t.cylX("steel", T1 + 0.34, T_END - 0.05, s * 0.8635, BUFFER_Y, 0.065, 10);
      t.cylX("steel", T_END - 0.05, T_END, s * 0.8635, BUFFER_Y, 0.215, 18);
    }
    t.box("steel", T1 + 0.1, T1 + 0.36, 1.0, 1.1, -0.04, 0.04);
    t.box("steel", T1 + 0.26, T1 + 0.34, 0.72, 1.02, -0.05, 0.05);
    const hose: Vec3[] = [[t.X(T1 + 0.06), 0.95, 0.42], [t.X(T1 + 0.26), 0.95, 0.42], [t.X(T1 + 0.3), 0.65, 0.4], [t.X(T1 + 0.2), 0.45, 0.34]];
    for (let i = 0; i + 1 < hose.length; i++) m.rod("rubber", hose[i]!, hose[i + 1]!, 0.034, 6);
  });
  if (l.corridor) m.scope("corridor", () => {
    // the vestibule on the tender's end: black sides, the steel faceplate, the dark way through
    const arch = (h: number, y0: number, y1: number, c: number): Pt[] => [[-h, y0], [h, y0], [h, y1 - c], [h - c * 0.35, y1 - c * 0.3], [h - c, y1], [-h + c, y1], [-h + c * 0.35, y1 - c * 0.3], [-h, y1 - c]];
    t.section("rubber", T1 - 0.02, T1 + 0.4, arch(0.5, 1.25, 3.55, 0.14));
    t.section("faceplate", T1 + 0.4, T1 + 0.45, arch(0.56, 1.08, 3.58, 0.16));
    for (const s of [-1, 1]) t.sideBox("faceplate", s, T1 + 0.4, T1 + 0.45, 0.92, 1.08, 0.34, 0.56);
    const way = arch(0.42, 1.34, 3.42, 0.12).map(([z, y]): Vec3 => [t.X(T1 + 0.45) - 0.006, y, z]);
    m.facets("dark", way.slice(1, -1).flatMap((p, i) => [way[0]!, p, way[i + 2]!]), [-1, 0, 0]);
    // the corridor's round window on the tender's right
    const pane = (r: number, off: number) => { const q = ngon(14, r, 0, 0.98, 3.06).map(([z, y]): Vec3 => [t.X(T1) - off, y, z]); return q.slice(1, -1).flatMap((p, i) => [q[0]!, p, q[i + 2]!]); };
    m.facets("steel", pane(0.2, 0.006), [-1, 0, 0]);
    m.facets("glass", pane(0.165, 0.011), [-1, 0, 0]);
  });
  m.scope("rear handrails and steps", () => {
    for (const s of [-1, 1]) {
      const z = s * 1.22;
      m.rod("steel", [t.X(T1 + 0.06), 1.4, z], [t.X(T1 + 0.06), 2.75, z], 0.016, 6);
      for (const y of [1.42, 2.73]) m.rod("steel", [t.X(T1 - 0.01), y, z], [t.X(T1 + 0.06), y, z], 0.012, 4, false);
      for (const y of [1.6, 2.15, 2.7]) t.sideBox("black", s, T1 - 0.01, T1 + 0.13, y, y + 0.025, 0.66, 0.94);
    }
    if (!l.corridor) {
      for (const z of [-0.3, 0.3]) t.box("steel", T1 + 0.02, T1 + 0.05, 1.35, 3.4, z - 0.015, z + 0.015);
      for (let i = 0; i < 6; i++) t.box("steel", T1 + 0.022, T1 + 0.048, 1.5 + i * 0.34, 1.53 + i * 0.34, -0.3, 0.3);
    }
  });
  m.scope("tail lamp", () => {
    // on the bracket over the left buffer
    t.box("black", T1 - 0.01, T1 + 0.2, 1.22, 1.25, -1.05, -0.8);
    t.box("lampWhite", T1 + 0.03, T1 + 0.17, 1.25, 1.45, -1.0, -0.86);
    const lens = ngon(8, 0.05, 0, -0.93, 1.36);
    m.sweep("lampHead", "x", lens, t.X(T1 + 0.17) - 0.006, lens, t.X(T1 + 0.17) + 0.01);
  });
}

function tenderSides(t: Steam, l: A4Livery): void {
  const m = t.m;
  m.scope("tender lettering", () => {
    for (const s of [-1, 1]) {
      if (!l.corridor) {
        // L N E R spaced over the side, reading forward on neither: front to back on the left, back to front on the right
        "LNER".split("").forEach((c, i) => {
          const f = 0.21 + i * 0.172;
          const x = s > 0 ? T1 - f * (T1 - T0) : T0 + f * (T1 - T0);
          sideText(t, "shade", s, c, x - s * 0.018, 2.085, 0.33, () => T_HALF + 0.004, { stroke: 0.054 });
          sideText(t, "figures", s, c, x, 2.1, 0.33, () => T_HALF + 0.009, { stroke: 0.05 });
        });
        continue;
      }
      // two orange lines round the panel, black between
      const box = (d: number): Pt[] => [[T0 + 0.22 + d, 1.4 + d], [T1 - 0.2 - d, 1.4 + d], [T1 - 0.2 - d, 3.1 - d], [T0 + 0.22 + d, 3.1 - d]];
      sideStrip(t, "black", s, box(0.03), 0.045, () => T_HALF + 0.004, true);
      for (const d of [0, 0.06]) sideStrip(t, "line", s, box(d), 0.014, () => T_HALF + 0.008, true);
      // the British Railways crest: a roundel with the lion over the crown, the name on bars
      const c: Pt = [(T0 + T1) / 2, 2.28];
      const disc = (name: string, r: number, off: number, dx = 0, dy = 0) => {
        const q = Array.from({ length: 14 }, (_, i): Vec3 => [t.X(c[0] + dx + r * Math.cos((i * Math.PI) / 7)), c[1] + dy + r * 1.12 * Math.sin((i * Math.PI) / 7), s * (T_HALF + off)]);
        m.facets(name, q.slice(1, -1).flatMap((p, i) => [q[0]!, p, q[i + 2]!]), [0, 0, s]);
      };
      const bar = (name: string, a: number, b: number, h: number, off: number) => t.m.facets(name, ([[a, -h], [b, -h], [b, h], [a, -h], [b, h], [a, h]] as Pt[]).map(([x, y]): Vec3 => [t.X(c[0] + x), c[1] + y, s * (T_HALF + off)]), [0, 0, s]);
      bar("figures", -0.42, 0.42, 0.06, 0.004);
      bar("black", -0.4, 0.4, 0.042, 0.007);
      disc("figures", 0.2, 0.01);
      disc("black", 0.178, 0.013);
      disc("red", 0.09, 0.016, s * 0.03, 0.05);
      bar("brass", -0.09, 0.09, 0.02, 0.022);
      m.facets("brass", ([[-0.1, -0.12], [0.1, -0.12], [0.12, -0.03], [-0.1, -0.12], [0.12, -0.03], [-0.12, -0.03]] as Pt[]).map(([x, y]): Vec3 => [t.X(c[0] + x), c[1] + y, s * (T_HALF + 0.019)]), [0, 0, s]);
    }
  });
  m.scope("tender front rails", () => {
    for (const s of [-1, 1]) m.rod("steel", [t.X(0.12), 1.4, s * (T_HALF - 0.01)], [t.X(0.12), 2.5, s * (T_HALF - 0.01)], 0.015, 6);
  });
  m.scope("tender frames", () => {
    // the outside frame: a deep solebar, the horn guides round each axle box, their ties
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 0.16, T1, 0.98, T_FOOT + 0.004, 0.98, 1.2);
      for (const x of A4_TENDER_AXLES) {
        for (const d of [-0.27, 0.21]) t.sideBox("black", s, x + d, x + d + 0.06, 0.36, 1.0, 0.985, 1.02);
        t.sideBox("black", s, x - 0.27, x + 0.27, 0.33, 0.37, 0.98, 1.025);
      }
      for (let i = 0; i < 3; i++) t.sideBox("black", s, A4_TENDER_AXLES[i]! + 0.27, A4_TENDER_AXLES[i + 1]! - 0.27, 0.75, 1.0, 0.985, 1.005);
      for (const x of [0.42, T1 - 0.24]) {
        t.sideBox("black", s, x - 0.02, x + 0.2, 0.42, 1.0, 1.1, 1.13);
        t.sideBox("black", s, x - 0.02, x + 0.2, 0.4, 0.435, 1.1, 1.32);
      }
    }
    t.box("dark", 0.3, T1 - 0.05, 0.75, 1.165, -0.57, 0.57);
  });
}

function tender(l: A4Livery): LocoSpec {
  return {
    title: "LNER A4 tender",
    palette: palette(l),
    heads: [0, T_END],
    beams: { rear: false, y0: 0.78, y1: 1.12, length: [0.2, 0.57], half: 1.1 },
    frame: { x0: 0.2, x1: T1, top: 1.15 },
    gear: { wheels: A4_TENDER_AXLES.map((x) => ({ x, d: T_D, spokes: 12, outsideBoxes: true })), engines: [], cylinderZ: 1.0, reference: 0, wheelMaterial: "wheel" },
    extras: (t) => {
      tenderBody(t, l);
      tenderRear(t, l);
      tenderSides(t, l);
    },
  };
}

/** The A4's engine or tender spec, by the `unit` and `livery` parameters' values. */
export function a4Spec(unit: string, livery: string): LocoSpec {
  const l = A4_LIVERIES[livery] ?? A4_LIVERIES.garterBlue!;
  return unit === "tender" ? tender(l) : engine(l);
}

// --- the distant model --------------------------------------------------------------------------

/** The casing from afar: [x, half width and height of the top, of the shoulder, of the footplate's edge]. */
const FAR: ReadonlyArray<readonly [number, Pt, Pt, Pt]> = [
  [0.62, [0.66, 1.2], [0.76, 1.2], [1.0, 1.2]],
  [1.3, [0.62, 2.51], [0.84, 2.2], [1.335, 1.57]],
  [2.4, [0.6, 3.24], [0.92, 2.75], [1.335, 1.701]],
  [3.9, [0.45, 3.74], [1.0, 3.0], [1.335, 1.88]],
  [WEDGE, [0.45, 3.74], [1.0, 3.0], [1.335, 1.5]],
  [CAB0, [0.6, 3.83], [CAB_HALF, 3.4], [CAB_HALF, 1.3]],
  [CAB1 + 0.1, [0.6, 3.83], [CAB_HALF, 3.4], [CAB_HALF, 1.17]],
];

function farEngine(l: A4Livery): LodPart[] {
  const X = (x: number) => END / 2 - x;
  const both = (m: MeshBuilder, material: string, pts: readonly Vec3[], n: Vec3) => { for (const s of [-1, 1]) lodPolygon(m, material, pts.map((p): Vec3 => [p[0], p[1], s * p[2]]), [n[0], n[1], s * n[2]]); };
  const flat = (pts: readonly Pt[], z: number): Vec3[] => pts.map(([x, y]) => [X(x), y, z]);
  const whole = l.valance === "whole", skirt = whole ? "paint" : "casing";
  return [
    // the cheeks that carry the buffers, from the front round to the valance
    { draw: (m) => m.scope("cheeks", () => both(m, skirt, [[X(0.62), 0.76, 0.85], [X(0.62), 1.2, 1.0], [X(1.3), 1.57, 1.335], [X(1.3), 0.75, 1.335]], [0.4, 0, 1])) },
    { draw: (m) => m.scope("streamlined casing", () => {
      for (let k = 0; k + 1 < FAR.length; k++) {
        const [a, b] = [FAR[k]!, FAR[k + 1]!];
        const P = (f: (typeof FAR)[number], i: 1 | 2 | 3, s = 1): Vec3 => {
          const p = i === 1 ? f[1] : i === 2 ? f[2] : f[3];
          return [X(f[0]), p[1], s * p[0]];
        };
        const front = k < 3, name = front ? "casing" : "paint", top = k >= 4 ? "roof" : name;
        lodPolygon(m, top, [P(a, 1, -1), P(a, 1), P(b, 1), P(b, 1, -1)], [front ? 1 : 0, 1, 0]);
        both(m, top, [P(a, 1), P(a, 2), P(b, 2), P(b, 1)], [0, 1, 1]);
        // the paint's swept edge: the flank's quad behind the wedge split along its diagonal
        if (k === 2) {
          both(m, "casing", [P(a, 2), P(a, 3), P(b, 2)], [0, 0, 1]);
          both(m, "paint", [P(a, 3), P(b, 3), P(b, 2)], [0, 0, 1]);
        } else both(m, name, [P(a, 2), P(a, 3), P(b, 3), P(b, 2)], [0, 0, 1]);
      }
      // the front under the wedge with the cheeks, the cab's open back
      lodPolygon(m, "casing", [[X(0.62), 0.76, -0.85], [X(0.62), 0.76, 0.85], [X(0.62), 1.2, 1.0], [X(0.62), 1.2, -1.0]], [1, 0, 0]);
      const back = X(CAB1 + 0.1);
      lodPolygon(m, "dark", [[back, 1.17, -CAB_HALF], [back, 1.17, CAB_HALF], [back, 3.4, CAB_HALF], [back, 3.4, -CAB_HALF]], [-1, 0, 0]);
    }) },
    { draw: (m) => m.scope("valance", () => {
      if (whole) {
        both(m, skirt, flat([[1.3, 0.75], [3.9, 0.75], [3.9, 1.88], [1.3, 1.57]], 1.335), [0, 0, 1]);
        both(m, skirt, flat([[3.9, 1.0], [CAB0, 1.2], [WEDGE, 1.5], [3.9, 1.88]], 1.335), [0, 0, 1]);
      } else {
        both(m, skirt, flat([[1.3, 0.75], [3.2, 0.75], [3.9, 1.88], [1.3, 1.57]], 1.335), [0, 0, 1]);
        for (const s of [-1, 1]) lodPolygon(m, "dark", flat([[3.3, 0.9], [11.9, 0.7], [11.9, 1.6], [3.3, 1.95]], s * 0.8), [0, 0, s]);
      }
    }) },
    { draw: (m) => m.scope("chimney", () => {
      const top = [[X(3.7), 3.76], [X(3.0), 3.97], [X(2.3), 3.97], [X(2.3), 3.15]] as const;
      for (const s of [-1, 1]) lodPolygon(m, "casing", [[X(3.7), 3.7, s * 0.24], ...top.slice(1).map(([x, y]): Vec3 => [x, y, s * 0.24])], [0, 0, s]);
      lodPolygon(m, "casing", [[X(2.3), 3.15, -0.24], [X(2.3), 3.15, 0.24], [X(2.3), 3.97, 0.24], [X(2.3), 3.97, -0.24]], [1, 0, 0]);
      lodPolygon(m, "casing", [[X(2.3), 3.97, -0.24], [X(2.3), 3.97, 0.24], [X(3.0), 3.97, 0.24], [X(3.0), 3.97, -0.24]], [0, 1, 0]);
    }) },
    { draw: (m) => m.scope("running gear", () => wheelBlocks(m, "wheel", [...A4_AXLES.lead.map((x) => ({ X: X(x), d: LEAD_D })), ...A4_AXLES.coupled.map((x) => ({ X: X(x), d: DRIVER_D })), { X: X(A4_AXLES.trail), d: TRAIL_D }], 0.84)) },
    { optional: 20, draw: (m) => m.scope("cab windows", () => both(m, LOD_GLASS, flat([[12.35, 2.6], [13.45, 2.6], [13.45, 3.28], [12.35, 3.28]], CAB_HALF + 0.01), [0, 0, 1])) },
  ];
}

function farTender(l: A4Livery): LodPart[] {
  const X = (x: number) => T_END / 2 - x;
  const [f, r] = [X(0.3), X(T1)];
  const sec: Pt[] = [[-T_HALF, T_FOOT], [T_HALF, T_FOOT], [T_HALF, 3.28], [0.98, 3.58], [-0.98, 3.58], [-T_HALF, 3.28]];
  const roof = l.corridor ? "roof" : "paint";
  const run = (m: MeshBuilder, name: string, a: Pt, b: Pt, n: Vec3) => lodPolygon(m, name, [[f, a[1], a[0]], [f, b[1], b[0]], [r, b[1], b[0]], [r, a[1], a[0]]], n);
  return [
    { draw: (m) => m.scope("tender body", () => {
      run(m, "paint", sec[1]!, sec[2]!, [0, 0, 1]);
      run(m, "paint", sec[5]!, sec[0]!, [0, 0, -1]);
      run(m, roof, sec[2]!, sec[3]!, [0, 1, 1]);
      run(m, roof, sec[4]!, sec[5]!, [0, 1, -1]);
      run(m, "roof", sec[3]!, sec[4]!, [0, 1, 0]);
      lodPolygon(m, "black", sec.map(([z, y]): Vec3 => [f, y, z]), [1, 0, 0]);
      lodPolygon(m, "paint", sec.map(([z, y]): Vec3 => [r, y, z]), [-1, 0, 0]);
    }) },
    { draw: (m) => m.scope("coal", () => lodRoofBox(m, "coal", X(4.7), X(0.8), 0.9, 0.5, 3.58, 3.88)) },
    { draw: (m) => m.scope("frames", () => lodSideBox(m, "black", [[r, 0.6], [f, 0.6], [f, T_FOOT], [r, T_FOOT]], -1.02, 1.02)) },
    { draw: (m) => m.scope("running gear", () => wheelBlocks(m, "wheel", A4_TENDER_AXLES.map((x) => ({ X: X(x), d: T_D })), 0.84)) },
    { draw: (m) => m.scope("buffer beam", () => lodSideBox(m, "red", [[r - 0.1, 0.8], [r + 0.04, 0.8], [r + 0.04, 1.165], [r - 0.1, 1.165]], -1.24, 1.24)) },
    ...(l.corridor ? [{ draw: (m: MeshBuilder) => m.scope("corridor", () => lodRoofBox(m, "faceplate", r - 0.45, r - 0.001, 0.56, 0.5, 0.95, 3.56)) }] : []),
  ];
}

/** The distant model: the wedge, the flanks to the footplate's curve, the valance as it is, the chimney, the wheels. */
export function a4Lod(unit: string, livery: string): MeshBuilder {
  const l = A4_LIVERIES[livery] ?? A4_LIVERIES.garterBlue!;
  return fitParts({ ...STEAM_PALETTE, ...palette(l), ...LOD_PALETTE }, unit === "tender" ? farTender(l) : farEngine(l), 100);
}
