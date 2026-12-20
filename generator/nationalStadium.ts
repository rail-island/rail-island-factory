// The National Stadium in Warsaw (Stadion Narodowy, 2011; gmp with JSK and
// schlaich bergermann partner), a large landmark placed by hand. See
// docs/models/national-stadium.md.
//
// Modelled in metres, +Y up, base at y = 0, centred on the origin, the long axis
// along X. The plan is a superellipse (a rounded rectangle) like the real bowl. It
// stands on the old stadium's embankment: a 7 m grass berm with eight broad stair
// flights and a paved and lawned apron round the building. Over the apron the dark
// glazed ground storey; above it the facade, leaning out as it rises, of red and
// silver mesh panels in a staggered "woven" pattern (red below, silver above, the
// national colours); 72 steel masts lean out with it and rise past the roof edge,
// each tied back to the roof by a cable. The fixed roof is a quilted white membrane
// rising to a steel compression ring; inside it the closed retractable roof, a grey
// pleated membrane gathered to the central hub, from which the spire rises with its
// red and white tip, stayed to the ring.
//
// Sizes: the facade 232 x 204 m at its foot and 251 x 220 m at the top (the real
// bowl is about 270 x 240 m over its masts), the roof edge at 47 m, the masts to
// 66 m, the spire to 100 m over the ground (published as 124 m over the Vistula).
// Measured on the photographs in assets/national-stadium-warsaw/ (SOURCES.md) and
// estimated where they show nothing; the stands and the pitch are under the closed
// roof and are not drawn.
//
// Deterministic: the same code gives the same bytes. The id is what the game's
// saved maps store, so the design is never renamed once shipped.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CatalogFields, ProceduralDesign } from "./design.ts";
import { lodLoft } from "./lodPrimitives.ts";

const PALETTE: Record<string, MaterialSpec> = {
  grass: { color: "#5f8a3e", roughness: 0.95 },
  paving: { color: "#b9b4aa", roughness: 0.9 },
  concrete: { color: "#9c9891", roughness: 0.9 },
  stadiumGlass: { color: "#2c3640", metallic: 0.3, roughness: 0.2 },
  backing: { color: "#55585c", metallic: 0.3, roughness: 0.7 },
  meshRed: { color: "#c8202a", metallic: 0.35, roughness: 0.45 },
  meshSilver: { color: "#c9ccd0", metallic: 0.55, roughness: 0.35 },
  steel: { color: "#dfe2e5", metallic: 0.5, roughness: 0.35 },
  membrane: { color: "#f4f4f0", roughness: 0.6 },
  innerRoof: { color: "#8f959b", metallic: 0.2, roughness: 0.55 },
  spireRed: { color: "#d22630", roughness: 0.5 },
};

// --- the datums -------------------------------------------------------------------------

/** The plan's superellipse exponent: 2 is an ellipse, larger is squarer. */
const SQUARE = 2.6;
/** Segments round the plan; the masts stand on every second vertex. */
const N = 144;
/** The facade's foot: semi-axes at y = Y_FOOT. The facade leans out by LEAN per metre of height. */
const FA = 116;
const FB = 102;
const LEAN = 0.0025;
/** The berm: bottom (y = 0) and top edge (y = Y_PODIUM) scales of the facade foot. */
const Y_PODIUM = 7;
const BERM_FOOT = 1.31;
const BERM_EDGE = 1.19;
/** Where the apron's lawn ring gives way to the paved walk round the building. */
const APRON_SPLIT = 1.09;
/** The glazed ground storey, set back under the facade. */
const GLASS = 0.95;
const Y_FOOT = 13;
/** The facade's panel rows, from Y_FOOT to Y_TOP. */
const ROWS = 10;
const Y_TOP = 45;
/** The roof: fascia top, then a gentle rise to the compression ring. */
const Y_ROOF = 47;
const Y_RING = 52;
const RING_A = 78;
const RING_B = 60;
const ROOF_ROWS = 6;
/** The masts: offset out of the facade, top height. */
const MAST_OUT = 1.3;
const Y_MAST = 66;
/** The spire. */
const HUB_R = 7.3;
const Y_SPIRE = 100;
/** The stair flights: their centre vertices round the plan. */
const STAIRS = [9, 27, 45, 63, 81, 99, 117, 135];
const STAIR_STEPS = 14;
const STAIR_WIDTH = 14;

// --- helpers ----------------------------------------------------------------------------

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));

/** A triangle wound so its face looks along `n`. */
function otri(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, n: Vec3): void {
  if (dot(cross(sub(b, a), sub(c, a)), n) >= 0) m.tri(mat, a, b, c);
  else m.tri(mat, a, c, b);
}

function oquad(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  otri(m, mat, a, b, c, n);
  otri(m, mat, a, c, d, n);
}

/** The plan's superellipse with semi-axes a (X) and b (Z), `n` vertices, wound like ngon(). */
function plan(a: number, b: number, n = N): Ring {
  const e = 2 / SQUARE;
  const ring: Ring = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    ring.push([a * Math.sign(c) * Math.abs(c) ** e, -b * Math.sign(s) * Math.abs(s) ** e]);
  }
  return ring;
}

/** The facade's scale at height y (1 at its foot). */
const lean = (y: number): number => 1 + LEAN * (y - Y_FOOT);

const FOOT = plan(FA, FB);
/** A vertex of the facade line k at height y. */
const facadeAt = (k: number, y: number): Vec3 => {
  const [x, z] = FOOT[((k % N) + N) % N]!;
  const s = lean(y);
  return [x * s, y, z * s];
};

/** The outward horizontal normal of the plan at vertex k. */
function outward(k: number): Vec3 {
  const a = FOOT[(k + N - 1) % N]!;
  const b = FOOT[(k + 1) % N]!;
  const t: Vec3 = [b[0] - a[0], 0, b[1] - a[1]];
  const n = unit([t[2], 0, -t[0]]);
  const p = FOOT[k % N]!;
  return n[0] * p[0] + n[2] * p[1] >= 0 ? n : mul(n, -1);
}

/** A ring scaled from the facade's foot. */
const scaled = (s: number): Ring => FOOT.map(([x, z]) => [x * s, z * s]);

/** The band between two rings at their heights, faced along +-Y (up) or outward. */
function band(m: MeshBuilder, mat: string, A: Ring, ya: number, B: Ring, yb: number, up: boolean, step = 1, from = 0, to = A.length): void {
  const n = A.length;
  for (let i = from; i < to; i += step) {
    const j = (i + step) % n;
    const a: Vec3 = [A[i]![0], ya, A[i]![1]];
    const b: Vec3 = [A[j]![0], ya, A[j]![1]];
    const c: Vec3 = [B[j]![0], yb, B[j]![1]];
    const d: Vec3 = [B[i]![0], yb, B[i]![1]];
    oquad(m, mat, a, b, c, d, [0, up ? 1 : -1, 0]);
  }
}

/** A deterministic hash in [0, 1) of two integers. */
function hash(i: number, j: number): number {
  let h = (i * 374761393 + j * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// --- the parts --------------------------------------------------------------------------

/** The embankment: the grass berm, the apron of lawns and walks, and the stair flights. */
function podium(m: MeshBuilder): void {
  const foot = scaled(BERM_FOOT);
  const edge = scaled(BERM_EDGE);
  const split = scaled(APRON_SPLIT);
  const glass = scaled(GLASS);
  // the berm's slope, facing out and up
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const a: Vec3 = [foot[i]![0], 0, foot[i]![1]];
    const b: Vec3 = [foot[j]![0], 0, foot[j]![1]];
    const c: Vec3 = [edge[j]![0], Y_PODIUM, edge[j]![1]];
    const d: Vec3 = [edge[i]![0], Y_PODIUM, edge[i]![1]];
    const o = outward(i);
    oquad(m, "grass", a, b, c, d, [o[0], 1, o[2]]);
  }
  // the apron: lawns between the flights, paving where a flight comes up; the walk
  const nearStair = (i: number): boolean => STAIRS.some((k) => Math.min(Math.abs(i - k), N - Math.abs(i - k)) <= 2 || Math.min(Math.abs(i + 1 - k), N - Math.abs(i + 1 - k)) <= 2);
  for (let i = 0; i < N; i++) band(m, nearStair(i) ? "paving" : "grass", edge, Y_PODIUM, split, Y_PODIUM, true, 1, i, i + 1);
  band(m, "paving", split, Y_PODIUM, glass, Y_PODIUM, true);
  // the stair flights down the berm
  for (const k of STAIRS) {
    const [ex, ez] = edge[k]!;
    const [fx, fz] = foot[k]!;
    const dx = fx - ex;
    const dz = fz - ez;
    const len = Math.hypot(dx, dz);
    const ry = Math.atan2(dx / len, dz / len);
    const run = len / STAIR_STEPS;
    const rise = Y_PODIUM / STAIR_STEPS;
    for (let s = 0; s < STAIR_STEPS; s++) {
      const u = (s + 0.5) / STAIR_STEPS;
      const top = Y_PODIUM - s * rise;
      m.box("paving", ex + dx * u, ez + dz * u, STAIR_WIDTH, run, Math.max(0, top - 2 * rise), top, ry);
    }
    // the cheek walls either side
    const t: Vec3 = [dz / len, 0, -dx / len];
    for (const side of [-1, 1]) {
      const o = mul(t, side * (STAIR_WIDTH / 2 + 0.4));
      const sec: Vec3[] = [
        [ex + o[0], Y_PODIUM + 0.6, ez + o[2]],
        [fx + o[0], 0.6, fz + o[2]],
        [fx + o[0], 0, fz + o[2]],
        [ex + o[0], Y_PODIUM - 1.4, ez + o[2]],
      ];
      m.slab("concrete", sec, mul(t, side * 0.8));
    }
  }
}

/** The glazed ground storey, its mullions and the soffit under the facade. */
function groundStorey(m: MeshBuilder): void {
  const glass = scaled(GLASS);
  m.loft("stadiumGlass", glass, Y_PODIUM, glass, Y_FOOT, false);
  band(m, "concrete", glass, Y_FOOT, FOOT, Y_FOOT, false);
  for (let k = 0; k < N; k += 2) {
    const [x, z] = glass[k]!;
    const o = outward(k);
    m.box("concrete", x + o[0] * 0.25, z + o[2] * 0.25, 0.6, 0.6, Y_PODIUM, Y_FOOT, Math.atan2(o[0], o[2]), false);
  }
}

/** The facade: the dark backing and its staggered red and silver mesh panels. */
function facade(m: MeshBuilder): void {
  for (let k = 0; k < N; k++) {
    oquad(m, "backing", facadeAt(k, Y_FOOT), facadeAt(k + 1, Y_FOOT), facadeAt(k + 1, Y_TOP), facadeAt(k, Y_TOP), outward(k));
  }
  const rowH = (Y_TOP - Y_FOOT) / ROWS;
  const GAP = 0.18;
  for (let r = 0; r < ROWS; r++) {
    const y0 = Y_FOOT + r * rowH + GAP;
    const y1 = Y_FOOT + (r + 1) * rowH - GAP;
    // red is most of the lower rows and thins out towards the top
    const pRed = 0.9 - 0.06 * r;
    for (let k = r % 2; k < N + (r % 2); k += 2) {
      const red = hash(r, k) < pRed;
      const a0 = facadeAt(k, y0);
      const b0 = facadeAt(k + 2, y0);
      const b1 = facadeAt(k + 2, y1);
      const a1 = facadeAt(k, y1);
      // the panel's plane, facing out; the wall bulges past the chord at the mid vertex
      const n = unit(cross(sub(b0, a0), sub(a1, a0)));
      const nOut = dot(n, outward(k + 1)) >= 0 ? n : mul(n, -1);
      const sag = Math.max(0, dot(sub(facadeAt(k + 1, (y0 + y1) / 2), a0), nOut));
      const back = sag + 0.12;
      const front = back + (red ? 0.45 : 0.22);
      const along = unit(sub(b0, a0));
      const inset = (p: Vec3, s: number): Vec3 => add(p, mul(along, s * GAP));
      const outline = [inset(a0, 1), inset(b0, -1), inset(b1, -1), inset(a1, 1)].map((p) => add(p, mul(nOut, front)));
      m.slab(red ? "meshRed" : "meshSilver", outline, mul(nOut, back - front));
    }
  }
}

/** The masts, leaning out with the facade past the roof edge, each tied back to the roof. */
function masts(m: MeshBuilder, roof: Ring[], roofY: number[]): void {
  for (let k = 0; k < N; k += 2) {
    const o = outward(k);
    const off = mul(o, MAST_OUT);
    const foot = add(facadeAt(k, Y_PODIUM), off);
    const mid = add(facadeAt(k, Y_TOP), off);
    const top = add(facadeAt(k, Y_MAST), off);
    m.rod("steel", foot, mid, 0.55, 6);
    m.rod("steel", mid, top, 0.38, 6);
    const [rx, rz] = roof[2]![k]!;
    m.rod("steel", add(top, [0, -0.6, 0]), [rx, roofY[2]! + 0.3, rz], 0.1, 3);
  }
}

/** The fixed roof: the fascia over the facade and the quilted membrane up to the ring. */
function fixedRoof(m: MeshBuilder): { rings: Ring[]; ys: number[] } {
  const topRing = scaled(lean(Y_TOP));
  m.loft("membrane", topRing, Y_TOP, topRing, Y_ROOF, false);
  const rings: Ring[] = [];
  const ys: number[] = [];
  const [ta, tb] = [FA * lean(Y_TOP), FB * lean(Y_TOP)];
  for (let j = 0; j <= ROOF_ROWS; j++) {
    const t = j / ROOF_ROWS;
    rings.push(plan(ta + (RING_A - ta) * t, tb + (RING_B - tb) * t));
    ys.push(Y_ROOF + (Y_RING - Y_ROOF) * Math.sin((t * Math.PI) / 2));
  }
  // each cell a low cushion: four triangles to its raised centre
  for (let j = 0; j < ROOF_ROWS; j++) {
    const A = rings[j]!;
    const B = rings[j + 1]!;
    for (let i = 0; i < N; i++) {
      const k = (i + 1) % N;
      const a: Vec3 = [A[i]![0], ys[j]!, A[i]![1]];
      const b: Vec3 = [A[k]![0], ys[j]!, A[k]![1]];
      const c: Vec3 = [B[k]![0], ys[j + 1]!, B[k]![1]];
      const d: Vec3 = [B[i]![0], ys[j + 1]!, B[i]![1]];
      const mid = mul(add(add(a, b), add(c, d)), 0.25);
      const peak: Vec3 = [mid[0], mid[1] + 1.6, mid[2]];
      for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]] as Array<[Vec3, Vec3]>) otri(m, "membrane", p, q, peak, [0, 1, 0]);
    }
  }
  return { rings, ys };
}

/** The compression ring, the closed inner roof, the hub, the spire and its stays. */
function innerRoof(m: MeshBuilder, ring: Ring): void {
  const inner = plan(RING_A - 1.6, RING_B - 1.6);
  const yRingTop = Y_RING + 1.2;
  m.loft("steel", ring, Y_RING, ring, yRingTop, false);
  band(m, "steel", ring, yRingTop, inner, yRingTop, true);
  // the inner face, facing the middle
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const a: Vec3 = [inner[i]![0], yRingTop, inner[i]![1]];
    const b: Vec3 = [inner[j]![0], yRingTop, inner[j]![1]];
    const c: Vec3 = [inner[j]![0], Y_RING - 1, inner[j]![1]];
    const d: Vec3 = [inner[i]![0], Y_RING - 1, inner[i]![1]];
    oquad(m, "steel", a, b, c, d, [-a[0], 0, -a[2]]);
  }
  // the pleated grey membrane gathered to the hub
  const M = N / 2;
  const sub2 = (r: Ring): Ring => r.filter((_, i) => i % 2 === 0);
  const m0 = sub2(inner);
  const rows: Array<{ ring: Ring; y: number; pleat: number }> = [
    { ring: m0, y: Y_RING - 1, pleat: 0 },
    { ring: sub2(plan((RING_A - 1.6) * 0.68, (RING_B - 1.6) * 0.68)), y: Y_RING - 2.4, pleat: 0.7 },
    { ring: sub2(plan((RING_A - 1.6) * 0.36, (RING_B - 1.6) * 0.36)), y: Y_RING - 3.4, pleat: 0.45 },
    { ring: ngon(M, HUB_R - 0.4), y: Y_RING - 4, pleat: 0 },
  ];
  for (let r = 0; r + 1 < rows.length; r++) {
    const A = rows[r]!;
    const B = rows[r + 1]!;
    const yA = (i: number): number => A.y + (i % 2 === 0 ? A.pleat : -A.pleat);
    const yB = (i: number): number => B.y + (i % 2 === 0 ? B.pleat : -B.pleat);
    for (let i = 0; i < M; i++) {
      const j = (i + 1) % M;
      const a: Vec3 = [A.ring[i]![0], yA(i), A.ring[i]![1]];
      const b: Vec3 = [A.ring[j]![0], yA(j), A.ring[j]![1]];
      const c: Vec3 = [B.ring[j]![0], yB(j), B.ring[j]![1]];
      const d: Vec3 = [B.ring[i]![0], yB(i), B.ring[i]![1]];
      otri(m, "innerRoof", a, b, c, [0, 1, 0]);
      otri(m, "innerRoof", a, c, d, [0, 1, 0]);
    }
  }
  // the hub
  const hub = ngon(24, HUB_R);
  m.prism("steel", hub, Y_RING - 5, Y_RING - 1);
  // the spire: a tapering needle, white with a banded red and white tip
  const y0 = Y_RING - 1;
  const r0 = 1.8;
  const r1 = 0.3;
  const rAt = (y: number): number => r0 + ((r1 - r0) * (y - y0)) / (Y_SPIRE - y0);
  const bands: Array<[number, number, string]> = [
    [y0, 80, "steel"],
    [80, 84, "spireRed"],
    [84, 88, "steel"],
    [88, 92, "spireRed"],
    [92, 96, "steel"],
  ];
  for (const [ya, yb, mat] of bands) m.loft(mat, ngon(12, rAt(ya)), ya, ngon(12, rAt(yb)), yb, false);
  m.spire("spireRed", ngon(12, rAt(96)), 96, Y_SPIRE);
  // the platform on the spire
  const deck = ngon(12, 3.2);
  m.prism("steel", deck, 74.4, 75.2);
  m.cap("steel", deck, 74.4, false);
  // the stays from the spire to the ring
  for (let i = 0; i < M; i += 3) {
    const [x, z] = m0[i]!;
    m.rod("steel", [0, 73.5, 0], [x, Y_RING - 0.6, z], 0.12, 3);
  }
}

// --- the model --------------------------------------------------------------------------

export function nationalStadium(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  podium(m);
  groundStorey(m);
  facade(m);
  const { rings, ys } = fixedRoof(m);
  masts(m, rings, ys);
  innerRoof(m, rings[ROOF_ROWS]!);
  return m;
}

/** The distant silhouette: the berm, the leaning facade, the roof, the mast crown and the spire. */
export function nationalStadiumLod(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  const n = 20;
  const p = (s: number): Ring => plan(FA * s, FB * s, n);
  lodLoft(m, "grass", p(BERM_FOOT), 0, p(BERM_EDGE), Y_PODIUM);
  m.loft("meshRed", p(lean(Y_PODIUM)), Y_PODIUM, p(lean(29)), 29, false);
  m.loft("meshSilver", p(lean(29)), 29, p(lean(Y_TOP)), Y_TOP, false);
  m.loft("membrane", p(lean(Y_TOP)), Y_TOP, p(lean(Y_TOP)), Y_ROOF, false);
  m.loft("membrane", p(lean(Y_TOP)), Y_ROOF, plan(RING_A, RING_B, n), Y_RING, false);
  m.loft("innerRoof", plan(RING_A, RING_B, n), Y_RING, plan(HUB_R, HUB_R, n), Y_RING - 4, true);
  m.loft("steel", ngon(6, 1.8), Y_RING - 4, ngon(6, 0.3), 96, false);
  m.spire("spireRed", ngon(6, 0.3), 96, Y_SPIRE);
  return m;
}

/** Listed with the commercial buildings, placed by hand (no city pool), like the hospital. */
export const NATIONAL_STADIUM_CATALOG: CatalogFields = {
  category: "Commercial",
  group: "civic",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

/** The stadiums, by catalog id. The ids are stored in saved maps. */
export const STADIUMS: readonly ProceduralDesign[] = [
  {
    id: "national-stadium-warsaw",
    title: "National Stadium, Warsaw",
    build: nationalStadium,
    buildLod: nationalStadiumLod,
    references: "national-stadium-warsaw",
    catalog: NATIONAL_STADIUM_CATALOG,
    // a large landmark: the landmarks' 500-triangle LOD tier (the building skill)
    lodTriangles: 500,
  },
];
