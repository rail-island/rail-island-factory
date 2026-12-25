// The China Railways DF4 "Dongfeng 4" (Dalian, Datong, Sifang, Ziyang; 1969 on), drawn as the
// common DF4B (from 1984, more than 4,500 built) in two photographed liveries: DF4B 2480, the
// orange-red passenger engine with yellow stripes, and DF4B 1787, the classic dark green. The
// early DF4's grille under the emblem (0127, 3006) and the later DF4C and DF4D bodies are not drawn.
// Published: 21.1 m over the couplers, 3.309 m wide, 4.755 m high, Co-Co on 12.0 m bogie centres,
// 2 x 1.8 m wheelbase, 1.05 m wheels, 138 t.
//
// A full-width body with a bulging cab at either end (cnDf4Cab.ts) on the DF4 family's bogies
// (cnDf4Gear.ts). Here: the machine room between the cabs, its openings, and the roof's
// equipment, measured through the cameras described in cnDf4Cab.ts. Openings by x, + toward the
// No. 2 (cooling) cab, read on 2480 and 1787 from the No. 1 end and on 9221 from the No. 2 end
// (within 10 cm); all of them show the +z side, the other is drawn alike.
//
// Metres, wheel contact at y = 0. See docs/models/china-locos.md.

import type { MaterialSpec, Ring } from "./meshBuilder.ts";
import { MeshBuilder, ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { KIT_PALETTE, c, rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { boxLocoLod, type LocoSpec, type RoofBox, type SideItem } from "./boxLocoKit.ts";
import { DF4_EAVE, DF4_FOOT, DF4_JOINT, DF4_LOW_STRIPE, DF4_PLAN, DF4_ROOF, DF4_STRIPE, DF4_W, DF4_Y0, atX, atZ, df4CabFittings, df4CabShell, type Df4CabPaint } from "./cnDf4Cab.ts";
import { DF4_COUPLER_Y, DF4_GEAR_PALETTE, DF4_HALF, DF4_PIVOT, df4Front, df4Underframe } from "./cnDf4Gear.ts";

/** Length over the couplers (21.1 m). */
export const DF4_LENGTH = 2 * DF4_HALF;
type Span = readonly [number, number];

// ---------------------------------------------------------------------------
// Liveries

/** [x0, x1, half width, top] of the housing, or none; [x, y] of the three horns' mouths. */
export interface RoofEnd { housing: readonly [number, number, number, number] | null; horns: Span }
export interface Df4Livery extends Df4CabPaint {
  /** The value's title (the game's button). */
  title: string;
  /** Body, stripes, roof, the pilot's upper part and red plough, the number plate, the running gear. */
  body: string;
  stripe: string;
  roof: string;
  pilotTop: string;
  pilot: string;
  plate: string;
  gear: string;
  tyre: string;
  /** The two upper openings beside the room door: 2480's plates of round holes, 1787's windows. */
  roomOpenings: "holes" | "windows";
  /** The big cooling louvres stand open (black behind the posts) or shut. */
  shutters: "open" | "shut";
  /** The brake resistor's housing over the No. 2 and the No. 1 cab, and the horns; the units differ. */
  roofEnds: readonly [RoofEnd, RoofEnd];
}

export const DF4_LIVERIES: Record<string, Df4Livery> = {
  // DF4B 2480 (assets/cr-df4): the orange-red passenger livery with yellow stripes, light grey roof and running gear
  orangeWhite: {
    title: "Orange", number: "2480", body: "#e02a1a", stripe: "#f6a50e", roof: "#a9b0b5", pilotTop: "#8b9299", pilot: "#c0272d", plate: "#8e1f22", gear: "#858b90", tyre: "#c9bfa6",
    roomOpenings: "holes", shutters: "shut",
    roofEnds: [{ housing: [8.3, 9.05, 0.55, 4.79], horns: [9.3, 4.7] }, { housing: [8.3, 9.05, 0.55, 4.79], horns: [9.3, 4.7] }],
    sweep: {
      lower: [[0, 1.84], [0.19, 2.01], [0.4, 2.17], [0.57, 2.28], [0.72, 2.365], [0.86, 2.43], [1.0, 2.485], [1.13, 2.525], [1.24, 2.55], [1.34, 2.565], [1.44, 2.575]],
      upper: [[0, 2.0], [0.42, 2.3], [0.58, 2.41], [0.73, 2.51], [0.87, 2.59], [1.0, 2.65], [1.13, 2.7], [1.24, 2.728], [1.34, 2.742], [1.44, 2.745]],
      level: [2.575, 2.735], emblemY: 2.41,
    },
    notice: [atZ(0.93), 1.83, 0.34, 0.2], numberY: [1.845, 0.18],
  },
  // DF4B 1787: the classic dark green with the yellow stripes, slate roof, dark running gear
  green: {
    title: "Green", number: "1787", body: "#1a3b2c", stripe: "#d99a1c", roof: "#6e7280", pilotTop: "#3c404a", pilot: "#c02d30", plate: "#9c2423", gear: "#43484f", tyre: "#6d7072",
    roomOpenings: "windows", shutters: "open",
    // no housing over 1787's No. 1 cab; the No. 2 end, not photographed, as on 9221
    roofEnds: [{ housing: [7.5, 8.42, 0.66, 4.72], horns: [8.85, 4.64] }, { housing: null, horns: [8.55, 4.71] }],
    sweep: {
      lower: [[0, 1.94], [0.12, 2.06], [0.28, 2.19], [0.44, 2.3], [0.58, 2.385], [0.72, 2.455], [0.86, 2.51], [1.0, 2.55], [1.13, 2.577], [1.24, 2.592], [1.34, 2.6], [1.44, 2.6]],
      upper: [[0, 2.14], [0.33, 2.42], [0.44, 2.5], [0.58, 2.585], [0.72, 2.65], [0.86, 2.695], [1.0, 2.732], [1.13, 2.757], [1.24, 2.768], [1.34, 2.772], [1.44, 2.772]],
      level: [2.6, 2.765], emblemY: 2.44,
    },
    notice: [atX(9.74, 2.45), 2.38, 0.27, 0.17], numberY: [1.88, 0.165],
  },
};

/** A colour darkened by factor k. */
const shade = (hex: string, k: number): string =>
  "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, "0")).join("");

const palette = (l: Df4Livery): Record<string, MaterialSpec> => ({
  ...KIT_PALETTE,
  ...DF4_GEAR_PALETTE,
  paint: c(l.body, 0.45),
  paintDark: c(shade(l.body, 0.62), 0.7),
  seam: c(shade(l.body, 0.7), 0.65),
  stripe: c(l.stripe, 0.5),
  stripeDark: c(shade(l.stripe, 0.72), 0.6),
  roof: { color: l.roof, roughness: 0.65 },
  roofDark: c("#3a3e42", 0.75),
  pilotTop: c(l.pilotTop, 0.6),
  pilot: c(l.pilot, 0.55),
  plate: c(l.plate, 0.5),
  rail: { color: "#d3d6d8", metallic: 0.3, roughness: 0.35 },
  bezel: { color: "#b9bdbf", metallic: 0.3, roughness: 0.4 },
  reflector: c("#7f8486", 0.5),
  lampHead: { color: "#c3ccd0", roughness: 0.2, lamp: { role: "head" } },
  // the marker lamps are of a red so dark that they look black unlit
  lampRed: { color: "#4a1216", roughness: 0.25, lamp: { role: "tail" } },
  exhaust: c("#242526", 0.9),
  horn: c("#4a4640", 0.5),
  gear: c(l.gear, 0.7),
  gearLight: c(shade(l.gear, 1.12), 0.65),
  gearDark: c("#2b2e31", 0.8),
  tyre: c(l.tyre, 0.5),
  wheelDisc: c("#3a3230", 0.75),
});

// ---------------------------------------------------------------------------
// The machine room

/** Half the roof's flat and its height at the edge and the ridge. */
const Y_FLAT = DF4_ROOF[1]![0], FLAT = DF4_ROOF[1]![1], Y_RIDGE = DF4_ROOF[2]![0];

function room(m: MeshBuilder): void {
  const X = DF4_JOINT;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      const bands: ReadonlyArray<readonly [number, number, string]> = [
        [DF4_Y0, DF4_LOW_STRIPE[0], "paint"], [DF4_LOW_STRIPE[0], DF4_LOW_STRIPE[1], "stripe"], [DF4_LOW_STRIPE[1], DF4_STRIPE[0], "paint"], [DF4_STRIPE[0], DF4_STRIPE[1], "stripe"], [DF4_STRIPE[1], DF4_EAVE, "paint"],
      ];
      const z = s * DF4_W;
      for (const [a, b, mat] of bands) m.facets(mat, [[-X, a, z], [X, a, z], [X, b, z], [-X, a, z], [X, b, z], [-X, b, z]], [0, 0, s]);
    });
  m.scope("roof", () => {
    for (const s of [-1, 1]) {
      const p: Vec3[] = [[-X, DF4_EAVE, s * DF4_W], [X, DF4_EAVE, s * DF4_W], [X, Y_FLAT, s * FLAT], [-X, Y_FLAT, s * FLAT]];
      m.facets("roof", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 1, s]);
      const q: Vec3[] = [[-X, Y_FLAT, s * FLAT], [X, Y_FLAT, s * FLAT], [X, Y_RIDGE, 0], [-X, Y_RIDGE, 0]];
      m.facets("roof", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 1, 0]);
    }
    for (const e of [-1, 1]) {
      const x = e * X;
      m.facets("roof", [[x, DF4_EAVE, -DF4_W], [x, DF4_EAVE, DF4_W], [x, Y_FLAT, FLAT], [x, DF4_EAVE, -DF4_W], [x, Y_FLAT, FLAT], [x, Y_FLAT, -FLAT], [x, Y_FLAT, -FLAT], [x, Y_FLAT, FLAT], [x, Y_RIDGE, 0]], [e, 0, 0]);
    }
  });
  m.scope("floor", () => m.facets("gearDark", [[-X, DF4_Y0, -DF4_W], [X, DF4_Y0, -DF4_W], [X, DF4_Y0, DF4_W], [-X, DF4_Y0, -DF4_W], [X, DF4_Y0, DF4_W], [-X, DF4_Y0, DF4_W]], [0, -1, 0]));
  m.scope("gutters", () => { for (const s of [-1, 1]) sweepZ(m, "roof", rect(-X, DF4_EAVE - 0.03, X, DF4_EAVE + 0.012), side(s, DF4_W - 0.02, DF4_W + 0.028)); });
}

/** The upper openings' and the lower louvres' heights. */
const UPPER: Span = [2.935, 3.455], LOWER: Span = [2.05, 2.575], BIG: Span = [1.8, 2.675];
/** The cooling room's four upper windows and the big louvres under them (x). */
export const DF4_COOLING: readonly Span[] = [[3.7, 4.63], [4.87, 5.83], [6.05, 7.0], [7.24, 8.17]];
const BIG_LOUVRES: readonly Span[] = [[3.63, 4.72], [4.76, 5.88], [5.92, 7.04], [7.08, 8.19]];
/** The machine room's windows ahead of the side door, the two openings and the two windows behind it. */
export const DF4_ROOM: readonly Span[] = [[0.45, 1.35], [2.02, 2.93]];
const OPENINGS: readonly Span[] = [[-1.55, -0.66], [-3.12, -2.21]];
export const DF4_REAR: readonly Span[] = [[-5.2, -4.3], [-7.02, -6.09]];
const DOOR: Span = [-0.31, 0.2];

function roomSide(m: MeshBuilder, s: number, l: Df4Livery): void {
  const pl: Place = (x, y, d) => [x, y, s * (DF4_W + d)];
  const n: Vec3 = [0, 0, s];
  const rim = (x: Span, y: Span, r: number, mat = "paint"): void => surfacePanel(m, mat, pl, n, roundRect(x[0] - 0.035, x[1] + 0.035, y[0] - 0.035, y[1] + 0.035, r + 0.02, 1), -0.005, 0.016);
  const field = (mat: string, x: Span, y: Span, r: number, d: number): void => surfaceDecal(m, mat, pl, n, [roundRect(x[0], x[1], y[0], y[1], r, r > 0.05 ? 2 : 1)], d);
  const window = (x: Span): void => {
    field("rubber", x, UPPER, 0.08, 0.005);
    field("glass", [x[0] + 0.028, x[1] - 0.028], [UPPER[0] + 0.028, UPPER[1] - 0.028], 0.06, 0.012);
  };
  /** Upright slats flush in front of the dark behind them, so the gaps show at every angle. */
  const slats = (x: Span, y: Span, k: number, back: string, slat: string, d: number): void => {
    field(back, x, y, 0.03, d);
    const p = (x[1] - x[0]) / k;
    const front: Vec3[] = [];
    for (let i = 0; i < k; i++) {
      const a = x[0] + p * (i + 0.25), b = x[0] + p * (i + 0.75), [y0, y1] = [y[0] + 0.02, y[1] - 0.02];
      const q = [pl(a, y0, d + 0.005), pl(b, y0, d + 0.005), pl(b, y1, d + 0.005), pl(a, y1, d + 0.005)];
      for (const j of [0, 1, 2, 0, 2, 3]) front.push(q[j]!);
    }
    m.facets(slat, front, n);
  };
  m.scope("cooling room", () => {
    for (const x of DF4_COOLING) { rim(x, UPPER, 0.06); slats(x, UPPER, 9, l.shutters === "open" ? "black" : "paintDark", l.shutters === "open" ? "gearLight" : "paint", 0.018); }
    for (const x of BIG_LOUVRES) {
      if (l.shutters === "open") {
        field("black", [x[0], x[1]], BIG, 0.01, 0.004);
        sweepZ(m, "paint", rect(x[1] - 0.012, BIG[0], x[1] + 0.052, BIG[1]), side(s, DF4_W - 0.01, DF4_W + 0.022));
        surfaceDecal(m, "gearDark", pl, n, [0.25, 0.5, 0.75].map((k) => { const u = x[0] + (x[1] - x[0]) * k; return rect(u - 0.012, BIG[0], u + 0.012, BIG[1]); }), 0.008);
      } else {
        surfacePanel(m, "paint", pl, n, rect(x[0], BIG[0], x[1], BIG[1]), -0.01, 0.012);
        slats([x[0] + 0.05, x[1] - 0.05], [BIG[0] + 0.05, BIG[1] - 0.03], 9, "paintDark", "paint", 0.014);
      }
    }
  });
  m.scope("room windows", () => { for (const x of [...DF4_ROOM, ...DF4_REAR]) window(x); });
  m.scope("lower louvres", () => {
    // 1787's are bright metal at the No. 1 end only
    const open = l.shutters === "open";
    for (const x of DF4_ROOM) { rim(x, LOWER, 0.04); slats(x, LOWER, 8, open ? "black" : "paintDark", open ? "gearLight" : "paint", 0.018); }
    for (const x of DF4_REAR) { rim(x, LOWER, 0.04); slats(x, LOWER, 8, open ? "black" : "paintDark", open ? "bezel" : "paint", 0.018); }
  });
  m.scope("room openings", () => {
    for (const x of OPENINGS) {
      if (l.roomOpenings === "windows") {
        window(x);
        // under it a deep frame with one narrow dark pane
        rim(x, LOWER, 0.01);
        const [a, b] = [x[0] + 0.24, x[1] - 0.24];
        surfacePanel(m, "paint", pl, n, rect(a - 0.05, LOWER[0] + 0.0, b + 0.05, LOWER[1] - 0.05), 0.0, 0.03);
        surfaceDecal(m, "black", pl, n, [rect(a, LOWER[0] + 0.05, b, LOWER[1] - 0.1)], 0.034);
      } else {
        rim(x, UPPER, 0.06);
        const holes: Ring[] = [];
        for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) holes.push(ngon(6, 0.062, 0, x[0] + ((x[1] - x[0]) * (i + 0.5)) / 5, UPPER[0] + ((UPPER[1] - UPPER[0]) * (j + 0.5)) / 3) as Ring);
        surfaceDecal(m, "paintDark", pl, n, holes, 0.02);
        rim(x, LOWER, 0.04);
        slats(x, LOWER, 8, "paintDark", "paint", 0.018);
      }
    }
  });
  m.scope("room door", () => {
    const [a, b] = DOOR, t = 0.015;
    surfaceDecal(m, "seam", pl, n, [rect(a - t, 1.7, a, 3.56), rect(b, 1.7, b + t, 3.56), rect(a, 3.545, b, 3.56), rect(a, 1.7, b, 1.7 + t)], 0.007);
    field("rubber", [a + 0.09, b - 0.06], [3.0, 3.47], 0.08, 0.005);
    field("glass", [a + 0.115, b - 0.085], [3.028, 3.442], 0.06, 0.012);
    for (const x of [a - 0.06, b + 0.07]) {
      m.rod("rail", pl(x, 1.45, 0.033), pl(x, 2.96, 0.033), 0.016, 4);
      for (const y of [1.45, 2.96]) m.rod("seam", pl(x, y, -0.005), pl(x, y, 0.046), 0.022, 3);
    }
  });
  // the maker's plate at the No. 1 end
  m.scope("maker's plate", () => {
    surfaceDecal(m, "white", pl, n, [roundRect(-8.08, -7.62, 1.275, 1.52, 0.07, 1)], 0.005);
    surfaceDecal(m, "paint", pl, n, [roundRect(-8.055, -7.645, 1.3, 1.495, 0.055, 1)], 0.01);
    surfaceDecal(m, "white", pl, n, [ngon(6, 0.045, 0, -7.85, 1.435) as Ring, rect(-7.99, 1.41, -7.92, 1.46), rect(-7.78, 1.41, -7.71, 1.46), rect(-8.02, 1.355, -7.68, 1.38), rect(-7.93, 1.315, -7.77, 1.335)], 0.014);
  });
}

// ---------------------------------------------------------------------------
// The roof (DF4 3006 from above, DF4B 9221 and 2480 from the side)

/** The two exhaust boxes over the 16V240ZJB engine. */
const EXHAUSTS: readonly number[] = [1.75, -2.4];

function roofEquipment(m: MeshBuilder): void {
  m.scope("radiator shutters", () => {
    // two banks of slatted covers in a frame over the cooling room
    const [x0, x1] = [3.3, 7.3];
    for (const s of [-1, 1]) block(m, "roofDark", x0, x1, Y_FLAT - 0.03, Y_FLAT + 0.1, ...side(s, 0.72, 0.78));
    for (const x of [x0, 5.28, x1 - 0.06]) block(m, "roofDark", x, x + 0.06, Y_FLAT, Y_RIDGE + 0.05, -0.72, 0.72);
    for (let i = 0; i < 10; i++) {
      const x = x0 + 0.12 + i * 0.39;
      m.slab("steel", [[x, 4.485, -0.7], [x, 4.485, 0.7], [x + 0.34, 4.515, 0.7], [x + 0.34, 4.515, -0.7]], [0, -0.012, 0]);
    }
  });
  m.scope("walkway", () => {
    const [x0, x1, y] = [3.35, 7.45, 4.7];
    for (const z of [-0.5, -0.12]) {
      m.rod("roofDark", [x0, y, z], [x1, y, z], 0.024, 4);
      for (const x of [x0 + 0.03, 5.3, x1 - 0.03]) m.rod("roofDark", [x, 4.45, z], [x, y, z], 0.022, 3);
    }
    for (let i = 0; i < 10; i++) { const x = x0 + 0.15 + i * 0.42; block(m, "roofDark", x - 0.02, x + 0.02, y - 0.012, y + 0.012, -0.5, -0.12); }
  });
  m.scope("exhausts", () => {
    for (const x of EXHAUSTS) {
      m.emit("smoke", [x, 4.74, 0], 0.2);
      m.scope("exhaust", () => {
        block(m, "roofDark", x - 0.32, x + 0.32, 4.4, 4.5, -0.46, 0.46);
        block(m, "exhaust", x - 0.24, x + 0.24, 4.5, 4.73, -0.4, 0.4);
        block(m, "black", x - 0.17, x + 0.17, 4.729, 4.738, -0.32, 0.32);
      });
    }
  });
  m.scope("roof hatches", () => {
    // the lifting lids with their loops, the hinges along the edge of the flat
    for (const x of [-7.0, -5.4, -3.8, -0.9]) {
      for (const s of [-1, 1]) {
        const y = 4.445, z = s * 0.42;
        m.rod("roofDark", [x, y - 0.02, z], [x + 0.05, y + 0.1, z], 0.014, 3);
        m.rod("roofDark", [x + 0.34, y - 0.02, z], [x + 0.29, y + 0.1, z], 0.014, 3);
        m.rod("roofDark", [x + 0.04, y + 0.1, z], [x + 0.3, y + 0.1, z], 0.014, 3);
      }
      block(m, "roofDark", x - 0.42, x - 0.4, Y_FLAT - 0.02, Y_RIDGE + 0.012, -0.86, 0.86);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) block(m, "roofDark", -7.4 + i * 1.7, -7.05 + i * 1.7, Y_FLAT - 0.02, Y_FLAT + 0.025, ...side(s, 0.87, 0.96));
  });
  m.scope("roof ladders", () => {
    // four rungs sunk in the slope over the room door
    for (const s of [-1, 1]) {
      const at = (x: number, t: number, d: number): Vec3 => [x, DF4_EAVE + (Y_FLAT - DF4_EAVE) * t + d * 0.67, s * (DF4_W + (FLAT - DF4_W) * t + d * 0.74)];
      const q = [at(0.05, 0.12, 0.004), at(0.55, 0.12, 0.004), at(0.55, 0.9, 0.004), at(0.05, 0.9, 0.004)];
      m.facets("roofDark", [0, 1, 2, 0, 2, 3].map((i) => q[i]!), [0, 0.67, s * 0.74]);
      for (const t of [0.18, 0.4, 0.62, 0.84]) m.slab("roof", [at(0.05, t, 0.012), at(0.55, t, 0.012), at(0.55, t + 0.08, 0.012), at(0.05, t + 0.08, 0.012)], [0, -0.01, -s * 0.01]);
    }
  });
}

/** On the +x cab's dome: the resistor housing with its mesh sides and the three horns ahead of it. */
function roofEnd(m: MeshBuilder, r: RoofEnd): void {
  const base = 4.2, [hx, hy] = r.horns;
  if (r.housing) {
    const [x0, x1, w, y1] = r.housing;
    m.scope("housing", () => {
      const sec: Ring = [[-w, base], [w, base], [w, y1 - 0.09], [w - 0.16, y1], [-w + 0.16, y1], [-w, y1 - 0.09]];
      m.sweep("housing", "x", sec, x0, sec, x1);
      for (const s of [-1, 1]) {
        const pl: Place = (x, y, d) => [x, y, s * (w + d)];
        surfaceDecal(m, "black", pl, [0, 0, s], [rect(x0 + 0.05, 4.44, x1 - 0.05, y1 - 0.11)], 0.004);
        const bars: Ring[] = [], n = 7;
        for (let i = 1; i < n; i++) { const x = x0 + 0.05 + ((x1 - x0 - 0.1) * i) / n; bars.push(rect(x - 0.008, 4.44, x + 0.008, y1 - 0.11)); }
        for (const y of [4.485, 4.535, 4.585]) bars.push(rect(x0 + 0.05, y, x1 - 0.05, y + 0.014));
        surfaceDecal(m, "housing", pl, [0, 0, s], bars, 0.009);
      }
    });
  }
  m.scope("horns", () => {
    for (const z of [-0.32, 0, 0.32]) {
      const x = z === 0 ? hx + 0.06 : hx, y = z === 0 ? hy + 0.04 : hy;
      const a = ngon(8, 0.032, 0, z, y), b = ngon(8, 0.09, 0, z, y);
      m.sweep("horn", "x", a, x - 0.36, a, x - 0.14, false);
      m.sweep("horn", "x", a, x - 0.14, b, x);
      m.facets("black", ngon(8, 0.066, 0, z, y).flatMap((p, i, q): Vec3[] => { const k = q[(i + 1) % q.length]!; return [[x + 0.005, y, z], [x + 0.005, p[1], p[0]], [x + 0.005, k[1], k[0]]]; }), [1, 0, 0]);
      // the valve body it is screwed into
      block(m, "housing", x - 0.42, x - 0.27, base, y + 0.05, z - 0.06, z + 0.06);
    }
  });
}

// ---------------------------------------------------------------------------

/** The DF4B in livery l. */
export function buildDf4(l: Df4Livery): MeshBuilder {
  // 2480's resistor housing is near the roof's grey, 1787's black with soot
  const m = new MeshBuilder({ ...palette(l), housing: c(l.shutters === "shut" ? "#868d92" : "#33363b", 0.75) });
  m.scope("body", () => room(m));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => roomSide(m, s, l));
  const cab = (e: 0 | 1): void => {
    m.scope("shell", () => df4CabShell(m));
    df4CabFittings(m, l);
    m.scope("lower end", () => df4Front(m));
    roofEnd(m, l.roofEnds[e]);
  };
  m.scope("front cab", () => cab(0));
  m.scope("rear cab", () => m.turned(0, () => cab(1)));
  m.scope("roof equipment", () => roofEquipment(m));
  m.scope("underframe", () => df4Underframe(m));
  return m;
}

// ---------------------------------------------------------------------------
// The distant model: the box locomotive kit's, from this body's own tables

const win = (name: string, x: Span, y: Span = UPPER): SideItem => ({ kind: "window", name, x, y });

export function df4Spec(l: Df4Livery): LocoSpec {
  const plan = DF4_PLAN.filter((_, i) => [0, 3, 6, 8, 10].includes(i));
  return {
    palette: { ...palette(l), frame: c("#2b2e31", 0.8), underframe: c(l.gear, 0.7) },
    y0: DF4_FOOT,
    tip: [[DF4_FOOT, 10.22], [2.9, 10.34], [3.74, 10.12], [4.15, 9.62], [Y_RIDGE, 8.8]],
    hw: [[DF4_FOOT, DF4_W], [3.74, DF4_W], [Y_RIDGE, 0.85]],
    endPlan: (_y, w) => plan.map(([z, b]): readonly [number, number] => [(z * w) / DF4_W, b]),
    corner: "end",
    side: [[DF4_FOOT, DF4_LOW_STRIPE[0], "paint"], [DF4_LOW_STRIPE[0], DF4_LOW_STRIPE[1], "stripe"], [DF4_LOW_STRIPE[1], DF4_STRIPE[0], "paint"], [DF4_STRIPE[0], DF4_STRIPE[1], "stripe"], [DF4_STRIPE[1], 3.74, "paint"], [3.74, Y_RIDGE, "roof"]],
    end: [[DF4_FOOT, 1.375, "paint"], [1.375, 1.62, "stripe"], [1.62, 3.74, "paint"], [3.74, Y_RIDGE, "roof"]],
    roof: "roof",
    buffers: DF4_HALF,
    beam: 10.2,
    centreCoupler: DF4_COUPLER_Y,
    frame: { y0: 0.95, y1: DF4_FOOT, half: 10.0, hw: DF4_W - 0.1, mat: "frame" },
    bogies: [-DF4_PIVOT, DF4_PIVOT].map((xc) => ({ xc, axles: [-1.8, 0, 1.8], wheelR: 0.525, frameTop: 0.92 })),
    sideItems: [
      { kind: "window", name: "cab window", x: [9.22, 9.7], y: [2.95, 3.6], mirror: true },
      ...DF4_REAR.map((x, i) => win(`rear window ${i + 1}`, x)),
      ...DF4_ROOM.map((x, i) => win(`room window ${i + 1}`, x)),
    ],
    endItems: [
      { kind: "window", name: "windscreen left", z: [0.156, 1.2], y: [2.94, 3.67] },
      { kind: "window", name: "windscreen right", z: [-1.2, -0.156], y: [2.94, 3.67] },
    ],
    roofItems: [1, -1].flatMap((e, i): RoofBox[] => {
      const h = l.roofEnds[i]!.housing;
      return h ? [{ name: "housing", x: e > 0 ? [h[0], h[1]] : [-h[1], -h[0]], w: [h[2], h[2] - 0.06], y: [4.3, h[3]], mat: "roof" }] : [];
    }),
    // the battery and fuel box between the bogies
    underItems: [[-2.68, 2.42, 0.24, 0.95, 1.42]],
    number: l.number,
  };
}

/** The same locomotive for distant views (docs/models/lod.md). */
export function buildDf4Lod(l: Df4Livery): MeshBuilder {
  return boxLocoLod(df4Spec(l));
}
