// The two documents the build writes beside the models, as types and pure
// builders. No `node:` imports: the site imports the types from here, and the
// tests drive the builders without touching the disk.
//
//   skyscrapers.meta.json  the EXPORT contract -- one entry per building (the
//                          skyscrapers, landmarks and stations; the name predates them) in
//                          the shape of the game's building catalog
//                          (db/buildings/buildings.meta.json in the webapp), for
//                          the webapp's later import to mirror.
//   village.meta.json      the same shape for the village houses, so the game can
//                          import them as a family of their own.
//   vehicles.meta.json     the same entries for the vehicles, under "vehicles"
//                          rather than "buildings", so a building import never
//                          picks up a truck.
//   props.meta.json        the props the game's structures place (docs/models/props.md).
//   characters.meta.json   the characters the game's walk mode moves (docs/models/characters.md).
//   catalog.json           what the factory site lists: the meta entry joined
//                          with what only the build knows (geometry counts,
//                          bounding box, file sizes) and the URLs to fetch.
//
// Neither carries a timestamp: the build is deterministic and so are these.

import type { SuperlodSet } from "./superlod.ts";
import type { EntranceSet } from "./entrances.ts";
import { proceduralId } from "./modelId.ts";
import { SKYSCRAPER_CATALOG } from "./skyscrapers.ts";
import { VEHICLE_CATALOG } from "./vehicles.ts";
import { checkGameProperties, resolveParams, type CatalogFields, type GameProperties, type OpenttdProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { VehicleRig } from "./rig.ts";
import { cityExport, extentOf, landmarkStyle, type CityExport } from "./cityVariants.ts";
import { measureHelipad, type ExportedHelipad } from "./helipad.ts";
import { chainProblems, exportedBlock, exportedTraffic, isVehicleCategory, resolvedNumbers, trafficProblems, type ChainDesign, type ExportedCapacity, type ExportedTraffic } from "./traffic.ts";
import { BUILDING_TRAFFIC } from "./trafficTable.ts";
import { VEHICLE_CAPACITY } from "./capacityTable.ts";
import { cabsFor, type CabMapping } from "./cabMapping.ts";

/** A design's game properties as a meta entry carries them: a building's city use exported (cityVariants.ts). */
export type ExportedGame = Omit<GameProperties, "city" | "variants" | "helipad"> & {
  city?: CityExport;
  /** A building's helipad, measured by the export (helipad.ts). */
  helipad?: ExportedHelipad;
  /** Its sounds by slot, written by the export (soundMapping.ts, docs/models/sounds.md). */
  sounds?: SoundMapping;
  variants?: Array<NonNullable<GameProperties["variants"]>[number] & { sounds?: SoundOverride }>;
  /** A building's passengers and cargo (traffic.ts, trafficTable.ts); `{}` for one that generates nothing. */
  traffic?: ExportedTraffic;
  /** A vehicle's seats and cargo space (traffic.ts, capacityTable.ts); `{}` for one that carries nothing. */
  capacity?: ExportedCapacity;
};
import { RAIL_COLLECTOR_TOP, TRAM_COLLECTOR_TOP } from "./collector.ts";
import { checkDesignSounds, declaredSounds, defaultValues, shipHullStuds, withSounds } from "./soundMapping.ts";
import type { SoundMapping, SoundOverride } from "./soundTable.ts";
import { blurbOf, countryName, countryOf, makerOf, yearOf } from "./factTable.ts";
import { makerNativeOf, namesOf } from "./nativeNames.ts";
import { isDraft, isInbox } from "./workshop.ts";
import { ANIMAL_TOKEN_PRICES, PRICED_VEHICLE_CATEGORIES, STRUCTURE_TOKEN_PRICES, statedTokenPrice, vehicleTokenPrice } from "./tokenPrices.ts";
import { linksOf, type ModelLink } from "./linkTable.ts";
import { historyOf, type HistoryEntry } from "./historyTable.ts";
import { LINE_COUNTS, LINE_PREVIEW_ID, LINE_STATIONS, lineCabinValue, lineStationValue } from "./cableCarLineIds.ts";
import type { PassengerDoors } from "./passengerDoors.ts";

/** What a side-view thumbnail spans, in metres (renderGlbThumb.ts SideFrame). */
export interface ThumbSide {
  /** From the left edge to the right edge: the vehicle's length and both margins. */
  widthM: number;
  /** From the bottom edge to the top edge. */
  heightM: number;
  /** The bottom edge's height; the rail (or road) is at 0, -bottomM above it. */
  bottomM: number;
}

/** The catalog categories whose thumbnail is a side view: the vehicles on a road or on rails. */
export const SIDE_VIEW_CATEGORIES: readonly string[] = ["Road vehicles", "Rail vehicles"];

export function isSideViewCategory(category: string): boolean {
  return SIDE_VIEW_CATEGORIES.includes(category);
}

/** One model as the game's building catalog would hold it. */
/**
 * A parameter as the export writes it: an animal-drawn vehicle's `animal` value
 * carries its species' rail-token price (tokenPrices.ts), where the game reads it.
 * Export only -- a design never states it, so design.ts stays as it is.
 */
export type ExportParamSpec = Omit<ParamSpec, "values"> & { values: Array<ParamSpec["values"][number] & { tokenPrice?: number }> };

export interface MetaEntry {
  yaw?: number;
  id: string;
  title: string;
  category: string;
  /** The city block pool the model is drawn from; a vehicle's type (loco, unit, coach, ...). */
  group: string;
  /** A locomotive's, a unit's or a tram's traction (electric, diesel, steam, cable), or `animal` for an animal-drawn vehicle. */
  traction?: string;
  /** A site preview's set type id, exactly as a saved game stores it; the site shows it in place of `id`. */
  gameId?: string;
  /** File name within the export's js/ folder: the model (jsModel.ts). */
  js: string;
  /**
   * The parameters the model's LOD depends on, in `params` order (lodParams.ts,
   * docs/models/lod.md "Shared LODs"); the game builds the LOD with every other
   * parameter at its default. Written by the export into the game's meta files.
   */
  lodParams?: string[];
  /** A building's superlods (superlod.ts, docs/models/lod.md "Superlod"). */
  superlod?: SuperlodSet;
  /** A building's street doors, where the game cannot read them off the model (entrances.ts, docs/models/entrances.md). */
  entrances?: EntranceSet;
  /** File name within the export's thumbs/ folder. */
  thumb: string;
  /**
   * Present when the thumbnail is a SIDE view (a road or rail vehicle): an
   * orthographic elevation, nose on the left, spanning these metres -- the game's
   * own side-thumbnail framing, so it can draw the image to scale. Absent for the
   * square three-quarter view.
   */
  thumbSide?: ThumbSide;
  /** A vehicle's cabs: the drawing and colour scheme round its Driver, Rear and Passenger cameras (docs/models/cabs.md). */
  cab?: CabMapping;
  /** On-map size multiplier. */
  defaultScale?: number;
  license: string;
  author: string;
  source: string;
  /**
   * A parametric model's enum parameters (design.ts). The thumbnail is built
   * with each parameter's default; the JS model builds any combination.
   * Absent for a fixed model. An animal-drawn vehicle's `animal` values carry
   * their species' `tokenPrice` (`withAnimalPrices`).
   */
  params?: ExportParamSpec[];
  /**
   * What of a vehicle the game may move (rig.ts): its steered wheels, an
   * articulated vehicle's sections and the joints between them, by node name
   * (the JS model's object names). The default build's; absent for a model without one.
   */
  rig?: VehicleRig;
  /**
   * Where the game's avatar sits riding this vehicle (riderSeat.ts): a spot on its
   * roof, in the head section, clear of pantographs and roof equipment -- the
   * model's own frame, metres. Measured by the build on every vehicle
   * (docs/models/rider-seat.md).
   */
  rider?: [number, number, number];
  /**
   * Where a jet bridge docks to this aeroplane (boardingDoor.ts): the middle of the
   * sill of its forward left main-deck door, on the skin -- the model's own frame,
   * metres. Measured by the build; absent on a helicopter and on a model that draws
   * no door (docs/models/boarding-door.md).
   */
  door?: [number, number, number];
  /**
   * A vehicle's passenger doors on each side (passengerDoors.ts): the doors its `door`
   * clips open, measured by the build on every vehicle; 0 on a side with none. The
   * game times a stop's dwell by them (docs/models/passenger-doors.md). `variants`
   * lists the consist variants (a unit, a car count) whose count differs, resolved by
   * the game like `game.capacity`'s.
   */
  passengerDoors?: PassengerDoors;
  /**
   * What the game needs of the model beyond its geometry (design.ts
   * GameProperties): a vehicle's running figures, a ship's draft, a landmark's
   * plaza rules. Always present for a vehicle.
   */
  game?: ExportedGame;
  /**
   * What the game charges, in rail tokens, to unlock the whole design -- every
   * variant at once (tokenPrices.ts, docs/models/token-prices.md): every vehicle,
   * every landmark and every draught animal. Absent on what is never sold.
   */
  tokenPrice?: number;
  /**
   * The country a vehicle comes from (factTable.ts): its lower-case ISO 3166-1 code,
   * or `su` / `dd` (named by the `country.<code>` text). The game's vehicle pickers
   * filter by it. Vehicles only; absent on a generic model that names none.
   */
  country?: string;
}

export interface ExportMeta {
  note: string;
  count: number;
  buildings: MetaEntry[];
}

/** A prop's entry: what the game reads before it builds the model (docs/models/props.md). */
export interface PropMetaEntry extends MetaEntry {
  prop: {
    /** Whether the structure's far level keeps it (its low detail is its silhouette). */
    far: boolean;
    /** The default variant's bounding box, studs, about its origin. */
    bounds: { min: [number, number, number]; max: [number, number, number] };
  };
}

export interface PropExportMeta {
  note: string;
  count: number;
  props: PropMetaEntry[];
}

/** A character's entry: what the game reads before it builds and animates the figure (docs/models/characters.md). */
export interface CharacterMetaEntry extends MetaEntry {
  character: {
    /** The figure's height standing, metres: the top of its bounds (its feet are at y = 0). */
    height: number;
    /** The default variant's bounding box at rest, metres, about its origin between the feet. */
    bounds: { min: [number, number, number]; max: [number, number, number] };
    /** Its clips by name, in the order the model carries them (each clip's drive is in the model's userData.clipDrives). */
    clips: string[];
    /** Where its face looks: "+x", as a vehicle's nose. */
    facing: "+x";
    /** The hips' height in the seated pose (the end of `sit`), metres. */
    seat: number;
    /** A parametric character's named looks, each with every parameter's value resolved. */
    presets?: { id: string; title: string; nameGender: "female" | "male"; params: Record<string, string> }[];
  };
}

export interface CharacterExportMeta {
  note: string;
  count: number;
  characters: CharacterMetaEntry[];
}

export interface VehicleExportMeta {
  note: string;
  count: number;
  vehicles: MetaEntry[];
}

/** One source image of a model (a photo, a drawing, a native texture). */
export interface ReferenceImage {
  /** Path within the design's assets folder, e.g. "native/z_inc.bmp". */
  name: string;
  /** Site-relative URL, e.g. "refs/veh-cd-150/native/z_inc.bmp". */
  url: string;
  bytes: number;
}

/**
 * What the site's viewer draws around a vehicle (src/viewerScenery.ts): the way it
 * stands on -- a railway track, a road, or a road with an embedded tram track --
 * and, over an electric one, the game's wire, its underside at `wireTop` metres
 * over the railhead (generator/collector.ts).
 */
export interface Scenery {
  way: "rail" | "road" | "tram" | "ground" | "ropeway";
  wireTop?: number;
  /**
   * The height of a marker pole beside the model, metres: a character stands on
   * a strip of ground beside a pole the height of the game's vehicle doors.
   */
  marker?: number;
  /**
   * A cable car cabin's line (`way` "ropeway"): the line preview the viewer shows the
   * cabin in -- two stations, a pylon, the game's ropes, the cabins running -- with its
   * `cabin` value, the station types it offers and the cabin counts this cabin may run
   * at (a jig-back cabin one or two). The viewer picks the station and the count.
   */
  ropeway?: { line: string; cabin: string; stations: Array<{ value: string; title: string }>; counts: Array<{ value: string; title: string }> };
}

/** A vehicle door's height, metres: the scale a character is checked against on the site. */
export const DOOR_HEIGHT = 2;

/** The scenery of a catalog entry; null for anything that is not a road or rail vehicle. */
export function sceneryOf(entry: Pick<MetaEntry, "category" | "group" | "traction"> & Partial<Pick<MetaEntry, "id" | "game">>): Scenery | null {
  if (entry.category === "Road vehicles") return { way: "road" };
  if (entry.category === "Cable car" && entry.id && entry.game?.ropeFrac !== undefined) {
    const jigback = entry.game.ropeway === "jigback";
    return {
      way: "ropeway",
      ropeway: {
        line: LINE_PREVIEW_ID,
        cabin: lineCabinValue(entry.id),
        stations: LINE_STATIONS.map((t) => ({ value: lineStationValue(t.type), title: t.title })),
        counts: LINE_COUNTS.filter((c) => !jigback || Number(c.value) <= 2).map((c) => ({ ...c })),
      },
    };
  }
  if (entry.category === "Characters") return { way: "ground", marker: DOOR_HEIGHT };
  if (entry.category !== "Rail vehicles") return null;
  if (entry.group === "tram") return { way: "tram", wireTop: TRAM_COLLECTOR_TOP };
  // a metro is electric off its third rail: no wire over it
  if (entry.group === "metro") return { way: "rail" };
  return entry.traction === "electric" ? { way: "rail", wireTop: RAIL_COLLECTOR_TOP } : { way: "rail" };
}

/** One row of the site's listing. */
/** What drives an aircraft: the site's second row of Aircraft chips. */
export type AirframeKind = "helicopter" | "jet" | "propeller" | "airship";

export interface CatalogRecord extends Omit<MetaEntry, "country"> {
  /** Site-relative URLs, e.g. "thumbs/sky-pagoda.png". */
  thumbUrl: string;
  /** The standalone JS model (js/<id>.js, see jsModel.ts). */
  jsUrl: string;
  jsBytes: number;
  /** The JS model as gzip -9 would send it. */
  jsGzipBytes: number;
  /**
   * The first 16 hex digits of the JS model's SHA-256: changes whenever the
   * model does, so the site keys its browser-rendered variant thumbnails on it.
   */
  jsHash?: string;
  thumbBytes: number;
  triangles: number;
  vertices: number;
  primitives: number;
  materials: number;
  /** Bounding-box extents in metres, before `defaultScale`. */
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  /** The source images the model was made from, by name; empty when it has none. */
  references: ReferenceImage[];
  /**
   * The web pages the model was made from (linkTable.ts), for the site's Sources
   * tab only -- not part of the game's meta. Absent when it has none.
   */
  links?: ModelLink[];
  /**
   * What was done to the model, oldest first (historyTable.ts), for the site's History
   * tab only -- not part of the game's meta. Absent when nothing is recorded.
   */
  history?: HistoryEntry[];
  /**
   * Set on a model not yet confirmed into the catalog (workshop.ts): a draft or an
   * inbox model. No game meta file carries it (docs/site/workshop.md). Absent for a
   * confirmed model.
   */
  draft?: true;
  /**
   * Set (beside `draft`) on an inbox model: on neither catalogModels.json nor
   * draftModels.json, not triaged yet. The site lists it under Inbox; a `draft`
   * without `inbox` is listed under Drafts. Absent otherwise.
   */
  inbox?: true;
  /** What the viewer draws under (and over) a road or rail vehicle; absent for anything else. */
  scenery?: Scenery;
  /** An aircraft's kind, for the site's Aircraft chips (generator/airframeKinds.ts); absent for anything else. */
  airframe?: AirframeKind;
  /** Set when the JS model also exports buildCoarse (a tree's third level, docs/models/trees.md). */
  coarse?: boolean;
  /** Set when the model has an optional close-up detail level: its JS module's buildMax, or the module of its own `maxJsUrl` names. */
  maxDetail?: boolean;
  /** The JS module exporting a vehicle's buildMax (js-max/<id>.js, maxModels.ts), which the game does not read. */
  maxJsUrl?: string;
  /** Set for a tree whose full detail wears leaf cards: its JS module holds them bare, export/tree-cards.js what to draw on them (treeCardsExport.ts). */
  leafCards?: boolean;
  /** Set when the design ships no source tree (`sourceTree: false`, a city block): the site shows no Source tab. */
  noSourceTree?: boolean;
  /**
   * A vehicle's declared OpenTTD figures (design.ts OpenttdProperties), for the
   * site's GRF export only -- not part of the game's meta.json. Absent when the
   * design declares none; the site then uses its category defaults.
   */
  openttd?: OpenttdProperties;
  /**
   * The English name of the country the model comes from (factTable.ts), for
   * the site's country chips (the game's meta carries the code instead, MetaEntry.country).
   * Absent for a model that names none.
   */
  country?: string;
  /**
   * The year the type entered service (factTable.ts): shown on the model page, and
   * the OpenTTD export's introduction year. Absent for a model that states none.
   */
  year?: number;
  /** Set when `year` is an estimate. */
  yearApprox?: true;
  /** The variants that entered service in another year than the default build. */
  yearVariants?: Array<{ params: ParamValues; year: number }>;
  /** Who built the type (factTable.ts), for the model page and the maker pages. Absent when unknown. */
  maker?: string;
  /** A short English text about the real thing the model shows (factTable.ts), for the site only. */
  blurb?: string;
  /**
   * The other names the real type is known by (nativeNames.ts): its native spelling,
   * the codes and nicknames it is searched by. For the site only; absent when none.
   */
  names?: string[];
  /** The maker's own spelling where it differs from `maker`'s ASCII (nativeNames.ts), with its diacritics. For the site only. */
  makerNative?: string;
  /**
   * Set by `pnpm dev` (devExport.ts) on a record whose figures - the counts, the
   * box, the JS sizes and hash, the rig and the side frame - are not measured
   * yet: the site measures them from the JS model (src/devMeasure.ts) and drops
   * the flag. Never in a built catalog.
   */
  pending?: true;
}

export interface ModelCatalog {
  version: 1;
  records: CatalogRecord[];
  /**
   * Set by `pnpm dev`: no thumbnail files and unmeasured records -- the site
   * renders every thumbnail and measures every record in the browser.
   */
  dev?: true;
}

/** What the build measured for one model (see generate.ts). */
export interface BuiltFacts {
  jsBytes: number;
  jsGzipBytes: number;
  /** See CatalogRecord.jsHash. */
  jsHash?: string;
  thumbBytes: number;
  triangles: number;
  vertices: number;
  primitives: number;
  materials: number;
  min: [number, number, number];
  max: [number, number, number];
}

export const META_FILE = "skyscrapers.meta.json";
export const VEHICLE_META_FILE = "vehicles.meta.json";
export const VILLAGE_META_FILE = "village.meta.json";
export const PROPS_META_FILE = "props.meta.json";
export const CHARACTERS_META_FILE = "characters.meta.json";
export const CATALOG_FILE = "catalog.json";
/** The export's folder of source images, one subfolder per design id. */
export const REFS_DIR = "refs";
/** The file types copied as source images, all of which a browser shows in an <img>. */
export const REFERENCE_EXTENSIONS = [".bmp", ".gif", ".jpeg", ".jpg", ".png", ".svg", ".webp"] as const;

/**
 * A family's traction as exported: the one its catalog fields state, and electric for
 * every metro train, whose fields state none -- all of them run off a third rail. Added
 * here rather than on the fields, which are bundled into every metro model's JS file.
 */
export function tractionOf(fields: Pick<CatalogFields, "category" | "group" | "traction">): string | undefined {
  return fields.traction ?? (fields.category === "Rail vehicles" && fields.group === "metro" ? "electric" : undefined);
}

/** One design's entry, with the catalog fields of its family (the skyscrapers' by default) and its built rig. */
export function metaEntry(
  design: ProceduralDesign,
  fields: CatalogFields = SKYSCRAPER_CATALOG,
  rig: VehicleRig | null = null,
  side: ThumbSide | null = null,
  seat: readonly [number, number, number] | null = null,
  door: readonly [number, number, number] | null = null,
): MetaEntry {
  const traction = tractionOf(fields);
  return {
    id: proceduralId(design.id),
    title: design.title,
    ...(fields.yaw !== undefined ? { yaw:fields.yaw } : {}),
    category: fields.category,
    group: fields.group,
    ...(traction ? { traction } : {}),
    ...(fields.gameId ? { gameId: fields.gameId } : {}),
    js: `${proceduralId(design.id)}.js`,
    thumb: `${proceduralId(design.id)}.png`,
    ...(side ? { thumbSide: { widthM: r4(side.widthM), heightM: r4(side.heightM), bottomM: r4(side.bottomM) } } : {}),
    ...(["Road vehicles", "Rail vehicles", "Cable car", "Characters"].includes(fields.category) ? {} : { defaultScale: fields.defaultScale }),
    license: fields.license,
    author: fields.author,
    source: fields.source,
    ...(design.params?.length ? { params: design.params.map((p) => ({ ...p, values: p.values.map((v) => ({ ...v })) })) } : {}),
    ...(rig ? { rig: JSON.parse(JSON.stringify(rig)) as VehicleRig } : {}),
    ...(seat ? { rider: [r4(seat[0]), r4(seat[1]), r4(seat[2])] as [number, number, number] } : {}),
    ...(door ? { door: [r4(door[0]), r4(door[1]), r4(door[2])] as [number, number, number] } : {}),
    ...gameWithSounds(design, fields),
  };
}

/**
 * A design without its sounds, for checkGameProperties: the sounds are checked
 * apart (checkDesignSounds). design.ts is bundled into every model's JS module, so
 * teaching its check about `sounds` would change every model's file.
 */
function withoutSounds(d: ProceduralDesign): ProceduralDesign {
  type Loose = { sounds?: unknown; variants?: Array<{ sounds?: unknown } & Record<string, unknown>> } & Record<string, unknown>;
  const game = d.game as unknown as Loose | undefined;
  if (!game?.sounds && !game?.variants?.some((v) => v.sounds)) return d;
  const { sounds: _s, variants, ...rest } = game;
  const plain = variants?.map(({ sounds: _v, ...v }) => v);
  return { ...d, game: (plain ? { ...rest, variants: plain } : rest) as GameProperties };
}

/** Rail, road and the other vehicle categories: their entries always carry `game.sounds`. */
const VEHICLE_CATEGORIES = ["Rail vehicles", "Road vehicles", "Ships", "Aircraft", "Cable car"];

/**
 * A design's game block as exported, with its sounds (soundMapping.ts): every
 * vehicle's slots, declared or derived from its traction and weight (a ship's
 * from its hull), and a building's declared bell. No game block when there is
 * nothing to say.
 */
function gameWithSounds(design: ProceduralDesign, fields: CatalogFields): { game?: ExportedGame } {
  const game = design.game ? (JSON.parse(JSON.stringify(design.game)) as ExportedGame) : undefined;
  const vehicle = VEHICLE_CATEGORIES.includes(fields.category);
  if (!vehicle && !declaredSounds(design)) return game ? { game } : {};
  const yawed = Math.abs(fields.yaw ?? 0) % 180 === 90;
  const hullStuds =
    fields.category === "Ships" ? shipHullStuds(design, () => measuredExtent(design, defaultValues(design))[yawed ? 2 : 0]) : undefined;
  const out = withSounds(game, design, { category: fields.category, group: fields.group, traction: tractionOf(fields), hullStuds, year: yearOf(proceduralId(design.id))?.year });
  return out ? { game: out as ExportedGame } : {};
}

const NOTE = "Generated by rail-island-factory (`pnpm build`). Do not edit -- change the design in generator/ and rebuild.";

/** The buildings' entries, each with its design's catalog fields (the skyscrapers' unless it sets its own). */
export function exportMeta(designs: readonly ProceduralDesign[]): ExportMeta {
  for (const d of designs) {
    checkGameProperties(withoutSounds(d), false);
    checkDesignSounds(d, false);
  }
  checkTraffic(designs, SKYSCRAPER_CATALOG);
  // a building's catalog family is the factory's: the game reads its city facts (`game.city`), never a pool
  const forGame = (e: MetaEntry): MetaEntry => {
    const { group: _family, ...rest } = e;
    return rest as MetaEntry;
  };
  return { note: NOTE, count: designs.length, buildings: designs.map((d) => forGame(withTokenPrice(withTraffic(withCityUse(metaEntry(d, d.catalog ?? SKYSCRAPER_CATALOG), d)), null))) };
}

/** A design's passengers-and-cargo table entry (trafficTable.ts or capacityTable.ts), by its exported id. */
function trafficEntry(id: string, category: string) {
  return isVehicleCategory(category) ? VEHICLE_CAPACITY[id] : BUILDING_TRAFFIC[id];
}

/** The exported block: a vehicle's capacity, or a building's traffic marked with its unit (traffic.ts exportedTraffic). */
function trafficBlock(id: string, category: string) {
  return isVehicleCategory(category) ? exportedBlock(VEHICLE_CAPACITY[id]) : exportedTraffic(BUILDING_TRAFFIC[id]);
}

/** Throws, naming every problem, when a confirmed design's traffic or capacity is missing or wrong (traffic.ts trafficProblems). */
function checkTraffic(designs: readonly ProceduralDesign[], family: CatalogFields): void {
  // a draft is in no game meta file (workshop.ts): it states its numbers once it is confirmed
  const problems = designs.filter((d) => !isDraft(d.id)).flatMap((d) => {
    const fields = d.catalog ?? family;
    return trafficProblems(d, fields, trafficEntry(proceduralId(d.id), fields.category));
  });
  if (problems.length) throw new Error(`passengers and cargo:\n  ${problems.join("\n  ")}`);
}

/** The confirmed designs with their exported traffic or capacity blocks, for the chain check. */
export function chainDesigns(designs: readonly ProceduralDesign[], family: CatalogFields): ChainDesign[] {
  return designs.filter((d) => !isDraft(d.id)).map((d) => {
    const id = proceduralId(d.id);
    return { id, params: d.params, block: trafficBlock(id, (d.catalog ?? family).category) };
  });
}

/**
 * The supply chain's orphans over the confirmed buildings and vehicles (traffic.ts
 * chainProblems); a whole build
 * fails on any (generate.ts).
 */
export function supplyChainProblems(buildings: readonly ProceduralDesign[], vehicles: readonly ProceduralDesign[]): string[] {
  return chainProblems(chainDesigns(buildings, SKYSCRAPER_CATALOG), chainDesigns(vehicles, VEHICLE_CATALOG));
}

/**
 * An entry with its passengers and cargo (docs/models/traffic.md): a vehicle's
 * `game.capacity`, a building's `game.traffic` (marked `unit: "min"`), each `{}`
 * when the design carries nothing. Written last, after the sounds and the city use.
 */
export function withTraffic(entry: MetaEntry): MetaEntry {
  const vehicle = isVehicleCategory(entry.category);
  const block = trafficBlock(entry.id, entry.category);
  return { ...entry, game: { ...(entry.game ?? {}), ...(vehicle ? { capacity: block } : { traffic: block }) } as ExportedGame };
}

/** A design's measured extents by its values, so an export measures each variant once. */
const extents = new Map<string, [number, number, number]>();

/** The extent (x, y, z) of a design built with `values`, at scale 1. */
export function measuredExtent(design: ProceduralDesign, values: ParamValues): [number, number, number] {
  const key = `${design.id}?${JSON.stringify(Object.keys(values).sort().map((k) => [k, values[k]]))}`;
  let out = extents.get(key);
  if (!out) {
    out = extentOf(design.build(values).positions());
    extents.set(key, out);
  }
  return out;
}

/** A design's meta entry as its meta file lists it: a building's with its city variants. */
export function listedEntry(entry: MetaEntry, design: ProceduralDesign, building: boolean): MetaEntry {
  if (building) return withTraffic(withCityUse(entry, design));
  return isVehicleCategory(entry.category) ? withTraffic(entry) : entry;
}

/**
 * A building's entry with what the game's cities may stand of it (`game.city`,
 * cityVariants.ts): its shape variants, measured, its colour parameters with their
 * palettes and its party-wall sides; no `city` when no city builds it.
 */
export function withCityUse(entry: MetaEntry, design: ProceduralDesign): MetaEntry {
  const city = cityExport(design, entry.group, (values) => measuredExtent(design, values), design.game?.city);
  const { city: _declared, helipad: _pad, ...rest } = entry.game ?? {};
  // a declared helipad, measured on the model (docs/models/game-properties.md, "Helipads")
  const helipad = design.game?.helipad ? measureHelipad(design, design.game.helipad) : null;
  // a landmark's suggested city style (cityVariants.ts LANDMARK_STYLES)
  const plaza = rest.plaza ? { ...rest.plaza, style: landmarkStyle(design.id, rest.plaza) } : undefined;
  const game: ExportedGame = { ...rest, ...(plaza ? { plaza } : {}), ...(city ? { city } : {}), ...(helipad ? { helipad } : {}) };
  const { game: _old, ...base } = entry;
  return Object.keys(game).length ? { ...base, game } : base;
}

/**
 * The vehicles' meta; `rigs` holds each rigged design's built rig by id, `sides`
 * each side-view thumbnail's frame, `seats` each vehicle's measured rider seat.
 */
/**
 * props.meta.json: every prop the game places on its structures, apart from the
 * buildings and vehicles so the game keeps them out of its pickers, rewards and
 * counts. `bounds` is each prop's built extent (generate.ts measures it); `far`
 * names the props the structure's far level keeps.
 */
export function exportPropMeta(
  designs: readonly ProceduralDesign[],
  bounds: ReadonlyMap<string, { min: readonly number[]; max: readonly number[] }>,
  far: ReadonlySet<string>,
): PropExportMeta {
  const r = (v: number): number => Math.round(v * 1e4) / 1e4 + 0;
  return {
    note: NOTE,
    count: designs.length,
    props: designs.map((d) => {
      const b = bounds.get(d.id);
      const v3 = (p: readonly number[] | undefined): [number, number, number] => [r(p?.[0] ?? 0), r(p?.[1] ?? 0), r(p?.[2] ?? 0)];
      return { ...metaEntry(d, d.catalog ?? SKYSCRAPER_CATALOG), prop: { far: far.has(d.id), bounds: { min: v3(b?.min), max: v3(b?.max) } } };
    }),
  };
}

/**
 * characters.meta.json: every character (characters.ts), apart from the buildings,
 * vehicles and props so the game keeps it out of its pickers and counts. `bounds`
 * is each design's built extent at rest (generate.ts measures it); the clips, the
 * seat and the facing come from the design.
 */
export function exportCharacterMeta(
  designs: readonly ProceduralDesign[],
  bounds: ReadonlyMap<string, { min: readonly number[]; max: readonly number[] }>,
): CharacterExportMeta {
  const r = (v: number): number => Math.round(v * 1e4) / 1e4 + 0;
  return {
    note: NOTE,
    count: designs.length,
    characters: designs.map((d) => {
      const c = d.character;
      if (!c) throw new Error(`${d.id}: a character states its seat and facing (docs/models/characters.md)`);
      const b = bounds.get(d.id);
      if (!b) throw new Error(`${d.id}: no measured bounds`);
      const v3 = (p: readonly number[]): [number, number, number] => [r(p[0] ?? 0), r(p[1] ?? 0), r(p[2] ?? 0)];
      const clips = d.build().animations().map((a) => a.name);
      return {
        ...metaEntry(d, d.catalog ?? SKYSCRAPER_CATALOG),
        character: {
          height: r(b.max[1] ?? 0), bounds: { min: v3(b.min), max: v3(b.max) }, clips, facing: c.facing, seat: r(c.seat),
          ...(c.presets?.length
            ? { presets: c.presets.map((p) => ({ id: p.id, title: p.title, nameGender: p.nameGender, params: resolveParams(d.params ?? [], p.params) })) }
            : {}),
        },
      };
    }),
  };
}

/** A vehicle entry with the code of the country it comes from (none for a generic model). */
export function withCountry<T extends MetaEntry>(entry: T): T {
  const code = countryOf(entry.id);
  return code ? { ...entry, country: code } : entry;
}

/** A vehicle entry with the cabs the game shows round its Driver, Rear and Passenger cameras (cabMapping.ts). */
export function withCab<T extends MetaEntry>(entry: T): T {
  return { ...entry, cab: vehicleCabs(entry) };
}

/** An entry's cabs, from what the catalog knows of it. */
export function vehicleCabs(entry: Pick<MetaEntry, "id" | "category" | "group" | "traction" | "params" | "game">): CabMapping {
  const capacity = VEHICLE_CAPACITY[entry.id];
  // a model still in the inbox may state no capacity yet: the review page shows it as if it carried people
  const seats = (values: ParamValues = {}): boolean =>
    capacity ? (resolvedNumbers(entry.params ?? [], capacity, values).seats ?? 0) > 0 : !["loco", "wagon", "truck"].includes(entry.group);
  const game = entry.game as { maxspeed?: number | null; weight?: number | null; aircraftKind?: string } | undefined;
  return cabsFor({
    id: entry.id, category: entry.category, group: entry.group, traction: entry.traction, year: yearOf(entry.id)?.year, country: countryOf(entry.id),
    maxspeed: game?.maxspeed, weight: game?.weight, aircraftKind: game?.aircraftKind, params: entry.params, seats,
  });
}

/** A vehicle entry with its measured passenger doors (none when it was not measured). */
function withPassengerDoors<T extends MetaEntry>(entry: T, doors: PassengerDoors | null): T {
  if (!doors) return entry;
  const variants = doors.variants?.map((v) => ({ params: { ...v.params }, left: v.left, right: v.right }));
  return { ...entry, passengerDoors: { left: doors.left, right: doors.right, ...(variants?.length ? { variants } : {}) } };
}

/**
 * Refuses a stated acceleration on a land vehicle or a cable car cabin. The game holds one at
 * every speed and takes the grade off it, so a train stating its real one stalls on a climb
 * (docs/models/game-properties.md, "Acceleration"). Here rather than in design.ts, whose text
 * is in every design's cache key.
 */
function checkAccel(design: ProceduralDesign): void {
  const category = (design.catalog ?? VEHICLE_CATALOG).category;
  if (category === "Ships" || category === "Aircraft") return;
  if ([design.game, ...(design.game?.variants ?? [])].some((g) => typeof g?.accel === "number")) {
    throw new Error(`${design.id}: game properties hold an "accel", which is for ships and aircraft only: state null, the game derives it from power and weight (docs/models/game-properties.md)`);
  }
}

export function exportVehicleMeta(
  designs: readonly ProceduralDesign[],
  rigs: ReadonlyMap<string, VehicleRig> = new Map(),
  sides: ReadonlyMap<string, ThumbSide> = new Map(),
  seats: ReadonlyMap<string, readonly [number, number, number]> = new Map(),
  doors: ReadonlyMap<string, readonly [number, number, number]> = new Map(),
  sizes: ReadonlyMap<string, readonly number[]> = new Map(),
  passengerDoors: ReadonlyMap<string, PassengerDoors> = new Map(),
): VehicleExportMeta {
  for (const d of designs) {
    checkGameProperties(withoutSounds(d), true);
    checkAccel(d);
    checkDesignSounds(d, true);
  }
  checkTraffic(designs, VEHICLE_CATALOG);
  return {
    note: NOTE,
    count: designs.length,
    vehicles: designs.map((d) =>
      withCab(withCountry(withPassengerDoors(withTokenPrice(withTraffic(metaEntry(d, d.catalog ?? VEHICLE_CATALOG, rigs.get(d.id) ?? null, sides.get(d.id) ?? null, seats.get(d.id) ?? null, doors.get(d.id) ?? null)), sizes.get(d.id) ?? null), passengerDoors.get(d.id) ?? null))),
    ),
  };
}

/**
 * An entry with its rail-token price (tokenPrices.ts): a vehicle's worked out from
 * its game figures, its looks and `size` -- its default build's extent (x, y, z),
 * without which a vehicle gets none -- a landmark's or a draught animal's stated,
 * and a structure preview's its type's. Anything else is returned as it is.
 */
export function withTokenPrice(entry: MetaEntry, size: readonly number[] | null): MetaEntry {
  let price: number | null | undefined = statedTokenPrice(entry.id);
  // a structure type's site preview shows its type's price
  if (price === undefined && entry.gameId) price = STRUCTURE_TOKEN_PRICES[entry.group]?.[entry.gameId];
  if (price === undefined && PRICED_VEHICLE_CATEGORIES.includes(entry.category) && size) {
    price = vehicleTokenPrice({
      id: entry.id, category: entry.category, group: entry.group, traction: entry.traction, year: yearOf(entry.id)?.year,
      game: entry.game as Parameters<typeof vehicleTokenPrice>[0]["game"], params: entry.params,
      length: Math.max(size[0] ?? 0, size[2] ?? 0), height: size[1] ?? 0,
    });
  }
  const priced = price === undefined || price === null ? entry : { ...entry, tokenPrice: price };
  return withAnimalPrices(priced);
}

/**
 * An animal-drawn vehicle's entry with each `animal` value's species price
 * (`ANIMAL_TOKEN_PRICES` of `proc-animal-<value>`): the game prices `animal:<species>`
 * from these values, not from the animals' own catalog records.
 */
function withAnimalPrices(entry: MetaEntry): MetaEntry {
  // draftAnimals.ts's ANIMAL_PARAM, named here so the catalog does not import the animals' geometry
  const ANIMAL_PARAM = "animal";
  if (entry.traction !== "animal" || !entry.params?.some((p) => p.name === ANIMAL_PARAM)) return entry;
  return {
    ...entry,
    params: entry.params.map((p) => p.name !== ANIMAL_PARAM ? p : {
      ...p,
      values: p.values.map((v) => {
        const price = ANIMAL_TOKEN_PRICES[`proc-animal-${v.value}`];
        return price === undefined ? v : { ...v, tokenPrice: price };
      }),
    }),
  };
}

/** Rounded to a tenth of a millimetre, so float noise does not reach the meta. */
const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;

/** Rounded to the millimetre, so float noise does not reach the listing. */
const mm = (v: number): number => Math.round(v * 1000) / 1000;

/** A record's year fields, from factTable.ts. */
function yearFields(id: string): Pick<CatalogRecord, "year" | "yearApprox" | "yearVariants"> {
  const y = yearOf(id);
  if (!y) return {};
  return {
    year: y.year,
    ...(y.approx ? { yearApprox: true as const } : {}),
    ...(y.variants?.length ? { yearVariants: y.variants.map((v) => ({ params: { ...v.params }, year: v.year })) } : {}),
  };
}

export function catalogRecord(entry: MetaEntry, facts: BuiltFacts, references: ReferenceImage[] = [], openttd?: OpenttdProperties): CatalogRecord {
  const scenery = sceneryOf(entry);
  return {
    ...entry,
    thumbUrl: `thumbs/${entry.thumb}`,
    jsUrl: `js/${entry.js}`,
    jsBytes: facts.jsBytes,
    jsGzipBytes: facts.jsGzipBytes,
    ...(facts.jsHash ? { jsHash: facts.jsHash } : {}),
    thumbBytes: facts.thumbBytes,
    triangles: facts.triangles,
    vertices: facts.vertices,
    primitives: facts.primitives,
    materials: facts.materials,
    sizeX: mm(facts.max[0] - facts.min[0]),
    sizeY: mm(facts.max[1] - facts.min[1]),
    sizeZ: mm(facts.max[2] - facts.min[2]),
    references,
    ...(scenery ? { scenery } : {}),
    ...(openttd ? { openttd: JSON.parse(JSON.stringify(openttd)) as OpenttdProperties } : {}),
    ...(countryOf(entry.id) ? { country: countryName(countryOf(entry.id)!) } : {}),
    ...yearFields(entry.id),
    ...(makerOf(entry.id) ? { maker: makerOf(entry.id)! } : {}),
    ...(makerOf(entry.id) && makerNativeOf(makerOf(entry.id)!) ? { makerNative: makerNativeOf(makerOf(entry.id)!)! } : {}),
    ...(namesOf(entry.id).length ? { names: [...namesOf(entry.id)] } : {}),
    ...(blurbOf(entry.id) ? { blurb: blurbOf(entry.id)! } : {}),
    ...(linksOf(entry.id).length ? { links: linksOf(entry.id).map((l) => ({ ...l })) } : {}),
    ...(historyOf(entry.id).length ? { history: historyOf(entry.id).map((h) => ({ ...h })) } : {}),
    ...(isDraft(entry.id) ? { draft: true as const } : {}),
    ...(isInbox(entry.id) ? { inbox: true as const } : {}),
  };
}
