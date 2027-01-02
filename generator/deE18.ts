// The DRG class E 18 (proc-vehicle-drg-e18), the AEG 1'Do1' express electric locomotive of
// 1935, as E 18 31 in DR green stands at the Weimar museum (docs/models/germany-trains.md).
// The body with its round cab ends, its sides and its roof are in deE18Body.ts, the running gear and the buffer beams
// in deE18Gear.ts; this module holds the livery, the shell's paint and the distant model.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, shellOf, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c, diamond, shell } from "./czElectricKit.ts";
import type { Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import {
  BELT, CROWN, DOOR, EDGE, HALF, HW, LINE, N, RIM, SCREEN, TIP, WINDOWS, Y0,
  apron, endPlan, face, pantographMount, roofHalf, roofLine, sideMiddle, sides,
} from "./deE18Body.ts";
import { DRIVER_X, PONY_X, DRIVER_R, PONY_R, controlMagnet, runningGear, underBody } from "./deE18Gear.ts";

/** The pantographs' centres, |x|, and their base frames' height (the DR drawing). */
const PANTO_X = 5.2;
const PANTO_BASE = 4.28;

interface E18Livery {
  title: string;
  body: MaterialSpec;
  number: string;
}

const LIVERIES: Record<string, E18Livery> = {
  // E 18 31 in DR green (Weimar museum), the key kept from the first model
  green: { title: "Green", body: c("#2f5b44", 0.45), number: "E18 31" },
};

export const E18_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];

const liveryOf = (v?: ParamValues): E18Livery => LIVERIES[resolveParams(E18_PARAMS, v).livery!]!;

/** The shell's paint, all round: the black sill, the light line on it, green, the black belt, the roof. */
const BANDS: readonly Band[] = [
  [Y0 - 0.3, LINE[0], "black"], [LINE[0], LINE[1], "line"], [LINE[1], BELT[0], "body"], [BELT[0], BELT[1], "black"], [BELT[1], RIM[1], "body"], [RIM[1], CROWN + 0.2, "roof"],
];

function palette(l: E18Livery): Record<string, MaterialSpec> {
  const red = c("#a5322a", 0.55);
  return {
    ...KIT_PALETTE,
    body: l.body, panel: c("#36674d", 0.5), slat: c("#547a66", 0.55), louvre: c("#121715", 0.9), seam: c("#234433", 0.6),
    black: c("#1a1b1c", 0.5), shade: c("#0e0f10", 0.9), lower: c("#202124", 0.6), line: c("#c3c8c2", 0.5),
    roof: c("#a9aeab", 0.65), roofSeam: c("#72777a", 0.7), board: c("#b9bdb9", 0.65), vent: c("#26292a", 0.85), insulator: c("#3d3f3e", 0.45),
    rim: c("#c4c8c8", 0.35), gasket: c("#151617", 0.8), plate: c("#131415", 0.5), letter: c("#ecebe2"),
    lampHead: { color: "#efe9d6", roughness: 0.2, lamp: { role: "head" } },
    lampTail: { color: "#7c1713", roughness: 0.35, lamp: { role: "tail" } },
    pantograph: red, red, guard: c("#6b2a24", 0.7), wheel: c("#b33a28", 0.5), wheelShade: c("#5e231b", 0.8),
    gear: c("#2c2d2d", 0.75), spring: c("#454746", 0.6), cup: c("#747776", 0.4), box: c("#4f504b", 0.65), step: c("#4a4c4b", 0.7),
    bufferRim: c("#e9e9e4", 0.5), bufferFace: c("#4b4d4e", 0.5),
  };
}

function spec(l: E18Livery): LocoSpec {
  const win = (x: readonly [number, number], y: readonly [number, number]) => ({ kind: "window" as const, name: "window", x, y, mirror: true });
  return {
    palette: palette(l),
    y0: Y0, tip: TIP, hw: HW, endPlan, corner: "end",
    side: BANDS, end: BANDS, roof: "roof",
    buffers: HALF, beam: N,
    frame: { y0: 0.9, y1: Y0 + 0.01, half: 7.0, hw: 1.2, mat: "gear" },
    bogies: [
      { xc: -PONY_X, axles: [0], wheelR: PONY_R, frameTop: 0.9 },
      { xc: -(DRIVER_X[0] + DRIVER_X[1]) / 2, axles: [-1.05, 1.05], wheelR: DRIVER_R, frameTop: 1.2 },
      { xc: (DRIVER_X[0] + DRIVER_X[1]) / 2, axles: [-1.05, 1.05], wheelR: DRIVER_R, frameTop: 1.2 },
      { xc: PONY_X, axles: [0], wheelR: PONY_R, frameTop: 0.9 },
    ],
    sideItems: [...WINDOWS.map((x) => win(x, [2.7, 3.35])), win(DOOR, [2.56, 3.37])],
    endItems: [{ kind: "window", name: "front windows", z: [-0.94, 0.94], y: SCREEN }],
    roofItems: [{ name: "raised roof", x: [-2.1, 2.1], w: [1.2, EDGE[2]], y: [3.7, 4.2], mat: "roof" }],
    number: l.number,
  };
}

/** The DRG E 18. */
export function drgE18(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), s = spec(l);
  const m = new MeshBuilder(s.palette);
  m.scope("body", () => {
    m.scope("shell", () => shell(m, { ...shellOf(s), bottom: "shade" }));
    // both halves are one drawing, the rear turned about the middle; only the cab letters differ
    const half = (letter: string): void => {
      m.scope("cab end", () => { face(m, l.number); apron(m); });
      sides(m, letter);
      sideMiddle(m, l.number);
      m.scope("roof", () => roofHalf(m));
      m.scope("underframe", () => { underBody(m); controlMagnet(m); });
    };
    m.scope("front half", () => half("V"));
    m.scope("rear half", () => m.turned(0, () => half("H")));
  });
  m.scope("roof equipment", () => {
    roofLine(m);
    for (const e of [1, -1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        pantographMount(m, e * PANTO_X, PANTO_BASE);
        diamond(m, { xc: e * PANTO_X, roofY: CROWN, baseY: PANTO_BASE, raised: e < 0, posts: false });
      });
  });
  runningGear(m);
  return m;
}

/** The distant model: the kit's, from the same profile, plan and paint, a block per turning unit, the raised roof. */
export function drgE18Lod(v?: ParamValues): MeshBuilder {
  return boxLocoLod(spec(liveryOf(v)));
}

/** For tests: the axle positions front to back. */
export const E18_AXLES = [PONY_X, DRIVER_X[1], DRIVER_X[0], -DRIVER_X[0], -DRIVER_X[1], -PONY_X];
export const E18_LENGTH = 2 * HALF;
