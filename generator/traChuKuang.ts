// Taiwan Railway's Chu-Kuang Express coaches in orange, cream and a white line: the automatic-door coach
// 35FPK10500 (Tang Eng, 1999), the older folding-door coach 40FP10000 (Tang Eng, 1980) and the generator and
// baggage van 45PBK10500. The sides are in traChuKuangCars.ts, the skin and its paint in traChuKuangSkin.ts,
// ends and roofs in traChuKuangEnds.ts, bogies and gear in traChuKuangUnder.ts, all measured on the
// photographs in assets/tra-chu-kuang/SOURCES.md. See docs/models/tra-chu-kuang.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { resolveParams } from "./design.ts";
import { COACH_PALETTE, type Pt } from "./csdCoachParts.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { DMU_PALETTE } from "./dmuKit.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { enumParam } from "./emuParts.ts";
import { LOD_GLASS, type LodPart, type LodRect } from "./lodKit.ts";
import { bogieParts, fitUnit, roofPart, underPart, type UnitBody, type UnitEnd } from "./lodUnits.ts";
import { BODY, CREAM, EAVES, HALF, WHITE } from "./traChuKuangSkin.ts";
import { BOGIE_AT, HALF_BASE } from "./traChuKuangUnder.ts";
import { COACH_WIDE, drawCoach, drawFolding, drawVan, FOLD_WIDE } from "./traChuKuangCars.ts";

const c = (color: string, roughness = 0.5, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic ? { metallic } : {}) });
const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PAINTS: Record<string, MaterialSpec> = {
  orange: c("#e0632b", 0.42), orangeDeep: c("#c4501f", 0.5), cream: c("#e2d2a7", 0.45), creamDeep: c("#bfae86", 0.5), white: c("#f2f0ea", 0.45), whiteWorn: c("#e6d6c6", 0.55),
  glass: pane("#262d2e"), frosted: { color: "#c6cdc6", roughness: 0.4, glass: true }, frostedDark: { color: "#3b4243", roughness: 0.35, glass: true }, signGlass: pane("#1a1c1e"),
  frostedGrey: { color: "#7b868b", roughness: 0.35, glass: true }, curtain: c("#4f8377", 0.7), curtainFold: c("#3d695f", 0.7), signRed: c("#c8372c", 0.45),
  gasket: c("#1a1b1c", 0.6), edgeRubber: c("#dcd9d1", 0.7), frameSilver: c("#c9ccce", 0.35, 0.3), sashDark: c("#4a4e50", 0.5), seamThin: c("#7a6a58", 0.6), slot: c("#1b1a19", 0.8), seam: c("#3a2a22", 0.8), barGrey: c("#6a5f55", 0.6), barBrown: c("#7a4a34", 0.65), louvreDark: c("#33231b", 0.8),
  plateWhite: c("#efefea", 0.5), inkBlue: c("#33448a", 0.5), signYellow: c("#e8bd2f", 0.5), discRed: c("#c3202a", 0.45), lens: c("#2a1c1d", 0.2), doorCream: c("#cfc3a4", 0.5),
  roofPale: c("#aeaa9f", 0.65), roofRib: c("#a09c91", 0.7), roofSeam: c("#85817a", 0.75), roofBrown: c("#adaba6", 0.65), roofBrownSeam: c("#8a817a", 0.7), vanRoof: c("#7f8284", 0.7), vanRoofRib: c("#6b6e70", 0.7), gutter: c("#7a7875", 0.65), wellDark: c("#2b2a29", 0.85), silencer: c("#6d5448", 0.8),
  acGrey: c("#a29b90", 0.6), acSheet: c("#a9a39a", 0.55), acLedge: c("#8d877c", 0.7), acGrille: c("#4b4742", 0.8), acMark: c("#8f7f78", 0.6),
  tube: c("#2b2c2e", 0.85), tubeHollow: c("#111112", 0.95), treadPlate: c("#77787a", 0.55, 0.2), bayDark: c("#4a332a", 0.8), railDark: c("#5a3a30", 0.6),
  steel: c("#625e57", 0.6, 0.15), brightSteel: c("#a5a39c", 0.4, 0.3), wheel: c("#4a4744", 0.7), rubber: c("#1f2021", 0.95), airRubber: c("#3f3c39", 0.85), hose: c("#1a1a1b", 0.9), couplerDark: c("#34312d", 0.75), couplerGrey: c("#5a554d", 0.65, 0.2),
  bogieGrey: c("#5a554e", 0.75), boxGrey: c("#716b61", 0.7), springGrey: c("#4c4842", 0.7), tankDark: c("#4a4741", 0.75), tankPale: c("#69645b", 0.7), caseGrey: c("#7b7a76", 0.65), caseDark: c("#363431", 0.8), stepGrey: c("#6d6a65", 0.65), underframe: c("#272726", 0.85),
};
const PALETTE: Record<string, MaterialSpec> = { ...INTERIOR_PALETTE, ...COACH_PALETTE, ...DMU_PALETTE, ...PAINTS };

export const CHU_KUANG_PARAMS: ParamSpec[] = [enumParam("car", "Car", { coach: "Coach", foldingDoors: "Folding doors", generatorVan: "Generator van" })];

export function traChuKuang(v?: ParamValues): MeshBuilder {
  const p = resolveParams(CHU_KUANG_PARAMS, v), m = new MeshBuilder(PALETTE);
  if (p.car === "generatorVan") drawVan(m);
  else if (p.car === "foldingDoors") drawFolding(m);
  else drawCoach(m);
  return m;
}

// ---------------------------------------------------------------------------
// the distant model

const LOD_HALF: Pt[] = [...HALF.filter((p) => [1.2, 2.9, 3.4, 3.67].includes(p[0])).map(([y, z]): Pt => (y === 1.2 ? [1.08, z] : [y, z])), [3.89, 0.3]];

export function traChuKuangLod(v?: ParamValues): MeshBuilder {
  const p = resolveParams(CHU_KUANG_PARAMS, v), h = BODY / 2, van = p.car === "generatorVan", folding = p.car === "foldingDoors", X = (u: number): number => u - h;
  const roof = van ? "vanRoof" : folding ? "roofBrown" : "roofPale", top = 3.89;
  const end = (e: number): UnitEnd => ({ tip: [[1.08, e * h]], paint: [[1.08, top, "orange"]] });
  const row = folding ? FOLD_WIDE : COACH_WIDE, first = row[0]![0], last = row[row.length - 1]![1];
  // the left side reads against x, so a row off the middle stands turned round there
  const both = (u0: number, u1: number, y0: number, y1: number, mat: string): LodRect[] => (Math.abs(u0 + u1 - BODY) < 0.3
    ? [{ u: [X(u0), X(u1)], y: [y0, y1], mat }]
    : [{ u: [X(u0), X(u1)], y: [y0, y1], mat, sides: [1] }, { u: van || folding ? [X(u0), X(u1)] : [-X(u1), -X(u0)], y: [y0, y1], mat, sides: [-1] }]);
  const windows: LodRect[] = van
    ? [...both(1.7, 3.3, 1.5, 3.1, "vanRoofRib"), ...both(5.8, 8.55, 1.5, 3.1, "vanRoofRib")].map((r) => ({ ...r, optional: 30 }))
    : both(folding ? first : 3.15, folding ? last : 16.29, 2.12, 2.9, LOD_GLASS);
  const orange: LodRect[] = [-1, 1].map((e) => ({ u: e < 0 ? [-h, -h + 1.35] : [h - (van ? 2.2 : 1.35), h], y: [CREAM, EAVES], mat: "orange", optional: 60 }));
  const body: UnitBody = {
    y0: 1.08, hw: LOD_HALF, side: [[1.08, WHITE[0], "orange"], [WHITE[0], WHITE[1], "white"], [WHITE[1], EAVES, "cream"], [EAVES, top, roof]], roof, front: end(1), rear: end(-1), windows: [...windows, ...orange],
  };
  const half = (folding ? HALF_BASE.tr50 : HALF_BASE.tr52) + 0.43, ac = (e: number): LodPart => roofPart("acGrey", e * (h - 0.3), e * (h - 2.8), 1.06, 0.7, 3.62, 4.2);
  const parts: LodPart[] = [
    ...bogieParts([[X(BOGIE_AT), half], [-X(BOGIE_AT), half]], 1.09),
    van ? underPart(X(6.15), X(13.4), 0.38, 1.09, 1.25, 40, undefined, "boxGrey") : folding ? underPart(X(5.0), X(14.3), 0.38, 1.09, 1.2, 40, undefined, "boxGrey") : underPart(X(7.26), X(14.68), 0.28, 1.09, 1.25, 40, undefined, "boxGrey"),
    ...(folding ? [] : van ? [ac(1)] : [ac(1), ac(-1)]),
  ];
  return fitUnit({ palette: PALETTE, bodies: [body], parts }, 100);
}

// ---------------------------------------------------------------------------
// the design

export const TRA_CHU_KUANG_DESIGNS: ProceduralDesign[] = [{
  id: "proc-vehicle-tra-chu-kuang", title: "TRA Chu-Kuang coach", build: traChuKuang, buildLod: traChuKuangLod, params: CHU_KUANG_PARAMS,
  game: { weight: 32.53, power: 0, maxspeed: 110, accel: null, variants: [{ params: { car: "foldingDoors" }, weight: 35.45, maxspeed: 100 }, { params: { car: "generatorVan" }, weight: 39 }] },
  catalog: COACH_CATALOG, references: "tra-chu-kuang",
}];
