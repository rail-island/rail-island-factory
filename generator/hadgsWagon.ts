// The Hadgs covered grain hopper (CSD Zav, Vagonka Ceska Lipa), drawn from photographs of the type
// (assets/wagon-hadgs/SOURCES.md): CD Cargo's 31 54 2604 769-4 at Praha Vrsovice first, its sister
// 2603 653-1 for the other side and both ends. Registered by freightWagons.ts. See
// docs/models/freight-wagons.md.
//
// x is Factory x (0 midway between the buffer heads), +x the end with the roof ladder; y up from the
// rail. The body is the same on both sides; the lettering stands as the reader sees it, the number
// at the reader's left on either side (r = s * x runs to the reader's right), the red handbrake
// wheel on the -x half, the roof walkway on the -z side.
//
// Painted on the wagon: 16.52 m over buffers, 10.50 m between the pivots, wheelbase 2.00 m. Measured
// with one camera each fitted to four photographs together (both sides, both ends; about 2 px of
// error, 75 px/m on the side), and the bogie at 346 px/m on its own close-up:
//   posts at |x| 0.52, 1.72, 2.72, 5.42, 6.43, 7.53, their faces 1.366 from the middle, tops 3.43
//   doors |x| 2.77..5.37, y 1.24..3.30, stiffeners 3.6 and 4.5, rails 1.75 and 2.11; canopy to 5.45, 3.31..3.43
//   hatches y 2.68..3.20; diagonals from 1.08 at the doors' outer posts and the inner bays to 3.41
//   solebar bottom 0.965, 0.70 between |x| 2.65 and 5.45, 0.935 in the middle; roof 3.55 to 3.985
//   chutes |x| 0.92, 2.72 and 7.12; roof hatches at 0 and +-5.4, walkway z -0.09..-0.69, x -6.37..7.7

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { triangulate } from "./cdLogo.ts";
import { rods } from "./coachKit.ts";
import { FREIGHT_NUMBERS, type Pt } from "./freightWagonParts.ts";
import { blockPart, drawGearLod, freightWagonLod, platesPart, roofBoxPart, wagonBogies, wagonBox } from "./lodSteam.ts";
import { strokeText } from "./strokeFont.ts";
import { WAGON_PALETTE, WAGON_WHEEL_R, Wagon } from "./wagonParts.ts";

/** The figures painted on the photographed wagon and those measured, m. */
export const HADGS = {
  length: 16.52, pivot: 5.25, wheelbase: 2.0,
  /** The end sheets' and the side sheets' faces, the posts' faces. */
  end: 7.56, skin: 1.27, post: 1.366,
  posts: [0.52, 1.72, 2.72, 5.42, 6.43, 7.53] as number[],
  door: { x0: 2.77, x1: 5.37, y0: 1.24, y1: 3.3, z: 1.43 },
  eave: 3.55, ridge: 3.985,
  hatches: [-5.4, 0, 5.4] as number[],
  walkway: { x0: -6.37, x1: 7.7, z0: 0.09, z1: 0.69, y: 4.02 },
  chutes: [0.92, 2.72] as number[],
} as const;

const PALETTE: Record<string, MaterialSpec> = {
  body: { color: "#804643", roughness: 0.65 },
  // the pressed posts, bars and hatch rims catch the light, the recesses and seams do not
  rib: { color: "#8b4e4a", roughness: 0.6 },
  // the round bars of the hatches and handles, worn lighter
  bar: { color: "#9f6861", roughness: 0.55 },
  shade: { color: "#4b2324", roughness: 0.8 },
  seam: { color: "#5e302f", roughness: 0.85 },
  roof: { color: "#ad5f56", roughness: 0.7 },
  roofSeam: { color: "#96504a", roughness: 0.8 },
  canopy: { color: "#a0574f", roughness: 0.65 },
  grate: { color: "#4d2625", roughness: 0.9 },
  beam: { color: "#2c3034", roughness: 0.8 },
  flap: { color: "#4e565e", roughness: 0.7 },
  flapRim: { color: "#383e45", roughness: 0.75 },
  bogie: { color: "#343334", roughness: 0.85 },
  bogieDark: { color: "#212122", roughness: 0.95 },
  axleCap: { color: "#454a50", roughness: 0.7 },
  underframe: { color: "#262527", roughness: 0.95 },
  spring: { color: "#403b39", roughness: 0.85 },
  steel: { color: "#575250", metallic: 0.2, roughness: 0.55 },
  wheel: { color: "#37322f", roughness: 0.85 },
  steelwork: { color: "#33302f", roughness: 0.8 },
  bufferHead: { color: "#5d3a37", metallic: 0.1, roughness: 0.6 },
  hose: { color: "#191919", roughness: 0.9 },
  hook: { color: "#ecd62f", roughness: 0.5 },
  signalRed: { color: "#d2281f", roughness: 0.5 },
  white: { color: "#eceae4", roughness: 0.6 },
  mark: { color: "#f1eee8", roughness: 0.5 },
  board: { color: "#2a3338", roughness: 0.6 },
  boardFaded: { color: "#46474c", roughness: 0.7 },
  boardInk: { color: "#a9b3b5", roughness: 0.6 },
};

const sideName = (s: number) => (s > 0 ? "right side" : "left side");
const endName = (e: number) => (e > 0 ? "front end" : "rear end");

/** A planar convex polygon facing along `n`, as a fan. */
function face(m: MeshBuilder, mat: string, p: Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, pts, n);
}

const area = (p: Pt[]): number => p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]!; return a + x * v - u * y; }, 0);

/** A flat plate in (x, y) between two planes of z: any simple outline, with an optional convex hole. */
function plate(m: MeshBuilder, mat: string, outline: Pt[], z0: number, z1: number, hole?: Pt[]): void {
  const out = area(outline) < 0 ? [...outline].reverse() : outline;
  const rings: Pt[][] = [out];
  let pieces: Pt[][] = [out];
  if (hole) {
    // cut in two through the hole's end points, each joined to the outline's nearest corner
    const h = area(hole) < 0 ? [...hole].reverse() : hole;
    rings.push([...h].reverse());
    const ends = [-1, 1].map((e) => h.reduce((b, p, i) => (e * p[0] > e * h[b]![0] + 1e-9 ? i : b), 0));
    const near = ends.map((j) => out.reduce((b, p, i) => (Math.hypot(p[0] - h[j]![0], p[1] - h[j]![1]) < Math.hypot(out[b]![0] - h[j]![0], out[b]![1] - h[j]![1]) - 1e-9 ? i : b), 0));
    const run = (r: Pt[], i: number, j: number): Pt[] => Array.from({ length: ((j - i + r.length) % r.length) + 1 }, (_, k) => r[(i + k) % r.length]!);
    pieces = [[...run(out, near[0]!, near[1]!), ...run(h, ends[0]!, ends[1]!).reverse()], [...run(out, near[1]!, near[0]!), ...run(h, ends[1]!, ends[0]!).reverse()]];
  }
  for (const poly of pieces) {
    const t = triangulate(poly);
    for (const [z, n] of [[Math.max(z0, z1), 1], [Math.min(z0, z1), -1]] as const) m.facets(mat, t.map((k): Vec3 => [poly[k]![0], poly[k]![1], z]), [0, 0, n]);
  }
  for (const r of rings)
    r.forEach(([x, y], k) => {
      const [u, v] = r[(k + 1) % r.length]!;
      m.facets(mat, [[x, y, z0], [u, v, z0], [u, v, z1], [x, y, z0], [u, v, z1], [x, y, z1]], [v - y, x - u, 0]);
    });
}

/** A flat bar in the side's plane from a to b (x, y), `w` wide, between |z| = z0 and z1 on side s. */
function flatBar(m: MeshBuilder, mat: string, s: number, a: Pt, b: Pt, w: number, z0: number, z1: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [((b[1] - a[1]) / l) * (w / 2), (-(b[0] - a[0]) / l) * (w / 2)];
  m.slab(mat, [[a[0] + nx, a[1] + ny, s * z1], [b[0] + nx, b[1] + ny, s * z1], [b[0] - nx, b[1] - ny, s * z1], [a[0] - nx, a[1] - ny, s * z1]], [0, 0, s * (z0 - z1)]);
}

/** A raised bar on side s over x0..x1, y0..y1 from |z| = a out to b: its face and edges, without the back nothing sees. */
function rise(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void {
  const [l, r] = [Math.min(x0, x1), Math.max(x0, x1)];
  face(m, mat, [[l, y0, s * b], [r, y0, s * b], [r, y1, s * b], [l, y1, s * b]], [0, 0, s]);
  for (const [x, n] of [[l, -1], [r, 1]] as Pt[]) face(m, mat, [[x, y0, s * a], [x, y0, s * b], [x, y1, s * b], [x, y1, s * a]], [n, 0, 0]);
  for (const [y, n] of [[y0, -1], [y1, 1]] as Pt[]) face(m, mat, [[l, y, s * a], [r, y, s * a], [r, y, s * b], [l, y, s * b]], [0, n, 0]);
}

/** A flat strip on side s at |z| = z: a seam, a flange too thin to stand out. */
const strip = (m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z: number): void =>
  face(m, mat, [[x0, y0, s * z], [x1, y0, s * z], [x1, y1, s * z], [x0, y1, s * z]], [0, 0, s]);

/** The shadow in the corner of an angle iron from a to b, `w` wide at |z| = z on side s. */
function cornerShade(m: MeshBuilder, s: number, a: Pt, b: Pt, w: number, z: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [((b[1] - a[1]) / l) * (w / 2), (-(b[0] - a[0]) / l) * (w / 2)];
  face(m, "seam", [[a[0] + nx, a[1] + ny, s * z], [b[0] + nx, b[1] + ny, s * z], [b[0] - nx, b[1] - ny, s * z], [a[0] - nx, a[1] - ny, s * z]], [0, 0, s]);
}

/** A thin rod bent through points, three-sided, closed at its ends where they show. */
const wire = (m: MeshBuilder, mat: string, p: Vec3[], r: number, ends = false): void => rods(m, mat, p, r, 3, ends);

// --- the body -----------------------------------------------------------------------------------

/** The roof's arc from the +z eave over to the -z one, its radius `d` larger: (z, y). */
function roofArc(d: number, n: number): Pt[] {
  const [half, rise] = [HADGS.skin + 0.005, HADGS.ridge - HADGS.eave];
  const R = (half * half + rise * rise) / (2 * rise);
  const a = Math.asin(half / R);
  return Array.from({ length: n + 1 }, (_, i): Pt => { const t = a - (2 * a * i) / n; return [(R + d) * Math.sin(t), HADGS.ridge - R + (R + d) * Math.cos(t)]; });
}
/** The roof's height at |z|. */
const roofY = (z: number): number => {
  const [half, rise] = [HADGS.skin + 0.005, HADGS.ridge - HADGS.eave];
  const R = (half * half + rise * rise) / (2 * rise);
  return HADGS.ridge - R + Math.sqrt(R * R - z * z);
};

function shell(m: MeshBuilder): void {
  const [X, Z, y0, y1] = [HADGS.end, HADGS.skin, 0.98, HADGS.eave];
  m.scope("shell", () => {
    for (const s of [-1, 1]) face(m, "body", [[-X, y0, s * Z], [X, y0, s * Z], [X, y1, s * Z], [-X, y1, s * Z]], [0, 0, s]);
    const arc = roofArc(-0.015, 12);
    for (const e of [-1, 1]) face(m, "body", [[e * X, y0, Z], ...arc.map(([z, y]): Vec3 => [e * X, y, z]), [e * X, y0, -Z]], [e, 0, 0]);
    face(m, "shade", [[-X, y0, -Z], [X, y0, -Z], [X, y0, Z], [-X, y0, Z]], [0, -1, 0]);
  });
  m.scope("roof", () => {
    const L = X + 0.035;
    const [o, i] = [roofArc(0, 12), roofArc(-0.03, 12)];
    for (let k = 0; k < 12; k++) {
      const [a, b, c, d] = [o[k]!, o[k + 1]!, i[k]!, i[k + 1]!];
      face(m, "roof", [[-L, a[1], a[0]], [L, a[1], a[0]], [L, b[1], b[0]], [-L, b[1], b[0]]], [0, a[0] + b[0] === 0 ? 1 : Math.abs(a[0] - b[0]), (a[0] + b[0]) * 0.2]);
      for (const e of [-1, 1]) {
        face(m, "roofSeam", [[e * L, a[1], a[0]], [e * L, b[1], b[0]], [e * L, d[1], d[0]], [e * L, c[1], c[0]]], [e, 0, 0]);
        face(m, "roofSeam", [[e * L, c[1], c[0]], [e * L, d[1], d[0]], [e * X, d[1], d[0]], [e * X, c[1], c[0]]], [0, -1, 0]);
      }
    }
    // the eaves' angle over the side sheets
    for (const s of [-1, 1]) m.slab("roof", [[-L, 3.505, s * 1.274], [L, 3.505, s * 1.274], [L, 3.505, s * 1.312], [-L, 3.505, s * 1.312]], [0, 0.038, 0]);
  });
  m.scope("roof seams", () => {
    // the joints of the roof sheets, bent over the arc
    const p = roofArc(0.006, 12);
    for (const x of [6.8, 4.4, 2.0, 0.6, -1.75, -3.6, -6.0])
      for (let k = 0; k < 12; k++) {
        const [a, b] = [p[k]!, p[k + 1]!];
        face(m, "roofSeam", [[x - 0.011, a[1], a[0]], [x + 0.011, a[1], a[0]], [x + 0.011, b[1], b[0]], [x - 0.011, b[1], b[0]]], [0, 1, (a[0] + b[0]) * 0.2]);
      }
  });
}

/** A side hatch between x0 and x1: the pressed panel with its rim and crossed bars, its guides and the Y-shaped handle. */
function sideHatch(m: MeshBuilder, s: number, x0: number, x1: number): void {
  const [y0, y1, z] = [2.68, 3.2, 1.322];
  const mid = (x0 + x1) / 2;
  m.scope("panel", () => {
    rise(m, "body", s, x0 + 0.02, x1 - 0.02, y0, y1, 1.265, z);
    rise(m, "shade", s, x0, x1, y0 - 0.035, y0 - 0.01, 1.265, 1.34);
    for (const x of [x0, x1]) strip(m, "seam", s, x - 0.02, x + 0.018, 2.27, 3.24, 1.3);
  });
  m.scope("X brace", () => {
    const [a, b, d, e] = [x0 + 0.045, x1 - 0.045, y0 + 0.03, y1 - 0.03];
    const Z = s * z;
    wire(m, "bar", [[a, d, Z], [b, d, Z], [b, e, Z], [a, e, Z], [a, d, Z]], 0.019);
    wire(m, "bar", [[a + 0.012, d + 0.012, Z], [b - 0.012, e - 0.012, Z]], 0.015);
    m.rod("rib", [a + 0.012, e - 0.012, s * (z + 0.002)], [b - 0.012, d + 0.012, s * (z + 0.002)], 0.012, 4, false);
  });
  m.scope("handle", () => {
    const Z = s * 1.315;
    for (const k of [-1, 1]) {
      wire(m, "bar", [[mid + k * 0.21, 2.65, Z], [mid, 2.38, Z]], 0.015);
    }
    wire(m, "bar", [[mid, 2.39, Z], [mid, 1.88, Z], [mid + 0.015, 1.74, s * 1.345]], 0.015, true);
    rise(m, "shade", s, mid - 0.045, mid + 0.045, 1.87, 1.91, 1.265, 1.335);
  });
}

/** A sliding door: the framed leaf with two stiffeners, its cross rails, rollers, handles and the discharge flaps below. e: +1 the one at +x. */
function door(m: MeshBuilder, s: number, e: number): void {
  const D = HADGS.door;
  const Z = D.z;
  m.scope("leaf", () => rise(m, "body", s, e * D.x0, e * D.x1, D.y0, D.y1, 1.26, Z));
  m.scope("frame", () => {
    m.scope("inner upright", () => rise(m, "rib", s, e * (D.x0 - 0.004), e * (D.x0 + 0.06), D.y0, D.y1, Z - 0.002, Z + 0.022));
    m.scope("outer upright", () => rise(m, "rib", s, e * (D.x1 - 0.06), e * (D.x1 + 0.004), D.y0, D.y1, Z - 0.002, Z + 0.022));
    [3.6, 4.5].forEach((x, k) => m.scope(`stiffener ${k + 1}`, () => {
      rise(m, "rib", s, e * (x - 0.045), e * (x + 0.045), D.y0, 3.25, Z - 0.002, Z + 0.055);
      strip(m, "seam", s, e * (x - 0.085), e * (x + 0.085), D.y0, 3.24, Z + 0.006);
    }));
    strip(m, "seam", s, e * (D.x0 + 0.06), e * (D.x1 - 0.06), 3.25, 3.262, Z + 0.015);
    for (const [a, b] of [[D.x0 + 0.06, 3.515], [4.585, D.x1 - 0.06]] as Pt[]) for (const y of [1.75, 2.11]) strip(m, "seam", s, e * a, e * b, y - 0.012, y + 0.012, Z + 0.01);
  });
  m.scope("hangers", () => {
    for (const [x, d] of [[D.x0 + 0.03, 1], [D.x1 - 0.03, -1]] as Pt[])
      m.slab("rib", [[e * (x - d * 0.02), 3.32, s * (Z + 0.034)], [e * (x + d * 0.11), 3.32, s * (Z + 0.034)], [e * (x + d * 0.03), 3.13, s * (Z + 0.034)], [e * (x - d * 0.02), 3.13, s * (Z + 0.034)]], [0, 0, -s * 0.012]);
  });
  m.scope("handles", () => {
    const loop = (x: number, y0: number, y1: number) => wire(m, "bar", [[e * x, y0, s * Z], [e * x, y0, s * (Z + 0.07)], [e * x, y1, s * (Z + 0.07)], [e * x, y1, s * Z]], 0.015, true);
    loop(5.27, 2.2, 2.5);
    loop(5.27, 1.4, 1.62);
    loop(2.87, 2.3, 2.55);
    // the locking bar across the outer post, with its lug and the upright that draws it
    wire(m, "bar", [[e * 5.47, 1.77, s * 1.485], [e * 4.86, 1.77, s * 1.485], [e * 4.84, 1.83, s * 1.485]], 0.018, true);
    rise(m, "shade", s, e * 4.9, e * 5.36, 1.68, 1.735, Z - 0.002, Z + 0.03);
    rise(m, "rib", s, e * 5.39, e * 5.47, 1.73, 1.81, 1.36, 1.5);
    rise(m, "rib", s, e * 5.38, e * 5.48, 2.26, 2.32, 1.36, 1.47);
    wire(m, "bar", [[e * 5.53, 1.46, s * 1.3], [e * 5.53, 1.48, s * 1.4], [e * 5.53, 2.46, s * 1.4], [e * 5.53, 2.49, s * 1.3]], 0.019, true);
  });
  m.scope("discharge flaps", () => {
    const [a, b] = [2.71, 5.43];
    // the trunk behind them, the tube over them, the flaps leaning out, three to a door
    strip(m, "shade", s, e * a, e * b, 1.045, 1.24, 1.4);
    m.rod("rib", [e * a, 1.262, s * 1.435], [e * b, 1.262, s * 1.435], 0.026, 6);
    m.rod("rib", [e * (a - 0.03), 1.2, s * 1.465], [e * (b + 0.03), 1.2, s * 1.465], 0.014, 5, false);
    ([[a + 0.01, 3.585], [3.61, 4.49], [4.515, b - 0.01]] as Pt[]).forEach(([x0, x1], k) => m.scope(`flap ${k + 1}`, () => {
      m.slab("body", [[e * x0, 1.225, s * 1.42], [e * x1, 1.225, s * 1.42], [e * x1, 1.06, s * 1.472], [e * x0, 1.06, s * 1.472]], [0, -0.006, -s * 0.03]);
      rise(m, "rib", s, e * x0, e * x1, 1.035, 1.06, 1.43, 1.478);
      for (const x of [x0 + 0.2, x1 - 0.2]) strip(m, "rib", s, e * (x - 0.02), e * (x + 0.02), 1.13, 1.225, 1.48);
    }));
    [3.13, 4.03, 4.92].forEach((x, k) => m.scope(`lever ${k + 1}`, () => {
      m.slab("hook", [[e * x - 0.016, 1.2, s * 1.498], [e * x + 0.016, 1.2, s * 1.498], [e * x + 0.016, 1.43, s * 1.508], [e * x - 0.016, 1.43, s * 1.508]], [0, 0, -s * 0.018]);
      strip(m, "hook", s, e * x + 0.016, e * x + 0.06, 1.325, 1.355, 1.495);
      m.slab("signalRed", [[e * x - 0.12, 0.965, s * 1.45], [e * x - 0.11, 0.935, s * 1.45], [e * x + 0.03, 0.995, s * 1.45], [e * x + 0.02, 1.02, s * 1.45]], [0, 0, -s * 0.02]);
    }));
    rise(m, "hook", s, e * 4.53, e * 4.61, 0.985, 1.01, 1.3, 1.4);
  });
}

function bodySide(m: MeshBuilder, s: number): void {
  const P = HADGS.post, K = HADGS.skin;
  m.scope("posts", () => {
    const xs = [...HADGS.posts.map((x) => -x).reverse(), ...HADGS.posts];
    xs.forEach((x, i) => {
      const a = Math.abs(x);
      const [y0, y1, w] = a > 7 ? [0.962, 3.43, 0.062] : a > 6 ? [0.971, 3.43, 0.05] : a > 2 ? [0.715, 3.32, 0.05] : [0.945, 3.32, 0.055];
      m.scope(`post ${i + 1}`, () => {
        rise(m, "rib", s, x - w, x + w, y0, y1, a > 7 ? 1.24 : K - 0.005, P);
        // the flanges it is bolted on by
        if (a < 7) strip(m, "seam", s, x - w - 0.035, x + w + 0.035, 1.1, y1 - 0.02, K + 0.008);
      });
    });
  });
  m.scope("sheet rails", () => {
    // the strip the side sheets end on, the angle over the solebar, the cross rail over the hatches
    for (const [a, b] of [[-7.46, -6.48], [-6.38, -5.47], [-2.67, -1.775], [-1.665, -0.575], [-0.465, 0.465], [0.575, 1.665], [1.775, 2.67], [5.47, 6.38], [6.48, 7.46]] as Pt[]) {
      strip(m, "seam", s, a, b, 1.1, 1.165, K + 0.016);
      if (Math.abs(a + b) > 13) rise(m, "rib", s, a, b, 3.225, 3.29, K - 0.005, 1.35);
      else if (Math.abs(a + b) < 3 && Math.abs(a + b) > 1) rise(m, "rib", s, a, b, 3.235, 3.3, K - 0.005, 1.33);
      const bay = Math.abs(a + b) / 2;
      if ((bay > 2 && bay < 2.5) || (bay > 5.5 && bay < 6.2)) for (const y of bay < 3 ? [1.43, 2.75] : [2.75]) strip(m, "seam", s, a, b, y - 0.01, y + 0.01, K + 0.007);
    }
  });
  m.scope("diagonals", () => {
    // an angle iron each: the flat leg on the sheets, the other standing out along its lower edge
    for (const e of [-1, 1])
      for (const [lo, hi] of [[[5.49, 1.1], [6.36, 3.4]], [[1.8, 1.1], [2.65, 3.29]]] as Array<[Pt, Pt]>) {
        const [a, b]: Pt[] = [[e * lo[0], lo[1]], [e * hi[0], hi[1]]];
        flatBar(m, "rib", s, a!, b!, 0.12, K - 0.004, K + 0.022);
        cornerShade(m, s, [a![0] + e * 0.005, a![1]], [b![0] + e * 0.005, b![1]], 0.045, K + 0.028);
        flatBar(m, "rib", s, [a![0] - e * 0.035, a![1] + 0.013], [b![0] - e * 0.035, b![1] + 0.013], 0.02, K + 0.02, P - 0.012);
      }
  });
  m.scope("hatches", () => {
    ([[-7.44, -6.51], [-1.64, -0.61], [0.61, 1.64], [6.51, 7.44]] as Pt[]).forEach(([a, b], k) => m.scope(`hatch ${k + 1}`, () => sideHatch(m, s, a, b)));
  });
  m.scope("centre latch", () => {
    for (const y of [2.19, 2.42])
      rise(m, "rib", s, -0.465, 0.465, y, y + 0.06, K - 0.005, 1.345);
    for (const x of [-0.075, 0.055]) m.slab("rib", [[x, 2.17, s * 1.34], [x, 2.5, s * 1.34], [x, 2.5, s * 1.45], [x, 2.27, s * 1.45], [x, 2.17, s * 1.39]], [0.022, 0, 0]);
    rise(m, "bar", s, -0.053, 0.055, 2.22, 2.47, 1.34, 1.425);
    m.rod("rib", [-0.13, 2.4, s * 1.4], [0.12, 2.4, s * 1.4], 0.022, 6);
  });
  for (const e of [-1, 1]) m.scope(`door ${e < 0 ? 1 : 2}`, () => door(m, s, e));
  m.scope("canopy", () => {
    // the hood over the doors' top rail, folded down at its edge
    const ring: Ring = ([[1.265, 3.44], [1.4, 3.435], [1.5, 3.395], [1.53, 3.315], [1.515, 3.31], [1.265, 3.325]] as Pt[]).map(([z, y]): Pt => [s * z, y]);
    m.sweep("canopy", "x", ring, -5.45, ring, 5.45);
  });
}

/** The solebar of one side: deep under the doors, stepped up to the ends and the middle, and the ledge between the doors. */
function solebar(m: MeshBuilder, s: number): void {
  const under: Pt[] = [[-7.56, 0.965], [-6.4, 0.965], [-5.45, 0.7], [-2.65, 0.7], [-1.73, 0.935], [1.73, 0.935], [2.65, 0.7], [5.45, 0.7], [6.4, 0.965], [7.56, 0.965]];
  m.scope("web", () => plate(m, "body", [...under, [7.56, 1.105], [-7.56, 1.105]], s * 1.205, s * 1.29));
  m.scope("flange", () => {
    for (let i = 0; i + 1 < under.length; i++) {
      const [a, b] = [under[i]!, under[i + 1]!];
      const P = (p: Pt, dy: number, z: number): Vec3 => [p[0], p[1] + dy, s * z];
      const lean = b[1] - a[1], run = b[0] - a[0];
      face(m, "rib", [P(a, -0.004, 1.18), P(b, -0.004, 1.18), P(b, -0.004, 1.345), P(a, -0.004, 1.345)], [lean, -run, 0]);
      face(m, "rib", [P(a, 0.014, 1.285), P(b, 0.014, 1.285), P(b, 0.014, 1.345), P(a, 0.014, 1.345)], [-lean, run, 0]);
      face(m, "rib", [P(a, -0.004, 1.345), P(b, -0.004, 1.345), P(b, 0.014, 1.345), P(a, 0.014, 1.345)], [0, 0, s]);
    }
  });
  m.scope("ledge", () => {
    rise(m, "rib", s, -2.66, 2.66, 1.05, 1.09, 1.4, 1.45);
    m.slab("shade", [[-2.66, 1.06, s * 1.285], [2.66, 1.06, s * 1.285], [2.66, 1.06, s * 1.4], [-2.66, 1.06, s * 1.4]], [0, 0.02, 0]);
    for (let k = -3; k <= 3; k++) rise(m, "rib", s, k * 0.8 - 0.022, k * 0.8 + 0.022, 1.0, 1.05, 1.285, 1.43);
  });
  m.scope("steps", () => {
    // the framed step under each door's outer half
    for (const e of [-1, 1]) {
      for (const x of [4.53, 5.12]) rise(m, "rib", s, e * x - 0.028, e * x + 0.028, 0.49, 0.88, 1.37, 1.425);
      rise(m, "rib", s, e * 4.502, e * 5.148, 0.45, 0.49, 1.35, 1.425);
      rise(m, "rib", s, e * 4.558, e * 5.092, 0.8, 0.84, 1.28, 1.42);
    }
  });
  m.scope("tow hooks", () => {
    const horn: Pt[] = [[-0.075, 0.88], [0.075, 0.88], [0.075, 0.8], [0.038, 0.765], [0.038, 0.715], [0.09, 0.725], [0.12, 0.755], [0.105, 0.68], [0.05, 0.65], [-0.05, 0.65], [-0.105, 0.68], [-0.12, 0.755], [-0.09, 0.725], [-0.038, 0.715], [-0.038, 0.765], [-0.075, 0.8]];
    for (const e of [-1, 1]) {
      plate(m, "hook", horn.map(([x, y]): Pt => [e * 6.13 + x, y]), s * 1.35, s * 1.385);
      rise(m, "rib", s, e * 6.13 - 0.1, e * 6.13 + 0.1, 0.88, 0.95, 1.29, 1.37);
    }
  });
}

/** A valve's small yellow handwheel on side s: a flat ring and the spindle back to |z| = 1.15. */
function valveWheel(m: MeshBuilder, s: number, x: number, y: number): void {
  const at = (k: number, d: number): Vec3 => [x + d * Math.cos((k * Math.PI) / 4), y + d * Math.sin((k * Math.PI) / 4), s * 1.42];
  for (let k = 0; k < 8; k++) for (const d of [-1, 1]) face(m, "hook", [at(k, 0.066), at(k + 1, 0.066), at(k + 1, 0.098), at(k, 0.098)], [0, 0, d]);
  wire(m, "beam", [[x, y, s * 1.15], [x, y, s * 1.4]], 0.016);
  strip(m, "hook", s, x - 0.07, x + 0.07, y - 0.008, y + 0.008, 1.418);
}

/** The brake handwheel on side s: the rim, its spokes and the spindle back to |z| = z0. */
function handwheel(m: MeshBuilder, mat: string, s: number, x: number, y: number, z: number, z0: number, r: number, t: number, sides: number, spokes: number): void {
  const at = (a: number, d: number): Vec3 => [x + d * Math.cos(a), y + d * Math.sin(a), s * z];
  for (let k = 0; k < sides; k++) m.rod(mat, at((2 * Math.PI * k) / sides, r), at((2 * Math.PI * (k + 1)) / sides, r), t, 3, false);
  for (let k = 0; k < spokes; k++) m.rod(mat, at((2 * Math.PI * k) / spokes + 0.4, 0.01), at((2 * Math.PI * k) / spokes + 0.4, r), t * 0.62, 3, false);
  m.rod("rib", [x, y, s * z0], [x, y, s * (z + 0.012)], t * 1.3, 4, false);
}

// --- roof ------------------------------------------------------------------------------------------

/** The hatches, the grating walkway beside them on its brackets, and the grab hoops at the ladder. */
function roofGear(c: Wagon): void {
  const m = c.m;
  const W = HADGS.walkway;
  HADGS.hatches.forEach((x, k) => m.scope(`hatch ${k + 1}`, () => {
    m.prism("roof", ngon(12, 0.28, 0, x, 0.02), 3.93, 4.02, false);
    m.prism("canopy", ngon(12, 0.33, 0, x, 0.02), 4.02, 4.045, false);
    m.loft("canopy", ngon(12, 0.33, 0, x, 0.02), 4.045, ngon(12, 0.24, 0, x, 0.02), 4.07);
    face(m, "shade", ngon(12, 0.33, 0, x, 0.02).map(([a, b]): Vec3 => [a, 4.02, b]), [0, -1, 0]);
    for (const d of [-0.14, 0.14]) c.box("rib", x - 0.42, x - 0.24, 4.03, 4.085, d, d + 0.04);
    wire(m, "rib", [[x - 0.4, 4.05, -0.16], [x - 0.4, 4.05, 0.2]], 0.014);
    wire(m, "rib", [[x + 0.3, 4.05, -0.06], [x + 0.41, 4.05, -0.05], [x + 0.41, 4.05, 0.09], [x + 0.3, 4.05, 0.1]], 0.012);
  }));
  m.scope("walkway", () => {
    const [cut, half] = [0.415, 0.43];
    const wide: Pt[] = [], narrow: Pt[] = [];
    let from: number = W.x0;
    for (const x of HADGS.hatches) {
      wide.push([from, x - half]);
      narrow.push([x - half, x + half]);
      from = x + half;
    }
    wide.push([from, W.x1]);
    const grid = (x0: number, x1: number, zi: number) => {
      const [y, zo] = [W.y, W.z1];
      c.box("grate", x0, x1, y - 0.02, y, -zo + 0.012, -zi - 0.012);
      // the grating's bars: strips just over the dark plate
      const nx = Math.max(1, Math.round((x1 - x0) / 0.14));
      const pts: Vec3[] = [];
      const strip = (a: number, b: number, z0: number, z1: number, h: number) => pts.push([a, h, z0], [b, h, z0], [b, h, z1], [a, h, z0], [b, h, z1], [a, h, z1]);
      for (let i = 1; i < nx; i++) { const x = x0 + ((x1 - x0) * i) / nx; strip(x - 0.011, x + 0.011, -zo + 0.03, -zi - 0.03, y + 0.007); }
      m.facets("canopy", pts, [0, 1, 0]);
      const nz = Math.round((zo - zi) / 0.11);
      const long: Vec3[] = [];
      for (let i = 1; i < nz; i++) { const z = -zi - ((zo - zi) * i) / nz; long.push([x0 + 0.02, y + 0.013, z - 0.009], [x1 - 0.02, y + 0.013, z - 0.009], [x1 - 0.02, y + 0.013, z + 0.009], [x0 + 0.02, y + 0.013, z - 0.009], [x1 - 0.02, y + 0.013, z + 0.009], [x0 + 0.02, y + 0.013, z + 0.009]); }
      m.facets("canopy", long, [0, 1, 0]);
      c.box("canopy", x0, x1, y - 0.035, y + 0.025, -zi - 0.018, -zi);
      c.box("canopy", x0, x1, y - 0.035, y + 0.025, -zo, -zo + 0.018);
    };
    m.scope("grating", () => { for (const [a, b] of wide) if (b - a > 0.05) grid(a, b, W.z0); });
    m.scope("grating beside the hatches", () => { for (const [a, b] of narrow) grid(a, b, cut); });
    m.scope("crossbars", () => {
      for (const [a, b] of narrow) for (const x of [a, b]) c.box("canopy", x - 0.012, x + 0.012, W.y - 0.034, W.y + 0.024, -cut + 0.001, -W.z0 - 0.019);
      for (const x of [W.x0, W.x1]) c.box("canopy", x - 0.01, x + 0.01, W.y - 0.034, W.y + 0.024, -W.z1 + 0.019, -W.z0 - 0.019);
    });
    m.scope("brackets", () => {
      for (const x of [7.45, 6.47, 4.43, 2.75, 1.07, -1.01, -2.68, -4.34, -6.3]) {
        c.box("rib", x - 0.02, x + 0.02, roofY(0.66) - 0.02, W.y - 0.036, -0.715, -0.665);
      }
    });
  });
  m.scope("grab hoops", () => {
    for (const z of [-0.03, -0.75]) wire(m, "rib", [[6.98, roofY(z) - 0.01, z], [6.98, 4.17, z], [7.02, 4.2, z], [7.26, 4.2, z], [7.3, 4.17, z], [7.3, roofY(z) - 0.01, z]], 0.014);
  });
}

// --- the ends ------------------------------------------------------------------------------------

function wagonEnd(c: Wagon, e: number): void {
  const m = c.m;
  const X = (d: number) => e * (HADGS.end + d);
  // the reader's right at this end is -z from +x, +z from -x
  const R = (u: number) => -e * u;
  const endStrip = (z0: number, z1: number, y0: number, y1: number, d: number, mat = "seam") => face(m, mat, [[X(d), y0, z0], [X(d), y0, z1], [X(d), y1, z1], [X(d), y1, z0]], [e, 0, 0]);
  m.scope("wall", () => {
    for (const z of [-0.6, 0.6]) {
      c.box("rib", X(-0.005), X(0.155), 1.14, 3.41, z - 0.05, z + 0.05);
      endStrip(z - 0.1, z + 0.1, 1.25, 3.375, 0.006);
    }
    for (const [a, b] of [[-1.24, -0.7], [-0.5, 0.5], [0.7, 1.24]] as Pt[]) {
      endStrip(a, b, 3.375, 3.4, 0.006);
      endStrip(a, b, 1.2, 1.25, 0.006);
    }
    for (const s of [-1, 1]) c.box("rib", X(-0.005), X(0.034), 1.21, 3.43, s * 1.2, s * 1.362);
  });
  m.scope("buffer beam", () => {
    c.box("body", X(-0.05), X(0.04), 0.83, 1.2, -1.32, 1.32);
    c.box("rib", X(0.04), X(0.058), 0.9, 1.19, -0.3, 0.3);
    c.box("shade", X(0.058), X(0.062), 0.98, 1.1, -0.11, 0.11);
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      wire(m, "rib", [[X(0), 1.47, s * 1.22], [X(0.1), 1.5, s * 1.22], [X(0.1), 2.3, s * 1.22], [X(0), 2.33, s * 1.22]], 0.015);
      wire(m, "rib", [[X(0), 2.36, s * 1.16], [X(0.09), 2.36, s * 1.13], [X(0.09), 2.36, s * 0.76], [X(0), 2.36, s * 0.72]], 0.014, true);
    }
  });
  m.scope("lamp brackets", () => {
    for (const s of [-1, 1]) {
      c.box("rib", X(-0.005), X(0.05), 1.5, 1.58, s * 0.94, s * 1.12);
      endStrip(s * 0.97, s * 1.05, 1.505, 1.575, 0.057, "signalRed");
    }
  });
  m.scope("steps", () => {
    const tread = (x0: number, x1: number, y: number, z0: number, z1: number) => {
      const [a, b] = [Math.min(x0, x1), Math.max(x0, x1)];
      c.box("shade", a, b, y, y + 0.03, z0, z1);
      for (let k = 1; k < 5; k++) { const x = a + ((b - a) * k) / 5; face(m, "rib", [[x - 0.01, y + 0.036, z0 + 0.01], [x + 0.01, y + 0.036, z0 + 0.01], [x + 0.01, y + 0.036, z1 - 0.01], [x - 0.01, y + 0.036, z1 - 0.01]], [0, 1, 0]); }
    };
    for (const s of [-1, 1]) {
      const [i, o] = [Math.min(s * 0.74, s * 1.1), Math.max(s * 0.74, s * 1.1)];
      // the upper one over the buffer, the lower one on its bent plate below the beam's end, both edged in yellow
      tread(X(0), X(0.17), 1.27, i, o);
      c.box("hook", X(0.17), X(0.18), 1.262, 1.315, i, o);
      endStrip(i, o, 1.3, 1.37, 0.01, "rib");
      const [p, q] = [Math.min(s * 1.02, s * 1.42), Math.max(s * 1.02, s * 1.42)];
      tread(X(0.07), X(0.34), 0.5, p, q);
      c.box("hook", X(0.34), X(0.35), 0.49, 0.53, p, q);
      m.slab("rib", [[X(0.045), 1.1, s * 1.16], [X(0.045), 1.1, s * 1.29], [X(0.12), 0.8, s * 1.3], [X(0.12), 0.8, s * 1.17]], [e * 0.016, 0, 0]);
      m.slab("rib", [[X(0.12), 0.8, s * 1.17], [X(0.12), 0.8, s * 1.3], [X(0.12), 0.51, s * 1.33], [X(0.12), 0.51, s * 1.2]], [e * 0.016, 0, 0]);
    }
  });
  if (e > 0)
    m.scope("ladder", () => {
      const [z0, z1, x] = [0.15, -0.26, X(0.19)];
      for (const z of [z0, z1]) {
        c.box("rib", x - 0.012, x + 0.012, 1.8, 4.12, z - 0.024, z + 0.024);
        // the stiles bend over as hooks onto the roof
        wire(m, "rib", [[x, 4.1, z], [x, 4.23, z], [x - 0.16, 4.25, z], [x - 0.2, 4.19, z]], 0.018, true);
        for (const y of [1.9, 3.3]) c.box("rib", X(-0.005), x - 0.013, y - 0.02, y + 0.02, z - 0.014, z + 0.014);
      }
      for (let k = 0; k < 8; k++) m.rod("rib", [x, 1.84 + k * 0.298, z1 + 0.024], [x, 1.84 + k * 0.298, z0 - 0.024], 0.017, 4, false);
      m.scope("footboard", () => {
        c.box("rib", X(0), X(0.16), 1.47, 1.5, -0.46, 0.46);
      });
    });
  m.scope("buffers", () => {
    const [beam, head] = [HADGS.end + 0.04, HADGS.length / 2];
    for (const z of [-0.875, 0.875]) {
      const seg = (mat: string, r0: number, r1: number, a: number, b: number, n = 12) => m.sweep(mat, "x", ngon(n, r0, 0, z, 1.05), e * a, ngon(n, r1, 0, z, 1.05), e * b, false);
      c.box("rib", e * beam, e * (beam + 0.022), 0.87, 1.23, z - 0.18, z + 0.18);
      seg("steelwork", 0.16, 0.16, beam + 0.02, beam + 0.1);
      seg("body", 0.16, 0.15, beam + 0.1, head - 0.17);
      seg("body", 0.15, 0.11, head - 0.17, head - 0.169);
      seg("bufferHead", 0.13, 0.13, head - 0.18, head - 0.05, 8);
      // the heads are wide plates with rounded corners, slightly domed
      const plateRing = (w: number, h: number): Ring => ([[1, 0.45], [0.72, 1], [-0.72, 1], [-1, 0.45], [-1, -0.45], [-0.72, -1], [0.72, -1], [1, -0.45]] as Pt[]).map(([a, b]): Pt => [z + a * w, 1.05 + b * h]);
      m.sweep("bufferHead", "x", plateRing(0.235, 0.18), e * (head - 0.055), plateRing(0.235, 0.18), e * (head - 0.02));
      m.sweep("bufferHead", "x", plateRing(0.235, 0.18), e * (head - 0.02), plateRing(0.15, 0.1), e * head);
      const g = Math.sign(z);
      wire(m, "steelwork", [[X(0.03), 0.86, g * 1.16], [X(0.12), 0.7, g * 1.12], [X(0.12), 0.7, g * 0.64], [X(0.03), 0.86, g * 0.6]], 0.017);
    }
  });
  m.scope("coupling", () => {
    const Y = (d: number) => e * (HADGS.end + 0.06 + d);
    c.box("steelwork", Y(0.002), Y(0.26), 0.98, 1.1, -0.05, 0.05);
    m.slab("steelwork", [[Y(0.24), 0.98, 0.03], [Y(0.36), 0.94, 0.03], [Y(0.38), 1.12, 0.03], [Y(0.24), 1.1, 0.03]], [0, 0, -0.06]);
    wire(m, "steelwork", [[Y(0.28), 1.0, 0.07], [Y(0.24), 0.7, 0.07], [Y(0.2), 0.46, 0.045], [Y(0.2), 0.46, -0.045], [Y(0.24), 0.7, -0.07], [Y(0.28), 1.0, -0.07]], 0.024);
    for (const k of [-1, 1]) {
      m.rod("signalRed", [Y(-0.03), 0.92, k * 0.4], [Y(0.06), 0.92, k * 0.4], 0.032, 5, false);
      wire(m, "hose", [[Y(0.04), 0.92, k * 0.4], [Y(0.18), 0.83, k * 0.4], [Y(0.2), 0.56, k * 0.4], [Y(0.12), 0.42, k * 0.3], [Y(0.05), 0.46, k * 0.18]], 0.028);
    }
  });
  m.scope("notes", () => {
    // on the panel at the reader's left: the ramp mark, the load of the contact wire and the works table
    const x = X(0.006), n: Vec3 = [e, 0, 0];
    const Q = (u: number, y: number): Vec3 => [x, y, R(u)];
    const bar = (a: number, y0: number, b: number, y1: number) => face(m, "mark", [Q(a, y0), Q(b, y0), Q(b, y1), Q(a, y1)], n);
    const frame = (a: number, y0: number, b: number, y1: number) => { bar(a, y0, b, y0 + 0.008); bar(a, y1 - 0.008, b, y1); bar(a, y0 + 0.008, a + 0.008, y1 - 0.008); bar(b - 0.008, y0 + 0.008, b, y1 - 0.008); };
    const word = (str: string, u: number, y: number, h: number) => m.facets("mark", strokeText(str, 0, y, h, h * 0.52, h * 0.14, false, h * 0.15).map(([a, v]) => Q(u + a, v)), n);
    frame(-1.06, 1.83, -0.95, 1.94);
    word("11", -1.042, 1.855, 0.06);
    word("0.25 CU", -1.12, 1.62, 0.04);
    [[-1.15, 1.665], [-1.07, 1.695], [-0.97, 1.695], [-0.89, 1.665]].forEach((p, i, q) => { const o = q[i + 1]; if (o) face(m, "mark", [Q(p[0]!, p[1]!), Q(o[0]!, o[1]!), Q(o[0]!, o[1]! + 0.012), Q(p[0]!, p[1]! + 0.012)], n); });
    frame(-1.17, 1.33, -0.76, 1.455);
    for (const y of [1.369, 1.409]) bar(-1.162, y, -0.768, y + 0.006);
    for (const u of [-1.08, -0.99, -0.87]) bar(u, 1.338, u + 0.006, 1.369);
  });
}

// --- under the floor -----------------------------------------------------------------------------

/** One discharge chute on side s: the sloping trunk from the floor out over the rail and the hinged flap that closes it. */
function chute(c: Wagon, s: number, x: number, half: number): void {
  const m = c.m;
  const ring: Ring = ([[0.42, 0.95], [1.19, 0.95], [1.19, 0.77], [1.06, 0.38], [0.42, 0.7]] as Pt[]).map(([z, y]): Pt => [s * z, y]);
  m.sweep("beam", "x", ring, x - half, ring, x + half);
  m.slab("flap", [[x - half + 0.02, 0.735, s * 1.215], [x + half - 0.02, 0.735, s * 1.215], [x + half - 0.02, 0.385, s * 1.095], [x - half + 0.02, 0.385, s * 1.095]], [0, 0.008, -s * 0.026]);
  m.rod("flapRim", [x - half - 0.05, 0.775, s * 1.225], [x + half + 0.05, 0.775, s * 1.225], 0.02, 5, false);
  for (const d of [-0.7, 0.7]) {
    // the arms the flap swings on
    const u = x + d * half - 0.02;
    face(m, "flapRim", [[u, 0.74, s * 1.23], [u + 0.04, 0.74, s * 1.23], [u + 0.04, 0.44, s * 1.124], [u, 0.44, s * 1.124]], [0, -0.35, s]);
  }
}

function underframe(c: Wagon): void {
  const m = c.m;
  m.scope("frame", () => {
    c.box("underframe", -7.5, 7.5, 0.76, 0.98, -0.16, 0.16);
    for (const s of [-1, 1]) {
      c.sideBox("beam", s, -1.85, 1.85, 0.83, 0.98, 1.1, 1.195);
      for (const [a, b] of [[-7.5, -1.85], [1.85, 7.5]] as Pt[]) c.sideBox("underframe", s, a, b, 0.84, 0.98, 1.08, 1.2);
    }
    for (const x of [-6.75, -1.83, 1.83, 6.75]) c.box("underframe", x - 0.05, x + 0.05, 0.8, 0.97, -1.1, 1.1);
    for (const e of [-1, 1]) c.box("underframe", e * HADGS.pivot - 0.26, e * HADGS.pivot + 0.26, 0.82, 0.975, -1.1, 1.1);
  });
  m.scope("chutes", () => {
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) for (const x of HADGS.chutes) chute(c, s, e * x, 0.3);
      for (const e of [-1, 1]) chute(c, s, e * 7.12, 0.19);
    }
  });
  m.scope("valve wheels", () => {
    // each chute's yellow handwheel on the solebar, to the outside of its flap
    for (const s of [-1, 1]) for (const e of [-1, 1]) for (const [x, y] of [[1.22, 0.8], [3.05, 0.81], [7.01, 0.81]] as Pt[]) valveWheel(m, s, e * x, y);
  });
  m.scope("hand brake", () => {
    // the red wheel on either side of the -x half, on one shaft across the wagon
    for (const s of [-1, 1]) {
      handwheel(m, "signalRed", s, -2.16, 0.64, 1.46, 1.2, 0.21, 0.024, 12, 5);
      c.sideBox("rib", s, -2.21, -2.11, 0.58, 0.86, 1.2, 1.3);
    }
    m.rod("steelwork", [-2.16, 0.64, -1.2], [-2.16, 0.64, 1.2], 0.022, 6);
  });
  m.scope("brake gear", () => {
    const tank = ngon(12, 0.23, 0, 0.1, 0.6);
    m.sweep("bogieDark", "x", tank, -0.28, tank, 0.44);
    m.sweep("beam", "x", ngon(12, 0.255, 0, 0.1, 0.6), 0.44, ngon(12, 0.255, 0, 0.1, 0.6), 0.475);
    const cyl = ngon(8, 0.15, 0, -0.5, 0.64);
    m.sweep("underframe", "x", cyl, 1.35, cyl, 2.1);
    m.rod("steelwork", [-4.0, 0.52, 0], [-0.28, 0.6, 0], 0.028, 6);
    m.rod("steelwork", [0.475, 0.6, 0], [4.0, 0.52, 0], 0.028, 6);
    m.rod("steelwork", [-4.1, 0.72, 0.36], [4.1, 0.72, 0.36], 0.018, 5);
    for (const s of [-1, 1]) {
      // the two square posts with the change-over plate and its red lever, and the second plate by the chute
      for (const x of [-0.13, 0.25]) c.sideBox("beam", s, x - 0.035, x + 0.035, 0.5, 0.84, 1.13, 1.2);
      c.sideBox("beam", s, 0.0, 0.32, 0.47, 0.5, 1.02, 1.19);
      for (const [x, d] of [[-0.02, 1], [1.93, -1]] as Pt[]) {
        c.sideBox("white", s, x - 0.1, x + 0.1, 0.39, 0.6, 1.2, 1.222);
        c.sideBox("beam", s, x - 0.02, x + 0.02, 0.58, 0.86, 1.17, 1.2);
        m.slab("signalRed", [[x - 0.05 * d, 0.5, s * 1.25], [x - 0.02 * d, 0.46, s * 1.25], [x + 0.11 * d, 0.57, s * 1.25], [x + 0.08 * d, 0.605, s * 1.25]], [0, 0, -s * 0.026]);
      }
      m.rod("hook", [1.55, 0.86, s * 1.23], [1.55, 0.6, s * 1.23], 0.01, 4);
      c.sideBox("signalRed", s, 1.53, 1.57, 0.52, 0.6, 1.21, 1.25);
    }
  });
}

// --- bogies -------------------------------------------------------------------------------------------------

/**
 * The type 26 plate-frame bogie of the close-up: a deep side plate with a round hole over the belly, an
 * opening each side of it, the round covers of the axle boxes in their guides with a strap below, and the
 * leaf springs over them.
 */
function bogie26(c: Wagon, xc: number): void {
  const m = c.m;
  const r = WAGON_WHEEL_R, h = HADGS.wheelbase / 2;
  const ay = r * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const dx of [-h, h]) m.scope("wheelset", () => c.wheelset(xc + dx, r));
    m.scope("frame", () => {
      for (const s of [-1, 1])
        m.scope(sideName(s), () => {
          const [z0, z1] = [s * 0.96, s * 1.035];
          const ring = (x: number, y: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, k): Pt => [x + a * Math.cos((2 * k * Math.PI) / n), y + b * Math.sin((2 * k * Math.PI) / n)]);
          plate(m, "bogie", [[xc - 0.34, 0.29], [xc + 0.34, 0.29], [xc + 0.34, 0.77], [xc - 0.34, 0.77]], z0, z1, ring(xc, 0.555, 0.13, 0.13, 10));
          for (const e of [-1, 1]) {
            const P = (p: Pt[]) => p.map(([x, y]): Pt => [xc + e * x, y]);
            // the opening through which the wheel shows, then the axle box's guide up to the frame's nose
            plate(m, "bogie", P([[0.34, 0.29], [0.46, 0.29], [0.72, 0.36], [0.72, 0.77], [0.34, 0.77]]), z0, z1, P([[0.47, 0.42], [0.67, 0.42], [0.69, 0.5], [0.66, 0.62], [0.55, 0.65], [0.45, 0.6], [0.43, 0.5]]));
            plate(m, "bogie", P([[0.72, 0.36], [0.76, 0.215], [1.27, 0.215], [1.36, 0.36], [1.42, 0.5], [1.56, 0.58], [1.68, 0.63], [1.68, 0.77], [0.72, 0.77]]), z0, z1);
            strip(m, "bogieDark", s, xc + e * 0.8, xc + e * 1.2, 0.26, 0.6, 1.041);
            rise(m, "bogie", s, xc + e * 0.74, xc + e * 1.28, 0.205, 0.25, 0.97, 1.1);
            for (const x of [0.83, 1.17]) rise(m, "bogie", s, xc + e * x - 0.03, xc + e * x + 0.03, 0.26, 0.6, 1.03, 1.085);
            const X = xc + e * h;
            rise(m, "bogieDark", s, X - 0.13, X + 0.13, 0.31, 0.6, 1.03, 1.11);
            const cap = (a: number, b: number, za: number, zb: number) => m.sweep("axleCap", "z", ngon(10, a, 0, X, ay), s * za, ngon(10, b, 0, X, ay), s * zb);
            cap(0.14, 0.12, 1.1, 1.165);
            // the spring: its leaves longest on top, the buckle on the axle box, the hangers at its ends
            [[0.56, 0.72], [0.4, 0.685]].forEach(([l, y]) => rise(m, "spring", s, X - l!, X + l!, y!, y! + 0.032, 1.03, 1.13));
            rise(m, "bogie", s, X - 0.045, X + 0.045, 0.59, 0.775, 1.03, 1.145);
            for (const d of [-0.56, 0.56]) strip(m, "bogie", s, X + d - 0.03, X + d + 0.03, 0.62, 0.77, 1.133);
            for (const d of [-1, 1]) if (d * e > 0) c.sideBox("underframe", s, X + d * (r + 0.02), X + d * (r + 0.08), 0.3, 0.62, 0.66, 0.8);
          }
          c.sideBox("bogie", s, xc - 1.68, xc + 1.68, 0.77, 0.8, 0.92, 1.07);
          c.sideBox("bogie", s, xc - 0.46, xc + 0.46, 0.272, 0.295, 0.92, 1.07);
        });
      c.box("bogie", xc - 0.3, xc + 0.3, 0.7, 0.775, -0.965, 0.965);
      m.prism("underframe", ngon(8, 0.2, 0, xc, 0), 0.76, 0.84);
      for (const e of [-1, 1]) {
        c.box("bogie", xc + e * 1.6, xc + e * 1.68, 0.64, 0.76, -0.965, 0.965);
        for (const d of [-1, 1]) c.box("underframe", xc + e * h + d * (r + 0.03), xc + e * h + d * (r + 0.07), 0.4, 0.46, -0.66, 0.66);
      }
    });
  });
}

// --- paint ----------------------------------------------------------------------------------------------------
// r is the reader's x on the side s.

/** Lettering on side s at |z| = z from r on, foot at y, h tall. */
function text(m: MeshBuilder, mat: string, s: number, z: number, r: number, y: number, h: number, str: string, w = 0.54, stroke = 0.15): void {
  m.facets(mat, strokeText(str, s * r, y, h, h * w, h * 0.13, s < 0, h * stroke).map(([u, v]): Vec3 => [u, v, s * z]), [0, 0, s]);
}

type Line = [number, number, number, number];

/** Painted lines on side s: [r0, y0, r1, y1], `t` wide. */
function lines(m: MeshBuilder, mat: string, s: number, z: number, segs: Line[], t: number): void {
  const pts: Vec3[] = [];
  for (const [a, b, c, d] of segs) {
    const l = Math.hypot(c - a, d - b);
    const [ux, uy] = [((c - a) / l) * (t / 2), ((d - b) / l) * (t / 2)];
    const P = (x: number, y: number): Vec3 => [s * x, y, s * z];
    const [p, q, r, k] = [P(a - ux - uy, b - uy + ux), P(c + ux - uy, d + uy + ux), P(c + ux + uy, d + uy - ux), P(a - ux + uy, b - uy - ux)];
    pts.push(p, q, r, p, r, k);
  }
  m.facets(mat, pts, [0, 0, s]);
}

/** Print too small to read, on side s: a stroke of its own for each letter of `str`, w wide on a pitch of p. */
function print(m: MeshBuilder, mat: string, s: number, z: number, r: number, y: number, h: number, str: string, p: number): void {
  const pts: Vec3[] = [];
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c === 32) continue;
    // a hyphen is a short dash, the others differ a little in width and height as letters do
    const dash = c === 45;
    const [u, lo] = [r + i * p, dash ? y + h * 0.42 : y];
    const [v, hi] = [u + p * (dash ? 0.6 : 0.42 + 0.12 * (c % 3)), dash ? y + h * 0.6 : y + h * (0.86 + 0.07 * (c % 3))];
    const P = (x: number, k: number): Vec3 => [s * x, k, s * z];
    pts.push(P(u, lo), P(v, lo), P(v, hi), P(u, lo), P(v, hi), P(u, hi));
  }
  m.facets(mat, pts, [0, 0, s]);
}

/** A filled polygon given in the reader's (r, y) on side s. */
function painted(m: MeshBuilder, mat: string, s: number, z: number, poly: Pt[]): void {
  const p = area(poly) < 0 ? [...poly].reverse() : poly;
  m.facets(mat, triangulate(p).map((i): Vec3 => [s * p[i]![0], p[i]![1], s * z]), [0, 0, s]);
}

const frameOf = (a: number, y0: number, b: number, y1: number): Line[] => [[a, y0, b, y0], [b, y0, b, y1], [b, y1, a, y1], [a, y1, a, y0]];
const rect = (a: number, y0: number, b: number, y1: number): Pt[] => [[a, y0], [b, y0], [b, y1], [a, y1]];

/** The number block in the reader's left end bay, the number on the solebar and the label holder beside it. */
function numbers(c: Wagon, s: number): void {
  const m = c.m;
  const z = HADGS.skin + 0.006;
  const [code, country, type, serial] = FREIGHT_NUMBERS.hadgs.number.split(" ") as [string, string, string, string];
  m.scope("running number", () => {
    const [r, h] = [-7.42, 0.108];
    text(m, "mark", s, z, r, 1.94, h, code, 0.6);
    text(m, "mark", s, z, r + 0.32, 1.94, h, "RIV", 0.56);
    text(m, "mark", s, z, r, 1.765, h, country, 0.6);
    text(m, "mark", s, z, r + 0.32, 1.765, h, "CZ-\u010cDC", 0.6);
    lines(m, "mark", s, z, [[r + 0.32, 1.735, r + 0.46, 1.735]], 0.012);
    text(m, "mark", s, z, r, 1.595, h, `${type} ${serial}`, 0.6);
    text(m, "mark", s, z, r, 1.425, h, "Hadgs", 0.6);
    print(m, "mark", s, z, r + 0.42, 1.49, 0.04, "9-503.5", 0.024);
    painted(m, "mark", s, z, ngon(8, 0.024, 0, -6.6, 1.64) as Pt[]);
  });
  m.scope("solebar number", () => print(m, "mark", s, 1.296, -7.18, 1.015, 0.052, FREIGHT_NUMBERS.hadgs.number, 0.031));
  m.scope("label holder", () => {
    c.sideBox("shade", s, -s * 6.87, -s * 6.54, 1.3, 1.55, HADGS.skin - 0.005, HADGS.skin + 0.014);
    lines(m, "rib", s, HADGS.skin + 0.02, frameOf(-6.87, 1.3, -6.54, 1.55), 0.022);
    lines(m, "seam", s, HADGS.skin + 0.018, [-6.79, -6.71, -6.63].map((x): Line => [x, 1.32, x, 1.53]), 0.008);
  });
}

/** The loading data in the bay beside the number, by the diagonal. */
function dataPanels(m: MeshBuilder, s: number): void {
  const z = HADGS.skin + 0.006;
  const [a, b] = [-6.28, -6.0];
  m.scope("volume", () => {
    const [y, h, k] = [2.06, 0.075, 0.065];
    lines(m, "mark", s, z, [...frameOf(a, y, b - k, y + h), [a, y + h, a + k, y + h + k], [a + k, y + h + k, b, y + h + k], [b, y + h + k, b - k, y + h], [b, y + h + k, b, y + k], [b, y + k, b - k, y]], 0.009);
    text(m, "mark", s, z, a + 0.02, y + 0.015, 0.045, "95.0", 0.5);
  });
  m.scope("floor area", () => {
    const [y, h, k] = [1.92, 0.07, 0.035];
    lines(m, "mark", s, z, [[a + k, y, b - k, y], [b - k, y, b, y + h / 2], [b, y + h / 2, b - k, y + h], [b - k, y + h, a + k, y + h], [a + k, y + h, a, y + h / 2], [a, y + h / 2, a + k, y]], 0.009);
    text(m, "mark", s, z, a + 0.055, y + 0.013, 0.045, "40.0", 0.5);
  });
  m.scope("lengths", () => {
    lines(m, "mark", s, z, [[a, 1.755, a, 1.85], [b - 0.03, 1.755, b - 0.03, 1.85], [a, 1.775, b - 0.03, 1.775]], 0.009);
    text(m, "mark", s, z, a + 0.03, 1.795, 0.05, "15.2 m", 0.5);
    print(m, "mark", s, z, a, 1.665, 0.045, "-16.52m-", 0.029);
  });
  m.scope("tare", () => {
    lines(m, "mark", s, z, [...frameOf(a, 1.46, b, 1.62), [a, 1.54, b, 1.54]], 0.009);
    print(m, "mark", s, z, a + 0.025, 1.56, 0.042, "24.800kg", 0.029);
    print(m, "mark", s, z, a + 0.07, 1.48, 0.042, "29.0t", 0.029);
    print(m, "mark", s, z, a, 1.39, 0.034, "VAZENO 19.5", 0.026);
  });
  m.scope("load table", () => {
    lines(m, "mark", s, z, [...frameOf(-6.02, 3.05, -5.58, 3.125), [-5.96, 3.2, -5.58, 3.2], [-5.96, 3.05, -5.96, 3.2], [-5.835, 3.05, -5.835, 3.2], [-5.705, 3.125, -5.705, 3.2], [-5.58, 3.125, -5.58, 3.2], ...frameOf(-5.86, 2.87, -5.58, 3.0), [-5.86, 2.935, -5.58, 2.935], [-5.7, 2.87, -5.7, 3.0], [-5.83, 2.965, -5.73, 2.965]], 0.009);
    ["A", "B", "C"].forEach((t, k) => text(m, "mark", s, z, -5.92 + k * 0.13, 3.143, 0.045, t));
    print(m, "mark", s, z, -5.945, 3.066, 0.045, "39", 0.036);
    print(m, "mark", s, z, -5.75, 3.066, 0.045, "47", 0.036);
    print(m, "mark", s, z, -5.82, 2.884, 0.04, "90", 0.036);
    print(m, "mark", s, z, -5.67, 2.884, 0.04, "55", 0.036);
  });
  m.scope("load lengths", () => {
    const [p, q] = [-0.1, 0.16];
    lines(m, "mark", s, z, frameOf(p, 1.42, q, 1.63), 0.01);
    lines(m, "mark", s, z, [[0.075, 1.425, 0.075, 1.625]], 0.007);
    (["3", "5", "10"] as string[]).forEach((t, k) => print(m, "mark", s, z, 0.055 - t.length * 0.024, 1.535 - k * 0.046, 0.034, t, 0.024));
    (["16", "21", "37"] as string[]).forEach((t, k) => print(m, "mark", s, z, 0.09, 1.535 - k * 0.046, 0.034, t, 0.026));
    lines(m, "mark", s, z, [0, 1, 2].map((k): Line => [p + 0.02, 1.552 - k * 0.046, p + 0.075, 1.552 - k * 0.046]), 0.016);
  });
}

/** What stands on the doors: the grain sign on its dark field on both, the notice board on one, the operator's name on the other. */
function doorPaint(m: MeshBuilder, s: number): void {
  const z = HADGS.door.z + 0.013;
  for (const [k, r] of [[1, -3.49], [2, 2.88]] as Pt[])
    m.scope(`grain sign ${k}`, () => {
      const [w, y0, y1] = [0.6, 2.49, 2.95];
      painted(m, "boardFaded", s, z, rect(r - 0.02, y0 - 0.02, r + w + 0.02, y1 + 0.02));
      lines(m, "boardInk", s, z + 0.006, frameOf(r + 0.015, y0 + 0.015, r + w - 0.015, y1 - 0.015), 0.016);
      // the ear of grain: its stalk leaning across, a grain either side at each step
      for (let i = 0; i < 6; i++) {
        const [u, v] = [r + 0.09 + i * 0.024, y0 + 0.07 + i * 0.056];
        for (const d of [-1, 1]) painted(m, "boardInk", s, z + 0.006, [[u, v], [u + d * 0.028 + 0.012, v + 0.026], [u + d * 0.026 + 0.022, v + 0.06], [u + 0.012, v + 0.04]]);
      }
      text(m, "boardInk", s, z + 0.006, r + 0.25, y0 + 0.065, 0.085, "ZRNINY", 0.52);
    });
  m.scope("notice board", () => {
    const [a, y0, b, y1] = [-4.25, 1.62, -3.8, 2.08];
    painted(m, "board", s, z, rect(a, y0, b, y1));
    lines(m, "boardInk", s, z + 0.006, frameOf(a + 0.012, y0 + 0.012, b - 0.012, y1 - 0.012), 0.01);
    // five notices in as many languages: a heading and two lines of small print each
    for (let k = 0; k < 5; k++) {
      const y = 2.03 - k * 0.079;
      lines(m, "boardInk", s, z + 0.006, [[a + 0.04, y, a + 0.1, y], [a + 0.04, y - 0.024, b - 0.05 - (k % 2) * 0.05, y - 0.024], [a + 0.04, y - 0.044, a + 0.22 + (k % 3) * 0.06, y - 0.044]], 0.009);
    }
  });
  m.scope("operator", () => {
    const [r, y, h] = [3.72, 2.68, 0.125];
    for (const p of [
      [[0, 1], [0.9, 1], [0.85, 0.68], [0.42, 0.68], [0.42, 0.33], [0.78, 0.33], [0.73, 0], [0.12, 0], [0.12, 0.82], [0, 0.82]],
      [[1.03, 1], [1.65, 1], [1.65, 0], [0.86, 0], [0.89, 0.33], [1.36, 0.33], [1.36, 0.68], [0.98, 0.68]],
    ] as Pt[][]) painted(m, "mark", s, z, p.map(([u, v]): Pt => [r + u * h, y + v * h]));
    text(m, "mark", s, z, r + 0.245, y + 0.015, 0.1, "Cargo", 0.62, 0.18);
  });
  m.scope("warning", () => {
    // that the open discharge flaps reach out of the loading gauge
    ([["OTEVRENE VYSYPNE KLAPKY", 3.71], ["ZASAHUJI DO PRUJEZDNIHO", 3.71], ["PROFILU", 3.93]] as Array<[string, number]>).forEach(([str, r], k) => print(m, "mark", s, z, r, 1.64 - k * 0.075, 0.05, str, 0.027));
  });
}

/** The marks along the solebar and those of the reader's right end bay. */
function smallMarks(c: Wagon, s: number): void {
  const m = c.m;
  const [w, z] = [1.296, HADGS.skin + 0.006];
  m.scope("solebar marks", () => {
    lines(m, "mark", s, w, [...frameOf(-4.12, 0.79, -3.84, 0.88), ...frameOf(-3.68, 0.79, -3.42, 0.88)], 0.009);
    print(m, "mark", s, w, -4.1, 0.81, 0.05, "R 150 m", 0.034);
    lines(m, "mark", s, w, [[-3.57, 0.86, -3.65, 0.835], [-3.65, 0.835, -3.57, 0.81]], 0.008);
    print(m, "mark", s, w, -3.55, 0.81, 0.05, "1 40", 0.03);
    lines(m, "mark", s, w, [[-5.27, 0.87, -5.19, 0.87], [-5.23, 0.87, -5.23, 0.83]], 0.012);
    lines(m, "mark", s, w, [[5.19, 0.87, 5.27, 0.87], [5.23, 0.87, 5.23, 0.83]], 0.012);
    print(m, "mark", s, w, -2.66, 0.93, 0.045, "-10.50m-", 0.031);
    print(m, "mark", s, w, 2.4, 0.93, 0.055, "DK-GP", 0.037);
    print(m, "mark", s, w, 2.4, 0.845, 0.055, "SZ-10", 0.037);
  });
  m.scope("overhaul", () => {
    strip(m, "signalRed", s, s * 6.9, s * 7.2, 1.0, 1.06, 1.294);
    lines(m, "mark", s, 1.299, [...frameOf(6.9, 1.0, 7.2, 1.06), [6.94, 1.0, 6.94, 1.06]], 0.006);
    lines(m, "mark", s, 1.299, [[6.965, 1.03, 7.02, 1.03], [7.05, 1.03, 7.16, 1.03]], 0.026);
  });
  m.scope("UIC", () => {
    text(m, "mark", s, z, 7.17, 1.25, 0.12, "UIC", 0.6, 0.13);
    lines(m, "mark", s, z, Array.from({ length: 8 }, (_, k): Line => [6.6 + 0.045 * Math.cos((k * Math.PI) / 4), 1.3 + 0.045 * Math.sin((k * Math.PI) / 4), 6.6 + 0.045 * Math.cos(((k + 1) * Math.PI) / 4), 1.3 + 0.045 * Math.sin(((k + 1) * Math.PI) / 4)]), 0.012);
  });
  m.scope("reflector", () => strip(m, "signalRed", s, s * 6.4, s * 6.46, 1.5, 1.56, HADGS.post + 0.007));
  // the bogie frames' painted wheelbase and number
  for (const e of [-1, 1]) m.scope(`bogie marks ${e < 0 ? 1 : 2}`, () => {
    // the wheelbase and the number along the belly
    print(m, "boardInk", s, 1.041, e * HADGS.pivot - 0.33, 0.335, 0.045, `-2.00m-${FREIGHT_NUMBERS.hadgs.number}`, 0.028);
  });
}

// --- the wagon --------------------------------------------------------------------------------------

/** The Hadgs covered grain hopper with sliding doors (vlakosimdb n_hadgs). */
export function hadgsHopperWagon(): MeshBuilder {
  const c = new Wagon(PALETTE, 0);
  const m = c.m;
  m.scope("body", () => {
    shell(m);
    for (const s of [1, -1])
      m.scope(sideName(s), () => {
        bodySide(m, s);
        m.scope("solebar", () => solebar(m, s));
      });
  });
  m.scope("roof gear", () => roofGear(c));
  m.scope("underframe", () => underframe(c));
  for (const e of [-1, 1]) m.scope(endName(e), () => wagonEnd(c, e));
  for (const s of [1, -1])
    m.scope(`${sideName(s)} lettering`, () => {
      numbers(c, s);
      dataPanels(m, s);
      doorPaint(m, s);
      smallMarks(c, s);
    });
  m.scope("running gear", () => { for (const e of [-1, 1]) m.scope(`bogie ${e < 0 ? 1 : 2}`, () => bogie26(c, e * HADGS.pivot)); });
  return m;
}

/** The Hadgs from afar (lodSteam.ts): the body and its arched roof, the canopy over the doors, the deep solebars, walkway, bogies and beams. */
export function hadgsHopperWagonLod(): MeshBuilder {
  const E = HADGS.end;
  const hw: Array<readonly [number, number]> = [[0.95, 1.31], [HADGS.eave, 1.31], [3.8, 0.9], [HADGS.ridge, 0.25]];
  return freightWagonLod({
    palette: { ...WAGON_PALETTE, ...PALETTE },
    shells: [wagonBox(0, -E, E, hw, [[0.95, HADGS.eave, "body"], [HADGS.eave, HADGS.ridge, "roof"]], { roof: "roof", end: [[0.95, HADGS.ridge, "body"]] })],
    parts: [
      platesPart(0, "canopy", [[-5.45, 3.3], [5.45, 3.3], [5.45, 3.43], [-5.45, 3.43]], 1.45, 30),
      ...[-1, 1].map((e) => blockPart(0, "body", e * 2.4, e * 5.8, 0.7, 0.95, 1.28, 20)),
      wagonBogies(0, [[-HADGS.pivot, HADGS.wheelbase], [HADGS.pivot, HADGS.wheelbase]], 0.94),
      drawGearLod(0, [[-7.62, -7.5], [7.5, 7.62]], 0.83, 1.2, 1.3, "body"),
      roofBoxPart(0, "grate", -6.37, 7.6, 0.2, 0.2, 3.98, 4.03, 12),
    ],
  });
}
