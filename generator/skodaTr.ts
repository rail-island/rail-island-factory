// The Skoda 14Tr's own shape, shared with its articulated sister the 15Tr
// (docs/models/recognisable-buses.md): the flat front with a wide two-pane windscreen and a narrow
// quarter light turned back at each corner, the header with its blind box standing over it, the
// folded lamp panel with the SKODA plate; the upright sides with rounded windows and top sliders; the
// tail with its split window, the two rope retrievers and the rope bar. Measured on the side
// elevation in assets/skoda-14tr/ and the photographs there and in assets/skoda-15tr/. Heights are
// metres above the road, u metres from the nose, d metres back from an end's tip, lat metres off the
// centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import type { DoorStyle, PaneStyle } from "./busAssembly.ts";
import { stalkMirrors, type BusFace } from "./busFace.ts";
import { sideSlab } from "./busKit.ts";
import { roofBox, type CityCtx } from "./cityBuses.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";

const HEIGHT = 3.05;
/** The body's lower edge, the skirt's top, the red band under the windows, the gutter. */
const FLOOR = 0.31;
const SKIRT = 0.857;
const BAND: Pt = [1.315, 1.7];
const EAVE = 2.82;

/** The cream and red of the Czechoslovak town operators with the grey roof: Plzen 416 (14Tr) and 465 (15Tr). */
export const LIVERY_SKODA_TR = { body: "#efe3c0", leaf: "#efe3c0", red: "#c42a26", roofGrey: "#868d96", lid: "#5b626b", pod: "#949aa2", bellows: "#5a5c5f" };

const BANDS = [[FLOOR, SKIRT, "red"], [SKIRT, BAND[0], "body"], [...BAND, "red"], [BAND[1], HEIGHT + 0.1, "body"]] as const;

// --- the ends ------------------------------------------------------------------------

const box = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const disc = (r: number, k: number): Pt[] => Array.from({ length: k }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / k), r * Math.sin((2 * Math.PI * i) / k)]);
/** A bar `w` wide along (a, b), about its middle. */
const bar = (a: number, b: number, w: number): Pt[] => {
  const l = Math.hypot(a, b);
  const [ox, oy] = [(-b / l) * (w / 2), (a / l) * (w / 2)];
  return [[-a / 2 - ox, -b / 2 - oy], [a / 2 - ox, b / 2 - oy], [a / 2 + ox, b / 2 + oy], [-a / 2 + ox, -b / 2 + oy]];
};
/** An octagon: a rectangle with its corners cut. */
const cut = (w: number, h: number, c: number): Pt[] => [[-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c]];

type Span = readonly [number, number];
/** Paint on an end between two |u| (0 the centre line, 1 the front's edge, 2 the body's side) and two heights. */
const field = (mat: string, name: string, us: Span, ys: Span): NoseLayer => ({
  mat, name, where: { ...(us[1] <= 2 ? { face: true } : {}), y: ys }, inside: (q) => q.y >= ys[0] && q.y <= ys[1] && Math.abs(q.u) >= us[0] && Math.abs(q.u) <= us[1],
});
/** The grey roof turns down behind the painted header. */
const ROOF = [field("roofGrey", "roof edge", [1, 4], [EAVE, HEIGHT]), field("roofGrey", "roof crown", [0, 1], [HEIGHT - 0.024, HEIGHT])];

/** A pane 5 mm proud of a flat piece of the skin, between two u and two heights. */
function pane(m: MeshBuilder, n: CabNose, ua: number, ub: number, y0: number, y1: number): void {
  const v = n.normal((ua + ub) / 2, (y0 + y1) / 2);
  const pts = ([[ua, y0], [ub, y0], [ub, y1], [ua, y1]] as const).map(([u, y]): Vec3 => { const { p } = n.at(u, y); return [p[0] + v[0] * 0.005, p[1] + v[1] * 0.005, p[2] + v[2] * 0.005]; });
  m.slab("glass", pts, [v[0] * -0.03, v[1] * -0.03, v[2] * -0.03]);
}

/** A beam across an end: its profile [out, y] pushed from -half to half. */
function beam(m: MeshBuilder, mat: string, x: (d: number) => number, prof: readonly Pt[], half: number): void {
  const ring = prof.map(([out, y]): [number, number] => [x(-out), y]);
  m.sweep(mat, "z", ring, -half, ring, half);
}

/** The panel ahead of the lamps, folded out of the front's own plane: `foot` its outline [half width, y0, y1], `top` its flat front's, `out` proud. */
function fold(m: MeshBuilder, n: CabNose, foot: readonly [number, number, number], top: readonly [number, number, number], out: number): void {
  const at = (lat: number, y: number, h: number): Vec3 => {
    const { p, n: v } = n.frameAt(0, 1);
    return [p[0] + Math.sign(v[0]) * h, y, -Math.sign(v[0]) * lat];
  };
  const ring = ([w, y0, y1]: readonly [number, number, number], h: number): Vec3[] => [at(-w, y0, h), at(w, y0, h), at(w, y1, h), at(-w, y1, h)];
  const [a, b] = [ring(foot, 0.005), ring(top, out)];
  const e = Math.sign(b[0]![0] - a[0]![0]);
  m.facets("body", [b[0]!, b[1]!, b[2]!, b[0]!, b[2]!, b[3]!], [e, 0, 0]);
  const dirs: Vec3[] = [[0, -1, 0], [0, 0, Math.sign(a[1]![2] - a[0]![2])], [0, 1, 0], [0, 0, Math.sign(a[0]![2] - a[1]![2])]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    m.facets("body", [a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!], dirs[i]!);
  }
}

/** The header's corners: the cut the corner pieces leave in its plan, and its front's depth behind the tip. */
const HEADER = { r: 0.115, depth: 0.29, d: 0.0875 };

/** The square corner of the header over a quarter light: the three-sided piece between the front's plane and the body's side. */
function headerCorner(m: MeshBuilder, n: CabNose, s: number): void {
  const half = n.s.half;
  const tip = n.at(0, 1).p[0];
  const e = Math.sign(n.normal(0, 1)[0]);
  const ys = [2.738, ...half.map(([y]) => y).filter((y) => y > 2.76 && y < HEIGHT - 0.02)];
  const rings = ys.map((y): Vec3[] => {
    const hw = half.reduce((v, [yb, b], i) => { const [ya, a] = half[Math.max(0, i - 1)]!; return y >= ya && y <= yb && yb > ya ? a + ((b - a) * (y - ya)) / (yb - ya) : v; }, 0);
    const p = (d: number, lat: number): Vec3 => [tip - e * d, y, -e * s * lat];
    return [p(HEADER.d, hw - HEADER.r), p(HEADER.d, hw - 0.03), p(HEADER.d + HEADER.depth + 0.014, hw)];
  });
  const side: Vec3 = [0, 0, Math.sign(rings[0]![1]![2])];
  rings.slice(1).forEach((b, i) => {
    const a = rings[i]!;
    m.facets("body", [a[0]!, a[1]!, b[1]!, a[0]!, b[1]!, b[0]!], [e, 0, 0]);
    m.facets(ys[i]! >= EAVE - 1e-6 ? "roofGrey" : "body", [a[1]!, a[2]!, b[2]!, a[1]!, b[2]!, b[1]!], side);
  });
  // the underside runs on 6 cm into the body, past the skin that leans back under the header
  const [i, o, b] = rings[0] as [Vec3, Vec3, Vec3];
  const inner: Vec3 = [i[0] - e * 0.06, i[1], i[2]];
  m.facets("black", [i, o, b, i, b, inner], [0, -1, 0]);
  m.facets("body", [i, inner, [i[0], i[1] + 0.02, i[2]]], [0, 0, -side[2]]);
  m.facets("roofGrey", rings[rings.length - 1]!, [0, 1, 0]);
}

const LAMP_Y = 0.875;

function frontFittings(m: MeshBuilder, n: CabNose): void {
  const x0 = n.at(0, 1).p[0];
  const x = (d: number): number => x0 - d;
  // the lid under the windscreen and the fold it makes round the lamps
  m.scope("front panel", () => {
    n.plate("body", 0, 0.988, box(2.21, 0.655), 0.016, 0.03);
    fold(m, n, [1.1, 0.7, 1.05], [1.03, 0.765, 0.985], 0.075);
  });
  m.scope("glass", () => {
    for (const s of [-1, 1]) {
      pane(m, n, s * 0.026, s * 0.985, 1.475, 2.71);
      pane(m, n, s * 1.1, s * 1.9, 1.475, 2.71);
    }
  });
  m.scope("windscreen frame", () => {
    n.plate("frameSilver", 0, 1.456, box(2.3, 0.022), 0.014, 0.03);
    for (const s of [-1, 1]) n.plate("frameSilver", s * 1.1, 2.09, box(0.022, 1.23), 0.012, 0.03);
    n.plate("frameSilver", 0, 2.09, box(0.03, 1.23), 0.012, 0.03);
  });
  m.scope("blind", () => {
    n.plate("black", 0, 2.885, box(0.92, 0.2), 0.01, 0.03);
    n.plate("blind", 0, 2.885, box(0.56, 0.145), 0.016, 0.02);
    n.plate("black", -0.2, 2.885, box(0.05, 0.1), 0.021, 0.01);
    for (const y of [2.915, 2.855]) n.plate("black", 0.06, y, box(0.36, 0.022), 0.021, 0.01);
    for (const s of [-1, 1]) n.plate("body", s * 0.37, 2.885, box(0.13, 0.15), 0.016, 0.02);
  });
  m.scope("name plate", () => {
    const [h, w, gap] = [0.075, 0.052, 0.02];
    const l = strokeWidth("SKODA", w, gap);
    n.plate("frameSilver", 0, LAMP_Y + 0.01, box(0.43, 0.13), 0.083, 0.03);
    const ink = (pts: Pt[]): void => n.decal("black", pts, 0.088);
    ink(strokeText("SKODA", -l / 2, LAMP_Y - 0.04, h, w, gap, false, h * 0.2).map(([a, b]): Pt => [a, b]));
    ink([[-l / 2 + 0.008, LAMP_Y + 0.062], [-l / 2 + w / 2, LAMP_Y + 0.043], [-l / 2 + w - 0.008, LAMP_Y + 0.062]]);
  });
  m.scope("bumper", () => beam(m, "black", x, [[-0.05, 0.41], [0.08, 0.41], [0.1, 0.43], [0.1, 0.57], [0.08, 0.59], [-0.05, 0.59]], 1.2));
  // the flags' holder on the header's edge
  m.scope("flag holder", () => { for (const s of [-1, 1]) m.rod("body", [x(0.13), HEIGHT - 0.03, 0], [x(0.13), HEIGHT + 0.09, s * 0.07], 0.012, 4); });
  for (const s of [-1, 1]) m.scope(s > 0 ? "left" : "right", () => {
    m.scope("head lamp", () => {
      n.plate("frameSilver", s * 0.77, LAMP_Y, cut(0.3, 0.2, 0.05), 0.105, 0.05);
      n.plate("lampHead", s * 0.77, LAMP_Y, box(0.235, 0.14), 0.113, 0.02);
    });
    m.scope("indicator", () => n.plate("lampAmber", s * 0.982, LAMP_Y, box(0.085, 0.18), 0.1, 0.05));
    m.scope("fog lamp", () => n.plate("lampHead", s * 0.785, 0.5, box(0.17, 0.085), 0.11, 0.03));
    m.scope("header corner", () => headerCorner(m, n, s));
    m.scope("header lamp", () => n.lamp(s * 1.03, 2.865, 0.045, "marker", "frame", 6, -0.005));
    m.scope("lid hinge", () => n.plate("frameSilver", s * 0.73, 1.345, box(0.04, 0.14), 0.026, 0.035));
    m.scope("lid handle", () => n.plate("black", s * 0.9, 1.415, box(0.2, 0.028), 0.03, 0.04));
  });
  // both wipers lean to the driver's side
  for (const lat of [-0.55, 0.6]) m.scope("wiper", () => {
    n.plate("black", lat + 0.14, 1.565, bar(0.28, 0.34, 0.02), 0.028, 0.012);
    n.plate("black", lat + 0.24, 1.75, bar(0.26, 0.4, 0.026), 0.045, 0.012);
    n.plate("black", lat, 1.405, box(0.09, 0.05), 0.035, 0.04);
  });
}

const FRONT: BusFace = {
  bands: BANDS, roof: "roofGrey",
  face: {
    dJoin: 0.8, dSide: 0.43, joinBack: [[FLOOR, 0.44], [2.8, 0.44], [2.96, 0.47], [HEIGHT - 0.03, 0.52], [HEIGHT, 0.8]],
    // the skin stands 3 cm behind the published length, which the folded lamp panel reaches
    profile: [[FLOOR, 0.28], [0.37, 0.03], [1.44, 0.03], [2.735, 0.145], [2.752, HEADER.d + 0.03], [HEIGHT - 0.03, HEADER.d + 0.03], [HEIGHT, 0.45]],
    // the corner pieces, one flat facet each; over them the header is filled out square (headerCorner)
    corner: [[FLOOR, 0.14], [2.735, HEADER.r], [HEIGHT, HEADER.r]],
    cornerDepth: [[FLOOR, 0.14], [0.37, 0.37], [1.44, 0.38], [2.735, HEADER.depth], [HEIGHT, HEADER.depth]],
    cols: [2, 1, 1, 1], tolerance: 0.1, roofFrom: HEIGHT + 0.05,
    rows: [0.37, SKIRT, ...BAND, 1.44, 2.735, 2.752],
    lodGlass: { hw: 1.1, y: [1.475, 2.71] },
    panes: [],
    layers: [
      ...ROOF,
      field("black", "windscreen rubber", [0, 2], [1.444, 2.735]),
    ],
    fittings: frontFittings,
  },
};

function rearFittings(m: MeshBuilder, n: CabNose): void {
  const x0 = n.at(0, 1.6).p[0];
  const x = (d: number): number => x0 + d;
  m.scope("glass", () => pane(m, n, -0.98, 0.98, 1.775, 2.73));
  m.scope("window bars", () => {
    n.plate("frameSilver", 0, 2.245, box(0.03, 0.98), 0.014, 0.03);
  });
  // the retrievers' drums on their brackets, the ropes up to the bar that leads them clear of the tail
  m.scope("rope retrievers", () => {
    for (const s of [-1, 1]) {
      n.plate("frame", s * 0.32, 1.55, box(0.1, 0.24), 0.05, 0.08);
      n.plate("black", s * 0.32, 1.55, disc(0.135, 8), 0.16, 0.1);
      n.plate("frame", s * 0.32, 1.55, disc(0.06, 6), 0.175, 0.03);
      m.rod("black", [x(-0.11), 1.66, s * 0.32], [x(-0.24), 2.775, s * 0.3], 0.007, 4);
      m.rod("frame", [x(0.1), 2.78, s * 0.88], [x(-0.24), 2.78, s * 0.8], 0.014, 5);
    }
    m.rod("frame", [x(-0.24), 2.78, -0.8], [x(-0.24), 2.78, 0.8], 0.014, 5);
  });
  m.scope("bumper", () => beam(m, "bumper", (d) => x(d), [[-0.08, 0.47], [0.08, 0.47], [0.08, 0.67], [-0.08, 0.67]], 1.18));
  m.scope("plate", () => { n.plate("black", -0.02, 0.57, box(0.42, 0.17), 0.125, 0.03); n.plate("plate", -0.02, 0.57, box(0.36, 0.1), 0.133, 0.02); });
  // the dark underrun plate under the rising tail
  m.scope("underrun", () => {
    const ring: Array<[number, number]> = [[x(0.04), 0.4], [x(0.04), 0.24], [x(0.66), 0.31]];
    m.sweep("black", "z", ring, -1.12, ring, 1.12);
  });
  m.scope("socket", () => n.plate("black", -0.38, 0.77, disc(0.055, 8), 0.05, 0.08));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
    for (const [lat, mat] of [[1.06, "lampAmber"], [0.83, "lampHead"]] as const) {
      n.plate("frame", s * lat, 0.965, box(0.185, 0.225), 0.025, 0.05);
      n.plate(mat, s * lat, 1.02, box(0.165, 0.09), 0.036, 0.03);
      n.plate("lampRed", s * lat, 0.915, box(0.165, 0.1), 0.036, 0.03);
    }
    m.scope("reflector", () => n.plate("reflector", s * 1.08, 0.57, disc(0.045, 8), 0.125, 0.03));
    m.scope("header lamp", () => n.lamp(s * 1.03, 2.88, 0.035, "lampRed", "frame", 6, -0.01));
  });
}

const REAR: BusFace = {
  bands: BANDS, roof: "roofGrey",
  face: {
    dJoin: 0.78, dSide: 0.18, joinBack: [[FLOOR, 0.76], [0.42, 0.22], [2.8, 0.22], [2.96, 0.25], [HEIGHT - 0.03, 0.3], [HEIGHT, 0.6]],
    profile: [[FLOOR, 0.68], [0.42, 0.045], [1.6, 0], [1.76, 0.005], [2.86, 0.05], [HEIGHT - 0.03, 0.06], [HEIGHT, 0.35]],
    corner: [[FLOOR, 0.07], [HEIGHT, 0.07]], cornerDepth: [[FLOOR, 0.07], [0.42, 0.08], [HEIGHT, 0.08]],
    cols: [2, 1, 1, 1], tolerance: 0.1, roofFrom: HEIGHT + 0.05,
    rows: [0.42, SKIRT, ...BAND, 1.76, 2.75],
    panes: [],
    layers: [...ROOF, field("black", "rear window rubber", [0, 1], [1.745, 2.76])],
    fittings: rearFittings,
  },
};

// --- the doors, the sides and the roof ------------------------------------------------

/** The folding doors: two wide leaves in the body's cream, each with one tall light, black rubber between. */
const DOOR: DoorStyle = { bottom: 0.4, top: 2.557, leafMat: "leaf", panes: [[1.07, 2.5]], leaves: 2 };
const PANE: PaneStyle = { glass: [1.77, 2.72], surround: [1.735, 2.752], inset: 0.035, round: 0.1 };

type Runs = ReadonlyArray<readonly [number, number]>;
/** What differs between the two: the windows (the left's first is the driver's), the joints of the skirt's flaps, the roof boxes, the poles' hooks. */
interface Layout {
  left: Runs;
  right: Runs;
  flaps: readonly number[];
  /** The long low fairing and the resistors' box on it, the vents, the plate under the poles of the rear body: u0, u1, half width, height over the roof, paint. */
  roof: ReadonlyArray<readonly [number, number, number, number, string]>;
  hooks: number;
}

export const SKODA_14TR: Layout = {
  left: [[0.46, 1.83], [2.02, 3.23], [3.32, 4.67], [4.74, 6.08], [6.16, 7.5], [7.59, 8.94], [9.03, 10.31], [10.4, 11.08]],
  right: [[1.96, 3.22], [3.305, 4.67], [6.2, 7.54], [7.585, 8.94], [10.46, 11.08]],
  flaps: [3.3, 4.6, 6.3, 7.3, 9.0, 10.3],
  roof: [[1.4, 7.5, 0.93, 0.12, "pod"], [1.9, 4.7, 0.6, 0.25, "pod"], [1.84, 4.76, 0.66, 0.275, "lid"], [9.6, 10.1, 0.3, 0.09, "pod"]],
  hooks: 10.75,
};

export const SKODA_15TR: Layout = {
  left: [[0.46, 1.83], [2.02, 3.23], [3.32, 4.67], [4.74, 6.08], [6.16, 7.5], [7.55, 8.9], [11.11, 12.41], [12.48, 13.78], [13.86, 15.15], [15.24, 16.53], [16.6, 17.16]],
  right: [[1.96, 3.22], [3.305, 4.67], [6.2, 7.5], [7.55, 8.9], [12.42, 13.72], [13.78, 15.02], [16.52, 17.16]],
  flaps: [3.35, 4.7, 6.1, 6.95, 11.15, 12.45, 13.3, 15.4, 16.5],
  roof: [[1.4, 6.55, 0.93, 0.1, "pod"], [2.85, 5.7, 0.6, 0.225, "pod"], [2.79, 5.76, 0.66, 0.25, "lid"], [6.95, 7.4, 0.3, 0.09, "pod"], [12.9, 13.35, 0.3, 0.09, "pod"]],
  hooks: 16.8,
};

/** The pieces of u0..u1 on side `sd` clear of the doorways, the joint and the wheel arches (only the first two over `y0` 1.1 m). */
function clear(s: WorldBusSpec, sd: number, u0: number, u1: number, y0: number): Array<[number, number]> {
  const cuts: Array<[number, number]> = sd > 0 ? s.doors.map(([a, b]): [number, number] => [a - 0.03, b + 0.03]) : [];
  if (y0 < 1.1) for (const a of s.axles) cuts.push([a.at - 0.69, a.at + 0.69]);
  const bodies = s.bodies ?? [];
  for (let i = 0; i + 1 < bodies.length; i++) cuts.push([bodies[i]![1] - 0.04, bodies[i + 1]![0] + 0.04]);
  cuts.sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [];
  let at = u0;
  for (const [a, b] of cuts) {
    if (Math.min(a, u1) - at > 0.08) out.push([at, Math.min(a, u1)]);
    at = Math.max(at, b);
  }
  if (u1 - at > 0.08) out.push([at, u1]);
  return out;
}

function sides(c: CityCtx, s: WorldBusSpec, o: Layout): void {
  const slab = (group: string, mat: string, sd: number, u0: number, u1: number, y0: number, y1: number, proud: number): void =>
    c.d.fit(group, c.x((u0 + u1) / 2), () => sideSlab(c.m(), mat, c.frame, sd, c.x(u1), c.x(u0), y0, y1, proud));
  const [from, to] = [0.46, s.length - 0.24];
  for (const sd of [-1, 1]) {
    (sd > 0 ? o.right : o.left).forEach(([a, b], i) => {
      c.d.pane(sd, c.x(b), c.x(a), PANE);
      const mid = (a + b) / 2;
      const driver = sd < 0 && i === 0;
      const rail = driver ? 2.24 : 2.32;
      if (b - a < 0.9) return;
      slab("window rails", "frameSilver", sd, a + 0.045, b - 0.045, rail, rail + 0.028, 0.03);
      // two sliding panes over the rail; the driver's slide under it
      const [y0, y1] = driver ? [1.775, rail - 0.002] : [rail + 0.03, 2.715];
      slab("window rails", "frameSilver", sd, mid - 0.012, mid + 0.012, y0, y1, 0.028);
    });
    for (const [a, b] of clear(s, sd, from, to, SKIRT)) slab("skirt moulding", "frame", sd, a, b, SKIRT - 0.012, SKIRT + 0.022, 0.014);
    for (const [a, b] of clear(s, sd, from, to, 1.6)) slab("belt moulding", "frameSilver", sd, a, b, 1.684, 1.708, 0.014);
    for (const [b0, b1] of s.bodies ?? [[0, s.length]]) slab("gutters", "frame", sd, Math.max(b0 + 0.03, 0.47), Math.min(b1 - 0.03, s.length - 0.24), EAVE - 0.022, EAVE - 0.004, 0.02);
    for (const u of o.flaps) if (clear(s, sd, u - 0.1, u + 0.1, 0.5).some(([a, b]) => a <= u - 0.09 && b >= u + 0.09)) slab("flap joints", "frame", sd, u - 0.006, u + 0.006, 0.33, SKIRT - 0.02, 0.005);
    slab("repeaters", "marker", sd, 2.36, 2.48, 1.575, 1.625, 0.024);
  }
  for (const [a, b] of s.doors) slab("door lamps", "frameSilver", 1, (a + b) / 2 - 0.09, (a + b) / 2 + 0.09, 2.655, 2.725, 0.02);
}

function roofGear(c: CityCtx, s: WorldBusSpec, o: Layout): void {
  const H = s.height;
  for (const [u0, u1, half, over, mat] of o.roof) {
    // a lid only caps the box under it
    if (mat === "lid") c.d.fit("roof boxes", c.x((u0 + u1) / 2), () => block(c.m(), mat, c.x(u1), c.x(u0), H + over - 0.045, H + over, -half, half));
    else roofBox(c, "roof boxes", c.x(u1), c.x(u0), -half, half, H + over, mat, half > 0.5 ? H - 0.12 : H - 0.06);
  }
  // the canes the lowered poles are tied under, each open on its pole's outer side
  const xh = c.x(o.hooks);
  c.d.roofItem(xh - 0.02, xh + 0.02, -0.48, 0.48, H - 0.06, H + 0.4, "frame");
  c.d.fit("pole hooks", xh, () => {
    for (const s of [-1, 1]) {
      const pts: Pt[] = [[0.36, H - 0.06], [0.36, H + 0.35], [0.4, H + 0.42], [0.44, H + 0.42], [0.48, H + 0.35], [0.48, H + 0.24]];
      for (let i = 0; i + 1 < pts.length; i++) c.m().rod("frameSilver", [xh, pts[i]![1], s * pts[i]![0]], [xh, pts[i + 1]![1], s * pts[i + 1]![0]], 0.016, 4);
    }
  });
}

/** What both trolleybuses set over the high-floor city bus: the body's lines, the ends, the doors, the paint. */
export function skodaTr(length: number, o: Layout): Partial<WorldBusSpec> {
  return {
    height: HEIGHT, floor: FLOOR, belt: BAND[1], eave: EAVE, tumble: 0.03, roofEdge: 0.42,
    front: { from: 1.44, rake: 0.11, chamfer: [0.4, 0.13] }, rear: { from: 1.7, rake: 0.05, chamfer: [0.08, 0.08] },
    livery: LIVERY_SKODA_TR,
    paint: [[-1, length + 1, FLOOR, SKIRT, "red"], [-1, length + 1, ...BAND, "red"], [-1, length + 1, EAVE, 3.2, "roofGrey"]],
    door: DOOR, windows: [],
    screen: { y0: 1.475, y1: 2.71, half: 1.1 }, back: { window: [1.775, 2.73, 1.13], lamps: 0.86 },
    detail: true, displays: false, mirrors: "none",
    faces: { front: FRONT, rear: REAR },
    extras: (c, s) => {
      // the distant model's ends and doors
      c.d.endPaint(1, 0.66, SKIRT, "body");
      c.d.endPaint(1, 0.41, 0.59, "black");
      c.d.endPaint(-1, 0.47, 0.67, "bumper");
      for (const e of [-1, 1]) c.d.endPaint(e, EAVE, 3, "body");
      for (const d of c.d.lod.doors) { d.y = [1.07, DOOR.top]; c.d.sidePaint(d.s, "leaf", [d.x[0], d.x[1]], [DOOR.bottom, 1.07]); }
      sides(c, s, o);
      roofGear(c, s, o);
      stalkMirrors(c, { back: 0.44, y: 2.66, head: 2.4, fwd: 0.22, w: 0.15, h: 0.38, mat: "frame" });
    },
  };
}
