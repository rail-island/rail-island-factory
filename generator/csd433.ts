// The CSD 433.0 "Skaredy dablik" (1'D1' h2t, CKD 1948): the long level side tanks with
// the hollow over the motion, three round domes of one size, a stepped and undercut
// bunker, no deflectors. Two preserved engines: the default is 433.049 of the CD museum
// at Luzna (black, red wheels, the flat flared chimney, a big star on the door under a red
// hand wheel), "redLining" is 433.001 of Brno (black wheels, the round chimney, a headlight
// over the door, the running board's edge bright red). Drawn on the steam kit's running
// gear (steamLoco.ts, steamGear.ts) with a body of its own; plates, star and coupling are
// csdSteamParts.ts.
//
// Measured on five photographs whose cameras were solved together
// (assets/steam-433-0/SOURCES.md), scaled to the published
// 12,120 mm over the buffers, 1,150 and 880 mm wheels:
//   axles 1.61, 3.92, 5.32, 6.72, 8.12 and 10.59 m; boiler axis 2.85, radius 0.765;
//   domes 3.18, 4.60 and 6.02, crowns 4.10; chimney 1.60, 4.34 (flat) or 4.20 (round);
//   side tanks 2.10 - 7.78, 1.785 (from 5.45 rearward 1.47) - 2.73 m; cab to 10.42,
//   door 9.18 - 9.82, eave 3.70, crown 4.10; bunker to 11.70, below 2.10 to 11.45;
//   its upper part 0.90 out from 3.12, 3.66 high with boards to 3.90.
// See docs/models/recognisable-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads,
// y up from the rail top, z to its right.

import { ckdRoundel } from "./csd477.ts";
import { airReservoir, couplingAndHose, csdNumberPlate, csdPalette, doorX, grabRail, handWheel, onEnd, redStar, type SmokeboxDoor } from "./csdSteamParts.ts";
import { hoop, line, lying, onSide, panel, pipe, rounded, sheet, sideText, turned, type Place } from "./fr241pParts.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

/** What tells the two engines apart. */
interface Look {
  number: string;
  /** The museum engine: star, red wheels and rods, flat chimney, red-edged boiler bands. */
  museum: boolean;
}
const LOOKS: Record<string, Look> = {
  black: { number: "433.049", museum: true },
  redLining: { number: "433.001", museum: false },
};
export const csd433Number = (livery: string): string => LOOKS[livery]!.number;

const PAINT = "#27282c";
const LEAD = 1.61;
const COUPLED = [3.92, 5.32, 6.72, 8.12];
const TRAIL = 10.59;
const LENGTH = 12.12;
/** The outer faces of the two buffer beams. */
const BEAM = 0.65;
const REAR_BEAM = 11.49;

const DOOR: SmokeboxDoor = { x: 1.03, y: 2.85, ring: 0.765, r: 0.665, dish: 0.24 };
const R = 0.765;
const N = 24;
const SMOKEBOX_END = 2.48;
const circle = (r: number): Ring => ngon(N, r, 0, 0, DOOR.y);
/** The boiler's half width at height y. */
const skin = (y: number): number => Math.sqrt(Math.max(0.01, R ** 2 - (y - DOOR.y) ** 2));
const area = (r: Ring): number => r.reduce((a, [x, z], i) => { const [u, v] = r[(i + 1) % r.length]!; return a + x * v - u * z; }, 0);
/** A plan (x, z) as the kit's lofts want it: wound like ngon's, whichever side it was mirrored to. */
const wound = (r: Ring): Ring => (area(r) * area(ngon(4, 1)) > 0 ? r : [...r].reverse());

/** The side tanks: their foot ahead of the hollow and behind it. */
const TANK = { x0: 2.1, x1: 7.78, front: 1.785, foot: 1.47, top: 2.73, half: 1.525, inner: 0.86, back: 5.5 };
const CAB = { x0: TANK.x1, door: [9.18, 9.82] as const, post: 10.42, sill: 2.78, eave: 3.7 };
const EAVE_Z = 1.4;
const BUNKER = { x1: 11.7, low: 11.45, notch: 2.1, side: 2.8, z: 0.9, shoulder: 3.12, top: 3.66, boards: 3.9 };
const DOMES = [3.18, 4.6, 6.02];
const BOARD_Y = 1.76;

/** The lower half of tank, cab and bunker: straight sides on a rounded foot. */
const LOWER = (half: number, top: number): Pt[] => [[half - 0.12, TANK.foot], [half - 0.04, TANK.foot + 0.035], [half, TANK.foot + 0.12], [half, top]];

/** A thin sheet bent along a path in (z, y) and reaching from source x a to b, dark inside. */
function bent(t: Steam, mt: string, path: readonly Pt[], a: number, b: number | readonly number[], th = 0.0005): void {
  const X = (i: number) => (typeof b === "number" ? b : b[i]!);
  for (let i = 0; i + 1 < path.length; i++) {
    const [p, q] = [path[i]!, path[i + 1]!];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n: Pt = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
    for (const k of [0, 1]) {
      const P = (c: Pt, x: number): Vec3 => [t.X(x), c[1] - n[1] * th * k, c[0] - n[0] * th * k];
      const o = [P(p, a), P(q, a), P(q, X(i + 1)), P(p, X(i))];
      t.m.facets(k ? "inside" : mt, [o[0]!, o[1]!, o[2]!, o[0]!, o[2]!, o[3]!], k ? [0, -n[1], -n[0]] : [0, n[1], n[0]]);
    }
  }
}

/** A half round hood over a lamp's place on an end face, e the way it looks. */
function hood(t: Steam, e: number, x: number, z: number, y: number, r: number, len: number, drop = 0): void {
  const arc = [180, 144, 108, 72, 36, 0].map((d): Pt => { const a = (d * Math.PI) / 180; return [z + r * Math.cos(a), y + r * Math.sin(a)]; });
  const path: Pt[] = drop ? [[z - r, y - drop], ...arc, [z + r, y - drop]] : arc;
  bent(t, "smokebox", path, x + e * 0.003, x - e * len);
}

/** The big drum lamp the engines carry: housing with its side boxes and top vent, the lens in a rim, on a sheet foot down to `foot`. */
function drumLamp(t: Steam, e: number, x: number, y: number, z: number, foot: number, r = 0.125): void {
  const m = t.m;
  m.scope("lamp", () => {
    const rows: Pt[] = [[r, x + e * 0.02], [r, x + e * 0.2], [r * 0.7, x + e * 0.23]];
    lying(t, "black", z, y, e > 0 ? rows : rows.reverse(), 10);
    line(t, "rim", onEnd(t, e, x, -0.002), [e, 0, 0], ngon(10, r * 0.93, 0, z, y) as Pt[], r * 0.2, { closed: true });
    hoop(t, "rim", x + e * 0.002, ngon(10, r * 1.03, 0, z, y), x + e * 0.03, ngon(10, r * 1.03, 0, z, y));
    sheet(t, "lampHead", onEnd(t, e, x, -0.006), ngon(10, r * 0.86, 0, z, y) as Pt[], [e, 0, 0]);
    for (const s of [-1, 1]) t.box("black", x + e * 0.06, x + e * 0.19, y - r * 0.5, y + r * 0.5, z + s * r * 0.8, z + s * r * 1.22);
    t.box("black", x + e * 0.06, x + e * 0.18, y + r * 0.8, y + r * 1.25, z - r * 0.4, z + r * 0.4);
    pipe(t, "fitting", [[x + e * 0.12, y + r * 1.2, z - r * 0.7], [x + e * 0.12, y + r * 1.65, z - r * 0.5], [x + e * 0.12, y + r * 1.65, z + r * 0.5], [x + e * 0.12, y + r * 1.2, z + r * 0.7]], 0.008, 3);
    const w = r * 0.55;
    m.slab("black", [[t.X(x + e * 0.04), y - r * 0.75, z - w], [t.X(x + e * 0.04), y - r * 0.75, z + w], [t.X(x + e * 0.02), foot, z + w * 1.35], [t.X(x + e * 0.02), foot, z - w * 1.35]], [-e * 0.15, 0, 0]);
  });
}

// --- the front ----------------------------------------------------------------------------------

/** The domed door: two flat hinge straps on a rod at the engine's left, the hand wheel in the middle, on 433.049 before the star. */
function smokebox(t: Steam, look: Look): void {
  const m = t.m;
  const { x, y, r } = DOOR;
  const c = (k: number) => ngon(24, k, 0, 0, y);
  m.scope("smokebox", () => {
    hoop(t, "smokebox", x + 0.02, circle(R), SMOKEBOX_END, circle(R));
    hoop(t, "smokebox", x, c(R - 0.015), x + 0.02, c(R));
    hoop(t, "ring", x, c(r - 0.02), x + 0.0001, c(R - 0.015));
    // the saddle, flared to the apron in front
    t.box("smokebox", 1.2, 2.3, 1.7, 2.35, -0.6, 0.6);
    m.slab("smokebox", [[t.X(1.02), 1.78, -0.6], [t.X(1.02), 1.78, 0.6], [t.X(1.21), 2.18, 0.52], [t.X(1.21), 2.18, -0.52]], [-0.03, 0, 0]);
  });
  m.scope("smokebox door", () => {
    const rows = [1, 0.93, 0.7, 0.35];
    hoop(t, "door", x + 0.01, c(r), doorX(DOOR, r), c(r));
    for (let i = 0; i + 1 < rows.length; i++) hoop(t, "door", doorX(DOOR, rows[i]! * r), c(rows[i]! * r), doorX(DOOR, rows[i + 1]! * r), c(rows[i + 1]! * r), i + 2 === rows.length);
    for (const e of [-1, 1]) {
      // the strap follows the door from the rod toward the middle
      const dy = e * 0.29;
      const zs = [-0.24, -0.42, -0.55, -0.7];
      const at = (z: number, d: number, off: number): Vec3 => [t.X(doorX(DOOR, Math.hypot(z, dy)) - off), y + dy + d, z];
      for (let i = 0; i + 1 < zs.length; i++) m.slab("strap", [at(zs[i]!, -0.032, 0.022), at(zs[i]!, 0.032, 0.022), at(zs[i + 1]!, 0.032, 0.022), at(zs[i + 1]!, -0.032, 0.022)], [-0.03, 0, 0]);
      m.rod("strap", [t.X(x - 0.075), y + dy - 0.06, -0.69], [t.X(x - 0.075), y + dy + 0.06, -0.69], 0.032, 6);
    }
    m.rod("strap", [t.X(x - 0.075), y - 0.38, -0.69], [t.X(x - 0.075), y + 0.38, -0.69], 0.018, 5);
    // the pull at the engine's right
    grabRail(t, "strap", [x - 0.2, y - 0.1, 0.52], [x - 0.2, y + 0.12, 0.52], [0.09, 0, 0], 0.013);
  });
  m.scope("hand wheel", () => {
    const wx = look.museum ? 0.7 : 0.69;
    const wr = look.museum ? 0.2 : 0.18;
    const mt = look.museum ? "wheelRed" : "black";
    const ring = (k: number) => ngon(14, k * wr, 0, 0, y);
    hoop(t, mt, wx + 0.035, ring(1), wx, ring(1));
    hoop(t, mt, wx, ring(1), wx - 0.012, ring(0.78), true);
    // its four holes
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.5; sheet(t, "inside", onEnd(t, 1, wx - 0.012, 0.003), ngon(7, wr * 0.19, 0, wr * 0.47 * Math.cos(a), y + wr * 0.47 * Math.sin(a)) as Pt[], [1, 0, 0]); }
    m.rod("fitting", [t.X(doorX(DOOR, 0) + 0.02), y, 0], [t.X(0.585), y, 0], 0.024, 6);
    m.rod("fitting", [t.X(0.6), y + 0.04, 0.0], [t.X(0.585), y - 0.2, 0.03], 0.013, 5);
  });
  m.scope("front plate", () => {
    if (look.museum) {
      redStar(t, 1, 0.755, y, 0, 0.47, "starRim");
      const tip = (i: number): Pt => { const a = Math.PI / 2 + (i * Math.PI) / 5; const d = (i % 2 ? 0.4 : 1) * 0.51; return [d * Math.cos(a), y + d * Math.sin(a)]; };
      for (let i = 0; i < 10; i++) sheet(t, "starRim", onEnd(t, 1, 0.757), [[0, y], tip(i), tip(i + 1)], [-1, 0, 0]);
      t.box("strap", 0.72, 0.95, 2.41, 2.55, -0.2, 0.2);
      csdNumberPlate(t, { end: 1, x: 0.72 }, 2.47, look.number, { w: 0.59, h: 0.205 });
    } else {
      t.box("strap", 0.66, 0.99, 3.21, 3.31, -0.1, 0.1);
      csdNumberPlate(t, { end: 1, x: 0.66 }, 3.27, look.number, { w: 0.59, h: 0.205 });
    }
  });
  m.scope("smokebox rails", () => {
    const mt = look.museum ? "fitting" : "white";
    const out = (p: Pt, d = 0.05): [number, number, number] => [p[0], p[1], skin(p[1]) + d];
    // right: one rail along and down the smokebox; left: an upright and a short one under the generator
    pipe(t, mt, [out([1.78, 2.95], -0.01), out([1.77, 2.95]), out([1.12, 2.93]), out([1.1, 2.35]), out([1.1, 2.34], -0.01)], 0.014, 4);
    const left = (p: Pt, d = 0.05): [number, number, number] => { const q = out(p, d); return [q[0], q[1], -q[2]]; };
    pipe(t, mt, [left([1.1, 2.33], -0.01), left([1.1, 2.34]), left([1.1, 2.72]), left([1.1, 3.1]), left([1.1, 3.11], -0.01)], 0.014, 4);
    pipe(t, mt, [left([1.42, 3.3], -0.01), left([1.43, 3.3]), left([2.1, 3.3]), left([2.11, 3.3], -0.01)], 0.014, 4);
  });
  if (!look.museum) {
    drumLamp(t, 1, 0.68, 3.66, 0, 3.4, 0.13);
    t.box("black", 0.7, 1.1, 3.38, 3.42, -0.13, 0.13);
  }
}

function chimney(t: Steam, look: Look): void {
  const m = t.m;
  m.scope("chimney", () => {
    const x = 1.6;
    if (look.museum) {
      // flared fore and aft, flat-sided: a stretched oval growing toward its rim
      const ring = (r: number, len: number): Ring => ngon(16, r, Math.PI / 16, 0, 0).map(([a, b]): [number, number] => [t.X(x) + a + Math.sign(a) * len, b]);
      const rows: Array<[number, number, number]> = [[0.2, 0.2, 3.5], [0.185, 0.185, 3.62], [0.2, 0.255, 4.0], [0.215, 0.29, 4.3]];
      rows.slice(1).forEach(([r, len, y], i) => m.loft("smokebox", ring(rows[i]![0], rows[i]![1]), rows[i]![2], ring(r, len), y, false));
      m.loft("smokebox", ring(0.215, 0.29), 4.3, ring(0.23, 0.29), 4.302, false);
      m.loft("smokebox", ring(0.23, 0.29), 4.302, ring(0.23, 0.29), 4.34, true);
      sheet(t, "inside", ([u, v]) => [u, 4.343, v], ring(0.19, 0.29) as Pt[], [0, 1, 0]);
      m.emit("smoke", [t.X(x), 4.36, 0], 0.22);
      return;
    }
    turned(t, "smokebox", x, 0, [[0.44, 3.44], [0.34, 3.62], [0.27, 3.74], [0.245, 3.92], [0.255, 4.12], [0.325, 4.17], [0.325, 4.2]], 16);
    sheet(t, "inside", ([u, v]) => [t.X(x) + u, 4.203, v], ngon(16, 0.24, Math.PI / 16, 0, 0) as Pt[], [0, 1, 0]);
    m.emit("smoke", [t.X(x), 4.22, 0], 0.22);
  });
}

/** Round-headed buffers: a square flange, the long straight sleeve, the plunger, the thin head. */
function buffers(t: Steam, e: number, face: number, head: number): void {
  const out = (d: number) => face - e * d;
  const D = Math.abs(face - head);
  t.m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) {
      const c = (r: number, n: number) => ngon(n, r, 0, z, 1.055);
      t.box("beam", face + e * 0.005, out(0.03), 0.9, 1.21, z - 0.155, z + 0.155);
      hoop(t, "beam", out(0.03), c(0.135, 10), out(D * 0.55), c(0.13, 10));
      sheet(t, "beam", onEnd(t, e, out(D * 0.55)), c(0.13, 10) as Pt[], [e, 0, 0]);
      hoop(t, "black", out(D * 0.55), c(0.1, 7), out(D - 0.05), c(0.1, 7));
      sheet(t, "headMetal", onEnd(t, e, out(D - 0.05)), c(0.17, 14) as Pt[], [-e, 0, 0]);
      hoop(t, "headMetal", out(D - 0.05), c(0.17, 14), out(D - 0.022), c(0.222, 14));
      hoop(t, "headMetal", out(D - 0.022), c(0.222, 14), head, c(0.17, 14));
      sheet(t, "headMetal", onEnd(t, e, head), c(0.17, 14) as Pt[], [e, 0, 0]);
    }
  });
}

/** The front beam or the rear one: plate, round buffers, coupling, hoses, the guard irons to the rail. */
function beam(t: Steam, e: number, face: number, head: number): void {
  const m = t.m;
  const back = (d: number) => face + e * d;
  m.scope(e > 0 ? "front draw gear" : "rear draw gear", () => {
    t.box("beam", face, back(0.05), 0.74, 1.215, -1.08, 1.08);
    buffers(t, e, face, head);
    couplingAndHose(t, e, face);
    const heads: Vec3[] = [];
    for (const z of [-0.55, -0.2, 0.2, 0.55]) for (const y of [0.8, 1.17]) {
      const [X, d] = [t.X(face) + e * 0.006, 0.02];
      const q: Vec3[] = [[X, y - d, z - d], [X, y - d, z + d], [X, y + d, z + d], [X, y + d, z - d]];
      heads.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
    }
    m.facets("strap", heads, [e, 0, 0]);
    for (const s of [-1, 1]) {
      // the coupler's handle bent round the beam's foot, the guard iron with its stay
      pipe(t, "black", [[back(0.02), 0.77, s * 0.6], [back(-0.1), 0.73, s * 0.64], [back(-0.1), 0.73, s * 1.0], [back(0.02), 0.77, s * 1.04]], 0.014, 3);
      t.box("black", back(0.06), back(0.16), 0.08, 0.76, s * 0.72 - 0.07, s * 0.72 + 0.07);
      m.slab("black", [[t.X(back(0.5)), 0.8, s * 0.7], [t.X(back(0.62)), 0.8, s * 0.7], [t.X(back(0.2)), 0.14, s * 0.7], [t.X(back(0.12)), 0.14, s * 0.7]], [0, 0, s * 0.03]);
    }
  });
}

/** The pressed running board's edge from the beam up the apron, then flaring out along the plan to the tank. */
function front(t: Steam, look: Look): void {
  const m = t.m;
  const edge = look.museum ? "edge" : "boardRed";
  beam(t, 1, BEAM, 0);
  m.scope("front apron", () => {
    const w = 1.02;
    // foot on the beam, a curve, the slope, the board
    const run: Pt[] = [[0.64, 1.23], [0.8, 1.235], [0.87, 1.255], [0.95, 1.336], [1.3, BOARD_Y]];
    run.slice(1).forEach((q, i) => {
      const p = run[i]!;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      m.slab("grey", [[t.X(p[0]), p[1], -w], [t.X(p[0]), p[1], w], [t.X(q[0]), q[1], w], [t.X(q[0]), q[1], -w]], [((q[1] - p[1]) / l) * -0.03, ((q[0] - p[0]) / l) * -0.03, 0]);
    });
    for (const s of [-1, 1]) {
      // its deep edge: a curved band seen from the side
      const top: Pt[] = [[0.64, 1.232], [0.8, 1.237], [0.87, 1.257], [0.95, 1.338], [1.3, BOARD_Y + 0.002]];
      const low: Pt[] = [[0.64, 1.14], [0.83, 1.143], [0.92, 1.168], [1.0, 1.245], [1.34, BOARD_Y - 0.095]];
      for (let i = 0; i + 1 < top.length; i++) m.slab(edge, [top[i]!, top[i + 1]!, low[i + 1]!, low[i]!].map(onSide(t, s, w + 0.012)), [0, 0, -s * 0.024]);
      // the climbing hole in the slope with its tread
      const k = (y: number) => 0.92 + ((y - 1.3) / (BOARD_Y - 1.3)) * 0.38;
      const hole: Pt[] = [[0.56, 1.47], [0.92, 1.47], [0.92, 1.6], [0.56, 1.6]];
      sheet(t, "inside", ([z, y]) => [t.X(k(y)) + 0.005, y + 0.004, s * z], hole, [0.8, 0.6, 0]);
      t.box("grey", k(1.47), k(1.6), 1.462, 1.476, s * 0.56, s * 0.92);
    }
    // the step below the door, the junction box with its conduit
    m.slab("grey", [[t.X(0.86), 1.62, -0.17], [t.X(0.86), 1.62, 0.17], [t.X(1.2), 1.66, 0.17], [t.X(1.2), 1.66, -0.17]], [0, -0.014, 0]);
    pipe(t, "fitting", [[0.99, 1.4, -0.33], [1.12, 1.56, -0.33], [1.24, 1.71, -0.4], [1.3, 1.79, -0.7], [1.32, 1.79, -0.98]], 0.014, 3);
    t.box("fitting", 0.94, 1.02, 1.34, 1.46, -0.38, -0.29);
  });
  m.scope("front board", () => {
    for (const s of [-1, 1]) {
      const curve: Pt[] = [[1.3, 1.02], [1.42, 1.06], [1.52, 1.15], [1.62, 1.28], [1.74, 1.37], [1.92, 1.41], [2.24, 1.42]];
      const [y0, y1] = [BOARD_Y - 0.024, BOARD_Y];
      // the plan is hollow at the flare: fan it from the inner rear corner
      const c: Vec3 = [t.X(2.24), 0, s * 0.55];
      const pts: Pt[] = [[1.3, 0.55], ...curve];
      for (const [y, d] of [[y1, 1], [y0, -1]] as const) m.facets("grey", pts.slice(1).flatMap((q, i): Vec3[] => [[c[0], y, c[2]], [t.X(pts[i]![0]), y, s * pts[i]![1]], [t.X(q[0]), y, s * q[1]]]), [0, d, 0]);
      for (let i = 0; i + 1 < curve.length; i++) {
        const [p, q] = [curve[i]!, curve[i + 1]!];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const n: Pt = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
        for (const [d, k] of [[0.012, 1], [0.0115, -1]] as const) {
          const P = (v: Pt, y: number): Vec3 => [t.X(v[0] + n[0] * d), y, s * (v[1] + n[1] * d)];
          m.facets(edge, [P(p, BOARD_Y - 0.095), P(q, BOARD_Y - 0.095), P(q, BOARD_Y + 0.002), P(p, BOARD_Y - 0.095), P(q, BOARD_Y + 0.002), P(p, BOARD_Y + 0.002)], [-n[0] * k, 0, s * n[1] * k]);
        }
      }
      // lamps, the marker posts at the beam's corners
      drumLamp(t, 1, 0.6, 1.5, s * 0.63, 1.235);
      m.rod(look.museum ? "black" : "white", [t.X(0.7), 1.22, s * 0.985], [t.X(0.7), 1.78, s * 0.985], 0.017, 5);
      m.rod(look.museum ? "black" : "white", [t.X(0.7), 1.765, s * 0.985], [t.X(0.7), 1.82, s * 0.985], 0.032, 6);
      // the shunter's steps on their hanger
      t.sideBox("black", s, 0.7, 1.0, 0.755, 0.78, 0.98, 1.36);
      t.sideBox("black", s, 0.78, 0.83, 0.33, 0.757, 1.0, 1.05);
      t.sideBox("grey", s, 0.66, 0.96, 0.31, 0.335, 0.98, 1.42);
    }
  });
  airPump(t);
  m.scope("steam pipe casings", () => {
    // tall sheet cases with a rounded head beside the smokebox
    for (const s of [-1, 1]) {
      const plan = (g: number): Ring => wound(([[1.76 + g, 0.6], [1.76 + g, 1.0 - g], [1.82 + g, 1.09 - g], [1.99 - g, 1.09 - g], [2.05 - g, 1.0 - g], [2.05 - g, 0.6]] as Pt[]).map(([x, z]): [number, number] => [t.X(x), s * z]));
      m.loft("smokebox", plan(0), BOARD_Y - 0.01, plan(0), 2.47, false);
      m.loft("smokebox", plan(0), 2.47, plan(0.045), 2.57, false);
      m.loft("smokebox", plan(0.045), 2.57, plan(0.1), 2.6, true);
    }
  });
  lubricator(t);
}

/** The two-stage pump on the left: the smooth steam cylinder over finned ones above and below the board. */
function airPump(t: Steam): void {
  const m = t.m;
  m.scope("air pump", () => {
    const [x, z] = [1.44, -0.99];
    const post = (mt: string, y0: number, y1: number, r: number, n = 10) => m.rod(mt, [t.X(x), y0, z], [t.X(x), y1, z], r, n);
    const fins = (y0: number, k: number, r: number) => { for (let i = 0; i < k; i++) post("fitting", y0 + i * 0.05, y0 + 0.028 + i * 0.05, r, 9); post("grey", y0 + 0.01, y0 + k * 0.05, r * 0.84, 7); };
    fins(1.77, 4, 0.175);
    fins(1.33, 5, 0.16);
    post("fitting", 1.24, 1.34, 0.12, 8);
    post("grey", 1.97, 2.12, 0.05, 6);
    for (const k of [-1, 1]) m.rod("grey", [t.X(x + k * 0.1), 1.95, z - 0.09], [t.X(x + k * 0.1), 2.12, z - 0.09], 0.018, 4, false);
    post("steel", 2.11, 2.16, 0.18);
    post("grey", 2.16, 2.44, 0.155);
    post("steel", 2.44, 2.49, 0.18);
    post("grey", 2.49, 2.58, 0.09, 8);
    post("fitting", 2.58, 2.7, 0.03, 5);
    m.rod("grey", [t.X(x - 0.06), 2.57, z], [t.X(x + 0.1), 2.57, z], 0.045, 6);
    // steam in at the front, exhaust behind
    pipe(t, "fitting", [[x - 0.12, 2.36, z + 0.02], [x - 0.25, 2.36, z + 0.03], [x - 0.29, 2.24, z + 0.05], [x - 0.29, 1.95, z + 0.12], [x - 0.2, 1.9, z + 0.3]], 0.03, 5);
    pipe(t, "fitting", [[x + 0.12, 2.28, z], [x + 0.28, 2.26, z + 0.02], [x + 0.36, 2.36, z + 0.06]], 0.024, 4);
    m.rod("grey", [t.X(x - 0.2), 1.79, z - 0.13], [t.X(x - 0.2), 2.0, z - 0.13], 0.04, 6);
    t.box("grey", x - 0.1, x + 0.1, 1.75, 2.45, z + 0.17, z + 0.2);
  });
  m.scope("turbo generator", () => {
    // high on the left behind the chimney, across a riveted seat
    lying(t, "black", -0.5, 3.7, [[0.05, 1.4], [0.115, 1.43], [0.115, 1.55]], 10);
    lying(t, "grey", -0.5, 3.7, [[0.15, 1.55], [0.15, 1.6]], 12);
    lying(t, "black", -0.5, 3.7, [[0.125, 1.6], [0.125, 1.92], [0.09, 1.99], [0.04, 2.02]], 10);
    m.slab("smokebox", [[t.X(1.6), 3.58, -0.62], [t.X(1.9), 3.58, -0.62], [t.X(1.9), 3.27, -0.68], [t.X(1.6), 3.27, -0.68]], [0, 0, 0.24]);
    m.rod("fitting", [t.X(1.75), 3.8, -0.42], [t.X(1.75), 4.0, -0.42], 0.022, 5);
  });
}

/** On the right the lubricating press on the board with its crank; the reverser's levers before the tank. */
function lubricator(t: Steam): void {
  const m = t.m;
  m.scope("lubricator", () => {
    t.box("grey", 1.46, 1.72, 1.84, 2.18, 0.86, 1.12);
    t.box("strap", 1.44, 1.74, 2.18, 2.21, 0.84, 1.14);
    t.box("black", 1.5, 1.68, BOARD_Y - 0.01, 1.84, 0.9, 1.08);
    m.rod("steel", [t.X(1.58), 2.08, 1.11], [t.X(1.58), 2.08, 1.17], 0.055, 8);
    m.rod("steel", [t.X(1.58), 2.08, 1.16], [t.X(1.6), 1.82, 1.16], 0.012, 4);
    for (let i = 0; i < 4; i++) m.rod("fitting", [t.X(1.47 + i * 0.075), 1.78, 1.12], [t.X(1.47 + i * 0.075), 1.86, 1.12], 0.018, 4);
    t.box("black", 1.23, 1.4, 1.98, 2.12, 0.55, 0.68);
  });
  m.scope("reverser", () => {
    // the rod from the cab along the tank's inner edge, the bell crank and the drop rod
    m.rod("fitting", [t.X(1.72), 2.79, 0.98], [t.X(2.45), 2.79, 0.98], 0.016, 5);
    m.slab("strap", ([[1.74, 2.8], [1.79, 2.8], [2.02, 2.52], [1.97, 2.5]] as Pt[]).map(onSide(t, 1, 1.13)), [0, 0, -0.02]);
    m.slab("strap", ([[1.95, 2.55], [2.11, 2.55], [2.11, 2.5], [1.95, 2.48]] as Pt[]).map(onSide(t, 1, 1.13)), [0, 0, -0.02]);
    m.rod("strap", [t.X(1.75), 2.79, 0.97], [t.X(1.75), 2.79, 1.13], 0.016, 5);
    m.rod("fitting", [t.X(1.9), 2.42, 1.14], [t.X(1.9), BOARD_Y - 0.01, 1.14], 0.012, 4);
    m.slab("strap", ([[1.96, 2.53], [2.01, 2.5], [1.92, 2.4], [1.87, 2.43]] as Pt[]).map(onSide(t, 1, 1.13)), [0, 0, -0.02]);
  });
}

// --- the boiler and the tanks ---------------------------------------------------------------------

/** A band lying over the boiler's upper half, facet on facet. */
function band(t: Steam, mt: string, x0: number, x1: number, r: number): void {
  for (let i = 0; i < 12; i++) {
    const [a, b] = [i, i + 1].map((k) => (k * Math.PI) / 12) as [number, number];
    const P = (x: number, q: number): Vec3 => [t.X(x), DOOR.y + r * Math.sin(q), r * Math.cos(q)];
    const mid = (a + b) / 2;
    t.m.facets(mt, [P(x0, a), P(x0, b), P(x1, b), P(x0, a), P(x1, b), P(x1, a)], [0, Math.sin(mid), Math.cos(mid)]);
  }
}

function boiler(t: Steam, look: Look): void {
  const m = t.m;
  m.scope("boiler", () => {
    m.scope("barrel", () => hoop(t, "paint", SMOKEBOX_END, circle(R), CAB.x0 + 0.02, circle(R)));
    m.scope("bands", () => {
      for (const x of [3.9, 5.29, 6.64]) {
        band(t, "black", x - 0.04, x + 0.04, R + 0.012);
        if (look.museum) for (const d of [-0.062, 0.044]) band(t, "lining", x + d, x + d + 0.018, R + 0.009);
      }
      if (look.museum) band(t, "lining", SMOKEBOX_END + 0.01, SMOKEBOX_END + 0.03, R + 0.009);
    });
  });
  m.scope("domes", () => {
    DOMES.forEach((x, i) => {
      const dx = i === 1 ? -0.01 : 0;
      turned(t, "paint", x, 0, [[0.6, 3.36], [0.525, 3.58], [0.505 + dx, 3.68], [0.49 + dx, 3.9], [0.45 + dx, 4.01], [0.33, 4.09]], 16);
      if (i === 2) turned(t, "paint", x, 0, [[0.36, 4.07], [0.36, 4.115]], 12);
      else m.rod("fitting", [t.X(x), 4.09, 0], [t.X(x), 4.13, 0], 0.02, 5);
    });
  });
  m.scope("mountings", () => {
    // two ribbed safety valves, the whistle behind them
    const vm = look.museum ? "brass" : "fitting";
    for (const z of [-0.15, 0.15]) {
      m.rod("black", [t.X(6.92), 3.56, z], [t.X(6.92), 3.68, z], 0.1, 8);
      for (let i = 0; i < 3; i++) m.rod(vm, [t.X(6.92), 3.68 + i * 0.055, z], [t.X(6.92), 3.71 + i * 0.055, z], 0.092 - i * 0.008, 7);
      m.rod(vm, [t.X(6.92), 3.68, z], [t.X(6.92), 3.89, z], 0.05, 6);
    }
    m.rod(vm, [t.X(7.2), 3.56, 0], [t.X(7.2), 3.74, 0], 0.025, 5);
    m.rod(vm, [t.X(7.2), 3.74, 0], [t.X(7.2), 3.88, 0], 0.05, 8);
    // hatches on the smokebox
    for (const s of [-1, 1]) {
      const heads: Vec3[] = [];
      for (const x of [1.98, 2.12]) for (const y of [3.07, 3.16]) { const z = skin(y) + 0.018; const d = 0.028; heads.push([t.X(x - d), y - d, s * z], [t.X(x + d), y - d, s * z], [t.X(x + d), y + d, s * z], [t.X(x - d), y - d, s * z], [t.X(x + d), y + d, s * z], [t.X(x - d), y + d, s * z]); }
      m.facets("strap", heads, [0, 0.3, s]);
      // the feed valve on the first dome with its pipe down behind the tank
      m.rod("fitting", [t.X(3.27), 3.6, s * 0.44], [t.X(3.27), 3.6, s * 0.62], 0.05, 6);
      m.rod("fitting", [t.X(3.27), 3.54, s * 0.62], [t.X(3.27), 3.69, s * 0.62], 0.045, 6);
      m.rod(look.museum ? "brass" : "fitting", [t.X(3.27), 3.63, s * 0.62], [t.X(3.42), 3.65, s * 0.62], 0.022, 5);
      pipe(t, "black", [[3.27, 3.55, s * 0.62], [3.24, 3.36, s * (skin(3.36) + 0.06)], [3.2, 3.1, s * (skin(3.1) + 0.06)], [3.2, 2.68, s * (skin(2.68) + 0.06)]], 0.032, 4);
      // round wash-out covers, the small cock between the domes
      for (const [x, y, r] of [[3.42, 3.12, 0.1], [7.1, 3.36, 0.085], ...(s < 0 ? [[7.42, 3.36, 0.085]] : [])] as Array<[number, number, number]>) {
        const [ny, nz] = [(y - DOOR.y) / R, skin(y) / R];
        m.rod("paint", [t.X(x), DOOR.y + ny * R, s * nz * R], [t.X(x), DOOR.y + ny * (R + 0.035), s * nz * (R + 0.035)], r, 8);
      }
      t.sideBox("grey", s, 4.82, 4.98, 3.12, 3.24, skin(3.14) - 0.06, skin(3.14) + 0.05);
      m.rod("fitting", [t.X(4.88), 3.16, s * (skin(3.14) + 0.06)], [t.X(4.9), 2.72, s * (skin(2.8) + 0.05)], 0.016, 4);
      // the oil distributor beside the last dome: four pipes down through a tread
      t.sideBox("strap", s, 6.32, 6.7, 3.42, 3.5, 0.5, 0.64);
      t.sideBox("steel", s, 6.36, 6.66, 3.5, 3.55, 0.55, 0.59);
      for (let i = 0; i < 4; i++) {
        const x = 6.38 + i * 0.085;
        pipe(t, "black", [[x, 3.43, s * 0.62], [x, 3.2, s * (skin(3.2) + 0.05)], [x, 2.95, s * (skin(2.95) + 0.05)], [x + 0.03, 2.66, s * (skin(2.66) + 0.05)]], 0.017, 3);
      }
      t.sideBox("grey", s, 6.24, 6.72, 3.085, 3.1, skin(3.1) - 0.03, 0.96);
      // the pipe along the boiler over the tank
      pipe(t, "black", s > 0 ? [[2.5, 3.0, 0.82], [5.0, 2.97, 0.83], [7.78, 2.95, 0.83]] : [[1.25, 2.87, -0.81], [1.5, 2.85, -0.82], [4.6, 2.9, -0.83], [6.9, 2.93, -0.83], [7.15, 3.06, -0.81], [7.78, 3.08, -0.81]], s > 0 ? 0.02 : 0.034, 4);
    }
    // the long handrail: right above the tank's inner edge, left higher on the boiler
    m.rod("fitting", [t.X(2.45), 2.87, 0.93], [t.X(7.78), 2.87, 0.93], 0.019, 5, false);
    for (const x of [2.5, 4.2, 5.9]) t.box("fitting", x, x + 0.03, 2.72, 2.875, 0.9, 0.96);
    m.rod("fitting", [t.X(4.7), 3.24, -0.78], [t.X(7.78), 3.24, -0.78], 0.019, 5);
    for (const x of [4.72, 6.0]) m.rod("fitting", [t.X(x), 3.24, -0.78], [t.X(x), 3.2, -0.66], 0.016, 4, false);
  });
}

/** The hollow's rounded rear corner in the tank's foot, from the front foot down to the rear one. */
const HOLLOW: Pt[] = [[5.17, TANK.front], [5.33, 1.74], [5.42, 1.65], [5.455, 1.52], [TANK.back, TANK.foot]];

function tanks(t: Steam, look: Look): void {
  const m = t.m;
  const { x0, x1, front, top, half, inner, back } = TANK;
  m.scope("side tanks", () => {
    for (const s of [-1, 1]) {
      const plan = wound(([[x0, inner], [x0, half - 0.2], [x0 + 0.03, half - 0.1], [x0 + 0.1, half - 0.03], [x0 + 0.2, half], [back, half], [back, inner]] as Pt[]).map(([x, z]): [number, number] => [t.X(x), s * z]));
      m.prism("paint", plan, front, top);
      m.facets("black", plan.flatMap((q, i, o) => (i < 2 ? [] : [o[0]!, o[i - 1]!, q])).map(([x, z]): Vec3 => [x, front, z]), [0, -1, 0]);
      const low: Ring = ([[inner, TANK.foot], ...LOWER(half, top), [inner, top]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
      m.sweep("paint", "x", low, t.X(back), low, t.X(x1));
      for (let i = 0; i + 1 < HOLLOW.length; i++) {
        const o: Pt[] = [[back, front], HOLLOW[i]!, HOLLOW[i + 1]!];
        for (const [z, k] of [[half, 1], [inner, -1]] as const) sheet(t, "paint", onSide(t, s, z), o, [0, 0, k * s]);
        const [p, q] = [HOLLOW[i]!, HOLLOW[i + 1]!];
        m.facets("paint", ([[p, inner], [p, half], [q, half], [p, inner], [q, half], [q, inner]] as Array<[Pt, number]>).map(([c, z]): Vec3 => [t.X(c[0]), c[1], s * z]), [(q[1] - p[1]) * -1, -(q[0] - p[0]), 0].map((v, i2) => (i2 ? v : Math.abs(v))) as Vec3);
      }
      const at = onSide(t, s, half + 0.004);
      const lower: Pt[] = [[5.17, 1.85], [5.31, 1.82], [5.4, 1.75], [5.44, 1.62], [5.47, 1.585]];
      line(t, "lining", at, [0, 0, s], [[x0 + 0.2, 2.67], [x1 - 0.06, 2.67], [x1 - 0.06, 1.585], ...[...lower].reverse(), [x0 + 0.2, 1.85]], 0.02, { closed: !look.museum });
      // on 433.049 the line runs round the corner and the front wall, on 433.001 it closes before it
      if (look.museum) {
        const turn: Pt[] = [[x0 + 0.2, half], [x0 + 0.1, half - 0.03], [x0 + 0.03, half - 0.1], [x0, half - 0.2]];
        for (const y of [2.67, 1.85]) for (let i = 0; i + 1 < turn.length; i++) {
          const [p, q] = [turn[i]!, turn[i + 1]!];
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          const n: Pt = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
          const P = (k: Pt, v: number): Vec3 => [t.X(k[0] + n[0] * 0.004), v, s * (k[1] + n[1] * 0.004)];
          m.facets("lining", [P(p, y - 0.01), P(q, y - 0.01), P(q, y + 0.01), P(p, y - 0.01), P(q, y + 0.01), P(p, y + 0.01)], [-n[0], 0, s * n[1]]);
      }
        line(t, "lining", ([z, y]) => [t.X(x0) + 0.004, y, s * z], [1, 0, 0], [[half - 0.2, 2.67], [inner + 0.06, 2.67], [inner + 0.06, 1.85], [half - 0.2, 1.85]], 0.02);
      }
      // on the front wall a small tread, on the top the filler lids and the round covers
      t.box("black", x0 - 0.09, x0 + 0.01, 2.24, 2.26, s * 1.1, s * 1.35);
      for (const x of [2.55, 7.4]) t.cylY("fitting", x, s * 1.22, top - 0.01, top + 0.012, 0.2, 10);
      t.box("fitting", 5.35, 6.95, top - 0.01, top + 0.03, s * 1.0, s * 1.38);
      for (const x of [5.88, 6.42]) t.box("strap", x - 0.012, x + 0.012, top + 0.02, top + 0.042, s * 1.0, s * 1.38);
      t.box("fitting", 3.7, 3.86, top - 0.01, top + 0.06, s * 1.17, s * 1.21);
    }
  });
}

// --- the cab and the bunker -----------------------------------------------------------------------

const sideAt = (y: number): number => TANK.half - (Math.max(0, y - CAB.sill) / (CAB.eave - CAB.sill)) * (TANK.half - EAVE_Z);
/** The roof's right half: the drip edge, the leaning flank, the raised crown sheet. */
const ROOF: Pt[] = [[1.46, 3.67], [1.36, 3.74], [1.02, 3.93], [1.02, 3.985], [0.52, 4.065], [0, 4.1]];

/** A window with rounded corners on the leaning sheet: frame and glass outside, glass inside. */
function pane(t: Steam, s: number, at: (off: number) => Place, x0: number, x1: number, y0: number, y1: number, frame = "seam"): void {
  const o = rounded(x0, x1, y0, y1, 0.09, 1);
  line(t, frame, at(0.005), [0, 0, s], o, 0.045, { closed: true });
  sheet(t, "glass", at(0.008), o, [0, 0, s]);
}

function cab(t: Steam, look: Look): void {
  const m = t.m;
  const { x0, door, post, sill, eave } = CAB;
  const T = 0.03;
  const half = TANK.half;
  const on = (s: number) => (off: number): Place => ([x, y]) => [t.X(x), y, s * (sideAt(y) + off)];
  m.scope("cab", () => {
    m.scope("body", () => {
      t.section("paint", x0, door[0], mirrored(LOWER(half, sill)));
      t.section("paint", door[0], door[1], mirrored(LOWER(half - 0.045, sill)), false);
      for (const s of [-1, 1]) line(t, "seam", onSide(t, s, half + 0.003), [0, 0, s], [[x0, 1.6], [x0, 2.72]], 0.034);
    });
    for (const s of [-1, 1]) {
      const at = on(s);
      m.scope("sheets", () => {
        m.slab("paint", ([[x0, sill], [door[0] - 0.02, sill], [door[0] - 0.02, eave], [x0, eave]] as Pt[]).map(at(0)), [0, 0, -s * T]);
        m.slab("paint", ([[door[1] + 0.02, sill], [post, sill], [post, 3.5], [post - 0.16, eave], [door[1] + 0.02, eave]] as Pt[]).map(at(0)), [0, 0, -s * T]);
        // over the door: the opening's dark, the lintel, the rain hood
        sheet(t, "inside", at(-0.03), [[door[0] - 0.02, sill], [door[1] + 0.02, sill], [door[1] + 0.02, eave], [door[0] - 0.02, eave]], [0, 0, s]);
        m.slab("paint", ([[door[0] - 0.02, 3.5], [door[1] + 0.02, 3.5], [door[1] + 0.02, eave], [door[0] - 0.02, eave]] as Pt[]).map(at(0)), [0, 0, -s * 0.02]);
        const [a, b] = [door[0] - 0.12, door[1] + 0.1];
        m.slab("paint", [[t.X(a), 3.55, s * (sideAt(3.55) + 0.002)], [t.X(b), 3.55, s * (sideAt(3.55) + 0.002)], [t.X(b), 3.49, s * (sideAt(3.55) + 0.1)], [t.X(a), 3.49, s * (sideAt(3.55) + 0.1)]], [0, -0.012, 0]);
      });
      m.scope("side windows", () => {
        pane(t, s, at, x0 + 0.17, x0 + 0.61, 2.93, 3.42);
        pane(t, s, at, x0 + 0.76, x0 + 1.22, 2.93, 3.42);
      });
      m.scope("cab side", () => {
        const side = onSide(t, s, half + 0.004);
        line(t, "lining", side, [0, 0, s], [[x0 + 0.09, 1.61], [9.09, 1.61], [9.09, 2.7], [x0 + 0.09, 2.7]], 0.02, { closed: true });
        // the handrails in the door's recess
        const mt = look.museum ? "fitting" : "white";
        for (const x of [door[0] + 0.03, door[1] - 0.03]) grabRail(t, mt, [x, 1.4, s * 1.525], [x, 2.84, s * 1.525], [0, 0, -s * 0.05], 0.014);
        // rivets down the sheet's edges
        const heads: Vec3[] = [];
        for (const x of [x0 + 0.045, 9.14]) for (let i = 0; i < 9; i++) { const [y, d, Z] = [1.68 + i * 0.125, 0.011, s * (half + 0.003)]; heads.push([t.X(x) - d, y - d, Z], [t.X(x) + d, y - d, Z], [t.X(x) + d, y + d, Z], [t.X(x) - d, y - d, Z], [t.X(x) + d, y + d, Z], [t.X(x) - d, y + d, Z]); }
        m.facets("seam", heads, [0, 0, s]);
        if (look.museum) {
          const [cx, cy, h] = [8.5, 2.4, 0.105];
          sideText(t, "letter", s, "CSD", cx, cy, h, 0.075, 0.035, half + 0.004, 0.02);
          // the caron over the C
          line(t, "letter", ([u, v]) => [t.X(cx) - s * 0.11 + u, cy + h + 0.045 + v, s * (half + 0.004)], [0, 0, s], [[-0.024, 0.012], [0, -0.014], [0.024, 0.012]], 0.012);
          const star = Array.from({ length: 10 }, (_, i): Pt => { const a = Math.PI / 2 + (i * Math.PI) / 5; const d = i % 2 ? 0.028 : 0.07; return [d * Math.cos(a), 2.6 + d * Math.sin(a)]; });
          for (let i = 0; i < 10; i++) sheet(t, "star", ([u, v]) => [t.X(cx) + u, v, s * (half + 0.004)], [[0, 2.6], star[i]!, star[(i + 1) % 10]!], [0, 0, s]);
        }
        for (const [w, y] of [[0.11, 1.99], [0.17, 1.92]] as const) sheet(t, "letter", side, [[8.5 - w, y - 0.012], [8.5 + w, y - 0.012], [8.5 + w, y + 0.012], [8.5 - w, y + 0.012]], [0, 0, s]);
        if (!look.museum) sheet(t, "blueLine", side, [[8.24, 2.075], [8.76, 2.075], [8.76, 2.087], [8.24, 2.087]], [0, 0, s]);
      });
    }
    m.scope("cab front", () => {
      // the high front wall round the boiler, a parapet over the roof
      const wall = (off: number): Place => ([z, y]) => [t.X(x0 + off), y, z];
      const crown: Pt[] = [[1.42, eave], [1.03, 4.0], [0.56, 4.09]];
      const mid: Pt[] = [[-0.56, 3.3], [0.56, 3.3], [0.56, 4.09], [0, 4.125], [-0.56, 4.09]];
      m.slab("smokebox", mid.map(wall(-0.06)), [-0.04, 0, 0]);
      for (const s of [-1, 1]) {
        const o: Pt[] = [[0.56, 2.72], [1.51, 2.72], [1.52, sill], ...crown];
        m.slab("smokebox", o.map(([z, y]) => wall(-0.06)([s * z, y])), [-0.04, 0, 0]);
        const w = rounded(0.98, 1.36, 2.93, 3.44, 0.09, 2).map(([z, y]): Pt => [z - (y > 3.2 ? 0.02 : 0), y]);
        line(t, "seam", ([z, y]) => [t.X(x0 - 0.065), y, s * z], [1, 0, 0], w, 0.045, { closed: true });
        sheet(t, "glass", ([z, y]) => [t.X(x0 - 0.068), y, s * z], w, [1, 0, 0]);
        // the visor curving over the window and down its outer side
        const v: Pt[] = [[0.9, 3.44], [1.0, 3.56], [1.18, 3.6], [1.33, 3.54], [1.43, 3.38], [1.47, 3.05]];
        bent(t, "smokebox", s > 0 ? v : v.map(([z, y]): Pt => [-z, y]), x0 - 0.05, [x0 - 0.1, x0 - 0.26, x0 - 0.3, x0 - 0.28, x0 - 0.2, x0 - 0.09]);
      }
    });
    m.scope("roof", () => {
      const [a, b] = [x0 - 0.02, post + 0.02];
      const th = 0.03;
      const last = ROOF.length - 1;
      for (const s of [-1, 1]) for (let i = 0; i < last; i++) {
        const [p, q] = [ROOF[i]!, ROOF[i + 1]!];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const n: Pt = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
        const P = (c: Pt, x: number, d: number): Vec3 => [t.X(x), c[1] - n[1] * d, s * (c[0] - n[0] * d)];
        const V: Vec3 = [0, n[1], s * n[0]];
        const four = (o: Vec3[], v: Vec3) => m.facets("roof", [o[0]!, o[1]!, o[2]!, o[0]!, o[2]!, o[3]!], v);
        four([P(p, a, 0), P(p, b, 0), P(q, b, 0), P(q, a, 0)], V);
        four([P(p, a, th), P(p, b, th), P(q, b, th), P(q, a, th)], [0, -V[1], -V[2]]);
        four([P(p, b, 0), P(p, b, th), P(q, b, th), P(q, b, 0)], [-1, 0, 0]);
        if (i === 0) four([P(p, a, 0), P(p, b, 0), P(p, b, th), P(p, a, th)], [0, -0.5, s]);
      }
      for (const s of [-1, 1]) {
        // the gutter's lip, the loops at both ends of the flank
        t.sideBox("roof", s, a, b, 3.655, 3.672, 1.4, 1.485);
        for (const x of [x0 + 0.1, post - 0.12]) pipe(t, "fitting", [[x, 3.95, s * 0.99], [x, 4.06, s * 1.0], [x, 4.04, s * 1.12], [x, 3.8, s * 1.3], [x, 3.76, s * 1.31]], 0.014, 3);
      }
    });
    m.scope("backhead", () => t.section("inside", x0 + 0.03, x0 + 0.05, mirrored([[1.46, sill], [1.37, eave], [1.0, 3.9]])));
    m.scope("cab rear", () => {
      t.section("paint", post - 0.03, post, mirrored([[1.49, sill], [1.41, 3.45], [1.38, 3.55], [1.26, eave], [1.0, 3.9], [0.5, 4.03]]));
      for (const s of [-1, 1]) {
        const w = rounded(1.0, 1.32, 3.06, 3.46, 0.08, 2);
        line(t, "seam", ([z, y]) => [t.X(post + 0.005), y, s * z], [-1, 0, 0], w, 0.04, { closed: true });
        sheet(t, "glass", ([z, y]) => [t.X(post + 0.008), y, s * z], w, [-1, 0, 0]);
        const v: Pt[] = [[0.95, 3.54], [1.12, 3.6], [1.27, 3.57], [1.37, 3.44], [1.42, 3.1]];
        bent(t, "smokebox", s > 0 ? v : v.map(([z, y]): Pt => [-z, y]), post, [post + 0.2, post + 0.22, post + 0.2, post + 0.14, post + 0.05]);
      }
    });
  });
}

function bunker(t: Steam, look: Look): void {
  const m = t.m;
  const { x1, low, notch, side: top, z: bz, shoulder, top: rim, boards } = BUNKER;
  const { half } = TANK;
  const x0 = CAB.door[1];
  m.scope("bunker", () => {
    m.scope("body", () => {
      t.section("paint", x0, low, mirrored(LOWER(half, top)));
      // the upper part overhangs, a rolled sheet under it
      t.section("paint", low, x1, mirrored([[half, notch], [half, top]]));
      const roll: Pt[] = [[low, 1.86], [low + 0.03, 1.98], [low + 0.1, 2.06], [x1, notch]];
      for (const s of [-1, 1]) sheet(t, "paint", onSide(t, s, half), [[low, notch], ...roll], [0, 0, s]);
      for (let i = 0; i + 1 < roll.length; i++) { const [p, q] = [roll[i]!, roll[i + 1]!]; m.facets("smokebox", ([[p, -half], [p, half], [q, half], [p, -half], [q, half], [q, -half]] as Array<[Pt, number]>).map(([c, z]): Vec3 => [t.X(c[0]), c[1], z]), [-(q[1] - p[1]), -(q[0] - p[0]), 0]); }
    });
    m.scope("coal box", () => {
      // the sloping shoulder, a fillet, the upright walls
      for (const w of [[[half, top], [bz + 0.06, shoulder - 0.1]], [[bz + 0.06, shoulder - 0.1], [bz + 0.015, shoulder - 0.05], [bz, shoulder]], [[bz, shoulder], [bz, rim]]] as Pt[][]) t.section("paint", CAB.post, x1, mirrored(w));
      const [a, b] = [CAB.post + 0.02, x1];
      for (const s of [-1, 1]) {
        t.sideBox("board", s, a, b, rim, boards, bz - 0.045, bz + 0.004);
        for (const x of [a + 0.03, 10.98, 11.5]) t.sideBox("black", s, x, x + 0.045, rim - 0.2, boards + 0.01, bz + 0.002, bz + 0.03);
      }
      t.box("board", b - 0.045, b + 0.004, rim, boards, -bz + 0.045, bz - 0.045);
      for (const z of [-0.3, 0.3]) t.box("black", b + 0.002, b + 0.03, rim - 0.22, boards + 0.01, z - 0.022, z + 0.022);
      t.box("board", a, a + 0.04, rim, boards - 0.02, -bz + 0.045, bz - 0.045);
      coal(t, a + 0.04, b - 0.045, bz - 0.045, rim + 0.05);
    });
    for (const s of [-1, 1]) {
      const at = onSide(t, s, half + 0.004);
      line(t, "lining", at, [0, 0, s], [[x0 + 0.08, 1.61], [low - 0.08, 1.61], [low - 0.08, 1.9], [low - 0.03, 2.02], [low + 0.05, 2.1], [x1 - 0.06, 2.17], [x1 - 0.06, 2.73], [x0 + 0.08, 2.73]], 0.02, { closed: true });
      // the climbing holes, a deep shadow with a lit sill
      for (const [x, y] of [[10.63, 2.6], [10.63, 2.27], [10.2, 1.86]] as const) {
        sheet(t, "inside", onSide(t, s, half + 0.004), [[x - 0.14, y - 0.06], [x + 0.14, y - 0.06], [x + 0.14, y + 0.06], [x - 0.14, y + 0.06]], [0, 0, s]);
        sheet(t, "seam", onSide(t, s, half + 0.007), [[x - 0.14, y - 0.06], [x + 0.14, y - 0.06], [x + 0.14, y - 0.045], [x - 0.14, y - 0.045]], [0, 0, s]);
      }
      // the painted weights
      for (let i = 0; i < 4; i++) sheet(t, "letter", at, ((a, b, w): Pt[] => [[a, b], [a + w, b], [a + w, b + 0.014], [a, b + 0.014]])(s > 0 ? 10.42 : 10.62, 2.02 - i * 0.045, 0.2), [0, 0, s]);
      line(t, "letter", at, [0, 0, s], [[10.9, 1.92], [11.06, 1.92], [11.06, 2.0], [10.9, 2.0]], 0.008, { closed: true });
      // the tool shelf of planks beside the coal box
      t.sideBox("board", s, CAB.post + 0.03, 11.36, 3.07, 3.1, 0.94, 1.5);
      for (const x of [10.7, 11.2]) m.slab("black", [[t.X(x), 3.07, s * 0.92], [t.X(x), 3.07, s * 1.46], [t.X(x), 2.84, s * 1.46], [t.X(x), 3.0, s * 0.92]], [-0.02, 0, 0]);
      grabRail(t, "fitting", [CAB.post + 0.12, 3.42, s * (bz + 0.07)], [CAB.post + 0.42, 3.42, s * (bz + 0.07)], [0, 0, -s * 0.07], 0.013);
    }
    rear(t, look);
  });
}

/** The coal inside the boards: a rough heap of a fixed pattern. */
function coal(t: Steam, x0: number, x1: number, half: number, y: number): void {
  const [nx, nz] = [6, 6];
  const at = (i: number, j: number): Vec3 => {
    const k = ((i * 37 + j * 61) % 17) / 17;
    const edge = i === 0 || i === nx || j === 0 || j === nz;
    return [t.X(x0 + ((x1 - x0) * i) / nx), y + (edge ? 0 : 0.08 + 0.12 * k), -half + (2 * half * j) / nz + (edge ? 0 : (k - 0.5) * 0.1)];
  };
  const pts: Vec3[] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; pts.push(a, b, c, a, c, d); }
  t.m.scope("coal", () => t.m.facets("coalLump", pts, [0, 1, 0]));
}

/** The rear wall: a great hood over the lamp's place, two small ones on the overhang's edge, the plate, the round cover, the conduit. */
function rear(t: Steam, look: Look): void {
  const m = t.m;
  const { x1, low, notch } = BUNKER;
  m.scope("rear wall", () => {
    hood(t, -1, x1, 0, 3.27, 0.28, 0.33, 0.1);
    for (const z of [-0.72, 0.72]) hood(t, -1, x1, z, notch + 0.03, 0.17, 0.2, 0.03);
    // the forked lamp iron under the great hood, two on the beam
    m.slab("black", ([[x1, 2.62], [x1, 2.8], [x1 + 0.16, 2.87], [x1 + 0.16, 2.82]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, -0.04]), [0, 0, 0.08]);
    for (const z of [-0.06, 0.06]) t.box("black", x1 + 0.1, x1 + 0.18, 2.84, 2.96, z - 0.012, z + 0.012);
    csdNumberPlate(t, { end: -1, x: x1 }, 2.46, look.number, { w: 0.59, h: 0.205 });
    const lid = (r: number): Ring => ngon(14, r, 0, 0, 1.76);
    hoop(t, "smokebox", low, lid(0.24), low + 0.016, lid(0.235), true);
    const heads: Vec3[] = [];
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const [z, y, d, X] = [0.205 * Math.cos(a), 1.76 + 0.205 * Math.sin(a), 0.013, t.X(low + 0.02)]; heads.push([X, y - d, z - d], [X, y - d, z + d], [X, y + d, z + d], [X, y - d, z - d], [X, y + d, z + d], [X, y + d, z - d]); }
    m.facets("strap", heads, [-1, 0, 0]);
    // the conduit from the left corner to its box and down over the edge to the beam
    pipe(t, "fitting", [[x1 + 0.02, 2.78, -1.46], [x1 + 0.02, 2.78, -0.6], [x1 + 0.02, 2.72, -0.55], [x1 + 0.02, 2.14, -0.55], [x1 - 0.02, 2.05, -0.55]], 0.016, 3);
    pipe(t, "fitting", [[low + 0.02, 1.9, -0.55], [low + 0.02, 1.52, -0.55]], 0.016, 4);
    lying(t, "fitting", -0.57, 2.78, [[0.06, x1 + 0.005], [0.06, x1 + 0.05]], 8);
    t.box("fitting", x1, x1 + 0.06, 2.7, 2.82, -0.47, -0.37);
  });
  m.scope("rear beam plate", () => {
    // the wide plate the beam hangs from, drawn in to the beam at both sides
    m.slab("smokebox", ([[-1.32, 1.45], [1.32, 1.45], [1.32, 1.28], [1.08, 1.14], [-1.08, 1.14], [-1.32, 1.28]] as Pt[]).map(([z, y]): Vec3 => [t.X(REAR_BEAM - 0.012), y, z]), [0.05, 0, 0]);
    pipe(t, "fitting", [[REAR_BEAM + 0.01, 1.39, -1.05], [REAR_BEAM + 0.01, 1.39, 1.05]], 0.014, 4);
    for (const s of [-1, 1]) {
      t.box("fitting", REAR_BEAM - 0.01, REAR_BEAM + 0.05, 1.34, 1.45, s * 1.0, s * 1.09);
      t.box("black", REAR_BEAM - 0.01, REAR_BEAM + 0.16, 1.455, 1.48, s * 0.72 - 0.09, s * 0.72 + 0.09);
      for (const z of [-0.08, 0.08]) t.box("black", REAR_BEAM + 0.06, REAR_BEAM + 0.15, 1.47, 1.6, s * 0.72 + z - 0.01, s * 0.72 + z + 0.01);
    }
  });
}

// --- below the board ------------------------------------------------------------------------------

function below(t: Steam, look: Look): void {
  const m = t.m;
  m.scope("frames", () => {
    t.box("frame", 2.0, 9.4, 0.7, 1.45, -0.44, 0.44);
    t.box("frame", 9.4, 11.45, 0.95, 1.46, -0.56, 0.56);
    t.box("black", 6.4, 9.2, 1.2, 1.5, -0.85, 0.85);
    t.box("black", 2.31, 5.4, 1.45, 2.2, -0.59, 0.59);
    for (const s of [-1, 1]) {
      // the frame plate arching over the leading wheel, its guard bowed round the tyre
      const arc = [15, 40, 65, 90, 115, 140, 165].map((d): Pt => { const a = (d * Math.PI) / 180; return [LEAD - 0.53 * Math.cos(a), 0.46 + 0.53 * Math.sin(a)]; });
      panel(t, "frame", s, [[0.7, 0.95], [arc[0]![0], 0.8], [arc[0]![0], 1.42], [0.92, 1.26], [0.7, 1.2]], 0.7, 0.04);
      arc.slice(1).forEach((q, i) => {
        const p = arc[i]!;
        const lid = (x: number) => Math.min(1.7, 1.42 + (x - arc[0]![0]) * 1.2);
        panel(t, "frame", s, [p, q, [q[0], lid(q[0])], [p[0], lid(p[0])]], 0.7, 0.04);
      });
      arc.slice(1).forEach((q, i) => {
        const p = arc[i]!;
        const n: Pt = [-(q[1] - p[1]), q[0] - p[0]];
        for (const k of [0, 1]) { const P = (c: Pt, z: number): Vec3 => [t.X(c[0]), c[1] - 0.012 - k * 0.002, s * z]; m.facets("black", [P(p, 0.7), P(p, 0.87), P(q, 0.87), P(p, 0.7), P(q, 0.87), P(q, 0.7)], k ? [n[0], -n[1], 0] : [-n[0], n[1], 0]); }
      });
      panel(t, "frame", s, [[arc[6]![0], 0.6], [2.26, 0.8], [2.26, 1.7], [arc[6]![0], 1.7]], 0.7, 0.04);
      // the leaf spring over it
      for (const [y, w] of [[1.52, 0.42], [1.47, 0.32], [1.42, 0.2]] as const) t.sideBox("strap", s, LEAD - w, LEAD + w, y, y + 0.035, 0.725, 0.8);
      t.sideBox("steel", s, LEAD - 0.05, LEAD + 0.05, 1.36, 1.57, 0.722, 0.82);
    }
  });
  m.scope("rear board", () => {
    // the beam under tank, cab and bunker
    const mt = look.museum ? "edge" : "boardRed";
    for (const s of [-1, 1]) {
      t.sideBox(mt, s, 5.3, CAB.door[0], 1.375, 1.468, 1.38, 1.46);
      t.sideBox(mt, s, CAB.door[1], 11.3, 1.375, 1.468, 1.38, 1.46);
      for (const x of [5.6, 7.6, 10.0]) t.sideBox("black", s, x, x + 0.06, 1.3, 1.46, 0.7, 1.39);
      if (!look.museum) handWheel(t, s, 6.02, 1.27, 1.42, 0.09);
      else m.rod("fitting", [t.X(6.02), 1.3, s * 1.0], [t.X(6.02), 1.3, s * 1.44], 0.022, 5);
      pipe(t, "fitting", [[5.7, 1.32, s * 1.3], [8.3, 1.3, s * 1.3], [8.42, 1.24, s * 1.36]], 0.022, 4);
      // the injector's brass cocks under the cab
      lying(t, "brass", s * 1.38, 1.24, [[0.03, 8.4], [0.045, 8.44], [0.045, 8.62], [0.03, 8.72]], 6);
      for (const x of [8.48, 8.6]) m.rod("brass", [t.X(x), 1.14, s * 1.38], [t.X(x), 1.34, s * 1.38], 0.025, 5);
      pipe(t, "black", [[8.55, 1.14, s * 1.36], [8.6, 0.8, s * 1.3], [8.95, 0.55, s * 1.2]], 0.028, 4);
      // sand pipe and brake hanger to the drivers
      for (const x of COUPLED) m.rod("black", [t.X(x + 0.68), 0.3, s * 0.77], [t.X(x + 0.66), 1.2, s * 0.77], 0.035, 4, false);
    }
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      const [a, b] = CAB.door;
      for (const x of [a + 0.06, b - 0.1]) t.sideBox("black", s, x, x + 0.03, 0.5, 1.47, 1.36, 1.41);
      for (const y of [0.5, 0.8, 1.1]) t.sideBox("grey", s, a + 0.05, b - 0.05, y, y + 0.024, 1.24, 1.49);
    }
  });
  m.scope("reservoirs", () => {
    for (const s of [-1, 1]) {
      airReservoir(t, "black", s * 1.0, 1.05, 0.19, 9.0, 9.95);
      for (const x of [9.2, 9.75]) t.sideBox("fitting", s, x, x + 0.04, 1.2, 1.4, 0.95, 1.05);
    }
    const c = ngon(12, 0.2, 0, t.X(11.22), 0.62);
    m.sweep("black", "z", c, -0.5, c, 0.5);
    for (const z of [-0.3, 0.3]) t.box("black", 11.2, 11.24, 0.8, 0.96, z - 0.03, z + 0.03);
  });
  m.scope("motion bracket", () => {
    for (const s of [-1, 1]) {
      // the plate the slide bar and the link hang from
      t.sideBox("black", s, 4.68, 4.74, 0.7, 1.6, 0.5, 1.16);
      t.sideBox("black", s, 4.6, 5.3, 1.5, 1.56, 1.02, 1.22);
      t.sideBox("black", s, 2.95, 4.7, 1.6, 1.66, 1.0, 1.06);
    }
  });
}

// --- cylinders, motion, trucks --------------------------------------------------------------------

/** The kit's cylinder reaches to the gland, so that its crosshead runs where the photographs have it. */
const CYL = { x0: 2.2, x1: 3.5, y: 0.575, r: 0.33 };
const CHEST = 1.08;
const CASE = [2.25, 2.97] as const;
/** The casing round chest and cylinder: from the narrow box above, a shoulder, then leaning in to its foot (out, up). */
const CASE_RING: Pt[] = [[0.6, 0.41], [1.3, 0.41], [1.38, 0.46], [1.45, 0.8], [1.505, 1.1], [1.5, 1.2], [1.46, 1.27], [1.365, 1.31], [0.6, 1.31]];

function dressing(look: Look) {
  return (m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void => {
    const X = (x: number) => c.x1 + CYL.x0 - x;
    const [a, b] = CASE;
    const shim = { m, X } as unknown as Steam;
    const sec: Ring = CASE_RING.map(([z, y]): [number, number] => [s * z, y]);
    m.scope("casing", () => {
      m.sweep("paint", "x", sec, X(b), sec, X(a));
      // the flat box between it and the board
      const box: Ring = ([[0.6, 1.3], [1.365, 1.3], [1.365, 1.755], [0.6, 1.755]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
      m.sweep("paint", "x", box, X(b), box, X(a));
      const flank = (y: number): number => {
        for (let i = 2; i < CASE_RING.length; i++) { const [p, q] = [CASE_RING[i - 1]!, CASE_RING[i]!]; if (y <= q[1]) return p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]); }
        return 1.365;
      };
      const at = (off: number): Place => ([x, y]) => [X(x), y + (y > 1.2 ? off : 0), s * (flank(y) + off)];
      const [l, r] = [a + 0.045, b - 0.045];
      const head = look.museum ? [1.27, 1.2, 1.1, 0.8] : [1.1, 0.8];
      line(shim, "lining", at(0.006), [0, 0, s], [[l, 0.5], ...[...head].reverse().map((y): Pt => [l, y]), ...head.map((y): Pt => [r, y]), [r, 0.5]], 0.02, { closed: true });
      for (const x of [l + 0.07, r - 0.07]) m.rod("strap", [X(x), 1.17, s * 1.48], [X(x), 1.17, s * 1.53], 0.032, 7);
      // the indicator's cover and its two handles
      line(shim, "seam", at(0.005), [0, 0, s], [[2.52, 0.68], [2.52, 0.8], [2.55, 0.9], [2.68, 0.92], [2.7, 0.8], [2.7, 0.68]], 0.008);
      const face = onSide(shim, s, 1.369);
      if (look.museum) {
        line(shim, "seam", face, [0, 0, s], [[2.42, 1.4], [2.82, 1.4], [2.82, 1.64], [2.42, 1.64]], 0.01, { closed: true });
        for (const x of [2.5, 2.74]) m.rod("steel", [X(x), 1.4, s * 1.375], [X(x + 0.02), 1.335, s * 1.39], 0.007, 3);
      } else {
        line(shim, "lining", face, [0, 0, s], [[a + 0.05, 1.36], [b - 0.05, 1.36], [b - 0.05, 1.7], [a + 0.05, 1.7]], 0.02, { closed: true });
        ckdRoundel(shim, s, (a + b) / 2, 1.54, 1.367, 0.09);
      }
    });
    const drum = (mt: string, y: number, z: number, rows: readonly Pt[], n: number) => {
      for (let i = 0; i + 1 < rows.length; i++) m.sweep(mt, "x", ngon(n, rows[i]![0], Math.PI / n, s * z, y), X(rows[i]![1]), ngon(n, rows[i + 1]![0], Math.PI / n, s * z, y), X(rows[i + 1]![1]), i + 2 === rows.length);
    };
    m.scope("covers", () => {
      // the valve chest's flange and nose, the cylinder's cover with the tail rod's long sleeve
      drum("strap", CHEST, 1.13, [[0.205, 2.27], [0.205, 2.19], [0.16, 2.17], [0.09, 2.03]], 10);
      drum("strap", CHEST, 1.13, [[0.045, 2.04], [0.045, 1.93]], 6);
      drum("strap", CYL.y, 1.08, [[0.315, 2.27], [0.315, 2.2], [0.28, 2.17]], 14);
      drum("strap", CYL.y, 1.08, [[0.14, 2.18], [0.12, 2.0]], 8);
      drum("fitting", CYL.y, 1.08, [[0.12, 2.0], [0.12, 1.95]], 10);
      drum("sleeve", CYL.y, 1.08, [[0.062, 1.96], [0.062, 1.32]], 8);
      drum("strap", CYL.y, 1.08, [[0.31, 2.95], [0.31, 3.02], [0.2, 3.05], [0.1, 3.42]], 10);
      drum("strap", CHEST, 1.13, [[0.17, 2.95], [0.17, 3.03], [0.1, 3.1], [0.075, 3.4]], 8);
      // the drain cocks' pipe along the foot
      m.rod("fitting", [X(2.1), 0.35, s * 1.16], [X(3.0), 0.35, s * 1.16], 0.02, 5);
      m.rod(look.museum ? "brass" : "fitting", [X(2.05), 0.4, s * 1.2], [X(2.2), 0.42, s * 1.2], 0.025, 5);
    });
    m.scope("slide bar", () => {
      // one heavy bar over the piston rod, from the cylinder to the bracket
      m.sweep("rod", "x", ([[1.02, 0.72], [1.14, 0.72], [1.14, 0.79], [1.02, 0.79]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]), X(4.7), ([[1.02, 0.72], [1.14, 0.72], [1.14, 0.79], [1.02, 0.79]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]), X(3.02));
    });
  };
}

/** The crosshead clasps the bar over it: a cheek outside and a cap above. */
function crosshead(m: MeshBuilder, s: number, at: (k: number, off?: number, dz?: number) => Vec3): void {
  const z = 0.07;
  m.slab("fitting", [at(-0.15, 0.05, z), at(0.15, 0.05, z), at(0.15, 0.27, z), at(-0.15, 0.27, z)], [0, 0, s * 0.02]);
  m.slab("fitting", [at(-0.15, 0.225, -0.05), at(0.15, 0.225, -0.05), at(0.15, 0.225, z), at(-0.15, 0.225, z)], [0, 0.04, 0]);
}

/** The carrying axles' frames inside the wheels, drawn once each side with the axle box. */
function truck(t: Steam, f: { x0: number; x1: number }): void {
  const c = (f.x0 + f.x1) / 2;
  for (const s of [-1, 1]) {
    t.sideBox("frame", s, c - 0.5, c + 0.5, 0.5, 0.64, 0.6, 0.65);
    t.sideBox("frame", s, c - 0.13, c + 0.13, 0.3, 0.6, 0.6, 0.67);
  }
}

/** The plates on both cab sides. */
function numbers(t: Steam, look: Look): void {
  t.m.scope("numbers", () => { for (const s of [-1, 1]) csdNumberPlate(t, { side: s, x: 8.5, z: TANK.half - 0.004 }, 2.22, look.number, { w: 0.56, h: 0.2 }); });
}

export function csd433Spec(livery: string): LocoSpec {
  const look = LOOKS[livery]!;
  const orange = "#c23a24";
  return {
    title: "CSD 433.0",
    palette: csdPalette(PAINT, {
      door: { color: "#2b2d31", roughness: 0.35 },
      ring: { color: "#36383d", roughness: 0.5 },
      roof: { color: "#26272a", roughness: 0.65 },
      edge: { color: "#2c2e32", roughness: 0.5 },
      seam: { color: "#3a3c41", roughness: 0.5 },
      beam: { color: "#26272a", roughness: 0.6 },
      board: { color: "#332a26", roughness: 0.85 },
      boardRed: { color: "#d5301f", roughness: 0.45 },
      wheel: { color: look.museum ? orange : "#26272a", roughness: 0.5 },
      wheelRed: { color: "#c9301f", roughness: 0.45 },
      rodRed: { color: look.museum ? orange : "#c22a22", roughness: 0.45 },
      rod: { color: "#5a5955", metallic: 0.35, roughness: 0.4 },
      brass: { color: "#a07c40", metallic: 0.35, roughness: 0.45 },
      headMetal: { color: look.museum ? "#77746e" : "#3c3d3f", metallic: 0.2, roughness: 0.6 },
      star: { color: "#e65a35", roughness: 0.45 },
      starDark: { color: "#d04a28", roughness: 0.45 },
      starRim: { color: "#d9a64a", roughness: 0.5 },
      tyre: { color: "#46484b", metallic: 0.35, roughness: 0.45 },
      glass: { color: "#27323a", roughness: 0.15, glass: true },
      sleeve: { color: "#55585c", metallic: 0.3, roughness: 0.45 },
      rim: { color: "#5c5f63", metallic: 0.3, roughness: 0.45 },
      letter: { color: "#d9d8d2", roughness: 0.5 },
      blueLine: { color: "#2f7fae", roughness: 0.5 },
      bronze: { color: "#c98f5a", metallic: 0.2, roughness: 0.5 },
      coalLump: { color: "#232427", metallic: 0.1, roughness: 0.6 },
    }),
    heads: [0, LENGTH],
    beams: { front: false, rear: false },
    frame: { x0: 2.0, x1: 9.0, top: 1.3 },
    bogies: [{ x0: LEAD - 0.5, x1: LEAD + 0.5, y: 0.5 }, { x0: TRAIL - 0.5, x1: TRAIL + 0.5, y: 0.5 }],
    ownTruckFrames: true,
    drawOnTruckFrame: truck,
    gear: {
      wheels: [{ x: LEAD, d: 0.88, spokes: 8 }, ...COUPLED.map((x) => ({ x, d: 1.15, spokes: 10 })), { x: TRAIL, d: 0.88, spokes: 8 }],
      // at rest as 433.049 stands: the right cranks a little below their rear dead centre
      engines: [{ coupled: [1, 2, 3, 4], main: 3, cylinder: CYL, crank: 0.285, phase: 3.0, valveGear: true, trunnion: { x: 5.0, y: 1.14, foot: 0.37 }, valve: { x: 3.78, y: CHEST } }],
      leanWheels: true, hubCap: "cap", outerFacesOnly: true, ownCylinders: true, ownSlideBars: true, mainWeightSpan: 1.15,
      mainMat: look.museum ? "rodRed" : "rod",
      cylinderZ: 1.08, reference: 1, wheelMaterial: "wheel",
      cylinderDressing: dressing(look), crossheadParts: crosshead,
    },
    number: { text: look.number },
    extras: (t) => {
      smokebox(t, look);
      chimney(t, look);
      front(t, look);
      boiler(t, look);
      tanks(t, look);
      cab(t, look);
      bunker(t, look);
      beam(t, -1, REAR_BEAM, LENGTH);
      below(t, look);
      numbers(t, look);
    },
  };
}

/** The distant model's spec: the same shapes as the kit's plain ones, which the LOD adapter draws in place of the extras. */
export function csd433LodSpec(livery: string): LocoSpec {
  const s = csd433Spec(livery);
  const look = LOOKS[livery]!;
  return {
    ...s,
    frame: undefined,
    beams: { y0: 0.74, y1: 1.22, length: [BEAM, LENGTH - REAR_BEAM], half: 1.08 },
    boiler: { x0: DOOR.x, x1: CAB.x0, y: DOOR.y, r: R, smokebox: SMOKEBOX_END - DOOR.x },
    chimney: { x: 1.6, top: look.museum ? 4.34 : 4.2, r: look.museum ? 0.36 : 0.32 },
    domes: DOMES.map((x) => ({ x, top: 4.1, r: 0.48 })),
    runningBoard: { profile: [[0.66, 1.23], [1.3, BOARD_Y], [2.2, BOARD_Y]], half: 1.3, valance: 0.1, valanceMat: look.museum ? "edge" : "boardRed" },
    prisms: [
      { name: "side tanks", x0: TANK.x0, x1: TANK.x1, half: [[TANK.half, 1.62], [TANK.half, TANK.top]] },
      { name: "bunker", x0: CAB.post, x1: BUNKER.x1, half: [[TANK.half, TANK.foot], [TANK.half, BUNKER.side]] },
      { name: "coal box", x0: CAB.post, x1: BUNKER.x1, half: [[BUNKER.z, BUNKER.side], [BUNKER.z, BUNKER.boards]] },
    ],
    cab: { x0: CAB.x0, x1: CAB.post, half: [[TANK.half, TANK.foot], [TANK.half, CAB.sill], [1.4, CAB.eave], [0.55, 4.06]], roofY: CAB.eave, windows: [{ x0: 7.95, x1: 9.8, y0: 2.9, y1: 3.45 }] },
  };
}
