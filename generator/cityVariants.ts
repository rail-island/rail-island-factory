// A building's city facts (docs/models/game-properties.md, "City facts"): what the
// game's city generator needs to know of a building to stand it, stated by the
// building itself and never by a block. Blocks choose (generator/sets/blockType.ts:
// a block type's `hosts` select buildings by these facts or by model id); a building
// only says what it is:
//
//   - its USE (house, shop, office, industry, civic, landmark), its STYLE (rural,
//     historic, classic, modern, socialist) and free TAGS (tower, panel, burgher, ...)
//     the block types' host selectors match;
//   - whether it suits a block's CORNER (it reads well with a flank on the cross street);
//   - the SHAPE parameters a city may vary, each combination exported with its measured
//     size and its HEIGHT in metres, so the game sizes a lot and keeps a street's
//     heights in step without building anything;
//   - the COLOUR parameters (the design's `finishParams`, which change no geometry),
//     every value tagged with the named palettes it belongs to (COLOUR_TAGS);
//   - the sides it can draw as a blank party wall (its `partyLeft` ... parameters).
//
// The facts come from the design's family (CITY_FAMILIES, keyed by its catalog family:
// an authoring shorthand, never exported as such) and the design's own statement
// (`game.city`, or DESIGN_CITY), the design winning. A building of no city family is
// placed by hand only, and so is one that opts out (NOT_IN_CITIES). The export writes
// the result as `game.city`.
//
// No node: imports.

import { offeredValues } from "./paramOffers.ts";
import { paramApplies, resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { ALL_PALETTES, PARTY_SIDES, STYLES, USES, partyParam } from "./sets/blockType.ts";

/** The game's studs per metre: a variant's height is exported in metres. */
export const STUDS_PER_METRE = 1.5;

/** What a design may state of its city use (`game.city`), replacing its family's defaults. */
export interface CityUse {
  /** The shape parameters a city may vary; the others stay at their defaults. */
  vary?: string[];
  /** The values of a varied parameter a city may take (all of them when absent). */
  values?: Record<string, string[]>;
  use?: (typeof USES)[number];
  style?: (typeof STYLES)[number];
  tags?: string[];
  corner?: boolean;
}

/** One shape variant a city may stand, as exported: its non-default values, size and height. */
export interface CityVariant {
  params?: ParamValues;
  /** The built model's extent (x, y, z) in its own units, at scale 1. */
  size: [number, number, number];
  /** Its height in metres at scale 1 (size y over STUDS_PER_METRE). */
  height: number;
}

/** A colour parameter as exported: each value with the palettes it belongs to. */
export interface CityColour {
  name: string;
  values: { value: string; palettes: string[] }[];
}

/** What the export writes as a building's `game.city`. */
export interface CityExport {
  use: (typeof USES)[number];
  style: (typeof STYLES)[number];
  tags?: string[];
  corner?: true;
  variants: CityVariant[];
  colours?: CityColour[];
  party?: string[];
}

/** A city family's defaults: what its designs are, and the shape parameters a city varies of them. */
export interface CityFamily {
  use: (typeof USES)[number];
  style: (typeof STYLES)[number];
  tags?: readonly string[];
  corner?: boolean;
  vary: readonly string[];
  values?: Readonly<Record<string, readonly string[]>>;
}

/**
 * The city families, keyed by the catalog family a design is listed in (its catalog
 * `group`): the facts each design of the family states unless it states its own.
 */
export const CITY_FAMILIES: Readonly<Record<string, CityFamily>> = {
  village: { use: "house", style: "rural", tags: ["cottage"], vary: ["storeys", "roofShape"] },
  village_red: { use: "house", style: "rural", tags: ["cottage", "timber"], vary: ["pitch"] },
  commercial: { use: "shop", style: "modern", vary: ["storeys", "width"] },
  comm_classic: { use: "shop", style: "classic", tags: ["townhouse"], vary: ["storeys", "width", "bays", "roof"] },
  // a skyscraper's landmark size outgrows a city lot
  skyscraper_c: { use: "office", style: "modern", tags: ["skyscraper"], vary: ["size"], values: { size: ["compact", "medium", "standard"] } },
  industry: { use: "industry", style: "classic", vary: ["size"] },
  towers: { use: "civic", style: "classic", tags: ["tower"], vary: ["storeys"] },
  panel: { use: "house", style: "socialist", tags: ["panel"], vary: ["sections", "storeys", "roofShape", "facade", "balconies"] },
  // the old-town houses vary their shape but not the ground floor: a block keeps each
  // house's own arcade or shop fronts, and the gable kinds stay with their house
  oldtown: { use: "house", style: "historic", tags: ["burgher"], vary: ["storeys", "width", "gable", "tiers", "top", "crest", "turret", "form"] },
  oldtown_grand: { use: "house", style: "historic", tags: ["burgher", "grand"], vary: ["storeys", "width", "crown", "pediment"] },
  oldtown_corner: { use: "house", style: "historic", tags: ["burgher"], corner: true, vary: ["storeys", "width", "turret"] },
  hist_center: { use: "landmark", style: "historic", vary: [] },
  // the fountains a city places on its squares and in its parks (no block type hosts them)
  decor: { use: "decor", style: "classic", tags: ["fountain"], vary: [] },
};

/** Designs whose facts or varied parameters differ from their family's. */
export const DESIGN_CITY: Readonly<Record<string, CityUse>> = {
  "proc-building-castle": { vary: ["layout"] },
  "proc-building-fountain-modern": { style: "modern" },
  "proc-building-ind-chimney-basic": { vary: ["height", "style"] },
  "proc-building-ind-detail-tank": { vary: ["layout"] },
  "proc-building-tower-bell": { vary: ["storeys", "roof"] },
  "proc-building-tower-radio": { vary: ["bays"] },
  "proc-building-tower-stone": { vary: ["storeys", "banners"] },
  "proc-building-tower-transmission": { vary: ["arms"] },
  "proc-building-tower-watch": { vary: ["storeys", "banners"] },
};

/** Designs of a city family that no city builds: wider than any city lot at their placed scale, standing at sea, or not yet tuned. */
export const NOT_IN_CITIES: ReadonlySet<string> = new Set([
  "proc-building-chemical-factory",
  "proc-building-industry-farm",
  "proc-building-industry-iron-mine",
  "proc-building-industry-logging-camp",
  "proc-building-industry-mine",
  "proc-building-industry-offshore-platform",
  "proc-building-industry-oil-pump",
  "proc-building-industry-power-plant",
  "proc-building-industry-quarry",
  "proc-building-industry-sand-pit",
  "proc-building-sky-dark-slab",
  "proc-building-sky-twin-towers",
  "proc-building-village-alpine-hut",
]);

type Palette = (typeof ALL_PALETTES)[number];

/**
 * The palettes each colour value belongs to, by parameter name and value. A value
 * absent here (a design's `original` finish) is neutral: it suits every palette a
 * little (blockType.ts, UNTAGGED_COLOUR).
 */
export const COLOUR_TAGS: Readonly<Record<string, Readonly<Record<string, readonly Palette[]>>>> = {
  roof: {
    green: ["earth", "cool"], red: ["warm", "brick", "vivid"], brown: ["earth", "warm"], slate: ["stone", "cool"], blue: ["cool"],
    moss: ["earth"], ochre: ["warm", "earth"], terracotta: ["brick", "warm"],
  },
  walls: {
    white: ["stone", "pastel", "cool"], cream: ["warm", "pastel"], ochre: ["warm", "earth"], rose: ["pastel", "warm"],
    sage: ["pastel", "cool", "earth"], ivory: ["pastel", "stone"], chalk: ["stone", "pastel"], charcoal: ["stone", "cool"],
    grey: ["stone", "cool"], yellow: ["warm", "pastel", "vivid"], red: ["brick", "warm", "vivid"], orange: ["warm", "brick", "vivid"],
    green: ["earth", "cool", "vivid"], blue: ["cool", "pastel", "vivid"],
  },
  cladding: { anthracite: ["stone", "cool"], timber: ["earth", "warm"], sand: ["earth", "warm"], teal: ["cool"] },
  timber: { oak: ["warm", "earth"], walnut: ["earth", "brick"], weathered: ["stone", "earth"] },
  accent: {
    blue: ["cool"], coral: ["warm", "pastel"], gold: ["warm"], green: ["earth", "cool"], plum: ["pastel"], red: ["brick", "warm"],
    orange: ["warm", "brick"],
  },
  finish: { blue: ["cool"], brick: ["brick", "warm"], cream: ["pastel", "warm"], sage: ["pastel", "cool"], sand: ["earth", "warm"] },
  glazing: { blue: ["cool"], bronze: ["warm", "earth"], jade: ["cool", "pastel"] },
  structure: { graphite: ["stone", "cool"], limestone: ["stone", "warm"] },
};

/**
 * The city style a landmark suggests when a city is founded round it (exported as
 * `game.plaza.style`; the game's style picker opens at it): the landmarks named
 * here, else rural for a landmark only villages stand, else historic.
 */
export const LANDMARK_STYLES: Readonly<Record<string, string>> = {
  "bld-atomium": "modern",
  "bld-louvre-pyramid": "modern",
  "bld-reichstag": "modern",
  "bld-statue-of-liberty": "modern",
  "bld-bandstand": "garden",
  "bld-war-memorial": "garden",
};

/** The city style a landmark with `plaza` (its plaza use) suggests. */
export function landmarkStyle(id: string, plaza: { cities: readonly string[] }): string {
  const own = LANDMARK_STYLES[id];
  if (own) return own;
  return plaza.cities.length > 0 && plaza.cities.every((c) => c === "village") ? "rural" : "historic";
}

/** Whether a design is built by cities: of a city family and not opted out. */
export function inCities(id: string, family: string | undefined): boolean {
  return !!family && !!CITY_FAMILIES[family] && !NOT_IN_CITIES.has(id);
}

/** The sides a design can draw as a blank party wall: those it has a `party<Side>` parameter for. */
export function partySidesOf(specs: readonly ParamSpec[] | undefined): string[] {
  return PARTY_SIDES.filter((s) => (specs ?? []).some((p) => p.name === partyParam(s)));
}

/** A design's city use: its family's defaults with what the design states (declared, else DESIGN_CITY) on top. */
export function cityUseOf(id: string, family: string, declared?: CityUse): Required<Pick<CityUse, "use" | "style" | "vary">> & CityUse {
  const f = CITY_FAMILIES[family]!;
  const own = declared ?? DESIGN_CITY[id] ?? {};
  const values: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(f.values ?? {})) values[k] = [...v];
  for (const [k, v] of Object.entries(own.values ?? {})) values[k] = [...v];
  return {
    use: own.use ?? f.use,
    style: own.style ?? f.style,
    tags: [...(own.tags ?? f.tags ?? [])],
    corner: own.corner ?? f.corner ?? false,
    vary: [...(own.vary ?? f.vary)],
    values,
  };
}

/**
 * The shape selections a city may stand of a design: every combination of its
 * varied parameters (only the values allowed), defaults first; each as the
 * non-default values it names. Empty when no city builds it.
 */
export function cityShapes(design: Pick<ProceduralDesign, "id" | "params" | "finishParams">, family: string | undefined, declared?: CityUse): ParamValues[] {
  if (!inCities(design.id, family)) return [];
  const specs = design.params ?? [];
  const finish = new Set(design.finishParams ?? []);
  const use = cityUseOf(design.id, family!, declared);
  const vary = use.vary.filter((n) => !finish.has(n) && specs.some((s) => s.name === n));
  const allowed = (s: ParamSpec, chosen: ParamValues): string[] => {
    const only = use.values?.[s.name];
    const values = offeredValues(s, chosen).map((v) => v.value).filter((v) => !only || only.includes(v));
    return [s.default, ...values.filter((v) => v !== s.default)].filter((v, i, a) => values.includes(v) && a.indexOf(v) === i);
  };
  let combos: ParamValues[] = [{}];
  for (const s of specs) {
    if (!vary.includes(s.name)) continue;
    combos = combos.flatMap((c) => {
      const chosen = { ...resolveParams(specs, c) };
      return paramApplies(s, chosen) ? allowed(s, chosen).map((v) => (v === s.default ? { ...c } : { ...c, [s.name]: v })) : [c];
    });
  }
  return combos;
}

/** The colour parameters a city varies of a design, each value tagged (an untagged value has no palettes). */
export function cityColours(design: Pick<ProceduralDesign, "params" | "finishParams">): CityColour[] {
  const specs = design.params ?? [];
  return (design.finishParams ?? [])
    .map((name) => specs.find((s) => s.name === name))
    .filter((s): s is ParamSpec => !!s && !s.when)
    .map((s) => ({ name: s.name, values: s.values.map((v) => ({ value: v.value, palettes: [...(COLOUR_TAGS[s.name]?.[v.value] ?? [])] })) }));
}

/** A variant's height in metres from its measured extent (its y, in studs at scale 1). */
export function heightMetres(size: readonly [number, number, number]): number {
  return Math.round((size[1] / STUDS_PER_METRE) * 100) / 100;
}

/**
 * A design's `game.city`: its facts, its shape variants each measured by `measure`
 * (the built model's extent at those values) with its height in metres, its colour
 * parameters and its party sides; null when no city builds it.
 */
export function cityExport(
  design: Pick<ProceduralDesign, "id" | "params" | "finishParams">,
  family: string | undefined,
  measure: (values: ParamValues) => [number, number, number],
  declared?: CityUse,
): CityExport | null {
  const shapes = cityShapes(design, family, declared);
  if (!shapes.length) return null;
  const use = cityUseOf(design.id, family!, declared);
  const r4 = (n: number): number => Math.round(n * 1e4) / 1e4;
  const variants = shapes.map((params) => {
    const [x, y, z] = measure(params);
    const size: [number, number, number] = [r4(x), r4(y), r4(z)];
    return { ...(Object.keys(params).length ? { params } : {}), size, height: heightMetres(size) };
  });
  const colours = cityColours(design);
  const party = partySidesOf(design.params);
  return {
    use: use.use, style: use.style,
    ...(use.tags?.length ? { tags: use.tags } : {}),
    ...(use.corner ? { corner: true as const } : {}),
    variants,
    ...(colours.length ? { colours } : {}),
    ...(party.length ? { party } : {}),
  };
}

/** The extent (x, y, z) of a built model's positions. */
export function extentOf(positions: ArrayLike<number>): [number, number, number] {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i]!, y = positions[i + 1]!, z = positions[i + 2]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return positions.length ? [maxX - minX, maxY - minY, maxZ - minZ] : [0, 0, 0];
}
