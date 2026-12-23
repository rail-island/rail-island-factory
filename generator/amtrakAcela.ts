// The first Acela Express (2000): the power car, its three tilting coaches and the trains they
// make (docs/models/us-carbodies.md). The cab end is amtrakAcelaNose.ts; behind it every car is
// one lofted body (sliceBody.ts) with a kink at 1.9 m, sides leaning in to the cant and a skirt cut
// away over the trucks. Registered with the other North American carbodies (usCarbodies.ts).
//
// d is metres back from a car's own +X end: the nose's tip on the power car, the end wall on a
// coach. Places along the power car were measured side-on on photo-acelasideview.jpg and
// checked on the Rahway and overhead views, the coaches on the Rahway and TTCI photographs
// (assets/amtrak-acela/SOURCES.md).

import { MeshBuilder as Builder, ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues } from "./design.ts";
import { coil, paint } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { sideDecal, sideLettering, sidePanel, sideAt, sliceCabin, type SliceBody, type SliceDoorway } from "./sliceBody.ts";
import { openable, plugMove } from "./doors.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE, carbodyShell, endDiaphragm, type Painter } from "./carbodyKit.ts";
import { knuckleCoupler } from "./usHoodKit.ts";
import { insulator, singleArm } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { articulate } from "./tramKit.ts";
import { LATE, LOD_GLASS, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, turnBody, type UnitBody } from "./lodUnits.ts";
import { cabFaceLod, drawCabFace, edgeAt } from "./seriesCab.ts";
import { ACELA_A, ACELA_FACE, ACELA_FACE_PAINT, ACELA_HALF, ACELA_JOIN, ACELA_RED, acelaWord, leafTriangles } from "./amtrakAcelaNose.ts";

type Pt = [number, number];

export type AcelaUnit = "powerCar" | "businessClass" | "firstClass" | "cafe" | "train";
export type AcelaCar = Exclude<AcelaUnit, "train">;
export const ACELA_CARS = [3, 4, 5, 6, 7, 8];

export const ACELA_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", { powerCar: "Power car", businessClass: "Business class", firstClass: "First class", cafe: "Cafe car", train: "Full train" }),
  { ...enumParam("cars", "Cars", Object.fromEntries(ACELA_CARS.map((n) => [String(n), `${n} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
];

/** Over the coupling planes: 69 ft 7 in and 87 ft 5 in. */
export const ACELA_LENGTH = { powerCar: 21.22, coach: 26.64 } as const;
const COUPLER_Y = 0.88;
/** An end wall behind its coupling plane; the nose's tip behind the front one. */
const GAP = 0.3;
const TIP = 0.02;
const isPower = (c: AcelaCar) => c === "powerCar";
export const acelaLength = (c: AcelaCar) => (isPower(c) ? ACELA_LENGTH.powerCar : ACELA_LENGTH.coach);

const PAL: Record<string, MaterialSpec> = {
  acSilver: paint("#c3c8cc", 0.35), acDark: paint("#2c333d", 0.6), acBlue: paint("#1c56a5"), acRed: paint("#c0222c"),
  acRoof: paint("#3a4a61", 0.4), acMask: paint("#12161c", 0.25), acInk: paint("#22344f"), acDeck: paint("#666c71", 0.8),
  acLeafLight: paint("#63c6ea"), acLeafMid: paint("#3fb0da"), acLeaf: paint("#2597c2"), acLeafDark: paint("#1c7ba6"),
  acCap: paint("#c9ced2", 0.4), acHatch: paint("#8f989f", 0.6), acPanto: paint("#a8302c", 0.5), seam: paint("#4a5058", 0.7), truckBlack: paint("#2a2c2f", 0.85),
  acGrille: paint("#454b52", 0.7), acSlat: paint("#30353b", 0.7), acTread: paint("#9b9fa2", 0.4), spring: paint("#4b4f54", 0.7), insulator: paint("#6e3b34", 0.6), acBlueLight: paint("#3c78c2"), hood: paint("#1b1d20", 0.95),
};

// --- the bodies -----------------------------------------------------------------------------

/** The kink along the sides, the cant, the skirt's foot. */
const KINK = 1.9;
const FOOT = 0.55;
const POWER_BODY = 20.9;
const COACH_BODY = ACELA_LENGTH.coach - 2 * GAP;
const POWER_TRUCKS: [number, number] = [5.5, 16.24];
const COACH_TRUCKS: [number, number] = [3.95, 22.09];
/** Half the wheelbase, 9 ft 4 in; 40 in and 36 in wheels. */
const HALF_BASE = 1.41;

/** The skirt's foot along a car: up to the body's own foot over the trucks, its ends slanting. */
const POWER_FOOT: Pt[] = [[ACELA_JOIN, ACELA_A], [7.36, ACELA_A], [8, FOOT], [14.44, FOOT], [14.68, ACELA_A], [18, ACELA_A], [18.5, FOOT], [POWER_BODY, FOOT]];
const COACH_FOOT: Pt[] = [
  [0, FOOT], [1.75, FOOT], [2.05, ACELA_A], [5.85, ACELA_A], [6.25, FOOT],
  [COACH_BODY - 6.25, FOOT], [COACH_BODY - 5.85, ACELA_A], [COACH_BODY - 2.05, ACELA_A], [COACH_BODY - 1.75, FOOT], [COACH_BODY, FOOT],
];

/**
 * The power car's roof edge over the cant, inward: behind the cab the full round roof, then a
 * walled well that holds the hatches and the pantographs, and the slope down to the rear end.
 */
const WELL: [number, number] = [ACELA_JOIN + 0.4, 19.5];
const CAB_ROOF: Pt[] = [[1.1, 4.0], [1.03, 4.1], [0.95, 4.16], [0.82, 4.2]];
const WELL_ROOF: Pt[] = [[1.1, 4.0], [1.03, 4.11], [0.95, 4.11], [0.77, 3.98]];
const REAR_ROOF: Pt[] = [[1.1, 3.56], [1.0, 3.6], [0.85, 3.62], [0.6, 3.63]];
const DECK = 3.98;

function powerRoof(d: number): Pt[] {
  const mix = (a: Pt[], b: Pt[], t: number): Pt[] => a.map((p, i): Pt => [p[0] + (b[i]![0] - p[0]) * t, p[1] + (b[i]![1] - p[1]) * t]);
  if (d <= WELL[0] - 0.08) return CAB_ROOF;
  if (d < WELL[0]) return mix(CAB_ROOF, WELL_ROOF, (d - WELL[0] + 0.08) / 0.08);
  if (d <= WELL[1]) return WELL_ROOF;
  if (d < WELL[1] + 0.1) return mix(WELL_ROOF, CAB_ROOF.map((p): Pt => [p[0], Math.min(p[1], 4.14)]), (d - WELL[1]) / 0.1);
  return mix(CAB_ROOF.map((p): Pt => [p[0], Math.min(p[1], 4.14)]), REAR_ROOF, Math.min(1, (d - WELL[1] - 0.1) / (POWER_BODY - WELL[1] - 0.1)));
}

const every = (from: number, to: number, step: number): number[] => {
  const n = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};
const stationsOf = (ds: number[]): number[] => [...new Set(ds.map((d) => Math.round(d * 1000) / 1000))].sort((a, b) => a - b);

/** The body of a car; the power car's from the join on (its d still from the nose's tip, less ACELA_JOIN). */
function bodyOf(c: AcelaCar): SliceBody {
  const power = isPower(c);
  const o = power ? ACELA_JOIN : 0;
  const L = power ? POWER_BODY - o : COACH_BODY;
  const foot = power ? POWER_FOOT : COACH_FOOT;
  const top = (d: number) => powerRoof(d + o);
  return {
    length: L,
    B: (d) => edgeAt(foot, d + o), wl: (d) => (edgeAt(foot, d + o) > ACELA_A - 1e-6 ? 1.54 : 1.47 + (0.07 * (edgeAt(foot, d + o) - FOOT)) / (ACELA_A - FOOT)),
    A: () => ACELA_A, wa: () => 1.54, Y: () => KINK, w: () => 1.58,
    S: () => (power ? 3.41 : 3.42), C: (d) => (power ? top(d)[3]![1] : 3.97),
    edges: () => [], lean: power ? 1.48 / 1.58 : 0.9, arc: 7, foldLower: true,
    ...(power ? { arcProfile: top } : { arcPower: 2.2 }),
    stations: power
      ? stationsOf([...foot.map((p) => p[0] - o), WELL[0] - 0.08 - o, WELL[0] - o, WELL[1] - o, WELL[1] + 0.1 - o])
      : stationsOf([...foot.map((p) => p[0]), ...every(6.25, COACH_BODY - 6.25, 3.5)]),
  };
}

const powerPaint: Painter = (d, y, region) => {
  if (region === "bottom") return "truckBlack";
  if (region === "skirt") return "acDark";
  if (region === "cap") return "hood";
  if (region === "arc") return y < powerRoof(d + ACELA_JOIN)[0]![1] ? "acSilver" : d < WELL[0] - 0.08 - ACELA_JOIN ? "acRoof" : "acDeck";
  return "acSilver";
};
const coachPaint: Painter = (_d, _y, region) => (region === "bottom" ? "truckBlack" : region === "skirt" ? "acDark" : region === "cap" ? "hood" : "acSilver");

// --- laid on the sides --------------------------------------------------------------------------

type Place = (d: number) => number;

/** A panel on the side, in two where it crosses the kink. */
function panel(m: MeshBuilder, b: SliceBody, X: Place, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void {
  if (y0 < KINK - 0.01 && y1 > KINK + 0.01) {
    sidePanel(m, b, X, s, mat, d0, d1, y0, KINK, proud, depth);
    sidePanel(m, b, X, s, mat, d0, d1, KINK, y1, proud, depth);
  } else sidePanel(m, b, X, s, mat, d0, d1, y0, y1, proud, depth);
}

/** The part of a triangle fan's polygon above (or below) the kink. */
function clipKink(poly: Pt[], above: boolean): Pt[] {
  const inside = (p: Pt) => (above ? p[1] >= KINK : p[1] <= KINK);
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!;
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b) && Math.abs(b[1] - a[1]) > 1e-9) out.push([a[0] + ((b[0] - a[0]) * (KINK - a[1])) / (b[1] - a[1]), KINK]);
  }
  return out;
}

/** Decal triangles on the side, each cut at the kink. */
function decal(m: MeshBuilder, b: SliceBody, X: Place, s: number, mat: string, tris: Pt[], proud = 0.005): void {
  const out: Pt[] = [];
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    for (const above of [false, true]) {
      const q = clipKink(t, above);
      const area = q.reduce((sum, p, k) => sum + p[0] * q[(k + 1) % q.length]![1] - q[(k + 1) % q.length]![0] * p[1], 0) / 2;
      if (q.length < 3 || Math.abs(area) < 1e-7) continue;
      for (let k = 1; k + 1 < q.length; k++) out.push(q[0]!, q[k]!, q[k + 1]!);
    }
  }
  if (out.length) sideDecal(m, b, X, s, mat, out, proud);
}

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];
/** The outline of a rectangle as four thin bars. */
const outline = (d0: number, d1: number, y0: number, y1: number, t: number): Pt[] => [
  ...rect(d0, d1, y0, y0 + t), ...rect(d0, d1, y1 - t, y1), ...rect(d0, d0 + t, y0 + t, y1 - t), ...rect(d1 - t, d1, y0 + t, y1 - t),
];
/** A polygon with rounded corners in the unit used on the side, counter-clockwise. */
function rounded(d0: number, d1: number, y0: number, y1: number, r: number, k = 3): Pt[] {
  const out: Pt[] = [];
  const corners: Array<[number, number, number]> = [[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180], [d1 - r, y0 + r, 270]];
  for (const [cx, cy, a0] of corners)
    for (let j = 0; j <= k; j++) { const a = ((a0 + (90 * j) / k) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

/** A window over the kink: its dark rounded rubber, the pane, and a mullion in a wide one. */
function windowAt(m: MeshBuilder, b: SliceBody, X: Place, s: number, d0: number, d1: number, y0: number, y1: number): void {
  const slab = (mat: string, k: number, r: number, proud: number, depth: number) => {
    const n = sideAt(b, d0, y1, s).n;
    const pts = rounded(d0 + k, d1 - k, y0 + k, y1 - k, r).map(([d, y]): Vec3 => { const q = sideAt(b, d, y, s); return [X(d), y + n[1] * proud, q.z + n[2] * proud]; });
    m.slab(mat, pts, [-n[0] * depth, -n[1] * depth, -n[2] * depth]);
  };
  slab("rubber", 0, 0.13, 0.01, 0.024);
  slab("glass", 0.035, 0.1, 0.015, 0.004);
  if (d1 - d0 > 1) { const c = (d0 + d1) / 2; decal(m, b, X, s, "rubber", rect(c - 0.02, c + 0.02, y0 + 0.036, y1 - 0.036), 0.019); }
}

/** A point on the power car's sloping roof edge between the cant and 4.0 m, `proud` off it. */
const slopeAt = (X: Place, s: number, d: number, y: number, proud: number): Vec3 => [X(d), y + 0.541 * proud, s * (1.48 - ((y - 3.41) * 0.38) / 0.59 + 0.841 * proud)];
function slopeDecal(m: MeshBuilder, X: Place, s: number, mat: string, tris: Pt[], proud: number): void {
  m.facets(mat, tris.map(([d, y]) => slopeAt(X, s, d, y, proud)), [0, 0.541, s * 0.841]);
}

/** The lower edge of the blue along the roof edge [d, y]: down behind the cab, a thin line over the louvres, down again under the pantographs. */
const ROOF_BLUE: Pt[] = [
  [ACELA_JOIN + 0.01, 3.42], [5.06, 3.62], [5.5, 3.77], [6.1, 3.88], [6.9, 3.94], [8.5, 3.965], [14, 3.965], [14.3, 3.88], [15.1, 3.78], [15.8, 3.71], [16.7, 3.665], [17.6, 3.67],
  [18.2, 3.72], [18.7, 3.81], [19.1, 3.9], [19.45, 3.99],
];

/** The silver between the lower edge of the skirt line: the red line along a body, over the spans of its foot. */
function redLine(m: MeshBuilder, b: SliceBody, X: Place, s: number, d0: number, d1: number): void {
  decal(m, b, X, s, "acRed", rect(d0, d1, ACELA_RED - 0.025, ACELA_RED + 0.025), 0.004);
}

function powerSide(m: MeshBuilder, b: SliceBody, X: Place, s: number): void {
  // b's d runs from the join, X and every place here from the nose's tip
  const at: SliceBody = { ...b, length: POWER_BODY };
  m.scope("red line", () => redLine(m, at, X, s, ACELA_JOIN, POWER_BODY));
  m.scope("cab door", () => {
    decal(m, at, X, s, "seam", [...outline(5.15, 5.87, 1.42, 3.22, 0.022), ...rect(4.63, 4.65, 1.1, 3.4), ...rect(6.12, 6.14, 1.1, 3.4)], 0.004);
    panel(m, at, X, s, "acSlat", 5.4, 5.62, 2.38, 2.6, 0.006, 0.02);
    panel(m, at, X, s, "cabGlass", 5.43, 5.59, 2.41, 2.57, 0.01, 0.004);
    panel(m, at, X, s, "acSlat", 5.42, 5.6, 1.6, 1.78, 0.006, 0.02);
    panel(m, at, X, s, "frameSilver", 5.45, 5.57, 1.67, 1.71, 0.02, 0.02);
    // the handrails stand in dark recesses either side of the door
    for (const d of [4.98, 5.94]) {
      decal(m, at, X, s, "acSlat", rect(d, d + 0.13, 1.5, 2.8), 0.004);
      panel(m, at, X, s, "frameSilver", d + 0.05, d + 0.08, 1.54, 2.76, 0.03, 0.015);
    }
    // the footsteps let into the lower side, and the step under them ahead of the truck's middle
    for (const y of [1.14, 1.29]) panel(m, at, X, s, "truckBlack", 5.2, 5.82, y, y + 0.07, 0.006, 0.02);
  });
  m.scope("grilles", () => {
    const [d0, d1, y0, y1] = [6.23, 15.6, 1.93, 3.3];
    panel(m, at, X, s, "acGrille", d0, d1, y0, y1, 0.006, 0.02);
    const tris: Pt[] = [];
    for (let i = 0; i < 100; i++) { const d = d0 + 0.09 + i * 0.0925; tris.push(...rect(d, d + 0.045, y0 + 0.05, y1 - 0.05)); }
    sideDecal(m, at, X, s, "acSlat", tris, 0.01);
    sideDecal(m, at, X, s, "frameSilver", [9.6, 12.7].flatMap((d) => rect(d, d + 0.03, y0 + 0.03, y1 - 0.03)), 0.014);
  });
  m.scope("seams", () => {
    const tris: Pt[] = [];
    for (const d of [8.3, 9.6, 12.7, 14.5]) tris.push(...rect(d, d + 0.014, 1.11, KINK));
    for (const d of [15.85, 20.35]) tris.push(...rect(d, d + 0.014, 1.11, 3.38));
    tris.push(...rect(ACELA_JOIN + 0.03, POWER_BODY - 0.02, 3.375, 3.39));
    tris.push(...outline(16.57, 17.53, 1.11, 1.29, 0.012), ...outline(19.9, 20.1, 2.24, 2.47, 0.012));
    decal(m, at, X, s, "seam", tris, 0.003);
  });
  m.scope("leaf", () => { for (const f of leafTriangles(16.22, 1.31, 1, 1)) decal(m, at, X, s, f.mat, f.tris, 0.007); });
  m.scope("lettering", () => {
    decal(m, at, X, s, "acInk", acelaWord(s, 17.68, 19.85, 1.56, 0.41), 0.01);
    sideLettering(m, at, X, s, "2004", 7.58, 1.26, 0.43, "acInk", 0.007, 0.06);
    sideLettering(m, at, X, s, "F", 6.72, 1.28, 0.2, "acInk", 0.007);
    sideLettering(m, at, X, s, "AMTRAK", 10.85, 1.27, 0.15, "acInk", 0.007);
  });
  m.scope("roof edge", () => {
    const tris: Pt[] = [];
    // over the louvres the blue runs through on the right; on the left the radiators' grille stands there
    const blue = s > 0 ? ROOF_BLUE.map((p): Pt => [p[0], p[0] > 18.9 ? p[1] : Math.min(p[1], 3.93)]) : ROOF_BLUE;
    for (let i = 0; i + 1 < ROOF_BLUE.length; i++) {
      if (s < 0 && ROOF_BLUE[i]![0] === 8.5) continue; const a = blue[i]!, c = blue[i + 1]!;
      tris.push(a, c, [c[0], 4.0], a, [c[0], 4.0], [a[0], 4.0]);
    }
    slopeDecal(m, X, s, "acBlue", tris, 0.004);
    // the vent just behind the cab, and the small ones along the edge
    slopeDecal(m, X, s, "acCap", rect(4.85, 5.35, 3.66, 3.92), 0.008);
    slopeDecal(m, X, s, "acSlat", Array.from({ length: 6 }, (_, i) => rect(4.89 + i * 0.075, 4.93 + i * 0.075, 3.69, 3.89)).flat(), 0.012);
    if (s < 0) {
      slopeDecal(m, X, s, "acGrille", [[8.5, 3.68], [13.55, 3.68], [13.95, 3.995], [8.5, 3.68], [13.95, 3.995], [8.55, 3.995]], 0.005);
      slopeDecal(m, X, s, "acSlat", Array.from({ length: 32 }, (_, i) => rect(8.62 + i * 0.155, 8.7 + i * 0.155, 3.71, 3.98)).flat(), 0.009);
    }
    slopeDecal(m, X, s, "seam", [6.4, ...(s > 0 ? [10.4] : []), 14.1, 16.6, 19.4].flatMap((d) => rect(d, d + 0.014, 3.43, 3.96)), 0.008);
    if (s > 0) for (const d of [7.35, 7.9, 8.6, 9.3]) slopeDecal(m, X, s, "acSlat", rect(d, d + 0.38, 3.74, 3.84), 0.008);
  });
}

/** The well in the roof: the long hatches with the radiator grille along their left edge, the high-voltage gear and the two pantographs. */
function powerRoofGear(m: MeshBuilder, X: Place): void {
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, X(d1), X(d0), y0, y1, z0, z1);
  m.scope("hatches", () => {
    for (const [a, c] of [[7.1, 9.2], [9.22, 11.4], [11.42, 13.5]] as Pt[]) {
      box("acHatch", a, c, DECK - 0.02, 4.2, -0.72, 0.72);
      box("seam", a + 0.3, c - 0.3, 4.2, 4.215, 0.22, 0.26);
      box("seam", a + 0.3, c - 0.3, 4.2, 4.215, -0.26, -0.22);
    }
    // the radiator grille leans from the left roof edge up to the hatches
    const lean = (k: number): Pt[] => [[-1.112 - k, 3.99], [-0.7 - k, 4.02], [-0.7 - k, 4.23 + k], [-0.78 - k, 4.23 + k], [-1.05 - k, 4.125 + k]];
    m.sweep("acGrille", "x", lean(0), X(13.8), lean(0), X(8.55));
    for (let i = 0; i < 21; i++) m.sweep("acSlat", "x", lean(0.012), X(8.8 + i * 0.24), lean(0.012), X(8.68 + i * 0.24));
  });
  m.scope("high voltage", () => {
    box("acDeck", 5.2, 6.9, DECK - 0.02, 4.03, -0.62, 0.62);
    for (const d of [5.5, 6.6]) for (const z of [-0.4, 0.4]) insulator(m, X(d), z, 4.02, 4.25);
    for (const z of [-0.4, 0.4]) box("steel", 5.45, 6.65, 4.25, 4.28, z - 0.03, z + 0.03);
    box("truckBlack", 16.05, 16.45, DECK - 0.02, 4.22, -0.3, 0.3);
    for (const d of [13.75, 18.95]) for (const z of [-0.62, 0.62]) insulator(m, X(d), z, DECK - 0.01, 4.24);
    for (const z of [-0.62, 0.62]) box("steel", 13.72, 18.98, 4.24, 4.27, z - 0.02, z + 0.02);
  });
  // the leading one folded, its knee forward; the trailing one up, its knee to the rear
  m.scope("front pantograph", () => singleArm(m, { xc: X(15.0), roofY: DECK, baseY: 4.18, h: -1, raised: false, lower: 1.45, upper: 1.7, armMat: "acPanto" }));
  m.scope("pantograph", () => singleArm(m, { xc: X(17.65), roofY: DECK, baseY: 4.18, h: 1, raised: true, lower: 1.45, upper: 1.7, armMat: "acPanto" }));
}

// --- the coaches ------------------------------------------------------------------------------------

const DOOR: [number, number] = [0.45, 1.55];
const DOOR_Y: [number, number] = [1.28, 3.18];
const WIN_Y: [number, number] = [2.0, 2.86];
const LEAF_INSET = 0.02;

/** The first class car wears the leaf in the blues of the cab band. */
const BLUE_LEAF: Record<string, string> = { acLeafLight: "acBlueLight", acLeafMid: "acBlueLight", acLeaf: "acBlue", acLeafDark: "acBlue" };

/** Doors [d0, d1]: the first class car has one vestibule, the others two. */
const doorsOf = (c: AcelaCar): Pt[] => (c === "firstClass" ? [DOOR] : [DOOR, [COACH_BODY - DOOR[1], COACH_BODY - DOOR[0]]]);

/** The windows [d0, d1]: wide ones over the seats, narrow ones by the vestibules; the cafe's counter has none (its layout is a guess). */
function windowsOf(c: AcelaCar): Pt[] {
  const wide = (from: number, n: number, pitch: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [from + i * pitch, from + i * pitch + 1.8]);
  const narrow = (...ds: number[]): Pt[] => ds.map((d): Pt => [d, d + 0.45]);
  if (c === "firstClass") return [...narrow(2.6, 4.85, 5.75), ...wide(6.7, 8, 2.18)];
  if (c === "cafe") return [...narrow(2.6, 4.85), ...wide(6.7, 3, 2.18), ...wide(17.4, 2, 2.18)];
  return [...wide(2.35, 8, 2.15), ...narrow(20.0)];
}

/** A plug door: the frame round the doorway, the leaf with its narrow rounded window, sliding toward the car's middle; the step. */
function coachDoor(m: MeshBuilder, b: SliceBody, X: Place, s: number, d0: number, d1: number, first: boolean): void {
  const k = LEAF_INSET, [y0, y1] = DOOR_Y;
  m.scope("outline", () => {
    panel(m, b, X, s, "rubber", d0, d0 + k, y0, y1, 0.004, 0.03);
    panel(m, b, X, s, "rubber", d1 - k, d1, y0, y1, 0.004, 0.03);
    panel(m, b, X, s, "rubber", d0 + k, d1 - k, y0, y0 + k, 0.004, 0.03);
    panel(m, b, X, s, "rubber", d0 + k, d1 - k, y1 - k, y1, 0.004, 0.03);
  });
  const slide = (d0 + d1) / 2 < b.length / 2 ? 1 : -1;
  const dx = X(d0 + slide * (d1 - d0)) - X(d0);
  openable(m, (mm, o) =>
    mm.moved(plugMove(o, s, dx), () => {
      mm.scope("leaf", () => panel(mm, b, X, s, "acSilver", d0 + k, d1 - k, y0 + k, y1 - k, 0.008, 0.003));
      mm.scope("glass", () => {
        const n = sideAt(b, d0, y1, s).n;
        const c = (d0 + d1) / 2;
        for (const [mat, g, proud] of [["rubber", 0, 0.012], ["glass", 0.03, 0.016]] as Array<[string, number, number]>)
          mm.slab(mat, rounded(c - 0.2 + g, c + 0.2 - g, 2.05 + g, 2.95 - g, 0.16 - g).map(([d, y]): Vec3 => { const q = sideAt(b, d, y, s); return [X(d), y + n[1] * proud, q.z + n[2] * proud]; }), [0, -n[1] * 0.003, -n[2] * 0.003]);
      });
      // the artwork crosses the door below its window
      mm.scope("artwork", () => { for (const f of leafTriangles(d0 + 0.12, 1.36, 0.44, 0.32)) decal(mm, b, X, s, first ? BLUE_LEAF[f.mat]! : f.mat, f.tris, 0.013); });
    }),
  );
  m.scope("step", () => panel(m, b, X, s, "truckBlack", d0, d1, y0 - 0.08, y0, 0.006, 0.1));
}

function coachSide(m: MeshBuilder, b: SliceBody, X: Place, s: number, c: AcelaCar): void {
  const L = COACH_BODY;
  const first = c === "firstClass";
  m.scope("red line", () => redLine(m, b, X, s, 0, L));
  m.scope("windows", () => windowsOf(c).forEach(([a, e], i) => m.scope(`window ${i + 1}`, () => windowAt(m, b, X, s, a, e, WIN_Y[0], WIN_Y[1]))));
  m.scope("doors", () => doorsOf(c).forEach(([a, e], i) => m.scope(`door ${i + 1}`, () => coachDoor(m, b, X, s, a, e, first))));
  m.scope("seams", () => {
    const tris: Pt[] = [...rect(0.02, L - 0.02, 3.37, 3.384)];
    for (const d of [2.05, 6.3, L - 6.3, L - 2.05]) tris.push(...rect(d, d + 0.012, 1.11, 1.88));
    decal(m, b, X, s, "seam", tris, 0.003);
  });
  m.scope("artwork", () => {
    if (first) {
      // the leaf in blue: large round the last window, and flat over the vestibule
      for (const f of [...leafTriangles(22.1, 1.25, 1.3, 1.02), ...leafTriangles(1.68, 2.95, 0.75, 0.2)]) decal(m, b, X, s, BLUE_LEAF[f.mat]!, f.tris, 0.005);
    } else for (const f of leafTriangles(L - 3.55, 1.31, 0.8, 0.8)) decal(m, b, X, s, f.mat, f.tris, 0.005);
    sideLettering(m, b, X, s, "AMTRAK", L / 2, 1.27, 0.15, "acInk", 0.007);
  });
}

/** An end of a coach's roof: the ribbed cover over the air conditioning, then the raised fairing with its two round fans, sloping back to the roof. */
function roofUnit(m: MeshBuilder, X: Place, at: (k: number) => number): void {
  const sec = (z0: number, z1: number, z2: number, y1: number, y2: number): Pt[] => [[-z0, 3.68], [z0, 3.68], [z1, y1], [z2, y2], [-z2, y2], [-z1, y1]];
  const low = sec(1.05, 0.9, 0.55, 3.8, 3.93), ribbed = sec(1.12, 1.0, 0.7, 3.98, 4.1), big = sec(1.12, 1.02, 0.78, 4.06, 4.23);
  const loft = (mat: string, a: Pt[], k0: number, b: Pt[], k1: number, caps: boolean) => m.sweep(mat, "x", a, X(at(k0)), b, X(at(k1)), caps);
  loft("acSilver", ribbed, 0.12, ribbed, 2.45, true);
  loft("acCap", ribbed, 2.45, big, 2.8, false);
  loft("acCap", big, 2.8, big, 4.7, false);
  loft("acCap", big, 4.7, low, 5.6, true);
  const span = (k0: number, k1: number): [number, number] => { const a = X(at(k0)), b = X(at(k1)); return a < b ? [a, b] : [b, a]; };
  for (const z of [0.09, 0.27, 0.45, 0.63]) for (const s of [1, -1]) block(m, "acHatch", ...span(0.2, 2.4), 4.08, 4.135, s * z - 0.035, s * z + 0.035);
  for (const k of [3.28, 4.2]) {
    const [cx] = span(k, k);
    m.prism("acSlat", ngon(16, 0.36, 0, cx, 0), 4.22, 4.245);
    m.prism("acHatch", ngon(8, 0.12, 0, cx, 0), 4.24, 4.262);
  }
}

function coachRoof(m: MeshBuilder, X: Place): void {
  const L = COACH_BODY;
  roofUnit(m, X, (k) => k);
  roofUnit(m, X, (k) => L - k);
  // the ribs along the roof sheets between them
  const rib: Pt[] = [[0.1, 3.982], [0.3, 3.978], [0.5, 3.966], [0.7, 3.94], [0.88, 3.9]];
  for (const [z, y] of rib) for (const s of [1, -1]) block(m, "acHatch", X(L - 5.5), X(5.5), y - 0.08, y, s * z - 0.03, s * z + 0.03);
}

// --- running gear and ends -----------------------------------------------------------------------

/** A truck: 40 in or 36 in wheels, a deep dark side frame between the axles, coils and dampers over the boxes, air springs. */
function acelaTruck(m: MeshBuilder, xc: number, r: number, power: boolean): void {
  m.bogie(() => {
    const N = 18;
    const ay = r * Math.cos(Math.PI / N);
    for (const dx of [-HALF_BASE, HALF_BASE])
      m.scope("wheelset", () => {
        const x = xc + dx;
        const axle = ngon(8, 0.085, 0, x, ay);
        m.sweep("steel", "z", axle, -0.98, axle, 0.98);
        for (const s of [-1, 1]) {
          const at = (n: number, rr: number, a: number, z0: number, z1: number, mat: string) => { const q = ngon(n, rr, a, x, ay); const [p0, p1] = side(s, z0, z1); m.sweep(mat, "z", q, p0, q, p1); };
          at(N, r, 0, 0.68, 0.8, "acTread"); // a flat foot on the rail, no corner under it
          at(16, r * 0.84, 0, 0.8, 0.82, "wheel");
          at(8, 0.2, Math.PI / 8, 0.82, 0.86, "underframe");
          m.scope("axle box", () => at(8, 0.17, Math.PI / 8, 0.86, 1.13, "bogie"));
          if (!power) at(14, 0.32, 0, 0.36, 0.43, "steel");
        }
      });
    // the side frame's edges: arched over the boxes, deep between the axles
    const top: Pt[] = [[-1.95, 0.84], [-1.62, 0.93], [-0.95, 0.93], [-0.7, 0.86], [0.7, 0.86], [0.95, 0.93], [1.62, 0.93], [1.95, 0.84]];
    const foot: Pt[] = [[-1.95, 0.66], [-1.62, 0.7], [-0.98, 0.7], [-0.78, 0.36], [0.78, 0.36], [0.98, 0.7], [1.62, 0.7], [1.95, 0.66]];
    const shift = (q: Pt[]): Pt[] => q.map((p): Pt => [p[0] + xc, p[1]]);
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        plate(m, "bogie", shift(top), shift(foot), ...side(s, 0.93, 1.09));
        block(m, "underframe", xc - 0.55, xc + 0.55, 0.42, 0.62, ...side(s, 1.09, 1.17));
        block(m, "bogie", xc - 0.9, xc + 0.9, 0.72, 0.8, ...side(s, 1.09, 1.12));
      }
      for (const dx of [-0.42, 0.42]) block(m, "bogie", xc + dx - 0.12, xc + dx + 0.12, 0.6, 0.82, -0.93, 0.93);
      for (const dx of [-1.9, 1.9]) block(m, "bogie", xc + dx - 0.05, xc + dx + 0.05, 0.68, 0.82, -0.93, 0.93);
      block(m, "bogie", xc - 0.3, xc + 0.3, 0.82, ACELA_A + 0.02, -0.7, 0.7);
    });
    m.scope("suspension", () => {
      for (const s of [-1, 1]) {
        for (const dx of [-HALF_BASE, HALF_BASE]) {
          coil(m, "spring", xc + dx, s * 1.18, ay + 0.1, 0.92, 0.1, 2, 6);
          m.rod("spring", [xc + dx * 0.72, 0.52, s * 1.16], [xc + dx * 0.72, 0.98, s * 1.16], 0.035, 6);
        }
        const bag = ngon(12, 0.25, 0, xc, s * 0.98);
        m.prism("rubber", bag, 0.86, ACELA_A + 0.01);
        // the yaw damper along the frame
        m.rod("spring", [xc + 0.1, 0.88, s * 1.27], [xc + 1.0, 0.88, s * 1.27], 0.045, 6);
        block(m, "bogie", xc + 0.02, xc + 0.12, 0.8, 0.95, ...side(s, 1.05, 1.31));
      }
    });
    if (power)
      m.scope("traction motors", () => {
        for (const k of [-1, 1]) { const q = ngon(10, 0.27, 0, xc + k * 0.86, ay + 0.06); m.sweep("underframe", "z", q, -0.52, q, 0.52); }
      });
  });
}

/** The end wall's black rubber hood round the whole section, the gangway door in it. */
function endHood(m: MeshBuilder, e: number, x: number, sec: Pt[], open: boolean): void {
  const ring: Pt[] = [...sec.map(([z, y]): Pt => [z, y]), ...[...sec].reverse().map(([z, y]): Pt => [-z, y])];
  m.scope("hood", () => m.sweep("hood", "x", ring, x - e * 0.02, ring, x + e * 0.14));
  if (!open) return;
  m.scope("gangway", () => {
    endDiaphragm(m, e, x + e * 0.13, 1.1, 3.35);
    const f = x + e * 0.14;
    block(m, "frameSilver", ...side(e, Math.abs(f) - 0.01, Math.abs(f) + 0.02), 1.16, 3.17, -0.5, 0.5);
    block(m, "glass", ...side(e, Math.abs(f) + 0.02, Math.abs(f) + 0.026), 2.1, 2.9, -0.2, 0.2);
  });
}
const POWER_END: Pt[] = [[1.4, 0.98], [1.47, KINK], [1.38, 3.38], [1.02, 3.52]];
const COACH_END: Pt[] = [[1.4, 0.98], [1.47, KINK], [1.32, 3.38], [0.98, 3.72], [0.5, 3.88]];

/** A car facing +X drawn into m; X maps its d to the model's x. `ends`: whether an end stands free (its gangway door drawn). */
function drawCar(m: MeshBuilder, c: AcelaCar, X: Place, free: boolean): void {
  const b = bodyOf(c);
  const power = isPower(c);
  const Xb: Place = power ? (d) => X(d + ACELA_JOIN) : X;
  const L = power ? POWER_BODY : COACH_BODY;
  m.scope("body", () => {
    const leaves: SliceDoorway[] = power ? [] : [1, -1].flatMap((s) => doorsOf(c).map(([a, e]) => ({ s, d0: a + LEAF_INSET, d1: e - LEAF_INSET, y0: DOOR_Y[0] + LEAF_INSET, y1: DOOR_Y[1] - LEAF_INSET })));
    const cut = leaves.map((o) => ({ ...o, d0: o.d0 - 0.002, d1: o.d1 + 0.002, y0: o.y0 - 0.002, y1: o.y1 + 0.002 }));
    m.scope("shell", () => carbodyShell(m, b, Xb, power ? powerPaint : coachPaint, cut));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => (power ? powerSide(m, b, X, s) : coachSide(m, b, X, s, c)));
    if (!power) {
      const panes = [1, -1].flatMap((s) => windowsOf(c).map(([a, e]) => ({ s, d0: a + 0.04, d1: e - 0.04, y0: WIN_Y[0] + 0.04, y1: WIN_Y[1] - 0.04 })));
      sliceCabin(m, b, X, 0, b.length, leaves, panes);
    }
  });
  if (power) m.scope("nose", () => m.scope("cab face", () => drawCabFace(m, ACELA_FACE, 1, X(0), ACELA_HALF, ACELA_FACE_PAINT)));
  else
    m.scope("front end", () => {
      endHood(m, 1, X(0), COACH_END, free);
      m.scope("coupler", () => knuckleCoupler(m, 1, X(0) - 0.3, X(0) + GAP, COUPLER_Y));
    });
  m.scope("rear end", () => {
    endHood(m, -1, X(L), power ? POWER_END : COACH_END, free);
    m.scope("coupler", () => knuckleCoupler(m, -1, -X(L) - 0.3, -X(L) + GAP, COUPLER_Y));
  });
  m.scope("roof", () => (power ? powerRoofGear(m, X) : coachRoof(m, X)));
  m.scope("running gear", () => {
    const [t1, t2] = power ? POWER_TRUCKS : COACH_TRUCKS;
    m.scope("front truck", () => acelaTruck(m, X(t1), power ? 0.508 : 0.457, power));
    m.scope("rear truck", () => acelaTruck(m, X(t2), power ? 0.508 : 0.457, power));
    m.scope("underframe", () => {
      // the tanks and lockers let down between the skirts
      const [a, e] = power ? [8.6, 14.2] : [7, L - 7];
      block(m, "underframe", X(e), X(a), 0.44, FOOT + 0.02, -1.3, 1.3);
      block(m, "truckBlack", X(e - 0.8), X(a + 0.8), 0.36, 0.45, -0.9, 0.9);
    });
  });
}

// --- the trains ---------------------------------------------------------------------------------------

export interface AcelaSlot { car: AcelaCar; lo: number; hi: number; turned: boolean }

/** The cars of an n-car train, front first: a power car at each end (the rear one turned), first class behind the front one, the cafe in the middle of five or more. */
export function acelaTrain(n: number): AcelaSlot[] {
  const cars: AcelaCar[] = Array.from({ length: n }, (_, k) => (k === 0 || k === n - 1 ? "powerCar" : k === 1 ? "firstClass" : "businessClass"));
  if (n >= 5) cars[Math.floor(n / 2)] = "cafe";
  const total = cars.reduce((t, c) => t + acelaLength(c), 0);
  let hi = total / 2;
  return cars.map((car, i) => {
    const lo = hi - acelaLength(car);
    const out = { car, lo, hi, turned: i === n - 1 };
    hi = lo;
    return out;
  });
}

/** The full-width gangway between two cars. */
const BELLOWS: Pt[] = [[-1.15, 0.98], [1.15, 0.98], [1.15, 3.3], [0.85, 3.55], [-0.85, 3.55], [-1.15, 3.3]];

/** A car's d = 0 behind its front coupling plane. */
const frontOf = (c: AcelaCar) => (isPower(c) ? TIP : GAP);

export function acela(params?: ParamValues): MeshBuilder {
  const p = resolveParams(ACELA_PARAMS, params);
  const m = new Builder({ ...INTERIOR_PALETTE, ...CARBODY_PALETTE, ...PAL });
  const unit = p.unit as AcelaUnit;
  if (unit !== "train") {
    const len = acelaLength(unit);
    drawCar(m, unit, (d) => len / 2 - frontOf(unit) - d, true);
    return m;
  }
  const slots = acelaTrain(Number(p.cars));
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const len = acelaLength(slot.car);
    const X = (d: number) => cx + len / 2 - frontOf(slot.car) - d;
    return {
      x0: slot.lo + GAP,
      x1: slot.hi - (k === 0 ? 0 : GAP),
      draw: () => m.scope(`car ${k + 1}`, () => (slot.turned ? m.turned(cx, () => drawCar(m, slot.car, X, false)) : drawCar(m, slot.car, X, false))),
    };
  });
  articulate({ m }, sections, COUPLER_Y, { profile: BELLOWS, folds: 5, depth: 0.04 }, 10, slots.slice(0, -1).map((s) => s.lo));
  return m;
}

// --- the distant model ------------------------------------------------------------------------------

function lodCar(c: AcelaCar, X: Place, cx: number, turned: boolean, section?: number): { body: UnitBody; parts: LodPart[] } {
  const power = isPower(c);
  const [d0, L] = power ? [ACELA_JOIN, POWER_BODY] : [0, COACH_BODY];
  const top = power ? 4.12 : 3.97;
  const side0: LodBand[] = [[FOOT, ACELA_A, "acDark"], [ACELA_A, 1.12, "acRed"], [1.12, power ? 3.75 : 3.42, "acSilver"], [power ? 3.75 : 3.42, top, power ? "acBlue" : "acSilver"]];
  const span = (a: number, e: number): [number, number] => [X(e), X(a)];
  const wins = windowsOf(c);
  let body: UnitBody = {
    y0: FOOT, hw: power ? [[FOOT, 1.47], [KINK, 1.58], [3.41, 1.48], [top, 0.95]] : [[FOOT, 1.47], [KINK, 1.58], [3.42, 1.42], [top, 0.6]],
    side: side0, roof: power ? "acDeck" : "acSilver",
    front: power ? cabFaceLod(ACELA_FACE, 1, X(0), ACELA_HALF, ACELA_FACE_PAINT, 4.2) : { tip: [[FOOT, X(d0)]] },
    rear: { tip: [[FOOT, X(L)]] },
    windows: power
      ? [{ u: span(6.23, 15.6), y: [1.93, 3.3], mat: "acSlat" }, { u: span(16.3, 17.9), y: [1.5, 3.1], mat: "acLeaf", optional: LATE }]
      : [{ u: span(wins[0]![0], wins[wins.length - 1]![1]), y: [WIN_Y[0], WIN_Y[1]], mat: LOD_GLASS }],
    ...(section !== undefined ? { section } : {}),
  };
  if (turned) body = turnBody(body, cx);
  const T = (x: number) => (turned ? 2 * cx - x : x);
  const trucks = (power ? POWER_TRUCKS : COACH_TRUCKS).map((d): [number, number, number?] => (section !== undefined ? [T(X(d)), 2.0, section] : [T(X(d)), 2.0]));
  return { body, parts: bogieParts(trucks, FOOT) };
}

export function acelaLod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(ACELA_PARAMS, params);
  const palette = { ...CARBODY_PALETTE, ...PAL };
  const unit = p.unit as AcelaUnit;
  if (unit !== "train") {
    const len = acelaLength(unit);
    const { body, parts } = lodCar(unit, (d) => len / 2 - frontOf(unit) - d, 0, false);
    return fitUnit({ palette, bodies: [body], parts }, 100);
  }
  const slots = acelaTrain(Number(p.cars));
  const built = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const len = acelaLength(slot.car);
    return lodCar(slot.car, (d) => cx + len / 2 - frontOf(slot.car) - d, cx, slot.turned, k);
  });
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({
      sections: [i, i + 1] as [number, number], front: slot.lo + GAP, rear: slots[i + 1]!.hi - GAP,
      profile: [[-1.15, 0.98], [1.15, 0.98], [1.15, 3.55], [-1.15, 3.55]] as Pt[],
    })),
    maxBendDeg: 10,
  };
  return fitUnit({ palette, bodies: built.map((x) => x.body), parts: built.flatMap((x) => x.parts), sections }, Math.min(500, 100 * slots.length));
}

/** Car weights (published), the power cars' 4.6 MW. */
const ACELA_WEIGHT: Record<AcelaCar, number> = { powerCar: 93, businessClass: 63, firstClass: 64, cafe: 62 };
const ACELA_POWER_KW = 4600;

export function acelaGame(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const unit of ["businessClass", "firstClass", "cafe"] as const) variants.push({ params: { unit }, weight: ACELA_WEIGHT[unit], power: 0 });
  for (const n of ACELA_CARS) {
    const weight = acelaTrain(n).reduce((t, s) => t + ACELA_WEIGHT[s.car], 0);
    variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" }, weight, power: 2 * ACELA_POWER_KW });
  }
  return { weight: ACELA_WEIGHT.powerCar, power: ACELA_POWER_KW, maxspeed: 241, accel: null, variants };
}
