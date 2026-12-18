// The city wall types (docs/models/city-walls.md): what a wall a player draws is built
// as. The game owns the wall's path (line and arc segments over its point registry),
// where it stops (free ends, junctions, sharp corners, gates where a road or railway
// crosses it) and where its towers stand - it asks `towerRules` for the spacing and
// whether ends and junctions stand towers. This module draws the three pieces it then
// hands in: a curtain stretch between two fixed points (`buildCurtain`, over stations
// the game samples along the path and the ground under them), a tower at a site
// (`buildTower`) and a gate over an opening of a given width and clearance
// (`buildGate`). Every piece has a far level (`detail: "low"`).
//
// Frame: world space, studs, Y up. A box is turned by Euler(0, yaw, 0), so with
// yaw = atan2(dx, dz) of a heading its size.z runs along the heading and size.x
// across it - the bridge set's frame, which the game's box renderer shares. A wall
// spans [u0, u1] along (tz, -tx) of its path's tangent (tx, tz): the same "across".
// A prism's vertex k lies at angle yaw + 2 PI k / sides, at (sin, cos) of it from
// the centre - three.js's CylinderGeometry turned by Euler(0, yaw, 0).
//
// Pure data and functions, no imports: bundled into export/sets/cityWall.js.

export interface Vec3 { x: number; y: number; z: number }
/** A colour, 0-255 per channel (sRGB). */
export type Rgb = [number, number, number];
/** What a box is made of: the game picks its shading by it (the colour and surface are the box's own). */
export type WallMaterial = "masonry" | "timber" | "plaster" | "roof" | "metal" | "dark";
/** The near drawing, or the far level every piece supplies. */
export type WallDetail = "high" | "low";
/** `part`: "curtain" | "tower" | "gate" (the game may tag LOD / selection by it). */
export type WallPart = "curtain" | "tower" | "gate";
export type WallBox = { material: WallMaterial; color: Rgb; surface?: string; part: WallPart } & (
  | { shape: "box"; center: Vec3; size: Vec3; yaw: number; topScale?: number }
  | { shape: "span"; a: Vec3; b: Vec3; w: number; h: number }
  | { shape: "wall"; points: Vec3[]; u0: number; u1: number; bottoms: number[]; tops: number[] }
  | { shape: "prism"; center: Vec3; radius: number; topRadius: number; height: number; sides: number; yaw: number });

export interface WallTypeData {
  /** Curtain top above the ground it stands on (crenellations included). */
  height: number;
  /** Curtain thickness across the wall: the footprint the game blocks. */
  thickness: number;
  /** Whether the type stands towers at all. */
  towers: boolean;
  /** Half a tower's footprint (it is square or round, this is its half-size / radius): the game trims the
   *  curtain by it at a tower and blocks the square. 0 for a type without towers. */
  towerHalf: number;
  /** How far the gate structure reaches past each side of the opening along the wall (its piers /
   *  gatehouse walls): the game trims the curtain by openingHalf + gateExtra. */
  gateExtra: number;
  /** The widest opening (along the wall) the type can gate; a wider crossing is refused. */
  gateMaxWidth: number;
  /** The steepest grade (rise over run along the wall) the curtain may follow. */
  maxSlope: number;
  /** A bend sharper than this (degrees of heading change) stands a corner tower. */
  cornerAngle: number;
}

export const TYPE_META: Record<string, WallTypeData> = {
  stone_medieval: { height: 10, thickness: 3, towers: true, towerHalf: 3.5, gateExtra: 4.5, gateMaxWidth: 40, maxSlope: 0.45, cornerAngle: 35 },
  brick_town: { height: 8, thickness: 2.4, towers: true, towerHalf: 3, gateExtra: 4, gateMaxWidth: 36, maxSlope: 0.4, cornerAngle: 35 },
  palisade: { height: 6, thickness: 1.2, towers: true, towerHalf: 2.5, gateExtra: 1.6, gateMaxWidth: 24, maxSlope: 0.6, cornerAngle: 45 },
  garden_wall: { height: 2.4, thickness: 0.8, towers: false, towerHalf: 0, gateExtra: 1.6, gateMaxWidth: 20, maxSlope: 0.5, cornerAngle: 45 },
};
const DEFAULT_TYPE = "stone_medieval";
const knownType = (type: string): string => (TYPE_META[type] ? type : DEFAULT_TYPE);

// --- parameters -----------------------------------------------------------------
//
// Like a bridge's: each type lists its own (`TYPE_PARAMS`), the game shows them with
// their titles (exported text, `set.cityWall.<type>.param.<name>[.<value>]`), stores
// the chosen values per wall segment and passes them back here. A value missing or
// unknown builds as the parameter's default.

/** One value of a wall parameter: its stable key and its English title. */
export interface WallParamValue { value: string; title: string }
export interface WallParamCondition { name: string; values: string[] }
export interface WallParam { name: string; title: string; values: WallParamValue[]; default: string; when?: WallParamCondition }
export type WallParams = Readonly<Record<string, string>>;

const PARAM_TEXT: Record<string, { title: string; values: Record<string, string> }> = {
  stone: { title: "Stone", values: { sandstone: "Sandstone", limestone: "Limestone", granite: "Granite" } },
  brick: { title: "Brick", values: { red: "Red brick", yellow: "Yellow brick" } },
  timber: { title: "Timber", values: { natural: "Natural", dark: "Dark" } },
  finish: { title: "Finish", values: { stone: "Stone", plaster: "Plaster" } },
  towerShape: { title: "Tower shape", values: { square: "Square", round: "Round" } },
  towerSpacing: { title: "Tower spacing", values: { dense: "Close together", normal: "Normal", sparse: "Far apart", none: "None" } },
  endTowers: { title: "Towers at the ends", values: { yes: "Yes", no: "No" } },
};
// each type's parameters in display order: [name, its values in order, the default]
const TYPE_CHOICES: Record<string, Array<[string, string[], string]>> = {
  stone_medieval: [["stone", ["sandstone", "limestone", "granite"], "sandstone"], ["towerShape", ["square", "round"], "square"],
    ["towerSpacing", ["dense", "normal", "sparse", "none"], "normal"], ["endTowers", ["yes", "no"], "yes"]],
  brick_town: [["brick", ["red", "yellow"], "red"], ["towerSpacing", ["dense", "normal", "sparse", "none"], "normal"], ["endTowers", ["yes", "no"], "yes"]],
  palisade: [["timber", ["natural", "dark"], "natural"], ["towerSpacing", ["dense", "normal", "sparse", "none"], "normal"], ["endTowers", ["yes", "no"], "yes"]],
  garden_wall: [["finish", ["stone", "plaster"], "stone"]],
};

/** Per type, in display order. A type without towers offers no tower parameters. */
export const TYPE_PARAMS: Readonly<Record<string, readonly WallParam[]>> = Object.fromEntries(
  Object.keys(TYPE_META).map((type) => [type, TYPE_CHOICES[type]!.map(([name, keys, def]): WallParam => ({
    name, title: PARAM_TEXT[name]!.title, default: def, values: keys.map((value) => ({ value, title: PARAM_TEXT[name]!.values[value]! })),
  }))]),
);

/** The value each parameter of a type builds with: the chosen one, else the default. */
function resolveValues(type: string, params?: WallParams): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of TYPE_PARAMS[type] ?? []) {
    const chosen = params?.[p.name];
    out[p.name] = chosen !== undefined && p.values.some((v) => v.value === chosen) ? chosen : p.default;
  }
  return out;
}

// --- tower rules -------------------------------------------------------------------

/** Where the game stands towers, from a type and its chosen parameters. */
export interface TowerRules {
  /** The largest gap between consecutive towers along a run, or null for no interval towers. */
  spacing: number | null;
  /** Whether a free end stands a tower. */
  endTowers: boolean;
  /** Whether a junction (3+ walls meet) and a sharp corner stand a tower. */
  junctionTowers: boolean;
}
// the largest gap between towers per spacing value, by type (studs)
const SPACINGS: Record<string, Record<string, number>> = {
  stone_medieval: { dense: 30, normal: 45, sparse: 70 },
  brick_town: { dense: 30, normal: 45, sparse: 70 },
  palisade: { dense: 20, normal: 32, sparse: 48 },
};

export function towerRules(type: string, params?: WallParams): TowerRules {
  const known = knownType(type);
  if (!TYPE_META[known]!.towers) return { spacing: null, endTowers: false, junctionTowers: false };
  const v = resolveValues(known, params);
  const spacing: number | null = SPACINGS[known]?.[v.towerSpacing ?? ""] ?? null;
  const endTowers = v.endTowers !== "no";
  return { spacing, endTowers, junctionTowers: !(spacing === null && !endTowers) };
}

// --- style ----------------------------------------------------------------------------
//
// The colours and surfaces one build draws with, resolved from the type's parameters.
interface Style {
  type: string;
  meta: WallTypeData;
  material: WallMaterial;
  wall: Rgb;
  surface?: string;
  /** A lighter or contrasting dressing: copings, string courses, arch rings, niches. */
  trim: Rgb;
  trimMaterial: WallMaterial;
  trimSurface?: string;
  /** The base course (a darker brick, a garden wall's plinth). */
  plinth: Rgb;
  plinthMaterial: WallMaterial;
  plinthSurface?: string;
  roof: Rgb;
  round: boolean;
}
const DARK: Rgb = [38, 36, 34];
function tone(c: Rgb, k: number): Rgb {
  return c.map((v) => Math.round(k >= 1 ? v + (255 - v) * (k - 1) : v * k)) as Rgb;
}
interface Swatch { wall: Rgb; surface?: string; roof: Rgb }
const STONES: Record<string, Swatch> = {
  sandstone: { wall: [196, 170, 128], surface: "bridge-sandstone", roof: [158, 76, 54] },
  limestone: { wall: [212, 204, 184], surface: "bridge-limestone", roof: [84, 88, 100] },
  granite: { wall: [150, 150, 148], surface: "bridge-granite", roof: [64, 66, 74] },
};
const BRICKS: Record<string, Swatch> = {
  red: { wall: [150, 80, 64], surface: "bridge-brick", roof: [72, 76, 86] },
  yellow: { wall: [196, 166, 112], surface: "bridge-brick-yellow", roof: [152, 72, 50] },
};
const TIMBERS: Record<string, Swatch> = {
  natural: { wall: [145, 108, 70], surface: "bridge-timber", roof: [112, 92, 72] },
  dark: { wall: [92, 72, 56], surface: "bridge-timber", roof: [70, 58, 48] },
};
const PLASTER: Rgb = [228, 218, 196];
const COPING: Rgb = [190, 184, 170];

function styleOf(type: string, params?: WallParams): Style {
  const known = knownType(type);
  const meta = TYPE_META[known]!;
  const v = resolveValues(known, params);
  const base = { type: known, meta, round: false };
  if (known === "brick_town") {
    const s = BRICKS[v.brick!]!;
    // brick gothic: whitewashed niches and a limestone string course
    return { ...base, material: "masonry", wall: s.wall, surface: s.surface, trim: [222, 214, 196], trimMaterial: "plaster",
      plinth: tone(s.wall, 0.72), plinthMaterial: "masonry", plinthSurface: s.surface, roof: s.roof };
  }
  if (known === "palisade") {
    const s = TIMBERS[v.timber!]!;
    return { ...base, material: "timber", wall: s.wall, surface: s.surface, trim: tone(s.wall, 0.8), trimMaterial: "timber", trimSurface: s.surface,
      plinth: tone(s.wall, 0.85), plinthMaterial: "timber", plinthSurface: s.surface, roof: s.roof };
  }
  if (known === "garden_wall") {
    if (v.finish === "plaster") {
      return { ...base, material: "plaster", wall: PLASTER, trim: COPING, trimMaterial: "masonry", trimSurface: "bridge-limestone",
        plinth: [150, 146, 138], plinthMaterial: "masonry", plinthSurface: "house-plinth", roof: COPING };
    }
    return { ...base, material: "masonry", wall: [160, 148, 128], surface: "bridge-fieldstone", trim: COPING, trimMaterial: "masonry", trimSurface: "bridge-limestone",
      plinth: [160, 148, 128], plinthMaterial: "masonry", plinthSurface: "bridge-fieldstone", roof: COPING };
  }
  const s = STONES[v.stone!]!;
  return { ...base, material: "masonry", wall: s.wall, surface: s.surface, trim: tone(s.wall, 1.18), trimMaterial: "masonry", trimSurface: s.surface,
    plinth: tone(s.wall, 0.86), plinthMaterial: "masonry", plinthSurface: s.surface, roof: s.roof, round: v.towerShape === "round" };
}

// --- the drawing kit --------------------------------------------------------------------

/** A point `a` along and `u` across a heading `yaw` from (x, z), at height y. */
function framePoint(x: number, z: number, yaw: number, a: number, u: number, y: number): Vec3 {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return { x: x + a * s + u * c, y, z: z + a * c - u * s };
}
interface Pen {
  out: WallBox[];
  part: WallPart;
}
type Look = { material: WallMaterial; color: Rgb; surface?: string };
const look = (material: WallMaterial, color: Rgb, surface?: string): Look => (surface ? { material, color, surface } : { material, color });
const wallLook = (st: Style, k = 1): Look => look(st.material, k === 1 ? st.wall : tone(st.wall, k), st.surface);
const trimLook = (st: Style): Look => look(st.trimMaterial, st.trim, st.trimSurface);
const plinthLook = (st: Style): Look => look(st.plinthMaterial, st.plinth, st.plinthSurface);
const roofLook = (st: Style): Look => look("roof", st.roof);
const darkLook: Look = { material: "dark", color: DARK };

/** A box `along` long, `across` wide, from y0 to y1, centred at (x, z) turned `yaw`. */
function pushBox(p: Pen, l: Look, x: number, z: number, yaw: number, along: number, across: number, y0: number, y1: number, topScale?: number): void {
  if (y1 - y0 < 1e-6 || along < 1e-6 || across < 1e-6) return;
  p.out.push({ ...l, part: p.part, shape: "box", center: { x, y: (y0 + y1) / 2, z }, size: { x: across, y: y1 - y0, z: along }, yaw, ...(topScale !== undefined ? { topScale } : {}) });
}
/** The same in a site's frame: centred `a` along and `u` across from the site. */
function siteBox(p: Pen, l: Look, site: { x: number; z: number; yaw: number }, a: number, u: number, along: number, across: number, y0: number, y1: number, topScale?: number): void {
  const c = framePoint(site.x, site.z, site.yaw, a, u, 0);
  pushBox(p, l, c.x, c.z, site.yaw, along, across, y0, y1, topScale);
}
function pushPrism(p: Pen, l: Look, x: number, z: number, y: number, radius: number, topRadius: number, height: number, sides: number, yaw: number): void {
  if (height < 1e-6) return;
  p.out.push({ ...l, part: p.part, shape: "prism", center: { x, y, z }, radius, topRadius, height, sides, yaw });
}
function pushSpan(p: Pen, l: Look, a: Vec3, b: Vec3, w: number, h: number): void {
  p.out.push({ ...l, part: p.part, shape: "span", a, b, w, h });
}
function pushWall(p: Pen, l: Look, points: Vec3[], u0: number, u1: number, bottoms: number[], tops: number[]): void {
  if (points.length < 2) return;
  p.out.push({ ...l, part: p.part, shape: "wall", points, u0, u1, bottoms, tops });
}

/** A small deterministic hash of a position (no randomness: the same input draws the same). */
function jitter(x: number, z: number, k: number): number {
  let h = (Math.round(x * 16) * 73856093) ^ (Math.round(z * 16) * 19349663) ^ (k * 83492791);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  h ^= h >>> 15;
  return ((h >>> 0) % 10000) / 10000;
}

/** The indices of `points` that keep every other within `tolerance` of the chords (Ramer-Douglas-Peucker). */
function simplifyIndices(points: number[][], tolerance: number): number[] {
  if (points.length <= 2) return points.map((_, i) => i);
  const keep = new Set([0, points.length - 1]);
  const stack: Array<[number, number]> = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const pa = points[a]!, pb = points[b]!;
    const delta = pb.map((v, k) => v - pa[k]!);
    const lenSq = delta.reduce((sum, v) => sum + v * v, 0);
    let best = tolerance * tolerance, index = -1;
    for (let i = a + 1; i < b; i++) {
      const pi = points[i]!;
      const t = lenSq ? Math.max(0, Math.min(1, delta.reduce((sum, v, k) => sum + v * (pi[k]! - pa[k]!), 0) / lenSq)) : 0;
      const d = pi.reduce((sum, v, k) => sum + (v - pa[k]! - t * delta[k]!) ** 2, 0);
      if (d > best) { best = d; index = i; }
    }
    if (index >= 0) { keep.add(index); stack.push([a, index], [index, b]); }
  }
  return [...keep].sort((x, y) => x - y);
}

// --- curtains --------------------------------------------------------------------------

/** One station along a curtain stretch: centreline XZ, the ground height there, and the lowest ground
 *  across the wall's thickness (the foundation reaches down to it). */
export interface WallStation { x: number; z: number; ground: number; low: number }

interface Run { st: WallStation[]; d: number[]; length: number }
function runOf(stations: WallStation[]): Run | null {
  const st: WallStation[] = [];
  for (const s of stations) {
    const prev = st[st.length - 1];
    if (!prev || Math.hypot(s.x - prev.x, s.z - prev.z) > 0.01) st.push(s);
  }
  if (st.length < 2) return null;
  const d = [0];
  for (let i = 1; i < st.length; i++) d.push(d[i - 1]! + Math.hypot(st[i]!.x - st[i - 1]!.x, st[i]!.z - st[i - 1]!.z));
  return { st, d, length: d[d.length - 1]! };
}
interface RunPoint { x: number; z: number; ground: number; low: number; yaw: number }
/** The run at `s` studs from its start: position, ground and the heading of the segment it lies on. */
function runAt(r: Run, s: number): RunPoint {
  let i = 0;
  while (i < r.d.length - 2 && r.d[i + 1]! < s) i++;
  const a = r.st[i]!, b = r.st[i + 1]!, len = r.d[i + 1]! - r.d[i]!;
  const t = len > 0 ? Math.max(0, Math.min(1, (s - r.d[i]!) / len)) : 0;
  return {
    x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, ground: a.ground + (b.ground - a.ground) * t,
    low: a.low + (b.low - a.low) * t, yaw: Math.atan2(b.x - a.x, b.z - a.z),
  };
}
/** The stations a slab keeps: those that bend its plan, its ground or its foundation. */
function slabStations(r: Run, tolerance: number): number[] {
  return simplifyIndices(r.st.map((s) => [s.x, s.z, s.ground, s.low]), tolerance);
}
/** A slab along the run through the kept stations, `u0`..`u1` across, from low - sink up to ground + top. */
function runSlab(p: Pen, l: Look, r: Run, idx: number[], u0: number, u1: number, bottom: (s: WallStation) => number, top: (s: WallStation) => number): void {
  const st = idx.map((i) => r.st[i]!);
  pushWall(p, l, st.map((s) => ({ x: s.x, y: s.ground, z: s.z })), u0, u1, st.map(bottom), st.map(top));
}
/** Where along a run of `length` items `pitch` apart stand, centred so both ends finish alike. */
function pitchPositions(length: number, pitch: number, margin: number): number[] {
  const usable = length - 2 * margin;
  if (usable < 0) return [];
  const n = Math.floor(usable / pitch) + 1;
  const start = (length - (n - 1) * pitch) / 2;
  return Array.from({ length: n }, (_, i) => start + i * pitch);
}

// The parts of each type's curtain section (studs over the ground it stands on).
const STONE_WALK = 7.7; // the wall-walk between the parapets
const STONE_PARAPET = 0.7; // each parapet's thickness
const STONE_SILL = 8.7; // the crenels' sills: the parapets' top
const STONE_MERLON = 1.4, STONE_PITCH = 2.6;
const BRICK_SILL = 6.8, BRICK_PARAPET = 0.6, BRICK_PITCH = 3.2, BRICK_NICHE_PITCH = 6;
const LOG = 1.2, LOG_TIP = 1.1, LOG_SEAM = 0.08;
const GARDEN_BODY = 1.9, GARDEN_COPING = 2.1, GARDEN_PIER = 1.2, GARDEN_PIER_PITCH = 5;
const SINK = 0.6; // how far a foundation reaches below the lowest ground

/**
 * The curtain between two fixed points (towers, gates, free ends): the game has already trimmed the
 * stretch by the tower / gate extents and samples it about every 2 studs (an arc denser). The curtain
 * follows the ground; crenellations / logs / coping along its top. `caps.start` / `caps.end`: whether
 * that end is a free end with no tower (the module closes it, e.g. a finished end face / a last pier).
 */
export function buildCurtain(type: string, params: WallParams | undefined, stations: WallStation[],
  caps: { start: boolean; end: boolean }, detail: WallDetail): WallBox[] {
  const out: WallBox[] = [];
  const r = runOf(stations);
  if (!r) return out;
  const st = styleOf(type, params);
  const p: Pen = { out, part: "curtain" };
  const T = st.meta.thickness, H = st.meta.height;
  if (detail === "low") {
    // one plain slab, its top through the middle of the crenellations, thinned hard
    const top = st.type === "stone_medieval" ? STONE_SILL + 0.6 : st.type === "brick_town" ? BRICK_SILL + 0.5 : st.type === "palisade" ? H - LOG_TIP / 2 : GARDEN_COPING;
    runSlab(p, wallLook(st), r, slabStations(r, 0.35), -T / 2, T / 2, (s) => s.low - SINK, (s) => s.ground + top);
    return out;
  }
  const idx = slabStations(r, 0.04);
  if (st.type === "stone_medieval") stoneCurtain(p, st, r, idx, caps);
  else if (st.type === "brick_town") brickCurtain(p, st, r, idx, caps);
  else if (st.type === "palisade") palisadeCurtain(p, st, r, caps);
  else gardenCurtain(p, st, r, idx, caps);
  return out;
}

/** A free end's pier: `along` long, `across` wide, standing at the run's start or end. */
function endPier(p: Pen, l: Look, r: Run, atEnd: boolean, along: number, across: number, top: number): void {
  const s = atEnd ? r.length - along / 2 : along / 2;
  const q = runAt(r, Math.max(0, Math.min(r.length, s)));
  const edge = runAt(r, atEnd ? r.length : 0);
  pushBox(p, l, q.x, q.z, q.yaw, Math.min(along, r.length), across, Math.min(q.low, edge.low) - SINK, Math.max(q.ground, edge.ground) + top);
}

function stoneCurtain(p: Pen, st: Style, r: Run, idx: number[], caps: { start: boolean; end: boolean }): void {
  const T = st.meta.thickness, H = st.meta.height;
  // the body up to the wall-walk, and the two parapets either side of it
  runSlab(p, wallLook(st), r, idx, -T / 2, T / 2, (s) => s.low - SINK, (s) => s.ground + STONE_WALK);
  for (const side of [-1, 1]) {
    const u0 = side < 0 ? -T / 2 : T / 2 - STONE_PARAPET, u1 = u0 + STONE_PARAPET;
    runSlab(p, wallLook(st), r, idx, u0, u1, (s) => s.ground + STONE_WALK - 0.3, (s) => s.ground + STONE_SILL);
  }
  // merlons on both parapets, sunk into them so a slope never opens a gap
  for (const s of pitchPositions(r.length, STONE_PITCH, 1)) {
    const q = runAt(r, s);
    for (const side of [-1, 1]) {
      const c = framePoint(q.x, q.z, q.yaw, 0, side * (T / 2 - STONE_PARAPET / 2), 0);
      pushBox(p, wallLook(st), c.x, c.z, q.yaw, STONE_MERLON, STONE_PARAPET, q.ground + STONE_SILL - 0.4, q.ground + H);
    }
  }
  if (caps.start) endPier(p, wallLook(st, 0.92), r, false, 1.6, T + 0.6, STONE_SILL + 0.5);
  if (caps.end) endPier(p, wallLook(st, 0.92), r, true, 1.6, T + 0.6, STONE_SILL + 0.5);
}

function brickCurtain(p: Pen, st: Style, r: Run, idx: number[], caps: { start: boolean; end: boolean }): void {
  const T = st.meta.thickness, H = st.meta.height;
  // a darker brick plinth, the body up to the crenels' sills, a white string course under the parapet
  runSlab(p, plinthLook(st), r, idx, -T / 2 - 0.2, T / 2 + 0.2, (s) => s.low - SINK, (s) => s.ground + 1.2);
  runSlab(p, wallLook(st), r, idx, -T / 2, T / 2, (s) => s.low - SINK, (s) => s.ground + BRICK_SILL);
  runSlab(p, trimLook(st), r, idx, -T / 2 - 0.12, T / 2 + 0.12, (s) => s.ground + BRICK_SILL - 1.75, (s) => s.ground + BRICK_SILL - 1.45);
  for (const s of pitchPositions(r.length, BRICK_PITCH, 1)) {
    const q = runAt(r, s);
    for (const side of [-1, 1]) {
      const c = framePoint(q.x, q.z, q.yaw, 0, side * (T / 2 - BRICK_PARAPET / 2), 0);
      pushBox(p, wallLook(st), c.x, c.z, q.yaw, 1.5, BRICK_PARAPET, q.ground + BRICK_SILL - 0.4, q.ground + H);
    }
  }
  // the blind arcade: a whitewashed pointed niche every few studs on both faces
  for (const s of pitchPositions(r.length, BRICK_NICHE_PITCH, 2)) {
    const q = runAt(r, s);
    for (const side of [-1, 1]) {
      const c = framePoint(q.x, q.z, q.yaw, 0, side * (T / 2 + 0.03), 0);
      pushBox(p, trimLook(st), c.x, c.z, q.yaw, 2.2, 0.1, q.ground + 1.7, q.ground + BRICK_SILL - 2.15, 0.55);
    }
  }
  if (caps.start) endPier(p, wallLook(st, 0.9), r, false, 1.4, T + 0.5, BRICK_SILL + 0.4);
  if (caps.end) endPier(p, wallLook(st, 0.9), r, true, 1.4, T + 0.5, BRICK_SILL + 0.4);
}

/** One sharpened log: a squared trunk and a four-sided point; `k` (0..1) picks one of three tones. */
function pushLog(p: Pen, st: Style, x: number, z: number, yaw: number, along: number, across: number, bottom: number, top: number, k: number): void {
  const l = wallLook(st, [0.88, 1, 1.1][Math.min(2, Math.floor(k * 3))]!);
  pushBox(p, l, x, z, yaw, along, across, bottom, top - LOG_TIP);
  pushPrism(p, l, x, z, top - LOG_TIP, (Math.min(along, across) / 2) * Math.SQRT2, 0, LOG_TIP, 4, yaw + Math.PI / 4);
}

function palisadeCurtain(p: Pen, st: Style, r: Run, caps: { start: boolean; end: boolean }): void {
  const T = st.meta.thickness, H = st.meta.height;
  // logs side by side, each a little taller or shorter and stepped in or out, a thin seam
  // between neighbours (no two logs share a face)
  const n = Math.max(1, Math.round(r.length / LOG));
  const pitch = r.length / n;
  const along = Math.max(0.2, Math.min(T, pitch) - LOG_SEAM);
  for (let i = 0; i < n; i++) {
    const q = runAt(r, (i + 0.5) * pitch);
    const j = jitter(q.x, q.z, i);
    const c = framePoint(q.x, q.z, q.yaw, 0, (i % 2 ? 0.06 : -0.06), 0);
    pushLog(p, st, c.x, c.z, q.yaw, along, T, q.low - SINK, q.ground + H - 0.35 + 0.35 * j, j);
  }
  // a free end closes on a thicker post
  for (const atEnd of [false, true]) {
    if (!(atEnd ? caps.end : caps.start)) continue;
    const q = runAt(r, atEnd ? Math.max(0, r.length - 0.6) : Math.min(r.length, 0.6));
    pushLog(p, st, q.x, q.z, q.yaw, T + 0.4, T + 0.4, q.low - SINK - 0.15, q.ground + H + 0.5, 0.5);
  }
}

function gardenCurtain(p: Pen, st: Style, r: Run, idx: number[], caps: { start: boolean; end: boolean }): void {
  const T = st.meta.thickness, H = st.meta.height;
  if (st.material === "plaster") runSlab(p, plinthLook(st), r, idx, -T / 2 - 0.08, T / 2 + 0.08, (s) => s.low - 0.4, (s) => s.ground + 0.45);
  runSlab(p, wallLook(st), r, idx, -T / 2, T / 2, (s) => s.low - 0.4, (s) => s.ground + GARDEN_BODY);
  runSlab(p, trimLook(st), r, idx, -T / 2 - 0.15, T / 2 + 0.15, (s) => s.ground + GARDEN_BODY - 0.05, (s) => s.ground + GARDEN_COPING);
  // piers every few studs, the free ends on a pier of their own
  const n = Math.max(1, Math.round(r.length / GARDEN_PIER_PITCH));
  const at: number[] = [];
  for (let i = 1; i < n; i++) at.push((r.length * i) / n);
  if (caps.start) at.unshift(GARDEN_PIER / 2);
  if (caps.end) at.push(r.length - GARDEN_PIER / 2);
  for (const s of at) {
    if (s < 0 || s > r.length) continue;
    const q = runAt(r, s);
    pushBox(p, wallLook(st), q.x, q.z, q.yaw, GARDEN_PIER, GARDEN_PIER, q.low - 0.4, q.ground + H - 0.2);
    pushBox(p, trimLook(st), q.x, q.z, q.yaw, GARDEN_PIER + 0.25, GARDEN_PIER + 0.25, q.ground + H - 0.22, q.ground + H);
  }
}

// --- towers ----------------------------------------------------------------------------

/** One tower's site: centre XZ, ground at the centre, lowest ground under the footprint, and the wall's
 *  heading there (yaw = atan2(dx, dz) of the wall direction). */
export interface WallSite { x: number; z: number; ground: number; low: number; yaw: number }
export type TowerRole = "end" | "junction" | "corner" | "interval";

const TOWER_HEIGHT: Record<string, number> = { stone_medieval: 15, brick_town: 13, palisade: 6.5 };
/** A junction or corner tower stands a little taller: it holds two runs. */
const towerLift = (role: TowerRole): number => (role === "junction" || role === "corner" ? 1.5 : 0);

export function buildTower(type: string, params: WallParams | undefined, site: WallSite, role: TowerRole,
  detail: WallDetail): WallBox[] {
  const out: WallBox[] = [];
  const st = styleOf(type, params);
  if (!st.meta.towers) return out;
  const p: Pen = { out, part: "tower" };
  const top = site.ground + TOWER_HEIGHT[st.type]! + towerLift(role);
  if (st.type === "palisade") palisadeTower(p, st, site, top, detail);
  else if (st.type === "brick_town") brickTower(p, st, site, top, detail);
  else if (st.round) roundTower(p, st, site, top, detail);
  else squareTower(p, st, site, top, detail);
  return out;
}

function squareTower(p: Pen, st: Style, site: WallSite, top: number, detail: WallDetail): void {
  const half = st.meta.towerHalf, w = 2 * half, foot = site.low - SINK, g = site.ground;
  if (detail === "low") {
    siteBox(p, wallLook(st), site, 0, 0, w, w, foot, top + 1.2);
    return;
  }
  // a battered base, the shaft, a corbelled band carrying the crenellated parapet
  siteBox(p, wallLook(st, 0.92), site, 0, 0, w + 0.8, w + 0.8, foot, g + 1.6, w / (w + 0.8));
  siteBox(p, wallLook(st), site, 0, 0, w, w, foot, top);
  siteBox(p, trimLook(st), site, 0, 0, w + 0.6, w + 0.6, top - 0.5, top + 0.1);
  const o = half + 0.3, t = 0.6;
  for (const [a, u, al, ac] of [[o - t / 2, 0, t, 2 * o], [-(o - t / 2), 0, t, 2 * o], [0, o - t / 2, 2 * o - 2 * t, t], [0, -(o - t / 2), 2 * o - 2 * t, t]] as const) {
    siteBox(p, wallLook(st), site, a, u, al, ac, top - 0.1, top + 1.0);
  }
  // merlons at the corners and the middle of each side
  for (const a of [-1, 0, 1]) for (const u of [-1, 0, 1]) {
    if (a === 0 && u === 0) continue;
    siteBox(p, wallLook(st), site, a * (o - 0.5), u * (o - 0.5), a === 0 ? 1.4 : 1.0, u === 0 ? 1.4 : 1.0, top + 0.9, top + 2.2);
  }
  // arrow slits on every face, two levels
  for (const [a, u] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    for (const y of [g + 4.5, top - 3.2]) {
      siteBox(p, darkLook, site, a * (half + 0.03), u * (half + 0.03), a ? 0.12 : 0.35, a ? 0.35 : 0.12, y, y + 1.7);
    }
  }
}

function roundTower(p: Pen, st: Style, site: WallSite, top: number, detail: WallDetail): void {
  // the curtain stops towerHalf from the centre: the drum reaches its corners, so no wedge
  // of daylight opens between the curtain's square end and the round face
  const r = Math.hypot(st.meta.towerHalf, st.meta.thickness / 2) + 0.02, foot = site.low - SINK, g = site.ground;
  const roofH = r * 2.5;
  if (detail === "low") {
    pushPrism(p, wallLook(st), site.x, site.z, foot, r, r, top + 0.6 - foot, 8, site.yaw);
    pushPrism(p, roofLook(st), site.x, site.z, top + 0.6, r + 0.5, 0, roofH, 8, site.yaw);
    return;
  }
  const sides = 14;
  pushPrism(p, wallLook(st, 0.92), site.x, site.z, foot, r + 0.45, r, g + 1.8 - foot, sides, site.yaw);
  pushPrism(p, wallLook(st), site.x, site.z, foot, r, r, top - foot, sides, site.yaw);
  // a corbelled ring under the eaves, and a steep conical roof
  pushPrism(p, trimLook(st), site.x, site.z, top - 0.6, r + 0.15, r + 0.4, 0.7, sides, site.yaw);
  pushPrism(p, roofLook(st), site.x, site.z, top + 0.1, r + 0.7, 0, roofH, sides, site.yaw);
  pushPrism(p, look("metal", [70, 70, 74]), site.x, site.z, top + 0.1 + roofH - 0.3, 0.08, 0.04, 1.4, 4, site.yaw);
  // arrow slits round the shaft, staggered on two levels
  for (let k = 0; k < 8; k++) {
    const ang = site.yaw + Math.PI / 8 + (k * Math.PI) / 4;
    const y = k % 2 ? top - 3.4 : g + 4.5;
    const c = { x: site.x + Math.sin(ang) * (r - 0.02), z: site.z + Math.cos(ang) * (r - 0.02) };
    pushBox(p, darkLook, c.x, c.z, ang, 0.14, 0.35, y, y + 1.7);
  }
}

function brickTower(p: Pen, st: Style, site: WallSite, top: number, detail: WallDetail): void {
  const half = st.meta.towerHalf, w = 2 * half, foot = site.low - SINK, g = site.ground;
  const roofH = w * 1.7;
  if (detail === "low") {
    siteBox(p, wallLook(st), site, 0, 0, w, w, foot, top);
    siteBox(p, roofLook(st), site, 0, 0, w + 0.6, w + 0.6, top, top + roofH, 0);
    return;
  }
  siteBox(p, plinthLook(st), site, 0, 0, w + 0.5, w + 0.5, foot, g + 1.4);
  siteBox(p, wallLook(st), site, 0, 0, w, w, foot, top);
  siteBox(p, trimLook(st), site, 0, 0, w + 0.24, w + 0.24, top - 4.2, top - 3.9);
  siteBox(p, wallLook(st, 0.88), site, 0, 0, w + 0.5, w + 0.5, top - 0.4, top);
  // a tall pyramid roof with a finial
  siteBox(p, roofLook(st), site, 0, 0, w + 0.8, w + 0.8, top - 0.05, top + roofH, 0);
  pushPrism(p, look("metal", [70, 70, 74]), site.x, site.z, top + roofH - 0.4, 0.09, 0.05, 1.8, 4, site.yaw);
  // a whitewashed niche low on every face, a dark lancet window under the eaves
  for (const [a, u] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    siteBox(p, trimLook(st), site, a * (half + 0.03), u * (half + 0.03), a ? 0.1 : 2.4, a ? 2.4 : 0.1, g + 2.2, top - 5.2, 0.55);
    siteBox(p, darkLook, site, a * (half + 0.04), u * (half + 0.04), a ? 0.1 : 0.8, a ? 0.8 : 0.1, top - 3.3, top - 1.2, 0.5);
  }
}

function palisadeTower(p: Pen, st: Style, site: WallSite, top: number, detail: WallDetail): void {
  const half = st.meta.towerHalf, w = 2 * half, foot = site.low - SINK;
  const deck = top; // the fighting platform
  const roofBase = deck + 3.2, roofH = 2.8;
  if (detail === "low") {
    siteBox(p, wallLook(st, 0.85), site, 0, 0, w, w, foot, roofBase);
    siteBox(p, roofLook(st), site, 0, 0, w + 1.4, w + 1.4, roofBase, roofBase + roofH, 0);
    return;
  }
  // a planked body closing the palisade under the platform, corner posts standing proud of it
  siteBox(p, wallLook(st, 0.85), site, 0, 0, w, w, foot, deck);
  for (const a of [-1, 1]) for (const u of [-1, 1]) {
    siteBox(p, wallLook(st, 1.05), site, a * (half - 0.25), u * (half - 0.25), 0.7, 0.7, foot, roofBase);
  }
  // cross braces on the two faces along the wall
  for (const u of [-1, 1]) {
    const lo = framePoint(site.x, site.z, site.yaw, -(half - 0.7), u * (half - 0.15), site.ground + 0.8);
    const hi = framePoint(site.x, site.z, site.yaw, half - 0.7, u * (half - 0.15), deck - 0.6);
    pushSpan(p, wallLook(st, 0.95), lo, hi, 0.3, 0.4);
  }
  // the platform, its breastwork and the roof on the corner posts
  siteBox(p, wallLook(st, 0.95), site, 0, 0, w + 0.8, w + 0.8, deck - 0.2, deck + 0.25);
  const o = half + 0.3;
  for (const [a, u, al, ac] of [[o - 0.15, 0, 0.3, 2 * o], [-(o - 0.15), 0, 0.3, 2 * o], [0, o - 0.15, 2 * o - 0.6, 0.3], [0, -(o - 0.15), 2 * o - 0.6, 0.3]] as const) {
    siteBox(p, wallLook(st), site, a, u, al, ac, deck + 0.2, deck + 1.3);
  }
  siteBox(p, roofLook(st), site, 0, 0, w + 1.4, w + 1.4, roofBase, roofBase + roofH, 0);
}

// --- gates ---------------------------------------------------------------------------------

/**
 * A gate where a road or railway crosses the wall: `site.yaw` is the WALL's heading; the opening is
 * `width` studs wide measured along the wall (the game has widened it for a skewed crossing) and needs
 * `clearance` studs of headroom above `site.ground` (a road ~9, an electrified railway ~15). The gate is
 * drawn square to the wall; it includes its own piers / gatehouse / flanking towers within
 * width/2 + gateExtra either side of the centre. Nothing stands inside the opening below clearance.
 */
export function buildGate(type: string, params: WallParams | undefined, site: WallSite,
  opening: { width: number; clearance: number }, detail: WallDetail): WallBox[] {
  const out: WallBox[] = [];
  const st = styleOf(type, params);
  const p: Pen = { out, part: "gate" };
  const w = Math.max(0.5, opening.width), c = Math.max(1, opening.clearance);
  if (st.type === "palisade") palisadeGate(p, st, site, w, c, detail);
  else if (st.type === "garden_wall") gardenGate(p, st, site, w, detail);
  else masonryGate(p, st, site, w, c, detail);
  return out;
}

/** The arch over an opening `w` wide: its height over the springing at `a` along (0 at the jambs). */
function archRise(st: Style, w: number): { rise: number; at: (a: number) => number } {
  const half = w / 2;
  if (st.type === "brick_town") {
    // a pointed arch: two arcs meeting at the crown
    const rise = Math.min(half * 0.9, 2.2 + w * 0.2);
    return { rise, at: (a) => (Math.abs(a) >= half ? 0 : rise * Math.sqrt(1 - Math.abs(a) / half)) };
  }
  // a segmental arch through both jambs and its crown
  const rise = Math.min(half, 1.5 + w * 0.18);
  const R = (half * half + rise * rise) / (2 * rise);
  return { rise, at: (a) => (Math.abs(a) >= half ? 0 : Math.sqrt(Math.max(0, R * R - a * a)) - (R - rise)) };
}

function masonryGate(p: Pen, st: Style, site: WallSite, w: number, c: number, detail: WallDetail): void {
  const E = st.meta.gateExtra, T = st.meta.thickness, H = st.meta.height;
  const brick = st.type === "brick_town";
  const D = T + (brick ? 2 : 3); // the gatehouse's depth across the wall
  const g = site.ground, foot = site.low - SINK, half = w / 2, outer = half + E;
  const spring = g + c + 0.05;
  const arch = archRise(st, w);
  const top = Math.max(spring + arch.rise + (brick ? 4 : 2.6), g + H + (brick ? 5 : 3));
  // the two flanking blocks, from the jambs out
  for (const sd of [-1, 1]) {
    siteBox(p, wallLook(st), site, sd * (half + E / 2), 0, E, D, foot, top);
    // the plinth steps out on the faces and the outer end, never into the opening
    if (brick) siteBox(p, plinthLook(st), site, sd * (half + E / 2 + 0.1), 0, E + 0.2, D + 0.4, foot, g + 1.4);
  }
  if (detail === "low") {
    siteBox(p, wallLook(st), site, 0, 0, w + 0.2, D, spring + arch.rise * 0.6, top);
    if (brick) siteBox(p, roofLook(st), site, 0, 0, 2 * outer + 0.6, D + 0.6, top, top + D * 0.75, 0);
    else siteBox(p, roofLook(st), site, 0, 0, 2 * outer - 0.6, D - 0.6, top + 1, top + 3.5, 0.3);
    return;
  }
  // the arch: a wall across the opening whose underside traces it, and its lighter ring on both faces
  const n = Math.max(8, Math.min(16, Math.round(w / 1.5)));
  const as = [-(half + 0.3), ...Array.from({ length: n + 1 }, (_, i) => -half + (w * i) / n), half + 0.3];
  const pts = as.map((a) => framePoint(site.x, site.z, site.yaw, a, 0, g));
  pushWall(p, wallLook(st), pts, -D / 2, D / 2, as.map((a) => spring + arch.at(a)), as.map(() => top));
  const ringDepth = brick ? 1.0 : 0.9;
  for (const sd of [-1, 1]) {
    const u0 = sd < 0 ? -D / 2 - 0.15 : D / 2, u1 = u0 + 0.15;
    pushWall(p, trimLook(st), pts, u0, u1, as.map((a) => spring + arch.at(a)), as.map((a) => spring + arch.at(a) + ringDepth));
  }
  // a row of windows over the arch on both faces
  const crown = spring + arch.rise;
  const winCount = Math.max(1, Math.floor((2 * outer) / 4.5));
  for (const sd of [-1, 1]) for (let i = 0; i < winCount; i++) {
    const a = -outer + (2 * outer * (i + 0.5)) / winCount;
    const y = Math.max(crown + ringDepth + 0.6, top - 3.2);
    siteBox(p, darkLook, site, a, sd * (D / 2 + 0.04), brick ? 0.9 : 0.6, 0.1, y, Math.min(top - 0.6, y + (brick ? 2.2 : 1.5)), brick ? 0.5 : undefined);
  }
  if (brick) {
    // a white string course, the gable roof running along the wall and stepped gables at both ends
    siteBox(p, trimLook(st), site, 0, 0, 2 * outer + 0.24, D + 0.24, top - 0.45, top - 0.15);
    const ridge = top + D * 0.55;
    for (const sd of [-1, 1]) {
      const a = framePoint(site.x, site.z, site.yaw, 0, 0, ridge);
      const b = framePoint(site.x, site.z, site.yaw, 0, sd * (D / 2 + 0.5), top - 0.25);
      pushSpan(p, roofLook(st), a, b, 2 * outer - 0.4, 0.3);
    }
    for (const sd of [-1, 1]) {
      const steps = 4;
      for (let k = 0; k < steps; k++) {
        const across = D * (1 - k / steps) + 0.2, y0 = top + (k * (ridge + 1.2 - top)) / steps, y1 = top + ((k + 1) * (ridge + 1.2 - top)) / steps;
        siteBox(p, wallLook(st), site, sd * (outer - 0.35), 0, 0.7, across, y0 - 0.05, y1);
      }
    }
  } else {
    // a corbelled band, the crenellated parapet round the top and a low hipped roof behind it
    siteBox(p, trimLook(st), site, 0, 0, 2 * outer + 0.6, D + 0.6, top - 0.5, top + 0.1);
    for (const sd of [-1, 1]) {
      siteBox(p, wallLook(st), site, 0, sd * (D / 2 + 0.3 - 0.35), 2 * outer + 0.6, 0.7, top, top + 1.0);
      siteBox(p, wallLook(st), site, sd * (outer + 0.3 - 0.35), 0, 0.7, D - 0.8, top, top + 1.0);
    }
    for (const a of pitchPositions(2 * outer + 0.6, STONE_PITCH, 0.6)) {
      for (const sd of [-1, 1]) siteBox(p, wallLook(st), site, a - (outer + 0.3), sd * (D / 2 + 0.3 - 0.35), STONE_MERLON, 0.7, top + 0.9, top + 2.3);
    }
    for (const sd of [-1, 1]) siteBox(p, wallLook(st), site, sd * (outer + 0.3 - 0.35), 0, 0.7, 1.4, top + 0.9, top + 2.3);
    siteBox(p, roofLook(st), site, 0, 0, 2 * outer - 1.2, D - 1.2, top, top + 3.2, 0.3);
    if (st.round) {
      // round bartizans with pointed roofs on the four corners
      for (const sa of [-1, 1]) for (const su of [-1, 1]) {
        const q = framePoint(site.x, site.z, site.yaw, sa * (outer - 0.85), su * (D / 2 - 0.2), 0);
        pushPrism(p, wallLook(st), q.x, q.z, top - 1.6, 0.4, 1.0, 1.6, 8, site.yaw);
        pushPrism(p, wallLook(st), q.x, q.z, top, 1.0, 1.0, 1.6, 8, site.yaw);
        pushPrism(p, roofLook(st), q.x, q.z, top + 1.6, 1.25, 0, 2.6, 8, site.yaw);
      }
    }
  }
}

function palisadeGate(p: Pen, st: Style, site: WallSite, w: number, c: number, detail: WallDetail): void {
  const T = st.meta.thickness, g = site.ground, foot = site.low - SINK, half = w / 2;
  const post = st.meta.gateExtra, lintel = g + c + 0.05, beamTop = lintel + 0.9, upper = beamTop + 0.9;
  // two heavy posts at the jambs, a lintel and a top beam across, a little gable roof over it
  for (const sd of [-1, 1]) {
    const q = framePoint(site.x, site.z, site.yaw, sd * (half + post / 2), 0, 0);
    if (detail === "low") pushBox(p, wallLook(st, 0.9), q.x, q.z, site.yaw, post, T + 0.4, foot, upper + 0.6);
    else pushLog(p, st, q.x, q.z, site.yaw, post, post, foot, upper + 1.7, 0.2);
  }
  siteBox(p, wallLook(st, 0.8), site, 0, 0, w + 2 * post, T + 0.2, lintel, beamTop);
  if (detail === "low") return;
  siteBox(p, wallLook(st, 0.8), site, 0, 0, w + 2 * post + 0.6, T + 0.2, upper - 0.6, upper);
  // short uprights between the lintel and the top beam
  const n = Math.max(2, Math.round(w / 2.5));
  for (let i = 0; i <= n; i++) siteBox(p, wallLook(st), site, -half + (w * i) / n, 0, 0.35, T - 0.2, beamTop - 0.05, upper - 0.55);
  const ridge = upper + 1.4;
  for (const sd of [-1, 1]) {
    const a = framePoint(site.x, site.z, site.yaw, 0, 0, ridge);
    const b = framePoint(site.x, site.z, site.yaw, 0, sd * (T / 2 + 1.0), upper - 0.1);
    pushSpan(p, roofLook(st), a, b, w + 2 * post + 0.8, 0.22);
  }
}

function gardenGate(p: Pen, st: Style, site: WallSite, w: number, detail: WallDetail): void {
  const g = site.ground, foot = site.low - 0.4, half = w / 2, pier = st.meta.gateExtra;
  const top = g + 3.2;
  for (const sd of [-1, 1]) {
    const q = framePoint(site.x, site.z, site.yaw, sd * (half + pier / 2), 0, 0);
    pushBox(p, wallLook(st), q.x, q.z, site.yaw, pier, pier, foot, top);
    if (detail === "low") continue;
    // the cap overhangs the faces and the outer side, flush with the jamb
    const cap = framePoint(site.x, site.z, site.yaw, sd * (half + pier / 2 + 0.15), 0, 0);
    pushBox(p, trimLook(st), cap.x, cap.z, site.yaw, pier + 0.3, pier + 0.3, top - 0.05, top + 0.3);
    pushPrism(p, trimLook(st), q.x, q.z, top + 0.3, 0.45, 0.2, 0.35, 8, site.yaw);
    pushPrism(p, trimLook(st), q.x, q.z, top + 0.65, 0.45, 0, 0.7, 8, site.yaw);
  }
}

// --- counts --------------------------------------------------------------------------------

/**
 * How many triangles the game's renderer draws a piece with: a box 12, a span 12, a wall 8 per
 * segment and its two end caps, a prism 4 per side (3 for a cone: no top cap). The budgets
 * (docs/models/city-walls.md) are counted with it.
 */
export function wallTriangles(boxes: readonly WallBox[]): number {
  let n = 0;
  for (const b of boxes) {
    if (b.shape === "box" || b.shape === "span") n += 12;
    else if (b.shape === "wall") n += 8 * (b.points.length - 1) + 4;
    else n += (b.topRadius > 0 ? 4 : 3) * b.sides;
  }
  return n;
}
