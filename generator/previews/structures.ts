// The site previews of the structure types whose world the game solves itself
// (docs/models/previews.md): bus stops, cable-car stations, ports, airports, dams and
// tunnel portals, one page per type. Each draws what its set module and props give a
// type on a representative fixture: a stop on both sidewalks of a short street, a
// cable-car station on its levelled footprint, a port's quay with the props its grade is
// furnished with, a whole airport on a layout the game's solver saved, a dam's wall
// across a flat valley, a portal's masonry round a bore. The game's own layout of a
// port is richer: that preview shows the type, not a placed instance.

import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import type { MeshBuilder } from "../meshBuilder.ts";
import type { SurfaceId } from "../surfaces.ts";
import * as busStop from "../sets/busStop.ts";
import * as roadType from "../sets/roadType.ts";
import * as cableCarStation from "../sets/cableCarStation.ts";
import * as port from "../sets/port.ts";
import * as airport from "../sets/airport.ts";
import { airfieldFixture, type AirfieldSize } from "../sets/airfieldFixtures.ts";
import * as dam from "../sets/dam.ts";
import * as tunnelPortal from "../sets/tunnelPortal.ts";
import { bollardBoxes, containerBoxes, craneBoxes, CRANE_DECKS, floodlightBoxes, hutBoxes, mooringPostBoxes } from "../props/portProps.ts";
import { towerBoxes, TOWER_HEIGHTS } from "../props/airportProps.ts";
import type { PropBox } from "../props/propKit.ts";
import { Sketch, type Rgb } from "./sketch.ts";
import { drawStationBox } from "./stations.ts";

/** Props drawn into the sketch at (x, z), turned `yaw` about Y and scaled by `k`. */
function props(s: Sketch, boxes: readonly PropBox[], x: number, z: number, yaw = 0, k = 1): void {
  const c = Math.cos(yaw), si = Math.sin(yaw);
  for (const b of boxes) {
    s.box(s.mat(b.material, b.color), {
      cx: x + (b.cx * c + b.cz * si) * k, cy: b.cy * k, cz: z + (-b.cx * si + b.cz * c) * k,
      sx: b.sx * k, sy: b.sy * k, sz: b.sz * k, rotX: b.rotX, rotZ: b.rotZ, profile: b.profile, yaw,
    });
  }
}

// --- bus stops ---

const STOP_ROAD = 24;
/** What stands on each sidewalk: the fit the game picks there. */
const STOP_FIT: Partial<Record<roadType.RoadSidewalk, busStop.StopFit>> = { wide: "full", normal: "slim", narrow: "pole" };
export const BUS_STOP_PARAMS: ParamSpec[] = [
  { name: "sidewalk", title: "Sidewalk", default: "wide", preview: true, values: [
    { value: "narrow", title: "Narrow" }, { value: "normal", title: "Normal" }, { value: "wide", title: "Wide" },
  ] },
];
const STOP_MATERIAL: Partial<Record<busStop.BusStopMaterial, string>> = { column: "steel", frame: "steel" };

/** A stop on both sides of a two-lane street, on the street's own sidewalks. */
function busStopSketch(values: ParamValues | undefined, type: string, lod: boolean): Sketch {
  const s = new Sketch();
  const sidewalk = resolveParams(BUS_STOP_PARAMS, values).sidewalk as roadType.RoadSidewalk, fit = STOP_FIT[sidewalk]!;
  const road = roadType.crossSection({ kind: "street", width: "wide", sidewalk, surface: "asphalt", tram: false });
  const outer = road.width / 2, inner = outer - road.shoulder.width, deck = 0.4, walk = deck + road.shoulder.rise, cx = -3.5;
  s.box(s.mat("pavement", road.surface.color, "road-asphalt"), { cx, cy: deck / 2, cz: 0, sx: STOP_ROAD, sy: deck, sz: 2 * inner });
  for (const outward of [1, -1] as const) {
    s.box(s.mat("kerb", road.shoulder.color, "road-pavement"), { cx, cy: walk / 2, cz: outward * (inner + outer) / 2, sx: STOP_ROAD, sy: walk, sz: outer - inner });
    for (const b of busStop.buildSide(type, { fit, inner, outer, sign: "bus" }).boxes) {
      if (lod && b.detail !== false) continue;
      // travel runs along +X on the +Z kerb, along -X on the -Z one
      const mat = s.mat(STOP_MATERIAL[b.material] ?? b.material, b.color);
      const x = b.x * outward, y = b.y + walk, z = b.z * outward;
      if (b.round && !lod) s.pole(mat, x, z, y - b.sy / 2, y + b.sy / 2, b.sx / 2, 10);
      else s.box(mat, { cx: x, cy: y, cz: z, sx: b.sx, sy: b.sy, sz: b.sz, rotX: (b.roll ?? 0) * outward });
    }
  }
  return s;
}
export function busStopPreview(values: ParamValues | undefined, type: string): MeshBuilder { return busStopSketch(values, type, false).build("stop"); }
export function busStopPreviewLod(values: ParamValues | undefined, type: string): MeshBuilder { return busStopSketch(values, type, true).build("stop"); }

// --- cable-car stations ---

export const CABLE_CAR_PARAMS: ParamSpec[] = [
  { name: "platform", title: "Platform", default: "shuttle", preview: true, values: [{ value: "shuttle", title: "Rectangular" }, { value: "ring", title: "Curved" }] },
];
/** How far below the station's level the preview cuts what the station sinks into the ground. */
const CUT = -1;

/** The station the set module draws for the default cabin, on its levelled footprint. */
function cableCarSketch(values: ParamValues | undefined, type: string, lod: boolean): Sketch {
  const s = new Sketch();
  const meta = cableCarStation.TYPE_META[type]!;
  const view = { ...cableCarStation.DEFAULT_VIEW, circulating: resolveParams(CABLE_CAR_PARAMS, values).platform === "ring" };
  const model = cableCarStation.buildStation(type, view);
  const shown = (level: cableCarStation.StationLevel): boolean => (lod ? level !== "full" : level !== "low");
  s.box(s.mat("deck", [150, 146, 138], "stop-concrete"), { cx: 0, cy: CUT / 2, cz: 0, sx: meta.w, sy: -CUT, sz: meta.d });
  for (const b of model.boxes) {
    if (!shown(b.level)) continue;
    const sunk = !b.rotX && !b.rotZ && b.cy - b.sy / 2 < CUT;
    if (sunk && b.cy + b.sy / 2 <= CUT) continue;
    const y0 = sunk ? CUT : b.cy - b.sy / 2, y1 = b.cy + b.sy / 2;
    s.box(s.mat(b.material, b.color), { ...b, cy: (y0 + y1) / 2, sy: y1 - y0 });
  }
  for (const sec of model.sectors) {
    if (!shown(sec.level)) continue;
    // a sector as its section swept round the arc
    const mid = Math.atan2(sec.apexX, -sec.apexZ), r = (sec.rIn + sec.rOut) / 2, w = sec.rOut - sec.rIn;
    const steps = Math.max(4, Math.ceil((2 * sec.halfAngle) / 0.15));
    const path = Array.from({ length: steps + 1 }, (_, i) => {
      const a = mid - sec.halfAngle + (2 * sec.halfAngle * i) / steps;
      return [sec.cx + Math.sin(a) * r, sec.cy, sec.cz - Math.cos(a) * r] as [number, number, number];
    });
    const y0 = sec.cy - sec.thick / 2, y1 = sec.cy + sec.thick / 2;
    s.sweep(s.mat(sec.material, sec.color), path, [[-w / 2, y0], [w / 2, y0], [w / 2, y1], [-w / 2, y1]], true);
  }
  return s;
}
export function cableCarStationPreview(values: ParamValues | undefined, type: string): MeshBuilder { return cableCarSketch(values, type, false).build("station"); }
export function cableCarStationPreviewLod(values: ParamValues | undefined, type: string): MeshBuilder { return cableCarSketch(values, type, true).build("station"); }

// --- ports ---

export const PORT_PARAMS: ParamSpec[] = [
  { name: "berth", title: "Berth", default: "short", preview: true, values: [{ value: "short", title: "40 studs" }, { value: "long", title: "80 studs" }] },
];
const DECK: Record<port.PortGrade, { color: Rgb; surface: SurfaceId; height: number }> = {
  timber: { color: [128, 96, 62], surface: "bridge-timber", height: 2.2 },
  concrete: { color: [168, 165, 158], surface: "stop-concrete", height: 2.6 },
  terminal: { color: [176, 174, 168], surface: "stop-concrete", height: 2.6 },
};

function portSketch(values: ParamValues | undefined, type: string, lod: boolean): Sketch {
  const length = resolveParams(PORT_PARAMS, values).berth === "long" ? 80 : 40;
  const { family, grade } = port.TYPE_META[type]!;
  const deck = DECK[grade];
  const s = new Sketch();
  // the water the berth faces, then the quay or jetty deck along it (+Z is the water side)
  s.box(s.mat("water", [62, 156, 182]), { cx: 0, cy: 0.05, cz: 14, sx: length + 20, sy: 0.1, sz: 16 });
  s.box(s.mat(grade === "timber" ? "wood" : "deck", deck.color, deck.surface), { cx: 0, cy: deck.height / 2, cz: 0, sx: length, sy: deck.height, sz: 12 });
  if (grade === "timber") for (let x = -length / 2 + 2; x <= length / 2 - 2; x += 6) s.box(s.mat("wood", [96, 72, 48], "bridge-timber"), { cx: x, cy: deck.height / 2, cz: 6.3, sx: 0.8, sy: deck.height, sz: 0.8 });
  const top = deck.height;
  const at = (list: readonly PropBox[], x: number, z: number, yaw = 0): void => props(s, (lod ? list.filter((b) => b.lod === "shell") : list).map((b) => ({ ...b, cy: b.cy + top })), x, z, yaw);
  // the props the grade is furnished with, along the edge and behind it
  for (let x = -length / 2 + 4; x <= length / 2 - 4; x += 8) at(grade === "timber" ? mooringPostBoxes() : bollardBoxes(), x, 5.2);
  if (grade === "timber") at(hutBoxes(), -length / 2 + 5, -3);
  else {
    at(craneBoxes(CRANE_DECKS[family]), 0, 0, Math.PI / 2);
    at(containerBoxes(1, 2), -length / 2 + 6, -3.5);
    at(containerBoxes(3, 1), -length / 2 + 6, 0.5);
    at(floodlightBoxes(), length / 2 - 4, -4.5);
    if (grade === "terminal") s.box(s.mat("glass", [132, 191, 211]), { cx: length / 2 - 12, cy: top + 3.5, cz: -2, sx: 14, sy: 7, sz: 7 });
  }
  return s;
}
export function portPreview(values: ParamValues | undefined, type: string): MeshBuilder { return portSketch(values, type, false).build("port"); }
export function portPreviewLod(values: ParamValues | undefined, type: string): MeshBuilder { return portSketch(values, type, true).build("port"); }

// --- airports ---

export const AIRPORT_PARAMS: ParamSpec[] = [
  { name: "size", title: "Airport size", default: "medium", preview: true, values: [{ value: "small", title: "Small" }, { value: "medium", title: "Medium" }, { value: "big", title: "Big" }] },
];
/** The island's grass round the field, under the footprint the game flattens. */
const AIRPORT_GROUND: Rgb = [140, 170, 100];
/**
 * The colour each type's deck is drawn in here, under its surface photo. The module's
 * deck colours are the game's LINEAR averages of the tinted photos (its plain far level),
 * which read near black on the site's flat thumbnails.
 */
const APRON: Record<string, Rgb> = {
  grass_field: [96, 140, 70], regional: [60, 60, 64], international: [150, 150, 146], heliport: [150, 150, 146],
};

/**
 * The whole airport the set module draws on a saved layout of the type at the chosen
 * size (airfieldFixtures.ts): the deck on the type's pavement surface, the paint and
 * fittings, the helipads, the terminal, the fence (near level only), on the island's
 * grass, with the control tower prop at the furniture scale.
 */
function airportSketch(values: ParamValues | undefined, type: string, lod: boolean): Sketch {
  const size = resolveParams(AIRPORT_PARAMS, values).size as AirfieldSize;
  const layout = airfieldFixture(type, size);
  const meta = airport.TYPE_META[type];
  const surface = (meta?.surface ?? "airport-asphalt") as SurfaceId;
  const s = new Sketch();
  const f = layout.footprint;
  s.box(s.mat("deck", AIRPORT_GROUND), { cx: f.cx, cy: -0.2, cz: f.cz, sx: f.w, sy: 0.4, sz: f.d });
  const field = airport.airfield(layout, type, 0);
  // the jet bridges at rest, where the game parks them while no aircraft stands at the gate
  const boxes = lod ? airport.airfieldLowDetail(field.boxes, field.bridges)
    : [...field.boxes, ...field.details, ...field.bridges.flatMap((b) => airport.jetBridgeBoxes(b, b.rest))];
  for (const b of boxes) {
    // the deck, and a grass strip's mown edges, carry the pavement photo the game binds
    const deck = b.depthLayer === 1;
    const mown = type === "grass_field" && b.material === "wood" && b.depthLayer === 2;
    const apron = type in APRON ? APRON[type]! : APRON.regional!;
    // the game darkens a mown edge to 0.72 of the deck's tint
    const color: Rgb = deck ? apron : mown ? [Math.round(apron[0] * 0.72), Math.round(apron[1] * 0.72), Math.round(apron[2] * 0.72)] : b.color;
    // a shape (a helipad's ring, a fillet, a hangar's vault) through the station set's mesh, as the game draws it
    drawStationBox(s, b, s.mat(b.material, color, deck || mown ? surface : undefined));
  }
  if (meta?.tower) {
    const fu = airport.furniture(layout.building, type);
    const kind = meta.tower.values.kind === "international" ? "international" : "regional";
    const tower = towerBoxes(TOWER_HEIGHTS[kind]);
    props(s, lod ? tower.filter((b) => b.lod === "shell") : tower, fu.tower.x, fu.tower.z, 0, fu.scale);
  }
  return s;
}
export function airportPreview(values: ParamValues | undefined, type: string): MeshBuilder { return airportSketch(values, type, false).build("airport"); }
export function airportPreviewLod(values: ParamValues | undefined, type: string): MeshBuilder { return airportSketch(values, type, true).build("airport"); }

// --- dams ---

export const DAM_PARAMS: ParamSpec[] = [
  { name: "valley", title: "Valley", default: "narrow", preview: true, values: [{ value: "narrow", title: "60 studs" }, { value: "wide", title: "120 studs" }] },
];
const CREST = 12, FREEBOARD = 1.5, HALF_WIDTH = 3.5;

function damSketch(values: ParamValues | undefined, type: string, lod: boolean): Sketch {
  const length = resolveParams(DAM_PARAMS, values).valley === "wide" ? 120 : 60;
  const meta = dam.TYPE_META[type] ?? dam.TYPE_META.concrete!;
  const s = new Sketch();
  const surface = meta.surface as SurfaceId;
  const matOf = (b: dam.DamBox): string => s.mat(b.material, b.color, b.material === "platform" || b.material === "edge" ? surface : undefined);
  const left = -length / 2, right = length / 2;
  const lockW = meta.lock ? meta.lock.width + 2 * meta.lock.wall : 0;
  const wallRight = right - lockW;
  const top = meta.body === "weir" ? CREST : CREST + FREEBOARD;
  const concrete = s.mat("platform", meta.arcade ? dam.COLORS.stone : dam.COLORS.concrete, surface);
  if (meta.body === "gravity") {
    // the wall: vertical upstream (+Z), battered downstream, swept along the crest
    const batter = Math.min(HALF_WIDTH * 1.1, top * 0.32);
    s.sweep(concrete, [[left, 0, 0], [wallRight, 0, 0]], [[HALF_WIDTH, 0], [HALF_WIDTH, top], [-HALF_WIDTH + batter, top], [-HALF_WIDTH, 0]], true);
    if (!lod) for (const b of dam.gravityParts({ left, right: wallRight, halfWidth: HALF_WIDTH, base: 0, top, height: top, batter }, false)) s.box(matOf(b), b);
  } else {
    // a weir: concrete wings at both banks, the overflow sill between them
    const wing = Math.min(12, length / 5), wingTop = CREST + FREEBOARD;
    for (const [a, b] of [[left, left + wing], [wallRight - wing, wallRight]] as const) s.box(concrete, { cx: (a + b) / 2, cy: wingTop / 2, cz: 0, sx: b - a, sy: wingTop, sz: HALF_WIDTH * 2 });
    s.box(concrete, { cx: (left + wallRight) / 2, cy: CREST / 2, cz: 0, sx: wallRight - left - 2 * wing, sy: CREST, sz: HALF_WIDTH * 2 });
    if (meta.arcade) {
      const arcade = dam.arcadeParts({ left, right: wallRight, halfWidth: HALF_WIDTH, base: 0, wingTop, simplified: lod });
      for (const b of arcade?.boxes ?? []) s.box(matOf(b), b);
      const tile = s.mat("roof", [dam.TILE_COLOR >> 16, (dam.TILE_COLOR >> 8) & 255, dam.TILE_COLOR & 255]);
      for (const r of arcade?.roofs ?? []) s.pyramid(tile, r.x, r.y, r.z, r.half, r.height);
    }
  }
  if (meta.lock) {
    const lock = { left: wallRight, right, centre: (wallRight + right) / 2, upstream: meta.lock.length / 2, downstream: -meta.lock.length / 2 };
    const parts = dam.lockParts(lock, meta.lock, CREST - 4, CREST + FREEBOARD, 0, lod);
    for (const b of parts.boxes) s.box(matOf(b), b);
    for (const leaf of parts.leaves) for (const b of leaf.boxes) s.box(matOf(b), { ...b, cx: b.cx + leaf.x, cy: b.cy + leaf.y, cz: b.cz + leaf.z });
  }
  return s;
}
export function damPreview(values: ParamValues | undefined, type: string): MeshBuilder { return damSketch(values, type, false).build("dam"); }
export function damPreviewLod(values: ParamValues | undefined, type: string): MeshBuilder { return damSketch(values, type, true).build("dam"); }

// --- tunnel portals ---

// what the tunnel carries: the game widens the bore for it
export const PORTAL_PARAMS: ParamSpec[] = [
  { name: "bore", title: "Carries", default: "single", values: [{ value: "single", title: "One track" }, { value: "double", title: "Two tracks" }, { value: "road", title: "Wide road" }] },
];
const BORES: Record<string, number> = { single: 3.5, double: 7.5, road: 9 };
const PORTAL_COLORS: Record<tunnelPortal.PortalMaterial, Rgb> = {
  floor: [75, 70, 66], portal: [112, 107, 98], trim: [142, 136, 126], shadow: [24, 24, 26], lining: [96, 92, 86], rib: [80, 76, 70],
};

function portalSketch(values: ParamValues | undefined, style: string, lod: boolean): Sketch {
  const half = BORES[resolveParams(PORTAL_PARAMS, values).bore!]!;
  const s = new Sketch();
  const boxes = tunnelPortal.buildPortal(style, half, { centerY: 4.85, verticalRadius: 6.85, floorDrop: 2, clearHeight: 11.7, bedY: 0.46, bedThickness: 0.42, segments: lod ? 8 : 18, wingReach: 5 });
  // the portal stands on the rail at y = floorDrop above the preview's ground
  for (const b of boxes) {
    if (lod && (b.material === "shadow" || b.material === "floor")) continue;
    const surface = b.material === "portal" || b.material === "trim" ? "tunnel-portal" : undefined;
    s.box(s.mat(b.material === "shadow" ? "shadow" : "stone", PORTAL_COLORS[b.material], surface), { cx: b.ox, cy: b.oy + 2, cz: b.oz, sx: b.sx, sy: b.sy, sz: b.sz, rotZ: b.roll });
  }
  return s;
}
export function tunnelPortalPreview(values: ParamValues | undefined, style: string): MeshBuilder { return portalSketch(values, style, false).build("portal"); }
export function tunnelPortalPreviewLod(values: ParamValues | undefined, style: string): MeshBuilder { return portalSketch(values, style, true).build("portal"); }
