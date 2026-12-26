// Every site preview design (docs/models/previews.md), one per type, filed by the
// site's categories: Structures, Rails and roads, City blocks, Textures, and the
// Props drawn by a set module. Each family is one source module (one bundle); the
// designs bind its shared build functions to their type (design.ts `bound`) and take
// their titles from the set registry. Node-free, but kept apart from the build
// modules so the registry's text never rides in a preview's bundle.

import { boundDesign, type ParamSpec, type ParamValues, type ProceduralDesign } from "../design.ts";
import type { MeshBuilder } from "../meshBuilder.ts";
import { SETS, type SetName } from "../sets/registry.ts";
import { TEXTURE_NAMES } from "../surfaces.ts";
import * as blockType from "../sets/blockType.ts";
import { idPart, previewCatalog, type PreviewCategory } from "./sketch.ts";
import { bridgeParams, bridgePreview, bridgePreviewLod } from "./bridges.ts";
import { cityWallParams, cityWallPreview, cityWallPreviewLod } from "./cityWalls.ts";
import { ROAD_STATION_PARAMS, STATION_PARAMS, roadStationPreview, roadStationPreviewLod, stationPreview, stationPreviewLod } from "./stations.ts";
import {
  AIRPORT_PARAMS, BUS_STOP_PARAMS, DAM_PARAMS, PORTAL_PARAMS, PORT_PARAMS, airportPreview, airportPreviewLod, busStopPreview, busStopPreviewLod,
  CABLE_CAR_PARAMS, cableCarStationPreview, cableCarStationPreviewLod, damPreview, damPreviewLod, portPreview, portPreviewLod, tunnelPortalPreview, tunnelPortalPreviewLod,
} from "./structures.ts";
import { WAY_PARAMS, decorationPreview, decorationPreviewLod, railTypePreview, railTypePreviewLod, ROAD_KINDS, roadKindParams, roadKindPreview, roadKindPreviewLod, roadTypePreview, roadTypePreviewLod } from "./ways.ts";
import { LINE_PARAMS, cableCarLinePreview, cableCarLinePreviewLod } from "./cableCarLine.ts";
import { LINE_PREVIEW_ID } from "../cableCarLineIds.ts";
import { MAST_PARAMS, PYLON_PARAMS, catenaryPreview, catenaryPreviewLod, pylonPreview, pylonPreviewLod } from "./props.ts";
import { texturePreview, texturePreviewLod } from "./textures.ts";
import { PLATFORM_PARAMS, platformPreview, platformPreviewLod } from "./platforms.ts";
import { metroStationParams, metroStationPreview, metroStationPreviewLod } from "./metroStations.ts";
import { BLOCK_PARAMS } from "./blockKit.ts";
import { blockPreviewVillage, blockPreviewVillageLod } from "./blocksVillage.ts";
import { blockPreviewCommercial, blockPreviewCommercialLod } from "./blocksCommercial.ts";
import { blockPreviewIndustry, blockPreviewIndustryLod } from "./blocksIndustry.ts";
import { blockPreviewTower, blockPreviewTowerLod } from "./blocksTower.ts";
import { blockPreviewHighrise, blockPreviewHighriseLod } from "./blocksHighrise.ts";
import { blockPreviewPanel, blockPreviewPanelLod } from "./blocksPanel.ts";
import { blockPreviewOldTown, blockPreviewOldTownLod } from "./blocksOldTown.ts";
import { blockPreviewHistoric, blockPreviewHistoricLod } from "./blocksHistoric.ts";

type Builder = (values: ParamValues | undefined, type: string) => MeshBuilder;

/** One family of preview designs: the source module its build functions are exported from. */
export interface PreviewFamily { source: string; designs: ProceduralDesign[] }

interface Spec {
  category: PreviewCategory;
  /** The site's second chip row: the set, or another grouping. */
  group: string;
  /** The id's prefix after `proc-preview-`. */
  prefix: string;
  build: Builder;
  buildLod: Builder;
  /** The pages' parameters: one list, or each type's own. */
  params?: ParamSpec[] | ((type: string) => ParamSpec[]);
  lodTriangles?: ProceduralDesign["lodTriangles"];
  /** False when the types are not set types (the texture library's photo sets): no game id. */
  setTypes?: boolean;
  sourceTree?: false;
}

/** One design per (type id, title), bound to the family's build functions. */
function designs(spec: Spec, types: ReadonlyArray<{ id: string; label: string }>): ProceduralDesign[] {
  return types.map((t) => ({
    id: `proc-preview-${spec.prefix}-${idPart(t.id)}`,
    title: t.label,
    ...boundDesign(spec.build, spec.buildLod, t.id),
    ...(spec.params ? { params: typeof spec.params === "function" ? spec.params(t.id) : spec.params } : {}),
    lodTriangles: spec.lodTriangles ?? 500,
    catalog: previewCatalog(spec.category, spec.group, spec.setTypes === false ? undefined : t.id),
    ...(spec.sourceTree === false ? { sourceTree: false as const } : {}),
  }));
}

const typesOf = (set: SetName): ReadonlyArray<{ id: string; label: string }> => SETS.find((d) => d.set === set)!.types;

/** A structure set's pages: one per type, in the set's picker order. */
function structures(set: SetName, prefix: string, build: Builder, buildLod: Builder, params?: ParamSpec[]): ProceduralDesign[] {
  return designs({ category: "Structures", group: set, prefix, build, buildLod, params }, typesOf(set));
}

export const PREVIEW_FAMILIES: readonly PreviewFamily[] = [
  // a bridge's distant level is the set module's (bridge.lowDetailBoxes, what the game
  // draws far away): 500 + 1,500 per 100 studs, 3,000 on the 160-stud fixture
  { source: "previews/bridges.ts", designs: designs({ category: "Structures", group: "bridge", prefix: "bridge", build: bridgePreview, buildLod: bridgePreviewLod, params: bridgeParams, lodTriangles: 3000 }, typesOf("bridge")) },
  // a city wall's L-shaped run with its towers and a gate; its distant level is the set
  // module's (detail "low"), a slab per stretch and a box or prism per tower
  { source: "previews/cityWalls.ts", designs: designs({ category: "Structures", group: "cityWall", prefix: "city-wall", build: cityWallPreview, buildLod: cityWallPreviewLod, params: cityWallParams, lodTriangles: 3000 }, typesOf("cityWall")) },
  {
    source: "previews/stations.ts",
    designs: [
      ...structures("station", "station", stationPreview, stationPreviewLod, STATION_PARAMS),
      ...structures("roadStation", "road-station", roadStationPreview, roadStationPreviewLod, ROAD_STATION_PARAMS),
    ],
  },
  // a platform's distant level keeps its deck and roofs swept along the curve, and both tracks
  { source: "previews/platforms.ts", designs: designs({ category: "Structures", group: "platform", prefix: "platform", build: platformPreview, buildLod: platformPreviewLod, params: PLATFORM_PARAMS, lodTriangles: 3000 }, typesOf("platform")) },
  // a metro station cut open; its distant level keeps the shell, the decks and the columns
  { source: "previews/metroStations.ts", designs: designs({ category: "Structures", group: "metroStation", prefix: "metro-station", build: metroStationPreview, buildLod: metroStationPreviewLod, params: metroStationParams, lodTriangles: 3000 }, typesOf("metroStation")) },
  {
    source: "previews/structures.ts",
    designs: [
      ...structures("busStop", "bus-stop", busStopPreview, busStopPreviewLod, BUS_STOP_PARAMS),
      ...structures("cableCarStation", "cable-car-station", cableCarStationPreview, cableCarStationPreviewLod, CABLE_CAR_PARAMS),
      ...structures("port", "port", portPreview, portPreviewLod, PORT_PARAMS),
      ...structures("airport", "airport", airportPreview, airportPreviewLod, AIRPORT_PARAMS),
      ...designs({ category: "Structures", group: "dam", prefix: "dam", build: damPreview, buildLod: damPreviewLod, params: DAM_PARAMS, lodTriangles: 12000 }, typesOf("dam")),
      ...structures("tunnelPortal", "tunnel-portal", tunnelPortalPreview, tunnelPortalPreviewLod, PORTAL_PARAMS),
    ],
  },
  {
    source: "previews/ways.ts",
    designs: [
      ...designs({ category: "Rails and roads", group: "railType", prefix: "rail-type", build: railTypePreview, buildLod: railTypePreviewLod, params: WAY_PARAMS }, typesOf("railType")),
      ...designs({ category: "Rails and roads", group: "roadType", prefix: "road-type", build: roadTypePreview, buildLod: roadTypePreviewLod, params: WAY_PARAMS }, typesOf("roadType")),
      ...designs({ category: "Rails and roads", group: "roadType", prefix: "road-kind", build: roadKindPreview, buildLod: roadKindPreviewLod, params: roadKindParams, setTypes: false }, ROAD_KINDS),
      ...designs({ category: "Rails and roads", group: "decoration", prefix: "decoration", build: decorationPreview, buildLod: decorationPreviewLod, params: WAY_PARAMS, lodTriangles: 12000 }, typesOf("decoration")),
    ],
  },
  // a short line of the chosen cabin between two stations of the chosen type, its cabins
  // running as the game runs them (a `time` clip); its distant level is two stations' low
  // levels, the pylon's, the ropes and a box per cabin
  {
    source: "previews/cableCarLine.ts",
    designs: [{
      id: LINE_PREVIEW_ID, title: "Cable Car Line", build: cableCarLinePreview, buildLod: cableCarLinePreviewLod,
      params: LINE_PARAMS, lodTriangles: 3000, catalog: previewCatalog("Structures", "cableCarStation"),
    }],
  },
  {
    source: "previews/props.ts",
    designs: [
      { id: "proc-preview-cablecar-pylon", title: "Cable Car Pylon", build: pylonPreview, buildLod: pylonPreviewLod, params: PYLON_PARAMS, catalog: previewCatalog("Props", "props") },
      ...typesOf("catenaryStyle").flatMap((t) => designs({
        category: "Props", group: "props", prefix: "catenary", build: catenaryPreview, buildLod: catenaryPreviewLod,
        ...(t.id === "rail_mast" ? { params: MAST_PARAMS } : {}),
      }, [t])),
    ],
  },
  {
    source: "previews/textures.ts",
    designs: designs({ category: "Textures", group: "texture", prefix: "texture", build: texturePreview, buildLod: texturePreviewLod, setTypes: false },
      TEXTURE_NAMES.map((name) => ({ id: name, label: name[0]!.toUpperCase() + name.slice(1) }))),
  },
  ...blockFamilies(),
];

/** The block types by the family module whose pools they draw from. */
function blockFamilies(): PreviewFamily[] {
  const FAMILY: Record<string, string> = {
    houses: "Village", street: "Commercial", highrise: "Highrise", industrial: "Industry", towerblock: "Tower", panel_estate: "Panel", old_town: "OldTown", landmark: "Historic",
  };
  const family = (id: string): string => FAMILY[id] ?? "Historic";
  const builders: Record<string, [Builder, Builder]> = {
    Village: [blockPreviewVillage, blockPreviewVillageLod], Commercial: [blockPreviewCommercial, blockPreviewCommercialLod],
    Industry: [blockPreviewIndustry, blockPreviewIndustryLod], Tower: [blockPreviewTower, blockPreviewTowerLod],
    Highrise: [blockPreviewHighrise, blockPreviewHighriseLod], Historic: [blockPreviewHistoric, blockPreviewHistoricLod],
    Panel: [blockPreviewPanel, blockPreviewPanelLod], OldTown: [blockPreviewOldTown, blockPreviewOldTownLod],
  };
  return Object.entries(builders).map(([name, [build, buildLod]]) => ({
    source: `previews/blocks${name}.ts`,
    designs: typesOf("blockType").filter((t) => family(t.id) === name).flatMap((t) => {
      const meta = blockType.TYPE_META[t.id];
      return designs({ category: "City blocks", group: meta?.zone ?? "other", prefix: "block", build, buildLod, params: BLOCK_PARAMS, lodTriangles: 12000, sourceTree: false }, [t]);
    }),
  }));
}
