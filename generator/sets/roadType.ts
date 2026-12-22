// The road types (docs/models/sets.md): a road's full cross-section -- its deck width,
// the strip either side (a gravel shoulder, a raised sidewalk behind its kerb), the
// carriageway's surface, its painted lines, a boulevard's median, the tram tracks
// embedded in it and their offsets, where a vehicle drives, the terrain bands it
// flattens and stands on, and the tightest curve it may turn.
//
// A type is FOUR choices (RoadSpec): a kind, a width, a surface and tram or not. KINDS
// says which go together and `crossSection` is the one place that turns a choice into
// numbers. TYPE_META holds the cross-sections of the ten ids old saved maps store. The
// game reads both; its routing, junctions, tile batching and terrain flattening stay
// its own.
//
// Pure data and functions, no imports: bundled into export/sets/roadType.js.

type Rgb = [number, number, number];

export type RoadKind = "road" | "street" | "boulevard" | "pedestrian" | "track" | "tramway";
/** The total width: 8 / 16 studs for the compact ones, 12 / 20 for a street's narrow / wide. */
export type RoadWidth = "compactNarrow" | "compactWide" | "narrow" | "wide";
export type RoadSurface = "asphalt" | "paved" | "gravel";

/** One road type as saved maps store it. */
export interface RoadSpec {
  kind: RoadKind;
  width: RoadWidth;
  surface: RoadSurface;
  tram: boolean;
}

/** One road type's cross-section, in studs. */
export interface RoadTypeData {
  /** Deck width, edge to edge, the strips either side included. */
  width: number;
  /** Two lanes, one each way. */
  wide: boolean;
  /**
   * The strip either side of the carriageway: what it is paved with, how far its top
   * stands over the carriageway's (negative: below), and a raised one's kerb stone.
   */
  shoulder: { width: number; texture: string; color: Rgb; rise: number; kerb: { width: number; color: Rgb } | null };
  /** The carriageway's surface (a tram-only track: its ballast bed). */
  surface: { texture: string; color: Rgb };
  /** The dashed centre line, or null where there is none. */
  centerLine: { width: number; dash: number; gap: number; color: Rgb } | null;
  /** The solid line along each edge of the carriageway, `inset` studs inside it. */
  edgeLine: { width: number; inset: number; color: Rgb } | null;
  /** The strip between a boulevard's carriageways, behind kerbs of its own. */
  median: { width: number; texture: string; color: Rgb; rise: number; kerb: { width: number; color: Rgb }; trees: boolean } | null;
  /** Zebra crossings and stop lines are painted at its junctions. */
  crossings: boolean;
  /** Where a vehicle drives: studs right of the centreline, 0 on a single lane. */
  laneOffset: number;
  /** The most a vehicle may drive on it, or null for its own top speed. */
  speedLimitKmh: number | null;
  /** Tram track centrelines, signed right of the way's direction; [] without rails. */
  tramTracks: number[];
  /** No drivable surface: a tram-only corridor buses never route over. */
  trackOnly: boolean;
  /** Half-widths of the terrain corridor the road flattens and of the band it stands on. */
  corridorHalf: number;
  requiredHalf: number;
  /** Tightest arc radius it may be built with. */
  minArcRadius: number;
}

/** What a kind may be combined with, each list in picker order (its first entry is the default). */
export interface RoadKindData {
  widths: RoadWidth[];
  surfaces: RoadSurface[];
  /** Whether it may carry tram track: false never, true always, "either" the player's choice. */
  tram: boolean | "either";
}

/** Every kind, in picker order. */
export const KINDS: Record<RoadKind, RoadKindData> = {
  road: { widths: ["narrow", "wide"], surfaces: ["asphalt", "paved"], tram: "either" },
  street: { widths: ["narrow", "wide", "compactNarrow", "compactWide"], surfaces: ["asphalt", "paved"], tram: "either" },
  boulevard: { widths: ["wide"], surfaces: ["asphalt", "paved"], tram: "either" },
  pedestrian: { widths: ["narrow", "wide", "compactNarrow", "compactWide"], surfaces: ["paved"], tram: "either" },
  track: { widths: ["narrow"], surfaces: ["gravel"], tram: false },
  tramway: { widths: ["narrow", "wide"], surfaces: ["gravel"], tram: true },
};

const NARROW = 8;
const WIDE = 16;
/** A road's gravel shoulder; what a road's 8 / 16 studs leave beside its carriageway. */
const SHOULDER = 1.4;
/** A street's sidewalk, about 2.3 m, beside the carriageway of the road as wide. */
const SIDEWALK = 3.4;
/** The compact wide street's: 16 studs in all, so its carriageway gives up a little. */
const COMPACT_WIDE_SIDEWALK = 2;
const SIDEWALK_RISE = 0.2;
const SHOULDER_RISE = -0.15;
/** A boulevard: sidewalk, lane, median, lane, sidewalk. */
const BOULEVARD = 28;
const MEDIAN = 10;
const PAVING: Rgb = [168, 166, 160];
const KERB: { width: number; color: Rgb } = { width: 0.3, color: [196, 194, 187] };
const ASPHALT = { texture: "asphalt", color: [60, 60, 64] as Rgb };
const PAVED = { texture: "cobblestone", color: [120, 116, 108] as Rgb };
const GRAVEL = { texture: "gravel", color: [168, 164, 156] as Rgb };
const GRIT = { texture: "gravel", color: [142, 134, 120] as Rgb };
const DIRT = { texture: "dirt", color: [134, 112, 84] as Rgb };
const GRASS = { texture: "verge", color: [92, 120, 62] as Rgb };
const SETTS = { texture: "sidewalk", color: [158, 150, 138] as Rgb };
const LINE: Rgb = [235, 235, 225];
const CENTER_LINE = { width: 0.5, dash: 4, gap: 4, color: LINE };
const EDGE_LINE = { width: 0.22, inset: 0.3, color: LINE };
/** A double tram line's tracks: the wide road's lane centres. */
const LANE = WIDE / 4;
/** ...and the two in a boulevard's median, side by side. */
const MEDIAN_TRACK = 3;
/** A pedestrian zone's limit. */
const WALKING_PACE = 20;
// the terrain bands: the deck's half-width plus the aprons every way type leaves
const CORRIDOR_APRON = 4;
const REQUIRED_APRON = 2;

const TOTAL: Record<RoadWidth, number> = { compactNarrow: 8, compactWide: 16, narrow: 12, wide: 20 };

/** Whether a kind takes this width, surface and tram choice. */
export function isValidSpec(s: RoadSpec): boolean {
  const k = KINDS[s.kind];
  return k !== undefined && k.widths.includes(s.width) && k.surfaces.includes(s.surface)
    && typeof s.tram === "boolean" && (k.tram === "either" || k.tram === s.tram);
}

/** Every valid type, in picker order. */
export function allSpecs(): RoadSpec[] {
  return (Object.keys(KINDS) as RoadKind[]).flatMap((kind) => {
    const k = KINDS[kind];
    return k.widths.flatMap((width) => k.surfaces.flatMap((surface) =>
      (k.tram === "either" ? [false, true] : [k.tram]).map((tram) => ({ kind, width, surface, tram }))));
  });
}

/** The cross-section of one road type. */
export function crossSection(s: RoadSpec): RoadTypeData {
  const wide = s.width === "wide" || s.width === "compactWide";
  const asphalt = s.surface === "asphalt";
  const surface = asphalt ? ASPHALT : PAVED;
  const flush = (width: number, strip: { texture: string; color: Rgb }, rise: number): RoadTypeData["shoulder"] =>
    ({ width, texture: strip.texture, color: strip.color, rise, kerb: null });
  const sidewalk = (width: number): RoadTypeData["shoulder"] =>
    ({ width, texture: "sidewalk", color: PAVING, rise: SIDEWALK_RISE, kerb: KERB });
  const of = (width: number, part: Pick<RoadTypeData, "shoulder"> & Partial<RoadTypeData>): RoadTypeData => ({
    width, wide, surface, centerLine: null, edgeLine: null, median: null, crossings: false,
    laneOffset: wide ? LANE : 0, speedLimitKmh: null,
    tramTracks: s.tram ? (wide ? [-LANE, LANE] : [0]) : [],
    trackOnly: false,
    corridorHalf: width / 2 + CORRIDOR_APRON,
    requiredHalf: width / 2 + REQUIRED_APRON,
    minArcRadius: wide ? 10 : 5,
    ...part,
  });
  switch (s.kind) {
    case "street":
      return of(TOTAL[s.width], {
        shoulder: sidewalk(s.width === "compactNarrow" ? SHOULDER : s.width === "compactWide" ? COMPACT_WIDE_SIDEWALK : SIDEWALK),
        centerLine: wide && asphalt && !s.tram ? CENTER_LINE : null,
        crossings: asphalt,
      });
    case "boulevard":
      return of(BOULEVARD, {
        shoulder: sidewalk(SIDEWALK),
        median: { width: MEDIAN, texture: GRASS.texture, color: GRASS.color, rise: s.tram ? 0 : SIDEWALK_RISE, kerb: KERB, trees: !s.tram },
        crossings: asphalt,
        laneOffset: (BOULEVARD / 2 - SIDEWALK + MEDIAN / 2) / 2,
        tramTracks: s.tram ? [-MEDIAN_TRACK, MEDIAN_TRACK] : [],
        minArcRadius: 20,
      });
    case "pedestrian":
      // no kerb: the same setts from facade to facade
      return of(TOTAL[s.width], { shoulder: flush(SHOULDER, SETTS, 0), surface: SETTS, speedLimitKmh: WALKING_PACE });
    case "track":
      return of(NARROW, { shoulder: flush(SHOULDER, GRASS, SHOULDER_RISE), surface: DIRT });
    case "tramway":
      return of(wide ? WIDE : NARROW, { shoulder: flush(SHOULDER, GRAVEL, SHOULDER_RISE), surface: GRAVEL, trackOnly: true });
    default:
      return of(wide ? WIDE : NARROW, {
        shoulder: flush(SHOULDER, GRIT, SHOULDER_RISE),
        centerLine: wide && asphalt && !s.tram ? CENTER_LINE : null,
        edgeLine: asphalt ? EDGE_LINE : null,
      });
  }
}

/** The types old saved maps name by an id, as what each one is. */
export const LEGACY: Record<string, RoadSpec> = {
  narrow_asphalt: { kind: "road", width: "narrow", surface: "asphalt", tram: false },
  narrow_paved: { kind: "road", width: "narrow", surface: "paved", tram: false },
  wide_asphalt: { kind: "road", width: "wide", surface: "asphalt", tram: false },
  wide_paved: { kind: "road", width: "wide", surface: "paved", tram: false },
  narrow_asphalt_tram: { kind: "road", width: "narrow", surface: "asphalt", tram: true },
  wide_asphalt_tram: { kind: "road", width: "wide", surface: "asphalt", tram: true },
  narrow_paved_tram: { kind: "road", width: "narrow", surface: "paved", tram: true },
  wide_paved_tram: { kind: "road", width: "wide", surface: "paved", tram: true },
  tram_single: { kind: "tramway", width: "narrow", surface: "gravel", tram: true },
  tram_double: { kind: "tramway", width: "wide", surface: "gravel", tram: true },
};

export const TYPE_META: Record<string, RoadTypeData> = Object.fromEntries(Object.entries(LEGACY).map(([id, s]) => [id, crossSection(s)]));
