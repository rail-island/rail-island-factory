// Brunel's SS Great Britain (1843) as preserved in Bristol, in her six-masted rig: the
// model behind `veh-ship-ss-great-britain` (docs/models/world-ships-passenger.md). The hull
// kit cannot say her raked, bulging stern gallery or her gilded bow, so this module draws the
// whole ship; `greatBritainSpec` keeps her figures for the family (budget, waterline, height).
//
// Measured off the photographs and the 1843 elevation in assets/ship-ss-great-britain
// (11.4 px/m; the deck photographs from the known mast positions). Metres from the stern
// rail (u), heights from the keel, the water at 5.5.
//   masts 1-6 at 81.4, 68.3, 51.1, 39.2, 25.4, 12.6; funnel at 57, 2.7 m thick, 12.8 m over the rail
//   sternpost at 4.2, propeller 7.2 (4.7 m, six blades), aperture up to 9.1; stem 86.5 at the keel to 98
//   white band 1.95-3.4 m under the rail, a painted port every 4 m; trailboard 87.4-92.2
//   gallery 3.4 m high: ten windows in pairs of 1.2, 0.85 and 0.67 m, the arms 2.1 m wide
//   no sails are bent on in any photograph: the yards and masts are bare
//   the bowsprit is drawn longer than the photographs' (about 9 m) to keep the model's length

import type { MeshBuilder } from "./meshBuilder.ts";
import { MeshBuilder as Builder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { LOD_PALETTE, lodPolygon } from "./lodKit.ts";
import { lodBar, lodStack } from "./lodAir.ts";
import { lerpTable, shipPalette, type HullForm, type Item, type ShipSpec } from "./hullKit.ts";
import { measureWaterRig } from "./waterRig.ts";

type P2 = readonly [number, number];

const L = 98;
const DRAFT = 5.5;
/** The bowsprit's end: the ship's length over all, which stays what it was. */
const TIP = 111.09552;
/** The main truck: the ship's height, which stays what it was. */
const TRUCK = 44.8;
const FORM: HullForm = { fine: true, length: L, beam: 15.4, depth: 9.8, draft: DRAFT, bow: "clipper", stern: "cruiser", section: "round", entry: 0.3, run: 0.22, rake: 0.07, sheer: [0.8, 1.6], boot: 0, stripe: 0, screws: 1 };
const LIVERY: Record<string, string> = {
  hull: "#1b1d21", bottom: "#aa412e", screw: "#dc4a30", deck: "#a39a8e", seam: "#7a7267", band: "#dcdcd6", white: "#efeee8", black: "#191b1e",
  house: "#e2ad62", cream: "#f0d8a8", spar: "#e4c48a", gold: "#d3a22e", red: "#b3262b", blue: "#27418f", timber: "#8b4a2b", louvre: "#b98235",
  rope: "#26272a", wood: "#6d3a22", yellow: "#ecc62c", ropes: "#b9a784",
};

/** The masts: metres from the stern, the truck's height. */
const MASTS: readonly P2[] = [[81.4, 43.6], [68.3, TRUCK], [51.1, 43.6], [39.2, 42.2], [25.4, 40.2], [12.6, 37.4]];
const FUNNEL = 57;
const FUNNEL_TOP = 23.8;

/** Her figures on the family's spec; the masts, for the height the waterline is measured against. */
export function greatBritainSpec(): ShipSpec {
  const items: Item[] = MASTS.map((s): Item => ({ k: "rod", a: [s[0], 9, 0], b: [s[0], s[1], 0], r: 0.3, mat: "spar", name: "mast" }));
  return { kind: "sail", hull: FORM, livery: LIVERY, items };
}

// --- the lines ----------------------------------------------------------------------------

/** The bulwark's top along the ship, and how far the deck lies under it. */
const RAIL: P2[] = [[0, 12.3], [5, 11.98], [12, 11.6], [22, 11.25], [34, 11], [46, 10.9], [58, 10.98], [68, 11.25], [77, 11.72], [85, 12.35], [91, 12.95], [95, 13.4], [98, 13.75]];
const BULWARK: P2[] = [[0, 0.6], [78, 0.6], [88, 1.05], [98, 1.25]];
/** The stern's and the stem's profiles: height, metres from the stern. */
const STERN: P2[] = [[0, 9.2], [4.7, 9.05], [DRAFT, 4.2], [6.3, 4.05], [7.6, 2.95], [8.9, 1.5], [12.3, 0.2]];
const STEM: P2[] = [[0, 86.4], [0.6, 88.2], [1.6, 89.2], [3.5, 90.3], [6, 91.5], [8.6, 92.9], [10.4, 94.25], [11.6, 95.5], [12.6, 96.8], [13.2, 97.55], [13.75, 98]];
/** Half-breadths by station (0 the stern, 1 the stem) at the rail, the waterline, 1.6 m up and the keel. */
const AT_RAIL: P2[] = [[0, 4.9], [0.05, 5.9], [0.1, 6.6], [0.2, 7.42], [0.3, 7.7], [0.65, 7.7], [0.75, 7.3], [0.82, 6.55], [0.88, 5.35], [0.92, 4.15], [0.96, 2.45], [0.985, 1.12], [1, 0.16]];
const AT_WATER: P2[] = [[0, 0.16], [0.05, 1.7], [0.1, 3.5], [0.2, 6.25], [0.3, 7.4], [0.4, 7.7], [0.6, 7.7], [0.7, 6.9], [0.8, 4.85], [0.9, 2.2], [0.95, 1.05], [1, 0.14]];
const AT_BILGE: P2[] = [[0, 0.12], [0.05, 0.4], [0.1, 1], [0.2, 3.7], [0.3, 6], [0.4, 6.95], [0.56, 6.95], [0.7, 5], [0.8, 2.85], [0.9, 0.95], [1, 0.12]];
const AT_KEEL: P2[] = [[0, 0.12], [0.1, 0.22], [0.3, 2.5], [0.45, 3.7], [0.55, 3.7], [0.7, 2], [0.85, 0.4], [1, 0.12]];
/** Where the side reaches its full breadth: the gallery's knuckle aft, the rail at the flared bow. */
const FULL: P2[] = [[0, 8.6], [0.2, 8.4], [0.4, 6.6], [0.62, 6.8], [0.75, 10], [0.85, 12.4], [1, 13.75]];
const HALF_STERN = 4.9;
/** How far the stern's corners lie ahead of its middle. */
const BULGE = 1.35;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

/** The half-breadth at a station and a height. */
function breadth(s: number, y: number): number {
  const w = lerpTable(AT_WATER, s);
  if (y >= DRAFT) return w + (lerpTable(AT_RAIL, s) - w) * Math.pow(clamp01((y - DRAFT) / (lerpTable(FULL, s) - DRAFT)), s > 0.7 ? 1.12 : Math.min(0.75, 0.55 + s * 1.4));
  const b = lerpTable(AT_BILGE, s);
  if (y >= 1.6) return b + (w - b) * Math.pow((y - 1.6) / (DRAFT - 1.6), 0.72);
  const k = lerpTable(AT_KEEL, s);
  return k + (b - k) * Math.pow(Math.max(0, y) / 1.6, 0.55);
}

/** How far ahead of the stern's profile the surface lies, q of the way (0-1) from its middle to its corner at height y. */
const bulge = (y: number, q: number): number => BULGE * Math.pow(Math.min(1, breadth(0, y) / HALF_STERN), 2) * q * q;
const corner = (y: number): number => lerpTable(STERN, y) + bulge(y, 1);
const along = (s: number, y: number): number => corner(y) + (lerpTable(STEM, y) - corner(y)) * s;
/** The hull's half-breadth u metres from the stern. */
const half = (u: number, y: number): number => breadth(clamp01((u - corner(y)) / (lerpTable(STEM, y) - corner(y))), y);
const rail = (u: number): number => lerpTable(RAIL, u);
const deck = (u: number): number => rail(u) - lerpTable(BULWARK, u);

/** The height d metres under the rail at a station (the rail rises along the ship, the station leans with it). */
function under(s: number, d: number): number {
  let y = rail(s * L) - d;
  for (let k = 0; k < 6; k++) y = rail(along(s, y)) - d;
  return y;
}

// --- drawing helpers ------------------------------------------------------------------------

const at = (u: number, y: number, z: number): Vec3 => [u - L / 2, y, z];

function face(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  m.facets(mat, [a, b, c, a, c, d], n);
}

/** A quad wound outwards as given; corners that fall together leave a triangle or nothing. */
function patch(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3): void {
  const same = (p: Vec3, q: Vec3): boolean => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-4;
  if (!same(a, b) && !same(b, c) && !same(a, c)) m.tri(mat, a, b, c);
  if (!same(a, c) && !same(c, d) && !same(a, d)) m.tri(mat, a, c, d);
}

/** A thin flat strip seen from both sides: a ratline, a lower rail. */
function tape(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, h: number, n: Vec3): void {
  const p = (v: Vec3, d: number): Vec3 => [v[0], v[1] + d, v[2]];
  face(m, mat, p(a, -h), p(b, -h), p(b, h), p(a, h), n);
  face(m, mat, p(a, -h), p(b, -h), p(b, h), p(a, h), [-n[0], -n[1], -n[2]]);
}

/** A thin bar. */
const bar = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n = 3): void => m.rod(mat, a, b, r, n, n > 4);

/** A round limb from a to b, its radius going from ra to rb, closed at its far end (`caps` 2: at both, 0: open). */
function limb(m: MeshBuilder, mat: string, a: Vec3, ra: number, b: Vec3, rb: number, n = 6, caps = 1): void {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const t: Vec3 = [d[0] / len, d[1] / len, d[2] / len];
  const ref: Vec3 = Math.abs(t[2]) > 0.99 ? [1, 0, 0] : [0, 0, 1];
  const dot = ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2];
  const e: Vec3 = [ref[0] - dot * t[0], ref[1] - dot * t[1], ref[2] - dot * t[2]];
  const el = Math.hypot(e[0], e[1], e[2]);
  const f: Vec3 = [e[0] / el, e[1] / el, e[2] / el];
  const g: Vec3 = [t[1] * f[2] - t[2] * f[1], t[2] * f[0] - t[0] * f[2], t[0] * f[1] - t[1] * f[0]];
  const ring = (o: Vec3, r: number): Vec3[] => {
    const out: Vec3[] = [];
    for (let k = 0; k < n; k++) {
      const c = Math.cos((k / n) * Math.PI * 2) * r;
      const s = Math.sin((k / n) * Math.PI * 2) * r;
      out.push([o[0] + c * f[0] + s * g[0], o[1] + c * f[1] + s * g[1], o[2] + c * f[2] + s * g[2]]);
    }
    return out;
  };
  const p = ring(a, ra);
  const q = ring(b, rb);
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    m.quad(mat, p[k]!, p[j]!, q[j]!, q[k]!);
  }
  if (caps === 0) return;
  for (let k = 1; k + 1 < n; k++) {
    m.tri(mat, q[0]!, q[k]!, q[k + 1]!);
    if (caps > 1) m.tri(mat, p[0]!, p[k + 1]!, p[k]!);
  }
}

/** A round body about a point: two rings between its poles along +Y. */
function blob(m: MeshBuilder, mat: string, u: number, y: number, z: number, ru: number, ry: number, rz: number, n = 6): void {
  const p = (k: number, f: number): Vec3 => at(u + Math.cos((k / n) * Math.PI * 2) * ru * f, y, z + Math.sin((k / n) * Math.PI * 2) * rz * f);
  for (let k = 0; k < n; k++) {
    for (const s of [1, -1]) {
      const lift = (v: Vec3, h: number): Vec3 => [v[0], v[1] + s * h * ry, v[2]];
      const a = lift(p(k, 0.96), 0);
      const b = lift(p(k + 1, 0.96), 0);
      const c = lift(p(k + 1, 0.7), 0.7);
      const d = lift(p(k, 0.7), 0.7);
      const mid = ((k + 0.5) / n) * Math.PI * 2;
      const out: Vec3 = [Math.cos(mid), s * 0.6, Math.sin(mid)];
      face(m, mat, a, b, c, d, out);
      m.facets(mat, [d, c, at(u, y + s * ry, z)], out);
    }
  }
}

/** An upright drum. */
function drum(m: MeshBuilder, mat: string, u: number, z: number, y0: number, y1: number, r0: number, r1: number, n = 10, top = true): void {
  const c = (k: number, r: number, y: number): Vec3 => at(u + Math.cos((k / n) * Math.PI * 2) * r, y, z + Math.sin((k / n) * Math.PI * 2) * r);
  for (let k = 0; k < n; k++) {
    const mid = ((k + 0.5) / n) * Math.PI * 2;
    face(m, mat, c(k, r0, y0), c(k + 1, r0, y0), c(k + 1, r1, y1), c(k, r1, y1), [Math.cos(mid), 0.01, Math.sin(mid)]);
    if (top) m.facets(mat, [at(u, y1, z), c(k, r1, y1), c(k + 1, r1, y1)], [0, 1, 0]);
  }
}

/** The four sides of a box, its top and foot hidden. */
function walls(m: MeshBuilder, mat: string, u0: number, u1: number, z0: number, z1: number, y0: number, y1: number): void {
  face(m, mat, at(u0, y0, z0), at(u0, y0, z1), at(u0, y1, z1), at(u0, y1, z0), [-1, 0, 0]);
  face(m, mat, at(u1, y0, z0), at(u1, y0, z1), at(u1, y1, z1), at(u1, y1, z0), [1, 0, 0]);
  face(m, mat, at(u0, y0, z0), at(u1, y0, z0), at(u1, y1, z0), at(u0, y1, z0), [0, 0, -1]);
  face(m, mat, at(u0, y0, z1), at(u1, y0, z1), at(u1, y1, z1), at(u0, y1, z1), [0, 0, 1]);
}

/** A box between two u, two z and two heights. */
const block = (m: MeshBuilder, mat: string, u0: number, u1: number, z0: number, z1: number, y0: number, y1: number): void => m.box(mat, (u0 + u1) / 2 - L / 2, (z0 + z1) / 2, u1 - u0, z1 - z0, y0, y1);

/** A gilded or painted ribbon through points on a surface: `on` lays (a, b) on it, its width going from w0 to w1. */
function ribbon(m: MeshBuilder, mat: string, on: (a: number, b: number) => Vec3, pts: readonly P2[], w0: number, w1: number, n: Vec3): void {
  const out: Vec3[] = [];
  const last = pts.length - 1;
  const edge = (k: number, s: number): Vec3 => {
    const p = pts[Math.max(0, k - 1)]!;
    const q = pts[Math.min(last, k + 1)]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const w = (w0 + ((w1 - w0) * k) / last) / 2;
    return on(pts[k]![0] - (s * w * (q[1] - p[1])) / l, pts[k]![1] + (s * w * (q[0] - p[0])) / l);
  };
  for (let k = 0; k < last; k++) out.push(edge(k, -1), edge(k + 1, -1), edge(k + 1, 1), edge(k, -1), edge(k + 1, 1), edge(k, 1));
  m.facets(mat, out, n);
}

/** A flat shape on a surface, fanned from its middle. */
function shape(m: MeshBuilder, mat: string, on: (a: number, b: number) => Vec3, pts: readonly P2[], n: Vec3): void {
  let a = 0;
  let b = 0;
  for (const p of pts) {
    a += p[0] / pts.length;
    b += p[1] / pts.length;
  }
  const out: Vec3[] = [];
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k]!;
    const q = pts[(k + 1) % pts.length]!;
    out.push(on(a, b), on(p[0], p[1]), on(q[0], q[1]));
  }
  m.facets(mat, out, n);
}

function oval(a: number, b: number, ra: number, rb: number, n = 10): P2[] {
  const out: P2[] = [];
  for (let k = 0; k < n; k++) out.push([a + Math.cos((k / n) * Math.PI * 2) * ra, b + Math.sin((k / n) * Math.PI * 2) * rb]);
  return out;
}

/** A volute: from angle a0 it winds `turn` times round (a, b), closing in from r. */
function curl(a: number, b: number, r: number, a0: number, turn: number): P2[] {
  const out: P2[] = [];
  for (let k = 0; k <= 7; k++) {
    const t = k / 7;
    out.push([a + Math.cos(a0 + turn * t * 5.6) * r * (1 - 0.75 * t), b + Math.sin(a0 + turn * t * 5.6) * r * (1 - 0.75 * t)]);
  }
  return out;
}

// --- the hull -------------------------------------------------------------------------------

const STATIONS: readonly number[] = [0, 0.02, 0.05, 0.085, 0.125, 0.17, 0.22, 0.28, 0.35, 0.45, 0.55, 0.64, 0.71, 0.77, 0.82, 0.86, 0.895, 0.925, 0.95, 0.97, 0.985, 1];
/** The painted band under the rail: its foot and its head. */
const BAND_LO = 3.4;
const BAND_HI = 1.95;

/** A station's heights from the keel to the rail: the waterline and the band's edges are real edges of the plating. */
function heights(s: number): number[] {
  const lo = under(s, BAND_LO);
  return [0, 0.5, 1.6, 3.8, DRAFT, DRAFT + (lo - DRAFT) * 0.35, DRAFT + (lo - DRAFT) * 0.7, lo, under(s, BAND_HI), under(s, 0)];
}

function drawHull(m: MeshBuilder): void {
  const rows = STATIONS.map((s) => heights(s));
  const n = rows[0]!.length;
  const mat = (j: number): string => (j < 4 ? "bottom" : "hull");
  const p = (i: number, j: number, side: number): Vec3 => {
    const y = rows[i]![j]!;
    return at(along(STATIONS[i]!, y), y, side * breadth(STATIONS[i]!, y));
  };
  m.scope("hull", () => {
    for (let j = 0; j + 1 < n; j++) {
      for (let i = 0; i + 1 < STATIONS.length; i++) {
        patch(m, mat(j), p(i, j, 1), p(i + 1, j, 1), p(i + 1, j + 1, 1), p(i, j + 1, 1));
        patch(m, mat(j), p(i + 1, j, -1), p(i, j, -1), p(i, j + 1, -1), p(i + 1, j + 1, -1));
      }
      const e = STATIONS.length - 1;
      face(m, mat(j), p(e, j, -1), p(e, j, 1), p(e, j + 1, 1), p(e, j + 1, -1), [1, 0, 0]);
    }
    for (let i = 0; i + 1 < STATIONS.length; i++) face(m, "bottom", p(i, 0, -1), p(i + 1, 0, -1), p(i + 1, 0, 1), p(i, 0, 1), [0, -1, 0]);
  });
  // the stern: bulging aft between its corners, from the deadwood over the screw's aperture to the gallery
  m.scope("stern", () => {
    const steps = 8;
    const t = (k: number, j: number): Vec3 => {
      const y = rows[0]![j]!;
      const q = (k / steps) * 2 - 1;
      return at(lerpTable(STERN, y) + bulge(y, q), y, q * breadth(0, y));
    };
    for (let j = 0; j + 1 < n; j++) for (let k = 0; k < steps; k++) patch(m, mat(j), t(k, j), t(k + 1, j), t(k + 1, j + 1), t(k, j + 1));
  });
  m.scope("rudder", () => {
    // a plate with rounded corners hung on the post, on the keel's shoe
    const out: Vec3[] = [];
    for (const q of [[3.55, 0.75], [3.75, 0.45], [5.45, 0.35], [5.45, 5.05], [3.9, 5.05], [3.6, 4.6]] as const) out.push(at(q[0], q[1], 0.17));
    m.slab("screw", out, [0, 0, -0.34]);
    m.rod("bottom", at(5.05, 0.2, 0), at(5.05, 5.7, 0), 0.24, 8, true);
    block(m, "bottom", 3.9, 9.3, -0.3, 0.3, 0, 0.26);
  });
  m.scope("propeller", () => {
    const u = 7.3;
    const y = 2.62;
    m.rod("screw", at(6.7, y, 0), at(9.2, y, 0), 0.42, 10, true);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const q = (r: number, w: number, d: number): Vec3 => at(u + d, y + Math.sin(a) * r + Math.cos(a) * w, Math.cos(a) * r - Math.sin(a) * w);
      m.slab("screw", [q(0.3, -0.17, 0.08), q(1.45, -0.3, 0.12), q(1.45, 0.3, -0.12), q(0.3, 0.17, -0.08)], [0.1, 0, 0]);
      m.slab("screw", [q(1.38, -0.4, 0.14), q(2.2, -0.76, 0.3), q(2.24, 0.76, -0.3), q(1.38, 0.4, -0.14)], [0.09, 0, 0]);
    }
  });
}

/** The rail's line on the starboard side, from the stern's middle round the corner to the stem: where it stands and its outward normal in plan. */
interface EdgePoint { u: number; y: number; z: number; nu: number; nz: number }

function railLine(): EdgePoint[] {
  const pts: Vec3[] = [];
  const y0 = under(0, 0);
  for (let k = 0; k < 5; k++) pts.push([lerpTable(STERN, y0) + bulge(y0, k / 5), y0, (HALF_STERN * k) / 5]);
  for (const s of STATIONS) {
    const y = under(s, 0);
    pts.push([along(s, y), y, breadth(s, y)]);
  }
  return pts.map((p, k): EdgePoint => {
    const a = pts[Math.max(0, k - 1)]!;
    const b = pts[Math.min(pts.length - 1, k + 1)]!;
    const du = b[0] - a[0];
    const dz = b[2] - a[2];
    const l = Math.hypot(du, dz);
    return k === 0 ? { u: p[0], y: p[1], z: p[2], nu: -1, nz: 0 } : { u: p[0], y: p[1], z: p[2], nu: -dz / l, nz: du / l };
  });
}

/** A point off the rail's line: `out` metres outwards, never across the centre line, `dy` over the rail. */
const off = (p: EdgePoint, out: number, dy: number, side: number): Vec3 => {
  // forward the stem falls back under the rail: what stands inside the plating keeps behind it
  const u = p.u + p.nu * out;
  return at(p.u > 90 && dy < -0.3 ? Math.min(u, lerpTable(STEM, p.y + dy) - 0.35) : u, p.y + dy, side * Math.max(0, p.z + p.nz * out));
};

function drawDeck(m: MeshBuilder, line: readonly EdgePoint[]): void {
  const drop = (p: EdgePoint): number => -lerpTable(BULWARK, p.u);
  const IN = -0.52;
  m.scope("deck", () => {
    for (let k = 0; k + 1 < line.length; k++) {
      const a = line[k]!;
      const b = line[k + 1]!;
      face(m, "deck", off(a, IN + 0.02, drop(a), -1), off(b, IN + 0.02, drop(b), -1), off(b, IN + 0.02, drop(b), 1), off(a, IN + 0.02, drop(a), 1), [0, 1, 0]);
    }
    // the seams between the planks
    const inner = line.slice(5).map((p) => off(p, IN, drop(p), 1));
    for (let j = -6; j <= 6; j++) {
      const z = j * 1.12;
      const pts: Vec3[] = [];
      for (let k = 0; k + 1 < inner.length; k++) {
        const a = inner[k]!;
        const b = inner[k + 1]!;
        if (Math.min(a[2], b[2]) < Math.abs(z) + 0.05) continue;
        pts.push([a[0], a[1] + 0.015, z - 0.025], [b[0], b[1] + 0.015, z - 0.025], [b[0], b[1] + 0.015, z + 0.025], [a[0], a[1] + 0.015, z - 0.025], [b[0], b[1] + 0.015, z + 0.025], [a[0], a[1] + 0.015, z + 0.025]);
      }
      m.facets("seam", pts, [0, 1, 0]);
    }
  });
  m.scope("bulwark", () => {
    for (const side of [1, -1]) {
      for (let k = 0; k + 1 < line.length; k++) {
        const a = line[k]!;
        const b = line[k + 1]!;
        const n: Vec3 = [a.nu + b.nu, 0, side * (a.nz + b.nz)];
        face(m, "cream", off(a, IN, drop(a) - 0.02, side), off(b, IN, drop(b) - 0.02, side), off(b, IN, 0.03, side), off(a, IN, 0.03, side), [-n[0], 0, -n[2]]);
        face(m, "cream", off(a, IN, 0.03, side), off(b, IN, 0.03, side), off(b, 0.02, 0.03, side), off(a, 0.02, 0.03, side), [0, 1, 0]);
        // the black moulding under the cap
        face(m, "black", off(a, 0.02, 0.03, side), off(b, 0.02, 0.03, side), off(b, 0.09, 0.02, side), off(a, 0.09, 0.02, side), [0, 1, 0]);
        face(m, "black", off(a, 0.09, -0.17, side), off(b, 0.09, -0.17, side), off(b, 0.09, 0.02, side), off(a, 0.09, 0.02, side), n);
      }
    }
  });
}

/** The iron railing on the bulwark, round the stern and along both sides to the forecastle. */
function drawRailing(m: MeshBuilder, line: readonly EdgePoint[]): void {
  const at1 = (u: number): EdgePoint => {
    for (let k = 5; k + 1 < line.length; k++) {
      const a = line[k]!;
      const b = line[k + 1]!;
      if (u <= b.u) {
        const t = clamp01((u - a.u) / (b.u - a.u));
        return { u: a.u + (b.u - a.u) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, nu: a.nu, nz: a.nz };
      }
    }
    return line[line.length - 1]!;
  };
  const posts: EdgePoint[] = [line[0]!, line[2]!, line[4]!];
  for (let k = 0; k <= 22; k++) posts.push(at1(1.9 + k * 3.76));
  m.scope("railing", () => {
    for (const side of [1, -1]) {
      posts.forEach((p, k) => {
        if (k > 0 || side > 0) bar(m, "black", off(p, -0.22, 0.02, side), off(p, -0.22, 1.12, side), 0.035);
        if (k === 0) return;
        const q = posts[k - 1]!;
        for (const h of [0.36, 0.72]) tape(m, "black", off(q, -0.22, h, side), off(p, -0.22, h, side), 0.022, [p.nu, 0, side * p.nz]);
        bar(m, "black", off(q, -0.22, 1.08, side), off(p, -0.22, 1.08, side), 0.034);
      });
    }
  });
}

// --- the paint and the gilding ----------------------------------------------------------------

/** A point on the ship's side, d metres under the rail, `o` proud of the plating. */
const onSide = (side: number, o: number) => (u: number, d: number): Vec3 => {
  const y = rail(u) - d;
  return at(u, y, side * (half(u, y) + o));
};

function drawBand(m: MeshBuilder): void {
  m.scope("painted band", () => {
    for (const side of [1, -1]) {
      const on = onSide(side, 0.05);
      const strip = (mat: string, u0: number, u1: number, d0: number, d1: number, step: number): void => {
        const pts: Vec3[] = [];
        const n = Math.max(1, Math.round((u1 - u0) / step));
        for (let k = 0; k < n; k++) {
          const a = u0 + ((u1 - u0) * k) / n;
          const b = u0 + ((u1 - u0) * (k + 1)) / n;
          pts.push(on(a, d1), on(b, d1), on(b, d0), on(a, d1), on(b, d0), on(a, d0));
        }
        m.facets(mat, pts, [0, 0, side]);
      };
      // the mouldings over and under it run on to the stem
      strip("white", 2.6, 95.2, 1.95, 2.13, 3);
      strip("white", 2.6, 93.9, 3.22, 3.42, 3);
      // white panels, the black hull between them for the ports
      for (let k = 0; k < 21; k++) strip("band", 3.6 + k * 4, 6.66 + k * 4, 2.22, 3.13, 1.6);
    }
  });
}

/** The trailboard with its scrolls and emblems, the lion (starboard) and the unicorn (port), the motto's ribbon and the arms on the stem. */
function drawBow(m: MeshBuilder): void {
  for (const side of [1, -1]) {
    const n: Vec3 = [0.35, 0, side];
    m.scope(side > 0 ? "starboard trailboard" : "port trailboard", () => {
      const on = onSide(side, 0.09);
      const gilt = onSide(side, 0.13);
      const head: P2[] = [[87.5, 2.35], [87.95, 1.9], [88.7, 1.95], [89.4, 1.7], [90, 1.66], [90.7, 1.86], [91.4, 1.72], [92.1, 1.74]];
      const foot: P2[] = [[87.5, 3.02], [87.95, 3.5], [88.7, 3.42], [89.4, 3.62], [90, 3.6], [90.7, 3.36], [91.4, 3.42], [92.1, 3.3]];
      const board: Vec3[] = [];
      for (let k = 0; k + 1 < head.length; k++) {
        const a = head[k]!;
        const b = head[k + 1]!;
        const c = foot[k + 1]!;
        const d = foot[k]!;
        const am = on(a[0], (a[1] + d[1]) / 2);
        const bm = on(b[0], (b[1] + c[1]) / 2);
        board.push(on(d[0], d[1]), on(c[0], c[1]), bm, on(d[0], d[1]), bm, am, am, bm, on(b[0], b[1]), am, on(b[0], b[1]), on(a[0], a[1]));
      }
      m.facets("band", board, n);
      ribbon(m, "gold", gilt, head, 0.14, 0.16, n);
      ribbon(m, "gold", gilt, foot, 0.14, 0.16, n);
      ribbon(m, "gold", gilt, [[87.5, 2.35], [87.3, 2.68], [87.5, 3.02]], 0.14, 0.14, n);
      ribbon(m, "gold", gilt, [[92.1, 1.74], [91.85, 2.15], [91.85, 2.85], [92.1, 3.3]], 0.1, 0.1, n);
      const roll = onSide(side, 0.16);
      for (const c of [[92.1, 1.72, 0.24], [90, 1.5, 0.22], [88, 3.4, 0.24], [90, 3.66, 0.2], [92.1, 3.36, 0.22]] as const) ribbon(m, "gold", roll, curl(c[0], c[1], c[2], 1.2, 1), 0.1, 0.05, n);
      // the emblems: a caduceus, a square, a winged staff, a wheel and a sheaf
      ribbon(m, "gold", gilt, [[88.3, 2.3], [88.5, 3.15]], 0.07, 0.07, n);
      ribbon(m, "gold", gilt, [[88.15, 2.5], [88.55, 2.62], [88.25, 2.8], [88.6, 2.98]], 0.07, 0.06, n);
      ribbon(m, "gold", gilt, [[89.05, 2.55], [89.35, 2.95], [89.75, 2.2]], 0.11, 0.11, n);
      shape(m, "gold", gilt, [[90.2, 2.4], [90.45, 2.5], [90.62, 2.4], [90.8, 2.5], [91.05, 2.32], [90.75, 2.66], [90.62, 3], [90.5, 2.66]], n);
      ribbon(m, "gold", gilt, oval(91.22, 2.72, 0.17, 0.2, 8).concat([[91.39, 2.72]]), 0.07, 0.07, n);
      shape(m, "gold", gilt, [[91.55, 2.2], [91.78, 2.2], [91.7, 2.6], [91.8, 2.98], [91.52, 2.98], [91.62, 2.6]], n);
    });
    m.scope("motto ribbon", () => {
      const pts: P2[] = [[92.2, 3.42], [92.55, 3.12], [93, 3.06], [93.5, 3.05], [94, 2.92], [94.35, 2.7], [94.7, 2.38]];
      ribbon(m, "gold", onSide(side, 0.1), pts, 0.42, 0.46, n);
      ribbon(m, "band", onSide(side, 0.14), pts, 0.28, 0.32, n);
      ribbon(m, "gold", onSide(side, 0.17), curl(94.76, 2.24, 0.22, 2.4, -1), 0.13, 0.06, n);
      ribbon(m, "gold", onSide(side, 0.17), curl(92.15, 3.5, 0.18, 2.4, 1), 0.1, 0.06, n);
      // the scrollwork between the beast and the ribbon
      ribbon(m, "gold", onSide(side, 0.12), [[93.1, 2.86], [93.35, 2.62], [93.7, 2.62], [94, 2.4], [94.2, 2.05], [94.6, 1.85]], 0.16, 0.08, n);
      ribbon(m, "gold", onSide(side, 0.13), curl(94.55, 2.05, 0.24, 0.6, 1), 0.12, 0.06, n);
      ribbon(m, "gold", onSide(side, 0.13), curl(93.5, 2.42, 0.2, 3.6, -1), 0.1, 0.05, n);
    });
    drawBeast(m, side);
  }
  // the royal arms on the stem: the shield in its garter, the crown and its little lion over them
  m.scope("royal arms", () => {
    const u = 97.0;
    const y = 12.3;
    limb(m, "gold", at(95.4, 11.35, 0), 0.14, at(97, 12.3, 0), 0.36, 7);
    for (const side of [1, -1]) {
      // each half turned 35 degrees off the keel line
      const c = 0.82;
      const s = 0.57;
      const on = (o: number) => (a: number, b: number): Vec3 => at(u + a * c + o * s, y + b + a * 0.1, side * (0.42 - a * s + o * c));
      const n: Vec3 = [s, 0, side * c];
      const ring = (ra: number, rb: number): P2[] => oval(0.12, 0, ra, rb, 12);
      const back: Vec3[] = [];
      const rim = ring(0.72, 1.1);
      for (let k = 0; k < rim.length; k++) {
        const a = rim[k]!;
        const b = rim[(k + 1) % rim.length]!;
        const p = on(0)(a[0], a[1]);
        const q = on(0)(b[0], b[1]);
        const mid: Vec3 = [((a[0] + b[0]) / 2 - 0.12) * c, (a[1] + b[1]) / 2, -side * ((a[0] + b[0]) / 2 - 0.12) * s];
        face(m, "gold", on(-0.16)(a[0], a[1]), on(-0.16)(b[0], b[1]), q, p, mid);
        back.push(on(-0.16)(0.12, 0), on(-0.16)(a[0], a[1]), on(-0.16)(b[0], b[1]));
      }
      m.facets("gold", back, [-n[0], 0, -n[2]]);
      shape(m, "gold", on(0), rim, n);
      shape(m, "blue", on(0.02), ring(0.65, 1.02), n);
      shape(m, "gold", on(0.04), ring(0.48, 0.79), n);
      // the quarters: red over blue aft, blue-white over red forward
      const quarter = (mat: string, a0: number, a1: number): void => {
        const pts: P2[] = [[0.12, 0]];
        for (let k = 0; k <= 3; k++) pts.push([0.12 + Math.cos(a0 + ((a1 - a0) * k) / 3) * 0.43, Math.sin(a0 + ((a1 - a0) * k) / 3) * 0.73]);
        const out: Vec3[] = [];
        for (let k = 1; k + 1 < pts.length; k++) out.push(on(0.06)(pts[0]![0], pts[0]![1]), on(0.06)(pts[k]![0], pts[k]![1]), on(0.06)(pts[k + 1]![0], pts[k + 1]![1]));
        m.facets(mat, out, n);
      };
      quarter("band", 0.06, Math.PI / 2 - 0.04);
      quarter("red", Math.PI / 2 + 0.04, Math.PI - 0.06);
      quarter("blue", Math.PI + 0.06, Math.PI * 1.5 - 0.04);
      quarter("red", Math.PI * 1.5 + 0.04, Math.PI * 2 - 0.06);
    }
    limb(m, "gold", at(97.7, 12.85, 0), 0.16, at(98.0, 13.1, 0), 0.2, 6);
    // the crown: a red cap in a gold circlet, the lion standing on it
    drum(m, "gold", 98.0, 0, 13.08, 13.30, 0.3, 0.36, 8);
    drum(m, "red", 98.0, 0, 13.30, 13.58, 0.28, 0.3, 8);
    for (let k = 0; k < 4; k++) bar(m, "gold", at(98.0 + Math.cos((k * Math.PI) / 2) * 0.36, 13.28, Math.sin((k * Math.PI) / 2) * 0.36), at(98.0, 13.78, 0), 0.06, 4);
    limb(m, "gold", at(97.8, 13.82, 0), 0.13, at(98.2, 13.98, 0), 0.15, 6);
    blob(m, "gold", 98.31, 14.19, 0, 0.17, 0.2, 0.16);
    for (const q of [[97.8, 0.08], [97.8, -0.08], [98.2, 0.08], [98.2, -0.08]] as const) bar(m, "gold", at(q[0], 13.61, q[1]), at(q[0], 13.91, q[1]), 0.05, 4);
    limb(m, "gold", at(97.7, 13.86, 0), 0.05, at(97.5, 14.18, 0), 0.04, 4);
  });
}

/** The supporter climbing to the arms on its side of the bow, about 2.7 m from its heel to its crown: carved in the round. */
function drawBeast(m: MeshBuilder, side: number): void {
  const lion = side > 0;
  m.scope(lion ? "lion" : "unicorn", () => {
    // (u, metres under the rail, metres proud of the plating)
    const p = (u: number, y: number, o: number): Vec3 => {
      const h = Math.min(y, rail(u) - 0.05);
      return at(u, y, side * (half(u, h) + o));
    };
    const part = (a: Vec3, ra: number, b: Vec3, rb: number, n = 6): void => limb(m, "gold", a, ra, b, rb, n);
    // the haunch, the body and the chest
    part(p(93.55, 10.72, 0.32), 0.36, p(94.25, 11.35, 0.42), 0.36, 8);
    part(p(94.25, 11.35, 0.42), 0.36, p(94.98, 11.98, 0.48), 0.5, 8);
    // the hind legs: one stretched down to the ribbon, one drawn up
    part(p(93.55, 10.85, 0.36), 0.3, p(93.2, 10.25, 0.32), 0.17);
    part(p(93.2, 10.3, 0.32), 0.17, p(93.02, 9.74, 0.26), 0.11);
    part(p(93.02, 9.76, 0.25), 0.1, p(93.4, 9.76, 0.27), 0.08);
    part(p(93.75, 10.85, 0.46), 0.28, p(94.3, 11, 0.5), 0.17);
    part(p(94.3, 11.05, 0.5), 0.16, p(94.08, 10.6, 0.44), 0.1);
    part(p(94.05, 10.58, 0.44), 0.1, p(94.42, 10.64, 0.46), 0.08);
    // the forelegs on the shield
    part(p(95.05, 12.05, 0.54), 0.28, p(96.6, 12.85, 0.5), 0.12);
    part(p(94.95, 11.8, 0.64), 0.28, p(95.5, 11.62, 0.6), 0.17);
    part(p(95.45, 11.62, 0.6), 0.17, p(96.55, 12.05, 0.5), 0.1);
    // the tail in its curl
    const tail: Vec3[] = lion
      ? [p(93.35, 10.75, 0.2), p(92.95, 10.75, 0.2), p(92.75, 11.05, 0.2), p(92.95, 11.35, 0.2), p(93.4, 11.45, 0.2), p(93.5, 11.8, 0.2), p(93.2, 11.98, 0.2)]
      : [p(93.35, 10.8, 0.2), p(92.95, 11, 0.2), p(92.85, 11.4, 0.2), p(93.15, 11.7, 0.2), p(93.1, 12.05, 0.2), p(92.8, 12.2, 0.2)];
    for (let k = 0; k + 1 < tail.length; k++) part(tail[k]!, 0.09, tail[k + 1]!, k + 2 === tail.length ? 0.15 : 0.09, 5);
    if (lion) {
      const mane = p(94.95, 12.35, 0.5);
      blob(m, "gold", mane[0] + L / 2, mane[1], mane[2], 0.54, 0.62, 0.48, 8);
      const head = p(94.98, 12.8, 0.62);
      blob(m, "gold", head[0] + L / 2, head[1], head[2], 0.32, 0.32, 0.3, 8);
      part(p(94.9, 12.76, 0.8), 0.18, p(94.8, 12.72, 1.06), 0.14);
      // the open red mouth
      const jaw = p(94.82, 12.61, 1.06);
      m.box("red", jaw[0], jaw[2], 0.16, 0.12, jaw[1] - 0.1, jaw[1] + 0.03);
    } else {
      part(p(94.85, 12.1, 0.5), 0.35, p(94.95, 12.98, 0.54), 0.2, 8);
      part(p(94.88, 13.02, 0.56), 0.22, p(95.4, 12.8, 0.66), 0.12);
      part(p(95.05, 13.08, 0.52), 0.06, p(95.3, 13.75, 0.56), 0.02, 5);
      for (let k = 0; k < 4; k++) part(p(94.68 - k * 0.02, 12.95 - k * 0.26, 0.5), 0.1, p(94.48 - k * 0.02, 12.82 - k * 0.26, 0.5), 0.05, 4);
    }
  });
}

/** The hawse pipes: two iron-rimmed mouths each side of the stem. */
function drawHawse(m: MeshBuilder): void {
  m.scope("hawse pipes", () => {
    for (const side of [1, -1]) {
      for (const c of [[91.2, 8.35, 0.48, 0.4], [90.9, 6.5, 0.44, 0.32]] as const) {
        const q = (a: number, r: number, o: number): Vec3 => {
          const u = c[0] + Math.cos(a) * c[2] * r;
          const y = c[1] + Math.sin(a) * c[3] * r;
          return at(u, y, side * (half(u, y) + o));
        };
        const n = 8;
        const rim: Vec3[] = [];
        const hole: Vec3[] = [];
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2;
          const b = ((k + 1) / n) * Math.PI * 2;
          const mid: Vec3 = [Math.cos((a + b) / 2), Math.sin((a + b) / 2), side * 0.4];
          face(m, "rope", q(a, 1.3, 0), q(b, 1.3, 0), q(b, 1.05, 0.2), q(a, 1.05, 0.2), mid);
          rim.push(q(a, 1.05, 0.2), q(b, 1.05, 0.2), q(b, 0.8, 0.14), q(a, 1.05, 0.2), q(b, 0.8, 0.14), q(a, 0.8, 0.14));
          hole.push(q(0, 0, 0.1), q(a, 0.8, 0.14), q(b, 0.8, 0.14));
        }
        m.facets("rope", rim, [0, 0, side]);
        m.facets("black", hole, [0, 0, side]);
      }
    }
  });
}

/** The gilded stern: ten windows in timber frames, the city's arms between two unicorns, branches, drops and the cable mouldings. */
function drawGallery(m: MeshBuilder): void {
  // (z, metres under the rail) on the bulging stern, `o` proud of it
  const top = under(0, 0);
  const on = (o: number) => (z: number, d: number): Vec3 => {
    const y = top - d;
    const q = z / breadth(0, y);
    return at(lerpTable(STERN, y) + bulge(y, q) - o, y - o * 0.3, z);
  };
  const aft: Vec3 = [-1, -0.2, 0];
  const cable = (pts: readonly P2[], r: number): void => {
    for (let k = 0; k + 1 < pts.length; k++) m.rod("gold", on(0.03)(pts[k]![0], pts[k]![1]), on(0.03)(pts[k + 1]![0], pts[k + 1]![1]), r, 4, k === 0 || k + 2 === pts.length);
  };
  const arc = (z0: number, z1: number, d: (z: number) => number, n: number): P2[] => {
    const out: P2[] = [];
    for (let k = 0; k <= n; k++) out.push([z0 + ((z1 - z0) * k) / n, d(z0 + ((z1 - z0) * k) / n)]);
    return out;
  };
  m.scope("stern gallery", () => {
    for (const s of [1, -1]) {
      for (const w of [[0.6, 1.08, 1.18], [1.82, 0.76, 1.12], [2.64, 0.74, 1.1], [3.6, 0.6, 1.04], [4.27, 0.58, 1]] as const) {
        const z = s * w[0];
        const hw = w[1] / 2;
        const d0 = 1.86;
        const d1 = d0 + w[2];
        // the timber frame, moulded in two steps, the panes and their bars
        const frame = (mat: string, e: number, o: number): void => face(m, mat, on(o)(z - hw - e, d1 + e), on(o)(z + hw + e, d1 + e), on(o)(z + hw + e, d0 - e), on(o)(z - hw - e, d0 - e), aft);
        frame("timber", 0.05, 0.07);
        const rim: P2[] = [[z - hw - 0.05, d0 - 0.05], [z + hw + 0.05, d0 - 0.05], [z + hw + 0.05, d1 + 0.05], [z - hw - 0.05, d1 + 0.05]];
        for (let k = 0; k < 4; k++) {
          const a = rim[k]!;
          const b = rim[(k + 1) % 4]!;
          m.rod("timber", on(0.07)(a[0], a[1]), on(0.07)(b[0], b[1]), 0.06, 3, false);
        }
        const g = hw - 0.09;
        for (let c = 0; c < 3; c++) {
          for (let r = 0; r < 2; r++) {
            const za = z - g + (c * 2 * g) / 3 + 0.015;
            const zb = z - g + ((c + 1) * 2 * g) / 3 - 0.015;
            const da = d0 + 0.09 + (r * (w[2] - 0.18)) / 2 + 0.015;
            const db = d0 + 0.09 + ((r + 1) * (w[2] - 0.18)) / 2 - 0.015;
            face(m, "glass", on(0.1)(za, db), on(0.1)(zb, db), on(0.1)(zb, da), on(0.1)(za, da), aft);
          }
        }
      }
      // the carved drops between the pairs
      for (const z of [1.24, 3.14]) {
        for (let k = 0; k < 4; k++) shape(m, "gold", on(0.08 + (k % 2) * 0.02), oval(s * z + (k % 2 ? 0.03 : -0.03), 2.02 + k * 0.24, 0.13 - k * 0.018, 0.16, 6), aft);
      }
      // the branch: a stem with its leaves
      const stem: P2[] = [[s * 2.1, 1.42], [s * 2.6, 1.3], [s * 3.2, 1.24], [s * 3.8, 1.3], [s * 4.35, 1.5]];
      ribbon(m, "gold", on(0.07), stem, 0.05, 0.05, aft);
      for (let k = 0; k < 6; k++) {
        const z = 2.55 + k * 0.32;
        ribbon(m, "gold", on(0.08), [[s * z, 1.3], [s * (z + 0.08), 1.02 + k * 0.03], [s * (z + 0.3), 0.72 + k * 0.07]], 0.2, 0.03, aft);
        ribbon(m, "gold", on(0.09), [[s * z, 1.3], [s * (z + 0.2), 1.44 + k * 0.02], [s * (z + 0.42), 1.5 + k * 0.035]], 0.15, 0.03, aft);
      }
      // the unicorn sitting up to the shield
      const b = (z: number, d: number, o: number): Vec3 => on(o)(s * z, d);
      limb(m, "gold", b(1.72, 1.4, 0.1), 0.24, b(1.5, 0.92, 0.14), 0.19, 7);
      limb(m, "gold", b(1.5, 0.95, 0.14), 0.2, b(1.42, 0.48, 0.16), 0.11, 6);
      limb(m, "gold", b(1.45, 0.45, 0.17), 0.12, b(1.2, 0.58, 0.18), 0.07, 6);
      limb(m, "gold", b(1.38, 0.4, 0.17), 0.04, b(1.2, 0.18, 0.18), 0.015, 4);
      limb(m, "gold", b(1.42, 0.95, 0.18), 0.09, b(1.08, 0.8, 0.18), 0.05, 5);
      limb(m, "gold", b(1.45, 1.05, 0.2), 0.09, b(1.12, 1.1, 0.18), 0.05, 5);
      limb(m, "gold", b(1.7, 1.45, 0.16), 0.14, b(1.32, 1.52, 0.16), 0.07, 5);
      const tail: Vec3[] = [b(1.9, 1.5, 0.08), b(2.14, 1.3, 0.08), b(2.0, 0.95, 0.08), b(1.96, 0.62, 0.08)];
      for (let k = 0; k + 1 < tail.length; k++) limb(m, "gold", tail[k]!, 0.05, tail[k + 1]!, k === 2 ? 0.08 : 0.05, 5);
    }
    // the shield with its relief, the crest on the rail over a wreath of red and blue
    const arms: P2[] = [[-1.02, 0.45], [-0.75, 0.42], [-0.55, 0.26], [0.55, 0.26], [0.75, 0.42], [1.02, 0.45], [0.92, 0.95], [1, 1.3], [0.62, 1.6], [0, 1.74], [-0.62, 1.6], [-1, 1.3], [-0.92, 0.95]];
    shape(m, "gold", on(0.16), arms, aft);
    for (let k = 0; k < arms.length; k++) {
      const a = arms[k]!;
      const b = arms[(k + 1) % arms.length]!;
      m.rod("gold", on(0.12)(a[0], a[1]), on(0.12)(b[0], b[1]), 0.085, 4, false);
    }
    // the ship and the castle on it, in relief
    ribbon(m, "gold", on(0.2), [[-0.72, 1.12], [-0.55, 1.24], [0.05, 1.24], [0.2, 1.1]], 0.12, 0.12, aft);
    for (const z of [-0.5, -0.24, 0.02]) ribbon(m, "gold", on(0.22), [[z, 1.1], [z + 0.04, 0.85], [z, 0.58]], 0.24, 0.13, aft);
    m.slab("gold", [on(0.24)(0.3, 1.25), on(0.24)(0.78, 1.25), on(0.24)(0.78, 0.68), on(0.24)(0.3, 0.68)], [0.08, 0, 0]);
    for (const z of [0.36, 0.72]) m.slab("gold", [on(0.27)(z - 0.09, 1.25), on(0.27)(z + 0.09, 1.25), on(0.27)(z + 0.09, 0.54), on(0.27)(z - 0.09, 0.54)], [0.1, 0, 0]);
    for (let k = 0; k < 6; k++) m.rod(k % 2 ? "blue" : "red", on(0.15)(-0.42 + k * 0.14, 0.17), on(0.15)(-0.28 + k * 0.14, 0.17), 0.085, 5, k === 0 || k === 5);
    blob(m, "gold", 0.96 * 0.17, top + 0.24, 0, 0.17, 0.34, 0.46, 8);
    // the cable mouldings: under the rail, over the windows, along the knuckle and down the corners
    const e = HALF_STERN - 0.1;
    cable(arc(-e, -0.62, (z) => 0.3 + 0.3 * Math.pow(Math.abs(z) / e, 8), 6), 0.055);
    cable(arc(0.62, e, (z) => 0.3 + 0.3 * Math.pow(Math.abs(z) / e, 8), 6), 0.055);
    cable(arc(-e, -0.45, (z) => 1.69 + 0.03 * Math.abs(z), 5), 0.05);
    cable(arc(0.45, e, (z) => 1.69 + 0.03 * Math.abs(z), 5), 0.05);
    cable(arc(-HALF_STERN, HALF_STERN, () => 3.36, 10), 0.1);
    for (const s of [1, -1]) cable([[s * e, 0.6], [s * (HALF_STERN - 0.02), 1.5], [s * (HALF_STERN - 0.02), 2.6], [s * HALF_STERN, 3.36]], 0.07);
    // the two name boards, bare: gilt edges on black
    for (const b of [[1.7, 3.72], [1.12, 4.08]] as const) {
      const edge: P2[] = [[-b[0], b[1]], [-b[0] + 0.16, b[1] - 0.09], [b[0] - 0.16, b[1] - 0.09], [b[0], b[1]], [b[0] - 0.16, b[1] + 0.09], [-b[0] + 0.16, b[1] + 0.09]];
      const cut = (lay: (z: number, d: number) => Vec3, w: number, h: number): Vec3[] => {
        const out: Vec3[] = [];
        const n = 6;
        for (let k = 0; k < n; k++) {
          const za = -w + (2 * w * k) / n;
          const zb = -w + (2 * w * (k + 1)) / n;
          out.push(lay(za, b[1] + h), lay(zb, b[1] + h), lay(zb, b[1] - h), lay(za, b[1] + h), lay(zb, b[1] - h), lay(za, b[1] - h));
        }
        return out;
      };
      m.facets("gold", cut(on(0.06), b[0], 0.11), aft);
      m.facets("black", cut(on(0.09), b[0] - 0.06, 0.07), aft);
      for (const q of [edge[0]!, edge[3]!]) shape(m, "gold", on(0.1), oval(q[0], q[1], 0.1, 0.13, 4), aft);
    }
  });
}

// --- the deck -----------------------------------------------------------------------------------

/** A louvred hatch: a buff box under a low gable of slats, its iron rail round the inboard side. */
function hatch(m: MeshBuilder, u: number, z: number, hu: number, hz: number, guard: boolean): void {
  const y = deck(u);
  walls(m, "black", u - hu - 0.03, u + hu + 0.03, z - hz - 0.03, z + hz + 0.03, y - 0.1, y + 0.14);
  walls(m, "house", u - hu, u + hu, z - hz, z + hz, y, y + 0.48);
  const lap = 0.12;
  const eave = y + 0.46;
  const top = y + 0.86;
  for (const s of [1, -1]) {
    const e = z + s * (hz + lap);
    face(m, "house", at(u - hu - lap, eave, e), at(u + hu + lap, eave, e), at(u + hu + lap, top, z), at(u - hu - lap, top, z), [0, 1, 0]);
    face(m, "house", at(u - hu - lap, eave - 0.1, e), at(u + hu + lap, eave - 0.1, e), at(u + hu + lap, eave, e), at(u - hu - lap, eave, e), [0, 0, s]);
    m.facets("house", [at(u + s * (hu + lap), eave - 0.1, z - hz - lap), at(u + s * (hu + lap), eave - 0.1, z + hz + lap), at(u + s * (hu + lap), top, z)], [s, 0, 0]);
    m.facets("house", [at(u + s * (hu + lap), eave - 0.1, z - hz - lap), at(u + s * (hu + lap), top, z), at(u + s * (hu + lap), eave, z - hz - lap)], [s, 0, 0]);
    m.facets("house", [at(u + s * (hu + lap), eave - 0.1, z + hz + lap), at(u + s * (hu + lap), top, z), at(u + s * (hu + lap), eave, z + hz + lap)], [s, 0, 0]);
    // the slats, from a frame at the eave to the ridge
    const slats: Vec3[] = [];
    const n = 4;
    const p = (a: number, t: number): Vec3 => at(a, top + (eave - top) * t + 0.02, z + s * (hz + lap) * t);
    for (let k = 0; k < n; k++) {
      const a = u - hu + 0.12 + ((2 * hu - 0.24) * (k + 0.2)) / n;
      const b = u - hu + 0.12 + ((2 * hu - 0.24) * (k + 0.7)) / n;
      slats.push(p(a, 0.84), p(b, 0.84), p(b, 0.12), p(a, 0.84), p(b, 0.12), p(a, 0.12));
    }
    m.facets("louvre", slats, [0, 1, 0]);
  }
  for (const s of [1, -1]) face(m, "cream", at(u - hu - lap - 0.02, top - 0.02, z + s * 0.13), at(u + hu + lap + 0.02, top - 0.02, z + s * 0.13), at(u + hu + lap + 0.02, top + 0.06, z), at(u - hu - lap - 0.02, top + 0.06, z), [0, 1, 0]);
  if (!guard) return;
  const q: Vec3[] = [];
  const s = Math.sign(z) || 1;
  for (const c of [[-hu - 0.3, 1], [-hu - 0.3, -1], [hu + 0.3, -1], [hu + 0.3, 1]] as const) q.push(at(u + c[0], y, z + s * c[1] * (hz + 0.1)));
  for (const p of q) bar(m, "black", [p[0], y - 0.05, p[2]], [p[0], y + 1.1, p[2]], 0.045);
  for (let k = 0; k + 1 < q.length; k++) bar(m, "black", [q[k]![0], y + 1.08, q[k]![2]], [q[k + 1]![0], y + 1.08, q[k + 1]![2]], 0.032, 3);
}

/**
 * A companionway: tongue-and-groove sides under a white roof that sweeps down in a hollow
 * curve to a flared eave, aft (`a`) and forward (`f`) over that many metres (0: an upright end).
 */
function companion(m: MeshBuilder, u0: number, u1: number, z: number, hw: number, h: number, a: number, f: number): void {
  const y = deck((u0 + u1) / 2);
  const low = 0.78;
  const line: P2[] = [];
  const n = 5;
  if (a > 0) for (let k = 0; k < n; k++) line.push([u0 + (a * k) / n, low + (h - low) * Math.pow(k / n, 1.9)]);
  line.push([u0 + a, h], [u1 - f, h]);
  if (f > 0) for (let k = 1; k <= n; k++) line.push([u1 - f + (f * k) / n, low + (h - low) * Math.pow(1 - k / n, 1.9)]);
  block(m, "black", u0 - 0.04, u1 + 0.04, z - hw - 0.04, z + hw + 0.04, y - 0.15, y + 0.12);
  const w = hw + 0.1;
  for (let k = 0; k + 1 < line.length; k++) {
    const p = line[k]!;
    const q = line[k + 1]!;
    const pu = k === 0 ? p[0] - 0.12 : p[0];
    const qu = k + 2 === line.length ? q[0] + 0.12 : q[0];
    face(m, "white", at(pu, y + p[1] + 0.07, z - w), at(qu, y + q[1] + 0.07, z - w), at(qu, y + q[1] + 0.07, z + w), at(pu, y + p[1] + 0.07, z + w), [0, 1, 0]);
    face(m, "white", at(pu, y + p[1] - 0.02, z - w), at(qu, y + q[1] - 0.02, z - w), at(qu, y + q[1] - 0.02, z + w), at(pu, y + p[1] - 0.02, z + w), [0, -1, 0]);
    for (const s of [1, -1]) {
      face(m, "white", at(pu, y + p[1] - 0.02, z + s * w), at(qu, y + q[1] - 0.02, z + s * w), at(qu, y + q[1] + 0.07, z + s * w), at(pu, y + p[1] + 0.07, z + s * w), [0, 0, s]);
      face(m, "house", at(p[0], y + 0.12, z + s * hw), at(q[0], y + 0.12, z + s * hw), at(q[0], y + q[1], z + s * hw), at(p[0], y + p[1], z + s * hw), [0, 0, s]);
    }
  }
  const end = (u: number, top: number, s: number): void => {
    face(m, "house", at(u, y + 0.12, z - hw), at(u, y + 0.12, z + hw), at(u, y + top, z + hw), at(u, y + top, z - hw), [s, 0, 0]);
    face(m, "white", at(u + s * 0.12, y + top - 0.02, z - w), at(u + s * 0.12, y + top - 0.02, z + w), at(u + s * 0.12, y + top + 0.07, z + w), at(u + s * 0.12, y + top + 0.07, z - w), [s, 0, 0]);
  };
  end(u0, line[0]![1], -1);
  end(u1, line[line.length - 1]![1], 1);
  // the cream door in the inboard side, a round light in it and one beside it
  const s = z > 0 ? -1 : 1;
  const d = (u0 + a + u1 - f) / 2;
  const on = (o: number) => (u: number, v: number): Vec3 => at(u, y + v, z + s * (hw + o));
  shape(m, "cream", on(0.03), [[d - 0.4, 0.16], [d + 0.4, 0.16], [d + 0.4, h - 0.18], [d - 0.4, h - 0.18]], [0, 0, s]);
  shape(m, "glass", on(0.05), oval(d, h - 0.7, 0.14, 0.14, 8), [0, 0, s]);
  // the boards' joints
  for (const g of [-0.95, -0.7, 0.7, 0.95]) {
    if (d + g < u0 + 0.1 || d + g > u1 - 0.1) continue;
    const t = Math.min(h - 0.12, lerpTable(line, d + g) - 0.1);
    for (const e of [1, -1]) face(m, "louvre", at(d + g - 0.015, y + 0.14, z + e * (hw + 0.012)), at(d + g + 0.015, y + 0.14, z + e * (hw + 0.012)), at(d + g + 0.015, y + t, z + e * (hw + 0.012)), at(d + g - 0.015, y + t, z + e * (hw + 0.012)), [0, 0, e]);
  }
}

/** The round saloon skylight by the wheel: a glazed drum under a low glass cone with cream ribs. */
function drawRoundLight(m: MeshBuilder): void {
  const u = 7.7;
  const y = deck(u);
  const n = 12;
  const c = (k: number, r: number, h: number): Vec3 => at(u + Math.cos((k / n) * Math.PI * 2) * r, y + h, Math.sin((k / n) * Math.PI * 2) * r);
  m.scope("saloon skylight", () => {
    drum(m, "black", u, 0, y - 0.1, y + 0.1, 1.98, 1.95, n);
    drum(m, "house", u, 0, y + 0.1, y + 0.36, 1.86, 1.78, n);
    drum(m, "glass", u, 0, y + 0.36, y + 0.98, 1.68, 1.68, n, false);
    drum(m, "cream", u, 0, y + 0.98, y + 1.12, 1.8, 1.86, n, false);
    for (let k = 0; k < n; k++) {
      const mid = ((k + 0.5) / n) * Math.PI * 2;
      const o: Vec3 = [Math.cos(mid), 0, Math.sin(mid)];
      bar(m, "cream", c(k, 1.7, 0.34), c(k, 1.7, 1), 0.06, 4);
      face(m, "cream", c(k, 1.86, 1.12), c(k + 1, 1.86, 1.12), c(k + 1, 1.5, 1.2), c(k, 1.5, 1.2), [0, 1, 0]);
      face(m, "cream", c(k, 1.8, 0.98), c(k + 1, 1.8, 0.98), c(k + 1, 1.66, 0.98), c(k, 1.66, 0.98), [0, -1, 0]);
      face(m, "glass", c(k, 1.5, 1.2), c(k + 1, 1.5, 1.2), c(k + 1, 0.4, 1.52), c(k, 0.4, 1.52), [o[0], 2, o[2]]);
      bar(m, "cream", c(k, 1.52, 1.22), c(k, 0.36, 1.56), 0.045, 3);
    }
    drum(m, "cream", u, 0, y + 1.48, y + 1.66, 0.46, 0.3, 10);
  });
}

/** The steering wheel on its stand under the stern rail. */
function drawWheel(m: MeshBuilder): void {
  const y = deck(4);
  const h = y + 1.2;
  m.scope("steering wheel", () => {
    block(m, "house", 3.2, 4, -0.3, 0.3, y - 0.05, y + 1);
    m.rod("wood", at(3.5, h, 0), at(4.45, h, 0), 0.13, 8, true);
    m.tube("wood", "x", 0, h, 0.84, 0.7, 4.22 - L / 2, 4.34 - L / 2, 12, 0);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      bar(m, "wood", at(4.28, h, 0), at(4.28, h + Math.sin(a) * 1.08, Math.cos(a) * 1.08), 0.035, 4);
    }
  });
}

function drawHouses(m: MeshBuilder): void {
  m.scope("hatches", () => {
    for (const u of [10.9, 15.4, 19.9, 24.4, 28.9, 33.4]) for (const s of [1, -1]) hatch(m, u, s * 2.75, 1.05, 1.15, true);
    hatch(m, 72.2, 0, 1.3, 1.5, false);
    for (const s of [1, -1]) hatch(m, 77.6, s * 1.9, 1, 1, true);
  });
  m.scope("companionways", () => {
    for (const s of [1, -1]) {
      companion(m, 38.9, 42.9, s * 4.6, 1.2, 2.35, 0, 2.6);
      companion(m, 60.9, 66.6, s * 4.1, 1.2, 2.3, 2.1, 2.1);
    }
  });
  // the low house between the after companionways, its ends rising to the middle, glazed fore and aft
  m.scope("saloon house", () => {
    const u0 = 42.2;
    const u1 = 46.6;
    const y = deck(44);
    const hw = 3.35;
    const top = (z: number): number => y + 1.35 + 0.35 * (1 - Math.abs(z) / hw);
    block(m, "black", u0 - 0.05, u1 + 0.05, -hw - 0.05, hw + 0.05, y - 0.1, y + 0.14);
    for (const s of [1, -1]) {
      face(m, "house", at(u0, y + 0.14, s * hw), at(u1, y + 0.14, s * hw), at(u1, top(hw), s * hw), at(u0, top(hw), s * hw), [0, 0, s]);
      face(m, "cream", at(u0 - 0.12, top(hw) + 0.03, s * (hw + 0.12)), at(u1 + 0.12, top(hw) + 0.03, s * (hw + 0.12)), at(u1 + 0.12, top(0) + 0.05, 0), at(u0 - 0.12, top(0) + 0.05, 0), [0, 1, 0]);
      face(m, "cream", at(u0 - 0.12, top(hw) - 0.08, s * (hw + 0.12)), at(u1 + 0.12, top(hw) - 0.08, s * (hw + 0.12)), at(u1 + 0.12, top(hw) + 0.03, s * (hw + 0.12)), at(u0 - 0.12, top(hw) + 0.03, s * (hw + 0.12)), [0, 0, s]);
      const u = s > 0 ? u1 : u0;
      for (const e of [1, -1]) {
        face(m, "house", at(u, y + 0.14, 0), at(u, y + 0.14, e * hw), at(u, top(hw), e * hw), at(u, top(0), 0), [s, 0, 0]);
        face(m, "cream", at(u + s * 0.12, top(hw) - 0.08, e * (hw + 0.12)), at(u + s * 0.12, top(0) - 0.06, 0), at(u + s * 0.12, top(0) + 0.05, 0), at(u + s * 0.12, top(hw) + 0.03, e * (hw + 0.12)), [s, 0, 0]);
        // two rows of seven lights in a cream frame
        const f = u + s * 0.03;
        face(m, "cream", at(f, y + 0.42, e * 0.55), at(f, y + 0.42, e * 2.75), at(f, y + 1.12, e * 2.75), at(f, y + 1.12, e * 0.55), [s, 0, 0]);
        for (let k = 0; k < 7; k++) {
          for (let r = 0; r < 2; r++) {
            const za = e * (0.6 + k * 0.305);
            const zb = e * (0.6 + k * 0.305 + 0.25);
            face(m, "glass", at(f + s * 0.02, y + 0.47 + r * 0.32, za), at(f + s * 0.02, y + 0.47 + r * 0.32, zb), at(f + s * 0.02, y + 0.75 + r * 0.32, zb), at(f + s * 0.02, y + 0.75 + r * 0.32, za), [s, 0, 0]);
          }
        }
      }
    }
  });
  // the galley ahead of the funnel, under its flat grey roof
  m.scope("galley", () => {
    const y = deck(60);
    block(m, "black", 58.75, 60.35, -2, 2, y - 0.1, y + 0.14);
    block(m, "house", 58.8, 60.3, -1.95, 1.95, y + 0.14, y + 2.45);
    block(m, "white", 58.7, 60.4, -2.05, 2.05, y + 2.45, y + 2.56);
    for (const z of [-1.1, 1.1]) {
      face(m, "cream", at(60.33, y + 0.2, z - 0.4), at(60.33, y + 0.2, z + 0.4), at(60.33, y + 2.1, z + 0.4), at(60.33, y + 2.1, z - 0.4), [1, 0, 0]);
      m.facets("glass", oval(z, 1.65, 0.15, 0.15, 8).flatMap((p, k, all): Vec3[] => [at(60.35, y + 1.65, z), at(60.35, y + p[1], p[0]), at(60.35, y + all[(k + 1) % 8]![1], all[(k + 1) % 8]![0])]), [1, 0, 0]);
    }
  });
  // the flying bridge: a wing each side of the funnel on iron posts, white canvas dodgers along both edges
  m.scope("flying bridge", () => {
    const u0 = 55.9;
    const u1 = 58.1;
    const y = deck(FUNNEL);
    const f = y + 2.35;
    for (const s of [1, -1]) {
      const za = s * 1.62;
      const zb = s * 7.05;
      const lo = Math.min(za, zb);
      const hi = Math.max(za, zb);
      block(m, "house", u0, u1, lo, hi, f, f + 0.2);
      m.cap("cream", [[u0 - L / 2, lo], [u0 - L / 2, hi], [u1 - L / 2, hi], [u1 - L / 2, lo]], f, false);
      for (const u of [u0 + 0.08, u1 - 0.08]) {
        for (const z of [2.2, 4.7, 6.9]) bar(m, "black", at(u, y - 0.05, s * z), at(u, f, s * z), 0.06, 4);
        block(m, "white", u - 0.03, u + 0.03, lo + 0.05, hi - 0.05, f + 0.26, f + 1.14);
        const o = u < FUNNEL ? -1 : 1;
        for (let k = 0; k <= 4; k++) bar(m, "black", at(u + o * 0.05, f + 0.1, s * (1.72 + k * 1.3)), at(u + o * 0.05, f + 1.22, s * (1.72 + k * 1.3)), 0.03, 4);
        bar(m, "black", at(u, f + 1.2, za), at(u, f + 1.2, zb), 0.03, 4);
      }
      // the ladder down to the deck, forward
      for (const z of [2.7, 3.3]) bar(m, "black", at(u1, f + 0.1, s * z), at(u1 + 1.1, y, s * z), 0.05, 4);
      for (let k = 1; k < 8; k++) m.cap("deck", [[u1 + 0.14 * k - 0.1 - L / 2, Math.min(s * 2.7, s * 3.3)], [u1 + 0.14 * k - 0.1 - L / 2, Math.max(s * 2.7, s * 3.3)], [u1 + 0.14 * k + 0.1 - L / 2, Math.max(s * 2.7, s * 3.3)], [u1 + 0.14 * k + 0.1 - L / 2, Math.min(s * 2.7, s * 3.3)]], f - k * 0.3 + 0.09, true);
    }
  });
  m.scope("funnel", () => {
    const y = deck(FUNNEL);
    drum(m, "black", FUNNEL, 0, y - 0.1, y + 1.5, 1.56, 1.56, 16);
    drum(m, "black", FUNNEL, 0, y + 1.5, FUNNEL_TOP, 1.35, 1.35, 16, false);
    for (const h of [0.34, 0.62, 0.86]) {
      const b = y + (FUNNEL_TOP - y) * h;
      drum(m, "rope", FUNNEL, 0, b, b + 0.1, 1.4, 1.4, 16, false);
    }
    drum(m, "black", FUNNEL, 0, FUNNEL_TOP - 0.22, FUNNEL_TOP, 1.42, 1.42, 16, false);
    // its open mouth
    m.emit("smoke", at(FUNNEL, FUNNEL_TOP, 0), 1.24);
    const c = (k: number, r: number, h: number): Vec3 => at(FUNNEL + Math.cos((k / 16) * Math.PI * 2) * r, h, Math.sin((k / 16) * Math.PI * 2) * r);
    for (let k = 0; k < 16; k++) {
      const mid = ((k + 0.5) / 16) * Math.PI * 2;
      face(m, "black", c(k, 1.42, FUNNEL_TOP), c(k + 1, 1.42, FUNNEL_TOP), c(k + 1, 1.24, FUNNEL_TOP), c(k, 1.24, FUNNEL_TOP), [0, 1, 0]);
      face(m, "rope", c(k, 1.24, FUNNEL_TOP - 1), c(k + 1, 1.24, FUNNEL_TOP - 1), c(k + 1, 1.24, FUNNEL_TOP), c(k, 1.24, FUNNEL_TOP), [-Math.cos(mid), 0, -Math.sin(mid)]);
      m.facets("rope", [at(FUNNEL, FUNNEL_TOP - 1, 0), c(k, 1.24, FUNNEL_TOP - 1), c(k + 1, 1.24, FUNNEL_TOP - 1)], [0, 1, 0]);
    }
    // the steam pipe up its after side
    m.rod("rope", at(FUNNEL - 1.52, y, 0), at(FUNNEL - 1.52, FUNNEL_TOP - 0.6, 0), 0.12, 6, true);
  });
}

function drawFittings(m: MeshBuilder): void {
  drawRoundLight(m);
  drawWheel(m);
  m.scope("capstans", () => {
    for (const c of [[36.6, 0, "white"], [86.6, 0, "black"]] as const) {
      const y = deck(c[0]);
      drum(m, "black", c[0], c[1], y - 0.05, y + 0.16, 0.42, 0.36, 8);
      drum(m, c[2], c[0], c[1], y + 0.16, y + 0.8, 0.3, 0.22, 8, false);
      drum(m, "black", c[0], c[1], y + 0.8, y + 0.88, 0.3, 0.34, 8, false);
      drum(m, c[2], c[0], c[1], y + 0.88, y + 1.08, 0.34, 0.34, 8);
    }
  });
  // the windlass between masts 1 and 2: iron drums on their cheeks
  m.scope("windlass", () => {
    const u = 74.9;
    const y = deck(u);
    m.rod("black", at(u, y + 0.85, -2.1), at(u, y + 0.85, 2.1), 0.16, 8, true);
    for (const s of [1, -1]) {
      m.rod("black", at(u, y + 0.85, s * 1.35), at(u, y + 0.85, s * 2), 0.36, 8, true);
      m.rod("black", at(u, y + 0.85, s * 0.3), at(u, y + 0.85, s * 0.5), 0.62, 10, true);
      block(m, "black", u - 0.35, u + 0.35, s * 1.1 - 0.08, s * 1.1 + 0.08, y - 0.05, y + 1.05);
    }
  });
  // the boat davits aft, curving out over the rail; no boats hang in them in the photographs
  m.scope("davits", () => {
    for (const s of [1, -1]) {
      for (const u of [17, 22.5, 31.5]) {
        const y = rail(u);
        const z = half(u, y);
        const pts: P2[] = [[-0.25, 0], [-0.22, 1.7], [0.05, 2.5], [0.6, 3.05], [1.3, 3.3]];
        for (let k = 0; k + 1 < pts.length; k++) bar(m, "black", at(u, y + pts[k]![1], s * (z + pts[k]![0])), at(u, y + pts[k + 1]![1], s * (z + pts[k + 1]![0])), 0.1, 4);
      }
    }
  });
  // two signal guns on buff carriages
  m.scope("signal guns", () => {
    for (const s of [1, -1]) {
      const u = 47.8;
      const y = deck(u);
      block(m, "house", u - 0.4, u + 0.4, s * 6.1 - 0.5, s * 6.1 + 0.5, y + 0.12, y + 0.42);
      for (const q of [-0.35, 0.35]) m.rod("black", at(u - 0.46, y + 0.13, s * 6.1 + q), at(u + 0.46, y + 0.13, s * 6.1 + q), 0.14, 6, true);
      limb(m, "black", at(u, y + 0.56, s * 5.5), 0.2, at(u, y + 0.66, s * 7), 0.12, 8, 2);
    }
  });
  // the forecastle: the bitts about the bowsprit's heel and the catheads over the side
  m.scope("forecastle", () => {
    const y = deck(90.4);
    for (const s of [1, -1]) {
      block(m, "house", 90, 90.8, s * 1.15 - 0.36, s * 1.15 + 0.36, y - 0.1, y + 2.35);
      const u = 88.6;
      const yd = deck(u);
      const z = half(u, rail(u));
      block(m, "cream", u - 0.75, u + 0.55, Math.min(s * (z - 2.4), s * (z - 1.25)), Math.max(s * (z - 2.4), s * (z - 1.25)), yd - 0.1, yd + 0.98);
      const c: Vec3[] = [at(u - 0.3, yd + 0.98, s * (z - 2.6)), at(u + 0.3, yd + 0.98, s * (z - 2.6)), at(u + 0.75, yd + 1.4, s * (z + 2.1)), at(u + 0.15, yd + 1.4, s * (z + 2.1))];
      m.slab("house", c, [0, 0.52, 0]);
      const e = at(u + 0.45, yd + 1.66, s * (z + 2.11));
      m.rod("black", [e[0], e[1], e[2] - s * 0.2], [e[0] + 0.02, e[1], e[2] + s * 0.05], 0.36, 4, true);
      m.rod("gold", [e[0], e[1], e[2]], [e[0] + 0.02, e[1], e[2] + s * 0.09], 0.17, 8, true);
    }
  });
}

// --- the rig --------------------------------------------------------------------------------------

function drawRig(m: MeshBuilder): void {
  m.scope("bowsprit", () => {
    const heel = at(91.6, 12.75, 0);
    const end: Vec3 = [TIP - 0.45 - L / 2, 19.55, 0];
    const p = (t: number, o: number): Vec3 => [heel[0] + (end[0] - heel[0]) * t, heel[1] + (end[1] - heel[1]) * t + o, 0];
    limb(m, "white", heel, 0.46, p(0.45, 0), 0.44, 10);
    limb(m, "white", p(0.45, 0), 0.44, end, 0.26, 10);
    for (const t of [0.42, 0.62, 0.8, 0.965]) limb(m, "black", p(t, 0), 0.49 - 0.2 * Math.max(0, t - 0.4) / 0.6, p(t + 0.012, 0), 0.49 - 0.2 * Math.max(0, t - 0.4) / 0.6, 10, 2);
    // the iron cap: the ship's foremost point
    m.slab("black", [at(TIP - 0.6, 19.36, 0.26), at(TIP, 19.36, 0.26), at(TIP, 19.86, 0.26), at(TIP - 0.6, 19.86, 0.26)], [0, 0, -0.52]);
    // the chains to the stem and the bows
    const eye = p(0.97, -0.25);
    bar(m, "rope", eye, at(93.1, 8.8, 0), 0.07, 4);
    bar(m, "rope", p(0.62, -0.3), at(94.2, 10.3, 0), 0.06, 4);
    for (const s of [1, -1]) {
      bar(m, "rope", eye, at(88, rail(88) - 1.1, s * (half(88, rail(88) - 1.1) + 0.03)), 0.055, 4);
      bar(m, "rope", p(0.62, 0), at(90.5, rail(90.5), s * half(90.5, rail(90.5))), 0.045, 3);
    }
  });
  MASTS.forEach((mast, i) => {
    const u = mast[0];
    const y = deck(u);
    const top = mast[1];
    const main = i === 1;
    const cap = main ? 33.6 : y + (top - y) * 0.6;
    m.scope(`mast ${i + 1}`, () => {
      const r = main ? 0.52 : i === 0 ? 0.44 : 0.38;
      drum(m, "black", u, 0, y - 0.08, y + 0.5, r + 0.2, r + 0.16, 10);
      if (main) {
        // the iron lower mast: white under its black hoops, black at the doubling
        limb(m, "white", at(u, y, 0), r, at(u, 27.7, 0), r - 0.02, 12, 0);
        for (let k = 0; k < 7; k++) limb(m, "black", at(u, y + 1.7 + k * 2.35, 0), r + 0.05, at(u, y + 1.98 + k * 2.35, 0), r + 0.05, 8, 2);
        limb(m, "black", at(u, 27.7, 0), r, at(u, cap, 0), r - 0.1, 12);
        for (const h of [28.9, 33.2]) drum(m, "black", u, 0, h, h + 0.22, 0.95, 1, 10);
        limb(m, "black", at(u + 0.62, 28.4, 0), 0.2, at(u + 0.55, 33.6, 0), 0.2, 6);
        limb(m, "spar", at(u + 0.5, 33.6, 0), 0.24, at(u, TRUCK - 0.12, 0), 0.12, 8);
      } else {
        limb(m, "spar", at(u, y, 0), r, at(u, cap, 0), r - 0.08, 8, 0);
        limb(m, "spar", at(u, cap, 0), r - 0.1, at(u, top - 0.12, 0), 0.11, 6, 0);
        for (const h of [y + 2.4, y + (cap - y) * 0.62, cap]) limb(m, "black", at(u, h, 0), r + 0.05, at(u, h + 0.24, 0), r + 0.05, 8, 2);
        // the topmast's heel stepped ahead of the lower mast's head
        limb(m, "spar", at(u + r * 1.25, cap - 2.6, 0), 0.17, at(u + r * 0.9, cap + 0.9, 0), 0.15, 6);
      }
      drum(m, "black", u, 0, top - 0.12, top, 0.17, 0.17, 6);
      drawShrouds(m, u, main ? 28.9 : cap, i < 2 ? 5 : 4, i < 2 ? 10 : 8);
    });
  });
  // the yards of the main mast, bare: the main yard with its second spar under it, the topsail yard
  m.scope("yards", () => {
    const u = 69.25;
    for (const s of [1, -1]) {
      limb(m, "spar", at(u, 29.75, 0), 0.24, at(u, 29.75, s * 9.3), 0.13, 8);
      limb(m, "spar", at(u, 29.38, 0), 0.1, at(u, 29.38, s * 11), 0.07, 5);
      limb(m, "spar", at(u, 34.9, 0), 0.18, at(u, 34.9, s * 7.4), 0.09, 8);
      for (const z of [3.4, 8.9]) m.rod("black", at(u, 29.56, s * z), at(u, 29.56, s * (z + 0.12)), 0.32, 6, true);
      bar(m, "rope", at(u, 29.9, s * 9), at(68.5, 36.4, 0), 0.035);
      bar(m, "rope", at(u, 35, s * 7.2), at(68.4, 40.4, 0), 0.03);
      bar(m, "rope", at(u, 29.75, s * 9.1), at(53, rail(53), s * half(53, rail(53))), 0.03);
    }
    m.rod("black", at(68.3, 29.75, 0), at(u + 0.1, 29.75, 0), 0.16, 6, true);
    m.rod("black", at(68.5, 34.9, 0), at(u + 0.1, 34.9, 0), 0.12, 6, true);
  });
  // the stays from masthead to deck ahead, the foremost to the bowsprit
  m.scope("stays", () => {
    MASTS.forEach((mast, i) => {
      const y = deck(mast[0]);
      const h = i === 1 ? 33.4 : y + (mast[1] - y) * 0.6;
      if (i === 0) {
        bar(m, "rope", at(mast[0], h, 0), at(102.4, 17.1, 0), 0.045);
        bar(m, "rope", at(mast[0], mast[1] - 0.4, 0), at(110.3, 19.6, 0), 0.04);
      } else {
        const ahead = MASTS[i - 1]![0];
        bar(m, "rope", at(mast[0], h, 0), at(ahead - (i === 2 ? 5.4 : 1), deck(ahead - 1) + (i === 2 ? 2.6 : 0.3), 0), 0.045);
        bar(m, "rope", at(mast[0], mast[1] - 0.4, 0), at(ahead, Math.min(33.4, y + (MASTS[i - 1]![1] - y) * 0.6), 0), 0.035);
      }
    });
  });
  drawBunting(m);
}

/** A mast's shrouds each side: tarred lanyards between their deadeyes at the bulwark, the wires over them, the ratlines across. */
function drawShrouds(m: MeshBuilder, u: number, top: number, n: number, rungs: number): void {
  m.scope("shrouds", () => {
    for (const s of [1, -1]) {
      const foot = (k: number): Vec3 => {
        const a = u + 0.5 - k * 0.95;
        return at(a, rail(a) + 0.02, s * (half(a, rail(a)) - 0.12));
      };
      const head: Vec3 = at(u, top, s * 0.3);
      const p = (k: number, t: number): Vec3 => {
        const f = foot(k);
        return [f[0] + (head[0] - f[0]) * t, f[1] + (head[1] - f[1]) * t, f[2] + (head[2] - f[2]) * t];
      };
      for (let k = 0; k < n; k++) {
        bar(m, "ropes", p(k, 0), p(k, 0.1), 0.085);
        const e = p(k, 0.1);
        limb(m, "black", [e[0], e[1] - 0.18, e[2]], 0.17, [e[0], e[1] + 0.2, e[2]], 0.17, 4, 0);
        bar(m, "rope", p(k, 0.1), p(k, 1), 0.035);
      }
      bar(m, "black", p(0, 0.125), p(n - 1, 0.125), 0.045, 4);
      for (let k = 1; k <= rungs; k++) tape(m, "rope", p(0, 0.13 + (k * 0.72) / rungs), p(n - 1, 0.13 + (k * 0.72) / rungs), 0.025, [0, 0, s]);
    }
  });
}

/** The signal flags she is dressed with in every photograph: from the foremasthead to the bowsprit, and down from each mast to the deck behind it. */
function drawBunting(m: MeshBuilder): void {
  const mats = ["red", "yellow", "blue", "white"];
  m.scope("signal flags", () => {
    const string = (a: Vec3, b: Vec3, n: number, seed: number, sags: number): void => {
      const p = (t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 5 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
      for (let k = 0; k < sags; k++) bar(m, "rope", p(k / sags), p((k + 1) / sags), 0.02);
      for (let k = 0; k < n; k++) {
        const q = p((k + 0.7) / n);
        const w = p((k + 0.7) / n + 0.45 / n);
        const mat = mats[(k * 3 + seed) % 4]!;
        const inner = mats[(k * 3 + seed + 1 + (k % 2)) % 4]!;
        const sway = 0.25 * Math.sin(k * 1.9 + seed);
        const c: Vec3 = [w[0] - 0.75, w[1] - 0.5, w[2] + sway];
        const d: Vec3 = [q[0] - 0.75, q[1] - 0.42, q[2] + sway];
        // two colours, parted on the fly's diagonal
        for (const s of [1, -1]) {
          m.facets(mat, [q, w, c], [0, 0, s]);
          m.facets(inner, [q, c, d], [0, 0, s]);
        }
      }
    };
    string(at(81.3, 42.6, 0.1), at(110.2, 19.8, 0.1), 14, 0, 6);
    MASTS.forEach((mast, i) => {
      const u = mast[0];
      const e = i === 5 ? 3 : u - 9;
      const s = i % 2 ? -1 : 1;
      string(at(u, 28.4 - i * 0.6, s * 0.7), at(e, rail(e) + 0.5, s * (half(e, rail(e)) - 0.6)), 9, i, 4);
    });
  });
}

// --- the builds ---------------------------------------------------------------------------------------

export function greatBritain(): MeshBuilder {
  const m = new Builder(shipPalette(LIVERY));
  const line = railLine();
  drawHull(m);
  drawDeck(m, line);
  drawRailing(m, line);
  drawBand(m);
  drawHawse(m);
  drawBow(m);
  drawGallery(m);
  drawHouses(m);
  drawFittings(m);
  drawRig(m);
  m.rig = { water: measureWaterRig(m.positions(), DRAFT, "x", [{ kind: "screw", at: [-41.7, DRAFT, 0], width: 4.66 }]) };
  return m;
}

/** The ship from afar: the black hull over its red bottom with the white band, the funnel, the bare masts and the main yard. */
export function greatBritainLod(): MeshBuilder {
  const m = new Builder({ ...LOD_PALETTE, ...shipPalette(LIVERY) });
  const ring = (bow: number, stern: number, hw: number, tr: number): Array<[number, number]> => [[stern - L / 2, tr], [26 - L / 2, hw], [70 - L / 2, hw * 0.99], [bow - L / 2, 0], [70 - L / 2, -hw * 0.99], [26 - L / 2, -hw], [stern - L / 2, -tr]];
  m.scope("hull", () => lodStack(m, [[0, ring(88, 9, 4.6, 0.6)], [DRAFT, ring(91.3, 4.2, 7.45, 1)], [11.3, ring(L, 0, 7.7, 4.9)]], ["bottom", "hull"], "deck"));
  m.scope("band", () => {
    // just proud of the plain hull's side at each height; forward it clears the fold of the flared plate
    const side = (u: number, y: number): number => {
      const t = (y - DRAFT) / (11.3 - DRAFT);
      const hw = 7.45 + 0.25 * t;
      return 0.08 + (u > 70 ? 0.9 : 0) + lerpTable([[4.2 - 4.2 * t, 1 + 3.9 * t], [26, hw], [70, hw * 0.99], [91.3 + 6.7 * t, 0]], u);
    };
    for (const s of [1, -1]) {
      const p = (u: number, y: number): Vec3 => at(u, y, s * side(u, y));
      for (const b of [[4, 26], [26, 70], [70, 90]] as const) lodPolygon(m, "band", [p(b[0], 7.9), p(b[1], 7.9), p(b[1], 9.2), p(b[0], 9.2)], [0, 0, s]);
    }
  });
  m.scope("houses", () => {
    lodPolygon(m, "house", [at(58.8, 13, -4.4), at(66.6, 13, -4.4), at(66.6, 13, 4.4), at(58.8, 13, 4.4)], [0, 1, 0]);
  });
  m.scope("funnel", () => lodBar(m, "black", at(FUNNEL, 11, 0), at(FUNNEL, FUNNEL_TOP, 0), 1.55, 3));
  MASTS.forEach((mast, i) => m.scope(`mast ${i + 1}`, () => {
    if (i === 1) lodBar(m, "white", at(mast[0], 11.2, 0), at(mast[0], 27.7, 0), 0.6, 3);
    lodBar(m, "spar", at(mast[0], i === 1 ? 27.7 : 11.2, 0), at(mast[0], mast[1], 0), 0.45, 3);
  }));
  m.scope("yard", () => {
    for (const s of [1, -1]) lodPolygon(m, "spar", [at(69.2, 29.5, -11), at(69.2, 29.5, 11), at(69.2, 30.1, 11), at(69.2, 30.1, -11)], [s, 0, 0]);
  });
  return m;
}
