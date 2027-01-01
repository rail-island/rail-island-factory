// What the JNR DD51 stands on (jnrDd51.ts): the running board and side sills, the end beams with
// their lamps, jumpers, hoses, rails, steps and the deep plough, the tanks and battery boxes, and
// the three bogies - two powered DT113 with their sand boxes, the idle TR106 in the middle.
// Measured with the solved cameras (assets/jnr-dd51/SOURCES.md). Metres, rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { DECK, pipe, stub } from "./jnrDd51Body.ts";
import type { Dd51Livery } from "./jnrDd51.ts";

/** The end beam's face, its half width and its foot. */
export const BEAM = { x: 8.56, half: 1.25, foot: 0.605 };
/** The coupler's face: half the length over couplers. */
export const COUPLER = 9.0;
/** The side sill: the painted edge over the black web. */
export const SILL = { x1: 8.24, half: 1.225, edge: 1.07, foot: 0.89 };
/** The DT113's pivot and wheelbase, the TR106's wheelbase, the wheels. */
export const TRUCK = { x: 6.1, base: 2.2, midBase: 1.6, wheelR: 0.43 };
/** The boxes between the bogies: batteries and fuel. */
export const TANK = { x0: 1.63, x1: 3.29, foot: 0.19, half: 1.3 };
const PLOUGH = { top: 0.56, foot: 0.1 };

/** One end's frame, beam and fittings (the +X end). */
export function underHalf(m: MeshBuilder, l: Dd51Livery): void {
  m.scope("sill", () => sill(m, l));
  m.scope("end beam", () => endBeam(m, l));
  m.scope("plough", () => plough(m));
  m.scope("steps", () => steps(m, l));
  m.scope("end rails", () => endRails(m, l));
  m.scope("tank", () => tank(m));
  m.scope("pipes", () => pipes(m, l));
}

function sill(m: MeshBuilder, l: Dd51Livery): void {
  // the right-hand sill whole, the left one with the turned half; the deck plate of this half
  const { x1, half, edge, foot } = SILL;
  block(m, l.edge, -x1, x1, edge, DECK, half - 0.1, half);
  block(m, "ddFrame", -x1 + 0.02, x1 - 0.02, foot, edge, half - 0.09, half - 0.045);
  block(m, "ddFrame", -x1 + 0.02, x1 - 0.02, foot - 0.02, foot + 0.005, half - 0.16, half - 0.01);
  block(m, "ddWalk", 0, BEAM.x - 0.07, DECK - 0.05, DECK - 0.004, -half + 0.09, half - 0.09);
  block(m, "ddFrame", 0, x1, 0.98, DECK - 0.05, -0.9, 0.9);
  // the main frame between the wheels, which closes the view through under the running board
  block(m, "ddFrame", 0, x1, 0.74, 0.985, -0.5, 0.5);
  // the end platform's corners, outside the sill's end
  block(m, "ddWalk", x1, BEAM.x - 0.05, DECK - 0.03, DECK - 0.006, half - 0.09, half);
  block(m, "ddWalk", x1, BEAM.x - 0.05, DECK - 0.03, DECK - 0.006, -half, -half + 0.09);
}

function endBeam(m: MeshBuilder, l: Dd51Livery): void {
  const { x, half, foot } = BEAM, t = 0.06;
  // the thick plate with its cut-out round the coupler and its rounded lower corners
  const plates: Ring[] = [
    [[-0.34, 1.0], [0.34, 1.0], [0.34, DECK], [-0.34, DECK]],
    ...[1, -1].map((s): Ring => {
      const q: Ring = [[0.34, foot], [half - 0.09, foot], [half, foot + 0.09], [half, DECK], [0.34, DECK]];
      return q.map(([z, y]): [number, number] => [s * z, y]);
    }),
  ];
  m.scope("plate", () => {
    for (const q of plates) m.sweep(l.beam, "x", q, x - t, q, x);
    block(m, l.beam, x, x + 0.025, DECK - 0.055, DECK - 0.012, -0.5, 0.5);
    block(m, "ddFrame", 8.3, x - t + 0.005, PLOUGH.top - 0.05, 0.99, -0.95, -0.35);
    block(m, "ddFrame", 8.3, x - t + 0.005, PLOUGH.top - 0.05, 0.99, 0.35, 0.95);
    block(m, "ddFrame", 8.2, 8.32, 0.45, 1.0, -0.9, 0.9);
    for (const s of [-1, 1]) for (const [z, y] of [[0.44, 1.05], [1.19, 1.1], [1.19, 0.76], [0.88, 0.67]] as const) stub(m, l.beam, (r) => ngon(5, r, 0, s * z, y), x - 0.005, 0.018, x + 0.015, 0.014);
  });
  m.scope("tail lamps", () => {
    for (const s of [-1, 1]) {
      const c = (r: number): Ring => ngon(10, r, 0, s * 0.985, 1.015);
      stub(m, l.beam, c, x - 0.01, 0.108, x + 0.075, 0.1);
      stub(m, "black", c, x + 0.07, 0.084, x + 0.079, 0.084);
      stub(m, "lampRed", c, x + 0.075, 0.072, x + 0.092, 0.05);
    }
  });
  m.scope("jumpers", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.66;
      block(m, "ddLid", x - 0.01, x + 0.09, 1.0, 1.24, z - 0.085, z + 0.085);
      stub(m, l.beam, (r) => ngon(8, r, 0, z, 1.1), x + 0.085, 0.082, x + 0.13, 0.066);
      block(m, "ddDark", x + 0.02, x + 0.1, 1.24, 1.28, z - 0.07, z + 0.07);
      block(m, "ddDark", x - 0.01, x + 0.05, 0.92, 1.0, z - 0.04, z + 0.04);
    }
  });
  m.scope("coupler", () => {
    const y = 0.88;
    block(m, "ddFrame", 8.3, 8.74, y - 0.12, y + 0.06, -0.11, 0.11);
    // the head and its knuckle, chamfered
    const head: Ring = [[8.72, -0.13], [8.72, 0.13], [COUPLER - 0.06, 0.13], [COUPLER - 0.003, 0.07], [COUPLER - 0.003, -0.11], [COUPLER - 0.05, -0.15]];
    m.prism(l.coupler, head, y - 0.19, y + 0.16);
    m.cap(l.coupler, head, y - 0.19, false);
    block(m, l.coupler, 8.78, COUPLER - 0.02, y - 0.12, y + 0.1, 0.125, 0.235);
    block(m, l.coupler, 8.8, COUPLER - 0.07, y - 0.08, y + 0.06, -0.21, -0.14);
    block(m, "ddFrame", COUPLER - 0.055, COUPLER, y - 0.16, y + 0.13, -0.02, 0.0);
    // the lever over the head
    pipe(m, "ddDark", [[x + 0.05, 1.12, -0.95], [x + 0.05, 1.12, -0.1], [x + 0.12, 1.1, 0], [8.8, 1.03, 0]], 0.012, 4);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      // the brake pipe with its white cock, and the main reservoir pipe further out
      for (const [z, mat] of [[0.47, "ddWhite"], [0.8, "ddDark"]] as const) {
        m.rod("ddDark", [x - 0.01, 0.77, s * z], [x + 0.08, 0.77, s * z], 0.03, 5, false);
        block(m, mat, x + 0.05, x + 0.13, 0.71, 0.79, s * z - 0.035, s * z + 0.035);
        pipe(m, "rubber", [[x + 0.1, 0.73, s * z], [x + 0.14, 0.58, s * (z + 0.03)], [x + 0.13, 0.4, s * (z + 0.1)], [x + 0.08, 0.28, s * (z + 0.17)]], 0.027);
        m.rod("ddHousing", [x + 0.083, 0.29, s * (z + 0.166)], [x + 0.07, 0.25, s * (z + 0.185)], 0.032, 5);
      }
    }
  });
}
/** The deep plough: a shallow prow at the centre line, its wings swept back behind the steps. */
function plough(m: MeshBuilder): void {
  const { top, foot } = PLOUGH;
  const row = (y: number, back: number, wide: number): Vec3[] => [[8.44 - back, y, 0], [8.36 - back, y, wide * 0.78], [7.98 - back, y, wide]];
  const hi = row(top, 0, 1.3), lo = row(foot, 0.03, 1.08);
  const t = 0.05;
  for (const s of [1, -1])
    for (let i = 1; i < 3; i++) {
      const f = (p: Vec3): Vec3 => [p[0], p[1], s * p[2]];
      m.slab("ddPlough", [f(lo[i - 1]!), f(lo[i]!), f(hi[i]!), f(hi[i - 1]!)], [-t, 0, 0]);
    }
  // its stays and the joint down the middle
  block(m, "ddFrame", 8.437, 8.455, foot + 0.06, top - 0.03, -0.03, 0.03);
  m.sweep("ddFrame", "z", [[8.42, top - 0.02], [8.42, top + 0.02], [8.2, top + 0.02], [8.2, top - 0.02]], -0.95, [[8.42, top - 0.02], [8.42, top + 0.02], [8.2, top + 0.02], [8.2, top - 0.02]], 0.95);
}

function steps(m: MeshBuilder, l: Dd51Livery): void {
  for (const s of [-1, 1]) {
    const zo = 1.235, zi = 0.98;
    // three treads at the corner, white along their edges, hung on two white straps
    for (const [y, a, b] of [[0.9, 8.06, 8.5], [0.64, 8.06, 8.5], [0.385, 8.03, 8.62]] as const) {
      block(m, "ddFrame", a, b, y - 0.03, y, ...side(s, zi, zo - 0.001));
      m.facets(l.step, [[a, y - 0.03, s * zo], [b, y - 0.03, s * zo], [b, y + 0.004, s * zo], [a, y - 0.03, s * zo], [b, y + 0.004, s * zo], [a, y + 0.004, s * zo]], [0, 0, s]);
      m.facets(l.step, [[a, y + 0.004, s * zo], [b, y + 0.004, s * zo], [b, y + 0.004, s * (zo - 0.035)], [a, y + 0.004, s * zo], [b, y + 0.004, s * (zo - 0.035)], [a, y + 0.004, s * (zo - 0.035)]], [0, 1, 0]);
    }
    m.rod(l.step, [8.05, 0.63, s * (zo - 0.01)], [8.04, 0.38, s * (zo - 0.01)], 0.013, 4, false);
    m.rod(l.step, [8.06, 0.9, s * (zo - 0.01)], [8.06, 0.63, s * (zo - 0.01)], 0.013, 4, false);
    m.rod(l.step, [8.49, 0.9, s * (zo - 0.01)], [8.49, 0.63, s * (zo - 0.01)], 0.013, 4, false);
    m.rod(l.step, [8.61, 0.385, s * (zo - 0.01)], [8.52, 0.66, s * (zo - 0.06)], 0.013, 4, false);
    block(m, "ddFrame", 8.05, 8.08, 0.385, 1.06, ...side(s, zi, zi + 0.03));
  }
}

function endRails(m: MeshBuilder, l: Dd51Livery): void {
  const x = 8.74;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      // the tall loop: out from the beam's corner, sloping in to the top bar, down beside the gangway
      pipe(m, l.rails, [[8.55, 0.85, s * 1.2], [x, 0.85, s * 1.24], [x, 0.92, s * 1.33], [x, 1.2, s * 1.33], [x, 2.12, s * 0.99], [x, 2.185, s * 0.92], [x, 2.185, s * 0.45], [x, 2.13, s * 0.385], [x, 1.13, s * 0.385], [8.66, 1.05, s * 0.385], [8.55, 1.05, s * 0.385]], 0.022);
      pipe(m, l.rails, [[x, 2.185, s * 0.825], [x, 1.13, s * 0.825], [8.66, 1.05, s * 0.825], [8.55, 1.05, s * 0.825]], 0.02);
      // the tall grab loop on the running board beside the radiator
      pipe(m, l.rails, [[7.42, DECK, s * 1.15], [7.42, 1.24, s * 1.15], [7.34, 1.38, s * 1.17], [7.34, 2.18, s * 1.17], [7.39, 2.235, s * 1.17], [7.58, 2.235, s * 1.17], [7.63, 2.18, s * 1.17], [7.63, 1.38, s * 1.17], [7.71, 1.24, s * 1.15], [7.71, DECK, s * 1.15]], 0.02);
      for (const xx of [7.42, 7.71]) m.prism(l.rails, ngon(6, 0.04, 0, xx, s * 1.15), DECK, DECK + 0.05);
    });
  m.scope("low rail", () => {
    const z: Array<readonly [number, number]> = [[1.0, 1.18], [1.25, 1.18], [1.3, 1.11], [1.3, 0.65], [1.23, 0.2], [1.21, 0]];
    const pts: Vec3[] = z.map(([y, zz]): Vec3 => [8.62, y, zz]);
    for (let i = z.length - 2; i >= 0; i--) pts.push([8.62, z[i]![0], -z[i]![1]]);
    pipe(m, l.lowRail, pts, 0.016, 4);
    for (const zz of [-1.02, -0.5, 0.5, 1.02]) m.slab(l.beam, [[8.555, 1.1, zz - 0.006], [8.555, 1.33, zz - 0.006], [8.64, 1.33, zz - 0.006], [8.64, 1.2, zz - 0.006]], [0, 0, 0.012]);
  });
  m.scope("lamp bracket", () => {
    // right of the gangway (seen from the cab): the plate for the marker lamps with its two holders, the crossbar
    if (l.marker) block(m, l.bracket, x - 0.012, x + 0.03, 1.73, 1.88, 0.37, 0.84);
    if (l.marker) for (const z of [0.45, 0.75]) m.rod(l.bracket, [x + 0.01, 1.87, z], [x + 0.03, 1.97, z + (z > 0.6 ? 0.05 : -0.05)], 0.042, 6);
    block(m, l.bracket, x - 0.014, x + 0.034, 1.48, 1.54, 0.37, 0.93);
    pipe(m, l.rails, [[x, 1.74, 0.64], [x, 1.56, 0.66], [x, 1.42, 0.72], [x, 1.2, 0.72], [8.6, 1.12, 0.72]], 0.018);
  });
  m.scope("jumper plug", () => {
    // on the other side: the heating jumper's dummy socket, its pipe and the cable looped down
    if (l.marker) block(m, l.bracket, x - 0.012, x + 0.025, 1.76, 1.93, -0.84, -0.37);
    m.sweep(l.bracket, "x", ngon(8, 0.1, 0, -0.68, 1.84), x + 0.02, ngon(8, 0.075, 0, -0.68, 1.84), x + 0.13);
    m.rod(l.bracket, [x + 0.07, 1.78, -0.68], [x + 0.07, 1.58, -0.67], 0.06, 8);
    pipe(m, l.doorRail, [[x + 0.05, 1.6, -0.66], [x + 0.05, 1.48, -0.63], [x + 0.02, 1.43, -0.5], [x, 1.38, -0.45], [x - 0.02, 1.08, -0.45]], 0.02);
  });
  if (l.marker) m.scope("chain", () => {
    const y = [2.12, 2.03, 1.96, 1.935, 1.96, 2.03, 2.12];
    for (let i = 1; i < y.length; i++) m.rod("ddHousing", [x, y[i - 1]!, -0.385 + (i - 1) * 0.1283], [x, y[i]!, -0.385 + i * 0.1283], 0.008, 3, false);
  });
}

function tank(m: MeshBuilder): void {
  const { x0, x1, foot, half } = TANK;
  // the box filling the space between the bogies, cut away at its lower corners
  const sec = (d: number): Ring => [[-half + d, 0.76], [-half + d, 0.4], [-half + 0.27, foot + d], [half - 0.27, foot + d], [half - d, 0.4], [half - d, 0.76]];
  m.sweep("ddTank", "x", sec(0.02), x0, sec(0), x0 + 0.06);
  m.sweep("ddTank", "x", sec(0), x0 + 0.06, sec(0), x1 - 0.06, false);
  m.sweep("ddTank", "x", sec(0), x1 - 0.06, sec(0.02), x1);
  block(m, "ddFrame", x0 + 0.05, x1 - 0.05, 0.755, 1.0, -1.1, 1.1);
  for (const s of [-1, 1]) {
    // the hangers, two doors and their catches
    for (const x of [1.9, 2.85]) {
      block(m, "ddFrame", x - 0.11, x + 0.11, 0.7, 0.93, ...side(s, 1.08, half + 0.02));
      const z = s * (half + 0.006);
      for (const d of [-0.07, 0.05]) m.facets("ddLid", [[x + d, 0.42, z], [x + d + 0.02, 0.42, z], [x + d + 0.02, 0.72, z], [x + d, 0.42, z], [x + d + 0.02, 0.72, z], [x + d, 0.72, z]], [0, 0, s]);
    }
    block(m, "ddFrame", x0 + 0.02, x1 - 0.02, 0.74, 0.775, ...side(s, 1.0, half + 0.01));
  }
  // the air reservoirs and the cardan shaft between the tank and the powered bogie
  for (const s of [-1, 1]) m.sweep("ddTank", "x", ngon(10, 0.17, 0, s * 0.95, 0.73), 3.4, ngon(10, 0.17, 0, s * 0.95, 0.73), 4.16);
  m.sweep("ddFrame", "x", ngon(8, 0.09, 0, 0, 0.62), 1.2, ngon(8, 0.09, 0, 0, 0.62), 4.4);
}

function pipes(m: MeshBuilder, l: Dd51Livery): void {
  // the air pipe under the right sill, dropping between the bogies; the left one comes with the turned half
  const z = 1.215;
  pipe(m, l.pipe, [[-7.95, 0.845, z], [-4.5, 0.845, z], [-3.95, 0.8, z + 0.1], [3.95, 0.8, z + 0.1], [4.5, 0.845, z], [8.02, 0.845, z]], 0.017, 5);
  for (const x of [-7, -5.3, 5.3, 7]) block(m, "ddFrame", x - 0.02, x + 0.02, 0.83, 0.9, z - 0.03, z + 0.01);
}

// ---------------------------------------------------------------------------
// The bogies

/** A DT113 (powered, a final drive on each axle, sand boxes before and behind each wheel) or the idle TR106. */
export function bogie(m: MeshBuilder, xc: number, base: number, powered: boolean): void {
  m.bogie(() => {
    const N = 18, R = TRUCK.wheelR, ay = R * Math.cos(Math.PI / N), h = base / 2;
    for (const dx of [-h, h])
      m.scope("wheelset", () => {
        const x = xc + dx;
        m.sweep("steel", "z", ngon(6, 0.08, 0, x, ay), -0.9, ngon(6, 0.08, 0, x, ay), 0.9, false);
        for (const s of [-1, 1]) {
          const [a, b] = side(s, 0.665, 0.8);
          m.sweep("steel", "z", ngon(N, R, 0, x, ay), a, ngon(N, R, 0, x, ay), b);
          const [c, d] = side(s, 0.795, 0.825);
          m.sweep("wheel", "z", ngon(12, R * 0.82, 0, x, ay), c, ngon(12, R * 0.82, 0, x, ay), d);
        }
      });
    const end = h + 0.56;
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right frame" : "left frame", () => {
        // the pressed side frame: a deep beam, its horns standing either side of each axle box
        block(m, "bogie", xc - end, xc + end, 0.6, 0.84, ...side(s, 0.9, 1.0));
        block(m, "bogie", xc - h + 0.3, xc + h - 0.3, 0.42, 0.62, ...side(s, 0.91, 0.99));
        for (const dx of [-h, h]) {
          const x = xc + dx;
          for (const d of [-0.24, 0.24]) {
            block(m, "bogie", x + d - 0.05, x + d + 0.05, 0.24, 0.62, ...side(s, 0.915, 1.01));
            m.rod("spring", [x + d * 0.52, ay + 0.08, s * 1.04], [x + d * 0.52, 0.81, s * 1.04], 0.075, 5);
          }
          m.sweep("bogie", "z", ngon(8, 0.15, Math.PI / 8, x, ay), side(s, 0.83, 1.07)[0], ngon(8, 0.15, Math.PI / 8, x, ay), side(s, 0.83, 1.07)[1]);
          // the brake block on the tread, hung from the frame
          const d = dx > 0 ? -1 : 1;
          block(m, "ddFrame", x + d * (R + 0.045) - 0.03, x + d * (R + 0.045) + 0.03, 0.3, 0.66, ...side(s, 0.68, 0.79));
        }
        // the bolster's air spring and the brake cylinder
        m.prism("ddTank", ngon(10, 0.19, 0, xc, s * 1.02), 0.62, 0.96);
        block(m, "bogie", xc - 0.28, xc + 0.28, 0.5, 0.64, ...side(s, 0.99, 1.14));
        if (powered)
          m.scope("sand boxes", () => {
            for (const dx of [-h - 0.4, -h + 0.4, h - 0.4, h + 0.4]) sandBox(m, xc + dx, s);
          });
      });
    m.scope("cross members", () => {
      block(m, "bogie", xc - 0.3, xc + 0.3, 0.5, 0.86, -0.9, 0.9);
      for (const d of [-end + 0.07, end - 0.07]) block(m, "bogie", xc + d - 0.06, xc + d + 0.06, 0.6, 0.78, -0.9, 0.9);
      // the final drives (or the idle bogie's brake beams) round the axles
      if (powered) for (const dx of [-h, h]) block(m, "ddTank", xc + dx - 0.3, xc + dx + 0.3, 0.17, 0.72, -0.36, 0.36);
      else for (const dx of [-h, h]) block(m, "ddTank", xc + dx - 0.12, xc + dx + 0.12, 0.28, 0.6, -0.5, 0.5);
    });
  });
}

/** A sand box: its lid sloping outward, its foot cut back under it. */
function sandBox(m: MeshBuilder, x: number, s: number): void {
  const w = 0.2;
  const q: Ring = [[0.99, 0.7], [1.03, 0.7], [1.25, 0.63], [1.25, 0.36], [1.03, 0.2], [0.99, 0.2]];
  const ring: Ring = q.map(([z, y]): [number, number] => [s * z, y]);
  m.sweep("ddTank", "x", ring, x - w, ring, x + w);
  // the lid, a shade lighter for its dust
  m.slab("ddLid", [[x - w - 0.012, 0.706, s * 1.03], [x + w + 0.012, 0.706, s * 1.03], [x + w + 0.012, 0.632, s * 1.268], [x - w - 0.012, 0.632, s * 1.268]], [0, -0.016, 0]);
  m.facets("ddLid", [[x - 0.03, 0.5, s * 1.255], [x + 0.03, 0.5, s * 1.255], [x + 0.03, 0.58, s * 1.255], [x - 0.03, 0.5, s * 1.255], [x + 0.03, 0.58, s * 1.255], [x - 0.03, 0.58, s * 1.255]], [0, 0, s]);
}
