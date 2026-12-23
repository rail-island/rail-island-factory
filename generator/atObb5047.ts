// The OBB class 5047 (Jenbacher Werke, 1987 - 1995): a single diesel railcar with a cab at each end,
// drawn from its own measurements: the body (atObb5047Body.ts), the raked, sharp-edged cab end
// (atObb5047Nose.ts) and the running gear, underfloor and roof (atObb5047Gear.ts). Both ends are alike;
// each side has one door behind each cab window and eleven windows between them, alike but for the narrow
// frosted ninth on the right. Two liveries: OBB traffic red (5047 011 at Gross Schweinbarth) and the
// delivery paint by Wolfgang Valousek (5047 001 at Kienberg). Matched to the photographs in
// assets/obb-5047/ (SOURCES.md). See docs/models/austria-units.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { DMU_CATALOG, enumParam } from "./emuParts.ts";
import { c } from "./seriesHelpers.ts";
import { LOD_GLASS, LOD_PALETTE, lodBogie, lodPolygon } from "./lodKit.ts";
import { UNIT_LOD_PALETTE } from "./lodUnits.ts";
import { DOOR, drawBody, EAVES, emblem, KINK, figureTwo, letters, lettersWide, painted, quad, rounded, TIP, W, wordmark, WINDOW_Y, WORDMARK_WIDE, X, type BodyPaint, type Patch } from "./atObb5047Body.ts";
import { drawNose, faceBand, faceD, FOOT_Y, PANE, type NosePaint } from "./atObb5047Nose.ts";
import { BOGIE, drawBogies, drawRoof, drawUnderfloor } from "./atObb5047Gear.ts";

interface Livery5047 {
  title: string;
  palette: Record<string, MaterialSpec>;
  body: BodyPaint;
  nose: NosePaint;
  /** The underfloor's vent panel and valve plates. */
  panel: string;
  plate: string;
  /**
   * The distant model: the face's rows up to the panes, what stands beside and over them, the side's fields
   * near each end (d0, d1, y0, y1; d 0 is the raked edge, the last one ends where the middle starts), the middle's rows.
   */
  lod: {
    face: ReadonlyArray<readonly [number, number, string]>; glassTop: number; surround: string; brow: string;
    end: ReadonlyArray<readonly [number, number, number, number, string]>; middle: ReadonlyArray<readonly [number, number, string]>;
  };
}

const COMMON: Record<string, MaterialSpec> = {
  rubber: c("#17181a", 0.6), seam: c("#4b4d50", 0.6), alu: { color: "#c3c6c8", metallic: 0.5, roughness: 0.35 }, under: c("#232527", 0.85), underBox: c("#35383a", 0.8),
  frosted: { color: "#9fb0b4", metallic: 0.1, roughness: 0.45, glass: true }, cabGlass: { color: "#3a504e", metallic: 0.3, roughness: 0.1, glass: true },
  lampHousing: c("#222426", 0.6), handlePlate: c("#cfcab6", 0.5), recess: c("#33363a", 0.8), marker: c("#c8232b", 0.5), louvre: c("#4c4b45", 0.7), grilleFrame: c("#8f9087", 0.6),
  bogie: c("#3b3a37", 0.85), axleBox: c("#4a4945", 0.85), spring: c("#2b2b2a", 0.8), wheel: c("#3d3a36", 0.85), tread: c("#514e4a", 0.7), lampHead: { color: "#dfe3e2", metallic: 0.1, roughness: 0.15, lamp: { role: "head" } }, cable: c("#53565a", 0.7), rubberSpring: c("#1c1d1e", 0.9), damper: c("#5a5650", 0.7),
  bufferFace: c("#2a2a2a", 0.9), hose: c("#1f2022", 0.8), exhaustPipe: c("#3b3a38", 0.7), aerial: c("#a9aaa6", 0.6), vent: c("#a7aaa8", 0.55),
};

/** A field at both ends of the car: its points [d, y] and the same turned end for end. */
const bothEnds = (mat: string, pts: readonly Pt[]): Patch[] => [{ mat, pts }, { mat, pts: pts.map(([d, y]): Pt => [TIP - d, y]).reverse() }];
const centred = (mat: string, text: string, u: number, v: number, h: number, w: number, gap: number, stroke: number): Patch[] => letters(mat, text, u - lettersWide(text, w, gap) / 2, v, h, w, gap, stroke);

/**
 * OBB traffic red: the face red under the knee and in the brow, dark grey round the windscreens and along
 * the cab's side to the door; the red ends run back to an edge slanting forward from 5.1 m behind the
 * headstock at the foot to 3.1 m at the roof; light grey body, white doors, grey ribbed roof.
 */
function trafficRed(): Livery5047 {
  const band = 3.2, number = "5047 011-1";
  const fields: Patch[] = [
    ...bothEnds("red", [[-1, 0], [3.05, 0], [3.05, EAVES], [-1, EAVES]]),
    ...bothEnds("red", [[3.05, 0.95], [5.1, 0.95], [3.8, EAVES], [3.05, EAVES]]),
    // over the gutter the edge runs on up the chamfer
    ...bothEnds("red", [[-1, EAVES], [3.8, EAVES], [3.1, KINK[1]], [-1, KINK[1]]]),
    ...bothEnds("band", [[-1, 1.82], [DOOR.d[0], 1.82], [DOOR.d[0], band], [-1, band]]),
  ];
  const pictograms: Patch[] = [];
  const strip = (t: number): void => {
    const whites: Patch[] = [];
    for (let i = 0; i < 5; i++) whites.push(quad("white", t - 0.035, t + 0.035, 2.03 + i * 0.18, 2.1 + i * 0.18));
    pictograms.push(...painted([quad("sign", t - 0.075, t + 0.075, 1.98, 2.92)], whites));
  };
  strip(2.75);
  strip(TIP - 2.75);
  const marks = (_s: number): Patch[] => [
    ...pictograms, ...wordmark("sideLogo", 15.88, 1.38, 0.31),
    ...letters("white", "OBB BVT " + number, 11.75, 1.07, 0.09, 0.06, 0.022, 0.016),
  ];
  return {
    title: "Traffic red", panel: "ventGrey", plate: "handlePlate",
    palette: {
      ...COMMON, red: c("#d9222a", 0.42), band: c("#4b4e54", 0.5), silver: c("#b4b8bd", 0.42), roofG: c("#a3a8ad", 0.6), white: c("#eceeee", 0.4), sign: c("#262c6b", 0.5),
      sideLogo: c("#d9222a", 0.45), dark: c("#2d2f31", 0.75), handlePlate: c("#9b9f9c", 0.5), plough: c("#2d2e30", 0.75), buffer: c("#2c2d2e", 0.75), grille: c("#7d1218", 0.6), ventGrey: c("#8f9294", 0.6),
      browLens: { color: "#b32a2a", metallic: 0.1, roughness: 0.35 }, browRim: c("#e03a3a", 0.45),
    },
    body: { body: "silver", roof: "roofG", under: "under", leaf: "white", leafFields: false, gutter: "red", vent: "red", fields, marks },
    nose: {
      body: "red", fields: [faceBand("band", 1.82, band), quad("dark", -1.12, 1.12, 0, 1.2)], bevel: [[1.82, "red"], [band, "band"], [9, "red"]],
      marks: [...wordmark("white", -(WORDMARK_WIDE * 0.165) / 2, 1.53, 0.165), ...letters("white", number, -1.14, 1.91, 0.085, 0.046, 0.017, 0.014)],
      beam: "dark", buffer: "buffer", plough: "plough", browRim: "browRim", brow: "browLens", grille: "red", topLamp: "lampHousing", socket: "lampHousing", signalBox: true,
    },
    lod: {
      face: [[FOOT_Y, 1.82, "red"], [1.82, PANE.y[0], "band"]], glassTop: band, surround: "band", brow: "red",
      end: [[0, 4.4, FOOT_Y, 1.82, "red"], [0, DOOR.d[0], 1.82, EAVES, "band"], [DOOR.d[0], 4.4, 1.82, EAVES, "red"], [0, 4.4, EAVES, KINK[1], "red"]],
      middle: [[0.75, WINDOW_Y[0], "silver"], [WINDOW_Y[0], WINDOW_Y[1], LOD_GLASS], [WINDOW_Y[1], EAVES, "silver"], [EAVES, KINK[1], "silver"]],
    },
  };
}

/**
 * The delivery paint: ivory; an orange stripe along the foot; an orange zone round the cab window and the
 * door, its front edge parallel to the face's; behind it the blue window band, dropping to the stripe under
 * the first window; the roof blue over the ivory chamfer; on the face the blue field round the windscreens
 * in an ivory rim, the orange band with the number over the knee, the emblem, the blue beam, the orange plough.
 */
function valousek(): Livery5047 {
  const number = "5047 001-2", foot = 1.27, head = 3.08, sill = 1.85;
  const fields: Patch[] = [
    quad("orange", -1, TIP + 1, 0.95, 1.19),
    { mat: "blue", pts: [[2.65, sill], [TIP - 2.65, sill], [TIP - 3.13, head], [3.13, head]] },
    ...bothEnds("blue", [[2.42, foot], [4.24, foot], [4.42, sill], [2.65, sill]]),
    ...bothEnds("orange", [[0.14, foot], [2.42, foot], [3.13, head], [0.67, head], [0.1, foot + 0.06]]),
    ...bothEnds("blue", [[-1, 0.7], [0.37, 0.7], [0.13, 1.2], [-1, 1.2]]),
  ];
  const marks = (s: number): Patch[] => [
    ...letters("white", "OBB BVT " + number, 0.17, 1.025, 0.1, 0.05, 0.0165, 0.018),
    ...figureTwo("white", s < 0 ? 4.6 : 4.95, 2.48, 0.48), ...figureTwo("white", s < 0 ? 18.34 : 19.24, 2.48, 0.48),
    ...emblem("logo", 18.5, 1.53, 0.5, 0.38),
  ];
  const blueField = rounded(-1.27, 1.27, 1.9, 3.16, 0.14).map(([u, y]): Pt => [u * (1 - (0.06 * (y - 1.9)) / 1.26), y]);
  return {
    title: "Valousek", panel: "ivory", plate: "handlePlate",
    palette: {
      ...COMMON, ivory: c("#e8ddb6", 0.42), blue: c("#2745a4", 0.4), orange: c("#e23c1e", 0.42), white: c("#f8f5ea", 0.4), logo: c("#d3281c", 0.45), plough: c("#cf3a1c", 0.5),
      bufferBlue: c("#24418f", 0.6), ventBrown: c("#8d8670", 0.6), grille: c("#7c745a", 0.6), browLens: { color: "#a9a691", metallic: 0.2, roughness: 0.3 }, browRim: c("#cfc49c", 0.5),
    },
    body: { body: "ivory", roof: "blue", under: "under", leaf: "ivory", leafFields: true, gutter: "ivory", vent: "ventBrown", fields, marks },
    nose: {
      body: "ivory", fields: [{ mat: "blue", pts: blueField }, faceBand("orange", 1.82, 2.12), quad("blue", -1.5, 1.5, 0, 1.2)], bevel: [[1.2, "blue"], [9, "ivory"]],
      marks: [...centred("white", number, 0, 1.895, 0.135, 0.08, 0.026, 0.029), ...emblem("logo", 0, 1.625, 0.58, 0.37)],
      beam: "bufferBlue", buffer: "bufferBlue", plough: "plough", browRim: "browRim", brow: "browLens", grille: "ivory", topLamp: "ivory", socket: "ivory", signalBox: false,
    },
    lod: {
      face: [[FOOT_Y, 1.2, "blue"], [1.2, 1.82, "ivory"], [1.82, PANE.y[0], "orange"]], glassTop: 3.1, surround: "blue", brow: "ivory",
      end: [[0, 2.8, FOOT_Y, 1.82, "orange"], [0, 2.8, 1.82, EAVES, "orange"], [0, 2.8, EAVES, KINK[1], "ivory"]],
      middle: [[0.75, sill, "ivory"], [sill, 2.05, "blue"], [2.05, WINDOW_Y[1], LOD_GLASS], [WINDOW_Y[1], EAVES, "blue"], [EAVES, KINK[1], "ivory"]],
    },
  };
}

const LIVERIES: Record<string, Livery5047> = { trafficRed: trafficRed(), valousek: valousek() };
const PARAMS: ParamSpec[] = [enumParam("livery", "Livery", { trafficRed: LIVERIES["trafficRed"]!.title, valousek: LIVERIES["valousek"]!.title })];
const paletteOf = (l: Livery5047): Record<string, MaterialSpec> => ({ ...INTERIOR_PALETTE, ...CARBODY_PALETTE, ...l.palette });

export function obb5047(v?: ParamValues): MeshBuilder {
  const l = LIVERIES[resolveParams(PARAMS, v)["livery"]!]!;
  const m = new MeshBuilder(paletteOf(l));
  drawBody(m, l.body, faceD);
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => drawNose(m, e, l.nose));
  drawUnderfloor(m, l.panel, l.plate);
  drawRoof(m);
  drawBogies(m);
  return m;
}

/** The distant model: flat panels with the same knee, rake, roof edge and chamfer, their paint cut into them. */
export function obb5047Lod(v?: ParamValues): MeshBuilder {
  const l = LIVERIES[resolveParams(PARAMS, v)["livery"]!]!, t = l.lod;
  const m = new MeshBuilder({ ...UNIT_LOD_PALETTE, ...LOD_PALETTE, ...l.palette });
  const top = 3.74, flat = 0.45;
  // the raked end by height: the same line across the face's whole width
  const rake = (y: number): number => faceD(0.7, y) + 0.05;
  const half = (y: number): number => (y <= EAVES ? W : y <= KINK[1] ? W - ((y - EAVES) * (W - KINK[0])) / (KINK[1] - EAVES) : KINK[0] - ((y - KINK[1]) * (KINK[0] - flat)) / (top - KINK[1]));
  for (const e of [1, -1]) {
    m.scope(e > 0 ? "front" : "rear", () => {
      const row = (mat: string, u0: number, u1: number, y0: number, y1: number): void => {
        const at = (u: number, y: number): Vec3 => [X(e, rake(y)), y, Math.sign(u) * Math.min(Math.abs(u), half(y))];
        lodPolygon(m, mat, [at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1)], [e, 0, 0]);
      };
      for (const [y0, y1, mat] of t.face) row(mat, -W, W, y0, y1);
      const g = PANE.u[1];
      row(LOD_GLASS, -g, g, PANE.y[0], t.glassTop);
      for (const k of [-1, 1]) row(t.surround, k * g, k * W, PANE.y[0], t.glassTop);
      row(t.brow, -W, W, t.glassTop, KINK[1]);
      row(t.brow, -W, W, KINK[1], top);
    });
    for (const s of [1, -1]) m.scope("side", () => {
      const at = (d: number, y: number): Vec3 => [X(e, d <= 0 ? rake(y) : d), y, s * half(y)];
      for (const [d0, d1, y0, y1, mat] of t.end) lodPolygon(m, mat, [at(d0, y0), at(d1, y0), at(d1, y1), at(d0, y1)], [0, 0, s]);
    });
  }
  const mid = t.middle, c0 = t.end[t.end.length - 1]![1];
  for (const s of [1, -1]) m.scope("side", () => {
    for (const [y0, y1, mat] of mid) lodPolygon(m, mat, [[X(1, c0), y0, s * half(y0)], [X(-1, c0), y0, s * half(y0)], [X(-1, c0), y1, s * half(y1)], [X(1, c0), y1, s * half(y1)]], [0, 0, s]);
  });
  m.scope("roof", () => {
    const x = (y: number): number => X(1, rake(y)), xk = x(KINK[1]), xt = x(top), q = KINK[0];
    lodPolygon(m, l.body.roof, [[xt, top, -flat], [-xt, top, -flat], [-xt, top, flat], [xt, top, flat]], [0, 1, 0]);
    for (const s of [1, -1]) lodPolygon(m, l.body.roof, [[xk, KINK[1], s * q], [-xk, KINK[1], s * q], [-xt, top, s * flat], [xt, top, s * flat]], [0, 1, 0]);
  });
  m.scope("running gear", () => { for (const e of [1, -1]) lodBogie(m, X(e, BOGIE.d), BOGIE.half + 0.45, 0.95); });
  return m;
}

export const OBB5047_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-5047", title: "OBB 5047", build: obb5047, buildLod: obb5047Lod, params: PARAMS, lodTriangles: 100,
  // 44 t, MTU 12V183 of 419 kW, 120 km/h
  game: { weight: 44, power: 419, maxspeed: 120, accel: null }, catalog: DMU_CATALOG, references: "obb-5047",
};
