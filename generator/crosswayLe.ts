// The Irisbus Crossway LE 12M of 2007 to 2013 (docs/models/recognisable-buses.md), before the
// Iveco facelift: a deep screen with a black brow in a body-coloured frame, a smile-shaped slot
// under the bonnet with creases climbing from it to the corners, clear oblong lamp units let into
// the bumper; a high level window line with a black corner dropping under the driver's window; a
// tail with a black window up into the roof, a lip over a sunken flap, five round lamps a side.
// The body is the published 11.995 x 2.55 x 3.052 m, the rest measured on the photographs in
// assets/irisbus-crossway-le/ (projective fits over the axles). Heights are metres above the
// road, u metres from the nose, d metres back from an end's tip, lat metres off the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { DoorStyle, PaneStyle } from "./busAssembly.ts";
import { archOutline } from "./busBody.ts";
import { sidePoint } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";
import type { BusFace } from "./busFace.ts";
import { clearRuns, onSide, panel, rectangle, roofHood, type Runs, type SideBus } from "./citybus.ts";
import { block } from "./vehicleParts.ts";
import { disc, letter, patch, rounded, toU, wipers } from "./facePatch.ts";
import { strokeText } from "./strokeFont.ts";

const LENGTH = 11.995;
const HEIGHT = 3.052;
const FLOOR = 0.3;
/** The lower colour's top, all round the bus. */
const SKIRT = 0.72;
/** The stripe under the windows, the windows' foot, the black field's top. */
const STRIPE = 1.24;
const SILL = 1.48;
const BLACK = 2.89;
const EAVE = 2.95;
const AXLES = [2.673, 8.703] as const;
const WHEEL = 0.482;

// --- liveries --------------------------------------------------------------------------

/**
 * One operator's paint: `body` the bonnet, the sides and the tail, `skirt` the lower sides and the
 * bumpers, `stripe` under the windows, `roof` over them, `low` the skirt's foot, `hollow` the tail bumper's shaded middle, `pod` the hood.
 */
interface Livery {
  colors: Record<"body" | "skirt" | "stripe" | "roof" | "low" | "hollow" | "pod", string>;
  /** The band under the windscreen in the stripe's colour. */
  brow?: boolean;
  /** The bonnet's colour under the slot, on the bumper. */
  smile?: boolean;
  /** The skirt in two colours. */
  two?: boolean;
  /** Veolia's rings over the rear wheel. */
  rings?: boolean;
  route: string;
  /** The number on the front and the sides, with its ink on each and the operator's name on the side. */
  number?: { text: string; front: string; side?: string };
  name?: string;
}

export const LIVERIES: Record<string, Livery> = {
  // the operator's green and orange, from its Citelis No. 704: no photograph of a Crossway LE in it
  dpmlj: { colors: { body: "#eef0ee", skirt: "#e59a1c", stripe: "#eef0ee", roof: "#eef0ee", low: "#0c5a45", hollow: "#c58214", pod: "#eef0ee" }, two: true, route: "12 LIBEREC" },
  // Nos. 7813 and 7823
  dpmb: { colors: { body: "#f0f1ee", skirt: "#e02a2c", stripe: "#e02a2c", roof: "#f0f1ee", low: "#e02a2c", hollow: "#b91f22", pod: "#f0f1ee" }, brow: true, route: "76 LETISTE", number: { text: "7813", front: "white", side: "stripe" } },
  // No. 4504
  dpp: { colors: { body: "#e4e3dc", skirt: "#b8232b", stripe: "#b8232b", roof: "#e4e3dc", low: "#b8232b", hollow: "#961a21", pod: "#e4e3dc" }, brow: true, route: "124 CHODOV", number: { text: "4504", front: "band" } },
  // No. 1254 of Veolia Transport Praha
  veolia: { colors: { body: "#dc2a2c", skirt: "#8f9499", stripe: "#dc2a2c", roof: "#dc2a2c", low: "#8f9499", hollow: "#777c81", pod: "#dc2a2c" }, smile: true, rings: true, route: "240 CERNY MOST", number: { text: "1254", front: "white" }, name: "VEOLIA" },
};

const COLORS = {
  band: "#17191c", frieze: "#33363a", leaf: "#202326", seam: "#7d8286", ventBar: "#4b5056", black: "#1c1e20", well: "#17181a",
  housing: "#b9bec4", lens: "#dfe5e8", white: "#f2f3f0", signText: "#c3d94a", lampAmber: "#f2c58f", name: "#8d9398", badge: "#9aa0a6",
};

// --- the front -------------------------------------------------------------------------

/** The heights of the lamp units and where the bonnet's creases meet the slot. */
const LAMP = [0.515, 0.695] as const;
const SLOT = 0.81;

/** A convex outline symmetrical about the centre line, from its right half's points ([lat, y], from the centre out along the foot, then back along the top). */
const mirror = (foot: readonly Pt[], top: readonly Pt[]): Pt[] => {
  const right = [...foot, ...top];
  return [...right, ...right.map(([a, y]): Pt => [-a, y]).reverse()].filter((p, i, all) => i === 0 || Math.hypot(p[0] - all[i - 1]![0], p[1] - all[i - 1]![1]) > 1e-6);
};

/** A thin joint painted on an end. */
const joint = (m: MeshBuilder, n: CabNose, lat0: number, lat1: number, y0: number, y1: number, proud: number): void =>
  patch(m, n, "seam", toU(n, [[lat0, y0], [lat1, y0], [lat1, y1], [lat0, y1]]), proud);

function frontFittings(m: MeshBuilder, n: CabNose, v: Livery): void {
  // one black field round both corners, the glass in it under the brow
  m.scope("windscreen", () => {
    patch(m, n, "band", rounded([-1.8, 1.8], [1.255, 2.905], [0.2, 0.2, 0.36, 0.36], [0.05, 0.05, 0.2, 0.2], 3), 0.006);
    patch(m, n, "glass", rounded([-1.74, 1.74], [1.3, 2.46], 0.05, 0.04, 1), 0.011);
  });
  m.scope("destination display", () => {
    panel(m, n, "sign", -0.78, 0.78, 2.54, 2.8, 0.01);
    letter(m, n, "signText", v.route, 0, 2.6, 0.14, 0.013);
  });
  if (v.brow) m.scope("brow band", () => patch(m, n, "stripe", toU(n, mirror([[0.5, 1.075], [0.95, 1.12], [1.2, 1.2]], [[1.2, 1.245]])), 0.005));
  else m.scope("bonnet crease", () => {
    const line: Pt[] = [[0, 1.075], [0.7, 1.083], [1.18, 1.12]];
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const [[a, y], [b, z]] = [line[i]!, line[i + 1]!]; patch(m, n, "seam", toU(n, [[s * a, y - 0.004], [s * b, z - 0.004], [s * b, z + 0.004], [s * a, y + 0.004]]), 0.003, false); }
  });
  // the slot under the bonnet, its foot sagging, and the creases from its ends up to the corners
  m.scope("slot", () => {
    if (v.smile) patch(m, n, "body", toU(n, mirror([[0.25, 0.575], [0.55, 0.62], [SLOT, 0.695]], [[SLOT, SKIRT + 0.002]])), 0.004);
    patch(m, n, "black", toU(n, mirror([[0.3, 0.662], [0.6, 0.678], [SLOT, 0.708]], [[SLOT, SKIRT]])), 0.009);
  });
  m.scope("badge", () => {
    n.plate("badge", 0, 0.9, disc(0.076, 14), 0.016, 0.03);
    n.plate("body", 0.01, 0.896, disc(0.046, 12), 0.021, 0.02);
    // the dolphin's fin and the gap at its tail
    n.plate("badge", -0.062, 0.94, [[-0.035, -0.004], [0.03, -0.018], [0.035, 0.018]], 0.024, 0.03);
    n.plate("body", 0.055, 0.905, rectangle(0.036, 0.034), 0.024, 0.02);
  });
  m.scope("plate", () => {
    n.plate("frame", 0, 0.43, rectangle(0.55, 0.14), 0.012, 0.04);
    n.plate("plate", 0, 0.43, rectangle(0.52, 0.11), 0.018, 0.03);
  });
  if (v.number) m.scope("number", () => letter(m, n, v.number!.front, v.number!.text, 0.52, v.brow ? 1.12 : 1.125, 0.09, 0.012));
  if (v.name) m.scope("operator's name", () => letter(m, n, "white", v.name!, 0.55, 0.9, 0.075, 0.006));
  for (const s of [-1, 1]) m.scope(s > 0 ? "left" : "right", () => {
    // [lat, y] of the outer half, on this side
    const at = (mat: string, pts: readonly Pt[], proud: number): void => patch(m, n, mat, toU(n, pts.map(([a, y]): Pt => [s * a, y])), proud);
    m.scope("crease", () => {
      const line: Pt[] = [[SLOT, SKIRT], [1.0, 0.83], [1.2, 0.985]];
      for (let i = 0; i < 2; i++) { const [[a, y], [b, z]] = [line[i]!, line[i + 1]!]; at("seam", [[a, y - 0.007], [b, z - 0.007], [b, z + 0.007], [a, y + 0.007]], 0.004); }
      at("seam", [[0.79, FLOOR + 0.05], [0.798, FLOOR + 0.05], [0.798, 0.7], [0.79, 0.7]], 0.004);
    });
    m.scope("lamps", () => {
      const [y0, y1] = LAMP;
      at("frame", [[0.825, y0], [1.23, y0], [1.23, y1], [0.825, y1], [0.805, y1 - 0.03], [0.805, y0 + 0.03]], 0.005);
      at("lens", [[0.84, y0 + 0.014], [1.1, y0 + 0.014], [1.1, y1 - 0.014], [0.84, y1 - 0.014], [0.822, y1 - 0.036], [0.822, y0 + 0.036]], 0.01);
      at("lampAmber", [[1.115, y0 + 0.014], [1.22, y0 + 0.014], [1.22, y1 - 0.014], [1.115, y1 - 0.014]], 0.01);
      for (const [lat, r] of [[0.9, 0.06], [1.03, 0.06]] as const) {
        n.plate("housing", s * lat, 0.605, disc(r, 8), 0.018, 0.02);
        n.plate("lampHead", s * lat, 0.605, disc(r * 0.72, 8), 0.024, 0.02);
      }
    });
    m.scope("fog lamps", () => {
      n.plate("frame", s * 1.0, 0.405, disc(0.058, 8), 0.01, 0.03);
      n.plate("lampHead", s * 1.0, 0.405, disc(0.042, 8), 0.016, 0.03);
    });
  });
  wipers(m, n, [[[-0.78, 1.19], [-0.36, 1.39]], [[-0.62, 1.4], [0.36, 1.43]], [[0.86, 1.19], [0.36, 1.33]], [[0.78, 1.36], [-0.12, 1.37]]]);
}

/** The bands of an end's paint: the lower colour, the body's, the roof's over `top`. */
const bands = (v: Livery, top: number): BusFace["bands"] => [
  ...(v.two ? [[FLOOR, 0.5, "low"], [0.5, SKIRT, "skirt"]] as const : [[FLOOR, SKIRT, "skirt"]] as const), [SKIRT, top, "body"],
];

const front = (v: Livery): BusFace => ({
  bands: bands(v, 2.955), roof: "roof",
  face: {
    dJoin: 0.72, dSide: 0.3, joinBack: [[FLOOR, 0.39], [1.2, 0.4], [2.56, 0.445], [EAVE, 0.56], [3.03, 0.63], [HEIGHT, 0.72]],
    // the bumper stands 4 cm ahead of the bonnet; the screen leans back 0.2 m
    profile: [[FLOOR, 0.06], [0.36, 0.01], [0.43, 0], [0.655, 0], [SKIRT, 0.04], [1.25, 0.055], [1.9, 0.12], [2.5, 0.2], [2.955, 0.285], [3.03, 0.37], [HEIGHT, 0.62]],
    corner: [[FLOOR, 0.3], [1.25, 0.3], [2.6, 0.25], [HEIGHT, 0.25]],
    cornerDepth: [[FLOOR, 0.25], [1.25, 0.24], [2.6, 0.15], [HEIGHT, 0.09]],
    bulge: 0.055, cols: [3, 3, 1, 1], tolerance: 0.05, roofFrom: 2.955,
    rows: [0.36, 0.43, ...(v.two ? [0.5] : []), 0.655, SKIRT, 1.25, 1.9, 2.5, 2.72, 2.955],
    panes: [],
    fittings: (m, n) => frontFittings(m, n, v),
  },
});

// --- the rear --------------------------------------------------------------------------

function rearFittings(m: MeshBuilder, n: CabNose, v: Livery): void {
  // the black window from its bowed foot up into the roof, two lamps a side behind it
  m.scope("window", () => {
    const [a, b] = [1.07, 1.07];
    patch(m, n, "band", toU(n, mirror([[0.4, 2.035], [0.82, 2.06], [0.98, 2.12], [a, 2.27]], [[b, 2.92], [1.0, 2.99]])), 0.005);
    patch(m, n, "glass", toU(n, mirror([[0.4, 2.13], [0.8, 2.15], [0.93, 2.23], [0.97, 2.34]], [[0.97, 2.68], [0.92, 2.72]])), 0.01);
  });
  m.scope("high lamps", () => {
    for (const s of [-1, 1]) for (const [lat, mat] of [[0.92, "lampAmber"], [0.75, "lampRed"]] as const) {
      n.plate("housing", s * lat, 2.83, disc(0.064, 8), 0.013, 0.03);
      n.plate(mat, s * lat, 2.83, disc(0.048, 8), 0.018, 0.03);
    }
  });
  m.scope("rear route display", () => {
    panel(m, n, "sign", 0.42, 0.88, 2.36, 2.62, 0.015);
    letter(m, n, "signText", v.route.split(" ")[0]!, 0.65, 2.42, 0.14, 0.02);
  });
  m.scope("names", () => {
    letter(m, n, "white", "IRISBUS", 0.06, 2.05, 0.075, 0.007);
    letter(m, n, "name", "IVECO", 0.78, 1.6, 0.07, 0.006);
  });
  // the flap's edges, running in towards its foot past the lamps
  m.scope("engine flap", () => {
    for (const s of [-1, 1]) {
      const line: Pt[] = [[1.08, 1.795], [1.075, 1.3], [1.02, 1.0], [0.87, SKIRT]];
      for (let i = 0; i < 3; i++) { const [[a, y], [b, z]] = [line[i]!, line[i + 1]!]; patch(m, n, "seam", toU(n, [[s * a - 0.007, y], [s * b - 0.007, z], [s * b + 0.007, z], [s * a + 0.007, y]]), 0.004, false); }
    }
    joint(m, n, -1.08, 1.08, 1.79, 1.802, 0.004);
  });
  m.scope("plate", () => {
    n.plate("frame", 0.03, 0.93, rectangle(0.55, 0.14), 0.02, 0.03);
    n.plate("plate", 0.03, 0.93, rectangle(0.52, 0.11), 0.026, 0.03);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    m.scope("lamps", () => {
      for (const [lat, y, r, mat] of [[1.135, 1.2, 0.042, "lampRed"], [1.13, 1.09, 0.042, "lampHead"], [1.12, 0.985, 0.042, "lampAmber"], [1.095, 0.875, 0.052, "lampRed"], [1.055, 0.77, 0.052, "lampRed"]] as const) {
        n.plate("frame", s * lat, y, disc(r + 0.012, 8), 0.008, 0.03);
        n.plate(mat, s * lat, y, disc(r, 8), 0.015, 0.03);
      }
    });
    n.plate("reflector", s * 0.98, 0.565, disc(0.036, 8), 0.034, 0.03);
  });
  // the bumper is hollowed between two wings that run out from its middle
  m.scope("bumper hollow", () => patch(m, n, "hollow", toU(n, mirror(v.two ? [[0.62, 0.505]] : [[0.44, 0.345], [0.62, 0.47]], [[0.86, 0.65]])), 0.004));
  m.scope("towing cover", () => {
    for (const y of [0.38, 0.565]) joint(m, n, -0.22, 0.22, y - 0.004, y + 0.004, 0.007);
    for (const s of [-1, 1]) joint(m, n, s * 0.22 - 0.004, s * 0.22 + 0.004, 0.384, 0.561, 0.007);
  });
}

const rear = (v: Livery): BusFace => ({
  bands: bands(v, 3.0), roof: "roof",
  face: {
    dJoin: 0.72, dSide: 0.26, joinBack: [[FLOOR, 0.31], [2.0, 0.31], [2.6, 0.33], [EAVE, 0.4], [3.03, 0.52], [HEIGHT, 0.72]],
    // the lip under the window over the sunken flap, the bumper ahead of both
    profile: [[FLOOR, 0.08], [0.36, 0.015], [0.42, 0], [0.655, 0], [SKIRT, 0.05], [1.3, 0.055], [1.8, 0.08], [1.92, 0.015], [2.05, 0.025], [2.6, 0.075], [EAVE, 0.15], [3.0, 0.21], [3.03, 0.3], [HEIGHT, 0.56]],
    corner: [[FLOOR, 0.2], [HEIGHT, 0.2]], cornerDepth: [[FLOOR, 0.17], [2.6, 0.16], [HEIGHT, 0.12]],
    bulge: 0.04, cols: [3, 2, 1, 1], tolerance: 0.05, roofFrom: 3.0,
    rows: [0.36, 0.42, ...(v.two ? [0.5] : []), 0.655, SKIRT, 1.3, 1.8, 1.92, 2.05, 2.6],
    panes: [],
    fittings: (m, n) => rearFittings(m, n, v),
  },
});

// --- the sides and the roof ------------------------------------------------------------

/** Two double doors 1.2 m clear; the three-door body's third behind the rear axle, 0.8 m clear. */
const DOORS = { le: [[0.47, 1.88], [5.96, 7.31]], city: [[0.47, 1.88], [5.96, 7.31], [9.62, 10.6]] } as const;
const DOOR: DoorStyle = { bottom: 0.33, top: 2.52, leafMat: "leaf", panes: [[1.33, 2.44], [0.44, 1.2]], leaves: 2, lights: { inset: 0.065, round: 0.05 } };
const PANE: PaneStyle = { glass: [SILL + 0.03, 2.62], inset: 0.015 };

/** The panes of each side; `hopper` marks one with a pair of sliding lights over its head rail. */
const LEFT: Runs = [[0.47, 1.91], [1.93, 3.43], [3.45, 4.92], [4.94, 6.47], [6.49, 7.98], [8.0, 9.53], [9.55, 11.12], [11.14, 11.66]];
const LEFT_HOPPER: Runs = [[3.45, 4.92], [6.49, 7.98], [9.55, 11.12]];
const RIGHT = {
  le: { panes: [[1.94, 3.54], [3.56, 5.06], [5.08, 5.92], [7.35, 8.17], [8.19, 9.68], [9.7, 11.09], [11.11, 11.66]], hopper: [[3.56, 5.06], [9.7, 11.09]] },
  city: { panes: [[1.94, 3.34], [3.36, 4.92], [4.94, 5.92], [7.35, 8.03], [8.05, 9.56], [10.66, 11.66]], hopper: [[3.36, 4.92], [8.05, 9.56]] },
} as const;

/** A flat quadrilateral laid on side `sd`, [u, y] corners in order round it. */
function sidePaint(c: CityCtx, group: string, mat: string, sd: number, pts: readonly Pt[], proud: number): void {
  c.d.fit(group, c.x((pts[0]![0] + pts[1]![0]) / 2), () => {
    const at = pts.map(([u, y]): Vec3 => sidePoint(c.frame, sd, c.x(u), y, proud));
    c.m().facets(mat, at.slice(1, -1).flatMap((p, i) => [at[0]!, p, at[i + 2]!]), [0, 0, sd]);
  });
}

/** A level strip painted on side `sd`, within one straight piece of the section. */
const strip = (c: CityCtx, group: string, mat: string, sd: number, u0: number, u1: number, y0: number, y1: number, proud: number): void => sidePaint(c, group, mat, sd, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], proud);

/** Lettering on a side, read from outside: from u `at` back along the bus on the left, forward on the right. */
function sideText(c: CityCtx, mat: string, sd: number, text: string, at: number, y: number, h: number): void {
  c.d.fit("lettering", c.x(at), () => {
    const pts = strokeText(text, 0, y, h, h * 0.6, h * 0.18, false, h * 0.18);
    c.m().facets(mat, pts.map(([a, b]): Vec3 => sidePoint(c.frame, sd, c.x(at) + sd * a, b, 0.008)), [0, 0, sd]);
  });
}

/** Veolia's white ring over the rear wheel with a red disc in it, cut round the wheel arch and the third door. */
function rings(c: CityCtx, sd: number, doors: Runs): void {
  const outer = (u: number): number => { const k = (u - 9.93) / 1.86; return SILL - 0.86 * Math.sqrt(Math.max(0, 1 - k * k)); };
  const inner = (u: number): number => { const k = (u - 9.93) / 0.92; return SILL - 0.5 * Math.sqrt(Math.max(0, 1 - k * k)); };
  const arch = (u: number): number => { const k = Math.abs(u - AXLES[1]); return k < 0.7 ? Math.max(SKIRT, 1.12 - Math.max(0, k - 0.45) * 0.9) : SKIRT; };
  const edges = [8.07, 8.13, 8.25, 8.42, 8.68, 8.95, 9.01, 9.06, 9.2, 9.42, 9.59, 9.93, 10.27, 10.62, 10.8, 10.85, 11.05, 11.3, 11.5, 11.67];
  const [low, top] = [(u: number): number => Math.max(outer(u), arch(u)), SILL - 0.004];
  for (let i = 0; i + 1 < edges.length; i++) {
    const [a, b] = [edges[i]!, edges[i + 1]!];
    if (sd > 0 && doors.some(([p, q]) => a < q && b > p)) continue;
    const [hi, hj] = [Math.min(top, inner(a)), Math.min(top, inner(b))];
    sidePaint(c, "rings", "white", sd, [[a, low(a)], [b, low(b)], [b, hj], [a, hi]], 0.005);
  }
}

function sides(c: CityCtx, b: SideBus, v: Livery, city: boolean): void {
  const right = RIGHT[city ? "city" : "le"];
  const deep: PaneStyle = { ...PANE, vent: 2.24, surroundMat: "ventBar" };
  const REAR = LENGTH - 0.34;
  for (const sd of [-1, 1]) {
    const hoppers: Runs = sd > 0 ? right.hopper : LEFT_HOPPER;
    for (const [p, q] of sd > 0 ? right.panes : LEFT) {
      const vent = hoppers.some(([a]) => a === p);
      c.d.pane(sd, c.x(q), c.x(p), vent ? deep : PANE);
      if (!vent) continue;
      // the two sliding lights
      const u = (p + q) / 2;
      onSide(c, "window rails", "ventBar", sd, u - 0.02, u + 0.02, 2.284, 2.575, 0.029);
      onSide(c, "window rails", "ventBar", sd, p + 0.01, q - 0.01, 2.58, 2.612, 0.03);
    }
    // the covers over the windows and the gutter over them
    for (const [p, q] of clearRuns(b, sd, 0.6, REAR, 2.7, DOOR.top)) {
      strip(c, "covers", "frieze", sd, p, q, 2.65, 2.865, 0.008);
      if (v.two) onSide(c, "gutters", "low", sd, p, q, BLACK - 0.012, BLACK + 0.03, 0.016);
      else onSide(c, "gutters", "band", sd, p, q, BLACK - 0.012, BLACK + 0.012, 0.018);
    }
    for (const u of sd > 0 ? [3.55, 5.07, 7.6, 10.72] : [1.92, 3.44, 4.93, 6.48, 7.26, 9.54, 10.64]) {
      if (sd > 0 && b.doors.some(([p, q]) => u > p - 0.03 && u < q + 0.03)) continue;
      for (const [y0, y1] of [[FLOOR + 0.02, 0.995], [1.005, SILL - 0.01]] as const) strip(c, "panel joints", "seam", sd, u - 0.005, u + 0.005, y0, y1, 0.004);
    }
    if (v.rings) rings(c, sd, b.doors);
    if (v.name) sideText(c, "white", sd, v.name, sd > 0 ? 4.62 : 3.62, 1.02, 0.17);
    const s = v.number;
    if (s?.side) sideText(c, s.side, sd, s.text, sd > 0 ? 2.38 : 1.98, 1.08, 0.13);
  }
  // the driver's window reaches down in a black corner, its foot climbing to the window line
  sidePaint(c, "driver's window", "band", -1, [[0.41, 1.17], [0.92, 1.17], [1.72, SILL + 0.012], [0.41, SILL + 0.012]], 0.007);
  onSide(c, "window rails", "seam", -1, 0.47, 1.9, SILL + 0.004, SILL + 0.018, 0.03);
  // the side display at the head of the first window behind the door
  onSide(c, "side route display", "sign", 1, 2.06, 3.26, 2.3, 2.6, 0.034);
  const route = v.route.split(" ");
  c.d.fit("side route display", c.x(2.66), () => {
    const put = (text: string, x: number, y: number, h: number): void => c.m().facets("signText", strokeText(text, 0, y, h, h * 0.56, h * 0.16, false, h * 0.17).map(([a, b2]): Vec3 => sidePoint(c.frame, 1, c.x(x) + a, b2, 0.038)), [0, 0, 1]);
    put(route[0]!, 3.2, 2.36, 0.18);
    put(route.slice(1).join(" "), 2.8, 2.4, 0.085);
  });
  // the engine's louvres: a tall panel on the driver's side, five short slots on the door side
  for (let i = 0; i < 13; i++) strip(c, "engine louvres", "ventBar", -1, 10.79, 11.6, 0.43 + i * 0.062, 0.447 + i * 0.062, 0.006);
  for (const u of [10.78, 11.61]) for (const [y0, y1] of [[0.43, 0.995], [1.005, 1.191]] as const) strip(c, "engine louvres", "seam", -1, u - 0.006, u + 0.006, y0, y1, 0.005);
  for (let i = 0; i < 5; i++) strip(c, "engine louvres", "ventBar", 1, 11.36, 11.62, 1.01 + i * 0.042, 1.032 + i * 0.042, 0.008);
}

/**
 * Dark wheel wells: a lining on the well's two upright walls, which the shell paints as the body,
 * a dark block between the two sides' wheels so that no daylight shows across it, and the arch's edge
 * blackened up to the rubber trim. All of it stays within 5 mm of the walls, clear of the tyres.
 */
function wheelWells(c: CityCtx, arch: { half: number; side: number; top: number }): void {
  const gap = 0.003;
  // the rubber trim's own foot (busDetail.ts), which covers the edge's outer side
  const FOOT = FLOOR + 0.032;
  for (const at of AXLES) c.d.fit("wheel wells", c.x(at), () => {
    const [m, x] = [c.m(), c.x(at)];
    const crown = archOutline({ x, ...arch });
    for (const e of [-1, 1]) {
      const edge = (sd: number, y: number, off: number): Vec3 => { const p = sidePoint(c.frame, sd, x, y, y > FLOOR ? gap : 0); return [x + e * (arch.half - off), p[1], p[2]]; };
      const [a, b, p, q] = [edge(-1, FLOOR, gap), edge(1, FLOOR, gap), edge(1, arch.side + 0.007, gap), edge(-1, arch.side + 0.007, gap)];
      m.facets("well", [a, b, p, a, p, q], [-e, 0, 0]);
      // its foot, closed back to the wall
      const [d, f] = [edge(-1, FLOOR, 0), edge(1, FLOOR, 0)];
      m.facets("well", [a, b, f, a, f, d], [0, -1, 0]);
    }
    // the block between the wheels, clear of them at lock, reaches down to the axle, so the road does not show under it beside the tyres
    const r = arch.half - 0.006;
    const wall = archOutline({ x, half: r, side: arch.side, top: arch.top - 0.004 });
    m.slab("well", [[x - r, 0.16] as const, ...wall, [x + r, 0.16] as const].map(([a, y]): Vec3 => [a, y, -0.45]), [0, 0, 0.9]);
    const foot: Array<[number, number]> = [[x - arch.half, FOOT], ...crown, [x + arch.half, FOOT]];
    for (const s of [-1, 1]) {
      const ring = (off: number): Vec3[] => foot.map(([a, y]) => {
        const [dx, dy] = [a - x, Math.max(0, y - arch.side)];
        const k = off / Math.hypot(dx, dy);
        return sidePoint(c.frame, s, a + dx * k, y + dy * k, gap);
      });
      const [rim, outer] = [ring(0), ring(0.012)];
      m.facets("well", rim.slice(1).flatMap((p, i) => [rim[i]!, p, outer[i + 1]!, rim[i]!, outer[i + 1]!, outer[i]!]), [0, 0, s]);
      // the edge's two feet, closed back to the skin
      for (const i of [0, rim.length - 1]) {
        const [a, b] = [rim[i]!, outer[i]!];
        const back = ([px, py, pz]: Vec3): Vec3 => [px, py, pz - s * gap];
        m.facets("well", [a, b, back(b), a, back(b), back(a)], [0, -1, 0]);
      }
    }
  });
}

/** The tall black mirror heads hung close to the screen's upper corners from a pair of thin arms. */
function mirrors(c: CityCtx): void {
  const [head, foot, z0, z1] = [2.62, 2.16, 1.135, 1.345];
  c.d.fit("mirrors", c.x(0.3), () => {
    const m = c.m();
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const [za, zb] = s > 0 ? [z0, z1] : [-z1, -z0];
      for (const y of [2.57, 2.7]) m.rod("frame", [c.x(0.5), y, s * 1.2], [c.x(0.15), y, s * 1.25], 0.012, 5);
      m.rod("frame", [c.x(0.16), 2.7, s * 1.25], [c.x(0.16), head - 0.02, s * 1.25], 0.012, 5);
      block(m, "frame", c.x(0.2), c.x(0.1), foot, head, za, zb);
      block(m, "glass", c.x(0.212), c.x(0.196), foot + 0.025, head - 0.025, za + 0.02, zb - 0.02);
    });
  });
}

/** The bus's shape, ends and sides over the kit's low-floor body. */
export function crosswayLeShape(base: WorldBusSpec, o: { version: string; livery: string }): WorldBusSpec {
  const v = LIVERIES[o.livery]!;
  const city = o.version === "city";
  const doors = DOORS[city ? "city" : "le"].map(([a, b]): [number, number] => [a, b]);
  const L = LENGTH + 1;
  return {
    ...base,
    length: LENGTH, width: 2.55, height: HEIGHT, floor: FLOOR, belt: 1.0, eave: EAVE, tumble: 0.035,
    axles: [{ at: AXLES[0] }, { at: AXLES[1], drive: true }], wheelRadius: WHEEL, doors,
    livery: { ...COLORS, ...v.colors },
    paint: [
      ...(v.two ? [[-1, L, FLOOR, 0.5, "low"], [-1, L, 0.5, SKIRT, "skirt"]] as const : [[-1, L, FLOOR, SKIRT, "skirt"]] as const),
      ...(v.brow ? [[0.47, LENGTH - 0.3, STRIPE, SILL, "stripe"]] as const : []),
      [0.3, LENGTH - 0.25, SILL, BLACK, "band"],
      [-1, L, BLACK, HEIGHT + 0.1, "roof"],
    ],
    pane: PANE, windows: [], door: DOOR,
    // the distant model's ends
    front: { from: 1.2, rake: 0.25, chamfer: [0.28, 0.26] }, rear: { from: 1.9, rake: 0.11, chamfer: [0.19, 0.18] },
    screen: { y0: 1.27, y1: 2.9, half: 1.13 }, back: { window: [2.06, 2.95, 1.05], lamps: 0.74 },
    faces: { front: front(v), rear: rear(v) },
    mirrors: "none", displays: false, detail: true,
    extras: (c, s) => {
      sides(c, { length: s.length, doors: s.doors, axles: s.axles.map((a) => a.at), bodies: [[0, s.length]] }, v, city);
      roofHood(c, "air conditioning", "pod", HEIGHT - 0.09, [[0.95, 0.42, HEIGHT - 0.02], [1.02, 0.45, 3.185], [1.5, 0.46, 3.21], [2.3, 0.45, 3.2], [2.85, 0.38, HEIGHT]], [0.98, 2.6]);
      roofHood(c, "roof hatch", "pod", HEIGHT - 0.06, [[8.3, 0.34, HEIGHT + 0.035], [8.36, 0.38, HEIGHT + 0.06], [9.04, 0.38, HEIGHT + 0.06], [9.1, 0.34, HEIGHT + 0.035]], [8.3, 9.1]);
      mirrors(c);
      wheelWells(c, { half: WHEEL + 0.12, side: WHEEL * 1.25, top: WHEEL * 2.17 });
    },
  };
}
