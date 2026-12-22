// The road types (docs/models/sets.md): a road's full cross-section -- its deck width,
// the strip either side (a gravel shoulder, a raised sidewalk behind its kerb), the
// carriageway's surface, its painted lines, a boulevard's median, the tram tracks
// embedded in it and their offsets, where a vehicle drives, the terrain bands it
// flattens and stands on, and the tightest curve it may turn.
//
// A type is FIVE choices (RoadSpec): a kind, a width (the roadway's, narrow or wide), a
// sidewalk size where the kind has sidewalks, a surface and tram or not. KINDS
// says which go together and `crossSection` is the one place that turns a choice into
// numbers. TYPE_META holds the cross-sections of the ten ids old saved maps store. The
// game reads both; its routing, junctions, tile batching and terrain flattening stay
// its own.
//
// Pure data and functions, no imports: bundled into export/sets/roadType.js.

type Rgb = [number, number, number];

export type RoadKind = "road" | "street" | "boulevard" | "pedestrian" | "track" | "tramway";
/** The roadway: one lane or two (the sidewalks are a choice of their own). */
export type RoadWidth = "narrow" | "wide";
/** How broad the sidewalk on each side is (SIDEWALKS). */
export type RoadSidewalk = "narrow" | "normal" | "wide" | "promenade";
export type RoadSurface = "asphalt" | "paved" | "gravel";

/** One road type as saved maps store it. */
export interface RoadSpec {
  kind: RoadKind;
  width: RoadWidth;
  /** Only on the kinds that take one (KINDS): absent on a country road, a track and a tramway. */
  sidewalk?: RoadSidewalk;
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
  /** The sidewalk sizes, narrowest first (the default is DEFAULT_SIDEWALK); [] for a kind without sidewalks. */
  sidewalks: RoadSidewalk[];
  surfaces: RoadSurface[];
  /** Whether it may carry tram track: false never, true always, "either" the player's choice. */
  tram: boolean | "either";
}

/** Studs of sidewalk on EACH side: about 1, 2.3, 3.7 and 5 m. */
export const SIDEWALKS: Record<RoadSidewalk, number> = { narrow: 1.4, normal: 3.4, wide: 5.4, promenade: 7.4 };
const SIZES = Object.keys(SIDEWALKS) as RoadSidewalk[];
/** The size a street has unless something else is asked for. */
export const DEFAULT_SIDEWALK: RoadSidewalk = "normal";

/** Every kind, in picker order. */
export const KINDS: Record<RoadKind, RoadKindData> = {
  road: { widths: ["narrow", "wide"], sidewalks: [], surfaces: ["asphalt", "paved"], tram: "either" },
  street: { widths: ["narrow", "wide"], sidewalks: SIZES, surfaces: ["asphalt", "paved"], tram: "either" },
  boulevard: { widths: ["wide"], sidewalks: SIZES, surfaces: ["asphalt", "paved"], tram: "either" },
  pedestrian: { widths: ["narrow", "wide"], sidewalks: SIZES, surfaces: ["paved"], tram: "either" },
  track: { widths: ["narrow"], sidewalks: [], surfaces: ["gravel"], tram: false },
  tramway: { widths: ["narrow", "wide"], sidewalks: [], surfaces: ["gravel"], tram: true },
};

const NARROW = 8;
const WIDE = 16;
/** A road's gravel shoulder; what a road's 8 / 16 studs leave beside its carriageway. */
const SHOULDER = 1.4;
const SIDEWALK_RISE = 0.2;
const SHOULDER_RISE = -0.15;
/** A boulevard between its sidewalks: lane, median, lane. */
const BOULEVARD_ROADWAY = 21.2;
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

/** A width without the float dust of its parts. */
const studs = (v: number): number => Math.round(v * 1e6) / 1e6;

/** Whether a kind takes this width, surface and tram choice. */
export function isValidSpec(s: RoadSpec): boolean {
  const k = KINDS[s.kind];
  return k !== undefined && k.widths.includes(s.width) && (k.sidewalks.length > 0 ? k.sidewalks.includes(s.sidewalk!) : s.sidewalk === undefined) && k.surfaces.includes(s.surface)
    && typeof s.tram === "boolean" && (k.tram === "either" || k.tram === s.tram);
}

/** Every valid type, in picker order. */
export function allSpecs(): RoadSpec[] {
  return (Object.keys(KINDS) as RoadKind[]).flatMap((kind) => {
    const k = KINDS[kind];
    const sizes: { sidewalk?: RoadSidewalk }[] = k.sidewalks.length > 0 ? k.sidewalks.map((sidewalk) => ({ sidewalk })) : [{}];
    return k.widths.flatMap((width) => sizes.flatMap((size) => k.surfaces.flatMap((surface) =>
      (k.tram === "either" ? [false, true] : [k.tram]).map((tram) => ({ kind, width, ...size, surface, tram })))));
  });
}

/** The cross-section of one road type. */
export function crossSection(s: RoadSpec): RoadTypeData {
  const wide = s.width === "wide";
  // the roadway is the one between a country road's shoulders, whatever the sidewalks add
  const walk = SIDEWALKS[s.sidewalk ?? DEFAULT_SIDEWALK];
  const street = studs((wide ? WIDE : NARROW) - 2 * SHOULDER + 2 * walk);
  const asphalt = s.surface === "asphalt";
  const surface = asphalt ? ASPHALT : PAVED;
  const flush = (width: number, strip: { texture: string; color: Rgb }, rise: number): RoadTypeData["shoulder"] =>
    ({ width, texture: strip.texture, color: strip.color, rise, kerb: null });
  const sidewalk: RoadTypeData["shoulder"] = { width: walk, texture: "sidewalk", color: PAVING, rise: SIDEWALK_RISE, kerb: KERB };
  const of = (width: number, part: Pick<RoadTypeData, "shoulder"> & Partial<RoadTypeData>): RoadTypeData => ({
    width, wide, surface, centerLine: null, edgeLine: null, median: null, crossings: false,
    laneOffset: wide ? LANE : 0, speedLimitKmh: null,
    tramTracks: s.tram ? (wide ? [-LANE, LANE] : [0]) : [],
    trackOnly: false,
    corridorHalf: width / 2 + CORRIDOR_APRON,
    requiredHalf: width / 2 + REQUIRED_APRON,
    // never tighter than its own half-width: the inner edge of the deck would fold over
    minArcRadius: Math.max(wide ? 10 : 5, width / 2),
    ...part,
  });
  switch (s.kind) {
    case "street":
      return of(street, {
        shoulder: sidewalk,
        centerLine: wide && asphalt && !s.tram ? CENTER_LINE : null,
        crossings: asphalt,
      });
    case "boulevard":
      return of(studs(BOULEVARD_ROADWAY + 2 * walk), {
        shoulder: sidewalk,
        median: { width: MEDIAN, texture: GRASS.texture, color: GRASS.color, rise: s.tram ? 0 : SIDEWALK_RISE, kerb: KERB, trees: !s.tram },
        crossings: asphalt,
        laneOffset: (BOULEVARD_ROADWAY / 2 + MEDIAN / 2) / 2,
        tramTracks: s.tram ? [-MEDIAN_TRACK, MEDIAN_TRACK] : [],
        minArcRadius: 20,
      });
    case "pedestrian":
      // no kerb: the same setts from facade to facade, so the size only sets the total width
      return of(street, { shoulder: flush(SHOULDER, SETTS, 0), surface: SETTS, speedLimitKmh: WALKING_PACE });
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
