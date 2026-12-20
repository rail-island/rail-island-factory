// The block types of the game's city generator (docs/models/sets.md, "Block types"):
// what a block of a settlement is, what it HOSTS and HOW it is laid out. A block type
// names the buildings it hosts by selectors over the buildings' own facts (their use,
// style and tags, cityVariants.ts) or by model id, each with a weight and a role
// (the frontage, a corner, the block's centre, or the one building of a solo block);
// its layout (the spacings it may take, its height range in metres, how strongly one
// model leads a frontage); what fills its interior; and where it wants to stand
// (`fits`: curves over the site the game measures -- distance from the centre, a
// frontage on the main street, the shore, the slope, the block's size). A city
// style (cityStyle.ts) says how much of each a city has.
//
// Beside the data, the module holds the one fill both the game and the site's block
// previews run: matching hosts, picking a building for a frontage slot, sampling its
// colours, walking a frontage (corners first, a lead model with accents, heights in
// step), and finding the walls two buildings share (party walls, which the buildings
// then draw without windows).
//
// Pure, deterministic, no imports: the game reads the data from blockType.meta.json
// (TYPE_META) and runs the functions from blockType.js.

/** The settlement sizes a block type may need (its `minSize`) or cap (`limits`). */
export const CITY_TYPES = ["village", "town", "city"] as const;
/** What a building is (its `game.city.use`). */
export const USES = ["house", "shop", "office", "industry", "civic", "landmark", "decor"] as const;
/** A building's architectural style (its `game.city.style`). */
export const STYLES = ["rural", "historic", "classic", "modern", "socialist"] as const;
/** The styles an older city leans to (a city style's era below zero), the rest a newer one. */
export const OLD_STYLES: readonly ["rural", "historic", "classic"] = ["rural", "historic", "classic"];
/** A block type's zone: the family the player can ask a block to be, and neighbours cohere by. */
export const ZONES = ["residential", "commercial", "industrial", "historic", "civic"] as const;
/** The site features the game measures for a block, each 0..1 (docs/gameplay/city-blocks.md). */
export const FEATURES = ["centre", "mainRoad", "water", "slope", "size"] as const;
/** What fills a block's interior behind its frontages. */
export const INTERIORS = ["courtyard", "garden", "yard"] as const;
/** A host's role in its block: a frontage slot (default), a corner, the centre, the one building of a solo block. */
export const ROLES = ["front", "corner", "center", "solo"] as const;
/**
 * The road decorations a block type asks for beside it. A city never walls its
 * streets: a noise wall in town read as a fence round nothing, so none is offered.
 */
export const DECORATIONS = ["fence_village", "fence_industrial"] as const;
/** What a block's open ground is paved with (null keeps the island's biome). */
export const GROUNDS = ["pavement", "concrete"] as const;

/**
 * The named colour schemes. A building's colour values (a roof, a wall finish) are
 * tagged with the palettes they belong to (the factory's cityVariants.ts); a block
 * picks one palette and its buildings prefer the values tagged with it.
 */
export const PALETTES = ["warm", "earth", "brick", "pastel", "cool", "stone"] as const;
/**
 * Palettes only the block types that list them (`extraPalettes`) roll: a block of any
 * other type rolls the PALETTES alone, so adding one changes no other type's rolls.
 */
export const EXTRA_PALETTES = ["vivid"] as const;
/** Every palette a building's colour value may be tagged with. */
export const ALL_PALETTES: readonly ["warm", "earth", "brick", "pastel", "cool", "stone", "vivid"] = [...PALETTES, ...EXTRA_PALETTES];
/**
 * The height presets a block rolls and the block tools offer: each a share of the
 * type's height range (`mixed` the whole of it).
 */
export const HEIGHT_PRESETS: Readonly<Record<"mixed" | "low" | "mid" | "tall", readonly [number, number]>> = {
  mixed: [0, 1], low: [0, 0.45], mid: [0.3, 0.75], tall: [0.55, 1],
};
export const BLOCK_HEIGHTS = ["mixed", "low", "mid", "tall"] as const;
/** The sides of a building a neighbour may stand against: front is +Z (the street), right is +X. */
export const PARTY_SIDES = ["front", "back", "left", "right"] as const;
/** A party wall's parameter value: the side drawn blank, without windows. */
export const PARTY_BLANK = "yes";

/** How tightly a block's frontages pack: the numbers a spacing value stands for. */
export interface Spacing {
  /** Studs always left after a building before the next may start (0: wall to wall). */
  gap: number;
  /** Extra gap rolled on top of `gap` (0..jitter studs). */
  jitter: number;
  /** Studs between a building's street face and the street deck's edge (one per frontage). */
  setback: number;
  /** Added to the city's per-slot density (clamped to 0..0.98). */
  densityBoost: number;
  /** Corner clearance at the start of a frontage, plus 0..cornerJitter studs. */
  corner: number;
  cornerJitter: number;
  /** Whether it builds rows: the buildings that draw party walls are ROW_BIAS times commoner. */
  rows: boolean;
}

/**
 * The spacing values. `touching` stands buildings wall to wall (party walls where
 * both designs draw them, else `MIN_GAP` apart); `tight` is a terraced street whose
 * rows break now and then for a passage; `open` keeps detached houses apart; `wide`
 * is a garden suburb. Whatever the spacing, a gap narrower than `MIN_GAP` is never
 * left. The setback is half a terrain cell for the street spacings: the city
 * re-asserts its street decks after every pad and resolves a building it touched
 * on a foundation, so a terraced front can meet the kerb.
 */
export const SPACINGS: Readonly<Record<string, Spacing>> = {
  touching: { gap: 0, jitter: 0, setback: 2, densityBoost: 0.16, corner: 0, cornerJitter: 0, rows: true },
  tight: { gap: 1, jitter: 3, setback: 2, densityBoost: 0.12, corner: 0, cornerJitter: 2, rows: true },
  open: { gap: 2, jitter: 6, setback: 4, densityBoost: 0, corner: 2, cornerJitter: 4, rows: false },
  wide: { gap: 5, jitter: 8, setback: 6, densityBoost: -0.06, corner: 3, cornerJitter: 5, rows: false },
};
/** The narrowest gap two buildings of a frontage keep when they do not touch. */
export const MIN_GAP = 2.5;
/** How much commoner a building that draws party walls on its flanks is on a block that builds rows. */
export const ROW_BIAS = 8;
/** Metres two neighbours of a frontage may differ by when the second is the frontage's lead model. */
export const LEAD_STEP = 4;
/** Metres two neighbours may differ by when the second is an accent. */
export const ACCENT_STEP = 8;
/** Metres a main-street frontage's height window rises by (about a storey). */
export const MAIN_BOOST = 3;

/** A block's parameters: one value of each, rolled when the city grows it and stored on its record. */
export interface BlockParams {
  spacing: string;
  palette: string;
  /** The block's height window in metres: its buildings stand between these where any fits. */
  heightMin: number;
  heightMax: number;
}
/** The parameter rows the block tools show (height as a preset of the type's range). */
export const BLOCK_PARAM_NAMES = ["spacing", "colour", "height"] as const;

/** What a host selects: every condition named must hold. */
export interface HostMatch {
  model?: string;
  use?: (typeof USES)[number];
  style?: (typeof STYLES)[number][];
  /** Every tag listed. */
  tags?: string[];
  /** Only the buildings that suit a corner. */
  corner?: true;
}

/** One entry of a block type's hosts. */
export interface Host {
  match: HostMatch;
  weight: number;
  role?: (typeof ROLES)[number];
  /** Narrower than the model allows: only these values of a shape parameter. */
  values?: Record<string, string[]>;
}

/** A piecewise-linear curve over a 0..1 site feature: points (x, factor), x ascending. */
export type Curve = (readonly [number, number])[];

export interface BlockTypeData {
  zone: (typeof ZONES)[number];
  /** perimeter: frontage walks; solo: one building fills the block (a landmark). */
  placement: "perimeter" | "solo";
  hosts: Host[];
  layout: {
    /** The spacings it may take, with their weights. */
    spacing: Partial<Record<string, number>>;
    /** Its height range in metres, before the city's scale and the centre gradient. */
    height: [number, number];
    /** The height presets it rolls, with their weights. */
    presets: Partial<Record<(typeof BLOCK_HEIGHTS)[number], number>>;
    /** The share of a frontage's slots its lead model takes (0..1). */
    lead: number;
  };
  interior: (typeof INTERIORS)[number];
  /** Where it wants to stand: a factor per site feature (1 where absent). */
  fits: Partial<Record<(typeof FEATURES)[number], Curve>>;
  /** The smallest settlement that grows it (any when absent). */
  minSize?: (typeof CITY_TYPES)[number];
  /** The most blocks of this type one settlement of a size may have. */
  limits?: Partial<Record<(typeof CITY_TYPES)[number], number>>;
  /** No two neighbouring blocks may share one. */
  exclusionKey?: string;
  /**
   * The settlement sizes whose solo blocks of this type stand the settlement's
   * LANDMARK (a plaza landmark for that size, as a square would have) instead of a
   * solo host: a village's church.
   */
  landmarkIn?: (typeof CITY_TYPES)[number][];
  /** What lines a road beside its buildings: `kind`, raised only by buildings of `use` (any when absent). */
  decoration?: { kind: (typeof DECORATIONS)[number]; use?: (typeof USES)[number] };
  /** The extra palettes (EXTRA_PALETTES) a block of this type may roll, with their weights (each PALETTES one weighs 1). */
  extraPalettes?: Partial<Record<(typeof EXTRA_PALETTES)[number], number>>;
}

/** Every block type's data, by id (the registry's order and English names are in registry.ts). */
export const TYPE_META: Readonly<Record<string, BlockTypeData>> = {
  "houses": {
    "zone": "residential", "placement": "perimeter",
    "hosts": [
      { "match": { "use": "house", "style": ["rural"] }, "weight": 1 },
    ],
    "layout": { "spacing": { "open": 3, "wide": 1, "tight": 1, "touching": 1 }, "height": [3, 10], "presets": { "mixed": 3, "low": 1, "mid": 1 }, "lead": 0.3 },
    "interior": "garden",
    "fits": { "centre": [[0, 0.35], [0.5, 1], [1, 1.25]], "water": [[0, 1], [1, 1.3]], "slope": [[0, 1], [1, 0.9]] },
    "decoration": { "kind": "fence_village" },
  },
  "street": {
    "zone": "commercial", "placement": "perimeter",
    "hosts": [
      { "match": { "use": "shop", "style": ["modern"] }, "weight": 6 },
      { "match": { "use": "shop", "style": ["classic"] }, "weight": 4 },
    ],
    "layout": { "spacing": { "touching": 3, "tight": 4 }, "height": [5, 16], "presets": { "mixed": 2, "low": 2, "mid": 3, "tall": 1 }, "lead": 0.4 },
    "interior": "courtyard",
    "fits": { "centre": [[0, 1.3], [1, 0.6]], "mainRoad": [[0, 0.7], [1, 1.6]], "slope": [[0, 1], [0.6, 0.6], [1, 0.3]] },
    "minSize": "town",
  },
  "highrise": {
    "zone": "commercial", "placement": "perimeter",
    "hosts": [{ "match": { "use": "office", "tags": ["skyscraper"] }, "weight": 1 }],
    "layout": { "spacing": { "tight": 2, "open": 1 }, "height": [28, 60], "presets": { "mixed": 2, "tall": 1 }, "lead": 0.3 },
    "interior": "courtyard",
    "fits": { "centre": [[0, 1.6], [0.6, 0.5], [1, 0.15]], "mainRoad": [[0, 0.8], [1, 1.3]], "slope": [[0, 1], [0.5, 0.4], [1, 0.1]], "size": [[0, 0.5], [1, 1.2]] },
    "minSize": "city",
  },
  "industrial": {
    "zone": "industrial", "placement": "perimeter",
    "hosts": [
      { "match": { "use": "industry" }, "weight": 7 },
      { "match": { "use": "shop", "style": ["classic"] }, "weight": 3 },
    ],
    "layout": { "spacing": { "tight": 2, "open": 2 }, "height": [3, 40], "presets": { "mixed": 1 }, "lead": 0.3 },
    "interior": "yard",
    "fits": { "centre": [[0, 0.1], [0.5, 0.8], [1, 1.4]], "slope": [[0, 1.2], [0.4, 0.5], [0.7, 0]], "water": [[0, 1], [1, 1.3]], "size": [[0, 0.6], [1, 1.4]] },
    "minSize": "town",
    "decoration": { "kind": "fence_industrial", "use": "industry" },
  },
  "towerblock": {
    "zone": "civic", "placement": "perimeter",
    "hosts": [
      { "match": { "use": "shop", "style": ["classic"] }, "weight": 1 },
      { "match": { "tags": ["tower"] }, "weight": 1, "role": "center" },
    ],
    "exclusionKey": "tower",
    "layout": { "spacing": { "tight": 1, "touching": 1 }, "height": [5, 16], "presets": { "mixed": 2, "mid": 1 }, "lead": 0.5 },
    "interior": "courtyard",
    "fits": { "centre": [[0, 1.3], [1, 0.3]], "slope": [[0, 1], [0.6, 0.5], [1, 0.2]] },
    "minSize": "town",
  },
  "panel_estate": {
    "zone": "residential", "placement": "perimeter",
    "hosts": [{ "match": { "use": "house", "tags": ["panel"] }, "weight": 1 }],
    "layout": { "spacing": { "open": 3, "wide": 2, "touching": 1 }, "height": [10, 30], "presets": { "mixed": 3, "low": 1, "mid": 2, "tall": 2 }, "lead": 0.7 },
    "interior": "garden",
    "fits": { "centre": [[0, 0.4], [0.6, 1.2], [1, 1]], "size": [[0, 0.6], [1, 1.4]], "slope": [[0, 1], [0.6, 0.5], [1, 0.2]] },
    "minSize": "town",
  },
  "old_town": {
    "zone": "historic", "placement": "perimeter",
    "hosts": [
      { "match": { "use": "house", "style": ["historic"] }, "weight": 6 },
      { "match": { "tags": ["grand"] }, "weight": 1 },
      { "match": { "use": "house", "style": ["historic"], "corner": true }, "weight": 1, "role": "corner" },
    ],
    "extraPalettes": { "vivid": 3 },
    "layout": { "spacing": { "touching": 4, "tight": 1 }, "height": [6, 24], "presets": { "mixed": 3, "low": 1, "mid": 2 }, "lead": 0.35 },
    "interior": "courtyard",
    "fits": { "centre": [[0, 2], [0.5, 0.6], [0.8, 0.1], [1, 0]], "mainRoad": [[0, 0.9], [1, 1.3]] },
    "minSize": "town",
    "limits": { "town": 3, "city": 6 },
  },
  "landmark": {
    "zone": "historic", "placement": "solo",
    "hosts": [{ "match": { "use": "landmark" }, "weight": 1, "role": "solo" }],
    "exclusionKey": "historical", "landmarkIn": ["village"],
    "layout": { "spacing": { "open": 1 }, "height": [0, 999], "presets": { "mixed": 1 }, "lead": 0 },
    "interior": "garden",
    "fits": { "centre": [[0, 1.5], [1, 0.6]], "water": [[0, 1], [1, 1.5]], "slope": [[0, 1], [1, 1.5]] },
    "limits": { "village": 1 },
  },
};

/** What a block's open ground is paved with, by its interior: a courtyard paved, a yard concrete, a garden the biome. */
export function groundOf(typeId: string): (typeof GROUNDS)[number] | null {
  const i = TYPE_META[typeId]?.interior;
  return i === "courtyard" ? "pavement" : i === "yard" ? "concrete" : null;
}

/**
 * The block types retired into the archetypes (the registry's aliases), each with
 * the block parameters it is read with: a saved city's `comm_low` block is a
 * `street` block of the `low` height preset. A parameter a block record stores
 * itself wins over these.
 */
export const RETIRED_PARAMS: Readonly<Record<string, { spacing?: string; palette?: string; height?: string }>> = {
  "village": {},
  "village_red": { "palette": "brick" },
  "comm_classic": {},
  "comm_large": { "height": "tall" },
  "comm_small": { "height": "low" },
  "comm_low": { "height": "low" },
  "comm_oldtown": { "spacing": "touching", "palette": "earth" },
  "comm_street": {},
  "comm_tenement": { "spacing": "touching", "height": "mid" },
  "skyscraper_a": {},
  "skyscraper_b": { "palette": "cool" },
  "industry": {},
  "tower": {},
  "historical": {},
};

// ---- site fit ----

/** A curve's factor at `x` (clamped to its ends; 1 for an empty curve). */
export function curveAt(curve: Curve | undefined, x: number): number {
  if (!curve || !curve.length) return 1;
  if (x <= curve[0]![0]) return curve[0]![1];
  for (let i = 1; i < curve.length; i++) {
    const [x1, y1] = curve[i]!;
    if (x <= x1) {
      const [x0, y0] = curve[i - 1]!;
      return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return curve[curve.length - 1]![1];
}

/** How well a block type fits a site: the product of its curves over the features measured (0: never). */
export function siteFit(typeId: string, site: Partial<Record<(typeof FEATURES)[number], number>>): number {
  const t = TYPE_META[typeId];
  if (!t) return 0;
  let f = 1;
  for (const name of FEATURES) {
    const x = site[name];
    if (x === undefined) continue;
    f *= Math.max(0, curveAt(t.fits[name], Math.max(0, Math.min(1, x))));
  }
  return f;
}

/** Whether a settlement of `size` grows the type (its `minSize`). */
export function sizeAllows(typeId: string, size: string): boolean {
  const min = TYPE_META[typeId]?.minSize;
  if (!min) return true;
  const at = (CITY_TYPES as readonly string[]).indexOf(size);
  return at < 0 || at >= CITY_TYPES.indexOf(min);
}

// ---- block parameters ----

/** A weighted roll over `weights` (keys in insertion order); the last key when the weights are all zero. */
function roll(weights: readonly (readonly [string, number])[], random: () => number): string {
  let total = 0;
  for (const [, w] of weights) total += Math.max(0, w);
  let r = random() * total;
  for (const [k, w] of weights) {
    if (w <= 0) continue;
    r -= w;
    if (r < 0) return k;
  }
  return weights[weights.length - 1]![0];
}

/** The values each parameter row of a block type may take, in a stable order. */
export function blockParamValues(typeId: string): { spacing: string[]; colour: string[]; height: string[] } {
  const t = TYPE_META[typeId];
  return {
    spacing: Object.keys(SPACINGS).filter((s) => (t?.layout.spacing[s] ?? 0) > 0),
    colour: [...PALETTES, ...EXTRA_PALETTES.filter((p) => (t?.extraPalettes?.[p] ?? 0) > 0)],
    height: [...BLOCK_HEIGHTS],
  };
}

/** How a city steers a block's parameters: its palettes, its neighbours' schemes, its height scale and the block's site. */
export interface ParamBias {
  /** The settlement's dominant palettes, strongest first. */
  palettes?: readonly string[];
  /** The colour schemes of the blocks already grown next to this one. */
  neighbours?: readonly string[];
  /** The city's height scale (its style, size and Height slider; 1 when absent). */
  heightScale?: number;
  /** The block's distance from the centre, 0..1: heights fall toward the edge (0 when absent). */
  centre?: number;
}

/** How much a city's first and second dominant palette outweigh any other. */
export const CITY_PALETTE_WEIGHTS: readonly number[] = [6, 3];
/** The centre gradient: a block's height window is scaled by this at the centre ... */
export const GRADIENT_CENTRE = 1.15;
/** ... and by this at the city's edge. */
export const GRADIENT_EDGE = 0.75;

/** A height window in metres: a preset's share of the type's range, scaled, rounded to tenths. */
export function heightWindow(typeId: string, preset: string, scale = 1, centre = 0): [number, number] {
  const t = TYPE_META[typeId];
  const [lo, hi] = t?.layout.height ?? [0, 999];
  const [a, b] = HEIGHT_PRESETS[preset as keyof typeof HEIGHT_PRESETS] ?? HEIGHT_PRESETS.mixed;
  const g = GRADIENT_CENTRE + (GRADIENT_EDGE - GRADIENT_CENTRE) * Math.max(0, Math.min(1, centre));
  const k = (hi >= 999 ? 1 : scale * g);
  const r1 = (n: number): number => Math.round(n * 10) / 10;
  return [r1((lo + (hi - lo) * a) * k), r1((lo + (hi - lo) * b) * k)];
}

/** The preset a stored height window reads as in the block tools: the one whose window lies nearest. */
export function presetOf(typeId: string, params: Pick<BlockParams, "heightMin" | "heightMax">, scale = 1, centre = 0): string {
  let best = "mixed";
  let bestD = Infinity;
  for (const p of BLOCK_HEIGHTS) {
    const [a, b] = heightWindow(typeId, p, scale, centre);
    const d = Math.abs(a - params.heightMin) + Math.abs(b - params.heightMax);
    if (d < bestD - 1e-9) {
      best = p;
      bestD = d;
    }
  }
  return best;
}

/**
 * A block's parameters: `fixed` values where given and valid for the type, the
 * rest rolled -- the spacing from the type's weights, the colour scheme from the
 * palettes with the city's dominant ones and the neighbours' schemes favoured,
 * the height window from a preset the type rolls, scaled by the city and the
 * centre gradient. Always draws three numbers, so a fixed value never shifts the
 * rolls after it.
 */
export function rollBlockParams(typeId: string, random: () => number, bias: ParamBias = {}, fixed: Partial<BlockParams> = {}): BlockParams {
  const t = TYPE_META[typeId];
  const spacingW = Object.keys(SPACINGS).map((s) => [s, t?.layout.spacing[s] ?? 0] as const);
  const presetW = BLOCK_HEIGHTS.map((h) => [h, t?.layout.presets[h] ?? 0] as const);
  const colourW = blockParamValues(typeId).colour.map((p) => {
    let w = (PALETTES as readonly string[]).includes(p) ? 1 : t?.extraPalettes?.[p as (typeof EXTRA_PALETTES)[number]] ?? 0;
    const at = (bias.palettes ?? []).indexOf(p);
    if (at >= 0) w *= CITY_PALETTE_WEIGHTS[at] ?? 1;
    const near = (bias.neighbours ?? []).filter((n) => n === p).length;
    w *= 1 + Math.min(2, near);
    return [p, w] as const;
  });
  const spacing = roll(spacingW.some(([, w]) => w > 0) ? spacingW : [["open", 1]], random);
  const preset = roll(presetW.some(([, w]) => w > 0) ? presetW : [["mixed", 1]], random);
  const palette = roll(colourW, random);
  const [heightMin, heightMax] = heightWindow(typeId, preset, bias.heightScale ?? 1, bias.centre ?? 0);
  const valid = blockParamValues(typeId);
  const okH = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
  const fixedH = okH(fixed.heightMin) && okH(fixed.heightMax) && fixed.heightMin <= fixed.heightMax;
  return {
    spacing: fixed.spacing && SPACINGS[fixed.spacing] ? fixed.spacing : spacing,
    palette: fixed.palette && valid.colour.includes(fixed.palette) ? fixed.palette : palette,
    heightMin: fixedH ? fixed.heightMin! : heightMin,
    heightMax: fixedH ? fixed.heightMax! : heightMax,
  };
}

/**
 * The block parameters a stored record is read with: its own values, then the
 * retired id's (RETIRED_PARAMS), keeping only what the module knows. A record of
 * before the height windows (a `colour` and a `height` preset) reads as the
 * palette and the preset's window of `typeId`. Missing ones are left for
 * rollBlockParams.
 */
export function storedBlockParams(typeId: string, storedId: string | null | undefined, own?: Readonly<Record<string, unknown>>): Partial<BlockParams> {
  const retired = storedId ? RETIRED_PARAMS[storedId] ?? {} : {};
  const out: Partial<BlockParams> = {};
  const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
  const spacing = str(own?.spacing) ?? retired.spacing;
  if (spacing) out.spacing = spacing;
  const palette = str(own?.palette) ?? str(own?.colour) ?? retired.palette;
  if (palette) out.palette = palette;
  const min = own?.heightMin, max = own?.heightMax;
  if (typeof min === "number" && typeof max === "number") {
    out.heightMin = min;
    out.heightMax = max;
  } else {
    const preset = str(own?.height) ?? retired.height;
    if (preset && (BLOCK_HEIGHTS as readonly string[]).includes(preset)) [out.heightMin, out.heightMax] = heightWindow(typeId, preset);
  }
  return out;
}

/** The spacing numbers of a block's parameters (an unknown value reads as `open`). */
export function spacingOf(params: Pick<BlockParams, "spacing">): Spacing {
  return SPACINGS[params.spacing] ?? SPACINGS.open!;
}

/** Whether a block of `typeId` lines its roads with its decoration. */
export function decorates(typeId: string): boolean {
  return !!TYPE_META[typeId]?.decoration;
}

/** Whether a building of `use` in a block of `typeId` raises the type's decoration. */
export function raisesDecoration(typeId: string, use: string | undefined): boolean {
  const d = TYPE_META[typeId]?.decoration;
  return !!d && (!d.use || d.use === use);
}

// ---- buildings ----

/** One colour parameter of a building a city may vary: each value with the palettes it belongs to. */
export interface ColourChoice {
  name: string;
  values: readonly { value: string; palettes: readonly string[] }[];
}

/**
 * One building a block may stand: a design at one selection of its shape
 * parameters, sized, with its facts. `key` is the caller's (a model reference);
 * the fill only passes it back.
 */
export interface FillCandidate {
  key: string;
  /** Its design (model id). */
  model: string;
  use: string;
  style: string;
  tags?: readonly string[];
  /** It suits a block's corner. */
  corner?: boolean;
  /** Its shape parameters' values (the ones a host's `values` narrows). */
  shape?: Readonly<Record<string, string>>;
  /** Along the street and into the block, studs. */
  w: number;
  d: number;
  /** Its height in metres as it stands. */
  height: number;
  /** How much commoner than the host's other candidates (default 1). */
  weight?: number;
  /** The sides it can draw as a blank party wall. */
  party?: readonly string[];
  /** Its colour parameters a city may vary. */
  colours?: readonly ColourChoice[];
}

/** Whether a host selects a candidate. */
export function hostMatches(h: Host, c: FillCandidate): boolean {
  const m = h.match;
  if (m.model !== undefined && c.model !== m.model) return false;
  if (m.use !== undefined && c.use !== m.use) return false;
  if (m.style !== undefined && !(m.style as readonly string[]).includes(c.style)) return false;
  if (m.tags !== undefined && !m.tags.every((t) => c.tags?.includes(t))) return false;
  if (m.corner && !c.corner) return false;
  if (h.values) {
    for (const [name, vals] of Object.entries(h.values)) {
      const v = c.shape?.[name];
      if (v !== undefined && !vals.includes(v)) return false;
    }
  }
  return true;
}

/** An era's factor on a building of `style`: an older city (era < 0) favours the old styles, a newer one the new. */
export function eraFactor(style: string, era = 0): number {
  if (!era) return 1;
  const old = (OLD_STYLES as readonly string[]).includes(style);
  return Math.pow(2, (old ? -era : era) * 1.5);
}

/** A host's candidates: the ones it selects, each weighted by its own weight and the era. */
export interface HostList {
  host: Host;
  list: FillCandidate[];
}

/** The hosts of a block type in `role` with the candidates each selects (an empty list kept, so the order is stable). */
export function hostLists(typeId: string, role: (typeof ROLES)[number], candidates: readonly FillCandidate[], era = 0): HostList[] {
  const t = TYPE_META[typeId];
  if (!t) return [];
  // a building made for a corner stands on the type's frontage only at its corner
  const corners = t.hosts.some((h) => h.role === "corner");
  return t.hosts
    .filter((h) => (h.role ?? "front") === role)
    .map((host) => ({ host, list: candidates.filter((c) => hostMatches(host, c) && (role !== "front" || !c.corner || !corners || host.match.corner)).map((c) => (era ? { ...c, weight: (c.weight ?? 1) * eraFactor(c.style, era) } : c)) }));
}

/** The candidates a block type hosts in `role`, deduplicated, in candidate order. */
export function roleCandidates(typeId: string, role: (typeof ROLES)[number], candidates: readonly FillCandidate[]): FillCandidate[] {
  const lists = hostLists(typeId, role, candidates);
  return candidates.filter((c) => lists.some((l) => l.list.some((x) => x.key === c.key)));
}

/** The map's building variants already standing, and the budget of new ones this city may add. */
export interface VariantReuse {
  /** Whether a variant key already stands on the map (or in this city). */
  has(key: string): boolean;
  /** Whether this city may still add a variant the map does not have. */
  canAdd(): boolean;
  /** Called with every key the fill stands. */
  note(key: string): void;
}

/** How much commoner a variant already standing is than a new one. */
export const REUSE_BIAS = 3;
/** The weight of a colour value tagged with none of the palettes: neutral in all of them. */
export const UNTAGGED_COLOUR = 0.5;
/** The weight of a colour value tagged with other palettes than the block's. */
export const OFF_PALETTE_COLOUR = 0.06;
/** The colour combinations considered at most; a design with more keeps its defaults past them. */
const MAX_COLOUR_COMBOS = 256;

/** A colour value's weight in a block of `palette`. */
export function colourWeight(palettes: readonly string[], palette: string): number {
  if (!palettes.length) return UNTAGGED_COLOUR;
  return palettes.includes(palette) ? 1 : OFF_PALETTE_COLOUR;
}

/**
 * The colour values a building takes in a block of `palette`: every combination of
 * its colour parameters weighted by its values' palette weights, the ones already
 * standing on the map favoured (REUSE_BIAS) -- and, once the city has used its
 * budget of new variants, the only ones considered when there is any.
 */
export function chooseColours(
  c: FillCandidate,
  palette: string,
  random: () => number,
  keyOf: (c: FillCandidate, colours: Readonly<Record<string, string>>) => string,
  reuse?: VariantReuse,
): Record<string, string> {
  const choices = c.colours ?? [];
  if (!choices.length) return {};
  let combos: { colours: Record<string, string>; w: number }[] = [{ colours: {}, w: 1 }];
  for (const ch of choices) {
    const next: { colours: Record<string, string>; w: number }[] = [];
    for (const combo of combos) for (const v of ch.values) {
      if (next.length >= MAX_COLOUR_COMBOS) break;
      next.push({ colours: { ...combo.colours, [ch.name]: v.value }, w: combo.w * colourWeight(v.palettes, palette) });
    }
    combos = next;
  }
  const keyed = combos.map((x) => ({ ...x, used: reuse ? reuse.has(keyOf(c, x.colours)) : false }));
  const pool = reuse && !reuse.canAdd() && keyed.some((x) => x.used) ? keyed.filter((x) => x.used) : keyed;
  const pick = roll(pool.map((x, i) => [String(i), x.w * (x.used ? REUSE_BIAS : 1)] as const), random);
  return pool[Number(pick)]!.colours;
}

/** What a slot asks of a candidate besides fitting its lot. */
export interface SlotRule {
  /** Its height window in metres. */
  window?: readonly [number, number];
  /** The height of the building before it and the most the two may differ by. */
  step?: { from: number; most: number };
  /** The candidate not to repeat (the one just stood). */
  not?: FillCandidate | null;
}

function ruleFits(c: FillCandidate, rule: SlotRule): boolean {
  if (rule.window && (c.height < rule.window[0] - 1e-6 || c.height > rule.window[1] + 1e-6)) return false;
  if (rule.step && Math.abs(c.height - rule.step.from) > rule.step.most + 1e-6) return false;
  if (rule.not && c.key === rule.not.key) return false;
  return true;
}

/**
 * The rule relaxed in order until something fits: all of it, then without the
 * height step, then without the window too, then nothing but the lot.
 */
function relaxed(rule: SlotRule): SlotRule[] {
  return [rule, { ...rule, step: undefined }, { not: rule.not }, {}];
}

/**
 * A candidate for a frontage slot `alongLimit` long and `depthLimit` deep: a host
 * by its weight (among the hosts with anything that fits), then a candidate in it
 * weighted by its width (a wide slot takes a wide building) times its own weight,
 * under `rule` relaxed until something fits. Null when nothing fits the lot.
 */
export function pickCandidate(
  hosts: readonly HostList[],
  random: () => number,
  alongLimit: number,
  depthLimit: number,
  rule: SlotRule = {},
): FillCandidate | null {
  for (const r of relaxed(rule)) {
    const fitting: { list: FillCandidate[]; weight: number }[] = [];
    for (const h of hosts) {
      if (h.host.weight <= 0) continue;
      const fits = h.list.filter((c) => c.w <= alongLimit && c.d <= depthLimit && ruleFits(c, r));
      if (fits.length) fitting.push({ list: fits, weight: h.host.weight });
    }
    if (!fitting.length) continue;
    const group = fitting[Number(roll(fitting.map((f, i) => [String(i), f.weight] as const), random))]!;
    let widths = 0;
    for (const c of group.list) widths += c.w * (c.weight ?? 1);
    if (!(widths > 0)) return group.list[Math.floor(random() * group.list.length)]!;
    let x = random() * widths;
    for (const c of group.list) {
      x -= c.w * (c.weight ?? 1);
      if (x < 0) return c;
    }
    return group.list[group.list.length - 1]!;
  }
  return null;
}

// ---- the frontage walk ----

/** One frontage: a run of street `length` studs long, buildings up to `depthLimit` deep; `main` when it lines the main street. */
export interface FillRun {
  length: number;
  depthLimit: number;
  main?: boolean;
}

/** What a frontage walk needs beyond the run: the block, its candidates and the caller's hooks. */
export interface FillContext {
  /** The block type's id (TYPE_META). */
  typeId: string;
  params: BlockParams;
  /** Every building the city may stand; the type's hosts select among them. */
  candidates: readonly FillCandidate[];
  /** The city's era (-1 old .. 1 new; 0 when absent). */
  era?: number;
  /** The settlement's per-slot density, before the spacing's boost. */
  density: number;
  random: () => number;
  /** How far the walk moves on when a placement is refused. */
  retryStep: number;
  /** The model reference a candidate is stood as with `colours`. */
  keyOf: (c: FillCandidate, colours: Readonly<Record<string, string>>) => string;
  reuse?: VariantReuse;
  /** On a refused placement, try the other fitting candidates (smallest first) before moving on. */
  fallback?: boolean;
  /** The widest building a slot may take (the city type's footprint ceiling). */
  maxWidth?: number;
}

/**
 * The caller's verdict on a building at `at` along the run: stood (true), refused
 * (false: the walk moves on by `retryStep`), or blocked by a building already in the
 * block whose far edge is at `skipTo` along the run -- the walk resumes there, wall
 * to wall when both draw party walls (`party`) and the spacing is `touching`.
 */
export type FillVerdict = boolean | { skipTo: number; party?: boolean };

/** A building the walk stood: where it starts along the run, what, and as which key. */
export interface FillPlacement {
  at: number;
  candidate: FillCandidate;
  colours: Record<string, string>;
  key: string;
}

/** Whether a candidate draws a party wall on either flank (left or right). */
function flankParty(c: FillCandidate): boolean {
  return !!c.party && (c.party.includes("left") || c.party.includes("right"));
}

/** The host lists with the row builders (flank party walls) made `ROW_BIAS` times commoner. */
function rowLists(lists: readonly HostList[]): HostList[] {
  return lists.map((h) => ({ host: h.host, list: h.list.map((c) => (flankParty(c) ? { ...c, weight: (c.weight ?? 1) * ROW_BIAS } : c)) }));
}

/** Whether `colours` names only values `c` may take. */
function coloursValid(c: FillCandidate, colours: Readonly<Record<string, string>>): boolean {
  for (const [name, v] of Object.entries(colours)) {
    const ch = c.colours?.find((x) => x.name === name);
    if (!ch || !ch.values.some((x) => x.value === v)) return false;
  }
  return true;
}

/**
 * Walks one frontage. Its CORNER comes first (the frontage's start, where a
 * building's flank faces the cross street): a corner host when one fits, else the
 * tallest building of the frontage hosts that fits. Then a slot at a time -- skipped
 * by the density roll, else a building picked and offered to `tryPlace` -- leaving
 * the block's spacing after every building. The first building past the corner
 * becomes the frontage's LEAD (its model and colours): a slot takes the lead model
 * (another of its variants, never the one just stood, within LEAD_STEP metres of its
 * neighbour) with the type's lead share, else an ACCENT from the hosts (within
 * ACCENT_STEP). Every building keeps to the block's height window, raised by
 * MAIN_BOOST on a main-street frontage; the rules relax, in that order, only where
 * nothing would fit. A gap narrower than MIN_GAP is closed when both neighbours draw
 * party walls and widened to MIN_GAP otherwise. Every random draw comes from
 * `ctx.random`, in walk order.
 */
export function fillRun(run: FillRun, ctx: FillContext, tryPlace: (at: number, c: FillCandidate, key: string) => FillVerdict): FillPlacement[] {
  const t = TYPE_META[ctx.typeId];
  const out: FillPlacement[] = [];
  if (!t || run.length <= 0 || run.depthLimit <= 0) return out;
  const sp = spacingOf(ctx.params);
  const density = Math.min(0.98, Math.max(0, ctx.density + sp.densityBoost));
  const random = ctx.random;
  const frontRaw = hostLists(ctx.typeId, "front", ctx.candidates, ctx.era);
  const front = sp.rows ? rowLists(frontRaw) : frontRaw;
  const cornerHosts = hostLists(ctx.typeId, "corner", ctx.candidates, ctx.era);
  const boost = run.main ? MAIN_BOOST : 0;
  const window: [number, number] = [ctx.params.heightMin + boost, ctx.params.heightMax + boost];
  let cursor = sp.corner + random() * sp.cornerJitter;
  // the end of the last building stood, whether it draws a party wall, and what it was
  let lastEnd = -Infinity;
  let lastParty = false;
  let prev: FillCandidate | null = null;
  let lead: { model: string; colours: Record<string, string> } | null = null;
  // whether nothing was refused since that end: a refused wall-to-wall slot is not retried
  let fresh = true;
  const limitOf = (at: number): number => Math.min(run.length - at, ctx.maxWidth ?? Infinity);
  // the corner: a corner host, else the tallest frontage building that fits
  let corner: FillCandidate | null = null;
  if (cursor < run.length) {
    corner = pickCandidate(cornerHosts, random, limitOf(cursor), run.depthLimit, { window });
    if (!corner) {
      const fits = front.flatMap((h) => h.list).filter((c) => c.w <= limitOf(cursor) && c.d <= run.depthLimit);
      const inWindow = fits.filter((c) => ruleFits(c, { window }));
      const from = inWindow.length ? inWindow : fits;
      for (const c of from) if (!corner || c.height > corner.height || (c.height === corner.height && c.key < corner.key)) corner = c;
    }
  }
  let isCorner = !!corner;
  while (cursor < run.length) {
    let c = corner;
    let colours: Record<string, string> | null = null;
    corner = null;
    if (!c) {
      isCorner = false;
      if (random() > density) {
        cursor += 8 + random() * 8;
        continue;
      }
      if (lead && random() < t.layout.lead) {
        const model = lead.model;
        const own = front.map((h) => ({ host: h.host, list: h.list.filter((x) => x.model === model) }));
        const step = prev ? { from: prev.height, most: LEAD_STEP } : undefined;
        // the lead keeps to every rule or yields to an accent: it never relaxes
        const fits = own.flatMap((h) => h.list).filter((x) => x.w <= limitOf(cursor) && x.d <= run.depthLimit && ruleFits(x, { window, step, not: prev }));
        if (fits.length) {
          c = pickCandidate([{ host: { match: {}, weight: 1 }, list: fits }], random, limitOf(cursor), run.depthLimit);
          if (c && coloursValid(c, lead.colours)) colours = lead.colours;
        }
      }
      if (!c) {
        const step = prev ? { from: prev.height, most: ACCENT_STEP } : undefined;
        c = pickCandidate(front, random, limitOf(cursor), run.depthLimit, { window, step, not: prev });
      }
    }
    if (!c) break;
    // no gap under MIN_GAP: wall to wall between two party walls (unless that was
    // refused already), else MIN_GAP apart
    if (cursor - lastEnd < MIN_GAP) {
      cursor = fresh && lastParty && flankParty(c) ? lastEnd : Math.max(cursor, lastEnd + MIN_GAP);
      if (c.w > limitOf(cursor)) continue;
    }
    const tries: FillCandidate[] = [c];
    if (ctx.fallback) {
      const rest = front.flatMap((h) => h.list)
        .filter((o, i, a) => o.key !== c!.key && a.findIndex((x) => x.key === o.key) === i && o.w <= limitOf(cursor) && o.d <= run.depthLimit)
        .sort((a, b) => a.w * a.d - b.w * b.d || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
      tries.push(...rest);
    }
    let stood = false;
    let skip: { skipTo: number; party?: boolean } | null = null;
    for (const cand of tries) {
      const col: Record<string, string> = cand === c && colours ? colours : chooseColours(cand, ctx.params.palette, random, ctx.keyOf, ctx.reuse);
      const key = ctx.keyOf(cand, col);
      const verdict = tryPlace(cursor, cand, key);
      if (verdict === true) {
        out.push({ at: cursor, candidate: cand, colours: col, key });
        ctx.reuse?.note(key);
        lastEnd = cursor + cand.w;
        lastParty = flankParty(cand);
        prev = cand;
        if (!lead && !isCorner) lead = { model: cand.model, colours: col };
        fresh = true;
        cursor = lastEnd + sp.gap + random() * sp.jitter;
        stood = true;
        break;
      }
      if (verdict !== false) {
        skip = verdict;
        break;
      }
    }
    isCorner = false;
    if (stood) continue;
    if (skip && skip.skipTo > cursor) {
      // on past the building in the way; the next pick closes or widens the gap as above
      lastEnd = skip.skipTo;
      lastParty = !!skip.party;
      fresh = true;
      cursor = skip.skipTo + sp.gap;
      continue;
    }
    fresh = false;
    cursor += ctx.retryStep;
  }
  return out;
}

// ---- party walls ----

/** A building's footprint in the world: centre, turn (degrees; front(rot) = (sin rot, cos rot)), size. */
export interface Footprint {
  x: number;
  z: number;
  rot: number;
  w: number;
  d: number;
}

/** How close two faces must lie to count as one wall, studs. */
export const PARTY_EPS = 0.15;
/** The share of a face a neighbour must cover for the face to be drawn blank. */
export const PARTY_COVER = 0.5;

interface Face {
  side: (typeof PARTY_SIDES)[number];
  /** Centre, outward normal, unit tangent and half length, in the world. */
  cx: number;
  cz: number;
  nx: number;
  nz: number;
  tx: number;
  tz: number;
  half: number;
}

function facesOf(f: Footprint): Face[] {
  const r = (f.rot * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  // model (x, z) -> world: x' = x cos + z sin, z' = -x sin + z cos
  const toWorld = (mx: number, mz: number): [number, number] => [mx * cos + mz * sin, -mx * sin + mz * cos];
  const face = (side: Face["side"], mx: number, mz: number, nmx: number, nmz: number, half: number): Face => {
    const [ox, oz] = toWorld(mx, mz);
    const [nx, nz] = toWorld(nmx, nmz);
    return { side, cx: f.x + ox, cz: f.z + oz, nx, nz, tx: -nz, tz: nx, half };
  };
  return [
    face("front", 0, f.d / 2, 0, 1, f.w / 2),
    face("back", 0, -f.d / 2, 0, -1, f.w / 2),
    face("right", f.w / 2, 0, 1, 0, f.d / 2),
    face("left", -f.w / 2, 0, -1, 0, f.d / 2),
  ];
}

/**
 * The sides of each footprint a neighbour stands against: a face lying on a face
 * of another footprint (opposite normals, within PARTY_EPS) that covers at least
 * PARTY_COVER of it. A street face never touches anything a city stands, so in
 * practice these are flanks and backs: the walls a terrace shares.
 */
export function touchingSides(prints: readonly Footprint[]): (typeof PARTY_SIDES)[number][][] {
  const faces = prints.map(facesOf);
  const out: (typeof PARTY_SIDES)[number][][] = prints.map((): (typeof PARTY_SIDES)[number][] => []);
  for (let i = 0; i < prints.length; i++) {
    for (let j = 0; j < prints.length; j++) {
      if (i === j) continue;
      const pi = prints[i]!;
      const pj = prints[j]!;
      const reach = Math.hypot(pi.w, pi.d) / 2 + Math.hypot(pj.w, pj.d) / 2 + PARTY_EPS;
      if (Math.hypot(pi.x - pj.x, pi.z - pj.z) > reach) continue;
      for (const a of faces[i]!) {
        if (out[i]!.includes(a.side)) continue;
        for (const b of faces[j]!) {
          if (a.nx * b.nx + a.nz * b.nz > -0.999) continue;
          // b's centre on a's plane, and the overlap of the two along a's tangent
          const off = (b.cx - a.cx) * a.nx + (b.cz - a.cz) * a.nz;
          if (Math.abs(off) > PARTY_EPS) continue;
          const along = (b.cx - a.cx) * a.tx + (b.cz - a.cz) * a.tz;
          const overlap = Math.min(a.half, along + b.half) - Math.max(-a.half, along - b.half);
          if (overlap >= PARTY_COVER * 2 * a.half - 1e-6) {
            out[i]!.push(a.side);
            break;
          }
        }
      }
    }
  }
  return out.map((sides) => PARTY_SIDES.filter((s) => sides.includes(s)));
}

/** The parameter a party wall on `side` is drawn by (`partyLeft`, ...). */
export function partyParam(side: (typeof PARTY_SIDES)[number]): string {
  return `party${side[0]!.toUpperCase()}${side.slice(1)}`;
}

/** The party-wall parameter values for the touched sides a building can draw blank. */
export function partyValues(touched: readonly string[], supported: readonly string[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const side of PARTY_SIDES) if (touched.includes(side) && supported?.includes(side)) out[partyParam(side)] = PARTY_BLANK;
  return out;
}
