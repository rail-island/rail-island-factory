// CP series 3400 (UME 3400; Bombardier - Siemens, 2002 - 2004): the four-car articulated 25 kV 50 Hz
// electric unit of the Porto suburban lines (Aveiro, Braga, Guimaraes, Marco de Canaveses), on the
// Iberian broad gauge (1,668 mm). The four cars stand on five bogies: a trailer bogie under each cab and
// a motor bogie shared under every joint (2'(Bo)'(Bo)'(Bo)'2'). Drawn on the series kit (shinkansen.ts)
// with its own cab face (seriesCab.ts) and its own roof, gangway ends and coupler.
//
// One design `proc-vehicle-cp-3400`: the end car with the cab (the default), an intermediate car with
// the pantograph, or the whole unit (3 or 4 cars); one livery, CP Porto's yellow and grey, as 3412 wore it in 2022.
//
// Published figures (assets/cp-3400/SOURCES.md): 66.8 m for four cars and 82.12 m for five, so an
// intermediate car is 15.32 m and an end car 18.08 m; 15.06 m between an end car's bogies; 3,122 mm wide
// (drawn 3.06 m, inside the 3.1 m gauge), wheels 850 mm, 116 t, 1,400 kW, 140 km/h, doors 1,400 mm
// clear, two a side on every car, 615 places. 3,946 mm is taken as the body's height, without the roof units.
//
// Measured on photographs: the side and the cab's outline on photo-cp-3400-rio-tinto (78.5 px/m, square on),
// the face on photo-cp-3400-5888768509 (214.5 px/m, head on), the roof on photo-cp-3400-9134820447. Below, `t`
// is a distance behind the bumper's tip, `d` one behind a car's coupling plane or joint. See docs/models/cp-3400.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE, type CabNose } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { crownPane, crownPoint, halfSlice, sideAt, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** Coupling plane to joint, joint to joint. */
export const CP3400_END_LENGTH = 18.08;
export const CP3400_MID_LENGTH = 15.32;
/** The coupler's reach ahead of the face; where the face meets the body, behind its tip: the seam of the cab's moulding. */
const REACH = 0.2;
const JOIN = 1.3;
/** The kit's coupling gap at a joint. */
const GAP = 0.25;
export const CP3400_W = 1.53;
/** Shoulder, the roof between its raised edges, the crown over the cab; the skirt's foot and head, the belly; the bumper's foot. */
const S = 3.46;
const C = 3.84;
const CAB_C = 3.68;
const [B, A, Y] = [0.52, 0.86, 0.885];
const FOOT = 0.17;
/** The black window band; the roof's edge fairings (their foot and top), the air conditioning's top. */
const BAND: readonly [number, number] = [1.757, 2.87];
export const CP3400_ROOF_EDGE = [3.67, 3.946] as const;
const AC_TOP = 4.135;

/** d behind the coupling plane to d behind the end car's body front, t likewise; d behind a joint to d behind an intermediate body's front. */
const E = (d: number) => +(d - REACH - JOIN).toFixed(3);
const T = (t: number) => +(t - JOIN).toFixed(3);
const M = (d: number) => +(d - GAP).toFixed(3);
const END_BODY = CP3400_END_LENGTH - REACH - JOIN - GAP;
const MID_BODY = CP3400_MID_LENGTH - 2 * GAP;

/**
 * The face's centre line [y, t]: the bumper curving under, the upright yellow chin, the ridge over it, then the
 * face leaning back from 10 to 30 degrees and rolling over the brow into the cab's roof.
 */
const PROFILE: Pt[] = [
  [FOOT, 0.27], [0.2, 0.2], [0.26, 0.14], [0.36, 0.09], [0.5, 0.05], [A, 0.02], [0.9, 0], [1.3, 0], [1.37, 0.03], [1.43, 0.1], [1.73, 0.15], [1.95, 0.2], [2.23, 0.31], [2.48, 0.41], [2.72, 0.52],
  [2.97, 0.63], [3.18, 0.73], [3.34, 0.81], [3.47, 0.91], [3.57, 1.03], [3.64, 1.17], [CAB_C, JOIN],
];
/** The bumper's rear edge [y, t]: leaning forward from the floor down and rounding into the foot, ahead of the bogie. */
export const CP3400_BUMPER_REAR: readonly Pt[] = [[FOOT, 0.62], [0.2, 0.68], [0.26, 0.715], [0.36, 0.735], [0.54, 0.78], [A, 0.87]];
/** The skin's rows end at the floor: the bumper below it is a closed body of its own (faceFittings). */
const FACE_ROWS = [...new Set([A - 0.08, ...PROFILE.map(([y]) => y).filter((y) => y >= A), 1.1, 1.58, 2.1])].sort((a, b) => a - b);
const mirror = (half: readonly Pt[]): Pt[] => [...half.map(([l, y]): Pt => [-l, y]).reverse(), ...half].reverse();
const flip = (sd: number, pts: readonly Pt[]): Pt[] => pts.map(([l, y]): Pt => [sd * l, y]);
const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];
const fan = (pts: readonly Pt[]): Pt[] => pts.slice(1, -1).flatMap((p, i) => [pts[0]!, p, pts[i + 2]!]);
const disc = (r: number, n = 12): Pt[] => Array.from({ length: n }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);

/** A convex outline with its corners rounded: [x, y, radius along the edges], three points a corner. */
const rounded = (pts: ReadonlyArray<readonly [number, number, number?]>): Pt[] => pts.flatMap(([x, y, q], i) => {
  if (!q) return [[x, y] as Pt];
  const to = (p: readonly [number, number, number?]): Pt => { const l = Math.hypot(p[0] - x, p[1] - y); return [x + ((p[0] - x) * q) / l, y + ((p[1] - y) * q) / l]; };
  const [a, b] = [to(pts[(i + pts.length - 1) % pts.length]!), to(pts[(i + 1) % pts.length]!)];
  const at = (t: number): Pt => [0, 1].map((k) => (1 - t) ** 2 * a[k]! + 2 * t * (1 - t) * (k ? y : x) + t * t * b[k]!) as unknown as Pt;
  return [a, at(1 / 3), at(2 / 3), b];
});

/** The black mask: flat at its foot, its sides sweeping out between the head lamps, widest at the display, its upper corners round. */
const MASK = mirror([
  [0, 1.485], [0.62, 1.485], [0.73, 1.5], [0.8, 1.55], [0.88, 1.7], [0.98, 1.93], [1.06, 2.16], [1.13, 2.39], [1.18, 2.65], [1.21, 2.9], [1.225, 3.16], [1.215, 3.3], [1.17, 3.42], [1.08, 3.51], [0.95, 3.55], [0, 3.565],
]);
/** The windscreen, a little wider at its head; the display in the mask over it. */
const GLASS = mirror([[0, 2.32], [0.97, 2.32], [1.01, 2.36], [1.09, 3.04], [1.05, 3.09], [0, 3.09]]);
const DISPLAY: readonly [number, number, number] = [0.84, 3.24, 3.48];
/** A head lamp's glazed corner: upright at the car's side, level at its foot, its inner edge sweeping up in a curve. */
const LAMP: Pt[] = [[0.9, 1.47], [1.43, 1.47], [1.43, 1.95], [1.36, 1.95], [1.25, 1.925], [1.13, 1.85], [1.02, 1.72], [0.94, 1.59]];
const grown = (pts: readonly Pt[], k: number): Pt[] => {
  const [cx, cy] = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
  return pts.map(([x, y]): Pt => { const l = Math.hypot(x - cx, y - cy); return [x + ((x - cx) * k) / l, y + ((y - cy) * k) / l]; });
};
/** The coupler's opening (half width, foot, head) and the grey surround under the ridge's arch. */
export const CP3400_RECESS = { hw: 0.58, y: [0.54, 1.32] } as const;
const SURROUND = mirror([[0, 0.7], [0.74, 0.7], [0.74, A], [1.3, A], [1.3, 1.225], [0.75, 1.225], [0.7, 1.28], [0.63, 1.37], [0.52, 1.405], [0, 1.41]]);

/** CP's emblem about (0, 0), the letters h tall (2.44 h wide, the P's tail below them): one ribbon, the C running up into the P, as quads. */
const emblem = (h: number): Pt[][] => {
  const [r, t] = [0.375, 0.125], line: Pt[] = [[-0.18, r]];
  const arc = (cu: number, a0: number, a1: number) => { for (let i = 0; i <= 6; i++) { const a = ((a0 + ((a1 - a0) * i) / 6) * Math.PI) / 180; line.push([cu + r * Math.cos(a), r * Math.sin(a)]); } };
  arc(-0.72, 90, 270);
  line.push([-0.42, -r], [0.08, r]);
  arc(0.72, 90, -90);
  line.push([0.42, -r], [0.2, -0.7]);
  // each point's mitred offset
  const off = line.map((p, i): Pt => {
    const u = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const a = i > 0 ? u(line[i - 1]!, p) : u(p, line[1]!), b = i + 1 < line.length ? u(p, line[i + 1]!) : a;
    const n: Pt = [-(a[1] + b[1]), a[0] + b[0]], l = Math.hypot(...n), k = t / l / Math.max(0.5, (n[0] * -a[1] + n[1] * a[0]) / l);
    return [n[0] * k, n[1] * k];
  });
  const q = (i: number, s: number): Pt => [h * (line[i]![0] + s * off[i]![0]), h * (line[i]![1] + s * off[i]![1])];
  return line.slice(1).map((_, i) => [q(i, 1), q(i + 1, 1), q(i + 1, -1), q(i, -1)]);
};

/** The coupler in its opening, the louvres, the lamp units' reflectors, the emblem, the number and the wiper. */
function faceFittings(m: MeshBuilder, n: CabNose): void {
  // the tip at model x, the sense out of the face: t behind the tip
  const tip = n.s.e * n.s.xTip, k = n.s.e, X = (t: number) => tip - k * t;
  const at = (mat: string, t0: number, t1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(t0), X(t1)), Math.max(X(t0), X(t1)), y0, y1, z0, z1);
  const { hw, y: [y0, y1] } = CP3400_RECESS;
  m.scope("coupler recess", () => {
    const [a, e, w] = [0.075, 0.68, 0.03];
    // the side walls follow the skin's own line, so that no gap opens beside it
    for (const sd of [1, -1]) m.slab("recess", ([[a, y0 - w], [0.03, 0.9], [0.026, y1 + w], [e, y1 + w], [e, y0 - w]] as Pt[]).map(([t, y]): Vec3 => [X(t), y, sd * hw]), [0, 0, sd * w]);
    at("recess", 0.014, e, y1, y1 + w, -hw, hw);
    at("skirtD", 0.058, e, y0 - w, y0 - 0.004, -hw, hw);
    at("recess", e - w, e, y0, y1, -hw, hw);
    // the ledge behind the bumper, between the bogie's arch and the skin
    for (const sd of [1, -1]) at("under", 0.7, JOIN, A + 0.004, A + 0.03, sd > 0 ? 1.4 : -1.5, sd > 0 ? 1.5 : -1.4);
    // the air pipes' loops behind the coupler
    for (const sd of [1, -1]) {
      m.rod("hose", [X(0.3), 1.2, sd * 0.5], [X(0.2), 0.72, sd * 0.42], 0.018, 6);
      m.rod("hose", [X(0.2), 0.72, sd * 0.42], [X(0.16), 0.66, sd * 0.2], 0.018, 6);
    }
  });
  m.scope("bumper", () => {
    // from the coupler's opening round the corner to the rear edge, closed behind and below
    const ys = CP3400_BUMPER_REAR.map(([y]) => y);
    const column = (i: number): Vec3[] => {
      const [y, rear] = CP3400_BUMPER_REAR[i]!;
      let [u0, u1] = [2, 3];
      for (let q = 0; q < 24; q++) { const mid = (u0 + u1) / 2; if (n.at(mid, y).d < rear) u0 = mid; else u1 = mid; }
      return [0, n.uAt(hw, y), n.uAt(hw + 0.06, y), 1, 1.25, 1.5, 1.75, 2, u0].map((u) => { const p = n.at(u, y).p; return [p[0], y, p[2] * 1.002]; });
    };
    const cols = ys.map((_, i) => column(i)), flipZ = (p: Vec3): Vec3 => [p[0], p[1], -p[2]];
    const quad = (mat: string, a: Vec3, b: Vec3, d: Vec3, f: Vec3, normal: Vec3) => m.facets(mat, [a, b, d, a, d, f], normal);
    for (let i = 0; i + 1 < ys.length; i++) {
      const [lo, hi] = [cols[i]!, cols[i + 1]!], end = lo.length - 1;
      for (let q = 0; q < end; q++) {
        if (q === 0 && ys[i]! >= y0 - 1e-6) continue;
        const [a, b, d, f] = [lo[q]!, lo[q + 1]!, hi[q + 1]!, hi[q]!];
        // out of the face: across the column's own run
        const [nx, nz] = [Math.abs(b[2] - a[2]) + 1e-6, Math.abs(b[0] - a[0])], sd = Math.sign(b[2]), lift = i < 3 ? -0.5 * (nx + nz) : 0;
        // the opening's dark rim runs down into the bumper
        const mat = q === 1 && ys[i]! >= y0 - 1e-6 ? "recess" : "skirtG";
        quad(mat, a, b, d, f, [k * nx, lift, sd * nz]);
        quad(mat, flipZ(a), flipZ(b), flipZ(d), flipZ(f), [k * nx, lift, -sd * nz]);
      }
      quad("skirtD", lo[end]!, flipZ(lo[end]!), flipZ(hi[end]!), hi[end]!, [-k, i < 3 ? -0.5 : -0.2, 0]);
    }
    const foot = [...cols[0]!, ...cols[0]!.slice(1).reverse().map(flipZ)];
    m.facets("skirtD", foot.slice(1, -1).flatMap((p, i) => [foot[0]!, p, foot[i + 2]!]), [0, -1, 0]);
  });
  m.scope("creases", () => {
    // the shade under the chin's fold and over the lamp, running back along the cab's side and out
    const side = (t: number, y: number, sd: number): Vec3 => { let [u0, u1] = [1.6, 3.9]; for (let q = 0; q < 24; q++) { const mid = (u0 + u1) / 2; if (n.at(mid, y).d < t) u0 = mid; else u1 = mid; } const p = n.at(u0, y).p; return [p[0] + k * 0.002, y, -k * sd * (Math.abs(p[2]) + 0.009)]; };
    for (const sd of [1, -1]) for (const [y, h, t0, t1] of [[1.385, 0.035, 0.52, 1.24], [1.955, 0.022, 0.6, 1.24]] as const) {
      const cut = [0, 0.33, 0.66, 1].map((f): [Vec3, Vec3] => { const t = t0 + f * (t1 - t0); return [side(t, y, sd), side(t, y + h * (1 - f), sd)]; });
      for (let q = 0; q < 3; q++) { const [[a, b], [d, f]] = [cut[q]!, cut[q + 1]!]; m.facets("yellowD", q === 2 ? [a, d, b] : [a, d, f, a, f, b], [0, 0, -k * sd]); }
    }
  });
  m.scope("coupler head", () => {
    // Scharfenberg: the steel plate with its cone (the viewer's left) and funnel, the electric heads either side, the lid and the lever
    const z = (lat: number) => -k * lat;
    at("couplerG", -0.05, 0.14, 0.88, 1.2, -0.25, 0.25);
    at("steelD", -0.03, 0.2, 1.2, 1.225, -0.42, 0.42);
    for (const sd of [1, -1]) at("black", -0.02, 0.18, 0.9, 1.185, sd > 0 ? 0.28 : -0.42, sd > 0 ? 0.42 : -0.28);
    at("steelD", 0.14, 0.66, 0.96, 1.12, -0.09, 0.09);
    m.scope("cone", () => { m.rod("steelD", [X(-0.045), 1.045, z(-0.105)], [X(-0.12), 1.045, z(-0.105)], 0.105, 12); m.rod("couplerG", [X(-0.115), 1.045, z(-0.105)], [X(-REACH), 1.045, z(-0.1)], 0.058, 8); });
    m.scope("funnel", () => m.rod("black", [X(-0.04), 1.045, z(0.125)], [X(-0.056), 1.045, z(0.125)], 0.1, 12));
    m.rod("steelD", [X(-0.02), 0.89, z(0.03)], [X(-0.13), 0.7, z(0.14)], 0.022, 6);
  });
  m.scope("louvres", () => {
    for (const sd of [1, -1]) for (let i = 0; i < 5; i++) n.plate("slat", sd * 1.04, 0.945 + i * 0.057, box(-0.215, 0.215, -0.012, 0.012), 0.012, 0.03);
  });
  m.scope("screen", () => {
    // behind the glass: the blind drawn down, the desk's blue edge; the destination on the display
    for (const [l0, l1] of [[-1, -0.5], [-0.5, 0], [0, 0.5], [0.5, 1]] as const) n.decal("blind", fan([[l0 * 1.0, 2.68], [l1 * 1.0, 2.68], [l1 * 1.045, 3.03], [l0 * 1.045, 3.03]]), 0.008);
    n.decal("desk", fan([[-0.5, 2.345], [0, 2.345], [0, 2.43], [-0.45, 2.43]]).concat(fan([[0, 2.345], [0.52, 2.345], [0.47, 2.43], [0, 2.43]])), 0.008);
    n.decal("led", strokeText("AVEIRO", -0.265, 3.3, 0.125, 0.07, 0.022, false, 0.018), 0.008);
  });
  m.scope("lamp units", () => {
    for (const sd of [1, -1]) {
      // the glazed corner in its rim, each cut finer to follow the round of the car's corner
      for (const [mat, ring, proud] of [["lampRim", grown(LAMP, 0.022), 0.008], ["lampPod", LAMP, 0.012]] as const) {
        const cut = (a: number, e: number): Pt[] => {
          const half = (pts: readonly Pt[], at: number, s: number): Pt[] => pts.flatMap((p, i) => {
            const q = pts[(i + 1) % pts.length]!, [ip, iq] = [s * (p[0] - at) >= 0, s * (q[0] - at) >= 0], out: Pt[] = ip ? [p] : [];
            if (ip !== iq) { const f = (at - p[0]) / (q[0] - p[0]); out.push([at, p[1] + f * (q[1] - p[1])]); }
            return out;
          });
          return half(half(ring, a, 1), e, -1);
        };
        for (const [a, e] of [[0.8, 1.07], [1.07, 1.21], [1.21, 1.33], [1.33, 1.5]] as const) n.decal(mat, flip(sd, fan(cut(a, e))), proud);
      }
      n.plate("reflector", sd * 1.12, 1.625, disc(0.125, 14), 0.02, 0.012);
      n.plate("lampHead", sd * 1.12, 1.625, disc(0.085, 12), 0.03, 0.015);
      n.plate("lampAmber", sd * 1.265, 1.79, disc(0.06, 10), 0.022, 0.012);
    }
  });
  m.scope("tail lamps", () => {
    for (const sd of [1, -1]) {
      n.plate("black", sd * 0.67, 1.64, disc(0.115, 14), 0.016, 0.03);
      n.plate("lampRed", sd * 0.67, 1.64, disc(0.078, 12), 0.024, 0.012);
    }
  });
  m.scope("emblem", () => n.decal("white", emblem(0.165).flatMap(fan).map(([u, v]): Pt => [-0.51 + u + 0.1 * v, 2.055 + v]), 0.006));
  // the running number, bold and leaning, under the windscreen's other half
  m.scope("running number", () => n.decal("white", strokeText(NUMBER, 0, 0, 0.135, 0.086, 0.028, false, 0.026).map(([u, v]): Pt => [0.4 + u + 0.2 * v, 1.985 + v]), 0.006));
  m.scope("wiper", () => {
    // the arm and the blade, from the pivot right of the middle down over the glass's foot to the viewer's left
    const bar = (p: Pt, q: Pt, w: number, lift: number) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), [nx, ny] = [(-(q[1] - p[1]) / l) * w, ((q[0] - p[0]) / l) * w];
      const seg = (f: number): Pt => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      for (let i = 0; i < 3; i++) { const [a, b] = [seg(i / 3), seg((i + 1) / 3)]; n.decal("black", fan([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]), lift); }
    };
    bar([0.09, 2.23], [-0.38, 2.37], 0.014, 0.03);
    bar([0.06, 2.27], [-0.9, 2.47], 0.013, 0.022);
    n.plate("black", 0.09, 2.225, disc(0.045, 8), 0.035, 0.04);
  });
}

/** 3412, the unit of the photographs at Porto Campanha (2022 and 2025). */
const NUMBER = "3412";

export const CP3400_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 0.86, reach: REACH, first: 4.0, roofFrom: CAB_C + 1, bulge: 0.05, tolerance: 0.045, cols: [4, 4, 1, 1],
  profile: PROFILE,
  corner: [[FOOT, 0.6], [0.36, 0.5], [0.5, 0.42], [A, 0.36], [1.3, 0.36], [1.43, 0.42], [1.95, 0.46], [2.6, 0.36], [3.1, 0.32], [3.47, 0.36], [CAB_C, 0.4]],
  // the corners reach the full width ahead of the join, so that no face lies in the end wall's plane under the shoulder
  cornerDepth: [[FOOT, 0.2], [0.2, 0.27], [0.26, 0.33], [0.36, 0.4], [0.5, 0.42], [1.3, 0.42], [1.43, 0.36], [1.95, 0.34], [2.6, 0.38], [3.1, 0.38], [3.34, 0.34], [3.47, 0.28], [3.57, 0.18], [3.64, 0.07], [CAB_C, 0]],
  // the bumper tucked in under itself
  planInset: [[FOOT, 0.22], [0.2, 0.14], [0.26, 0.07], [0.36, 0.02], [0.5, 0], [9, 0]],
  rows: FACE_ROWS,
  bands: () => [[0, A, "skirtG"], [A, 9, "yellow"]],
  wrap: true,
  // the leading bogie stands open behind the bumper; the skin itself ends at the floor all round
  wheelCut: { d: 0.72, y: A },
  layers: [{ mat: NOSE_HOLE, name: "below the floor", where: { y: [-10, A] }, inside: (q) => q.y < A }],
  lod: { profile: [[0.3, 0.08], [A, 0], [1.4, 0], [2.3, 0.32], [3.34, 0.82], [3.57, 1.03], [CAB_C, JOIN]], corner: [[0.3, 0.4], [CAB_C, 0.36]], cornerDepth: [[0.3, 0.4], [3.34, 0.34], [CAB_C, 0]], rows: [0.3, A, 1.45, 2.3, 3.34, CAB_C] },
  lodGlass: { hw: 1.1, y: [1.5, 3.5] },
  fields: [
    { mat: "mask", pts: MASK },
    { mat: "cabGlass", pts: GLASS },
    { mat: "skirtG", pts: SURROUND },
    // the opening's rim, dark under the arch
    { mat: "recess", pts: mirror([[0, 0.5], [0.6, 0.5], [0.64, 0.54], [0.64, 1.24], [0.57, 1.34], [0.47, 1.375], [0, 1.38]]) },
  ],
  masks: [
    { lat: [-DISPLAY[0] - 0.03, DISPLAY[0] + 0.03], y: [DISPLAY[1] - 0.025, DISPLAY[2] + 0.025], r: 0.02, mat: "maskRim" },
    // the louvred intakes, and the coupler's opening left open
    ...[1, -1].map((sd) => ({ lat: (sd > 0 ? [0.79, 1.28] : [-1.28, -0.79]) as [number, number], y: [0.9, 1.215] as [number, number], r: 0.02, mat: "recess" })),
    { lat: [-CP3400_RECESS.hw, CP3400_RECESS.hw], y: CP3400_RECESS.y, r: 0.06, mat: NOSE_HOLE },
  ],
  panes: [{ lat: [-DISPLAY[0], DISPLAY[0]], y: [DISPLAY[1], DISPLAY[2]], r: 0.01, mat: "display" }],
  fittings: faceFittings,
};

/** A double door centred at d, its 0.8 m leaves parting. */
const LEAF = 0.8;
const door = (d: number): Array<readonly [number, number, number]> => [[+(d - LEAF).toFixed(3), d, -1], [d, +(d + LEAF).toFixed(3), 1]];
/** The door centres: 3.1 m from every joint, on the end car also 6.0 m behind the coupling plane. */
export const CP3400_END_DOORS = [6.0, CP3400_END_LENGTH - 3.1] as const;
export const CP3400_MID_DOORS = [3.1, CP3400_MID_LENGTH - 3.1] as const;
/** The yellow module of a door reaches this far from its centre. */
const ZONE = 0.84;
/** Between two doors: a wide module at each end, whose pane keeps clear of the door, and two narrow ones; the modules' seams and panes. */
const modules = (a: number, e: number) => {
  const [d0, d1] = [a + ZONE, e - ZONE], w = 2.05, n = (d1 - d0) / 2 - w, mid = (d0 + d1) / 2;
  return {
    seams: [d0 + w, mid, d1 - w],
    panes: [[d0 + 0.52, d0 + w - 0.17], [mid - n + 0.15, mid - 0.15], [mid + 0.15, mid + n - 0.15], [d1 - w + 0.17, d1 - 0.52]].map(([p, q]) => [+p!.toFixed(3), +q!.toFixed(3)] as const),
  };
};
const [E1, E2] = [E(CP3400_END_DOORS[0]), E(CP3400_END_DOORS[1])];
const [M1, M2] = [M(CP3400_MID_DOORS[0]), M(CP3400_MID_DOORS[1])];
/** The cab's yellow module ends here, behind the tip; the first pane, between it and the front door. */
const CAB_END = 2.71;
const FIRST: readonly [number, number] = [T(3.13), T(4.42)];
/** The pane between a joint and its door, from the body's end. */
const [IN0, IN1] = [0.48, 1.6];
const [MOD_E, MOD_M] = [modules(E1, E2), modules(M1, M2)];
const END: SeriesLayout = { doors: [...door(E1), ...door(E2)], windows: [FIRST, ...MOD_E.panes, [END_BODY - IN1, END_BODY - IN0]] };
const MIDDLE: SeriesLayout = { doors: [...door(M1), ...door(M2)], windows: [[IN0, IN1], ...MOD_M.panes, [MID_BODY - IN1, MID_BODY - IN0]] };

/** Yellow over the window band [a, e] and the whole module of the door at d, in the body's own frame clear of the leaves. */
const over = (a: number, e: number) => ({ mat: "yellow", pts: box(a, e, BAND[1], S - 0.005) });
const DOOR_Y: readonly [number, number] = [1.0, 3.13];
const doorModule = (d: number) => [
  { mat: "yellow", pts: box(d - ZONE, d - LEAF - 0.01, Y + 0.005, S - 0.005) },
  { mat: "yellow", pts: box(d + LEAF + 0.01, d + ZONE, Y + 0.005, S - 0.005) },
  { mat: "yellow", pts: box(d - LEAF - 0.01, d + LEAF + 0.01, DOOR_Y[1] + 0.01, S - 0.005) },
];
const SIDE_FIELDS = {
  end: [over(T(CAB_END), E1 - ZONE), ...doorModule(E1), ...doorModule(E2), over(E2 + ZONE, END_BODY - 0.02)],
  middle: [over(0.02, M1 - ZONE), ...doorModule(M1), ...doorModule(M2), over(M2 + ZONE, MID_BODY - 0.02)],
};

/** The black field of the cab's side window, [t, y]: rounded and raked ahead, its lower rear corner cut; the drop window in it. */
const CAB_WINDOW = rounded([[0.77, 2.055, 0.045], [0.77, 2.44], [0.81, 2.6], [0.87, 2.74], [0.95, 2.88], [1.04, 3.01], [1.13, 3.1], [1.23, 3.145], [1.33, 3.16], [2.34, 3.16, 0.09], [2.34, 2.43, 0.09], [1.9, 2.055, 0.09]]);
const DROP_WINDOW = rounded([[1.4, 2.1, 0.09], [1.4, 3.07, 0.09], [1.87, 3.07, 0.09], [1.87, 2.1, 0.09]]);

/** Half a disc standing on the leaves' meeting edge, its radius nearly the leaf's width. */
const LENS_R = 0.745;
const halfDisc = (cy: number): Pt[] => Array.from({ length: 13 }, (_, i): Pt => {
  const a = -Math.PI / 2 + (i * Math.PI) / 12;
  return [0.025 + LENS_R * Math.cos(a), cy + LENS_R * Math.sin(a)];
});

const LIVERY: ShinkansenLivery = {
  title: "CP Porto", number: NUMBER,
  palette: {
    yellow: c("#f5b11a", 0.35), yellowD: c("#dc9d13", 0.4), grey: c("#a6acb0", 0.4), band: c("#1b1f23", 0.25), red: c("#ad2430", 0.35), white: c("#f4f4f1", 0.4),
    roofG: c("#5c6670", 0.55), roofD: c("#3a4046", 0.75), fairing: c("#666c70", 0.6), fairingD: c("#2c3034", 0.7), skirtG: c("#4c5661", 0.6), skirtD: c("#343b43", 0.7), recess: c("#14161a", 0.85),
    mask: c("#23262a", 0.3), maskRim: c("#3b4046", 0.35), slat: c("#6d7783", 0.5), lampPod: c("#2b323a", 0.12), lampRim: c("#15181b", 0.4), reflector: c("#c3c8cc", 0.2), cabMask: c("#23262a", 0.3), cabGlass: { color: "#2a3540", metallic: 0.25, roughness: 0.1, glass: true },
    couplerG: c("#8c8f8f", 0.45), steelD: c("#54585b", 0.5), hose: c("#303235", 0.8), damper: c("#8f979d", 0.45), blind: c("#5d6974", 0.3), desk: c("#2f3f7c", 0.4), led: c("#b9c64a", 0.4),
    display: { color: "#1b1d1f", metallic: 0.2, roughness: 0.15, glass: true }, sideGlass: { color: "#39424b", metallic: 0.3, roughness: 0.08, glass: true },
    lampRed: { color: "#b3261e", metallic: 0, roughness: 0.2, lamp: { role: "tail" as const } }, lampAmber: c("#c9713a", 0.25), ink: c("#2b2f34", 0.5), seam: c("#5f656a", 0.7), seamY: c("#8c6412", 0.7),
    endWall: c("#8b9196", 0.5), bellowsD: c("#26282b", 0.9), bellowsL: c("#3c3f43", 0.9), coil: c("#3a62a8", 0.4), porcelain: c("#6f3a2a", 0.35),
  },
  bands: [[0, A, "skirtG"], [A, BAND[0], "grey"], [BAND[0], BAND[1], "band"], [BAND[1], 9, "grey"]],
  // the yellow cab's roof, up to the grey visor
  front: [[0, 9, "yellow"]], frontD: 0.36, frontRoof: "yellow",
  doors: [[0, 9, "yellow"]], roof: "grey", skirt: "skirtG",
  // the red disc split along the meeting edge: the half on the leaf toward the car's middle stands half a metre higher
  leafShapes: [
    { mat: "red", inner: true, pts: halfDisc(2.28) },
    { mat: "red", inner: false, pts: halfDisc(1.78) },
  ],
  endSweeps: [
    // the yellow cab
    { mat: "yellow", front: [[Y, -9], [S, -9]], back: [[Y, CAB_END], [S, CAB_END]] },
  ],
  sideFields: SIDE_FIELDS,
  // the distant model: grey under the window band, yellow over it, and the yellow cab
  lodSides: [[0, A, "skirtG"], [A, BAND[0], "grey"], [BAND[0], 9, "yellow"]],
  lodSideFields: { end: [{ d: [0, CAB_END], bands: [[0, 9, "yellow"]] }] },
};

/** The roof's raised edge from its foot on the body's arc to its top and back down to the deck, [z, y]. */
const EDGE: readonly Pt[] = [[1.35, CP3400_ROOF_EDGE[0] - 0.03], [1.335, 3.74], [1.26, 3.88], [1.13, CP3400_ROOF_EDGE[1]], [1.0, CP3400_ROOF_EDGE[1]], [0.95, 3.76]];

interface CarAt { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }
/** What a car's roof carries: its air conditioning's d span (its louvres toward the higher d, or the lower), its pantograph's gear. */
interface RoofPlan { ac: readonly [number, number]; louvresAhead?: boolean; pantograph?: boolean }
export const CP3400_ROOFS = {
  // the two end cars differ: the leading one's unit stands close behind its first door, the other's behind its second module
  lead: { ac: [E(5.4), E(11.8)] } as RoofPlan,
  rear: { ac: [E(9.0), E(15.4)], louvresAhead: true } as RoofPlan,
  pantograph: { ac: [M(2.0), M(8.9)], pantograph: true } as RoofPlan,
  middle: { ac: [M(0.9), M(7.6)] } as RoofPlan,
};

function cpFittings(lone: boolean, middle: RoofPlan) {
  return (m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: CarAt): void => {
    const L = car.length, dir = Math.sign(X(0) - X(1));
    const at = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
    const sides = (fn: (sd: number) => void) => { for (const sd of [1, -1]) fn(sd); };
    const pt = (d: number, [z, y]: Pt, sd: number): Vec3 => [X(d), y, sd * z];
    // paint on the side's round over the shoulder up to the roof's edge, d0 to d1
    const arcPaint = (mat: string, d0: number, d1: number, proud: number) => {
      const ds = [d0, ...b.stations.filter((d) => d > d0 + 0.01 && d < d1 - 0.01), d1];
      const pts: Vec3[][] = [[], []];
      for (let i = 0; i + 1 < ds.length; i++) {
        // from just under the shoulder, over the side paint's upper edge
        const arc = (d: number): Pt[] => { const h = halfSlice(b, d).slice(4 + b.edges(d).length), y = h[0]![1] - 0.012; return [[h[0]![0] + 0.0002, y], ...h]; };
        const [p, q] = [arc(ds[i]!), arc(ds[i + 1]!)];
        for (let k = 0; k + 1 < p.length && p[k]![1] < CP3400_ROOF_EDGE[0]; k++) {
          const l = Math.hypot(p[k + 1]![1] - p[k]![1], p[k]![0] - p[k + 1]![0]), n: Pt = [((p[k + 1]![1] - p[k]![1]) / l) * proud, ((p[k]![0] - p[k + 1]![0]) / l) * proud];
          const o = (r: Pt): Pt => [r[0] + n[0], r[1] + n[1]];
          [1, -1].forEach((sd, j) => {
            const [a, e, f, g] = [pt(ds[i]!, o(p[k]!), sd), pt(ds[i + 1]!, o(q[k]!), sd), pt(ds[i + 1]!, o(q[k + 1]!), sd), pt(ds[i]!, o(p[k + 1]!), sd)];
            pts[j]!.push(a, e, f, a, f, g);
          });
        }
      }
      [1, -1].forEach((sd, j) => m.facets(mat, pts[j]!, [0, 0.5, sd]));
    };
    const doors = car.end ? [E1, E2] : [M1, M2];
    m.scope("roof edge paint", () => {
      for (const [a, e] of car.end ? [[0, E1 + ZONE], [E2 - ZONE, L - 0.02]] : [[0.02, M1 + ZONE], [M2 - ZONE, L - 0.02]]) arcPaint("yellow", a!, e!, 0.004);
    });
    m.scope("foot paint", () => {
      // and at the side's foot, over the turn into the skirt
      for (const [a, e] of [...(car.end ? [[0, T(CAB_END)]] : []), ...doors.map((d) => [d - ZONE, d + ZONE])]) sides((sd) => {
        const [z0, z1] = [b.wa(a!) + 0.005, CP3400_W + 0.005], [p, q, r, s] = [pt(a!, [z0, A], sd), pt(e!, [z0, A], sd), pt(e!, [z1, Y + 0.012], sd), pt(a!, [z1, Y + 0.012], sd)];
        m.facets("yellow", [p, q, r, p, r, s], [0, 0, sd]);
      });
    });
    m.scope("module seams", () => {
      const grey = (car.end ? MOD_E : MOD_M).seams, yellow = [...(car.end ? [T(CAB_END)] : []), ...doors.flatMap((d) => [d - ZONE, d + ZONE])];
      for (const [mat, list] of [["seam", grey], ["seamY", yellow]] as const) for (const d of list) {
        const w = 0.008;
        sides((sd) => sideDecal(m, b, X, sd, mat, fan(box(d - w, d + w, Y + 0.005, S)), 0.0105));
        arcPaint(mat, d - w, d + w, 0.0065);
      }
    });

    m.scope("roof edges", () => {
      const from = car.end ? T(3.0) : 0.03, to = L - 0.03;
      sides((sd) => {
        const run = (mat: string, d0: number, d1: number, ring: readonly Pt[], caps: boolean) => {
          for (let k = 0; k + 1 < ring.length; k++) {
            const [p, q] = [ring[k]!, ring[k + 1]!];
            m.facets(mat, [pt(d0, p, sd), pt(d1, p, sd), pt(d1, q, sd), pt(d0, p, sd), pt(d1, q, sd), pt(d0, q, sd)], [0, p[0] - q[0], sd * (q[1] - p[1])]);
          }
          if (caps) for (const [d, s] of [[d0, dir], [d1, -dir]] as const) m.facets(mat, fan(ring).map((r) => pt(d, r, sd)), [s, 0, 0]);
        };
        run("roofG", from, to, EDGE, true);
        // the fairings' joints, on their outer faces
        const n = Math.round((to - from) / 2.1);
        for (let i = 1; i < n; i++) { const d = from + ((to - from) * i) / n; run("fairingD", d - 0.01, d + 0.01, EDGE.slice(0, 4).map(([z, y]): Pt => [z + 0.004, y + 0.004]), false); }
        crownPane(m, b, X, sd, "roofD", [car.end ? T(2.9) : 0.03, L - 0.03], [0, 1.0], 0.006);
      });
    });
    if (car.end) m.scope("cab visor", () => {
      // the grey roof rising out of the yellow brow in one slope over the whole width, level behind it
      const lift: Pt[] = [[1.6, 0], [1.95, 0.52], [2.25, 0.93], [2.45, 1], [3.02, 1]], top: Pt[] = [[1.35, CP3400_ROOF_EDGE[0] - 0.03], ...EDGE.slice(1, 4), [0.93, 3.952], [0.83, 3.955], [0, 3.96]];
      const P = ([t, f]: Pt, k: number, sd: number): Vec3 => {
        const [z, y] = top[k]!, zz = z * (0.95 + 0.05 * f), base = crownPoint(b, T(t), zz)[1] - 0.012;
        return pt(T(t), [zz, base + f * (y - base)], sd);
      };
      sides((sd) => {
        for (let i = 0; i + 1 < lift.length; i++) for (let k = 0; k + 1 < top.length; k++) {
          const [a, e, f, g] = [P(lift[i]!, k, sd), P(lift[i + 1]!, k, sd), P(lift[i + 1]!, k + 1, sd), P(lift[i]!, k + 1, sd)];
          m.facets(k === 4 ? "fairingD" : "roofG", [a, e, f, a, f, g], [dir * 0.3, 1, sd * 0.6]);
        }
        // its back over the roof's deck
        const end = lift[lift.length - 1]!, back = [...top.map((_, k) => P(end, k, sd)), pt(T(end[0]), [0, 3.7], sd), pt(T(end[0]), [1.3, 3.6], sd)];
        m.facets("roofG", back.slice(1, -1).flatMap((p, i) => [back[0]!, p, back[i + 2]!]), [-dir, 0, 0]);
      });
    });
    const plan = car.end ? (car.rearEndCar ? CP3400_ROOFS.rear : CP3400_ROOFS.lead) : middle;
    m.scope("air conditioning", () => {
      // a box with leaning sides and ends, louvres in the steeper end and in both sides beside it
      const flipped = plan.louvresAhead ? 1 : -1, [near, far] = plan.louvresAhead ? plan.ac : [plan.ac[1], plan.ac[0]], len = Math.abs(far - near);
      // u behind the louvred end
      const U = (u: number) => X(near + flipped * u), out = Math.sign(U(0) - U(1));
      const [w0, w1, y0] = [0.93, 0.72, 3.74], [ea, eb] = [0.28, 0.62];
      const ring = (a: number, e: number, w: number): Array<[number, number]> => (U(a) < U(e) ? [[U(a), -w], [U(a), w], [U(e), w], [U(e), -w]] : [[U(e), -w], [U(e), w], [U(a), w], [U(a), -w]]);
      m.loft("fairing", ring(0, len, w0), y0, ring(ea, len - eb, w1), AC_TOP);
      m.scope("lid", () => m.loft("roofD", ring(ea + 0.35, len - eb - 0.9, w1 - 0.12), AC_TOP - 0.01, ring(ea + 0.4, len - eb - 0.95, w1 - 0.16), AC_TOP + 0.025));
      const on = (u: number, y: number, sd: number): Vec3 => { const f = (y - y0) / (AC_TOP - y0); return [U(u), y, sd * (w0 + (w1 - w0) * f + 0.006)]; };
      sides((sd) => { for (const u of [0.45, 0.95, 1.45]) m.facets("fairingD", [on(u, 3.9, sd), on(u + 0.42, 3.9, sd), on(u + 0.42, 4.08, sd), on(u, 3.9, sd), on(u + 0.42, 4.08, sd), on(u, 4.08, sd)], [0, 0.4, sd]); });
      const back = (z: number, y: number): Vec3 => [U((ea * (y - y0)) / (AC_TOP - y0)) + out * 0.007, y, z];
      for (const z of [-0.36, 0.36]) m.facets("fairingD", [back(z - 0.29, 3.84), back(z + 0.29, 3.84), back(z + 0.29, 4.09), back(z - 0.29, 3.84), back(z + 0.29, 4.09), back(z - 0.29, 4.09)], [out, 0.4, 0]);
    });
    m.scope("roof equipment", () => {
      const post = (mat: string, d: number, z: number, y0: number, y1: number, r: number, n = 8) => m.rod(mat, [X(d), y0, z], [X(d), y1, z], r, n);
      if (car.end) {
        // the radio aerials behind the cab: a dome and a whip
        post("fairing", T(4.05), 0, C - 0.03, C + 0.17, 0.16, 12);
        post("steelD", T(4.95), 0.75, C - 0.05, 4.2, 0.018, 6);
      }
      if (plan.pantograph) {
        // the main breaker and its pipes ahead of the air conditioning, the insulators and the surge arrester round the pantograph
        at("fairingD", M(0.55), M(1.7), C - 0.06, C + 0.1, -0.75, 0.75);
        post("steelD", M(0.85), -0.3, C, C + 0.36, 0.11, 10);
        post("steelD", M(1.3), 0.25, C, C + 0.24, 0.08, 8);
        m.rod("frameSilver", [X(M(1.3)), C + 0.2, 0.25], [X(M(0.85)), C + 0.2, -0.3], 0.02, 6);
        for (const z of [-0.6, 0.6]) post("porcelain", M(9.35), z, C - 0.04, C + 0.3, 0.07, 8);
        m.rod("frameSilver", [X(M(9.35)), C + 0.28, -0.6], [X(M(9.35)), C + 0.28, 0.6], 0.02, 6);
        post("coil", M(12.75), 0.62, C - 0.04, C + 0.34, 0.12, 10);
        post("porcelain", M(12.75), -0.5, C - 0.04, C + 0.3, 0.07, 8);
      }
    });

    m.scope("door rails", () => {
      for (const d of doors) sides((sd) => {
        sidePanel(m, b, X, sd, "ink", d - 0.94, d + 0.94, 3.145, 3.175, 0.03, 0.026);
        sidePanel(m, b, X, sd, "ink", d - 0.02, d + 0.02, 3.175, 3.32, 0.028, 0.024);
      });
    });
    m.scope("door steps", () => {
      for (const d of doors) sides((sd) => at("skirtG", d - 0.74, d + 0.74, 0.68, 0.915, sd > 0 ? 1.3 : -CP3400_W - 0.012, sd > 0 ? CP3400_W + 0.012 : -1.3));
    });
    m.scope("side displays", () => {
      // over the band, in the third module of the left side and the second of the right one
      const p = (car.end ? MOD_E : MOD_M).panes;
      sides((sd) => {
        const [a, e] = p[sd * dir > 0 ? 1 : 2]!;
        sidePanel(m, b, X, sd, "display", a, e, BAND[1] - 0.005, 3.18, 0.012, 0.01);
        sideLettering(m, b, X, sd, "AVEIRO", (a + e) / 2, 2.96, 0.12, "led", 0.0145);
      });
    });
    m.scope("opening panes", () => {
      // the tilting top light's bar in the outer panes
      const p = car.end ? [FIRST, MOD_E.panes[0]!, MOD_E.panes[3]!] : [MOD_M.panes[0]!, MOD_M.panes[3]!];
      sides((sd) => { for (const [a, e] of p) sidePanel(m, b, X, sd, "maskRim", a + 0.05, e - 0.05, 2.57, 2.595, 0.0155, 0.003); });
    });
    m.scope("underfloor", () => {
      for (const [a, e] of car.end ? [[E(5.2), E(9.6)], [E(10.0), E(15.6)]] : [[M(2.6), M(7.2)], [M(7.7), M(CP3400_MID_LENGTH - 2.6)]]) at("under", a!, e!, 0.24, B + 0.1, -1.22, 1.22);
    });
    m.scope("dampers", () => {
      // from each bogie's near corner up to the body: under the cab ahead of the first door, at a joint in a vee
      const rod = (d0: number, y0: number, d1: number, y1: number, sd: number) => m.rod("damper", [X(d0), y0, sd * 1.36], [X(d1), y1, sd * 1.36], 0.045, 8);
      sides((sd) => {
        if (car.end) rod(E(3.62), 0.8, E(2.75), 0.54, sd);
        rod(L - 0.95, 0.8, L - 0.12, 0.6, sd);
        if (!car.end) rod(0.95, 0.8, 0.12, 0.6, sd);
      });
    });

    m.scope("inner ends", () => {
      for (const d of car.end ? [L] : [0, L]) {
        const out = d === 0 ? dir : -dir, x0 = X(d), x = (p: number) => x0 + out * p;
        const wall = (mat: string, pts: readonly Pt[], p0: number, p1: number) => m.slab(mat, pts.map(([z, y]): Vec3 => [x(p1), y, z]), [out * (p0 - p1), 0, 0]);
        // the end wall in one plain grey over the side's bands
        const half = halfSlice(b, d === 0 ? 0.01 : L - 0.01).filter(([z, y]) => y >= Y - 1e-6 && z > 0).map(([z, y]): Pt => [z - 0.006, y - 0.004]);
        wall("endWall", [...half, ...half.map(([z, y]): Pt => [-z, y]).reverse()], -0.02, 0.012);
        if (!lone) continue;
        // the bellows round the whole section, three folds of four mitred bars
        const loop = (w: number, y0: number, y1: number, r: number): Pt[] => [[w, y0], [w, y1 - r], [w - r, y1], [r - w, y1], [-w, y1 - r], [-w, y0]];
        [0, 1, 2].forEach((i) => {
          const g = i === 1 ? 0.03 : 0, [o, n] = [loop(1.38 - g, 0.93 + g, 3.56 - g, 0.2), loop(1.2 + g, 1.0 - g, 3.38 + g, 0.12)];
          const [p0, p1] = [0.012 + i * 0.065, 0.077 + i * 0.065];
          for (let k = 0; k < o.length; k++) { const j = (k + 1) % o.length; wall(i === 1 ? "bellowsL" : "bellowsD", [o[k]!, o[j]!, n[j]!, n[k]!], p0 - (i ? 0.003 * i : 0), p1); }
        });
        // the gangway's portal in the wall, its floor plate
        const portal: Pt[] = [[0.78, 1.0], [0.78, 3.0], [0.68, 3.1], [-0.68, 3.1], [-0.78, 3.0], [-0.78, 1.0]];
        wall("frameSilver", portal, 0.005, 0.03);
        wall("recess", portal.map(([z, y]): Pt => [z * 0.93, y > 2 ? y - 0.05 : y + 0.045]), 0.02, 0.036);
        wall("steelD", box(-0.72, 0.72, 0.965, 1.02), 0.0, 0.2);
      }
    });
    if (!car.end) return;

    m.scope("lettering", () => {
      // CP's emblem and the operator's name on the yellow over the first pane: the emblem on the reader's left on both sides
      sides((sd) => {
        const [e, w] = sd * dir > 0 ? [T(4.62), T(3.58)] : [T(3.32), T(4.36)];
        sideDecal(m, b, X, sd, "ink", emblem(0.205).flatMap(fan).map(([u, v]): Pt => [e - dir * sd * (u + 0.1 * v), 3.3 + v]), 0.007);
        sideLettering(m, b, X, sd, "COMBOIOS DE PORTUGAL", w, 3.255, 0.1, "ink", 0.007, 0.018);
      });
    });
    m.scope("pictograms", () => {
      // white figures on the band between the first pane and the door
      const d0 = T(4.7), shapes: Pt[][] = [2.66, 2.4, 2.12].flatMap((y) => [disc(0.028, 6).map(([u, v]): Pt => [d0 + u, y + 0.13 + v]), [[d0 - 0.045, y + 0.09], [d0 + 0.045, y + 0.09], [d0 + 0.03, y - 0.06], [d0 - 0.03, y - 0.06]]] as Pt[][]);
      sides((sd) => sideDecal(m, b, X, sd, "white", shapes.flatMap(fan), 0.006));
    });
    m.scope("cab side windows", () => {
      // the camera and mirror housing standing off the black field, its front upper corner cut
      const ring = rounded([[0.805, 2.24, 0.06], [0.81, 2.5, 0.06], [0.945, 2.81, 0.08], [1.26, 2.81, 0.07], [1.235, 2.24, 0.06]]);
      sides((sd) => {
        const put = (mat: string, pts: readonly Pt[], proud: number, depth: number) => m.slab(mat, pts.map(([t, y]): Vec3 => { const q = sideAt(b, 0.02, y, sd); return [X(T(t)), y, q.z + sd * proud]; }), [0, 0, -sd * depth]);
        // the seam of the cab's moulding, and its pillar across the black field
        sideDecal(m, b, X, sd, "seamY", fan(box(0.002, 0.016, Y + 0.005, 2.05)).concat(fan(box(0.002, 0.016, 3.165, S))), 0.0105);
        put("mask", CAB_WINDOW, 0.008, 0.04);
        put("maskRim", DROP_WINDOW, 0.0115, 0.01);
        put("sideGlass", grown(DROP_WINDOW, -0.035), 0.015, 0.01);
        put("recess", [[JOIN - 0.007, 2.06], [JOIN - 0.007, 3.155], [JOIN + 0.007, 3.155], [JOIN + 0.007, 2.06]], 0.0105, 0.01);
        put("maskRim", ring, 0.022, 0.05);
        put("mask", grown(ring, -0.025), 0.027, 0.01);
      });
    });
  };
}

export const CP3400: ShinkansenSeries = {
  endLength: CP3400_END_LENGTH, midLength: CP3400_MID_LENGTH, W: CP3400_W, Y, S, C, lean: 0.985, B, A,
  tiltSection: { wa: 0.995, wl: 0.95, roofPower: 2.6 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CP3400_FACE,
  // the roof rising from the yellow cab to its full height under the visor
  endCrown: [[0, CAB_C], [0.35, CAB_C + 0.01], [1.0, C - 0.03], [1.25, C]],
  windows: [BAND], windowW: 1.35, pitch: 1.77, windowFrameMat: "band",
  door: [DOOR_Y[0], DOOR_Y[1], 1.77, 2.86], doorW: 2 * LEAF, doorGlassW: 0.35,
  layout: { end: END, middle: MIDDLE },
  // the rear end car's own roof (its layout is the leading one's)
  rearEnd: { layout: END },
  // the trailer bogie 15.06 m ahead of the joint, the motor bogies under the joints
  jacobs: true, bogieCentres: 15.06, wheelR: 0.425, wheelbase: 2.2, couplerY: 0.66,
  // the bellows close nearly the whole section between two cars
  jointShroudProfile: [[-1.38, 0.95], [1.38, 0.95], [1.38, 3.38], [1.2, 3.58], [-1.2, 3.58], [-1.38, 3.38]],
  // the unit's one pantograph, on the second car behind its air conditioning
  onePantograph: true, pantographKneeForward: true, pantographAt: M(10.85),
  middleCarAt: (_n, k) => (k === 1 ? undefined : { fittings: cpFittings(false, CP3400_ROOFS.middle) }),
  fittings: cpFittings(false, CP3400_ROOFS.pantograph),
  numberAt: [0, 1.33, 0.075],
  cars: [4], minCars: 3,
  liveries: { cpPorto: LIVERY },
  // 116 t and 1,400 kW for the four cars; the kit counts the power by the car
  weight: { end: 32, middle: 26 }, power: 350, maxspeed: 140,
};

/** A lone car: its gangway ends drawn by the fittings, not as the kit's plain frame. */
const LONE: ShinkansenSeries = { ...CP3400, noGangways: true, fittings: cpFittings(true, CP3400_ROOFS.pantograph) };
/** The distant model: a plain roof to the edge fairings' height in their grey, the air conditioning on it. */
const LOD: ShinkansenSeries = {
  ...CP3400, S: 3.62, C: CP3400_ROOF_EDGE[1], endCrown: [[0, CAB_C], [1.0, CP3400_ROOF_EDGE[1]]], tiltSection: { wa: 0.995, wl: 0.95 },
  liveries: { cpPorto: { ...LIVERY, roof: "roofG" } },
  lodRoof: { d: [5.4, 11.6], hw: 0.85, y: [3.9, AC_TOP], mat: "fairing" },
  lodMiddleRoofBlocks: [
    { d: [M(2.0), M(8.9)], hw: 0.85, y: [3.9, AC_TOP], mat: "fairing" },
    // the gangway ends' dark bellows
    { d: [-0.06, 0.02], hw: 1.36, y: [0.95, 3.56], mat: "bellowsD" }, { d: [MID_BODY - 0.02, MID_BODY + 0.06], hw: 1.36, y: [0.95, 3.56], mat: "bellowsD" },
  ],
  lodEndPatches: [{ d: [JOIN + END_BODY - 0.02, JOIN + END_BODY + 0.06], hw: 1.36, y: [0.95, 3.56], mat: "bellowsD" }],
};

const P = seriesParams(CP3400);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function cp3400(v?: ParamValues): MeshBuilder { return buildSeries((v?.unit ?? "endCar") === "train" ? CP3400 : LONE, P, v); }
export function cp3400Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(LOD, P, v); }

export const CP3400_DESIGNS: ProceduralDesign[] = [seriesDesign("proc-vehicle-cp-3400", "CP 3400", CP3400, P, cp3400, cp3400Lod, "cp-3400", "uic")];
