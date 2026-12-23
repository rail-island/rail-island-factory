// The Falls coal hopper (CSD Wap, Vagonka Poprad 1972-1983), drawn from photographs of the type
// (assets/wagon-falls/SOURCES.md): the CD Cargo wagons at Plzen, Brno and Ostrava, whose number
// 31 54 6687 815-6 the default carries. Registered by freightWagons.ts through hopperWagons.ts.
// See docs/models/freight-wagons.md.
//
// Every x below is the body's own: 0 at the centre post, which stands 0.25 m behind the middle of the
// buffer heads (X = x - 0.25); +x the end with the platform and ladder; y up from the rail. Lettering
// is placed at r, the reader's x: x = s * r on side s.
//
// Measured with one camera fitted to the near side-on Plzen photograph (1414 px focal length, 80 px/m
// at the side) and one to the Plzen three-quarter view, both scaled by the painted 7.20 m and 2.00 m:
//   hopper corners (|x|, y, |z|): rim 6.07, 3.93, 1.0; crease 6.14, 3.62, 1.36; crease 5.88, 3.19, 1.5;
//   lower crease 5.70, 2.88, 1.47; foot 5.62, 2.75, 1.36; hinge rail 5.78 long, 2.67..2.76 m up,
//   hinges at 1.02, 3.03 and 5.0; flaps 0.36..5.62, top 2.57, fold 1.17, bottom 0.87, seam at 3.03
//   end wall 5.78, its opening 0.92 either side at 1.28 up to 2.6; rear beam 6.06, front beam 6.45
//   buffer heads -6.49 and 7.00 (13.52 m painted on the wagon)
// Kept from the vlakosimdb wagon, against the photographs: the pivots 8.10 m apart (7.20 m painted).

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { resolveParams } from "./design.ts";
import { triangulate } from "./cdLogo.ts";
import { rods } from "./coachKit.ts";
import { FREIGHT_NUMBERS, type Clip, type Pt } from "./freightWagonParts.ts";
import type { HopperLivery } from "./hopperWagons.ts";
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, loadLodPart } from "./loadKit.ts";
import { blockPart, clipShell, freightWagonLod, roofBoxPart, wagonBogies } from "./lodSteam.ts";
import { strokeText } from "./strokeFont.ts";
import { WAGON_PALETTE, WAGON_WHEEL_R, Wagon } from "./wagonParts.ts";

/** The centre post's place behind the middle of the buffer heads, m. */
const OFF = 0.25;

/** The measured figures of the body, m (its own x). */
export const FALLS = {
  length: 13.5, offset: OFF, pivots: [-4.05, 4.05] as const, wheelbase: 2.0,
  /** The hopper's corners from the rim down: [|x|, y, |z|]. */
  corners: [[6.07, 3.93, 1.0], [6.14, 3.62, 1.36], [5.88, 3.19, 1.5], [5.7, 2.88, 1.47], [5.62, 2.75, 1.36]] as ReadonlyArray<readonly [number, number, number]>,
  hinges: [-5.0, -3.03, -1.02, 1.02, 3.03, 5.0] as readonly number[],
  flap: { x0: 0.37, x1: 5.62, top: 2.57, fold: 1.17, bottom: 0.87, z: 1.48, foot: 1.35, seam: 3.03 },
  wall: { x: 5.78, top: 2.71, half: 1.44, foot: 0.92, sill: 1.28, apex: 2.6 },
  floor: 1.17,
} as const;

/** What each livery's wagon shows: the full number where one is known, or the fleet number a photograph shows. */
export const FALLS_NUMBERS: Record<string, string> = { cd: FREIGHT_NUMBERS.falls.number, sd: "279", viamont: "33 56 6681 271-4" };

const RED = "#75403c", GREEN = "#417a50", GREY = "#74766a", LIGHT = "#b4b6b2";

export const FALLS_LIVERIES: readonly HopperLivery[] = [
  {
    value: "cd", title: "CD", source: "n_falls",
    paint: {
      upper: { color: RED, roughness: 0.65 }, lower: { color: "#6c3a37", roughness: 0.7 }, shade: { color: "#4e2a28", roughness: 0.8 },
      panel: { color: RED, roughness: 0.65 }, fold: { color: "#683633", roughness: 0.7 }, seam: { color: "#4a2826", roughness: 0.9 },
      wall: { color: "#7a4440", roughness: 0.7 }, rail: { color: "#7d4541", roughness: 0.6 }, platform: { color: "#4c4543", roughness: 0.85 },
      tread: { color: "#6d6762", roughness: 0.85 }, mark: { color: "#efece4", roughness: 0.5 },
    },
  },
  {
    value: "sd", title: "SD", source: "sd_falls",
    paint: {
      upper: { color: GREEN, roughness: 0.6 }, lower: { color: "#38704a", roughness: 0.65 }, shade: { color: "#28492f", roughness: 0.8 },
      panel: { color: GREY, roughness: 0.65 }, fold: { color: "#3c6e48", roughness: 0.65 }, seam: { color: "#55574e", roughness: 0.9 },
      wall: { color: "#6d6e66", roughness: 0.7 }, rail: { color: "#2b2d2a", roughness: 0.6 }, platform: { color: "#35362f", roughness: 0.85 },
      tread: { color: "#d8b32c", roughness: 0.6 }, mark: { color: "#eeeeea", roughness: 0.5 },
    },
  },
  {
    value: "viamont", title: "Viamont", source: "viamont_falls",
    paint: {
      upper: { color: LIGHT, roughness: 0.6 }, lower: { color: "#a9aba7", roughness: 0.65 }, shade: { color: "#6f716e", roughness: 0.75 },
      panel: { color: "#5e5f63", roughness: 0.6 }, fold: { color: "#3b4149", roughness: 0.6 }, seam: { color: "#434448", roughness: 0.9 },
      wall: { color: "#b9bbb7", roughness: 0.65 }, rail: { color: "#1d1d1f", roughness: 0.6 }, platform: { color: "#252527", roughness: 0.8 },
      tread: { color: "#3a3a3c", roughness: 0.8 }, mark: { color: "#e6e6e2", roughness: 0.5 },
    },
  },
];
export const FALLS_PARAMS: readonly ParamSpec[] = [
  { name: "livery", title: "Livery", default: FALLS_LIVERIES[0]!.value, values: FALLS_LIVERIES.map((l) => ({ value: l.value, title: l.title })) },
];

const PALETTE: Record<string, MaterialSpec> = {
  inside: { color: "#3a3836", roughness: 0.95 },
  saddle: { color: "#46413d", roughness: 0.95 },
  steelwork: { color: "#3a3634", roughness: 0.8 },
  bogie: { color: "#48423f", roughness: 0.9 },
  bogieDark: { color: "#211f1e", roughness: 0.95 },
  axleCap: { color: "#5b5a59", roughness: 0.7 },
  damper: { color: "#4d6170", roughness: 0.7 },
  underframe: { color: "#262322", roughness: 0.95 },
  steel: { color: "#6a625c", metallic: 0.2, roughness: 0.6 },
  wheel: { color: "#3b332e", roughness: 0.85 },
  bufferHead: { color: "#3b3735", metallic: 0.1, roughness: 0.6 },
  hose: { color: "#191919", roughness: 0.9 },
  hook: { color: "#d8b32c", roughness: 0.6 },
  signalRed: { color: "#c22a1c", roughness: 0.5 },
  white: { color: "#eceae4", roughness: 0.6 },
  teal: { color: "#2f9c86", roughness: 0.5 },
  ink: { color: "#1d2022", roughness: 0.6 },
  logoYellow: { color: "#d9cd55", roughness: 0.5 },
  ...LOAD_PALETTE,
};

const sideName = (s: number) => (s > 0 ? "right side" : "left side");
const endName = (e: number) => (e > 0 ? "front end" : "rear end");

/** A point given in the body's own x. */
const V = (x: number, y: number, z: number): Vec3 => [x - OFF, y, z];

/** A planar convex polygon facing along `n`, as a fan. */
function face(m: MeshBuilder, mat: string, p: Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, pts, n);
}

const area = (p: Pt[]): number => p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]!; return a + x * v - u * y; }, 0);

/**
 * A flat plate with any simple outline and an optional convex hole: across the wagon (`axis` "x",
 * the outline in (z, y), between x = w0 and w1) or along it (`axis` "z", in (x, y), between z = w0 and w1).
 */
function plate(m: MeshBuilder, mat: string, axis: "x" | "z", outline: Pt[], w0: number, w1: number, hole?: Pt[]): void {
  const at = (p: Pt, w: number): Vec3 => (axis === "x" ? V(w, p[1], p[0]) : V(p[0], p[1], w));
  const dir = (a: number, b: number, c: number): Vec3 => (axis === "x" ? [c, b, a] : [a, b, c]);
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
    for (const [w, n] of [[Math.max(w0, w1), 1], [Math.min(w0, w1), -1]] as const) m.facets(mat, t.map((k): Vec3 => at(poly[k]!, w)), dir(0, 0, n));
  }
  for (const r of rings)
    r.forEach((p, k) => {
      const q = r[(k + 1) % r.length]!;
      m.facets(mat, [at(p, w0), at(q, w0), at(q, w1), at(p, w0), at(q, w1), at(p, w1)], dir(q[1] - p[1], p[0] - q[0], 0));
    });
}

/** A round bar through points given in the body's own x. */
const bar = (m: MeshBuilder, mat: string, p: Array<[number, number, number]>, r: number, n = 5): void => rods(m, mat, p.map(([x, y, z]): Vec3 => V(x, y, z)), r, n);

// --- the hopper ------------------------------------------------------------------------------

/** A folded shell of the hopper's five corners: the side sheets and one sheet per end below the rim's strip. */
function foldedSheets(m: MeshBuilder, mats: { side: string; end: string }, K: ReadonlyArray<readonly [number, number, number]>, k: 1 | -1): void {
  for (const s of [-1, 1])
    for (let i = 0; i + 1 < K.length; i++) {
      const [a, b] = [K[i]!, K[i + 1]!];
      const n: Vec3 = [0, k * (b[2] - a[2]), k * s * (a[1] - b[1])];
      face(m, mats.side, [V(-a[0], a[1], s * a[2]), V(a[0], a[1], s * a[2]), V(b[0], b[1], s * b[2]), V(-b[0], b[1], s * b[2])], n);
    }
  for (const e of [-1, 1]) {
    const row = (i: number, s: number): Vec3 => V(e * K[i]![0], K[i]![1], s * K[i]![2]);
    face(m, mats.end, [row(0, -1), row(0, 1), row(1, 1), row(1, -1)], [k * e, 0.2 * k, 0]);
    // the sloped sheet is one plane, its outline the body's section
    face(m, mats.end, [row(1, -1), row(1, 1), row(2, 1), row(3, 1), row(4, 1), row(4, -1), row(3, -1), row(2, -1)], [k * e, -0.59 * k, 0]);
  }
}

/** |x| of the sloped end sheet at height y. */
const endSheet = (y: number): number => 6.14 - 0.5977 * (3.62 - y);

/** The corners with |x| moved onto the end sheet's plane, so it is flat. */
const CORNERS = FALLS.corners.map(([x, y, z], i): readonly [number, number, number] => [i === 0 ? x : endSheet(y), y, z]);
/** The inside's corners, the sheets' thickness in. */
const INNER = CORNERS.map(([x, y, z]): readonly [number, number, number] => [x - 0.035, y, z - 0.03]);

function hopperUpper(m: MeshBuilder): void {
  foldedSheets(m, { side: "upper", end: "wall" }, CORNERS, 1);
  // the rim between the outer and the inner sheets
  const [o, i] = [CORNERS[0]!, INNER[0]!];
  for (const s of [-1, 1]) {
    face(m, "upper", [V(-o[0], o[1], s * o[2]), V(o[0], o[1], s * o[2]), V(i[0], o[1], s * i[2]), V(-i[0], o[1], s * i[2])], [0, 1, 0]);
    face(m, "wall", [V(s * o[0], o[1], -o[2]), V(s * o[0], o[1], o[2]), V(s * i[0], o[1], i[2]), V(s * i[0], o[1], -i[2])], [0, 1, 0]);
  }
}

/** The welds down the hopper's side, the gussets on the hinge rail and the bead along the crease. */
function hopperSeams(m: MeshBuilder, s: number): void {
  const strip = (x: number, i: number, w: number) => {
    const [a, b] = [CORNERS[i]!, CORNERS[i + 1]!];
    const l = Math.hypot(b[1] - a[1], b[2] - a[2]);
    const [ny, nz] = [(0.01 * (b[2] - a[2])) / l, (s * 0.01 * (a[1] - b[1])) / l];
    const P = (u: number, c: readonly [number, number, number]): Vec3 => V(u, c[1] + ny, s * c[2] + nz);
    m.slab("lower", [P(x - w, a), P(x + w, a), P(x + w, b), P(x - w, b)], [0, -1.6 * ny, -1.6 * nz]);
  };
  FALLS.hinges.forEach((x, k) => m.scope(`weld ${k + 1}`, () => {
    for (const i of Math.abs(x) === 3.03 ? [0, 1, 2] : [2]) strip(x, i, 0.008);
    // the gusset between the hopper's underside and the hinge rail
    m.slab("upper", [V(x - 0.012, 2.87, s * 1.468), V(x - 0.012, 2.755, s * 1.495), V(x - 0.012, 2.755, s * 1.37)], [0.024, 0, 0]);
  }));
  m.scope("middle weld", () => { for (const i of [0, 1]) strip(0, i, 0.008); });
  m.scope("crease bead", () => {
    const y = 3.19;
    m.slab("lower", [V(-5.86, y + 0.012, s * 1.505), V(5.86, y + 0.012, s * 1.505), V(5.86, y - 0.012, s * 1.508), V(-5.86, y - 0.012, s * 1.508)], [0, 0, -s * 0.03]);
  });
}

/** The inside of the hopper: its sheets, the walls down to the gates, the saddle between them and the box across the middle. */
function hopperInside(c: Wagon): void {
  const m = c.m;
  m.scope("sheets", () => foldedSheets(m, { side: "inside", end: "inside" }, INNER, -1));
  const [x1, y1, z1] = INNER[4]!;
  const f = FALLS.floor;
  m.scope("walls", () => {
    for (const s of [-1, 1]) face(m, "inside", [V(-x1, y1, s * z1), V(x1, y1, s * z1), V(x1, f, s * z1), V(-x1, f, s * z1)], [0, 0, -s]);
    for (const e of [-1, 1]) for (const s of [-1, 1]) m.slab("inside", [V(e * x1, y1, 0), V(e * x1, y1, s * z1), V(e * x1, f, s * z1), V(e * x1, f, s * 0.97), V(e * x1, 2.58, 0)], [e * 0.012, 0, 0]);
  });
  // the saddle over the underframe, open at both ends, and the closed gates beside it
  m.scope("saddle", () => {
    for (const s of [-1, 1]) {
      m.slab("saddle", [V(-FALLS.wall.x + 0.03, 2.58, 0), V(FALLS.wall.x - 0.03, 2.58, 0), V(FALLS.wall.x - 0.03, f, s * 0.97), V(-FALLS.wall.x + 0.03, f, s * 0.97)], [0, -0.012, -s * 0.012]);
      m.slab("inside", [V(-x1, f, s * 0.97), V(x1, f, s * 0.97), V(x1, f, s * z1), V(-x1, f, s * z1)], [0, -0.02, 0]);
    }
    m.rod("saddle", V(-x1, 2.58, 0), V(x1, 2.58, 0), 0.035, 6);
  });
  m.scope("middle box", () => c.box("inside", -0.38, 0.38, f + 0.004, 2.84, -z1 + 0.002, z1 - 0.002));
  // the gussets down the walls at the hinges, and the ties under the end sheets
  m.scope("gussets", () => {
    for (const s of [-1, 1]) for (const x of [-5.0, -3.03, -1.02, 1.02, 3.03, 5.0]) m.slab("inside", [V(x - 0.01, 3.55, s * 1.31), V(x - 0.01, 2.6, s * 1.31), V(x - 0.01, 2.78, s * 0.98)], [0.02, 0, 0]);
    for (const e of [-1, 1]) m.slab("inside", [V(e * 6.02, 3.72, -0.012), V(e * 5.6, 2.8, -0.012), V(e * 5.3, 2.75, -0.012)], [0, 0, 0.024]);
  });
}

/** The heap of one bulk load: two mounds, its edges just under the rim's lean. */
function heap(c: Wagon, mat: string): void {
  const [x1, half] = [5.98, 1.18];
  c.heap(mat, -x1, x1, half, 18, 5, (x, z) => {
    const t = Math.abs(x) / x1;
    const end = Math.min(1, (x1 - Math.abs(x)) / 0.9);
    const mound = 0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 2;
    return 3.6 + end * 0.56 * mound * (1 - (z / half) ** 2) + 0.015 * Math.sin(8 * x + 5 * z) * end * (1 - (z / half) ** 2);
  });
}

// --- the lower body --------------------------------------------------------------------------------

/** One discharge flap: the upright panel, its fold, the lower sheet leaning in, the seam and the hinge line. */
function flap(m: MeshBuilder, s: number, e: number): void {
  const F = FALLS.flap;
  const [a, b] = e > 0 ? [F.x0, F.x1] : [-F.x1, -F.x0];
  m.slab("panel", [V(a, F.fold, s * F.z), V(b, F.fold, s * F.z), V(b, F.top, s * F.z), V(a, F.top, s * F.z)], [0, 0, -s * 0.09]);
  m.slab("fold", [V(a, F.bottom, s * F.foot), V(b, F.bottom, s * F.foot), V(b, F.fold - 0.02, s * F.z), V(a, F.fold - 0.02, s * F.z)], [0, 0.04, -s * 0.08]);
  m.slab("fold", [V(a, F.fold - 0.02, s * (F.z + 0.008)), V(b, F.fold - 0.02, s * (F.z + 0.008)), V(b, F.fold + 0.004, s * (F.z + 0.008)), V(a, F.fold + 0.004, s * (F.z + 0.008))], [0, 0, -s * 0.04]);
  // the edge bar along the foot
  m.slab("fold", [V(a, F.bottom + 0.075, s * 1.396), V(b, F.bottom + 0.075, s * 1.396), V(b, F.bottom - 0.004, s * 1.36), V(a, F.bottom - 0.004, s * 1.36)], [0, 0.01, -s * 0.03]);
  const x = e * F.seam;
  face(m, "seam", [V(x - 0.009, F.fold + 0.005, s * (F.z + 0.004)), V(x + 0.009, F.fold + 0.005, s * (F.z + 0.004)), V(x + 0.009, F.top, s * (F.z + 0.004)), V(x - 0.009, F.top, s * (F.z + 0.004))], [0, 0, s]);
  face(m, "seam", [V(x - 0.009, F.fold - 0.022, s * (F.z + 0.003)), V(x + 0.009, F.fold - 0.022, s * (F.z + 0.003)), V(x + 0.009, F.bottom + 0.08, s * 1.402), V(x - 0.009, F.bottom + 0.08, s * 1.402)], [0, -0.4, s]);
}

/** The recessed plate between the flaps with its neck, its two handles and the foot of the post. */
function centrePost(m: MeshBuilder, s: number): void {
  m.slab("lower", [V(-0.4, 0.88, s * 1.365), V(0.4, 0.88, s * 1.365), V(0.4, 2.67, s * 1.365), V(-0.4, 2.67, s * 1.365)], [0, 0, -s * 0.03]);
  const half: Pt[] = [[0.325, 2.56], [0.325, 1.56], [0.29, 1.5], [0.215, 1.38], [0.215, 1.11]];
  plate(m, "upper", "z", [...half, ...half.map(([x, y]): Pt => [-x, y]).reverse()], s * 1.38, s * 1.425);
  for (const y of [2.05, 1.2]) bar(m, "shade", [[-0.1, y, s * 1.425], [-0.08, y, s * 1.452], [0.08, y, s * 1.452], [0.1, y, s * 1.425]], 0.009, 4);
  for (const x of [-0.17, 0.17]) m.slab("shade", [V(x - 0.025, 2.38, s * 1.44), V(x + 0.025, 2.38, s * 1.44), V(x + 0.012, 2.35, s * 1.44), V(x - 0.012, 2.35, s * 1.44)], [0, 0, -s * 0.03]);
  // the foot, with the change-over lever's plate below it
  m.slab("upper", [V(-0.3, 0.86, s * 1.42), V(0.3, 0.86, s * 1.42), V(0.33, 1.07, s * 1.42), V(-0.33, 1.07, s * 1.42)], [0, 0, -s * 0.05]);
}

/** A flap's lock: the drum in the post's gap inside its bright bracket. */
function lock(m: MeshBuilder, s: number, x: number, d: number): void {
  const [a, b] = [Math.min(x, x + d * 0.13), Math.max(x, x + d * 0.13)];
  m.slab("shade", [V(a + 0.01, 1.12, s * 1.43), V(b - 0.01, 1.12, s * 1.43), V(b - 0.01, 1.48, s * 1.43), V(a + 0.01, 1.48, s * 1.43)], [0, 0, -s * 0.06]);
  m.scope("bracket", () => {
    const z = s * 1.462;
    bar(m, "rail", [[x, 1.4, z], [x + d * 0.12, 1.4, z], [x + d * 0.14, 1.37, z], [x + d * 0.14, 1.2, z], [x + d * 0.12, 1.17, z], [x, 1.17, z]], 0.016, 4);
    const ring = ngon(6, 0.045, 0, x + d * 0.06 - OFF, 1.285);
    m.sweep("steelwork", "z", ring, s * 1.42, ring, s * 1.475);
  });
}

function lowerBody(m: MeshBuilder): void {
  const F = FALLS.flap;
  for (const e of [-1, 1]) m.scope(`half ${e < 0 ? 1 : 2}`, () => { for (const s of [1, -1]) m.scope(sideName(s), () => flap(m, s, e)); });
  m.scope("centre post", () => { for (const s of [1, -1]) m.scope(sideName(s), () => centrePost(m, s)); });
  for (const s of [1, -1])
    m.scope(`${sideName(s)} frame`, () => {
      // the wall in the shadow behind the flaps, the hinge rail over them and the hinges
      m.slab("shade", [V(-5.61, 0.9, s * 1.345), V(5.61, 0.9, s * 1.345), V(5.61, 2.735, s * 1.345), V(-5.61, 2.735, s * 1.345)], [0, 0, -s * 0.012]);
      m.scope("hinge rail", () => m.slab("rim", [V(-5.79, 2.672, s * 1.5), V(5.79, 2.672, s * 1.5), V(5.79, 2.742, s * 1.5), V(-5.79, 2.742, s * 1.5)], [0, 0.02, -s * 0.16]));
      FALLS.hinges.forEach((x, k) => m.scope(`hinge ${k + 1}`, () => {
        for (const d of [-0.045, 0.045]) m.slab("rim", [V(x + d - 0.012, F.top - 0.05, s * 1.485), V(x + d + 0.012, F.top - 0.05, s * 1.485), V(x + d + 0.012, 2.68, s * 1.485), V(x + d - 0.012, 2.68, s * 1.485)], [0, 0, -s * 0.05]);
      }));
      m.scope("locks", () => { for (const [x, d] of [[-0.36, 1], [0.36, -1], [5.645, 1], [-5.645, -1]] as Pt[]) lock(m, s, x, d); });
    });
}

/** The label holder on the first flap, a card in it. */
function labelHolder(m: MeshBuilder, s: number): void {
  const [a, b] = [Math.min(-s * 4.78, -s * 4.42), Math.max(-s * 4.78, -s * 4.42)];
  m.slab("shade", [V(a, 1.21, s * 1.505), V(b, 1.21, s * 1.505), V(b, 1.5, s * 1.505), V(a, 1.5, s * 1.505)], [0, 0, -s * 0.03]);
  m.slab("lower", [V(a - 0.015, 1.49, s * 1.52), V(b + 0.015, 1.49, s * 1.52), V(b + 0.015, 1.51, s * 1.52), V(a - 0.015, 1.51, s * 1.52)], [0, 0, -s * 0.04]);
  const w = -s * 4.66;
  face(m, "white", [V(w - 0.105, 1.22, s * 1.51), V(w + 0.105, 1.24, s * 1.51), V(w + 0.105, 1.4, s * 1.51), V(w - 0.105, 1.38, s * 1.51)], [0, 0, s]);
}

// --- the ends -----------------------------------------------------------------------------------------

/** An end wall: two plates either side of the open triangle under the saddle, their flange, the corner posts and grab rails. */
function endWall(c: Wagon, e: number): void {
  const m = c.m;
  const W = FALLS.wall;
  const [x0, x1] = [e * (W.x - 0.03), e * W.x];
  m.scope("wall", () => {
    for (const s of [-1, 1]) {
      const o: Pt[] = [[s * 0.004, W.top], [s * W.half, W.top], [s * W.half, W.sill], [s * W.foot, W.sill], [s * 0.004, W.apex]];
      // the inspection opening beside the ladder's foot
      const hole: Pt[] = [[-0.5, 2.6], [-1.08, 2.6], [-1.08, 2.4], [-0.95, 2.12], [-0.66, 2.12]];
      plate(m, "wall", "x", o, x0, x1, e > 0 && s < 0 ? hole : undefined);
      // the flange round the opening
      const l = Math.hypot(W.foot, W.apex - W.sill);
      const [nz, ny] = [(W.apex - W.sill) / l, W.foot / l];
      m.slab("wall", [V(x1, W.sill, s * W.foot), V(x1, W.apex, s * 0.01), V(x1, W.apex + 0.03 * ny + 0.02, s * (0.01 + 0.03 * nz)), V(x1, W.sill, s * (W.foot + 0.035))].map(([x, y, z]): Vec3 => [x + e * 0.05, y, z]), [-e * 0.05, 0, 0]);
      // the corner post down to the frame's foot
      c.box("wall", e * 5.6, e * W.x, 0.93, W.sill, s * 1.2, s * W.half);
      m.slab("wall", [V(e * 5.64, 2.66, s * 1.36), V(e * 5.64, 1.0, s * 1.36), V(e * 5.7, 1.0, s * W.half), V(e * W.x, 2.0, s * W.half), V(e * W.x, 2.66, s * W.half)].map(([x, y]): Vec3 => [x, y, s * (W.half + 0.012)]), [0, 0, -s * 0.05]);
      bar(m, "rail", [[e * W.x, 2.43, s * 1.37], [e * 5.86, 2.43, s * 1.37], [e * 5.86, 1.42, s * 1.37], [e * W.x, 1.42, s * 1.37]], 0.017, 5);
    }
    m.slab("wall", [V(e * (W.x + 0.03), W.top, -1.44), V(e * (W.x + 0.03), W.top, 1.44), V(e * 5.55, W.top, 1.44), V(e * 5.55, W.top, -1.44)], [0, 0.016, 0]);
  });
  // what stands in the opening: the discharge cylinder, its shaft and arms
  m.scope("discharge gear", () => {
    const drum = (r: number): Ring => ngon(10, r, 0, 0.1, 1.78);
    m.sweep("steelwork", "x", drum(0.2), e * 5.1 - OFF, drum(0.2), e * 5.66 - OFF);
    m.sweep("bogieDark", "x", drum(0.13), e * 5.66 - OFF, drum(0.08), e * 5.72 - OFF);
    m.rod("steelwork", V(e * 5.55, 1.5, -0.7), V(e * 5.55, 1.5, 0.7), 0.045, 6);
    for (const z of [-0.38, 0.42]) m.slab("steelwork", [V(e * 5.6, 1.45, z), V(e * 5.68, 1.52, z), V(e * 5.72, 1.98, z * 0.6), V(e * 5.64, 1.98, z * 0.6)], [0, 0, 0.03]);
    c.box("bogieDark", e * 5.35, e * 5.5, 1.19, 1.36, -0.85, 0.85);
  });
}

/** The platform end's own: the pipework bracket over the opening, hoop rail, handbrake, ladder and steps. */
function platform(c: Wagon): void {
  const m = c.m;
  m.scope("deck", () => {
    c.box("platform", 5.79, 6.47, 1.27, 1.31, -1.3, 1.3);
    for (let k = 0; k < 6; k++) face(m, "bogieDark", [V(5.86 + k * 0.1, 1.313, -1.24), V(5.89 + k * 0.1, 1.313, -1.24), V(5.89 + k * 0.1, 1.313, 1.24), V(5.86 + k * 0.1, 1.313, 1.24)], [0, 1, 0]);
    c.box("platform", 6.33, 6.45, 0.9, 1.27, -1.24, 1.24);
    for (const s of [-1, 1]) {
      c.sideBox("platform", s, 5.79, 6.45, 0.92, 1.27, 1.245, 1.3);
      for (const x of [5.84, 6.34]) for (const y of [0.98, 1.09, 1.2]) c.sideBox("steelwork", s, x - 0.012, x + 0.012, y - 0.012, y + 0.012, 1.3, 1.31);
    }
  });
  m.scope("steps", () => {
    for (const s of [-1, 1]) {
      for (const [y, a, b] of [[0.88, 5.82, 6.5], [0.58, 5.8, 6.42]] as const) {
        c.sideBox("tread", s, a, b, y, y + 0.035, 1.2, 1.46);
        c.sideBox("bogieDark", s, a + 0.05, b - 0.05, y + 0.03, y + 0.037, 1.24, 1.42);
      }
      for (const x of [5.98, 6.28]) m.slab("tread", [V(x - 0.035, 0.9, s * 1.33), V(x + 0.035, 0.9, s * 1.33), V(x + 0.035, 0.6, s * 1.36), V(x - 0.035, 0.6, s * 1.36)], [0, 0, -s * 0.02]);
      m.slab("platform", [V(6.47, 1.2, s * 1.34), V(6.53, 1.2, s * 1.34), V(6.4, 0.5, s * 1.44), V(6.34, 0.5, s * 1.44)], [0, 0, -s * 0.025]);
    }
  });
  m.scope("railing", () => {
    const h: Array<[number, number, number]> = [[6.4, 1.29, 1.27], [6.52, 1.5, 1.25], [6.52, 2.19, 1.25], [6.52, 2.27, 1.17]];
    bar(m, "rail", [...h, ...h.map(([x, y, z]): [number, number, number] => [x, y, -z]).reverse()], 0.022, 6);
  });
  m.scope("handbrake", () => {
    m.rod("steelwork", V(6.58, 0.92, 1.0), V(6.58, 2.36, 1.0), 0.028, 6);
    c.box("steelwork", 6.53, 6.63, 2.02, 2.24, 0.93, 1.07);
    m.rod("steelwork", V(6.58, 2.36, 1.0), V(6.58, 2.42, 0.72), 0.017, 5);
    m.rod("signalRed", V(6.58, 2.41, 0.72), V(6.58, 2.56, 0.72), 0.024, 6);
    c.box("steelwork", 6.44, 6.62, 1.0, 1.1, 0.95, 1.05);
  });
  m.scope("pipework", () => {
    c.box("wall", 5.8, 5.98, 2.06, 2.68, -0.17, 0.2);
    c.box("steelwork", 5.8, 6.04, 1.9, 2.06, -0.24, 0.28);
    for (const [z, y] of [[-0.12, 2.02], [0.2, 2.3]] as Pt[]) m.rod("signalRed", V(6.0, y, z), V(6.12, y + 0.08, z), 0.025, 5);
    bar(m, "steelwork", [[5.9, 1.95, -0.2], [5.95, 1.88, -0.42], [5.86, 2.05, -0.72], [5.72, 2.3, -0.8]], 0.022, 5);
    bar(m, "hook", [[5.86, 1.9, 0.02], [5.86, 1.52, 0.05]], 0.012, 4);
    // the valve behind the inspection opening
    c.box("axleCap", 5.62, 5.72, 2.24, 2.42, -0.88, -0.74);
  });
  m.scope("ladder", () => {
    const line: Pt[] = [[6.5, 1.31], [6.43, 2.6], [6.36, 3.84]];
    const zs = [-0.87, -0.45];
    for (const z of zs) {
      for (let i = 0; i < 2; i++) {
        const [a, b] = [line[i]!, line[i + 1]!];
        m.slab("rail", [V(a[0] - 0.035, a[1], z - 0.011), V(a[0] + 0.035, a[1], z - 0.011), V(b[0] + 0.035, b[1], z - 0.011), V(b[0] - 0.035, b[1], z - 0.011)], [0, 0, 0.022]);
      }
      c.box("rail", 6.08, 6.4, 3.84, 3.9, z - 0.012, z + 0.012);
      m.slab("rail", [V(5.79, 1.6, z - 0.01), V(6.46, 1.6, z - 0.01), V(6.46, 1.65, z - 0.01), V(5.79, 1.65, z - 0.01)], [0, 0, 0.02]);
    }
    for (let k = 0; k < 8; k++) {
      const y = 1.62 + k * 0.29;
      const x = y < 2.6 ? 6.5 - ((y - 1.31) / 1.29) * 0.07 : 6.43 - ((y - 2.6) / 1.24) * 0.07;
      c.box("rail", x - 0.022, x + 0.022, y - 0.014, y + 0.014, zs[0]!, zs[1]!);
    }
    c.box("rail", 6.34, 6.38, 3.85, 3.89, zs[0]!, zs[1]!);
  });
}

/** Buffers, coupling and hoses on end e: the beam's face at |x| = beam, the heads' at head. */
function drawGear(c: Wagon, e: number, beam: number, head: number): void {
  const m = c.m;
  if (e < 0)
    m.scope("buffer beam", () => {
      c.box("platform", -beam, -FALLS.wall.x + 0.01, 0.83, 1.3, -1.26, 1.26);
      for (const s of [-1, 1]) {
        c.sideBox("tread", s, -6.02, -5.66, 0.58, 0.615, 1.2, 1.42);
        for (const x of [-5.98, -5.7]) m.slab("platform", [V(x - 0.02, 0.88, s * 1.22), V(x + 0.02, 0.88, s * 1.22), V(x + 0.02, 0.6, s * 1.32), V(x - 0.02, 0.6, s * 1.32)], [0, 0, -s * 0.02]);
      }
    });
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) {
      const seg = (mat: string, r0: number, r1: number, a: number, b: number, n = 12) => m.sweep(mat, "x", ngon(n, r0, 0, z, 1.05), e * a - OFF, ngon(n, r1, 0, z, 1.05), e * b - OFF);
      c.box("platform", e * beam, e * (beam + 0.025), 0.86, 1.24, z - 0.19, z + 0.19);
      seg("buffer", 0.15, 0.14, beam + 0.02, head - 0.24);
      seg("steelwork", 0.115, 0.115, head - 0.25, head - 0.06);
      seg("bufferHead", 0.16, 0.225, head - 0.075, head - 0.03, 16);
      seg("bufferHead", 0.225, 0.2, head - 0.03, head, 16);
    }
  });
  m.scope("coupling", () => {
    const X = (d: number) => e * (beam + d);
    c.box("steelwork", X(0.005), X(0.26), 0.98, 1.1, -0.05, 0.05);
    m.slab("steelwork", [V(X(0.24), 0.98, 0.03), V(X(0.36), 0.94, 0.03), V(X(0.38), 1.12, 0.03), V(X(0.24), 1.1, 0.03)], [0, 0, -0.06]);
    bar(m, "steelwork", [[X(0.28), 1.0, 0.07], [X(0.24), 0.7, 0.07], [X(0.2), 0.48, 0.045], [X(0.2), 0.48, -0.045], [X(0.24), 0.7, -0.07], [X(0.28), 1.0, -0.07]], 0.022, 5);
    for (const k of [-1, 1]) {
      bar(m, "hose", [[X(0), 0.93, k * 0.4], [X(0.18), 0.84, k * 0.4], [X(0.2), 0.56, k * 0.4], [X(0.12), 0.42, k * 0.3], [X(0.05), 0.46, k * 0.18]], 0.026, 5);
      bar(m, "steelwork", [[X(-0.02), 0.9, k * 1.12], [X(0.08), 0.72, k * 1.12], [X(0.08), 0.72, k * 0.72], [X(-0.02), 0.9, k * 0.72]], 0.016, 5);
    }
  });
}

/** What shows below the flaps: the longitudinals, cross members, reservoir, brake cylinder and change-over plates. */
function underframe(c: Wagon): void {
  const m = c.m;
  m.scope("frame", () => {
    c.box("underframe", -6.0, 6.3, 0.84, 1.14, -0.17, 0.17);
    for (const s of [-1, 1]) c.sideBox("underframe", s, -5.75, 5.75, 0.78, 0.95, 1.06, 1.25);
    for (const x of [-5.4, -2.2, -0.45, 0.45, 2.2, 5.4]) c.box("underframe", x - 0.05, x + 0.05, 0.82, 0.96, -1.06, 1.06);
    for (const x of FALLS.pivots) c.box("underframe", x - 0.24, x + 0.24, 0.86, 1.1, -1.06, 1.06);
  });
  m.scope("brake gear", () => {
    const tank = ngon(12, 0.19, 0, 0.62, 0.66);
    m.sweep("steelwork", "x", tank, -1.75 - OFF, tank, -0.5 - OFF);
    const cyl = ngon(12, 0.17, 0, -0.6, 0.66);
    m.sweep("steelwork", "x", cyl, 0.7 - OFF, cyl, 1.3 - OFF);
    m.sweep("bogieDark", "x", ngon(12, 0.2, 0, -0.6, 0.66), 1.3 - OFF, ngon(12, 0.2, 0, -0.6, 0.66), 1.36 - OFF);
    m.rod("steelwork", V(-2.4, 0.6, 0), V(2.4, 0.6, 0), 0.028, 6);
    m.rod("steelwork", V(0.55, 0.68, -1.2), V(0.55, 0.68, 1.2), 0.022, 5);
    for (const s of [-1, 1]) {
      // the load change-over plate and its red lever, beside the centre post
      c.sideBox("white", s, 0.14, 0.34, 0.63, 0.81, 1.25, 1.27);
      m.slab("signalRed", [V(0.165, 0.76, s * 1.285), V(0.2, 0.79, s * 1.285), V(0.305, 0.68, s * 1.285), V(0.28, 0.655, s * 1.285)], [0, 0, -s * 0.02]);
      c.sideBox("steelwork", s, 0.2, 0.28, 0.77, 0.88, 1.2, 1.245);
      c.sideBox("signalRed", s, -0.2, -0.1, 0.67, 0.72, 1.2, 1.26);
      c.sideBox("steelwork", s, -0.24, -0.06, 0.72, 0.8, 1.1, 1.24);
    }
  });
  m.scope("tow hooks", () => {
    for (const s of [-1, 1])
      plate(m, "hook", "z", ([[-0.05, 0.9], [0.05, 0.9], [0.04, 0.78], [0.12, 0.8], [0.09, 0.73], [0, 0.7], [-0.09, 0.73], [-0.12, 0.8], [-0.04, 0.78]] as Pt[]).map(([x, y]): Pt => [s * 4.06 + x, y]), s * 1.27, s * 1.3);
  });
}

// --- bogies -------------------------------------------------------------------------------------------------

/**
 * The type 26-2.8 bogie of the photographs: a deep pressed side frame with a round hole over the
 * belly, an arch over each axle box, the box's round cover and damper, and the strap under it.
 */
function bogie26(c: Wagon, xc: number, marks: string | null): void {
  const m = c.m;
  const r = WAGON_WHEEL_R, h = FALLS.wheelbase / 2;
  const ay = r * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const dx of [-h, h]) m.scope("wheelset", () => c.wheelset(xc + dx - OFF, r));
    m.scope("frame", () => {
      for (const s of [-1, 1])
        m.scope(sideName(s), () => {
          const [z0, z1] = [s * 0.98, s * 1.07];
          const hole = Array.from({ length: 8 }, (_, k): Pt => [xc + 0.115 * Math.cos((k * Math.PI) / 4), 0.61 + 0.115 * Math.sin((k * Math.PI) / 4)]);
          plate(m, "bogie", "z", [[xc - 0.42, 0.29], [xc + 0.42, 0.29], [xc + 0.42, 0.79], [xc - 0.42, 0.79]], z0, z1, hole);
          for (const e of [-1, 1]) {
            const P = (p: Pt[]) => p.map(([x, y]): Pt => [xc + e * x, y]);
            plate(m, "bogie", "z", P([[0.42, 0.29], [0.58, 0.29], [0.68, 0.24], [1.28, 0.24], [1.38, 0.33], [1.5, 0.5], [1.6, 0.6], [1.6, 0.74], [1.42, 0.79], [0.42, 0.79]]), z0, z1, P([[0.72, 0.285], [1.24, 0.285], [1.31, 0.42], [1.2, 0.68], [0.8, 0.68], [0.69, 0.42]]));
            // the strap under the axle box, the box and its cover
            c.sideBox("bogie", s, xc + e * 0.68, xc + e * 1.28, 0.245, 0.275, 0.95, 1.16);
            c.sideBox("bogieDark", s, xc + e * h - 0.13, xc + e * h + 0.13, 0.32, 0.62, 0.86, 1.06);
            const X = xc + e * h - OFF;
            m.sweep("axleCap", "z", ngon(10, 0.145, 0, X, ay), s * 1.06, ngon(10, 0.125, 0, X, ay), s * 1.17);
            m.sweep("axleCap", "z", ngon(10, 0.125, 0, X, ay), s * 1.17, ngon(10, 0.06, 0, X, ay), s * 1.2);
            c.sideBox("damper", s, xc + e * h - 0.03, xc + e * h + 0.03, 0.61, 0.76, 1.07, 1.14);
            c.sideBox("bogie", s, xc + e * h - 0.09, xc + e * h + 0.09, 0.75, 0.8, 1.07, 1.17);
          }
          // the flanges along the top and the belly
          c.sideBox("bogie", s, xc - 1.6, xc + 1.6, 0.775, 0.805, 0.93, 1.12);
          c.sideBox("bogie", s, xc - 0.56, xc + 0.56, 0.275, 0.3, 0.93, 1.12);
          if (marks) text(m, "mark", s, 1.075, s * xc - 0.37, 0.355, 0.06, marks, 0.5);
        });
      c.box("bogie", xc - 0.3, xc + 0.3, 0.42, 0.78, -0.98, 0.98);
      m.prism("underframe", ngon(12, 0.2, 0, xc - OFF, 0), 0.78, 0.87);
      for (const s of [-1, 1]) c.sideBox("underframe", s, xc - 0.14, xc + 0.14, 0.8, 0.87, 0.72, 1.0);
      for (const e of [-1, 1]) {
        c.box("bogie", xc + e * 1.53, xc + e * 1.6, 0.62, 0.74, -0.99, 0.99);
        for (const d of [-1, 1]) {
          c.box("underframe", xc + e * h + d * (r + 0.03), xc + e * h + d * (r + 0.07), 0.4, 0.46, -0.66, 0.66);
          for (const s of [-1, 1]) c.sideBox("underframe", s, xc + e * h + d * (r + 0.02), xc + e * h + d * (r + 0.075), 0.32, 0.62, 0.66, 0.8);
        }
      }
    });
  });
}

// --- paint -----------------------------------------------------------------------------------------------------

/** Lettering on side s at |z| = z from the reader's x r on, foot at y, h tall. */
function text(m: MeshBuilder, mat: string, s: number, z: number, r: number, y: number, h: number, str: string, w = 0.54, stroke = 0.15): void {
  m.facets(mat, strokeText(str, s * r, y, h, h * w, h * 0.13, s < 0, h * stroke).map(([u, v]): Vec3 => V(u, v, s * z)), [0, 0, s]);
}

/** Painted lines on side s: [r0, y0, r1, y1], `t` wide. */
function lines(m: MeshBuilder, mat: string, s: number, z: number, segs: Array<[number, number, number, number]>, t: number): void {
  const pts: Vec3[] = [];
  for (const [a, b, c, d] of segs) {
    const l = Math.hypot(c - a, d - b);
    const [ux, uy] = [((c - a) / l) * (t / 2), ((d - b) / l) * (t / 2)];
    const P = (x: number, y: number): Vec3 => V(s * x, y, s * z);
    const [p, q, r, k] = [P(a - ux - uy, b - uy + ux), P(c + ux - uy, d + uy + ux), P(c + ux + uy, d + uy - ux), P(a - ux + uy, b - uy - ux)];
    pts.push(p, q, r, p, r, k);
  }
  m.facets(mat, pts, [0, 0, s]);
}

const FZ = FALLS.flap.z + 0.006;

/** A polygon given in the reader's (r, y) on side s. */
function painted(m: MeshBuilder, mat: string, s: number, z: number, poly: Pt[]): void {
  m.facets(mat, triangulate(area(poly) < 0 ? [...poly].reverse() : poly).map((i): Vec3 => { const p = (area(poly) < 0 ? [...poly].reverse() : poly)[i]!; return V(s * p[0], p[1], s * z); }), [0, 0, s]);
}

/** The blocks of small lettering every wagon carries, as at Ostrava and Plzen. */
function dataPanels(m: MeshBuilder, s: number, axles: readonly string[], tare: string): void {
  const box = (a: number, y0: number, b: number, y1: number): Array<[number, number, number, number]> => [[a, y0, b, y0], [b, y0, b, y1], [b, y1, a, y1], [a, y1, a, y0]];
  m.scope("load table", () => {
    const [a, b, y] = [-3.85, -3.23, 1.83];
    const col = 0.125;
    lines(m, "mark", s, FZ, [...box(a, y, b, y + 0.09), [a + 0.12, y + 0.18, b, y + 0.18], [b, y + 0.09, b, y + 0.18], ...[0, 1, 2, 3].map((k): [number, number, number, number] => [a + 0.12 + k * col, y, a + 0.12 + k * col, y + 0.18])], 0.009);
    ["A", "B", "B", "C"].forEach((t, k) => text(m, "mark", s, FZ, a + 0.16 + k * col, y + 0.108, 0.055, t));
    text(m, "mark", s, FZ, a + 0.045, y + 0.02, 0.055, "S");
    axles.forEach((t, k) => text(m, "mark", s, FZ, a + 0.145 + k * col, y + 0.02, 0.05, t, 0.5));
  });
  m.scope("volume", () => {
    const [a, b, y, h, k] = [-3.81, -3.55, 1.65, 0.09, 0.075];
    lines(m, "mark", s, FZ, [...box(a, y, b, y + h), [a, y + h, a + k, y + h + k], [a + k, y + h + k, b + k, y + h + k], [b + k, y + h + k, b, y + h], [b + k, y + h + k, b + k, y + k], [b + k, y + k, b, y]], 0.009);
    text(m, "mark", s, FZ, a + 0.03, y + 0.018, 0.05, "75.0");
  });
  m.scope("tare", () => {
    const [a, b, y] = [-3.8, -3.51, 1.46];
    lines(m, "mark", s, FZ, [...box(a, y, b, y + 0.17), [a, y + 0.085, b, y + 0.085]], 0.009);
    text(m, "mark", s, FZ, a + 0.02, y + 0.105, 0.045, tare, 0.45);
    text(m, "mark", s, FZ, a + 0.06, y + 0.02, 0.045, "20.0 T", 0.45);
    text(m, "mark", s, FZ, -3.84, 1.355, 0.05, "- 13.52 M -", 0.5);
  });
  m.scope("curve marks", () => {
    lines(m, "mark", s, FZ, [...box(-2.86, 1.255, -2.58, 1.365), ...box(-2.54, 1.255, -2.26, 1.365)], 0.01);
    text(m, "mark", s, FZ, -2.79, 1.28, 0.06, "2.30");
    text(m, "mark", s, FZ, -2.52, 1.28, 0.06, "R 75M", 0.5);
    text(m, "mark", s, FZ, -0.74, 1.27, 0.05, "- 7.20 M -", 0.42);
    text(m, "mark", s, FZ, 0.45, 1.34, 0.05, "DK-GP", 0.45);
    text(m, "mark", s, FZ, 0.45, 1.265, 0.05, "SZ 10", 0.45);
  });
  m.scope("warning", () => {
    ["ZAKAZ ZDRZOVAT SE V BLIZKOSTI", "KLAPEK V DOBE VYPRAZDNOVANI", "ZAKAZ JIZDY S OTEVRENYMI", "NEBO NEZAJISTENYMI KLAPKAMI"].forEach((t, k) => text(m, "mark", s, FZ, 1.06, 1.535 - k * 0.08, 0.05, t, 0.48, 0.14));
  });
  m.scope("overhaul", () => {
    lines(m, "mark", s, FZ, box(5.05, 1.28, 5.5, 1.38), 0.01);
    text(m, "mark", s, FZ, 5.075, 1.305, 0.05, "6 REV 18", 0.55);
  });
  m.scope("end notes", () => {
    // the word-long bars of the operating instructions on the platform end's sloped sheet
    if (s < 0) return;
    const P = (z: number, y: number): Vec3 => V(endSheet(y) + 0.008, y - 0.005, -z);
    const n: Vec3 = [1, -0.6, 0];
    m.facets("mark", strokeText("POZOR", -0.85, 3.42, 0.09, 0.055, 0.015, false, 0.014).map(([u, v]) => P(u, v)), n);
    const words: Array<[number, number, number[]]> = [[-1.12, 3.3, [0.16, 0.12, 0.1, 0.07, 0.14]], [-1.12, 3.24, [0.09, 0.22, 0.03, 0.14]], [-1.12, 3.18, [0.17, 0.2, 0.11]], [-1.12, 3.12, [0.05, 0.2, 0.08, 0.06, 0.16]], [-1.12, 3.06, [0.12, 0.16, 0.24]], [-0.2, 3.32, [0.1, 0.16, 0.08]], [-0.2, 3.26, [0.14, 0.06, 0.12]], [-0.2, 3.2, [0.08, 0.2]], [-0.2, 3.14, [0.12, 0.1, 0.1]], [0.42, 3.16, [0.2, 0.12, 0.1]], [0.42, 3.1, [0.1, 0.2, 0.14]], [0.42, 3.04, [0.16, 0.24]]];
    for (const [z, y, ws] of words) {
      let a = z;
      for (const w of ws) {
        face(m, "mark", [P(a, y), P(a + w, y), P(a + w, y + 0.024), P(a, y + 0.024)], n);
        a += w + 0.03;
      }
    }
    // the wall's own marks at the foot of the reader's left corner
    const w = FALLS.wall.x + 0.004;
    const Q = (u: number, y: number): Vec3 => V(w, y, -u);
    const bars: Array<[number, number, number, number]> = [[-1.3, 1.78, -1.2, 1.795], [-1.3, 1.89, -1.2, 1.905], [-1.3, 1.795, -1.287, 1.89], [-1.213, 1.795, -1.2, 1.89], [-1.27, 1.815, -1.258, 1.87], [-1.242, 1.815, -1.23, 1.87], [-1.32, 1.6, -0.98, 1.612], [-1.32, 1.65, -0.98, 1.662], [-1.32, 1.612, -1.308, 1.7], [-1.29, 1.622, -1.02, 1.64]];
    for (const [a, y0, b, y1] of bars) face(m, "mark", [Q(a, y0), Q(b, y0), Q(b, y1), Q(a, y1)], [1, 0, 0]);
  });
}

/** The class, codes, keeper and number at the reader's left. */
function numbers(m: MeshBuilder, s: number, number: string, riv: boolean, keeper: string): void {
  const [code, country, type, serial] = number.split(" ") as [string, string, string, string];
  m.scope("running number", () => {
    const [r, h] = [-5.55, 0.1];
    text(m, "mark", s, FZ, r, 1.965, h, code, 0.6);
    if (riv) text(m, "mark", s, FZ, r + 0.24, 1.965, h, "RIV", 0.6);
    text(m, "mark", s, FZ, r, 1.815, h, country, 0.6);
    text(m, "mark", s, FZ, r + 0.24, 1.815, h, keeper, 0.6);
    lines(m, "mark", s, FZ, [[r + 0.24, 1.79, r + 0.37, 1.79]], 0.012);
    text(m, "mark", s, FZ, r, 1.655, h, `${type} ${serial}`, 0.6);
    text(m, "mark", s, FZ, r, 1.505, h, "Falls", 0.6);
  });
  m.scope("post number", () => text(m, "mark", s, 1.429, -0.245, 1.72, 0.045, `${code} ${country} ${type} ${serial}`, 0.5));
  m.scope("platform number", () => {
    text(m, "mark", s, 1.304, s * 6.12 - 0.2, 1.13, 0.065, `${code} ${country} ${type}`, 0.5);
    text(m, "mark", s, 1.304, s * 6.12 - 0.1, 1.02, 0.065, serial, 0.5);
  });
}

function cdLettering(m: MeshBuilder, s: number): void {
  numbers(m, s, FALLS_NUMBERS.cd!, true, "CZ-\u010cDC");
  m.scope("emblem", () => {
    const [r, y, h] = [0.84, 1.84, 0.34];
    for (const p of [
      [[0, 1], [0.9, 1], [0.85, 0.68], [0.42, 0.68], [0.42, 0.33], [0.78, 0.33], [0.73, 0], [0.12, 0], [0.12, 0.82], [0, 0.82]],
      [[1.03, 1], [1.65, 1], [1.65, 0], [0.86, 0], [0.89, 0.33], [1.36, 0.33], [1.36, 0.68], [0.98, 0.68]],
    ] as Pt[][]) painted(m, "mark", s, FZ, p.map(([u, v]): Pt => [r + u * h, y + v * h]));
    text(m, "mark", s, FZ, 1.52, 1.91, 0.235, "Cargo", 0.72, 0.17);
  });
}

function sdLettering(m: MeshBuilder, s: number): void {
  m.scope("running number", () => text(m, "mark", s, FZ, 2.42, 1.84, 0.27, FALLS_NUMBERS.sd!, 0.52, 0.15));
  m.scope("keeper", () => text(m, "mark", s, FZ, -5.55, 1.505, 0.1, "Falls", 0.6));
  m.scope("emblem", () => {
    const r = 3.95;
    painted(m, "teal", s, FZ, [[r - 0.42, 2.16], [r + 0.42, 2.16], [r, 1.6]]);
    // the white band: an arm out to either side and the V between them
    const half: Pt[] = [[0.7, 2.05], [0.43, 2.05], [0, 1.48]], inner: Pt[] = [[0, 1.575], [0.37, 2.055], [0.4, 2.105], [0.7, 2.105]];
    for (const k of [-1, 1]) {
      const P = ([u, v]: Pt): Pt => [r + k * u, v];
      painted(m, "mark", s, FZ + 0.002, [half[0]!, half[1]!, inner[2]!, inner[3]!].map(P));
      painted(m, "mark", s, FZ + 0.002, [half[1]!, half[2]!, inner[0]!, inner[2]!].map(P));
    }
    text(m, "mark", s, FZ + 0.004, r - 0.165, 2.08, 0.21, "SD", 0.72, 0.2);
    // the crossed hammers
    lines(m, "ink", s, FZ + 0.004, [[r - 0.07, 1.78, r + 0.06, 1.95], [r + 0.07, 1.78, r - 0.06, 1.95], [r + 0.02, 1.965, r + 0.09, 1.92], [r - 0.02, 1.965, r - 0.09, 1.92]], 0.022);
  });
}

function viamontLettering(m: MeshBuilder, s: number): void {
  numbers(m, s, FALLS_NUMBERS.viamont!, true, "SK-ZXBSK");
  m.scope("emblem", () => {
    // the heavy lower-case letters, r from 2.90 to 5.17, their feet at 1.46 and 0.46 m tall
    const [y0, h] = [1.46, 0.46];
    const run = (p: Pt[]): Array<[number, number, number, number]> => p.slice(1).map((q, i): [number, number, number, number] => [p[i]![0], y0 + p[i]![1] * h, q[0], y0 + q[1] * h]);
    const letters: Pt[][] = [
      [[2.88, 0.98], [2.96, 0.98], [3.07, 0.06], [3.2, 0.98]],
      [[3.3, 0], [3.3, 0.8]],
      [[3.44, 0.97], [3.6, 0.97], [3.67, 0.85], [3.67, 0]],
      [[3.67, 0.55], [3.5, 0.55], [3.42, 0.42], [3.42, 0.14], [3.5, 0.02], [3.67, 0.02]],
      [[3.8, 0], [3.8, 0.97], [4.05, 0.97], [4.12, 0.85], [4.12, 0]],
      [[3.96, 0], [3.96, 0.97]],
      [[4.3, 0.97], [4.44, 0.97], [4.52, 0.8], [4.52, 0.2], [4.44, 0.02], [4.3, 0.02], [4.22, 0.2], [4.22, 0.8], [4.3, 0.97]],
      [[4.64, 0], [4.64, 0.97], [4.79, 0.97], [4.86, 0.85], [4.86, 0]],
      [[5.02, 1.25], [5.02, 0.14], [5.08, 0.02], [5.17, 0.02]],
      [[4.94, 0.92], [5.15, 0.92]],
    ];
    for (const p of letters) lines(m, "logoYellow", s, FZ, run(p), 0.078);
    // the teal discs over the i and in the o
    const disc = (r: number, y: number, q: number) => painted(m, "teal", s, FZ + 0.004, Array.from({ length: 12 }, (_, i): Pt => [r + q * Math.cos((i * Math.PI) / 6), y + q * Math.sin((i * Math.PI) / 6)]));
    disc(3.29, 2.04, 0.088);
    disc(4.37, 1.69, 0.085);
    // "a.s." up the side, reading down
    const small = strokeText("a.s.", 0, 0, 0.13, 0.085, 0.02, false, 0.022);
    m.facets("logoYellow", small.map(([u, v]): Vec3 => V(s * (5.26 + v), 1.93 - u, s * FZ)), [0, 0, s]);
  });
}

// --- the wagon --------------------------------------------------------------------------------------------------------

/** The Falls self-discharging coal hopper (vlakosimdb n_falls, sd_falls, viamont_falls), its loads hidden load parts. */
export function fallsHopperWagon(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(FALLS_PARAMS, params);
  const L = FALLS_LIVERIES.find((l) => l.value === livery)!;
  const c = new Wagon({ ...PALETTE, buffer: L.paint.platform!, rim: L.paint.upper!, ...L.paint }, OFF);
  const m = c.m;
  m.scope("body", () => {
    m.scope("lower", () => lowerBody(m));
    m.scope("upper", () => {
      m.scope("sheets", () => hopperUpper(m));
      for (const s of [1, -1]) m.scope(`${sideName(s)} seams`, () => hopperSeams(m, s));
    });
    m.scope("inside", () => hopperInside(c));
    bulkLoads(m, [-OFF, FALLS.floor, 0], (mat) => m.scope("heap", () => heap(c, mat)));
    for (const s of [1, -1]) m.scope(`${sideName(s)} label holder`, () => labelHolder(m, s));
  });
  m.scope("underframe", () => underframe(c));
  for (const e of [-1, 1])
    m.scope(endName(e), () => {
      endWall(c, e);
      if (e > 0) platform(c);
      drawGear(c, e, e > 0 ? 6.45 : 6.06, FALLS.length / 2 + e * OFF);
    });
  for (const s of [1, -1]) {
    m.scope(`${sideName(s)} data`, () => dataPanels(m, s, livery === "viamont" ? ["38", "41", "46", "54"] : ["38", "42", "46", "54"], livery === "viamont" ? "25450KG" : "25600KG"));
    m.scope(`${livery} ${sideName(s)} lettering`, () => {
      if (livery === "sd") sdLettering(m, s);
      else if (livery === "viamont") viamontLettering(m, s);
      else cdLettering(m, s);
    });
  }
  m.scope("running gear", () => { FALLS.pivots.forEach((x, k) => m.scope(`bogie ${k + 1}`, () => bogie26(c, x, livery === "sd" ? null : FALLS_NUMBERS[livery!]!))); });
  return m;
}

/** The Falls from afar (lodSteam.ts): the folded hopper over the flaps, the post between them, frame, platform and bogies. */
export function fallsHopperWagonLod(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(FALLS_PARAMS, params);
  const L = FALLS_LIVERIES.find((l) => l.value === livery)!;
  const both = (p: ReadonlyArray<Pt>): Pt[] => [...p, ...p.map(([a, b]): Pt => [-a, b]).reverse()];
  const K = [CORNERS[0]!, CORNERS[1]!, CORNERS[2]!, [5.67, 2.75, 1.47] as const];
  const upper: Clip = { section: both(K.map(([, y, z]): Pt => [z, y])), elevation: both(K.map(([x, y]): Pt => [x, y])) };
  const F = FALLS.flap;
  const lower: Clip = { section: both([[F.z, 2.75], [F.z, F.fold], [F.foot, F.bottom]]), elevation: both([[FALLS.wall.x, 2.75], [FALLS.wall.x, F.bottom]]) };
  return freightWagonLod({
    palette: { ...WAGON_PALETTE, ...PALETTE, ...L.paint },
    shells: [{
      ...clipShell(OFF, [lower, upper], [[F.bottom, F.fold, "fold"], [F.fold, 2.75, "panel"], [2.75, 3.93, "upper"]], { end: [[F.bottom, 3.93, "wall"]], roof: "inside" }),
      sideWindows: [{ u: [-0.37 - OFF, 0.37 - OFF] as const, y: [F.fold, 2.6] as const, mat: "shade", optional: 35 }],
    }],
    parts: [
      blockPart(OFF, "platform", 5.78, 6.45, 0.9, 1.3, 1.3, 15),
      blockPart(OFF, "platform", -6.06, -5.78, 0.85, 1.3, 1.26, 10),
      wagonBogies(OFF, FALLS.pivots.map((x): readonly [number, number] => [x, FALLS.wheelbase]), 0.86),
      ...BULK_LOOKS.map((look) => loadLodPart(look.commodities, FALLS.floor, roofBoxPart(OFF, look.mat, -5.95, 5.95, 0.95, 0.35, 3.8, 4.1))),
    ],
  });
}
