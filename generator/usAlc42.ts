// The Siemens Charger in Amtrak's paint (docs/models/us-carbodies.md): the long-distance ALC-42 of 2021 in
// Phase VII, as Amtrak 363, and the state services' SC-44 of 2017 in the Amtrak Midwest scheme, as IDTX 4610.
// The two share the body and the raked cab; the lower face, its lamps and the paint differ. The cab's surface
// is in usAlc42Nose.ts, the trucks and the tank in usAlc42Under.ts. Registered with the other North American
// carbodies (usCarbodies.ts).
//
// d is metres back from the nose tip, y over the rail. Positions along the sides were read through the solved
// cameras of 363 (right side), 315, 374 and 4603 (left side), 304 and 1401 (the roof)
// (assets/siemens-alc42/SOURCES.md).

import { MeshBuilder as Builder, ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { type Pt } from "./sliceLoft.ts";
import { line } from "./emdF7Nose.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { box, field, grab, laid, lineOn, on, plateOn, rounded, type Flat } from "./usF40phNose.ts";
import {
  ALC_CREASE, ALC_FOOT, ALC_FRONT, ALC_JOIN, ALC_LENGTH, ALC_ROOF, ALC_ROOF_W, ALC_SEAM, ALC_W, SS, STATIONS, WELL_EDGE, WELL_FRONT,
  alcLerp, alcPillar, alcSurface, alcX as X, arch, cove, drape, drapeLine, onFace, paintFacets, paintSplit, type AlcFace, type AlcSurface, type Facet,
} from "./usAlc42Nose.ts";
import { ALC_TRUCKS, drawAlc42Under } from "./usAlc42Under.ts";

/** The rear wall. */
const REAR = 21.19;

// --- liveries --------------------------------------------------------------------------------

const PAL = {
  alcNavy: paint("#1a2348", 0.35), alcRed: paint("#d3222f", 0.35), alcWhite: paint("#eceeee", 0.4), alcBlue: paint("#1d4f86", 0.35),
  alcRoof: paint("#2a3350", 0.55), alcRoofBlue: paint("#2a5584", 0.5),
  alcMidBlue: paint("#20397c", 0.35), alcSilver: paint("#c3c8cc", 0.4), alcDot: paint("#2f3b5e", 0.45), alcGrey: paint("#54585e", 0.6), alcMark: paint("#2b375c", 0.45),
  alcMask: paint("#17181b", 0.3), alcShade: paint("#0f1113", 0.35), alcSeam: paint("#0d0f14", 0.7), alcSeamGrey: paint("#4b4f56", 0.6), alcSilverSeam: paint("#8d9297", 0.6),
  alcDisplay: paint("#626b60", 0.35), alcMesh: paint("#33363a", 0.8), alcSlat: paint("#62666a", 0.6), alcMeshTan: paint("#7d7566", 0.8), alcSlatTan: paint("#8b8270", 0.7), alcFrame: paint("#9ea4a9", 0.5),
  alcRail: paint("#c9cdd0", 0.35), alcMirror: paint("#b9bfc4", 0.3), alcBezel: paint("#a9aeb2", 0.3), alcSocketBlue: paint("#2c78cf", 0.45), alcSocketRed: paint("#cf2a2f", 0.45), alcAmber: paint("#d98a25", 0.4),
  alcHose: paint("#17181a", 0.8), alcPlough: paint("#3c3f43", 0.7), alcBlade: paint("#6a6459", 0.85), alcIron: paint("#6b4c3e", 0.85), alcKnuckle: paint("#7d5a48", 0.85), alcPad: paint("#d9dbd6", 0.6), alcRoofDark: paint("#24262b", 0.75), alcRoofGrey: paint("#8f959b", 0.55), alcHorn: paint("#a39a85", 0.4),
  alcTyre: paint("#3c3e41", 0.6), alcDisc: paint("#b4b1a4", 0.45), alcTruck: paint("#4a4c4c", 0.7), alcTruckLight: paint("#686b6c", 0.65), alcTruckDark: paint("#2b2d2f", 0.85), alcSpring: paint("#5d5f5f", 0.6),
  alcPlate: paint("#3c7f6c", 0.5), alcLabel: paint("#d0562f", 0.5), alcTank: paint("#404347", 0.7), alcUnder: paint("#1d1f22", 0.9), alcTread: paint("#8b8f92", 0.6),
  // the panes: lighter than the black round them, as the photographs show them by day
  alcGlass: { color: "#3a4853", metallic: 0.2, roughness: 0.12, glass: true },
} satisfies Record<string, MaterialSpec>;

/** Boundary lines over the body, [d, y] on the side and [d, s] on the cove (s = 1 the crease, 0 the roof's edge). */
interface Livery {
  title: string;
  face: AlcFace;
  number: string;
  /** The foot's stripes under the main paint. */
  foot: ReadonlyArray<readonly [number, number, string]>;
  cab: string;
  /** The side's and the roof's paint ahead of the swoosh and behind it. */
  body: string;
  rear: string;
  roof: string;
  roofRear: string;
  mesh: readonly [string, string];
  seam: string;
}
export const ALC_LIVERIES: Record<string, Livery> = {
  phaseVII: {
    title: "Amtrak Phase VII", face: "alc", number: "363", foot: [[ALC_FOOT, 1.22, "alcRed"], [1.22, 1.262, "alcWhite"]],
    cab: "alcNavy", body: "alcNavy", rear: "alcBlue", roof: "alcRoof", roofRear: "alcRoofBlue", mesh: ["alcMesh", "alcSlat"], seam: "alcSeam",
  },
  midwest: {
    title: "Amtrak Midwest", face: "sc", number: "4610", foot: [[ALC_FOOT, 1.56, "alcGrey"], [1.56, 1.68, "alcRed"]],
    cab: "alcMidBlue", body: "alcSilver", rear: "alcSilver", roof: "alcSilver", roofRear: "alcSilver", mesh: ["alcMeshTan", "alcSlatTan"], seam: "alcSilverSeam",
  },
};
const seven = (l: Livery) => l.face === "alc";

/** Phase VII: the white sweep's lower and upper edge on the cab side, and where they run on over the cove to the roof. */
const SWEEP_LOW: readonly Pt[] = [[ALC_FRONT, 2.655], [0.95, 2.84], [1.4, 3.05], [1.95, 3.3], [2.7, 3.59], [3.2, 3.77], [3.8, ALC_CREASE]];
const SWEEP_HIGH: readonly Pt[] = [[ALC_FRONT, 2.71], [0.93, 2.99], [1.3, 3.27], [1.75, 3.555], [2.2, 3.755], [2.55, 3.88], [2.8, 3.937]];
const COVE_LOW: readonly Pt[] = [[0, 5.2], [0.55, 4.35], [1, 3.8]];
const COVE_HIGH: readonly Pt[] = [[0, 4.8], [0.33, 4.1], [0.66, 3.42], [0.81, 3.12], [1, 2.8]];
/** The swoosh's front and rear edge, d by y, and over the cove by s. */
const SWOOSH_F: readonly Pt[] = [[1.262, 7.1], [1.57, 7.52], [2.0, 8.12], [2.4, 8.76], [2.82, 9.55], [3.34, 10.55], [ALC_CREASE, 11.95]];
const SWOOSH_R: readonly Pt[] = [[1.262, 7.86], [1.57, 8.2], [2.0, 8.64], [2.4, 9.14], [2.82, 9.8], [3.34, 10.75], [ALC_CREASE, 12.2]];
const COVE_F: readonly Pt[] = [[0, 12.25], [1, 11.95]];
const COVE_R: readonly Pt[] = [[0, 12.75], [1, 12.2]];
/** Midwest: the white over the pillar's inner edge by station (the share of the pillar it covers). */
const WHITE_BAND: readonly Pt[] = [[0, 0], [0.5, 0.14], [1, 0.2], [2, 0.24], [3, 0.27], [4, 0.3], [5, 0.33], [6, 0.35], [7, 0.4], [7.5, 0.47], [8, 0.6], [8.5, 0.78], [9, 1]];

// --- flats, lettering, the travel mark ---------------------------------------------------------

/** The side wall on side s in (d, y); the roof in (d, z). */
const sideFlat = (s: number): Flat => ({ o: [X(0), 0, s * ALC_W], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, s] });
const roofFlat = (y = ALC_ROOF): Flat => ({ o: [X(0), y, 0], u: [-1, 0, 0], v: [0, 0, 1], n: [0, 1, 0] });
/** Strip k of the cove on side s in (d, t), t from its upper edge (0) to its lower one (1). */
function coveFlat(s: number, k: number): Flat {
  const a = cove(SS[k]!), b = cove(SS[k + 1]!), [dy, dz] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dy, dz);
  return { o: [X(0), a[0], s * a[1]], u: [-1, 0, 0], v: [0, dy, s * dz], n: [0, dz / l, (-s * dy) / l] };
}
/** Lettering on a flat, centred at a, foot at b, running along `dir` in a. */
function text(m: MeshBuilder, mat: string, f: Flat, t: string, a: number, dir: number, b: number, h: number, w: number, gap: number, weight: number, p = 0.006): void {
  const q = strokeText(t, -strokeWidth(t, w, gap) / 2, b, h, w, gap, false, weight);
  laid(m, mat, f, q.map(([u, v]): Pt => [a + dir * u, v]), p);
}
const oval = (y0: number, y1: number): Pt[] => Array.from({ length: 10 }, (_, i): Pt => [0.5 + 0.5 * Math.cos((Math.PI * i) / 5), (y0 + y1) / 2 + ((y1 - y0) / 2) * Math.sin((Math.PI * i) / 5)]);
/** The two units' figures: centre lines in a unit box, closed or open. */
const FIGURES: Record<string, ReadonlyArray<{ closed?: boolean; path: Pt[] }>> = {
  "0": [{ closed: true, path: oval(0, 1) }],
  "1": [{ path: [[0.2, 0.78], [0.62, 1], [0.62, 0]] }],
  "3": [{ path: [[0.02, 0.86], [0.24, 1], [0.7, 1], [0.93, 0.86], [0.93, 0.66], [0.72, 0.54], [0.36, 0.54]] }, { path: [[0.72, 0.54], [0.98, 0.38], [0.98, 0.16], [0.74, 0], [0.24, 0], [0, 0.14]] }],
  "4": [{ path: [[1, 0.24], [0.02, 0.24], [0.72, 1], [0.72, 0]] }],
  "6": [{ closed: true, path: oval(0, 0.6) }, { path: [[0.0, 0.32], [0.05, 0.64], [0.2, 0.88], [0.44, 1], [0.7, 1], [0.93, 0.86]] }],
};
/** Figures on a flat, centred at a, foot at b, running along `dir`. */
function figures(m: MeshBuilder, f: Flat, t: string, a: number, dir: number, b: number, h: number, w: number, gap: number, weight: number, mat: string): void {
  for (let i = 0; i < t.length; i++) {
    const u0 = i * (w + gap) - (t.length * (w + gap) - gap) / 2 + weight / 2;
    for (const g of FIGURES[t.charAt(i)]!)
      for (const q of line(g.path.map(([x, y]): Pt => [a + dir * (u0 + x * (w - weight)), b + weight / 2 + y * (h - weight)]), weight, g.closed)) field(m, mat, f, q, 0.007);
  }
}
/** Amtrak's travel mark: three bands fanning out from its upper right, as convex quads in a unit wide; u rightward as read, v down from its top. */
const MARK: Pt[][] = (() => {
  const bands: Array<[Pt[], Pt[]]> = [
    [[[0, -0.17], [0.42, 0.0], [1, 0]], [[0.075, -0.3], [0.42, -0.07], [1, -0.012]]],
    [[[0.15, -0.35], [0.46, -0.1], [0.97, -0.025]], [[0.29, -0.49], [0.52, -0.16], [0.97, -0.035]]],
    [[[0.4, -0.53], [0.6, -0.2], [0.95, -0.045]], [[0.52, -0.62], [0.66, -0.26], [0.95, -0.055]]],
  ];
  const at = ([a, b, c]: Pt[], t: number): Pt => { const w = 1 - t; return [w * w * a![0] + 2 * w * t * b![0] + t * t * c![0], w * w * a![1] + 2 * w * t * b![1] + t * t * c![1]]; };
  const out: Pt[][] = [];
  for (const [p, q] of bands) for (let i = 0; i < 6; i++) out.push([at(p, i / 6), at(p, (i + 1) / 6), at(q, (i + 1) / 6), at(q, i / 6)]);
  return out;
})();
function mark(m: MeshBuilder, mat: string, f: Flat, a0: number, dir: number, top: number, w: number, h: number): void {
  for (const q of MARK) field(m, mat, f, q.map(([u, v]): Pt => [a0 + dir * u * w, top + v * h]), 0.006);
}

// --- the shell -----------------------------------------------------------------------------------

/** Quads between two edges over the columns `ds`, on a flat. */
function columns(m: MeshBuilder, mat: string, f: Flat, ds: readonly number[], lo: (d: number) => number, hi: (d: number) => number): void {
  for (let i = 0; i + 1 < ds.length; i++) {
    const [a, b] = [ds[i]!, ds[i + 1]!], q: Pt[] = [[a, lo(a)], [b, lo(b)]];
    if (hi(b) - lo(b) > 1e-6) q.push([b, hi(b)]);
    if (hi(a) - lo(a) > 1e-6) q.push([a, hi(a)]);
    if (q.length > 2) field(m, mat, f, q);
  }
}
/** Quads between two edges d(y) over the rows `ys`, on a flat. */
function rows(m: MeshBuilder, mat: string, f: Flat, ys: readonly number[], a: (y: number) => number, b: (y: number) => number): void {
  for (let i = 0; i + 1 < ys.length; i++) { const [p, q] = [ys[i]!, ys[i + 1]!]; field(m, mat, f, [[a(p), p], [b(p), p], [b(q), q], [a(q), q]]); }
}
const merged = (...ts: ReadonlyArray<readonly number[]>): number[] => [...new Set(ts.flat())].sort((a, b) => a - b);

const ARCH: Pt[] = STATIONS.map((k) => arch(k));
const archY = (d: number) => alcLerp(ARCH, d);
/** Where the cab's own paint ends and the swoosh's rows begin (Phase VII). */
const SPLIT = 6.4;

function walls(m: MeshBuilder, l: Livery, s: number): void {
  const f = sideFlat(s), low = l.foot[l.foot.length - 1]![1];
  for (const [a, b, mat] of l.foot) field(m, mat, f, box(ALC_FRONT, REAR, a, b));
  const ds = ARCH.map((p) => p[0]);
  if (seven(l)) {
    const lo = (d: number) => alcLerp(SWEEP_LOW, d), hi = (d: number) => Math.min(archY(d), alcLerp(SWEEP_HIGH, d));
    const LO = SWEEP_LOW.map((p) => p[0]), HI = SWEEP_HIGH.map((p) => p[0]), last = HI[HI.length - 1]!;
    field(m, l.cab, f, box(ALC_FRONT, SPLIT, low, SWEEP_LOW[0]![1]));
    columns(m, l.cab, f, merged(LO, [SPLIT]), () => SWEEP_LOW[0]![1], (d) => (d > 3.8 ? ALC_CREASE : lo(d)));
    const inner = merged(ds.filter((d) => d < last), LO.filter((d) => d < last), HI);
    columns(m, "alcWhite", f, inner, lo, hi);
    columns(m, "alcWhite", f, merged([last, ALC_JOIN, 3.8], ds.filter((d) => d > last), [3.2]), lo, archY);
    columns(m, "alcRed", f, inner, hi, archY);
    const ys = SWOOSH_F.map((p) => p[0]), F = (y: number) => alcLerp(SWOOSH_F, y), R = (y: number) => alcLerp(SWOOSH_R, y);
    rows(m, l.body, f, ys, () => SPLIT, F);
    rows(m, "alcWhite", f, ys, F, R);
    rows(m, l.rear, f, ys, R, () => REAR);
  } else {
    field(m, l.cab, f, box(ALC_FRONT, ALC_JOIN, low, ARCH[0]![1]));
    columns(m, l.cab, f, ds, () => ARCH[0]![1], archY);
    field(m, l.body, f, box(ALC_JOIN, REAR, low, ALC_CREASE));
  }
}

/** The cove over the crease, and the paint that crosses it. */
function coves(m: MeshBuilder, l: Livery, s: number): void {
  for (let k = 0; k + 1 < SS.length; k++) {
    const f = coveFlat(s, k), [s0, s1] = [SS[k]!, SS[k + 1]!];
    const strip = (mat: string, a: readonly Pt[] | number, b: readonly Pt[] | number) => {
      const e = (t: readonly Pt[] | number, v: number) => (typeof t === "number" ? t : Math.max(ALC_JOIN, alcLerp(t, v)));
      const q: Pt[] = [[e(a, s0), 0], [e(b, s0), 0], [e(b, s1), 1], [e(a, s1), 1]];
      const poly = q.filter((p, i) => { const n = q[(i + 1) % 4]!; return Math.hypot(p[0] - n[0], p[1] - n[1]) > 1e-6; });
      if (poly.length > 2) field(m, mat, f, poly);
    };
    if (seven(l)) {
      strip("alcRed", ALC_JOIN, COVE_HIGH);
      strip("alcWhite", COVE_HIGH, COVE_LOW);
      strip(l.roof, COVE_LOW, COVE_F);
      strip("alcWhite", COVE_F, COVE_R);
      strip(l.roofRear, COVE_R, REAR);
    } else strip(l.roof, ALC_JOIN, REAR);
  }
}

/** The bolted flange along the crease, the cove's joints and its louvre behind the cab. */
function coveFittings(m: MeshBuilder, l: Livery, s: number): void {
  const low = coveFlat(s, 4), dark = seven(l) ? "alcSeam" : "alcSeamGrey";
  m.scope("flange", () => {
    plateOn(m, dark, sideFlat(s), box(ALC_JOIN + 0.42, REAR - 0.02, ALC_CREASE - 0.045, ALC_CREASE - 0.008), 0, 0.014);
    for (let i = 0; i < 54; i++) { const d = 3.95 + i * 0.32; if (d < REAR - 0.1) field(m, dark, low, box(d, d + 0.13, 0.3, 0.72), 0.005); }
  });
  m.scope("joints", () => {
    for (const d of [ALC_JOIN + 0.004, 6.0, 12.3, 15.9]) for (let k = 0; k + 1 < SS.length; k++) field(m, dark, coveFlat(s, k), box(d - 0.012, d + 0.012, 0, 1), 0.006);
  });
  m.scope("louvre", () => {
    for (const k of [1, 2]) {
      field(m, dark, coveFlat(s, k), box(3.58, 4.14, k === 1 ? 0.15 : 0, k === 1 ? 1 : 0.85), 0.007);
      for (let i = 0; i < 4; i++) field(m, seven(l) ? "alcRed" : l.roof, coveFlat(s, k), box(3.62, 4.1, 0.2 + i * 0.17 - (k - 1) * 0.12, 0.31 + i * 0.17 - (k - 1) * 0.12), 0.012);
    }
  });
}

function roofShell(m: MeshBuilder, l: Livery): void {
  const f = roofFlat(), w = ALC_ROOF_W, F = seven(l) ? COVE_F[0]![1] : 12.3;
  const [w0, w1] = [WELL_FRONT(l.face), WELL_EDGE];
  m.scope("shell", () => {
    field(m, l.roof, f, box(ALC_JOIN, HORNS.d[0], -w, w));
    for (const s of [1, -1]) field(m, l.roof, f, box(HORNS.d[0], HORNS.d[1], s * HORNS.w, s * w));
    field(m, l.roof, f, box(HORNS.d[1], F, -w, w));
    field(m, l.roofRear, f, box(F, REAR, -w, w));
  });
  m.scope("cab well", () => {
    // the open well behind the cab roof: walls down from its edges to the floor
    const y0 = 4.12;
    const pts: Vec3[] = [...w0.map((p): Vec3 => [X(p[0]), p[1], p[2]]), ...w1.slice(1).map((p): Vec3 => [X(p[0]), p[1], p[2]])];
    pts.push([X(ALC_JOIN), ALC_ROOF, 0]);
    for (const s of [1, -1])
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i]!, pts[i + 1]!], n: Vec3 = i < w0.length - 1 ? [-1, 0, 0] : i === pts.length - 2 ? [1, 0, 0] : [0, 0, -s];
        const A: Vec3 = [a[0], a[1], s * a[2]], B: Vec3 = [b[0], b[1], s * b[2]], C: Vec3 = [b[0], y0, s * b[2]], D: Vec3 = [a[0], y0, s * a[2]];
        m.facets("alcRoofDark", [A, B, C, A, C, D], n);
        if (i < pts.length - 2) m.facets("alcRoofDark", [[X(ALC_JOIN), y0, 0], C, D], [0, 1, 0]);
      }
  });
  m.scope("horn well", () => {
    const [x1, x0] = [X(HORNS.d[0]), X(HORNS.d[1])], [y0, y1, h] = [ALC_ROOF - 0.24, ALC_ROOF, HORNS.w];
    const wall = (p: Vec3[], n: Vec3) => m.facets("alcRoofDark", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
    wall([[x0, y0, -h], [x1, y0, -h], [x1, y0, h], [x0, y0, h]], [0, 1, 0]);
    for (const s of [1, -1]) wall([[x0, y0, s * h], [x1, y0, s * h], [x1, y1, s * h], [x0, y1, s * h]], [0, 0, -s]);
    wall([[x0, y0, -h], [x0, y0, h], [x0, y1, h], [x0, y1, -h]], [1, 0, 0]);
    wall([[x1, y0, -h], [x1, y0, h], [x1, y1, h], [x1, y1, -h]], [-1, 0, 0]);
  });
}
/** The open well of the horns. */
const HORNS = { d: [4.85, 5.95] as const, w: 0.52 };

// --- the cab end ------------------------------------------------------------------------------------

/** A disc on the face from p0 to p1 off it, its axis along the normal; a thin one is its front alone. */
function faceDisc(m: MeshBuilder, mat: string, at: { p: Vec3; n: Vec3 }, r: number, p0: number, p1: number, n = 14): void {
  const a = at.n, lu = Math.hypot(a[2], a[0]), u: Vec3 = [-a[2] / lu, 0, a[0] / lu];
  const v: Vec3 = [a[1] * u[2], a[2] * u[0] - a[0] * u[2], -a[1] * u[0]];
  const P = (i: number, h: number): Vec3 => {
    const t = (2 * Math.PI * i) / n, x = r * Math.cos(t), y = r * Math.sin(t);
    return [at.p[0] + a[0] * h + u[0] * x + v[0] * y, at.p[1] + a[1] * h + v[1] * y, at.p[2] + a[2] * h + u[2] * x + v[2] * y];
  };
  const front: Vec3[] = [];
  for (let i = 1; i + 1 < n; i++) front.push(P(0, p1), P(i, p1), P(i + 1, p1));
  m.facets(mat, front, a);
  if (p1 - p0 < 0.01) return;
  for (let i = 0; i < n; i++) {
    const [b, c] = [P(i, p0), P(i + 1, p0)], t = (2 * Math.PI * (i + 0.5)) / n;
    m.facets(mat, [b, c, P(i + 1, p1), b, P(i + 1, p1), P(i, p1)], [u[0] * Math.cos(t) + v[0] * Math.sin(t), v[1] * Math.sin(t), u[2] * Math.cos(t) + v[2] * Math.sin(t)]);
  }
}
/** A round boss on a flat from p0 to p1 off it. */
const discOn = (m: MeshBuilder, mat: string, f: Flat, a: number, b: number, r: number, p0: number, p1: number, n: number): void => faceDisc(m, mat, { p: on(f, a, b), n: f.n }, r, p0, p1, n);
const turned = (at: { p: Vec3; n: Vec3 }, t: number): { p: Vec3; n: Vec3 } => {
  const n: Vec3 = [at.n[0] * (1 - t) + t, at.n[1] * (1 - t), at.n[2] * (1 - t)], l = Math.hypot(n[0], n[1], n[2]);
  return { p: at.p, n: [n[0] / l, n[1] / l, n[2] / l] };
};
/** Lettering draped on the face, centred at z = 0 plus `zc`, read from the front (its right hand is -z). */
function faceText(m: MeshBuilder, mat: string, fs: readonly Facet[], t: string, zc: number, y: number, h: number, w: number, gap: number, weight: number, p = 0.007): void {
  const q = strokeText(t, -strokeWidth(t, w, gap) / 2, y, h, w, gap, false, weight);
  for (let i = 0; i + 2 < q.length; i += 3) drape(m, mat, fs, [q[i]!, q[i + 1]!, q[i + 2]!].map(([u, v]): Pt => [zc - u, v]), p);
}
const both = (poly: readonly Pt[], s: number): Pt[] => poly.map((q): Pt => [s * q[0], q[1]]);

/** The ALC-42's slanted lamp housing on the right: its panel in the skin and the clear cover inside it. */
const HOUSING: readonly Pt[] = [[1.36, 2.545], [1.18, 2.5], [0.98, 2.42], [0.8, 2.3], [0.64, 2.12], [0.57, 1.985], [0.58, 1.925], [0.68, 1.905], [0.95, 1.965], [1.15, 2.05], [1.31, 2.18], [1.375, 2.36]];
const COVER: readonly Pt[] = [[1.3, 2.487], [1.28, 2.492], [1.14, 2.452], [0.97, 2.365], [0.81, 2.232], [0.68, 2.07], [0.635, 1.98], [0.655, 1.955], [0.72, 1.955], [0.94, 2.005], [1.12, 2.085], [1.25, 2.205], [1.3, 2.35]];
/** The SC-44's mask below the vee, right half's outline mirrored to the left. */
const CHIN: readonly Pt[] = [[0.965, 2.675], [0.95, 2.45], [0.9, 2.26], [0.83, 2.14], [0.72, 2.075]];

function windscreen(m: MeshBuilder, l: Livery, sf: AlcSurface): void {
  const f = sf.mask;
  m.scope("windscreen", () => {
    for (const s of [1, -1]) {
      const pane: Pt[] = both([[0.03, 2.99], [0.885, 2.955], [0.9, 2.99], [1.005, 3.86], [0.99, 3.905], [0.03, 3.94]], s);
      m.scope("pane", () => drape(m, "alcGlass", f, pane, 0.004));
      // the tinted head of the pane with the running number
      m.scope("shade", () => drape(m, "alcShade", f, both([[0.03, 3.62], [0.976, 3.6], [1.005, 3.86], [0.99, 3.905], [0.03, 3.94]], s), 0.007));
      m.scope("number", () => faceText(m, "alcWhite", f, l.number, s * 0.68, 3.695, 0.13, 0.085, 0.03, 0.022, 0.011));
      m.scope("frame", () => drapeLine(m, "alcSeamGrey", f, pane, 0.016, 0.009, true));
    }
  });
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      // pivots low by the lamps, the blades leaning up toward the left as seen from the front
      const at = (z: number, y: number, h: number): Vec3 => { const q = onFace(f, z, y); return [q.p[0] + q.n[0] * h, q.p[1] + q.n[1] * h, q.p[2] + q.n[2] * h]; };
      const z0 = s > 0 ? 0.6 : -0.33, z1 = z0 - 0.28;
      m.rod("alcSeam", at(z0, 2.9, 0.0), at(z0, 2.9, 0.05), 0.028, 8);
      m.rod("alcSeam", at(z0, 2.9, 0.045), at(z1, 3.42, 0.05), 0.014, 6);
      m.rod("alcSeam", at(z0 + 0.05, 2.93, 0.045), at(z1 + 0.03, 3.42, 0.05), 0.009, 4);
      m.rod("alcSeam", at(z0 - 0.06, 3.06, 0.03), at(z1 - 0.06, 3.66, 0.03), 0.016, 6);
    }
  });
  m.scope("headlights", () => {
    drape(m, "alcShade", f, rounded(box(-0.34, 0.34, 2.71, 2.925), 0.09, 3), 0.005);
    for (const s of [1, -1]) {
      const at = turned(onFace(f, s * 0.173, 2.815), 0.35);
      m.scope("lamp", () => { faceDisc(m, "alcBezel", at, 0.105, -0.05, 0.03); faceDisc(m, "lampHead", at, 0.086, 0.03, 0.036); });
    }
  });
  m.scope("cab roof hatch", () => {
    drapeLine(m, "alcSeamGrey", f, rounded([[-0.42, 4.35], [-0.39, 4.13], [0.39, 4.13], [0.42, 4.35]], 0.05, 2), 0.014, 0.004, true);
  });
}

function face(m: MeshBuilder, l: Livery): void {
  const sf = alcSurface(l.face), skin = [...sf.stripe, ...sf.skin];
  m.scope("mask", () => paintFacets(m, "alcMask", sf.mask, [1, 1.5, 0]));
  m.scope("pillars", () => {
    for (const p of sf.pillars) {
      const out: Vec3 = [0.6, 1, p.s];
      if (seven(l)) paintSplit(m, "alcRed", "alcWhite", p.facets, (k) => (k < 7 ? 1 : seventh(k)), out);
      else paintSplit(m, "alcWhite", l.cab, p.facets, (k) => alcLerp(WHITE_BAND, k), out);
    }
  });
  m.scope("skin", () => {
    paintFacets(m, seven(l) ? "alcWhite" : l.cab, sf.stripe);
    paintFacets(m, l.cab, sf.skin);
    paintFacets(m, seven(l) ? l.cab : "alcGrey", sf.apron, [1, 0, 0]);
    // the floor behind its foot, back to the frame
    const foot: Vec3[] = [[X(0.8), ALC_FOOT, 0]];
    for (const q of sf.apron) for (const p of q.p) if (p[1] === ALC_FOOT && !foot.some((o) => Math.abs(o[2] - p[2]) < 1e-6)) foot.push(p);
    foot.push([X(0.8), ALC_FOOT, -ALC_W], [X(0.8), ALC_FOOT, ALC_W]);
    const ring = foot.slice(1).sort((a, b) => a[2] - b[2] || (a[2] < 0 ? a[0] - b[0] : b[0] - a[0]));
    for (let i = 0; i + 1 < ring.length; i++) m.facets("alcUnder", [foot[0]!, ring[i]!, ring[i + 1]!], [0, -1, 0]);
  });
  windscreen(m, l, sf);
  if (seven(l)) {
    m.scope("lamp housings", () => {
      for (const s of [1, -1]) {
        m.scope("housing", () => {
          drapeLine(m, "alcSeam", skin, both(rounded(HOUSING, 0.03, 1), s), 0.016, 0.004, true);
          drape(m, "alcShade", skin, both(COVER, s), 0.006);
          drapeLine(m, "alcBezel", skin, both(COVER, s), 0.013, 0.011, true);
          const w = turned(onFace(skin, s * 1.115, 2.245), 0.5), r = turned(onFace(skin, s * 0.875, 2.125), 0.5);
          faceDisc(m, "alcBezel", w, 0.115, -0.05, 0.03); faceDisc(m, "ditch", w, 0.095, 0.03, 0.037);
          faceDisc(m, "alcBezel", r, 0.095, -0.05, 0.028); faceDisc(m, "lampRed", r, 0.074, 0.028, 0.035);
        });
      }
    });
    m.scope("vee", () => {
      // the fine groove along the mask's foot over the white vee
      drapeLine(m, "alcSeamGrey", sf.mask, [[-0.9, 2.745], [-0.45, 2.645], [0, 2.55], [0.45, 2.645], [0.9, 2.745]], 0.012, 0.005);
    });
    m.scope("nose mark", () => {
      faceText(m, "alcWhite", skin, "AMTRAK", -0.075, 2.17, 0.07, 0.078, 0.024, 0.022);
      for (const q of MARK) drape(m, "alcWhite", skin, q.map(([u, v]): Pt => [0.235 - u * 0.61, 2.125 + v * 0.44]), 0.007);
    });
  } else {
    m.scope("display", () => {
      const chin: Pt[] = [...CHIN.map((q): Pt => [q[0], q[1]]), ...[...CHIN].reverse().map((q): Pt => [-q[0], q[1]])];
      drape(m, "alcMask", skin, chin, 0.004);
      drape(m, "alcShade", skin, rounded(box(-0.6, 0.6, 2.15, 2.51), 0.05, 2), 0.007);
      drape(m, "alcDisplay", skin, box(-0.52, 0.52, 2.2, 2.46), 0.01);
    });
    m.scope("lamps", () => {
      for (const s of [1, -1]) {
        drapeLine(m, "alcSeam", skin, both([[1.03, 2.62], [1.42, 2.62], [1.42, 2.4], [1.24, 2.08], [1.0, 2.05], [0.98, 2.2]], s), 0.012, 0.004, true);
        const w = turned(onFace(skin, s * 1.223, 2.44), 0.5), r = turned(onFace(skin, s * 1.08, 2.188), 0.5);
        faceDisc(m, "alcBezel", w, 0.13, -0.05, 0.03); faceDisc(m, "alcShade", w, 0.112, 0.03, 0.033); faceDisc(m, "ditch", w, 0.092, 0.033, 0.039);
        faceDisc(m, "alcBezel", r, 0.105, -0.05, 0.03); faceDisc(m, "lampRed", r, 0.085, 0.03, 0.036);
      }
    });
    m.scope("nose mark", () => {
      faceText(m, "alcWhite", skin, "AMTRAK", -0.2, 1.86, 0.1, 0.11, 0.03, 0.026);
      faceText(m, "alcWhite", skin, "MIDWEST", -0.2, 1.72, 0.085, 0.07, 0.05, 0.016);
      for (const q of MARK) drape(m, "alcWhite", skin, q.map(([u, v]): Pt => [0.77 - u * 0.5, 1.955 + v * 0.36]), 0.007);
    });
    m.scope("beacons", () => {
      for (const [z, mat] of [[0.62, "alcSocketRed"], [0.42, "alcAmber"], [-0.62, "alcAmber"]] as const) {
        m.prism("alcRoofGrey", ngon(8, 0.09, 0, X(2.12), z), 4.3, 4.4);
        m.prism(mat, ngon(8, 0.08, 0, X(2.12), z), 4.4, 4.53);
      }
    });
  }
  sockets(m, l);
}
/** Phase VII's red over the last stations of the pillar: the share it covers from the roof's edge. */
const seventh = (k: number): number => { const d = arch(k)[0]; const t = COVE_HIGH; for (let i = t.length - 1; i > 0; i--) { const [a, b] = [t[i]!, t[i - 1]!]; if (d <= b[1]) return Math.min(1, a[0] + ((b[0] - a[0]) * (d - a[1])) / (b[1] - a[1])); } return 0; };

/** A box standing on the end's lower corner: its front from (z0, d0) to (z1, d1), as a flat in (0..1, y). */
function cornerBox(m: MeshBuilder, mat: string, s: number, z: readonly [number, number], d: readonly [number, number], y: readonly [number, number], depth: number): Flat {
  const p = (t: number, h: number): Vec3 => [X(d[0] + (d[1] - d[0]) * t), h, s * (z[0] + (z[1] - z[0]) * t)];
  m.slab(mat, [p(0, y[0]), p(1, y[0]), p(1, y[1]), p(0, y[1])], [-depth, 0, 0]);
  const u: Vec3 = [d[0] - d[1], 0, s * (z[1] - z[0])], l = Math.hypot(u[0], u[2]);
  return { o: [X(d[0]), 0, s * z[0]], u, v: [0, 1, 0], n: [Math.abs(u[2]) / l, 0, (s * -u[0]) / l] };
}

/** Under the face: the sockets, the beam with its red strip, hoses, grab bars, the plough and the coupler. */
function sockets(m: MeshBuilder, l: Livery): void {
  const beam = seven(l) ? l.cab : "alcGrey";
  m.scope("sockets", () => {
    for (const s of [1, -1]) {
      const up = cornerBox(m, "alcMask", s, [0.76, 1.4], [0.07, 0.38], [1.36, ALC_SEAM - 0.015], 0.25);
      discOn(m, "alcTruckDark", up, 0.17, 1.48, 0.062, 0, 0.05, 10);
      plateOn(m, "alcSocketBlue", up, box(0.42, 0.68, 1.39, 1.57), 0, 0.035);
      discOn(m, "alcSocketBlue", up, 0.55, 1.48, 0.085, 0.035, 0.07, 10);
      plateOn(m, "alcAmber", up, box(0.82, 0.93, 1.43, 1.53), 0, 0.03);
      const low = cornerBox(m, "alcMask", s, [0.8, 1.26], [0.1, 0.3], [1.09, 1.31], 0.2);
      for (const a of [0.24, 0.76]) { plateOn(m, "alcSocketRed", low, box(a - 0.17, a + 0.17, 1.12, 1.28), 0, 0.025); discOn(m, "alcSocketRed", low, a, 1.2, 0.082, 0.025, 0.09, 10); }
      // the grab bar under them and the step's rail at the corner
      m.rod("alcRail", [X(-0.02), 1.035, s * 0.72], [X(0.3), 1.035, s * 1.4], 0.013, 6);
      for (const [d, z] of [[0.02, 0.8], [0.26, 1.32]] as const) m.rod("alcRail", [X(d), 1.035, s * z], [X(d + 0.1), 1.09, s * z], 0.011, 4);
      m.rod("alcRail", [X(0.42), 1.45, s * 1.5], [X(0.3), 1.36, s * 1.555], 0.013, 6);
      m.rod("alcRail", [X(0.3), 1.36, s * 1.555], [X(0.3), 0.92, s * 1.555], 0.013, 6);
      // the hoses hanging beside the coupler
      for (const [z, y] of [[0.66, 0.66], [0.56, 0.58]] as const) {
        m.rod("alcHose", [X(0.12), 1.1, s * (z + 0.06)], [X(-0.02), y + 0.12, s * z], 0.024, 6);
        m.rod("alcHose", [X(-0.02), y + 0.12, s * z], [X(-0.04), y, s * (z - 0.16)], 0.024, 6);
      }
    }
  });
  m.scope("beam", () => {
    block(m, beam, X(0.5), X(0.06), 1.1, ALC_SEAM - 0.03, -0.6, 0.6);
    if (seven(l)) block(m, "alcWhite", X(0.07), X(0.052), 1.4, 1.425, -0.567, 0.567);
    // the SC-44's strip sits higher, over a plain panel
    block(m, "alcRed", X(0.07), X(0.05), ...((seven(l) ? [1.255, 1.375] : [1.44, 1.545]) as [number, number]), -0.55, 0.55);
    m.rod("alcRail", [X(0.02), 1.185, -0.7], [X(0.02), 1.185, 0.7], 0.014, 6);
  });
  m.scope("pilot", () => {
    block(m, "alcUnder", X(1.0), X(0.72), 0.5, 1.06, -1.35, 1.35);
    // the dark pocket round the coupler and the floor over the wings
    block(m, "alcUnder", X(0.72), X(0.44), 0.48, 1.06, -0.68, 0.68);
    for (const s of [1, -1]) {
      const o = 0.05, lean = 0.3, sweep = 0.17, n0 = Math.hypot(1, lean, sweep);
      const f: Flat = { o: [X(o) + lean * 0.09, 0, 0], u: [-sweep * s, 0, 1], v: [-lean, 1, 0], n: [1 / n0, lean / n0, (sweep * s) / n0] };
      plateOn(m, "alcBlade", f, both([[0, 0.09], [0.98, 0.09], [1.02, 0.5], [0.45, 0.57], [0, 0.57]], s), -0.035, 0);
      plateOn(m, "alcPlough", f, both([[0.45, 0.57], [1.02, 0.5], [1.36, 0.62], [1.47, 0.7], [1.5, 0.82], [1.5, 1.06], [0.76, 1.06]], s), -0.035, 0);
      // the slots and bolts the blade hangs by
      for (const z of [0.16, 0.44, 0.72]) { field(m, "alcUnder", f, box(s * z - 0.009, s * z + 0.009, 0.33, 0.47), 0.004); discOn(m, "alcBezel", f, s * (z + 0.14), 0.43, 0.02, 0, 0.014, 6); }
    }
  });
  m.scope("coupler", () => coupler(m, 1, X(0.42)));
}

/** The knuckle coupler at end e: its shank from |x| = from, the head's guard arm and the knuckle, the brake hoses under it. */
function coupler(m: MeshBuilder, e: number, from: number): void {
  const F = ALC_LENGTH / 2, y = 0.88;
  const b = (mat: string, a: number, c: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, ...((e > 0 ? [a, c] : [-c, -a]) as [number, number]), y0, y1, e * z0 < e * z1 ? e * z0 : e * z1, e * z0 < e * z1 ? e * z1 : e * z0);
  b("alcIron", from + 0.02, F - 0.32, y - 0.1, y + 0.1, -0.12, 0.12);
  b("alcTruckDark", from, from + 0.12, y - 0.19, y + 0.19, -0.27, 0.27);
  // drawn as slabs, not prisms: a prism has no bottom; each outline starts where every other corner is seen from
  const head = (mat: string, q: readonly Pt[], h: number) => m.slab(mat, q.map(([x, z]): Vec3 => [e * x, y + h, e * z]), [0, -2 * h, 0]);
  head("alcIron", [[F - 0.34, -0.17], [F - 0.34, 0.13], [F - 0.17, 0.13], [F - 0.17, 0.02], [F - 0.1, -0.02], [F, -0.17], [F - 0.05, -0.22]], 0.17);
  head("alcKnuckle", [[F - 0.17, 0.13], [F - 0.24, 0.13], [F - 0.24, 0.23], [F - 0.12, 0.23], [F - 0.02, 0.09], [F - 0.03, 0.02], [F - 0.17, 0.02]], 0.13);
  m.rod("alcHose", [e * (from + 0.06), y - 0.15, e * -0.36], [e * (F - 0.24), y - 0.42, e * -0.24], 0.028, 6);
  m.rod("alcHose", [e * (F - 0.24), y - 0.42, e * -0.24], [e * (F - 0.18), y - 0.46, e * 0.05], 0.028, 6);
}

// --- the sides -----------------------------------------------------------------------------------------

/** A meshed opening behind a bolted frame, its corners cut. */
function screen(m: MeshBuilder, l: Livery, f: Flat, d0: number, d1: number, y0: number, y1: number, cut: number, pitch = 0.075): void {
  const chamfer = (g: number): Pt[] => { const c = cut + g * 0.4; return cut > 0
    ? [[d0 - g + c, y0 - g], [d1 + g - c, y0 - g], [d1 + g, y0 - g + c], [d1 + g, y1 + g - c], [d1 + g - c, y1 + g], [d0 - g + c, y1 + g], [d0 - g, y1 + g - c], [d0 - g, y0 - g + c]]
    : box(d0 - g, d1 + g, y0 - g, y1 + g); };
  plateOn(m, seven(l) ? "alcSeam" : "alcFrame", f, chamfer(0.05), 0, 0.012);
  field(m, l.mesh[0], f, chamfer(0), 0.015);
  const tris: Pt[] = [], n = Math.round((y1 - y0) / pitch);
  for (let i = 0; i < n; i++) {
    const c = y0 + ((y1 - y0) * (i + 0.5)) / n, h = pitch * 0.2, e = Math.max(0, cut - Math.min(c - h - y0, y1 - c - h)) + 0.02;
    tris.push([d0 + e, c - h], [d1 - e, c - h], [d1 - e, c + h], [d0 + e, c - h], [d1 - e, c + h], [d0 + e, c + h]);
  }
  laid(m, l.mesh[1], f, tris, 0.019);
}

/** The radiators' intake: four meshed openings round the X of the body's own paint. */
function crossIntake(m: MeshBuilder, l: Livery, f: Flat, mat: string): void {
  const [d0, d1, y0, y1] = [13.45, 15.75, 1.68, 3.66], c = 0.4, w = 0.11;
  const o: Pt[] = [[d0 + c, y0], [d1 - c, y0], [d1, y0 + c], [d1, y1 - c], [d1 - c, y1], [d0 + c, y1], [d0, y1 - c], [d0, y0 + c]];
  const m0: Pt = [(d0 + d1) / 2, (y0 + y1) / 2];
  field(m, l.mesh[0], f, o, 0.006);
  const tris: Pt[] = [];
  for (let i = 0; i < 24; i++) {
    const h = y0 + ((y1 - y0) * (i + 0.5)) / 24, e = Math.max(0, c - Math.min(h - 0.02 - y0, y1 - h - 0.02)) + 0.02;
    tris.push([d0 + e, h - 0.016], [d1 - e, h - 0.016], [d1 - e, h + 0.016], [d0 + e, h - 0.016], [d1 - e, h + 0.016], [d0 + e, h + 0.016]);
  }
  laid(m, l.mesh[1], f, tris, 0.011);
  // the bars from corner to corner, the second in two halves
  const edge = seven(l) ? "alcSeam" : "alcFrame";
  const bar = (a: Pt, b: Pt, k: number, mt: string, p: number) => {
    const l2 = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(-(b[1] - a[1]) / l2) * k, ((b[0] - a[0]) / l2) * k];
    field(m, mt, f, [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], p);
  };
  const g = 0.2, A: Pt = [d0 + g, y0 + g], B: Pt = [d1 - g, y1 - g], C: Pt = [d0 + g, y1 - g], D: Pt = [d1 - g, y0 + g];
  bar(A, B, w + 0.02, edge, 0.016);
  bar(C, D, w + 0.02, edge, 0.02);
  bar(A, B, w, mat, 0.024);
  bar(C, D, w, mat, 0.029);
  lineOn(m, edge, f, o.map((q): Pt => [q[0] + Math.sign(q[0] - m0[0]) * 0.02, q[1] + Math.sign(q[1] - m0[1]) * 0.02]), 0.045, 0.034, true);
}

function sideOpenings(m: MeshBuilder, l: Livery, s: number): void {
  const f = sideFlat(s);
  m.scope("grilles", () => {
    if (s > 0) screen(m, l, f, 3.5, 4.1, 2.97, 3.73, 0);
    else { screen(m, l, f, 5.4, 5.95, 3.0, 3.73, 0); screen(m, l, f, 6.65, 7.8, 2.01, 3.41, 0.06); }
    screen(m, l, f, 12.5, 13.2, 1.9, 3.42, 0.12);
  });
  m.scope("radiator intake", () => crossIntake(m, l, f, seven(l) ? l.rear : l.body));
  m.scope("filters", () => {
    if (s < 0) {
      // the barred filter window and the small screen behind it
      plateOn(m, seven(l) ? "alcSeam" : "alcFrame", f, box(16.1, 17.35, 2.7, 3.68), 0, 0.012);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) field(m, "alcMesh", f, box(16.17 + i * 0.285, 16.42 + i * 0.285, 2.77 + j * 0.44, 3.17 + j * 0.44), 0.016);
      screen(m, l, f, 17.7, 18.22, 3.0, 3.64, 0);
    } else screen(m, l, f, 15.98, 16.62, 3.0, 3.64, 0);
  });
}

/** The cab's side window with the mirror in front of it, the door between its rails, the pocket under it. */
function cabSide(m: MeshBuilder, l: Livery, s: number): void {
  const f = sideFlat(s), seam = "alcSeam";
  const pane = (poly: readonly Pt[], r: number) => {
    const c: Pt = [poly.reduce((t, q) => t + q[0], 0) / poly.length, poly.reduce((t, q) => t + q[1], 0) / poly.length];
    const grown = poly.map((q): Pt => [q[0] + Math.sign(q[0] - c[0]) * 0.04, q[1] + Math.sign(q[1] - c[1]) * 0.04]);
    plateOn(m, "alcShade", f, rounded(grown, r + 0.03), 0, 0.01);
    field(m, "alcGlass", f, rounded(poly, r), 0.014);
  };
  m.scope("cab window", () => pane([[1.42, 2.84], [1.86, 2.84], [1.86, 3.52], [1.6, 3.52], [1.42, 3.3]], 0.05));
  m.scope("cab door", () => {
    lineOn(m, seam, f, rounded(box(2.23, 2.92, 1.7, 3.56), 0.06, 2), 0.02, 0.006, true);
    pane(box(2.37, 2.78, 2.82, 3.42), 0.07);
    plateOn(m, "alcRail", f, box(2.8, 2.86, 2.25, 2.5), 0, 0.03);
    // the door's own steps let into it
    for (const y of [2.05, 2.55]) plateOn(m, "alcRail", f, box(2.3, 2.42, y, y + 0.025), 0, 0.05);
  });
  m.scope("step pocket", () => {
    field(m, "alcShade", f, rounded(box(2.24, 2.62, 1.3, 1.5), 0.04, 2), 0.006);
    plateOn(m, "alcTread", f, box(2.24, 2.62, 1.29, 1.315), 0, 0.04);
  });
  m.scope("handrails", () => {
    for (const d of [2.09, 3.03]) {
      field(m, seam, f, box(d - 0.05, d + 0.05, 1.36, 3.48), 0.005);
      grab(m, "alcRail", on(f, d, 1.4), on(f, d, 3.44), f.n, 0.045, 0.019);
    }
  });
  m.scope("mirror", () => {
    plateOn(m, "alcMirror", f, rounded(box(1.76, 2.0, 2.78, 3.5), 0.03, 2), 0.03, 0.082);
    for (const y of [2.9, 3.4]) plateOn(m, "alcTruckDark", f, box(1.9, 2.0, y - 0.02, y + 0.02), 0, 0.03);
  });
  m.scope("gutter", () => lineOn(m, seam, f, [[1.62, 3.6], [1.86, 3.72], [2.2, 3.81], [2.6, 3.865], [3.3, 3.9], [3.34, 3.6]], 0.02, 0.006));
  m.scope("seams", () => {
    // the cab's joint, the panels along the body, the skirt's joints
    lineOn(m, l.seam, f, [[ALC_JOIN, ALC_FOOT], [ALC_JOIN, ALC_CREASE]], 0.018, 0.004);
    for (const d of [8.1, 12.3, 15.9, 18.9]) lineOn(m, l.seam, f, [[d, ALC_FOOT], [d, ALC_CREASE - 0.05]], 0.012, 0.008);
    if (!seven(l)) for (const d of [5.9, 10.2, 13.9, 17.4]) lineOn(m, "alcTruckDark", f, [[d, ALC_FOOT], [d, 1.56]], 0.012, 0.008);
  });
  m.scope("valves", () => {
    // the emergency fuel cut-out ahead of the radiators
    plateOn(m, "alcShade", f, box(12.05, 12.35, 1.3, 1.52), 0.009, 0.014);
    field(m, "alcSocketRed", f, box(12.14, 12.24, 1.35, 1.46), 0.018);
  });
}

/** Phase VII's lettering: the wordmark and travel mark behind the door, the numbers, the flag. */
function lettersSeven(m: MeshBuilder, l: Livery, s: number): void {
  // the side is read with its right hand toward the nose on the right side
  const f = sideFlat(s), r = -s;
  m.scope("wordmark", () => {
    text(m, "alcWhite", f, "AMTRAK", 4.72, r, 2.68, 0.185, 0.25, 0.08, 0.056);
    mark(m, "alcWhite", f, s > 0 ? 6.02 : 3.6, r, 2.55, 2.42, 1.46);
  });
  m.scope("numbers", () => {
    figures(m, f, l.number, 1.0, r, 2.3, 0.25, 0.145, 0.045, 0.042, "alcWhite");
    figures(m, f, l.number, 19.75, r, 2.24, 0.52, 0.29, 0.08, 0.075, "alcWhite");
    text(m, "alcWhite", f, "ALC-42", 1.08, r, 1.42, 0.075, 0.05, 0.02, 0.013);
  });
  m.scope("flag", () => {
    const [d0, d1, y0, y1] = [1.53, 1.93, 2.29, 2.55], h = (y1 - y0) / 7;
    for (let i = 0; i < 7; i++) field(m, i % 2 ? "alcWhite" : "alcRed", f, box(d0, d1, y0 + i * h, y0 + (i + 1) * h), 0.005);
    field(m, "alcMidBlue", f, box(d0, d0 + 0.17, y0 + 3 * h, y1), 0.009);
  });
}

/** Midwest's lines, dots and lettering. */
const LINE_HIGH: readonly Pt[] = [[3.45, 3.9], [3.85, 3.78], [4.3, 3.68], [5.2, 3.54], [6.2, 3.47], [12.2, 3.45]];
const LINE_LOW: readonly Pt[] = [[3.5, 1.7], [3.85, 1.76], [4.26, 1.87], [4.9, 2.03], [5.5, 2.17], [6.3, 2.33], [7.1, 2.41], [7.9, 2.45], [12.2, 2.45]];
function lettersMidwest(m: MeshBuilder, s: number): void {
  const f = sideFlat(s), r = -s;
  // the lines stop short of what stands in the side
  const holes: ReadonlyArray<readonly [number, number, number, number]> = s > 0 ? [[3.44, 4.17, 2.9, 3.8]] : [[5.33, 6.02, 2.93, 3.8], [6.58, 7.87, 1.94, 3.48]];
  const clear = (d0: number, d1: number, y0: number, y1: number) => holes.every(([a, b, c, e]) => d1 < a || d0 > b || y1 < c || y0 > e);
  const lay = (path: readonly Pt[]) => {
    const cuts = merged(path.map((p) => p[0]), holes.flatMap(([a, b]) => [a, b]).filter((d) => d > path[0]![0]));
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [a, b] = [cuts[i]!, cuts[i + 1]!], [ya, yb] = [alcLerp(path, a), alcLerp(path, b)];
      if (clear(a + 1e-6, b - 1e-6, Math.min(ya, yb) - 0.03, Math.max(ya, yb) + 0.03)) lineOn(m, "alcWhite", f, [[a, ya], [b, yb]], 0.09, 0.005);
    }
  };
  m.scope("lines", () => {
    lay(LINE_HIGH); lay(LINE_LOW);
    lineOn(m, "alcWhite", f, [[15.95, 2.46], [REAR, 2.46]], 0.09, 0.005);
    lineOn(m, "alcWhite", f, [[s > 0 ? 16.75 : 18.35, 3.47], [19.2, 3.47], [19.5, 3.56], [19.65, 3.72], [19.8, 3.83], [REAR, 3.86]], 0.09, 0.005);
  });
  m.scope("dots", () => {
    const dot = (d: number, y: number, q: number) => {
      if (q < 0.034 || !clear(d - q, d + q, y - q, y + q)) return;
      const n = q > 0.058 ? 6 : 4;
      field(m, "alcDot", f, Array.from({ length: n }, (_, i): Pt => [d + q * Math.cos((2 * Math.PI * i) / n), y + q * Math.sin((2 * Math.PI * i) / n)]), 0.0045);
    };
    // rows between the lines, shrinking away from the cab
    for (let i = 0; i < 24; i++) for (let j = 0; j < 11; j++) {
      const d = 3.54 + i * 0.19, y = 1.86 + j * 0.193, q = 0.09 * (1 - (d - 3.5) / 5.2);
      if (y - q * 0.7 > alcLerp(LINE_LOW, d) + 0.05 && y + q * 0.7 < alcLerp(LINE_HIGH, d) - 0.05) dot(d, y, q);
    }
    // and growing again to the rear
    for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) {
      const d = 21.08 - i * 0.19, y = 2.6 + j * 0.193, q = 0.088 * (1 - i / 13);
      if (y + q < (d > 19.8 ? 3.8 : d > 19.4 ? 3.55 : 3.42)) dot(d, y, q);
    }
  });
  m.scope("wordmark", () => {
    const at = (u: number) => (s > 0 ? 12.05 - u : 8.35 + u);
    mark(m, "alcMark", f, at(0), r, 3.24, 1.3, 1.0);
    text(m, "alcMark", f, "AMTRAK", at(2.5), r, 2.93, 0.27, 0.27, 0.07, 0.068);
    text(m, "alcMark", f, "MIDWEST", at(2.5), r, 2.65, 0.19, 0.17, 0.115, 0.034);
  });
  m.scope("numbers", () => {
    figures(m, f, "4610", 0.97, r, 1.9, 0.3, 0.15, 0.03, 0.038, "alcWhite");
    text(m, "alcWhite", f, "CHARGER SC-44", 1.15, r, 1.3, 0.07, 0.044, 0.018, 0.012);
  });
}
// --- the roof -----------------------------------------------------------------------------------------

function roofFittings(m: MeshBuilder, l: Livery): void {
  const y = ALC_ROOF, f = roofFlat(), dark = seven(l) ? "alcRoofDark" : "alcRoofGrey";
  const slab = (mat: string, d0: number, d1: number, z0: number, z1: number, y0: number, y1: number, e = 0.03) =>
    m.loft(mat, [[X(d1), z1], [X(d0), z1], [X(d0), z0], [X(d1), z0]], y0, [[X(d1) + e, z1 - e], [X(d0) - e, z1 - e], [X(d0) - e, z0 + e], [X(d1) + e, z0 + e]], y1);
  m.scope("air conditioner", () => {
    slab("alcPad", 2.62, 3.32, -0.55, 0.55, 4.12, 4.36);
    m.prism("alcRoofDark", ngon(16, 0.2, 0, X(2.98), 0.2), 4.36, 4.375);
    m.prism("alcRoofGrey", ngon(8, 0.07, 0, X(2.98), 0.2), 4.375, 4.385);
    for (const z of [-0.42, -0.3, -0.18]) block(m, "alcRoofGrey", X(3.2), X(2.76), 4.355, 4.375, z - 0.03, z + 0.03);
    for (const s of [1, -1]) block(m, "alcTruckDark", X(3.25), X(2.7), 4.12, 4.24, ...side(s, 0.62, 0.82));
  });
  m.scope("antennas", () => {
    // the aerials' pods on the panel behind the well
    for (const [d, z, r] of [[3.72, -0.42, 0.075], [3.72, 0.38, 0.06], [4.15, -0.1, 0.09], [4.3, 0.5, 0.05], [4.55, -0.52, 0.05]] as const) { m.prism("alcPad", ngon(10, r, 0, X(d), z), y, y + 0.06); }
    lineOn(m, "alcSeamGrey", f, [[4.65, -0.85], [4.65, 0.85]], 0.014, 0.004);
  });
  m.scope("horns", () => {
    for (const [i, z] of [-0.33, -0.11, 0.11, 0.33].entries()) {
      const len = [0.5, 0.42, 0.56, 0.46][i]!, d = 5.25;
      m.sweep("alcHorn", "x", ngon(8, 0.035, 0, z, y - 0.1), X(d + len), ngon(8, 0.1, 0, z, y - 0.09), X(d));
      block(m, "alcTruckDark", X(d + len) - 0.03, X(d + len) + 0.03, y - 0.22, y - 0.06, z - 0.05, z + 0.05);
    }
    block(m, "alcRoofGrey", X(5.6), X(5.5), y - 0.235, y - 0.17, -0.45, 0.45);
  });
  m.scope("hatches", () => {
    // the engine hatch: its flanged edges, the insulated covers in two rows before and behind the exhaust
    for (const s of [1, -1]) {
      block(m, dark, X(12.2), X(6.12), y, y + 0.045, ...side(s, 0.8, 0.86));
      for (let i = 0; i < 20; i++) field(m, "alcSeamGrey", f, box(6.28 + i * 0.3, 6.32 + i * 0.3, ...side(s, 0.81, 0.85)), 0.05);
      for (const [d0, d1] of [[6.75, 7.8], [9.5, 11.9]] as const) slab("alcPad", d0, d1, s > 0 ? 0.06 : -0.72, s > 0 ? 0.72 : -0.06, y, y + 0.075, 0.05);
      for (const d of [6.25, 7.85, 9.42, 12.05]) block(m, "alcRoofGrey", X(d) - 0.04, X(d) + 0.04, y, y + 0.1, ...side(s, 0.88, 0.915));
    }
    for (const d of [6.0, 12.3, 15.9]) lineOn(m, "alcSeamGrey", f, [[d, -ALC_ROOF_W + 0.01], [d, ALC_ROOF_W - 0.01]], 0.022, 0.004);
  });
  m.scope("exhaust", () => {
    slab("alcRoofDark", 7.92, 9.35, -0.62, 0.62, y, y + 0.05);
    const c = X(8.63), oval = (a: number, b: number): Pt[] => Array.from({ length: 16 }, (_, i): Pt => [c + a * Math.cos((Math.PI * i) / 8), -b * Math.sin((Math.PI * i) / 8)]);
    m.loft("alcTruckLight", oval(0.52, 0.27), y + 0.05, oval(0.44, 0.2), y + 0.15);
    m.prism("exhaust", oval(0.4, 0.17), y + 0.15, y + 0.155);
    m.emit("smoke", [c, y + 0.165, 0], 0.28);
  });
  m.scope("radiators", () => {
    slab(dark, 12.4, 15.8, -0.86, 0.86, y, y + 0.05, 0.02);
    for (const [d0, d1] of [[12.5, 14.05], [14.15, 15.7]] as const) {
      const g = roofFlat(y + 0.05);
      // the mesh over the two fans, seen through it as darker rounds
      field(m, "alcMesh", g, box(d0, d1, -0.76, 0.76), 0.004);
      field(m, "alcRoofDark", g, ngon(20, 0.68, 0, (d0 + d1) / 2, 0), 0.008);
      const tris: Pt[] = [];
      for (let i = 0; i < 16; i++) { const z = -0.72 + i * 0.096; tris.push([d0, z - 0.012], [d1, z - 0.012], [d1, z + 0.012], [d0, z - 0.012], [d1, z + 0.012], [d0, z + 0.012]); }
      laid(m, "alcSlat", g, tris, 0.013);
    }
  });
  m.scope("rear hatches", () => {
    slab(l.roofRear, 17.6, 19.2, -0.45, 0.48, y, y + 0.03, 0.02);
    const g = roofFlat(y + 0.03);
    field(m, "alcMesh", g, box(17.85, 18.95, -0.3, 0.33), 0.004);
    const tris: Pt[] = [];
    for (let i = 0; i < 9; i++) { const d = 17.95 + i * 0.112; tris.push([d, -0.29], [d + 0.045, -0.29], [d + 0.045, 0.32], [d, -0.29], [d + 0.045, 0.32], [d, 0.32]); }
    laid(m, "alcSlat", g, tris, 0.009);
    for (const s of [1, -1]) {
      slab(dark, 16.25, 17.1, s > 0 ? 0.2 : -0.75, s > 0 ? 0.75 : -0.2, y, y + 0.035, 0.02);
      for (const d of [16.1, 17.4, 19.5, 20.8]) block(m, "alcRoofGrey", X(d) - 0.04, X(d) + 0.04, y, y + 0.1, ...side(s, 0.8, 0.84));
      m.prism("alcRoofGrey", ngon(10, 0.09, 0, X(20.1), s * 0.45), y, y + 0.07);
    }
  });
}

// --- the rear --------------------------------------------------------------------------------------------

/** The flat rear wall: the gangway door, lamps, sockets, rails, the pilot and the coupler. */
function rear(m: MeshBuilder, l: Livery): void {
  const x = X(REAR), f: Flat = { o: [x, 0, 0], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0] };
  m.scope("shell", () => {
    for (const [a, b, mat] of l.foot) field(m, mat, f, box(-ALC_W, ALC_W, a, b));
    field(m, l.rear, f, box(-ALC_W, ALC_W, l.foot[l.foot.length - 1]![1], ALC_CREASE));
    const cs = SS.map((t) => cove(t));
    for (let k = 0; k + 1 < cs.length; k++) field(m, l.rear, f, [[-cs[k + 1]![1], cs[k + 1]![0]], [cs[k + 1]![1], cs[k + 1]![0]], [cs[k]![1], cs[k]![0]], [-cs[k]![1], cs[k]![0]]]);
  });
  m.scope("door", () => {
    plateOn(m, l.rear, f, rounded(box(-0.34, 0.34, 1.55, 3.5), 0.06, 2), 0, 0.03);
    lineOn(m, l.seam, f, rounded(box(-0.37, 0.37, 1.52, 3.53), 0.07, 2), 0.022, 0.004, true);
    plateOn(m, "alcShade", f, rounded(box(-0.22, 0.22, 2.7, 3.32), 0.08, 2), 0.03, 0.04);
    field(m, "alcGlass", f, rounded(box(-0.18, 0.18, 2.74, 3.28), 0.06, 2), 0.044);
    plateOn(m, "alcRail", f, box(0.22, 0.28, 2.35, 2.55), 0.03, 0.07);
  });
  m.scope("lamps", () => {
    for (const s of [1, -1]) for (const [z, r, mat] of [[1.16, 0.075, "lampRed"], [0.92, 0.075, "lampHead"]] as const) {
      const at = { p: [x, 3.42, s * z] as Vec3, n: [-1, 0, 0] as Vec3 };
      faceDisc(m, "alcBezel", at, r + 0.03, 0, 0.035); faceDisc(m, mat, at, r, 0.035, 0.04);
    }
  });
  m.scope("sockets", () => {
    for (const s of [1, -1]) {
      block(m, "alcMask", x - 0.1, x, 1.3, 1.52, ...side(s, 0.62, 1.36));
      for (const [z, mat] of [[0.76, "alcSocketRed"], [1.0, "alcSocketRed"], [1.22, "alcSocketBlue"]] as const) discOn(m, mat, f, s * z, 1.41, 0.08, 0.1, 0.18, 10);
      grab(m, "alcRail", [x, 1.62, s * 0.55], [x, 3.05, s * 0.55], [-1, 0, 0], 0.07, 0.016);
      grab(m, "alcRail", [x, 1.62, s * 1.42], [x, 2.75, s * 1.42], [-1, 0, 0], 0.07, 0.016);
      for (const z of [0.52, 0.66]) m.rod("alcHose", [x - 0.05, 1.1, s * z], [x - 0.16, 0.66, s * (z - 0.1)], 0.026, 6);
    }
  });
  m.scope("pilot", () => {
    block(m, "alcUnder", x, x + 0.45, 0.62, 1.08, -1.3, 1.3);
    for (const s of [1, -1]) plateOn(m, "alcPlough", f, both([[0.3, 0.5], [1.32, 0.62], [1.32, 1.07], [0.5, 1.07], [0.3, 0.7]], s), 0, 0.035);
  });
  m.scope("coupler", () => coupler(m, -1, -x - 0.11));
}

// --- the locomotive, its parameters and distant model ----------------------------------------------------

function build(l: Livery): MeshBuilder {
  const m = new Builder({ ...CARBODY_PALETTE, ...PAL });
  m.scope("nose", () => face(m, l));
  m.scope("body", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("shell", () => { walls(m, l, s); coves(m, l, s); });
        m.scope("cove", () => coveFittings(m, l, s));
        sideOpenings(m, l, s);
        cabSide(m, l, s);
        m.scope("livery", () => (seven(l) ? lettersSeven(m, l, s) : lettersMidwest(m, s)));
      });
  });
  m.scope("roof", () => { roofShell(m, l); roofFittings(m, l); });
  m.scope("rear end", () => rear(m, l));
  m.scope("running gear", () => drawAlc42Under(m, REAR, seven(l) ? "alcTank" : "alcGrey"));
  return m;
}

export const ALC_PARAMS: readonly ParamSpec[] = [
  { name: "livery", title: "Livery", default: "phaseVII", values: Object.entries(ALC_LIVERIES).map(([value, l]) => ({ value, title: l.title })) },
];
const pick = (params?: ParamValues): Livery => ALC_LIVERIES[resolveParams(ALC_PARAMS, params).livery!]!;

export function siemensAlc42(params?: ParamValues): MeshBuilder { return build(pick(params)); }

/** From afar, in under 100 triangles: the raked cab with its mask, pillars and vee on the same measured points, the sweeps, the swoosh, the cove and the roof; the windscreen in its own light grey, for the dark LOD glass would not show on the black. */
export function siemensAlc42Lod(params?: ParamValues): MeshBuilder {
  const l = pick(params), m = new Builder({ ...CARBODY_PALETTE, ...PAL, cabPane: { color: PAL.alcGlass.color, roughness: 0.3 } });
  const poly = (mat: string, pts: Vec3[], n: Vec3) => {
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
    m.facets(mat, tris, n);
  };
  const v = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
  const back = X(REAR), W = ALC_W, low = l.foot[l.foot.length - 1]![1];
  m.scope("body", () => {
    for (const s of [1, -1]) {
      const wall = (mat: string, pts: readonly Pt[]) => poly(mat, pts.map(([d, y]): Vec3 => [X(d), y, s * W]), [0, 0, s]);
      const roofed = (mat: string, crease: readonly [number, number], edge: readonly [number, number]) =>
        poly(mat, [[X(crease[0]), ALC_CREASE, s * W], [X(crease[1]), ALC_CREASE, s * W], [X(edge[1]), ALC_ROOF, s * ALC_ROOF_W], [X(edge[0]), ALC_ROOF, s * ALC_ROOF_W]], [0, 1, s]);
      const post = (mat: string, k: readonly [number, number], a: (k: number) => number, b: (k: number) => number) =>
        poly(mat, [v(alcPillar(k[0], a(k[0])), s), v(alcPillar(k[0], b(k[0])), s), v(alcPillar(k[1], b(k[1])), s), v(alcPillar(k[1], a(k[1])), s)], [0.6, 1, s]);
      if (seven(l)) {
        wall("alcRed", box(ALC_FRONT, REAR, ALC_FOOT, low));
        wall("alcNavy", [[ALC_FRONT, low], [7.1, low], [11.95, ALC_CREASE], [3.8, ALC_CREASE], [1.95, 3.3], [ALC_FRONT, 2.655]]);
        wall("alcWhite", [[1.95, 3.3], [3.8, ALC_CREASE], [2.8, 3.937], [1.75, 3.555]]);
        wall("alcWhite", [[ALC_FRONT, 2.655], [1.95, 3.3], [1.75, 3.555], [ALC_FRONT, 2.71]]);
        wall("alcRed", [[1.75, 3.555], [2.8, 3.937], arch(4), [ALC_FRONT, 2.71]]);
        wall("alcWhite", [[7.1, low], [7.86, low], [12.2, ALC_CREASE], [11.95, ALC_CREASE]]);
        wall("alcBlue", [[7.86, low], [REAR, low], [REAR, ALC_CREASE], [12.2, ALC_CREASE]]);
        roofed("alcWhite", [ALC_JOIN, 3.8], [ALC_JOIN, 5.2]);
        roofed(l.roof, [3.8, 12.1], [5.2, 12.5]);
        roofed(l.roofRear, [12.1, REAR], [12.5, REAR]);
        for (const [a, b] of [[0, 0.5], [0.5, 1]] as const) for (const k of [[0, 4], [4, 9]] as const) post("alcRed", k, () => a, () => b);
      } else {
        for (const [a, b, mat] of l.foot) wall(mat, box(ALC_FRONT, REAR, a, b));
        wall(l.cab, [[ALC_FRONT, low], [ALC_JOIN, low], [ALC_JOIN, ALC_CREASE], arch(4), [ALC_FRONT, 2.71]]);
        wall(l.body, box(ALC_JOIN, REAR, low, ALC_CREASE));
        roofed(l.roof, [ALC_JOIN, REAR], [ALC_JOIN, REAR]);
        const w = (k: number) => alcLerp(WHITE_BAND, k);
        for (const k of [[0, 4], [4, 9]] as const) { post("alcWhite", k, () => 0, w); post(l.cab, k, w, () => 1); }
      }
      // the lower face in two panels a side, under the vee
      const at = (z: number): Vec3[] => { const d = z === 0 ? 0 : z < 1 ? 0.18 : ALC_FRONT, y = z === 0 ? 2.44 : z < 1 ? 2.67 : 2.71; return [[z > 0 && z < 1 ? 0.25 : d, y, z], [d, y - 0.08, z], [d, ALC_FOOT, z]]; };
      for (const [a, b] of [[at(0), at(0.965)], [at(0.965), at(W)]] as const) {
        poly(seven(l) ? "alcWhite" : l.cab, [v(a[0]!, s), v(b[0]!, s), v(b[1]!, s), v(a[1]!, s)], [1, 0, 0]);
        poly(l.cab, [v(a[1]!, s), v(b[1]!, s), v(b[2]!, s), v(a[2]!, s)], [1, 0, 0]);
      }
    }
    // the mask on the pillars' own edges: the chin in the vee, the windscreen, the cab roof back to the joint
    const foot = alcPillar(0, 0), brow = alcPillar(4, 0), top = alcPillar(9, 0);
    const up = (k: number): Vec3 => [foot[0] + (brow[0] - foot[0]) * k, foot[1] + (brow[1] - foot[1]) * k, foot[2] + (brow[2] - foot[2]) * k];
    poly("alcMask", [v(foot, -1), [X(0), 2.44, 0], v(foot, 1)], [1, 0, 0]);
    for (const [a, b, mat] of [[foot, up(0.22), "alcMask"], [up(0.22), brow, "cabPane"], [brow, top, "alcMask"]] as const) poly(mat, [v(a, -1), v(a, 1), v(b, 1), v(b, -1)], [1, 1, 0]);
    poly(seven(l) ? "alcRoofDark" : l.roof, [[X(ALC_JOIN), ALC_ROOF, -ALC_ROOF_W], [X(ALC_JOIN), ALC_ROOF, ALC_ROOF_W], [back, ALC_ROOF, ALC_ROOF_W], [back, ALC_ROOF, -ALC_ROOF_W]], [0, 1, 0]);
    poly(l.rear, [[back, ALC_FOOT, -W], [back, ALC_FOOT, W], [back, ALC_CREASE, W], [back, ALC_ROOF, ALC_ROOF_W], [back, ALC_ROOF, -ALC_ROOF_W], [back, ALC_CREASE, -W]], [-1, 0, 0]);
  });
  m.scope("running gear", () => {
    for (const d of ALC_TRUCKS) for (const s of [1, -1]) poly("alcTruckDark", [[X(d) - 1.95, 0.05, s * 1.1], [X(d) + 1.95, 0.05, s * 1.1], [X(d) + 1.95, ALC_FOOT, s * 1.1], [X(d) - 1.95, ALC_FOOT, s * 1.1]], [0, 0, s]);
  });
  return m;
}
