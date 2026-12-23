// The body of the DB class 103 (deBr103.ts), the long-cab batch 103 216 - 245, measured in the reference photographs
// (assets/db-103/SOURCES.md) with fitted cameras. Metres, +X forward, +Y up, +Z right, the rail top at y = 0.
//
// - The nose is an egg: in plan it falls back 0.4 m at 1 m from the middle and 1.6 m where it meets the side; in
//   profile it is foremost at the waist, 0.2 m back at the windscreen's sill, 0.6 m at its head, then a dome.
// - Below the ledge at 1.2 m the skirt is squarer: a flat face at the buffers, its corner 1.1 m from the middle.
// - The windscreen is one light frame wrapped round the egg, 0.58 m high, 1.98 m across, with one post; the cab side
//   window is 0.95 m long, upright behind, its front edge slanted, with a divider.
// - The machine room carries five louvred bays in two rows, fine upright slats in bright frames.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, type NoseLayer, type NoseScan, type Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";
import { c, lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";

/** The nose's foremost point, |x|, and the joint behind the cab. */
export const TIP = 9.79, CAB = 7.38;
/** The skirt's foot, the ledge over it, the waist, the crown. */
export const FOOT = 0.87, LINE: Pt = [1.148, 1.2], WAIST = 1.79, CROWN = 3.86;
const STRIPE: Pt = [1.857, 1.944];
/** The windscreen's outer frame, the lower lamps, the louvres' bays (|x|) and rows. */
export const SCREEN = { y: [2.86, 3.445] as Pt, foot: 0.99, head: 0.93 } as const;
export const LAMP = { z: 0.86, y: 1.608, r: 0.112 } as const;
export const BAYS: readonly Pt[] = [[-5.435, -3.423], [-3.237, -1.218], [-1.011, 1.011], [1.218, 3.237], [3.423, 5.435]];
export const LOUVRE_ROWS: readonly Pt[] = [[2.14, 2.735], [2.868, 3.454]];

/** The section [y, half width], the handrails and louvres on it within the published 3,090 mm; the profile [y, metres behind the tip]. */
export const SECTION: Pt[] = [[FOOT, 1.508], [1.2, 1.517], [WAIST, 1.522], [2.14, 1.516], [2.86, 1.502], [3.455, 1.41], [3.6, 1.36], [3.7, 1.285], [3.78, 1.12], [3.825, 0.88], [CROWN, 0.3]];
export const PROFILE: Pt[] = [[FOOT, 0.12], [1.2, 0.08], [1.54, 0.02], [1.8, 0], [1.95, 0.01], [2.14, 0.045], [2.34, 0.095], [2.55, 0.155], [2.79, 0.225], [2.92, 0.29], [3.17, 0.41], [3.4, 0.55], [3.52, 0.635], [3.6, 0.72], [3.7, 0.88], [3.78, 1.08], [3.825, 1.28], [CROWN, 1.6]];
/** A row at every level paint boundary, so the columns the windows ask for do not cut the bands. */
const ROWS = [LINE[1], WAIST, STRIPE[0], STRIPE[1], 2.14, 2.5, 2.86, 3.455, 3.6, 3.7, 3.78, 3.825, CROWN];
const COLS: [number, number, number, number] = [2, 6, 1, 1];

export interface Br103Look {
  number: string;
  /** Paint from the foot up: the skirt, the line over it, the lower body, the upper body, and the lamps' housings. */
  skirt: string;
  line: string;
  lower: string;
  upper: string;
  /** What the front wears: the red stripe over the waist, the light panel under the windscreen, the white band. */
  front: "stripe" | "panel" | "band";
  /** The bullet shaped fairings behind the buffers and the curved apron under them, as delivered. */
  aprons: boolean;
  /** The front's and the side's emblem: rim, ring, field, letters; the side's place. */
  frontEmblem: Emblem;
  sideEmblem: Emblem;
}
/** `outline`: a fine line round the emblem in the ring's paint; `thin`: the later emblem, one frame round a plain field. */
export interface Emblem { rim: string; ring: string; field: string; text: string; y: number; w: number; h: number; outline?: boolean; thin?: boolean }

export const BODY_PALETTE: Record<string, MaterialSpec> = {
  seam: c("#6f675a", 0.75), dark: c("#1c1d1f", 0.7), chrome: { color: "#c9cccd", metallic: 0.4, roughness: 0.35 }, rail: { color: "#b4b7b8", metallic: 0.3, roughness: 0.4 },
  frame: { color: "#b9bcbd", metallic: 0.2, roughness: 0.45 }, slat: c("#b4b8bb", 0.5), mesh: c("#54585c", 0.8), recess: c("#8d8267", 0.8),
};

const triples = (t: ReadonlyArray<readonly [number, number]>): Ring[] => {
  const out: Ring[] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([[t[i]![0], t[i]![1]], [t[i + 1]![0], t[i + 1]![1]], [t[i + 2]![0], t[i + 2]![1]]]);
  return out;
};
const INK = { width: 0.58, weight: 0.15, gap: 0.15 };
const BOLD = { width: 0.72, weight: 0.2, gap: 0.12 };

/** A convex polygon, counter-clockwise, moved in by `k` and its corners rounded by r. */
function rounded(q: readonly Pt[], k: number, r: number, n = 2): Pt[] {
  const len = q.length, inset: Pt[] = [];
  const dirs = q.map((a, i): Pt => { const b = q[(i + 1) % len]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const off = (g: number, i: number): Pt => {
    const p = dirs[(i + len - 1) % len]!, d = dirs[i]!, a = q[i]!, s = g / (1 + p[0] * d[0] + p[1] * d[1]);
    return [a[0] - (p[1] + d[1]) * s, a[1] + (p[0] + d[0]) * s];
  };
  for (let i = 0; i < len; i++) {
    const p = dirs[(i + len - 1) % len]!, d = dirs[i]!, o = off(k + r, i);
    const a0 = Math.atan2(-p[0], p[1]);
    let a1 = Math.atan2(-d[0], d[1]);
    if (a1 < a0) a1 += 2 * Math.PI;
    for (let j = 0; j <= n; j++) { const a = a0 + ((a1 - a0) * j) / n; inset.push([o[0] + r * Math.cos(a), o[1] + r * Math.sin(a)]); }
  }
  return inset;
}
/** A convex polygon cut along upright lines, a piece between each two. */
function cutU(q: readonly Pt[], breaks: readonly number[]): Ring[] {
  const keep = (p: readonly Pt[], at: number, s: number): Pt[] => {
    const out: Pt[] = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length]!, da = s * (a[0] - at), db = s * (b[0] - at);
      if (da >= 0) out.push(a);
      if ((da > 0 && db < 0) || (da < 0 && db > 0)) out.push([at, a[1] + ((b[1] - a[1]) * da) / (da - db)]);
    });
    return out;
  };
  const u0 = Math.min(...q.map((a) => a[0])), u1 = Math.max(...q.map((a) => a[0]));
  const us = [u0, ...breaks.filter((u) => u > u0 + 1e-4 && u < u1 - 1e-4), u1], out: Ring[] = [];
  for (let i = 1; i < us.length; i++) { const p = keep(keep(q, us[i - 1]!, 1), us[i]!, -1); if (p.length > 2) out.push(p); }
  return out;
}
/** Whether (u, v) lies in a convex counter-clockwise polygon. */
function within(q: readonly Pt[], u: number, v: number): boolean {
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!, b = q[(i + 1) % q.length]!;
    if ((b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0]) < 0) return false;
  }
  return true;
}

// --- the ends ------------------------------------------------------------------------

const SCREEN_POLY: Pt[] = [[-SCREEN.foot, SCREEN.y[0]], [SCREEN.foot, SCREEN.y[0]], [SCREEN.head, SCREEN.y[1]], [-SCREEN.head, SCREEN.y[1]]];
/** The cab side window's outer frame as |x|, y. */
export const CAB_WINDOW: Pt[] = [[7.87, 2.86], [8.86, 2.86], [8.61, 3.455], [7.92, 3.455]];
const screenRim = rounded(SCREEN_POLY, 0, 0.1), screenPane = rounded(SCREEN_POLY, 0.036, 0.07);
const cabRim = rounded(CAB_WINDOW, 0, 0.11), cabPane = rounded(CAB_WINDOW, 0.042, 0.075);
const divider = (y: number): number => 8.37 + (y - 2.86) * 0.1;

/** The squarer skirt: a bowed face to the corner 1.1 m out, then straight back to the side. */
const SKIRT_CORNER = 1.1, CHEEK = 1.05;
const skirtDepth = (lat: number): number => (lat <= SKIRT_CORNER ? 0.15 * (lat / SKIRT_CORNER) * (lat / SKIRT_CORNER) : 0.15 + ((lat - SKIRT_CORNER) / (SECTION[1]![1] - SKIRT_CORNER)) * CHEEK);
/** The skirt's half width at |x|, height y, behind its corner. */
const skirtHalf = (x: number, y: number): number => Math.min(lerpTable(SECTION, y), SKIRT_CORNER + ((TIP - x - lerpTable(PROFILE, y) - 0.15) / CHEEK) * (SECTION[1]![1] - SKIRT_CORNER));

/** The paint at height y round the nose: the skirt is a body of its own, its line laid on it. */
const bandAt = (l: Br103Look, y: number): string => (y < WAIST || (l.front === "stripe" && y > STRIPE[0] && y < STRIPE[1]) ? l.lower : l.upper);

function layersOf(l: Br103Look): NoseLayer[] {
  const x = (d: number): number => TIP - d;
  const out: NoseLayer[] = [];
  // the light panel from the sill down to a shallow point
  if (l.front === "panel") out.push({ mat: "panel", name: "front panel", where: { face: true, y: [1.88, SCREEN.y[0] + 0.01] }, inside: (q) => Math.abs(q.lat) < 0.995 && q.y <= SCREEN.y[0] + 0.005 && q.y >= 1.89 + 0.235 * Math.abs(q.lat) });
  if (l.front === "band") out.push({ mat: "white", name: "front band", where: { face: true, y: [1.99, 2.3] }, inside: (q) => Math.abs(q.lat) < 1.14 && q.y <= 2.3 && q.y >= 1.99 });
  const face: Pt = [SCREEN.y[0], CAB_WINDOW[2]![1]];
  out.push(
    { mat: "frame", name: "windscreen frame", where: { face: true, y: face }, inside: (q) => within(screenRim, q.lat, q.y) },
    { mat: "glass", name: "windscreen left", where: { face: true, y: face }, inside: (q) => q.lat < -0.022 && within(screenPane, q.lat, q.y) },
    { mat: "glass", name: "windscreen right", where: { face: true, y: face }, inside: (q) => q.lat > 0.022 && within(screenPane, q.lat, q.y) },
    { mat: "frame", name: "cab window frame", where: { y: face }, inside: (q) => Math.abs(q.lat) > 1.05 && within(cabRim, x(q.d), q.y) },
    { mat: "glass", name: "cab window front light", where: { y: face }, inside: (q) => Math.abs(q.lat) > 1.05 && x(q.d) > divider(q.y) + 0.02 && within(cabPane, x(q.d), q.y) },
    { mat: "glass", name: "cab window rear light", where: { y: face }, inside: (q) => Math.abs(q.lat) > 1.05 && x(q.d) < divider(q.y) - 0.02 && within(cabPane, x(q.d), q.y) },
  );
  return out;
}

/** The drawn skin of a nose, cell by cell: |x| at a lateral place, or the lateral place at |x|. */
interface Skin { x: (lat: number, y: number) => number; lat: (x: number, y: number) => number }
function skinOf(n: CabNose): Skin {
  const us: number[] = [];
  COLS.forEach((k, i) => { for (let j = i ? 1 : 0; j <= k; j++) us.push(i + j / k); });
  const grid = ROWS.map((y) => us.map((u): Pt => { const q = n.at(u, y); return [q.lat, TIP - q.d]; }));
  const line = (y: number): Pt[] => {
    let j = 0;
    while (j + 2 < ROWS.length && y > ROWS[j + 1]!) j++;
    const t = Math.min(1, Math.max(0, (y - ROWS[j]!) / (ROWS[j + 1]! - ROWS[j]!)));
    return us.map((_, i): Pt => { const a = grid[j]![i]!, b = grid[j + 1]![i]!; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; });
  };
  return {
    x: (lat, y) => {
      const q = line(y), a = Math.abs(lat);
      for (let i = 1; i < q.length; i++) if (a <= q[i]![0] && q[i]![0] > q[i - 1]![0]) return q[i - 1]![1] + ((a - q[i - 1]![0]) / (q[i]![0] - q[i - 1]![0])) * (q[i]![1] - q[i - 1]![1]);
      return q[q.length - 1]![1];
    },
    lat: (x, y) => {
      const q = line(y);
      for (let i = 1; i < q.length; i++) if (x >= q[i]![1] && q[i]![1] < q[i - 1]![1]) return q[i - 1]![0] + ((x - q[i - 1]![1]) / (q[i]![1] - q[i - 1]![1])) * (q[i]![0] - q[i - 1]![0]);
      return q[q.length - 1]![0];
    },
  };
}

/** An emblem on a surface: rim, ring, field and "DB". */
function emblem(m: MeshBuilder, at: Place, n: Vec3, k: Emblem, breaks: readonly number[], d: number): void {
  const ring = (i: number): Ring => roundRect(-k.w / 2 + i, k.w / 2 - i, k.y - k.h / 2 + i, k.y + k.h / 2 - i, k.h * 0.24 - i * 0.6, 2);
  const layer = (mat: string, i: number, o: number): void => surfaceDecal(m, mat, at, n, cutU(ring(i * k.h) as Pt[], breaks), d + o);
  m.scope("rim", () => surfacePanel(m, k.outline ? k.ring : k.rim, at, n, ring(0), d - 0.012, d, breaks));
  if (k.outline) m.scope("outline", () => layer(k.rim, 0.025, 0.003));
  if (!k.thin) m.scope("ring", () => layer(k.ring, k.outline ? 0.15 : 0.13, 0.006));
  m.scope("field", () => layer(k.field, k.thin ? 0.075 : k.outline ? 0.215 : 0.21, 0.009));
  const h = k.h * (k.thin ? 0.56 : k.outline ? 0.36 : 0.44), w = wordWidth("DB", h, BOLD);
  m.scope("letters", () => surfaceDecal(m, k.text, at, n, triples(letters("DB", -w / 2, k.y - h / 2, h, false, BOLD)), d + 0.012));
}

function drawFace(m: MeshBuilder, e: number, l: Br103Look, shared: NoseScan): void {
  const same = { e, xTip: TIP, dJoin: TIP - CAB, dSide: 2.2, profile: PROFILE, half: SECTION };
  const n = new CabNose(m, {
    ...same, rows: ROWS, cols: COLS, tolerance: 0.05, noBottomCap: true,
    corner: [[1.2, 1.19], [WAIST, 1.195], [2.86, 1.17], [3.455, 1.07], [3.6, 1.02], [3.7, 0.95], [3.78, 0.82], [3.825, 0.64], [CROWN, 0.2]],
    cornerDepth: [[1.2, 1.7], [2.86, 1.7], [3.455, 1.5], [3.6, 1.4], [3.7, 1.28], [3.78, 1.1], [3.825, 0.92], [CROWN, 0.5]],
    bulge: [[1.2, 0.12], [3.6, 0.12], [CROWN, 0.05]],
    base: l.upper, rowBase: (y) => bandAt(l, y), layers: layersOf(l), capTop: l.upper, shared,
  });
  m.scope("skin", () => n.draw());
  // the skirt stands out under the egg; its flat top is the ledge
  m.scope("skirt", () => new CabNose(m, {
    ...same, rows: [FOOT, LINE[1]], cols: [3, 1, 1, 1], corner: [[FOOT, SECTION[0]![1] - SKIRT_CORNER], [LINE[1], SECTION[1]![1] - SKIRT_CORNER]],
    reshape: (lat, y) => lerpTable(PROFILE, y) + skirtDepth(lat), base: l.skirt, layers: [], capBottom: "dark",
  }).draw());
  m.scope("fittings", () => fittings(m, n, skinOf(n), e, l));
}

function fittings(m: MeshBuilder, n: CabNose, skin: Skin, e: number, l: Br103Look): void {
  /** On the face: across to the viewer's right, up, off the skin. */
  const at: Place = (lat, y, d) => { const q = n.normal(n.uAt(lat, y), y); return [e * skin.x(lat, y) + q[0] * d, y + q[1] * d, -e * lat + q[2] * d]; };
  const ahead: Vec3 = [e, 0, 0], breaks = [-0.65, -0.47, -0.35, -0.175, 0, 0.175, 0.35, 0.47, 0.65];
  const rod = (mat: string, a: Vec3, b: Vec3, r: number, k = 4): void => m.rod(mat, at(a[0], a[1], a[2]), at(b[0], b[1], b[2]), r, k);
  const along = (a: number, b: number): Pt => (e > 0 ? [a, b] : [-b, -a]);
  /** A ring lofted from |x| = a to b, a < b. */
  const loft = (mat: string, qa: Ring, a: number, qb: Ring, b: number, caps = false): void => { const [u, v] = along(a, b); m.sweep(mat, "x", e > 0 ? qa : qb, u, e > 0 ? qb : qa, v, caps); };
  const disc = (mat: string, x: number, z: number, y: number, r: number, k: number): void => surfaceDecal(m, mat, (u, v, d) => [e * (x + d), v, u], ahead, [ngon(k, r, 0, z, y)], 0);
  m.scope("cab paint", () => {
    for (const s of [-1, 1]) {
      const on: Place = (x, y, d) => [e * x, y, s * ((y > LINE[1] ? skin.lat(x, y) : skirtHalf(x, y)) + d)];
      // the skirt's line to the fairing or the corner: level along the side, then along the skirt's slanting cheek
      const xs = [CAB, 8.5, l.aprons ? 8.92 : 9.54];
      if (l.line !== l.skirt) surfaceDecal(m, l.line, on, [e * 0.3, 0, s], xs.slice(1).map((x, i): Ring => [[xs[i]!, LINE[0]], [x, LINE[0]], [x, LINE[1]], [xs[i]!, LINE[1]]]), 0.006);
      // the stripe's slanted end just ahead of the joint
      if (l.front === "stripe") surfaceDecal(m, l.upper, on, [0, 0, s], [[[CAB, STRIPE[0] - 0.002], [7.43, STRIPE[0] - 0.002], [7.5, STRIPE[1] + 0.002], [CAB, STRIPE[1] + 0.002]]], 0.004);
    }
  });
  // the joint at the waist, which paint hides only where it changes there
  if (l.lower === l.upper) m.scope("waist joint", () => {
    const u = [0, ...[0, 15, 30, 45, 60, 75, 90].map((a) => 0.327 + 1.195 * Math.sin((a * Math.PI) / 180))], us = [...u.slice(1).map((v) => -v).reverse(), ...u];
    for (let i = 1; i < us.length; i++) {
      const a = us[i - 1]!, b = us[i]!, k = (lat: number, y: number): Vec3 => [e * ((Math.abs(lat) > 1.52 ? CAB : skin.x(lat, y)) + 0.006), y, -e * lat * 1.004];
      const y0 = WAIST - 0.006, y1 = WAIST + 0.006;
      m.facets("seamRed", [k(a, y0), k(b, y0), k(b, y1), k(a, y0), k(b, y1), k(a, y1)], [e, 0, -e * (a + b)]);
    }
  });
  m.scope("lower lamps", () => {
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left" : "right", () => {
        // a bullet laid along the locomotive, its tail sinking into the egg
        const { y, r } = LAMP, z = -e * s, front = 9.575;
        const st: Array<[number, number, number]> = [[9.13, 1.18, 0.03], [9.21, 1.1, 0.085], [9.34, 0.99, 0.112], [front - 0.035, LAMP.z, r]];
        for (let i = 1; i < st.length; i++) { const a = st[i - 1]!, b = st[i]!; m.scope("housing", () => loft(l.lower, ngon(8, a[2], 0, z * a[1], y), a[0], ngon(8, b[2], 0, z * b[1], y), b[0])); }
        m.scope("rim", () => { loft("chrome", ngon(12, r + 0.004, 0, z * LAMP.z, y), front - 0.035, ngon(12, r - 0.004, 0, z * LAMP.z, y), front, true); });
        m.scope("seal", () => disc("dark", front + 0.003, z * LAMP.z, y, r * 0.85, 10));
        m.scope("lens", () => disc("lampHead", front + 0.006, z * LAMP.z, y, r * 0.74, 10));
      });
  });
  m.scope("top lamp", () => {
    const y = 2.65, x = 9.7;
    loft(l.front === "panel" ? "panel" : l.upper, ngon(12, 0.135, 0, 0, y), 9.5, ngon(12, 0.115, 0, 0, y), x - 0.03);
    loft("chrome", ngon(12, 0.118, 0, 0, y), x - 0.03, ngon(12, 0.108, 0, 0, y), x, true);
    disc("dark", x + 0.003, 0, y, 0.092, 10);
    disc("lampHead", x + 0.006, 0, y, 0.08, 10);
  });
  m.scope("emblem", () => emblem(m, at, ahead, l.frontEmblem, breaks, 0.016));
  m.scope("number plate", () => {
    const h = 0.125, w = wordWidth(l.number, h, INK), y = 1.612;
    surfacePanel(m, "plateRim", at, ahead, rect(-0.36, 1.498, 0.36, 1.726), -0.01, 0.014, breaks);
    surfaceDecal(m, "plate", at, ahead, cutU(rect(-0.345, 1.513, 0.345, 1.711) as Pt[], breaks), 0.018);
    surfaceDecal(m, "white", at, ahead, triples(letters(l.number, -w / 2, y - h / 2, h, false, INK)), 0.024);
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      rod("dark", [s * 0.455, 2.7, -0.01], [s * 0.455, 2.7, 0.07], 0.035, 6);
      rod("dark", [s * 0.455, 2.7, 0.06], [s * 0.645, 3.02, 0.035], 0.015);
      rod("dark", [s * 0.5, 2.925, 0.03], [s * 0.79, 3.115, 0.03], 0.014);
    }
  });
  m.scope("handrail and socket", () => {
    const p: Vec3[] = [[-0.76, 2.4, -0.01], [-0.76, 2.4, 0.06], [-0.72, 2.53, 0.07], [-0.57, 2.6, 0.06], [-0.57, 2.6, -0.01]];
    for (let i = 1; i < p.length; i++) rod(l.front === "panel" ? "rail" : l.upper, p[i - 1]!, p[i]!, 0.017);
    surfacePanel(m, l.front === "panel" ? "panel" : l.upper, at, ahead, rect(-0.275, 2.61, -0.2, 2.7), -0.01, 0.05);
  });
  m.scope("gutters", () => {
    // the black strip over the cab side window, its ends turned down
    for (const s of [-1, 1]) {
      const p: Pt[] = [[7.58, 3.44], [7.66, 3.535], [7.85, 3.562], [8.12, 3.566], [8.38, 3.56], [8.6, 3.535], [8.74, 3.42]];
      const g = (q: Pt): Vec3 => [e * q[0], q[1], s * (skin.lat(q[0], q[1]) + 0.02)];
      for (let i = 1; i < p.length; i++) m.rod("dark", g(p[i - 1]!), g(p[i]!), 0.015, 3, i === 1 || i === p.length - 1);
    }
  });
}

// --- the sides ------------------------------------------------------------------------

const halfAt = (y: number): number => lerpTable(SECTION, y);
/** The body's joints, |x|: a pair of dark lines each. */
const JOINTS = [3.3, 3.35, 7.27, 7.355];

/** The machine room from cab to cab: bands of paint along the section, the roof over them, the floor. */
function shell(m: MeshBuilder, l: Br103Look): void {
  const band = (y: number): string => (y < LINE[0] ? l.skirt : y < LINE[1] ? l.line : y < WAIST ? l.lower : l.upper);
  const ys = [...SECTION.map((p) => p[0]), LINE[0]].sort((a, b) => a - b);
  for (const s of [-1, 1]) for (let i = 1; i < ys.length; i++) {
    const a = ys[i - 1]!, b = ys[i]!, za = s * halfAt(a), zb = s * halfAt(b);
    m.facets(band((a + b) / 2), [[-CAB, a, za], [CAB, a, za], [CAB, b, zb], [-CAB, a, za], [CAB, b, zb], [-CAB, b, zb]], [0, Math.abs(za - zb) / (b - a), s]);
  }
  const t = halfAt(CROWN), f = halfAt(FOOT);
  m.facets(l.upper, [[-CAB, CROWN, -t], [CAB, CROWN, -t], [CAB, CROWN, t], [-CAB, CROWN, -t], [CAB, CROWN, t], [-CAB, CROWN, t]], [0, 1, 0]);
  m.facets("dark", [[-CAB, FOOT, -f], [CAB, FOOT, -f], [CAB, FOOT, f], [-CAB, FOOT, -f], [CAB, FOOT, f], [-CAB, FOOT, f]], [0, -1, 0]);
}

function wall(m: MeshBuilder, l: Br103Look, s: number): void {
  const at: Place = (x, y, d) => [x, y, s * (halfAt(y) + d)], n: Vec3 = [0, 0, s];
  /** Read from outside: u to the reader's right. */
  const read: Place = (u, y, d) => at(s * u, y, d);
  const seam = l.upper === "beige" ? "seam" : "seamRed";
  BAYS.forEach(([a, b], i) => LOUVRE_ROWS.forEach(([y0, y1], j) => m.scope(`louvre ${i + 1} ${j ? "upper" : "lower"}`, () => {
    m.scope("edge", () => surfaceDecal(m, "dark", at, n, [rect(a, y0, b, y1)], 0.006));
    m.scope("frame", () => surfaceDecal(m, "louvreFrame", at, n, [rect(a + 0.018, y0 + 0.018, b - 0.018, y1 - 0.018)], 0.012));
    m.scope("field", () => surfaceDecal(m, "mesh", at, n, [rect(a + 0.05, y0 + 0.05, b - 0.05, y1 - 0.05)], 0.02));
    const k = 21, p = (b - a - 0.1) / k;
    m.scope("slats", () => surfaceDecal(m, "slat", at, n, Array.from({ length: k }, (_, q): Ring => rect(a + 0.05 + p * (q + 0.2), y0 + 0.05, a + 0.05 + p * (q + 0.8), y1 - 0.05)), 0.025));
  })));
  m.scope("joints", () => {
    // from the waist up and over the roof's edge
    const ys = SECTION.map((p) => p[0]).filter((y) => y >= WAIST);
    for (const e of [-1, 1]) for (const x of JOINTS) for (let i = 1; i < ys.length; i++) {
      const y0 = ys[i - 1]!, y1 = ys[i]!, up = (halfAt(y0) - halfAt(y1)) / (y1 - y0), q = 1 / Math.hypot(1, up);
      surfaceDecal(m, "dark", (u, v, d) => [u, v + d * up * q, s * (halfAt(v) + d * q)], [0, up, s], [rect(e * x - 0.008, y0, e * x + 0.008, y1)], 0.004);
    }
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front door" : "rear door", () => {
      const q = (r: readonly Pt[]): Ring => r.map(([x, y]): [number, number] => [e * x, y]);
      const box = (x0: number, y0: number, x1: number, y1: number): Ring => q([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
      m.scope("door", () => {
        const p: Pt[] = [[6.33, 1.89], [6.87, 1.89], [6.87, 3.38], [6.82, 3.45], [6.62, 3.45], [6.56, 3.4], [6.33, 2.835]], w = 0.007;
        p.forEach((a, i) => {
          const b = p[(i + 1) % p.length]!, k = w / Math.hypot(b[0] - a[0], b[1] - a[1]), dx = -(b[1] - a[1]) * k, dy = (b[0] - a[0]) * k;
          // an upright line bends with the wall at the waist's and the window's level
          const ys = [a[1], ...[2.14, 2.86].filter((y) => y > Math.min(a[1], b[1]) && y < Math.max(a[1], b[1])), b[1]];
          if (a[1] > b[1] && ys.length > 3) ys.splice(1, 2, 2.86, 2.14);
          const on = (y: number, k2: number): Pt => { const t = a[1] === b[1] ? (k2 < 0 ? 0 : 1) : (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, y]; };
          for (let j = 1; j < ys.length; j++) { const u = on(ys[j - 1]!, -1), v = on(ys[j]!, 1); surfaceDecal(m, seam, at, n, [q([[u[0] + dx, u[1] + dy], [u[0] - dx, u[1] - dy], [v[0] - dx, v[1] - dy], [v[0] + dx, v[1] + dy]])], 0.004 + (i % 2) * 0.002); }
        });
        // the handle in its half round recess at the front edge
        const half: Pt[] = Array.from({ length: 9 }, (_, i): Pt => [6.855 - 0.17 * Math.sin((i * Math.PI) / 8), 2.65 + 0.19 * Math.cos((i * Math.PI) / 8)]);
        surfaceDecal(m, "recess", at, n, [q(half)], 0.007);
        m.rod("chrome", at(e * 6.72, 2.63, 0.02), at(e * 6.85, 2.65, 0.02), 0.014, 4);
      });
      m.scope("handrails", () => {
        for (const x of [6.22, 7.0]) {
          surfaceDecal(m, "recess", at, n, [box(x - 0.06, 1.87, x + 0.06, 2.14), box(x - 0.06, 2.14, x + 0.06, 2.8)], 0.005);
          m.rod("rail", at(e * x, 1.9, 0.012), at(e * x, 2.77, 0.012), 0.016, 4);
        }
        for (const x of [6.22, 6.94]) {
          m.rod("rail", at(e * x, 1.28, 0.013), at(e * x, 1.76, 0.013), 0.014, 4);
        }
      });
      m.scope("steps", () => {
        for (const [y0, y1] of [[1.41, 1.55], [0.97, 1.105]] as Pt[]) {
          surfaceDecal(m, y0 > 1.2 ? l.lower : l.skirt, at, n, [roundRect(6.33 * e - (e < 0 ? 0.54 : 0), 6.33 * e + (e > 0 ? 0.54 : 0), y0 - 0.01, y1 + 0.01, 0.07, 2)], 0.004);
          surfaceDecal(m, "dark", at, n, [roundRect(e * 6.6 - 0.25, e * 6.6 + 0.25, y0 + 0.008, y1 - 0.008, 0.055, 2)], 0.008);
        }
      });
      m.scope("gutter", () => {
        const p: Pt[] = [[6.1, 3.4], [6.16, 3.49], [6.3, 3.53], [6.98, 3.53], [7.1, 3.46]];
        for (let i = 1; i < p.length; i++) m.rod("dark", at(e * p[i - 1]![0], p[i - 1]![1], 0.01), at(e * p[i]![0], p[i]![1], 0.01), 0.013, 4);
      });
      m.scope("cab digit", () => {
        const text = e > 0 ? "1" : "2", h = 0.13, w = wordWidth(text, h, INK);
        surfaceDecal(m, l.upper === "beige" ? "dark" : "white", read, n, triples(letters(text, s * e * 7.15 - w / 2, 1.89, h, false, INK)), 0.004);
      });
    });
  m.scope("emblem", () => emblem(m, read, n, l.sideEmblem, [], 0.01));
  m.scope("number", () => {
    const h = 0.1, w = wordWidth(l.number, h, INK);
    surfaceDecal(m, "white", read, n, triples(letters(l.number, -w / 2, 0.97, h, false, INK)), 0.005);
  });
  if (l.lower === l.upper) m.scope("waist joint", () => surfaceDecal(m, seam, at, n, [rect(-CAB, WAIST - 0.006, CAB, WAIST + 0.006)], 0.003));
  m.scope("small lettering", () => {
    const u = [5.62, 5.72, 5.8];
    surfaceDecal(m, "white", read, n, [...[1.26, 1.33, 1.4, 1.47, 1.54, 1.61].flatMap((y) => [rect(u[0]!, y, u[0]! + 0.05, y + 0.03), rect(u[2]!, y, u[2]! + 0.1, y + 0.03)]), rect(5.05, 1.0, 5.4, 1.02), rect(5.05, 1.05, 5.3, 1.07), rect(-3.6, 1.0, -3.1, 1.025), rect(2.2, 1.01, 2.7, 1.03), rect(2.9, 0.99, 3.25, 1.06)], 0.004);
  });
}

export function br103Body(m: MeshBuilder, l: Br103Look): void {
  const shared: NoseScan = { memo: new Map(), scanCols: new Map() };
  m.scope("shell", () => shell(m, l));
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => drawFace(m, e, l, shared));
  m.scope("sides", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => wall(m, l, s)); });
}
