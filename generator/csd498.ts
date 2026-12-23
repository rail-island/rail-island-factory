// The CSD 498.1 "Albatros" (2'D1' h3, Skoda 1954) as the National Technical Museum
// shows 498.106 at Chomutov: ultramarine lined in red, the broad deflectors hung high
// beside the smokebox, a red star over the number plate, ladders up to the white-edged
// board. Drawn on the steam kit's running gear (steamLoco.ts, steamGear.ts) with a body
// of its own; the fittings its sister classes share are csdSteamParts.ts, the tender is
// csd498Tender.ts.
//
// Measured on the dimensioned drawing (assets/steam-498-1, 46.7 px/m; its figures:
// 25,569 mm over the buffers, bogie 2,300, drivers 3 x 1,930, 2,900 to the trailing axle,
// boiler axis 3,250, chimney 4,490) and, across the engine, on the head-on photograph
// (338 px/m at the smokebox ring, 481 at the buffer heads):
//   axles 1.80, 4.10, 5.66, 7.59, 9.52, 11.45 and 14.35 m; ring 2.0, radius 0.96, door
//   0.80, star 0.44 across, plate 0.585 x 0.205 half a metre below the middle; deflectors
//   1.25 - 3.73, foot 2.86, crown 4.10, 1.49 out at most and 0.98 at the crown; chimney
//   2.69 - 3.66; domes 5.40 - 6.39, 6.85 - 7.82 and 8.22 - 9.26; board 2.41 - 13.73 at
//   2.68; cylinder casing 2.64 - 3.55, 0.58 - 1.69 m high; cab 13.73 - 16.47, eave 3.74.
// See docs/models/recognisable-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads,
// y up from the rail top, z to its right.

import { airReservoir, beamLamp, couplingAndHose, csdNumberPlate, csdPalette, doorX, frontLadder, grabRail, handWheel, hoopRail, makersPlate, redStar, roundBuffers, roundDome, sandBox, skodaRoundel, smokeboxDoor, topHeadlight, turboGenerator, type SmokeboxDoor } from "./csdSteamParts.ts";
import { csdTender, csdTenderLod } from "./csd498Tender.ts";
import { hoop, line, lying, onSide, panel, pipe, sheet, turned, type Place } from "./fr241pParts.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

export const CSD498_NUMBER = "498.106";
const PAINT = "#2a2c5a";

const LEAD = [1.8, 4.1];
const COUPLED = [5.66, 7.59, 9.52, 11.45];
const TRAIL = 14.35;
/** The joint to the tender, under the bellows. */
const END = 16.56;

const BEAM = 0.65;
const PLATFORM = 1.257;
/** The running board: from the ladder's head to the cab, its white edge. */
const BOARD = { x0: 2.41, x1: 13.73, y: 2.684, edge: 0.128, half: 1.47 };

const DOOR: SmokeboxDoor = { x: 2.0, y: 3.25, ring: 0.96, r: 0.8, dish: 0.18, bolts: 18, dogs: 11 };
/** Smokebox end, barrel, firebox: (x, axis, radius). */
const BARREL: Array<{ x: number; y: number; r: number }> = [
  { x: 4.41, y: 3.25, r: 0.965 },
  { x: 11.24, y: 3.205, r: 1.035 },
  { x: 12.94, y: 3.1, r: 1.02 },
  { x: 14.0, y: 3.06, r: 1.01 },
];
const N = 24;
const circle = (y: number, r: number): Ring => ngon(N, r, 0, 0, y);

function barrelAt(x: number): { y: number; r: number } {
  if (x <= BARREL[0]!.x) return BARREL[0]!;
  for (let i = 1; i < BARREL.length; i++) {
    const [a, b] = [BARREL[i - 1]!, BARREL[i]!];
    if (x > b.x) continue;
    const k = (x - a.x) / (b.x - a.x);
    return { y: a.y + k * (b.y - a.y), r: a.r + k * (b.r - a.r) };
  }
  return BARREL.at(-1)!;
}
/** The boiler's half width at (x, y). */
const skin = (x: number, y: number): number => { const b = barrelAt(x); return Math.sqrt(Math.max(0.01, b.r ** 2 - (y - b.y) ** 2)); };

// --- the front ----------------------------------------------------------------------------------

function smokebox(t: Steam): void {
  const m = t.m;
  smokeboxDoor(t, DOOR);
  m.scope("smokebox", () => {
    hoop(t, "smokebox", DOOR.x + 0.12, circle(DOOR.y, 0.95), BARREL[0]!.x + 0.01, circle(DOOR.y, 0.968));
    // the box over the crown behind the chimney, the ledge before it, the regulator box on the flanks
    t.section("smokebox", 4.23, 4.74, mirrored([[0.5, 3.95], [0.5, 4.2], [0.4, 4.29]]));
    t.section("smokebox", 2.14, 2.7, mirrored([[0.36, 4.0], [0.36, 4.17], [0.28, 4.215]]));
    for (const s of [-1, 1]) {
      if (s < 0) t.sideBox("fitting", s, 4.0, 4.3, 3.62, 3.7, 0.86, 1.0);
    }
    // the saddle
    t.box("grey", 2.2, 4.3, 1.5, 2.42, -0.62, 0.62);
  });
  m.scope("front marks", () => {
    redStar(t, 1, doorX(DOOR, 0) - 0.004, DOOR.y + 0.07, 0, 0.235);
    csdNumberPlate(t, { end: 1, x: doorX(DOOR, 0.4) - 0.01 }, DOOR.y - 0.5, CSD498_NUMBER);
  });
  topHeadlight(t, 1, 1.5, 4.05, 0, 0.21);
  // its cable, hanging in a loop over the door
  pipe(t, "black", [[1.85, 3.85, -0.12], [1.84, 3.66, -0.25], [1.84, 3.58, -0.42], [1.86, 3.68, -0.56], [1.95, 3.86, -0.66]], 0.012, 3);
}

/** The deflectors' section from the foot up: (height, how far out). */
const DEFLECTOR: Pt[] = [[2.857, 1.41], [2.94, 1.445], [3.12, 1.482], [3.36, 1.492], [3.61, 1.45], [3.8, 1.35], [3.985, 1.165], [4.105, 0.985]];
const DEFLECTOR_REAR = 3.73;
/** The front edge: rounded at the foot, upright, cut back over the top corner. */
const deflectorFront = (y: number): number => (y < 3.0 ? 1.25 + 0.12 * ((3.0 - y) / 0.143) ** 2 : y <= 3.61 ? 1.25 : 1.25 + ((y - 3.61) / 0.495) * 0.465);

function deflectors(t: Steam): void {
  const m = t.m;
  const zAt = (y: number): number => {
    for (let i = 1; i < DEFLECTOR.length; i++) {
      const [a, b] = [DEFLECTOR[i - 1]!, DEFLECTOR[i]!];
      if (y <= b[0] + 1e-9) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
    }
    return DEFLECTOR.at(-1)![1];
  };
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      const at = (off: number): Place => ([x, y]) => [t.X(x), y + (y > 3.36 ? off * Math.min(1, (y - 3.36) * 1.6) : 0), s * (zAt(y) + off)];
      for (let i = 0; i + 1 < DEFLECTOR.length; i++) {
        const [a, b] = [DEFLECTOR[i]!, DEFLECTOR[i + 1]!];
        // the crown falls to the rear: the last strip is a wedge
        const o: Pt[] = i + 2 === DEFLECTOR.length
          ? [[deflectorFront(a[0]), a[0]], [DEFLECTOR_REAR, a[0]], [1.95, b[0]], [deflectorFront(b[0]), b[0]]]
          : [[deflectorFront(a[0]), a[0]], [DEFLECTOR_REAR, a[0]], [DEFLECTOR_REAR, b[0]], [deflectorFront(b[0]), b[0]]];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Vec3 = [0, (a[1] - b[1]) / l, (s * (b[0] - a[0])) / l];
        const P = o.map(([x, y]): Vec3 => [t.X(x), y, s * zAt(y)]);
        // blue without, black within
        m.slab("paint", P, [0, -n[1] * 0.02, -n[2] * 0.02]);
        const q = P.map((p): Vec3 => [p[0], p[1] - n[1] * 0.024, p[2] - n[2] * 0.024]);
        m.facets("black", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -n[1], -n[2]]);
      }
      // the red line a hand's breadth inside the edge
      const g = 0.055;
      const ys = DEFLECTOR.map((p) => p[0]).filter((y) => y > 2.95 && y < 3.98);
      const path: Pt[] = [[1.36, 2.925], [DEFLECTOR_REAR - g, 2.925], [DEFLECTOR_REAR - g, 2.94], ...ys.map((y): Pt => [DEFLECTOR_REAR - g, y]), [DEFLECTOR_REAR - g, 3.945], [2.75, 3.985], [1.98, 4.05], [1.71, 4.05], [deflectorFront(3.985) + g, 3.985], ...[...ys].reverse().map((y): Pt => [deflectorFront(y) + g, y]), [1.31, 2.98]];
      line(t, "lining", at(0.007), [0, 0.01, s], path, 0.022, { closed: true });
      skodaRoundel(t, s, 2.37, 3.17, 1.488, 0.18);
      // the stays to the smokebox
      const stay = (x: number, y: number, x2: number, dy: number) => m.rod("strap", [t.X(x), y, s * (zAt(y) - 0.012)], [t.X(x2), DOOR.y + dy, s * (Math.sqrt(0.95 ** 2 - dy ** 2) - 0.02)], 0.018, 4, false);
      stay(1.62, 3.98, 2.2, 0.66);
      stay(1.4, 3.45, 2.2, 0.2);
      stay(3.6, 3.95, 3.5, 0.66);
      stay(3.6, 2.95, 3.5, -0.2);
    }
  });
}

function front(t: Steam): void {
  const m = t.m;
  m.scope("apron", () => {
    // the sheet sweeping up from the platform to the smokebox, closed at the sides by the frames
    const p: Pt[] = [[1.24, PLATFORM], [1.42, 1.36], [1.58, 1.55], [1.76, 1.86], [1.9, 2.15], [2.02, 2.4]];
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = [p[i]!, p[i + 1]!];
      const ring: Ring = [[t.X(a[0]), a[1]], [t.X(b[0]), b[1]], [t.X(b[0]), 1.2], [t.X(a[0]), 1.2]];
      const [wa, wb] = [0.645 - 0.05 * (i / 5), 0.645 - 0.05 * (i / 5)];
      m.sweep("grey", "z", ring, -wa, ring, wb);
    }
    // the step on brackets, the shut hatch below it, the grab irons under the door
    t.box("black", 1.74, 2.01, 2.035, 2.06, -0.47, 0.47);
    for (const z of [-0.42, 0, 0.42]) m.slab("black", [[t.X(1.76), 2.04, z], [t.X(1.9), 2.04, z], [t.X(1.86), 1.88, z]], [0, 0, 0.02]);
    const k = 0.31 / 0.18;
    m.slab("black", [[t.X(1.585), 1.55 + 0.02, -0.25], [t.X(1.585), 1.57, 0.25], [t.X(1.585 + 0.18 / k * 0.98), 1.75, 0.25], [t.X(1.585 + 0.18 / k * 0.98), 1.75, -0.25]], [-0.05, 0, 0]);
    // the rivets of the frame plates beside it
    for (const s of [-1, 1]) {
      const heads: Vec3[] = [];
      for (let i = 0; i < 6; i++) for (const y of [1.34, 1.62]) {
        const x = 1.8 + i * 0.15;
        const z = s * 0.622;
        const d = 0.016;
        const q: Vec3[] = [[t.X(x - d), y - d, z], [t.X(x + d), y - d, z], [t.X(x + d), y + d, z], [t.X(x - d), y + d, z]];
        for (let j = 0; j < 4; j++) heads.push(q[j]!, q[(j + 1) % 4]!, [t.X(x), y, s * 0.637]);
      }
      m.facets("strap", heads, [0, 0, s]);
      t.sideBox("grey", s, 2.03, 2.66, 1.2, 1.72, 0.3, 0.62);
    }
  });
  m.scope("buffer beam", () => {
    t.box("beam", BEAM, 0.93, 0.866, 1.23, -1.12, 1.12);
    t.box("grey", BEAM - 0.02, 1.26, 1.232, PLATFORM, -1.14, 1.14);
    t.box("frame", 0.92, 2.2, 0.9, 1.21, -0.56, 0.56);
    const heads: Vec3[] = [];
    for (const z of [-0.6, -0.34, -0.2, 0.2, 0.34, 0.6]) for (const y of [0.93, 1.17]) {
      const [X, d] = [t.X(BEAM) + 0.002, 0.018];
      const q: Vec3[] = [[X, y - d, z - d], [X, y - d, z + d], [X, y + d, z + d], [X, y + d, z - d]];
      for (let j = 0; j < 4; j++) heads.push(q[j]!, q[(j + 1) % 4]!, [X + 0.018, y, z]);
    }
    m.facets("beam", heads, [1, 0, 0]);
    roundBuffers(t, 1, BEAM, 0);
    couplingAndHose(t, 1, BEAM);
  });
  m.scope("front platform", () => {
    for (const s of [-1, 1]) {
      // the wing the ladder stands on, the steps under the beam's end, the guard iron
      t.sideBox("grey", s, 1.2, 1.78, 1.2, 1.24, 0.64, 1.5);
      for (const [y, a] of [[0.93, 1.18], [0.485, 1.12]] as const) t.sideBox("grey", s, 0.8, 1.14, y, y + 0.035, a, 1.44);
      for (const x of [0.85, 1.07]) m.slab("black", [[t.X(x), 1.21, s * 1.1], [t.X(x), 1.21, s * 1.16], [t.X(x), 0.5, s * 1.2], [t.X(x), 0.5, s * 1.14]], [-0.02, 0, 0]);
      m.slab("black", [[t.X(0.82), 0.87, s * 0.72], [t.X(0.98), 0.87, s * 0.72], [t.X(0.96), 0.13, s * 0.75], [t.X(0.84), 0.13, s * 0.75]], [0, 0, s * 0.03]);
      hoopRail(t, 0.8, s * 1.07, PLATFORM - 0.01, 1.93, 1.0);
      beamLamp(t, 1, 0.84, 1.5, s * 0.76, PLATFORM, { ring: "chrome" });
      frontLadder(t, s, { x0: 1.42, y0: 1.24, x1: 2.42, y1: BOARD.y - 0.01, z0: 1.1, z1: 1.47, steps: 5 });
    }
    turboGenerator(t, 2.14, 2.03, 0.86, 0.14);
    pipe(t, "black", [[2.4, 2.16, 0.86], [2.44, 2.4, 0.9], [2.6, 2.62, 0.86]], 0.03, 4);
    pipe(t, "fitting", [[2.1, 1.3, 0.72], [2.12, 2.2, 0.74], [2.3, 2.62, 0.78]], 0.028, 4);
    // on the left the pump under its curved sheet
    t.box("black", 2.1, 2.62, 1.74, 2.06, -1.06, -0.76);
    const arc: Pt[] = [[2.62, 2.25], [2.24, 2.24], [2.0, 2.1], [1.9, 1.82]];
    for (let i = 0; i + 1 < arc.length; i++) {
      const [a, b] = [arc[i]!, arc[i + 1]!];
      m.slab("grey", [[t.X(a[0]), a[1], -0.6], [t.X(a[0]), a[1], -1.16], [t.X(b[0]), b[1], -1.16], [t.X(b[0]), b[1], -0.6]], i === 2 ? [-0.02, 0, 0] : [0, -0.02, 0]);
    }
  });
}

// --- the boiler and what stands on it -----------------------------------------------------------

/** A stretch of the boiler: blue down to where the lagging turns under, black below. */
function flank(t: Steam, a: { x: number; y: number; r: number }, b: { x: number; y: number; r: number }): void {
  const [s0, s1] = [circle(a.y, a.r), circle(b.y, b.r)];
  const [X0, X1] = [t.X(a.x), t.X(b.x)];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const w = -((i + 0.5) / N) * Math.PI * 2;
    const [p, q, u, v] = [s0[i]!, s0[j]!, s1[j]!, s1[i]!];
    t.m.facets(Math.sin(w) < -0.6 ? "black" : "paint", [[X0, p[1], p[0]], [X0, q[1], q[0]], [X1, u[1], u[0]], [X0, p[1], p[0]], [X1, u[1], u[0]], [X1, v[1], v[0]]], [0, Math.sin(w), Math.cos(w)]);
  }
}

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => { for (let i = 0; i + 1 < BARREL.length; i++) flank(t, BARREL[i]!, BARREL[i + 1]!); });
  m.scope("boiler bands", () => {
    const band = (x: number, mt: string, w: number, grow: number) => {
      const b = barrelAt(x);
      const r = circle(b.y, b.r + grow);
      for (let i = 0; i < N; i++) {
        const a = -((i + 0.5) / N) * Math.PI * 2;
        if (Math.sin(a) < -0.6) continue;
        const [p, q] = [r[i]!, r[(i + 1) % N]!];
        const [X0, X1] = [t.X(x - w / 2), t.X(x + w / 2)];
        m.facets(mt, [[X0, p[1], p[0]], [X0, q[1], q[0]], [X1, q[1], q[0]], [X0, p[1], p[0]], [X1, q[1], q[0]], [X1, p[1], p[0]]], [0, Math.sin(a), Math.cos(a)]);
      }
    };
    for (const x of [4.95, 6.62, 8.05, 9.62, 11.2]) for (const d of [-0.045, 0.045]) band(x + d, "lining", 0.014, 0.006);
  });
  m.scope("firebox", () => {
    // its flanks run straight down through the board to the ashpan, the throat cut back
    const ring = (o: Pt[]): Ring => o.map(([x, y]): [number, number] => [t.X(x), y]);
    const [hi, lo] = [ring([[11.35, 2.55], [13.72, 2.55], [13.72, 3.1], [11.35, 3.1]]), ring([[11.45, 2.55], [11.75, 2.1], [12.1, 1.45], [13.62, 1.45], [13.62, 2.55]])];
    m.sweep("paint", "z", hi, -1.022, hi, 1.022);
    m.sweep("paint", "z", lo, -1.06, lo, 1.06);
    for (const s of [-1, 1]) {
      // the wash-out plugs along the crown, the mud door and the strap below the board
      for (const x of [11.96, 12.4, 12.85, 13.25]) {
        const b = barrelAt(x);
        const a = (43 * Math.PI) / 180;
        const P = (r: number): Vec3 => [t.X(x), b.y + (b.r + r) * Math.sin(a), s * (b.r + r) * Math.cos(a)];
        const q = [0, 1, 2, 3, 4, 5].map((i): Vec3 => { const k = (i * Math.PI) / 3; const e = 0.085 * Math.sin(k); const p = P(0.004); return [p[0] + 0.085 * Math.cos(k), p[1] + e * Math.cos(a), p[2] - s * e * Math.sin(a)]; });
        m.facets("works", q.flatMap((p, i) => [p, q[(i + 1) % 6]!, P(0.045)]), [0, Math.sin(a), s * Math.cos(a)]);
      }
      m.rod("works", [t.X(12.55), 2.24, s * 1.05], [t.X(12.55), 2.24, s * 1.08], 0.08, 8);
    }
    // the ashpan between the trailing wheels
    t.box("black", 12.3, 13.7, 0.62, 1.46, -0.86, 0.86);
  });
  m.scope("chimney", () => {
    m.emit("smoke", [t.X(3.175), 4.49, 0], 0.24);
    turned(t, "smokebox", 3.175, 0, [[0.33, 4.05], [0.27, 4.17], [0.245, 4.42], [0.275, 4.45], [0.23, 4.49]], 14, 0.45);
    sheet(t, "inside", ([u, v]) => [t.X(3.175) + u + Math.sign(u) * 0.225, 4.493, v], ngon(14, 0.19, Math.PI / 14, 0, 0) as Pt[], [0, 1, 0]);
  });
  m.scope("domes", () => {
    m.scope("feed dome", () => roundDome(t, "paint", 5.9, 4.1, 4.45, 0.5));
    m.scope("steam dome", () => roundDome(t, "paint", 8.74, 4.1, 4.48, 0.53));
  });
  sandBox(t, "paint", { x0: 6.85, x1: 7.82, foot: 3.9, top: 4.42, half: 0.6, feet: [6.17, 7.13, 8.05, 9.25], down: 2.76, skin, pipe: "black" });
  m.scope("mountings", () => {
    // the feed pipes with their valves down both flanks
    for (const s of [-1, 1]) {
      const run: Array<[number, number, number]> = [[5.9, 4.24, s * 0.42], [5.93, 4.18, s * 0.56]];
      for (const y of [4.0, 3.7, 3.3, 2.72]) run.push([5.95 + (y < 3.75 ? 0.17 : 0), y, s * (skin(6, y) + 0.06)]);
      pipe(t, "fitting", run, 0.05, 5);
      const w = skin(5.62, 3.62);
      m.rod("works", [t.X(5.62), 3.62, s * (w - 0.02)], [t.X(5.62), 3.63, s * (w + 0.03)], 0.09, 6);
      // the steam dome's valve and its pipe
      t.sideBox("fitting", s, 9.12, 9.4, 4.12, 4.24, 0.2, 0.42);
      pipe(t, "fitting", [[9.3, 4.2, s * 0.4], [9.55, 4.04, s * 0.68], [9.85, 3.86, s * 0.86], [10.5, 3.82, s * 0.88]], 0.026, 4);
    }
    turned(t, "fitting", 10.43, 0, [[0.09, 4.2], [0.09, 4.31], [0.065, 4.33], [0.055, 4.45]], 6);
    // the box and pump valves on the left flank with their bent pipes
    pipe(t, "fitting", [[8.95, 4.3, -0.4], [8.85, 3.95, -0.76], [8.6, 3.5, -1.02], [8.2, 3.28, -1.08], [7.95, 3.2, -1.08], [7.93, 2.78, -1.05]], 0.028, 4);
    pipe(t, "black", [[8.75, 2.72, -1.12], [8.75, 3.48, -1.1], [10.1, 3.52, -1.09]], 0.028, 3);
    m.rod("paint", [t.X(10.25), 3.02, -1.13], [t.X(10.25), 3.46, -1.13], 0.13, 8);
    // the clack box on the firebox and the pipe over the crown to it
    for (const s of [-1, 1]) {
      t.sideBox("fitting", s, 12.3, 12.62, 3.3, 3.42, 0.96, 1.12);
      pipe(t, "black", [[12.0, 4.14, s * 0.12], [12.1, 4.0, s * 0.5], [12.35, 3.75, s * 0.82], [12.45, 3.42, s * 1.03]], 0.04, 5);
    }
  });
  m.scope("handrails", () => {
    const rail = (s: number, x0: number, x1: number, y: number, posts: readonly number[], r = 0.018) => {
      m.rod("fitting", [t.X(x0), y, s * (skin(x0, y) + 0.07)], [t.X(x1), y, s * (skin(x1, y) + 0.07)], r, 5);
      for (const x of posts) m.rod("fitting", [t.X(x), y, s * (skin(x, y) - 0.03)], [t.X(x), y, s * (skin(x, y) + 0.066)], 0.014, 4, false);
    };
    for (const s of [-1, 1]) {
      rail(s, 4.95, 13.4, 3.955, [5.0, 6.6, 8.05, 9.65, 11.2, 12.6]);
      if (s < 0) rail(s, 9.4, 13.4, 3.84, [9.45, 12.1], 0.024);
    }
  });
  m.scope("cab hood", () => {
    // the hood on the firebox before the cab, its front box with the fittings' pipes
    const sec = mirrored([[0.72, 3.72], [0.72, 4.05], [0.6, 4.23], [0.36, 4.375]]);
    t.section("paint", 13.0, 13.7, sec);
    t.section("works", 12.92, 13.0, mirrored([[0.6, 3.9], [0.6, 4.15], [0.45, 4.32]]));
    for (const z of [-0.4, 0.4]) m.rod("fitting", [t.X(12.7), 4.24, z], [t.X(12.95), 4.24, z], 0.03, 4);
  });
}

function board(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, BOARD.x0, BOARD.x1, BOARD.y - 0.035, BOARD.y - 0.004, 0.8, BOARD.half - 0.012);
      // its brackets with the small red marks below the edge
      for (const x of [8.1]) t.sideBox("black", s, x, x + 0.05, BOARD.y - 0.16, BOARD.y - 0.035, 0.85, 1.4);
      for (const x of [2.6, 4.85]) t.sideBox("rodRed", s, x, x + 0.07, BOARD.y - BOARD.edge - 0.08, BOARD.y - BOARD.edge - 0.002, BOARD.half - 0.03, BOARD.half - 0.015);
    }
  });
  m.scope("white edge", () => { for (const s of [-1, 1]) t.sideBox("white", s, BOARD.x0 - 0.02, BOARD.x1, BOARD.y - BOARD.edge, BOARD.y, BOARD.half - 0.012, BOARD.half + 0.006); });
  for (const s of [-1, 1]) airReservoir(t, "paint", s * 1.2, 2.31, 0.23, 3.72, 5.64, BOARD.y - 0.035);
  m.scope("frames", () => {
    // the plate frames and what fills the space under the boiler: no daylight between the wheels
    t.box("frame", 4.35, 12.4, 0.64, 2.25, -0.5, 0.5);
    t.box("frame", 12.4, 16.2, 0.9, 1.5, -0.6, 0.6);
  });
  m.scope("foot plank", () => {
    for (const s of [-1, 1]) {
      t.sideBox("grey", s, 3.78, 6.95, 0.5, 0.545, 1.28, 1.48);
      // the hanger from the reversing gear's stand, the strut at the front
      t.sideBox("grey", s, 6.62, 6.68, 0.54, 1.62, 1.43, 1.465);
      t.sideBox("grey", s, 6.4, 6.9, 1.56, 1.62, 1.3, 1.46);
      m.slab("grey", ([[6.62, 1.6], [6.68, 1.6], [6.1, 2.0], [6.04, 2.0]] as Pt[]).map(onSide(t, s, 1.4)), [0, 0, -s * 0.03]);
    }
  });
  m.scope("reversing gear", () => {
    for (const s of [-1, 1]) {
      // the link's stand down from the board, the lifting arm with its counterweight, the long rod
      for (const x of [5.62, 6.05]) panel(t, "grey", s, [[x, 1.5], [x + 0.07, 1.5], [x + 0.07, 2.65], [x, 2.65]], 1.29, 0.04);
      t.sideBox("grey", s, 5.62, 6.4, 1.98, 2.08, 1.25, 1.3);
      t.cylZ("fitting", 6.09, 2.03, s * 0.9, s * 1.34, 0.055, 8);
      lying(t, "grey", s * 1.36, 2.06, [[0.05, 6.1], [0.1, 6.34], [0.115, 6.62], [0.06, 6.66]], 6);
      m.rod("rod", [t.X(6.1), 2.16, s * 1.38], [t.X(13.7), 2.3, s * 1.38], 0.026, 4);
      handWheel(t, s, 5.38, 2.1, 1.33);
      if (s < 0) handWheel(t, s, 10.45, 2.12, 1.33);
    }
  });
  m.scope("pumps", () => {
    // left: the compressor hung between the drivers, its ribbed cylinder below
    const post = (mt: string, y0: number, y1: number, r: number, n = 8) => m.rod(mt, [t.X(8.6), y0, -1.22], [t.X(8.6), y1, -1.22], r, n);
    post("fitting", 1.56, 2.02, 0.16);
    for (let i = 0; i < 3; i++) post("grey", 1.62 + i * 0.13, 1.665 + i * 0.13, 0.195);
    post("black", 2.02, 2.14, 0.11, 6);
    post("paint", 2.14, 2.49, 0.17, 10);
    t.sideBox("black", -1, 8.35, 8.85, 2.48, 2.62, 1.0, 1.35);
    // right: the feed pump lying under the board
    lying(t, "black", 1.2, 2.33, [[0.15, 7.5], [0.15, 7.95], [0.1, 7.96], [0.1, 8.42], [0.15, 8.43], [0.15, 8.92]], 6);
    // the mechanical lubricators beside the front driver
    t.sideBox("fitting", 1, 5.05, 5.4, 1.98, 2.24, 1.1, 1.34);
    lying(t, "fitting", 1.22, 2.12, [[0.1, 4.82], [0.1, 5.05]], 6);
  });
  m.scope("exhaust injector pipes", () => {
    // left: the thick lagged pipe elbowed down behind the last driver
    lying(t, "black", -1.13, 2.36, [[0.06, 10.5], [0.12, 11.0], [0.12, 11.4], [0.15, 11.42], [0.15, 11.62]], 8);
    pipe(t, "strap", [[11.6, 2.36, -1.14], [12.02, 2.36, -1.16], [12.2, 2.26, -1.18], [12.3, 2.05, -1.2], [12.62, 1.2, -1.24], [12.74, 1.06, -1.24], [12.92, 1.0, -1.24], [13.9, 0.98, -1.22]], 0.085, 6);
    // right: two thinner ones
    pipe(t, "strap", [[11.2, 2.44, 1.16], [11.5, 2.34, 1.2], [12.8, 2.32, 1.22], [13.0, 2.2, 1.22], [13.04, 1.25, 1.22], [13.14, 1.12, 1.22], [14.2, 1.06, 1.22], [14.32, 0.94, 1.22], [14.34, 0.72, 1.24]], 0.055, 4);
    pipe(t, "strap", [[13.2, 3.95, 0.72], [13.2, 3.6, 0.93], [13.18, 2.72, 1.16], [13.18, 1.36, 1.24], [13.3, 1.24, 1.24], [14.5, 1.18, 1.24], [14.66, 0.98, 1.24]], 0.05, 4);
  });
}

// --- the cab ------------------------------------------------------------------------------------

const CAB = { x0: 13.73, x1: 16.44, foot: 1.76, half: 1.47, sill: 3.06, eave: 3.74 };
/** Where the slanting front wall meets the firebox. */
const WALL = { x: 13.36, z: 0.86 };
const EAVE_Z = 1.36;
const sideAt = (y: number): number => CAB.half - (Math.max(0, y - CAB.sill) / (CAB.eave - CAB.sill)) * (CAB.half - EAVE_Z);
/** The roof's right half from the eave to the crown, and how far forward its front edge reaches at each point. */
const ROOF: Pt[] = [[1.39, 3.73], [1.06, 4.06], [0.64, 4.32], [0.3, 4.42], [0, 4.44]];
const HOOD = [13.62, 13.46, 13.32, 13.24, 13.2];

function cab(t: Steam): void {
  const m = t.m;
  const T = 0.03;
  const on = (s: number, off: number): Place => ([x, y]) => [t.X(x), y, s * (sideAt(y) + off)];
  /** On the slanting front wall: k from the side (0) to the firebox (1). */
  const wall = (s: number, off: number): Place => ([k, y]) => [t.X(CAB.x0 + k * (WALL.x - CAB.x0)) + off, y, s * (sideAt(y) + k * (WALL.z - sideAt(y)) + off * 0.6)];
  m.scope("cab", () => {
    m.scope("sheets", () => {
      for (const s of [-1, 1]) {
        // side and door below the sill, the window posts leaning in above it
        panel(t, "paint", s, [[CAB.x0, CAB.foot], [15.55, CAB.foot], [15.55, CAB.sill], [CAB.x0, CAB.sill]], CAB.half, T);
        panel(t, "paint", s, [[15.55, CAB.foot], [CAB.x1, CAB.foot], [CAB.x1, CAB.sill], [15.55, CAB.sill]], CAB.half - 0.02, T - 0.01);
        m.slab("paint", ([[CAB.x0, CAB.sill], [CAB.x1, CAB.sill], [CAB.x1, CAB.eave], [CAB.x0, CAB.eave]] as Pt[]).map(on(s, 0)), [0, 0, -s * T]);
        // the foot sheet running back and up to the frame
        panel(t, "black", s, [[15.0, 1.55], [16.4, 1.55], [16.4, CAB.foot + 0.02], [CAB.x0 + 0.005, CAB.foot + 0.02], [CAB.x0 + 0.005, 1.68]], CAB.half - 0.033, 0.03);
        const n: Vec3 = [1, 0, s * 0.6];
        for (const [y0, y1] of [[1.7, CAB.sill], [CAB.sill, 3.95]] as Pt[]) {
          sheet(t, "paint", wall(s, 0), [[0, y0], [1, y0], [1, y1], [0, Math.min(y1, CAB.eave)]], n);
          sheet(t, "inside", wall(s, -0.025), [[0, y0], [1, y0], [1, y1], [0, Math.min(y1, CAB.eave)]], [-1, 0, -s * 0.6]);
        }
        // its window
        const g: Pt[] = [[0.1, 3.14], [0.72, 3.2], [0.72, 3.78], [0.1, 3.66]];
        m.slab("fitting", ([[0.05, 3.1], [0.78, 3.16], [0.78, 3.84], [0.05, 3.7]] as Pt[]).map(wall(s, 0.02)), [-0.03, 0, -s * 0.02]);
        m.slab("glass", g.map(wall(s, 0.026)), [-0.01, 0, -s * 0.006]);
        m.slab("glass", g.map(wall(s, -0.04)), [0.01, 0, s * 0.006]);
      }
      t.box("black", 13.74, 16.5, 1.7, 1.75, -1.42, 1.42);
      for (const s of [-1, 1]) m.slab("black", [[t.X(13.76), 1.694, s * 0.8], [t.X(13.76), 1.694, s * 1.468], [t.X(13.73), 1.694, s * 1.468], [t.X(13.36), 1.694, s * 0.86], [t.X(13.36), 1.694, s * 0.8]], [0, 0.03, 0]);
    });
    m.scope("roof", () => {
      const last = ROOF.length - 1;
      const [end, th] = [16.47, 0.03];
      for (const s of [-1, 1]) for (let i = 0; i < last; i++) {
        const [a, b] = [ROOF[i]!, ROOF[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Pt = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
        const P = (p: Pt, x: number, d: number): Vec3 => [t.X(x), p[1] - n[1] * d, s * (p[0] - n[0] * d)];
        const [f0, f1] = [HOOD[i]!, HOOD[i + 1]!];
        m.facets("roof", [P(a, f0, 0), P(a, end, 0), P(b, end, 0), P(a, f0, 0), P(b, end, 0), P(b, f1, 0)], [0, n[1], s * n[0]]);
        m.facets("inside", [P(a, f0, th), P(a, end, th), P(b, end, th), P(a, f0, th), P(b, end, th), P(b, f1, th)], [0, -n[1], -s * n[0]]);
        m.facets("roof", [P(a, end, 0), P(b, end, 0), P(b, end, th), P(a, end, 0), P(b, end, th), P(a, end, th)], [-1, 0, 0]);
        m.facets("roof", [P(a, f0, 0), P(b, f1, 0), P(b, f1, th), P(a, f0, 0), P(b, f1, th), P(a, f0, th)], [1, 0, s * 0.3]);
        // the dark front under the roof's edge down to the hood and firebox
        if (i < 3) {
          const foot = (k: number): Vec3 => [t.X(HOOD[k]! + 0.1), [3.73, 3.62, 3.6, 3.9][k]!, s * [1.32, 0.9, 0.7, 0.3][k]!];
          const [p, q, u, v] = [P(a, f0 + 0.03, th), P(b, f1 + 0.03, th), foot(i), foot(i + 1)];
          m.facets("black", [p, u, v, p, v, q], [1, -0.4, s * 0.4]);
          m.facets("inside", [p, u, v, p, v, q], [-1, 0.4, -s * 0.4]);
        }
      }
      for (const s of [-1, 1]) {
        m.slab("roof", [[t.X(HOOD[0]!), 3.7, s * 1.395], [t.X(16.47), 3.7, s * 1.395], [t.X(16.47), 3.745, s * 1.385], [t.X(HOOD[0]!), 3.745, s * 1.385]], [0, 0, -s * 0.03]);
        // the two skylights with their flaps in each slope
        const at = (off: number): Place => ([x, k]) => { const [a, b] = [ROOF[1]!, ROOF[2]!]; return [t.X(x), a[1] + k * (b[1] - a[1]) + off * 0.85, s * (a[0] + k * (b[0] - a[0]) + off * 0.53)]; };
        for (const [a, b] of [[13.86, 14.55], [14.7, 15.45]] as const) {
          m.slab("fitting", ([[a, 0.18], [b, 0.18], [b, 0.86], [a, 0.86]] as Pt[]).map(at(0.02)), [0, -0.03, -s * 0.02]);
          for (const [u, v] of [[a + 0.05, (a + b) / 2 - 0.03], [(a + b) / 2 + 0.03, b - 0.05]] as const) sheet(t, "glass", at(0.024), [[u, 0.28], [v, 0.28], [v, 0.76], [u, 0.76]], [0, 0.85, s * 0.53]);
        }
      }
      t.box("fitting", 14.35, 15.12, 4.4, 4.48, -0.3, 0.3);
      t.section("black", 16.18, 16.5, mirrored([[0.62, 4.2], [0.62, 4.36], [0.45, 4.47]]));
    });
    m.scope("backhead", () => {
      const x = 14.2;
      t.section("inside", 13.98, 14.0, mirrored([[1.42, 1.78], [1.42, 3.04], [1.32, 3.7], [1.03, 4.0], [0.6, 4.26], [0, 4.36]]));
      t.section("black", 13.99, x, mirrored([[0.85, 1.77], [0.98, 2.6], [0.93, 3.4], [0.66, 3.85], [0.3, 3.98]]));
      for (const z of [-0.35, 0.35]) sheet(t, "white", ([u, v]) => [t.X(x + 0.01), v, u], ngon(8, 0.09, 0, z, 3.5) as Pt[], [-1, 0, 0]);
      t.box("steel", x + 0.03, x + 0.06, 3.1, 3.14, -0.4, 0.4);
      t.section("inside", 16.38, 16.42, mirrored([[1.42, 1.78], [1.42, 3.04], [1.32, 3.7], [1.03, 4.0], [0.6, 4.26], [0, 4.36]]));
    });
    m.scope("side windows", () => {
      for (const s of [-1, 1]) {
        const pane = (a: number, b: number, y0: number, y1: number) => {
          line(t, "black", on(s, 0.004), [0, 0, s], [[a, y0], [b, y0], [b, y1], [a, y1]], 0.036, { closed: true });
          sheet(t, "glass", on(s, 0.006), [[a, y0], [b, y0], [b, y1], [a, y1]], [0, 0, s]);
          sheet(t, "glass", on(s, -T - 0.004), [[a, y0], [b, y0], [b, y1], [a, y1]], [0, 0, -s]);
        };
        pane(13.84, 14.52, 3.12, 3.67);
        pane(14.62, 15.46, 3.12, 3.67);
        pane(15.65, 16.0, 3.12, 3.67);
        // the sliding pane's bright frame, the wind screen between them
        line(t, "steel", on(s, 0.009), [0, 0, s], [[14.67, 3.15], [15.02, 3.15], [15.02, 3.64], [14.67, 3.64]], 0.02, { closed: true });
        t.sideBox("black", s, 14.55, 14.575, 3.1, 3.68, 1.36, 1.51);
        t.sideBox("black", s, 14.6, 15.48, 3.052, 3.082, CAB.half - 0.01, CAB.half + 0.045);
      }
    });
    m.scope("cab lining", () => {
      for (const s of [-1, 1]) {
        const at = onSide(t, s, CAB.half + 0.005);
        // the slot under the windows, the red frame round the panel below it
        sheet(t, "black", at, [[13.86, 2.78], [15.42, 2.78], [15.42, 2.9], [13.86, 2.9]], [0, 0, s]);
        t.sideBox("paint", s, 13.88, 15.4, 2.825, 2.85, CAB.half, CAB.half + 0.015);
        line(t, "lining", at, [0, 0, s], [[13.81, 1.87], [15.47, 1.87], [15.47, 2.68], [13.81, 2.68]], 0.022, { closed: true });
        // the depot plate over the number, the door's seam, hinges and handle, the long handrail
        t.sideBox("plateFrame", s, 14.56, 14.74, 2.42, 2.56, CAB.half, CAB.half + 0.012);
        line(t, "black", onSide(t, s, CAB.half - 0.016), [0, 0, s], [[15.6, 1.93], [16.08, 1.93], [16.08, 3.0], [15.6, 3.0]], 0.014, { closed: true });
        for (const x of [15.53, 16.2]) grabRail(t, "steel", [x, 1.87, s * (CAB.half + 0.04)], [x, 2.79, s * (CAB.half + 0.04)], [0, 0, -s * 0.07]);
      }
    });
    // the bellows to the tender
    m.scope("bellows", () => {
      const b = (k: number): Ring => mirrored([[1.2 * k, 1.8], [1.2 * k, 3.6], [0.95 * k, 4.02], [0.5 * k, 4.16]]);
      for (const x of [16.49]) { hoop(t, "inside", x, b(1), x + 0.02, b(0.965)); hoop(t, "inside", x + 0.02, b(0.965), x + 0.04, b(1)); }
      t.section("inside", 16.53, END - 0.01, b(1));
    });
  });
  m.scope("firebox ladder", () => {
    // on the left, up to the hood
    const P = (y: number): Vec3 => [0, y, -(skin(13.1, y) + 0.05)];
    const ys = [2.7, 3.3, 3.75, 4.1];
    for (const x of [12.98, 13.28]) for (let i = 0; i + 1 < ys.length; i++) m.rod("black", [t.X(x), ys[i]!, P(ys[i]!)[2]], [t.X(x), ys[i + 1]!, P(ys[i + 1]!)[2]], 0.017, 4, false);
    for (const y of [2.95, 3.25, 3.55, 3.85]) m.rod("black", [t.X(12.98), y, P(y)[2]], [t.X(13.28), y, P(y)[2]], 0.013, 4, false);
  });
  m.scope("under the cab", () => {
    for (const s of [-1, 1]) {
      // the steps at the door on their hanger plates
      for (const x of [15.5, 16.2]) t.sideBox("black", s, x, x + 0.03, 0.5, 1.72, 1.2, 1.44);
      for (const y of [0.485, 0.84, 1.18]) t.sideBox("grey", s, 15.44, 16.3, y, y + 0.035, 1.18, 1.46);
      // the injector and its pipes under the driver's side of the cab
      lying(t, "fitting", s * 1.24, 0.95, [[0.05, 14.75], [0.1, 14.8], [0.1, 15.12], [0.05, 15.2]], 6);
      m.rod("fitting", [t.X(14.9), 0.7, s * 1.24], [t.X(14.9), 1.25, s * 1.24], 0.06, 6);
      pipe(t, "fitting", [[14.95, 1.2, s * 1.24], [14.95, 1.5, s * 1.26], [14.8, 1.68, s * 1.3]], 0.028, 4);
      pipe(t, "strap", [[14.9, 0.72, s * 1.24], [14.9, 0.5, s * 1.24], [15.05, 0.42, s * 1.24], [15.4, 0.42, s * 1.24]], 0.045, 4);
      if (s < 0) pipe(t, "white", [[15.05, 1.05, s * 1.3], [15.22, 1.3, s * 1.34], [15.3, 1.66, s * 1.36]], 0.018, 4);
    }
    t.box("frame", 15.9, END, 0.86, 1.06, -0.25, 0.25);
    t.box("frame", 14.98, 16.3, 1.2, 1.7, -1.1, 1.1);
    t.box("frame", 13.75, 14.98, 1.3, 1.7, -1.1, 1.1);
  });
}

// --- cylinders, motion, trucks ------------------------------------------------------------------

/** The kit's cylinder reaches to the gland, so that its crosshead runs where the drawing has it. */
const CYL = { x0: 2.5, x1: 4.05, y: 0.93, r: 0.36 };
const CHEST = 1.44;
const CASE = [2.64, 3.55] as const;
/** The blue casing over chest and cylinder, from the frame round: (out, up). */
const CASE_RING: Pt[] = [[0.6, 0.575], [1.05, 0.575], [1.26, 0.64], [1.41, 0.8], [1.47, 1.02], [1.5, 1.28], [1.5, 1.46], [1.44, 1.6], [1.3, 1.68], [1.12, 1.695], [0.6, 1.695]];

function dressing(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number) => c.x1 + CYL.x0 - x;
  const [a, b] = CASE;
  const sec: Ring = CASE_RING.map(([z, y]): [number, number] => [s * z, y]);
  m.sweep("paint", "x", sec, X(b), sec, X(a));
  // a (x, y) path on the outer flank, `off` proud
  const flankZ = (y: number): number => {
    for (let i = 2; i < CASE_RING.length; i++) { const [p, q] = [CASE_RING[i - 1]!, CASE_RING[i]!]; if (y <= q[1]) return p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]); }
    return 1.12;
  };
  const at = (off: number): Place => ([x, y]) => [X(x), y + (y > 1.5 ? off * 0.8 : y < 0.75 ? -off * 0.8 : 0), s * (flankZ(y) + off)];
  // the red line, stepping round the relief valve bosses at the upper corners
  const boss = { y: 1.46, r: 0.12 };
  const [l, r] = [a + 0.06, b - 0.06];
  const curl = (e: number): Pt[] => [-90, -45, 0, 45, 90].map((d): Pt => { const k = (d * Math.PI) / 180; return [(e > 0 ? l : r) + e * (0.03 + boss.r * Math.cos(k)), boss.y - 0.01 + boss.r * Math.sin(k)]; });
  const edge = [0.66, 0.8, 1.02, 1.28];
  const path: Pt[] = [...edge.map((y): Pt => [l, y]), [l, boss.y - 0.13], ...curl(1), [l, boss.y + 0.11], [l, 1.6], [l + 0.01, 1.655], [r - 0.01, 1.655], [r, 1.6], [r, boss.y + 0.11], ...curl(-1).reverse(), [r, boss.y - 0.13], ...[...edge].reverse().map((y): Pt => [r, y])];
  lineOn(m, "lining", at(0.006), [0, 0, s], path, 0.02);
  for (const x of [a + 0.12, b - 0.12]) {
    m.rod("strap", [X(x), boss.y, s * 1.49], [X(x), boss.y, s * 1.53], 0.05, 6);
  }
  const shim = { m, X } as unknown as Steam;
  makersPlate(shim, s, (a + b) / 2, 1.15, 1.492, 0.46, 0.25);
  const drum = (mt: string, y: number, z: number, rows: readonly Pt[], n: number) => {
    for (let i = 0; i + 1 < rows.length; i++) m.sweep(mt, "x", ngon(n, rows[i]![0], Math.PI / n, s * z, y), X(rows[i]![1]), ngon(n, rows[i + 1]![0], Math.PI / n, s * z, y), X(rows[i + 1]![1]), i + 2 === rows.length);
  };
  // the steam chest reaching out of the casing at both ends, the cylinder's covers under it
  drum("black", CHEST, 1.24, [[0.22, 2.66], [0.22, 2.42], [0.245, 2.42], [0.23, 2.34]], 12);
  drum("strap", CHEST, 1.24, [[0.07, 2.35], [0.07, 2.18]], 6);
  drum("black", CHEST, 1.24, [[0.23, 3.53], [0.23, 3.79]], 10);
  drum("black", CYL.y, 1.1, [[0.375, 2.66], [0.375, 2.53], [0.33, 2.48]], 12);
  drum("strap", 0.76, 1.18, [[0.065, 2.5], [0.065, 2.3]], 6);
  drum("black", CYL.y, 1.1, [[0.35, 3.53], [0.35, 3.66]], 10);
  drum("steel", CYL.y, 1.12, [[0.12, 3.65], [0.12, 3.9]], 6);
  // the steam pipe leaning in from the casing's back to the smokebox
  const [p, q] = [ngon(10, 0.155, 0, X(3.1), s * 1.2), ngon(10, 0.155, 0, X(3.1), s * 0.9)];
  m.loft("paint", p, 1.62, q, 2.9, false);
  m.loft("strap", ngon(10, 0.2, 0, X(3.1), s * 1.2), 1.66, ngon(10, 0.185, 0, X(3.1), s * 1.19), 1.73, true);
  // drain cocks and their pipe
  m.rod("fitting", [X(2.6), 0.42, s * 1.12], [X(3.7), 0.42, s * 1.12], 0.018, 4);
  // brake hangers with their blocks ahead of the drivers
  for (const x of COUPLED) {
    const h = x - 1.0;
    m.slab("fitting", [[X(h - 0.05), 0.3, s * 0.819], [X(h + 0.06), 0.3, s * 0.819], [X(h + 0.03), 1.2, s * 0.819], [X(h - 0.05), 1.2, s * 0.819]], [0, 0, -s * 0.09]);
  }
}

/** `line` on a placement of its own, for what is drawn in a turning unit without the Steam wrapper. */
function lineOn(m: MeshBuilder, mt: string, at: Place, normal: Vec3, pts: readonly Pt[], w: number): void {
  line({ m } as unknown as Steam, mt, at, normal, pts, w);
}

/** The bogie's frame inside its wheels: side plates, the bolster, brake rods. */
function truck(t: Steam): void {
  for (const s of [-1, 1]) {
    panel(t, "grey", s, [[1.35, 0.42], [2.3, 0.3], [3.6, 0.3], [4.45, 0.42], [4.45, 0.6], [3.6, 0.78], [2.3, 0.78], [1.35, 0.6]], 0.64, 0.05);
    t.m.rod("strap", [t.X(2.35), 0.3, s * 0.78], [t.X(3.6), 0.42, s * 0.78], 0.035, 6);
    t.sideBox("strap", s, 2.3, 2.42, 0.22, 0.8, 0.68, 0.8);
  }
  t.box("frame", 2.6, 3.3, 0.45, 0.9, -0.59, 0.59);
}

function engine(): LocoSpec {
  return {
    title: "CSD 498.1",
    palette: csdPalette(PAINT, {
      works: { color: "#23254c", roughness: 0.5 },
      roof: { color: "#8a8f96", roughness: 0.6 },
      coal: { color: "#121212", roughness: 1 },
    }),
    heads: [0, END],
    beams: { front: false, rear: false },
    frame: { x0: 1.0, x1: 13.6, top: 1.5 },
    bogies: [{ x0: 1.35, x1: 4.45, y: 0.55 }],
    ownTruckFrames: true,
    drawOnTruckFrame: truck,
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: 0.88, spokes: 9 })),
        ...COUPLED.map((x) => ({ x, d: 1.83, spokes: 18 })),
        { x: TRAIL, d: 1.15, spokes: 12, outsideBoxes: true },
      ],
      // the outside cylinders drive the second coupled axle; the inside one is not shown
      engines: [{ coupled: [2, 3, 4, 5], main: 3, cylinder: CYL, crank: 0.34, phase: -0.75, valveGear: true, trunnion: { x: 5.88, y: 1.42, foot: 0.42 }, valve: { x: 4.2, y: CHEST } }],
      leanWheels: true, hubCap: "cap", outerFacesOnly: true, ownCylinders: true,
      couplingMat: "rodRed", mainMat: "rodRed",
      cylinderZ: 1.12, reference: 3, wheelMaterial: "wheel",
      cylinderDressing: dressing,
    },
    number: { text: CSD498_NUMBER },
    extras: (t) => {
      smokebox(t);
      deflectors(t);
      front(t);
      boiler(t);
      board(t);
      cab(t);
      t.m.scope("numbers", () => { for (const s of [-1, 1]) csdNumberPlate(t, { side: s, x: 14.65, z: CAB.half }, 2.2, CSD498_NUMBER); });
    },
  };
}

const TENDER = { title: "CSD 498.1 tender" };

/** The engine's or the tender's spec, by the `unit` parameter's value. */
export function csd498Spec(unit: string): LocoSpec {
  return unit === "tender" ? csdTender(PAINT, TENDER) : engine();
}

/** The distant model's spec: the same shapes as the kit's plain ones, which the LOD adapter draws in place of the extras. */
export function csd498LodSpec(unit: string): LocoSpec {
  if (unit === "tender") return csdTenderLod(PAINT, TENDER);
  const s = engine();
  return {
    ...s,
    beams: { rear: false, y0: 0.87, y1: 1.25, length: [BEAM, 0.3], half: 1.12 },
    boiler: { x0: DOOR.x, x1: CAB.x0, y: 3.22, r: 1.0, smokebox: BARREL[0]!.x - DOOR.x },
    chimney: { x: 3.175, top: 4.48, r: 0.3 },
    domes: [{ x: 7.33, top: 4.42, r: 0.5, len: 3.8 }],
    runningBoard: { profile: [[BEAM, PLATFORM], [1.42, PLATFORM], [BOARD.x0, BOARD.y], [BOARD.x1, BOARD.y]], half: BOARD.half, valance: 0.1, valanceMat: "white" },
    cab: { x0: CAB.x0, x1: 16.47, half: [[CAB.half, CAB.foot], [CAB.half, CAB.sill], [EAVE_Z, CAB.eave], [0.64, 4.32], [0, 4.44]], roofY: CAB.eave, windows: [{ x0: 13.84, x1: 15.46, y0: 3.12, y1: 3.67 }] },
    deflectors: { outlines: [[[1.25, 2.86], [DEFLECTOR_REAR, 2.86], [DEFLECTOR_REAR, 3.99], [1.72, 4.1], [1.25, 3.61]]], z: 1.4 },
  };
}
