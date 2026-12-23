// The bodies of the CD 451 motor car and its class 051 trailer (emu451.ts), measured with the cab
// (cd451Face.ts holds the cameras' figures). The motor car's places are u, metres behind the front
// bogie's centre (18.20 m from the rear one); the trailer's are t, metres from its middle, whose
// layout is symmetric and was read from two side views of whole trailers:
//   foot 0.572 between the bogies, 0.713 over them, eave 3.25, crown 3.88; saloon windows y 1.41..2.34,
//   end windows 2.07..3.01, louvres 2.26..3.08, doors 0.61..2.77 with a rain strip over them
//   motor car, both sides: louvres -1.75..-0.95, -0.76..0.04, 0.24..1.03, window 1.43..2.18, door 2.89..4.18,
//   six windows 4.98..13.13, door 13.89..15.23, narrow window 15.95..16.72, wide window 17.2..18.34
//   left side only: a cab window -2.61..-2.08; two flaps with four louvres 18.65..19.95 (Hlavni nadrazi)
//   right side only: the cab door -2.62..-2.0, its handrails and steps; two tall doors with a louvre
//   each 18.62..19.98 (451 079), the CD emblem at 16.95 (451 059); a second grille in the roof over door 1 on the left side only
//   trailer: windows 10.92..9.88, 9.45..8.37 and 7.90..7.16 at each end, doors 6.38..5.03, six low windows

import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import type { Box, Coach, Pt, Volume } from "./csdCoachParts.ts";
import { gangwayEnd, sideEmblem } from "./emuClassicKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { CROWN_451, CUT_451, EAVE_451, FOOT_451, HALF_451, JOIN_U, K_451, LINE_CAB, LINE_SALOON, ROOF_451 } from "./cd451Face.ts";

export type Bands = Array<[number, number, string]>;
type Span = readonly [number, number];

/** How a livery paints a body: its bands behind the cab and along the saloons, the doors, and what is lettered on it. */
export interface BodyPaint451 {
  machine: Bands;
  saloon: Bands;
  /** The upper band's step before door 1: the machine room's upper paint slanting down to the saloon's. */
  slant?: string;
  door: string;
  /** Paint of the wall over each door, to the eave. */
  overDoor?: string;
  /** The cab door's and window's surround behind the cab. */
  louvre: string;
  endPaint: string;
  endDoor: string;
  emblem?: string;
  suburban: boolean;
  number: string;
}

/** Body metres of the motor car's u and the trailer's t. */
export const bu = (u: number): number => K_451 * (20.4 - u);
/** The trailer's walls stand 23.243 m apart in the model for the real car's 22.71 m. */
export const TRAILER_WALL = K_451 * 24.1;
const T = TRAILER_WALL / 22.71;
export const bt = (t: number): number => TRAILER_WALL / 2 + T * t;

const uBox = (a: number, b: number, y0: number, y1: number): Box => ({ x0: bu(b), x1: bu(a), y0, y1 });
const tBox = (a: number, b: number, y0: number, y1: number): Box => ({ x0: bt(Math.min(a, b)), x1: bt(Math.max(a, b)), y0, y1 });

/** The machine room ends and the saloon's own bands begin here. */
const BAY = 2.29;
const LOW: Pt = [1.408, 2.344], HIGH: Pt = [2.074, 3.006], LOUVRE: Pt = [2.263, 3.075], DOOR: Pt = [0.607, 2.774];
export const LOUVRES_451: readonly Span[] = [[-1.75, -0.955], [-0.757, 0.04], [0.24, 1.035]];
const SALOON: readonly Span[] = [[4.976, 5.8], [6.248, 7.372], [7.814, 8.889], [9.314, 10.345], [10.846, 11.918], [12.311, 13.128]];
const MOTOR_DOORS: readonly Span[] = [[2.887, 4.185], [13.89, 15.228]];
const TRAILER_LOW: readonly Span[] = [[-4.146, -3.358], [-2.905, -1.781], [-1.359, -0.233], [0.233, 1.359], [1.781, 2.905], [3.358, 4.146]];
const TRAILER_HIGH: readonly Span[] = [[-10.921, -9.883], [-9.447, -8.374], [-7.905, -7.158], [7.158, 7.905], [8.374, 9.447], [9.883, 10.921]];
const TRAILER_DOORS: readonly Span[] = [[-6.35, -5.03], [5.03, 6.35]];

/** Every passenger doorway of a car, body metres, from the end wall at 0. */
export const doors451 = (motor: boolean): Box[] => (motor ? MOTOR_DOORS.map(([a, b]) => uBox(a, b, DOOR[0], DOOR[1])) : TRAILER_DOORS.map(([a, b]) => tBox(a, b, DOOR[0], DOOR[1])));

export interface Window451 { box: Box; sash?: number; name: string }
/** The side windows of a car, the same on both sides, in reading order from the +X end (the motor car) or the end wall at 0. */
export function windows451(motor: boolean): Window451[] {
  if (!motor)
    return [
      ...TRAILER_HIGH.map(([a, b], i): Window451 => ({ box: tBox(a, b, HIGH[0], HIGH[1]), name: `end window ${i + 1}`, ...(b - a > 0.9 ? { sash: 2.53 } : {}) })),
      ...TRAILER_LOW.map(([a, b], i): Window451 => ({ box: tBox(a, b, LOW[0], LOW[1]), name: `window ${i + 1}`, sash: 2.08 })),
    ];
  return [
    { box: uBox(1.429, 2.181, 2.266, 3.067), name: "cab end window", sash: 2.76 },
    ...SALOON.map(([a, b], i): Window451 => ({ box: uBox(a, b, LOW[0], LOW[1]), name: `window ${i + 1}`, sash: 2.08 })),
    { box: uBox(15.95, 16.717, HIGH[0], HIGH[1]), name: "window 7" },
    { box: uBox(17.21, 18.335, HIGH[0], HIGH[1]), name: "window 8", sash: 2.53 },
  ];
}

const SECTION: Pt[] = [[-HALF_451, FOOT_451], [HALF_451, FOOT_451], ...ROOF_451.map(([y, z]): Pt => [z, y]), ...ROOF_451.map(([y, z]): Pt => [-z, y]).reverse()];

/** The bodies: the saloon (or the whole trailer) and the motor car's machine room up to the cab's shell. */
export function volumes451(motor: boolean, paint: BodyPaint451): { body: Volume; bay?: Volume } {
  const roof: Bands = [[EAVE_451, CROWN_451, "roof"]];
  const vol = (name: string, b0: number, b1: number, bottom: Pt[], bands: Bands): Volume => ({ name, section: SECTION, plan: [[b0, HALF_451], [b1, HALF_451]], bottom, bands: [...bands, ...roof] });
  if (!motor) {
    const s: Pt[] = [[bt(-11.355), CUT_451], [bt(-7.12), CUT_451], [bt(-6.62), FOOT_451], [bt(6.62), FOOT_451], [bt(7.12), CUT_451], [bt(11.355), CUT_451]];
    return { body: { ...vol("body", bt(-11.355), bt(11.355), s, paint.saloon), endPaint: paint.endPaint } };
  }
  return {
    body: { ...vol("body", 0, bu(BAY), [[0, CUT_451], [bu(16.75), CUT_451], [bu(16.25), FOOT_451], [bu(BAY), FOOT_451]], paint.saloon), endPaint: paint.endPaint },
    bay: vol("machine room", bu(BAY), bu(JOIN_U), [[bu(BAY), FOOT_451], [bu(1.93), FOOT_451], [bu(1.66), CUT_451], [bu(JOIN_U), CUT_451]], paint.machine),
  };
}

const RUBBER = { frame: "rubber", fw: 0.034, round: 0.1, thin: true } as const;

/** One window: black rubber with rounded corners, dark glass, an alloy frame round the sliding upper light. */
function sideWindow(c: Coach, v: Volume, s: number, w: Window451): void {
  c.window(v, s, w.box, RUBBER);
  if (w.sash === undefined) return;
  const { x0, x1 } = w.box;
  c.m.scope("sash", () => {
    c.sidePanel(v, "frame", s, { x0: x0 + 0.045, x1: x1 - 0.045, y0: w.sash!, y1: w.sash! + 0.042 }, 0.016, 0.01);
  });
}

/** A rounded pane in black rubber laid over a closed leaf. */
function leafLight(c: Coach, s: number, b: Box, round: number): void {
  const r = Math.min(round, (b.x1 - b.x0) / 2 - 0.005);
  for (const [mat, g, out] of [["rubber", 0, 0.018], ["glass", 0.03, 0.022]] as const) {
    const q = r - g;
    const at: Array<[number, number, number]> = [[b.x1 - r, b.y0 + r, -1], [b.x1 - r, b.y1 - r, 0], [b.x0 + r, b.y1 - r, 1], [b.x0 + r, b.y0 + r, 2]];
    const ring = at.flatMap(([x, y, k]) => [0, 1, 2, 3].map((i): Vec3 => [c.X(x + q * Math.cos((k + i / 3) * Math.PI / 2)), y + q * Math.sin((k + i / 3) * Math.PI / 2), s * (HALF_451 + out)]));
    c.m.scope(mat, () => c.m.facets(mat, ring.slice(1, -1).flatMap((v, i): Vec3[] => [ring[0]!, v, ring[i + 2]!]), [0, 0, s]));
  }
}

/** A red double door opening inward through its doorway, its rain strip and tread. */
function passengerDoor(c: Coach, v: Volume, s: number, b: Box, paint: BodyPaint451): void {
  const mid = (b.x0 + b.x1) / 2;
  c.door(v, s, b, paint.door, {
    seam: 0.022,
    opens: { kind: "swing", leaves: 2 },
    leafWork: (clip) => {
      for (const k of [-1, 1]) {
        const w = clip({ x0: mid + k * 0.325 - 0.18, x1: mid + k * 0.325 + 0.18, y0: 1.42, y1: 2.34 });
        if (w) c.window(v, s, w, { frame: "rubber", fw: 0.022, round: 0.08, thin: true });
      }
    },
  });
  c.m.scope("rain strip", () => c.sidePanel(v, "seam", s, { x0: b.x0 - 0.12, x1: b.x1 + 0.12, y0: 2.805, y1: 2.832 }, 0.036, 0.034));
  c.m.scope("tread", () => c.sidePanel(v, "tread", s, { x0: b.x0 - 0.06, x1: b.x1 + 0.06, y0: FOOT_451 + 0.001, y1: FOOT_451 + 0.062 }, 0.04, 0.05));
  if (paint.overDoor) c.m.scope("door column", () => c.sidePanel(v, paint.overDoor!, s, { x0: b.x0, x1: b.x1, y0: b.y1, y1: EAVE_451 - 0.002 }, 0.004, 0.003));
}

/** Flat lettering on side s, centred at body x, `out` off the skin. */
function text(c: Coach, s: number, mat: string, words: string, x: number, y: number, h: number, out: number): void {
  const w = h * 0.52, gap = h * 0.17, width = strokeWidth(words, w, gap);
  const u0 = c.X(x) + (s > 0 ? -width / 2 : width / 2);
  c.m.facets(mat, strokeText(words, u0, y, h, w, gap, s < 0, h * 0.15).map(([u, v]): Vec3 => [u, v, s * (HALF_451 + out)]), [0, 0, s]);
}

/** The class number with the two pictograms under it. */
function classSign(c: Coach, s: number, x: number): void {
  text(c, s, "letteringDark", "2", x, 2.13, 0.2, 0.005);
  for (const y of [1.93, 1.75]) patch(c, s, "signWhite", { x0: x - 0.075, x1: x + 0.075, y0: y, y1: y + 0.14 }, 0.006);
  c.m.scope("ink", () => {
    const z = s * (HALF_451 + 0.01), X = c.X(x);
    for (const [y, mat] of [[1.93, "doorRed"], [1.75, "letteringDark"]] as const) c.m.facets(mat, [[X - 0.05, y + 0.03, z], [X - 0.03, y + 0.03, z], [X + 0.05, y + 0.11, z], [X - 0.05, y + 0.03, z], [X + 0.05, y + 0.11, z], [X + 0.03, y + 0.11, z]], [0, 0, s]);
  });
}

/** The suburban system's round S. */
function suburbanSign(c: Coach, s: number, x: number, y: number): void {
  const n = 16;
  const half = (r: number, out: number, from: number, to: number): Vec3[] => { const g = ngon(n, r, 0, c.X(x), y); return g.slice(from, to).flatMap((p, i): Vec3[] => { const q = g[(from + i + 1) % n]!; const z = s * (HALF_451 + out); return [[c.X(x), y, z], [p[0], p[1], z], [q[0], q[1], z]]; }); };
  c.m.facets("signWhite", half(0.21, 0.004, 0, n), [0, 0, s]);
  c.m.facets("signNavy", half(0.19, 0.007, n / 4, (3 * n) / 4), [0, 0, s]);
  c.m.facets("signBlue", [...half(0.19, 0.007, 0, n / 4), ...half(0.19, 0.007, (3 * n) / 4, n)], [0, 0, s]);
  text(c, s, "signWhite", "S", x, y - 0.12, 0.24, 0.01);
}

/** A flat patch on side s, `out` off the skin. */
function patch(c: Coach, s: number, mat: string, b: Box, out: number): void {
  const z = s * (HALF_451 + out), [x0, x1] = [c.X(b.x0), c.X(b.x1)];
  c.m.facets(mat, [[x0, b.y0, z], [x1, b.y0, z], [x1, b.y1, z], [x0, b.y0, z], [x1, b.y1, z], [x0, b.y1, z]], [0, 0, s]);
}
const seam = (c: Coach, s: number, b: Box): void => patch(c, s, "seam", b, 0.004);
/** A flap's or door's joint: a thin line round the box. */
function joint(c: Coach, s: number, b: Box, sides = "lrtb"): void {
  const w = 0.012;
  if (sides.includes("l")) seam(c, s, { ...b, x1: b.x0 + w });
  if (sides.includes("r")) seam(c, s, { ...b, x0: b.x1 - w });
  if (sides.includes("b")) seam(c, s, { x0: b.x0 + w, x1: b.x1 - w, y0: b.y0, y1: b.y0 + w });
  if (sides.includes("t")) seam(c, s, { x0: b.x0 + w, x1: b.x1 - w, y0: b.y1 - w, y1: b.y1 });
}

/** A louvred panel: a dark field under thin blades leaning out over one another. */
function louvred(c: Coach, v: Volume, s: number, b: Box, mat: string, blades: number, out = 0.032): void {
  c.m.scope("panel", () => c.sidePanel(v, "louvreGap", s, b, 0.006, 0.02));
  c.m.scope("slats", () => {
    const h = (b.y1 - b.y0 - 0.02) / blades, [x0, x1] = [c.X(b.x0) + 0.004, c.X(b.x1) - 0.004];
    for (let i = 0; i < blades; i++) {
      const y = b.y0 + 0.01 + i * h, [zi, zo] = [s * (HALF_451 + 0.01), s * (HALF_451 + out)];
      const [lo, hi] = [y + h * 0.42, y + h];
      c.m.facets(mat, [[x0, lo, zo], [x1, lo, zo], [x1, hi, zi], [x0, lo, zo], [x1, hi, zi], [x0, hi, zi]], [0, 0.5, s]);
    }
  });
}

/** A flat shape on the roof's slope, its outline in (body x, y), cut at the roof's edges and laid `out` off it. */
function onRoof(c: Coach, s: number, mat: string, shape: ReadonlyArray<readonly [number, number]>, out: number): void {
  for (let k = 0; k + 1 < ROOF_451.length; k++) {
    const [ya, za] = ROOF_451[k]!, [yb, zb] = ROOF_451[k + 1]!;
    let poly: Pt[] = shape.map((q): Pt => [q[0], q[1]]);
    for (const [h, up] of [[ya, true], [yb, false]] as Array<[number, boolean]>) {
      const cut: Pt[] = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i]!, b = poly[(i + 1) % poly.length]!;
        const ia = up ? a[1] >= h : a[1] <= h, ib = up ? b[1] >= h : b[1] <= h;
        if (ia) cut.push(a);
        if (ia !== ib) cut.push([a[0] + ((h - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), h]);
      }
      poly = cut;
    }
    if (poly.length < 3) continue;
    const l = Math.hypot(yb - ya, za - zb), [ny, nz] = [(za - zb) / l, (yb - ya) / l];
    const P = (q: Pt): Vec3 => [c.X(q[0]), q[1] + ny * out, s * (za + ((q[1] - ya) / (yb - ya)) * (zb - za) + nz * out)];
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < poly.length; i++) tris.push(P(poly[0]!), P(poly[i]!), P(poly[i + 1]!));
    c.m.facets(mat, tris, [0, ny, s * nz]);
  }
}
const oblong = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** An opening of `n` barred fields in the roof's slope over the eave. */
function roofGrille(c: Coach, s: number, a: number, b: number, n: number, y0: number, y1: number): void {
  onRoof(c, s, "roofLip", oblong(a, b, y0, y1), 0.008);
  const w = (b - a - 0.05) / n;
  for (let i = 0; i < n; i++) {
    const [p, q] = [a + 0.05 + i * w, a + i * w + w];
    onRoof(c, s, "roofGap", oblong(p, q, y0 + 0.035, y1 - 0.035), 0.012);
    const h = (y1 - y0 - 0.07) / 4;
    for (let k = 1; k < 4; k++) onRoof(c, s, "roofLip", oblong(p, q, y0 + 0.035 + k * h - 0.011, y0 + 0.035 + k * h + 0.011), 0.02);
  }
}

/** The wedge-shaped panel over the first louvres: rising from the cab back to the shell's joint, four slotted fields. */
function wedge(c: Coach, s: number): void {
  const B = (pts: ReadonlyArray<readonly [number, number]>): Pt[] => pts.map(([u, y]): Pt => [bu(u), y]);
  onRoof(c, s, "seam", B([[-2.3, 3.285], [-0.885, 3.285], [-0.885, 3.6], [-0.95, 3.608], [-2.3, 3.375]]), 0.006);
  onRoof(c, s, "roof", B([[-2.27, 3.296], [-0.905, 3.296], [-0.905, 3.588], [-0.96, 3.592], [-2.27, 3.366]]), 0.012);
  for (let i = 0; i < 4; i++) {
    const a = -2.16 + i * 0.305;
    for (let k = 0; k < 1 + Math.min(3, i + 1); k++) onRoof(c, s, "roofGap", B(oblong(a, a + 0.26, 3.315 + k * 0.05, 3.34 + k * 0.05)), 0.018);
  }
}

/** An upright handrail on side s at body x, bent in at its feet. */
function rail(c: Coach, s: number, x: number, y0: number, y1: number): void {
  const z = s * (HALF_451 + 0.025);
  c.m.rod("handrail", [c.X(x), y0, z], [c.X(x), y1, z], 0.014, 6);
  for (const y of [y0 + 0.012, y1 - 0.012]) c.m.rod("handrail", [c.X(x), y, s * (HALF_451 - 0.01)], [c.X(x), y, z], 0.013, 4);
}

/** The motor car's side s. */
function motorSide(c: Coach, v: Volume, bay: Volume, paint: BodyPaint451, s: number, number: string): void {
  const m = c.m;
  // the cab's flat side is the same section, on the shell cd451Face.ts draws
  const cab: Volume = { ...bay, plan: [[bu(JOIN_U), HALF_451], [bu(-2.7), HALF_451]] };
  if (paint.slant)
    m.scope("paint lines", () => {
      const P = (u: number, y: number): Vec3 => [c.X(bu(u)), y, s * (HALF_451 + 0.003)];
      m.facets(paint.slant!, [P(BAY - 0.012, LINE_CAB), P(BAY - 0.012, LINE_SALOON + 0.004), P(2.655, LINE_SALOON + 0.004)], [0, 0, s]);
    });
  if (s < 0) m.scope("cab window", () => c.window(cab, s, uBox(-2.615, -2.078, 2.253, 3.058), RUBBER));
  else
    m.scope("cab door", () => {
      joint(c, s, uBox(-2.63, -1.99, 1.2, 3.13));
      leafLight(c, s, uBox(-2.555, -2.08, 2.275, 3.065), 0.09);
      c.sidePanel(cab, "handrail", s, uBox(-2.17, -2.13, 1.9, 2.12), 0.02, 0.018);
      c.sidePanel(cab, "handrail", s, uBox(-2.17, -2.04, 2.0, 2.03), 0.034, 0.014);
      for (const u of [-2.71, -1.9]) rail(c, s, bu(u), 1.515, 2.34);
      m.scope("steps", () => {
        for (const [y0, y1, a] of [[0.85, 0.995, -2.6], [0.548, 0.69, -2.6]] as const) {
          c.sidePanel({ ...cab, section: STEP_SECTION }, "opening", s, uBox(a, -2.03, y0, y1), 0.004, 0.02);
          c.sidePanel({ ...cab, section: STEP_SECTION }, "stepEdge", s, uBox(a, -2.03, y0 - 0.02, y0 + 0.016), 0.035, 0.05);
        }
      });
    });
  m.scope("louvres", () => LOUVRES_451.forEach(([a, b], i) => m.scope(`louvre ${i + 1}`, () => louvred(c, i === 0 ? cab : bay, s, uBox(a, b, LOUVRE[0], LOUVRE[1]), paint.louvre, 15))));
  m.scope("machine room door", () => {
    m.scope("outline", () => {
      joint(c, s, uBox(-0.85, 0.142, 1.223, 3.235));
      joint(c, s, uBox(0.13, 1.14, 1.223, 3.235), "ltb");
    });
    m.scope("fittings", () => {
      for (const u of [-0.8, 1.14]) for (const y of [1.44, 2.27, 3.05]) patch(c, s, paint.louvre, uBox(u - 0.025, u + 0.025, y, y + 0.12), 0.012);
      c.sidePanel(bay, "handrail", s, uBox(0.09, 0.12, 2.0, 2.24), 0.024, 0.02);
      c.sidePanel(bay, "handrail", s, uBox(0.05, 0.18, 1.18, 1.215), 0.024, 0.02);
      const y = 1.6, x = c.X(bu(0.64)), z = s * (HALF_451 + 0.005);
      m.facets("yellow", [[x - 0.075, y, z], [x + 0.075, y, z], [x, y + 0.13, z]], [0, 0, s]);
    });
  });
  m.scope("windows", () => windows451(true).forEach((w, i) => m.scope(w.name, () => sideWindow(c, i === 0 ? bay : v, s, w))));
  m.scope("doors", () => {
    doors451(true).forEach((d, i) => m.scope(`door ${i + 1}`, () => passengerDoor(c, v, s, d, paint)));
    m.scope("luggage door", () => {
      const a = 18.62, b = 19.98;
      if (s > 0) {
        m.scope("outline", () => { joint(c, s, uBox(a, 19.306, 1.24, 3.2)); joint(c, s, uBox(19.294, b, 1.24, 3.2), "ltb"); });
        for (const [p, q] of [[18.75, 19.18], [19.42, 19.86]] as const) louvred(c, v, s, uBox(p, q, 2.3, 3.0), "louvreSlat", 13, 0.02);
        c.sidePanel(v, "handrail", s, uBox(19.35, 19.38, 2.02, 2.26), 0.024, 0.02);
        for (const u of [a, b]) for (const y of [1.36, 2.18, 2.98]) patch(c, s, "frame", uBox(u - 0.02, u + 0.02, y, y + 0.1), 0.012);
      } else {
        m.scope("outline", () => { joint(c, s, uBox(a, b, 1.24, 2.225)); joint(c, s, uBox(a, b, 2.235, 3.2)); });
        for (const [p, q] of [[18.72, 19.24], [19.36, 19.88]] as const) louvred(c, v, s, uBox(p, q, 2.36, 3.02), "louvreSlat", 13, 0.02);
        for (const [p, q] of [[18.88, 19.13], [19.42, 19.67]] as const) louvred(c, v, s, uBox(p, q, 1.5, 1.98), "louvreSlat", 8, 0.02);
        for (const u of [18.84, 19.3, 19.76]) c.sidePanel(v, "frame", s, uBox(u - 0.04, u + 0.04, 1.215, 1.245), 0.018, 0.02);
        c.sidePanel(v, "handrail", s, uBox(19.2, 19.4, 2.27, 2.3), 0.024, 0.02);
      }
    });
  });
  m.scope("roof grilles", () => {
    wedge(c, s);
    roofGrille(c, s, bu(BAY - 0.01), bu(1.31), 2, 3.3, 3.6);
    if (s < 0) roofGrille(c, s, bu(4.3), bu(2.9), 3, 3.3, 3.6);
    roofGrille(c, s, bu(15.27), bu(13.86), 3, 3.31, 3.54);
    onRoof(c, s, "roofGap", oblong(bu(12.61), bu(5.5), 3.31, 3.36), 0.008);
    c.sidePanel(v, "roof", s, uBox(5.45, 12.66, 3.36, 3.376), 0.03, 0.05);
  });
  m.scope("signs", () => {
    classSign(c, s, bu(4.55));
    classSign(c, s, bu(13.52));
    if (paint.emblem && s > 0) m.scope("emblem", () => sideEmblem(c, s, { x0: bu(16.95) - 0.4, x1: bu(16.95) + 0.4, y0: 1.42, y1: 1.85 }, HALF_451 - 0.004, paint.emblem!));
    if (paint.suburban && s > 0) m.scope("suburban sign", () => suburbanSign(c, s, bu(1.9), 1.62));
  });
  m.scope("running number", () => text(c, s, paint.number, number, bu(9.05), 1.255, 0.1, 0.005));
}
const STEP_SECTION: Pt[] = [[-1.45, 0.5], [1.45, 0.5], [HALF_451, CUT_451], [HALF_451, EAVE_451], [-HALF_451, EAVE_451], [-HALF_451, CUT_451]];

/** The trailer's side s. */
function trailerSide(c: Coach, v: Volume, paint: BodyPaint451, s: number, number: string): void {
  const m = c.m;
  m.scope("windows", () => windows451(false).forEach((w) => m.scope(w.name, () => sideWindow(c, v, s, w))));
  m.scope("doors", () => doors451(false).forEach((d, i) => m.scope(`door ${i + 1}`, () => passengerDoor(c, v, s, d, paint))));
  // one grille a side, over the rear door (451 059, 087, 088)
  m.scope("roof grilles", () => { const g = tBox(-6.33, -5.05, 3.32, 3.58); roofGrille(c, s, g.x0, g.x1, 3, g.y0, g.y1); });
  m.scope("signs", () => {
    for (const k of [-1, 1]) classSign(c, s, bt(k * 4.58));
    // to the left of whoever looks at the side
    if (paint.emblem) m.scope("emblem", () => sideEmblem(c, s, { x0: bt(-s * 9.0) - 0.4, x1: bt(-s * 9.0) + 0.4, y0: 1.42, y1: 1.82 }, HALF_451 - 0.004, paint.emblem!));
    if (paint.suburban) m.scope("suburban sign", () => suburbanSign(c, s, bt(s * 7.5), 1.62));
  });
  m.scope("running number", () => text(c, s, paint.number, number, bt(0), 1.2, 0.1, 0.005));
}

/** The roof sheets' joints, each a flat strip a few millimetres off the roof. */
function roofSeams(c: Coach, at: number[]): void {
  c.m.scope("roof seams", () => {
    for (const x of at) {
      const [a, b] = [c.X(x) - 0.012, c.X(x) + 0.012];
      for (const s of [-1, 1])
        for (let k = 0; k + 1 < ROOF_451.length; k++) {
          const p = ROOF_451[k]!, q = ROOF_451[k + 1]!;
          const [ya, yb, za, zb] = [p[0] + (k ? 0.004 : 0.045), q[0] + 0.004, s * (p[1] + (k ? 0.004 : -0.004)), s * (q[1] + (k < ROOF_451.length - 2 ? 0.004 : -0.02))];
          c.m.facets("roofLip", [[a, ya, za], [b, ya, za], [b, yb, zb], [a, ya, za], [b, yb, zb], [a, yb, zb]], [0, p[1] - q[1], s * (q[0] - p[0])]);
        }
    }
  });
}

/** A whole body with its sides; the cab's shell is drawn by `cab` inside the same scope. */
export function body451(c: Coach, motor: boolean, paint: BodyPaint451, number: string, cab: () => void): void {
  const m = c.m;
  const { body, bay } = volumes451(motor, paint);
  body.openings = [1, -1].flatMap((s) => doors451(motor).map((d) => c.doorOpening(s, d, 0.022)));
  m.scope("body", () => {
    m.scope("nose", cab);
    c.volume(body);
    if (bay) m.scope("machine room", () => c.volume(bay));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => (bay ? motorSide(c, body, bay, paint, s, number) : trailerSide(c, body, paint, s, number)));
    roofSeams(c, motor ? [1.05, 4.72, 6.5, 8.1, 9.7, 11.3, 13.2, 15.6, 17.4, 19.2].map(bu) : [-9.6, -7.8, -6.55, -4.9, -3.1, -1.3, 0.5, 2.3, 4.1, 6.55, 7.8, 9.6].map(bt));
    m.scope("gutter", () => {
      const [a, b] = motor ? [c.X(0), c.X(bu(-2.7))] : [c.X(bt(-11.355)), c.X(bt(11.355))];
      for (const s of [-1, 1]) block(m, "roofLip", a + 0.05, b - 0.05, EAVE_451 - 0.008, EAVE_451 + 0.024, ...side(s, HALF_451 - 0.03, HALF_451 + 0.018));
    });
  });
}

/** An inner end e: the end door in its rubber gangway, marker lamps, coupler, cables, a ladder and the hoops at the roof's edge. */
export function innerEnd451(c: Coach, motor: boolean, paint: BodyPaint451, e: number, inTrain: boolean): void {
  const m = c.m;
  const wall = e > 0 ? bt(11.355) : 0;
  gangwayEnd(c, volumes451(motor, paint).body, { wall, e, face: 0.15 * K_451, door: { x0: -0.5, x1: 0.5, y0: 1.42, y1: 3.32 }, doorPaint: paint.endDoor, couplerY: 0.82, markerY: 1.65, markerZ: 0.95, ...(inTrain ? { frame: false } : {}) });
  const X = (out: number) => c.X(wall) + e * out;
  m.scope("ladder", () => {
    for (const z of [1.12, 1.38]) m.rod("handrail", [X(0.07), 0.85, z], [X(0.07), 3.3, z], 0.012, 4);
    for (let i = 0; i < 7; i++) m.rod("handrail", [X(0.07), 1.0 + i * 0.36, 1.12], [X(0.07), 1.0 + i * 0.36, 1.38], 0.011, 4, false);
    for (const y of [0.87, 3.28]) for (const z of [1.12, 1.38]) m.rod("handrail", [X(-0.01), y, z], [X(0.07), y, z], 0.011, 4);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) for (const z of [0.72, 0.92]) {
      const p: Vec3[] = [[X(0.0), 1.02, s * z], [X(0.1), 0.92, s * z], [X(0.06), 0.46, s * (z - 0.08)]];
      for (let i = 0; i + 1 < p.length; i++) m.rod("rubber", p[i]!, p[i + 1]!, 0.024, 4);
    }
  });
  m.scope("roof hoops", () => {
    for (const s of [-1, 1]) {
      const p: Vec3[] = [[X(-0.12), 3.56, s * 1.24], [X(-0.12), 3.78, s * 1.2], [X(-0.12), 3.9, s * 0.98], [X(-0.12), 3.88, s * 0.76], [X(-0.12), 3.76, s * 0.74]];
      for (let i = 0; i + 1 < p.length; i++) m.rod("roofLip", p[i]!, p[i + 1]!, 0.014, 4);
    }
  });
}
