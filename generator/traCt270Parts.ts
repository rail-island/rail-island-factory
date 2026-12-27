// The Taiwan Railway CT273 (class CT270), Taiwan's C57: its paints, its red plates and its front end -
// the flat-faced door in six short clamps, the small headlamp under a deep hood, the slim chimney, the
// deflectors with their inward-folded tops, the plain heater drum on the deck and the white-edged board
// over a black barred pilot. The rest of the engine is in traCt270Engine.ts, the tender in
// traCt270Tender.ts; frames and motion are the JNR C57's (jnrC57Parts.ts).
//
// Lengths are metres from the engine's front coupler face, y up from the rail top, z across (+z the
// engine's right). They come from the photographs in assets/tra-ct270 (docs/models/jnr-locos.md).

import { ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { annulus, disc, pipe, sideField, sidePlate, turned } from "./deSteam01Parts.ts";
import { BOILER } from "./jnrC57.ts";
import { C57_RB, GAP } from "./jnrC57Parts.ts";
import { endRail } from "./jnrD51Parts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { closedRail, dtPalette, pilot } from "./traDt650Parts.ts";

const mat = (color: string, roughness: number): MaterialSpec => ({ color, roughness });
const metal = (color: string, roughness: number, metallic: number): MaterialSpec => ({ color, roughness, metallic });

/**
 * CT273 as it runs, sampled from its photographs: one neutral black in steps - frame and pits, smokebox and door,
 * the clad boiler and cab, the deflectors, then the pipes and fittings that catch the light - with a weathered
 * off-white edge, brick-red flutes and the deeper red of the plates.
 */
export const ctPalette = (): Record<string, MaterialSpec> => ({
  ...dtPalette(),
  black: mat("#1d1d1d", 0.6), frame: mat("#1b1b1b", 0.6), beam: mat("#2e2e2e", 0.5), smokebox: mat("#282828", 0.52), door: mat("#2e2e2e", 0.42), roof: mat("#303030", 0.55),
  paint: mat("#3a3a3a", 0.42), sheet: mat("#434343", 0.45), brass: mat("#373737", 0.5), fitting: mat("#454545", 0.5), pipe: mat("#4e4e4e", 0.48), seam: mat("#565656", 0.5), edge: mat("#626262", 0.5),
  handrail: mat("#4e4e4e", 0.45), plateTread: mat("#454545", 0.6), rail: metal("#777777", 0.45, 0.3), rim: mat("#5c5c5c", 0.45), knuckle: mat("#424242", 0.6),
  tyre: mat("#454442", 0.55), hub: mat("#3a3a39", 0.55), wheel: mat("#2e2e2d", 0.55), rod: metal("#4d4b47", 0.45, 0.35), flute: mat("#82372e", 0.55), hoseRed: mat("#a92f29", 0.5),
  steel: metal("#504e4a", 0.45, 0.35), copper: metal("#6f4a3a", 0.5, 0.35), valve: metal("#8f6f40", 0.45, 0.4), bronze: metal("#6a573a", 0.5, 0.35), tread: metal("#494744", 0.5, 0.35),
  plate: mat("#a32a24", 0.5), plateText: mat("#e6d8b6", 0.5), lining: mat("#c3c2bc", 0.65), rust: mat("#231f1d", 0.85),
});

/** The plates: 0.63 x 0.23 m, the letters and figures evenly set in a raised cream frame. */
const PLATE = { half: 0.317, tall: 0.115, h: 0.142, w: 0.08, gap: 0.031 };
function plateOn(t: Steam, at: (u: number, v: number, d: number) => Vec3, n: Vec3): void {
  const back: Vec3 = [-n[0] * 0.012, -n[1] * 0.012, -n[2] * 0.012];
  const { half, tall, h, w, gap } = PLATE;
  const field = (mt: string, a: number, b: number, d: number): void => t.m.slab(mt, [at(-a, -b, d), at(a, -b, d), at(a, b, d), at(-a, b, d)], back);
  t.m.scope("number plate", () => {
    field("plateText", half, tall, 0.012);
    field("plate", half - 0.013, tall - 0.013, 0.018);
    t.m.facets("plateText", strokeText("CT273", -strokeWidth("CT273", w, gap) / 2, -h / 2, h, w, gap, false, h * 0.16).map(([a, b]): Vec3 => at(a, b, 0.022)), n);
  });
}
/** The plate on an end, its back at x, looking along e. */
export const endPlate = (t: Steam, e: number, x: number, y: number): void => plateOn(t, (u, v, d) => [t.X(x) + e * d, y + v, -e * u], [e, 0, 0]);
/** The plate on side s at |z| = z. */
export const flankPlate = (t: Steam, s: number, x: number, y: number, z: number): void => plateOn(t, (u, v, d) => [t.X(x) + s * u, y + v, s * (z + d)], [0, 0, s]);

/** The point `r` off the boiler's axis at `a` degrees as the driver ahead sees it: 0 at their right (the engine's left), 90 at the top. */
const face = (x: number, a: number, r: number): [number, number, number] => [x, BOILER.y + r * Math.sin((a * Math.PI) / 180), -r * Math.cos((a * Math.PI) / 180)];

/** The door: broad and nearly flat, six short clamps at uneven places, two short straps on the engine's left, a grip on its right. */
export function smokeboxFront(t: Steam): void {
  const m = t.m;
  const { x0, y, r } = BOILER;
  m.scope("smokebox door", () => {
    turned(t, "smokebox", [[x0 + 0.05, r + 0.004], [x0, r - 0.03], [x0, 0.71]], 0, y, 28, [false, false]);
    annulus(t, "dark", x0 - 0.002, 0, y, 0.722, 0.692, 28, 1);
    turned(t, "door", [[x0 - 0.004, 0.7], [x0 - 0.04, 0.685], [x0 - 0.075, 0.52], [x0 - 0.09, 0.2]], 0, y, 28, [false, true]);
  });
  m.scope("door clamps", () => {
    for (const a of [53, 105, 152, 220, 270, 317]) {
      const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
      const o = (q: number, w: number): Vec3 => [t.X(x0 - 0.072), y + q * s + w * c, -(q * c - w * s)];
      m.slab("seam", [o(0.64, -0.032), o(0.765, -0.032), o(0.765, 0.032), o(0.64, 0.032)], [-0.075, 0, 0]);
    }
  });
  m.scope("door hinges", () => {
    for (const dy of [-0.27, 0.27]) {
      t.cylY("fitting", x0 - 0.06, -0.64, y + dy - 0.07, y + dy + 0.07, 0.034, 5);
      m.slab("seam", ([[-0.64, x0 - 0.085], [-0.31, x0 - 0.112], [-0.31, x0 - 0.075], [-0.64, x0 - 0.03]] as const).map(([z, x]): Vec3 => [t.X(x), y + dy + 0.03, z]), [0, -0.06, 0]);
    }
    closedRail(t, "fitting", [[x0 - 0.05, y - 0.2, 0.46], [x0 - 0.13, y - 0.2, 0.46], [x0 - 0.13, y + 0.2, 0.46], [x0 - 0.05, y + 0.2, 0.46]], 0.014, 5);
  });
  m.scope("door handwheel", () => {
    const f = x0 - 0.17;
    t.cylX("fitting", x0 - 0.08, f - 0.02, 0, y, 0.034, 8);
    m.tube("edge", "x", 0, y, 0.115, 0.088, t.X(f), t.X(f) + 0.024, 9);
    for (const a of [0, 90]) { const [c, s] = [Math.cos((a * Math.PI) / 180) * 0.1, Math.sin((a * Math.PI) / 180) * 0.1]; m.rod("edge", [t.X(f - 0.012), y - s, -c], [t.X(f - 0.012), y + s, c], 0.014, 4); }
    // the two handles hanging under it
    m.rod("edge", [t.X(f - 0.035), y + 0.02, 0.045], [t.X(f - 0.035), y - 0.3, 0.06], 0.014, 5);
    m.rod("edge", [t.X(f - 0.05), y + 0.02, -0.01], [t.X(f - 0.05), y - 0.24, -0.03], 0.014, 5);
  });
  endPlate(t, 1, x0 - 0.085, 2.805);
  m.scope("door rail", () => {
    // the handrail from low on the engine's right up to the top, and the lamp's cable down the other side to its plug
    const a = [199, 184, 169, 154, 139, 124, 110];
    pipe(t, "edge", a.map((q) => face(x0 - 0.06, q, 0.79)), 0.019, 5);
    for (const q of [199, 154, 110]) pipe(t, "seam", [face(x0 - 0.08, q, 0.79), face(x0 + 0.05, q, 0.785)], 0.027, 5);
    pipe(t, "pipe", [78, 62, 46, 30, 14, -2, -16].map((q) => face(x0 - 0.02, q, 0.785)), 0.0185, 4);
    pipe(t, "fitting", [face(x0 - 0.02, -14, 0.785), face(x0 - 0.05, -22, 0.8), face(x0 - 0.05, -26, 0.74)], 0.03, 5);
  });
}

/** The small headlamp close ahead of the chimney: a little glass deep in a black case under a long hood. */
export function hoodedLamp(t: Steam): void {
  t.m.scope("headlight", () => {
    const [x, y, r] = [1.16, 3.415, 0.14];
    turned(t, "black", [[x, r], [x + 0.2, r], [x + 0.27, r * 0.7]], 0, y, 12, [false, true]);
    annulus(t, "black", x, 0, y, r, 0.088, 12, 1);
    disc(t, "lampHead", x, 0, y, 0.088, 12, 1);
    const arc = [0, 30, 60, 90, 120, 150, 180].map((a): Pt => [0.158 * Math.cos((a * Math.PI) / 180), y + 0.17 * Math.sin((a * Math.PI) / 180)]);
    const reach = [1.12, 1.05, 1.02, 1.01, 1.02, 1.05, 1.12];
    for (let i = 0; i + 1 < arc.length; i++) {
      const [a, b] = [arc[i]!, arc[i + 1]!];
      t.m.slab("black", [[t.X(1.3), a[1], a[0]], [t.X(reach[i]!), a[1], a[0]], [t.X(reach[i + 1]!), b[1], b[0]], [t.X(1.3), b[1], b[0]]], [0, -0.014, 0]);
    }
    t.box("fitting", 1.12, 1.55, 3.235, 3.262, -0.16, 0.16);
    t.box("fitting", 1.2, 1.4, 3.262, 3.32, -0.07, 0.07);
  });
}

/** Where the engine's board bends up from the deck and levels out, its half width with the white edge. */
export const CT_DECK = 1.165, CT_HALF = 1.325;
export const CT_GAP = [GAP[0] + 0.05, 8.35] as const;
export const CT_BOARD: Pt[] = [[0.29, CT_DECK], [0.87, CT_DECK], [1.61, C57_RB], [CT_GAP[0], C57_RB]];

/** The white edge: 64 mm deep on the level, narrower square across on the slope. */
const EDGE = 0.06, SLANT = 0.082;
/** The board and its white edges: the front length over the apron, the short one to the cab. */
export function runningBoard(t: Steam, cab: number): void {
  const rear: Pt[] = [[CT_GAP[1], C57_RB], [cab - 0.004, C57_RB]];
  t.m.scope("running board", () => {
    t.runningBoard(CT_BOARD, CT_HALF - 0.012, "plateTread", 0);
    t.runningBoard(rear, CT_HALF - 0.012, "plateTread", 0);
    for (const s of [-1, 1]) {
      const edge = (p: Pt, q: Pt, a = 0, b = 0) => sidePlate(t, "lining", s, [[p[0] + a, p[1] - EDGE], [q[0] + b, q[1] - EDGE], [q[0], q[1] + 0.004], [p[0], p[1] + 0.004]], CT_HALF - 0.03, CT_HALF);
      const [, b, c, e] = CT_BOARD as [Pt, Pt, Pt, Pt];
      const shift = ((SLANT - EDGE) * (c[0] - b[0])) / (c[1] - b[1]);
      edge([0.31, CT_DECK], b, 0, shift);
      edge(b, c, shift, shift);
      edge(c, e, shift, 0);
      edge(rear[0]!, rear[1]!);
      // the round lid on the board beside the smokebox, the two pockets to climb the apron by
      t.cylY("fitting", 1.78, s * 1.06, C57_RB, C57_RB + 0.09, 0.13, 10);
      for (const [x, y, z] of [[1.06, 1.47, 0.96], [1.3, 1.75, 1.08]] as const) {
        t.sideBox("fitting", s, x - 0.16, x + 0.06, y, y + 0.018, z - 0.12, z + 0.12);
        sidePlate(t, "fitting", s, [[x - 0.13, y], [x + 0.04, y], [x - 0.04, y - 0.13], [x - 0.11, y - 0.13]], z - 0.09, z + 0.09);
      }
    }
  });
}

/** The deflectors: plain black sheets just inside the board's edge, the top 0.15 m folded inward, a hole in each upper corner. */
export function deflectors(t: Steam): void {
  const m = t.m;
  const [a, b] = [1.285, 1.303];
  const F = 0.56, R = 2.52, BEND = 2.975, T = 3.12, IN = 0.05;
  const foot = CT_DECK + 0.006, rb = C57_RB + 0.006;
  // the fold leans in by IN over its height
  const z = (y: number) => b - (Math.max(0, y - BEND) / (T - BEND)) * IN;
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      const P = (o: readonly Pt[], mt = "sheet") => m.slab(mt, o.map(([x, y]): Vec3 => [t.X(x), y, s * z(y)]), [0, 0, -s * (b - a)]);
      P([[F, foot], [0.87, foot], [1.61, rb], [1.61, BEND], [F, BEND]]);
      P([[1.61, rb], [R, rb], [R, BEND], [1.61, BEND]]);
      P([[F, BEND], [R, BEND], [R - 0.05, 3.06], [R - 0.17, T], [F + 0.06, T], [F, 3.07]]);
      // the bare metal of the worn rim
      const rim: Pt[] = [[F, foot], [F, 3.07], [F + 0.06, T], [R - 0.17, T], [R - 0.05, 3.06], [R, BEND], [R, rb]];
      for (let i = 0; i + 1 < rim.length; i++) { const [p, q] = [rim[i]!, rim[i + 1]!]; m.rod("rim", [t.X(p[0]), p[1], s * (z(p[1]) - 0.009)], [t.X(q[0]), q[1], s * (z(q[1]) - 0.009)], 0.0135, 3); }
      for (const x of [F + 0.1, R - 0.17]) { const y = 3.05; for (const [d, e] of [[0.006, s], [-0.024, -s]] as const) sideField(t, "dark", e, ngon(6, 0.022, 0, x, y) as Pt[], (z(y) + d) * s * e); }
      // stiffeners inside, the yellow label near the front edge, the seam
      for (const y of [2.02, 2.56]) t.sideBox("black", s, y < 2.1 ? 1.62 : F + 0.05, R - 0.06, y, y + 0.03, a - 0.035, a - 0.002);
      for (const [x, y] of [[0.98, 1.4], [1.66, 2.1]] as const) t.sideBox("black", s, x, x + 0.035, y, BEND - 0.02, a - 0.035, a - 0.002);
      sideField(t, "warning", -s, [[0.98, 2.66], [1.08, 2.66], [1.08, 2.85], [0.98, 2.85]], -(a - 0.006));
      // the thin stays across to the smokebox
      for (const [x, y, q, h] of [[0.66, 3.05, 1.5, 0.42], [1.7, 2.95, 1.75, 0.68]] as const) pipe(t, "fitting", [[x, y, s * (z(y) - 0.02)], [q, BOILER.y + Math.sqrt(0.64 - h * h) + 0.01, s * h]], 0.0185, 5);
      // the shunter's post with its ball at the deck's corner
      pipe(t, "handrail", [[0.47, CT_DECK, s * 1.27], [0.47, 2.18, s * 1.27]], 0.021, 6);
      t.cylY("handrail", 0.47, s * 1.27, 2.17, 2.225, 0.034, 7);
    }
  });
}

/** The feedwater heater across the deck: a plain black drum, domed on the engine's left and studded on its right, under a lip. */
export function heater(t: Steam): void {
  const m = t.m;
  const [x, y, r] = [0.72, 1.425, 0.245];
  m.scope("feedwater heater", () => {
    const ring = (q: number) => ngon(16, q, 0, t.X(x), y);
    const st: Pt[] = [[-0.86, 0.1], [-0.82, 0.19], [-0.73, r], [0.78, r], [0.83, r - 0.04]];
    for (let i = 0; i + 1 < st.length; i++) m.sweep("paint", "z", ring(st[i]![1]), st[i]![0], ring(st[i + 1]![1]), st[i + 1]![0], i === 0 || i + 2 === st.length);
    for (const z of [-0.3, 0.31]) m.sweep("seam", "z", ring(r + 0.006), z - 0.02, ring(r + 0.006), z + 0.02, false);
    for (let i = 0; i < 9; i++) {
      const [q, a] = i ? [0.14, ((i - 1) * Math.PI) / 4] : [0, 0];
      const o = ngon(5, 0.022, 0, t.X(x) + q * Math.cos(a), y + q * Math.sin(a));
      m.facets("edge", o.slice(1, -1).flatMap((p, k): Vec3[] => [o[0]!, p, o[k + 2]!].map(([u, v]): Vec3 => [u, v, 0.836])), [0, 0, 1]);
    }
    for (const z of [-0.45, 0.45]) t.box("black", x - 0.13, x + 0.13, CT_DECK - 0.01, y - 0.17, z - 0.05, z + 0.05);
    // the lip over it and its box under the smokebox
    t.box("fitting", 0.6, 1.16, y + r + 0.012, y + r + 0.034, -0.82, 0.82);
    t.box("black", 1.02, 1.5, CT_DECK + 0.03, y + r + 0.012, -0.8, 0.8);
  });
}

/** The beam dipping to the coupler, its rail and the barred pilot as on DT668, all black. */
export function frontBeam(t: Steam): void {
  pilot(t, {
    beam: [[-1.328, 1.14], [-1.328, 0.92], [-1.1, 0.85], [-0.86, 0.72], [-0.6, 0.67], [0.6, 0.67], [0.86, 0.72], [1.1, 0.85], [1.328, 0.92], [1.328, 1.14]],
    tread: 1.15, half: 1.31, mid: 0.56, bar: 0.026, hose: 0.2,
    rail: (u) => endRail(u, 0.19, 1.42, 1.25, 1.05),
  });
}
