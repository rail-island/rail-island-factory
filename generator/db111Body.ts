// The body of the DB class 111 (db111.ts), measured through the solved cameras of five photographs
// (assets/db-111/SOURCES.md, "Measured on photographs"): a wide face of two flat halves meeting in a faint
// upright crease, 0.12 m deep at the screens' edges, with rounded corners; two large panes in one light frame
// that share a thin centre post; the third headlamp on a drum under that post, the DB badge under it; round lamps in the
// body's own paint, which runs down round a cut-out for the buffer beam to 0.87 m; sides upright to a lip at 1.77 m
// and leaning in over it; per side two pairs of grilles with body colour between them and three windows.
// Metres, +X forward, +Y up, +Z right.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { CabNose, NOSE_HOLE, type NoseLayer, type NoseScan, type Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";

/** The crease's foremost point, how far behind it the face meets the straight body, and that place along the car. */
export const TIP = 7.71, JOIN = 0.91, BODY = TIP - JOIN;
/** The aprons' foot under the cabs, the body's edge between them (under its light line), the lip, the crown. */
export const LOW = 0.867, FOOT = 1.145, LIP = 1.76, CROWN = 3.88;
/** Half the width by height. */
export const SECTION: Pt[] = [[LOW, 1.52], [LIP, 1.52], [1.79, 1.495], [2.53, 1.468], [3.05, 1.43], [3.44, 1.37], [3.65, 1.255], [3.76, 1.09], [3.84, 0.72], [CROWN, 0.3]];
const hwAt = (y: number): number => lerpTable(SECTION, y);

/** The grille pairs, |x| (outer edge, joint, inner edge), and the three windows, x. */
export const GRILLE = { x: [5.11, 3.85, 2.657], y: [2.767, 3.475] } as const;
export const WINDOWS: ReadonlyArray<Pt> = [[0.735, 1.8], [-0.515, 0.615], [-1.795, -0.66]];
export const WINDOW_Y: Pt = [2.79, 3.455];
export const CAB_WINDOW = { x: [6.22, 6.764], y: [2.835, 3.445] } as const;
/** The windscreens: half the frame's width at its foot and head, its heights, its bar, half the post. */
export const SCREEN = { foot: 1.1, head: 1.065, y: [2.79, 3.59], bar: 0.05, post: 0.03 } as const;
/** The lower lamps (|z|, y) and the upper one. */
export const LAMPS = { z: 0.883, y: 1.565, top: 2.632 } as const;
/** The cut-out for the buffer beam: half width and head. */
const CUT = { hw: 1.045, y: 1.335 } as const;

export interface Db111Look {
  /** The body's paint by height, from the aprons' foot to the crown. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  /** The paint over the cabs' roof. */
  roof: string;
  /** Between and round the grilles and windows, a band of another colour (traffic red's grey). */
  windowBand?: string;
  /** The white field across the front, either side of the badge. */
  whiteField?: boolean;
  /** The badge: frame, field, letters, and the thin line round it. */
  badge: { edge?: string; frame: string; field: string; ink: string; w: number; h: number; y: number };
  /** The gutters over the screens and doors, the ledge over the left lamp, the cable coupling. */
  gutter: string;
  ledge: string;
  heat: string;
  /** The light line runs on down the apron's slant. */
  slant: boolean;
  sideBadge: { edge?: string; frame: string; field: string; ink: string; w: number; h: number; y: number };
  /** The running number's ink, its foot on the sides and the cab's digit. */
  ink: string;
  sideNumber: { y: number; h: number };
  frame: string;
  grille: string;
  slat: string;
  grilleFrame: string;
  /** The light line along the body's edge. */
  line: string;
  /** The paint of what is bolted on the front: grab irons, the upper lamp's drum. */
  drum: string;
  iron: string;
  /** The wipers at rest: upright at the outer edges or lying at the foot. */
  wipers: "up" | "flat";
  /** The multiple-unit sockets and the grab irons on the viewer's right. */
  sockets: boolean;
  number: string;
}

export const BODY_PALETTE: Record<string, MaterialSpec> = {
  seam: { color: "#4b4e50", roughness: 0.8 },
  rail: { color: "#bcc0c1", metallic: 0.4, roughness: 0.4 },
  silver: { color: "#b9bdbd", metallic: 0.3, roughness: 0.45 },
  well: { color: "#2a2c2e", roughness: 0.8 },
};

const INK = { width: 0.62, weight: 0.15, gap: 0.16 };

/** A convex polygon's part with k * u >= 0. */
function halfOf(poly: readonly Pt[], k: number): Pt[] {
  const out: Pt[] = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!;
    const ia = k * a[0] >= 0, ib = k * b[0] >= 0;
    if (ia) out.push(a);
    if (ia !== ib) out.push([0, a[1] + ((0 - a[0]) / (b[0] - a[0])) * (b[1] - a[1])]);
  });
  return out;
}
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

/** The badge's plain "DB", h high about (0, 0): stems, bars and the bowls' rounded corners as convex pieces. */
function dbLetters(h: number): Pt[][] {
  const t = 0.19 * h, out: Pt[][] = [];
  const box = (a: number, b: number, c: number, d: number): void => { out.push([[a, b], [c, b], [c, d], [a, d]]); };
  /** A bowl from the stem at x0 out to x1 between two heights, its corners of radius R. */
  const bowl = (x0: number, x1: number, y0: number, y1: number, R: number, n: number): void => {
    box(x0, y1 - t, x1 - R, y1);
    box(x0, y0, x1 - R, y0 + t);
    if (y1 - y0 > 2 * R + 1e-6) box(x1 - t, y0 + R, x1, y1 - R);
    for (const [cy, k] of [[y1 - R, 1], [y0 + R, -1]] as Pt[]) for (let i = 0; i < n; i++) {
      const at = (j: number, q: number): Pt => { const a = (j * Math.PI) / (2 * n); return [x1 - R + q * Math.sin(a), cy + k * q * Math.cos(a)]; };
      out.push([at(i, R - t), at(i, R), at(i + 1, R), at(i + 1, R - t)]);
    }
  };
  const w = 0.74 * h, gap = 0.13 * h, x = -w - gap / 2, b = gap / 2;
  box(x, -h / 2, x + t, h / 2);
  bowl(x + t, x + w, -h / 2, h / 2, 0.36 * h, 3);
  box(b, -h / 2, b + t, h / 2);
  bowl(b + t, b + w * 0.95, -t / 2, h / 2, 0.27 * h, 2);
  bowl(b + t, b + w, -h / 2, t / 2, 0.27 * h, 2);
  return out;
}

/** The DB badge about (0, 0), u to the reader's right: its convex pieces by paint, each a step higher. */
function badge(w: number, h: number, b: { edge?: string; frame: string; field: string; ink: string }): Array<{ mat: string; step: number; polys: Pt[][] }> {
  const rr = (k: number, r: number): Pt[] => roundRect(-w / 2 + k * h, w / 2 - k * h, -h / 2 + k * h, h / 2 - k * h, r * h, 3) as Pt[];
  const out: Array<{ mat: string; step: number; polys: Pt[][] }> = [];
  if (b.edge) out.push({ mat: b.edge, step: 0, polys: [rr(0, 0.2)] });
  const k = b.edge ? 0.03 : 0;
  out.push({ mat: b.frame, step: 1, polys: [rr(k, 0.18)] });
  if (b.field === b.frame) out.push({ mat: b.ink, step: 2, polys: [rr(0.085, 0.13)] }, { mat: b.field, step: 3, polys: [rr(0.15, 0.09)] });
  else out.push({ mat: b.field, step: 2, polys: [rr(0.115, 0.1)] });
  out.push({ mat: b.ink, step: 4, polys: dbLetters(h * (b.edge ? 0.6 : 0.54)) });
  return out;
}

// --- the ends ------------------------------------------------------------------------

/** The face on the crease, d behind the tip by height. */
const PROFILE: Pt[] = [[LOW, 0], [LIP, 0], [1.79, 0.02], [2.2, 0.035], [2.53, 0.075], [2.79, 0.16], [3.59, 0.42], [3.65, 0.45], [3.76, 0.56], [3.84, 0.72], [CROWN, JOIN]];
const ROWS = [LOW, CUT.y, LIP, 1.79, 2.2, 2.53, 2.79, 3.05, 3.44, 3.59, 3.65, 3.76, 3.84, CROWN];
/** The halves lie back from the crease by this much a metre. */
const VEE = 0.108;

function noseLayers(l: Db111Look): NoseLayer[] {
  const out: NoseLayer[] = l.bands.slice(1).map(([y0, y1, mat], i): NoseLayer => ({ mat, name: `paint ${i + 2}`, where: { y: [y0, y1] }, inside: (q) => q.y >= y0 && q.y <= y1 }));
  out.push({ mat: NOSE_HOLE, name: "beam cut-out", where: { face: true, y: [LOW, CUT.y] }, inside: (q) => Math.abs(q.lat) <= CUT.hw - Math.max(0, q.y - CUT.y + 0.06) && q.y <= CUT.y });
  return out;
}

function drawFace(m: MeshBuilder, e: number, l: Db111Look, shared: NoseScan): void {
  const n = new CabNose(m, {
    e, xTip: TIP, dJoin: JOIN, dSide: 0.72, profile: PROFILE, half: SECTION, rows: ROWS,
    corner: [[LOW, 0.42], [2.2, 0.41], [2.79, 0.37], [3.59, 0.27], [3.84, 0.4], [CROWN, 0.29]],
    cornerDepth: [[LOW, 0.4], [2.2, 0.4], [2.79, 0.35], [3.59, 0.24], [CROWN, 0.2]],
    reshape: (lat, _y, d) => d + VEE * lat,
    base: l.bands[0]![2], layers: noseLayers(l), cols: [1, 4, 1, 1], tolerance: 0.022, capTop: l.roof, noBottomCap: true, shared,
  });
  m.scope("skin", () => n.draw());
  // the plan at the aprons' foot, closed from below, and the bulkhead behind them
  m.scope("underside", () => {
    const us = [-4, -3, -2, -1.8, -1.6, -1.4, -1.2, -1, 0, 1, 1.2, 1.4, 1.6, 1.8, 2, 3, 4];
    m.facets("frame", fan(us.map((u): Pt => { const p = n.at(u, LOW).p; return [p[0], p[2]]; })).map(([x, z]): Vec3 => [x, LOW, z]), [0, -1, 0]);
    const w = SECTION[0]![1];
    m.facets("frame", ([[LOW, -w], [LOW, w], [FOOT, w], [LOW, -w], [FOOT, w], [FOOT, -w]] as Pt[]).map(([y, z]): Vec3 => [e * BODY, y, z]), [-e, 0, 0]);
  });
  // behind the cut-out over the beam: a wall and a ceiling
  m.scope("beam recess", () => {
    m.facets("well", ([[LOW, -1.25], [LOW, 1.25], [1.42, 1.25], [LOW, -1.25], [1.42, 1.25], [1.42, -1.25]] as Pt[]).map(([y, z]): Vec3 => [e * 7.44, y, z]), [e, 0, 0]);
    const lip = [-1.04, -0.7, -0.35, 0, 0.35, 0.7, 1.04].map((lat): Pt => { const p = n.frameAt(lat, 1.337).p; return [p[0] - e * 0.004, p[2]]; });
    for (let i = 1; i < lip.length; i++) {
      const [a, b] = [lip[i - 1]!, lip[i]!], at = (x: number, z: number): Vec3 => [x, 1.337, z];
      m.facets("well", [at(e * 7.44, a[1]), at(a[0], a[1]), at(b[0], b[1]), at(e * 7.44, a[1]), at(b[0], b[1]), at(e * 7.44, b[1])], [0, -1, 0]);
    }
  });
  m.scope("fittings", () => fittings(m, n, e, l));
}

function fittings(m: MeshBuilder, n: CabNose, e: number, l: Db111Look): void {
  const off = (lat: number, y: number, o: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o, f.p[2] + f.n[2] * o]; };
  const bar = (mat: string, a: Pt, b: Pt, r: number, o: number, o2 = o, k = 5): void => m.rod(mat, off(a[0], a[1], o), off(b[0], b[1], o2), r, k, k > 4);
  const run = (mat: string, pts: readonly Pt[], r: number, o: number, k = 5): void => { for (let i = 1; i < pts.length; i++) bar(mat, pts[i - 1]!, pts[i]!, r, o, o, k); };
  /** A grab iron: its bar off the skin on two feet. */
  const iron = (mat: string, a: Pt, b: Pt): void => {
    bar(mat, a, b, 0.013, 0.055, 0.055, 4);
    for (const p of [a, b]) bar(mat, p, p, 0.011, -0.01, 0.06, 4);
  };
  /** Flat paint on the two halves, cut at the crease. */
  const lay = (mat: string, polys: readonly Pt[][], proud: number): void => {
    for (const k of [-1, 1]) {
      const pts = polys.flatMap((p) => { const q = halfOf(p, k); return q.length > 2 ? fan(q) : []; });
      if (pts.length) n.decal(mat, pts, proud);
    }
  };
  const box = (w: number, h: number): Pt[] => rect(-w / 2, -h / 2, w / 2, h / 2) as Pt[];
  // the screens' outline narrows a little to its head
  const [y0, y1] = SCREEN.y, narrow = (q: readonly Pt[]): Pt[] => q.map(([u, y]) => [u * (1 + ((SCREEN.head / SCREEN.foot - 1) * (y - y0)) / (y1 - y0)), y]);
  m.scope("windscreen frame", () => lay(l.frame, [narrow(roundRect(-SCREEN.foot, SCREEN.foot, y0, y1, 0.12, 4) as Pt[])], 0.006));
  for (const s of [-1, 1]) {
    const a = SCREEN.post, b = SCREEN.foot - SCREEN.bar, q = roundRect(s > 0 ? a : -b, s > 0 ? b : -a, y0 + SCREEN.bar, y1 - SCREEN.bar, 0.075, 3) as Pt[];
    m.scope(s < 0 ? "windscreen left" : "windscreen right", () => lay("glass", [narrow(q)], 0.011));
  }
  if (l.whiteField) for (const s of [-1, 1]) m.scope(s < 0 ? "white field left" : "white field right", () => lay("white", [[0.243, 1.06], [1.06, 1.137]].map(([a, b]) => rect(s > 0 ? a! : -b!, 1.89, s > 0 ? b! : -a!, 2.2) as Pt[]), 0.004));
  m.scope("number", () => {
    const h = 0.135, w = wordWidth(l.number, h, INK);
    lay(l.ink, triples(letters(l.number, -w / 2, 1.55, h, false, INK)), 0.005);
  });
  m.scope("badge", () => { for (const p of badge(l.badge.w, l.badge.h, l.badge)) lay(p.mat, p.polys.map((q) => q.map(([u, v]): Pt => [u, v + l.badge.y])), 0.004 + 0.003 * p.step); });
  /** A round lamp facing ahead: its drum, light rim and glass, between two x. */
  const lamp = (mat: string, z: number, y: number, r: number, x0: number, x1: number): void => {
    const disc = (rr: number, a: number, b: number, mt: string): void => {
      const q = ngon(12, rr, 0, z, y);
      m.sweep(mt, "x", q, Math.min(e * a, e * b), q, Math.max(e * a, e * b), false);
      surfaceDecal(m, mt, (u, v, d) => [e * (b + d), v, u], [e, 0, 0], [q], 0);
    };
    m.scope("drum", () => disc(r, x0, x1 - 0.022, mat));
    m.scope("rim", () => disc(r * 0.97, x1 - 0.022, x1, "rim"));
    m.scope("lens", () => disc(r * 0.8, x1 - 0.004, x1 + 0.007, "lampHead"));
  };
  m.scope("upper headlight", () => lamp(l.drum, 0, LAMPS.top, 0.128, 7.56, 7.745));
  for (const s of [-1, 1])
    m.scope(s < 0 ? "left lamp" : "right lamp", () => {
      const z = -e * s * LAMPS.z;
      lamp("silver", z, LAMPS.y, 0.118, 7.56, 7.657);
      // the tail light shares the lamp: the red foot of its glass
      const R = 0.118 * 0.8, foot: Ring = [205, 230, 255, 285, 310, 335].map((a): [number, number] => [z + R * 0.98 * Math.cos((a * Math.PI) / 180), LAMPS.y + Math.max(-0.98, Math.sin((a * Math.PI) / 180)) * R * 0.98]);
      const head: Ring = foot.filter((q) => q[1] < LAMPS.y - 0.055);
      m.scope("tail glass", () => surfaceDecal(m, "lampRed", (u, v, d) => [e * (7.664 + d), v, u], [e, 0, 0], [head], 0.004));
    });
  m.scope("rain gutter", () => run(l.gutter, [[-1.12, 3.56], [-1.03, 3.645], [0, 3.665], [1.03, 3.645], [1.12, 3.56]], 0.013, 0.012));
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      n.plate("black", s * 0.855, 2.745, box(0.05, 0.07), 0.05, 0.07);
      if (l.wipers === "up") {
        bar("silver", [s * 0.855, 2.75], [s * 0.95, 3.08], 0.011, 0.05, 0.035, 4);
        bar("black", [s * 0.93, 2.86], [s * 0.985, 3.46], 0.012, 0.025, 0.025, 4);
      } else {
        bar("silver", [s * 0.855, 2.75], [s * 0.46, 2.9], 0.011, 0.05, 0.035, 4);
        bar("black", [s * 0.72, 2.885], [s * 0.1, 2.9], 0.012, 0.025, 0.025, 4);
      }
    }
  });
  m.scope("grab irons", () => {
    iron(l.iron, [-0.525, 2.34], [-0.525, 2.59]);
    bar(l.ledge, [-1.03, 1.715], [-0.71, 1.715], 0.014, 0.035, 0.035, 5);
    for (const a of [-1.03, -0.71]) bar(l.ledge, [a, 1.715], [a, 1.715], 0.012, -0.01, 0.04, 4);
    if (l.sockets) {
      iron(l.iron, [0.51, 2.525], [0.875, 2.525]);
      iron(l.iron, [1.33, 1.83], [1.33, 2.19]);
    }
  });
  if (l.sockets) m.scope("sockets", () => {
    for (const s of [-1, 1]) {
      n.plate("socket", s * 0.385, 2.632, box(0.075, 0.12), 0.05, 0.07);
      n.plate("signalRed", s * 0.385, 2.615, box(0.045, 0.03), 0.056, 0.01);
      bar("socket", [s * 0.42, 2.7], [s * 0.47, 2.76], 0.009, 0.03, 0.03, 4);
    }
  });
  // the heating cable's coupling hung in its fork at the corner on the viewer's left
  m.scope("heating socket", () => {
    const f = l.heat;
    n.plate(f, -1.18, 1.04, box(0.1, 0.13), 0.07, 0.09);
    n.plate(f, -1.18, 1.1, box(0.13, 0.035), 0.085, 0.09);
    for (const s of [-1, 1]) bar(f, [-1.18 + s * 0.09, 1.14], [-1.18 + s * 0.075, 0.99], 0.013, 0.075, 0.075, 4);
    bar(f, [-1.255, 0.99], [-1.105, 0.99], 0.013, 0.075, 0.075, 4);
    n.plate(f, -1.18, 0.94, box(0.07, 0.08), 0.065, 0.08);
  });
}

// --- the straight body -----------------------------------------------------------------

const onWall = (s: number): Place => (x, y, d) => [x, y, s * (hwAt(y) + d)];
const span = (e: number, a: number, b: number): Pt => (e > 0 ? [a, b] : [-b, -a]);
/** The heights a panel on the wall bends at. */
const BENDS = SECTION.map((p) => p[0]);

function shell(m: MeshBuilder, l: Db111Look): void {
  const heights = [...new Set([FOOT, ...BENDS.filter((y) => y > FOOT), ...l.bands.map((b) => b[1])])].sort((a, b) => a - b);
  const bandAt = (y: number): string => (l.bands.find((b) => y >= b[0] && y < b[1]) ?? l.bands[l.bands.length - 1]!)[2];
  /** The roof over the machine room is grey between the cabs. */
  const ROOF = [3.65, 6.05] as const;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      for (let i = 1; i < heights.length; i++) {
        const [a, b] = [heights[i - 1]!, heights[i]!];
        const grey = (a + b) / 2 > 3.76;
        for (const [x0, x1, mat] of (grey ? [[-BODY, -ROOF[1], l.roof], [-ROOF[1], ROOF[1], "roof"], [ROOF[1], BODY, l.roof]] : [[-BODY, BODY, bandAt((a + b) / 2)]]) as Array<[number, number, string]>) {
          const [w0, w1] = [hwAt(a), hwAt(b)];
          const q: Vec3[] = [[x0, a, s * w0], [x1, a, s * w0], [x1, b, s * w1], [x0, b, s * w1]];
          m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, w0 - w1 > 0.1 ? 1 : 0.02, s]);
        }
      }
      // the aprons' slanting ends
      m.scope("aprons", () => { for (const e of [-1, 1]) { const q: Ring = [[e * BODY, LOW], [e * BODY, FOOT + 0.008], [e * 6.3, FOOT + 0.008], [e * 6.3, FOOT - 0.002]]; sweepZ(m, l.bands[0]![2], e > 0 ? q : [...q].reverse(), s > 0 ? [1.45, 1.519] : [-1.519, -1.45]); } });
    });
  m.scope("crown", () => {
    const w = SECTION[SECTION.length - 1]![1], r = ROOF[1];
    for (const [a, b, mat] of [[-BODY, -r, l.roof], [-r, r, "roof"], [r, BODY, l.roof]] as Array<[number, number, string]>) m.cap(mat, [[a, -w], [a, w], [b, w], [b, -w]], CROWN);
  });
  m.scope("floor", () => { const w = 1.52; m.cap("frame", [[-BODY, -w], [-BODY, w], [BODY, w], [BODY, -w]], FOOT, false); });
}

/** The machine room's side: the grey band, two pairs of grilles, three windows, badge and number. */
function machineRoom(m: MeshBuilder, l: Db111Look, s: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  const panel = (mat: string, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, at, n, q, d0, d1, [], BENDS);
  const [y0, y1] = GRILLE.y;
  if (l.windowBand) m.scope("window band", () => { for (const e of [-1, 1]) panel(l.windowBand!, rect(...([span(e, 0, GRILLE.x[2])[0], y0 - 0.012, span(e, 0, GRILLE.x[2])[1], y1] as [number, number, number, number])), -0.01, 0.003); });
  for (const e of [1, -1])
    m.scope(e > 0 ? "grille bank front" : "grille bank rear", () => {
      const [xo, xm, xi] = GRILLE.x;
      const [a, b] = span(e, xi, xo);
      m.scope("frame", () => panel(l.grilleFrame, rect(a, y0, b, y1), -0.01, 0.026));
      m.scope("foot rail", () => panel(l.grilleFrame, rect(a, y0 - 0.008, b, y0 + 0.052), -0.01, 0.042));
      for (const [i, [p, q]] of ([[xi, xm], [xm, xo]] as Pt[]).entries())
        m.scope(`panel ${i + 1}`, () => {
          const [u, v] = span(e, p + 0.035, q - 0.035);
          panel(l.grille, rect(u, y0 + 0.07, v, y1 - 0.045), 0, 0.031);
          const N = 14, pitch = (v - u) / N, ys = [y0 + 0.07, 3.05, 3.44 - 0.012];
          const slats: Ring[] = [];
          for (let k = 0; k < N; k++) for (let j = 1; j < ys.length; j++) slats.push(rect(u + (k + 0.3) * pitch, ys[j - 1]!, u + (k + 0.7) * pitch, ys[j]!));
          surfaceDecal(m, l.slat, at, n, slats, 0.034);
        });
    });
  WINDOWS.forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => {
    m.scope("frame", () => panel("rubber", roundRect(a, b, WINDOW_Y[0], WINDOW_Y[1], 0.09, 2), -0.01, 0.014));
    m.scope("pane", () => panel("glass", roundRect(a + 0.035, b - 0.035, WINDOW_Y[0] + 0.035, WINDOW_Y[1] - 0.035, 0.065, 2), 0, 0.018));
  }));
  // paint read from outside: u to the reader's right
  const read: Place = (u, y, d) => [s * u, y, s * (hwAt(y) + d)];
  m.scope("badge", () => { const b = l.sideBadge; for (const p of badge(b.w, b.h, b)) surfaceDecal(m, p.mat, read, n, p.polys.map((q) => q.map(([u, v]): Pt => [u, v + b.y])), 0.004 + 0.003 * p.step); });
  m.scope("number", () => {
    const h = l.sideNumber.h, w = wordWidth(l.number, h, INK);
    surfaceDecal(m, l.ink, read, n, triples(letters(l.number, -w / 2, l.sideNumber.y, h, false, INK)), 0.004);
  });
  m.scope("lettering", () => {
    // the load table and the address, too small to read
    const y = l.sideNumber.y;
    surfaceDecal(m, l.ink, read, n, [0, 1, 2].flatMap((r) => [rect(3.95, y + 0.1 - r * 0.055, 4.05, y + 0.12 - r * 0.055), rect(4.35, y + 0.1 - r * 0.055, 4.5, y + 0.12 - r * 0.055)]), 0.004);
    surfaceDecal(m, "signalRed", read, n, [0, 1, 2].map((r) => rect(4.13, y + 0.1 - r * 0.055, 4.27, y + 0.12 - r * 0.055)), 0.004);
    surfaceDecal(m, l.ink, read, n, [rect(-4.6, y + 0.08, -4.1, y + 0.1), rect(-4.6, y + 0.03, -4.25, y + 0.05)], 0.004);
  });
}

/** One cab's side: the entrance between its two long rails, the window, the gutter over both and the light line. */
function cabSide(m: MeshBuilder, l: Db111Look, s: number, e: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s];
  const panel = (mat: string, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, at, n, q, d0, d1, [], BENDS);
  const r4 = (a: number, b: number, c: number, d: number): Ring => { const [p, q] = span(e, a, b); return rect(p, c, q, d); };
  m.scope("cab window", () => {
    const [a, b] = span(e, CAB_WINDOW.x[0], CAB_WINDOW.x[1]), [y0, y1] = CAB_WINDOW.y;
    m.scope("frame", () => panel("rubber", roundRect(a, b, y0, y1, 0.1, 2), -0.01, 0.014));
    m.scope("pane", () => panel("glass", roundRect(a + 0.035, b - 0.035, y0 + 0.035, y1 - 0.035, 0.07, 2), 0, 0.018));
  });
  m.scope("door", () => {
    // the leaf's joint, a darker line in its paint, rounded at the head
    const [X0, X1, Y0, Y1] = [5.45, 6.06, 1.86, 3.4], w = 0.012, r = 0.07;
    const line: Ring[] = [];
    for (const x of [X0, X1]) for (const [a, b] of [[Y0, 2.53], [2.53, 3.05], [3.05, Y1 - r]] as Pt[]) line.push(r4(x - w / 2, x + w / 2, a, b));
    line.push(r4(X0 + r, X1 - r, Y1 - w, Y1));
    for (const [x, k] of [[X0, 1], [X1, -1]] as Pt[]) {
      const q: Ring = [[x - (k * w) / 2, Y1 - r], [x + (k * w) / 2, Y1 - r], [x + k * r, Y1 - w], [x + k * r, Y1]];
      line.push(q.map(([u, v]): [number, number] => [e * u, v]));
    }
    m.scope("joint", () => surfaceDecal(m, "seam", at, n, line, 0.003));
    m.scope("sill", () => panel(l.bands[l.bands[0]![1] > 1.86 ? 0 : 1]![2], r4(X0 - 0.01, X1 + 0.01, 1.8, 1.855), -0.03, 0.045));
    // the tread's niche under the leaf
    m.scope("niche", () => surfaceDecal(m, "niche", at, n, [r4(5.45, 6.0, 1.41, 1.6), r4(5.45, 6.0, 1.6, 1.765)], 0.003));
    m.scope("tread", () => panel("silver", r4(5.47, 5.98, 1.37, 1.405), -0.01, 0.026));
    m.scope("latches", () => { for (const y of [2.05, 2.63]) panel("silver", r4(5.93, 5.99, y, y + 0.05), -0.01, 0.03); m.rod("silver", at(e * 5.95, 2.655, 0.03), at(e * 5.83, 2.655, 0.03), 0.01, 4); });
  });
  m.scope("handrails", () => {
    for (const [x, y0] of [[5.344, 1.245], [6.11, 1.355]] as Pt[]) {
      const z = s * 1.533;
      m.rod("rail", [e * x, y0, z], [e * x, 3.005, z], 0.0155, 6);
      for (const y of [y0 + 0.03, 2.98]) m.rod("rail", [e * x, y, s * (hwAt(y) - 0.01)], [e * x, y, z], 0.013, 4, false);
    }
    // the short stubs the leaf's own bar is hung on
    for (const y of [2.05, 2.63]) m.rod("rail", [e * 5.985, y, s * 1.525], [e * 6.11, y, s * 1.525], 0.01, 4, false);
  });
  m.scope("gutter", () => {
    const y = 3.485, z = s * (hwAt(y) + 0.008);
    m.rod(l.gutter, [e * 5.17, y, z], [e * 6.93, y, z], 0.013, 5);
    m.rod(l.gutter, [e * 6.93, y, z], [e * 6.99, 3.42, s * (hwAt(3.42) + 0.008)], 0.013, 5);
  });
  m.scope("light line", () => {
    const Z = 1.52, zs = (a: number, b: number): Pt => (s > 0 ? [a, b] : [-b, -a]);
    const rail = (q: Ring): void => sweepZ(m, l.line, e > 0 ? q : [...q].reverse().map(([x, y]): [number, number] => [-x, y]), zs(Z - 0.02, Z + 0.013));
    rail([[0.0, FOOT - 0.008], [7.1, FOOT - 0.008], [7.1, FOOT + 0.02], [0, FOOT + 0.02]]);
    if (l.slant) {
      rail([[6.3, FOOT - 0.008], [6.8, LOW - 0.003], [6.83, LOW + 0.012], [6.34, FOOT - 0.008]]);
      rail([[6.8, LOW - 0.004], [7.1, LOW - 0.004], [7.1, LOW + 0.012], [6.82, LOW + 0.012]]);
    }
  });
  if (!l.slant) m.scope("light line foot", () => m.rod(l.line, [e * 7.1, FOOT + 0.006, s * 1.518], [e * 7.36, FOOT + 0.006, s * 1.44], 0.013, 4));
  m.scope("cab digit", () => {
    const read: Place = (u, y, d) => [s * u, y, s * (hwAt(y) + d)];
    surfaceDecal(m, l.ink, read, n, triples(letters(e > 0 ? "1" : "2", s * e * 6.29 - 0.04, l.sideNumber.y - 0.01, 0.14, false, INK)), 0.004);
  });
}

export function db111Body(m: MeshBuilder, l: Db111Look): void {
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
