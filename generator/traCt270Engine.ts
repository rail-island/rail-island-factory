// The engine of the Taiwan Railway CT273 (traCt270.ts): the C57's slim boiler, frames and motion
// with what the photographs of CT273 show in Taiwan's way - the longer dome casing, the serpentine
// cooler pipes on both flanks, two handrails a side, brass safety valves in line behind the casing,
// the pumps under the board's gap, and the cab with one wide window and a tall light over louvres.

import type { LocoSpec } from "./steamLoco.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { annulus, disc, pipe, sideField, sidePlate, turned } from "./deSteam01Parts.ts";
import { BOILER, c57Lod, hoop, skin } from "./jnrC57.ts";
import { C57_ENGINE, C57_RB, C57_WHEELS, c57Gear, c57Truck } from "./jnrC57Parts.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { closedRail } from "./traDt650Parts.ts";
import { CT_BOARD, CT_HALF, ctPalette, deflectors, flankPlate, frontBeam, heater, hoodedLamp, runningBoard, smokeboxFront } from "./traCt270Parts.ts";

const TOP = BOILER.y + BOILER.r;
/** The slim stack: its rim, the radii under the lip and at the foot. */
const CHIMNEY = { x: 2.07, top: 3.945, lip: 0.283, neck: 0.266, foot: 0.25 } as const;
const CAB = { x0: 11.42, x1: 12.92, foot: 1.75, z: 1.4 } as const;
const WIN = { x0: 12.08, x1: 12.82, y0: 2.53, y1: 3.13 };
/** The cab's half section: upright sides to the eaves, a broad arched roof. */
const CAB_HALF: Pt[] = [[CAB.z, CAB.foot], [CAB.z, 3.33], [1.17, 3.55], [0.8, 3.74], [0.42, 3.83], [0, 3.86]];

/** The casing over sand box and dome: blunt in front, level on top, its rear steep and rounded. */
const DOME: Pt[] = mirrored([[0.52, 2.95], [0.52, 3.38], [0.49, 3.57], [0.41, 3.75], [0.29, 3.87], [0.15, 3.93], [0, 3.945]]);
const DOME_X = [5.4, 7.68] as const;
const casing: NonNullable<LocoSpec["volumes"]>[number] = {
  name: "dome casing", sec: DOME,
  plan: [[5.4, 0.26], [5.44, 0.36], [5.53, 0.45], [5.68, 0.505], [5.86, 0.52], [7.0, 0.52], [7.22, 0.5], [7.42, 0.44], [7.57, 0.34], [7.68, 0.2]],
  top: [[5.4, 3.48], [5.44, 3.64], [5.53, 3.79], [5.68, 3.9], [5.86, 3.945], [7.0, 3.915], [7.22, 3.86], [7.42, 3.72], [7.57, 3.5], [7.68, 3.28]],
  bands: [[2.95, 3.945, "paint"]],
};

function boiler(t: Steam): void {
  const m = t.m;
  const { x0, sb, y, r } = BOILER;
  const end = CAB.x0;
  m.scope("barrel", () => turned(t, "paint", [[sb, r], [end + 0.01, r]], 0, y, 28, [false, false]));
  m.scope("boiler bands", () => { for (const x of [4.35, 8.4, 10.0]) turned(t, "seam", [[x - 0.018, r + 0.007], [x + 0.018, r + 0.007]], 0, y, 28, [false, false]); });
  m.scope("smokebox", () => {
    turned(t, "smokebox", [[x0 + 0.05, r + 0.004], [sb, r + 0.004]], 0, y, 28, [false, false]);
    turned(t, "seam", [[sb - 0.05, r + 0.012], [sb - 0.01, r + 0.012]], 0, y, 28, [false, false]);
    t.box("black", 1.55, 2.6, 1.05, 1.85, -0.58, 0.58);
  });
  smokeboxFront(t);
  m.scope("firebox", () => {
    t.section("paint", 9.62, end, mirrored([[0.78, 1.7], [r - 0.006, 2.0], [r - 0.006, 2.47]]));
    t.section("rust", 9.66, end + 0.5, mirrored([[0.6, 1.08], [0.96, 1.34], [0.96, 1.7]]));
  });
}

/** The cooler on side s: one pipe folded to and fro down the flank, each front bend further forward than the one above. */
function cooler(t: Steam, s: number): void {
  // [angle, from x, to x] of its level runs, top first
  const runs: ReadonlyArray<readonly [number, number, number]> = [[16, 8.15, 6.02], [10.5, 6.02, 7.92], [2, 7.92, 5.76], [-3.5, 5.76, 8.0], [-12, 8.0, 5.6], [-17.5, 5.6, 6.5]];
  const pts: Array<readonly [number, number, number]> = [];
  for (const [a, p, q] of runs) { const [y, z] = skin(a, 0.055); pts.push([p, y, s * z], [q, y, s * z]); }
  pipe(t, "rail", pts, 0.023, 4);
  for (const x of [6.55, 7.45]) hoop(t, "fitting", s, x, x, 22, -20, 0.012, 0.03, 2);
}

function boilerFittings(t: Steam): void {
  const m = t.m;
  const end = CAB.x0;
  hoodedLamp(t);
  m.scope("chimney", () => {
    // slim, a little narrower to the foot, on a broad hollow flare
    const ring = (q: number) => ngon(16, q, 0, t.X(CHIMNEY.x), 0);
    const flare: Pt[] = [[0.46, TOP - 0.14], [0.37, TOP - 0.03], [0.305, TOP + 0.04], [0.266, TOP + 0.13], [CHIMNEY.foot + 0.004, TOP + 0.25], [CHIMNEY.neck, 3.875], [CHIMNEY.lip, 3.89]];
    for (let i = 0; i + 1 < flare.length; i++) m.loft("smokebox", ring(flare[i]![0]), flare[i]![1], ring(flare[i + 1]![0]), flare[i + 1]![1], false);
  });
  m.scope("dome fittings", () => {
    for (const s of [-1, 1]) sideField(t, "seam", s, [[6.3, 3.0], [6.315, 3.0], [6.315, 3.38], [6.3, 3.38]], 0.523);
    t.box("fitting", 5.98, 6.32, 3.92, 3.965, -0.16, 0.16);
    // the shut-off wheel on the casing's right foot
    t.cylZ("fitting", 7.05, 3.36, 0.5, 0.68, 0.045, 6);
    t.cylZ("seam", 7.05, 3.36, 0.68, 0.705, 0.095, 10);
  });
  m.scope("safety valves", () => {
    for (const x of [8.43, 8.74]) {
      t.cylY("fitting", x, -0.1, TOP - 0.02, TOP + 0.05, 0.11, 8);
      t.cylY("valve", x, -0.1, TOP + 0.05, TOP + 0.3, 0.058, 8, false);
      t.cylY("valve", x, -0.1, TOP + 0.3, TOP + 0.41, 0.08, 8);
      m.scope("bottom", () => m.cap("valve", ngon(8, 0.08, 0, t.X(x), -0.1), TOP + 0.3, false));
    }
    // the tall whistle on the engine's right of them
    t.cylY("bronze", 8.6, 0.4, 3.05, 3.42, 0.04, 6);
    t.cylY("bronze", 8.6, 0.4, 3.42, 3.6, 0.075, 7);
    t.cylY("bronze", 8.6, 0.4, 3.6, 3.78, 0.045, 6);
  });
  m.scope("turbo generator", () => {
    // lying on the ridge between the safety valves and the cab, the steam stand's valves behind it
    turned(t, "fitting", [[9.95, 0.1], [10.0, 0.185], [10.42, 0.185], [10.46, 0.12], [10.6, 0.12], [10.64, 0.16], [11.0, 0.16]], 0.02, TOP + 0.33, 8);
    t.box("black", 10.08, 10.9, TOP - 0.04, TOP + 0.2, -0.11, 0.15);
    t.box("fitting", 11.1, 11.34, TOP - 0.05, TOP + 0.12, -0.3, 0.3);
    for (const z of [-0.2, 0.2]) t.cylY("fitting", 11.2, z, TOP + 0.12, TOP + 0.27, 0.035, 6);
    for (const s of [-1, 1]) pipe(t, "pipe", [[11.12, TOP + 0.02, s * 0.27], [10.2, TOP + 0.02, s * 0.27], [9.9, TOP - 0.06, s * 0.3]], 0.034, 5);
    // a handle on the casing's rear shoulder
    closedRail(t, "fitting", [[7.2, 3.86, -0.1], [7.3, 3.96, -0.1], [7.3, 3.96, 0.1], [7.2, 3.86, 0.1]], 0.012, 3);
  });
  m.scope("boiler rails", () => {
    for (const s of [-1, 1]) for (const [a, xa, xb, r] of [[35, 2.6, end, 0.023], [25, 4.3, 10.75, 0.021]] as const) {
      const [y, z] = skin(a, 0.075), [yi, zi] = skin(a, -0.01);
      pipe(t, "rail", [[xa, y, s * z], [xb, y, s * z]], r, 5);
      const n = a === 35 ? 5 : 4;
      for (let q = 0; q < n; q++) { const x = xa + 0.15 + ((xb - xa - 0.4) * q) / (n - 1); pipe(t, "fitting", [[x, yi, s * zi], [x, y, s * z]], 0.026, 4); }
    }
  });
  m.scope("cooler pipes", () => { for (const s of [-1, 1]) cooler(t, s); });
  m.scope("sand pipes", () => {
    // three valves at the casing's foot, their pipes parting to the three drivers
    for (const s of [-1, 1]) {
      [[5.75, 4.75], [6.0, 6.2], [6.25, 7.5]].forEach(([x, foot]) => {
        hoop(t, "pipe", s, x!, foot!, 47, -33, 0.024, 0.0185, 3);
        const [y, z] = skin(50, 0.02);
        t.sideBox("fitting", s, x! - 0.045, x! + 0.045, y - 0.05, y + 0.13, z - 0.06, z + 0.05);
      });
    }
  });
  m.scope("steam pipes", () => {
    // from the brass-bodied valve on the ridge ahead of the casing down over both flanks to the board
    t.cylY("bronze", 4.86, 0, TOP - 0.03, TOP + 0.34, 0.085, 8);
    t.cylY("bronze", 4.86, 0, TOP + 0.34, TOP + 0.5, 0.045, 6);
    for (const s of [-1, 1]) {
      hoop(t, "fitting", s, 4.84, 4.7, 70, 5, 0.045, 0.043, 4);
      hoop(t, "fitting", s, 4.7, 4.25, 5, -28, 0.045, 0.043, 2);
      t.cylZ("bronze", 4.86, TOP + 0.13, Math.min(s * 0.05, s * 0.24), Math.max(s * 0.05, s * 0.24), 0.055, 6);
      pipe(t, "fitting", [[4.86, TOP + 0.13, s * 0.22], [4.84, TOP + 0.06, s * 0.3], [4.84, TOP - 0.02, s * 0.32]], 0.043, 5);
    }
  });
  m.scope("board fittings", () => {
    // the lubricator with its wheel on the right behind the deflector
    t.sideBox("fitting", 1, 3.2, 3.68, C57_RB, C57_RB + 0.3, 1.0, 1.25);
    t.cylZ("edge", 3.36, C57_RB + 0.17, 1.25, 1.3, 0.09, 9);
    for (let i = 0; i < 2; i++) t.cylY("fitting", 3.32 + i * 0.22, 1.12, C57_RB + 0.3, C57_RB + 0.36, 0.022, 5);
    for (const s of [-1, 1]) pipe(t, "pipe", [[2.6, C57_RB + 0.05, s * 1.02], [7.3, C57_RB + 0.05, s * 1.02]], 0.032, 5);
    // the reach rod on the left, the brass valve standing at the gap
    const o: Pt[] = [[8.3, 2.3], [9.0, 2.44], [end, 2.62]];
    for (let i = 0; i + 1 < o.length; i++) { const [p, q] = [o[i]!, o[i + 1]!]; sidePlate(t, "fitting", -1, [[p[0], p[1] - 0.1], [q[0], q[1] - 0.1], q, p], 1.0, 1.03); }
    t.cylY("valve", 8.62, -1.12, 2.02, 2.3, 0.035, 6);
    t.cylY("valve", 8.62, -1.12, 2.3, 2.52, 0.052, 7);
    m.scope("bottom", () => m.cap("valve", ngon(7, 0.052, 0, t.X(8.62), -1.12), 2.3, false));
    // the clack and its elbows on the right
    t.cylZ("fitting", 8.27, 2.2, 0.96, 1.2, 0.12, 10);
    pipe(t, "fitting", [[8.27, 2.3, 1.05], [8.27, 2.46, 1.0], [8.05, 2.5, 0.95]], 0.035, 5);
  });
}

/** The pumps standing through the board's gap, reservoirs, pipes and the gear under the cab's front. */
function below(t: Steam): void {
  const m = t.m;
  const drum = (mt: string, x: number, z: number, y0: number, y1: number, r: number, rings: readonly number[], n = 10): void => {
    t.cylY(mt, x, z, y0, y1, r, n);
    m.scope("bottom", () => m.cap(mt, ngon(n, r, 0, t.X(x), z), y0, false));
    for (const y of rings) t.cylY("edge", x, z, y, y + 0.022, r + 0.009, n, false);
  };
  m.scope("feedwater pump", () => {
    // right: one tall lagged can up to 2.5 m, its lower barrel narrower, the valve chest behind
    drum("paint", 7.9, 1.15, 1.72, 2.5, 0.165, [2.43]);
    drum("fitting", 7.9, 1.15, 1.6, 1.72, 0.1, [], 8);
    drum("paint", 7.9, 1.15, 0.97, 1.6, 0.15, []);
    drum("fitting", 8.24, 1.15, 1.32, 1.62, 0.13, [], 8);
    pipe(t, "pipe", [[8.36, 1.5, 1.2], [8.55, 1.6, 1.23], [8.62, 1.78, 1.24], [8.5, 1.93, 1.24], [8.2, 1.955, 1.24]], 0.048, 6);
    // the thick delivery pipe forward over the reservoir, down to the cylinder
    pipe(t, "pipe", [[8.2, 1.955, 1.24], [4.5, 1.95, 1.24], [3.95, 1.86, 1.23], [3.4, 1.72, 1.2], [2.6, 1.72, 1.2]], 0.045, 6);
    for (const x of [7.2, 5.3, 4.6]) t.sideBox("seam", 1, x, x + 0.05, 1.89, C57_RB - 0.04, 1.18, 1.3);
  });
  m.scope("air compressor", () => {
    // left: a slim drum, its smaller fellow, the red-handled cocks on copper pipes
    drum("fitting", 7.75, -1.13, 1.66, 2.03, 0.17, [1.96]);
    drum("black", 7.75, -1.13, 1.48, 1.66, 0.08, [], 8);
    drum("fitting", 7.75, -1.13, 0.96, 1.48, 0.17, [1.4, 1.02]);
    drum("fitting", 8.1, -1.1, 1.55, 2.0, 0.085, [], 7);
    for (const [x, q] of [[8.24, 0], [8.33, 0.05], [8.42, 0.1]] as const) pipe(t, "copper", [[x, 1.98, -1.2], [x, 1.62 - q, -1.24], [x - 0.12, 1.5 - q, -1.25], [x - 0.12, 0.98, -1.25]], 0.0185, 4);
    for (const x of [8.12, 8.21, 8.3]) t.cylZ("hoseRed", x, 1.2, -1.29, -1.22, 0.036, 6);
    t.cylZ("hoseRed", 8.3, 1.92, -1.29, -1.18, 0.045, 7);
  });
  for (const s of [-1, 1]) {
    m.scope("air reservoirs", () => {
      turned(t, "paint", [[5.8, 0.12], [5.88, 0.24], [7.37, 0.24], [7.45, 0.12]], s * 1.09, 1.665, 14);
      for (const x of [6.0, 7.2]) turned(t, "seam", [[x, 0.247], [x + 0.03, 0.247]], s * 1.09, 1.665, 14, [false, false]);
    });
    if (s < 0) m.scope("edge pipe", () => pipe(t, "rail", [[2.7, 1.955, -1.28], [7.35, 1.955, -1.28]], 0.023, 5));
    m.scope("firebox fittings", () => {
      t.box("black", 8.72, 8.82, 1.0, 1.95, Math.min(s * 0.92, s * 1.1), Math.max(s * 0.92, s * 1.1));
      t.sideBox("fitting", s, 9.75, 10.1, 1.5, 1.85, 1.0, 1.24);
      // the feed's folded pipe under the short board, the injector and its red cock before the cab
      closedRail(t, "pipe", [[8.95, 1.93, s * 1.24], [11.34, 1.9, s * 1.24], [11.34, 1.78, s * 1.24], [10.16, 1.78, s * 1.24], [10.16, 1.66, s * 1.24], [11.5, 1.66, s * 1.24]], 0.026, 4);
      t.sideBox("fitting", s, 11.0, 11.37, 1.33, 1.51, 1.08, 1.24);
      t.cylZ("hoseRed", 11.12, 1.58, Math.min(s * 1.16, s * 1.27), Math.max(s * 1.16, s * 1.27), 0.028, 5);
      pipe(t, "pipe", [[11.36, 1.42, s * 1.16], [11.7, 1.2, s * 1.18], [11.95, 0.75, s * 1.16], [12.4, 0.64, s * 1.12]], 0.042, 4);
    });
  }
}

/** The cab: one wide window, the plate and the name frame under it, the round and the tall light ahead over their louvres. */
function cab(t: Steam): void {
  const m = t.m;
  const { x0, x1, foot, z } = CAB;
  m.scope("window frames", () => {
    for (const s of [-1, 1]) {
      const { x0: a, x1: b, y0: c, y1: d } = WIN;
      // the frame with its cut corners, two panes
      sidePlate(t, "fitting", s, [[a - 0.04, c], [a, c - 0.04], [b, c - 0.04], [b + 0.04, c], [b + 0.04, d], [b, d + 0.04], [a, d + 0.04], [a - 0.04, d]], z - 0.01, z + 0.01);
      const half = (a + b) / 2;
      for (const [p, q] of [[a, half - 0.02], [half + 0.02, b]] as const) sideField(t, "glass", s, [[p, c], [q, c], [q, d], [p, d]], z + 0.015);
      const panel = (mt: string, p: number, q: number, y0: number, y1: number, off: number) => t.box(mt, x0 - off, x0 + 0.01, y0, y1, Math.min(s * p, s * q), Math.max(s * p, s * q));
      const pane = (p: number, q: number, y0: number, y1: number, off: number) => m.facets("glass", ([[p, y0], [q, y0], [q, y1], [p, y0], [q, y1], [p, y1]] as const).map(([u, v]): Vec3 => [t.X(x0 - off), v, s * u]), [1, 0, 0]);
      // the tall light beside the boiler under its deep hood, three slats beneath
      panel("fitting", 0.94, 1.35, 2.12, 3.2, 0.012);
      pane(0.98, 1.31, 2.62, 3.16, 0.018);
      for (const y of [2.18, 2.28, 2.38]) m.slab("fitting", [[t.X(x0 - 0.012), y + 0.085, s * 0.99], [t.X(x0 - 0.075), y, s * 0.99], [t.X(x0 - 0.075), y, s * 1.3], [t.X(x0 - 0.012), y + 0.085, s * 1.3]], [0, 0.014, 0]);
      for (const [p, h, q, k] of [[0.84, 3.2, 1.0, 3.275], [1.0, 3.275, 1.26, 3.275], [1.26, 3.275, 1.39, 3.2]] as const) m.slab("fitting", ([[p, h], [q, k], [q, k - 0.025], [p, h - 0.025]] as const).map(([u, v]): Vec3 => [t.X(x0 - 0.2), v, s * u]), [t.X(x0 + 0.01) - t.X(x0 - 0.2), 0, 0]);
      // the round light high beside the crown
      turned(t, "fitting", [[x0 - 0.025, 0.19], [x0 + 0.01, 0.19]], s * 0.43, 3.485, 12, [false, false]);
      annulus(t, "fitting", x0 - 0.025, s * 0.43, 3.485, 0.19, 0.16, 12, 1);
      disc(t, "glass", x0 - 0.018, s * 0.43, 3.485, 0.161, 12, 1);
    }
  });
  m.scope("cab plates", () => {
    for (const s of [-1, 1]) {
      flankPlate(t, s, 12.2, 2.27, z);
      // the slotted name frame behind it, the small door low at the front corner
      t.sideBox("fitting", s, 12.6, 12.84, 2.16, 2.27, z - 0.004, z + 0.016);
      sideField(t, "dark", s, [[12.625, 2.18], [12.815, 2.18], [12.815, 2.25], [12.625, 2.25]], z + 0.02);
      t.sideBox("fitting", s, 11.62, 11.86, 1.88, 2.14, z - 0.004, z + 0.014);
      t.sideBox("lining", s, x0, x1, foot + 0.003, foot + 0.075, z - 0.004, z + 0.012);
    }
  });
  m.scope("cab back", () => {
    const o: Pt[] = mirrored([[1.22, 1.98], [1.22, 3.24], [1.05, 3.42], [0.75, 3.58], [0.4, 3.69]]);
    m.facets("dark", o.slice(1, -1).flatMap((p, i): Vec3[] => [o[0]!, p, o[i + 2]!].map(([a, b]): Vec3 => [t.X(x1 + 0.006), b, a])), [-1, 0, 0]);
    t.box("black", x1 - 0.3, C57_ENGINE - 0.03, 1.12, 1.2, -1.2, 1.2);
    t.box("black", x1 - 0.3, x1 - 0.02, 0.85, foot + 0.01, -0.9, 0.9);
    t.box("black", x1 - 0.05, C57_ENGINE - 0.008, 0.8, 1.0, -0.15, 0.15);
  });
  m.scope("cab roof", () => {
    // the ventilator, the gutters with their drain pipe, the roof carried on to the tender
    t.box("roof", x0 + 0.5, x1 - 0.2, 3.82, 3.915, -0.42, 0.42);
    for (const s of [-1, 1]) {
      t.sideBox("fitting", s, x0 - 0.04, x1 + 0.1, 3.335, 3.36, 1.38, 1.445);
      pipe(t, "fitting", [[12.9, 3.34, s * 1.43], [12.9, 1.8, s * 1.43]], 0.0195, 5);
    }
    const arch = (d: number): Pt[] => mirrored([[1.42, 3.34 - d], [1.19, 3.575 - d], [0.81, 3.765 - d], [0.43, 3.855 - d], [0, 3.885 - d]]);
    m.sweep("roof", "x", arch(0.02), t.X(12.7), arch(0.02), t.X(C57_ENGINE - 0.01), true);
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      for (const x of [12.42, 12.72]) t.sideBox("fitting", s, x, x + 0.03, 0.55, foot, 1.26, 1.3);
      for (const y of [0.55, 0.86, 1.17, 1.48]) t.sideBox("fitting", s, 12.42, 12.75, y, y + 0.03, 1.2, 1.37);
      pipe(t, "handrail", [[13.0, 3.1, s * 1.3], [13.0, 3.05, s * 1.42], [13.0, 1.55, s * 1.42], [12.94, 1.2, s * 1.38]], 0.02, 5);
    }
  });
}

const BOARD_LOD: Pt[] = [...CT_BOARD.slice(0, 3), [CAB.x0, C57_RB]];

/** The C57's wheels in a few facets less: this engine carries more pipework. */
const WHEELS: NonNullable<LocoSpec["gear"]>["wheels"] = C57_WHEELS.map((w) => (w.sides ? { ...w, sides: 24 } : w));

/** The engine as drawn. */
export function ct273Spec(): LocoSpec {
  return {
    title: "TRA CT270", palette: ctPalette(), heads: [0, C57_ENGINE],
    beams: { front: false, rear: false },
    chimney: { x: CHIMNEY.x, top: CHIMNEY.top, r: CHIMNEY.lip - 0.05, base: 3.1 },
    volumes: [casing],
    frame: { x0: 1.5, x1: 12.6, top: 1.6 },
    cab: { x0: CAB.x0, x1: CAB.x1, half: CAB_HALF, roofY: 3.55, windows: [] },
    bogies: [{ x0: 0.62, x1: 3.68, y: 0.55 }, { x0: 10.5, x1: 11.6, y: 0.6 }],
    ownTruckFrames: true, drawOnTruckFrame: (t, b) => c57Truck(t, b, false),
    gear: { ...c57Gear(CT_HALF - 0.02), wheels: WHEELS },
    extras: (t) => { boiler(t); boilerFittings(t); runningBoard(t, CAB.x0); deflectors(t); heater(t); frontBeam(t); below(t); cab(t); },
  };
}

/** The engine as the distant model's adapter (lodSteam.ts) reads it: the C57's, with this casing, cab, board and paint. */
export function ct273Lod(): LocoSpec {
  const far = c57Lod("c180");
  return {
    ...far, title: "TRA CT270", palette: ctPalette(),
    boiler: { ...far.boiler!, x1: CAB.x0 },
    chimney: { x: CHIMNEY.x, top: CHIMNEY.top, r: 0.27 },
    domes: [{ x: (DOME_X[0] + DOME_X[1]) / 2 - 0.08, top: 3.93, r: 0.5, len: DOME_X[1] - DOME_X[0] - 0.16 }],
    runningBoard: { ...far.runningBoard!, profile: BOARD_LOD, half: CT_HALF },
    deflectors: { outlines: [[[0.56, 1.17], [0.87, 1.17], [1.61, C57_RB], [2.52, C57_RB], [2.52, 2.98], [2.4, 3.12], [0.56, 3.12]]], z: 1.29 },
    cab: { x0: CAB.x0, x1: CAB.x1, half: CAB_HALF, roofY: 3.55, windows: [WIN] },
  };
}

