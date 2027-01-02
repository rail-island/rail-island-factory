// The cab of the Lisbon Metro ML95 (assets/lisbon-metro-ml95/SOURCES.md), measured with three cameras
// fitted jointly to photographs of the class (Olaias M-316, Encarnacao 02, Baixa-Chiado 3; 2.9 px rms, a
// pixel is 3 to 7 mm). Heights above the rail, d metres behind the bumper's front, z across.
//
// The face stands upright, 0.09 m behind the bumper, bowed 0.03 m: one pane of 2.43 m at its foot and 2.2 m
// at its head, its foot sagging from 1.65 m at the corners to 1.585 m in the middle, its head arched from
// 3.0 to 3.28 m, let into the red moulding behind a 14 mm step. The moulding rolls round the corners onto
// the sides and over the head into the roof within 0.34 m. Under the red panel (to 1.115 m) a black bumper of
// three ledges on both sides of the coupler, and the red chin down to 0.755 m.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

export type At = (d: number) => number;

/** A rounded rectangle's outline from (u0, v0) to (u1, v1), its corners of radius r in n steps each. */
export function roundedOutline(u0: number, u1: number, v0: number, v1: number, r: number, n = 2): Pt[] {
  const out: Pt[] = [];
  const corners: ReadonlyArray<readonly [number, number, number]> = [[u1 - r, v0 + r, -1], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 1], [u0 + r, v0 + r, 2]];
  for (const c of corners) for (let i = 0; i <= n; i++) { const a = (c[2] + i / n) * (Math.PI / 2); out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
  return out;
}

/** The body's section: half widths at the foot, the sill, the waist (2.70 m wide) and the side's top, where the roof's arc starts; the arc's points [half width, y]; the crown (3.45 m). */
export const ML95_BODY = { W: 1.35, B: 0.92, foot: 1.285, A: 1.085, sill: 1.3, Y: 1.66, S: 3.16, top: 1.21, roof: [[1.195, 3.195], [1.15, 3.235], [0.95, 3.3], [0.5, 3.405]] as Pt[], C: 3.45 } as const;
/** Where the red moulding ends and the steel body begins; the coupler's face ahead of the bumper. */
export const JOIN = 0.34;
export const REACH = 0.3;

const SECTION: Pt[] = [[0.755, 1.262], [ML95_BODY.B, ML95_BODY.foot], [ML95_BODY.A, ML95_BODY.sill], [ML95_BODY.Y, ML95_BODY.W], [ML95_BODY.S, ML95_BODY.top]];
/** The side's half width at height y. */
export const sideW = (y: number): number => edgeAt(SECTION, y);

// ---------------------------------------------------------------------------
// tables, by half width z: every part of the front is cut at the same z, so neighbours share their points

const ZS: readonly number[] = [0, 0.25, 0.5, 0.75, 0.95, 1.04, 1.085, 1.108, 1.12, 1.16, 1.19, 1.205, 1.217, 1.237];
/** The front's outline over the widest line, the glass's head and its side edge. */
const TOP: readonly number[] = [3.31, 3.304, 3.285, 3.25, 3.205, 3.172, 3.135, 3.085, 3.0, 2.542, 2.198, 2.0265, 1.889, 1.66];
const HEAD: readonly number[] = [3.28, 3.274, 3.255, 3.22, 3.17, 3.125, 3.06, 2.908, 2.769, 2.308, 1.962, 1.788, 1.65];
/** The widest z with glass, by index. */
const LAST = 12;
/** The pane: its half widths at the foot and the head, its foot in the middle and at the corners, its head. */
export const PANE = { foot: 1.217, head: 1.1, low: 1.585, corner: 1.65, top: 3.28, set: 0.014 } as const;
const footY = (z: number): number => PANE.low + (PANE.corner - PANE.low) * (z / PANE.foot) * (z / PANE.foot);
/** The red panel's foot over the bumper, and its edge rising from there to the widest line. */
export const PANEL_FOOT = 1.115;
const lowY = (i: number): number => (ZS[i]! <= 1.205 ? PANEL_FOOT : i === LAST ? 1.319 : 1.66);

const bowed = (z: number): number => 0.09 + 0.03 * (z / PANE.foot) * (z / PANE.foot);
const FACE_D: Pt[] = ZS.map((z): Pt => [z, bowed(z)]);
/** The face's d at half width z: straight between the folds. */
export const faceD = (z: number): number => edgeAt(FACE_D, Math.abs(z));

/** The moulding's front edge [z, y] and the body's section it runs to, from the crown down to the chin. */
const RIM: ReadonlyArray<readonly [Pt, Pt]> = [
  [[0, 3.31], [0, ML95_BODY.C]], [[0.25, 3.304], [0.25, 3.4275]], [[0.5, 3.285], [0.5, 3.405]], [[0.75, 3.25], [0.725, 3.3525]], [[0.95, 3.205], [0.95, 3.3]],
  [[1.04, 3.172], [1.15, 3.235]], [[1.085, 3.135], [1.195, 3.195]], [[1.108, 3.085], [ML95_BODY.top, ML95_BODY.S]],
  ...[3.0, 2.542, 2.198, 2.0265, 1.889, 1.66].map((y, i): readonly [Pt, Pt] => [[ZS[i + 8]!, y], [sideW(y), y]]),
  [[1.205, PANEL_FOOT], [sideW(PANEL_FOOT), PANEL_FOOT]], [[1.204, ML95_BODY.A], [ML95_BODY.sill, ML95_BODY.A]], [[1.19, ML95_BODY.B], [ML95_BODY.foot, ML95_BODY.B]], [[1.16, 0.755], [1.262, 0.755]],
];
/** The moulding's turn from the face to the side or the roof, steps of a quarter ellipse. */
const STEPS = 6;
const turnAt = (i: number, k: number): Vec3 => {
  const [a, b] = RIM[i]!, t = (k / STEPS) * (Math.PI / 2), d = faceD(a[0]), s = Math.sin(t);
  return [d + (JOIN - d) * (1 - Math.cos(t)), a[1] + (b[1] - a[1]) * s, a[0] + (b[0] - a[0]) * s];
};

/** The bumper: half widths from the coupler's opening to the corner, the ledges' heights; the chin under it. */
export const BUMPER = { z0: 0.5, z1: 1.235, y: [ML95_BODY.B, PANEL_FOOT] as const, ledges: [[1.062, 1.104], [0.998, 1.036], [0.926, 0.968]] as Pt[] } as const;
export const CHIN = 0.755;
/** The lamp units: centre, size; the white lamp outboard and the red one inboard. */
export const LAMP = { z: 0.97, y: 1.363, w: 0.325, h: 0.21, head: 0.075, tail: -0.075 } as const;
export const DISPLAY = { hw: 0.56, y: [2.96, 3.155] as const } as const;

// ---------------------------------------------------------------------------

/** Triangles [d, y, z] on side s, facing away from `inside`. */
function put(m: MeshBuilder, X: At, mat: string, pts: readonly Vec3[], s: number, inside: Vec3): void {
  const e = Math.sign(X(0) - X(1));
  for (let i = 0; i + 2 < pts.length; i += 3) {
    const a = pts[i]!, b = pts[i + 1]!, c = pts[i + 2]!;
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-9) continue;
    if (n[0] * (a[0] - inside[0]) + n[1] * (a[1] - inside[1]) + n[2] * (a[2] - inside[2]) < 0) n = [-n[0], -n[1], -n[2]];
    m.facets(mat, [a, b, c].map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [(-e * n[0]) / l, n[1] / l, (s * n[2]) / l]);
  }
}
const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];
/** The front between two heights over the columns i to i + 1, `back` metres behind the face. */
const column = (i: number, lo: readonly [number, number], hi: readonly [number, number], back: number): Vec3[] => {
  const p = ZS[i]!, q = ZS[i + 1]!, dp = faceD(p) + back, dq = faceD(q) + back;
  return quad([dp, lo[0], p], [dq, lo[1], q], [dq, hi[1], q], [dp, hi[0], p]);
};
const INSIDE: Vec3 = [2, 2.1, 0];

function face(m: MeshBuilder, X: At): void {
  const rim: Vec3[] = [], glass: Vec3[] = [], panel: Vec3[] = [], black: Vec3[] = [], chin: Vec3[] = [];
  for (let i = 0; i < LAST; i++) {
    const a = ZS[i]!, b = ZS[i + 1]!, f: readonly [number, number] = [footY(a), footY(b)], h: readonly [number, number] = [HEAD[i]!, HEAD[i + 1]!];
    rim.push(...column(i, h, [TOP[i]!, TOP[i + 1]!], 0));
    glass.push(...column(i, f, h, PANE.set));
    panel.push(...column(i, [lowY(i), lowY(i + 1)], f, 0));
  }
  rim.push([faceD(ZS[LAST]!), 1.319, ZS[LAST]!], [faceD(1.237), 1.66, 1.237], [faceD(ZS[LAST]!), TOP[LAST]!, ZS[LAST]!]);
  // behind the bumper's ledges, and the chin under them
  for (let i = 2; i < 10; i++) black.push(...column(i, [ML95_BODY.B, ML95_BODY.B], [PANEL_FOOT, PANEL_FOOT], 0));
  const at = (z: number, y: number): Vec3 => [faceD(z), y, z];
  black.push(at(1.19, 0.92), at(1.204, ML95_BODY.A), at(1.19, PANEL_FOOT), at(1.204, ML95_BODY.A), at(1.205, PANEL_FOOT), at(1.19, PANEL_FOOT));
  const cols: readonly number[] = [0.5, 0.75, 0.95, 1.04, 1.085, 1.108, 1.12, 1.16];
  for (let i = 0; i + 1 < cols.length; i++) chin.push(...quad(at(cols[i]!, CHIN), at(cols[i + 1]!, CHIN), at(cols[i + 1]!, ML95_BODY.B), at(cols[i]!, ML95_BODY.B)));
  chin.push(at(1.16, CHIN), at(1.19, ML95_BODY.B), at(1.16, ML95_BODY.B));
  const turn: Vec3[] = [], under: Vec3[] = [], seam: Vec3[] = [];
  for (let k = 0; k < STEPS; k++) for (let i = 0; i + 1 < RIM.length; i++) turn.push(...quad(turnAt(i, k), turnAt(i, k + 1), turnAt(i + 1, k + 1), turnAt(i + 1, k)));
  // the chin's underside, its inner wall and its back, the panel's underside over the coupler
  const last = RIM.length - 1;
  for (let i = 0; i + 1 < cols.length; i++) under.push(...quad(at(cols[i]!, CHIN), at(cols[i + 1]!, CHIN), [JOIN, CHIN, cols[i + 1]!], [JOIN, CHIN, cols[i]!]));
  for (let k = 0; k < STEPS; k++) under.push([JOIN, CHIN, 1.16], turnAt(last, k), turnAt(last, k + 1));
  for (let i = 0; i < 2; i++) under.push(...quad(at(ZS[i]!, PANEL_FOOT), at(ZS[i + 1]!, PANEL_FOOT), [JOIN, PANEL_FOOT, ZS[i + 1]!], [JOIN, PANEL_FOOT, ZS[i]!]));
  // the moulding's joint round the corner, at the panel's foot
  const joint = RIM.length - 4;
  for (let k = 0; k < STEPS; k++) {
    const p = turnAt(joint, k), q = turnAt(joint, k + 1), o = (v: Vec3, y: number, j: number): Vec3 => { const t = (j / STEPS) * (Math.PI / 2); return [v[0] - 0.003 * Math.cos(t), v[1] + y, v[2] + 0.003 * Math.sin(t)]; };
    seam.push(...quad(o(p, -0.01, k), o(q, -0.01, k + 1), o(q, 0, k + 1), o(p, 0, k)));
  }
  const lay = (z: number, y: number): Vec3 => [faceD(z) - 0.003, y, z];
  seam.push(...quad(lay(1.196, PANEL_FOOT + 0.01), lay(1.204, PANEL_FOOT + 0.01), lay(1.23, 1.575), lay(1.222, 1.575)));
  const e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) m.scope(s > 0 ? "right half" : "left half", () => {
    m.scope("moulding", () => { put(m, X, "red", rim, s, INSIDE); put(m, X, "red", turn, s, INSIDE); });
    m.scope("panel", () => { put(m, X, "red", panel, s, INSIDE); put(m, X, "red", chin, s, INSIDE); });
    m.scope("windscreen", () => put(m, X, "screenGlass", glass, s, INSIDE));
    m.scope("step", () => {
      // the moulding's edge standing round the pane: dark under the brow
      for (let i = 0; i < LAST; i++) {
        const a = ZS[i]!, b = ZS[i + 1]!, da = faceD(a), db = faceD(b), hi: Vec3[] = quad([da, HEAD[i]!, a], [db, HEAD[i + 1]!, b], [db + PANE.set, HEAD[i + 1]!, b], [da + PANE.set, HEAD[i]!, a]);
        const lo: Vec3[] = quad([da, footY(a), a], [db, footY(b), b], [db + PANE.set, footY(b), b], [da + PANE.set, footY(a), a]);
        put(m, X, "rubber", hi, s, [0.1, 9, a > 1 ? 9 : 0]); put(m, X, "rubber", lo, s, [0.1, -9, 0]);
      }
    });
    m.scope("bumper", () => { put(m, X, "recess", black, s, INSIDE); bumper(m, X, s); });
    m.scope("underside", () => {
      put(m, X, "recess", under, s, [0.2, 9, 0.8]);
      put(m, X, "red", quad(at(0.5, CHIN), at(0.5, ML95_BODY.B), [JOIN, ML95_BODY.B, 0.5], [JOIN, CHIN, 0.5]), s, [0.2, 0.85, 1]);
      put(m, X, "recess", quad(at(0.5, ML95_BODY.B), at(0.5, PANEL_FOOT), [JOIN, PANEL_FOOT, 0.5], [JOIN, ML95_BODY.B, 0.5]), s, [0.2, 1, 1]);
      put(m, X, "recess", quad([JOIN, CHIN, 0.5], [JOIN, CHIN, 1.262], [JOIN, ML95_BODY.B, ML95_BODY.foot], [JOIN, ML95_BODY.B, 0.5]), s, [0, 0.85, 0.9]);
      put(m, X, "recess", quad([JOIN - 0.008, ML95_BODY.B + 0.004, 0], [JOIN - 0.008, ML95_BODY.B + 0.004, 0.5], [JOIN - 0.008, PANEL_FOOT, 0.5], [JOIN - 0.008, PANEL_FOOT, 0]), s, INSIDE);
    });
    m.scope("joint", () => put(m, X, "seam", seam, s, INSIDE));
  });
  // the dark cab behind the pane
  m.scope("cab", () => m.facets("recess", quad([X(JOIN - 0.006), 1.2, -1.1], [X(JOIN - 0.006), 1.2, 1.1], [X(JOIN - 0.006), 3.12, 1.1], [X(JOIN - 0.006), 3.12, -1.1]), [e, 0, 0]));
}

/** One side's three ledges, standing off the face and turning in round the corner. */
function bumper(m: MeshBuilder, X: At, s: number): void {
  const out: Pt[] = [[0.5, 0], [1.1, 0], [1.19, 0.022], [BUMPER.z1, 0.07]];
  const back: Pt[] = [[0.5, 0.1], [1.1, 0.119], [1.19, 0.121], [1.222, 0.13]];
  for (const l of BUMPER.ledges) m.scope("ledge", () => {
    const front: Vec3[] = [], top: Vec3[] = [], low: Vec3[] = [];
    const p = (i: number, y: number): Vec3 => [out[i]![1], y, out[i]![0]], q = (i: number, y: number): Vec3 => [back[i]![1], y, back[i]![0]];
    for (let i = 0; i + 1 < out.length; i++) {
      front.push(...quad(p(i, l[0]), p(i + 1, l[0]), p(i + 1, l[1]), p(i, l[1])));
      top.push(...quad(p(i, l[1]), p(i + 1, l[1]), q(i + 1, l[1] + 0.008), q(i, l[1] + 0.008)));
      low.push(...quad(p(i, l[0]), p(i + 1, l[0]), q(i + 1, l[0]), q(i, l[0])));
    }
    const ends: Vec3[] = [...quad(p(0, l[0]), p(0, l[1]), q(0, l[1] + 0.008), q(0, l[0])), ...quad(p(3, l[0]), p(3, l[1]), q(3, l[1] + 0.008), q(3, l[0]))];
    const c: Vec3 = [0.07, (l[0] + l[1]) / 2, 0.9];
    put(m, X, "bumper", [...front, ...low, ...ends], s, c); put(m, X, "bumperTop", top, s, c);
  });
}

const fan = (p: readonly Pt[]): Pt[] => { const o: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) o.push(p[0]!, p[i]!, p[i + 1]!); return o; };

/** Lamps, display and wiper; u from the viewer's left. */
function marks(m: MeshBuilder, X: At, text: string): void {
  const e = Math.sign(X(0) - X(1));
  const on = (mat: string, tris: readonly Pt[], back: number): void => m.facets(mat, tris.map((t): Vec3 => [X(faceD(t[0]) + back), t[1], -e * t[0]]), [e, 0, 0]);
  m.scope("lamps", () => {
    for (const k of [-1, 1]) m.scope(k < 0 ? "left lamp" : "right lamp", () => {
      const ring = (by: number, r: number): Pt[] => roundedOutline(k * LAMP.z - LAMP.w / 2 + by, k * LAMP.z + LAMP.w / 2 - by, LAMP.y - LAMP.h / 2 + by, LAMP.y + LAMP.h / 2 - by, r, 3);
      // the black gasket, the bright rim standing off the panel, the dark lamp well with its two lenses
      m.slab("rubber", ring(-0.012, 0.045).map((t): Vec3 => [X(faceD(t[0]) - 0.003), t[1], -e * t[0]]), [-e * 0.01, 0, 0]);
      const pts = ring(0, 0.035).map((t): Vec3 => [X(faceD(t[0]) - 0.016), t[1], -e * t[0]]);
      m.slab("chrome", pts, [-e * 0.016, 0, 0]);
      on("lampWell", fan(ring(0.016, 0.022)), -0.019);
      const lens = (mat: string, u: number, rr: number, out: number): void => m.slab(mat, ngon(14, rr, 0, k * (LAMP.z + u), LAMP.y).map((t): Vec3 => [X(faceD(k * (LAMP.z + u)) - out), t[1], -e * t[0]]), [-e * 0.012, 0, 0]);
      lens("chrome", LAMP.head, 0.069, 0.022); lens("lampHead", LAMP.head, 0.06, 0.026); lens("chrome", LAMP.tail, 0.064, 0.022); lens("lampRed", LAMP.tail, 0.055, 0.026);
    });
  });
  m.scope("destination", () => {
    const [y0, y1] = DISPLAY.y, zs: readonly number[] = [-DISPLAY.hw, -0.5, -0.25, 0, 0.25, 0.5, DISPLAY.hw], tris: Pt[] = [];
    for (let i = 0; i + 1 < zs.length; i++) tris.push(...fan([[zs[i]!, y0], [zs[i + 1]!, y0], [zs[i + 1]!, y1], [zs[i]!, y1]]));
    on("display", tris, PANE.set - 0.004);
    const w = 0.052, gap = 0.022;
    on("displayLit", strokeText(text, -strokeWidth(text, w, gap) / 2, y0 + 0.035, 0.125, w, gap, false, 0.0155).map((t): Pt => [t[0], t[1]]), PANE.set - 0.008);
  });
  m.scope("wiper", () => {
    // hung from the moulding at the viewer's top right, its blade upright
    const at = (u: number, y: number, back: number): Vec3 => [X(faceD(u) + back), y, -e * u];
    m.rod("rubber", at(0.9, 3.235, 0.01), at(0.9, 3.235, -0.05), 0.026, 8);
    m.rod("rubber", at(0.9, 3.235, -0.042), at(0.37, 2.7, -0.03), 0.011, 4);
    m.rod("rubber", at(0.37, 2.2, -0.014), at(0.37, 3.03, -0.014), 0.011, 4);
  });
}

/** The automatic coupler: a faceted head with its cone at the viewer's left and the cup beside it, the contact box under it. */
function coupler(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("coupler", () => {
    const yc = 0.9, out: Pt[] = [[-0.25, 0.79], [-0.14, 0.7], [0.14, 0.7], [0.25, 0.79], [0.25, 1.0], [0.17, 1.075], [-0.17, 1.075], [-0.25, 1.0]];
    const ring = (d: number, k: number): Vec3[] => out.map((p): Vec3 => [X(d), yc + (p[1] - yc) * k, p[0] * k]);
    m.rod("couplerDark", [X(0.9), yc, 0], [X(-0.1), yc, 0], 0.085, 8);
    m.slab("couplerDark", ring(-REACH + 0.03, 1), [-e * 0.15, 0, 0]);
    m.slab("couplerSteel", ring(-REACH + 0.012, 0.9), [-e * 0.02, 0, 0]);
    m.rod("couplerPale", [X(-REACH + 0.02), yc, e * 0.11], [X(-REACH), yc, e * 0.11], 0.075, 12);
    m.rod("recess", [X(-REACH + 0.02), yc, -e * 0.11], [X(-REACH + 0.004), yc, -e * 0.11], 0.08, 12);
    cube("couplerDark", -0.24, -0.06, 0.6, 0.69, -0.17, 0.17);
    for (const z of [0.3, -0.3]) m.rod("rubber", [X(0.2), 1.05, z], [X(-0.12), 0.78, z * 0.8], 0.016, 4);
  });
}

/** The cab from the coupler's face to the steel body, X the place of d behind the bumper's front. */
export function drawMl95Nose(m: MeshBuilder, X: At, text: string): void {
  m.scope("nose", () => {
    face(m, X);
    marks(m, X, text);
    coupler(m, X);
    // the handle on the moulding's side
    for (const s of [1, -1]) { const z = side(s, sideW(1.0) - 0.01, sideW(1.0) + 0.008); block(m, "seam", Math.min(X(0.3), X(0.27)), Math.max(X(0.3), X(0.27)), 0.985, 1.015, z[0], z[1]); }
  });
}
