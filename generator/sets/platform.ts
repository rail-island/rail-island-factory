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

/** Where the crowds walk (a lane at u, from s0 to s1) and wait (a rectangle) on one platform. */
export interface PlatformWalkways {
  lanes: Array<{ u: number; s0: number; s1: number }>;
  zones: Array<{ s0: number; s1: number; u0: number; u1: number }>;
}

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

/** The deck, coping, safety line and tactile strip every type shares. */
function deck(kind: PlatformKind, length: number, width: number, surface: Rgb, out: PlatformBuild): void {
  const [u0, u1] = span(kind, width);
  // the level deck between the end ramps, and a concrete ramp down to the track's base at each end
  const d0 = END_RAMP, d1 = length - END_RAMP;
  out.strips.push({ s0: d0, s1: d1, u0, u1, y0: 0, y1: DECK_HEIGHT - 0.05, color: CONCRETE, material: "platform" });
  out.strips.push({ s0: d0, s1: d1, u0: u0 + 0.35, u1: u1 - 0.35, y0: DECK_HEIGHT - 0.06, y1: DECK_HEIGHT, color: surface, material: "platform" });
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
  roof: Rgb, post: Rgb, out: PlatformBuild, glass = false): void {
  const thick = 0.35;
  out.strips.push({ s0, s1, u0, u1, y0: DECK_HEIGHT + height, y1: DECK_HEIGHT + height + thick, color: roof, material: glass ? "glass" : "roof" });
  out.strips.push({ s0, s1, u0: u0 - 0.1, u1: u1 + 0.1, y0: DECK_HEIGHT + height - 0.25, y1: DECK_HEIGHT + height, color: post, material: "steel", detail: true });
  for (const s of along(s1 - s0, spacing, 1.5)) {
    for (const u of postU) out.items.push({ s: s0 + s, u, y: DECK_HEIGHT + height / 2, ss: 0.4, sy: height, su: 0.4, color: post, material: "column", shape: "cylinder" });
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
  deck(kind, length, width, t === "heritage" ? BRICK_PAVING : PAVING, out);
  const ends = along(length, Math.max(24, length - 12), 6);
  for (const s of ends) nameSign(s, fu, out);
  if (t === "concrete") {
    for (const s of along(length, 16, 4)) lamp(s, fu, 4.5, out);
    for (const s of along(length, 24, 12)) { bench(s, fu - (kind === "side" ? 0.3 : 0), out); bin(s + 2.2, fu, out); }
  } else if (t === "canopy") {
    const [c0, c1] = coveredRun(length, 0.6);
    if (c1 > c0) canopy(c0, c1, u0 + 0.2, u1, 4.2, [fu], 10, ROOF_GREY, STEEL_GREY, out);
    for (const s of along(length, 18, 4)) if (s < c0 || s > c1) lamp(s, fu, 4.5, out);
    for (const s of along(length, 20, 10)) { bench(s, fu - (kind === "side" ? 0.3 : 0), out); bin(s + 2.2, fu, out); }
  } else if (t === "heritage") {
    const [c0, c1] = coveredRun(length, 0.5);
    if (c1 > c0) {
      canopy(c0, c1, u0 + 0.2, u1, 4.6, [fu], 8, TIMBER, IRON_GREEN, out);
      // the dagger-board valance along every edge the canopy reaches
      for (const e of edges(kind, width)) {
        const a = e.u + e.inward * 0.2, b = a + e.inward * 0.12;
        out.strips.push({ s0: c0, s1: c1, u0: Math.min(a, b), u1: Math.max(a, b), y0: DECK_HEIGHT + 3.9, y1: DECK_HEIGHT + 4.6, color: TIMBER_DARK, material: "timber", detail: true });
      }
      for (const s of along(c1 - c0, 8, 4)) {
        out.items.push({ s: c0 + s, u: fu, y: DECK_HEIGHT + 3.6, ss: 0.5, sy: 0.6, su: 0.5, color: LAMP_LIGHT, material: "lamp", detail: true });
      }
    }
    for (const s of along(length, 14, 4)) if (s < c0 || s > c1) lamp(s, fu, 3.8, out);
    for (const s of along(length, 16, 8)) bench(s, fu - (kind === "side" ? 0.4 : 0), out);
  } else {
    // glass shelters: separate glazed waiting shelters along the furniture strip
    for (const s of along(length, 30, 12)) {
      const half = kind === "side" ? 1.1 : 1.2;
      const su0 = fu - half, su1 = fu + half;
      out.items.push({ s, u: fu, y: DECK_HEIGHT + 2.75, ss: 6, sy: 0.18, su: su1 - su0 + 0.4, color: STEEL_WHITE, material: "roof" });
      out.items.push({ s, u: su1, y: DECK_HEIGHT + 1.35, ss: 6, sy: 2.5, su: 0.08, color: GLASS, material: "glass" });
      for (const ds of [-3, 3]) {
        out.items.push({ s: s + ds, u: fu, y: DECK_HEIGHT + 1.35, ss: 0.08, sy: 2.5, su: su1 - su0, color: GLASS, material: "glass", detail: true });
        out.items.push({ s: s + ds, u: su1, y: DECK_HEIGHT + 1.35, ss: 0.15, sy: 2.7, su: 0.15, color: STEEL_WHITE, material: "column" });
      }
      bench(s, fu, out);
    }
    for (const s of along(length, 15, 4)) lamp(s + 7.5 <= length - 2 ? s + 7.5 : s, fu, 4.8, out);
  }
  // keep every piece inside the platform's own span: nothing hangs over a track,
  for (const st of out.strips) { st.u0 = Math.max(u0, st.u0); st.u1 = Math.min(u1, st.u1); }
  // and nothing stands on an end ramp
  out.items = out.items.filter((it) => it.s - it.ss / 2 >= END_RAMP && it.s + it.ss / 2 <= length - END_RAMP && it.u - it.su / 2 >= u0 - 1e-6 && it.u + it.su / 2 <= u1 + 1e-6);
  return out;
}

/** Where a lane ends: on the level deck, past the end ramp. */
const LANE_END = END_RAMP + 0.5;

/**
 * Where the crowds walk and wait on a platform: a lane along every edge, in the clear
 * band between the tactile strip and the furniture, and a waiting zone beside it along
 * the platform's middle.
 */
export function walkways(type: string, kind: PlatformKind, length: number, width: number): PlatformWalkways {
  // every type keeps the same furniture strip, so the lanes depend on the type only through its width
  void resolveType(type);
  const out: PlatformWalkways = { lanes: [], zones: [] };
  const furniture = furnitureU(kind, width);
  for (const e of edges(kind, width)) {
    const near = e.u + e.inward * 1.5;
    const far = kind === "side" ? furniture - 0.8 : furniture - e.inward * 0.9;
    const a = Math.min(near, far), b = Math.max(near, far);
    if (b - a < 0.4) {
      out.lanes.push({ u: near, s0: LANE_END, s1: Math.max(LANE_END, length - LANE_END) });
      continue;
    }
    out.lanes.push({ u: (a + b) / 2, s0: LANE_END, s1: Math.max(LANE_END, length - LANE_END) });
    out.zones.push({ s0: Math.min(length / 2, 4), s1: Math.max(length / 2, length - 4), u0: a, u1: b });
  }
  return out;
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
