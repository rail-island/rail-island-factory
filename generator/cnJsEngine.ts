// The body of the China Railways JS's engine (cnJs.ts): the bolted smokebox front with its dished
// door, the headlamp over the number plate, the red front board, the skyline casing - an open trough
// round the chimney, a long cover behind it -, the pipework and valves along the boiler, and what
// fills the space from the running board down: steam pipes, reservoirs, frames, firebox and ash pan.
//
// Lengths are metres from the front coupler face, y up from the rail top. They are read through
// cameras fitted together over the published axles and the points the photographs of JS 6500, 6499,
// 8010, 8401 and 8419 share (assets/cr-js/SOURCES.md); what two of them see agrees within 0.1 m.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { coupler, figures, headlamp, onEnd, onSide } from "./cnQjParts.ts";
import { BEAM, BUREAU, DEPOT, END, JIANSHE, JS_NUMBER, OUT, RB, annulus, disc, hanzi, jsBeam, jsEmblem, jsPilot, pipe, sideField, sidePlate, turned, visor } from "./cnJsParts.ts";

type P3 = readonly [number, number, number];

/** The boiler's axis and cladding radius; the smokebox, its front 0.25 m ahead of the pony truck's axle. */
export const BOILER = { y: 2.98, r: 0.96 };
export const SMOKE = { x0: 1.3, x1: 3.87, r: 1.02 };
/** The cab, its side sheets hanging below the running board; the round roof from the eaves. */
export const CAB = { x0: 11.5, x1: 13.86, foot: 1.78, eaves: 3.6 };
export const CAB_HALF: Pt[] = [[1.55, CAB.foot], [1.55, CAB.eaves], [1.43, 3.88], [1.1, 4.12], [0.6, 4.27], [0, 4.32]];
/** The three side windows and the door's (x0, x1, y0, y1). */
export const CAB_WINDOWS: ReadonlyArray<readonly [number, number, number, number]> = [[11.63, 12.05, 2.74, 3.42], [12.16, 12.56, 2.74, 3.42], [12.65, 13.05, 2.74, 3.42], [13.23, 13.65, 2.84, 3.4]];
/** The casing: 1 m wide, the trough's sides at the class's 4.711 m, a step, the slope down to the long cover. */
export const CASING = { x0: 1.33, step: 3.15, slope: 3.95, x1: 7.22, half: 0.5, foot: 3.72, top: 4.71, cover: 4.42 };
/** The front stairs from the deck to the running board. */
const STAIR: readonly [Pt, Pt] = [[0.85, 1.18], [1.95, RB]];

// --- the smokebox front ---

function smokeboxFront(t: Steam): void {
  const m = t.m;
  const { x0, x1, r } = SMOKE;
  const y = BOILER.y;
  m.scope("smokebox", () => {
    turned(t, "smokebox", [[x0, r], [x1, r]], 0, y, 28, [false, false]);
    // the strap at its rear, the spark arrester's bolts
    turned(t, "seam", [[x1 - 0.06, r + 0.014], [x1 + 0.02, r + 0.014]], 0, y, 28, [false, true]);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const a = (18 + 7 * (k % 2)) * (Math.PI / 180), x = 3.3 + 0.2 * Math.floor(k / 2);
      const c: P3 = [x, y + (r + 0.01) * Math.sin(a), s * (r + 0.01) * Math.cos(a)];
      t.box("seam", c[0] - 0.02, c[0] + 0.02, c[1] - 0.02, c[1] + 0.02, c[2] - 0.025, c[2] + 0.025);
    }
    for (const s of [-1, 1]) t.cylZ("red", 3.5, y + 0.04, Math.min(s * r, s * (r + 0.09)), Math.max(s * r, s * (r + 0.09)), 0.07, 8);
    // the saddle between the cylinders
    t.section("black", 1.5, 3.6, mirrored([[0.62, 1.1], [0.62, 1.7], [0.9, 2.0], [0.9, 2.4]]));
  });
  m.scope("smokebox front", () => {
    disc(t, "smokebox", x0, 0, y, r, 28, 1);
    // the row of bolts round the rim, proud of the plate
    const N = 26;
    for (let k = 0; k < N; k++) {
      const a = ((k + 0.5) * 2 * Math.PI) / N;
      const [z, h] = [Math.cos(a) * (r - 0.055), y + Math.sin(a) * (r - 0.055)];
      // a pyramid of four faces
      const w = 0.026;
      const P = (i: number): Vec3 => [t.X(x0), h + (i === 0 ? w : i === 2 ? -w : 0), z + (i === 1 ? w : i === 3 ? -w : 0)];
      for (const [i, j, ny, nz] of [[0, 1, 1, 1], [1, 2, -1, 1], [2, 3, -1, -1], [3, 0, 1, -1]] as const) m.facets("black", [[t.X(x0 - 0.024), h, z], P(i), P(j)], [1, ny, nz]);
    }
    // the dished ring and the round door in it, its dogs, the two hinge straps on the left
    turned(t, "door", [[x0 - 0.002, 0.63], [x0 - 0.05, 0.56], [x0 - 0.09, 0.49]], 0, y - 0.02, 24, [false, false]);
    annulus(t, "door", x0 - 0.09, 0, y - 0.02, 0.49, 0.43, 24, 1);
    turned(t, "smokebox", [[x0 - 0.085, 0.44], [x0 - 0.13, 0.44], [x0 - 0.17, 0.34], [x0 - 0.18, 0.12]], 0, y - 0.02, 20, [false, true]);
    for (let k = 0; k < 10; k++) {
      const a = ((k + 0.5) * Math.PI) / 5;
      const Q = (x: number, q: number): Vec3 => [t.X(x), y - 0.02 + q * Math.sin(a), q * Math.cos(a)];
      m.rod("seam", Q(x0 - 0.08, 0.5), Q(x0 - 0.17, 0.42), 0.03, 4);
    }
    for (const dy of [0.22, -0.26]) {
      t.box("fitting", x0 - 0.21, x0 - 0.12, y + dy - 0.035, y + dy + 0.035, -0.6, -0.18);
      t.cylY("fitting", x0 - 0.14, -0.6, y + dy - 0.09, y + dy + 0.09, 0.05, 6);
    }
    // the hinges the whole front swings on: two stacks of plates at the left edge
    for (const h of [3.42, 2.5]) {
      for (const k of [-0.11, 0, 0.11]) {
        m.slab("black", ([[x0 - 0.07, -0.78], [x0 - 0.07, -1.0], [x0 + 0.0, -1.2], [x0 + 0.22, -1.2], [x0 + 0.3, -0.92]] as const).map(([x, z]): Vec3 => [t.X(x), h + k + 0.02, z]), [0, -0.04, 0]);
      }
      t.cylY("seam", x0 + 0.03, -1.11, h - 0.16, h + 0.16, 0.055, 7);
      t.box("black", x0 + 0.1, x0 + 0.2, h - 0.12, h + 0.12, -1.16, -0.92);
    }
    // the white rail low across the front
    pipe(t, "white", [[x0 + 0.01, 2.36, 0.62], [x0 - 0.1, 2.36, 0.6], [x0 - 0.1, 2.36, -0.6], [x0 + 0.01, 2.36, -0.62]], 0.022, 5);
  });
  m.scope("lamp bracket", () => {
    // the wedge the lamp stands on, wholly above and behind the plate; the junction box, the cable
    for (const z of [-0.17, 0.17]) m.slab("black", [[t.X(1.15), 3.03, z - 0.012], [t.X(0.66), 3.03, z - 0.012], [t.X(0.66), 2.99, z - 0.012], [t.X(1.15), 2.74, z - 0.012]], [0, 0, 0.024]);
    t.box("black", 0.64, 1.16, 3.03, 3.055, -0.2, 0.2);
    t.box("black", 1.0, 1.2, 3.06, 3.42, -0.16, 0.16);
    pipe(t, "seam", [[1.05, 3.2, -0.16], [1.12, 2.98, -0.36], [1.16, 2.6, -0.4]], 0.02, 4);
  });
  headlamp(t, 1, 0.56, 3.275, 0.205, 0.48);
  visor(t, 0.6, 3.275, 0.236, 0.3);
  m.scope("number plate", () => {
    // 0.62 m wide, white-edged, hung from the bracket's lip clear below the lamp
    t.box("plateText", 0.6, 0.62, 2.775, 2.985, -0.315, 0.315);
    t.box("plate", 0.592, 0.61, 2.79, 2.97, -0.3, 0.3);
    onEnd(t, "plateText", 1, 0.586, 2.88, figures(JS_NUMBER, 0, 0.13));
    for (const z of [-0.12, 0.12]) t.box("black", 0.612, 0.68, 2.95, 3.035, z - 0.02, z + 0.02);
  });
}

// --- boiler, casing and what stands on them ---

const skin = (a: number, off: number): readonly [number, number] => [BOILER.y + (BOILER.r + off) * Math.sin((a * Math.PI) / 180), (BOILER.r + off) * Math.cos((a * Math.PI) / 180)];
function hoop(t: Steam, mt: string, s: number, xa: number, xb: number, a: number, b: number, off: number, r: number, k = 4): void {
  const pts = Array.from({ length: k + 1 }, (_, i): P3 => { const [y, z] = skin(a + ((b - a) * i) / k, off); return [xa + ((xb - xa) * i) / k, y, s * z]; });
  pipe(t, mt, pts, r, 4);
}

/** A flat strip or frame on a side sheet, from x0 to x1 and y0 to y1 at z. */
const strip = (t: Steam, s: number, x0: number, x1: number, y0: number, y1: number, z: number): void => sideField(t, "seam", s, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z);

/** The five-pointed star at the casing's front, r the points' radius. */
function star(t: Steam, x: number, y: number, r: number): void {
  const at = (a: number, k: number): Vec3 => [t.X(x), y + Math.sin(a) * k, -Math.cos(a) * k];
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / 5;
    t.m.facets("red", [at(a, 0), at(a - Math.PI / 5, r * 0.4), at(a, r), at(a, 0), at(a, r), at(a + Math.PI / 5, r * 0.4)], [1, 0, 0]);
  }
}

function casing(t: Steam): void {
  const m = t.m;
  const { x0, step, slope, x1, half, foot, top, cover } = CASING;
  m.scope("chimney trough", () => {
    // the side sheets stand higher than the front one; the dark floor, the chimney's rim in it
    for (const s of [-1, 1]) {
      sidePlate(t, "sheet", s, [[x0, foot], [step, foot], [step, top - 0.02], [x0 + 0.02, top]], half - 0.03, half);
      strip(t, s, x0 + 0.5, x0 + 0.52, foot + 0.1, top - 0.04, half + 0.006);
    }
    m.slab("sheet", [[t.X(x0 + 0.01), foot, -half + 0.03], [t.X(x0 + 0.01), foot, half - 0.03], [t.X(x0 + 0.04), 4.56, half - 0.03], [t.X(x0 + 0.04), 4.56, -half + 0.03]], [-0.03, 0, 0]);
    t.box("dark", x0 + 0.05, step + 0.01, 4.46, 4.52, -half + 0.035, half - 0.035);
    star(t, x0 + 0.004, 4.2, 0.19);
  });
  m.scope("chimney", () => {
    m.emit("smoke", [t.X(2.8), 4.75, 0], 0.26);
    t.cylY("smokebox", 2.8, 0, 4.5, 4.7, 0.27, 14, false);
    t.cylY("smokebox", 2.8, 0, 4.69, 4.742, 0.32, 14);
    t.cylY("dark", 2.8, 0, 4.73, 4.748, 0.25, 14);
  });
  m.scope("skyline casing", () => {
    const sec = (h: number): Pt[] => mirrored([[half, foot], [half, h - 0.12], [half - 0.04, h - 0.04], [half - 0.13, h]]);
    m.sweep("paint", "x", sec(cover), t.X(slope), sec(4.62), t.X(step), true);
    m.sweep("paint", "x", sec(cover - 0.04), t.X(x1 - 0.2), sec(cover), t.X(slope), false);
    m.sweep("paint", "x", sec(cover - 0.22), t.X(x1), sec(cover - 0.04), t.X(x1 - 0.2), true);
    for (const x of [4.45, 5.75]) for (const s of [-1, 1]) strip(t, s, x, x + 0.02, foot + 0.1, cover - 0.16, half + 0.006);
    for (const s of [-1, 1]) {
      // the works plate, red with its white border
      const oct = (d: number): Pt[] => [[6.26, 4.02 + d], [6.86, 4.02 + d], [6.92 - d, 4.09], [6.92 - d, 4.23], [6.86, 4.3 - d], [6.26, 4.3 - d], [6.2 + d, 4.23], [6.2 + d, 4.09]];
      sideField(t, "plateText", s, oct(0), half + 0.012);
      sideField(t, "plate", s, oct(0.022), half + 0.016);
      for (const [x, y] of [[6.36, 4.17], [6.42, 4.1]] as const) sideField(t, "plateText", s, [[x, y], [13.12 - x, y], [13.12 - x, y + 0.035], [x, y + 0.035]], half + 0.02);
      // the white rail over the cover and down onto the boiler
      pipe(t, "white", [[6.1, cover + 0.05, s * 0.44], [4.95, cover + 0.05, s * 0.46], [5.08, 4.2, s * 0.56], [5.1, 3.76, s * 0.74], [5.5, 3.66, s * 0.78]], 0.02, 4);
    }
  });
}

function boiler(t: Steam): void {
  const m = t.m;
  const { y, r } = BOILER;
  m.scope("barrel", () => turned(t, "paint", [[SMOKE.x1, r], [CAB.x0 + 0.01, r]], 0, y, 26, [false, false]));
  m.scope("boiler bands", () => {
    for (const x of [4.75, 8.9, 10.3]) turned(t, "seam", [[x - 0.025, r + 0.01], [x + 0.025, r + 0.01]], 0, y, 26, [false, false]);
  });
  casing(t);
  m.scope("boiler handrails", () => {
    for (const s of [-1, 1]) {
      // from the deck up beside the smokebox, then back along the boiler to the cab
      const [h, z] = skin(24, 0.08);
      pipe(t, "white", [[0.74, BEAM.y1, s * 1.06], [0.74, 2.36, s * 1.06], [0.8, 2.46, s * 1.06], [2.1, h - 0.03, s * (z + 0.05)], [2.2, h, s * (z + 0.05)], [11.1, h, s * z]], 0.024, 4);
      const [hi, zi] = skin(24, -0.02);
      for (const x of [2.5, 3.7, 5.3, 6.9, 8.5, 10.1]) pipe(t, "white", [[x, hi, s * zi], [x, h, s * (z + 0.02)]], 0.022, 4);
      pipe(t, "white", [[1.45, 2.93, s * 0.98], [1.45, 2.93, s * 1.07]], 0.02, 4);
    }
  });
  m.scope("valves and pipework", () => {
    for (const s of [-1, 1]) {
      // the stop valves at the casing's foot with their red handles
      t.sideBox("fitting", s, 4.12, 4.62, 3.68, 3.86, 0.5, 0.74);
      for (const x of [4.24, 4.46]) {
        t.cylY("fitting", x, s * 0.62, 3.84, 4.0, 0.05, 6);
        t.sideBox("red", s, x - 0.02, x + 0.02, 4.0, 4.09, 0.6, 0.64);
        t.sideBox("red", s, x - 0.09, x + 0.09, 4.08, 4.11, 0.6, 0.64);
      }
      t.cylZ("fitting", 3.6, 4.02, Math.min(s * 0.49, s * 0.62), Math.max(s * 0.49, s * 0.62), 0.09, 8);
      pipe(t, "pipe", [[3.6, 4.0, s * 0.58], [3.6, 3.78, s * 0.64], [4.14, 3.76, s * 0.66]], 0.035, 4);
      // the feed pipe from them round the boiler and back along its flank to the clack by the firebox
      const [h, z] = skin(-7, 0.07);
      hoop(t, "pipe", s, 4.6, 5.2, 48, -5, 0.07, 0.05, 4);
      pipe(t, "pipe", [[5.2, h + 0.03, s * z], [5.3, h, s * z], [9.6, h, s * (z + 0.02)], [10.0, h - 0.12, s * (z + 0.03)], [11.45, h - 0.12, s * (z + 0.03)]], 0.042, 4);
      for (const x of [6.2, 7.7, 9.1]) t.cylX("fitting", x - 0.07, x + 0.07, s * z, h, 0.07, 7);
      // the sand pipes slanting back in pairs from the box under the casing
      ([[5.42, 6.35], [5.62, 6.55], [6.12, 7.3], [6.32, 7.5]] as const).forEach(([a, b]) => hoop(t, "pipe", s, a, b, 54, -30, 0.045, 0.027, 3));
      t.sideBox("fitting", s, 5.36, 6.4, 3.7, 3.82, 0.5, 0.6);
      // two hoops of the smokebox's end, the red-handled valve pipe down to the board
      hoop(t, "pipe", s, 3.98, 4.06, 60, -40, 0.07, 0.036, 5);
      pipe(t, "pipe", [[2.75, 2.5, s * 1.02], [3.3, 2.62, s * 1.05], [3.62, 2.72, s * 1.05], [3.68, 2.86, s * 1.04]], 0.024, 4);
      // the low conduit over the running board
      pipe(t, "pipe", [[7.2, 2.45, s * 0.98], [CAB.x0, 2.45, s * 1.02]], 0.026, 4);
      // washout plugs
      for (const [x, a] of [[9.5, 12], [10.3, 6]] as const) {
        const [q, w] = skin(a, 0);
        t.cylZ("fitting", x, q, Math.min(s * (w - 0.04), s * (w + 0.05)), Math.max(s * (w - 0.04), s * (w + 0.05)), 0.06, 6);
      }
    }
  });
  const top = y + r;
  m.scope("safety valves", () => {
    for (const x of [7.68, 8.0]) {
      t.cylY("fitting", x, 0, top - 0.03, top + 0.12, 0.1, 7);
      t.cylY("fitting", x, 0, top + 0.12, top + 0.25, 0.07, 7);
      t.cylY("steel", x, 0, top + 0.25, top + 0.33, 0.035, 6);
    }
    // the whistle ahead of the generator, the manhole's low lid
    t.cylY("fitting", 8.5, 0, top - 0.02, top + 0.16, 0.045, 6);
    t.cylY("steel", 8.5, 0, top + 0.16, top + 0.36, 0.065, 8);
    t.cylY("fitting", 9.0, 0, top - 0.04, top + 0.07, 0.24, 12);
  });
  m.scope("turbo generator", () => {
    turned(t, "fitting", [[9.52, 0.09], [9.6, 0.17], [9.98, 0.17], [10.04, 0.12], [10.38, 0.12], [10.42, 0.07]], 0.08, top + 0.17, 8);
    t.box("black", 9.6, 10.4, top - 0.08, top + 0.03, -0.1, 0.26);
    t.cylY("pipe", 10.5, -0.16, top - 0.1, top + 0.3, 0.045, 6);
    pipe(t, "pipe", [[10.4, top + 0.17, 0.08], [10.75, top + 0.16, 0.08]], 0.04, 5);
  });
  m.scope("steam turret hood", () => {
    t.section("roof", 10.72, CAB.x0 + 0.02, mirrored([[0.66, 3.5], [0.66, 3.98], [0.55, 4.14], [0.32, 4.23], [0, 4.26]]));
    for (const s of [-1, 1]) {
      // the pipe bent down the firebox from it, the red lever beside
      pipe(t, "pipe", [[10.9, 3.72, s * 0.7], [11.05, 3.6, s * 0.86], [11.15, 3.2, s * 1.04], [11.15, RB, s * 1.06]], 0.036, 5);
      pipe(t, "red", [[11.42, 2.3, s * 1.24], [11.42, 2.8, s * 1.24], [11.3, 2.86, s * 1.24]], 0.02, 4);
    }
  });
}

// --- the front end ---

const BOARD = { x: 0.54, half: 1.1, y0: 1.34, y1: 2.07 };

function front(t: Steam): void {
  const m = t.m;
  smokeboxFront(t);
  m.scope("front board", () => {
    t.box("red", BOARD.x, BOARD.x + 0.022, BOARD.y0, BOARD.y1, -BOARD.half, BOARD.half);
    for (const s of [-1, 1]) {
      t.sideBox("red", s, BOARD.x + 0.022, BOARD.x + 0.06, BEAM.y1 - 0.02, BOARD.y1 - 0.06, 1.0, 1.06);
      t.sideBox("black", s, BOARD.x + 0.06, 1.35, 1.96, 2.0, 0.8, 0.84);
    }
    const x = BOARD.x - 0.005;
    onEnd(t, "white", 1, x, 1.755, jsEmblem(0.18));
    onEnd(t, "white", 1, x, 1.56, hanzi(BUREAU, -0.63, 0, 0.165));
    onEnd(t, "white", 1, x, 1.56, hanzi(DEPOT, 0.28, 0, 0.165));
  });
  m.scope("front deck", () => {
    t.box("black", BEAM.x + 0.11, 2.02, 1.12, 1.17, -1.5, 1.5);
    t.box("dark", 0.95, 1.52, 1.17, 1.98, -0.56, 0.56);
    // the tank and lid that show over the board
    t.cylY("fitting", 0.92, 0.35, 1.17, 2.13, 0.26, 12);
    t.cylY("fitting", 0.92, -0.42, 1.17, 2.16, 0.07, 7);
    for (const s of [-1, 1]) pipe(t, "white", [[0.66, BEAM.y1 - 0.01, s * 1.46], [0.66, 1.86, s * 1.46]], 0.024, 5);
  });
  m.scope("air pump", () => {
    // the two-stage air pump beside the smokebox on the right: two finned cylinders and the valve head
    for (const [y0, y1, r] of [[1.22, 1.28, 0.19], [1.36, 1.42, 0.19], [1.62, 1.68, 0.2], [1.78, 1.84, 0.2], [1.94, 2.02, 0.2]] as const) t.cylY("fitting", 1.02, 0.98, y0, y1, r, 9);
    t.cylY("black", 1.02, 0.98, 1.17, 2.1, 0.15, 9);
    t.cylY("fitting", 1.02, 0.98, 2.1, 2.24, 0.09, 8);
    pipe(t, "pipe", [[1.02, 2.14, 0.98], [1.3, 2.2, 0.98], [1.5, 2.05, 0.96], [1.95, 2.06, 0.96]], 0.045, 5);
    pipe(t, "pipe", [[1.15, 1.6, 1.08], [1.45, 1.6, 1.08], [1.6, 1.9, 1.04]], 0.04, 5);
  });
  m.scope("feed pump", () => {
    // on the left the feed-water pump, lying lower, with its thick pipes
    turned(t, "fitting", [[0.8, 0.1], [0.84, 0.2], [1.22, 0.2], [1.26, 0.14], [1.7, 0.14]], -0.98, 1.5, 12);
    t.box("black", 0.95, 1.6, 1.17, 1.36, -1.12, -0.84);
    pipe(t, "pipe", [[1.0, 1.68, -0.98], [1.02, 2.0, -0.96], [1.4, 2.12, -0.94], [1.95, 2.08, -0.96]], 0.055, 5);
    pipe(t, "pipe", [[1.55, 1.62, -0.98], [1.6, 1.86, -1.0], [2.0, 1.9, -1.04]], 0.045, 5);
  });
  m.scope("front stairs", () => {
    const [[xa, ya], [xb, yb]] = STAIR;
    const slant = (y: number): number => xa + ((y - ya) / (yb - ya)) * (xb - xa);
    for (const s of [-1, 1]) {
      const run: Pt[] = [[xa, ya], [xa + 0.26, ya], [xb + 0.24, yb], [xb, yb]];
      sidePlate(t, "black", s, run, OUT - 0.05, OUT - 0.02);
      sidePlate(t, "black", s, run, 1.16, 1.18);
      // the white edge up the outer stringer, treads proud of it
      sidePlate(t, "white", s, [[xa - 0.015, ya], [xa + 0.045, ya], [xb + 0.045, yb], [xb - 0.015, yb]], OUT - 0.03, OUT);
      for (const y of [1.4, 1.6, 1.8, 2.0]) { const x = slant(y); t.sideBox("fitting", s, x - 0.14, x + 0.2, y - 0.03, y, 1.13, OUT - 0.052); }
      // the bent hand hold ahead of it
      pipe(t, "white", [[0.84, 1.2, s * 1.52], [0.72, 1.36, s * 1.52], [0.8, 1.6, s * 1.52], [0.94, 1.7, s * 1.52], [1.14, 1.52, s * 1.54]], 0.02, 4);
    }
  });
  jsBeam(t, 1, BEAM.x);
  jsPilot(t);
  coupler(t, 1, 0, BEAM.x);
}

// --- running board and below ---

function board(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, STAIR[1][0], CAB.x0 - 0.004, RB - 0.05, RB, 0.86, OUT - 0.03);
      t.sideBox("white", s, STAIR[1][0], CAB.x0 - 0.004, RB - 0.07, RB + 0.004, OUT - 0.04, OUT);
      // the pipes hung under its edge on straps, stepping down under the cab
      for (const [i, y] of [2.05, 1.96].entries()) pipe(t, "pipe", [[2.3 + i * 0.1, y + 0.02, s * 1.47], [11.0 - i * 0.12, y, s * 1.47], [11.3 - i * 0.12, y - 0.4, s * 1.45], [12.5, y - 0.42, s * 1.45]], 0.025, 4);
      for (const x of [3.5, 5.6, 8.6, 10.4]) t.sideBox("fitting", s, x, x + 0.04, 1.92, RB - 0.05, 1.44, 1.5);
      // the distributing valve and the lubricator standing on it
      t.sideBox("fitting", s, 4.25, 4.95, RB, RB + 0.2, 1.05, 1.36);
      t.sideBox("black", s, 4.32, 4.86, RB + 0.2, RB + 0.36, 1.08, 1.3);
      for (const x of [4.42, 4.76]) t.cylZ("seam", x, RB + 0.24, Math.min(s * 1.34, s * 1.42), Math.max(s * 1.34, s * 1.42), 0.08, 8);
      t.sideBox("fitting", s, 6.1, 6.6, RB, RB + 0.24, 1.08, 1.38);
      turned(t, "fitting", [[6.72, 0.06], [6.76, 0.13], [7.3, 0.13], [7.34, 0.06]], s * 1.24, RB + 0.15, 9);
      t.cylZ("seam", 6.95, RB + 0.36, Math.min(s * 1.22, s * 1.25), Math.max(s * 1.22, s * 1.25), 0.1, 8);
      // the reversing shaft's red cranks and rod
      sidePlate(t, "red", s, [[4.6, 2.5], [4.66, 2.5], [4.66, 1.86], [4.6, 1.86]], OUT + 0.005, OUT + 0.03);
      t.cylZ("red", 4.63, 2.5, Math.min(s * 1.3, s * 1.6), Math.max(s * 1.3, s * 1.6), 0.05, 7);
      pipe(t, "red", [[4.63, 1.88, s * 1.585], [5.62, 1.66, s * 1.5]], 0.026, 4);
    }
  });
}

function below(t: Steam): void {
  const m = t.m;
  m.scope("frame stretcher", () => {
    // the frames, springs' beams and ash chute seen dark over and between the drivers
    t.box("black", 3.6, 9.3, 1.45, 2.04, -0.6, 0.6);
    t.box("dark", 3.7, 9.7, 0.48, 1.45, -0.4, 0.4);
  });
  for (const s of [-1, 1]) {
    m.scope("steam pipes", () => {
      // the thick pipe out of the smokebox, leaning down and out through the board to the valve chest
      const st: ReadonlyArray<readonly [number, number, number, number]> = [[2.8, 1.68, 1.24, 0.17], [2.74, 1.95, 1.2, 0.17], [2.68, 2.25, 1.14, 0.21], [2.55, 2.76, 0.98, 0.21], [2.47, 3.0, 0.8, 0.17]];
      for (let i = 0; i + 1 < st.length; i++) {
        const [a, b] = [st[i]!, st[i + 1]!];
        m.loft("door", ngon(10, a[3], 0, t.X(a[0]), s * a[2]), a[1], ngon(10, b[3], 0, t.X(b[0]), s * b[2]), b[1], false);
      }
      t.sideBox("fitting", s, 2.42, 2.98, RB, RB + 0.03, 0.9, 1.36);
    });
    m.scope("air reservoirs", () => {
      turned(t, "sheet", [[5.95, 0.1], [6.03, 0.205], [8.17, 0.205], [8.25, 0.1]], s * 1.28, 1.68, 10);
      for (const x of [6.35, 7.8]) {
        turned(t, "seam", [[x, 0.215], [x + 0.05, 0.215]], s * 1.28, 1.68, 10, [false, false]);
        t.sideBox("fitting", s, x, x + 0.05, 1.86, RB - 0.04, 1.25, 1.31);
      }
    });
    m.scope("firebox pipes", () => {
      // the drop pipe ahead of the firebox, the pipes along the ash pan, the injector under the cab
      pipe(t, "pipe", [[9.05, 2.0, s * 1.36], [9.1, 1.6, s * 1.34], [9.5, 1.04, s * 1.26], [9.72, 0.98, s * 1.24]], 0.04, 4);
      pipe(t, "pipe", [[9.7, 1.62, s * 1.34], [11.4, 1.84, s * 1.34], [11.75, 1.6, s * 1.36], [12.7, 1.56, s * 1.34]], 0.045, 4);
      pipe(t, "pipe", [[9.75, 1.5, s * 1.36], [11.6, 1.7, s * 1.36], [11.95, 1.34, s * 1.32], [12.0, 1.1, s * 1.24]], 0.04, 4);
      turned(t, "fitting", [[11.95, 0.07], [12.0, 0.13], [12.4, 0.13], [12.7, 0.08]], s * 1.24, 1.3, 8);
      pipe(t, "red", [[11.0, 1.78, s * 1.4], [11.05, 1.94, s * 1.4], [11.35, 2.02, s * 1.4]], 0.02, 4);
      // the ash pan's hinged shutter standing out along its foot
      m.slab("sheet", [[t.X(9.75), 1.2, s * 1.14], [t.X(11.5), 1.44, s * 1.14], [t.X(11.5), 1.26, s * 1.38], [t.X(9.75), 1.02, s * 1.38]], [0, -0.03, 0]);
      t.sideBox("fitting", s, 12.0, 12.9, 1.42, 1.5, 1.0, 1.3);
    });
  }
  m.scope("firebox", () => {
    // its front upright just behind the last drivers, the ash pan rising to the rear over the trailing truck
    const o: Pt[] = [[9.16, 2.15], [9.24, 1.8], [9.54, 1.3], [9.6, 0.98], [10.2, 0.92], [12.4, 1.34], [12.4, 1.75], [11.6, 2.15]];
    m.slab("paint", o.map(([x, y]): Vec3 => [t.X(x), y, 1.15]), [0, 0, -2.3]);
    for (const s of [-1, 1]) {
      for (const x of [9.95, 10.75, 11.4]) t.sideBox("seam", s, x, x + 0.03, 1.3 + (x - 9.95) * 0.12, 2.1, 1.14, 1.156);
      // the upright flank from the board to the boiler's equator, its front edge rounded in
      sidePlate(t, "paint", s, [[9.1, RB - 0.08], [CAB.x0 + 0.01, RB - 0.08], [CAB.x0 + 0.01, BOILER.y + 0.06], [9.3, BOILER.y + 0.06]], 0.8, 0.99);
    }
  });
  m.scope("rear frame", () => {
    t.box("frame", 9.9, 13.6, 1.06, 1.3, -0.62, 0.62);
    t.box("frame", 12.35, 13.7, 1.05, 1.8, -1.0, 1.0);
    // the ash pan's hopper ahead of the trailing wheels, the drag box behind them
    t.box("black", 9.64, 11.0, 0.7, 1.05, -0.94, 0.94);
    t.box("black", 12.95, 13.6, 0.66, 1.06, -0.9, 0.9);
    t.box("frame", 13.5, END - 0.008, 0.82, 1.0, -0.16, 0.16);
  });
}

// --- the cab ---

function cab(t: Steam): void {
  const m = t.m;
  const z = CAB_HALF[0]![0];
  m.scope("cab windows", () => {
    for (const s of [-1, 1]) {
      for (const [x0, x1, y0, y1] of CAB_WINDOWS) {
        strip(t, s, x0 - 0.035, x1 + 0.035, y0 - 0.035, y1 + 0.035, z + 0.008);
        sideField(t, "glass", s, [[x0 + 0.05, y0], [x1 - 0.05, y0], [x1, y0 + 0.05], [x1, y1 - 0.05], [x1 - 0.05, y1], [x0 + 0.05, y1], [x0, y1 - 0.05], [x0, y0 + 0.05]], z + 0.013);
      }
      // the rain strip at the eaves, the door's edges and handle, the arm rest
      t.sideBox("fitting", s, CAB.x0 - 0.02, CAB.x1, 3.52, 3.545, z - 0.01, z + 0.072);
      t.sideBox("fitting", s, 11.6, 13.08, 2.66, 2.69, z - 0.01, z + 0.03);
      for (const x of [13.12, 13.74]) strip(t, s, x, x + 0.018, CAB.foot + 0.03, 3.5, z + 0.006);
      t.sideBox("steel", s, 13.2, 13.3, 2.6, 2.63, z - 0.01, z + 0.03);
      // the tall narrow pane ahead, outboard of the boiler
      t.box("seam", CAB.x0 - 0.02, CAB.x0 + 0.01, 2.8, 3.5, Math.min(s * 1.16, s * 1.48), Math.max(s * 1.16, s * 1.48));
      m.facets("glass", ([[1.2, 2.84], [1.44, 2.84], [1.44, 3.46], [1.2, 2.84], [1.44, 3.46], [1.2, 3.46]] as const).map(([q, h]): Vec3 => [t.X(CAB.x0 - 0.026), h, s * q]), [1, 0, 0]);
    }
  });
  m.scope("cab lettering", () => {
    for (const s of [-1, 1]) {
      const h = 0.21;
      const a = 2.15 * h, b = JS_NUMBER.length * h * 0.55 + (JS_NUMBER.length - 1) * h * 0.2;
      const u = -(a + 0.05 + b) / 2;
      onSide(t, "white", s, 12.3, 2.12, z + 0.005, [...hanzi(JIANSHE, u, -h / 2, h), ...figures(JS_NUMBER, u + a + 0.05 + b / 2, h, 0.2)]);
      // the red bracket for the crew's board
      t.sideBox("red", s, 12.82, 12.9, 2.3, 2.52, z - 0.004, z + 0.02);
    }
  });
  m.scope("cab back", () => {
    const o: Pt[] = mirrored([[1.36, 1.84], [1.36, 3.55], [1.2, 3.82], [0.9, 4.0], [0.4, 4.12]]);
    m.facets("dark", o.slice(1, -1).flatMap((p, i): Vec3[] => [o[0]!, p, o[i + 2]!].map(([a, b]): Vec3 => [t.X(CAB.x1 + 0.006), b, a])), [-1, 0, 0]);
    t.box("fitting", CAB.x1, CAB.x1 + 0.03, 1.8, 2.7, -0.7, 0.7);
  });
  m.scope("cab roof", () => {
    // the ventilator's raised lid along the ridge
    t.box("roof", 11.75, 13.0, 4.32, 4.41, -0.42, 0.42);
    t.box("fitting", 11.7, 13.05, 4.41, 4.435, -0.46, 0.46);
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      // the ladder leaning back, a string either side of its treads
      const at = (k: number, dx: number): Pt => [13.18 + dx + 0.24 * k, CAB.foot + 0.02 - 1.42 * k];
      for (const dx of [0, 0.38]) {
        const [p, q] = [at(0, dx), at(1, dx)];
        sidePlate(t, "seam", s, [p, [p[0] + 0.05, p[1]], [q[0] + 0.05, q[1]], q], 1.42, 1.52);
      }
      for (const k of [0.2, 0.46, 0.72, 0.985]) { const [x, y] = at(k, 0.02); t.sideBox("fitting", s, x, x + 0.38, y, y + 0.03, 1.4, 1.53); }
      // the white rails either side of the door, bent in at the foot
      for (const x of [13.14, 13.78]) pipe(t, "white", [[x - 0.02, 3.16, s * (z + 0.01)], [x, 3.06, s * (z + 0.045)], [x + 0.02, 1.75, s * (z + 0.045)], [x + 0.1, 1.1, s * 1.55], [x + 0.06, 0.98, s * 1.5]], 0.023, 4);
    }
  });
}

export function engineBody(t: Steam): void {
  boiler(t);
  front(t);
  board(t);
  below(t);
  cab(t);
}
