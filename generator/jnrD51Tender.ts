// The D51's 8-20 tender on two two-axle trucks, after D51 200's photographed from behind and
// from the side: a flat-sided tank whose raised coal sides step down at both ends in an S, a
// white line round the edges, the rear lamp under its hood, and the pierced guard plate low
// behind the coupler. Lengths are metres from the drawbar rearward (jnrD51Parts.ts's engine
// ends there), y up from the rail top.

import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import { pipe, sidePlate, turned } from "./deSteam01Parts.ts";
import { ENGINE, NUMBERS, coupler, d51Palette, endPlate, endRail, headlamp, type D51Variant } from "./jnrD51Parts.ts";

export const L = 19.73 - ENGINE;
const AXLES = [1.25, 2.75, 4.65, 6.15];
const TANK = [0.52, 6.8] as const;
const FOOT = 1.2, LOW = 3.0, TOP = 3.36, HALF = 1.4;
/** The raised coal sides, their S-shaped steps 0.28 m long at either end. */
const COAL = [0.86, 5.45] as const;
const STEP = 0.28;

/** The side's upper edge from front to rear. */
const EDGE: Pt[] = [[TANK[0], LOW - 0.06], [TANK[0] + 0.06, LOW], [COAL[0], LOW + 0.02], [COAL[0] + 0.1, LOW + 0.1], [COAL[0] + 0.14, TOP - 0.1], [COAL[0] + STEP, TOP], [COAL[1] - STEP, TOP], [COAL[1] - 0.14, TOP - 0.1], [COAL[1] - 0.1, LOW + 0.1], [COAL[1], LOW + 0.02], [COAL[1] + 0.08, LOW], [TANK[1], LOW]];

function body(t: Steam): void {
  const m = t.m;
  m.scope("tank", () => {
    t.section("paint", TANK[0], TANK[1], mirrored([[HALF, FOOT], [HALF, LOW]]));
    for (const s of [-1, 1]) {
      // the coal side standing on the tank's edge, its ends cut to the S
      sidePlate(t, "paint", s, [[COAL[0], LOW], [COAL[1], LOW], [COAL[1] - 0.1, LOW + 0.1], [COAL[0] + 0.1, LOW + 0.1]], HALF - 0.05, HALF);
      sidePlate(t, "paint", s, [[COAL[0] + 0.1, LOW + 0.1], [COAL[1] - 0.1, LOW + 0.1], [COAL[1] - 0.14, TOP - 0.1], [COAL[1] - STEP, TOP], [COAL[0] + STEP, TOP], [COAL[0] + 0.14, TOP - 0.1]], HALF - 0.05, HALF);
      // the angle round the foot and the sheets' joints
      t.sideBox("seam", s, TANK[0], TANK[1] + 0.012, FOOT - 0.02, FOOT + 0.03, HALF - 0.01, HALF + 0.014);
      for (const x of [2.55, 4.6]) t.sideBox("seam", s, x, x + 0.012, FOOT + 0.04, LOW - 0.02, HALF - 0.01, HALF + 0.003);
    }
  });
  m.scope("white edges", () => {
    for (const s of [-1, 1]) {
      const line = (p: Pt, q: Pt) => m.rod("lining", [t.X(p[0]), p[1], s * (HALF - 0.006)], [t.X(q[0]), q[1], s * (HALF - 0.006)], 0.022, 5);
      for (let i = 0; i + 1 < EDGE.length; i++) line(EDGE[i]!, EDGE[i + 1]!);
    }
    m.rod("lining", [t.X(TANK[1]), LOW, -HALF], [t.X(TANK[1]), LOW, HALF], 0.022, 5);
  });
  m.scope("coal", () => {
    // the bunker's back board with its ribs, the coal rising toward the engine
    t.box("paint", COAL[1] - 0.3, COAL[1] - 0.26, LOW, TOP - 0.01, -HALF + 0.05, HALF - 0.05);
    for (const z of [-0.85, -0.28, 0.28, 0.85]) t.box("fitting", COAL[1] - 0.26, COAL[1] - 0.2, LOW, TOP - 0.02, z - 0.03, z + 0.03);
    const w = HALF - 0.05;
    const st: Array<[number, number, number]> = [[1.14, 3.16, 0.1], [1.6, 3.24, 0.32], [2.6, 3.24, 0.36], [3.8, 3.2, 0.26], [5.14, 3.1, 0.1]];
    const ring = (i: number): Pt[] => { const [, y, h] = st[i]!; const j = i % 2 ? 0.1 : -0.08; return [[-w, LOW - 0.02], [w, LOW - 0.02], [w, y], [w * 0.55, y + h * (0.8 + j)], [j, y + h], [-w * 0.55, y + h * (0.8 - j)], [-w, y]]; };
    for (let i = 0; i + 1 < st.length; i++) m.sweep("coal", "x", ring(i), t.X(st[i]![0]), ring(i + 1), t.X(st[i + 1]![0]), i === 0 || i + 2 === st.length);
    // the front boards round the shovelling plate
    t.box("fitting", 1.08, 1.12, LOW, TOP - 0.02, -w, w);
  });
  m.scope("water hatches", () => {
    t.box("fitting", 5.75, 6.45, LOW, LOW + 0.09, -0.75, 0.75);
    t.box("seam", 5.8, 6.4, LOW + 0.09, LOW + 0.12, -0.7, -0.03);
    t.box("seam", 5.8, 6.4, LOW + 0.09, LOW + 0.12, 0.03, 0.7);
  });
  m.scope("tender front", () => {
    // the lockers and doors facing the footplate, the grab rails at the corners
    t.box("fitting", TANK[0] - 0.05, TANK[0] + 0.01, 1.3, 2.5, -0.55, 0.55);
    t.box("dark", TANK[0] - 0.056, TANK[0] - 0.04, 1.4, 1.95, -0.32, 0.32);
    t.box("black", 0.0 + 0.03, TANK[0], 1.13, 1.2, -1.2, 1.2);
    t.box("black", 0.008, 0.6, 0.82, 0.98, -0.14, 0.14);
    for (const s of [-1, 1]) {
      pipe(t, "lining", [[0.72, 2.92, s * 1.39], [0.72, 2.92, s * 1.44], [0.72, 1.4, s * 1.44], [0.72, 1.4, s * 1.39]], 0.02, 5);
      for (const y of [0.42, 0.76]) t.sideBox("fitting", s, 0.5, 0.86, y, y + 0.03, 1.1, 1.34);
      for (const x of [0.5, 0.83]) t.sideBox("fitting", s, x, x + 0.03, 0.42, 1.1, 1.18, 1.22);
    }
  });
}

function frame(t: Steam): void {
  t.m.scope("underframe", () => {
    t.box("black", 0.3, TANK[1] + 0.04, 1.0, FOOT - 0.02, -1.24, 1.24);
    for (const s of [-1, 1]) {
      t.sideBox("fitting", s, 0.4, TANK[1] + 0.02, 1.12, 1.16, 1.24, 1.3);
      t.sideBox("frame", s, 0.5, 6.75, 0.78, 1.0, 0.42, 0.5);
      // the pipe along the sill on its clips
      pipe(t, "pipe", [[0.8, 1.05, s * 1.31], [6.5, 1.05, s * 1.31], [6.62, 0.98, s * 1.25]], 0.028, 5);
      for (const x of [1.4, 2.6, 3.7, 4.9, 6.0]) t.sideBox("seam", s, x, x + 0.04, 1.01, 1.1, 1.24, 1.32);
    }
    // the brake cylinder between the trucks
    turned(t, "black", [[3.4, 0.17], [3.95, 0.17], [4.02, 0.08]], 0.5, 0.78, 10);
  });
}

/** The rear beam, rail, coupler, lamp, plate and grab irons; the C57's tender ends in the same. */
export function rear(t: Steam, number: string): void {
  const m = t.m;
  const X1 = TANK[1];
  m.scope("rear beam", () => {
    const o: Array<[number, number]> = [[-1.36, 1.14], [-1.36, 0.92], [-0.8, 0.84], [-0.5, 0.7], [0.5, 0.7], [0.8, 0.84], [1.36, 0.92], [1.36, 1.14]];
    m.slab("beam", o.map(([z, y]): Vec3 => [t.X(L - 0.33), y, z]), [0.1, 0, 0]);
    t.box("plateTread", X1 - 0.02, L - 0.32, 1.14, 1.17, -1.37, 1.37);
    // the corner steps and the pierced guard plate low between them
    for (const s of [-1, 1]) {
      t.sideBox("fitting", s, L - 0.5, L - 0.36, 0.34, 0.95, 1.06, 1.3);
      t.sideBox("fitting", s, L - 0.56, L - 0.27, 0.34, 0.37, 1.02, 1.38);
    }
    m.slab("frame", ([[-1.12, 0.46], [-1.02, 0.28], [-0.88, 0.2], [0.88, 0.2], [1.02, 0.28], [1.12, 0.46], [1.12, 0.52], [-1.12, 0.52]] as const).map(([z, y]): Vec3 => [t.X(L - 0.4), y, z]), [0.05, 0, 0]);
    t.box("frame", L - 0.42, L - 0.33, 0.2, 0.23, -0.88, 0.88);
    for (const z of [-0.72, -0.26, 0.26, 0.72]) {
      const e = ngon(10, 1, 0, 0, 0).map(([a, b]): Vec3 => [t.X(L - 0.394), 0.38 + b! * 0.062, z + a! * 0.13]);
      m.facets("seam", e.slice(1, -1).flatMap((p, i): Vec3[] => [e[0]!, p, e[i + 2]!]), [-1, 0, 0]);
      const f = e.map((p): Vec3 => [p[0] - 0.003, 0.38 + (p[1] - 0.38) * 0.78, z + (p[2] - z) * 0.86]);
      m.facets("dark", f.slice(1, -1).flatMap((p, i): Vec3[] => [f[0]!, p, f[i + 2]!]), [-1, 0, 0]);
    }
    for (const z of [-0.5, 0.5]) t.box("frame", L - 0.45, L - 0.36, 0.5, 0.8, z - 0.05, z + 0.05);
  });
  endRail(t, L - 0.2, 1.48, 1.2, 1.06);
  coupler(t, -1, L, L - 0.33);
  m.scope("rear lamp", () => {
    headlamp(t, -1, X1 + 0.26, 2.99, 0, 0.19, 0.24);
    // its hood and bracket
    const arc = [20, 55, 90, 125, 160].map((a): Pt => [0.245 * Math.cos((a * Math.PI) / 180), 2.99 + 0.245 * Math.sin((a * Math.PI) / 180)]);
    for (let i = 0; i + 1 < arc.length; i++) m.slab("black", [[t.X(X1), arc[i]![1], arc[i]![0]], [t.X(X1 + 0.3), arc[i]![1], arc[i]![0]], [t.X(X1 + 0.3), arc[i + 1]![1], arc[i + 1]![0]], [t.X(X1), arc[i + 1]![1], arc[i + 1]![0]]], [0, -0.02, 0]);
    t.box("black", X1, X1 + 0.26, 2.71, 2.78, -0.22, 0.22);
    t.box("black", X1, X1 + 0.05, 2.5, 2.72, -0.07, 0.07);
    pipe(t, "pipe", [[X1 + 0.025, 2.72, 0.2], [X1 + 0.025, 2.66, 0.45], [X1 + 0.025, 2.5, 0.56], [X1 + 0.025, 1.62, 0.56], [X1 + 0.025, 1.6, -0.35]], 0.019, 4);
  });
  endPlate(t, -1, X1, 2.3, number, 0.145);
  m.scope("rear fittings", () => {
    t.box("seam", X1, X1 + 0.012, 1.98, 2.04, -0.09, 0.09);
    // the grab irons and the ladder's rungs
    for (const s of [-1, 1]) pipe(t, "handrail", [[X1, 2.1, s * 0.98], [X1 + 0.07, 2.1, s * 0.98], [X1 + 0.07, 1.56, s * 0.98], [X1, 1.56, s * 0.98]], 0.019, 5);
    for (const y of [1.7, 1.95, 2.2, 2.65]) pipe(t, "handrail", [[X1, y, 0.98], [X1 + 0.07, y, 0.98], [X1 + 0.07, y, 1.24], [X1, y, 1.24]], 0.019, 4);
    for (const z of [-0.6, 0.72]) t.box("fitting", X1, X1 + 0.05, 1.6, 1.9, z - 0.035, z + 0.035);
    // the brake hoses at the right of the coupler
    for (const z of [0.55, 0.72]) pipe(t, "black", [[L - 0.3, 0.98, z], [L - 0.2, 0.92, z], [L - 0.16, 0.6, z], [L - 0.25, 0.42, z * 0.9]], 0.032, 6);
  });
}

/** A truck: plate frames over the wheels with a leaf spring and a hung axle box at each axle. */
export function truck(t: Steam, b: { x0: number; x1: number }, all: readonly number[] = AXLES): void {
  const mid = (b.x0 + b.x1) / 2;
  const axles = all.filter((x) => x > b.x0 && x < b.x1);
  for (const s of [-1, 1]) {
    const P = (o: readonly Pt[], mt = "fitting", a = 0.92, c = 0.98) => sidePlate(t, mt, s, o, a, c);
    P([[b.x0, 0.62], [b.x1, 0.62], [b.x1, 0.8], [b.x1 - 0.12, 0.9], [b.x0 + 0.12, 0.9], [b.x0, 0.8]]);
    P([[mid - 0.36, 0.34], [mid + 0.36, 0.34], [mid + 0.46, 0.62], [mid - 0.46, 0.62]]);
    t.sideBox("seam", s, mid - 0.24, mid + 0.24, 0.44, 0.76, 0.98, 1.04);
    for (const x of axles) {
      // the box in its horns, its round cover, the spring over it
      t.sideBox("fitting", s, x - 0.16, x + 0.16, 0.26, 0.62, 0.9, 1.05);
      t.cylZ("seam", x, 0.43, Math.min(s * 1.05, s * 1.09), Math.max(s * 1.05, s * 1.09), 0.1, 8);
      for (const [i, w] of [0.44, 0.33, 0.22].entries()) t.sideBox(i % 2 ? "seam" : "fitting", s, x - w, x + w, 0.93 - i * 0.045, 0.97 - i * 0.045, 0.985, 1.08);
      t.sideBox("fitting", s, x - 0.05, x + 0.05, 0.62, 0.99, 0.98, 1.1);
      // the brake block outside the wheel
      t.sideBox("fitting", s, x < mid ? x + 0.45 : x - 0.52, x < mid ? x + 0.52 : x - 0.45, 0.25, 0.62, 0.7, 0.8);
    }
  }
  t.box("frame", mid - 0.18, mid + 0.18, 0.4, 0.74, -0.92, 0.92);
}

const GEAR: LocoSpec["gear"] = { wheels: AXLES.map((x) => ({ x, d: 0.86, spokes: 8 })), engines: [], cylinderZ: 1.0, reference: 0, wheelMaterial: "wheel", outerFacesOnly: true, treadMat: "tread" };

export function d51Tender(v: D51Variant): LocoSpec {
  return {
    title: "JNR D51 tender", palette: d51Palette(v), heads: [0, L],
    beams: { front: false, rear: false },
    bogies: [{ x0: 0.72, x1: 3.28, y: 0.55 }, { x0: 4.12, x1: 6.68, y: 0.55 }],
    ownTruckFrames: true, drawOnTruckFrame: (t, b) => truck(t, b), gear: GEAR,
    extras: (t) => { body(t); frame(t); rear(t, NUMBERS[v]); },
  };
}

/** The tender as the distant model's adapter (lodSteam.ts) reads it. */
export function d51TenderLod(v: D51Variant): LocoSpec {
  return {
    title: "JNR D51 tender", palette: d51Palette(v), heads: [0, L],
    beams: { front: false, rear: false },
    frame: { x0: 0.3, x1: 6.84, top: 1.2 },
    prisms: [
      { name: "tank", x0: TANK[0], x1: TANK[1], half: [[HALF, FOOT - 0.05], [HALF, LOW]] },
      { name: "coal sides", x0: COAL[0] + 0.1, x1: COAL[1] - 0.1, half: [[HALF, LOW], [HALF, TOP]] },
    ],
    coal: { x0: 1.1, x1: 5.15, y: TOP - 0.02, half: 1.2, rise: 0.25 },
    gear: { ...GEAR, wheels: AXLES.map((x) => ({ x, d: 0.86, spokes: 0 })) },
  };
}
