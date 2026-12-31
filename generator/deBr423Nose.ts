// The cab front of the DB class 423: a nearly flat face leaning back about 22 degrees between two red
// corner pillars that stand ahead of the windscreen, the grey mask with the screen sunk into it, the big
// oval lamps lying round the corners, the light band and the dark foot, the coupler's open recess.
// Measured with one set of cameras solved on five photographs together - 423 408, 440, 174 and 256 from
// the left, 423 449 from the right (assets/db-423/SOURCES.md; median error under 1 px): the mask's edges,
// the screen's corners and the lamps agree between them to about 3 cm.
//
// Heights above the rail, d metres behind the tip (the bumper at the recess's head), z across. Every
// height v has a plan curve; the paint lies on a flat chart (u, v), u the way from the centre line along
// that curve, and is cut into the skin (atWestbahnKissPaint.ts), never laid on it.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { areaOf, between, curve, cutCell, fit, line, oval, type Field } from "./atWestbahnKissPaint.ts";

type At = (d: number) => number;

/** The body's section: half width, belly, shoulder, crown, the dark foot's bottom and top. */
export const BODY = { W: 1.51, Y: 1.211, S: 3.25, C: 3.79, B: 0.715, A: 0.946, lean: 0.958 } as const;
/** The roof over the shoulder, [z, y]: the red flank curving in to the edge of the flat grey top. */
export const ROOF: readonly Pt[] = [[1.42, 3.33], [1.36, 3.43], [1.26, 3.525], [1.14, 3.605], [1.02, 3.665], [0.98, 3.7], [0.5, 3.765]];
/** The light line under the roof's edge. */
export const LINE_Y: Pt = [3.125, BODY.S];
/** The nose's join with the coach body, just ahead of the cab door. */
export const JOIN = 1.45;
/** The coupler's head reaches this far ahead of the tip. */
export const REACH = 0.2;
/** The unit of the photograph at Gross Karben. */
export const NUMBER = "423 449-8";

/** The centre line, [v, d]: upright under the mask, a ledge under the screen, the screen, the cab roof. */
const CENTRE: readonly Pt[] = [
  [BODY.B, 0.05], [0.946, 0.02], [1.341, 0], [1.6, 0.012], [1.718, 0.03], [1.8, 0.045], [2.016, 0.13], [2.226, 0.195],
  [2.5, 0.29], [2.75, 0.385], [3.0, 0.49], [3.25, 0.605], [3.578, 0.76], [3.665, 0.825], [3.7, 0.87], [3.765, 1.02], [BODY.C, 1.2],
];
/** The screen's edge across (it lies flat between), and the pillars' inner edge, [v, z] and [v, d]: ahead of the screen beside it. */
const SCREEN_Z: readonly Pt[] = [[BODY.B, 0.6], [1.6, 0.68], [1.8, 0.76], [2.016, 0.81], [2.226, 0.85], [3.578, 1.035], [3.665, 0.94], [BODY.C, 0.3]];
const EDGE_Z: readonly Pt[] = [[BODY.B, 0.8], [1.341, 0.83], [1.718, 0.885], [1.9, 0.9], [2.226, 0.935], [2.739, 0.985], [3.221, 1.025], [3.578, 1.06], [3.665, 0.97], [BODY.C, 0.4]];
const EDGE_D: readonly Pt[] = [[BODY.B, 0.055], [0.946, 0.025], [1.341, 0.005], [1.718, 0.025], [2.016, 0.055], [2.226, 0.08], [2.739, 0.24], [3.221, 0.47], [3.578, 0.725], [3.665, 0.835]];
/** The corner behind that edge: [share of its depth, share of the way out to the full half width], and its depth by height. */
const CORNER: readonly Pt[] = [[0.02, 0.1], [0.08, 0.29], [0.17, 0.5], [0.31, 0.8], [0.47, 0.935], [0.72, 0.985]];
const DEPTH: readonly Pt[] = [[BODY.B, 1.15], [1.6, 1.15], [2.2, 0.95], [2.7, 0.72], [3.0, 0.55], [3.25, 0.45], [3.578, 0.4], [BODY.C, 0.35]];

/** The half width at the join by height: the body's own section. */
export const HALF: readonly Pt[] = [[BODY.B, BODY.W * 0.985], [BODY.A, BODY.W], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...ROOF.map(([z, y]): Pt => [y, z]), [BODY.C, 0.01]];

/** The plan curve at height v: [z, d] from the centre line to the join, always the same number of points. */
function planAt(v: number): Pt[] {
  const d0 = edgeAt(CENTRE, v), hw = edgeAt(HALF, v);
  if (v > 3.7) {
    // the cab roof's flat top, straight across
    return [0, 0.3, 0.6, 0.7, 0.8, 0.86, 0.92, 0.96, 1, 1].map((q, i): Pt => [q * hw, i === 9 ? JOIN : d0 + 0.02 * Math.max(0, i - 2)]);
  }
  const ze = Math.min(edgeAt(EDGE_Z, v), hw - 0.03), de = v > 3.665 ? d0 + 0.01 : edgeAt(EDGE_D, v), zs = Math.min(edgeAt(SCREEN_Z, v), ze - 0.02), run = Math.min(edgeAt(DEPTH, v), JOIN - de - 0.05);
  return [[0, d0], [zs, d0], [ze, de], ...CORNER.map(([k, q]): Pt => [ze + (hw - ze) * q, de + k * run]), [hw, JOIN]];
}

/** A point of the nose at chart place (u, v): [d, y, z >= 0]. */
export function nosePoint(u: number, v: number): Vec3 {
  const p = planAt(v);
  let way = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const l = Math.hypot(p[i + 1]![0] - p[i]![0], p[i + 1]![1] - p[i]![1]);
    if (u <= way + l || i + 2 === p.length) {
      const t = (u - way) / Math.max(1e-9, l);
      return [p[i]![1] + (p[i + 1]![1] - p[i]![1]) * t, v, p[i]![0] + (p[i + 1]![0] - p[i]![0]) * t];
    }
    way += l;
  }
  return [JOIN, v, edgeAt(HALF, v)];
}
/** The way along the plan curve at v to its point i. */
function wayOf(v: number, i: number): number {
  const p = planAt(v);
  let way = 0;
  for (let k = 0; k < i; k++) way += Math.hypot(p[k + 1]![0] - p[k]![0], p[k + 1]![1] - p[k]![1]);
  return way;
}
/** The chart place of the point z across at height y (on the front). */
export function ofFront(z: number, y: number): Pt {
  const p = planAt(y);
  let way = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b] = [p[i]!, p[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (z <= b[0] && b[0] > a[0]) return [way + (Math.max(0, z - a[0]) / (b[0] - a[0])) * l, y];
    way += l;
  }
  return [way, y];
}
/** The chart place of the point d behind the tip at height y (on the sides, outside the pillar's edge). */
export function ofSide(d: number, y: number): Pt {
  const p = planAt(y);
  let way = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b] = [p[i]!, p[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (i >= 2 && d <= b[1]) return [way + (Math.max(0, d - a[1]) / Math.max(1e-9, b[1] - a[1])) * l, y];
    way += l;
  }
  return [way + (d - JOIN), y];
}
const fronts = (pts: readonly Pt[]): Pt[] => pts.map(([z, y]) => ofFront(z, y));
const sides = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]) => ofSide(d, y));

// ---------------------------------------------------------------------------
// the paint, [z, y] on the front (ofFront) and [d, y] on the sides (ofSide)

/** The coupler's recess: half width and head. */
export const RECESS = { z: 0.745, y: 1.341 } as const;
/** The grey mask's edge down to its rounded foot. */
const MASK: readonly Pt[] = [[0.76, 1.718], [0.835, 1.732], [0.876, 1.775], [0.893, 1.86], [0.935, 2.226], [0.985, 2.739], [1.025, 3.221], [1.06, 3.578], [0.985, 3.655]];
/** The joint of the front's moulding over the side, [d, y]: upright by the lamps, sweeping back under the roof. */
const SEAM: readonly Pt[] = [[0.6, BODY.B], [0.6, 1.6], [0.62, 1.97], [0.71, 2.35], [0.87, 2.76], [1.03, 3.03], [1.17, 3.18], [1.31, 3.27], [JOIN + 0.03, 3.31]];
/** The oval lamp: its inner and outer end round the corner, the middle's height, half its height. */
const LAMP = { in: 0.94, out: 1.405, y: 1.612, h: 0.168 } as const;

function fieldsOf(): Field[] {
  const f: Field[] = [];
  const add = (mat: string, parts: Pt[][]): void => { f.push({ mat, parts }); };
  /** Between two heights, half widths z0 at the foot and z1 at the head. */
  const trapeze = (z0: number, z1: number, y0: number, y1: number): Pt[][] => between(fronts([[0, y0], [z0, y0]]), fronts([[0, y1], [z1, y1]]));
  // the open recess
  add("", trapeze(RECESS.z, RECESS.z, BODY.B - 0.01, RECESS.y));
  // the lamp: under one clear oval the headlight outside, the tail light inside, in a black ring with a light rim
  const [a, b] = [ofFront(LAMP.in, LAMP.y)[0], ofFront(LAMP.out, LAMP.y)[0]], mid: Pt = [(a + b) / 2, LAMP.y], hw = (b - a) / 2;
  add("lampHead", [oval([mid[0] + hw * 0.36, LAMP.y], 0.086, 0.086, 12)]);
  add("reflector", [oval([mid[0] + hw * 0.36, LAMP.y], 0.108, 0.108, 14)]);
  add("lampTail", [oval([mid[0] - hw * 0.36, LAMP.y], 0.075, 0.075, 12)]);
  add("lampClear", [oval(mid, hw - 0.028, LAMP.h - 0.028, 22)]);
  add("ringBlack", [oval(mid, hw, LAMP.h, 22)]);
  add("ringLight", [oval(mid, hw + 0.016, LAMP.h + 0.016, 22)]);
  // the screen in its black frame, the display behind its head
  add("displayG", trapeze(0.965, 0.99, 3.335, 3.54));
  add("screenGlass", trapeze(0.82, 0.955, 2.262, 3.31));
  add("frameBlack", trapeze(0.85, 1.035, 2.226, 3.578));
  // the joint
  add("seam", [...line(sides(curve(SEAM, 2)), 0.024)]);
  const mask = [...fronts(curve(MASK, 2)), ofFront(0.975, 3.68), [wayOf(3.7, 9), 3.7], [wayOf(BODY.C, 9), BODY.C]] as Pt[];
  add("cabMask", [...between(mask, mask.map((p): Pt => [0, p[1]])), [[0, 3.7], [3, 3.7], [3, BODY.C], [0, BODY.C]]]);
  // behind the joint: the light line, the hatch by the foot
  add("lightG", [sides([[1.13, LINE_Y[0]], [JOIN + 0.03, LINE_Y[0]], [JOIN + 0.03, LINE_Y[1]], [1.26, LINE_Y[1]], [1.19, 3.2]])]);
  add("hatchG", [sides([[0.88, 1.075], [1.1, 1.075], [1.1, 1.24], [0.88, 1.24]])]);
  add("seam", [sides([[0.865, 1.06], [1.115, 1.06], [1.115, 1.255], [0.865, 1.255]])]);
  const low = [wayOf(BODY.B, 9), wayOf(BODY.A, 9), wayOf(BODY.Y, 9)].map((w) => w + 0.1);
  add("dark", [[[0, BODY.B], [low[0]!, BODY.B], [low[1]!, BODY.A], [0, BODY.A]]]);
  add("lightG", [[[0, BODY.A], [low[1]!, BODY.A], [low[2]!, BODY.Y], [0, BODY.Y]]]);
  return f;
}

const ROWS: readonly number[] = [BODY.B, BODY.A, BODY.Y, RECESS.y, 1.612, 1.718, 1.8, 1.9, 2.016, 2.226, 2.5, 2.75, 3.0, BODY.S, 3.33, 3.43, 3.525, 3.578, 3.605, 3.665, 3.7, 3.765, BODY.C];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];

/** The skin: every grid triangle cut by the paint. */
function skin(m: MeshBuilder, X: At): void {
  const fields = fit(fieldsOf()), found = new Map<string, Vec3[]>();
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j < 9; j++) {
    const v0 = ROWS[i]!, v1 = ROWS[i + 1]!;
    const a: Pt = [wayOf(v0, j), v0], b: Pt = [wayOf(v0, j + 1), v0], c: Pt = [wayOf(v1, j + 1), v1], d: Pt = [wayOf(v1, j), v1];
    for (const t of [[a, b, c], [a, c, d]] as Pt[][]) {
      const area = areaOf(t);
      if (area < 1e-7) continue;
      const P = t.map((q) => nosePoint(q[0], q[1]));
      // a chart place in this triangle, on its flat facet
      const at = (q: Pt): Vec3 => {
        const k1 = areaOf([t[0]!, q, t[2]!]) / area, k2 = areaOf([t[0]!, t[1]!, q]) / area, k0 = 1 - k1 - k2;
        return [P[0]![0] * k0 + P[1]![0] * k1 + P[2]![0] * k2, P[0]![1] * k0 + P[1]![1] * k1 + P[2]![1] * k2, P[0]![2] * k0 + P[1]![2] * k1 + P[2]![2] * k2];
      };
      cutCell(t, fields, "red", (mat, poly) => {
        if (mat === "") return;
        const list = found.get(mat) ?? [];
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
        found.set(mat, list);
      });
    }
  }
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const place = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]];
      const a = place(list[i]!), b = place(list[i + 1]!), c = place(list[i + 2]!), n = cross(sub(b, a), sub(c, a));
      const k = n[0] * ((a[0] + b[0] + c[0]) / 3 - X(3)) + n[1] * ((a[1] + b[1] + c[1]) / 3 - 1.6) + (n[2] * (a[2] + b[2] + c[2])) / 3 < 0 ? -1 : 1;
      m.facets(mat, [a, b, c], [n[0] * k, n[1] * k, n[2] * k]);
    }
  });
}

/** A point `proud` ahead of and off the skin at height y, r across to the right as one faces the train. */
function facing(X: At, r: number, y: number, proud: number): Vec3 {
  const e = Math.sign(X(0) - X(1)), q = ofFront(Math.abs(r), y), p = nosePoint(q[0], q[1]);
  const h = 0.03, p2 = nosePoint(q[0], Math.min(BODY.C, y + h)), p1 = nosePoint(q[0], y - h), up = Math.atan2(p2[0] - p1[0], 2 * h);
  return [X(p[0] - proud * Math.cos(up)), y + proud * Math.sin(up), (r < 0 ? 1 : -1) * e * p[2]];
}
/** The same off the side at d on side s. */
function beside(X: At, d: number, y: number, s: number, proud: number): Vec3 {
  const p = ofSide(d, y), a = nosePoint(p[0] - 0.02, y), b = nosePoint(p[0] + 0.02, y), l = Math.hypot(b[0] - a[0], b[2] - a[2]), q = nosePoint(p[0], y);
  return [X(q[0] - ((b[2] - a[2]) / l) * proud), y, s * (q[2] + ((b[0] - a[0]) / l) * proud)];
}

const quad = (l: number, r: number, y0: number, y1: number): Pt[] => [[l, y0], [r, y0], [r, y1], [l, y0], [r, y1], [l, y1]];
const frame = (l: number, r: number, y0: number, y1: number, w: number): Pt[] => [...quad(l, r, y0, y0 + w), ...quad(l, r, y1 - w, y1), ...quad(l, l + w, y0 + w, y1 - w), ...quad(r - w, r, y0 + w, y1 - w)];
/** The DB emblem's bars in a box one high and 1.4 wide round the origin: white ground, red frame and letters. */
export const DB_WHITE: readonly Pt[] = quad(-0.7, 0.7, -0.5, 0.5);
export const DB_RED: readonly Pt[] = [...frame(-0.65, 0.65, -0.45, 0.45, 0.07), ...strokeText("DB", -0.5, -0.27, 0.54, 0.47, 0.06, false, 0.125)];

function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const face = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([r, y]) => facing(X, r, y, proud)), [e, 0.4, 0]);
  m.scope("emblem", () => {
    const put = (t: readonly Pt[], k: number): Pt[] => t.map(([u, v]): Pt => [u * k, 1.532 + v * k]);
    face("mark", put(DB_WHITE, 0.3), 0.007);
    face("red", put(DB_RED, 0.29), 0.013);
  });
  m.scope("number", () => face("mark", strokeText(NUMBER, -0.7, 1.885, 0.088, 0.049, 0.012, false, 0.014), 0.006));
  m.scope("display text", () => {
    face("displayLit", strokeText("S6", -0.72, 3.385, 0.11, 0.075, 0.018, false, 0.016), 0.008);
    face("displayLit", strokeText("Frankfurt Sud", -0.36, 3.385, 0.11, 0.07, 0.016, false, 0.016), 0.008);
    // the dots of the u
    for (const r of [0.612, 0.645]) face("displayLit", quad(r, r + 0.016, 3.475, 3.49), 0.008);
  });
  m.scope("wiper", () => {
    m.rod("wiper", facing(X, 0.03, 2.13, -0.02), facing(X, 0.03, 2.13, 0.07), 0.045, 8);
    m.rod("wiper", facing(X, 0.03, 2.13, 0.06), facing(X, 0.42, 2.64, 0.05), 0.022, 5);
    m.rod("wiper", facing(X, 0.07, 2.13, 0.05), facing(X, 0.44, 2.6, 0.045), 0.014, 4);
    m.rod("wiper", facing(X, 0.2, 2.33, 0.025), facing(X, 0.74, 2.96, 0.025), 0.02, 4);
    m.rod("wiper", facing(X, -0.12, 2.11, 0.03), facing(X, -0.24, 2.27, 0.03), 0.01, 4);
  });
  // the grey cap over the display, its raked front holding the third headlight between the two handles' slots
  m.scope("cab cap", () => {
    const sec = (z: number, y: number, k: number): Pt[] => [[-z, 3.6], [z, 3.6], [z, y - k * 0.075], [z * 0.55, y - k * 0.02], [0, y], [-z * 0.55, y - k * 0.02], [-z, y - k * 0.075]];
    const rows: ReadonlyArray<readonly [number, Pt[]]> = [[0.8, sec(0.95, 3.69, 0.3)], [0.9, sec(0.95, 3.84, 1)], [1.3, sec(0.95, 3.845, 1)], [1.75, sec(0.93, 3.775, 1)]];
    for (let i = 0; i < 3; i++) {
      const [d0, a] = rows[i]!, [d1, b] = rows[i + 1]!;
      if (X(d0) < X(d1)) m.sweep("cabMask", "x", a, X(d0), b, X(d1)); else m.sweep("cabMask", "x", b, X(d1), a, X(d0));
    }
    for (const s of [1, -1]) block(m, "seam", Math.min(X(0.803), X(0.88)), Math.max(X(0.803), X(0.88)), 3.69, 3.708, ...side(s, 0.74, 0.88));
  });
  m.scope("roof lamp", () => {
    const y = 3.73, put = (mat: string, r: number, d0: number, d1: number): void => { const q = ngon(14, r, 0, 0, y); m.sweep(mat, "x", q, Math.min(X(d0), X(d1)), q, Math.max(X(d0), X(d1))); };
    put("ringBlack", 0.118, 0.792, 1.1);
    put("reflector", 0.098, 0.78, 0.8);
    put("lampHead", 0.08, 0.772, 0.785);
  });
  // the transport association's mark on the light band behind the foot's corner
  for (const s of [1, -1]) m.scope("association mark", () => {
    const right = s * e > 0;
    const at = (u: number, v: number, proud: number): Vec3 => beside(X, right ? 0.5 - u * 0.86 : 0.13 + u * 0.86, v, s, proud);
    const lay = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([u, v]) => at(u, v, proud)), [e * 0.5, 0, s]);
    lay("blue", strokeText("RMV", 0.02, 1.04, 0.09, 0.075, 0.012, false, 0.018), 0.005);
    lay("blue", [[0.29, 1.04], [0.4, 1.04], [0.345, 1.13]], 0.005);
  });
}

/** The coupler's recess behind the opening, dark, open below, its walls closing the skin's edge. */
function recess(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), back = 1.05, z = RECESS.z, y0 = BODY.B, y1 = RECESS.y;
  const front = (y: number): number => { const q = ofFront(z, y); return nosePoint(q[0], q[1])[0]; };
  m.scope("recess", () => {
    const rows: readonly number[] = [y0, BODY.A, BODY.Y, y1];
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
      const a = rows[i]!, b = rows[i + 1]!, p = (d: number, y: number): Vec3 => [X(d), y, s * z], da = front(a), db = front(b);
      m.facets("recessG", [p(da, a), p(back, a), p(back, b), p(da, a), p(back, b), p(db, b)], [0, 0, -s]);
    }
    const d1 = Math.min(edgeAt(CENTRE, y1), front(y1)), t = (d: number, s: number): Vec3 => [X(d), y1, s * z], w = (y: number, s: number): Vec3 => [X(back), y, s * z];
    m.facets("recessG", [t(d1, -1), t(d1, 1), t(back, 1), t(d1, -1), t(back, 1), t(back, -1)], [0, -1, 0]);
    m.facets("recessG", [w(y0, -1), w(y0, 1), w(y1, 1), w(y0, -1), w(y1, 1), w(y1, -1)], [e, 0, 0]);
  });
  // the foot's underside either side of it, back to the join
  m.scope("sole", () => {
    for (const s of [1, -1]) {
      const out: Pt[] = [[z, front(y0)], ...planAt(y0).filter((p) => p[0] > z), [z, JOIN]];
      const v = out.map(([zz, d]): Vec3 => [X(d), y0, s * zz]);
      m.facets("under", v.slice(1, -1).flatMap((p, i) => [v[0]!, p, v[i + 2]!]), [0, -1, 0]);
    }
    const q = (d: number, s: number): Vec3 => [X(d), y0, s * z];
    m.facets("under", [q(back, -1), q(back, 1), q(JOIN, 1), q(back, -1), q(JOIN, 1), q(JOIN, -1)], [0, -1, 0]);
  });
}

/** The Scharfenberg coupler: the head's plate with its cone and cup, the cover over it, the contact boxes, the shank, the hoses. */
function coupler(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  /** Across, r to the right as one faces the train. */
  const across = (r0: number, r1: number): [number, number] => [Math.min(-e * r0, -e * r1), Math.max(-e * r0, -e * r1)];
  const disc = (mat: string, r: number, y: number, d0: number, r0: number, d1: number, r1: number): void => {
    const a = ngon(12, r0, 0, -e * r, y), b = ngon(12, r1, 0, -e * r, y);
    if (X(d0) < X(d1)) m.sweep(mat, "x", a, X(d0), b, X(d1)); else m.sweep(mat, "x", b, X(d1), a, X(d0));
  };
  m.scope("coupler", () => {
    block(m, "couplerG", ...span(-0.1, 0.18), 0.79, 1.24, ...across(-0.31, 0.24));
    disc("couplerL", -0.17, 1.02, -0.1, 0.12, -REACH, 0.055);
    disc("ringBlack", 0.09, 1.02, -0.106, 0.118, 0.0, 0.118);
    block(m, "couplerG", ...span(-0.12, 0.3), 1.243, 1.268, ...across(-0.43, 0.48));
    block(m, "couplerD", ...span(-0.05, 0.25), 0.87, 1.235, ...across(0.27, 0.46));
    block(m, "couplerD", ...span(-0.02, 0.25), 0.87, 1.235, ...across(-0.42, -0.34));
    block(m, "couplerD", ...span(0.19, 1.04), 0.93, 1.11, -0.1, 0.1);
    block(m, "yellow", ...span(-0.056, -0.04), 0.92, 0.97, ...across(0.34, 0.39));
    // the uncoupling lever, bright
    m.rod("mark", [X(-0.02), 0.8, -e * -0.06], [X(-0.06), 0.5, -e * 0.08], 0.022, 5);
    for (const [r0, r1, low] of [[-0.3, 0.02, 0.42], [-0.14, 0.2, 0.36], [0.24, 0.5, 0.4]] as Array<[number, number, number]>) {
      const p = (r: number, y: number, d: number): Vec3 => [X(d), y, -e * r], q = [p(r0, 0.82, 0.06), p(r0 * 0.8 + r1 * 0.2, low + 0.06, 0.02), p(r0 * 0.3 + r1 * 0.7, low + 0.04, 0.12), p(r1, 0.82, 0.4)];
      for (let i = 0; i < 3; i++) m.rod("hose", q[i]!, q[i + 1]!, 0.022, 5);
    }
  });
  // the rail guards ahead of the leading wheels
  m.scope("rail guards", () => {
    for (const s of [1, -1]) {
      block(m, "frameBrown", ...span(1.0, 1.12), 0.16, BODY.B - 0.004, ...side(s, 0.72, 0.9));
      block(m, "frameBrown", ...span(0.92, 1.2), 0.5, 0.62, ...side(s, 0.91, 1.12));
    }
  });
}

/** The front from the tip to the join, X the place of d behind the tip. */
export function drawBr423Nose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    details(m, X);
    recess(m, X);
    coupler(m, X);
  });
}
