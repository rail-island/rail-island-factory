// The British Rail Class 86: the 25 kV Bo-Bo electric of 1965-66 for the West Coast Main Line, drawn as
// the 86/2 with its flexicoil springs, from photographs of 86 261 "Driver John Axon G.C." (BR blue,
// 1987) and 86228 "Vulcan Heritage" (InterCity, 2002); assets/br-class-86/SOURCES.md,
// docs/models/recognisable-locos.md.
// Body: brClass86Body.ts; roof well and pantograph: brClass86Roof.ts; bogies and boxes: brClass86Under.ts.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { DIESEL_PALETTE, paint as C, type Band, type PlanBody } from "./dieselParts.ts";
import { enumParam } from "./emuParts.ts";
import { lerpTable, rect, surfaceDecal, type Place } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { locoLod, planBodyLod, screen } from "./lodLocos.ts";
import { rounded, surfaceText, word, wordFit } from "./brClass66Body.ts";
import { ARCH, EDGE, FOOT, GUTTER, SCREEN, WAIST, class86Body, halfAt, onWall, type Class86Paint } from "./brClass86Body.ts";
import { class86Roof } from "./brClass86Roof.ts";
import { PIVOT, class86Under, type Class86Gear } from "./brClass86Under.ts";

/** The liveries' order and titles are the shipped ones. */
export const CLASS86_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", { brBlue: "BR blue", intercity: "InterCity" })];
export type Class86Livery = "brBlue" | "intercity";

type Pt = [number, number];

const BASE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  rubber: C("#1d1f20", 0.8),
  sideGlass: { ...C("#4a565c", 0.2), glass: true },
  deep: C("#17191a", 0.9),
  fitting: C("#2f3132", 0.7),
  yellow: C("#eab91f"),
  faceShade: C("#cfa21a"),
  chrome: C("#c3c5c1", 0.4),
  lampTail: { ...C("#7c1d1f", 0.3), lamp: { role: "tail" } },
  lampClear: { ...C("#e4e0cc", 0.3), lamp: { role: "head" } },
  warning: C("#efc71e"),
  stripe: C("#a3272b"),
  skirt: C("#2b2c2d", 0.85),
  under: C("#242526", 0.9),
  tyre: { color: "#55514b", metallic: 0.2, roughness: 0.6 },
  wheel: C("#383531", 0.8),
  buffer: C("#2b2c2c", 0.6),
  bufferWorn: C("#4c4c49", 0.5),
  hose: C("#1f2021", 0.8),
  cockRed: C("#b3342a", 0.6),
  cockYellow: C("#d2ab2c", 0.6),
  jumper: C("#dc5a2a", 0.6),
  pipeRust: C("#8a5a3e", 0.8),
  carbon: C("#2a2b2c", 0.8),
  insulator: C("#5a2a22", 0.45),
  steel: { color: "#8a8e90", metallic: 0.3, roughness: 0.5 },
  conductor: C("#6b4a38", 0.6),
  cableRed: C("#b4322c", 0.6),
  reservoir: C("#8b9399", 0.5),
  wornEnd: C("#8a6f55", 0.8),
};

interface Livery { colors: Record<string, MaterialSpec>; paint: Class86Paint; gear: Class86Gear; letter: (m: MeshBuilder, s: -1 | 1) => void }

/** `text` in capitals `h` high filling u0 .. u1 as the reader sees it. */
function filling(text: string, u0: number, u1: number, v: number, h: number, weight: number, gap: number, flip: boolean): Pt[] {
  const base = (width: number): number => wordWidth(text, h, { width, weight, gap });
  const width = (u1 - u0 - base(0)) / (base(1) - base(0));
  return letters(text, u0, v, h, false, { width, weight, gap, slant: 0 }).map(([u, y]): Pt => [flip ? -u : u, y]);
}

/** What a side's lettering is drawn with: positions u from the reader's left, 0 the middle of the locomotive. */
interface Side { flip: boolean; put: (mat: string, polys: ReadonlyArray<ReadonlyArray<readonly [number, number]>>, d: number) => void; text: (mat: string, tris: Pt[], d: number) => void }
const sideOf = (m: MeshBuilder, s: -1 | 1): Side => {
  const at: Place = onWall(s), n: Vec3 = [0, 0, s], flip = s < 0;
  return {
    flip,
    put: (mat, polys, d) => surfaceDecal(m, mat, at, n, polys.map((q): Ring => q.map(([u, v]): Pt => [flip ? -u : u, v])), d),
    text: (mat, tris, d) => surfaceText(m, mat, at, n, tris, d),
  };
};

/** A cast nameplate: a polished rim round its field, the name in the middle (u, v, half width, half height). */
function nameplate({ put, text, flip }: Side, name: string, u: number, v: number, a: number, b: number, field: string, h: number): void {
  const q = (d: number): Ring => rounded(rect(u - a + d, v - b + d, u + a - d, v + b - d) as Pt[], 0.02, 2);
  put("chrome", [q(0)], 0.012);
  put(field, [q(0.015)], 0.017);
  text("white", word(name, flip ? -u : u, v - h * 0.46, h, wordFit(name, 2 * a - 0.13, 0.02), 0.02, 0, flip), 0.021);
}

const LIVERIES: Record<Class86Livery, Livery> = {
  // 86 261 as at Wolverhampton in April 1987: yellow round the cab windows, orange cable plates and
  // sockets on the face, no headlight
  brBlue: {
    colors: {
      blue: C("#2d5f79"), roofPaint: C("#31637d", 0.65), seam: C("#1f4660"), frame: C("#3a6d88"), slat: C("#4c4a47", 0.8), pale: C("#d3d5cd", 0.6), rim: C("#d6a91d"),
      hollow: C("#20313b", 0.9), well: C("#4a4842", 0.9), wellWall: C("#3b5663", 0.85), pantograph: { color: "#5b544c", metallic: 0.2, roughness: 0.7 }, panBase: C("#5d5a52", 0.8), roofBox: C("#6a675e", 0.8), breaker: C("#6d6a63", 0.7),
      bogie: C("#3b3831", 0.85), bogieEdge: C("#4b473e", 0.8), spring: C("#575145", 0.8), damper: C("#5a5448", 0.75), tank: C("#4a463c", 0.8), tankEdge: C("#565146", 0.8), pipePale: C("#a5a297", 0.7), plate: C("#c0392b"),
    },
    paint: { bands: [[9, "blue"]], face: "yellow", surround: "yellow", rim: "rim", roof: "roofPaint", lip: "seam", line: "pale", seam: "seam", frame: "frame", slat: "slat", rail: "chrome", grab: "yellow", late: false },
    gear: { jumper: "jumper", springCap: "blue", late: false },
    letter: (m, s) => {
      const side = sideOf(m, s), { put, text, flip } = side;
      text("white", [...filling("86", -7.94, -7.68, 2.16, 0.175, 0.23, 0.12, flip), ...filling("261", -7.59, -7.2, 2.16, 0.175, 0.23, 0.12, flip)], 0.006);
      put("white", [rect(-7.72, 1.89, -7.46, 2.09)], 0.004);
      put("blue", [rect(-7.712, 1.898, -7.468, 2.082)], 0.007);
      put("white", [2.06, 2.03, 2.0, 1.97, 1.94, 1.915].map((y, i) => rect(-7.695, y - 0.006, -7.695 + (i % 2 ? 0.16 : 0.21), y + 0.006)), 0.01);
      const c = 7.58, w = 0.62, h = 0.39, y0 = 1.89, P = (q: ReadonlyArray<Pt>): Pt[] => q.map(([a, b]) => [c + (a - 0.5) * w, y0 + b * h]);
      put("white", [
        P([[0, 0.62], [1, 0.62], [1, 0.76], [0, 0.76]]), P([[0, 0.24], [1, 0.24], [1, 0.38], [0, 0.38]]),
        P([[0.22, 1], [0.42, 1], [0.72, 0.76], [0.52, 0.76]]), P([[0.52, 0.62], [0.72, 0.62], [0.48, 0.38], [0.28, 0.38]]), P([[0.28, 0.24], [0.48, 0.24], [0.78, 0], [0.58, 0]]),
      ], 0.005);
      nameplate(side, "Driver John Axon G.C.", 0.06, 1.97, 0.97, 0.125, "plate", 0.13);
    },
  },
  // 86228 as at Stafford in May 2002: InterCity colours, the headlight, striped cable sockets, the red
  // cable and the air reservoir on the roof
  intercity: {
    colors: {
      grey: C("#474d4e"), white2: C("#e4e4e0"), red: C("#d13a2e"), roofPaint: C("#3f4445", 0.7), seam: C("#2b3031"), frame: C("#565c5e"), slat: C("#33383a", 0.8), cantrail: C("#e06a35"), ink: C("#26282a"), rim: C("#3a3f41"),
      tyre: { color: "#434445", metallic: 0.2, roughness: 0.6 }, wheel: C("#2e3031", 0.85),
      hollow: C("#1c1e1f", 0.9), well: C("#43474a", 0.9), wellWall: C("#373b3d", 0.85), pantograph: { color: "#a9ada9", metallic: 0.2, roughness: 0.6 }, panBase: C("#45494b", 0.8), breaker: C("#5b6063", 0.6),
      bogie: C("#303335", 0.85), bogieEdge: C("#3d4143", 0.8), spring: C("#3a3e41", 0.8), damper: C("#474b4e", 0.75), tank: C("#3a3e41", 0.8), tankEdge: C("#464a4c", 0.8), pipePale: C("#cfcfc6", 0.7), plate: C("#3c4244"),
    },
    paint: { bands: [[1.78, "white2"], [1.99, "red"], [2.07, "white2"], [9, "grey"]], face: "yellow", surround: "grey", rim: "rim", roof: "roofPaint", lip: "cantrail", line: "cantrail", seam: "seam", frame: "frame", slat: "slat", rail: "white2", grab: "yellow", late: true },
    gear: { jumper: "jumper", springCap: "white2", late: true },
    letter: (m, s) => {
      const side = sideOf(m, s), { put, text, flip } = side;
      text("ink", filling("86228", -7.78, -7.12, 1.44, 0.165, 0.17, 0.12, flip), 0.006);
      put("ink", Array.from({ length: 6 }, (_, i) => rect(-5.98, 1.72 - i * 0.032, -5.98 + (i % 2 ? 0.12 : 0.16), 1.728 - i * 0.032)), 0.006);
      nameplate(side, "Vulcan Heritage", -s * 3.32, 2.225, 0.76, 0.12, "plate", 0.14);
    },
  },
};

const liveryOf = (v?: ParamValues): Class86Livery => (v?.livery ?? "brBlue") as Class86Livery;
const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({ ...BASE, ...l.colors });

/** The Class 86. */
export function brClass86(v?: ParamValues): MeshBuilder {
  const l = LIVERIES[liveryOf(v)], m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => class86Body(m, l.paint, l.letter));
  m.scope("roof equipment", () => class86Roof(m, { late: l.paint.late }));
  class86Under(m, l.gear);
  return m;
}

/** The Class 86 for distant views (docs/models/lod.md, lodLocos.ts): the raked screens, the paint's bands, the box in the roof well. */
export function brClass86Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = LIVERIES[liveryOf(v)], p = l.paint, top = 3.72;
  const bands: Band[] = [...p.bands.map(([y, mat], i): Band => [i ? p.bands[i - 1]![0] : 1, Math.min(y, GUTTER), mat]), [GUTTER, 5, p.roof]];
  const half = (y: number): number => (y <= GUTTER ? halfAt(y) : lerpTable(ARCH, y));
  const body: PlanBody = {
    tip: (y) => lerpTable([[FOOT, 8.45], [WAIST, 8.45], [GUTTER, 8.28], [EDGE, 7.95], [top, 7.2]], y),
    half,
    end: (y) => [[0, 0], [0.08, half(y)]],
    heights: [FOOT, WAIST, GUTTER, EDGE, top],
    face: [[1, WAIST + 0.05, p.face], [WAIST + 0.05, GUTTER, p.surround], [GUTTER, 5, p.roof]],
    side: bands,
    top: p.roof,
  };
  return locoLod({
    palette: { ...paletteOf(l), [LOD_GLASS]: DIESEL_PALETTE.glass! },
    shells: [planBodyLod(body, { endWindows: screen(0.02, SCREEN.outer[1], SCREEN.y[0], SCREEN.y[1]) })],
    boxes: [{ name: "underframe boxes", mat: "tank", x: [-2.0, 1.9], y: [0.38, 1.29], w: 1.15 }],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 2.3, top: 1.29 })),
  }, budget);
}
