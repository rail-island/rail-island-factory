// The China Railways SS8 "Shaoshan 8" (Zhuzhou Electric Locomotive Works, 1994-2001), the Bo-Bo
// passenger electric of 170 km/h, drawn as SS8 0228 of the Guangzhou depot in the class's blue livery, its
// colours sampled from that unit's photograph: 17.516 m over the couplers, a 16.3 m body, 3.1 m wide, 88 t.
// The body is cnSs8Body.ts, the roof cnSs8Roof.ts, the bogies and the boxes between them cnSs8Gear.ts, all
// measured through cameras solved for the photographs in assets/cr-ss8/ (SOURCES.md). See docs/models/china-locos.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { BLUE, CAB_BLUE, CREAM, CREASE, EDGE, FACE, SS8_HALF, SS8_NUMBER, W, WALL, body, wallEnd } from "./cnSs8Body.ts";
import { BOGIE_X, HALF_BASE, WHEEL_R, gear } from "./cnSs8Gear.ts";
import { roof } from "./cnSs8Roof.ts";

export { SS8_HALF, SS8_NUMBER };

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  lightBlue: c("#86bcd5"),
  cream: c("#e6dcc6"),
  royal: c("#40628f"),
  navy: c("#33598b"),
  panel: c("#3b6090"),
  fin: c("#2b456a", 0.65),
  finDark: c("#1b2a42", 0.75),
  shade: c("#3d5866", 0.8),
  roof: { color: "#4a464a", roughness: 0.85 },
  roofPanel: { color: "#625c60", roughness: 0.7 },
  rim: c("#e9e8e0", 0.45),
  ovalRim: c("#8d9196", 0.45),
  housing: c("#4f5458", 0.6),
  lampHead: { color: "#f4dfae", roughness: 0.2, lamp: { role: "head" } },
  podLens: { color: "#3d4549", roughness: 0.2, lamp: { role: "head" } },
  red: c("#b3282d"),
  stripeWhite: c("#eeeeea"),
  coupler: c("#2a2b2d", 0.7),
  hose: c("#202123", 0.8),
  cock: c("#c9a935", 0.5),
  ac: { color: "#5f574f", metallic: 0.2, roughness: 0.6 },
  brass: { color: "#b08d4a", metallic: 0.4, roughness: 0.4 },
  ventilator: c("#4a423e", 0.75),
  slat: c("#857668", 0.7),
  louvre: c("#232427", 0.85),
  insulator: c("#5c322a", 0.5),
  insulatorRed: c("#8a3d2f", 0.5),
  transformer: c("#6b3029", 0.6),
  conductor: c("#8a8379", 0.5),
  underframe: c("#232528", 0.85),
  gear: c("#33353a", 0.8),
  gearLight: c("#54575b", 0.75),
  gearPale: c("#878c8f", 0.6),
  boxGrey: c("#60686b", 0.7),
  tread: c("#5b5750", 0.8),
  tyre: { color: "#5f5b57", metallic: 0.3, roughness: 0.5 },
  wheel: c("#35322f", 0.8),
  spring: c("#4c4e52", 0.7),
  springDark: c("#222326", 0.85),
};

/** SS8 0228. */
export function buildSs8(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  body(m);
  roof(m);
  gear(m);
  return m;
}

/** The distant model's profile: the crease with the undercut below it, the sloped roof edges, the housings. */
function farSpec(): LocoSpec {
  return {
    palette: PALETTE,
    y0: 0.9,
    tip: [[0.9, 8.15], [BLUE, FACE[1]![1] - 0.04], [CREASE, FACE[2]![1] - 0.04], [WALL, 7.77], [EDGE, 7.6]],
    hw: [[0.9, W], [WALL, W], [EDGE, 1.24]],
    endPlan: (_y, w) => [[0, 0], [w, 0.12]],
    corner: "end",
    side: [[0.9, BLUE, "royal"], [BLUE, CREAM, "lightBlue"], [CREAM, WALL, "cream"], [WALL, 9, "roofPanel"]],
    end: [[0.9, BLUE, "royal"], [BLUE, CAB_BLUE, "cream"], [CAB_BLUE, 9, "lightBlue"]],
    roof: "roof",
    buffers: SS8_HALF, beam: 8.15,
    frame: { y0: 0.8, y1: 0.9, half: 6.6, hw: 1.38, mat: "underframe" },
    bogies: [-BOGIE_X, BOGIE_X].map((xc) => ({ xc, axles: [-HALF_BASE, HALF_BASE], wheelR: WHEEL_R, frameTop: 0.95 })),
    sideItems: [],
    endItems: [
      { kind: "window", name: "right windscreen", z: [0.18, 1.19], y: [2.667, 3.39] },
      { kind: "window", name: "left windscreen", z: [-1.19, -0.18], y: [2.667, 3.39] },
    ],
    roofItems: [],
    underItems: [[-2.1, 2.36, 0.4, 0.9, 1.34]],
    number: SS8_NUMBER,
  };
}

/** The same locomotive for distant views (docs/models/lod.md): the kit's, with the blue field, the cabs and the plough. */
export function buildSs8Lod(): MeshBuilder {
  const m = boxLocoLod(farSpec(), 70);
  const fan = (mat: string, p: readonly Vec3[], n: Vec3): void => {
    const pts: Vec3[] = [];
    for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
    m.facets(mat, pts, n);
  };
  m.scope("livery fields", () => {
    for (const s of [-1, 1]) {
      const z = s * (W + 0.012);
      fan("panel", [[-5.87, CREAM, z], [5.87, CREAM, z], [5.4, 2.97, z], [-5.4, 2.97, z]], [0, 0, s]);
      for (const e of [-1, 1]) {
        fan("lightBlue", [[e * 6.6, CAB_BLUE, z], [e * (wallEnd(CAB_BLUE) - 0.03), CAB_BLUE, z], [e * (wallEnd(WALL) - 0.03), WALL, z], [e * 6.1, WALL, z]], [0, 0, s]);
        fan(LOD_GLASS, [[e * 6.85, 2.6, z + s * 0.012], [e * 7.9, 2.6, z + s * 0.012], [e * 7.55, 3.36, z + s * 0.012], [e * 6.85, 3.36, z + s * 0.012]], [0, 0, s]);
      }
    }
  });
  m.scope("ploughs", () => {
    for (const e of [-1, 1]) fan("royal", [[e * 8.1, 0.92, -1.45], [e * 8.1, 0.92, 1.45], [e * 8.24, 0.18, 1.19], [e * 8.24, 0.18, -1.19]], [e, 0, 0]);
  });
  m.scope("air conditioners", () => {
    for (const e of [-1, 1]) fan("ac", [[e * 7.1, EDGE, -0.72], [e * 7.1, EDGE, 0.9], [e * 6.9, 4.36, 0.9], [e * 6.9, 4.36, -0.72]], [e, 0.3, 0]);
  });
  return m;
}
