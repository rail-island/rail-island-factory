// The running gear of the JNR D51 (jnrD51.ts) on the steam kit's turning units, with the
// paints of its two engines: the tall cylinder casings with their covers, the single-bar
// crosshead, the link in its cast bracket, the fluted rods, the pony truck and the
// outside-framed trailing truck. See docs/models/jnr-locos.md, "The D51".
//
// Lengths are metres along the engine from its front coupler face, y up from the rail top,
// z across (+z the right side).

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { disc, pipe, sideField, sidePlate, turned, tyreBack } from "./deSteam01Parts.ts";
import { bar, type RodName, type RunningGearSpec, type SteamEngine } from "./steamGear.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

export type D51Variant = "standard" | "namekuji";
/** The plates as they read: D51 200's figures evenly spaced, D51 51's with a gap. */
export const NUMBERS: Record<D51Variant, string> = { standard: "D51200", namekuji: "D51 51" };

const mat = (color: string, roughness: number): MaterialSpec => ({ color, roughness });
const metal = (color: string, roughness: number, metallic: number): MaterialSpec => ({ color, roughness, metallic });

/**
 * D51 200 in service black: dark tyres and oiled rods, brass bands, a white running board.
 * D51 51 as it stands in its park: white tyres, white rods with red flutes, white pipes.
 */
export const d51Palette = (v: D51Variant): Record<string, MaterialSpec> => {
  const shown = v === "namekuji";
  return {
    paint: mat("#232427", 0.38), sheet: mat("#2a2b2e", 0.5), black: mat("#1c1d1f", 0.65), dark: mat("#0c0d0e", 0.95),
    smokebox: mat("#26272a", 0.6), door: mat("#2d2e32", 0.4), roof: mat("#292a2d", 0.6), seam: mat("#3e4046", 0.5), edge: mat("#50535a", 0.5), tread: metal("#55524f", 0.5, 0.35),
    plateTread: mat("#34363a", 0.75), frame: mat("#1a1b1d", 0.75), beam: mat("#232427", 0.55), fitting: mat("#303236", 0.6), pipe: mat("#3b3d41", 0.55),
    wheel: mat("#2f3033", 0.55), coal: mat("#0a0b0c", 0.95), tyre: shown ? mat("#d6d4cc", 0.55) : mat("#3f3e3d", 0.5),
    hub: shown ? mat("#c3c3bd", 0.55) : metal("#5b564d", 0.55, 0.25), rod: shown ? mat("#d2d1cb", 0.5) : metal("#6d675b", 0.45, 0.35), flute: shown ? mat("#a8262a", 0.5) : metal("#403c36", 0.55, 0.3),
    steel: shown ? mat("#bdbdb8", 0.5) : metal("#69655c", 0.45, 0.35), rail: shown ? mat("#d9d8d2", 0.5) : metal("#8c8f93", 0.45, 0.35), lining: mat("#e6e4dc", 0.55),
    bright: shown ? mat("#e0dfd8", 0.5) : mat("#3b3d41", 0.55), conduit: shown ? metal("#9c8256", 0.5, 0.3) : metal("#6f706f", 0.5, 0.3),
    brass: metal("#a08047", 0.4, 0.45), band: metal("#7a653c", 0.45, 0.4), plate: mat("#b0252a", 0.5), plateText: metal("#ddd3b4", 0.4, 0.2),
    wood: mat(shown ? "#8a3524" : "#a9592b", 0.6), rust: mat(shown ? "#613428" : "#35241f", 0.85), marker: mat("#8f1c1c", 0.3), lens: mat("#e9e6d6", 0.3), knuckle: mat("#45474c", 0.65), handrail: mat("#34363a", 0.6),
  };
};

// --- the measures the body shares ---

export const ENGINE = 12.4;
export const XC = ENGINE / 2;
export const LEAD = 0.87, TRAIL = 10.07;
/** The four 1,400 mm drivers at the published 1,550 mm. */
export const DRIVERS = [3.22, 4.77, 6.32, 7.87];
/** The running board's level. */
export const RB = 1.95;
/** The board's half width: the casing, the deflector and the white edge lie one over another here. */
export const HALF = 1.4;

/** The cylinder lies level with the axles; the crosshead hangs well behind it. */
const CYL = { x0: 1.36, x1: 2.31, y: 0.71, r: 0.37 };
const CYL_Z = 1.1;
const CHEST_Y = 1.3;
const LINK = { x: 4.4, y: 1.37, foot: 0.43 };
export const D51_ENGINE: SteamEngine = {
  coupled: [1, 2, 3, 4], main: 3, cylinder: CYL, crank: 0.33, phase: 3.05, valveGear: true, gap: 0.56,
  trunnion: LINK, valve: { x: 2.8, y: CHEST_Y },
};

/** The box drivers: eight openings in a cast disc. */
const OVALS = { r0: 0.33, r1: 0.86, width: 0.7 };
export const D51_WHEELS: RunningGearSpec["wheels"] = [
  { x: LEAD, d: 0.86, spokes: 8 },
  ...DRIVERS.map((x) => ({ x, d: 1.4, spokes: 8, box: true, ovals: OVALS })),
  { x: TRAIL, d: 0.86, spokes: 8 },
];

const X = (x: number): number => XC - x;

/** The casing, covers and pistons of side s, the crosshead's bar, the link's bracket and the brakes. */
function dressing(m: MeshBuilder, s: number): void {
  const box = (mt: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void =>
    m.slab(mt, [[X(x0), y0, s * z1], [X(x1), y0, s * z1], [X(x1), y1, s * z1], [X(x0), y1, s * z1]], [0, 0, -s * (z1 - z0)]);
  const plate = (mt: string, o: readonly Pt[], z0: number, z1: number): void => m.slab(mt, o.map(([x, y]): Vec3 => [X(x), y, s * z1]), [0, 0, -s * (z1 - z0)]);
  const round = (mt: string, st: readonly Pt[], y: number, n: number, z = CYL_Z): void => {
    for (let i = 0; i + 1 < st.length; i++) m.sweep(mt, "x", ngon(n, st[i]![1], Math.PI / n, s * z, y), X(st[i]![0]), ngon(n, st[i + 1]![1], Math.PI / n, s * z, y), X(st[i + 1]![0]), i === 0 || i + 2 === st.length);
  };
  // the casing: flat outside from the board down, tucked in round the cylinder's belly
  const half: Pt[] = [[0.7, RB - 0.07], [HALF, RB - 0.07], [HALF, 0.62], [1.35, 0.44], [1.22, 0.33], [1.05, 0.29], [0.85, 0.33], [0.7, 0.45]];
  const sec: Ring = half.map(([z, y]) => [s * z, y]);
  m.sweep("sheet", "x", sec, X(1.4), sec, X(CYL.x1 - 0.02));
  // its riveted seams and the inspection cover's line
  for (const x of [1.42, 2.26]) box("seam", x, x + 0.014, 0.66, RB - 0.09, HALF - 0.01, HALF + 0.005);
  box("seam", 1.44, 2.25, 1.6, 1.612, HALF - 0.01, HALF + 0.005);
  // the brass wheel over the valve, the two caps beside it
  const wheel = (r: number, k: number): Vec3 => { const a = (k * Math.PI) / 6; return [X(1.86) + r * Math.cos(a), 1.24 + r * Math.sin(a), s * (HALF + 0.03)]; };
  m.tube("brass", "z", X(1.86), 1.24, 0.115, 0.085, s * (HALF - 0.01), s * (HALF + 0.03), 12);
  for (let k = 0; k < 6; k++) m.rod("brass", wheel(0, 2 * k), wheel(0.09, 2 * k), 0.013, 4, false);
  plate("dark", ngon(10, 0.086, 0, 1.86, 1.24) as Pt[], HALF - 0.01, HALF + 0.006);
  for (const x of [1.5, 2.2]) plate("brass", [[x, 1.17], [x + 0.045, 1.21], [x + 0.045, 1.27], [x, 1.31], [x - 0.045, 1.27], [x - 0.045, 1.21]], HALF - 0.01, HALF + 0.035);
  // the front covers: the broad cylinder's with the tail rod's gland and tube, the valve's over it
  round("black", [[1.41, 0.4], [1.33, 0.4], [1.25, 0.35], [1.22, 0.2]], CYL.y, 14);
  round("fitting", [[1.24, 0.17], [1.08, 0.17], [1.06, 0.12]], CYL.y, 8);
  round("fitting", [[1.08, 0.065], [0.62, 0.065]], CYL.y, 8);
  round("black", [[1.41, 0.22], [1.2, 0.22], [1.17, 0.18]], CHEST_Y, 10);
  round("fitting", [[1.18, 0.05], [0.98, 0.05]], CHEST_Y, 6);
  // the covers behind
  round("black", [[2.28, 0.33], [2.36, 0.33], [2.4, 0.16], [2.5, 0.1]], CYL.y, 10);
  round("black", [[2.28, 0.19], [2.42, 0.19], [2.45, 0.1], [2.58, 0.08]], CHEST_Y, 8);
  // the valve spindle's guide
  box("steel", 2.46, 3.02, CHEST_Y + 0.075, CHEST_Y + 0.12, 1.02, 1.15);
  // the crosshead's one bar over the piston rod, its web painted like the rods' flutes
  box("rod", 2.36, 3.95, 0.93, 1.05, 1.04, 1.12);
  plate("flute", [[2.45, 0.955], [3.85, 0.955], [3.85, 1.025], [2.45, 1.025]], 1.1, 1.124);
  box("black", 3.92, 4.02, 0.9, 1.6, 0.62, 1.1);
  // the link's bracket: a cast frame with rounded windows, its front leg curling down ahead of the link
  const [za, zb] = [1.2, 1.235];
  plate("fitting", [[4.02, 0.98], [4.13, 0.98], [4.13, 1.2], [4.02, 1.26]], za, zb);
  plate("fitting", [[4.02, 1.26], [4.13, 1.2], [4.22, 1.3], [4.22, 1.55], [4.12, 1.5], [4.04, 1.4]], za, zb);
  plate("fitting", [[4.22, 1.46], [5.45, 1.46], [5.45, 1.55], [4.22, 1.55]], za, zb);
  plate("fitting", [[4.22, 1.2], [5.45, 1.2], [5.45, 1.28], [4.22, 1.3]], za, zb);
  for (const [a, b] of [[4.34, 4.56], [4.93, 5.0], [5.16, 5.24], [5.38, 5.45]] as const) box("fitting", a, b, 1.27, 1.47, za, zb);
  for (const y of [1.2, 1.55]) box("seam", 4.24, 5.45, y - 0.008, y + 0.008, za - 0.02, zb + 0.008);
  plate("brass", ngon(8, 0.045, 0, LINK.x + 0.03, LINK.y) as Pt[], zb - 0.01, zb + 0.02);
  for (const x of [4.6, 5.32]) box("black", x, x + 0.1, 1.42, RB - 0.06, 0.95, zb - 0.01);
  box("black", 5.3, 5.42, 1.2, 1.5, 0.62, za + 0.004);
  // the brakes: hanger and shoe ahead of every driver, the pull rod low between them
  for (const x of DRIVERS) {
    const h = x - 0.79;
    box("fitting", h - 0.03, h + 0.03, 0.3, 1.0, 0.7, 0.77);
    box("black", h - 0.01, h + 0.075, 0.5, 0.86, 0.69, 0.81);
  }
  m.rod("fitting", [X(2.6), 0.3, s * 0.66], [X(8.8), 0.3, s * 0.66], 0.025, 4, false);
  // the drain pipes from the cylinder forward to the pony
  m.rod("pipe", [X(1.2), 0.3, s * 1.0], [X(2.4), 0.27, s * 1.0], 0.016, 4);
}

type P2 = readonly [number, number];

/** A cast rod end about p: rounded, with a bolted face. */
function rodEnd(m: MeshBuilder, s: number, p: P2, r: number, z0: number, z1: number, n = 10, cap = true): void {
  const ring = ngon(n, r, Math.PI / n, p[0], p[1]);
  m.sweep("rod", "z", ring, s * z0, ring, s * z1);
  if (!cap) return;
  const bolt = ngon(6, r * 0.45, 0, p[0], p[1]);
  const face: Vec3[] = [];
  for (let k = 1; k + 1 < 6; k++) for (const q of [bolt[0]!, bolt[k]!, bolt[k + 1]!]) face.push([q[0], q[1], s * (z1 + 0.004)]);
  m.facets("steel", face, [0, 0, s]);
}

/** The motion: broad fluted rods between round ends, the crosshead's bolted block astride its bar, a slotted link; `main` is the driver the main rod works, counted among the coupled ones. The C57 (jnrC57.ts) shares it. */
export const castRods = (main: number): NonNullable<RunningGearSpec["rodShape"]> => (m, s, name, at, z0, z1) => rodShape(main, m, s, name, at, z0, z1);
function rodShape(main: number, m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<P2>, z0: number, z1: number): void {
  const [a, b] = [at[0]!, at[at.length - 1]!];
  const fluted = (p: P2, q: P2, wa: number, wb: number, inset: number): void => {
    bar(m, "rod", s, [p[0], p[1]], [q[0], q[1]], wa, wb, z0, z1, false, true);
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const u: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], v: P2 = [-u[1], u[0]];
    const P = (k: number, w: number): Vec3 => [p[0] + u[0] * k + v[0] * w, p[1] + u[1] * k + v[1] * w, s * (z1 + 0.004)];
    m.facets("flute", [P(inset, -wa * 0.55), P(l - inset, -wb * 0.55), P(l - inset, wb * 0.55), P(inset, -wa * 0.55), P(l - inset, wb * 0.55), P(inset, wa * 0.55)], [0, 0, s]);
  };
  const block = (mt: string, x0: number, x1: number, y0: number, y1: number, za: number, zb: number): void => m.slab(mt, [[x0, y0, s * zb], [x1, y0, s * zb], [x1, y1, s * zb], [x0, y1, s * zb]], [0, 0, -s * (zb - za)]);
  if (name === "coupling-rod") {
    for (let i = 0; i + 1 < at.length; i++) fluted(at[i]!, at[i + 1]!, 0.06, 0.06, 0.17);
    at.forEach((p, i) => rodEnd(m, s, p, i === 0 || i === at.length - 1 ? 0.135 : 0.115, z0 - 0.004, z1 + 0.006, 10, i !== main));
  } else if (name === "main-rod") {
    fluted(a, b, 0.07, 0.095, 0.2);
    rodEnd(m, s, a, 0.1, z0 - 0.002, z1 + 0.004);
    // the big end's strap and wedge
    block("rod", b[0] - 0.15, b[0] + 0.17, b[1] - 0.14, b[1] + 0.14, z0 - 0.002, z1 + 0.004);
    block("steel", b[0] + 0.05, b[0] + 0.1, b[1] - 0.17, b[1] + 0.17, z0 + 0.006, z1 - 0.004);
  } else if (name === "crosshead") {
    // the cheek plate reaching up either side of the bar, its bolts, the pin
    const P = (x: number, y: number): Vec3 => [a[0] + x, a[1] + y, s * 1.17];
    m.slab("rod", [P(-0.2, 0.2), P(0.2, 0.2), P(0.2, 0.44), P(-0.2, 0.44)], [0, 0, -s * 0.03]);
    m.slab("rod", [P(-0.14, -0.13), P(0.14, -0.13), P(0.2, 0.2), P(-0.2, 0.2)], [0, 0, -s * 0.03]);
    block("steel", a[0] - 0.2, a[0] + 0.2, a[1] + 0.36, a[1] + 0.44, 0.98, 1.139);
    block("steel", a[0] - 0.13, a[0] + 0.13, a[1] - 0.1, a[1] + 0.21, z0, 1.139);
    for (const [x, y] of [[-0.12, 0.32], [0.12, 0.32], [0, 0.08]] as const) m.rod(y > 0.2 ? "flute" : "steel", [a[0] + x, a[1] + y, s * 1.165], [a[0] + x, a[1] + y, s * 1.185], y > 0.2 ? 0.04 : 0.055, 8);
  } else if (name === "expansion-link") {
    // two curved cheeks round the die's slot, the foot running down to the eccentric's pin
    const h = a[1] - b[1];
    const q = (k: number, w: number): [number, number] => [a[0] + w + 0.05 * k * k, a[1] - k * h];
    for (const w of [-0.045, 0.045]) for (const [k0, k1] of [[-0.72, -0.1], [-0.1, 0.5]] as const) bar(m, "steel", s, q(k0, w), q(k1, w), 0.022, 0.022, z0, z1, false, true);
    bar(m, "steel", s, q(-0.78, -0.07), q(-0.78, 0.07), 0.035, 0.035, z0, z1, false, true);
    bar(m, "steel", s, q(0.5, 0.0), [b[0], b[1]], 0.06, 0.04, z0, z1, true, true);
  } else if (name === "eccentric-rod" || name === "radius-rod") {
    const w = name === "eccentric-rod" ? 0.036 : 0.045;
    bar(m, "rod", s, [a[0], a[1]], [b[0], b[1]], w, w * 0.9, z0, z1, false, true);
    for (const p of at) rodEnd(m, s, p, w * 1.7, z0 - 0.002, z1 + 0.003, 8, name === "eccentric-rod");
  } else {
    bar(m, "steel", s, [a[0], a[1]], [b[0], b[1]], 0.036, 0.03, z0, z1, true, true);
  }
}

export const d51Gear = (): RunningGearSpec => ({
  wheels: D51_WHEELS, engines: [D51_ENGINE], cylinderZ: CYL_Z, reference: 3, wheelMaterial: "wheel",
  outerFacesOnly: true, treadMat: "tread", hubCap: "hub", hubCapShare: 1.2, ownCylinders: true, ownSlideBars: true,
  cylinderDressing: (m, s) => dressing(m, s), rodShape: castRods(2),
});

// --- the trucks ---

/** The pony truck between its wheels, with the rail guards hung ahead of them (none behind a pilot: `guards` false). */
export function pony(t: Steam, guards = true): void {
  t.box("frame", 0.5, 1.5, 0.36, 0.62, -0.56, 0.56);
  for (const s of [-1, 1]) {
    wheelBack(t, s, LEAD, 0.43);
    if (!guards) continue;
    // the guard: a straight post down from the beam to its block over the rail
    sidePlate(t, "fitting", s, [[0.36, 0.9], [0.44, 0.9], [0.43, 0.2], [0.37, 0.2]], 0.66, 0.74);
    t.sideBox("fitting", s, 0.33, 0.45, 0.1, 0.21, 0.63, 0.79);
  }
}

/** A dark disc behind a spoked wheel on side s, standing in for the back the wheels leave out. */
export function wheelBack(t: Steam, s: number, x: number, r: number): void {
  const o = ngon(14, r - 0.02, Math.PI / 14, x, r - 0.01) as Pt[];
  sideField(t, "dark", -s, o, -0.69);
  tyreBack(t, s, x, r, 16);
}

/** The trailing truck: outside plates sweeping down from the frames over the axle box, the long equalising lever across. */
export function trailing(t: Steam): void {
  for (const s of [-1, 1]) {
    wheelBack(t, s, TRAIL, 0.43);
    const P = (o: readonly Pt[], z0 = 0.96, z1 = 1.02, mt = "fitting") => sidePlate(t, mt, s, o, z0, z1);
    // the plate frame: arm, arch over the box, tail
    P([[8.72, 0.42], [9.6, 0.42], [9.6, 0.74], [8.72, 0.62]]);
    P([[9.6, 0.42], [9.83, 0.42], [9.83, 0.98], [9.6, 0.92]]);
    P([[9.83, 0.72], [10.31, 0.72], [10.31, 0.98], [9.83, 0.98]]);
    P([[10.31, 0.4], [10.55, 0.4], [10.55, 0.9], [10.31, 0.98]]);
    P([[10.55, 0.4], [11.25, 0.46], [11.25, 0.68], [10.55, 0.74]]);
    // the S-shaped equaliser over it
    const lever: Pt[] = [[8.7, 0.72], [9.0, 0.76], [9.25, 0.92], [9.5, 1.12], [9.8, 1.2], [10.1, 1.16]];
    for (let i = 0; i + 1 < lever.length; i++) {
      const [p, q] = [lever[i]!, lever[i + 1]!];
      P([p, q, [q[0], q[1] + 0.13], [p[0], p[1] + 0.1]], 1.02, 1.09, "seam");
    }
    // the axle box, its cover, the spring's hanger
    t.sideBox("fitting", s, TRAIL - 0.17, TRAIL + 0.17, 0.26, 0.7, 0.9, 1.08);
    t.cylZ("seam", TRAIL, 0.43, Math.min(s * 1.08, s * 1.12), Math.max(s * 1.08, s * 1.12), 0.1, 8);
    t.sideBox("fitting", s, TRAIL - 0.05, TRAIL + 0.05, 0.7, 1.2, 1.0, 1.07);
  }
  t.box("frame", 9.0, 9.5, 0.5, 0.72, -0.96, 0.96);
  t.box("frame", 10.6, 11.0, 0.5, 0.7, -0.96, 0.96);
}

export function engineTruck(t: Steam, b: { x0: number }): void {
  if (b.x0 < 5) pony(t);
  else trailing(t);
}

/** The same engine seen from `d` metres further back: what is drawn at the D51's x lands at x + d (the C57 sets the D51's trailing truck and tender end at its own places). */
export const shifted = (t: Steam, d: number): Steam => Object.create(t, { X: { value: (x: number) => t.X(x + d) } }) as Steam;

// --- fittings the engine and the tender share ---

/** The automatic coupler at end e, its knuckle at `face`, on the beam at `beam`: housing, shank, guard arm, the lift bar and the brake hose (unless `hose` is false). */
export function coupler(t: Steam, e: number, face: number, beam: number, hose = true): void {
  const at = (k: number): number => face + e * k;
  const back = Math.abs(beam - face);
  t.m.scope("coupler", () => {
    t.box("fitting", at(back - 0.05), at(back + 0.05), 0.68, 1.06, -0.24, 0.24);
    t.box("knuckle", at(0.16), at(back), 0.76, 0.98, -0.1, 0.1);
    // the head: a slanted guard arm on one side, the knuckle on the other
    const head = (mt: string, o: readonly Pt[], y0: number, y1: number) => t.m.slab(mt, o.map(([k, z]): Vec3 => [t.X(at(k)), y1, e * z]), [0, y0 - y1, 0]);
    head("knuckle", [[0.2, -0.17], [0.2, 0.14], [0.06, 0.16], [0.09, 0.0], [0.09, -0.12]], 0.7, 1.05);
    head("knuckle", [[0.12, -0.24], [0.2, -0.17], [0.1, -0.1], [0.0, -0.13], [0.0, -0.21]], 0.72, 1.02);
    head("fitting", [[0.07, 0.1], [0.07, 0.19], [0.01, 0.17], [0.01, 0.1]], 0.74, 1.0);
    // the brake hose looping down beside it
    if (hose) pipe(t, "black", [[at(back), 0.98, e * -0.42], [at(back - 0.14), 0.92, e * -0.42], [at(back - 0.2), 0.62, e * -0.36], [at(back - 0.16), 0.46, e * -0.22], [at(back - 0.14), 0.44, e * -0.05]], 0.032, 5);
  });
}

/** The shunter's rail across an end at x, dipping over the coupler, its ends turned down outside the beam. */
export function endRail(t: Steam, x: number, y: number, half: number, foot: number): void {
  t.m.scope("end rail", () => {
    pipe(t, "handrail", [[x, foot, -half], [x, y, -half], [x, y, -0.4], [x, y - 0.06, -0.3], [x, y - 0.06, 0.12], [x, y, 0.22], [x, y, half], [x, foot, half]], 0.02, 5);
    for (const z of [-0.42, 0.42]) t.box("handrail", x - 0.02, x + 0.02, foot + 0.1, y, z - 0.025, z + 0.025);
  });
}

/** A round lamp facing end e at x: a drum with a cap, its glass in a rim. */
export function headlamp(t: Steam, e: number, x: number, y: number, z: number, r: number, len: number): void {
  turned(t, "black", [[x + e * 0.03, r], [x + e * (len - 0.05), r], [x + e * len, r * 0.75]], z, y, 14, [false, true]);
  turned(t, "seam", [[x, r * 0.99], [x + e * 0.05, r * 1.06], [x + e * 0.08, r * 1.0]], z, y, 14, [true, false]);
  disc(t, "lampHead", x - e * 0.006, z, y, r * 0.84, 14, e);
}

/** A number plate's figures and pale border on a flat face: `at(u, v, d)` is the point u to the reader's right, v up, d off the face. */
function plateOn(t: Steam, text: string, h: number, at: (u: number, v: number, d: number) => Vec3, n: Vec3): void {
  const w = h * 0.52, gap = h * 0.2, half = strokeWidth(text, w, gap) / 2, off = 0.012;
  const back: Vec3 = [-n[0] * off, -n[1] * off, -n[2] * off];
  const field = (mt: string, a: number, b: number, d: number): void => t.m.slab(mt, [at(-a, -b, d), at(a, -b, d), at(a, b, d), at(-a, b, d)], back);
  t.m.scope("number plate", () => {
    field("plateText", half + h * 0.42, h * 0.86, 0.012);
    field("plate", half + h * 0.33, h * 0.77, 0.018);
    t.m.facets("plateText", strokeText(text, -half, -h / 2, h, w, gap, false, h * 0.15).map(([u, v]): Vec3 => at(u, v, 0.022)), n);
  });
}

/** The plate on an end, its back at x, looking along e. */
export const endPlate = (t: Steam, e: number, x: number, y: number, text: string, h: number): void => plateOn(t, text, h, (u, v, d) => [t.X(x) + e * d, y + v, -e * u], [e, 0, 0]);
/** The plate on side s at |z| = z. */
export const flankPlate = (t: Steam, s: number, x: number, y: number, z: number, text: string, h: number): void => plateOn(t, text, h, (u, v, d) => [t.X(x) + s * u, y + v, s * (z + d)], [0, 0, s]);
