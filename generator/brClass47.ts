// The British Rail Class 47, the Brush Type 4: a Co-Co diesel-electric of 512 built by Brush and Crewe
// from 1962. Drawn from photographs of D1705 (two-tone green), 47 401 (BR blue) and 47 828 (InterCity
// Swallow); assets/br-class-47/SOURCES.md, docs/models/recognisable-locos.md.
// Body: brClass47Body.ts; bogies, boxes and end gear: brClass47Under.ts.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { DIESEL_PALETTE, paint as C, type Band, type PlanBody } from "./dieselParts.ts";
import { enumParam } from "./emuParts.ts";
import { lerpTable, rect, surfaceDecal, type Place } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { locoLod, planBodyLod, screen } from "./lodLocos.ts";
import { clip, rounded, surfaceText, word, wordFit } from "./brClass66Body.ts";
import { CROWN, EAVES, FOOT, ROOF, SCREEN, WAIST, class47Body, halfAt, onWall, type Class47Paint } from "./brClass47Body.ts";
import { PIVOT, class47Under, type Class47Gear } from "./brClass47Under.ts";

/** The liveries' order and titles are the shipped ones. */
export const CLASS47_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", { twoToneGreen: "Two-tone green", brBlue: "BR blue", intercity: "InterCity" })];
export type Class47Livery = "twoToneGreen" | "brBlue" | "intercity";

type Pt = [number, number];

const BASE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  rubber: C("#1d1f20", 0.8),
  sideGlass: { ...C("#4a565c", 0.2), glass: true },
  sash: C("#3a4245", 0.5),
  deep: C("#17191a", 0.9),
  fin: C("#3c4142", 0.8),
  fitting: C("#2f3132", 0.7),
  yellow: C("#eab91f"),
  faceShade: C("#cfa21a"),
  chequer: C("#9b9a90", 0.6),
  chrome: C("#c3c5c1", 0.4),
  ventLip: C("#c9ccc6", 0.6),
  lampTail: { ...C("#7c1d1f", 0.3), lamp: { role: "tail" } },
  lampClear: { ...C("#e4e0cc", 0.3), lamp: { role: "head" } },
  blind: C("#232628", 0.6),
  blindWhite: C("#e9ebe6", 0.6),
  warning: C("#efc71e"),
  under: C("#242526", 0.9),
  tank: C("#414243", 0.8),
  tankEdge: C("#565856", 0.7),
  bogie: C("#3a3935", 0.85),
  bogieEdge: C("#4a4843", 0.8),
  spring: C("#3d3b37", 0.8),
  tyre: { color: "#55514b", metallic: 0.2, roughness: 0.6 },
  wheel: C("#383531", 0.8),
  buffer: C("#2b2c2c", 0.6),
  bufferWorn: C("#4c4c49", 0.5),
  hose: C("#1f2021", 0.8),
  hosePale: C("#5a5852", 0.8),
  cockRed: C("#b3342a", 0.6),
  cockYellow: C("#d2ab2c", 0.6),
  cockOrange: C("#c9682f", 0.6),
  jumper: C("#dc6a2a", 0.6),
  whitePipe: C("#d6d7d1", 0.5),
  beamRed: C("#b92b26"),
  cream: C("#dccf9f"),
  gold: C("#c79a3a"),
};

interface Livery { colors: Record<string, MaterialSpec>; paint: Class47Paint; gear: Class47Gear; letter: (m: MeshBuilder, s: -1 | 1) => void }

/** `text` in capitals `h` high filling u0 .. u1 as the reader sees it. */
function filling(text: string, u0: number, u1: number, v: number, h: number, weight: number, gap: number, flip: boolean, slant = 0): Pt[] {
  const base = (width: number): number => wordWidth(text, h, { width, weight, gap });
  const width = (u1 - u0 - base(0)) / (base(1) - base(0));
  return letters(text, u0, v, h, false, { width, weight, gap, slant }).map(([u, y]): Pt => [flip ? -u : u, y]);
}

/** The side folds at the waist: paint that crosses it is cut there, or it would sink into the wall. */
const crosses = (q: ReadonlyArray<Pt>): boolean => q.some(([, v]) => v < WAIST - 1e-6) && q.some(([, v]) => v > WAIST + 1e-6);
const folded = (q: Pt[]): Ring[] => {
  if (!crosses(q)) return [q];
  const turned = q.map(([u, v]): Pt => [v, u]);
  return [clip(turned, 0, WAIST), clip(turned, WAIST, 9)].map((p) => p.map(([v, u]): Pt => [u, v]));
};
/** What a side's lettering is drawn with: positions from the reader's left, 0 the middle of the locomotive. */
interface Side { at: Place; n: Vec3; flip: boolean; put: (mat: string, polys: ReadonlyArray<ReadonlyArray<readonly [number, number]>>, d: number) => void; text: (mat: string, tris: Pt[], d: number) => void }
const sideOf = (m: MeshBuilder, s: -1 | 1): Side => {
  const at = onWall(s), n: Vec3 = [0, 0, s], flip = s < 0;
  return {
    at, n, flip,
    put: (mat, polys, d) => surfaceDecal(m, mat, at, n, polys.flatMap((q) => folded(q.map(([u, v]): Pt => [flip ? -u : u, v]))), d),
    text: (mat, tris, d) => {
      const whole = tris.filter((_, i) => !crosses(tris.slice(i - (i % 3), i - (i % 3) + 3)));
      surfaceText(m, mat, at, n, whole, d);
      for (let i = 0; i < tris.length; i += 3) if (crosses(tris.slice(i, i + 3))) surfaceDecal(m, mat, at, n, folded(tris.slice(i, i + 3)), d);
    },
  };
};
const oval = (n: number, a: number, b: number, u: number, v: number): Ring => ngon(n, 1, Math.PI / n, 0, 0).map(([x, y]): Pt => [u + x * a, v + y * b]);

const LIVERIES: Record<Class47Livery, Livery> = {
  // D1705 "Sparrowhawk" as preserved on the Great Central Railway: dark over light green, the yellow panel
  // between the lower dark band and the waist, the four-character headcode 2B32
  twoToneGreen: {
    colors: {
      dark: C("#34503f"), light: C("#71866a"), roofPaint: C("#616f5d", 0.7), roofShade: C("#4b5748", 0.8), seam: C("#26392e"), slat: C("#6f7f69", 0.7), crestRed: C("#a33c30"), plateRed: C("#22262a"),
    },
    paint: {
      bands: [[1.67, "dark"], [WAIST, "light"], [9, "dark"]], face: "yellow", wrap: false, surround: "dark", cabTop: null, roof: "roofPaint", seam: "seam", slat: "slat",
      headcode: "2B32", rail: "chrome", grab: "fitting", iron: "yellow", signs: false, line: false,
    },
    gear: { cowl: "dark", beam: "beamRed", housing: "beamRed", cover: "yellow", pipe: "whitePipe", jumpers: false },
    letter: (m, s) => {
      const { put, text, flip } = sideOf(m, s);
      // the number is on all four cab sides, the works plate under it at the radiator's end
      for (const u of [-8.66, 8.66]) text("white", filling("D1705", u - 0.3, u + 0.3, 2.23, 0.15, 0.225, 0.11, flip), 0.006);
      const r = -s * 8.66;
      put("cream", [oval(14, 0.14, 0.08, r, 2.05)], 0.004);
      put("deep", [oval(14, 0.125, 0.067, r, 2.05)], 0.008);
      put("cream", [rect(r - 0.07, 2.065, r + 0.07, 2.078), rect(r - 0.085, 2.035, r + 0.085, 2.048)], 0.011);
      // the emblem between the +X porthole and the side door: a lion on a wheel in a ring, its two bars
      const c = s * 2.35, v = 2.025;
      put("cream", [oval(16, 0.125, 0.185, c, v), rect(c - 0.39, v - 0.045, c - 0.11, v + 0.03), rect(c + 0.11, v - 0.045, c + 0.39, v + 0.03)], 0.004);
      put("light", [oval(16, 0.108, 0.167, c, v), rect(c - 0.375, v - 0.032, c - 0.12, v + 0.017), rect(c + 0.12, v - 0.032, c + 0.375, v + 0.017)], 0.007);
      put("cream", [rect(c - 0.35, v - 0.016, c - 0.14, v + 0.001), rect(c + 0.14, v - 0.016, c + 0.35, v + 0.001), [[c - 0.07, v - 0.12], [c + 0.07, v - 0.12], [c + 0.095, v - 0.04], [c - 0.095, v - 0.04]]], 0.01);
      // the lion, facing the reader's left, with the wheel; the crown over it
      put("cream", [[[c - 0.075, v - 0.03], [c + 0.055, v - 0.03], [c + 0.07, v + 0.05], [c - 0.03, v + 0.085]], [[c - 0.085, v + 0.04], [c - 0.03, v + 0.03], [c - 0.01, v + 0.095], [c - 0.06, v + 0.105]]], 0.013);
      put("crestRed", [[[c - 0.045, v + 0.115], [c + 0.045, v + 0.115], [c + 0.055, v + 0.15], [c, v + 0.14], [c - 0.055, v + 0.15]], [[c - 0.03, v - 0.1], [c + 0.03, v - 0.1], [c + 0.03, v - 0.06], [c - 0.03, v - 0.06]]], 0.016);
      const p = -s * 3.5;
      put("cream", [rounded(rect(p - 0.83, 1.885, p + 0.83, 2.125) as Pt[], 0.03, 2)], 0.012);
      put("plateRed", [rounded(rect(p - 0.812, 1.903, p + 0.812, 2.107) as Pt[], 0.025, 2)], 0.017);
      text("cream", filling("SPARROWHAWK", p - 0.75, p + 0.75, 1.945, 0.12, 0.17, 0.2, flip), 0.021);
    },
  },
  // 47 401 "North Eastern" as preserved at the Midland Railway Centre: yellow round the cab windows and
  // the corner, the plated panel with two marker lights
  brBlue: {
    colors: {
      blue: C("#2d5f79"), roofPaint: C("#3f6b80", 0.6), roofShade: C("#2f5365", 0.8), seam: C("#1d4257"), slat: C("#5f8595", 0.7), crestRed: C("#b5392d"),
    },
    paint: {
      bands: [[9, "blue"]], face: "yellow", wrap: true, surround: "yellow", cabTop: "yellow", roof: "roofPaint", seam: "seam", slat: "slat",
      headcode: null, rail: "chrome", grab: "yellow", iron: "yellow", signs: false, line: false,
    },
    gear: { cowl: "under", beam: "beamRed", housing: "fitting", cover: "fitting", pipe: "whitePipe", jumpers: false },
    letter: (m, s) => {
      const { put, text, flip } = sideOf(m, s);
      text("white", [...filling("47", -6.87, -6.6, 2.255, 0.15, 0.2, 0.12, flip), ...filling("401", -6.51, -6.15, 2.255, 0.15, 0.2, 0.12, flip)], 0.006);
      put("white", [rect(-6.68, 1.99, -6.4, 2.19)], 0.004);
      put("blue", [rect(-6.672, 1.998, -6.408, 2.182)], 0.007);
      put("white", [2.16, 2.13, 2.1, 2.07, 2.04, 2.015].map((y, i) => rect(-6.655, y - 0.006, -6.655 + (i % 2 ? 0.18 : 0.23), y + 0.006)), 0.01);
      // the double arrow by the side door, which stands toward the +X end on both sides
      const c = s * 1.42, w = 0.62, h = 0.39, y0 = 2.15, P = (q: ReadonlyArray<Pt>): Pt[] => q.map(([a, b]) => [c + (a - 0.5) * w, y0 + b * h]);
      put("white", [
        P([[0, 0.62], [1, 0.62], [1, 0.76], [0, 0.76]]), P([[0, 0.24], [1, 0.24], [1, 0.38], [0, 0.38]]),
        P([[0.22, 1], [0.42, 1], [0.72, 0.76], [0.52, 0.76]]), P([[0.52, 0.62], [0.72, 0.62], [0.48, 0.38], [0.28, 0.38]]), P([[0.28, 0.24], [0.48, 0.24], [0.78, 0], [0.58, 0]]),
      ], 0.005);
      const p = -s * 1.78;
      put("chrome", [rounded(rect(p - 0.635, 2.39, p + 0.635, 2.63) as Pt[], 0.03, 2)], 0.012);
      put("crestRed", [rounded(rect(p - 0.617, 2.408, p + 0.617, 2.612) as Pt[], 0.02, 2)], 0.017);
      text("white", word("North Eastern", flip ? -p : p, 2.45, 0.125, wordFit("North Eastern", 1.1, 0.022), 0.022, 0, flip), 0.021);
      put("gold", [ngon(14, 0.13, 0, p, 2.845)], 0.006);
      put("cream", [ngon(14, 0.112, 0, p, 2.845)], 0.01);
      put("blue", [ngon(10, 0.07, 0, p, 2.845)], 0.013);
      put("crestRed", [[[p - 0.035, 2.85], [p + 0.035, 2.85], [p + 0.03, 2.9], [p - 0.03, 2.9]]], 0.016);
      put("gold", [[[-6.61, 2.6], [-6.56, 2.53], [-6.51, 2.6], [-6.52, 2.69], [-6.6, 2.69]]], 0.006);
    },
  },
  // 47 828 in InterCity Swallow: dark grey over a white, red and white base, the swallow and INTERCITY in grey
  intercity: {
    colors: {
      grey: C("#474d4e"), white2: C("#e4e4e0"), red: C("#d13a2e"), roofPaint: C("#3f4445", 0.7), roofShade: C("#33383a", 0.8), seam: C("#2b3031"), slat: C("#5c6364", 0.7), cantrail: C("#e06a35"), bird: C("#a3a9aa"), ink: C("#26282a"),
    },
    paint: {
      bands: [[1.77, "white2"], [1.94, "red"], [2.04, "white2"], [9, "grey"]], face: "yellow", wrap: true, surround: "grey", cabTop: null, roof: "roofPaint", seam: "seam", slat: "slat",
      headcode: null, rail: "white", grab: "white", iron: "white", signs: true, line: true,
    },
    gear: { cowl: "under", beam: "under", housing: "fitting", cover: "yellow", pipe: "whitePipe", jumpers: true },
    letter: (m, s) => {
      const { put, text, flip } = sideOf(m, s);
      text("ink", [...filling("47", -8.93, -8.63, 1.5, 0.155, 0.17, 0.12, flip), ...filling("828", -8.56, -8.11, 1.5, 0.155, 0.17, 0.12, flip)], 0.006);
      // the chequer plate under every cab door
      for (const e of [-1, 1]) put("chequer", [rect(e * 7.57 - 0.21, 1.37, e * 7.57 + 0.21, 1.545)], 0.006);
      // the swallow, cut into bars
      const bird: Pt[][] = [
        [[-6.816, 2.941], [-6.734, 2.688], [-6.842, 2.631], [-6.828, 2.763]],
        [[-6.842, 2.631], [-6.734, 2.688], [-6.644, 2.633], [-6.39, 2.624], [-6.44, 2.529], [-6.636, 2.516], [-6.8, 2.521], [-6.938, 2.563]],
        [[-6.39, 2.624], [-6.235, 2.66], [-6.414, 2.584]], [[-6.414, 2.584], [-6.155, 2.446], [-6.44, 2.529]],
        [[-6.8, 2.521], [-6.636, 2.516], [-6.65, 2.4], [-6.777, 2.436]], [[-6.777, 2.436], [-6.65, 2.4], [-6.55, 2.139]],
      ];
      put("bird", bird, 0.005);
      put("grey", Array.from({ length: 22 }, (_, i) => rect(-6.95, 2.165 + i * 0.036, -6.15, 2.175 + i * 0.036)), 0.008);
      text("bird", filling("INTERCITY", -4.87, -1.42, 2.255, 0.55, 0.15, 0.1, flip, 0.12), 0.005);
      put("bird", [[-4.86, 2.255], [-4.47, 2.255], [-3.77, 2.255]].map(([u, v]) => rect(u! - 0.05, v!, u! + 0.12, v! + 0.03)), 0.008);
      // data panel behind the cab, the overhead line warning at the cantrail
      put("ink", [2.1, 2.07, 2.04].map((y, i) => rect(-6.96, y - 0.47, -6.8 - i * 0.02, y - 0.462)), 0.006);
      for (const u of [-7.0, 7.0]) { put("white", [rect(u - 0.045, 2.86, u + 0.045, 3.03)], 0.012); put("warning", [[[u - 0.038, 2.93], [u + 0.038, 2.93], [u, 3.0]], rect(u - 0.038, 2.875, u + 0.038, 2.91)], 0.016); }
    },
  },
};

const liveryOf = (v?: ParamValues): Class47Livery => (v?.livery ?? "twoToneGreen") as Class47Livery;
const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({ ...BASE, ...l.colors });

/** The Class 47. */
export function brClass47(v?: ParamValues): MeshBuilder {
  const l = LIVERIES[liveryOf(v)], m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => class47Body(m, l.paint, l.letter));
  class47Under(m, l.gear);
  return m;
}

/** The Class 47 for distant views (docs/models/lod.md, lodLocos.ts): the cab's lean and dome, the screens, the paint's bands. */
export function brClass47Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = LIVERIES[liveryOf(v)], p = l.paint;
  const bands: Band[] = [...p.bands.map(([top, mat], i): Band => [i ? p.bands[i - 1]![0] : 1, Math.min(top, 3.2), mat]), [3.2, 5, p.roof]];
  const low = p.bands.length > 1 && !p.wrap ? p.bands[0]![0] : 1;
  const half = (y: number): number => (y <= EAVES ? halfAt(y) : lerpTable(ROOF, y));
  const body: PlanBody = {
    tip: (y) => lerpTable([[FOOT, 9.29], [WAIST, 9.29], [2.56, 9.13], [3.24, 8.92], [3.6, 8.5], [CROWN, 7.4]], y),
    half,
    end: (y) => [[0, 0], [y <= WAIST ? 0.2 : 0.12, half(y)]],
    heights: [FOOT, WAIST, 2.56, 3.2, 3.6, CROWN],
    face: [...(low > 1 ? [[1, low, p.bands[0]![1]] as Band] : []), [low, WAIST + 0.05, p.face], [WAIST + 0.05, 3.2, p.surround], [3.2, 5, p.roof]],
    side: bands,
    top: p.roof,
  };
  return locoLod({
    palette: { ...paletteOf(l), [LOD_GLASS]: DIESEL_PALETTE.glass! },
    shells: [planBodyLod(body, { endWindows: screen(SCREEN.z[0], SCREEN.z[1], SCREEN.y[0], SCREEN.y[1]) })],
    boxes: [
      ...(p.cabTop ? [-1, 1].map((e) => ({ name: "cab", mat: p.cabTop!, x: (e > 0 ? [7.3, 8.75] : [-8.75, -7.3]) as [number, number], y: [WAIST, 3.1] as const, w: [halfAt(WAIST) + 0.01, halfAt(3.1) + 0.01] as [number, number], top: false as const })) : []),
      ...(p.headcode ? [-1, 1].map((e) => ({ name: "headcode", mat: "blind", x: (e > 0 ? [9.2, 9.31] : [-9.31, -9.2]) as [number, number], y: [1.82, 2.3] as const, w: 0.62 })) : []),
      { name: "battery boxes", mat: "tank", x: [-1.66, 1.74], y: [0.35, 1.3], w: 1.15 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 2.8, top: 1.3 })),
  }, budget);
}
