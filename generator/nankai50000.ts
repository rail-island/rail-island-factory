// The Nankai 50000 series "rapi:t", the airport express of Nankai Electric Railway between Namba
// and Kansai International Airport (Tokyu Car, 1994, six six-car sets; designer Hiroyuki
// Wakabayashi, "Outdated Future"), on the series kit (shinkansen.ts) with its own cab face
// (seriesCab.ts). One design `proc-vehicle-nankai-50000`: the cab car (Kuha 50700, the default),
// an intermediate car (the motor cars carry two cross-arm pantographs each), or the full train
// (2 .. 6 cars, default 4).
//
// Published figures (assets/nankai-50000/SOURCES.md): end cars 21,750 mm, intermediate cars
// 20,500 mm long, 2,850 mm wide, 4,140 mm high; 1,500 V DC; 12 motors of 180 kW (2,160 kW) in three
// motor cars; 120 km/h; 219 t a set; one plug door a side on every car; nearly every window an
// ellipse.
//
// The nose (the user's point: it is very specific). The full-width body ends in two shells: the
// domed visor over the cab and the riveted lower bow. Between them a narrower cab pod stands
// forward of the body's side - the raked, two-pane windscreen wrapping round to a small oval cab
// side window, a horizontal ledge under it and under that two concave scoops either side of a
// flat vertical prow - and where the body steps out to its full width behind the pod, a
// forward-facing step carries the three lamps on each side (head, tail, head) with the
// "cannonball" trims running back from them along the side. A trim bar runs from the dome down
// over the centre pillar to the prow. Measured on the line-scan side view (56.8 px/m) and the
// Peach-livery front view (about 172 px/m). See docs/models/nankai-50000.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import type { Vec3 } from "./meshCore.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { sideAt, type SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";
import { diamond } from "./czElectricKit.ts";

/** Lengths over the couplers: the cab car and an intermediate car. */
export const RAPIT_END_LENGTH = 21.75;
export const RAPIT_MID_LENGTH = 20.5;
/** Where the cab face meets the body's own section, behind the tip. */
const JOIN = 3.4;
/** Body bottom, skirt top, belly, shoulder and crown; half width (2,850 mm). */
const [B, A, Y, S, C] = [0.78, 0.82, 0.95, 3.0, 3.85];
export const RAPIT_W = 1.425;

/** The oval windows: sill and head (1.88 .. 2.98 m), widths and pitch (1,030 mm regular, 1,200 mm Super Seat). */
export const RAPIT_WINDOW: readonly [number, number] = [1.88, 2.98];
const WIN_W = 0.78;
const WIN_W_SUPER = 0.86;
const PITCH = 1.035;
const PITCH_SUPER = 1.21;

// --- the cab face -----------------------------------------------------------------------------

/** Face heights: the skirt's bottom, the rivet seam, the bow's top, the ledge, the windscreen's foot and head, the visor's lip. */
const SKIRT = 0.23;
const SEAM = 1.06;
const BOW_TOP = 1.48;
const LEDGE = 2.43;
const SCREEN: readonly [number, number] = [2.46, 3.17];
const POD: readonly [number, number] = [1.55, 3.22];

/**
 * The centre line [y, d]: the skirt leaning a little back from its foot, the flat prow rising
 * and leaning back to the ledge 0.52 m behind the tip, the windscreen's foot set 0.1 m back on
 * the ledge and the panes raked about 35 degrees to the visor's lip, which overhangs them, then
 * the dome rolling back to the roof 3.4 m behind the tip (the line scan, car 50701 and 50501).
 */
export const RAPIT_PROFILE: Pt[] = [
  [SKIRT, 0.04], [0.35, 0], [0.75, 0], [SEAM, 0.05], [1.3, 0.1], [BOW_TOP, 0.15], [1.7, 0.22], [1.9, 0.3], [2.1, 0.38], [2.3, 0.46], [2.4, 0.5], [LEDGE, 0.52],
  [SCREEN[0], 0.62], [2.8, 0.86], [SCREEN[1], 1.1], [3.2, 1.04], [3.26, 1.06], [3.4, 1.22], [3.53, 1.5], [3.63, 1.8], [3.71, 2.18], [3.79, 2.7], [C, JOIN],
];

/** The step where the body comes out to its full width behind the pod, d behind the tip by height (leaning forward at its foot). */
export const RAPIT_STEP: Pt[] = [[1.29, 2.42], [1.55, 2.46], [1.94, 2.56], [2.4, 2.74], [2.85, 2.92], [POD[1], 3.06]];
/** How far the pod stands inside the body's side. */
const POD_IN = 0.21;
/**
 * The pod's inset by height where the slices hold it: round the windscreen (the visor above stands
 * at full width). Under the ledge the inset is the side channel's (rapitSide): behind the crescent
 * only, the bow's horn ahead of it at full width.
 */
const INSET: Pt[] = [[SKIRT, 0], [LEDGE - 0.01, 0], [SCREEN[0], POD_IN], [POD[1], POD_IN], [3.32, 0], [C, 0]];
/** The lamps on each step: head lamp, tail lamp, head lamp (the Peach front view). */
export const RAPIT_LAMPS: ReadonlyArray<readonly [number, string]> = [[2.86, "lampDark"], [2.41, "lampRed"], [1.95, "lampDark"]];

/** The prow's half width: 0.33 m at the skirt, narrowing to 0.2 m at the ledge. */
const prowHw = (y: number) => 0.33 - (0.13 * Math.min(1, Math.max(0, y - SKIRT))) / (LEDGE - SKIRT);
/** How far the face's relief is carried across: beyond this lateral distance it holds its value (the corners start past it at every height). */
const SAT = 0.95;
/** The scoops' greatest depth on the face and the side channel's depth into the pod's side. */
const SCOOP = 0.42;
const CHANNEL = 0.12;
/**
 * The crescent: the lower bow's top edge on the pod's side, [y, d] behind the tip - low along the
 * side (1.3 m at the step), rising steeply at the front corner to just under the ledge (the line scan).
 */
export const RAPIT_CRESCENT: Pt[] = [[1.29, 2.42], [1.42, 1.58], [1.64, 1.14], [2.0, 0.98], [2.34, 0.86]];
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** The scoop's lower edge on the face by lat: low beside the prow and in the middle, curving up toward the corner's horn. */
const scoopFoot = (l: number, pw: number) => BOW_TOP - 0.02 + 0.75 * Math.max(0, (l - pw) / (SAT - pw)) ** 4;

/**
 * The relief across the face, added to the centre line's depth: the bow's and the scoops' side
 * facets leaning back from the prow's edges, the scoops' concave dishes deepest just under the
 * ledge, their lower edge curving up to the bow's horn at the corner, the windscreen bowed and
 * the visor rounded.
 */
export function rapitRelief(lat: number, y: number): number {
  const l = Math.min(Math.abs(lat), SAT);
  if (y < LEDGE) {
    const pw = prowHw(y);
    const facet = 0.24 * Math.max(0, l - pw);
    if (l <= pw) return facet;
    const foot = scoopFoot(l, pw);
    const t = (y - foot) / (LEDGE - 0.02 - foot);
    const scoop = t <= 0 || t >= 1 ? 0 : SCOOP * Math.sin(Math.PI * t ** 2.2) * Math.sin(Math.PI * Math.min(1, (l - pw) / (SAT - pw)) ** 0.8);
    return facet + scoop;
  }
  return 0.1 * (l / SAT) ** 2;
}

/**
 * The pod's side under the ledge: behind the crescent drawn POD_IN in from the body's side and
 * hollowed into the channel (deepest just under the ledge), the scoop carried round the corner
 * along the pod to the step; ahead of the crescent the bow's horn at the body's full width. Only
 * the corner's outer part moves (cabNose `relat`): `r` the corner's radius there.
 */
export function rapitSide(lat: number, y: number, d: number, hw: number, r: number): number {
  if (y >= LEDGE || y <= RAPIT_CRESCENT[0]![0]) return 0;
  const behind = smooth((d - edgeAt(RAPIT_CRESCENT, y)) / 0.5);
  if (behind <= 0) return 0;
  const yc = Math.min(edgeAtY(d), LEDGE - 0.05);
  const t = (y - yc) / (LEDGE - 0.02 - yc);
  const v = t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t ** 1.6);
  const across = smooth((lat - (hw - r)) / (0.7 * r));
  return (POD_IN + CHANNEL * v) * behind * across;
}
/** The crescent's height at d behind the tip (its d falls as y rises). */
function edgeAtY(d: number): number {
  const c = RAPIT_CRESCENT;
  if (d >= c[0]![1]) return c[0]![0];
  for (let i = 1; i < c.length; i++) {
    const [ya, da] = c[i - 1]!, [yb, db] = c[i]!;
    if (d >= db) return ya + ((d - da) / (db - da)) * (yb - ya);
  }
  return LEDGE;
}

const ROWS = [...new Set([...RAPIT_PROFILE.map(([y]) => y), ...INSET.map(([y]) => y), ...RAPIT_CRESCENT.map(([y]) => y), 1.36, 1.52, 1.6, 1.75, 1.85, 1.95, 2.05, 2.15, 2.25, 2.38, 2.6, 3.0].map((y) => Math.round(y * 1000) / 1000))].filter((y) => ![1.3, 2.42].includes(y)).sort((a, b) => a - b);

/** The plan's corner radius by height: the bow's faceted corners, the pod's tight ones, the dome's broad round. */
const CORNER: Pt[] = [[SKIRT, 0.3], [1.29, 0.32], [LEDGE - 0.01, 0.34], [SCREEN[0], 0.2], [POD[1], 0.2], [3.32, 0.5], [3.5, 0.8], [3.66, 1.05], [C, 1.3]];
/**
 * The corner's depth back along the car: within the pod it sweeps back to the step, so the cab's
 * side runs along the pod and the step faces forward; the bow's and the dome's corners round off.
 */
const CORNER_DEPTH: Pt[] = ROWS.map((y): Pt => {
  const dF = edgeAt(RAPIT_PROFILE, y) + rapitRelief(SAT, y);
  if (y >= RAPIT_STEP[0]![0] - 1e-6 && y <= POD[1] + 1e-6) return [y, Math.max(0.2, edgeAt(RAPIT_STEP, y) - dF)];
  const own = y < POD[0] ? 0.4 : edgeAt([[3.22, 1.0], [3.32, 0.9], [3.5, 1.1], [3.66, 0.9], [C, 0.05]], y);
  return [y, Math.max(0.05, Math.min(JOIN - dF - 0.02, own))];
});

const rect = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];

export const RAPIT_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 0.3, first: 19.7, roofFrom: 9, reach: 0.1, cols: [10, 16, 1, 1], tolerance: 0.02, wrap: true,
  // the bow's skirt reaches down past the body's foot; the leading bogie (4.7 m behind the tip) shows behind it
  wheelCut: { d: 3.0, y: B },
  profile: RAPIT_PROFILE, corner: CORNER, cornerDepth: CORNER_DEPTH, planInset: INSET, rows: ROWS,
  reshape: (lat, y, d) => d + rapitRelief(lat, y),
  relat: (lat, y, d, hw) => lat - rapitSide(lat, y, d, hw, Math.min(edgeAt(CORNER, y), hw * 0.98)),
  bands: () => [[0, 9, "blue"]],
  lodBands: [[0, 9, "blue"]],
  paint: [
    // the windscreen wrapping round the pod's corners back to the pillar before the cab side window
    { mat: "screen", front: [[SCREEN[0], -9], [SCREEN[1], -9]], back: [[SCREEN[0], 2.28], [3.0, 2.3], [SCREEN[1], 2.12]], top: SCREEN[1] },
    // the small oval cab side window on the pod, ahead of the step
    { mat: "screen", front: [[2.5, 2.5], [2.58, 2.42], [3.06, 2.42], [3.14, 2.5]], back: [[2.5, 2.62], [2.58, 2.7], [3.06, 2.7], [3.14, 2.62]], top: 3.14 },
  ],
  fields: [
    // the centre pillar between the two panes (the trim bar stands in front of it)
    { mat: "pillar", pts: rect(-0.04, 0.04, SCREEN[0], SCREEN[1]) },
  ],
  panes: [],
  lodGlass: { hw: 1.0, y: [SCREEN[0], SCREEN[1]] },
  // the wipers parked low on each pane
  wipers: [[[0.55, 2.52], [0.15, 2.64]], [[-0.55, 2.52], [-0.95, 2.64]]],
};

// --- the livery -------------------------------------------------------------------------------

/** Rapi:t blue, the metallic navy with mica, sampled in diffuse light on the line scan. */
const RAPIT_BLUE = "#26306e";
const RAPIT_LIVERY: ShinkansenLivery = {
  title: "rapi:t", number: "50701",
  palette: {
    blue: { ...c(RAPIT_BLUE, 0.28), metallic: 0.45 },
    screen: { color: "#1b2430", metallic: 0.3, roughness: 0.06, glass: true },
    glass: { color: "#3a4452", metallic: 0.3, roughness: 0.08, glass: true },
    pillar: c("#151a2c", 0.4), trim: { ...c("#c9ced6", 0.25), metallic: 0.7 },
    bezel: { ...c("#cfd3d8", 0.2), metallic: 0.8 }, lampDark: c("#16181c", 0.15), lampRed: c("#a3191c", 0.25),
    rivet: { ...c("#20295e", 0.3), metallic: 0.5 }, groove: c("#0e1230", 0.5), vent: c("#141826", 0.6),
    rubber: c("#121418", 0.7),
  },
  bands: [[0, 9, "blue"]],
  roof: "blue", skirt: "blue",
};

// --- the side and roof fittings ---------------------------------------------------------------

/** An ellipse in (d, y): centre, half axes. */
const ellipse = (dc: number, yc: number, ad: number, ay: number, n = 20): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => [dc + ad * Math.cos((2 * Math.PI * i) / n), yc + ay * Math.sin((2 * Math.PI * i) / n)]);

/** An oval on the side s: its rubber frame and the glass inside it. */
function ovalWindow(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, dc: number, w: number, y: readonly [number, number]): void {
  const [yc, ay, ad] = [(y[0] + y[1]) / 2, (y[1] - y[0]) / 2, w / 2];
  const at = (pts: Pt[], proud: number): Vec3[] => pts.map(([d, yy]): Vec3 => {
    const q = sideAt(b, dc, yy, s);
    return [X(d) + 0, yy, q.z + q.n[2] * proud];
  });
  const n = sideAt(b, dc, yc, s).n;
  m.scope("frame", () => m.slab("rubber", at(ellipse(dc, yc, ad, ay, 18), 0.008), [-n[0] * 0.03, -n[1] * 0.03, -n[2] * 0.03]));
  // the pane: its face alone, a fan over the frame
  const g = at(ellipse(dc, yc, ad - 0.035, ay - 0.035, 18), 0.013);
  m.scope("glass", () => m.facets("glass", g.slice(1, -1).flatMap((p, i) => [g[0]!, p, g[i + 2]!]), n));
}

/** The window centres of a car side, d behind the body's +X end. */
function windowCentres(first: number, count: number, pitch: number, dir = 1): number[] {
  return Array.from({ length: count }, (_, i) => first + dir * i * pitch);
}

/** The cab car's oval windows: eleven regular (Kuha 50700) or eight Super Seat ones (Kuha 50500), d behind the body's front. */
const END_WINDOWS = windowCentres(7.06 - JOIN, 11, PITCH);
const END_WINDOWS_SUPER = windowCentres(7.32 - JOIN, 8, PITCH_SUPER);
/** The crew door behind the cab, d behind the tip, and its oval window. */
const CREW_DOOR: readonly [number, number] = [5.33, 5.92];

/** The second pantograph of a motor car, set by the kit's pantograph fittings for the car fittings that follow. */
let pantographAt: number | null = null;

/** A forward-facing disc at x, centred at (y, z): a lamp's bezel and lens. */
function lamp(m: MeshBuilder, x: number, fx: number, y: number, z: number, lens: string): void {
  const disc = (r: number, dx: number, n = 10): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => [x + fx * dx, y + r * Math.sin((2 * Math.PI * i) / n), z + r * Math.cos((2 * Math.PI * i) / n)]);
  // the round housing standing proud of the step, its chrome bezel and the lens
  m.scope("housing", () => m.slab("blue", disc(0.1, 0.07), [-fx * 0.12, 0, 0]));
  m.scope("bezel", () => m.slab("bezel", disc(0.092, 0.085), [-fx * 0.02, 0, 0]));
  m.scope("lens", () => m.facets(lens, (() => { const g = disc(0.07, 0.09); return g.slice(1, -1).flatMap((p, i) => [g[0]!, p, g[i + 2]!]); })(), [fx, 0, 0]));
}

/** The cab end's fittings: the lamps on the steps, their cannonball trims, the trim bar and the rivets. */
function cabFittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number): void {
  // d behind the tip to model x; +X ahead of the cab
  const xt = (d: number) => X(d - JOIN);
  const fx = Math.sign(X(0) - X(1));
  const zIn = RAPIT_W - POD_IN, zSide = (y: number) => sideAt(b, 0, y, 1).z;
  m.scope("lamps", () => RAPIT_LAMPS.forEach(([y, lens], i) => {
    const d = edgeAt(RAPIT_STEP, y);
    for (const s of [1, -1]) m.scope(`lamp ${i + 1}${s > 0 ? "R" : "L"}`, () => lamp(m, xt(d), fx, y, s * (zIn + zSide(y)) / 2, lens));
  }));
  // the cannonball trims: a raised spike on the side behind each lamp, tapering back
  m.scope("trims", () => RAPIT_LAMPS.forEach(([y], i) => {
    const d0 = edgeAt(RAPIT_STEP, y) + 0.04;
    for (const s of [1, -1]) {
      const z = s * zSide(y);
      m.scope(`trim ${i + 1}${s > 0 ? "R" : "L"}`, () => {
        // a pointed fin, its root at the lamp's housing, and its shadow line under it
        m.slab("blue", [[xt(d0), y - 0.06, z - s * 0.01], [xt(d0 + 1.0), y + 0.005, z - s * 0.01], [xt(d0), y + 0.06, z - s * 0.01]], [0, 0, s * 0.06]);
        m.facets("groove", [[xt(d0), y - 0.1, z + s * 0.004], [xt(d0 + 0.85), y - 0.02, z + s * 0.004], [xt(d0), y - 0.062, z + s * 0.004]], [0, 0, s]);
      });
    }
  }));
  // the trim bar from the dome down over the centre pillar to the prow, standing off the face
  m.scope("trim bar", () => {
    const ys = [1.95, 2.2, LEDGE, SCREEN[0], 2.8, SCREEN[1], 3.26, 3.4, 3.52, 3.62, 3.7, 3.76];
    const pts = ys.map((y): [number, number] => [edgeAt(RAPIT_PROFILE, y) - (y > 3.18 ? 0.025 : 0.05), y]);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [[d0, y0], [d1, y1]] = [pts[i]!, pts[i + 1]!];
      const len = Math.hypot(d1 - d0, y1 - y0), [nd, ny] = [-(y1 - y0) / len * 0.022, (d1 - d0) / len * 0.022];
      m.scope(`piece ${i + 1}`, () => m.slab("trim", [[xt(d0 - nd), y0 - ny, -0.025], [xt(d1 - nd), y1 - ny, -0.025], [xt(d1 + nd), y1 + ny, -0.025], [xt(d0 + nd), y0 + ny, -0.025]], [0, 0, 0.05]));
    }
  });
  // the decorative nuts along the bow's seam: across the front and back along both sides
  m.scope("rivets", () => {
    const nut = (p: Vec3, n: Vec3) => {
      const t: Vec3 = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const u: Vec3 = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
      const r = 0.022;
      const ring = Array.from({ length: 4 }, (_, i): Vec3 => {
        const a = (2 * Math.PI * i) / 4 + Math.PI / 4;
        return [p[0] + r * (Math.cos(a) * u[0] + Math.sin(a) * t[0]), p[1] + r * (Math.cos(a) * u[1] + Math.sin(a) * t[1]), p[2] + r * (Math.cos(a) * u[2] + Math.sin(a) * t[2])];
      });
      m.slab("rivet", ring.map((q): Vec3 => [q[0] + n[0] * 0.02, q[1] + n[1] * 0.02, q[2] + n[2] * 0.02]), [-n[0] * 0.03, -n[1] * 0.03, -n[2] * 0.03]);
    };
    const y = SEAM + 0.03;
    for (let l = -0.9; l <= 0.9 + 1e-9; l += 0.225) {
      const d = edgeAt(RAPIT_PROFILE, y) + rapitRelief(l, y);
      nut([xt(d), y, l], [fx, 0, 0]);
    }
    for (const s of [1, -1]) for (let d = 1.0; d <= 4.0 + 1e-9; d += 0.375) nut([xt(d), y, s * (zSide(y) - 0.0)], [0, 0, s]);
  });
}

/** A car's oval windows, its crew door (the cab car's), roof covers, second pantograph and underfloor equipment. */
function rapitFittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }, middle?: { doorFront: boolean; superSeat: boolean }): void {
  const L = car.length;
  if (car.end) m.scope("cab", () => cabFittings(m, b, X));
  m.scope("oval windows", () => {
    const centres = car.end
      ? (car.rearEndCar ? END_WINDOWS_SUPER : END_WINDOWS)
      : middle?.superSeat
        ? (middle.doorFront ? windowCentres(3.35, 13, PITCH_SUPER) : windowCentres(L - 3.35, 13, PITCH_SUPER, -1))
        : (middle?.doorFront ?? true) ? windowCentres(3.0, 16, PITCH) : windowCentres(L - 3.0, 16, PITCH, -1);
    const w = car.rearEndCar || middle?.superSeat ? WIN_W_SUPER : WIN_W;
    for (const s of [1, -1]) centres.forEach((dc, i) => m.scope(`window ${i + 1}${s > 0 ? "R" : "L"}`, () => ovalWindow(m, b, X, s, dc, w, RAPIT_WINDOW)));
  });
  if (car.end) m.scope("crew door", () => {
    const [d0, d1] = [CREW_DOOR[0] - JOIN, CREW_DOOR[1] - JOIN];
    for (const s of [1, -1]) {
      for (const [a, e, y0, y1] of [[d0, d0 + 0.025, 1.12, 3.12], [d1 - 0.025, d1, 1.12, 3.12], [d0, d1, 3.1, 3.125], [d0, d1, 1.12, 1.145]] as const) {
        const q0 = sideAt(b, (a + e) / 2, y0, s), q1 = sideAt(b, (a + e) / 2, y1, s);
        m.scope(`seam ${s > 0 ? "R" : "L"}`, () => m.facets("groove", [[X(a), y0, q0.z + s * 0.004], [X(e), y0, q0.z + s * 0.004], [X(e), y1, q1.z + s * 0.004], [X(a), y0, q0.z + s * 0.004], [X(e), y1, q1.z + s * 0.004], [X(a), y1, q1.z + s * 0.004]], [0, 0, s]));
      }
      m.scope(`window ${s > 0 ? "R" : "L"}`, () => ovalWindow(m, b, X, s, (d0 + d1) / 2, 0.3, [2.05, 2.92]));
    }
  });
  // the roof covers: the flat-topped equipment fairing along the roof, broken round the pantographs, its louvres dark
  m.scope("roof covers", () => {
    const fx = Math.sign(X(0) - X(1));
    const from = car.end ? 4.6 - JOIN : 0.4, to = L - 0.4 - (car.end ? 0 : 0);
    const gaps: Array<[number, number]> = [];
    if (pantographAt !== null) {
      const dOf = (x: number) => (X(0) - x) * fx;
      const d1 = dOf(pantographAt), d2 = L - d1;
      for (const dp of [d1, d2]) gaps.push([dp - 2.0, dp + 2.0]);
    }
    gaps.sort((a, e) => a[0] - e[0]);
    const spans: Array<[number, number]> = [];
    let at = from;
    for (const [g0, g1] of gaps) { if (g0 > at + 0.5) spans.push([at, g0]); at = Math.max(at, g1); }
    if (to > at + 0.5) spans.push([at, to]);
    spans.forEach(([a, e], i) => m.scope(`cover ${i + 1}`, () => {
      const [x0, x1] = [Math.min(X(a), X(e)), Math.max(X(a), X(e))];
      block(m, "blue", x0, x1, C - 0.12, C + 0.17, -0.95, 0.95);
      // the louvres along both edges of the cover, every 4 m
      for (let d = a + 1.2; d + 1.0 < e; d += 4.0)
        for (const s of [1, -1]) block(m, "vent", Math.min(X(d), X(d + 0.9)), Math.max(X(d), X(d + 0.9)), C + 0.02, C + 0.13, s > 0 ? 0.95 : -0.955, s > 0 ? 0.955 : -0.95);
    }));
    // the end car's louvred slope at the cover's front (the cab's air intake)
    if (car.end) m.scope("cover slope", () => {
      const xa = X(from - 1.2), xb = X(from), z = 0.95;
      m.slab("blue", [[xa, C - 0.05, -z], [xb, C - 0.05, -z], [xb, C + 0.17, -z]], [0, 0, 2 * z]);
      for (let k = 0; k < 6; k++) {
        const t = 0.15 + k * 0.13, xx = xa + (xb - xa) * t;
        for (const s of [1, -1]) block(m, "vent", Math.min(xx, xx + fx * 0.04), Math.max(xx, xx + fx * 0.04), C - 0.03, C - 0.05 + 0.22 * t - 0.02, s > 0 ? z : -z - 0.006, s > 0 ? z + 0.006 : -z);
      }
    });
  });
  if (pantographAt !== null) {
    const x2 = X(0) + X(L) - pantographAt;
    m.scope("pantograph 2", () => {
      block(m, "blue", x2 - 1.6, x2 + 1.6, C - 0.06, C + 0.05, -0.85, 0.85);
      diamond(m, { xc: x2, roofY: C + 0.05, baseY: C + 0.35, raised: false });
    });
    pantographAt = null;
  }
  m.scope("underfloor", () => {
    const [t0, t1] = [Math.min(...car.trucks), Math.max(...car.trucks)];
    const boxes: Array<[number, number]> = [[t0 + 2.4, t0 + 4.6], [t0 + 5.0, t0 + 6.4], [t0 + 7.0, t1 - 4.6], [t1 - 4.0, t1 - 2.4]];
    for (const [a, e] of boxes) if (e > a + 0.3) block(m, "under", Math.min(X(a), X(e)), Math.max(X(a), X(e)), B - 0.55, B, -1.1, 1.1);
  });
}

// --- the cars -----------------------------------------------------------------------------------

/** The cab car: the passenger door at its inner end (the regular car 50701 and the Super Seat car 50501 alike). */
const END_LAYOUT: SeriesLayout = { doors: [[19.72 - JOIN, 20.72 - JOIN, 1]], windows: [] };
/** An intermediate car with its door at its +X end, or at its rear. */
const MID_FRONT: SeriesLayout = { doors: [[0.85, 1.85, -1]], windows: [] };
const MID_REAR: SeriesLayout = { doors: [[RAPIT_MID_LENGTH - 0.3 - 1.85, RAPIT_MID_LENGTH - 0.3 - 0.85, 1]], windows: [] };

export const NANKAI_50000: ShinkansenSeries = {
  endLength: RAPIT_END_LENGTH, midLength: RAPIT_MID_LENGTH, W: RAPIT_W, Y, S, C, lean: 0.97, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: RAPIT_FACE,
  // the oval windows are drawn by the fittings; plug doors, an oval window in the leaf
  windows: [RAPIT_WINDOW], windowW: WIN_W, pitch: PITCH, door: [1.15, 3.05, 1.9, 2.78], doorW: 1.0, doorGlassW: 0.32, doorGlassR: 0.16,
  layout: { end: END_LAYOUT, middle: MID_FRONT },
  // cars 2 .. 5 of six: the doors in pairs at the ends the cars share (1|2, 3|4, 5|6); car 5 the Super Seat car
  middleCarAt: (n, k) => {
    const doorFront = k % 2 === 1;
    const superSeat = n >= 4 && k === n - 2;
    return { layout: { end: END_LAYOUT, middle: doorFront ? MID_FRONT : MID_REAR }, fittings: (m, b, X, car) => rapitFittings(m, b, X, car, { doorFront, superSeat }) };
  },
  fittings: (m, b, X, car) => rapitFittings(m, b, X, car),
  endBogies: [4.71 - JOIN, 18.5 - JOIN], bogieCentres: 13.8, wheelR: 0.43, wheelbase: 2.1, cars: [4, 6],
  // the motor cars beside the cab cars (2 and 5 of six) carry two cross-arm pantographs, the second folded
  pantograph: "diamond", pantographsBesideEnds: true,
  pantographFittings: (_m, x) => { pantographAt = x; },
  numberAt: [6.6, 1.05, 0.09],
  liveries: { rapit: RAPIT_LIVERY },
  // 219 t a set (38 t a cab car, 36 t an intermediate car); 2,160 kW from three of six cars, given as each car's share
  weight: { end: 38, middle: 36 }, power: 360, maxspeed: 120,
};

const P = seriesParams(NANKAI_50000);

// the bundle of a design imports its build functions from the module that lists it (jsModel.ts)
export function nankai50000(v?: ParamValues): MeshBuilder { return buildSeries(NANKAI_50000, P, v); }
export function nankai50000Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(NANKAI_50000, P, v); }

export const NANKAI_50000_DESIGNS: ProceduralDesign[] = [
  seriesDesign("proc-vehicle-nankai-50000", "Nankai 50000 rapi:t", NANKAI_50000, P, nankai50000, nankai50000Lod, "nankai-50000", "uic"),
];


