// The DRG class 01 Pacific (2'C1' h2) with its 2'2' T 32 tender (deSteam01Tender.ts), drawn on
// the steam kit (steamLoco.ts, steamGear.ts) as 01 118 of the Historische Eisenbahn Frankfurt
// runs: the original boiler, the large Wagner smoke deflectors with their tops bent in, the domed
// smokebox door with its handwheel, eight dogs and brass-figured number, the one-piece cylinder
// casings, red tyres and red-fluted rods with the full Heusinger gear hung from the red carrier
// under the running board, and the cab with its two hooded front windows.
// See docs/models/world-steam.md and docs/models/germany-trains.md.
//
// Measured on the DEWAG side drawing of 01 005 at 47.3 px/m from the axle ticks, and on 01 118
// from ahead, from above and from the side (assets/drg-01/SOURCES.md): smokebox 2.08 m and door
// 1.76 m across, handwheel 0.36 m, lamps 0.28 m, buffer beam 2.28 m by 0.41 m.
//
// Every length is in metres along the locomotive from its front buffer heads
// (the tender: from its own front buffer heads), y up from the rail top.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { bar, type RodName } from "./steamGear.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import type { WorldSteam } from "./steamWorld.ts";
import { DRG01_NUMBER, PALETTE, annulus, disc, drawGear, endNumber, innerDrawGear, pipe, roundLamp, sideNumber, sidePlate, turned, tyreBack } from "./deSteam01Parts.ts";
import { tender, tenderLod } from "./deSteam01Tender.ts";

export { DRG01_NUMBER };

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const DRG01_WORLD: { base: WorldSteam } = {
  base: { top: 4.65, coupler: "buffers", half: 1.5, title: "DRG 01", lead: 2, coupled: 3, trail: 1, leadD: 0.85, coupledD: 2.0, trailD: 1.25, boilerR: 1.0, deflectors: "wagner", domes: 3, palette: { paint: "#1d1e20", wheel: "#a51a1f", frame: "#a51a1f", smokebox: "#1c1d22" }, tender: { length: 8.92, axles: 4, d: 1.0 }, number: "01 118" },
};

// --- the engine (axles 1650 + 2200 + 1800 + 2300 + 2300 + 3800 from the buffers) ---

const LEAD = [1.65, 3.85];
const COUPLED = [5.65, 7.95, 10.25];
const TRAIL = 14.05;
/** The engine's rear head: 0.9 m behind the trailing axle, plus half the 150 mm gap to the tender. */
const END = 15.02;
const XC = END / 2;
/** Boiler centre (3,100 mm), radius over the lagging, the smokebox's radius; the running board's top. */
const BY = 3.1;
const BR = 1.0;
const SR = 1.04;
const RB = 2.19;
const SMOKEBOX = [1.45, 3.25] as const;
const FIREBOX = 10.71;
const CAB0 = 13.2;
const CAB1 = 14.95;
const N = 24;
/** The running board's stations: the platform behind the beam, the slope, the long level. */
const BOARD: Pt[] = [[0.66, 1.33], [0.85, 1.33], [2.02, RB], [CAB0 + 0.02, RB]];

/** The cab's right half section: the sides lean in above the window sill; the roof an arc. */
const EAVE = 3.62, EAVE_Z = 1.385, RIDGE = 4.16;
const ROOF_R = (EAVE_Z ** 2 + (RIDGE - EAVE) ** 2) / (2 * (RIDGE - EAVE));
const roofArc = (off: number, n: number): Pt[] => {
  const cy = RIDGE - ROOF_R, a = Math.asin(EAVE_Z / ROOF_R);
  return Array.from({ length: n + 1 }, (_, i): Pt => { const f = a * (1 - i / n); return [(ROOF_R + off) * Math.sin(f), cy + (ROOF_R + off) * Math.cos(f)]; });
};
const CAB_HALF: Pt[] = [[1.45, 1.66], [1.45, 2.72], ...roofArc(0, 6)];

/** The deflector plates' plane by height: upright, then bent in along two folds. */
const DEFL: ReadonlyArray<readonly [number, number]> = [[1.3, 1.455], [2.86, 1.455], [3.16, 1.425], [3.4, 1.35], [3.62, 1.235]];
const deflZ = (y: number): number => {
  for (let i = 1; i < DEFL.length; i++) {
    const [ya, za] = DEFL[i - 1]!, [yb, zb] = DEFL[i]!;
    if (y <= yb + 1e-9) return za + ((y - ya) / (yb - ya)) * (zb - za);
  }
  return DEFL[DEFL.length - 1]![1];
};
/** The plates' front edge by height (rounded at the top corner), their lower edge along the sloping board, their rear end. */
const deflFront = (y: number): number => (y < 1.42 ? 0.62 + 0.1 * (1 - Math.sqrt(1 - ((1.42 - y) / 0.12) ** 2)) : y < 3.27 ? 0.62 : 0.62 + 0.35 * (1 - Math.sqrt(Math.max(0, 1 - ((y - 3.27) / 0.35) ** 2))));
const deflRear = (y: number): number => (y <= 1.33 ? 0.85 : y < RB ? 0.85 + ((y - 1.33) / (RB - 1.33)) * 1.17 : 4.33);

function deflectors(t: Steam): void {
  const m = t.m;
  m.scope("smoke deflectors", () => {
    const ys = [1.3, 1.33, 1.42, RB, 2.86, 3.16, 3.27, 3.4, 3.47, 3.54, 3.59, 3.62];
    for (const s of [-1, 1]) {
      const P = (x: number, y: number, k: number): Vec3 => [t.X(x), y, s * (deflZ(y) - k)];
      for (let i = 0; i + 1 < ys.length; i++) {
        const [a, b] = [ys[i]!, ys[i + 1]!];
        // above the board the plate runs back at full length
        const ra = a >= RB - 1e-9 ? 4.33 : deflRear(a), rb = i + 1 <= 3 ? deflRear(b - 1e-6) : 4.33;
        const outer = [P(deflFront(a), a, 0), P(ra, a, 0), P(rb, b, 0), P(deflFront(b), b, 0)];
        const inner = [P(deflFront(a), a, 0.025), P(ra, a, 0.025), P(rb, b, 0.025), P(deflFront(b), b, 0.025)];
        const tri = (q: Vec3[], n: Vec3, mat = "sheet") => m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
        tri(outer, [0, 0, s]);
        tri(inner, [0, 0, -s], "black");
        tri([outer[0]!, outer[3]!, inner[3]!, inner[0]!], [1, 0, 0], "edge");
        tri([outer[1]!, outer[2]!, inner[2]!, inner[1]!], [-1, 0, 0]);
        if (i === 0) tri([outer[0]!, outer[1]!, inner[1]!, inner[0]!], [0, -1, 0]);
        if (i === ys.length - 2) tri([outer[3]!, outer[2]!, inner[2]!, inner[3]!], [0, 1, 0], "edge");
      }
      // the lower edge of the long part, along the running board
      m.facets("sheet", [P(2.02, RB, 0), P(4.33, RB, 0), P(4.33, RB, 0.025), P(2.02, RB, 0), P(4.33, RB, 0.025), P(2.02, RB, 0.025)], [0, -1, 0]);
      // the riveted joints, following the folds, and the flange along the board
      const strip = (x: number, h: number, y0: number, y1: number, k: number, d: number, mat: string) => {
        const st = [y0, ...ys.filter((y) => y > y0 + 0.01 && y < y1 - 0.01 && DEFL.some(([f]) => Math.abs(f - y) < 1e-6)), y1];
        for (let i = 0; i + 1 < st.length; i++) {
          // its face alone, and for an angle inside also the web facing ahead
          const [a, b, c, e] = [P(x - h, st[i]!, k + d), P(x + h, st[i]!, k + d), P(x + h, st[i + 1]!, k + d), P(x - h, st[i + 1]!, k + d)];
          m.facets(mat, [a, b, c, a, c, e], [0, 0, k > 0 ? -s : s]);
          if (k > 0) { const [u, v] = [P(x - h, st[i]!, k), P(x - h, st[i + 1]!, k)]; m.facets(mat, [a, e, v, a, v, u], [1, 0, 0]); }
        }
      };
      for (const x of [1.52, 3.02]) strip(x, 0.03, RB + 0.09, 3.6, -0.006, 0, "seam");
      strip(2.93, 1.4, RB + 0.02, RB + 0.09, -0.009, 0, "seam");
      // inside: the stiffening angles, seen from ahead
      for (const x of [1.52, 3.0]) strip(x, 0.02, RB + 0.02, 3.56, 0.02, 0.06, "seam");
      for (const y of [2.55, 3.16]) m.slab("seam", [P(0.75, y, 0.06), P(4.2, y, 0.06), P(4.2, y + 0.03, 0.06), P(0.75, y + 0.03, 0.06)], [0, 0, s * 0.04]);
      // the stays from the smokebox
      for (const [x, y, z] of [[1.6, 3.5, 0.93], [3.0, 3.5, 0.9]] as const) pipe(t, "rail", [[x, y + 0.06, s * z], [x, y, s * (deflZ(y) - 0.02)]], 0.016, 5);
      m.slab("seam", [[t.X(1.42), 2.3, s * 0.62], [t.X(1.42), 2.35, s * 0.62], [t.X(1.05), 2.33, s * 1.43], [t.X(1.05), 2.28, s * 1.43]], [-0.012, 0, 0]);
    }
  });
}

function smokebox(t: Steam): void {
  const m = t.m;
  const X0 = SMOKEBOX[0];
  m.scope("smokebox", () => {
    turned(t, "smokebox", [[X0, SR - 0.02], [X0 + 0.02, SR], [SMOKEBOX[1], SR], [SMOKEBOX[1], BR - 0.01]], 0, BY, N, [false, false]);
    annulus(t, "smokebox", X0, 0, BY, SR - 0.02, 0.85, N, 1);
  });
  m.scope("smokebox door", () => {
    // the pressed door: a rounded rim standing off its seat, then a dome reaching 14 cm ahead
    turned(t, "door", [[X0 - 0.13, 0.22], [X0 - 0.112, 0.45], [X0 - 0.078, 0.68], [X0 - 0.045, 0.82], [X0 - 0.02, 0.872], [X0, 0.885]], 0, BY, N, [true, false]);
    // the locking handwheel on its spindle: five spokes
    const hx = X0 - 0.21;
    turned(t, "edge", [[hx - 0.03, 0.03], [hx + 0.01, 0.05], [X0 - 0.12, 0.035]], 0, BY, 8, [true, false]);
    m.tube("edge", "x", 0, BY, 0.185, 0.158, t.X(hx + 0.012), t.X(hx - 0.012), 12);
    for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + (k * Math.PI * 2) / 5; pipe(t, "edge", [[hx, BY + 0.04 * Math.sin(a), 0.04 * Math.cos(a)], [hx, BY + 0.165 * Math.sin(a), 0.165 * Math.cos(a)]], 0.012, 4); }
    // eight dogs round the rim, their screws slantwise
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, u: Pt = [Math.cos(a), Math.sin(a)], v: Pt = [-u[1], u[0]];
      const at = (r: number, w: number, x: number): Vec3 => [t.X(x), BY + u[1] * r + v[1] * w, u[0] * r + v[0] * w];
      m.slab("door", [at(0.8, -0.03, X0 - 0.09), at(0.97, -0.03, X0 - 0.075), at(0.97, 0.03, X0 - 0.075), at(0.8, 0.03, X0 - 0.09)], [-0.06, 0, 0]);
      m.rod("edge", at(0.88, -0.09, X0 - 0.115), at(0.9, 0.09, X0 - 0.105), 0.022, 4);
    }
    // the two hinge straps, tapering in from the engine's left
    for (const y of [BY + 0.36, BY - 0.36]) m.slab("seam", [[t.X(X0 - 0.07), y - 0.045, -0.93], [t.X(X0 - 0.07), y + 0.045, -0.93], [t.X(X0 - 0.12), y + 0.03, -0.62], [t.X(X0 - 0.12), y - 0.03, -0.62]], [-0.06, 0, 0]);
    pipe(t, "edge", [[X0 - 0.04, BY - 0.42, -0.97], [X0 - 0.04, BY + 0.42, -0.97]], 0.02, 5);
    // the grab rails either side of the wheel
    for (const s of [-1, 1]) pipe(t, "rail", [[X0 - 0.09, BY, s * 0.27], [X0 - 0.17, BY, s * 0.29], [X0 - 0.17, BY, s * 0.6], [X0 - 0.07, BY, s * 0.62]], 0.014, 5);
    pipe(t, "edge", [[X0 - 0.1, BY - 0.1, 0.78], [X0 - 0.1, BY - 0.28, 0.74]], 0.012, 4);
    // the overhead-line warning under the number
    t.box("lampRim", X0 - 0.142, X0 - 0.09, BY - 0.68, BY - 0.53, -0.04, 0.04);
    m.facets("red", [[t.X(X0 - 0.145), BY - 0.55, -0.015], [t.X(X0 - 0.145), BY - 0.61, 0.015], [t.X(X0 - 0.145), BY - 0.6, -0.012], [t.X(X0 - 0.145), BY - 0.6, 0.015], [t.X(X0 - 0.145), BY - 0.66, 0.005], [t.X(X0 - 0.145), BY - 0.61, -0.015]], [1, 0, 0]);
    // the lamp's cable
    pipe(t, "edge", [[X0 - 0.14, BY + 0.5, -0.13], [X0 - 0.15, BY + 0.24, -0.24], [X0 - 0.15, BY + 0.2, -0.36], [X0 - 0.1, BY + 0.34, -0.52]], 0.011, 4);
  });
  endNumber(t, 1, X0 - 0.17, BY - 0.44, 0.13, 0.06);
  m.scope("top lamp", () => roundLamp(t, 1, X0 - 0.31, BY + 0.58, 0, BY + 0.36, 0.2));
  m.scope("feed-water heater", () => {
    // the surface heater lies across the smokebox ahead of the chimney, let into a raised saddle
    const x = 1.96, y = 3.76;
    t.cylZ("smokebox", x, y, -0.88, 0.88, 0.25, 14);
    for (const s of [-1, 1]) {
      t.cylZ("seam", x, y, s * 0.88, s * 0.92, 0.275, 14);
      t.cylZ("black", x, y, s * 0.92, s * 0.95, 0.17, 8);
    }
    // the thick pipe from it down past the smokebox front on the right, the thin ones on the left
    pipe(t, "black", [[1.72, 3.9, 0.62], [1.6, 3.72, 0.9], [1.58, 3.35, 1.09], [1.62, 2.75, 1.1], [1.9, 2.35, 0.98]], 0.055, 8);
    pipe(t, "black", [[2.2, 3.62, -0.98], [2.24, 3.1, -1.1], [2.3, 2.7, -1.12]], 0.04, 6);
    // the pressure-water filter's brass pot
    t.cylY("brass", 2.35, 1.02, 3.42, 3.66, 0.055, 10);
  });
  m.scope("chimney", () => {
    m.emit("smoke", [t.X(2.8), 4.55, 0], 0.29);
    const st: Pt[] = [[3.98, 0.47], [4.13, 0.43], [4.2, 0.33], [4.29, 0.305], [4.55, 0.33]];
    const ring = (r: number): Ring => ngon(16, r, 0, t.X(2.8), 0);
    for (let i = 0; i + 1 < st.length; i++) m.loft("smokebox", ring(st[i]![1]), st[i]![0], ring(st[i + 1]![1]), st[i + 1]![0], false);
    m.loft("smokebox", ring(0.325), 4.31, ring(0.325), 4.335, true);
    // the open mouth: a rim and the dark inside
    const [a, b] = [ring(0.33), ring(0.285)];
    for (let k = 0; k < 16; k++) {
      const j = (k + 1) % 16;
      const P = (p: readonly number[], y: number): Vec3 => [p[0]!, y, p[1]!];
      m.facets("seam", [P(a[k]!, 4.55), P(a[j]!, 4.55), P(b[j]!, 4.55), P(a[k]!, 4.55), P(b[j]!, 4.55), P(b[k]!, 4.55)], [0, 1, 0]);
      const mid: Vec3 = [t.X(2.8) - (b[k]![0] + b[j]![0]) / 2, 0, -(b[k]![1] + b[j]![1]) / 2];
      m.facets("dark", [P(b[k]!, 4.55), P(b[j]!, 4.55), P(b[j]!, 4.42), P(b[k]!, 4.55), P(b[j]!, 4.42), P(b[k]!, 4.42)], mid);
    }
    m.cap("dark", b, 4.42);
  });
  m.scope("pumps", () => {
    // behind the plates, low beside the smokebox: the finned air pump on the right, the feed pump on the left
    turnedY(t, "black", 2.5, 1.16, [[RB, 0.13], [2.86, 0.13], [2.92, 0.06]], 10);
    for (let k = 0; k < 4; k++) t.cylY("seam", 2.5, 1.16, 2.3 + k * 0.12, 2.34 + k * 0.12, 0.19, 8);
    t.box("black", 2.35, 2.65, RB, 2.86, -1.3, -1.02);
    turnedY(t, "seam", 2.5, -1.16, [[2.86, 0.12], [3.05, 0.12], [3.1, 0.05]], 10);
    for (const y of [2.32, 2.55, 2.75]) t.box("seam", 2.33, 2.36, y, y + 0.1, -1.26, -1.06);
  });
}

/** A body turned about the vertical at (x, z) through [y, radius], closed at the top. */
function turnedY(t: Steam, material: string, x: number, z: number, st: readonly Pt[], n: number): void {
  const ring = (r: number): Ring => ngon(n, r, 0, t.X(x), z);
  for (let i = 0; i + 1 < st.length; i++) t.m.loft(material, ring(st[i]![1]), st[i]![0], ring(st[i + 1]![1]), st[i + 1]![0], i + 2 === st.length);
}

/** A rounded cover on the boiler's flank at x and angle `a` over the horizontal, half length rx along the boiler, ry round it. */
function boss(t: Steam, material: string, s: number, x: number, a: number, rx: number, ry: number, h: number): void {
  const n: Pt = [Math.cos(a), Math.sin(a)];
  const P = (k: number, i: number, off: number): Vec3 => {
    const f = (i / 8) * Math.PI * 2;
    const [u, v] = [rx * k * Math.cos(f), ry * k * Math.sin(f)];
    return [t.X(x) + u, BY + n[1] * (BR + off) + n[0] * v, s * (n[0] * (BR + off) - n[1] * v)];
  };
  const layers: Array<[number, number]> = [[1, -0.02], [0.6, h]];
  for (let l = 0; l + 1 < layers.length; l++) for (let i = 0; i < 8; i++) {
    const [[ka, oa], [kb, ob]] = [layers[l]!, layers[l + 1]!];
    const f = ((i + 0.5) / 8) * Math.PI * 2;
    const [c, d] = [Math.cos(f), Math.sin(f)];
    t.m.facets(material, [P(ka, i, oa), P(ka, i + 1, oa), P(kb, i + 1, ob), P(ka, i, oa), P(kb, i + 1, ob), P(kb, i, ob)], [c + 0.001, n[0] * d + n[1] * 0.6, s * (-n[1] * d + n[0] * 0.6)]);
  }
  const top: Vec3[] = [];
  for (let i = 1; i < 7; i++) top.push(P(0.6, 0, h), P(0.6, i, h), P(0.6, i + 1, h));
  t.m.facets(material, top, [0, n[1], s * n[0]]);
}

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => {
    turned(t, "paint", [[SMOKEBOX[1], BR], [CAB0, BR]], 0, BY, N, [false, false]);
    // the firebox: its sides drop straight from the round top, below the running board to the grate
    const top: Pt[] = Array.from({ length: 9 }, (_, i): Pt => { const a = (i / 8) * (Math.PI / 2); return [(BR + 0.02) * Math.cos(a), BY + (BR + 0.02) * Math.sin(a)]; });
    t.section("paint", FIREBOX, CAB0, mirrored([[0.98, RB - 0.1], ...top]));
    t.section("black", FIREBOX + 0.6, CAB0 + 0.1, mirrored([[0.72, 1.42], [0.96, 1.72], [0.96, RB]]));
    for (const s of [-1, 1]) {
      // the oval washout cover with its light ring under the running board
      const ring = (k: number): Pt[] => ngon(12, 1, 0, 0, 0).map(([a, b]): Pt => [11.95 + a * 0.055 * k, 1.9 + b * 0.085 * k]);
      sidePlate(t, "lampRim", s, ring(1), 0.952, 0.968);
      sidePlate(t, "black", s, ring(0.72), 0.955, 0.974);
    }
  });
  m.scope("boiler bands", () => {
    // round all but the hidden lowest quarter
    const a = ngon(N, 1, Math.PI / N, 0, 0).filter(([, y]) => y > -0.75).sort((p, q) => Math.atan2(p[0], p[1]) - Math.atan2(q[0], q[1]));
    for (const [x, r] of [[5.29, 1.009], [6.63, 1.009], [7.97, 1.009], [9.38, 1.009], [FIREBOX, 1.034], [12.45, 1.034]] as const) {
      const P = (k: number, e: number): Vec3 => [t.X(x + e * 0.025), BY + r * a[k]![1], r * a[k]![0]];
      for (let k = 0; k + 1 < a.length; k++) m.facets("seam", [P(k, -1), P(k + 1, -1), P(k + 1, 1), P(k, -1), P(k + 1, 1), P(k, 1)], [0, a[k]![1] + a[k + 1]![1], a[k]![0] + a[k + 1]![0]]);
    }
  });
  m.scope("domes", () => {
    // the feed dome and the steam dome: broad low covers, flared at the foot, a flat lid on top
    for (const [x, len] of [[5.96, 0.53], [8.67, 0.53]] as const) {
      const ring = (k: number, l: number): Ring => ngon(16, 1, 0, 0, 0).map(([a, b]): [number, number] => {
        // a rounded oblong, not an ellipse
        const c = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8;
        return [t.X(x) + c(a) * len * l, c(b) * 0.5 * k];
      });
      const st: Array<[number, number, number]> = [[3.9, 1.12, 1.08], [4.06, 1.0, 1.0], [4.2, 0.93, 0.95], [4.285, 0.72, 0.8]];
      for (let i = 0; i + 1 < st.length; i++) m.loft("paint", ring(st[i]![1], st[i]![2]), st[i]![0], ring(st[i + 1]![1], st[i + 1]![2]), st[i + 1]![0], i + 2 === st.length);
      m.loft("seam", ring(0.45, 0.52), 4.28, ring(0.45, 0.52), 4.305, true);
      pipe(t, "edge", [[x - 0.07, 4.3, 0], [x - 0.07, 4.36, 0], [x + 0.07, 4.36, 0], [x + 0.07, 4.3, 0]], 0.01, 4);
    }
  });
  m.scope("sand dome", () => {
    // a saddle over the boiler, a metre long on top and narrowing down its flanks to the sanders
    const st = [[26, 0.02, 0.17], [30, 0.12, 0.2], [44, 0.17, 0.36], [62, 0.19, 0.47], [78, 0.2, 0.5], [90, 0.2, 0.5]] as const;
    const P = (i: number, e: number, k: number, s: number): Vec3 => {
      const [d, h, l] = st[i]!, a = (d * Math.PI) / 180;
      const r = BR + (k ? h : -0.03);
      return [t.X(7.27) + e * l * (k ? 0.9 : 1.06), BY + r * Math.sin(a), s * r * Math.cos(a)];
    };
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < st.length; i++) {
        const a = ((st[i]![0] + st[i + 1]![0]) / 2) * (Math.PI / 180);
        m.facets("paint", [P(i, -1, 1, s), P(i, 1, 1, s), P(i + 1, 1, 1, s), P(i, -1, 1, s), P(i + 1, 1, 1, s), P(i + 1, -1, 1, s)], [0, Math.sin(a), s * Math.cos(a)]);
        for (const e of [-1, 1]) m.facets("paint", [P(i, e, 0, s), P(i + 1, e, 0, s), P(i + 1, e, 1, s), P(i, e, 0, s), P(i + 1, e, 1, s), P(i, e, 1, s)], [e, 0.1, 0]);
      }
      m.facets("paint", [P(0, -1, 0, s), P(0, 1, 0, s), P(0, 1, 1, s), P(0, -1, 0, s), P(0, 1, 1, s), P(0, -1, 1, s)], [0, -1, s * 0.5]);
      // the sander's valve, and its three pipes spreading down the boiler to the drivers
      t.sideBox("black", s, 7.12, 7.42, 3.5, 3.62, 0.94, 1.08);
      for (const [x, k] of [[5.0, 1], [7.27, 0], [9.0, 1]] as const) {
        const pts: Array<[number, number, number]> = [[7.27 + Math.sign(x - 7.27) * 0.08, 3.5, s * 1.01]];
        for (const f of [0.3, 0.6, 1]) { const y = 3.5 - (3.5 - RB) * f, z = Math.max(1.03, Math.sqrt(Math.max(0, 1.04 ** 2 - (y - BY) ** 2))); pts.push([7.27 + (x - 7.27) * (k ? 0.06 + 0.94 * f : 0), y, s * z]); }
        pipe(t, "seam", pts, 0.022, 3);
      }
    }
    t.cylY("seam", 7.27, 0, 4.28, 4.32, 0.27, 16);
  });
  m.scope("boiler fittings", () => {
    for (const s of [-1, 1]) {
      // the four washout covers on the firebox shoulder, one low on its flank, the feed valve's cover by the first dome
      for (const x of [10.95, 11.45, 11.82, 12.18]) boss(t, "paint", s, x, 0.66, 0.1, 0.17, 0.075);
      boss(t, "paint", s, 11.25, 0.14, 0.075, 0.12, 0.06);
      boss(t, "paint", s, 5.87, 0.48, 0.12, 0.16, 0.06);
      // the handrail, the pipe over it and the thin line below
      const rail = (material: string, x0: number, y: number, off: number, r: number) => {
        const z = Math.sqrt(Math.max(0, (BR + off) ** 2 - (y - BY) ** 2));
        pipe(t, material, [[x0, y, s * z], [13.18, y, s * z]], r, 5);
        if (r === 0.019) for (let i = 0; i < 4; i++) t.sideBox("seam", s, x0 + 0.5 + i * 2.4, x0 + 0.55 + i * 2.4, y - 0.03, y + 0.02, z - off - 0.02, z);
      };
      rail("rail", 4.36, 3.29, 0.075, 0.019);
      rail("seam", 6.1, 3.42, 0.06, 0.026);
      rail("seam", 4.36, 2.98, 0.035, 0.013);
      // the half-round cover on the running board
      sidePlate(t, "paint", s, [[5.86, RB], [6.36, RB], [6.28, 2.42], [6.2, 2.5], [6.02, 2.5], [5.94, 2.42]], 1.12, 1.33);
      // the grab rail along the board
      pipe(t, "rail", [[5.4, RB + 0.06, s * 1.36], [9.9, RB + 0.06, s * 1.36]], 0.014, 4);
    }
    // the feed pipe's elbow and valve beside the first dome
    pipe(t, "black", [[5.7, 3.98, 0.6], [5.5, 3.92, 0.78], [5.45, 3.62, 0.93]], 0.05, 6);
    t.box("black", 5.6, 5.82, 3.86, 4.06, 0.55, 0.78);
    turned(t, "rail", [[5.52, 0.07], [5.55, 0.07]], 0.7, 4.0, 10);
    // the turbo-generator on the left shoulder of the smokebox
    turned(t, "black", [[3.35, 0.1], [3.4, 0.15], [3.75, 0.15], [3.8, 0.09]], -0.62, 4.08, 12);
    t.box("black", 3.4, 3.75, 3.82, 4.0, -0.75, -0.5);
    pipe(t, "black", [[3.3, 4.06, -0.62], [2.9, 3.95, -0.76], [2.6, 3.72, -0.95]], 0.03, 5);
    // the two safety valves, the whistle and the steam turret ahead of the cab
    for (const s of [-1, 1]) turnedY(t, "black", 10.35, s * 0.16, [[4.05, 0.09], [4.24, 0.085], [4.25, 0.055], [4.31, 0.05]], 10);
    turnedY(t, "brass", 11.0, 0.3, [[4.02, 0.03], [4.18, 0.03], [4.19, 0.045], [4.27, 0.045]], 8);
    pipe(t, "black", [[11.0, 4.12, 0.12], [12.9, 4.14, 0.12]], 0.035, 6);
    // the footboard grid over the firebox
    for (const z of [-0.45, 0, 0.45]) t.box("seam", 12.35, 13.05, 4.22, 4.245, z - 0.02, z + 0.02);
    for (const x of [12.35, 13.0]) { t.box("seam", x, x + 0.05, 4.24, 4.26, -0.54, 0.54); for (const z of [-0.45, 0.45]) t.box("seam", x, x + 0.04, 3.95, 4.24, z - 0.02, z + 0.02); }
    // the reversing rod along the right side, from the cab to its bell crank over the link
    pipe(t, "rail", [[13.18, 2.62, 1.2], [6.9, 2.66, 1.2]], 0.033, 6);
    t.box("black", 10.3, 10.62, 2.52, 2.74, 0.98, 1.27);
    t.box("black", 12.45, 12.8, 2.55, 2.69, 1.0, 1.26);
    t.box("black", 6.82, 7.0, 2.54, 2.76, 0.98, 1.26);
    pipe(t, "black", [[6.9, 2.66, 1.22], [6.72, RB, 1.22]], 0.03, 5);
  });
}

function boards(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (let i = 0; i + 1 < BOARD.length; i++) {
      const [xa, ya] = BOARD[i]!, [xb, yb] = BOARD[i + 1]!;
      const q = (lo: number, hi: number): Ring => [[t.X(xa), ya + lo], [t.X(xb), yb + lo], [t.X(xb), yb + hi], [t.X(xa), ya + hi]];
      m.sweep("black", "z", q(-0.015, 0), -1.43, q(-0.015, 0), 1.43);
      // the red edge: an angle, its web hanging down
      for (const s of [-1, 1]) {
        const [a, b] = s > 0 ? [1.4, 1.427] : [-1.427, -1.4];
        m.sweep("red", "z", q(-0.105, -0.013), a, q(-0.105, -0.013), b);
      }
    }
    t.box("red", 0.64, 0.7, 1.255, 1.308, -1.425, 1.425);
  });
  m.scope("front apron", () => {
    // the raised box below the smokebox: its sloping face, the broad step and the two small ones
    const q: Ring = ([[0.98, 1.35], [1.1, 1.66], [1.34, 2.16], [2.4, 2.24], [2.4, 1.35]] as Pt[]).map(([x, y]) => [t.X(x), y]);
    m.sweep("sheet", "z", q, -0.53, q, 0.53);
    t.box("seam", 0.88, 1.14, 1.66, 1.7, -0.6, 0.6);
    for (const s of [-1, 1]) t.sideBox("seam", s, 1.08, 1.32, 2.02, 2.05, 0.36, 0.6);
    t.cylX("black", 1.18, 1.36, 0, 2.03, 0.05, 8);
    // the smokebox saddle
    t.box("black", 1.6, 3.15, 1.6, 2.3, -0.62, 0.62);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      roundLamp(t, 1, 0.68, 1.6, s * 0.875, 1.31);
      // the hoop behind it
      const arcPts: Array<[number, number, number]> = [[0.86, 1.33, s * 0.875 - 0.18]];
      for (let k = 0; k <= 5; k++) arcPts.push([0.88, 1.92 + 0.18 * Math.sin((k * Math.PI) / 5), s * 0.875 - 0.18 * Math.cos((k * Math.PI) / 5)]);
      arcPts.push([0.86, 1.33, s * 0.875 + 0.18]);
      pipe(t, "edge", arcPts, 0.013, 4);
    }
  });
  m.scope("front steps", () => {
    for (const s of [-1, 1]) {
      t.sideBox("red", s, 0.78, 0.82, 0.43, 1.2, 1.16, 1.22);
      for (const y of [0.42, 0.84]) t.sideBox("steel", s, 0.66, 0.9, y, y + 0.025, 1.12, 1.4);
      pipe(t, "red", [[0.8, 0.62, s * 1.18], [0.75, 0.95, s * 0.9]], 0.018, 5);
    }
  });
  m.scope("air reservoirs", () => {
    // the red main reservoirs, low beside the ashpan, domed at both ends
    for (const s of [-1, 1]) {
      turned(t, "red", [[11.34, 0.11], [11.4, 0.2], [11.5, 0.24], [12.95, 0.24], [13.05, 0.2], [13.11, 0.11]], s * 1.14, 0.99, 10);
      for (const x of [11.72, 12.72]) { turned(t, "redLit", [[x - 0.03, 0.247], [x + 0.03, 0.247]], s * 1.14, 0.99, 10, [false, false]); t.sideBox("red", s, x - 0.04, x + 0.04, 1.2, RB - 0.04, 0.96, 1.02); }
      pipe(t, "red", [[12.3, 1.22, s * 1.14], [12.3, 1.36, s * 1.14], [12.9, 1.4, s * 1.18], [12.9, 2.1, s * 1.18]], 0.018, 5);
    }
  });
  m.scope("ashpan", () => {
    t.box("frame", 11.35, 13.0, 0.42, 1.45, -0.66, 0.66);
    for (const s of [-1, 1]) {
      t.sideBox("red", s, 11.7, 12.6, 0.4, 0.74, 0.66, 0.8);
      t.sideBox("steel", s, 11.95, 12.35, 0.38, 0.41, 0.79, 1.06);
      sidePlate(t, "red", s, [[11.95, 0.4], [12.35, 0.4], [12.28, 0.62], [12.02, 0.62]], 0.8, 0.86);
    }
  });
  m.scope("inside the frames", () => {
    // the boiler's belly, pipes and stretchers between the wheels, dark behind the spokes
    t.box("dark", 3.15, 11.4, 1.35, 2.12, -0.63, 0.63);
    t.box("dark", 4.5, 11.3, 0.3, 1.36, -0.63, 0.63);
    t.box("dark", 3.2, 4.52, 0.72, 1.36, -0.63, 0.63);
    for (const s of [-1, 1]) for (const x of [6.8, 9.1]) t.sideBox("frame", s, x - 0.03, x + 0.03, 1.55, RB - 0.04, 0.46, 1.36);
    // the pipes under the board's edge, and the tyres' backs under the frames
    for (const s of [-1, 1]) {
      pipe(t, "red", [[6.95, 2.02, s * 1.3], [13.0, 2.02, s * 1.3]], 0.016, 5);
      pipe(t, "red", [[8.6, 1.92, s * 1.24], [13.0, 1.92, s * 1.24]], 0.016, 5);
      for (const x of COUPLED) tyreBack(t, s, x, 1.0, 7, 1.75);
    }
  });
}

function cab(t: Steam): void {
  const m = t.m;
  const sec = mirrored(CAB_HALF);
  m.scope("cab", () => {
    t.section("paint", CAB0, CAB1, sec);
    m.scope("roof", () => {
      const arc = roofArc(0.045, 6);
      t.section("roof", CAB0 - 0.1, END + 0.05, mirrored([[arc[0]![0] + 0.03, EAVE - 0.03], [arc[0]![0] + 0.03, arc[0]![1]], ...arc.slice(1)]));
      // the vent flaps on its flanks and the raised hatch along the ridge
      for (const s of [-1, 1]) for (const x of [13.35, 14.2]) {
        const P = (y: number, xx: number, off: number): Vec3 => { const cy = RIDGE - ROOF_R, r = ROOF_R + 0.045 + off; return [t.X(xx), y, s * Math.sqrt(r * r - (y - cy) ** 2)]; };
        m.slab("edge", [P(3.87, x, 0.02), P(3.87, x + 0.66, 0.02), P(4.03, x + 0.66, 0.02), P(4.03, x, 0.02)], [0, -0.03, -s * 0.03]);
        for (const d of [0.05, 0.36]) m.slab("dark", [P(3.89, x + d, 0.03), P(3.89, x + d + 0.25, 0.03), P(4.01, x + d + 0.25, 0.03), P(4.01, x + d, 0.03)], [0, -0.02, -s * 0.02]);
      }
      t.box("seam", 13.5, 14.7, RIDGE + 0.02, RIDGE + 0.1, -0.34, 0.34);
    });
    for (const s of [-1, 1]) {
      m.scope("side windows", () => {
        // the front pane fixed, the rear one slid open, in light frames, a drip strip over them
        for (const [a, b] of [[13.3, 14.02], [14.1, 14.84]] as const) {
          t.sidePanel(sec, "edge", s, a - 0.03, b + 0.03, 2.77, 3.53, 0.006);
          t.sidePanel(sec, "glass", s, a, b, 2.8, 3.5, 0.013);
        }
        t.sidePanel(sec, "edge", s, 13.25, 14.9, 3.55, 3.575, 0.03, 0.04);
        // the armrest rail
        t.sideBox("rail", s, 13.28, 14.88, 2.62, 2.65, 1.44, 1.475);
      });
      m.scope("cab plates", () => {
        sideNumber(t, s, 14.08, 2.18, 1.45, 0.14);
        t.sideBox("plate", s, 13.82, 14.34, 2.4, 2.47, 1.44, 1.462);
        for (const [x, y] of [[13.36, 2.06], [13.36, 1.94], [14.72, 1.84]] as const) t.sideBox("brass", s, x - 0.09, x + 0.09, y, y + 0.06, 1.44, 1.46);
      });
      m.scope("front window hood", () => {
        // the round-cornered hood round the front window, standing ahead of the cab beside the boiler
        const ring = (k: number): Pt[] => {
          const [w, h, r] = [0.17 * k, 0.42 - 0.17 * (1 - k), 0.15 * k];
          const out: Pt[] = [];
          for (const [cx, cy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) for (let q = 0; q <= 2; q++) {
            const a = ((a0 + q / 2) * Math.PI) / 2;
            const [dz, dy] = [cx * (w - r) + r * Math.cos(a), cy * (h - r) + r * Math.sin(a)];
            out.push([s * (1.235 + dz - dy * 0.06), 3.14 + dy]);
          }
          return out;
        };
        const [o, i] = [ring(1), ring(0.78)];
        const [xf, xg] = [12.93, 13.08];
        m.sweep("paint", "x", o, t.X(CAB0 + 0.01), o, t.X(xf), false);
        const rim: Vec3[] = [], pane: Vec3[] = [];
        for (let k = 0; k < o.length; k++) {
          const j = (k + 1) % o.length;
          const P = (p: Pt, x: number): Vec3 => [t.X(x), p[1], p[0]];
          rim.push(P(o[k]!, xf), P(o[j]!, xf), P(i[j]!, xf), P(o[k]!, xf), P(i[j]!, xf), P(i[k]!, xf));
          m.facets("black", [P(i[k]!, xf), P(i[j]!, xf), P(i[j]!, xg), P(i[k]!, xf), P(i[j]!, xg), P(i[k]!, xg)], [0, 3.14 - (i[k]![1] + i[j]![1]) / 2, s * 1.235 - (i[k]![0] + i[j]![0]) / 2]);
          if (k > 0 && k + 1 < o.length) pane.push(P(i[0]!, xg), P(i[k]!, xg), P(i[k + 1]!, xg));
        }
        m.facets("edge", rim, [1, 0, 0]);
        m.facets("glass", pane, [1, 0, 0]);
      });
      m.scope("cab supports", () => {
        // the red carrier under the cab: a post, two rails, the steps and the handrails
        t.sideBox("red", s, 13.02, 13.2, 1.31, RB - 0.12, 1.3, 1.36);
        t.sideBox("red", s, 13.02, 14.95, 1.53, 1.64, 1.22, 1.42);
        t.sideBox("red", s, 13.02, 14.95, 1.26, 1.33, 1.28, 1.42);
        for (const [a, b] of [[13.3, 13.82], [14.0, 14.5]] as const) t.sideBox("lampRim", s, a, b, 1.572, 1.6, 1.41, 1.424);
        for (const x of [13.7, 14.85]) t.sideBox("red", s, x - 0.04, x + 0.04, 1.32, 1.54, 1.3, 1.38);
        for (const x of [14.55, 14.9]) t.sideBox("red", s, x - 0.02, x + 0.02, 0.46, 1.27, 1.262, 1.302);
        for (const y of [0.45, 0.85]) t.sideBox("steel", s, 14.5, 14.95, y, y + 0.025, 1.21, 1.44);
        pipe(t, "rail", [[14.93, 1.75, s * 1.47], [14.93, 2.75, s * 1.47]], 0.015, 5);
        pipe(t, "red", [[13.25, 1.26, s * 1.2], [13.32, 0.75, s * 1.12], [13.5, 0.3, s * 1.0], [13.75, 0.28, s * 1.0]], 0.025, 5);
      });
    }
    m.scope("open rear", () => {
      // the cab is open behind: the dark opening with the boiler's backhead in it
      const x = CAB1;
      t.box("dark", x - 0.02, x + 0.012, 1.95, 3.66, -1.05, 1.05);
      disc(t, "black", x + 0.02, 0, 2.86, 0.72, 14, -1);
      turned(t, "steel", [[x + 0.05, 0.2], [x + 0.022, 0.2]], 0, 2.5, 10, [true, false]);
      for (const z of [-0.3, 0, 0.3]) turned(t, "lampRim", [[x + 0.04, 0.075], [x + 0.022, 0.075]], z, 3.36, 8, [true, false]);
      pipe(t, "red", [[x + 0.03, 2.95, 0.1], [x + 0.045, 3.1, -0.35]], 0.018, 5);
      for (const s of [-1, 1]) {
        for (const dz of [-0.28, 0.28]) t.box("brass", x + 0.012, x + 0.035, 2.75, 3.1, s * 0.5 + dz * 0.1 - 0.012, s * 0.5 + dz * 0.1 + 0.012);
        t.sideBox("edge", s, x - 0.01, x + 0.02, 1.9, 3.68, 1.05, 1.08);
      }
      t.box("black", x - 0.01, END + 0.03, 1.78, 1.83, -1.1, 1.1);
    });
  });
}

function engineExtras(t: Steam): void {
  smokebox(t);
  boiler(t);
  deflectors(t);
  boards(t);
  cab(t);
  t.m.scope("front draw gear", () => drawGear(t, 1, 0));
  t.m.scope("rear draw gear", () => innerDrawGear(t, -1, END));
}

// --- cylinders and motion, on the engine's turning unit ---

const X = (x: number): number => XC - x;
const CYL = { x0: 2.25, x1: 3.25, y: 1.02, r: 0.4 };
const CYL_Z = 1.105;
const CHEST_Y = 1.67;
const CHEST_R = 0.29;
const TRUNNION = { x: 5.64, y: 1.62, foot: 0.32 };

/** The one casing round cylinder and valve chest, the covers, tail-rod guards, slide bar, link carrier and brake hangers of side s. */
function cylinderDressing(m: MeshBuilder, s: number): void {
  const box = (material: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number): void => {
    m.slab(material, [[X(a), y0, s * z1], [X(b), y0, s * z1], [X(b), y1, s * z1], [X(a), y1, s * z1]], [0, 0, -s * (z1 - z0)]);
  };
  const plate = (material: string, pts: readonly Pt[], z0: number, z1: number): void => m.slab(material, pts.map(([x, y]): Vec3 => [X(x), y, s * z1]), [0, 0, -s * (z1 - z0)]);
  const round = (material: string, st: ReadonlyArray<readonly [number, number]>, y: number, n: number): void => {
    const ring = (r: number): Ring => ngon(n, r, Math.PI / n, s * CYL_Z, y);
    for (let i = 0; i + 1 < st.length; i++) m.sweep(material, "x", ring(st[i]![1]), X(st[i]![0]), ring(st[i + 1]![1]), X(st[i + 1]![0]), false);
    for (const [[x, r], e] of [[st[0]!, 1], [st[st.length - 1]!, -1]] as const) {
      const q = ring(r), pts: Vec3[] = [];
      for (let k = 1; k + 1 < n; k++) for (const p of [q[0]!, q[k]!, q[k + 1]!]) pts.push([X(x), p[1], p[0]]);
      m.facets(material, pts, [e, 0, 0]);
    }
  };
  // the casing's section: a sheet drawn tight round the chest above and the cylinder below
  const tilt = Math.asin((CYL.r - CHEST_R) / (CHEST_Y - CYL.y));
  const section = (k: number): Ring => {
    const out: Array<[number, number]> = [];
    for (let i = 0; i <= 6; i++) { const a = tilt + ((Math.PI - 2 * tilt) * i) / 6; out.push([s * CYL_Z + (CHEST_R + k) * Math.cos(a), CHEST_Y + (CHEST_R + k) * Math.sin(a)]); }
    for (let i = 0; i <= 8; i++) { const a = Math.PI - tilt + ((Math.PI + 2 * tilt) * i) / 8; out.push([s * CYL_Z + (CYL.r + k) * Math.cos(a), CYL.y + (CYL.r + k) * Math.sin(a)]); }
    return out;
  };
  m.sweep("sheet", "x", section(0), X(2.3), section(0), X(3.2));
  // the sheet's turned edges
  for (const x of [2.3, 3.2]) m.sweep("seam", "x", section(0.008), X(x - 0.02), section(0.008), X(x + 0.02), false);
  // the chest's round ends past the sheet, the spindle's long guards
  round("black", [[2.12, 0.27], [3.38, 0.27]], CHEST_Y, 12);
  for (const x of [2.18, 3.32]) round("seam", [[x - 0.015, 0.293], [x + 0.015, 0.293]], CHEST_Y, 12);
  round("steel", [[1.74, 0.035], [1.9, 0.05], [2.12, 0.13]], CHEST_Y, 8);
  round("steel", [[3.38, 0.12], [3.55, 0.05], [3.66, 0.045]], CHEST_Y, 8);
  // the cylinder's covers, a bolted ring round each, the tail rod's tube ahead
  round("black", [[2.21, 0.36], [2.31, 0.36]], CYL.y, 14);
  round("black", [[3.19, 0.355], [3.27, 0.355], [3.31, 0.26]], CYL.y, 14);
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) * Math.PI) / 6, P = (r: number, d: number): Vec3 => [X(2.205), CYL.y + r * Math.sin(a + d), s * CYL_Z + r * Math.cos(a + d)];
    m.facets("steel", [P(0.305, 0), P(0.33, -0.075), P(0.352, 0), P(0.305, 0), P(0.352, 0), P(0.33, 0.075)], [1, 0, 0]);
  }
  round("black", [[1.12, 0.07], [1.92, 0.07], [1.95, 0.12], [2.02, 0.12], [2.05, 0.09], [2.2, 0.17]], CYL.y, 8);
  round("steel", [[3.31, 0.13], [3.42, 0.1]], CYL.y, 8);
  // the drain cock under it
  box("steel", 2.72, 2.78, 0.54, 0.64, 1.07, 1.14);
  // the steam pipe down from the smokebox
  m.rod("black", [X(2.8), 2.5, s * 0.72], [X(2.8), 1.9, s * 1.0], 0.13, 10);
  // the maker's red plate on the chest
  box("red", 2.62, 2.78, 1.6, 1.78, 1.36, 1.402);
  box("plateText", 2.645, 2.755, 1.625, 1.755, 1.39, 1.407);
  // the single slide bar over the crosshead and its bracket ahead of the first driver
  box("rod", 3.22, 5.2, 1.23, 1.3, 1.025, 1.13);
  box("red", 5.1, 5.19, 1.2, 2.06, 0.9, 1.05);
  // the red carrier under the running board that the link hangs from
  box("red", 3.62, 7.05, 1.9, 2.07, 1.19, 1.33);
  box("red", 6.0, 7.05, 1.8, 1.9, 1.19, 1.33);
  for (const [z0, z1] of [[1.03, 1.075], [1.2, 1.235]] as const) plate("red", [[5.36, 1.95], [5.92, 1.95], [5.71, 1.55], [5.57, 1.55]], z0, z1);
  plate("steel", ngon(10, 0.055, 0, 5.64, 1.62) as Pt[], 1.21, 1.255);
  // the brake hangers and shoes ahead of each driver
  for (const x of COUPLED) {
    box("red", x - 1.135, x - 1.065, 0.45, 1.5, 0.72, 0.79);
    plate("black", [[x - 1.05, 0.78], [x - 1.05, 1.18], [x - 1.0, 1.16], [x - 1.017, 0.98], [x - 1.0, 0.8]], 0.69, 0.81);
  }
  // the brake rod along the wheels' feet
  box("red", 4.55, 11.0, 0.4, 0.46, 0.6, 0.66);
}

type P2 = readonly [number, number];

/** A forged rod: a steel bar with the flute between its flanges painted red. */
function fluted(m: MeshBuilder, s: number, a: P2, b: P2, wa: number, wb: number, z0: number, z1: number, inset: number): void {
  bar(m, "rod", s, [a[0], a[1]], [b[0], b[1]], wa, wb, z0, z1, false);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], v: P2 = [-u[1], u[0]];
  const P = (k: number, w: number): Vec3 => [a[0] + u[0] * k + v[0] * w, a[1] + u[1] * k + v[1] * w, s * (z1 + 0.004)];
  const [k0, k1, f] = [inset, L - inset, 0.74];
  m.facets("redLit", [P(k0, -wa * f), P(k1, -wb * f), P(k1, wb * f), P(k0, -wa * f), P(k1, wb * f), P(k0, wa * f)], [0, 0, s]);
}

function knuckle(m: MeshBuilder, s: number, p: P2, r: number, z0: number, z1: number, n = 8, mat = "rod"): void {
  const ring = ngon(n, r, Math.PI / n, p[0], p[1]);
  m.sweep(mat, "z", ring, s * z0, ring, s * z1);
}

/** The motion of 01 118: heavy fluted rods with box-like big ends and oil cups, a steel link and lever. */
function rodShape(m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<P2>, z0: number, z1: number): void {
  const [a, b] = [at[0]!, at[at.length - 1]!];
  const block = (x0: number, x1: number, y0: number, y1: number, za: number, zb: number, mat = "rod"): void => m.slab(mat, [[x0, y0, s * zb], [x1, y0, s * zb], [x1, y1, s * zb], [x0, y1, s * zb]], [0, 0, -s * (zb - za)]);
  if (name === "coupling-rod") {
    for (let i = 0; i + 1 < at.length; i++) fluted(m, s, at[i]!, at[i + 1]!, 0.078, 0.078, z0 + 0.006, z1 - 0.004, 0.2);
    for (const p of at) {
      knuckle(m, s, p, 0.135, z0, z1, 10);
      block(p[0] - 0.045, p[0] + 0.045, p[1] + 0.1, p[1] + 0.2, z0 + 0.008, z1 - 0.006, "steel");
    }
  } else if (name === "main-rod") {
    fluted(m, s, a, b, 0.075, 0.1, z0, z1, 0.24);
    knuckle(m, s, a, 0.11, z0 - 0.002, z1 + 0.003);
    // the big end: a squared strap with its wedge and oil cup
    block(b[0] - 0.15, b[0] + 0.19, b[1] - 0.135, b[1] + 0.135, z0 - 0.003, z1 + 0.003);
    block(b[0] - 0.05, b[0] + 0.06, b[1] + 0.13, b[1] + 0.21, z0 + 0.005, z1 - 0.005, "steel");
  } else if (name === "crosshead") {
    // the body on the piston rod, and the slipper round the bar above it
    block(a[0] - 0.13, a[0] + 0.2, a[1] - 0.1, a[1] + 0.1, z0 - 0.04, 1.155, "steel");
    block(a[0] - 0.24, a[0] + 0.24, a[1] + 0.13, a[1] + 0.34, 1.0, 1.155, "rod");
    m.slab("steel", [[a[0] - 0.12, a[1] + 0.09, s * 1.15], [a[0] + 0.12, a[1] + 0.09, s * 1.15], [a[0] + 0.2, a[1] + 0.14, s * 1.15], [a[0] - 0.2, a[1] + 0.14, s * 1.15]], [0, 0, -s * 0.13]);
  } else if (name === "eccentric-rod") {
    fluted(m, s, a, b, 0.045, 0.036, z0, z1, 0.13);
    knuckle(m, s, a, 0.085, z0 - 0.002, z1 + 0.003);
    knuckle(m, s, b, 0.055, z0 - 0.002, z1 + 0.003);
  } else if (name === "radius-rod") {
    fluted(m, s, a, b, 0.045, 0.036, z0, z1, 0.12);
    for (const p of at) knuckle(m, s, p, 0.052, z0 - 0.002, z1 + 0.002);
  } else if (name === "expansion-link") {
    // curved about the lever ahead, slotted for the die: two cheeks between bosses
    const n = 5, top = 0.25;
    const u: P2 = [(b[0] - a[0]) / TRUNNION.foot, (b[1] - a[1]) / TRUNNION.foot], v: P2 = [-u[1], u[0]];
    const at2 = (k: number, w: number): [number, number] => { const d = -top + (TRUNNION.foot + top - 0.03) * k; const c = 0.09 * (k - 0.5) ** 2 - 0.02; return [a[0] + u[0] * d + v[0] * (w + c), a[1] + u[1] * d + v[1] * (w + c)]; };
    for (let i = 0; i < n; i++) {
      const q = [at2(i / n, -0.058), at2((i + 1) / n, -0.058), at2((i + 1) / n, 0.058), at2(i / n, 0.058)];
      m.slab("rod", q.map(([x, y]): Vec3 => [x, y, s * z1]), [0, 0, -s * (z1 - z0)]);
      if (i < n - 1) { const f = [at2(i / n + 0.03, -0.022), at2((i + 1) / n + 0.03, -0.022), at2((i + 1) / n + 0.03, 0.022), at2(i / n + 0.03, 0.022)].map(([x, y]): Vec3 => [x, y, s * (z1 + 0.003)]); m.facets("dark", [f[0]!, f[1]!, f[2]!, f[0]!, f[2]!, f[3]!], [0, 0, s]); }
    }
    knuckle(m, s, b, 0.062, z0 - 0.004, z1 + 0.005, 8, "steel");
  } else {
    // the combination lever and the union link: plain steel
    const w = name === "combination-lever" ? 0.036 : 0.03;
    bar(m, "steel", s, [a[0], a[1]], [b[0], b[1]], w, w, z0, z1, false);
    for (const p of at) knuckle(m, s, p, w * 1.5, z0 - 0.002, z1 + 0.003, 8, "steel");
  }
}

/** The leading and trailing trucks: inside frames only, their wheels in full view. */
function truckFrame(t: Steam, f: { x0: number; x1: number; y: number }): void {
  t.m.scope("truck frame", () => {
    const lead = f.x0 < 5;
    for (const s of [-1, 1]) {
      for (const x of lead ? LEAD : [TRAIL]) tyreBack(t, s, x, lead ? 0.425 : 0.625, 12);
      t.sideBox("frame", s, f.x0 + 0.1, f.x1 - 0.1, lead ? 0.36 : 0.45, lead ? 0.62 : 0.85, 0.42, 0.5);
      if (lead) {
        // the footsteps and the spring gear between the bogie's wheels
        t.sideBox("black", s, 2.4, 3.1, 0.34, 0.5, 0.5, 0.74);
        t.sideBox("steel", s, 2.45, 3.05, 0.5, 0.56, 0.6, 0.76);
      } else t.sideBox("red", s, TRAIL - 0.95, TRAIL - 0.72, 0.5, 1.0, 0.5, 0.8);
    }
    if (lead) t.box("frame", 2.5, 3.0, 0.4, 0.62, -0.5, 0.5);
    else t.box("frame", TRAIL - 0.2, TRAIL + 0.2, 0.75, 0.95, -0.5, 0.5);
  });
}

/** What the full model and the distant one share: palette, heads, wheels, trucks and engine. */
const BASE = {
  title: "DRG 01",
  palette: PALETTE,
  heads: [0, END] as [number, number],
  bogies: [
    { x0: LEAD[0]! - 0.6, x1: LEAD[1]! + 0.6, y: 0.53 },
    { x0: TRAIL - 0.8, x1: TRAIL + 0.45, y: 0.78 },
  ],
  gear: {
    wheels: [
      ...LEAD.map((x) => ({ x, d: 0.85, spokes: 10 })),
      ...COUPLED.map((x) => ({ x, d: 2.0, spokes: 20 })),
      { x: TRAIL, d: 1.25, spokes: 12 },
    ],
    // two outside cylinders 650 x 660 mm between the bogie's axles; the main rods drive the second coupled axle
    engines: [{
      coupled: [2, 3, 4], main: 3, cylinder: CYL, crank: 0.33, phase: 2.75, valveGear: true,
      gap: 0.68, trunnion: TRUNNION, valve: { x: 3.8, y: CHEST_Y },
    }],
    cylinderZ: CYL_Z, reference: 2, wheelMaterial: "wheel",
  },
};

function engine(): LocoSpec {
  return {
    ...BASE,
    beams: { front: false, rear: false },
    frame: { x0: 1.4, x1: CAB1, top: 1.52 },
    ownTruckFrames: true, drawOnTruckFrame: truckFrame,
    gear: { ...BASE.gear, outerFacesOnly: true, treadMat: "tread", hubCap: "hub", ownCylinders: true, ownSlideBars: true, cylinderDressing: (m, s) => cylinderDressing(m, s), rodShape },
    extras: engineExtras,
  };
}

/** The engine as the distant model's adapter (lodSteam.ts) reads it. */
function engineLod(): LocoSpec {
  return {
    ...BASE,
    beams: { y0: 0.9, y1: 1.31, length: [0.65, 0.3], half: 1.14 },
    boiler: { x0: SMOKEBOX[0], x1: CAB0, y: BY, r: BR, smokebox: SMOKEBOX[1] - SMOKEBOX[0] },
    chimney: { x: 2.8, top: 4.55, r: 0.3 },
    domes: [{ x: 5.96, top: 4.3, r: 0.5, len: 1.06 }, { x: 7.27, top: 4.3, r: 0.6, len: 1.0 }, { x: 8.67, top: 4.3, r: 0.5, len: 1.06 }],
    runningBoard: { profile: BOARD, half: 1.42, valance: 0.1, valanceMat: "red" },
    frame: { x0: 1.4, x1: CAB1, top: 1.75 },
    cab: { x0: CAB0, x1: CAB1, half: [[1.45, 1.55], [1.45, 2.72], [EAVE_Z, EAVE], [0.8, 4.0], [0, RIDGE]], roofY: EAVE, windows: [{ x0: 13.3, x1: 14.84, y0: 2.8, y1: 3.5 }] },
    deflectors: {
      outlines: [
        [[0.62, 1.32], [0.85, 1.32], [2.0, RB - 0.02], [0.62, RB - 0.02]],
        [[0.62, RB - 0.02], [4.33, RB - 0.02], [4.33, 3.62], [0.95, 3.62], [0.62, 3.3]],
      ],
      z: 1.4,
    },
  };
}

/** The DRG 01's engine or tender spec, by the `unit` parameter's value. */
export function drg01Spec(unit: string): LocoSpec {
  return unit === "tender" ? tender() : engine();
}

/** The same for the distant model. */
export function drg01LodSpec(unit: string): LocoSpec {
  return unit === "tender" ? tenderLod() : engineLod();
}
