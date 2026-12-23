// The Pao bogie flat wagon (later Smmp), drawn from photographs of the type
// (assets/wagon-pao/SOURCES.md): the Pao 31 54 4623 238-3 at Zdice in 1991 for the bare deck, the
// stakes and the side, the Paov 84 54 4606 400-6 of the same frame at Decin in 2006 for paint, number,
// lettering and the ends, and the side frames of the same pressed bogie on a Smmp at Humenne.
// Registered by freightWagons.ts. See docs/models/freight-wagons.md.
//
// x is the source x, 0 at the rear buffer heads and 15.3 m at the front ones; y up from the rail, +z the
// right side. The cameras of the Zdice and Decin photographs were solved together from 28 points (residuals
// mostly under 3 px), which gives, in metres:
//   sill 0.88 to 1.20 at its ends, its lower edge falling from x 1.1 to the flat belly 4.65 to 10.5 at 0.53,
//   square openings 4.6 to 5.05 and 9.1 to 9.55 (y 0.70 to 0.99), round ones at 7.75 and 10.45 (Decin only),
//   handwheel at 8.3, rope hooks at 1.1, 2.75, 7.6, C hooks at 6.95, 12.1 and 13.9, deck flap joints at 2.47,
//   7.43 and 12.36, stakes at 0.8, 2.85, 5.6, 8.55, 10.85 and 13.35, 1.73 m tall,
//   buffer plates 0.43 wide and 0.35 high at 1.02. The bogies carry "2.00 m" in paint: their wheelbase.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { triangulate } from "./cdLogo.ts";
import { rods } from "./coachKit.ts";
import { FREIGHT_NUMBERS, type Pt } from "./freightWagonParts.ts";
import { LOAD_PALETTE, cementLoadPart, itemLoadPart, loadLodPart, lumberLoadPart } from "./loadKit.ts";
import { drawGearLod, freightWagonLod, platesPart, roofBoxPart, wagonBogies, wagonBox } from "./lodSteam.ts";
import { strokeText } from "./strokeFont.ts";
import { WAGON_PALETTE, WAGON_WHEEL_R, Wagon } from "./wagonParts.ts";

const PALETTE: Record<string, MaterialSpec> = {
  frame: { color: "#28343a", roughness: 0.75 },
  frameLight: { color: "#38464d", roughness: 0.7 },
  frameDark: { color: "#1b2326", roughness: 0.85 },
  hollow: { color: "#0f1214", roughness: 0.95 },
  flangeEdge: { color: "#77766c", roughness: 0.8 },
  deck: { color: "#6d6354", roughness: 0.95 },
  deckPale: { color: "#7a7060", roughness: 0.95 },
  deckDark: { color: "#5d5548", roughness: 0.95 },
  plankGap: { color: "#2b2824", roughness: 0.95 },
  stake: { color: "#a3b0b9", roughness: 0.65 },
  stakeDark: { color: "#6b7781", roughness: 0.75 },
  chain: { color: "#46423e", metallic: 0.2, roughness: 0.7 },
  hook: { color: "#5a646c", roughness: 0.7 },
  tow: { color: "#d8b13a", roughness: 0.6 },
  handwheel: { color: "#c0563f", roughness: 0.6 },
  signalRed: { color: "#c23a2a", roughness: 0.55 },
  mark: { color: "#e6e7e4", roughness: 0.6 },
  bogie: { color: "#33383c", roughness: 0.85 },
  bogieLip: { color: "#4a5055", roughness: 0.8 },
  axleBox: { color: "#555a5d", roughness: 0.75 },
  spring: { color: "#5e5a54", roughness: 0.8 },
  underframe: { color: "#24292d", roughness: 0.9 },
  steel: { color: "#5f5b56", metallic: 0.2, roughness: 0.6 },
  wheel: { color: "#33312f", roughness: 0.85 },
  bufferCase: { color: "#3a474f", roughness: 0.7 },
  bufferPlate: { color: "#6b625a", metallic: 0.15, roughness: 0.7 },
  grease: { color: "#3b3a3b", roughness: 0.6 },
  coupler: { color: "#5d5b59", metallic: 0.15, roughness: 0.7 },
  hose: { color: "#1c1d1f", roughness: 0.9 },
  bolster: { color: "#709880", roughness: 0.85 },
  reel: { color: "#7f3f00", roughness: 0.8 },
  cable: { color: "#26292a", roughness: 0.8 },
  ...LOAD_PALETTE,
};

const L = 15.3, BEAM = 0.5, DECK = 1.2;
/** The bogie centres and wheelbase, source x. */
const PIVOTS = [2.6, 12.7], WHEELBASE = 2.0;
/** The sill's web, |z| of its outer face. */
const WEB = 1.4;
/** The sill's lower edge, source x and y. */
const SOLE: Pt[] = [[0.5, 0.88], [1.1, 0.88], [4.65, 0.53], [10.5, 0.53], [14.2, 0.88], [14.8, 0.88]];
/** The six stakes a side, source x. */
export const PAO_STAKES = [0.8, 2.85, 5.6, 8.55, 10.85, 13.35];
const STAKE_TOP = 2.93;

const sideName = (s: number) => (s > 0 ? "right side" : "left side");
const endName = (e: number) => (e > 0 ? "front end" : "rear end");

/** A line through the points of a table by x. */
function along(table: Pt[], x: number): number {
  for (let i = 0; i + 1 < table.length; i++) {
    const a = table[i]!, b = table[i + 1]!;
    if (x <= b[0] + 1e-9) return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return table[table.length - 1]![1];
}

/** An opening in a plate: its corners in order from the left point, over the top and back below. */
interface Hole {
  /** Lower and upper edge by x, both over the same x range. */
  lo: Pt[];
  hi: Pt[];
}

const squareHole = (x0: number, x1: number, y0: number, y1: number, r: number): Hole => ({
  lo: [[x0, y0 + r], [x0 + r, y0], [x1 - r, y0], [x1, y0 + r]],
  hi: [[x0, y1 - r], [x0 + r, y1], [x1 - r, y1], [x1, y1 - r]],
});
const roundHole = (x: number, y: number, r: number): Hole => {
  const arc = (k: number): Pt[] => [0, 1, 2, 3, 4].map((i): Pt => [x - r * Math.cos((i * Math.PI) / 4), y + k * r * Math.sin((i * Math.PI) / 4)]);
  return { lo: arc(-1), hi: arc(1) };
};

/**
 * A plate in the x-y plane on side s between |z| = a and b (b the outer face), bounded below and above by two
 * tables over the same x, with openings through it: columns between every corner, so no edge meets another midway.
 * Its lower and upper edges stay open: flanges cover them.
 */
function plateWithHoles(c: Wagon, mat: string, s: number, a: number, b: number, lower: Pt[], upper: Pt[], holes: Hole[]): void {
  const m = c.m;
  const x0 = lower[0]![0], x1 = lower[lower.length - 1]![0];
  const cuts: number[] = [];
  const cut = (t: Pt[]) => { for (const p of t) if (!cuts.some((q) => Math.abs(q - p[0]) < 1e-6)) cuts.push(p[0]); };
  cut(lower);
  cut(upper);
  for (const h of holes) cut(h.lo);
  cuts.sort((p, q) => p - q);
  const P = (x: number, y: number, z: number): Vec3 => [c.X(x), y, s * z];
  const edge = (p: Pt, q: Pt, n: Vec3) => m.facets(mat, [P(p[0], p[1], a), P(q[0], q[1], a), P(q[0], q[1], b), P(p[0], p[1], a), P(q[0], q[1], b), P(p[0], p[1], b)], n);
  const panel = (p: number, q: number, yp0: number, yq0: number, yp1: number, yq1: number) => {
    const faces: Array<[number, number]> = [[a, -s], [b, s]];
    for (const [z, k] of faces) m.facets(mat, [P(p, yp0, z), P(q, yq0, z), P(q, yq1, z), P(p, yp0, z), P(q, yq1, z), P(p, yp1, z)], [0, 0, k]);
  };
  for (let i = 0; i + 1 < cuts.length; i++) {
    const p = cuts[i]!, q = cuts[i + 1]!, mid = (p + q) / 2;
    const l0 = along(lower, p), l1 = along(lower, q), u0 = along(upper, p), u1 = along(upper, q);
    const hole = holes.find((h) => mid > h.lo[0]![0] && mid < h.lo[h.lo.length - 1]![0]);
    if (hole) {
      const h0 = along(hole.lo, p), h1 = along(hole.lo, q), k0 = along(hole.hi, p), k1 = along(hole.hi, q);
      panel(p, q, l0, l1, h0, h1);
      panel(p, q, k0, k1, u0, u1);
      edge([p, h0], [q, h1], [h0 - h1, q - p, 0]);
      edge([p, k0], [q, k1], [k1 - k0, p - q, 0]);
    } else panel(p, q, l0, l1, u0, u1);
  }
  for (const h of holes) {
    const n = h.lo.length - 1;
    if (h.hi[0]![1] - h.lo[0]![1] > 1e-6) edge(h.lo[0]!, h.hi[0]!, [1, 0, 0]);
    if (h.hi[n]![1] - h.lo[n]![1] > 1e-6) edge(h.lo[n]!, h.hi[n]!, [-1, 0, 0]);
  }
  edge([x0, along(lower, x0)], [x0, along(upper, x0)], [-1, 0, 0]);
  edge([x1, along(lower, x1)], [x1, along(upper, x1)], [1, 0, 0]);
}

/** The raised lip round an opening, `w` wide, standing from the plate's face |z| = a out to b (its inner edge open: the plate's own edge follows). */
function holeRim(c: Wagon, mat: string, s: number, a: number, b: number, h: Hole, w: number): void {
  const m = c.m;
  const loop: Pt[] = [];
  for (const p of h.lo) loop.push(p);
  for (let i = h.hi.length - 1; i >= 0; i--) {
    const p = h.hi[i]!, q = loop[loop.length - 1]!, f = loop[0]!;
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6 && Math.hypot(p[0] - f[0], p[1] - f[1]) > 1e-6) loop.push(p);
  }
  const cx = (h.lo[0]![0] + h.lo[h.lo.length - 1]![0]) / 2;
  const cy = loop.reduce((t, p) => t + p[1], 0) / loop.length;
  const hw = h.lo[h.lo.length - 1]![0] - cx;
  let top = 0;
  for (const p of h.hi) top = Math.max(top, p[1] - cy);
  const outer = loop.map((p): Pt => [cx + ((p[0] - cx) * (hw + w)) / hw, cy + ((p[1] - cy) * (top + w)) / top]);
  const P = (p: Pt, z: number): Vec3 => [c.X(p[0]), p[1], s * z];
  for (let i = 0; i < loop.length; i++) {
    const j = (i + 1) % loop.length;
    const p = loop[i]!, q = loop[j]!, u = outer[i]!, v = outer[j]!;
    m.facets(mat, [P(p, b), P(q, b), P(v, b), P(p, b), P(v, b), P(u, b)], [0, 0, s]);
    const out: Vec3 = [(u[0] + v[0]) / 2 - cx, (u[1] + v[1]) / 2 - cy, 0];
    m.facets(mat, [P(u, a), P(v, a), P(v, b), P(u, a), P(v, b), P(u, b)], out);
  }
}

/** A flat plate of any simple outline (source x, y) between two planes of z. */
function plate(c: Wagon, mat: string, outline: Pt[], z0: number, z1: number): void {
  const turn = outline.reduce((t, [x, y], i) => { const [u, v] = outline[(i + 1) % outline.length]!; return t + x * v - u * y; }, 0);
  const out = turn < 0 ? [...outline].reverse() : outline;
  const t = triangulate(out);
  const m = c.m;
  const [lo, hi] = [Math.min(z0, z1), Math.max(z0, z1)];
  m.facets(mat, t.map((k): Vec3 => [c.X(out[k]![0]), out[k]![1], hi]), [0, 0, 1]);
  m.facets(mat, t.map((k): Vec3 => [c.X(out[k]![0]), out[k]![1], lo]), [0, 0, -1]);
  out.forEach(([x, y], k) => {
    const [u, v] = out[(k + 1) % out.length]!;
    const [a, b] = [c.X(x), c.X(u)];
    m.facets(mat, [[a, y, lo], [b, v, lo], [b, v, hi], [a, y, lo], [b, v, hi], [a, y, hi]], [v - y, x - u, 0]);
  });
}

/** A round face's triangles, fanned from its first corner. */
function disc(p: Ring): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!);
  return out;
}

// --- lettering ----------------------------------------------------------------------------------

/** Where the reader of side s starts a text that spans source x0..x1. */
const reader = (s: number, x0: number, x1: number) => (s > 0 ? x0 : x1);

/** Stroke lettering on side s spanning source x0..x1 (its width follows), foot at y, `h` tall. */
function text(c: Wagon, s: number, z: number, x0: number, x1: number, y: number, h: number, str: string, stroke = 0.15): void {
  const n = [...str].length;
  const w = (x1 - x0) / (n + (n - 1) * 0.25);
  c.m.facets("mark", strokeText(str, c.X(reader(s, x0, x1)), y, h, w, w * 0.25, s < 0, h * stroke).map(([a, b]): Vec3 => [a, b, s * z]), [0, 0, s]);
}

function bar(c: Wagon, s: number, z: number, x0: number, x1: number, y0: number, y1: number, mat = "mark"): void {
  const m = c.m;
  const [a, b] = [c.X(x0), c.X(x1)];
  m.facets(mat, [[a, y0, s * z], [b, y0, s * z], [b, y1, s * z], [a, y0, s * z], [b, y1, s * z], [a, y1, s * z]], [0, 0, s]);
}

/** A ruled table: its outline, `rows` rows and `cols` columns. */
function table(c: Wagon, s: number, z: number, x0: number, x1: number, y0: number, y1: number, rows: number, cols: number): void {
  const t = 0.008;
  for (let r = 0; r <= rows; r++) { const y = y0 + ((y1 - y0 - t) * r) / rows; bar(c, s, z, x0, x1, y, y + t); }
  for (let k = 0; k <= cols; k++) {
    const x = x0 + ((x1 - x0 - t) * k) / cols;
    for (let r = 0; r < rows; r++) bar(c, s, z, x, x + t, y0 + ((y1 - y0 - t) * r) / rows + t, y0 + ((y1 - y0 - t) * (r + 1)) / rows);
  }
}

function markings(c: Wagon, s: number): void {
  const m = c.m;
  const Z = WEB + 0.003;
  const [code, , type, serial] = FREIGHT_NUMBERS.pao.number.split(" ") as [string, string, string, string];
  m.scope("running number", () => {
    text(c, s, Z, 2.92, 3.86, 0.915, 0.085, `${code} \u010cD ${type.slice(0, 3)} ${type.slice(3)} ${serial}`);
    text(c, s, Z, 3.0, 3.26, 0.775, 0.075, "Smm");
    text(c, s, Z, 3.46, 3.76, 0.775, 0.07, "Paov");
    // its brackets
    for (const [x, d] of [[3.42, 0.012], [3.795, -0.012]] as Pt[]) {
      bar(c, s, Z, x, x + 0.009, 0.78, 0.84);
      for (const y of [0.768, 0.84]) bar(c, s, Z, x + d - (d < 0 ? 0 : 0.003), x + d + 0.009 + (d < 0 ? 0.003 : 0), y, y + 0.012);
    }
  });
  m.scope("curve plate", () => {
    table(c, s, Z, 1.95, 2.27, 0.94, 1.045, 1, 1);
    text(c, s, Z, 1.98, 2.24, 0.965, 0.055, "R 80 M");
    bar(c, s, Z, 1.5, 1.68, 0.985, 1.015);
  });
  m.scope("load table", () => {
    table(c, s, Z, 5.16, 5.62, 0.77, 0.97, 3, 4);
    for (let k = 0; k < 3; k++) for (const y of [0.79, 0.855, 0.918]) bar(c, s, Z, 5.295 + k * 0.114, 5.365 + k * 0.114, y, y + 0.028);
    // the deck area in its lozenge
    const hex: Pt[] = [[5.24, 0.685], [5.29, 0.735], [5.54, 0.735], [5.59, 0.685], [5.54, 0.635], [5.29, 0.635]];
    hex.forEach((p, i) => {
      const q = hex[(i + 1) % 6]!;
      const [ix, iy] = [(v: Pt) => 5.415 + (v[0] - 5.415) * 0.95, (v: Pt) => 0.685 + (v[1] - 0.685) * 0.84];
      const A: Vec3 = [c.X(p[0]), p[1], s * Z], B: Vec3 = [c.X(q[0]), q[1], s * Z];
      const C: Vec3 = [c.X(ix(q)), iy(q), s * Z], D: Vec3 = [c.X(ix(p)), iy(p), s * Z];
      m.facets("mark", [A, B, C, A, C, D], [0, 0, s]);
    });
    text(c, s, Z, 5.31, 5.52, 0.662, 0.045, "42 M2");
  });
  m.scope("tare", () => {
    table(c, s, Z, 5.74, 6.06, 0.93, 1.03, 1, 1);
    text(c, s, Z, 5.77, 6.03, 0.955, 0.05, "19 700");
    table(c, s, Z, 5.76, 6.04, 0.7, 0.87, 2, 1);
    for (const y of [0.722, 0.808]) bar(c, s, Z, 5.8, 6.0, y, y + 0.03);
  });
  m.scope("anchorage marks", () => {
    text(c, s, Z, 6.16, 6.42, 0.955, 0.05, "5 M");
    bar(c, s, Z, 6.18, 6.52, 0.76, 0.772);
    bar(c, s, Z, 6.345, 6.357, 0.772, 0.9);
    bar(c, s, Z, 6.28, 6.42, 0.7, 0.73);
    bar(c, s, Z, 6.7, 7.0, 0.735, 0.747);
    for (const y of [0.685, 0.77]) bar(c, s, Z, 6.74, 6.96, y, y + 0.032);
    table(c, s, Z, 7.14, 7.36, 0.64, 0.88, 4, 1);
    bar(c, s, Z, 7.245, 7.255, 0.648, 0.872);
  });
  m.scope("small print", () => {
    // print too small to read on the photographs: lines only
    for (const [x0, x1, y] of [[8.62, 8.98, 0.96], [8.62, 8.92, 0.91], [9.8, 10.22, 0.99], [9.83, 10.22, 0.925], [9.87, 10.22, 0.86], [9.92, 10.22, 0.795], [9.98, 10.22, 0.73]] as Array<[number, number, number]>) bar(c, s, Z, x0, x1, y, y + 0.028);
    text(c, s, Z, 10.86, 11.6, 0.78, 0.075, "RYKO DECIN");
    table(c, s, Z, 13.12, 13.42, 0.955, 1.04, 2, 1);
  });
}

// --- the frame ----------------------------------------------------------------------------------

const OPENINGS: Hole[] = [squareHole(4.6, 5.05, 0.7, 0.99, 0.055), roundHole(7.75, 0.82, 0.1), squareHole(9.1, 9.55, 0.7, 0.99, 0.055), roundHole(10.45, 0.84, 0.1)];

/** A cast rope hook standing off the web, leaning along the wagon as it hangs. */
function ropeHook(c: Wagon, s: number, x: number): void {
  c.m.scope("rope hook", () => {
    plate(c, "hook", [[x - 0.075, 0.86], [x - 0.02, 0.85], [x + 0.085, 1.03], [x + 0.075, 1.075], [x + 0.02, 1.08], [x - 0.07, 0.93]], s * WEB, s * (WEB + 0.045));
    plate(c, "hook", [[x - 0.085, 0.845], [x - 0.02, 0.835], [x + 0.005, 0.885], [x - 0.065, 0.905]], s * (WEB + 0.045), s * (WEB + 0.095));
  });
}

/** A round-bar hook: a C open toward the rail. */
function roundHook(c: Wagon, s: number, x: number): void {
  const z = s * (WEB + 0.05), X = (d: number) => c.X(x + d);
  c.m.scope("round hook", () => rods(c.m, "hook", [[X(-0.07), 1.0, s * WEB], [X(-0.06), 1.03, z], [X(0), 1.07, z], [X(0.06), 1.03, z], [X(0.065), 0.94, z], [X(0.03), 0.87, z]], 0.02, 3, false));
}

/** A ring hanging on the web. */
function ring(m: MeshBuilder, mat: string, at: Vec3, axis: "x" | "z", r: number, t: number, n: number): void {
  const p = (k: number): Vec3 => {
    const u = r * Math.cos((2 * Math.PI * k) / n), v = r * Math.sin((2 * Math.PI * k) / n);
    return axis === "z" ? [at[0] + u, at[1] + v, at[2]] : [at[0], at[1] + v, at[2] + u];
  };
  for (let k = 0; k < n; k++) m.rod(mat, p(k), p((k + 1) % n), t, n > 8 ? 4 : 3, false);
}

function handwheel(c: Wagon, s: number): void {
  const m = c.m;
  const x = c.X(8.3), y = 0.84, z = s * (WEB + 0.1), r = 0.19, n = 12;
  m.scope("handbrake", () => {
    ring(m, "handwheel", [x, y, z], "z", r, 0.018, n);
    for (let k = 0; k < 5; k++) {
      const a = Math.PI / 2 + (2 * Math.PI * k) / 5;
      m.rod("handwheel", [x, y, z - s * 0.02], [x + r * Math.cos(a), y + r * Math.sin(a), z], 0.015, 4, false);
    }
    m.rod("frameDark", [x, y, s * WEB], [x, y, z + s * 0.015], 0.032, 8);
  });
}

/** One flanged side beam with everything that hangs on it. */
function sideBeam(c: Wagon, s: number): void {
  const m = c.m;
  m.scope("solebar", () => {
    plateWithHoles(c, "frame", s, WEB - 0.014, WEB, SOLE, [[0.5, 1.1], [14.8, 1.1]], OPENINGS);
    // the closing plates at the ends, flush with the flanges
    for (const e of [-1, 1]) {
      const X = (d: number) => (e < 0 ? d : L - d);
      c.sideBox("frameLight", s, X(0.5), X(0.63), 0.902, 1.1, WEB, 1.497);
    }
  });
  m.scope("opening rims", () => { for (const h of OPENINGS) holeRim(c, "frameLight", s, WEB, WEB + 0.028, h, 0.022); });
  m.scope("fishbelly", () => {
    // the lower flange, its worn edge catching the light
    for (let i = 0; i + 1 < SOLE.length; i++) {
      const [a, b] = [SOLE[i]!, SOLE[i + 1]!];
      const up = 0.024;
      m.slab("frameLight", [[c.X(a[0]), a[1], s * 1.28], [c.X(b[0]), b[1], s * 1.28], [c.X(b[0]), b[1], s * 1.497], [c.X(a[0]), a[1], s * 1.497]], [0, up, 0]);
      const P = (p: Pt, d: number): Vec3 => [c.X(p[0]), p[1] + d, s * 1.5];
      m.facets("flangeEdge", [P(a, 0), P(b, 0), P(b, up), P(a, 0), P(b, up), P(a, up)], [0, 0, s]);
    }
  });
  m.scope("deck edge", () => {
    // the upper flange, and over it the deck's edge in four lengths
    c.sideBox("frameLight", s, 0.501, 14.799, 1.1, 1.116, 1.388, 1.5);
    const joints = [0.5, 2.47, 7.43, 12.36, 14.8];
    for (let k = 0; k < 4; k++) c.sideBox("frameLight", s, joints[k]! + (k ? 0.006 : 0), joints[k + 1]! - (k < 3 ? 0.006 : 0), 1.118, DECK, 1.42, 1.492);
    for (const x of [1.55, 5.3, 7.05, 9.6, 12.2, 13.5]) bar(c, s, 1.4945, x, x + 0.02, 1.135, 1.18);
  });
  m.scope("hooks and rings", () => {
    for (const x of [1.12, 2.75, 7.52]) ropeHook(c, s, x);
    for (const x of [6.95, 12.1, 13.85]) roundHook(c, s, x);
    for (const x of [1.79, 8.95]) ring(m, "hook", [c.X(x), 1.0, s * (WEB + 0.02)], "z", 0.042, 0.011, 6);
  });
  m.scope("label holder", () => {
    // the hinged frame for the destination label, wire mesh over it
    c.sideBox("frameLight", s, 4.2, 4.54, 0.76, 1.04, WEB, WEB + 0.018);
    bar(c, s, WEB + 0.021, 4.225, 4.515, 0.785, 1.015, "frameDark");
    for (let k = 1; k < 5; k++) bar(c, s, WEB + 0.024, 4.22 + k * 0.058, 4.23 + k * 0.058, 0.785, 1.015, "hook");
    c.sideBox("hook", s, 4.32, 4.42, 0.735, 0.755, WEB, WEB + 0.03);
  });
  handwheel(c, s);
  m.scope("re-railing hooks", () => {
    // the anchor-shaped hooks under the lower flange beside each bogie
    for (const x of [2.35, 12.95]) {
      const y = along(SOLE, x);
      const half: Pt[] = [[0.045, 0.02], [0.03, -0.075], [0.075, -0.085], [0.105, -0.045], [0.125, -0.05], [0.105, -0.115], [0.05, -0.135]];
      const out: Pt[] = half.map((p): Pt => [x + p[0], y + p[1]]);
      for (let i = half.length - 1; i >= 0; i--) out.push([x - half[i]![0], y + half[i]![1]]);
      plate(c, "tow", out, s * 1.44, s * 1.465);
    }
  });
}

function stake(c: Wagon, s: number, x: number): void {
  const m = c.m;
  m.scope("stake", () => {
    // a rolled channel, its back outward, standing in a shoe on the deck's edge
    const u: Ring = [[-0.06, 1.422], [-0.046, 1.422], [-0.046, 1.476], [0.046, 1.476], [0.046, 1.422], [0.06, 1.422], [0.06, 1.492], [-0.06, 1.492]];
    const at = (y: number, i: number): Vec3 => [c.X(x + u[i % 8]![0]), y, s * u[i % 8]![1]];
    for (let i = 0; i < 8; i++) {
      const [p, q] = [u[i]!, u[(i + 1) % 8]!];
      m.facets(i === 2 ? "stakeDark" : "stake", [at(DECK, i), at(DECK, i + 1), at(STAKE_TOP, i + 1), at(DECK, i), at(STAKE_TOP, i + 1), at(STAKE_TOP, i)], [q[1] - p[1], 0, s * (p[0] - q[0])]);
    }
    for (const [i, j, k, l] of [[0, 1, 2, 7], [7, 2, 3, 6], [3, 4, 5, 6]] as Array<[number, number, number, number]>)
      m.facets("stake", [at(STAKE_TOP, i), at(STAKE_TOP, j), at(STAKE_TOP, k), at(STAKE_TOP, i), at(STAKE_TOP, k), at(STAKE_TOP, l)], [0, 1, 0]);
    c.sideBox("frameLight", s, x - 0.075, x + 0.075, DECK, 1.285, 1.418, 1.496);
  });
  // its chain, hooked in at the top and hanging slack beside it: flat links, one along the wagon, the next across
  m.scope("chain", () => {
    for (let k = 0; k < 7; k++) {
      const y1 = STAKE_TOP - 0.05 - k * 0.17, xk = x + 0.1 + 0.035 * Math.sin(k * 0.55);
      const [hx, hz] = k % 2 ? [0.01, 0.028] : [0.028, 0.01];
      const [xa, xb, za, zb] = [c.X(xk - hx), c.X(xk + hx), s * (1.455 - hz), s * (1.455 + hz)];
      m.prism("chain", [[xa, Math.min(za, zb)], [xa, Math.max(za, zb)], [xb, Math.max(za, zb)], [xb, Math.min(za, zb)]], y1 - 0.195, y1, k === 0);
    }
  });
}

function frame(c: Wagon): void {
  const m = c.m;
  m.scope("frame", () => {
    m.scope("deck", () => {
      c.box("plankGap", 0.52, 14.78, 1.13, 1.184, -1.42, 1.42);
      // transverse planks 0.2 m wide, no two neighbours in one shade
      const n = 71, w = (14.78 - 0.52) / n;
      const wood = ["deck", "deckPale", "deck", "deckDark", "deckPale", "deckDark", "deck"];
      for (let k = 0; k < n; k++) {
        const [a, b] = [c.X(0.52 + k * w + 0.007), c.X(0.52 + (k + 1) * w - 0.007)];
        const mat = wood[(k * 3 + Math.floor(k / 5)) % 7]!;
        m.facets(mat, [[a, DECK, -1.42], [a, DECK, 1.42], [b, DECK, 1.42], [a, DECK, -1.42], [b, DECK, 1.42], [b, DECK, -1.42]], [0, 1, 0]);
      }
      for (const [a, b] of [[0.5, 0.52], [14.78, 14.8]] as Pt[]) c.box("frameLight", a, b, 1.118, DECK, -1.42, 1.42);
    });
    for (const s of [1, -1])
      m.scope(sideName(s), () => {
        sideBeam(c, s);
        markings(c, s);
        m.scope("stakes", () => { for (const x of PAO_STAKES) stake(c, s, x); });
      });
    m.scope("centre sill", () => {
      // two deep beams between the bogies, shallow over them
      for (const s of [-1, 1]) {
        plate(c, "underframe", [[0.62, 0.9], [3.7, 0.9], [4.6, 0.56], [10.7, 0.56], [11.6, 0.9], [14.68, 0.9], [14.68, 1.12], [0.62, 1.12]], s * 0.2, s * 0.26);
        c.sideBox("underframe", s, 4.6, 10.7, 0.545, 0.56, 0.14, 0.34);
      }
    });
    m.scope("cross members", () => {
      for (const x of PIVOTS) c.box("underframe", x - 0.25, x + 0.25, 0.84, 1.12, -1.38, 1.38);
      for (const x of [4.35, 5.4, 6.55, 7.95, 8.8, 9.9, 10.95]) c.box("underframe", x - 0.04, x + 0.04, 0.72, 1.12, -1.38, 1.38);
    });
    m.scope("brake gear", () => {
      const can = (x0: number, x1: number, z: number, y: number, r: number) => {
        m.sweep("underframe", "x", ngon(8, r, 0, z, y), c.X(x0), ngon(8, r, 0, z, y), c.X(x1), false);
        for (const [a, b] of [[x0, x0 - 0.05], [x1, x1 + 0.05]] as Pt[]) m.sweep("underframe", "x", ngon(8, r, 0, z, y), c.X(a), ngon(8, r * 0.6, 0, z, y), c.X(b));
      };
      can(5.55, 6.35, 0.72, 0.66, 0.17);
      can(7.1, 7.7, -0.68, 0.68, 0.15);
      m.rod("underframe", [c.X(7.75), 0.68, -0.68], [c.X(8.25), 0.62, -0.3], 0.03, 6);
      // the rods to both bogies, the brake lever across, and the pipe
      c.box("underframe", 8.2, 8.28, 0.5, 0.54, -0.6, 0.6);
      for (const [x, z] of [[4.35, 0.1], [10.95, -0.1]] as Pt[]) m.rod("underframe", [c.X(8.24), 0.5, z], [c.X(x), 0.42, z], 0.022, 5);
      m.rod("underframe", [c.X(8.24), 0.52, 0.55], [c.X(8.3), 0.7, 1.38], 0.02, 5);
    });
  });
}

// --- the bogies ---------------------------------------------------------------------------------

/** The pressed side frame's lower and upper edge, about the bogie's centre: deep round the axle boxes, arched between. */
const FRAME_LOW: Pt[] = [[-1.66, 0.62], [-1.36, 0.27], [-0.66, 0.27], [-0.5, 0.35], [0.5, 0.35], [0.66, 0.27], [1.36, 0.27], [1.66, 0.62]];
const FRAME_TOP: Pt[] = [[-1.66, 0.76], [-1.45, 0.8], [1.45, 0.8], [1.66, 0.76]];

function bogie(c: Wagon, xc: number): void {
  const m = c.m;
  const r = WAGON_WHEEL_R, ay = r * Math.cos(Math.PI / 24), half = WHEELBASE / 2;
  const at = (t: Pt[]): Pt[] => t.map((p): Pt => [xc + p[0], p[1]]);
  const [low, top] = [at(FRAME_LOW), at(FRAME_TOP)];
  m.bogie(() => {
    for (const dx of [-half, half]) m.scope("wheelset", () => c.wheelset(c.X(xc + dx), r));
    m.scope("frame", () => {
      const windows = [-half, half].map((dx): Hole => ({ lo: [[xc + dx - 0.19, 0.325], [xc + dx + 0.19, 0.325]], hi: [[xc + dx - 0.19, 0.7], [xc + dx + 0.19, 0.7]] }));
      const lights = [squareHole(xc - 0.6, xc - 0.33, 0.43, 0.7, 0.06), roundHole(xc, 0.575, 0.125), squareHole(xc + 0.33, xc + 0.6, 0.43, 0.7, 0.06)];
      const holes = [windows[0]!, lights[0]!, lights[1]!, lights[2]!, windows[1]!];
      for (const s of [-1, 1])
        m.scope(`${s > 0 ? "right" : "left"} side frame`, () => {
          plateWithHoles(c, "bogie", s, 0.97, 1.0, low, top, holes);
          // the pressed lips: along both edges and round the openings
          for (const [edge, up] of [[low, 0.022], [top, -0.022]] as Array<[Pt[], number]>)
            for (let i = 0; i + 1 < edge.length; i++) {
              const [a, b] = [edge[i]!, edge[i + 1]!];
              m.slab("bogieLip", [[c.X(a[0]), a[1], s * 0.968], [c.X(b[0]), b[1], s * 0.968], [c.X(b[0]), b[1], s * 1.065], [c.X(a[0]), a[1], s * 1.065]], [0, up, 0]);
            }
          for (const dx of [-half, half])
            m.scope("axle box", () => {
              const x = xc + dx;
              // horn guides either side, the leaf spring over the box, the box with its round cover
              for (const d of [-0.215, 0.215]) c.sideBox("bogieLip", s, x + d - 0.024, x + d + 0.024, 0.295, 0.74, 1.0, 1.045);
              for (let k = 0; k < 3; k++) c.sideBox("spring", s, x - 0.182 + k * 0.03, x + 0.182 - k * 0.03, 0.664 - k * 0.032, 0.69 - k * 0.032, 0.93, 1.03);
              c.sideBox("axleBox", s, x - 0.06, x + 0.06, ay + 0.12, 0.598, 0.94, 1.03);
              c.sideBox("axleBox", s, x - 0.165, x + 0.165, ay - 0.125, ay + 0.12, 0.86, 1.07);
              const face = (q: number): Ring => ngon(10, q, 0, c.X(x), ay);
              m.sweep("axleBox", "z", face(0.125), s * 1.07, face(0.115), s * 1.12, false);
              m.sweep("axleBox", "z", face(0.115), s * 1.12, face(0.05), s * 1.14, false);
              m.facets("bogieLip", disc(face(0.05)).map((p): Vec3 => [p[0], p[1], s * 1.14]), [0, 0, s]);
            });
          // the number in the middle of the frame, over its lower edge
          text(c, s, 1.003, xc - 0.24, xc + 0.24, 0.39, 0.042, FREIGHT_NUMBERS.pao.number.slice(6));
        });
      m.scope("bolster", () => {
        c.box("frameDark", xc - 0.2, xc + 0.2, 0.42, 0.74, -0.9, 0.9);
        m.prism("underframe", ngon(12, 0.2, 0, c.X(xc), 0), 0.74, 0.84);
        for (const s of [-1, 1]) c.sideBox("underframe", s, xc - 0.1, xc + 0.1, 0.74, 0.8, 0.7, 0.9);
        // the end beams that close the frame before the wheels
        for (const e of [-1, 1]) c.box("bogie", xc + e * 1.56, xc + e * 1.64, 0.6, 0.755, -0.97, 0.97);
      });
      m.scope("brake gear", () => {
        for (const dx of [-half, half])
          for (const k of [-1, 1]) {
            const x = xc + dx + k * (r + 0.03);
            for (const s of [-1, 1]) {
              c.sideBox("frameDark", s, x - 0.032, x + 0.032, ay - 0.15, ay + 0.13, 0.69, 0.79);
            }
            if (k * dx < 0) c.box("underframe", x + k * 0.05 - 0.02, x + k * 0.05 + 0.02, ay - 0.06, ay, -0.9, 0.9);
          }
      });
    });
  });
}

// --- the ends -----------------------------------------------------------------------------------

function wagonEnd(c: Wagon, e: number): void {
  const m = c.m;
  /** Source x of a point d behind the buffer heads. */
  const D = (d: number) => (e < 0 ? d : L - d);
  const X = (d: number) => c.X(D(d));
  m.scope(endName(e), () => {
    m.scope("buffer beam", () => {
      c.box("frame", D(0.53), D(0.62), 0.86, 1.118, -1.385, 1.385);
      // the channel's flanges, the draw gear's plate and the corner posts
      for (const y of [0.86, 1.1]) c.box("frameLight", D(0.5), D(0.53), y, y + 0.018, -1.385, 1.385);
      c.box("frameLight", D(0.515), D(0.53), 0.885, 1.095, -0.22, 0.22);
      for (const s of [-1, 1]) {
        c.sideBox("frameLight", s, D(0.49), D(0.53), 0.882, 1.096, 1.29, 1.385);
        for (const y of [0.915, 1.04]) c.sideBox("hook", s, D(0.445), D(0.489), y, y + 0.03, 1.13, 1.25);
        c.sideBox("frameLight", s, D(0.5), D(0.529), 0.9, 1.08, 1.12, 1.26);
      }
      c.box("signalRed", D(0.44), D(0.5), 1.073, 1.107, e * -1.13, e * -1.2);
    });
    m.scope("buffers", () => {
      for (const z of [-0.875, 0.875]) {
        const y = 1.02;
        const seg = (mat: string, r0: number, r1: number, a: number, b: number, caps: boolean) => m.sweep(mat, "x", ngon(12, r0, 0, z, y), X(a), ngon(12, r1, 0, z, y), X(b), caps);
        c.box("bufferCase", D(0.5), D(0.475), 0.85, 1.19, z - 0.17, z + 0.17);
        seg("bufferCase", 0.14, 0.13, 0.475, 0.24, false);
        seg("bufferCase", 0.145, 0.145, 0.24, 0.2, true);
        seg("coupler", 0.1, 0.1, 0.2, 0.06, false);
        // the heavy plate: wider than high, its corners rounded, its edge bevelled, a dark patch of grease
        const head = (w: number, h: number, q: number): Ring => [[z - w, y - h + q], [z - w + q * 0.3, y - h + q * 0.3], [z - w + q, y - h], [z + w - q, y - h], [z + w - q * 0.3, y - h + q * 0.3], [z + w, y - h + q],
          [z + w, y + h - q], [z + w - q * 0.3, y + h - q * 0.3], [z + w - q, y + h], [z - w + q, y + h], [z - w + q * 0.3, y + h - q * 0.3], [z - w, y + h - q]];
        m.sweep("bufferPlate", "x", head(0.13, 0.13, 0.08), X(0.085), head(0.215, 0.175, 0.09), X(0.05), false);
        m.sweep("bufferPlate", "x", head(0.215, 0.175, 0.09), X(0.05), head(0.215, 0.175, 0.09), X(0.014), false);
        m.sweep("bufferPlate", "x", head(0.215, 0.175, 0.09), X(0.014), head(0.2, 0.16, 0.085), X(0.003));
        m.facets("grease", disc(ngon(12, 0.1, 0, z, y - 0.005)).map((p): Vec3 => [X(0), p[1], p[0]]), [e, 0, 0]);
      }
    });
    m.scope("coupling", () => {
      // the draw hook, its link and screw hanging, the lower shackle over the rail
      c.box("coupler", D(0.515), D(0.36), 0.955, 1.045, -0.04, 0.04);
      const hook: Pt[] = [[0.37, 0.95], [0.27, 0.9], [0.2, 0.915], [0.165, 0.97], [0.17, 1.075], [0.2, 1.1], [0.225, 1.075], [0.225, 1.0], [0.26, 0.985], [0.37, 1.05]];
      plate(c, "coupler", hook.map((p): Pt => [D(p[0]), p[1]]), -0.034, 0.034);
      m.rod("coupler", [X(0.33), 0.99, -0.085], [X(0.33), 0.99, 0.085], 0.028, 6);
      for (const s of [-1, 1]) {
        m.slab("coupler", [[X(0.355), 1.02, s * 0.052], [X(0.305), 1.02, s * 0.052], [X(0.29), 0.7, s * 0.052], [X(0.325), 0.7, s * 0.052]], [0, 0, s * 0.024]);
        m.slab("coupler", [[X(0.325), 0.52, s * 0.05], [X(0.285), 0.52, s * 0.05], [X(0.285), 0.26, s * 0.062], [X(0.325), 0.26, s * 0.062]], [0, 0, s * 0.02]);
      }
      m.rod("coupler", [X(0.305), 0.71, -0.1], [X(0.305), 0.71, 0.1], 0.036, 6);
      m.rod("coupler", [X(0.305), 0.7, 0], [X(0.305), 0.5, 0], 0.02, 6, false);
      m.rod("coupler", [X(0.305), 0.52, -0.085], [X(0.305), 0.52, 0.085], 0.034, 6);
      m.rod("coupler", [X(0.305), 0.265, -0.1], [X(0.305), 0.265, 0.1], 0.024, 6);
      m.rod("coupler", [X(0.305), 0.6, 0.02], [X(0.305), 0.57, 0.13], 0.011, 5);
    });
  });
  m.scope(`${endName(e)} fittings`, () => {
    m.scope("brake hose", () => {
      // one hose to the right of the hook as one faces the end
      const z = e * -0.23;
      m.rod("signalRed", [X(0.53), 0.9, z], [X(0.4), 0.88, z], 0.034, 7);
      m.rod("signalRed", [X(0.45), 0.92, z], [X(0.45), 0.98, z + e * -0.07], 0.014, 5);
      rods(m, "hose", [[X(0.41), 0.88, z], [X(0.33), 0.8, z + e * 0.01], [X(0.31), 0.62, z + e * 0.03], [X(0.33), 0.44, z + e * 0.035], [X(0.36), 0.36, z + e * 0.03]], 0.028, 5, false);
      m.rod("signalRed", [X(0.35), 0.37, z + e * 0.03], [X(0.37), 0.28, z + e * 0.045], 0.036, 7);
    });
    ring(m, "hook", [X(0.505), 1.02, e * 0.45], "x", 0.05, 0.012, 7);
    for (const s of [-1, 1])
      m.scope(sideName(s), () => {
        // the shunter's rail under the buffer and the step below the corner
        rods(m, "hook", [[X(0.55), 0.87, s * 0.6], [X(0.4), 0.8, s * 0.66], [X(0.4), 0.8, s * 1.2], [X(0.55), 0.87, s * 1.26]], 0.014, 5);
        for (const z of [1.04, 1.36]) c.sideBox("frameLight", s, D(0.555), D(0.6), 0.42, 0.862, z - 0.011, z + 0.011);
        c.sideBox("frameLight", s, D(0.4), D(0.66), 0.4, 0.42, 1.02, 1.38);
      });
  });
}

// --- the loads ----------------------------------------------------------------------------------

/** The steel tubes: their radius, and each tube's centre (z, y) in fill order, the bottom row first. */
const TUBE_R = 0.35;
const TUBES: Pt[] = (() => {
  const r = TUBE_R, rise = 2 * r * Math.sqrt(3) / 2;
  const out: Pt[] = [];
  [4, 3, 2].forEach((count, row) => { for (let k = 0; k < count; k++) out.push([(k - (count - 1) / 2) * 2 * r, 1.4 + r + row * rise]); });
  return out;
})();
/** The timber bolsters under the tubes: source x0..x1. */
const BOLSTERS: Pt[] = [[3.8, 4.8], [10.5, 11.5]];
/** The cable reels' source x. */
const REELS = [2.3, 5.75, 9.55, 13.0];

/** The loads on the deck between the stakes (docs/models/loads.md), each stepped: a tube, a log, a reel, a bundle or a row of pallets a step. */
function loads(c: Wagon): void {
  const m = c.m;
  const floor: Vec3 = [c.X(7.65), DECK, 0];
  // steel: nine tubes 0.7 m across on two timber bolsters, four below, three and two above, 1.0..14.3 m
  itemLoadPart(m, ["steel"], floor, TUBES.length, (item) =>
    m.scope("steel tubes", () =>
      TUBES.forEach(([z, y], k) =>
        item(k, () => {
          // the bolsters go down with the first tube
          if (k === 0) m.scope("bolsters", () => BOLSTERS.forEach(([x0, x1], i) => m.scope(`bolster ${i + 1}`, () => c.sideSweep("bolster", [[x0, 1.205], [x1, 1.205], [x1, 1.4], [x0, 1.4]], -1.3, 1.3))));
          m.scope("tube", () => c.tube(k % 3 ? "loadSteel" : "loadSteelDark", "loadDark", 1.0 + (k % 2) * 0.04, 14.3 - ((k + 1) % 2) * 0.04, z, y, TUBE_R, 0.03, 16));
        }),
      ),
    ),
  );
  // wood: a pile of 18 logs in four layers between the stakes, 1.1..14.2 m
  itemLoadPart(m, ["wood"], floor, 18, (item) =>
    m.scope("logs", () => {
      let n = 0;
      [6, 5, 4, 3].forEach((count, layer) =>
        m.scope(`layer ${layer + 1}`, () => {
          for (let k = 0; k < count; k++) {
            const z = (k - (count - 1) / 2) * 0.42;
            const y = DECK + 0.21 + layer * 0.364;
            const j = n % 5;
            item(n++, () => c.logX(j % 2 ? "loadBark" : "loadBarkDark", 1.1 + j * 0.04, 14.2 - ((j * 3) % 5) * 0.04, z, y, 0.21, 8, "loadLogEnd"));
          }
        }),
      );
    }),
  );
  // goods: four cable reels standing across the wagon, 2 m across
  itemLoadPart(m, ["goods"], floor, REELS.length, (item) =>
    m.scope("cable reels", () =>
      REELS.forEach((x, k) =>
        item(k, () => m.scope("reel", () => {
          const flange = ngon(8, 1.0 / Math.cos(Math.PI / 8), Math.PI / 8, c.X(x), 2.205);
          for (const [z0, z1] of [[-1.0, -0.9], [0.9, 1.0]] as Pt[]) m.sweep("reel", "z", flange, z0, flange, z1);
          const core = ngon(8, 0.8 / Math.cos(Math.PI / 8), Math.PI / 8, c.X(x), 2.205);
          m.sweep("cable", "z", core, -0.9, core, 0.9, false);
        })),
      ),
    ),
  );
  // sawn lumber: three bundles along, two across, two high, on bearers
  lumberLoadPart(m, floor, c.X(0.9), c.X(14.4), -1.3, 1.3, DECK, { rows: 3, across: 2, high: 2, h: 0.8 });
  // cement: ten pallets of bags along, two across, seven tiers high
  cementLoadPart(m, floor, c.X(0.7), c.X(14.6), -1.3, 1.3, DECK, { rows: 10, across: 2, tiers: 7 });
}

/** The Pao flat wagon with its loads (vlakosimdb n_pao-full#1, n_pao-full#2). */
export function paoFlatWagon(): MeshBuilder {
  const c = new Wagon(PALETTE, L / 2);
  frame(c);
  for (const e of [-1, 1]) wagonEnd(c, e);
  c.m.scope("running gear", () => PIVOTS.forEach((x, i) => c.m.scope(`bogie ${i + 1}`, () => bogie(c, x))));
  loads(c);
  return c.m;
}

/** The Pao from afar (lodSteam.ts): the deck over its fishbelly sills, bogies, beams, the stakes and the loads. */
export function paoFlatWagonLod(): MeshBuilder {
  const C = L / 2;
  const shells = [wagonBox(C, BEAM, L - BEAM, [[0.88, 1.5], [DECK, 1.5]], [[0.88, 1.1, "frame"], [1.1, DECK, "frameLight"]], { roof: "deck" })];
  const parts = [
    platesPart(C, "frame", [[1.1, 0.88], [4.65, 0.53], [10.5, 0.53], [14.2, 0.88]], 1.45),
    wagonBogies(C, [[PIVOTS[0]!, WHEELBASE], [PIVOTS[1]!, WHEELBASE]], 0.8),
    drawGearLod(C, [[0.45, 0.5], [14.8, 14.85]], 0.86, 1.19, 1.38, "frame"),
    // the stakes, a plate each
    ...PAO_STAKES.map((x) => platesPart(C, "stake", [[x - 0.07, DECK], [x + 0.07, DECK], [x + 0.07, STAKE_TOP], [x - 0.07, STAKE_TOP]], 1.47, 5)),
  ];
  // the loads, each one mass, hidden load parts scaled in y (docs/models/loads.md): the tube stack, the log pile, the reels
  const top = TUBES[TUBES.length - 1]![1] + TUBE_R;
  const tubes = roofBoxPart(C, "loadSteel", 1.0, 14.3, 4 * TUBE_R, 2 * TUBE_R, 1.205, top);
  parts.push(loadLodPart(["steel"], DECK, tubes));
  parts.push(loadLodPart(["wood"], DECK, roofBoxPart(C, "loadBark", 1.1, 14.2, 1.26, 0.42, 1.2, 1.2 + 0.42 + 3 * 0.364)));
  parts.push(loadLodPart(["goods"], DECK, roofBoxPart(C, "reel", REELS[0]! - 1, REELS[REELS.length - 1]! + 1, 1.0, 1.0, 1.205, 3.2)));
  parts.push(loadLodPart(["lumber"], DECK, roofBoxPart(C, "loadLumber", 0.9, 14.4, 1.3, 1.3, 1.2, 3.0)));
  parts.push(loadLodPart(["cement"], DECK, roofBoxPart(C, "loadCement", 0.7, 14.6, 1.3, 1.3, 1.2, 2.18)));
  return freightWagonLod({ palette: { ...WAGON_PALETTE, ...PALETTE }, shells, parts });
}
