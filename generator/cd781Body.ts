// The body of the CSD T 679.1 / CD 781 (cd781.ts), the Luhansk M62, measured through the solved cameras of
// photographs of 781 529 and T 679.1600 (assets/cd-781/SOURCES.md, "Measured on photographs"). What makes it:
// a tall, slightly bowed face with two panes between wide red pillars under the grey roof's arched brim, one big
// headlight in a square hood that runs back into the domed roof, a bright belt pointed on the cab sides, a ledge
// over the lamps; seven wide windows, a tall narrow grille after the first and a body-coloured shutter of three
// panels under two roof grilles. The left side has a door where the right side has its second window.
//
// Metres, +X forward (the radiator end), +Y up, +Z right, rail top at y = 0. S is the distance |x| from the middle.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { drawCabFace, type SeriesCabFace } from "./seriesCab.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";
import { CD_EMBLEM, CD_EMBLEM_ASPECT, triangulate } from "./cdLogo.ts";

/** What a livery paints (cd781.ts); every other colour is the locomotive's own. */
export interface Cd781Paint {
  number: string;
  /** The narrow line along the sides, over shutter and doors alike. */
  line?: string;
  /** The pale lower band: the whole face under the belt, falling in a sweep behind the cab windows. */
  band?: string;
  /** The ledge over the lamps and the emblem on the nose. */
  ledge: string;
  emblem: "star" | "cd";
  /** The oval or the diamond of the builder's plate. */
  plate: "oval" | "diamond";
  /** The shallow dome of the exhaust on the roof (a flat outlet without it). */
  dome: boolean;
}

/** The face's foremost point; how far behind it the cab meets the straight body. */
export const TIP = 8.1, JOIN = 1.6;
/** The body's foot between the skirts, the lip over its sill, the eaves and the crown. */
export const FOOT = 1.52, LIP = 1.73, EAVES = 3.5, CROWN = 4.42;
export const HALF = 1.475;
/** The half width by height: upright sides, a steep flat shoulder (the roof grilles lie on it), the flat crown. */
export const SECTION: Pt[] = [[FOOT, HALF], [EAVES, HALF], [3.62, 1.42], [4.08, 1.1], [4.2, 0.97], [4.31, 0.72], [4.39, 0.38], [CROWN, 0.1]];
export const half = (y: number): number => lerpTable(SECTION, y);
/** The face's centre line: the height and the distance behind the tip. */
export const PROFILE: Pt[] = [[FOOT, 0], [2.62, 0], [2.9, 0.06], [3.66, 0.13], [3.8, 0.165], [3.95, 0.25], [4.1, 0.385], [4.22, 0.56], [4.32, 0.82], [4.39, 1.17], [CROWN, JOIN]];
/** The plan: the face bows back 16 cm to |z| 1.075, then the corner turns within 0.4 by 0.38 m. */
const BOW = 0.16, CORNER = 0.4, DEPTH = 0.38;

/** The right side's windows, x from and to; the left side has the last five and one more beside the cab. */
export const WINDOWS: Pt[] = [[-5.57, -4.78], [-4.01, -3.22], [-2.94, -2.15], [-1.89, -1.1], [-0.865, -0.08], [0.18, 0.97], [1.245, 2.03]];
export const LEFT_WINDOW: Pt = [-5.88, -5.09];
export const PANE_Y = [2.855, 3.385] as const;
export const SHUTTER = { x: [3.29, 5.71], y: [2.11, 3.46] } as const;
/** The tall grille behind the first window (right side), beside the inner door (left side). */
export const TALL = [-4.6, -4.14] as const;
const TALL_LEFT = [-4.57, -4.11] as const;
/** The cab doors, S from and to; the left side's inner door, x. */
export const DOOR = [5.885, 6.42] as const;
export const INNER_DOOR = [-3.87, -3.335] as const;
export const CAB_WINDOW = { s: [6.645, 7.545], y: [2.88, 3.41] } as const;
/** The line's heights, the pale band's top. */
const LINE = [2.645, 2.715] as const, BAND = 2.1;
/** The belt: its heights and where its points end on the cab sides. */
export const BELT = { y: [2.63, 2.79], s: 6.99 } as const;
/** The windscreens: |z| from and to, heights. */
export const SCREEN = { z: [0.09, 1.185], y: [2.915, 3.635] } as const;
/** The lamps, |z|, height, radius over the rim. */
export const HEAD = { z: 1.024, y: 1.503, r: 0.135 } as const;
export const TAIL = { z: 1.283, y: 1.457, r: 0.085 } as const;

/** The points of a closed outline that stand more than `t` off the line between their kept neighbours. */
function thin(r: ReadonlyArray<readonly [number, number]>, t: number): Pt[] {
  const out: Pt[] = [[r[0]![0], r[0]![1]]];
  let from = 0;
  for (let i = 1; i < r.length; i++) {
    const a = r[from]!, b = r[(i + 1) % r.length]!, l = Math.max(1e-9, Math.hypot(b[0] - a[0], b[1] - a[1]));
    let far = 0;
    for (let k = from + 1; k <= i; k++) far = Math.max(far, Math.abs((b[0] - a[0]) * (r[k]![1] - a[1]) - (b[1] - a[1]) * (r[k]![0] - a[0])) / l);
    if (far > t) { out.push([r[i]![0], r[i]![1]]); from = i; }
  }
  return out;
}
/** The CD emblem `h` high, centred on u, its foot at v, its curves cut to `t` of its height: triangles. */
function cdLogo(u: number, v: number, h: number, t: number): Pt[] {
  return CD_EMBLEM.flatMap((c) => { const r = thin(c, t); return triangulate(r).map((i): Pt => [u + (r[i]![0] - CD_EMBLEM_ASPECT / 2) * h, v + r[i]![1] * h]); });
}

const INK = { width: 0.62, weight: 0.17, gap: 0.17 };
const box = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const off = (n: CabNose, lat: number, y: number, o: number): Vec3 => {
  const f = n.frameAt(lat, y);
  return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o, f.p[2] + f.n[2] * o];
};

// --- the cab face --------------------------------------------------------------------

/** The columns the skin is cut at, so that what lies on it follows the same facets. */
const COLS = [3, 3] as const;
const US: number[] = [];
for (let i = 0; i <= COLS[0]; i++) US.push(i / COLS[0]);
for (let i = 1; i <= COLS[1]; i++) US.push(1 + i / COLS[1]);
/** Where the straight run of the cab side is cut, behind the tip. */
const SIDE = 0.8;

/** The roof's brim over the face: an arch from the middle down to the eaves, by |lat|. */
const BRIM: Pt[] = [[0, 3.79], [0.4, 3.785], [0.735, 3.765], [HALF - CORNER, 3.725]];
/** The same line round the corner and down the cab side to the eaves, by the distance behind the tip. */
const BRIM_SIDE: Pt[] = [[0.33, 3.725], [0.4, 3.69], [0.55, 3.6], [0.78, 3.565], [1.15, EAVES]];

/** Where across a pane its outline is cut: close at the rounded corners, then along the bowed face. */
const CUTS = [0, 0.03, 0.115, 0.32, 0.55, 0.77, 0.87, 0.96, 1];
/** A pane's outline grown by `g`, foot and head at each cut: the head falls and the outer edge leans in a little, the outer upper corner is the roundest. */
function screenOutline(g: number): { foot: Pt[]; head: Pt[] } {
  const z0 = SCREEN.z[0] - g, z1 = SCREEN.z[1] + g, y0 = SCREEN.y[0] - g, y1 = SCREEN.y[1] + g;
  const cut = (d: number, r: number): number => (d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) * (r - d))));
  const lean = (z: number, y: number): Pt => [z - 0.05 * (y - y0) * ((z - z0) / (z1 - z0)), y];
  const foot: Pt[] = [], head: Pt[] = [];
  for (const t of CUTS) {
    const z = z0 + t * (z1 - z0), inner = t < 0.5, d = inner ? z - z0 : z1 - z;
    foot.push(lean(z, y0 + cut(d, (inner ? 0.09 : 0.11) + g)));
    head.push(lean(z, y1 - 0.035 * Math.max(0, z - 0.35) - cut(d, (inner ? 0.09 : 0.17) + g)));
  }
  return { foot, head };
}

/** The two windscreens: each lies back in a pressed frame, a darker ring round the black seal round the pane. */
function windscreens(m: MeshBuilder, n: CabNose): void {
  const D = 0.008, rings = [0.062, 0.025, 0].map(screenOutline);
  for (const s of [-1, 1])
    m.scope(`${s < 0 ? "left" : "right"} pane`, () => {
      const v = (p: Pt, o = D): Vec3 => off(n, s * p[0], p[1], o), nn: Vec3 = [n.s.e, 0.1, 0];
      const quad = (out: Vec3[], a: Pt, b: Pt, c: Pt, d: Pt, o = D) => { out.push(v(a, o), v(b, o), v(c), v(a, o), v(c), v(d)); };
      for (const [k, mat] of [[1, "recess"], [2, "rubber"]] as const)
        m.scope(k === 1 ? "recess" : "seal", () => {
          const a = rings[k - 1]!, b = rings[k]!, L = CUTS.length - 1, t: Vec3[] = [], o = k === 1 ? -0.016 : D;
          for (let i = 1; i <= L; i++) { quad(t, a.foot[i - 1]!, a.foot[i]!, b.foot[i]!, b.foot[i - 1]!, o); quad(t, a.head[i - 1]!, a.head[i]!, b.head[i]!, b.head[i - 1]!, o); }
          for (const i of [0, L]) quad(t, a.foot[i]!, a.head[i]!, b.head[i]!, b.foot[i]!, o);
          m.facets(mat, t, nn);
        });
      m.scope("glass", () => {
        const q = rings[2]!, t: Vec3[] = [];
        for (let i = 1; i < CUTS.length; i++) quad(t, q.foot[i - 1]!, q.foot[i]!, q.head[i]!, q.head[i - 1]!);
        m.facets("glass", t, nn);
      });
    });
}

/** The sweep's edge on the cab side: the band's height by S. */
const sweepAt = (s: number): number => lerpTable([[6.5, BAND], [7.0, BELT.y[0] + 0.02]], s);

function faceLayers(p: Cd781Paint): NoseLayer[] {
  const out: NoseLayer[] = [];
  const band = p.band;
  if (band) out.push({ mat: band, name: "band", inside: (q) => q.y >= LIP && q.y <= (q.side ? sweepAt(TIP - q.d) : BELT.y[0] + 0.02) });
  const brim = (q: NoseQuery): number => (Math.abs(q.u) <= 1 ? lerpTable(BRIM, Math.abs(q.lat)) : lerpTable(BRIM_SIDE, q.d));
  out.push({ mat: "roofGrey", name: "roof", where: { y: [EAVES, CROWN] }, inside: (q) => q.y >= brim(q) });
  return out;
}

/** The bright belt round the cab: a light top edge over a darker mirror, drawn out to a point on each side. */
function belt(m: MeshBuilder, n: CabNose): void {
  const uS = (s: number): number => { const d = TIP - s; return d <= SIDE ? 2 + (d - BOW - DEPTH) / (SIDE - BOW - DEPTH) : 3 + (d - SIDE) / (JOIN - SIDE); };
  // stations: u, the foot, the head, how far it stands off
  const half: Array<[number, number, number, number]> = US.map((u): [number, number, number, number] => [u, BELT.y[0], BELT.y[1], 0.035]);
  half.push([uS(7.3), BELT.y[0], BELT.y[1], 0.03], [uS(7.1), 2.652, 2.78, 0.026], [uS(BELT.s), 2.695, 2.745, 0.02]);
  const run: Array<[number, number, number, number]> = [];
  for (let i = half.length - 1; i > 0; i--) run.push([-half[i]![0], half[i]![1], half[i]![2], half[i]![3]]);
  for (const h of half) run.push(h);
  const at = (u: number, y: number, o: number): Vec3 => {
    const q = n.at(u, 2.6).p, v = n.normal(u, 2.5), l = Math.hypot(v[0], v[2]);
    return [q[0] + (v[0] / l) * o, y, q[2] + (v[2] / l) * o];
  };
  for (let i = 1; i < run.length; i++) {
    const [a, b] = [run[i - 1]!, run[i]!], nn = n.normal((a[0] + b[0]) / 2, 2.5);
    const strip = (mat: string, ya: number, yb: number, o0: number, za: number, zb: number, o1: number, normal: Vec3) => {
      const [p, q, r, t] = [at(a[0], ya, o0 ? a[3] : mat === "chrome" ? -0.07 : -0.016), at(b[0], yb, o0 ? b[3] : mat === "chrome" ? -0.07 : -0.016), at(b[0], zb, o1 ? b[3] : -0.07), at(a[0], za, o1 ? a[3] : -0.07)];
      m.facets(mat, [p, q, r, p, r, t], normal);
    };
    const mid = (h: [number, number, number, number]): number => h[2] - (h[2] - h[1]) * 0.3;
    strip("chromeDark", a[1], b[1], 0, mid(a), mid(b), 1, nn);
    strip("chrome", mid(a), mid(b), 1, a[2], b[2], 1, nn);
    strip("chrome", a[2], b[2], 0, a[2], b[2], 1, [0, 1, 0]);
  }
  // the points' blunt ends
  for (const s of [-1, 1]) {
    const e = half[half.length - 1]!, [p, q, r, t] = [at(s * e[0], e[1], -0.016), at(s * e[0], e[2], -0.07), at(s * e[0], e[2], e[3]), at(s * e[0], e[2] - (e[2] - e[1]) * 0.3, e[3])];
    m.facets("chrome", [p, q, r, p, r, t], [-n.s.e, 0, 0]);
  }
}

/** The ledge over the lamps: a shelf as wide as the body, its ends standing free of the rounded corners. */
const LEDGE = { y: [1.667, 1.722], w: 1.47 } as const;
const ledgeX = (z: number): number => TIP + 0.055 - 0.3 * (z / LEDGE.w) * (z / LEDGE.w);

function ledge(m: MeshBuilder, e: number, mat: string): void {
  const K = 6, [y0, y1] = LEDGE.y, P = (i: number, y: number, back: number): Vec3 => { const z = -LEDGE.w + (2 * LEDGE.w * i) / K; return [e * (ledgeX(z) - back), y, z]; };
  const back = (i: number): number => (i === 0 || i === K ? 0.12 : 0.15);
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i < K; i++) {
    quad(P(i, y0, 0), P(i + 1, y0, 0), P(i + 1, y1, 0), P(i, y1, 0), [e, 0, 0]);
    quad(P(i, y1, 0), P(i + 1, y1, 0), P(i + 1, y1, back(i + 1)), P(i, y1, back(i)), [0, 1, 0]);
    quad(P(i, y0, 0), P(i + 1, y0, 0), P(i + 1, y0, back(i + 1)), P(i, y0, back(i)), [0, -1, 0]);
  }
  for (const i of [0, K]) {
    quad(P(i, y0, 0), P(i, y1, 0), P(i, y1, back(i)), P(i, y0, back(i)), [0, 0, i ? 1 : -1]);
    quad(P(i, y0, back(i)), P(i, y1, back(i)), P(i ? K - 1 : 1, y1, 0.15), P(i ? K - 1 : 1, y0, 0.15), [-e, 0, 0]);
  }
}

/** The five-pointed star's outline of radius `r` about (0, y). */
function star(y: number, r: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (Math.PI * i) / 5, k = i % 2 ? r * 0.39 : r; out.push([k * Math.cos(a), y + k * Math.sin(a)]); }
  return out;
}

function fittings(m: MeshBuilder, n: CabNose, p: Cd781Paint): void {
  const e = n.s.e;
  m.scope("windscreen", () => windscreens(m, n));
  m.scope("belt", () => belt(m, n));
  m.scope("ledge", () => ledge(m, e, p.ledge));
  if (p.emblem === "star")
    m.scope("star", () => {
      const o = star(2.405, 0.148), i = star(2.405, 0.105), tris: Pt[] = [];
      for (let k = 0; k < 10; k++) { const j = (k + 1) % 10; tris.push(o[k]!, o[j]!, i[j]!, o[k]!, i[j]!, i[k]!); }
      n.decal("yellow", tris, 0.005);
    });
  else m.scope("emblem", () => n.decal("black", cdLogo(0, 2.24, 0.28, 0.02), 0.005));
  // the ribbed vent of the cab under the emblem, two capped sockets beside it
  m.scope("vent", () => {
    n.plate("chrome", 0, 2.002, box(0.665, 0.25), 0.016, 0.04);
    const x = Math.abs(n.frameAt(0, 2.002).p[0]) + 0.016, on: Place = (z, y, d) => [e * (x + d), y, z];
    surfaceDecal(m, "louvre", on, [e, 0, 0], [rect(-0.312, 1.897, 0.312, 2.107)], 0.004);
    surfaceDecal(m, "chrome", on, [e, 0, 0], [0, 1, 2, 3, 4, 5].map((i) => rect(-0.312, 1.908 + i * 0.0345, 0.312, 1.926 + i * 0.0345)), 0.008);
  });
  m.scope("sockets", () => { for (const z of [-0.495, 0.495]) n.plate(p.band ?? "red", z, 2.09, ngon(5, 0.038, Math.PI / 2, 0, 0).map((q): Pt => [q[0], q[1]]), 0.05, 0.06); });
  m.scope("grab irons", () => {
    for (const s of [-1, 1]) {
      const z = s * 1.142, x = Math.abs(n.frameAt(z, 1.9).p[0]) + 0.045;
      m.rod("chrome", [e * x, LEDGE.y[1], -e * z], [e * x, 2.06, -e * z], 0.018, 4);
      const a = (l: number, o: number): Vec3 => { const x0 = Math.abs(n.frameAt(s * Math.min(l, 1.2), 1.78).p[0]) - (l > 1.2 ? 0.12 : 0); return [e * (x0 + o), 1.78, -e * s * l]; };
      const mat = p.band ?? "red";
      m.rod(mat, a(0.96, -0.02), a(0.96, 0.09), 0.011, 4);
      m.rod(mat, a(0.96, 0.09), a(1.2, 0.08), 0.011, 4, false);
      m.rod(mat, a(1.2, 0.08), a(1.42, 0.06), 0.011, 4, false);
      m.rod(mat, a(1.42, 0.06), a(1.42, -0.06), 0.011, 4);
    }
  });
  m.scope("lamps", () => {
    const lamp = (name: string, z: number, y: number, r: number, reach: number, lens: string, shell: string) =>
      m.scope(name, () => {
        // a drum level off the curved skin, its glass facing ahead
        const f = Math.abs(n.frameAt(z, y).p[0]), N = 10, x1 = f + reach;
        const drum = (mat: string, r0: number, a: number, r1: number, b: number) => m.sweep(mat, "x", ngon(N, r0, 0, -e * z, y), e * a, ngon(N, r1, 0, -e * z, y), e * b, false);
        const disc = (mat: string, rr: number, d: number) => surfaceDecal(m, mat, (w, v, o) => [e * (x1 + o), v, w], [e, 0, 0], [ngon(N, rr, 0, -e * z, y)], d);
        drum(shell, r * 1.02, f - 0.08, r, x1 - 0.03);
        drum("chromeDark", r, x1 - 0.03, r * 0.8, x1);
        disc(lens, r * 0.8, 0);
        if (lens === "lampHead") surfaceDecal(m, "lampBulb", (w, v, o) => [e * (x1 + o), v, w], [e, 0, 0], [ngon(6, r * 0.26, 0, -e * z, y)], 0.005);
      });
    for (const s of [-1, 1]) {
      lamp("head lamp", s * HEAD.z, HEAD.y, HEAD.r, 0.085, "lampHead", "steelDark");
      lamp("tail lamp", s * TAIL.z, TAIL.y, TAIL.r, 0.12, "lampRed", "red");
    }
  });
  m.scope("number plate", () => {
    n.plate(p.band ? "plateDim" : "white", 0, 1.455, box(0.71, 0.19), 0.024, 0.05);
    n.plate(p.band ? "red" : "plate", 0, 1.455, box(0.68, 0.162), 0.029, 0.01);
    const w = wordWidth(p.number, 0.108, INK), x = Math.abs(n.frameAt(0, 1.455).p[0]) + 0.034;
    m.facets(p.band ? "plateDim" : "white", letters(p.number, -w / 2, 1.401, 0.108, false, INK).map(([u, v]): Vec3 => [e * x, v, -e * u]), [e, 0, 0]);
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      const a = off(n, s * 1.1, 3.61, 0.035), b = off(n, s * 0.78, 3.42, 0.035);
      m.rod("black", a, b, 0.009, 4);
      m.rod("black", off(n, s * 0.98, 3.53, 0.025), off(n, s * 0.6, 3.31, 0.022), 0.012, 4);
    }
  });
}

const ROWS = [FOOT, LIP, 2.62, SCREEN.y[0], 3.28, SCREEN.y[1], 3.8, 3.95, 4.1, 4.22, 4.32, 4.39, CROWN];
const FACES = new Map<string, SeriesCabFace>();
function faceOf(p: Cd781Paint): SeriesCabFace {
  const key = JSON.stringify(p);
  let f = FACES.get(key);
  if (!f) {
    f = {
      dJoin: JOIN,
      dSide: SIDE,
      profile: PROFILE,
      corner: [[FOOT, CORNER], [3.66, CORNER], [3.95, 0.45], [4.22, 0.45], [4.39, 0.25], [CROWN, 0.08]],
      cornerDepth: [[FOOT, DEPTH], [3.66, DEPTH], [3.95, 0.45], [4.22, 0.45], [4.39, 0.2], [CROWN, 0]],
      bulge: [[FOOT, BOW], [3.8, BOW], [4.1, 0.12], [CROWN, 0]],
      cols: [COLS[0], COLS[1], 1, 1],
      tolerance: 0.045,
      rows: ROWS,
      roofFrom: 9,
      wrap: true,
      panes: [],
      layers: faceLayers(p),
      fittings: (m, n) => fittings(m, n, p),
    };
    FACES.set(key, f);
  }
  return f;
}

/** The headlight in its square hood, the hood's back running out into the roof. */
export const HOOD = { x: 8.02, z: 0.255, y: [3.8, 4.275] } as const;
function headlight(m: MeshBuilder, e: number): void {
  const [y0, y1] = HOOD.y;
  const q = (w: number, a: number, b: number): Ring => [[-w, a], [w, a], [w, b - 0.09], [w - 0.07, b], [-w + 0.07, b], [-w, b - 0.09]];
  const front: Ring = [[-HOOD.z + 0.04, y0], [HOOD.z - 0.04, y0], [HOOD.z, y0 + 0.06], [HOOD.z + 0.005, y1 - 0.06], [HOOD.z - 0.045, y1], [-HOOD.z + 0.045, y1], [-HOOD.z - 0.005, y1 - 0.06], [-HOOD.z, y0 + 0.06]];
  const inner: Ring = front.map(([z, y]): [number, number] => [z * 0.86, y0 + 0.035 + (y - y0) * 0.85]);
  m.scope("headlight", () => {
    m.scope("hood", () => {
      m.sweep("roofGrey", "x", front, e * 7.82, front, e * HOOD.x, false);
      m.sweep("roofGrey", "x", q(0.25, 3.9, 4.275), e * 7.83, q(0.29, 4.0, 4.35), e * 7.35);
      m.sweep("roofGrey", "x", q(0.29, 4.0, 4.35), e * 7.35, q(0.33, 4.1, 4.428), e * 6.75);
    });
    // the rim's face round the opening, the opening's walls, the pane inside it
    const X = (x: number, z: number, y: number): Vec3 => [e * x, y, z];
    m.scope("rim", () => {
      for (let i = 0; i < front.length; i++) {
        const j = (i + 1) % front.length, [a, b, c, d] = [front[i]!, front[j]!, inner[j]!, inner[i]!];
        m.facets("roofShade", [X(HOOD.x, a[0], a[1]), X(HOOD.x, b[0], b[1]), X(HOOD.x, c[0], c[1]), X(HOOD.x, a[0], a[1]), X(HOOD.x, c[0], c[1]), X(HOOD.x, d[0], d[1])], [e, 0, 0]);
        m.facets("hoodInside", [X(HOOD.x, d[0], d[1]), X(HOOD.x, c[0], c[1]), X(HOOD.x - 0.06, c[0], c[1]), X(HOOD.x, d[0], d[1]), X(HOOD.x - 0.06, c[0], c[1]), X(HOOD.x - 0.06, d[0], d[1])], [0, (y0 + y1) / 2 - (c[1] + d[1]) / 2, -(c[0] + d[0]) / 2]);
      }
    });
    m.scope("lens", () => {
      const face: Place = (z, y, d) => [e * (HOOD.x - 0.06 + d), y, z];
      surfaceDecal(m, "hoodInside", face, [e, 0, 0], [inner], 0);
      surfaceDecal(m, "chrome", face, [e, 0, 0], [ngon(12, 0.15, 0, 0, 4.0)], 0.004);
      surfaceDecal(m, "lampHead", face, [e, 0, 0], [ngon(12, 0.125, 0, 0, 4.0)], 0.008);
      surfaceDecal(m, "lampBulb", face, [e, 0, 0], [ngon(8, 0.045, 0, 0, 4.0)], 0.012);
    });
  });
}

// --- the straight body ---------------------------------------------------------------

export const wall = (s: number): Place => (x, y, d) => [x, y, s * (half(y) + d)];
/** The flat shoulder of the roof, where the grilles and the panel lie. */
const SLOPE: Vec3 = [0, 0.32 / Math.hypot(0.32, 0.46), 0.46 / Math.hypot(0.32, 0.46)];
const shoulder = (s: number): Place => (x, y, d) => [x, y + SLOPE[1] * d, s * (half(y) + SLOPE[2] * d)];
const mirror = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const J = TIP - JOIN;

function shell(m: MeshBuilder, p: Cd781Paint): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      const quad = (mat: string, y0: number, y1: number) => {
        const [w0, w1] = [s * half(y0), s * half(y1)];
        m.facets(mat, [[-J, y0, w0], [J, y0, w0], [J, y1, w1], [-J, y0, w0], [J, y1, w1], [-J, y1, w1]], [0, (half(y0) - half(y1)) / (y1 - y0), s]);
      };
      m.scope("sill", () => quad("red", FOOT, LIP));
      if (p.band) { const b = p.band; m.scope("band", () => quad(b, LIP, BAND)); }
      m.scope("wall", () => quad("red", p.band ? BAND : LIP, EAVES));
      m.scope("roof", () => { for (let i = 2; i < SECTION.length; i++) quad("roofGrey", SECTION[i - 1]![0], SECTION[i]![0]); });
      // the lip over the sill and the gutter run on over the cabs
      m.scope("lip", () => surfacePanel(m, "red", wall(s), [0, 0, s], rect(-7.5, LIP - 0.012, 7.5, LIP + 0.012), -0.01, 0.014));
      m.scope("seam", () => surfaceDecal(m, "redShade", wall(s), [0, 0, s], [rect(-6.85, 1.612, 6.85, 1.62)], 0.003));
      m.scope("gutter", () => surfacePanel(m, "red", wall(s), [0, 0, s], rect(-J, EAVES - 0.022, J, EAVES - 0.002), -0.01, 0.016));
    });
  m.scope("crown", () => { const w = SECTION[SECTION.length - 1]![1]; m.cap("roofGrey", [[-J, -w], [-J, w], [J, w], [J, -w]], CROWN); });
  // the shell's ends over the windows: the cab's skin meets them in fewer facets
  m.scope("ends", () => {
    const top = SECTION.slice(1), ring: Ring = [...top.map(([y, w]): [number, number] => [w, y]), ...top.slice().reverse().map(([y, w]): [number, number] => [-w, y])];
    for (const e of [-1, 1]) {
      surfaceDecal(m, "roofGrey", (z, y, d) => [e * (J + d), y, z], [e, 0, 0], [ring], 0);
      surfaceDecal(m, "red", (z, y, d) => [e * (J + d), y, z], [e, 0, 0], [rect(-HALF, 3.2, HALF, EAVES)], 0);
    }
  });
  m.scope("floor", () => m.cap("under", [[-J, -HALF], [-J, HALF], [J, HALF], [J, -HALF]], FOOT, false));
}

/** A strip over the roof's section at x, `w` wide, standing `d` off it. */
function hoop(m: MeshBuilder, mat: string, x: number, w: number, d: number): void {
  for (const s of [-1, 1])
    for (let i = 2; i < SECTION.length; i++) {
      const [a, b] = [SECTION[i - 1]!, SECTION[i]!], k = (a[1] - b[1]) / (b[0] - a[0]), l = Math.hypot(1, k), n: Vec3 = [0, k / l, s / l];
      const at = (u: number, y: number, z: number): Vec3 => [u, y + n[1] * d, s * z + n[2] * d];
      m.facets(mat, [at(x - w / 2, a[0], a[1]), at(x + w / 2, a[0], a[1]), at(x + w / 2, b[0], b[1]), at(x - w / 2, a[0], a[1]), at(x + w / 2, b[0], b[1]), at(x - w / 2, b[0], b[1])], n);
    }
  const c = SECTION[SECTION.length - 1]!, P = (u: number, z: number): Vec3 => [x + (u * w) / 2, c[0] + d, z];
  m.facets(mat, [P(-1, -c[1]), P(1, -c[1]), P(1, c[1]), P(-1, -c[1]), P(1, c[1]), P(-1, c[1])], [0, 1, 0]);
}

function roof(m: MeshBuilder, p: Cd781Paint): void {
  m.scope("joints", () => {
    for (const x of [-6.47, 6.47]) hoop(m, "roofShade", x, 0.03, 0.005);
    for (const x of [-3.08, 3.19]) hoop(m, "roofShade", x, 0.13, 0.006);
  });
  m.scope("shoulder grilles", () => {
    for (const s of [-1, 1])
      for (const [i, x0] of [3.29, 4.5].entries())
        m.scope(`${s > 0 ? "right" : "left"} grille ${i + 1}`, () => {
          const at = shoulder(s), n: Vec3 = [0, SLOPE[1], s * SLOPE[2]], x1 = x0 + 1.17, y0 = 3.66, y1 = 4.045;
          surfacePanel(m, "roofLight", at, n, rect(x0, y0, x1, y1), -0.01, 0.02);
          const w = (x1 - x0 - 0.05) / 3;
          for (let k = 0; k < 3; k++) {
            const a = x0 + 0.04 + k * w, b = a + w - 0.03;
            surfaceDecal(m, "louvre", at, n, [rect(a, y0 + 0.03, b, y1 - 0.03)], 0.023);
            const slats: Ring[] = [];
            for (let j = 0; j < 4; j++) { const y = y0 + 0.065 + j * 0.08; slats.push(rect(a, y, b, y + 0.014)); }
            surfaceDecal(m, "slat", at, n, slats, 0.028);
          }
        });
  });
  m.scope("shoulder panels", () => {
    // the bolted panel ahead of the grilles
    for (const s of [-1, 1]) {
      const [a, b, c, d, t] = [2.17, 3.06, 3.64, 4.07, 0.014];
      surfaceDecal(m, "roofShade", shoulder(s), [0, SLOPE[1], s * SLOPE[2]], [rect(a, c, b, c + t), rect(a, d - t, b, d), rect(a, c + t, a + t, d - t), rect(b - t, c + t, b, d - t)], 0.004);
    }
  });
  // the long raised cover over the engine: a flat dome with sloped ends, four flaps along each edge
  m.scope("engine cover", () => {
    m.scope("dome", () => {
      const q = (w: number, y: number): Ring => [[-w - 0.06, 4.3], [w + 0.06, 4.3], [w, y - 0.02], [w * 0.45, y], [-w * 0.45, y], [-w, y - 0.02]];
      m.sweep("roofGrey", "x", q(0.5, 4.5), -2.9, q(0.56, 4.605), -2.66);
      m.sweep("roofGrey", "x", q(0.56, 4.605), -2.66, q(0.56, 4.605), 0.8, false);
      m.sweep("roofGrey", "x", q(0.56, 4.605), 0.8, q(0.5, 4.5), 1.18);
    });
    for (const s of [-1, 1])
      m.scope("flaps", () => {
        const z = (a: number) => s * a, q: Ring = [[z(0.56), 4.32], [z(0.84), 4.22], [z(0.86), 4.42], [z(0.6), 4.585]], r: Ring = s > 0 ? q : q.slice().reverse();
        m.sweep("roofLight", "x", r, -2.62, r, 0.8);
        // the dark hinges between the four flaps
        for (let i = 0; i < 3; i++) {
          const x = -1.76 + i * 0.86, w = 0.03, v = (u: number, y: number, a: number): Vec3 => [x + u, y + 0.005, z(a + 0.004)];
          m.facets("louvre", [v(-w, 4.22, 0.84), v(w, 4.22, 0.84), v(w, 4.42, 0.86), v(-w, 4.22, 0.84), v(w, 4.42, 0.86), v(-w, 4.42, 0.86), v(-w, 4.42, 0.86), v(w, 4.42, 0.86), v(w, 4.585, 0.6), v(-w, 4.42, 0.86), v(w, 4.585, 0.6), v(-w, 4.585, 0.6)], [0, 0.6, s]);
        }
      });
  });
  // the fan's flat shutter over the radiator, a gangway of grating along its middle
  m.scope("fan shutter", () => {
    block(m, "roofShade", 3.3, 5.42, 4.28, 4.4, -0.68, 0.68);
    for (let i = 0; i < 10; i++) {
      const x = 3.35 + i * 0.205;
      for (const s of [-1, 1]) m.facets("shutter", [[x, 4.405, s * 0.19], [x, 4.405, s * 0.64], [x + 0.185, 4.435, s * 0.64], [x, 4.405, s * 0.19], [x + 0.185, 4.435, s * 0.64], [x + 0.185, 4.435, s * 0.19]], [-0.25, 1, 0]);
    }
    block(m, "shutter", 3.34, 5.38, 4.39, 4.455, -0.17, 0.17);
    for (const s of [-1, 1]) block(m, "roofShade", 3.335, 5.385, 4.39, 4.445, s > 0 ? 0.65 : -0.676, s > 0 ? 0.676 : -0.65);
    for (const x of [3.304, 5.386]) block(m, "roofShade", x, x + 0.03, 4.39, 4.447, -0.678, 0.678);
  });
  m.scope("hatch", () => block(m, "roofShade", 5.62, 6.12, 4.36, 4.45, -0.34, 0.34));
  m.emit("smoke", [1.95, 4.56, 0], 0.2);
  m.scope("exhaust", () => {
    if (p.dome) {
      m.prism("exhaust", ngon(8, 0.3, 0, 1.95, 0), 4.36, 4.47, false);
      m.loft("roofShade", ngon(12, 0.44, 0, 1.95, 0), 4.47, ngon(12, 0.4, 0, 1.95, 0), 4.53);
      m.cap("exhaust", ngon(12, 0.44, 0, 1.95, 0), 4.47, false);
    } else {
      block(m, "roofShade", 1.62, 2.28, 4.36, 4.46, -0.36, 0.36);
      block(m, "exhaust", 1.7, 2.2, 4.46, 4.48, -0.28, 0.28);
    }
  });
  // the horns: one ahead of the shutter pointing forward, one behind the cab pointing back
  for (const [name, e, x, z] of [["front horn", 1, 2.62, 0.3], ["rear horn", -1, -4.2, 0.3]] as const)
    m.scope(name, () => {
      block(m, "steelDark", x - 0.05, x + 0.05, 4.34, 4.55, z - 0.04, z + 0.04);
      m.sweep("horn", "x", ngon(7, 0.028, 0, z, 4.585), x - e * 0.16, ngon(7, 0.034, 0, z, 4.585), x + e * 0.22, true);
      m.sweep("horn", "x", ngon(7, 0.034, 0, z, 4.585), x + e * 0.22, ngon(7, 0.085, 0, z, 4.585), x + e * 0.4, false);
      surfaceDecal(m, "horn", (w, y, d) => [x + e * (0.4 + d), y, w], [e, 0, 0], [ngon(7, 0.085, 0, z, 4.585)], 0);
      surfaceDecal(m, "louvre", (w, y, d) => [x + e * (0.4 + d), y, w], [e, 0, 0], [ngon(7, 0.066, 0, z, 4.585)], 0.004);
    });
  // the cab's ventilators behind the headlight of the cab without a radiator
  m.scope("ventilators", () => {
    for (const [x, z, r, y] of [[-7.1, 0.4, 0.17, 4.42]] as const) {
      m.prism("roofShade", ngon(6, 0.06, 0, x, z), 4.2, y, false);
      m.prism("roofShade", ngon(8, r, 0, x, z), y, y + 0.035);
      m.cap("roofShade", ngon(8, r, 0, x, z), y, false);
    }
  });
}

/** A window in the straight wall: a pressed frame, a black seal and its glass. */
function pane(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, r = 0.085): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  m.scope("frame", () => surfaceDecal(m, "redLight", at, n, [roundRect(x0 - 0.04, x1 + 0.04, y0 - 0.04, y1 + 0.04, r + 0.03, 1)], 0.005));
  m.scope("seal", () => surfaceDecal(m, "rubber", at, n, [roundRect(x0, x1, y0, y1, r, 2)], 0.009));
  m.scope("glass", () => surfaceDecal(m, "glass", at, n, [roundRect(x0 + 0.022, x1 - 0.022, y0 + 0.022, y1 - 0.022, r - 0.02, 2)], 0.013));
}

/** A dark grille of level slats, its corners rounded. */
function grille(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, slats: number, frame = "rubber", slat = "grilleSlat"): void {
  const at = wall(s), n: Vec3 = [0, 0, s];
  m.scope("frame", () => surfacePanel(m, frame, at, n, roundRect(x0, x1, y0, y1, 0.05, 1), -0.01, 0.018));
  m.scope("slats", () => {
    const q: Ring[] = [], h = (y1 - y0 - 0.07) / slats;
    for (let i = 0; i < slats; i++) q.push(rect(x0 + 0.03, y0 + 0.035 + i * h, x1 - 0.03, y0 + 0.035 + (i + 0.45) * h));
    surfaceDecal(m, slat, at, n, q, 0.023);
  });
}

/** A pressed rib along the wall: a face leaning up, one leaning down. */
function rib(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y: number, h: number, d: number): void {
  const at = wall(s), [a, b, c, e] = [at(x0, y - h / 2, 0.001), at(x1, y - h / 2, 0.001), at(x1, y, d), at(x0, y, d)], [f, g] = [at(x1, y + h / 2, 0.001), at(x0, y + h / 2, 0.001)];
  m.facets(`${mat}Shade`, [a, b, c, a, c, e], [0, -d * 2, s * h]);
  m.facets(`${mat}Light`, [e, c, f, e, f, g], [0, d * 2, s * h]);
}
/** The three ribs of each of the three groups, by height. */
const RIBS = [[2.44, 2.482, 2.524], [2.176, 2.218, 2.26], [1.93, 1.972, 2.014]] as const;

/** A door in the wall with its window, handle in a round recess and steel kick plate; `h` the handle's side. */
function door(m: MeshBuilder, s: number, a: number, b: number, h: number, kick: string): void {
  const at = wall(s), n: Vec3 = [0, 0, s], y0 = 1.757, y1 = 3.42, t = 0.014, x = h > 0 ? b - 0.09 : a + 0.09;
  m.scope("joint", () => surfaceDecal(m, "redShade", at, n, [rect(a, y0, a + t, y1), rect(b - t, y0, b, y1), rect(a + t, y1 - t, b - t, y1), rect(a + t, y0, b - t, y0 + 0.01)], 0.004));
  m.scope("window", () => pane(m, s, a + 0.05, b - 0.05, PANE_Y[0], PANE_Y[1] - 0.02, 0.085));
  m.scope("handle", () => {
    const arc: Ring[] = [], K = 4, P = (r: number, i: number): [number, number] => { const g = Math.PI / 2 + (Math.PI * i) / K; return [x + h * 0.06 + h * r * Math.cos(g), 2.57 + r * Math.sin(g)]; };
    for (let i = 0; i < K; i++) arc.push([P(0.15, i), P(0.15, i + 1), P(0.135, i + 1), P(0.135, i)]);
    surfaceDecal(m, "redShade", at, n, arc, 0.004);
    surfacePanel(m, "chrome", at, n, rect(x + h * 0.03 - 0.018, 2.46, x + h * 0.03 + 0.018, 2.68), 0, 0.014);
    surfacePanel(m, "chrome", at, n, rect(Math.min(x + h * 0.03, x - h * 0.1), 2.575, Math.max(x + h * 0.03, x - h * 0.1), 2.605), 0.014, 0.04);
  });
  m.scope("kick plate", () => surfaceDecal(m, kick, at, n, [[[a + 0.07, 1.768], [b - 0.07, 1.768], [b - 0.02, 1.83], [b - 0.02, 1.925], [a + 0.02, 1.925], [a + 0.02, 1.83]]], 0.008));
}
/** A long bright handrail beside a door, in its dark groove. */
function handrail(m: MeshBuilder, s: number, x: number): void {
  const at = wall(s);
  surfaceDecal(m, "redShade", at, [0, 0, s], [rect(x - 0.03, 1.755, x + 0.03, 3.4)], 0.003);
  m.rod("rail", at(x, 1.76, 0.032), at(x, 3.33, 0.032), 0.016, 4);
  for (const y of [1.8, 3.29]) m.rod("rail", at(x, y, -0.005), at(x, y, 0.032), 0.014, 4, false);
}

/** One cab's side at end e: the fixed front pane and the sliding ones, the pressed ribs, the door on all but the left rear. */
function cabSide(m: MeshBuilder, s: number, e: number, p: Cd781Paint): void {
  const at = wall(s), n: Vec3 = [0, 0, s], [y0, y1] = CAB_WINDOW.y, X = (a: number, b: number) => mirror(e, a, b);
  m.scope("cab window", () => {
    const [w0, w1] = X(CAB_WINDOW.s[0], CAB_WINDOW.s[1]);
    m.scope("seal", () => surfaceDecal(m, "rubber", at, n, [roundRect(w0, w1, y0, y1, 0.09, 2)], 0.009));
    // the seal's front edge, standing off the wall where that turns into the corner
    m.scope("edge", () => { const v = (y: number, d: number): Vec3 => at(e * CAB_WINDOW.s[1], y, d); m.facets("rubber", [v(y0 + 0.06, -0.03), v(y1 - 0.06, -0.03), v(y1 - 0.09, 0.009), v(y0 + 0.06, -0.03), v(y1 - 0.09, 0.009), v(y0 + 0.09, 0.009)], [e, 0, 0]); });
    m.scope("glass", () => {
      const [a, b] = X(6.67, 7.21), [c, d] = X(7.235, 7.52);
      surfaceDecal(m, "glass", at, n, [rect(a, y0 + 0.03, b, y1 - 0.03)], 0.016);
      // the front pane is cut round at its outer corners
      const q: Ring = e > 0 ? [[c, y0 + 0.03], [d - 0.06, y0 + 0.03], [d, y0 + 0.09], [d - 0.012, y1 - 0.1], [d - 0.075, y1 - 0.03], [c, y1 - 0.03]] : [[c + 0.06, y0 + 0.03], [d, y0 + 0.03], [d, y1 - 0.03], [c + 0.075, y1 - 0.03], [c + 0.012, y1 - 0.1], [c, y0 + 0.09]];
      surfaceDecal(m, "glass", at, n, [q], 0.016);
    });
    m.scope("sash", () => {
      const bar = (a: number, b: number, c: number, d: number, o: number) => { const [u, v] = X(a, b); surfacePanel(m, "chrome", at, n, rect(u, c, v, d), 0.01, o); };
      bar(6.64, 7.235, y0 - 0.018, y0 + 0.022, 0.034);
      const [c, d] = X(6.8, 6.835);
      surfaceDecal(m, "chrome", at, n, [rect(c, y0 + 0.022, d, y1 - 0.02)], 0.02);
      const [u, v] = X(6.64, 7.235);
      surfacePanel(m, "red", at, n, rect(u, y1 - 0.02, v, y1 + 0.03), 0, 0.034);
      const [f, g] = X(7.205, 7.235);
      surfaceDecal(m, "red", at, n, [rect(f, y0 + 0.022, g, y1 - 0.02)], 0.022);
    });
  });
  m.scope("ribs", () => {
    const [a, b] = X(6.68, 7.5);
    for (const y of [1.97, 2.238, 2.503]) {
      // under the pale sweep the rib changes its paint with the wall
      if (p.band && y > BAND) {
        const c = 6.5 + ((y - BAND) / (BELT.y[0] + 0.02 - BAND)) * 0.5, [u, v] = X(c, 7.5);
        if (c - 6.68 > 0.02) { const [f, g] = X(6.68, c); rib(m, "red", s, f, g, y, 0.05, 0.016); }
        rib(m, p.band, s, c > 6.68 ? u : a, c > 6.68 ? v : b, y, 0.05, 0.016);
      } else rib(m, p.band ?? "red", s, a, b, y, 0.05, 0.016);
    }
  });
  if (s < 0 && e < 0) return;
  const [d0, d1] = X(DOOR[0], DOOR[1]);
  m.scope("door", () => door(m, s, d0, d1, e, p.band ? "louvre" : "chrome"));
  m.scope("handrails", () => { for (const x of [5.775, 6.51]) handrail(m, s, e * x); });
}

/** The radiator's shutter: a red frame, three panels of level blades, the yellow line running over them. */
function shutter(m: MeshBuilder, s: number, p: Cd781Paint): void {
  const at = wall(s), n: Vec3 = [0, 0, s], [x0, x1] = SHUTTER.x, [y0, y1] = SHUTTER.y, [a, b] = [y0 + 0.05, y1 - 0.05];
  m.scope("frame", () => {
    for (const [u, v, c, d] of [[x0, x1, y0, a], [x0, x1, b, y1], [x0, x0 + 0.055, a, b], [x1 - 0.055, x1, a, b], [4.085, 4.115, a, b], [4.865, 4.895, a, b]] as const) surfacePanel(m, "redLight", at, n, rect(u, c, v, d), -0.01, 0.034);
    surfaceDecal(m, "shutterGap", at, n, [rect(x0 + 0.055, a, x1 - 0.055, b)], 0.002);
  });
  const N = 18, h = (b - a) / N;
  const [u, v] = [x0 + 0.055, x1 - 0.055];
  m.scope("blades", () => {
    const lit: Vec3[] = [], under: Vec3[] = [];
    for (let k = 0; k < N; k++) {
      // a blade leaning out at its foot, its underside in shadow
        const y = a + k * h, [c, d, e, f] = [at(u, y + 0.012, 0.03), at(v, y + 0.012, 0.03), at(v, y + h, 0.008), at(u, y + h, 0.008)], [g, q] = [at(u, y + 0.012, 0.004), at(v, y + 0.012, 0.004)];
        lit.push(c, d, e, c, e, f);
        under.push(g, q, d, g, d, c);
      }
      m.facets("red", lit, [0, 0.4, s]);
      m.facets("shutterGap", under, [0, -1, 0]);
  });
  const line = p.line;
  if (line) m.scope("line", () => surfacePanel(m, line, at, n, rect(x0, LINE[0], x1, LINE[1]), 0.02, 0.038));
}

function machineRoom(m: MeshBuilder, s: number, p: Cd781Paint): void {
  const at = wall(s), n: Vec3 = [0, 0, s], left = s < 0;
  const windows: Pt[] = left ? [LEFT_WINDOW, ...WINDOWS.slice(2)] : WINDOWS;
  m.scope("windows", () => windows.forEach(([a, b], i) => m.scope(`window ${left && i > 0 ? i + 2 : i + 1}`, () => pane(m, s, a, b, PANE_Y[0], PANE_Y[1]))));
  const tall = left ? TALL_LEFT : TALL;
  m.scope("tall grille", () => grille(m, s, tall[0], tall[1], 2.455, 3.45, 15));
  m.scope("intake", () => grille(m, s, 2.575, 3.085, 2.63, 2.945, 7));
  if (!left) m.scope("lower grille", () => grille(m, s, 1.15, 2.1, 1.775, 2.29, 11, p.band ? "steelDark" : "rubber", p.band ? "creamShade" : "grilleSlat"));
  else {
    m.scope("inner door", () => door(m, s, INNER_DOOR[0], INNER_DOOR[1], -1, p.band ? "louvre" : "chrome"));
    m.scope("handrails", () => { for (const x of [-3.98, -3.225]) handrail(m, s, x); });
  }
  m.scope("shutter", () => shutter(m, s, p));
  // what interrupts the line and the ribs: the grilles, the inner door with its rails, the joints of the wall
  const cuts: Pt[] = left ? [[-4.6, -3.13], [-3.12, -3.03]] : [[-4.63, -4.11], [-3.12, -3.04]];
  const runs = (from: number, to: number, holes: readonly Pt[]): Pt[] => {
    const out: Pt[] = [];
    let a = from;
    for (const h of holes) { if (h[0] - a > 0.05) out.push([a, h[0]]); a = Math.max(a, h[1]); }
    if (to - a > 0.05) out.push([a, to]);
    return out;
  };
  const start = left ? -6.4 : -5.68;
  const line = p.line;
  if (line)
    m.scope("line", () => {
      const holes: Pt[] = [left ? [-4.6, -3.13] : [-4.61, -4.13], [2.565, 3.095]];
      surfaceDecal(m, line, at, n, runs(left ? -6.42 : -5.73, SHUTTER.x[0], holes).map(([a, b]) => rect(a, LINE[0], b, LINE[1])), 0.005);
    });
  m.scope("ribs", () => {
    RIBS.forEach((ys, g) => {
      const mat = g === 2 && p.band ? p.band : "red";
      const holes: Pt[] = g === 1 && !left ? [cuts[1]!] : g === 2 && !left ? [[-4.6, -4.1], cuts[1]!] : [...cuts];
      if (!left && g > 0) holes.push([1.1, 2.15]);
      for (const [a, b] of runs(start, 3.1, holes)) for (const y of ys) rib(m, mat, s, a, b, y, 0.034, 0.015);
      // under the shutter
      if (g === 2) for (const [a, b] of [[3.33, 4.1], [4.66, 5.68]] as const) for (const y of ys) rib(m, mat, s, a, b, y, 0.034, 0.015);
    });
    for (const y of [2.95, 3.28]) {
      rib(m, "red", s, 2.2, 2.45, y, 0.034, 0.015);
      if (left) for (const x of [-6.35, -5.02]) rib(m, "red", s, x, x + 0.28, y, 0.034, 0.015);
    }
  });
  m.scope("joints", () => surfaceDecal(m, "redShade", at, n, [-3.08, 3.19].map((x) => rect(x - 0.012, LIP + 0.012, x + 0.012, EAVES - 0.022)), 0.003));
  m.scope("hatches", () => {
    const q = (a: number, b: number, c: number, d: number): Ring[] => [rect(a, c, b, c + 0.008), rect(a, d - 0.012, b, d), rect(a, c, a + 0.008, d), rect(b - 0.008, c, b, d)];
    surfaceDecal(m, "redShade", at, n, [...(left ? [] : q(-4.565, -4.14, 1.78, 2.095)), ...q(4.17, 4.6, 1.78, 2.095)], 0.004);
    surfaceDecal(m, "white", at, n, left ? [rect(4.36, 1.9, 4.41, 1.95)] : [rect(-4.375, 1.9, -4.325, 1.95), rect(4.36, 1.9, 4.41, 1.95)], 0.005);
  });
  m.scope("number plate", () => {
    // on the line between the fifth and the sixth window, the owner's small plate over it
    const x = 0.05, y = p.band ? 2.6 : 2.625, w = wordWidth(p.number, 0.115, INK);
    surfacePanel(m, "white", at, n, rect(x - w / 2 - 0.05, y - 0.1, x + w / 2 + 0.05, y + 0.1), -0.005, 0.02);
    surfaceDecal(m, "plate", at, n, [rect(x - w / 2 - 0.036, y - 0.086, x + w / 2 + 0.036, y + 0.086)], 0.024);
    m.facets("white", letters(p.number, x - (s * w) / 2, y - 0.0575, 0.115, s < 0, INK).map(([u, v]) => at(u, v, 0.028)), n);
    surfacePanel(m, "plate", at, n, rect(x - 0.1, 2.88, x + 0.1, 2.96), 0, 0.014);
    surfaceDecal(m, "white", at, n, [rect(x - 0.065, 2.905, x + 0.065, 2.935)], 0.018);
  });
  // the diamond of 781 462 stands on its right side only
  if (!left || p.plate === "oval") m.scope("builder's plate", () => {
    const x = left ? -5.02 : -3.51, y = 2.7;
    const ring = (k: number): Ring => (p.plate === "oval" ? ngon(16, 1, 0, 0, 0).map(([u, v]): [number, number] => [x + u * 0.2 * k, y + v * 0.13 * k]) : [[x - 0.19 * k, y], [x, y - 0.14 * k], [x + 0.19 * k, y], [x, y + 0.14 * k]]);
    surfacePanel(m, "white", at, n, ring(1), 0, 0.014);
    surfaceDecal(m, "plate", at, n, [ring(0.9)], 0.018);
    surfaceDecal(m, "white", at, n, [rect(x - 0.012, y - 0.05, x + 0.012, y + 0.045), rect(x - 0.05, y + 0.02, x - 0.012, y + 0.04), rect(x + 0.012, y + 0.02, x + 0.05, y + 0.04), rect(x - 0.1, y - 0.075, x + 0.1, y - 0.062)], 0.022);
  });
  m.scope("lettering", () => {
    // the stencils along the sill, as short lines
    surfaceDecal(m, "white", at, n, [rect(-5.43, 1.575, -5.36, 1.583), rect(5.36, 1.575, 5.43, 1.583), rect(-0.3, 1.655, 0.12, 1.668), rect(-0.3, 1.635, 0.02, 1.646), rect(1.0, 1.655, 1.2, 1.668), rect(-1.4, 1.65, -1.25, 1.663)], 0.004);
    if (p.emblem === "cd") {
      const c = left ? 2.33 : -5.15;
      m.facets("white", cdLogo(0, 2.6, 0.16, 0.035).map(([u, v]) => at(c + s * u, v, 0.004)), n);
    }
  });
}

export function cd781Body(m: MeshBuilder, p: Cd781Paint): void {
  m.scope("shell", () => shell(m, p));
  m.scope("roof", () => roof(m, p));
  const f = faceOf(p);
  for (const e of [1, -1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      m.scope("nose", () => drawCabFace(m, f, e, TIP, SECTION, { sides: [[0, 0, "red"]], face: [], roof: "roofGrey", skirt: "under", S: 9, A: 0, number: "" }));
      headlight(m, e);
    });
  m.scope("sides", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        machineRoom(m, s, p);
        for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => cabSide(m, s, e, p));
      });
  });
}

/** The skirt's plan at the body's foot (cd781Under.ts): the same bow and corner as the face's. */
export const PLAN = { bow: BOW, corner: CORNER, depth: DEPTH } as const;
