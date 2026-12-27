// The tender of the Taiwan Railway CT273 (traCt270.ts): the C57's 12-17 in size, but plain-sided
// with square front corners, its coal sides falling to the low rear end in an S, a flat locker round
// each front corner, and the tank low on a deep black sill. The trucks and the rear beam are the
// DT668's, whose plate frames and long leaf springs CT273's close-up shows too. No photograph found
// shows CT273's back: its lamp, plate and irons follow DT668's. Lengths are metres from the drawbar.

import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { pipe, sidePlate, turned } from "./deSteam01Parts.ts";
import { headlamp, shifted, wheelBack } from "./jnrD51Parts.ts";
import { C57_ENGINE, C57_LENGTH } from "./jnrC57Parts.ts";
import { closedRail } from "./traDt650Parts.ts";
import { DT_TENDER, rearBeam, truck } from "./traDt650Tender.ts";
import { ctPalette, endPlate } from "./traCt270Parts.ts";

const L = C57_LENGTH - C57_ENGINE;
/** The published 5.3 m in all: two trucks of 1.7 m. */
const AXLES = [0.9, 2.6, 4.5, 6.2];
const TANK = [0.72, 6.68] as const;
const FOOT = 1.08, LOW = 2.5, TOP = 3.1, HALF = 1.4;
/** The coal side's rear end, from its top down to the tank's back. */
const FALL: Pt[] = [[6.08, TOP], [6.25, TOP - 0.04], [6.36, TOP - 0.14], [6.46, LOW + 0.24], [6.55, LOW + 0.1], [TANK[1] - 0.01, LOW + 0.03], [TANK[1], LOW]];
const COAL_END = 5.95;
/** The tank's broad plates are the greyest of the whole engine, its lockers darker. */
const palette = () => ({ ...ctPalette(), paint: { color: "#484848", roughness: 0.5 }, fitting: { color: "#323232", roughness: 0.5 } });

function body(t: Steam): void {
  const m = t.m;
  m.scope("tank", () => {
    t.section("paint", TANK[0], TANK[1], mirrored([[HALF, FOOT], [HALF, LOW]]));
    for (const s of [-1, 1]) {
      const P = (o: readonly Pt[]) => sidePlate(t, "paint", s, o, HALF - 0.04, HALF);
      P([[TANK[0], LOW], [FALL[0]![0], LOW], [FALL[0]![0], TOP], [TANK[0] + 0.03, TOP], [TANK[0], TOP - 0.03]]);
      for (let i = 0; i + 2 < FALL.length; i++) P([[FALL[i]![0], LOW], [FALL[i + 1]![0], LOW], FALL[i + 1]!, FALL[i]!]);
      // the bead along the edge
      for (const [p, q] of [[[TANK[0] + 0.03, TOP], FALL[0]!], [FALL[0]!, FALL[2]!], [FALL[2]!, FALL[3]!], [FALL[3]!, FALL[5]!]] as const) m.rod("edge", [t.X(p[0]!), p[1]!, s * (HALF - 0.009)], [t.X(q[0]!), q[1]!, s * (HALF - 0.009)], 0.015, 5);
      // the flat locker at the front corner
      sidePlate(t, "fitting", s, [[TANK[0] - 0.03, 2.18], [TANK[0], 2.15], [1.19, 2.15], [1.22, 2.18], [1.22, 2.58], [1.19, 2.61], [TANK[0], 2.61], [TANK[0] - 0.03, 2.58]], HALF - 0.05, HALF + 0.075);
    }
    m.rod("edge", [t.X(TANK[1]), LOW, -HALF + 0.02], [t.X(TANK[1]), LOW, HALF - 0.02], 0.015, 5);
  });
  m.scope("coal", () => {
    const w = HALF - 0.04;
    t.box("paint", COAL_END, COAL_END + 0.05, LOW - 0.01, TOP + 0.02, -w, w);
    const st: Array<[number, number, number]> = [[1.05, 2.8, 0.08], [1.5, 2.92, 0.2], [2.6, 2.96, 0.3], [3.8, 2.98, 0.32], [4.9, 2.95, 0.24], [COAL_END, 2.86, 0.1]];
    const ring = (i: number): Pt[] => { const [, y, h] = st[i]!; const j = i % 2 ? 0.1 : -0.08; return [[-w, LOW - 0.02], [w, LOW - 0.02], [w, y], [w * 0.55, y + h * (0.8 + j)], [j, y + h], [-w * 0.55, y + h * (0.8 - j)], [-w, y]]; };
    for (let i = 0; i + 1 < st.length; i++) m.sweep("coal", "x", ring(i), t.X(st[i]![0]), ring(i + 1), t.X(st[i + 1]![0]), i === 0 || i + 2 === st.length);
    t.box("fitting", 0.98, 1.02, LOW, TOP - 0.02, -w, w);
  });
  m.scope("water hatch", () => {
    t.box("fitting", 6.12, 6.5, LOW - 0.01, LOW + 0.09, -0.45, 0.45);
    t.box("seam", 6.16, 6.46, LOW + 0.09, LOW + 0.12, -0.4, 0.4);
  });
  m.scope("tender front", () => {
    t.box("fitting", TANK[0] - 0.05, TANK[0] + 0.01, 1.3, 2.4, -0.55, 0.55);
    t.box("dark", TANK[0] - 0.056, TANK[0] - 0.04, 1.4, 1.95, -0.32, 0.32);
    t.box("black", 0.03, TANK[0], 1.1, 1.17, -1.2, 1.2);
    t.box("black", 0.008, 0.6, 0.82, 0.98, -0.14, 0.14);
    for (const s of [-1, 1]) closedRail(t, "handrail", [[TANK[0] + 0.05, 3.0, s * 1.38], [TANK[0] - 0.1, 3.0, s * 1.4], [TANK[0] - 0.1, 1.2, s * 1.4], [TANK[0] + 0.02, 1.12, s * 1.36]], 0.018, 5);
  });
}

function frame(t: Steam): void {
  t.m.scope("underframe", () => {
    t.box("black", 0.2, TANK[1] + 0.06, 1.0, FOOT + 0.01, -1.31, 1.31);
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 0.05, TANK[1] + 0.06, 0.92, 1.06, 1.3, 1.385);
      t.sideBox("edge", s, 0.05, TANK[1] + 0.06, 1.055, 1.068, 1.302, 1.392);
      t.sideBox("frame", s, 0.4, 6.6, 0.84, 1.0, 0.42, 0.5);
      pipe(t, "pipe", [[3.45, 0.86, s * 1.2], [4.0, 0.86, s * 1.2]], 0.034, 6);
    }
    turned(t, "black", [[3.4, 0.16], [3.95, 0.16], [4.02, 0.08]], 0.5, 0.78, 10);
  });
}

function rear(t: Steam): void {
  const X1 = TANK[1];
  rearBeam(shifted(t, L - DT_TENDER), false);
  t.m.scope("rear lamp", () => {
    headlamp(t, -1, X1 + 0.2, LOW + 0.2, 0, 0.14, 0.24);
    t.box("black", X1 - 0.04, X1 + 0.18, LOW + 0.02, LOW + 0.07, -0.13, 0.13);
  });
  endPlate(t, -1, X1, 2.12);
  t.m.scope("rear fittings", () => {
    for (const s of [-1, 1]) closedRail(t, "handrail", [[X1, 1.62, s * 0.98], [X1 + 0.07, 1.62, s * 0.98], [X1 + 0.07, 1.3, s * 0.98], [X1, 1.3, s * 0.98]], 0.018, 5);
    for (const y of [1.75, 1.99, 2.23]) closedRail(t, "handrail", [[X1 - 0.01, y, 0.96], [X1 + 0.07, y, 0.96], [X1 + 0.07, y, 1.22], [X1 - 0.01, y, 1.22]], 0.018, 4);
  });
}

/** A truck, its wheels backed by still discs behind their spokes. */
function running(t: Steam, b: { x0: number; x1: number }): void {
  truck(t, b, AXLES);
  for (const x of AXLES) if (x > b.x0 && x < b.x1) for (const s of [-1, 1]) wheelBack(t, s, x, 0.43);
}

const GEAR: LocoSpec["gear"] = { wheels: AXLES.map((x) => ({ x, d: 0.86, spokes: 8 })), engines: [], cylinderZ: 1.0, reference: 0, wheelMaterial: "wheel", outerFacesOnly: true, treadMat: "tread" };

export function ct273Tender(): LocoSpec {
  return {
    title: "TRA CT270 tender", palette: palette(), heads: [0, L],
    beams: { front: false, rear: false },
    bogies: [{ x0: 0.35, x1: 3.19, y: 0.55 }, { x0: 3.95, x1: 6.72, y: 0.55 }],
    ownTruckFrames: true, drawOnTruckFrame: running, gear: GEAR,
    extras: (t) => { body(t); frame(t); rear(t); },
  };
}

/** The tender as the distant model's adapter (lodSteam.ts) reads it. */
export function ct273TenderLod(): LocoSpec {
  return {
    title: "TRA CT270 tender", palette: palette(), heads: [0, L],
    beams: { front: false, rear: false },
    frame: { x0: 0.1, x1: 6.74, top: FOOT },
    prisms: [
      { name: "tank", x0: TANK[0], x1: TANK[1], half: [[HALF, FOOT - 0.12], [HALF, LOW]] },
      { name: "coal sides", x0: TANK[0], x1: 6.34, half: [[HALF, LOW], [HALF, TOP]] },
    ],
    coal: { x0: 1.0, x1: COAL_END, y: TOP - 0.05, half: 1.2, rise: 0.15 },
    gear: { ...GEAR, wheels: AXLES.map((x) => ({ x, d: 0.86, spokes: 0 })) },
  };
}
