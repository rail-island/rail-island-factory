// Bus 1, vlakosimdb's own invented coach (docs/models/recognisable-buses.md): there is no real one, so
// everything is read off the native drawing (assets/bus-1/native/bus_1, 10 px/m) or designed round it.
// From the drawing: the black panel and the screen wrapped round the front, the driver's pane dropped
// to 1.17 m and the belt climbing behind it, windows of unequal length in one black band, the straight
// diagonal between blue and mint, the mint roof behind a blue front edge, the hump over the engine, a
// tail that steps in at its lamps. Heights are metres above the road, u metres along the drawing (the
// nose at 0.1), d metres back from an end's tip, lat metres off the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import type { PaneStyle } from "./busAssembly.ts";
import { BUS_FACE_LIVERY, drawBusFace, type BusFace } from "./busFace.ts";
import { bentSlab } from "./busKit.ts";
import type { CityCtx, CitySpec } from "./cityBuses.ts";
import { onSide, panel, rectangle, roofHood } from "./citybus.ts";
import { disc, patch, rounded, wipers } from "./facePatch.ts";
import { block } from "./vehicleParts.ts";

const NOSE = 0.1;
const TAIL = 11.4;
const FLOOR = 0.3;
const PANEL = 1.0;
/** The black window band and the glass in it. */
const BAND = [1.5, 2.8] as const;
const GLASS = [1.6, 2.69] as const;
const CROWN = 2.93;
/** Where the shell gives way to the ends, by height. */
const FRONT_JOIN: Pt[] = [[FLOOR, 0.5], [2.78, 0.5], [2.87, 0.57], [CROWN, 0.7]];
const REAR_JOIN: Pt[] = [[FLOOR, 0.6], [1.5, 0.34], [2.78, 0.34], [2.87, 0.44], [CROWN, 0.8]];
/** The end of the window band, and of the diagonal at the floor: both on the tail's join. */
const BAND_END = TAIL - 0.34;
const SWEEP: readonly [Pt, Pt] = [[5.8, BAND[0]], [TAIL - 0.6, FLOOR]];
const DOOR: [number, number] = [0.62, 1.7];
const ARCH = { half: 0.6, side: 0.66, top: 1.12 };
const REAR_AXLE = 8.1;

const LIVERY = {
  ...BUS_FACE_LIVERY, body: "#3152a5", mint: "#42e8b0", band: "#17191c", seam: "#213a7a", mintSeam: "#2ba67e",
  lens: "#aeb9c1", bezel: "#24272b", mirror: "#c6c9cc",
};

/** Straight between points [a, y]. */
const along = (pts: readonly Pt[], a: number): number => {
  const i = Math.min(pts.length - 2, Math.max(0, pts.findIndex(([x]) => x >= a) - 1));
  const [p, q] = [pts[i]!, pts[i + 1]!];
  return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]);
};
const flip = (pts: readonly Pt[]): Pt[] => pts.map(([a, y]): Pt => [-a, y]).reverse();

// --- the ends --------------------------------------------------------------------------

const layer = (mat: string, name: string, y: readonly [number, number], inside: NoseLayer["inside"]): NoseLayer => ({ mat, name, where: { y }, inside: (q) => q.y >= y[0] && q.y <= y[1] && inside(q) });
/** The black panel's foot, rising round the corner to the driver's window. */
const PANEL_FOOT: Pt[] = [[0, PANEL], [1, PANEL], [2, 1.1], [4, 1.1]];

const FRONT: BusFace = {
  bands: [[FLOOR, BAND[1], "body"]], roof: "body",
  face: {
    dJoin: 0.7, joinBack: FRONT_JOIN, dSide: 0.46,
    // the blue foot stands ahead of the black panel; the screen leans back above it
    profile: [[FLOOR, 0.07], [0.36, 0.015], [0.46, 0], [0.92, 0], [PANEL, 0.045], [1.3, 0.06], [2.62, 0.19], [2.8, 0.215], [2.87, 0.28], [2.91, 0.4], [CROWN, 0.62]],
    corner: [[FLOOR, 0.24], [2.8, 0.24], [CROWN, 0.3]], cornerDepth: [[FLOOR, 0.26], [1.3, 0.26], [2.62, 0.21], [2.8, 0.19], [CROWN, 0.06]],
    bulge: 0.06, cols: [3, 4, 1, 1], tolerance: 0.03, roofFrom: BAND[1],
    rows: [0.46, 0.92, PANEL, 1.3, 1.95, 2.62],
    panes: [],
    layers: [
      layer("band", "panel", [PANEL, BAND[1]], (q) => q.y >= along(PANEL_FOOT, Math.abs(q.u))),
      layer("glass", "windscreen", [1.3, 2.62], (q) => Math.abs(q.u) <= 2),
    ],
  },
};

const REAR: BusFace = {
  bands: [[FLOOR, BAND[1], "mint"]], roof: "mint",
  face: {
    dJoin: 0.8, joinBack: REAR_JOIN, dSide: 0.32,
    // bumper, the recess the lamps stand in, the engine and window module standing out, the step under the roof
    profile: [[FLOOR, 0.1], [0.36, 0.05], [0.6, 0.04], [0.66, 0.13], [1.09, 0.12], [1.16, 0], [1.7, 0], [2.52, 0.03], [2.58, 0.11], [2.8, 0.13], [2.87, 0.2], [2.91, 0.34], [CROWN, 0.7]],
    corner: [[FLOOR, 0.2], [2.8, 0.2], [CROWN, 0.26]], cornerDepth: [[FLOOR, 0.18], [2.8, 0.16], [CROWN, 0.06]],
    bulge: 0.03, cols: [2, 4, 1, 1], tolerance: 0.03, roofFrom: BAND[1],
    rows: [0.36, 0.6, 0.66, 1.09, 1.16, 1.7, 2.52, 2.58],
    panes: [],
  },
};

function frontFittings(m: MeshBuilder, n: CabNose): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "left lamps" : "right lamps", () => {
    const f = (p: Pt[]): Pt[] => (s > 0 ? p : flip(p));
    // one slim glass drawn round the corner, pointed toward the middle, the indicator at its end
    const lens = (g: number, u1: number): Pt[] => f([[0.66 - g, 0.6], [0.74 - g / 2, 0.535 - g], [u1 + g, 0.535 - g], [u1 + g, 0.69 + g], [0.78 - g / 2, 0.69 + g], [0.68 - g, 0.655]]);
    patch(m, n, "bezel", lens(0.018, 1.75), 0.004);
    patch(m, n, "lens", lens(0, 1.5), 0.01);
    for (const lat of [0.81, 0.94]) n.plate("lampHead", s * lat, 0.612, disc(0.056, 12), 0.018, 0.05);
    patch(m, n, "lampAmber", f([[1.53, 0.535], [1.75, 0.535], [1.75, 0.69], [1.53, 0.69]]), 0.01);
    n.plate("bezel", s * 0.72, 0.4, rectangle(0.2, 0.07), 0.006, 0.04);
    n.plate("lampHead", s * 0.72, 0.4, rectangle(0.17, 0.045), 0.012, 0.03);
  });
  m.scope("panel", () => {
    // the lid under the screen, the air slot over the plate, the bumper's joint
    for (const y of [0.82, 0.79]) panel(m, n, "bezel", -0.42, 0.42, y - 0.007, y + 0.007, 0.003);
    for (const s of [-1, 1]) patch(m, n, "seam", s > 0 ? [[0.56, 0.735], [1.98, 0.735], [1.98, 0.745], [0.56, 0.745]] : [[-1.98, 0.735], [-0.56, 0.735], [-0.56, 0.745], [-1.98, 0.745]], 0.003);
  });
  n.plate("bezel", 0, 0.485, rectangle(0.58, 0.155), 0.008, 0.04);
  n.plate("plate", 0, 0.485, rectangle(0.52, 0.115), 0.016, 0.03);
  wipers(m, n, [[[-0.86, 1.22], [-0.3, 1.36]], [[-0.62, 1.36], [0.02, 1.4]], [[0.2, 1.22], [0.62, 1.36]], [[0.3, 1.38], [0.93, 1.36]]]);
}

function rearFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("rear window", () => {
    patch(m, n, "band", rounded([-1.12, 1.12], [1.7, 2.5], 0.12, 0.12), 0.006);
    patch(m, n, "glassDark", rounded([-1.06, 1.06], [1.75, 2.45], 0.09, 0.09), 0.012);
  });
  m.scope("engine louvres", () => {
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) panel(m, n, "grille", s > 0 ? 0.06 : -0.72, s > 0 ? 0.72 : -0.06, 1.24 + i * 0.06, 1.27 + i * 0.06, 0.004);
    // the flap's joint runs down through the lamps' recess, its handle in it
    for (const s of [-1, 1]) for (const [y0, y1] of [[0.67, 1.08], [1.17, 1.64]] as const) panel(m, n, "mintSeam", s * 0.84 - 0.006, s * 0.84 + 0.006, y0, y1, 0.003);
    n.plate("bezel", 0, 0.98, rectangle(0.16, 0.05), 0.008, 0.03);
    panel(m, n, "mintSeam", -0.84, 0.84, 1.64, 1.652, 0.003);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
    const f = (p: Pt[]): Pt[] => (s > 0 ? p : flip(p));
    const cell = (mat: string, y0: number, y1: number, u0: number, u1: number, proud: number): void => patch(m, n, mat, f([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]), proud);
    // stacked on the corner in the recess: amber over red over the reversing lamp
    cell("bezel", 0.685, 1.075, 0.96, 2, 0.006);
    cell("lampAmber", 0.98, 1.06, 1, 1.94, 0.016);
    cell("lampRed", 0.79, 0.968, 1, 1.94, 0.016);
    cell("lampHead", 0.7, 0.778, 1, 1.94, 0.016);
    // the small high pair under the roof
    cell("lampAmber", 2.7, 2.77, 1.1, 1.8, 0.012);
    cell("lampRed", 2.61, 2.69, 1.1, 1.8, 0.012);
    n.plate("reflector", s * 0.78, 0.47, rectangle(0.14, 0.05), 0.01, 0.04);
  });
  n.plate("bezel", 0, 0.475, rectangle(0.58, 0.155), 0.008, 0.04);
  n.plate("plate", 0, 0.475, rectangle(0.52, 0.115), 0.016, 0.03);
}

function drawEnd(c: CityCtx, f: BusFace, end: 1 | -1, fit: (m: MeshBuilder, n: CabNose) => void): void {
  let skin: CabNose | undefined;
  c.m().scope("shell", () => drawBusFace(c, { ...f, face: { ...f.face, fittings: (_, n) => { skin = n; } } }, end));
  fit(c.m(), skin!);
}

// --- the sides -------------------------------------------------------------------------

/** The feet of the band and of the glass behind the driver's pane, climbing to the windows' sill. */
const BAND_FOOT: Pt[] = [[0.6, 1.1], [1.5, 1.1], [1.6, 1.21], [1.75, 1.3], [1.95, 1.385], [2.2, 1.45], [2.5, 1.49], [2.8, 1.5]];
const GLASS_FOOT: Pt[] = [[1.5, 1.32], [1.7, 1.41], [1.95, 1.495], [2.2, 1.555], [2.5, 1.59], [2.8, 1.6], [3.5, 1.6]];
/** The panes behind it: the drawing's dividers stand at 3.55, 5.55, 6.75 and 8.95. */
const PANES: readonly Pt[] = [[3.6, 5.5], [5.6, 6.7], [6.8, 8.9], [9, BAND_END - 0.05]];
const PANE: PaneStyle = { glass: [GLASS[0], GLASS[1]], inset: 0, round: 0.05, glassMat: "glassLight" };

/** A sheet on side `sd` between the line `foot` and `head`, `proud` of the body. */
function sheet(c: CityCtx, group: string, mat: string, sd: number, foot: readonly Pt[], head: number, proud: number): void {
  const z = sd * (c.hw + proud);
  c.d.fit(group, c.x((foot[0]![0] + foot[foot.length - 1]![0]) / 2), () => bentSlab(c.m(), mat, foot.map(([u, y]): [Vec3, Vec3] => [[c.x(u), head, z], [c.x(u), y, z]]), [0, 0, -sd * (proud * 1.4 + 0.014)]));
}
/** The part of a line from `u0` on. */
const from = (pts: readonly Pt[], u0: number): Pt[] => [[u0, along(pts, u0)], ...pts.filter(([u]) => u > u0 + 0.02)];

function sides(c: CityCtx): void {
  const line = (u: number): number => along(SWEEP, u);
  // the diagonal runs into the rear arch over its shoulder and leaves it behind the wheel
  const [a0, a1] = [REAR_AXLE - ARCH.half - 0.02, REAR_AXLE + ARCH.half + 0.02];
  const over = ARCH.top + 0.02;
  const foot: Pt[] = [[SWEEP[0][0] + 0.03, line(SWEEP[0][0] + 0.03)], [a0, line(a0)], [a0 + 0.14, over], [a1 - 0.3, over], [a1, line(a1)], SWEEP[1]];
  for (const sd of [-1, 1]) {
    const start = sd > 0 ? DOOR[1] + 0.03 : 1.5;
    sheet(c, "belt", "band", sd, from(BAND_FOOT, sd > 0 ? start - 0.03 : 0.612), BAND[0] + 0.02, 0.006);
    sheet(c, "sweep", "mint", sd, foot, BAND[0], 0.006);
    c.d.sideShape(sd, "mint", [[c.x(SWEEP[0][0]), BAND[0]], [c.x(SWEEP[1][0]), FLOOR], [c.x(SWEEP[1][0]), BAND[0]]]);
    c.d.sidePaint(sd, "mint", [c.tail, c.x(SWEEP[1][0])], [FLOOR, BAND[0]]);
    c.d.sidePaint(sd, "mint", [c.tail, c.x(BAND_END)], [BAND[0], BAND[1]]);
    // the first window keeps the belt's curve
    c.d.lod.glass.push({ s: sd, x: [c.x(3.5), c.x(start)], y: [GLASS[0], GLASS[1]] });
    sheet(c, sd > 0 ? "right windows" : "left windows", "glassLight", sd, from(GLASS_FOOT, start), GLASS[1], 0.022);
    for (const [a, b] of PANES) c.d.pane(sd, c.x(b), c.x(a), PANE);
    for (const [a, b] of [[1.8, 3.5], ...PANES]) onSide(c, "vents", "band", sd, a! + 0.05, b! - 0.05, 2.36, 2.385, 0.028);
    // three luggage bays under the diagonal, their handles
    const edges = [3.35, 4.68, 6.02, 7.32];
    onSide(c, "luggage hatches", "seam", sd, edges[0]!, edges[3]!, 0.4, 1.08, 0.004);
    for (let i = 0; i < 3; i++) {
      const [a, b] = [edges[i]! + 0.012, edges[i + 1]! - 0.012];
      onSide(c, "luggage hatches", "body", sd, a, b, 0.412, 1.068, 0.009);
      onSide(c, "luggage hatches", "bezel", sd, (a + b) / 2 - 0.09, (a + b) / 2 + 0.09, 0.48, 0.52, 0.016);
    }
    // the engine breathes over the diagonal, behind the rear wheel
    for (let i = 0; i < 5; i++) onSide(c, "side louvres", "grille", sd, 9.5, 10.7, 1.12 + i * 0.055, 1.146 + i * 0.055, 0.012);
    for (const u of [1.82, 9.0]) onSide(c, "side lamps", "marker", sd, u - 0.045, u + 0.045, 0.5, 0.55, 0.016);
  }
  // the driver's door: its dropped pane, the joints under it, the handle
  c.d.sidePaint(-1, "band", [c.x(1.6), c.x(NOSE)], [1.1, BAND[0]]);
  c.d.pane(-1, c.x(1.42), c.x(0.68), { glass: [1.18, GLASS[1]], inset: 0, round: 0.05, glassMat: "glassLight" });
  onSide(c, "driver's door", "band", -1, 0.7, 1.4, 1.93, 1.955, 0.028);
  for (const u of [0.62, 1.46]) onSide(c, "driver's door", "seam", -1, u - 0.007, u + 0.007, 0.42, 1.1, 0.004);
  onSide(c, "driver's door", "seam", -1, 0.613, 1.467, 0.406, 0.42, 0.004);
  onSide(c, "driver's door", "bezel", -1, 1.24, 1.38, 0.98, 1.02, 0.016);
}

function roof(c: CityCtx): void {
  roofHood(c, "engine hump", "mint", 2.87, [[9.1, 0.72, 2.94], [9.4, 0.84, 3.03], [10.75, 0.84, 3.04], [11.0, 0.74, 2.96]], [9.2, 10.95]);
  for (const u of [3.3, 6.6]) {
    c.d.roofItem(c.x(u + 0.35), c.x(u - 0.35), -0.36, 0.36, 2.89, 2.965, "mint");
    c.d.fit("roof hatches", c.x(u), () => {
      block(c.m(), "mintSeam", c.x(u + 0.37), c.x(u - 0.37), 2.88, 2.945, -0.38, 0.38);
      block(c.m(), "mint", c.x(u + 0.35), c.x(u - 0.35), 2.9, 2.965, -0.36, 0.36);
    });
  }
}

/** Slim mirrors hung from the roof's edge ahead of the screen's corners, where the drawing has them. */
function mirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const [x, z] = [c.nose + 0.09, s * 1.265];
      m.rod("bezel", [c.nose - 0.45, 2.8, s * 1.13], [c.nose - 0.06, 2.8, s * 1.22], 0.018, 6);
      m.rod("bezel", [c.nose - 0.07, 2.8, s * 1.215], [x, 2.62, z], 0.018, 6);
      const shape = rounded([-0.07, 0.07], [2.28, 2.66], 0.045, 0.06, 2);
      const face = (pts: readonly Pt[], at: number): Vec3[] => pts.map(([a, y]): Vec3 => [at, y, z + a]);
      m.slab("mirror", face(shape, x + 0.04), [-0.075, 0, 0]);
      m.slab("glass", face(rounded([-0.055, 0.055], [2.3, 2.64], 0.035, 0.05, 2), x - 0.041), [0.02, 0, 0]);
    });
  });
}

export function bus1Spec(): CitySpec {
  return {
    livery: LIVERY,
    nose: NOSE, tail: TAIL, length: 11.3,
    bodies: [[NOSE, TAIL]],
    axles: [{ u: 2.55, dual: false }, { u: REAR_AXLE, dual: true, drive: true }],
    wheelRadius: 0.5, hw: 1.2, bottom: FLOOR, belt: 2.76, eave: 2.8, roof: CROWN, tumble: 0, corner: 0.13,
    // the distant model's ends
    front: { from: 1.0, rake: 0.2, cap: 0.3, low: 0.06, chamfer: [0.28, 0.24] },
    rear: { from: 2.5, rake: 0.1, cap: 0.3, low: 0.1, chamfer: [0.2, 0.2] },
    cut: { front: FRONT_JOIN.map(([y, d]) => [y, d]), rear: REAR_JOIN.map(([y, d]) => [y, d]) },
    paint: [
      { u0: -1, u1: BAND_END, y0: BAND[0], y1: BAND[1], mat: "band" },
      { u0: -1, u1: DOOR[0] + 0.002, y0: 1.1, y1: BAND[0], mat: "band" },
      { u0: BAND_END, u1: 12, y0: BAND[0], y1: BAND[1], mat: "mint" },
      { u0: SWEEP[1][0], u1: 12, y0: FLOOR, y1: BAND[0], mat: "mint" },
      // the front's roof edge stays blue
      { u0: 0.8, u1: 12, y0: BAND[1], y1: 3.1, mat: "mint" },
    ],
    pane: PANE, pitch: 2,
    // blue leaves whose glass drops as far as the driver's pane
    door: { bottom: 0.34, top: 2.7, leafMat: "band", surround: "band", bands: [[0.34, 1.1, "body"]], panes: [[1.18, 2.64]], leaves: 2 },
    doors: [DOOR],
    windows: [],
    arch: ARCH,
    tyres: { single: [0.92, 1.18], inner: [0.62, 0.88], outer: [0.91, 1.17] },
    maxSteerDeg: 45,
    detail: true,
    displays: false,
    details: (c) => {
      c.d.glaze(1, -1.1, 1.1, 1.3, 2.62);
      c.d.endPaint(1, PANEL, BAND[1], "band");
      c.d.glaze(-1, -0.98, 0.98, 1.75, 2.45);
      c.d.fit("front", c.nose, () => drawEnd(c, FRONT, 1, frontFittings));
      c.d.fit("rear", c.tail, () => drawEnd(c, REAR, -1, rearFittings));
      sides(c);
      roof(c);
      mirrors(c);
    },
  };
}
