// The RAe TEE II's cars behind the cab (sbbRaeTeeNose.ts): the windows, boards, recessed folding doors
// and lettering, the cuffs of the full-width bellows, the roof lines, the underfloor cases, the bogies
// and the machine car's roof with its two pairs of diamond pantographs, from the photographs in
// assets/sbb-rae-tee/SOURCES.md. End cars are measured by d behind the nose's front face, the
// intermediate and the machine car by d behind their front end wall.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { doorLeaves, openable } from "./doors.ts";
import { diamond } from "./czElectricKit.ts";
import { ARC_Y, BODY, board, halfWidth, JOIN } from "./sbbRaeTeeNose.ts";

type At = (d: number) => number;
export type TeeCar = "end" | "middle" | "machine";

// ---------------------------------------------------------------------------
// layout

/** The windows' outer edges: sill and head of the seats' windows, of the three narrow ones, of the machine car's. */
export const PANE_Y: Pt = [1.82, 2.81];
export const NARROW_Y: Pt = [2.18, 2.8];
export const MACHINE_Y: Pt = [2.03, 2.89];
/** The doorway: sill, head; its two folding leaves take the part ahead of `LEAVES`, a slanting jamb the rest. */
export const DOOR_Y: Pt = [0.97, 2.88];
export const END_DOOR: Pt = [4.43, 5.83];
export const MIDDLE_DOOR: Pt = [2.92, 4.32];
const LEAVES = 1.02;
const seven = (from: number, pitch: number): Pt[] => Array.from({ length: 7 }, (_, i): Pt => [from + pitch * i, from + pitch * i + 1.47]);
/** The right side: seven windows and a last one, a board behind the door. */
export const END_RIGHT: Pt[] = [...seven(7.3, 2.09), [22.5, 23.85]];
export const MIDDLE_RIGHT: Pt[] = [[0.92, 2.32], ...seven(6.1, 2.09), [21.35, 22.75]];
/** The left side: seven windows, three narrow ones, a board ahead of the door. */
export const END_LEFT: Pt[] = seven(6.73, 2.073);
export const END_NARROW: Pt[] = [[21.36, 21.88], [22.54, 23.06], [23.68, 24.2]];
export const MIDDLE_LEFT: Pt[] = seven(5.5, 2.073);
export const MIDDLE_NARROW: Pt[] = [[20.1, 20.62], [21.28, 21.8], [22.42, 22.94]];
const END_BOARD = { right: [6.13, 6.76] as Pt }, MIDDLE_BOARD = { right: [4.62, 5.25] as Pt, left: [1.7, 2.33] as Pt };
/** The machine car's side corridor (photo-ffs-rae-tee-ii-1053-satigny-150414.jpg). */
export const MACHINE_PANES: Pt[] = [[1.13, 1.68], [3.8, 5.0], [5.94, 7.12], [8.11, 9.28], [10.25, 11.46], [12.42, 13.59], [14.57, 15.79], [16.76, 17.99], [18.96, 20.18], [21.76, 22.41]];
/** The bellows' cuffs over each body end at a joint. */
export const CUFF = 0.33;

// ---------------------------------------------------------------------------
// on the sides and the roof's arc

/** The body's section over the belly, [half width, y]. */
const SECTION: readonly Pt[] = [[BODY.W, BODY.B], [BODY.W, BODY.S], ...ARC_Y.map((y): Pt => [halfWidth(y), y]), [0, BODY.C]];
/** Half width of the drawn body at height y. */
function skinZ(y: number): number {
  let i = 0;
  while (i + 2 < SECTION.length && SECTION[i + 1]![1] < y) i++;
  const a = SECTION[i]!, b = SECTION[i + 1]!;
  return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
}
/** A convex polygon [d, y] on the upright side s, `proud` off it. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  const z = s * (BODY.W + proud), pts: Vec3[] = [];
  for (let i = 1; i + 1 < poly.length; i++) for (const k of [0, i, i + 1]) pts.push([X(poly[k]![0]), poly[k]![1], z]);
  m.facets(mat, pts, [0, 0, s]);
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
function rounded(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [], c: ReadonlyArray<readonly [number, number, number]> = [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]];
  for (const k of c) for (let i = 0; i <= 2; i++) { const a = ((k[2] + 45 * i) * Math.PI) / 180; out.push([k[0] + r * Math.cos(a), k[1] + r * Math.sin(a)]); }
  return out;
}
/** The words of a line read from the left, its foot at y and its middle at d; over the eaves' edge it lies on the arc. */
function words(m: MeshBuilder, X: At, e: number, s: number, mat: string, text: string, d: number, y: number, h: number, w: number, gap: number, stroke: number, proud = 0.005): void {
  const tris = strokeText(text, -strokeWidth(text, w, gap) / 2, 0, h, w, gap, false, stroke), z0 = skinZ(y - 0.02), z1 = skinZ(y + h + 0.02);
  const at = (v: number): number => (y > BODY.S ? z0 + ((z1 - z0) * (v + 0.02)) / (h + 0.04) + 0.006 : BODY.W) + proud;
  m.facets(mat, tris.map((t): Vec3 => [X(d - s * e * t[0]), y + t[1], s * at(t[1])]), [0, 0.1, s]);
}
/** Everything between two d along the roof's section, `proud` of it, for y from `from` up. */
function hoop(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, proud: number): void {
  const n = SECTION.length;
  const out = SECTION.map((p, i): Pt => {
    const a = SECTION[Math.max(0, i - 1)]!, b = SECTION[Math.min(n - 1, i + 1)]!, u: Pt = [b[1] - a[1], a[0] - b[0]], l = Math.hypot(u[0], u[1]);
    return i === 0 ? [p[0] + proud, p[1]] : i === n - 1 ? [0, p[1] + proud] : [p[0] + (proud * u[0]) / l, p[1] + (proud * u[1]) / l];
  });
  for (const s of [1, -1]) for (let i = 0; i + 1 < n; i++) {
    const a = out[i]!, b = out[i + 1]!;
    m.facets(mat, [[X(d0), a[1], s * a[0]], [X(d1), a[1], s * a[0]], [X(d1), b[1], s * b[0]], [X(d0), a[1], s * a[0]], [X(d1), b[1], s * b[0]], [X(d0), b[1], s * b[0]]], [0, a[0] - b[0], s * (b[1] - a[1])]);
  }
}

/** What the liveries differ in along the cars. */
export interface CarPaint { express: boolean; badge: boolean }

/** A bright moulding round a window of the kit, as its frame stands. */
function mouldings(m: MeshBuilder, X: At, s: number, panes: ReadonlyArray<readonly [number, number]>, y: Pt, r: number): void {
  for (const w of panes) flat(m, X, s, "frameSilver", rounded(w[0] - 0.014, w[1] + 0.014, y[0] - 0.014, y[1] + 0.014, r), 0.003);
}

function sides(m: MeshBuilder, X: At, e: number, car: TeeCar, paint: CarPaint, length: number): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
    const right = s * e > 0, on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => { for (const p of polys) flat(m, X, s, mat, p, proud); };
    if (car === "machine") {
      m.scope("mouldings", () => mouldings(m, X, s, MACHINE_PANES, MACHINE_Y, 0.15));
      m.scope("company", () => { words(m, X, e, s, "metal", "SBB-CFF", 13.0, 1.33, 0.16, 0.12, 0.05, 0.024); words(m, X, e, s, "metal", "RAe 1053", 13.0, 1.08, 0.16, 0.12, 0.05, 0.024); });
      covers(m, X, s, length);
      return;
    }
    const end = car === "end", door = end ? END_DOOR : MIDDLE_DOOR;
    m.scope("mouldings", () => {
      mouldings(m, X, s, right ? (end ? END_RIGHT : MIDDLE_RIGHT) : end ? END_LEFT : MIDDLE_LEFT, PANE_Y, 0.12);
      if (!right) mouldings(m, X, s, end ? END_NARROW : MIDDLE_NARROW, NARROW_Y, 0.11);
    });
    m.scope("window rails", () => { for (const w of right ? (end ? END_RIGHT : MIDDLE_RIGHT) : end ? END_LEFT : MIDDLE_LEFT) flat(m, X, s, "frameSilver", rect(w[0] + 0.05, w[1] - 0.05, PANE_Y[0] + 0.045, PANE_Y[0] + 0.065), 0.016); });
    if (!right) m.scope("vents", () => { for (const w of end ? END_NARROW : MIDDLE_NARROW) flat(m, X, s, "metal", rect(w[0] + 0.1, w[1] - 0.1, 2.845, 2.885), 0.008); });
    if (right || !end) m.scope("board", () => { const b = right ? (end ? END_BOARD.right : MIDDLE_BOARD.right) : MIDDLE_BOARD.left; board(on, b[0], b[1]); });
    m.scope("door surround", () => surround(m, X, s, door));
    if (paint.express && end) m.scope("lettering", () => { const at = (o: number): number => 13.75 - s * e * o; for (const w of [["TRANS", -2.7], ["EUROP", -0.4], ["EXPRESS", 2.35]] as ReadonlyArray<readonly [string, number]>) words(m, X, e, s, "letterTee", w[0], at(w[1]), 3.0, 0.17, 0.18, 0.205, 0.04); });
    if (paint.badge && !right) m.scope("badge", () => {
      // the railway's red field with its white cross and arrows, its name behind it, at the car's rear
      const d = length - 4.6, y = 1.0;
      flat(m, X, s, "badgeRed", rect(d, d + 0.34, y, y + 0.34), 0.004);
      flat(m, X, s, "white", rect(d + 0.04, d + 0.3, y + 0.15, y + 0.19), 0.008); flat(m, X, s, "white", rect(d + 0.15, d + 0.19, y + 0.05, y + 0.29), 0.0095);
      words(m, X, e, s, "white", "SBB CFF FFS", d + 1.12, y + 0.1, 0.15, 0.085, 0.032, 0.022);
    });
    m.scope("hem marks", () => { for (const d of end ? [6.9, 9.6, 12.4, 17.6, 21.2] : [2.4, 8.2, 14.0, 20.6]) flat(m, X, s, "plate", rect(d, d + 0.1, 0.64, 0.67), 0.004); });
  });
}

/** Round a doorway: the gutter over it, the silver step under it, the hand rails beside it. */
function surround(m: MeshBuilder, X: At, s: number, door: Pt): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, ...side(s, z0, z1));
  cube("gutter", door[0] - 0.14, door[1] + 0.27, 2.958, 2.985, BODY.W - 0.03, BODY.W + 0.06);
  // the sill's kick plate, splayed out to the step
  const plate: Vec3[] = [], p = (d: number, y: number, off: number): Vec3 => [X(d), y, s * (BODY.W + off)];
  plate.push(p(door[0], 0.955, 0.008), p(door[0] + LEAVES, 0.955, 0.008), p(door[0] + LEAVES + 0.03, 0.65, 0.05), p(door[0], 0.955, 0.008), p(door[0] + LEAVES + 0.03, 0.65, 0.05), p(door[0] - 0.03, 0.65, 0.05));
  m.facets("stepSilver", plate, [0, 0.1, s]);
  cube("stepSilver", door[0] - 0.05, door[1] - 0.02, 0.615, 0.65, BODY.W - 0.05, BODY.W + 0.068);
  for (const d of [door[0] - 0.09, door[1] + 0.07]) {
    const z = s * (BODY.W + 0.05);
    m.rod("rail", [X(d), 0.98, z], [X(d), 1.62, z], 0.016, 6);
    for (const y of [1.0, 1.6]) m.rod("rail", [X(d), y, z], [X(d), y, s * (BODY.W - 0.01)], 0.013, 5);
  }
}

/** The door: two aluminium leaves with tall narrow windows folding against the front jamb, set in the side, the slanting jamb behind them. */
export function drawTeeDoor(m: MeshBuilder, X: At, s: number, d0: number, d1: number): boolean {
  const [y0, y1] = [DOOR_Y[0] + 0.02, DOOR_Y[1] - 0.02], dm = d0 + LEAVES, z = BODY.W - 0.012, e = Math.sign(X(0) - X(1));
  m.scope("jamb", () => {
    // the splayed wall from the leaves out to the skin, red under the paint edge
    const deep = 0.035;
    for (const b of [[DOOR_Y[0], BODY.line[0], "rail"], [BODY.line[0], BODY.line[1], "lineLow"], [BODY.line[1], DOOR_Y[1], "jambPale"]] as ReadonlyArray<readonly [number, number, string]>) {
      const a: Vec3 = [X(dm), b[0], s * (BODY.W - deep)], c: Vec3 = [X(d1 + 0.002), b[0], s * (BODY.W - 0.0008)], up = (v: Vec3): Vec3 => [v[0], b[1], v[2]];
      m.facets(b[2], [a, c, up(c), a, up(c), up(a)], [0, 0, s]);
      m.facets("rubber", [a, c, up(c), a, up(c), up(a)].map((v): Vec3 => [v[0], v[1], v[2] - s * 0.004]), [0, 0, -s]);
    }
    // the recess's sill and head beside the leaves
    for (const up of [1, -1]) {
      const y = up > 0 ? DOOR_Y[0] + 0.002 : DOOR_Y[1] - 0.002, back: Vec3 = [X(dm), y, s * (BODY.W - deep - 0.002)], near: Vec3 = [X(dm), y, s * BODY.W], end: Vec3 = [X(d1), y, s * BODY.W];
      m.facets("rubber", [back, near, end], [0, up, 0]);
    }
    // the shade of the hood in the recess's upper corner
    m.facets("gutter", [[X(dm + 0.014), DOOR_Y[1] - 0.24, s * (BODY.W - deep + 0.004)], [X(d1 - 0.02), DOOR_Y[1] - 0.004, s * (BODY.W + 0.003)], [X(dm + 0.014), DOOR_Y[1] - 0.004, s * (BODY.W - deep + 0.004)]], [0, 0, s]);
    for (const q of [[d0 - 0.002, d0 + 0.02, 0.002], [dm - 0.012, dm + 0.012, -0.003]] as ReadonlyArray<readonly [number, number, number]>) block(m, "rubber", Math.min(X(q[0]), X(q[1])), Math.max(X(q[0]), X(q[1])), DOOR_Y[0], DOOR_Y[1], ...side(s, BODY.W - 0.042, BODY.W + q[2]));
    for (const q of [[DOOR_Y[0], y0], [y1, DOOR_Y[1]]] as readonly Pt[]) block(m, "rubber", Math.min(X(d0), X(dm)), Math.max(X(d0), X(dm)), q[0], q[1], ...side(s, BODY.W - 0.042, BODY.W - 0.004));
  });
  const a = Math.min(X(d0 + 0.02), X(dm - 0.012)), b = Math.max(X(d0 + 0.02), X(dm - 0.012));
  const leaves = doorLeaves(a, b, s, { kind: "fold", leaves: 2, from: e > 0 ? "high" : "low" });
  openable(m, (mm, o) => leaves.forEach((l, k) => mm.moved(l.move(o, s * z), () => {
    mm.scope("leaf", () => {
      block(mm, "alu", l.x0, l.x1, y0, y1, ...side(s, z - 0.02, z));
      // the gap between the leaves stays dark
      if (k === 0) block(mm, "rubber", l.x1 - 0.004, l.x1 + 0.0115, y0, y1, ...side(s, z - 0.016, z - 0.006));
      const xm = (l.x0 + l.x1) / 2, face = (mat: string, w: number, v0: number, v1: number, r: number, proud: number): void => {
        const p = rounded(xm - w, xm + w, v0, v1, r), pts: Vec3[] = [];
        for (let i = 1; i + 1 < p.length; i++) for (const j of [0, i, i + 1]) pts.push([p[j]![0], p[j]![1], s * (z + proud)]);
        mm.facets(mat, pts, [0, 0, s]);
      };
      face("rubber", 0.135, 1.84, 2.74, 0.1, 0.003);
      face("glass", 0.112, 1.863, 2.717, 0.08, 0.006);
      // the handle
      const handle = k === (e > 0 ? 0 : 1);
      if (handle) mm.rod("chrome", [xm - 0.1, 1.42, s * (z + 0.03)], [xm + 0.05, 1.45, s * (z + 0.03)], 0.014, 5);
    });
  })));
  return true;
}

/** The machine car's hinged covers along its hem, each with its bright upper edge. */
function covers(m: MeshBuilder, X: At, s: number, length: number): void {
  m.scope("covers", () => {
    const runs: ReadonlyArray<readonly [number, number, number]> = [[1.15, 2.9, 0.98], [2.95, 4.62, 0.98], [6.6, 9.65, 0.95], [9.85, 13.4, 0.95], [13.5, 17.05, 0.95], [length - 4.62, length - 2.95, 0.98], [length - 2.9, length - 1.15, 0.98]];
    for (const r of runs) {
      flat(m, X, s, "seam", rect(r[0], r[1], BODY.B + 0.01, r[2]), 0.003);
      flat(m, X, s, "lower", rect(r[0] + 0.012, r[1] - 0.012, BODY.B + 0.012, r[2] - 0.02), 0.007);
      flat(m, X, s, "metal", rect(r[0], r[1], r[2] - 0.02, r[2]), 0.011);
      for (const d of [r[0] + 0.25, r[1] - 0.25]) flat(m, X, s, "plate", rect(d - 0.05, d + 0.05, r[2] - 0.06, r[2] - 0.03), 0.011);
    }
  });
}

// ---------------------------------------------------------------------------
// the roof

function roofLines(m: MeshBuilder, X: At, from: number, to: number): void {
  // two raised seams a side along the coaches' roofs
  m.scope("roof lines", () => { for (const s of [1, -1]) for (const y of [3.47, 3.66]) m.rod("roofSeam", [X(from), y, s * (skinZ(y) + 0.004)], [X(to), y, s * (skinZ(y) + 0.004)], 0.017, 5); });
}

const PANTOGRAPHS: ReadonlyArray<{ d: number; raised: boolean; lift: number }> = [{ d: 2.45, raised: true, lift: 0 }, { d: 4.65, raised: false, lift: 0.09 }, { d: 18.75, raised: false, lift: 0 }, { d: 20.95, raised: false, lift: 0.09 }];
/** The louvred openings in the machine car's eaves: d span, dark (open) or grey. */
const LOUVRES: ReadonlyArray<readonly [number, number, boolean]> = [[0.62, 1.12, true], [1.22, 1.72, true], [4.2, 4.72, true], [4.86, 5.38, true], [5.52, 6.04, true], [6.18, 6.7, true], [6.84, 7.36, true], [7.5, 8.02, true], [8.16, 8.68, true], [17.05, 17.6, false], [17.75, 18.3, false], [18.45, 19.0, false], [19.15, 19.7, false], [21.9, 22.45, true], [22.65, 23.2, true]];

function machineRoof(m: MeshBuilder, X: At, length: number): void {
  const C = BODY.C, cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("louvres", () => {
    for (const s of [1, -1]) for (const l of LOUVRES) {
      const row = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void => {
        const cuts = [y0, ...ARC_Y.filter((y) => y > y0 + 0.01 && y < y1 - 0.01), y1];
        for (let i = 0; i + 1 < cuts.length; i++) {
          const p = cuts[i]!, q = cuts[i + 1]!, zp = skinZ(p), zq = skinZ(q), l2 = Math.hypot(q - p, zp - zq), ny = (zp - zq) / l2, nz = (q - p) / l2;
          const at = (d: number, y: number, z: number): Vec3 => [X(d), y + ny * proud, s * (z + nz * proud)];
          m.facets(mat, [at(d0, p, zp), at(d1, p, zp), at(d1, q, zq), at(d0, p, zp), at(d1, q, zq), at(d0, q, zq)], [0, ny, s * nz]);
        }
      };
      row("frameSilver", l[0], l[1], 3.29, 3.6, 0.003);
      m.scope("rim", () => {
        // the frame's edge down to the roof
        const edge = (d: number, y: number, proud: number): Vec3 => { const q = y + 0.02, l2 = Math.hypot(0.02, skinZ(y) - skinZ(q)); return [X(d), y + ((skinZ(y) - skinZ(q)) / l2) * proud, s * (skinZ(y) + (0.02 / l2) * proud)]; };
        m.facets("frameSilver", [edge(l[0], 3.29, 0.003), edge(l[1], 3.29, 0.003), edge(l[1], 3.29, -0.004), edge(l[0], 3.29, 0.003), edge(l[1], 3.29, -0.004), edge(l[0], 3.29, -0.004)], [0, -1, s * 0.3]);
      });
      row(l[2] ? "louvreDark" : "louvreGrey", l[0] + 0.03, l[1] - 0.03, 3.315, 3.58, 0.006);
      for (let i = 0; i < 3; i++) row(l[2] ? "louvreGrey" : "roofSeam", l[0] + 0.05, l[1] - 0.05, 3.36 + i * 0.07, 3.375 + i * 0.07, 0.009);
    }
  });
  m.scope("pantographs", () => PANTOGRAPHS.forEach((p, i) => m.scope(`pantograph ${i + 1}`, () => {
    const x = X(p.d);
    for (const z of [-0.42, 0.42]) block(m, "roofSeam", x - 0.8, x + 0.8, C - 0.09, C + 0.05 + p.lift, z - 0.09, z + 0.09);
    diamond(m, { xc: x, roofY: C + 0.05 + p.lift, baseY: C + 0.25 + p.lift, raised: p.raised, arm: 1.58, posts: false });
    m.scope("insulators", () => {
      for (const d of [-0.6, 0.6]) for (const z of [-0.42, 0.42]) {
        m.rod("insulator", [x + d, C + 0.04 + p.lift, z], [x + d, C + 0.2 + p.lift, z], 0.045, 8);
        for (const h of [0.09, 0.145]) m.rod("insulator", [x + d, C + h + p.lift, z], [x + d, C + h + 0.03 + p.lift, z], 0.075, 8);
      }
    });
  })));
  m.scope("roof line", () => {
    // the bar on its insulators between the two pairs, the main switch and the resistors' long covers
    const y = C + 0.3;
    for (const z of [0.2, -0.32]) {
      m.rod(z > 0 ? "copper" : "rail2", [X(6.75), y, z], [X(16.6), y, z], 0.022, 6);
      for (let k = 0; k <= 5; k++) {
        const d = 6.95 + k * 1.88;
        m.rod("insulatorDark", [X(d), C - 0.03, z], [X(d), y, z], 0.03, 8);
        for (const h of [0.1, 0.18]) m.rod("insulatorDark", [X(d), C + h, z], [X(d), C + h + 0.03, z], 0.055, 8);
      }
    }
    cube("roofSeam", 10.9, 12.0, C - 0.06, C + 0.16, -0.7, -0.45); cube("roofSeam", 15.4, 16.4, C - 0.08, C + 0.2, 0.32, 0.85);
    m.rod("insulatorDark", [X(16.0), C + 0.18, 0.58], [X(16.0), C + 0.42, 0.58], 0.06, 8);
    for (const d of [1.1, length - 1.1]) m.rod("copper", [X(d), C - 0.02, 0], [X(d), C + 0.14, 0], 0.03, 6);
    cube("roofSeam", 7.0, 10.4, C - 0.03, C + 0.035, 0.45, 0.62); cube("roofSeam", 7.0, 10.4, C - 0.03, C + 0.035, -0.75, -0.55);
  });
}

// ---------------------------------------------------------------------------
// under the floor

/** The skirt closed again over a bogie, where the kit cuts it open. */
function skirts(m: MeshBuilder, X: At, trucks: readonly number[], reach: number, door: Pt | undefined, top: number, from: number): void {
  const W = BODY.W;
  for (const s of [1, -1]) for (const t of trucks) m.scope("skirt", () => {
    const [d0, d1] = [Math.max(from, t - reach - 0.002), t + reach + 0.002];
    const run = (a: number, b: number, y1: number): void => { if (b > a + 0.001) extrude(m, "lower", "z", [[Math.min(X(a), X(b)), BODY.B], [Math.max(X(a), X(b)), BODY.B], [Math.max(X(a), X(b)), y1], [Math.min(X(a), X(b)), y1]], side(s, W - 0.04, W)); };
    run(d0, d1, top);
    if (door && d0 < door[0] - 9) run(door[0], door[1], top);
  });
}

function underfloor(m: MeshBuilder, X: At, car: TeeCar, trucks: readonly number[], reach: number, from: number, length: number): void {
  skirts(m, X, trucks, reach, undefined, 0.95, from);
  const [a, b] = [trucks[0]! + reach, trucks[1]! - reach], B = BODY.B;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  m.scope("frame", () => {
    // the frame and pipes along the middle, the ends' cross beams and hoses
    cube("under", a - 0.1, b + 0.1, 0.42, B + 0.004, -0.72, 0.72);
    for (const s of [1, -1]) m.rod("underGrey", [X(a), 0.46, s * 0.86], [X(b), 0.46, s * 0.86], 0.035, 6);
    for (const d of car === "end" ? [length - 0.6] : [0.6, length - 0.6]) cube("under", d - 0.3, d + 0.3, 0.42, B + 0.004, -1.1, 1.1);
  });
  /** A case hung under the floor on side s: chamfered foot, its lid's louvres. */
  const hung = (s: number, d0: number, d1: number, y0: number, mat: string, slats: number): void => {
    const ring: Ring = [[s * 0.74, y0], [s * 1.16, y0], [s * 1.28, y0 + 0.07], [s * 1.28, B + 0.003], [s * 0.74, B + 0.003]];
    m.sweep(mat, "x", ring, Math.min(X(d0), X(d1)), ring, Math.max(X(d0), X(d1)));
    const w = (d1 - d0) / Math.max(1, Math.round((d1 - d0) / 0.8));
    for (let d = d0; d < d1 - 0.1; d += w) {
      if (slats) for (let i = 0; i < slats; i++) cube("under", d + 0.06, d + w - 0.06, y0 + 0.1 + i * 0.055, y0 + 0.125 + i * 0.055, s * 1.278, s * 1.284);
      cube("underGrey", d - 0.012, d + 0.012, y0 + 0.07, B, s * 1.279, s * 1.29);
    }
  };
  m.scope("cases", () => {
    if (car === "machine") {
      for (const s of [1, -1]) { hung(s, a + 0.35, a + 3.3, 0.24, "caseGrey", 3); hung(s, a + 3.6, b - 3.6, 0.2, "caseDark", 0); hung(s, b - 3.3, b - 0.35, 0.24, "caseGrey", 3); }
      cube("under", a + 0.3, b - 0.3, 0.22, 0.43, -0.7, 0.7);
      return;
    }
    // the coaches: two long pale cases, the battery box, air reservoirs between them
    for (const s of [1, -1]) {
      hung(s, a + 2.0, a + 5.2, 0.24, "caseGrey", 3); hung(s, a + 6.7, a + 9.3, 0.22, "caseGrey", 0); hung(s, a + 10.6, a + 12.2, 0.27, "caseDark", 0);
      m.rod("caseDark", [X(a + 0.4), 0.4, s * 1.02], [X(a + 1.6), 0.4, s * 1.02], 0.15, 12);
      m.rod("caseDark", [X(a + 5.4), 0.4, s * 1.02], [X(a + 6.5), 0.4, s * 1.02], 0.14, 12);
    }
    cube("under", a + 2.2, a + 12.0, 0.26, 0.43, -0.7, 0.7);
  });
  if (car === "end") m.scope("cab underfloor", () => {
    // behind the plough, ahead of the bogie
    cube("under", 2.12, 2.45, 0.3, B + 0.003, -1.05, 1.05);
  });
}

/** The cuffs' edges: the bellows' white seam round the body. */
function cuffs(m: MeshBuilder, X: At, car: TeeCar, length: number): void {
  m.scope("bellows cuffs", () => { for (const d of car === "end" ? [length - CUFF] : [CUFF, length - CUFF]) hoop(m, X, "cuffSeam", d - 0.014, d + 0.014, 0.003); });
  // the bellows' end over the end wall
  m.scope("bellows ends", () => {
    for (const d of car === "end" ? [length] : [0, length]) {
      const out = (d > 0 ? -1 : 1) * Math.sign(X(0) - X(1)), x = X(d), ring: Ring = [...SECTION.map((p): [number, number] => [p[0], p[1]]), ...SECTION.slice(0, -1).map((_, i): [number, number] => { const p = SECTION[SECTION.length - 2 - i]!; return [-p[0], p[1]]; })];
      m.sweep("bellows", "x", ring, x, ring, x + out * 0.004, false);
      const pts: Vec3[] = [], at = (k: number): Vec3 => [x + out * 0.004, ring[k]![1], ring[k]![0]];
      for (let i = 1; i + 1 < ring.length; i++) pts.push(at(0), at(i), at(i + 1));
      m.facets("bellows", pts, [out, 0, 0]);
      m.facets("bellows", pts.map((v): Vec3 => [v[0] - out * 0.002, v[1], v[2]]), [-out, 0, 0]);
    }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function teeFittings(m: MeshBuilder, XB: At, car: TeeCar, bodyLength: number, trucks: readonly number[], reach: number, paint: CarPaint): void {
  const from = car === "end" ? JOIN : 0, X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), length = bodyLength + from;
  m.scope("sides", () => sides(m, X, e, car, paint, length));
  m.scope("roof", () => { if (car === "machine") machineRoof(m, X, length); else roofLines(m, X, car === "end" ? 4.4 : CUFF + 0.1, length - CUFF - 0.1); });
  cuffs(m, X, car, length);
  m.scope("underfloor", () => underfloor(m, X, car, trucks.map((d) => d + from), reach, from, length));
}

// ---------------------------------------------------------------------------
// the bogies

function wheelset(m: MeshBuilder, x: number, r: number, driven: boolean): void {
  const N = 18, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, r * 0.8, 0, x, ay), side(s, 0.8, 0.822));
      extrude(m, "wheelHub", "z", ngon(8, 0.13, 0, x, ay), side(s, 0.822, 0.87));
      extrude(m, "brake", "z", ngon(12, driven ? 0.34 : 0.3, 0, x, ay), side(s, 0.36, 0.45));
    }
  });
}
/** A plate [x, y] about x = 0 with its half mirrored, between two half widths on both sides. */
function plate(m: MeshBuilder, mat: string, xc: number, half: readonly Pt[], z0: number, z1: number): void {
  // halves of convex outlines, x falling to the middle and back
  const n = half.length;
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    const p = half.map((q): [number, number] => [xc + k * q[0], q[1]]);
    extrude(m, mat, "z", k > 0 ? p : p.map((_, i): [number, number] => p[n - 1 - i]!), side(s, z0, z1));
  }
}
function axleBox(m: MeshBuilder, x: number, r: number, frameY: number): void {
  const ay = r * Math.cos(Math.PI / 18);
  m.scope("axle box", () => {
    for (const s of [-1, 1]) {
      extrude(m, "bogieLight", "z", ngon(10, 0.17, 0, x, ay), side(s, 0.875, 1.14));
      extrude(m, "bogieFrame", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.14, 1.18));
      for (const k of [-1, 1]) {
        // coil springs on the box's wings to either side, their guides
        block(m, "bogieLight", Math.min(x + k * 0.12, x + k * 0.4), Math.max(x + k * 0.12, x + k * 0.4), ay - 0.13, ay - 0.05, ...side(s, 0.9, 1.12));
        m.prism("rubberSpring", ngon(8, 0.085, 0, x + k * 0.29, s * 1.01), ay - 0.05, frameY + 0.02, false);
      }
    }
  });
}
/** The carrying axle in the middle of the machine car's bogies: 940 mm wheels between the driving 1,110 mm. */
const CARRYING = 0.47;
/** A bogie: `axles` about its middle; the coaches' two, the machine car's three with the outer pair driven. */
function bogie(m: MeshBuilder, xc: number, r: number, axles: readonly number[], driven: boolean): void {
  const half = axles[axles.length - 1]!, ay = r * Math.cos(Math.PI / 18), low = ay + 0.12, top = ay + 0.36;
  for (const a of axles) { const own = driven && a === 0 ? CARRYING : r; wheelset(m, xc + a, own, driven && a !== 0); axleBox(m, xc + a, own, low); }
  m.scope("frame", () => {
    // the side beams over the axle boxes, dropped between them, closed by cross beams
    plate(m, "bogieFrame", xc, [[0, low - 0.03], [half + 0.42, low], [half + 0.42, top - 0.06], [half + 0.3, top], [0, top]], 0.9, 1.1);
    const gaps: readonly Pt[] = axles.length === 2 ? [[-half + 0.5, half - 0.5]] : [[-half + 0.5, -0.5], [0.5, half - 0.5]];
    for (const g of gaps) for (const s of [-1, 1]) {
      const w = (g[1] - g[0]) / 2, c = xc + (g[0] + g[1]) / 2;
      const drop: Ring = [[c - w * 0.75, low - 0.26], [c + w * 0.75, low - 0.26], [c + w, low + 0.02], [c - w, low + 0.02]];
      extrude(m, "bogieFrame", "z", drop, side(s, 0.92, 1.09));
      // the secondary spring's plank, the damper and brake cylinder standing on the drop
      extrude(m, "bogieLight", "z", ngon(10, 0.1, 0, c, low - 0.13), side(s, 1.09, 1.19));
      m.rod("damper", [c + w * 0.5, low - 0.2, s * 1.14], [c + w * 0.5, top, s * 1.14], 0.04, 8);
      block(m, "brake", c - w * 0.55 - 0.09, c - w * 0.55 + 0.09, low - 0.22, low - 0.02, ...side(s, 1.09, 1.16));
    }
    for (const g of gaps) block(m, "bogieFrame", xc + (g[0] + g[1]) / 2 - 0.2, xc + (g[0] + g[1]) / 2 + 0.2, low - 0.2, top - 0.05, -0.91, 0.91);
    for (const k of [-1, 1]) {
      block(m, "bogieFrame", xc + k * (half + 0.36) - 0.05, xc + k * (half + 0.36) + 0.05, low + 0.02, top - 0.08, -0.91, 0.91);
      for (const s of [-1, 1]) {
        // the brake shoes on their hangers, the sand pipe or the cable to the axle box
        const x = xc + k * (half - r - 0.07);
        block(m, "brake", x - 0.045, x + 0.045, ay - 0.2, ay + 0.16, ...side(s, 0.67, 0.79));
        m.rod("bogieLight", [x, ay + 0.14, s * 0.73], [x, top - 0.06, s * 0.73], 0.022, 6);
        const loop: Vec3[] = [[xc + k * (half - 0.35), top - 0.1, s * 1.13], [xc + k * (half - 0.22), low - 0.12, s * 1.21], [xc + k * (half - 0.02), ay, s * 1.19]];
        for (let i = 0; i < 2; i++) m.rod("hosePale", loop[i]!, loop[i + 1]!, 0.017, 5);
        if (driven) m.rod("bogieLight", [xc + k * (half + 0.42), low + 0.05, s * 0.86], [xc + k * (half + r + 0.06), 0.1, s * 0.74], 0.022, 6);
      }
    }
    if (driven) for (const g of gaps) m.rod("motor", [xc + (g[0] + g[1]) / 2, ay + 0.04, -0.62], [xc + (g[0] + g[1]) / 2, ay + 0.04, 0.62], 0.3, 12);
  });
}
export const COACH = { r: 0.47, axles: [-1.25, 1.25] as readonly number[], reach: 1.25 + 0.47 + 0.25 };
export const MACHINE = { r: 0.555, axles: [-1.75, 0, 1.75] as readonly number[], reach: 1.75 + 0.555 + 0.25 };
export function coachBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, COACH.r, COACH.axles, false); }
export function machineBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, MACHINE.r, MACHINE.axles, true); }
