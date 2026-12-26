// The set registry (docs/models/sets.md): every content set the factory owns
// besides the models -- the game's structure types, rail and road types, block
// types, catenary styles -- with its frozen ids, picker order, retired aliases
// and English names. The game derives its pickers, collection lists, gating
// lists, tool-pref validation and type unions from what this exports
// (sets.meta.json files, setsExport.ts), and stores these ids in saved maps, D1
// collection keys and simulations: NEVER rename a shipped id; retire it with an
// alias instead.
//
// English names and descriptions live here and are the source of the exported
// text (text.ts); the other 13 languages are in text/<code>.json.
//
// No node: imports: the site may import types from here.

/** The collection kinds of the game (its Rewards.ts StructureKind). */
export type StructureKind = "station" | "bridge" | "busStop" | "roadStation" | "cableCarStation" | "airport" | "port" | "dam" | "platform" | "metroStation" | "cityWall";

export type SetName =
  | "blockType" | "busStop" | "cableCarStation" | "port" | "airport" | "decoration" | "tunnelPortal"
  | "railType" | "roadType" | "dam" | "station" | "roadStation" | "bridge" | "catenaryStyle" | "platform" | "metroStation" | "cityWall"
  | "cityStyle";

/** One type of a set: the id saved maps store, its English name and description. */
export interface SetType {
  id: string;
  label: string;
  description?: string;
}

/** A named group of types the game's picker shows together (road families). */
export interface SetGroup {
  id: string;
  label: string;
  description?: string;
  types: string[];
}

/** One value of a choice a type is composed of (a road type's kind, width, surface, tram). */
export interface SetOption {
  id: string;
  label: string;
  description?: string;
}

export interface SetDef {
  set: SetName;
  /** The game's collection kind when a type of this set is a collectible reward. */
  collectible?: StructureKind;
  /** The spec phase that moves the set's definitions into the factory (docs/specs/2026-10-23-...). */
  phase: number;
  /**
   * Whether the set's definitions live in the factory yet. Until they do, the
   * game's own code draws the types, so the ids are frozen to the game's list
   * (test/sets.test.ts refuses a new one).
   */
  landed: boolean;
  /** What an unknown stored id draws as, after the retired aliases. */
  defaultId: string;
  /** Old id -> the shipped id it now draws as. */
  retired: Record<string, string>;
  /** In picker order. */
  types: SetType[];
  groups?: SetGroup[];
  /** Names for the choices the game's picker composes a type from. */
  options?: SetOption[];
}

export const SETS: readonly SetDef[] = [
  {
    set: "blockType",
    phase: 2,
    landed: true,
    defaultId: "street",
    // the fifteen types before the archetypes (2026-10-24); each is read with the
    // block parameters blockType.ts's RETIRED_PARAMS gives it
    retired: {
      village: "houses", village_red: "houses", comm_classic: "street", comm_large: "street",
      comm_small: "street", comm_low: "street", comm_oldtown: "street", comm_street: "street",
      comm_tenement: "street", skyscraper_a: "highrise", skyscraper_b: "highrise", industry: "industrial",
      tower: "towerblock", historical: "landmark",
    },
    types: [
      { id: "houses", label: "Houses",
        description: "Detached village and suburban houses standing apart in their gardens." },
      { id: "street", label: "Street block",
        description: "Shops and town houses lining the street, from a joint between them to wall to wall." },
      { id: "highrise", label: "High-rise",
        description: "Office and apartment towers on a paved block." },
      { id: "industrial", label: "Industry",
        description: "Factories, sheds and tanks on concrete yards, with a few shop fronts." },
      { id: "towerblock", label: "Tower block",
        description: "A tower in the middle of the block, ringed by shop fronts." },
      { id: "panel_estate", label: "Housing estate",
        description: "Prefabricated panel houses and tower blocks standing apart in open greenery." },
      { id: "old_town", label: "Historic centre",
        description: "Narrow burgher houses wall to wall round a town square: tall street gables over arcades and shop fronts." },
      { id: "landmark", label: "Landmark",
        description: "One historical building filling the whole block: a church, a castle, a palace." },
    ],
  },
  {
    set: "cityStyle",
    phase: 2,
    landed: true,
    defaultId: "historic",
    retired: {},
    types: [
      { id: "rural", label: "Rural",
        description: "Houses in their gardens round a church, a few shops on the main street and old buildings." },
      { id: "garden", label: "Garden city",
        description: "Open, green and low: houses and estates in greenery, shops along the streets." },
      { id: "historic", label: "Historic",
        description: "A historic centre of burgher houses round the square, shop streets and landmarks." },
      { id: "modern", label: "Modern",
        description: "Office towers by the centre, long shop streets and housing estates, built new and tall." },
      { id: "industrial", label: "Industrial",
        description: "Factories and yards at the edge of town, workers' estates and busy shop streets." },
    ],
  },
  {
    set: "busStop",
    collectible: "busStop",
    phase: 3,
    landed: true,
    defaultId: "shelter",
    retired: {},
    types: [
      { id: "shelter", label: "Glass shelter",
        description: "A steel and glass shelter with a timber bench and a timetable." },
      { id: "canopy", label: "Covered stop",
        description: "A spacious canopy with timber seating and a departure display." },
      { id: "historic", label: "Historic cast-iron stop",
        description: "Green cast-iron posts, an arched glass roof and a wooden bench." },
      { id: "walled", label: "Waiting room stop",
        description: "A small whitewashed waiting room under a tiled roof: a stone-framed doorway, a window to sit in and a bench inside." },
      { id: "cargo", label: "Cargo loading stop",
        description: "A steel canopy over crates on pallets behind striped bollards, made for trucks and cargo." },
      { id: "pole", label: "Stop pole",
        description: "A pole with a stop sign and a timetable, without a shelter." },
    ],
  },
  {
    set: "cableCarStation",
    collectible: "cableCarStation",
    phase: 3,
    landed: true,
    defaultId: "open_gantry",
    retired: {},
    types: [
      { id: "open_gantry", label: "Open gantry" },
      { id: "alpine_chalet", label: "Alpine chalet" },
      { id: "glass_modern", label: "Glass modern" },
      { id: "concrete_drive", label: "Concrete drive-house" },
    ],
  },
  {
    set: "port",
    collectible: "port",
    phase: 3,
    landed: true,
    defaultId: "wooden_jetty",
    retired: {},
    types: [
      { id: "wooden_jetty", label: "Wooden jetty",
        description: "Timber piers on driven piles, with lamps along the quay. The plain harbour." },
      { id: "concrete_quay", label: "Concrete quay",
        description: "Broad concrete molos with mooring bollards and a gantry crane over the quay." },
      { id: "passenger_terminal", label: "Passenger terminal",
        description: "A concrete harbour with a glazed terminal hall behind the quay and a canopy over the gangways." },
      { id: "river_jetty", label: "River jetty",
        description: "A timber wharf lying along the bank. Ships tie up alongside and carry on the way they came." },
      { id: "river_quay", label: "River quay",
        description: "A concrete wharf along the bank with bollards and a crane. Longer quays berth more ships end to end." },
      { id: "river_terminal", label: "River terminal",
        description: "A wharf along the bank with a glazed hall behind it, for river packets calling in town." },
    ],
  },
  {
    set: "airport",
    collectible: "airport",
    phase: 3,
    landed: true,
    defaultId: "regional",
    retired: {},
    types: [
      { id: "grass_field", label: "Grass airfield",
        description: "A mown strip with a timber clubhouse and an open hangar. No paint, no lights." },
      { id: "regional", label: "Regional airport",
        description: "Asphalt runways with centreline paint and edge lights, a terminal hall and a control tower." },
      { id: "international", label: "International hub",
        description: "Concrete runways, a tall control tower and jet bridges at every stand." },
      { id: "heliport", label: "Heliport",
        description: "Helipads and a small operations building, with no runway. Only helicopters land here." },
    ],
  },
  {
    set: "decoration",
    phase: 4,
    landed: true,
    defaultId: "fence",
    retired: {},
    types: [
      { id: "trees", label: "Tree alley" },
      { id: "wall", label: "Anti-sound wall" },
      { id: "fence", label: "Fence" },
      { id: "guardrail", label: "Guardrail" },
      { id: "gallery", label: "Alpine gallery" },
      { id: "street_lamp", label: "Street lamps" },
      { id: "street_tree", label: "Trees in pits" },
    ],
  },
  {
    set: "tunnelPortal",
    phase: 4,
    landed: true,
    defaultId: "stone",
    retired: {},
    types: [
      { id: "stone", label: "Stone Tunnel",
        description: "Masonry portals and a segmented oval stone lining bored through a hill." },
    ],
  },
  {
    set: "railType",
    phase: 4,
    landed: true,
    defaultId: "wooden_sleepers",
    retired: {},
    types: [
      { id: "wooden_sleepers", label: "Wooden sleepers",
        description: "Classic rails with wooden sleepers." },
      { id: "concrete_sleepers", label: "Concrete sleepers",
        description: "Modern rails with light concrete sleepers." },
      { id: "concrete_sleepers_wire", label: "Electric",
        description: "Concrete sleepers with overhead electric wires on long segments." },
    ],
  },
  {
    set: "roadType",
    phase: 4,
    landed: true,
    defaultId: "narrow_asphalt",
    retired: {},
    types: [
      { id: "narrow_asphalt", label: "Narrow asphalt",
        description: "Single-lane asphalt road." },
      { id: "narrow_paved", label: "Narrow paved",
        description: "Single-lane cobblestone road." },
      { id: "wide_asphalt", label: "Wide asphalt",
        description: "Two-lane asphalt road with center line." },
      { id: "wide_paved", label: "Wide paved",
        description: "Two-lane cobblestone road." },
      { id: "narrow_asphalt_tram", label: "Narrow asphalt with tram",
        description: "Single-lane asphalt road with one embedded tram track." },
      { id: "wide_asphalt_tram", label: "Wide asphalt with tram",
        description: "Two-lane asphalt road with two embedded tram tracks." },
      { id: "narrow_paved_tram", label: "Narrow paved with tram",
        description: "Single-lane cobblestone road with one embedded tram track." },
      { id: "wide_paved_tram", label: "Wide paved with tram",
        description: "Two-lane cobblestone road with two embedded tram tracks." },
      { id: "tram_single", label: "Tram track",
        description: "Single tram track on ballast with wooden sleepers." },
      { id: "tram_double", label: "Double tram track",
        description: "Two tram tracks on ballast with wooden sleepers." },
    ],
    groups: [
      { id: "asphalt", label: "Asphalt", description: "Plain asphalt road.", types: ["narrow_asphalt","wide_asphalt"] },
      { id: "paved", label: "Paved", description: "Cobblestone road.", types: ["narrow_paved","wide_paved"] },
      { id: "asphalt_tram", label: "Asphalt with tram", description: "Asphalt road with embedded tram track(s).", types: ["narrow_asphalt_tram","wide_asphalt_tram"] },
      { id: "paved_tram", label: "Paved with tram", description: "Cobblestone road with embedded tram track(s).", types: ["narrow_paved_tram","wide_paved_tram"] },
      { id: "tram", label: "Tram track only", description: "Tram track on ballast, with no road surface.", types: ["tram_single","tram_double"] },
    ],
    options: [
      { id: "kind_road", label: "Road", description: "A country road with a gravel shoulder; asphalt has white lines along its edges." },
      { id: "kind_street", label: "Street", description: "A city street with raised sidewalks, kerbs and zebra crossings." },
      { id: "kind_boulevard", label: "Boulevard", description: "A broad avenue with a green median for trees or a tram line." },
      { id: "kind_pedestrian", label: "Pedestrian zone", description: "Paving from wall to wall. Buses, trucks and trams pass at 20 km/h." },
      { id: "kind_track", label: "Dirt track", description: "A narrow farm track with wheel ruts and grass down the middle." },
      { id: "kind_tramway", label: "Tram track only", description: "Tram track on ballast, with no road surface." },
      { id: "width_narrow", label: "Narrow" },
      { id: "width_wide", label: "Wide" },
      { id: "sidewalk_narrow", label: "Narrow" },
      { id: "sidewalk_normal", label: "Normal" },
      { id: "sidewalk_wide", label: "Wide" },
      { id: "sidewalk_promenade", label: "Promenade" },
      { id: "surface_asphalt", label: "Asphalt" },
      { id: "surface_paved", label: "Paved" },
      { id: "surface_gravel", label: "Gravel" },
      { id: "tram_yes", label: "With tram" },
      { id: "tram_no", label: "Without tram" },
    ],
  },
  {
    set: "dam",
    collectible: "dam",
    phase: 4,
    landed: true,
    defaultId: "concrete",
    retired: {"arch":"concrete"},
    types: [
      { id: "concrete", label: "Concrete dam",
        description: "A hydroelectric dam with a service bridge; water passes through an unseen power plant" },
      { id: "concrete-lock", label: "Concrete dam with lock",
        description: "A concrete dam with a closed lock chamber for the two smaller ferries" },
      { id: "weir", label: "Weir",
        description: "A waterfall over the downstream river channel, with simple concrete walls on either side" },
      { id: "weir-lock", label: "Weir with lock",
        description: "A weir with a closed lock chamber for the two smaller ferries" },
      { id: "stone", label: "Stone dam with towers",
        description: "A masonry overflow dam whose arcaded roadway carries turreted towers over the falling water" },
    ],
  },
  {
    set: "station",
    collectible: "station",
    phase: 5,
    landed: true,
    defaultId: "platforms_only",
    retired: {"platforms_with_roof":"platforms_only"},
    types: [
      { id: "platforms_only", label: "Platforms only",
        description: "Bare concrete platforms with edge trim and safety lines, tracks side by side." },
      { id: "platforms_shared", label: "Island platforms",
        description: "Tracks in pairs with a wide roofed island between them, platforms only around each pair." },
      { id: "arch_shed", label: "Arched train shed",
        description: "Glass barrel vault on steel ribs and brick piers, one vault over every pair of tracks." },
      { id: "cantilever_wings", label: "Cantilever wings",
        description: "Steel masts on every platform carrying white wings over the pairs, with a glazed daylight slot." },
      { id: "concourse", label: "Overhead concourse",
        description: "Glazed footbridge across every track, stair towers on the outer platforms and low canopies." },
      { id: "village_depot", label: "Village depot",
        description: "Brick station house behind a wide tiled awning, with lamps, benches and a picket fence." },
      { id: "heritage_canopy", label: "Heritage umbrella canopy",
        description: "Gabled timber canopy per platform on cast-iron posts, with a scalloped valance and hanging lamps." },
      { id: "grand_terminus", label: "Grand terminus",
        description: "One glazed vault over every track on stone piers, with monumental clock facades at both ends." },
    ],
  },
  {
    set: "roadStation",
    collectible: "roadStation",
    phase: 5,
    landed: true,
    defaultId: "open_bays",
    retired: {},
    types: [
      { id: "open_bays", label: "Open bays",
        description: "Concrete islands between the stands with numbered bays and simple post shelters." },
      { id: "sawtooth_canopy", label: "Sawtooth canopy",
        description: "A folded steel canopy over every island, with benches and departure boards." },
      { id: "terminal_hall", label: "Terminal hall",
        description: "One high glazed roof over every stand, with a clock tower at the entrance." },
      { id: "gravel_yard", label: "Truck yard",
        description: "A plain paved yard with floodlight masts and a site office portacabin." },
      { id: "loading_docks", label: "Loading docks",
        description: "Raised docks along every stand with roll-up doors in a warehouse wall." },
      { id: "logistics_hub", label: "Logistics hub",
        description: "A cross-dock canopy over the stands, an entry gantry, container stacks and a weighbridge kiosk." },
    ],
  },
  {
    set: "bridge",
    collectible: "bridge",
    phase: 6,
    landed: true,
    defaultId: "beam",
    // merged into a type with a parameter: bridge.ts RETIRED_TYPES gives the values each stands for
    retired: {"brick_arch":"stone_arch","network_arch":"tied_arch","cable_stayed_y":"cable_stayed","box_girder":"beam","plate_girder":"beam"},
    types: [
      { id: "beam", label: "Beam Bridge",
        description: "A flat deck on piers, carried by concrete beams, a concrete box girder or deep steel plate girders." },
      { id: "truss", label: "Truss Bridge",
        description: "Concrete deck with steel side trusses in a Pratt triangle pattern." },
      { id: "cantilever", label: "Cantilever Bridge",
        description: "Two tall pier-towers anchor the deck via triangular cantilever side bracing." },
      { id: "arch", label: "Arch Bridge",
        description: "Concrete deck-arch: two concrete ribs spring from each end and carry the deck on slender columns." },
      { id: "stone_arch", label: "Masonry Arch Bridge",
        description: "Older masonry bridge of stone or brick with short repeated arches and full-width piers." },
      { id: "tied_arch", label: "Tied Arch Bridge",
        description: "Through-arch: two steel arches rise above the deck and carry it on vertical or crossing hangers." },
      { id: "suspension", label: "Suspension Bridge",
        description: "Two tall towers carry parabolic main cables; vertical hangers suspend the deck." },
      { id: "cable_stayed", label: "Cable-stayed Bridge",
        description: "H-frame or inverted-Y towers with straight stay cables fanning down to the deck." },
      { id: "timber_trestle", label: "Timber Trestle",
        description: "A timber deck carried by repeated splayed wooden bents and diagonal braces." },
      { id: "deck_truss", label: "Deck Truss",
        description: "Steel lattice girders below the deck leave the skyline open." },
    ],
  },
  {
    set: "catenaryStyle",
    phase: 7,
    landed: true,
    defaultId: "rail_mast",
    retired: {},
    types: [
      { id: "rail_mast", label: "Lattice masts",
        description: "Lattice masts with cantilever arms, and portals over several tracks." },
      { id: "tram_pole", label: "Tram poles",
        description: "Slim poles with bracket arms and span wires over the street." },
    ],
  },
  {
    set: "platform",
    collectible: "platform",
    phase: 8,
    landed: true,
    defaultId: "concrete",
    retired: {},
    types: [
      { id: "concrete", label: "Concrete platform",
        description: "A bare concrete platform with a coping, safety line, lamps and benches, laid along any track." },
      { id: "canopy", label: "Steel canopy platform",
        description: "A concrete platform with a flat steel canopy over its middle on a row of columns." },
      { id: "heritage", label: "Heritage platform",
        description: "A brick-paved platform under a timber canopy on cast-iron posts, with a dagger-board valance and hanging lamps." },
      { id: "glass_shelters", label: "Glass shelter platform",
        description: "A modern platform with glazed waiting shelters and tall lamps along its middle." },
    ],
  },
  {
    set: "metroStation",
    collectible: "metroStation",
    phase: 8,
    landed: true,
    defaultId: "tiled_hall",
    retired: {},
    types: [
      { id: "tiled_hall", label: "Tiled Metro Station",
        description: "A plain hall in white tiles with a coloured band, light strips and a stair with an iron arch on the street." },
      { id: "colour_panels", label: "Coloured Panel Metro Station",
        description: "Enamel panels in the line's colour, square columns and a coloured frame over the street entrance." },
      { id: "vaulted_hall", label: "Vaulted Metro Station",
        description: "One concrete vault over tracks and platforms, lit from behind its ledges, with an arched entrance." },
      { id: "glass_hall", label: "Glass Metro Station",
        description: "Back-lit glass walls in steel frames, rings of light and a glass pavilion on the street." },
      { id: "palace_hall", label: "Palace Metro Station",
        description: "Marble, gilded cornices, chandeliers and columns, with a stone portico on the street." },
    ],
  },
  {
    set: "cityWall",
    collectible: "cityWall",
    phase: 8,
    landed: true,
    defaultId: "stone_medieval",
    retired: {},
    types: [
      { id: "stone_medieval", label: "Medieval Stone Wall",
        description: "A crenellated stone curtain with a wall-walk, square or round towers and an arched gatehouse." },
      { id: "brick_town", label: "Brick Town Wall",
        description: "A gothic brick wall with white blind niches, brick towers under tall roofs and a gate tower." },
      { id: "palisade", label: "Wooden Palisade",
        description: "A stockade of sharpened logs with timber watchtowers and a timber gate under a lintel." },
      { id: "garden_wall", label: "Garden Wall",
        description: "A low stone or plastered wall with piers and a coping, and a gateway between two taller piers." },
    ],
  },
];

/**
 * The English names of the block types' parameters and their values (blockType.ts:
 * BLOCK_PARAM_NAMES, SPACINGS, PALETTES, BLOCK_HEIGHTS), exported as
 * `set.blockType.param.<name>` and `set.blockType.param.<name>.<value>`: the game's
 * block tools show and edit them.
 */
export const BLOCK_PARAM_TEXT: Readonly<Record<string, { label: string; values: Readonly<Record<string, string>> }>> = {
  spacing: {
    label: "Spacing",
    values: { touching: "Wall to wall", tight: "Tight row", open: "Detached", wide: "Wide gardens" },
  },
  colour: {
    label: "Colour scheme",
    values: { warm: "Warm colours", earth: "Earth tones", brick: "Brick red", pastel: "Pastel colours", cool: "Cool colours", stone: "Stone grey", vivid: "Vivid colours" },
  },
  height: {
    label: "Building height",
    values: { mixed: "Mixed heights", low: "Low buildings", mid: "Medium height", tall: "Tall buildings" },
  },
};

/**
 * The English names of the block types' zones (blockType.ts ZONES), exported as
 * `set.blockType.zone.<id>`: the game's block editor offers them.
 */
export const BLOCK_ZONE_TEXT: Readonly<Record<string, string>> = {
  residential: "Residential", commercial: "Commercial", industrial: "Industrial", historic: "Historic", civic: "Civic",
};

/** The set named `name`. */
export function setDef(name: SetName): SetDef {
  const def = SETS.find((s) => s.set === name);
  if (!def) throw new Error(`unknown set ${name}`);
  return def;
}

/** The shipped id a stored `id` draws as: itself, its retired alias, or the set's default. */
export function resolveSetId(def: SetDef, id: string | null | undefined): string {
  if (id != null && def.types.some((t) => t.id === id)) return id;
  if (id != null && def.retired[id]) return def.retired[id]!;
  return def.defaultId;
}
