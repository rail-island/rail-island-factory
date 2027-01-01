// The SS8's body (cnSs8.ts): a faceted shell, not a lofted box. Measured through cameras solved together
// for the five photographs in assets/cr-ss8/ (SS8 0077, 0191, 0228, 0001, 0156; most residuals below 3 px),
// scaled to the 17.516 m over the couplers; the 16.3 m body is the length over the skirts. Half the
// locomotive, metres from its middle:
//
// - the face: a sharp crease at 2.12 m stands 8.435 m out; above it the screens' plane leans back 24 degrees to
//   7.69 m at the roof's edge (3.8 m), below it the lamps' plane is undercut to 8.25 m at the blue paint's
//   edge (1.47 m), from where the skirt stands nearly upright to 0.635 m. Slightly bowed in plan, the corners tight;
// - the plough comes forward again under it, its corners drawn in to 1.19 m from the middle, 0.15 m over the rail;
// - the skirt's foot rises from 7.40 m (0.635 m) to 6.00 m (1.08 m) and runs level from there;
// - the side wall ends at 3.50 m; a light blue slope, then a dark slope (3.68 - 3.94 m) lead up to the roof;
// - a drip ledge stands 0.05 m out over the cab door and window, both its ends turned down.
//
// Everything is drawn once, at the +x end or on the +z side, and turned about the vertical axis for the other.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, type Place } from "./czElectricKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** The running number: the unit of photo-ss8-0228-guangzhou-east-20100725.jpg. */
export const SS8_NUMBER = "SS8 0228";
/** Half the length over the coupler faces. */
export const SS8_HALF = 17.516 / 2;
/** Half the body's width. */
export const W = 1.5;

// heights
export const FOOT = 0.635;
export const SILL = 1.08;
export const BLUE = 1.47;
export const NAVY: readonly [number, number] = [1.735, 1.863];
export const CREAM = 2.035;
export const CREASE = 2.12;
export const CAB_BLUE = 2.43;
export const WALL = 3.5;
/** The roof's edge beside the dark slopes, and its crown. */
export const EDGE = 3.935;
export const CROWN = 3.985;
/** Where the dark roof slopes end and the cab's roof begins. */
export const CAB_X = 5.95;

/** The face's centre line, [y, x]. */
export const FACE: ReadonlyArray<readonly [number, number]> = [[FOOT, 8.205], [BLUE, 8.25], [CREASE, 8.435], [WALL, 7.815], [3.66, 7.744], [3.78, 7.69], [3.83, 7.62]];
/** How far the face falls back at z: flat across each windscreen, a tight round at the corner. */
const BOW: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.17, 0], [1.21, 0.062], [1.4, 0.09], [1.465, 0.118], [W, 0.165]];
const COLS = [0, 0.17, 1.21, 1.4, 1.465, W];
/** Half the width of the front's outline over the wall's top: the shoulder rounding in to the roof. */
const TOP_HW: ReadonlyArray<readonly [number, number]> = [[WALL, W], [3.66, 1.42], [3.78, 1.3], [3.83, 1.24]];

export const faceX = (y: number): number => lerpTable(FACE, y);
const bow = (z: number): number => lerpTable(BOW, Math.abs(z));
/** The front end of the side wall at height y. */
export const wallEnd = (y: number): number => faceX(y) - bow(W);

// --- paint on plane fields ------------------------------------------------------------------

interface Field { mat: string; poly: Ring }

const area = (p: Ring): number => p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]!; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** The part of a convex ring left of the line a -> b (`keep` 1) or right of it (-1). */
function halfOf(p: Ring, a: readonly [number, number], b: readonly [number, number], keep: number): Ring {
  const d = (q: readonly [number, number]): number => keep * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]));
  const out: Ring = [];
  for (let i = 0; i < p.length; i++) {
    const s = p[i]!, t = p[(i + 1) % p.length]!;
    const ds = d(s), dt = d(t);
    if (ds >= 0) out.push(s);
    if ((ds > 0 && dt < 0) || (ds < 0 && dt > 0)) {
      const k = ds / (ds - dt);
      out.push([s[0] + (t[0] - s[0]) * k, s[1] + (t[1] - s[1]) * k]);
    }
  }
  return out;
}

/** Counter-clockwise. */
const ccw = (p: Ring): Ring => (area(p) < 0 ? [...p].reverse() : p);

/** The overlap of two convex rings. */
function overlap(p: Ring, q: Ring): Ring {
  const by = ccw(q);
  let out = ccw(p);
  for (let i = 0; i < by.length && out.length >= 3; i++) out = halfOf(out, by[i]!, by[(i + 1) % by.length]!, 1);
  return out;
}

/** Cuts a convex cell into its paint: the fields in order, a later one over an earlier; no two pieces overlap. */
function painted(cell: Ring, base: string, fields: readonly Field[]): Field[] {
  let pieces: Field[] = [{ mat: base, poly: ccw(cell) }];
  for (const f of fields) {
    const by = ccw(f.poly);
    const next: Field[] = [];
    for (const piece of pieces) {
      if (Math.abs(area(overlap(piece.poly, by))) < 1e-6) { next.push(piece); continue; }
      let inside = piece.poly;
      for (let i = 0; i < by.length; i++) {
        const a = by[i]!, b = by[(i + 1) % by.length]!;
        const off = halfOf(inside, a, b, -1);
        if (off.length >= 3 && Math.abs(area(off)) > 1e-6) next.push({ mat: piece.mat, poly: off });
        inside = halfOf(inside, a, b, 1);
      }
      if (inside.length >= 3 && Math.abs(area(inside)) > 1e-6) next.push({ mat: f.mat, poly: inside });
    }
    pieces = next;
  }
  return pieces;
}

function paint(m: MeshBuilder, cell: Ring, base: string, fields: readonly Field[], at: (u: number, v: number) => Vec3, n: Vec3): void {
  for (const f of painted(cell, base, fields)) fan(m, f.mat, f.poly.map(([u, v]) => at(u, v)), n);
}

function fan(m: MeshBuilder, mat: string, p: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, pts, n);
}

/** The band of triangles between two polylines running the same way along z. */
function zip(m: MeshBuilder, mat: string, a: readonly Vec3[], b: readonly Vec3[], n: Vec3): void {
  let i = 0, j = 0;
  const pts: Vec3[] = [];
  while (i + 1 < a.length || j + 1 < b.length) {
    if (j + 1 >= b.length || (i + 1 < a.length && a[i + 1]![2] <= b[j + 1]![2])) { pts.push(a[i]!, a[i + 1]!, b[j]!); i++; }
    else { pts.push(a[i]!, b[j + 1]!, b[j]!); j++; }
  }
  m.facets(mat, pts, n);
}

/** Draws `fn` at the +x end (or on the +z side) and again turned to the other. */
function both(m: MeshBuilder, names: readonly [string, string], fn: (s: number) => void): void {
  m.scope(names[0], () => fn(1));
  m.scope(names[1], () => m.turned(0, () => fn(-1)));
}

// --- the surfaces ----------------------------------------------------------------------------

/** A point of the face at z, height y, `d` off it along its normal. */
const onFace: Place = (z, y, d) => {
  const e = 0.01, yy = y >= CREASE ? Math.max(y, CREASE + e) : Math.min(y, CREASE - e);
  const k = (faceX(yy + e / 2) - faceX(yy - e / 2)) / e; // dx/dy
  const l = Math.hypot(1, k);
  return [faceX(y) - bow(z) + d / l, y - (d * k) / l, z];
};
const SCREEN_N: Vec3 = [1, 0.45, 0];
const LAMP_N: Vec3 = [1, -0.28, 0];
const AHEAD: Vec3 = [1, 0, 0];
/** A point of the +z side wall. */
const onWall: Place = (x, y, d) => [x, y, W + d];
const OUT: Vec3 = [0, 0, 1];

/** A flat ring between two outlines of equal length, from d0 to d1 off the surface: its face, its outer walls, with `lip` its inner ones. */
function ringOn(m: MeshBuilder, mat: string, at: Place, n: Vec3, outer: Ring, inner: Ring, d0: number, d1: number, walls = true, lip = false): void {
  const k = outer.length;
  const face: Vec3[] = [];
  const cu = outer.reduce((t, p) => t + p[0], 0) / k, cv = outer.reduce((t, p) => t + p[1], 0) / k;
  const mid = at(cu, cv, 0);
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k;
    const a = at(outer[i]![0], outer[i]![1], d1), b = at(outer[j]![0], outer[j]![1], d1), c = at(inner[j]![0], inner[j]![1], d1), d = at(inner[i]![0], inner[i]![1], d1);
    face.push(a, b, c, a, c, d);
    if (!walls) continue;
    const a0 = at(outer[i]![0], outer[i]![1], d0), b0 = at(outer[j]![0], outer[j]![1], d0);
    const away: Vec3 = [(a[0] + b[0]) / 2 - mid[0], (a[1] + b[1]) / 2 - mid[1], (a[2] + b[2]) / 2 - mid[2]];
    m.facets(mat, [a, b, b0, a, b0, a0], away);
    if (!lip) continue;
    const c0 = at(inner[j]![0], inner[j]![1], d0), e0 = at(inner[i]![0], inner[i]![1], d0);
    m.facets(mat, [d, c, c0, d, c0, e0], [-away[0], -away[1], -away[2]]);
  }
  m.facets(mat, face, n);
}

/** A flat convex outline `d` off a surface. */
function patch(m: MeshBuilder, mat: string, at: Place, n: Vec3, poly: Ring, d: number): void {
  fan(m, mat, poly.map(([u, v]) => at(u, v, d)), n);
}

/** A disc standing off a surface from d0 to d1. */
function boss(m: MeshBuilder, mat: string, at: Place, n: Vec3, u: number, v: number, r: number, d0: number, d1: number, sides = 10): void {
  const q = ngon(sides, r, Math.PI / sides, u, v);
  ringOn(m, mat, at, n, q, q.map((): [number, number] => [u, v]), d0, d1);
}

/** A bent rod through `pts`. */
export function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 6): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n, i === 1 || i === pts.length - 1);
}

const inset = (p: Ring, by: number): Ring => {
  const q = ccw(p);
  const out = q.map((_, i): [number, number] => {
    const a = q[(i + q.length - 1) % q.length]!, b = q[i]!, c = q[(i + 1) % q.length]!;
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lb = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const na = [-(b[1] - a[1]) / la, (b[0] - a[0]) / la] as const, nb = [-(c[1] - b[1]) / lb, (c[0] - b[0]) / lb] as const;
    const k = by / (1 + na[0] * nb[0] + na[1] * nb[1]);
    return [b[0] + (na[0] + nb[0]) * k, b[1] + (na[1] + nb[1]) * k];
  });
  return out;
};

/** A framed pane: a pale rim standing off the skin, a dark seal inside it, the glass. */
function pane(m: MeshBuilder, at: Place, n: Vec3, outline: Ring, rim: number, seal: number): void {
  const o = ccw(outline);
  m.scope("rim", () => ringOn(m, "rim", at, n, o, inset(o, rim), -0.01, 0.016, true, true));
  m.scope("seal", () => ringOn(m, "rubber", at, n, inset(o, rim), inset(o, rim + seal), 0, 0.01, false));
  m.scope("pane", () => patch(m, "glass", at, n, inset(o, rim + seal), 0.01));
}

// --- the shell -------------------------------------------------------------------------------

/** The front's outline at height y from -z to +z. */
function faceRow(y: number): Vec3[] {
  const hw = lerpTable([[0, W], ...TOP_HW], y);
  const zs = COLS.map((z, i) => (y <= WALL ? z : i < 2 ? z : hw - (i === 2 ? 0.2 : W - z)));
  const half = zs.map((z, i): Vec3 => [faceX(y) - bow(COLS[i]!), y, z]);
  return [...half.slice(1).reverse().map(([x, yy, z]): Vec3 => [x, yy, -z]), ...half];
}

/** The chevron: the cream on both sides of the crease, and the navy stripe's ends beside the lamps. */
function faceFields(): Field[] {
  const out: Field[] = [
    { mat: "lightBlue", poly: rect(-W, BLUE, W, CREASE) },
    { mat: "cream", poly: rect(-W, CREAM, W, CREASE) },
    { mat: "cream", poly: [[-0.352, 1.68], [0.352, 1.68], [1.35, CREAM], [-1.35, CREAM]] },
    { mat: "cream", poly: [[-0.352, 1.68], [-0.281, BLUE], [0.281, BLUE], [0.352, 1.68]] },
  ];
  for (const s of [-1, 1]) {
    out.push({ mat: "navy", poly: rect(Math.min(s * 1.24, s * W), NAVY[0], Math.max(s * 1.24, s * W), NAVY[1]) });
    out.push({ mat: "cream", poly: [[s * W, CREASE], [s * W, CAB_BLUE], [s * 1.4, CAB_BLUE], [s * 0.43, CREASE]] });
  }
  return out;
}

function front(m: MeshBuilder): void {
  const fields = faceFields();
  const at = (z: number, y: number): Vec3 => [faceX(y) - bow(z), y, z];
  const zs = [...COLS.slice(1).reverse().map((z) => -z), ...COLS];
  for (const [name, y0, y1, base] of [["skirt", FOOT, BLUE, "royal"], ["lamp plane", BLUE, CREASE, "lightBlue"], ["screen plane", CREASE, WALL, "lightBlue"]] as const)
    m.scope(name, () => {
      for (let i = 1; i < zs.length; i++) paint(m, rect(zs[i - 1]!, y0, zs[i]!, y1), base, base === "royal" ? [] : fields, at, AHEAD);
    });
  m.scope("brow", () => {
    const ys = [WALL, 3.66, 3.78, 3.83];
    for (let i = 1; i < ys.length; i++) {
      const [lo, hi] = [faceRow(ys[i - 1]!), faceRow(ys[i]!)];
      for (let k = 1; k < lo.length; k++) m.facets("lightBlue", [lo[k - 1]!, lo[k]!, hi[k]!, lo[k - 1]!, hi[k]!, hi[k - 1]!], AHEAD);
    }
  });
}

const LOUVRES: readonly [number, number] = [-5.27, 5.27];

function sideFields(): Field[] {
  const out: Field[] = [
    { mat: "lightBlue", poly: rect(-9, BLUE, 9, CREAM) },
    { mat: "navy", poly: rect(-9, NAVY[0], 9, NAVY[1]) },
    // the light blue edge round the steel blue field, its ends slanting
    { mat: "lightBlue", poly: [[-5.95, CREAM], [5.95, CREAM], [5.47, 3.065], [-5.47, 3.065]] },
    { mat: "panel", poly: [[-5.87, CREAM], [5.87, CREAM], [5.405, 2.95], [-5.405, 2.95]] },
  ];
  // the cab's light blue: its rear edge runs slanting over the door
  for (const e of [-1, 1]) out.push({ mat: "lightBlue", poly: [[e * 6.65, CAB_BLUE], [e * 9, CAB_BLUE], [e * 9, WALL], [e * 6.17, WALL]] });
  return out;
}

function wall(m: MeshBuilder): void {
  const fields = sideFields();
  const at = (x: number, y: number): Vec3 => [x, y, W];
  paint(m, rect(-6, SILL, 6, BLUE), "royal", [], at, OUT);
  paint(m, rect(-6, BLUE, 6, WALL), "cream", fields, at, OUT);
  for (const e of [-1, 1]) {
    const q = (...p: Ring): Ring => p.map(([x, y]) => [e * x, y]);
    paint(m, q([6, SILL], [7.4, FOOT], [wallEnd(FOOT), FOOT], [wallEnd(BLUE), BLUE], [6, BLUE]), "royal", [], at, OUT);
    paint(m, q([6, BLUE], [wallEnd(BLUE), BLUE], [wallEnd(CREASE), CREASE], [wallEnd(WALL), WALL], [6, WALL]), "cream", fields, at, OUT);
  }
}

/** The slopes over one side wall: light blue, then the three dark roof panels, and the cab's shoulders. */
function slopes(m: MeshBuilder): void {
  const n: Vec3 = [0, 0.5, 1];
  const quad = (mat: string, x0: number, x1: number, a: readonly [number, number], b: readonly [number, number], off = 0): void => {
    const p: Vec3[] = [[x0, a[1] + off * 0.5, a[0] + off], [x1, a[1] + off * 0.5, a[0] + off], [x1, b[1] + off * 0.5, b[0] + off], [x0, b[1] + off * 0.5, b[0] + off]];
    fan(m, mat, p, n);
  };
  const A = [W, WALL] as const, B = [1.405, 3.68] as const, C = [1.24, EDGE] as const;
  m.scope("light blue slope", () => quad("lightBlue", -CAB_X, CAB_X, A, B));
  m.scope("roof panels", () => {
    quad("roofPanel", -CAB_X, CAB_X, B, C);
    // the seams between the panels and round them
    for (const x of [-CAB_X + 0.012, -1.42, 1.42, CAB_X - 0.012]) quad("rubber", x - 0.012, x + 0.012, B, C, 0.004);
    const low = [1.397, 3.692] as const;
    quad("rubber", -CAB_X + 0.03, CAB_X - 0.03, B, low, 0.006);
  });
  m.scope("cab shoulders", () => {
    for (const e of [-1, 1]) {
      const f = [WALL, 3.66, 3.78, 3.83].map((y): Vec3 => [e * wallEnd(y), y, lerpTable(TOP_HW, y)]);
      const r = [A, B, C].map(([z, y]): Vec3 => [e * CAB_X, y, z]);
      m.facets("lightBlue", [r[0]!, f[0]!, f[1]!, r[0]!, f[1]!, r[1]!, r[1]!, f[1]!, f[2]!, r[1]!, f[2]!, r[2]!, r[2]!, f[2]!, f[3]!], n);
    }
  });
}

function roofDeck(m: MeshBuilder): void {
  const row = (x: number): Vec3[] => [[x, EDGE, -1.24], [x, CROWN, -0.6], [x, CROWN, 0.6], [x, EDGE, 1.24]];
  const up: Vec3 = [0, 1, 0];
  m.scope("deck", () => zip(m, "roof", row(-CAB_X), row(CAB_X), up));
  both(m, ["front cab roof", "rear cab roof"], () => {
    const edge = faceRow(3.83);
    zip(m, "roof", row(CAB_X), edge, up);
  });
  // the covers' joints across the deck
  m.scope("joints", () => {
    for (const x of [-1.42, 1.42]) {
      const a = row(x - 0.03), b = row(x + 0.03);
      const rise = (p: Vec3): Vec3 => [p[0], p[1] + 0.012, p[2]];
      zip(m, "roofPanel", a.map(rise), b.map(rise), up);
      for (const [p, sgn] of [[a, -1], [b, 1]] as const) for (let i = 1; i < p.length; i++) m.facets("roofPanel", [p[i - 1]!, p[i]!, rise(p[i]!), p[i - 1]!, rise(p[i]!), rise(p[i - 1]!)], [sgn, 0, 0]);
    }
  });
}

/** The plough's front at height y, z: it leans forward to its foot, bowed in plan. */
const PLOUGH_TOP = FOOT + 0.002, PLOUGH_FOOT = 0.15;
const PLOUGH_BOW: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.6, 0.03], [1.19, 0.11], [1.42, 0.165]];
const onPlough: Place = (z, y, d) => [8.13 + (0.16 * (PLOUGH_TOP - y)) / (PLOUGH_TOP - PLOUGH_FOOT) - lerpTable(PLOUGH_BOW, Math.abs(z)) + d, y, z];

function underside(m: MeshBuilder): void {
  const inner = 1.42, floor = 1.3, back = 6.72;
  const under: Vec3 = [0, -1, 0];
  const slopeY = (x: number): number => (x <= 6 ? SILL : SILL - ((x - 6) / 1.4) * (SILL - FOOT));
  m.scope("floor", () => {
    fan(m, "underframe", [[-back, floor, -inner], [back, floor, -inner], [back, floor, inner], [-back, floor, inner]], under);
    for (const s of [-1, 1]) {
      // the sill's foot and its inner face
      for (const [x0, x1] of [[-back, -6], [-6, 6], [6, back]] as const) {
        const [y0, y1] = [slopeY(Math.abs(x0)), slopeY(Math.abs(x1))];
        fan(m, "royal", [[x0, y0, s * W], [x1, y1, s * W], [x1, y1, s * inner], [x0, y0, s * inner]], under);
        fan(m, "underframe", [[x0, y0, s * inner], [x1, y1, s * inner], [x1, floor, s * inner], [x0, floor, s * inner]], [0, 0, -s]);
      }
    }
  });
  both(m, ["front plough", "rear plough"], () => {
    fan(m, "underframe", [[back, slopeY(back), -inner], [back, slopeY(back), inner], [back, floor, inner], [back, floor, -inner]], [-1, 0, 0]);
    fan(m, "underframe", [[back, slopeY(back), -W], [back, slopeY(back), W], [7.4, FOOT, W], [7.4, FOOT, -W]], under);
    zip(m, "royal", [[7.4, FOOT, -W], [7.4, FOOT, W]], faceRow(FOOT), under);
    // the plough: stripes in a field that arches from corner to corner, the sides drawn back to the skirt's foot
    const arch: Ring = [[-1.19, PLOUGH_FOOT], [1.19, PLOUGH_FOOT], [0.76, 0.43], [0.38, 0.59], [-0.38, 0.59], [-0.76, 0.43]];
    const fields: Field[] = [{ mat: "stripeWhite", poly: arch }];
    for (const s of [-1, 1])
      for (let k = 0; k < 5; k++) {
        // every stripe's foot lies further out than its head
        const z0 = 0.005 + k * 0.235, lean = 0.22;
        const q = overlap([[s * (z0 + lean), PLOUGH_FOOT], [s * (z0 + lean + 0.115), PLOUGH_FOOT], [s * (z0 + 0.115), 0.59], [s * z0, 0.59]], arch);
        if (q.length >= 3) fields.push({ mat: "red", poly: q });
      }
    const cols = [-1.42, -1.19, -0.6, 0, 0.6, 1.19, 1.42];
    const cell = (i: number): Ring => {
      const [a, b] = [cols[i - 1]!, cols[i]!];
      if (i === 1) return [[-1.19, PLOUGH_FOOT], [-1.19, PLOUGH_TOP], [-1.42, PLOUGH_TOP]];
      if (i === cols.length - 1) return [[1.19, PLOUGH_FOOT], [1.42, PLOUGH_TOP], [1.19, PLOUGH_TOP]];
      return rect(a, PLOUGH_FOOT, b, PLOUGH_TOP);
    };
    m.scope("blade", () => { for (let i = 1; i < cols.length; i++) paint(m, cell(i), "royal", fields, (z, y) => onPlough(z, y, 0), AHEAD); });
    const k = (s: number): Vec3 => [7.42, PLOUGH_TOP, s * 1.47];
    const t = (s: number): Vec3 => onPlough(s * 1.42, PLOUGH_TOP, 0), b = (s: number): Vec3 => onPlough(s * 1.19, PLOUGH_FOOT, 0);
    m.scope("flanks", () => { for (const s of [-1, 1]) m.facets("royal", [k(s), t(s), b(s)], [0, 0, s]); });
    // closed behind, from the skirt's foot down to the blade's
    m.scope("back", () => zip(m, "underframe", [k(-1), k(1)], [-1.19, -0.6, 0, 0.6, 1.19].map((z): Vec3 => onPlough(z, PLOUGH_FOOT, 0)), [-1, -0.5, 0]));
    // the step let into each flank
    m.scope("steps", () => {
      for (const s of [-1, 1]) {
        const [p, q, r] = [k(s), t(s), b(s)];
        const at: Place = (x, y, d) => {
          const v = (PLOUGH_TOP - y) / (PLOUGH_TOP - PLOUGH_FOOT);
          const u = (x - p[0] - v * (r[0] - p[0])) / (q[0] - p[0]);
          return [x, y, p[2] + u * (q[2] - p[2]) + v * (r[2] - p[2]) + s * d];
        };
        patch(m, "rubber", at, [0, 0, s], rect(7.7, 0.49, 7.93, 0.61), 0.004);
        const z = at(7.81, 0.49, 0)[2];
        block(m, "gearPale", 7.7, 7.93, 0.475, 0.492, Math.min(z - s * 0.05, z + s * 0.03), Math.max(z - s * 0.05, z + s * 0.03));
      }
    });
  });
}

// --- the cab front's fittings -------------------------------------------------------------------

/** "SS8 0228" the class's way: the 8 a small index. Centred at (u, v); `flip` reads toward -u. */
function number(m: MeshBuilder, mat: string, at: Place, n: Vec3, u: number, v: number, h: number, w: number, flip: boolean, d: number): void {
  const gap = w * 0.17, small = h * 0.55, sw = w * 0.62;
  const [series, index, serial] = [SS8_NUMBER.slice(0, 2), SS8_NUMBER.slice(2, 3), SS8_NUMBER.slice(4)];
  const a = strokeWidth(series, w, gap), b = strokeWidth(index, sw, 0), e = strokeWidth(serial, w, gap);
  const all = a + b + e + gap * 2.6;
  const f = flip ? -1 : 1;
  const parts: Array<readonly [string, number, number, number]> = [[series, 0, h, w], [index, a + gap * 1.1, small, sw], [serial, a + b + gap * 2.6, h, w]];
  for (const [text, u0, hh, ww] of parts) {
    const pts = strokeText(text, 0, v - h / 2, hh, ww, gap, false, hh * 0.17);
    m.facets(mat, pts.map(([p, q]) => at(u + f * (u0 - all / 2 + p), q, d)), n);
  }
}

/** The railway's emblem: a wheel open at its foot round a rail's section. */
function emblem(m: MeshBuilder): void {
  const cy = 1.882, r = 0.165, t = 0.032;
  const pts: Vec3[] = [];
  const P = (rr: number, a: number): Vec3 => onFace(rr * Math.cos(a), cy + rr * Math.sin(a), 0.006);
  const [a0, a1, n] = [-0.27 * Math.PI, 1.27 * Math.PI, 14];
  for (let i = 0; i < n; i++) {
    const [p, q] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n];
    pts.push(P(r, p), P(r, q), P(r - t, q), P(r, p), P(r - t, q), P(r - t, p));
  }
  for (const q of [
    rect(-0.022, cy + r - 0.004, 0.022, cy + r + 0.014), // the knob
    [[-0.052, 1.905], [0.052, 1.905], [0.052, 1.94], [0.034, 1.955], [-0.034, 1.955], [-0.052, 1.94]] as Ring, // the rail's head
    rect(-0.016, 1.76, 0.016, 1.905), // its web
    [[-0.13, 1.705], [0.13, 1.705], [0.125, 1.727], [0.016, 1.76], [-0.016, 1.76], [-0.125, 1.727]] as Ring, // its foot
  ]) for (let i = 1; i + 1 < q.length; i++) for (const c of [q[0]!, q[i]!, q[i + 1]!]) pts.push(onFace(c[0], c[1], 0.006));
  m.facets("red", pts, LAMP_N);
}

function frontFittings(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right windscreen" : "left windscreen", () => {
      const q = ccw([[s * 0.18, 2.667], [s * 1.19, 2.667], [s * 1.19, 3.39], [s * 0.18, 3.39]]);
      pane(m, onFace, SCREEN_N, q, 0.05, 0.022);
      m.scope("wiper", () => {
        const a = onFace(s * 0.66, 3.47, 0.045), b = onFace(s * 0.44, 3.17, 0.05);
        boss(m, "rubber", onFace, SCREEN_N, s * 0.66, 3.47, 0.03, -0.01, 0.05, 6);
        m.rod("rubber", a, b, 0.012, 4);
        m.rod("rubber", onFace(s * 0.54, 3.33, 0.034), onFace(s * 0.33, 2.86, 0.034), 0.009, 4);
      });
    });
  m.scope("headlight pod", () => {
    // a light blue drum on the roof's edge, tapering back into the cab's roof
    const y = 3.765;
    m.sweep("lightBlue", "x", ngon(14, 0.2, 0, 0, 3.8), 7.28, ngon(14, 0.235, 0, 0, y), 7.62, false);
    const o = ngon(14, 0.235, 0, 0, y), i = ngon(14, 0.195, 0, 0, y);
    m.sweep("lightBlue", "x", o, 7.62, o, 7.82, false);
    const at: Place = (z, yy, d) => [7.82 + d, yy, z];
    ringOn(m, "lightBlue", at, AHEAD, o, i, 0, 0, false);
    ringOn(m, "rubber", at, AHEAD, i, ngon(14, 0.17, 0, 0, y), 0, 0, false);
    patch(m, "podLens", at, AHEAD, ngon(14, 0.17, 0, 0, y), 0);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right lamps" : "left lamps", () => {
      // the flap's seam, then the sunk housing with the headlight outboard and the red lamp inboard
      const seam = roundRect(s > 0 ? 0.7 : -1.24, s > 0 ? 1.24 : -0.7, 1.64, 1.965, 0.05, 1);
      ringOn(m, "louvre", onFace, LAMP_N, seam, inset(seam, 0.012), 0, 0.004, false);
      const box = roundRect(s > 0 ? 0.755 : -1.19, s > 0 ? 1.19 : -0.755, 1.697, 1.914, 0.02, 1);
      ringOn(m, "rubber", onFace, LAMP_N, box, inset(box, 0.018), -0.005, 0.014, true, true);
      patch(m, "housing", onFace, LAMP_N, inset(box, 0.018), 0.006);
      boss(m, "lampHead", onFace, LAMP_N, s * 1.088, 1.806, 0.085, 0, 0.018, 10);
      boss(m, "lampRed", onFace, LAMP_N, s * 0.868, 1.806, 0.072, 0, 0.018, 10);
    });
  m.scope("shunting lamp", () => {
    const [x, y, z] = onFace(1.1, 1.575, 0);
    block(m, "steel", x - 0.03, x + 0.07, y - 0.045, y + 0.045, z - 0.06, z + 0.06);
  });
  m.scope("emblem", () => emblem(m));
  m.scope("number", () => number(m, "stripeWhite", onFace, AHEAD, 0, 1.34, 0.155, 0.104, true, 0.006));
  m.scope("drawgear", () => drawgear(m));
}

/** What the skirt carries round the coupler: its shelf, hoses and cocks, the supply sockets, the uncoupling rod. */
function drawgear(m: MeshBuilder): void {
  const f = faceX(0.9);
  m.scope("coupler", () => {
    const y = 0.82, h = SS8_HALF;
    block(m, "rubber", f - 0.05, f + 0.02, 0.655, 0.945, -0.22, 0.22);
    block(m, "coupler", f, h - 0.3, y - 0.09, y + 0.09, -0.1, 0.1);
    // the head: a cast block, its guard arm one side, the knuckle the other
    const ring = (w: number, t: number): Ring => [[-w, y - t + 0.05], [-w + 0.05, y - t], [w - 0.05, y - t], [w, y - t + 0.05], [w, y + t - 0.05], [w - 0.05, y + t], [-w + 0.05, y + t], [-w, y + t - 0.05]];
    m.sweep("coupler", "x", ring(0.14, 0.12), h - 0.36, ring(0.2, 0.17), h - 0.24);
    m.sweep("coupler", "x", ring(0.2, 0.17), h - 0.24, ring(0.2, 0.17), h - 0.14);
    block(m, "coupler", h - 0.145, h - 0.02, y - 0.15, y + 0.15, 0.1, 0.19);
    block(m, "coupler", h - 0.145, h, y - 0.13, y + 0.13, -0.19, -0.04);
    m.rod("coupler", [h - 0.16, y + 0.1, 0.02], [h - 0.16, y + 0.24, 0.02], 0.03, 6);
  });
  m.scope("shelf", () => block(m, "royal", f - 0.05, f + 0.2, 0.95, 1.08, -0.4, 0.4));
  for (const s of [-1, 1]) {
    const side = s > 0 ? "right" : "left";
    m.scope(`${side} hose`, () => {
      const at = (d: number, y: number, z: number): Vec3 => [f + d, y, s * z];
      m.rod("cock", at(-0.03, 0.98, 0.44), at(0.13, 0.96, 0.44), 0.03, 6);
      m.rod("red", at(0.1, 0.99, 0.44), at(0.11, 1.0, 0.58), 0.014, 4);
      pipe(m, "hose", [at(0.12, 0.96, 0.44), at(0.18, 0.8, 0.45), at(0.19, 0.6, 0.42), at(0.16, 0.44, 0.34), at(0.13, 0.36, 0.22)], 0.025, 5);
    });
    m.scope(`${side} supply socket`, () => {
      boss(m, "red", onFace, AHEAD, s * 0.84, 0.915, 0.085, -0.02, 0.1, 10);
      const at = (y: number, z: number, d = 0.1): Vec3 => onFace(s * z, y, d);
      pipe(m, "stripeWhite", [at(0.9, 0.74, 0.02), at(0.9, 0.74), at(0.72, 0.74), at(0.72, 0.94), at(0.9, 0.94), at(0.9, 0.94, 0.02)], 0.008, 4);
    });
    m.scope(`${side} stud`, () => boss(m, "royal", onFace, AHEAD, s * 0.87, 1.35, 0.045, -0.01, 0.08, 8));
  }
  m.scope("uncoupling rod", () => {
    const at = (y: number, z: number, d: number): Vec3 => [f + d, y, z];
    pipe(m, "steel", [at(0.5, 1.02, 0.07), at(0.69, 1.02, 0.07), at(0.73, 0.55, 0.07), at(0.7, 0.14, 0.1)], 0.011, 4);
    m.rod("red", at(0.34, 1.0, 0.09), at(0.51, 1.02, 0.07), 0.016, 4);
  });
}

// --- the sides -----------------------------------------------------------------------------------

/** The cab side window, its front edge raked with the face: front half. */
const SIDE_PANE: Ring = [[6.83, 2.575], [7.98, 2.575], [7.625, 3.365], [6.83, 3.365]];
export const OVALS = [-4.73, -2.64, -0.55, 0.537, 2.64, 4.74] as const;

/** The drip ledge over the cab's door and window: [x, its lip's height]. */
export const LEDGE: ReadonlyArray<readonly [number, number]> = [[5.93, 3.345], [5.97, 3.42], [6.06, 3.445], [7.52, 3.45], [7.6, 3.425], [7.66, 3.345]];
export const LEDGE_OUT = 0.05;

function ledge(m: MeshBuilder, e: number): void {
  // in section a wedge: its top falls outward, its underside is dark
  const sec = LEDGE.map(([x, y]): [Vec3, Vec3, Vec3, Vec3] => [[e * x, y + 0.045, W - 0.005], [e * x, y + 0.012, W + LEDGE_OUT], [e * x, y - 0.012, W + LEDGE_OUT], [e * x, y - 0.012, W - 0.005]]);
  const top: Vec3[] = [], lip: Vec3[] = [], under: Vec3[] = [];
  const quad = (out: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3) => out.push(a, b, c, a, c, d);
  for (let i = 1; i < sec.length; i++) {
    const [p, q] = [sec[i - 1]!, sec[i]!];
    quad(top, p[0], q[0], q[1], p[1]);
    quad(lip, p[1], q[1], q[2], p[2]);
    // both ends' turned-down tips have no underside of their own worth drawing from below
    quad(under, p[2], q[2], q[3], p[3]);
  }
  m.facets("lightBlue", top, [0, 1, 0.6]);
  m.facets("lightBlue", lip, OUT);
  m.facets("shade", under, [0, -1, 0]);
  for (const [k, d] of [[0, -1], [sec.length - 1, 1]] as const) fan(m, "lightBlue", sec[k]!, [e * d, 0, 0]);
}

function cabSide(m: MeshBuilder, e: number, sd: number): void {
  const q = (p: Ring): Ring => p.map(([x, y]) => [e * x, y]);
  m.scope("window", () => {
    pane(m, onWall, OUT, q(SIDE_PANE), 0.045, 0.018);
    // the sliding pane's bar, parallel to the raked front edge
    patch(m, "rim", onWall, OUT, ccw(q([[7.46, 2.64], [7.5, 2.64], [7.2, 3.3], [7.16, 3.3]])), 0.014);
  });
  m.scope("drip ledge", () => ledge(m, e));
  m.scope("door", () => {
    const o = roundRect(Math.min(e * 6.13, e * 6.655), Math.max(e * 6.13, e * 6.655), 1.68, 3.4, 0.09, 2);
    ringOn(m, "rubber", onWall, OUT, o, inset(o, 0.018), 0, 0.004, false);
    const [a, b] = [Math.min(e * 6.2, e * 6.6), Math.max(e * 6.2, e * 6.6)];
    block(m, "steel", a, b, 1.655, 1.68, W - 0.01, W + 0.03);
    block(m, "steel", e * 6.56 - 0.05, e * 6.56 + 0.05, 2.62, 2.645, W - 0.01, W + 0.03);
  });
  m.scope("handrails", () => {
    for (const x of [6.72, 5.985]) {
      m.rod("steel", [e * x, 1.41, W + 0.03], [e * x, 2.9, W + 0.03], 0.016, 5, false);
      for (const y of [1.41, 2.9]) m.rod("steel", [e * x, y, W - 0.01], [e * x, y, W + 0.045], 0.032, 5);
    }
    pipe(m, "royal", [[e * 7.885, 1.51, W - 0.01], [e * 7.885, 1.53, W + 0.034], [e * 7.885, 1.97, W + 0.034], [e * 7.885, 1.99, W - 0.01]], 0.014, 5);
  });
  m.scope("number", () => number(m, "red", onWall, OUT, e * 7.38, 2.235, 0.165, 0.132, false, 0.005));
  m.scope("markings", () => {
    // the end's numeral (I behind, II ahead) and the red flash of the overhead line's warning
    for (const u of e * sd > 0 ? [-0.03, 0.03] : [0]) patch(m, "red", onWall, OUT, rect(e * 7.37 + u - 0.009, 1.9, e * 7.37 + u + 0.009, 2.0), 0.005);
    const [x, y] = [e * 7.37, 1.6];
    patch(m, "red", onWall, OUT, ccw([[x - 0.035, y + 0.075], [x - 0.01, y + 0.075], [x + 0.005, y + 0.005], [x - 0.02, y - 0.005]]), 0.005);
    patch(m, "red", onWall, OUT, ccw([[x - 0.005, y + 0.03], [x + 0.04, y + 0.02], [x + 0.025, y - 0.085]]), 0.0065);
  });
  m.scope("foothold", () => {
    const o = roundRect(Math.min(e * 6.17, e * 6.6), Math.max(e * 6.17, e * 6.6), 1.235, 1.365, 0.06, 2);
    patch(m, "rubber", onWall, OUT, o, 0.004);
  });
  m.scope("filler", () => boss(m, "royal", onWall, OUT, e * 7.725, 1.35, 0.082, 0, 0.04, 10));
}

/** The depot's four characters, as strokes in a unit square each. */
const DEPOT: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [[0.5, 1, 0.55, 0.88], [0.15, 0.85, 0.95, 0.85], [0.18, 0.85, 0.05, 0]],
  [[0.25, 1, 0.05, 0.7], [0.15, 0.8, 0.45, 0.8], [0.08, 0.55, 0.45, 0.55], [0.26, 0.8, 0.26, 0.05], [0.26, 0.05, 0.45, 0.2], [0.55, 0.75, 0.95, 0.75], [0.5, 0.45, 1, 0.45], [0.75, 1, 0.72, 0.4], [0.72, 0.4, 0.5, 0], [0.75, 0.4, 1, 0]],
  [[0.5, 1, 0.55, 0.88], [0.15, 0.85, 0.95, 0.85], [0.18, 0.85, 0.05, 0]],
  [[0.4, 1, 0.15, 0.85], [0.15, 0.85, 0.15, 0], [0.15, 0.62, 0.45, 0.62], [0.15, 0.4, 0.45, 0.4], [0.02, 0.15, 0.48, 0.25], [0.6, 0.95, 0.58, 0.55], [0.6, 0.95, 0.85, 0.95], [0.85, 0.95, 0.88, 0.58], [0.55, 0.42, 0.92, 0.42], [0.92, 0.42, 0.52, 0], [0.6, 0.35, 1, 0]],
];

function machineRoom(m: MeshBuilder): void {
  const [y0, y1] = [2.04, 2.95], out = 0.045;
  m.scope("louvres", () => {
    const o = rect(LOUVRES[0], y0, LOUVRES[1], y1), i = rect(LOUVRES[0] + 0.05, y0 + 0.04, LOUVRES[1] - 0.05, y1 - 0.04);
    m.scope("casing", () => ringOn(m, "panel", onWall, OUT, o, i, -0.01, out, true, true));
    // upright fins side by side, each a ridge, under the casing's edge
    m.scope("fins", () => {
      const [a, b] = [i[0]![0] - 0.01, i[1]![0] + 0.01], n = 84, p = (b - a) / n;
      const [v0, v1] = [y0 + 0.03, y1 - 0.03];
      const lit: Vec3[] = [], dim: Vec3[] = [];
      for (let k = 0; k < n; k++) {
        const [x, t, z] = [a + k * p, a + (k + 0.5) * p, a + (k + 1) * p];
        const q = (list: Vec3[], u0: number, d0: number, u1: number, d1: number) => list.push(onWall(u0, v0, d0), onWall(u1, v0, d1), onWall(u1, v1, d1), onWall(u0, v0, d0), onWall(u1, v1, d1), onWall(u0, v1, d0));
        q(dim, x, 0.006, t, 0.034);
        q(lit, t, 0.034, z, 0.006);
      }
      m.facets("fin", dim, OUT);
      m.facets("finDark", lit, OUT);
    });
  });
  m.scope("oval windows", () => {
    for (const [k, x] of OVALS.entries())
      m.scope(`window ${k + 1}`, () => {
        const o = roundRect(x - 0.315, x + 0.315, 3.12, 3.35, 0.108, 2);
        ringOn(m, "ovalRim", onWall, OUT, o, inset(o, 0.02), 0, 0.007, false);
        patch(m, "glass", onWall, OUT, inset(o, 0.02), 0.007);
      });
  });
  m.scope("markings", () => {
    const h = 0.135, pts: Vec3[] = [];
    DEPOT.forEach((strokes, k) => {
      const u = -0.92 + k * 0.245;
      for (const [x0, v0, x1, v1] of strokes) {
        const [ax, ay, bx, by] = [u + x0 * h, 1.54 + v0 * h, u + x1 * h, 1.54 + v1 * h];
        const l = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / l) * 0.005, ny = ((bx - ax) / l) * 0.005;
        pts.push(onWall(ax + nx, ay + ny, 0.005), onWall(ax - nx, ay - ny, 0.005), onWall(bx - nx, by - ny, 0.005), onWall(ax + nx, ay + ny, 0.005), onWall(bx - nx, by - ny, 0.005), onWall(bx + nx, by + ny, 0.005));
      }
    });
    m.facets("red", pts, OUT);
    const plate = rect(-0.75, 1.1, -0.25, 1.275);
    ringOn(m, "stripeWhite", onWall, OUT, plate, inset(plate, 0.014), 0, 0.008);
    patch(m, "red", onWall, OUT, inset(plate, 0.014), 0.008);
  });
}

export function body(m: MeshBuilder): void {
  m.scope("body", () => {
    both(m, ["front face", "rear face"], () => front(m));
    both(m, ["right wall", "left wall"], () => { wall(m); slopes(m); });
    m.scope("roof", () => roofDeck(m));
    m.scope("underside", () => underside(m));
  });
  m.scope("ends", () => both(m, ["front end", "rear end"], () => frontFittings(m)));
  m.scope("sides", () => both(m, ["right side", "left side"], (sd) => {
    m.scope("front cab", () => cabSide(m, 1, sd));
    m.scope("rear cab", () => cabSide(m, -1, sd));
    m.scope("machine room", () => machineRoom(m));
  }));
}
