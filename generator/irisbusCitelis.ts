// The Irisbus Citelis 12M and 18M (docs/models/recognisable-buses.md), the Citybus's successor on
// the same body (citybus.ts): one black field from under the windscreen to the roof's edge with the
// display inside it, silver leaf-shaped lamp housings of three round lenses climbing its lower
// corners, a coloured roof edge that runs down the tail's corners, slanted louvres on the driver's
// side of the tail, three round lamps a side on it, and the gas tanks' hood on the CNG buses.
// Measured on the photographs in assets/irisbus-citelis/. The Skoda 25Tr trolleybus (skoda25tr.ts) is
// built on it and draws its own marks, roof and tail fittings through `CitelisDress`. Heights are metres above the road, u
// metres from the nose, d metres back from an end's tip, lat metres off the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { PaneStyle } from "./busAssembly.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";
import { stalkMirrors, type BusFace } from "./busFace.ts";
import { AGORA_12, AGORA_18, DOORS_12, DOORS_18, DRIVER, clearRuns, onSide, panel, rectangle, roofHood, type Runs, type SideBus } from "./citybus.ts";
import { disc, letter, patch, rounded, toU, wipers } from "./facePatch.ts";

const FLOOR = 0.27;
const SKIRT = 0.8;
const STRIPE = 0.92;
const SILL = 1.28;
/** The foot of the coloured roof edge, and its top. */
const EDGE = 2.83;
const CROWN = 2.95;
const EAVE = 2.87;
const ROOF = 3.0;

export const CITELIS_DOORS = (long: boolean): Runs => (long ? DOORS_18 : DOORS_12);
export const CITELIS_BODIES: Runs = [[0, 8.97], [10.74, 17.83]];
export const CITELIS_PANE: PaneStyle = { glass: [1.32, 2.4], inset: 0.02 };
export const CITELIS_DOOR_TOP = 2.45;
export const CITELIS_PAINT = (length: number): WorldBusSpec["paint"] => [
  [-1, length + 1, FLOOR, SKIRT, "skirt"],
  [0.3, length - 0.2, SKIRT, STRIPE, "stripe"],
  [0.3, length - 0.8, SILL, EDGE, "band"],
  // the roof's edge, its colour running down the tail's corners
  [-1, length + 1, EDGE, CROWN, "edge"],
  [length - 0.8, length + 1, 2.2, EDGE, "edge"],
];

/** What another vehicle on this body draws in place of the bus's route, badge, plates, maker's name, tail slots and roof. */
export interface CitelisDress {
  route: string;
  front: (m: MeshBuilder, n: CabNose) => void;
  rear: (m: MeshBuilder, n: CabNose) => void;
  side: (c: CityCtx, sd: number) => void;
  roof: (c: CityCtx) => void;
  /** The corners a round lamp has, 12 unless given (the short body leaves fewer triangles for a trolleybus's roof). */
  lampSides?: number;
}

// --- the front -------------------------------------------------------------------------

function frontFittings(m: MeshBuilder, n: CabNose, own?: CitelisDress): void {
  m.scope("windscreen", () => patch(m, n, "glass", rounded([-1.72, 1.72], [1.27, 2.44], 0.16, 0.1), 0.005));
  m.scope("destination display", () => {
    panel(m, n, "sign", -1.0, 1.0, 2.52, 2.79, 0.007);
    if (own) letter(m, n, "signText", own.route, 0, 2.585, 0.135, 0.009);
    else letter(m, n, "signText", "64", -0.7, 2.57, 0.16, 0.01);
  });
  m.scope("screen sill", () => patch(m, n, "grille", rounded(toU(n, [[-0.62, 1.1], [0.62, 1.1]]).map(([u]) => u) as [number, number], [1.09, 1.125], 0.02, 0.017, 1), 0.006));
  // the stripe between the lamps, the bumper's seams under them
  m.scope("stripe", () => patch(m, n, "stripe", toU(n, [[-0.76, 0.785], [0.76, 0.785], [0.84, 0.89], [-0.84, 0.89]]), 0.004));
  m.scope("bumper seams", () => { for (const s of [-1, 1]) panel(m, n, "seam", s * 0.85 - 0.005, s * 0.85 + 0.005, 0.32, 0.63, 0.004); });
  if (!own) m.scope("badge", () => {
    n.plate("chrome", 0, 0.625, disc(0.08, 14), 0.014, 0.03);
    n.plate("skirt", 0.008, 0.622, disc(0.052, 12), 0.018, 0.02);
    n.plate("chrome", 0.03, 0.645, [[-0.025, -0.013], [0.042, -0.013], [0.042, 0.016], [-0.025, 0.016]], 0.022, 0.02);
  });
  if (!own) m.scope("plate", () => {
    n.plate("frame", 0, 0.41, rectangle(0.55, 0.14), 0.014, 0.04);
    n.plate("plate", 0, 0.41, rectangle(0.52, 0.11), 0.02, 0.03);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "left" : "right", () => {
    // the housing: from a tip beside the bumper up the corner, its top edge bowed
    const outer: Pt[] = [[1.95, 0.63], [1.95, 1.15], [1.7, 1.155]];
    const inner = toU(n, [[1.06, 1.09], [0.9, 0.9], [0.77, 0.72], [0.735, 0.645], [0.76, 0.63]]);
    const leaf = [...outer, ...inner].map(([u, y]): Pt => [s * u, y]);
    const [cu, cy] = [1.45, 0.82];
    const grown = leaf.map(([u, y]): Pt => [u + s * (Math.abs(u) - cu) * 0.045, y + (y - cy) * 0.05]);
    const wind = (p: Pt[]): Pt[] => (s > 0 ? p : [...p].reverse());
    m.scope("lamps", () => {
      patch(m, n, "seam", wind(grown), 0.006);
      patch(m, n, "housing", wind(leaf), 0.017);
      for (const [lat, y, r, mat] of [[1.1, 1.0, 0.045, "lampAmber"], [1.075, 0.86, 0.06, "lampHead"], [0.925, 0.785, 0.058, "lampHead"]] as const) {
        n.plate("frame", s * lat, y, disc(r + 0.014, own?.lampSides ?? 12), 0.034, 0.05);
        n.plate(mat, s * lat, y, disc(r, own?.lampSides ?? 12), 0.04, 0.05);
      }
    });
    m.scope("fog lamps", () => {
      n.plate("frame", s * 1.0, 0.43, disc(0.055, 10), 0.012, 0.03);
      n.plate("lampHead", s * 1.0, 0.43, disc(0.04, 10), 0.017, 0.03);
    });
  });
  wipers(m, n, [
    [[-0.86, 1.15], [-0.42, 1.4]], [[-0.62, 1.3], [0.36, 1.47]],
    [[0.98, 1.17], [0.44, 1.33]], [[0.8, 1.29], [-0.2, 1.36]],
  ]);
  own?.front(m, n);
}

export const citelisFront = (own?: CitelisDress): BusFace => ({
  bands: [[FLOOR, 0.75, "skirt"], [0.75, 1.2, "body"], [1.2, EDGE + 0.04, "band"], [EDGE + 0.04, CROWN + 0.02, "edge"]], roof: "body",
  face: {
    dJoin: 0.72, dSide: 0.3, joinBack: [[FLOOR, 0.39], [2.6, 0.39], [EAVE, 0.42], [CROWN + 0.02, 0.52], [ROOF, 0.72]],
    profile: [[FLOOR, 0.07], [0.35, 0.015], [0.42, 0], [0.73, 0], [0.77, 0.025], [1.2, 0.04], [2.5, 0.12], [EDGE + 0.02, 0.15], [EDGE + 0.05, 0.135], [CROWN + 0.02, 0.19], [ROOF, 0.48]],
    corner: [[FLOOR, 0.28], [1.2, 0.26], [2.6, 0.22], [ROOF, 0.22]],
    cornerDepth: [[FLOOR, 0.25], [1.2, 0.24], [2.6, 0.19], [ROOF, 0.16]],
    bulge: 0.045, cols: [3, 3, 1, 1], tolerance: 0.05, roofFrom: CROWN + 0.02,
    rows: [0.35, 0.42, 0.73, 0.77, 1.2, 2.0, 2.5, EDGE + 0.02, EDGE + 0.05],
    panes: [],
    fittings: (m, n) => frontFittings(m, n, own),
  },
});
export const CITELIS_FRONT = citelisFront();

// --- the rear --------------------------------------------------------------------------

function rearFittings(m: MeshBuilder, n: CabNose, own?: CitelisDress): void {
  // the window curves back into the roof between the coloured corners
  m.scope("window", () => {
    patch(m, n, "band", rounded(toU(n, [[-0.98, 2.3], [0.98, 2.3]]).map(([u]) => u) as [number, number], [2.23, 2.94], 0.1, 0.08, 2), 0.004);
    patch(m, n, "glass", rounded(toU(n, [[-0.92, 2.3], [0.92, 2.3]]).map(([u]) => u) as [number, number], [2.28, 2.9], 0.08, 0.06, 2), 0.009);
    if (!own) letter(m, n, "body", "IRISBUS", -0.6, 2.32, 0.07, 0.015);
  });
  m.scope("rear route display", () => {
    panel(m, n, "sign", 0.38, 0.82, 2.36, 2.62, 0.017);
    letter(m, n, "signText", own ? own.route.split(" ")[0]! : "64", 0.6, 2.43, 0.13, 0.021);
  });
  // the engine's flap, its two slots on the door side
  m.scope("engine flap", () => {
    const y0 = 0.99;
    for (const s of [-1, 1]) {
      panel(m, n, "seam", s * 0.87 - 0.006, s * 0.87 + 0.006, y0 + 0.1, 2.16, 0.004);
      const cut: Pt[] = [[0.77, y0 - 0.006], [0.875, y0 + 0.1], [0.865, y0 + 0.11], [0.76, y0 + 0.006]];
      patch(m, n, "seam", toU(n, s > 0 ? cut : cut.map(([a, y]): Pt => [-a, y]).reverse()), 0.004);
    }
    panel(m, n, "seam", -0.76, 0.76, y0 - 0.006, y0 + 0.006, 0.004);
    if (!own) for (const y of [1.84, 1.93]) patch(m, n, "grille", rounded(toU(n, [[0.32, y], [0.8, y]]).map(([u]) => u) as [number, number], [y - 0.022, y + 0.022], 0.02, 0.02, 1), 0.006);
  });
  if (!own) m.scope("plate", () => {
    n.plate("frame", 0, 0.8, rectangle(0.55, 0.14), 0.01, 0.03);
    n.plate("plate", 0, 0.8, rectangle(0.52, 0.11), 0.016, 0.03);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      for (const [lat, mat] of [[0.95, "lampRed"], [0.74, "lampRed"], [0.53, "lampHead"]] as const) {
        n.plate("frame", s * lat, 0.8, disc(0.085, own?.lampSides ?? 12), 0.01, 0.03);
        n.plate(mat, s * lat, 0.8, disc(0.07, own?.lampSides ?? 12), 0.016, 0.03);
      }
      n.plate("reflector", s * 0.95, 0.56, rectangle(0.12, 0.05), 0.01, 0.03);
    }
  });
  own?.rear(m, n);
}

export const citelisRear = (own?: CitelisDress): BusFace => ({
  bands: [[FLOOR, 0.67, "skirt"], [0.67, 2.2, "body"], [2.2, CROWN + 0.02, "edge"]], roof: "body",
  face: {
    dJoin: 0.8, dSide: 0.3, joinBack: [[FLOOR, 0.32], [2.2, 0.34], [EAVE, 0.48], [CROWN + 0.02, 0.62], [ROOF, 0.8]],
    profile: [[FLOOR, 0.09], [0.34, 0.015], [0.4, 0], [0.65, 0], [0.68, 0.03], [0.92, 0.03], [2.15, 0.045], [2.25, 0.06], [2.6, 0.13], [EAVE, 0.22], [CROWN + 0.02, 0.36], [ROOF, 0.58]],
    corner: [[FLOOR, 0.26], [ROOF, 0.26]], cornerDepth: [[FLOOR, 0.21], [2.2, 0.21], [ROOF, 0.18]],
    bulge: 0.03, cols: [2, 3, 1, 1], tolerance: 0.05, roofFrom: CROWN + 0.02,
    rows: [0.34, 0.4, 0.65, 0.68, 0.92, 1.5, 2.15, 2.25, 2.6, EAVE],
    panes: [],
    fittings: (m, n) => rearFittings(m, n, own),
  },
});
export const CITELIS_REAR = citelisRear();

// --- the sides and the roof ------------------------------------------------------------

function sides(c: CityCtx, b: SideBus, long: boolean, own?: CitelisDress): void {
  const L = b.length;
  const side = long ? AGORA_18 : AGORA_12;
  const deep: PaneStyle = { ...CITELIS_PANE, vent: 2.02, surroundMat: "ventBar" };
  for (const sd of [-1, 1]) {
    const k = sd > 0 ? "right" : "left";
    for (const [p, q] of side.plain[k]) c.d.pane(sd, c.x(q), c.x(p), CITELIS_PANE);
    for (const [p, q] of side.vent[k]) {
      c.d.pane(sd, c.x(q), c.x(p), deep);
      // the vent is a pair of sliding lights
      onSide(c, "window rails", "ventBar", sd, (p + q) / 2 - 0.016, (p + q) / 2 + 0.016, 2.045, 2.38, 0.029);
    }
    if (sd < 0) {
      c.d.pane(sd, c.x(DRIVER[1]), c.x(DRIVER[0]), CITELIS_PANE);
      onSide(c, "window rails", "ventBar", sd, DRIVER[0] + 0.03, DRIVER[1] - 0.03, 1.6, 1.63, 0.03);
    }
    for (const [p, q] of clearRuns(b, sd, 0.5, L - 0.86, 2.78, CITELIS_DOOR_TOP)) onSide(c, "gutters", "gutter", sd, p, q, 2.785, 2.82, 0.016);
    own?.side(c, sd);
  }
  // the side display in the band ahead of the second door
  onSide(c, "side route display", "sign", 1, 3.72, 4.72, 2.44, 2.68, 0.036);
  onSide(c, "side route display", "signText", 1, 3.8, 4.64, 2.52, 2.6, 0.039);
  // the driver's side of the tail: slanted louvres in a panel; the door side: short level ones
  const slant = 0.16;
  c.d.fit("tail louvres", c.x(L - 0.55), () => {
    const m = c.m();
    const z = -c.hw - 0.008;
    const quad = (mat: string, u0: number, u1: number, ya: number, yb: number, h: number, zz: number): void =>
      m.slab(mat, ([[u0, ya], [u1, yb], [u1, yb + h], [u0, ya + h]] as Pt[]).map(([u, y]): Vec3 => [c.x(u), y, zz]), [0, 0, 0.03]);
    for (let i = 0; i < 12; i++) quad("grille", L - 0.76, L - 0.37, 0.98 + i * 0.085, 0.98 + slant + i * 0.085, 0.045, z);
  });
  if (!own) for (let i = 0; i < 7; i++) onSide(c, "tail louvres", "grille", 1, L - 0.6, L - 0.36, 0.98 + i * 0.075, 1.015 + i * 0.075, 0.008);
  if (own) return;
  // the radiator's slots behind the last wheel, on the driver's side
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
    const u = L - 2.18 + i * 0.235;
    onSide(c, "radiator slots", "grille", -1, u, u + 0.19, 0.43 + r * 0.1, 0.485 + r * 0.1, 0.007);
  }
}

/** The roof: the air conditioner's hood; on CNG the tanks' (the 18M's rear section carries a lower one). */
function roof(c: CityCtx, long: boolean, cng: boolean): void {
  roofHood(c, "air conditioning", "pod", 2.95, [[0.8, 0.66, 3.03], [0.98, 0.75, 3.17], [2.25, 0.75, 3.2], [2.5, 0.68, 3.06]], [0.85, 2.45]);
  if (!cng) return;
  const [u0, u1] = long ? [4.6, 8.9] : [5.4, 11.0];
  roofHood(c, "gas tanks", "pod", 2.9, [[u0 - (long ? 1.2 : 2.0), 0.9, 2.99], [u0, 1.0, 3.12], [u0 + 0.3, 1.08, 3.3], [u1 - 0.35, 1.08, 3.32], [u1, 1.0, 3.1]], [u0, u1]);
  if (long) roofHood(c, "air conditioning", "pod", 2.95, [[10.9, 0.66, 3.05], [11.1, 0.75, 3.17], [12.9, 0.75, 3.2], [13.15, 0.68, 3.06]], [10.95, 13.1]);
}

export const citelisExtras = (c: CityCtx, s: WorldBusSpec, o: { long: boolean; cng: boolean; own?: CitelisDress }): void => {
  c.d.endPaint(1, 1.2, EDGE + 0.04, "band");
  c.d.endPaint(-1, 0.67, STRIPE, "body");
  sides(c, { length: s.length, doors: s.doors, axles: s.axles.map((a) => a.at), bodies: s.bodies ?? [[0, s.length]] }, o.long, o.own);
  if (o.own) o.own.roof(c);
  else roof(c, o.long, o.cng);
  stalkMirrors(c, { back: 0.3, y: 2.62, head: 2.27, fwd: 0.3, w: 0.2, h: 0.42, mat: "frame" });
};
