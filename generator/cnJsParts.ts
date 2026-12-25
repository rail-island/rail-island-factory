// The running gear, front end castings, lettering and small parts of the China Railways JS (cnJs.ts,
// cnJsEngine.ts, cnJsTender.ts): the pierced disc drivers, the cylinder casing with the big round
// valve chest along its top, the trailing truck, the red pilot spreading from its two cheeks.
// The rods, the lamp and the knuckle coupler are the QJ's castings (cnQjParts.ts): the
// Datong works built both classes. See docs/models/china-locos.md, "The CR JS's body".
//
// Lengths are metres along the engine from its front coupler face, y up from the rail top, z across
// (+z the right side), read through the cameras fitted to five photographs (assets/cr-js/SOURCES.md).

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { annulus, disc, pipe, sidePlate, tyreBack } from "./deSteam01Parts.ts";
import { qjGear } from "./cnQjParts.ts";
import type { RunningGearSpec, SteamEngine } from "./steamGear.ts";
import type { Pt, Steam } from "./steamParts.ts";

/** JS 6500 (Datong, 1981-86), at the Guangzhou Railway Museum: the number on its lamp plate and cab sides. */
export const JS_NUMBER = "6500";

const mat = (color: string, roughness: number): MaterialSpec => ({ color, roughness });
const metal = (color: string, roughness: number, metallic: number): MaterialSpec => ({ color, roughness, metallic });

/** Black upper works, red drivers, pilot, beams, front board and sole bars; white tyres, rails and edges. */
export const JS_PALETTE: Record<string, MaterialSpec> = {
  paint: mat("#28292c", 0.45),
  black: mat("#1b1c1e", 0.7),
  dark: mat("#0d0e0f", 0.95),
  frame: mat("#191a1c", 0.75),
  smokebox: mat("#303136", 0.55),
  door: mat("#3a3b41", 0.5),
  roof: mat("#2b2c2f", 0.65),
  sheet: mat("#2a2c2f", 0.42),
  seam: mat("#3b3d42", 0.5),
  fitting: mat("#303236", 0.6),
  pipe: mat("#383a3f", 0.55),
  white: mat("#e8e6df", 0.55),
  tyre: mat("#e2e0d8", 0.5),
  tread: metal("#55524f", 0.5, 0.35),
  // the drivers red, the carrying wheels black
  wheel: mat("#b3222a", 0.55),
  disc: mat("#202124", 0.6),
  coal: mat("#17181a", 0.9),
  hub: metal("#c6c3b9", 0.5, 0.1),
  red: mat("#b3222a", 0.55),
  beam: mat("#ab2028", 0.6),
  pilot: mat("#ab2028", 0.65),
  rod: metal("#9a978e", 0.45, 0.35),
  flute: metal("#6a675f", 0.55, 0.3),
  steel: metal("#85827a", 0.45, 0.35),
  plate: mat("#b3222a", 0.5),
  plateText: mat("#f1efe8", 0.45),
  lampRim: mat("#e6e3d8", 0.5),
  peak: mat("#cfccbf", 0.6),
  marker: { color: "#8f1c1c", roughness: 0.3, lamp: { role: "tail", lit: "#ff3a24" } },
  knuckle: mat("#2c2d30", 0.65),
  handrail: mat("#e8e6df", 0.55),
};

// --- the measures the body shares ---

/**
 * The pony truck's axle, the drivers 1.473 m apart, the trailing axle (10.192 m in all, as published).
 * The drivers stand 0.1 m further back than an even fit of one photograph gave: five cameras agree best there.
 */
export const LEAD = 1.55, TRAIL = 11.742;
export const COUPLED = [4.35, 5.823, 7.296, 8.769];
/** The drawbar's end, where the tender's front head meets it. */
export const END = 14.0;
export const XC = END / 2;
/** The running board's top and outer edge. */
export const RB = 2.2;
export const OUT = 1.575;

const CYL = { x0: 2.2, x1: 3.25, y: 0.8, r: 0.41 };
const CYL_Z = 1.12;
const VALVE = { y: 1.5, z: 1.27, r: 0.26 };
const LINK = { x: 5.4, y: 1.52, foot: 0.4 };
export const JS_ENGINE: SteamEngine = {
  // two cylinders 580 x 710 mm; the main rods drive the third coupled axle
  coupled: [1, 2, 3, 4], main: 3, cylinder: CYL, crank: 0.355, phase: 3.75, valveGear: true, gap: 0.6,
  trunnion: LINK, valve: { x: 3.86, y: VALVE.y },
};

/** Cast disc drivers pierced by long openings; the pony truck's spoked wheels, the trailing truck's discs. */
const OVALS = { r0: 0.4, r1: 0.84, width: 0.55 };
export const JS_WHEELS: RunningGearSpec["wheels"] = [
  { x: LEAD, d: 0.84, spokes: 10 },
  ...COUPLED.map((x) => ({ x, d: 1.37, spokes: 9, box: true, ovals: OVALS, sides: 18 })),
  { x: TRAIL, d: 1.12, spokes: 0 },
];

const X = (x: number): number => XC - x;

/** The casing with its round covers, the valve chest, the slide bar, the link's bracket, springs and brakes of side s. */
function dressing(m: MeshBuilder, s: number): void {
  const plate = (mt: string, o: readonly Pt[], z0: number, z1: number): void => m.slab(mt, o.map(([x, y]): Vec3 => [X(x), y, s * z1]), [0, 0, -s * (z1 - z0)]);
  const box = (mt: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => plate(mt, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1);
  const face = (mt: string, x0: number, x1: number, y0: number, y1: number, z: number): void => {
    const [a, b, c, d]: Vec3[] = [[X(x0), y0, s * z], [X(x1), y0, s * z], [X(x1), y1, s * z], [X(x0), y1, s * z]];
    m.facets(mt, [a!, b!, c!, a!, c!, d!], [0, 0, s]);
  };
  const round = (mt: string, st: readonly Pt[], z: number, y: number, n: number): void => {
    for (let i = 0; i + 1 < st.length; i++) m.sweep(mt, "x", ngon(n, st[i]![1], Math.PI / n, s * z, y), X(st[i]![0]), ngon(n, st[i + 1]![1], Math.PI / n, s * z, y), X(st[i + 1]![0]), i === 0 || i + 2 === st.length);
  };
  // the casing: upright outside, rounded in under the cylinder, up to the valve chest
  const half: Pt[] = [[0.72, 1.55], [1.2, 1.66], [1.42, 1.6], [1.53, 1.44], [1.53, 0.72], [1.46, 0.52], [1.32, 0.41], [1.12, 0.37], [0.92, 0.42], [0.72, 0.6]];
  const sec: Ring = half.map(([z, y]) => [s * z, y]);
  m.sweep("sheet", "x", sec, X(2.3), sec, X(3.18));
  for (const x of [2.33, 3.12]) face("seam", x, x + 0.03, 0.73, 1.4, 1.535);
  box("fitting", 2.5, 2.98, 1.02, 1.38, 1.52, 1.545);
  // the valve chest proud of it at both ends, its rear collar and covers
  round("sheet", [[2.06, VALVE.r], [3.42, VALVE.r]], VALVE.z, VALVE.y, 14);
  round("fitting", [[3.34, VALVE.r + 0.025], [3.39, VALVE.r + 0.025]], VALVE.z, VALVE.y, 14);
  round("black", [[2.07, 0.21], [2.0, 0.19]], VALVE.z, VALVE.y, 12);
  round("fitting", [[2.01, 0.1], [1.9, 0.08]], VALVE.z, VALVE.y, 8);
  round("fitting", [[3.41, 0.17], [3.62, 0.08]], VALVE.z, VALVE.y, 8);
  // the main cylinder's broad cover low in front, the one behind
  round("black", [[2.31, 0.43], [2.18, 0.43], [2.15, 0.39]], 1.13, 0.81, 16);
  round("fitting", [[2.17, 0.31], [2.1, 0.26]], 1.13, 0.81, 12);
  round("black", [[3.17, 0.32], [3.36, 0.13]], CYL_Z, CYL.y, 10);
  // the one broad slide bar over the crosshead, stepped, with its bolts
  box("rod", 3.25, 5.0, 1.04, 1.2, 1.04, 1.14);
  face("flute", 3.35, 4.9, 1.075, 1.165, 1.144);
  // the valve spindle's guide on it
  box("fitting", 3.62, 3.98, 1.36, 1.44, 1.0, 1.26);
  box("fitting", 3.72, 3.88, 1.2, 1.36, 1.02, 1.12);
  // the cast bracket: a broad post carrying the bar's end, the open triangle round the link
  const [za, zb] = [1.2, 1.235];
  box("black", 4.96, 5.08, 0.62, 1.95, 0.62, 1.1);
  plate("fitting", [[4.98, 1.86], [5.88, 1.86], [5.88, 1.95], [4.98, 1.95]], za, zb);
  plate("fitting", [[4.98, 1.0], [5.09, 1.06], [5.09, 1.86], [4.98, 1.86]], za, zb);
  plate("fitting", [[5.09, 1.06], [5.09, 1.18], [5.72, 1.4], [5.76, 1.3]], za, zb);
  plate("fitting", [[5.68, 1.38], [5.76, 1.3], [5.88, 1.86], [5.74, 1.86]], za, zb);
  box("fitting", 5.09, 5.7, 1.49, 1.55, za, zb);
  plate("steel", ngon(8, 0.06, 0, LINK.x, LINK.y) as Pt[], zb - 0.02, zb + 0.02);
  for (const x of [5.0, 5.74]) box("black", x, x + 0.1, 1.82, RB - 0.1, 1.0, zb - 0.01);
  // the leaf springs over the drivers, the brake hangers and shoes ahead of them, the pull rod
  for (const x of COUPLED) {
    plate("fitting", [[x - 0.5, 1.46], [x + 0.5, 1.46], [x + 0.26, 1.6], [x - 0.26, 1.6]], 0.7, 0.8);
    plate("fitting", [[x - 0.775, 0.4], [x - 0.69, 0.34], [x - 0.71, 1.35], [x - 0.775, 1.35]], 0.69, 0.79);
  }
  m.rod("fitting", [X(3.5), 0.3, s * 0.66], [X(9.4), 0.3, s * 0.66], 0.03, 4, false);
}

export const jsGear = (): RunningGearSpec => ({
  wheels: JS_WHEELS, engines: [JS_ENGINE], cylinderZ: CYL_Z, reference: 3, wheelMaterial: "disc", driverMaterial: "wheel",
  outerFacesOnly: true, treadMat: "tread", hubCap: "hub", hubCapShare: 0.9, mainWeightSpan: 1.25,
  ownCylinders: true, ownSlideBars: true,
  cylinderDressing: (m, s) => dressing(m, s), rodShape: qjGear().rodShape!,
});

// --- the trucks ---

/** The pony truck between its wheels, the guards down to the rail. */
function pony(t: Steam): void {
  t.box("frame", 0.95, 2.1, 0.34, 0.62, -0.58, 0.58);
  for (const s of [-1, 1]) {
    tyreBack(t, s, LEAD, 0.42, 16);
    sidePlate(t, "fitting", s, [[0.88, 0.9], [0.98, 0.9], [0.96, 0.16], [0.9, 0.16]], 0.68, 0.78);
  }
}

/** The trailing truck: a straight bar over the wheel, the axle box in its guides, the long arm to the pivot. */
function trailing(t: Steam): void {
  for (const s of [-1, 1]) {
    tyreBack(t, s, TRAIL, 0.56, 16);
    const P = (mt: string, o: readonly Pt[], a: number, b: number): void => sidePlate(t, mt, s, o, a, b);
    P("fitting", [[10.95, 0.9], [11.05, 0.86], [12.5, 0.86], [12.6, 0.9], [12.6, 1.03], [10.95, 1.03]], 0.95, 1.14);
    t.sideBox("seam", s, 10.97, 12.58, 0.99, 1.02, 1.13, 1.155);
    // the guides, the box and its round cover, the tie under it
    for (const x of [TRAIL - 0.3, TRAIL + 0.2]) t.sideBox("black", s, x, x + 0.1, 0.28, 0.87, 0.92, 1.08);
    t.sideBox("fitting", s, TRAIL - 0.2, TRAIL + 0.2, 0.36, 0.78, 0.9, 1.12);
    t.cylZ("seam", TRAIL, 0.57, Math.min(s * 1.12, s * 1.16), Math.max(s * 1.12, s * 1.16), 0.13, 10);
    t.sideBox("black", s, TRAIL - 0.42, TRAIL + 0.42, 0.26, 0.31, 0.94, 1.06);
    // the equaliser's two ends and the arm running forward to the pivot
    P("black", [[10.0, 0.52], [11.1, 0.6], [11.15, 0.86], [11.0, 0.86], [10.0, 0.7]], 0.86, 1.02);
    P("black", [[12.36, 0.86], [12.58, 0.86], [12.62, 0.42], [12.48, 0.42]], 0.94, 1.06);
    P("fitting", [[9.95, 0.43], [10.35, 0.43], [10.35, 0.82], [9.95, 0.82]], 0.88, 1.06);
    t.sideBox("red", s, 12.72, 12.8, 0.42, 0.82, 1.02, 1.1);
  }
  t.box("frame", 9.9, 11.0, 0.42, 0.66, -0.9, 0.9);
  t.box("frame", 12.45, 12.7, 0.4, 0.62, -0.95, 0.95);
}

export function engineTruck(t: Steam, b: { x0: number }): void {
  if (b.x0 < 5) pony(t);
  else trailing(t);
}

// --- lettering ---

type UV = [number, number];
type Glyph = ReadonlyArray<ReadonlyArray<UV>>;

/** Chinese characters as strokes in a unit box: "Jianshe" (the class's name on the cab), and the bureau and depot on the front board. */
const JIAN: Glyph = [
  [[0.42, 0.86], [0.92, 0.86], [0.92, 0.62]], [[0.34, 0.74], [1.0, 0.74]], [[0.42, 0.62], [0.92, 0.62]], [[0.42, 0.48], [0.92, 0.48]],
  [[0.36, 0.34], [0.98, 0.34]], [[0.67, 1.0], [0.67, 0.14]], [[0.02, 0.88], [0.26, 0.88], [0.1, 0.55], [0.26, 0.55], [0.04, 0.1]], [[0.06, 0.4], [0.34, 0.1], [1.0, 0.04]],
];
const SHE: Glyph = [
  [[0.1, 0.95], [0.2, 0.82]], [[0.0, 0.62], [0.18, 0.62], [0.18, 0.12], [0.32, 0.24]], [[0.5, 0.92], [0.46, 0.62], [0.36, 0.52]],
  [[0.5, 0.92], [0.8, 0.92], [0.8, 0.6], [0.98, 0.6]], [[0.42, 0.44], [0.88, 0.44], [0.66, 0.16], [0.36, 0.0]], [[0.5, 0.34], [0.72, 0.12], [1.0, 0.0]],
];
const GUANG: Glyph = [[[0.5, 1.0], [0.5, 0.84]], [[0.08, 0.82], [0.96, 0.82]], [[0.12, 0.82], [0.1, 0.4], [0.0, 0.0]]];
const JU: Glyph = [
  [[0.14, 0.96], [0.88, 0.96], [0.88, 0.72], [0.14, 0.72]], [[0.14, 0.96], [0.12, 0.4], [0.0, 0.02]],
  [[0.14, 0.54], [0.94, 0.54], [0.9, 0.04], [0.76, 0.06]], [[0.32, 0.38], [0.66, 0.38], [0.66, 0.14], [0.32, 0.14], [0.32, 0.38]],
];
const DUAN: Glyph = [
  [[0.42, 0.98], [0.14, 0.88], [0.14, 0.06]], [[0.14, 0.66], [0.42, 0.66]], [[0.14, 0.44], [0.42, 0.44]], [[0.0, 0.16], [0.46, 0.26]],
  [[0.6, 0.96], [0.56, 0.66], [0.46, 0.56]], [[0.6, 0.96], [0.84, 0.96], [0.84, 0.66], [1.0, 0.66]], [[0.54, 0.46], [0.92, 0.46], [0.72, 0.16], [0.46, 0.0]], [[0.58, 0.36], [0.78, 0.12], [1.0, 0.0]],
];
export const JIANSHE: readonly Glyph[] = [JIAN, SHE];
export const BUREAU: readonly Glyph[] = [GUANG, JU];
export const DEPOT: readonly Glyph[] = [GUANG, DUAN];

/** Characters h tall in a row from (u0, v0), as triangles; each advances 1.15 h. */
export function hanzi(glyphs: readonly Glyph[], u0: number, v0: number, h: number, bold = 0.05): UV[] {
  const out: UV[] = [];
  const w = h * bold;
  for (const [i, g] of glyphs.entries()) for (const line of g) for (let j = 1; j < line.length; j++) {
    const [p, q] = [line[j - 1]!, line[j]!];
    const u = u0 + i * h * 1.15;
    const [x0, y0, x1, y1] = [u + p[0] * h, v0 + p[1] * h, u + q[0] * h, v0 + q[1] * h];
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [dx, dy] = [((x1 - x0) / l) * w, ((y1 - y0) / l) * w];
    const a: UV = [x0 - dx - dy, y0 - dy + dx], b: UV = [x0 - dx + dy, y0 - dy - dx], c: UV = [x1 + dx + dy, y1 + dy - dx], d: UV = [x1 + dx - dy, y1 + dy + dx];
    out.push(a, b, c, a, c, d);
  }
  return out;
}

/**
 * China Railways' emblem about the origin, r the ring's radius: the ring open at its foot with a stub on
 * its crown, a rail in it - broad rounded head, web, foot spread wide under the ring (JS 6500's board).
 */
export function jsEmblem(r: number): UV[] {
  const out: UV[] = [];
  const quad = (a: UV, b: UV, c: UV, d: UV): void => { for (const [u, v] of [a, b, c, a, c, d]) out.push([u * r, v * r]); };
  const n = 12, w = 0.2;
  const [a0, a1] = [(-50 * Math.PI) / 180, (230 * Math.PI) / 180];
  for (let i = 0; i < n; i++) {
    const [a, b] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n];
    quad([Math.cos(a), Math.sin(a)], [Math.cos(b), Math.sin(b)], [(1 - w) * Math.cos(b), (1 - w) * Math.sin(b)], [(1 - w) * Math.cos(a), (1 - w) * Math.sin(a)]);
  }
  const band = (v0: number, u0: number, v1: number, u1: number): void => quad([-u0, v0], [u0, v0], [u1, v1], [-u1, v1]);
  band(0.99, 0.2, 1.13, 0.16);
  band(0.24, 0.36, 0.36, 0.24);
  band(0.0, 0.36, 0.24, 0.36);
  band(-0.12, 0.15, 0.0, 0.36);
  band(-0.82, 0.15, -0.12, 0.15);
  band(-1.02, 0.72, -0.82, 0.15);
  band(-1.16, 0.72, -1.02, 0.72);
  return out;
}

// --- the beams and the pilot ---

/** The front beam's face, its top and foot. */
export const BEAM = { x: 0.5, y0: 0.74, y1: 1.18 };

/**
 * The red beam at x (its outer face, looking along e): the plates closing its ends, the marker lamp
 * in its ring, the uncoupling rod bent round its corners, the bolted straps the steps hang from.
 */
export function jsBeam(t: Steam, e: number, x: number): void {
  const m = t.m;
  m.scope("buffer beam", () => {
    const { y0, y1 } = BEAM;
    t.box("beam", x, x + e * 0.12, y0, y1, -OUT, OUT);
    for (const s of [-1, 1]) {
      t.sideBox("beam", s, x + e * 0.12, x + e * 0.34, y0, y1, OUT - 0.04, OUT);
      t.sideBox("beam", s, x - e * 0.03, x + e * 0.02, 0.77, 0.81, 1.3, 1.5);
      annulus(t, s * e > 0 ? "lampRim" : "beam", x - e * 0.012, s * 1.4, 1.04, 0.085, 0.052, 12, e);
      disc(t, s * e > 0 ? "marker" : "dark", x - e * 0.008, s * 1.4, 1.04, 0.054, 12, e);
      for (const z of [1.02, 1.22]) {
        t.sideBox("red", s, x - e * 0.025, x + e * 0.01, y0 - 0.02, y1 - 0.02, z - 0.045, z + 0.045);
        t.sideBox("black", s, x - e * 0.02, x + e * 0.02, 0.23, y0, z - 0.035, z + 0.035);
      }
      t.sideBox("black", s, x - e * 0.01, x + e * 0.015, 0.46, 0.5, 1.05, 1.19);
      t.sideBox("black", s, x - e * 0.2, x + e * 0.12, 0.19, 0.235, 0.86, 1.4);
    }
    pipe(t, "red", [[x - e * 0.05, 0.95, -0.98], [x - e * 0.09, 1.14, -1.0], [x - e * 0.07, 1.28, -0.92], [x - e * 0.07, 1.28, 0.92], [x - e * 0.09, 1.14, 1.0], [x - e * 0.05, 0.95, 0.98]], 0.022, 5);
    // the brake pipe over the beam, down to the hose beside the coupler
    pipe(t, "red", [[x + e * 0.1, 1.25, e * -0.66], [x - e * 0.09, 1.23, e * -0.64], [x - e * 0.1, 1.08, e * -0.55]], 0.036, 6);
    for (const z of [-0.72, 0, 0.72]) t.box("red", x - e * 0.1, x + e * 0.03, y1, 1.31, z - 0.025, z + 0.025);
  });
}

/** The apron's section from its head to its toe (x, y): a hollow curve. */
const APRON: readonly Pt[] = [[0.53, 0.72], [0.5, 0.5], [0.4, 0.32], [0.27, 0.2]];
/**
 * The cast red pilot: two ribbed cheeks hung from the beam either side of the coupler; from them the
 * bars curve forward and spread from 1.1 m across the head to 1.84 m across the toe, a brace each
 * side running out to the toe's corner with an open triangle inside it.
 */
export function jsPilot(t: Steam): void {
  const m = t.m;
  m.scope("pilot", () => {
    // a point of the apron: k along the curve, z at the toe; the bars converge upward, the toe's ends sweep back
    const P = (k: number, z: number, d = 0): Vec3 => {
      const [x, y] = APRON[k]!;
      const back = Math.max(0, Math.abs(z) - 0.5) * 0.5 * (k / 3);
      return [t.X(x + d + back), y, z * (0.6 + 0.4 * (k / 3))];
    };
    const n: Vec3 = [1, 0.5, 0];
    const strip = (mt: string, k: number, za: number, zb: number, d: number, face: Vec3 = n): void => m.facets(mt, [P(k, za, d), P(k, zb, d), P(k + 1, zb, d), P(k, za, d), P(k + 1, zb, d), P(k + 1, za, d)], face);
    const cuts = [-0.9, -0.5, 0, 0.5, 0.9];
    for (let i = 0; i + 1 < cuts.length; i++) for (let k = 0; k < 3; k++) {
      // the dark behind the slots, and its back, seen from under the engine
      strip("dark", k, cuts[i]!, cuts[i + 1]!, 0.07);
      strip("pilot", k, cuts[i]!, cuts[i + 1]!, 0.085, [-1, -0.5, 0]);
    }
    const flank = (k: number, z: number, side: number): void => m.facets("pilot", [P(k, z), P(k, z, 0.07), P(k + 1, z, 0.07), P(k, z), P(k + 1, z, 0.07), P(k + 1, z)], [0, 0, side]);
    for (const [z, w] of [[-0.88, 0.04], [-0.6, 0.026], [-0.45, 0.026], [-0.3, 0.026], [-0.15, 0.026], [0, 0.026], [0.15, 0.026], [0.3, 0.026], [0.45, 0.026], [0.6, 0.026], [0.88, 0.04]] as const) {
      for (let k = 0; k < 3; k++) { strip("pilot", k, z - w, z + w, 0); flank(k, z - w, -1); flank(k, z + w, 1); }
    }
    // the web from the outer bar halfway up to the brace, leaving the triangle under it open
    for (const s of [-1, 1]) {
      const q: Vec3[] = [P(1, s * 0.62, -0.004), P(1, s * 0.88, -0.004), P(2, s * 0.88, -0.004)];
      m.facets("pilot", q, n);
    }
    // the toe and the head rail
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [a, b] = [cuts[i]!, cuts[i + 1]!];
      const toe = (z: number): number => P(3, z, -0.015)[0];
      m.slab("pilot", [[toe(a), 0.12, a], [toe(b), 0.12, b], [toe(b), 0.215, b], [toe(a), 0.215, a]], [-0.1, 0, 0]);
    }
    t.box("pilot", 0.515, 0.62, 0.69, 0.76, -0.56, 0.56);
    for (const s of [-1, 1]) {
      // the cheek and its three ribs, over the beam's face
      m.slab("pilot", [[t.X(0.475), 1.12, s * 0.3], [t.X(0.475), 1.12, s * 0.54], [t.X(0.475), 0.62, s * 0.56], [t.X(0.475), 0.62, s * 0.27]], [-0.03, 0, 0]);
      for (const z of [0.31, 0.42, 0.53]) m.slab("pilot", [[t.X(0.44), 1.1, s * z - 0.02], [t.X(0.44), 1.1, s * z + 0.02], [t.X(0.4), 0.5, s * (z + 0.03) + 0.02], [t.X(0.4), 0.5, s * (z + 0.03) - 0.02]], [-0.06, 0, 0]);
    }
  });
}

/** The lamp's long peak, a third of a cylinder reaching forward from its rim. */
export function visor(t: Steam, x: number, y: number, r: number, reach: number): void {
  t.m.scope("lamp visor", () => {
    const n = 8, a0 = 0.42;
    const at = (i: number): number => a0 + ((Math.PI - 2 * a0) * i) / n;
    const tip = (a: number): number => x - reach * Math.pow(Math.sin(a), 1.6);
    const P = (a: number, q: number, u: number): Vec3 => [t.X(u), y + q * Math.sin(a), q * Math.cos(a)];
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i), at(i + 1)];
      const mid = (a + b) / 2;
      const up: Vec3 = [0, Math.sin(mid), Math.cos(mid)];
      t.m.facets("black", [P(a, r, x), P(b, r, x), P(b, r, tip(b)), P(a, r, x), P(b, r, tip(b)), P(a, r, tip(a))], up);
      const q = r - 0.012;
      t.m.facets("peak", [P(a, q, x), P(b, q, x), P(b, q, tip(b)), P(a, q, x), P(b, q, tip(b)), P(a, q, tip(a))], [0, -up[1], -up[2]]);
      // its pale edge
      t.m.facets("peak", [P(a, r, tip(a)), P(b, r, tip(b)), P(b, q, tip(b)), P(a, r, tip(a)), P(b, q, tip(b)), P(a, q, tip(a))], [1, 0, 0]);
    }
  });
}

export { annulus, disc, pipe, sideField, sidePlate, turned } from "./deSteam01Parts.ts";
