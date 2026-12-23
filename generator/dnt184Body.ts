// The body of the DNT 184.5 (dnt184.ts), measured on the maker's type drawing (side, plan and end views, 34.98 px/m)
// and checked on photographs (assets/dnt-184/SOURCES.md): cabs with an upright waist and a face leaning back 26 degrees
// under a rounded brow, two flat screens, pairs of large round lamps set inboard, the number plate low under the white V;
// ribbed sides, windows on the right (+z), five banks of framed grilles on the left, one cab door a side; the frame drawn
// 0.44 m deep as every photograph shows it (the drawing has 0.31 m).
// Metres, +X forward (cab 2), +Y up, +Z right. No `node:` imports.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { CabNose, type NoseLayer, type NoseScan, type Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";

/** The upright waist's plane, where the cab meets the machine room, the frame's face. */
export const TIP = 9.662, CAB = 7.42, FRAME_X = 9.42;
/** The frame's foot and top, the eave, the machine room's roof deck, the cab roof's crown. */
export const FOOT = 0.81, SILL = 1.25, EAVE = 3.48, DECK = 3.86, CROWN = 4.005;
/** Half the machine room's width, the cab's, the deck's. */
export const HW = 1.47, CAB_HW = 1.455, DECK_HW = 1.126;
/** The white band round the body and the black field's foot on the cabs. */
export const BAND: Pt = [2.005, 2.17];
export const BLACK_Y = 1.43;
/** The black wedge on the sides rises to the V: its foot's slope a metre, reaching BLACK_Y at 8.6 m. */
const WEDGE = 0.0832;
/** The face's centre line, d behind the tip: the foot drawn in, the upright waist, the lean, the brow's lip and the dome. */
export const PROFILE: Pt[] = [[SILL, 0.25], [1.626, 0], [2.25, 0], [3.462, 0.606], [3.486, 0.55], [3.52, 0.61], [3.66, 0.72], [3.8, 0.87], [3.9, 1.03], [3.975, 1.24], [CROWN, 1.6]];
export const SECTION: Pt[] = [[SILL, CAB_HW], [3.462, CAB_HW], [3.486, 1.475], [3.52, 1.455], [3.66, 1.385], [3.8, 1.26], [3.9, 1.0], [3.975, 0.6], [CROWN, 0.12]];
/** The two screens: from the post out, foot and head. */
export const SCREEN = { post: 0.045, out: 1.137, y: [2.66, 3.4] } as const;
/** The lower lamps: the clear one and the red one outside it. */
export const LAMPS = { head: 0.645, tail: 0.93, y: 1.745, r: 0.117 } as const;
/** The windows of the right side (x, y), the grille banks' centres of the left. */
export const WINDOWS: ReadonlyArray<{ x: Pt; y: Pt }> = [{ x: [4.42, 5.33], y: [2.474, 3.205] }, { x: [1.7, 2.6], y: [2.474, 3.147] }, { x: [-2.6, -1.7], y: [2.474, 3.147] }, { x: [-5.33, -4.42], y: [2.474, 3.205] }];
export const GRILLES: readonly number[] = [5.53, 2.765, 0, -2.765, -5.53];
export const GRILLE = { half: 1.19, upper: [2.82, 3.335], lower: [2.263, 2.768] } as const;

export interface DntLook {
  number: string;
  /** The white line round the buffer plates (184 503). */
  bufferEdge: boolean;
  /** The cab's digit high under the eave (184 501) or low by the sill. */
  digitHigh: boolean;
}

export const BODY_PALETTE: Record<string, MaterialSpec> = {
  edge: { color: "#17191b", roughness: 0.7 },
  chrome: { color: "#c3c7c8", metallic: 0.3, roughness: 0.4 },
  plate: { color: "#c42a20", roughness: 0.5 },
  seam: { color: "#17492b", roughness: 0.8 },
  recess: { color: "#13291c", roughness: 0.85 },
  mesh: { color: "#25231f", roughness: 0.85 },
  badge: { color: "#3b2f35", roughness: 0.6 },
  mirror: { color: "#4a3a30", roughness: 0.6 },
  socket: { color: "#d8b020", roughness: 0.6 },
};

const fan = (q: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < q.length; i++) out.push(q[0]!, q[i]!, q[i + 1]!);
  return out;
};
const triples = (t: ReadonlyArray<readonly [number, number]>): Ring[] => {
  const out: Ring[] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([[t[i]![0], t[i]![1]], [t[i + 1]![0], t[i + 1]![1]], [t[i + 2]![0], t[i + 2]![1]]]);
  return out;
};
/** A stroke from a to b, w thick, as a quad. */
const stroke = (a: Pt, b: Pt, w: number): Pt[] => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * (w / 2), ny = ((b[0] - a[0]) / l) * (w / 2);
  return [[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]];
};
/** The miners' crossed hammer and pick, h high about (0, y). */
function hammers(y: number, h: number): Pt[][] {
  const k = h / 2, w = 0.17 * h;
  return [
    stroke([-0.8 * k, y - k], [0.62 * k, y + 0.7 * k], w), stroke([0.8 * k, y - k], [-0.62 * k, y + 0.7 * k], w),
    stroke([0.18 * k, y + 1.0 * k], [1.02 * k, y + 0.34 * k], w * 1.5), stroke([-0.2 * k, y + 1.02 * k], [-1.05 * k, y + 0.3 * k], w),
  ];
}
const INK = { width: 0.62, weight: 0.15, gap: 0.16 };

/** A mitred stroke along a path, w thick, one quad a leg. */
function strip(path: readonly Pt[], w: number): Pt[][] {
  const dir = (i: number): Pt => { const a = path[i]!, b = path[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const off = path.map((_, i): Pt => {
    const p = dir(Math.max(0, i - 1)), q = dir(Math.min(path.length - 2, i)), k = w / 2 / (1 + p[0] * q[0] + p[1] * q[1]);
    return [-(p[1] + q[1]) * k, (p[0] + q[0]) * k];
  });
  const out: Pt[][] = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!, b = path[i]!, p = off[i - 1]!, q = off[i]!;
    out.push([[a[0] + p[0], a[1] + p[1]], [a[0] - p[0], a[1] - p[1]], [b[0] - q[0], b[1] - q[1]], [b[0] + q[0], b[1] + q[1]]]);
  }
  return out;
}
/** The operator's bold S and D, h high, standing on y either side of 0. */
function initials(y: number, h: number): { s: Pt[][]; d: Pt[][] } {
  const at = (x0: number, q: readonly Pt[]): Pt[] => q.map(([u, v]): Pt => [x0 + u * h, y + v * h]);
  return {
    s: strip(at(-0.8 * h, [[0.64, 0.66], [0.62, 0.8], [0.49, 0.9], [0.23, 0.9], [0.1, 0.78], [0.1, 0.65], [0.22, 0.555], [0.52, 0.455], [0.64, 0.34], [0.64, 0.22], [0.5, 0.1], [0.23, 0.1], [0.11, 0.2], [0.09, 0.34]]), 0.2 * h),
    d: [at(0.06 * h, [[0, 0], [0.2, 0], [0.2, 1], [0, 1]]), ...strip(at(0.06 * h, [[0.2, 0.9], [0.4, 0.9], [0.56, 0.82], [0.64, 0.66], [0.64, 0.34], [0.56, 0.18], [0.4, 0.1], [0.2, 0.1]]), 0.2 * h)],
  };
}

// --- the ends ------------------------------------------------------------------------

/** The halves lie back from the crease, a metre: little at the waist, more at the screens. */
const vee = (y: number): number => lerpTable([[2.25, 0.055], [2.62, 0.1]], y);
const CORNER_DEPTH: Pt[] = [[SILL, 0.2], [1.626, 0.35], [2.25, 0.35], [2.62, 0.25], [3.4, 0.2], [3.52, 0.24], [CROWN, 0.3]];
/** How far behind the tip the cab's flat side starts. */
const sideFrom = (y: number): number => lerpTable(PROFILE, y) + vee(y) * CAB_HW + lerpTable(CORNER_DEPTH, y);
/** The black field's foot at x along the side. */
const blackFoot = (x: number): number => Math.max(BLACK_Y, BLACK_Y + (8.6 - Math.abs(x)) * WEDGE);

const LAYERS: NoseLayer[] = [
  { mat: "field", name: "black field", where: { y: [BLACK_Y, BAND[0]] }, inside: (q) => q.y <= BAND[0] && q.y >= blackFoot(TIP - q.d) },
  { mat: "white", name: "white band", where: { y: BAND }, inside: (q) => q.y <= BAND[1] && q.y >= BAND[0] },
  { mat: "cabRoof", name: "roof", where: { y: [3.486, CROWN] }, inside: (q) => q.y >= 3.486 },
];

function drawFace(m: MeshBuilder, e: number, l: DntLook, shared: NoseScan): void {
  const n = new CabNose(m, {
    e, xTip: TIP, dJoin: TIP - CAB, dSide: 1.0, profile: PROFILE, half: SECTION, rows: [SILL, 1.626, 2.25, 2.62, 3.462, 3.486, 3.52, 3.66, 3.8, 3.9, 3.975, CROWN],
    corner: [[SILL, 0.42], [1.626, 0.5], [2.25, 0.5], [2.62, 0.36], [3.4, 0.33], [3.88, 0.42], [CROWN, 0.1]], cornerDepth: CORNER_DEPTH,
    reshape: (lat, y, d) => d + vee(y) * lat,
    base: "green", layers: LAYERS, cols: [1, 4, 1, 1], tolerance: 0.045, capTop: "cabRoof", noBottomCap: true, shared,
  });
  m.scope("skin", () => n.draw());
  m.scope("bulkhead", () => {
    // the cab roof standing over the machine room's, closed from behind; the room's walls stand 15 mm proud of the cab's
    const q: Pt[] = SECTION.filter((p) => p[0] >= 3.462).map((p): Pt => [p[1], p[0]]);
    const ring: Pt[] = [...q, ...[...q].reverse().map((p): Pt => [-p[0], p[1]])];
    m.facets("cabRoof", fan(ring).map(([z, y]): Vec3 => [e * CAB, y, z]), [-e, 0, 0]);
    for (const s of [-1, 1]) m.facets("green", fan(rect(CAB_HW - 0.01, SILL, HW, EAVE) as Pt[]).map(([z, y]): Vec3 => [e * CAB, y, s * z]), [e, 0, 0]);
  });
  m.scope("fittings", () => fittings(m, n, e, l));
}

function fittings(m: MeshBuilder, n: CabNose, e: number, l: DntLook): void {
  const off = (lat: number, y: number, o: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o, f.p[2] + f.n[2] * o]; };
  const bar = (mat: string, a: Pt, b: Pt, r: number, o: number, o2 = o, k = 5): void => m.rod(mat, off(a[0], a[1], o), off(b[0], b[1], o2), r, k);
  /** Paint on one half of the face (all its points on one side of the crease). */
  const lay = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => n.decal(mat, polys.flatMap((p) => fan(p)), proud);
  for (const s of [-1, 1])
    m.scope(s < 0 ? "windscreen left" : "windscreen right", () => {
      const [a, b] = [SCREEN.post, SCREEN.out], [y0, y1] = SCREEN.y;
      const q = (k: number, r: number): Pt[] => roundRect(s > 0 ? a + k : -b + k, s > 0 ? b - k : -a - k, y0 + k, y1 - k, r, 2) as Pt[];
      m.scope("frame", () => lay("chrome", [q(0, 0.05)], 0.005));
      m.scope("seal", () => lay("edge", [q(0.018, 0.04)], 0.009));
      m.scope("pane", () => lay("glass", [q(0.036, 0.03)], 0.013));
    });
  m.scope("headlight panel", () => {
    const y = 2.4;
    const box = (a: number, b: number, r: number): Pt[] => roundRect(-a, a, y - b, y + b, r, 1) as Pt[];
    n.plate("chrome", 0, y, roundRect(-0.235, 0.235, -0.115, 0.115, 0.05, 1) as Pt[], 0.016, 0.03);
    // flat before the crease, on the box's own face
    const at: Place = (u, v, d) => [e * (TIP - lerpTable(PROFILE, v) + d * 0.894), v + d * 0.447, -e * u], up: Vec3 = [e * 0.894, 0.447, 0];
    surfaceDecal(m, "edge", at, up, [box(0.215, 0.095, 0.04)], 0.02);
    surfaceDecal(m, "lampHead", at, up, [-0.105, 0.105].map((u) => ngon(12, 0.082, 0, u, y)), 0.025);
  });
  for (const s of [-1, 1])
    for (const [name, lat, lens] of [["lamp", LAMPS.head, "lampHead"], ["tail lamp", LAMPS.tail, "lampRed"]] as Array<[string, number, string]>)
      m.scope(`${name} ${s < 0 ? "left" : "right"}`, () => {
        const r = LAMPS.r, disc = (mat: string, k: number, o: number): void => lay(mat, [ngon(10, r * k, 0, s * lat, LAMPS.y) as Pt[]], o);
        n.plate("edge", s * lat, LAMPS.y, ngon(10, r) as Pt[], 0.03, 0.05);
        disc("chrome", 0.82, 0.034);
        disc(lens, 0.64, 0.038);
      });
  m.scope("number plate", () => {
    const y = 1.462, at = { lat: 0.02, y: 1.7 };
    // upright on its bracket, clear of the face where the foot draws in
    const x = e * (TIP + 0.02), q = (w: number, h: number): Vec3[] => ([[-w, -h], [w, -h], [w, h], [-w, h]] as Pt[]).map(([u, v]): Vec3 => [x, y + v, -e * u]);
    m.slab("white", q(0.45, 0.1), [-e * 0.03, 0, 0]);
    const f: Place = (u, v, d) => [x + e * d, v, -e * u];
    surfaceDecal(m, "plate", f, [e, 0, 0], [rect(-0.438, y - 0.088, 0.438, y + 0.088)], 0.003);
    const h = 0.125, w = wordWidth(l.number, h, INK);
    surfaceDecal(m, "white", f, [e, 0, 0], triples(letters(l.number, -w / 2, y - h / 2, h, false, INK)), 0.006);
    for (const s of [-1, 1]) m.rod("edge", [x - e * 0.25, at.y - 0.24, s * 0.3], [x - e * 0.02, at.y - 0.24, s * 0.3], 0.02, 4);
  });
  // the V on the flat halves of the waist: white, the green field in it, the blue triangle
  m.scope("badge", () => {
    for (const k of [-1, 1]) {
      const q = (p: readonly Pt[]): Pt[] => p.map(([u, y]): Pt => [k * u, y]);
      // its foot lies under the waist's edge, on the slope
      lay("white", [q([[0, 1.57], [0.172, 1.57], [0.235, 1.626], [0, 1.626]]), q([[0, 1.626], [0.235, 1.626], [0.656, BAND[0]], [0.594, BAND[1]], [0, BAND[1]]])], 0.003);
      lay("green", [q([[0, 1.645], [0.603, 2.178], [0, 2.178]])], 0.006);
      lay("blue", [q([[0, 1.715], [0.388, 2.058], [0, 2.058]])], 0.009);
    }
  });
  m.scope("badge letters", () => {
    const q2 = initials(1.963, 0.2);
    lay("white", [...q2.s, ...q2.d], 0.012);
    for (const q of hammers(1.835, 0.12)) lay("edge", [q], 0.012);
  });
  // the ledge under the plate, between the face's foot and the buffers
  m.scope("ledge", () => {
    const q = (y: number): Vec3[] => ([[-1.06, 0.16], [1.06, 0.16], [1.0, 0], [-1.0, 0]] as Pt[]).map(([u, d]): Vec3 => [e * (TIP - 0.04 - d - 0.08 * Math.abs(u)), y, -e * u]);
    m.slab("ledge", q(1.338), [0, -0.022, 0]);
  });
  m.scope("handrails", () => {
    const run = (pts: readonly Pt[]): void => {
      for (let i = 1; i < pts.length; i++) bar("rail", pts[i - 1]!, pts[i]!, 0.016, 0.06, 0.06, 4);
      for (const p of [pts[0]!, pts[pts.length - 1]!]) bar("rail", p, p, 0.014, -0.01, 0.062, 4);
    };
    run([[-0.4, 2.56], [0.4, 2.56]]);
    run([[0.82, 2.55], [1.06, 2.55]]);
    run([[-0.82, 2.55], [-1.1, 2.55], [-1.14, 2.5], [-1.14, 2.24], [-1.14, 1.68]]);
  });
  m.scope("hatches", () => {
    for (const u of [-0.6, 0.59]) {
      const w = 0.006, a = u - 0.14, b = u + 0.14, y0 = 2.3, y1 = 2.54;
      lay("seam", [rect(a, y0, b, y0 + w) as Pt[], rect(a, y1 - w, b, y1) as Pt[], rect(a, y0, a + w, y1) as Pt[], rect(b - w, y0, b, y1) as Pt[]], 0.012);
    }
  });
  m.scope("wipers", () => {
    for (const u of [-0.58, 0.6]) {
      n.plate("edge", u, 2.545, rect(-0.03, -0.035, 0.03, 0.035) as Pt[], 0.04, 0.05);
      bar("edge", [u, 2.55], [u + 0.25, 2.86], 0.013, 0.05, 0.035, 3);
      bar("edge", [u + 0.17, 2.76], [u + 0.45, 3.12], 0.014, 0.028, 0.028, 3);
    }
  });
  m.scope("rain gutter", () => {
    for (const s of [-1, 1]) for (const [a, b] of [[0, 1.12], [1.12, 1.36]] as Pt[]) bar("seam", [s * a, 3.47], [s * b, 3.47], 0.011, 0.012, 0.012, 4);
  });
}

// --- the sides ------------------------------------------------------------------------

const quadFacets = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);

/** The paint at (x, y) of a side's wall. */
function paintAt(x: number, y: number): string {
  const a = Math.abs(x);
  const inner = 1.15 + 0.658 * a, outer = 0.89 + 0.656 * a;
  if (y >= outer && y <= BAND[1] && y <= inner) return "white";
  if (y > inner && y < 1.945 && y > 1.2 + 0.658 * a) return "blue";
  if (a > 1.5 && y > BAND[0] && y < BAND[1]) return "white";
  if (a > 1.5 && y <= BAND[0] && y > blackFoot(x)) return "field";
  return "green";
}

/** The paint's edges on a side as |x| at height y: the badge field's, the white V's inner and outer, the black wedge's foot. */
const EDGES: ReadonlyArray<(y: number) => number> = [(y) => (y - 1.2) / 0.658, (y) => (y - 1.15) / 0.658, (y) => (y - 0.89) / 0.656, (y) => Math.max((y - 0.89) / 0.656, 8.6 - (y - BLACK_Y) / WEDGE)];

/** One rib along the wall between two x at height y, painted as the wall behind it and cut along the paint's edges. */
function rib(m: MeshBuilder, s: number, z: number, x0: number, x1: number, y: number): void {
  const h = 0.024, d = 0.016;
  const cuts: Array<(v: number) => number> = [() => x0, () => x1];
  for (const f of EDGES) for (const k of [-1, 1]) if (f(y) > 0) cuts.push((v) => Math.min(x1, Math.max(x0, k * Math.max(0, f(v)))));
  cuts.sort((p, q) => p(y) - q(y));
  const draw = (a: (v: number) => number, b: (v: number) => number, k: string): void => {
    quadFacets(m, k, [a(y - h), y - h, s * z], [b(y - h), y - h, s * z], [b(y), y, s * (z + d)], [a(y), y, s * (z + d)], [0, -0.6, s]);
    quadFacets(m, k, [a(y), y, s * (z + d)], [b(y), y, s * (z + d)], [b(y + h), y + h, s * z], [a(y + h), y + h, s * z], [0, 0.6, s]);
  };
  let from = cuts[0]!, mat = "";
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1]!, b = cuts[i]!;
    if (b(y) - a(y) < 0.01) continue;
    const k = paintAt((a(y) + b(y)) / 2, y);
    if (k !== mat) {
      if (mat) draw(from, a, mat);
      from = a;
      mat = k;
    }
  }
  draw(from, () => x1, mat);
}

/** x0..x1 without the gaps. */
function without(x0: number, x1: number, gaps: ReadonlyArray<readonly [number, number]>): Pt[] {
  const out: Pt[] = [];
  let a = x0;
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (g1 <= a || g0 >= x1) continue;
    if (g0 > a + 0.03) out.push([a, g0]);
    a = Math.max(a, g1);
  }
  if (x1 > a + 0.03) out.push([a, x1]);
  return out;
}

/** The small letters of the wordmark: strokes in a unit box, x-height 0.7. */
const SMALL: Record<string, { w: number; lines: ReadonlyArray<ReadonlyArray<Pt>> }> = {
  o: { w: 0.5, lines: [[[0.12, 0], [0, 0.14], [0, 0.56], [0.12, 0.7], [0.38, 0.7], [0.5, 0.56], [0.5, 0.14], [0.38, 0], [0.12, 0]]] },
  l: { w: 0.06, lines: [[[0.03, 0], [0.03, 1]]] },
  e: { w: 0.5, lines: [[[0, 0.36], [0.5, 0.36], [0.5, 0.56], [0.38, 0.7], [0.12, 0.7], [0, 0.56], [0, 0.14], [0.12, 0], [0.5, 0.04]]] },
  j: { w: 0.14, lines: [[[0.14, 0.7], [0.14, -0.14], [0, -0.24]], [[0.14, 0.86], [0.14, 0.98]]] },
  v: { w: 0.48, lines: [[[0, 0.7], [0.24, 0], [0.48, 0.7]]] },
  a: { w: 0.46, lines: [[[0.04, 0.68], [0.34, 0.7], [0.46, 0.56], [0.46, 0]], [[0.46, 0.4], [0.1, 0.38], [0, 0.2], [0.1, 0], [0.46, 0.08]]] },
  "\u00E1": { w: 0.46, lines: [[[0.04, 0.68], [0.34, 0.7], [0.46, 0.56], [0.46, 0]], [[0.46, 0.4], [0.1, 0.38], [0, 0.2], [0.1, 0], [0.46, 0.08]], [[0.2, 0.84], [0.38, 1.02]]] },
  d: { w: 0.5, lines: [[[0.5, 0], [0.5, 1]], [[0.5, 0.6], [0.12, 0.7], [0, 0.56], [0, 0.14], [0.12, 0], [0.5, 0.08]]] },
  p: { w: 0.5, lines: [[[0, -0.26], [0, 0.7]], [[0, 0.6], [0.38, 0.7], [0.5, 0.56], [0.5, 0.14], [0.38, 0], [0, 0.08]]] },
  r: { w: 0.32, lines: [[[0, 0], [0, 0.7]], [[0, 0.5], [0.14, 0.68], [0.32, 0.68]]] },
  s: { w: 0.44, lines: [[[0.42, 0.62], [0.1, 0.7], [0, 0.54], [0.44, 0.2], [0.34, 0], [0, 0.07]]] },
  ".": { w: 0.1, lines: [[[0.05, 0], [0.05, 0.12]]] },
  "-": { w: 0.3, lines: [[[0, 0.36], [0.3, 0.36]]] },
  " ": { w: 0.2, lines: [] },
};
const WORD = "SD-Kolejov\u00E1 doprava a.s.";

/** The wordmark from u0 to the reader's right, h the capitals' height, the baseline y. */
function wordmark(u0: number, y: number, h: number): Ring[] {
  const out: Ring[] = [], w = 0.135 * h, style = { width: 0.66, weight: 0.135, gap: 0 };
  let u = u0;
  for (const ch of WORD) {
    const g = SMALL[ch];
    if (!g) {
      out.push(...triples(letters(ch, u, y, h, false, style)));
      u += wordWidth(ch, h, style) + 0.17 * h;
      continue;
    }
    for (const line of g.lines) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]!, b = line[i]!;
      const p: Pt = [u + w / 2 + a[0] * h, y + a[1] * h + w / 2], q: Pt = [u + w / 2 + b[0] * h, y + b[1] * h + w / 2];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]), k = (0.3 * w) / len;
      out.push(stroke([p[0] - (q[0] - p[0]) * k, p[1] - (q[1] - p[1]) * k], [q[0] + (q[0] - p[0]) * k, q[1] + (q[1] - p[1]) * k], w));
    }
    u += g.w * h + w + 0.14 * h;
  }
  return out;
}
/** The wordmark's place: from the V toward the reader's right. */
const TEXT = { from: 1.02, to: 5.1, y: 1.235, h: 0.235 } as const;

/** The machine room's side s: the painted wall, ribs, hatches and badge, the windows or the grilles. */
function machineRoom(m: MeshBuilder, l: DntLook, s: number): void {
  const at: Place = (x, y, d) => [x, y, s * (HW + d)], n: Vec3 = [0, 0, s];
  /** Read from outside: u to the reader's right. */
  const read: Place = (u, y, d) => [s * u, y, s * (HW + d)];
  const X = CAB, [b0, b1] = BAND;
  m.scope("paint", () => {
    for (const e of [-1, 1]) {
      const q = (r: Ring): Ring => r.map(([x, y]): [number, number] => [e * x, y]);
      surfaceDecal(m, "white", at, n, [q([[X, b0], [X, b1], [1.55, b1], [1.7, b0]]), q([[1.55, b1], [1.7, b0], [0, 0.89], [0, 1.15]])], 0.003);
      surfaceDecal(m, "field", at, n, [q([[1.71, b0], [X, b0], [X, blackFoot(X)]])], 0.003);
    }
    surfaceDecal(m, "blue", at, n, [[[-1.13, 1.945], [1.13, 1.945], [0, 1.2]]], 0.003);
  });
  m.scope("ribs", () => {
    const text: Pt = s > 0 ? [TEXT.from, TEXT.to] : [-TEXT.to, -TEXT.from];
    for (let k = -3; k < 13; k++) {
      const y = 1.73 + 0.1336 * k, gaps: Pt[] = [];
      if (s < 0 && y > 2.2) continue;
      if (y > 1.72 && y < 2.18) gaps.push([-0.5, 0.5]);
      if (y > 1.36 && y < 1.6) gaps.push([-0.12, 0.12]);
      if (k < 0) gaps.push([-9, -4.15], [4.15, 9]);
      if (y < 1.5) gaps.push(text);
      if (s > 0) for (const w of WINDOWS) if (y > w.y[0] - 0.03 && y < w.y[1] + 0.03) gaps.push([w.x[0] - 0.05, w.x[1] + 0.05]);
      for (const [a, b] of without(-6.92, 6.92, gaps)) rib(m, s, HW, a, b, y);
    }
  });
  const pane = (name: string, x: Pt, y: Pt): void => m.scope(name, () => {
    m.scope("frame", () => surfacePanel(m, "edge", at, n, roundRect(x[0], x[1], y[0], y[1], 0.05, 1), -0.01, 0.02));
    m.scope("pane", () => surfacePanel(m, "glass", at, n, roundRect(x[0] + 0.025, x[1] - 0.025, y[0] + 0.025, y[1] - 0.025, 0.035, 1), 0, 0.024));
  });
  if (s > 0) WINDOWS.forEach((w, i) => m.scope(`window ${i + 1}`, () => {
    if (w.y[1] > 3.2) pane("light", w.x, w.y);
    else {
      pane("lower light", w.x, [w.y[0], 2.898]);
      pane("upper light", w.x, [2.957, w.y[1]]);
    }
  }));
  else GRILLES.forEach((xc, i) => {
    for (const [name, [y0, y1]] of [["upper", GRILLE.upper], ["lower", GRILLE.lower]] as Array<[string, readonly [number, number]]>)
      m.scope(`grille ${i + 1} ${name}`, () => {
        for (const k of [-1, 1]) {
          const a = k < 0 ? xc - GRILLE.half : xc + 0.03, b = a + GRILLE.half - 0.03;
          m.scope("frame", () => surfaceDecal(m, "grilleFrame", at, n, [rect(a, y0, b, y1)], 0.022));
          m.scope("louvre", () => surfaceDecal(m, "mesh", at, n, [rect(a + 0.045, y0 + 0.05, b - 0.045, y1 - 0.045)], 0.026));
          m.scope("slats", () => {
            // fine upright slats, one light mullion in the middle
            const c0 = (a + b) / 2, bars: Ring[] = [];
            for (let j = 1; j < 6; j++) if (j !== 3) { const x = a + 0.045 + ((b - a - 0.09) * j) / 6; bars.push(rect(x - 0.011, y0 + 0.05, x + 0.011, y1 - 0.045)); }
            surfaceDecal(m, "slat", at, n, bars, 0.029);
            surfaceDecal(m, "grilleFrame", at, n, [rect(c0 - 0.011, y0 + 0.05, c0 + 0.011, y1 - 0.045)], 0.03);
          });
        }
      });
  });
  m.scope("hatches", () => {
    const w = 0.01, seams: Ring[] = [], locks: Ring[] = [];
    for (const e of [-1, 1]) for (const [p, q] of [[5.76, 6.8], [4.26, 5.31]] as Pt[]) {
      const [a, b] = e > 0 ? [p, q] : [-q, -p];
      seams.push(rect(a, 1.255, a + w, 1.63), rect(b - w, 1.255, b, 1.63), rect(a + w, 1.62, b - w, 1.63));
      for (const x of [a + 0.13, b - 0.13]) locks.push(ngon(6, 0.045, 0, x, 1.44).map(([u, v]): [number, number] => [u, 1.44 + (v - 1.44) * 1.7]));
    }
    surfaceDecal(m, "seam", at, n, seams, 0.005);
    surfaceDecal(m, "edge", at, n, locks, 0.006);
    // the line between the wall and the frame, the jacking points over the outer bogies
    surfaceDecal(m, "seam", at, n, without(-CAB, CAB, [[-0.62, 0.62]]).map(([a, b]) => rect(a, SILL - 0.006, b, SILL + 0.006)), 0.004);
    for (const x of [-5.5, 5.5]) { const q = ngon(8, 0.07, 0, x, 1.083); m.sweep("green", "z", q, s * (HW - 0.01), q, s * (HW + 0.06), true); surfaceDecal(m, "edge", at, n, [ngon(8, 0.035, 0, x, 1.083)], 0.063); }
  });
  m.scope("badge letters", () => {
    const q = initials(1.735, 0.42);
    surfaceDecal(m, "white", read, n, [...q.s, ...q.d], 0.008);
    surfaceDecal(m, "edge", read, n, hammers(1.5, 0.2), 0.008);
  });
  m.scope("wordmark", () => surfaceDecal(m, "white", read, n, wordmark(TEXT.from, TEXT.y, TEXT.h), 0.009));
  m.scope("number plate", () => {
    const u0 = -1.62, u1 = -0.72, y0 = 0.89, y1 = 1.1, h = 0.13, w = wordWidth(l.number, h, INK);
    surfacePanel(m, "white", read, n, rect(u0, y0, u1, y1), -0.01, 0.012);
    surfaceDecal(m, "plate", read, n, [rect(u0 + 0.012, y0 + 0.012, u1 - 0.012, y1 - 0.012)], 0.015);
    surfaceDecal(m, "white", read, n, triples(letters(l.number, (u0 + u1 - w) / 2, (y0 + y1 - h) / 2, h, false, INK)), 0.018);
    surfaceDecal(m, "plate", read, n, [rect(-0.66, 0.95, -0.46, 1.08)], 0.004);
  });
  m.scope("small lettering", () => {
    surfaceDecal(m, "white", read, n, [rect(5.75, 1.1, 6.35, 1.12), rect(5.95, 1.05, 6.35, 1.07), rect(6.1, 1.0, 6.35, 1.02), rect(6.45, 1.03, 6.68, 1.13), rect(1.5, 0.98, 1.72, 1.12), rect(-3.6, 1.04, -3.42, 1.06), rect(-3.6, 0.98, -3.42, 1.0)], 0.004);
    surfaceDecal(m, "seam", read, n, [rect(6.47, 1.05, 6.66, 1.11), rect(1.52, 1.04, 1.7, 1.06)], 0.006);
    // the maker's badge at the ribs' end
    surfacePanel(m, "badge", read, n, rect(6.99, 1.33, 7.29, 1.64), -0.01, 0.012);
    surfaceDecal(m, "chrome", read, n, [ngon(10, 0.1, 0, 7.14, 1.485)], 0.015);
    surfaceDecal(m, "badge", read, n, [ngon(10, 0.078, 0, 7.14, 1.485)], 0.018);
  });
  m.scope("roof edge", () => {
    // two ribs along each sheet of the sloping roof edge
    const slope = (HW - DECK_HW) / (DECK - EAVE), up = slope, w = (y: number): number => HW - (y - EAVE) * slope;
    const on: Place = (x, y, d) => [x, y + d * up, s * (w(y) + d)];
    const lines: Ring[] = [], joints: Ring[] = [];
    for (const [a, b] of [[-6.95, -4.41], [-4.04, -1.28], [-1, 1], [1.28, 4.04], [4.41, 6.95]] as Pt[]) for (const y of [3.6, 3.73]) lines.push(rect(a, y - 0.012, b, y + 0.012));
    for (const x of [-4.22, -1.14, 1.14, 4.22]) joints.push(rect(x - 0.007, EAVE + 0.01, x + 0.007, DECK - 0.01));
    surfaceDecal(m, "cantLine", on, [0, up, s], lines, 0.006);
    surfaceDecal(m, "cantLine", on, [0, up, s], joints, 0.005);
  });
}

function shell(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      quadFacets(m, "green", [-CAB, FOOT, s * HW], [CAB, FOOT, s * HW], [CAB, EAVE, s * HW], [-CAB, EAVE, s * HW], [0, 0, s]);
      quadFacets(m, "cant", [-CAB, EAVE, s * HW], [CAB, EAVE, s * HW], [CAB, DECK, s * DECK_HW], [-CAB, DECK, s * DECK_HW], [0, 1, s]);
    });
  m.scope("deck", () => m.cap("deck", [[-CAB, -DECK_HW], [-CAB, DECK_HW], [CAB, DECK_HW], [CAB, -DECK_HW]], DECK));
  m.scope("floor", () => m.cap("frame", [[-CAB, -HW], [-CAB, HW], [CAB, HW], [CAB, -HW]], FOOT, false));
  for (const e of [1, -1])
    m.scope(e > 0 ? "front frame" : "rear frame", () => {
      const r = 0.34, half: Pt[] = [[CAB, HW]];
      for (let i = 0; i <= 4; i++) half.push([FRAME_X - r + r * Math.sin((i * Math.PI) / 8), HW - r + r * Math.cos((i * Math.PI) / 8)]);
      const ring: Pt[] = [...half, ...[...half].reverse().map((p): Pt => [p[0], -p[1]])].map((p): Pt => [e * p[0], p[1]]);
      for (let i = 0; i + 1 < ring.length; i++) {
        const a = ring[i]!, b = ring[i + 1]!, mid: Vec3 = [(a[0] + b[0]) / 2 - e * 8, 0, (a[1] + b[1]) / 2];
        quadFacets(m, "green", [a[0], FOOT, a[1]], [b[0], FOOT, b[1]], [b[0], SILL, b[1]], [a[0], SILL, a[1]], mid);
      }
      m.facets("green", fan(ring).map(([x, z]): Vec3 => [x, SILL, z]), [0, 1, 0]);
      m.facets("frame", fan(ring).map(([x, z]): Vec3 => [x, FOOT, z]), [0, -1, 0]);
    });
}

/** A cab's side: the entrance on the left of each end as the driver looks out, two windows on the other; ribs, posts, mirrors. */
function cabSide(m: MeshBuilder, l: DntLook, s: number, e: number): void {
  const at: Place = (x, y, d) => [x, y, s * (CAB_HW + d)], n: Vec3 = [0, 0, s];
  const door = s === -e;
  const box = (a: number, b: number, y0: number, y1: number): Ring => (e > 0 ? rect(a, y0, b, y1) : rect(-b, y0, -a, y1));
  const poly = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([x, y]): [number, number] => [e * x, y]);
  const pane = (name: string, q: (k: number) => Ring): void => m.scope(name, () => {
    m.scope("frame", () => surfacePanel(m, "edge", at, n, q(0), -0.01, 0.014));
    m.scope("pane", () => surfacePanel(m, "glass", at, n, q(0.025), 0, 0.018));
  });
  const [y0, y1] = [2.645, 3.34];
  // the quarter light's raked edge runs with the face
  const foot = door ? 8.605 : 8.636;
  pane("cab window", (k) => poly([[foot + k, y0 + k], [9.105 - 1.62 * k, y0 + k], [8.79 - 0.62 * k, y1 - k], [foot + k, y1 - k]]));
  m.scope("ribs", () => {
    for (let k = 0; k < 9; k++) {
      const y = 1.478 + 0.1336 * k, end = Math.min(9.24, TIP - sideFrom(y) - 0.03);
      const gaps: Pt[] = door ? [[7.4, 8.56]] : [[7.755, 7.845], [8.6, 8.69]];
      for (const [a, b] of without(7.47, end, gaps)) rib(m, s, CAB_HW, e > 0 ? a : -b, e > 0 ? b : -a, y);
    }
  });
  const posts: Pt = door ? [7.646, 8.511] : [7.8, 8.643];
  const [p0, p1] = door ? [1.41, 3.43] : [1.383, 2.62];
  m.scope("handrails", () => {
    for (const x of posts) {
      const [a, b] = e > 0 ? [x - 0.018, x + 0.018] : [-x - 0.018, -x + 0.018];
      block(m, "rail", a, b, p0, p1, ...side(s, CAB_HW + 0.05, CAB_HW + 0.085));
      for (const y of [p0 + 0.03, p1 - 0.03]) m.rod("rail", at(e * x, y, -0.01), at(e * x, y, 0.06), 0.014, 4, false);
    }
    if (!door) for (const y of [p0 + 0.06, p1 - 0.2]) m.rod("rail", at(e * posts[0], y, 0.068), at(e * posts[1], y, 0.068), 0.012, 4, false);
  });
  if (door) {
    m.scope("door", () => {
      const [a, b, c, d] = [7.732, 8.42, 1.64, 3.41], w = 0.014;
      m.scope("joint", () => surfaceDecal(m, "seam", at, n, [box(a, a + w, c, d), box(b - w, b, c, d), box(a + w, b - w, c, c + w), box(a + w, b - w, d - w, d), box(a - 0.03, b + 0.03, d + 0.02, d + 0.035)], 0.004));
      pane("window", (k) => { const q = box(7.807 + k, 8.343 - k, 2.645 + k, 3.33 - k); return roundRect(q[0]![0], q[1]![0], q[0]![1], q[2]![1], 0.04, 1); });
      m.scope("handle", () => m.rod("chrome", at(e * 7.8, 2.32, 0.03), at(e * 7.93, 2.32, 0.03), 0.012, 4));
    });
    m.scope("step niches", () => {
      surfaceDecal(m, "recess", at, n, [box(7.84, 8.31, 1.37, 1.51)], 0.004);
      surfaceDecal(m, "recess", (x, y, d) => [x, y, s * (HW + d)], n, [box(7.84, 8.31, 1.02, 1.16)], 0.004);
    });
  } else {
    pane("sliding window", (k) => { const q = box(7.995 + k, 8.458 - k, y0 + k, y1 - k); return roundRect(q[0]![0], q[1]![0], q[0]![1], q[2]![1], 0.04, 1); });
    m.scope("first aid", () => {
      surfaceDecal(m, "badgeGreen", at, n, [box(7.56, 7.66, 1.7, 1.88)], 0.02);
      surfaceDecal(m, "white", at, n, [box(7.6, 7.62, 1.73, 1.85), box(7.575, 7.645, 1.78, 1.8)], 0.022);
    });
  }
  m.scope("mirrors", () => {
    // the large hinged one at the pillar, the small round one on its stalk
    const x = 8.56, z = side(s, CAB_HW + 0.02, CAB_HW + 0.08);
    if (!door) {
      block(m, "mirror", ...(e > 0 ? ([x - 0.13, x + 0.1] as Pt) : ([-x - 0.1, -x + 0.13] as Pt)), 2.98, 3.4, ...z);
      m.rod("rail", at(e * (x + 0.08), 2.62, 0.05), at(e * (x + 0.08), 3.44, 0.05), 0.012, 4, false);
      const q = ngon(10, 0.1, 0, e * 7.58, 3.06).map(([u, v]): [number, number] => [u, 3.06 + (v - 3.06) * 1.35]);
      m.sweep("mirror", "z", q, s * (CAB_HW + 0.045), q, s * (CAB_HW + 0.075));
      m.rod("rail", at(e * 7.6, 2.93, 0.06), at(e * 7.8, 2.6, 0.06), 0.01, 4, false);
    }
  });
  m.scope("cab digit", () => {
    const text = e > 0 ? "2" : "1", h = l.digitHigh || door ? 0.15 : 0.11, w = wordWidth(text, h, INK);
    const x = l.digitHigh ? 7.17 : door ? 7.2 : 8.93, y = l.digitHigh ? 3.02 : door ? 3.02 : 1.3, z = x < CAB ? HW : CAB_HW;
    surfaceDecal(m, "white", (u, v, d) => [s * u, v, s * (z + d)], n, triples(letters(text, s * e * x - w / 2, y, h, false, INK)), 0.004);
  });
}

export function dnt184Body(m: MeshBuilder, l: DntLook): void {
  const shared: NoseScan = { memo: new Map(), scanCols: new Map() };
  m.scope("shell", () => shell(m));
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => drawFace(m, e, l, shared));
  m.scope("sides", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        machineRoom(m, l, s);
        for (const e of [1, -1]) m.scope(e > 0 ? "cab front" : "cab rear", () => cabSide(m, l, s, e));
      });
  });
}
