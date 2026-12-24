// The running gear, draw gear and small parts of the China Railways QJ (cnQj.ts, cnQjEngine.ts,
// cnQjTender.ts): the pierced disc drivers, the tall cylinder casing with its two round covers, the
// slide bar and its bracket, the trailing truck's arched frame, the emblem, the cast pilot.
// See docs/models/china-locos.md, "The QJ's body".
//
// Lengths are metres along the engine from its front coupler face, y up from the rail top, z across
// (+z the right side). The axles are the works diagram's, everything else is read through the
// cameras fitted to the photographs in assets/cr-qj (SOURCES.md).

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { annulus, disc, pipe, sideField, sidePlate, turned, tyreBack } from "./deSteam01Parts.ts";
import { bar, type RodName, type RunningGearSpec, type SteamEngine } from "./steamGear.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** The engine photographed at Yinchuan, in China Railways' service livery with its six-axle tender. */
export const QJ_NUMBER = "7161";

const mat = (color: string, roughness: number): MaterialSpec => ({ color, roughness });
const metal = (color: string, roughness: number, metallic: number): MaterialSpec => ({ color, roughness, metallic });

export const QJ_PALETTE: Record<string, MaterialSpec> = {
  paint: mat("#26282b", 0.45),
  black: mat("#1d1e20", 0.7),
  dark: mat("#0d0e0f", 0.95),
  frame: mat("#1a1b1d", 0.75),
  smokebox: mat("#222326", 0.7),
  door: mat("#2b2c30", 0.5),
  roof: mat("#2d2e31", 0.65),
  // the deflectors' pressed sheet, its ribs catching the light
  sheet: mat("#2e3135", 0.42),
  rib: mat("#4c5057", 0.4),
  seam: mat("#3c3f44", 0.5),
  fitting: mat("#323438", 0.6),
  pipe: mat("#3b3d42", 0.55),
  // the grey air and oil pipes under the running board
  conduit: mat("#777873", 0.55),
  white: mat("#e6e4dc", 0.55),
  tyre: mat("#dedcd4", 0.55),
  tread: metal("#55524f", 0.5, 0.35),
  wheel: mat("#a8231f", 0.55),
  // the dark behind the openings of the wheels; the tender's coal
  coal: mat("#17181a", 0.9),
  hub: metal("#6d6458", 0.5, 0.25),
  red: mat("#b3261e", 0.55),
  beam: mat("#a8241d", 0.6),
  // the pilot under its soot and grease
  pilot: mat("#542a24", 0.75),
  sole: mat("#6e2822", 0.65),
  rod: metal("#69645b", 0.45, 0.35),
  flute: metal("#3f3b36", 0.55, 0.3),
  steel: metal("#666258", 0.45, 0.35),
  plate: mat("#b3261e", 0.5),
  plateText: mat("#ecebe6", 0.45),
  lampRim: mat("#d8d6ce", 0.5),
  marker: { color: "#8f1c1c", roughness: 0.3, lamp: { role: "tail", lit: "#ff3a24" } },
  knuckle: mat("#3a3a3c", 0.65),
  handrail: mat("#e6e4dc", 0.55),
};

// --- the measures the body shares ---

/** The leading axle, the five coupled axles 1.6 m apart, the trailing axle. */
export const LEAD = 1.615, TRAIL = 13.935;
export const COUPLED = [4.485, 6.085, 7.685, 9.285, 10.885];
/** The drawbar's end, where the tender's front head meets it. */
export const END = 16.14;
export const XC = END / 2;
/** The running board's top, the outer faces of deflectors and cylinder casings. */
export const RB = 2.62;
export const OUT = 1.6;

const CYL = { x0: 2.2, x1: 3.5, y: 0.8, r: 0.41 };
const CYL_Z = 1.12;
const VALVE_Y = 1.42;
const LINK = { x: 5.6, y: 1.52, foot: 0.4 };
export const QJ_ENGINE: SteamEngine = {
  // the crank is the kit's 0.36 m (a 720 mm stroke, the real one is 800 mm)
  coupled: [1, 2, 3, 4, 5], main: 3, cylinder: CYL, crank: 0.36, phase: 3.75, valveGear: true, gap: 0.6,
  trunnion: LINK, valve: { x: 4.1, y: VALVE_Y },
};

/** Cast discs pierced by eight openings, as the works diagram and every photograph show them. */
const OVALS = { r0: 0.34, r1: 0.84, width: 0.62 };
export const QJ_WHEELS: RunningGearSpec["wheels"] = [
  { x: LEAD, d: 0.92, spokes: 8, box: true, ovals: { r0: 0.45, r1: 0.74, width: 0.42 } },
  ...COUPLED.map((x) => ({ x, d: 1.5, spokes: 8, box: true, ovals: OVALS, sides: 20 })),
  { x: TRAIL, d: 1.12, spokes: 8, box: true, ovals: { r0: 0.4, r1: 0.76, width: 0.45 } },
];

const X = (x: number): number => XC - x;

/** The casing with its covers, the slide bar, the link's bracket, springs and brakes of side s. */
function dressing(m: MeshBuilder, s: number): void {
  const box = (mt: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void =>
    m.slab(mt, [[X(x0), y0, s * z1], [X(x1), y0, s * z1], [X(x1), y1, s * z1], [X(x0), y1, s * z1]], [0, 0, -s * (z1 - z0)]);
  const plate = (mt: string, o: readonly Pt[], z0: number, z1: number): void => m.slab(mt, o.map(([x, y]): Vec3 => [X(x), y, s * z1]), [0, 0, -s * (z1 - z0)]);
  const round = (mt: string, st: readonly Pt[], z: number, y: number, n: number): void => {
    for (let i = 0; i + 1 < st.length; i++) m.sweep(mt, "x", ngon(n, st[i]![1], Math.PI / n, s * z, y), X(st[i]![0]), ngon(n, st[i + 1]![1], Math.PI / n, s * z, y), X(st[i + 1]![0]), i === 0 || i + 2 === st.length);
  };
  // the block: upright outside, rounded under the cylinder and over the valve
  const half: Pt[] = [[0.72, 1.62], [1.4, 1.66], [1.54, 1.58], [OUT, 1.42], [OUT, 0.72], [1.53, 0.52], [1.4, 0.41], [1.18, 0.37], [0.95, 0.42], [0.72, 0.6]];
  const sec: Ring = half.map(([z, y]) => [s * z, y]);
  m.sweep("sheet", "x", sec, X(2.32), sec, X(3.44));
  // the riveted straps and the inspection cover on its flank
  for (const x of [2.36, 3.36]) box("seam", x, x + 0.03, 0.74, 1.41, OUT - 0.01, OUT + 0.01);
  box("fitting", 2.62, 3.12, 0.98, 1.4, OUT - 0.01, OUT + 0.016);
  // the two covers in front: the broad cylinder's low, the piston valve's over it
  round("black", [[2.33, 0.44], [2.24, 0.44], [2.22, 0.41]], 1.15, 0.81, 18);
  round("fitting", [[2.255, 0.35], [2.17, 0.31]], 1.15, 0.81, 12);
  round("black", [[2.33, 0.25], [2.05, 0.25], [2.02, 0.2]], 1.27, VALVE_Y, 12);
  round("fitting", [[2.04, 0.13], [1.95, 0.11]], 1.27, VALVE_Y, 8);
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    m.rod("seam", [X(2.03), VALVE_Y, s * 1.27], [X(2.0), VALVE_Y + 0.2 * Math.sin(a), s * (1.27 + 0.2 * Math.cos(a))], 0.02, 4, false);
  }
  // the covers behind
  round("black", [[3.42, 0.3], [3.62, 0.13]], CYL_Z, CYL.y, 10);
  round("black", [[3.42, 0.2], [3.72, 0.1]], CYL_Z, VALVE_Y, 8);
  // the one broad slide bar over the crosshead, stepped, with its bolts
  box("rod", 3.5, 5.36, 1.04, 1.2, 1.04, 1.14);
  plate("flute", [[3.6, 1.075], [5.28, 1.075], [5.28, 1.165], [3.6, 1.165]], 1.13, 1.144);
  for (const x of [3.8, 5.15]) box("steel", x, x + 0.05, 1.1, 1.15, 1.135, 1.152);
  // the cast bracket: a post carrying the bar's end, an open frame round the link
  const [za, zb] = [1.2, 1.235];
  box("black", 5.32, 5.42, 1.0, 1.9, 0.62, 1.1);
  plate("fitting", [[5.2, 1.86], [6.05, 1.86], [6.05, 1.96], [5.2, 1.96]], za, zb);
  plate("fitting", [[5.2, 1.2], [5.3, 1.2], [5.3, 1.86], [5.2, 1.86]], za, zb);
  plate("fitting", [[5.94, 1.3], [6.05, 1.36], [6.05, 1.86], [5.94, 1.86]], za, zb);
  plate("fitting", [[5.3, 1.2], [5.94, 1.2], [6.05, 1.36], [5.94, 1.3], [5.3, 1.3]], za, zb);
  plate("steel", ngon(8, 0.06, 0, LINK.x, LINK.y) as Pt[], zb - 0.02, zb + 0.02);
  box("fitting", 5.3, 5.94, 1.49, 1.55, za, zb);
  for (const x of [5.22, 5.92]) box("black", x, x + 0.1, 1.82, RB - 0.1, 1.0, zb - 0.01);
  // the leaf springs over the drivers, the brake hangers and shoes ahead of them, the pull rod
  for (const x of COUPLED) {
    plate("fitting", [[x - 0.55, 1.58], [x + 0.55, 1.58], [x + 0.3, 1.71], [x - 0.3, 1.71]], 0.7, 0.8);
    plate("fitting", [[x - 0.84, 0.4], [x - 0.74, 0.34], [x - 0.76, 1.45], [x - 0.84, 1.45]], 0.69, 0.79);
  }
  m.rod("fitting", [X(3.6), 0.3, s * 0.66], [X(12.0), 0.3, s * 0.66], 0.03, 4, false);
}

type P2 = readonly [number, number];

/** A cast rod end about p with its bolted face. */
function rodEnd(m: MeshBuilder, s: number, p: P2, r: number, z0: number, z1: number, n = 8, cap = true): void {
  const ring = ngon(n, r, Math.PI / n, p[0], p[1]);
  m.sweep("rod", "z", ring, s * z0, ring, s * z1);
  if (!cap) return;
  const bolt = ngon(6, r * 0.45, 0, p[0], p[1]);
  const face: Vec3[] = [];
  for (let k = 1; k + 1 < 6; k++) for (const q of [bolt[0]!, bolt[k]!, bolt[k + 1]!]) face.push([q[0], q[1], s * (z1 + 0.004)]);
  m.facets("steel", face, [0, 0, s]);
}

/** The motion: deep fluted rods, the crosshead hung under its bar, the slotted link. */
function rodShape(m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<P2>, z0: number, z1: number): void {
  const [a, b] = [at[0]!, at[at.length - 1]!];
  const fluted = (p: P2, q: P2, wa: number, wb: number, inset: number): void => {
    bar(m, "rod", s, [p[0], p[1]], [q[0], q[1]], wa, wb, z0, z1, false, true);
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const u: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], v: P2 = [-u[1], u[0]];
    const P = (k: number, w: number): Vec3 => [p[0] + u[0] * k + v[0] * w, p[1] + u[1] * k + v[1] * w, s * (z1 + 0.004)];
    m.facets("flute", [P(inset, -wa * 0.5), P(l - inset, -wb * 0.5), P(l - inset, wb * 0.5), P(inset, -wa * 0.5), P(l - inset, wb * 0.5), P(inset, wa * 0.5)], [0, 0, s]);
  };
  const block = (mt: string, x0: number, x1: number, y0: number, y1: number, za: number, zb: number): void => m.slab(mt, [[x0, y0, s * zb], [x1, y0, s * zb], [x1, y1, s * zb], [x0, y1, s * zb]], [0, 0, -s * (zb - za)]);
  if (name === "coupling-rod") {
    for (let i = 0; i + 1 < at.length; i++) fluted(at[i]!, at[i + 1]!, 0.07, 0.07, 0.2);
    at.forEach((p, i) => rodEnd(m, s, p, i === 0 || i === at.length - 1 ? 0.15 : 0.13, z0 - 0.004, z1 + 0.006, 8, i !== 2));
  } else if (name === "main-rod") {
    fluted(a, b, 0.085, 0.115, 0.24);
    rodEnd(m, s, a, 0.12, z0 - 0.002, z1 + 0.004);
    block("rod", b[0] - 0.18, b[0] + 0.2, b[1] - 0.16, b[1] + 0.16, z0 - 0.002, z1 + 0.004);
    block("steel", b[0] + 0.06, b[0] + 0.12, b[1] - 0.19, b[1] + 0.19, z0 + 0.006, z1 - 0.004);
  } else if (name === "crosshead") {
    // the cheek reaching up over the bar, its bolts, the pin
    const P = (x: number, y: number): Vec3 => [a[0] + x, a[1] + y, s * 1.17];
    m.slab("rod", [P(-0.24, 0.22), P(0.24, 0.22), P(0.24, 0.48), P(-0.24, 0.48)], [0, 0, -s * 0.02]);
    m.slab("rod", [P(-0.16, -0.16), P(0.16, -0.16), P(0.24, 0.22), P(-0.24, 0.22)], [0, 0, -s * 0.03]);
    block("steel", a[0] - 0.24, a[0] + 0.24, a[1] + 0.405, a[1] + 0.48, 0.98, 1.149);
    block("steel", a[0] - 0.14, a[0] + 0.14, a[1] - 0.12, a[1] + 0.225, z0, 1.139);
    for (const [x, y] of [[-0.15, 0.35], [0.15, 0.35], [0, 0.06]] as const) m.rod("steel", [a[0] + x, a[1] + y, s * 1.165], [a[0] + x, a[1] + y, s * 1.185], y > 0.2 ? 0.04 : 0.06, 8);
  } else if (name === "expansion-link") {
    // two curved cheeks round the die's slot, the foot running down to the eccentric's pin
    const h = a[1] - b[1];
    const q = (k: number, w: number): [number, number] => [a[0] + w + 0.05 * k * k, a[1] - k * h];
    for (const w of [-0.05, 0.05]) for (const [k0, k1] of [[-0.72, -0.1], [-0.1, 0.5]] as const) bar(m, "steel", s, q(k0, w), q(k1, w), 0.024, 0.024, z0, z1, false, true);
    bar(m, "steel", s, q(-0.78, -0.08), q(-0.78, 0.08), 0.035, 0.035, z0, z1, false, true);
    bar(m, "steel", s, q(0.5, 0.0), [b[0], b[1]], 0.065, 0.045, z0, z1, true, true);
  } else if (name === "eccentric-rod" || name === "radius-rod") {
    const w = name === "eccentric-rod" ? 0.042 : 0.045;
    bar(m, "rod", s, [a[0], a[1]], [b[0], b[1]], w, w * 0.9, z0, z1, false, true);
    for (const p of at) rodEnd(m, s, p, w * 1.7, z0 - 0.002, z1 + 0.003, 8, name === "eccentric-rod");
  } else {
    bar(m, "steel", s, [a[0], a[1]], [b[0], b[1]], 0.038, 0.032, z0, z1, true, true);
  }
}

export const qjGear = (): RunningGearSpec => ({
  wheels: QJ_WHEELS, engines: [QJ_ENGINE], cylinderZ: CYL_Z, reference: 3, wheelMaterial: "wheel",
  outerFacesOnly: true, treadMat: "tread", hubCap: "hub", hubCapShare: 0.9, mainWeightSpan: 1.25,
  ownCylinders: true, ownSlideBars: true,
  cylinderDressing: (m, s) => dressing(m, s), rodShape,
});

// --- the trucks ---

/** The leading truck between its wheels, the guards down to the rail. */
function pony(t: Steam): void {
  t.box("frame", 0.9, 2.15, 0.36, 0.66, -0.58, 0.58);
  for (const s of [-1, 1]) {
    tyreBack(t, s, LEAD, 0.46, 16);
    sidePlate(t, "fitting", s, [[0.86, 0.95], [0.96, 0.95], [0.94, 0.16], [0.88, 0.16]], 0.68, 0.78);
  }
}

/** The trailing truck: its long arm to the pivot, the plate arched over the wheel, the box, the white-edged arch. */
function trailing(t: Steam): void {
  const [ya, z0, z1] = [0.56, 0.95, 1.03];
  for (const s of [-1, 1]) {
    tyreBack(t, s, TRAIL, 0.56, 16);
    const P = (o: readonly Pt[], a = z0, b = z1, mt = "fitting") => sidePlate(t, mt, s, o, a, b);
    P([[11.85, 0.34], [13.25, 0.3], [13.25, 0.56], [11.85, 0.6]], z0, 1.12);
    P([[14.62, 0.3], [15.35, 0.34], [15.35, 0.54], [14.62, 0.56]], z0, 1.12);
    t.sideBox("seam", s, 11.86, 13.2, 0.5, 0.53, 1.11, 1.135);
    // the arch in five plates, its edge painted white
    const rim = (a: number, r: number): Pt => [TRAIL - r * Math.cos(a), ya + r * Math.sin(a) * 1.02];
    for (let i = 0; i < 6; i++) {
      const [p, q] = [(i * Math.PI) / 6, ((i + 1) * Math.PI) / 6];
      P([rim(p, 0.5), rim(q, 0.5), rim(q, 0.7), rim(p, 0.7)]);
      const W = (r: number, a: number, z: number): Vec3 => { const [x, y] = rim(a, r); return [t.X(x), y, s * z]; };
      const [f, g] = [z1 + 0.006, z1 - 0.03];
      t.m.facets("white", [W(0.665, p, f), W(0.665, q, f), W(0.706, q, f), W(0.665, p, f), W(0.706, q, f), W(0.706, p, f)], [0, 0, s]);
      const mid = (p + q) / 2;
      t.m.facets("white", [W(0.706, p, f), W(0.706, q, f), W(0.706, q, g), W(0.706, p, f), W(0.706, q, g), W(0.706, p, g)], [Math.cos(mid), Math.sin(mid), 0]);
    }
    for (const e of [-1, 1]) P([[TRAIL + e * 0.5, 0.3], [TRAIL + e * 0.7, 0.3], [TRAIL + e * 0.7, ya], [TRAIL + e * 0.5, ya]]);
    // the axle box between its guides
    t.sideBox("black", s, TRAIL - 0.3, TRAIL + 0.3, 0.3, 0.84, 0.86, 1.0);
    t.sideBox("fitting", s, TRAIL - 0.18, TRAIL + 0.18, 0.36, 0.78, 0.98, 1.12);
    t.cylZ("seam", TRAIL, ya, Math.min(s * 1.12, s * 1.16), Math.max(s * 1.12, s * 1.16), 0.13, 8);
  }
  t.box("frame", 12.0, 13.2, 0.42, 0.66, -0.95, 0.95);
  t.box("frame", 14.7, 15.3, 0.4, 0.62, -0.95, 0.95);
}

export function engineTruck(t: Steam, b: { x0: number }): void {
  if (b.x0 < 5) pony(t);
  else trailing(t);
}

// --- lettering ---

type UV = [number, number];
const quad = (a: UV, b: UV, c: UV, d: UV): UV[] => [a, b, c, a, c, d];

/**
 * China Railways' emblem about the origin, r the ring's radius: a ring open at the foot, notched at
 * its crown, round a rail's head, web and broad foot below it (measured on QJ 1997's front plate).
 */
export function emblem(r: number): UV[] {
  const out: UV[] = [];
  const n = 12, w = r * 0.2;
  const [a0, a1] = [(-46 * Math.PI) / 180, (226 * Math.PI) / 180];
  const p = (q: number, rr: number): UV => [rr * Math.cos(q), rr * Math.sin(q)];
  for (let i = 0; i < n; i++) {
    const [a, b] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n];
    out.push(...quad(p(a, r), p(b, r), p(b, r - w), p(a, r - w)));
  }
  const q = (u0: number, v0: number, u1: number, v1: number, u2 = u1): void => { out.push(...quad([-u0 * r, v0 * r], [u0 * r, v0 * r], [u2 * r, v1 * r], [-u2 * r, v1 * r])); };
  q(0.16, 0.99, 0.12, 1.13);
  q(0.34, 0.02, 0.34, 0.26);
  q(0.14, -0.16, 0.14, 0.02, 0.3);
  q(0.11, -1.02, 0.11, -0.16);
  q(0.72, -1.17, 0.72, -1.06, 0.2);
  return out;
}

/** "Qianjin" in Chinese characters as strokes in a unit box each, the second starting at u = 1.15. */
const QIANJIN: ReadonlyArray<ReadonlyArray<UV>> = [
  [[0.28, 1.0], [0.38, 0.86]], [[0.74, 1.0], [0.62, 0.86]], [[0.0, 0.8], [1.0, 0.8]],
  [[0.08, 0.0], [0.12, 0.62], [0.5, 0.62], [0.5, 0.0]], [[0.12, 0.43], [0.5, 0.43]], [[0.1, 0.24], [0.5, 0.24]],
  [[0.7, 0.62], [0.7, 0.2]], [[0.93, 0.68], [0.93, 0.0], [0.78, 0.05]],
  [[1.6, 1.0], [1.44, 0.68]], [[1.54, 0.8], [1.54, 0.2]], [[1.54, 0.8], [2.1, 0.8]], [[1.54, 0.6], [2.05, 0.6]],
  [[1.54, 0.4], [2.05, 0.4]], [[1.54, 0.2], [2.12, 0.2]], [[1.82, 1.0], [1.82, 0.2]],
  [[1.2, 0.95], [1.32, 0.82]], [[1.16, 0.62], [1.34, 0.62], [1.24, 0.24]], [[1.15, 0.0], [1.3, 0.1], [2.15, 0.02]],
];
export const QIANJIN_WIDTH = 2.15;

/** The two characters h tall from (u0, v0), as triangles. */
export function qianjin(u0: number, v0: number, h: number): UV[] {
  const out: UV[] = [];
  const t = h * 0.045;
  for (const line of QIANJIN) for (let j = 1; j < line.length; j++) {
    const [p, q] = [line[j - 1]!, line[j]!];
    const [x0, y0, x1, y1] = [u0 + p[0] * h, v0 + p[1] * h, u0 + q[0] * h, v0 + q[1] * h];
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [dx, dy] = [((x1 - x0) / l) * t, ((y1 - y0) / l) * t];
    out.push(...quad([x0 - dx - dy, y0 - dy + dx], [x0 - dx + dy, y0 - dy - dx], [x1 + dx + dy, y1 + dy - dx], [x1 + dx - dy, y1 + dy + dx]));
  }
  return out;
}

/** Paint on an end at x looking along e: u to the reader's right, v up. */
export const onEnd = (t: Steam, mt: string, e: number, x: number, y: number, tris: readonly UV[]): void => t.m.facets(mt, tris.map(([u, v]): Vec3 => [t.X(x), y + v, -e * u]), [e, 0, 0]);
/** Paint on side s at |z| = z, centred at x. */
export const onSide = (t: Steam, mt: string, s: number, x: number, y: number, z: number, tris: readonly UV[]): void => t.m.facets(mt, tris.map(([u, v]): Vec3 => [t.X(x) + s * u, y + v, s * z]), [0, 0, s]);

/** Figures h tall, centred on u = `u`. */
export function figures(text: string, u: number, h: number, stroke = 0.16): UV[] {
  const w = h * 0.55, gap = h * 0.2;
  return strokeText(text, u - strokeWidth(text, w, gap) / 2, -h / 2, h, w, gap, false, h * stroke);
}

// --- draw gear ---

/** The knuckle coupler at end e, its face at `face`, its broad cast pocket on the beam at `beam`. */
export function coupler(t: Steam, e: number, face: number, beam: number): void {
  const at = (k: number): number => face + e * k;
  const back = Math.abs(beam - face);
  t.m.scope("coupler", () => {
    t.box("black", at(back - 0.16), at(back + 0.02), 0.66, 1.14, -0.34, 0.34);
    t.box("fitting", at(back - 0.2), at(back - 0.14), 0.72, 1.08, -0.24, 0.24);
    t.box("knuckle", at(0.2), at(back - 0.1), 0.74, 1.0, -0.11, 0.11);
    const head = (mt: string, o: readonly Pt[], y0: number, y1: number) => t.m.slab(mt, o.map(([k, z]): Vec3 => [t.X(at(k)), y1, e * z]), [0, y0 - y1, 0]);
    head("knuckle", [[0.26, -0.2], [0.26, 0.17], [0.08, 0.19], [0.12, 0.02], [0.12, -0.14]], 0.66, 1.07);
    head("knuckle", [[0.15, -0.28], [0.26, -0.2], [0.13, -0.12], [0.0, -0.15], [0.0, -0.24]], 0.69, 1.04);
    head("fitting", [[0.09, 0.12], [0.09, 0.22], [0.01, 0.2], [0.01, 0.12]], 0.71, 1.02);
    // the air hose in front of it
    pipe(t, "pipe", [[at(back - 0.02), 1.12, e * -0.56], [at(back - 0.14), 1.0, e * -0.54], [at(back - 0.2), 0.8, e * -0.44], [at(back - 0.3), 0.62, e * -0.2], [at(back - 0.3), 0.4, e * -0.08]], 0.038, 6);
  });
}

/** The red beam at x (its outer face, looking along e): its marker lamp in a white ring, the lift rod, the steps under its corners. */
export function beam(t: Steam, e: number, x: number): void {
  t.m.scope("buffer beam", () => {
    const back = x + e * 0.16;
    t.box("beam", x, back, 0.94, 1.24, -1.62, 1.62);
    for (const [k, z] of [[1, 1.36], [0, -1.36]] as const) {
      annulus(t, "white", x - e * 0.006, e * z, 1.09, 0.082, 0.052, 14, e);
      disc(t, k ? "marker" : "dark", x - e * 0.004, e * z, 1.09, 0.053, 14, e);
    }
    // the uncoupling rod along the beam's top, its ends bent down
    pipe(t, "beam", [[x - e * 0.05, 1.12, -1.0], [x - e * 0.05, 1.3, -0.97], [x - e * 0.05, 1.3, 0.97], [x - e * 0.05, 1.12, 1.0]], 0.02, 5);
    for (const z of [-0.45, 0.45]) t.box("beam", x - e * 0.06, x + e * 0.04, 1.2, 1.32, z - 0.03, z + 0.03);
    for (const s of [-1, 1]) {
      for (const k of [0.04, 0.4]) t.sideBox("black", s, x + e * k, x + e * (k + 0.035), 0.36, 0.96, 1.5, 1.54);
      t.sideBox("black", s, x + e * 0.02, x + e * 0.46, 0.34, 0.375, 1.22, 1.6);
      t.sideBox("white", s, x + e * 0.0, x + e * 0.024, 0.335, 0.38, 1.22, 1.6);
      t.sideBox("black", s, x + e * 0.05, x + e * 0.39, 0.65, 0.68, 1.26, 1.51);
    }
  });
}

/** The apron's section from its head to its toe (x, y): a hollow curve. */
const APRON: readonly Pt[] = [[0.6, 0.64], [0.55, 0.42], [0.44, 0.26], [0.36, 0.17]];
/**
 * The cast pilot: two ribbed cheeks hung from the beam either side of the coupler, spreading into a
 * hollow apron with close upright slots, its wings swept back to 1.75 m across the toe.
 */
export function pilot(t: Steam): void {
  const m = t.m;
  m.scope("pilot", () => {
    // a point of the apron: k along the curve, z at the toe; the wings sweep back and narrow upward
    const P = (k: number, z: number, d = 0): Vec3 => {
      const [x, y] = APRON[k]!;
      const f = k / 3;
      const out = Math.max(0, Math.abs(z) - 0.5);
      return [t.X(x + d + out * 0.55 * f + out * 0.1), y, z - Math.sign(z) * out * 0.62 * (1 - f)];
    };
    const n: Vec3 = [1, 0.5, 0];
    const strip = (mt: string, k: number, za: number, zb: number, d: number): void => m.facets(mt, [P(k, za, d), P(k, zb, d), P(k + 1, zb, d), P(k, za, d), P(k + 1, zb, d), P(k + 1, za, d)], n);
    const cuts = [-0.87, -0.5, 0, 0.5, 0.87];
    // the dark behind the slots, the head and toe rails, the bars standing off it
    for (let i = 0; i + 1 < cuts.length; i++) for (let k = 0; k < 3; k++) strip("dark", k, cuts[i]!, cuts[i + 1]!, 0.06);
    // and its back, seen from under the engine
    for (let i = 0; i + 1 < cuts.length; i++) for (let k = 0; k < 3; k++) {
      const [a, b] = [cuts[i]!, cuts[i + 1]!];
      m.facets("pilot", [P(k, a, 0.075), P(k, b, 0.075), P(k + 1, b, 0.075), P(k, a, 0.075), P(k + 1, b, 0.075), P(k + 1, a, 0.075)], [-1, -0.5, 0]);
    }
    // a bar's face and its two flanks back to the dark
    const flank = (k: number, z: number, side: number): void => m.facets("pilot", [P(k, z), P(k, z, 0.06), P(k + 1, z, 0.06), P(k, z), P(k + 1, z, 0.06), P(k + 1, z)], [0, 0, side]);
    const bars = 12;
    for (let i = 0; i <= bars; i++) {
      const z = -0.84 + (1.68 * i) / bars;
      for (let k = 0; k < 3; k++) { strip("pilot", k, z - 0.027, z + 0.027, 0); flank(k, z - 0.027, -1); flank(k, z + 0.027, 1); }
    }
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [a, b] = [cuts[i]!, cuts[i + 1]!];
      const rail = (y0: number, y1: number, q: (z: number) => number): void => m.slab("pilot", [[q(a), y0, a], [q(b), y0, b], [q(b), y1, b], [q(a), y1, a]], [-0.09, 0, 0]);
      const wing = (z: number, x: number): number => t.X(x + Math.max(0, Math.abs(z) - 0.5) * 0.65);
      rail(0.1, 0.19, (z) => wing(z, 0.335));
    }
    m.slab("pilot", [P(0, -0.87, -0.012), P(0, 0.87, -0.012), [P(0, 0.87)[0] + 0.012, 0.72, 0.64], [P(0, -0.87)[0] + 0.012, 0.72, -0.64]], [-0.06, 0, 0]);
    for (const s of [-1, 1]) {
      // the cheek plate and its three ribs
      m.slab("pilot", [[t.X(0.57), 1.2, s * 0.36], [t.X(0.57), 1.2, s * 0.62], [t.X(0.57), 0.62, s * 0.64], [t.X(0.57), 0.62, s * 0.36]], [-0.05, 0, 0]);
      for (const z of [0.38, 0.49, 0.6]) m.slab("pilot", [[t.X(0.5), 1.18, s * z - 0.022], [t.X(0.5), 1.18, s * z + 0.022], [t.X(0.47), 0.5, s * (z + 0.03) + 0.022], [t.X(0.47), 0.5, s * (z + 0.03) - 0.022]], [-0.09, 0, 0]);
    }
  });
}

/** A round lamp facing end e at x: the drum with its cap and light rim. */
export function headlamp(t: Steam, e: number, x: number, y: number, r: number, len: number): void {
  t.m.scope("headlamp", () => {
    turned(t, "black", [[x + e * 0.03, r * 0.98], [x + e * (len - 0.1), r * 0.94], [x + e * len, r * 0.6]], 0, y, 14, [false, true]);
    turned(t, "lampRim", [[x, r * 1.02], [x + e * 0.045, r * 1.09]], 0, y, 14, [false, false]);
    turned(t, "black", [[x + e * 0.045, r * 1.09], [x + e * 0.09, r * 0.97]], 0, y, 14, [false, false]);
    annulus(t, "lampRim", x, 0, y, r * 1.02, r * 0.88, 14, e);
    // the reflector's dim edge, the bright middle
    annulus(t, "steel", x + e * 0.004, 0, y, r * 0.89, r * 0.68, 14, e);
    disc(t, "lampHead", x + e * 0.004, 0, y, r * 0.68, 14, e);
  });
}

export { annulus, disc, pipe, sideField, sidePlate, turned };
