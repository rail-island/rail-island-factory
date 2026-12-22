// Iryo's Frecciarossa 1000 (Renfe class 109; the Hitachi/Bombardier Zefiro V300, FS ETR 1000):
// eight cars, 202 m, after the photographs in assets/iryo-s109/ (SOURCES.md). The nose, from the
// coupler cap to behind the cab door, is one painted surface of its own (iryoNose.ts); behind it
// the series kit draws the body, and `fittings` adds what the photographs show on every car: the
// skirt's grilles and rounded bogie openings, the roof's panels and the wordmarks.
// See docs/models/spain-trains.md and docs/models/recognisable-trains.md, "iryo-s109".
//
// Heights over the rail, d behind the tip. Measured in photo-iryo-109-manzanares-03.jpg by a 1-D
// projective fit along the end car (its tip, its joint and six window pitches; the leading
// bogie's published 2.85 m wheelbase checks it): about 27 px/m at the nose, 30 px/m vertically.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { crownPane, halfSlice, sideLettering, type SliceBody } from "./sliceBody.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, nose } from "./seriesHelpers.ts";
import { drawIryoSkin, flankPoint, hoodPoint, IRYO, IRYO_WIDTH, iryoWord, LINE_HEAD, noseSkin, tabAt, type NoseSkin } from "./iryoNose.ts";

const JOIN = IRYO.join;
/** The body: half width (2,924 mm), belly, shoulder, crown (4,080 mm), lean, skirt bottom and top. */
const [W, Y, S, C, LEAN, B, A] = [1.46, 1.45, 3.42, 4.08, 0.93, 0.45, 1.05];
/** The skirt's half widths at its bottom and top: the body rounding in under the belly. */
const [WL, WA] = [0.83, 0.985];
/** The dark roof's half width. */
const ROOF_HALF = 0.95;
/** The lengths over the couplers: the end car's and an intermediate car's (202.0 m in eight cars). */
const END_LENGTH = 27.6;
const MID_LENGTH = 24.47;

/** The face the kit joins the body to: its own skin left open (drawn by `fittings`), its outline for the distant model. */
const S109_FACE: SeriesCabFace = {
  dJoin: JOIN, first: JOIN + 1.6, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.01], [C, 0.01]], rows: [B, C],
  bands: () => [[0, 9, "red"]], panes: [], layers: [{ mat: NOSE_HOLE, inside: () => true }],
  lod: {
    profile: [[B, 0.4], [0.95, 0], [2.45, 1.95], [3.67, 4.7], [C, 6.2]],
    corner: [[B, 0.9], [C, 0.9]], cornerDepth: [[B, 2.2], [0.95, 2.2], [2.45, 1.6], [C, 0.4]],
    rows: [B, 0.95, 2.45, 3.67, C],
  },
  lodBands: [[0, 1.3, "silver"], [1.3, 9, "red"]],
  lodGlass: { hw: 0.85, y: [2.45, 3.67] },
};

/** The end car's body behind the join (the inner coupling plane less the gap) and an intermediate car's. */
const END_BODY = END_LENGTH - 0.25 - JOIN;
const MID_BODY = MID_LENGTH - 0.5;
/** The passenger doors: one a side at the end car's inner end, one at each end of an intermediate car (28 in the train). */
const DOOR_W = 1.0;
const END_DOOR: readonly [number, number, number] = [END_BODY - 1.45, END_BODY - 1.45 + DOOR_W, 1];
const MID_DOORS: ReadonlyArray<readonly [number, number, number]> = [[0.4, 0.4 + DOOR_W, -1], [MID_BODY - 0.4 - DOOR_W, MID_BODY - 0.4, 1]];
/** The end car's windows (d behind the tip): a short one behind the cab door, then six 1.5 m windows 2.2 m apart. */
const END_WINDOWS: Array<readonly [number, number]> = [[9.9, 10.5] as const, ...Array.from({ length: 6 }, (_, i) => [11.2 + 2.2 * i, 12.7 + 2.2 * i] as const)].map(([a, e]) => [a - JOIN, e - JOIN] as const);
/** An intermediate car's ten windows between its doors. */
const MID_WINDOWS: Array<readonly [number, number]> = Array.from({ length: 10 }, (_, i) => [2.3 + 1.98 * i, 3.7 + 1.98 * i] as const);

/** The white outline round every passenger door, its corners rounded, standing up into the red over the line. */
const doorFrame = (doors: ReadonlyArray<readonly [number, number, number]>): Array<{ mat: string; pts: Pt[] }> => doors.flatMap(([d0, d1]) => {
  const [y0, y1, t, r] = [1.12, 3.415, 0.1, 0.24], [a, e] = [d0 - 0.14, d1 + 0.14];
  const ring = (g: number): Pt[] => ([[e, y0, -90], [e, y1, 0], [a, y1, 90], [a, y0, 180]] as const).flatMap(([x, y, a0], i) => {
    const [cx, cy] = [x + (i < 2 ? -r : r), y + (i === 0 || i === 3 ? r : -r)];
    return [0, 30, 60, 90].map((k): Pt => { const u = ((a0 + k) * Math.PI) / 180; return [cx + (r - g) * Math.cos(u), cy + (r - g) * Math.sin(u)]; });
  });
  const [o, n] = [ring(0), ring(t)];
  return o.map((p, i) => { const j = (i + 1) % o.length; return { mat: "white", pts: [p, o[j]!, n[j]!, n[i]!] }; });
});

const RED = "#d0182b";
export const S109_LIVERY: ShinkansenLivery = {
  title: "Iryo", number: "109 001",
  palette: {
    red: c(RED, 0.3), black: c("#1c1f23", 0.3), silver: { color: "#a9adb1", metallic: 0.35, roughness: 0.4 }, line: { color: "#ccd0d3", metallic: 0.3, roughness: 0.35 },
    white: c("#f2f2f0", 0.4), roofD: c("#3b4148", 0.55), roofPanel: c("#2c3137", 0.6), skirtG: { color: "#a0a4a8", metallic: 0.35, roughness: 0.45 },
    cabMask: { color: "#15171b", metallic: 0.2, roughness: 0.2 }, screenFrame: c("#33383d", 0.35), screenLine: c("#9aa1a7", 0.35), seam: c("#4a1a20", 0.5), seamG: c("#4b4f53", 0.5), rail: c("#24272b", 0.5),
    screenGlass: { color: "#36495a", metallic: 0.4, roughness: 0.08, glass: true }, cabFrame: c("#131518", 0.3),
    lampRim: c("#0f1113", 0.3), lampCover: { color: "#23282d", metallic: 0.3, roughness: 0.12 }, lampLens: { color: "#59646d", metallic: 0.4, roughness: 0.1 }, lampSlit: { color: "#4a545c", metallic: 0.3, roughness: 0.2 },
    flagBlue: c("#1f3f9e", 0.4), flagRed: c("#a50f20", 0.4), flagGold: c("#f3c21b", 0.4), numberInk: c("#5c0f1a", 0.4),
  },
  // silver, the red band, a thin silver line, the black window band, the broad silver line, red over the shoulder up to the dark roof
  bands: [[0, 1.45, "silver"], [1.45, 2.03, "red"], [2.03, 2.09, "line"], [2.09, 3.07, "black"], [3.07, 3.36, "line"], [3.36, 9, "red"]],
  roof: "red", roofStripe: { z: ROOF_HALF, mat: "roofD" }, skirt: "skirtG",
  sideFields: { end: doorFrame([END_DOOR]), middle: doorFrame(MID_DOORS) },
  // the distant model: silver, red, the black band and the red roof edge; red alone round the cab. The red is the
  // widest, so that it is what an eight-car set keeps when its budget takes the bands
  lodSides: [[0, 1.3, "silver"], [1.3, 2.3, "red"], [2.3, 3.1, "black"], [3.1, 9, "red"]],
  lodSideFields: { end: [{ d: [0, 7.4], bands: [[0, 1.3, "silver"], [1.3, 9, "red"]] }] },
};

// ---------------------------------------------------------------------------
// what stands on the nose and the cars

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** The hood's frame at (d, z), z signed: the point, its outward normal, across and up the slope. */
function hoodFrame(k: NoseSkin, d: number, z: number): { p: Vec3; n: Vec3; t: Vec3; u: Vec3 } {
  const at = (dd: number, zz: number): Vec3 => [k.at(dd), hoodPoint(k, dd, Math.abs(zz))[1], zz];
  const [a, b] = [at(d - 0.06, z), at(d + 0.06, z)], [q, r] = [at(d, z - 0.06), at(d, z + 0.06)];
  const u = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), across = unit([r[0] - q[0], r[1] - q[1], r[2] - q[2]]);
  let n = unit(cross(u, across));
  if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
  return { p: at(d, z), n, t: across, u };
}
/** A disc on the hood, `proud` off it. */
function hoodDisc(m: MeshBuilder, k: NoseSkin, mat: string, d: number, z: number, r: number, proud: number, n = 16): void {
  const f = hoodFrame(k, d, z);
  const pts = Array.from({ length: n }, (_, i): Vec3 => {
    const [a, b] = [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)];
    return [0, 1, 2].map((j) => f.p[j]! + f.n[j]! * proud + f.t[j]! * a + f.u[j]! * b) as Vec3;
  });
  m.slab(mat, pts, [-f.n[0] * 0.05, -f.n[1] * 0.05, -f.n[2] * 0.05]);
}

/** What stands on the nose: the lamps, the wordmarks, the wipers, the set's number, the grab rails. */
function noseFittings(m: MeshBuilder, k: NoseSkin): void {
  m.scope("round lamp", () => {
    hoodDisc(m, k, "lampRim", IRYO.lamp, 0, 0.19, 0.02, 18);
    hoodDisc(m, k, "lampHead", IRYO.lamp, 0, 0.14, 0.028, 18);
  });
  m.scope("headlamps", () => {
    for (const s of [1, -1]) {
      // the reflector under the cover's rear end, the row of light bars at its front
      const z = flankPoint(k, 2.5, 2.17)[0];
      m.scope("reflector", () => hoodDiscSide(m, k, "lampHead", s, 2.5, 2.165, z, 0.11));
      m.scope("light bars", () => {
        for (let i = 0; i < 4; i++) {
          const d = 1.2 + i * 0.17, e = d + 0.145, y = (x: number) => tabAt(LINE_HEAD, x) + 0.055;
          flank(m, k, s, "lampRed", [[d, y(d)], [e, y(e)], [e, y(e) + 0.055], [d, y(d) + 0.055]], 0.008);
        }
      });
    }
  });
  m.scope("wordmark", () => {
    // on the hood ahead of the lamp, reading from the front
    const h = 0.26, w = IRYO_WIDTH * h;
    for (const q of iryoWord()) {
      const pts = q.map(([u, v]): Vec3 => { const f = hoodFrame(k, 1.28 + v * h * 0.95, w / 2 - u * h); return [f.p[0] + f.n[0] * 0.01, f.p[1] + f.n[1] * 0.01, f.p[2] + f.n[2] * 0.01]; });
      m.facets("white", pts.slice(1, -1).flatMap((p, i) => [pts[0]!, p, pts[i + 2]!]), [0.5, 1, 0]);
    }
    // the big one on the flanks behind the skirt box's joint
    for (const s of [1, -1]) for (const q of iryoWord()) flank(m, k, s, "white", q.map(([u, v]): Pt => [s > 0 ? 8.05 - u * 0.56 : 6.2 + u * 0.56, 1.64 + v * 0.56]), 0.012);
  });
  m.scope("number", () => {
    // the set's two figures behind the cap's seam
    const [h, w] = [0.17, 0.1], tris = strokeText("01", 0, 0, h, w, 0.03, false, 0.026), total = strokeWidth("01", w, 0.03);
    for (const s of [1, -1]) for (let i = 0; i + 2 < tris.length; i += 3) flank(m, k, s, "numberInk", [tris[i]!, tris[i + 1]!, tris[i + 2]!].map(([u, v]): Pt => [1.32 - s * (u - total / 2), 1.14 + v]), 0.008);
  });
  m.scope("wipers", () => {
    const at = (d: number, z: number, o: number): Vec3 => { const f = hoodFrame(k, d, z); return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o, f.p[2] + f.n[2] * o]; };
    for (const [z0, z1] of [[-0.3, -0.42], [-0.42, -0.5]] as const) {
      m.rod("rail", at(2.1, z0, 0.02), at(2.75, z1, 0.06), 0.014, 5);
      m.rod("rail", at(2.55, z1 + 0.03, 0.035), at(3.35, z1 - 0.03, 0.035), 0.012, 5);
    }
  });
  m.scope("skirt box ledge", () => {
    // the box's lit upper edge is part of the skin; its end behind closes on the body under the cab door
    for (const s of [1, -1]) flank(m, k, s, "seamG", [[3.76, 1.235], [8.18, 1.235], [8.18, 1.25], [3.76, 1.25]], 0.004);
  });
}
/** A polygon (d, y) laid on the nose's flank, cut fine enough along the car to follow it. */
function flank(m: MeshBuilder, k: NoseSkin, s: number, mat: string, pts: readonly Pt[], proud: number): void {
  const ds = pts.map((p) => p[0]), [lo, hi] = [Math.min(...ds), Math.max(...ds)];
  const cuts = [lo, ...k.st.filter((d) => d > lo + 1e-3 && d < hi - 1e-3), hi];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const ring = clipD(clipD(pts, cuts[i]!, 1), cuts[i + 1]!, -1);
    if (ring.length < 3) continue;
    const q = ring.map(([d, y]): Vec3 => [k.at(d), y, s * (flankPoint(k, d, y)[0] + proud)]);
    m.facets(mat, q.slice(1, -1).flatMap((p, j) => [q[0]!, p, q[j + 2]!]), [0, 0, s]);
  }
}
function clipD(poly: readonly Pt[], at: number, dir: number): Pt[] {
  const out: Pt[] = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!, [ia, ib] = [dir * (a[0] - at) >= -1e-9, dir * (b[0] - at) >= -1e-9];
    if (ia) out.push(a);
    if (ia !== ib) { const t = (at - a[0]) / (b[0] - a[0]); out.push([at, a[1] + t * (b[1] - a[1])]); }
  });
  return out;
}
/** A round reflector on the flank at (d, y), facing half ahead. */
function hoodDiscSide(m: MeshBuilder, k: NoseSkin, mat: string, s: number, d: number, y: number, z: number, r: number): void {
  const zAt = (dd: number, yy: number) => flankPoint(k, dd, yy)[0];
  const td: Vec3 = unit([k.at(d + 0.05) - k.at(d - 0.05), 0, s * (zAt(d + 0.05, y) - zAt(d - 0.05, y))]), ty: Vec3 = unit([0, 0.1, s * (zAt(d, y + 0.05) - zAt(d, y - 0.05))]);
  let n = unit(cross(td, ty));
  if (n[2] * s < 0) n = [-n[0], -n[1], -n[2]];
  const p: Vec3 = [k.at(d), y, s * z];
  const pts = Array.from({ length: 12 }, (_, i): Vec3 => { const [a, b] = [r * Math.cos((Math.PI * i) / 6), r * Math.sin((Math.PI * i) / 6)]; return [0, 1, 2].map((j) => p[j]! + n[j]! * 0.015 + td[j]! * a + ty[j]! * b) as Vec3; });
  m.slab(mat, pts, [-n[0] * 0.04, -n[1] * 0.04, -n[2] * 0.04]);
}

/** The skirt's grilles between the bogies (d behind the tip on the end car, behind the body's front on the others). */
const END_GRILLES = [[13.8, 14.8], [15.1, 16.1], [16.4, 17.4], [17.9, 18.9], [20.1, 20.7]].map(([a, e]): Pt => [a! - JOIN, e! - JOIN]);
const MID_GRILLES: Pt[] = [[6.0, 6.6], [7.5, 8.5], [8.9, 9.9], [13.9, 14.9], [15.3, 16.3], [17.2, 17.8]];
/** The roof's panels, d along the car: their pitch and length, in two rows. */
const ROOF_PITCH = 2.05;

/** The dark wall of a coupled end round the bellows, [z, y]: as tall and nearly as wide as the body. */
const SHROUD: Array<readonly [number, number]> = [[-1.15, 0.62], [1.15, 0.62], [1.34, 1.1], [1.36, 1.5], [1.27, 3.35], [1.0, 3.82], [0.5, 3.98], [-0.5, 3.98], [-1.0, 3.82], [-1.27, 3.35], [-1.36, 1.5], [-1.34, 1.1]];

/** What the photographs show on every car: the skirt's grilles, its bogie openings' rounded corners, the roof's panels and the wordmark. */
function carFittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  if (car.end) {
    const k = noseSkin((d) => X(d - JOIN), b);
    m.scope("nose", () => { m.scope("skin", () => drawIryoSkin(m, k)); noseFittings(m, k); });
  }
  const L = car.length, reach = 2.85 / 2 + 0.46 + 0.25;
  // the skirt's plane: its half width at height y
  const skirt = (y: number) => W * (WL + ((WA - WL) * (y - B)) / (A - B));
  const plate = (s: number, mat: string, pts: readonly Pt[], proud: number) => {
    const q = pts.map(([d, y]): Vec3 => [X(d), y, s * (skirt(y) + proud)]);
    m.facets(mat, q.slice(1, -1).flatMap((p, j) => [q[0]!, p, q[j + 2]!]), [0, -0.3, s]);
  };
  m.scope("skirt grilles", () => {
    for (const s of [1, -1]) for (const [a, e] of car.end ? END_GRILLES : MID_GRILLES) {
      plate(s, "rail", [[a, 0.56], [e, 0.56], [e, 0.99], [a, 0.99]], 0.005);
      const n = Math.round((e - a) / 0.14);
      for (let i = 0; i < n; i++) { const d = a + ((e - a) * (i + 0.5)) / n; plate(s, "skirtG", [[d - 0.028, 0.56], [d + 0.028, 0.56], [d + 0.028, 0.99], [d - 0.028, 0.99]], 0.01); }
    }
  });
  m.scope("bogie openings", () => {
    // the corners of the openings, filled with a slanting web as thick as the skirt
    for (const s of [1, -1]) for (const t of car.trucks) for (const e of [1, -1]) {
      const d = t + e * reach;
      if (d < 0.1 || d > L - 0.1) continue;
      m.slab("skirtG", ([[d, A - 0.34], [d, A], [d - e * 0.34, A]] as Pt[]).map(([dd, y]): Vec3 => [X(dd), y, s * skirt(y)]), [0, 0, -s * 0.03]);
    }
  });
  m.scope("bellows frame", () => {
    // a coupled end's wall is dark inside the bellows' outline
    for (const [d, o] of car.end ? [[L, 1] as const] : [[0, -1] as const, [L, 1] as const]) {
      const x = X(d + o * 0.006), q = SHROUD.map(([z, y]): Vec3 => [x, y, z]);
      m.facets("under", q.slice(1, -1).flatMap((p, j) => [q[0]!, p, q[j + 2]!]), [X(d + o) - X(d), 0, 0]);
    }
  });
  m.scope("roof edge", () => {
    // the dark roof is laid on the red: its edges closed down into the body
    const h = halfSlice(b, 0), z = ROOF_HALF;
    const k = h.findIndex((p, i) => i > 3 && p[0] <= z), [p, q] = [h[k - 1]!, h[k]!];
    const edge: Pt = [z, p[1] + ((p[0] - z) / (p[0] - q[0])) * (q[1] - p[1])];
    const over = [edge, ...h.slice(k).filter((v) => v[0] < z - 1e-6)];
    for (const s of [1, -1]) {
      const at = (d: number, v: Pt, up: number): Vec3 => [X(d), v[1] + up, s * v[0]];
      const out = 0.002 * Math.sign(X(1) - X(0));
      m.facets("roofD", [at(0, edge, 0.0043), at(L, edge, 0.0043), at(L, edge, -0.03), at(0, edge, 0.0043), at(L, edge, -0.03), at(0, edge, -0.03)], [0, 0, s]);
      for (const [d, o] of [[0, -1], [L, 1]] as const) for (let i = 0; i + 1 < over.length; i++) {
        const [u, v] = [over[i]!, over[i + 1]!];
        const q = [at(d, u, 0.0043), at(d, v, 0.0043), at(d, v, -0.03), at(d, u, 0.0043), at(d, v, -0.03), at(d, u, -0.03)].map((w): Vec3 => [w[0] + o * out, w[1], w[2]]);
        m.facets("roofD", q, [X(o) - X(0), 0, 0]);
      }
    }
  });
  m.scope("roof panels", () => {
    const [from, to] = car.end ? [0.5, L - 1.4] : [1.4, L - 1.4];
    const n = Math.floor((to - from) / ROOF_PITCH), step = (to - from) / n;
    for (let i = 0; i < n; i++) {
      const d = from + step * i;
      // clear of the pantographs' base plates
      if (!car.end && Math.abs(d + step / 2 - (car.trucks[1]! - 1.5)) < 3.0) continue;
      for (const s of [1, -1]) crownPane(m, b, X, s, "roofPanel", [d + 0.18, d + step - 0.75], [0.2, 0.62], 0.012);
      for (const s of [1, -1]) crownPane(m, b, X, s, "roofPanel", [d + step - 0.03, d + step], [0, 0.68], 0.012);
    }
  });
  m.scope("brand", () => { for (const s of [1, -1]) sideLettering(m, b, X, s, "FRECCIAROSSA", car.end ? 15.8 - JOIN : L / 2, 1.68, 0.15, "white", 0.01, 0.022); });
  // the low equipment between the bogies, inside the skirt's line
  m.scope("underfloor", () => { const [a, e] = [Math.max(car.trucks[0]! + 2.6, 0.2), car.trucks[1]! - 2.6]; block(m, "under", Math.min(X(a), X(e)), Math.max(X(a), X(e)), B - 0.1, B - 0.001, ...side(1, -0.95, 0.95)); });
}

/** Each slot's pantographs (car k of n, front first): the 25 kV pair on the two middle cars (T4, T5), the rear one raised, and the folded 3 kV ones on the second and the next-to-last (TT2, TT7). */
const panSlots = (n: number): Array<{ k: number; lowered?: boolean }> => {
  if (n <= 3) return n === 3 ? [{ k: 1 }] : [];
  const [ac0, ac1] = [Math.floor(n / 2) - 1, Math.floor(n / 2)];
  const out: Array<{ k: number; lowered?: boolean }> = [{ k: ac0, lowered: true }, { k: ac1 }];
  if (n >= 6) out.push({ k: 1, lowered: true }, { k: n - 2, lowered: true });
  return out.sort((a, b) => a.k - b.k);
};

export const S109: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean: LEAN, B, A,
  nose: nose(0.1, 1, 2, [[0, C]], [[0, S]], [[0, 1.3]], [[0, 1.1]], [[0, 1.0]]), windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: S109_FACE,
  tiltSection: { wa: WA, wl: WL, roofPower: 2.2 },
  // the windows in the black band; single plug doors with a narrow window high in the leaf
  windows: [[2.17, 2.9]], windowW: 1.5, pitch: 2.2, door: [1.22, 3.33, 2.2, 2.85], doorW: DOOR_W, doorGlassW: 0.24,
  layout: {
    end: { doors: [END_DOOR], windows: END_WINDOWS },
    middle: { doors: MID_DOORS, windows: MID_WINDOWS },
  },
  // the dark bellows between the cars, as tall and nearly as wide as the body
  jointShroudProfile: [[-1.28, 0.75], [1.28, 0.75], [1.02, 3.84], [-1.02, 3.84]],
  numberAt: [-7.6, 1.5, 0.11],
  // 17.4 m bogie centres, 2.85 m wheelbase, 920 mm wheels; the end car's leading bogie 5.4 m behind the tip, under the cab
  endBogies: [5.4 - JOIN, 5.4 + 17.4 - JOIN], bogieCentres: 17.4, wheelR: 0.46, wheelbase: 2.85, bolster: 1.02,
  pantographSlots: panSlots,
  // the pantograph stands on the dark roof: the base plate painted like it
  pantographFittings: (m, x, top) => block(m, "roofD", x - 1.66, x + 1.66, top - 0.08, top + 0.058, -0.9, 0.9),
  fittings: carFittings,
  cars: [4, 8],
  liveries: { iryo: S109_LIVERY },
  // 461 t ready to run in eight cars, 9,800 kW (distributed over four motor cars)
  weight: { end: 60, middle: 57 }, power: 1225, maxspeed: 360,
};

