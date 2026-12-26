// Old-town burgher houses (docs/models/old-town-houses.md): the narrow, colourful
// houses that line a historic town square - Telc, Wroclaw's Rynek, the houses round
// Prague's Old Town Hall. Each stands its gable to the street over a ground floor that
// is either an arcade (the podloubi, whose arches join from house to house) or shop
// fronts, and they draw party walls on both flanks so a historic-centre block
// (sets/blockType.ts, `old_town`) stands them wall to wall.
//
// Nine designs share one kit: a gothic house with a steep, stepped or half-hipped
// gable, a Renaissance house with a tiered gable and sgraffito, a baroque house with a
// curved volute gable, a Renaissance attic house whose crenellated attic hides its
// roof, a tall mannerist gable house, an eaves house with a corner oriel and its
// turret, a mansard house with its eaves to the street, and the rarer two of a square
// (group `oldtown_grand`): a gothic stone tower house with its bell and a wide
// baroque town palace under a pediment. The oriel house is the corner house (group
// `oldtown_corner`): a block stands it at the start of a frontage, its oriel on the
// corner. References in assets/old-town-houses/.
//
// Metres, base at y = 0, street front +z, right +x. A gable or attic is a plate in
// the facade plane whose outline (its skyline) is any function of x; the roof behind
// it is pitched so it never shows over the outline.
//
// No node: imports.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type CatalogFields, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { lodPolygon } from "./lodKit.ts";
import { anyBlank, blankSides, partyParams, windowed, type Blank } from "./partyWalls.ts";
import { fit, lodBox, lodCap, lodHull, lodPlate, lodRect, lodRevolve, lodWalls, part } from "./lodBuildings.ts";

// ---- parameters ----

type Choice = [value: string, title: string];
const param = (name: string, title: string, values: Choice[], first?: string): ParamSpec => ({
  name, title, default: first ?? values[0]![0], values: values.map(([value, t]) => ({ value, title: t })),
});

/** The wall colours of a square's houses (Telc's pastels, Wroclaw's strong colours). */
export const WALL_COLOURS: Record<string, string> = {
  white: "#f1eee6", cream: "#efe0b8", ochre: "#e0b25a", yellow: "#efcf63", rose: "#e7a8aa",
  red: "#c4473b", orange: "#e8893c", green: "#84ad56", blue: "#8eb1cf", grey: "#bcb4a6",
};
/** The roof: clay tiles, old brown tiles or slate. */
export const ROOF_COLOURS: Record<string, string> = { red: "#a8442f", brown: "#7a5842", slate: "#535860" };
const TITLES: Record<string, string> = {
  white: "White", cream: "Cream", ochre: "Ochre", yellow: "Yellow", rose: "Rose", red: "Red", orange: "Orange",
  green: "Green", blue: "Blue", grey: "Grey", brown: "Brown", slate: "Slate",
};
const finish = (walls: string, roof: string): ParamSpec[] => [
  param("walls", "Wall colour", Object.keys(WALL_COLOURS).map((v) => [v, TITLES[v]!]), walls),
  param("roof", "Roof colour", Object.keys(ROOF_COLOURS).map((v) => [v, TITLES[v]!]), roof),
];
export const OLDTOWN_FINISH_PARAMS: readonly string[] = ["walls", "roof"];

const STOREYS: Record<string, string> = { "2": "Two", "3": "Three", "4": "Four", "5": "Five" };
const storeys = (values: string[]): ParamSpec => param("storeys", "Storeys", values.map((v) => [v, STOREYS[v]!]));
const BAYS: Record<string, string> = { "2": "Two bays", "3": "Three bays", "4": "Four bays" };
const width = (values: string[]): ParamSpec => param("width", "Width", values.map((v) => [v, BAYS[v]!]));
const ground = (first: "arcade" | "shops"): ParamSpec =>
  param("ground", "Ground floor", [["arcade", "Arcade"], ["shops", "Shop fronts"]], first);
const tiers = (values: string[]): ParamSpec => param("tiers", "Gable tiers", values.map((v) => [v, STOREYS[v]!]));
const top = (first: "round" | "triangle"): ParamSpec => param("top", "Gable top", [["round", "Round"], ["triangle", "Triangle"]], first);
const sgraffito = (first: "yes" | "no"): ParamSpec => param("sgraffito", "Sgraffito", [["yes", "Yes"], ["no", "No"]], first);
const PARTY = partyParams(["left", "right"]);

export const GOTHIC_PARAMS: ParamSpec[] = [
  storeys(["3", "2", "4"]), width(["3", "2"]), ground("arcade"),
  param("gable", "Gable shape", [["plain", "Plain"], ["stepped", "Stepped"], ["halfhip", "Half-hipped"]]),
  ...finish("ochre", "red"), ...PARTY,
];
export const RENAISSANCE_PARAMS: ParamSpec[] = [
  storeys(["2", "3"]), width(["4", "3"]), ground("arcade"), tiers(["3", "2"]), top("round"), sgraffito("yes"),
  ...finish("white", "red"), ...PARTY,
];
export const BAROQUE_PARAMS: ParamSpec[] = [
  storeys(["2", "3", "4"]), width(["3", "4"]), ground("arcade"),
  param("gable", "Gable shape", [["volute", "Volute"], ["bell", "Bell"], ["segment", "Segmental"]]),
  ...finish("yellow", "red"), ...PARTY,
];
export const ATTIC_PARAMS: ParamSpec[] = [
  storeys(["3", "2", "4"]), width(["3", "4"]), ground("arcade"),
  param("crest", "Attic crest", [["swallowtail", "Swallowtail"], ["round", "Round"]]), sgraffito("yes"),
  ...finish("cream", "slate"), ...PARTY,
];
export const MANNERIST_PARAMS: ParamSpec[] = [
  storeys(["4", "3", "5"]), width(["3", "2"]), ground("shops"), tiers(["3", "2", "4"]), top("triangle"),
  ...finish("orange", "red"), ...PARTY,
];
export const ORIEL_PARAMS: ParamSpec[] = [
  storeys(["3", "2", "4"]), width(["4", "3"]), ground("shops"),
  param("turret", "Turret", [["onion", "Onion dome"], ["spire", "Spire"]]),
  ...finish("green", "red"), ...PARTY,
];

export const MANSARD_PARAMS: ParamSpec[] = [
  storeys(["3", "2", "4"]), width(["4", "3"]), ground("arcade"),
  param("form", "Roof shape", [["mansard", "Mansard"], ["pitched", "Pitched"]]),
  ...finish("blue", "red"), ...PARTY,
];
export const TOWER_PARAMS: ParamSpec[] = [
  storeys(["3", "2", "4"]), width(["3", "4"]), ground("shops"),
  param("crown", "Crown", [["parapet", "Parapet"], ["battlement", "Battlements"], ["hipped", "Hipped roof"]]),
  ...finish("grey", "brown"), ...PARTY,
];
export const PALACE_PARAMS: ParamSpec[] = [
  storeys(["2", "3"]), param("width", "Width", [["7", "Seven bays"], ["5", "Five bays"], ["9", "Nine bays"]]),
  param("pediment", "Pediment", [["triangle", "Triangle"], ["segment", "Segmental"]]),
  ...finish("rose", "slate"), ...PARTY,
];

export const OLDTOWN_CATALOG: CatalogFields = {
  category: "Old town", group: "oldtown", defaultScale: 1,
  license: "CC0", author: "Rail Island", source: "Rail Island",
};
/** The tower house and the palace: their own group, so a historic-centre block draws them rarely. */
export const OLDTOWN_GRAND_CATALOG: CatalogFields = { ...OLDTOWN_CATALOG, group: "oldtown_grand" };
/** The oriel house: its own group, which a historic-centre block stands on its corners. */
export const OLDTOWN_CORNER_CATALOG: CatalogFields = { ...OLDTOWN_CATALOG, group: "oldtown_corner" };

// ---- dimensions ----

/** One window bay, the ground floor (the arcade's height), an upper storey, the house's depth. */
export const BAY = 2.7;
export const GF = 4.4;
export const ST = 3.3;
export const DEPTH = 12;
/** How deep the arcade runs under the upper storeys, and its front plate's thickness. */
export const ARCADE = 3;
const PIER = 0.7;
const ARCADE_T = 0.5;
/** The gable or attic plate's thickness. */
const PLATE = 0.4;
/** A roof slab's thickness, and how far a half-hip's roof reaches over its gable. */
const ROOF_T = 0.2;
const VERGE = 0.06;
const F = DEPTH / 2;

export type Kind = "gothic" | "renaissance" | "baroque" | "attic" | "mannerist" | "oriel" | "mansard" | "tower" | "palace";

/** The mansard's section: the steep lower slope's run and rise, the low upper slope's rise to the ridge. */
const MANSARD_RUN = 1.3;
const MANSARD_LOW = 2.7;
const MANSARD_UP = 1.4;

export function palette(p: ParamValues): Record<string, MaterialSpec> {
  return {
    wall: { color: WALL_COLOURS[p.walls!]! }, roof: { color: ROOF_COLOURS[p.roof!]! },
    trim: { color: "#f6f1e4" }, stone: { color: "#b9ae9c" }, shade: { color: "#6e6156" },
    sgraffito: { color: "#4e4943" }, frame: { color: "#f4f2ec" },
    glass: { color: "#4f6f8f", metallic: 0.15, roughness: 0.3, glass: true }, door: { color: "#4b372a" },
    copper: { color: "#4f8270", metallic: 0.2 }, gold: { color: "#c9a23a", metallic: 0.5, roughness: 0.4 },
    flat: { color: "#6d6a66" }, stucco: { color: "#c27a68" },
  };
}

// ---- geometry kit ----

/** A planar quad wound to face along `n`. */
function quadN(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (f[0]! * n[0] + f[1]! * n[1] + f[2]! * n[2] >= 0) m.quad(mat, a, b, c, d);
  else m.quad(mat, a, d, c, b);
}

const quadTurned = quadN;

/** A convex polygon wound to face along `n`. */
function polyN(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  for (let i = 1; i + 1 < pts.length; i++) {
    const [a, b, c] = [pts[0]!, pts[i]!, pts[i + 1]!];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (f[0]! * n[0] + f[1]! * n[1] + f[2]! * n[2] >= 0) m.tri(mat, a, b, c);
    else m.tri(mat, a, c, b);
  }
}

/** A point of a plate's outline: x, its bottom and its top. Equal x in a row is a vertical step. */
export interface Pt { x: number; b: number; t: number }

/**
 * A plate in a plane z0..z1 (front at z1) whose outline is the band between a bottom
 * and a top line, both functions of x: a gable or an attic over the wall top, or the
 * arcade's front with its arches. `base` leaves out the bottom faces at that height
 * (where the plate stands on a wall), `ends` the two end walls.
 */
export function profilePlate(m: MeshBuilder, mat: string, pts: readonly Pt[], z0: number, z1: number, base: number | null, ends = true, turn: (v: Vec3) => Vec3 = (v) => v): void {
  const eps = 1e-6;
  const quadN = (mm: MeshBuilder, mt: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => quadTurned(mm, mt, turn(a), turn(b), turn(c), turn(d), turn(n));
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i]!, q = pts[i + 1]!;
    if (q.x - p.x > eps) {
      quadN(m, mat, [p.x, p.b, z1], [q.x, q.b, z1], [q.x, q.t, z1], [p.x, p.t, z1], [0, 0, 1]);
      quadN(m, mat, [p.x, p.b, z0], [q.x, q.b, z0], [q.x, q.t, z0], [p.x, p.t, z0], [0, 0, -1]);
      quadN(m, mat, [p.x, p.t, z0], [q.x, q.t, z0], [q.x, q.t, z1], [p.x, p.t, z1], [-(q.t - p.t), q.x - p.x, 0]);
      const onBase = base !== null && Math.abs(p.b - base) < eps && Math.abs(q.b - base) < eps;
      if (!onBase) quadN(m, mat, [p.x, p.b, z0], [q.x, q.b, z0], [q.x, q.b, z1], [p.x, p.b, z1], [q.b - p.b, -(q.x - p.x), 0]);
    } else {
      if (Math.abs(q.t - p.t) > eps) quadN(m, mat, [p.x, p.t, z0], [p.x, q.t, z0], [p.x, q.t, z1], [p.x, p.t, z1], [q.t < p.t ? 1 : -1, 0, 0]);
      if (Math.abs(q.b - p.b) > eps) quadN(m, mat, [p.x, p.b, z0], [p.x, q.b, z0], [p.x, q.b, z1], [p.x, p.b, z1], [q.b > p.b ? 1 : -1, 0, 0]);
    }
  }
  if (!ends) return;
  for (const [p, s] of [[pts[0]!, -1], [pts[pts.length - 1]!, 1]] as const) {
    if (p.t - p.b > eps) quadN(m, mat, [p.x, p.b, z0], [p.x, p.t, z0], [p.x, p.t, z1], [p.x, p.b, z1], [s, 0, 0]);
  }
}

/** A face of the house: points `o + t*u + n*off` at height y. */
interface Face { o: [number, number]; t: [number, number]; n: [number, number] }
const at = (f: Face, u: number, y: number, off: number): Vec3 => [f.o[0] + f.t[0] * u + f.n[0] * off, y, f.o[1] + f.t[1] * u + f.n[1] * off];
const nrm = (f: Face): Vec3 => [f.n[0], 0, f.n[1]];
const FRONT = (z: number): Face => ({ o: [0, z], t: [1, 0], n: [0, 1] });
const BACK: Face = { o: [0, -F], t: [-1, 0], n: [0, -1] };
const SIDE = (s: -1 | 1, w: number): Face => ({ o: [s * w / 2, 0], t: [0, -s], n: [s, 0] });

function faceQuad(m: MeshBuilder, mat: string, f: Face, u0: number, u1: number, y0: number, y1: number, off: number): void {
  quadN(m, mat, at(f, u0, y0, off), at(f, u1, y0, off), at(f, u1, y1, off), at(f, u0, y1, off), nrm(f));
}
function facePoly(m: MeshBuilder, mat: string, f: Face, pts: ReadonlyArray<readonly [number, number]>, off: number): void {
  polyN(m, mat, pts.map(([u, y]) => at(f, u, y, off)), nrm(f));
}
/** A block standing out of a face from `back` (a little inside the wall) to `out`, `u0..u1` along it. */
function faceBox(m: MeshBuilder, mat: string, f: Face, u0: number, u1: number, y0: number, y1: number, out: number, back = -0.02): void {
  const n = nrm(f);
  m.slab(mat, [at(f, u0, y0, out), at(f, u1, y0, out), at(f, u1, y1, out), at(f, u0, y1, out)], [n[0] * (back - out), 0, n[2] * (back - out)]);
}

export type WindowKind = "plain" | "pointed" | "hood" | "segment" | "pediment" | "arched";

/** A window: its frame, the glass, the glazing bars and the sill, and the head its kind gives it. */
function windowOn(m: MeshBuilder, f: Face, u: number, y: number, w: number, h: number, kind: WindowKind, base = 0): void {
  m.scope("window", () => {
    const fr = 0.1;
    const head = kind === "pointed" ? w * 0.55 : kind === "arched" ? w * 0.5 : 0;
    const outline = (grow: number): Array<[number, number]> => {
      const x0 = u - w / 2 - grow, x1 = u + w / 2 + grow, y0 = y - grow;
      if (!head) return [[x0, y0], [x1, y0], [x1, y + h + grow], [x0, y + h + grow]];
      const ys = y + h - head;
      if (kind === "pointed") return [[x0, y0], [x1, y0], [x1, ys], [u, y + h + grow * 1.6], [x0, ys]];
      const pts: Array<[number, number]> = [[x0, y0], [x1, y0]];
      const r = w / 2 + grow;
      for (let k = 0; k <= 6; k++) {
        const a = (k / 6) * Math.PI;
        pts.push([u + r * Math.cos(a), ys + r * Math.sin(a)]);
      }
      return pts;
    };
    facePoly(m, "frame", f, outline(fr), base + 0.03);
    facePoly(m, "glass", f, outline(0), base + 0.05);
    faceQuad(m, "frame", f, u - 0.03, u + 0.03, y, y + h - head * 0.5, base + 0.06);
    const tr = y + (h - head) * 0.66;
    faceQuad(m, "frame", f, u - w / 2, u + w / 2, tr - 0.03, tr + 0.03, base + 0.06);
    faceBox(m, "trim", f, u - w / 2 - 0.16, u + w / 2 + 0.16, y - fr - 0.12, y - fr, base + 0.12, base - 0.02);
    if (kind === "hood") faceBox(m, "trim", f, u - w / 2 - 0.22, u + w / 2 + 0.22, y + h + fr + 0.08, y + h + fr + 0.26, base + 0.16, base - 0.02);
    if (kind === "pediment" || kind === "segment") {
      const y0 = y + h + fr + 0.08, x0 = u - w / 2 - 0.25, x1 = u + w / 2 + 0.25;
      const pts: Array<[number, number]> = kind === "pediment"
        ? [[x0, y0], [x1, y0], [u, y0 + 0.5]]
        : [[x0, y0], [x1, y0], [x1 - 0.12, y0 + 0.28], [u + 0.35, y0 + 0.44], [u - 0.35, y0 + 0.44], [x0 + 0.12, y0 + 0.28]];
      const n = nrm(f);
      m.slab("trim", pts.map(([pu, py]) => at(f, pu, py, base + 0.15)), [-n[0] * 0.17, 0, -n[2] * 0.17]);
    }
  });
}

/** Diamond sgraffito lozenges along a band of a face. */
function lozenges(m: MeshBuilder, f: Face, u0: number, u1: number, y0: number, y1: number): void {
  const h = y1 - y0;
  const n = Math.max(1, Math.round((u1 - u0) / h));
  const s = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const c = u0 + (i + 0.5) * s;
    facePoly(m, "sgraffito", f, [[c, y0 + 0.06], [c + s / 2 - 0.06, y0 + h / 2], [c, y1 - 0.06], [c - s / 2 + 0.06, y0 + h / 2]], 0.012);
  }
}

// ---- skylines: a gable's or attic's outline over the wall top ----

const bez2 = (p0: [number, number], p1: [number, number], p2: [number, number], n: number): Array<[number, number]> =>
  Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n, s = 1 - t;
    return [s * s * p0[0] + 2 * s * t * p1[0] + t * t * p2[0], s * s * p0[1] + 2 * s * t * p1[1] + t * t * p2[1]];
  });
const bez3 = (p0: [number, number], p1: [number, number], p2: [number, number], p3: [number, number], n: number): Array<[number, number]> =>
  Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n, s = 1 - t;
    const a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, d = t * t * t;
    return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
  });

/** A whole skyline from its left half (x <= 0, ending on the axis), mirrored to the right. */
function mirror(left: ReadonlyArray<readonly [number, number]>): Array<[number, number]> {
  const out = left.map(([x, y]): [number, number] => [x, y]);
  const lastX = out[out.length - 1]![0];
  const right = [...left].reverse().map(([x, y]): [number, number] => [-x, y]);
  return [...out, ...(Math.abs(lastX) < 1e-9 ? right.slice(1) : right)];
}

/** What a gable carries beyond its outline: its windows, ledges, pinnacles, the finial and an oculus. */
interface Gable {
  sky: Array<[number, number]>;
  windows: Array<{ u: number; y: number; w: number; h: number; kind: WindowKind }>;
  /** Ledges across the plate (u0, u1, y). */
  ledges: Array<[number, number, number]>;
  pinnacles: Array<[number, number]>;
  pilasters: Array<[number, number, number]>;
  finial?: [number, number];
  oculus?: [number, number, number];
  /** Sgraffito bands (u0, u1, y0, y1). */
  bands: Array<[number, number, number, number]>;
  /** Blind arches on an attic (u, y0, y1, w). */
  blind: Array<[number, number, number, number]>;
}
const emptyGable = (sky: Array<[number, number]>): Gable => ({ sky, windows: [], ledges: [], pinnacles: [], pilasters: [], bands: [], blind: [] });

function triangleGable(w: number, y0: number, rise: number): Gable {
  const h = w / 2;
  const g = emptyGable([[-h, y0], [0, y0 + rise], [h, y0]]);
  g.windows.push({ u: 0, y: y0 + 0.8, w: 0.9, h: 1.5, kind: "pointed" });
  if (w > 6) for (const s of [-1, 1]) g.windows.push({ u: s * 1.5, y: y0 + 0.8, w: 0.7, h: 1.2, kind: "pointed" });
  g.windows.push({ u: 0, y: y0 + rise * 0.55, w: 0.6, h: 1.0, kind: "pointed" });
  return g;
}

function steppedGable(w: number, y0: number, rise: number): Gable {
  const h = w / 2, n = w > 6 ? 4 : 3, s = h / (n + 0.5), dh = rise / (n + 1);
  const left: Array<[number, number]> = [[-h, y0]];
  for (let k = 0; k <= n; k++) {
    const x = -h + k * s;
    left.push([x, y0 + k * dh], [x, y0 + (k + 1) * dh]);
    if (k < n) left.push([x + s, y0 + (k + 1) * dh]);
  }
  left.push([0, y0 + (n + 1) * dh]);
  const g = emptyGable(mirror(left.slice(1).filter((p, i, a) => i === 0 || p[0] !== a[i - 1]![0] || p[1] !== a[i - 1]![1])));
  for (let k = 1; k <= n; k++) for (const sg of [-1, 1]) g.pinnacles.push([sg * (h - k * s + 0.12), y0 + k * dh]);
  g.finial = [0, y0 + rise];
  g.windows.push({ u: 0, y: y0 + 0.8, w: 0.9, h: 1.5, kind: "arched" });
  if (w > 6) for (const sg of [-1, 1]) g.windows.push({ u: sg * 1.55, y: y0 + 0.8, w: 0.65, h: 1.2, kind: "arched" });
  g.windows.push({ u: 0, y: y0 + rise * 0.6, w: 0.6, h: 1.0, kind: "arched" });
  return g;
}

/** A Renaissance or mannerist gable: tiers narrowing upward on volute shoulders, a round or triangular top. */
function tieredGable(w: number, y0: number, n: number, tierH: number, cap: string, sgr: boolean): Gable {
  const h = w / 2, topW = Math.max(2.3, w * 0.28), shrink = (w - topW) / (2 * n);
  const left: Array<[number, number]> = [];
  const g = emptyGable([]);
  let x0 = -h, y = y0;
  for (let k = 0; k < n; k++) {
    const nx = x0 + shrink;
    const curve = bez2([x0, y], [nx, y], [nx, y + tierH * 0.75], 5);
    left.push(...(k === 0 ? curve : curve.slice(1)), [nx, y + tierH]);
    g.pinnacles.push([x0 + 0.12, y], [-(x0 + 0.12), y]);
    const span = -2 * nx;
    const count = Math.max(1, Math.min(3, Math.floor(span / 1.9)));
    for (let i = 0; i < count; i++) g.windows.push({ u: nx + (span / count) * (i + 0.5), y: y + 0.55, w: 0.75, h: 1.25, kind: "plain" });
    g.ledges.push([nx, -nx, y + tierH]);
    g.pilasters.push([nx + 0.12, y, y + tierH], [-nx - 0.12, y, y + tierH]);
    if (sgr) g.bands.push([nx + 0.3, -nx - 0.3, y + 1.95, y + tierH - 0.12]);
    x0 = nx;
    y += tierH;
  }
  if (cap === "round") {
    const r = -x0;
    for (let k = 1; k <= 8; k++) {
      const a = Math.PI - (k / 16) * Math.PI;
      left.push([r * Math.cos(a), y + r * Math.sin(a)]);
    }
    g.finial = [0, y + r];
    g.windows.push({ u: 0, y: y + 0.25, w: 0.55, h: 0.75, kind: "arched" });
  } else {
    left.push([x0 - 0.15, y], [0, y + 1.3]);
    g.finial = [0, y + 1.3];
  }
  g.sky = mirror(left);
  return g;
}

/** A baroque gable: S-curved volutes up to two pilasters, then a segmental or round top, or one low segment. */
function baroqueGable(w: number, y0: number, kind: string): Gable {
  const h = w / 2;
  if (kind === "segment") {
    const rise = 0.3 * w;
    const arc = bez2([-h, y0 + 1.0], [0, y0 + 1.0 + 2 * rise], [h, y0 + 1.0], 12);
    const g = emptyGable([[-h, y0], ...arc, [h, y0]]);
    g.windows.push({ u: 0, y: y0 + 0.5, w: 0.9, h: 1.4, kind: "segment" });
    for (const s of [-1, 1]) g.windows.push({ u: s * 2, y: y0 + 0.5, w: 0.7, h: 1.1, kind: "plain" });
    g.ledges.push([-h, h, y0 + 1.0]);
    g.oculus = [0, y0 + 1.0 + rise * 0.75, 0.45];
    g.finial = [0, y0 + 1.0 + rise];
    return g;
  }
  const G = Math.min(6.2, 0.62 * w), a = 0.27 * w;
  const left: Array<[number, number]> = bez3([-h, y0], [-h, y0 + 0.5 * G], [-h + a, y0 + 0.25 * G], [-h + a, y0 + 0.72 * G], 10);
  left.push([-h + a, y0 + 0.8 * G]);
  const r = h - a;
  if (kind === "bell") {
    for (let k = 1; k <= 8; k++) {
      const t = Math.PI - (k / 16) * Math.PI;
      left.push([r * Math.cos(t), y0 + 0.8 * G + r * Math.sin(t)]);
    }
  } else {
    left.push(...bez2([-r, y0 + 0.8 * G], [-r * 0.5, y0 + G + 0.55], [0, y0 + G + 0.55], 6).slice(1));
  }
  const g = emptyGable(mirror(left));
  g.pilasters.push([-r + 0.15, y0, y0 + 0.8 * G], [r - 0.15, y0, y0 + 0.8 * G]);
  g.ledges.push([-r, r, y0 + 0.8 * G]);
  g.oculus = [0, y0 + 0.58 * G, 0.6];
  for (const s of [-1, 1]) g.windows.push({ u: s * Math.min(1.2, r * 0.5), y: y0 + 0.5, w: 0.75, h: 1.35, kind: "segment" });
  g.finial = [0, kind === "bell" ? y0 + 0.8 * G + r : y0 + G + 0.55];
  return g;
}

/** A Renaissance attic: a parapet as high as a storey with blind arches, crowned by swallowtail or round merlons. */
function atticGable(w: number, y0: number, crest: string): Gable {
  const h = w / 2, ah = 2.4, n = Math.round(w / 1.35), mw = w / n;
  const sky: Array<[number, number]> = [[-h, y0]];
  for (let i = 0; i < n; i++) {
    const x = -h + i * mw;
    if (crest === "round") {
      if (i === 0) sky.push([x, y0 + ah]);
      for (let k = 1; k <= 6; k++) {
        const a = Math.PI - (k / 6) * Math.PI;
        sky.push([x + mw / 2 + (mw / 2) * Math.cos(a), y0 + ah + (mw / 2) * 0.9 * Math.sin(a)]);
      }
    } else {
      if (i === 0) sky.push([x, y0 + ah + 0.9]);
      sky.push([x + 0.25 * mw, y0 + ah + 0.45], [x + 0.5 * mw, y0 + ah + 0.9], [x + 0.75 * mw, y0 + ah + 0.45], [x + mw, y0 + ah + 0.9]);
    }
  }
  sky.push([h, y0]);
  const g = emptyGable(sky);
  for (let i = 0; i < n; i++) g.blind.push([-h + (i + 0.5) * mw, y0 + 0.35, y0 + 1.95, mw - 0.5]);
  g.ledges.push([-h, h, y0 + ah]);
  return g;
}

/** The tower house's parapet: square merlons over a corbelled band. */
function battlementGable(w: number, y0: number): Gable {
  const h = w / 2, n = Math.max(2, Math.round(w / 1.6)), mw = w / (2 * n - 1);
  const sky: Array<[number, number]> = [];
  for (let i = 0; i < 2 * n - 1; i++) {
    const x0 = -h + i * mw, x1 = x0 + mw, y = y0 + (i % 2 ? 0.9 : 1.7);
    sky.push([x0, y], [x1, y]);
  }
  const g = emptyGable(sky.map(([x, y]) => [x, y]));
  g.sky = [[-h, y0], ...g.sky, [h, y0]];
  g.ledges.push([-h, h, y0 + 0.3]);
  return g;
}

/** The Stone Bell's plain parapet: a wall-high band over a string course, its coping on top. */
function parapetGable(w: number, y0: number): Gable {
  const h = w / 2;
  const g = emptyGable([[-h, y0], [-h, y0 + 1.4], [h, y0 + 1.4], [h, y0]]);
  g.ledges.push([-h, h, y0 + 0.3]);
  return g;
}

/** The palace's pediment over its three middle bays: a triangle or a segment with an oculus. */
function pedimentGable(y0: number, kind: string): Gable {
  const xr = 1.5 * BAY + 0.4, rise = 2.1;
  const sky: Array<[number, number]> = kind === "segment"
    ? [[-xr, y0], ...bez2([-xr, y0 + 0.5], [0, y0 + 0.5 + 2 * (rise - 0.5)], [xr, y0 + 0.5], 12), [xr, y0]]
    : [[-xr, y0], [0, y0 + rise], [xr, y0]];
  const g = emptyGable(sky);
  g.ledges.push([-xr + 0.1, xr - 0.1, y0 + 0.3]);
  g.oculus = [0, y0 + 1.05, 0.4];
  return g;
}

/**
 * The rise of a pitched roof behind a gable: the steepest whose cross-section stays
 * under the skyline everywhere (a little under, so the two never share a plane),
 * no steeper than `max`.
 */
export function hiddenRise(sky: ReadonlyArray<readonly [number, number]>, w: number, y0: number, max: number): number {
  const h = w / 2;
  let rise = max;
  for (const [x, y] of sky) {
    const f = 1 - Math.abs(x) / h;
    if (f > 1e-6) rise = Math.min(rise, (y - y0) / f);
  }
  return rise * 0.94;
}

// ---- the house ----

export interface Plan { w: number; top: number; bays: number; floors: number; arcade: boolean }

export function plan(p: ParamValues): Plan {
  const bays = Number(p.width);
  const floors = Number(p.storeys);
  return { w: bays * BAY, top: GF + floors * ST, bays, floors, arcade: p.ground === "arcade" };
}

/** The window each kind draws on its upper storeys. */
const KIND_WINDOW: Record<Kind, WindowKind> = {
  gothic: "pointed", renaissance: "hood", baroque: "segment", attic: "plain", mannerist: "hood", oriel: "pediment",
  mansard: "hood", tower: "pointed", palace: "pediment",
};

class House {
  readonly m: MeshBuilder;
  readonly blank: Blank;
  readonly pl: Plan;
  constructor(readonly kind: Kind, readonly p: ParamValues) {
    this.m = new MeshBuilder(palette(p));
    this.blank = blankSides(p);
    this.pl = plan(p);
  }

  bayCentres(): number[] {
    const { w, bays } = this.pl;
    return Array.from({ length: bays }, (_, i) => -w / 2 + (i + 0.5) * BAY);
  }

  body(): void {
    const { m, pl } = this;
    m.scope("walls", () => {
      const front = pl.arcade ? F - ARCADE : F;
      m.box("wall", 0, (front - F) / 2, pl.w, front + F, 0, GF, 0, false);
      m.box("wall", 0, 0, pl.w, DEPTH, GF, pl.top, 0, false);
      // the plinth: a stone band along the street front and the back
      faceBox(m, "stone", FRONT(front), -pl.w / 2 + 0.01, pl.w / 2 - 0.01, 0, 0.45, 0.06);
      faceBox(m, "stone", BACK, -pl.w / 2 + 0.01, pl.w / 2 - 0.01, 0, 0.45, 0.06);
    });
  }

  /** The arcade: piers and arches in the facade plane, its vaulted ceiling, the shop wall behind. */
  arcade(): void {
    const { m, pl } = this;
    const pointed = this.kind === "gothic";
    m.scope("arcade", () => {
      const pts: Pt[] = [{ x: -pl.w / 2, b: 0, t: GF }];
      for (let i = 0; i < pl.bays; i++) {
        const a = -pl.w / 2 + i * BAY + PIER / 2, b = a + BAY - PIER, c = (a + b) / 2, span = b - a;
        const spring = pointed ? 2.3 : 2.6;
        pts.push({ x: a, b: 0, t: GF }, { x: a, b: spring, t: GF });
        for (let k = 1; k < 12; k++) {
          const x = a + (k / 12) * span;
          const y = pointed
            ? spring + Math.sqrt(Math.max(0, span * span - (x < c ? x - b : x - a) ** 2))
            : spring + Math.sqrt(Math.max(0, (span / 2) ** 2 - (x - c) ** 2));
          pts.push({ x, b: Math.min(y, GF - 0.25), t: GF });
        }
        pts.push({ x: b, b: spring, t: GF }, { x: b, b: 0, t: GF });
      }
      pts.push({ x: pl.w / 2, b: 0, t: GF });
      profilePlate(m, "wall", pts, F - ARCADE_T, F, 0);
      // the impost band and the cornice over the arches
      faceBox(m, "trim", FRONT(F), -pl.w / 2 + 0.01, pl.w / 2 - 0.01, GF - 0.24, GF - 0.02, 0.12);
      for (let i = 0; i <= pl.bays; i++) {
        const x = -pl.w / 2 + i * BAY;
        const u0 = Math.max(-pl.w / 2 + 0.01, x - PIER / 2 - 0.04), u1 = Math.min(pl.w / 2 - 0.01, x + PIER / 2 + 0.04);
        faceBox(m, "stone", FRONT(F), u0, u1, 0, 0.5, 0.05);
      }
      // an open flank: the arcade's side wall, one arch from the shop wall to the front
      for (const s of [-1, 1] as const) {
        if (this.blank[s < 0 ? "left" : "right"]) continue;
        const u0 = -(F - ARCADE_T), u1 = -(F - ARCADE), a = u0 + PIER / 2, b = u1 - PIER / 2, c = (a + b) / 2, r = (b - a) / 2;
        const side: Pt[] = [{ x: u0, b: 0, t: GF }, { x: a, b: 0, t: GF }, { x: a, b: 2.6, t: GF }];
        for (let k = 1; k < 10; k++) {
          const x = a + (k / 10) * (b - a);
          side.push({ x, b: 2.6 + Math.sqrt(Math.max(0, r * r - (x - c) ** 2)), t: GF });
        }
        side.push({ x: b, b: 2.6, t: GF }, { x: b, b: 0, t: GF }, { x: u1, b: 0, t: GF });
        const turn = (v: Vec3): Vec3 => (s > 0 ? [v[2], v[1], -v[0]] : [-v[2], v[1], v[0]]);
        profilePlate(m, "wall", side, pl.w / 2 - ARCADE_T, pl.w / 2, 0, false, turn);
      }
      // the ceiling under the upper storeys, shaded
      quadN(m, "shade", [-pl.w / 2, GF, F - ARCADE], [pl.w / 2, GF, F - ARCADE], [pl.w / 2, GF, F - ARCADE_T], [-pl.w / 2, GF, F - ARCADE_T], [0, -1, 0]);
    });
  }

  /** The ground floor's street wall: doors and shop windows, at the front or at the back of the arcade. */
  shops(): void {
    const { m, pl } = this;
    const f = FRONT(pl.arcade ? F - ARCADE : F);
    m.scope("shop fronts", () => {
      this.bayCentres().forEach((u, i) => {
        const door = i === Math.floor(pl.bays / 2);
        if (door) {
          faceQuad(m, "trim", f, u - 0.75, u + 0.75, 0, 3.0, 0.03);
          faceQuad(m, "door", f, u - 0.6, u + 0.6, 0, 2.5, 0.05);
          faceQuad(m, "glass", f, u - 0.6, u + 0.6, 2.58, 2.9, 0.05);
        } else {
          faceQuad(m, "frame", f, u - 0.95, u + 0.95, 0.5, 3.0, 0.03);
          faceQuad(m, "glass", f, u - 0.85, u + 0.85, 0.6, 2.9, 0.05);
          faceQuad(m, "frame", f, u - 0.03, u + 0.03, 0.6, 2.9, 0.06);
        }
      });
      if (!pl.arcade) faceBox(m, "trim", f, -pl.w / 2 + 0.01, pl.w / 2 - 0.01, GF - 0.3, GF - 0.05, 0.14);
    });
  }

  /** The upper storeys' windows front and back, the side windows of an open flank, and the storey bands. */
  storeys(sgr: boolean, pilasters: boolean): void {
    const { m, pl } = this;
    const kind = KIND_WINDOW[this.kind];
    const front = FRONT(F);
    for (let level = 0; level < pl.floors; level++) {
      const y = GF + level * ST;
      m.scope(`storey ${level + 2}`, () => {
        for (const u of this.bayCentres()) {
          windowOn(m, front, u, y + 0.95, 1.1, 1.75, kind);
          windowOn(m, BACK, -u, y + 0.95, 1.0, 1.6, "plain");
        }
        for (const s of [-1, 1] as const) {
          if (this.blank[s < 0 ? "left" : "right"]) continue;
          for (const z of [F - 2.4, -F + 2.4]) windowOn(m, SIDE(s, pl.w), -s * z, y + 0.95, 0.9, 1.5, "plain");
        }
        if (sgr) lozenges(m, front, -pl.w / 2 + 0.15, pl.w / 2 - 0.15, y + 0.12, y + 0.62);
        if (level > 0) faceBox(m, "trim", front, -pl.w / 2 + 0.01, pl.w / 2 - 0.01, y - 0.1, y + 0.08, 0.1);
      });
    }
    m.scope("ground storey back", () => {
      windowOn(m, BACK, 0, 0.95, 1.0, 1.5, "plain");
      for (const s of [-1, 1] as const) if (!this.blank[s < 0 ? "left" : "right"]) windowOn(m, SIDE(s, pl.w), s * (F - 2.4), 0.95, 0.9, 1.5, "plain");
    });
    if (pilasters) {
      m.scope("pilasters", () => {
        for (const s of [-1, 1]) faceBox(m, "trim", front, s * (pl.w / 2 - 0.25) - 0.2, s * (pl.w / 2 - 0.25) + 0.2, GF, pl.top - 0.3, 0.1);
      });
    }
    m.scope("cornice", () => faceBox(m, "trim", front, -pl.w / 2 + 0.01, pl.w / 2 - 0.01, pl.top - 0.3, pl.top, 0.22));
  }

  /** A gable plate in the facade plane with everything it carries. */
  gable(g: Gable): void {
    const { m, pl } = this;
    const front = FRONT(F);
    m.scope("gable", () => {
      profilePlate(m, "wall", g.sky.map(([x, t]) => ({ x, b: pl.top, t })), F - PLATE, F, pl.top);
      for (const wd of g.windows) windowOn(m, front, wd.u, wd.y, wd.w, wd.h, wd.kind);
      for (const [u0, u1, y] of g.ledges) faceBox(m, "trim", front, Math.max(u0 - 0.07, -pl.w / 2 + 0.01), Math.min(u1 + 0.07, pl.w / 2 - 0.01), y - 0.18, y, 0.14);
      for (const [u, y0, y1] of g.pilasters) faceBox(m, "trim", front, u - 0.14, u + 0.14, y0, y1 - 0.18, 0.08);
      for (const [u0, u1, y0, y1] of g.bands) lozenges(m, front, u0, u1, y0, y1);
      for (const [u, y0, y1, w] of g.blind) {
        const pts: Array<[number, number]> = [[u - w / 2, y0], [u + w / 2, y0], [u + w / 2, y1 - w / 2]];
        for (let k = 1; k < 6; k++) {
          const a = (k / 6) * Math.PI;
          pts.push([u + (w / 2) * Math.cos(a), y1 - w / 2 + (w / 2) * Math.sin(a)]);
        }
        pts.push([u - w / 2, y1 - w / 2]);
        facePoly(m, "sgraffito", front, pts, 0.012);
      }
      for (const [u, y] of g.pinnacles) {
        const c = at(front, u, 0, -0.12);
        m.box("trim", c[0], c[2], 0.26, 0.26, y, y + 0.35);
        m.spire("trim", [[c[0] - 0.13, c[2] + 0.13], [c[0] + 0.13, c[2] + 0.13], [c[0] + 0.13, c[2] - 0.13], [c[0] - 0.13, c[2] - 0.13]], y + 0.35, y + 1.15);
      }
      if (g.oculus) {
        const [u, y, r] = g.oculus;
        const ring = (rr: number): Array<[number, number]> => Array.from({ length: 10 }, (_, k) => [u + rr * Math.cos((k / 10) * 2 * Math.PI), y + rr * Math.sin((k / 10) * 2 * Math.PI)]);
        facePoly(m, "trim", front, ring(r + 0.16), 0.03);
        facePoly(m, "glass", front, ring(r), 0.05);
      }
      if (g.finial) {
        const [u, y] = g.finial;
        const c = at(front, u, 0, -PLATE / 2);
        m.spire("gold", [[c[0] - 0.09, c[2] + 0.09], [c[0] + 0.09, c[2] + 0.09], [c[0] + 0.09, c[2] - 0.09], [c[0] - 0.09, c[2] - 0.09]], y - 0.05, y + 1.0);
      }
    });
  }

  /**
   * The pitched roof behind a street gable: ridge front to back at x = 0, its slabs
   * resting on the side walls' tops, a gable wall at the back; or, with `hip`, a
   * half-hip over the front gable cut off at `hip` height.
   */
  ridgeRoof(rise: number, hip?: number): void {
    const { m, pl } = this;
    const h = pl.w / 2, y0 = pl.top, yR = y0 + rise;
    const zf = F - PLATE + 0.1, zb = -F - 0.25;
    const L = Math.hypot(rise, h);
    m.scope("roof", () => {
      for (const s of [-1, 1]) {
        // the slab's underside lies on the line from the wall top to the ridge
        const off: Vec3 = [s * ROOF_T * rise / L, ROOF_T * h / L, 0];
        const P = (x: number, y: number, z: number): Vec3 => [x + off[0], y + off[1], z];
        if (hip === undefined) {
          m.slab("roof", [P(s * h, y0, zb), P(s * h, y0, zf), P(0, yR, zf), P(0, yR, zb)], [-off[0], -off[1], 0]);
        } else {
          const xh = h * (1 - (hip - y0) / rise), zr = F - (yR - hip) * 0.9;
          m.slab("roof", [P(s * h, y0, zb), P(s * h, y0, F + VERGE), P(s * xh, hip, F + VERGE), P(0, yR, zr), P(0, yR, zb)], [-off[0], -off[1], 0]);
        }
      }
      if (hip !== undefined) {
        const xh = h * (1 - (hip - y0) / rise), zr = F - (yR - hip) * 0.9;
        m.slab("roof", [[-xh, hip + ROOF_T, F + VERGE], [xh, hip + ROOF_T, F + VERGE], [0, yR + ROOF_T, zr]], [0, -ROOF_T, 0]);
      }
      // two skylights on each slope, a frame and its glass just over the tiles
      m.scope("skylights", () => {
        for (const s of [-1, 1]) {
          const n: Vec3 = [s * rise / L, h / L, 0];
          // a point of the slab's top surface over (x, z) of its underside, `lift` above it
          const on = (x: number, z: number, lift: number): Vec3 =>
            [x + n[0] * (ROOF_T + lift), y0 + rise * (1 - Math.abs(x) / h) + n[1] * (ROOF_T + lift), z];
          for (const z of [-1.6, 1.2]) {
            const x0 = s * h * 0.62, x1 = s * h * 0.36;
            polyN(m, "frame", [on(x0, z - 0.55, 0.03), on(x1, z - 0.55, 0.03), on(x1, z + 0.55, 0.03), on(x0, z + 0.55, 0.03)], n);
            const i0 = s * h * 0.59, i1 = s * h * 0.39;
            polyN(m, "glass", [on(i0, z - 0.45, 0.05), on(i1, z - 0.45, 0.05), on(i1, z + 0.45, 0.05), on(i0, z + 0.45, 0.05)], n);
          }
        }
      });
      // the back gable wall under the roof
      polyN(m, "wall", [[-h, y0, -F], [h, y0, -F], [0, yR, -F]], [0, 0, -1]);
      windowOn(m, BACK, 0, y0 + 0.6, 0.8, 1.2, "plain");
      this.chimney(-h * 0.45, -F + 2.4, y0 + rise * 0.45, yR + 0.9);
    });
  }

  chimney(x: number, z: number, y0: number, y1: number): void {
    this.m.scope("chimney", () => {
      this.m.box("wall", x, z, 0.6, 0.8, y0, y1);
      this.m.box("stone", x, z, 0.75, 0.95, y1, y1 + 0.15);
    });
  }

  /** The eaves house's roof: ridge along the street, eaves front and back, gables on the flanks, dormers. */
  eavesRoof(): void {
    const { m, pl } = this;
    const h = pl.w / 2, y0 = pl.top, rise = F * 0.85, yR = y0 + rise, over = 0.45, pitch = rise / F;
    const L = Math.hypot(rise, F);
    m.scope("roof", () => {
      for (const s of [-1, 1]) {
        const off: Vec3 = [0, ROOF_T * F / L, s * ROOF_T * rise / L];
        const P = (x: number, y: number, z: number): Vec3 => [x + off[0], y + off[1], z + off[2]];
        m.slab("roof", [P(-h, y0 - over * pitch, s * (F + over)), P(h, y0 - over * pitch, s * (F + over)), P(h, yR, 0), P(-h, yR, 0)], [0, -off[1], -off[2]]);
      }
      for (const s of [-1, 1]) polyN(m, "wall", [[s * h, y0, -F], [s * h, y0, F], [s * h, yR, 0]], [s, 0, 0]);
      // dormers on the street slope, one to every two bays
      const n = Math.max(1, Math.floor(pl.bays / 2)), x0 = -h + 0.5, x1 = h - 3.4;
      for (let i = 0; i < n; i++) {
        const x = x0 + (i + 0.5) * ((x1 - x0) / n);
        const zf = F - 1.7, yb = y0 + (F - zf) * pitch + ROOF_T;
        m.scope("dormer", () => {
          m.box("wall", x, zf - 1.1, 1.6, 2.2, yb - 0.6, yb + 1.5);
          windowOn(m, FRONT(zf), x, yb + 0.15, 0.8, 1.05, "plain");
          for (const s of [-1, 1]) m.slab("roof", [[x, yb + 2.15, zf + 0.25], [x + s * 1.0, yb + 1.45, zf + 0.25], [x + s * 1.0, yb + 1.45, zf - 2.0], [x, yb + 2.15, zf - 2.0]], [0, -0.12, 0]);
          polyN(m, "wall", [[x - 0.8, yb + 1.5, zf], [x + 0.8, yb + 1.5, zf], [x, yb + 2.03, zf]], [0, 0, 1]);
        });
      }
      this.chimney(h * 0.3, -1.6, y0 + rise * 0.6, yR + 0.9);
    });
  }

  /** The attic house's roof: hidden behind its attic, a flat roof within parapets. */
  flatRoof(): void {
    const { m, pl } = this;
    const h = pl.w / 2, y0 = pl.top;
    m.scope("roof", () => {
      quadN(m, "flat", [-h, y0, -F], [h, y0, -F], [h, y0, F - PLATE], [-h, y0, F - PLATE], [0, 1, 0]);
      m.box("wall", 0, -F + 0.15, pl.w, 0.3, y0, y0 + 0.8);
      const z0 = -F + 0.15, z1 = F - PLATE + 0.1;
      for (const s of [-1, 1]) m.box("wall", s * (h - 0.17), (z0 + z1) / 2, 0.3, z1 - z0, y0, y0 + 0.8);
      this.chimney(-h * 0.5, -F + 2.2, y0, y0 + 1.8);
    });
  }

  /** The oriel: a hexagonal bay over the ground floor at the right of the front, on a corbel, crowned by its turret. */
  oriel(turret: string): void {
    const { m, pl } = this;
    const R = 1.25, cx = pl.w / 2 - 1.65, cz = F + 0.25;
    const ring = (r: number): Array<[number, number]> => Array.from({ length: 6 }, (_, k) => {
      const a = (k / 6) * 2 * Math.PI;
      return [cx + r * Math.cos(a), cz - r * Math.sin(a)];
    });
    const y0 = GF + 0.2, y1 = pl.top + 0.6;
    m.scope("oriel", () => {
      m.loft("stone", ring(R * 0.25), y0 - 1.5, ring(R), y0, false);
      m.cap("stone", ring(R * 0.25), y0 - 1.5, false);
      m.prism("wall", ring(R), y0, y1, false);
      // the three faces to the street, with a window to every storey
      const ap = R * Math.cos(Math.PI / 6);
      for (const deg of [30, 90, 150]) {
        const a = (deg * Math.PI) / 180;
        const f: Face = { o: [cx + ap * Math.cos(a), cz + ap * Math.sin(a)], t: [Math.sin(a), -Math.cos(a)], n: [Math.cos(a), Math.sin(a)] };
        for (let level = 0; level < pl.floors; level++) windowOn(m, f, 0, GF + level * ST + 0.95, 0.75, 1.6, "plain");
      }
      m.prism("trim", ring(R + 0.12), y1 - 0.25, y1, false);
      m.cap("trim", ring(R + 0.12), y1 - 0.25, false);
      if (turret === "onion") {
        lodRevolve(m, "copper", 12, cx, cz, [[R * 1.02, y1], [R * 1.12, y1 + 0.7], [R * 0.95, y1 + 1.4], [0.45, y1 + 2.0], [0.22, y1 + 2.5], [0.3, y1 + 2.8], [0, y1 + 3.3]]);
        m.rod("gold", [cx, y1 + 3.25, cz], [cx, y1 + 4.0, cz], 0.05, 6);
      } else {
        m.prism("copper", ring(R * 1.05), y1, y1 + 0.15, false);
        m.cap("copper", ring(R * 1.05), y1, false);
        m.spire("copper", ring(R * 1.05), y1 + 0.15, y1 + 4.2);
        m.rod("gold", [cx, y1 + 4.1, cz], [cx, y1 + 4.8, cz], 0.05, 6);
      }
    });
  }

  /** A mansard with its eaves to the street and the back: steep lower slopes, low upper ones, dormers on the street's. */
  mansardRoof(dormers: readonly number[], round = false): void {
    const { m, pl } = this;
    const h = pl.w / 2, y0 = pl.top, zb = F - MANSARD_RUN, yb = y0 + MANSARD_LOW, yR = yb + MANSARD_UP;
    m.scope("roof", () => {
      for (const s of [-1, 1]) {
        for (const [za, ya, zc, yc] of [[F, y0, zb, yb], [zb, yb, 0, yR]] as const) {
          const L = Math.hypot(za - zc, yc - ya);
          const off: Vec3 = [0, ROOF_T * (za - zc) / L, s * ROOF_T * (yc - ya) / L];
          const P = (x: number, y: number, z: number): Vec3 => [x + off[0], y + off[1], z + off[2]];
          m.slab("roof", [P(-h, ya, s * za), P(h, ya, s * za), P(h, yc, s * zc), P(-h, yc, s * zc)], [0, -off[1], -off[2]]);
        }
      }
      for (const s of [-1, 1]) polyN(m, "wall", [[s * h, y0, -F], [s * h, y0, F], [s * h, yb, zb], [s * h, yR, 0], [s * h, yb, -zb]], [s, 0, 0]);
      const zf = F - 0.35;
      for (const x of dormers) {
        m.scope("dormer", () => {
          m.box("wall", x, zf - 0.75, 1.5, 1.5, y0 + 0.4, y0 + 2.35, 0, false);
          if (round) {
            const ring = (r: number): Array<[number, number]> => Array.from({ length: 12 }, (_, k) => [x + r * Math.cos((k / 12) * 2 * Math.PI), y0 + 1.6 + r * Math.sin((k / 12) * 2 * Math.PI)]);
            facePoly(m, "frame", FRONT(zf), ring(0.45), 0.03);
            facePoly(m, "glass", FRONT(zf), ring(0.34), 0.05);
          } else {
            windowOn(m, FRONT(zf), x, y0 + 1.15, 0.8, 1.0, "plain");
          }
          m.box("trim", x, zf - 0.74, 1.7, 1.72, y0 + 2.35, y0 + 2.5);
        });
      }
      this.chimney(-h * 0.35, -1.8, yb, yR + 0.9);
    });
  }

  /**
   * A hipped roof: its ridge front to back, slopes of one pitch all round; over the
   * whole house, or `inset` inside a parapet and `lift` over the wall top.
   */
  hipRoof(inset = 0, lift = 0, steep = 0.9): void {
    const { m, pl } = this;
    const h = pl.w / 2 - inset, y0 = pl.top + lift, rise = h * steep, yR = y0 + rise;
    const z0 = -F + inset, z1 = inset ? F - PLATE - inset : F, zc = (z0 + z1) / 2, D = (z1 - z0) / 2;
    const zr = Math.max(0.3, D - h);
    m.scope("roof", () => {
      const Ls = Math.hypot(rise, h), Lf = Math.hypot(rise, D - zr);
      for (const s of [-1, 1]) {
        const os: Vec3 = [s * ROOF_T * rise / Ls, ROOF_T * h / Ls, 0];
        const Ps = (x: number, y: number, z: number): Vec3 => [x + os[0], y + os[1], zc + z];
        m.slab("roof", [Ps(s * h, y0, -D), Ps(s * h, y0, D), Ps(0, yR, zr), Ps(0, yR, -zr)], [-os[0], -os[1], 0]);
        const of: Vec3 = [0, ROOF_T * (D - zr) / Lf, s * ROOF_T * rise / Lf];
        const Pf = (x: number, y: number, z: number): Vec3 => [x, y + of[1], zc + z + of[2]];
        m.slab("roof", [Pf(-h, y0, s * D), Pf(h, y0, s * D), Pf(0, yR, s * zr)], [0, -of[1], -of[2]]);
      }
      this.chimney(-h * 0.4, zc - 1.2, y0 + rise * 0.4, yR + 0.7);
    });
  }

  /** The tower house's parapet round its roof: the front is its gable plate; low walls on the flanks and the back. */
  parapetWalls(height: number): void {
    const { m, pl } = this;
    const h = pl.w / 2, y0 = pl.top;
    m.scope("parapet", () => {
      quadN(m, "flat", [-h, y0, -F], [h, y0, -F], [h, y0, F - PLATE], [-h, y0, F - PLATE], [0, 1, 0]);
      m.box("wall", 0, -F + 0.15, pl.w, 0.3, y0, y0 + height);
      const z0 = -F + 0.15, z1 = F - PLATE + 0.1;
      for (const s of [-1, 1]) m.box("wall", s * (h - 0.17), (z0 + z1) / 2, 0.3, z1 - z0, y0, y0 + height - 0.05);
    });
  }

  /** The tower house's stone dress: quoins up both front corners and the gilded bell on its bracket. */
  towerDress(): void {
    const { m, pl } = this;
    const h = pl.w / 2, front = FRONT(F);
    m.scope("quoins", () => {
      let k = 0;
      for (let y = GF + 0.05; y + 0.5 <= pl.top - 0.35; y += 0.6, k++) {
        const len = k % 2 ? 0.35 : 0.6;
        for (const s of [-1, 1]) {
          const u0 = s < 0 ? -h + 0.03 : h - 0.03 - len, u1 = s < 0 ? -h + 0.03 + len : h - 0.03;
          faceBox(m, "stone", front, u0, u1, y, y + 0.5, 0.06, -0.04);
        }
      }
    });
    // blind pointed niches between the windows, and a tracery ring in every window's head
    m.scope("niches", () => {
      for (let level = 0; level < pl.floors; level++) {
        const y = GF + level * ST;
        for (let i = 1; i < pl.bays; i++) {
          const u = -h + i * BAY;
          facePoly(m, "shade", front, [[u - 0.2, y + 1.0], [u + 0.2, y + 1.0], [u + 0.2, y + 2.25], [u, y + 2.6], [u - 0.2, y + 2.25]], 0.012);
        }
        for (const u of this.bayCentres()) {
          const yc = y + 0.95 + 1.75 - 1.1 * 0.55 * 0.45;
          facePoly(m, "frame", front, Array.from({ length: 8 }, (_, k): [number, number] => [u + 0.16 * Math.cos((k / 8) * 2 * Math.PI), yc + 0.16 * Math.sin((k / 8) * 2 * Math.PI)]), 0.065);
        }
      }
    });
    m.scope("bell", () => {
      const x = -h + 0.42, yb = GF + ST * 0.5 + 2.3, cz = F + 0.45;
      m.rod("stone", [x, yb, F - 0.02], [x, yb, cz + 0.05], 0.06, 6);
      lodRevolve(m, "gold", 10, x, cz, [[0.25, yb - 0.85], [0.21, yb - 0.55], [0.12, yb - 0.2], [0.05, yb - 0.04], [0, yb - 0.02]]);
      m.cap("gold", Array.from({ length: 10 }, (_, k2) => [x + 0.25 * Math.cos((k2 / 10) * 2 * Math.PI), cz - 0.25 * Math.sin((k2 / 10) * 2 * Math.PI)] as [number, number]), yb - 0.85, false);
    });
  }

  /** The palace's rusticated ground floor: two portals under balconies, windows between, the band over it. */
  palaceGround(): void {
    const { m, pl } = this;
    const f = FRONT(F);
    const portals = new Set([1, pl.bays - 2]);
    m.scope("ground floor", () => {
      for (let y = 0.9; y < GF - 0.5; y += 0.6) faceQuad(m, "shade", f, -pl.w / 2 + 0.02, pl.w / 2 - 0.02, y, y + 0.05, 0.012);
      this.bayCentres().forEach((u, i) => {
        if (!portals.has(i)) {
          windowOn(m, f, u, 1.2, 1.0, 1.9, "plain");
          return;
        }
        m.scope("portal", () => {
          faceQuad(m, "door", f, u - 0.85, u + 0.85, 0, 2.7, 0.03);
          faceQuad(m, "glass", f, u - 0.85, u + 0.85, 2.78, 3.3, 0.03);
          for (const s of [-1, 1]) faceBox(m, "stone", f, u + s * 1.0 - 0.15, u + s * 1.0 + 0.15, 0, 3.45, 0.14, -0.04);
          faceBox(m, "stone", f, u - 1.3, u + 1.3, 3.45, 3.8, 0.2, -0.04);
        });
        m.scope("balcony", () => {
          for (const s of [-1, 1]) m.box("stone", u + s * 0.95, F + 0.325, 0.3, 0.75, GF - 0.7, GF + 0.0);
          m.box("stone", u, F + 0.45, 2.8, 0.9, GF - 0.02, GF + 0.2);
          for (let k = 0; k <= 8; k++) m.box("stone", u - 1.3 + k * (2.6 / 8), F + 0.82, 0.1, 0.1, GF + 0.17, GF + 0.95, 0, false);
          for (const s of [-1, 1]) for (let k = 1; k <= 3; k++) m.box("stone", u + s * 1.3, F + 0.82 - k * 0.2, 0.1, 0.1, GF + 0.17, GF + 0.95, 0, false);
          m.box("stone", u, F + 0.84, 2.76, 0.16, GF + 0.92, GF + 1.04);
          for (const s of [-1, 1]) m.box("stone", u + s * 1.3, F + 0.4, 0.16, 0.8, GF + 0.92, GF + 1.035);
        });
      });
      faceBox(m, "trim", f, -pl.w / 2 + 0.01, pl.w / 2 - 0.01, GF - 0.3, GF - 0.05, 0.14);
    });
  }

  /** The palace's stucco: a cartouche under every upper window and a garland over the ground floor's. */
  palaceStucco(): void {
    const { m, pl } = this;
    const f = FRONT(F);
    const portals = new Set([1, pl.bays - 2]);
    m.scope("stucco", () => {
      for (let level = 0; level < pl.floors; level++) {
        const y = GF + level * ST;
        for (const u of this.bayCentres()) {
          facePoly(m, "stucco", f, [[u - 0.45, y + 0.42], [u - 0.3, y + 0.2], [u + 0.3, y + 0.2], [u + 0.45, y + 0.42], [u + 0.3, y + 0.62], [u - 0.3, y + 0.62]], 0.02);
        }
      }
      this.bayCentres().forEach((u, i) => {
        if (portals.has(i)) return;
        const arc = bez2([u - 0.6, 3.55], [u, 3.15], [u + 0.6, 3.55], 6);
        facePoly(m, "stucco", f, [...arc, ...bez2([u + 0.6, 3.55], [u, 3.85], [u - 0.6, 3.55], 6).slice(1, -1)], 0.02);
      });
    });
  }

  /** The palace's giant pilasters: at the corners and either side of its three middle bays. */
  palacePilasters(): void {
    const { m, pl } = this;
    const xr = 1.5 * BAY;
    m.scope("pilasters", () => {
      for (const u of [-pl.w / 2 + 0.3, -xr, xr, pl.w / 2 - 0.3]) faceBox(m, "trim", FRONT(F), u - 0.26, u + 0.26, GF, pl.top - 0.3, 0.1);
    });
  }

  /** Urns on pedestals on the palace's pediment: its ends and its apex. */
  urns(spots: ReadonlyArray<readonly [number, number]>): void {
    const { m } = this;
    m.scope("urns", () => {
      for (const [x, y] of spots) {
        const cz = F - PLATE / 2;
        m.box("trim", x, cz, 0.36, 0.36, y - 0.05, y + 0.3);
        lodRevolve(m, "trim", 8, x, cz, [[0.1, y + 0.3], [0.2, y + 0.45], [0.18, y + 0.75], [0.08, y + 0.9], [0.12, y + 0.98], [0, y + 1.1]]);
      }
    });
  }

  /** The party walls of the blank flanks: slabs out to the windowed extent, clear of the arcade's passage. */
  party(ref: ArrayLike<number>): void {
    const { m, pl } = this;
    let minX = Infinity, maxX = -Infinity;
    for (let i = 0; i < ref.length; i += 3) {
      minX = Math.min(minX, ref[i]!);
      maxX = Math.max(maxX, ref[i]!);
    }
    m.scope("party walls", () => {
      for (const [side, x0, x1] of [["left", minX, -pl.w / 2], ["right", pl.w / 2, maxX]] as const) {
        if (!this.blank[side] || x1 - x0 < 1e-6) continue;
        const cx = (x0 + x1) / 2, sx = x1 - x0;
        m.box("wall", cx, 0, sx, DEPTH, GF, pl.top);
        const front = pl.arcade ? F - ARCADE : F;
        m.box("wall", cx, (front - F) / 2, sx, front + F, 0, GF, 0, false);
      }
    });
  }
}

/** Each kind's gable (none for the eaves house and the attic's own). */
function gableOf(kind: Kind, p: ParamValues, pl: Plan): Gable | null {
  const { w, top: y0 } = pl;
  switch (kind) {
    case "gothic": {
      const rise = w / 2 * 1.6;
      if (p.gable === "stepped") return steppedGable(w, y0, rise);
      if (p.gable === "halfhip") {
        const g = triangleGable(w, y0, rise);
        const cut = y0 + rise * 0.62, xc = (w / 2) * 0.38;
        g.sky = [[-w / 2, y0], [-xc, cut], [xc, cut], [w / 2, y0]];
        g.windows = g.windows.filter((wd) => wd.y + wd.h + 0.5 < cut);
        return g;
      }
      return triangleGable(w, y0, rise);
    }
    case "renaissance": return tieredGable(w, y0, Number(p.tiers), 2.4, p.top!, p.sgraffito === "yes");
    case "mannerist": return tieredGable(w, y0, Number(p.tiers), 2.5, p.top!, false);
    case "baroque": return baroqueGable(w, y0, p.gable!);
    case "attic": return atticGable(w, y0, p.crest!);
    case "tower": return p.crown === "battlement" ? battlementGable(w, y0) : p.crown === "parapet" ? parapetGable(w, y0) : null;
    case "palace": return pedimentGable(y0, p.pediment!);
    case "oriel": case "mansard": return null;
  }
}

function build(kind: Kind, specs: readonly ParamSpec[], given?: ParamValues): MeshBuilder {
  const p = resolveParams(specs, given);
  const c = new House(kind, p);
  const g = gableOf(kind, p, c.pl);
  c.body();
  if (c.pl.arcade) c.arcade();
  if (kind === "palace") c.palaceGround();
  else c.shops();
  c.storeys(p.sgraffito === "yes", kind === "baroque" || kind === "mannerist");
  if (g) c.gable(g);
  if (kind === "tower") c.towerDress();
  if (kind === "palace") {
    c.palacePilasters();
    c.palaceStucco();
    const xr = 1.5 * BAY + 0.4;
    c.urns([[-xr + 0.25, c.pl.top], [xr - 0.25, c.pl.top]]);
    c.mansardRoof(c.bayCentres().filter((u) => Math.abs(u) > xr), true);
  } else if (kind === "mansard") {
    if (p.form === "pitched") c.eavesRoof();
    else c.mansardRoof(c.bayCentres());
  } else if (kind === "tower") {
    if (p.crown === "battlement") c.flatRoof();
    else if (p.crown === "parapet") {
      c.parapetWalls(1.4);
      c.hipRoof(0.45, 0.6, 1.15);
    } else c.hipRoof();
  } else if (kind === "oriel") {
    c.eavesRoof();
    c.oriel(p.turret!);
  } else if (kind === "attic") {
    c.flatRoof();
  } else if (kind === "gothic" && p.gable === "halfhip") {
    const rise = (c.pl.w / 2) * 1.6 * 0.94;
    c.ridgeRoof(rise, c.pl.top + (c.pl.w / 2) * 1.6 * 0.62 - 0.02);
  } else {
    c.ridgeRoof(hiddenRise(g!.sky, c.pl.w, c.pl.top, (c.pl.w / 2) * 1.7));
  }
  if (anyBlank(c.blank)) c.party(build(kind, specs, windowed(p)).positions());
  return c.m;
}

export const oldTownGothic = (p?: ParamValues): MeshBuilder => build("gothic", GOTHIC_PARAMS, p);
export const oldTownRenaissance = (p?: ParamValues): MeshBuilder => build("renaissance", RENAISSANCE_PARAMS, p);
export const oldTownBaroque = (p?: ParamValues): MeshBuilder => build("baroque", BAROQUE_PARAMS, p);
export const oldTownAttic = (p?: ParamValues): MeshBuilder => build("attic", ATTIC_PARAMS, p);
export const oldTownMannerist = (p?: ParamValues): MeshBuilder => build("mannerist", MANNERIST_PARAMS, p);
export const oldTownOriel = (p?: ParamValues): MeshBuilder => build("oriel", ORIEL_PARAMS, p);
export const oldTownMansard = (p?: ParamValues): MeshBuilder => build("mansard", MANSARD_PARAMS, p);
export const oldTownTower = (p?: ParamValues): MeshBuilder => build("tower", TOWER_PARAMS, p);
export const oldTownPalace = (p?: ParamValues): MeshBuilder => build("palace", PALACE_PARAMS, p);

// ---- the low level of detail (docs/models/lod.md): the mass with its arcade cut in,
// the gable's outline as one convex plate, the roof, the oriel and its turret; no windows

/** At most `n` points of a convex outline, kept evenly (a subset of a convex polygon stays convex). */
function thin<T>(pts: readonly T[], n: number): T[] {
  if (pts.length <= n) return [...pts];
  return Array.from({ length: n }, (_, k) => pts[Math.round((k * (pts.length - 1)) / (n - 1))]!);
}

function lod(kind: Kind, specs: readonly ParamSpec[], given?: ParamValues): MeshBuilder {
  const p = resolveParams(specs, given);
  const pl = plan(p);
  const h = pl.w / 2;
  const g = gableOf(kind, p, pl);
  const front = pl.arcade ? F - ARCADE : F;
  const parts = [
    part((m) => {
      lodWalls(m, lodRect(0, (front - F) / 2, pl.w, front + F), [[0, GF, "wall"]]);
      lodWalls(m, lodRect(0, 0, pl.w, DEPTH), [[GF, pl.top, "wall"]]);
      if (pl.arcade) lodCap(m, "shade", lodRect(0, F - ARCADE / 2, pl.w, ARCADE), GF, false);
    }),
    part((m) => {
      const mansard = kind === "palace" || (kind === "mansard" && p.form !== "pitched");
      if (mansard) {
        const zb = F - MANSARD_RUN, yb = pl.top + MANSARD_LOW, yR = yb + MANSARD_UP;
        for (const s of [-1, 1]) {
          lodPolygon(m, "roof", [[-h, pl.top, s * F], [h, pl.top, s * F], [h, yb, s * zb], [-h, yb, s * zb]], [0, MANSARD_RUN, s * MANSARD_LOW]);
          lodPolygon(m, "roof", [[-h, yb, s * zb], [h, yb, s * zb], [h, yR, 0], [-h, yR, 0]], [0, zb, s * MANSARD_UP]);
          lodPolygon(m, "wall", [[s * h, pl.top, -F], [s * h, pl.top, F], [s * h, yb, zb], [s * h, yR, 0], [s * h, yb, -zb]], [s, 0, 0]);
        }
      } else if (kind === "tower" && p.crown === "parapet") {
        lodWalls(m, lodRect(0, -(PLATE + 0.05) / 2, pl.w, DEPTH - PLATE - 0.05), [[pl.top, pl.top + 1.4, "wall"]]);
        const hi = h - 0.45, y0 = pl.top + 0.6, rise = hi * 1.15, zc = -PLATE / 2, D = F - PLATE / 2 - 0.45, zr = Math.max(0.3, D - hi);
        for (const s of [-1, 1]) {
          lodPolygon(m, "roof", [[s * hi, y0, zc - D], [s * hi, y0, zc + D], [0, y0 + rise, zc + zr], [0, y0 + rise, zc - zr]], [s * rise, hi, 0]);
          lodPolygon(m, "roof", [[-hi, y0, zc + s * D], [hi, y0, zc + s * D], [0, y0 + rise, zc + s * zr]], [0, D - zr, s * rise]);
        }
      } else if (kind === "tower" && p.crown !== "battlement") {
        const rise = h * 0.9, yR = pl.top + rise, zr = Math.max(0.3, F - h);
        for (const s of [-1, 1]) {
          lodPolygon(m, "roof", [[s * h, pl.top, -F], [s * h, pl.top, F], [0, yR, zr], [0, yR, -zr]], [s * rise, h, 0]);
          lodPolygon(m, "roof", [[-h, pl.top, s * F], [h, pl.top, s * F], [0, yR, s * zr]], [0, F - zr, s * rise]);
        }
      } else if (kind === "oriel" || kind === "mansard") {
        const rise = F * 0.85, yR = pl.top + rise;
        for (const s of [-1, 1]) lodPolygon(m, "roof", [[-h, pl.top, s * F], [h, pl.top, s * F], [h, yR, 0], [-h, yR, 0]], [0, F, s * rise]);
        for (const s of [-1, 1]) lodPolygon(m, "wall", [[s * h, pl.top, -F], [s * h, pl.top, F], [s * h, yR, 0]], [s, 0, 0]);
      } else if (kind === "attic" || kind === "tower") {
        lodCap(m, "flat", lodRect(0, -PLATE / 2, pl.w, DEPTH - PLATE), pl.top);
      } else {
        const rise = hiddenRise(g!.sky, pl.w, pl.top, h * 1.7), yR = pl.top + rise;
        for (const s of [-1, 1]) lodPolygon(m, "roof", [[s * h, pl.top, -F], [s * h, pl.top, F - PLATE], [0, yR, F - PLATE], [0, yR, -F]], [s * rise, h, 0]);
        lodPolygon(m, "wall", [[-h, pl.top, -F], [h, pl.top, -F], [0, yR, -F]], [0, 0, -1]);
      }
    }),
  ];
  if (g) {
    // the gable's outline as one convex plate
    const hull = lodHull(g.sky.map(([x, y]) => [x, y] as const));
    parts.push(part((m) => lodPlate(m, "wall", thin(hull, 9), F - PLATE, F, true), 1));
  }
  if (kind === "oriel") {
    const cx = h - 1.65, cz = F + 0.25, y1 = pl.top + 0.6;
    parts.push(part((m) => {
      lodBox(m, "wall", cx, cz, 2.2, 2.2, GF + 0.2, y1);
      lodRevolve(m, "copper", 6, cx, cz, p.turret === "onion" ? [[1.2, y1], [1.1, y1 + 1.4], [0, y1 + 3.3]] : [[1.2, y1], [0, y1 + 4.2]], 0, false);
    }, 2));
  }
  return fit(palette(p), parts);
}

export const oldTownGothicLod = (p?: ParamValues): MeshBuilder => lod("gothic", GOTHIC_PARAMS, p);
export const oldTownRenaissanceLod = (p?: ParamValues): MeshBuilder => lod("renaissance", RENAISSANCE_PARAMS, p);
export const oldTownBaroqueLod = (p?: ParamValues): MeshBuilder => lod("baroque", BAROQUE_PARAMS, p);
export const oldTownAtticLod = (p?: ParamValues): MeshBuilder => lod("attic", ATTIC_PARAMS, p);
export const oldTownManneristLod = (p?: ParamValues): MeshBuilder => lod("mannerist", MANNERIST_PARAMS, p);
export const oldTownOrielLod = (p?: ParamValues): MeshBuilder => lod("oriel", ORIEL_PARAMS, p);
export const oldTownMansardLod = (p?: ParamValues): MeshBuilder => lod("mansard", MANSARD_PARAMS, p);
export const oldTownTowerLod = (p?: ParamValues): MeshBuilder => lod("tower", TOWER_PARAMS, p);
export const oldTownPalaceLod = (p?: ParamValues): MeshBuilder => lod("palace", PALACE_PARAMS, p);

export const OLD_TOWN_HOUSES: readonly ProceduralDesign[] = [
  { id: "oldtown-gothic", title: "Gothic Arcaded House", build: oldTownGothic, buildLod: oldTownGothicLod, params: GOTHIC_PARAMS },
  { id: "oldtown-renaissance", title: "Renaissance Gable House", build: oldTownRenaissance, buildLod: oldTownRenaissanceLod, params: RENAISSANCE_PARAMS },
  { id: "oldtown-baroque", title: "Baroque Gable House", build: oldTownBaroque, buildLod: oldTownBaroqueLod, params: BAROQUE_PARAMS },
  { id: "oldtown-attic", title: "Renaissance Attic House", build: oldTownAttic, buildLod: oldTownAtticLod, params: ATTIC_PARAMS },
  { id: "oldtown-mannerist", title: "Mannerist Gable House", build: oldTownMannerist, buildLod: oldTownManneristLod, params: MANNERIST_PARAMS },
  { id: "oldtown-oriel", title: "Oriel House", build: oldTownOriel, buildLod: oldTownOrielLod, params: ORIEL_PARAMS, catalog: OLDTOWN_CORNER_CATALOG },
  { id: "oldtown-mansard", title: "Mansard House", build: oldTownMansard, buildLod: oldTownMansardLod, params: MANSARD_PARAMS },
  { id: "oldtown-tower", title: "Gothic Tower House", build: oldTownTower, buildLod: oldTownTowerLod, params: TOWER_PARAMS, catalog: OLDTOWN_GRAND_CATALOG },
  { id: "oldtown-palace", title: "Baroque Town Palace", build: oldTownPalace, buildLod: oldTownPalaceLod, params: PALACE_PARAMS, catalog: OLDTOWN_GRAND_CATALOG },
].map((d) => ({ catalog: OLDTOWN_CATALOG, ...d, finishParams: OLDTOWN_FINISH_PARAMS, references: "old-town-houses" }));
