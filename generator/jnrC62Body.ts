// The boiler and everything hung on it, the running boards and the cab of the JNR C62 (jnrC62.ts): the long rounded
// casing over the sand and steam domes, the pipes and rails along the barrel, the left side's feed pump, loop pipes,
// air drum and compound pump, the right side's boxes, drum and upright pump, the firebox and the cab with its doors.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { across, collar, plate } from "./inDhrBParts.ts";
import { BOARD, C62, boss, framedPlate, onSide, pad, pipe, ribbon, seam, sheet, strap, tile, turned } from "./jnrC62Parts.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

const B = C62.boiler;
const CAB = C62.cab;

/** The cab's right half section over the eaves, bottom to top. */
const ROOF: Pt[] = [[1.45, 3.48], [1.4, 3.6], [1.25, 3.71], [0.98, 3.8], [0.55, 3.87], [0, 3.9]];
/** The firebox and its casing: the boiler's round top over upright sides. */
const FIREBOX: Pt[] = [[0.98, 1.95], [0.98, 2.75], [0.94, 3.05], [0.8, 3.33], [0.56, 3.52], [0.28, 3.615], [0, 3.64]];

/** A pipe loop hung along the boiler's side: out, round its end and back. */
function loop(t: Steam, s: number, x0: number, x1: number, y0: number, y1: number, z: number, r: number): void {
  const b = (y1 - y0) / 2;
  pipe(t, "pipe", onSide(s, [[x1, y1, z], [x0 + b, y1, z], [x0, y1 - b * 0.6, z], [x0, y0 + b * 0.6, z], [x0 + b, y0, z], [x1, y0, z]]), r, 4);
  for (let x = x0 + 0.5; x < x1 - 0.1; x += 1.05) tile(t, "castLight", s, x, x + 0.04, y0 - 0.03, y1 + 0.05, z + r + 0.004);
}

function barrel(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => turned(t, "paint", 0, B.y, [[B.joint, B.r], [9.05, B.r]], 28, 0));
  m.scope("boiler bands", () => {
    for (const x of [4.32, 6.0, 7.7]) strap(t, "band", 0, B.y, x - 0.025, 0.05, B.r + 0.008, 28);
  });
  m.scope("firebox", () => {
    const f = mirrored(FIREBOX);
    across(t, "paint", f, 9.0, CAB.x0 + 0.02);
    const g = mirrored(FIREBOX.map(([z, y]): Pt => [z > 0 ? z + 0.01 : 0, y + 0.01]));
    m.sweep("band", "x", g, t.X(10.14), g, t.X(10.08), false);
    // washout plugs along its shoulder
    for (const s of [-1, 1]) for (const x of [9.4, 9.8, 10.5]) boss(m, "castLight", s, t.X(x), 2.98, 0.045, 0.93, 0.985, 5);
  });
  m.scope("dome casing", () => {
    // one long loaf over the sand boxes and the steam dome, its ends rounded down into the boiler
    const half = (k: number, top: number): Pt[] => [[0.44 * k, 3.3], [0.44 * k, top - 0.27], [0.39 * k, top - 0.13], [0.25 * k, top - 0.03], [0, top]];
    const st: Array<[number, number, number]> = [[4.2, 0.45, 3.66], [4.26, 0.72, 3.8], [4.42, 0.94, 3.91], [4.66, 1, 3.955], [6.98, 1, 3.955], [7.24, 0.93, 3.9], [7.42, 0.72, 3.8], [7.5, 0.42, 3.66]];
    for (let i = 0; i + 1 < st.length; i++) {
      const [p, q] = [st[i]!, st[i + 1]!];
      m.sweep("casing", "x", mirrored(half(p[1], p[2])), t.X(p[0]), mirrored(half(q[1], q[2])), t.X(q[0]), false);
    }
    for (const [p, e] of [[st[0]!, 1], [st[st.length - 1]!, -1]] as Array<[[number, number, number], number]>) {
      m.slab("casing", mirrored(half(p[1], p[2])).map(([z, y]): Vec3 => [t.X(p[0]), y, z]), [-e * 0.01, 0, 0]);
    }
    const joint = mirrored(half(1, 3.955).map(([z, y]): Pt => [z > 0 ? z + 0.008 : 0, y + 0.008]));
    m.sweep("band", "x", joint, t.X(6.22), joint, t.X(6.19));
    // the sand valves with their pipes down the barrel
    for (const s of [-1, 1]) {
      for (const x of [4.95, 5.42, 5.9]) {
        pad(t, "castLight", s, x - 0.045, x + 0.045, 3.58, 3.76, 0.42, 0.52);
        pipe(t, "pipe", onSide(s, [[x + 0.02, 3.58, 0.47], [x + 0.08, 3.2, 0.83], [x + 0.12, 2.7, 0.935], [x + 0.12, 2.32, 0.9]]), 0.02, 3);
      }
      boss(m, "castLight", s, t.X(7.1), 3.62, 0.09, 0.38, 0.47, 6);
    }
  });
  m.scope("safety valves", () => {
    for (const x of [8.55, 8.85]) {
      t.cylY("cast", x, 0, 3.55, 3.66, 0.09, 6, true);
      t.cylY("brassDark", x, 0, 3.66, 3.9, 0.055, 6, false);
      collar(t, "brassDark", x, 0, 3.87, 3.94, 0.073, 6);
    }
    // the whistle behind the casing on the right, and its valve
    t.cylY("brass", 7.85, 0.32, 3.5, 3.74, 0.035, 5);
    t.box("cast", 7.75, 7.95, 3.45, 3.56, 0.24, 0.4);
    // the turret with its hand wheels ahead of the cab
    t.box("cast", 10.2, 10.75, 3.6, 3.74, -0.3, 0.3);
  });
  m.scope("hand hoop", () => pipe(t, "handrail", [[2.7, 3.55, 0.12], [2.76, 3.9, 0.12], [3.34, 3.9, 0.12], [3.4, 3.55, 0.12]], 0.017, 4));
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const z = 0.86;
      pipe(t, "handrail", onSide(s, [[3.0, 3.16, z], [11.12, 3.16, z + 0.12]]), 0.018, 4);
      for (const x of [3.3, 4.9, 6.5, 8.1]) pad(t, "handrail", s, x - 0.013, x + 0.013, 3.145, 3.175, 0.76, z + 0.01 + (x - 3) * 0.014);
      // the oil and steam pipes over it: copper on the left, black on the right
      for (const dy of [0, 0.045, 0.09]) pipe(t, s < 0 ? "copper" : "pipe", onSide(s, dy === 0 ? [[3.3, 2.35, 0.878], [3.3, 2.7, 0.945], [3.31, 3.01, 0.893], [3.36, 3.27, 0.752], [11.12, 3.27, 0.905]] : [[3.4, 3.27 + dy, 0.752 - dy * 0.85], [11.12, 3.27 + dy, 0.905 - dy * 0.75]]), 0.014, 3);
      // the clack valves and their pipes low on the first course
      pad(t, "cast", s, 3.72, 3.86, 2.62, 2.78, 0.86, 0.98);
      pipe(t, "pipe", onSide(s, [[3.8, 2.65, 0.95], [3.8, 2.45, 1.02], [4.1, 2.38, 1.05], [6.9, 2.38, 1.05]]), 0.035, 5);
    }
  });
}

function boards(t: Steam): void {
  const m = t.m;
  const H = C62.board.half;
  const back: Pt[] = BOARD.slice(2);
  m.scope("running boards", () => {
    for (const s of [-1, 1]) {
      // the walk, and the white edge along it from the beam up behind the deflector to the cab
      const [w0, w1] = s > 0 ? [0.66, H - 0.028] : [-(H - 0.028), -0.66];
      ribbon(t, "board", back.map(([x, y]): Pt => [x, y - 0.004]), 0.045, w0, w1);
      const [e0, e1] = s > 0 ? [H - 0.03, H] : [-H, -(H - 0.03)];
      ribbon(t, "lining", BOARD, C62.board.edge, e0, e1);
      for (const x of [3.9, 5.2, 6.6, 8.45]) pad(t, "cast", s, x, x + 0.03, 2.05, 2.235, 0.7, 1.3);
    }
  });
  m.scope("under the boiler", () => {
    // the frame stays, pipes and tanks between the boiler and the wheels: a dark mass, no daylight
    t.box("frame", 2.9, 9.7, 1.36, 2.0, -0.6, 0.6);
    t.box("frame", 9.7, 12.9, 0.98, 1.98, -0.6, 0.6);
    for (const s of [-1, 1]) {
      for (const [x, w] of [[3.62, 0.5], [6.62, 0.36]] as Pt[]) pad(t, "cast", s, x, x + w, 1.78, 2.2, 0.6, 1.04);
      t.cylX("pipe", 3.0, 9.9, s * 0.78, 2.02, 0.055, 6);
    }
  });
}

function leftSide(t: Steam): void {
  const m = t.m, s = -1;
  m.scope("feed pump", () => {
    // the pump lying over the board: steam cylinder behind, water box ahead, on its curved bracket
    pad(t, "castGloss", s, 6.98, 7.62, 2.52, 2.8, 1.02, 1.34);
    for (const x of [7.06, 7.5]) pad(t, "cast", s, x, x + 0.05, 2.28, 2.52, 1.08, 1.3);
    turned(t, "castGloss", s * 1.18, 2.66, [[7.7, 0.13], [8.24, 0.13]], 10);
    for (const x of [7.69, 8.17]) turned(t, "castLight", s * 1.18, 2.66, [[x, 0.155], [x + 0.06, 0.155]], 10);
    t.cylX("steelDark", 7.6, 7.72, s * 1.18, 2.66, 0.045, 6, false);
    pad(t, "cast", s, 7.85, 8.1, 2.28, 2.54, 1.1, 1.26);
    t.cylY("brass", 7.95, s * 1.18, 2.78, 2.9, 0.04, 5);
    pipe(t, "pipe", onSide(s, [[7.95, 2.86, 1.12], [6.95, 2.87, 1.08], [6.8, 2.7, 1.06]]), 0.02, 4);
    plate(t, "castLight", s, [[5.9, 2.28, 2.33], [6.05, 2.28, 2.42], [6.25, 2.28, 2.5], [6.5, 2.4, 2.56], [6.7, 2.46, 2.58], [6.98, 2.48, 2.58]], 1.2, 1.24);
  });
  m.scope("loop pipes", () => {
    loop(t, s, 4.36, 8.42, 2.05, 2.16, 1.37, 0.026);
    loop(t, s, 6.8, 8.5, 1.955, 2.16, 1.415, 0.022);
  });
  m.scope("air drum", () => {
    turned(t, "castGloss", s * 1.09, 1.925, [[7.09, 0.2], [7.18, 0.315], [8.32, 0.315], [8.41, 0.2]], 12);
    strap(t, "castLight", s * 1.09, 1.925, 8.1, 0.05, 0.325, 12);
    tile(t, "white", s, 7.62, 7.78, 1.93, 2.03, 1.408);
    tile(t, "cast", s, 7.635, 7.765, 1.942, 2.018, 1.411);
  });
  m.scope("compound air pump", () => {
    // on its bracket ahead of the trailing truck: two upright steam cylinders with brass bands over the finned air end
    for (const x of [8.72, 9.12]) {
      collar(t, "castGloss", x, s * 1.22, 1.8, 2.2, 0.175, 10);
      for (const y of [1.84, 2.12]) t.cylY("brassDark", x, s * 1.22, y, y + 0.035, 0.18, 10, false);
    }
    pad(t, "cast", s, 8.55, 9.95, 1.76, 1.81, 1.04, 1.4);
    pad(t, "cast", s, 8.55, 9.95, 1.16, 1.56, 1.1, 1.36);
    for (const y of [1.2, 1.32, 1.44]) pad(t, "castLight", s, 8.53, 9.3, y, y + 0.045, 1.08, 1.4);
    for (const y of [1.22, 1.4]) pad(t, "castLight", s, 9.36, 9.97, y, y + 0.04, 1.08, 1.385);
    for (const x of [8.72, 9.12]) t.cylY("steelDark", x, s * 1.22, 1.5, 1.8, 0.045, 5, false);
    t.cylY("castGloss", 9.62, s * 1.24, 1.56, 1.72, 0.13, 8);
    pipe(t, "copper", onSide(s, [[9.45, 2.16, 1.36], [9.46, 1.75, 1.4], [9.7, 1.62, 1.4], [10.0, 1.95, 1.34]]), 0.018, 4);
  });
  m.scope("injector pipes", () => {
    pipe(t, "pipe", onSide(s, [[10.35, 2.95, 1.02], [10.45, 2.5, 1.2], [10.8, 2.25, 1.24], [11.15, 2.2, 1.24]]), 0.032, 4);
    pipe(t, "pipe", onSide(s, [[9.95, 2.04, 1.3], [10.5, 1.98, 1.32], [10.95, 1.7, 1.3], [11.1, 1.2, 1.28]]), 0.035, 5);
  });
}

function rightSide(t: Steam): void {
  const m = t.m, s = 1;
  m.scope("lubricators", () => {
    // the mechanical lubricators' boxes behind the deflector: a small one on the board, the big one hung under it
    pad(t, "castLight", s, 3.36, 3.92, 2.28, 2.42, 1.0, 1.36);
    pad(t, "cast", s, 3.44, 3.84, 2.42, 2.53, 1.06, 1.32);
    pad(t, "cast", s, 3.24, 3.98, 1.86, 2.2, 1.0, 1.41);
    seam(t, "seam", s, [3.25, 2.08], [3.97, 2.08], 1.414, 0.014);
    for (const x of [3.5, 3.72]) tile(t, "castLight", s, x, x + 0.03, 1.9, 2.07, 1.414);
  });
  m.scope("loop pipes", () => {
    loop(t, s, 4.66, 8.6, 2.05, 2.16, 1.37, 0.026);
    loop(t, s, 4.75, 7.0, 1.87, 1.97, 1.37, 0.026);
  });
  m.scope("air drum", () => {
    turned(t, "castGloss", s * 1.09, 1.9, [[7.0, 0.18], [7.1, 0.285], [8.7, 0.285], [8.8, 0.18]], 12);
    tile(t, "white", s, 7.92, 8.06, 1.88, 1.97, 1.378);
    tile(t, "cast", s, 7.933, 8.047, 1.892, 1.958, 1.381);
  });
  m.scope("upright pump", () => {
    // the feed pump standing through the board's hump: water end below, steam end above
    collar(t, "castGloss", 9.2, 1.24, 1.02, 1.55, 0.15, 10);
    collar(t, "castLight", 9.2, 1.24, 1.55, 1.62, 0.175, 10);
    t.cylY("steelDark", 9.2, 1.24, 1.62, 1.86, 0.05, 6, false);
    collar(t, "castGloss", 9.2, 1.24, 1.86, 2.42, 0.16, 10);
    for (const y of [1.88, 2.36]) t.cylY("brassDark", 9.2, 1.24, y, y + 0.04, 0.166, 10, false);
    pad(t, "cast", s, 9.02, 9.38, 1.98, 2.06, 0.96, 1.24);
    pipe(t, "pipe", onSide(s, [[9.36, 2.3, 1.2], [9.6, 2.34, 1.16], [9.7, 2.7, 1.06]]), 0.034, 5);
    pipe(t, "pipe", onSide(s, [[9.34, 1.2, 1.26], [9.7, 1.2, 1.3], [10.4, 1.32, 1.3], [11.1, 1.25, 1.28]]), 0.036, 5);
  });
  m.scope("firebox pipes", () => {
    pipe(t, "pipe", onSide(s, [[10.3, 2.95, 1.02], [10.4, 2.5, 1.2], [10.8, 2.25, 1.24], [11.15, 2.2, 1.24]]), 0.03, 4);
    pad(t, "cast", s, 9.75, 10.3, 1.62, 1.98, 1.0, 1.32);
  });
}

function ashpan(t: Steam): void {
  const m = t.m;
  t.m.scope("ash pan", () => {
// the firebox side over the trailing truck, its foot the rusty red edge of the grate rising to the rear
    for (const s of [-1, 1]) {
      plate(t, "ashRed", s, [[9.9, 1.17, 1.33], [11.12, 1.38, 1.54]], 0.62, 1.1);
      plate(t, "paint", s, [[9.9, 1.33, 2.07], [11.12, 1.54, 2.07]], 0.62, 1.06);
      // a sand trap's cone hanging before it
      m.loft("castGloss", ngon(8, 0.05, 0, t.X(10.42), s * 1.24), 1.42, ngon(8, 0.125, 0, t.X(10.42), s * 1.24), 1.62, false);
      t.cylY("castGloss", 10.42, s * 1.24, 1.62, 1.92, 0.125, 8);
    }
  });
}

function cab(t: Steam): void {
  const m = t.m;
  const { x0, x1, half: H, foot } = CAB;
  const [w0, w1, d0, d1] = [x0 + 0.13, x0 + 0.97, x0 + 1.1, x1 - 0.07];
  const [sill, lintel] = [2.67, 3.26];
  m.scope("cab sides", () => {
    for (const s of [-1, 1]) {
      const outline: Pt[] = [[x0, foot], [x0, 3.48], [x1, 3.48], [x1, 1.62], [d0 - 0.04, 1.62], [d0 - 0.04, foot]];
      const win: Pt[] = [[w0, sill], [w1, sill], [w1, lintel], [w0, lintel]];
      const dw: Pt[] = [[d0 + 0.13, 2.62], [d1 - 0.13, 2.62], [d1 - 0.13, 3.34], [d0 + 0.13, 3.34]];
      const pieces: Pt[][] = [
        [[x0, foot], [d0 - 0.04, foot], [d0 - 0.04, sill], [x0, sill]],
        [[x0, sill], [w0, sill], [w0, lintel], [x0, lintel]],
        [[w1, sill], [d0 - 0.04, sill], [d0 - 0.04, lintel], [w1, lintel]],
        [[x0, lintel], [d0 - 0.04, lintel], [d0 - 0.04, 3.48], [x0, 3.48]],
        [[d0 - 0.04, 1.62], [x1, 1.62], [x1, 2.62], [d0 - 0.04, 2.62]],
        [[d0 - 0.04, 2.62], [d0 + 0.13, 2.62], [d0 + 0.13, 3.34], [d0 - 0.04, 3.34]],
        [[d1 - 0.13, 2.62], [x1, 2.62], [x1, 3.34], [d1 - 0.13, 3.34]],
        [[d0 - 0.04, 3.34], [x1, 3.34], [x1, 3.48], [d0 - 0.04, 3.48]],
      ];
      sheet(t, "cabPaint", s, pieces, [outline, win, dw], H - 0.05, H, "cabInside");
      // panes in frames: two sliding ones, one in the door
      for (const [a, b, y0, y1] of [[w0, w1, sill, lintel], [d0 + 0.13, d1 - 0.13, 2.62, 3.34]] as Array<[number, number, number, number]>) {
        tile(t, "glass", s, a, b, y0, y1, H - 0.03);
      }
      tile(t, "castLight", s, (w0 + w1) / 2 - 0.022, (w0 + w1) / 2 + 0.022, sill, lintel, H - 0.022);
      // the arm rest under the panes
      pad(t, "castLight", s, w0 - 0.04, w1 + 0.04, sill - 0.04, sill - 0.005, H - 0.01, H + 0.03);
      // the side door's edges, latch and rails
      for (const x of [d0, d1]) tile(t, "seam", s, x - 0.007, x + 0.007, 1.66, 3.42, H + 0.004);
      tile(t, "seam", s, d0, d1, 2.52, 2.534, H + 0.004);
      tile(t, "brass", s, d0 + 0.05, d0 + 0.12, 2.36, 2.39, H + 0.004);
      for (const x of [d0 - 0.09, d1 + 0.06]) m.rod("handrail", [t.X(x), 1.95, s * (H + 0.03)], [t.X(x), 3.05, s * (H + 0.03)], 0.014, 4, false);
      // number plate, works plate, shed plate
      framedPlate(t, s, x0 + 0.4, 2.41, C62.number, H, 0.13, 0.32);
      tile(t, "brass", s, x0 + 0.24, x0 + 0.56, 2.1, 2.26, H + 0.005);
      tile(t, "plate", s, x0 + 0.26, x0 + 0.54, 2.115, 2.245, H + 0.009);
      tile(t, "brass", s, x0 + 0.32, x0 + 0.48, 2.17, 2.19, H + 0.013);
      tile(t, "white", s, x0 + 0.68, x0 + 0.86, 2.14, 2.24, H + 0.005);
      tile(t, "cabPaint", s, x0 + 0.7, x0 + 0.84, 2.155, 2.225, H + 0.009);
      // the white edge of its foot, stepping down under the door
      pad(t, "lining", s, x0, d0 - 0.04, foot - 0.07, foot, H - 0.04, H + 0.012);
      pad(t, "lining", s, d0 - 0.105, d0 - 0.04, 1.6, foot - 0.07, H - 0.04, H + 0.012);
      pad(t, "lining", s, d0 - 0.105, x1, 1.53, 1.6, H - 0.04, H + 0.012);
      // the steps up to the door
      for (const x of [d0 + 0.02, d1 - 0.02]) t.sideBox("cast", s, x - 0.02, x + 0.02, 0.5, 1.56, H - 0.1, H - 0.06);
      for (const y of [0.5, 0.86, 1.22]) t.sideBox("castLight", s, d0 - 0.02, d1 + 0.02, y, y + 0.03, H - 0.2, H - 0.02);
    }
  });
  m.scope("cab ends", () => {
    // the front wall beside the firebox with C62 2's round clear-view panes, the rear wall open at the gangway
    const z0 = FIREBOX[0]![0] + 0.01;
    const top = ROOF[0]![1];
    for (const s of [-1, 1]) {
      const E = s * (H - 0.05);
      const zp: Pt = [s * 1.06, s * 1.32];
      const [p0, p1] = [2.87, 3.13];
      for (const [a, b, y0, y1] of [[s * z0, E, foot, p0], [s * z0, E, p1, top], [s * z0, zp[0], p0, p1], [zp[1], E, p0, p1]] as Array<[number, number, number, number]>) t.box("cabPaint", x0, x0 + 0.04, y0, y1, a, b);
      t.box("glass", x0 + 0.012, x0 + 0.02, p0, p1, zp[0], zp[1]);
      turned(t, "castLight", s * 1.19, 3.0, [[x0 - 0.02, 0.17], [x0 - 0.021, 0.215], [x0, 0.215]], 12, 0);
      t.box("cabPaint", x1 - 0.04, x1, 1.62, top, s * 0.42, E);
    }
    t.box("cabPaint", x1 - 0.04, x1, 3.2, top, -0.42, 0.42);
    // over the firebox, up to the roof
    const brow = mirrored([[1.4, top], ...ROOF.slice(1).map(([z, y]): Pt => [z > 0 ? z - 0.03 : 0, y - 0.01])]);
    across(t, "cabPaint", brow, x0, x0 + 0.04);
    across(t, "cabPaint", brow, x1 - 0.04, x1);
  });
  m.scope("cab inside", () => {
    t.box("cabFloor", x0 + 0.04, x1 - 0.04, 1.845, 1.9, -1.4, 1.4);
    // the backhead with its gauges and fire door
    t.box("cabBlack", x0 + 0.02, x0 + 0.4, 1.9, 3.3, -0.86, 0.86);
    t.box("cast", x0 + 0.4, x0 + 0.46, 2.0, 2.36, -0.24, 0.24);
    for (const z of [-0.45, 0, 0.45]) t.cylX("brass", x0 + 0.4, x0 + 0.45, z, 2.95, 0.07, 6);
    for (const s of [-1, 1]) pad(t, "seat", s, x0 + 0.62, x0 + 1.02, 2.18, 2.28, 0.86, 1.3);
  });
  m.scope("cab roof", () => {
    // the arched roof lapping the sides, its gutter, the hatch, the hood standing up over the firebox ahead of it
    const top = mirrored([[H + 0.05, 3.42], [H + 0.035, 3.51], ...ROOF.slice(1).map(([z, y]): Pt => [z > 0 ? z + 0.03 : 0, y + 0.03])]);
    across(t, "roof", top, x0 - 0.16, x1 + 0.1);
    for (const s of [-1, 1]) pad(t, "castLight", s, x0 - 0.17, x1 + 0.11, 3.395, 3.425, H + 0.02, H + 0.075);
    t.box("cast", x0 + 0.45, x0 + 1.15, 3.9, 3.96, -0.42, 0.42);
    t.box("roof", x0 + 0.55, x0 + 1.05, 3.95, 3.99, -0.36, 0.36);
    const hood = mirrored([[0.62, 3.45], [0.6, 3.7], [0.42, 3.82], [0, 3.86]]);
    const low = mirrored([[0.5, 3.45], [0.48, 3.62], [0.34, 3.68], [0, 3.7]]);
    m.sweep("roof", "x", low, t.X(x0 - 0.75), hood, t.X(x0 - 0.12));
  });
  m.scope("under the cab", () => {
    // injectors, the turbine drum, the drag box to the tender
    t.box("frame", x0 + 0.1, 12.9, 0.98, 1.84, -1.0, 1.0);
    for (const s of [-1, 1]) {
      collar(t, "castGloss", x0 + 0.42, s * 1.24, 1.3, 1.66, 0.12, 6);
      pad(t, "cast", s, x0 + 0.62, x0 + 1.05, 1.36, 1.66, 1.06, 1.36);
      pipe(t, "pipe", onSide(s, [[x0 + 0.42, 1.32, 1.24], [x0 + 0.42, 1.1, 1.24], [x0 + 0.7, 1.02, 1.24], [12.9, 1.02, 1.2]]), 0.034, 5);
    }
    t.box("cast", 12.9, C62.length, 0.8, 1.0, -0.15, 0.15);
    // the fall plate over the gap to the tender
    t.box("cabFloor", x1, C62.length, 1.85, 1.89, -0.5, 0.5);
  });
}

/** The boiler, boards, both sides' machinery, the ash pan and the cab. */
export function drawC62Body(t: Steam): void {
  barrel(t);
  boards(t);
  leftSide(t);
  rightSide(t);
  ashpan(t);
  cab(t);
}
