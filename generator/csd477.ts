// The CSD 477.0 "Papousek" (2'D2' h3t, CKD 1951-1955) as 477.043 of the CD museum at
// Luzna runs: bright blue lined in red over a white edge, a blue smokebox door that
// carries the big headlight, folded deflectors, one flat casing from the chimney to
// the bunker's top, side tanks that stop short of the front above red wheels. Drawn on
// the steam kit's running gear (steamLoco.ts, steamGear.ts) with a body of its own;
// door, plates, lamps and small fittings are csdSteamParts.ts.
//
// Measured on five photographs of 477.043 whose cameras were solved together
// (assets/steam-477-0/SOURCES.md: 35 points, 1 - 4 px of 1,280), scaled to the published
// 17,490 mm over the buffers, 14,000 mm wheelbase, 5,800 mm coupled wheelbase, 4,450 mm
// high and 3,050 mm wide:
//   axles 1.67, 3.97, 5.47, 7.37, 9.27, 11.27, 13.37 and 15.67 m; boiler axis 3.35;
//   deflectors 0.70 - 3.23, foot 2.88 - 3.12, fold 3.68 at 1.49 out, crown 4.10 at 1.20;
//   side tanks 3.92 - 11.27, 1.87 - 3.03 m; cab to 13.83, door 12.93 - 13.51, eave 3.87;
//   bunker 13.51 - 16.57 from 1.28, its upper part 1.02 out at 3.03, 0.63 at 4.43, to 16.30.
// See docs/models/recognisable-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads,
// y up from the rail top, z to its right.

import { couplingAndHose, csdNumberPlate, csdPalette, doorX, handWheel, onEnd, smokeboxDoor, turboGenerator, type SmokeboxDoor } from "./csdSteamParts.ts";
import { hoop, line, lying, onSide, panel, pipe, rounded, sheet, turned, type Place } from "./fr241pParts.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { Steam, mirrored, type Pt } from "./steamParts.ts";

export const CSD477_NUMBER = "477.043";
const PAINT = "#2f88d2";

const LEAD = [1.67, 3.97];
const COUPLED = [5.47, 7.37, 9.27, 11.27];
const TRAIL = [13.37, 15.67];
const LENGTH = 17.49;
/** The outer faces of the two buffer beams. */
const BEAM = 0.67;
const REAR_BEAM = 16.86;
const PLATFORM = 1.25;

const DOOR: SmokeboxDoor = { x: 1.7, y: 3.35, ring: 1.05, r: 0.88, dish: 0.24, bolts: 0, dogs: 10 };
const R = 1.05;
const N = 24;
const circle = (r: number): Ring => ngon(N, r, 0, 0, DOOR.y);
const area = (r: Ring): number => r.reduce((a, [x, z], i) => { const [u, v] = r[(i + 1) % r.length]!; return a + x * v - u * z; }, 0);
/** A plan (x, z) as the kit's lofts want it: wound like ngon's, whichever side it was mirrored to. */
const wound = (r: Ring): Ring => (area(r) * area(ngon(4, 1)) > 0 ? r : [...r].reverse());
/** The boiler's half width at height y. */
const skin = (y: number): number => Math.sqrt(Math.max(0.01, R ** 2 - (y - DOOR.y) ** 2));
/** The smokebox's rear end: black before it, blue behind. */
const BARREL0 = 4.04;

/** The side tanks, the board ahead of them and the edge they share. */
const TANK = { x0: 3.92, x1: 11.27, y0: 1.87, white: 1.97, top: 3.03, half: 1.5 };
const BOARD = { x0: 2.0, y: 2.72, half: 1.52 };
const CAB = { x1: 13.51, post: 13.83, sill: 3.13, eave: 3.87 };
const EAVE_Z = 1.4;
const BUNKER = { x0: 13.51, x1: 16.57, y0: 1.28, white: 1.39, corner: 0.28 };
/** The casing's flat crown, its half width there and the flank's foot on the boiler. */
const CASING = { top: 4.42, half: 0.7, foot: 3.94, z: 0.875, x1: 11.25 };
const CROWN = { x1: 16.3, top: 4.43, half: 0.63, foot: 1.02 };

/** A drum lamp in the engine's blue on two legs: chromed rim, clear glass. */
function drumLamp(t: Steam, e: number, x: number, y: number, z: number, foot: number): void {
  const m = t.m;
  const r = 0.125;
  m.scope("lamp", () => {
    const rows: Pt[] = [[r, x + e * 0.03], [r, x + e * 0.18], [r * 0.6, x + e * 0.21]];
    lying(t, "paint", z, y, e > 0 ? rows : rows.reverse(), 8);
    hoop(t, "chrome", x, ngon(12, r * 0.98, 0, z, y), x + e * 0.035, ngon(12, r * 1.04, 0, z, y));
    line(t, "chrome", onEnd(t, e, x, 0.001), [e, 0, 0], ngon(12, r * 0.85, 0, z, y) as Pt[], r * 0.28, { closed: true });
    sheet(t, "lampHead", onEnd(t, e, x, -0.004), ngon(10, r * 0.75, 0, z, y) as Pt[], [e, 0, 0]);
    for (const s of [-1, 1]) t.box("fitting", x + e * 0.07, x + e * 0.12, foot, y - r * 0.4, z + s * r * 0.8 - 0.015, z + s * r * 0.8 + 0.015);
  });
}

/** A thin rail from a to b (source points) on two feet, three sides to each rod. */
function rail(t: Steam, mt: string, a: Vec3, b: Vec3, foot: Vec3, r: number): void {
  const at = (p: Vec3, k = 0): Vec3 => [t.X(p[0] + k * foot[0]), p[1] + k * foot[1], p[2] + k * foot[2]];
  t.m.rod(mt, at(a), at(b), r, 3);
  for (const p of [a, b]) t.m.rod(mt, at(p), at(p, 1), r, 3, false);
}

// --- the front ----------------------------------------------------------------------------------

function smokebox(t: Steam): void {
  const m = t.m;
  smokeboxDoor(t, DOOR);
  m.scope("smokebox", () => {
    hoop(t, "smokebox", DOOR.x + 0.12, circle(R - 0.01), BARREL0, circle(R));
    // the saddle over the inside cylinder, with that cylinder's round cover and valve
    t.box("cast", 1.95, 3.2, 1.2, 2.45, -0.56, 0.56);
    lying(t, "cast", 0, 1.36, [[0.3, 1.87], [0.36, 1.9], [0.36, 1.97]], 10);
    lying(t, "cast", 0.28, 1.95, [[0.1, 1.78], [0.18, 1.82], [0.18, 1.97]], 8);
    t.box("cast", 1.86, 1.97, 1.86, 2.06, -0.1, 0.3);
  });
  m.scope("headlight", () => {
    // the big lamp stands on the door's middle, the bracket for the plate under it
    const [x, y] = [0.93, 3.29];
    const c = (r: number) => ngon(14, r, 0, 0, y);
    hoop(t, "black", x, c(0.215), x + 0.16, c(0.215));
    hoop(t, "black", x + 0.16, c(0.215), x + 0.32, c(0.15));
    hoop(t, "black", x + 0.32, c(0.15), 1.5, c(0.13));
    line(t, "chrome", onEnd(t, 1, x, 0.001), [1, 0, 0], ngon(14, 0.2, 0, 0, y) as Pt[], 0.034, { closed: true });
    sheet(t, "lampHead", onEnd(t, 1, x, -0.01), ngon(14, 0.186, 0, 0, y) as Pt[], [1, 0, 0]);
    t.box("black", x + 0.05, 1.5, y - 0.27, y - 0.17, -0.11, 0.11);
    for (const z of [-0.2, 0.2]) t.box("black", 1.0, 1.46, 2.8, 2.84, z - 0.02, z + 0.02);
    pipe(t, "black", [[1.03, 2.82, 0.2], [1.3, 2.7, 0.32], [1.6, 2.5, 0.48], [1.72, 2.42, 0.62]], 0.012, 3);
  });
  m.scope("door fittings", () => {
    // two hand irons over the lamp, two treads below at the sides
    for (const z of [-0.41, 0.41]) rail(t, "black", [doorX(DOOR, 0.6) - 0.06, 3.83, z - 0.11], [doorX(DOOR, 0.6) - 0.06, 3.83, z + 0.11], [0.07, 0, 0], 0.014);
    for (const z of [-0.63, 0.63]) t.box("black", 1.44, 1.66, 2.88, 2.905, z - 0.1, z + 0.1);
      });
}

/** The deflectors' section from the foot up: (height, how far out); flat to the fold, then folded in twice. */
const FOLD: Pt[] = [[2.88, 1.49], [3.68, 1.49], [4.02, 1.3], [4.1, 1.18]];
const REAR = 3.23;
/** The flat plate below the fold: its foot climbs to the rear, with a notch over the pump. */
const PLATE: Pt[] = [[0.7, 3.68], [0.7, 3.12], [0.745, 2.99], [0.83, 2.905], [0.95, 2.88], [2.95, 3.045], [2.95, 3.12], [REAR, 3.145], [REAR, 3.68]];

function deflectors(t: Steam): void {
  const m = t.m;
  const z = FOLD[0]![1];
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      // the flat plate in two convex pieces
      for (const o of [[...PLATE.slice(0, 6), [2.95, 3.68] as Pt], [[2.95, 3.12], [REAR, 3.145], [REAR, 3.68], [2.95, 3.68]] as Pt[]]) {
        m.slab("paint", o.map(onSide(t, s, z)), [0, 0, -s * 0.016]);
        sheet(t, "black", onSide(t, s, z - 0.0175), o, [0, 0, -s]);
      }
      // the two folds, their front corners cut back in a curve
      const strips: Pt[][] = [[[0.7, 3.68], [REAR, 3.68], [REAR, 4.02], [0.82, 4.02], [0.745, 3.88]], [[0.82, 4.02], [REAR, 4.02], [REAR, 4.1], [0.98, 4.1]]];
      strips.forEach((o, i) => {
        const [a, b] = [FOLD[i + 1]!, FOLD[i + 2]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Vec3 = [0, (a[1] - b[1]) / l, (s * (b[0] - a[0])) / l];
        const at = (off: number): Place => ([x, y]) => [t.X(x), y + off * n[1], s * (a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1])) + off * n[2]];
        m.slab("paint", o.map(at(0)), [0, -n[1] * 0.016, -n[2] * 0.016]);
        sheet(t, "black", at(-0.0175), o, [0, -n[1], -n[2]]);
      });
      // the red line a hand's breadth inside the edge, open where the plate folds
      const out: Pt[] = [[0.76, 3.66], [0.76, 3.14], [0.8, 3.03], [0.87, 2.96], [0.96, 2.935], [2.9, 3.095], [2.9, 3.175], [3.175, 3.2], [3.175, 3.66]];
      line(t, "lining", onSide(t, s, z + 0.005), [0, 0, s], out, 0.018);
      const up: Place = ([x, y]) => [t.X(x), y + 0.004, s * (1.49 - ((y - 3.68) / 0.34) * 0.19 + 0.006)];
      line(t, "lining", up, [0, 0.4, s], [[0.76, 3.69], [0.8, 3.86], [0.88, 4.0]], 0.018);
      line(t, "lining", up, [0, 0.4, s], [[3.175, 3.69], [3.175, 4.01]], 0.018);
      ckdRoundel(t, s, 1.41, 3.45, z, 0.18);
      // the inner ribs and the stays to the smokebox
for (const e of [-1, 1]) for (const o of [[[1.41, 3.1], [1.46, 3.1], [1.46, 3.68], [1.41, 3.66]], [[1.41, 3.66], [1.46, 3.68], [1.29, 4.0], [1.25, 4.0]]] as Pt[][]) sheet(t, "black", ([z, y]) => [t.X(1.95) + e * 0.008, y, s * z], o, [e, 0, 0]);
      for (const [x, y] of [[1.95, 3.86], [1.95, 3.3], [3.1, 3.9], [3.1, 3.22]] as const) m.rod("black", [t.X(x), y, s * (y > 3.7 ? 1.36 : 1.44)], [t.X(x), y, s * (skin(y) - 0.02)], 0.018, 4, false);
    }
  });
}

/** CKD's roundel on side s: a red disc in a bronze rim, the K and D inside the C, the caron over it. */
export function ckdRoundel(t: Steam, s: number, x: number, y: number, z: number, r: number): void {
  const at = (off: number): Place => ([u, v]) => [t.X(x) + s * u * r, y + v * r, s * (z + off)];
  const n: Vec3 = [0, 0, s];
  t.m.scope("roundel", () => {
    t.m.slab("bronze", (ngon(14, 1, 0, 0, 0) as Pt[]).map(at(0.014)), [0, 0, -s * 0.02]);
    sheet(t, "plate", at(0.018), ngon(14, 0.88, 0, 0, 0) as Pt[], n);
    const arc = (cx: number, k: number, a0: number, a1: number, steps: number): Pt[] => Array.from({ length: steps + 1 }, (_, i): Pt => { const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180; return [cx + k * Math.cos(a), k * Math.sin(a)]; });
    line(t, "bronze", at(0.022), n, arc(0, 0.62, 42, 318, 7), 0.13);
    line(t, "bronze", at(0.024), n, [[-0.05, -0.42], [-0.05, 0.42], [0.1, 0.42], [0.36, 0.24], [0.42, 0], [0.36, -0.24], [0.1, -0.42]], 0.1, { closed: true });
    line(t, "bronze", at(0.026), n, [[-0.36, -0.4], [-0.36, 0.4]], 0.1);
    line(t, "bronze", at(0.028), n, [[0.16, 0.36], [-0.28, 0.02], [0.18, -0.38]], 0.09);
    line(t, "bronze", at(0.03), n, [[-0.16, 0.86], [0, 0.7], [0.16, 0.86]], 0.08);
  });
}

/** Buffers with the broad oval heads, on the beam's face at source x `face`. */
function buffers(t: Steam, e: number, face: number, head: number): void {
  const out = (d: number) => face - e * d;
  const D = Math.abs(face - head);
  t.m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) {
      const c = (r: number, n = 8) => ngon(n, r, 0, z, 1.06);
      hoop(t, "beam", out(-0.01), c(0.145), out(D * 0.55), c(0.13));
      sheet(t, "beam", onEnd(t, e, out(D * 0.55), 0), c(0.13) as Pt[], [e, 0, 0]);
      hoop(t, "black", out(D * 0.55), c(0.105, 6), out(D - 0.05), c(0.105, 6));
      const o = (k: number): Ring => ([[-0.16, -0.178], [0.16, -0.178], [0.2, -0.13], [0.215, 0], [0.2, 0.13], [0.16, 0.178], [-0.16, 0.178], [-0.2, 0.13], [-0.215, 0], [-0.2, -0.13]] as Pt[]).map(([u, v]) => [z + u * k, 1.06 + v * k]);
      sheet(t, "headMetal", onEnd(t, -e, out(D - 0.05)), o(1) as Pt[], [-e, 0, 0]);
      hoop(t, "headMetal", out(D - 0.05), o(1), out(D - 0.012), o(1));
      hoop(t, "headMetal", out(D - 0.012), o(1), head, o(0.86));
      sheet(t, "headMetal", onEnd(t, e, head, 0), o(0.86) as Pt[], [e, 0, 0]);
    }
  });
}

/** The beam with its boxed ends, buffers, hoses and coupling, and the striped guard under it. */
function beam(t: Steam, e: number, face: number, head: number): void {
  const m = t.m;
  const back = (d: number) => face + e * d;
  m.scope("buffer beam", () => {
    t.box("beam", face, back(0.12), 0.865, 1.2, -1.13, 1.13);
    for (const s of [-1, 1]) t.sideBox("beam", s, back(0.12), back(0.38), 0.89, 1.199, 0.74, 1.129);
    const heads: Vec3[] = [];
    for (const z of [-0.62, -0.2, 0.2, 0.62]) for (const y of [0.94, 1.13]) {
      const [X, d] = [t.X(face) + e * 0.006, 0.02];
      const q: Vec3[] = [[X, y - d, z - d], [X, y - d, z + d], [X, y + d, z + d], [X, y + d, z - d]];
      heads.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
    }
    m.facets("bolt", heads, [e, 0, 0]);
    buffers(t, e, face, head);
    couplingAndHose(t, e, face);
    // the second pair of hoses
    for (const z of [-0.55, 0.55]) {
      pipe(t, "black", [[back(-0.03), 1.0, z], [back(-0.07), 0.8, z], [back(-0.07), 0.6, z], [back(0.02), 0.52, z]], 0.032, 3);
    }
  });
  m.scope("striped guard", () => {
    // five bars from side to side, each bowed forward and the lower ones dipping, in red and white fields
    for (let i = 0; i < 5; i++) {
      const y = 0.73 - i * 0.125;
      const dip = [0, 0, 0.01, 0.03, 0.05][i]!;
      const P = (z: number, dy: number, off = 0): Vec3 => { const k = 1 - Math.abs(z) / 0.72; return [t.X(back(0.2 - 0.2 * k)) + e * off, y - dip * k + dy, z]; };
      for (const s of [-1, 1]) {
        const field = (a: number, b: number, off: number): Vec3[] => [P(s * a, -0.032, off), P(s * b, -0.032, off), P(s * b, 0.032, off), P(s * a, 0.032, off)];
        for (const [k, off] of [[1, 0], [-1, -0.02]] as const) { const [a, b, c, d] = field(0, 0.72, off) as [Vec3, Vec3, Vec3, Vec3]; m.facets("white", [a, b, c, a, c, d], [k * e, 0, 0]); }
        const red: Vec3[] = [];
        for (let j = i % 2; j < 5; j += 2) { const [a, b, c, d] = field(j * 0.144, (j + 1) * 0.144, 0.005) as [Vec3, Vec3, Vec3, Vec3]; red.push(a, b, c, a, c, d); }
        m.facets("guardRed", red, [e, 0, 0]);
      }
    }
    for (const s of [-1, 1]) {
      t.sideBox("cast", s, back(0.2), back(0.26), 0.16, 0.9, 0.69, 0.75);
      // the guard iron before the wheel, the shunter's step on its hanger
      m.slab("cast", [[t.X(back(0.3)), 0.9, s * 0.77], [t.X(back(0.48)), 0.9, s * 0.77], [t.X(back(0.44)), 0.09, s * 0.77], [t.X(back(0.32)), 0.09, s * 0.77]], [0, 0, s * 0.035]);
      t.sideBox("black", s, back(0.13), back(0.18), 0.42, 0.89, 1.03, 1.08);
      t.sideBox("grey", s, back(0.03), back(0.27), 0.4, 0.43, 1.03, 1.45);
    }
  });
}

function front(t: Steam): void {
  const m = t.m;
  beam(t, 1, BEAM, 0);
  m.scope("front platform", () => {
    t.box("black", BEAM - 0.01, 1.9, 1.202, PLATFORM, -1.14, 1.14);
    t.box("cast", 1.05, 1.9, 0.9, 1.195, -0.54, 0.54);
    for (const s of [-1, 1]) {
      // the frame plate beside the bogie
      m.slab("cast", ([[1.15, 0.86], [1.42, 1.0], [1.95, 1.0], [2.36, 0.72], [2.36, 1.2], [1.15, 1.2]] as Pt[]).map(onSide(t, s, 0.607)), [0, 0, -s * 0.05]);
      drumLamp(t, 1, 0.77, 1.43, s * 0.845, PLATFORM);
      m.rod("black", [t.X(0.78), PLATFORM, s * 1.05], [t.X(0.78), 1.95, s * 1.05], 0.018, 5);
      m.rod("black", [t.X(0.78), 1.93, s * 1.05], [t.X(0.78), 1.99, s * 1.05], 0.034, 6);
      sideLadder(t, s);
    }
    middleLadder(t);
  });
  m.scope("front board", () => {
    for (const s of [-1, 1]) {
      // from the ladder's head to the tank, its white edge as on the photographs
      t.sideBox("black", s, BOARD.x0, TANK.x0 + 0.01, BOARD.y - 0.035, BOARD.y - 0.003, 0.86, BOARD.half - 0.016);
      t.sideBox("white", s, BOARD.x0 - 0.02, TANK.x0 + 0.01, BOARD.y - 0.1, BOARD.y, BOARD.half - 0.016, BOARD.half + 0.004);
      for (const x of [2.06, 3.5]) m.slab("black", [[t.X(x), 2.68, s * 0.92], [t.X(x), 2.68, s * 1.46], [t.X(x), 2.4, s * 0.55]], [-0.03, 0, 0]);
    }
  });
  m.scope("air pump", () => {
    // on the left, through the board: the steam cylinder over two finned air cylinders
    const post = (mt: string, x: number, y0: number, y1: number, r: number, n = 10) => m.rod(mt, [t.X(x), y0, -1.2], [t.X(x), y1, -1.2], r, n);
    post("cast", 3.27, 2.76, 3.02, 0.25, 10);
    post("brass", 3.27, 3.02, 3.05, 0.26, 10);
    post("cast", 3.27, 3.05, 3.12, 0.09, 6);
    post("cast", 3.27, 2.42, 2.62, 0.12, 6);
    for (const x of [3.13, 3.42]) {
      post("grey", x, 2.05, 2.36, 0.115, 6);
      for (let i = 0; i < 3; i++) post("cast", x, 2.09 + i * 0.09, 2.14 + i * 0.09, 0.155, 7);
    }
    t.sideBox("cast", -1, 2.95, 3.6, 2.35, 2.44, 1.04, 1.38);
    t.sideBox("cast", -1, 2.96, 3.58, 1.98, 2.05, 1.05, 1.36);
    m.rod("cast", [t.X(2.79), 1.86, -1.36], [t.X(2.79), 2.17, -1.36], 0.13, 10);
    pipe(t, "cast", [[3.6, 2.06, -1.3], [3.78, 2.04, -1.4], [3.95, 1.83, -1.44], [4.3, 1.76, -1.46], [6.1, 1.74, -1.46]], 0.03, 5);
  });
  // on the right the turbo generator beside the smokebox
  turboGenerator(t, 2.15, 2.3, 1.1, 0.17);
}

/** The ladder at a corner: the broad white stile outside, a black one inside, four treads up to the board. */
function sideLadder(t: Steam, s: number): void {
  const m = t.m;
  m.scope("front ladder", () => {
    const [x0, y0, x1, y1] = [0.975, 0.78, 2.0, 2.72];
    const l = Math.hypot(x1 - x0, y1 - y0);
    const W = 0.062;
    const [nx, ny] = [((y1 - y0) / l) * W, (-(x1 - x0) / l) * W];
    const o: Pt[] = [[x0 - nx, y0], [x0 + nx, y0], [x1 + nx, y1 + ny], [x1 - nx, y1]];
    m.slab("white", o.map(onSide(t, s, 1.524)), [0, 0, -s * 0.012]);
    sheet(t, "black", onSide(t, s, 1.5105), o, [0, 0, -s]);
    t.sideBox("white", s, x0 - 0.12, x0 + 0.05, y0 - 0.035, y0 - 0.002, 1.42, 1.524);
    const at = (y: number) => x0 + ((y - y0) / (y1 - y0)) * (x1 - x0);
    m.slab("black", ([[at(1.25) - nx, 1.25], [at(1.25) + nx, 1.25], [at(2.68) + nx, 2.68], [at(2.68) - nx, 2.68]] as Pt[]).map(onSide(t, s, 1.06)), [0, 0, -s * 0.03]);
    for (const y of [1.28, 1.6, 1.98, 2.36]) m.rod("black", [t.X(at(y)), y, s * 1.05], [t.X(at(y)), y, s * 1.51], 0.022, 4, false);
  });
}

/** The ladder up to the smokebox door: white-faced stiles and two treads before the saddle. */
function middleLadder(t: Steam): void {
  const m = t.m;
  m.scope("middle ladder", () => {
    const [x0, y0, x1, y1] = [1.0, PLATFORM, 1.72, 2.42];
    for (const s of [-1, 1]) {
      const P = (x: number, y: number, z: number): Vec3 => [t.X(x), y, s * z];
      m.slab("white", [P(x0, y0, 0.605), P(x0, y0, 0.665), P(x1, y1, 0.685), P(x1, y1, 0.625)], [-0.012, 0, 0]);
      m.slab("black", [P(x0 + 0.016, y0, 0.605), P(x0 + 0.016, y0, 0.665), P(x1 + 0.016, y1, 0.685), P(x1 + 0.016, y1, 0.625)], [-0.08, 0, 0]);
    }
    for (const y of [1.58, 2.02]) { const x = x0 + ((y - y0) / (y1 - y0)) * (x1 - x0); t.box("black", x - 0.02, x + 0.2, y - 0.02, y + 0.012, -0.625, 0.625); }
  });
}

// --- the boiler, the casing over it and the tanks -----------------------------------------------

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => {
    // blue down to where the tanks hide it, black below
    const [X0, X1] = [t.X(BARREL0), t.X(11.32)];
    const s0 = circle(R);
    for (let i = 0; i < N; i++) {
      const w = -((i + 0.5) / N) * Math.PI * 2;
      const [p, q] = [s0[i]!, s0[(i + 1) % N]!];
      if (Math.sin(w) > 0.75) continue;
      m.facets(Math.sin(w) < -0.35 ? "black" : "paint", [[X0, p[1], p[0]], [X0, q[1], q[0]], [X1, q[1], q[0]], [X0, p[1], p[0]], [X1, q[1], q[0]], [X1, p[1], p[0]]], [0, Math.sin(w), Math.cos(w)]);
    }
    // the ring of plate joints, the firebox's band
    for (const x of [6.85, 10.2]) for (const s of [-1, 1]) {
      const run = [3.92, 3.7, 3.4, 3.1].map((y): [number, number, number] => [x, y, s * (skin(y) + 0.002)]);
      pipe(t, x > 10 ? "black" : "seam", run, x > 10 ? 0.022 : 0.01, 3);
    }
  });
  m.scope("firebox", () => {
    t.box("black", 9.95, 12.7, 1.35, 2.5, -0.85, 0.85);
    t.box("black", 10.2, 12.6, 0.62, 1.35, -0.62, 0.62);
  });
  m.scope("chimney", () => {
    m.emit("smoke", [t.X(2.97), 4.5, 0], 0.26);
    // the double exhaust's long oval mouth between the casing's plates
    turned(t, "smokebox", 2.97, 0, [[0.34, 4.28], [0.31, 4.4], [0.31, 4.47], [0.26, 4.5]], 12, 0.34);
    sheet(t, "inside", ([u, v]) => [t.X(2.97) + u + Math.sign(u) * 0.17, 4.503, v], ngon(14, 0.225, Math.PI / 14, 0, 0) as Pt[], [0, 1, 0]);
  });
  m.scope("top casing", () => {
    const { half, foot, z, x1 } = CASING;
    // two plates beside the chimney, rounded off in front, black within
    const o: Pt[] = [[1.8, 4.2], [1.84, 4.32], [1.97, 4.42], [2.2, 4.46], [BARREL0, 4.46], [BARREL0, foot], [1.95, foot]];
    for (const s of [-1, 1]) {
      const at = (off: number): Place => ([x, y]) => [t.X(x), y + off * 0.36, s * (half + ((4.46 - y) / (4.46 - foot)) * (z - half) + off)];
      m.slab("paint", o.map(at(0)), [0, -0.006, -s * 0.016]);
      sheet(t, "black", at(-0.021), o, [0, -0.3, -s]);
      for (const x of [2.35, 3.8]) t.box("black", x, x + 0.03, 4.36, 4.39, s * 0.3, s * 0.68);
    }
    const sec = (top: number, dz = 0): Pt[] => mirrored([[z + dz, foot], [half + dz, top]]);
    t.section("paint", BARREL0, 4.6, sec(4.463, 0.004));
    t.section("paint", 4.6, x1, sec(CASING.top));
    // the sheets' joints
    for (const x of [5.05, 6.0, 7.12, 8.17, 9.22, 10.4]) {
      const o = mirrored([[z + 0.003 - (z - half) * 0.02, foot + 0.01], [half + 0.003, CASING.top + 0.003]]);
      hoop(t, "seam", x, o, x + 0.014, o);
    }
  });
  m.scope("mountings", () => {
    for (const s of [-1, 1]) {
      // the stop valve with its lagged pipe down the flank
      const vz = 0.78;
      t.sideBox("cast", s, 5.2, 5.38, 4.2, 4.36, vz - 0.02, vz + 0.12);
      if (s > 0) handWheel(t, s, 5.12, 4.32, vz + 0.12, 0.09); else m.rod("rodRed", [t.X(5.0), 4.36, s * (vz + 0.05)], [t.X(5.22), 4.3, s * (vz + 0.05)], 0.02, 4);
      pipe(t, "black", [[5.3, 4.22, s * 0.86], [5.34, 3.95, s * (skin(3.95) + 0.05)], [5.38, 3.6, s * (skin(3.6) + 0.05)], [5.4, 3.12, s * (skin(3.12) + 0.05)]], 0.045, 4);
      // the pipes along the foot of the boiler
      pipe(t, "fitting", [[2.95, 3.34, s * (R + 0.04)], [4.2, 3.3, s * (R + 0.05)], [6.0, 3.24, s * (R + 0.05)], [9.3, 3.13, s * (R + 0.05)], [9.55, 3.02, s * (R + 0.05)]], 0.026, 3);
      pipe(t, "black", [[3.0, 3.2, s * (R + 0.05)], [9.0, 3.08, s * (R + 0.07)]], 0.045, 4);
      // the lubricator on the casing with its fan of thin pipes behind a tread
      t.sideBox("black", s, 8.4, 8.8, 4.08, 4.17, 0.8, 0.93);
      for (let i = 0; i < 4; i++) { const x = 8.45 + i * 0.1; m.rod("paint", [t.X(x), 4.1, s * 0.87], [t.X(x), 3.62, s * (skin(3.62) + 0.03)], 0.014, 3, false); m.rod("paint", [t.X(x), 3.62, s * (skin(3.62) + 0.03)], [t.X(x), 3.12, s * (skin(3.12) + 0.03)], 0.014, 3, false); }
      for (const [a, b, y] of [[8.15, 8.98, 3.53], [10.4, 11.1, 3.58]] as const) {
        t.sideBox("black", s, a, b, y - 0.012, y + 0.012, 1.02, 1.24);
        for (const x of [a + 0.08, b - 0.12]) for (const e of [-1, 1]) m.facets("black", [[t.X(x) + e * 0.004, y - 0.01, s * 1.22], [t.X(x) + e * 0.004, y - 0.01, s * 1.0], [t.X(x) + e * 0.004, y - 0.16, s * 1.02]], [e, 0, 0]);
      }
      // wash-out plugs, the handrail in two lengths
      for (const x of [5.12, 9.2, 9.88, 10.42]) { const y = x < 6 ? 3.72 : 3.88; const w = skin(y); m.rod("paint", [t.X(x), y, s * (w - 0.03)], [t.X(x), y + 0.02, s * (w + 0.035)], 0.08, 6, false); sheet(t, "paint", ([u, v]) => [t.X(x) + u, y + 0.02 + v, s * (w + 0.035)], ngon(6, 0.08, 0, 0, 0) as Pt[], [0, 0, s]); }
      for (const [a, b] of [[3.75, 7.1], [7.6, 9.75]] as const) {
        const [y, hz] = [3.92, skin(3.92) + 0.09];
        m.rod("fitting", [t.X(a), y, s * hz], [t.X(b), y, s * hz], 0.016, 3);
        for (const x of [a + 0.1, b - 0.1]) m.rod("fitting", [t.X(x), y, s * hz], [t.X(x), y - 0.08, s * (skin(3.84) - 0.01)], 0.014, 3, false);
      }
      // the lagged pipe from the casing into the cab's front
      pipe(t, "black", [[10.62, 4.28, s * 0.74], [10.66, 4.12, s * 0.88], [10.85, 3.98, s * 0.98], [11.3, 3.92, s * 1.06]], 0.045, 4);
    }
  });
}

/** A black vent slot with its deep upper edge, on the plane |z| = z of side s. */
function slots(t: Steam, s: number, x0: number, z: number, y: readonly number[]): void {
  for (const v of y) {
    sheet(t, "inside", onSide(t, s, z + 0.004), [[x0, v - 0.06], [x0 + 0.29, v - 0.06], [x0 + 0.29, v + 0.06], [x0, v + 0.06]], [0, 0, s]);
    sheet(t, "seam", onSide(t, s, z + 0.006), [[x0, v + 0.045], [x0 + 0.29, v + 0.045], [x0 + 0.29, v + 0.065], [x0, v + 0.065]], [0, 0, s]);
  }
}

function tanks(t: Steam): void {
  const m = t.m;
  const { x0, x1, y0, white, top, half } = TANK;
  m.scope("side tanks", () => {
    for (const s of [-1, 1]) {
      // plan with the front corner rounded; a tank reaches in to the boiler
      const plan = wound(([[x0, 0.72], [x0, half - 0.14], [x0 + 0.04, half - 0.04], [x0 + 0.14, half], [x1, half], [x1, 0.72]] as Pt[]).map(([x, z]): [number, number] => [t.X(x), s * z]));
      m.prism("white", plan, y0, white, false);
      m.prism("paint", plan, white, top);
      m.facets("black", plan.flatMap((q, i, o) => (i < 2 ? [] : [o[0]!, o[i - 1]!, q])).map(([x, z]): Vec3 => [x, y0, z]), [0, -1, 0]);
      const at = onSide(t, s, half + 0.004);
      line(t, "lining", at, [0, 0, s], [[4.02, 2.025], [11.22, 2.025], [11.22, 2.965], [4.02, 2.965]], 0.018, { closed: true });
      for (const x of [6.06, 8.59]) line(t, "seam", onSide(t, s, half + 0.007), [0, 0, s], [[x, y0], [x, top]], 0.014);
      // the rivets beside the joints and along the crown
      const heads: Vec3[] = [];
      const rivet = (x: number, y: number) => { const [d, Z] = [0.013, half + 0.002]; const q: Vec3[] = [[t.X(x) - d, y - d, s * Z], [t.X(x) + d, y - d, s * Z], [t.X(x) + d, y + d, s * Z], [t.X(x) - d, y + d, s * Z]]; heads.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!); };
      for (const x of [6.1, 8.63, 11.25]) for (let i = 0; i < 5; i++) rivet(x, 2.1 + i * 0.2);
      m.facets("seam", heads, [0, 0, s]);
      slots(t, s, 10.74, half, [2.73, 2.38, 2.1]);
    }
  });
}

// --- the cab and the bunker ---------------------------------------------------------------------

const sideAt = (y: number): number => TANK.half - (Math.max(0, y - CAB.sill) / (CAB.eave - CAB.sill)) * (TANK.half - EAVE_Z);
/** The cab roof's right half: the eave, the curve up to the vent strip, the flat crown. */
const ROOF: Pt[] = [[1.45, 3.86], [1.36, 3.96], [1.16, 4.09], [0.92, 4.2], [0.76, 4.25], [0.76, 4.43]];

function cab(t: Steam): void {
  const m = t.m;
  const { x1, post, sill, eave } = CAB;
  const x0 = TANK.x1;
  const T = 0.03;
  const half = TANK.half;
  const on = (s: number, off: number): Place => ([x, y]) => [t.X(x), y, s * (sideAt(y) + off)];
  m.scope("cab", () => {
    for (const s of [-1, 1]) {
      m.scope("sheets", () => {
        t.sideBox("white", s, x0, x1, TANK.y0, TANK.white, half - 0.06, half);
        panel(t, "paint", s, [[x0, TANK.white], [12.93, TANK.white], [12.93, sill], [x0, sill]], half, T);
        panel(t, "paint", s, [[12.93, TANK.white], [x1, TANK.white], [x1, sill], [12.93, sill]], half - 0.02, T);
        m.slab("paint", ([[x0, sill], [post, sill], [post, eave], [x0, eave]] as Pt[]).map(on(s, 0)), [0, 0, -s * T]);
        // the sheet's foot behind the door rests on the bunker
        panel(t, "paint", s, [[x1, TANK.top], [post, TANK.top], [post, sill], [x1, sill]], half, T);
      });
      m.scope("side windows", () => {
        const pane = (a: number, b: number, y0: number, y1: number, frame: string) => {
          const o: Pt[] = [[a, y0], [b, y0], [b, y1], [a, y1]];
          line(t, frame, on(s, 0.005), [0, 0, s], o, 0.04, { closed: true });
          sheet(t, "glass", on(s, 0.007), o, [0, 0, s]);
          sheet(t, "glass", on(s, -T - 0.004), o, [0, 0, -s]);
        };
        pane(11.42, 11.99, 3.24, 3.8, "seam");
        pane(12.19, 12.78, 3.24, 3.8, "seam");
        pane(12.95, 13.47, 3.22, 3.8, "seam");
        m.rod("black", [t.X(11.38), 3.15, s * (half + 0.03)], [t.X(12.86), 3.15, s * (half + 0.03)], 0.013, 4);
      });
      m.scope("cab lining", () => {
        const at = onSide(t, s, half + 0.004);
        line(t, "lining", at, [0, 0, s], [[11.36, 2.01], [12.86, 2.01], [12.86, 3.09], [11.36, 3.09]], 0.018, { closed: true });
        line(t, "seam", onSide(t, s, half - 0.016), [0, 0, s], [[12.95, 2.0], [13.49, 2.0], [13.49, 3.1], [12.95, 3.1]], 0.014, { closed: true });
        // The widest parts: a three-sided rod turns a corner to the right and a flat side to the left, half
        // its radius short, so the left one stands that much further out.
        const zr = s * (half + 0.035 + (s < 0 ? 0.0065 : 0));
        for (const x of [12.93, 13.52]) rail(t, "black", [x, 1.95, zr], [x, 3.1, zr], [0, 0, -s * 0.04], 0.013);
        // the state arms over the number
        m.slab("plateFrame", rounded(-0.08, 0.08, -0.085, 0.085, 0.015, 1).map(([u, v]): Vec3 => [t.X(12.1) + u, 2.69 + v, s * (half + 0.014)]), [0, 0, -s * 0.03]);
        const arms: Place = ([u, v]) => [t.X(12.1) + u, 2.69 + v, s * (half + 0.017)];
        sheet(t, "plate", arms, [[-0.066, -0.07], [0.066, -0.07], [0.066, 0.07], [-0.066, 0.07]], [0, 0, s]);
        line(t, "plateText", ([u, v]) => { const p = arms([s * u, v]); return [p[0], p[1], p[2] + s * 0.004]; }, [0, 0, s], [[-0.03, -0.055], [0, -0.01], [-0.035, 0.02], [0, 0.05], [0.03, 0.01], [0.01, -0.02], [0.035, -0.05]], 0.02);
      });
      m.scope("cab front", () => {
        // the wall between tank and boiler with its tall round-ended window
        const sec: Pt[] = [[0.6, 2.9], [1.47, 2.9], [1.47, sill], [1.38, eave], [1.16, 4.06], [0.76, 4.22], [0.6, 4.22]];
        const wall: Place = ([z, y]) => [t.X(x0 + 0.02), y, s * z];
        m.slab("paint", sec.map(wall), [-0.03, 0, 0]);
        sheet(t, "inside", ([z, y]) => [t.X(x0 + 0.055), y, s * z], sec, [-1, 0, 0]);
        const w: Pt[] = [[1.12, 3.2], [1.2, 3.12], [1.3, 3.12], [1.37, 3.2], [1.34, 3.68], [1.28, 3.8], [1.2, 3.8], [1.12, 3.68]];
        line(t, "seam", ([z, y]) => [t.X(x0 + 0.014), y, s * z], [1, 0, 0], w, 0.03, { closed: true });
        sheet(t, "glass", ([z, y]) => [t.X(x0 + 0.012), y, s * z], w, [1, 0, 0]);
        // the hood flaring out behind the door with the rear lookout under it
        const r: Pt[] = [[1.1, 3.1], [1.47, 3.1], [1.38, eave], [1.1, 4.0]];
        m.slab("paint", r.map(([z, y]): Vec3 => [t.X(post), y, s * z]), [0.03, 0, 0]);
        const g: Pt[] = [[1.18, 3.22], [1.38, 3.22], [1.33, 3.72], [1.18, 3.76]];
        line(t, "seam", ([z, y]) => [t.X(post + 0.004), y, s * z], [-1, 0, 0], g, 0.03, { closed: true });
        sheet(t, "glass", ([z, y]) => [t.X(post + 0.006), y, s * z], g, [-1, 0, 0]);
        m.slab("paint", [[t.X(post - 0.02), 3.86, s * 1.42], [t.X(post + 0.2), 3.86, s * 1.42], [t.X(post + 0.2), 3.97, s * 1.05], [t.X(post - 0.02), 4.06, s * 1.05]], [0, 0.015, 0]);
      });
    }
    m.scope("roof", () => {
      const [a, b] = [11.2, post + 0.03];
      const th = 0.03;
      const last = ROOF.length - 1;
      for (const s of [-1, 1]) for (let i = 0; i < last; i++) {
        const [p, q] = [ROOF[i]!, ROOF[i + 1]!];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const n: Pt = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
        const P = (c: Pt, x: number, d: number): Vec3 => [t.X(x), c[1] - n[1] * d, s * (c[0] - n[0] * d)];
        const N: Vec3 = [0, n[1], s * n[0]];
        const four = (o: Vec3[], v: Vec3) => m.facets("paint", [o[0]!, o[1]!, o[2]!, o[0]!, o[2]!, o[3]!], v);
        four([P(p, a, 0), P(p, b, 0), P(q, b, 0), P(q, a, 0)], N);
        four([P(p, a, th), P(p, b, th), P(q, b, th), P(q, a, th)], [0, -N[1], -N[2]]);
        four([P(p, a, 0), P(p, a, th), P(q, a, th), P(q, a, 0)], [1, 0, 0]);
        four([P(p, b, 0), P(p, b, th), P(q, b, th), P(q, b, 0)], [-1, 0, 0]);
      }
      t.box("paint", a, b, 4.405, 4.43, -0.76, 0.76);
      t.box("inside", a + 0.02, a + 0.04, 4.2, 4.405, -0.74, 0.74);
      // the rain edge, the row of vent flaps under the crown's black lip
      for (const s of [-1, 1]) {
        t.sideBox("black", s, a, b, 3.845, 3.862, 1.42, 1.465);
        t.sideBox("black", s, a - 0.02, b, 4.425, 4.447, 0.72, 0.8);
        for (let i = 0; i < 7; i++) {
          const x = 11.42 + i * 0.335;
          sheet(t, "seam", ([u, v]) => [t.X(u), v, s * (0.795 - (v - 4.275) * 0.2)], [[x, 4.275], [x + 0.27, 4.275], [x + 0.27, 4.4], [x, 4.4]], [0, 0, s]);
        }
      }
    });
    m.scope("backhead", () => {
      // the cab's floor, the firebox end with its gauges, the wall to the bunker
      t.box("black", x0 + 0.05, x1, TANK.y0 + 0.01, TANK.y0 + 0.06, -1.44, 1.44);
      t.section("black", 11.4, 11.9, mirrored([[0.85, 1.93], [0.98, 2.7], [0.95, 3.5], [0.7, 3.95], [0.3, 4.1]]));
      t.section("inside", x1 - 0.02, x1 + 0.02, mirrored([[1.45, 1.93], [1.45, 3.12], [1.36, 3.84], [0.74, 4.2]]));
    });
  });
}

function bunker(t: Steam): void {
  const m = t.m;
  const { x0, x1, y0, white, corner: c } = BUNKER;
  const { half, top } = TANK;
  // the plan's right half from the cab round the rear corner
  const arc = [90, 60, 30, 0].map((d): Pt => { const a = (d * Math.PI) / 180; return [x1 - c + c * Math.cos(a), half - c + c * Math.sin(a)]; });
  const plan = (g = 0): Ring => {
    const r: Pt[] = [[x0, half + g], ...arc.map(([x, z]): Pt => [x + (x > x1 - c ? g : 0), z + g * 0.8])];
    return wound([...r, ...[...r].reverse().map(([x, z]): Pt => [x, -z])].map(([x, z]): [number, number] => [t.X(x), z]));
  };
  m.scope("bunker", () => {
    m.prism("white", plan(), y0, white, false);
    m.prism("paint", plan(), white, top);
    m.facets("black", plan().flatMap((q, i, o) => (i < 2 ? [] : [o[0]!, o[i - 1]!, q])).map(([x, z]): Vec3 => [x, y0, z]), [0, -1, 0]);
    for (const s of [-1, 1]) {
      const at = onSide(t, s, half + 0.004);
      // the red line ends on the rear wall, beside the ladders
      line(t, "lining", at, [0, 0, s], [[x1 - c, 1.455], [13.57, 1.455], [13.57, 2.975], [x1 - c, 2.975]], 0.018);
      for (const y of [1.455, 2.975]) for (let i = 0; i + 1 < arc.length; i++) {
        const [p, q] = [arc[i]!, arc[i + 1]!];
        const n: Pt = [(p[0] + q[0]) / 2 - (x1 - c), (p[1] + q[1]) / 2 - (half - c)];
        const l = Math.hypot(n[0], n[1]);
        const P = (k: Pt, v: number): Vec3 => [t.X(k[0] + (n[0] / l) * 0.004), v, s * (k[1] + (n[1] / l) * 0.004)];
        m.facets("lining", [P(p, y - 0.009), P(q, y - 0.009), P(q, y + 0.009), P(p, y - 0.009), P(q, y + 0.009), P(p, y + 0.009)], [-n[0], 0, s * n[1]]);
      }
      line(t, "lining", onEnd(t, -1, x1, 0.004), [-1, 0, 0], [[s * (half - c), 1.455], [s * 1.13, 1.455], [s * 1.13, 2.975], [s * (half - c), 2.975]], 0.018);
      slots(t, s, 13.98, half, [2.73, 2.38, 2.02]);
      // the hinged lid over the filler, the lettering's block
      panel(t, "paint", s, [[14.6, y0 + 0.02], [15.13, y0 + 0.02], [15.13, 1.62], [14.6, 1.62]], half + 0.014, 0.02);
      panel(t, "white", s, [[14.6, y0 + 0.012], [15.13, y0 + 0.012], [15.13, white], [14.6, white]], half + 0.018, 0.02);
      t.sideBox("paint", s, 14.55, 15.18, 1.62, 1.65, half - 0.01, half + 0.03);
      for (let i = 0; i < 5; i++) sheet(t, "white", at, ((a, b): Pt[] => [[a, b], [14.04, b], [14.04, b + 0.018], [a, b + 0.018]])(13.78 + (i ? 0.12 : 0), 1.85 - i * 0.045), [0, 0, s]);
    }
    rear(t);
  });
  m.scope("bunker top", () => {
    const { x1: e, top: h, half: a, foot: b } = CROWN;
    // the plates rise to the casing's height; the coal lies in the open top
    for (const s of [-1, 1]) {
      // a source point on the leaning plate, `off` proud of it
      const P = (x: number, y: number, off = 0): Vec3 => { const u = (y - top) / (h - top); return [x, y + off * 0.27, s * (b + u * (a - b) + off)]; };
      m.slab("paint", [P(CAB.x1, top), P(e, top), P(e, h), P(CAB.x1, h)].map(([x, y, z]): Vec3 => [t.X(x), y, z]), [0, 0, -s * 0.03]);
      // the long rail under the crown, the loop beside the cab
      rail(t, "seam", P(14.25, 4.26, 0.07), P(15.85, 4.26, 0.07), [0, -0.02, -s * 0.07], 0.016);
      rail(t, "seam", P(14.0, 3.35, 0.07), P(14.0, 3.72, 0.07), [0, -0.02, -s * 0.07], 0.014);
    }
    const wall = ([z, y]: Pt): Vec3 => [t.X(e), y, z];
    m.slab("paint", ([[-b, top], [b, top], [a, h], [-a, h]] as Pt[]).map(wall), [0.03, 0, 0]);
    t.box("coal", CAB.post, e - 0.03, 4.28, 4.33, -0.66, 0.66);
    lumps(t);
    const at = onEnd(t, -1, e, 0.004);
    line(t, "lining", at, [-1, 0, 0], [[-0.955, 3.05], [-0.6, 4.375], [0.6, 4.375], [0.955, 3.05]], 0.018);
    sheet(t, "inside", at, [[-0.14, 3.66], [0.14, 3.66], [0.14, 3.79], [-0.14, 3.79]], [-1, 0, 0]);
    for (const s of [-1, 1]) {
      rail(t, "seam", [e + 0.07, h - 0.02, s * 0.2], [e + 0.07, h - 0.02, s * 0.5], [-0.07, -0.04, 0], 0.015);
      rail(t, "seam", [e + 0.07, 3.55, s * 0.9], [e + 0.07, 4.05, s * 0.76], [-0.08, 0, -s * 0.02], 0.015);
    }
  });
}

/** The coal showing over the bunker's rim: pyramids of a fixed pattern, highest behind the cab. */
function lumps(t: Steam): void {
  const pts: Vec3[] = [];
  const at = (i: number, j: number): Vec3 => {
    const k = ((i * 37 + j * 61) % 17) / 17;
    const rim = i === 0 || i === 10 || j === 0 || j === 3;
    return [t.X(13.9 + i * 0.228), rim ? 4.336 : 4.39 + 0.13 * k * (i < 6 ? 1 : 0.4), -0.56 + j * 0.373 + (rim ? 0 : (k - 0.5) * 0.1)];
  };
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; pts.push(a, b, c, a, c, d); }
  t.m.scope("coal", () => t.m.facets("coalLump", pts, [0, 1, 0]));
}

/** The rear wall: two ladders arching over its rim, the doors to the stoker, the lamps on brackets. */
function rear(t: Steam): void {
  const m = t.m;
  const x = BUNKER.x1;
  m.scope("rear ladders", () => {
    for (const s of [-1, 1]) {
      for (const z of [0.4, 0.78]) {
        const run: Array<[number, number, number]> = [[x, 1.72, s * z], [x + 0.13, 1.72, s * z], [x + 0.13, 3.1, s * z], [x + 0.05, 3.24, s * z], [x - 0.07, 3.22, s * z], [x - 0.12, 3.02, s * z]];
        pipe(t, "seam", run, 0.024, 3);
      }
      for (const y of [1.74, 2.08, 2.42, 2.76, 3.08]) m.rod("seam", [t.X(x + 0.13), y, s * 0.4], [t.X(x + 0.13), y, s * 0.78], 0.017, 3, false);
    }
  });
  m.scope("rear doors", () => {
    const at = onEnd(t, -1, x, 0.004);
    line(t, "seam", at, [-1, 0, 0], [[-0.34, 1.85], [0.34, 1.85], [0.34, 2.88], [-0.34, 2.88]], 0.012, { closed: true });
    line(t, "seam", at, [-1, 0, 0], [[0, 1.85], [0, 2.88]], 0.012);
    for (const z of [-0.07, 0.07]) rail(t, "black", [x + 0.04, 2.28, z], [x + 0.04, 2.42, z], [-0.04, 0, 0], 0.01);
    for (const [z, y] of [[0, 1.87], [0, 2.86], [-0.32, 2.05], [-0.32, 2.7], [0.32, 2.05], [0.32, 2.7]] as const) sheet(t, "black", onEnd(t, -1, x, 0.012), [[z - 0.03, y - 0.035], [z + 0.03, y - 0.035], [z + 0.03, y + 0.035], [z - 0.03, y + 0.035]], [-1, 0, 0]);
  });
  for (const s of [-1, 1]) {
    drumLamp(t, -1, x + 0.24, 1.55, s * 0.9, 1.4);
    m.scope("lamp bracket", () => t.sideBox("paint", s, x - 0.002, x + 0.26, 1.375, 1.4, 0.76, 1.04));
  }
}

// --- below the board ----------------------------------------------------------------------------

function below(t: Steam): void {
  const m = t.m;
  m.scope("frames", () => {
    t.box("frame", 3.2, 10.2, 0.66, 1.5, -0.44, 0.44);
    t.box("frame", 12.6, 16.6, 0.95, 1.29, -0.55, 0.55);
    t.box("black", 4.1, 10.1, 1.5, 2.35, -0.6, 0.6);
  });
  m.scope("motion bracket", () => {
    for (const s of [-1, 1]) {
      // the light grey beam from the cylinder to the bracket behind the first driver
      t.sideBox("cast", s, 4.51, 6.2, 1.55, 1.74, 1.03, 1.1);
      t.sideBox("cast", s, 4.01, 6.0, 1.42, 1.47, 1.3, 1.34);
      for (const x of [5.62, 6.0]) t.sideBox("cast", s, x, x + 0.08, 1.42, TANK.y0, 1.28, 1.36);
      panel(t, "white", s, [[6.12, 1.42], [6.22, 1.2], [6.32, 1.2], [6.32, TANK.y0], [6.0, TANK.y0], [6.0, 1.6]], 1.4, 0.03);
      t.sideBox("white", s, 6.2, 6.29, 0.52, 1.25, 1.37, 1.41);
      // the oiler's plank with its white edge
      t.sideBox("black", s, 3.35, 6.36, 0.5, 0.535, 1.2, 1.44);
      t.sideBox("white", s, 3.33, 6.38, 0.49, 0.545, 1.44, 1.456);
    }
  });
  m.scope("injectors", () => {
    for (const s of [-1, 1]) {
      // the thick lagged pipe sweeping down past the last driver to the injector's white valves
      pipe(t, "black", [[9.75, 1.86, s * 1.18], [9.95, 1.6, s * 1.26], [10.18, 1.2, s * 1.3], [10.4, 0.97, s * 1.3], [10.75, 0.88, s * 1.3], [11.98, 0.85, s * 1.3]], 0.085, 5);
      pipe(t, "black", [[10.6, 1.86, s * 1.1], [10.75, 1.62, s * 1.2], [11.1, 1.52, s * 1.24], [12.1, 1.55, s * 1.24]], 0.05, 4);
      lying(t, "white", s * 1.28, 0.85, [[0.12, 11.95], [0.12, 12.03], [0.07, 12.06], [0.07, 12.9]], 6);
      for (const [x, y0, y1, r] of [[12.2, 0.62, 1.02, 0.07], [12.45, 0.52, 1.12, 0.06], [12.78, 0.6, 1.02, 0.085]] as const) m.rod("white", [t.X(x), y0, s * 1.28], [t.X(x), y1, s * 1.28], r, 5);
      m.rod("white", [t.X(12.42), 1.1, s * 1.28], [t.X(12.22), 1.68, s * 1.24], 0.018, 3, false);
      m.rod("white", [t.X(12.76), 1.02, s * 1.28], [t.X(12.48), 1.68, s * 1.24], 0.018, 3, false);
      pipe(t, "black", [[12.45, 0.54, s * 1.27], [12.5, 0.36, s * 1.26], [12.85, 0.36, s * 1.15]], 0.055, 5);
      t.sideBox("black", s, 11.35, 13.5, 1.55, 1.585, 1.4, 1.44);
      for (const x of [12.62, 12.86]) m.rod("cast", [t.X(x), 1.74, s * 1.0], [t.X(x), 1.74, s * 1.4], 0.11, 6);
    }
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      for (const x of [12.94, 13.4]) t.sideBox("black", s, x, x + 0.035, 0.44, TANK.y0, 1.41, 1.45);
      for (const y of [0.45, 0.72, 1.0, 1.28, 1.56]) m.slab("black", [[t.X(12.975), y, s * 1.45], [t.X(13.4), y, s * 1.45], [t.X(13.4), y, s * 1.24], [t.X(12.975), y, s * 1.24]], [0, 0.028, 0]);
    }
  });
  m.scope("under the bunker", () => {
    for (const s of [-1, 1]) {
      lying(t, "cast", s * 1.24, 1.02, [[0.08, 14.46], [0.135, 14.51], [0.135, 15.08], [0.08, 15.13]], 8);
      for (const x of [14.62, 14.96]) m.rod("cast", [t.X(x), 1.12, s * 1.24], [t.X(x), 1.29, s * 1.24], 0.025, 4, false);
      t.sideBox("cast", s, 14.3, 14.42, 0.92, 1.08, 1.18, 1.28);
      pipe(t, "cast", [[14.4, 1.05, s * 1.22], [14.2, 1.06, s * 1.24], [14.1, 0.98, s * 1.24]], 0.02, 4);
      m.rod("cast", [t.X(13.68), 1.17, s * 1.24], [t.X(13.94), 1.17, s * 1.24], 0.045, 6);
      m.rod("cast", [t.X(13.8), 0.86, s * 1.24], [t.X(13.8), 1.17, s * 1.24], 0.03, 5);
    }
  });
}

// --- cylinders, motion, trucks ------------------------------------------------------------------

/** The kit's cylinder reaches to the gland, so that its crosshead runs where the photographs have it. */
const CYL = { x0: 2.3, x1: 3.95, y: 0.83, r: 0.34 };
const CHEST = 1.34;
const CASE = [2.36, 3.3] as const;
/** The blue casing over chest and cylinder, from the frame round: (out, up). */
const CASE_RING: Pt[] = [[0.6, 0.46], [1.1, 0.46], [1.32, 0.55], [1.45, 0.74], [1.49, 1.0], [1.49, 1.36], [1.44, 1.49], [1.33, 1.55], [0.6, 1.55]];

function dressing(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number) => c.x1 + CYL.x0 - x;
  const [a, b] = CASE;
  const shim = new Steam({}, c.x1 + CYL.x0, m);
  const sec: Ring = CASE_RING.map(([z, y]): [number, number] => [s * z, y]);
  m.sweep("paint", "x", sec, X(b), sec, X(a));
  const flank = (y: number): number => {
    for (let i = 2; i < CASE_RING.length; i++) { const [p, q] = [CASE_RING[i - 1]!, CASE_RING[i]!]; if (y <= q[1]) return p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]); }
    return 1.33;
  };
  const at = (off: number): Place => ([x, y]) => [X(x), y + (y > 1.4 ? off : y < 0.7 ? -off : 0), s * (flank(y) + off)];
  // the red line, stepping in round the two plugs at the upper corners
  const [l, r] = [a + 0.05, b - 0.05];
  const path: Pt[] = [[l, 0.57], [l, 0.74], [l, 1.0], [l, 1.21], [l + 0.09, 1.24], [l + 0.12, 1.34], [l + 0.09, 1.42], [l + 0.02, 1.46], [l + 0.02, 1.5], [r - 0.02, 1.5], [r - 0.02, 1.46], [r - 0.09, 1.42], [r - 0.12, 1.34], [r - 0.09, 1.24], [r, 1.21], [r, 1.0], [r, 0.74], [r, 0.57]];
  line(shim, "lining", at(0.006), [0, 0, s], path, 0.018);
  for (const x of [l + 0.045, r - 0.045]) m.rod("seam", [X(x), 1.335, s * 1.47], [X(x), 1.335, s * 1.515], 0.045, 8);
  // the lid with the maker's plate, its hinges
  line(shim, "seam", at(0.005), [0, 0, s], [[2.6, 0.92], [3.08, 0.92], [3.08, 1.23], [2.6, 1.23]], 0.01, { closed: true });
  for (const x of [2.68, 2.98]) sheet(shim, "seam", at(0.008), [[x, 1.21], [x + 0.06, 1.21], [x + 0.06, 1.26], [x, 1.26]], [0, 0, s]);
  sheet(shim, "plate", at(0.012), [[2.69, 1.01], [2.99, 1.01], [2.99, 1.17], [2.69, 1.17]], [0, 0, s]);
  line(shim, "plateFrame", at(0.014), [0, 0, s], [[2.69, 1.01], [2.99, 1.01], [2.99, 1.17], [2.69, 1.17]], 0.012, { closed: true });
  for (const [w, y] of [[0.11, 1.135], [0.07, 1.09], [0.05, 1.045]] as const) sheet(shim, "plateText", at(0.016), [[2.84 - w, y - 0.007], [2.84 + w, y - 0.007], [2.84 + w, y + 0.007], [2.84 - w, y + 0.007]], [0, 0, s]);
  const drum = (mt: string, y: number, z: number, rows: readonly Pt[], n: number) => {
    for (let i = 0; i + 1 < rows.length; i++) m.sweep(mt, "x", ngon(n, rows[i]![0], Math.PI / n, s * z, y), X(rows[i]![1]), ngon(n, rows[i + 1]![0], Math.PI / n, s * z, y), X(rows[i + 1]![1]), i + 2 === rows.length);
  };
  // light grey covers: the valve chest's stepped drums before and behind, the cylinder's under them
  drum("cast", CHEST, 1.24, [[0.2, 2.38], [0.2, 2.16], [0.12, 2.12], [0.11, 2.04]], 9);
  drum("cast", CHEST, 1.24, [[0.035, 2.05], [0.035, 1.84]], 4);
  drum("cast", CHEST, 1.24, [[0.2, 3.28], [0.2, 3.46], [0.15, 3.55], [0.09, 3.72], [0.09, 3.985]], 9);
  drum("cast", CYL.y, 1.1, [[0.355, 2.38], [0.355, 2.29], [0.31, 2.25]], 12);
  drum("cast", 0.62, 1.2, [[0.05, 2.27], [0.05, 2.14]], 6);
  drum("rust", CYL.y, 1.1, [[0.35, 3.28], [0.35, 3.35]], 12);
  drum("cast", CYL.y, 1.12, [[0.2, 3.34], [0.17, 3.44], [0.1, 3.62]], 8);
  // the broad blue steam pipe leaning in from the casing to the smokebox
  const [p, q] = [ngon(10, 0.17, 0, X(2.86), s * 1.2), ngon(10, 0.17, 0, X(2.86), s * 0.95)];
  m.loft("paint", p, 1.5, q, 2.85, false);
  m.loft("paint", ngon(10, 0.2, 0, X(2.86), s * 1.2), 1.54, ngon(10, 0.19, 0, X(2.86), s * 1.195), 1.6, true);
  // the drain cocks' pipe, the brake hangers before the drivers
  m.rod("fitting", [X(2.4), 0.4, s * 1.12], [X(3.3), 0.4, s * 1.12], 0.018, 4);
  for (const x of COUPLED) {
    const h = x - 0.92;
    m.rod("cast", [X(h), 0.28, s * 0.77], [X(h - 0.02), 1.12, s * 0.77], 0.05, 4);
  }
}

/** The four red plates: under the headlight, below the state arms on both cab sides, high on the bunker. */
function numbers(t: Steam): void {
  t.m.scope("numbers", () => {
    csdNumberPlate(t, { end: 1, x: 1.0 }, 2.905, CSD477_NUMBER, { w: 0.59, h: 0.205 });
    for (const s of [-1, 1]) csdNumberPlate(t, { side: s, x: 12.1, z: TANK.half }, 2.43, CSD477_NUMBER, { w: 0.575, h: 0.2 });
    csdNumberPlate(t, { end: -1, x: CROWN.x1 }, 4.08, CSD477_NUMBER, { w: 0.59, h: 0.205 });
  });
}

/** A bogie's cast frame between its wheels; the rear one's side beam sags between the axles in plain sight. */
function truck(t: Steam, f: { x0: number; x1: number }): void {
  const [a, b] = f.x0 < 8 ? LEAD as [number, number] : TRAIL as [number, number];
  const back = f.x0 > 8;
  for (const s of [-1, 1]) {
    for (const o of [[[a - 0.35, 0.5], [a + 0.5, 0.36], [a + 0.5, 0.66], [a - 0.35, 0.68]], [[a + 0.5, 0.26], [b - 0.5, 0.26], [b - 0.5, 0.58], [a + 0.5, 0.58]], [[b - 0.5, 0.36], [b + 0.35, 0.5], [b + 0.35, 0.68], [b - 0.5, 0.66]]] as Pt[][]) for (const [z, k] of [[0.645, 1], [0.612, -1]] as const) sheet(t, "cast", onSide(t, s, z), o, [0, 0, k * s]);
    if (back) {
      const y = (k: number) => 0.62 - 0.26 * Math.sin(k * Math.PI);
      for (let i = 0; i < 4; i++) { const [k, l] = [i / 4, (i + 1) / 4]; const x = (u: number) => a + 0.4 + u * (b - a - 0.8); panel(t, "cast", s, [[x(k), y(k) - 0.2], [x(l), y(l) - 0.2], [x(l), y(l) + 0.06], [x(k), y(k) + 0.06]], 0.9, 0.06); }
      t.m.rod("cast", [t.X(a + 0.62), 0.2, s * 0.95], [t.X(b - 0.7), 0.3, s * 0.95], 0.035, 6);
      t.sideBox("cast", s, (a + b) / 2 - 0.12, (a + b) / 2 + 0.12, 0.4, 0.62, 0.64, 0.93);
    }
    t.sideBox("cast", s, b - 0.62, b - 0.54, 0.16, 0.6, 0.7, 0.8);
  }
  t.box("frame", (a + b) / 2 - 0.35, (a + b) / 2 + 0.35, 0.4, 0.85, -0.59, 0.59);
}

export function csd477Spec(): LocoSpec {
  return {
    title: "CSD 477.0",
    palette: csdPalette(PAINT, {
      door: { color: PAINT, roughness: 0.35 },
      // the joints and rails, a darker shade of the paint
      seam: { color: "#1d5b93", roughness: 0.5 },
      cast: { color: "#a4a7a6", roughness: 0.65 },
      frame: { color: "#5e6163", roughness: 0.75 },
      rust: { color: "#a8957a", roughness: 0.7 },
      bronze: { color: "#c09a5c", metallic: 0.2, roughness: 0.5 },
      bolt: { color: "#a3221d", roughness: 0.5 },
      guardRed: { color: "#c5312b", roughness: 0.55 },
      headMetal: { color: "#232426", roughness: 0.6 },
      coal: { color: "#17181a", roughness: 0.95 },
      coalLump: { color: "#2b2c2f", metallic: 0.1, roughness: 0.6 },
    }),
    heads: [0, LENGTH],
    beams: { front: false, rear: false },
    frame: { x0: 2.2, x1: 12.3, top: 1.45 },
    bogies: [{ x0: 1.2, x1: 4.45, y: 0.55 }, { x0: 12.9, x1: 16.1, y: 0.55 }],
    ownTruckFrames: true,
    drawOnTruckFrame: truck,
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: 0.88, spokes: 8 })),
        ...COUPLED.map((x) => ({ x, d: 1.625, spokes: 16 })),
        ...TRAIL.map((x) => ({ x, d: 0.88, spokes: 8 })),
      ],
      // the outside cylinders drive the second coupled axle; the inside one shows its covers only
      engines: [{ coupled: [2, 3, 4, 5], main: 3, cylinder: CYL, crank: 0.34, phase: -0.75, valveGear: true, trunnion: { x: 5.68, y: 1.36, foot: 0.42 }, valve: { x: 4.12, y: CHEST } }],
      leanWheels: true, hubCap: "cap", outerFacesOnly: true, ownCylinders: true,
      couplingMat: "rodRed", mainMat: "rodRed",
      cylinderZ: 1.12, reference: 2, wheelMaterial: "wheel",
      cylinderDressing: dressing,
    },
    number: { text: CSD477_NUMBER },
    extras: (t) => {
      smokebox(t);
      deflectors(t);
      front(t);
      boiler(t);
      tanks(t);
      cab(t);
      bunker(t);
      beam(t, -1, REAR_BEAM, LENGTH);
      below(t);
      numbers(t);
    },
  };
}

/** The distant model's spec: the same shapes as the kit's plain ones, which the LOD adapter draws in place of the extras. */
export function csd477LodSpec(): LocoSpec {
  const s = csd477Spec();
  return {
    ...s,
    // the red beam ahead says more from afar than the plate frames behind the wheels
    frame: undefined,
    beams: { rear: false, y0: 0.87, y1: 1.22, length: [BEAM, 0.63], half: 1.13 },
    boiler: { x0: DOOR.x, x1: 11.3, y: DOOR.y, r: R, smokebox: BARREL0 - DOOR.x },
    prisms: [
      { name: "side tanks", x0: TANK.x0, x1: TANK.x1, half: [[1.5, 1.87], [1.5, 3.03]] },
      { name: "bunker", x0: BUNKER.x0, x1: BUNKER.x1, half: [[1.5, 1.28], [1.5, 3.03]] },
      { name: "top casing", x0: 1.9, x1: CASING.x1, half: [[0.875, 3.94], [0.7, 4.44]] },
      { name: "bunker top", x0: CAB.post, x1: CROWN.x1, half: [[1.02, 3.03], [0.63, 4.43]] },
    ],
    cab: { x0: TANK.x1, x1: CAB.x1, half: [[1.5, 1.87], [1.5, 3.4], [0.74, 4.43]], roofY: CAB.eave, windows: [{ x0: 11.42, x1: 13.4, y0: 3.24, y1: 3.8 }] },
    deflectors: { outlines: [[[0.7, 2.92], [3.23, 3.12], [3.23, 4.08], [0.82, 4.08]]], z: 1.45 },
  };
}
