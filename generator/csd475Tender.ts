// The tender 932.394 of the CSD 475.179 (csd475.ts), a stoker tender on two two-axle
// plate-framed bogies: a straight tank rounded at its rear corners, on it the coal body
// with round shoulders, highest at its rear, where a bulkhead closes it and its side
// sheets sweep down in a hollow curve and run on along the deck as low fins.
//
// Measured on five photographs of the unit whose cameras were solved with the engine's
// (assets/steam-475-1/SOURCES.md), scaled by the published 24,800 mm over the buffers and
// 20,610 mm between the outer axles: axles 0.57, 2.42, 4.91 and 6.76 m behind the joint
// (the pitch from the cross ratio of the four boxes in one photograph), tank 0.10 - 8.13
// from 1.09 to 2.72 m, coal body from 0.58, its bulkhead at 4.98, 4.15 m high, the fins
// 3.0 m; rear beam 8.45. See docs/models/recognisable-steam.md.

import { beamLamp, couplingAndHose, csdNumberPlate, csdPalette, grabRail, onEnd, roundBuffers } from "./csdSteamParts.ts";
import { hoop, line, lying, onSide, panel, pipe, sheet, type Place } from "./fr241pParts.ts";
import { ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

export const CSD475_TENDER_NUMBER = "932.394";
/** Joint to rear buffer heads. */
const END = 9.08;
const AXLES = [0.57, 2.42, 4.91, 6.76];
const TANK = { x0: 0.1, x1: 8.13, foot: 1.09, edge: 2.72, deck: 2.8 };
const BEAM = 8.46;

/** The tank's flank: (height, out). */
const FLANK: Pt[] = [[TANK.foot, 1.435], [1.3, 1.46], [1.9, 1.48], [2.5, 1.48], [TANK.edge, 1.47]];
const flank = (y: number): number => {
  for (let i = 1; i < FLANK.length; i++) { const [a, b] = [FLANK[i - 1]!, FLANK[i]!]; if (y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); }
  return FLANK.at(-1)![1];
};
const tankSection = (inset = 0, drop = 0): Ring => mirrored([...FLANK.map(([y, z]): Pt => [z - inset, y - (y > 2.6 ? drop : 0)]), [1.4 - inset, 2.775 - drop], [1.3 - inset, TANK.deck - drop]]);

/** The coal body's side: (height, out). */
const FOOT = 2.78;
const SIDE: Pt[] = [[FOOT, 1.24], [3.4, 1.24], [3.62, 1.22], [3.8, 1.175], [3.95, 1.105], [4.07, 1.01], [4.15, 0.88]];
/** A path with a point where it crosses each fold of the side, to lie on it. */
const folded = (path: readonly Pt[]): Pt[] => path.flatMap((p, i): Pt[] => {
  if (i + 1 >= path.length) return [p];
  const q = path[i + 1]!;
  const cut = SIDE.map(([y]) => (y - p[1]) / (q[1] - p[1])).filter((k) => k > 0.02 && k < 0.98).sort((a, b) => a - b);
  return [p, ...cut.map((k): Pt => [p[0] + k * (q[0] - p[0]), p[1] + k * (q[1] - p[1])])];
});
const out = (y: number): number => {
  for (let i = 1; i < SIDE.length; i++) { const [a, b] = [SIDE[i - 1]!, SIDE[i]!]; if (y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); }
  return SIDE.at(-1)![1];
};
/** Its section, the shoulders sunk by `drop` toward the front. */
const bodySection = (drop: number): Ring => mirrored([...SIDE.map(([y, z], i): Pt => [z, y - (i > 1 ? drop : 0)]), [0.6, 4.175 - drop]]);
const BODY = { x0: 0.58, x1: 4.98 };
/** The rim of the side sheets behind the bulkhead: down the hollow curve and along the fin to its rounded end. */
const RIM: Pt[] = [[4.98, 4.15], [5.06, 4.07], [5.15, 3.95], [5.25, 3.8], [5.37, 3.62], [5.57, 3.4], [5.85, 3.19], [6.15, 3.06], [6.5, 2.99], [7.0, 3.015], [7.5, 3.05], [7.7, 3.05], [7.82, 3.0], [7.88, 2.88]];

function tank(t: Steam): void {
  const m = t.m;
  m.scope("tank", () => {
    const { x0, x1 } = TANK;
    const r = 0.17;
    const rows: Array<[number, number, number]> = [[x0, 0, 0], [x1 - r, 0, 0], [x1 - r * 0.5, r * 0.134, 0.012], [x1 - r * 0.134, r * 0.5, 0.05], [x1, r, 0.12]];
    for (let i = 0; i + 1 < rows.length; i++) { const [a, b] = [rows[i]!, rows[i + 1]!]; hoop(t, "paint", a[0], tankSection(a[1], a[2]), b[0], tankSection(b[1], b[2]), i === 0 || i === rows.length - 2); }
    // the ledge over the front half of the flank
    for (const s of [-1, 1]) m.slab("works", ([[0.24, 2.82], [2.98, 2.82], [2.98, 2.88], [0.24, 2.88]] as Pt[]).map(onSide(t, s, 1.42)), [0, 0, -s * 0.16]);
  });
  m.scope("tank lining", () => {
    for (const s of [-1, 1]) {
      const at = (off: number): Place => ([x, y]) => [t.X(x), y, s * (flank(y) + off)];
      const [a, b] = [0.27, 7.87];
      line(t, "lining", at(0.006), [0, 0, s], [[a, 1.2], [b, 1.2], [b, 1.3], [b, 1.9], [b, 2.5], [b, 2.67], [a, 2.67], [a, 2.5], [a, 1.9], [a, 1.3]], 0.02, { closed: true });
      csdNumberPlate(t, { side: s, x: 0.54, z: 1.481 }, 2.36, CSD475_TENDER_NUMBER, { w: 0.53, h: 0.19 });
      // the water plate, the weights under it
      line(t, "white", at(0.006), [0, 0, s], [[0.34, 2.08], [0.52, 2.08], [0.52, 2.19], [0.34, 2.19]], 0.008, { closed: true });
      line(t, "white", at(0.006), [0, 0, s], [[0.37, 2.135], [0.49, 2.135]], 0.03);
      for (const [y, w] of [[1.95, 0.14], [1.87, 0.12], [1.81, 0.12], [1.75, 0.12]] as const) line(t, "white", at(0.006), [0, 0, s], [[0.4 - w / 2, y], [0.4 + w / 2, y]], 0.02);
      // the light pipe along the tank's foot on its clips
      m.rod("chrome", [t.X(0.5), TANK.foot - 0.03, s * 1.44], [t.X(8.0), TANK.foot - 0.03, s * 1.44], 0.012, 4);
      for (let i = 0; i < 7; i++) t.sideBox("steel", s, 0.8 + i * 1.12, 0.83 + i * 1.12, TANK.foot - 0.04, TANK.foot + 0.03, 1.43, 1.452);
    }
  });
}

function coalBody(t: Steam): void {
  const m = t.m;
  m.scope("coal bunker", () => {
    const drop = 0.08;
    hoop(t, "paint", BODY.x0, bodySection(drop), BODY.x1, bodySection(0), true);
    // the lagged sheet between it and the cab
    t.box("works", 0.16, BODY.x0 + 0.01, 2.77, 3.56, -1.2, 1.2);
    for (const s of [-1, 1]) {
      const n = (i: number): Vec3 => { const [a, b] = [SIDE[i]!, SIDE[i + 1]!]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [0, (a[1] - b[1]) / l, (s * (b[0] - a[0])) / l]; };
      const on = (off: number): Place => ([x, y]) => [t.X(x), y, s * (out(y) + off)];
      const both = (o: Pt[], i: number) => {
        const v = n(i);
        sheet(t, "paint", on(0), o, v);
        sheet(t, "black", on(-0.025), o, [0, -v[1], -v[2]]);
      };
      // the side sheets behind the bulkhead: strips up the shoulder, columns along the fin
      const rimX = (y: number): number => { const i = RIM.findIndex((p) => p[1] <= y + 1e-6); const [a, b] = [RIM[Math.max(0, i - 1)]!, RIM[i]!]; return a[1] === b[1] ? b[0] : a[0] + ((a[1] - y) / (a[1] - b[1])) * (b[0] - a[0]); };
      for (let i = 1; i + 1 < SIDE.length; i++) {
        const [y0, y1] = [SIDE[i]![0], SIDE[i + 1]![0]];
        both([[BODY.x1, y0], [rimX(y0), y0], ...(i + 2 < SIDE.length ? [[rimX(y1), y1] as Pt] : []), [BODY.x1, y1]], i);
      }
      const fin = RIM.filter((p) => p[1] <= SIDE[1]![0]);
      both([[BODY.x1, FOOT], [fin[0]![0], FOOT], fin[0]!, [BODY.x1, SIDE[1]![0]]], 0);
      for (let i = 0; i + 1 < fin.length; i++) both([[fin[i]![0], FOOT], [fin[i + 1]![0], FOOT], fin[i + 1]!, fin[i]!], 0);
      const end = fin.at(-1)![0];
      m.facets("paint", [[t.X(end), FOOT, s * 1.24], [t.X(end), 2.88, s * 1.24], [t.X(end), 2.88, s * 1.215], [t.X(end), FOOT, s * 1.24], [t.X(end), 2.88, s * 1.215], [t.X(end), FOOT, s * 1.215]], [-1, 0, 0]);
      // the bright bead along the rim and the red line under it
      pipe(t, "strap", RIM.map(([x, y]): [number, number, number] => [x, y, s * (out(y) - 0.012)]), 0.018, 4);
      line(t, "lining", on(0.006), [0, 0.1, s], folded([[7.76, 2.96], [7.5, 2.985], [6.5, 2.93], [6.12, 2.995], [5.8, 3.13], [5.5, 3.35], [5.42, 3.42], [5.17, 3.74], [5.13, 3.78], [5.0, 3.94], [4.86, 3.985], [2.8, 3.95], [0.8, 3.9], [0.7, 3.78], [0.68, 3.42], [0.68, 2.93]]), 0.02);
    }
    // the coal's opening in the flat crown
    for (const s of [-1, 1]) t.sideBox("works", s, 0.9, 4.86, 4.1, 4.185, 0.74, 0.78);
  });
  m.scope("bulkhead", () => {
    const x = BODY.x1;
    const face = (off: number) => onEnd(t, -1, x, off);
    csdNumberPlate(t, { end: -1, x: x + 0.004 }, 3.86, CSD475_TENDER_NUMBER, { w: 0.53, h: 0.19 });
    sheet(t, "inside", face(0.004), [[-0.07, 3.64], [0.07, 3.64], [0.07, 3.71], [-0.07, 3.71]], [-1, 0, 0]);
    // the flaps' ledges, the irons under the crown, the frame of the stoker's door
    for (const [a, b] of [[-0.95, -0.2], [0.2, 0.95]] as const) t.box("works", x, x + 0.03, 3.3, 3.325, a, b);
    line(t, "works", face(0.004), [-1, 0, 0], [[-1.0, 2.95], [1.0, 2.95], [1.0, 3.62], [-1.0, 3.62]], 0.014, { closed: true });
    for (const z of [-0.3, 0.3]) t.box("strap", x, x + 0.05, 4.08, 4.1, z - 0.09, z + 0.09);
  });
  m.scope("coal", () => {
    const heap = (k: number): Ring => mirrored([[0.735, 4.0], [0.735, 4.13], [0.42, 4.13 + 0.15 * k], [0, 4.13 + 0.21 * k]]);
    const xs: Pt[] = [[0.92, 0.1], [1.7, 0.35], [2.7, 0.9], [3.9, 1], [4.55, 0.7], [4.85, 0.1]];
    for (let i = 0; i + 1 < xs.length; i++) hoop(t, "coal", xs[i]![0], heap(xs[i]![1]), xs[i + 1]![0], heap(xs[i + 1]![1]), i === 0 || i === xs.length - 2);
    const rise = (x: number): number => { for (let i = 1; i < xs.length; i++) if (x <= xs[i]![0]) return xs[i - 1]![1] + ((x - xs[i - 1]![0]) / (xs[i]![0] - xs[i - 1]![0])) * (xs[i]![1] - xs[i - 1]![1]); return 0; };
    for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) {
      const x = 1.1 + i * 0.315 + (j % 2) * 0.15;
      const z = (j - 1.5) * 0.35 + (((i * 7 + j * 3) % 5) - 2) * 0.03;
      const r = 0.12 + ((i * 3 + j * 5) % 4) * 0.022;
      const h = 4.13 + (Math.abs(z) < 0.42 ? 0.21 - Math.abs(z) * 0.14 : 0.15 * (1 - (Math.abs(z) - 0.42) / 0.32)) * rise(x);
      m.loft("coalLump", ngon(5, r, (i + j) * 0.7, t.X(x), z), h - 0.05, ngon(5, r * 0.5, (i + j) * 0.7 + 0.3, t.X(x) + 0.02, z), h + r * 0.4);
    }
  });
}

/** Two steps on their hangers at source x, beside the frame. */
function steps(t: Steam, s: number, x: number): void {
  for (const y of [0.48, 0.87]) t.sideBox("grey", s, x - 0.16, x + 0.16, y, y + 0.03, 1.08, 1.45);
  for (const e of [-1, 1]) t.m.slab("black", [[t.X(x + e * 0.13), 1.1, s * 1.08], [t.X(x + e * 0.13), 1.1, s * 1.36], [t.X(x + e * 0.13), 0.47, s * 1.24], [t.X(x + e * 0.13), 0.47, s * 1.1]], [-0.02, 0, 0]);
}

function ends(t: Steam): void {
  const m = t.m;
  m.scope("front end", () => {
    // the narrower box before the tank, its red rails at the doorway
    t.box("works", 0.0, TANK.x0 + 0.01, 1.1, 3.055, -1.3, 1.3);
    t.box("black", 0.0, 0.3, 3.055, 3.085, -1.32, 1.32);
    t.box("frame", 0, 0.5, 0.75, 1.0, -0.3, 0.3);
    for (const s of [-1, 1]) grabRail(t, "lining", [0.05, 1.8, s * 1.36], [0.05, 3.02, s * 1.36], [0, 0, -s * 0.07], 0.02);
  });
  m.scope("rear", () => {
    const X = TANK.x1;
    const face = (off: number) => onEnd(t, -1, X, off);
    const n: Vec3 = [-1, 0, 0];
    line(t, "lining", face(0.005), n, [[-1.2, 1.15], [1.2, 1.15], [1.255, 1.2], [1.27, 2.0], [1.27, 2.56], [-1.27, 2.56], [-1.27, 2.0], [-1.255, 1.2]], 0.02, { closed: true });
    // the ladder in the middle, each stile bent over the deck in a hoop
    for (const z of [-0.17, 0.17]) {
      const arc = [0, 30, 60, 90, 120, 150, 180].map((d): [number, number, number] => { const k = (d * Math.PI) / 180; return [X - 0.1 + 0.19 * Math.cos(k), 3.0 + 0.19 * Math.sin(k), z]; });
      pipe(t, "black", [[X + 0.09, 1.6, z], ...arc, [X - 0.29, 2.78, z]], 0.02, 5);
      for (const y of [1.66, 2.5]) t.box("black", X, X + 0.09, y, y + 0.03, z - 0.012, z + 0.012);
    }
    for (let i = 0; i < 5; i++) t.box("strap", X + 0.07, X + 0.11, 1.62 + i * 0.28, 1.645 + i * 0.28, -0.165, 0.165);
    for (const z of [-0.09, 0.09]) m.rod("fitting", [t.X(X + 0.03), 1.2, z], [t.X(X + 0.03), 2.6, z], 0.014, 4);
    for (const s of [-1, 1]) {
      // the maker's brass plates over the long red rails
      m.slab("brass", ([[-0.17, 2.31], [0.17, 2.31], [0.17, 2.46], [-0.17, 2.46]] as Pt[]).map(([u, v]) => onEnd(t, -1, X, 0.015)([s * 1.05 + u, v])), [0.02, 0, 0]);
      for (const [y, w, h] of [[2.415, 0.27, 0.035], [2.36, 0.2, 0.016], [2.335, 0.24, 0.012]] as const) line(t, "black", face(0.018), n, [[s * 1.05 - w / 2, y], [s * 1.05 + w / 2, y]], h);
      pipe(t, "lining", [[X - 0.01, 2.24, s * 1.13], [X + 0.07, 2.24, s * 1.13], [X + 0.09, 2.2, s * 1.13], [X + 0.09, 1.25, s * 1.13], [X + 0.07, 1.2, s * 1.13], [X - 0.01, 1.2, s * 1.13]], 0.021, 5);
      // the lamps on their red brackets
      beamLamp(t, -1, BEAM + 0.12, 1.5, s * 0.86, 1.3, { r: 0.125 });
      t.box("beam", BEAM - 0.14, BEAM + 0.1, 1.27, 1.31, s * 0.86 - 0.19, s * 0.86 + 0.19);
      // the electric leads and their sockets
      pipe(t, "fitting", [[X + 0.02, 1.3, s * 0.7], [X + 0.02, 1.68, s * 0.7], [X + 0.02, 1.7, s * 0.66], [X + 0.02, 1.7, s * 0.24]], 0.014, 4);
      t.box("fitting", X, X + 0.07, 1.42, 1.54, s * 0.7 - 0.05, s * 0.7 + 0.05);
      t.box("black", 7.5, 7.6, TANK.deck - 0.02, 2.92, s * 1.03, s * 1.1);
    }
    pipe(t, "strap", [[X + 0.02, 1.7, 0.24], [X + 0.02, 2.0, 0.24], [X + 0.02, 2.62, 0.3], [X - 0.04, 2.8, 0.3], [X - 0.6, 2.85, 0.12]], 0.015, 4);
    // the upper lamp on the deck between the hoops
    beamLamp(t, -1, 7.5, 2.95, 0, TANK.deck - 0.02, { r: 0.14 });
  });
  m.scope("buffer beam", () => {
    t.box("beam", BEAM - 0.14, BEAM, 0.92, 1.27, -1.08, 1.08);
    for (const s of [-1, 1]) t.sideBox("black", s, TANK.x1 - 0.1, BEAM - 0.14, 0.9, 1.25, 0.7, 1.07);
    t.box("grey", TANK.x1 - 0.02, BEAM - 0.02, 1.272, 1.3, -1.1, 1.1);
    t.box("frame", 7.6, BEAM - 0.13, 0.75, 1.2, -0.7, 0.7);
    roundBuffers(t, -1, BEAM, END, 0.22);
    couplingAndHose(t, -1, BEAM);
    for (const s of [-1, 1]) {
      // the red stirrup under each buffer
      pipe(t, "steps", [[BEAM + 0.02, 0.92, s * 1.0], [BEAM + 0.02, 0.8, s * 0.97], [BEAM + 0.02, 0.8, s * 0.55], [BEAM + 0.02, 0.92, s * 0.52]], 0.014, 4);
      steps(t, s, 8.2);
      steps(t, s, 0.3);
    }
  });
  // the thick heating pipe under the left side's foot
  pipe(t, "fitting", [[8.0, 0.78, -1.3], [7.6, 0.9, -1.36], [5.8, 1.0, -1.36], [3.6, 1.0, -1.36], [3.3, 0.95, -1.2]], 0.045, 6);
  m.scope("brake gear", () => {
    // the brake cylinder on the right between the bogies, a reservoir on the left
    for (const s of [-1, 1]) {
      lying(t, "black", s * 1.12, 0.84, [[0.12, 3.12], [0.17, 3.17], [0.17, 3.98], [0.13, 4.0], [0.13, 4.06]], 12);
      lying(t, "fitting", s * 1.12, 0.84, [[0.07, 4.05], [0.07, 4.26]], 6);
      for (const x of [3.3, 3.75]) t.sideBox("fitting", s, x, x + 0.04, 0.66, 1.1, 0.94, 1.0);
      m.rod("steps", [t.X(4.12), 0.72, s * 1.22], [t.X(4.24), 0.62, s * 1.24], 0.016, 4);
    }
  });
}

/** A bogie's plate frames outside the wheels as on the photographs: round roller boxes in their cut-outs, spring seats beside them, the bolster's window with its leaf pads. */
function truck(t: Steam, f: { x0: number; x1: number; y: number }): void {
  const Z = 1.04;
  const [a, b] = AXLES.filter((x) => x > f.x0 && x < f.x1) as [number, number];
  const mid = (a + b) / 2;
  for (const s of [-1, 1]) {
    const e0 = Math.max(f.x0, a - 0.54);
    panel(t, "grey", s, [[e0, 0.42], [b + 0.54, 0.42], [b + 0.5, 0.6], [b + 0.34, 0.99], [a - 0.34, 0.99], [Math.max(e0, a - 0.5), 0.6]], Z, 0.05);
    const at = onSide(t, s, Z + 0.004);
    for (const [x, y] of [[a - 0.33, 0.68], [a + 0.33, 0.85], [a + 0.5, 0.63], [b - 0.5, 0.63], [b - 0.33, 0.85], [b + 0.33, 0.68]] as const) sheet(t, "inside", at, ngon(8, 0.055, 0, x, y) as Pt[], [0, 0, s]);
    for (const x of [a, b]) {
      sheet(t, "inside", at, [[x - 0.19, 0.44], [x + 0.19, 0.44], [x + 0.19, 0.72], [x + 0.13, 0.79], [x - 0.13, 0.79], [x - 0.19, 0.72]], [0, 0, s]);
      const ring = (r: number) => ngon(12, r, 0, t.X(x), 0.5);
      t.m.sweep("fitting", "z", ring(0.18), s * Z, ring(0.17), s * (Z + 0.08));
      t.m.sweep("fitting", "z", ring(0.17), s * (Z + 0.08), ring(0.135), s * (Z + 0.12), true);
      t.m.sweep("strap", "z", ring(0.09), s * (Z + 0.12), ring(0.08), s * (Z + 0.14), true);
      for (const d of [-0.31, 0.31]) {
        if (x + d < 0.14) continue;
        t.cylY("fitting", x + d, s * (Z + 0.03), 0.37, 0.5, 0.1, 8);
        t.sideBox("black", s, x + d - 0.12, x + d + 0.12, 0.33, 0.37, Z - 0.04, Z + 0.14);
      }
    }
    // the window over the bolster, the two pads sloping out under it
    sheet(t, "inside", at, [[mid - 0.2, 0.66], [mid + 0.2, 0.66], [mid + 0.2, 0.92], [mid - 0.2, 0.92]], [0, 0, s]);
    line(t, "strap", onSide(t, s, Z + 0.008), [0, 0, s], [[mid - 0.17, 0.68], [mid + 0.17, 0.68], [mid + 0.17, 0.84], [mid - 0.17, 0.84]], 0.03, { closed: true });
    for (const e of [-1, 1]) t.m.slab("fitting", ([[0.02, 0.66, 0.01], [0.17, 0.66, 0.01], [0.19, 0.42, 0.15], [0.02, 0.42, 0.15]] as Vec3[]).map(([u, y, d]): Vec3 => [t.X(mid + e * u), y, s * (Z + d)]), [0, -0.04, 0]);
    t.sideBox("strap", s, mid - 0.24, mid + 0.24, 0.35, 0.41, Z, Z + 0.17);
  }
  t.box("frame", mid - 0.3, mid + 0.3, 0.45, 0.95, -0.95, 0.95);
}

const palette = (paint: string, o: Record<string, MaterialSpec>) => csdPalette(paint, {
  ...o,
  coalLump: { color: "#303136", metallic: 0.1, roughness: 0.6 },
  brass: { color: "#8d7440", metallic: 0.35, roughness: 0.5 },
  // the tender's plates are red with white figures
  plateFrame: { color: "#e2e2dd", roughness: 0.5 },
  plateText: { color: "#ecebe6", roughness: 0.5 },
});

/** The tender's spec in the engine's colours. */
export function csd475Tender(paint: string, colours: Record<string, MaterialSpec>): LocoSpec {
  return {
    title: "CSD 475.1 tender",
    palette: palette(paint, colours),
    heads: [0, END],
    beams: { front: false, rear: false },
    bogies: [{ x0: 0.06, x1: 2.97, y: 0.55 }, { x0: 4.36, x1: 7.31, y: 0.55 }],
    ownTruckFrames: true,
    drawOnTruckFrame: truck,
    gear: { wheels: AXLES.map((x) => ({ x, d: 1.0, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "black", leanWheels: true, outerFacesOnly: true },
    extras: (t) => {
      tank(t);
      coalBody(t);
      ends(t);
      t.box("frame", 0.2, 8.0, 0.8, TANK.foot + 0.02, -0.6, 0.6);
    },
  };
}

/** The tender's distant spec. */
export function csd475TenderLod(paint: string, colours: Record<string, MaterialSpec>): LocoSpec {
  const s = csd475Tender(paint, colours);
  return {
    ...s,
    beams: { front: false, y0: 0.92, y1: 1.27, length: [0.3, END - BEAM], half: 1.08 },
    frame: { x0: 0.2, x1: 8.3, top: 1.1 },
    prisms: [
      { name: "tank", x0: 0.02, x1: TANK.x1, half: [[1.44, TANK.foot], [1.48, 1.6], [1.47, TANK.deck]] },
      { name: "coal body", x0: 0.3, x1: 5.15, half: [[1.24, TANK.deck], [1.2, 3.78], [0.93, 4.13]] },
    ],
    coal: { x0: 0.92, x1: 4.8, y: 4.13, half: 0.72, rise: 0.2 },
  };
}
