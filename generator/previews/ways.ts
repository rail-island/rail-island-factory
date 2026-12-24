// The site previews of the ways and what lines them (docs/models/previews.md): one
// page per rail type -- its ballast bed, sleepers and rails, and on a wired type the
// catenary style's masts and wires -- per road type -- its whole cross-section from
// the factory's data: carriageway, shoulders, centre line, embedded tram tracks -- and
// per line decoration, the decoration set's modules along both sides of a road. Every
// surface carries the photo the game binds to it.

import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import type { MeshBuilder } from "../meshBuilder.ts";
import type { SurfaceId } from "../surfaces.ts";
import * as railType from "../sets/railType.ts";
import * as roadType from "../sets/roadType.ts";
import * as decoration from "../sets/decoration.ts";
import * as catenaryStyle from "../sets/catenaryStyle.ts";
import { Sketch, type Rgb, type V } from "./sketch.ts";
import { BED_Y, CONTACT, GAUGE, MAST_SPACING, MESSENGER, RAIL_W, STEEL, WIRE, track } from "./wayKit.ts";

export const WAY_PARAMS: ParamSpec[] = [
  { name: "length", title: "Length", default: "short", preview: true, values: [{ value: "short", title: "40 studs" }, { value: "long", title: "80 studs" }] },
];
const lengthOf = (values: ParamValues | undefined): number => (resolveParams(WAY_PARAMS, values).length === "long" ? 80 : 40);

function railSketch(values: ParamValues | undefined, type: string, lod: boolean): Sketch {
  const length = lengthOf(values);
  const meta = railType.TYPE_META[type] ?? railType.TYPE_META.wooden_sleepers!;
  const s = new Sketch();
  const top = track(s, length, 0, { color: meta.sleeper.color, surface: meta.sleeper.material === "concrete" ? "rail-tie-concrete" : "rail-tie-wood" }, lod, BED_Y + meta.ballast.height, meta.ballast.width);
  if (meta.catenary && catenaryStyle.TYPE_META[meta.catenary]?.support === "mast") {
    for (let x = -length / 2 + 4; x <= length / 2; x += MAST_SPACING) {
      for (const p of catenaryStyle.mast(meta.catenary, { uprights: [-4], drops: [0], deck: false, groundY: 0, railTop: top, contact: CONTACT, messenger: MESSENGER, deckRise: 0, deckFootingWidth: 0, wire: WIRE })) {
        if (lod && p.material !== "column") continue;
        const mat = s.mat(p.material === "footing" ? "concrete" : "steel", p.material === "footing" ? [226, 224, 220] : [90, 105, 45], p.material === "footing" ? "rail-footing" : undefined);
        // the mast's cross-section is lateral (x) by height: turned to stand across the track (z)
        if (p.shape === "box") s.box(mat, { cx: x + p.along, cy: p.y, cz: p.x, sx: p.sz, sy: p.sy, sz: p.sx });
        else if (p.shape === "bar") s.bar(mat, [x, p.ay, p.ax], [x, p.by, p.bx], p.thick);
      }
    }
    if (!lod) for (const y of [top + CONTACT, top + MESSENGER]) s.box(s.mat("wire", [60, 60, 65]), { cx: 0, cy: y, cz: 0, sx: length, sy: WIRE, sz: WIRE });
  }
  return s;
}
export function railTypePreview(values: ParamValues | undefined, type: string): MeshBuilder { return railSketch(values, type, false).build("rail"); }
export function railTypePreviewLod(values: ParamValues | undefined, type: string): MeshBuilder { return railSketch(values, type, true).build("rail"); }

/** The road surfaces by photo set (the game's road surfaces). */
const ROAD_SURFACE: Record<string, SurfaceId> = {
  asphalt: "road-asphalt", cobblestone: "road-cobblestone", pavement: "road-pavement", gravel: "road-gravel",
  sidewalk: "road-sidewalk", dirt: "road-dirt", verge: "road-verge",
};
/** The road deck's top above the ground. */
const DECK_TOP = 1.2;

/** One road of cross-section `t` along +X; returns the strip's top (what a guardrail is bolted to). */
function roadOf(s: Sketch, length: number, t: roadType.RoadTypeData, lod: boolean): number {
  const half = t.width / 2, carriage = half - t.shoulder.width, middle = t.median ? t.median.width / 2 : 0;
  const strip = (name: string, color: Rgb, surface: SurfaceId | undefined, from: number, to: number, top: number): void =>
    s.box(s.mat(name, color, surface), { cx: 0, cy: top / 2, cz: (from + to) / 2, sx: length, sy: top, sz: Math.abs(to - from) });
  const stripTop = DECK_TOP + t.shoulder.rise;
  if (!t.median) strip("pavement", t.surface.color, ROAD_SURFACE[t.surface.texture], -carriage, carriage, DECK_TOP);
  for (const side of [-1, 1]) {
    if (t.median) {
      const kerb = t.median.kerb.width, top = DECK_TOP + Math.max(t.median.rise, 0.06);
      strip("pavement", t.surface.color, ROAD_SURFACE[t.surface.texture], side * middle, side * carriage, DECK_TOP);
      strip("median-kerb", t.median.kerb.color, "road-kerb", side * (middle - kerb), side * middle, top);
      strip("verge", t.median.color, ROAD_SURFACE[t.median.texture], 0, side * (middle - kerb), top);
    }
    const kerb = t.shoulder.kerb?.width ?? 0;
    if (t.shoulder.kerb) strip("kerb-stone", t.shoulder.kerb.color, "road-kerb", side * carriage, side * (carriage + kerb), stripTop);
    strip("kerb", t.shoulder.color, ROAD_SURFACE[t.shoulder.texture], side * (carriage + kerb), side * half, stripTop);
    if (!lod && t.edgeLine) {
      const z = side * (carriage - t.edgeLine.inset - t.edgeLine.width / 2);
      s.box(s.mat("paint", t.edgeLine.color), { cx: 0, cy: DECK_TOP + 0.02, cz: z, sx: length, sy: 0.04, sz: t.edgeLine.width });
    }
  }
  if (!lod && t.centerLine) {
    const line = s.mat("paint", t.centerLine.color);
    for (let x = -length / 2; x + t.centerLine.dash <= length / 2; x += t.centerLine.dash + t.centerLine.gap) s.box(line, { cx: x + t.centerLine.dash / 2, cy: DECK_TOP + 0.04, cz: 0, sx: t.centerLine.dash, sy: 0.08, sz: t.centerLine.width });
  }
  for (const z of t.tramTracks) {
    if (t.trackOnly) track(s, length, z, { color: [101, 67, 33], surface: "tram-tie" }, lod, DECK_TOP - 0.3, 4);
    else if (!lod) for (const side of [-1, 1]) s.box(s.mat("steel", STEEL), { cx: 0, cy: DECK_TOP + 0.09, cz: z + side * GAUGE / 2, sx: length, sy: 0.18, sz: RAIL_W });
  }
  return stripTop;
}
const roadData = (type: string): roadType.RoadTypeData => roadType.TYPE_META[type] ?? roadType.TYPE_META.narrow_asphalt!;

function roadSketch(values: ParamValues | undefined, type: string, lod: boolean): Sketch {
  const s = new Sketch();
  roadOf(s, lengthOf(values), roadData(type), lod);
  return s;
}
export function roadTypePreview(values: ParamValues | undefined, type: string): MeshBuilder { return roadSketch(values, type, false).build("road"); }
/** The road kinds the game's picker shows as cards, each with its own widths, surfaces and tram choice. */
export const ROAD_KINDS: ReadonlyArray<{ id: roadType.RoadKind; label: string }> = [
  { id: "street", label: "Street" }, { id: "boulevard", label: "Boulevard" },
  { id: "pedestrian", label: "Pedestrian zone" }, { id: "track", label: "Dirt track" },
];
const titled = (v: string): string => v[0]!.toUpperCase() + v.slice(1);
export function roadKindParams(kind: string): ParamSpec[] {
  const k = roadType.KINDS[kind as roadType.RoadKind];
  const choice = (name: string, title: string, values: Array<{ value: string; title: string }>, first = values[0]?.value): ParamSpec[] =>
    values.length > 1 ? [{ name, title, default: first!, preview: true, values }] : [];
  return [
    ...choice("width", "Width", k.widths.map((v) => ({ value: v, title: titled(v) }))),
    ...choice("sidewalk", "Sidewalk", k.sidewalks.map((v) => ({ value: v, title: titled(v) })), roadType.DEFAULT_SIDEWALK),
    ...choice("surface", "Surface", k.surfaces.map((v) => ({ value: v, title: titled(v) }))),
    ...choice("tram", "Tram", k.tram === "either" ? [{ value: "no", title: "Without tram" }, { value: "yes", title: "With tram" }] : []),
    ...WAY_PARAMS,
  ];
}
function roadKindSketch(values: ParamValues | undefined, kind: string, lod: boolean): Sketch {
  const k = roadType.KINDS[kind as roadType.RoadKind], v = resolveParams(roadKindParams(kind), values);
  const s = new Sketch();
  roadOf(s, lengthOf({ length: v.length! }), roadType.crossSection({
    kind: kind as roadType.RoadKind, width: (v.width ?? k.widths[0]) as roadType.RoadWidth,
    ...(k.sidewalks.length > 0 ? { sidewalk: (v.sidewalk ?? roadType.DEFAULT_SIDEWALK) as roadType.RoadSidewalk } : {}), surface: (v.surface ?? k.surfaces[0]) as roadType.RoadSurface,
    tram: k.tram === "either" ? v.tram === "yes" : k.tram,
  }), lod);
  return s;
}
export function roadKindPreview(values: ParamValues | undefined, kind: string): MeshBuilder { return roadKindSketch(values, kind, false).build("road"); }
export function roadKindPreviewLod(values: ParamValues | undefined, kind: string): MeshBuilder { return roadKindSketch(values, kind, true).build("road"); }
export function roadTypePreviewLod(values: ParamValues | undefined, type: string): MeshBuilder { return roadSketch(values, type, true).build("road"); }

// --- line decorations: the kind along both sides of a wide road (a gallery walled on
// the left, so its open colonnade shows on the right) ---

const DECORATION_COLORS: Record<decoration.DecorationMaterial, { color: Rgb; surface?: SurfaceId }> = {
  concrete: { color: [190, 188, 180], surface: "gallery-concrete" },
  wall: { color: [146, 156, 135] },
  metal: { color: [98, 107, 104] },
  iron: { color: [38, 42, 44] },
  soil: { color: [84, 66, 50] },
  lamp: { color: [255, 236, 190] },
};
/** The road under street furniture: a wide street, its sidewalk to stand on. */
const FURNISHED = roadType.crossSection({ kind: "street", width: "wide", surface: "asphalt", tram: false });

function decorationSketch(values: ParamValues | undefined, kind: string, lod: boolean): Sketch {
  const length = lengthOf(values);
  const s = new Sketch();
  const env = decoration.TYPE_META[kind];
  const furniture = env?.anchor === "sidewalk";
  const shoulderY = roadOf(s, length, furniture ? FURNISHED : roadData("wide_asphalt"), lod);
  // where the game stands the kind: a guardrail on the shoulder strip, the rest past the road's edge
  const reach = furniture ? FURNISHED.width / 2 - FURNISHED.shoulder.width + 0.95 : env?.anchor === "shoulder" ? 8 - 0.7 : 8 + (env?.margin ?? 3) * 0.5;
  const spacing = env?.spacing ?? 4;
  const trunk = s.mat("wood", [96, 72, 48]), crown = s.mat("foliage", [72, 112, 58]);
  const out: decoration.DecorationOut = {
    sweep(material, a, b, left, right, bottomA, topA, bottomB, topB, leftRise = 0, rightRise = 0) {
      const at = (c: decoration.Cross, side: number, y: number): V => [c.x - c.tz * side, y, c.z + c.tx * side];
      const ring = (c: decoration.Cross, bottom: number, top: number): V[] => [at(c, left, bottom + leftRise), at(c, right, bottom + rightRise), at(c, right, top + rightRise), at(c, left, top + leftRise)];
      const m = DECORATION_COLORS[material];
      s.rings(s.mat(material, m.color, m.surface), [ring(a, bottomA, topA), ring(b, bottomB, topB)]);
    },
    box(material, x, y, z, w, h, d, angle) {
      const m = DECORATION_COLORS[material];
      s.box(s.mat(material, m.color, m.surface), { cx: x, cy: y, cz: z, sx: w, sy: h, sz: d, yaw: angle });
    },
    tree(_side, x, z, ground) {
      s.pole(trunk, x, z, ground, ground + 3, 0.3, 6);
      s.box(crown, { cx: x, cy: ground + 5.5, cz: z, sx: 3.6, sy: 5, sz: 3.6 });
    },
  };
  for (let x = -length / 2; x + spacing <= length / 2 + 1e-6; x += spacing) {
    decoration.buildPiece(kind,
      { a: { x, y: 0, z: 0, tx: 1, tz: 0 }, b: { x: x + spacing, y: 0, z: 0, tx: 1, tz: 0 }, left: reach, right: -reach, leftVisible: true, rightVisible: true, side: kind === "gallery" || !env?.sides.includes("both") ? "left" : "both" },
      { heightAt: () => 0, detail: lod ? "low" : "high", shoulderY }, out);
  }
  return s;
}
export function decorationPreview(values: ParamValues | undefined, kind: string): MeshBuilder { return decorationSketch(values, kind, false).build("decoration"); }
export function decorationPreviewLod(values: ParamValues | undefined, kind: string): MeshBuilder { return decorationSketch(values, kind, true).build("decoration"); }
