// The Yutong U10, the 10.57 m low-floor battery bus (docs/models/recognisable-buses.md), measured on
// the photographs in assets/yutong-u10/ and the maker's leaflet: one black mask from the bumper's
// panel to the roof with round upper corners, set in a hoop of the body's colour; its foot a shallow
// boat over a bright lip; upright lamp pods in lit rims at the corners; black sides up to a deep
// coloured roof edge that comes down in a slant at both ends; a black tail window over tall wedge
// lamps. Heights are metres above the road, u metres from the nose.

import type { BusFace } from "./busFace.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { DoorStyle, PaneStyle } from "./busAssembly.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { edgeAt } from "./seriesCab.ts";
import { archBand, between, boxAt, displayOn, hatchLine, lineOn, louvres, parkedWiper, quadOn, rectOn, roundTop, sidePaint, sidePanel, writeOn } from "./busInk.ts";
import { onPiece, sideText } from "./busSideText.ts";
import { block } from "./vehicleParts.ts";
import { halfWidth } from "./busBody.ts";
import type { Vec3 } from "./meshCore.ts";
import { worldBus, worldBusLod, type Band, type WorldBusSpec } from "./worldBusKit.ts";

const LENGTH = 10.57;
const FLOOR = 0.27;
/** The roof's crown; the battery and air conditioning covers on it reach the published 3.19 m. */
const ROOF = 3.13;
/** The side glass, and where the coloured roof edge starts. */
const SILL = 1.3;
const HEAD = 2.46;
const EDGE = 2.84;
/** The axles: 4.4 m apart (Yutong); the front overhang read off the photographs. */
const FRONT_AXLE = 2.75;
const REAR_AXLE = 7.15;
const R = 0.478;

export const YUTONG_U10_PARAMS: readonly ParamSpec[] = [{
  name: "livery", title: "Livery", default: "mobiCascais",
  values: [{ value: "mobiCascais", title: "MobiCascais" }, { value: "carris", title: "Carris" }, { value: "monbus", title: "Monbus" }],
}];

type Livery = "mobiCascais" | "carris" | "monbus";

interface Look {
  /** The hoop round the windscreen and the roof edge. */
  hoop: string;
  /** The panel under the windscreen, and the bumper's foot with its head. */
  chin: string;
  foot: string;
  footTop: number;
  /** The tail under its window. */
  tail: string;
  /** The black of the sides starts here. */
  waist: number;
  route: readonly [string, string];
  /** Ink on the chin, and the fleet number. */
  ink: string;
  number: string;
}

const LOOKS: Record<Livery, Look> = {
  mobiCascais: { hoop: "body", chin: "body", foot: "body", footTop: 0.45, tail: "accent", waist: 1.22, route: ["M30", "CASCAIS"], ink: "inkDark", number: "CP4001" },
  carris: { hoop: "body", chin: "body", foot: "accent", footTop: 0.6, tail: "body", waist: 0.76, route: ["728", "RESTELO"], ink: "inkDark", number: "" },
  monbus: { hoop: "mask", chin: "body", foot: "body", footTop: 0.45, tail: "body", waist: 1.22, route: ["T4", "BARAJAS"], ink: "inkDark", number: "" },
};

const COLOURS: Record<Livery, Record<string, string>> = {
  mobiCascais: { body: "#f3f4f1", accent: "#8cc63f", second: "#1fb39a", roof: "#f3f4f1", cover: "#e3e6e4", coverEdge: "#c9cdca" },
  carris: { body: "#f9b417", accent: "#5b9fbe", second: "#f9b417", roof: "#f9b417", cover: "#f4ead0", coverEdge: "#cf9a22" },
  monbus: { body: "#8fd049", accent: "#8fd049", second: "#a6e22e", roof: "#1b1d20", cover: "#2a2d31", coverEdge: "#3a3e43" },
};

const disc = (r: number): Pt[] => Array.from({ length: 10 }, (_, i): Pt => [r * Math.cos((i * Math.PI) / 5), r * Math.sin((i * Math.PI) / 5)]);
/** A level line across an end from -half to half, in pieces short enough to follow its bow. */
const across = (half: number, y: number): Pt[] => Array.from({ length: 6 }, (_, i): Pt => [half * (i / 2.5 - 1), y]);

// --- the front --------------------------------------------------------------------------------

/** The mask's foot by |lat|: level at the lamps, a boat hanging lower in the middle. */
const BOAT: Pt[] = [[0, 0.9], [0.68, 0.9], [0.86, 1.03], [1.3, 1.05]];
const boat = (lat: number): number => edgeAt(BOAT, Math.abs(lat));
const JOIN: Pt[] = [[FLOOR, 0.28], [2.5, 0.28], [EDGE, 0.4], [3.02, 0.6], [ROOF, 0.95]];

function frontFace(k: Look): BusFace {
  return {
    bands: [[FLOOR, k.footTop, k.foot], [k.footTop, 1.05, k.chin], [1.05, 2.95, k.hoop]],
    roof: k.hoop === "mask" ? "roof" : k.hoop,
    face: {
      dJoin: 0.95, joinBack: JOIN, dSide: 0.24,
      profile: [[FLOOR, 0.07], [0.36, 0.015], [0.5, 0], [1.05, 0.01], [2.0, 0.055], [2.6, 0.1], [2.88, 0.145], [2.98, 0.2], [3.06, 0.31], [ROOF, 0.62]],
      corner: [[FLOOR, 0.24], [2.6, 0.22], [ROOF, 0.4]], cornerDepth: [[FLOOR, 0.16], [2.6, 0.14], [ROOF, 0.12]],
      bulge: [[FLOOR, 0.07], [2.9, 0.06], [ROOF, 0.02]],
      cols: [3, 3, 1, 1], tolerance: 0.04, rows: [0.5, 1.05, 1.7, 2.3, 2.7, 2.95], roofFrom: 2.95,
      panes: [],
      layers: [
        between("mask", "mask", [0.88, 2.95], boat, roundTop(2.94, 1.205, 0.3)),
        between("glass", "windscreen", [1.33, 2.42], () => 1.33, () => 2.42, 1.7),
      ],
      fittings: (m, n) => frontFittings(m, n, k),
    },
  };
}

function frontFittings(m: MeshBuilder, n: CabNose, k: Look): void {
  m.scope("lip", () => {
    lineOn(n, "lip", across(0.67, 0.895), 0.022, 0.012);
    for (const s of [-1, 1]) quadOn(n, "lip", s > 0 ? [[0.67, 0.884], [0.685, 0.884], [0.84, 1.02], [0.82, 1.025]] : [[-0.685, 0.884], [-0.67, 0.884], [-0.82, 1.025], [-0.84, 1.02]], 0.012);
  });
  m.scope("lettering", () => {
    writeOn(n, "lip", "YUTONG", 0, 1.0, 0.055, 0.085, 0.008, 0.011, true);
    if (k.number) writeOn(n, "lip", k.number, 1.0, 1.08, 0.055, 0.032, 0.008, 0.011);
  });
  // an upright pod at each corner, two round lamps one over the other in a lit rim
  for (const s of [-1, 1]) m.scope(s > 0 ? "left lamps" : "right lamps", () => {
    const pod = (w: number, h: number): Pt[] => { const c = w * 0.32; return [[-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c]]; };
    n.plate("lampHead", s * 0.985, 0.7, pod(0.185, 0.47), 0.012, 0.05);
    n.plate("lampAmber", s * 0.985, 0.7, pod(0.165, 0.45), 0.016, 0.03);
    n.plate("black", s * 0.985, 0.7, pod(0.145, 0.43), 0.02, 0.03);
    for (const y of [0.79, 0.61]) {
      n.plate("lampRim", s * 0.985, y, disc(0.056), 0.026, 0.02);
      n.plate("lampHead", s * 0.985, y, disc(0.044), 0.031, 0.02);
    }
  });
  m.scope("plate", () => {
    n.plate("black", 0, 0.52, boxAt(0.56, 0.15), 0.012, 0.05);
    n.plate("plate", 0, 0.52, boxAt(0.52, 0.11), 0.019, 0.03);
  });
  m.scope("bumper seam", () => lineOn(n, "seam", across(0.8, 0.44), 0.01, 0.004));
  m.scope("display", () => displayOn(n, 0, 2.68, 1.75, 0.3, [[k.route[0], -0.62, -0.09, 0.18, 0.1], [k.route[1], 0.24, -0.09, 0.18, 0.1]], 0.012));
  m.scope("mask seam", () => lineOn(n, "maskSeam", across(1.05, 2.46), 0.014, 0.004));
  m.scope("camera hood", () => n.plate(k.hoop === "mask" ? "black" : k.hoop, 0, 2.985, [[-0.24, -0.03], [0.24, -0.03], [0.14, 0.035], [-0.14, 0.035]], 0.05, 0.1));
  m.scope("wipers", () => {
    parkedWiper(m, n, [-0.86, 1.17], [-0.8, 1.26], [0.02, 1.42]);
    parkedWiper(m, n, [0.86, 1.17], [0.94, 1.24], [0.2, 1.52]);
  });
}

// --- the tail ---------------------------------------------------------------------------------

/** The lamps' tall wedges round the corners: paint, name, heights, the inner edge's |lat| at the foot and the head, how far round the corner (d). */
const WEDGES: ReadonlyArray<readonly [string, string, number, number, number, number, number]> = [
  ["black", "lamp wedges", 0.6, 1.27, 0.99, 1.09, 0.15],
];

function rearFace(k: Look, monbus: boolean): BusFace {
  return {
    bands: [[FLOOR, k.footTop, k.tail === "accent" ? k.tail : k.foot], [k.footTop, 1.58, k.tail], [1.58, 2.95, k.tail === "accent" ? k.tail : k.hoop]],
    roof: k.tail === "accent" ? k.tail : k.hoop === "mask" ? "roof" : k.hoop,
    face: {
      dJoin: 0.7, joinBack: [[FLOOR, 0.24], [2.5, 0.24], [EDGE, 0.33], [3.02, 0.47], [ROOF, 0.7]], dSide: 0.2,
      profile: [[FLOOR, 0.06], [0.4, 0.01], [0.6, 0], [1.58, 0.03], [2.6, 0.08], [2.88, 0.11], [2.98, 0.16], [3.06, 0.25], [ROOF, 0.45]],
      corner: [[FLOOR, 0.18], [2.6, 0.17], [ROOF, 0.3]], cornerDepth: [[FLOOR, 0.14], [2.6, 0.12], [ROOF, 0.1]],
      bulge: [[FLOOR, 0.05], [2.9, 0.04], [ROOF, 0.02]],
      cols: [2, 3, 1, 1], tolerance: 0.06, rows: [0.6, 1.58, 2.3, 2.7, 2.95], roofFrom: 2.95,
      panes: [],
      layers: [
        between("mask", "window mask", [1.48, 2.95], (l) => (Math.abs(l) < 0.55 ? 1.5 : Math.abs(l) < 0.66 ? 1.5 + (Math.abs(l) - 0.55) * 0.73 : 1.58), roundTop(2.92, 1.19, 0.26)),
        ...WEDGES.map(([mat, name, y0, y1, a0, a1, d]): NoseLayer => ({ mat, name, where: { y: [y0, y1] }, inside: (q) => q.y >= y0 && q.y <= y1 && Math.abs(q.lat) >= a0 + ((a1 - a0) * (q.y - y0)) / (y1 - y0) && q.d <= d })),
        between("rearGlass", "window", [1.72, 2.46], () => 1.72, () => 2.46, 1.05),
      ],
      fittings: (m, n) => rearFittings(m, n, k, monbus),
    },
  };
}

function rearFittings(m: MeshBuilder, n: CabNose, k: Look, monbus: boolean): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
    const lens = (mat: string, a: number, b: number, y0: number, y1: number): void =>
      quadOn(n, mat, s > 0 ? [[a, y0], [1.15, y0], [1.15, y1], [b, y1]] : [[-1.15, y0], [-a, y0], [-b, y1], [-1.15, y1]], 0.006, 3);
    lens("lampRed", 1.055, 1.11, 0.9, 1.21);
    lens("lampAmber", 1.035, 1.055, 0.79, 0.88);
    rectOn(n, "lampRed", s * 0.94 - 0.09, s * 0.94 + 0.09, 2.78, 2.81, 0.008);
    rectOn(n, "lampRed", s * 0.95 - 0.05, s * 0.95 + 0.05, 0.4, 0.44, 0.008);
  });
  m.scope("window seam", () => lineOn(n, "maskSeam", across(1.05, 2.5), 0.014, 0.006));
  m.scope("lettering", () => {
    writeOn(n, "lip", "YUTONG", 0, 1.53, 0.045, 0.075, 0.006, 0.009);
    writeOn(n, k.ink, "U10", 0.78, 0.82, 0.055, 0.05, 0.006, 0.01);
    if (monbus) {
      writeOn(n, "lip", "MONBUS", -0.42, 2.62, 0.08, 0.07, 0.006, 0.014);
      writeOn(n, "second", "T123", -0.4, 1.95, 0.15, 0.1, 0.012, 0.022);
      writeOn(n, "second", "T4", 0.52, 1.95, 0.15, 0.1, 0.012, 0.022);
      lineOn(n, "second", [[-0.05, 2.02], [0.12, 2.02], [0.3, 2.02]], 0.02, 0.012);
    }
  });
  if (!monbus) m.scope("rear route", () => displayOn(n, 0.3, 2.68, 0.5, 0.24, [[k.route[0], 0, -0.075, 0.15, 0.09]], 0.012));
  m.scope("hatch", () => {
    lineOn(n, "seam", across(0.96, 0.6), 0.01, 0.005);
    lineOn(n, "seam", across(0.96, 1.42), 0.01, 0.005);
  });
  m.scope("plate", () => {
    n.plate("black", 0, 0.72, boxAt(0.6, 0.17), 0.012, 0.05);
    n.plate("plate", 0, 0.72, boxAt(0.52, 0.11), 0.019, 0.03);
  });
}

// --- the sides and the roof -------------------------------------------------------------------

const PANE: PaneStyle = { glass: [SILL, HEAD], inset: 0.012, glassMat: "glass" };
const DOOR: DoorStyle = { bottom: 0.32, top: 2.4, leafMat: "frame", panes: [[0.45, 2.33]], leaves: 2 };
/** The doors on the maker's three-door plan. */
const DOORS: ReadonlyArray<readonly [number, number]> = [[0.31, 1.64], [4.72, 6.06], [8.12, 9.46]];
const LEFT: ReadonlyArray<readonly [number, number]> = [[1.6, 2.9], [2.94, 4.24], [4.28, 5.58], [5.62, 6.92], [6.96, 8.26], [8.3, 9.3]];
const RIGHT: ReadonlyArray<readonly [number, number]> = [[1.74, 3.16], [3.2, 4.62], [6.16, 7.06], [7.1, 8.02], [9.56, 10.2]];

/** Paint of a convex outline [u, y] on side `s`, in one straight piece of the section. */
function flat(c: CityCtx, s: number, mat: string, pts: readonly Pt[], proud = 0.005): void {
  const p = pts.map(([u, y]): Vec3 => [c.x(u), y, s * (halfWidth(c.frame.section, y) + proud)]);
  c.m().facets(mat, p.slice(2).flatMap((q, i) => [p[0]!, p[i + 1]!, q]), [0, 0, s]);
}

/** A flat disc on side `s` of the body, in one straight piece of the section. */
function spot(c: CityCtx, s: number, mat: string, u: number, y: number, r: number, proud = 0.006): void {
  flat(c, s, mat, Array.from({ length: 10 }, (_, i): Pt => [u + r * Math.cos((i * Math.PI) / 5), y + r * Math.sin((i * Math.PI) / 5)]), proud);
}

function mobiCascais(c: CityCtx): void {
  // the distant model's lime tail
  for (const s of [-1, 1]) c.d.sidePaint(s, "accent", [c.x(LENGTH), c.x(9.5)], [FLOOR, 1.22]);
  for (const s of [-1, 1]) c.d.fit("livery", c.x(5), () => {
    // the lime of the tail runs forward under the windows in a slant
    onPiece(c, s, "accent", [[s > 0 ? 9.5 : 8.5, 0.29], [10.325, 0.29], [10.325, 1.05], [s > 0 ? 9.5 : 9.0, 1.05]], 0.004);
    onPiece(c, s, "accent", [[s > 0 ? 9.5 : 9.0, 1.05], [10.325, 1.05], [10.325, 1.215], [s > 0 ? 9.5 : 9.1, 1.215]], 0.004);
    // the network's rings of dots and its name
    for (const [u, y, r, mat] of [[3.72, 0.72, 0.17, "second"], [4.0, 0.88, 0.1, "accent"], [4.16, 0.66, 0.07, "second"], ...(s < 0 ? [[7.95, 0.62, 0.17, "accent"], [8.2, 0.86, 0.1, "second"], [6.1, 0.9, 0.06, "accent"]] as const : [])] as Array<[number, number, number, string]>) spot(c, s, mat, u, y, r);
    if (s < 0) {
      sideText(c, s, "inkDark", "MOBI", 5.15, 0.8, 0.16, 0.13, 0.006);
      sideText(c, s, "inkDark", "CASCAIS", 5.15, 0.6, 0.12, 0.095, 0.006);
    }
  });
}

function carris(c: CityCtx): void {
  // the yellow line rides over both wheel arches
  for (const a of [FRONT_AXLE, REAR_AXLE]) archBand(c, "body", a, R, 0.15);
  for (const s of [-1, 1]) c.d.fit("livery", c.x(5), () => {
    sideText(c, s, "body", "CARRIS", s < 0 ? 5.0 : 4.12, 0.88, s < 0 ? 0.2 : 0.16, s < 0 ? 0.17 : 0.13, 0.006);
  });
}

function monbus(c: CityCtx): void {
  for (const s of [-1, 1]) c.d.fit("livery", c.x(5), () => {
    const g = "second";
    // the terminals' signs over the windows: arrow, T123, arrows, T4, arrow
    const ring = (u: number, y: number, a: number, b: number, w: number): void => {
      const n = 10;
      const p = (i: number, k: number): Pt => { const t = (2 * Math.PI * i) / n; const [x, z] = [Math.cos(t), Math.sin(t)]; return [u + Math.sign(Math.round(x * 100)) * a + (b - k) * x, y + (b - k) * z]; };
      for (let i = 0; i < n; i++) flat(c, s, g, [p(i, w), p(i, 0), p(i + 1, 0), p(i + 1, w)], 0.03);
    };
    const [t1, t4] = s < 0 ? [3.0, 4.95] : [3.92, 7.08];
    ring(t1, 1.9, 0.26, 0.32, 0.045);
    ring(t4, 1.9, 0, 0.36, 0.045);
    sideText(c, s, g, "T123", t1, 1.8, 0.2, 0.15, 0.03);
    sideText(c, s, g, "T4", t4, 1.8, 0.2, 0.15, 0.03);
    if (s < 0) {
      flat(c, s, g, [[1.62, 1.88], [2.2, 1.88], [2.2, 1.93], [1.62, 1.93]], 0.03);
      flat(c, s, g, [[5.6, 1.88], [9.28, 1.88], [9.28, 1.93], [5.6, 1.93]], 0.03);
      flat(c, s, g, [[3.86, 1.88], [4.34, 1.88], [4.34, 1.93], [3.86, 1.93]], 0.03);
      for (const [u, k] of [[2.32, -1], [5.48, 1], [3.72, 1], [4.48, -1]] as const) flat(c, s, g, [[u, 1.905], [u + k * 0.17, 1.78], [u + k * 0.17, 2.03]], 0.034);
    }
    sideText(c, s, "lip", "MONBUS", s < 0 ? 2.9 : 3.2, 2.58, 0.17, 0.15, 0.006, 0.2);
  });
}

function sides(c: CityCtx, k: Look, v: Livery): void {
  for (const s of [-1, 1]) for (const [a, b] of s > 0 ? RIGHT : LEFT) c.d.pane(s, c.x(b), c.x(a), PANE);
  // the driver's window reaches lower than the rest, in a black field
  c.d.pane(-1, c.x(1.56), c.x(0.36), { ...PANE, glass: [1.12, HEAD] });
  if (k.waist > 1.1) sidePaint(c, "driver's field", "mask", -1, 0.3, 1.6, 1.055, k.waist + 0.004, 0.006);
  sidePanel(c, "driver's window", "frame", -1, 0.92, 0.95, 1.14, HEAD - 0.02, 0.032);
  // the roof edge's colour comes down in a slant at both ends
  const end = k.tail === "accent" ? "accent" : k.hoop;
  for (const s of [-1, 1]) c.d.fit("roof edge", c.x(1), () => {
    if (k.hoop !== "mask") {
      flat(c, s, k.hoop, [[0.285, 2.52], [0.4, 2.6], [1.55, EDGE + 0.004], [0.4, EDGE + 0.004]], 0.005);
      flat(c, s, end, [[LENGTH - 0.262, 2.52], [LENGTH - 0.345, 2.58], [LENGTH - 1.25, EDGE + 0.004], [LENGTH - 0.345, EDGE + 0.004]], 0.005);
    }
  });
  // hatches, the air grille of the motor bay, repeaters
  hatchLine(c, -1, 3.45, 5.0, 0.36, k.waist > 1 ? 1.03 : 0.7);
  hatchLine(c, -1, 5.05, 6.45, 0.36, k.waist > 1 ? 1.03 : 0.7);
  louvres(c, -1, "seam", k.waist > 1 ? k.tail : "frame", 8.35, 9.6, 0.5, 0.78, 5);
  for (const s of [-1, 1]) for (const u of [2.02, 6.35]) sidePanel(c, "repeaters", "marker", s, u - 0.05, u + 0.05, 0.62, 0.66, 0.02);
  sidePanel(c, "side route display", "sign", 1, 1.8, 2.75, 2.16, 2.42, 0.034);
  c.d.fit("side route display", c.x(2.27), () => sideText(c, 1, "signText", LOOKS[v].route[0], 2.27, 2.21, 0.15, 0.1, 0.04));
  // the camera pods that stand in for mirrors, over the front door and the driver's window
  c.d.fit("mirrors", c.x(0.45), () => {
    for (const s of [-1, 1]) block(c.m(), "frame", c.x(0.6), c.x(0.3), 2.6, 2.75, ...(s > 0 ? [1.2, 1.345] : [-1.345, -1.2]) as [number, number]);
  });
  if (v === "mobiCascais") mobiCascais(c);
  else if (v === "carris") carris(c);
  else monbus(c);
}

/** The roof between its edges: battery covers ahead and behind, the air conditioner's five fans in the middle. */
function roofCovers(c: CityCtx): void {
  const top = 3.19;
  for (const [u0, u1] of [[1.7, 3.95], [4.25, 6.35], [6.65, 9.2]] as const) {
    c.d.roofItem(c.x(u1), c.x(u0), -0.86, 0.86, ROOF - 0.05, top, "cover");
    c.d.fit("roof covers", c.x((u0 + u1) / 2), () => {
      block(c.m(), "coverEdge", c.x(u1), c.x(u0), ROOF - 0.08, top - 0.02, -0.88, 0.88);
      block(c.m(), "cover", c.x(u1 - 0.03), c.x(u0 + 0.03), top - 0.05, top, -0.85, 0.85);
    });
  }
  c.d.fit("fans", c.x(5.3), () => {
    for (let i = 0; i < 5; i++) {
      const u = 4.62 + i * 0.34;
      c.m().prism("black", Array.from({ length: 10 }, (_, j): [number, number] => [c.x(u) + 0.13 * Math.cos((j * Math.PI) / 5), 0.13 * Math.sin((j * Math.PI) / 5)]), top - 0.02, top + 0.012);
    }
  });
}

export function yutongU10Spec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(YUTONG_U10_PARAMS, p).livery as Livery;
  const k = LOOKS[v];
  const L = LENGTH;
  const edge = k.hoop === "mask" ? "roof" : k.hoop;
  const paint: Band[] = [
    [-1, L + 1, FLOOR, k.footTop, k.foot],
    [-1, L + 1, k.waist, EDGE, "mask"],
    [-1, L + 1, EDGE, 4, edge],
  ];
  return {
    kind: "city", length: L, width: 2.55, height: ROOF, floor: FLOOR, belt: 1.05, eave: 2.92, tumble: 0.03, roofEdge: 0.2,
    front: { from: 1.05, rake: 0.14, chamfer: [0.24, 0.18] }, rear: { from: 1.58, rake: 0.09, chamfer: [0.16, 0.14] },
    axles: [{ at: FRONT_AXLE }, { at: REAR_AXLE, drive: true }], wheelRadius: R,
    livery: {
      ...COLOURS[v], mask: "#15181b", maskSeam: "#3a3f44", rearGlass: "#1b2024", lip: v === "mobiCascais" ? "#a9b0b5" : "#d5dade", lampRim: "#aeb4b9",
      seam: "#7d8287", inkDark: "#2b3238", signText: v === "mobiCascais" ? "#eef2f4" : "#ffb52e",
    },
    paint, pane: PANE, windows: [], pitch: 1.4, door: DOOR, doors: DOORS,
    screen: { y0: 1.1, y1: 2.9, half: 1.12 }, lamps: { kind: "corner", y0: 0.5, y1: 0.92 }, back: { window: [1.6, 2.88, 1.12], lamps: 0.7 },
    mirrors: "none", displays: false, detail: true,
    faces: { front: frontFace(k), rear: rearFace(k, v === "monbus") },
    extras: (c) => {
      if (k.tail === "accent") c.d.endPaint(-1, FLOOR, 1.58, "accent");
      sides(c, k, v);
      roofCovers(c);
    },
  };
}

export function yutongU10(p?: ParamValues): MeshBuilder { return worldBus(yutongU10Spec(p)); }
export function yutongU10Lod(p?: ParamValues): MeshBuilder { return worldBusLod(yutongU10Spec(p)); }
