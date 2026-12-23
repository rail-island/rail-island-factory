// The SNCF 241 P (2'D1' h4v, the four-cylinder de Glehn compound Mountain of
// 1948-52) as the preserved 241 P 17 runs: dark green lined in red, black
// smokebox and deflectors, the Le Creusot arms on its apron. Drawn on the steam
// kit's running gear (steamLoco.ts, steamGear.ts) with a body of its own; its
// tender 34 P 325 is fr241pTender.ts, the paint and helpers fr241pParts.ts.
//
// Measured on photographs (assets/sncf-241p) through ten cameras fitted together
// to the published lengths (engine 17.17 m, with tender 27.12 m over the buffers,
// coupled wheels 3 x 2.10 m, wheelbase 13.46 m), each within 1 to 3 px of 1280:
//   axles 2.25, 4.40, 6.06, 8.16, 10.26, 12.36 and 15.71 m; smokebox front 1.95,
//   radius 0.98 about 2.945 m, door 0.80; chimney 2.64 - 3.90, top 4.27; two feed
//   water drums 4.2 - 6.13 at 0.48 m either side; dome casing 7.87 - 10.12, top 4.28;
//   firebox from 13.2; hood 13.78, cab side 15.35 - 17.1, eave 3.76; board 1.21 at
//   the beam, 1.74 on the ledge, 2.37 over the cylinders, 1.72 from 5.07 m back;
//   deflectors upright at 1.42 to 3.12 m, turned in to 1.08 at 3.84; cylinder
//   casing 2.84 - 3.89, down to 0.95 m, steam chest at 2.02 m.
// See docs/models/france-trains.md.
//
// Every length is in metres along the locomotive from its front buffer heads,
// y up from the rail top, z to its right.

import { FRAME, GREEN, PALETTE, SMOKEBOX as SMOKEBOX_PAINT, WHEEL, castPlate, drawGear, emblem, endText, headlamp, hoop, line, lying, onSide, panel, pipe, rounded, sheet, turned, type Place } from "./fr241pParts.ts";
import { TENDER_D, tender, tenderLod } from "./fr241pTender.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import type { WorldSteam } from "./steamWorld.ts";

export const SNCF241P_NUMBER = "241 P 17";

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const SNCF241P_WORLD: { base: WorldSteam } = {
  base: { top: 4.65, coupler: "buffers", half: 1.5, title: "SNCF 241 P", lead: 2, coupled: 4, trail: 1, leadD: 1.02, coupledD: 2.02, trailD: 1.35, boilerR: 1.0, deflectors: "wagner", domes: 1, palette: { paint: GREEN, wheel: WHEEL, frame: FRAME, smokebox: SMOKEBOX_PAINT }, tender: { length: 9.95, axles: 4, d: TENDER_D }, number: SNCF241P_NUMBER },
};

const LEAD = [2.25, 4.4];
const COUPLED = [6.06, 8.16, 10.26, 12.36];
const TRAIL = 15.71;
/** The engine's rear head; the tender's front meets it. */
const END = 17.17;

/** The beam's outer face; the ledge under the smokebox, the high board over the cylinders, the low board to the cab. */
const BEAM = 0.62;
const LEDGE = 1.74;
const HIGH = 2.37;
const LOW = 1.72;
const HALF = 1.47;
/** Where the high board drops to the low one, and the cab ends. */
const DROP = 5.07;
const CAB_END = 17.1;
const BOARD: Pt[] = [[BEAM, 1.21], [0.97, LEDGE], [1.56, LEDGE], [1.92, HIGH], [DROP, HIGH], [DROP, LOW], [CAB_END, LOW]];

const SMOKEBOX = { x0: 1.95, x1: 5.0, y: 2.945, r: 0.96 };
const BARREL: Array<{ x: number; y: number; r: number }> = [
  { x: SMOKEBOX.x1, y: 2.945, r: 0.95 },
  { x: 11.4, y: 2.97, r: 1.0 },
  { x: 12.7, y: 2.985, r: 1.02 },
];
const FIREBOX = 13.3;
/** The boiler's rings are 24 round. */
const N = 24;
const circle = (y: number, r: number): Ring => ngon(N, r, 0, 0, y);
/** The firebox's section `grow` larger: the barrel's round top over flanks that run down to the board. */
function firebox(grow: number): Ring {
  const R = 1.03 + grow;
  return circle(3.0, R).map(([z, y]): Pt => {
    if (y >= 2.95) return [z, y];
    const side = Math.abs(z) < 0.3 ? Math.abs(z) : R - 0.03;
    return [Math.sign(z) * side, Math.max(LOW - 0.02, 3.0 + (y - 3.0) * 1.35)];
  });
}

/** The barrel's centre height and radius at x. */
function barrelAt(x: number): { y: number; r: number } {
  for (let i = 1; i < BARREL.length; i++) {
    const [a, b] = [BARREL[i - 1]!, BARREL[i]!];
    if (x > b.x) continue;
    const k = Math.max(0, (x - a.x) / (b.x - a.x));
    return { y: a.y + k * (b.y - a.y), r: a.r + k * (b.r - a.r) };
  }
  return BARREL[BARREL.length - 1]!;
}

/** The deflectors: the fold where the upper plate starts leaning in, and its top. */
const FOLD = { y: 3.12, z: 1.42 };
const TOP = { y: 3.84, z: 1.08 };

// --- the front ----------------------------------------------------------------------------------

/** The dished door: (radius, how far behind the smokebox's front). */
const DOOR: Pt[] = [[0.805, 0.045], [0.77, -0.01], [0.62, -0.08], [0.38, -0.14], [0.12, -0.165]];

function doorDepth(d: number): number {
  for (let i = 1; i < DOOR.length; i++) {
    const [a, b] = [DOOR[i]!, DOOR[i - 1]!];
    if (d >= a[0]) return a[1] + ((Math.min(d, b[0]) - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return -0.165;
}

function smokebox(t: Steam): void {
  const m = t.m;
  const { x0, x1, y, r } = SMOKEBOX;
  m.scope("smokebox", () => {
    hoop(t, "smokebox", x0 + 0.1, circle(y, r), x1, circle(y, r));
    // the front ring, broader than the drum, its bolts round it
    const ring: Pt[] = [[0.95, 0.12], [0.985, 0.1], [0.97, 0], [0.72, 0]];
    for (let i = 0; i + 1 < ring.length; i++) hoop(t, "smokebox", x0 + ring[i]![1], circle(y, ring[i]![0]), x0 + ring[i + 1]![1], circle(y, ring[i + 1]![0]));
    const bolts: Vec3[] = [];
    const X = t.X(x0);
    for (let i = 0; i < 28; i++) {
      const a = ((i + 0.5) / 28) * Math.PI * 2;
      const [by, bz] = [y + 0.915 * Math.sin(a), 0.915 * Math.cos(a)];
      const d = 0.022;
      const q: Vec3[] = [[X - 0.002, by - d, bz - d], [X - 0.002, by - d, bz + d], [X - 0.002, by + d, bz + d], [X - 0.002, by + d, bz - d]];
      const tip: Vec3 = [X + 0.022, by, bz];
      for (let k = 0; k < 4; k++) bolts.push(q[k]!, q[(k + 1) % 4]!, tip);
    }
    m.facets("strap", bolts, [1, 0, 0]);
    // the saddle down into the frames
    t.box("frame", 2.3, 4.9, 1.6, 2.35, -0.59, 0.59);
  });
  m.scope("smokebox door", () => {
    for (let i = 0; i + 1 < DOOR.length; i++) hoop(t, "door", x0 + DOOR[i]![1], circle(y, DOOR[i]![0]), x0 + DOOR[i + 1]![1], circle(y, DOOR[i + 1]![0]), i + 2 === DOOR.length);
    const at = (z: number, dy: number): Vec3 => [t.X(x0 + doorDepth(Math.hypot(z, dy)) - 0.03), y + dy, z];
    // two arms from the boss to the hinges on the engine's left, one bar across to the catch on its right
    const arm = (a: Pt, b: Pt, w: number) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n: Pt = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w];
      for (let i = 0; i < 2; i++) {
        const p: Pt = [a[0] + (i / 2) * (b[0] - a[0]), a[1] + (i / 2) * (b[1] - a[1])];
        const q: Pt = [a[0] + ((i + 1) / 2) * (b[0] - a[0]), a[1] + ((i + 1) / 2) * (b[1] - a[1])];
        m.slab("strap", [at(p[0] - n[0], p[1] - n[1]), at(q[0] - n[0], q[1] - n[1]), at(q[0] + n[0], q[1] + n[1]), at(p[0] + n[0], p[1] + n[1])], [-0.04, 0, 0]);
      }
    };
    for (const e of [-1, 1]) {
      arm([-0.1, e * 0.07], [-0.79, e * 0.36], 0.03);
      m.rod("strap", [t.X(x0 - 0.05), y + e * 0.36 - 0.12, -0.83], [t.X(x0 - 0.05), y + e * 0.36 + 0.12, -0.83], 0.045, 6);
    }
    arm([0.1, 0.01], [0.78, 0.01], 0.018);
    line(t, "brass", ([u, v]) => [t.X(x0) + 0.05, v, u], [1, 0, 0], ngon(12, 0.065, 0, 0.85, y + 0.01) as Pt[], 0.024, { closed: true });
    // the dogs round the rim
    for (const deg of [90, 41, 139, 222, 270, 318, 188]) {
      const a = (deg * Math.PI) / 180;
      const P = (rr: number, w: number, off: number): Vec3 => [t.X(x0 - off), y + rr * Math.sin(a) + w * Math.cos(a), rr * Math.cos(a) - w * Math.sin(a)];
      m.slab("strap", [P(0.72, -0.025, 0.055), P(0.86, -0.055, 0.05), P(0.86, 0.055, 0.05), P(0.72, 0.025, 0.055)], [-0.045, 0, 0]);
      m.rod("fitting", P(0.8, 0, 0.05), P(0.8, 0, 0.115), 0.03, 4);
    }
    // the roundel on the boss, in the middle of the door
    hoop(t, "fitting", 1.8, ngon(18, 0.15, 0, 0, y), 1.755, ngon(18, 0.188, 0, 0, y));
    emblem(t, 1, 1.75, 0, y, 0.188, "silver", "plate", "silver");
  });
}

function deflectors(t: Steam): void {
  const m = t.m;
  const T = 0.025;
  const l = Math.hypot(FOLD.z - TOP.z, TOP.y - FOLD.y);
  const [ny, nz] = [(FOLD.z - TOP.z) / l, (TOP.y - FOLD.y) / l];
  const zAt = (y: number) => FOLD.z + Math.max(0, (y - FOLD.y) / (TOP.y - FOLD.y)) * (TOP.z - FOLD.z);
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      // the upright plate standing on the ledge, the step and the high board
      panel(t, "front", s, [[1.38, LEDGE], [1.56, LEDGE], [1.92, HIGH], [1.92, FOLD.y], [1.38, FOLD.y]], FOLD.z, T);
      panel(t, "front", s, [[1.92, HIGH], [3.88, HIGH], [3.93, FOLD.y], [1.92, FOLD.y]], FOLD.z, T);
      // the upper plate leaning in, its corners rounded
      const lean = (off: number): Place => ([x, y]) => [t.X(x), y + ny * off, s * (zAt(y) + nz * off)];
      const up: Pt[] = [[1.38, FOLD.y], [3.93, FOLD.y], [4.22, 3.7], [4.24, 3.8], [4.16, TOP.y], [2.32, TOP.y], [2.17, 3.8]];
      m.slab("front", up.map(lean(0)), [0, -ny * T, -s * nz * T]);
      // the red line round both plates, following the step
      const z = onSide(t, s, FOLD.z + 0.004);
      line(t, "lining", z, [0, 0, s], [[1.46, FOLD.y], [1.46, 1.93], [1.99, 2.47], [3.82, 2.47], [3.85, FOLD.y]], 0.022);
      line(t, "lining", lean(0.004), [0, ny, s * nz], [[3.85, FOLD.y], [4.14, 3.71], [4.13, 3.76], [2.33, 3.76], [2.23, 3.735], [1.46, FOLD.y]], 0.022);
      // the bright edge of the fold, the rail along the upper plate, the cleaning door, the warning plate
      line(t, "strap", onSide(t, s, FOLD.z + 0.002), [0, 0, s], [[1.48, FOLD.y - 0.01], [3.82, FOLD.y - 0.01]], 0.012);
      const [on, rail] = [lean(0), lean(0.06)];
      m.rod("fitting", rail([1.95, 3.29]), rail([3.6, 3.29]), 0.018, 6);
      for (const x of [2.15, 3.4]) m.rod("fitting", on([x, 3.29]), rail([x, 3.29]), 0.02, 5);
      line(t, "strap", z, [0, 0, s], [[2.8, 2.5], [2.8, 2.7], [3.78, 2.7]], 0.014);
      for (const x of [3.0, 3.6]) t.sideBox("strap", s, x, x + 0.12, 2.66, 2.69, FOLD.z, FOLD.z + 0.018);
      sheet(t, "white", z, [[1.52, 2.17], [1.66, 2.31], [1.66, 2.42], [1.52, 2.42]], [0, 0, s]);
      // stays across the gap to the smokebox: from (x, y) on the plate to (x, dy) on the drum
      const stay = (x: number, y: number, x2: number, dy: number) => m.rod("fitting", [t.X(x), y, s * (zAt(y) - 0.03)], [t.X(x2), SMOKEBOX.y + dy, s * (Math.sqrt(SMOKEBOX.r ** 2 - dy ** 2) - 0.03)], 0.014, 4);
      stay(2.1, 3.42, 2.2, 0.35);
      stay(3.7, 3.5, 3.6, 0.42);
      stay(1.5, 3.05, 2.15, 0.02);
      stay(3.7, 3.05, 3.6, 0.02);
    }
  });
}

/** The apron, ledge and shelf before the smokebox, the pump on the right and the gusset on the left. */
function apron(t: Steam): void {
  const m = t.m;
  const [a, b] = [BOARD[0]!, BOARD[1]!];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [(b[1] - a[1]) / L, (b[0] - a[0]) / L];
  /** On the apron: z across, k metres up its slope from the beam, `off` over it. */
  const on = (off: number): Place => ([z, k]) => [t.X(a[0] + ((b[0] - a[0]) * k) / L) + nx * off, a[1] + ((b[1] - a[1]) * k) / L + ny * off, z];
  m.scope("apron", () => {
    const slope: Ring = [[t.X(a[0]), a[1]], [t.X(b[0]), b[1]], [t.X(b[0] + 0.03), LEDGE - 0.04], [t.X(a[0] + 0.05), a[1]]];
    m.sweep("front", "z", slope, -1.44, slope, 1.44);
    const ledge: Ring = [[t.X(b[0]), b[1]], [t.X(1.6), LEDGE], [t.X(1.6), LEDGE - 0.04], [t.X(b[0] + 0.03), LEDGE - 0.04]];
    m.sweep("front", "z", ledge, -1.44, ledge, 1.44);
    // the frames and stretchers under it
    t.box("frame", 0.95, 2.4, 0.95, LEDGE - 0.05, -0.62, 0.62);
    for (const z of [-1.1, 1.1]) {
      // the round covers behind the lamps, their upper half red
      sheet(t, "strap", on(0.012), ngon(14, 0.13, 0, z, 0.44) as Pt[], [nx, ny, 0]);
      sheet(t, "crestRed", on(0.016), (ngon(14, 0.12, 0, z, 0.44) as Pt[]).filter((p) => p[1] >= 0.439), [nx, ny, 0]);
    }
  });
  m.scope("shelf", () => {
    // the step before the smokebox, its bar and the brackets under it
    t.box("front", 1.04, 2.0, LEDGE - 0.01, 1.95, -0.65, 0.65);
    t.box("strap", 0.86, 1.05, 1.695, 1.725, -0.63, 0.63);
    for (const z of [-0.6, -0.33, 0.33, 0.6]) m.slab("strap", [[t.X(0.88), 1.7, z], [t.X(0.95), 1.7, z], [t.X(0.8), 1.47, z]], [0, 0, 0.02]);
  });
  m.scope("headlamps", () => { for (const z of [-1.14, 1.14]) headlamp(t, 1, 0.55, 1.43, z, 0.14); });
  m.scope("feed pump", () => {
    const [x, z] = [1.31, 0.99];
    turned(t, "black", x, z, [[0.165, LEDGE - 0.01], [0.187, 1.8], [0.165, 1.82], [0.187, 1.88], [0.165, 1.9], [0.187, 1.96], [0.12, 1.99], [0.12, 2.18], [0.19, 2.19], [0.19, 2.62], [0.205, 2.63], [0.205, 2.68], [0.13, 2.77]], 10);
    for (const dz of [-0.13, 0.13]) t.cylY("fitting", x - 0.12, z + dz, 1.99, 2.2, 0.022, 4, false);
    t.box("brass", x - 0.196, x - 0.188, 2.4, 2.5, z + 0.02, z + 0.09);
    pipe(t, "fitting", [[x - 0.17, 2.46, z - 0.02], [x - 0.3, 2.46, z - 0.03], [x - 0.33, 2.47, z - 0.12], [x - 0.31, 2.49, z - 0.32]], 0.035, 5);
    pipe(t, "black", [[x - 0.12, 2.1, z - 0.06], [x - 0.28, 1.94, z - 0.1], [x - 0.28, 1.86, z - 0.26], [x - 0.1, 1.98, z - 0.42], [x + 0.25, 2.05, z - 0.5]], 0.032, 5);
    m.rod("fitting", [t.X(x), 2.76, z], [t.X(x), 2.9, z], 0.02, 5);
    // the strut that carries the smokebox beside it
    m.slab("strap", [[t.X(1.75), LEDGE, 0.67], [t.X(1.75), LEDGE, 0.78], [t.X(1.75), 2.42, 0.78], [t.X(1.75), 2.42, 0.72]], [-0.03, 0, 0]);
    m.slab("strap", [[t.X(1.74), 2.42, 0.74], [t.X(1.74), 2.33, 0.78], [t.X(1.74), 1.96, 0.5], [t.X(1.74), 1.96, 0.42]], [-0.03, 0, 0]);
  });
  m.scope("gusset", () => {
    // the plate that closes the left side below the deflector
    m.slab("front", [[t.X(1.45), LEDGE, -0.66], [t.X(1.45), LEDGE, -1.39], [t.X(1.45), 1.98, -1.39], [t.X(1.45), 2.36, -1.31], [t.X(1.45), 2.36, -0.84], [t.X(1.45), 1.96, -0.66]], [-0.02, 0, 0]);
    t.box("front", 1.452, 2.05, 2.335, 2.355, -1.3, -0.72);
  });
  crest(t);
  beam(t);
}

/** The shield's right edge: (half width, height). */
const SHIELD: Pt[] = [[0, 0], [0.1, 0.07], [0.17, 0.17], [0.2, 0.29], [0.205, 0.47]];

/** The part of the shield between two heights, inside its white rim. */
function shieldBand(y0: number, y1: number): Pt[] {
  const half = (v: number): number => {
    for (let i = 1; i < SHIELD.length; i++) {
      const [p, q] = [SHIELD[i - 1]!, SHIELD[i]!];
      if (v <= q[1]) return p[0] + ((v - p[1]) / (q[1] - p[1])) * (q[0] - p[0]) - 0.014;
    }
    return 0.19;
  };
  const vs = [y0, ...SHIELD.map((p) => p[1]).filter((v) => v > y0 && v < y1), y1];
  const right = vs.map((v): Pt => [half(v), v]);
  const left: Pt[] = [];
  for (let i = vs.length - 1; i >= 0; i--) left.push([-half(vs[i]!), vs[i]!]);
  return [...right, ...left];
}

/** The arms of Le Creusot on the apron: the lettered scroll, a chief with anchor and lilies, the white tower on blue, a gold foot. */
function crest(t: Steam): void {
  const m = t.m;
  const [X, Y] = [0.72, 1.36];
  const at = (d: number): Place => ([u, v]) => [t.X(X) + d, Y + v, -u];
  const put = (mt: string, o: readonly Pt[], k: number) => sheet(t, mt, at(k * 0.003), o, [1, 0, 0]);
  m.scope("crest", () => {
    const rim: Pt[] = SHIELD.map((p): Pt => [p[0], p[1]]);
    for (let i = SHIELD.length - 1; i > 0; i--) rim.push([-SHIELD[i]![0], SHIELD[i]![1]]);
    m.slab("white", rim.map(at(0)), [-0.02, 0, 0]);
    put("crestGold", [[0, 0.022], [0.075, 0.075], [-0.075, 0.075]], 1);
    put("crestBlue", shieldBand(0.075, 0.33), 1);
    put("crestRed", shieldBand(0.33, 0.456), 1);
    put("white", [[-0.075, 0.076], [0.075, 0.076], [0.03, 0.2], [0.02, 0.33], [-0.02, 0.33], [-0.03, 0.2]], 2);
    put("crestBlue", [[-0.035, 0.076], [0.035, 0.076], [0.02, 0.115], [-0.02, 0.115]], 3);
    for (const e of [-1, 1]) {
      const c = e * 0.115;
      put("crestGold", rounded(c - 0.024, c + 0.024, 0.19, 0.27, 0.012, 1), 2);
      put("crestBlue", rounded(c - 0.013, c + 0.013, 0.2, 0.255, 0.006, 1), 3);
      put("crestGold", [[c, 0.345], [c + 0.014, 0.39], [c, 0.445], [c - 0.014, 0.39]], 2);
      put("crestGold", [[c - 0.036, 0.41], [c - 0.026, 0.37], [c + 0.026, 0.37], [c + 0.036, 0.41]], 2.5);
    }
    line(t, "white", at(0.007), [1, 0, 0], [[0, 0.34], [0, 0.445]], 0.012);
    line(t, "white", at(0.008), [1, 0, 0], [[-0.04, 0.375], [-0.02, 0.347], [0.02, 0.347], [0.04, 0.375]], 0.011);
    // the arched scroll over it
    const arc = (r: number): Pt[] => [-1, -0.5, 0, 0.5, 1].map((k): Pt => [k * (0.225 + r * 0.24), 0.475 + r + 0.045 * (1 - k * k)]);
    const [lo, hi] = [arc(0), arc(0.12)];
    for (let i = 0; i < 4; i++) m.slab("crestGold", [lo[i]!, lo[i + 1]!, hi[i + 1]!, hi[i]!].map(at(0.002)), [-0.02, 0, 0]);
    const word = "LE CREUSOT";
    for (let i = 0; i < word.length; i++) {
      const k = -0.88 + (i / 9) * 1.76;
      if (word[i] !== " ") endText(t, "white", 1, word[i]!, X - 0.008, -k * 0.225, Y + 0.505 + 0.045 * (1 - k * k), 0.066, 0.034, 0, 0.011);
    }
  });
}

/** The red beam with its white border, "241.P" and "17" either side of the hook and the ring emblem at the left end. */
function beam(t: Steam): void {
  t.m.scope("buffer beam", () => {
    t.box("beam", BEAM, BEAM + 0.05, 0.86, 1.206, -1.31, 1.31);
    t.box("black", BEAM + 0.045, BEAM + 0.3, 0.88, 1.2, -1.2, 1.2);
    const face: Place = ([z, y]) => [t.X(BEAM) + 0.004, y, z];
    line(t, "white", face, [1, 0, 0], [[-1.28, 0.89], [1.28, 0.89], [1.28, 1.178], [-1.28, 1.178]], 0.012, { closed: true });
    endText(t, "white", 1, "241.P", BEAM - 0.006, 0.4, 0.955, 0.16, 0.082, 0.014, 0.026);
    endText(t, "white", 1, "17", BEAM - 0.006, -0.53, 0.955, 0.16, 0.082, 0.02, 0.026);
    for (const z of [-0.38, 0.12]) sheet(t, "inside", ([u, v]) => [t.X(BEAM) + 0.008, v, u], ngon(8, 0.03, 0, z, 1.03) as Pt[], [1, 0, 0]);
    emblem(t, 1, BEAM - 0.006, -1.17, 1.035, 0.1, "white", "beam", "white");
  });
  drawGear(t, 1, BEAM, 0);
}

// --- the running board --------------------------------------------------------------------------

/** The board's edge moved down square to itself by d. */
function boardBelow(d: number): Pt[] {
  const dir = (p: Pt, q: Pt): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  const n = BOARD.length;
  return BOARD.map((p, i): Pt => {
    const b = i < n - 1 ? dir(p, BOARD[i + 1]!) : dir(BOARD[i - 1]!, p);
    const a = i > 0 ? dir(BOARD[i - 1]!, p) : b;
    const v: Pt = [-(a[1] + b[1]), a[0] + b[0]];
    const l = Math.hypot(v[0], v[1]);
    const k = d / Math.max(0.4, (v[0] * -a[1] + v[1] * a[0]) / l);
    return [p[0] - (v[0] / l) * k, p[1] - (v[1] / l) * k];
  });
}

function board(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 1.93, DROP - 0.03, HIGH - 0.03, HIGH - 0.004, 0.62, HALF - 0.015);
      const step: Ring = [[t.X(1.56), LEDGE], [t.X(1.92), HIGH], [t.X(1.92), HIGH - 0.04], [t.X(1.6), LEDGE - 0.04]];
      m.sweep("black", "z", step, s * 0.8, step, s * (HALF - 0.025));
      // the low board, open where the valve gear's link swings through it
      t.sideBox("black", s, DROP, CAB_END, LOW - 0.03, LOW - 0.004, 0.4, 1.06);
      t.sideBox("black", s, DROP, 6.5, LOW - 0.03, LOW - 0.004, 1.06, HALF - 0.015);
      t.sideBox("black", s, 7.12, CAB_END, LOW - 0.03, LOW - 0.004, 1.06, HALF - 0.015);
      t.sideBox("black", s, 6.5, 7.12, LOW - 0.03, LOW - 0.004, 1.3, HALF - 0.015);
    }
  });
  m.scope("valance", () => {
    // the green edge along the whole board, its red line along the foot
    const W = 0.105;
    const [hi, lo, mid] = [boardBelow(0), boardBelow(W), boardBelow(W - 0.02)];
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < hi.length; i++) panel(t, "paint", s, [hi[i]!, hi[i + 1]!, lo[i + 1]!, lo[i]!], HALF, 0.02);
      line(t, "lining", onSide(t, s, HALF + 0.004), [0, 0, s], mid, 0.026);
    }
  });
  m.scope("splashers", () => {
    // green arcs over the drivers where they stand through the low board
    for (const x of COUPLED) {
      const arc: Pt[] = [];
      for (let i = 0; i <= 7; i++) { const a = ((37 + (106 * i) / 7) * Math.PI) / 180; arc.push([x - 0.88 * Math.cos(a), 1.17 + 0.91 * Math.sin(a)]); }
      for (const s of [-1, 1]) {
        sheet(t, "works", onSide(t, s, 0.99), [...arc, [arc[7]![0], LOW - 0.01], [arc[0]![0], LOW - 0.01]], [0, 0, s]);
        for (let i = 0; i < 7; i++) {
          const [p, q] = [arc[i]!, arc[i + 1]!];
          const c: Vec3[] = [[t.X(p[0]), p[1], s * 0.99], [t.X(q[0]), q[1], s * 0.99], [t.X(q[0]), q[1], s * 0.5], [t.X(p[0]), p[1], s * 0.5]];
          m.facets("works", [c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!], [t.X((p[0] + q[0]) / 2) - t.X(x), 0.6, 0]);
        }
      }
    }
    // the frames and stretchers up to the boiler: no daylight between the wheels
    t.box("frame", 5.0, 14.4, 0.5, 2.2, -0.5, 0.5);
  });
  m.scope("front steps", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 1.03, 1.33, 0.476, LEDGE - 0.11, 1.22, 1.25);
      for (const e of [1.03, 1.315]) t.sideBox("black", s, e, e + 0.015, 0.476, LEDGE - 0.11, 1.25, 1.41);
      for (const y of [0.5, 0.92, 1.33]) t.sideBox("fitting", s, 0.98, 1.36, y - 0.03, y, 1.2, 1.45);
      // the leading wheel's splasher and the drain pipe before it
      const arc = (r: number, i: number): Pt => { const a = ((20 + 36 * i) * Math.PI) / 180; return [t.X(LEAD[0]! - r * Math.cos(a)), 0.52 + r * Math.sin(a)]; };
      for (let i = 0; i < 4; i++) {
        const q: Ring = [arc(0.6, i), arc(0.6, i + 1), arc(0.575, i + 1), arc(0.575, i)];
        const [p0, p1, p2, p3] = [q[0]!, q[1]!, q[2]!, q[3]!];
        m.facets("black", [[p0[0], p0[1], s * 0.62], [p1[0], p1[1], s * 0.62], [p1[0], p1[1], s * 0.98], [p0[0], p0[1], s * 0.62], [p1[0], p1[1], s * 0.98], [p0[0], p0[1], s * 0.98]], [p0[0] + p1[0] - 2 * t.X(LEAD[0]!), p0[1] + p1[1] - 1.04, 0]);
        m.facets("black", [[p3[0], p3[1], s * 0.62], [p2[0], p2[1], s * 0.62], [p2[0], p2[1], s * 0.98], [p3[0], p3[1], s * 0.62], [p2[0], p2[1], s * 0.98], [p3[0], p3[1], s * 0.98]], [2 * t.X(LEAD[0]!) - p2[0] - p3[0], 1.04 - p2[1] - p3[1], 0]);
        m.facets("fitting", [[p0[0], p0[1], s * 0.98], [p1[0], p1[1], s * 0.98], [p2[0], p2[1], s * 0.98], [p0[0], p0[1], s * 0.98], [p2[0], p2[1], s * 0.98], [p3[0], p3[1], s * 0.98]], [0, 0, s]);
      }
      pipe(t, "fitting", [[2.0, 1.66, s * 1.12], [2.02, 1.34, s * 1.12], [1.8, 1.12, s * 1.08], [1.62, 0.86, s * 1.02], [1.6, 0.35, s * 0.98]], 0.03, 4);
      // guard irons
      m.slab("black", [[t.X(1.5), 0.95, s * 0.8], [t.X(1.6), 0.95, s * 0.8], [t.X(1.6), 0.1, s * 0.8], [t.X(1.5), 0.1, s * 0.8]], [0, 0, -s * 0.04]);
    }
  });
  m.scope("bogie", () => {
    // the frame inside its wheels, the brake cylinder and pull rods between them
    for (const s of [-1, 1]) {
      panel(t, "black", s, [[1.55, 0.4], [5.05, 0.4], [5.05, 0.66], [4.2, 0.78], [3.8, 0.94], [2.85, 0.94], [2.45, 0.78], [1.55, 0.66]], 0.65, 0.045);
      lying(t, "fitting", s * 0.745, 0.52, [[0.08, 2.95], [0.12, 2.98], [0.12, 3.42], [0.035, 3.45], [0.035, 3.7]], 8);
      m.rod("fitting", [t.X(2.86), 0.3, s * 0.84], [t.X(3.8), 0.3, s * 0.84], 0.022, 5);
      t.sideBox("fitting", s, 2.9, 3.78, 0.82, 0.87, 0.66, 0.92);
      for (const x of [2.86, 3.8]) t.sideBox("black", s, x - 0.04, x + 0.04, 0.28, 0.98, 0.7, 0.88);
    }
    t.box("frame", 2.85, 3.8, 0.41, 1.0, -0.6, 0.6);
    t.box("frame", 1.42, 1.54, 0.45, 0.95, -0.64, 0.64);
  });
}

// --- the boiler ---------------------------------------------------------------------------------

/** The dome casing's stations: (x, top, half width) -- the tall regulator dome in front, the sand box's lower back behind. */
const DOME: Vec3[] = [[7.87, 3.9, 0.22], [7.94, 4.1, 0.31], [8.08, 4.22, 0.35], [8.28, 4.275, 0.36], [8.98, 4.275, 0.36], [9.1, 4.235, 0.35], [9.5, 4.19, 0.33], [9.85, 4.07, 0.29], [10.12, 3.93, 0.2]];

function domeRing(y: number, w: number): Ring {
  const f = 3.62;
  const h = y - f;
  return mirrored([[w + 0.12, f], [w + 0.015, f + h * 0.55], [w, f + h * 0.75], [w * 0.86, f + h * 0.92], [w * 0.5, y - 0.004], [0, y]]);
}

/** A stretch of the barrel: green down to where the lagging turns under, dull black below. */
function flank(t: Steam, x0: number, s0: Ring, x1: number, s1: Ring): void {
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const mid: Pt = [(s0[i]![0] + s0[j]![0]) / 2, (s0[i]![1] + s0[j]![1]) / 2 - 2.945];
    const sin = mid[1] / Math.hypot(mid[0], mid[1]);
    const [p, q, u, v] = [s0[i]!, s0[j]!, s1[j]!, s1[i]!];
    const [X0, X1] = [t.X(x0), t.X(x1)];
    t.m.facets(sin < -0.45 ? "black" : "paint", [[X0, p[1], p[0]], [X0, q[1], q[0]], [X1, u[1], u[0]], [X0, p[1], p[0]], [X1, u[1], u[0]], [X1, v[1], v[0]]], [0, mid[1], mid[0]]);
  }
}

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => {
    for (let i = 0; i + 1 < BARREL.length; i++) {
      const [a, b] = [BARREL[i]!, BARREL[i + 1]!];
      // the first ring starts inside the smokebox's end
      flank(t, i === 0 ? a.x - 0.05 : a.x, circle(a.y, a.r), b.x, circle(b.y, b.r));
    }
  });
  m.scope("firebox", () => {
    const last = BARREL[BARREL.length - 1]!;
    flank(t, last.x, circle(last.y, last.r), FIREBOX, firebox(0));
    hoop(t, "paint", FIREBOX, firebox(0), 15.4, firebox(0));
    // the mud hole covers low on its flank, the washout plugs along the crown
    const a = (66 * Math.PI) / 180;
    for (const s of [-1, 1]) {
      t.sideBox("works", s, 14.3, 14.62, 1.93, 2.06, 0.99, 1.045);
      for (const x of [11.75, 12.55, 13.3, 14.0]) {
        const b = x < last.x ? barrelAt(x) : { y: 3.0, r: 1.03 };
        const P = (r: number): Vec3 => [t.X(x), b.y + (b.r + r) * Math.sin(a), s * (b.r + r) * Math.cos(a)];
        m.rod("works", P(-0.02), P(0.04), 0.065, 6);
      }
    }
  });
  m.scope("boiler bands", () => {
    // the red ones, not carried on under the boiler
    const band = (x: number) => {
      const b = barrelAt(x);
      const r = circle(b.y, b.r + 0.005);
      const [X0, X1] = [t.X(x), t.X(x + 0.018)];
      for (let i = 0; i < N; i++) {
        const [p, q] = [r[i]!, r[(i + 1) % N]!];
        const a = ((i + 0.5) / N) * Math.PI * 2;
        if (Math.sin(a) < -0.65) continue;
        m.facets("lining", [[X0, p[1], p[0]], [X0, q[1], q[0]], [X1, q[1], q[0]], [X0, p[1], p[0]], [X1, q[1], q[0]], [X1, p[1], p[0]]], [0, Math.sin(a), Math.cos(a)]);
      }
    };
    for (const x of [5.12, 7.78, 7.86, 11.44, 11.52]) band(x);
  });
  m.scope("dome", () => {
    for (let i = 0; i + 1 < DOME.length; i++) {
      const [a, b] = [DOME[i]!, DOME[i + 1]!];
      hoop(t, "paint", a[0], domeRing(a[1], a[2]), b[0], domeRing(b[1], b[2]), i === 0 || i === DOME.length - 2);
    }
    for (const s of [-1, 1]) {
      // the oil cups on its foot, the white notice, the grab iron
      for (let i = 0; i < 4; i++) t.cylY("fitting", 8.62 + i * 0.13, s * 0.5, 3.76, 3.98, 0.05, 4);
      sheet(t, "white", onSide(t, s, 0.385), [[8.72, 4.0], [8.86, 4.0], [8.86, 4.15], [8.72, 4.15]], [0, 0, s]);
    }
  });
  m.scope("safety valve", () => {
    turned(t, "cap", 10.47, 0, [[0.14, 3.93], [0.14, 3.98], [0.085, 4.0], [0.085, 4.06], [0.125, 4.08], [0.125, 4.2], [0.06, 4.28]], 8);
    turned(t, "fitting", 7.38, 0.2, [[0.07, 3.85], [0.07, 4.03], [0.1, 4.04], [0.05, 4.2]], 6);
  });
}

function mountings(t: Steam): void {
  const m = t.m;
  m.scope("chimney", () => {
    // the double chimney: an oblong stack flared at the rim
    const x = 3.27;
    m.emit("smoke", [t.X(x), 4.27, 0], 0.22);
    turned(t, "smokebox", x, 0, [[0.36, 3.78], [0.27, 3.93], [0.25, 4.16], [0.31, 4.225], [0.315, 4.255], [0.26, 4.27]], 14, 0.65);
    sheet(t, "inside", ([u, v]) => [t.X(x) + u + Math.sign(u) * 0.325, 4.274, v], ngon(14, 0.21, Math.PI / 14, 0, 0) as Pt[], [0, 1, 0]);
  });
  m.scope("feed water heater", () => {
    // the ACFI's two drums either side of the crown, blunt in front, tapered behind, and their pipes
    for (const s of [-1, 1]) {
      lying(t, "black", s * 0.48, 4.05, [[0.13, 4.12], [0.21, 4.22], [0.21, 5.62], [0.16, 5.9], [0.08, 6.12]], 12);
      for (const x of [4.42, 5.5]) hoop(t, "fitting", x, ngon(12, 0.217, Math.PI / 12, s * 0.48, 4.05), x + 0.05, ngon(12, 0.217, Math.PI / 12, s * 0.48, 4.05));
      pipe(t, "black", [[4.3, 4.16, s * 0.5], [4.08, 4.21, s * 0.5], [3.96, 4.06, s * 0.28]], 0.045, 5);
    }
    pipe(t, "black", [[4.2, 4.05, 0.62], [4.0, 3.94, 0.72], [3.85, 3.72, 0.86], [3.82, 3.4, 0.92]], 0.05, 5);
    // the lagged pipe down the left flank to the pumps, the thinner one behind it
    pipe(t, "works", [[5.4, 3.95, -0.6], [5.47, 3.78, -0.76], [5.5, 3.45, -0.98], [5.54, 3.18, -1.05], [5.7, 3.08, -1.06], [6.4, 3.08, -1.06], [6.88, 2.72, -1.08], [7.05, 2.62, -1.1]], 0.062, 6);
    pipe(t, "black", [[6.02, 4.02, -0.5], [6.3, 3.86, -0.62], [6.42, 3.72, -0.72], [6.42, 3.4, -0.94]], 0.035, 4);
  });
  m.scope("handrails", () => {
    const rail = (s: number, x0: number, x1: number, y: number, z: number, r: number, posts: readonly number[]) => {
      m.rod("fitting", [t.X(x0), y, s * z], [t.X(x1), y, s * z], r, 4);
      for (const x of posts) {
        const b = barrelAt(x);
        const zi = Math.sqrt(Math.max(0, b.r ** 2 - (y - b.y) ** 2)) - 0.02;
        t.sideBox("fitting", s, x - 0.025, x + 0.025, y - 0.028, y + 0.028, zi, z + 0.024);
      }
    };
    for (const s of [-1, 1]) {
      rail(s, 4.35, 14.75, 2.92, 1.09, 0.02, [6.4, 11.1]);
      rail(s, 5.0, 14.35, 3.6, 0.88, 0.02, [6.9, 11.6]);
    }
    // the right side: a third rail, the turret's pipe, the pipes low along the firebox
    rail(1, 5.0, 12.9, 3.36, 1.0, 0.018, [10.2]);
    pipe(t, "black", [[7.38, 4.0, 0.22], [7.38, 3.86, 0.5], [7.38, 3.5, 0.86], [7.38, 3.05, 1.02], [7.38, 2.6, 1.05]], 0.038, 4);
    pipe(t, "works", [[6.2, 3.5, 0.86], [6.95, 3.48, 0.88], [7.08, 3.4, 0.94], [7.1, 2.75, 1.05]], 0.026, 4);
    pipe(t, "fitting", [[11.35, 2.02, 1.12], [11.35, 2.36, 1.1], [11.42, 2.43, 1.1], [15.2, 2.43, 1.12]], 0.024, 4);
    m.rod("fitting", [t.X(8.8), 2.3, 1.1], [t.X(15.2), 2.3, 1.12], 0.018, 4);
    m.rod("works", [t.X(11.6), 2.17, 1.1], [t.X(15.2), 2.17, 1.12], 0.03, 4);
    // the left: the regulator's pipe out of the dome's foot, the oil pipes down to the pumps
    pipe(t, "black", [[7.9, 3.95, -0.38], [7.86, 3.78, -0.66], [7.98, 3.45, -0.92], [8.0, 3.05, -1.05], [7.98, 2.4, -1.08]], 0.045, 5);
    pipe(t, "fitting", [[6.85, 3.25, -1.02], [8.3, 3.23, -1.04], [8.45, 3.15, -1.05], [8.47, 2.35, -1.1]], 0.026, 4);
    pipe(t, "fitting", [[7.4, 3.2, -1.02], [8.85, 3.18, -1.04], [9.0, 3.1, -1.05], [9.02, 2.35, -1.1]], 0.026, 4);
    pipe(t, "fitting", [[8.7, 3.86, -0.5], [9.1, 3.5, -0.9], [9.35, 3.1, -1.03], [9.5, 2.75, -1.08]], 0.022, 4);
    pipe(t, "fitting", [[10.3, 2.32, -1.1], [10.75, 2.3, -1.1], [10.95, 2.0, -1.12], [11.3, 1.93, -1.12], [11.35, 2.28, -1.1], [15.2, 2.3, -1.12]], 0.022, 4);
  });
  m.scope("reservoirs", () => {
    lying(t, "works", 1.08, 2.6, [[0.07, 4.3], [0.125, 4.36], [0.125, 6.25], [0.07, 6.36]], 8);
    pipe(t, "works", [[6.3, 2.6, 1.08], [6.55, 2.56, 1.08], [6.7, 2.4, 1.06], [6.75, 2.1, 1.0]], 0.05, 5);
    lying(t, "works", -1.09, 2.68, [[0.06, 4.45], [0.1, 4.52], [0.1, 6.5], [0.06, 6.62]], 8);
    pipe(t, "fitting", [[4.6, 2.68, -1.09], [4.4, 2.75, -1.1], [4.36, 2.95, -1.08], [4.45, 3.2, -1.02]], 0.035, 4);
    for (const x of [5.25, 6.0]) {
      t.sideBox("fitting", 1, x, x + 0.22, 2.5, 2.73, 1.0, 1.215);
      t.sideBox("fitting", -1, x, x + 0.22, 2.6, 2.79, 1.0, 1.2);
    }
  });
}

/** What stands on the low board: the reversing gear on both sides, the lubricators, the pumps, the turbo generator. */
function boardFittings(t: Steam): void {
  const m = t.m;
  m.scope("reversing gear", () => {
    for (const s of [-1, 1]) {
      const [arm, y1] = [s > 0 ? "works" : "steel", s > 0 ? 2.5 : 2.76];
      // the lifting shaft's stand beside the link, its bell crank and the lifting link
      panel(t, "works", s, [[6.98, LOW], [7.1, LOW], [7.11, 2.35], [7.02, 2.35]], 1.2, 0.03);
      panel(t, "works", s, [[7.24, LOW], [7.33, LOW], [7.16, 2.35], [7.07, 2.35]], 1.202, 0.03);
      t.cylZ("works", 7.09, 2.35, s * 0.9, s * 1.23, 0.075, 6);
      panel(t, "rod", s, [[7.04, 2.35], [7.14, 2.35], [7.28, 2.76], [7.21, 2.79]], 1.235, 0.03);
      const arc: Pt[] = [[7.07, 2.4], [6.95, 2.56], [6.78, 2.63], [6.62, 2.6], [6.5, 2.5]];
      line(t, "rod", onSide(t, s, 1.24), [0, 0, s], arc, 0.06);
      line(t, "rod", onSide(t, s, 1.2385), [0, 0, -s], arc, 0.06);
      panel(t, "rod", s, [[6.48, 2.05], [6.53, 2.05], [6.53, 2.56], [6.48, 2.56]], 1.225, 0.03);
      for (const y of [2.08, 2.53]) sheet(t, "steel", onSide(t, s, 1.243), ngon(6, 0.045, 0, 6.505, y) as Pt[], [0, 0, s]);
      // the long rod back to the hand lever
      m.rod(arm, [t.X(7.24), 2.77, s * 1.22], [t.X(9.6), y1, s * 1.22], 0.028, 5);
      panel(t, arm, s, [[9.44, LOW], [9.6, LOW], [9.64, y1 + 0.03], [9.56, y1 + 0.03]], 1.26, 0.03);
      sheet(t, s > 0 ? "paint" : "black", onSide(t, s, 1.264), ngon(8, 0.1, 0, 9.52, 1.88) as Pt[], [0, 0, s]);
    }
    // on the left the screw's tube on to the cab
    lying(t, "steel", -1.22, 2.67, [[0.034, 9.7], [0.034, 12.75]], 6);
    t.sideBox("fitting", -1, 12.7, 13.05, 2.55, 2.74, 1.13, 1.3);
    lying(t, "steel", -1.22, 2.61, [[0.05, 13.05], [0.05, 15.3]], 6);
    t.sideBox("fitting", -1, 14.55, 14.75, 2.5, 2.69, 1.0, 1.28);
  });
  m.scope("lubricators", () => {
    const oiler = (s: number, x0: number, x1: number, top: number, n: number) => {
      t.sideBox("black", s, x0, x1, LOW, top, 1.08, 1.32);
      t.sideBox("fitting", s, x0 - 0.015, x1 + 0.015, top - 0.01, top + 0.03, 1.06, 1.34);
      for (let i = 0; i < n; i++) t.cylY("fitting", x0 + ((i + 0.5) * (x1 - x0)) / n, s * 1.24, top + 0.02, top + 0.11, 0.032, 4);
      sheet(t, "fitting", onSide(t, s, 1.326), ngon(8, 0.07, 0, (x0 + x1) / 2, LOW + 0.16) as Pt[], [0, 0, s]);
    };
    oiler(1, 7.55, 8.0, 2.16, 4);
    oiler(1, 8.12, 8.4, 2.26, 2);
    oiler(1, 8.72, 9.24, 2.1, 5);
    oiler(-1, 9.75, 10.05, 2.3, 3);
  });
  m.scope("turbo generator", () => {
    lying(t, "black", 1.2, 1.97, [[0.13, 11.0], [0.2, 11.1], [0.2, 11.28], [0.14, 11.31], [0.13, 11.54]], 8);
    t.box("black", 11.05, 11.5, LOW, 1.84, 1.1, 1.3);
    pipe(t, "fitting", [[11.2, 2.15, 1.2], [11.2, 2.34, 1.18], [11.0, 2.38, 1.12]], 0.028, 4);
  });
  m.scope("feed pumps", () => {
    // on the left the ACFI's horizontal pump: a round body between two steam ends
    t.sideBox("black", -1, 7.5, 9.1, LOW, 1.86, 1.05, 1.34);
    lying(t, "black", -1.21, 2.02, [[0.17, 7.46], [0.17, 9.1]], 8);
    t.cylY("black", 8.28, -1.22, 1.9, 2.36, 0.2, 10);
    t.cylY("fitting", 8.28, -1.22, 2.35, 2.5, 0.09, 6);
    for (const x of [7.75, 8.82]) {
      t.sideBox("black", -1, x - 0.22, x + 0.22, 2.0, 2.3, 1.08, 1.36);
      for (const d of [-0.11, 0.11]) {
        t.cylY("steel", x + d, -1.22, 2.28, 2.42, 0.07, 6);
        sheet(t, "steel", onSide(t, -1, 1.366), ngon(8, 0.065, 0, x + d, 2.17) as Pt[], [0, 0, -1]);
      }
    }
  });
}

// --- the cab ------------------------------------------------------------------------------------

const CAB = 15.35;
/** Where the slanting front wall meets the firebox, and how far out. */
const WALL = { x: 14.72, z: 0.98 };
/** The cab's right half: upright to the window sill, leaning in to the eave, the arched roof. */
const SIDE: Pt[] = [[1.43, LOW + 0.01], [1.43, 2.72], [1.33, 3.76]];
const ROOF: Pt[] = [[1.35, 3.75], [1.22, 3.93], [0.95, 4.08], [0.6, 4.17], [0.3, 4.21], [0, 4.225]];
/** The hood: how far forward the roof's edge reaches at each roof point. */
const HOOD = [15.2, 14.82, 14.42, 14.08, 13.88, 13.78];
const sideAt = (y: number): number => 1.43 - Math.max(0, (y - 2.72) / 1.04) * 0.1;

function cab(t: Steam): void {
  const m = t.m;
  const T = 0.03;
  const skin = (s: number, off: number): Place => ([x, y]) => [t.X(x), y, s * (sideAt(y) + off)];
  /** An (x, y) outline on the leaning part of the side: proud by `off`, `d` deep. */
  const pane = (mt: string, s: number, o: readonly Pt[], off: number, d: number) => m.slab(mt, o.map(skin(s, off)), [0, 0, -s * d]);
  /** On the slanting front wall: k from the side (0) to the firebox (1), `off` proud. */
  const wall = (s: number, off: number): Place => ([k, y]) => [t.X(CAB + k * (WALL.x - CAB)) + off, y, s * (sideAt(y) + k * (WALL.z - sideAt(y)) + off * 1.4)];
  m.scope("cab", () => {
    m.scope("sheets", () => {
      for (const s of [-1, 1]) {
        panel(t, "paint", s, [[CAB, SIDE[0]![1]], [CAB_END, SIDE[0]![1]], [CAB_END, 2.72], [CAB, 2.72]], 1.43, T);
        pane("paint", s, [[CAB, 2.72], [CAB_END, 2.72], [CAB_END, 3.76], [CAB, 3.76]], 0, T);
        // the front wall slanting in from the side to the firebox
        const n: Vec3 = [1, 0, s * 0.7];
        for (const [y0, y1] of [[LOW, 2.72], [2.72, 3.775]] as Pt[]) {
          sheet(t, "paint", wall(s, 0), [[0, y0], [1, y0], [1, y1], [0, y1]], n);
          sheet(t, "inside", wall(s, -0.025), [[0, y0], [1, y0], [1, y1], [0, y1]], [-1, 0, -s * 0.7]);
        }
        // its window in a brass frame, seen from the footplate too
        m.slab("cap", ([[0.06, 2.94], [0.8, 2.94], [0.86, 3.58], [0.2, 3.54]] as Pt[]).map(wall(s, 0.026)), [-0.04, 0, -s * 0.028]);
        const g: Pt[] = [[0.12, 2.98], [0.75, 2.98], [0.81, 3.54], [0.24, 3.5]];
        m.slab("glass", g.map(wall(s, 0.03)), [-0.012, 0, -s * 0.008]);
        m.slab("glass", g.map(wall(s, -0.05)), [0.012, 0, s * 0.008]);
      }
      t.box("black", 15.3, END - 0.03, LOW - 0.01, LOW + 0.04, -1.38, 1.38);
    });
    m.scope("roof", () => {
      const skinT = 0.03;
      const last = ROOF.length - 1;
      for (const s of [-1, 1]) for (let i = 0; i < last; i++) {
        const [a, b] = [ROOF[i]!, ROOF[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Pt = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
        const P = (p: Pt, x: number, d: number): Vec3 => [t.X(x), p[1] - n[1] * d, s * (p[0] - n[0] * d)];
        // over the cab black; the hood before it green along its edge; the ceiling under both
        m.facets("roof", [P(a, CAB, 0), P(a, END - 0.01, 0), P(b, END - 0.01, 0), P(a, CAB, 0), P(b, END - 0.01, 0), P(b, CAB, 0)], [0, n[1], s * n[0]]);
        m.facets(i < 2 ? "paint" : "roof", [P(a, HOOD[i]!, 0), P(a, CAB, 0), P(b, CAB, 0), P(a, HOOD[i]!, 0), P(b, CAB, 0), P(b, HOOD[i + 1]!, 0)], [0, n[1], s * n[0]]);
        m.facets("roof", [P(a, HOOD[i]! + 0.03, skinT), P(a, END - 0.01, skinT), P(b, END - 0.01, skinT), P(a, HOOD[i]! + 0.03, skinT), P(b, END - 0.01, skinT), P(b, HOOD[i + 1]! + 0.03, skinT)], [0, -n[1], -s * n[0]]);
        m.facets("roof", [P(a, END - 0.01, 0), P(b, END - 0.01, 0), P(b, END - 0.01, skinT), P(a, END - 0.01, 0), P(b, END - 0.01, skinT), P(a, END - 0.01, skinT)], [-1, 0, 0]);
        m.facets("paint", [P(a, HOOD[i]!, 0), P(b, HOOD[i + 1]!, 0), P(b, HOOD[i + 1]! + 0.03, skinT), P(a, HOOD[i]!, 0), P(b, HOOD[i + 1]! + 0.03, skinT), P(a, HOOD[i]! + 0.03, skinT)], [1, 0, s * 0.3]);
        // the dished front under the hood's edge, down to the firebox
        const foot = (k: number): Vec3 => {
          const a1 = ((38 + (52 * k) / last) * Math.PI) / 180;
          return [t.X(HOOD[k]! + (k === last ? 0.18 : 0.1 + (0.1 * k) / last)), 3.0 + 1.02 * Math.sin(a1), s * 1.02 * Math.cos(a1)];
        };
        const [p, q] = [P(a, HOOD[i]! + 0.03, skinT), P(b, HOOD[i + 1]! + 0.03, skinT)];
        const [u, v] = [foot(i), foot(i + 1)];
        const face: Vec3[] = [p, u, v, p, v, q];
        m.facets("works", face, [1, -0.4, s * 0.3]);
        m.facets("inside", face, [-1, 0.4, -s * 0.3]);
      }
      for (const s of [-1, 1]) {
        // the gutter along the eave, the corner between the hood's foot, the side and the slanting wall
        m.slab("fitting", [[t.X(CAB), 3.735, s * 1.37], [t.X(END - 0.02), 3.735, s * 1.37], [t.X(END - 0.02), 3.765, s * 1.36], [t.X(CAB), 3.765, s * 1.36]], [0, 0, -s * 0.03]);
        m.facets("paint", [[t.X(HOOD[0]!), 3.75, s * 1.35], [t.X(CAB), 3.75, s * 1.34], [t.X(WALL.x), 3.75, s * WALL.z]], [0, 1, 0]);
        m.facets("inside", [[t.X(HOOD[0]!), 3.75, s * 1.35], [t.X(CAB), 3.75, s * 1.34], [t.X(WALL.x), 3.75, s * WALL.z]], [0, -1, 0]);
      }
      t.box("fitting", 15.7, 16.4, 4.21, 4.245, -0.35, 0.35);
    });
    m.scope("backhead", () => {
      // the firebox's back in the open cab, its regulator, water glasses and fire door
      t.section("inside", 15.42, 15.44, mirrored([[1.37, LOW + 0.05], [1.37, 2.7], [1.28, 3.72], [1.16, 3.88], [0.9, 4.02], [0.55, 4.11], [0, 4.16]]));
      const x = 15.62;
      t.section("black", 15.43, x, mirrored([[0.85, LOW + 0.045], [0.95, 2.6], [0.93, 3.3], [0.7, 3.72], [0.35, 3.9], [0, 3.95]]));
      t.box("fitting", x - 0.01, x + 0.03, 1.95, 2.35, -0.28, 0.28);
      t.box("steel", x + 0.05, x + 0.08, 3.05, 3.1, -0.45, 0.45);
      for (const z of [-0.4, 0.4]) sheet(t, "white", ([u, v]) => [t.X(x + 0.012), v, u], ngon(8, 0.075, 0, z, 3.45) as Pt[], [-1, 0, 0]);
      for (const z of [-0.25, 0.25]) t.box("brass", x - 0.01, x + 0.05, 2.7, 3.0, z - 0.02, z + 0.02);
      for (const s of [-1, 1]) t.sideBox("inside", s, 15.9, 16.6, LOW + 0.03, 2.25, 0.95, 1.37);
    });
    m.scope("side windows", () => {
      for (const s of [-1, 1]) {
        const g = rounded(15.9, 16.96, 2.8, 3.42, 0.05, 1);
        sheet(t, "fitting", skin(s, 0.006), rounded(15.87, 16.99, 2.77, 3.45, 0.06, 1), [0, 0, s]);
        sheet(t, "glass", skin(s, 0.01), g, [0, 0, s]);
        sheet(t, "glass", skin(s, -T - 0.004), g, [0, 0, -s]);
        // the sliding pane's frame over the front half
        line(t, "white", skin(s, 0.013), [0, 0, s], rounded(15.93, 16.42, 2.83, 3.39, 0.04, 1), 0.022, { closed: true });
        t.sideBox("fitting", s, 15.85, 17.0, 2.755, 2.775, 1.42, 1.46);
      }
    });
    m.scope("lining and plate", () => {
      for (const s of [-1, 1]) {
        // two runs, meeting where the sheet starts to lean
        const side = onSide(t, s, 1.434);
        line(t, "lining", side, [0, 0, s], [[15.47, 2.72], [15.47, 1.93], [16.72, 1.93], [16.97, 2.1], [17.03, 2.2], [17.03, 2.72]], 0.024);
        line(t, "lining", skin(s, 0.004), [0, 0, s], [[17.03, 2.72], [17.03, 3.66], [15.47, 3.66], [15.47, 2.72]], 0.024);
        castPlate(t, s, 16.24, 2.16, "S.N.C.F.", "241.P.17", "silver", 1.43);
        sheet(t, "white", side, [[16.56, 2.14], [16.68, 2.14], [16.68, 2.26], [16.56, 2.26]], [0, 0, s]);
        // the vents over the board
        for (let i = 0; i < 4; i++) sheet(t, "inside", side, rounded(15.5 + i * 0.2, 15.63 + i * 0.2, 1.8, 1.87, 0.02, 1), [0, 0, s]);
        // the handrails at the entrance
        m.rod("steel", [t.X(CAB_END + 0.04), 1.85, s * 1.41], [t.X(CAB_END + 0.04), 2.75, s * 1.41], 0.017, 5);
        for (const y of [1.87, 2.73]) m.rod("steel", [t.X(CAB_END - 0.02), y, s * 1.41], [t.X(CAB_END + 0.045), y, s * 1.41], 0.014, 5);
      }
    });
  });
  m.scope("under the cab", () => {
    for (const s of [-1, 1]) {
      // steps, injector and its pipes
      t.sideBox("black", s, 16.62, 17.0, 0.506, LOW - 0.1, 1.2, 1.225);
      for (const y of [0.53, 0.93, 1.33]) t.sideBox("fitting", s, 16.58, 17.04, y - 0.03, y, 1.18, 1.44);
      pipe(t, "fitting", [[12.4, 1.52, s * 1.3], [16.0, 1.5, s * 1.3], [16.2, 1.3, s * 1.3], [16.35, 1.26, s * 1.3]], 0.028, 4);
      // the ashpan's flaring side, its red-brown doors, before the trailing wheel
      m.slab("ash", [[t.X(13.65), 1.32, s * 1.0], [t.X(15.0), 1.32, s * 1.0], [t.X(14.85), 0.88, s * 0.97], [t.X(13.95), 0.88, s * 0.97]], [0, 0, -s * 0.05]);
      m.slab("black", [[t.X(13.95), 0.9, s * 0.99], [t.X(14.85), 0.9, s * 0.99], [t.X(14.72), 0.5, s * 0.9], [t.X(14.08), 0.5, s * 0.9]], [0, 0, -s * 0.05]);
      m.slab("ash", [[t.X(14.12), 0.82, s * 0.985], [t.X(14.7), 0.82, s * 0.985], [t.X(14.64), 0.6, s * 0.94], [t.X(14.18), 0.6, s * 0.94]], [0, 0, -s * 0.02]);
    }
    lying(t, "brass", 1.3, 1.25, [[0.05, 16.3], [0.08, 16.34], [0.08, 16.52], [0.05, 16.56]], 8);
    t.cylY("brass", 16.42, 1.3, 1.3, 1.45, 0.05, 6);
    t.sideBox("fitting", -1, 16.2, 16.5, 1.15, 1.4, 1.12, 1.32);
    t.box("frame", 13.5, 14.98, 0.48, 1.5, -0.88, 0.88);
    t.box("frame", 13.4, END - 0.05, 1.45, LOW - 0.03, -1.15, 1.15);
    t.box("frame", 14.9, END - 0.055, 0.8, 1.5, -0.55, 0.55);
    t.box("frame", END - 0.07, END, 0.85, 1.05, -0.15, 0.15);
  });
}

// --- cylinders and motion -----------------------------------------------------------------------

const CYL = { x0: 2.6, x1: 3.97, y: 1.27, r: 0.38 };
const CHEST = 2.02;
const CASING = [2.84, 3.89] as const;

/** The green casing over cylinder and steam chest, both reaching out of it ahead, and the brake gear, on the engine's own turning unit. */
function dressing(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number) => c.x1 + CYL.x0 - x;
  const [a, b] = CASING;
  // the casing: upright from the high board, turned in under the cylinder
  const sec: Ring = [[s * 0.62, 0.95], [s * 1.05, 0.94], [s * 1.25, 0.98], [s * 1.39, 1.09], [s * 1.46, 1.25], [s * 1.48, 1.45], [s * 1.48, HIGH - 0.115], [s * 0.62, HIGH - 0.115]];
  m.sweep("paint", "x", sec, X(b), sec, X(a));
  // red lines at both ends
  for (const x of [a + 0.03, b - 0.054]) for (let i = 1; i + 2 < sec.length; i++) {
    const [p, q] = [sec[i]!, sec[i + 1]!];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [oz, oy] = [(s * (q[1] - p[1])) / l, (-s * (q[0] - p[0])) / l];
    const P = (z: number, y: number, dx: number): Vec3 => [X(x + dx), y + oy * 0.004, z + oz * 0.004];
    m.facets("lining", [P(p[0], p[1], 0), P(q[0], q[1], 0), P(q[0], q[1], 0.024), P(p[0], p[1], 0), P(q[0], q[1], 0.024), P(p[0], p[1], 0.024)], [0, oy, oz]);
  }
  const plate = (mt: string, x0: number, x1: number, y0: number, y1: number, z: number, d: number) => m.slab(mt, [[X(x0), y0, s * z], [X(x1), y0, s * z], [X(x1), y1, s * z], [X(x0), y1, s * z]], [0, 0, -s * d]);
  m.facets("works", [[X(3.2), 1.62, s * 1.484], [X(3.52), 1.62, s * 1.484], [X(3.52), 1.96, s * 1.484], [X(3.2), 1.62, s * 1.484], [X(3.52), 1.96, s * 1.484], [X(3.2), 1.96, s * 1.484]], [0, 0, s]);
  plate("fitting", 3.28, 3.44, 2.16, 2.19, 1.5, 0.025);
  // the cylinder's domed front cover, the steam chest's two bright-rimmed ends
  const drum = (mt: string, y: number, z: number, rows: readonly Pt[], n: number) => {
    for (let i = 0; i + 1 < rows.length; i++) m.sweep(mt, "x", ngon(n, rows[i]![0], Math.PI / n, s * z, y), X(rows[i]![1]), ngon(n, rows[i + 1]![0], Math.PI / n, s * z, y), X(rows[i + 1]![1]), i + 2 === rows.length);
  };
  drum("smokebox", c.y + 0.02, 1.07, [[0.4, 2.86], [0.4, 2.59], [0.3, 2.53]], 18);
  drum("black", c.y, c.z, [[0.3, 3.87], [0.3, 3.97]], 12);
  drum("black", CHEST, 1.17, [[0.21, 2.86], [0.21, 2.6], [0.17, 2.55]], 14);
  m.sweep("steel", "x", ngon(14, 0.218, Math.PI / 14, s * 1.17, CHEST), X(2.6), ngon(14, 0.218, Math.PI / 14, s * 1.17, CHEST), X(2.64), false);
  drum("black", CHEST, 1.17, [[0.21, 3.87], [0.21, 4.04]], 12);
  // drain cocks and their pipe
  for (const x of [2.72, 3.75]) m.rod("fitting", [X(x), 0.95, s * 1.1], [X(x), 0.82, s * 1.1], 0.03, 4);
  m.rod("fitting", [X(2.65), 0.84, s * 1.1], [X(3.8), 0.84, s * 1.1], 0.018, 4);
  // the brake: a hanger with its block ahead of every driver, the pull rod low down
  for (const x of COUPLED) {
    const h = x - 1.09;
    plate("fitting", h - 0.02, h + 0.07, 0.42, 1.28, 0.8, 0.08);
  }
  m.rod("black", [X(COUPLED[0]! - 1.09), 0.4, s * 0.62], [X(COUPLED[3]! - 1.09), 0.4, s * 0.62], 0.022, 4);
  // the slide bars' frame up to the high board
  plate("black", 5.1, 5.2, 1.0, HIGH - 0.12, 1.14, 0.05);
}

function engine(): LocoSpec {
  return {
    title: "SNCF 241 P",
    palette: PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    frame: { x0: 1.0, x1: 16.9, top: 1.66 },
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: 1.02, spokes: 11 })),
        ...COUPLED.map((x) => ({ x, d: 2.02, spokes: 18 })),
        { x: TRAIL, d: 1.35, spokes: 14 },
      ],
      // the outside low-pressure cylinders, 674 x 700 mm, on the second coupled axle; the link swings above the low board
      engines: [{ coupled: [2, 3, 4, 5], main: 3, cylinder: CYL, crank: 0.35, phase: 0.3, valveGear: true, trunnion: { x: 6.8, y: 1.93, foot: 0.58 }, valve: { x: 4.95, y: CHEST } }],
      leanWheels: true, hubCap: "cap", outerFacesOnly: true, ownCylinders: true,
      cylinderZ: 1.05, reference: 3, wheelMaterial: "wheel",
      cylinderDressing: dressing,
    },
    extras: (t) => {
      smokebox(t);
      deflectors(t);
      apron(t);
      board(t);
      boiler(t);
      mountings(t);
      boardFittings(t);
      cab(t);
    },
  };
}

/** The 241 P's engine or tender spec, by the `unit` parameter's value. */
export function sncf241pSpec(unit: string): LocoSpec {
  return unit === "tender" ? tender() : engine();
}

/** The distant model's spec: the engine's own shapes as the kit's plain ones, which the LOD adapter draws in place of the extras. */
export function sncf241pLodSpec(unit: string): LocoSpec {
  if (unit === "tender") return tenderLod();
  const s = engine();
  // the adapter draws deflectors and cylinders in "paint": the front's black here, the green named apart
  const green = "green";
  return {
    ...s,
    palette: { ...s.palette, paint: s.palette.front!, [green]: s.palette.paint! },
    beams: { rear: false, y0: 0.86, y1: 1.21, length: [BEAM, 0.3], half: 1.31 },
    boiler: { x0: SMOKEBOX.x0, x1: 14.9, y: 2.97, r: 0.98, smokebox: SMOKEBOX.x1 - SMOKEBOX.x0, paint: green },
    chimney: { x: 3.27, top: 4.27, r: 0.31 },
    domes: [{ x: 9.0, top: 4.27, r: 0.36, len: 2.2, mat: green }],
    runningBoard: { profile: [[BEAM, 1.21], [0.97, LEDGE], [1.92, HIGH], [DROP, HIGH], [DROP + 0.02, LOW], [CAB, LOW]], half: HALF, valance: 0.1, valanceMat: green },
    cab: { x0: 14.9, x1: CAB_END, half: [[1.43, LOW], [1.43, 2.72], [1.33, 3.76], [0.95, 4.08], [0, 4.22]], mat: green, roofY: 3.76, windows: [{ x0: 15.9, x1: 16.96, y0: 2.8, y1: 3.42 }] },
    deflectors: { outlines: [[[1.4, LEDGE], [1.6, LEDGE], [3.9, HIGH], [4.2, TOP.y], [2.25, TOP.y], [1.4, FOLD.y]]], z: 1.36 },
  };
}
