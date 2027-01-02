// The Treno Azzurro, the FS express Milan - Rome - Naples of 1957 - 1971 in blue and celeste: its electric
// locomotive, the articulated E.646 (fsE646.ts), and its coaches of the Tipo 1959 (fsTipo1959.ts). The locomotive is
// drawn as E.646.085, restored in the colours 035 and 037 wore from 1962. See docs/models/fs-treno-azzurro.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { c, KIT_PALETTE } from "./czElectricKit.ts";
import { EMU_CATALOG, enumParam } from "./emuParts.ts";
import { articulate } from "./tramKit.ts";
import { fitLod, LOD_GLASS, lodBogie, lodRoofBox, type LodPart, type LodRect, type LodShell } from "./lodKit.ts";
import { coachLod } from "./lodClassic.ts";
import { e656Bogie, e656Under } from "./fsE656Gear.ts";
import { CAB, COVER, E646_BUFFER, E646_CROWN, E646_EDGE, E646_INNER, E646_SILL, e646Half, HALF, WAIST } from "./fsE646.ts";
import { TIPO_1959, tipo1959 } from "./fsTipo1959.ts";

/** The keys are stored in saved maps: never rename them. */
export const TRENO_AZZURRO_PARAMS: ParamSpec[] = [enumParam("unit", "Unit", { locomotive: "Locomotive", coach: "2nd class", firstClass: "1st class" })];
const unitOf = (v?: ParamValues): string => String(resolveParams(TRENO_AZZURRO_PARAMS, v).unit);

const PAINTS: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  blue: c("#31496a", 0.42), blueMid: c("#35507a", 0.5), blueDark: c("#22344f", 0.6), celeste: c("#aecdca", 0.45), celesteDark: c("#8eaaa8", 0.55), roof: c("#b4cfcb", 0.5),
  line: c("#a9a5a4", 0.5), linePale: c("#cccbc9", 0.45), faint: c("#8fa6a5", 0.5), red: c("#cf2f1f", 0.45), white: c("#eceae5", 0.45), yellow: c("#e3bd2e", 0.5),
  silver: { color: "#cfd0cf", metallic: 0.3, roughness: 0.4 }, plate: c("#6f7377", 0.5), inner: c("#26282b", 0.8), under: c("#25272a", 0.85), rubber: c("#1d1f21", 0.7), black: c("#26282b", 0.65), seam: c("#6f8a89", 0.7),
  glass: { color: "#2b353b", metallic: 0.3, roughness: 0.1, glass: true },
  lampDrum: c("#9a9c99", 0.5), lampRim: { color: "#c2c4c0", metallic: 0.3, roughness: 0.35 },
  lampHead: { color: "#eef0ec", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#a3212b", roughness: 0.25, lamp: { role: "tail" } },
  grilleGap: c("#182538", 0.85), louvreDark: c("#39413f", 0.85), plough: c("#4f3530", 0.75), redHose: c("#8a5444", 0.65),
  iron: c("#3d3836", 0.75), bogie: c("#3f322d", 0.85), leaf: c("#5b4c45", 0.8), leafDark: c("#3c3330", 0.85), tread: c("#5c5b59", 0.5), wheel: c("#2f2926", 0.8), case: c("#4a3932", 0.8),
  armRed: c("#a8322b", 0.55), armDark: c("#33302f", 0.6), carbon: c("#232527", 0.7), bellows: c("#4a3d3a", 0.9),
};

/** The bellows over the joint (z, y), which stand as tall as the hoods beside them; the joint's height; the outer bogies' centres. */
const BELLOWS: Array<[number, number]> = [[-1.4, 1.2], [1.4, 1.2], [1.4, 3.5], [0.78, 4.13], [-0.78, 4.13], [-1.4, 3.5]];
const HINGE_Y = 1.05, MAX_BEND = 10, OUTER = 5.25;

function locomotive(): MeshBuilder {
  const m = new MeshBuilder(PAINTS);
  const half = (raised: boolean): void => {
    e646Half(m, raised);
    m.scope("underframe", () => e656Under(m));
    m.scope("bogie", () => m.bogie(() => e656Bogie(m, OUTER)));
  };
  articulate({ m }, [
    { x0: E646_INNER, x1: E646_BUFFER, draw: () => {
      m.scope("front half", () => half(false));
      // the middle bogie stands under the joint and carries both halves
      m.scope("middle bogie", () => m.bogie(() => e656Bogie(m, 0), { sections: [0, 1] }));
    } },
    { x0: -E646_BUFFER, x1: -E646_INNER, draw: () => m.scope("rear half", () => m.turned(0, () => half(true))) },
  ], HINGE_Y, { profile: BELLOWS, folds: 4, depth: 0.05 }, MAX_BEND, [0]);
  return m;
}

export function fsTrenoAzzurro(v?: ParamValues): MeshBuilder {
  const t = TIPO_1959[unitOf(v)];
  return t ? tipo1959(t) : locomotive();
}

/** The locomotive far off: two halves with the blue window band and foot, the tall hoods, three dark bogies. */
function locomotiveLod(): MeshBuilder {
  const side = [[E646_SILL, 1.77, "blue"], [1.77, WAIST, "celeste"], [WAIST, E646_EDGE, "blue"], [E646_EDGE, 9, "roof"]] as const;
  const end = [[E646_SILL, 1.445, "red"], [1.445, 1.77, "blue"], [1.77, 2.5, "celeste"], [2.5, E646_EDGE, "blue"], [E646_EDGE, 9, "roof"]] as const;
  const shellOf = (e: number, k: number): LodShell => {
    const tip = ([[E646_SILL, 8.44], [E646_EDGE, 8.17], [E646_CROWN, 7.7]] as const).map(([y, x]) => [y, e * x] as const);
    const joint = [[E646_SILL, e * E646_INNER], [E646_CROWN, e * E646_INNER]] as const, inner = [[E646_SILL, 9, "inner"]] as const;
    return {
      y0: E646_SILL, hw: [[E646_SILL, HALF], [E646_EDGE, HALF], [E646_CROWN, 0.75]], roof: "roof", side, end, section: k,
      ...(e > 0 ? { front: { tip, setback: [[E646_SILL, 0.2], [E646_CROWN, 0.2]] }, rear: { tip: joint, paint: inner } } : { front: { tip: joint, paint: inner }, rear: { tip, setback: [[E646_SILL, 0.2], [E646_CROWN, 0.2]] } }),
      endWindows: [{ u: [-1.05, 1.05], y: [2.8, 3.31], mat: LOD_GLASS, ends: [e] }] as LodRect[],
      sideWindows: [{ u: e > 0 ? [CAB + 0.4, 7.9] : [-7.9, -CAB - 0.4], y: [2.83, 3.3], mat: LOD_GLASS, optional: 30 }] as LodRect[],
    };
  };
  const parts: LodPart[] = [];
  for (const [e, k] of [[1, 0], [-1, 1]] as const) parts.push(
    { section: k, draw: (m) => m.scope("bogie", () => lodBogie(m, e * OUTER, 1.95, E646_SILL, 1.1)) },
    { section: k, draw: (m) => m.scope("hood", () => { const [a, b] = e > 0 ? [E646_INNER + 0.05, 3.9] : [-3.9, -E646_INNER - 0.05]; lodRoofBox(m, "roof", a, b, 1.2, 0.85, 3.58, COVER); }) },
  );
  parts.push({ section: 0, draw: (m) => m.scope("middle bogie", () => lodBogie(m, 0, 1.95, E646_SILL - 0.01, 1.1)) });
  return fitLod({
    palette: PAINTS, shells: [shellOf(1, 0), shellOf(-1, 1)], parts,
    sections: { pivots: [[0, 0, 0], [0, HINGE_Y, 0]], joints: [{ sections: [0, 1], front: E646_INNER, rear: -E646_INNER, profile: BELLOWS }], maxBendDeg: MAX_BEND },
  }, 200);
}
export function fsTrenoAzzurroLod(v?: ParamValues): MeshBuilder {
  const t = TIPO_1959[unitOf(v)];
  return t ? coachLod(() => tipo1959(t, true), 200) : locomotiveLod();
}

export const FS_TRENO_AZZURRO_DESIGNS: ProceduralDesign[] = [
  {
    id: "proc-vehicle-fs-treno-azzurro", title: "FS Treno Azzurro", build: fsTrenoAzzurro, buildLod: fsTrenoAzzurroLod, lodTriangles: 200, params: TRENO_AZZURRO_PARAMS,
    // 3,780 kW continuous (4,320 kW one-hour); the coaches' tare as painted on them, about 40 t
    game: {
      weight: 110, power: 3780, maxspeed: 140, accel: null,
      variants: [{ params: { unit: "coach" }, weight: 40, power: 0, maxspeed: 160 }, { params: { unit: "firstClass" }, weight: 40, power: 0, maxspeed: 160 }],
    },
    // a unit, as the power cars that come with their coaches are: the coaches carry an interior and opening doors
    catalog: EMU_CATALOG, references: "fs-treno-azzurro",
  },
];
