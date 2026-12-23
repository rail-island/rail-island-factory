// The Faccs ballast hopper (CSD Sas, Vagonka Poprad and Studenka), drawn from photographs of the
// type (assets/wagon-faccs/SOURCES.md): the CD wagon 31 54 6990 999-0 at Suchdol nad Odrou on Y25
// bogies first, and Viamont's 83 54 6992 107-5. Registered by freightWagons.ts through
// hopperWagons.ts. See docs/models/freight-wagons.md.
//
// x is Factory x (0 midway between the buffer heads), +x the end with the discharge levers, -x the
// one with the compressor; y up from the rail. Seen from -z the levers stand at the left, as at
// Suchdol. Lettering stands at the reader's left on both sides.
//
// Painted on the wagon: 12.54 m over buffers, 7.50 m between the pivots. Measured by fitting one
// camera each to the Suchdol and Praha photographs (and 193 px/m on the near side-on Smichov one):
//   hopper corners (|x|, y): rim 4.2, 3.97; bulge 4.27, 3.69; crease 3.6, 3.17; lower edge 2.45, 2.62;
//   weld seams at 0 and +-1.85; end plates from 3.92 on the frame to a neck at 3.52, 2.5
//   cut-out x 2.52..3.35, y 1.52..2.2; posts 1.76..1.94, centre post +-0.27; shaft 1.79 m up
//   solebar 0.92..1.2, deck 1.26; hoops 2.24; lever box 3.98..4.42, levers up to 3.12; wheelbase 1.80

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { resolveParams } from "./design.ts";
import { CD_EMBLEM, triangulate } from "./cdLogo.ts";
import { rods } from "./coachKit.ts";
import { FREIGHT_NUMBERS, type Clip, type Pt } from "./freightWagonParts.ts";
import type { HopperLivery } from "./hopperWagons.ts";
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, loadLodPart } from "./loadKit.ts";
import { blockPart, clipShell, freightWagonLod, platesPart, roofBoxPart, wagonBogies, wagonBox } from "./lodSteam.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { WAGON_PALETTE, WAGON_WHEEL_R, Wagon } from "./wagonParts.ts";

/** The figures painted on the photographed wagon and those measured, m. */
export const FACCS = {
  length: 12.54, pivots: 7.5, wheelbase: 1.8, beam: 5.65,
  /** The hopper's side corners from the rim down: [|x|, y, |z|]. */
  corners: [[4.2, 3.97, 0.8], [4.27, 3.69, 1.28], [3.6, 3.17, 1.5], [2.45, 2.62, 1.5]] as ReadonlyArray<readonly [number, number, number]>,
  /** The end plate's cut-out (|x|, y): its left foot, right foot and apex, before rounding. */
  cutout: [[3.44, 1.52], [2.4, 1.52], [2.98, 2.32]] as Pt[],
  shaft: { y: 1.79, z: 1.385, r: 0.045 },
  floor: 3.3,
} as const;

/** The photographed running number of each livery. */
export const FACCS_NUMBERS: Record<string, string> = { cd: FREIGHT_NUMBERS.faccs.number, viamont: "83 54 6992 107-5" };

const CD = "#713c39", YELLOW = "#e3d21c";

export const FACCS_LIVERIES: readonly HopperLivery[] = [
  {
    value: "cd", title: "CD", source: "n_faccs",
    paint: {
      upper: { color: CD, roughness: 0.6 }, lower: { color: "#663431", roughness: 0.7 }, shade: { color: "#592d2a", roughness: 0.75 },
      frame: { color: CD, roughness: 0.65 }, deck: { color: "#6b5049", roughness: 0.9 }, seam: { color: "#5a302d", roughness: 0.9 },
      rail: { color: "#7a423e", roughness: 0.55 }, inside: { color: "#4a2b28", roughness: 0.9 }, chute: { color: "#7b5e53", roughness: 0.85 },
      mark: { color: "#f2efe9", roughness: 0.5 }, hazard: { color: "#1c1a18", roughness: 0.7 }, axleCover: { color: "#d9b23a", roughness: 0.55 },
      buffer: { color: "#6d3a35", roughness: 0.7 },
    },
  },
  {
    value: "viamont", title: "Viamont", source: "viamont_faccs",
    paint: {
      upper: { color: YELLOW, roughness: 0.55 }, lower: { color: "#d2c119", roughness: 0.6 }, shade: { color: "#b9a916", roughness: 0.65 },
      frame: { color: YELLOW, roughness: 0.55 }, deck: { color: "#b9a93a", roughness: 0.9 }, seam: { color: "#b5a617", roughness: 0.9 },
      rail: { color: "#eadb2a", roughness: 0.5 }, inside: { color: "#8c7f1c", roughness: 0.9 }, chute: { color: "#a08a3a", roughness: 0.85 },
      mark: { color: "#1b1b1b", roughness: 0.6 }, hazard: { color: YELLOW, roughness: 0.6 }, axleCover: { color: "#2b2b2d", roughness: 0.8 },
      buffer: { color: "#c9b91a", roughness: 0.7 },
    },
  },
];
export const FACCS_PARAMS: readonly ParamSpec[] = [
  { name: "livery", title: "Livery", default: FACCS_LIVERIES[0]!.value, values: FACCS_LIVERIES.map((l) => ({ value: l.value, title: l.title })) },
];

const PALETTE: Record<string, MaterialSpec> = {
  steelwork: { color: "#3a3634", roughness: 0.8 },
  // the running gear is brown with brake dust all over, the treads apart
  bogie: { color: "#2b2624", roughness: 0.9 },
  underframe: { color: "#231f1d", roughness: 0.95 },
  spring: { color: "#51483f", roughness: 0.8 },
  steel: { color: "#6a625c", metallic: 0.2, roughness: 0.6 },
  wheel: { color: "#3b332e", roughness: 0.85 },
  bufferHead: { color: "#3b3735", metallic: 0.1, roughness: 0.6 },
  hose: { color: "#191919", roughness: 0.9 },
  hook: { color: "#e6b81e", roughness: 0.5 },
  signalRed: { color: "#c22a1c", roughness: 0.5 },
  white: { color: "#eceae4", roughness: 0.6 },
  board: { color: "#1d2b45", roughness: 0.5 },
  boardInk: { color: "#eef0a0", roughness: 0.5 },
  ...LOAD_PALETTE,
};

const sideName = (s: number) => (s > 0 ? "right side" : "left side");
const endName = (e: number) => (e > 0 ? "front end" : "rear end");

/** A flat plate in the x-y plane between two planes of z: any simple outline, with an optional hole through it. */
function plate(m: MeshBuilder, mat: string, outline: Pt[], z0: number, z1: number, hole?: Pt[]): void {
  const area = (p: Pt[]) => p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]!; return a + x * v - u * y; }, 0);
  const out = area(outline) < 0 ? [...outline].reverse() : outline;
  const rings: Pt[][] = [out];
  let pieces: Pt[][] = [out];
  if (hole) {
    // cut in two through the hole's end points, each joined to the outline's nearest corner
    const h = area(hole) < 0 ? [...hole].reverse() : hole;
    rings.push([...h].reverse());
    const ends = [-1, 1].map((e) => h.reduce((b, p, i) => (e * p[0] > e * h[b]![0] + 1e-9 ? i : b), 0)) as [number, number];
    const near = ends.map((j) => out.reduce((b, p, i) => (Math.hypot(p[0] - h[j]![0], p[1] - h[j]![1]) < Math.hypot(out[b]![0] - h[j]![0], out[b]![1] - h[j]![1]) - 1e-9 ? i : b), 0)) as [number, number];
    // the points of a ring from index i on to j
    const run = (r: Pt[], i: number, j: number): Pt[] => Array.from({ length: ((j - i + r.length) % r.length) + 1 }, (_, k) => r[(i + k) % r.length]!);
    pieces = [[near[0], near[1], ends[1], ends[0]], [near[1], near[0], ends[0], ends[1]]].map(([i, j, k, l]) => [...run(out, i!, j!), ...run(h, l!, k!).reverse()]);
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

/** The outline with each corner cut by an arc of radius r in `n` steps. */
function rounded(p: Pt[], r: number, n: number): Pt[] {
  return p.flatMap((b, i) => {
    const a = p[(i + p.length - 1) % p.length]!, c = p[(i + 1) % p.length]!;
    const u = [a[0] - b[0], a[1] - b[1]] as const, v = [c[0] - b[0], c[1] - b[1]] as const;
    const [lu, lv] = [Math.hypot(...u), Math.hypot(...v)];
    const half = Math.acos((u[0] * v[0] + u[1] * v[1]) / (lu * lv)) / 2;
    const d = r / Math.tan(half);
    const P: Pt = [b[0] + (u[0] / lu) * d, b[1] + (u[1] / lu) * d], Q: Pt = [b[0] + (v[0] / lv) * d, b[1] + (v[1] / lv) * d];
    const k = r / Math.sin(half);
    const w = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv] as const, lw = Math.hypot(...w);
    const o: Pt = [b[0] + (w[0] / lw) * k, b[1] + (w[1] / lw) * k];
    const a0 = Math.atan2(P[1] - o[1], P[0] - o[0]);
    let da = Math.atan2(Q[1] - o[1], Q[0] - o[0]) - a0;
    if (da > Math.PI) da -= 2 * Math.PI;
    if (da < -Math.PI) da += 2 * Math.PI;
    return Array.from({ length: n + 1 }, (_, j): Pt => [o[0] + r * Math.cos(a0 + (da * j) / n), o[1] + r * Math.sin(a0 + (da * j) / n)]);
  });
}

/** A planar polygon facing along `n`, as a fan. */
function face(m: MeshBuilder, mat: string, p: Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, pts, n);
}

// --- the hopper ----------------------------------------------------------------------------

/** The sloped end sheet between the end plates: its |x| at height y. */
const endSheet = (y: number) => 4.27 - 0.83 * (3.69 - y);
/** The sheet under the hopper's lower edge, down to the outlets: its |z| at height y. */
const underSheet = (y: number) => 0.62 + 0.88 * (y - 1.62);
/** |z| of the end plates' outer face. */
const PZ = 1.25;

function hopperShell(m: MeshBuilder): void {
  const K = FACCS.corners;
  m.scope("sides", () => {
    for (const s of [-1, 1])
      for (let i = 0; i + 1 < K.length; i++) {
        const [a, b] = [K[i]!, K[i + 1]!];
        face(m, "upper", [[-a[0], a[1], s * a[2]], [a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], [-b[0], b[1], s * b[2]]], [0, b[2] - a[2], s]);
      }
  });
  m.scope("ends", () => {
    const [r, b, c, d] = K as unknown as [Vec3, Vec3, Vec3, Vec3];
    for (const e of [-1, 1]) {
      face(m, "upper", [[e * r[0], r[1], -r[2]], [e * r[0], r[1], r[2]], [e * b[0], b[1], b[2]], [e * b[0], b[1], -b[2]]], [e, 0, 0]);
      // the sloped sheet between the plates, and what closes the side panels' overhang outside them
      const [y1, y2] = [2.335, 1.62];
      face(m, "lower", [[e * b[0], b[1], -b[2]], [e * b[0], b[1], b[2]], [e * endSheet(y1), y1, underSheet(y1)], [e * endSheet(y1), y1, -underSheet(y1)]], [e, -1, 0]);
      face(m, "lower", [[e * endSheet(y1), y1, -underSheet(y1)], [e * endSheet(y1), y1, underSheet(y1)], [e * endSheet(y2), y2, underSheet(y2)], [e * endSheet(y2), y2, -underSheet(y2)]], [e, -1, 0]);
      for (const s of [-1, 1]) {
        const q = (p: Vec3): Vec3 => [e * p[0], p[1], s * p[2]];
        const [i1, i2, i3]: Vec3[] = [[4.22, 3.64, PZ - 0.02], [3.53, 3.1, PZ - 0.02], [2.4, 2.5, PZ - 0.02]];
        for (const t of [[b, c, i2!], [b, i2!, i1!], [c, d, i3!], [c, i3!, i2!]] as Vec3[][]) m.facets("upper", t.map(q), [e * 0.6, -1, 0]);
        m.facets("upper", ([d, i3!, [2.45, 2.335, PZ - 0.001]] as Vec3[]).map(q), [e, 0, 0]);
      }
    }
  });
  m.scope("lower sheets", () => {
    const d = K[3]!;
    for (const s of [-1, 1]) {
      const P = (x: number, y: number): Vec3 => [x, y, s * underSheet(y)];
      face(m, "lower", [[-d[0], d[1], s * 1.5], [d[0], d[1], s * 1.5], P(2.45, 2.335), P(-2.45, 2.335)], [0, -1, s]);
      face(m, "lower", [P(-endSheet(2.335), 2.335), P(endSheet(2.335), 2.335), P(endSheet(1.62), 1.62), P(-endSheet(1.62), 1.62)], [0, -1, s]);
    }
    face(m, "shade", [[-endSheet(1.62), 1.62, -0.62], [endSheet(1.62), 1.62, -0.62], [endSheet(1.62), 1.62, 0.62], [-endSheet(1.62), 1.62, 0.62]], [0, -1, 0]);
  });
}

/** The seams, the rolled top edge and the lower weld line on the hopper's outside. */
function hopperSeams(m: MeshBuilder): void {
  const K = FACCS.corners;
  for (const s of [-1, 1])
    m.scope(`${sideName(s)} seams`, () => {
      [1.85, 0, -1.85].forEach((x, k) => m.scope(`seam ${k + 1}`, () => {
        for (let i = 0; i < 3; i++) {
          const [a, b] = [K[i]!, K[i + 1]!];
          const l = Math.hypot(b[1] - a[1], b[2] - a[2]);
          const n: Vec3 = [0, (0.012 * (b[2] - a[2])) / l, (s * 0.012 * (a[1] - b[1])) / l];
          const P = (u: number, c: readonly [number, number, number]): Vec3 => [u, c[1] + n[1], s * c[2] + n[2]];
          m.slab("seam", [P(x - 0.009, a), P(x + 0.009, a), P(x + 0.009, b), P(x - 0.009, b)], [0, -1.6 * n[1], -1.6 * n[2]]);
        }
      }));
      m.scope("weld line", () => m.slab("shade", [[-2.83, 2.795, s * 1.506], [2.83, 2.795, s * 1.506], [2.86, 2.81, s * 1.506], [-2.86, 2.81, s * 1.506]], [0, 0, -s * 0.012]));
      m.scope("rim angle", () => m.rod("upper", [-4.2, 3.955, s * 0.8], [4.2, 3.955, s * 0.8], 0.028, 6));
    });
  for (const e of [-1, 1]) m.scope(`${endName(e)} rim`, () => m.rod("upper", [e * 4.2, 3.955, -0.8], [e * 4.2, 3.955, 0.8], 0.028, 6));
}

/** The open top's inside: the walls, the sloped ends and the floor the loads stand on, with the cross ties. */
function hopperTub(m: MeshBuilder): void {
  const [y, f, x1, x0, z] = [3.965, FACCS.floor, 4.18, 3.86, 0.78];
  for (const s of [-1, 1]) {
    face(m, "inside", [[-x1, y, s * z], [x1, y, s * z], [x0, f, s * z], [-x0, f, s * z]], [0, 0, -s]);
    face(m, "inside", [[s * x1, y, -z], [s * x1, y, z], [s * x0, f, z], [s * x0, f, -z]], [-s, 0.5, 0]);
  }
  face(m, "inside", [[-x0, f, -z], [x0, f, -z], [x0, f, z], [-x0, f, z]], [0, 1, 0]);
  for (const x of [-1.85, 0, 1.85]) m.box("lower", x, 0, 0.08, 2 * z - 0.01, f + 0.02, f + 0.1);
  // the gussets that stiffen the walls at the seams
  for (const s of [-1, 1]) for (const x of [-1.85, 0, 1.85]) plateX(m, "lower", x - 0.01, 0.02, [[z - 0.005, y - 0.03], [z - 0.005, f + 0.11], [z - 0.3, f + 0.11]], s);
}

/** The heap of one bulk load: two mounds over the rim, falling to the floor at both ends. */
function heap(c: Wagon, mat: string): void {
  const [x1, half] = [3.84, 0.77];
  c.heap(mat, -x1, x1, half, 16, 6, (x, z) => {
    const end = Math.min(1, (x1 - Math.abs(x)) / 0.45);
    const mound = 0.35 + 0.65 * Math.sin((Math.PI * Math.abs(x)) / x1) ** 2;
    const across = 1 - (z / half) ** 2;
    return FACCS.floor + 0.02 + end * (0.55 + 0.42 * mound * across + 0.02 * Math.sin(9 * x + 5 * z) * across);
  });
}

// --- the supports and the discharge gear ------------------------------------------------------

/** The end plate with its rounded cut-out, its edge flange and the post it ends at. */
function endPlate(m: MeshBuilder, e: number, s: number): void {
  const X = (p: Pt[]) => p.map(([x, y]): Pt => [e * x, y]);
  const outer: Pt[] = [[3.92, 1.19], [3.52, 2.5], [4.21, 3.65], [3.55, 3.15], [2.45, 2.58], [1.8, 2.5], [1.8, 1.19]];
  const [z0, z1] = [s * (PZ - 0.03), s * PZ];
  m.scope("web", () => plate(m, "upper", X(outer), z0, z1, X(rounded(FACCS.cutout, 0.17, 5))));
  m.scope("flange", () => {
    for (const [a, b] of [[outer[0]!, outer[1]!], [outer[1]!, [4.17, 3.57]]] as Array<[Pt, Pt]>)
      m.slab("rail", [[e * (a[0] + 0.006), a[1], s * 1.13], [e * (b[0] + 0.006), b[1], s * 1.13], [e * (b[0] + 0.006), b[1], s * 1.31], [e * (a[0] + 0.006), a[1], s * 1.31]], [-e * 0.022, 0, 0]);
  });
  m.scope("cut-out rim", () => {
    // the pressed lip round the opening
    const [i, o] = [rounded(FACCS.cutout, 0.17, 5), rounded([[3.485, 1.495], [2.34, 1.495], [2.985, 2.37]], 0.19, 5)];
    i.forEach((p, k) => {
      const j = (k + 1) % i.length;
      const q = (v: Pt): Vec3 => [e * v[0], v[1], s * (PZ + 0.008)];
      face(m, "shade", [q(p), q(i[j]!), q(o[j]!), q(o[k]!)], [0, 0, s]);
    });
  });
}

/** A post of the side: a web between flanges standing `out` from the plates, x given by the flanges. */
function post(m: MeshBuilder, s: number, xs: number[], y1: number): void {
  const [a, b] = [Math.min(...xs), Math.max(...xs)];
  plate(m, "shade", [[a, 1.195], [b, 1.195], [b, y1], [a, y1]], s * 1.195, s * 1.218);
  for (const x of xs) plate(m, "upper", [[x - 0.011, 1.195], [x + 0.011, 1.195], [x + 0.011, y1], [x - 0.011, y1]], s * 1.2, s * 1.325);
}

function supports(c: Wagon): void {
  const m = c.m;
  for (const e of [1, -1])
    m.scope(`${endName(e)} plates`, () => {
      for (const s of [1, -1]) m.scope(sideName(s), () => endPlate(m, e, s));
      // the beam across under the end sheet, its middle rib and the cross shaft
      m.scope("cross beam", () => {
        c.box("lower", e * 3.36, e * 3.53, 2.4, 2.56, -1.215, 1.215);
        plate(m, "lower", ([[4.24, 3.6], [endSheet(1.72) + 0.02, 1.72], [endSheet(1.72) + 0.2, 1.72], [4.3, 3.52]] as Pt[]).map(([x, y]): Pt => [e * x, y]), -0.02, 0.02);
        m.rod("lower", [e * 3.6, 1.72, -1.215], [e * 3.6, 1.72, 1.215], 0.04, 6);
        for (const z of [-0.35, 0.35]) m.rod("rail", [e * 3.6, 1.72, z], [e * 3.42, 2.05, z], 0.03, 5);
      });
    });
  for (const s of [1, -1])
    m.scope(`${sideName(s)} posts`, () => {
      for (const e of [1, -1]) m.scope(`${e > 0 ? "front" : "rear"} post`, () => post(m, s, [e * 1.765, e * 1.94], 2.45));
      m.scope("centre post", () => {
        post(m, s, [-0.27, -0.09, 0.09, 0.27], 2.45);
        for (const y of [2.04]) c.sideBox("upper", s, -0.27, 0.27, y, y + 0.02, 1.215, 1.32);
      });
      m.scope("bays", () => {
        // the walls across behind the posts, cut away toward the outlets
        for (const x of [-1.8, -0.24, 0.24, 1.8]) {
          const r: Vec3[] = ([[1.2, 1.2], [1.2, 2.33], [0.8, 1.85], [0.62, 1.2]] as Pt[]).map(([z, y]) => [x - 0.012, y, s * z]);
          m.slab("lower", r, [0.024, 0, 0]);
        }
        // the stiffeners along the sheets, and the gate rails below them
        for (const k of [-1, 1]) {
          const [a, b] = [k * 0.26, k * 1.78].sort((p, q) => p - q) as [number, number];
          m.slab("rail", [[a, 2.12, s * 1.03], [b, 2.12, s * 1.03], [b, 2.05, s * 1.13], [a, 2.05, s * 1.13]], [0, -0.05, -s * 0.02]);
          c.sideBox("lower", s, a, b, 1.58, 1.68, 0.6, 0.74);
          c.sideBox("shade", s, a, b, 1.38, 1.44, 0.92, 0.98);
        }
      });
    });
}

/** The chutes: a floor from the middle out over each rail between two cheeks, ribbed under the frame. */
function chutes(m: MeshBuilder): void {
  ([[-1.92, -0.18], [0.18, 1.92]] as Pt[]).forEach(([x0, x1], i) =>
    m.scope(`chute ${i + 1}`, () => {
      for (const s of [-1, 1])
        m.scope(sideName(s), () => {
          const at = (t: number): Pt => [0.1 + 1.06 * t, 1.52 - 1.15 * t];
          const [a, b] = [at(0), at(1)];
          m.slab("chute", [[x0, a[1], s * a[0]], [x1, a[1], s * a[0]], [x1, b[1], s * b[0]], [x0, b[1], s * b[0]]], [0, -0.02, -s * 0.018]);
          for (const x of [x0, x1 - 0.02]) {
            const [p, q] = [at(0.03), at(1.02)];
            m.slab("lower", [[x, p[1], s * p[0]], [x, q[1], s * q[0]], [x, q[1] + 0.1, s * (q[0] + 0.03)], [x, 0.98, s * 1.12], [x, 1.55, s * 0.6]], [0.02, 0, 0]);
          }
          for (let k = 1; k < 5; k++) {
            const x = x0 + ((x1 - x0) * k) / 5;
            const [p, q] = [at(0.52), at(0.9)];
            m.slab("chute", [[x - 0.012, p[1] + 0.03, s * (p[0] + 0.03)], [x + 0.012, p[1] + 0.03, s * (p[0] + 0.03)], [x + 0.012, q[1] + 0.03, s * (q[0] + 0.03)], [x - 0.012, q[1] + 0.03, s * (q[0] + 0.03)]], [0, -0.04, -s * 0.04]);
          }
          const l = at(0.93);
          m.slab("lower", [[x0 + 0.025, l[1] + 0.03, s * (l[0] + 0.028)], [x1 - 0.025, l[1] + 0.03, s * (l[0] + 0.028)], [x1 - 0.025, b[1] + 0.03, s * (b[0] + 0.028)], [x0 + 0.025, b[1] + 0.03, s * (b[0] + 0.028)]], [0, -0.02, -s * 0.02]);
        });
    }),
  );
}

/** The long operating shaft of one side in its brackets, and the lever stand that turns it. */
function dischargeGear(c: Wagon, s: number): void {
  const m = c.m;
  const { y, z, r } = FACCS.shaft;
  m.scope("shaft", () => {
    m.rod("rail", [-1.92, y, s * z], [4.0, y, s * z], r, 8);
    for (const x of [-1.86, -0.31, 0.31, 1.86]) {
      plateX(m, "rail", x, 0.014, [[1.26, y - 0.13], [1.26, y + 0.13], [z + 0.03, y + 0.085], [z + 0.075, y], [z + 0.03, y - 0.085]], s);
      const ring = ngon(8, 0.068, Math.PI / 8, s * z, y);
      m.sweep("upper", "x", ring, x + 0.014, ring, x + 0.06);
    }
  });
  m.scope("lever stand", () => {
    // the tapering box on the deck, the drum between its cheeks and the two levers
    m.sweep("lower", "x", [[s * 0.98, 1.262], [s * 1.26, 1.262], [s * 1.33, 1.62], [s * 0.98, 1.62]] as Ring, 3.99, [[s * 0.98, 1.262], [s * 1.26, 1.262], [s * 1.33, 1.62], [s * 0.98, 1.62]] as Ring, 4.4);
    for (const x of [4.0, 4.385]) plateX(m, "upper", x, 0.014, [[1.1, 1.62], [1.1, 1.8], [1.24, 1.95], [z + 0.08, 1.86], [z + 0.08, 1.68], [1.32, 1.62]], s);
    const drum = ngon(8, 0.075, Math.PI / 8, s * z, y);
    m.sweep("shade", "x", drum, 4.015, drum, 4.37);
    m.rod("shade", [4.0, 1.9, s * 1.24], [4.4, 1.9, s * 1.24], 0.018, 5);
    [4.12, 4.28].forEach((x, k) => {
      const zl = s * (z - 0.02);
      m.slab("rail", [[x - 0.045, y, zl], [x + 0.045, y, zl], [x + 0.05, 2.12, zl], [x + 0.018, 2.28, zl], [x - 0.018, 2.28, zl], [x - 0.05, 2.12, zl]], [0, 0, -s * 0.03]);
      m.rod("rail", [x, 2.26, zl - s * 0.015], [x, 3.12, zl - s * 0.015], 0.018, 5);
      m.facets("mark", strokeText("AB"[k]!, x - s * 0.028, 2.08, 0.09, 0.056, 0, s < 0, 0.012).map(([u, v]): Vec3 => [u, v, zl + s * 0.004]), [0, 0, s]);
    });
  });
}

/** A plate across the wagon at x (its outline in |z|, y on side s), `t` thick toward +x. */
function plateX(m: MeshBuilder, mat: string, x: number, t: number, outline: Pt[], s: number): void {
  m.slab(mat, outline.map(([z, y]): Vec3 => [x, y, s * z]), [t, 0, 0]);
}

// --- frame, platforms and ends ------------------------------------------------------------------

function frame(c: Wagon): void {
  const m = c.m;
  const B = FACCS.beam;
  m.scope("frame", () => {
    for (const s of [-1, 1])
      m.scope(`${sideName(s)} solebar`, () => {
        c.sideBox("frame", s, -B + 0.1, B - 0.1, 0.935, 1.18, 1.14, 1.27);
        c.sideBox("frame", s, -B + 0.1, B - 0.1, 1.18, 1.2, 1.12, 1.345);
        c.sideBox("frame", s, -B + 0.1, B - 0.1, 0.915, 0.935, 1.12, 1.345);
        // the plates the solebar is stiffened with beside the pivots
        for (const e of [-1, 1]) c.sideBox("frame", s, e * 2.83, e * 3.12, 0.925, 1.19, 1.27, 1.35);
      });
    m.scope("centre sill", () => c.box("shade", -B + 0.1, B - 0.1, 0.9, 1.17, -0.09, 0.09));
    m.scope("cross members", () => {
      for (const x of [-4.6, -3.75, -2.35, 0, 2.35, 3.75, 4.6]) for (const s of [-1, 1]) c.sideBox("shade", s, x - (Math.abs(x) === 3.75 ? 0.2 : 0.06), x + (Math.abs(x) === 3.75 ? 0.2 : 0.06), 0.93, 1.17, 0.09, 1.14);
    });
  });
}

/** An end platform: headstock, planked deck, rails, hoops, steps and the ladder up to the rim. */
function platform(c: Wagon, e: number): void {
  const m = c.m;
  const B = FACCS.beam;
  m.scope("buffer beam", () => {
    c.box("frame", e * (B - 0.1), e * B, 0.86, 1.2, -1.345, 1.345);
    for (const z of [-0.875, 0.875]) c.box("shade", e * B, e * (B + 0.025), 0.88, 1.18, z - 0.2, z + 0.2);
    c.box("shade", e * B, e * (B + 0.02), 0.92, 1.17, -0.27, 0.27);
  });
  m.scope("deck", () => {
    c.box("deck", e * 3.96, e * (B + 0.01), 1.2, 1.26, -1.345, 1.345);
    for (let x = 4.1; x < B; x += 0.17) face(m, "seam", [[e * x, 1.263, -1.33], [e * (x + 0.014), 1.263, -1.33], [e * (x + 0.014), 1.263, 1.33], [e * x, 1.263, 1.33]], [0, 1, 0]);
  });
  m.scope("railings", () => {
    const [x0, x1, y1] = [5.22, 5.6, 2.2];
    const path = (y: number): Vec3[] => ([[x0, 1.31], [5.42, 1.31], [5.54, 1.27], [x1, 1.12]] as Pt[]).flatMap(([x, z], i): Vec3[] => [[e * x, i === 0 && y > 2 ? y - 0.07 : y, z]]);
    const top = path(y1), low = path(1.63);
    const mirror = (p: Vec3[]): Vec3[] => [...p].reverse().map(([x, y, z]) => [x, y, -z]);
    rods(m, "rail", [[e * (x0 - 0.05), 1.05, 1.36], [e * (x0 - 0.05), y1 - 0.12, 1.33], ...top, ...mirror(top), [e * (x0 - 0.05), y1 - 0.12, -1.33], [e * (x0 - 0.05), 1.05, -1.36]], 0.021, 6);
    rods(m, "rail", [...low, ...mirror(low)], 0.017, 4);
    for (const z of [-0.98, -0.42, 0.42, 0.98]) m.rod("rail", [e * x1, 1.1, z], [e * x1, y1, z], 0.02, 6);
    for (const s of [-1, 1]) {
      const [a, b] = [4.5, 4.86];
      rods(m, "rail", [[e * a, 1.05, s * 1.36], [e * a, 2.13, s * 1.36], [e * (a + 0.06), 2.22, s * 1.36], [e * (b - 0.06), 2.22, s * 1.36], [e * b, 2.13, s * 1.36], [e * b, 1.05, s * 1.36]], 0.021, 6);
      m.rod("rail", [e * a, 1.66, s * 1.36], [e * b, 1.66, s * 1.36], 0.016, 4);
    }
  });
  m.scope("ladder", () => {
    const side: Pt[] = [[4.17, 4.0], [4.32, 4.02], [4.43, 3.93], [4.97, 1.8], [5.06, 1.262]];
    for (const z of [-0.21, 0.21])
      for (let i = 0; i + 1 < side.length; i++) {
        const [a, b] = [side[i]!, side[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [nx, ny] = [((b[1] - a[1]) / l) * 0.026, (-(b[0] - a[0]) / l) * 0.026];
        m.slab("rail", ([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]] as Pt[]).map(([x, y]): Vec3 => [e * x, y, z + 0.012]), [0, 0, -0.024]);
      }
    for (let k = 0; k < 8; k++) {
      const y = 1.55 + k * 0.31;
      const x = y < 1.8 ? 5.06 - ((y - 1.262) / 0.538) * 0.09 : 4.97 - ((y - 1.8) / 2.13) * 0.54;
      m.rod("rail", [e * x, y, -0.2], [e * x, y, 0.2], 0.014, 5, false);
    }
  });
  m.scope("steps", () => {
    for (const s of [-1, 1]) {
      for (const [y, a, b] of [[0.83, 1.16, 1.4], [0.52, 1.2, 1.46]] as const) {
        c.sideBox("shade", s, e * 4.83, e * 5.24, y, y + 0.035, a, b);
        for (const x of [4.9, 4.99, 5.08, 5.17]) c.sideBox("steelwork", s, e * (x - 0.025), e * (x + 0.025), y + 0.03, y + 0.038, a + 0.03, b - 0.03);
      }
      for (const x of [4.86, 5.21]) m.slab("frame", [[e * x - 0.02, 0.92, s * 1.2], [e * x + 0.02, 0.92, s * 1.2], [e * x + 0.02, 0.53, s * 1.24], [e * x - 0.02, 0.53, s * 1.24]], [0, 0, -s * 0.02]);
    }
  });
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) {
      const seg = (mat: string, r0: number, r1: number, a: number, b: number, n = 12) => m.sweep(mat, "x", ngon(n, r0, 0, z, 1.05), e * a, ngon(n, r1, 0, z, 1.05), e * b);
      seg("buffer", 0.165, 0.155, B + 0.02, 5.96);
      seg("bufferHead", 0.13, 0.13, 5.95, 6.2);
      seg("bufferHead", 0.17, 0.225, 6.18, 6.235, 16);
      seg("bufferHead", 0.225, 0.2, 6.235, FACCS.length / 2, 16);
    }
  });
  m.scope("coupling", () => {
    const X = (d: number) => e * (B + d);
    c.box("steelwork", X(0.01), X(0.3), 0.98, 1.1, -0.05, 0.05);
    m.slab("steelwork", [[X(0.28), 0.98, 0.03], [X(0.42), 0.94, 0.03], [X(0.44), 1.12, 0.03], [X(0.28), 1.1, 0.03]], [0, 0, -0.06]);
    rods(m, "steelwork", [[X(0.3), 1.0, 0.07], [X(0.26), 0.7, 0.07], [X(0.22), 0.5, 0.045], [X(0.22), 0.5, -0.045], [X(0.26), 0.7, -0.07], [X(0.3), 1.0, -0.07]], 0.022, 5);
    for (const z of [-0.4, 0.4]) {
      const k = Math.sign(z);
      m.rod("signalRed", [X(0), 0.92, z], [X(0.1), 0.92, z], 0.032, 6);
      rods(m, "hose", [[X(0.09), 0.92, z], [X(0.2), 0.82, z], [X(0.21), 0.58, z], [X(0.12), 0.44, z - k * 0.08], [X(0.06), 0.46, z - k * 0.2]], 0.026, 5);
      // the shunter's handle under the beam
      rods(m, "steelwork", [[X(-0.02), 0.88, k * 1.2], [X(0.1), 0.72, k * 1.2], [X(0.1), 0.72, k * 0.75], [X(-0.02), 0.88, k * 0.75]], 0.016, 5);
    }
  });
  m.scope("tow hooks", () => {
    for (const s of [-1, 1]) {
      // a narrow shank widening to the two horns
      plate(m, "hook", ([[4.04, 1.17], [4.17, 1.17], [4.155, 1.04], [4.22, 1.05], [4.2, 0.97], [4.15, 0.93], [4.05, 0.93], [4.0, 0.97], [3.985, 1.05], [4.05, 1.04]] as Pt[]).map(([x, y]): Pt => [e * x, y]), s * 1.34, s * 1.385);
    }
  });
}

/** The compressor end's machinery: the reservoir behind the cut-out, the engine housing with its drum. */
function compressor(c: Wagon): void {
  const m = c.m;
  const tank = ngon(12, 0.18, 0, -0.78, 1.63);
  m.sweep("lower", "x", tank, -3.82, tank, -2.9);
  for (const [a, b] of [[-2.9, -2.84], [-3.82, -3.88]] as const) m.sweep("lower", "x", tank, a, ngon(12, 0.1, 0, -0.78, 1.63), b);
  for (const x of [-3.05, -3.7]) c.box("shade", x - 0.03, x + 0.03, 1.17, 1.5, -0.9, -0.66);
  c.box("lower", -4.12, -3.76, 1.26, 2.02, -0.2, 0.36);
  c.box("upper", -4.15, -3.73, 2.02, 2.05, -0.23, 0.39);
  const drum = ngon(12, 0.19, 0, 0.06, 2.235);
  m.sweep("lower", "x", drum, -4.17, drum, -3.7);
  m.rod("steelwork", [-3.94, 1.5, -0.2], [-3.7, 1.63, -0.62], 0.028, 6);
}

/** The brake cocks and their plates below the rear cut-out, on both sides. */
function cocks(c: Wagon, s: number): void {
  const at = (mat: string, x0: number, x1: number, y0: number, y1: number, d: number) => c.sideBox(mat, s, x0, x1, y0, y1, PZ - 0.01, PZ + d);
  at("shade", -2.34, -2.18, 1.5, 1.58, 0.07);
  at("hook", -2.28, -2.24, 1.58, 1.68, 0.05);
  at("steelwork", -2.24, -2.17, 1.36, 1.47, 0.06);
  at("white", -2.52, -2.36, 1.32, 1.47, 0.02);
  at("signalRed", -2.5, -2.38, 1.385, 1.405, 0.04);
}

// --- Y25 bogies ---------------------------------------------------------------------------------

function bogieY25(c: Wagon, xc: number): void {
  const m = c.m;
  const r = WAGON_WHEEL_R, h = FACCS.wheelbase / 2;
  const ay = r * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const dx of [-h, h]) m.scope("wheelset", () => c.wheelset(xc + dx, r));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const P = (p: Pt[]) => p.map(([x, y]): Pt => [xc + x, y]);
        // the cast side frame: a straight top chord over a belly hanging between the axles
        const half: Pt[] = [[1.4, 0.84], [1.4, 0.72], [0.72, 0.68], [0.55, 0.6], [0.28, 0.455]];
        plate(m, "bogie", P([...half, ...half.map(([x, y]): Pt => [-x, y]).reverse()]), s * 0.93, s * 1.05, P([[-0.54, 0.775], [0.54, 0.775], [0.27, 0.575], [-0.27, 0.575]]));
        c.sideBox("bogie", s, xc - 1.42, xc + 1.42, 0.82, 0.86, 0.91, 1.09);
        c.sideBox("underframe", s, xc - 0.12, xc + 0.12, 0.86, 0.92, 0.9, 1.1);
        for (const d of [-0.16, 0.16]) c.sideBox("bogie", s, xc + d - 0.015, xc + d + 0.015, 0.57, 0.78, 0.94, 1.04);
        for (const dx of [-h, h]) {
          const x = xc + dx;
          const box = ngon(10, 0.165, Math.PI / 10, x, 0.47);
          m.sweep("bogie", "z", box, s > 0 ? 0.88 : -1.1, box, s > 0 ? 1.1 : -0.88);
          c.sideBox("bogie", s, x - 0.07, x + 0.07, 0.6, 0.76, 0.95, 1.12);
          c.sideBox("axleCover", s, x - 0.18, x + 0.18, 0.405, 0.52, 1.09, 1.125);
          const cap = ngon(8, 0.05, 0, x, ay);
          m.sweep("bogie", "z", cap, s > 0 ? 1.12 : -1.14, cap, s > 0 ? 1.14 : -1.12);
          c.sideBox("bogie", s, x - 0.41, x + 0.41, 0.28, 0.325, 0.92, 1.08);
          for (const d of [-0.29, 0.29]) {
            // the coil nest, its turns as steps
            for (let k = 0; k < 4; k++) m.loft("spring", ngon(8, 0.085, 0, x + d, s * 1.0), 0.33 + k * 0.09, ngon(8, 0.118, 0, x + d, s * 1.0), 0.42 + k * 0.09);
          }
          for (const d of [-1, 1]) c.sideBox("underframe", s, x + d * (r + 0.02), x + d * (r + 0.08), 0.34, 0.66, 0.67, 0.8);
        }
      }
      c.box("bogie", xc - 0.24, xc + 0.24, 0.6, 0.84, -0.93, 0.93);
      m.prism("underframe", ngon(12, 0.2, 0, xc, 0), 0.84, 0.93);
      for (const e of [-1, 1]) {
        c.box("bogie", xc + e * 1.4, xc + e * 1.48, 0.7, 0.82, -1.05, 1.05);
        for (const d of [-1, 1]) c.box("underframe", xc + e * h + d * (r + 0.03), xc + e * h + d * (r + 0.07), 0.4, 0.46, -0.67, 0.67);
      }
    });
  });
}

// --- paint ----------------------------------------------------------------------------------------

/** Lettering on the side s whose first letter stands `d` m right of the reader's left mark at |x| = x0. */
function text(m: MeshBuilder, mat: string, s: number, z: number, x0: number, y: number, h: number, str: string, w = 0.54, stroke = 0.15): void {
  // the reader's left is +x seen from -z, -x seen from +z
  m.facets(mat, strokeText(str, -s * x0, y, h, h * w, h * 0.13, s < 0, h * stroke).map(([u, v]): Vec3 => [u, v, s * z]), [0, 0, s]);
}

/** Painted lines on side s: [x0, y0, x1, y1] from the reader's left mark, `t` wide, horizontal, vertical or slanting. */
function lines(m: MeshBuilder, mat: string, s: number, z: number, segs: Array<[number, number, number, number]>, t: number): void {
  const pts: Vec3[] = [];
  for (const [a, b, c, d] of segs) {
    const l = Math.hypot(c - a, d - b);
    const [ux, uy] = [((c - a) / l) * (t / 2), ((d - b) / l) * (t / 2)];
    const P = (x: number, y: number): Vec3 => [-s * -x, y, s * z];
    const [p, q, r, k] = [P(a - ux - uy, b - uy + ux), P(c + ux - uy, d + uy + ux), P(c + ux + uy, d + uy - ux), P(a - ux + uy, b - uy - ux)];
    pts.push(p, q, r, p, r, k);
  }
  m.facets(mat, pts, [0, 0, s]);
}

/** The lettering both liveries share: the load table, the volume, the marks along the solebar. Reader's x runs right. */
function dataPanels(m: MeshBuilder, s: number): void {
  const Z = 1.506, F = 1.353;
  m.scope("load table", () => {
    const [x0, x1, y0, y1] = [-0.83, -0.08, 2.85, 3.13];
    const col = (x1 - x0 - 0.12) / 4;
    lines(m, "mark", s, Z, [
      [x0, y0, x1, y0], [x0, y0 + 0.095, x1, y0 + 0.095], [x0, y0 + 0.19, x1, y0 + 0.19], [x0 + 0.12, y1, x1, y1], [x0, y0, x0, y0 + 0.19], [x1, y0, x1, y1], [x0 + 0.12, y0, x0 + 0.12, y1],
      ...[1, 2, 3].map((k): [number, number, number, number] => [x0 + 0.12 + k * col, y0 + 0.095, x0 + 0.12 + k * col, y1]),
    ], 0.008);
    ["A", "B1", "B2", "C"].forEach((t, k) => text(m, "mark", s, Z, -(x0 + 0.16 + k * col), y0 + 0.21, 0.055, t));
    ["39.0", "39.0", "48.5", "56.5"].forEach((t, k) => text(m, "mark", s, Z, -(x0 + 0.13 + k * col), y0 + 0.115, 0.055, t, 0.48));
    text(m, "mark", s, Z, -(x0 + 0.04), y0 + 0.115, 0.055, "S");
    text(m, "mark", s, Z, -(x0 + 0.015), y0 + 0.02, 0.055, "120", 0.45);
    text(m, "mark", s, Z, -(x0 + 0.32), y0 + 0.02, 0.055, "00.0");
  });
  m.scope("volume", () => {
    const [a, b, y, h, k] = [0.1, 0.34, 2.87, 0.1, 0.07];
    lines(m, "mark", s, Z, [[a, y, b, y], [b, y, b, y + h], [b, y + h, a, y + h], [a, y + h, a, y], [a, y + h, a + k, y + h + k], [a + k, y + h + k, b + k, y + h + k], [b + k, y + h + k, b, y + h], [b + k, y + h + k, b + k, y + k], [b + k, y + k, b, y]], 0.008);
    text(m, "mark", s, Z, -(a + 0.02), y + 0.025, 0.05, "37.5");
  });
  m.scope("solebar marks", () => {
    const S = 1.274;
    const boxed = (x: number, w: number, y0: number, y1: number, t: Array<[string, number, number]>) => {
      lines(m, "mark", s, S, [[x, y0, x + w, y0], [x + w, y0, x + w, y1], [x + w, y1, x, y1], [x, y1, x, y0]], 0.007);
      for (const [str, dx, y] of t) text(m, "mark", s, S, -(x + dx), y, 0.06, str);
    };
    boxed(-2.32, 0.34, 1.0, 1.1, [["R 60 M", 0.04, 1.02]]);
    boxed(-1.3, 0.36, 0.965, 1.155, [["23150 KG", 0.02, 1.075], ["22.1 T", 0.07, 0.985]]);
    lines(m, "mark", s, S, [[-1.3, 1.06, -0.94, 1.06]], 0.006);
    text(m, "mark", s, S, -0.25, 1.03, 0.06, "- 7.50 M -");
    text(m, "mark", s, S, -1.0, 1.03, 0.06, "- 12.54 M -");
    // the white destination card on the solebar's plate
    m.facets("white", ([[-2.975, 1.13], [-2.905, 1.06], [-2.975, 0.99], [-2.975, 1.13], [-2.975, 0.99], [-3.045, 1.06]] as Pt[]).map(([x, y]): Vec3 => [s * x, y, s * F]), [0, 0, s]);
  });
  m.scope("hazard stripes", () => {
    // over the tow hooks at both ends
    for (const e of [-1, 1]) {
      const strip = (a: number, b: number, lean: number): Vec3[] => ([[a, 1.128], [b, 1.128], [b + lean, 1.176], [a + lean, 1.176]] as Pt[]).map(([x, y]): Vec3 => [e * x, y, s * 1.275]);
      for (let k = 0; k < 6; k++) {
        const a = 3.7 + k * 0.14;
        if (a > 3.93 && a < 4.2) continue;
        face(m, "hook", strip(a, a + 0.07, 0.04), [0, 0, s]);
        face(m, "hazard", strip(a + 0.07, a + 0.14, 0.04), [0, 0, s]);
      }
    }
  });
}

/** The class, exchange code, keeper and number in four lines on the hopper's upright band, and the number on the solebar. */
function numbers(m: MeshBuilder, s: number, x0: number, [code, country, rest]: [string, string, string], keeper: string, riv: string): void {
  const z = 1.507;
  m.scope("running number", () => {
    text(m, "mark", s, z, x0, 3.078, 0.092, code, 0.6);
    if (riv) text(m, "mark", s, z, x0 - 0.27, 3.078, 0.092, riv, 0.6);
    text(m, "mark", s, z, x0, 2.943, 0.092, country, 0.6);
    text(m, "mark", s, z, x0 - 0.27, 2.943, 0.092, keeper, 0.6);
    text(m, "mark", s, z, x0, 2.822, 0.092, rest, 0.6);
    text(m, "mark", s, z, x0, 2.695, 0.085, "Faccs");
  });
  m.scope("solebar number", () => text(m, "mark", s, 1.274, 3.67, 1.03, 0.055, `${code} ${country} ${rest.replace(/^(\d{3}) (\d) /, "$1$2 ")}`, 0.45));
}

function cdLettering(m: MeshBuilder, s: number): void {
  const [code, country, type, serial] = FACCS_NUMBERS.cd!.split(" ") as [string, string, string, string];
  numbers(m, s, 1.79, [code, country, `${type.slice(0, 3)} ${type[3]} ${serial}`], "\u010cD", "RIV");
  m.scope("emblem", () => {
    // on the plate at the reader's left, as the number: the lever end from -z, the compressor end from +z
    const h = 0.32;
    const left = 2.66;
    for (const p of CD_EMBLEM) m.facets("mark", triangulate(p).map((i): Vec3 => [-s * left + s * p[i]![0] * h, 1.93 + p[i]![1] * h, s * (PZ + 0.012)]), [0, 0, s]);
  });
}

function viamontLettering(m: MeshBuilder, s: number): void {
  const [code, country, type, serial] = FACCS_NUMBERS.viamont!.split(" ") as [string, string, string, string];
  numbers(m, s, 2.57, [code, country, `${type} ${serial}`], "CZ-VIA", "");
  m.scope("board", () => {
    // the navy board on the leaning panel above the crease, at the reader's right
    const lean = 0.22 / 0.52, l = Math.hypot(1, lean);
    const P = (x: number, y: number, o: number): Vec3 => [s * x, y + (o * lean) / l, s * (1.28 + (3.69 - y) * lean + o / l)];
    m.slab("board", [P(0.08, 3.65, 0.02), P(3.4, 3.65, 0.02), P(3.4, 3.21, 0.02), P(0.08, 3.21, 0.02)], [0, (-0.02 * lean) / l, (-s * 0.02) / l]);
    const [h, w, gap] = [0.24, 0.125, 0.035];
    const str = "viamont cargo";
    const x0 = 1.74 - strokeWidth(str, w, gap) / 2;
    m.facets("boardInk", strokeText(str, 0, 3.35, h, w, gap, false, 0.034).map(([u, v]) => P(x0 + u, v, 0.025)), [0, lean, s]);
  });
}

// --- the wagon --------------------------------------------------------------------------------------

/** The Faccs self-discharging ballast hopper (vlakosimdb n_faccs, viamont_faccs), its loads hidden load parts. */
export function faccsHopperWagon(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(FACCS_PARAMS, params);
  const L = FACCS_LIVERIES.find((l) => l.value === livery)!;
  const c = new Wagon({ ...PALETTE, ...L.paint }, 0);
  const m = c.m;
  m.scope("hopper", () => {
    m.scope("body", () => hopperShell(m));
    hopperSeams(m);
    m.scope("inside", () => hopperTub(m));
    bulkLoads(m, [0, FACCS.floor, 0], (mat) => m.scope("heap", () => heap(c, mat)));
  });
  m.scope("supports", () => supports(c));
  m.scope("underframe", () => {
    frame(c);
    m.scope("chutes", () => chutes(m));
  });
  m.scope("discharge gear", () => { for (const s of [1, -1]) m.scope(sideName(s), () => dischargeGear(c, s)); });
  m.scope("compressor", () => compressor(c));
  m.scope("brake cocks", () => { for (const s of [1, -1]) m.scope(sideName(s), () => cocks(c, s)); });
  for (const e of [-1, 1]) m.scope(endName(e), () => platform(c, e));
  for (const s of [1, -1]) {
    m.scope(`${sideName(s)} data`, () => dataPanels(m, s));
    m.scope(`${livery} ${sideName(s)} lettering`, () => (livery === "viamont" ? viamontLettering(m, s) : cdLettering(m, s)));
  }
  m.scope("running gear", () => { for (const e of [-1, 1]) m.scope(`bogie ${e < 0 ? 1 : 2}`, () => bogieY25(c, (e * FACCS.pivots) / 2)); });
  return m;
}

/** The Faccs from afar (lodSteam.ts): the hopper on its end plates, the open bays, frame, chutes and bogies. */
export function faccsHopperWagonLod(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(FACCS_PARAMS, params);
  const L = FACCS_LIVERIES.find((l) => l.value === livery)!;
  const K = FACCS.corners;
  const both = (p: ReadonlyArray<Pt>): Pt[] => [...p, ...p.map(([a, b]): Pt => [-a, b]).reverse()];
  const upper: Clip = { section: both(K.map(([, y, z]): Pt => [z, y])), elevation: both(K.map(([x, y]): Pt => [x, y])) };
  const lower: Clip = { section: both([[1.5, 2.62], [0.62, 1.62]]), elevation: both([[2.45, 2.62], [2.45, 1.62]]) };
  const hopper = clipShell(0, [lower, upper], [[1.62, 2.62, "lower"], [2.62, 3.97, "upper"]], { end: [[1.62, 3.97, "lower"]], roof: "inside" });
  const board = (s: number) => ({ u: (s > 0 ? [0.08, 3.4] : [-3.4, -0.08]) as [number, number], y: [3.21, 3.65] as const, mat: "board", sides: [s], optional: 40 });
  const B = FACCS.beam;
  return freightWagonLod({
    palette: { ...WAGON_PALETTE, ...PALETTE, ...L.paint },
    shells: [
      livery === "viamont" ? { ...hopper, sideWindows: [board(1), board(-1)] } : hopper,
      wagonBox(0, -B, B, [[0.9, 1.34], [1.25, 1.34]], [[0.9, 1.25, "frame"]], { roof: "deck" }),
    ],
    parts: [
      ...[-1, 1].map((e) => platesPart(0, "upper", [[e * 3.92, 1.25], [e * 3.52, 2.5], [e * 2.45, 2.62], [e * 1.8, 2.45], [e * 1.8, 1.25]], PZ, 50)),
      blockPart(0, "chute", -1.92, 1.92, 0.4, 0.9, 1.1, 20),
      wagonBogies(0, [[-3.75, 1.8], [3.75, 1.8]], 0.88),
      ...BULK_LOOKS.map((look) => loadLodPart(look.commodities, FACCS.floor, roofBoxPart(0, look.mat, -3.84, 3.84, 0.77, 0.3, 3.86, 4.18))),
    ],
  });
}
