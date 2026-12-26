// The New York Central's unstreamlined Hudsons 4-6-4, J-1 (1927 - 1931) and J-3a (1937), and the J-1's
// twelve-wheeled tender, on the steam kit (steamLoco.ts), in seven states:
// - `j1b`: 5249 as delivered in 1927, white tyres and lining;
// - `j1d`: 5296 as it ran after the war, all black: one long sand dome, the running board stepped up
//   over the air reservoirs, shields round the pumps on the front deck;
// - `j1c`: 5272 after October 1946, the same postwar engine with the long fourteen-wheeled PT tender (nycPtTender.ts);
// - `commodore`: 5344 "Commodore Vanderbilt", the last J-1e, in Carl Kantola's casing of 1934;
// - `j1e`: the same 5344 as it ran without its casing from 1945 to 1953: the postwar engine on Scullin disc
//   drivers, a straight stack, the running board stepped up further back, with the PT tender;
// - `j3a`: 5405, the first J-3a, as delivered in 1937: two low wide domes, a second small stack ahead of the
//   first, cast drivers with oval openings, a straight board, white tyres, its own tender (nycPtTender.ts);
// - `j3late`: 5444, the last plain J-3a, after the war: the feedwater heater's box ahead of the stack, its pump
//   under the board, the board raised over a larger reservoir, all black, with the PT tender.
//
// Lengths are read off the side elevation of 5249 through a projective map fitted to its axles
// (7 ft between the drivers, 40 ft 4 in over the engine); assets/nyc-hudson-j1/SOURCES.md,
// "Measurements". The casing is drawn from one front three-quarter photograph.
//
// Source x in metres from the front coupler face, y up from the rail, z across (+z the right side).

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { steamLocoLod } from "./lodSteam.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { knuckleCoupler } from "./usHoodKit.ts";

export type HudsonJ1Version = "j1b" | "j1d" | "j1c" | "j1e" | "commodore" | "j3a" | "j3late";
export const HUDSON_J1_NUMBERS: Readonly<Record<HudsonJ1Version, string>> = { j1b: "5249", j1d: "5296", j1c: "5272", j1e: "5344", commodore: "5344", j3a: "5405", j3late: "5444" };

/** The axles: 36 in lead wheels 7 ft apart, 79 in drivers 7 ft apart, 36 and 51 in trailing wheels. */
export const HUDSON_J1_AXLES = { lead: [2.21, 4.37], drivers: [5.95, 8.084, 10.218], trailing: [12.47, 14.5] } as const;
/** The J-3a's, read off 5405's side elevation: the lead truck longer and the drivers further back in the same 40 ft 4 in. */
export const HUDSON_J3_AXLES = { lead: [2.21, 4.57], drivers: [6.28, 8.414, 10.548], trailing: [12.64, 14.5] } as const;
/** The plain J-3a's. */
export const isJ3 = (v: HudsonJ1Version): boolean => v === "j3a" || v === "j3late";
const axles = (v: HudsonJ1Version) => (isJ3(v) ? HUDSON_J3_AXLES : HUDSON_J1_AXLES);
const TENDER_AXLES = [1.12, 2.45, 3.78, 7.8, 9.09, 10.38];

/** The boiler: axis, the smokebox's radius and the rear rings'. */
const AXIS = 3.08;
const SB = { x0: 1.63, x1: 5.05, r: 1.07 };
const REAR = { x: 7.2, r: 1.12 };
const BOARD = 2.65;
const HIGH_BOARD = 3.02;
const CAB: Pt = [14.9, 16.92];
const SIDE = 1.52;

const BASE: Record<string, MaterialSpec> = {
  knuckle: { color: "#3a3b3d", roughness: 0.7 },
  paint: { color: "#3b3f43", roughness: 0.5 },
  smokebox: { color: "#575b5f", roughness: 0.65, metallic: 0.2 },
  smokeboxRim: { color: "#6c7175", roughness: 0.5, metallic: 0.3 },
  door: { color: "#62676b", roughness: 0.55, metallic: 0.25 },
  hoop: { color: "#565b5f", roughness: 0.5, metallic: 0.15 },
  cylinder: { color: "#44484c", roughness: 0.5 },
  cover: { color: "#63686c", roughness: 0.45, metallic: 0.25 },
  pipe: { color: "#575c60", roughness: 0.45, metallic: 0.3 },
  handrail: { color: "#74797d", roughness: 0.5, metallic: 0.2 },
  pilot: { color: "#3e4246", roughness: 0.6 },
  roof: { color: "#303336", roughness: 0.7 },
  wheel: { color: "#33363a", roughness: 0.6 },
  truck: { color: "#484d51", roughness: 0.65 },
  frame: { color: "#232527", roughness: 0.65 },
  black: { color: "#26282a", roughness: 0.75 },
  recess: { color: "#0d0e0f", roughness: 1 },
  lettering: { color: "#dcdcd6", roughness: 0.5 },
  bell: { color: "#a08a55", metallic: 0.45, roughness: 0.4 },
};
/** The black engine after the war. */
const POSTWAR: Record<string, MaterialSpec> = { ...BASE, tyre: { color: "#83888c", roughness: 0.5, metallic: 0.3 }, trim: { color: "#5a5f63", roughness: 0.6 } };
export const HUDSON_J1_PALETTES: Readonly<Record<HudsonJ1Version, Record<string, MaterialSpec>>> = {
  // delivered in white trim, the boiler jacket a glossy dark grey in the light
  j1b: { ...BASE, tyre: { color: "#e2e2dc", roughness: 0.5 }, trim: { color: "#e2e2dc", roughness: 0.5 } },
  j3a: { ...BASE, smokebox: { color: "#464a4e", roughness: 0.55, metallic: 0.2 }, smokeboxRim: { color: "#585d61", roughness: 0.5, metallic: 0.3 }, door: { color: "#4d5256", roughness: 0.55, metallic: 0.25 }, tyre: { color: "#e2e2dc", roughness: 0.5 }, trim: { color: "#d4d7d8", roughness: 0.45, metallic: 0.2 } },
  j1d: POSTWAR,
  j3late: POSTWAR,
  j1c: POSTWAR,
  j1e: POSTWAR,
  // gunmetal with bright beading
  commodore: { ...BASE, paint: { color: "#50565c", roughness: 0.32, metallic: 0.35 }, roof: { color: "#444a50", roughness: 0.45, metallic: 0.25 }, tyre: { color: "#8b9094", roughness: 0.45, metallic: 0.3 }, trim: { color: "#d3d7da", roughness: 0.35, metallic: 0.3 }, herald: { color: "#17191c", roughness: 0.5 } },
};

/** The postwar engines share one body. */
const postwar = (v: HudsonJ1Version): boolean => v === "j1d" || v === "j1c" || v === "j1e";
/** The versions that pull the fourteen-wheeled PT tender (nycPtTender.ts). */
export const hasPtTender = (v: HudsonJ1Version): boolean => v === "j1c" || v === "j1e" || v === "j3late";
/** Where the raised running board and the reservoir under it lie: further back on 5344 and 5444. */
export const HUDSON_J1_STEP = { j1d: { board: 6.72, reservoir: [7.9, 11.05] }, j1e: { board: 8.2, reservoir: [8.5, 11.75] }, j3late: { board: 8.3, reservoir: [8.6, 11.4] } } as const;
const stepOf = (v: HudsonJ1Version) => (v === "j1e" || v === "j3late" ? HUDSON_J1_STEP[v] : postwar(v) ? HUDSON_J1_STEP.j1d : null);

// --- small geometry helpers ------------------------------------------------------------------

export const at = (t: Steam, x: number, y: number, z: number): Vec3 => [t.X(x), y, z];
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** A piecewise linear table (key, value), held beyond its ends. */
function table(tab: readonly Pt[], x: number): number {
  if (x <= tab[0]![0]) return tab[0]![1];
  for (let i = 1; i < tab.length; i++) {
    const a = tab[i - 1]!, b = tab[i]!;
    if (x <= b[0]) return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
  }
  return tab[tab.length - 1]![1];
}
/** A quad (its corners in order) facing `out` (a direction in source axes). */
function quad(t: Steam, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3): void {
  t.m.facets(mat, [a, b, c, a, c, d], [-out[0], out[1], out[2]]);
}
/** A run of rods through source points. */
export function pipeRun(t: Steam, mat: string, pts: readonly Vec3[], r: number, n = 5): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i]!, q = pts[i + 1]!;
    t.m.rod(mat, at(t, p[0], p[1], p[2]), at(t, q[0], q[1], q[2]), r, n, i === 0 || i + 2 === pts.length);
  }
}
/** Text on side s of a vertical face at |z| = face, centred at source x, its foot at y. */
export function sideText(t: Steam, s: number, x: number, y: number, text: string, face: number, h: number, w: number, gap: number, stroke: number): void {
  const width = strokeWidth(text, w, gap);
  const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
  t.m.facets("lettering", strokeText(text, u0, y, h, w, gap, s < 0, stroke).map((q): Vec3 => [q[0], q[1], s * face]), [0, 0, s]);
}
/** Text facing forward at source x, centred on z = 0. */
function frontText(t: Steam, mat: string, x: number, y: number, text: string, h: number, w: number, gap: number, stroke: number): void {
  const width = strokeWidth(text, w, gap);
  t.m.facets(mat, strokeText(text, width / 2, y, h, w, gap, true, stroke).map((q): Vec3 => [t.X(x), q[1], q[0]]), [1, 0, 0]);
}
/** A solid turned about a vertical axis at source x through (y, radius) rows, `len` longer along x than across. */
function turned(t: Steam, mat: string, x: number, rows: readonly Pt[], len = 0, n = 18): void {
  const ring = (r: number): Pt[] => ngon(n, r, Math.PI / n, 0, 0).map((p): Pt => [t.X(x) + p[0] + (p[0] > 0 ? len / 2 : -len / 2), p[1]]);
  for (let i = 0; i + 1 < rows.length; i++) t.m.loft(mat, ring(rows[i]![1]), rows[i]![0], ring(rows[i + 1]![1]), rows[i + 1]![0], i === rows.length - 2);
}

// --- the boiler --------------------------------------------------------------------------------

const radius = (x: number): number => (x <= SB.x1 ? SB.r : x >= REAR.x ? REAR.r : mix(SB.r, REAR.r, (x - SB.x1) / (REAR.x - SB.x1)));
/** The boiler's skin at height y, z from the centre line. */
const skinZ = (x: number, y: number): number => Math.sqrt(Math.max(0, radius(x) ** 2 - (y - AXIS) ** 2));

function boiler(t: Steam, v: HudsonJ1Version): void {
  const m = t.m;
  const n = 28;
  const ring = (r: number) => ngon(n, r, Math.PI / n, 0, AXIS);
  m.scope("smokebox", () => {
    t.cylX("smokebox", SB.x0, SB.x1 - 0.02, 0, AXIS, SB.r, n);
    t.section("cylinder", 2.95, 3.75, mirrored([[0.62, 1.0], [0.62, 1.65], [0.75, 2.1], [0.85, 2.45]]));
  });
  m.scope("barrel", () => {
    m.sweep("paint", "x", ring(REAR.r), t.X(REAR.x), ring(SB.r - 0.012), t.X(SB.x1 - 0.06), false);
    t.cylX("paint", REAR.x, 14.0, 0, AXIS, REAR.r, n);
    for (const x of [5.04, 7.2, 9.35, 11.1, 12.6]) t.cylX("hoop", x - 0.025, x + 0.025, 0, AXIS, radius(x) + 0.014, n);
    // the firebox's foot, its sides drawn in down to the ash pan's edge
    t.section("black", 11.0, 14.6, mirrored([[0.72, 1.36], [0.98, 1.5], [1.05, 2.2], [1.05, 2.9]]));
  });
  m.scope("wrapper", () => {
    // the larger jacket ahead of the cab
    const half: Pt[] = [[1.24, 2.3], [1.26, 3.05], [1.18, 3.5], [0.98, 3.9], [0.66, 4.16], [0.3, 4.28], [0, 4.3]];
    t.section("paint", 13.42, CAB[0] + 0.02, mirrored(half));
    t.section("hoop", 13.39, 13.45, mirrored(half.map((p): Pt => [p[0] === 0 ? 0 : p[0] + 0.012, p[1] + (p[1] > 3 ? 0.012 : -0.012)])));
  });
  m.scope("stack", () => {
    m.emit("smoke", [t.X(3.05), 4.55, 0], 0.3);
    // 5344's is a plain straight drum under a narrow lip
    turned(t, "smokebox", 3.05, v === "j1e" ? [[4.0, 0.42], [4.14, 0.36], [4.18, 0.335], [4.49, 0.335], [4.5, 0.37], [4.55, 0.37]] : [[4.0, 0.46], [4.18, 0.4], [4.24, 0.31], [4.4, 0.32], [4.5, 0.36], [4.55, 0.365]]);
    t.cylY("recess", 3.05, 0, 4.54, 4.558, 0.29, 14);
  });
  if (v === "j1b") {
    m.scope("sand dome", () => {
      // a flat mushroom on a saddle lapped over the barrel
      turned(t, "paint", 5.87, [[4.0, 0.42], [4.24, 0.44], [4.3, 0.58], [4.4, 0.63], [4.48, 0.58], [4.53, 0.4]]);
      t.cylY("black", 5.87, 0, 4.52, 4.555, 0.24, 12);
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const a0 = (12 + i * 14) * (Math.PI / 180), a1 = (12 + (i + 1) * 14) * (Math.PI / 180), r = 1.115;
        quad(t, "paint", at(t, 5.5, AXIS + r * Math.sin(a0), s * r * Math.cos(a0)), at(t, 6.25, AXIS + r * Math.sin(a0), s * r * Math.cos(a0)), at(t, 6.25, AXIS + r * Math.sin(a1), s * r * Math.cos(a1)), at(t, 5.5, AXIS + r * Math.sin(a1), s * r * Math.cos(a1)), [0, Math.sin((a0 + a1) / 2), s * Math.cos((a0 + a1) / 2)]);
      }
    });
    m.scope("steam dome", () => turned(t, "paint", 8.55, [[4.1, 0.36], [4.26, 0.38], [4.32, 0.49], [4.42, 0.51], [4.5, 0.46], [4.54, 0.3]]));
  } else if (isJ3(v)) {
    // two low wide drums with rounded shoulders
    const drum = (r: number): Pt[] => [[3.98, r - 0.02], [4.3, r], [4.42, r - 0.05], [4.49, r - 0.17], [4.525, r - 0.36]];
    m.scope("sand dome", () => {
      turned(t, "paint", 6.1, drum(0.62), 0.64, 20);
      // the saddle down the barrel's side
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const a0 = (16 + i * 10) * (Math.PI / 180), a1 = (16 + (i + 1) * 10) * (Math.PI / 180), P = (x: number, a: number): Vec3 => at(t, x, AXIS + 1.125 * Math.sin(a), s * 1.125 * Math.cos(a));
        quad(t, "paint", P(5.75, a0), P(6.6, a0), P(6.6, a1), P(5.75, a1), [0, Math.sin((a0 + a1) / 2), s * Math.cos((a0 + a1) / 2)]);
      }
    });
    m.scope("steam dome", () => turned(t, "paint", 8.72, drum(0.6), 0, 20));
    m.scope("rear turret", () => { turned(t, "paint", 10.32, [[4.08, 0.3], [4.4, 0.29]]); t.cylY("cover", 10.32, 0, 4.4, 4.43, 0.31, 14); });
    if (v === "j3a") m.scope("exhaust stack", () => { turned(t, "smokebox", 2.55, [[4.02, 0.16], [4.5, 0.14], [4.51, 0.17], [4.55, 0.17]], 0, 12); t.cylY("recess", 2.55, 0, 4.54, 4.558, 0.12, 10); });
    else m.scope("feedwater heater", () => {
      // the Worthington heater's box across the smokebox ahead of the stack
      t.section("smokebox", 1.75, 2.62, mirrored([[0.74, 3.8], [0.74, 4.2], [0.66, 4.29], [0, 4.33]]));
      for (const z of [-0.45, 0, 0.45]) t.box("cover", 1.85, 2.5, 4.31, 4.36, z - 0.05, z + 0.05);
    });
  } else {
    m.scope("sand dome", () => {
      // one long casing, sloping up at its front
      const half = (k: number): Pt[] => [[0.62 * k, 3.95], [0.6 * k, 4.3], [0.48 * k, 4.46], [0.25 * k, 4.53], [0, 4.545]];
      t.section("paint", 6.35, 8.02, mirrored(half(1)));
      m.sweep("paint", "x", mirrored(half(1)), t.X(6.35), mirrored(half(0.82).map((p): Pt => [p[0], p[1] - (p[1] > 4 ? 0.2 : 0)])), t.X(5.55));
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) t.sideBox("black", s, 6.45 + i * 0.3, 6.6 + i * 0.3, 4.02, 4.13, 0.58, 0.68);
    });
    m.scope("steam dome", () => turned(t, "paint", 8.55, [[4.08, 0.48], [4.36, 0.46], [4.44, 0.42], [4.47, 0.28]]));
    m.scope("rear turret", () => { turned(t, "paint", 11.8, [[4.08, 0.4], [4.4, 0.39]]); t.cylY("cover", 11.8, 0, 4.4, 4.43, 0.41, 14); });
  }
  m.scope("bell", () => {
    m.loft("bell", ngon(10, 0.15, 0, t.X(4.45), 0), 4.2, ngon(10, 0.08, 0, t.X(4.45), 0), 4.41, true);
    for (const s of [-1, 1]) t.sideBox("black", s, 4.42, 4.48, 4.05, 4.44, 0.18, 0.21);
    t.box("black", 4.42, 4.48, 4.44, 4.47, -0.21, 0.21);
  });
  m.scope("safety valves", () => {
    for (const [x, z] of [[12.35, -0.16], [12.35, 0.16], [12.9, -0.16], [12.9, 0.16]] as const) { t.cylY("pipe", x, z, 4.1, 4.36, 0.075, 8); t.cylX("cover", x - 0.17, x + 0.17, z, 4.36, 0.06, 6); }
    t.cylY("pipe", 10.9, 0, 4.15, 4.42, 0.06, 6);
    t.cylX("cover", 10.75, 11.1, 0, 4.42, 0.055, 6);
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const z = (x: number, y: number) => s * (skinZ(x, y) + 0.085);
      // the rail bends down past the smokebox to the front deck
      pipeRun(t, "handrail", [[13.3, 3.72, z(13.3, 3.72)], [2.6, 3.72, z(2.6, 3.72)], [1.35, 2.62, s * 1.13], [1.02, 2.25, s * 1.15], [0.98, 1.36, s * 1.15]], 0.026);
      pipeRun(t, "pipe", [[13.3, 3.86, z(13.3, 3.86)], [5.3, 3.86, z(5.3, 3.86)], [4.4, 3.86, z(4.4, 3.86)]], 0.022, 4);
      pipeRun(t, "pipe", [[13.3, 3.6, z(13.3, 3.6)], [4.2, 3.6, z(4.2, 3.6)]], 0.022, 4);
      for (let x = 3.6; x < 13; x += 1.55) t.m.rod("handrail", at(t, x, 3.72, s * (skinZ(x, 3.72) - 0.03)), at(t, x, 3.72, z(x, 3.72)), 0.018, 4);
      // the throttle rod and the check valve's pipe round the front course
      pipeRun(t, "pipe", [[13.4, 3.25, z(13.4, 3.25)], [5.9, 3.25, z(5.9, 3.25)]], 0.032, 5);
      pipeRun(t, "cover", [[4.75, 4.05, s * 0.6], [4.7, 3.7, s * 0.98], [4.6, 3.25, s * 1.13], [4.2, 3.02, s * 1.14], [3.7, 3.05, s * 1.14], [3.55, 3.4, s * 1.09], [3.5, 3.9, s * 0.78]], 0.055, 7);
      t.m.rod("cover", at(t, 3.7, 3.22, s * 1.02), at(t, 3.7, 3.22, s * 1.16), 0.12, 10);
    }
  });
}

/** The smokebox's front: rivet ring, the door with its dogs, the headlight with the number board under it, the feedwater drum's ends. */
function front(t: Steam, number: string): void {
  const m = t.m;
  const x0 = SB.x0;
  m.scope("smokebox front", () => {
    m.tube("smokeboxRim", "x", 0, AXIS, SB.r + 0.012, SB.r - 0.12, t.X(x0 + 0.05), t.X(x0 - 0.015), 28, Math.PI / 28);
    const X = t.X(x0 - 0.024);
    for (let k = 0; k < 34; k++) {
      const a = ((k + 0.5) / 34) * Math.PI * 2, z = Math.cos(a) * (SB.r - 0.055), y = AXIS + Math.sin(a) * (SB.r - 0.055), d = 0.02;
      m.facets("cover", [[X, y - d, z - d], [X, y - d, z + d], [X, y + d, z + d], [X, y - d, z - d], [X, y + d, z + d], [X, y + d, z - d]], [1, 0, 0]);
    }
  });
  m.scope("smokebox door", () => {
    const ring = (r: number) => ngon(24, r, Math.PI / 24, 0, AXIS - 0.03);
    const rows: Pt[] = [[x0 + 0.01, 0.76], [x0 - 0.07, 0.72], [x0 - 0.1, 0.6], [x0 - 0.16, 0.36]];
    for (let i = 0; i + 1 < rows.length; i++) m.sweep(i === 0 ? "smokeboxRim" : "door", "x", ring(rows[i]![1]), t.X(rows[i]![0]), ring(rows[i + 1]![1]), t.X(rows[i + 1]![0]), i === rows.length - 2);
    for (let k = 0; k < 20; k++) {
      const a = ((k + 0.5) / 20) * Math.PI * 2;
      const P = (r: number, x: number): Vec3 => at(t, x, AXIS - 0.03 + r * Math.sin(a), r * Math.cos(a));
      m.rod("smokeboxRim", P(0.64, x0 - 0.12), P(0.78, x0 - 0.05), 0.034, 4);
    }
    // hinges on the engine's left
    for (const dy of [-0.3, 0.3]) t.box("smokeboxRim", x0 - 0.12, x0 - 0.02, AXIS + dy - 0.04, AXIS + dy + 0.04, -0.98, -0.5);
    pipeRun(t, "handrail", [-150, -125, -90, -55, -30].map((d): Vec3 => [x0 - 0.17, AXIS + 0.82 * Math.sin((d * Math.PI) / 180), 0.82 * Math.cos((d * Math.PI) / 180)]), 0.02);
  });
  m.scope("headlight", () => {
    // on a bracket on the door, the number board below
    t.box("black", 1.02, x0 - 0.14, 2.78, 2.83, -0.2, 0.2);
    t.cylX("black", 0.98, 1.36, 0, 3.08, 0.21, 16);
    t.cylX("cover", 0.955, 1.0, 0, 3.08, 0.23, 16);
    t.cylX("lampHead", 0.945, 0.957, 0, 3.08, 0.185, 16);
    t.box("black", 1.0, 1.03, 2.6, 2.83, -0.29, 0.29);
    frontText(t, "lettering", 0.994, 2.64, number, 0.14, 0.095, 0.035, 0.022);
  });
  m.scope("marker lamps", () => {
    for (const s of [-1, 1]) {
      t.cylX("black", 1.62, 1.8, s * 0.7, 4.08, 0.095, 10);
      t.cylX("cover", 1.6, 1.62, s * 0.7, 4.08, 0.07, 10);
      t.sideBox("black", s, 1.68, 1.74, 3.8, 4.0, 0.67, 0.73);
    }
  });
}

/** The pilot: slats under the beam, the drop coupler, the deck with its steps and the pumps' shields. */
function frontDeck(t: Steam, v: HudsonJ1Version): void {
  const m = t.m;
  m.scope("front deck", () => {
    t.box("pilot", 0.62, 0.8, 0.98, 1.3, -1.5, 1.5);
    t.box("pilot", 0.8, 2.7, 1.2, 1.26, -1.42, 1.42);
    if (v === "j1b") t.box("trim", 0.6, 0.619, 1.255, 1.285, -1.49, 1.49);
    // the rail over the beam and the coupler lifting rod
    pipeRun(t, "handrail", [[0.62, 1.42, -1.3], [0.62, 1.42, 1.3]], 0.016, 4);
    for (const z of [-1.3, -0.5, 0.5, 1.3]) t.box("handrail", 0.63, 0.66, 1.3, 1.42, z - 0.012, z + 0.012);
  });
  m.scope("front pilot", () => {
    // the frames' extension from the beam back to the cylinders
    t.box("frame", 0.8, 2.75, 0.92, 1.2, -0.62, 0.62);
    // slats raked forward from the beam to the foot
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const z = s * (0.33 + i * 0.125);
        m.slab("pilot", [at(t, 0.62, 0.99, z), at(t, 0.5, 0.99, z), at(t, 0.2, 0.2, z), at(t, 0.36, 0.2, z)], [0, 0, 0.055]);
      }
      m.slab("pilot", [at(t, 0.66, 0.985, s * 1.02), at(t, 0.48, 0.985, s * 1.02), at(t, 0.17, 0.22, s * 1.02), at(t, 0.62, 0.22, s * 1.02)], [0, 0, s * 0.04]);
      t.sideBox("cover", s, 0.02, 0.34, 0.3, 0.34, 0.91, 1.24);
    }
    t.box("pilot", 0.17, 0.4, 0.13, 0.21, -1.05, 1.05);
    t.box("recess", 0.5, 0.7, 0.14, 0.98, -1.0, 1.0);
    t.box("pilot", 0.34, 0.62, 0.62, 1.12, -0.25, 0.25);
    knuckleCoupler(m, 1, t.X(0) - 0.6, t.X(0), 0.88);
    for (const z of [0.36, 0.44]) pipeRun(t, "pipe", [[0.6, 1.2, z], [0.42, 1.05, z], [0.28, 0.42, z + 0.1]], 0.028, 5);
  });
  m.scope("air pumps", () => {
    for (const s of [-1, 1]) {
      for (const x of [1.2, 1.62]) { t.cylY("cylinder", x, s * 0.92, 1.26, 1.62, 0.17, 12); t.cylY("cover", x, s * 0.92, 1.66, 2.02, 0.15, 12); t.cylY("black", x, s * 0.92, 1.62, 1.66, 0.07, 8); }
      if (postwar(v) || isJ3(v)) {
        // the sheet shield ahead of them, its top sloped back
        m.slab("paint", [at(t, 0.96, 1.26, s * 0.62), at(t, 0.96, 1.26, s * 1.12), at(t, 0.96, 1.95, s * 1.12), at(t, 0.96, 2.1, s * 0.98), at(t, 0.96, 2.1, s * 0.72), at(t, 0.96, 1.95, s * 0.62)], [-0.03, 0, 0]);
        m.slab("paint", [at(t, 0.99, 1.26, s * 1.12), at(t, 1.3, 1.26, s * 1.12), at(t, 1.3, 1.99, s * 1.12), at(t, 0.99, 1.95, s * 1.12)], [0, 0, -s * 0.03]);
      }
      // the brace from the smokebox down to the deck
      m.rod("black", at(t, 1.7, 2.3, s * 0.5), at(t, 0.95, 1.27, s * 0.42), 0.045, 6);
    }
  });
  m.scope("deck ladders", () => {
    // the slanted stair from the deck to the running board
    for (const s of [-1, 1]) {
      m.slab("pilot", [at(t, 1.42, 1.26, s * 1.44), at(t, 1.6, 1.26, s * 1.44), at(t, 2.62, 2.6, s * 1.44), at(t, 2.44, 2.6, s * 1.44)], [0, 0, -s * 0.04]);
      m.slab("pilot", [at(t, 1.42, 1.26, s * 1.18), at(t, 1.6, 1.26, s * 1.18), at(t, 2.62, 2.6, s * 1.18), at(t, 2.44, 2.6, s * 1.18)], [0, 0, -s * 0.04]);
      for (let i = 1; i < 5; i++) t.sideBox("black", s, 1.45 + i * 0.2, 1.62 + i * 0.2, 1.24 + i * 0.268, 1.27 + i * 0.268, 1.18, 1.4);
    }
  });
}

/** Running boards, reservoirs, the pipes along them, the Baker gear's frame. */
function sides(t: Steam, v: HudsonJ1Version): void {
  const m = t.m;
  const step = stepOf(v), dx = axles(v).drivers[0] - HUDSON_J1_AXLES.drivers[0], cx = isJ3(v) ? 0.1 : 0;
  m.scope("running board", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 2.4, step ? step.board + 0.28 : CAB[0] + 0.03, BOARD - 0.05, BOARD, 0.8, 1.44);
      t.sideBox("trim", s, 2.39, step ? step.board + 0.29 : CAB[0] - 0.01, BOARD - 0.055, BOARD + 0.012, 1.44, 1.462);
      if (step) { t.sideBox("black", s, step.board, 12.8, HIGH_BOARD - 0.05, HIGH_BOARD, 0.95, 1.44); t.sideBox("trim", s, step.board - 0.01, 12.81, HIGH_BOARD - 0.055, HIGH_BOARD + 0.012, 1.44, 1.462); t.sideBox("black", s, 12.9, CAB[0] + 0.03, BOARD - 0.05, BOARD, 0.95, 1.44); }
    }
  });
  m.scope("reservoirs", () => {
    for (const s of [-1, 1]) {
      const [x0, x1, y, r] = step ? [step.reservoir[0], step.reservoir[1], 2.68, 0.255] : v === "j3a" ? [8.4, 11.2, 2.3, 0.2] : [8.9, 11.4, 2.32, 0.2];
      t.cylX("cylinder", x0, x1, s * 1.18, y, r, 16);
      for (const k of [0.12, 0.88]) t.cylX("hoop", mix(x0, x1, k) - 0.03, mix(x0, x1, k) + 0.03, s * 1.18, y, r + 0.012, 16);
    }
  });
  m.scope("side pipes", () => {
    for (const s of [-1, 1]) {
      pipeRun(t, "handrail", [[7.2, 2.5, s * 1.34], [7.5, 2.2, s * 1.38], [11.9, 2.2, s * 1.38], [12.2, 2.05, s * 1.38], [14.1, 2.05, s * 1.36], [14.7, 1.4, s * 1.3], [15.6, 1.2, s * 1.25]], 0.04, 6);
      pipeRun(t, "pipe", [[11.6, 2.45, s * 1.3], [13.6, 2.4, s * 1.3], [13.75, 1.75, s * 1.32], [15.3, 1.55, s * 1.3]], 0.045, 6);
      pipeRun(t, "pipe", [[4.2, 2.46, s * 1.22], [8.7, 2.46, s * 1.22]], 0.03, 5);
      // the outside steam pipe into the valve chest
      m.rod("smokebox", at(t, 3.33 + cx, 2.62, s * 0.98), at(t, 3.33 + cx, 1.95, s * 1.2), 0.19, 12, false);
      if (v === "j3late") {
        // the heater's pump under the board and its pipe forward
        t.sideBox("cylinder", s, 4.75, 5.3, 2.12, 2.56, 1.02, 1.4);
        t.cylX("cover", 5.3, 5.52, s * 1.2, 2.34, 0.15, 12);
        pipeRun(t, "pipe", [[4.76, 2.42, s * 1.2], [2.9, 2.48, s * 1.08], [2.3, 2.48, s * 1.04], [2.1, 2.75, s * 0.98]], 0.085, 7);
      }
      // the stoker's and injector's gear under the firebox
      t.cylX("cylinder", 12.0, 14.3, s * 1.12, 1.62, 0.14, 10);
      t.cylZ("cover", 14.75, 1.5, ...(s > 0 ? [1.05, 1.35] : [-1.35, -1.05]) as [number, number], 0.17, 10);
    }
  });
  m.scope("valve gear frame", () => {
    for (const s of [-1, 1]) {
      // the arched casting over the first driver, the hangers behind it
      const top = ([[5.05, 2.02], [5.5, 2.05], [5.95, 2.3], [6.35, 2.12], [7.0, 2.06]] as Pt[]).map((p): Pt => [p[0] + dx, p[1]]), low = ([[5.05, 1.72], [5.5, 1.84], [5.95, 1.95], [6.35, 1.86], [7.0, 1.76]] as Pt[]).map((p): Pt => [p[0] + dx, p[1]]);
      for (let i = 0; i + 1 < top.length; i++) m.slab("cylinder", [low[i]!, low[i + 1]!, top[i + 1]!, top[i]!].map((p): Vec3 => at(t, p[0], p[1], s * 1.31)), [0, 0, -s * 0.06]);
      for (const x of [5.1 + dx, 6.95 + dx]) t.sideBox("cylinder", s, x - 0.06, x + 0.06, 2.0, BOARD - 0.055, 1.1, 1.29);
      t.sideBox("cover", s, 6.1 + dx, 6.2 + dx, 1.98, 2.5, 1.312, 1.36);
    }
  });
}

/** The cylinder and its valve in one jacket, the valve's drum standing out at both ends (drawn with the engine unit). */
function cylinderBlock(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const half: Pt[] = [[0.75, 0.62], [1.25, 0.6], [1.42, 0.7], [1.5, 0.9], [1.5, 1.6], [1.46, 1.8], [1.3, 1.98], [0.75, 1.98]];
  const sec: Pt[] = half.map((p): Pt => [s * p[0], p[1]]);
  m.sweep("cylinder", "x", sec, c.x0 + 0.06, sec, c.x1 - 0.06);
  const disc = (mat: string, y: number, z: number, r0: number, a: number, r1: number, b: number, n = 18) => m.sweep(mat, "x", ngon(n, r0, Math.PI / n, s * z, y), a, ngon(n, r1, Math.PI / n, s * z, y), b);
  disc("cover", c.y, 1.12, 0.36, c.x1 - 0.07, 0.36, c.x1);
  disc("cover", c.y, 1.12, 0.36, c.x1, 0.2, c.x1 + 0.05);
  disc("cover", c.y, 1.12, 0.35, c.x0, 0.35, c.x0 + 0.07);
  for (const e of [1, -1]) {
    const x = e > 0 ? c.x1 : c.x0;
    disc("cylinder", VALVE_Y, 1.24, 0.235, Math.min(x - e * 0.07, x + e * 0.2), 0.235, Math.max(x - e * 0.07, x + e * 0.2), 14);
    disc("cover", VALVE_Y, 1.24, 0.255, Math.min(x + e * 0.2, x + e * 0.24), 0.255, Math.max(x + e * 0.2, x + e * 0.24), 14);
  }
}
const VALVE_Y = 1.74;

// --- the cab ----------------------------------------------------------------------------------

const CAB_HALF: Pt[] = [[SIDE, 2.0], [SIDE, 3.55], [1.46, 3.74], [1.28, 3.95], [0.96, 4.14], [0.5, 4.27], [0, 4.31]];

function cab(t: Steam, v: HudsonJ1Version): void {
  const m = t.m;
  m.scope("cab roof", () => {
    const o = (d: number): Pt[] => CAB_HALF.slice(1).map((p): Pt => [p[0] === 0 ? 0 : p[0] + d * 0.8, p[1] + (p[1] > 3.6 ? d : 0)]);
    t.section("roof", CAB[0] - 0.14, 17.55, mirrored(o(0.035)));
    t.box("roof", 15.3, 16.4, 4.3, 4.39, -0.45, 0.45);
  });
  m.scope("window frames", () => {
    for (const s of [-1, 1]) {
      const f = (x0: number, x1: number, y0: number, y1: number) => t.sideBox("cover", s, x0, x1, y0, y1, SIDE - 0.005, SIDE + 0.022);
      f(15.62, 16.68, 2.7, 2.75); f(15.62, 16.68, 3.38, 3.43);
      for (const x of [15.62, 16.125, 16.63]) f(x, x + 0.05, 2.75, 3.38);
      f(15.67, 16.63, 3.045, 3.075);
      if (!postwar(v) && v !== "j3late") t.sideBox("trim", s, CAB[0] + 0.01, CAB[1] - 0.01, 2.02, 2.06, SIDE - 0.01, SIDE + 0.012);
    }
  });
  m.scope("numbers", () => { for (const s of [-1, 1]) sideText(t, s, 15.9, 2.28, HUDSON_J1_NUMBERS[v], SIDE + 0.005, 0.24, 0.165, 0.06, 0.036); });
  m.scope("cab rear", () => {
    t.endPanel("recess", -1, CAB[1], -1.1, 1.1, 2.1, 3.9);
    t.box("frame", 15.0, 16.75, 1.15, 2.0, -0.95, 0.95);
    for (const s of [-1, 1]) {
      pipeRun(t, "handrail", [[CAB[1] + 0.04, 1.4, s * 1.46], [CAB[1] + 0.04, 3.3, s * 1.46]], 0.018, 5);
      for (const x of [16.42, 16.8]) t.sideBox("black", s, x - 0.02, x + 0.02, 0.55, 2.0, 1.34, 1.42);
      for (const y of [0.56, 0.98, 1.4]) t.sideBox("black", s, 16.44, 16.78, y, y + 0.03, 1.1, 1.44);
    }
    t.box("black", 16.2, 17.2, 0.88, 1.08, -0.15, 0.15);
  });
}

/** The trucks' frames: the lead truck's inside beam, the trailing truck's long cast frame with its openings. */
const truckFrame = (v: HudsonJ1Version) => (t: Steam, f: { x0: number; x1: number; y: number }): void => {
  const { lead, trailing: [a, b] } = axles(v);
  for (const s of [-1, 1]) {
    if (f.x0 < 8) { t.sideBox("truck", s, lead[0] - 0.36, lead[1] + 0.36, 0.38, 0.62, 0.46, 0.585); continue; }
    const plate = (pts: Pt[]) => t.m.slab("truck", pts.map((p): Vec3 => at(t, p[0], p[1], s * 1.14)), [0, 0, -s * 0.14]);
    // an upper beam over both boxes, a lower one between them, posts round the openings
    plate([[11.6, 0.95], [12.1, 1.18], [12.1, 0.86], [11.66, 0.5]]);
    plate([[12.1, 1.18], [14.9, 1.24], [14.9, 1.02], [12.1, 0.96]]);
    plate([[14.9, 1.24], [15.2, 1.08], [15.2, 0.66], [14.9, 0.66]]);
    plate([[a + 0.3, 0.68], [b - 0.3, 0.68], [b - 0.3, 0.44], [a + 0.3, 0.44]]);
    for (const x of [a - 0.34, a + 0.36, (a + b) / 2, b - 0.36]) plate([[x - 0.09, 1.0], [x + 0.09, 1.0], [x + 0.09, 0.5], [x - 0.09, 0.5]]);
    for (const [x, y] of [[a, 0.46], [b, 0.65]] as const) {
      t.sideBox("black", s, x - 0.19, x + 0.19, y - 0.18, y + 0.24, 0.92, 1.15);
      t.sideBox("cover", s, x - 0.12, x + 0.12, y - 0.12, y + 0.12, 1.15, 1.2);
    }
  }
  if (f.x0 > 8) t.box("truck", 11.5, 11.68, 0.5, 0.94, -1.0, 1.0);
  else t.box("truck", isJ3(v) ? 3.04 : 3.0, 3.6, 0.45, 0.72, -0.58, 0.58);
};

// --- Kantola's casing --------------------------------------------------------------------------

/** The casing's half section, crown to waist: [z, y]. */
const CASING: Pt[] = [[0, 4.52], [0.34, 4.49], [0.66, 4.38], [0.92, 4.17], [1.08, 3.88], [1.13, 3.55], [1.13, 3.2]];
/** Where the rounded front joins the casing's sides. */
const FRONT_X = 1.75;
/** The front's foremost line by height: upright to 3.5 m, then rounding back to the crown. */
export const COMMODORE_PROFILE: readonly Pt[] = [[1.36, 0.66], [3.45, 0.66], [3.8, 0.72], [4.08, 0.86], [4.3, 1.08], [4.44, 1.36], [4.52, FRONT_X]];
/** The skirt's upper front edge and its lower edge, an arch over the drivers: [x, y]. */
const SKIRT_TOP: readonly Pt[] = [[1.9, 1.36], [2.3, 2.1], [2.62, 2.7], [2.8, 2.98], [3.0, 3.13], [3.25, 3.2]];
export const COMMODORE_ARCH: readonly Pt[] = [[1.1, 0.16], [2.3, 0.42], [3.4, 0.68], [4.5, 0.98], [5.4, 1.32], [6.3, 1.66], [7.2, 1.86], [8.1, 1.92], [9.0, 1.84], [9.9, 1.62], [10.7, 1.28], [11.3, 0.99], [11.8, 0.88], [CAB[1], 0.88]];
const SKIRT_Z = 1.53;
/** How far a half ellipse of half width `w` and depth `d` has fallen back at |z|. */
const frontDrop = (z: number, w: number, d: number): number => d * (1 - Math.sqrt(1 - (z / w) ** 2));

function commodoreCasing(t: Steam): void {
  const m = t.m;
  const half = (y: number): number => table([...CASING].reverse().map((p): Pt => [p[1], p[0]]), y);
  const N = 14;
  const skin = (mat: string, rows: ReadonlyArray<readonly [number, number, number, number]>) => {
    // rows of [y, foremost x, half width, x where it meets the sides]: half ellipses in plan
    const P = (r: readonly [number, number, number, number], k: number): Vec3 => { const a = ((k / N) * 2 - 1) * (Math.PI / 2); return at(t, r[1] + (r[3] - r[1]) * (1 - Math.cos(a)), r[0], r[2] * Math.sin(a)); };
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < N; k++) {
      const a = ((k + 0.5) / N * 2 - 1) * (Math.PI / 2), up = (rows[i + 1]![1] - rows[i]![1]) / Math.max(0.05, rows[i + 1]![0] - rows[i]![0]);
      const p = [P(rows[i]!, k), P(rows[i]!, k + 1), P(rows[i + 1]!, k + 1), P(rows[i + 1]!, k)] as const;
      if (rows[i + 1]![2] < 0.01) m.facets(mat, [p[0], p[1], p[2]], [Math.cos(a), up, Math.sin(a)]);
      else m.facets(mat, [p[0], p[1], p[2], p[0], p[2], p[3]], [Math.cos(a), up * 0.7, Math.sin(a)]);
    }
  };
  m.scope("casing front", () => {
    const ys = [1.36, 2.4, 3.45, 3.55, 3.7, 3.8, 3.88, 4.0, 4.08, 4.17, 4.3, 4.38, 4.44, 4.49, 4.52];
    skin("paint", ys.map((y) => [y, table(COMMODORE_PROFILE, y), half(y), FRONT_X] as const));
  });
  m.scope("casing apron", () => {
    // the apron under the seam, wider and further out, its foot just over the rail
    skin("black", [[1.36, 0.5, 1.29, 1.5], [1.4, 0.52, 1.27, 1.5]]);
    skin("paint", [[0.2, 0.2, 1.42, 1.5], [0.7, 0.3, 1.38, 1.5], [1.1, 0.42, 1.32, 1.5], [1.36, 0.5, 1.29, 1.5]]);
    skin("trim", [[0.15, 0.17, 1.44, 1.5], [0.2, 0.17, 1.44, 1.5]]);
    t.box("black", 1.44, 2.7, 1.3, 1.39, -1.3, 1.3);
    for (let k = 0; k < N; k++) {
      const p = (j: number): Vec3 => { const a = ((j / N) * 2 - 1) * (Math.PI / 2); return at(t, 0.52 + 0.98 * (1 - Math.cos(a)), 1.4, 1.27 * Math.sin(a)); };
      m.facets("paint", [p(k), p(k + 1), at(t, 1.5, 1.4, 0)], [0, 1, 0]);
    }
    t.box("recess", 1.4, 1.5, 0.3, 1.3, -1.25, 1.25);
    // the closed doors over the coupler
    for (const z of [-0.36, 0, 0.36]) m.rod("black", at(t, table([[0.2, 0.2], [0.7, 0.3], [1.1, 0.42]], 0.3) - 0.004 + frontDrop(z, 1.42, 1.29), 0.3, z), at(t, 0.42 - 0.004 + frontDrop(z, 1.32, 1.08), 1.1, z), 0.012, 4);
  });
  m.scope("casing body", () => {
    const wide: Pt[] = [[0, 4.36], [0.5, 4.32], [0.96, 4.18], [1.3, 3.97], [1.48, 3.75], [SIDE, 3.55], [SIDE, 3.2]];
    const stations: ReadonlyArray<readonly [number, Pt[]]> = [[FRONT_X, CASING], [4.2, CASING], [13.4, CASING.map((p): Pt => [p[0], p[1] - (p[1] > 3.9 ? 0.06 : 0)])], [CAB[0] + 0.02, wide]];
    for (let k = 0; k + 1 < stations.length; k++) {
      const [xa, a] = stations[k]!, [xb, b] = stations[k + 1]!;
      for (let i = 0; i + 1 < a.length; i++) for (const s of [-1, 1]) {
        const P = (x: number, p: Pt): Vec3 => at(t, x, p[1], s * p[0]);
        quad(t, "paint", P(xa, a[i]!), P(xb, b[i]!), P(xb, b[i + 1]!), P(xa, a[i + 1]!), [k === 2 ? -0.3 : 0, a[i]![0] < a[i + 1]![0] - 0.001 ? 1 - i * 0.15 : 0, s * (0.15 + i * 0.25)]);
      }
    }
    // the waist wall behind the front, open to the deck ahead of the skirt
    for (const s of [-1, 1]) t.sideBox("black", s, FRONT_X, 3.4, 1.4, 3.2, 1.08, 1.13 - 0.002);
    for (const s of [-1, 1]) t.sideBox("trim", s, FRONT_X - 0.02, FRONT_X + 0.02, 1.4, 3.85, 1.115, 1.145);
    // the row of ventilators along the shoulder
    for (const s of [-1, 1]) for (let i = 0; i < 16; i++) t.sideBox("recess", s, 3.1 + i * 0.6, 3.5 + i * 0.6, 3.66, 3.74, 1.0, 1.122 + 0.01);
  });
  m.scope("stack", () => {
    m.emit("smoke", [t.X(3.05), 4.55, 0], 0.3);
    t.cylY("smokebox", 3.05, 0, 4.4, 4.55, 0.34, 16);
    t.cylY("recess", 3.05, 0, 4.54, 4.558, 0.28, 14);
  });
  m.scope("skirt", () => {
    // under the cab the skirt goes on below its floor
    const xs = [...new Set([...SKIRT_TOP, ...COMMODORE_ARCH, [CAB[0], 0]].map((p) => p[0]!))].filter((x) => x >= SKIRT_TOP[0]![0]).sort((a, b) => a - b);
    const hi = (x: number) => (x > CAB[0] ? 1.995 : table(SKIRT_TOP, x)), lo = (x: number) => table(COMMODORE_ARCH, x);
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < xs.length; i++) {
        const [a, b] = [xs[i]!, xs[i + 1]!];
        for (const [z, mat, n] of [[SKIRT_Z, "paint", s], [SKIRT_Z - 0.035, "black", -s]] as const) quad(t, mat, at(t, a, lo(a), s * z), at(t, b, lo(b), s * z), at(t, b, hi((a + b) / 2 > CAB[0] ? CAB[1] : b), s * z), at(t, a, hi((a + b) / 2 > CAB[0] ? CAB[1] : a), s * z), [0, 0, n]);
      }
      // the piece of side sheet between the apron and the skirt's front, under the deck
      const [a, b] = [1.45, 1.9];
      for (const [z, mat, n] of [[SKIRT_Z, "paint", s], [SKIRT_Z - 0.035, "black", -s]] as const) quad(t, mat, at(t, a, lo(a), s * (z - 0.1)), at(t, b, lo(b), s * z), at(t, b, 1.36, s * z), at(t, a, 1.36, s * (z - 0.1)), [0, 0, n]);
      t.sideBox("paint", s, 1.5, 2.3, 1.36, 1.4, 1.12, SKIRT_Z - 0.04);
      // bright beading along both edges
      const bead = (line: readonly Pt[]) => {
        for (let i = 0; i + 1 < line.length; i++) {
          const [p, q] = [line[i]!, line[i + 1]!];
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Pt = [(-(q[1] - p[1]) / l) * 0.026, ((q[0] - p[0]) / l) * 0.026];
          m.slab("trim", [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]].map(([x, y]): Vec3 => at(t, x!, y!, s * (SKIRT_Z + 0.014))), [0, 0, -s * 0.06]);
        }
      };
      bead([[1.9, lo(1.9)], ...COMMODORE_ARCH.filter((p) => p[0] > 1.9)]);
      bead([...SKIRT_TOP, [CAB[0] - 0.02, 3.2]]);
      // the board on top of the skirt
      t.sideBox("paint", s, 3.2, CAB[0] + 0.01, 3.14, 3.195, 1.1, SKIRT_Z - 0.036);
      sideText(t, s, 6.9, 2.4, "COMMODORE VANDERBILT", SKIRT_Z + 0.006, 0.17, 0.15, 0.105, 0.03);
    }
  });
  m.scope("headlight", () => {
    const x = table(COMMODORE_PROFILE, 3.05);
    t.cylX("trim", x - 0.06, x + 0.08, 0, 3.05, 0.23, 18);
    t.cylX("lampHead", x - 0.068, x - 0.055, 0, 3.05, 0.175, 16);
  });
  m.scope("herald", () => {
    // an oval plate bent round the front
    const X = (z: number, off: number) => table(COMMODORE_PROFILE, 2.25) + frontDrop(z, half(2.25), FRONT_X - 0.66) - off;
    const plate = (mat: string, a: number, b: number, off: number) => {
      const n = 12;
      const P = (k: number, e: number): Vec3 => { const q = (k / n) * Math.PI, z = a * Math.cos(q); return at(t, X(z, off), 2.25 + e * b * Math.sin(q), z); };
      for (let k = 0; k < n; k++) quad(t, mat, P(k, -1), P(k + 1, -1), P(k + 1, 1), P(k, 1), [-1, 0, 0]);
    };
    plate("trim", 0.45, 0.28, 0.012);
    plate("herald", 0.415, 0.245, 0.02);
    for (const [text, y, h, w, gap, stroke] of [["NEW YORK", 2.355, 0.07, 0.045, 0.018, 0.013], ["CENTRAL", 2.19, 0.12, 0.075, 0.025, 0.022], ["LINES", 2.075, 0.07, 0.045, 0.018, 0.013]] as const)
      m.facets("lettering", strokeText(text, strokeWidth(text, w, gap) / 2, y, h, w, gap, true, stroke).map((q): Vec3 => [t.X(X(q[0], 0.03)), q[1], q[0]]), [1, 0, 0]);
  });
}

// --- the specs --------------------------------------------------------------------------------

/** The oval openings of the J-3a's cast drivers. */
const BOXPOK = { r0: 0.36, r1: 0.8, width: 0.78 };

export function hudsonJ1Spec(v: HudsonJ1Version): LocoSpec {
  const A = axles(v), j3 = isJ3(v), cx = j3 ? 0.1 : 0;
  return {
    title: j3 ? "NYC J-3a Hudson" : "NYC J-1 Hudson",
    palette: HUDSON_J1_PALETTES[v],
    heads: [0, 17.2],
    beams: { front: false, rear: false },
    frame: { x0: 2.0, x1: 16.6, top: 1.7 },
    cab: { x0: CAB[0], x1: CAB[1], half: CAB_HALF, roofY: 4.31, windows: [{ x0: 15.67, x1: 16.63, y0: 2.75, y1: 3.38 }], front: [{ z0: 1.28, z1: 1.47, y0: 2.8, y1: 3.4 }, { z0: -1.47, z1: -1.28, y0: 2.8, y1: 3.4 }] },
    bogies: [{ x0: 1.8, x1: 4.8, y: 0.5, own: true }, { x0: 11.9, x1: 15.2, y: 0.8, own: true }],
    drawOnTruckFrame: truckFrame(v),
    gear: {
      wheels: [
        ...A.lead.map((x) => ({ x, d: 0.914, spokes: 0 })),
        ...A.drivers.map((x) => (j3 ? { x, d: 2.007, spokes: 12, box: true, ovals: BOXPOK, sides: 24 } : { x, d: 2.007, spokes: v === "j1e" ? 0 : 20 })),
        { x: A.trailing[0], d: 0.914, spokes: 0 },
        { x: A.trailing[1], d: 1.295, spokes: 0 },
      ],
      engines: [{ coupled: [2, 3, 4], main: 3, cylinder: { x0: 2.88 + cx, x1: 3.85 + cx, y: 1.02, r: 0.38 }, crank: 0.356, phase: 0.55, valveGear: true, valve: { x: 4.2 + cx, y: VALVE_Y } }],
      cylinderZ: 1.12, reference: 3, wheelMaterial: "wheel", ownCylinders: true, cylinderDressing: cylinderBlock, noBuriedFaces: true,
      // the Scullin discs' ring of round holes
      ...(v === "j1e" ? { discOpenings: 8, discOpeningSides: 8 } : {}),
    },
    extras: (t) => {
      if (v === "commodore") {
        commodoreCasing(t);
        t.m.scope("firebox", () => t.section("black", 2.7, 14.8, mirrored([[0.7, 1.75], [0.95, 2.1], [1.0, 3.1]])));
      } else {
        boiler(t, v);
        front(t, HUDSON_J1_NUMBERS[v]);
        frontDeck(t, v);
        sides(t, v);
      }
      cab(t, v);
    },
  };
}

const T0 = 0.62, T1 = 11.5, DECK = 3.18;
/** The coal bunker's turned-in sides over the tank, half section [z, y]. */
const BUNKER: Pt[] = [[1.52, DECK - 0.02], [1.47, 3.45], [1.3, 3.72], [1.02, 3.9], [0.88, 3.94]];
const SMOOTH: Pt[] = [[1.44, 1.0], [1.53, 1.1], [1.53, 3.5], [1.47, 3.72], [1.28, 3.94], [0.96, 4.12], [0.5, 4.24], [0, 4.28]];

function tenderDetails(t: Steam, v: HudsonJ1Version): void {
  const m = t.m;
  const smooth = v === "commodore";
  if (smooth) m.scope("casing beading", () => { for (const s of [-1, 1]) for (const y of [1.14, 3.2]) t.sideBox("trim", s, T0 + 0.01, T1 - 0.01, y - 0.025, y + 0.025, 1.52, 1.545); });
  else {
    m.scope("bunker", () => {
      // the sides curl in over the coal; the rear end slopes down to the deck
      const end = BUNKER.map((p): Pt => [p[0] * 0.9, DECK - 0.02 + (p[1] - DECK + 0.02) * 0.12]);
      m.sweep("paint", "x", mirrored(end), t.X(9.05), mirrored(BUNKER), t.X(8.15));
      t.section("paint", T0 + 0.35, 8.15, mirrored(BUNKER));
      t.section("coal", 1.1, 7.6, [[-0.86, 3.92], [0.86, 3.92], [0.6, 4.08], [0.1, 4.16], [-0.4, 4.12], [-0.7, 4.02]]);
    });
    m.scope("lining", () => {
      for (const s of [-1, 1]) {
        for (const y of [1.34, DECK - 0.05]) t.sideBox("trim", s, T0 + 0.05, T1 - 0.05, y - 0.02, y + 0.02, 1.51, 1.532);
        if (v === "j1b") for (const x of [T0 + 0.07, T1 - 0.07]) t.sideBox("trim", s, x - 0.02, x + 0.02, 1.365, DECK - 0.075, 1.51, 1.532);
        else for (const x of [1.4, 2.6, 3.8, 5.0, 6.2, 7.4, 8.6, 9.8, 10.8]) t.sideBox("trim", s, x - 0.012, x + 0.012, 1.4, DECK - 0.1, 1.51, 1.526);
      }
    });
    m.scope("tank top", () => {
      t.box("black", 9.7, 10.6, DECK, DECK + 0.12, -0.45, 0.45);
      for (const s of [-1, 1]) pipeRun(t, "handrail", [[11.1, DECK, s * 1.2], [11.1, DECK + 0.4, s * 1.2], [11.35, DECK + 0.4, s * 1.2], [11.35, DECK, s * 1.2]], 0.02, 4);
    });
  }
  m.scope("lettering", () => {
    for (const s of [-1, 1]) sideText(t, s, 6.1, smooth ? 2.05 : 2.1, "NEW YORK CENTRAL", smooth ? 1.536 : 1.531, 0.26, 0.215, 0.165, 0.042);
  });
  m.scope("underframe", () => {
    if (!smooth) t.box("black", 0.4, T1 + 0.08, 1.06, 1.24, -1.45, 1.45);
    t.box("frame", 0.3, T1 - 0.1, 0.84, 1.02, -0.6, 0.6);
    for (const s of [-1, 1]) t.cylX("cylinder", 4.9, 6.7, s * 0.85, 0.74, 0.2, 12);
    for (const s of [-1, 1]) for (const [x0, x1] of [[0.42, 0.76], [11.3, 11.64]] as const) {
      for (const x of [x0, x1]) t.sideBox("black", s, x - 0.02, x + 0.02, 0.5, 1.07, 1.32, 1.4);
      for (const y of [0.5, 0.8]) t.sideBox("black", s, x0, x1, y, y + 0.03, 1.12, 1.42);
    }
  });
  m.scope("tender ends", () => {
    t.endPanel("recess", 1, T0, -1.0, 1.0, 1.5, 3.1);
    t.box("black", T1 + 0.08, T1 + 0.3, 0.76, 1.2, -1.4, 1.4);
    for (const z of [0.7, 1.1]) t.box("handrail", T1 + 0.05, T1 + 0.08, 1.24, 3.15, z - 0.015, z + 0.015);
    for (let i = 0; i < 6; i++) t.box("handrail", T1 + 0.052, T1 + 0.078, 1.45 + i * 0.3, 1.48 + i * 0.3, 0.715, 1.085);
    knuckleCoupler(m, -1, -t.X(12.2) - 0.6, -t.X(12.2), 0.88);
  });
}

/** A six-wheel cast truck: the frame arching between three boxes, coil springs in the arches. */
export const sixWheelTruck = (all: readonly number[]) => (t: Steam, f: { x0: number; x1: number; y: number }): void => {
  const axles = all.filter((x) => x > f.x0 && x < f.x1);
  for (const s of [-1, 1]) {
    const plate = (pts: Pt[]) => t.m.slab("truck", pts.map((p): Vec3 => at(t, p[0], p[1], s * 1.08)), [0, 0, -s * 0.12]);
    t.sideBox("truck", s, axles[0]! - 0.45, axles[2]! + 0.45, 0.72, 0.9, 0.96, 1.08);
    for (let i = 0; i < 2; i++) {
      const mid = (axles[i]! + axles[i + 1]!) / 2;
      plate([[axles[i]! + 0.17, 0.73], [axles[i]! + 0.3, 0.73], [mid - 0.12, 0.34], [mid - 0.24, 0.34]]);
      plate([[axles[i + 1]! - 0.3, 0.73], [axles[i + 1]! - 0.17, 0.73], [mid + 0.24, 0.34], [mid + 0.12, 0.34]]);
      t.sideBox("truck", s, mid - 0.24, mid + 0.24, 0.28, 0.35, 0.96, 1.08);
      t.cylY("cylinder", mid, s * 1.02, 0.35, 0.72, 0.09, 8, false);
    }
    for (const x of axles) { t.sideBox("black", s, x - 0.16, x + 0.16, 0.3, 0.71, 0.9, 1.12); t.sideBox("cover", s, x - 0.11, x + 0.11, 0.36, 0.58, 1.12, 1.16); }
  }
  t.box("truck", axles[1]! - 0.2, axles[1]! + 0.2, 0.55, 0.83, -0.94, 0.94);
};

export function hudsonJ1TenderSpec(v: HudsonJ1Version): LocoSpec {
  return {
    title: "NYC J-1 Hudson tender",
    palette: HUDSON_J1_PALETTES[v],
    heads: [0, 12.2],
    beams: { front: false, rear: false },
    prisms: [{ name: "tank", x0: T0, x1: T1, half: v === "commodore" ? SMOOTH : [[1.42, 1.24], [1.52, 1.3], [1.52, DECK - 0.04], [1.48, DECK]] }],
    bogies: [{ x0: TENDER_AXLES[0]! - 0.45, x1: TENDER_AXLES[2]! + 0.45, y: 0.6, own: true }, { x0: TENDER_AXLES[3]! - 0.45, x1: TENDER_AXLES[5]! + 0.45, y: 0.6, own: true }],
    drawOnTruckFrame: sixWheelTruck(TENDER_AXLES),
    gear: { wheels: TENDER_AXLES.map((x) => ({ x, d: 0.914, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel" },
    lamps: { front: [], rear: [[T1 + 0.02, 3.2, 0]] },
    extras: (t) => tenderDetails(t, v),
  };
}

/** The distant model: the kit's reading of a plain boiler, or of the casing as streamlined volumes. */
export function hudsonJ1Lod(v: HudsonJ1Version, tender: boolean, budget: number): ReturnType<typeof steamLocoLod> {
  if (tender) {
    const spec = hudsonJ1TenderSpec(v);
    if (v === "commodore") return steamLocoLod(spec, budget);
    return steamLocoLod({ ...spec, prisms: [...spec.prisms!, { name: "bunker", x0: T0 + 0.35, x1: 8.5, half: BUNKER }], coal: { x0: 1.1, x1: 7.6, y: 3.92, half: 0.86, rise: 0.2 } }, budget);
  }
  const spec = hudsonJ1Spec(v);
  if (v === "commodore") {
    return steamLocoLod({
      ...spec,
      chimney: { x: 3.05, top: 4.55, r: 0.3, base: 4.3 },
      volumes: [
        { name: "casing", sec: mirrored([[1.13, 0.4], [1.13, 3.55], [0.92, 4.17], [0.34, 4.49], [0, 4.52]]), plan: [[0.6, 0.4], [1.0, 0.95], [1.75, 1.13], [14.9, 1.13]], top: [[0.6, 3.6], [1.0, 4.2], [1.75, 4.52], [14.9, 4.52]], bands: [[0.4, 4.52, "paint"]] },
        { name: "skirt", sec: [[-SKIRT_Z, 1.5], [SKIRT_Z, 1.5], [SKIRT_Z, 3.2], [-SKIRT_Z, 3.2]], plan: [[2.5, SKIRT_Z], [14.9, SKIRT_Z]], bands: [[1.5, 3.2, "paint"]] },
      ],
    }, budget);
  }
  if (isJ3(v)) {
    return steamLocoLod({
      ...spec,
      boiler: { x0: SB.x0, x1: 14.9, y: AXIS, r: REAR.r, smokebox: SB.x1 - SB.x0 },
      chimney: { x: 3.05, top: 4.55, r: 0.32 },
      domes: [{ x: 6.1, top: 4.52, r: 0.6, len: 1.84 }, { x: 8.72, top: 4.52, r: 0.58 }],
      runningBoard: { profile: [[2.4, BOARD], [CAB[0], BOARD]], half: 1.46, valance: 0.05, valanceMat: "trim" },
      prisms: [{ name: "pilot", x0: 0.3, x1: 1.0, half: [[1.05, 0.15], [1.05, 0.98], [1.5, 1.0], [1.5, 1.3]], mat: "pilot" }],
    }, budget);
  }
  const long = postwar(v);
  return steamLocoLod({
    ...spec,
    boiler: { x0: SB.x0, x1: 14.9, y: AXIS, r: REAR.r, smokebox: SB.x1 - SB.x0 },
    chimney: { x: 3.05, top: 4.55, r: 0.32 },
    domes: long ? [{ x: 6.85, top: 4.53, r: 0.58, len: 2.4 }, { x: 8.55, top: 4.46, r: 0.44 }] : [{ x: 5.87, top: 4.52, r: 0.58 }, { x: 8.55, top: 4.52, r: 0.47 }],
    runningBoard: { profile: [[2.4, BOARD], [CAB[0], BOARD]], half: 1.46, valance: 0.05, valanceMat: "trim" },
    prisms: [{ name: "pilot", x0: 0.3, x1: 1.0, half: [[1.05, 0.15], [1.05, 0.98], [1.5, 1.0], [1.5, 1.3]], mat: "pilot" }],
  }, budget);
}
