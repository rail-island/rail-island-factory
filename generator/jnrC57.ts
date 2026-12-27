// The JNR class C57 4-6-2 (1937 - 1947, 201 built), "the Lady", on the steam kit (steamLoco.ts,
// steamGear.ts); its running gear is in jnrC57Parts.ts, its 12-17 tender in jnrC57Tender.ts. Two
// engines that still run: C57 180 of the Ban'etsu line (black plates, copper pipes) and C57 1 of
// the Yamaguchi line (red plates, white posts).
//
// Lengths are metres from the front coupler face, y up from the rail top, measured on C57 180
// through one solved camera (assets/jnr-c57/SOURCES.md; docs/models/jnr-locos.md, "The C57").

import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { annulus, disc, pipe, sideField, sidePlate, turned } from "./deSteam01Parts.ts";
import { coupler, endPlate, endRail, flankPlate, headlamp } from "./jnrD51Parts.ts";
import { C57_BOARD, C57_ENGINE, C57_GEAR_ENGINE, C57_HALF, C57_NUMBERS, C57_RB, C57_WHEELS, DECK, GAP, c57Gear, c57Palette, c57Truck, type C57Variant } from "./jnrC57Parts.ts";

type P3 = readonly [number, number, number];

/** The slim boiler: its smokebox front, the ring behind the smokebox, axis and cladding radius. */
export const BOILER = { x0: 1.42, sb: 3.35, y: 2.47, r: 0.8 };
const TOP = BOILER.y + BOILER.r;
const CHIMNEY = 2.22;
const CAB = { x0: 11.5, x1: 12.8, foot: 1.76, windows: [[11.8, 12.2], [12.23, 12.6]] as Array<[number, number]> };
const WINDOW_Y = [2.58, 3.14] as const;
/** The cab's half section: upright sides, a broad arched roof. */
const CAB_HALF: Pt[] = [[1.38, CAB.foot], [1.38, 3.24], [1.2, 3.47], [0.88, 3.68], [0.46, 3.82], [0, 3.87]];
const REAR_BOARD: Pt[] = [[GAP[1], C57_RB - 0.01], [CAB.x0 - 0.004, C57_RB - 0.01]];

/** The one casing over sand box and steam dome: round in front, its rear sloping down. */
const DOME: Pt[] = mirrored([[0.52, 2.95], [0.52, 3.35], [0.49, 3.54], [0.41, 3.71], [0.29, 3.83], [0.15, 3.895], [0, 3.91]]);
const DOME_X = [5.42, 7.42] as const;
const casing: NonNullable<LocoSpec["volumes"]>[number] = {
  name: "dome casing", sec: DOME,
  plan: [[5.42, 0.18], [5.46, 0.29], [5.55, 0.4], [5.7, 0.48], [5.92, 0.52], [6.85, 0.52], [7.08, 0.49], [7.26, 0.41], [7.37, 0.3], [7.42, 0.18]],
  top: [[5.42, 3.42], [5.46, 3.56], [5.55, 3.7], [5.7, 3.82], [5.92, 3.9], [6.2, 3.91], [6.85, 3.87], [7.08, 3.77], [7.26, 3.6], [7.37, 3.44], [7.42, 3.32]],
  bands: [[2.95, 3.91, "paint"]],
};

/** The point on the cladding `a` degrees above the horizontal, `off` out: y and |z|. */
export const skin = (a: number, off: number): readonly [number, number] => [BOILER.y + (BOILER.r + off) * Math.sin((a * Math.PI) / 180), (BOILER.r + off) * Math.cos((a * Math.PI) / 180)];
/** A pipe hugging the boiler at `off`, from angle a at xa to b at xb, on side s. */
export function hoop(t: Steam, mt: string, s: number, xa: number, xb: number, a: number, b: number, off: number, r: number, k = 5): void {
  pipe(t, mt, Array.from({ length: k + 1 }, (_, i): P3 => { const [y, z] = skin(a + ((b - a) * i) / k, off); return [xa + ((xb - xa) * i) / k, y, s * z]; }), r, 5);
}

function boiler(t: Steam, v: C57Variant): void {
  const m = t.m;
  const { x0, sb, y, r } = BOILER;
  m.scope("barrel", () => turned(t, "paint", [[sb, r], [CAB.x0 + 0.01, r]], 0, y, 28, [false, false]));
  m.scope("boiler bands", () => { for (const x of [4.3, 5.25, 6.4, 7.55, 8.7, 9.7]) turned(t, "seam", [[x - 0.014, r + 0.007], [x + 0.014, r + 0.007]], 0, y, 28, [false, false]); });
  m.scope("smokebox", () => {
    // its front edge is rolled over, the class's mark against the flat-fronted C55
    turned(t, "smokebox", [[x0 + 0.11, r + 0.004], [sb, r + 0.004]], 0, y, 28, [false, false]);
    turned(t, "smokebox", [[x0 + 0.11, r + 0.004], [x0 + 0.035, r - 0.02], [x0, r - 0.08], [x0 - 0.004, 0.66]], 0, y, 28, [false, false]);
    turned(t, "seam", [[sb - 0.05, r + 0.012], [sb - 0.02, r + 0.012]], 0, y, 28, [false, false]);
    t.box("black", 1.75, 2.6, 1.05, 1.85, -0.58, 0.58);
  });
  m.scope("smokebox door", () => {
    turned(t, "door", [[x0 - 0.006, 0.685], [x0 - 0.04, 0.675], [x0 - 0.1, 0.5], [x0 - 0.135, 0.2]], 0, y, 28, [false, true]);
    // two hinge straps on the engine's left
    for (const dy of [-0.27, 0.27]) {
      m.rod("fitting", [t.X(x0 - 0.03), y + dy - 0.05, -0.7], [t.X(x0 - 0.03), y + dy + 0.05, -0.7], 0.034, 6);
      m.slab("fitting", ([[-0.7, x0 - 0.06], [-0.36, x0 - 0.128], [-0.36, x0 - 0.1], [-0.7, x0 - 0.02]] as const).map(([z, x]): Vec3 => [t.X(x), y + dy + 0.03, z]), [0, -0.06, 0]);
    }
  });
  m.scope("door handwheel", () => {
    const f = x0 - 0.21;
    t.cylX("brass", x0 - 0.125, f - 0.02, 0, y, 0.032, 8);
    m.tube("brass", "x", 0, y, 0.12, 0.095, t.X(f), t.X(f) + 0.024, 12);
    // the four long spokes stand upright and level
    m.rod("brass", [t.X(f - 0.012), y - 0.27, 0], [t.X(f - 0.012), y + 0.2, 0], 0.014, 5);
    m.rod("brass", [t.X(f - 0.012), y, -0.22], [t.X(f - 0.012), y, 0.22], 0.014, 5);
  });
  endPlate(t, 1, x0 - 0.115, y + 0.4, C57_NUMBERS[v], 0.15);
  m.scope("door rails", () => {
    for (const s of [-1, 1]) {
      const pts = [20, 34, 48, 62].map((a): P3 => [x0 - 0.05, y + 0.76 * Math.sin((a * Math.PI) / 180), s * 0.76 * Math.cos((a * Math.PI) / 180)]);
      pipe(t, v === "c1" ? "brass" : "rail", pts, 0.018, 5);
      for (const p of [pts[0]!, pts[3]!]) pipe(t, "rail", [p, [x0 + 0.02, p[1], p[2]]], 0.018, 4);
    }
  });
  m.scope("firebox", () => {
    // the firebox's side dropping from the barrel, the red ash pan under it
    t.section("paint", 9.62, CAB.x0, mirrored([[0.78, 1.7], [r - 0.006, 2.0], [r - 0.006, 2.47]]));
    t.section("rust", 9.66, CAB.x0 + 0.5, mirrored([[0.6, 1.08], [0.96, 1.34], [0.96, 1.7]]));
  });
}

function boilerFittings(t: Steam, v: C57Variant): void {
  const m = t.m;
  const end = CAB.x0;
  m.scope("headlight", () => {
    headlamp(t, 1, 1.18, TOP + 0.22, 0, 0.2, 0.34);
    t.box("black", 1.3, 1.46, TOP - 0.3, TOP + 0.04, -0.1, 0.1);
  });
  m.scope("chimney", () => {
    // the tall plain chimney with its rolled lip on a flared saddle
    const ring = (q: number) => ngon(18, q, 0, t.X(CHIMNEY), 0);
    m.loft("smokebox", ring(0.44), TOP - 0.16, ring(0.32), TOP + 0.09, false);
    m.loft("smokebox", ring(0.29), 3.88, ring(0.325), 3.905, false);
    m.loft("smokebox", ring(0.325), 3.905, ring(0.325), 3.945, true);
  });
  m.scope("dome fittings", () => {
    sideField(t, "seam", 1, [[6.72, 3.0], [6.735, 3.0], [6.735, 3.34], [6.72, 3.34]], 0.524);
    sideField(t, "seam", -1, [[6.72, 3.0], [6.735, 3.0], [6.735, 3.34], [6.72, 3.34]], 0.524);
    // the sand box's lid
    t.box("fitting", 5.92, 6.28, 3.88, 3.935, -0.15, 0.15);
  });
  m.scope("safety valves", () => {
    for (const z of [-0.14, 0.14]) {
      t.cylY("brass", 7.72, z, TOP - 0.05, TOP + 0.26, 0.085, 8);
      t.cylY("brass", 7.72, z, TOP + 0.26, TOP + 0.3, 0.1, 8);
    }
    t.cylY("fitting", 8.02, 0.1, TOP - 0.03, TOP + 0.3, 0.045, 6);
    t.cylY("brass", 8.02, 0.1, TOP + 0.3, TOP + 0.42, 0.055, 8);
  });
  m.scope("turbo generator", () => {
    // the generator lies along the ridge on the left, the steam manifold behind it
    turned(t, "fitting", [[8.7, 0.12], [8.76, 0.19], [9.0, 0.19], [9.04, 0.12], [9.12, 0.12], [9.16, 0.16], [9.62, 0.16], [9.66, 0.1]], -0.3, TOP + 0.17, 10);
    t.box("black", 8.85, 9.55, TOP - 0.14, TOP + 0.03, -0.42, -0.18);
    turned(t, "fitting", [[9.9, 0.08], [10.7, 0.08]], 0.1, TOP + 0.13, 8);
    for (const x of [10.0, 10.3, 10.6]) t.cylY("fitting", x, 0.1, TOP + 0.1, TOP + 0.33, 0.04, 6);
    pipe(t, "pipe", [[10.6, TOP + 0.13, 0.1], [11.1, TOP + 0.2, 0.05], [end + 0.02, TOP + 0.2, 0.05]], 0.04, 6);
    pipe(t, "pipe", [[8.72, TOP + 0.17, -0.3], [8.5, TOP + 0.12, -0.3], [8.4, TOP - 0.1, -0.32]], 0.035, 5);
  });
  m.scope("boiler rails", () => {
    for (const s of [-1, 1]) {
      const [y, z] = skin(38, 0.07), [yi, zi] = skin(38, -0.01);
      pipe(t, "rail", [[2.7, y, s * z], [end, y, s * z]], 0.021, 5);
      for (let q = 0; q < 5; q++) { const x = 3.1 + q * 1.95; pipe(t, "fitting", [[x, yi, s * zi], [x, y, s * z]], 0.024, 4); }
      // the bundle of oil and air pipes under the rail, bright copper on C57 180
      for (const a of [21, 23.6, 26.2, 28.8]) { const [py, pz] = skin(a, 0.03); pipe(t, v === "c180" ? "copper" : "pipe", [[3.0, py, s * pz], [end, py, s * pz]], 0.0145, 4); }
      for (const x of [3.6, 4.9, 6.2, 7.5, 8.8, 10.1]) hoop(t, "fitting", s, x, x, 18, 32, 0.05, 0.016, 1);
    }
  });
  m.scope("sand pipes", () => {
    for (const s of [-1, 1]) {
      [5.8, 6.05, 6.3].forEach((x, i) => {
        hoop(t, "pipe", s, x, x + 0.35 * (i - 1) + 0.2, 46, -34, 0.055, 0.026, 6);
        const [y, z] = skin(50, 0.03);
        t.sideBox("fitting", s, x - 0.05, x + 0.05, y - 0.04, y + 0.07, z - 0.06, z + 0.06);
      });
    }
  });
  m.scope("clack valves", () => {
    for (const s of [-1, 1]) {
      const [y, z] = skin(4, 0.05);
      t.cylY("steel", 4.75, s * z, y - 0.12, y + 0.16, 0.06, 6);
      pipe(t, "pipe", [[4.75, y - 0.1, s * (z + 0.02)], [4.9, 2.2, s * (z + 0.03)], [7.2, 2.16, s * (z + 0.03)]], 0.042, 5);
    }
  });
  m.scope("reversing gear", () => {
    // the reach rod's cover on the left: from the board up and back to the cab
    const o: Pt[] = [[6.45, 2.1], [6.95, 2.24], [8.6, 2.44], [CAB.x0, 2.6]];
    for (let i = 0; i + 1 < o.length; i++) {
      const [p, q] = [o[i]!, o[i + 1]!];
      sidePlate(t, "fitting", -1, [p, q, [q[0], q[1] - 0.11], [p[0], p[1] - (i ? 0.11 : 0.05)]], 0.98, 1.08);
    }
    t.sideBox("black", -1, 6.3, 6.75, C57_RB, C57_RB + 0.16, 0.9, 1.2);
  });
  m.scope("board boxes", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 9.95, 10.5, C57_RB - 0.01, C57_RB + 0.42, 0.965, 1.3);
      t.cylY("brass", 10.2, s * 1.14, C57_RB + 0.41, C57_RB + 0.5, 0.03, 6);
    }
    // the lubricator on the right board
    t.sideBox("fitting", 1, 3.3, 3.75, C57_RB, C57_RB + 0.24, 1.02, 1.28);
    for (let i = 0; i < 4; i++) t.cylY("brass", 3.37 + i * 0.1, 1.15, C57_RB + 0.24, C57_RB + 0.31, 0.02, 5);
  });
}

function front(t: Steam, v: C57Variant): void {
  const m = t.m;
  m.scope("running board", () => {
    t.runningBoard(C57_BOARD, C57_HALF - 0.012, "plateTread", 0);
    t.runningBoard(REAR_BOARD, C57_HALF - 0.012, "plateTread", 0);
    for (const s of [-1, 1]) {
      const edge = (p: Pt, q: Pt) => sidePlate(t, "lining", s, [[p[0], p[1] - 0.065], [q[0], q[1] - 0.065], [q[0], q[1] + 0.004], [p[0], p[1] + 0.004]], C57_HALF - 0.03, C57_HALF + 0.034);
      for (let i = 0; i + 1 < C57_BOARD.length; i++) edge(C57_BOARD[i]!, C57_BOARD[i + 1]!);
      edge(REAR_BOARD[0]!, REAR_BOARD[1]!);
      // the white drop at the beam's corner
      sidePlate(t, "lining", s, [[0.31, 0.92], [0.38, 0.92], [0.38, DECK - 0.065], [0.31, DECK - 0.065]], C57_HALF - 0.03, C57_HALF + 0.034);
      // the brass-edged end of the board over the pump
      t.sideBox("band", s, GAP[0], GAP[0] + 0.3, C57_RB - 0.065, C57_RB + 0.01, 1.2, C57_HALF + 0.03);
    }
  });
  m.scope("smoke deflectors", () => {
    const [a, b] = [C57_HALF, C57_HALF + 0.022];
    const under = (x: number) => (x < 1.03 ? DECK : x < 1.61 ? DECK + ((x - 1.03) * (C57_RB - DECK)) / 0.58 : C57_RB) + 0.006;
    const F = 0.56, R = 2.5, T = 3.11;
    // round the framed opening low at the rear
    const [wx, wy0, wy1] = [1.62, 2.17, 2.52];
    for (const s of [-1, 1]) {
      const P = (o: readonly Pt[]) => sidePlate(t, "sheet", s, o, a, b);
      P([[F, under(F)], [1.03, under(1.03)], [wx, under(1.03)], [wx, wy1], [F, wy1]].map(([x, y]): Pt => (x === wx && y! < 2 ? [1.61, under(1.61)] : [x!, y!])));
      P([[wx, under(wx)], [R, under(R)], [R, wy0], [wx, wy0]]);
      P([[F, wy1], [R, wy1], [R, T - 0.22], [R - 0.07, T - 0.07], [R - 0.22, T], [F + 0.03, T], [F, T - 0.03]]);
      const fr = (x0: number, x1: number, y0: number, y1: number) => t.sideBox("seam", s, x0, x1, y0, y1, a - 0.006, b + 0.008);
      fr(wx - 0.02, R + 0.004, wy1 - 0.004, wy1 + 0.02); fr(wx - 0.02, R + 0.004, wy0 - 0.02, wy0 + 0.004);
      fr(wx - 0.02, wx + 0.005, wy0 + 0.004, wy1 - 0.004); fr(R - 0.021, R + 0.004, wy0 + 0.004, wy1 - 0.004);
      // the stiffeners inside, the stays to the smokebox
      for (const x of [0.62, 1.2, 2.2]) t.sideBox("black", s, x, x + 0.04, x > 2 ? 2.55 : x > 1.1 ? 1.6 : under(x) + 0.01, T - 0.08, a - 0.05, a - 0.002);
      for (const [x, y] of [[1.75, 3.05], [2.4, 2.9]] as const) pipe(t, "fitting", [[x, y, s * (a - 0.02)], [x, y - 0.04, s * (Math.sqrt(0.64 - (y - 0.04 - BOILER.y) ** 2) - 0.01)]], 0.02, 5);
      pipe(t, "fitting", [[F + 0.08, T - 0.06, s * (a - 0.02)], [1.5, 3.12, s * 0.42]], 0.018, 5);
      // the shunter's post at the deck's corner
      pipe(t, v === "c1" ? "post" : "rail", [[0.5, DECK, s * 1.26], [0.5, 2.2, s * 1.26]], 0.024, 6);
      t.cylY(v === "c1" ? "post" : "rail", 0.5, s * 1.26, 2.19, 2.25, 0.036, 6);
    }
  });
  m.scope("feedwater heater", () => {
    // the big drum lying across the deck in brass straps, under the apron's lip
    const [x, y, r] = [0.73, 1.44, 0.215];
    t.cylZ("door", x, y, -0.86, 0.86, r, 18);
    for (const s of [-1, 1]) {
      const zz = (p: number, q: number): [number, number] => (s > 0 ? [p, q] : [-q, -p]);
      t.cylZ("brass", x, y, ...zz(0.62, 0.69), r + 0.008, 18);
      t.cylZ("black", x, y, ...zz(0.86, 0.9), r - 0.035, 18);
      t.box("black", x - 0.12, x + 0.12, DECK - 0.01, y - 0.17, ...zz(0.3, 0.42));
    }
    t.box("fitting", 0.64, 1.1, y + r + 0.012, y + r + 0.04, -0.9, 0.9);
  });
  m.scope("front lamps", () => {
    // the marker lamps either side of the drum, clear by day
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 0.62, 0.72, DECK, 1.42, 1.04, 1.1);
      turned(t, "black", [[0.52, 0.08], [0.74, 0.08]], s * 1.07, 1.48, 10, [false, true]);
      disc(t, "markerLens", 0.516, s * 1.07, 1.48, 0.07, 10, 1);
    }
    // the two steps up the apron
    for (const s of [-1, 1]) for (const [x, y] of [[1.12, 1.42], [1.36, 1.8]] as const) t.sideBox("fitting", s, x - 0.13, x + 0.08, y - 0.015, y + 0.015, 0.98, 1.24);
  });
  m.scope("front beam", () => {
    const o: Array<[number, number]> = [[-1.36, 1.13], [-1.36, 0.9], [-1.12, 0.84], [-0.86, 0.72], [-0.6, 0.67], [0.6, 0.67], [0.86, 0.72], [1.12, 0.84], [1.36, 0.9], [1.36, 1.13]];
    m.slab("beam", o.map(([z, y]): Vec3 => [t.X(0.31), y, z]), [-0.09, 0, 0]);
    for (const s of [-1, 1]) {
      t.sideBox("frame", s, 0.4, 1.7, 0.78, 1.12, 0.46, 0.56);
      for (const x of [0.42, 0.64]) t.sideBox("fitting", s, x, x + 0.03, 0.36, 1.12, 1.24, 1.27);
      for (const y of [0.36, 0.68]) t.sideBox("fitting", s, 0.38, 0.72, y, y + 0.03, 1.14, 1.38);
    }
  });
  endRail(t, 0.2, 1.4, 1.26, 1.05);
  coupler(t, 1, 0, 0.31);
}

/** The pumps, reservoirs, pipes and ash-pan gear under the board. */
function below(t: Steam): void {
  const m = t.m;
  const drum = (mt: string, x: number, z: number, y0: number, y1: number, r: number, rings: readonly number[], n = 12): void => {
    t.cylY(mt, x, z, y0, y1, r, n);
    m.scope("bottom", () => m.cap(mt, ngon(n, r, 0, t.X(x), z), y0, false));
    for (const y of rings) t.cylY("brass", x, z, y, y + 0.025, r + 0.008, n, false);
  };
  m.scope("feedwater pump", () => {
    // on the right, standing up through the gap in the board
    drum("fitting", 7.85, 1.18, 1.72, 2.36, 0.16, [1.76, 2.28]);
    drum("fitting", 7.85, 1.18, 1.42, 1.72, 0.07, []);
    drum("fitting", 7.85, 1.18, 0.9, 1.42, 0.175, [0.96, 1.32]);
    t.cylY("fitting", 8.12, 1.18, 1.0, 1.55, 0.1, 8);
    pipe(t, "pipe", [[8.12, 1.5, 1.18], [8.3, 1.72, 1.15], [9.2, 1.78, 1.12]], 0.055, 6);
    pipe(t, "copper", [[7.85, 2.36, 1.12], [7.95, 2.52, 1.0], [8.4, 2.62, 0.84]], 0.022, 5);
  });
  m.scope("air compressor", () => {
    drum("fitting", 7.8, -1.18, 1.62, 2.1, 0.19, [1.68, 2.0]);
    drum("black", 7.8, -1.18, 1.46, 1.62, 0.08, []);
    drum("fitting", 7.8, -1.18, 0.94, 1.46, 0.2, [1.02, 1.2, 1.38]);
    drum("fitting", 8.14, -1.16, 1.0, 1.7, 0.11, []);
    pipe(t, "copper", [[7.6, 1.66, -1.3], [7.5, 1.4, -1.32], [7.62, 1.3, -1.33], [7.64, 1.0, -1.33]], 0.018, 5);
    pipe(t, "copper", [[7.9, 1.05, -1.36], [7.92, 1.42, -1.36], [8.12, 1.5, -1.28]], 0.018, 5);
  });
  for (const s of [-1, 1]) {
    m.scope("air reservoirs", () => {
      turned(t, "paint", [[5.98, 0.12], [6.03, 0.225], [7.3, 0.225], [7.35, 0.12]], s * 1.1, 1.72, 14);
      for (const x of [6.2, 7.1]) turned(t, "seam", [[x, 0.232], [x + 0.03, 0.232]], s * 1.1, 1.72, 14, [false, false]);
    });
    m.scope("cooler pipes", () => {
      const z = s * 1.33;
      for (const y of [1.93, 1.85]) pipe(t, "rail", [[2.75, y, z], [7.25, y, z]], 0.021, 5);
      pipe(t, "rail", [[2.75, 1.93, z], [2.71, 1.89, z], [2.75, 1.85, z]], 0.021, 5);
      for (const x of [2.95, 4.7, 6.5]) t.sideBox("fitting", s, x, x + 0.03, 1.83, C57_RB - 0.05, 1.3, 1.36);
    });
    m.scope("firebox fittings", () => {
      t.box("black", 8.4, 8.5, 1.0, 1.95, Math.min(s * 0.92, s * 1.1), Math.max(s * 0.92, s * 1.1));
      t.sideBox("fitting", s, 9.75, 10.1, 1.55, 1.9, 1.0, 1.26);
      t.cylY("fitting", 9.45, s * 1.12, 1.3, 1.95, 0.09, 8);
      turned(t, "fitting", [[10.35, 0.07], [10.4, 0.11], [10.75, 0.11], [10.8, 0.07]], s * 1.18, 1.5, 8);
      pipe(t, "pipe", [[10.78, 1.5, s * 1.18], [11.2, 1.45, s * 1.2], [11.7, 1.15, s * 1.18], [11.95, 0.72, s * 1.14], [12.4, 0.62, s * 1.1]], 0.045, 5);
      pipe(t, "copper", [[9.45, 1.4, s * 1.12], [9.5, 1.15, s * 1.12], [9.95, 1.1, s * 1.12]], 0.022, 5);
      pipe(t, "pipe", [[8.5, 1.92, s * 1.22], [CAB.x0, 1.86, s * 1.22]], 0.03, 5);
    });
  }
}

/** The cab's frames, plates, the panes ahead, the roof carried back over the footplate, steps and rails. */
function cab(t: Steam, v: C57Variant): void {
  const m = t.m;
  const { x0, x1, windows, foot } = CAB;
  const z = CAB_HALF[0]![0];
  const [y0, y1] = WINDOW_Y;
  m.scope("window frames", () => {
    for (const s of [-1, 1]) {
      t.sideBox("fitting", s, windows[0]![0] - 0.045, windows[1]![1] + 0.045, y0 - 0.045, y1 + 0.045, z - 0.01, z + 0.01);
      for (const [p, q] of windows) sideField(t, "glass", s, [[p, y0], [q, y0], [q, y1], [p, y1]], z + 0.016);
      // the hood over them
      t.sideBox("fitting", s, windows[0]![0] - 0.1, windows[1]![1] + 0.1, y1 + 0.06, y1 + 0.085, z - 0.01, z + 0.13);
      // ahead: the big round wiper pane beside the boiler, the small one above
      turned(t, "rail", [[x0 - 0.035, 0.18], [x0 + 0.01, 0.18]], s * 1.13, 2.92, 14, [false, false]);
      annulus(t, "rail", x0 - 0.035, s * 1.13, 2.92, 0.18, 0.155, 14, 1);
      disc(t, "glass", x0 - 0.025, s * 1.13, 2.92, 0.156, 14, 1);
      turned(t, "fitting", [[x0 - 0.035, 0.16], [x0 + 0.01, 0.16]], s * 0.72, 3.42, 12, [false, false]);
      annulus(t, "fitting", x0 - 0.035, s * 0.72, 3.42, 0.16, 0.13, 12, 1);
      disc(t, "glass", x0 - 0.025, s * 0.72, 3.42, 0.131, 12, 1);
      t.sideBox("fitting", s, x0 - 0.18, x0 + 0.01, 3.16, 3.185, 0.98, 1.38);
    }
  });
  m.scope("cab plates", () => {
    for (const s of [-1, 1]) {
      flankPlate(t, s, 12.2, 2.33, z, C57_NUMBERS[v], 0.115);
      t.sideBox("brass", s, 12.06, 12.34, 1.98, 2.12, z - 0.004, z + 0.012);
      t.sideBox("lining", s, x0, x1, foot + 0.003, foot + 0.068, z - 0.004, z + 0.012);
    }
  });
  m.scope("cab back", () => {
    const o: Pt[] = mirrored([[1.2, 1.98], [1.2, 3.2], [1.05, 3.38], [0.75, 3.56], [0.4, 3.68]]);
    m.facets("dark", o.slice(1, -1).flatMap((p, i): Vec3[] => [o[0]!, p, o[i + 2]!].map(([a, b]): Vec3 => [t.X(x1 + 0.006), b, a])), [-1, 0, 0]);
    t.box("black", x1 - 0.3, C57_ENGINE - 0.03, 1.12, 1.2, -1.2, 1.2);
    t.box("black", x1 - 0.3, x1 - 0.02, 0.85, foot + 0.01, -0.9, 0.9);
    t.box("black", x1 - 0.05, C57_ENGINE - 0.008, 0.8, 1.0, -0.15, 0.15);
  });
  m.scope("cab roof", () => {
    t.box("roof", x0 + 0.3, x1 - 0.3, 3.84, 3.94, -0.42, 0.42);
    for (const s of [-1, 1]) t.sideBox("fitting", s, x0 - 0.05, x1 + 0.1, 3.265, 3.29, 1.37, 1.44);
    // the roof carried on over the footplate to the tender
    const arch = (d: number): Pt[] => mirrored([[1.41, 3.26 - d], [1.23, 3.5 - d], [0.9, 3.71 - d], [0.47, 3.85 - d], [0, 3.9 - d]]);
    m.sweep("roof", "x", arch(0.03), t.X(12.6), arch(0.02), t.X(C57_ENGINE - 0.01), true);
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      for (const x of [12.36, 12.66]) t.sideBox("fitting", s, x, x + 0.03, 0.55, foot, 1.26, 1.3);
      for (const y of [0.55, 0.86, 1.17, 1.48]) t.sideBox("fitting", s, 12.36, 12.69, y, y + 0.03, 1.2, 1.37);
      pipe(t, "rail", [[12.9, 3.1, s * 1.39], [12.92, 3.05, s * 1.4], [12.92, 1.6, s * 1.4], [12.86, 1.3, s * 1.38]], 0.02, 5);
    }
  });
}

const cabSpec = (drawn: boolean): NonNullable<LocoSpec["cab"]> => ({
  x0: CAB.x0, x1: CAB.x1, half: CAB_HALF, roofY: 3.47,
  windows: (drawn ? [] : CAB.windows).map(([x0, x1]) => ({ x0, x1, y0: WINDOW_Y[0], y1: WINDOW_Y[1] })),
});

/** The engine as drawn. */
export function c57Spec(v: C57Variant): LocoSpec {
  return {
    title: "JNR C57", palette: c57Palette(v), heads: [0, C57_ENGINE],
    beams: { front: false, rear: false },
    chimney: { x: CHIMNEY, top: 3.945, r: 0.29, base: 3.1 },
    volumes: [casing],
    frame: { x0: 1.5, x1: 12.6, top: 1.6 },
    cab: cabSpec(true),
    bogies: [{ x0: 0.62, x1: 3.68, y: 0.55 }, { x0: 10.5, x1: 11.6, y: 0.6 }],
    ownTruckFrames: true, drawOnTruckFrame: (t, b) => c57Truck(t, b),
    gear: c57Gear(),
    extras: (t) => { boiler(t, v); boilerFittings(t, v); front(t, v); below(t); cab(t, v); },
  };
}

/** The engine as the distant model's adapter (lodSteam.ts) reads it. */
export function c57Lod(v: C57Variant): LocoSpec {
  return {
    title: "JNR C57", palette: c57Palette(v), heads: [0, C57_ENGINE],
    beams: { front: false, rear: false },
    boiler: { x0: BOILER.x0 - 0.05, x1: CAB.x0, y: BOILER.y, r: BOILER.r - 0.02, smokebox: BOILER.sb - BOILER.x0 },
    chimney: { x: CHIMNEY, top: 3.945, r: 0.3 },
    domes: [{ x: (DOME_X[0] + DOME_X[1]) / 2, top: 3.9, r: 0.5, len: DOME_X[1] - DOME_X[0] }],
    runningBoard: { profile: [...C57_BOARD.slice(0, 3), [CAB.x0, C57_RB]], half: C57_HALF, valance: 0.05, valanceMat: "lining" },
    frame: { x0: 0.6, x1: 12.6, top: 1.6 },
    cab: cabSpec(false),
    deflectors: { outlines: [[[0.56, DECK], [1.03, DECK], [1.61, C57_RB], [2.5, C57_RB], [2.5, 3.11], [0.56, 3.11]]], z: C57_HALF },
    gear: { wheels: C57_WHEELS, engines: [C57_GEAR_ENGINE], cylinderZ: 1.05, reference: 3, wheelMaterial: "wheel" },
  };
}
