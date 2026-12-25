// The CSD Y-type coach in its green paint: the 1st class A (Aa) and the 2nd class B (Ba) on the
// 24.5 m UIC-Y body of Waggonbau Bautzen (cdYCoachBody.ts). See docs/models/csd-coaches.md.
//
// Measured with a camera fitted to photo-rd-250817-stanice-mseno-vlak-kzc-2.jpg, the Ba
// 51 54 20-41 322-8 in this paint (window edges within 2 cm), source metres from the coupling plane:
//   compartment windows 1.3 m wide every 1.9 m from 3.1, toilet windows 1.8..2.6 and 21.9..22.7,
//   frames 1.2 m high under the eave, half of each a drop light; doors 0.93 m, their light
//   0.38 x 0.97 m near the handle; handrail at 1.63 from the end, 1.17..1.9 m over the rail
//   black sole bar 0.9..1.12 m from door to door, the green ending above it; yellow door sills
//   class numeral 0.21 m high between the toilet and the next window, foot at 2.53 m
//   CSD 0.2 m, the number 0.15 m (its middle underlined) and the class 0.14 m amid the side
// and from the green ABa 2041 (9 compartments, 2.12 m apart): the yellow first class line, 0.1 m
// deep, from 1.5 m under the eave to the far toilet - not over the doors, and none on a Ba.
// The bogie is measured on photo-bogie-goerlitz-v-2009.jpg at 379 px/m.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { ngon, type Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import type { Coach, Pt, Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamValues } from "./design.ts";
import { CLASSIC_GREEN_PARAMS, CSD, RUNNING_NUMBERS, type PxBox } from "./csdCoaches.ts";
import { strokeText } from "./strokeFont.ts";
import { liveryCoachLod } from "./lodTrams.ts";
import type { BodyGeo, DoorSpec, LiveryCoachSpec, LiverySide, Win } from "./liveryCoach.ts";
import { archSection, boxPoly, buildYCoach, decal, type UnderItem, type YDetails } from "./cdYCoachBody.ts";

const L = 24.5;
/** The black sole bar's top, and the green body's foot beyond the doors. */
const SOLE = 1.12;
/** The end's high arch: half width by height. */
const ARCH: Pt[] = [[1.485, 3.358], [1.42, 3.548], [1.3, 3.726], [1.12, 3.89], [0.9, 4.019], [0.64, 4.117], [0.36, 4.176], [0.14, 4.197], [0, 4.2]];

const PALETTE: Record<string, MaterialSpec> = {
  green: { color: "#2f4a31", roughness: 0.5 },
  sole: { color: "#1b1c1d", roughness: 0.7 },
  yellow: { color: "#e8d21c", roughness: 0.5 },
  tread: { color: "#e2b21c", roughness: 0.6 },
  marking: { color: "#ecc02a", roughness: 0.5 },
  roof: { color: "#b3b8ba", roughness: 0.6 },
  roofSeam: { color: "#8f9496", roughness: 0.8 },
  vent: { color: "#a6abad", roughness: 0.6 },
  frame: { color: "#ced3d5", metallic: 0.2, roughness: 0.4 },
  rail: { color: "#cfd3d4", metallic: 0.2, roughness: 0.4 },
  rubber: { color: "#1f2021", roughness: 0.8 },
  plate: { color: "#2b2c2c", roughness: 0.7 },
  reflector: { color: "#7a221c", roughness: 0.4 },
  table: { color: "#ecc02a", roughness: 0.6 },
  equipment: { color: "#2f302f", roughness: 0.8 },
  lampCock: { color: "#c22a24", roughness: 0.5 },
  curtain: { color: "#c9c0a4", roughness: 0.9 },
  lampRed: { color: "#98191f", roughness: 0.3, lamp: { role: "tail" } },
  // the running gear is painted black, the wheels are dull but for the tread
  bogie: { color: "#2a2a29", roughness: 0.75 },
  spring: { color: "#5a5a58", metallic: 0.1, roughness: 0.6 },
  steel: { color: "#4e5051", metallic: 0.25, roughness: 0.6 },
  wheel: { color: "#2e2d2b", roughness: 0.85 },
};

/** A coil spring of `n` turns on its core, between two seats. */
function coil(m: MeshBuilder, x: number, z: number, r: number, y0: number, y1: number, n: number): void {
  const p = (y1 - y0) / n;
  m.prism("bogie", ngon(6, r * 0.62, 0, x, z), y0, y1, false);
  for (let k = 0; k < n; k++) {
    m.prism("spring", ngon(8, r, 0, x, z), y0 + (k + 0.12) * p, y0 + (k + 0.72) * p);
    m.cap("spring", ngon(8, r, 0, x, z), y0 + (k + 0.12) * p, false);
  }
}

/**
 * The Goerlitz V bogie, 2.5 m wheelbase on 0.9 m wheels: a deep side beam, 0.2 m at the middle
 * and stepped down at its ends; between each axle's two springs a big square axle box over a
 * dished cradle; the swing plank with two cans, its hangers and the upright damper before them;
 * the brake blocks and their beams behind.
 */
export function goerlitz(c: Coach, xc: number): void {
  const m = c.m;
  const x = c.X(xc);
  const ay = 0.45 * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const d of [-1.25, 1.25]) m.scope("wheelset", () => c.wheelset(x + d, 0.45));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const at = (z0: number, z1: number) => side(s, z0, z1);
        for (const e of [-1, 1]) {
          const half: Pt[] = [[x, 0.62], [x + e * 1.72, 0.61], [x + e * 1.72, 0.7], [x + e * 1.3, 0.76], [x, 0.82]];
          m.sweep("bogie", "z", half, at(0.92, 1.07)[0], half, at(0.92, 1.07)[1]);
          const toe: Pt[] = [[x + e * 1.72, 0.52], [x + e * 2.06, 0.5], [x + e * 2.06, 0.69], [x + e * 1.72, 0.7]];
          m.sweep("bogie", "z", toe, at(0.92, 1.07)[0], toe, at(0.92, 1.07)[1]);
          const ax = x + e * 1.25;
          for (const d of [-0.29, 0.29]) coil(m, ax + d, s * 1.0, 0.152, 0.32, 0.61, 3);
          const box: Pt[] = [[ax - 0.13, 0.27], [ax + 0.13, 0.27], [ax + 0.14, 0.44], [ax + 0.1, 0.56], [ax - 0.1, 0.56], [ax - 0.14, 0.44]];
          m.sweep("bogie", "z", box, s * 0.86, box, s * 1.14);
          const cap = ngon(10, 0.095, 0, ax, ay);
          m.sweep("equipment", "z", cap, s * 1.14, cap, s * 1.18);
          const cradle: Pt[] = [[ax - 0.45, 0.32], [ax - 0.45, 0.27], [ax - 0.2, 0.17], [ax, 0.145], [ax + 0.2, 0.17], [ax + 0.45, 0.27], [ax + 0.45, 0.32]];
          m.sweep("bogie", "z", cradle, s * 0.89, cradle, s * 1.12);
          // the guide link at the cradle's outer end
          block(m, "bogie", x + e * 1.72 - 0.05, x + e * 1.72 + 0.05, 0.3, 0.56, ...at(0.95, 1.05));
          // the swing hangers and the wheel guards beside them
          block(m, "bogie", x + e * 0.5 - 0.03, x + e * 0.5 + 0.03, 0.3, 0.64, ...at(0.98, 1.05));
          block(m, "bogie", x + e * 0.62 - 0.035, x + e * 0.62 + 0.035, 0.2, 0.64, ...at(0.93, 1.09));
          // the secondary spring under its can
          coil(m, x + e * 0.24, s * 0.99, 0.17, 0.32, 0.42, 1);
          m.prism("bogie", ngon(10, 0.19, 0, x + e * 0.24, s * 0.99), 0.42, 0.56);
          m.cap("bogie", ngon(10, 0.19, 0, x + e * 0.24, s * 0.99), 0.42, false);
          // the inner brake block before the wheel, and its hanger
          block(m, "bogie", x + e * 0.74 - 0.05, x + e * 0.74 + 0.05, 0.3, 0.6, ...at(0.68, 0.82));
        }
        const plank: Pt[] = [[x - 0.7, 0.21], [x - 0.42, 0.18], [x + 0.42, 0.18], [x + 0.7, 0.21], [x + 0.7, 0.3], [x + 0.55, 0.33], [x - 0.55, 0.33], [x - 0.7, 0.3]];
        m.sweep("bogie", "z", plank, s * 0.88, plank, s * 1.1);
        // the damper, its sleeve over the rod, and its bracket on the beam
        m.prism("equipment", ngon(8, 0.058, 0, x, s * 1.15), 0.5, 0.79);
        m.cap("equipment", ngon(8, 0.058, 0, x, s * 1.15), 0.5, false);
        m.prism("bogie", ngon(8, 0.045, 0, x, s * 1.15), 0.22, 0.5, false);
        m.cap("bogie", ngon(8, 0.045, 0, x, s * 1.15), 0.22, false);
        block(m, "bogie", x - 0.12, x + 0.12, 0.66, 0.84, ...at(1.06, 1.108));
      }
      block(m, "bogie", x - 0.26, x + 0.26, 0.4, 0.78, -0.94, 0.94);
      for (const d of [-0.74, 0.74]) block(m, "bogie", x + d - 0.04, x + d + 0.04, 0.4, 0.5, -0.67, 0.67);
      for (const d of [-1.88, 1.88]) block(m, "bogie", x + d - 0.05, x + d + 0.05, 0.54, 0.66, -0.94, 0.94);
    });
  });
}

/** What hangs under the 1st class coach (as under the ABa 2041): two battery pairs, the tank, two boxes. */
const A_UNDER: UnderItem[] = [
  { kind: "box", x0: 6.4, x1: 8.25, y0: 0.36 },
  { kind: "box", x0: 8.7, x1: 10.6, y0: 0.36 },
  { kind: "tank", x0: 11.6, x1: 13.4, y0: 0.42 },
  { kind: "box", x0: 13.7, x1: 15.0, y0: 0.4 },
  { kind: "box", x0: 15.4, x1: 17.8, y0: 0.42 },
];
/** Under the photographed Ba: a tall box, the air inlet's housing, the long tank, a box by the bogie. */
const B_UNDER: UnderItem[] = [
  { kind: "box", x0: 6.45, x1: 7.6, y0: 0.34 },
  { kind: "tank", x0: 9.0, x1: 11.2, y0: 0.45 },
  { kind: "box", x0: 11.6, x1: 12.75, y0: 0.36 },
  { kind: "tank", x0: 13.9, x1: 16.0, y0: 0.42 },
  { kind: "box", x0: 16.6, x1: 18.3, y0: 0.46 },
];

/** An entrance door: a folding leaf, drawn as one that swings inward on the jamb toward the nearer end. */
const door = (x0: number, glass: PxBox): DoorSpec => ({ box: [x0, 19.3, x0 + 10, 38], glass: [glass], paint: "green", opens: { kind: "swing", leaves: 1, from: x0 < 120 ? "low" : "high" } });

/** The small yellow signs on the sole bar: framed boxes and lines of writing, source x and width. */
const SOLE_SIGNS: Array<[number, number, "box" | "line"]> = [[3.4, 1.5, "line"], [9.3, 0.3, "box"], [9.75, 0.3, "box"], [10.5, 0.28, "box"], [11.0, 0.5, "line"], [11.75, 0.22, "box"], [12.3, 0.4, "line"], [12.95, 0.35, "line"], [13.45, 0.45, "box"], [16.0, 0.8, "line"]];

function greenSpec(variant: string): { spec: LiveryCoachSpec; details: YDetails } {
  const first = variant === "classA";
  const n = first ? 9 : 10;
  const inner = Array.from({ length: n }, (_, k): PxBox => {
    const x = first ? 31.1 + 21.2 * k : 31 + 19 * k;
    return [x, 19.4, x + 13, 31.2];
  });
  const windows: Win[] = [[[18, 19.4, 26, 31.2], "frosted"], ...inner, [[219, 19.4, 227, 31.2], "frosted"]];
  const at: LiverySide = {
    windows,
    doors: [door(5, [9.3, 20.2, 13.1, 29.7]), door(230, [231.9, 20.2, 235.7, 29.7])],
    ...(first ? { paint: [{ box: [15, 18.2, 230, 19.2], mat: "yellow" }] } : {}),
    numberAt: 123,
  };
  const body: BodyGeo = {
    length: L,
    section: archSection([[1.46, 0.9], [1.5, 1.1], [1.5, 3.2]], ARCH),
    plan: [[0.2, 1.4], [1.6, 1.5], [L - 1.6, 1.5], [L - 0.2, 1.4]],
    top: [[0.2, 4.2], [L - 0.2, 4.2]],
    bottom: [[0.2, SOLE], [1.55, SOLE], [1.56, 0.9], [L - 1.56, 0.9], [L - 1.55, SOLE], [L - 0.2, SOLE]],
    bogies: [3.7, 20.8],
    canvas: 5,
  };
  const under = first ? A_UNDER : B_UNDER;
  const number = RUNNING_NUMBERS[first ? "classA" : "classB"].number;
  const gaps = first ? [2.86, 21.65] : [2.86, 21.7];
  return {
    spec: {
      body,
      palette: PALETTE,
      bands: [[0.9, SOLE, "sole"], [SOLE, 3.2, "green"], [3.2, 4.3, "roof"]],
      endPaint: "green",
      endDoor: "green",
      end: { gangway: [7, 17, 23, 37], door: [9, 19, 21, 37], doorWindows: [[10.2, 20.2, 13.7, 28.8], [16.3, 20.2, 19.8, 28.8]], lampY: 1.4, lampZ: 1.03 },
      number,
      numberMat: "marking",
      numberY: 1.4,
      vents: [],
      ventMat: "vent",
      underframe: under.map((i): Pt[] => [[i.x0, i.y0], [i.x1, i.y0], [i.x1, 0.9], [i.x0, 0.9]]),
      steps: "y",
      entrances: { rear: true, front: true },
      handrails: [[1.63, 1.17, 1.9], [L - 1.63, 1.17, 1.9]],
      bogie: goerlitz,
      right: at,
      left: at,
    },
    details: {
      endBands: [[0.9, 4.3, "green"]],
      type: "",
      drip: "roof",
      torpedoes: [[2.5, 1.1], [2.5, -1.1], [22.0, 1.1], [22.0, -1.1]],
      ...(first ? { curtains: { sides: inner.map((_, k) => k + 2), mat: "curtain" } } : {}),
      under,
      stepEdge: "tread",
      crown: 0.16,
      lettering: (c, v, s) => {
        c.m.scope("running number", () => {
          letters(c, s, [CSD], 1.67, 0.2, 0.52, 0.006);
          letters(c, s, numberGroups(number), 1.4, 0.15, 1.25, 0.006);
        });
        c.m.scope("class code", () => {
          letters(c, s, [first ? "Aa" : "Ba"], 1.19, 0.14, 0.2, 0.006);
          // the class and serial digits are underlined, not the keeper's and the check digit
          decal(c, v, "marking", s, boxPoly({ x0: 12.3 + (s > 0 ? -0.24 : -0.45), x1: 12.3 + (s > 0 ? 0.45 : 0.24), y0: 1.355, y1: 1.375 }), 0.006);
        });
        // painted letters are bold: the same strokes again, half a stroke to the side
        c.m.scope("lettering weight", () => {
          letters(c, s, [CSD], 1.677, 0.2, 0.52, 0.0068, 0.013);
          letters(c, s, numberGroups(number), 1.404, 0.15, 1.25, 0.0068, 0.01);
        });
      },
      sideExtras: (c, v, s) => sideMarks(c, v, s, first ? "1" : "2", gaps),
    },
  };
}

/** "51 54 20-41 322-8" as it is painted: the keeper's digits, the class, the serial with its check digit. */
const numberGroups = (number: string): string[] => {
  const p = number.split(" ");
  return [`${p[0]}${p[1]}`, p[2]!, p[3]!];
};

/** One line of narrow lettering of the given width amid side s, read from outside; the groups stand a little apart. */
function letters(c: Coach, s: number, groups: string[], y: number, h: number, width: number, proud: number, shift = 0): void {
  const apart = 0.4;
  const chars = groups.reduce((a, g) => a + [...g].length, 0);
  // a letter is 0.72 of its advance wide
  const step = width / (chars - 0.28 + apart * (groups.length - 1));
  const z = s * (1.5 + proud);
  let u = c.X(12.3) - (s * width) / 2 + shift;
  const out: Vec3[] = [];
  for (const g of groups) {
    for (const [a, b] of strokeText(g, u, y, h, step * 0.72, step * 0.28, s < 0)) out.push([a, b, z]);
    u += s * step * ([...g].length + apart);
  }
  c.m.facets("marking", out, [0, 0, s]);
}

/** The class numerals beside the toilet windows, the sole bar's signs and the doors' yellow sills. */
function sideMarks(c: Coach, v: Volume, s: number, numeral: string, gaps: number[]): void {
  const m = c.m;
  m.scope("class marks", () => {
    for (const x of gaps) c.numeral(v, s, numeral, x, 2.5, 0.21, 0.0045);
  });
  m.scope("class mark weight", () => {
    for (const x of gaps) c.numeral(v, s, numeral, x + 0.014, 2.506, 0.21, 0.0052);
  });
  m.scope("sole bar signs", () => {
    for (const [x, w, kind] of SOLE_SIGNS) {
      const x0 = s > 0 ? x : L - x - w;
      const bar = (a: number, b: number, y0: number, y1: number) => decal(c, v, "marking", s, boxPoly({ x0: x0 + a, x1: x0 + b, y0, y1 }), 0.004);
      if (kind === "line") {
        bar(0, w, 1.02, 1.035);
        bar(0, w * 0.8, 0.985, 1.0);
      } else {
        const t = 0.012;
        bar(0, w, 0.96, 0.96 + t);
        bar(0, w, 1.08 - t, 1.08);
        bar(0, t, 0.96 + t, 1.08 - t);
        bar(w - t, w, 0.96 + t, 1.08 - t);
        bar(w * 0.25, w * 0.75, 1.0, 1.04);
      }
    }
  });
  m.scope("door sills", () => {
    for (const [a, b] of [[0.52, 1.48], [L - 1.48, L - 0.52]] as const) c.sidePanel(v, "tread", s, { x0: a, x1: b, y0: 1.13, y1: 1.17 }, 0.03, 0.028);
  });
  m.scope("door gutters", () => {
    for (const [a, b] of [[0.48, 1.49], [L - 1.49, L - 0.48]] as const) c.sidePanel(v, "green", s, { x0: a, x1: b, y0: 3.12, y1: 3.15 }, 0.03, 0.028);
  });
}

/** CSD A and CSD B as one parametric design (vlakosimdb csd_a, csd_b): `variant` picks the class. */
export function csdClassicGreenCoach(params?: ParamValues): MeshBuilder {
  const { spec, details } = greenSpec(resolveParams(CLASSIC_GREEN_PARAMS, params).variant!);
  return buildYCoach(spec, details);
}

/** The same coach from afar (docs/models/lod.md): no step cut, three facets to each side of the roof, the compartments as one strip of glass. */
export function csdGreenCoachFar(params?: ParamValues): MeshBuilder {
  const { spec } = greenSpec(resolveParams(CLASSIC_GREEN_PARAMS, params).variant!);
  const { bottom: _, ...body } = spec.body;
  const far: LiverySide = { ...spec.right, windows: [[31, 19.4, 214, 31.2]] };
  return liveryCoachLod({ ...spec, right: far, left: far, body: { ...body, section: archSection([[1.5, 0.9], [1.5, 3.2]], [ARCH[2]!, ARCH[4]!, ARCH[8]!]) } });
}
