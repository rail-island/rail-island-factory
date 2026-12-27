// The Taiwan Railway DT668 (class DT650), Taiwan's D51: its paints, plates and front end - the
// six-clamped smokebox door, the hooded headlamp, the barred pilot with the red-ended brake hose,
// and the unpierced deflectors edged in white. The rest of the engine is in traDt650Engine.ts, the
// tender in traDt650Tender.ts; the frames and motion are the JNR D51's (jnrD51Parts.ts).
//
// Lengths are metres from the engine's front coupler face, y up from the rail top, z across (+z the
// engine's right). They come from the photographs in assets/tra-dt650 (docs/models/jnr-locos.md).

import type { MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { annulus, disc, pipe, sideField, sidePlate, turned } from "./deSteam01Parts.ts";
import { BEND, BOILER, FOOT } from "./jnrD51.ts";
import { RB, TRAIL, coupler, d51Palette, endRail, pony, wheelBack } from "./jnrD51Parts.ts";
import { strokeText } from "./strokeFont.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

/** The plates: 0.7 x 0.25 m, the class letters and the number set close together. */
const PLATE = { half: 0.35, tall: 0.123, h: 0.15, w: 0.083, gap: 0.03 };
function plateOn(t: Steam, at: (u: number, v: number, d: number) => Vec3, n: Vec3): void {
  const back: Vec3 = [-n[0] * 0.012, -n[1] * 0.012, -n[2] * 0.012];
  const { half, tall, h, w, gap } = PLATE;
  const field = (mt: string, a: number, b: number, d: number): void => t.m.slab(mt, [at(-a, -b, d), at(a, -b, d), at(a, b, d), at(-a, b, d)], back);
  t.m.scope("number plate", () => {
    field("plateText", half, tall, 0.012);
    field("plate", half - 0.014, tall - 0.014, 0.018);
    for (const [text, u] of [["DT", -0.292], ["668", -0.028]] as const) t.m.facets("plateText", strokeText(text, u, -h / 2, h, w, gap, false, h * 0.15).map(([a, b]): Vec3 => at(a, b, 0.022)), n);
  });
}
/** The plate on an end, its back at x, looking along e. */
export const endPlate = (t: Steam, e: number, x: number, y: number): void => plateOn(t, (u, v, d) => [t.X(x) + e * d, y + v, -e * u], [e, 0, 0]);
/** The plate on side s at |z| = z. */
export const flankPlate = (t: Steam, s: number, x: number, y: number, z: number): void => plateOn(t, (u, v, d) => [t.X(x) + s * u, y + v, s * (z + d)], [0, 0, s]);

const mat = (color: string, roughness: number): MaterialSpec => ({ color, roughness });
const metal = (color: string, roughness: number, metallic: number): MaterialSpec => ({ color, roughness, metallic });

/** DT668 as it runs: gloss black, white tyres, red flutes in oiled rods, copper bands, gold figures on red. */
export const dtPalette = (): Record<string, MaterialSpec> => ({
  ...d51Palette("standard"),
  paint: mat("#2a2c30", 0.32), sheet: mat("#222326", 0.42), smokebox: mat("#232427", 0.5), door: mat("#28292d", 0.38), roof: mat("#26272a", 0.5),
  tyre: mat("#dddad0", 0.55), hub: metal("#4d463c", 0.55, 0.25), rod: metal("#6b6253", 0.45, 0.35), flute: mat("#c4242a", 0.45),
  steel: metal("#625b50", 0.45, 0.35), rail: metal("#77797d", 0.45, 0.3), conduit: metal("#5e4337", 0.5, 0.3),
  brass: mat("#34363a", 0.5), valve: metal("#a5844c", 0.4, 0.45), band: metal("#95583b", 0.5, 0.3),
  plate: mat("#c02c2c", 0.45), plateText: metal("#dcc27c", 0.4, 0.2), lining: mat("#eceae3", 0.55),
  wood: mat("#7d4a2c", 0.6), marker: mat("#c01f26", 0.3), knuckle: metal("#6c6a66", 0.5, 0.3), hoseRed: mat("#d23c2c", 0.5), warning: mat("#e9bf22", 0.5),
});

/** A bent rail of closed rods: no open end shows at its corners. */
export function closedRail(t: Steam, material: string, pts: ReadonlyArray<readonly [number, number, number]>, r: number, n: number): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i]!, pts[i + 1]!];
    t.m.rod(material, [t.X(p[0]), p[1], p[2]], [t.X(q[0]), q[1], q[2]], r, n);
  }
}

/** A yellow warning label with its red bolt on side s: its middle (x, y) at |z| = z. */
export function sideWarning(t: Steam, s: number, x: number, y: number, z: number): void {
  sideField(t, "warning", s, [[x - 0.065, y - 0.14], [x + 0.065, y - 0.14], [x + 0.065, y + 0.14], [x - 0.065, y + 0.14]], z);
  sideField(t, "marker", s, [[x - 0.028, y - 0.02], [x, y - 0.09], [x + 0.03, y + 0.02], [x + 0.005, y + 0.1]], z + 0.005);
}
/** The same facing the rear at x, its middle at (z, y). */
export function rearWarning(t: Steam, x: number, z: number, y: number): void {
  const f = (mt: string, o: readonly Pt[], at: number) => t.m.facets(mt, o.slice(1, -1).flatMap((p, i): Vec3[] => [o[0]!, p, o[i + 2]!].map(([a, b]): Vec3 => [t.X(at), y + b, z + a])), [-1, 0, 0]);
  f("warning", [[-0.065, -0.14], [0.065, -0.14], [0.065, 0.14], [-0.065, 0.14]], x);
  f("marker", [[-0.028, -0.02], [0, -0.09], [0.03, 0.02], [0.005, 0.1]], x + 0.005);
}

/** The smokebox front: a flat ring, the domed door held by six clamps, two long hinge straps, the wheel and the rail round it. */
export function smokeboxFront(t: Steam): void {
  const m = t.m;
  const { x0, y, r } = BOILER;
  m.scope("smokebox door", () => {
    turned(t, "smokebox", [[x0, r + 0.004], [x0 - 0.02, r - 0.02], [x0 - 0.02, 0.765]], 0, y, 28, [false, false]);
    turned(t, "door", [[x0 - 0.021, 0.755], [x0 - 0.055, 0.735], [x0 - 0.11, 0.56], [x0 - 0.14, 0.22]], 0, y, 28, [false, true]);
    annulus(t, "dark", x0 - 0.0235, 0, y, 0.778, 0.748, 28, 1);
  });
  m.scope("door clamps", () => {
    // every sixty degrees: a block on the ring, its dog lying over the door's edge
    for (const a of [30, 90, 150, 210, 270, 330]) {
      const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
      const o = (q: number, w: number): [number, number] => [q * c - w * s, y + q * s + w * c];
      const block = (mt: string, q0: number, q1: number, w: number, xa: number, xb: number) =>
        m.slab(mt, [o(q0, -w), o(q1, -w), o(q1, w), o(q0, w)].map(([z, h]): Vec3 => [t.X(xa), h, z]), [t.X(xb) - t.X(xa), 0, 0]);
      block("seam", 0.7, 0.82, 0.032, x0 - 0.105, x0 - 0.015);
    }
  });
  m.scope("door hinges", () => {
    // on the engine's left: the post, and two straps reaching far across the door
    pipe(t, "seam", [[x0 - 0.075, y - 0.35, -0.785], [x0 - 0.075, y + 0.35, -0.785]], 0.022, 6);
    for (const dy of [-0.27, 0.27]) {
      t.cylY("fitting", x0 - 0.075, -0.785, y + dy - 0.06, y + dy + 0.06, 0.036, 8);
      m.slab("seam", ([[-0.78, x0 - 0.09], [-0.36, x0 - 0.155], [-0.36, x0 - 0.11], [-0.78, x0 - 0.05]] as const).map(([z, x]): Vec3 => [t.X(x), y + dy + 0.034, z]), [0, -0.068, 0]);
    }
    // the grip opposite
    pipe(t, "fitting", [[x0 - 0.06, y - 0.09, 0.57], [x0 - 0.15, y - 0.09, 0.57], [x0 - 0.15, y + 0.09, 0.57], [x0 - 0.06, y + 0.09, 0.57]], 0.013, 4);
  });
  m.scope("door handwheel", () => {
    const f = x0 - 0.215;
    t.cylX("fitting", x0 - 0.13, f - 0.02, 0, y, 0.032, 8);
    m.tube("edge", "x", 0, y, 0.122, 0.098, t.X(f), t.X(f) + 0.025, 10);
    for (const a of [0, 90]) {
      const [c, s] = [Math.cos((a * Math.PI) / 180) * 0.11, Math.sin((a * Math.PI) / 180) * 0.11];
      m.rod("edge", [t.X(f - 0.012), y - s, -c], [t.X(f - 0.012), y + s, c], 0.013, 4);
    }
    // the two long handles hanging under it
    m.rod("edge", [t.X(f - 0.03), y + 0.02, 0.05], [t.X(f - 0.03), y - 0.36, 0.05], 0.013, 4);
    m.rod("edge", [t.X(f - 0.05), y + 0.02, 0.012], [t.X(f - 0.05), y - 0.3, 0.012], 0.013, 4);
  });
  endPlate(t, 1, x0 - 0.12, y + 0.44);
  m.scope("door rail", () => {
    // one bent rail from the hinge over the top and down the engine's right
    const p = (a: number, x: number): Vec3 => [x, y + 0.845 * Math.sin((a * Math.PI) / 180), -0.845 * Math.cos((a * Math.PI) / 180)];
    const angles = Array.from({ length: 11 }, (_, i) => 36 + (168 * i) / 10);
    pipe(t, "edge", angles.map((a) => p(a, x0 - 0.085)), 0.015, 5);
    for (const i of [0, 2, 4, 6, 8, 10]) pipe(t, "seam", [p(angles[i]!, x0 - 0.105), p(angles[i]!, x0 - 0.015)], 0.026, 4);
  });
}

/** The small headlamp on its shelf over the door, a visor over the glass. */
export function hoodedLamp(t: Steam): void {
  t.m.scope("headlight", () => {
    // a broad black rim with the glass small in it
    const [y, r] = [3.545, 0.155];
    turned(t, "black", [[0.56, r], [0.8, r], [0.86, r * 0.75]], 0, y, 14, [false, true]);
    annulus(t, "black", 0.56, 0, y, r, 0.095, 14, 1);
    disc(t, "lampHead", 0.56, 0, y, 0.095, 14, 1);
    const arc = [12, 45, 75, 105, 135, 168].map((a): Pt => [0.134 * Math.cos((a * Math.PI) / 180), y + 0.134 * Math.sin((a * Math.PI) / 180)]);
    // deepest at the crown
    const reach = [0.5, 0.43, 0.4, 0.4, 0.43, 0.5];
    for (let i = 0; i + 1 < arc.length; i++) {
      const [a, b] = [arc[i]!, arc[i + 1]!];
      t.m.slab("black", [[t.X(0.62), a[1], a[0]], [t.X(reach[i]!), a[1], a[0]], [t.X(reach[i + 1]!), b[1], b[0]], [t.X(0.62), b[1], b[0]]], [0, -0.016, 0]);
    }
    t.box("fitting", 0.6, 0.98, 3.375, 3.4, -0.15, 0.15);
  });
}

/** The deflectors stand inside the edge of the board: 2.6 m over both, as head-on. */
export const DEFLECTOR = 1.278;

/** The deflectors: plain sheets with every edge lined white, their stays, grab hoops and labels. */
export function deflectors(t: Steam): void {
  const [a, b] = [DEFLECTOR, DEFLECTOR + 0.022];
  const R = 2.36, T = 3.2;
  const foot = FOOT.y + 0.006, board = RB + 0.006;
  t.m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      sidePlate(t, "sheet", s, [[FOOT.x, foot], [BEND, board], [BEND, T], [0.88, T], [FOOT.x, 2.74]], a, b);
      sidePlate(t, "sheet", s, [[BEND, board], [R, board], [R, T - 0.1], [R - 0.07, T], [BEND, T]], a, b);
      const edge: Pt[] = [[FOOT.x, foot + 0.02], [FOOT.x, 2.74], [0.88, T], [R - 0.07, T], [R, T - 0.1], [R, board]];
      for (let i = 0; i + 1 < edge.length; i++) {
        const [p, q] = [edge[i]!, edge[i + 1]!];
        t.m.rod("lining", [t.X(p[0]), p[1], s * (a + 0.011)], [t.X(q[0]), q[1], s * (a + 0.011)], 0.018, 5);
      }
      for (const x of [0.95, 1.75]) t.sideBox("black", s, x, x + 0.04, x < BEND ? 1.62 : board + 0.01, T - 0.06, a - 0.05, a - 0.002);
      t.sideBox("black", s, 0.56, R - 0.06, 2.6, 2.64, a - 0.05, a - 0.004);
      for (const [x, y] of [[0.99, 3.1], [2.15, 3.1]] as const) pipe(t, "fitting", [[x, y, s * (a - 0.03)], [x, y + 0.03, s * (Math.sqrt(0.81 - (y + 0.03 - 2.5) ** 2) - 0.01)]], 0.02, 5);
      // the hoop standing astride the front edge
      pipe(t, "handrail", [[FOOT.x - 0.05, 1.12, s * (a - 0.09)], [FOOT.x - 0.05, 2.2, s * (a - 0.09)], [FOOT.x - 0.05, 2.2, s * (b + 0.05)], [FOOT.x - 0.05, 1.12, s * (b + 0.05)]], 0.018, 4);
      sideWarning(t, s, 0.62, 2.2, b + 0.006);
    }
  });
}

/** The box under the smokebox with its two red lamps, and the steps on the sloping treads. */
export function frontDeck(t: Steam): void {
  t.m.scope("front deck", () => {
    const half = 0.74;
    // its front corners rounded
    const plan = (d: number): Array<[number, number]> => [[0.98, half + d], [0.42, half + d], [0.33 - d, half - 0.09 + d], [0.28 - d, half - 0.2], [0.28 - d, -half + 0.2], [0.33 - d, -half + 0.09 - d], [0.42, -half - d], [0.98, -half - d]];
    const lid = (mt: string, d: number, y0: number, y1: number) => t.m.slab(mt, plan(d).map(([x, z]): Vec3 => [t.X(x), y1, z]), [0, y0 - y1, 0]);
    lid("black", 0, 1.094, 1.555);
    lid("fitting", 0.02, 1.555, 1.58);
    t.box("black", 0.62, 0.98, 1.58, 1.74, -0.56, 0.56);
    for (const s of [-1, 1]) for (const [x, y] of [[0.68, 1.38], [1.0, 1.67]] as const) t.sideBox("fitting", s, x - 0.1, x + 0.08, y - 0.012, y + 0.012, 0.88, 1.12);
    for (const z of [-0.44, 0.44]) {
      turned(t, "fitting", [[0.255, 0.066], [0.285, 0.066]], z, 1.45, 12, [false, false]);
      disc(t, "marker", 0.25, z, 1.45, 0.066, 12, 1);
    }
  });
}

/** What the CT270's front beam has of its own (traCt270Parts.ts): the face's outline, the tread's level and half width, the pilot's middle bar and bar radius, how far the brake hose hangs higher, the shunter's rail. */
export interface PilotShape { beam: Array<[number, number]>; tread: number; half: number; mid: number; bar: number; hose: number; rail(t: Steam): void }

/** The beam, its steps and rail, the coupler, and the pilot of upright bars leaning out to a shallow point. */
export function pilot(t: Steam, own?: PilotShape): void {
  const m = t.m;
  m.scope("front beam", () => {
    const o: Array<[number, number]> = own ? own.beam : [[-1.37, 1.1], [-1.37, 0.84], [-0.9, 0.8], [-0.46, 0.72], [-0.34, 0.64], [0.34, 0.64], [0.46, 0.72], [0.9, 0.8], [1.37, 0.84], [1.37, 1.1]];
    m.slab("beam", o.map(([z, y]): Vec3 => [t.X(0.31), y, z]), [-0.09, 0, 0]);
    if (own) t.box("plateTread", 0.29, 0.95, own.tread - 0.035, own.tread, -own.half, own.half);
    else t.box("plateTread", 0.29, FOOT.x + 0.02, 1.1, 1.135, -1.375, 1.375);
    for (const s of [-1, 1]) {
      t.sideBox("frame", s, 0.32, 0.98, 0.72, 1.094, 0.5, 0.6);
      for (const x of [0.42, 0.64]) t.sideBox("fitting", s, x, x + 0.03, 0.34, 1.0, 1.2, 1.23);
      for (const y of [0.34, 0.7]) t.sideBox("fitting", s, 0.38, 0.72, y, y + 0.03, 1.12, 1.38);
    }
  });
  m.scope("pilot", () => {
    // where the bars stand on the foot: a shallow point under the coupler
    const W = 0.82, low = 0.14, mid = own ? own.mid : 0.42, r = own ? own.bar : 0.02;
    const foot = (z: number): number => 0.06 + (Math.abs(z) / W) * 0.17;
    const at = (z: number, y: number): Vec3 => { const f = Math.min(1, (0.78 - y) / (0.78 - low)); return [t.X(0.25 + (foot(z) - 0.25) * f), y, z]; };
    for (const s of [-1, 1]) {
      // the channel posts bolted to the beam
      t.sideBox("fitting", s, 0.2, 0.305, low, 1.1, W, W + 0.03);
      t.sideBox("fitting", s, 0.195, 0.215, low, 1.1, W + 0.03, W + 0.12);
      m.slab("fitting", [[0, low + 0.045], [W, low + 0.045], [W, low - 0.01], [0, low - 0.01]].map(([z, y]): Vec3 => [t.X(foot(z!) - 0.018), y!, s * z!]), [-0.04, 0, 0]);
      t.sideBox("fitting", s, 0.21, 0.29, 0.745, 0.775, 0.46, W);
      for (const z of [0.48, 0.6, 0.72]) m.rod("fitting", [...at(s * z, 0.75)], [...at(s * z, low + 0.02)], r, 5);
      m.rod("fitting", [...at(0, mid)], [...at(s * 0.48, mid)], r, 6);
    }
    for (const z of [-0.34, -0.17, 0, 0.17, 0.34]) m.rod("fitting", [...at(z, mid)], [...at(z, low + 0.02)], r, 5);
  });
  m.scope("brake hose", () => {
    // red at both ends: from its cock on the engine's left down to the chain at the middle
    pipe(t, "hoseRed", [[0.2, 0.94, -0.52], [0.12, 0.96, -0.52], [0.07, 0.86, -0.5]], 0.042, 5);
    const up = own ? own.hose : 0;
    pipe(t, "black", [[0.07, 0.86, -0.5], [0.045, 0.66 + up / 2, -0.42], [0.04, 0.46 + up * 0.8, -0.26], [0.04, 0.34 + up, -0.06]], 0.034, 5);
    pipe(t, "hoseRed", [[0.04, 0.34 + up, -0.06], [0.045, 0.3 + up, 0.04], [0.05, 0.3 + up, 0.12]], 0.042, 5);
    pipe(t, "fitting", [[0.2, 0.7, 0.26], [0.12, 0.5 + up / 2, 0.18], [0.05, 0.33 + up, 0.05]], 0.012, 4);
  });
  if (own) own.rail(t);
  else endRail(t, 0.19, 1.34, 1.24, 0.98);
  m.scope("uncoupling lever", () => {
    for (const z of [-0.24, 0.24]) t.box("fitting", 0.17, 0.205, 1.0, 1.3, z - 0.025, z + 0.025);
    pipe(t, "rail", [[0.15, 1.28, 0.02], [0.1, 1.2, 0], [0.1, 1.04, 0]], 0.014, 5);
  });
  coupler(t, 1, 0, 0.31, false);
}

/** The trucks: the pony behind the pilot, and the trailing one with the leaf spring over its axle box. */
export function dtTruck(t: Steam, b: { x0: number }): void {
  if (b.x0 < 5) { pony(t, false); return; }
  for (const s of [-1, 1]) {
    wheelBack(t, s, TRAIL, 0.43);
    const P = (o: readonly Pt[], z0 = 0.96, z1 = 1.02, mt = "fitting") => sidePlate(t, mt, s, o, z0, z1);
    P([[8.72, 0.42], [9.6, 0.42], [9.6, 0.74], [8.72, 0.62]]);
    P([[9.6, 0.42], [9.83, 0.42], [9.83, 0.86], [9.6, 0.82]]);
    P([[9.83, 0.68], [10.31, 0.68], [10.31, 0.86], [9.83, 0.86]]);
    P([[10.31, 0.4], [10.55, 0.4], [10.55, 0.8], [10.31, 0.86]]);
    P([[10.55, 0.4], [11.25, 0.46], [11.25, 0.68], [10.55, 0.74]]);
    // the leaves, longest on top, in the buckle over the box
    leaves(t, s, TRAIL, 1.07, 0.56, 5, 1.0, 1.09);
    for (const q of [-0.52, 0.52]) t.sideBox("fitting", s, TRAIL + q - 0.025, TRAIL + q + 0.025, 0.7, 1.16, 1.02, 1.07);
    t.sideBox("fitting", s, TRAIL - 0.17, TRAIL + 0.17, 0.26, 0.7, 0.9, 1.08);
    t.cylZ("seam", TRAIL, 0.43, Math.min(s * 1.08, s * 1.12), Math.max(s * 1.08, s * 1.12), 0.1, 8);
    t.sideBox("fitting", s, TRAIL - 0.05, TRAIL + 0.05, 0.7, 1.16, 0.98, 1.11);
  }
  t.box("frame", 9.0, 9.5, 0.5, 0.72, -0.96, 0.96);
  t.box("frame", 10.6, 11.0, 0.5, 0.7, -0.96, 0.96);
}

/** A leaf spring about x, its top leaf at `top` and `half` long each way, `n` leaves stepping in below it. */
export function leaves(t: Steam, s: number, x: number, top: number, half: number, n: number, z0: number, z1: number): void {
  for (let i = 0; i < n; i++) {
    const w = half * (1 - (0.72 * i) / n);
    t.sideBox(i % 2 ? "seam" : "fitting", s, x - w, x + w, top - (i + 1) * 0.021, top - i * 0.021, z0, z1 - (i % 2) * 0.006);
  }
}

/** The arched section a little inside the cab's. */
export const cabInner: Pt[] = mirrored([[1.24, 1.98], [1.24, 3.32], [1.08, 3.52], [0.78, 3.67], [0.42, 3.77]]);
