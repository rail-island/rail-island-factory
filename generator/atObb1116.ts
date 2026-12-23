// The OBB 1116 "Taurus" (proc-vehicle-obb-1116), the Siemens ES64U2 Bo'Bo' dual-system electric
// locomotive of 2000 - 2006 (1016 / 1116): its liveries, its distant model and the design. The cab ends
// are drawn in atObb1116Nose.ts, all between them in atObb1116Body.ts (docs/models/austria-locos.md;
// photographs in assets/obb-1116/SOURCES.md).
//
// Two liveries, each with a photographed number: OBB traffic red with the grey sill (1116 038 at Basel
// SBB) and the Railjet's (1116 233 on RJ 568): crimson head, dark cap over the windscreen, the bright
// stripe that rises from the sill behind the front cab over the grey field, the outlined word.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { fitLod, LOD_GLASS, lodBogie, lodSideBox, type LodPart, type LodRect, type LodShell } from "./lodKit.ts";
import { c, KIT_PALETTE } from "./czElectricKit.ts";
import { ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { word } from "./atRailjetSkin.ts";
import { EAVES, obbMark, railjetMark, SILL, taurusEnd, W, type EndPaint } from "./atObb1116Nose.ts";
import { BOGIE, GRILLES, RAILJET_FIELDS, RED_FIELDS, taurusBody, type SidePaint } from "./atObb1116Body.ts";

type Table = ReadonlyArray<readonly [number, number]>;

interface TaurusLivery {
  title: string;
  palette: Record<string, MaterialSpec>;
  end: EndPaint;
  side: SidePaint;
}

const LIVERIES: Record<string, TaurusLivery> = {
  obbRed: {
    title: "Traffic red",
    palette: {
      side: c("#d01522", 0.42), head: c("#d51824", 0.4), face: c("#d51824", 0.4), fairing: c("#d01522", 0.42), cap: c("#d51824", 0.4),
      seam: c("#7c1218", 0.6), fairSeam: c("#8a1219", 0.6), grille: c("#3a1719", 0.8), grilleSlat: c("#5e2024", 0.7), grilleRim: c("#a5131c", 0.6),
      plough: c("#3b3e41", 0.75), roofTop: c("#8f2a30", 0.7),
    },
    end: {
      head: "head", face: "face", cap: "cap", plough: "plough",
      marks: [
        { mat: "markWhite", polys: word("1116 038", 0.5, 2.115, 0.095, 0.05, 0.019, 0.0165) },
        { mat: "markWhite", polys: obbMark(-0.2, 1.69, 0.25) },
      ],
    },
    side: { fields: RED_FIELDS, railjet: false, number: "1116 038-9" },
  },
  railjet: {
    title: "Railjet",
    palette: {
      side: c("#c4161b", 0.42), head: c("#a5162a", 0.4), face: c("#b0172a", 0.4), fairing: c("#a5162a", 0.42), cap: c("#34373b", 0.5),
      stripe: c("#ea2a2c", 0.42), greyLight: c("#4a545a", 0.5), greyDark: c("#33373a", 0.5), outlinePale: c("#a4a9aa", 0.5), markRed: c("#f03a36", 0.5),
      seam: c("#6b0f16", 0.6), fairSeam: c("#6a101b", 0.6), grille: c("#341619", 0.8), grilleSlat: c("#571f27", 0.7), grilleRim: c("#7c1220", 0.6),
      plough: c("#7d322d", 0.65), pantoRed: c("#4a2c2c", 0.6), busRed: c("#54302e", 0.6), roofTop: c("#3a3b3d", 0.75),
    },
    end: {
      head: "head", face: "face", cap: "cap", plough: "plough",
      marks: [
        { mat: "markWhite", polys: word("1116 233", 0.6, 3.72, 0.13, 0.066, 0.024, 0.024) },
        { mat: "markRed", polys: railjetMark(-0.12, 2.06, 0.13).red },
        { mat: "markWhite", polys: railjetMark(-0.12, 2.06, 0.13).pale },
      ],
    },
    side: { fields: RAILJET_FIELDS, railjet: true, number: "1116 233-6" },
  },
};

/** What both liveries share. */
const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  screenBlack: c("#17191b", 0.35), wiperPanel: c("#2b2d30", 0.5), paneBar: c("#3a3d40", 0.5), blindPane: c("#33363a", 0.4), rubber: c("#17181a", 0.8),
  lampCase: c("#5b6167", 0.35), lampStrip: c("#b9bec1", 0.4), lampRim: c("#c9cdd0", 0.3), lampTail: { color: "#b01a1d", roughness: 0.3, lamp: { role: "tail" } },
  grey: c("#46494d", 0.6), beam: c("#46494d", 0.6), beamEdge: c("#5a5e62", 0.6), beamDark: c("#26282b", 0.8), sillEdge: c("#55595d", 0.6), recess: c("#141517", 0.85),
  bufferStem: c("#6d7175", 0.5), bufferHead: c("#3a3d40", 0.65), hook: c("#2e2f31", 0.7), chain: c("#3d3530", 0.8), cockRed: c("#c2201f", 0.5),
  markWhite: c("#f1f1ee", 0.5), markYellow: c("#dba81f", 0.5), handrail: c("#c4c8ca", 0.4),
  tank: c("#4b4e51", 0.7), bogie: c("#3a3c3e", 0.8), bogieLight: c("#47494b", 0.75), tyre: c("#4b4744", 0.65), wheel: c("#393634", 0.7), axleCap: c("#5b5d5f", 0.6),
  spring: c("#2d2f31", 0.7), damper: c("#5a5d60", 0.55), steel: c("#6e7275", 0.5),
  insulator: c("#33302f", 0.45), roofMetal: c("#5b5f62", 0.6), busRed: c("#8e2a26", 0.5), pantoRed: c("#8b2626", 0.5), pantoArm: c("#34373a", 0.6), pantograph: c("#403c3d", 0.6),
};

export const TAURUS_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): string => resolveParams(TAURUS_PARAMS, v).livery!;

/** The OBB 1116 in a livery. */
export function obb1116(v?: ParamValues): MeshBuilder {
  const l = LIVERIES[liveryOf(v)]!;
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("body", () => taurusBody(m, l.side));
  m.scope("front end", () => taurusEnd(m, 1, l.end, l.side.railjet));
  m.scope("rear end", () => taurusEnd(m, -1, l.end, l.side.railjet));
  return m;
}

// --- the distant model ----------------------------------------------------------------------

const LOD_TIP: Table = [[0.86, 9.2], [1.59, 9.22], [2.35, 8.95], [2.82, 8.8], [3.58, 8.59], [3.94, 8.25], [4.1, 7.5]];
const LOD_HW: Table = [[0.86, W], [EAVES, W], [4.1, 0.95]];
/** How far the corners stand behind the centre line. */
const LOD_BACK: Table = [[0.86, 0.12], [1.59, 0.28], [2.35, 0.4], [2.82, 0.5], [3.58, 1.0], [4.1, 0.9]];

/** The distant model: the measured profile in the livery's bands, within 100 triangles. */
export function obb1116Lod(v?: ParamValues): MeshBuilder {
  const l = LIVERIES[liveryOf(v)]!, rj = l.side.railjet;
  const shell: LodShell = {
    y0: 0.95, tip: LOD_TIP, hw: LOD_HW, setback: LOD_BACK, roof: rj ? "roofTop" : "fairing",
    side: rj ? [[0.95, 2.05, "greyDark"], [2.05, 2.3, "stripe"], [2.3, 4.2, "side"]] : [[0.95, SILL[1], "grey"], [SILL[1], 4.2, "side"]],
    end: [[0.95, SILL[1], "beam"], [SILL[1], 4.2, "face"]],
    // the Railjet's grey field starts behind the front cab
    ...(rj ? { cabs: [{ x0: 5.2, x1: 20, side: [[0.95, SILL[1], "stripe"], [SILL[1], 4.2, "side"]] }] } : {}),
    sideWindows: [
      { u: [7.2, 7.95], y: [2.75, 3.4], mat: LOD_GLASS, mirror: true, optional: 6 },
      ...GRILLES.map((g): LodRect => ({ u: [g[0], g[1]], y: [3.6, 3.9], mat: "grille", optional: 1 })),
    ],
    endWindows: [{ u: [-0.95, 0.95], y: [2.6, 3.58], mat: LOD_GLASS }],
  };
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { for (const e of [-1, 1]) lodBogie(m, e * BOGIE.x, BOGIE.half + BOGIE.R + 0.1, 0.95); }) },
    { optional: 50, draw: (m) => m.scope("transformer", () => lodSideBox(m, "tank", [[-1.4, 0.45], [1.4, 0.45], [1.4, 0.95], [-1.4, 0.95]], -1.3, 1.3)) },
  ];
  return fitLod({ palette: { ...PALETTE, ...l.palette }, shells: [shell], parts }, 100);
}

/** The design (registered in atLocos.ts): 86 t, 6,400 kW, 230 km/h. */
export const OBB1116: ProceduralDesign = {
  id: "proc-vehicle-obb-1116", title: "OBB 1116 Taurus", build: obb1116, buildLod: obb1116Lod, params: TAURUS_PARAMS,
  game: { weight: 86, power: 6400, maxspeed: 230, accel: null }, catalog: ELECTRIC_LOCO_CATALOG, references: "obb-1116",
};
