// The SNCF BB 27000 (proc-vehicle-sncf-bb27000): Alstom's Prima of 2001 - 2006 (BB 27001 -
// 27180, numbered 427001 - 427180 by Fret SNCF), a dual-voltage Bo'Bo' (1.5 kV DC, 25 kV
// 50 Hz) of 4,200 kW and 140 km/h: 19.52 m over the buffers, 2.857 m wide, 4.31 m high with the
// pantographs down, 90 t. The ends are in frBb27000Nose.ts, the sides, roof and running gear in
// frBb27000Car.ts, each with what it was measured on (assets/sncf-bb27000/SOURCES.md).
//
// The Fret SNCF livery: metallic grey body, jade-green ends wrapping round to the corners, and at
// one end of each side (end 1 on the left side, end 2 on the right: the livery turns about the
// vertical axis) the whole cab green back to a leaning edge, a white band with "FRET" behind it.
// Running number: 427020 (the class article's photograph).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { JOINT, NOSE_FOOT, PAINT_TOP, ROOF, ROOF_W, SILL, SKIRT_TOP, TOP_W, W, WHITE_W, ends, greenEdge, greenEnd, shell, wallEnd } from "./frBb27000Nose.ts";
import { BOGIE_X, HALF_BASE, HOUSING, WHEEL_R, gear, roof, sides } from "./frBb27000Car.ts";

interface Bb27000Livery { title: string; number: string }

/**
 * The key is stored in saved maps: never rename it. The single livery is not a
 * parameter, so its title is not exported.
 */
const LIVERIES: Record<string, Bb27000Livery> = {
  fret: { title: "Fret SNCF", number: "427020" },
};

export const BB27000_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Bb27000Livery => LIVERIES[resolveParams(BB27000_PARAMS, v).livery!]!;

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  body: { color: "#a2aaaf", metallic: 0.3, roughness: 0.45 },
  bodyShade: c("#5f686e", 0.6),
  green: c("#10a580", 0.35),
  greenShade: c("#075f4b", 0.6),
  white: c("#f0f1ee", 0.45),
  whiteShade: c("#a3a9aa", 0.6),
  skirt: c("#7c7f81", 0.6),
  sillStrip: c("#8c8f90", 0.65),
  surround: c("#6b7074", 0.55),
  roofGrey: c("#7b7c80", 0.65),
  deck: c("#55575a", 0.8),
  mesh: c("#0d8f6e", 0.5),
  meshHole: c("#084738", 0.9),
  groove: c("#33383b", 0.8),
  hole: c("#131313", 0.95),
  slat: c("#85868a", 0.6),
  filter: c("#6d7468", 0.8),
  filterShade: c("#565c53", 0.85),
  chrome: { color: "#c6cacc", metallic: 0.6, roughness: 0.3 },
  wiper: c("#232527", 0.55),
  emblem0: c("#6f268a", 0.45),
  emblem1: c("#7e2481", 0.45),
  emblem2: c("#8d2279", 0.45),
  emblem3: c("#9c2070", 0.45),
  emblem4: c("#ab2163", 0.45),
  emblem5: c("#b92257", 0.45),
  emblem6: c("#c8234a", 0.45),
  emblem7: c("#d02941", 0.45),
  emblem8: c("#d83037", 0.45),
  emblem9: c("#e0362e", 0.45),
  cornerBox: c("#94989b", 0.5),
  beam: c("#3a3c3e", 0.75),
  beamLight: c("#6a6c6c", 0.7),
  tread: c("#5d5f60", 0.75),
  stepGrey: c("#54565a", 0.7),
  casing: c("#73777a", 0.6),
  bufferHead: c("#2b2b2b", 0.85),
  drawgear: c("#5a5048", 0.75),
  hose: c("#222324", 0.8),
  cock: c("#d9b21c", 0.5),
  guard: c("#35312c", 0.8),
  gearDark: c("#37383a", 0.75),
  conductor: c("#4a4540", 0.6),
  insulator: c("#4b2f2a", 0.5),
  horn: c("#3a3b3d", 0.5),
  bogie: c("#3a352f", 0.85),
  bogieLight: c("#544c42", 0.8),
  spring: c("#5f564b", 0.75),
  gear: c("#35322e", 0.8),
  boxGrey: c("#77726a", 0.7),
  locker: c("#7c8e90", 0.6),
  tank: c("#3d3b38", 0.8),
};

/** The SNCF BB 27000 in Fret SNCF's livery. */
export function sncfBb27000(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => shell(m));
  m.scope("ends", () => ends(m, l.number));
  m.scope("sides", () => sides(m, l.number));
  m.scope("roof equipment", () => roof(m));
  m.scope("running gear", () => gear(m));
  return m;
}

/** The distant model's profile: the bulging nose, the ledge, the raked cab front, the louvred housings. */
function farSpec(l: Bb27000Livery): LocoSpec {
  const y0 = SILL - 0.1;
  return {
    palette: PALETTE,
    y0,
    tip: [[y0, 9.05], [NOSE_FOOT, 9.1], [2.2, 9.15], [JOINT, 8.865], [PAINT_TOP, 8.31], [ROOF, 8.157]],
    hw: [[y0, W], [PAINT_TOP, TOP_W], [ROOF, ROOF_W]],
    endPlan: (_y, w) => [[0, 0], [w * 0.72, 0.04], [w, 0.34]],
    corner: "end",
    side: [[y0, SKIRT_TOP, "skirt"], [SKIRT_TOP, PAINT_TOP, "body"], [PAINT_TOP, 9, "roofGrey"]],
    end: [[y0, NOSE_FOOT, "beamLight"], [NOSE_FOOT, PAINT_TOP, "green"], [PAINT_TOP, 9, "roofGrey"]],
    roof: "roofGrey",
    buffers: 9.76, beam: 9.05,
    frame: { y0: 0.84, y1: y0, half: 8.6, hw: 1.38, mat: "underframe" },
    bogies: [-BOGIE_X, BOGIE_X].map((xc) => ({ xc, axles: [-HALF_BASE, HALF_BASE], wheelR: WHEEL_R, frameTop: 0.95 })),
    sideItems: [],
    endItems: [{ kind: "window", name: "windscreen", z: [-0.96, 0.96], y: [2.76, 3.46] }],
    roofItems: [{ name: "louvred housings", x: [-HOUSING.x[1], HOUSING.x[1]], w: [1.02, 0.8], y: [ROOF - 0.01, HOUSING.y], mat: "roofGrey" }],
    underItems: [[-2.5, 2.7, 0.4, 0.84, 1.3]],
    number: l.number,
  };
}

/** The distant model: the kit's box locomotive from the same profile, with the green cabs and white bands on the sides. */
export function sncfBb27000Lod(v?: ParamValues): MeshBuilder {
  const m = boxLocoLod(farSpec(liveryOf(v)), 90);
  m.scope("livery fields", () => {
    for (const s of [-1, 1]) {
      const e = greenEnd(s);
      const quad = (mat: string, lo: number, a: (y: number) => number, b: (y: number) => number) => {
        const hi = PAINT_TOP - 0.02;
        const at = (x: number, y: number): Vec3 => [e * x, y, s * (W + 0.012 + ((TOP_W - W) * (y - SILL)) / (PAINT_TOP - SILL))];
        const p: Vec3[] = [at(a(lo), lo), at(b(lo), lo), at(b(hi), hi), at(a(hi), hi)];
        m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 0, s]);
      };
      quad("green", SKIRT_TOP, greenEdge, (y) => wallEnd(y) + 0.1);
      quad("white", SILL, (y) => greenEdge(y) - WHITE_W, greenEdge);
    }
  });
  return m;
}
