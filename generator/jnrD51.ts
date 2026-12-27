// The JNR class D51 2-8-2 (1936), drawn on the steam kit (steamLoco.ts, steamGear.ts) with its
// running gear in jnrD51Parts.ts and its 8-20 tender in jnrD51Tender.ts. Two engines: "standard"
// is D51 200 as it runs from Shin-Yamaguchi (feedwater heater across the smokebox, loaf-shaped
// dome casing); "namekuji" is D51 51 (the long "slug" casing, no heater outside, a short cab).
//
// Lengths are metres from the engine's front coupler face, y up from the rail top. They come
// from the photographs in assets/jnr-d51: eight cameras solved together over the four drivers
// at the published 1,550 mm, the rail and the two vehicles' shared points (docs/models/jnr-locos.md).

import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { annulus, disc, pipe, sideField, sidePlate, turned } from "./deSteam01Parts.ts";
import { D51_ENGINE, D51_WHEELS, ENGINE, HALF, NUMBERS, RB, coupler, d51Gear, d51Palette, endPlate, endRail, engineTruck, flankPlate, headlamp, type D51Variant } from "./jnrD51Parts.ts";

type P3 = readonly [number, number, number];

/** What the D51 and its Taiwanese sister (traDt650.ts) share is exported from here. */

/** The boiler: its smokebox front, the ring behind the smokebox, the cab front; axis and cladding radius. */
export const BOILER = { x0: 0.82, sb: 2.62, y: 2.5, r: 0.9 };
/** The front edge of the smoke deflectors and the foot of the board's slope. */
export const FOOT = { x: 0.49, y: 1.13 };
export const BEND = 1.4;

export interface Look {
  /** The board's rise over the pumps: foot, top, top, foot. */
  hump: [number, number, number, number];
  humpY: number;
  cab: { x0: number; x1: number; windows: Array<[number, number]> };
}
export const LOOKS: Record<D51Variant, Look> = {
  standard: { hump: [7.15, 7.75, 8.6, 8.98], humpY: 2.42, cab: { x0: 10.88, x1: 12.26, windows: [[11.2, 11.58], [11.6, 11.98]] } },
  namekuji: { hump: [7.42, 7.73, 8.63, 8.95], humpY: 2.34, cab: { x0: 10.46, x1: 11.66, windows: [[10.72, 11.18], [11.24, 11.46]] } },
};

export const board = (k: Look): Pt[] => [[FOOT.x, FOOT.y], [BEND, RB], [k.hump[0], RB], [k.hump[1], k.humpY], [k.hump[2], k.humpY], [k.hump[3], RB], [k.cab.x0 - 0.004, RB]];

/** The cab's half section: upright sides, an arched roof. */
export const CAB_HALF: Pt[] = [[1.38, 1.78], [1.38, 3.36], [1.2, 3.6], [0.86, 3.77], [0.45, 3.87], [0, 3.9]];

/** The dome casing's section: upright sides from inside the boiler, a round crown. */
const CASING: Pt[] = mirrored([[0.5, 3.12], [0.5, 3.42], [0.47, 3.57], [0.39, 3.71], [0.27, 3.8], [0.13, 3.845], [0, 3.86]]);

/** The standard's loaf: broader, a little higher and rounder. */
const LOAF: Pt[] = mirrored([[0.55, 3.1], [0.55, 3.44], [0.515, 3.62], [0.43, 3.78], [0.31, 3.89], [0.16, 3.95], [0, 3.965]]);

export function casing(v: D51Variant): NonNullable<LocoSpec["volumes"]>[number] {
  if (v === "namekuji") return {
    name: "namekuji casing", sec: CASING,
    plan: [[1.62, 0.38], [1.85, 0.47], [2.2, 0.5], [6.1, 0.5], [6.7, 0.46], [7.15, 0.36], [7.42, 0.2]],
    top: [[1.62, 3.72], [1.85, 3.84], [2.2, 3.86], [6.0, 3.86], [6.4, 3.8], [6.75, 3.69], [7.1, 3.53], [7.42, 3.36]],
    bands: [[3.12, 3.86, "paint"]],
  };
  return {
    name: "dome casing", sec: LOAF,
    plan: [[3.96, 0.22], [4.0, 0.34], [4.1, 0.46], [4.26, 0.53], [4.5, 0.55], [5.95, 0.55], [6.18, 0.52], [6.34, 0.44], [6.41, 0.32], [6.44, 0.2]],
    top: [[3.96, 3.55], [4.0, 3.68], [4.1, 3.81], [4.26, 3.91], [4.5, 3.965], [5.95, 3.965], [6.18, 3.92], [6.34, 3.8], [6.41, 3.67], [6.44, 3.52]],
    bands: [[3.1, 3.965, "paint"]],
  };
}

/** A pipe hugging the boiler at `off` from its cladding, from angle a (degrees above the horizontal) at xa to b at xb, on side s. */
export function hoop(t: Steam, mt: string, s: number, xa: number, xb: number, a: number, b: number, off: number, r: number, k = 4): void {
  const pts = Array.from({ length: k + 1 }, (_, i): P3 => {
    const f = ((a + ((b - a) * i) / k) * Math.PI) / 180;
    return [xa + ((xb - xa) * i) / k, BOILER.y + (BOILER.r + off) * Math.sin(f), s * (BOILER.r + off) * Math.cos(f)];
  });
  pipe(t, mt, pts, r, 5);
}
/** The point on the cladding `a` degrees above the horizontal, `off` out. */
export const skin = (a: number, off: number): readonly [number, number] => [BOILER.y + (BOILER.r + off) * Math.sin((a * Math.PI) / 180), (BOILER.r + off) * Math.cos((a * Math.PI) / 180)];

function boiler(t: Steam, v: D51Variant, k: Look): void {
  const m = t.m;
  const { x0, sb, y, r } = BOILER;
  m.scope("barrel", () => turned(t, "paint", [[sb, r], [k.cab.x0 + 0.01, r]], 0, y, 28, [false, false]));
  m.scope("boiler bands", () => {
    for (const x of v === "standard" ? [3.42, 4.55, 5.7, 6.85, 8.3] : [4.4, 6.2, 8.1]) turned(t, v === "standard" ? "band" : "seam", [[x - 0.012, r + 0.008], [x + 0.012, r + 0.008]], 0, y, 28, [false, false]);
  });
  m.scope("smokebox", () => {
    turned(t, "smokebox", [[x0, r + 0.004], [sb, r + 0.004]], 0, y, 28, [false, false]);
    // the riveted rings at its two ends
    turned(t, "seam", [[sb - 0.1, r + 0.012], [sb - 0.07, r + 0.012]], 0, y, 28, [false, false]);
    t.box("black", 0.95, 2.4, 1.05, 1.9, -0.62, 0.62);
  });
  m.scope("smokebox door", () => {
    // the front ring, then the door bulging out of it
    turned(t, "smokebox", [[x0, r + 0.004], [x0 - 0.02, r - 0.02], [x0 - 0.02, 0.765]], 0, y, 28, [false, false]);
    turned(t, "door", [[x0 - 0.021, 0.755], [x0 - 0.055, 0.75], [x0 - 0.115, 0.56], [x0 - 0.15, 0.22]], 0, y, 28, [false, true]);
    // the joint round the door
    annulus(t, "dark", x0 - 0.0235, 0, y, 0.778, 0.748, 28, 1);
    // two small hinges on the engine's left, a grip opposite
    for (const dy of [-0.27, 0.27]) {
      m.rod("fitting", [t.X(x0 - 0.04), y + dy - 0.05, -0.78], [t.X(x0 - 0.04), y + dy + 0.05, -0.78], 0.035, 6);
      m.slab("fitting", ([[-0.78, x0 - 0.075], [-0.4, x0 - 0.145], [-0.4, x0 - 0.12], [-0.78, x0 - 0.04]] as const).map(([z, x]): Vec3 => [t.X(x), y + dy + 0.03, z]), [0, -0.06, 0]);
    }
    pipe(t, "fitting", [[x0 - 0.06, y - 0.08, 0.66], [x0 - 0.12, y - 0.08, 0.66], [x0 - 0.12, y + 0.08, 0.66], [x0 - 0.06, y + 0.08, 0.66]], 0.014, 4);
  });
  m.scope("door handwheel", () => {
    const f = x0 - 0.23;
    t.cylX("brass", x0 - 0.14, f - 0.02, 0, y, 0.035, 8);
    m.tube("brass", "x", 0, y, 0.135, 0.108, t.X(f), t.X(f) + 0.025, 12);
    // four spokes run past the rim, the long handle hangs under them
    for (const a of [45, 135]) {
      const [c, s] = [Math.cos((a * Math.PI) / 180) * 0.215, Math.sin((a * Math.PI) / 180) * 0.215];
      m.rod("brass", [t.X(f - 0.012), y - s, -c], [t.X(f - 0.012), y + s, c], 0.014, 5);
    }
    m.rod("brass", [t.X(f - 0.04), y + 0.03, 0.0], [t.X(f - 0.04), y - 0.27, 0.03], 0.016, 5);
  });
  endPlate(t, 1, x0 - 0.135, y + 0.36, NUMBERS[v], 0.155);
  m.scope("door rails", () => {
    for (const s of [-1, 1]) {
      const pts = [18, 32, 46, 60, 72].map((a): P3 => [x0 - 0.085, y + 0.835 * Math.sin((a * Math.PI) / 180), s * 0.835 * Math.cos((a * Math.PI) / 180)]);
      pipe(t, "rail", pts, 0.02, 5);
      for (const p of [pts[0]!, pts[4]!]) pipe(t, "rail", [p, [x0 - 0.015, p[1], p[2]]], 0.02, 5);
    }
  });
  firebox(t, k.cab.x0);
}

/** The firebox's lower half behind the drivers, the ash pan under it, up to the cab's front at `end`. */
export function firebox(t: Steam, end: number): void {
  const r = BOILER.r;
  t.m.scope("firebox", () => {
    t.section("paint", 8.72, end, mirrored([[0.86, 1.72], [r - 0.006, 2.05], [r - 0.006, 2.5]]));
    t.section("rust", 8.75, end + 0.3, mirrored([[0.62, 1.1], [0.98, 1.36], [0.98, 1.72]]));
  });
}

/** The fittings on and along the boiler. */
function boilerFittings(t: Steam, v: D51Variant, k: Look): void {
  const m = t.m;
  const std = v === "standard";
  const top = BOILER.y + BOILER.r;
  const end = k.cab.x0;
  m.scope("headlight", () => {
    headlamp(t, 1, 0.5, top + 0.21, 0, 0.222, 0.38);
    t.box("black", 0.62, 0.8, top - 0.16, top + 0.03, -0.11, 0.11);
    t.box("black", 0.62, 1.1, top - 0.06, top + 0.02, -0.16, 0.16);
  });
  m.scope("chimney flare", () => {
    const ring = (q: number) => ngon(16, q, 0, t.X(1.86), 0);
    m.loft("smokebox", ring(std ? 0.42 : 0.5), top - 0.18, ring(std ? 0.33 : 0.38), top + 0.06, false);
    m.loft("smokebox", ring(std ? 0.33 : 0.38), top + 0.06, ring(std ? 0.268 : 0.3), top + 0.24, false);
    if (std) {
      m.loft("smokebox", ring(0.273), 3.7, ring(0.325), 3.73, false);
      m.loft("smokebox", ring(0.325), 3.73, ring(0.325), 3.905, true);
    }
  });
  if (std) m.scope("feedwater heater", () => {
    const [x, y, r] = [1.22, 3.54, 0.28];
    t.cylZ("black", x, y, -0.7, 0.7, r, 18);
    for (const s of [-1, 1]) {
      const zz = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      t.cylZ("band", x, y, ...zz(0.52, 0.54), r + 0.006, 18);
      t.cylZ("smokebox", x, y, ...zz(0.69, 0.745), r + 0.012, 18);
      // the bolted end
      const bolts = Array.from({ length: 8 }, (_, i) => ngon(4, 0.026, 0, t.X(x) + 0.21 * Math.cos(((i + 0.5) * Math.PI) / 4), y + 0.21 * Math.sin(((i + 0.5) * Math.PI) / 4)));
      m.facets("edge", bolts.flatMap((o) => [o[0]!, o[1]!, o[2]!, o[0]!, o[2]!, o[3]!].map((q): Vec3 => [q[0], q[1], s * 0.75])), [0, 0, s]);
      // the bent pipes from its ends down the smokebox
      hoop(t, "pipe", s, x + 0.12, x + 0.35, 47, 8, 0.04, 0.045);
      hoop(t, "pipe", s, x - 0.1, x + 0.05, 45, -10, 0.035, 0.03);
    }
    for (const z of [-0.36, 0.36]) t.box("black", x - 0.12, x + 0.12, top - 0.16, y - 0.18, z - 0.05, z + 0.05);
  });
  m.scope("safety valves", () => {
    for (const x of [7.79, 8.1]) {
      t.cylY("band", x, 0, top - 0.02, top + 0.09, 0.075, 8);
      t.cylY("band", x, 0, top + 0.09, top + 0.27, 0.05, 6, false);
      t.cylY("band", x, 0, top + 0.27, top + 0.32, 0.064, 6);
    }
    if (std) {
      // the whistle's stand and valves behind the casing
      t.cylY("fitting", 6.72, 0.05, top - 0.02, top + 0.22, 0.06, 8);
      t.cylY("brass", 6.72, 0.05, top + 0.22, top + 0.4, 0.045, 8);
      t.cylX("fitting", 6.5, 6.9, 0.2, top - 0.0, 0.05, 6);
    }
  });
  m.scope("turbo generators", () => {
    // the generator's drum and the valves in a row ahead of the cab
    turned(t, "fitting", [[end - 1.62, 0.1], [end - 1.57, 0.165], [end - 1.18, 0.165], [end - 1.14, 0.11], [end - 0.86, 0.11]], 0.22, top + 0.12, 10);
    turned(t, "fitting", [[end - 0.84, 0.17], [end - 0.62, 0.17], [end - 0.55, 0.1]], 0.22, top + 0.12, 10);
    t.box("black", end - 1.5, end - 0.7, top - 0.12, top - 0.0, 0.06, 0.36);
    turned(t, "fitting", [[end - 1.25, 0.1], [end - 0.75, 0.1]], -0.24, top + 0.08, 8);
    t.cylY("fitting", end - 0.95, -0.24, top - 0.1, top + 0.28, 0.05, 6);
    pipe(t, "pipe", [[end - 0.86, top + 0.12, 0.2], [end - 0.5, top + 0.16, 0.08], [end + 0.02, top + 0.16, 0.08]], 0.035, 6);
    pipe(t, "pipe", [[end - 1.9, top - 0.04, -0.3], [end - 1.8, top + 0.12, -0.24], [end - 1.2, top + 0.12, -0.24]], 0.028, 5);
  });
  m.scope("boiler rails", () => {
    for (const s of [-1, 1]) {
      const rails: ReadonlyArray<readonly [number, string, number, number]> = std
        ? [[35, "rail", 2.75, end], [47, "pipe", 3.1, end], [26, "conduit", 6.3, end]]
        : [[31, "rail", 1.6, end - 0.25], [40, "conduit", 2.5, end - 0.05], [38, "conduit", 5.3, end - 0.05], [35.5, "conduit", 6.4, end - 0.3]];
      rails.forEach(([a, mt, xa, xb], i) => {
        const [y, z] = skin(a, 0.055);
        pipe(t, mt, [[xa, y, s * z], [xb, y, s * z]], i === 0 ? 0.02 : 0.019, 5);
        const [yi, zi] = skin(a, -0.01);
        if (i < 2) for (let q = 0; q < 5; q++) { const x = xa + 0.15 + ((xb - xa - 0.3) * q) / 4; pipe(t, "fitting", [[x, yi, s * zi], [x, y, s * z]], 0.024, 4); }
      });
      if (!std) hoop(t, "conduit", s, 2.5, 2.42, 40, 2, 0.05, 0.019, 4);
    }
  });
  m.scope("sand pipes", () => {
    for (const s of [-1, 1]) {
      const xs = std ? [4.75, 5.0, 5.25] : [4.3, 4.6, 4.9];
      xs.forEach((x, i) => {
        hoop(t, "pipe", s, x, x + (std ? 0.5 : 0.12) * (i - 1) + (std ? 0.1 : 0), std ? 50 : 44, -32, 0.02, 0.0185, 6);
        if (std) { const [y, z] = skin(53, 0.03); t.sideBox("fitting", s, x - 0.05, x + 0.05, y - 0.03, y + 0.07, z - 0.06, z + 0.06); }
      });
      if (std) { const [y, z] = skin(55, 0.02); pipe(t, "fitting", [[4.55, y + 0.03, s * z], [5.5, y + 0.03, s * z]], 0.04, 6); }
    }
  });
  m.scope("clack valves", () => {
    for (const s of [-1, 1]) {
      const [y, z] = skin(-5, 0.05);
      const x = std ? 4.2 : 5.95;
      t.cylY("steel", x, s * z, y - 0.12, y + 0.16, 0.06, 6);
      t.cylZ("steel", x, y, Math.min(s * (z - 0.1), s * (z + 0.1)), Math.max(s * (z - 0.1), s * (z + 0.1)), 0.07, 6);
      // the thick feed pipe low along the boiler
      const w = z + 0.04;
      if (std) {
        // forward past the deflector's opening; the thinner exhaust pipe the whole way under it
        pipe(t, "pipe", [[x, y - 0.1, s * w], [x - 0.2, 2.2, s * w], [2.2, 2.14, s * w]], 0.045, 5);
        pipe(t, "pipe", [[2.2, 2.05, s * (w + 0.09)], [7.0, 2.05, s * (w + 0.09)]], 0.035, 5);
      } else pipe(t, "pipe", [[x, y - 0.1, s * w], [x + 0.18, 2.17, s * w], [x + 0.4, 2.12, s * w], [7.2, 2.12, s * w], [7.4, 2.02, s * w]], 0.04, 5);
    }
    // the lubricator's row of brass unions on the right board
    if (std) for (let i = 0; i < 5; i++) t.cylY("brass", 2.7 + i * 0.07, 1.2, RB, RB + 0.12, 0.02, 5);
  });
  m.scope("reversing gear", () => {
    if (std) {
      // the cover of the reach rod on the left: out of the board, up and back to the cab
      const o: Pt[] = [[5.35, 1.98], [5.75, 2.08], [6.05, 2.32], [6.4, 2.54], [6.9, 2.63], [end, 2.6]];
      for (let i = 0; i + 1 < o.length; i++) {
        const [p, q] = [o[i]!, o[i + 1]!];
        sidePlate(t, "fitting", -1, [p, q, [q[0], q[1] - 0.12], [p[0], p[1] - (i ? 0.12 : 0.04)]], 1.02, 1.2);
      }
    } else for (const s of [-1, 1]) {
      // D51 51's white lever and pipe rising through the board, the box of valves beside it
      pipe(t, "bright", [[4.95, 1.62, s * 1.3], [5.0, 2.18, s * 1.18], [5.12, 2.28, s * 1.12], [5.75, 2.32, s * 1.04]], 0.035, 6);
      const [, z] = skin(-8, 0);
      t.sideBox("black", s, 6.0, 6.85, 2.26, 2.5, z - 0.08, z + 0.16);
      t.sideBox("fitting", s, 6.15, 6.35, 2.5, 2.62, z - 0.05, z + 0.12);
    }
  });
}

/** The board on its profile, its white edge running on round the foot to the beam and, with `drop`, down its corner. */
export function runningBoard(t: Steam, k: Look, drop = true, half = HALF): void {
  const rb = board(k);
  t.m.scope("running board", () => {
    t.runningBoard(rb, half - 0.012, "plateTread", 0);
    for (const s of [-1, 1]) for (let i = 0; i + 1 < rb.length; i++) {
      const [p, q] = [rb[i]!, rb[i + 1]!];
      sidePlate(t, "lining", s, [[p[0], p[1] - 0.06], [q[0], q[1] - 0.06], [q[0], q[1] + 0.004], [p[0], p[1] + 0.004]], half - 0.03, half + 0.034);
      if (i === 0) {
        // on round the foot: a short level and the drop down the beam's corner
        sidePlate(t, "lining", s, [[0.3, FOOT.y - 0.06], [FOOT.x, FOOT.y - 0.06], [FOOT.x, FOOT.y + 0.004], [0.3, FOOT.y + 0.004]], half - 0.03, half + 0.034);
        if (drop) sidePlate(t, "lining", s, [[0.3, 0.88], [0.37, 0.88], [0.37, FOOT.y - 0.06], [0.3, FOOT.y - 0.06]], half - 0.03, half + 0.034);
      }
    }
    // the angle under the board along the pumps' recess
    for (const s of [-1, 1]) t.sideBox("black", s, 2.36, k.hump[0], RB - 0.16, RB - 0.045, 1.24, 1.28);
  });
}

/** The running board with its white edge, the deflectors and the front end. */
function front(t: Steam, v: D51Variant, k: Look): void {
  const m = t.m;
  const std = v === "standard";
  runningBoard(t, k);
  m.scope("smoke deflectors", () => {
    const [a, b] = [HALF, HALF + 0.022];
    const under = (x: number) => (x < BEND ? FOOT.y + ((x - FOOT.x) * (RB - FOOT.y)) / (BEND - FOOT.x) : RB) + 0.006;
    const R = 2.36, T = 3.2;
    for (const s of [-1, 1]) {
      const P = (o: readonly Pt[]) => sidePlate(t, "sheet", s, o, a, b);
      if (std) {
        // round the framed opening low at the rear
        const [wx, wy0, wy1] = [1.62, 2.02, 2.52];
        P([[FOOT.x, under(FOOT.x)], [BEND, under(BEND)], [BEND, 2.76], [FOOT.x, 2.76]]);
        P([[BEND, under(BEND)], [wx, under(BEND)], [wx, wy1], [BEND, wy1]]);
        P([[wx, under(BEND)], [R, under(BEND)], [R, wy0], [wx, wy0]]);
        P([[BEND, wy1], [R, wy1], [R, 2.76], [BEND, 2.76]]);
        P([[FOOT.x, 2.76], [R, 2.76], [R, T - 0.09], [R - 0.09, T], [0.92, T]]);
        const fr = (x0: number, x1: number, y0: number, y1: number) => t.sideBox("band", s, x0, x1, y0, y1, a - 0.006, b + 0.008);
        fr(wx - 0.02, R + 0.004, wy1 - 0.004, wy1 + 0.022); fr(wx - 0.02, R + 0.004, wy0 - 0.022, wy0 + 0.004);
        fr(wx - 0.02, wx + 0.005, wy0 + 0.004, wy1 - 0.004); fr(R - 0.021, R + 0.004, wy0 + 0.004, wy1 - 0.004);
      } else {
        P([[FOOT.x, under(FOOT.x)], [BEND, under(BEND)], [R, under(R)], [R, T - 0.02], [R - 0.02, T], [0.9, T], [FOOT.x, 2.76]]);
      }
      // the stiffeners inside and the stays to the smokebox
      for (const x of [0.95, 1.55, 2.15]) t.sideBox("black", s, x, x + 0.04, std && x > 1.4 ? 2.54 : under(x) + 0.01, x < 0.92 ? 2.9 : T - 0.06, a - 0.05, a - 0.002);
      t.sideBox("black", s, 0.56, R - 0.06, 2.72, 2.76, a - 0.05, a - 0.004);
      for (const [x, y] of [[0.99, 3.08], [2.2, 3.08], [1.5, 2.74]] as const) pipe(t, "fitting", [[x, y, s * (a - 0.03)], [x, y, s * (Math.sqrt(0.81 - (y - 2.5) ** 2) - 0.01)]], 0.02, 5);
      // the grab rail up the front edge
      const g = std ? "rail" : "handrail";
      pipe(t, g, [[FOOT.x + 0.03, 1.3, s * (a + 0.02)], [FOOT.x - 0.035, 1.3, s * (a + 0.02)], [FOOT.x - 0.035, 2.2, s * (a + 0.02)], [FOOT.x + 0.03, 2.2, s * (a + 0.02)]], 0.019, 5);
    }
  });
  m.scope("front deck", () => {
    // the box under the smokebox with its overhanging lid
    t.box("black", 0.28, 0.98, 1.094, 1.5, -0.68, 0.68);
    t.box("fitting", 0.24, 1.0, 1.5, 1.545, -0.71, 0.71);
    for (const z of [-0.45, 0, 0.45]) t.box("seam", 0.262, 0.29, 1.14, 1.48, z - 0.012, z + 0.012);
    t.box("black", 0.62, 0.98, 1.545, 1.72, -0.6, 0.6);
    // steps up the sloping treads
    for (const s of [-1, 1]) for (const [x, y] of [[0.66, 1.36], [0.98, 1.65]] as const) t.sideBox("fitting", s, x - 0.09, x + 0.1, y - 0.02, y + 0.02, 0.8, 1.08);
    // the red marker lamps on the box's corners
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 0.27, 0.35, 1.545, 1.6, 0.6, 0.68);
      turned(t, "black", [[0.25, 0.07], [0.42, 0.07]], s * 0.64, 1.66, 10, [false, true]);
      disc(t, "marker", 0.246, s * 0.64, 1.66, 0.062, 10, 1);
    }
  });
  m.scope("front beam", () => {
    const o: Array<[number, number]> = [[-1.36, 1.1], [-1.36, 0.88], [-1.24, 0.82], [-0.72, 0.78], [-0.5, 0.66], [0.5, 0.66], [0.72, 0.78], [1.24, 0.82], [1.36, 0.88], [1.36, 1.1]];
    m.slab("beam", o.map(([z, y]): Vec3 => [t.X(0.31), y, z]), [-0.09, 0, 0]);
    t.box("plateTread", 0.29, FOOT.x + 0.02, 1.1, 1.135, -1.365, 1.365);
    for (const s of [-1, 1]) {
      t.sideBox("frame", s, 0.4, 0.98, 0.72, 1.1, 0.5, 0.6);
      // the footsteps under the corners
      for (const x of [0.42, 0.64]) t.sideBox("fitting", s, x, x + 0.03, 0.34, 1.0, 1.24, 1.27);
      for (const y of [0.34, 0.66]) t.sideBox("fitting", s, 0.38, 0.72, y, y + 0.03, 1.14, 1.38);
    }
    // the uncoupling lever's chain
    pipe(t, "fitting", [[0.22, 0.98, 0.3], [0.2, 0.72, 0.42], [0.26, 0.6, 0.5]], 0.017, 4);
  });
  endRail(t, 0.2, 1.36, 1.26, 1.02);
  coupler(t, 1, 0, 0.31);
}

/** An upright drum with its closed bottom and the rings round it. */
export function ringedDrum(t: Steam, mt: string, ring: string, x: number, z: number, y0: number, y1: number, r: number, rings: readonly number[], n = 10): void {
  t.cylY(mt, x, z, y0, y1, r, n);
  t.m.scope("bottom", () => t.m.cap(mt, ngon(n, r, 0, t.X(x), z), y0, false));
  for (const y of rings) t.cylY(ring, x, z, y, y + 0.022, r + 0.008, n, false);
}

/** The feedwater pump on the right under the board's rise, its axis at x. */
export function feedwaterPump(t: Steam, x: number, ring: string): void {
  const z = 1.2;
  const drum = (mt: string, x: number, z: number, y0: number, y1: number, r: number, rings: readonly number[]): void => ringedDrum(t, mt, ring, x, z, y0, y1, r, rings);
  t.m.scope("feedwater pump", () => {
    drum("fitting", x, z, 1.62, 2.2, 0.155, [1.66, 2.12]);
    drum("fitting", x, z, 1.36, 1.62, 0.07, []);
    drum("fitting", x, z, 0.86, 1.36, 0.17, [0.92, 1.27]);
    t.box("fitting", x + 0.12, x + 0.36, 1.0, 1.3, 1.05, 1.28);
    pipe(t, "pipe", [[x + 0.3, 1.2, 1.2], [x + 0.55, 1.35, 1.2], [x + 0.7, 1.62, 1.18], [x + 1.6, 1.68, 1.15]], 0.06, 6);
    pipe(t, "pipe", [[x + 0.1, 2.2, 1.1], [x + 0.15, 2.36, 1.0], [x + 0.6, 2.5, 0.9]], 0.035, 5);
  });
}

/** Side s under the board: the reservoir, the cooler pipes, what hangs between the pump and the cab's front at `end`, and the boxes on the board unless `boxes` is false. */
export function underBoard(t: Steam, s: number, v: D51Variant, end: number, boxes = true): void {
  const m = t.m;
  const std = v === "standard";
  m.scope("air reservoirs", () => {
    turned(t, "black", [[5.52, 0.1], [5.56, 0.19], [7.2, 0.19], [7.24, 0.1]], s * 1.06, 1.68, 10);
  });
  m.scope("cooler pipes", () => {
    const z = s * 1.325;
    const mt = std ? "rail" : "pipe";
    const [a, b] = [2.5, 7.0];
    for (const [i, y] of [1.82, 1.735, 1.65].entries()) pipe(t, i ? "pipe" : mt, [[a, y, z], [b, y, z]], 0.02, 5);
    pipe(t, "pipe", [[a, 1.82, z], [a - 0.05, 1.78, z], [a, 1.735, z]], 0.02, 5);
    pipe(t, "pipe", [[b, 1.735, z], [b + 0.05, 1.69, z], [b, 1.65, z]], 0.02, 5);
    for (const x of [3.4, 6.2]) t.sideBox("fitting", s, x, x + 0.03, 1.62, RB - 0.05, 1.3, 1.345);
  });
  m.scope("firebox fittings", () => {
    // what hangs between the pump and the cab: the ash pan's lever, tanks, the injector and its pipes
    t.cylY("fitting", 9.32, s * 1.12, 1.35, 1.9, 0.1, 8);
    t.sideBox("fitting", s, 9.55, 9.95, 1.62, 1.9, 1.0, 1.28);
    turned(t, "fitting", [[10.05, 0.07], [10.1, 0.11], [10.45, 0.11], [10.5, 0.07]], s * 1.18, 1.42, 8);
    pipe(t, "bright", [[9.1, 1.24, s * 1.1], [9.9, 1.32, s * 1.12], [10.15, 1.42, s * 1.16]], 0.035, 5);
    pipe(t, "pipe", [[10.45, 1.42, s * 1.18], [10.75, 1.4, s * 1.2], [10.9, 1.2, s * 1.2], [11.0, 0.72, s * 1.15], [11.5, 0.6, s * 1.1]], 0.045, 5);
    pipe(t, "pipe", [[9.32, 1.4, s * 1.12], [9.36, 1.16, s * 1.12], [9.75, 1.08, s * 1.12]], 0.03, 5);
    pipe(t, "pipe", [[8.95, 1.78, s * 1.22], [end, 1.78, s * 1.22]], 0.03, 5);
    // the boxes on the board ahead of the cab
    if (!boxes) return;
    if (std) { t.sideBox("black", s, 10.42, 10.8, RB, RB + 0.42, 1.02, 1.32); t.sideBox("fitting", s, 9.25, 9.6, RB, RB + 0.24, 0.98, 1.24); }
    else t.sideBox("black", s, 9.95, 10.3, RB, RB + 0.2, 1.0, 1.26);
  });
}

/** The pumps, tanks, pipes and ash-pan gear under the board. */
function below(t: Steam, v: D51Variant, k: Look): void {
  const m = t.m;
  const h = k.hump;
  const ring = v === "standard" ? "brass" : "seam";
  const drum = (mt: string, x: number, z: number, y0: number, y1: number, r: number, rings: readonly number[], n = 10): void => ringedDrum(t, mt, ring, x, z, y0, y1, r, rings, n);
  feedwaterPump(t, h[1] + 0.2, ring);
  m.scope("air compressor", () => {
    for (const x of [h[1] + 0.2, h[1] + 0.6]) {
      drum("fitting", x, -1.18, 1.68, 2.24, 0.175, [1.72, 2.15]);
      drum("fitting", x, -1.18, 1.08, 1.56, 0.18, [1.14]);
      drum("black", x, -1.18, 1.56, 1.68, 0.06, []);
    }
    t.box("fitting", h[1] + 0.05, h[1] + 0.75, 1.552, 1.604, -1.34, -1.0);
    pipe(t, "pipe", [[h[1] + 0.8, 1.3, -1.2], [h[1] + 1.0, 1.3, -1.2], [h[1] + 1.1, 1.0, -1.15], [h[1] + 1.1, 0.72, -1.1]], 0.04, 6);
  });
  for (const s of [-1, 1]) underBoard(t, s, v, k.cab.x0);
}

/** The cab's window frames, its round panes ahead, the open back, steps and white handrails. */
function cab(t: Steam, v: D51Variant, k: Look): void {
  const m = t.m;
  const std = v === "standard";
  const { x0, x1, windows } = k.cab;
  const z = CAB_HALF[0]![0];
  const [y0, y1] = WINDOW_Y;
  m.scope("window frames", () => {
    for (const s of [-1, 1]) {
      // a wooden frame round the panes; D51 51's rear pane lies in the bare sheet
      const [a, b] = [windows[0]![0], windows[std ? 1 : 0]![1]];
      t.sideBox("wood", s, a - 0.045, b + 0.045, y0 - 0.045, y1 + 0.045, z - 0.01, z + 0.01);
      for (const [p, q] of windows) sideField(t, "glass", s, [[p, y0], [q, y0], [q, y1], [p, y1]], z + (q > b ? 0.006 : 0.016));
      // the rain strip over them
      t.sideBox("fitting", s, windows[0]![0] - 0.12, windows[1]![1] + 0.12, y1 + 0.09, y1 + 0.115, z - 0.01, z + 0.07);
      // the pane in the cab's front beside the boiler, under a hood
      const panel = (mt: string, a: number, b: number, c: number, d: number, off: number) => t.box(mt, x0 - off, x0 + 0.01, c, d, Math.min(s * a, s * b), Math.max(s * a, s * b));
      panel("fitting", 1.0, 1.33, 2.66, 3.2, 0.012);
      m.facets("glass", ([[1.03, 2.7], [1.3, 2.7], [1.3, 3.16], [1.03, 2.7], [1.3, 3.16], [1.03, 3.16]] as const).map(([q, y]): Vec3 => [t.X(x0 - 0.018), y, s * q]), [1, 0, 0]);
      panel("fitting", 0.99, 1.34, 3.2, 3.23, 0.16);
      if (std) annulus(t, "rail", x0 - 0.024, s * 1.165, 2.95, 0.125, 0.1, 12, 1);
      // the round one above it
      turned(t, "band", [[x0 - 0.035, 0.16], [x0 + 0.01, 0.16]], s * 0.7, 3.5, 12, [false, false]);
      annulus(t, "band", x0 - 0.035, s * 0.7, 3.5, 0.16, 0.13, 12, 1);
      disc(t, "glass", x0 - 0.025, s * 0.7, 3.5, 0.131, 12, 1);
    }
  });
  m.scope("cab plates", () => {
    for (const s of [-1, 1]) {
      const x = std ? 11.36 : 10.98;
      flankPlate(t, s, x, 2.38, z, NUMBERS[v], 0.125);
      t.sideBox("plate", s, x - (std ? 0.1 : 0.13), x + (std ? 0.1 : 0.13), std ? 2.1 : 2.03, 2.2, z - 0.004, z + 0.012);
      // the white line along the cab's foot
      t.sideBox("lining", s, x0, x1, 1.783, 1.845, z - 0.004, z + 0.012);
      for (const q of [x0 + 0.05, x1 - 0.09]) t.sideBox("seam", s, q, q + 0.014, 1.95, 3.34, z - 0.004, z + 0.005);
    }
  });
  m.scope("cab back", () => {
    // the open back: dark behind the corner posts and under the roof's edge
    const o: Pt[] = mirrored([[1.2, 1.98], [1.2, 3.3], [1.05, 3.5], [0.75, 3.66], [0.4, 3.75]]);
    m.facets("dark", o.slice(1, -1).flatMap((p, i): Vec3[] => [o[0]!, p, o[i + 2]!].map(([a, b]): Vec3 => [t.X(x1 + 0.006), b, a])), [-1, 0, 0]);
    t.box("black", x1 - 0.3, ENGINE - 0.03, 1.12, 1.2, -1.2, 1.2);
    t.box("black", x1 - 0.3, x1 - 0.02, 0.85, 1.79, -0.9, 0.9);
    t.box("fitting", x1, x1 + 0.02, 2.0, 2.9, -0.5, 0.5);
    t.box("black", x1 - 0.05, ENGINE - 0.008, 0.8, 1.0, -0.15, 0.15);
  });
  m.scope("cab roof", () => {
    // the ventilator on the ridge, the gutters along the eaves
    t.box("roof", x0 + 0.35, x1 - 0.25, 3.88, 3.985, -0.42, 0.42);
    for (const s of [-1, 1]) t.sideBox("fitting", s, x0 - 0.1, x1 + 0.1, 3.4, 3.425, 1.38, 1.46);
    if (!std) {
      // the roof carried on over the footplate to the tender
      const arch = (d: number): Pt[] => mirrored([[1.41, 3.42 - d], [1.24, 3.63 - d], [0.89, 3.81 - d], [0.47, 3.91 - d], [0, 3.94 - d]]);
      m.sweep("roof", "x", arch(0.05), t.X(12.28), arch(0), t.X(x1 + 0.119), true);
    }
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      const x = std ? 12.0 : 11.85;
      for (const q of [x - 0.2, x + 0.2]) t.sideBox("fitting", s, q - 0.015, q + 0.015, 0.4, 1.2, 1.18, 1.22);
      for (const y of [0.4, 0.72]) t.sideBox("fitting", s, x - 0.21, x + 0.21, y, y + 0.03, 1.12, 1.34);
      t.sideBox("fitting", s, x - 0.3, x + 0.3, 1.2, 1.24, 1.0, 1.36);
      // the long rail from the eaves down to the steps
      const r = std ? 12.34 : 11.72;
      pipe(t, "rail", [[r - 0.05, 3.2, s * 1.4], [r, 3.14, s * 1.41], [r, 1.6, s * 1.41], [r + 0.03, 1.3, s * 1.4], [r - 0.08, 0.95, s * 1.36], [r - 0.1, 0.55, s * 1.33]], 0.02, 5);
    }
  });
}

/** The cab side windows' sill and head. */
const WINDOW_Y = [2.72, 3.24] as const;

/** The kit's cab; the engine as drawn sets its own panes in their frames. */
const cabSpec = (k: Look, drawn: boolean): NonNullable<LocoSpec["cab"]> => ({
  x0: k.cab.x0, x1: k.cab.x1, half: CAB_HALF, roofY: 3.6,
  windows: (drawn ? [] : k.cab.windows).map(([x0, x1]) => ({ x0, x1, y0: WINDOW_Y[0], y1: WINDOW_Y[1] })),
});

/** The engine as drawn. */
export function d51Spec(v: D51Variant): LocoSpec {
  const k = LOOKS[v];
  return {
    title: "JNR D51", palette: d51Palette(v), heads: [0, ENGINE],
    beams: { front: false, rear: false },
    chimney: { x: 1.86, top: 3.98, r: 0.265, base: 3.3 },
    volumes: [casing(v)],
    frame: { x0: 0.98, x1: 12.2, top: 1.6 },
    cab: cabSpec(k, true),
    bogies: [{ x0: 0.5, x1: 1.2, y: 0.55 }, { x0: 9.6, x1: 10.55, y: 0.6 }],
    ownTruckFrames: true, drawOnTruckFrame: engineTruck,
    gear: d51Gear(),
    extras: (t) => {
      boiler(t, v, k);
      boilerFittings(t, v, k);
      front(t, v, k);
      below(t, v, k);
      cab(t, v, k);
      if (v === "namekuji") t.m.scope("casing hatches", () => { for (const s of [-1, 1]) for (const x of [4.45, 4.85]) sideField(t, "dark", s, [[x, 3.36], [x + 0.13, 3.36], [x + 0.13, 3.42], [x, 3.42]], 0.506); });
    },
  };
}

/** The engine as the distant model's adapter (lodSteam.ts) reads it. */
export function d51Lod(v: D51Variant): LocoSpec {
  const k = LOOKS[v];
  const c = casing(v).plan;
  const [a, b] = [c[0]![0], c[c.length - 1]![0]];
  return {
    title: "JNR D51", palette: d51Palette(v), heads: [0, ENGINE],
    beams: { front: false, rear: false },
    boiler: { x0: BOILER.x0 - 0.1, x1: k.cab.x0, y: BOILER.y, r: BOILER.r - 0.02, smokebox: BOILER.sb - BOILER.x0 + 0.1 },
    chimney: { x: 1.86, top: 3.98, r: 0.28 },
    domes: [{ x: (a + b) / 2, top: v === "standard" ? 3.95 : 3.84, r: 0.5, len: b - a }],
    runningBoard: { profile: board(k), half: HALF, valance: 0.05, valanceMat: "lining" },
    frame: { x0: 0.6, x1: 12.2, top: 1.6 },
    cab: cabSpec(k, false),
    deflectors: { outlines: [[[FOOT.x, 1.4], [BEND, RB], [2.36, RB], [2.36, 3.2], [0.92, 3.2], [FOOT.x, 2.76]]], z: HALF },
    gear: { wheels: D51_WHEELS, engines: [D51_ENGINE], cylinderZ: 1.05, reference: 3, wheelMaterial: "wheel" },
  };
}
