// The FS E.656 "Caimano" (1975 - 1989), Italy's 461-strong Bo-Bo-Bo mainline electric: two half bodies joined
// by a bellows over the middle one of three bogies, a snub face folded outward under the screens and a cab
// narrowing to it. The rear half is the front one turned about the joint, so each cab has its door on the
// driver's right. Drawn as the last series (551 - 608): E656 590 in the original pearl grey and oriental blue,
// E656 569 in Trenitalia's colours (assets/fs-e656/SOURCES.md). Shape: fsE656Shape.ts; body: fsE656Body.ts;
// roof and running gear: fsE656Gear.ts. See docs/models/fs-e656.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { c, KIT_PALETTE } from "./czElectricKit.ts";
import { ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { articulate } from "./tramKit.ts";
import { fitLod, LOD_GLASS, lodBogie, lodRoofBox, lodSideBox, type LodPart, type LodRect, type LodShell } from "./lodKit.ts";
import { CROWN, EDGE, FOLD, INNER, PIVOT, SILL, STEP, W, wide } from "./fsE656Shape.ts";
import { e656Body, type E656Livery } from "./fsE656Body.ts";
import { e656Bogie, e656Roof, e656Under } from "./fsE656Gear.ts";

/** The keys are stored in saved maps: never rename them. */
export const E656_LIVERIES: Record<string, E656Livery> = {
  original: {
    title: "Grey and blue", number: "656 590", marks: "wings", buffers: "square", grille: "grilleGreen", lampRim: "lampDrum",
    cab: [[0, 1.7, "blue"], [1.7, 2.72, "grey"], [2.72, 9, "blue"]],
    room: [[0, 1.7, "blue"], [1.7, 2.72, "grey"], [2.72, 9, "blue"]],
    face: [[0, 2.012, "red"], [2.012, 2.7, "grey"], [2.7, 9, "blue"]],
    roof: ["grey", "grey"],
  },
  xmpr: {
    title: "Trenitalia", number: "656 569", marks: "trenitalia", buffers: "round", grille: "grillePale", lampRim: "white",
    cab: [[0, STEP, "teal"], [STEP, 1.56, "white"], [1.56, 1.65, "stripe"], [1.65, 2.69, "white"], [2.69, 9, "teal"]],
    room: [[0, 1.41, "teal"], [1.41, 1.535, "white"], [1.535, 1.645, "stripe"], [1.645, 2.795, "white"], [2.795, 9, "teal"]],
    face: [[0, STEP, "red"], [STEP, 1.56, "white"], [1.56, 1.65, "stripe"], [1.65, 2.69, "white"], [2.69, 9, "teal"]],
    roof: ["teal", "tealPale"],
  },
};
export const E656_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(E656_LIVERIES).map(([k, l]) => [k, l.title])))];
const liveryOf = (v?: ParamValues): E656Livery => E656_LIVERIES[String(resolveParams(E656_PARAMS, v).livery)]!;

const PAINTS: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  blue: c("#202f4b", 0.42), grey: c("#aab6b0", 0.5), red: c("#bb2e23", 0.45), redDark: c("#8f211b", 0.55),
  teal: c("#0f7f88", 0.42), tealPale: c("#7fb0b4", 0.55), white: c("#e4e5e1", 0.45), stripe: c("#1f4fa8", 0.45),
  wing: c("#d3961f", 0.5), badge: c("#8e2026", 0.5), silver: { color: "#c9cccb", metallic: 0.3, roughness: 0.4 },
  logoBlue: c("#2450a4", 0.45), logoPale: c("#86aede", 0.45), logoGreen: c("#0d6358", 0.45),
  inner: c("#26282b", 0.8), under: c("#25272a", 0.85), rubber: c("#17181a", 0.7), black: c("#1f2123", 0.65), seam: c("#4c5557", 0.7),
  glass: { color: "#2b353b", metallic: 0.3, roughness: 0.1, glass: true },
  lampDrum: c("#7d8078", 0.5), lampRim: { color: "#c2c4c0", metallic: 0.3, roughness: 0.35 },
  lampHead: { color: "#eef0ec", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#a3212b", roughness: 0.25, lamp: { role: "tail" } }, lampGreen: c("#23474a", 0.3),
  grilleGreen: c("#4a574f", 0.7), grilleGreenRim: c("#5d6a62", 0.65), grillePale: c("#a9a398", 0.7), grillePaleRim: c("#cfcdc5", 0.6), grilleGap: c("#2f3532", 0.85),
  bufferBlue: c("#2c3d4d", 0.6), hazard: c("#dba21c", 0.5), ploughFar: c("#7d5f22", 0.6), redHose: c("#b3262a", 0.5), hoseGrey: c("#8b8f90", 0.6),
  alu: { color: "#a9adab", metallic: 0.3, roughness: 0.45 }, brass: { color: "#9b8568", metallic: 0.3, roughness: 0.4 },
  iron: c("#3a3b3c", 0.75), bogie: c("#2e2d2c", 0.85), leaf: c("#5b4c45", 0.8), leafDark: c("#3c3330", 0.85), tread: c("#5c5b59", 0.5), wheel: c("#2b2a29", 0.8), case: c("#3a3a39", 0.8),
  armRed: c("#a03a36", 0.55), armDark: c("#33302f", 0.6), carbon: c("#232527", 0.7),
  roofBox: c("#8d9393", 0.65), roofBoxDark: c("#4d5253", 0.8), roofRail: c("#3f5553", 0.6), aerial: c("#8fa3a1", 0.6), bellows: c("#1b1c1e", 0.9),
};

/** The bellows over the joint (z, y), and the joint's height: the floor's. */
const BELLOWS: Array<[number, number]> = [[-1.38, 1.2], [1.38, 1.2], [1.38, 3.5], [1.1, 3.68], [-1.1, 3.68], [-1.38, 3.5]];
const HINGE_Y = 1.05, MAX_BEND = 10;

function half(m: MeshBuilder, l: E656Livery, raised: boolean): void {
  m.scope("body", () => e656Body(m, l));
  m.scope("underframe", () => e656Under(m));
  m.scope("roof equipment", () => e656Roof(m, raised));
  m.scope("bogie", () => m.bogie(() => e656Bogie(m, PIVOT)));
}

export function fsE656(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder(PAINTS);
  articulate({ m }, [
    { x0: INNER, x1: 9.145, draw: () => {
      m.scope("front half", () => half(m, l, false));
      // the middle bogie stands under the joint and carries both halves
      m.scope("middle bogie", () => m.bogie(() => e656Bogie(m, 0), { sections: [0, 1] }));
    } },
    { x0: -9.145, x1: -INNER, draw: () => m.scope("rear half", () => m.turned(0, () => half(m, l, true))) },
  ], HINGE_Y, { profile: BELLOWS, folds: 4, depth: 0.05 }, MAX_BEND, [0]);
  return m;
}

/** The two halves from far off: the folded face, the paint's bands, screens and grilles, three dark bogies. */
export function fsE656Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), w = wide(8.5);
  const shellOf = (e: number, k: number): LodShell => {
    const tip = ([[SILL, 8.52], [FOLD, 8.79], [EDGE, 8.52], [CROWN, 7.8]] as const).map(([y, x]) => [y, e * x] as const);
    const joint = [[SILL, e * INNER], [CROWN, e * INNER]] as const;
    const inner = [[SILL, 9, "inner"]] as const;
    return {
      y0: SILL, hw: [[SILL, W], [EDGE, W], [CROWN, 0.7]], roof: l.roof[1], side: [...l.room.map(([a, b, mat]) => [a, Math.min(b, EDGE), mat] as const), [EDGE, 9, l.roof[1]]], end: [...l.face.map(([a, b, mat]) => [a, Math.min(b, EDGE), mat] as const), [EDGE, 9, l.roof[0]]], section: k,
      // the corners stand back so that the face is as narrow as the real one
      ...(e > 0 ? { front: { tip, setback: [[SILL, 0.5], [CROWN, 0.4]] }, rear: { tip: joint, paint: inner } } : { front: { tip: joint, paint: inner }, rear: { tip, setback: [[SILL, 0.5], [CROWN, 0.4]] } }),
      endWindows: [{ u: [-0.95, 0.95], y: [2.87, 3.46], mat: LOD_GLASS, ends: [e] }] as LodRect[],
      sideWindows: [
        { u: e > 0 ? [6.9, 8.2] : [-8.2, -6.9], y: [2.86, 3.43], mat: LOD_GLASS, optional: 30 },
        { u: e > 0 ? [0.7, 5.84] : [-5.84, -0.7], y: [1.87, 2.68], mat: l.grille, optional: 25 },
      ] as LodRect[],
    };
  };
  const parts: LodPart[] = [];
  for (const [e, k] of [[1, 0], [-1, 1]] as const) {
    const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
    parts.push(
      { section: k, draw: (m) => m.scope("bogie", () => lodBogie(m, e * PIVOT, 1.95, SILL, 1.1)) },
      { section: k, draw: (m) => m.scope("plough", () => { const [a, b] = X(8.05, 8.5); lodSideBox(m, "ploughFar", [[a, 0.31], [b, 0.31], [b, SILL], [a, SILL]], -w, w); }) },
      { section: k, optional: 5, draw: (m) => m.scope("roof boxes", () => { const [a, b] = X(INNER + 0.05, 3.6); lodRoofBox(m, "roofBox", a, b, 0.7, 0.7, CROWN - 0.01, 4.08); }) },
    );
  }
  parts.push({ section: 0, draw: (m) => m.scope("middle bogie", () => lodBogie(m, 0, 1.95, SILL - 0.01, 1.1)) });
  return fitLod({
    palette: PAINTS, shells: [shellOf(1, 0), shellOf(-1, 1)], parts,
    sections: { pivots: [[0, 0, 0], [0, HINGE_Y, 0]], joints: [{ sections: [0, 1], front: INNER, rear: -INNER, profile: BELLOWS }], maxBendDeg: MAX_BEND },
  }, 200);
}

export const FS_E656_DESIGNS: ProceduralDesign[] = [
  {
    id: "proc-vehicle-fs-e656", title: "FS E.656 Caimano", build: fsE656, buildLod: fsE656Lod, lodTriangles: 200, params: E656_PARAMS,
    // 4,200 kW continuous (4,800 kW one-hour) from twelve motors; limited to 150 km/h
    game: { weight: 120, power: 4200, maxspeed: 150, accel: null },
    catalog: ELECTRIC_LOCO_CATALOG, references: "fs-e656",
  },
];
