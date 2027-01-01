// The cars of Kintetsu's 80000 series "Hinotori" behind the nose (kintetsuHinotoriNose.ts): the sides'
// paint, doors and signs, the roof, the underfloor cases and the KD323 bogies, measured on the side-on
// photographs side2 - side4, photo-80000 and the two close-ups of a bogie and a pantograph
// (assets/kintetsu-hinotori/SOURCES.md). d runs behind the nose's tip on the premium end car and behind the
// front end wall of a regular car; the bodies end at 21.33 m and 20.0 m.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { openable, plugMove } from "./doors.ts";
import { type At, bars, fan, letters, rect, rounded } from "./jnr103Nose.ts";
import { BODY, halfAt, JOIN, LINES } from "./kintetsuHinotoriNose.ts";

export const lengthOf = (end: boolean): number => (end ? 21.33 : 20.0);
/** Sill and head of the doors. */
export const DOOR_Y: Pt = [1.09, 2.9];
/** The end car's crew door and passengers' door; the regular car's door, over its leading bogie. */
export const DOORS: { end: readonly Pt[]; middle: readonly Pt[] } = { end: [[3.335, 3.93], [17.35, 18.31]], middle: [[2.27, 3.22]] };
/** The premium saloon's seven panes, high up under the kink at the seats' 1.3 m pitch; the deck's tall pane beside the door; the regular cars' low band. */
export const PREMIUM_Y: Pt = [2.232, 3.354];
export const PREMIUM: readonly Pt[] = [0, 1, 2, 3, 4, 5, 6].map((i): Pt => [5.004 + i * 1.299, 6.054 + i * 1.299]);
export const DECK_Y: Pt = [1.66, 2.87];
export const DECK: readonly Pt[] = [[16.21, 17.19]];
export const REGULAR_Y: Pt = [1.73, 2.79];
export const REGULAR: readonly Pt[] = [[3.96, 4.94], [4.97, 6.06], [6.09, 8.37], [8.4, 9.49], [9.52, 11.78], [11.81, 12.91], [12.94, 15.2], [15.23, 16.33], [16.36, 18.96]];
/** Bogie centres, 14.15 m apart. */
export const TRUCKS: Pt = [4.34, 18.49];
export const MID_TRUCKS: Pt = [2.9, 17.05];

// ---------------------------------------------------------------------------
// paint on the sides

const KINKS: readonly number[] = [0.5, BODY.A, BODY.Y, 9];
/** A convex polygon [d, y] cut where the side folds. */
function pieces(poly: readonly Pt[]): Pt[][] {
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < KINKS.length; i++) {
    let p: Pt[] = poly.map((q): Pt => [q[0], q[1]]);
    for (const up of [1, -1]) {
      const lim = up > 0 ? KINKS[i]! : KINKS[i + 1]!, q: Pt[] = [];
      for (let k = 0; k < p.length; k++) {
        const a = p[k]!, b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      }
      p = q;
    }
    if (p.length > 2 && Math.max(...p.map((a) => a[1])) - Math.min(...p.map((a) => a[1])) > 1e-6) out.push(p);
  }
  return out;
}
/** A convex polygon laid on side s, `proud` off the skin. */
function onSide(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], proud: number): void {
  for (const q of pieces(p)) m.facets(mat, fan(q).map((a): Vec3 => [X(a[0]), a[1], s * (halfAt(a[1]) + proud)]), [0, 0, s]);
}
/** The same as a plate t thick. */
function slabOn(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], proud: number, t: number): void {
  for (const q of pieces(p)) m.slab(mat, q.map((a): Vec3 => [X(a[0]), a[1], s * (halfAt(a[1]) + proud)]), [0, 0, -s * t]);
}
/** Characters [u, v] read from the left on side s, middle at d. */
function read(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud: number): void {
  const e = Math.sign(X(0) - X(1));
  m.facets(mat, tris.map((p): Vec3 => [X(d - s * e * p[0]), y + p[1], s * (halfAt(y + p[1]) + proud)]), [0, 0, s]);
}

interface Band { d: Pt; y: Pt; mat: string; q: number }
/** Everything painted along a car's sides, the doors included. */
function bandsOf(end: boolean, lined: boolean): Band[] {
  const L = lengthOf(end) - 0.01, out: Band[] = [];
  const lines = (d: Pt, y: Pt): void => {
    out.push({ d, y, mat: "lineGround", q: 0.003 });
    for (let h = y[0] + LINES.pitch * 0.8; h < y[1]; h += LINES.pitch) out.push({ d, y: [h - LINES.w / 2, h + LINES.w / 2], mat: "lineRed", q: 0.005 });
  };
  if (end) {
    out.push({ d: [JOIN, 14.0], y: [LINES.head, BODY.S - 0.015], mat: "field", q: 0.003 });
    if (lined) { lines([JOIN, 14.0], [LINES.foot, LINES.head]); lines([14.0, 19.35], [LINES.foot, 2.645]); }
    else out.push({ d: [JOIN, 14.0], y: [LINES.foot, LINES.head], mat: "field", q: 0.003 });
  } else {
    out.push({ d: [3.92, 19.0], y: [REGULAR_Y[0] - 0.03, REGULAR_Y[1] + 0.02], mat: "field", q: 0.003 });
    if (lined) { lines([0.01, 3.92], [LINES.foot, 2.56]); lines([19.0, L], [LINES.foot, 2.56]); }
  }
  out.push({ d: [end ? JOIN : 0.01, L], y: [1.562, 1.608], mat: "gold", q: 0.004 });
  return out;
}
/** The bands round the doorways. */
function sidePaint(m: MeshBuilder, X: At, s: number, end: boolean, lined: boolean): void {
  // the wall's opening, 18 mm inside the door's place
  const doors = DOORS[end ? "end" : "middle"].map((d): Pt => [d[0] + 0.018, d[1] - 0.018]), head = DOOR_Y[1] - 0.018;
  for (const b of bandsOf(end, lined)) {
    if (b.y[1] > head) onSide(m, X, s, b.mat, rect(b.d[0], b.d[1], Math.max(b.y[0], head), b.y[1]), b.q);
    if (b.y[0] >= head) continue;
    const y1 = Math.min(b.y[1], head);
    let a = b.d[0];
    for (const g of doors) {
      if (g[1] <= a || g[0] >= b.d[1]) continue;
      if (g[0] > a + 1e-6) onSide(m, X, s, b.mat, rect(a, g[0], b.y[0], y1), b.q);
      a = g[1];
    }
    if (b.d[1] > a + 1e-6) onSide(m, X, s, b.mat, rect(a, b.d[1], b.y[0], y1), b.q);
  }
}

/** The phoenix in shares of its length, u from the beak back: three wing and three tail feathers, then head, neck and breast between an upper and a lower line. */
const FEATHERS: ReadonlyArray<readonly Pt[]> = [
  [[0.742, 0.496], [0.614, 0.36], [0.44, 0.2], [0.34, 0.175], [0.481, 0.345]], [[0.852, 0.4], [0.708, 0.307], [0.55, 0.205], [0.45, 0.205], [0.63, 0.345]],
  [[0.79, 0.305], [0.63, 0.18], [0.49, 0.13], [0.56, 0.205]], [[1, 0.212], [0.67, 0.12], [0.48, 0.112], [0.62, 0.17], [0.822, 0.213]],
  [[0.94, 0.145], [0.67, 0.062], [0.47, 0.062], [0.62, 0.11], [0.8, 0.15]], [[0.85, 0.078], [0.65, 0.008], [0.46, 0.002], [0.47, 0.052], [0.67, 0.054]],
];
const NECK: ReadonlyArray<readonly [Pt, Pt]> = [[[0, 0.18], [0, 0.18]], [[0.064, 0.212], [0.076, 0.165]], [[0.125, 0.215], [0.15, 0.125]], [[0.165, 0.25], [0.17, 0.118]], [[0.17, 0.195], [0.2, 0.103]], [[0.235, 0.15], [0.26, 0.07]], [[0.33, 0.172], [0.356, 0.018]], [[0.48, 0.112], [0.46, 0.002]]];
function phoenix(m: MeshBuilder, X: At, s: number, d: number, y: number, w: number): void {
  const ink = (tris: readonly Pt[], q: number): void => m.facets("gold", tris.map((p): Vec3 => { const h = y + p[1] * w; return [X(d + p[0] * w), h, s * (halfAt(h) + q)]; }), [0, 0, s]);
  m.scope("phoenix", () => {
    FEATHERS.forEach((f, i) => ink(fan(f), 0.0062 + i * 0.0006));
    const tris: Pt[] = [];
    for (let i = 0; i + 1 < NECK.length; i++) { const a = NECK[i]!, b = NECK[i + 1]!; if (i > 0) tris.push(a[0], a[1], b[1]); tris.push(a[0], b[1], b[0]); }
    ink(tris, 0.0102);
  });
}

// ---------------------------------------------------------------------------
// doors: flush leaves that carry the side's paint, a thin dark joint round them with round upper corners

/** The joint's line [d, y] inside a doorway, the leaf's own outline. */
function jointOf(a: number, b: number, r: number): Pt[] {
  const y1 = DOOR_Y[1] - 0.034, out: Pt[] = [[a, DOOR_Y[0] + 0.03], [a, PREMIUM_Y[0]]];
  for (const [c, f] of [[a + r, Math.PI], [b - r, Math.PI / 2]] as const) for (let i = 0; i <= 3; i++) { const t = f - (i / 3) * (Math.PI / 2); out.push([c + r * Math.cos(t), y1 - r + r * Math.sin(t)]); }
  out.push([b, PREMIUM_Y[0]], [b, DOOR_Y[0] + 0.03]);
  return out;
}
/** The kit's `drawDoor`: d0 and d1 behind the body's front end. */
export function hinotoriDoor(m: MeshBuilder, XB: At, s: number, d0: number, d1: number, end: boolean, lined: boolean): boolean {
  const X: At = (d) => XB(d - (end ? JOIN : 0)), from = end ? JOIN : 0, a = d0 + from, b = d1 + from, crew = end && a < 6, k = 0.018, c = (a + b) / 2;
  m.scope("frame", () => {
    for (const [d, n] of [[a + k, 1], [b - k, -1]] as const) for (let i = 1; i < 3; i++) {
      const lo = Math.max(DOOR_Y[0], i === 1 ? DOOR_Y[0] : BODY.Y), hi = i === 1 ? BODY.Y : DOOR_Y[1], P = (y: number, q: number): Vec3 => [X(d - n * k), y, s * (halfAt(y) + q)];
      m.facets("under", [P(lo, 0), P(hi, 0), P(hi, -0.05), P(lo, 0), P(hi, -0.05), P(lo, -0.05)], [(X(d + n) - X(d)), 0, 0]);
    }
    slabOn(m, X, s, "silver", rect(a - 0.02, b + 0.02, DOOR_Y[0] - 0.05, DOOR_Y[0] + 0.004), 0.018, 0.05);
    // the rain strip over the head
    slabOn(m, X, s, crew ? "fieldDark" : "strip", rect(a - 0.07, b + 0.07, DOOR_Y[1] + 0.012, DOOR_Y[1] + 0.032), 0.012, 0.012);
  });
  const slide = crew ? 1 : end ? -1 : 1;
  openable(m, (mm, o) => mm.moved(plugMove(o, s, X(c + slide * (b - a)) - X(c), crew ? 0.1 : 0.075), () => {
    const lo = a + 0.0185, hi = b - 0.0185, y0 = DOOR_Y[0] + 0.006, y1 = DOOR_Y[1] - 0.0185;
    mm.scope("leaf", () => {
      slabOn(mm, X, s, "body", rect(lo, hi, y0, lined ? y1 : BODY.Y), 0, 0.035);
      if (!lined) slabOn(mm, X, s, "edge", rect(lo, hi, BODY.Y, y1), 0, 0.035);
      for (const q of bandsOf(end, lined)) {
        const p: Pt = [Math.max(q.y[0], y0), Math.min(q.y[1], y1)];
        if (q.d[0] < hi && q.d[1] > lo && p[1] > p[0]) onSide(mm, X, s, q.mat, rect(lo, hi, p[0], p[1]), q.q);
      }
      for (const q of pieces2(jointOf(lo + 0.012, hi - 0.012, 0.11), 0.016)) onSide(mm, X, s, crew && Math.min(...q.map((p) => p[1])) > 2 ? "fieldDark" : "seam", q, 0.0075);
    });
    mm.scope("pane", () => {
      if (crew) { onSide(mm, X, s, "silver", rect(3.43, 3.785, 2.075, 2.765), 0.009); onSide(mm, X, s, "glass", rect(3.458, 3.757, 2.103, 2.737), 0.013); }
      else {
        const [u, v] = end ? [17.65, 18.0] : [2.57, 2.9];
        onSide(mm, X, s, "fieldDark", rounded(u, v, 1.71, 2.62, 0.03, 1), 0.009);
        onSide(mm, X, s, "glass", rounded(u + 0.022, v - 0.022, 1.732, 2.598, 0.02, 1), 0.013);
      }
    });
    if (crew) mm.scope("handle", () => { slabOn(mm, X, s, "silver", rect(3.74, 3.875, 1.805, 1.83), 0.03, 0.022); onSide(mm, X, s, "silver", rect(3.84, 3.88, 1.74, 1.79), 0.009); });
  }));
  return true;
}
/** A line's strips as quads, cut at the belly by `onSide`. */
function pieces2(line: readonly Pt[], w: number): Pt[][] {
  const t = bars([line], w), out: Pt[][] = [];
  for (let i = 0; i < t.length; i += 6) out.push([t[i]!, t[i + 1]!, t[i + 2]!, t[i + 5]!]);
  return out;
}

// ---------------------------------------------------------------------------
// the sides' fittings

function signBox(m: MeshBuilder, X: At, s: number, d: Pt, y: Pt): void {
  slabOn(m, X, s, "fieldDark", rect(d[0], d[1], y[0], y[1]), 0.01, 0.01);
  read(m, X, s, "ledWhite", letters("LTD EXP", 0.07, 0.036, 0.014, 0.01), (d[0] + d[1]) / 2, (y[0] + y[1]) / 2 - 0.035, 0.014);
}
function lampPair(m: MeshBuilder, X: At, s: number, d: number, y: number): void {
  for (const h of [0, 0.075]) m.scope(h ? "upper side lamp" : "lower side lamp", () => slabOn(m, X, s, h ? "fieldDark" : "sideLamp", rounded(d - 0.035, d + 0.035, y + h - 0.025, y + h + 0.025, 0.02, 1), 0.02, 0.02));
}

function sideOf(m: MeshBuilder, X: At, s: number, end: boolean, red: boolean, number: string): void {
  m.scope("paint", () => sidePaint(m, X, s, end, red));
  const small = (text: string, d: number, y: number, h: number, mat: string, wide = 1): void => read(m, X, s, mat, letters(text, h, h * 0.56 * wide, h * 0.24 * wide, h * (wide > 1 ? 0.17 : 0.13)), d, y, 0.008);
  m.scope("lettering", () => {
    small(number, end ? 20.86 : 0.5, 1.2, 0.055, "ink");
    if (red && end) {
      phoenix(m, X, s, 4.1, 2.646, 0.78);
      small("HINOTORI", 4.49, 2.53, 0.06, "gold", 1.25);
      phoenix(m, X, s, 19.57, 2.224, 1.44);
      small("HINOTORI", 20.3, 1.985, 0.118, "gold", 1.25);
      small("PREMIUM SEAT", 17.82, 2.985, 0.034, "ink");
    }
  });
  m.scope("signs", () => {
    if (end) { signBox(m, X, s, [16.36, 17.0], [3.06, 3.2]); lampPair(m, X, s, 15.89, 2.93); }
    else { signBox(m, X, s, [4.72, 5.36], [2.89, 3.03]); lampPair(m, X, s, 5.9, 2.92); }
  });
  if (!end) return;
  m.scope("crew rails", () => {
    // long silver rails either side of the crew door, bent with the side at the gold line
    for (const d of [3.297, 3.995]) {
      const at = (y: number): Vec3 => [X(d), y, s * (halfAt(y) + 0.013)];
      m.rod("silver", at(1.23), at(BODY.Y), 0.009, 5); m.rod("silver", at(BODY.Y), at(2.27), 0.009, 5);
    }
  });
  m.scope("equipment covers", () => {
    // the covers of the cases behind the sides under the raised floor, and a louvre
    for (const w of PREMIUM) {
      for (const d of [w[0] + 0.01, w[1] - 0.01]) onSide(m, X, s, "seam", rect(d - 0.006, d + 0.006, 1.02, 1.745), 0.0062);
      for (const y of [1.02, 1.745]) onSide(m, X, s, "seam", rect(w[0] + 0.016, w[1] - 0.016, y - 0.006, y + 0.006), 0.0062);
    }
    for (const d of [9.3, 11.9]) for (let i = 0; i < 6; i++) onSide(m, X, s, "seam", rect(d - 0.1, d + 0.1, 1.13 + i * 0.034, 1.148 + i * 0.034), 0.0062);
  });
}

// ---------------------------------------------------------------------------
// the roof

/** The black housing of a regular car's two air conditioners and the ventilator between them: its length, feet, top. */
export const HOUSING = { d: [6.86, 14.9], foot: 1.0, top: 0.86, y: [3.64, 4.1] } as const;

function housing(m: MeshBuilder, X: At): void {
  const [d0, d1] = HOUSING.d, [y0, y1] = HOUSING.y, { foot, top } = HOUSING, slope = 0.16;
  // the section, foot to crown, and its ends leaning in
  const S: readonly Pt[] = [[foot, y0], [foot - 0.03, 3.93], [top, 4.06], [0.5, y1], [0, y1 + 0.01]];
  const at = (d: number, lean: number): Vec3[] => S.map((p): Vec3 => [d + (lean * slope * (p[1] - y0)) / (y1 - y0), p[1], p[0]]);
  m.scope("air conditioning", () => {
    const a = at(d0, 1), b = at(d1, -1);
    for (const s of [1, -1]) {
      const V = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]];
      for (let i = 0; i + 1 < S.length; i++) {
        const n: Vec3 = [0, S[i]![0] - S[i + 1]![0] + 0.02, s * (S[i + 1]![1] - S[i]![1] + 0.02)];
        m.facets("housing", [V(a[i]!), V(a[i + 1]!), V(b[i + 1]!), V(a[i]!), V(b[i + 1]!), V(b[i]!)], n);
        for (const [h, w] of [[a, -1], [b, 1]] as const) m.facets("housing", [V(h[i]!), V(h[i + 1]!), [X(h[i]![0]), h[i]![1], 0], V(h[i + 1]!), [X(h[i + 1]![0]), h[i + 1]![1], 0], [X(h[i]![0]), h[i]![1], 0]], [X(w) - X(0), 0.3, 0]);
      }
      const on = (mat: string, p: readonly Pt[], q: number): void => m.facets(mat, fan(p).map((r): Vec3 => [X(r[0]), r[1], s * (foot - (0.03 * (r[1] - y0)) / (3.93 - y0) + q)]), [0, 0.1, s]);
      // the seams between its lids, the slotted intakes of the units and the plain louvre of the ventilator
      for (const d of [8.2, 9.6, 12.15, 13.55]) on("seamDark", rect(d - 0.008, d + 0.008, y0 + 0.02, 3.925), 0.004);
      for (const u of [7.5, 8.9, 12.85, 14.25]) for (let r = 0; r < 4; r++) for (const c of [-0.32, -0.11, 0.11, 0.32]) on("louvre", rect(u + c - 0.08, u + c + 0.08, 3.71 + r * 0.05, 3.735 + r * 0.05), 0.005);
      on("louvre", rect(10.15, 11.6, 3.72, 3.89), 0.004);
      for (let i = 0; i < 4; i++) on("housing", rect(10.17, 11.58, 3.737 + i * 0.038, 3.757 + i * 0.038), 0.008);
    }
    // fans under round grilles on its top
    for (const d of [7.8, 9.0, 12.75, 13.95]) for (const s of [1, -1]) {
      const g = ngon(12, 0.2, 0, X(d), s * 0.25);
      m.prism("louvre", g, y1 - 0.02, y1 + 0.014);
      m.prism("housing", ngon(8, 0.06, 0, X(d), s * 0.25), y1, y1 + 0.022);
    }
  });
}

/** The motor car's gear round the pantograph: the arrester's can, the breaker, its cables back to the housing. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  const at = (d: number, z: number, y: number): Vec3 => [x - d, C + y, z];
  for (const z of [0.5, -0.5]) {
    m.rod("cable", at(1.0, z, 0.05), at(4.3, z, 0.05), 0.026, 6);
    for (const d of [1.3, 2.2, 3.1, 4.0]) block(m, "underSteel", x - d - 0.04, x - d + 0.04, C - 0.05, C + 0.03, z - 0.06, z + 0.06);
  }
  m.prism("insulatorGrey", ngon(10, 0.1, 0, x - 0.95, 0), C - 0.01, C + 0.1);
  m.prism("housing", ngon(10, 0.14, 0, x - 0.95, 0), C + 0.1, C + 0.16);
  block(m, "housing", x - 2.1, x - 1.5, C - 0.01, C + 0.15, -0.3, 0.3);
}

// ---------------------------------------------------------------------------
// below the floor

const FLOOR = BODY.B - 0.006;

/** An underfloor case on side s: its lower outer corners cut, lids with latches and handles; `mesh` a grille in place of the lids. */
function kase(m: MeshBuilder, X: At, s: number, d0: number, d1: number, y0: number, lids: number, mesh = false): void {
  const z = 1.25, y1 = 0.85, a = Math.min(X(d0), X(d1)), b = Math.max(X(d0), X(d1)), k = 0.045;
  extrude(m, "caseGrey", "z", [[a + k, y0], [b - k, y0], [b, y0 + 0.12], [b, y1], [a, y1], [a, y0 + 0.12]], side(s, 0.25, z));
  const face = (mat: string, p: readonly Pt[], q: number): void => m.facets(mat, fan(p).map((r): Vec3 => [r[0], r[1], s * (z + q)]), [0, 0, s]);
  const w = (b - a - 0.12) / lids;
  for (let i = 0; i < lids; i++) {
    const u = a + 0.06 + i * w + 0.025, v = u + w - 0.05;
    if (mesh) {
      face("louvre", rect(u, v, y0 + 0.07, y1 - 0.06), 0.004);
      for (let h = y0 + 0.1; h < y1 - 0.08; h += 0.055) face("caseGrey", rect(u + 0.01, v - 0.01, h, h + 0.014), 0.008);
      for (let j = 1; j < 3; j++) { const c = u + ((v - u) * j) / 3; face("caseGrey", rect(c - 0.01, c + 0.01, y0 + 0.08, y1 - 0.07), 0.012); }
      continue;
    }
    for (const q of pieces2([[u, y0 + 0.13], [v, y0 + 0.13], [v, y1 - 0.05], [u, y1 - 0.05], [u, y0 + 0.13]], 0.014)) face("seamDark", q, 0.004);
    // the raised plate, two handles, the latches at its foot
    const c = (u + v) / 2, h = (v - u) * 0.27;
    block(m, "caseLight", c - h, c + h, y0 + 0.19, y0 + 0.4, ...side(s, z, z + 0.014));
    for (const e of [-1, 1]) {
      block(m, "latch", c + e * (h + 0.05) - 0.012, c + e * (h + 0.05) + 0.012, y0 + 0.24, y0 + 0.36, ...side(s, z, z + 0.03));
      block(m, "latch", c + e * h * 0.9 - 0.045, c + e * h * 0.9 + 0.045, y0 + 0.06, y0 + 0.085, ...side(s, z - 0.02, z + 0.028));
    }
  }
}
type Case = readonly [number, number, number, number, boolean?];
/** d from, to, the foot, lids, a grille: the end car's converter and compressors, the motor car's inverter between two grilled boxes and a third apart. */
const CASES: { end: readonly Case[]; middle: readonly Case[] } = {
  end: [[6.12, 6.54, 0.2, 1], [6.64, 6.95, 0.24, 1], [7.62, 8.28, 0.19, 1], [8.34, 9.34, 0.19, 2], [9.72, 11.02, 0.22, 2], [11.1, 12.5, 0.19, 2], [12.95, 13.6, 0.3, 1, true], [14.1, 15.5, 0.22, 3], [15.9, 16.5, 0.32, 1]],
  middle: [[4.75, 5.4, 0.38, 1], [5.75, 6.95, 0.22, 2], [7.4, 8.0, 0.3, 1, true], [8.05, 9.35, 0.2, 2], [9.4, 10.0, 0.3, 1, true], [10.16, 11.2, 0.22, 2], [11.75, 12.85, 0.2, 2], [12.98, 13.42, 0.38, 1], [13.9, 14.5, 0.3, 1, true]],
};

function underfloor(m: MeshBuilder, X: At, end: boolean): void {
  const L = lengthOf(end), t = end ? TRUCKS : MID_TRUCKS;
  block(m, "under", X(L - 0.1), X(end ? JOIN + 0.05 : 0.1), 0.845, FLOOR, -1.27, 1.27);
  block(m, "under", X(t[1] - 1.95), X(t[0] + 1.95), 0.48, 0.845, -0.3, 0.3);
  for (const s of [1, -1]) m.scope(s > 0 ? "right cases" : "left cases", () => {
    for (const c of CASES[end ? "end" : "middle"]) kase(m, X, s, c[0], c[1], c[2], c[3], c[4] === true);
    for (const d of end ? [7.3, 12.72] : [7.17, 13.66]) m.rod("caseLight", [X(d - 0.02), 0.62, s * 0.55], [X(d - 0.02), 0.62, s * 1.16], 0.13, 10);
    for (const y of [0.79, 0.74]) m.rod("pipe", [X(t[0] + 1.75), y, s * 1.2], [X(t[1] - 1.75), y, s * 1.2], 0.016, 4);
  });
  m.scope("end walls", () => {
    // gloss black from the sill to the roof, the gangway's door with its pane
    for (const q of end ? [1] : [-1, 1]) {
      const d = q > 0 ? L : 0, x = X(d), n = Math.sign(X(d + q) - x), skin: Pt[] = [[1.3, 0.9], [1.338, BODY.A], [1.377, BODY.Y], [1.297, BODY.S - 0.005], [1.045, 3.635], [0.6, 3.705]];
      const ring = [...skin, ...[...skin].reverse().map((p): Pt => [-p[0], p[1]])];
      const on = (mat: string, p: readonly Pt[], o: number): void => m.facets(mat, fan(p).map((r): Vec3 => [x + n * o, r[1], r[0]]), [n, 0, 0]);
      on("endBlack", ring, 0.004);
      on("caseLight", rect(-0.41, 0.41, 1.2, 3.0), 0.009);
      on("glass", rect(-0.27, 0.27, 1.85, 2.85), 0.013);
      for (const s of [1, -1]) for (const z of [0.78, 0.9]) m.rod("hose", [x - n * 0.04, 0.9, s * z], [x + n * 0.11, 0.56, s * (z - 0.05)], 0.02, 5);
    }
  });
}

/** All a car carries besides the kit's own shell and doors: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, end: boolean, red: boolean, number: string): void {
  const X: At = (d) => XB(d - (end ? JOIN : 0));
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideOf(m, X, s, end, red, number));
  if (!end) m.scope("roof", () => housing(m, X));
  m.scope("underfloor", () => underfloor(m, X, end));
}

// ---------------------------------------------------------------------------
// the KD323 bolsterless bogie (photo-kd323.jpg, its 860 mm wheels as the ruler): a cast-looking frame that
// dips under the air spring, round axle boxes with a coil spring and damper over each, arms in to the frame,
// the long yaw damper held by a tapering bracket from the body

export const BOGIE = { r: 0.43, half: 1.1 } as const;

export function drawBogie(m: MeshBuilder, xc: number, motor: boolean): void {
  const N = 18, r = BOGIE.r, half = BOGIE.half, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      m.facets("wheelPlate", fan(ngon(12, r * 0.84, 0, x, ay).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [p[0], p[1], s * 0.806]), [0, 0, s]);
      extrude(m, "wheel", "z", ngon(8, 0.13, 0, x, ay), side(s, 0.8, 0.86));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.9, 1.1);
      const top: readonly Pt[] = [[0, 0.7], [0.3, 0.705], [0.55, 0.74], [0.8, 0.8], [1.22, 0.8], [1.3, 0.76]];
      const low: readonly Pt[] = [[0, 0.44], [0.25, 0.45], [0.5, 0.53], [0.8, 0.65], [1.22, 0.68], [1.3, 0.7]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map((_, i): [number, number] => { const q = p[e > 0 ? i : p.length - 1 - i]!; return [xc + e * q[0], q[1]]; });
        plate(m, "bogieFrame", at(top), at(low), z[0], z[1]);
        const x = xc + e * half;
        m.scope("axle box", () => {
          extrude(m, "bogieLight", "z", ngon(12, 0.135, 0, x, ay), side(s, 0.86, 1.13));
          extrude(m, "bogieFrame", "z", ngon(10, 0.1, 0, x, ay), side(s, 1.13, 1.165));
          m.facets("springGap", fan(ngon(6, 0.03, 0, x, ay).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [p[0], p[1], s * 1.169]), [0, 0, s]);
          // the coil in its cups, the damper standing outside it
          const ring = (q: number): Ring => ngon(8, q, 0, x, s * 1.0);
          m.prism("springGap", ring(0.085), 0.55, 0.7);
          for (const y of [0.56, 0.6, 0.64]) m.prism("bogieLight", ring(0.1), y, y + 0.018);
          m.rod("damper", [x, 0.55, s * 1.145], [x, 0.72, s * 1.145], 0.033, 7);
          m.rod("boxCover", [x, 0.72, s * 1.145], [x, 0.83, s * 1.145], 0.022, 6);
          block(m, "bogieFrame", x - 0.055, x + 0.055, 0.79, 0.825, ...side(s, 1.05, 1.18));
          // the arm in to its joint under the frame, the cap over the joint
          const arm: Ring = e > 0 ? [[x - 0.47, 0.36], [x - 0.1, 0.35], [x - 0.1, 0.5], [x - 0.47, 0.47]] : [[x + 0.1, 0.35], [x + 0.47, 0.36], [x + 0.47, 0.47], [x + 0.1, 0.5]];
          extrude(m, "bogieLight", "z", arm, side(s, 0.94, 1.09));
          const j = x - e * 0.42;
          extrude(m, "boxCover", "z", ngon(10, 0.085, 0, j, 0.42), side(s, 1.09, 1.125));
          extrude(m, "bogieLight", "z", [[j - 0.1, 0.5], [j + 0.1, 0.5], [j + 0.07, 0.61], [j - 0.07, 0.61]], side(s, 0.95, 1.115));
          // the lifting strap at the frame's outer end
          const p = x + e * 0.19;
          block(m, "boxCover", p - 0.022, p + 0.022, 0.42, 0.75, ...side(s, 1.1, 1.13));
        });
        const xb = xc + e * (half - 0.49);
        block(m, "underSteel", xb - 0.045, xb + 0.045, 0.32, 0.6, ...side(s, 0.66, 0.84));
      }
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc, s * 1.0);
        m.prism("bogieLight", at(0.22), 0.695, 0.735, false);
        m.loft("airSpring", at(0.25), 0.735, at(0.3), 0.775, false);
        m.loft("airSpring", at(0.3), 0.775, at(0.3), 0.825, false);
        m.loft("airSpring", at(0.3), 0.825, at(0.24), 0.85, false);
        m.prism("underSteel", at(0.3), 0.85, FLOOR - 0.002);
        m.cap("airSpring", at(0.25), 0.735, false);
      });
      // the round hole in the frame, the levelling valve's rod
      m.facets("springGap", fan(ngon(10, 0.085, 0, xc - 0.28, 0.585).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [p[0], p[1], s * 1.104]), [0, 0, s]);
      m.rod("boxCover", [xc + 0.34, 0.6, s * 1.13], [xc + 0.34, FLOOR, s * 1.13], 0.013, 5);
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.52, 0.405, s * 1.22], [xc - 0.12, 0.405, s * 1.22], 0.052, 8);
        m.rod("bogieLight", [xc - 0.12, 0.405, s * 1.22], [xc + 0.17, 0.405, s * 1.22], 0.04, 8);
        extrude(m, "bogieLight", "z", [[xc - 0.64, 0.36], [xc - 0.54, 0.36], [xc - 0.49, 0.66], [xc - 0.42, 0.79], [xc - 0.42, FLOOR - 0.006], [xc - 0.74, FLOOR - 0.006], [xc - 0.74, 0.79], [xc - 0.67, 0.66]], side(s, 1.2, 1.25));
        extrude(m, "boxCover", "z", ngon(8, 0.07, 0, xc + 0.2, 0.44), side(s, 1.1, 1.26));
      });
    }
    for (const x of [-0.24, 0.24]) block(m, "bogieFrame", xc + x - 0.1, xc + x + 0.1, 0.46, 0.68, -0.92, 0.92);
    block(m, "caseDark", xc - 0.2, xc + 0.2, 0.68, FLOOR - 0.002, -0.62, 0.62);
  });
  if (motor) m.scope("motors", () => {
    for (const e of [-1, 1]) { const c = ngon(10, 0.22, 0, xc + e * (half - 0.42), 0.45); m.sweep("caseDark", "z", c, -0.45, c, 0.45); }
  });
}
