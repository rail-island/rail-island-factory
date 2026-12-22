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
// canopy roof - long pieces that must follow a curve exactly. An ITEM is a short box or
// cylinder stood at one (s, u): a lamp, a bench, a column, a sign; the game turns it to
// the path's heading at s. The deck follows the track's grade; nothing else is levelled.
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
}

/** A short piece stood at (s, u), centred at height y, turned to the path's heading. */
export interface PlatformItem {
  s: number; u: number; y: number;
  /** Size along the path, up and across. A cylinder's diameter is ss (= su). */
  ss: number; sy: number; su: number;
  color: Rgb;
  material: PlatformMaterial;
  shape?: "box" | "cylinder";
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
  out.strips.push({ s0: s1 - 0.12, s1: s1 - 0.01, u0: u0 + 0.05, u1: u1 - 0.05, y0: DECK_HEIGHT - 0.03, y1: DECK_HEIGHT + 0.03, color: SAFETY, material: "safety", detail: true });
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
  pushCut({ s0: d0, s1: d1, u0, u1, y0: 0, y1: DECK_HEIGHT - 0.05, color: CONCRETE, material: "platform" }, holes, 0, out);
  // (the paving stops a hair back from an opening and from the ramps: its edge would flicker in the plane of theirs)
  pushCut({ s0: d0 + 0.02, s1: d1 - 0.02, u0: u0 + 0.35, u1: u1 - 0.35, y0: DECK_HEIGHT - 0.06, y1: DECK_HEIGHT, color: surface, material: "platform" }, holes, 0.02, out);
  out.strips.push({ s0: 0, s1: d0, u0, u1, y0: 0, y1: DECK_HEIGHT - 0.05, color: CONCRETE, material: "platform", slope: 1 });
  out.strips.push({ s0: d1, s1: length, u0, u1, y0: 0, y1: DECK_HEIGHT - 0.05, color: CONCRETE, material: "platform", slope: -1 });
  for (const e of edges(kind, width)) {
    const a = e.u, b = e.u + e.inward * 0.35;
    out.strips.push({ s0: d0, s1: d1, u0: Math.min(a, b), u1: Math.max(a, b), y0: DECK_HEIGHT - 0.25, y1: DECK_HEIGHT + 0.02, color: COPING, material: "edge" });
    const sa = e.u + e.inward * 0.55, sb = e.u + e.inward * 0.75;
    out.strips.push({ s0: d0 + 0.5, s1: d1 - 0.5, u0: Math.min(sa, sb), u1: Math.max(sa, sb), y0: DECK_HEIGHT, y1: DECK_HEIGHT + 0.03, color: SAFETY, material: "safety", detail: true });
    const ta = e.u + e.inward * 0.9, tb = e.u + e.inward * 1.3;
    out.strips.push({ s0: d0 + 0.5, s1: d1 - 0.5, u0: Math.min(ta, tb), u1: Math.max(ta, tb), y0: DECK_HEIGHT, y1: DECK_HEIGHT + 0.03, color: TACTILE, material: "tactile", detail: true });
  }
}

function bench(s: number, u: number, out: PlatformBuild): void {
  out.items.push({ s, u, y: DECK_HEIGHT + 0.45, ss: 2.2, sy: 0.12, su: 0.6, color: BENCH_WOOD, material: "bench", detail: true });
  out.items.push({ s, u: u + 0.25, y: DECK_HEIGHT + 0.8, ss: 2.2, sy: 0.5, su: 0.1, color: BENCH_WOOD, material: "bench", detail: true });
  for (const ds of [-0.9, 0.9]) out.items.push({ s: s + ds, u, y: DECK_HEIGHT + 0.2, ss: 0.12, sy: 0.4, su: 0.5, color: STEEL_DARK, material: "steel", detail: true });
}

function lamp(s: number, u: number, height: number, out: PlatformBuild): void {
  out.items.push({ s, u, y: DECK_HEIGHT + height / 2, ss: 0.22, sy: height, su: 0.22, color: STEEL_GREY, material: "column", shape: "cylinder" });
  out.items.push({ s, u, y: DECK_HEIGHT + height + 0.15, ss: 0.6, sy: 0.3, su: 0.6, color: LAMP_LIGHT, material: "lamp", detail: true });
}

function nameSign(s: number, u: number, out: PlatformBuild): void {
  for (const du of [-0.5, 0.5]) out.items.push({ s: s + du * 2.4, u, y: DECK_HEIGHT + 1.4, ss: 0.12, sy: 2.8, su: 0.12, color: STEEL_DARK, material: "column", detail: true });
  out.items.push({ s, u, y: DECK_HEIGHT + 2.6, ss: 3.2, sy: 0.7, su: 0.12, color: SIGN_BLUE, material: "sign" });
}

function bin(s: number, u: number, out: PlatformBuild): void {
  out.items.push({ s, u, y: DECK_HEIGHT + 0.45, ss: 0.5, sy: 0.9, su: 0.5, color: STEEL_GREY, material: "steel", shape: "cylinder", detail: true });
}

/** A roof run on columns: a deck canopy at `height` over u0..u1, from s0 to s1, posts every `spacing` at `postU`. */
function canopy(s0: number, s1: number, u0: number, u1: number, height: number, postU: number[], spacing: number,
  roof: Rgb, post: Rgb, holes: readonly Well[], out: PlatformBuild, glass = false): void {
  const thick = 0.35;
  out.strips.push({ s0, s1, u0, u1, y0: DECK_HEIGHT + height, y1: DECK_HEIGHT + height + thick, color: roof, material: glass ? "glass" : "roof" });
  out.strips.push({ s0, s1, u0: u0 - 0.1, u1: u1 + 0.1, y0: DECK_HEIGHT + height - 0.25, y1: DECK_HEIGHT + height, color: post, material: "steel", detail: true });
  for (const s of along(s1 - s0, spacing, 1.5)) {
    // a post steps aside for a stairwell
    const at = Math.min(s1 - 0.3, Math.max(s0 + 0.3, dodge(holes, s0 + s, 0.25)));
    if (inWell(holes, at, 0.2)) continue;
    for (const u of postU) out.items.push({ s: at, u, y: DECK_HEIGHT + height / 2, ss: 0.4, sy: height, su: 0.4, color: post, material: "column", shape: "cylinder" });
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
  // a lamp steps aside for a stairwell; a bench, a bin or a name board in its place is left out
  const free = (s: number, half: number): boolean => !inWell(holes, s, half);
  deck(kind, length, width, t === "heritage" ? BRICK_PAVING : PAVING, holes, out);
  for (const w of holes) stairs(w, out);
  const ends = along(length, Math.max(24, length - 12), 6);
  for (const s of ends) if (free(s, 1.6)) nameSign(s, fu, out);
  if (t === "concrete") {
    for (const s of along(length, 16, 4)) lamp(dodge(holes, s, 0.4), fu, 4.5, out);
    for (const s of along(length, 24, 12)) if (free(s + 0.7, 1.8)) { bench(s, fu - (kind === "side" ? 0.3 : 0), out); bin(s + 2.2, fu, out); }
  } else if (t === "canopy") {
    const [c0, c1] = coveredRun(length, 0.6);
    if (c1 > c0) canopy(c0, c1, u0 + 0.2, u1, 4.2, [fu], 10, ROOF_GREY, STEEL_GREY, holes, out);
    for (const s of along(length, 18, 4)) if (s < c0 || s > c1) lamp(dodge(holes, s, 0.4), fu, 4.5, out);
    for (const s of along(length, 20, 10)) if (free(s + 0.7, 1.8)) { bench(s, fu - (kind === "side" ? 0.3 : 0), out); bin(s + 2.2, fu, out); }
  } else if (t === "heritage") {
    const [c0, c1] = coveredRun(length, 0.5);
    if (c1 > c0) {
      canopy(c0, c1, u0 + 0.2, u1, 4.6, [fu], 8, TIMBER, IRON_GREEN, holes, out);
      // the dagger-board valance along every edge the canopy reaches
      for (const e of edges(kind, width)) {
        const a = e.u + e.inward * 0.2, b = a + e.inward * 0.12;
        out.strips.push({ s0: c0, s1: c1, u0: Math.min(a, b), u1: Math.max(a, b), y0: DECK_HEIGHT + 3.9, y1: DECK_HEIGHT + 4.6, color: TIMBER_DARK, material: "timber", detail: true });
      }
      for (const s of along(c1 - c0, 8, 4)) {
        out.items.push({ s: c0 + s, u: fu, y: DECK_HEIGHT + 3.6, ss: 0.5, sy: 0.6, su: 0.5, color: LAMP_LIGHT, material: "lamp", detail: true });
      }
    }
    for (const s of along(length, 14, 4)) if (s < c0 || s > c1) lamp(dodge(holes, s, 0.4), fu, 3.8, out);
    for (const s of along(length, 16, 8)) if (free(s, 1.1)) bench(s, fu - (kind === "side" ? 0.4 : 0), out);
  } else {
    // glass shelters: separate glazed waiting shelters along the furniture strip
    for (const s of shelterPositions(length)) {
      if (!free(s, SHELTER_LENGTH / 2)) continue;
      // an island's shelter leaves both lanes clear, however narrow the island
      const half = kind === "side" ? 1.1 : Math.min(1.2, Math.abs(laneUs(kind, width)[0]!.u) - 0.4);
      const su0 = fu - half, su1 = fu + half;
      out.items.push({ s, u: fu, y: DECK_HEIGHT + 2.75, ss: 6, sy: 0.18, su: su1 - su0 + 0.4, color: STEEL_WHITE, material: "roof" });
      out.items.push({ s, u: su1, y: DECK_HEIGHT + 1.35, ss: 6, sy: 2.5, su: 0.08, color: GLASS, material: "glass" });
      for (const ds of [-3, 3]) {
        out.items.push({ s: s + ds, u: fu, y: DECK_HEIGHT + 1.35, ss: 0.08, sy: 2.5, su: su1 - su0, color: GLASS, material: "glass", detail: true });
        out.items.push({ s: s + ds, u: su1, y: DECK_HEIGHT + 1.35, ss: 0.15, sy: 2.7, su: 0.15, color: STEEL_WHITE, material: "column" });
      }
      bench(s, fu, out);
    }
    for (const s of along(length, 15, 4)) lamp(dodge(holes, s + 7.5 <= length - 2 ? s + 7.5 : s, 0.4), fu, 4.8, out);
  }
  // keep every piece inside the platform's own span: nothing hangs over a track,
  for (const st of out.strips) { st.u0 = Math.max(u0, st.u0); st.u1 = Math.min(u1, st.u1); }
  // and nothing stands on an end ramp
  out.items = out.items.filter((it) => it.s - it.ss / 2 >= END_RAMP && it.s + it.ss / 2 <= length - END_RAMP && it.u - it.su / 2 >= u0 - 1e-6 && it.u + it.su / 2 <= u1 + 1e-6);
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

/** The triangles a build draws: 12 a strip or box, 2 x sides + 2 x (sides - 2) a cylinder of 8 sides. */
export function platformTriangles(build: PlatformBuild): number {
  let n = build.strips.length * 12;
  for (const it of build.items) n += it.shape === "cylinder" ? 28 : 12;
  return n;
}

/** The triangle budget of one platform of `length`: 1,000 + 30 a stud (a strip is swept once per path piece in the game, not counted here). */
export function platformBudget(length: number): number {
  return 1000 + 30 * length;
}
