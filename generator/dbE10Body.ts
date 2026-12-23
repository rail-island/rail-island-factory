// The body of the DB class E 10.1 / 110 (dbE10.ts) in its early box shape, the "Kasten" (E 10 101-287), measured
// through the solved cameras of four photographs of Kasten units (assets/db-e10/SOURCES.md, "Measured on photographs"):
// a bowed front with rounded corners, upright below the waist and leaning back over it; two low rounded windscreens
// under a deep brow; a big round lamp standing proud on the roof's edge; lamps on drums; upright sides whose lower edge
// sweeps down behind each front corner; six ventilators and one window a side, alike on both sides.
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { CabNose, inRoundRect, type NoseLayer, type NoseScan, type Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";

/** The front's foremost plane, how far behind it the face meets the straight body, and that place along the car. */
export const TIP = 7.6, JOIN = 0.9, BODY = TIP - JOIN;
/** The front's foot, the body's lower edge between the bogies, the gutter under the roof's edge, the crown. */
export const LOW = 0.885, FOOT = 1.13, EAVES = 3.5, CROWN = 3.86;
/** Half the width by height: upright sides, a rounded roof. */
export const HALF = 1.47;
export const SECTION: Pt[] = [[LOW, HALF], [EAVES, HALF], [3.57, 1.445], [3.65, 1.36], [3.73, 1.18], [3.8, 0.86], [3.84, 0.52], [CROWN, 0.2]];
const hwAt = (y: number): number => lerpTable(SECTION, y);
/** The body's lower edge behind a front corner, [|x|, y]. */
export const SWEEP: ReadonlyArray<Pt> = [[5.1, FOOT], [5.6, 1.11], [6.0, 1.075], [6.45, 0.99], [BODY, 0.92]];

/** The seven openings between the cab doors, |x| of each edge from the outermost in, and their heights. */
export const BAY_EDGES = [5.2, 4.01, 3.65, 2.467, 2.112, 0.92, 0.584] as const;
export const BAY_Y: Pt = [2.775, 3.423];
/** The windscreens: lateral span at the foot and at the head, foot and head. */
export const SCREEN = { foot: [0.15, 1.072], head: [0.182, 1.045], y: [2.81, 3.42], r: 0.12 } as const;
/** Lamps: |z|, the single headlamp's height, the pair's, the roof lamp's place. */
export const LAMPS = { z: 0.894, single: 2.018, head: 1.813, tail: 2.102, top: [7.262, 3.7] } as const;
/** The cab door: its window, the two rails beside it and their lower ends. */
export const DOOR = { window: [5.72, 6.265], y: [2.8, 3.385], rails: [5.62, 6.32], foot: 1.41 } as const;
/** The white band under the lamps, the lip's height over it, the rail under the windscreens. */
export const BAND: Pt = [1.657, 1.73];
const LIP = 1.79, RAIL = 2.665;
/** The beam between the buffers as it shows on the front: half width and head. */
const BEAM = { hw: 1.085, y: 1.23 } as const;

export interface E10Look {
  /** The body's paint by height, from the front's foot to the crown. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  /** The paint over the gutter on top (the crown's). */
  roof: string;
  /** What is bolted on in the body's paint: the gutters, the front's rail, grab irons. */
  trim: string;
  /** The gutter: straight right round the roof's edge, or a bow over the windscreens and one over each door. */
  gutter: "straight" | "bows";
  /** The white lip and the rail round the front, as delivered. */
  rails: boolean;
  /** One large lamp with the red glass inside it, or a red lamp over a white one on a common plate. */
  lamps: "single" | "pair";
  /** The lamps' drums and rims. */
  drum: string;
  rim: string;
  /** Horizontal louvres, or upright mesh in a flat frame. */
  vents: "louvres" | "mesh";
  /** The strip of another colour behind the ventilators. */
  windowBand?: string;
  /** Paint on the front: the pointed bib under the windscreens, or the white field either side of the badge. */
  front?: "bib" | "field";
  /** The badge on the front, [height, letters' kind], and on the sides. */
  frontBadge?: { w: number; h: number; y: number; edge?: string; frame: string; field: string; ink: string };
  sideBadge: { w: number; h: number; y: number; edge?: string; frame: string; field: string; ink: string };
  /** The dark beam between the buffers. */
  beam?: string;
  ink: string;
  number: string;
  /** The front number's centre, foot and height; the sides'; the cab digit's place. */
  frontNumber: { z: number; y: number; h: number };
  sideNumber: { y: number; h: number };
  digit: { x: number; y: number };
}

export const BODY_PALETTE: Record<string, MaterialSpec> = {
  seam: { color: "#2a2d31", roughness: 0.8 },
  rail: { color: "#c9ccc9", metallic: 0.3, roughness: 0.4 },
  silver: { color: "#b9bdbd", metallic: 0.3, roughness: 0.45 },
  well: { color: "#17181a", roughness: 0.85 },
};

const INK = { width: 0.62, weight: 0.17, gap: 0.17 };

const fan = (poly: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!);
  return out;
};
const triples = (tris: ReadonlyArray<readonly [number, number]>): Pt[][] => {
  const out: Pt[][] = [];
  for (let i = 0; i + 2 < tris.length; i += 3) out.push([[tris[i]![0], tris[i]![1]], [tris[i + 1]![0], tris[i + 1]![1]], [tris[i + 2]![0], tris[i + 2]![1]]]);
  return out;
};

/** The badge's "DB", h high about (0, 0): stems, bars and the bowls' rounded corners as convex pieces. */
function dbLetters(h: number): Pt[][] {
  const t = 0.2 * h, out: Pt[][] = [];
  const box = (a: number, b: number, c: number, d: number): void => { out.push([[a, b], [c, b], [c, d], [a, d]]); };
  const bowl = (x0: number, x1: number, y0: number, y1: number, R: number, n: number): void => {
    box(x0, y1 - t, x1 - R, y1);
    box(x0, y0, x1 - R, y0 + t);
    if (y1 - y0 > 2 * R + 1e-6) box(x1 - t, y0 + R, x1, y1 - R);
    for (const k of [1, -1]) for (let i = 0; i < n; i++) {
      const cy = k > 0 ? y1 - R : y0 + R;
      const at = (j: number, q: number): Pt => { const a = (j * Math.PI) / (2 * n); return [x1 - R + q * Math.sin(a), cy + k * q * Math.cos(a)]; };
      out.push([at(i, R - t), at(i, R), at(i + 1, R), at(i + 1, R - t)]);
    }
  };
  const w = 0.74 * h, gap = 0.12 * h, x = -w - gap / 2, b = gap / 2;
  box(x, -h / 2, x + t, h / 2);
  bowl(x + t, x + w, -h / 2, h / 2, 0.36 * h, 3);
  box(b, -h / 2, b + t, h / 2);
  bowl(b + t, b + w * 0.95, -t / 2, h / 2, 0.27 * h, 2);
  bowl(b + t, b + w, -h / 2, t / 2, 0.27 * h, 2);
  return out;
}

interface Piece { mat: string; step: number; polys: Pt[][] }
/** The DB badge about (0, 0), u to the reader's right: its convex pieces by paint, each a step higher. */
function badge(b: E10Look["sideBadge"]): Piece[] {
  const { w, h } = b;
  const rr = (k: number, r: number): Pt[] => roundRect(-w / 2 + k * h, w / 2 - k * h, -h / 2 + k * h, h / 2 - k * h, r * h, 3) as Pt[];
  const out: Piece[] = [];
  if (b.edge) out.push({ mat: b.edge, step: 0, polys: [rr(0, 0.16)] });
  const k = b.edge ? 0.035 : 0;
  out.push({ mat: b.frame, step: 1, polys: [rr(k, 0.14)] });
  if (b.field === b.frame) out.push({ mat: b.ink, step: 2, polys: [rr(k + 0.055, 0.1)] }, { mat: b.field, step: 3, polys: [rr(k + 0.12, 0.07)] });
  else out.push({ mat: b.field, step: 2, polys: [rr(k + 0.085, 0.08)] });
  out.push({ mat: b.ink, step: 4, polys: dbLetters(h * 0.56) });
  return out;
}

// --- the ends ------------------------------------------------------------------------

/** The face on the centre line, d behind the tip by height: upright to the waist, leaning back over it, the brow's round. */
const PROFILE: Pt[] = [[LOW, 0], [1.8, 0.005], [2.45, 0.075], [2.81, 0.15], [3.42, 0.268], [EAVES, 0.287], [3.57, 0.32], [3.65, 0.375], [3.73, 0.46], [3.8, 0.58], [3.84, 0.71], [CROWN, JOIN]];
const ROWS = [LOW, 1.8, 2.45, 2.81, 3.42, EAVES, 3.57, 3.65, 3.74, 3.81, CROWN];
/** The front's bow: its flat's edges this much behind its middle. */
const BOW = 0.085;

/** The bib: the outline's foot at a lateral place, from its shoulders down to the point on the centre line. */
const BIB = { hw: 1.1, head: 2.735, shoulder: 2.385, point: 2.065 } as const;

function faceLayers(l: E10Look): NoseLayer[] {
  // the roof's paint starts behind the gutter, clear of the row at the eaves: a boundary on a row leaves empty slivers
  const edge = (y: number): number => (y === EAVES ? EAVES + 0.012 : y);
  const out: NoseLayer[] = l.bands.slice(1).map(([a, b, mat]) => [edge(a), edge(b), mat] as const).map(([y0, y1, mat], i): NoseLayer => ({ mat, name: `paint ${i + 2}`, where: { y: [y0, y1] }, inside: (q) => q.y >= y0 && q.y <= y1 }));
  if (l.beam) out.push({ mat: l.beam, name: "beam", where: { face: true, y: [LOW, BEAM.y] }, inside: (q) => Math.abs(q.lat) <= BEAM.hw && q.y <= BEAM.y });
  // the panes narrow a little to their heads; a black rubber round each
  const [y0, y1] = SCREEN.y;
  for (const [mat, grow] of [["rubber", 0.036], ["glass", 0]] as Array<[string, number]>) for (const s of [-1, 1])
    out.push({
      mat, name: `windscreen ${s < 0 ? "left" : "right"}${mat === "glass" ? "" : " rim"}`, where: { face: true, y: [y0 - grow, y1 + grow] },
      inside: (q) => {
        const k = (q.y - y0) / (y1 - y0), a = SCREEN.foot[0] + (SCREEN.head[0] - SCREEN.foot[0]) * k - grow, b = SCREEN.foot[1] + (SCREEN.head[1] - SCREEN.foot[1]) * k + grow;
        return Math.abs(q.u) <= 2 && inRoundRect(s * q.lat, q.y, (a + b) / 2, (y0 + y1) / 2, (b - a) / 2, (y1 - y0) / 2 + grow, SCREEN.r + grow);
      },
    });
  return out;
}

function drawFace(m: MeshBuilder, e: number, l: E10Look, shared: NoseScan): void {
  const n = new CabNose(m, {
    e, xTip: TIP, dJoin: JOIN, dSide: 0.72, profile: PROFILE, half: SECTION, rows: ROWS, bulge: BOW,
    corner: [[LOW, 0.5], [2.4, 0.48], [3.42, 0.4], [EAVES, 0.4], [3.65, 0.42], [CROWN, 0.19]],
    cornerDepth: [[LOW, 0.46], [2.4, 0.44], [3.42, 0.36], [3.65, 0.3], [3.8, 0.2], [CROWN, 0.05]],
    base: l.bands[0]![2], layers: faceLayers(l), cols: [1, 4, 1, 1], tolerance: 0.03, capTop: l.roof, noBottomCap: true, shared,
  });
  m.scope("skin", () => n.draw());
  // the front's foot, closed from below, and the bulkhead behind it
  m.scope("underside", () => {
    const us = [-4, -3, -2, -1.75, -1.5, -1.25, -1, -0.5, 0, 0.5, 1, 1.25, 1.5, 1.75, 2, 3, 4];
    m.facets("frame", fan(us.map((u): Pt => { const p = n.at(u, LOW).p; return [p[0], p[2]]; })).map(([x, z]): Vec3 => [x, LOW, z]), [0, -1, 0]);
    m.facets("frame", ([[LOW, -HALF], [LOW, HALF], [FOOT, HALF], [LOW, -HALF], [FOOT, HALF], [FOOT, -HALF]] as Pt[]).map(([y, z]): Vec3 => [e * BODY, y, z]), [-e, 0, 0]);
  });
  m.scope("fittings", () => fittings(m, n, e, l));
}

function fittings(m: MeshBuilder, n: CabNose, e: number, l: E10Look): void {
  const off = (lat: number, y: number, o: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o, f.p[2] + f.n[2] * o]; };
  const bar = (mat: string, a: Pt, b: Pt, r: number, o: number, o2 = o, k = 5): void => m.rod(mat, off(a[0], a[1], o), off(b[0], b[1], o2), r, k, k > 4);
  const run = (mat: string, pts: readonly Vec3[], r: number, k: number): void => { for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, k, i === 1 || i === pts.length - 1); };
  /** A grab iron: its bar off the skin on two feet. */
  const iron = (mat: string, a: Pt, b: Pt): void => {
    bar(mat, a, b, 0.014, 0.06, 0.06, 4);
    for (const p of [a, b]) bar(mat, p, p, 0.012, -0.01, 0.065, 4);
  };
  const lay = (mat: string, polys: readonly Pt[][], proud: number): void => n.decal(mat, polys.flatMap((p) => fan(p)), proud);
  const box = (w: number, h: number): Pt[] => rect(-w / 2, -h / 2, w / 2, h / 2) as Pt[];
  // the white paint in strips narrow enough to follow the bow, the bib broken where the face starts to lean more
  if (l.front === "field") m.scope("white field", () => lay("white", [-0.735, -0.49, 0.245, 0.49].map((a) => rect(a, 1.814, a + 0.245, 2.123) as Pt[]), 0.006));
  if (l.front === "bib") m.scope("bib", () => {
    const foot = (a: number): number => BIB.point + ((BIB.shoulder - BIB.point) * Math.abs(a)) / BIB.hw, N = 12, w = (2 * BIB.hw) / N, polys: Pt[][] = [];
    for (let i = 0; i < N; i++) {
      const a = -BIB.hw + i * w, b = a + w;
      polys.push([[a, foot(a)], [b, foot(b)], [b, 2.45], [a, 2.45]], rect(a, 2.45, b, BIB.head) as Pt[]);
    }
    lay("white", polys, 0.006);
  });
  m.scope("number", () => {
    const { z, y, h } = l.frontNumber, w = wordWidth(l.number, h, INK);
    lay(l.ink, triples(letters(l.number, z - w / 2, y, h, false, INK)), 0.006);
  });
  const fb = l.frontBadge;
  if (fb) m.scope("badge", () => { for (const p of badge(fb)) lay(p.mat, p.polys.map((q) => q.map(([u, v]): Pt => [u, v + fb.y])), 0.006 + 0.003 * p.step); });
  /** A round lamp facing ahead: its drum, light rim and glass, between two x. */
  const lamp = (glass: string, mat: string, rim: string, z: number, y: number, r: number, x0: number, x1: number, k: number): void => {
    const cone = (mt: string, r0: number, a: number, r1: number, b: number): void => {
      const q0 = ngon(k, r0, 0, z, y), q1 = ngon(k, r1, 0, z, y);
      if (e > 0) m.sweep(mt, "x", q0, a, q1, b, false); else m.sweep(mt, "x", q1, -b, q0, -a, false);
    };
    const face = (mt: string, rr: number, x: number): void => surfaceDecal(m, mt, (u, v, d) => [e * (x + d), v, u], [e, 0, 0], [ngon(k, rr, 0, z, y)], 0);
    m.scope("drum", () => { cone(mat, r, x0, r, x1 - 0.012); face(mat, r, x1 - 0.012); });
    m.scope("rim", () => face(rim, r * 0.9, x1));
    m.scope("lens", () => { cone(glass, r * 0.74, x1, r * 0.5, x1 + 0.018); face(glass, r * 0.5, x1 + 0.018); });
  };
  // the third headlamp stands out of the roof's edge over the windscreens, its casing running back into the roof
  m.scope("roof lamp", () => {
    const [x, y] = LAMPS.top;
    lamp("lampHead", l.bands[l.bands.length - 1]![2], l.rim, 0, y, 0.142, x - 0.42, x + 0.01, 12);
  });
  for (const s of [-1, 1])
    m.scope(s < 0 ? "left lamps" : "right lamps", () => {
      const z = -e * s * LAMPS.z;
      if (l.lamps === "single") {
        lamp("lampHead", l.drum, l.rim, z, LAMPS.single, 0.152, 7.3, 7.6, 12);
        // the red tail glass shares the lamp, in its upper part
        m.scope("tail glass", () => surfaceDecal(m, "lampRed", (u, v, d) => [e * (7.614 + d), v, u], [e, 0, 0], [ngon(8, 0.026, 0, z, LAMPS.single + 0.05)], 0.008));
      } else {
        // the common plate behind both, rounded over and under them
        const R = 0.128, r: Ring = [];
        for (let i = 0; i <= 6; i++) r.push([z + R * Math.cos((i * Math.PI) / 6), LAMPS.tail + R * Math.sin((i * Math.PI) / 6)]);
        for (let i = 0; i <= 6; i++) r.push([z - R * Math.cos((i * Math.PI) / 6), LAMPS.head - R * Math.sin((i * Math.PI) / 6)]);
        m.scope("plate", () => { if (e > 0) m.sweep(l.drum, "x", r, 7.3, r, 7.523); else m.sweep(l.drum, "x", r, -7.523, r, -7.3); });
        m.scope("headlamp", () => lamp("lampHead", l.drum, l.rim, z, LAMPS.head, 0.108, 7.5, 7.575, 10));
        m.scope("tail lamp", () => lamp("lampRed", l.drum, l.rim, z, LAMPS.tail, 0.108, 7.5, 7.575, 10));
      }
    });
  // round the corner to the door: the places of a rod off the skin, by u, and its end on the cab's side
  const round = (y: number, o: number, end: number): Vec3[] => {
    const us = [1, 1.33, 1.67, 2], pts: Vec3[] = [];
    const P = (u: number): Vec3 => { const p = n.at(u, y).p, q = n.normal(u, y); return [p[0] + q[0] * o, p[1], p[2] + q[2] * o]; };
    pts.push([e * end, y, e * (HALF + o)]);
    for (const u of [...us].reverse()) pts.push(P(-u));
    pts.push(P(-0.5), P(0), P(0.5));
    for (const u of us) pts.push(P(u));
    pts.push([e * end, y, -e * (HALF + o)]);
    return pts;
  };
  if (l.rails) {
    m.scope("rail", () => {
      const pts = round(RAIL, 0.03, 6.42);
      run(l.trim, pts, 0.018, 4);
      for (const lat of [-0.95, -0.32, 0.32, 0.95]) bar(l.trim, [lat, RAIL], [lat, RAIL], 0.012, -0.01, 0.03, 4);
    });
    // the step's white lip over the band
    m.scope("lip", () => {
      const o = 0.032, A = round(LIP, o, 6.6), B = round(LIP, -0.006, 6.6);
      const top: Vec3[] = [], under: Vec3[] = [];
      const at = (p: Vec3, y: number): Vec3 => [p[0], y, p[2]];
      for (let i = 1; i < A.length; i++) {
        const [a, b, c, d] = [A[i - 1]!, A[i]!, B[i]!, B[i - 1]!];
        top.push(at(a, LIP + 0.012), at(b, LIP + 0.012), at(c, LIP + 0.012), at(a, LIP + 0.012), at(c, LIP + 0.012), at(d, LIP + 0.012));
        under.push(at(a, LIP - 0.014), at(b, LIP - 0.014), at(c, LIP - 0.014), at(a, LIP - 0.014), at(c, LIP - 0.014), at(d, LIP - 0.014));
        const mid: Vec3 = [(a[0] + b[0]) / 2 - e * 6.6, 0, (a[2] + b[2]) / 2];
        m.facets("strip", [at(a, LIP - 0.014), at(b, LIP - 0.014), at(b, LIP + 0.012), at(a, LIP - 0.014), at(b, LIP + 0.012), at(a, LIP + 0.012)], mid);
      }
      m.facets("strip", top, [0, 1, 0]);
      m.facets("strip", under, [0, -1, 0]);
      for (const i of [0, A.length - 1]) m.facets("strip", [at(A[i]!, LIP - 0.014), at(B[i]!, LIP - 0.014), at(B[i]!, LIP + 0.012), at(A[i]!, LIP - 0.014), at(B[i]!, LIP + 0.012), at(A[i]!, LIP + 0.012)], [-e, 0, 0]);
    });
  }
  m.scope("gutter", () => {
    if (l.gutter === "straight") {
      const y = EAVES + 0.012, pts = round(y, 0.006, BODY - 0.02);
      run(l.trim, pts, 0.017, 4);
    } else {
      const arc: Pt[] = [[-1.16, 3.4], [-1.1, 3.47], [-0.98, 3.515], [-0.5, 3.54], [0, 3.547], [0.5, 3.54], [0.98, 3.515], [1.1, 3.47], [1.16, 3.4]];
      run(l.trim, arc.map(([a, y]) => off(a, y, 0.006)), 0.017, 4);
    }
  });
  // pivoted under each pane, both blades leaning to the viewer's left and right as photographed
  m.scope("wipers", () => {
    for (const [p, q] of [[-0.42, -0.76], [0.4, 0.86]] as Pt[]) {
      n.plate("black", p, 2.775, box(0.05, 0.06), 0.05, 0.07);
      bar("black", [p, 2.79], [(p + q) / 2, 2.98], 0.013, 0.05, 0.035, 4);
      bar("black", [p + (q - p) * 0.2, 2.86], [q, 3.2], 0.01, 0.024, 0.024, 4);
    }
    bar("black", [-0.25, 2.78], [-0.3, 2.83], 0.008, 0.02, 0.02, 4);
  });
  m.scope("grab irons", () => {
    iron(l.trim, [-0.545, 2.19], [-0.545, 2.49]);
    iron(l.trim, [-1.2, 1.66], [-1.2, 1.95]);
  });
  m.scope("socket", () => { n.plate(l.trim, -0.385, 2.52, box(0.07, 0.1), 0.055, 0.07); });
  // the shunter's step at the viewer's left, and the small one at the other corner
  m.scope("steps", () => {
    for (const [a, b, d] of [[-1.13, -0.56, 0.17], [1.16, 1.32, 0.06]] as Array<[number, number, number]>) {
      const p = off(a, 1.39, 0), q = off(b, 1.39, 0), x = Math.max(Math.abs(p[0]), Math.abs(q[0])) + d;
      const ring: Ring = [[p[0] - e * 0.03, p[2]], [e * x, p[2]], [e * x, q[2]], [q[0] - e * 0.03, q[2]]];
      m.prism("under", ring, 1.378, 1.392);
      m.cap("under", ring, 1.378, false);
      const [z0, z1] = [Math.min(p[2], q[2]), Math.max(p[2], q[2])];
      m.sweep(l.rails ? "under" : "white", "x", rect(z0, 1.374, z1, 1.398), e > 0 ? x : -x - 0.012, rect(z0, 1.374, z1, 1.398), e > 0 ? x + 0.012 : -x);
      if (d > 0.1) for (const lat of [a + 0.06, b - 0.06]) { const f = off(lat, 1.28, -0.005); m.rod("under", f, [e * (x - 0.02), 1.38, f[2]], 0.011, 4, false); }
    }
  });
  // the beam's upper edge carried round the corners
  if (l.beam) m.scope("beam edge", () => { for (const s of [-1, 1]) run(l.bands[0]![2], [1.0, 1.15, 1.3, 1.42].map((a) => off(s * a, BEAM.y, 0.002)), 0.009, 3); });
}

// --- the straight body -----------------------------------------------------------------

const onWall = (s: number): Place => (x, y, d) => [x, y, s * (hwAt(y) + d)];
const span = (e: number, a: number, b: number): Pt => (e > 0 ? [a, b] : [-b, -a]);

function shell(m: MeshBuilder, l: E10Look): void {
  const heights = [...new Set([FOOT, ...SECTION.map((p) => p[0]).filter((y) => y > FOOT), ...l.bands.map((b) => b[1])])].sort((a, b) => a - b);
  const bandAt = (y: number): string => (l.bands.find((b) => y >= b[0] && y < b[1]) ?? l.bands[l.bands.length - 1]!)[2];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      for (let i = 1; i < heights.length; i++) {
        const [a, b] = [heights[i - 1]!, heights[i]!];
        const [w0, w1] = [hwAt(a), hwAt(b)];
        const q: Vec3[] = [[-BODY, a, s * w0], [BODY, a, s * w0], [BODY, b, s * w1], [-BODY, b, s * w1]];
        m.facets(bandAt((a + b) / 2), [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, w0 - w1 > 0.02 ? 1 : 0, s]);
      }
      // the side sheet sweeping down to the front's foot
      m.scope("sweep", () => {
        for (const e of [-1, 1]) {
          const pts: Vec3[] = [], under: Vec3[] = [], inner: Vec3[] = [];
          for (let i = 1; i < SWEEP.length; i++) {
            const [xa, ya] = SWEEP[i - 1]!, [xb, yb] = SWEEP[i]!;
            const [a, b, c, d]: Vec3[] = [[e * xa, FOOT, s * HALF], [e * xb, FOOT, s * HALF], [e * xb, yb, s * HALF], [e * xa, ya, s * HALF]];
            if (ya < FOOT - 1e-6) pts.push(a!, b!, c!, a!, c!, d!); else pts.push(a!, b!, c!);
            under.push(d!, c!, [c![0], c![1], s * 1.2], d!, [c![0], c![1], s * 1.2], [d![0], d![1], s * 1.2]);
            inner.push([c![0], c![1], s * 1.2], [c![0], FOOT, s * 1.2], [d![0], FOOT, s * 1.2]);
            if (ya < FOOT - 1e-6) inner.push([c![0], c![1], s * 1.2], [d![0], FOOT, s * 1.2], [d![0], d![1], s * 1.2]);
          }
          // its back, seen from the other side between the bogie and the floor
          m.facets("frame", inner, [0, 0, -s]);
          m.facets(l.bands[0]![2], pts, [0, 0, s]);
          m.facets("frame", under, [-e * 0.2, -1, 0]);
          // the front's own foot is a little lower where the sweep meets it
          const f: Vec3[] = [[e * BODY, LOW, s * 1.2], [e * BODY, LOW, s * HALF], [e * BODY, 0.92, s * HALF]];
          m.facets("frame", f, [-e, 0, 0]);
        }
      });
    });
  m.scope("crown", () => { const w = SECTION[SECTION.length - 1]![1]; m.cap(l.roof, [[-BODY, -w], [-BODY, w], [BODY, w], [BODY, -w]], CROWN); });
  m.scope("floor", () => m.cap("frame", [[-BODY, -HALF], [-BODY, HALF], [BODY, HALF], [BODY, -HALF]], FOOT, false));
}

/** One ventilator or window's span along the side, x. */
export const BAYS: ReadonlyArray<Pt> = [
  [BAY_EDGES[1], BAY_EDGES[0]], [BAY_EDGES[3], BAY_EDGES[2]], [BAY_EDGES[5], BAY_EDGES[4]], [-BAY_EDGES[6], BAY_EDGES[6]],
  [-BAY_EDGES[4], -BAY_EDGES[5]], [-BAY_EDGES[2], -BAY_EDGES[3]], [-BAY_EDGES[0], -BAY_EDGES[1]],
];

/** The machine room's side: six ventilators round one window, the badge and the number. */
function machineRoom(m: MeshBuilder, l: E10Look, s: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  const panel = (mat: string, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, at, n, q, d0, d1);
  const [y0, y1] = BAY_Y;
  const band = l.windowBand;
  if (band) m.scope("window band", () => surfaceDecal(m, band, at, n, [rect(-5.34, 2.735, 5.34, EAVES - 0.002)], 0.003));
  BAYS.forEach(([a, b], i) => {
    if (i === 3)
      m.scope("window", () => {
        m.scope("frame", () => panel(l.vents === "louvres" ? "silver" : "rubber", roundRect(a + 0.02, b - 0.02, y0, y1, 0.09, 2), -0.01, 0.014));
        m.scope("pane", () => { for (const [u, v] of (l.vents === "louvres" ? [[a + 0.045, -0.013], [0.013, b - 0.045]] : [[a + 0.05, b - 0.05]]) as Pt[]) panel("glass", roundRect(u, v, y0 + 0.028, y1 - 0.028, 0.05, 2), 0, 0.018); });
      });
    else if (l.vents === "louvres")
      m.scope(`ventilator ${i + 1}`, () => {
        m.scope("frame", () => surfacePanel(m, "louvreDark", at, n, roundRect(a, b, y0, y1, 0.09, 2), -0.01, 0.006));
        // the blades, each leaning out over the one below; the first and last shorter by the round corners
        const N = 12, p = (y1 - y0 - 0.03) / N, blades: Vec3[] = [];
        for (let k = 0; k < N; k++) {
          const lo = y0 + 0.015 + k * p, hi = lo + p * 0.8, c = k === 0 || k === N - 1 ? 0.05 : 0.014;
          const [u, v, w, t] = [at(a + c, lo, 0.03), at(b - c, lo, 0.03), at(b - c, hi, 0.009), at(a + c, hi, 0.009)];
          blades.push(u, v, w, u, w, t);
        }
        m.scope("blades", () => m.facets("slat", blades, [0, 0.4, s]));
      });
    else
      m.scope(`ventilator ${i + 1}`, () => {
        m.scope("frame", () => panel("ventFrame", rect(a - 0.02, y0 - 0.01, b + 0.02, y1 + 0.02), -0.01, 0.028));
        m.scope("mesh", () => panel("mesh", rect(a + 0.035, y0 + 0.045, b - 0.035, y1 - 0.035), 0, 0.032));
        const N = 14, w = b - a - 0.07, ribs: Ring[] = [];
        for (let k = 0; k < N; k++) ribs.push(rect(a + 0.035 + ((k + 0.32) * w) / N, y0 + 0.045, a + 0.035 + ((k + 0.68) * w) / N, y1 - 0.035));
        m.scope("ribs", () => surfaceDecal(m, "meshRib", at, n, ribs, 0.035));
      });
  });
  // paint read from outside: u to the reader's right
  const read: Place = (u, y, d) => [s * u, y, s * (hwAt(y) + d)];
  m.scope("badge", () => { const b = l.sideBadge; for (const p of badge(b)) surfaceDecal(m, p.mat, read, n, p.polys.map((q) => q.map(([u, v]): Pt => [u, v + b.y])), 0.004 + 0.003 * p.step); });
  m.scope("number", () => {
    const { y, h } = l.sideNumber, w = wordWidth(l.number, h, INK);
    surfaceDecal(m, l.ink, read, n, triples(letters(l.number, -w / 2, y, h, false, INK)), 0.004);
  });
  m.scope("lettering", () => {
    // the brake weights and the address, too small to read
    surfaceDecal(m, l.ink, read, n, [0, 1, 2, 3].flatMap((r) => [rect(4.5, 1.5 - r * 0.055, 4.72, 1.518 - r * 0.055), rect(4.82, 1.5 - r * 0.055, 4.93, 1.518 - r * 0.055)]), 0.004);
    surfaceDecal(m, l.ink, read, n, [rect(1.6, 1.27, 2.1, 1.285), rect(2.2, 1.25, 2.75, 1.262), rect(1.6, 1.21, 2.1, 1.225)], 0.004);
  });
}

/** One cab's side: the door with its window between the two long rails, the open step under it, the digit. */
function cabSide(m: MeshBuilder, l: E10Look, s: number, e: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  const panel = (mat: string, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, at, n, q, d0, d1);
  const r4 = (a: number, b: number, c: number, d: number): Ring => { const [p, q] = span(e, a, b); return rect(p, c, q, d); };
  const [w0, w1] = DOOR.window, [X0, X1] = [5.655, 6.34];
  m.scope("door", () => {
    // the leaf's joint, a darker line in its paint, rounded at the head
    const w = 0.014, Y1 = 3.45, r = 0.12, line: Ring[] = [];
    for (const x of [X0, X1]) line.push(r4(x - w / 2, x + w / 2, 1.84, Y1 - r));
    line.push(r4(X0 + r, X1 - r, Y1 - w, Y1));
    for (const [x, k] of [[X0, 1], [X1, -1]] as Pt[]) for (let i = 0; i < 2; i++) {
      const q = (j: number, R: number): Pt => { const a = (j * Math.PI) / 4; return [e * (x + k * (r - R * Math.cos(a))), Y1 - r + R * Math.sin(a)]; };
      line.push([q(i, r + w / 2), q(i, r - w / 2), q(i + 1, r - w / 2 - (i ? 0.007 : 0)), q(i + 1, r + (i ? 0 : w / 2))]);
    }
    m.scope("joint", () => surfaceDecal(m, l.trim === "trim" ? "trimDark" : l.trim, at, n, line, 0.004));
    m.scope("window rim", () => { const [a, b] = span(e, w0 - 0.03, w1 + 0.03); panel("rubber", roundRect(a, b, DOOR.y[0] - 0.03, DOOR.y[1] + 0.03, 0.13, 2), -0.01, 0.01); });
    m.scope("window", () => { const [a, b] = span(e, w0, w1); panel("glass", roundRect(a, b, DOOR.y[0], DOOR.y[1], 0.1, 2), 0, 0.014); });
    m.scope("sill", () => panel(l.trim, r4(X0, X1, 1.84, 1.868), -0.01, 0.035));
    // the open well under the leaf, its floor the rung between the rails
    m.scope("well", () => surfaceDecal(m, "well", at, n, l.vents === "louvres" ? [r4(X0, X1 - 0.03, DOOR.foot + 0.03, BAND[0])] : [r4(X0, X1 - 0.03, DOOR.foot + 0.03, 1.47)], 0.004));
    m.scope("latch", () => { panel("silver", r4(6.13, 6.165, 2.5, 2.66), 0, 0.022); m.rod("silver", at(e * 6.147, 2.62, 0.03), at(e * 6.29, 2.62, 0.03), 0.011, 4); surfaceDecal(m, "silver", at, n, [r4(6.13, 6.165, 1.95, 2.09)], 0.01); });
  });
  m.scope("handrails", () => {
    const z = s * 1.503, [a, b] = DOOR.rails, y0 = DOOR.foot, y1 = 3.0;
    for (const x of [a, b]) {
      // the head bent over toward the front and into the wall
      m.rod("rail", [e * x, y0, z], [e * x, y1 - 0.05, z], 0.0165, 6, false);
      m.rod("rail", [e * x, y1 - 0.05, z], [e * (x + 0.04), y1, z], 0.0165, 4);
      m.rod("rail", [e * (x + 0.04), y1, z], [e * (x + 0.14), y1, s * (HALF + 0.004)], 0.0165, 4);
      m.rod("rail", [e * x, y0 + 0.02, s * (HALF - 0.01)], [e * x, y0 + 0.02, z], 0.014, 4, false);
    }
    m.rod("rail", [e * a, y0, z], [e * b, y0, z], 0.0165, 4);
    panel("silver", r4(a + 0.03, b - 0.03, y0 - 0.01, y0 + 0.018), -0.01, 0.022);
  });
  m.scope("gutter", () => {
    const zg = (y: number): number => s * (hwAt(y) + 0.004);
    if (l.gutter === "straight") {
      const y = EAVES + 0.012;
      if (e > 0) m.rod(l.trim, [-BODY, y, zg(y)], [BODY, y, zg(y)], 0.017, 4);
    } else {
      const arc: Pt[] = [[5.5, 3.36], [5.54, 3.45], [5.66, 3.5], [6.36, 3.5], [6.5, 3.45], [6.56, 3.36]];
      for (let i = 1; i < arc.length; i++) m.rod(l.trim, [e * arc[i - 1]![0], arc[i - 1]![1], zg(3.4)], [e * arc[i]![0], arc[i]![1], zg(3.4)], 0.016, 4);
    }
  });
  // the light line along the lower edge
  m.scope("edge line", () => {
    const line: Ring[] = [];
    const seg = (xa: number, ya: number, xb: number, yb: number): void => { line.push([[e * xa, ya + 0.002], [e * xb, yb + 0.002], [e * xb, yb + 0.02], [e * xa, ya + 0.02]]); };
    seg(0, FOOT, SWEEP[0]![0], FOOT);
    for (let i = 1; i < SWEEP.length; i++) seg(SWEEP[i - 1]![0], SWEEP[i - 1]![1], SWEEP[i]![0], SWEEP[i]![1]);
    surfaceDecal(m, "edgeLine", at, n, line, 0.006);
  });
  m.scope("cab digit", () => {
    const read: Place = (u, y, d) => [s * u, y, s * (hwAt(y) + d)];
    surfaceDecal(m, l.ink, read, n, triples(letters(e > 0 ? "1" : "2", s * e * l.digit.x - 0.03, l.digit.y, 0.135, false, INK)), 0.004);
  });
}

export function dbE10Body(m: MeshBuilder, l: E10Look): void {
  const shared: NoseScan = { memo: new Map(), scanCols: new Map() };
  m.scope("shell", () => shell(m, l));
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => drawFace(m, e, l, shared));
  m.scope("sides", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        machineRoom(m, l, s);
        for (const e of [1, -1]) m.scope(e > 0 ? "cab front" : "cab rear", () => cabSide(m, l, s, e));
      });
  });
}
