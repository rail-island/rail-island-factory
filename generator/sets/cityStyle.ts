// The city styles of the game's city generator (docs/models/sets.md, "City styles"):
// how much of each block type a city has, the palettes its blocks lean toward and
// its density, height and era. A style is one table for every settlement size: the
// size scales its density and height (SIZE_SCALE) and a block type's `minSize`
// (blockType.ts) keeps a village from growing high-rise. The player picks a style
// when founding a city (a landmark suggests one: its `plaza.style`) and tunes it
// with three sliders, stored on the city as numbers in -1..1 around these defaults
// (the game's CityData.style).
//
// Pure, deterministic, no imports: the game reads the data from cityStyle.meta.json
// (TYPE_META) and runs the functions from cityStyle.js.

/** One city style's defaults. */
export interface CityStyleData {
  /** Block type id -> its weight in this style (absent: never grown). */
  types: Record<string, number>;
  /** The one or two palettes its blocks lean toward, strongest first. */
  palettes: string[];
  /** Added to the settlement's per-slot density. */
  density: number;
  /** Its height scale (a block type's height range is multiplied by it). */
  height: number;
  /** Its era, -1 (old: rural, historic, classic buildings favoured) .. 1 (new: modern, socialist). */
  era: number;
}

/** Every city style, by id (the registry's order and English names are in registry.ts). */
export const TYPE_META: Readonly<Record<string, CityStyleData>> = {
  "rural": {
    "types": { "houses": 10, "landmark": 1, "street": 2, "industrial": 0.5, "old_town": 0.5 },
    "palettes": ["earth", "warm"], "density": -0.04, "height": 0.9, "era": -0.6,
  },
  "garden": {
    "types": { "houses": 6, "panel_estate": 3, "street": 4, "landmark": 1, "industrial": 0.6, "highrise": 0.4, "towerblock": 0.5, "old_town": 0.5 },
    "palettes": ["pastel", "warm"], "density": -0.12, "height": 0.9, "era": 0,
  },
  "historic": {
    "types": { "old_town": 6, "street": 6, "landmark": 2, "houses": 2, "towerblock": 0.6, "panel_estate": 0.5, "industrial": 0.6, "highrise": 0.2 },
    "palettes": ["earth", "warm"], "density": 0.02, "height": 1, "era": -0.6,
  },
  "modern": {
    "types": { "street": 6, "highrise": 5, "panel_estate": 3, "towerblock": 1, "houses": 1.5, "industrial": 1, "landmark": 0.5, "old_town": 0.4 },
    "palettes": ["cool", "stone"], "density": 0.04, "height": 1.15, "era": 0.6,
  },
  "industrial": {
    "types": { "industrial": 6, "street": 4, "panel_estate": 3, "houses": 2, "highrise": 1, "towerblock": 0.5, "landmark": 0.5, "old_town": 0.4 },
    "palettes": ["stone", "brick"], "density": 0, "height": 1, "era": 0.2,
  },
};

/** How a settlement's size scales its style: density added, height multiplied. */
export const SIZE_SCALE: Readonly<Record<string, { density: number; height: number }>> = {
  village: { density: -0.06, height: 0.8 },
  town: { density: 0, height: 1 },
  city: { density: 0.04, height: 1.25 },
};

/** What a slider at 1 does: density added, height doubled to the power of this, era added. */
export const SLIDER_DENSITY = 0.15;
export const SLIDER_HEIGHT = 0.5;
export const SLIDER_ERA = 1;

/** The style a city profile of before the styles reads as (its palettes are carried over as they were). */
export const PROFILE_STYLES: Readonly<Record<string, string>> = {
  historic: "historic", industrial: "industrial", garden: "garden", commercial: "modern", rural: "rural", red_roofs: "rural",
};

/** The style a settlement of `size` starts with when nothing names one: a village rural, else historic. */
export function defaultStyleFor(size: string): string {
  return size === "village" ? "rural" : "historic";
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

/** A slider value as stored: a finite number in -1..1, 0 for anything else. */
export function sliderValue(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? clamp(v, -1, 1) : 0;
}

/** A city's block type weights: the player's mix where set, else the style's. */
export function typeWeights(styleId: string, mix?: Readonly<Record<string, number>>): Record<string, number> {
  const base = TYPE_META[styleId]?.types ?? {};
  const out: Record<string, number> = { ...base };
  if (mix) for (const [id, w] of Object.entries(mix)) if (typeof w === "number" && Number.isFinite(w) && w >= 0) out[id] = w;
  return out;
}

/** A city's height scale: its style's, its size's, and its Height slider. */
export function heightScale(styleId: string, size: string, slider = 0): number {
  const s = TYPE_META[styleId]?.height ?? 1;
  const z = SIZE_SCALE[size]?.height ?? 1;
  return s * z * Math.pow(2, sliderValue(slider) * SLIDER_HEIGHT);
}

/** What a city adds to its settlement type's per-slot density: its style's, its size's and its Density slider. */
export function densityOffset(styleId: string, size: string, slider = 0): number {
  const s = TYPE_META[styleId]?.density ?? 0;
  const z = SIZE_SCALE[size]?.density ?? 0;
  return s + z + sliderValue(slider) * SLIDER_DENSITY;
}

/** A city's era: its style's moved by its Era slider, -1..1. */
export function eraOf(styleId: string, slider = 0): number {
  return clamp((TYPE_META[styleId]?.era ?? 0) + sliderValue(slider) * SLIDER_ERA, -1, 1);
}
