// The DR class 52.80 (1'E h2), the Deutsche Reichsbahn's rebuilt Kriegslok, with its 2'2' T 30 tub tender
// (Wannentender), drawn on the steam kit (steamLoco.ts, steamGear.ts) as 52 8154: the 50E boiler, the mixing
// preheater's box across the smokebox ahead of the chimney, the bowed smoke deflectors standing half a metre off
// it, two square sand boxes either side of the round steam dome, cylinder, valve and steam chest in one tall
// black block fed by the slanted steam pipe casings, the air pump and reservoir on the running board, and the
// round-bottomed tender on two cast trucks. Nothing is taken from the wartime 52 (assets/dr-52/SOURCES.md).
//
// Every length is in metres along the locomotive from its front buffer heads (the tender: from its own front
// buffer heads), y up from the rail top, +z the right side. Measured on 52 8154 side-on (50.5 px/m on the
// engine) and in the photographs of 52 8177 (front, front left), 52 8131 and 52 8079 (front right), whose
// cameras were solved from the buffers, wheels and chimney; they agree within 5 cm:
// - smokebox front 1.65, radius 0.92 about 3.03 m; door radius 0.83, domed 0.2 m; headlight 3.57 m, wheel 3.06 m
// - preheater box 1.75 to 3.0, its flat top 4.2 m high and 0.42 m either side of the centre
// - deflectors 0.77 to 3.3 (52 8154), 2.57 to 3.66 m high, 1.15 m out at the top edge, 1.43 m at 2.98 m
// - chimney 3.33, 4.47 m; bell 4.12; sand boxes 5.27 to 6.27 and 7.54 to 8.41, 4.15 m; steam dome 6.92, 4.21 m
// - cylinder block 2.33 to 3.35, 1.45 m out, 0.27 to 1.25 m; cylinder axis 0.73 m, valve axis 1.36 m; chest to 1.9 m
// - running board 2.2 m from 3.15; cab 11.84 to 14.4; buffer beam 0.59 to 0.88, 1.13 m either side

import { ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { BUFFER_Y, BUFFER_Z, mirrored, type Pt, type Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { WorldSteam } from "./steamWorld.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

/** Black upper works in several shades, so that the fittings read; red frames, wheels, rods, running board edge and beams. */
const PALETTE: Record<string, MaterialSpec> = {
  paint: mat("#2c2f33", 0.5),
  cab: mat("#303439", 0.5),
  wheel: mat("#b3221f", 0.55),
  // the plate frames' red, seen in the shade between the wheels
  frame: mat("#6b1b1a", 0.75),
  red: mat("#b7231f", 0.55),
  beam: mat("#b7231f", 0.55),
  tyre: mat("#8f1d1c", 0.5),
  tread: { color: "#4a4344", metallic: 0.3, roughness: 0.5 },
  rod: { color: "#8b9095", metallic: 0.4, roughness: 0.4 },
  // the cast truck sides a shade under their flanges, boxes and spring hangers
  truck: mat("#941e1c", 0.65),
  rodRed: mat("#a8201e", 0.5),
  // the deflectors' sheet catches the light, their insides do not
  sheet: mat("#3b4046", 0.35),
  smokebox: mat("#292b30", 0.7),
  door: mat("#33363b", 0.55),
  edge: mat("#3d4147", 0.5),
  cylinder: mat("#2c2f33", 0.4),
  cover: mat("#3a3e43", 0.5),
  pipe: mat("#43474d", 0.5),
  plate: mat("#16171a", 0.5),
  plateText: mat("#e4e2da", 0.45),
  roof: mat("#303337", 0.6),
  coal: mat("#2a2a2d", 0.9),
  coalLump: { color: "#4a4b50", metallic: 0.2, roughness: 0.45 },
  steel: { color: "#565b61", metallic: 0.3, roughness: 0.5 },
  opening: mat("#0c0c0d", 0.9),
  band: mat("#75583a", 0.6),
  mark: mat("#e2c12c", 0.6),
  tub: mat("#2a2d31", 0.35),
  darkWheel: mat("#3a2524", 0.7),
  lampTail: { color: "#7d181b", roughness: 0.3, lamp: { role: "tail" } },
};

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const DR52_WORLD: { base: WorldSteam } = {
  base: { top: 4.65, coupler: "buffers", half: 1.5, title: "DR 52", lead: 1, coupled: 5, trail: 0, leadD: 0.85, coupledD: 1.4, trailD: 0, boilerR: 0.88, deflectors: "witte", domes: 2, palette: { paint: "#1d1e20", wheel: "#a51a1f", frame: "#a51a1f", smokebox: "#1c1d22" }, tender: { length: 8.43, axles: 4, d: 1.0 }, number: "52 8154" },
};

const NUMBER = "52 8154-8";

/** The pony truck's axle, the coupled axles 1.65 m apart. */
const LEAD = 2.0;
const COUPLED = [4.5, 6.15, 7.8, 9.45, 11.1];
/** The engine's rear head; the tender's front head meets it (22.975 m over both). */
const END = 14.55;
/** Boiler centre, the barrel's radius over the lagging, the smokebox's; the running board's top. */
const BY = 3.03;
const BR = 0.87;
const SMOKEBOX = { x0: 1.65, x1: 3.95, r: 0.92 };
const RB = 2.2;
const BOARD_HALF = 1.45;
const CAB0 = 11.84;
const CAB1 = 14.4;
const CYL = { x0: 2.38, x1: 3.35, y: 0.73, z: 1.12, valve: 1.36 };

const at = (t: Steam, x: number, y: number, z: number): Vec3 => [t.X(x), y, z];

/** A pipe through source points. */
function run(t: Steam, m: string, pts: Vec3[], r: number, n = 5): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!;
    t.m.rod(m, at(t, a[0], a[1], a[2]), at(t, b[0], b[1], b[2]), r, n, i === 0 || i === pts.length - 2);
  }
}

/** Two triangles over four source points, facing `n` (model axes). */
function quad(t: Steam, m: string, p: Vec3[], n: Vec3): void {
  const q = p.map((v): Vec3 => at(t, v[0], v[1], v[2]));
  t.m.facets(m, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
}

/** A flat plate on side s through a convex (x, y) outline, between |z| = a and b. */
function plate(t: Steam, m: string, s: number, outline: Pt[], a: number, b: number): void {
  t.m.slab(m, outline.map((p): Vec3 => at(t, p[0], p[1], s * b)), [0, 0, -s * (b - a)]);
}

/** A flat disc of `n` corners on a face at source x looking to end e, stretched `k` times across. */
function disc(t: Steam, m: string, e: number, x: number, z: number, y: number, r: number, n: number, k = 1): void {
  const ring = ngon(n, r, Math.PI / n, 0, 0);
  const p: Vec3[] = [];
  for (let i = 1; i + 1 < n; i++) for (const q of [ring[0]!, ring[i]!, ring[i + 1]!]) p.push(at(t, x, y + q[1], z + q[0] * k));
  t.m.facets(m, p, [e, 0, 0]);
}

/** The underside of a hanging cylinder at source x, z (Steam.cylY draws none). */
function under(t: Steam, m: string, x: number, z: number, y: number, r: number, n: number): void {
  const ring = ngon(n, r, 0, t.X(x), z);
  const p: Vec3[] = [];
  for (let i = 1; i + 1 < n; i++) for (const q of [ring[0]!, ring[i]!, ring[i + 1]!]) p.push([q[0], y, q[1]]);
  t.m.facets(m, p, [0, -1, 0]);
}

/** Painted lettering, its middle at `o` (model axes), reading along `u`, facing `n`. */
function painted(t: Steam, text: string, o: Vec3, u: Vec3, n: Vec3, h: number): void {
  const w = h * 0.56, gap = h * 0.16;
  const width = strokeWidth(text, w, gap);
  t.m.facets("plateText", strokeText(text, -width / 2, -h / 2, h, w, gap).map((p): Vec3 => [o[0] + u[0] * p[0], o[1] + p[1], o[2] + u[2] * p[0]]), n);
}

/** A cone about the axis (z, y) along x, from source xa (the rear) with radius ra to xb ahead of it with radius rb. */
function cone(t: Steam, m: string, xa: number, ra: number, xb: number, rb: number, z: number, y: number, n: number, caps: boolean): void {
  t.m.sweep(m, "x", ngon(n, ra, Math.PI / n, z, y), t.X(xa), ngon(n, rb, Math.PI / n, z, y), t.X(xb), caps);
}

/** A round electric lamp whose lens looks to end e at source x. */
function lamp(t: Steam, e: number, x: number, y: number, z: number, r: number, n = 12): void {
  t.m.scope("lamp", () => {
    t.cylX("cover", x, x + e * 0.17, z, y, r, n);
    t.cylX("pipe", x - e * 0.03, x + e * 0.004, z, y, r + 0.018, n);
    disc(t, "lampHead", e, x - e * 0.036, z, y, r * 0.88, n);
  });
}

/** The small red tail lamps over a rear beam's ends (docs/models/lamps.md); not on the photographs, which show no train end. */
function tailLamps(t: Steam, x: number): void {
  t.m.scope("tail lamps", () => {
    for (const s of [-1, 1]) {
      t.sideBox("cover", s, x - 0.12, x, 1.2, 1.32, 1.0, 1.1);
      disc(t, "lampTail", -1, x + 0.006, s * 1.05, 1.26, 0.04, 8);
    }
  });
}

/** Buffers, beam, hook, screw coupling and hoses at end e, the heads at source x `head`. */
function drawGear(t: Steam, e: number, head: number): void {
  const m = t.m;
  const X = (d: number) => head + e * d;
  m.scope("buffer beam", () => {
    t.box("beam", X(0.59), X(0.88), 0.86, 1.2, -1.13, 1.13);
    for (const s of [-1, 1]) t.sideBox("beam", s, X(0.565), X(0.59), 0.9, 1.19, BUFFER_Z - 0.17, BUFFER_Z + 0.17);
  });
  m.scope("buffers", () => {
    for (const z of [-BUFFER_Z, BUFFER_Z]) {
      t.cylX("beam", X(0.565), X(0.2), z, BUFFER_Y, 0.13, 12);
      t.cylX("cover", X(0.2), X(0.05), z, BUFFER_Y, 0.1, 10, false);
      t.cylX("cover", X(0.05), X(0), z, BUFFER_Y, 0.22, 18);
    }
  });
  m.scope("coupling", () => {
    t.box("cover", X(0.565), X(0.59), 0.92, 1.18, -0.14, 0.14);
    t.box("cover", X(0.3), X(0.565), 1.0, 1.1, -0.035, 0.035);
    t.box("cover", X(0.24), X(0.32), 1.06, 1.17, -0.035, 0.035);
    // the shackle and the screw hanging from the hook
    for (const z of [-0.075, 0.075]) run(t, "steel", [[X(0.42), 1.05, z], [X(0.36), 0.62, z]], 0.02, 4);
    run(t, "steel", [[X(0.36), 0.66, -0.11], [X(0.36), 0.66, 0.11]], 0.035, 6);
    run(t, "steel", [[X(0.37), 0.8, 0], [X(0.36), 0.36, 0]], 0.022, 5);
  });
  m.scope("hoses", () => {
    for (const z of [-0.58, -0.4, 0.4, 0.58]) {
      t.box("beam", X(0.55), X(0.6), 1.06, 1.15, z - 0.07, z + 0.07);
      run(t, "pipe", [[X(0.56), 1.1, z], [X(0.46), 1.02, z], [X(0.47), 0.62, z * 1.04], [X(0.6), 0.45, z * 1.06]], 0.03, 4);
    }
    // the heating pipe with its red cock
    run(t, "pipe", [[X(0.58), 0.95, 0.24], [X(0.45), 0.86, 0.24], [X(0.42), 0.45, 0.2], [X(0.42), 0.34, 0.32], [X(0.42), 0.42, 0.74]], 0.045, 5);
    t.box("red", X(0.38), X(0.42), 0.8, 0.84, 0.1, 0.24);
  });
  m.scope("steps", () => {
    for (const s of [-1, 1]) {
      t.sideBox("red", s, X(0.68), X(0.78), 0.42, 0.87, 1.0, 1.05);
      run(t, "red", [[X(0.72), 0.52, s * 1.02], [X(0.72), 0.88, s * 0.82]], 0.02, 4);
      t.sideBox("cover", s, X(0.6), X(0.86), 0.39, 0.42, 0.95, 1.2);
    }
  });
}

// --- boiler and its fittings ---

/** Out from the boiler's axis: the point at `y` on radius r, side s. */
const flank = (r: number, y: number): number => Math.sqrt(Math.max(0, r * r - (y - BY) * (y - BY)));

/** The firebox's right half [z, y]: it leaves the round barrel below the middle and goes straight down to the board. */
const FIREBOX: Pt[] = [[0.98, RB - 0.06], [1.02, 2.6], [1.0, 3.0], [0.92, 3.36], [0.72, 3.66], [0.4, 3.86], [0, 3.93]];

function boiler(t: Steam): void {
  const m = t.m;
  const n = 24;
  m.scope("smokebox", () => {
    t.cylX("smokebox", SMOKEBOX.x0, SMOKEBOX.x1, 0, BY, SMOKEBOX.r, n, false);
    // the front ring and the rear joint
    t.cylX("edge", 1.63, 1.7, 0, BY, SMOKEBOX.r + 0.015, n);
    t.cylX("edge", 3.93, 4.0, 0, BY, SMOKEBOX.r + 0.012, n, true);
  });
  m.scope("barrel", () => t.cylX("paint", 4.0, 9.5, 0, BY, BR, n, false));
  m.scope("boiler bands", () => { for (const x of [5.02, 6.42, 7.47]) t.cylX("edge", x - 0.02, x + 0.02, 0, BY, BR + 0.012, n, false); });
  m.scope("firebox", () => t.section("paint", 9.3, CAB0 + 0.03, mirrored(FIREBOX)));
  m.scope("ash pan", () => {
    t.box("smokebox", 9.7, 11.9, 1.2, 2.17, -0.5, 0.5);
    // springs, stays and pipes between the frames and the barrel, a dark mass
    t.box("smokebox", 4.6, 9.7, 1.2, 2.19, -0.42, 0.42);
  });
}

function smokeboxFront(t: Steam): void {
  const m = t.m;
  m.scope("smokebox door", () => {
    // the domed door: its flange, then three rings to the middle
    const rows: Pt[] = [[1.635, 0.835], [1.6, 0.825], [1.545, 0.7], [1.495, 0.46], [1.465, 0.2]];
    for (let i = 0; i + 1 < rows.length; i++) cone(t, i === 0 ? "edge" : "door", rows[i]![0], rows[i]![1], rows[i + 1]![0], rows[i + 1]![1], 0, BY, 20, i === rows.length - 2);
    // the clamps round its edge
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      m.rod("pipe", at(t, 1.6, BY + 0.93 * s, 0.93 * c), at(t, 1.54, BY + 0.74 * s, 0.74 * c), 0.024, 4);
    }
    // the hinges on the engine's left, on their pin
    for (const y of [2.74, 3.42]) t.box("edge", 1.54, 1.63, y - 0.045, y + 0.045, -0.93, -0.55);
    run(t, "edge", [[1.6, 2.62, -0.95], [1.6, 3.56, -0.95]], 0.03, 4);
    // the two grab bars
    for (const s of [-1, 1]) run(t, "steel", [[1.47, 3.08, s * 0.27], [1.5, 3.08, s * 0.6]], 0.016, 4);
  });
  m.scope("door handwheel", () => {
    m.tube("steel", "x", 0, 3.07, 0.18, 0.145, t.X(1.38), t.X(1.35), 12);
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k / 5) * Math.PI * 2;
      m.rod("steel", at(t, 1.365, 3.07, 0), at(t, 1.365, 3.07 + 0.16 * Math.sin(a), 0.16 * Math.cos(a)), 0.013, 4, false);
    }
    t.cylX("steel", 1.33, 1.48, 0, 3.07, 0.035, 8);
  });
  m.scope("headlight", () => {
    t.box("cover", 1.32, 1.56, 3.34, 3.44, -0.07, 0.07);
    lamp(t, 1, 1.27, 3.57, 0, 0.14);
    t.box("cover", 1.4, 1.62, 3.52, 3.6, -0.05, 0.05);
    run(t, "pipe", [[1.4, 3.54, -0.14], [1.48, 3.3, -0.3], [1.5, 3.28, -0.48], [1.58, 3.5, -0.68], [1.6, 3.68, -0.78]], 0.01, 4);
  });
  m.scope("numbers", () => t.endPlate(1, 1.43, 2.665, NUMBER, 0.125));
  m.scope("warning plate", () => {
    t.box("plateText", 1.475, 1.5, 2.43, 2.57, -0.035, 0.035);
    t.box("red", 1.47, 1.475, 2.45, 2.55, -0.012, 0.012);
  });
  m.scope("apron", () => {
    // the sheet from under the smokebox down to its lip over the front deck
    const rows: Vec3[] = [[1.78, 2.17, 0.47], [1.6, 1.95, 0.5], [1.42, 1.8, 0.56], [1.22, 1.735, 0.63]];
    for (let i = 0; i + 1 < rows.length; i++) {
      const a = rows[i]!, b = rows[i + 1]!;
      m.slab("cover", [at(t, a[0], a[1], -a[2]), at(t, b[0], b[1], -b[2]), at(t, b[0], b[1], b[2]), at(t, a[0], a[1], a[2])], [0, -0.02, 0]);
    }
    t.cylX("pipe", 1.38, 1.62, 0, 2.05, 0.05, 8);
    // on two stays from the deck
    for (const s of [-1, 1]) t.sideBox("cover", s, 1.3, 1.38, 1.22, 1.76, 0.46, 0.52);
  });
}

function preheater(t: Steam): void {
  t.m.scope("mixing preheater", () => {
    // a flat-topped box across the smokebox, its sides running down tangent to it, its front leaning back
    const f = 1.76, x0 = 1.95, x1 = 3.0, top = 4.17, w = 0.42, foot = 0.72, y = 3.56;
    quad(t, "smokebox", [[f, y, -foot], [f, y, foot], [x0, top, w], [x0, top, -w]], [1, 0.3, 0]);
    quad(t, "smokebox", [[x1, y, -foot], [x1, y, foot], [x1, top, w], [x1, top, -w]], [-1, 0, 0]);
    for (const s of [-1, 1]) quad(t, "door", [[f, y, s * foot], [x1, y, s * foot], [x1, top, s * w], [x0, top, s * w]], [0, 0.45, s]);
    // the lid with its flange bolts, and the straps down the sides
    t.box("edge", x0 - 0.03, x1 + 0.03, top, top + 0.035, -w - 0.035, w + 0.035);
    for (const z of [-0.4, -0.3, 0.3, 0.4]) t.box("pipe", x0 - 0.02, x0 + 0.05, top + 0.035, top + 0.08, z - 0.02, z + 0.02);
    for (const s of [-1, 1]) {
      for (const x of [2.2, 2.5, 2.8]) t.sideBox("pipe", s, x - 0.02, x + 0.02, top + 0.035, top + 0.07, 0.38, 0.42);
      for (const x of [2.12, 2.72]) run(t, "edge", [[x, top, s * (w + 0.005)], [x, y + 0.02, s * (foot + 0.005)]], 0.018, 4);
    }
  });
  t.m.scope("preheater pipes", () => {
    // down the smokebox's flanks behind the deflectors to the cylinders
    for (const s of [-1, 1]) {
      run(t, "pipe", [[1.95, 3.58, s * 0.8], [1.95, 3.5, s * 1.03], [1.95, 2.82, s * 1.05], [2.1, 2.5, s * 0.84], [2.3, 2.3, s * 0.6]], 0.042, 6);
    }
  });
}

/** The deflector's section [|z|, y] from its upper edge, turned in to the smokebox, to its curled foot; its ends' inset at each level rounds the corners. */
export const DEFLECTOR = { x0: 0.77, x1: 3.3, levels: [[1.15, 3.66, 0.07], [1.25, 3.56, 0.015], [1.345, 3.38, 0], [1.41, 3.17, 0], [1.43, 2.98, 0], [1.41, 2.8, 0], [1.35, 2.68, 0.01], [1.25, 2.6, 0.03], [1.13, 2.57, 0.08]] as Vec3[] };

function deflectors(t: Steam): void {
  const L = DEFLECTOR.levels;
  const [x0, x1] = [DEFLECTOR.x0, DEFLECTOR.x1];
  const th = 0.022;
  t.m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      // the inner skin, set in along the section's normal
      const inner = L.map((p, i): Pt => {
        const a = L[Math.max(0, i - 1)]!, b = L[Math.min(L.length - 1, i + 1)]!;
        const dz = b[0] - a[0], dy = b[1] - a[1], k = Math.hypot(dz, dy);
        return [p[0] + (dy / k) * th, p[1] - (dz / k) * th];
      });
      for (let i = 0; i + 1 < L.length; i++) {
        const a = L[i]!, b = L[i + 1]!, c = inner[i]!, d = inner[i + 1]!;
        const n: Vec3 = [0, b[0] - a[0], s * (a[1] - b[1])];
        const [fa, fb, ra, rb] = [x0 + a[2], x0 + b[2], x1 - a[2], x1 - b[2]];
        quad(t, "sheet", [[fa, a[1], s * a[0]], [ra, a[1], s * a[0]], [rb, b[1], s * b[0]], [fb, b[1], s * b[0]]], n);
        quad(t, "smokebox", [[fa, c[1], s * c[0]], [ra, c[1], s * c[0]], [rb, d[1], s * d[0]], [fb, d[1], s * d[0]]], [0, -n[1], -n[2]]);
        quad(t, "edge", [[fa, a[1], s * a[0]], [fb, b[1], s * b[0]], [fb, d[1], s * d[0]], [fa, c[1], s * c[0]]], [1, 0, 0]);
        quad(t, "edge", [[ra, a[1], s * a[0]], [rb, b[1], s * b[0]], [rb, d[1], s * d[0]], [ra, c[1], s * c[0]]], [-1, 0, 0]);
      }
      for (const i of [0, L.length - 1]) {
        const a = L[i]!, c = inner[i]!;
        quad(t, "edge", [[x0 + a[2], a[1], s * a[0]], [x1 - a[2], a[1], s * a[0]], [x1 - a[2], c[1], s * c[0]], [x0 + a[2], c[1], s * c[0]]], [0, i === 0 ? 1 : -1, i === 0 ? 0 : -s]);
      }
      // the stays from the smokebox
      for (const x of [1.72, 3.0]) {
        run(t, "edge", [[x, 3.5, s * 0.78], [x, 3.53, s * 1.24]], 0.02, 4);
        run(t, "edge", [[x, 2.76, s * 0.87], [x, 2.7, s * 1.35]], 0.024, 4);
      }
      // the stiffeners on the inside
      for (const x of [1.5]) run(t, "edge", [[x, 3.36, s * 1.31], [x, 2.98, s * 1.4], [x, 2.7, s * 1.33]], 0.016, 4);
    }
  });
}

/** Chimney, bell, sand boxes, steam dome, valves and whistle along the boiler's top. */
function boilerTop(t: Steam): void {
  const m = t.m;
  m.scope("chimney", () => {
    const [x, top] = [3.33, 4.47];
    m.emit("smoke", at(t, x, top, 0), 0.27);
    const rows: Pt[] = [[3.82, 0.35], [4.0, 0.285], [4.4, 0.29], [4.42, 0.315], [top, 0.315]];
    for (let i = 0; i + 1 < rows.length; i++) m.loft("smokebox", ngon(16, rows[i]![1], 0, t.X(x), 0), rows[i]![0], ngon(16, rows[i + 1]![1], 0, t.X(x), 0), rows[i + 1]![0], i === rows.length - 2);
    t.cylY("opening", x, 0, top - 0.02, top + 0.004, 0.27, 14);
  });
  m.scope("bell", () => {
    const x = 4.12;
    t.cylY("cover", x, 0, 3.88, 3.95, 0.17, 10);
    m.loft("pipe", ngon(10, 0.155, 0, t.X(x), 0), 3.95, ngon(10, 0.115, 0, t.X(x), 0), 4.12, false);
    m.loft("pipe", ngon(10, 0.115, 0, t.X(x), 0), 4.12, ngon(10, 0.04, 0, t.X(x), 0), 4.19, true);
  });
  m.scope("feed valves", () => {
    t.box("cover", 4.38, 4.62, 3.85, 4.0, -0.16, 0.16);
    for (const s of [-1, 1]) {
      // the valve on the boiler's shoulder with its handwheel
      t.sideBox("pipe", s, 4.84, 5.08, 3.72, 3.98, 0.3, 0.52);
      t.cylY("pipe", 4.96, s * 0.41, 3.98, 4.08, 0.05, 6);
    }
    // to the engine's right down into the reservoir's pipes, to its left back along the boiler to the cab
    run(t, "pipe", [[4.86, 3.8, 0.48], [4.55, 3.76, 0.58], [4.42, 3.6, 0.76], [4.4, 3.03, 0.92], [4.42, 2.7, 0.86]], 0.045, 5);
    run(t, "pipe", [[4.86, 3.8, -0.48], [4.74, 3.62, -0.72], [4.74, 3.06, -0.93], [5.0, 2.94, -0.94], [9.2, 2.72, -0.95], [11.1, 2.62, -1.07], [11.5, 2.24, -1.09]], 0.045, 5);
  });
  m.scope("sand boxes", () => {
    for (const x of [5.77, 7.975]) {
      const [a, b] = x < 6 ? [5.27, 6.27] : [7.54, 8.41];
      // square casings with a chamfered shoulder and a round lid
      t.section("paint", a, b, mirrored([[0.6, 3.55], [0.6, 4.03], [0.5, 4.13], [0, 4.13]]));
      t.cylY("cover", x, 0, 4.12, 4.165, 0.3, 14);
      for (const s of [-1, 1]) {
        t.sideBox("plateText", s, x < 6 ? 5.6 : 8.24, x < 6 ? 5.65 : 8.29, 3.88, 4.0, 0.59, 0.606);
        t.sideBox("cover", s, x - 0.22, x + 0.22, 3.64, 3.72, 0.6, 0.66);
        // the sand pipes down the boiler's flank
        for (const dx of [-0.13, 0, 0.13]) run(t, "pipe", [[x + dx, 3.66, s * 0.65], [x + dx, 3.4, s * 0.81], [x + dx, 3.0, s * 0.9], [x + dx * 0.8, 2.22, s * 0.92]], 0.016, 3);
      }
    }
  });
  m.scope("steam dome", () => {
    const x = 6.92;
    m.loft("paint", ngon(16, 0.46, 0, t.X(x), 0), 3.6, ngon(16, 0.44, 0, t.X(x), 0), 4.17, false);
    m.loft("paint", ngon(16, 0.44, 0, t.X(x), 0), 4.17, ngon(16, 0.38, 0, t.X(x), 0), 4.215, true);
    // the steam pipe looping over the box behind it
    for (const z of [-0.2, 0.2]) run(t, "pipe", [[7.3, 3.9, z], [7.38, 4.17, z], [7.6, 4.19, z]], 0.03, 5);
  });
  m.scope("safety valves", () => {
    for (const z of [-0.16, 0.16]) {
      t.cylY("cover", 8.93, z, 3.84, 4.05, 0.07, 8);
    }
    t.cylY("band", 10.95, 0.12, 3.88, 4.08, 0.05, 8);
  });
}

/** Rails, pipes, pads and wash-out plugs along the boiler's flanks. */
function boilerSides(t: Steam): void {
  const m = t.m;
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      run(t, "steel", [[4.05, 3.2, s * 0.94], [9.2, 3.17, s * 0.95], [9.5, 3.16, s * 1.04], [11.8, 3.12, s * 1.06]], 0.018, 4);
      for (const x of [4.4, 5.9, 7.3, 8.7]) t.sideBox("steel", s, x - 0.015, x + 0.015, 3.17, 3.2, 0.82, 0.93);
      for (const x of [9.9, 11.3]) t.sideBox("steel", s, x - 0.015, x + 0.015, 3.12, 3.15, 0.92, 1.04);
      // the rail along the firebox's crown
      run(t, "steel", [[9.35, 3.93, s * 0.42], [11.8, 3.93, s * 0.42]], 0.016, 4);
      for (const x of [9.4, 10.6]) t.sideBox("steel", s, x - 0.015, x + 0.015, 3.8, 3.93, 0.4, 0.43);
    }
  });
  m.scope("boiler pipes", () => {
    for (const s of [-1, 1]) {
      run(t, "pipe", [[5.1, 3.86, s * 0.5], [6.6, 3.7, s * 0.65], [9.3, 3.62, s * 0.74], [11.8, 3.62, s * 0.82]], 0.022, 4);
      run(t, "pipe", [[6.55, 3.45, s * 0.8], [8.65, 3.41, s * 0.83]], 0.024, 4);
      run(t, "pipe", [[6.55, 3.78, s * 0.56], [6.55, 3.45, s * 0.8], [6.62, 3.1, s * 0.91], [6.9, 3.04, s * 0.92]], 0.022, 4);
      // the small steps standing off the flank
      for (const x of [5.62, 7.95]) {
        t.sideBox("cover", s, x - 0.36, x + 0.36, 3.27, 3.3, 0.8, 1.08);
        t.sideBox("cover", s, x - 0.2, x + 0.2, 3.03, 3.27, 0.8, 0.94);
      }
    }
  });
  m.scope("wash-out plugs", () => {
    const stud = (x: number, y: number, z: number, r: number, k: number, n: number) => {
      const h = Math.hypot(z, y - BY);
      m.rod("edge", at(t, x, y, z), at(t, x, y + ((y - BY) / h) * k, z + (z / h) * k), r, n);
    };
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) stud(9.42 + i * 0.41, 3.6, s * 0.72, 0.075, 0.09, 4);
      stud(4.91, 3.4, s * flank(BR, 3.4), 0.12, 0.035, 8);
      stud(8.89, 3.49, s * flank(BR, 3.49), 0.12, 0.035, 8);
    }
  });
}

/** What stands on the running board: the air reservoir and air pump to the right, the feed pump and its pipes to the left; the reverser. */
function boardFittings(t: Steam): void {
  const m = t.m;
  m.scope("air reservoir", () => {
    const [z, y, r] = [1.18, 2.48, 0.245];
    cone(t, "sheet", 5.45, r, 3.48, r, z, y, 12, false);
    cone(t, "sheet", 3.48, r, 3.41, r * 0.7, z, y, 12, true);
    cone(t, "sheet", 5.52, r * 0.7, 5.45, r, z, y, 12, true);
    for (const x of [3.85, 5.1]) t.cylX("edge", x - 0.02, x + 0.02, z, y, r + 0.008, 12, false);
    for (const x of [3.85, 5.1]) t.box("cover", x - 0.06, x + 0.06, RB, 2.3, z - 0.2, z + 0.2);
  });
  m.scope("air pump", () => {
    const [x, z] = [7.2, 1.17];
    t.cylY("cover", x, z, RB, 2.8, 0.225, 10);
    for (const y of [2.27, 2.68]) t.cylY("band", x, z, y, y + 0.06, 0.24, 10);
    t.cylY("pipe", x, z, 2.8, 2.9, 0.12, 8);
    t.box("pipe", x + 0.1, x + 0.36, 2.72, 2.88, z - 0.1, z + 0.06);
    t.box("cover", x - 0.42, x - 0.26, RB, 2.76, z - 0.14, z + 0.1);
    t.cylY("cover", x, z, 1.52, 2.14, 0.17, 10);
    under(t, "cover", x, z, 1.52, 0.17, 10);
    for (const y of [1.58, 1.74, 1.9]) t.cylY("pipe", x, z, y, y + 0.05, 0.225, 10);
    run(t, "pipe", [[x - 0.2, 2.6, z], [x - 0.55, 2.52, z - 0.02], [x - 0.75, 2.3, z - 0.05], [5.6, 2.27, z - 0.05]], 0.035, 5);
  });
  m.scope("feed pump", () => {
    for (const x of [6.95, 7.38]) {
      t.cylY("cover", x, -1.18, 1.52, 2.12, 0.15, 8);
      under(t, "cover", x, -1.18, 1.52, 0.15, 8);
      t.cylY("cover", x, -1.18, RB, 2.76, 0.14, 8);
      t.cylY("pipe", x, -1.18, 1.86, 1.92, 0.18, 8);
      t.cylY("band", x, -1.18, 2.56, 2.6, 0.15, 8);
      t.cylY("steel", x, -1.18, 2.76, 2.88, 0.05, 6);
    }
    t.box("pipe", 7.0, 7.33, 2.3, 2.7, -1.26, -1.08);
    // the pipes forward along the board, on their props
    for (const [y, z] of [[2.62, -1.14], [2.4, -1.18]] as Pt[]) run(t, "pipe", [[6.9, y, z], [4.1, y + 0.05, z], [3.55, y + 0.12, z + 0.16]], 0.036, 5);
    for (const x of [4.2, 5.4]) t.box("cover", x - 0.03, x + 0.03, RB, 2.7, -1.2, -1.12);
  });
  m.scope("reverser", () => {
    for (const s of [-1, 1]) t.sideBox("cover", s, 11.4, CAB0, 2.33, 2.74, 1.0, 1.3);
    run(t, "steel", [[11.4, 2.52, 1.17], [9.5, 2.24, 1.17]], 0.028, 5);
    t.box("cover", 8.28, 8.68, RB, 2.6, 1.02, 1.12);
  });
}

// --- under the running board ---

function board(t: Steam): void {
  const m = t.m;
  m.scope("board front", () => {
    for (const s of [-1, 1]) m.slab("red", [at(t, 3.17, 2.14, s * 0.9), at(t, 3.17, 2.14, s * 1.44), at(t, 3.17, 2.05, s * 1.44), at(t, 3.17, 1.86, s * 1.12), at(t, 3.17, 1.86, s * 0.9)], [-0.03, 0, 0]);
  });
  m.scope("motion girder", () => {
    for (const s of [-1, 1]) {
      // the channel from the steam chest back to the link's bracket, its web set in
      t.sideBox("red", s, 3.17, 5.3, 1.76, 1.8, 1.24, 1.4);
      t.sideBox("red", s, 3.17, 5.3, 1.6, 1.64, 1.24, 1.4);
      t.sideBox("red", s, 3.17, 5.3, 1.64, 1.76, 1.24, 1.3);
      for (const x of [3.6, 4.05, 4.6]) t.sideBox("red", s, x - 0.06, x + 0.06, 1.8, 2.06, 1.28, 1.34);
      // the bracket, a triangular casting outside the link
      plate(t, "red", s, [[5.3, 1.9], [5.42, 1.9], [5.8, 1.45], [5.8, 1.38], [5.3, 1.38]], 1.24, 1.34);
      t.sideBox("red", s, 5.3, 5.4, 1.9, 2.08, 1.24, 1.34);
      t.sideBox("cover", s, 5.62, 5.79, 1.45, 1.8, 1.245, 1.3);
      // the upright holding the slide bar's end
      t.sideBox("red", s, 5.2, 5.28, 0.34, 1.6, 1.25, 1.32);
      t.sideBox("red", s, 5.2, 5.28, 1.0, 1.07, 1.02, 1.25);
    }
  });
  m.scope("air tanks", () => {
    for (const s of [-1, 1]) {
      t.cylX("red", 9.88, 10.8, s * 1.18, 1.86, 0.17, 12);
      for (const x of [10.02, 10.66]) t.cylX("frame", x - 0.02, x + 0.02, s * 1.18, 1.86, 0.178, 12, false);
      t.cylX("red", 11.0, 11.26, s * 1.18, 1.92, 0.1, 8);
      // the domed end of the tank lying across the frames
      const ring = (r: number) => ngon(12, r, 0, t.X(8.85), 1.62);
      const rows: Pt[] = [[0.6, 0.25], [1.2, 0.25], [1.31, 0.19], [1.36, 0.08]];
      for (let i = 0; i + 1 < rows.length; i++) {
        const a = rows[i]!, b = rows[i + 1]!;
        if (s > 0) m.sweep("red", "z", ring(a[1]), a[0], ring(b[1]), b[0], i === 2);
        else m.sweep("red", "z", ring(b[1]), -b[0], ring(a[1]), -a[0], i === 2);
      }
      // sand and brake pipes in the gap over the frames
      run(t, "pipe", [[5.9, 1.95, s * 0.9], [8.4, 1.92, s * 0.9], [9.4, 1.7, s * 0.9], [11.6, 1.7, s * 0.9]], 0.03, 5);
      run(t, "red", [[8.2, 2.05, s * 1.36], [11.3, 2.05, s * 1.36]], 0.014, 4);
      t.sideBox("mark", s, 5.18, 5.28, 2.0, 2.09, 1.4, 1.452);
    }
  });
  m.scope("brake rigging", () => {
    for (const s of [-1, 1]) for (const x of [5.325, 6.975, 8.625, 10.275]) {
      // brake hangers between the wheels, before the frames' red
      t.sideBox("frame", s, x - 0.05, x + 0.05, 0.3, 1.36, 0.62, 0.72);
    }
  });
}

function frontEnd(t: Steam): void {
  const m = t.m;
  m.scope("front draw gear", () => drawGear(t, 1, 0));
  m.scope("front frames", () => {
    for (const s of [-1, 1]) {
      // the frames' tall front end between the beam and the cylinders, arched over the pony truck
      plate(t, "red", s, [[0.88, 1.2], [1.1, 1.36], [2.36, 1.36], [2.36, 1.0], [0.88, 1.0]], 0.52, 0.6);
      plate(t, "red", s, [[0.98, 1.0], [1.62, 1.0], [1.5, 0.8], [1.12, 0.79]], 0.52, 0.6);
      t.sideBox("red", s, 0.95, 2.36, 1.05, 1.08, 0.6, 0.7);
      for (let i = 0; i < 7; i++) for (const y of [1.29]) { const u = 1.14 + i * 0.17; quad(t, "frame", [[u, y, s * 0.604], [u + 0.035, y, s * 0.604], [u + 0.035, y + 0.035, s * 0.604], [u, y + 0.035, s * 0.604]], [0, 0, s]); }
      // the mudguard over the pony wheel
      const arc = (k: number): Pt => { const a = ((38 + k * 26) * Math.PI) / 180; return [LEAD - 0.52 * Math.cos(a), 0.43 + 0.55 * Math.sin(a)]; };
      for (let k = 0; k < 4; k++) {
        const a = arc(k), b = arc(k + 1);
        m.slab("red", [at(t, a[0], a[1], s * 0.6), at(t, b[0], b[1], s * 0.6), at(t, b[0], b[1], s * 0.95), at(t, a[0], a[1], s * 0.95)], [0, 0.015, 0]);
      }
      // the rail guard ahead of it
      plate(t, "red", s, [[1.24, 0.8], [1.42, 0.8], [1.36, 0.42], [1.24, 0.42]], 0.72, 0.78);
      plate(t, "red", s, [[1.24, 0.42], [1.36, 0.42], [1.27, 0.12], [1.17, 0.12]], 0.72, 0.78);
      t.sideBox("red", s, 1.2, 1.44, 0.79, 0.86, 0.56, 0.78);
      // the red braces inside
      run(t, "red", [[1.05, 1.24, s * 0.52], [1.75, 1.6, s * 0.5]], 0.025, 4);
      // the marker staffs with their knobs
      run(t, "cover", [[0.74, 1.2, s * 1.0], [0.74, 1.84, s * 1.0]], 0.018, 5);
      t.cylY("cover", 0.74, s * 1.0, 1.84, 1.9, 0.035, 6);
    }
  });
  m.scope("front deck", () => {
    t.box("cover", 0.88, 2.3, 1.19, 1.215, -0.51, 0.51);
    for (const s of [-1, 1]) {
      t.sideBox("cover", s, 1.5, 1.85, 1.215, 1.42, 0.3, 0.46);
      t.sideBox("pipe", s, 1.56, 1.64, 1.42, 1.52, 0.34, 0.42);
      // the lamps' feet
      t.sideBox("cover", s, 0.94, 1.06, 1.2, 1.32, 0.72, 0.94);
    }
    // the stretcher under the smokebox with its oval opening, the saddle behind it
    t.box("smokebox", 2.1, 3.1, 1.0, 2.25, -0.5, 0.5);
    const hole = ngon(14, 1, 0, 0, 0).map((p): Vec3 => at(t, 2.094, 1.56 + p[1] * 0.17, p[0] * 0.27));
    m.slab("opening", hole, [-0.02, 0, 0]);
  });
  // the stretcher across the frames behind the beam
  m.scope("front stretcher", () => t.box("frame", 1.02, 1.08, 0.6, 1.0, -0.52, 0.52));
  m.scope("lamps", () => { for (const s of [-1, 1]) lamp(t, 1, 0.92, 1.45, s * 0.83, 0.14); });
  m.scope("steam pipe casings", () => {
    // broad flat casings slanting from the smokebox out to the steam chests
    for (const s of [-1, 1]) {
      const sec: Pt[] = [[s * 0.5, 2.25], [s * 0.76, 1.6], [s * 1.13, 1.72], [s * 1.13, 1.9], [s * 0.86, 2.78]];
      t.section("cylinder", 2.76, 3.22, sec);
    }
  });
}

/** Cylinder, piston valve and steam chest in one tall black block (on the engine's turning unit). */
function cylinderBlock(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }, X: (x: number) => number): void {
  const [a, b] = [X(3.35), X(2.4)];
  const cyl = (mt: string, x0: number, x1: number, y: number, r: number, n: number, z: number, ends: boolean) => {
    const ring = ngon(n, r, Math.PI / n, z, y);
    m.sweep(mt, "x", ring, X(x1), ring, X(x0), false);
    if (!ends) return;
    // the end away from the block alone; the other is buried
    const front = x0 < 2.4;
    const cap: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) for (const q of [ring[0]!, ring[i]!, ring[i + 1]!]) cap.push([X(front ? x0 : x1), q[1], q[0]]);
    m.facets(mt, cap, [front ? 1 : -1, 0, 0]);
  };
  // the lagged block: upright sides, its foot rounded in toward the rails
  const half: Pt[] = [[0.62, 1.3], [1.45, 1.3], [1.45, 0.86], [1.415, 0.64], [1.32, 0.45], [1.18, 0.33], [1.0, 0.27], [0.84, 0.29], [0.62, 0.5]];
  const sec = half.map((p): Pt => [s * p[0], p[1]]);
  m.sweep("cylinder", "x", sec, a, sec, b);
  // the front and rear covers with their bolts
  cyl("cover", 2.32, 2.4, c.y, 0.4, 20, s * 1.05, true);
  cyl("cylinder", 2.27, 2.32, c.y, 0.3, 18, s * 1.05, true);
  cyl("cover", 3.35, 3.42, c.y, 0.36, 16, s * 1.05, true);
  const bolts: Vec3[] = [];
  for (let k = 0; k < 14; k++) {
    const w = ((k + 0.5) / 14) * Math.PI * 2;
    const [y, z, d] = [c.y + 0.355 * Math.sin(w), s * (1.05 + 0.355 * Math.cos(w)), 0.017];
    for (const q of [[-d, -d], [d, -d], [d, d], [-d, -d], [d, d], [-d, d]] as Pt[]) bolts.push([X(2.314), y + q[1], z + q[0]]);
  }
  m.facets("steel", bolts, [1, 0, 0]);
  // the tail rod's tube over the pony wheel, the rear gland
  cyl("cover", 2.15, 2.27, c.y, 0.12, 10, s * CYL.z, true);
  cyl("cylinder", 1.32, 2.15, c.y, 0.068, 10, s * CYL.z, true);
  cyl("rod", 3.42, 3.95, c.y, 0.052, 6, s * CYL.z, true);
  // the piston valve's chest through the block, its heads and tail
  cyl("cylinder", 2.26, 3.5, CYL.valve, 0.19, 12, s * CYL.z, false);
  cyl("cover", 2.2, 2.26, CYL.valve, 0.215, 12, s * CYL.z, true);
  cyl("cover", 2.0, 2.2, CYL.valve, 0.07, 8, s * CYL.z, true);
  cyl("cover", 3.5, 3.56, CYL.valve, 0.215, 12, s * CYL.z, true);
  cyl("cover", 3.56, 3.78, CYL.valve, 0.06, 8, s * CYL.z, true);
  // the square steam chest on top, a seam round it and its hasp
  const [z0, z1] = s > 0 ? [0.9, 1.45] : [-1.45, -0.9];
  const box = (mt: string, x0: number, x1: number, y0: number, y1: number, u0: number, u1: number) => m.sweep(mt, "x", [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], X(x1), [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], X(x0));
  box("cylinder", 2.5, 3.18, 1.28, 1.88, z0, z1);
  box("cover", 2.48, 3.19, 1.88, 1.91, z0 - 0.015, z1 + 0.015);
  box("cover", 2.4, 3.35, 1.3, 1.33, s > 0 ? 0.7 : -1.462, s > 0 ? 1.462 : -0.7);
  box("pipe", 2.8, 2.88, 1.52, 1.66, s > 0 ? 1.45 : -1.465, s > 0 ? 1.465 : -1.45);
  // the plate frame's foot, which the kit leaves open
  const [f0, f1] = [X(11.88), X(2.4)];
  m.facets("frame", [[f0, 0.45, s * 0.52], [f1, 0.45, s * 0.52], [f1, 0.45, s * 0.6], [f0, 0.45, s * 0.52], [f1, 0.45, s * 0.6], [f0, 0.45, s * 0.6]], [0, -1, 0]);
  // the slide bar over the crosshead, bolted to the cover and the upright
  const [g0, g1] = s > 0 ? [0.98, 1.17] : [-1.17, -0.98];
  box("steel", 3.4, 5.26, 0.86, 0.94, g0, g1);
  box("cover", 5.11, 5.31, 0.84, 1.09, s > 0 ? 1.0 : -1.235, s > 0 ? 1.235 : -1.0);
}

// --- the cab ---

/** The cab's right half section: upright sides to the eaves at 3.68 m, a round roof up to 4.15 m. */
const CAB_HALF: Pt[] = [[1.47, 1.63], [1.47, 3.68], [1.34, 3.9], [1.05, 4.04], [0.6, 4.12], [0, 4.15]];
const CAB_SEC: Pt[] = mirrored(CAB_HALF);

function cabParts(t: Steam): void {
  const m = t.m;
  m.scope("cab sides", () => {
    for (const s of [-1, 1]) {
      // the lower sheet stands proud under the belt rails
      t.sideBox("cab", s, CAB0 + 0.02, 13.62, 1.66, 2.64, 1.46, 1.485);
      for (const y of [2.67, 2.73]) t.sideBox("edge", s, CAB0 + 0.02, 13.62, y, y + 0.025, 1.46, 1.49);
      // the open entrance between the side sheet and the rear pillar, its grab rails
      t.sidePanel(CAB_SEC, "opening", s, 13.7, 14.28, 1.72, 3.55);
      for (const x of [13.66, 14.33]) run(t, "steel", [[x, 1.9, s * 1.5], [x, 3.0, s * 1.5]], 0.015, 4);
      // the sliding window's frame, middle bar and the wind shields either side
      t.sideBox("edge", s, 12.62, 13.62, 3.56, 3.61, 1.46, 1.49);
      t.sideBox("edge", s, 13.1, 13.14, 2.8, 3.56, 1.46, 1.486);
      for (const x of [12.62, 13.58]) t.sideBox("edge", s, x, x + 0.04, 2.755, 3.56, 1.46, 1.5);
      m.scope("numbers", () => painted(t, NUMBER, [t.X(12.72), 1.9, s * 1.489], [s, 0, 0], [0, 0, s], 0.17));
      // the owner's name, too small to read, over it
      t.sideBox("plateText", s, 12.42, 13.02, 2.33, 2.37, 1.48, 1.488);
    }
  });
  m.scope("cab front windows", () => {
    // the rebuild's oval windows either side of the boiler
    for (const s of [-1, 1]) {
      disc(t, "edge", 1, CAB0 - 0.005, s * 1.2, 3.3, 0.285, 12, 0.72);
      disc(t, "glass", 1, CAB0 - 0.012, s * 1.2, 3.3, 0.24, 12, 0.72);
    }
  });
  m.scope("cab roof vent", () => {
    t.box("cover", 12.1, 12.85, 4.16, 4.27, -0.36, 0.36);
    t.box("edge", 12.05, 12.9, 4.27, 4.29, -0.4, 0.4);
    t.box("roof", 13.1, 13.7, 4.17, 4.23, -0.3, 0.3);
  });
  m.scope("cab rear", () => {
    // the open rear with the backhead's gauges and fire door
    t.endPanel("opening", -1, CAB1, -1.3, 1.3, 1.72, 3.5);
    t.cylX("cover", CAB1, CAB1 + 0.03, 0, 2.35, 0.24, 12);
    for (const z of [-0.3, 0, 0.3]) {
      t.cylX("band", CAB1, CAB1 + 0.03, z, 3.1, 0.09, 8);
      disc(t, "plateText", -1, CAB1 + 0.034, z, 3.1, 0.07, 8);
    }
  });
  m.scope("cab underframe", () => {
    for (const s of [-1, 1]) {
      quad(t, "frame", [[11.92, 0.45, s * 0.52], [14.21, 0.45, s * 0.52], [14.21, 0.45, s * 0.6], [11.92, 0.45, s * 0.6]], [0, -1, 0]);
      // the board's red edge drops ahead of the cab and runs on under it
      t.sideBox("red", s, 11.3, 11.42, 1.24, 2.07, 1.36, 1.445);
      t.sideBox("red", s, 11.42, CAB1, 1.53, 1.625, 1.36, 1.46);
      t.sideBox("red", s, 11.42, 13.66, 1.24, 1.33, 1.36, 1.445);
      for (const x of [12.5, 13.58]) t.sideBox("red", s, x, x + 0.07, 1.33, 1.53, 1.37, 1.43);
      // steps to the entrance
      for (const x of [13.7, 14.27]) t.sideBox("red", s, x - 0.02, x + 0.02, 0.75, 1.53, 1.24, 1.42);
      for (const y of [0.78, 1.06, 1.34]) t.sideBox("steel", s, 13.72, 14.25, y, y + 0.03, 1.18, 1.44);
      // the ash pan's red side doors and foot
      t.sideBox("frame", s, 12.45, 13.15, 0.42, 1.06, 0.62, 0.98);
      plate(t, "red", s, [[12.4, 0.2], [13.2, 0.2], [13.1, 0.42], [12.5, 0.42]], 0.7, 1.06);
      t.sideBox("opening", s, 12.62, 12.98, 0.27, 0.32, 1.055, 1.065);
      // the feed water pipe back to the tender
      run(t, "cover", [[9.6, 1.55, s * 1.12], [10.5, 1.28, s * 1.22], [12.3, 1.18, s * 1.24], [13.4, 1.14, s * 1.2], [13.55, 0.7, s * 1.1], [14.3, 0.62, s * 1.0]], 0.045, 5);
      t.sideBox("frame", s, 11.9, 14.2, 0.62, 1.19, 0.6, 0.66);
    }
  });
}

function engineExtras(t: Steam): void {
  boiler(t);
  smokeboxFront(t);
  preheater(t);
  deflectors(t);
  boilerTop(t);
  boilerSides(t);
  boardFittings(t);
  board(t);
  frontEnd(t);
  cabParts(t);
  tailLamps(t, END - 0.3);
  // the short draw gear to the tender
  t.m.scope("rear draw gear", () => {
    t.box("beam", END - 0.46, END - 0.3, 0.86, 1.2, -1.13, 1.13);
    t.box("cover", END - 0.3, END - 0.08, 0.98, 1.1, -0.06, 0.06);
    for (const z of [-BUFFER_Z, BUFFER_Z]) {
      t.cylX("cover", END - 0.3, END - 0.05, z, BUFFER_Y, 0.1, 8);
      t.cylX("cover", END - 0.05, END, z, BUFFER_Y, 0.2, 12);
    }
  });
}

/** The pony truck's frame between its wheels. */
function ponyTruck(t: Steam): void {
  for (const s of [-1, 1]) t.sideBox("frame", s, LEAD - 0.5, LEAD + 0.36, 0.32, 0.62, 0.5, 0.58);
  t.box("frame", LEAD - 0.52, LEAD - 0.42, 0.36, 0.6, -0.5, 0.5);
}

function engine(): LocoSpec {
  const mid = END / 2;
  return {
    title: "DR 52",
    palette: PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false, y0: 0.86, y1: 1.2, length: [0.62, 0.3], half: 1.13 },
    runningBoard: { profile: [[3.15, RB], [CAB0 + 0.02, RB]], half: BOARD_HALF, valance: 0.07, valanceMat: "red" },
    frame: { x0: 2.3, x1: END - 0.32, top: 1.36 },
    cab: { x0: CAB0, x1: CAB1, half: CAB_HALF, roofY: 3.68, mat: "cab", windows: [{ x0: 12.66, x1: 13.58, y0: 2.78, y1: 3.56 }] },
    bogies: [{ x0: LEAD - 0.5, x1: LEAD + 0.5, y: 0.45, own: true }],
    drawOnTruckFrame: ponyTruck,
    gear: {
      // 52 8154's pony wheels are discs
      wheels: [{ x: LEAD, d: 0.85, spokes: 0 }, ...COUPLED.map((x) => ({ x, d: 1.4, spokes: 14 }))],
      // two cylinders 600 x 660 mm behind the pony truck; the main rods drive the third coupled axle
      engines: [{
        coupled: [1, 2, 3, 4, 5], main: 3, crank: 0.33, phase: -2.4, valveGear: true,
        cylinder: { x0: CYL.x0, x1: 3.75, y: CYL.y, r: 0.42 },
        trunnion: { x: 5.6, y: 1.42, foot: 0.44 }, valve: { x: 3.95, y: CYL.valve },
      }],
      cylinderZ: CYL.z, reference: 1, wheelMaterial: "wheel", couplingMat: "rodRed", mainMat: "rodRed", eccentricMat: "rodRed", rodHalf: { coupling: 0.06, main: [0.075, 0.1] }, hubCap: "frame",
      cylinderMat: "cylinder", ownCylinders: true, ownGuides: true, outerFacesOnly: true, wheelBacks: true, carryingTyreMat: "tyre",
      cylinderDressing: (m, s, c) => cylinderBlock(m, s, c, (x) => mid - x),
    },
    extras: engineExtras,
  };
}

// --- the 2'2' T 30 tub tender: 8.425 m over its buffers, trucks 4.0 m apart with axles 1.9 m apart ---

const T_AXLES = [0.55, 2.45, 4.55, 6.45];
const T_END = 22.975 - END;
/** The tub: 3.0 m wide, its top at 2.9 m, its sides upright down to 2.3 m, then a round bottom down to 1.32 m. */
const TUB = { x0: 0.08, x1: 7.72, top: 2.9, side: 2.3, bottom: 1.32, half: 1.5, plan: 0.16 };
/** The coal box on the tub's front half: its foot, its sloping rear, its top 4.05 m. */
const COAL = { x0: 0.1, x1: 4.5, top1: 4.05, y: 4.05, foot: 1.2, half: 1.06 };

/** The tub's (z, y) section at source x: its ends drawn in at the corners. */
function tubSection(x: number): Pt[] {
  const T = TUB;
  const into = Math.min(x - T.x0, T.x1 - x);
  const k = into < T.plan ? T.plan - Math.sqrt(Math.max(0, T.plan * T.plan - (T.plan - into) * (T.plan - into))) : 0;
  const w = T.half - k;
  const yb = T.bottom + k;
  const right: Pt[] = [];
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2);
    right.push([w * Math.sin(a), T.side - (T.side - yb) * Math.cos(a)]);
  }
  right.push([w, T.top - 0.04], [w - 0.04, T.top]);
  const left = [...right].reverse().map((p): Pt => [-p[0], p[1]]);
  return [...right, ...left.slice(0, -1)].filter((p, i, all) => i === 0 || Math.abs(p[0] - all[i - 1]![0]) > 1e-9 || Math.abs(p[1] - all[i - 1]![1]) > 1e-9);
}

/** How far out the tub's skin is at height y. */
const tubAt = (y: number): number => y >= TUB.side ? TUB.half : TUB.half * Math.sqrt(1 - ((TUB.side - y) / (TUB.side - TUB.bottom)) ** 2);

function tub(t: Steam): void {
  const m = t.m;
  const T = TUB;
  const xs = [T.x0, T.x0 + 0.03, T.x0 + 0.08, T.x0 + 0.16, T.x1 - 0.16, T.x1 - 0.08, T.x1 - 0.03, T.x1];
  m.scope("tub", () => {
    for (let i = 0; i + 1 < xs.length; i++) m.sweep("tub", "x", tubSection(xs[i + 1]!), t.X(xs[i + 1]!), tubSection(xs[i]!), t.X(xs[i]!), false);
    for (const [x, e] of [[T.x0, 1], [T.x1, -1]] as Pt[]) m.slab("tub", tubSection(x).map((p): Vec3 => [t.X(x), p[1], p[0]]), [-e * 0.002, 0, 0]);
    // the seams between its sheets, and the angle along the top edge
    for (const s of [-1, 1]) {
      for (const x of [2.45, 4.9]) for (let i = 0; i < 6; i++) {
        const [y0, y1] = [1.5 + i * 0.22, 1.72 + i * 0.22];
        quad(t, "edge", [[x - 0.009, y0, s * (tubAt(y0) + 0.012)], [x + 0.009, y0, s * (tubAt(y0) + 0.012)], [x + 0.009, y1, s * (tubAt(y1) + 0.012)], [x - 0.009, y1, s * (tubAt(y1) + 0.012)]], [0, -0.3, s]);
      }
      t.sideBox("edge", s, 0.3, 7.5, T.top - 0.005, T.top + 0.03, 1.43, 1.47);
    }
  });
}

function tenderTop(t: Steam): void {
  const m = t.m;
  const C = COAL;
  m.scope("coal box", () => {
    const lower: Pt[] = [[t.X(C.x1), C.foot], [t.X(C.x0), C.foot], [t.X(C.x0), -C.foot], [t.X(C.x1), -C.foot]];
    const upper: Pt[] = [[t.X(C.top1), C.half], [t.X(C.x0), C.half], [t.X(C.x0), -C.half], [t.X(C.top1), -C.half]];
    m.loft("paint", lower, TUB.top - 0.02, upper, C.y, false);
    // the rim, and the stays along its foot
    for (const s of [-1, 1]) {
      t.sideBox("edge", s, C.x0 - 0.01, C.top1, C.y - 0.05, C.y + 0.015, C.half - 0.05, C.half + 0.025);
      for (const x of [0.54, 1.5, 2.5, 3.5]) {
        const out = C.foot - 0.14 * (0.42 / (C.y - TUB.top)) * 1;
        m.slab("edge", [at(t, x, TUB.top, s * (C.foot - 0.01)), at(t, x, TUB.top, s * (C.foot + 0.22)), at(t, x, TUB.top + 0.42, s * (out - 0.01))], [-0.035, 0, 0]);
      }
    }
    for (const x of [C.x0, C.top1]) t.box("edge", x - 0.02, x + 0.02, C.y - 0.05, C.y + 0.012, -C.half + 0.05, C.half - 0.05);
    // the locker and the step behind it
    t.box("paint", 4.2, 4.62, TUB.top, 3.6, -0.5, 0.5);
    t.box("cover", 4.62, 4.8, TUB.top, 3.1, -0.8, 0.8);
  });
  m.scope("coal", () => {
    const [y, half, rise] = [C.y - 0.06, C.half - 0.05, 0.16];
    t.section("coal", C.x0 + 0.05, C.top1 - 0.05, [[-half, y], [half, y], [half * 0.6, y + rise * 0.8], [0, y + rise], [-half * 0.6, y + rise * 0.8]]);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) {
      const x = C.x0 + 0.3 + i * 0.41 + (j % 2) * 0.12;
      const z = (j - 2) * half * 0.36 + ((i * 7 + j * 3) % 5 - 2) * 0.03;
      const r = 0.1 + ((i * 3 + j * 5) % 4) * 0.02;
      const h = y + rise * (1 - (Math.abs(z) / half) * 0.75);
      m.spire("coalLump", ngon(4, r, (i + j) * 0.7, t.X(x), z), h - 0.06, h + r * 0.45);
    }
  });
  m.scope("water filler", () => {
    t.box("cover", 5.6, 7.0, TUB.top, TUB.top + 0.1, -0.34, 0.34);
    t.box("edge", 5.56, 7.04, TUB.top + 0.1, TUB.top + 0.12, -0.38, 0.38);
  });
}

function tenderRear(t: Steam): void {
  const m = t.m;
  m.scope("rear locker", () => {
    // the tool locker across the rear, its lid sloping, two doors
    t.section("paint", 7.68, 8.05, [[-1.15, 1.24], [1.15, 1.24], [1.15, 2.02], [-1.15, 2.02]]);
    m.slab("edge", [at(t, 7.68, 2.06, -1.18), at(t, 8.08, 2.03, -1.18), at(t, 8.08, 2.03, 1.18), at(t, 7.68, 2.06, 1.18)], [0, 0.02, 0]);
    t.box("edge", 8.05, 8.058, 1.36, 1.94, -0.4, 0.4);
    t.box("paint", 8.058, 8.066, 1.38, 1.92, -0.38, -0.01);
    t.box("paint", 8.058, 8.066, 1.38, 1.92, 0.01, 0.38);
    for (const s of [-1, 1]) t.sideBox("cover", s, 7.66, 8.05, 1.2, 1.24, 0.95, 1.3);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) lamp(t, -1, 8.24, 1.47, s * 0.83, 0.14);
    lamp(t, -1, 7.7, 3.16, 0, 0.14);
    t.box("cover", 7.52, 7.68, TUB.top, 3.05, -0.05, 0.05);
  });
  m.scope("tender handrails", () => {
    for (const s of [-1, 1]) {
      run(t, "steel", [[7.79, 2.08, s * 1.22], [7.79, 3.05, s * 1.22], [7.65, 3.14, s * 1.2], [6.6, 3.14, s * 1.2], [6.5, TUB.top, s * 1.2]], 0.02, 5);
      run(t, "steel", [[7.79, 2.08, s * 1.0], [7.79, 2.75, s * 1.0], [7.79, 3.02, s * 1.2]], 0.016, 4);
      for (const y of [2.3, 2.55]) run(t, "steel", [[7.79, y, s * 1.0], [7.79, y, s * 1.22]], 0.014, 4);
    }
  });
  // the number painted on the tub's end over the locker
  m.scope("numbers", () => painted(t, NUMBER, [t.X(TUB.x1) - 0.005, 2.42, 0], [0, 0, 1], [-1, 0, 0], 0.17));
}

function tenderFrame(t: Steam): void {
  const m = t.m;
  m.scope("rear draw gear", () => drawGear(t, -1, T_END));
  m.scope("tender frame", () => {
    for (const s of [-1, 1]) {
      // the tapering plates from each beam in to the truck's centre; the tub carries itself between them
      plate(t, "red", s, [[7.55, 0.94], [7.72, 0.94], [7.72, 1.3], [5.5, 1.3], [5.5, 1.2]], 1.02, 1.12);
      plate(t, "red", s, [[0.3, 0.8], [0.75, 0.8], [1.65, 1.2], [1.65, 1.3], [0.3, 1.3]], 1.02, 1.12);
      t.sideBox("red", s, 5.42, 7.72, 1.3, 1.335, 0.96, 1.2);
      t.sideBox("red", s, 0.3, 1.7, 1.3, 1.335, 0.96, 1.2);
      // the posts over the trucks' side bearings
      for (const x of [1.5, 5.5]) {
        t.sideBox("red", s, x - 0.13, x + 0.13, 0.98, 1.34, 0.84, 0.98);
        t.sideBox("red", s, x - 0.2, x + 0.2, 0.93, 0.98, 0.8, 1.04);
      }
      // rail guards at the rear
      plate(t, "red", s, [[7.4, 0.95], [7.54, 0.95], [7.6, 0.14], [7.5, 0.14]], 0.72, 0.78);
      // the reservoir and pipes under the tub
      t.cylX("cover", 1.75, 2.8, s * 1.2, 1.12, 0.12, 10);
      for (const x of [1.95, 2.6]) t.cylX("edge", x - 0.015, x + 0.015, s * 1.2, 1.12, 0.127, 10, false);
      for (const x of [1.95, 2.6]) t.sideBox("cover", s, x - 0.02, x + 0.02, 1.2, 1.62, 1.13, 1.17);
      t.sideBox("cover", s, 3.0, 3.16, 1.0, 1.4, 0.98, 1.1);
      run(t, "pipe", [[2.8, 1.1, s * 1.16], [3.9, 1.12, s * 1.1], [4.3, 1.02, s * 1.0], [7.5, 1.0, s * 0.94]], 0.028, 5);
      run(t, "pipe", [[0.1, 0.95, s * 0.7], [3.2, 1.04, s * 0.7], [7.4, 1.04, s * 0.7]], 0.045, 6);
      // the white data plate on the tub's flank
      quad(t, "plateText", [[1.6, 1.8, s * (tubAt(1.8) + 0.014)], [1.9, 1.8, s * (tubAt(1.8) + 0.014)], [1.9, 2.0, s * (tubAt(2.0) + 0.014)], [1.6, 2.0, s * (tubAt(2.0) + 0.014)]], [0, -0.4, s]);
    }
    // the keel under the tub
    t.box("smokebox", 0.32, 7.6, 1.02, 1.4, -0.34, 0.34);
    for (const x of [1.5, 5.5]) t.box("frame", x - 0.24, x + 0.24, 0.94, 1.39, -0.84, 0.84);
  });
}

function tenderExtras(t: Steam): void {
  tub(t);
  tenderTop(t);
  tenderRear(t);
  tenderFrame(t);
  tailLamps(t, T_END - 0.62);
}

/** Half a truck side's outline from its middle out: [distance, foot, head]; an arch over each axle at 0.95. */
const TRUCK: Vec3[] = [[0, 0.27, 0.78], [0.32, 0.27, 0.78], [0.62, 0.2, 0.93], [0.95, 0.2, 0.97], [1.28, 0.2, 0.93], [1.5, 0.46, 0.82], [1.64, 0.58, 0.76]];

/** The tender trucks' cast side frames outside the wheels, their axle boxes and leaf springs. */
function tenderTruck(t: Steam, b: { x0: number; x1: number; y: number }): void {
  const c = (b.x0 + b.x1) / 2;
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      for (let i = 0; i + 1 < TRUCK.length; i++) {
        const p = TRUCK[i]!, q = TRUCK[i + 1]!;
        plate(t, "truck", s, [[c + d * p[0], p[1]], [c + d * q[0], q[1]], [c + d * q[0], q[2]], [c + d * p[0], p[2]]], 0.96, 1.04);
        // the flange along its head
        truckFlange(t, s, c + d * p[0], p[2], c + d * q[0], q[2]);
      }
      const x = c + d * 0.95;
      // the openings either side of the axle box
      t.sideBox("opening", s, c + d * 0.42, c + d * 0.54, 0.38, 0.66, 1.03, 1.046);
      t.sideBox("red", s, x - 0.2, x + 0.2, 0.26, 0.66, 1.04, 1.09);
      const ring = ngon(12, 0.13, 0, t.X(x), 0.5);
      t.m.sweep("red", "z", ring, s > 0 ? 1.09 : -1.19, ring, s > 0 ? 1.19 : -1.09);
      const boss = ngon(8, 0.06, 0, t.X(x), 0.5);
      t.m.sweep("frame", "z", boss, s > 0 ? 1.19 : -1.205, boss, s > 0 ? 1.205 : -1.19);
      // the leaf spring over it, between its hangers
      for (const [w, y] of [[0.46, 0.76], [0.36, 0.73], [0.26, 0.7]] as Pt[]) t.sideBox("steel", s, x - w, x + w, y, y + 0.026, 1.045, 1.13);
      t.sideBox("red", s, x - 0.05, x + 0.05, 0.66, 0.82, 1.05, 1.15);
      for (const e of [-1, 1]) t.sideBox("red", s, x + e * 0.48 - 0.05, x + e * 0.48 + 0.05, 0.64, 0.82, 1.04, 1.15);
    }
    t.sideBox("opening", s, c - 0.16, c + 0.16, 0.38, 0.66, 1.03, 1.046);
  }
  // the bolster and the end stretchers between the sides
  t.box("frame", c - 0.17, c + 0.17, 0.36, 0.8, -0.96, 0.96);
  for (const d of [-1, 1]) t.box("frame", c + d * 1.52 - 0.05, c + d * 1.52 + 0.05, 0.56, 0.74, -0.96, 0.96);
}

/** The flange along a stretch of a truck side's head. */
function truckFlange(t: Steam, s: number, xa: number, ya: number, xb: number, yb: number): void {
  t.m.slab("red", [at(t, xa, ya - 0.012, s * 0.95), at(t, xb, yb - 0.012, s * 0.95), at(t, xb, yb - 0.012, s * 1.1), at(t, xa, ya - 0.012, s * 1.1)], [0, 0.026, 0]);
}

function tender(): LocoSpec {
  return {
    title: "DR 52 tender",
    palette: PALETTE,
    heads: [0, T_END],
    beams: { rear: false, y0: 0.86, y1: 1.2, length: [0.3, 0.62], half: 1.13 },
    bogies: [{ x0: T_AXLES[0]! - 0.7, x1: T_AXLES[1]! + 0.7, y: 0.6, own: true }, { x0: T_AXLES[2]! - 0.7, x1: T_AXLES[3]! + 0.7, y: 0.6, own: true }],
    drawOnTruckFrame: tenderTruck,
    gear: { wheels: T_AXLES.map((x) => ({ x, d: 1.0, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "darkWheel", carryingTyreMat: "tread" },
    extras: tenderExtras,
  };
}

/** The DR 52's engine or tender spec, by the `unit` parameter's value. */
export function dr52Spec(unit: string): LocoSpec {
  return unit === "tender" ? tender() : engine();
}

/** The spec its distant model is drawn from: the boiler, boxes and deflectors as the kit's plain shapes, the tub as a prism. */
export function dr52LodSpec(unit: string): LocoSpec {
  if (unit === "tender") {
    const s = tender();
    const mid = tubSection((TUB.x0 + TUB.x1) / 2).filter((p) => p[0] >= 0).sort((a, b) => a[1] - b[1]);
    return {
      ...s, beams: { ...s.beams, rear: true }, gear: { ...s.gear, wheelMaterial: "wheel" },
      frame: { x0: 0.31, x1: 7.7, top: 1.3 },
      coal: { x0: COAL.x0 + 0.08, x1: COAL.top1 - 0.08, y: COAL.y - 0.06, half: 0.98, rise: 0.16 },
      prisms: [{ name: "tub", x0: TUB.x0, x1: TUB.x1, half: mid, mat: "tub" }, { name: "coal box", x0: COAL.x0, x1: COAL.top1 + 0.2, half: [[COAL.foot, TUB.top - 0.02], [COAL.half, COAL.y]] }],
    };
  }
  const s = engine();
  const D = DEFLECTOR;
  return {
    ...s,
    beams: { ...s.beams, front: true, rear: true },
    boiler: { x0: SMOKEBOX.x0 - 0.05, x1: CAB0, y: BY, r: 0.89, smokebox: SMOKEBOX.x1 - SMOKEBOX.x0 },
    chimney: { x: 3.33, top: 4.47, r: 0.29 },
    domes: [{ x: 5.77, top: 4.14, r: 0.55, len: 1.0 }, { x: 6.92, top: 4.2, r: 0.44 }, { x: 7.975, top: 4.14, r: 0.55, len: 0.87 }],
    gear: { ...s.gear, cylinderZ: 1.05, engines: [{ ...s.gear.engines[0]!, cylinder: { x0: 2.35, x1: 3.35, y: 0.85, r: 0.42 } }] },
    deflectors: { outlines: [[[D.x0, 2.6], [D.x0, 3.64], [D.x1, 3.64], [D.x1, 2.6]]], z: 1.36 },
  };
}
