// The Renfe 269 (proc-vehicle-renfe-269): the "Japonesa", the B'B' 3 kV electric that
// CAF, Westinghouse and Mitsubishi built for Renfe from 1973 to 1985 (265 units, the
// sister of the 279 and 289). Its shell is lofted by the box locomotive kit
// (boxLocoKit.ts); faces, sides and apron are es269Body.ts, bogies, under-floor boxes and
// roof es269Gear.ts, all measured through cameras solved for its photographs
// (assets/renfe-269/SOURCES.md; docs/models/spain-trains.md).
//
// 17.27 m over the buffers, 1.25 m wheels, 88 t (the published figures). Each livery is one
// photographed unit:
//
// - Renfe Taxi is 269-038 of the first subseries: blue-grey, the cab ends and the cant
//   yellow, flat windscreens with a painted corner pillar, the twin headlight in a yellow
//   housing, a cooler box behind it, two barrel-topped resistor housings;
// - Estrella is 269-307: orange, the face's upper half cream, the side's upper half pale,
//   a brown sill, a broad brown band raked at its ends under a thin one, windscreens that run
//   round the corners in a bright frame, one big lamp in a drum, a tall louvred hood.

import type { MeshBuilder, MaterialSpec, Ring } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { buildBoxLoco, shellOf, type LocoSpec, type SideItem } from "./boxLocoKit.ts";
import { KIT_PALETTE, c, kinks, lerpTable } from "./czElectricKit.ts";
import type { Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { BEAM, CANT, CROWN, DOOR, FLAT_OUT, GRILLES, GRILLE_Y, HALF, HW, MIDDLE, NARROW, SCREEN, SILL, TIP, Y0, CAB_Y, W, endPlan, estrellaMarkings, face, frontEdge, grilles, plainWindows, sideEnd, sideFittings, taxiMarkings, underFace, type BodyStyle } from "./es269Body.ts";
import { BOGIE_X, HALF_BASE, WHEEL_R, bogie269, pantographs, roof, underBody } from "./es269Gear.ts";
import { fitLod, lodBogie, lodRoofBox, lodSideBox, windowBands, type LodBand, type LodPart, type LodShell } from "./lodKit.ts";

interface Es269Livery extends BodyStyle {
  title: string;
  palette: Record<string, MaterialSpec>;
  side: readonly Band[];
  end: readonly Band[];
  roof: string;
  /** Extra paint on the sides (front-half items mirrored, or whole-length ones). */
  sidePaint: SideItem[];
  /** The distant model's side bands, and the cab ends' (beyond |x| = x). */
  lodSide: readonly LodBand[];
  lodCab: { x: number; side: readonly LodBand[] };
}

const LIVERIES: Record<string, Es269Livery> = {
  taxi: {
    title: "Renfe Taxi",
    kind: "taxi",
    number: "269-038-6",
    paint: "yellow", frame: "rubber", rail: "railDark", beam: "sill", wrapped: false, cutHeads: false,
    palette: {
      body: c("#415566", 0.5), yellow: c("#e3c01e", 0.45), shade: c("#a98d14", 0.55), sill: c("#3a4c5b", 0.55), roofGrey: c("#6a5d4d", 0.8),
      navy: c("#2a4f86"), ink: c("#2a2712", 0.6), white: c("#dfe2dc", 0.45), slate: c("#3d5558", 0.5), amber: c("#e0a020", 0.5),
      railDark: c("#26323b", 0.5), slat: c("#5d656a", 0.6), jumperHead: c("#4a4028", 0.6), rim: c("#b9b7ab", 0.4),
      gear: c("#333c44", 0.75), gearLight: c("#46525c", 0.7), gearPale: c("#5c6b76", 0.65), spring: c("#3d4850", 0.6),
      pantograph: c("#a02a33", 0.5), housing: c("#3a3330", 0.8), housingSlat: c("#57463f", 0.7), hatch: c("#5b5348", 0.8), hornCover: c("#6c685a", 0.7), bufferHead: c("#4a3a33", 0.7),
    },
    side: [[Y0, SILL, "sill"], [SILL, CANT, "body"], [CANT, 4.4, "yellow"]],
    end: [[Y0, SILL, "sill"], [SILL, 4.4, "yellow"]],
    roof: "roofGrey",
    sidePaint: [
      { kind: "paint", name: "yellow cab", x: [DOOR.rails[1], sideEnd(SILL)], y: [SILL, CANT], mat: "yellow", mirror: true, layer: 1,
        poly: [[DOOR.rails[1], SILL], ...frontEdge(SILL, CANT), [DOOR.rails[1], CANT]] as Ring },
    ],
    lodSide: [[Y0, SILL, "sill"], [SILL, CANT, "body"], [CANT, 4.4, "yellow"]],
    lodCab: { x: DOOR.rails[1], side: [[Y0, SILL, "sill"], [SILL, 4.4, "yellow"]] },
  },
  estrella: {
    title: "Estrella",
    kind: "estrella",
    number: "269-307-5",
    paint: "orange", frame: "silver", rail: "silver", beam: "orange", wrapped: true, cutHeads: true,
    palette: {
      orange: c("#cf5228", 0.5), orangeDark: c("#8f3a22", 0.6), salmon: c("#d17a4c", 0.5), cream: c("#e3b56c", 0.5), brown: c("#4b3236", 0.55), roofBrown: c("#4f4039", 0.75),
      yellowLogo: c("#f0b91c", 0.45), slat: c("#a88a5c", 0.6), rim: c("#cfcbbd", 0.35), bufferHead: c("#3c4048", 0.65),
      gear: c("#34302f", 0.8), gearLight: c("#4b4643", 0.75), gearPale: c("#575250", 0.7), spring: c("#474240", 0.65),
      pantograph: c("#8c2f2a", 0.6), housing: c("#5d463e", 0.75), housingSlat: c("#8b776b", 0.6), hatch: c("#5a4740", 0.8), hornCover: c("#5b4c45", 0.7),
    },
    side: [[Y0, SILL, "brown"], [SILL, 2.54, "orange"], [2.54, CANT, "salmon"], [CANT, 3.76, "orange"], [3.76, 4.4, "roofBrown"]],
    end: [[Y0, SILL, "brown"], [SILL, 2.53, "orange"], [2.53, 3.58, "cream"], [3.58, 3.72, "orange"], [3.72, 4.4, "roofBrown"]],
    roof: "roofBrown",
    sidePaint: [
      // the broad band, raked at its front ends under the cab window, and the thin one over it
      { kind: "paint", name: "broad band", x: [-7.5, 7.5], y: [1.785, 2.26], mat: "brown", layer: 1, poly: [[-7.17, 1.785], [7.17, 1.785], [7.5, 2.26], [-7.5, 2.26]] },
      { kind: "paint", name: "thin band", x: [-7.6, 7.6], y: [2.4, 2.54], mat: "brown", layer: 1 },
    ],
    lodSide: [[Y0, SILL, "brown"], [SILL, 1.785, "orange"], [1.785, 2.54, "brown"], [2.54, CANT, "salmon"], [CANT, 4.4, "orange"]],
    lodCab: { x: 7.35, side: [[Y0, SILL, "brown"], [SILL, 2.53, "orange"], [2.53, CANT, "salmon"], [CANT, 4.4, "orange"]] },
  },
};

export const ES269_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Es269Livery => LIVERIES[resolveParams(ES269_PARAMS, v).livery!]!;

/** The kit's part of the locomotive: the painted shell, and the doors' seams; the distant model also takes its windows and grilles from here. */
function spec(l: Es269Livery, lod = false): LocoSpec {
  const distant: SideItem[] = [
    { kind: "window", name: "cab pane", x: CAB_Y.x, y: CAB_Y.y, mirror: true },
    { kind: "window", name: "narrow window", x: NARROW.x, y: NARROW.y, mat: "rubber", r: 0.09, mirror: true },
    { kind: "window", name: "middle window", x: MIDDLE, y: NARROW.y, mat: "rubber", r: 0.09 },
    ...GRILLES.map((g, i): SideItem => ({ kind: "window", name: `grille ${i + 1}`, x: g, y: GRILLE_Y, mirror: true })),
  ];
  return {
    palette: {
      louvre: c("#1f2224", 0.85), wiper: c("#1e2022", 0.5), steel: c("#62666a", 0.45), tyre: c("#6d6a66", 0.4), wheel: c("#36383a", 0.65),
      podBody: c("#3b302c", 0.6), podFace: c("#4a5055", 0.5), silver: c("#cfd2d0", 0.35), seam: c("#25282a", 0.7), hose: c("#1d1f21", 0.6), marker: c("#b3262a", 0.45),
      plough: c("#3b3837", 0.7), ploughTop: c("#57524e", 0.7), armDark: c("#2f3234", 0.5), horn: c("#3a3d40", 0.5), roofLine: c("#3f3a36", 0.8),
      ...l.palette,
    },
    y0: Y0, tip: TIP, hw: HW, endPlan,
    corner: "end",
    side: l.side, end: l.end, roof: l.roof,
    buffers: HALF, beam: BEAM, bareEnds: true,
    frame: { y0: Y0 - 0.02, y1: Y0 + 0.012, half: 7.7, hw: W - 0.02, mat: "underframe" },
    bogies: [],
    sideItems: [
      ...l.sidePaint,
      { kind: "door", name: "cab door", x: DOOR.x, y: DOOR.y, mirror: true },
      ...(lod ? distant : []),
    ],
    endItems: [],
    roofItems: [],
    number: l.number,
  };
}

/** The Renfe 269 in a livery. */
export function renfe269(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const s = spec(l);
  const m = buildBoxLoco(s);
  const sp = shellOf(s);
  m.scope("side fittings", () => {
    grilles(m, sp);
    plainWindows(m, sp);
    sideFittings(m, sp, l);
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front face" : "rear face", () => {
      face(m, sp, l, e);
      underFace(m, l, e);
    });
  m.scope("markings", () => {
    if (l.kind === "taxi") taxiMarkings(m, sp, l);
    else estrellaMarkings(m, sp, l);
  });
  m.scope("running gear", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie269(m, e * BOGIE_X, e));
    underBody(m);
  });
  m.scope("roof", () => {
    roof(m, l.kind);
    pantographs(m);
  });
  return m;
}

/**
 * The distant model on the shared kit (lodKit.ts): the shell in the 269's own paint (the taxi's
 * yellow ends, the Estrella's band stopping short of the cabs), the windows and grilles as dark
 * panes, the apron, the plough's line, the bogies and the resistor housing; no pantograph.
 */
export function renfe269Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const s = spec(l, true);
  const hw = (y: number) => lerpTable(HW, y);
  const setback = kinks(TIP, HW).filter((y) => y >= Y0).map((y) => { const plan = endPlan(y, hw(y)); return [y, plan[plan.length - 1]![1]] as const; });
  const sideRects = s.sideItems.filter((i) => i.kind === "window").map((i) => ({ u: i.x, y: i.y, mirror: i.mirror }));
  const sideWindows = sideRects.flatMap((r) => windowBands([r], 0).map((w) => ({ ...w, mirror: r.mirror, optional: (r.u[1] - r.u[0]) * (r.y[1] - r.y[0]) })));
  const shell: LodShell = {
    y0: Y0, tip: TIP, hw: HW, setback,
    side: l.lodSide, end: l.end, roof: l.roof, cab: l.lodCab,
    sideWindows, endWindows: windowBands([{ u: [-FLAT_OUT, FLAT_OUT], y: SCREEN }], 0.4),
  };
  const taxi = l.kind === "taxi";
  const parts: LodPart[] = [
    { optional: 45, draw: (m) => m.scope("apron", () => { for (const e of [-1, 1]) { const [x0, x1] = e > 0 ? [7.5, BEAM] : [-BEAM, -7.5]; lodSideBox(m, l.beam, [[x0, 0.81], [x1, 0.81], [x1, Y0], [x0, Y0]], -1.48, 1.48); } }) },
    { draw: (m) => m.scope("running gear", () => { for (const xc of [-BOGIE_X, BOGIE_X]) lodBogie(m, xc, HALF_BASE + WHEEL_R + 0.2, Y0); }) },
    { optional: 50, draw: (m) => m.scope("equipment", () => lodSideBox(m, "gear", [[-3.0, 0.62], [3.0, 0.62], [3.0, Y0], [-3.0, Y0]], -1.3, 1.3)) },
    { draw: (m) => m.scope("resistor housing", () => lodRoofBox(m, "housing", -4.45, taxi ? -2.0 : -1.5, 1.0, 0.75, CROWN - 0.01, taxi ? 4.33 : 4.5)) },
  ];
  return fitLod({ palette: { ...KIT_PALETTE, ...s.palette }, shells: [shell], parts }, 100);
}
