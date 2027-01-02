// The North American streamlined carbodies: the EMD F7 (1949; emdF7.ts), the GE
// P42DC "Genesis" (1996; usP42dc.ts), the Siemens "Charger" (usAlc42.ts), the Pennsylvania
// Railroad's GG1 electric (1935; usGg1.ts) and the first Acela Express (2000) with its
// coaches and train. Drawn at their real size (the US loading gauge,
// loadingGauge.ts) on the carbody kit (carbodyKit.ts): each body is lofted
// through slices from its nose tables. Registered in generate.ts as one family:
// a design's JS model imports its builder by name from this module.
// See docs/models/us-carbodies.md.

import { type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import { MeshBuilder as Builder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { DIESEL_LOCO_CATALOG, ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { bogie, paint, type BogieSpec } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { cross, unit as norm, type Pt } from "./sliceLoft.ts";
import { crownPoint, halfSlice, sideDecal, sideLettering, sidePanel, sliceCabin, type SliceBody, type SliceDoorway } from "./sliceBody.ts";
import { openable, plugMove } from "./doors.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE, bandPainter, carbody, carbodyShell, faceLamps, type CarbodySpec, type Painter } from "./carbodyKit.ts";
import { knuckleCoupler } from "./usHoodKit.ts";
import { EMU_CATALOG, enumParam } from "./emuParts.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { LOD_GLASS, type LodBand, type LodPart } from "./lodKit.ts";
import { bogieParts, fitUnit, type UnitBody } from "./lodUnits.ts";
export { emdF7, emdF7Lod } from "./emdF7.ts";
export { ACELA_CARS, ACELA_LENGTH, ACELA_PARAMS, acela, acelaLength, acelaLod, acelaTrain, type AcelaCar, type AcelaSlot, type AcelaUnit } from "./amtrakAcela.ts";
import { ACELA_PARAMS, acela, acelaGame, acelaLod } from "./amtrakAcela.ts";
import { F7_PARAMS, emdF7, emdF7Lod, f7Game } from "./emdF7.ts";
export { emdF40ph, emdF40phLod } from "./usF40ph.ts";
import { F40_PARAMS, emdF40ph, emdF40phLod } from "./usF40ph.ts";
export { geP42dc, geP42dcLod } from "./usP42dc.ts";
import { P42_PARAMS, geP42dc, geP42dcLod } from "./usP42dc.ts";
export { siemensAlc42, siemensAlc42Lod } from "./usAlc42.ts";
import { ALC_PARAMS, siemensAlc42, siemensAlc42Lod } from "./usAlc42.ts";
export { prrGg1, prrGg1Lod } from "./usGg1.ts";
import { GG1_PARAMS, prrGg1, prrGg1Lod } from "./usGg1.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;
const COUPLER_Y = 0.88;
/** A door leaf inside its frame. */
const LEAF_INSET = 0.02;

// ---------------------------------------------------------------------------
// Shared fittings

/** The first d (from the +X tip) at which the body's centre line reaches height y: where a lamp on the nose stands. */
function noseD(b: SliceBody, y: number, rear = false): number {
  for (let k = 0; k <= 400; k++) {
    const d = k * 0.01;
    const dd = rear ? b.length - d : d;
    if (b.B(dd) <= y && b.C(dd) >= y) return d;
  }
  return 0;
}

/**
 * A round lamp on the crown of the nose at half width |z| (side sign(z)), where
 * the crown reaches height y, turned from the surface toward the front: its
 * housing and lens.
 */
export function crownLamp(m: MeshBuilder, b: SliceBody, X: (d: number) => number, z: number, y: number, r: number, lens: string, sides = 12): void {
  const s = z < 0 ? -1 : 1;
  const zz = Math.abs(z);
  const f = (d: number, w: number) => crownPoint(b, d, w)[1];
  let d = 0;
  while (d < b.length / 2 && f(d, zz) < y) d += 0.005;
  const e = Math.sign(X(0) - X(1));
  const h = 0.02;
  const n0 = norm([e * (f(d + h, zz) - f(d - h, zz)) / (2 * h), 1, -s * (f(d, zz + h) - f(d, zz - h)) / (2 * h)]);
  const n = norm([n0[0] + e * 0.6, n0[1], n0[2]]);
  const base: Vec3 = [X(d), f(d, zz), s * zz];
  const u = norm(cross([0, 1, 0], n));
  const v = norm(cross(n, u));
  // the tilted disc's upper rim clears the surface rising behind it
  const out = 0.02 + r * 0.45;
  const ring = (rr: number, o: number): Vec3[] => Array.from({ length: sides }, (_, i) => {
    const a = (2 * Math.PI * i) / sides;
    return [0, 1, 2].map((k) => base[k]! + n[k]! * o + u[k]! * rr * Math.cos(a) + v[k]! * rr * Math.sin(a)) as Vec3;
  });
  m.slab("black", ring(r + 0.03, out), n.map((c) => -c * (out + 0.12)) as Vec3);
  m.slab(lens, ring(r, out + 0.01), n.map((c) => -c * 0.01) as Vec3);
}

/** A grille panel on the side: its frame and slats. */
function sideGrille(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number, y0: number, y1: number, vertical = false): void {
  sidePanel(m, b, X, s, "grille", d0, d1, y0, y1, 0.006, 0.02);
  if (vertical) for (let d = d0 + 0.08; d < d1 - 0.05; d += 0.12) sidePanel(m, b, X, s, "louvre", d, d + 0.04, y0 + 0.05, y1 - 0.05, 0.01, 0.004);
  else for (let y = y0 + 0.06; y < y1 - 0.04; y += 0.09) sidePanel(m, b, X, s, "louvre", d0 + 0.05, d1 - 0.05, y, y + 0.035, 0.01, 0.004);
}

/** A US truck (the diesel toolkit's bogie) at model x. */
function truck(m: MeshBuilder, x: number, spec: BogieSpec): void {
  bogie(m, x, spec);
}

const truckSpec = (axles: number[], wheelR: number, frameHalf: number, bolster: number): BogieSpec => ({
  axles, wheelR, frameHalf, frameTop: wheelR + 0.48, frameBottom: wheelR + 0.1, frameZ: [0.92, 1.06], primary: "coil",
  secondary: axles.length > 2 ? [-1.0, 1.0] : [-0.45, 0.45], secondaryZ: 1.12, bolster,
});

/** A livery of a carbody: horizontal bands over the side, a nose field, decals and lettering. */
export interface CarbodyLivery {
  title: string;
  palette: Record<string, MaterialSpec>;
  /** Side paint by height (the faces between the skirt and the shoulder), bottom up. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  roof: string;
  skirt: string;
  under: string;
  /** The nose painted over to this d from the tip (both tips of a double-ended body), up to `maxY`. */
  nose?: { d: number; mat: string; maxY?: number };
  /** Lettering along the sides: text, d of its centre, foot height, letter height, paint. */
  lettering?: { text: string; d: number; y: number; h: number; mat: string };
  number: string;
  numberMat: string;
  /** Extra decals on each side (a warbonnet's band, a GG1's pinstripes). */
  decals?: (m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number) => void;
}

/** The livery's edges: the band boundaries between belly and shoulder. */
const edgesOf = (l: CarbodyLivery, Y: number, S: number): number[] => [...new Set(l.bands.flatMap(([a, b]) => [a, b]))].filter((y) => y > Y + 0.01 && y < S - 0.01).sort((a, b) => a - b);

/** A strip decal along the side from d0 to d1 whose foot and head follow lo(d) and hi(d). */
function stripDecal(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, d0: number, d1: number, lo: (d: number) => number, hi: (d: number) => number, proud: number, n = 16): void {
  const tris: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [a, c] = [d0 + ((d1 - d0) * i) / n, d0 + ((d1 - d0) * (i + 1)) / n];
    if (hi(a) - lo(a) < 1e-4 && hi(c) - lo(c) < 1e-4) continue;
    tris.push([a, lo(a)], [c, lo(c)], [c, hi(c)], [a, lo(a)], [c, hi(c)], [a, hi(a)]);
  }
  if (tris.length) sideDecal(m, b, X, s, mat, tris, proud);
}

// ---------------------------------------------------------------------------
// Amtrak Superliner: the bi-level long-distance car (1979), coach and sleeper
//
// Measured on photographs (assets/amtrak-superliner/SOURCES.md): coach 34515
// side-on (a projective fit over its body ends and truck centres), the sleeper
// in photo-superliner-48142611.jpg, the end of coach 34122 and the ends of
// sleepers 32112 and 32038. Places along the car are given as u, metres from
// the car's middle toward its +X end (the end with the big air-conditioning
// grille on the right side); heights over the rail.

export type SuperlinerUnit = "coach" | "sleeper";
export const SUPERLINER_PARAMS: readonly ParamSpec[] = [enumParam("unit", "Car", { coach: "Coach", sleeper: "Sleeper" })];
export const SUPERLINER_LENGTH = ft(85);
const SL_GAP = 0.35;
const SL_BODY = SUPERLINER_LENGTH - 2 * SL_GAP;
const SL_TRUCKS = ft(59, 6);
/** d (metres back from the body's +X end) of a place u from the car's middle. */
const slD = (u: number) => SL_BODY / 2 - u;
const SL_PAL = {
  slSilver: paint("#c3c7cb", 0.3), slRed: paint("#c0222c"), slBlue: paint("#24407a"), slDark: paint("#2a2c2f", 0.85),
  slFlute: paint("#7b8086", 0.4), slWhite: paint("#f4f4f2", 0.5), slMarker: paint("#b3121c", 0.3), slEnd: paint("#a9adb1", 0.4),
};
/**
 * Phase IVb: stainless steel, the red line under the lower deck's windows, and
 * under the upper deck's windows two red pinstripes over the blue band.
 */
const SL_BANDS: ReadonlyArray<readonly [number, number, string]> = [
  [0, 0.96, "slSilver"], [0.96, 1.0, "slRed"], [1.0, 2.4, "slSilver"], [2.4, 2.6, "slBlue"], [2.6, 2.64, "slSilver"],
  [2.64, 2.675, "slRed"], [2.675, 2.71, "slSilver"], [2.71, 2.745, "slRed"], [2.745, 9, "slSilver"],
];
/** The two decks' window sills and heads; the plug door's sill and head and its narrow window. */
const SL_UPPER: [number, number] = [3.36, 4.13];
const SL_LOWER: [number, number] = [1.08, 1.8];
const SL_DOOR_Y: [number, number] = [0.3, 2.26];
/** The low floor between the trucks: its side reaches down to 0.25 m from u -7.25 (clear of the -X truck's inner wheel, at -7.32) to 6.6; over the trucks the body ends at 0.88 m. */
const SL_DROP: [number, number] = [-7.25, 6.6];
const SL_FLOOR = 0.88;
const SL_END: NonNullable<CarbodySpec["front"]> = { len: 0.15, tip: 0.9, power: 2, C: [], S: [] };
const SL_SPEC: CarbodySpec = {
  length: SL_BODY, W: 1.55, Y: 0.92, S: 4.25, C: 4.93, lean: 0.97, arc: 8, roofPower: 3.2, B: 0.25, wl: 1.546, A: SL_FLOOR, wa: 1.548,
  front: SL_END, rear: SL_END, noseStep: 0.05,
  cuts: [[0, slD(SL_DROP[1])], [slD(SL_DROP[0]), SL_BODY]], cutRadius: 0.15,
  edges: [], step: 2.0,
};

type Span = [number, number];
/** A row of n windows w wide at the given pitch, centred at u = c (spans of u, ascending). */
const slRow = (c: number, n: number, w: number, pitch: number): Span[] =>
  Array.from({ length: n }, (_, i): Span => { const m = c + (i - (n - 1) / 2) * pitch; return [m - w / 2, m + w / 2]; });

interface SlSide {
  /** Upper and lower windows (u spans) and whether each has a centre mullion. */
  upper: Array<{ u: Span; mullion: boolean }>;
  lower: Array<{ u: Span; mullion: boolean }>;
  /** The big air-conditioning grille, a narrow vertical louvre, equipment lockers (u spans). */
  grille?: Span;
  louvre?: Span;
  lockers: Span[];
}
interface SlLayout { door: Span; sides: Record<1 | -1, SlSide> }

const pane = (u: Span, minMullion = 1.2) => ({ u, mullion: u[1] - u[0] >= minMullion });

/**
 * The window, door and grille layout of each car and side. The right side (+Z)
 * is the photographed one; the left side's upper and lower windows stand at the
 * same places (seats or rooms on both sides of the aisle), its end carries the
 * narrow louvre and lockers instead of the big grille.
 */
function superlinerLayout(u: SuperlinerUnit): SlLayout {
  if (u === "coach") {
    // coach 34515: 11 paired windows upstairs, 1.62 m wide at a 1.97 m pitch; downstairs
    // a narrow window and two pairs under the 3rd to 5th, the door 2.1 m on
    const upper = slRow(0.24, 11, 1.62, 1.97);
    const lower: Span[] = [[upper[2]![1] - 0.75, upper[2]![1]], upper[3]!, upper[4]!];
    const door: Span = [upper[4]![1] + 2.1, upper[4]![1] + 3.3];
    // six narrow locker doors over the -X truck (34515)
    const lockers: Span[] = Array.from({ length: 6 }, (_, i): Span => [-12.35 + i * 0.69, -11.71 + i * 0.69]);
    const side = (right: boolean): SlSide => ({
      upper: upper.map((s) => pane(s)), lower: lower.map((s) => pane(s)),
      ...(right ? { grille: [9.8, 11.5] as Span } : { louvre: [10.75, 11.1] as Span }),
      lockers: right ? lockers : [...lockers, [11.2, 12.3] as Span],
    });
    return { door, sides: { 1: side(true), [-1]: side(false) } as Record<1 | -1, SlSide> };
  }
  // the sleeper: five roomettes toward -X (1.42 m windows, 1.8 m pitch), the
  // stairwell's narrow window, five bedrooms toward +X (1.66 m, 2.22 m pitch);
  // on the left side the corridor along the bedrooms has narrower windows
  const roomettes = slRow(-6.9, 5, 1.42, 1.8);
  const bedrooms = slRow(5.19, 5, 1.66, 2.22);
  const stair: Span = [-1.25, -0.5];
  const corridor = bedrooms.map(([a, b]): Span => [(a + b) / 2 - 0.5, (a + b) / 2 + 0.5]);
  const lower: Span[] = [[roomettes[2]![1] - 0.62, roomettes[2]![1]], roomettes[3]!, roomettes[4]!];
  const lockers: Span[] = [[-12.35, -11.0], [-10.95, -9.6]];
  return {
    door: [-0.15, 0.95],
    sides: {
      1: { upper: [...roomettes, stair, ...bedrooms].map((s) => pane(s)), lower: [...lower, [4.17, 4.94] as Span].map((s) => pane(s)), grille: [9.6, 11.35], lockers },
      [-1]: { upper: [...roomettes, stair, ...corridor].map((s) => pane(s)), lower: lower.map((s) => pane(s)), louvre: [10.75, 11.1], lockers: [...lockers, [11.2, 12.3]] },
    } as Record<1 | -1, SlSide>,
  };
}

/** The half width of the slice at d at height y (its outline's widest crossing). */
function slHalf(b: SliceBody, d: number, y: number): number {
  const h = halfSlice(b, d);
  let best = 0;
  for (let i = 0; i + 1 < h.length; i++) {
    const [[za, ya], [zb, yb]] = [h[i]!, h[i + 1]!];
    if (y < Math.min(ya, yb) - 1e-9 || y > Math.max(ya, yb) + 1e-9) continue;
    best = Math.max(best, Math.abs(yb - ya) < 1e-12 ? Math.max(za, zb) : za + ((zb - za) * (y - ya)) / (yb - ya));
  }
  return best;
}

/** A flat strip on the side's skin (the side, the lower body or the low floor's skirt) over u0..u1 and y0..y1. */
function slStrip(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, u0: number, u1: number, y0: number, y1: number, proud = 0.004): void {
  const dm = slD((u0 + u1) / 2);
  const [z0, z1] = [slHalf(b, dm, y0) + proud, slHalf(b, dm, y1) + proud];
  const [xa, xb] = [X(slD(u0)), X(slD(u1))];
  m.facets(mat, [[xa, y0, s * z0], [xb, y0, s * z0], [xb, y1, s * z1], [xa, y0, s * z0], [xb, y1, s * z1], [xa, y1, s * z1]], [0, 0, s]);
}

/** A rounded rectangle in (u, y), corner radius r, three points a corner; clockwise from the lower left as seen in (u, y). */
function slRounded(u0: number, u1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [];
  const corners: Array<[number, number, number]> = [[u0 + r, y0 + r, Math.PI], [u1 - r, y0 + r, 1.5 * Math.PI], [u1 - r, y1 - r, 0], [u0 + r, y1 - r, 0.5 * Math.PI]];
  for (const [cu, cy, a0] of corners)
    for (let k = 0; k <= 2; k++) {
      const a = a0 + (k / 2) * (Math.PI / 2);
      out.push([cu + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  return out;
}

/** The side at height y of the slice at d on side s: its z and outward normal (sliceBody.ts sideAt). */
function slSideAt(b: SliceBody, d: number, y: number, s: number): { z: number; n: Vec3 } {
  const [Y, S, w] = [b.Y(d), b.S(d), b.w(d)];
  const lean = (w * (1 - b.lean)) / (S - Y);
  return { z: s * w * (1 - ((1 - b.lean) * (y - Y)) / (S - Y)), n: norm([0, lean, s]) };
}
const slMul = (v: Vec3, k: number): Vec3 => [v[0] * k, v[1] * k, v[2] * k];

/** Points (u, y) on the side at d's slice, proud off it. */
const slOnSide = (b: SliceBody, X: (d: number) => number, s: number, pts: Pt[], proud: number): Vec3[] =>
  pts.map(([u, y]): Vec3 => {
    const q = slSideAt(b, slD(u), y, s);
    return [X(slD(u)) + q.n[0] * proud, y + q.n[1] * proud, q.z + q.n[2] * proud];
  });

/** A window with rounded corners: its dark frame sunk into the side, the glass and, on a wide one, the centre mullion. */
function slWindow(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, [u0, u1]: Span, [y0, y1]: [number, number], mullion: boolean): void {
  const n = slSideAt(b, slD((u0 + u1) / 2), (y0 + y1) / 2, s).n;
  m.slab("slDark", slOnSide(b, X, s, slRounded(u0, u1, y0, y1, 0.1), 0.006), slMul(n, -0.03));
  const glass = slOnSide(b, X, s, slRounded(u0 + 0.045, u1 - 0.045, y0 + 0.045, y1 - 0.045, 0.07), 0.01);
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < glass.length; i++) tris.push(glass[0]!, glass[i]!, glass[i + 1]!);
  m.facets("glass", tris, n);
  if (mullion) {
    const c = (u0 + u1) / 2;
    const q = slOnSide(b, X, s, [[c - 0.025, y0 + 0.04], [c + 0.025, y0 + 0.04], [c + 0.025, y1 - 0.04], [c - 0.025, y1 - 0.04]], 0.013);
    m.facets("slDark", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
  }
}

/** A panel's outline as four thin strips (a locker door, a hatch). */
function slOutline(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, [u0, u1]: Span, y0: number, y1: number, t = 0.018): void {
  slStrip(m, b, X, s, "slFlute", u0, u1, y0, y0 + t);
  slStrip(m, b, X, s, "slFlute", u0, u1, y1 - t, y1);
  slStrip(m, b, X, s, "slFlute", u0, u0 + t, y0 + t, y1 - t);
  slStrip(m, b, X, s, "slFlute", u1 - t, u1, y0 + t, y1 - t);
}

/**
 * The lower deck's plug door: the frame round the doorway, the plain stainless
 * leaf sliding toward the car's middle, its narrow window with rounded corners
 * in a rubber gasket; the step under the sill.
 */
function slDoor(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, [u0, u1]: Span): void {
  const [y0, y1] = SL_DOOR_Y;
  const [d0, d1] = [slD(u1), slD(u0)];
  const k = LEAF_INSET;
  m.scope("outline", () => {
    sidePanel(m, b, X, s, "rubber", d0, d0 + k, y0, y1, 0.004, 0.03);
    sidePanel(m, b, X, s, "rubber", d1 - k, d1, y0, y1, 0.004, 0.03);
    sidePanel(m, b, X, s, "rubber", d0 + k, d1 - k, y1 - k, y1, 0.004, 0.03);
  });
  const slide = (d0 + d1) / 2 < b.length / 2 ? 1 : -1;
  const dx = X(d0 + slide * (d1 - d0)) - X(d0);
  const c = (u0 + u1) / 2;
  const n = slSideAt(b, (d0 + d1) / 2, 1.6, s).n;
  openable(m, (mm, o) =>
    mm.moved(plugMove(o, s, dx), () => {
      mm.scope("leaf", () => sidePanel(mm, b, X, s, "slSilver", d0 + 0.02, d1 - 0.02, y0 + 0.02, y1 - 0.02, 0.008, 0.003));
      mm.scope("glass", () => {
        mm.slab("rubber", slOnSide(b, X, s, slRounded(c - 0.17, c + 0.17, 1.22, 2.12, 0.11), 0.012), slMul(n, -0.004));
        const g = slOnSide(b, X, s, slRounded(c - 0.13, c + 0.13, 1.26, 2.08, 0.08), 0.0165);
        const tris: Vec3[] = [];
        for (let i = 1; i + 1 < g.length; i++) tris.push(g[0]!, g[i]!, g[i + 1]!);
        mm.facets("glass", tris, n);
      });
      mm.scope("handle", () => sidePanel(mm, b, X, s, "handrail", slD(c - 0.32), slD(c - 0.36), 0.95, 1.25, 0.03, 0.02));
    }),
  );
  m.scope("step", () => sidePanel(m, b, X, s, "slDark", d0, d1, y0 - 0.06, y0, 0.004, 0.2));
}

/** Flutes of the stainless body: thin dark lines from y0 up to y1, every `pitch`, over the u spans `runs`, broken by `gaps`. */
function slFlutes(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, y0: number, y1: number, pitch: number, runs: readonly Span[], gaps: readonly Span[]): void {
  for (let y = y0; y <= y1 + 1e-9; y += pitch)
    for (const [a, e] of runs) {
      let from = a;
      for (const [p, q] of [...gaps].sort((x, z) => x[0] - z[0])) {
        if (q <= from || p >= e) continue;
        if (p - 0.04 > from) slStrip(m, b, X, s, "slFlute", from, p - 0.04, y, y + 0.02);
        from = Math.max(from, q + 0.04);
      }
      if (e > from + 0.05) slStrip(m, b, X, s, "slFlute", from, e, y, y + 0.02);
    }
}

/** The roof's flutes: dark lines along the arc's facets, two a facet, over the whole straight body. */
function slRoofFlutes(m: MeshBuilder, b: SliceBody, X: (d: number) => number): void {
  const [da, db] = [0.2, b.length - 0.2];
  const h = halfSlice(b, b.length / 2);
  const k0 = 4 + b.edges(b.length / 2).length;
  for (const s of [1, -1])
    for (let k = k0; k + 1 < h.length; k++) {
      const [[za, ya], [zb, yb]] = [h[k]!, h[k + 1]!];
      const len = Math.hypot(zb - za, yb - ya);
      const nz = (yb - ya) / len, ny = -(zb - za) / len;
      for (const t of [0.3, 0.75]) {
        const p = (tt: number): [number, number] => [za + (zb - za) * tt + nz * 0.004, ya + (yb - ya) * tt + ny * 0.004];
        const w = 0.012 / len;
        const [[z0, y0], [z1, y1]] = [p(t - w), p(t + w)];
        const [xa, xb] = [X(da), X(db)];
        m.facets("slFlute", [[xa, y0, s * z0], [xb, y0, s * z0], [xb, y1, s * z1], [xa, y0, s * z0], [xb, y1, s * z1], [xa, y1, s * z1]], [0, ny, s * nz]);
      }
    }
}

/** The Amtrak travel mark: the small wordmark over three sweeping stripes, centred at u, its foot at y. */
function slTravelMark(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, u: number, y: number): void {
  sideLettering(m, b, X, s, "AMTRAK", slD(u), y + 0.3, 0.075, "slBlue", 0.006);
  // three stripes fanning from the left, each curving down to its point on the
  // right as seen from outside (+X is to the right on the right side, to the left on the left)
  for (let k = 0; k < 3; k++) {
    const [t0, t1] = [-0.3 + 0.05 * k, 0.1 + 0.1 * k];
    const t = (uu: number) => Math.min(1, Math.max(0, (s * (uu - u) - t0) / (t1 - t0)));
    const mid = (uu: number) => y + (0.24 - 0.075 * k) * (1 - t(uu) ** 1.7);
    const half = (uu: number) => 0.024 * (1 - 0.85 * t(uu));
    const [a, e] = s > 0 ? [u + t0, u + t1] : [u - t1, u - t0];
    stripDecalU(m, b, X, s, "slBlue", a, e, (uu) => mid(uu) - half(uu), (uu) => mid(uu) + half(uu), 0.006, 6);
  }
}

/** stripDecal over u (ascending), its foot and head functions of u. */
function stripDecalU(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, u0: number, u1: number, lo: (u: number) => number, hi: (u: number) => number, proud: number, n: number): void {
  stripDecal(m, b, X, s, mat, slD(u1), slD(u0), (d) => lo(slD(d)), (d) => hi(slD(d)), proud, n);
}

/** One end at x (e +1 the +X end): the diaphragm's face plate at the upper deck with the end door's window, the collision posts, red markers, the end sill and the corner steps. */
function slEnd(m: MeshBuilder, e: number, x: number): void {
  const out = (a: number, c: number): [number, number] => (e > 0 ? [x + a, x + c] : [x - c, x - a]);
  m.scope("diaphragm", () => {
    const ring: Pt[] = slRounded(-0.68, 0.68, 2.45, 4.82, 0.22).map(([z, y]) => [z, y]);
    m.sweep("diaphragm", "x", ring, out(-0.02, 0.3)[0], ring, out(-0.02, 0.3)[1]);
    const fx = e * (Math.abs(x) + 0.305);
    m.facets("glass", [[fx, 4.0, -0.22], [fx, 4.0, 0.22], [fx, 4.52, 0.22], [fx, 4.0, -0.22], [fx, 4.52, 0.22], [fx, 4.52, -0.22]], [e, 0, 0]);
    // the face plate's rubbing strips
    for (const z of [-0.5, 0.5]) block(m, "slEnd", ...out(0.295, 0.315), 2.6, 4.6, z - 0.03, z + 0.03);
  });
  m.scope("collision posts", () => { for (const sd of [-1, 1]) block(m, "slEnd", ...out(-0.02, 0.07), 1.06, 4.78, ...side(sd, 0.7, 0.84)); });
  // the grab iron on the end beside the diaphragm, toward the car's left as seen from the end
  m.scope("end grab iron", () => {
    const fx = e * (Math.abs(x) + 0.08);
    m.rod("handrail", [fx, 2.45, -e * 0.95], [fx, 3.2, -e * 0.95], 0.016, 6);
    for (const y of [2.45, 3.2]) m.rod("handrail", [e * (Math.abs(x) - 0.01), y, -e * 0.95], [fx, y, -e * 0.95], 0.012, 6, false);
  });
  m.scope("markers", () => faceLamps(m, e, Math.abs(x) + 0.01, [[-1.18, 3.4, 0.065, "slMarker"], [1.18, 3.4, 0.065, "slMarker"]]));
  m.scope("end sill", () => {
    block(m, "slEnd", ...out(-0.02, 0.12), 2.22, 2.43, -0.68, 0.68);
    block(m, "slDark", ...out(-0.02, 0.1), 0.72, 1.05, -1.25, 1.25);
    for (const z of [-0.35, 0.35]) block(m, "black", ...out(0.1, 0.16), 1.2, 1.36, z - 0.08, z + 0.08);
  });
  // the corner steps: the side carried down at each corner, the treads in a dark well
  m.scope("corner steps", () => {
    for (const sd of [-1, 1]) {
      const zo = 1.53;
      block(m, "slSilver", ...out(-0.62, -0.02), 0.34, SL_FLOOR + 0.02, ...side(sd, 1.12, zo));
      block(m, "slDark", ...out(-0.5, -0.12), 0.38, 0.84, ...side(sd, zo - 0.002, zo + 0.004));
      for (const y of [0.42, 0.58, 0.74]) block(m, "handrail", ...out(-0.5, -0.12), y, y + 0.025, ...side(sd, zo, zo + 0.012));
    }
  });
}

function drawSuperliner(m: MeshBuilder, u: SuperlinerUnit, X: (d: number) => number): void {
  const b = carbody({ ...SL_SPEC, edges: edgesOf({ bands: SL_BANDS } as CarbodyLivery, SL_SPEC.Y, SL_SPEC.S) });
  const lay = superlinerLayout(u);
  const [dd0, dd1] = [slD(lay.door[1]), slD(lay.door[0])];
  const leaves: SliceDoorway[] = [1, -1].map((s) => ({ s, d0: dd0 + LEAF_INSET, d1: dd1 - LEAF_INSET, y0: SL_DOOR_Y[0] + LEAF_INSET, y1: SL_DOOR_Y[1] - LEAF_INSET }));
  const cut = leaves.map((o) => ({ ...o, d0: o.d0 - 0.002, d1: o.d1 + 0.002, y0: o.y0 - 0.002, y1: o.y1 + 0.002 }));
  const number = u === "coach" ? "34515" : "32038";
  m.scope("body", () => {
    m.scope("shell", () => carbodyShell(m, b, X, slPaint, cut));
    m.scope("roof flutes", () => slRoofFlutes(m, b, X));
    for (const s of [1, -1] as const)
      m.scope(s > 0 ? "right side" : "left side", () => {
        const sd = lay.sides[s];
        m.scope("upper windows", () => sd.upper.forEach((w, i) => m.scope(`window ${i + 1}`, () => slWindow(m, b, X, s, w.u, SL_UPPER, w.mullion))));
        m.scope("lower windows", () => sd.lower.forEach((w, i) => m.scope(`window ${i + 1}`, () => slWindow(m, b, X, s, w.u, SL_LOWER, w.mullion))));
        m.scope("door", () => slDoor(m, b, X, s, lay.door));
        // grab irons: beside the doorway and at each corner of the lower deck
        m.scope("grab irons", () => {
          const iron = (uu: number, y0: number, y1: number) => {
            const d = slD(uu);
            const z = (y: number) => s * (slHalf(b, d, y) + 0.06);
            m.rod("handrail", [X(d), y0, z(y0)], [X(d), y1, z(y1)], 0.016, 6);
            for (const y of [y0, y1]) m.rod("handrail", [X(d), y, s * (slHalf(b, d, y) - 0.01)], [X(d), y, z(y)], 0.012, 6, false);
          };
          iron(lay.door[0] - 0.09, 0.55, 2.0);
          iron(lay.door[1] + 0.09, 0.55, 2.0);
          for (const uu of [-12.42, 12.42]) iron(uu, 1.15, 2.25);
        });
        m.scope("ends", () => {
          if (sd.grille) sideGrille(m, b, X, s, slD(sd.grille[1]), slD(sd.grille[0]), 1.1, 2.33);
          if (sd.louvre) {
            sidePanel(m, b, X, s, "grille", slD(sd.louvre[1]), slD(sd.louvre[0]), 1.1, 2.33, 0.006, 0.02);
            for (let y = 1.16; y < 2.28; y += 0.075) sidePanel(m, b, X, s, "louvre", slD(sd.louvre[1] - 0.05), slD(sd.louvre[0] + 0.05), y, y + 0.03, 0.01, 0.004);
          }
          sd.lockers.forEach((l, i) => m.scope(`locker ${i + 1}`, () => {
            slOutline(m, b, X, s, l, 1.08, 2.33);
            sidePanel(m, b, X, s, "handrail", slD((l[0] + l[1]) / 2 + 0.25), slD((l[0] + l[1]) / 2 - 0.25), 2.0, 2.025, 0.03, 0.02);
          }));
        });
        // the fluting: under the blue band along the lower deck, and the low floor's skirt under the red line
        m.scope("fluting", () => {
          const ends = [sd.grille, sd.louvre, ...sd.lockers].filter((g): g is Span => !!g);
          const door: Span = [lay.door[0] - 0.02, lay.door[1] + 0.02];
          slFlutes(m, b, X, s, 1.88, 2.34, 0.066, [[-12.45, 12.45]], [...ends, door]);
          slFlutes(m, b, X, s, 0.33, 0.9, 0.066, [[SL_DROP[0] + 0.08, SL_DROP[1] - 0.08]], [door]);
        });
        m.scope("lettering", () => {
          // the number over the stripes and the white "Superliner" in the blue band toward the right-hand end as seen
          const r = s > 0 ? 1 : -1;
          sideLettering(m, b, X, s, number, slD(r * 11.65), 2.86, 0.2, "slDark", 0.006);
          sideLettering(m, b, X, s, "SUPERLINER", slD(r * 11.3), 2.45, 0.1, "slWhite", 0.006);
          slTravelMark(m, b, X, s, lay.door[1] + 1.0, 1.32);
        });
      });
    // the cabin behind the door: the lower deck over the low floor, with its windows
    const [c0, c1] = [slD(SL_DROP[1]) + 0.2, slD(SL_DROP[0]) - 0.2];
    const panes = [1, -1].flatMap((s) => lay.sides[s as 1 | -1].lower
      .map(({ u: [a, e] }) => ({ s, d0: slD(e) + 0.05, d1: slD(a) - 0.05, y0: SL_LOWER[0] + 0.05, y1: SL_LOWER[1] - 0.05 }))
      .filter((w) => w.d0 > c0 && w.d1 < c1));
    sliceCabin(m, b, X, c0, c1, leaves, panes);
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const x = X(e > 0 ? 0 : b.length);
      slEnd(m, e, x);
      m.scope("coupler", () => knuckleCoupler(m, e, e * x - 0.3, e * x + SL_GAP, COUPLER_Y));
    });
  m.scope("running gear", () => {
    const spec = truckSpec([-ft(4, 3), ft(4, 3)], ft(0, 18), 1.9, 0.6);
    const [t1, t2] = [SL_BODY / 2 - SL_TRUCKS / 2, SL_BODY / 2 + SL_TRUCKS / 2];
    m.scope("front truck", () => truck(m, X(t1), spec));
    m.scope("rear truck", () => truck(m, X(t2), spec));
  });
}

const slBands = bandPainter(SL_BANDS, "slSilver", "slDark", "slSilver");
/** The stripes stop at the corners: the end walls are plain stainless. */
const slPaint: Painter = (d, y, region) => (region === "cap" ? (y < SL_FLOOR - 1e-6 ? "slDark" : "slSilver") : slBands(d, y, region));

export function amtrakSuperliner(params?: ParamValues): MeshBuilder {
  const u = resolveParams(SUPERLINER_PARAMS, params).unit as SuperlinerUnit;
  const m = new Builder({ ...INTERIOR_PALETTE, ...CARBODY_PALETTE, ...SL_PAL });
  drawSuperliner(m, u, (d) => SUPERLINER_LENGTH / 2 - SL_GAP - d);
  return m;
}

export function amtrakSuperlinerLod(params?: ParamValues): MeshBuilder {
  const u = resolveParams(SUPERLINER_PARAMS, params).unit as SuperlinerUnit;
  // the body over the trucks' floor; the low floor's skirt between them a box of its own
  const b = carbody({ ...SL_SPEC, B: SL_FLOOR, cuts: [], cutRadius: 0, edges: [] });
  const X = (d: number) => SUPERLINER_LENGTH / 2 - SL_GAP - d;
  const bands: LodBand[] = [...lodBandsOf({ bands: SL_BANDS } as CarbodyLivery, SL_FLOOR, SL_SPEC.S), [SL_SPEC.S, SL_SPEC.C, "slSilver"]];
  const lay = superlinerLayout(u);
  const right = lay.sides[1].upper;
  const glass = [[slD(right[right.length - 1]!.u[1]), slD(right[0]!.u[0]), SL_UPPER[0], SL_UPPER[1]] as const];
  const body = carbodyLodBody(b, X, bands, "slSilver", false, false, glass);
  const mid = b.length / 2;
  // the flat roof: its corners rounded, the crown wide
  const flat: UnitBody = { ...body, hw: [[SL_FLOOR, b.wa(mid)], [SL_SPEC.Y, b.w(mid)], [SL_SPEC.S, b.w(mid) * b.lean], [SL_SPEC.C - 0.12, 1.15], [SL_SPEC.C, 0.6]] };
  const [x0, x1] = [X(slD(SL_DROP[1])), X(slD(SL_DROP[0]))];
  const drop: LodPart = { draw: (mm) => mm.scope("low floor", () => block(mm, "slSilver", Math.min(x0, x1), Math.max(x0, x1), SL_SPEC.B, SL_FLOOR + 0.04, -SL_SPEC.wl, SL_SPEC.wl)) };
  const parts = [...bogieParts([X(SL_BODY / 2 - SL_TRUCKS / 2), X(SL_BODY / 2 + SL_TRUCKS / 2)].map((x) => [x, 1.9] as const), SL_FLOOR), drop];
  return fitUnit({ palette: { ...CARBODY_PALETTE, ...SL_PAL }, bodies: [flat], parts }, 100);
}

// ---------------------------------------------------------------------------
// Distant models

/** A carbody's LOD body: its section, its noses' centre lines and the livery's bands. */
function carbodyLodBody(b: SliceBody, X: (d: number) => number, bands: readonly LodBand[], roof: string, frontNose: boolean, rearNose: boolean, glass: ReadonlyArray<readonly [number, number, number, number]>, section?: number): UnitBody {
  const top = b.C(b.length / 2);
  const mid = b.length / 2;
  const hw: Array<readonly [number, number]> = [[b.B(mid), b.wl(mid)], [b.A(mid), b.wa(mid)], [b.Y(mid), b.w(mid)], [b.S(mid), b.w(mid) * b.lean], [top, 0.45]];
  const tipAt = (rear: boolean): Array<readonly [number, number]> => {
    const ys = [b.B(mid), 1.6, 2.2, 2.8, 3.4, 4.0, top].filter((y, i, a) => i === 0 || y > a[i - 1]!);
    return ys.map((y) => [y, X(rear ? b.length - noseD(b, Math.min(y, top - 0.01), true) : noseD(b, Math.min(y, top - 0.01)))] as const);
  };
  return {
    y0: b.B(mid), hw, side: bands, roof,
    front: frontNose ? { tip: tipAt(false), setback: [[b.B(mid), 1.0], [top, 0.6]] } : { tip: [[b.B(mid), X(0)]] },
    rear: rearNose ? { tip: tipAt(true), setback: [[b.B(mid), 1.0], [top, 0.6]] } : { tip: [[b.B(mid), X(b.length)]] },
    windows: glass.map(([d0, d1, y0, y1]) => ({ u: [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))] as const, y: [y0, y1] as const, mat: LOD_GLASS })),
    ...(section !== undefined ? { section } : {}),
  };
}

const lodBandsOf = (l: CarbodyLivery, y0: number, top: number): LodBand[] => {
  const out: Array<[number, number, string]> = [];
  for (const [a, c, mt] of l.bands) {
    const lo = Math.max(a, y0), hi = Math.min(c, top);
    if (hi > lo + 1e-6) out.push([lo, hi, mt]);
  }
  return out;
};

// ---------------------------------------------------------------------------
// Parameters, builders and designs

export const US_CARBODIES: ProceduralDesign[] = [
  { id: "proc-vehicle-emd-f7", title: "EMD F7", build: emdF7, buildLod: emdF7Lod, params: F7_PARAMS, lodTriangles: 500, game: f7Game(), catalog: DIESEL_LOCO_CATALOG, loadingGauge: "us", references: "emd-f7" },
  { id: "proc-vehicle-ge-p42dc", title: "GE P42DC Genesis", build: geP42dc, buildLod: geP42dcLod, params: P42_PARAMS, game: { weight: 122, power: 3169, maxspeed: 177, accel: null }, catalog: DIESEL_LOCO_CATALOG, loadingGauge: "us", references: "ge-p42dc" },
  { id: "proc-vehicle-emd-f40ph", title: "EMD F40PH", build: emdF40ph, buildLod: emdF40phLod, params: F40_PARAMS, game: { weight: 118, power: 2237, maxspeed: 166, accel: null }, catalog: DIESEL_LOCO_CATALOG, loadingGauge: "us", references: "emd-f40ph" },
  { id: "proc-vehicle-siemens-alc42", title: "Siemens ALC-42 Charger", build: siemensAlc42, buildLod: siemensAlc42Lod, params: ALC_PARAMS, game: { weight: 120, power: 3132, maxspeed: 201, accel: null }, catalog: DIESEL_LOCO_CATALOG, loadingGauge: "us", references: "siemens-alc42" },
  { id: "proc-vehicle-prr-gg1", title: "PRR GG1", build: prrGg1, buildLod: prrGg1Lod, params: GG1_PARAMS, game: { weight: 215, power: 3445, maxspeed: 161, accel: null }, catalog: ELECTRIC_LOCO_CATALOG, loadingGauge: "us", references: "prr-gg1" },
  { id: "proc-vehicle-amtrak-superliner", title: "Amtrak Superliner", build: amtrakSuperliner, buildLod: amtrakSuperlinerLod, params: SUPERLINER_PARAMS, game: { weight: 75, power: 0, maxspeed: 161, accel: null, variants: [{ params: { unit: "sleeper" }, weight: 73 }] }, catalog: COACH_CATALOG, loadingGauge: "us", references: "amtrak-superliner" },
  { id: "proc-vehicle-amtrak-acela", title: "Acela Express", build: acela, buildLod: acelaLod, params: ACELA_PARAMS, lodTriangles: 500, game: acelaGame(), catalog: EMU_CATALOG, loadingGauge: "us", references: "amtrak-acela" },
];
