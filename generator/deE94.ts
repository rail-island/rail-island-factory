// The DRG class E 94 (proc-vehicle-drg-e94, AEG, 1940 - 1956), the "German crocodile": a Co'Co' freight
// electric with a centre body on a bridge girder and a low hood over each bogie. Its own geometry, measured on
// photographs of five engines through fitted cameras (assets/drg-e94/SOURCES.md, docs/models/germany-trains.md):
//
// - the girder: a fish-belly plate 10.4 m long, 0.43 m deep over the bogies and 0.68 m in the middle, with
//   openings cut right through it: a round and a long one either side of the big middle one;
// - the machine room, 3.04 m wide and 7.24 m long, both sides alike: a window, five tall louvre panels in the upper
//   row and three in the lower (two next to each other toward the front end), a window; the cabs step in 0.1 m,
//   carry the door, turn a corner that bears the end's number and end in a front with three windows;
// - the roof: one low arch over it all, drawn in over the cabs and out into a 1 m visor; the ventilator, off the
//   middle toward the front end, the breaker behind it, two red lozenge pantographs over the cabs;
// - the hoods: three louvred doors a side, two louvres on the front of end 2 only, standing off the middle, rounded shoulders,
//   the taller collar by the cab, a handrail round the top;
// - the running gear and the buffer beams: deE94Gear.ts.
// Metres, +X forward (the end the photographs number 2), +Y up, +Z right.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c, diamond, lerpTable, rect, roundRect, surfacePanel, type Place } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";
import { AXLES, BEAM, box, bufferEnd, e94Bogie, face, underHood } from "./deE94Gear.ts";
import { LOD_GLASS, LOD_PALETTE, lodPolygon, lodSideBox } from "./lodKit.ts";

type Pt = readonly [number, number];
type Span = readonly [number, number];

// --- the centre body -------------------------------------------------------------------

/** The machine room's half width and half length, the wall's foot. */
const W = 1.52;
const ROOM = 3.62;
const FOOT = 1.71;
/** The cab's wall in plan [|x|, |z|]: the step in, the corner behind the number, the front's edge. */
const CAB_PLAN: readonly Pt[] = [[ROOM, 1.44], [4.78, 1.42], [5.18, 1.157]];
const FRONT = 5.18;
/** The roof's arch [|z|, y], and its edge in plan [|x|, |z|] out to the visor's tip. */
const ARCH: readonly Pt[] = [[0, 3.94], [0.45, 3.92], [0.85, 3.84], [1.16, 3.71], [1.42, 3.58], [1.545, 3.49]];
const EAVE = 1.545;
const roofY = (z: number): number => lerpTable(ARCH, Math.abs(z));
const ROOF_PLAN: readonly Pt[] = [[3.58, 1.5], [4.8, 1.46], [5.2, 1.21], [6.17, 1.06]];
export const VISOR = 6.17;

/** The side's openings along x (both sides alike): windows, the louvres of the upper row, those of the lower. */
export const SIDE_WINDOWS: readonly Span[] = [[2.811, 3.516], [-3.516, -2.811]];
const WINDOW_Y = [2.637, 3.337] as const;
export const LOUVRES: readonly Span[] = [[1.715, 2.52], [0.655, 1.451], [-0.411, 0.395], [-1.503, -0.678], [-2.514, -1.755]];
export const LOWER_LOUVRES = [0, 1, 4] as const;
export const UPPER_Y = [2.621, 3.342] as const;
export const LOWER_Y = [1.812, 2.524] as const;
/** The cab door and its window (|x|). */
const DOOR = [3.78, 4.35] as const;
const DOOR_GLASS = { x: [3.88, 4.27] as const, y: [2.63, 3.46] as const };
/** The front windows (|z|) and heights. */
const SCREENS: readonly Span[] = [[0.52, 0.985], [-0.24, 0.24], [-0.985, -0.52]];
const SCREEN_Y = [2.98, 3.52] as const;

// --- the girder ------------------------------------------------------------------------

export const GIRDER = 5.22;
/** The girder's lower edge [|x|, y], its upper edge under the machine room and under the cabs. */
export const BELLY: readonly Pt[] = [[0, 1.03], [0.6, 1.04], [1.22, 1.115], [1.9, 1.2], [2.6, 1.28], [GIRDER, 1.28]];
/** An opening's upper and lower edge at a run of |x|. */
interface Hole { x: readonly number[]; lo: readonly number[]; hi: readonly number[] }
const round = (x: number, y: number, r: number): Hole => ({ x: [x - r, x - r * 0.707, x, x + r * 0.707, x + r], lo: [y, y - r * 0.707, y - r, y - r * 0.707, y], hi: [y, y + r * 0.707, y + r, y + r * 0.707, y] });
/** From the middle outward: half of the big opening, the round one, the long one, the small round one, the slot by the hood. */
export const OPENINGS: readonly Hole[] = [
  { x: [0, 0.34, 0.42], lo: [1.25, 1.25, 1.31], hi: [1.505, 1.505, 1.44] },
  round(0.69, 1.385, 0.125),
  { x: [0.96, 1.02, 1.12, 1.5, 1.6], lo: [1.38, 1.32, 1.305, 1.365, 1.42], hi: [1.44, 1.5, 1.515, 1.54, 1.49] },
  round(3.03, 1.5, 0.095),
  { x: [4.87, 4.9, 5.07, 5.1], lo: [1.4, 1.37, 1.37, 1.4], hi: [1.53, 1.56, 1.56, 1.53] },
];

// --- the hoods -------------------------------------------------------------------------

const HOOD = { back: 5.07, collar: 5.43, front: 8.31, foot: 1.42, seam: 2.54 } as const;
const HOOD_W = 1.38;
/** The hood's section over the seam: [y, how far in]. */
const SHOULDER: readonly Pt[] = [[HOOD.foot, 0], [HOOD.seam, 0], [2.645, 0.03], [2.715, 0.1], [2.75, 0.22]];
const HOOD_CROWN = 2.77;
export const HOOD_LOUVRES: readonly Span[] = [[5.733, 6.4], [6.573, 7.218], [7.398, 8.04]];
const HOOD_LOUVRE_Y = [1.48, 2.39] as const;
/** End 2's two front louvres as the reader sees them, off the middle to the right; the plate under them. */
export const FRONT_LOUVRES: readonly Span[] = [[-0.53, -0.11], [0.57, 0.99]];
const FRONT_LOUVRE_Y = [1.76, 2.49] as const;
const NOSE_PLATE = { u: [-0.34, 0.34] as const, y: [1.49, 1.69] as const };

/** The slats' pitch. */
const PITCH = 0.064;

interface Livery { title: string; palette: Record<string, MaterialSpec>; number: string }
const LIVERIES: Record<string, Livery> = {
  // E 94 192 as preserved, photographed at Munich Ost: green, the girder and the running gear dark, the pantographs red
  green: {
    title: "Green", number: "E94 192",
    palette: {
      green: c("#566a50", 0.55), greenDark: c("#33402e", 0.7), slat: c("#728670", 0.5), farLouvre: c("#46543f", 0.7), louvre: c("#252b24", 0.85), girder: c("#3d3f42", 0.7), hole: c("#141516", 0.9), roof: c("#8b949b", 0.65), vent: c("#a1a8ab", 0.55),
      gear: c("#4a433b", 0.85), gearDark: c("#2c2926", 0.9), gearLight: c("#6b6358", 0.75), sand: c("#5d5448", 0.8), cover: c("#6a6054", 0.75), coverLid: c("#786e61", 0.7), spring: c("#3a352f", 0.8),
      tank: c("#625c54", 0.65), coil: c("#6f665b", 0.7), wheel: c("#4a4139", 0.8), tyre: c("#57524b", 0.6), beam: c("#34322f", 0.75), bufferCase: c("#3f3d3a", 0.7), bufferHead: c("#4d4c4a", 0.6), hose: c("#232323", 0.85),
      lampRim: c("#dcdbd3", 0.5), sash: c("#a59a72", 0.6), plate: c("#1d1e20", 0.5), ink: c("#e3d3a6", 0.5), red: c("#b5342a", 0.55),
      pantograph: { color: "#b02e2b", metallic: 0.15, roughness: 0.55 }, rib: c("#6b2a25", 0.5), rail: c("#4c5f45", 0.55),
    },
  },
};
export const E94_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(E94_PARAMS, v).livery!]!;
/** The running number a livery's engine carries. */
export const e94Number = (livery: string): string => LIVERIES[livery]!.number;

// --- shared drawing --------------------------------------------------------------------

/** Panels on an upright wall: where (u, y) stands d off it, and which way the wall faces. */
interface Wall { at: Place; n: Vec3; flip: boolean }
/** A long side's wall at |z| = w: u is x. */
const sideWall = (s: number, w: number): Wall => ({ at: (u, v, d) => [u, v, s * (w + d)], n: [0, 0, s], flip: s < 0 });
/** The wall across an end at |x| = x: u runs to the reader's right. */
const endWall = (e: number, x: number): Wall => ({ at: (u, v, d) => [e * (x + d), v, -e * u], n: [e, 0, 0], flip: false });
/** The wall between two points of the plan (|x|, |z|) at end e, side s: u runs from the first. */
function planWall(e: number, s: number, a: Pt, b: Pt): Wall {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
  return { at: (u, v, d) => [e * (a[0] + dx * u - dz * d), v, s * (a[1] + dz * u + dx * d)], n: [-e * dz, 0, s * dx], flip: e * s < 0 };
}
const panel = (m: MeshBuilder, mat: string, w: Wall, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, w.at, w.n, q, d0, d1);
/** A flat mark painted or let in a hair off a wall: a joint, a hatch, a catch, a small plate. */
const mark = (m: MeshBuilder, mat: string, w: Wall, u0: number, y0: number, u1: number, y1: number, d = 0.006): void => face(m, mat, [w.at(u0, y0, d), w.at(u1, y0, d), w.at(u1, y1, d), w.at(u0, y1, d)], w.n);
function words(m: MeshBuilder, w: Wall, text: string, u: number, y: number, h: number, d: number, mat = "ink"): void {
  const ink = { width: 0.55, weight: 0.15, gap: 0.16 }, half = wordWidth(text, h, ink) / 2;
  m.facets(mat, letters(text, w.flip ? u + half : u - half, y - h / 2, h, w.flip, ink).map(([a, b]) => w.at(a, b, d)), w.n);
}

/** A louvred panel: the dark behind it, the slats leaning out to their lower lips, a cheek at either end of them. */
function louvre(m: MeshBuilder, w: Wall, u: Span, y: Span): void {
  const quad = (mat: string, q: readonly Vec3[], n: Vec3): void => face(m, mat, q, n);
  m.scope("opening", () => quad("louvre", [w.at(u[0], y[0], 0.009), w.at(u[1], y[0], 0.009), w.at(u[1], y[1], 0.009), w.at(u[0], y[1], 0.009)], w.n));
  const o = w.at(0, 0, 0), i = w.at(1, 0, 0), along: Vec3 = [i[0] - o[0], i[1] - o[1], i[2] - o[2]], back: Vec3 = [-along[0], -along[1], -along[2]];
  m.scope("frame", () => {
    for (const [a, b] of [[u[0] - 0.012, u[0] + 0.006], [u[1] - 0.006, u[1] + 0.012]] as const) {
      quad("green", [w.at(a, y[0], 0.029), w.at(b, y[0], 0.029), w.at(b, y[1], 0.029), w.at(a, y[1], 0.029)], w.n);
      quad("green", [w.at(a, y[0], 0), w.at(a, y[0], 0.029), w.at(a, y[1], 0.029), w.at(a, y[1], 0)], back);
      quad("green", [w.at(b, y[0], 0), w.at(b, y[0], 0.029), w.at(b, y[1], 0.029), w.at(b, y[1], 0)], along);
    }
  });
  m.scope("slats", () => {
    const n = Math.round((y[1] - y[0]) / PITCH), step = (y[1] - y[0]) / n, a = u[0] + 0.006, b = u[1] - 0.006;
    const tops: Vec3[] = [];
    for (let k = 0; k < n; k++) {
      const lo = y[0] + k * step + 0.006, hi = lo + step * 0.7;
      const p = w.at(a, lo, 0.028), q = w.at(b, lo, 0.028), r = w.at(b, hi, 0.0125), t = w.at(a, hi, 0.0125);
      tops.push(p, q, r, p, r, t);
    }
    m.facets("slat", tops, w.n);
    // a lip along the foot closes the panel
    quad("green", [w.at(u[0] - 0.012, y[0], 0), w.at(u[1] + 0.012, y[0], 0), w.at(u[1] + 0.012, y[0], 0.029), w.at(u[0] - 0.012, y[0], 0.029)], [0, -1, 0]);
  });
}

/** A pane in its sash. */
function pane(m: MeshBuilder, w: Wall, u: Span, y: Span, surround = "greenDark"): void {
  m.scope("surround", () => panel(m, surround, w, rect(u[0] - 0.035, y[0] - 0.035, u[1] + 0.035, y[1] + 0.035), -0.004, 0.008));
  m.scope("frame", () => panel(m, "sash", w, roundRect(u[0], u[1], y[0], y[1], 0.03, 2), 0, 0.014));
  m.scope("glass", () => panel(m, "glass", w, rect(u[0] + 0.025, y[0] + 0.025, u[1] - 0.025, y[1] - 0.025), 0.005, 0.019));
}

// --- the girder ------------------------------------------------------------------------

/** One side's plate, its openings cut through it; the light from the other side shows in the middle ones. */
function girderSide(m: MeshBuilder, s: number): void {
  const z = s * W, zi = s * (W - 0.06), top = (x: number): number => (x < ROOM ? FOOT : 1.67);
  const lower = (x: number): number => lerpTable(BELLY, x);
  for (const e of [-1, 1]) {
    const xs = new Set<number>([0, ROOM, GIRDER, ...BELLY.map(([x]) => x)]);
    for (const h of OPENINGS) for (const x of h.x) xs.add(x);
    const cuts = [...xs].sort((a, b) => a - b);
    const strip = (x0: number, x1: number, a0: number, a1: number, b0: number, b1: number): void => {
      face(m, "girder", [[e * x0, a0, z], [e * x1, a1, z], [e * x1, b1, z], [e * x0, b0, z]], [0, 0, s]);
      // the far plate's inside shows through the middle openings, below the pivots' beams and nowhere else
      if (x1 < 1.91) face(m, "girder", [[e * x0, a0 - (a0 === lower(x0) ? 0.022 : 0), zi], [e * x1, a1 - (a1 === lower(x1) ? 0.022 : 0), zi], [e * x1, b1, zi], [e * x0, b0, zi]], [0, 0, -s]);
    };
    for (let i = 1; i < cuts.length; i++) {
      const x0 = cuts[i - 1]!, x1 = cuts[i]!, t = top((x0 + x1) / 2);
      const h = OPENINGS.find((o) => x0 >= o.x[0]! - 1e-9 && x1 <= o.x[o.x.length - 1]! + 1e-9);
      if (!h) { strip(x0, x1, lower(x0), lower(x1), t, t); continue; }
      const edge = (v: readonly number[], x: number): number => lerpTable(h.x.map((a, k): [number, number] => [a, v[k]!]), x);
      strip(x0, x1, lower(x0), lower(x1), edge(h.lo, x0), edge(h.lo, x1));
      strip(x0, x1, edge(h.hi, x0), edge(h.hi, x1), t, t);
    }
    // the openings' cut edges
    for (const h of OPENINGS)
      for (let k = 1; k < h.x.length; k++) {
        const x0 = e * h.x[k - 1]!, x1 = e * h.x[k]!;
        face(m, "hole", [[x0, h.lo[k - 1]!, z], [x1, h.lo[k]!, z], [x1, h.lo[k]!, zi], [x0, h.lo[k - 1]!, zi]], [0, 1, 0]);
        face(m, "hole", [[x0, h.hi[k - 1]!, z], [x1, h.hi[k]!, z], [x1, h.hi[k]!, zi], [x0, h.hi[k - 1]!, zi]], [0, -1, 0]);
      }
    for (const h of OPENINGS)
      for (const k of [0, h.x.length - 1]) {
        const x = h.x[k]!, a = h.lo[k]!, b = h.hi[k]!;
        if (x > 0 && b - a > 1e-3) face(m, "hole", [[e * x, a, z], [e * x, b, z], [e * x, b, zi], [e * x, a, zi]], [k === 0 ? e : -e, 0, 0]);
      }
    // the flange along the lower edge, the end
    for (let i = 1; i < BELLY.length; i++) {
      const a = BELLY[i - 1]!, b = BELLY[i]!;
      const o = s * (W + 0.018), k = s * (W - 0.06), n: Vec3 = [0, -1, 0];
      face(m, "girder", [[e * a[0], a[1] - 0.022, o], [e * b[0], b[1] - 0.022, o], [e * b[0], b[1] + 0.006, o], [e * a[0], a[1] + 0.006, o]], [0, 0, s]);
      face(m, "girder", [[e * a[0], a[1] - 0.022, o], [e * b[0], b[1] - 0.022, o], [e * b[0], b[1] - 0.022, k], [e * a[0], a[1] - 0.022, k]], n);
      face(m, "girder", [[e * a[0], a[1] + 0.006, o], [e * b[0], b[1] + 0.006, o], [e * b[0], b[1] + 0.006, s * W], [e * a[0], a[1] + 0.006, s * W]], [0, 1, 0]);
    }
    face(m, "girder", [[e * GIRDER, 1.28, z], [e * GIRDER, 1.28, 0], [e * GIRDER, 1.67, 0], [e * GIRDER, 1.67, z]], [e, 0, 0]);
    // the ledge under the cab, which stands in from the girder
    face(m, "girder", [[e * ROOM, 1.67, z], [e * GIRDER, 1.67, z], [e * GIRDER, 1.67, s * 1.1], [e * ROOM, 1.67, s * 1.1]], [0, 1, 0]);
    // the plate under the door
    box(m, "girder", e, 3.7, 4.43, 1.3, 1.665, ...side(s, W - 0.02, W + 0.012));
  }
}

function girder(m: MeshBuilder): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => girderSide(m, s));
  m.scope("floor", () => {
    block(m, "hole", -GIRDER + 0.005, GIRDER - 0.005, 1.58, 1.65, -W + 0.065, W - 0.065);
    // the pivots' beams close the view over the bogies
    for (const e of [-1, 1]) box(m, "hole", e, 1.88, GIRDER - 0.005, 1.262, 1.579, -W + 0.065, W - 0.065);
  });
}

// --- the centre body -------------------------------------------------------------------

/** The walls of the machine room and the cabs up to the roof's arch. */
function walls(m: MeshBuilder): void {
  const up = (z: number): number => roofY(z) - 0.012;
  for (const s of [-1, 1]) {
    face(m, "green", [[-ROOM, FOOT, s * W], [ROOM, FOOT, s * W], [ROOM, 3.5, s * W], [-ROOM, 3.5, s * W]], [0, 0, s]);
    face(m, "hole", [[-ROOM, FOOT, s * W], [ROOM, FOOT, s * W], [ROOM, FOOT, s * (W - 0.1)], [-ROOM, FOOT, s * (W - 0.1)]], [0, -1, 0]);
    for (const e of [-1, 1]) {
      const [a, b, f] = [CAB_PLAN[0]!, CAB_PLAN[1]!, CAB_PLAN[2]!];
      face(m, "greenDark", [[e * ROOM, FOOT, s * W], [e * ROOM, 3.5, s * W], [e * ROOM, 3.56, s * a[1]], [e * ROOM, FOOT, s * a[1]]], [e, 0, 0]);
      for (const [p, q] of [[a, b], [b, f]] as const) {
        const w = planWall(e, s, p, q);
        face(m, "green", [[e * p[0], 1.665, s * p[1]], [e * q[0], 1.665, s * q[1]], [e * q[0], up(q[1]), s * q[1]], [e * p[0], up(p[1]), s * p[1]]], w.n);
      }
    }
  }
  for (const e of [-1, 1]) {
    const zs = [-1.157, -0.85, -0.45, 0, 0.45, 0.85, 1.157];
    face(m, "green", [[e * FRONT, 1.665, -1.157], [e * FRONT, 1.665, 1.157], ...[...zs].reverse().map((z): Vec3 => [e * FRONT, up(z), z])], [e, 0, 0]);
  }
}

function machineRoom(m: MeshBuilder, s: number, l: Livery): void {
  const w = sideWall(s, W);
  for (const [i, u] of SIDE_WINDOWS.entries()) m.scope(`window ${i + 1}`, () => pane(m, w, u, WINDOW_Y));
  for (const [i, u] of LOUVRES.entries()) {
    m.scope(`upper louvre ${i + 1}`, () => louvre(m, w, u, UPPER_Y));
    if ((LOWER_LOUVRES as readonly number[]).includes(i)) m.scope(`lower louvre ${i + 1}`, () => louvre(m, w, u, LOWER_Y));
  }
  // the removable panels' joints and the gutter over them
  m.scope("joints", () => {
    for (const x of [-0.545, 1.583]) mark(m, "greenDark", w, x - 0.008, FOOT + 0.016, x + 0.008, 3.46);
    mark(m, "greenDark", w, -ROOM + 0.01, FOOT + 0.002, ROOM - 0.01, FOOT + 0.015);
  });
  m.scope("number plate", () => {
    panel(m, "plate", w, rect(-0.41, 1.93, 0.27, 2.13), -0.004, 0.02);
    words(m, w, l.number, -0.07, 2.03, 0.13, 0.024);
    mark(m, "plate", w, -0.35, 2.23, 0.25, 2.33, 0.012);
  });
  m.scope("builders' plates", () => {
    mark(m, "plate", w, 3.2, 2.09, 3.48, 2.31, 0.012);
    words(m, w, "AEG", 3.34, 2.22, 0.095, 0.019);
    mark(m, "plate", w, 3.2, 1.84, 3.48, 2.05, 0.012);
    mark(m, "plate", w, -3.5, 1.84, -3.26, 2.0, 0.012);
  });
  m.scope("valve", () => m.sweep("red", "z", ngon(8, 0.055, 0, 2.6, 1.5), side(s, W - 0.01, W + 0.02)[0], ngon(8, 0.055, 0, 2.6, 1.5), side(s, W - 0.01, W + 0.02)[1]));
}

function cab(m: MeshBuilder, e: number): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const w = planWall(e, s, CAB_PLAN[0]!, CAB_PLAN[1]!), u = (x: number): number => x - ROOM;
      m.scope("door", () => {
        mark(m, "greenDark", w, u(DOOR[0]), 1.76, u(DOOR[1]), 3.5);
        panel(m, "green", w, rect(u(DOOR[0]) + 0.015, 1.775, u(DOOR[1]) - 0.015, 3.485), 0, 0.016);
      });
      m.scope("door window", () => {
        const x: Span = [u(DOOR_GLASS.x[0]), u(DOOR_GLASS.x[1])];
        panel(m, "sash", w, rect(x[0], DOOR_GLASS.y[0], x[1], DOOR_GLASS.y[1]), 0.01, 0.024);
        m.scope("glass", () => panel(m, "glass", w, rect(x[0] + 0.03, DOOR_GLASS.y[0] + 0.03, x[1] - 0.03, DOOR_GLASS.y[1] - 0.03), 0.015, 0.029));
      });
      panel(m, "sash", w, rect(u(4.2), 2.42, u(4.31), 2.45), 0.01, 0.035);
      m.scope("handrails", () => {
        for (const x of [3.68, 4.47]) {
          const z = s * 1.515;
          m.rod("rail", [e * x, 1.66, s * 1.525], [e * x, 2.95, z], 0.018, 4);
          m.rod("rail", [e * x, 2.95, z], [e * x, 2.99, s * 1.41], 0.018, 4);
        }
      });
      m.scope("steps", () => {
        for (const x of [3.71, 4.33]) box(m, "girder", e, x, x + 0.025, 0.45, 1.29, ...side(s, 1.41, 1.52));
        for (const y of [0.45, 0.8, 1.13]) box(m, "gearLight", e, 3.735, 4.33, y, y + 0.03, ...side(s, 1.3, 1.515));
      });
      m.scope("end number", () => words(m, planWall(e, s, CAB_PLAN[1]!, CAB_PLAN[2]!), e > 0 ? "2" : "1", 0.23, 3.17, 0.24, 0.006));
    });
  const w = endWall(e, FRONT);
  for (const [i, u] of SCREENS.entries())
    m.scope(`front window ${i + 1}`, () => {
      pane(m, w, u, SCREEN_Y);
      if (i !== 1) m.scope("wiper", () => m.rod("hose", w.at(u[0] + 0.12, 3.02, 0.035), w.at(u[1] - 0.06, 3.38, 0.035), 0.012, 4));
    });
  m.scope("visor brackets", () => {
    for (const z of [-0.99, -0.38, 0.38, 0.99]) {
      const y = visorY(5.25, z) - 0.05;
      m.slab("greenDark", [[e * (FRONT - 0.01), 3.56, z + 0.012], [e * (FRONT - 0.01), y, z + 0.012], [e * 5.85, visorY(5.85, z) - 0.05, z + 0.012]], [0, 0, -0.024]);
    }
  });
}

/** The roof's surface past the cab front: the visor falls a little to its tip and flattens. */
function visorY(x: number, z: number): number {
  const t = Math.max(0, Math.min(1, (x - 5.2) / (VISOR - 5.2)));
  return roofY(z) * (1 - t) + (3.86 - 0.09 * (z / 1.06) ** 2) * t;
}

/** The arch from edge to edge, station by station, with its lip and the soffit out to the edge. */
function roof(m: MeshBuilder): void {
  const T = [-1, -0.92, -0.78, -0.55, -0.28, 0, 0.28, 0.55, 0.78, 0.92, 1];
  const skin = (mat: string, a: (t: number) => Vec3, b: (t: number) => Vec3, n: Vec3): void => {
    for (let i = 1; i < T.length; i++) face(m, mat, [a(T[i - 1]!), b(T[i - 1]!), b(T[i]!), a(T[i]!)], n);
  };
  const main = (x: number, dy = 0) => (t: number): Vec3 => [x, roofY(t * EAVE) + dy, t * EAVE];
  m.scope("machine room", () => {
    skin("roof", main(-3.66), main(3.66), [0, 1, 0]);
    for (const e of [-1, 1]) skin("roof", main(e * 3.66), main(e * 3.66, -0.05), [e, 0, 0]);
    for (const s of [-1, 1]) {
      face(m, "roof", [[-3.66, 3.49, s * EAVE], [3.66, 3.49, s * EAVE], [3.66, 3.44, s * EAVE], [-3.66, 3.44, s * EAVE]], [0, 0, s]);
      face(m, "greenDark", [[-3.66, 3.44, s * EAVE], [3.66, 3.44, s * EAVE], [3.66, 3.44, s * (W - 0.02)], [-3.66, 3.44, s * (W - 0.02)]], [0, -1, 0]);
    }
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front visor" : "rear visor", () => {
      const at = (i: number, dy: number) => (t: number): Vec3 => {
        const p = ROOF_PLAN[i]!;
        return [e * p[0], visorY(p[0], t * p[1]) - 0.008 - dy, t * p[1]];
      };
      for (let i = 1; i < ROOF_PLAN.length; i++) {
        skin("roof", at(i - 1, 0), at(i, 0), [0, 1, 0]);
        skin("greenDark", at(i - 1, 0.045), at(i, 0.045), [0, -1, 0]);
        for (const s of [-1, 1]) face(m, "roof", [at(i - 1, 0)(s), at(i, 0)(s), at(i, 0.045)(s), at(i - 1, 0.045)(s)], [0, 0, s]);
      }
      const k = ROOF_PLAN.length - 1;
      skin("roof", at(k, 0), at(k, 0.045), [e, 0, 0]);
    });
}

// --- the roof's equipment ----------------------------------------------------------------

/** The ventilator: x span, half widths at foot and top, heights; its louvres along x, front end first. */
export const VENT = { x: [-1.58, 2.66], w: [0.965, 0.6], y: [3.76, 4.44] } as const;
const VENT_LOUVRES: readonly Span[] = [[1.62, 2.36], [0.8, 1.54], [-0.02, 0.72], [-1.5, -0.84]];
export const PANTO_X = 4.62;

function ventilator(m: MeshBuilder): void {
  const [x0, x1] = VENT.x, [w0, w1] = VENT.w, [y0, y1] = VENT.y;
  const ring = (x: number, w: number): Ring => [[x1 - x, w], [x1 - x, -w], [x0 + x, -w], [x0 + x, w]];
  m.scope("casing", () => m.loft("vent", ring(0, w0), y0, ring(0.1, w1), y1));
  const len = Math.hypot(y1 - y0, w0 - w1), ny = (w0 - w1) / len, nz = (y1 - y0) / len;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right louvres" : "left louvres", () => {
      const w: Wall = { at: (u, v, d) => [u, y0 + (v / len) * (y1 - y0) + d * ny, s * (w0 - (v / len) * (w0 - w1) + d * nz)], n: [0, ny, s * nz], flip: s < 0 };
      for (const u of VENT_LOUVRES) {
        panel(m, "louvre", w, rect(u[0], 0.17, u[1], len - 0.05), -0.004, 0.008);
        const pts: Vec3[] = [];
        for (let k = 0; k < 8; k++) {
          const v = 0.19 + k * 0.061;
          const a = w.at(u[0] + 0.01, v, 0.028), b = w.at(u[1] - 0.01, v, 0.028), c1 = w.at(u[1] - 0.01, v + 0.04, 0.0095), d = w.at(u[0] + 0.01, v + 0.04, 0.0095);
          pts.push(a, b, c1, a, c1, d);
        }
        m.facets("vent", pts, w.n);
      }
    });
  m.scope("clamps", () => { for (const s of [-1, 1]) for (const x of [-1.2, 0.05, 1.3, 2.4]) block(m, "roof", x - 0.03, x + 0.03, y1 - 0.03, y1 + 0.05, s * w1 - 0.04, s * w1 + 0.04); });
}

/** A ribbed insulator lying across the roof from z0 to z1. */
function crossInsulator(m: MeshBuilder, x: number, y: number, z0: number, z1: number): void {
  const [a, b] = z0 < z1 ? [z0, z1] : [z1, z0];
  m.sweep("rib", "z", ngon(6, 0.055, 0, x, y), a, ngon(6, 0.055, 0, x, y), b, false);
  for (let k = 0; k < 3; k++) {
    const z = a + ((k + 0.5) / 3) * (b - a);
    m.sweep("rib", "z", ngon(6, 0.095, 0, x, y), z - 0.025, ngon(6, 0.095, 0, x, y), z + 0.025);
  }
}

function roofEquipment(m: MeshBuilder): void {
  m.scope("ventilator", () => ventilator(m));
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        const base = 4.13;
        m.scope("mounting", () => {
          for (const d of [-0.72, 0.72])
            for (const s of [-1, 1]) {
              const x = e * PANTO_X + d;
              crossInsulator(m, x, base - 0.03, s * 0.47, s * 0.83);
              block(m, "roof", x - 0.03, x + 0.03, visorY(Math.abs(x), 0.86) - 0.03, base + 0.03, ...side(s, 0.82, 0.88));
            }
        });
        diamond(m, { xc: e * PANTO_X, roofY: 3.9, baseY: base, raised: e < 0, posts: false, arm: 1.42 });
      });
  });
  m.scope("breaker", () => {
    const q = ngon(8, 0.1, 0, 0, 4.24);
    m.sweep("pantograph", "x", q, -2.9, q, -1.85);
    for (const x of [-2.75, -2.05]) {
      m.prism("rib", ngon(6, 0.08, 0, x, 0), 3.9, 4.16);
      for (const y of [3.97, 4.05]) m.prism("rib", ngon(8, 0.14, 0, x, 0), y, y + 0.025);
    }
    m.rod("gearLight", [-2.88, 4.24, 0], [-3.95, 4.12, 0], 0.018, 4);
  });
  m.scope("roof rails", () => {
    for (const s of [-1, 1]) {
      m.rod("roof", [-3.5, 3.9, s * 1.12], [3.5, 3.9, s * 1.12], 0.022, 5);
      for (const x of [-3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.3]) block(m, "roof", x - 0.02, x + 0.02, 3.7, 3.9, ...side(s, 1.1, 1.14));
    }
  });
}

// --- the hoods -------------------------------------------------------------------------

/** The hood's plan at a section's inset: |x| and |z| from the back's side corner round the front. */
function hoodPlan(inset: number): Pt[] {
  const w = HOOD_W - inset, f = HOOD.front - inset, r = 0.2;
  const half: Pt[] = [[HOOD.back, w], [f - r, w], [f - r * 0.5, w - r * 0.134], [f - r * 0.134, w - r * 0.5], [f, w - r]];
  return [...half, ...[...half].reverse().map(([x, z]): Pt => [x, -z])];
}

function hood(m: MeshBuilder, e: number, l: Livery): void {
  m.scope("shell", () => {
    for (let i = 1; i < SHOULDER.length; i++) {
      const [ya, ia] = SHOULDER[i - 1]!, [yb, ib] = SHOULDER[i]!;
      const a = hoodPlan(ia), b = hoodPlan(ib);
      for (let k = 1; k < a.length; k++) {
        const p = a[k - 1]!, q = a[k]!;
        const n: Vec3 = [e * (p[1] - q[1]), 0.3, q[0] - p[0]];
        face(m, "green", [[e * p[0], ya, p[1]], [e * q[0], ya, q[1]], [e * b[k]![0], yb, b[k]![1]], [e * b[k - 1]![0], yb, b[k - 1]![1]]], n);
      }
    }
    const last = SHOULDER[SHOULDER.length - 1]!, rim = hoodPlan(last[1]);
    for (let k = 1; k < rim.length; k++) {
      const long = k === 1 || k === rim.length - 1, a = rim[k - 1]!, b = rim[k]!;
      const [p, q] = k === 1 ? [b, a] : [a, b];
      const pts: Vec3[] = [[e * p[0], last[0], p[1]], [e * q[0], last[0], q[1]]];
      if (long) pts.push([e * HOOD.back, HOOD_CROWN, 0]);
      face(m, "green", [...pts, [e * 7.4, HOOD_CROWN, 0]], [0, 1, 0]);
    }
    const back: Vec3[] = [...SHOULDER.map(([y, i]): Vec3 => [e * HOOD.back, y, HOOD_W - i]), [e * HOOD.back, HOOD_CROWN, 0], ...[...SHOULDER].reverse().map(([y, i]): Vec3 => [e * HOOD.back, y, i - HOOD_W])];
    face(m, "greenDark", back, [-e, 0, 0]);
    face(m, "hole", [[e * HOOD.back, HOOD.foot, -HOOD_W], [e * 5.32, HOOD.foot, -HOOD_W], [e * 5.32, HOOD.foot, HOOD_W], [e * HOOD.back, HOOD.foot, HOOD_W]], [0, -1, 0]);
  });
  m.scope("collar", () => {
    // the fixed part by the cab, a sheet's thickness proud of the doors
    const o = 0.014, sec = [...SHOULDER.map(([y, i]): Pt => [y, HOOD_W - i + o]), [HOOD_CROWN + o, 0] as Pt];
    for (const s of [-1, 1]) {
      for (let i = 1; i < sec.length; i++) {
        const a = sec[i - 1]!, b = sec[i]!, lift = i > 1 ? o : 0, lb = i < sec.length - 1 && i > 0 ? o : 0;
        const ya = i === 1 ? a[0] : a[0] + lift * 0.6, yb = i === sec.length - 1 ? b[0] : b[0] + lb * 0.6;
        face(m, "green", [[e * (HOOD.back - 0.01), ya, s * a[1]], [e * HOOD.collar, ya, s * a[1]], [e * HOOD.collar, yb, s * b[1]], [e * (HOOD.back - 0.01), yb, s * b[1]]], [0, i > 1 ? 1 : 0, s]);
        face(m, "greenDark", [[e * HOOD.collar, ya, s * a[1]], [e * HOOD.collar, yb, s * b[1]], [e * HOOD.collar, yb - 0.03, s * (b[1] - 0.03)], [e * HOOD.collar, ya - (i === 1 ? 0 : 0.03), s * (a[1] - 0.03)]], [e, 0, 0]);
        face(m, "greenDark", [[e * (HOOD.back - 0.01), ya, s * a[1]], [e * (HOOD.back - 0.01), yb, s * b[1]], [e * (HOOD.back - 0.01), yb - 0.04, s * (b[1] - 0.04)], [e * (HOOD.back - 0.01), ya - (i === 1 ? 0 : 0.04), s * (a[1] - 0.04)]], [-e, 0, 0]);
      }
    }
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right doors" : "left doors", () => {
      const w = sideWall(s, HOOD_W);
      for (const [i, u] of HOOD_LOUVRES.entries()) {
        const x: Span = e > 0 ? u : [-u[1], -u[0]];
        m.scope(`louvre ${i + 1}`, () => louvre(m, w, x, HOOD_LOUVRE_Y));
        for (const y of [1.6, 2.25]) mark(m, "gearLight", w, x[1] + 0.03, y, x[1] + 0.1, y + 0.03, 0.012);
      }
      m.scope("seam", () => mark(m, "greenDark", w, e > 0 ? HOOD.collar : -8.1, HOOD.seam - 0.012, e > 0 ? 8.1 : -HOOD.collar, HOOD.seam + 0.004));
      m.scope("hatch", () => mark(m, "red", w, e > 0 ? 5.5 : -5.62, 2.16, e > 0 ? 5.62 : -5.5, 2.29));
      m.scope("collar slot", () => panel(m, "hole", sideWall(s, HOOD_W + 0.014), roundRect(e > 0 ? 5.13 : -5.2, e > 0 ? 5.2 : -5.13, 2.33, 2.5, 0.03, 2), -0.002, 0.004));
    });
  m.scope("front", () => {
    const w = endWall(e, HOOD.front);
    if (e < 0)
      m.scope("front door", () => {
        // end 1 has no louvres on its front, but one plain hinged door (194 051, E 94 080)
        const [u0, u1, y0, y1] = [0.16, 0.62, 1.76, 2.42];
        for (const y of [y0, y1]) mark(m, "greenDark", w, u0, y - 0.007, u1, y + 0.007);
        for (const u of [u0, u1]) mark(m, "greenDark", w, u - 0.007, y0 + 0.007, u + 0.007, y1 - 0.007);
        for (const y of [1.88, 2.26]) mark(m, "gearLight", w, u0 - 0.05, y, u0 + 0.03, y + 0.04, 0.012);
      });
    else for (const [i, u] of FRONT_LOUVRES.entries()) {
      m.scope(`front louvre ${i + 1}`, () => louvre(m, w, u, FRONT_LOUVRE_Y));
      for (const y of [1.86, 2.33]) mark(m, "gearLight", w, u[0] - 0.1, y, u[0] - 0.03, y + 0.03, 0.012);
    }
    mark(m, "greenDark", w, -1.14, HOOD.seam - 0.012, 1.14, HOOD.seam + 0.004);
    m.scope("number plate", () => {
      panel(m, "plate", w, rect(NOSE_PLATE.u[0], NOSE_PLATE.y[0], NOSE_PLATE.u[1], NOSE_PLATE.y[1]), -0.004, 0.02);
      words(m, w, l.number, 0, 1.59, 0.14, 0.024);
    });
  });
  m.scope("plank", () => box(m, "girder", e, 5.3, 8.37, 1.32, HOOD.foot, -1.44, 1.44));
  m.scope("handrail", () => {
    const y = 2.845, z = 1.1;
    m.rod("rail", [e * 7.98, y, -z], [e * 7.98, y, z], 0.018, 4);
    for (const s of [-1, 1]) {
      m.rod("rail", [e * 7.98, y, s * z], [e * 5.24, y, s * z], 0.018, 4);
      for (const x of [7.98, 7.1, 6.2, 5.4]) m.rod("rail", [e * x, 2.74, s * z], [e * x, y, s * z], 0.015, 4);
    }
    for (const x of [-0.45, 0.45]) m.rod("rail", [e * 7.98, 2.74, x], [e * 7.98, y, x], 0.015, 4);
  });
}

/** The DRG E 94 in a livery. */
export function drgE94(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...KIT_PALETTE, ...l.palette });
  m.scope("body", () => {
    m.scope("girder", () => girder(m));
    m.scope("walls", () => walls(m));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => machineRoom(m, s, l));
    for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cab(m, e));
    m.scope("roof", () => roof(m));
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front hood" : "rear hood", () => {
        hood(m, e, l);
        for (const s of [-1, 1]) m.scope(s > 0 ? "right under" : "left under", () => underHood(m, e, s));
      });
    for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => bufferEnd(m, e));
    m.scope("equipment", () => {
      for (const e of [-1, 1])
        for (const s of [-1, 1]) {
          const q = ngon(8, 0.15, 0, e * 1.16, s * 1.12);
          m.prism("tank", q, 0.72, 1.06);
          m.cap("tank", q, 0.72, false);
        }
      block(m, "gear", -0.92, -0.6, 0.62, 0.98, 1.0, 1.22);
      block(m, "gear", 0.6, 0.92, 0.62, 0.98, -1.22, -1.0);
      // the beam across the middle under the girder, over the bogies' coupling
      block(m, "gearDark", -0.32, 0.32, 0.68, 1.06, -1.42, 1.42);
    });
  });
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => e94Bogie(m, e)); });
  m.scope("roof equipment", () => roofEquipment(m));
  return m;
}

// --- low level of detail ------------------------------------------------------------

/** The distant model: the body over its fish-belly girder, both hoods with their louvres, the visors, the bogies and the ventilator. */
export function drgE94Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...KIT_PALETTE, ...LOD_PALETTE, ...l.palette });
  m.scope("body", () => {
    for (const s of [-1, 1]) {
      lodPolygon(m, "green", [[-FRONT, FOOT, s * W], [FRONT, FOOT, s * W], [FRONT, 3.5, s * W], [-FRONT, 3.5, s * W]], [0, 0, s]);
      lodPolygon(m, "girder", [[-GIRDER, 1.28, s * W], [-2.4, 1.28, s * W], [-0.6, 1.03, s * W], [0.6, 1.03, s * W], [2.4, 1.28, s * W], [GIRDER, 1.28, s * W], [GIRDER, FOOT, s * W], [-GIRDER, FOOT, s * W]], [0, 0, s]);
const band = (x0: number, x1: number, [y0, y1]: Span): void => lodPolygon(m, "farLouvre", [[x0, y0, s * (W + 0.02)], [x1, y0, s * (W + 0.02)], [x1, y1, s * (W + 0.02)], [x0, y1, s * (W + 0.02)]], [0, 0, s]);
      band(-2.51, 2.52, UPPER_Y);
      band(0.655, 2.52, LOWER_Y);
      band(-2.51, -1.755, LOWER_Y);
      lodPolygon(m, "roof", [[-VISOR, 3.75, s * 1.06], [-ROOM, 3.5, s * W], [ROOM, 3.5, s * W], [VISOR, 3.75, s * 1.06], [VISOR, 3.88, 0], [-VISOR, 3.88, 0]], [0, 1, s * 0.3]);
    }
    for (const e of [-1, 1]) {
      lodPolygon(m, "green", [[e * FRONT, FOOT, -W], [e * FRONT, FOOT, W], [e * FRONT, 3.5, W], [e * FRONT, 3.88, 0], [e * FRONT, 3.5, -W]], [e, 0, 0]);
      lodPolygon(m, LOD_GLASS, [[e * (FRONT + 0.02), SCREEN_Y[0], -0.98], [e * (FRONT + 0.02), SCREEN_Y[0], 0.98], [e * (FRONT + 0.02), SCREEN_Y[1], 0.98], [e * (FRONT + 0.02), SCREEN_Y[1], -0.98]], [e, 0, 0]);
    }
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front hood" : "rear hood", () => {
      const f = HOOD.front, t = 2.72;
      lodSideBox(m, "green", e > 0 ? [[FRONT, HOOD.foot], [f, HOOD.foot], [f, t], [FRONT, t]] : [[-f, HOOD.foot], [-FRONT, HOOD.foot], [-FRONT, t], [-f, t]], -HOOD_W, HOOD_W, false);
      lodPolygon(m, "green", [[e * f, HOOD.foot, -HOOD_W], [e * f, HOOD.foot, HOOD_W], [e * f, t, HOOD_W], [e * f, t, -HOOD_W]], [e, 0, 0]);
      lodPolygon(m, "green", [[e * FRONT, t, -HOOD_W], [e * f, t, -HOOD_W], [e * f, t, HOOD_W], [e * FRONT, t, HOOD_W]], [0, 1, 0]);
      if (e > 0) for (const u of FRONT_LOUVRES) lodPolygon(m, "farLouvre", [[e * (f + 0.02), 1.76, -e * u[0]], [e * (f + 0.02), 1.76, -e * u[1]], [e * (f + 0.02), 2.49, -e * u[1]], [e * (f + 0.02), 2.49, -e * u[0]]], [e, 0, 0]);
      for (const s of [-1, 1]) lodPolygon(m, "farLouvre", [[e * 5.75, 1.5, s * (HOOD_W + 0.02)], [e * 8.02, 1.5, s * (HOOD_W + 0.02)], [e * 8.02, 2.38, s * (HOOD_W + 0.02)], [e * 5.75, 2.38, s * (HOOD_W + 0.02)]], [0, 0, s]);
    });
  m.scope("running gear", () => {
    for (const e of [-1, 1]) {
      const a = 1.3, b = BEAM, q: Pt[] = e > 0 ? [[a, 0.02], [b - 0.8, 0.02], [b, HOOD.foot], [a, 1.28]] : [[-b + 0.8, 0.02], [-a, 0.02], [-a, 1.28], [-b, HOOD.foot]];
      lodSideBox(m, "gear", q, -1.1, 1.1);
    }
  });
  m.scope("ventilator", () => {
    const [x0, x1] = VENT.x, [w0, w1] = VENT.w, y0 = 3.6, y1 = VENT.y[1];
    for (const s of [-1, 1]) lodPolygon(m, "vent", [[x0, y0, s * w0], [x1, y0, s * w0], [x1, y1, s * w1], [x0, y1, s * w1]], [0, 0.4, s]);
    lodPolygon(m, "vent", [[x0, y1, -w1], [x1, y1, -w1], [x1, y1, w1], [x0, y1, w1]], [0, 1, 0]);
  });
  return m;
}

/** The axles' |x| (for the tests). */
export const E94_AXLES = AXLES;
