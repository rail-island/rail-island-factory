// The MUV 69 (motorovy univerzalni vozik, MTH, from 1969): the two-axle track
// motor car of the Czech and Slovak railways' permanent-way gangs -- a short cab
// at one end, a steel loading deck with a hydraulic crane behind it. Drawn as
// MUV 69.960 (built 1984) stood at Straskov in 2009: red under white, an orange
// band under the windscreens, a black frame, a green crane.
//
// Measured on photographs (assets/muv-69/): MUV 69 023 side-on at Kostelec, at
// 172 px/m over the wheels and 176 px/m over the frame from the wheelbase painted
// on it ("ROZVOR 4200"), gives the lengths and heights; the camera of the 960's
// three-quarter photograph, solved from its frame, cab and wheels (within 6 px),
// gives the widths, the front and the crane, and repeats the 023's window and
// door positions within 0.05 m. Over the frame 6.34 m, over the couplers 6.76 m
// (cs.wikipedia); deck 0.82 m, waist 1.70 m, roof 2.44 m over the rail.
//
// The crane is in muv69Crane.ts.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamValues } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { rect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { DIESEL_PALETTE, c, faceAt, span, tubeSeg, wallAt } from "./smallDieselKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { locoLod } from "./lodLocos.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { crane, craneLodBoxes, upright } from "./muv69Crane.ts";

const PALETTE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  red: c("#d61a2e"),
  redDark: c("#a81624"),
  mesh: c("#6b1420", 0.8),
  meshBar: c("#9c2233", 0.7),
  cabWhite: c("#eef0ee"),
  orange: c("#f7ba5e"),
  seal: c("#1b1c1e", 0.8),
  steel: { color: "#74777a", metallic: 0.3, roughness: 0.5 },
  frameBlack: c("#25282d", 0.7),
  hole: c("#0d0e10", 0.9),
  under: c("#2f2f31", 0.85),
  rust: c("#383736", 0.85),
  leaf: c("#5b5651", 0.8),
  deckSteel: c("#8b9191", 0.7),
  deckSeam: c("#686d6d", 0.8),
  engineBlue: c("#2f63b4"),
  craneGreen: c("#1d7a4f"),
  craneGreenDark: c("#145c3b"),
  legGrey: c("#7d8488", 0.6),
  signBlue: c("#1f4f9c"),
};

/** The number the car carries on its grille and doors. */
export const MUV69_NUMBER = "960";
export const COUPLERS = 6.76 / 2;
const FRAME = 3.17;
const HALF = 1.225;
const Y_SILL = 0.567;
const Y_DECK = 0.817;
/** The axles, 4.20 m apart, the front one under the cab. */
export const AXLES = [1.87, -2.33] as const;
export const WHEEL_R = 0.36;

const CAB_HW = 1.125;
const CAB_REAR = 0.72;
const Y_WAIST = 1.7;
const Y_BAND = 1.8;
const Y_ROOF = 2.4;
const ROOF_TOP = 2.455;

/** The cab front's x at height y: upright to the waist, raked 0.17 m above it. */
const frontX = (y: number): number => (y <= Y_WAIST ? 2.99 - ((y - Y_DECK) * 0.02) / (Y_WAIST - Y_DECK) : 2.97 - ((y - Y_WAIST) * 0.17) / (Y_ROOF - Y_WAIST));
const onFront: Place = (z, y, d) => [frontX(y) + d, y, z];

/** A convex outline with its corners cut round by r. */
function rounded(q: Ring, r: number): Ring {
  const out: Ring = [];
  for (let i = 0; i < q.length; i++) {
    const p = q[(i + q.length - 1) % q.length]!, a = q[i]!, b = q[(i + 1) % q.length]!;
    const lp = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const s: [number, number] = [a[0] + ((p[0] - a[0]) * r) / lp, a[1] + ((p[1] - a[1]) * r) / lp];
    const e: [number, number] = [a[0] + ((b[0] - a[0]) * r) / lb, a[1] + ((b[1] - a[1]) * r) / lb];
    out.push(s, [(s[0] + e[0] + 2 * a[0]) / 4, (s[1] + e[1] + 2 * a[1]) / 4], e);
  }
  return out;
}

/** A pane of four corners (bottom left, bottom right, top right, top left) in its black rubber seal, `d` off the wall. */
function screenPane(m: MeshBuilder, at: Place, n: Vec3, q: Ring, d = 0): void {
  const cu = (q[0]![0] + q[1]![0] + q[2]![0] + q[3]![0]) / 4, cv = (q[0]![1] + q[1]![1] + q[2]![1] + q[3]![1]) / 4;
  const grown = (g: number): Ring => q.map(([u, v]): [number, number] => [u + Math.sign(u - cu) * g, v + Math.sign(v - cv) * g]);
  m.scope("seal", () => surfacePanel(m, "seal", at, n, rounded(grown(0.012), 0.07), -0.004, d + 0.012));
  m.scope("glass", () => surfacePanel(m, "glass", at, n, rounded(grown(-0.016), 0.055), -0.002, d + 0.02));
}

/** An accent over the letter `i` of a text: a caron or an acute. */
type Mark = readonly [i: number, kind: "caron" | "acute"];

/** Painted text centred at (u, v), its letters h high, with its Czech accents as `marks`. */
function text(m: MeshBuilder, mat: string, at: Place, n: Vec3, t: string, u: number, v: number, h: number, d: number, flip: boolean, wide = 0.5, stroke = 0.15, marks: readonly Mark[] = []): void {
  const w = h * wide, gap = h * 0.1;
  const start = strokeWidth(t, w, gap) / 2;
  m.facets(mat, strokeText(t, flip ? u + start : u - start, v - h / 2, h, w, gap, flip, h * stroke).map(([a, b]) => at(a, b, d)), n);
  const dir = flip ? -1 : 1, k = h * stroke * 0.5;
  for (const [i, kind] of marks) {
    const c0 = u + dir * (i * (w + gap) + w / 2 - start), y0 = v + h * 0.64, y1 = v + h * 0.86;
    const bar = (x0: number, a: number, x1: number, b: number): void => surfaceDecal(m, mat, at, n, [[[x0 - k, a], [x0 + k, a], [x1 + k, b], [x1 - k, b]]], d);
    if (kind === "acute") bar(c0 - dir * w * 0.1, y0, c0 + dir * w * 0.2, y1);
    else {
      bar(c0 - k, y0, c0 - w * 0.25 - k, y1);
      bar(c0 + k, y0, c0 + w * 0.25 + k, y1);
    }
  }
}

/** A flat ring painted about (u, v). */
function ringDecal(m: MeshBuilder, mat: string, at: Place, n: Vec3, u: number, v: number, r0: number, r1: number, d: number): void {
  const a = ngon(20, r0, 0, u, v), b = ngon(20, r1, 0, u, v);
  surfaceDecal(m, mat, at, n, a.map((p, i): Ring => [p, a[(i + 1) % 20]!, b[(i + 1) % 20]!, b[i]!]), d);
}

// ---------------------------------------------------------------------------
// The cab

/** The side windows: the raked front one, the sliding door's, the narrow one behind the door. */
const SIDE_WINDOWS: ReadonlyArray<Ring> = [
  [[2.2, 1.805], [2.865, 1.805], [2.755, 2.315], [2.2, 2.315]],
  [[1.175, 1.815], [2.05, 1.815], [2.05, 2.32], [1.175, 2.32]],
  [[0.79, 1.805], [1.06, 1.805], [1.06, 2.32], [0.79, 2.32]],
];
const DOOR: readonly [number, number] = [1.11, 2.14];

function cabSide(m: MeshBuilder, s: number): void {
  const at = wallAt(s, CAB_HW), n: Vec3 = [0, 0, s], flip = s < 0;
  m.scope("wall", () => {
    surfaceDecal(m, "red", at, n, [[[CAB_REAR, Y_DECK], [frontX(Y_DECK), Y_DECK], [frontX(Y_WAIST), Y_WAIST], [CAB_REAR, Y_WAIST]]], 0);
    surfaceDecal(m, "cabWhite", at, n, [[[CAB_REAR, Y_WAIST], [frontX(Y_WAIST), Y_WAIST], [frontX(Y_ROOF), Y_ROOF], [CAB_REAR, Y_ROOF]]], 0);
  });
  // the sliding door: a leaf hung outside the wall, its rail over it
  m.scope("door", () => {
    surfacePanel(m, "red", at, n, rect(DOOR[0], 0.95, DOOR[1], Y_WAIST), -0.004, 0.022);
    surfacePanel(m, "cabWhite", at, n, rect(DOOR[0], Y_WAIST, DOOR[1], 2.355), -0.004, 0.022);
    surfaceDecal(m, "seal", at, n, [rect(DOOR[1], 0.95, DOOR[1] + 0.012, 2.355), rect(DOOR[0] - 0.012, 0.95, DOOR[0], 2.355)], 0.004);
    m.scope("rail", () => block(m, "cabWhite", 0.95, DOOR[1], 2.362, 2.382, ...side(s, CAB_HW - 0.004, CAB_HW + 0.03)));
    m.scope("roller", () => block(m, "red", 1.1, 1.28, 0.845, 0.925, ...side(s, CAB_HW - 0.004, CAB_HW + 0.045)));
    m.scope("latch", () => {
      block(m, "redDark", 0.985, 1.075, 1.45, 1.69, ...side(s, CAB_HW - 0.004, CAB_HW + 0.012));
      tubeSeg(m, "steel", [1.085, 1.56, s * (CAB_HW + 0.05)], [1.085, 1.71, s * (CAB_HW + 0.05)], 0.014);
      block(m, "steel", 1.07, 1.16, 1.555, 1.585, ...side(s, CAB_HW + 0.018, CAB_HW + 0.06));
    });
  });
  m.scope("ledge", () => block(m, "red", DOOR[1] + 0.02, 2.975, 0.955, 0.98, ...side(s, CAB_HW - 0.004, CAB_HW + 0.022)));
  SIDE_WINDOWS.forEach((q, i) => m.scope(`window ${i + 1}`, () => screenPane(m, at, n, q, i === 1 ? 0.022 : 0)));
  m.scope("lettering", () => {
    const D = 0.026;
    // "MUV-69." and the smaller serial, as the 960 has them; the text runs toward -x on the -Z side
    const dir = flip ? -1 : 1, mid = 1.62;
    text(m, "white", at, n, "MUV-69.", mid - dir * 0.13, 1.065, 0.155, D, flip, 0.44, 0.17);
    text(m, "white", at, n, MUV69_NUMBER, mid + dir * 0.32, 1.02, 0.07, D, flip);
    m.scope("SZDC plate", () => {
      surfaceDecal(m, "white", at, n, [rect(1.44, 1.415, 1.78, 1.565)], D);
      text(m, "signBlue", at, n, "SZDC", 1.61, 1.488, 0.07, D + 0.004, flip, 0.85, 0.2, [[1, "caron"]]);
      surfaceDecal(m, "signBlue", at, n, [rect(1.5, 1.437, 1.74, 1.444)], D + 0.004);
    });
    m.scope("axle load A", () => {
      surfaceDecal(m, "white", at, n, [rect(1.56, 1.215, 1.655, 1.325)], D);
      text(m, "seal", at, n, "A", 1.6075, 1.27, 0.07, D + 0.004, flip, 0.6);
    });
    m.scope("speed", () => {
      ringDecal(m, "white", at, n, 0.915, 1.48, 0.094, 0.108, 0.005);
      text(m, "white", at, n, "40", 0.915, 1.503, 0.07, 0.005, flip);
      text(m, "white", at, n, "km", 0.915, 1.43, 0.04, 0.005, flip);
    });
    m.scope("vent", () => {
      surfaceDecal(m, "redDark", at, n, [rect(0.87, 1.05, 1.04, 1.215)], 0.004);
      surfaceDecal(m, "mesh", at, n, [0, 1, 2, 3, 4, 5].map((k) => rect(0.885, 1.063 + k * 0.025, 1.025, 1.073 + k * 0.025)), 0.008);
    });
  });
}

/** The half width of the radiator box at the cab wall and at its face. */
const BOX_WALL = 0.44, BOX_FACE = 0.34;
/** The radiator box's face: 0.28 m ahead of the cab at the top, leaning back below. */
const boxX = (y: number): number => 3.16 + ((y - 0.835) * 0.09) / 0.765;
const onBox: Place = (z, y, d) => [boxX(y) + d, y, z];

function radiatorBox(m: MeshBuilder): void {
  const y0 = 0.835, y1 = 1.6, yw = 1.665;
  m.facets("red", [onBox(-BOX_FACE, y0, 0), onBox(BOX_FACE, y0, 0), onBox(BOX_FACE, y1, 0), onBox(-BOX_FACE, y0, 0), onBox(BOX_FACE, y1, 0), onBox(-BOX_FACE, y1, 0)], [1, 0, 0]);
  for (const s of [-1, 1]) {
    const a = onBox(s * BOX_FACE, y0, 0), b = onBox(s * BOX_FACE, y1, 0);
    const wt: Vec3 = [frontX(yw) - 0.004, yw, s * BOX_WALL], wb: Vec3 = [frontX(y0) - 0.004, y0, s * BOX_WALL];
    m.facets("red", [a, b, wt, a, wt, wb], [0.2, 0, s]);
  }
  const corners = (y: number, yb: number): Vec3[] => [onBox(-BOX_FACE, y, 0), onBox(BOX_FACE, y, 0), [frontX(yb) - 0.004, yb, BOX_WALL], [frontX(yb) - 0.004, yb, -BOX_WALL]];
  const under = corners(y0, y0);
  m.facets("redDark", [under[0]!, under[1]!, under[2]!, under[0]!, under[2]!, under[3]!], [0, -1, 0]);
  // the sloping lid laps over the face and the sides
  m.scope("lid", () => m.slab("red", [
    [boxX(y1) + 0.025, y1 + 0.004, -BOX_FACE - 0.012], [boxX(y1) + 0.025, y1 + 0.004, BOX_FACE + 0.012],
    [frontX(yw) - 0.004, yw + 0.022, BOX_WALL + 0.012], [frontX(yw) - 0.004, yw + 0.022, -BOX_WALL - 0.012],
  ], [0, -0.016, 0]));
  m.scope("grille", () => {
    const n: Vec3 = [1, 0, 0];
    surfacePanel(m, "red", onBox, n, rect(-0.315, 0.87, 0.315, 1.55), -0.004, 0.014);
    surfaceDecal(m, "mesh", onBox, n, [rect(-0.285, 0.9, 0.285, 1.52)], 0.018);
    const bars: Ring[] = [];
    for (let i = 0; i < 24; i++) bars.push(rect(-0.285, 0.91 + i * 0.0253, 0.285, 0.922 + i * 0.0253));
    surfaceDecal(m, "meshBar", onBox, n, bars, 0.022);
    m.scope("rain lip", () => m.slab("red", [onBox(-0.31, 1.54, 0.012), onBox(0.31, 1.54, 0.012), onBox(0.31, 1.522, 0.05), onBox(-0.31, 1.522, 0.05)], [0, -0.01, 0]));
    m.scope("number", () => {
      text(m, "white", onBox, n, "MUV-69", 0, 1.33, 0.135, 0.027, true, 0.48, 0.16);
      text(m, "white", onBox, n, MUV69_NUMBER, 0, 1.13, 0.135, 0.027, true, 0.48, 0.16);
    });
  });
}

/** A lamp on the roof edge at end e: its stand, a deep dark casing and the lens. */
function roofLamp(m: MeshBuilder, e: number, x: number, z: number, lens: string, r: number): void {
  const y = ROOF_TOP + 0.03 + r;
  block(m, "seal", x - 0.02, x + 0.02, ROOF_TOP, y, z - 0.02, z + 0.02);
  const back = ngon(12, r * 0.55, 0, z, y), rim = ngon(12, r, 0, z, y), glass = ngon(12, r * 0.88, 0, z, y), tip = ngon(12, r * 0.45, 0, z, y);
  const at = (d: number): number => x + e * d;
  if (e > 0) m.sweep("seal", "x", back, at(-0.055), rim, at(0));
  else m.sweep("seal", "x", rim, at(0), back, at(-0.055));
  const [a, b] = span(at(0), at(0.05));
  m.sweep("seal", "x", rim, a, rim, b);
  if (e > 0) m.sweep(lens, "x", glass, at(0.05), tip, at(0.075));
  else m.sweep(lens, "x", tip, at(0.075), glass, at(0.05));
}

function cab(m: MeshBuilder): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => cabSide(m, s));
  m.scope("front", () => {
    const n: Vec3 = [1, 0, 0];
    m.scope("wall", () => {
      surfaceDecal(m, "red", onFront, n, [rect(-CAB_HW, Y_DECK, CAB_HW, Y_WAIST)], 0);
      surfaceDecal(m, "orange", onFront, n, [rect(-CAB_HW, Y_WAIST, CAB_HW, Y_BAND)], 0);
      surfaceDecal(m, "cabWhite", onFront, n, [rect(-CAB_HW, Y_BAND, CAB_HW, Y_ROOF)], 0);
    });
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right screen" : "left screen", () => {
        const q: Ring = s > 0 ? [[0.045, 1.825], [1.07, 1.825], [1.01, 2.325], [0.045, 2.325]] : [[-1.07, 1.825], [-0.045, 1.825], [-0.045, 2.325], [-1.01, 2.325]];
        screenPane(m, onFront, n, q);
        // the wiper hung from the top of the pane, swung out to the right as seen from inside
        m.scope("wiper", () => {
          const top = onFront(s * 0.52 - 0.02, 2.345, 0.03), mid = onFront(s * 0.52 + 0.1, 2.2, 0.05);
          m.rod("seal", onFront(s * 0.52 - 0.02, 2.345, -0.005), top, 0.022, 6);
          m.rod("legGrey", top, mid, 0.009, 4);
          m.rod("legGrey", onFront(s * 0.52 - 0.02, 2.33, 0.04), onFront(s * 0.52 + 0.12, 2.12, 0.04), 0.009, 4);
          m.rod("seal", onFront(s * 0.52 - 0.02, 2.27, 0.034), onFront(s * 0.52 + 0.26, 1.88, 0.034), 0.014, 4);
        });
      });
    // the welded ledge on the +Z half beside the radiator box
    m.scope("ledge", () => block(m, "red", frontX(1.31) - 0.004, frontX(1.31) + 0.022, 1.3, 1.325, 0.47, 1.1));
    m.scope("radiator box", () => radiatorBox(m));
  });
  m.scope("rear", () => {
    const at = faceAt(-1, -CAB_REAR), n: Vec3 = [-1, 0, 0];
    m.scope("wall", () => {
      surfaceDecal(m, "red", at, n, [rect(-CAB_HW, Y_DECK, CAB_HW, Y_WAIST)], 0);
      surfaceDecal(m, "cabWhite", at, n, [rect(-CAB_HW, Y_WAIST, CAB_HW, Y_ROOF)], 0);
    });
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right pane" : "left pane", () => {
        const [a, b] = span(s * 0.06, s * 1.02);
        screenPane(m, at, n, [[a, 1.83], [b, 1.83], [b, 2.3], [a, 2.3]]);
      });
  });
  // the flat sheet roof standing out all round, folded down at its edge
  m.scope("roof", () => {
    const plan = (g: number): Ring => [[0.62 + g, -1.185 + g], [0.62 + g, 1.185 - g], [2.885 - g, 1.185 - g], [2.885 - g, -1.185 + g]];
    m.prism("cabWhite", plan(0), Y_ROOF - 0.012, ROOF_TOP - 0.008);
    m.cap("cabWhite", plan(0), Y_ROOF - 0.012, false);
    m.loft("cabWhite", plan(0.012), ROOF_TOP - 0.008, plan(0.1), ROOF_TOP + 0.008);
  });
  m.scope("lamps", () => {
    for (const e of [1, -1])
      for (const s of [-1, 1])
        m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          const x = e > 0 ? 2.74 : 0.78;
          m.scope("head", () => roofLamp(m, e, x, s * 0.79, "lampHead", 0.1));
          m.scope("tail", () => roofLamp(m, e, x, s * 1.0, "lampRed", 0.085));
        });
  });
}

// ---------------------------------------------------------------------------
// The frame

function sill(m: MeshBuilder, s: number): void {
  const at = wallAt(s, HALF), n: Vec3 = [0, 0, s], flip = s < 0;
  block(m, "frameBlack", -FRAME, FRAME, Y_SILL, Y_DECK, ...side(s, HALF - 0.05, HALF));
  block(m, "frameBlack", -FRAME + 0.05, FRAME - 0.05, Y_SILL, Y_SILL + 0.02, ...side(s, HALF - 0.14, HALF - 0.05));
  // the welded ribs, each with an eye for the stakes and lashings
  for (const x of [0.6, -0.78, -1.96])
    m.scope("rib", () => {
      block(m, "frameBlack", x - 0.008, x + 0.008, Y_SILL + 0.02, Y_DECK - 0.012, ...side(s, HALF, HALF + 0.03));
      sweepZ(m, "frameBlack", ngon(10, 0.036, 0, x - 0.045, Y_DECK - 0.05), side(s, HALF, HALF + 0.022));
      surfaceDecal(m, "steel", wallAt(s, HALF + 0.022), n, [ngon(8, 0.013, 0, x - 0.045, Y_DECK - 0.05)], 0.004);
    });
  m.scope("lettering", () => {
    const D = 0.005;
    // as the 960's left sill reads, front to back; the right one repeats the texts in the same places
    const small = (t: string, x: number, y: number, h: number, marks: readonly Mark[] = []): void => text(m, "white", at, n, t, x, y, h, D, flip, 0.62, 0.16, marks);
    m.scope("MTH badge", () => {
      ringDecal(m, "white", at, n, 3.0, 0.692, 0.088, 0.1, D);
      // a rail section between M and H
      surfaceDecal(m, "white", at, n, [rect(2.965, 0.725, 3.035, 0.752), rect(2.992, 0.64, 3.008, 0.725), rect(2.94, 0.628, 3.06, 0.64)], D);
      surfaceDecal(m, "white", at, n, [[[3.008, 0.672], [3.065, 0.71], [3.065, 0.725], [3.008, 0.69]], [[2.992, 0.672], [2.992, 0.69], [2.935, 0.725], [2.935, 0.71]]], D);
    });
    small("ZARADITEL-SDC-USTI", 2.5, 0.69, 0.045, [[2, "caron"], [14, "acute"], [17, "acute"]]);
    small("HMOTNOST - 8500 kg", 1.75, 0.728, 0.045);
    small("NOSNOST - 8000 kg", 1.75, 0.65, 0.045);
    m.scope("overhaul", () => {
      const [a, b, y0, y1] = [0.77, 1.09, 0.6, 0.755];
      const t = 0.006, ym = (y0 + y1) / 2;
      surfaceDecal(m, "white", at, n, [
        rect(a, y0, b, y0 + t), rect(a, y1 - t, b, y1), rect(a, y0 + t, a + t, y1 - t), rect(b - t, y0 + t, b, y1 - t),
        rect(a + t, ym - t / 2, b - t, ym + t / 2),
      ], D);
      small("REV.12 04", 0.93, 0.717, 0.036);
      small("BUD.PR.10", 0.93, 0.638, 0.036);
    });
    small("BRZDA AUTOMOBILOVA", -0.02, 0.69, 0.045, [[17, "acute"]]);
    small("ROK V. 1984", -1.35, 0.69, 0.045);
    small("ROZVOR 4200 mm", -2.52, 0.69, 0.045);
  });
}

/**
 * One end of the frame: the beam with its two round holes, the lashing posts, their cross bar and the
 * coupling jaw. The front posts stand up past the deck; at the tail they only hang below it (the 023's side, and the 960's deck behind the crane).
 */
function frameEnd(m: MeshBuilder, e: number): void {
  const X = (a: number, b: number): [number, number] => span(e * a, e * b);
  const n: Vec3 = [e, 0, 0];
  m.scope("beam", () => {
    block(m, "frameBlack", ...X(FRAME - 0.05, FRAME - 0.0005), Y_SILL, Y_DECK, -HALF + 0.05, HALF - 0.05);
    for (const z of [-0.9, 0.9]) {
      surfaceDecal(m, "hole", faceAt(e, FRAME), n, [ngon(16, 0.093, 0, z, 0.7)], 0.004);
      block(m, "frameBlack", ...X(FRAME - 0.04, FRAME + 0.03), Y_SILL - 0.012, Y_SILL - 0.0005, z - 0.12, z + 0.12);
    }
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right post" : "left post", () => {
      const z = s * 0.58, w = 0.09;
      // the face plate, rounded at both ends, an eye in each
      const o: Ring = [];
      const top = e > 0 ? 0.98 : 0.71;
      for (const [y, a0] of [[top, 0], [0.33, Math.PI]] as const) for (let i = 0; i <= 6; i++) o.push([z + w * Math.cos(a0 + (Math.PI * i) / 6), y + w * Math.sin(a0 + (Math.PI * i) / 6)]);
      const [a, b] = X(FRAME + 0.075, FRAME + 0.1);
      m.sweep("frameBlack", "x", o, a, o, b);
      for (const y of [top + 0.02, 0.31]) for (const f of [-1, 1]) surfaceDecal(m, "steel", (u, v, d) => [f > 0 ? b + d : a - d, v, u], [f, 0, 0], [ngon(10, 0.028, 0, z, y)], 0.004);
      // the web behind it, down past the beam and up over the deck
      const web: Ring = [[FRAME, e > 0 ? Y_DECK + 0.12 : 0.76], [FRAME, 0.36], [FRAME + 0.076, 0.27], [FRAME + 0.076, top]];
      const wz: [number, number] = [z - 0.015, z + 0.015];
      sweepZ(m, "frameBlack", e > 0 ? web : web.map(([x, y]): [number, number] => [-x, y]), wz);
      for (const y of e > 0 ? [Y_DECK - 0.012, Y_SILL + 0.06] : [Y_SILL + 0.06]) block(m, "frameBlack", ...X(FRAME, FRAME + 0.077), y, y + 0.018, z - 0.12, z + 0.12);
      for (const k of [0, 1, 2]) for (const d of [-0.115, 0.115]) block(m, "under", ...X(FRAME, FRAME + 0.012), 0.655 + k * 0.045, 0.675 + k * 0.045, z + d - 0.01, z + d + 0.01);
    });
  m.scope("cross bar", () => {
    block(m, "frameBlack", ...X(FRAME - 0.03, FRAME + 0.07), 0.39, 0.41, -0.565, 0.565);
    block(m, "frameBlack", ...X(FRAME + 0.0, FRAME + 0.055), 0.41, 0.49, -0.565, 0.565);
    block(m, "frameBlack", ...X(FRAME - 0.03, FRAME + 0.07), 0.49, 0.51, -0.565, 0.565);
  });
  m.scope("coupling", () => {
    for (const z of [-0.09, 0.09]) block(m, "frameBlack", ...X(FRAME, COUPLERS), 0.565, 0.8, z - 0.012, z + 0.012);
    for (const y of [0.63, 0.72]) block(m, "frameBlack", ...X(FRAME, COUPLERS - 0.02), y, y + 0.02, -0.078, 0.078);
    upright(m, "steel", ngon(8, 0.017, 0, e * (COUPLERS - 0.06), 0), 0.55, 0.835);
  });
  m.scope("brake hose", () => {
    const z = -0.32;
    m.rod("rubber", [e * (FRAME - 0.12), 0.46, z + 0.1], [e * (FRAME - 0.02), 0.31, z + 0.07], 0.024, 6);
    m.rod("rubber", [e * (FRAME - 0.02), 0.31, z + 0.07], [e * (FRAME + 0.02), 0.31, z - 0.03], 0.024, 6);
    block(m, "hazardRed", ...X(FRAME - 0.01, FRAME + 0.05), 0.275, 0.335, z - 0.12, z - 0.04);
  });
}

function wheels(m: MeshBuilder): void {
  const N = 20, R = WHEEL_R, ay = R * Math.cos(Math.PI / N);
  AXLES.forEach((x, i) => {
    // toward the middle of the car
    const inward = i === 0 ? -1 : 1;
    m.scope("wheelset", () => {
      const axle = ngon(8, 0.06, 0, x, ay);
      m.sweep("under", "z", axle, -1.0, axle, 1.0);
      m.scope("final drive", () => {
        const a = ngon(10, 0.17, 0, x, ay), b = ngon(10, 0.09, 0, x, ay);
        m.sweep("under", "z", b, -0.3, a, -0.06);
        m.sweep("under", "z", a, -0.06, a, 0.12);
        m.sweep("under", "z", a, 0.12, b, 0.3);
        const nose = ngon(8, 0.08, 0, 0.02, ay + 0.02);
        m.sweep("under", "x", nose, x, nose, x + inward * 0.36);
      });
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        sweepZ(m, "rust", ngon(N, R * 0.9, Math.PI / N, x, ay), side(s, 0.795, 0.808));
        surfaceDecal(m, "hole", wallAt(s, 0.808), [0, 0, s], [ngon(8, 0.028, 0, x + 0.2, ay - 0.09), ngon(8, 0.028, 0, x - 0.2, ay + 0.09), ngon(8, 0.028, 0, x - 0.09, ay - 0.2)], 0.004);
        m.scope("drum", () => {
          sweepZ(m, "under", ngon(16, 0.142, 0, x, ay), side(s, 0.808, 1.0));
          sweepZ(m, "rust", ngon(16, 0.118, 0, x, ay), side(s, 1.0, 1.03));
          sweepZ(m, "under", ngon(8, 0.055, 0, x, ay), side(s, 1.03, 1.075));
        });
      }
    });
    // the leaf springs outside the wheels: three leaves, their buckle on the drum, hung from the sill
    for (const s of [-1, 1])
      m.scope("spring", () => {
        const xc = x + inward * 0.07, zz = side(s, 0.9, 0.98);
        const leaf = (half: number, y: number): void => {
          block(m, "leaf", xc - half * 0.5, xc + half * 0.5, y, y + 0.016, ...zz);
          for (const d of [-1, 1]) {
            const [a, b] = [xc + d * half * 0.5, xc + d * half];
            const q: Ring = [[a, y], [b, y + 0.02], [b, y + 0.036], [a, y + 0.016]];
            sweepZ(m, "leaf", q, zz);
          }
        };
        leaf(0.28, 0.5);
        leaf(0.4, 0.5175);
        leaf(0.5, 0.535);
        block(m, "under", x - 0.05, x + 0.05, 0.47, 0.57, ...side(s, 0.885, 0.995));
        for (const d of [-0.47, 0.47]) {
          block(m, "under", xc + d - 0.035, xc + d + 0.035, 0.5, 0.79, ...side(s, 0.91, 0.97));
          sweepZ(m, "under", ngon(8, 0.032, 0, xc + d, 0.56), side(s, 0.885, 0.995));
        }
      });
    m.scope("brake rigging", () => {
      for (const s of [-1, 1])
        for (const d of [-1, 1]) {
          const q: Ring = [[x + d * (R + 0.012), ay - 0.1], [x + d * (R + 0.012), ay + 0.1], [x + d * (R + 0.07), ay + 0.1], [x + d * (R + 0.07), ay - 0.1]];
          sweepZ(m, "under", q, side(s, 0.68, 0.785));
          block(m, "under", ...span(x + d * (R + 0.03), x + d * (R + 0.06)), ay + 0.1, 0.79, ...side(s, 0.71, 0.75));
        }
      for (const d of [-1, 1]) block(m, "under", ...span(x + d * (R + 0.035), x + d * (R + 0.065)), ay - 0.03, ay + 0.01, -0.68, 0.68);
    });
  });
}

/** What hangs under the frame: the step, the blue hydraulic unit in its cradle, the shaft and the air tank. */
function underHung(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right step" : "left step", () => {
      block(m, "frameBlack", 1.09, 2.22, 0.275, 0.315, ...side(s, 1.09, 1.2));
      block(m, "under", 1.1, 2.21, 0.315, 0.32, ...side(s, 1.1, 1.19));
      block(m, "frameBlack", 1.09, 1.13, 0.315, Y_SILL, ...side(s, 1.16, 1.195));
      block(m, "frameBlack", 2.18, 2.22, 0.315, Y_SILL, ...side(s, 1.1, 1.135));
    });
  m.scope("hydraulic unit", () => {
    for (const s of [-1, 1]) {
      for (const x of [-0.24, 0.36]) block(m, "frameBlack", x, x + 0.04, 0.25, Y_SILL, ...side(s, 1.12, 1.18));
      block(m, "frameBlack", -0.24, 1.09, 0.25, 0.285, ...side(s, 1.115, 1.185));
    }
    // the -Z side as photographed: two blue vessels end to end, a pump and its pipes
    const big = ngon(14, 0.125, 0, -0.98, 0.42);
    m.sweep("engineBlue", "x", big, -0.17, big, 0.34);
    const cap = ngon(14, 0.08, 0, -0.98, 0.42);
    m.sweep("engineBlue", "x", cap, -0.2, big, -0.17);
    m.sweep("engineBlue", "x", big, 0.42, big, 0.62);
    m.sweep("engineBlue", "x", big, 0.62, cap, 0.66);
    block(m, "engineBlue", 0.68, 1.06, 0.33, 0.55, -1.08, -0.6);
    block(m, "engineBlue", 0.42, 1.055, 0.315, 0.5, -0.6, 0.55);
    upright(m, "engineBlue", ngon(10, 0.06, 0, 0.9, -1.1), 0.31, 0.43);
    upright(m, "engineBlue", ngon(10, 0.075, 0, 0.9, -1.1), 0.43, 0.45);
    m.rod("engineBlue", [0.9, 0.34, -1.12], [0.52, 0.34, -1.1], 0.018, 6);
    m.rod("engineBlue", [0.52, 0.34, -1.1], [0.52, 0.52, -1.1], 0.018, 6);
    upright(m, "engineBlue", ngon(8, 0.034, 0, 0.52, -1.1), 0.375, 0.4);
    // the other side was not photographed: a plain locker, as the 023 has there
    m.scope("locker", () => {
      block(m, "under", -0.18, 1.06, 0.29, 0.56, 0.62, 1.1);
      surfaceDecal(m, "hole", wallAt(1, 1.1), [0, 0, 1], [rect(0.435, 0.3, 0.445, 0.55), rect(0.1, 0.48, 0.2, 0.495), rect(0.68, 0.48, 0.78, 0.495)], 0.004);
    });
  });
  m.scope("engine and shaft", () => {
    const shaft = ngon(8, 0.04, 0, 0.02, 0.38);
    m.sweep("under", "x", shaft, -1.98, shaft, 1.52);
    block(m, "under", 0.6, 1.36, 0.3, 0.62, -0.42, 0.36);
    block(m, "under", -0.35, 0.3, 0.3, 0.58, -0.3, 0.3);
  });
  m.scope("air tank", () => {
    const tank = ngon(14, 0.15, 0, -0.95, 0.44);
    sweepZ(m, "under", tank, [-0.98, 0.98]);
    for (const z of [-0.6, 0.6]) block(m, "rust", -1.12, -0.78, 0.585, 0.605, z - 0.03, z + 0.03);
  });
  m.scope("tool box", () => block(m, "under", -1.7, -1.25, 0.35, 0.6, -0.9, 0.9));
}

function underframe(m: MeshBuilder): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right sill" : "left sill", () => sill(m, s));
  m.scope("girders", () => {
    for (const s of [-1, 1]) block(m, "under", -FRAME + 0.05, FRAME - 0.05, 0.62, 0.79, ...side(s, 0.44, 0.52));
    for (const x of [-2.86, -1.62, -0.78, 0.6, 1.3, 2.62]) block(m, "under", x - 0.03, x + 0.03, 0.625, 0.788, -HALF + 0.05, HALF - 0.05);
  });
  m.scope("deck", () => {
    block(m, "frameBlack", CAB_REAR + 0.002, FRAME - 0.0505, 0.789, Y_DECK - 0.005, -HALF + 0.0505, HALF - 0.0505);
    block(m, "deckSteel", -FRAME + 0.0505, CAB_REAR, 0.789, Y_DECK - 0.005, -HALF + 0.0505, HALF - 0.0505);
    // the plates' joints and the chequered plate at the tail
    const top: Place = (x, z, d) => [x, Y_DECK - 0.005 + d, z];
    const w = HALF - 0.055;
    surfaceDecal(m, "deckSeam", top, [0, 1, 0], [-0.55, -1.9].map((x) => rect(x - 0.007, -w, x + 0.007, w)), 0.004);
    surfaceDecal(m, "deckSeam", top, [0, 1, 0], [rect(-1.893, -0.007, -0.557, 0.007), rect(-0.543, -0.007, CAB_REAR - 0.01, 0.007)], 0.004);
    const treads: Ring[] = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 15; j++) {
      const x = -1.99 - i * 0.13, z = -1.05 + j * 0.15;
      if (x < -2.4 && Math.abs(z) < 0.5) continue;
      const d = (i + j) % 2 === 0 ? 1 : -1;
      treads.push([[x - 0.03, z - d * 0.024 - 0.005], [x + 0.03, z + d * 0.024 - 0.005], [x + 0.03, z + d * 0.024 + 0.005], [x - 0.03, z - d * 0.024 + 0.005]]);
    }
    m.scope("chequer", () => surfaceDecal(m, "deckSeam", top, [0, 1, 0], treads, 0.004));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => frameEnd(m, e));
  m.scope("running gear", () => wheels(m));
  m.scope("under the frame", () => underHung(m));
}

/** The MUV 69 track motor car with its crane. */
export function muv69(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("cab", () => cab(m));
  m.scope("underframe", () => underframe(m));
  m.scope("crane", () => crane(m, Y_DECK - 0.005));
  return m;
}

/** The MUV 69 for distant views (docs/models/lod.md, lodLocos.ts): the cab, the frame with its deck, the crane, the wheelsets. */
export function muv69Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  return locoLod({
    palette: PALETTE,
    shells: [{
      y0: Y_DECK,
      hw: [[Y_DECK, CAB_HW], [ROOF_TOP, CAB_HW]],
      front: { tip: [[Y_DECK, 2.99], [Y_WAIST, 2.97], [ROOF_TOP, 2.8]] },
      rear: { tip: [[Y_DECK, CAB_REAR], [ROOF_TOP, CAB_REAR]] },
      side: [[Y_DECK, Y_WAIST, "red"], [Y_WAIST, ROOF_TOP, "cabWhite"]],
      roof: "cabWhite",
      endWindows: [{ mat: LOD_GLASS, u: [-1.03, 1.03], y: [1.83, 2.32] }],
      sideWindows: [{ mat: LOD_GLASS, u: [0.8, 2.78], y: [1.82, 2.32] }],
    }],
    boxes: [
      { name: "frame", mat: "frameBlack", x: [-FRAME, FRAME], y: [Y_SILL, Y_DECK], w: HALF, top: "deckSteel" },
      { name: "radiator box", mat: "mesh", x: [2.98, 3.2], y: [Y_DECK, 1.62], w: 0.36, optional: 8, top: "red" },
      ...craneLodBoxes(Y_DECK),
    ],
    gear: AXLES.map((x) => ({ xc: x, half: WHEEL_R, top: Y_SILL, hz: 0.82 })),
  }, budget);
}
