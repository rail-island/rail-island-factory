// The British Rail Class 66: EMD's JT42CWR, a Co'Co' diesel-electric built from 1998 for English Welsh &
// Scottish and then for every British freight operator. Drawn from photographs of 66001 and 66006 (EWS),
// 66501 (Freightliner) and 66701 (GB Railfreight); assets/br-class-66/SOURCES.md, docs/models/uk-trains.md.
// Body: brClass66Body.ts; bogies, tank and end gear: brClass66Under.ts.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { DIESEL_PALETTE, paint as C, type Band, type PlanBody } from "./dieselParts.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { surfaceDecal, type Place } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { locoLod, planBodyLod, screen } from "./lodLocos.ts";
import {
  CROWN, doorAt, EAVES, FOOT, HALF, RADIATOR, ROOF, SCREEN, SILENCER, WAIST, class66Body, clip, grooves, onWall, surfaceText, visor, advance, word, wordFit,
  type Class66Paint, type Row,
} from "./brClass66Body.ts";
import { PIVOT, TANK, class66Under } from "./brClass66Under.ts";

/** The liveries' order is the shipped one. */
export const CLASS66_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", { ews: "EWS", freightliner: "Freightliner", gbrf: "GBRf" })];
export type Class66Livery = "ews" | "freightliner" | "gbrf";

const BASE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  rubber: C("#26282b", 0.7),
  sideGlass: { ...C("#46545a", 0.2), glass: true },
  mesh: C("#1f2021", 0.85),
  slat: C("#35332f", 0.8),
  wire: C("#5b5a55", 0.7),
  horn: C("#4a4b4a", 0.5),
  steel: { color: "#a9aba9", metallic: 0.3, roughness: 0.5 },
  screenFrame: C("#4b4a48", 0.6),
  lampCase: C("#1d1e20", 0.5),
  lampRim: C("#8f918f", 0.4),
  lampRed: { ...C("#8e2226", 0.35), lamp: { role: "tail" } },
  marker: { ...C("#d9d4c2", 0.35), lamp: { role: "head" } },
  warning: C("#efc71e"),
  socket: C("#c4512f", 0.6),
  mirrorRed: C("#8a1f2b"),
  gutter: C("#2a2627", 0.6),
  exhaust: C("#6d4a40", 0.85),
  exhaustSoot: C("#473a35", 0.85),
  trough: C("#1c1b1b", 0.9),
  under: C("#2d2b29", 0.85),
  underLight: C("#4a4641", 0.8),
  pipe: C("#5a544d", 0.8),
  valance: C("#39342f", 0.8),
  tank: C("#3a3734", 0.6),
  tyre: { color: "#6f6a64", metallic: 0.2, roughness: 0.6 },
  tread: C("#d39a35", 0.6),
  bogie: C("#4b4640", 0.85),
  bogieEdge: C("#645d53", 0.8),
  spring: C("#2e2c2a", 0.8),
  buffer: C("#46423d", 0.7),
  cockRed: C("#b32c26", 0.6),
};

/** The livery's colours. A colour's shade is its name + "Shade". */
const shades = (o: Record<string, string>): Record<string, MaterialSpec> => {
  const out: Record<string, MaterialSpec> = {};
  for (const [k, hex] of Object.entries(o)) {
    out[k] = C(hex);
    out[`${k}Shade`] = C(`#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.62).toString(16).padStart(2, "0")).join("")}`);
  }
  return out;
};
const shade = (mat: string): string => `${mat}Shade`;
const row = (y0: number, y1: number, mats: string[], cuts: Array<[number, number]> = []): Row => ({ y: [y0, y1], mats, cuts });
const upright = (...xs: number[]): Array<[number, number]> => xs.map((x) => [x, x]);

/** The orange line's height on the roof's lowest facet. */
const LINE = [3.232, 3.26] as const;
const SILL = [1.71, 1.77] as const;

/** `text` in heavy capitals `h` high filling u0 .. u1, read toward -u when `flip`. */
function filling(text: string, u0: number, u1: number, v: number, h: number, weight: number, gap: number, flip: boolean): Array<[number, number]> {
  const base = (width: number): number => wordWidth(text, h, { width, weight, gap });
  const width = (u1 - u0 - base(0)) / (base(1) - base(0));
  return letters(text, flip ? u1 : u0, v, h, flip, { width, weight, gap });
}

interface Livery { colors: Record<string, string>; paint: Class66Paint; letter: (m: MeshBuilder, s: -1 | 1) => void }

/** Lettering painted across the corrugated wall, the grooves' shadows drawn over its strokes. */
function onRibs(m: MeshBuilder, s: number, mat: string, tris: ReadonlyArray<readonly [number, number]>): void {
  const at = onWall(s), n: Vec3 = [0, 0, s], cut: Array<Array<[number, number]>> = [];
  surfaceText(m, mat, at, n, tris, 0.004);
  for (const y of grooves())
    for (let i = 0; i < tris.length; i += 3) {
      // clip() cuts along the first coordinate, so the triangle is turned for it
      const q = clip(tris.slice(i, i + 3).map(([u, v]): [number, number] => [v, u]), y - 0.007, y + 0.007);
      // a sliver of a joint shows nothing
      if (q.length && Math.max(...q.map((a) => a[1])) - Math.min(...q.map((a) => a[1])) > 0.05) cut.push(q.map(([v, u]): [number, number] => [u, v]));
    }
  surfaceDecal(m, shade(mat), at, n, cut, 0.007);
}

/** The heavy lower-case f that ends "GBRf", `h` high with its edge at u. */
function letterF(u: number, v: number, h: number, flip: boolean): Array<[number, number]> {
  const parts: Array<Array<[number, number]>> = [
    [[0.15, 0], [0.36, 0], [0.36, 0.56], [0.15, 0.56]], [[0, 0.56], [0.58, 0.56], [0.58, 0.7], [0, 0.7]],
    [[0.15, 0.7], [0.36, 0.7], [0.4, 0.84], [0.2, 0.92]], [[0.2, 0.92], [0.4, 0.84], [0.6, 0.84], [0.62, 1], [0.32, 1]],
  ];
  return parts.flatMap((q) => q.slice(2).flatMap((_, i) => [q[0]!, q[i + 1]!, q[i + 2]!])).map(([a, b]): [number, number] => [u + (flip ? -a : a) * h, v + b * h]);
}

/** The logotype's other letters as strokes in a unit cell; the stroke font's square joints show teeth at this weight. */
const LOGO: Record<string, Array<Array<[number, number]>>> = {
  F: [[[0.85, 1], [0.15, 1], [0.15, 0]], [[0.15, 0.52], [0.7, 0.52]]],
  r: [[[0.25, 0], [0.25, 0.65]], [[0.35, 0.55], [0.45, 0.65], [0.8, 0.65]]],
  e: [[[0.18, 0.35], [0.82, 0.35], [0.82, 0.5], [0.68, 0.65], [0.32, 0.65], [0.18, 0.5], [0.18, 0.15], [0.32, 0], [0.75, 0]]],
  g: [[[0.82, 0.65], [0.82, -0.12], [0.67, -0.25], [0.3, -0.25], [0.18, -0.15]], [[0.74, 0.58], [0.67, 0.65], [0.32, 0.65], [0.18, 0.51], [0.18, 0.18], [0.32, 0.04], [0.67, 0.04], [0.74, 0.105]]],
  h: [[[0.2, 0], [0.2, 1]], [[0.3, 0.575], [0.38, 0.65], [0.65, 0.65], [0.8, 0.5], [0.8, 0]]],
  n: [[[0.2, 0], [0.2, 0.65]], [[0.3, 0.575], [0.38, 0.65], [0.65, 0.65], [0.8, 0.5], [0.8, 0]]],
};
/** A stroke `t` thick: bars, square at the free ends, the bends filled to a point or a bevel. */
function stroke(line: ReadonlyArray<readonly [number, number]>, t: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const dir = (i: number): [number, number] => { const [a, b] = [line[i]!, line[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (let i = 0; i + 1 < line.length; i++) {
    const [dx, dy] = dir(i), r = t / 2, a = i ? 0 : r, b = i + 2 < line.length ? 0 : r, [p, q] = [line[i]!, line[i + 1]!];
    const c: Array<[number, number]> = [[p[0] - dx * a - dy * r, p[1] - dy * a + dx * r], [p[0] - dx * a + dy * r, p[1] - dy * a - dx * r], [q[0] + dx * b + dy * r, q[1] + dy * b - dx * r], [q[0] + dx * b - dy * r, q[1] + dy * b + dx * r]];
    for (const k of [0, 1, 2, 0, 2, 3]) out.push(c[k]!);
    if (b) continue;
    // the open wedge outside the bend, mitred
    const [ex, ey] = dir(i + 1), s = dx * ey - dy * ex > 0 ? 1 : -1, m = 1 + dx * ex + dy * ey;
    const u: [number, number] = [q[0] + s * dy * r, q[1] - s * dx * r], w: [number, number] = [q[0] + s * ey * r, q[1] - s * ex * r];
    const tip: [number, number] = [q[0] + (s * (dy + ey) * r) / m, q[1] - (s * (dx + ex) * r) / m];
    out.push([q[0], q[1]], u, tip, [q[0], q[1]], tip, w);
  }
  return out;
}

/**
 * The Freightliner logotype centred on u: plain upright stems for its i's and l, the dots clear of
 * them, the t's bar running on into the l; the second i's dot is painted red, so it comes apart.
 */
export function freightliner(u: number, v: number, h: number, w: number, weight: number, slant: number, flip: boolean): { name: Array<[number, number]>; dot: Array<[number, number]> } {
  const text = "Freightliner", t = weight, k = flip ? -1 : 1, low = -t / 2, x = 0.65 * h + t / 2, cap = h + t / 2;
  const name: Array<[number, number]> = [], dot: Array<[number, number]> = [];
  const quad = (out: Array<[number, number]>, q: Array<[number, number]>) => { for (const i of [0, 1, 2, 0, 2, 3]) { const [a, b] = q[i]!; out.push([u + k * (a + slant * b), v + b]); } };
  const bar = (a: number, b: number, y0: number, y1: number) => quad(name, [[a, y0], [b, y0], [b, y1], [a, y1]]);
  let pen = -[...text].reduce((a, c) => a + advance(c, w, t), 0) / 2, stem = 0, dots = 0;
  for (const c of text) {
    const d = advance(c, w, t), a = pen + (d - t) / 2;
    if (c === "i") {
      bar(a, a + t, low, x);
      const y = x + 0.08 * h, lean = 0.05 * h;
      quad(dots++ ? dot : name, [[a, y], [a + t, y], [a + t + lean, cap], [a + lean, cap]]);
    } else if (c === "t") {
      stem = a - 0.04 * w;
      bar(stem, stem + t, low, cap - 0.04 * h);
      bar(stem + t, stem + t + 0.12 * w, low, low + t * 0.8);
    } else if (c === "l") {
      bar(a, a + t, low, cap);
      bar(stem - 0.18 * w, stem, x - t * 0.9, x);
      bar(stem + t, a, x - t * 0.9, x);
    } else {
      const cw = c === "F" ? 1.02 * w : w, x0 = pen + (d - cw) / 2;
      for (const line of LOGO[c]!) for (const [p, q] of stroke(line.map(([p, q]): [number, number] => [p * cw, q * h]), t)) name.push([u + k * (x0 + p + slant * q), v + q]);
    }
    pen += d;
  }
  return { name, dot };
}

const LIVERIES: Record<Class66Livery, Livery> = {
  // 66001: maroon, the gold band over the corrugated wall stepping down a slant to the radiators' lower half
  ews: {
    colors: { body: "#7a2433", gold: "#e2ab36", yellow: "#f0bb18", roofLine: "#e0702c" },
    paint: {
      number: "66001",
      wall: [
        row(FOOT, SILL[0], ["body"]),
        row(SILL[0], SILL[1], ["gold"]),
        row(SILL[1], 2.3, ["body", "gold", "body"], [[-doorAt(-1)[1], -doorAt(-1)[1]], [-1.73, -2.28]]),
        row(2.3, 3.0, ["body", "gold", "body"], [[-3.03, -3.65], [doorAt(1)[1], doorAt(1)[1]]]),
        row(3.0, EAVES, ["body"]),
      ],
      roof: [row(EAVES, LINE[0], ["body"]), row(LINE[0], LINE[1], ["roofLine"]), row(LINE[1], CROWN, ["body"])],
      upper: "body", lower: "yellow", visor: "body", soffit: "body",
      chin: [[0, 1.05], [0.19, 1.05], [0.6, 1.2], [1.19, 1.37]],
      shade, rail: "yellow", flash: "box", numberMat: "black", doorHead: "body",
    },
    letter: (m, s) => {
      const at = onWall(s), n: Vec3 = [0, 0, s], flip = s < 0;
      // both words keep their place on the body, so they trade order from side to side
      onRibs(m, s, "body", filling("66001", 2.04, 3.9, 2.37, 0.55, 0.2, 0.14, flip));
      onRibs(m, s, "body", filling("EWS", -1.62, -0.03, 2.37, 0.55, 0.2, 0.16, flip));
      // the lion's head over the company's name on the cab at the reader's right
      const c = flip ? -9.1 : 9.1, k = flip ? -1 : 1, P = (q: ReadonlyArray<readonly [number, number]>) => q.map(([u, v]): [number, number] => [c + k * u, v]);
      surfaceDecal(m, "gold", at, n, [
        P([[-0.13, 2.0], [0.02, 2.0], [0.06, 2.1], [0.02, 2.2], [-0.1, 2.23], [-0.17, 2.14]]),
        P([[0.02, 2.0], [0.13, 2.03], [0.15, 2.09], [0.06, 2.1]]), P([[0.06, 2.1], [0.16, 2.12], [0.1, 2.2], [0.02, 2.2]]),
        P([[-0.17, 2.14], [-0.24, 2.05], [-0.13, 2.0]]), P([[-0.1, 2.23], [-0.22, 2.23], [-0.17, 2.14]]),
      ], 0.004);
      surfaceText(m, "gold", at, n, word("English Welsh", c, 1.915, 0.055, 0.042, 0.009, 0, flip), 0.004);
      surfaceText(m, "gold", at, n, word("Scottish Railway", c, 1.835, 0.055, 0.042, 0.009, 0, flip), 0.004);
    },
  },
  // 66501 as delivered: green, the cab's front yellow round the corner to the window's back edge
  freightliner: {
    colors: { green: "#0d5a4b", yellow: "#f5c21c", roofLine: "#df7a3c", red: "#b8332a" },
    paint: {
      number: "66501",
      wall: [
        row(FOOT, SILL[0], ["yellow", "green", "yellow"], upright(-8.72, 8.72)),
        row(SILL[0], SILL[1], ["yellow"]),
        row(SILL[1], EAVES, ["yellow", "green", "yellow"], upright(-8.72, 8.72)),
      ],
      roof: [row(EAVES, LINE[0], ["yellow", "green", "yellow"], upright(-9.0, 9.0)), row(LINE[0], LINE[1], ["roofLine"]), row(LINE[1], CROWN, ["green"])],
      upper: "yellow", lower: "yellow", visor: "green", soffit: "yellow",
      chin: [[0, 0.98], [1.19, 0.98]],
      shade, rail: "yellow", flash: "waist", numberMat: "black", doorHead: "green",
    },
    letter: (m, s) => {
      const at = onWall(s), n: Vec3 = [0, 0, s], flip = s < 0, k = flip ? -1 : 1, c = -1.15;
      const logo = (du: number, dv: number) => freightliner(c - k * 0.05 + k * du, 2.19 + dv, 0.6, wordFit("Freightliner", 4.5, 0.135), 0.135, 0.16, flip);
      const front = logo(0, 0);
      surfaceText(m, "red", at, n, logo(0.035, -0.03).name, 0.0035);
      surfaceText(m, "yellow", at, n, front.name, 0.006);
      surfaceText(m, "red", at, n, front.dot, 0.006);
      for (const e of [-1, 1]) {
        const u = e * 9.2, plate: Array<[number, number]> = [[-0.36, 2.05], [0.34, 2.05], [0.36, 2.2], [-0.34, 2.2]];
        surfaceDecal(m, "green", at, n, [plate.map(([a, y]): [number, number] => [u + k * a, y])], 0.004);
        const logo = freightliner(u, 2.085, 0.095, 0.058, 0.016, 0.16, flip);
        surfaceText(m, "yellow", at, n, logo.name, 0.008);
        surfaceText(m, "red", at, n, logo.dot, 0.008);
        surfaceText(m, "black", at, n, letters("66501", u - k * 0.33, 1.83, 0.14, flip, { width: 0.62, weight: 0.14, gap: 0.16 }), 0.004);
      }
    },
  },
  // 66701 since its 2010s repaint: yellow cabs back to the doors, blue between, GBRf across the wall
  gbrf: {
    colors: { blue: "#23427a", amber: "#f2ae1c", roofLine: "#dd6a35" },
    paint: {
      number: "66701",
      wall: [
        row(FOOT, 1.725, ["amber"]),
        row(1.725, EAVES, ["amber", "blue", "amber"], upright(-(doorAt(-1)[0] - 0.03), doorAt(1)[0] - 0.03)),
      ],
      roof: [
        row(EAVES, 3.2, ["blue"]),
        row(3.2, LINE[0], ["blue", "amber", "blue"], upright(-(doorAt(-1)[0] - 0.03), doorAt(1)[0] - 0.03)),
        row(LINE[0], LINE[1], ["roofLine"]),
        row(LINE[1], CROWN, ["blue"]),
      ],
      upper: "amber", lower: "amber", visor: "blue", soffit: "amber",
      chin: [[0, 1.33], [1.19, 1.33]],
      shade, rail: "steel", flash: "waist", numberMat: "black", doorHead: "amber",
    },
    letter: (m, s) => {
      const at = onWall(s), n: Vec3 = [0, 0, s], flip = s < 0;
      onRibs(m, s, "amber", filling("66701", 1.83, 3.97, 1.98, 0.5, 0.19, 0.2, flip));
      onRibs(m, s, "amber", filling("GBR", flip ? -2.18 : -2.89, flip ? 0.63 : -0.08, 1.98, 0.85, 0.2, 0.13, flip));
      onRibs(m, s, "amber", letterF(flip ? -2.28 : 0.02, 1.98, 0.85, flip));
      for (const e of [-1, 1]) surfaceText(m, "black", at, n, word("GB Railfreight", e * 9.2, 2.03, 0.16, 0.085, 0.022, 0, flip), 0.004);
    },
  },
};

const liveryOf = (v?: ParamValues): Class66Livery => (v?.livery ?? "ews") as Class66Livery;
const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({ ...BASE, ...shades(l.colors) });

/** The operator's name on the middle of the face, under the waist. */
function faceName(m: MeshBuilder, livery: Class66Livery, e: number): void {
  const at: Place = (z, y, d) => [e * (10.28 + d), y, z], n: Vec3 = [e, 0, 0], k = -e;
  if (livery === "freightliner") {
    const plate: Array<[number, number]> = [[-0.36, 2.03], [0.34, 2.03], [0.36, 2.19], [-0.34, 2.19]];
    surfaceDecal(m, "green", at, n, [plate.map(([a, y]): [number, number] => [k * a, y])], 0.005);
    const logo = freightliner(0, 2.07, 0.095, 0.058, 0.016, 0.16, e > 0);
    surfaceText(m, "yellow", at, n, logo.name, 0.009);
    surfaceText(m, "red", at, n, logo.dot, 0.009);
  } else if (livery === "gbrf") surfaceText(m, "black", at, n, word("GB Railfreight", 0, 2.06, 0.075, 0.038, 0.011, 0, e > 0), 0.005);
}

/** The Class 66. */
export function brClass66(v?: ParamValues): MeshBuilder {
  const key = liveryOf(v), l = LIVERIES[key], m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => {
    class66Body(m, l.paint, l.letter);
    if (key !== "ews") m.scope("face lettering", () => { for (const e of [1, -1]) faceName(m, key, e); });
  });
  class66Under(m, l.paint);
  return m;
}

/** The Class 66 for distant views (docs/models/lod.md, lodLocos.ts): visor roof, screens, the paint's main fields. */
export function brClass66Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const key = liveryOf(v), l = LIVERIES[key], p = l.paint;
  const wall = key === "ews" ? "body" : key === "gbrf" ? "blue" : "green";
  const mid: Band[] = [[1.2, 5, wall]];
  const body: PlanBody = {
    tip: (y) => (y < WAIST ? 10.27 : visor(Math.max(y, EAVES))),
    half: (y) => (y <= EAVES ? HALF : ROOF.find((r) => y <= r[0] + 1e-6)![1]),
    end: (y) => [[0, 0], [0.05, y <= EAVES ? HALF : ROOF.find((r) => y <= r[0] + 1e-6)![1]]],
    heights: [FOOT, EAVES, 3.567, 3.87],
    face: [[1, WAIST, p.lower], [WAIST, EAVES, p.upper], [EAVES, 5, p.visor]],
    side: mid,
    top: p.visor,
  };
  return locoLod({
    palette: { ...paletteOf(l), [LOD_GLASS]: DIESEL_PALETTE.glass! },
    shells: [planBodyLod(body, {
      endWindows: screen(SCREEN[0]![0], SCREEN[1]![0], SCREEN[0]![1], SCREEN[2]![1]),
      sideWindows: [{ u: [RADIATOR.x[1]![0], RADIATOR.x[0]![1]], y: [RADIATOR.y[0], RADIATOR.y[1]], mat: "mesh" }],
    })],
    boxes: [
      // the gold band and its step down to the radiators, the coloured cabs: a sheet over the wall
      ...(key === "ews" ? ([[[-3.3, doorAt(1)[1]], [2.3, 3.0]], [[-doorAt(-1)[1], -2.0], [SILL[1], 2.3]]] as const).map(([x, y]) => ({ name: "gold band", mat: "gold", x, y, w: [HALF + 0.01, HALF + 0.01] as [number, number], top: false as const })) : [-1, 1].map((e) => ({ name: "cab", mat: p.upper, x: (e > 0 ? [key === "gbrf" ? 6.95 : 8.72, 10.17] : [-10.17, key === "gbrf" ? -7.68 : -8.72]) as [number, number], y: [FOOT, EAVES] as const, w: HALF + 0.01, top: false as const }))),
      { name: "silencer", mat: "exhaust", x: [SILENCER[0], SILENCER[1]], y: [3.5, 3.95], w: 0.7 },
      { name: "fuel tank", mat: "tank", x: [TANK[0], TANK[1]], y: [0.3, 1.3], w: 1.2 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 2.8, top: 1.3 })),
  }, budget);
}
