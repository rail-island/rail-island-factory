// The rail platform types (docs/models/platform-types.md): a platform the game lays
// ALONG existing track - straight or curved, level or graded - as a part of a station.
// A type states its measurements (how wide a side platform and an island are, how far
// from the track centre the edge stands, how steep a track it may follow) and draws
// itself in a path frame the game bends along the track:
//
//   s  along the platform, 0..length, following the track's centreline (arc length)
//   u  across, in studs from the platform EDGE: 0 at the coping, growing away from the
//      track it serves (a side platform, `kind: "side"`), or centred on the island,
//      -width/2..width/2 with a track beyond each edge (`kind: "island"`)
//   y  up, 0 at the track's base level (the rail bed the track's points stand on)
//
// What it draws is two lists. A STRIP is swept along the path between s0 and s1 with a
// rectangular cross-section u0..u1 x y0..y1: the deck, the coping, the safety line, a
// canopy roof - long pieces that must follow a curve exactly; a `rise` tilts it across
// (a roof slope). An ITEM is a short box or shape stood at one (s, u): a lamp, a bench, a
// column, a sign, a dagger board; the game turns it to the path's heading at s. The deck follows the track's grade; nothing else is levelled.
//
// Pure data, no imports: bundled into export/sets/platform.js for the game.

export type PlatformKind = "side" | "island";
export type PlatformMaterial = "platform" | "edge" | "safety" | "tactile" | "column" | "roof" | "glass" | "bench" | "sign" | "lamp" | "steel" | "timber";
export type Rgb = [number, number, number];

/** A piece swept along the path from s0 to s1, cross-section u0..u1 by y0..y1. */
export interface PlatformStrip {
  s0: number; s1: number;
  u0: number; u1: number;
  y0: number; y1: number;
  color: Rgb;
  material: PlatformMaterial;
  /** Near-only detail the far level drops. */
  detail?: boolean;
  /**
   * A ramp: the top climbs from y0 at s0 to y1 at s1 (1) or falls from y1 at s0 to y0 at
   * s1 (-1); the bottom stays at y0, so the section is a wedge. Absent, the top is level.
   */
  slope?: 1 | -1;
  /**
   * A tilt across the platform (a roof slope): how much higher the section stands at u1
   * than at u0, bottom and top alike (negative: lower). y0 and y1 are its heights at u0.
   */
  rise?: number;
}

/**
 * What an item is drawn as. All but the box take their extent from ss x sy x su:
 * - `cylinder` - `sides` facets (8) round the vertical, ss (= su) across, sy tall;
 * - `sphere`, `dome` - an ellipsoid and an ellipsoid's upper half, `sides` round (8, even);
 * - `gable` - a triangular prism across the platform (its base su wide, its point up), ss thick;
 * - `dagger` - a triangular prism along it (its base ss wide, its point down), su thick.
 */
export type PlatformShape = "box" | "cylinder" | "sphere" | "dome" | "gable" | "dagger";

/** A short piece stood at (s, u), centred at height y, turned to the path's heading. */
export interface PlatformItem {
  s: number; u: number; y: number;
  /** Size along the path, up and across. A cylinder's diameter is ss (= su). */
  ss: number; sy: number; su: number;
  color: Rgb;
  material: PlatformMaterial;
  shape?: PlatformShape;
  /** A round shape's facets (a cylinder 3 to 24; a sphere or dome even). */
  sides?: number;
  /** Tilt in the plane along the platform (radians; positive lifts the +s end), about the centre. */
  pitch?: number;
  /** Tilt in the plane across it (radians; positive lowers the +u end), about the centre. */
  roll?: number;
  /** Near-only detail the far level drops. */
  detail?: boolean;
}

/**
 * Where the crowds walk (a lane at u, from s0 to s1), cross an island's furniture strip
 * from one lane to the other (a gap, straight across at s) and wait (a rectangle) on one
 * platform.
 */
export interface PlatformWalkways {
  lanes: Array<{ u: number; s0: number; s1: number }>;
  gaps: Array<{ s: number }>;
  zones: Array<{ s0: number; s1: number; u0: number; u1: number }>;
}

/** A point of the path frame: along, across, and up from the track's base. */
export interface PlatformPoint { s: number; u: number; y: number }
/**
 * One way off a platform: down a stairwell. `at` is the spot on a walking lane beside the
 * head of the flight, `via` the points passed in turn, `to` where the passenger vanishes
 * (in the passage below the deck). The game's crowds walk in and out through these.
 */
export interface PlatformExit { at: PlatformPoint; via: PlatformPoint[]; to: PlatformPoint }

export interface PlatformBuild { strips: PlatformStrip[]; items: PlatformItem[] }

/** A type's measurements, read by the game without drawing it (studs, percent). */
export interface PlatformTypeData {
  /** Width of a side platform (a one-rail platform has one on each side of its track). */
  sideWidth: number;
  /** Width of the island between the two tracks of a two-rail platform. */
  islandWidth: number;
  /** From a track's centre to the platform edge beside it. */
  edgeOffset: number;
  /** Between the two track centres of a two-rail platform: islandWidth + 2 * edgeOffset. */
  railDistance: number;
  /** The deck's top above the track's base level. */
  deckHeight: number;
}

/** The deck's top above the rail bed, the same as a station's platforms. */
export const DECK_HEIGHT = 1.75;
/** A track's centre to the platform edge: half a station's rail row, so trains clear it as in a station. */
export const EDGE_OFFSET = 4;
/**
 * Each end of a platform runs down to the track's base over its last END_RAMP studs, as
 * an open-ended station platform does (station.ts, RAMP_LENGTH).
 */
export const END_RAMP = 3.5;
/** The shortest platform the game builds (studs along the track). */
export const MIN_LENGTH = 30;
/** Nothing over a track may come lower: the station's loading gauge (PLATFORM_HEIGHT + ROOF_HEIGHT). */
export const GAUGE_HEIGHT = 12.5;

function meta(sideWidth: number, islandWidth: number): PlatformTypeData {
  return { sideWidth, islandWidth, edgeOffset: EDGE_OFFSET, railDistance: islandWidth + 2 * EDGE_OFFSET, deckHeight: DECK_HEIGHT };
}

/** In picker order: the plain concrete platform and the steel canopy are a FREE account's. */
export const TYPE_META: Record<string, PlatformTypeData> = {
  concrete: meta(4, 6),
  canopy: meta(5, 8),
  heritage: meta(6, 10),
  glass_shelters: meta(5, 8),
};

/** The types, in picker order. */
export const TYPES: readonly string[] = Object.keys(TYPE_META);

// --- colours ---
const CONCRETE: Rgb = [176, 174, 168];
const PAVING: Rgb = [150, 148, 142];
const BRICK_PAVING: Rgb = [150, 104, 84];
const COPING: Rgb = [214, 212, 204];
const SAFETY: Rgb = [232, 200, 40];
const TACTILE: Rgb = [210, 190, 120];
const STEEL_GREY: Rgb = [92, 98, 104];
const STEEL_DARK: Rgb = [52, 56, 60];
const STEEL_WHITE: Rgb = [228, 230, 232];
const ROOF_GREY: Rgb = [120, 126, 132];
const TIMBER: Rgb = [120, 78, 44];
const TIMBER_DARK: Rgb = [86, 54, 30];
const IRON_GREEN: Rgb = [40, 78, 58];
const GLASS: Rgb = [178, 206, 222];
const BENCH_WOOD: Rgb = [134, 92, 54];
const SIGN_BLUE: Rgb = [30, 64, 140];
const LAMP_LIGHT: Rgb = [250, 240, 200];
const TREAD: Rgb = [196, 194, 188];
const UNDERPASS_DARK: Rgb = [74, 72, 70];
const PASSAGE_DARK: Rgb = [28, 30, 34];
const JOINT: Rgb = [122, 119, 113];
const BRICK_JOINT: Rgb = [122, 82, 66];
const VALANCE_CREAM: Rgb = [226, 214, 190];
const MACHINE_BLUE: Rgb = [40, 98, 160];
const SCREEN: Rgb = [170, 220, 255];
const POSTER: Rgb = [246, 244, 234];

/** The type a stored id draws as (an unknown one draws as the plain concrete platform). */
export function resolveType(type: string): string {
  return TYPE_META[type] ? type : "concrete";
}

/** The width of a platform of `kind` for `type`. */
export function platformWidth(type: string, kind: PlatformKind): number {
  const m = TYPE_META[resolveType(type)]!;
  return kind === "side" ? m.sideWidth : m.islandWidth;
}

/** The edges of a platform of `kind` and `width`: where a track's coping lies (u) and which way is the deck (+1 / -1). */
function edges(kind: PlatformKind, width: number): Array<{ u: number; inward: number }> {
  return kind === "side" ? [{ u: 0, inward: 1 }] : [{ u: -width / 2, inward: 1 }, { u: width / 2, inward: -1 }];
}

/** The lateral span of a platform: [u0, u1]. */
function span(kind: PlatformKind, width: number): [number, number] {
  return kind === "side" ? [0, width] : [-width / 2, width / 2];
}

/** Where the furniture strip runs (u): along the back of a side platform, down the middle of an island. */
function furnitureU(kind: PlatformKind, width: number): number {
  return kind === "side" ? width - Math.min(1.2, width * 0.25) : 0;
}

/** Positions along the platform every `spacing`, centred, kept `inset` from both ends. */
function along(length: number, spacing: number, inset: number): number[] {
  const usable = length - 2 * inset;
  if (usable < 0) return length > 2 ? [length / 2] : [];
  const n = Math.max(1, Math.floor(usable / spacing) + 1);
  const step = n > 1 ? usable / (n - 1) : 0;
  return Array.from({ length: n }, (_, i) => (n > 1 ? inset + i * step : length / 2));
}

// --- stairwells ---
// Every platform is reached from below, as a station's are (station.ts, "stairwells"): a
// well cut into the furniture strip - along the back of a side platform, down the middle
// of an island - with a flight down from its +s end to a dark passage, and a railing round
// its other three sides. One on a platform shorter than 100 studs, two up to 300, then one
// more every 100, evenly along it.
const WELL_LENGTH = 7.4;
const FLIGHT_RUN = 5.6;
const FLIGHT_STEPS = 6;
/** The passage floor (it stays inside a bridge's deck), and how far down a passenger goes before vanishing. */
const PASSAGE_Y = -0.5;
const PASSAGE_FEET = -0.95;
/** What a well keeps free of furniture beyond its closed end (the railing) and its head (the way in). */
const WELL_BACK = 0.35;
const WELL_ENTRY = 1.6;
/** An island narrower than this has a narrower well and its lanes and zones beside it. */
const NARROW_ISLAND = 6;

/** A stairwell: the opening in the deck; the flight's head is at s1. */
interface Well { s0: number; s1: number; u0: number; u1: number }

/** The u span of a platform's wells: clear of the lanes and the waiting zones beside them. */
function wellSpan(kind: PlatformKind, width: number): [number, number] {
  if (kind === "island") {
    const half = width < NARROW_ISLAND - 1e-6 ? 0.5 : 0.7;
    return [-half, half];
  }
  const outer = width - 0.15;
  return [Math.max(furnitureU(kind, width) - 0.6, outer - 1.55), outer];
}

/** The glazed shelters' centres (glass_shelters), each SHELTER_LENGTH long. */
const SHELTER_LENGTH = 6;
function shelterPositions(length: number): number[] {
  return along(length, 30, 12);
}

/** How far a well may stand from its even place to miss a shelter. */
const WELL_SEARCH = 16;

/** A platform's stairwells, in order along it; none where the level deck is too short for one. */
function wells(type: string, kind: PlatformKind, length: number, width: number): Well[] {
  const [u0, u1] = wellSpan(kind, width);
  const lo = END_RAMP + 0.5 + WELL_BACK + WELL_LENGTH / 2;
  const hi = length - END_RAMP - 0.5 - WELL_ENTRY - WELL_LENGTH / 2;
  if (hi < lo) return [];
  const shelters = resolveType(type) === "glass_shelters" ? shelterPositions(length) : [];
  const clear = (c: number): boolean => shelters.every((s) =>
    s + SHELTER_LENGTH / 2 + 0.3 <= c - WELL_LENGTH / 2 - WELL_BACK || s - SHELTER_LENGTH / 2 - 0.3 >= c + WELL_LENGTH / 2 + WELL_ENTRY);
  const n = length < 100 ? 1 : Math.max(2, Math.floor(length / 100));
  const out: Well[] = [];
  for (let i = 0; i < n; i++) {
    const want = Math.min(hi, Math.max(lo, (length * (i + 0.5)) / n));
    let c = want;
    // beside a shelter rather than in place of it, where there is room
    for (let d = 0; d <= WELL_SEARCH; d += 0.5) {
      const found = [want - d, want + d].find((x) => x >= lo && x <= hi && clear(x));
      if (found !== undefined) { c = found; break; }
    }
    out.push({ s0: c - WELL_LENGTH / 2, s1: c + WELL_LENGTH / 2, u0, u1 });
  }
  return out;
}

/** The s span a well keeps clear of everything standing on the deck. */
function wellBlock(w: Well): [number, number] {
  return [w.s0 - WELL_BACK, w.s1 + WELL_ENTRY];
}

/** Whether something `half` either side of s would stand in a well or the way in at its head. */
function inWell(list: readonly Well[], s: number, half: number): boolean {
  return list.some((w) => s + half > wellBlock(w)[0] && s - half < wellBlock(w)[1]);
}

/** A support at s moved to the nearer end of the well it would stand in. */
function dodge(list: readonly Well[], s: number, half: number): number {
  for (const w of list) {
    const [a, b] = wellBlock(w);
    if (s + half > a && s - half < b) return s - a <= b - s ? a - half : b + half;
  }
  return s;
}

/** A level strip with the wells cut out of it: full-length pieces beside them, short ones between (`back` studs short of each opening). */
function pushCut(strip: PlatformStrip, list: readonly Well[], back: number, out: PlatformBuild): void {
  const holes = list.filter((w) => w.u0 - back < strip.u1 && w.u1 + back > strip.u0);
  const push = (s0: number, s1: number, u0: number, u1: number): void => {
    if (s1 - s0 > 0.02 && u1 - u0 > 0.02) out.strips.push({ ...strip, s0, s1, u0, u1 });
  };
  if (!holes.length) return push(strip.s0, strip.s1, strip.u0, strip.u1);
  const a = Math.max(strip.u0, holes[0]!.u0 - back), b = Math.min(strip.u1, holes[0]!.u1 + back);
  push(strip.s0, strip.s1, strip.u0, a);
  push(strip.s0, strip.s1, b, strip.u1);
  let s = strip.s0;
  for (const w of holes) {
    push(s, w.s0 - back, a, b);
    s = w.s1 + back;
  }
  push(s, strip.s1, a, b);
}

/** A well's flight, passage and railing: all but its floor is near-only detail. */
function stairs(w: Well, out: PlatformBuild): void {
  const { s0, s1, u0, u1 } = w;
  const mid = (u0 + u1) / 2, across = u1 - u0;
  out.strips.push({ s0, s1, u0, u1, y0: PASSAGE_Y - 0.05, y1: PASSAGE_Y, color: UNDERPASS_DARK, material: "platform" });
  for (let i = 0; i < FLIGHT_STEPS; i++) {
    const y = PASSAGE_Y + (DECK_HEIGHT - PASSAGE_Y) * (1 - (i + 1) / (FLIGHT_STEPS + 1));
    // each tread a block of its own down to the passage floor
    const far = s1 - (FLIGHT_RUN * (i + 1)) / FLIGHT_STEPS, near = s1 - (FLIGHT_RUN * i) / FLIGHT_STEPS;
    out.strips.push({ s0: far, s1: near, u0: u0 + 0.02, u1: u1 - 0.02, y0: PASSAGE_Y, y1: y, color: TREAD, material: "platform", detail: true });
    out.strips.push({ s0: far - 0.01, s1: far + 0.11, u0: u0 + 0.05, u1: u1 - 0.05, y0: y - 0.03, y1: y + 0.03, color: SAFETY, material: "safety", detail: true });
  }
  out.strips.push({ s0: s1 - 0.12, s1: s1 - 0.01, u0: u0 + 0.05, u1: u1 - 0.05, y0: DECK_HEIGHT - 0.03, y1: DECK_HEIGHT + 0.015, color: SAFETY, material: "safety", detail: true });
  // the mouth of the passage at the closed end, with its light
  out.strips.push({ s0: s0 + 0.01, s1: s0 + 0.05, u0: u0 + 0.1, u1: u1 - 0.1, y0: PASSAGE_Y, y1: 1.36, color: PASSAGE_DARK, material: "steel", detail: true });
  out.items.push({ s: s0 + 0.07, u: mid, y: 1.48, ss: 0.06, sy: 0.1, su: Math.max(0.4, across - 0.6), color: LAMP_LIGHT, material: "lamp", detail: true });
  // a railing on posts along both sides and across the closed end
  const sides = [u0 - 0.07, u1 + 0.07];
  for (const u of sides) {
    for (const s of [s0 - 0.07, (s0 + s1) / 2, s1 - 0.1]) out.items.push({ s, u, y: DECK_HEIGHT + 0.48, ss: 0.08, sy: 0.96, su: 0.08, color: STEEL_DARK, material: "steel", detail: true });
    for (const [y, h] of [[1.0, 0.08], [0.55, 0.05]] as const) {
      out.strips.push({ s0: s0 - 0.12, s1: s1 - 0.05, u0: u - 0.05, u1: u + 0.05, y0: DECK_HEIGHT + y - h / 2, y1: DECK_HEIGHT + y + h / 2, color: STEEL_DARK, material: "steel", detail: true });
    }
  }
  out.items.push({ s: s0 - 0.07, u: mid, y: DECK_HEIGHT + 1.0, ss: 0.08, sy: 0.07, su: across + 0.04, color: STEEL_DARK, material: "steel", detail: true });
}

/** The deck, coping, safety line and tactile strip every type shares, its stairwells cut out. */
function deck(kind: PlatformKind, length: number, width: number, surface: Rgb, holes: readonly Well[], out: PlatformBuild): void {
  const [u0, u1] = span(kind, width);
  // the level deck between the end ramps, and a concrete ramp down to the track's base at each end
  const d0 = END_RAMP, d1 = length - END_RAMP;
  // (the wall under a coping stands a hair back from it, and the coping ends a hair short of its ends: flush faces would flicker)
  pushCut({ s0: d0, s1: d1, u0: u0 + 0.02, u1: kind === "island" ? u1 - 0.02 : u1, y0: 0, y1: DECK_HEIGHT - 0.05, color: CONCRETE, material: "platform" }, holes, 0, out);
  // (the paving stops a hair back from an opening and from the ramps: its edge would flicker in the plane of theirs)
  pushCut({ s0: d0 + 0.02, s1: d1 - 0.02, u0: u0 + 0.35, u1: u1 - 0.35, y0: DECK_HEIGHT - 0.06, y1: DECK_HEIGHT, color: surface, material: "platform" }, holes, 0.02, out);
  out.strips.push({ s0: 0, s1: d0, u0, u1, y0: 0, y1: DECK_HEIGHT - 0.05, color: CONCRETE, material: "platform", slope: 1 });
  out.strips.push({ s0: d1, s1: length, u0, u1, y0: 0, y1: DECK_HEIGHT - 0.05, color: CONCRETE, material: "platform", slope: -1 });
  for (const e of edges(kind, width)) {
    const a = e.u, b = e.u + e.inward * 0.35;
    out.strips.push({ s0: d0 + 0.06, s1: d1 - 0.06, u0: Math.min(a, b), u1: Math.max(a, b), y0: DECK_HEIGHT - 0.25, y1: DECK_HEIGHT + 0.02, color: COPING, material: "edge" });
    const sa = e.u + e.inward * 0.55, sb = e.u + e.inward * 0.75;
    out.strips.push({ s0: d0 + 0.5, s1: d1 - 0.5, u0: Math.min(sa, sb), u1: Math.max(sa, sb), y0: DECK_HEIGHT, y1: DECK_HEIGHT + 0.03, color: SAFETY, material: "safety", detail: true });
    const ta = e.u + e.inward * 0.9, tb = e.u + e.inward * 1.3;
    out.strips.push({ s0: d0 + 0.5, s1: d1 - 0.5, u0: Math.min(ta, tb), u1: Math.max(ta, tb), y0: DECK_HEIGHT, y1: DECK_HEIGHT + 0.03, color: TACTILE, material: "tactile", detail: true });
  }
}

// --- standing parts ---
// Heights below are above the deck. `f` is the way a part faces across the platform: -1
// toward -u (a side platform's track), +1 toward +u.

/** How far a printed or lit panel stands off the case it is on (an odd half of the preview's coplanar step). */
const PANEL_OUT = 10.5 * 0.0041337;

type Extra = Partial<Pick<PlatformItem, "shape" | "sides" | "pitch" | "roll">> & { far?: boolean };
/** One part: centre (s, u, height above the deck), size (along, up, across). Near-only unless `far`. */
function part(out: PlatformBuild, at: [number, number, number], size: [number, number, number], color: Rgb, material: PlatformMaterial, extra: Extra = {}): void {
  const { far, ...shape } = extra;
  out.items.push({ s: at[0], u: at[1], y: DECK_HEIGHT + at[2], ss: size[0], sy: size[1], su: size[2], color, material, ...shape, ...(far ? {} : { detail: true }) });
}

/** A member across the platform from (ua, ya) to (ub, yb) at s, `thick` along it and `deep` in section. */
function member(out: PlatformBuild, s: number, ua: number, ya: number, ub: number, yb: number, thick: number, deep: number, color: Rgb, material: PlatformMaterial): void {
  if (ub < ua) [ua, ya, ub, yb] = [ub, yb, ua, ya];
  part(out, [s, (ua + ub) / 2, (ya + yb) / 2], [thick, deep, Math.hypot(ub - ua, yb - ya)], color, material, { roll: -Math.atan2(yb - ya, ub - ua) });
}

/** A slatted bench on two steel frames with armrests, its back away from the way it faces. */
const BENCH_HALF = 1.3;
function bench(s: number, u: number, f: number, out: PlatformBuild): void {
  for (const k of [-1, 0, 1]) part(out, [s, u + k * 0.2 + f * 0.05, 0.5], [2 * BENCH_HALF, 0.09, 0.16], BENCH_WOOD, "bench");
  for (const y of [0.78, 1.02]) part(out, [s, u - f * 0.27, y], [2 * BENCH_HALF, 0.17, 0.07], BENCH_WOOD, "bench");
  for (const e of [-1, 1]) {
    const at = s + e * 1.0;
    part(out, [at, u - f * 0.35, 0.56], [0.1, 1.12, 0.09], STEEL_DARK, "steel");
    part(out, [at, u + f * 0.3, 0.37], [0.1, 0.74, 0.09], STEEL_DARK, "steel");
    part(out, [at, u, 0.42], [0.08, 0.07, 0.62], STEEL_DARK, "steel");
    part(out, [at, u, 0.77], [0.12, 0.06, 0.78], STEEL_DARK, "steel");
  }
}

function bin(s: number, u: number, out: PlatformBuild): void {
  part(out, [s, u, 0.45], [0.48, 0.9, 0.48], STEEL_GREY, "steel", { shape: "cylinder", sides: 6 });
  part(out, [s, u, 0.93], [0.56, 0.08, 0.56], STEEL_DARK, "steel", { shape: "cylinder", sides: 6 });
}

/** A lamp post on a base with a lantern on a bracket arm toward each way in `arms`, `reach` from the post. */
function lamp(s: number, u: number, height: number, arms: readonly number[], reach: number, out: PlatformBuild): void {
  part(out, [s, u, 0.22], [0.42, 0.44, 0.42], STEEL_DARK, "steel", { shape: "cylinder", sides: 6 });
  part(out, [s, u, height / 2], [0.2, height, 0.2], STEEL_GREY, "column", { shape: "cylinder", far: true });
  for (const f of arms) {
    member(out, s, u, height - 0.35, u + f * reach, height - 0.05, 0.09, 0.09, STEEL_GREY, "steel");
    part(out, [s, u + f * reach, height - 0.02], [0.62, 0.14, 0.4], STEEL_DARK, "steel");
    part(out, [s, u + f * reach, height - 0.12], [0.5, 0.08, 0.3], LAMP_LIGHT, "lamp");
  }
}

/** The heritage lamp: a cast-iron post with a moulded base and collar under a globe with a cap. */
function globeLamp(s: number, u: number, out: PlatformBuild): void {
  part(out, [s, u, 0.35], [0.5, 0.7, 0.5], IRON_GREEN, "column", { shape: "cylinder", sides: 6 });
  part(out, [s, u, 1.75], [0.2, 3.5, 0.2], IRON_GREEN, "column", { shape: "cylinder", far: true });
  part(out, [s, u, 3.42], [0.42, 0.14, 0.42], IRON_GREEN, "column", { shape: "cylinder", sides: 6 });
  part(out, [s, u, 3.84], [0.74, 0.74, 0.74], LAMP_LIGHT, "lamp", { shape: "sphere" });
  part(out, [s, u, 4.24], [0.5, 0.2, 0.5], IRON_GREEN, "column", { shape: "dome" });
}

/** A name board held between two posts, a pale line along its foot. */
const SIGN_HALF = 1.72;
function nameSign(s: number, u: number, out: PlatformBuild): void {
  for (const e of [-1, 1]) part(out, [s + e * 1.66, u, 1.52], [0.12, 3.04, 0.12], STEEL_DARK, "column");
  part(out, [s, u, 2.6], [3.2, 0.7, 0.1], SIGN_BLUE, "sign", { far: true });
  part(out, [s, u, 2.2], [3.2, 0.1, 0.16], STEEL_WHITE, "steel");
}

/** A ticket machine: a case on a plinth with a lit screen, a fare panel, a ledge and a hood, its service door behind. */
const TICKET_HALF = 0.6;
function ticketMachine(s: number, u: number, f: number, out: PlatformBuild): void {
  const face = (d: number): number => u + f * (0.28 + d);
  part(out, [s, u, 0.1], [0.96, 0.2, 0.48], STEEL_DARK, "steel");
  part(out, [s, u, 1.25], [1.0, 2.1, 0.56], MACHINE_BLUE, "steel");
  part(out, [s, face(PANEL_OUT - 0.02), 1.62], [0.7, 0.5, 0.04], SCREEN, "lamp");
  part(out, [s, face(PANEL_OUT - 0.02), 2.08], [0.82, 0.24, 0.04], POSTER, "lamp");
  part(out, [s, face(0.06), 1.16], [0.8, 0.09, 0.16], STEEL_DARK, "steel");
  part(out, [s, u - f * (0.28 + PANEL_OUT - 0.02), 1.25], [0.74, 1.6, 0.04], STEEL_GREY, "steel");
  part(out, [s, u + f * 0.08, 2.36], [1.12, 0.1, 0.78], STEEL_DARK, "steel");
}

/** A timetable case on two posts, a lit poster on both faces under an information sign. */
const TIMETABLE_HALF = 0.8;
function timetable(s: number, u: number, out: PlatformBuild): void {
  for (const e of [-1, 1]) part(out, [s + e * 0.7, u, 1.2], [0.1, 2.4, 0.1], STEEL_DARK, "column");
  part(out, [s, u, 1.45], [1.3, 1.2, 0.16], STEEL_DARK, "steel");
  part(out, [s, u, 2.3], [1.3, 0.38, 0.12], SIGN_BLUE, "sign");
  for (const n of [-1, 1]) {
    part(out, [s, u + n * (0.08 + PANEL_OUT - 0.02), 1.45], [1.12, 1.02, 0.04], POSTER, "lamp");
    // the "i": the same read from either side and on a mirrored deck
    part(out, [s, u + n * (0.06 + PANEL_OUT - 0.02), 2.25], [0.08, 0.17, 0.04], POSTER, "lamp");
    part(out, [s, u + n * (0.06 + PANEL_OUT - 0.02), 2.41], [0.08, 0.06, 0.04], POSTER, "lamp");
  }
}

/** A round clock with a dial on both faces, hung on a rod from `top`, read along the platform. */
function hungClock(s: number, u: number, top: number, out: PlatformBuild): void {
  const y = top - 0.85;
  part(out, [s, u, top - 0.2], [0.07, 0.42, 0.07], STEEL_DARK, "steel");
  part(out, [s, u, y], [1.0, 0.24, 1.0], STEEL_DARK, "steel", { shape: "cylinder", sides: 12, pitch: Math.PI / 2 });
  for (const n of [-1, 1]) {
    part(out, [s + n * 0.13, u, y], [0.84, 0.06, 0.84], POSTER, "steel", { shape: "cylinder", sides: 12, pitch: Math.PI / 2 });
    part(out, [s + n * 0.17, u, y + 0.14], [0.04, 0.3, 0.06], STEEL_DARK, "steel");
    part(out, [s + n * 0.17, u - n * 0.1, y], [0.04, 0.06, 0.22], STEEL_DARK, "steel");
  }
}

/**
 * What stands where along the furniture line: everything on it takes a stretch of s, so
 * no lamp stands through a bench, no post through a shelter.
 */
class Line {
  private readonly taken: Array<readonly [number, number]>;
  constructor(private readonly length: number, holes: readonly Well[]) {
    this.taken = holes.map(wellBlock);
  }
  free(s: number, half: number): boolean {
    return s - half >= END_RAMP + 0.1 && s + half <= this.length - END_RAMP - 0.1 && !this.taken.some(([a, b]) => s + half > a && s - half < b);
  }
  take(s: number, half: number): void {
    this.taken.push([s - half - 0.15, s + half + 0.15]);
  }
  /** Takes the free stretch `half` either side nearest to `want`, at most `reach` from it. */
  place(want: number, half: number, reach: number): number | null {
    for (let d = 0; d <= reach; d += 0.25) {
      for (const s of d ? [want - d, want + d] : [want]) {
        if (!this.free(s, half)) continue;
        this.take(s, half);
        return s;
      }
    }
    return null;
  }
}

/** A canopy's posts from s0 to s1, each stepping aside for a stairwell, taken on the line. */
function canopyPosts(s0: number, s1: number, spacing: number, holes: readonly Well[], line: Line): number[] {
  const out: number[] = [];
  for (const s of along(s1 - s0, spacing, 1.5)) {
    const at = Math.min(s1 - 0.6, Math.max(s0 + 0.6, dodge(holes, s0 + s, 0.45)));
    if (!line.free(at, 0.4)) continue;
    line.take(at, 0.4);
    out.push(at);
  }
  return out;
}

/**
 * The steel canopy: a butterfly roof falling to a valley gutter over the posts, a glazed
 * band in every slope wide enough, a fascia and a light strip along it; on every post a
 * base, a capital and a beam up under each slope, and a clock hung between two of them.
 */
function steelCanopy(s0: number, s1: number, u0: number, u1: number, postU: number, holes: readonly Well[], line: Line, out: PlatformBuild): void {
  const valley = 4.0, grade = 0.17, thick = 0.16;
  const yAt = (u: number): number => valley + Math.abs(u - postU) * grade;
  /** A roof piece between a and b, `t` thick, its underside `lift` over the slope's. */
  const piece = (a: number, b: number, lift: number, t: number, color: Rgb, material: PlatformMaterial, inset = 0, detail = false): void => {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    out.strips.push({ s0: s0 + inset, s1: s1 - inset, u0: lo, u1: hi, y0: DECK_HEIGHT + yAt(lo) + lift, y1: DECK_HEIGHT + yAt(lo) + lift + t, rise: yAt(hi) - yAt(lo), color, material, ...(detail ? { detail: true } : {}) });
  };
  const posts = canopyPosts(s0, s1, 9, holes, line);
  for (const eave of [u0, u1]) {
    const dir = Math.sign(eave - postU), run = Math.abs(eave - postU);
    const at = (k: number): number => postU + dir * run * k;
    if (run > 2) {
      piece(at(0), at(0.42), 0, thick, ROOF_GREY, "roof");
      piece(at(0.4), at(0.7), 0.05, 0.06, GLASS, "glass", 0.05);
      piece(at(0.68), at(1), 0, thick, ROOF_GREY, "roof");
      piece(at(0.84) - 0.12, at(0.84) + 0.12, -0.07, 0.08, LAMP_LIGHT, "lamp", 1, true);
    } else {
      piece(at(0), at(1), 0, thick, ROOF_GREY, "roof");
    }
    // the fascia along the eave
    const lo = Math.min(eave, eave - dir * 0.1);
    out.strips.push({ s0: s0 - 0.03, s1: s1 + 0.03, u0: lo, u1: lo + 0.1, y0: DECK_HEIGHT + yAt(eave) - 0.16, y1: DECK_HEIGHT + yAt(eave) + thick + 0.05, color: STEEL_WHITE, material: "steel", detail: true });
    for (const s of posts) member(out, s, postU, valley - 0.32, eave - dir * 0.3, yAt(eave - dir * 0.3) - 0.1, 0.16, 0.18, STEEL_GREY, "steel");
  }
  out.strips.push({ s0: s0 - 0.05, s1: s1 + 0.05, u0: postU - 0.17, u1: postU + 0.17, y0: DECK_HEIGHT + valley - 0.12, y1: DECK_HEIGHT + valley + thick + 0.05, color: STEEL_GREY, material: "steel" });
  for (const s of posts) {
    part(out, [s, postU, 0.2], [0.62, 0.4, 0.62], STEEL_DARK, "steel", { shape: "cylinder" });
    part(out, [s, postU, (valley - 0.1) / 2], [0.34, valley - 0.1, 0.34], STEEL_GREY, "column", { shape: "cylinder", far: true });
    part(out, [s, postU, valley - 0.42], [0.48, 0.18, 0.48], STEEL_WHITE, "steel", { shape: "cylinder" });
  }
  if (posts.length > 1 && s1 - s0 >= 24) hungClock((posts[0]! + posts[1]!) / 2, postU, valley - 0.1, out);
}

/**
 * The heritage canopy: a gabled timber roof with a ridge board, a boarded gable at each
 * end and a cream valance of dagger boards along both eaves, carried by a tie beam, two
 * rafters and a king post on every cast-iron post, with a lantern hung from the beam.
 */
function timberCanopy(s0: number, s1: number, u0: number, u1: number, postU: number, holes: readonly Well[], line: Line, out: PlatformBuild): void {
  const eaveY = 4.3, grade = 0.45, thick = 0.18;
  const ridge = (u0 + u1) / 2, half = (u1 - u0) / 2, ridgeY = eaveY + half * grade;
  for (const dir of [-1, 1]) {
    const eave = ridge + dir * half;
    const lo = Math.min(eave, ridge), hi = Math.max(eave, ridge);
    const yLo = dir < 0 ? eaveY : ridgeY, yHi = dir < 0 ? ridgeY : eaveY;
    out.strips.push({ s0, s1, u0: lo, u1: hi, y0: DECK_HEIGHT + yLo, y1: DECK_HEIGHT + yLo + thick, rise: yHi - yLo, color: TIMBER, material: "roof" });
    // the eave board, and its dagger boards
    const board = eave - dir * 0.13;
    out.strips.push({ s0: s0 + 0.03, s1: s1 - 0.03, u0: board - 0.05, u1: board + 0.05, y0: DECK_HEIGHT + eaveY - 0.32, y1: DECK_HEIGHT + eaveY + 0.1, color: VALANCE_CREAM, material: "timber", detail: true });
    const n = Math.max(2, Math.round((s1 - s0 - 0.2) / 1.8)), step = (s1 - s0 - 0.2) / n;
    for (let i = 0; i < n; i++) part(out, [s0 + 0.1 + (i + 0.5) * step, board, eaveY - 0.5], [step * 0.94, 0.38, 0.08], VALANCE_CREAM, "timber", { shape: "dagger" });
  }
  out.strips.push({ s0: s0 - 0.06, s1: s1 + 0.06, u0: ridge - 0.16, u1: ridge + 0.16, y0: DECK_HEIGHT + ridgeY + 0.02, y1: DECK_HEIGHT + ridgeY + thick + 0.12, color: IRON_GREEN, material: "timber" });
  for (const s of [s0 + 0.12, s1 - 0.12]) part(out, [s, ridge, eaveY + (half - 0.2) * grade / 2], [0.12, (half - 0.2) * grade, 2 * half - 0.4], VALANCE_CREAM, "timber", { shape: "gable", far: true });
  const posts = canopyPosts(s0, s1, 12, holes, line);
  const tie = eaveY - 0.12, spread = Math.min(1.0, half - 0.5, u1 - postU - 0.2);
  posts.forEach((s, i) => {
    part(out, [s, postU, 0.4], [0.62, 0.8, 0.62], IRON_GREEN, "column", { shape: "cylinder", sides: 6 });
    part(out, [s, postU, tie / 2], [0.32, tie, 0.32], IRON_GREEN, "column", { shape: "cylinder", far: true });
    part(out, [s, postU, 3.05], [0.5, 0.16, 0.5], IRON_GREEN, "column", { shape: "cylinder", sides: 6 });
    // the tie beam, the king post and the rafters
    part(out, [s, ridge, tie], [0.2, 0.24, 2 * half - 0.5], TIMBER_DARK, "timber");
    part(out, [s, ridge, (tie + ridgeY) / 2], [0.16, ridgeY - tie - 0.04, 0.16], TIMBER_DARK, "timber");
    for (const dir of [-1, 1]) {
      member(out, s, ridge, ridgeY - 0.1, ridge + dir * (half - 0.35), eaveY + 0.35 * grade - 0.1, 0.16, 0.16, TIMBER_DARK, "timber");
      // a spandrel bracket from the post to the beam
      member(out, s, postU + dir * 0.1, 3.15, postU + dir * spread, tie - 0.12, 0.12, 0.12, IRON_GREEN, "column");
    }
    // a lantern on a rod from the beam, over the walking side (an island's in turn)
    const u = postU + (postU > ridge ? -1 : i % 2 ? 1 : -1) * Math.min(1.5, half * 0.55);
    part(out, [s, u, tie - 0.32], [0.06, 0.44, 0.06], STEEL_DARK, "steel");
    part(out, [s, u, tie - 0.55], [0.48, 0.1, 0.48], IRON_GREEN, "column");
    part(out, [s, u, tie - 0.84], [0.34, 0.48, 0.34], LAMP_LIGHT, "lamp");
  });
  if (posts.length > 1 && s1 - s0 >= 24) hungClock((posts[0]! + posts[1]!) / 2, ridge, ridgeY, out);
}

/** A glazed waiting shelter: glass back and ends in a white frame, a flat roof with an edge trim, a bench. */
function shelter(s: number, u: number, half: number, roofMax: number, f: number, out: PlatformBuild): void {
  const h = SHELTER_LENGTH / 2, back = u - f * half, front = u + f * half;
  part(out, [s, back, 1.4], [SHELTER_LENGTH - 0.14, 2.3, 0.06], GLASS, "glass", { far: true });
  for (const e of [-1, 1]) {
    part(out, [s + e * h, u, 1.4], [0.06, 2.3, 2 * half - 0.14], GLASS, "glass");
    for (const uu of [back, front]) part(out, [s + e * h, uu, 1.32], [0.14, 2.64, 0.14], STEEL_WHITE, "column", { far: true });
  }
  part(out, [s, back, 0.18], [SHELTER_LENGTH - 0.14, 0.1, 0.1], STEEL_WHITE, "column");
  part(out, [s, back, 1.4], [0.1, 2.44, 0.1], STEEL_WHITE, "column");
  // the roof overhangs the frame as far as the platform's own edge allows
  const lo = Math.max(u - half - 0.3, -roofMax), hi = Math.min(u + half + 0.3, roofMax);
  part(out, [s, (lo + hi) / 2, 2.72], [SHELTER_LENGTH + 0.36, 0.16, hi - lo], STEEL_DARK, "steel");
  part(out, [s, (lo + hi) / 2, 2.84], [SHELTER_LENGTH + 0.2, 0.12, hi - lo - 0.16], STEEL_WHITE, "roof", { far: true });
  bench(s, u - f * Math.max(0, half - 0.55), f, out);
}

/** A paving joint every 6 studs of the level deck, none across a stairwell. */
function joints(kind: PlatformKind, length: number, width: number, color: Rgb, holes: readonly Well[], out: PlatformBuild): void {
  const [u0, u1] = span(kind, width);
  const a = u0 + 1.36, b = kind === "side" ? u1 - 0.4 : u1 - 1.36;
  if (b - a < 0.5) return;
  for (const s of along(length, 6, END_RAMP + 3)) {
    if (!inWell(holes, s, 0.1)) part(out, [s, (a + b) / 2, 3.5 * 0.0041337 - 0.02], [0.06, 0.04, b - a], color, "edge");
  }
}

/** A railing along the back of a side platform, broken at the stairwells (they have their own). */
function backRailing(length: number, width: number, holes: readonly Well[], out: PlatformBuild): void {
  const u = width - 0.1;
  let s = END_RAMP + 0.2;
  for (const next of [...holes.map((w) => [w.s0 - 0.3, w.s1 + 0.1]), [length - END_RAMP - 0.2, 0]]) {
    const end = next[0]!;
    if (end - s > 1) {
      for (const y of [0.6, 1.1]) out.strips.push({ s0: s, s1: end, u0: u - 0.03, u1: u + 0.03, y0: DECK_HEIGHT + y - 0.03, y1: DECK_HEIGHT + y + 0.03, color: STEEL_GREY, material: "steel", detail: true });
      const n = Math.max(1, Math.round((end - s) / 5));
      for (let i = 0; i <= n; i++) part(out, [s + 0.05 + ((end - s - 0.1) * i) / n, u, 0.58], [0.09, 1.16, 0.09], STEEL_GREY, "column");
    }
    s = next[1]!;
  }
}

/** The covered middle of a platform: its central share, at least 24 studs, never over the end ramps. */
function coveredRun(length: number, share: number): [number, number] {
  const run = Math.min(length - 2 * (END_RAMP + 1.5), Math.max(24, length * share));
  if (run <= 0) return [0, 0];
  return [(length - run) / 2, (length + run) / 2];
}

/**
 * Everything a platform of `type` draws: a side platform of `width` (one-rail platforms
 * draw two, one per side of the track) or the island of a two-rail platform, `length`
 * studs along its track. Nothing reaches over the track: every piece stays inside the
 * platform's own span (u0..u1), so the loading gauge holds on any curve.
 */
export function furnish(type: string, kind: PlatformKind, length: number, width: number): PlatformBuild {
  const t = resolveType(type);
  const out: PlatformBuild = { strips: [], items: [] };
  const [u0, u1] = span(kind, width);
  const fu = furnitureU(kind, width);
  const holes = wells(t, kind, length, width);
  const line = new Line(length, holes);
  const island = kind === "island";
  /** The way the i-th fitting faces: a side platform's track, an island's two in turn. */
  const facing = (i: number): number => (island && i % 2 ? 1 : -1);
  deck(kind, length, width, t === "heritage" ? BRICK_PAVING : PAVING, holes, out);
  joints(kind, length, width, t === "heritage" ? BRICK_JOINT : JOINT, holes, out);
  for (const w of holes) stairs(w, out);
  if (!island && t !== "heritage") backRailing(length, width, holes, out);

  // what holds the type's own roof first: everything else finds its place round it
  let cover: [number, number] = [0, 0];
  if (t === "canopy" || t === "heritage") {
    const [c0, c1] = coveredRun(length, t === "canopy" ? 0.6 : 0.5);
    if (c1 > c0) {
      cover = [c0, c1];
      (t === "canopy" ? steelCanopy : timberCanopy)(c0, c1, u0 + 0.15, u1 - 0.02, fu, holes, line, out);
    }
  } else if (t === "glass_shelters") {
    // an island's shelter leaves both lanes clear, however narrow the island
    const half = island ? Math.min(1.2, Math.abs(laneUs(kind, width)[0]!.u) - 0.45) : Math.min(1.0, u1 - fu - 0.08);
    shelterPositions(length).forEach((s, i) => {
      if (!line.free(s, SHELTER_LENGTH / 2 + 0.2)) return;
      line.take(s, SHELTER_LENGTH / 2 + 0.2);
      shelter(s, fu, half, u1, facing(i), out);
    });
  }
  for (const want of along(length, Math.max(24, length - 12), 6)) {
    const s = line.place(want, SIGN_HALF, 8);
    if (s !== null) nameSign(s, fu, out);
  }
  // the furniture, in turn along the platform
  const kit = ["bench", "ticket", "bench", "timetable"];
  along(length, 16, 10).forEach((want, i) => {
    const f = facing(i);
    const what = kit[i % kit.length]!;
    if (what === "ticket") {
      const s = line.place(want, TICKET_HALF, 7);
      if (s !== null) return ticketMachine(s, fu, f, out);
    } else if (what === "timetable") {
      const s = line.place(want, TIMETABLE_HALF, 7);
      if (s !== null) return timetable(s, fu, out);
    }
    // a bench with its bin, or - where there is no room for both - alone
    const both = line.place(want, BENCH_HALF + 0.4, 7);
    if (both !== null) {
      bench(both - 0.4, fu, f, out);
      return bin(both + BENCH_HALF + 0.12, fu, out);
    }
    const alone = line.place(want, BENCH_HALF, 7);
    if (alone !== null) bench(alone, fu, f, out);
  });
  // lamps over the open deck
  const arms = island ? [-1, 1] : [-1];
  const reach = Math.min(0.95, (island ? width / 2 : fu) - 0.35);
  for (const want of along(length, 14, 5)) {
    if (want > cover[0] - 1 && want < cover[1] + 1) continue;
    const s = line.place(want, 0.3, 5);
    if (s === null) continue;
    if (t === "heritage") globeLamp(s, fu, out);
    else lamp(s, fu, 4.8, arms, reach, out);
  }
  return out;
}

/** Where a lane ends: on the level deck, past the end ramp. */
const LANE_END = END_RAMP + 0.5;

/** The lanes' u: one along every edge, in the clear band between the tactile strip and the furniture. */
function laneUs(kind: PlatformKind, width: number): Array<{ u: number; inward: number; zone: [number, number] | null }> {
  const furniture = furnitureU(kind, width);
  return edges(kind, width).map((e) => {
    if (kind === "island" && width < NARROW_ISLAND - 1e-6) {
      // a narrow island: past the well's railing, waiting beside the furniture between the wells
      const u = -e.inward * (0.5 + width / 2) / 2;
      const a = -e.inward * 0.4, b = -e.inward * (width / 2 - 0.7);
      return { u, inward: e.inward, zone: [Math.min(a, b), Math.max(a, b)] };
    }
    const near = e.u + e.inward * 1.5;
    const far = kind === "side" ? furniture - 0.8 : furniture - e.inward * 0.9;
    const a = Math.min(near, far), b = Math.max(near, far);
    return b - a < 0.4 ? { u: near, inward: e.inward, zone: null } : { u: (a + b) / 2, inward: e.inward, zone: [a, b] };
  });
}

/** How far either side of a gap's s the way across stays clear of anything standing on the deck. */
const GAP_CLEAR = 0.6;

/**
 * Where the crowds walk and wait on a platform: a lane along every edge, in the clear
 * band between the tactile strip and the furniture, a waiting zone beside it from one end
 * of the level deck to the other (on a narrow island broken at the stairwells), and the
 * gaps through an island's furniture strip: at the head of every stairwell, and between
 * the furniture about every 12 studs.
 */
export function walkways(type: string, kind: PlatformKind, length: number, width: number): PlatformWalkways {
  const out: PlatformWalkways = { lanes: [], gaps: [], zones: [] };
  const holes = wells(type, kind, length, width);
  const narrow = kind === "island" && width < NARROW_ISLAND - 1e-6;
  for (const lane of laneUs(kind, width)) {
    out.lanes.push({ u: lane.u, s0: LANE_END, s1: Math.max(LANE_END, length - LANE_END) });
    if (!lane.zone) continue;
    const [u0, u1] = lane.zone;
    let s = Math.min(length / 2, 4);
    const end = Math.max(length / 2, length - 4);
    for (const w of narrow ? holes : []) {
      const [a, b] = wellBlock(w);
      if (a - s > 1) out.zones.push({ s0: s, s1: a, u0, u1 });
      s = b;
    }
    if (end - s > 1) out.zones.push({ s0: s, s1: end, u0, u1 });
  }
  if (kind === "island") {
    const standing = furnish(type, kind, length, width).items.filter((it) => it.y - it.sy / 2 < DECK_HEIGHT + 2 && it.y + it.sy / 2 > DECK_HEIGHT + 0.25);
    const clear = (s: number): boolean => !holes.some((w) => s > w.s0 - WELL_BACK - GAP_CLEAR && s < w.s1 + 0.1)
      && standing.every((it) => Math.abs(it.s - s) >= it.ss / 2 + GAP_CLEAR);
    const found = holes.map((w) => w.s1 + WELL_ENTRY / 2);
    for (const want of along(length, 12, 6)) {
      for (let d = 0; d <= 5; d += 0.5) {
        const s = [want - d, want + d].find((x) => x > LANE_END && x < length - LANE_END && clear(x));
        if (s === undefined) continue;
        if (found.every((g) => Math.abs(g - s) > 3)) found.push(s);
        break;
      }
    }
    out.gaps = found.sort((a, b) => a - b).map((s) => ({ s }));
  }
  return out;
}

/**
 * Every way off a platform: down each stairwell, from each of its lanes to the head of the
 * flight, down it and into the passage. In order along the platform, then across it. A
 * platform too short for a stairwell has none.
 */
export function exits(type: string, kind: PlatformKind, length: number, width: number): PlatformExit[] {
  const y = DECK_HEIGHT;
  return wells(type, kind, length, width).flatMap((w) => laneUs(kind, width).map((lane) => {
    const u = (w.u0 + w.u1) / 2, s = w.s1 + WELL_ENTRY / 2;
    return {
      at: { s, u: lane.u, y },
      via: [{ s, u, y }, { s: w.s1 - 0.2, u, y }, { s: w.s1 - FLIGHT_RUN - 0.2, u, y: PASSAGE_FEET }],
      to: { s: w.s0 + 0.6, u, y: PASSAGE_FEET },
    };
  }));
}

/** The triangles one item draws. */
export function itemTriangles(it: PlatformItem): number {
  const n = it.sides ?? 8;
  switch (it.shape) {
    case "cylinder": return 4 * n - 4;
    case "sphere": return n * (n - 2);
    case "dome": return 2 * n * Math.max(1, Math.round(n / 4)) - 2;
    case "gable": case "dagger": return 8;
    default: return 12;
  }
}

/** The triangles a build draws: 12 a strip, an item by its shape. */
export function platformTriangles(build: PlatformBuild): number {
  return build.items.reduce((n, it) => n + itemTriangles(it), build.strips.length * 12);
}

/** The triangle budget of one platform of `length`: 1,000 + 30 a stud (a strip is swept once per path piece in the game, not counted here). */
export function platformBudget(length: number): number {
  return 1000 + 30 * length;
}
