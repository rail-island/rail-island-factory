// The running gear, front end castings, lettering and small parts of the China Railways SY (cnSy.ts,
// cnSyEngine.ts, cnSyTender.ts): the pierced disc drivers, the piston valve's chest over the big
// cylinder up to the running board, the two slide bars in their round guide yoke, the trailing
// truck's springs, the red beam with its slotted pilot. See docs/models/china-locos.md, "The SY's body".
//
// Lengths are metres along the engine from its front coupler face, y up from the rail top, z across
// (+z the right side), read through cameras fitted together to photographs of SY 1702
// (assets/cr-sy/SOURCES.md): the front face of the smokebox 1.47, chimney 2.6, domes 5.08 and 6.5,
// cab 10.84 to 12.68; running board on 1.94, barrel top 3.55; they agree to about 5 cm.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { annulus, disc, pipe, sidePlate, tyreBack } from "./deSteam01Parts.ts";
import { qjGear } from "./cnQjParts.ts";
import type { RodName, RunningGearSpec, SteamEngine } from "./steamGear.ts";
import type { Pt, Steam } from "./steamParts.ts";

/** The engine photographed from five sides with its own tender. */
export const SY_NUMBER = "1702";

const mat = (color: string, roughness: number): MaterialSpec => ({ color, roughness });
const metal = (color: string, roughness: number, metallic: number): MaterialSpec => ({ color, roughness, metallic });

/** Black upper works; red wheels, pilot, beams and sole bars; white tyres, rails, ladders and edges. */
export const SY_PALETTE: Record<string, MaterialSpec> = {
  paint: mat("#26282b", 0.42),
  black: mat("#1b1c1e", 0.68),
  dark: mat("#0d0e0f", 0.95),
  frame: mat("#191a1c", 0.75),
  smokebox: mat("#2b2c30", 0.5),
  door: mat("#33343a", 0.48),
  roof: mat("#2b2c2f", 0.62),
  sheet: mat("#292b2e", 0.42),
  seam: mat("#3c3e43", 0.5),
  fitting: mat("#313337", 0.58),
  pipe: mat("#3a3c41", 0.52),
  white: mat("#e8e6df", 0.55),
  tyre: mat("#e4e2da", 0.5),
  tread: metal("#55524f", 0.5, 0.35),
  wheel: mat("#b5202a", 0.55),
  // the tender's black wheels, with the dark behind their spokes
  disc: mat("#202124", 0.6),
  coal: mat("#17181a", 0.9),
  red: mat("#b5202a", 0.55),
  beam: mat("#b0212a", 0.58),
  pilot: mat("#b0212a", 0.62),
  yellow: mat("#dcb32c", 0.55),
  rod: metal("#48494b", 0.45, 0.35),
  flute: metal("#2b2c2e", 0.55, 0.3),
  steel: metal("#595a5d", 0.45, 0.35),
  plate: mat("#b5202a", 0.5),
  plateText: mat("#f1efe8", 0.45),
  lampRim: mat("#e6e3d8", 0.5),
  peak: mat("#b9b7ae", 0.6),
  marker: { color: "#3a1214", roughness: 0.25, lamp: { role: "tail", lit: "#ff3a24" } },
  knuckle: mat("#333438", 0.62),
  handrail: mat("#e8e6df", 0.55),
};

// --- the measures the body shares ---

/** The pony truck's axle, the drivers over the published 4.42 m, the trailing axle (9.56 m; published 9.55 m). */
export const PONY = 1.33, TRAIL = 10.89;
export const COUPLED = [3.75, 5.223, 6.697, 8.17];
/** The drawbar's end, where the tender's front head meets it. */
export const END = 13.1;
const XC = END / 2;
/** The running board's top and outer edge. */
export const RB = 1.94;
export const OUT = 1.5;

export const CYL = { x0: 1.9, x1: 3.05, y: 0.78, r: 0.39 };
const CYL_Z = 1.12;
export const VALVE = { y: 1.33, z: 1.2, r: 0.27 };
const LINK = { x: 5.16, y: 1.36, foot: 0.4 };
export const SY_ENGINE: SteamEngine = {
  // two cylinders 530 x 710 mm; the main rods drive the third coupled axle
  coupled: [1, 2, 3, 4], main: 3, cylinder: CYL, crank: 0.355, phase: 1.21, valveGear: true, gap: 0.6,
  trunnion: LINK, valve: { x: 3.68, y: VALVE.y },
};

/** Cast disc drivers pierced by eight long openings; the spoked pony wheels, the trailing ones behind their boxes. */
const OVALS = { r0: 0.36, r1: 0.84, width: 0.6 };
export const SY_WHEELS: RunningGearSpec["wheels"] = [
  { x: PONY, d: 0.84, spokes: 10, sides: 18 },
  ...COUPLED.map((x) => ({ x, d: 1.37, spokes: 8, box: true, ovals: OVALS, sides: 18 })),
  { x: TRAIL, d: 1.0, spokes: 10, sides: 18, mat: "disc" },
];

const X = (x: number): number => XC - x;

/** The guide yoke's outline across the engine (|z|, y): an open ring round the motion. */
const YOKE: readonly Pt[] = [[0.66, 1.72], [1.2, 1.6], [1.42, 1.28], [1.42, 0.74], [1.24, 0.45], [1.03, 0.42]];

/** The cylinder block, its covers, the two slide bars in their yoke, the link's bracket, springs and brakes of side s. */
function dressing(m: MeshBuilder, s: number): void {
  const plate = (mt: string, o: readonly Pt[], z0: number, z1: number): void => m.slab(mt, o.map(([x, y]): Vec3 => [X(x), y, s * z1]), [0, 0, -s * (z1 - z0)]);
  const box = (mt: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => plate(mt, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1);
  const face = (mt: string, x0: number, x1: number, y0: number, y1: number, z: number): void => {
    const [a, b, c, d]: Vec3[] = [[X(x0), y0, s * z], [X(x1), y0, s * z], [X(x1), y1, s * z], [X(x0), y1, s * z]];
    m.facets(mt, [a!, b!, c!, a!, c!, d!], [0, 0, s]);
  };
  // a turned body along x, closed at its free end `cap` (+1 the front one)
  const round = (mt: string, st: readonly Pt[], z: number, y: number, n: number, cap: number): void => {
    const ring = (r: number): Ring => ngon(n, r, Math.PI / n, s * z, y);
    for (let i = 0; i + 1 < st.length; i++) m.sweep(mt, "x", ring(st[i]![1]), X(st[i]![0]), ring(st[i + 1]![1]), X(st[i + 1]![0]), false);
    const end = cap > 0 ? st[0]! : st[st.length - 1]!;
    const o = ring(end[1]);
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < n; k++) for (const p of [o[0]!, o[k]!, o[k + 1]!]) pts.push([X(end[0]), p[1], p[0]]);
    m.facets(mt, pts, [cap, 0, 0]);
  };
  // the block: round over the valve chest, upright outside, round under the cylinder
  const half: Pt[] = [[0.72, 1.5], [1.02, 1.59], [1.26, 1.58], [1.42, 1.48], [OUT, 1.3], [OUT, 0.68], [1.44, 0.5], [1.3, 0.41], [1.12, 0.38], [0.92, 0.43], [0.72, 0.6]];
  const sec: Ring = half.map(([z, y]) => [s * z, y]);
  m.sweep("sheet", "x", sec, X(1.94), sec, X(3.0));
  // the lagging's joints, the two bright straps over the chest, the red cocks
  for (const [x, y0, y1] of [[2.24, 0.7, 1.28], [2.97, 0.7, 1.28]] as const) face("seam", x, x + 0.02, y0, y1, OUT + 0.004);
  face("seam", 2.26, 2.97, 0.93, 0.95, OUT + 0.004);
  face("seam", 2.26, 2.97, 1.17, 1.19, OUT + 0.004);
  for (const x of [2.36, 2.56]) box("red", x, x + 0.045, 0.95, 0.995, OUT - 0.02, OUT + 0.012);
  for (const x of [2.06, 2.72]) box("fitting", x, x + 0.16, 1.3, 1.44, 1.38, 1.53);
  // the valve chest proud of it in front, its bolted cover with the yellow spindle cap, the one behind
  round("black", [[1.72, VALVE.r - 0.03], [1.75, VALVE.r], [1.95, VALVE.r]], VALVE.z, VALVE.y, 16, 1);
  for (let k = 0; k < 8; k++) {
    // a bolt's head, a pyramid of three faces
    const a = ((k + 0.5) * Math.PI) / 4, w = 0.028;
    const by = VALVE.y + 0.19 * Math.sin(a), bz = VALVE.z + 0.19 * Math.cos(a);
    const P = (i: number): Vec3 => [X(1.72), by + w * Math.cos((i * 2 * Math.PI) / 3), s * (bz + w * Math.sin((i * 2 * Math.PI) / 3))];
    for (let i = 0; i < 3; i++) { const b = ((i + 0.5) * 2 * Math.PI) / 3; m.facets("fitting", [[X(1.685), by, s * bz], P(i), P(i + 1)], [0.6, Math.cos(b), s * Math.sin(b)]); }
  }
  round("black", [[1.57, 0.08], [1.73, 0.1]], VALVE.z, VALVE.y, 8, 1);
  round("yellow", [[1.535, 0.045], [1.575, 0.045]], VALVE.z, VALVE.y, 7, 1);
  round("black", [[2.99, VALVE.r - 0.01], [3.12, VALVE.r - 0.03], [3.34, 0.08]], VALVE.z, VALVE.y, 10, -1);
  // the main cylinder's big plain cover low in front of it, the one behind
  round("black", [[1.745, 0.37], [1.79, 0.41], [1.95, 0.41]], 1.12, 0.785, 20, 1);
  round("black", [[2.99, 0.36], [3.06, 0.34], [3.26, 0.11]], CYL_Z, CYL.y, 10, -1);
  // the two slide bars, one over and one under the crosshead
  for (const y of [1.03, 0.52]) { box("rod", 3.05, 4.408, y - 0.035, y + 0.035, 1.04, 1.155); }
  // the guide yoke they end in: a heavy ring standing across the engine
  for (let i = 0; i + 1 < YOKE.length; i++) {
    const [a, b] = [YOKE[i]!, YOKE[i + 1]!];
    const w = 0.09, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nz, ny] = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w];
    m.slab("fitting", [[X(4.28), a[1], s * a[0]], [X(4.28), b[1], s * b[0]], [X(4.28), b[1] - ny, s * (b[0] - nz)], [X(4.28), a[1] - ny, s * (a[0] - nz)]], [-0.14, 0, 0]);
  }
  box("fitting", 4.3, 4.4, 0.42, 0.482, 0.97, 1.1);
  box("fitting", 4.3, 4.4, 1.068, 1.14, 1.04, 1.37);
  // the link's bracket behind it: an open triangle from the yoke's head to the trunnion
  const [za, zb] = [1.2, 1.235];
  plate("fitting", [[4.42, 1.66], [5.34, 1.62], [5.34, 1.7], [4.42, 1.76]], za, zb);
  plate("fitting", [[4.42, 1.08], [4.52, 1.08], [4.52, 1.66], [4.42, 1.66]], za, zb);
  plate("fitting", [[4.52, 1.08], [5.08, 1.27], [5.02, 1.36], [4.52, 1.18]], za, zb);
  plate("fitting", [[5.08, 1.27], [5.24, 1.27], [5.3, 1.62], [5.02, 1.62]], za, zb);
  plate("red", ngon(8, 0.06, 0, LINK.x, LINK.y) as Pt[], zb - 0.02, zb + 0.025);
  box("black", 5.2, 5.3, 1.64, RB - 0.06, 0.66, zb - 0.01);
  // the valve spindle's guide over the bar
  box("fitting", 3.44, 3.58, 1.2, 1.3, 1.05, 1.2);
  box("fitting", 3.46, 3.56, 1.064, 1.2, 1.06, 1.14);
  // the brake hangers and shoes ahead of them with their red pins, the pull rod
  for (const x of COUPLED) {
    plate("fitting", [[x - 0.775, 0.4], [x - 0.7, 0.34], [x - 0.71, 1.3], [x - 0.775, 1.3]], 0.69, 0.79);
    for (const y of [1.1, 0.46]) face("red", x - 0.78, x - 0.71, y - 0.035, y + 0.035, 0.794);
  }
  m.rod("fitting", [X(3.0), 0.27, s * 0.66], [X(9.2), 0.27, s * 0.66], 0.03, 4, false);
}

/** The QJ's cast rods (the Chinese works' pattern); the crosshead between its two bars. */
function rodShape(m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<readonly [number, number]>, z0: number, z1: number): void {
  if (name !== "crosshead") { qjGear().rodShape!(m, s, name, at as never, z0, z1); return; }
  const a = at[0]!;
  const slab = (mt: string, o: readonly Pt[], za: number, zb: number): void => m.slab(mt, o.map(([x, y]): Vec3 => [a[0] + x, a[1] + y, s * zb]), [0, 0, -s * (zb - za)]);
  // the shoes on the bars, the web spreading to them, the pin with its nut, the fork's inner cheek
  for (const e of [-1, 1]) {
    slab("steel", [[-0.25, e * 0.16], [0.25, e * 0.16], [0.25, e * 0.215], [-0.25, e * 0.215]], 1.035, 1.165);
    slab("rod", [[-0.24, e * 0.16], [0.24, e * 0.16], [0.13, 0], [-0.13, 0]], 1.045, 1.14);
    slab("rod", [[-0.25, e * 0.17], [0.25, e * 0.17], [0.25, e * 0.33], [-0.25, e * 0.33]], 1.17, 1.185);
  }
  slab("steel", [[-0.12, -0.11], [0.12, -0.11], [0.12, 0.11], [-0.12, 0.11]], z0, 1.05);
  m.rod("steel", [a[0], a[1], s * 1.13], [a[0], a[1], s * 1.18], 0.07, 8);
}

export const syGear = (): RunningGearSpec => ({
  wheels: SY_WHEELS, engines: [SY_ENGINE], cylinderZ: CYL_Z, reference: 3, wheelMaterial: "wheel",
  outerFacesOnly: true, treadMat: "tread", hubCap: "red", hubCapShare: 0.9, mainWeightSpan: 1.5,
  ownCylinders: true, ownSlideBars: true,
  cylinderDressing: (m, s) => dressing(m, s), rodShape,
});

// --- the trucks ---

/** The pony truck between its wheels: the swing frame, the guards down to the rail. */
function pony(t: Steam): void {
  t.box("frame", 0.78, 1.9, 0.35, 0.6, -0.56, 0.56);
  for (const s of [-1, 1]) {
    tyreBack(t, s, PONY, 0.42, 16);
    // the yellow ring painted round the wheel's red hub, just outside its face: alike in every turn of the wheel
    const P = (k: number, r: number): Vec3 => { const a = (k * Math.PI) / 7; return [t.X(PONY) + r * Math.cos(a), 0.42 + r * Math.sin(a), s * 0.872]; };
    for (let k = 0; k < 14; k++) t.m.facets("yellow", [P(k, 0.08), P(k + 1, 0.08), P(k + 1, 0.126), P(k, 0.08), P(k + 1, 0.126), P(k, 0.126)], [0, 0, s]);
  }
}

/** The trailing truck: a long leaf spring over the equaliser, the red buckle, the box in its guides. */
function trailing(t: Steam): void {
  for (const s of [-1, 1]) {
    tyreBack(t, s, TRAIL, 0.5, 16);
    const P = (mt: string, o: readonly Pt[], a: number, b: number): void => sidePlate(t, mt, s, o, a, b);
    // the spring bent down to its middle, three leaves deep there
    for (const e of [-1, 1]) {
      P("seam", [[TRAIL, 0.98], [TRAIL + e * 0.7, 1.16], [TRAIL + e * 0.7, 1.2], [TRAIL, 1.12]], 1.0, 1.1);
      P("fitting", [[TRAIL, 0.9], [TRAIL + e * 0.4, 1.04], [TRAIL + e * 0.4, 1.07], [TRAIL, 0.985]], 1.004, 1.09);
      P("fitting", [[TRAIL + e * 0.66, 0.84], [TRAIL + e * 0.7, 0.84], [TRAIL + e * 0.7, 1.16], [TRAIL + e * 0.66, 1.15]], 1.02, 1.07);
      // the box's guides
      t.sideBox("black", s, TRAIL + e * 0.25 - 0.05, TRAIL + e * 0.25 + 0.05, 0.28, 0.78, 0.92, 1.1);
    }
    t.sideBox("red", s, TRAIL - 0.07, TRAIL + 0.07, 0.88, 1.16, 0.99, 1.13);
    t.sideBox("red", s, TRAIL - 0.055, TRAIL + 0.055, 0.56, 0.72, 1.12, 1.16);
    t.sideBox("fitting", s, TRAIL - 0.2, TRAIL + 0.2, 0.34, 0.74, 0.9, 1.13);
    // the frame: the bar under the spring, the lower tie running back to the step's bracket
    t.sideBox("fitting", s, 10.16, 11.66, 0.78, 0.86, 0.94, 1.12);
    t.sideBox("fitting", s, 11.14, 12.0, 0.46, 0.53, 0.96, 1.09);
    P("black", [[9.3, 0.5], [10.18, 0.62], [10.18, 0.84], [9.3, 0.68]], 0.86, 1.0);
    t.sideBox("red", s, 10.48, 10.56, 0.8, 0.85, 1.11, 1.15);
    P("fitting", [[11.56, 0.53], [11.66, 0.53], [11.66, 0.78], [11.56, 0.78]], 0.98, 1.08);
  }
  t.box("frame", 9.2, 10.24, 0.41, 0.64, -0.88, 0.88);
  t.box("frame", 11.5, 11.72, 0.41, 0.61, -0.95, 0.95);
}

export function engineTruck(t: Steam, b: { x0: number }): void {
  if (b.x0 < 5) pony(t);
  else trailing(t);
}

// --- lettering ---

type UV = [number, number];
type Glyph = ReadonlyArray<ReadonlyArray<UV>>;
/** "Shangyou", the class's name on the cab, as strokes in a unit box each. */
const SHANG: Glyph = [[[0.46, 1.0], [0.46, 0.06]], [[0.46, 0.58], [0.88, 0.58]], [[0.0, 0.06], [1.0, 0.06]]];
const YOU: Glyph = [
  [[0.04, 0.94], [0.16, 0.82]], [[0.0, 0.64], [0.12, 0.54]], [[0.02, 0.04], [0.18, 0.36]],
  [[0.4, 1.0], [0.46, 0.88]], [[0.24, 0.78], [0.62, 0.78]], [[0.38, 0.78], [0.36, 0.4], [0.22, 0.02]], [[0.38, 0.54], [0.58, 0.54], [0.54, 0.06], [0.46, 0.1]],
  [[0.72, 1.0], [0.62, 0.7]], [[0.7, 0.84], [1.0, 0.84]], [[0.68, 0.6], [0.94, 0.6], [0.82, 0.46]], [[0.64, 0.34], [1.0, 0.34]], [[0.82, 0.46], [0.82, 0.02], [0.72, 0.08]],
];
export const SHANGYOU: readonly Glyph[] = [SHANG, YOU];

// --- the beams and the pilot ---

/** The front beam's face, its top and foot. */
export const BEAM = { x: 0.6, y0: 0.74, y1: 1.1, half: 1.36 };

/** The knuckle coupler at end e, its face at `face`, in its red cast pocket on the beam at `beam`; the air hose beside it. */
export function syCoupler(t: Steam, e: number, face: number, beam: number): void {
  const at = (k: number): number => face + e * k;
  const back = Math.abs(beam - face);
  t.m.scope("coupler", () => {
    // the pocket: a base plate with four bolts, the spout round the shank
    t.box("beam", at(back - 0.05), at(back + 0.01), 0.66, 1.07, -0.34, 0.34);
    t.box("beam", at(back - 0.2), at(back - 0.04), 0.7, 1.04, -0.2, 0.2);
    for (const z of [-0.27, 0.27]) for (const y of [0.76, 0.97]) t.cylX("red", Math.min(at(back - 0.09), at(back - 0.04)), Math.max(at(back - 0.09), at(back - 0.04)), z, y, 0.04, 6);
    t.box("knuckle", at(0.2), at(back - 0.19), 0.74, 1.0, -0.12, 0.12);
    const head = (mt: string, o: readonly Pt[], y0: number, y1: number) => t.m.slab(mt, o.map(([k, z]): Vec3 => [t.X(at(k)), y1, e * z]), [0, y0 - y1, 0]);
    head("knuckle", [[0.28, -0.2], [0.28, 0.18], [0.08, 0.2], [0.12, 0.02], [0.12, -0.14]], 0.68, 1.06);
    head("knuckle", [[0.15, -0.28], [0.26, -0.2], [0.13, -0.12], [0.0, -0.15], [0.0, -0.24]], 0.7, 1.03);
    head("fitting", [[0.09, 0.12], [0.09, 0.22], [0.01, 0.2], [0.01, 0.12]], 0.72, 1.0);
    // the dark throat between knuckle and arm
    t.m.facets("dark", ([[-0.1, 0.72], [0.1, 0.72], [0.1, 1.02], [-0.1, 0.72], [0.1, 1.02], [-0.1, 1.02]] as const).map(([z, y]): Vec3 => [t.X(at(0.075)), y, e * z]), [e, 0, 0]);
    // the lock lifter on the head, up to the rail over the beam
    t.cylY("black", at(0.24), 0, 1.05, 1.24, 0.045, 6);
    // the hose, hanging from beside the pocket in over the rails
    pipe(t, "black", [[at(back + 0.1), 1.16, e * -0.72], [at(back - 0.06), 1.17, e * -0.62], [at(back - 0.12), 1.04, e * -0.52], [at(back - 0.16), 0.8, e * -0.44], [at(back - 0.28), 0.6, e * -0.34], [at(back - 0.36), 0.22, e * -0.16]], 0.04, 6);
    pipe(t, "red", [[at(back - 0.36), 0.22, e * -0.16], [at(back - 0.4), 0.14, e * -0.1]], 0.05, 6);
  });
}

/** The bent red rail over a beam, in its three eyes. */
export function beamRail(t: Steam, e: number, x: number, top: number, half: number, rise: number): void {
  const k = (d: number): number => x - e * d;
  pipe(t, "red", [[k(-0.02), top - 0.28, -half], [k(0.07), top - 0.22, -half], [k(0.07), top + rise - 0.06, -half], [k(0.05), top + rise, -half + 0.08], [k(0.05), top + rise, half - 0.08], [k(0.07), top + rise - 0.06, half], [k(0.07), top - 0.22, half], [k(-0.02), top - 0.28, half]], 0.022, 4);
  for (const z of [-half * 0.63, 0, half * 0.63]) pipe(t, "red", [[k(-0.07), top - 0.01, z], [k(-0.04), top + rise + 0.03, z], [k(0.08), top + rise + 0.03, z], [k(0.08), top + rise - 0.04, z]], 0.018, 4);
}

/** The engine's red beam: shallow, its ends swept back, a round marker in its ring and a yellow reflector each side, the steps on their arms. */
function frontBeam(t: Steam): void {
  const m = t.m;
  const { x, y0, y1, half } = BEAM;
  const bend = 1.17;
  m.scope("buffer beam", () => {
    t.box("beam", x, x + 0.16, y0, y1, -0.84, 0.84);
    for (const s of [-1, 1]) {
      t.sideBox("beam", s, x, x + 0.16, 0.85, y1, 0.84, bend);
      m.slab("beam", [[t.X(x), y1, s * bend], [t.X(x + 0.2), y1, s * half], [t.X(x + 0.5), y1, s * half], [t.X(x + 0.16), y1, s * bend]], [0, 0.865 - y1, 0]);
      // the marker: a dark glass in a red and a light ring
      annulus(t, "red", x - 0.014, s * 0.82, 0.93, 0.105, 0.084, 12, 1);
      annulus(t, "lampRim", x - 0.016, s * 0.82, 0.93, 0.084, 0.07, 12, 1);
      disc(t, "marker", x - 0.012, s * 0.82, 0.93, 0.072, 12, 1);
      // the yellow reflector on the swept end
      const [u, v] = [[t.X(x + 0.05), s * 1.215], [t.X(x + 0.155), s * 1.315]] as const;
      const q = (k: number, h: number): Vec3 => [u[0]! + (v[0]! - u[0]!) * k + 0.008, h, u[1]! + (v[1]! - u[1]!) * k + s * 0.006];
      const o: Vec3[] = [];
      for (let i = 1; i < 7; i++) for (const j of [0, i, i + 1]) { const a = (j * Math.PI) / 4; o.push(q(0.5 + 0.4 * Math.cos(a), 0.985 + 0.056 * Math.sin(a))); }
      m.facets("yellow", o, [1, 0, s]);
      // the step's broad arm, its little middle tread, the black step plate
      t.sideBox("red", s, x - 0.03, x + 0.01, 0.2, 0.86, 0.94, 1.14);
      t.sideBox("red", s, x - 0.14, x - 0.03, 0.52, 0.545, 0.94, 1.14);
      t.sideBox("black", s, x - 0.3, x + 0.04, 0.15, 0.2, 0.84, 1.2);
    }
    beamRail(t, 1, x, y1, 0.98, 0.17);
  });
}

/** The apron's section from its head to its toe (x, y). */
const APRON: readonly Pt[] = [[0.58, 0.62], [0.52, 0.5], [0.4, 0.3], [0.27, 0.17]];
/** The cast pilot: two ribbed cheeks under the beam, between and beside them the slots fanning out to the toe, an open triangle outside. */
function pilot(t: Steam): void {
  const m = t.m;
  m.scope("pilot", () => {
    // a point of the apron: k along the curve, z at the toe; it narrows upward, the toe's corners sweep back
    const P = (k: number, z: number, d = 0): Vec3 => {
      const [x, y] = APRON[k]!;
      const back = Math.max(0, Math.abs(z) - 0.45) * 0.5 * (k / 3);
      return [t.X(x + d + back), y, z * (0.72 + 0.28 * (k / 3))];
    };
    const n: Vec3 = [1, 0.6, 0];
    const strip = (mt: string, k: number, za: number, zb: number, d: number, f: Vec3 = n): void => m.facets(mt, [P(k, za, d), P(k, zb, d), P(k + 1, zb, d), P(k, za, d), P(k + 1, zb, d), P(k + 1, za, d)], f);
    const cuts = [-0.8, -0.45, 0, 0.45, 0.8];
    for (let i = 0; i + 1 < cuts.length; i++) for (let k = 0; k < 3; k++) {
      // the head of the casting is whole, the slots begin below it
      if (k === 0) strip("pilot", k, cuts[i]!, cuts[i + 1]!, 0);
      else strip("dark", k, cuts[i]!, cuts[i + 1]!, 0.045);
      strip("pilot", k, cuts[i]!, cuts[i + 1]!, 0.085, [-1, -0.6, 0]);
    }
    const flank = (k: number, z: number, side: number): void => m.facets("pilot", [P(k, z), P(k, z, 0.045), P(k + 1, z, 0.045), P(k, z), P(k + 1, z, 0.045), P(k + 1, z)], [0, 0, side]);
    for (let i = 0; i <= 9; i++) {
      const z = -0.765 + 0.17 * i;
      for (let k = 1; k < 3; k++) { strip("pilot", k, z - 0.04, z + 0.04, 0); flank(k, z - 0.04, -1); flank(k, z + 0.04, 1); }
    }
    // the head rail, the deep toe
    t.box("pilot", 0.585, 0.68, 0.57, 0.64, -0.6, 0.6);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [a, b] = [cuts[i]!, cuts[i + 1]!];
      const toe = (z: number): number => P(3, z, -0.02)[0];
      m.slab("pilot", [[toe(a), 0.07, a], [toe(b), 0.07, b], [toe(b), 0.19, b], [toe(a), 0.19, a]], [-0.1, 0, 0]);
    }
    for (const s of [-1, 1]) {
      // the cheek's plate on the beam's face and its three ribs down to the slots
      t.sideBox("pilot", s, 0.57, 0.605, 0.6, 1.03, 0.36, 0.66);
      for (const z of [0.38, 0.51, 0.64]) m.slab("pilot", [[t.X(0.53), 1.02, s * z - 0.018], [t.X(0.53), 1.02, s * z + 0.018], [t.X(0.47), 0.44, s * (z + 0.02) + 0.018], [t.X(0.47), 0.44, s * (z + 0.02) - 0.018]], [-0.07, 0, 0]);
      for (const y of [0.74, 0.9]) t.cylX("red", 0.55, 0.58, s * 0.45, y, 0.028, 5);
      // the brace from the cheek's head out to the toe's corner, the triangle under it open
      m.slab("pilot", [[t.X(0.59), 0.66, s * 0.66], [t.X(0.59), 0.56, s * 0.66], [t.X(0.5), 0.17, s * 0.86], [t.X(0.5), 0.17, s * 0.92]], [-0.05, 0, 0]);
      m.slab("pilot", [[t.X(0.46), 0.08, s * 0.74], [t.X(0.46), 0.18, s * 0.74], [t.X(0.5), 0.18, s * 0.92], [t.X(0.5), 0.08, s * 0.92]], [-0.05, 0, 0]);
    }
  });
}

export function frontEnd(t: Steam): void {
  frontBeam(t);
  pilot(t);
  syCoupler(t, 1, 0, BEAM.x);
}

export { emblem, figures, headlamp, onEnd, onSide } from "./cnQjParts.ts";
export { hanzi, visor } from "./cnJsParts.ts";
export { annulus, disc, pipe, sideField, sidePlate, turned } from "./deSteam01Parts.ts";
