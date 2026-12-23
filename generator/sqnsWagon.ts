// The Sqns 60 ft container wagon and its Maersk 40 ft box, drawn from photographs of the type
// (assets/wagon-sqns/SOURCES.md): the CD Cargo Sgnss 31 54 4575 254-8 (vlakosimdb's "Sqns" is this
// Sgnss) for paint and lettering, an empty AAE Sgns for the frame, spigots and bogies, and the box
// MRKU 467274 8. Registered by freightWagons.ts. See docs/models/freight-wagons.md.
//
// x is Factory x (0 midway between the buffer heads), y up from the rail, +z the right side.
// `u` runs to the right for somebody looking at a side: x = s * u.
//
// Measured on the side-on photographs with the 14.2 m between the pivots as the scale (57 to 67 px/m;
// 105 px/m on the enlarged Fechenheim one): the belly's slopes 5.2 to 3.5 m from the middle, its depth
// 0.84 m under the frame top, stiffeners at 3.5, 3.1, 1.84, 0.3, -0.07, -1.5, -2.7 and -3.1 m, the
// handwheel 0.48 m across at -2.75 m on both sides, the spigot housings in pairs 3.05 m apart.
// On the box (a projective fit over its 12.19 m): the star square 0.9 to 2.4 m from the reader's left
// end, MAERSK from 3.2 to 10.5 m, its capitals 1.1 m tall from 0.8 m over the floor.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CD_EMBLEM, triangulate } from "./cdLogo.ts";
import { rods } from "./coachKit.ts";
import { FREIGHT_NUMBERS, type Pt } from "./freightWagonParts.ts";
import { CONTAINER_COMMODITIES, loadLodPart } from "./loadKit.ts";
import { loadPart, type Step } from "./loadPart.ts";
import { lodPolygon, type LodPart } from "./lodKit.ts";
import { drawGearLod, freightWagonLod, openBoxPart, platesPart, roofBoxPart, wagonBogies } from "./lodSteam.ts";
import { strokeText } from "./strokeFont.ts";
import { WAGON_PALETTE, WAGON_WHEEL_R, Wagon } from "./wagonParts.ts";

const PALETTE: Record<string, MaterialSpec> = {
  frame: { color: "#643b36", roughness: 0.75 },
  frameLight: { color: "#734840", roughness: 0.7 },
  frameDark: { color: "#452b27", roughness: 0.85 },
  // the middle bays carry years of dirt, the plates beside them fresh paint
  bay: { color: "#513632", roughness: 0.85 },
  patch: { color: "#76413a", roughness: 0.65 },
  housing: { color: "#8a5a44", roughness: 0.8 },
  hollow: { color: "#1f1513", roughness: 0.95 },
  pin: { color: "#d9a92b", roughness: 0.55 },
  black: { color: "#1b1a19", roughness: 0.7 },
  handwheel: { color: "#b8453f", roughness: 0.55 },
  mark: { color: "#e9e4dc", roughness: 0.6 },
  bogie: { color: "#4a3f3a", roughness: 0.9 },
  axleBox: { color: "#5a5452", roughness: 0.75 },
  underframe: { color: "#2a2321", roughness: 0.95 },
  spring: { color: "#5f4a40", roughness: 0.8 },
  steel: { color: "#6a625c", metallic: 0.2, roughness: 0.6 },
  wheel: { color: "#3b332e", roughness: 0.85 },
  bufferCase: { color: "#4a3a35", roughness: 0.75 },
  hose: { color: "#191919", roughness: 0.9 },
  signalRed: { color: "#c22a1c", roughness: 0.5 },
  // the Maersk box
  container: { color: "#b4bfca", metallic: 0.1, roughness: 0.55 },
  containerRail: { color: "#a3adb7", metallic: 0.1, roughness: 0.6 },
  containerSill: { color: "#5f635f", roughness: 0.8 },
  containerPost: { color: "#a08c78", roughness: 0.8 },
  casting: { color: "#7c5d4a", roughness: 0.85 },
  maerskBlue: { color: "#62aedb", roughness: 0.5 },
  star: { color: "#f1f3f4", roughness: 0.5 },
  ink: { color: "#1b1d20", roughness: 0.6 },
  print: { color: "#1b1d20", roughness: 0.6 },
  warning: { color: "#efb71f", roughness: 0.55 },
};

/** The container pins (native base2): source x (Factory x + 9.9) of each 0.2 m pin pair, end beams included. */
export const SQNS_PINS = [0.5, 3.6, 6.7, 9.8, 12.9, 16.0, 19.1];
/** The cross members, Factory x0..x1 (native alongy plan). */
const CROSS: Pt[] = [[-6.3, -6.1], [-3.2, -3.0], [-0.1, 0.1], [3.0, 3.2], [6.1, 6.3]];

const PIVOT = 7.15, WHEELBASE = 1.8, BEAM = 9.4, HEAD = 9.9;
const TOP = 1.2, BELLY = 0.36;
const sideName = (s: number) => (s > 0 ? "right side" : "left side");
const endName = (e: number) => (e > 0 ? "front end" : "rear end");

/** The outline wound counter-clockwise, as `triangulate` wants it. */
function ccw(p: Pt[]): Pt[] {
  return p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]!; return a + x * v - u * y; }, 0) < 0 ? [...p].reverse() : p;
}

/** A flat plate in the x-y plane between two planes of z, any simple outline. */
function plate(m: MeshBuilder, mat: string, outline: Pt[], z0: number, z1: number): void {
  const out = ccw(outline);
  const t = triangulate(out);
  for (const [z, n] of [[Math.max(z0, z1), 1], [Math.min(z0, z1), -1]] as Array<[number, number]>) m.facets(mat, t.map((k): Vec3 => [out[k]![0], out[k]![1], z]), [0, 0, n]);
  out.forEach(([x, y], k) => {
    const [u, v] = out[(k + 1) % out.length]!;
    m.facets(mat, [[x, y, z0], [u, v, z0], [u, v, z1], [x, y, z0], [u, v, z1], [x, y, z1]], [v - y, x - u, 0]);
  });
}

/** A painted polygon in the reader's (u, y) on side s at |z| = z. */
function paint(m: MeshBuilder, mat: string, s: number, z: number, poly: Pt[]): void {
  const p = ccw(poly);
  m.facets(mat, triangulate(p).map((k): Vec3 => [s * p[k]![0], p[k]![1], s * z]), [0, 0, s]);
}

const rectangle = (u0: number, u1: number, y0: number, y1: number): Pt[] => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];

/** A painted frame `t` wide inside u0..u1, y0..y1. */
function outlined(m: MeshBuilder, mat: string, s: number, z: number, u0: number, u1: number, y0: number, y1: number, t: number): void {
  for (const r of [rectangle(u0, u1, y0, y0 + t), rectangle(u0, u1, y1 - t, y1), rectangle(u0, u0 + t, y0 + t, y1 - t), rectangle(u1 - t, u1, y0 + t, y1 - t)]) paint(m, mat, s, z, r);
}

/** Stroke lettering on side s, its first letter at the reader's u, foot at y, `h` tall. */
function text(m: MeshBuilder, mat: string, s: number, z: number, u: number, y: number, h: number, str: string, w = 0.56, stroke = 0.15): void {
  m.facets(mat, strokeText(str, s * u, y, h, h * w, h * 0.13, s < 0, h * stroke).map(([a, b]): Vec3 => [a, b, s * z]), [0, 0, s]);
}

// --- the frame ----------------------------------------------------------------------------------

/** The solebar's lower edge from one headstock to the other. */
const SOLE: Pt[] = [[-9.2, 0.87], [-8.75, 0.87], [-8.35, 0.94], [-5.2, 0.94], [-3.55, BELLY], [3.55, BELLY], [5.2, 0.94], [8.35, 0.94], [8.75, 0.87], [9.2, 0.87]];
/** The web's stiffeners, x (seen from -z they stand mirrored, so both sides carry the same x). */
const RIBS = [-3.5, -3.1, -1.84, -0.3, 0.07, 1.5, 2.7, 3.1];

function solebar(c: Wagon, s: number): void {
  const m = c.m;
  const [w0, w1] = [s * 1.33, s * 1.36];
  m.scope("side beam", () => {
    plate(m, "frame", rectangle(-9.2, 9.2, 0.95, 1.19), w0, w1);
    for (const e of [-1, 1]) plate(m, "frame", [[e * 9.2, 0.88], [e * 8.75, 0.88], [e * 8.35, 0.95], [e * 9.2, 0.95]], w0, w1);
  });
  m.scope("flange", () => {
    c.sideBox("frameLight", s, -9.2, 9.2, 1.18, TOP, 1.2, 1.48);
    for (let i = 0; i + 1 < SOLE.length; i++) {
      const [a, b] = [SOLE[i]!, SOLE[i + 1]!];
      if (Math.max(Math.abs(a[0]), Math.abs(b[0])) < 5.3) continue;
      if (a[0] < -5.3 || b[0] > 5.3) m.slab("frameLight", [[a[0], a[1], s * 1.24], [b[0], b[1], s * 1.24], [b[0], b[1], s * 1.46], [a[0], a[1], s * 1.46]], [0, 0.022, 0]);
    }
  });
  m.scope("fishbelly", () => plate(m, "frame", [[-5.2, 0.95], [-3.55, BELLY + 0.01], [3.55, BELLY + 0.01], [5.2, 0.95]], w0, w1));
  m.scope("lower flange", () => {
    for (let i = 3; i < 6; i++) {
      const [a, b] = [SOLE[i]!, SOLE[i + 1]!];
      m.slab("frameLight", [[a[0], a[1], s * 1.24], [b[0], b[1], s * 1.24], [b[0], b[1], s * 1.46], [a[0], a[1], s * 1.46]], [0, 0.022, 0]);
    }
  });
  m.scope("stiffeners", () => {
    for (const x of RIBS) c.sideBox("frameLight", s, x - 0.012, x + 0.012, BELLY + 0.022, 1.18, 1.36, 1.445);
    for (const e of [-1, 1]) for (const x of [5.2, 8.35]) c.sideBox("frameLight", s, e * x - 0.012, e * x + 0.012, 0.962, 1.18, 1.36, 1.43);
  });
  m.scope("bays", () => {
    // the dirty bays between the stiffeners and the two freshly painted plates
    for (const [mat, a, b] of [["patch", -3.5, -3.1], ["bay", -1.84, -0.3], ["bay", 0.07, 1.5], ["bay", 1.5, 2.7], ["patch", 2.7, 3.1]] as Array<[string, number, number]>)
      c.sideBox(mat, s, a + 0.014, b - 0.014, BELLY + 0.03, 1.17, 1.355, 1.364);
    // the oval lightening holes, the ladder in the middle bay, the brake changeover boxes and their levers
    for (const x of [-1.05, 2.1]) paint(m, "hollow", s, 1.367, ngon(10, 1, 0, 0, 0).map(([a, b]): Pt => [s * (x + a * 0.13), 0.78 + b * 0.055]));
    for (const y of [0.56, 0.74, 0.92]) c.sideBox("housing", s, 0.45, 1.05, y, y + 0.03, 1.36, 1.43);
    for (const x of [0.44, 1.04]) c.sideBox("housing", s, x, x + 0.03, 0.5, 1.02, 1.36, 1.4);
    c.sideBox("frameDark", s, 1.72, 1.98, 0.9, 1.12, 1.36, 1.45);
    c.sideBox("hollow", s, -1.62, -1.36, 0.94, 1.1, 1.36, 1.4);
    m.rod("signalRed", [-1.49, 1.02, s * 1.4], [-1.49, 1.02, s * 1.46], 0.03, 6);
    m.rod("signalRed", [-1.49, 1.02, s * 1.45], [-1.36, 0.9, s * 1.45], 0.014, 5);
    c.sideBox("hollow", s, -0.72, -0.56, 0.52, 0.68, 1.36, 1.39);
    m.rod("pin", [-0.64, 0.6, s * 1.41], [-0.5, 0.7, s * 1.41], 0.013, 5);
  });
  m.scope("handbrake", () => {
    // a thin rim on three spokes
    const [x, y, z] = [-2.75, 0.8, s * 1.445];
    const at = (r: number, k: number, n: number): Vec3 => [x + r * Math.cos(Math.PI / 2 + (2 * Math.PI * k) / n), y + r * Math.sin(Math.PI / 2 + (2 * Math.PI * k) / n), z];
    for (let k = 0; k < 14; k++) m.rod("handwheel", at(0.225, k, 14), at(0.225, k + 1, 14), 0.017, 5, false);
    for (let k = 0; k < 3; k++) m.rod("handwheel", [x, y, z], at(0.22, k, 3), 0.015, 5, false);
    m.rod("black", [x, y, s * 1.36], [x, y, s * 1.46], 0.035, 8);
  });
  m.scope("pins", () =>
    SQNS_PINS.forEach((src, i) => m.scope(`pin ${i + 1}`, () => {
      // the raised spigot: a base plate and a pointed stud
      const x = src - 9.9;
      c.sideBox("pin", s, x, x + 0.2, TOP, 1.225, 1.05, 1.22);
      m.sweep("pin", "z", [[x + 0.05, 1.225], [x + 0.15, 1.225], [x + 0.15, 1.265], [x + 0.1, 1.296], [x + 0.05, 1.265]], s * 1.09, [[x + 0.05, 1.225], [x + 0.15, 1.225], [x + 0.15, 1.265], [x + 0.1, 1.296], [x + 0.05, 1.265]], s * 1.19);
    })));
  m.scope("spigot housings", () => {
    // the hinged housings in pairs over the top flange, leaning out as they hang
    SQNS_PINS.forEach((src, i) => {
      const x = src - 9.8;
      for (const d of i === 0 ? [0.42] : i === 6 ? [-0.42] : [-0.17, 0.17]) {
        const [a, b] = [x + d - 0.145, x + d + 0.145];
        c.sideBox("housing", s, a, b, TOP, 1.222, 1.24, 1.485);
        m.slab("housing", [[a, 1.222, s * 1.482], [b, 1.222, s * 1.482], [b, 1.07, s * 1.5], [a, 1.07, s * 1.5]], [0, 0, -s * 0.016]);
        for (const q of [a, b - 0.02]) m.slab("frameDark", [[q, 1.18, s * 1.48], [q, 1.08, s * 1.485], [q, 1.18, s * 1.37]], [0.02, 0, 0]);
      }
    });
  });
  for (const e of [-1, 1])
    m.scope(`${e > 0 ? "front" : "rear"} tow hook`, () => {
      const x0 = e * PIVOT;
      plate(m, "pin", ([[-0.09, 1.14], [0.09, 1.14], [0.05, 0.96], [0.1, 0.94], [0.13, 0.99], [0.17, 0.98], [0.14, 0.88], [0.08, 0.84], [-0.08, 0.84], [-0.14, 0.88], [-0.17, 0.98], [-0.13, 0.99], [-0.1, 0.94], [-0.05, 0.96]] as Pt[]).map(([x, y]): Pt => [x0 + x, y]), s * 1.46, s * 1.495);
      c.sideBox("frameDark", s, x0 - 0.13, x0 + 0.13, 0.965, 1.18, 1.36, 1.46);
      // the yellow and black warning strip either side of it
      for (const d of [-1, 1]) {
        c.sideBox("black", s, x0 + d * 0.2, x0 + d * 0.8, 1.03, 1.08, 1.355, 1.372);
        for (let k = 0; k < 4; k++) paint(m, "pin", s, 1.375, [0, 0.075, 0.095, 0.02].map((u, i): Pt => [s * (x0 + d * 0.2) + s * d * (k * 0.155 + u), i < 2 ? 1.03 : 1.08]));
      }
    });
}

function markings(c: Wagon, s: number): void {
  const m = c.m;
  const Z = 1.366;
  m.scope("running number", () => {
    const [code, country, type, serial] = FREIGHT_NUMBERS.sqns.number.split(" ") as [string, string, string, string];
    text(m, "mark", s, Z, -5.02, 1.055, 0.095, `${code} ${country}`);
    text(m, "mark", s, Z, -4.33, 1.055, 0.095, `${type} ${serial}`);
    text(m, "mark", s, Z, -5.02, 0.915, 0.095, "RIV CZ-\u010cDC");
    text(m, "mark", s, Z, -4.33, 0.915, 0.095, "Sgnss");
  });
  m.scope("load table", () => {
    const [u0, u1, y0, h] = [-4.1, -3.53, 0.61, 0.08];
    const col = (u1 - u0 - 0.12) / 4;
    for (let k = 0; k < 4; k++) paint(m, "mark", s, Z, rectangle(k < 3 ? u0 : u0 + 0.12, u1, y0 + k * h, y0 + k * h + 0.007));
    for (let k = 0; k < 5; k++) paint(m, "mark", s, Z + 0.001, rectangle(u0 + 0.12 + k * col, u0 + 0.127 + k * col, y0 + (k % 4 ? h : 0), y0 + 3 * h));
    paint(m, "mark", s, Z + 0.001, rectangle(u0, u0 + 0.007, y0, y0 + 2 * h));
    ["A", "B", "C", "D"].forEach((t, k) => text(m, "mark", s, Z, u0 + 0.165 + k * col, y0 + 2 * h + 0.018, 0.05, t));
    ["44", "52", "60", "70"].forEach((t, k) => text(m, "mark", s, Z, u0 + 0.15 + k * col, y0 + h + 0.018, 0.05, t));
    text(m, "mark", s, Z, u0 + 0.04, y0 + h + 0.018, 0.05, "S");
    text(m, "mark", s, Z, u0 + 0.012, y0 + 0.018, 0.05, "120", 0.45);
    text(m, "mark", s, Z, u0 + 0.28, y0 + 0.018, 0.05, "00.0");
  });
  m.scope("curve and ramp plates", () => {
    for (const [u, w, t] of [[-8.7, 0.32, "2 30"], [-8.34, 0.32, "R 75"]] as Array<[number, number, string]>) {
      outlined(m, "mark", s, Z, u, u + w, 1.01, 1.12, 0.008);
      text(m, "mark", s, Z, u + 0.06, 1.035, 0.06, t);
    }
    text(m, "mark", s, Z, -5.8, 1.04, 0.055, "19.8 M");
  });
  m.scope("tare", () => {
    const u = s > 0 ? -3.42 : -3.03;
    outlined(m, "mark", s, Z, u, u + 0.26, 0.92, 1.0, 0.007);
    text(m, "mark", s, Z, u + 0.03, 0.83, 0.05, "21 T");
  });
  m.scope("keeper", () => {
    // CD Cargo's emblem and name toward the reader's right
    const h = 0.12;
    for (const p of CD_EMBLEM) paint(m, "mark", s, Z, p.map(([a, b]): Pt => [3.68 + a * h, 0.86 + b * h]));
    text(m, "mark", s, Z, 3.92, 0.875, 0.095, "Cargo", 0.62, 0.18);
  });
  m.scope("warning", () => {
    const u = s > 0 ? 2.9 : 3.3;
    paint(m, "warning", s, Z + 0.001, [[u - 0.075, 0.78], [u + 0.075, 0.78], [u, 0.91]]);
    text(m, "mark", s, Z, u - 0.07, 0.62, 0.045, "UIC");
  });
}

function frame(c: Wagon): void {
  const m = c.m;
  m.scope("frame", () => {
    for (const s of [1, -1]) m.scope(sideName(s), () => { solebar(c, s); markings(c, s); });
    m.scope("centre sill", () => { for (const e of [-1, 1]) c.box("frameDark", e * 6.3, e * 9.2, 0.97, 1.16, -0.16, 0.16); });
    m.scope("cross members", () => {
      CROSS.forEach(([a, b]) => c.box("frameDark", a, b, 0.98, 1.17, -1.33, 1.33));
      for (const e of [-1, 1]) {
        // the bolster over the pivot and the plated end behind the headstock
        c.box("frameDark", e * (PIVOT - 0.28), e * (PIVOT + 0.28), 0.95, 1.17, -1.33, 1.33);
        c.box("frame", e * 8.55, e * 9.2, 1.165, 1.185, -1.2, 1.2);
      }
      // the deep frames between the two bellies
      for (const x of [-3.1, 0, 3.1]) {
        for (const y of [0.42, 0.9]) c.box("frameDark", x - 0.05, x + 0.05, y, y + 0.08, -1.33, 1.33);
        for (const s of [-1, 1]) m.rod("frameDark", [x, 0.46, s * 1.28], [x, 1.0, s * 0.1], 0.035, 5, false);
      }
    });
    m.scope("diagonals", () => {
      const bays: Pt[] = [[-6.1, -3.2], [-3.0, -0.1], [0.1, 3.0], [3.2, 6.1]];
      bays.forEach(([a, b], i) => {
        const k = i % 2 ? -1 : 1;
        const [za, zb] = [k * 1.2, -k * 1.2];
        m.slab("frameDark", [[a, 1.15, za - 0.06], [a, 1.15, za + 0.06], [b, 1.15, zb + 0.06], [b, 1.15, zb - 0.06]], [0, -0.06, 0]);
      });
    });
    m.scope("brake gear", () => {
      // the air reservoir and the cylinder between the bellies, their rods to both bogies, the brake pipe
      const can = (x0: number, x1: number, z: number, y: number, r: number) => {
        m.sweep("underframe", "x", ngon(12, r, 0, z, y), x0, ngon(12, r, 0, z, y), x1);
        for (const [a, b] of [[x0, x0 - 0.05], [x1, x1 + 0.05]] as Pt[]) m.sweep("underframe", "x", ngon(12, r, 0, z, y), a, ngon(12, r * 0.6, 0, z, y), b);
      };
      can(0.6, 1.9, -0.55, 0.72, 0.19);
      can(-1.5, -0.9, 0.35, 0.74, 0.16);
      for (const x of [0.8, 1.7]) c.box("frameDark", x - 0.025, x + 0.025, 0.88, 1.12, -0.7, -0.4);
      c.box("frameDark", -1.25, -1.15, 0.88, 1.12, 0.25, 0.45);
      m.rod("underframe", [-0.86, 0.74, 0.35], [-0.5, 0.74, 0.35], 0.03, 6);
      m.slab("underframe", [[-0.5, 0.71, 0.45], [-0.5, 0.71, -0.4], [-0.42, 0.71, -0.4], [-0.42, 0.71, 0.45]], [0, 0.04, 0]);
      for (const [x, z] of [[-6.0, 0.1], [6.0, -0.2]] as Pt[]) m.rod("underframe", [-0.46, 0.76, z], [x, 0.7, z * 0.4], 0.022, 5);
      m.rod("underframe", [-9.1, 0.96, 0.75], [9.1, 0.96, 0.75], 0.02, 5);
    });
  });
}

// --- the ends -----------------------------------------------------------------------------------

function wagonEnd(c: Wagon, e: number): void {
  const m = c.m;
  m.scope(endName(e), () => {
    m.scope("buffer beam", () => {
      c.box("frame", e * 9.2, e * BEAM, 0.86, TOP, -1.5, 1.5);
      for (const z of [-0.875, 0.875]) c.box("frameLight", e * BEAM, e * (BEAM + 0.02), 0.84, 1.19, z - 0.19, z + 0.19);
      c.box("frameLight", e * BEAM, e * (BEAM + 0.015), 0.88, 1.16, -0.24, 0.24);
    });
    m.scope("buffers", () => {
      for (const z of [-0.875, 0.875]) {
        const seg = (mat: string, r0: number, r1: number, a: number, b: number, n = 12) => m.sweep(mat, "x", ngon(n, r0, 0, z, 1.01), e * a, ngon(n, r1, 0, z, 1.01), e * b);
        seg("bufferCase", 0.15, 0.145, BEAM + 0.018, 9.68);
        seg("steel", 0.12, 0.12, 9.67, 9.83);
        seg("steel", 0.15, 0.215, 9.82, 9.86, 16);
        seg("steel", 0.215, 0.2, 9.86, HEAD, 16);
      }
    });
    m.scope("coupling", () => {
      c.box("steel", e * (BEAM + 0.01), e * 9.66, 0.96, 1.07, -0.045, 0.045);
      m.slab("steel", [[e * 9.64, 0.93, 0.03], [e * 9.76, 0.95, 0.03], [e * 9.79, 1.1, 0.03], [e * 9.64, 1.07, 0.03]], [0, 0, -0.06]);
      rods(m, "steel", [[e * 9.68, 0.99, 0.07], [e * 9.64, 0.86, 0.07], [e * 9.6, 0.745, 0.045], [e * 9.6, 0.745, -0.045], [e * 9.64, 0.86, -0.07], [e * 9.68, 0.99, -0.07]], 0.021, 5);
    });
  });
  m.scope(`${endName(e)} fittings`, () => {
    m.scope("brake hoses", () => {
      for (const z of [-0.42, 0.42]) {
        const k = Math.sign(z);
        m.rod("signalRed", [e * (BEAM + 0.01), 0.9, z], [e * (BEAM + 0.09), 0.9, z], 0.03, 6);
        rods(m, "hose", [[e * 9.48, 0.9, z], [e * 9.6, 0.8, z], [e * 9.61, 0.58, z], [e * 9.52, 0.45, z - k * 0.08], [e * 9.45, 0.48, z - k * 0.2]], 0.025, 5);
      }
    });
    for (const s of [-1, 1])
      m.scope(sideName(s), () => {
        // the shunter's step with its yellow edge, the handle on the solebar and the folded yellow hoop
        for (const x of [8.86, 9.2]) c.sideBox("frameDark", s, e * x - 0.015, e * x + 0.015, 0.4, 0.88, 1.34, 1.37);
        c.sideBox("frameDark", s, e * 8.82, e * 9.24, 0.375, 0.4, 1.16, 1.46);
        c.sideBox("pin", s, e * 8.82, e * 9.24, 0.37, 0.41, 1.46, 1.475);
        rods(m, "pin", [[e * 8.7, 1.215, s * 1.34], [e * 8.78, 1.275, s * 1.34], [e * 9.22, 1.275, s * 1.34], [e * 9.3, 1.215, s * 1.34]], 0.016, 6);
        rods(m, "pin", [[e * 8.78, 1.275, s * 1.34], [e * 8.86, 1.275, s * 1.22], [e * 9.14, 1.275, s * 1.22], [e * 9.22, 1.275, s * 1.34]], 0.014, 5);
        // the shunter's rail under the headstock
        rods(m, "black", [[e * 9.38, 0.87, s * 1.3], [e * 9.5, 0.74, s * 1.3], [e * 9.5, 0.74, s * 0.72], [e * 9.38, 0.87, s * 0.72]], 0.015, 5);
      });
  });
}

// --- the Y25 bogies -----------------------------------------------------------------------------

function bogieY25(c: Wagon, xc: number): void {
  const m = c.m;
  const r = WAGON_WHEEL_R, h = WHEELBASE / 2;
  const ay = r * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const dx of [-h, h]) m.scope("wheelset", () => c.wheelset(xc + dx, r));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const P = (p: Pt[]) => p.map(([x, y]): Pt => [xc + x, y]);
        m.scope(`${sideName(s)} frame`, () => {
          // the cast side frame: a chord drooping at both ends over a belly between the axles, pierced three times
          const half: Pt[] = [[1.42, 0.72], [0.78, 0.69], [0.6, 0.64], [0.4, 0.5], [0.24, 0.45]];
          const sole: Pt[] = [...half, ...half.map(([x, y]): Pt => [-x, y]).reverse()];
          plate(m, "bogie", P([...sole, [-1.42, 0.8], [-1.05, 0.875], [1.05, 0.875], [1.42, 0.8]]), s * 0.95, s * 1.07);
          for (const k of [-1, 1]) paint(m, "hollow", s, 1.073, P([[k * 0.56, 0.79], [k * 0.14, 0.79], [k * 0.14, 0.64], [k * 0.3, 0.64]]).map(([x, y]): Pt => [s * x, y]));
          paint(m, "hollow", s, 1.073, P([[-0.1, 0.79], [0.1, 0.79], [0.1, 0.62], [-0.1, 0.62]]).map(([x, y]): Pt => [s * x, y]));
          // its flanges, the plate on the belly and the rubbing block that carries the frame
          c.sideBox("axleBox", s, xc - 1.05, xc + 1.05, 0.875, 0.895, 0.9, 1.115);
          for (let i = 1; i + 1 < sole.length - 1; i++) {
            const [p, q] = [sole[i]!, sole[i + 1]!];
            m.slab("axleBox", [[xc + p[0], p[1], s * 0.92], [xc + q[0], q[1], s * 0.92], [xc + q[0], q[1], s * 1.11], [xc + p[0], p[1], s * 1.11]], [0, -0.02, 0]);
          }
          paint(m, "mark", s, 1.073, rectangle(s * xc - 0.11, s * xc + 0.11, 0.52, 0.56));
          c.sideBox("underframe", s, xc - 0.14, xc + 0.14, 0.895, 0.938, 0.92, 1.08);
        });
        for (const dx of [-h, h])
          m.scope("axle box", () => {
            const x = xc + dx;
            // the box in its saddle, the round cover with its cap, and a two-coil nest either side
            const saddle: Pt[] = [[-0.44, 0.27], [0.44, 0.27], [0.44, 0.31], [0.2, 0.35], [0.17, 0.58], [0.08, 0.64], [-0.08, 0.64], [-0.17, 0.58], [-0.2, 0.35], [-0.44, 0.31]];
            plate(m, "axleBox", saddle.map(([a, b]): Pt => [x + a, b]), s * 0.92, s * 1.11);
            const cover = ngon(12, 0.125, 0, x, ay), cap = ngon(8, 0.055, 0, x, ay);
            m.sweep("axleBox", "z", cover, s * 1.11, cover, s * 1.14);
            m.sweep("bogie", "z", cap, s * 1.14, cap, s * 1.155);
            c.sideBox("bogie", s, x - 0.03, x + 0.03, 0.64, 0.74, 1.05, 1.09);
            for (const d of [-0.315, 0.315]) {
              for (let k = 0; k < 4; k++) m.loft("spring", ngon(8, 0.075, 0, x + d, s * 1.01), 0.31 + k * 0.092, ngon(8, 0.11, 0, x + d, s * 1.01), 0.402 + k * 0.092);
            }
            for (const d of [-1, 1]) c.sideBox("underframe", s, x + d * (r + 0.02), x + d * (r + 0.08), 0.34, 0.66, 0.67, 0.8);
          });
      }
      c.box("bogie", xc - 0.24, xc + 0.24, 0.58, 0.84, -0.94, 0.94);
      m.prism("underframe", ngon(12, 0.2, 0, xc, 0), 0.84, 0.94);
      for (const e of [-1, 1]) {
        c.box("bogie", xc + e * 1.4, xc + e * 1.48, 0.69, 0.8, -1.05, 1.05);
        for (const d of [-1, 1]) c.box("underframe", xc + e * h + d * (r + 0.03), xc + e * h + d * (r + 0.07), 0.4, 0.46, -0.67, 0.67);
      }
    });
  });
}

// --- the Maersk box -----------------------------------------------------------------------------

const BOX = { half: 1.219, x: 6.096, y0: 1.3, y1: 3.891 } as const;
/** |z| of the corrugated side's outer flats, a little inside the rails, and of the paint on them. */
const FLAT = 1.206, PAINT = 1.211;

/**
 * MAERSK's painted capitals: the reader's left edge from the box's left end, and the convex or simple pieces of each letter, m
 * over the letters' foot. The pieces of a letter only touch.
 */
const CAP = 1.1;
const LETTERS: ReadonlyArray<{ at: number; pieces: Pt[][] }> = [
  { at: 3.21, pieces: [[[0, 0], [0.29, 0], [0.29, 0.6], [0.55, 0], [0.72, 0], [0.98, 0.6], [0.98, 0], [1.27, 0], [1.27, CAP], [0.93, CAP], [0.635, 0.44], [0.34, CAP], [0, CAP]]] },
  { at: 4.53, pieces: [
    [[0, 0], [0.3, 0], [0.37, 0.21], [0.445, 0.43], [0.57, 0.81], [0.57, CAP], [0.38, CAP]],
    [[1.14, 0], [0.84, 0], [0.77, 0.21], [0.695, 0.43], [0.57, 0.81], [0.57, CAP], [0.76, CAP]],
    [[0.37, 0.21], [0.77, 0.21], [0.695, 0.43], [0.445, 0.43]],
  ] },
  { at: 5.81, pieces: [[[0, 0], [1, 0], [1, 0.22], [0.31, 0.22], [0.31, 0.43], [0.9, 0.43], [0.9, 0.65], [0.31, 0.65], [0.31, 0.86], [1, 0.86], [1, CAP], [0, CAP]]] },
  { at: 6.97, pieces: [
    [[0, 0], [0.31, 0], [0.31, CAP], [0, CAP]],
    [[0.31, 0.86], [0.99, 0.86], [0.99, 0.98], [0.9, CAP], [0.31, CAP]],
    [[0.68, 0.42], [0.9, 0.42], [0.99, 0.52], [0.99, 0.86], [0.68, 0.86]],
    [[0.31, 0.42], [0.68, 0.42], [0.68, 0.64], [0.31, 0.64]],
    [[0.36, 0.42], [0.69, 0], [1.03, 0], [0.74, 0.42]],
  ] },
  { at: 8.2, pieces: [[[0, 0], [0.86, 0], [0.95, 0.1], [0.95, 0.55], [0.86, 0.65], [0.3, 0.65], [0.3, 0.86], [0.92, 0.86], [0.92, CAP], [0.09, CAP], [0, 0.98], [0, 0.53], [0.09, 0.43], [0.65, 0.43], [0.65, 0.22], [0, 0.22]]] },
  { at: 9.4, pieces: [[[0, 0], [0.3, 0], [0.3, CAP], [0, CAP]], [[0.3, 0.42], [0.46, 0.42], [0.74, 0], [1.11, 0], [0.7, 0.56], [1.07, CAP], [0.71, CAP], [0.46, 0.7], [0.3, 0.7]]] },
];

/** A corrugated wall: along the way from a to b in `n` waves between an outer and an inner plane. */
function corrugated(m: MeshBuilder, a: number, b: number, n: number, outer: number, inner: number, y0: number, y1: number, at: (along: number, out: number, y: number) => Vec3, normal: Vec3): void {
  const p = (b - a) / n;
  // outer flat, slope in, inner flat, slope out
  const stops: Pt[] = [[0, outer], [0.27, outer], [0.5, inner], [0.77, inner], [1, outer]];
  const pts: Vec3[] = [];
  for (let k = 0; k < n; k++)
    for (let i = 0; i + 1 < stops.length; i++) {
      const [u, v] = [stops[i]!, stops[i + 1]!];
      const [A, B] = [a + (k + u[0]) * p, a + (k + v[0]) * p];
      pts.push(at(A, u[1], y0), at(B, v[1], y0), at(B, v[1], y1), at(A, u[1], y0), at(B, v[1], y1), at(A, u[1], y1));
    }
  m.facets("container", pts, normal);
}

function boxShell40(c: Wagon): void {
  const m = c.m;
  const { half, x, y0, y1 } = BOX;
  m.scope("box", () => {
    c.box("container", -x, x, y0 + 0.003, y0 + 0.1, -half + 0.03, half - 0.03);
    c.box("container", -x, x, y1 - 0.06, y1 - 0.003, -half + 0.03, half - 0.03);
    for (const s of [-1, 1]) corrugated(m, -x + 0.15, x - 0.15, 43, FLAT, FLAT - 0.036, y0 + 0.1, y1 - 0.06, (u, z, y): Vec3 => [u, y, s * z], [0, 0, s]);
    // the blank front end, in deeper waves
    corrugated(m, -half + 0.14, half - 0.14, 9, x - 0.02, x - 0.065, y0 + 0.12, y1 - 0.1, (z, u, y): Vec3 => [u, y, z], [1, 0, 0]);
    // the roof's shallow pressings
    for (let k = 0; k < 20; k++) m.facets("containerRail", ([[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as Pt[]).map(([a, b]): Vec3 => [-x + 0.4 + k * 0.59 + a * 0.12, y1 + 0.002, -1.05 + b * 2.1]), [0, 1, 0]);
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      c.sideBox("containerSill", s, -x + 0.15, x - 0.15, y0 + 0.01, y0 + 0.16, half - 0.04, half + 0.004);
      c.sideBox("containerRail", s, -x + 0.15, x - 0.15, y1 - 0.09, y1, half - 0.05, half + 0.004);
      for (const e of [-1, 1]) c.sideBox("containerPost", s, e * (x - 0.15), e * (x + 0.012), y0 + 0.11, y1 - 0.11, half - 0.13, half + 0.012);
    }
    for (const e of [-1, 1]) {
      c.box("containerPost", e * (x - 0.08), e * (x + 0.008), y0 + 0.02, y0 + 0.15, -half + 0.13, half - 0.13);
      c.box("containerRail", e * (x - 0.08), e * (x + 0.008), y1 - 0.12, y1 + 0.001, -half + 0.13, half - 0.13);
    }
  });
  m.scope("doors", () => {
    // two leaves at the -x end: panels between frames, hinges, four locking bars with their handles
    for (const k of [-1, 1]) {
      const [a, b] = [k * 0.012, k * 1.07];
      c.box("container", -x + 0.05, -x, y0 + 0.16, y1 - 0.13, a, b);
      for (let i = 0; i < 4; i++) c.box("containerRail", -x, -x - 0.012, y0 + 0.3 + i * 0.55, y0 + 0.66 + i * 0.55, k * 0.09, k * 1.0);
      for (const z of [0.3, 0.8]) {
        m.rod("containerPost", [-x - 0.035, y0 + 0.08, k * z], [-x - 0.035, y1 - 0.05, k * z], 0.02, 6);
        for (const y of [y0 + 0.2, y0 + 0.9, y0 + 1.7, y1 - 0.2]) c.box("casting", -x - 0.012, -x - 0.05, y - 0.03, y + 0.03, k * z - 0.045, k * z + 0.045);
        c.box("containerPost", -x - 0.05, -x - 0.065, y0 + 1.0 + (z > 0.5 ? 0.12 : 0), y0 + 1.04 + (z > 0.5 ? 0.12 : 0), k * z - 0.02, k * (z > 0.5 ? 0.52 : 0.55));
      }
      for (const y of [0.35, 0.95, 1.55, 2.15]) c.box("casting", -x, -x - 0.03, y0 + y, y0 + y + 0.1, k * 1.0, k * 1.09);
    }
  });
  m.scope("corner castings", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1])
        for (const [a, b] of [[y0, y0 + 0.12], [y1 - 0.115, y1 + 0.004]] as Pt[]) {
          c.sideBox("casting", s, e * (x - 0.165), e * (x + 0.018), a, b, half - 0.15, half + 0.018);
          // the lashing slots
          const [xm, ym] = [e * (x - 0.07), (a + b) / 2];
          paint(m, "hollow", s, half + 0.02, ngon(8, 1, 0, 0, 0).map(([p, q]): Pt => [s * (xm + p * 0.024), ym + q * 0.04]));
          m.facets("hollow", triangulate(rectangle(-0.024, 0.024, -0.04, 0.04)).map((k): Vec3 => { const q = rectangle(-0.024, 0.024, -0.04, 0.04)[k]!; return [e * (x + 0.02), ym + q[1], s * (half - 0.065) + q[0]]; }), [e, 0, 0]);
        }
  });
}

/** The star square and MAERSK on side s, then the owner's number and the warning labels at the reader's upper right. */
function boxLivery(c: Wagon, s: number): void {
  const m = c.m;
  const left = -BOX.x;
  m.scope("star square", () => {
    const [u0, u1, y0, y1, r] = [left + 0.9, left + 2.42, 1.84, 3.42, 0.14];
    const corners: Array<[number, number, number]> = [[u1 - r, y1 - r, 0], [u0 + r, y1 - r, 1], [u0 + r, y0 + r, 2], [u1 - r, y0 + r, 3]];
    paint(m, "maerskBlue", s, PAINT, corners.flatMap(([u, y, q]) => [0, 1, 2, 3].map((k): Pt => { const a = (Math.PI / 2) * (q + k / 3); return [u + r * Math.cos(a), y + r * Math.sin(a)]; })));
  });
  m.scope("star", () => paint(m, "star", s, PAINT + 0.004, Array.from({ length: 14 }, (_, k): Pt => {
    const [a, r] = [Math.PI / 2 + (Math.PI * k) / 7, k % 2 ? 0.23 : 0.68];
    return [left + 1.66 + r * Math.cos(a), 2.6 + r * Math.sin(a)];
  })));
  m.scope("lettering", () => { for (const l of LETTERS) for (const p of l.pieces) paint(m, "ink", s, PAINT, p.map(([a, b]): Pt => [left + l.at + a, 2.09 + b])); });
  m.scope("number", () => {
    const u = left + 11.02;
    text(m, "print", s, PAINT, u, 3.6, 0.12, "MRKU", 0.55, 0.16);
    text(m, "print", s, PAINT, u, 3.43, 0.12, "467 274 8", 0.5, 0.16);
    text(m, "print", s, PAINT, u, 3.26, 0.12, "42G1", 0.55, 0.16);
  });
  m.scope("labels", () => {
    const u = left + 11.3;
    outlined(m, "print", s, PAINT, u, u + 0.2, 3.02, 3.17, 0.014);
    text(m, "print", s, PAINT, u + 0.04, 3.05, 0.09, "IC", 0.55, 0.16);
    text(m, "print", s, PAINT, u + 0.03, 2.89, 0.09, "70", 0.6, 0.14);
    paint(m, "print", s, PAINT, [[u - 0.1, 2.5], [u + 0.29, 2.5], [u + 0.095, 2.84]]);
    paint(m, "warning", s, PAINT + 0.004, [[u - 0.06, 2.522], [u + 0.25, 2.522], [u + 0.095, 2.795]]);
    paint(m, "print", s, PAINT, rectangle(u, u + 0.17, 1.63, 1.87));
    paint(m, "warning", s, PAINT + 0.004, rectangle(u + 0.014, u + 0.156, 1.644, 1.856));
    text(m, "print", s, PAINT + 0.007, u + 0.03, 1.765, 0.07, "2.6", 0.5, 0.14);
    text(m, "print", s, PAINT + 0.007, u + 0.05, 1.665, 0.07, "8 6", 0.4, 0.14);
  });
}

/** The number down the reader's right of the front end, and across the right door. */
function endNumbers(m: MeshBuilder): void {
  const x = BOX.x - 0.014;
  m.scope("front number", () => [..."MRKU4672748"].forEach((ch, k) => {
    const y = 3.4 - k * 0.155 - (k > 3 ? 0.03 : 0) - (k > 6 ? 0.03 : 0);
    m.facets("print", strokeText(ch, 0.75, y, 0.12, 0.06, 0, false, 0.018).map(([a, b]): Vec3 => [x, b, -a]), [1, 0, 0]);
  }));
  m.scope("door number", () => ["MRKU", "467 274 8", "42G1"].forEach((t, k) => {
    m.facets("print", strokeText(t, 0.36, 3.4 - k * 0.14, 0.09, 0.045, 0.012, false, 0.014).map(([a, b]): Vec3 => [-BOX.x - 0.015, b, a]), [-1, 0, 0]);
  }));
}

/** The Sqns 60 ft container wagon, its Maersk box a hidden load part (docs/models/loads.md). */
export function sqnsContainerWagon(): MeshBuilder {
  const c = new Wagon(PALETTE, 0);
  const m = c.m;
  frame(c);
  for (const e of [-1, 1]) wagonEnd(c, e);
  m.scope("running gear", () => { for (const e of [-1, 1]) m.scope(`bogie ${e < 0 ? 1 : 2}`, () => bogieY25(c, e * PIVOT)); });
  // one unit, stepped in two so it never shrinks: the box itself from the first tonne, its Maersk livery with the second half
  loadPart(m, CONTAINER_COMMODITIES, [0, BOX.y0, 0], (step: Step) =>
    m.scope("container", () => {
      step(0, () => boxShell40(c));
      for (const s of [1, -1]) step(1, () => m.scope(`${sideName(s)} livery`, () => boxLivery(c, s)));
      step(1, () => m.scope("end numbers", () => endNumbers(m)));
    }),
  { steps: 2 });
  return m;
}

/** The Maersk box from afar: the box, its star squares and the word as a dark band. */
function boxLod(): LodPart {
  const shell = roofBoxPart(0, "container", -BOX.x, BOX.x, BOX.half, BOX.half, BOX.y0, BOX.y1);
  return {
    draw: (m) => {
      shell.draw(m);
      for (const s of [-1, 1])
        for (const [mat, a, b, y0, y1] of [["maerskBlue", -5.2, -3.68, 1.84, 3.42], ["ink", -2.88, 4.4, 2.3, 2.95]] as Array<[string, number, number, number, number]>)
          lodPolygon(m, mat, rectangle(a, b, y0, y1).map(([u, y]): Vec3 => [s * u, y, s * (BOX.half + 0.02)]), [0, 0, s]);
    },
  };
}

/** The Sqns from afar (lodSteam.ts): the open frame and fishbelly, bogies, beams, and the Maersk box. */
export function sqnsContainerWagonLod(): MeshBuilder {
  return freightWagonLod({
    palette: { ...WAGON_PALETTE, ...PALETTE },
    shells: [],
    parts: [
      loadLodPart(CONTAINER_COMMODITIES, BOX.y0, boxLod()),
      openBoxPart(0, "frame", -9.2, 9.2, 1.48, 0.92, TOP, 0.24, "frameDark"),
      roofBoxPart(0, "frameDark", -9, 9, 0.16, 0.16, 0.9, 1.16),
      platesPart(0, "frame", [[-5.2, 0.92], [-3.55, BELLY], [3.55, BELLY], [5.2, 0.92]], 1.42),
      wagonBogies(0, [[-PIVOT, WHEELBASE], [PIVOT, WHEELBASE]], 0.88),
      drawGearLod(0, [[-9.4, -9.2], [9.2, 9.4]], 0.86, TOP, 1.5, "frame"),
    ],
  });
}
