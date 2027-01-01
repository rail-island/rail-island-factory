// The Indian Railways WDG-4G (GE ES43ACmi, Marhowra): a twin-cab Co-Co freight
// diesel of GE's Evolution series, drawn from photographs of 49095 of the Roza
// shed (assets/ir-wdg4g/). Two full-width cabs, each face a shallow vee in plan
// with two wide windscreens behind bar grilles and a thin post between them, the
// roof sloping to the sides, a box on it with the twin horns over the roof lamp;
// the sanding recess cut into each lower corner. Between the cabs a narrow hood
// (half the cabs' width to a side is walkway): the big radiator openings up to the roof
// edge behind cab 1, the blower cabinet, the round-shouldered engine room, and
// toward cab 2 the walls leaning out to the dynamic brake's overhanging wings,
// dark filter openings above and below. The livery is the class's red and orange
// diagonal stripes, mirrored side to side. +X toward cab 1, wheel contact at y = 0.
// See docs/models/india-trains.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, extrude, paint, side } from "./dieselParts.ts";
import { coil } from "./cd163.ts";
import { US_PALETTE } from "./usHoodKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { BHARATIYA, RAIL, devanagariWords } from "./inWam4Text.ts";
import { DIESEL_SHED_ROZA, devaText, latinText } from "./inWdg4gText.ts";
import { LATE, LOD_GLASS, type LodBand, type LodShell } from "./lodKit.ts";
import { locoLod, type LocoBox } from "./lodLocos.ts";

// ---------------------------------------------------------------------------
// Measures (metres). Published: 22,567 mm over couplers, 1,092 mm wheels, 1,900 mm
// axle spacing, 4,227 mm high. Everything else comes from two photographs of 49095
// (meerut-city-junction, 49095-front) whose cameras were solved together from 34
// points with the axle spacing as the scale (residuals under 3 px), and from the
// side photograph (gimb, 81 px/m), which agree within 0.1 m: bogie centres 13.46 m
// (14.48 m published), cabs 2.26 and 1.92 m long and 2.78 m wide (the faces measure
// 2.77 m against the buffers' 1.956 m spacing), eaves 3.66 m, hood 1.64 m wide.

const COUPLER = 22.567 / 2;
const END = 10.8; // the cab faces' corners; the middle stands VEE ahead
const VEE = 0.14;
const DECK = 1.64; // the walkway, the body's foot
const SILL_BOTTOM = 1.47;
const CAB_HALF = 1.39;
const CAB_LEN = { front: 2.26, rear: 1.92 };
const FOOT = 2.8; // the ledge under the windscreens
const EAVES = 3.66;
const ROOF = 3.84;
const ROOF_HALF = 0.78; // where the roof starts to slope to the eaves
const BEVEL = 1.32; // the upper face's corner bevel starts here
const RAKE = 0.26; // m back per m of height above FOOT
const HOOD_HALF = 0.82;
const HOOD_TOP = 3.88;
const LEAN = { y0: 2.72, y1: 3.24, half: 0.98 }; // the leaning wall toward cab 2
const BEAM_FACE = 10.7;
const BOGIE_CENTRE = 6.73;
/** The Co-Co bogie: axles, wheel radius, the side frame's reach outward and inward of its centre, its beam and its plane (z). */
const BOGIE = { axles: [-1.9, 0, 1.9], wheelR: 0.546, outer: 2.5, inner: 2.98, beam: [0.74, 1.03] as const, z: [0.96, 1.15] as const };
const TANK = { x0: -1.85, x1: 2.85, y0: 0.33, half: 1.26 };

// ---------------------------------------------------------------------------
// Paint

export interface Wdg4gLivery {
  /** The value's title (kept from the earlier drawing's key). */
  title: string;
  number: string;
  red: string;
  orange: string;
}

/** The diagonal stripes: where each boundary meets the walkway (x), leaning back toward cab 2 by K per metre of height. */
const STRIPES = [-8.85, -4.55, -1.62, 2.6, 5.5, 9.82, 12.95] as const;
const K = 1.92;
/** Even stripes (from cab 2's front) are orange, odd ones red. */
const STRIPE_MATS = ["irOrange", "irRed"] as const;
/** The same for the seams of doors and panels: a darker shade of the paint under them. */
const SEAM_MATS = ["seamOrange", "seamRed"] as const;

function palette(l: Wdg4gLivery): Record<string, MaterialSpec> {
  return {
    ...US_PALETTE,
    irRed: paint(l.red, 0.45),
    irOrange: paint(l.orange, 0.45),
    seamRed: paint("#7d1a12", 0.6),
    seamOrange: paint("#9a5f0c", 0.6),
    irRoof: paint("#9c3428", 0.7),
    irBlack: paint("#1d1e20", 0.8),
    irRail: paint("#eeeeea", 0.45),
    irFrame: paint("#2e3135", 0.8),
    bogieCast: paint("#3b3f44", 0.8),
    tyreWorn: paint("#564c45", 0.6),
    wheelDisc: paint("#302b28", 0.8),
    bufferHead: paint("#4a4c4e", 0.6),
    openings: paint("#15171a", 0.9),
    slats: paint("#2c3034", 0.8),
    ploughGrey: paint("#4d5863", 0.6),
    drawgear: paint("#5b3f2e", 0.85),
    flagSaffron: paint("#ff9933", 0.5),
    flagGreen: paint("#138808", 0.5),
    flagBlue: paint("#1b2f7a", 0.5),
    lampRim: paint("#b4b8bb", 0.4),
    lampLed: { color: "#aab2b8", metallic: 0, roughness: 0.25, lamp: { role: "head" } },
    // the marker lamps shine white or red through one lens
    lampTail: { color: "#e9dcd8", metallic: 0, roughness: 0.25, lamp: { role: "tail" } },
  };
}

// ---------------------------------------------------------------------------
// Polygons painted by the stripes

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function normalOf(pts: readonly Vec3[]): Vec3 {
  let n: Vec3 = [0, 0, 0];
  for (let i = 1; i + 1 < pts.length; i++) {
    const c = cross(sub(pts[i]!, pts[0]!), sub(pts[i + 1]!, pts[0]!));
    n = [n[0] + c[0], n[1] + c[1], n[2] + c[2]];
  }
  const l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}

/** A convex polygon as a fan, facing `out`. */
function poly(m: MeshBuilder, mat: string, pts: readonly Vec3[], out: Vec3): void {
  if (pts.length < 3) return;
  let n = normalOf(pts);
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = [-n[0], -n[1], -n[2]];
  const tri: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) tri.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, tri, n);
}

/** The part of a convex polygon where f >= 0 (f linear). */
function clip(pts: readonly Vec3[], f: (p: Vec3) => number): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!, q = pts[(i + 1) % pts.length]!;
    const fp = f(p), fq = f(q);
    if (fp >= 0) out.push(p);
    if ((fp >= 0) !== (fq >= 0)) {
      const t = fp / (fp - fq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]);
    }
  }
  return out;
}

/** The stripe coordinate: where the boundary through p meets the walkway. */
const stripeAt = (p: Vec3): number => p[0] + K * (p[1] - DECK);

/** A convex body face painted in the stripes (`mats`: the paints, or the darker shades of a seam). */
function striped(m: MeshBuilder, pts: readonly Vec3[], out: Vec3, mats: readonly string[] = STRIPE_MATS): void {
  for (let i = 0; i <= STRIPES.length; i++) {
    let piece: Vec3[] = [...pts];
    if (i > 0) { const lo = STRIPES[i - 1]!; piece = clip(piece, (p) => stripeAt(p) - lo); }
    if (i < STRIPES.length) { const hi = STRIPES[i]!; piece = clip(piece, (p) => hi - stripeAt(p)); }
    if (piece.length >= 3) poly(m, mats[i % 2]!, piece, out);
  }
}

/** An upright rectangle on the plane z = zz facing sd, painted in the stripes. */
function stripedRect(m: MeshBuilder, zz: number, sd: number, x0: number, x1: number, y0: number, y1: number, mats: readonly string[] = STRIPE_MATS): void {
  striped(m, [[x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz]], [0, 0, sd], mats);
}

/** An upright rectangle on the plane z = zz facing sd. */
function rectZ(m: MeshBuilder, mat: string, zz: number, sd: number, x0: number, x1: number, y0: number, y1: number): void {
  poly(m, mat, [[x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz]], [0, 0, sd]);
}

const sorted = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

// ---------------------------------------------------------------------------
// The model

export function buildWdg4g(l: Wdg4gLivery): MeshBuilder {
  const m = new MeshBuilder(palette(l));
  m.scope("frame", () => frame(m));
  for (const e of [1, -1]) m.scope(e > 0 ? "cab 1" : "cab 2", () => cab(m, l, e));
  m.scope("hood", () => hood(m));
  m.scope("walkways", () => walkways(m));
  m.scope("trucks", () => {
    m.scope("cab 1 truck", () => truck(m, 1));
    m.scope("cab 2 truck", () => truck(m, -1));
  });
  m.scope("underframe", () => underframe(m));
  return m;
}

/** A rounded upright oblong across the vehicle (a buffer head), its ring in (z, y). */
const oblong = (z: number, y: number, a: number, b: number): Ring => [
  [z - a, y - b * 0.45], [z - a * 0.72, y - b], [z + a * 0.72, y - b], [z + a, y - b * 0.45], [z + a, y + b * 0.45], [z + a * 0.72, y + b], [z - a * 0.72, y + b], [z - a, y + b * 0.45],
];

function frame(m: MeshBuilder): void {
  const t = END + 0.012, h = CAB_HALF + 0.012;
  m.scope("sill", () => {
    const ring: Ring = [[-t, -h], [-t - VEE, 0], [-t, h], [t, h], [t + VEE, 0], [t, -h]];
    m.prism("irFrame", ring, SILL_BOTTOM, DECK);
    m.cap("irFrame", ring, SILL_BOTTOM, false);
  });
  m.scope("centre sill", () => block(m, "irBlack", -10.35, 10.35, 1.13, SILL_BOTTOM, -0.95, 0.95));
  for (const e of [1, -1])
    m.scope(e > 0 ? "cab 1 end" : "cab 2 end", () => {
      const along = (a: number, b: number): [number, number] => sorted(e * a, e * b);
      // the end plate: two wings beside the draft gear's pocket, its sides running back
      m.scope("buffer beam", () => {
        for (const s of [-1, 1]) {
          block(m, "irBlack", ...along(BEAM_FACE - 0.05, BEAM_FACE), 0.25, SILL_BOTTOM, ...side(s, 0.36, 1.27));
          block(m, "irBlack", ...along(BEAM_FACE - 0.45, BEAM_FACE - 0.05), 0.25, SILL_BOTTOM, ...side(s, 1.21, 1.27));
        }
        block(m, "irBlack", ...along(BEAM_FACE - 0.05, BEAM_FACE), 1.3, SILL_BOTTOM, -0.36, 0.36);
        block(m, "openings", ...along(BEAM_FACE - 0.4, BEAM_FACE - 0.3), 0.2, SILL_BOTTOM - 0.01, -1.21, 1.21);
        m.rod("irFrame", [e * (BEAM_FACE + 0.14), 1.4, -0.3], [e * (BEAM_FACE + 0.14), 1.4, 0.3], 0.018, 4);
        for (const z of [-0.3, 0.3]) m.rod("irFrame", [e * BEAM_FACE, 1.38, z], [e * (BEAM_FACE + 0.14), 1.4, z], 0.018, 4);
      });
      // the cattle guard: a shallow vee of steel plate, cut low in the middle, its foot leading
      m.scope("plough", () => {
        for (const s of [-1, 1]) {
          const at = (a: number, y: number): Vec3 => [e * (BEAM_FACE + 0.32 - 0.18 * a - (y - 0.16) * 0.22), y, s * a];
          m.slab("ploughGrey", [at(0, 0.16), at(0.45, 0.16), at(0.45, 0.36), at(0, 0.34)], [-e * 0.03, 0, 0]);
          m.slab("ploughGrey", [at(0.45, 0.16), at(1.12, 0.16), at(1.12, 0.6), at(0.45, 0.36)], [-e * 0.03, 0, 0]);
          for (const zz of [0.45, 1.0]) m.rod("irBlack", [e * (BEAM_FACE - 0.04), 0.42, s * zz], [e * (BEAM_FACE + 0.25 - 0.18 * zz), 0.25, s * zz], 0.03, 4, false);
        }
      });
      m.scope("buffers", () => {
        for (const z of [-0.978, 0.978]) {
          const y = 1.09;
          extrude(m, "irFrame", "x", ngon(8, 0.17, Math.PI / 8, z, y), along(BEAM_FACE, BEAM_FACE + 0.1));
          extrude(m, "irFrame", "x", ngon(10, 0.115, 0, z, y), along(BEAM_FACE + 0.1, COUPLER - 0.07));
          extrude(m, "bufferHead", "x", oblong(z, y, 0.215, 0.155), along(COUPLER - 0.07, COUPLER - 0.03));
        }
      });
      // the centre buffer coupler: shank, head, knuckle
      m.scope("coupler", () => {
        const y = 1.08;
        block(m, "drawgear", ...along(BEAM_FACE - 0.32, COUPLER - 0.32), y - 0.1, y + 0.1, -0.1, 0.1);
        block(m, "drawgear", ...along(COUPLER - 0.32, COUPLER - 0.02), y - 0.18, y + 0.18, ...sorted(-e * 0.2, -e * 0.03));
        const knuckle: Ring = [[e * (COUPLER - 0.3), e * 0.2], [e * (COUPLER - 0.02), e * 0.2], [e * COUPLER, e * 0.06], [e * (COUPLER - 0.12), e * 0.01], [e * (COUPLER - 0.34), e * 0.01]];
        m.prism("drawgear", knuckle, y - 0.14, y + 0.14);
        m.cap("drawgear", knuckle, y - 0.14, false);
      });
      // the cable box and the air hoses looped down from their cocks
      m.scope("hoses", () => {
        block(m, "irFrame", ...along(BEAM_FACE, BEAM_FACE + 0.12), 0.8, 1.32, ...sorted(e * 0.42, e * 0.62));
        const hose = (pts: ReadonlyArray<readonly [number, number, number]>): void => {
          for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1]!, b = pts[i]!;
            m.rod("rubber", [e * (BEAM_FACE + a[0]), a[1], -e * a[2]], [e * (BEAM_FACE + b[0]), b[1], -e * b[2]], 0.025, 5);
          }
        };
        hose([[0, 1.16, -0.38], [0.14, 1.06, -0.35], [0.17, 0.6, -0.24], [0.2, 0.36, -0.2]]);
        hose([[0, 1.1, 0.5], [0.13, 1.02, 0.5], [0.22, 0.66, 0.36], [0.3, 0.4, 0.5]]);
        hose([[0, 1.1, 0.6], [0.13, 1.02, 0.6], [0.24, 0.66, 0.84], [0.3, 0.38, 0.62]]);
      });
      m.scope("braces", () => {
        for (const s of [-1, 1]) {
          m.rod("irBlack", [e * 10.3, 0.4, s * 1.2], [e * 9.72, 1.47, s * 1.2], 0.035, 5);
          // the sanding pipe down to the leading wheel
          m.rod("irFrame", [e * 9.95, 1.47, s * 1.08], [e * 9.52, 0.5, s * 0.95], 0.022, 5);
          m.rod("irFrame", [e * 9.52, 0.5, s * 0.95], [e * 9.3, 0.2, s * 0.8], 0.022, 5);
        }
      });
    });
}

// ---------------------------------------------------------------------------
// The cabs. Face coordinates: l across, to the viewer's right when looking at the
// face, y up, u the depth behind END.

const lowU = (l: number): number => -VEE + (VEE * Math.abs(l)) / CAB_HALF;
const upU = (l: number, y: number): number => -0.07 + (0.1 * Math.abs(l)) / CAB_HALF + RAKE * (y - FOOT);
/** The roof's edge over the face: level in the middle, sloping to the eaves. */
const crown = (l: number): number => ROOF - Math.max(0, (Math.abs(l) - ROOF_HALF) * (ROOF - EAVES)) / (CAB_HALF - ROOF_HALF);

/** The face's orange corner, to the viewer's right (l, y), counter-clockwise from the foot. */
const CORNER: ReadonlyArray<readonly [number, number]> = [[1.24, 1.64], [1.5, 1.64], [1.5, 2.59], [1.19, 2.59], [0.594, 2.13], [0.5, 1.85]];

function cab(m: MeshBuilder, l: Wdg4gLivery, e: number): void {
  const len = e > 0 ? CAB_LEN.front : CAB_LEN.rear;
  const P = (u: number, y: number, a: number): Vec3 => [e * (END - u), y, -e * a];
  const h = CAB_HALF;
  const front: Vec3 = [e, 0, 0];
  /** A point `d` proud of the lower face, and of the raked one. */
  const low = (a: number, y: number, d: number): Vec3 => P(lowU(a) - d, y, a);
  const up = (a: number, y: number, d: number): Vec3 => P(upU(a, y) - d, y, a);
  const notch = { u: 0.28, a: 1.05, y0: 2.42, y1: 2.6, top: 2.76 }; // the sanding recess

  m.scope("face", () => {
    // a piece of the lower face, split into the red and the orange corner
    const piece = (pts: ReadonlyArray<readonly [number, number]>, s: number): void => {
      let rest: Vec3[] = pts.map(([a, y]): Vec3 => [a, y, 0]);
      const draw = (mat: string, q: readonly Vec3[]): void => poly(m, mat, q.map((p) => low(s * p[0], p[1], 0)), front);
      for (let i = 0; i < CORNER.length; i++) {
        const a = CORNER[i]!, b = CORNER[(i + 1) % CORNER.length]!;
        const f = (p: Vec3): number => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
        const out = clip(rest, (p) => -f(p));
        if (out.length >= 3 && area(out) > 1e-6) draw("irRed", out);
        rest = clip(rest, f);
        if (rest.length < 3) return;
      }
      if (area(rest) > 1e-6) draw("irOrange", rest);
    };
    for (const s of [-1, 1]) {
      piece([[0, DECK], [h, DECK], [h, notch.y0], [0, notch.y0]], s);
      piece([[0, notch.y0], [notch.a, notch.y0], [notch.a, FOOT], [0, FOOT]], s);
      piece([[notch.a, notch.y0], [h, notch.y0], [notch.a, notch.y1]], s);
      piece([[notch.a, notch.top], [h, notch.top], [h, FOOT], [notch.a, FOOT]], s);
      // the ledge, then the raked face with its bevelled corner
      poly(m, "irRed", [low(0, FOOT, 0), low(s * h, FOOT, 0), P(upU(BEVEL, FOOT) + 0.06, FOOT, s * h), up(s * BEVEL, FOOT, 0), up(0, FOOT, 0)], [0, 1, 0]);
      poly(m, "irRed", [up(0, FOOT, 0), up(s * BEVEL, FOOT, 0), up(s * BEVEL, crown(BEVEL), 0), up(s * ROOF_HALF, ROOF, 0), up(0, ROOF, 0)], front);
      poly(m, "irRed", [up(s * BEVEL, FOOT, 0), P(upU(BEVEL, FOOT) + 0.06, FOOT, s * h), P(upU(BEVEL, EAVES) + 0.06, EAVES, s * h), up(s * BEVEL, crown(BEVEL), 0)], [e, 0, -e * s]);
    }
  });
  m.scope("shell", () => {
    for (const s of [-1, 1]) {
      const out: Vec3 = [0, 0, -e * s];
      const wall = (pts: ReadonlyArray<readonly [number, number]>): void => striped(m, pts.map(([u, y]) => P(u, y, s * h)), out);
      const uFoot = upU(BEVEL, FOOT) + 0.06, uEaves = upU(BEVEL, EAVES) + 0.06;
      wall([[0, DECK], [len, DECK], [len, notch.y0], [0, notch.y0]]);
      wall([[notch.u, notch.y0], [len, notch.y0], [len, notch.top], [notch.u, notch.top]]);
      wall([[0, notch.top], [len, notch.top], [len, FOOT], [0, FOOT]]);
      wall([[uFoot, FOOT], [len, FOOT], [len, EAVES], [uEaves, EAVES]]);
      // the roof: a slope to the eaves and a level middle
      striped(m, [up(s * ROOF_HALF, ROOF, 0), up(s * BEVEL, crown(BEVEL), 0), P(uEaves, EAVES, s * h), P(len, EAVES, s * h), P(len, ROOF, s * ROOF_HALF)], [0, 1, 0]);
      striped(m, [up(0, ROOF, 0), up(s * ROOF_HALF, ROOF, 0), P(len, ROOF, s * ROOF_HALF), P(len, ROOF, 0)], [0, 1, 0]);
      // the wall over the walkway, its window to look back along the hood
      striped(m, [P(len, DECK, 0), P(len, DECK, s * h), P(len, EAVES, s * h), P(len, ROOF, s * ROOF_HALF), P(len, ROOF, 0)], [-e, 0, 0]);
      const pane = (mat: string, g: number, d: number): void => {
        const [a0, a1, y0, y1, c] = [0.9 + g, 1.3 - g, 2.82 + g, 3.46 - g, 0.07];
        poly(m, mat, ([[a0 + c, y0], [a1 - c, y0], [a1, y0 + c], [a1, y1 - c], [a1 - c, y1], [a0 + c, y1], [a0, y1 - c], [a0, y0 + c]] as Array<[number, number]>).map(([a, y]) => P(len + d, y, s * a)), [-e, 0, 0]);
      };
      pane("rubber", 0, 0.006);
      pane("glass", 0.045, 0.012);
    }
  });
  m.scope("sanding recesses", () => {
    for (const s of [-1, 1]) {
      const { u, a, y0, y1, top } = notch;
      poly(m, "irRed", [P(lowU(a), y1, s * a), P(u, y1, s * a), P(u, top, s * a), P(lowU(a), top, s * a)], [0, 0, -e * s]);
      poly(m, "irRed", [P(lowU(a), top, s * a), P(0, top, s * h), P(u, top, s * h), P(u, top, s * a)], [0, -1, 0]);
      poly(m, "irRed", [P(u, y1, s * a), P(u, y0, s * h), P(u, top, s * h), P(u, top, s * a)], front);
      poly(m, "irOrange", [P(lowU(a), y1, s * a), P(0, y0, s * h), P(u, y0, s * h), P(u, y1, s * a)], [0, 1, 0]);
      // the filler's hinged lid on the sloping floor
      const n: Vec3 = [0, 0.88, -e * s * 0.47], c = P(0.12, 2.535, s * 1.24);
      const lid = ngon(8, 0.125, 0, 0, 0).map(([p, q]): Vec3 => [c[0] + p + n[0] * 0.05, c[1] - 0.47 * q + n[1] * 0.05, c[2] - e * s * 0.88 * q + n[2] * 0.05]);
      m.slab("lampRim", lid, [0, -0.05 * n[1], -0.05 * n[2]]);
    }
  });
  m.scope("windscreens", () => {
    const n: Vec3 = [e, RAKE, 0];
    const ring = (s: number, a0: number, a1: number, y0: number, y1: number, c: number, d: number): Vec3[] =>
      ([[a0 + c, y0], [a1 - c, y0], [a1, y0 + c], [a1, y1 - c], [a1 - c, y1], [a0 + c, y1], [a0, y1 - c], [a0, y0 + c]] as Array<[number, number]>).map(([a, y]) => up(s * a, y, d));
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left" : "right", () => {
        poly(m, "rubber", ring(s, 0.085, 1.21, 2.87, 3.64, 0.07, 0.006), n);
        poly(m, "glass", ring(s, 0.125, 1.17, 2.91, 3.6, 0.06, 0.012), n);
        // the guard stands off the pane: two rails and close upright bars
        m.scope("grille", () => {
          for (const y of [2.84, 3.67]) m.rod("irRed", up(s * 0.03, y, 0.1), up(s * 1.27, y, 0.1), 0.014, 5);
          for (const a of [0.03, 1.27]) for (const y of [2.84, 3.67]) m.rod("irRed", up(s * a, y, 0), up(s * a, y, 0.1), 0.014, 4);
          for (let i = 0; i <= 24; i++) {
            const a = s * (0.03 + (1.24 * i) / 24);
            poly(m, "irRed", [up(a - 0.006, 2.84, 0.1), up(a + 0.006, 2.84, 0.1), up(a + 0.006, 3.67, 0.1), up(a - 0.006, 3.67, 0.1)], n);
          }
        });
        m.scope("wipers", () => {
          for (const a of [0.48, 0.88]) {
            block(m, "black", ...sorted(up(s * a, 3.77, 0.05)[0], up(s * a, 3.77, -0.03)[0]), 3.74, 3.8, ...sorted(-e * s * (a - 0.03), -e * s * (a + 0.03)));
            m.rod("black", up(s * a, 3.76, 0.05), up(s * (a - 0.31), 3.27, 0.04), 0.014, 4);
            m.rod("rubber", up(s * (a - 0.31), 3.44, 0.03), up(s * (a - 0.31), 3.06, 0.03), 0.012, 4);
          }
        });
      });
  });
  // along x, the span from depth u0 to u1
  const X = (u0: number, u1: number): [number, number] => sorted(e * (END - u0), e * (END - u1));
  const disc = (mat: string, a: number, y: number, r: number, u0: number, u1: number, k = 10): void => extrude(m, mat, "x", ngon(k, r, Math.PI / k, -e * a, y), X(u0, u1));
  m.scope("lamps", () => {
    // the twin headlight in its plate under the ledge
    const plate = oblong(0, 2.61, 0.235, 0.135);
    extrude(m, "lampRim", "x", plate, X(-VEE - 0.05, -0.05));
    for (const a of [-0.1, 0.1]) {
      disc("black", a, 2.61, 0.088, -VEE - 0.06, -VEE - 0.045, 12);
      disc("lampLed", a, 2.61, 0.07, -VEE - 0.066, -VEE - 0.055, 12);
    }
    // the marker lamps, each in a boxed red panel
    for (const a of [-0.875, 0.875]) {
      const s = Math.sign(a), u = lowU(a);
      disc("lampRim", a, 2.55, 0.095, u - 0.06, u + 0.02, 12);
      disc("lampHead", a, 2.55, 0.075, u - 0.068, u - 0.055, 12);
      disc("lampTail", a, 2.55, 0.03, u - 0.073, u - 0.06, 6);
      // the grab rail under the ledge
      m.rod("irRed", low(s * 0.3, 2.75, 0.06), low(s * 1.0, 2.75, 0.06), 0.013, 5);
      for (const b of [0.3, 1.0]) m.rod("irRed", low(s * b, 2.75, 0), low(s * b, 2.75, 0.06), 0.013, 4);
    }
    // the roof lamp at the brow, in front of the roof box
    block(m, "irRed", ...X(0.08, 0.42), 3.64, 3.87, -0.12, 0.12);
    block(m, "lampRim", ...X(0.05, 0.08), 3.645, 3.865, -0.11, 0.11);
    disc("black", 0, 3.755, 0.088, 0.035, 0.055, 12);
    disc("lampLed", 0, 3.755, 0.07, 0.028, 0.04, 12);
  });
  m.scope("horns", () => {
    for (const [a, y, r, tip] of [[-0.085, 3.985, 0.075, 0.0], [0.1, 4.01, 0.1, -0.06]] as Array<[number, number, number, number]>) {
      const q = (w: number): Ring => ngon(10, w, 0, -e * a, y);
      const at = (u: number): number => e * (END - u);
      const seg = (w0: number, u0: number, w1: number, u1: number): void => {
        if (e > 0) m.sweep("horn", "x", q(w0), at(u0), q(w1), at(u1), false);
        else m.sweep("horn", "x", q(w1), at(u1), q(w0), at(u0), false);
      };
      seg(0.03, 0.38, 0.035, tip + 0.16);
      seg(0.035, tip + 0.16, r, tip);
      poly(m, "lampRim", ngon(10, r * 0.98, 0, -e * a, y).map(([z, yy]): Vec3 => [at(tip + 0.004), yy, z]), front);
      poly(m, "black", ngon(8, r * 0.5, 0, -e * a, y).map(([z, yy]): Vec3 => [at(tip), yy, z]), front);
    }
    block(m, "horn", ...X(0.24, 0.28), 3.86, 4.0, -0.13, 0.13);
  });
  m.scope("face fittings", () => {
    // the flag on the cabinet door, folded over the face's middle
    const flag: Array<[string, number, number]> = [["flagGreen", 2.08, 2.18], ["white", 2.18, 2.28], ["flagSaffron", 2.28, 2.38]];
    for (const [mat, y0, y1] of flag) for (const s of [-1, 1]) poly(m, mat, [low(0, y0, 0.008), low(s * 0.215, y0, 0.008), low(s * 0.215, y1, 0.008), low(0, y1, 0.008)], front);
    disc("flagBlue", 0, 2.23, 0.032, -VEE - 0.014, -VEE - 0.002, 8);
    for (const s of [-1, 1]) {
      // the cabinet's outline, the seam across the face, the step pockets
      const strip = (mat: string, a0: number, a1: number, y0: number, y1: number): void => poly(m, mat, [low(s * a0, y0, 0.004), low(s * a1, y0, 0.004), low(s * a1, y1, 0.004), low(s * a0, y1, 0.004)], front);
      strip("seamRed", 0.425, 0.435, 2.02, 2.42);
      strip("seamRed", 0, 0.435, 2.42, 2.43);
      strip("seamRed", 0, 0.54, 2.0, 2.01);
      strip("seamOrange", 0.56, 1.37, 2.0, 2.01);
      strip("seamOrange", 1.0, 1.1, 1.76, 1.87);
      poly(m, "openings", [low(s * 1.02, 1.78, 0.008), low(s * 1.08, 1.78, 0.008), low(s * 1.08, 1.84, 0.008), low(s * 1.02, 1.84, 0.008)], front);
    }
    // the jumper socket under its little hood
    for (const s of [-1, 1]) poly(m, "irRed", [P(-VEE - 0.12, 1.92, s * 0.13), P(lowU(0.13), 1.92, s * 0.13), P(lowU(0.13), 1.68, s * 0.13)], [0, 0, -e * s]);
    for (const s of [-1, 1]) poly(m, "openings", [P(-VEE - 0.12, 1.918, s * 0.128), P(lowU(0.13), 1.918, s * 0.128), P(lowU(0.13), 1.68, s * 0.128)], [0, 0, e * s]);
    poly(m, "irRed", [P(-VEE - 0.12, 1.92, -0.13), P(-VEE - 0.12, 1.92, 0.13), P(lowU(0.13), 1.92, 0.13), P(-VEE, 1.92, 0), P(lowU(0.13), 1.92, -0.13)], [0, 1, 0]);
    for (const s of [-1, 1]) poly(m, "openings", [low(0, 1.66, 0.006), low(s * 0.12, 1.66, 0.006), low(s * 0.12, 1.915, 0.006), low(0, 1.915, 0.006)], front);
    disc("white", 0, 1.77, 0.078, -VEE - 0.045, -VEE - 0.01);
  });
  m.scope("lettering", () => {
    const text = (t: string, a: number, y: number, height: number, width: number): void => {
      const w = width / (t.length + 0.2 * (t.length - 1)), tw = strokeWidth(t, w, w * 0.2);
      const pts = strokeText(t, a - tw / 2, y, height, w, w * 0.2, false, height * 0.24);
      m.facets("white", pts.map(([p, q]) => low(p, q, 0.01)), front);
    };
    text("WDG4G", -0.865, 2.145, 0.145, 0.6);
    text(l.number, 0.855, 2.145, 0.145, 0.6);
  });
  // the roof box: the big grilles on one side, a small one on the other
  m.scope("roof box", () => {
    const [u0, u1] = e > 0 ? [0.37, 2.1] : [0.32, 1.8];
    const [x0, x1] = X(u0, u1);
    block(m, "irRed", x0 - 0.02, x1 + 0.02, ROOF - 0.02, ROOF + 0.035, -0.66, 0.66);
    block(m, "irRed", x0, x1, ROOF + 0.035, 4.17, -0.56, 0.56);
    block(m, "irRed", x0 - 0.02, x1 + 0.02, 4.17, 4.19, -0.58, 0.58);
    for (const [a, b] of e > 0 ? [[0.52, 1.18], [1.24, 1.9]] : [[0.46, 1.0], [1.06, 1.62]]) {
      const [p, q] = X(a!, b!);
      rectZ(m, "openings", e * 0.566, e, p, q, 3.93, 4.12);
      for (const y of [3.97, 4.02, 4.07]) rectZ(m, "slats", e * 0.57, e, p, q, y, y + 0.02);
    }
    const [p, q] = X(u1 - 0.25, u1 - 0.1);
    rectZ(m, "slats", -e * 0.566, -e, p, q, 3.94, 4.13);
  });
  m.scope("side fittings", () => {
    // two panes, the leaf toward the front standing proud over the other
    const panes: Array<[number, number]> = e > 0 ? [[0.66, 1.23], [1.25, 1.72]] : [[0.56, 1.06], [1.08, 1.42]];
    for (const sd of [-1, 1]) {
      panes.forEach(([a, b], i) => {
        const [x0, x1] = X(a, b), d = i === 0 ? 0.03 : 0.018, y0 = i === 0 ? 2.79 : 2.82, y1 = i === 0 ? 3.48 : 3.45;
        block(m, "lampRim", x0, x1, y0, y1, ...side(sd, h - 0.005, h + d));
        rectZ(m, "glass", sd * (h + d + 0.004), sd, x0 + 0.045, x1 - 0.045, y0 + 0.045, y1 - 0.045);
      });
      const [g0, g1] = X(panes[0]![0] - 0.14, panes[1]![1] + 0.16);
      block(m, "irRed", g0, g1, 3.53, 3.55, ...side(sd, h - 0.005, h + 0.025));
      // the grab iron's seam behind the face's corner block
      const [s0, s1] = X(0.275, 0.285);
      stripedRect(m, sd * (h + 0.004), sd, s0, s1, DECK + 0.02, 2.42, SEAM_MATS);
      const quads = (mat: string, qs: ReadonlyArray<ReadonlyArray<readonly [number, number]>>): void => {
        for (const q of qs) poly(m, mat, q.map(([u, v]): Vec3 => [sd * u, v, sd * (h + 0.006)]), [0, 0, sd]);
      };
      if (e > 0) {
        quads("white", devaText(DIESEL_SHED_ROZA, sd * (END - 1.24), 2.62, 0.115, 1.34, 0.022));
        // the builder's roundel
        const xc = e * (END - 1.21), zz = sd * (h + 0.006);
        poly(m, "white", ngon(16, 0.155, 0, xc, 2.09).map(([x, y]): Vec3 => [x, y, zz]), [0, 0, sd]);
        poly(m, "irOrange", ngon(16, 0.135, 0, xc, 2.09).map(([x, y]): Vec3 => [x, y, zz + sd * 0.003]), [0, 0, sd]);
        poly(m, "white", ngon(16, 0.12, 0, xc, 2.09).map(([x, y]): Vec3 => [x, y, zz + sd * 0.006]), [0, 0, sd]);
        for (const c of [-0.045, 0.045]) {
          const o = ngon(8, 0.042, Math.PI / 8, xc + c, 2.09);
          for (let i = 0; i < 6; i++) { const a = o[i]!, b = o[i + 1]!; m.rod("irOrange", [a[0], a[1], zz + sd * 0.006], [b[0], b[1], zz + sd * 0.006], 0.008, 3, false); }
        }
      } else {
        quads("white", latinText("Diesel Loco Shed Roza", sd * -(END - 1.0), 2.56, 0.1, 1.14, 0.02));
        const num = (t: string, a: number, w: number): void => {
          const cw = w / (t.length + 0.25 * (t.length - 1));
          m.facets("white", strokeText(t, -w / 2, 2.17, 0.11, cw, cw * 0.25, false, 0.024).map(([u, v]): Vec3 => [a + sd * u, v, sd * (h + 0.006)]), [0, 0, sd]);
        };
        num("WDG4G", -(END - 1.0) - sd * 0.32, 0.48);
        num(l.number, -(END - 1.0) + sd * 0.32, 0.48);
      }
    }
  });
}

/** Twice the area of a polygon in (x, y). */
function area(pts: readonly Vec3[]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i]!, q = pts[(i + 1) % pts.length]!; a += p[0] * q[1] - q[0] * p[1]; }
  return Math.abs(a);
}

// ---------------------------------------------------------------------------
// The hood

/** The half width of the leaning wall toward cab 2 at height y. */
const leanZ = (y: number): number => HOOD_HALF + (LEAN.half - HOOD_HALF) * Math.min(1, Math.max(0, (y - LEAN.y0) / (LEAN.y1 - LEAN.y0)));

type Profile = ReadonlyArray<readonly [number, number]>; // [y, half width], foot to roof edge

/** A hood section over x0..x1: its walls in the stripes, its flat roof, and an end wall at each x in `caps`. */
function section(m: MeshBuilder, x0: number, x1: number, prof: Profile, caps: readonly number[]): void {
  for (const sd of [-1, 1])
    for (let i = 1; i < prof.length; i++) {
      const [ya, za] = prof[i - 1]!, [yb, zb] = prof[i]!;
      striped(m, [[x0, ya, sd * za], [x1, ya, sd * za], [x1, yb, sd * zb], [x0, yb, sd * zb]], [0, za - zb + 1e-3, sd]);
    }
  const [yt, zt] = prof[prof.length - 1]!;
  poly(m, "irRoof", [[x0, yt, -zt], [x1, yt, -zt], [x1, yt, zt], [x0, yt, zt]], [0, 1, 0]);
  for (const x of caps)
    for (let i = 1; i < prof.length; i++) {
      const [ya, za] = prof[i - 1]!, [yb, zb] = prof[i]!;
      striped(m, [[x, ya, -za], [x, ya, za], [x, yb, zb], [x, yb, -zb]], [x === x0 ? -1 : 1, 0, 0]);
    }
}

function hood(m: MeshBuilder): void {
  const h = HOOD_HALF, t = HOOD_TOP;
  const inCab1 = END - CAB_LEN.front + 0.05, inCab2 = -END + CAB_LEN.rear - 0.05;
  const seam = (sd: number, zw: number, x: number, y0: number, y1: number, w = 0.012): void => stripedRect(m, sd * (zw + 0.003), sd, x - w / 2, x + w / 2, y0, y1, SEAM_MATS);
  const rail = (sd: number, zw: number, x0: number, x1: number, y: number): void => stripedRect(m, sd * (zw + 0.003), sd, x0, x1, y, y + 0.012, SEAM_MATS);

  // the electrical cabinet behind cab 1, on its raised step
  m.scope("cabinet", () => {
    section(m, 7.2, inCab1, [[DECK, h - 0.02], [t - 0.06, h - 0.02], [t - 0.02, h - 0.06]], []);
    for (const sd of [-1, 1]) {
      const z = sd * CAB_HALF;
      stripedRect(m, z, sd, 7.28, inCab1, DECK, 1.81);
      striped(m, [[7.28, 1.81, sd * 0.7], [inCab1, 1.81, sd * 0.7], [inCab1, 1.81, z], [7.28, 1.81, z]], [0, 1, 0]);
      striped(m, [[7.28, DECK, sd * 0.7], [7.28, DECK, z], [7.28, 1.81, z], [7.28, 1.81, sd * 0.7]], [-1, 0, 0]);
      for (const x of [7.37, 7.92]) seam(sd, h - 0.02, x, 1.84, 3.68);
      rail(sd, h - 0.02, 7.37, 7.92, 3.67);
      rail(sd, h - 0.02, 7.37, 7.92, 2.5);
      for (const y of [2.72, 3.45]) rectZ(m, "openings", sd * (h - 0.014), sd, 7.47, 7.54, y, y + 0.07);
    }
  });
  // the radiator: three openings a side from the lip up to the roof's edge
  m.scope("radiator", () => {
    const z = h + 0.02;
    section(m, 1.85, 7.24, [[DECK, z], [t, z]], [1.85, 7.24]);
    for (const sd of [-1, 1]) {
      m.scope(sd > 0 ? "right openings" : "left openings", () => {
        const bays: Array<[number, number, boolean]> = [[5.96, 7.13, false], [4.94, 5.84, true], [3.99, 4.86, true]];
        for (const [x0, x1, framed] of bays) {
          const f = framed ? 0.065 : 0.03;
          block(m, framed ? "lampRim" : "irFrame", x0, x1, 3.25, t - 0.01, ...side(sd, z - 0.005, z + 0.03));
          rectZ(m, "openings", sd * (z + 0.034), sd, x0 + f, x1 - f, 3.25 + 0.03, t - 0.04);
          const n = Math.round((x1 - x0) / 0.085);
          for (let i = 1; i < n; i++) { const x = x0 + f + ((x1 - x0 - 2 * f) * i) / n; rectZ(m, "slats", sd * (z + 0.038), sd, x - 0.011, x + 0.011, 3.28, t - 0.04); }
        }
      });
      stripedRect(m, sd * (z + 0.035), sd, 3.97, 7.24, 3.14, 3.22);
      striped(m, [[3.97, 3.22, sd * z], [7.24, 3.22, sd * z], [7.24, 3.22, sd * (z + 0.035)], [3.97, 3.22, sd * (z + 0.035)]], [0, 1, 0]);
      for (const x of [6.95, 6.55, 6.2, 5.83, 5.4, 4.98, 4.6, 4.25]) seam(sd, z, x, 1.72, 3.1, x === 5.4 ? 0.03 : 0.012);
      rail(sd, z, 3.97, 7.1, 1.72);
      // the blower cabinet: a tall lid over narrow doors, the two small vents at its edge
      seam(sd, z, 3.93, DECK, t - 0.02, 0.03);
      for (const x of [3.39, 2.28]) seam(sd, z, x, 3.1, 3.74);
      for (const y of [3.1, 3.74]) rail(sd, z, 2.28, 3.39, y);
      for (const x of [3.6, 3.05, 2.6, 2.2]) seam(sd, z, x, 1.74, 3.0);
      rectZ(m, "openings", sd * (z + 0.005), sd, 4.33, 4.55, 2.18, 2.55);
      rectZ(m, "openings", sd * (z + 0.005), sd, 4.05, 4.2, 2.38, 2.75);
    }
    for (const x of [5.0, 6.35])
      m.scope("fan", () => {
        m.prism("irRoof", ngon(18, 0.6, 0, x, 0), t - 0.02, t + 0.03);
        poly(m, "openings", ngon(18, 0.54, 0, x, 0).map(([px, pz]): Vec3 => [px, t + 0.034, pz]), [0, 1, 0]);
        for (let i = -2; i <= 2; i++) { const w = Math.sqrt(0.54 * 0.54 - (i * 0.2) * (i * 0.2)) - 0.02; block(m, "slats", x + i * 0.2 - 0.015, x + i * 0.2 + 0.015, t + 0.03, t + 0.045, -w, w); }
      });
    // the raised stack housing ahead of the radiator, its mouth flush with the lid
    m.scope("exhaust", () => {
      block(m, "irRed", 2.58, 3.52, t - 0.01, 4.0, -0.42, 0.42);
      block(m, "exhaust", 2.78, 3.32, 4.0, 4.02, -0.2, 0.2);
      poly(m, "openings", [[2.84, 4.024, -0.14], [3.26, 4.024, -0.14], [3.26, 4.024, 0.14], [2.84, 4.024, 0.14]], [0, 1, 0]);
      m.emit("smoke", [3.05, 4.03, 0], 0.17);
    });
  });
  // the engine room: round-shouldered, a row of narrow doors under a long lid
  m.scope("engine room", () => {
    section(m, -2.25, 1.9, [[DECK, h], [3.54, h], [3.74, h - 0.05], [3.86, h - 0.15], [3.91, h - 0.3]], []);
    for (const sd of [-1, 1]) {
      rail(sd, h, -2.18, 1.82, 3.53);
      for (const x of [1.8, 0.31, -2.0]) seam(sd, h, x, DECK + 0.02, 3.53, 0.025);
      for (const x of [1.4, 1.02, 0.66, -0.08, -0.46, -0.84, -1.22, -1.6]) seam(sd, h, x, 1.74, 3.46);
      for (const x of [1.21, 0.84, -0.27, -0.65, -1.03, -1.41]) for (const y of [1.8, 3.4]) rectZ(m, "seamRed", sd * (h + 0.004), sd, x - 0.025, x + 0.025, y, y + 0.07);
    }
    for (const x of [0.31, -0.8]) for (const s of [-1, 1]) m.rod("irRoof", [x - 0.12, 3.93, s * 0.3], [x + 0.12, 3.93, s * 0.3], 0.015, 4);
  });
  // toward cab 2: the walls lean out under a deep lid; the dynamic brake overhangs them
  m.scope("filter room", () => {
    section(m, inCab2, -2.2, [[DECK, h], [LEAN.y0, h], [LEAN.y1, LEAN.half], [3.27, 1.01], [3.7, 1.01], [3.85, 0.8]], [-2.2]);
    for (const sd of [-1, 1]) {
      const out: Vec3 = [0, -0.3, sd];
      const on = (x0: number, x1: number, y0: number, y1: number, d: number, mat: string): void => poly(m, mat, [[x0, y0, sd * (leanZ(y0) + d)], [x1, y0, sd * (leanZ(y0) + d)], [x1, y1, sd * (leanZ(y1) + d)], [x0, y1, sd * (leanZ(y1) + d)]], out);
      m.scope(sd > 0 ? "right filters" : "left filters", () => {
        for (const [x0, x1, y0] of [[-4.36, -3.34, 2.86], [-5.44, -4.54, 2.76], [-6.58, -5.66, 2.76], [-7.74, -6.7, 2.76], [-8.12, -7.9, 2.76]] as Array<[number, number, number]>) {
          on(x0, x1, y0, 3.2, 0.008, "openings");
          for (const k of [0.25, 0.5, 0.75]) { const y = y0 + (3.2 - y0) * k; on(x0 + 0.03, x1 - 0.03, y, y + 0.02, 0.012, "slats"); }
        }
      });
      // the doors under them: the right side's slimmer and partly stacked
      m.scope(sd > 0 ? "right louvres" : "left louvres", () => {
        const tall: Array<[number, number]> = sd > 0
          ? [[-3.07, -2.8], [-3.62, -3.34], [-4.08, -3.86], [-5.06, -4.94], [-7.75, -7.5], [-8.4, -8.1]]
          : [[-4.69, -4.44], [-5.56, -5.12], [-7.02, -6.72], [-8.05, -7.74], [-8.5, -8.16]];
        const stacked: Array<[number, number]> = sd > 0 ? [[-4.74, -4.52], [-5.42, -5.18], [-5.98, -5.76], [-7.3, -7.08]] : [[-6.14, -5.88], [-6.5, -6.28]];
        const slot = (x0: number, x1: number, y0: number, y1: number): void => {
          rectZ(m, "openings", sd * (h + 0.006), sd, x0, x1, y0, y1);
          const n = Math.max(1, Math.round((x1 - x0) / 0.11));
          for (let i = 1; i <= n; i++) { const x = x0 + ((x1 - x0) * (i - 0.5)) / n; rectZ(m, "slats", sd * (h + 0.01), sd, x - 0.014, x + 0.014, y0, y1); }
        };
        for (const [x0, x1] of tall) slot(x0, x1, sd > 0 && x0 > -4.2 ? 1.93 : 1.74, 2.56);
        for (const [x0, x1] of stacked) { slot(x0, x1, 1.74, 2.11); slot(x0, x1, 2.17, 2.56); }
      });
      if (sd < 0) { for (const x of [-3.62, -4.24]) seam(sd, h, x, 1.8, 2.68); rail(sd, h, -4.24, -3.62, 1.8); rail(sd, h, -4.24, -3.62, 2.66); }
      for (const x of sd > 0 ? [-2.7, -3.2, -3.74, -4.2, -6.7] : [-2.75, -3.2, -4.9, -5.75, -6.62, -7.3]) seam(sd, h, x, 1.7, 2.66);
      for (const x of [-5.1, -6.64, -7.8]) stripedRect(m, sd * 1.013, sd, x - 0.008, x + 0.008, 3.29, 3.68, SEAM_MATS);
    }
    // the dynamic brake's housing: deep wings with an undercut foot, the grid outlets on its roof
    m.scope("dynamic brake", () => {
      const a = -5.0, b = -2.22;
      section(m, a, b, [[3.3, 1.005], [3.42, 1.14], [3.72, 1.14], [3.95, 0.72]], [a, b]);
      for (const sd of [-1, 1]) poly(m, "seamRed", [[a, 3.3, sd * 0.95], [b, 3.3, sd * 0.95], [b, 3.3, sd * 1.005], [a, 3.3, sd * 1.005]], [0, -1, 0]);
      block(m, "irRoof", -4.75, -3.3, 3.94, 4.03, -0.6, 0.6);
      for (const x of [-4.38, -3.67]) {
        poly(m, "openings", ngon(14, 0.31, 0, x, 0).map(([px, pz]): Vec3 => [px, 4.034, pz]), [0, 1, 0]);
        m.prism("slats", ngon(8, 0.09, 0, x, 0), 4.03, 4.05);
      }
    });
    for (const x of [-6.0, -7.4]) block(m, "irRoof", x - 0.5, x + 0.5, 3.84, 3.89, -0.55, 0.55);
  });
  m.scope("lettering", () => {
    const z = h + 0.008;
    for (const q of latinText("Indian Railways", 0.12, 2.94, 0.44, 2.55, 0.056)) poly(m, "white", q.map(([u, v]): Vec3 => [-u, v, -z]), [0, 0, -1]);
    for (const q of devanagariWords([BHARATIYA, RAIL], -0.1, 3.2, 0.34, 0.065, 1.28, 0.6)) poly(m, "white", q.map(([u, v]): Vec3 => [u, v, z]), [0, 0, 1]);
  });
}

/** The handrails: one pipe at breast height on flat posts bolted to the sill, its ends bent out and down beside the steps. */
function walkways(m: MeshBuilder): void {
  const z = CAB_HALF - 0.02, out = CAB_HALF + 0.07, y = 2.58, yHigh = 2.85;
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right rail" : "left rail", () => {
      const pipe = (pts: ReadonlyArray<readonly [number, number, number]>): void => {
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1]!, b = pts[i]!;
          m.rod("irRail", [a[0], a[1], sd * a[2]], [b[0], b[1], sd * b[2]], 0.024, 6, i === 1 || i === pts.length - 1);
        }
      };
      pipe([[END - CAB_LEN.front - 0.2, yHigh, z], [7.2, yHigh, z], [7.06, y, z], [6.14, y, z], [6.06, 2.05, out], [6.06, 1.28, out]]);
      pipe([[5.58, 1.28, out], [5.58, 2.05, out], [5.64, y, z], [-5.74, y, z], [-5.92, 2.05, out], [-5.92, 1.28, out]]);
      pipe([[-6.33, 1.28, out], [-6.33, 2.05, out], [-6.22, y, z], [-END + CAB_LEN.rear + 0.06, y, z]]);
      const post = (x: number, y0: number, y1: number): void => block(m, "irRail", x - 0.045, x + 0.045, y0, y1, ...side(sd, CAB_HALF + 0.013, CAB_HALF + 0.035));
      for (const x of [8.33, 7.57]) post(x, DECK, yHigh - 0.01);
      for (const x of [6.49, 5.22, 3.2, 1.16, -0.9, -2.25, -4.07, -5.55, -6.53, -8.03, -8.72]) post(x, 1.44, y - 0.01);
      block(m, "irRail", 8.3, 8.56, 2.49, 2.59, ...side(sd, CAB_HALF - 0.05, CAB_HALF + 0.011));
      for (const x of [5.82, -6.12]) {
        block(m, "irRail", x - 0.24, x + 0.2, 1.25, 1.28, ...side(sd, 1.16, CAB_HALF + 0.09));
        for (const d of [-0.2, 0.16]) block(m, "irFrame", x + d - 0.015, x + d + 0.015, 1.27, SILL_BOTTOM, ...side(sd, 1.18, 1.22));
      }
      // the white data plates along the sill
      for (const x of [9.7, 7.4, 6.85, 2.4, 0.2, -3.0, -6.9]) rectZ(m, "irRail", sd * (CAB_HALF + 0.016), sd, x, x + 0.2, 1.52, 1.58);
    });
}

/**
 * The bogie under cab e: a deep continuous side beam with its flange, reaching further
 * toward the middle than toward the cab; at every axle a casting hung from the beam with
 * a spring seat and two coil springs, the radius arms and brake gear between them, the
 * damper over each journal, and the crew's ladder under the walkway's steps.
 */
function truck(m: MeshBuilder, e: number): void {
  m.bogie(() => {
    const N = 20, T = BOGIE, xc = e * BOGIE_CENTRE;
    const ay = T.wheelR * Math.cos(Math.PI / N);
    const [b0, b1] = T.beam, [z0, z1] = T.z;
    const X = (a: number, b: number): [number, number] => sorted(xc + e * a, xc + e * b); // along, outward positive
    for (const dx of T.axles)
      m.scope("wheelset", () => {
        const x = xc + dx;
        const axle = ngon(8, 0.08, 0, x, ay);
        m.sweep("wheelDisc", "z", axle, -0.95, axle, 0.95);
        for (const s of [-1, 1]) {
          extrude(m, "tyreWorn", "z", ngon(N, T.wheelR, Math.PI / N, x, ay), side(s, 0.665, 0.8));
          extrude(m, "wheelDisc", "z", ngon(16, T.wheelR * 0.84, 0, x, ay), side(s, 0.8, 0.82));
        }
      });
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right side frame" : "left side frame", () => {
        block(m, "irFrame", ...X(-T.inner, T.outer), b0 + 0.03, b1, ...side(s, z0, z1));
        block(m, "bogieCast", ...X(-T.inner - 0.02, T.outer + 0.02), b0, b0 + 0.03, ...side(s, z0 - 0.01, z1 + 0.05));
        block(m, "bogieCast", ...X(-T.inner, T.outer), b1, b1 + 0.025, ...side(s, z0, z1 + 0.03));
        // the legs at the ends and the brake gear filling the gaps between the wheels
        block(m, "irFrame", ...X(T.outer - 0.1, T.outer + 0.02), 0.3, b0, ...side(s, z0, z1));
        block(m, "irFrame", ...X(-T.inner + 0.05, -T.inner + 0.3), 0.42, b0, ...side(s, z0, z1));
        for (const c of [-0.95, 0.95]) {
          block(m, "irBlack", xc + c - 0.38, xc + c + 0.38, 0.36, b0, ...side(s, 0.84, z0 + 0.04));
          block(m, "irFrame", xc + c - 0.1, xc + c + 0.1, 0.34, b0, ...side(s, z0 + 0.04, z1 + 0.02));
        }
        block(m, "irBlack", ...X(-T.inner + 0.3, -2.46), 0.42, b0, ...side(s, 0.84, z0 + 0.04));
        for (const dx of T.axles) {
          const x = xc + dx;
          // the journal's casting: its box, the seat across both springs, the cap over the axle end
          block(m, "bogieCast", x - 0.15, x + 0.15, 0.4, b0 + 0.02, ...side(s, 0.9, z1 + 0.06));
          block(m, "bogieCast", x - 0.5, x + 0.5, 0.38, 0.45, ...side(s, 0.93, z1 + 0.03));
          extrude(m, "bogieCast", "z", ngon(8, 0.1, Math.PI / 8, x, ay), side(s, z1 + 0.06, z1 + 0.1));
          for (const d of [-0.33, 0.33]) coil(m, "spring", x + d, s * (z0 + 0.11), 0.45, b0, 0.078, 3, 7);
          // the vertical damper standing over the beam
          block(m, "bogieCast", x - 0.1, x + 0.1, b0 - 0.06, b1 + 0.045, ...side(s, z1, z1 + 0.075));
          // the radius arm back to the frame's bracket
          block(m, "bogieCast", ...sorted(x + e * -0.5, x + e * -0.84), 0.47, 0.56, ...side(s, 1.02, 1.1));
        }
        // the ladder under the walkway's steps
        m.scope("ladder", () => {
          for (const d of [-0.16, 0.16]) block(m, "irFrame", ...X(-0.91 + d - 0.025, -0.91 + d + 0.025), 0.24, 1.0, ...side(s, z1 + 0.06, z1 + 0.12));
          for (const y of [0.25, 0.5, 0.78]) block(m, "bogieCast", ...X(-1.05, -0.77), y, y + 0.03, ...side(s, z1 + 0.03, z1 + 0.13));
        });
        // the air pipe along the beam
        m.rod("irFrame", [X(-2.6, 2.2)[0], b1 + 0.045, s * 1.03], [X(-2.6, 2.2)[1], b1 + 0.045, s * 1.03], 0.02, 5);
      });
    m.scope("transoms", () => {
      for (const c of [-0.95, 0.95]) block(m, "irBlack", xc + c - 0.12, xc + c + 0.12, 0.72, b1 - 0.02, -z0, z0);
      block(m, "irBlack", xc - 0.3, xc + 0.3, b1 - 0.02, 1.12, -0.5, 0.5);
      for (const dx of T.axles) {
        const motor = ngon(8, 0.27, 0, xc + dx + (dx * e > 1 ? -e * 0.52 : e * 0.52), ay + 0.05);
        m.sweep("irBlack", "z", motor, -0.55, motor, 0.55);
      }
    });
  });
}

function underframe(m: MeshBuilder): void {
  const t = TANK;
  m.scope("fuel tank", () => {
    // its flanks upright, its belly drawn in
    const q = (half: number): Ring => [[-(half - 0.3), t.y0], [half - 0.3, t.y0], [half, t.y0 + 0.24], [half, 1.07], [-half, 1.07], [-half, t.y0 + 0.24]];
    m.sweep("irFrame", "x", q(t.half), t.x0, q(t.half), t.x1);
    for (const sd of [-1, 1]) rectZ(m, "hazard", sd * (t.half + 0.005), sd, 0.62, 0.67, 0.68, 0.98);
    block(m, "irBlack", t.x0 + 0.2, t.x1 - 0.2, 1.07, 1.14, -1.0, 1.0);
  });
  // the right side carries two ventilated battery boxes over the tank's shoulder
  m.scope("battery boxes", () => {
    for (const [x0, x1] of [[-2.08, 0.04], [0.7, 2.9]] as Array<[number, number]>) {
      block(m, "irFrame", x0, x1, 0.82, 1.27, t.half - 0.35, t.half + 0.08);
      for (const c of [0.27, 0.73]) for (const y of [0.9, 1.0, 1.13, 1.19]) rectZ(m, "slats", t.half + 0.085, 1, x0 + (x1 - x0) * c - 0.22, x0 + (x1 - x0) * c + 0.22, y, y + 0.025);
    }
  });
  m.scope("air reservoirs", () => {
    for (const x of [-3.05, -2.46]) {
      const r = ngon(12, 0.24, 0, x, 0.78), d = ngon(12, 0.13, 0, x, 0.78);
      m.sweep("tank", "z", r, -0.95, r, 1.06);
      m.sweep("tank", "z", r, 1.06, d, 1.15);
    }
  });
  // the left side's air dryer in its pale case, and its valves
  m.scope("air dryer", () => {
    block(m, "irBlack", -3.55, -2.0, 1.0, 1.2, -1.15, -0.5);
    for (const x of [-2.16, -2.4]) m.prism("lampRim", ngon(8, 0.1, Math.PI / 8, x, -1.17), 0.84, 1.3);
    block(m, "irFrame", -2.58, -1.98, 1.3, 1.36, -1.3, -1.0);
    for (const x of [-2.75, -3.05]) block(m, "irFrame", x - 0.1, x + 0.1, 0.6, 1.02, -1.18, -1.0);
  });
  m.scope("equipment", () => {
    block(m, "irBlack", t.x1 + 0.06, 3.62, 0.55, 1.13, -0.95, 0.95);
    block(m, "irBlack", -3.62, t.x0 - 0.02, 0.9, 1.13, -0.92, 0.92);
  });
}

// ---------------------------------------------------------------------------
// The distant model

/** The red stripes as x ranges at height y of the body, for the LOD's side paint. */
function lodStripes(x0: number, x1: number, y: number): Array<{ x0: number; x1: number; side: readonly LodBand[] }> {
  const out: Array<{ x0: number; x1: number; side: readonly LodBand[] }> = [];
  const shift = K * (y - DECK);
  for (let i = 1; i <= STRIPES.length; i += 2) {
    const a = Math.max(x0, STRIPES[i - 1]! - shift), b = i < STRIPES.length ? Math.min(x1, STRIPES[i]! - shift) : x1;
    if (b > a) out.push({ x0: a, x1: b, side: [[0, 9, "irRed"]] });
  }
  return out;
}

export function buildWdg4gLod(l: Wdg4gLivery, budget = 100): MeshBuilder {
  const mid = 2.75;
  // the radiator room is a shell of its own, so that its openings' foot cuts no other stripe
  const x0 = -END + CAB_LEN.rear, x1 = END - CAB_LEN.front, rad0 = STRIPES[4]! - K * (mid - DECK), rad1 = STRIPES[5]! - K * (mid - DECK);
  const hoodShell = (a: number, b: number, side: readonly LodBand[], cabs: LodShell["cabs"]): LodShell => ({
    y0: DECK, xc: (a + b) / 2, tip: [[DECK, (b - a) / 2], [HOOD_TOP, (b - a) / 2]], hw: [[DECK, HOOD_HALF], [HOOD_TOP, HOOD_HALF]],
    side, cabs, roof: "irRoof", ends: [],
  });
  // the cabs: upright sides up to the eaves, the front raked back over them
  const cabShell = (e: number): LodShell => {
    const len = (e > 0 ? CAB_LEN.front : CAB_LEN.rear) + VEE / 2, half = len / 2, xc = e * (END + VEE / 2 - half), top = (EAVES + ROOF) / 2;
    return {
      y0: DECK, xc, tip: [[DECK, half], [top, half - 0.12]],
      hw: [[DECK, CAB_HALF], [top, CAB_HALF - 0.1]],
      // each side in the colour that covers most of it
      side: [[DECK, top, e > 0 ? "irOrange" : "irRed"]], end: [[DECK, 2.35, "irOrange"], [2.35, top, "irRed"]], roof: "irRed",
      endWindows: [{ u: [-1.3, 1.3] as const, y: [2.88, 3.62] as const, mat: LOD_GLASS, ends: [e], optional: LATE }],
    };
  };
  const boxes: LocoBox[] = [
    { name: "frame", mat: "irBlack", x: [-BEAM_FACE, BEAM_FACE], y: [1.13, DECK], w: CAB_HALF },
    { name: "fuel tank", mat: "irBlack", x: [TANK.x0, TANK.x1], y: [TANK.y0, 1.13], w: TANK.half, top: false, optional: 35 },
    { name: "dynamic brake", mat: "irRed", x: [-5, -2.22], y: [3.3, 3.95], w: [1.14, 0.9], optional: 25 },
    ...[-1, 1].map((e): LocoBox => ({ name: "buffer beam", mat: "irBlack", x: e > 0 ? [BEAM_FACE - 0.3, BEAM_FACE] : [-BEAM_FACE, -BEAM_FACE + 0.3], y: [0.16, 1.13], w: 1.25, top: false, optional: 30 })),
    ...[-1, 1].map((e): LocoBox => ({ name: "roof box", mat: "irRed", x: e > 0 ? [8.7, 10.43] : [-10.48, -9], y: [ROOF - 0.02, 4.19], w: 0.58, optional: 28 })),
  ];
  return locoLod({
    palette: palette(l),
    shells: [
      hoodShell(x0, rad0, [[DECK, HOOD_TOP, "irOrange"]], lodStripes(x0, rad0, mid)),
      hoodShell(rad0, rad1, [[DECK, 3.25, "irRed"], [3.25, HOOD_TOP, "openings"]], []),
      hoodShell(rad1, x1, [[DECK, HOOD_TOP, "irOrange"]], []),
      cabShell(1), cabShell(-1),
    ],
    boxes,
    gear: [-1, 1].map((e) => ({ xc: e * (BOGIE_CENTRE - 0.2), half: 2.7, top: 1.05 })),
  }, budget);
}
