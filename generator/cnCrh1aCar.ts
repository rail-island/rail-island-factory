// The CRH1A's cars behind the nose (cnCrh1aNose.ts): the skirts with an opening over each bogie, their
// grille and slots, the one dark window band, the wide plug door with its stepped glass, the smooth white
// cove with its hatches and the display, the ribbed grey roof deck with the low equipment, the pantograph's
// gear, and the bogies. Measured with the cameras fitted to the photographs (docs/models/china-units-3.md);
// body d runs from the coach body's front end: the end car's 3.28 m behind its tip, an intermediate car's
// 0.25 m behind its coupling plane. Both sides are photographed and alike.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { rect } from "./atWestbahnKissPaint.ts";
import { BODY, hexieStrokes, JOIN, SECTION, SKIRT } from "./cnCrh1aNose.ts";

type At = (d: number) => number;

/** The side by height, from the skirt's foot over the belly and the gutter to the crown. */
const SIDE: readonly Pt[] = [...SKIRT].reverse().concat(SECTION.filter((p) => p[0] > BODY.A + 1e-6));

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  // at the crown the other side's facet meets it
  const last = i === SIDE.length - 1, a = facing(Math.max(0, i - 1)), b: Pt = last ? [a[0], -a[1]] : facing(i), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds; `inward` seen from inside the skirt. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, inward = false): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!];
    let p: Pt[] = [...poly];
    for (const [lim, up] of [[y0, 1], [y1, -1]] as Pt[]) {
      const q: Pt[] = [];
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length]!, [f, g] = [(a[1] - lim) * up, (b[1] - lim) * up];
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      });
      p = q;
    }
    if (p.length < 3) continue;
    const [ny, nz] = facing(i), [n0, n1] = [foldAt(i), foldAt(i + 1)];
    const at = ([d, y]: Pt): Vec3 => {
      const k = (y - y0) / (y1 - y0);
      return [X(d), y + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, inward ? [0, -ny, -s * nz] : [0, ny, s * nz]);
  }
}
const zAt = (y: number): number => edgeAt(SIDE, y);
/** The closed underside of a prism's ring [x, z] at height y. */
const under = (m: MeshBuilder, mat: string, ring: Ring, y: number): void => m.facets(mat, ring.slice(1, -1).flatMap((p, i): Vec3[] => [[ring[0]![0], y, ring[0]![1]], [p[0], y, p[1]], [ring[i + 2]![0], y, ring[i + 2]![1]]]), [0, -1, 0]);
/** Loose painted triangles [d, y]. */
function decal(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map(([d, y]): Vec3 => [X(d), y, s * (zAt(y) + proud)]), [0, 0, s]);
}

// ---------------------------------------------------------------------------
// layout (body d)

/** An intermediate car's body: 26.6 m over the couplers less the gaps; the end car's behind the nose. */
export const MID_BODY = 26.6 - 0.5;
export const END_BODY = 26.95 - JOIN - 0.25;
/** The window band, the stripe, the doors, the notch over a door's glass. */
export const WINDOW_Y: Pt = [2.03, 2.895];
export const STRIPE_Y: Pt = [1.8, 1.955];
export const DOOR_Y: Pt = [1.27, 3.36];
export const NOTCH_Y = 3.14;
type Door = readonly [number, number, number];
/** One wide plug door a side, sliding back: 9.52 m behind the tip, 8.85 m behind an intermediate car's coupling plane. */
export const END_DOORS: readonly Door[] = [[9.52 - JOIN, 10.78 - JOIN, 1]];
export const MID_DOORS: readonly Door[] = [[8.6, 9.86, 1]];
/** The leading edge of the door is the end car's and the intermediate cars' common origin: the skirts' and the roof's fittings stand alike from it. */
const FROM = 9.52;
/** A run of panes from a to b with 3 cm joints. */
const panes = (a: number, b: number, n: number): Pt[] => { const w = (b - a + 0.03) / n; return Array.from({ length: n }, (_, i): Pt => [a + i * w, a + (i + 1) * w - 0.03]); };
const END_PANES: readonly Pt[] = [...panes(3.42 - JOIN, 9.4 - JOIN, 3), ...panes(10.9 - JOIN, END_BODY - 0.16, 8)];
const MID_PANES: readonly Pt[] = [...panes(0.16, 8.48, 4), ...panes(9.98, MID_BODY - 0.16, 8)];

/** The skirts' opening over a bogie by its centre: a trapezoid, wider at its foot. */
const [FOOT, TOP] = [SKIRT[2]![0], SKIRT[0]![0]];
const EYE = 0.905;
const OPENING: readonly Pt[] = [[-2.25, FOOT], [-2.02, EYE], [2.02, EYE], [2.25, FOOT]];
const BOX = 2.28;

// ---------------------------------------------------------------------------
// skirts

/** The skirts along a car, their openings over the bogies, the bogies' boxes, the floor between them, the ends. `open` the end car's first metres, under the opening the nose begins. */
function skirts(m: MeshBuilder, X: At, length: number, bogies: readonly number[], open: number): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045, z = SKIRT[2]![1], rows = [...SKIRT].reverse();
  const wall = (d: number, w: number): void => {
    for (let k = 0; k + 1 < rows.length; k++) {
      const [p, q] = [rows[k]!, rows[k + 1]!];
      m.facets("under", [[X(d), p[0], p[1]], [X(d), p[0], -p[1]], [X(d), q[0], -q[1]], [X(d), p[0], p[1]], [X(d), q[0], -q[1]], [X(d), q[0], q[1]]], [w * e, 0, 0]);
    }
  };
  const floor = (a: number, b: number): void => m.facets("under", [[X(a), FOOT, z], [X(b), FOOT, z], [X(b), FOOT, -z], [X(a), FOOT, z], [X(b), FOOT, -z], [X(a), FOOT, -z]], [0, -1, 0]);
  /** The edge of an opening, turned in; `n` points out of the wall. */
  const edge = (s: number, p: Pt, q: Pt, n: Vec3): void => {
    const out = (r: Pt, t: number): Vec3 => [X(r[0]), r[1], s * (zAt(r[1]) - t)];
    m.facets("under", [out(p, 0), out(q, 0), out(q, T), out(p, 0), out(q, T), out(p, T)], n);
  };
  const sheets = [["skirtG", 0, false], ["under", -T, true]] as Array<[string, number, boolean]>;
  m.scope("skirts", () => {
    for (const s of [1, -1]) {
      let from = 0;
      if (open > 0) {
        // the rear half of the leading bogie's opening, whose front is the nose's
        const [p, q]: [Pt, Pt] = [[open - 0.23, EYE], [open, FOOT]], right = open + 0.03;
        for (const [mat, proud, back] of sheets) { paint(m, X, s, mat, [q, [right, FOOT], [right, EYE], p], proud, back); paint(m, X, s, mat, rect(0, right, EYE, TOP), proud, back); }
        edge(s, p, q, [e * 0.65, -0.23, 0]);
        edge(s, [0, EYE], p, [0, -1, 0]);
        from = right;
      }
      for (const c of bogies) {
        const [a, b, f, g] = OPENING.map(([v, y]): Pt => [c + v, y]) as [Pt, Pt, Pt, Pt], left = a[0] - 0.03, right = g[0] + 0.03;
        paint(m, X, s, "skirtG", rect(from, left, FOOT, TOP), 0);
        for (const [mat, proud, back] of sheets) {
          paint(m, X, s, mat, [[left, FOOT], a, b, [left, EYE]], proud, back);
          paint(m, X, s, mat, [g, [right, FOOT], [right, EYE], f], proud, back);
          paint(m, X, s, mat, rect(left, right, EYE, TOP), proud, back);
        }
        edge(s, a, b, [-e * 0.65, -0.23, 0]);
        edge(s, b, f, [0, -1, 0]);
        edge(s, f, g, [e * 0.65, -0.23, 0]);
        from = right;
      }
      paint(m, X, s, "skirtG", rect(from, length, FOOT, TOP), 0);
    }
    let from = open > 0 ? open + 0.03 : 0;
    if (open > 0) wall(from, 1);
    for (const c of bogies) { floor(from, c - BOX); wall(c - BOX, -1); wall(c + BOX, 1); from = c + BOX; }
    floor(from, length);
    if (open === 0) wall(0.004, 1);
    wall(length - 0.004, -1);
  });
}

/** The skirts' fittings, `o` the door's leading edge: the grille, the slots, the step's box, the panels' joints; the seam under the body dips below the step. */
function skirtMarks(m: MeshBuilder, X: At, s: number, o: number, from: number, to: number, length: number): void {
  const at = (d: number): number => o + d - FROM, y0 = TOP + 0.005, y1 = TOP + 0.02, low = 0.13;
  paint(m, X, s, "joint", rect(0, at(8.6), y0, y1), 0.003);
  paint(m, X, s, "joint", [[at(8.6), y0], [at(8.93), y0 - low], [at(8.93), y1 - low], [at(8.6), y1]], 0.003);
  paint(m, X, s, "joint", rect(at(8.93), at(11.35), y0 - low, y1 - low), 0.003);
  paint(m, X, s, "joint", rect(at(11.7), length, y0, y1), 0.003);
  // the grille's upright slats, the tall slots behind it, the small ones and the slit under the step
  const [a, b] = [at(12.03), at(13.63)];
  paint(m, X, s, "slot", rect(a, b, 0.45, 0.77), 0.004);
  for (let k = 0; k < 11; k++) paint(m, X, s, "louvre", rect(a + 0.03 + k * 0.143, a + 0.1 + k * 0.143, 0.465, 0.755), 0.008);
  for (const [p, q, u, v] of [[11.06, 11.15, 0.62, 0.85], [11.4, 11.49, 0.62, 0.85], [9.5, 10.5, 0.75, 0.79]] as Array<[number, number, number, number]>) if (at(q) < to) paint(m, X, s, "slot", rect(at(p), at(q), u, v), 0.004);
  for (const [p, q] of [[16.85, 17.22], [18.42, 18.92], [19.85, 20.1]] as Pt[]) paint(m, X, s, "vent", rect(at(p), at(q), 0.4, 0.755), 0.004);
  // the step's box under the door with its two sockets
  paint(m, X, s, "joint", rect(o - 0.07, o + 1.14, 1.052, 1.062), 0.003);
  for (const d of [-0.07, 1.13]) paint(m, X, s, "joint", rect(o + d, o + d + 0.01, 1.062, 1.23), 0.003);
  for (const d of [0.2, 0.78]) paint(m, X, s, "slot", rect(o + d, o + d + 0.09, 1.12, 1.17), 0.004);
  for (const d of [6.75, 7.75, 9.15, 10.9, 11.9, 14.7, 16.4, 17.7, 19.45, 20.45]) { const x = at(d); if (x > from && x < to) paint(m, X, s, "seam", rect(x - 0.006, x + 0.006, FOOT + 0.01, d > 8.6 && d < 11.4 ? y0 - low : TOP), 0.003); }
}

// ---------------------------------------------------------------------------
// the sides' fittings

/** A door's dark seal with rounded corners. */
function doorSeal(m: MeshBuilder, X: At, s: number, [a, b]: Door): void {
  const t = 0.032, r = 0.13, n = 3, [y0, y1] = DOOR_Y;
  const ring = (g: number, q: number): Pt[] => {
    const out: Pt[] = [];
    for (const [cx, cy, a0] of [[b + g - q, y1 + g - q, 0], [a - g + q, y1 + g - q, 90], [a - g + q, y0 - g + q, 180], [b + g - q, y0 - g + q, 270]] as Array<[number, number, number]>)
      for (let i = 0; i <= n; i++) { const w = ((a0 + (90 * i) / n) * Math.PI) / 180; out.push([cx + q * Math.cos(w), cy + q * Math.sin(w)]); }
    return out;
  };
  const [o, i] = [ring(t, r), ring(0, r - t)];
  for (let k = 0; k < o.length; k++) { const j = (k + 1) % o.length; paint(m, X, s, "seal", [o[k]!, o[j]!, i[j]!, i[k]!], 0.012); }
}

/** "Hexie hao" over the band, read from outside, and the railway's round emblem at its nose end on the left side, after it on the right (1003, 1106). */
function hexie(m: MeshBuilder, X: At, s: number, d: number, y: number): void {
  const run = s * Math.sign(X(0) - X(1)) > 0 ? -1 : 1, tris: Pt[] = [];
  for (const q of hexieStrokes(0.34, 0.44, 0.66, 0.022)) for (const k of [0, 1, 2, 0, 2, 3]) tris.push([d + run * q[k]![0], y + q[k]![1]]);
  decal(m, X, s, "lettering", tris, 0.005);
  const n = 14, c = d - 1.37, ring: Pt[] = [], at = (r: number, i: number): Pt => { const a = -0.62 + (i / n) * (Math.PI + 1.24); return [c + r * Math.cos(a), y + 0.2 + r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) ring.push(at(0.17, i), at(0.125, i), at(0.125, i + 1), at(0.17, i), at(0.125, i + 1), at(0.17, i + 1));
  for (const [hw, y0, y1] of [[0.065, 0.19, 0.235], [0.02, 0.06, 0.19], [0.1, 0.01, 0.06]] as Array<[number, number, number]>) { const q = rect(c - hw, c + hw, y + y0, y + y1); ring.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!); }
  decal(m, X, s, "stripe", ring, 0.005);
}

/** The destination display over the door: an upright white housing standing out of the cove. */
function display(m: MeshBuilder, X: At, s: number, o: number): void {
  const [a, b] = [o + 0.2, o + 1.56], [y0, y1] = [BODY.S + 0.015, 3.885], z = zAt(BODY.S) - 0.012, e = Math.sign(X(0) - X(1));
  const inner = (y: number): number => zAt(y) - 0.03, p = (d: number, y: number, zz: number): Vec3 => [X(d), y, s * zz];
  const quad = (mat: string, q: readonly [Vec3, Vec3, Vec3, Vec3], n: Vec3): void => m.facets(mat, [q[0], q[1], q[2], q[0], q[2], q[3]], n);
  quad("white", [p(a, y0, z), p(b, y0, z), p(b, y1, z - 0.05), p(a, y1, z - 0.05)], [0, 0, s]);
  quad("white", [p(a, y1, z - 0.05), p(b, y1, z - 0.05), p(b, y1 + 0.05, inner(y1 + 0.05)), p(a, y1 + 0.05, inner(y1 + 0.05))], [0, 1, 0]);
  for (const [d, w] of [[a, 1], [b, -1]] as Pt[]) m.facets("white", [p(d, y0, z), p(d, y1, z - 0.05), p(d, y1 + 0.05, inner(y1 + 0.05)), p(d, y0, z), p(d, y1 + 0.05, inner(y1 + 0.05)), p(d, y0, inner(y0) - 0.1)], [w * e, 0, 0]);
  const on = (y: number, proud: number): number => z - (0.05 * (y - y0)) / (y1 - y0) + proud;
  for (const [mat, g, proud] of [["slot", 0, 0.004], ["display", 0.045, 0.008]] as Array<[string, number, number]>)
    quad(mat, [p(o + 0.36 + g, 3.555 + g, on(3.555 + g, proud)), p(o + 1.4 - g, 3.555 + g, on(3.555 + g, proud)), p(o + 1.4 - g, 3.84 - g, on(3.84 - g, proud)), p(o + 0.36 + g, 3.84 - g, on(3.84 - g, proud))], [0, 0, s]);
}

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, length: number, bogies: readonly number[]): void {
  const door = (end ? END_DOORS : MID_DOORS)[0]!, o = door[0];
  // the kit's bands start at the belly: the stripe under it, broken at the door's own leaf
  m.scope("stripe", () => { for (const [a, b] of [[0, o - 0.02], [door[1] + 0.02, length]] as Pt[]) paint(m, X, s, "stripe", rect(a, b, STRIPE_Y[0], STRIPE_Y[1]), 0.002); });
  m.scope("windows", () => { for (const [a, b] of end ? END_PANES : MID_PANES) paint(m, X, s, "glass", rect(a, b, WINDOW_Y[0] + 0.012, WINDOW_Y[1] - 0.012), 0.004); });
  m.scope("door pillars", () => { for (const [a, b] of [[o - 0.12, o - 0.02], [door[1] + 0.02, door[1] + 0.12]] as Pt[]) paint(m, X, s, "white", rect(a, b, WINDOW_Y[0] - 0.002, WINDOW_Y[1] + 0.002), 0.003); });
  m.scope("door seals", () => doorSeal(m, X, s, door));
  m.scope("display", () => display(m, X, s, o));
  // the gutter; the cove's panel joints and its framed hatches
  m.scope("gutter", () => paint(m, X, s, "joint", rect(0, length, BODY.S - 0.012, BODY.S - 0.001), 0.003));
  m.scope("cove joints", () => { for (const d of [o - 2.42, o + 0.1, o + 1.72, o + 5.7, o + 9.7, o + 13.9]) if (d > 0.4 && d < length - 0.4) paint(m, X, s, "coveSeam", rect(d - 0.006, d + 0.006, BODY.S + 0.004, DECK), 0.004); });
  m.scope("cove hatches", () => { for (const d of end ? [o - 3.5, length - 1.0] : [3.4, length - 1.0]) { paint(m, X, s, "coveSeam", rect(d - 0.2, d + 0.2, 3.56, 3.76), 0.004); paint(m, X, s, "hatch", rect(d - 0.175, d + 0.175, 3.58, 3.74), 0.008); } });
  m.scope("skirt marks", () => skirtMarks(m, X, s, o, end ? OPEN_END + 0.1 : bogies[0]! + 2.3, bogies[bogies.length - 1]! - 2.3, length));
  if (end) {
    // the joint between the cab's shell and the coach body
    m.scope("shell joint", () => paint(m, X, s, "joint", rect(0.002, 0.018, TOP, 3.86), 0.006));
    m.scope("side lettering", () => hexie(m, X, s, 15.85 - JOIN, 3.0));
  }
}
/** Where the leading bogie's opening ends at its foot. */
const OPEN_END = 4.2 + 2.25 - JOIN;

// ---------------------------------------------------------------------------
// roof

/** The deck's edge: the cove is white up to here. */
const DECK = SECTION[SECTION.length - 3]![0];

/** A box with battered sides from [d0, d1] x half width at y0 to the top `k` metres in at y1. */
function battered(m: MeshBuilder, X: At, mat: string, top: string, [d0, d1]: Pt, hw: number, y0: number, y1: number, k: number, kw: number, zc = 0): void {
  const ring = (a: number, w: number): Ring => { const [p, q] = [X(d0 + a), X(d1 - a)].sort((u, v) => u - v) as [number, number]; return [[p, zc - w], [p, zc + w], [q, zc + w], [q, zc - w]]; };
  m.loft(mat, ring(0, hw), y0, ring(k, hw - kw), y1, false);
  m.prism(top, ring(k, hw - kw), y1 - 0.005, y1 + 0.006);
}

/** The ribbed grey deck down the roof's middle, the low plate behind the cab, the air conditioning's flat hood, the knobs. */
function roof(m: MeshBuilder, X: At, end: boolean, length: number, gear: boolean): void {
  const [a, b] = end ? [0.03, length - 0.02] : [0.02, length - 0.02], C = BODY.C, o = (end ? END_DOORS : MID_DOORS)[0]![0], at = (d: number): number => o + d - FROM;
  m.scope("deck", () => { for (const s of [1, -1]) paint(m, X, s, "deck", rect(a, b, DECK, C), 0.004); });
  // the ribs stop under the hood and the pantograph's red floor
  const hood: Pt = [at(14.55), at(17.35)], runs: Pt[] = gear ? [[5.05, hood[0]], [hood[1], b]] : end ? [[2.5, hood[0]], [hood[1], b]] : [[a, hood[0]], [hood[1], b]];
  m.scope("ribs", () => {
    for (const [p, q] of runs) for (const z of [0.16, 0.32, 0.48, 0.64, 0.8]) for (const s of [1, -1]) {
      const y = topAt(z), x = [X(p), X(q)].sort((u, v) => u - v);
      block(m, "rib", x[0]!, x[1]!, y - 0.02, y + 0.018, ...side(s, z - 0.02, z + 0.02));
    }
  });
  m.scope("air conditioning", () => {
    battered(m, X, "hoodSide", "hood", hood, 0.9, C - 0.08, C + 0.24, 0.3, 0.13);
    // the louvres in its flanks' rear half and its rear end
    for (const s of [1, -1]) for (let k = 0; k < 6; k++) { const d = hood[1] - 1.45 + k * 0.17, p = (dd: number, y: number): Vec3 => [X(dd), y, s * (0.9 - (0.13 * (y - C + 0.08)) / 0.32 + 0.004)]; m.facets("slot", [p(d, C + 0.06), p(d + 0.1, C + 0.06), p(d + 0.1, C + 0.18), p(d, C + 0.06), p(d + 0.1, C + 0.18), p(d, C + 0.18)], [0, 0.4, s]); }
    if (!end) battered(m, X, "hood", "vent", [hood[0] - 3.1, hood[0] - 1.75], 0.6, C - 0.06, C + 0.12, 0.04, 0.03);
  });
  if (end) m.scope("cab roof plate", () => {
    battered(m, X, "plateG", "plateG", [4.14 - JOIN, 5.75 - JOIN], 0.86, C - 0.09, C + 0.045, 0.06, 0.05);
    for (const d of [4.35, 4.62, 5.3]) { const x = X(d - JOIN); block(m, "slot", x - 0.1, x + 0.1, C + 0.04, C + 0.056, 0.1, 0.62); }
    m.rod("bogieFrame", [X(7.4 - JOIN), C - 0.02, -0.3], [X(7.4 - JOIN), C + 0.16, -0.3], 0.05, 8);
    m.rod("bogieFrame", [X(6.4 - JOIN), C - 0.02, 0], [X(6.4 - JOIN), C + 0.09, 0], 0.04, 6);
    m.rod("bogieFrame", [X(9.2 - JOIN), C - 0.02, 0], [X(9.2 - JOIN), C + 0.09, 0], 0.04, 6);
  });
}
/** The crown's height at z from the middle, on the kit's facets. */
const topAt = (z: number): number => { const r = SECTION.filter((p) => p[0] >= BODY.S), i = Math.max(0, r.findIndex((p) => p[1] <= z) - 1), [p, q] = [r[i]!, r[i + 1]!]; return p[0] + ((q[0] - p[0]) * (p[1] - z)) / (p[1] - q[1]); };

/** The gear between the pantograph and the car's front end: the red floor, the vacuum breaker lying across the roof on its ribbed white posts, the arrester, the lead. x the pantograph's middle, C the crown, e +1 with the car's front end ahead of it. */
export function pantographGear(m: MeshBuilder, x: number, C: number, e: number): void {
  const at = (d: number): number => x + e * d;
  const post = (d: number, z: number, h: number, r: number): void => {
    m.rod("porcelain", [at(d), C - 0.06, z], [at(d), C + h, z], r * 0.62, 8);
    for (let k = 0; k < 4; k++) { const y = C + 0.03 + (k * (h - 0.06)) / 4; m.rod("porcelain", [at(d), y, z], [at(d), y + 0.035, z], r, 10); }
  };
  const [p, q] = [at(-0.85), at(3.6)].sort((u, v) => u - v) as [number, number];
  m.prism("redFloor", [[p, -0.72], [p, 0.72], [q, 0.72], [q, -0.72]], C - 0.07, C + 0.012);
  for (const z of [-0.36, 0.36]) post(3.2, z, 0.36, 0.18);
  post(2.6, 0.45, 0.32, 0.12);
  m.rod("porcelain", [at(3.2), C + 0.5, 0.1], [at(3.2), C + 0.5, 0.62], 0.16, 12);
  m.rod("porcelain", [at(3.2), C + 0.5, -0.08], [at(3.2), C + 0.5, -0.55], 0.14, 12);
  m.rod("bogieFrame", [at(3.2), C + 0.5, 0.11], [at(3.2), C + 0.5, -0.09], 0.1, 8);
  m.rod("busbar", [at(3.2), C + 0.5, 0.58], [at(2.6), C + 0.33, 0.45], 0.022, 6);
  m.rod("busbar", [at(2.6), C + 0.33, 0.45], [at(0.6), C + 0.28, 0.35], 0.022, 6);
}

/** Everything a body carries besides the kit's own; `gear` under a pantograph. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }, gear: boolean): void {
  const bogies = [...car.trucks].filter((d) => !car.end || d > 5).sort((a, b) => a - b);
  skirts(m, X, car.length, bogies, car.end ? OPEN_END : 0);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length, bogies));
  m.scope("roof", () => roof(m, X, car.end, car.length, gear));
  // the voltage transformer's white housing at the end car's rear end, wired to the next car's pantograph
  if (car.end) m.scope("transformer", () => {
    const x = X(car.length - 0.42), z = 0.68;
    m.prism("bogieFrame", ngon(8, 0.2, Math.PI / 8, x, z), topAt(z) - 0.08, BODY.C + 0.07);
    m.loft("porcelain", ngon(8, 0.29, Math.PI / 8, x, z), BODY.C + 0.07, ngon(8, 0.19, Math.PI / 8, x, z), BODY.C + 0.42, true);
    under(m, "porcelain", ngon(8, 0.29, Math.PI / 8, x, z), BODY.C + 0.07);
  });
  // the joint's lower half inside the bellows, and the end wall's sliding door in the gangway
  m.scope("joints", () => {
    for (const [d, w] of (car.end ? [[car.length, 1]] : [[0, -1], [car.length, 1]]) as Pt[]) {
      const [a, b] = [X(d), X(d + w * 0.245)], [x0, x1] = [Math.min(a, b), Math.max(a, b)];
      block(m, "under", x0, x1, 0.46, 0.9, -1.1, 1.1);
      // the end walls are white: the window band stops at the corner
      const out = Math.sign(X(d + w) - X(d)), x = X(d) + out * 0.003, [u, v] = [WINDOW_Y[0] - 0.01, WINDOW_Y[1] + 0.01];
      for (const s of [1, -1]) { const q: Vec3[] = [[x, u, s * 0.9], [x, u, s * (zAt(u) - 0.004)], [x, v, s * (zAt(v) - 0.004)], [x, v, s * 0.9]]; m.facets("white", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [out, 0, 0]); }
      const [y0, y1] = [X(d + w * 0.002), X(d + w * 0.03)], [z0, z1] = [X(d + w * 0.031), X(d + w * 0.036)];
      block(m, "deck", Math.min(y0, y1), Math.max(y0, y1), 1.27, 3.2, -0.5, 0.5);
      block(m, "band", Math.min(z0, z1), Math.max(z0, z1), 2.1, 2.95, -0.3, 0.3);
    }
  });
}

// ---------------------------------------------------------------------------
// the bogie in the skirts' opening: a welded outside frame, its side beams dropped between the axles, coil
// springs over trailing-arm axle boxes, air springs under the floor, yaw dampers, 0.915 m wheels 2.7 m apart

export const BOGIE = { half: 1.35, r: 0.4575 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "wheel", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.86));
      extrude(m, "brakeDisc", "z", ngon(10, 0.32, 0, x, ay), side(s, 0.2, 0.28));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: top and bottom lines, down between the axles
      const top: Pt[] = [[0, 0.62], [0.52, 0.64], [0.9, 0.88], [half + 0.3, 0.88], [half + 0.4, 0.81]];
      const low: Pt[] = [[0, 0.35], [0.58, 0.37], [0.95, 0.66], [half + 0.3, 0.7], [half + 0.4, 0.68]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): Pt => [xc + e * x, y]);
        const [t, l] = [at(top), at(low)], x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.08)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.08));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.2, Math.PI / 8, x, ay), side(s, 0.88, 1.18));
          extrude(m, "bogieFrame", "z", ngon(8, 0.135, Math.PI / 8, x, ay), side(s, 1.18, 1.28));
          extrude(m, "steel", "z", ngon(8, 0.08, 0, x, ay), side(s, 1.28, 1.31));
          const arm: Ring = [[x - e * 0.05, ay - 0.13], [x - e * 0.05, ay + 0.13], [xc + e * 0.68, 0.58], [xc + e * 0.68, 0.41]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.93, 1.04));
        });
        m.scope("primary suspension", () => {
          m.prism("spring", ngon(8, 0.12, Math.PI / 8, x, s * 0.99), 0.62, 0.72);
          m.rod("damper", [x + e * 0.24, 0.4, s * 1.24], [x + e * 0.24, 0.8, s * 1.24], 0.045, 8);
          block(m, "bogieFrame", x + e * 0.24 - 0.06, x + e * 0.24 + 0.06, 0.74, 0.86, ...side(s, 1.06, 1.3));
        });
        // the brake's caliper inside the wheel's rim
        const cx = x - e * 0.57;
        block(m, "spring", cx - 0.06, cx + 0.06, 0.4, 0.62, ...side(s, 0.68, 0.88));
      }
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.66, 0.68, s * 1.3], [xc + 0.06, 0.68, s * 1.3], 0.075, 10);
        m.rod("steel", [xc + 0.06, 0.68, s * 1.3], [xc + 0.66, 0.68, s * 1.3], 0.04, 6);
        for (const dx of [-0.68, 0.68]) block(m, "bogieFrame", xc + dx - 0.055, xc + dx + 0.055, 0.44, 0.78, ...side(s, 1.06, 1.36));
      });
      // the sand and lubrication pipework's box low on the beam
      block(m, "axleBox", xc - 0.24, xc + 0.24, 0.36, 0.56, ...side(s, 1.07, 1.24));
    }
    for (const dx of [-0.34, 0.34]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, 0.4, 0.62, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.prism("spring", ngon(12, 0.28, 0, xc, s * 0.84), 0.61, 0.7);
      under(m, "spring", ngon(12, 0.28, 0, xc, s * 0.84), 0.61);
      m.loft("rubberSpring", ngon(12, 0.28, 0, xc, s * 0.84), 0.7, ngon(12, 0.32, 0, xc, s * 0.84), 0.86, false);
      m.prism("spring", ngon(12, 0.32, 0, xc, s * 0.84), 0.86, BODY.B - 0.012);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.24, 0, xc + e * (half - 0.5), 0.51);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.27, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
