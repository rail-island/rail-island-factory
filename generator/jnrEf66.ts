// The JNR EF66 (proc-vehicle-jnr-ef66): the 3,900 kW Bo-Bo-Bo express goods electric of 1968,
// the same cab at both ends. The noses are jnrEf66Nose.ts, bogies and roof jnrEf66Gear.ts; this
// module holds the liveries, the body between the noses and the distant model. Everything is
// measured through cameras solved for its photographs (assets/jnr-ef66/SOURCES.md;
// docs/models/jnr-locos.md, "The EF66").
//
// 17.1 m over the body, 18.2 m over the couplers, 2.8 m wide, body roof 3.67 m, cab roof 3.87 m.
// Each livery is one photographed locomotive:
//
// - jnr is EF66 27 of the second batch, in JNR blue and cream: the hood over the windscreens, a
//   cooler on each cab roof, the plate on a gold wedge;
// - jrFreight is EF66 20 of the first batch around 1990: no hood and no coolers, one blue band
//   round the locomotive that falls in a vee over the front and breaks off for the initials.
//
// The sides (metres from the middle, both ends alike): seven windows and seven louvres at a pitch
// of 1.654, the ladder's recess 5.79 - 5.95, the door 6.06 - 6.54, the cab window 6.73 - 7.04. The wall
// stands upright to 2.8 m and leans in above it by 0.205 in 1.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { paint } from "./dieselParts.ts";
import { enumParam } from "./emuParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { roundRect } from "./czElectricKit.ts";
import { LOD_GLASS, LOD_PALETTE, fitLod, lodPolygon, lodSideBox, type LodBand, type LodPart } from "./lodKit.ts";
import { CAB_TOP, CREASE, HALF, HALF_WIDTH, JOIN, ROOF_END, ROOF_FALL, TIP, V_BROW, V_FOOT, WALL_TOP, Y0, clipConvex, drawNose, noseSkin, sheet, sideZ, tAtX, type NosePaint } from "./jnrEf66Nose.ts";
import { drawSkin, joinSkin, type P2, type Piece, type Pin } from "./jnrEf66Skin.ts";
import { BOGIES, atEnd, roofGear, runningGear } from "./jnrEf66Gear.ts";

export const EF66_LENGTH = 2 * HALF;

const c = (hex: string, r = 0.5): MaterialSpec => paint(hex, r);

interface Ef66Livery extends NosePaint {
  title: string;
  palette: Record<string, MaterialSpec>;
  /** The side's colours, bottom up. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  /** The casing along the roof's shoulders, the roof between. */
  casing: string;
  roofTop: string;
  /** The recess of the ladder and the door's seam. */
  recess: string;
  numberMat: string;
  coolers: boolean;
  /** EF66 20's initials over the louvres, in their break of the band. */
  initials: boolean;
  /** The distant model's paint, bottom up. */
  lodSide: readonly LodBand[];
  lodEnd: readonly LodBand[];
}

const BLUE_BAND: P2 = [1.95, CREASE];
/** EF66 20's vee: the blue's upper edge over the nose, in (t, v). */
const VEE: readonly P2[] = [[0, 2.05], [0.583, 2.31], [1.16, 2.515], [2, 2.67], [3, 2.77], [4, 2.84], [5, V_FOOT], [7, V_FOOT]];

/** A nose outline and the same on the left. */
const both = (mat: string, pts: readonly P2[]): Array<{ mat: string; pts: P2[] }> =>
  [1, -1].map((s) => ({ mat, pts: pts.map((p): P2 => [s * p[0], p[1]]) }));

const EF66_LIVERIES: Record<string, Ef66Livery> = {
  jnr: {
    title: "JNR blue, cream", number: "EF66 27",
    palette: {
      efBlue: c("#2c62a6", 0.45), efCream: c("#ecdcb2", 0.45), efShade: c("#1d4678", 0.6), efCab: c("#a89a8c", 0.65), efCasing: c("#ccd2d4", 0.5), efRoof: c("#7d7a75", 0.7),
      efSkirt: c("#a3abb6", 0.55), efGold: c("#a87c3a", 0.4), plate: c("#264f8f", 0.4),
    },
    body: "efBlue", rim: "efBlue", cabRoof: "efCab", wedge: "efGold", skirt: "efSkirt", pod: "efBlue", podPanel: "efShade", rail: "efCream", guard: "hose", stripe: { mat: "efCream", y: [1.82, 1.9] }, hood: true, coolers: true,
    bands: [[Y0, 1.82, "efBlue"], [1.82, 1.9, "efCream"], [1.9, CREASE, "efBlue"]],
    fields: [
      { mat: "efCream", pts: [[-2, 1.608], [2, 1.608], [2, V_BROW], [-2, V_BROW]] },
      // round the corners above the housings, its rear edge raked; the stripe behind them
      ...both("efCream", [[2, 2.16], [tAtX(7.813, 2.16), 2.16], [tAtX(7.611, V_BROW), V_BROW], [2, V_BROW]]),
      ...both("efCream", [[4, 1.82], [7, 1.82], [7, 1.9], [4, 1.9]]),
    ],
    casing: "efCasing", roofTop: "efRoof", recess: "efShade", numberMat: "plateText", initials: false,
    lodSide: [[Y0, 3.36, "efBlue"], [3.36, 3.67, "efCasing"]], lodEnd: [[Y0, 1.6, "efBlue"], [1.6, V_BROW, "efCream"], [V_BROW, 3.67, "efBlue"]],
  },
  jrFreight: {
    title: "JR Freight", number: "EF66 20",
    palette: {
      jfGrey: c("#dfdbca", 0.45), jfBlue: c("#2a58a6", 0.45), jfShade: c("#8f8c82", 0.6), jfRoof: c("#a88e7c", 0.7), jfCasing: c("#cfc9ba", 0.55), jfSkirt: c("#7fa5b6", 0.55), jfPod: c("#34373c", 0.55),
      plate: c("#232c48", 0.4),
    },
    body: "jfGrey", rim: "jfRoof", cabRoof: "jfRoof", wedge: "jfGrey", skirt: "jfSkirt", pod: "jfPod", podPanel: "black", rail: "jfGrey", guard: "hose", hood: false, coolers: false,
    bands: [[Y0, BLUE_BAND[0], "jfGrey"], [BLUE_BAND[0], BLUE_BAND[1], "jfBlue"]],
    fields: [
      // from keel to housing, and from there round the corner at the side band's height
      ...both("jfBlue", [[0, 1.7], [2, 1.7], ...VEE.filter((p) => p[0] <= 2).reverse()]),
      ...both("jfBlue", [[2, BLUE_BAND[0]], [7, BLUE_BAND[0]], ...VEE.filter((p) => p[0] >= 2).reverse()]),
      // ... and its point under the grille
      ...both("jfBlue", [[0, 1.39], [0.84, 1.7], [0, 1.7]]),
    ],
    casing: "jfCasing", roofTop: "jfRoof", recess: "jfShade", numberMat: "hose", initials: true,
    lodSide: [[Y0, 1.95, "jfGrey"], [1.95, V_BROW, "jfBlue"], [V_BROW, 3.67, "jfGrey"]], lodEnd: [[Y0, 1.75, "jfGrey"], [1.75, V_BROW, "jfBlue"], [V_BROW, 3.67, "jfGrey"]],
  },
};
export const EF66_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", { jnr: EF66_LIVERIES.jnr!.title, jrFreight: EF66_LIVERIES.jrFreight!.title })];
const liveryOf = (v?: ParamValues): Ef66Livery => EF66_LIVERIES[resolveParams(EF66_PARAMS, v).livery!]!;

const PALETTE: Record<string, MaterialSpec> = {
  ...CARBODY_PALETTE,
  frameSilver: { ...c("#d3d7da", 0.3), metallic: 0.35 },
  louvre: { ...c("#c6ced5", 0.4), metallic: 0.25 }, louvreDark: c("#232729", 0.9),
  chrome: { ...c("#d9dee2", 0.25), metallic: 0.4 }, chromeDull: c("#8d949a", 0.4), grilleDark: c("#1d2126", 0.9), rim: { ...c("#c9ced2", 0.3), metallic: 0.4 },
  browShade: c("#1b2129", 0.9), recess: c("#17191b", 0.95), wiper: c("#82796d", 0.6), plateText: { ...c("#dfe3e6", 0.35), metallic: 0.2 }, white: c("#eceeec", 0.5),
  underDark: c("#26221e", 0.95), gear: c("#3f3830", 0.85), gearLight: c("#534a40", 0.8), gearPale: c("#685d51", 0.8), tread: c("#a49a8e", 0.7), steel: c("#8a8a88", 0.45), tyre: c("#8d8a85", 0.4), wheel: c("#3d3833", 0.8),
  plough: c("#2c3340", 0.8), hose: c("#1e2022", 0.7), knuckle: c("#37332f", 0.75), pantograph: c("#4b4a47", 0.6), insulator: c("#c8c4b6", 0.4), insulatorGreen: c("#3f7f6c", 0.4), copper: c("#8a5d3c", 0.5), hatch: c("#8b8984", 0.7), roofBox: c("#6a6761", 0.7),
  cooler: { ...c("#c5cbd0", 0.4), metallic: 0.3 }, slot: c("#3a4046", 0.9), whistle: c("#9a8455", 0.4),
};

// --- the sides between the noses ---------------------------------------------------------------

/** Lays a convex outline (x, y) on side s, d proud of the wall. */
function lay(m: MeshBuilder, mat: string, s: number, pts: readonly P2[], d: number): void {
  const cells: P2[][] = [[[-9, 0], [9, 0], [9, CREASE], [-9, CREASE]], [[-9, CREASE], [9, CREASE], [9, 5], [-9, 5]]];
  for (const cell of cells) {
    const q = clipConvex(pts, cell);
    if (q.length >= 3) sheet(m, mat, q.map((p): Vec3 => [p[0], p[1], s * (sideZ(p[1]) + d)]), [0, 0, s]);
  }
}
const box = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** The strip between two outlines of as many points. */
function ring(m: MeshBuilder, mat: string, s: number, a: readonly P2[], b: readonly P2[], d: number): void {
  for (let i = 0; i < a.length; i++) { const k = (i + 1) % a.length; lay(m, mat, s, [a[i]!, a[k]!, b[k]!, b[i]!], d); }
}
const round = (x0: number, x1: number, y0: number, y1: number, r: number, n = 2): P2[] => roundRect(x0, x1, y0, y1, r, n).map((p): P2 => [p[0]!, p[1]!]);

const PITCH = 1.654, FIRST = 5.67, PANE = 1.42;
const LOUVRE: P2 = [2.27, 2.73];
const SLATS = 10;

function shell(m: MeshBuilder, l: Ef66Livery): void {
  m.scope("shell", () => {
    // the noses' vertices on the join, which the walls take over
    const joint = noseSkin(l).flatMap((t) => t.at).filter((p) => p[2] > 0 && Math.abs(p[0] - JOIN) < 1e-9);
    for (const s of [-1, 1]) {
      const wall: Piece[] = [];
      const add = (mat: string, pts: P2[]): void => { wall.push({ mat, pts, place: (p) => [p[0], p[1], s * sideZ(p[1])], n: [0, 0, s] }); };
      for (const [y0, y1, mat] of l.bands) add(mat, box(-JOIN, JOIN, y0, y1));
      add(l.body, box(-JOIN, JOIN, CREASE, WALL_TOP));
      // the cabs' walls stand higher, falling in an S behind the door
      const top = ROOF_FALL.map(([x, f]): P2 => [x, CAB_TOP + (WALL_TOP - CAB_TOP) * f]);
      for (const e of [-1, 1]) {
        add(l.body, [[e * JOIN, WALL_TOP], [e * JOIN, CAB_TOP], [e * top[0]![0], CAB_TOP], [e * top[0]![0], WALL_TOP]]);
        for (let i = 1; i < top.length; i++) { const a = top[i - 1]!, b = top[i]!; add(l.body, [[e * a[0], WALL_TOP], [e * a[0], a[1]], [e * b[0], b[1]], [e * b[0], WALL_TOP]]); }
      }
      const pins = [-1, 1].flatMap((e) => joint.map((p): Pin => ({ p: [e * JOIN, p[1]], at: [e * JOIN, p[1], s * p[2]] })));
      drawSkin(m, joinSkin(wall, pins));
      // the roof: a casing along each shoulder, over the gutter, and the flat middle
      const arch: P2[] = [[sideZ(WALL_TOP), WALL_TOP], [1.315, 3.358], [1.315, 3.405], [1.13, 3.535], [0.93, 3.62], [0.7, 3.655], [0, 3.67]];
      for (let i = 1; i < arch.length; i++) {
        const a = arch[i - 1]!, b = arch[i]!;
        sheet(m, i < 6 ? l.casing : l.roofTop, [[-ROOF_END, a[1], s * a[0]], [ROOF_END, a[1], s * a[0]], [ROOF_END, b[1], s * b[0]], [-ROOF_END, b[1], s * b[0]]], i === 1 ? [0, -1, 0] : [0, 1, s]);
      }
      // its ends stand a little proud of the cab roof's foot
      for (const e of [-1, 1]) for (let i = 1; i < arch.length; i++) sheet(m, l.casing, [[e * ROOF_END, 3.3, 0], [e * ROOF_END, arch[i - 1]![1], s * arch[i - 1]![0]], [e * ROOF_END, arch[i]![1], s * arch[i]![0]]], [e, 0, 0]);
      const on = (x: number, f: number, d: number): Vec3 => [x, 3.405 + 0.13 * f + d * 0.818, s * (1.315 - 0.185 * f + d * 0.575)];
      // four dark grilles in the casing toward one end, the joints between its panels
      for (let i = 0; i < 4; i++) { const x = -s * (2.06 + i * 0.5); sheet(m, "louvreDark", [on(x, 0.12, 0.005), on(x - s * 0.44, 0.12, 0.005), on(x - s * 0.44, 0.92, 0.005), on(x, 0.92, 0.005)], [0, 1, s]); }
      for (const x of [-4.1, -1.95, 1.95, 4.1]) if (s * x > 0) sheet(m, "gearPale", [on(x - 0.01, 0, 0.005), on(x + 0.01, 0, 0.005), on(x + 0.01, 1, 0.005), on(x - 0.01, 1, 0.005)], [0, 1, s]);
    }
    // the floor
    sheet(m, "underDark", [[-JOIN, Y0, -HALF_WIDTH], [JOIN, Y0, -HALF_WIDTH], [JOIN, Y0, HALF_WIDTH], [-JOIN, Y0, HALF_WIDTH]], [0, -1, 0]);
  });
}

/** The machine room's windows and the louvres under them. */
function openings(m: MeshBuilder, s: number): void {
  for (let i = 0; i < 7; i++) {
    const x1 = FIRST - i * PITCH, x0 = x1 - PANE;
    m.scope(`window ${i + 1}`, () => {
      ring(m, "frameSilver", s, round(x0, x1, 2.845, 3.145, 0.07), round(x0 + 0.032, x1 - 0.032, 2.877, 3.113, 0.045), 0.014);
      lay(m, "cabGlass", s, round(x0 + 0.03, x1 - 0.03, 2.875, 3.115, 0.045), 0.008);
    });
    m.scope(`louvre ${i + 1}`, () => {
      lay(m, "louvreDark", s, round(x0, x1, LOUVRE[0] - 0.01, LOUVRE[1] + 0.01, 0.06), 0.008);
      for (let k = 0; k < SLATS; k++) {
        const [a, b] = slat(k), ends = k === 0 || k === SLATS - 1 ? 0.045 : 0.018;
        // each blade leans out at its foot
        const P = (x: number, y: number, d: number): Vec3 => [x, y, s * (HALF_WIDTH + d)];
        sheet(m, "louvre", [P(x0 + ends, a, 0.024), P(x1 - ends, a, 0.024), P(x1 - ends, b, 0.012), P(x0 + ends, b, 0.012)], [0, 0.3, s]);
      }
      lay(m, "louvreDark", s, box((x0 + x1) / 2 - 0.008, (x0 + x1) / 2 + 0.008, LOUVRE[0], LOUVRE[1]), 0.028);
    });
  }
}
/** The k-th blade's foot and head. */
function slat(k: number): P2 {
  const step = (LOUVRE[1] - LOUVRE[0]) / SLATS;
  return [LOUVRE[0] + k * step + 0.004, LOUVRE[0] + k * step + 0.034];
}

/** The ladder's recess, the door, the cab window and what is fixed round them, at end e. */
function cabSide(m: MeshBuilder, l: Ef66Livery, s: number, e: number): void {
  const X = (pts: readonly P2[]): P2[] => pts.map((p): P2 => [e * p[0], p[1]]);
  const V = (x: number, y: number, d: number): Vec3 => [e * x, y, s * (sideZ(y) + d)];
  m.scope("ladder", () => {
    lay(m, l.recess, s, X(box(5.79, 5.95, 1.65, 3.24)), 0.01);
    for (const y of [1.81, 2.27, 2.71, 3.13]) m.rod(l.body, V(5.775, y, 0.035), V(5.965, y, 0.035), 0.013, 4, false);
  });
  m.scope("door", () => {
    const outer: P2[] = [[6.06, 1.65], [6.54, 1.65], [6.54, 2.86], [6.45, 3.24], [6.09, 3.24], [6.06, 3.2]];
    const inner: P2[] = [[6.075, 1.665], [6.525, 1.665], [6.525, 2.855], [6.44, 3.225], [6.097, 3.225], [6.075, 3.192]];
    ring(m, l.recess, s, X(outer), X(inner), 0.01);
    const pane: P2[] = [[6.19, 2.46], [6.4, 2.46], [6.45, 2.51], [6.45, 2.84], [6.405, 3.05], [6.35, 3.1], [6.19, 3.1], [6.14, 3.05], [6.14, 2.51]];
    const glass: P2[] = [[6.198, 2.48], [6.392, 2.48], [6.43, 2.518], [6.43, 2.838], [6.388, 3.04], [6.342, 3.08], [6.198, 3.08], [6.16, 3.042], [6.16, 2.518]];
    ring(m, "hose", s, X(pane), X(glass), 0.014);
    lay(m, "cabGlass", s, X(glass), 0.01);
    lay(m, "frameSilver", s, X(box(6.16, 6.43, 2.785, 2.805)), 0.018);
    lay(m, "hose", s, X(box(6.34, 6.47, 1.72, 1.8)), 0.012);
    lay(m, "tread", s, X(box(6.05, 6.55, 1.625, 1.648)), 0.02);
    m.rod("chrome", V(6.1, 2.27, 0.03), V(6.19, 2.28, 0.03), 0.014, 4);
    // the pocket for the foot in the body's edge
    lay(m, "recess", s, X([[6.09, Y0 + 0.001], [6.5, Y0 + 0.001], [6.47, 1.325], [6.12, 1.325]]), 0.01);
  });
  m.scope("handrails", () => {
    for (const x of [6.59, 6.02]) {
      m.rod(l.body, V(x, 1.3, 0.055), V(x, 2.6, 0.055), 0.016, 4);
      for (const y of [1.3, 1.95, 2.6]) m.rod(l.body, V(x, y, -0.01), V(x, y, 0.05), 0.012, 4, false);
    }
  });
  m.scope("cab window", () => {
    ring(m, "frameSilver", s, X([[7.05, 2.83], [7.05, 3.25], [6.975, 3.41], [6.72, 3.41], [6.72, 2.83]]), X([[7.022, 2.858], [7.022, 3.243], [6.958, 3.382], [6.748, 3.382], [6.748, 2.858]]), 0.01);
    lay(m, "cabGlass", s, X([[7.024, 2.856], [7.024, 3.243], [6.959, 3.384], [6.746, 3.384], [6.746, 2.856]]), 0.006);
  });
  m.scope("plate boxes", () => {
    // (the wall is flat to 7.75 at this height)
    for (const x0 of [6.915, 7.1]) {
      const a = box(x0, x0 + 0.15, 2.385, 2.58), b = box(x0 + 0.02, x0 + 0.13, 2.405, 2.56);
      ring(m, l.recess, s, X(a), X(b), 0.014);
      lay(m, x0 > 7 ? "white" : "gear", s, X(b), 0.01);
    }
    // and the initials EF66 27 carries under them
    if (!l.initials) drawSkin(m, joinSkin(JR.map((part): Piece => ({
      mat: "white", pts: part.map((p): P2 => [e * 7.1 + s * (p[0] - JR_WIDTH / 2) * 0.095, 2.245 + p[1] * 0.095]), place: (p) => [p[0], p[1], s * (HALF_WIDTH + 0.005)], n: [0, 0, s],
    }))));
    // the small plates low on the cab
    for (const x of [6.95, 7.06]) lay(m, "white", s, X(box(x - 0.035, x + 0.035, 1.34, 1.41)), 0.005);
  });
}

/** The railway's two initials as convex outlines one unit high, as read. */
const JR: ReadonlyArray<readonly P2[]> = [
  [[0, 0.25], [0.25, 0], [0.35, 0.27], [0.33, 0.42], [0, 0.42]], [[0.25, 0], [0.85, 0], [0.85, 0.27], [0.35, 0.27]], [[0.85, 0], [0.95, 0], [1.2, 0.25], [1.2, 1], [0.85, 1]],
  [[1.4, 0], [1.75, 0], [1.75, 1], [1.4, 1]], [[1.75, 0.75], [2.42, 0.75], [2.42, 1], [1.75, 1]], [[2.42, 0.36], [2.6, 0.36], [2.8, 0.54], [2.8, 0.82], [2.6, 1], [2.42, 1]],
  [[1.75, 0.36], [2.42, 0.36], [2.42, 0.6], [1.75, 0.6]], [[2.02, 0.36], [2.42, 0], [2.86, 0], [2.46, 0.36]],
];
const JR_WIDTH = 2.86;

/** Letters over side s, centred on the middle, d proud. */
function word(m: MeshBuilder, mat: string, s: number, text: string, y0: number, h: number, d: number, style: { weight: number; width: number; gap?: number }): void {
  const w = wordWidth(text, h, style), tris = letters(text, -w / 2, y0, h, false, style);
  m.facets(mat, tris.map(([u, v]): Vec3 => [s * u, v, s * (sideZ(v) + d)]), [0, 0, s]);
}

function markings(m: MeshBuilder, l: Ef66Livery, s: number): void {
  if (l.initials) {
    // the band breaks off between two slanting edges; the initials stand over three louvres
    const flank = (y: number): number => 2.05 + ((y - BLUE_BAND[0]) / (CREASE - BLUE_BAND[0])) * 0.4;
    lay(m, l.body, s, [[-flank(BLUE_BAND[0]), BLUE_BAND[0]], [flank(BLUE_BAND[0]), BLUE_BAND[0]], [flank(CREASE), CREASE], [-flank(CREASE), CREASE]], 0.004);
    lay(m, "jfBlue", s, [[-1.8, 1.38], [1.8, 1.38], [1.98, 1.74], [-1.98, 1.74]], 0.004);
    const h = 0.76, y0 = 2.05;
    // on the wall clear of the louvres, and on every blade
    const middle = (i: number): number => s * (FIRST - PANE / 2 - i * PITCH);
    const clear: P2[][] = [box(-3, 3, 1.9, LOUVRE[0] - 0.01), box(-3, 3, LOUVRE[1] + 0.01, 3)];
    for (const e of [-1, 1]) clear.push(box(Math.min(middle(3) + e * 0.71, middle(3) + e * 0.944), Math.max(middle(3) + e * 0.71, middle(3) + e * 0.944), LOUVRE[0] - 0.01, LOUVRE[1] + 0.01));
    const flat: Piece[] = [], blades: Piece[] = [];
    for (const part of JR) {
      const t = part.map((p): P2 => [s * (p[0] - JR_WIDTH / 2) * h, y0 + p[1] * h]);
      for (const cell of clear) { const q = clipConvex(t, cell); if (q.length >= 3) flat.push({ mat: "jfBlue", pts: q, place: (p) => [p[0], p[1], s * (sideZ(p[1]) + 0.01)], n: [0, 0, s] }); }
      for (const j of [2, 3, 4]) for (let k = 0; k < SLATS; k++) {
        const [a, b] = slat(k);
        const q = clipConvex(t, box(middle(j) - 0.692, middle(j) + 0.692, a, b));
        if (q.length >= 3) blades.push({ mat: "jfBlue", pts: q, place: (p) => [p[0], p[1], s * (HALF_WIDTH + 0.028 - (0.012 * (p[1] - a)) / (b - a))], n: [0, 0.3, s] });
      }
    }
    drawSkin(m, joinSkin(flat));
    drawSkin(m, joinSkin(blades));
    word(m, l.numberMat, s, l.number, 1.84, 0.1, 0.01, { weight: 0.16, width: 0.56 });
  } else {
    word(m, l.numberMat, s, l.number, 1.972, 0.12, 0.01, { weight: 0.16, width: 0.56 });
    ring(m, "chromeDull", s, box(-0.13, 0.13, 1.66, 1.89), box(-0.115, 0.115, 1.675, 1.875), 0.012);
    lay(m, l.recess, s, box(-0.115, 0.115, 1.675, 1.875), 0.01);
  }
}

/** The JNR EF66 in a livery. */
export function jnrEf66(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("body", () => {
    shell(m, l);
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
      openings(m, s);
      for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cabSide(m, l, s, e));
      m.scope("markings", () => markings(m, l, s));
    });
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => atEnd(m, e, () => drawNose(m, l)));
  roofGear(m, l.coolers);
  runningGear(m);
  return m;
}

/** The distant model: the vee of both noses, the raised cab roofs, three bogies. Its heights are few, so that the vee fits. */
export function jnrEf66Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const front = l.hood ? 8.05 : 7.8, lip = l.hood ? 3.62 : 3.69;
  const up: Vec3 = [0, 1, 0];
  const parts: LodPart[] = [
    ...BOGIES.map((b): LodPart => ({ draw: (m) => lodSideBox(m, "gear", [[b - 1.75, 0.08], [b + 1.75, 0.08], [b + 2.1, 1.2], [b - 2.1, 1.2]], -1.2, 1.2, b !== 0) })),
    // the cab roofs rise from the hood's lip, clear of the body's roof; their rear steps stay open
    ...[1, -1].map((e): LodPart => ({
      draw: (m) => {
        const at = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
        lodPolygon(m, l.cabRoof, [at(front, lip, 0.9), at(front, lip, -0.9), at(7.2, 3.87, -0.5), at(7.2, 3.87, 0.5)], [e, 1, 0]);
        lodPolygon(m, l.cabRoof, [at(7.2, 3.87, 0.5), at(7.2, 3.87, -0.5), at(6.4, 3.84, -0.5), at(6.4, 3.84, 0.5)], up);
        for (const s of [-1, 1]) lodPolygon(m, l.cabRoof, [at(front, lip, s * 0.9), at(7.2, 3.87, s * 0.5), at(6.4, 3.84, s * 0.5), at(6.4, 3.685, s * 1.05)], [0, 0.5, s]);
      },
    })),
  ];
  return fitLod({
    palette: { ...PALETTE, ...LOD_PALETTE, ...l.palette },
    shells: [{
      y0: Y0, hw: [[Y0, 1.4], [V_BROW, 1.4], [3.67, 1.12]],
      tip: [[Y0, 8.3], [V_BROW, TIP], [2.85, 8.2], [3.67, 7.67]],
      setback: [[Y0, 0.4], [3.67, 0.4]],
      side: l.lodSide,
      end: l.lodEnd,
      roof: l.roofTop,
      sideWindows: [{ u: [-FIRST, FIRST], y: [2.85, 3.14], mat: LOD_GLASS }],
      endWindows: [{ u: [-1.3, 1.3], y: [2.85, 3.67], mat: LOD_GLASS }],
    }],
    parts,
  }, 100);
}
