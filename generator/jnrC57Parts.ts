// The running gear of the JNR C57 (jnrC57.ts): the measures its body shares, the tall clad cylinder
// blocks, the motion on the D51's cast rods (jnrD51Parts.ts), the leading truck and the paints of
// its two engines. See docs/models/jnr-locos.md, "The C57".
//
// Lengths are metres along the engine from its front coupler face, y up from the rail top, z across
// (+z the right side), read off C57 180 through a solved camera (assets/jnr-c57/SOURCES.md).

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { sidePlate } from "./deSteam01Parts.ts";
import { castRods, d51Palette, shifted, trailing } from "./jnrD51Parts.ts";
import type { RunningGearSpec, SteamEngine } from "./steamGear.ts";
import type { Pt, Steam } from "./steamParts.ts";

export type C57Variant = "c180" | "c1";
export const C57_NUMBERS: Record<C57Variant, string> = { c180: "C57 180", c1: "C57 1" };

/** Both run today and are kept in black with dark oiled rods and brass; C57 1 wears red plates, C57 180 black ones and copper pipes. */
export const c57Palette = (v: C57Variant): Record<string, MaterialSpec> => {
  const own: Record<string, MaterialSpec> = { ...d51Palette("standard"), rail: { color: "#6f7276", roughness: 0.45, metallic: 0.35 }, post: { color: "#d9d8d2", roughness: 0.5 }, brass: { color: "#b8914a", roughness: 0.35, metallic: 0.5 }, copper: { color: "#85553f", roughness: 0.5, metallic: 0.35 }, rust: { color: "#3f2621", roughness: 0.85 }, markerLens: { color: "#e9e6d6", roughness: 0.3, lamp: { role: "tail", lit: "#ff3a2a" } } };
  if (v === "c180") own.plate = { color: "#17181a", roughness: 0.5 };
  return own;
};

// --- the measures the body shares ---

/** To the drawbar; with the 12-17 tender the published 20.28 m. */
export const C57_ENGINE = 13.1;
export const C57_LENGTH = 20.28;
const XC = C57_ENGINE / 2;
export const C57_LEAD = [1.13, 3.18];
/** The three 1,750 mm drivers. */
export const C57_DRIVERS = [4.82, 6.72, 8.62];
export const C57_TRAIL = 11.03;
/** The front deck's and the running board's levels, the board's half width. */
export const DECK = 1.17, C57_RB = 2.07, C57_HALF = 1.4;
/** The board breaks off for the pump standing up through it. */
export const GAP = [7.4, 8.2] as const;
/** The board's front: the deck, the slope, the level board. */
export const C57_BOARD: Pt[] = [[0.31, DECK], [1.03, DECK], [1.61, C57_RB], [GAP[0], C57_RB]];

const CYL = { x0: 1.68, x1: 2.6, y: 0.9, r: 0.34 };
const CYL_Z = 1.1;
const CHEST_Y = 1.45;
const LINK = { x: 4.5, y: 1.56, foot: 0.45 };
export const C57_GEAR_ENGINE: SteamEngine = {
  coupled: [2, 3, 4], main: 3, cylinder: CYL, crank: 0.3, phase: 3.05, valveGear: true, gap: 0.67,
  trunnion: LINK, valve: { x: 3.12, y: CHEST_Y },
};

/** The box drivers' eight long openings in a cast disc. */
const OVALS = { r0: 0.34, r1: 0.86, width: 0.68 };
export const C57_WHEELS: RunningGearSpec["wheels"] = [
  ...C57_LEAD.map((x) => ({ x, d: 0.86, spokes: 0 })),
  ...C57_DRIVERS.map((x) => ({ x, d: 1.75, spokes: 8, box: true, ovals: OVALS, sides: 32 })),
  { x: C57_TRAIL, d: 0.86, spokes: 8 },
];

const X = (x: number): number => XC - x;

/** The clad block, covers and pistons of side s, the crosshead's bar, the link's bracket and the brakes. */
function dressing(m: MeshBuilder, s: number, wide: number): void {
  const box = (mt: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void =>
    m.slab(mt, [[X(x0), y0, s * z1], [X(x1), y0, s * z1], [X(x1), y1, s * z1], [X(x0), y1, s * z1]], [0, 0, -s * (z1 - z0)]);
  const plate = (mt: string, o: readonly Pt[], z0: number, z1: number): void => m.slab(mt, o.map(([x, y]): Vec3 => [X(x), y, s * z1]), [0, 0, -s * (z1 - z0)]);
  const round = (mt: string, st: readonly Pt[], y: number, n: number): void => {
    for (let i = 0; i + 1 < st.length; i++) m.sweep(mt, "x", ngon(n, st[i]![1], Math.PI / n, s * CYL_Z, y), X(st[i]![0]), ngon(n, st[i + 1]![1], Math.PI / n, s * CYL_Z, y), X(st[i + 1]![0]), i === 0 || i + 2 === st.length);
  };
  // the block: flat outside from the board down, tucked in round the cylinder's belly
  const half: Pt[] = [[0.7, C57_RB - 0.07], [wide, C57_RB - 0.07], [wide, 0.82], [Math.min(1.35, wide - 0.045), 0.62], [1.22, 0.51], [1.05, 0.47], [0.85, 0.51], [0.7, 0.63]];
  const sec: Ring = half.map(([z, y]) => [s * z, y]);
  m.sweep("sheet", "x", sec, X(1.7), sec, X(CYL.x1 - 0.02));
  // the sheet carried forward under the board's slope, its foot cut back
  plate("sheet", [[1.64, C57_RB - 0.075], [1.43, 1.72], [1.36, 1.3], [1.45, 0.95], [1.7, 0.82], [1.7, C57_RB - 0.075]], wide - 0.03, wide);
  for (const x of [1.72, 2.54]) box("seam", x, x + 0.014, 0.86, C57_RB - 0.09, wide - 0.01, wide + 0.005);
  box("seam", 1.74, 2.53, 1.78, 1.792, wide - 0.01, wide + 0.005);
  // the valve chest's brass hand wheel and the two caps beside it
  const wheel = (r: number, k: number): Vec3 => { const a = (k * Math.PI) / 6; return [X(2.12) + r * Math.cos(a), CHEST_Y + r * Math.sin(a), s * (wide + 0.05)]; };
  m.tube("brass", "z", X(2.12), CHEST_Y, 0.135, 0.105, s * (wide - 0.01), s * (wide + 0.06), 12);
  for (let k = 0; k < 6; k++) m.rod("brass", wheel(0, 2 * k), wheel(0.11, 2 * k), 0.014, 4, false);
  plate("dark", ngon(10, 0.106, 0, 2.12, CHEST_Y) as Pt[], wide - 0.01, wide + 0.006);
  for (const x of [1.8, 2.44]) plate("brass", ngon(8, 0.065, Math.PI / 8, x, CHEST_Y) as Pt[], wide - 0.01, wide + 0.045);
  // the front covers with the tail rod's tube, the covers behind
  round("black", [[1.71, 0.37], [1.6, 0.37], [1.53, 0.32], [1.5, 0.18]], CYL.y, 14);
  round("fitting", [[1.52, 0.1], [1.3, 0.1], [1.27, 0.07]], CYL.y, 8);
  round("black", [[1.71, 0.22], [1.6, 0.22], [1.57, 0.17]], CHEST_Y, 10);
  round("black", [[2.57, 0.33], [2.65, 0.33], [2.69, 0.16], [2.78, 0.1]], CYL.y, 10);
  round("black", [[2.57, 0.2], [2.7, 0.2], [2.73, 0.1], [2.86, 0.08]], CHEST_Y, 8);
  box("steel", 2.75, 3.34, CHEST_Y + 0.075, CHEST_Y + 0.12, 1.02, 1.15);
  // the crosshead's one bar over the piston rod
  box("rod", 2.64, 4.2, 1.12, 1.24, 1.04, 1.12);
  plate("flute", [[2.75, 1.145], [4.1, 1.145], [4.1, 1.215], [2.75, 1.215]], 1.1, 1.124);
  box("black", 4.17, 4.27, 1.09, 1.8, 0.92, 1.1);
  // the link's bracket: a cast frame with windows, its front leg curling down ahead of the link
  const [za, zb] = [1.2, 1.235];
  plate("fitting", [[4.14, 1.17], [4.25, 1.17], [4.25, 1.4], [4.14, 1.46]], za, zb);
  plate("fitting", [[4.14, 1.46], [4.25, 1.4], [4.33, 1.49], [4.33, 1.74], [4.23, 1.69], [4.15, 1.6]], za, zb);
  plate("fitting", [[4.33, 1.65], [5.62, 1.65], [5.62, 1.74], [4.33, 1.74]], za, zb);
  plate("fitting", [[4.33, 1.38], [5.62, 1.38], [5.62, 1.46], [4.33, 1.48]], za, zb);
  for (const [a, b] of [[4.42, 4.6], [5.06, 5.14], [5.54, 5.62]] as const) box("fitting", a, b, 1.45, 1.66, za, zb);
  for (const y of [1.38, 1.74]) box("seam", 4.35, 5.62, y - 0.008, y + 0.008, za - 0.02, zb + 0.008);
  plate("brass", ngon(8, 0.045, 0, LINK.x + 0.02, LINK.y) as Pt[], zb - 0.01, zb + 0.02);
  for (const x of [4.72, 5.48]) box("black", x, x + 0.1, 1.6, C57_RB - 0.06, 0.95, zb - 0.01);
  // the brakes: hanger and shoe ahead of every driver, the pull rod low between them
  for (const x of C57_DRIVERS) {
    const h = x - 0.97;
    box("fitting", h - 0.03, h + 0.03, 0.3, 1.15, 0.7, 0.77);
    box("black", h - 0.012, h + 0.085, 0.55, 0.95, 0.69, 0.81);
  }
  m.rod("fitting", [X(3.75), 0.3, s * 0.66], [X(9.4), 0.3, s * 0.66], 0.025, 4, false);
}

/** The running gear; `wide` is the half width of the clad cylinder blocks, which follow the board (the TRA CT270's is narrower). */
export const c57Gear = (wide: number = C57_HALF): RunningGearSpec => ({
  wheels: C57_WHEELS, engines: [C57_GEAR_ENGINE], cylinderZ: CYL_Z, reference: 3, wheelMaterial: "wheel",
  outerFacesOnly: true, treadMat: "tread", hubCap: "hub", hubCapShare: 1.2, ownCylinders: true, ownSlideBars: true,
  cylinderDressing: (m, s) => dressing(m, s, wide), rodShape: castRods(1),
});

/** The leading truck: inside plate frames between its two wheelsets, the rail guards hung ahead (none behind a pilot: `guards` false). */
function leading(t: Steam, guards: boolean): void {
  const [a, b] = [C57_LEAD[0]!, C57_LEAD[1]!];
  t.box("frame", 0.62, 3.6, 0.4, 0.62, -0.5, 0.5);
  t.box("frame", (a + b) / 2 - 0.25, (a + b) / 2 + 0.25, 0.62, 1.0, -0.45, 0.45);
  for (const s of [-1, 1]) {
    sidePlate(t, "fitting", s, [[a + 0.5, 0.36], [b - 0.5, 0.36], [b - 0.62, 0.26], [a + 0.62, 0.26]], 0.5, 0.58);
    if (!guards) continue;
    sidePlate(t, "fitting", s, [[0.5, 0.9], [0.58, 0.9], [0.57, 0.2], [0.51, 0.2]], 0.66, 0.74);
    t.sideBox("fitting", s, 0.47, 0.6, 0.1, 0.21, 0.63, 0.79);
  }
}

export function c57Truck(t: Steam, b: { x0: number }, guards = true): void {
  if (b.x0 < 5) leading(t, guards);
  else trailing(shifted(t, C57_TRAIL - 10.07));
}
