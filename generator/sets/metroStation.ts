// The metro station types (docs/models/metro-stations.md): the whole of an underground
// station - its hall, its platforms' decks and furniture, the way up and the entrance on
// the street. The game builds one wherever a rail platform (platform.ts) lies fully in a
// tunnel, as wide as the platform is and as high as the tunnel's bore, whatever the type:
// a type's height comes from its shape, never from a taller tunnel.
//
// Three frames:
//   furnish  a platform's own path frame, as platform.ts: s along, u from the edge (side)
//            or centred (island), y up from the track's base
//   hall     s along the tunnel's centre line, u across it from its middle (to the left of
//            the direction of s), y up from the track's base
//   entrance a building's frame: x across, z along the stairs with the mouth at +z, y up
//            from the pavement
//
// Everything is boxes: strips swept along the path and items stood at a point of it, in
// the platform set's vocabulary, and station boxes for the entrance.
//
// Pure data, no imports: bundled into export/sets/metroStation.js for the game.

export type MetroKind = "side" | "island";
export type Rgb = [number, number, number];
/** The materials of a deck: the platform set's. */
export type MetroDeckMaterial = "platform" | "edge" | "safety" | "tactile" | "column" | "roof" | "glass" | "bench" | "sign" | "lamp" | "steel" | "timber";
/** The materials of a hall. The game lights them from within: no lamp is cast underground. */
export type MetroHallMaterial = "tile" | "wall" | "ceiling" | "band" | "stone" | "metal" | "glass" | "light" | "poster";
export type MetroMaterial = MetroDeckMaterial | MetroHallMaterial;
export type MetroShape = "box" | "cylinder" | "sphere" | "dome" | "gable" | "dagger";

/** A piece swept along the path (PlatformStrip's fields). */
export interface MetroStrip<M extends string = MetroMaterial> {
  s0: number; s1: number; u0: number; u1: number; y0: number; y1: number;
  color: Rgb; material: M; detail?: boolean;
  /** A wedge: the top climbs from y0 to y1 along it (1) or falls (-1). */
  slope?: 1 | -1;
  /** How much higher the section stands at u1 than at u0. */
  rise?: number;
}
/** A piece stood at a point of the path (PlatformItem's fields). */
export interface MetroItem<M extends string = MetroMaterial> {
  s: number; u: number; y: number; ss: number; sy: number; su: number;
  color: Rgb; material: M; shape?: MetroShape; sides?: number; pitch?: number; roll?: number; detail?: boolean;
  /** A name board: the game writes the station's name across its two large faces, in `ink` on `color`. */
  label?: boolean;
  ink?: Rgb;
}
export interface MetroBuild<M extends string = MetroMaterial> { strips: MetroStrip<M>[]; items: MetroItem<M>[] }

export interface MetroWalkways {
  lanes: Array<{ u: number; s0: number; s1: number }>;
  gaps: Array<{ s: number }>;
  zones: Array<{ s0: number; s1: number; u0: number; u1: number }>;
}
export interface MetroPoint { s: number; u: number; y: number }
/** One way off a platform, up its escalator: `to` is where the passenger vanishes. */
export interface MetroExit { at: MetroPoint; via: MetroPoint[]; to: MetroPoint }

/** A type's measurements (studs), read by the game without drawing it: the platform set's fields. */
export interface MetroTypeData { sideWidth: number; islandWidth: number; edgeOffset: number; railDistance: number; deckHeight: number }

/** The tunnel a hall is drawn in. */
export interface MetroHallSite {
  /** Studs along the centre line. */
  length: number;
  /** From the centre line to each wall. */
  halfWidth: number;
  /** The ceiling's highest point over the track's base. */
  ceiling: number;
  /** The tracks' centres across the hall. */
  tracks: number[];
  /** The platforms' spans across the hall. */
  platforms: Array<[number, number]>;
}

/** One box of an entrance: a subset of the station set's StationBox. */
export interface MetroBox {
  cx: number; cy: number; cz: number; sx: number; sy: number; sz: number;
  color: Rgb;
  material: "platform" | "edge" | "column" | "roof" | "glass" | "wood" | "sign" | "light" | "steel" | "brick";
  rotX?: number; rotZ?: number;
  shape?: "cylinder" | "sphere"; sides?: number; profile?: "gable";
  label?: boolean; ink?: Rgb;
}
/** A point of an entrance's frame. */
export type MetroEntrancePoint = [number, number, number];

export const DECK_HEIGHT = 1.75;
export const EDGE_OFFSET = 4;
/** Each end of a deck runs down to the track's base over this many studs, as every platform's. */
export const END_RAMP = 3.5;

function meta(sideWidth: number, islandWidth: number): MetroTypeData {
  return { sideWidth, islandWidth, edgeOffset: EDGE_OFFSET, railDistance: islandWidth + 2 * EDGE_OFFSET, deckHeight: DECK_HEIGHT };
}

/** In picker order: the tiled hall is every account's. */
export const TYPE_META: Record<string, MetroTypeData> = {
  tiled_hall: meta(5, 8),
  colour_panels: meta(5, 8),
  vaulted_hall: meta(6, 10),
  glass_hall: meta(6, 10),
  palace_hall: meta(7, 12),
};
export const TYPES: readonly string[] = Object.keys(TYPE_META);

/** The type a stored id draws as. */
export function resolveType(type: string): string {
  return TYPE_META[type] ? type : "tiled_hall";
}
export function platformWidth(type: string, kind: MetroKind): number {
  const m = TYPE_META[resolveType(type)]!;
  return kind === "side" ? m.sideWidth : m.islandWidth;
}

// --- parameters -------------------------------------------------------------------
//
// Like a city wall's: each type lists its own (`TYPE_PARAMS`), the game shows them with
// their titles (exported text, `set.metroStation.<type>.param.<name>[.<value>]`), stores
// the chosen values per platform and passes them back here. A value missing or unknown
// builds as the parameter's default.

export interface MetroParamValue { value: string; title: string }
export interface MetroParam { name: string; title: string; values: MetroParamValue[]; default: string }
export type MetroParams = Readonly<Record<string, string>>;

const PARAM_TEXT: Record<string, { title: string; values: Record<string, string> }> = {
  colour: { title: "Colour", values: { red: "Red", orange: "Orange", yellow: "Yellow", green: "Green", blue: "Blue", violet: "Violet", grey: "Grey" } },
  wall: {
    title: "Wall finish",
    values: { tiles: "Tiles", plain: "Plain", posters: "Posters", panels: "Panels", ribbed: "Ribbed", coffers: "Coffers", smooth: "Smooth", glass: "Glass", steel: "Steel", marble: "Marble", mosaic: "Mosaic" },
  },
  floor: { title: "Floor", values: { light: "Light stone", dark: "Dark stone", terrazzo: "Terrazzo", chequer: "Chequered" } },
  light: { title: "Lighting", values: { neutral: "Neutral", warm: "Warm", cool: "Cool" } },
  lamps: { title: "Lamps", values: { strips: "Light strips", round: "Round lamps", cove: "Hidden lamps", pendants: "Hanging lamps", rings: "Rings", chandeliers: "Chandeliers", sconces: "Wall lamps" } },
  columns: { title: "Columns", values: { none: "None", round: "Round", square: "Square" } },
};
const COLOURS = ["red", "orange", "yellow", "green", "blue", "violet", "grey"];
const FLOORS = ["light", "dark", "terrazzo"];
const LIGHTS = ["neutral", "warm", "cool"];
// each type's parameters in display order: [name, its values in order, the default]
const TYPE_CHOICES: Record<string, Array<[string, string[], string]>> = {
  tiled_hall: [["colour", COLOURS, "red"], ["wall", ["tiles", "plain", "posters"], "tiles"], ["floor", FLOORS, "light"],
    ["light", LIGHTS, "neutral"], ["lamps", ["strips", "round"], "strips"], ["columns", ["none", "round", "square"], "none"]],
  colour_panels: [["colour", COLOURS, "orange"], ["wall", ["panels", "ribbed", "mosaic"], "panels"], ["floor", FLOORS, "dark"],
    ["light", LIGHTS, "neutral"], ["lamps", ["strips", "round"], "strips"], ["columns", ["none", "round", "square"], "square"]],
  vaulted_hall: [["colour", COLOURS, "blue"], ["wall", ["coffers", "ribbed", "smooth"], "coffers"], ["floor", FLOORS, "terrazzo"],
    ["light", LIGHTS, "warm"], ["lamps", ["cove", "pendants"], "cove"]],
  glass_hall: [["colour", COLOURS, "green"], ["wall", ["glass", "steel"], "glass"], ["floor", FLOORS, "light"],
    ["light", LIGHTS, "cool"], ["lamps", ["rings", "strips"], "rings"], ["columns", ["none", "round"], "round"]],
  palace_hall: [["colour", COLOURS, "green"], ["wall", ["marble", "mosaic"], "marble"], ["floor", ["chequer", "light", "dark"], "chequer"],
    ["light", LIGHTS, "warm"], ["lamps", ["chandeliers", "sconces"], "chandeliers"], ["columns", ["round", "square", "none"], "round"]],
};

/** Per type, in display order. */
export const TYPE_PARAMS: Readonly<Record<string, readonly MetroParam[]>> = Object.fromEntries(
  Object.keys(TYPE_META).map((type) => [type, TYPE_CHOICES[type]!.map(([name, keys, def]): MetroParam => ({
    name, title: PARAM_TEXT[name]!.title, default: def, values: keys.map((value) => ({ value, title: PARAM_TEXT[name]!.values[value]! })),
  }))]),
);

function resolveValues(type: string, params?: MetroParams): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of TYPE_PARAMS[type] ?? []) {
    const chosen = params?.[p.name];
    out[p.name] = chosen !== undefined && p.values.some((v) => v.value === chosen) ? chosen : p.default;
  }
  return out;
}

// --- style ------------------------------------------------------------------------

const PAINT: Record<string, Rgb> = {
  red: [150, 22, 20], orange: [214, 98, 24], yellow: [222, 172, 26], green: [28, 112, 74], blue: [26, 74, 146], violet: [104, 52, 130], grey: [104, 108, 114],
};
/** The marble a palace's colour stands for. */
const MARBLE: Record<string, Rgb> = {
  red: [140, 62, 54], orange: [186, 124, 84], yellow: [206, 180, 122], green: [74, 112, 92], blue: [84, 104, 138], violet: [116, 88, 124], grey: [136, 134, 132],
};
const FLOOR: Record<string, Rgb> = { light: [186, 182, 174], dark: [84, 84, 88], terrazzo: [166, 152, 136], chequer: [206, 198, 182] };
const LIGHT: Record<string, Rgb> = { neutral: [255, 247, 222], warm: [255, 220, 160], cool: [222, 238, 255] };
/** What the light does to a pale wall. */
const TINT: Record<string, Rgb> = { neutral: [1, 1, 1], warm: [1.02, 0.96, 0.84], cool: [0.93, 0.98, 1.04] };

const CONCRETE: Rgb = [176, 174, 168];
const COPING: Rgb = [214, 212, 204];
const SAFETY: Rgb = [232, 200, 40];
const TACTILE: Rgb = [210, 190, 120];
const STEEL: Rgb = [128, 134, 140];
const STEEL_DARK: Rgb = [52, 56, 60];
const DARK: Rgb = [22, 23, 26];
const WHITE: Rgb = [240, 240, 236];
const GOLD: Rgb = [196, 154, 72];
const WOOD: Rgb = [128, 84, 48];
const GLASS: Rgb = [178, 206, 214];

function tone(c: Rgb, k: number): Rgb {
  return c.map((v) => Math.min(255, Math.round(k >= 1 ? v + (255 - v) * (k - 1) : v * k))) as Rgb;
}

interface Style {
  type: string; v: Record<string, string>;
  accent: Rgb; wall: Rgb; ceiling: Rgb; floor: Rgb; light: Rgb;
  /** What the escalators' housings and the columns are clad in. */
  clad: Rgb;
}
function styleOf(type: string, params?: MetroParams): Style {
  const t = resolveType(type);
  const v = resolveValues(t, params);
  const tint = TINT[v.light!]!;
  const lit = (c: Rgb): Rgb => c.map((x, i) => Math.min(255, Math.round(x * tint[i]!))) as Rgb;
  const accent = (t === "palace_hall" ? MARBLE : PAINT)[v.colour!]!;
  const wall: Record<string, Rgb> = {
    tiled_hall: [226, 222, 208], colour_panels: accent, vaulted_hall: [178, 176, 170], glass_hall: [204, 212, 216], palace_hall: [222, 208, 182],
  };
  const ceiling: Record<string, Rgb> = {
    tiled_hall: [206, 206, 200], colour_panels: [150, 152, 156], vaulted_hall: [178, 176, 170], glass_hall: [214, 218, 220], palace_hall: [236, 228, 208],
  };
  const clad: Record<string, Rgb> = {
    tiled_hall: [206, 204, 196], colour_panels: tone(accent, 0.8), vaulted_hall: [150, 148, 142], glass_hall: [168, 176, 182], palace_hall: accent,
  };
  // painted panels keep their paint: a tint is for what is pale
  return { type: t, v, accent, wall: t === "colour_panels" ? wall[t]! : lit(wall[t]!), ceiling: lit(ceiling[t]!), floor: FLOOR[v.floor!]!, light: LIGHT[v.light!]!, clad: clad[t]! };
}

// --- a platform's plan ------------------------------------------------------------

function edges(kind: MetroKind, width: number): Array<{ u: number; inward: number }> {
  return kind === "side" ? [{ u: 0, inward: 1 }] : [{ u: -width / 2, inward: 1 }, { u: width / 2, inward: -1 }];
}
function span(kind: MetroKind, width: number): [number, number] {
  return kind === "side" ? [0, width] : [-width / 2, width / 2];
}
/** The furniture strip: along the back wall, or down the middle of an island. */
function furnitureU(kind: MetroKind, width: number): number {
  return kind === "side" ? width - Math.min(1.2, width * 0.25) : 0;
}
/** Positions every `spacing` along, centred, `inset` from both ends. */
function along(length: number, spacing: number, inset: number): number[] {
  const usable = length - 2 * inset;
  if (usable < 0) return [];
  const n = Math.max(1, Math.floor(usable / spacing) + 1);
  const step = n > 1 ? usable / (n - 1) : 0;
  return Array.from({ length: n }, (_, i) => (n > 1 ? inset + i * step : length / 2));
}

// An escalator climbs from its foot at s1 to a dark passage high at s0, in the furniture
// strip; the housing round its upper half reaches the ceiling. Nothing beyond is built.
const FLIGHT_LENGTH = 10.4;
const FLIGHT_RUN = 9.4;
const FLIGHT_RISE = 5.4;
const FLIGHT_STEPS = 14;
/** How far the housing reaches along the flight from its top. */
const HOUSING = 3.4;
/** What a flight keeps clear beyond its closed end and at its foot. */
const FLIGHT_BACK = 0.5;
const FLIGHT_ENTRY = 1.8;
const NARROW_ISLAND = 6;

interface Flight { s0: number; s1: number; u0: number; u1: number }

function flightHalf(width: number): number {
  return width < NARROW_ISLAND - 1e-6 ? 0.5 : width >= 10 - 1e-6 ? 1.2 : width >= 8 - 1e-6 ? 0.9 : 0.7;
}
function flightSpan(kind: MetroKind, width: number): [number, number] {
  if (kind === "island") return [-flightHalf(width), flightHalf(width)];
  const outer = width - 0.15;
  return [Math.max(furnitureU(kind, width) - 0.75, outer - 1.8), outer];
}
/** One under 80 studs, then one more every 70, evenly along; none where the deck is too short. */
function flights(kind: MetroKind, length: number, width: number): Flight[] {
  const [u0, u1] = flightSpan(kind, width);
  const lo = END_RAMP + 0.5 + FLIGHT_BACK + FLIGHT_LENGTH / 2;
  const hi = length - END_RAMP - 0.5 - FLIGHT_ENTRY - FLIGHT_LENGTH / 2;
  if (hi < lo) return [];
  const n = length < 80 ? 1 : Math.max(2, Math.floor(length / 70));
  return Array.from({ length: n }, (_, i) => {
    const c = Math.min(hi, Math.max(lo, (length * (i + 0.5)) / n));
    return { s0: c - FLIGHT_LENGTH / 2, s1: c + FLIGHT_LENGTH / 2, u0, u1 };
  });
}
function flightBlock(f: Flight): [number, number] {
  return [f.s0 - FLIGHT_BACK, f.s1 + FLIGHT_ENTRY];
}

/** What stands where along the furniture line. */
class Line {
  private readonly taken: Array<readonly [number, number]>;
  constructor(private readonly length: number, list: readonly Flight[]) {
    this.taken = list.map(flightBlock);
  }
  place(want: number, half: number, reach: number): number | null {
    for (let d = 0; d <= reach; d += 0.25) {
      for (const s of d ? [want - d, want + d] : [want]) {
        if (s - half < END_RAMP + 0.1 || s + half > this.length - END_RAMP - 0.1) continue;
        if (this.taken.some(([a, b]) => s + half > a && s - half < b)) continue;
        this.taken.push([s - half - 0.2, s + half + 0.2]);
        return s;
      }
    }
    return null;
  }
}

type DeckBuild = MetroBuild<MetroDeckMaterial>;
type Extra = { shape?: MetroShape; sides?: number; pitch?: number; roll?: number; far?: boolean };
/** One part: centre (s, u, height above the deck), size (along, up, across). */
function part(out: DeckBuild, at: [number, number, number], size: [number, number, number], color: Rgb, material: MetroDeckMaterial, extra: Extra = {}): void {
  const { far, ...shape } = extra;
  out.items.push({ s: at[0], u: at[1], y: DECK_HEIGHT + at[2], ss: size[0], sy: size[1], su: size[2], color, material, ...shape, ...(far ? {} : { detail: true }) });
}

function deck(kind: MetroKind, length: number, width: number, st: Style, out: DeckBuild): void {
  const [u0, u1] = span(kind, width);
  const d0 = END_RAMP, d1 = length - END_RAMP;
  out.strips.push({ s0: d0, s1: d1, u0: u0 + 0.02, u1: kind === "island" ? u1 - 0.02 : u1, y0: 0, y1: DECK_HEIGHT - 0.05, color: CONCRETE, material: "platform" });
  out.strips.push({ s0: d0 + 0.02, s1: d1 - 0.02, u0: u0 + 0.35, u1: kind === "island" ? u1 - 0.35 : u1 - 0.01, y0: DECK_HEIGHT - 0.06, y1: DECK_HEIGHT, color: st.floor, material: "platform" });
  out.strips.push({ s0: 0, s1: d0, u0, u1, y0: 0, y1: DECK_HEIGHT - 0.05, color: CONCRETE, material: "platform", slope: 1 });
  out.strips.push({ s0: d1, s1: length, u0, u1, y0: 0, y1: DECK_HEIGHT - 0.05, color: CONCRETE, material: "platform", slope: -1 });
  for (const e of edges(kind, width)) {
    const lay = (a: number, b: number, y0: number, y1: number, inset: number, color: Rgb, material: MetroDeckMaterial, detail: boolean): void => {
      const p = e.u + e.inward * a, q = e.u + e.inward * b;
      out.strips.push({ s0: d0 + inset, s1: d1 - inset, u0: Math.min(p, q), u1: Math.max(p, q), y0, y1, color, material, ...(detail ? { detail: true } : {}) });
    };
    lay(0, 0.35, DECK_HEIGHT - 0.25, DECK_HEIGHT + 0.02, 0.06, COPING, "edge", false);
    lay(0.55, 0.75, DECK_HEIGHT, DECK_HEIGHT + 0.03, 0.5, SAFETY, "safety", true);
    lay(0.9, 1.3, DECK_HEIGHT, DECK_HEIGHT + 0.03, 0.5, TACTILE, "tactile", true);
  }
  // the floor's pattern, inside the tactile strips
  const a = u0 + 1.4, b = kind === "island" ? u1 - 1.4 : u1 - 0.05;
  if (b - a < 0.8) return;
  const top = 0.012;
  if (st.v.floor === "chequer") {
    const n = Math.max(2, Math.round((b - a) / 1.5)), cell = (b - a) / n;
    const m = Math.max(2, Math.floor((d1 - d0 - 1) / cell));
    const s = d0 + (d1 - d0 - m * cell) / 2;
    for (let i = 0; i < m; i++) for (let k = i % 2; k < n; k += 2) {
      part(out, [s + (i + 0.5) * cell, a + (k + 0.5) * cell, top - 0.02], [cell, 0.04, cell], tone(st.accent, 0.8), "platform");
    }
    return;
  }
  const line = st.v.floor === "terrazzo" ? tone(st.accent, 1.2) : tone(st.floor, 0.78);
  for (const s of along(length, st.v.floor === "terrazzo" ? 9 : 6, END_RAMP + 3)) {
    part(out, [s, (a + b) / 2, top - 0.02], [st.v.floor === "terrazzo" ? 0.3 : 0.06, 0.04, b - a], line, "platform");
  }
}

/** An escalator and its housing up to `ceiling`. */
function escalator(f: Flight, ceiling: number, st: Style, out: DeckBuild): void {
  const { s0, u0, u1 } = f;
  const mid = (u0 + u1) / 2, across = u1 - u0;
  const foot = s0 + 0.6 + FLIGHT_RUN, top = s0 + 0.6;
  const roof = ceiling - DECK_HEIGHT;
  const glass = st.type === "glass_hall";
  // the flight's solid body, and the landing behind its top step
  out.strips.push({ s0: top, s1: foot, u0: u0 + 0.06, u1: u1 - 0.06, y0: DECK_HEIGHT, y1: DECK_HEIGHT + FLIGHT_RISE - 0.1, color: st.clad, material: "steel", slope: -1 });
  out.strips.push({ s0, s1: top, u0: u0 + 0.06, u1: u1 - 0.06, y0: DECK_HEIGHT, y1: DECK_HEIGHT + FLIGHT_RISE, color: st.clad, material: "steel" });
  const run = FLIGHT_RUN / FLIGHT_STEPS, rise = FLIGHT_RISE / FLIGHT_STEPS;
  for (let i = 0; i < FLIGHT_STEPS; i++) {
    const s = foot - (i + 0.5) * run, y = (i + 1) * rise;
    part(out, [s, mid, y - rise / 2], [run, rise, across - 0.3], STEEL_DARK, "steel");
    part(out, [s + run / 2 - 0.06, mid, y + 0.005], [0.08, 0.02, across - 0.34], SAFETY, "safety");
  }
  part(out, [foot + 0.45, mid, 0.02], [0.9, 0.05, across - 0.3], STEEL, "steel");
  // the balustrades with their handrails
  const pitch = -Math.atan2(FLIGHT_RISE, FLIGHT_RUN), slant = Math.hypot(FLIGHT_RUN, FLIGHT_RISE);
  for (const u of [u0 + 0.05, u1 - 0.05]) {
    part(out, [(top + foot) / 2, u, FLIGHT_RISE / 2 + 0.55], [slant, 1.0, 0.07], glass ? GLASS : STEEL, glass ? "glass" : "steel", { pitch });
    part(out, [(top + foot) / 2, u, FLIGHT_RISE / 2 + 1.15], [slant, 0.14, 0.17], DARK, "steel", { pitch });
    part(out, [foot + 0.4, u, 0.5], [0.9, 1.0, 0.13], STEEL, "steel");
    part(out, [foot + 0.4, u, 1.04], [1.0, 0.12, 0.17], DARK, "steel");
  }
  // the housing: two cheeks, the dark passage behind the top step and a lintel with its light
  const open = 3.5 + FLIGHT_RISE * (1 - HOUSING / FLIGHT_RUN);
  for (const u of [u0, u1]) {
    out.strips.push({ s0: s0 - 0.2, s1: s0 + HOUSING, u0: u - 0.07, u1: u + 0.07, y0: DECK_HEIGHT, y1: ceiling, color: st.clad, material: "steel" });
  }
  out.strips.push({ s0: s0 - 0.2, s1: s0, u0: u0 + 0.07, u1: u1 - 0.07, y0: DECK_HEIGHT, y1: ceiling, color: st.clad, material: "steel" });
  if (roof - FLIGHT_RISE > 0.5) part(out, [s0 + 0.06, mid, (FLIGHT_RISE + roof) / 2], [0.1, roof - FLIGHT_RISE, across - 0.16], DARK, "steel");
  if (roof > open + 0.3) {
    part(out, [s0 + HOUSING - 0.1, mid, (open + roof) / 2], [0.2, roof - open, across - 0.14], st.accent, "sign", { far: true });
    part(out, [s0 + HOUSING - 0.3, mid, open - 0.06], [0.2, 0.1, across - 0.3], st.light, "lamp");
    // the way out: an arrow up on the lintel
    part(out, [s0 + HOUSING + 0.02, mid, open + 0.6], [0.05, 0.5, 0.12], WHITE, "lamp");
    for (const d of [-1, 1]) part(out, [s0 + HOUSING + 0.02, mid + d * 0.13, open + 0.76], [0.05, 0.12, 0.36], WHITE, "lamp", { roll: d * 0.8 });
  }
}

const BENCH_HALF = 1.5;
function bench(s: number, u: number, f: number, st: Style, out: DeckBuild): void {
  const stone = st.type === "palace_hall" || st.type === "vaulted_hall";
  const seat = stone ? WOOD : st.type === "colour_panels" ? STEEL : st.accent;
  if (stone) part(out, [s, u, 0.27], [2 * BENCH_HALF - 0.3, 0.54, 0.6], tone(st.clad, 0.9), "column");
  else for (const e of [-1, 1]) part(out, [s + e * 1.0, u, 0.27], [0.12, 0.54, 0.6], STEEL_DARK, "steel");
  part(out, [s, u + f * 0.04, 0.6], [2 * BENCH_HALF, 0.12, 0.74], seat, "bench");
  if (st.type !== "palace_hall") part(out, [s, u - f * 0.33, 1.05], [2 * BENCH_HALF, 0.5, 0.08], seat, "bench");
}
function bin(s: number, u: number, out: DeckBuild): void {
  part(out, [s, u, 0.5], [0.5, 1.0, 0.5], STEEL_DARK, "steel", { shape: "cylinder", sides: 8 });
}
/** The network's map in a lit case. */
const MAP_HALF = 1.0;
function mapCase(s: number, u: number, st: Style, out: DeckBuild): void {
  for (const e of [-1, 1]) part(out, [s + e * 0.9, u, 1.22], [0.1, 2.44, 0.1], STEEL_DARK, "column");
  part(out, [s, u, 1.6], [1.7, 1.5, 0.16], STEEL_DARK, "steel");
  part(out, [s, u, 2.5], [2 * MAP_HALF, 0.24, 0.18], st.accent, "sign");
  for (const n of [-1, 1]) {
    part(out, [s, u + n * 0.09, 1.6], [1.5, 1.3, 0.05], WHITE, "lamp");
    // three lines crossing on it
    part(out, [s, u + n * 0.13, 1.75], [1.2, 0.07, 0.03], PAINT.red!, "sign");
    part(out, [s, u + n * 0.13, 1.5], [1.2, 0.07, 0.03], PAINT.blue!, "sign", { pitch: 0.5 });
    part(out, [s, u + n * 0.13, 1.55], [0.07, 1.0, 0.03], PAINT.green!, "sign");
  }
}

const COLUMN_SPACING = 12;
/** A column of radius `r`, its capital within `room` of its centre. */
function column(s: number, u: number, ceiling: number, r: number, room: number, st: Style, out: DeckBuild): void {
  const h = ceiling - DECK_HEIGHT;
  const round = st.v.columns === "round";
  const shape: Extra = round ? { shape: "cylinder", sides: 12 } : {};
  const palace = st.type === "palace_hall";
  const shaft = palace ? tone(st.accent, 1.12) : st.type === "tiled_hall" ? st.wall : st.type === "glass_hall" ? WHITE : tone(st.clad, 1.1);
  part(out, [s, u, h / 2], [2 * r, h, 2 * r], shaft, "column", { ...shape, far: true });
  part(out, [s, u, 0.25], [2 * r + 0.24, 0.5, 2 * r + 0.24], palace ? tone(st.accent, 0.7) : STEEL_DARK, "column", shape);
  if (palace) {
    part(out, [s, u, 0.62], [2 * r + 0.14, 0.18, 2 * r + 0.14], GOLD, "column", shape);
    for (const [k, more] of [[1.3, 0.16], [0.9, 0.42], [0.35, 0.8]] as const) {
      const w = Math.min(more, 2 * (room - r));
      part(out, [s, u, h - k], [2 * r + w, k === 1.3 ? 0.18 : k === 0.9 ? 0.56 : 0.5, 2 * r + w], k === 0.35 ? st.ceiling : GOLD, "column", k === 0.35 ? {} : shape);
    }
  } else {
    part(out, [s, u, 3.9], [2 * r + 0.08, 0.9, 2 * r + 0.08], st.accent, "sign", shape);
    if (st.type === "glass_hall") part(out, [s, u, h - 0.5], [2 * r + 0.9, 0.12, 2 * r + 0.9], st.light, "lamp", { shape: "cylinder", sides: 12 });
  }
}

/** The clear height over a platform the housings and columns are drawn to. */
export const HALL_CEILING = 11.7;

/**
 * Everything on a platform of `type`: its deck, its escalators, columns and furniture, in
 * the platform set's frame. Nothing leaves the platform's own span.
 */
export function furnish(type: string, kind: MetroKind, length: number, width: number, params?: MetroParams): MetroBuild<MetroDeckMaterial> {
  const st = styleOf(type, params);
  const out: DeckBuild = { strips: [], items: [] };
  const fu = furnitureU(kind, width);
  const list = flights(kind, length, width);
  const line = new Line(length, list);
  deck(kind, length, width, st, out);
  for (const f of list) escalator(f, HALL_CEILING, st, out);
  if (st.v.columns && st.v.columns !== "none") {
    const r = Math.min(st.type === "palace_hall" ? 0.65 : 0.45, kind === "side" ? width - fu - 0.15 : Math.max(0.25, width / 2 - 2.2));
    for (const want of along(length, COLUMN_SPACING, 8)) {
      const s = line.place(want, r + 0.2, 4);
      if (s !== null) column(s, fu, HALL_CEILING, r, kind === "side" ? width - fu - 0.02 : width / 2, st, out);
    }
  }
  along(length, 13, 9).forEach((want, i) => {
    const f = kind === "island" && i % 2 ? 1 : -1;
    if (i % 3 === 1) {
      const s = line.place(want, MAP_HALF, 6);
      if (s !== null) return mapCase(s, fu, st, out);
    }
    const both = line.place(want, BENCH_HALF + 0.4, 6);
    if (both !== null) {
      bench(both - 0.35, fu, f, st, out);
      return bin(both + BENCH_HALF + 0.15, fu, out);
    }
    const alone = line.place(want, BENCH_HALF, 6);
    if (alone !== null) bench(alone, fu, f, st, out);
  });
  return out;
}

// --- the crowds' ways ---------------------------------------------------------------

const LANE_END = END_RAMP + 0.5;
function laneUs(kind: MetroKind, width: number): Array<{ u: number; zone: [number, number] | null }> {
  const furniture = furnitureU(kind, width);
  return edges(kind, width).map((e) => {
    if (kind === "island" && width < NARROW_ISLAND - 1e-6) {
      const u = -e.inward * (0.5 + width / 2) / 2;
      const a = -e.inward * 0.4, b = -e.inward * (width / 2 - 0.7);
      return { u, zone: [Math.min(a, b), Math.max(a, b)] };
    }
    const near = e.u + e.inward * 1.5;
    const far = kind === "side" ? furniture - 0.85 : -e.inward * (flightHalf(width) + 0.25);
    const a = Math.min(near, far), b = Math.max(near, far);
    return b - a < 0.4 ? { u: near, zone: null } : { u: (a + b) / 2, zone: [a, b] };
  });
}

/** Where the crowds walk and wait on a platform. */
export function walkways(type: string, kind: MetroKind, length: number, width: number, params?: MetroParams): MetroWalkways {
  const out: MetroWalkways = { lanes: [], gaps: [], zones: [] };
  const list = flights(kind, length, width);
  const narrow = kind === "island" && width < NARROW_ISLAND - 1e-6;
  for (const lane of laneUs(kind, width)) {
    out.lanes.push({ u: lane.u, s0: LANE_END, s1: Math.max(LANE_END, length - LANE_END) });
    if (!lane.zone) continue;
    const [u0, u1] = lane.zone;
    let s = Math.min(length / 2, 4);
    const end = Math.max(length / 2, length - 4);
    for (const f of narrow ? list : []) {
      const [a, b] = flightBlock(f);
      if (a - s > 1) out.zones.push({ s0: s, s1: a, u0, u1 });
      s = b;
    }
    if (end - s > 1) out.zones.push({ s0: s, s1: end, u0, u1 });
  }
  if (kind === "island") {
    const standing = furnish(type, kind, length, width, params).items.filter((it) => it.y - it.sy / 2 < DECK_HEIGHT + 2 && it.y + it.sy / 2 > DECK_HEIGHT + 0.25);
    const clear = (s: number): boolean => !list.some((f) => s > f.s0 - 1 && s < f.s1 + 0.1) && standing.every((it) => Math.abs(it.s - s) >= it.ss / 2 + 0.6);
    const found = list.map((f) => f.s1 + FLIGHT_ENTRY / 2);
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

/** Every way off a platform: from each lane to the foot of an escalator, up it and into the dark. */
export function exits(_type: string, kind: MetroKind, length: number, width: number): MetroExit[] {
  return flights(kind, length, width).flatMap((f) => laneUs(kind, width).map((lane) => {
    const u = (f.u0 + f.u1) / 2, s = f.s1 + FLIGHT_ENTRY / 2, top = f.s0 + 0.6;
    return {
      at: { s, u: lane.u, y: DECK_HEIGHT },
      via: [{ s, u, y: DECK_HEIGHT }, { s: top + FLIGHT_RUN, u, y: DECK_HEIGHT }, { s: top + 0.6, u, y: DECK_HEIGHT + FLIGHT_RISE - 0.35 }],
      to: { s: f.s0 + 0.2, u, y: DECK_HEIGHT + FLIGHT_RISE },
    };
  }));
}

// --- the hall -----------------------------------------------------------------------

/** How thick the hall's shell is: the lining it takes the place of. */
const SHELL = 0.65;
/**
 * Nothing of a hall comes lower over a track than `height`, within `half` of its centre:
 * the contact wire and the pantograph under it, then the trains themselves.
 */
export const TRACK_CLEARANCE: ReadonlyArray<{ height: number; half: number }> = [{ height: 10, half: 1.4 }, { height: 8.7, half: 2.5 }];
/** How far the vault's ribs, and a segment's sag, hang under its curve. */
const RIB = 0.45;
type HallBuild = MetroBuild<MetroHallMaterial>;

class Hall {
  readonly out: HallBuild = { strips: [], items: [] };
  constructor(readonly site: MetroHallSite, readonly st: Style) {}
  get w(): number { return this.site.halfWidth; }
  get c(): number { return this.site.ceiling; }
  strip(u0: number, u1: number, y0: number, y1: number, color: Rgb, material: MetroHallMaterial, more: Partial<MetroStrip<MetroHallMaterial>> = {}): void {
    if (u1 - u0 < 0.005 || y1 - y0 < 0.005) return;
    this.out.strips.push({ s0: 0, s1: this.site.length, u0, u1, y0, y1, color, material, ...more });
  }
  item(at: [number, number, number], size: [number, number, number], color: Rgb, material: MetroHallMaterial, more: Partial<MetroItem<MetroHallMaterial>> = {}): void {
    this.out.items.push({ s: at[0], u: at[1], y: at[2], ss: size[0], sy: size[1], su: size[2], color, material, detail: true, ...more });
  }
  /** The same on both walls: `from` and `to` are distances into the hall from the wall's face. */
  onWalls(from: number, to: number, y0: number, y1: number, color: Rgb, material: MetroHallMaterial, more: Partial<MetroStrip<MetroHallMaterial>> = {}): void {
    this.strip(-this.w + from, -this.w + to, y0, y1, color, material, more);
    this.strip(this.w - to, this.w - from, y0, y1, color, material, more);
  }
  /** Both side walls, from the deck's foot to `top`. */
  walls(top: number, color: Rgb, material: MetroHallMaterial): void {
    this.strip(-this.w - SHELL, -this.w, -0.4, top, color, material);
    this.strip(this.w, this.w + SHELL, -0.4, top, color, material);
  }
  flatCeiling(color: Rgb): void {
    this.strip(-this.w - SHELL, this.w + SHELL, this.c, this.c + SHELL, color, "ceiling");
  }
  /** Fixtures along the hall, `inset` from its ends. */
  each(spacing: number, inset: number, at: (s: number, i: number) => void): void {
    along(this.site.length, spacing, inset).forEach(at);
  }
  walled(at: (u: number, inward: number) => void): void {
    at(-this.w, 1);
    at(this.w, -1);
  }
}

/** Where the name boards hang on the walls: their centre's height, and their size. */
const NAME_Y = 5.0;
const NAME_SIZE: [number, number] = [5.2, 0.95];

function nameBoards(h: Hall, ground: Rgb, ink: Rgb, y: number, out: number): void {
  h.each(22, 11, (s) => h.walled((u, k) => {
    h.item([s, u + k * (out + 0.06), y], [NAME_SIZE[0], NAME_SIZE[1], 0.12], ground, "band", { label: true, ink });
  }));
  // an island's outer walls stand across the tracks: boards over the platform too
  for (const [a, b] of h.site.platforms) {
    if (Math.min(Math.abs(a + h.w), Math.abs(b - h.w)) < 1) continue;
    const mid = (a + b) / 2, across = Math.min(4.6, b - a - 1.2);
    h.each(36, 20, (s) => {
      h.item([s, mid, 8.7], [0.16, 0.95, across], ground, "band", { label: true, ink });
      for (const d of [-1, 1]) h.item([s, mid + d * across * 0.35, (9.17 + h.c) / 2], [0.07, h.c - 9.17, 0.07], STEEL_DARK, "metal");
    });
  }
}

/** Light over every platform, just under the ceiling. */
function platformLights(h: Hall, round: boolean, half: number): void {
  for (const [a, b] of h.site.platforms) {
    const mid = (a + b) / 2;
    if (!round) {
      h.strip(mid - half, mid + half, h.c - 0.25, h.c, h.st.light, "light");
      continue;
    }
    h.each(6, 5, (s) => {
      h.item([s, mid, h.c - 0.1], [1.9, 0.2, 1.9], STEEL, "metal", { shape: "cylinder", sides: 12 });
      h.item([s, mid, h.c - 0.2], [1.6, 0.2, 1.6], h.st.light, "light", { shape: "cylinder", sides: 12 });
    });
  }
}

/** An advertisement in a frame: a few blocks of colour. */
function poster(h: Hall, s: number, u: number, k: number, i: number): void {
  const inks: Rgb[] = [PAINT.blue!, PAINT.orange!, PAINT.green!, PAINT.violet!, PAINT.yellow!, PAINT.red!];
  const ground = tone(inks[i % 6]!, 1.35), ink = inks[(i + 2) % 6]!;
  h.item([s, u + k * 0.05, 4.4], [3.4, 2.5, 0.1], STEEL_DARK, "metal");
  h.item([s, u + k * 0.09, 4.4], [3.1, 2.2, 0.1], ground, "poster");
  h.item([s - 0.7, u + k * 0.12, 4.6], [1.1, 1.1, 0.1], ink, "poster", i % 2 ? { pitch: Math.PI / 4 } : {});
  for (const [y, w] of [[4.9, 1.0], [4.55, 1.2], [3.65, 2.5]] as const) h.item([s + (w > 2 ? 0 : 0.75), u + k * 0.12, y], [w, 0.16, 0.1], WHITE, "poster");
}

function tiledHall(h: Hall): void {
  const { st } = h;
  h.walls(h.c, st.wall, st.v.wall === "plain" ? "wall" : "tile");
  h.flatCeiling(st.ceiling);
  h.onWalls(0, 0.06, 6.4, 7.4, st.accent, "band");
  h.onWalls(0, 0.08, 1.7, 2.1, tone(st.accent, 0.7), "band", { detail: true });
  // none where a name board hangs
  const names = along(h.site.length, 22, 11);
  if (st.v.wall === "posters") h.each(22, 5.5, (s, i) => {
    if (names.every((n) => Math.abs(n - s) > (NAME_SIZE[0] + 3.4) / 2 + 0.2)) h.walled((u, k) => poster(h, s, u, k, i + (k > 0 ? 3 : 0)));
  });
  platformLights(h, st.v.lamps === "round", 0.4);
  nameBoards(h, st.accent, WHITE, NAME_Y, 0);
}

function colourPanels(h: Hall): void {
  const { st } = h;
  const dark = tone(st.accent, 0.55), pale = tone(st.accent, 1.25);
  h.walls(h.c, dark, "wall");
  h.flatCeiling(tone(st.ceiling, 0.7));
  if (st.v.wall === "mosaic") {
    // small squares in four shades, in a pattern that repeats along the hall
    const shades = [st.accent, pale, tone(st.accent, 0.8), tone(st.accent, 1.5)];
    h.onWalls(0, 0.05, 1.8, 9.4, st.accent, "wall");
    h.each(1.5, 1, (s, i) => h.walled((u, k) => {
      for (let j = 0; j < 5; j++) if ((i * 7 + j * 5) % 4 !== 0) h.item([s, u + k * 0.07, 2.6 + j * 1.5], [1.35, 1.35, 0.06], shades[(i * 3 + j * 2) % 4]!, "wall");
    }));
  } else if (st.v.wall === "ribbed") {
    h.onWalls(0, 0.05, 1.8, 9.4, st.accent, "wall");
    h.each(1, 0.5, (s) => h.walled((u, k) => h.item([s, u + k * 0.12, 5.6], [0.45, 7.6, 0.2], pale, "wall")));
  } else {
    // enamel panels with dark joints, a pale one here and there
    h.each(3, 1.5, (s, i) => h.walled((u, k) => {
      h.item([s, u + k * 0.06, 3.7], [2.85, 3.7, 0.12], i % 5 === 2 ? pale : st.accent, "wall", { detail: false });
      h.item([s, u + k * 0.06, 7.55], [2.85, 3.7, 0.12], i % 7 === 4 ? pale : st.accent, "wall", { detail: false });
    }));
  }
  // a light trough along the head of each wall, and baffles under the dark ceiling
  h.onWalls(0, 0.5, 9.5, 9.75, WHITE, "metal");
  h.onWalls(0.05, 0.42, 9.75, 9.95, st.light, "light");
  h.each(4, 2, (s) => h.item([s, 0, h.c - 0.3], [0.3, 0.6, 2 * h.w], st.ceiling, "ceiling"));
  platformLights(h, st.v.lamps === "round", 0.3);
  nameBoards(h, WHITE, STEEL_DARK, NAME_Y, st.v.wall === "ribbed" ? 0.22 : 0.12);
}

/** The height the vault springs from the walls at: as low as the tracks' clearance lets it. */
export function vaultSpring(site: MetroHallSite): number {
  let spring = 5.2;
  for (const t of site.tracks) for (const c of TRACK_CLEARANCE) {
    const d = Math.min(0.995, (Math.abs(t) + c.half) / site.halfWidth);
    const k = Math.sqrt(1 - d * d);
    spring = Math.max(spring, (c.height + RIB - site.ceiling * k) / (1 - k));
  }
  return Math.min(site.ceiling - 0.6, spring);
}
const VAULT_SEGMENTS = 14;

function vaultedHall(h: Hall): void {
  const st = h.st, w = h.w, c = h.c;
  const spring = vaultSpring(h.site);
  const at = (u: number): number => spring + (c - spring) * Math.sqrt(Math.max(0, 1 - (u / w) ** 2));
  h.walls(spring, st.wall, "stone");
  const us = Array.from({ length: VAULT_SEGMENTS + 1 }, (_, i) => -Math.cos((Math.PI * i) / VAULT_SEGMENTS) * w);
  /** A layer of the vault `lift` under its face, `thick` thick, from s0 to s1. */
  const shell = (i: number, lift: number, thick: number, color: Rgb, more: Partial<MetroStrip<MetroHallMaterial>> = {}): void => {
    const a = us[i]!, b = us[i + 1]!;
    h.strip(a, b, at(a) - lift, at(a) - lift + thick, color, "stone", { rise: at(b) - at(a), ...more });
  };
  for (let i = 0; i < VAULT_SEGMENTS; i++) {
    shell(i, 0, SHELL, st.ceiling);
    // what the vault leaves of the opening's corners, closed at both ends of the hall
    const hi = Math.max(at(us[i]!), at(us[i + 1]!));
    for (const [s0, s1] of [[0.02, 0.3], [h.site.length - 0.3, h.site.length - 0.02]] as const) {
      shell(i, -0.3, SHELL, st.wall, { s0, s1 });
      h.strip(us[i]!, us[i + 1]!, hi + 0.32, c + SHELL, st.wall, "stone", { s0: s0 + 0.01, s1: s1 - 0.01 });
      const lo = Math.min(at(us[i]!), at(us[i + 1]!));
      if (hi - lo > SHELL) shell(i, -0.6, hi - lo, st.wall, { s0, s1 });
    }
  }
  h.strip(-w - SHELL, -w + 0.02, spring, c + SHELL, st.wall, "stone");
  h.strip(w - 0.02, w + SHELL, spring, c + SHELL, st.wall, "stone");
  const rib = tone(st.ceiling, 0.86);
  if (st.v.wall !== "smooth") {
    h.each(st.v.wall === "ribbed" ? 4 : 6, 1.2, (s) => {
      for (let i = 0; i < VAULT_SEGMENTS; i++) shell(i, 0.35, 0.36, rib, { s0: s - 0.3, s1: s + 0.3, detail: true });
      h.walled((u, k) => h.item([s, u + k * 0.17, (spring - 0.4) / 2], [0.6, spring + 0.4, 0.34], rib, "stone"));
    });
  }
  if (st.v.wall === "coffers") for (const i of [2, 5, 8, 11]) shell(i, 0.22, 0.23, rib, { u0: us[i]! + 0.0, u1: us[i]! + 0.45, rise: at(us[i]! + 0.45) - at(us[i]!), detail: true });
  // the accent line at the springing, and the light behind its ledge
  h.onWalls(0, 0.12, Math.min(spring - 0.9, 6.2), Math.min(spring - 0.4, 6.7), st.accent, "band");
  if (st.v.lamps === "cove") {
    h.onWalls(0, 0.7, spring - 0.3, spring - 0.1, tone(st.wall, 1.2), "stone");
    h.onWalls(0.08, 0.6, spring - 0.1, spring + 0.06, st.light, "light");
  }
  if (st.v.lamps === "pendants" || h.site.platforms.length > 0) {
    for (const [a, b] of h.site.platforms) {
      const mid = (a + b) / 2, hang = Math.min(at(mid) - 0.9, 9.4);
      h.each(st.v.lamps === "pendants" ? 7 : 14, 7, (s) => {
        h.item([s, mid, (hang + at(mid)) / 2], [0.07, at(mid) - hang, 0.07], STEEL_DARK, "metal");
        if (st.v.lamps === "pendants") h.item([s, mid, hang], [1.1, 0.9, 1.1], st.light, "light", { shape: "sphere" });
        else h.item([s, mid, hang], [2.4, 0.16, 0.4], st.light, "light");
      });
    }
  }
  nameBoards(h, st.accent, WHITE, Math.min(NAME_Y, spring - 1.6), 0.36);
}

function glassHall(h: Hall): void {
  const { st } = h;
  const glass = st.v.wall === "glass";
  h.walls(h.c, glass ? tone(st.accent, 1.45) : st.wall, "wall");
  h.flatCeiling(st.ceiling);
  if (glass) {
    // back-lit glass over the coloured wall, in steel frames
    h.onWalls(0.2, 0.26, 2.0, 9.6, tone(st.accent, 1.6), "glass");
    h.each(4, 0.2, (s) => h.walled((u, k) => h.item([s, u + k * 0.2, 5.8], [0.14, 7.8, 0.36], STEEL, "metal")));
    h.onWalls(0, 0.38, 1.8, 2.0, STEEL, "metal");
    h.onWalls(0, 0.38, 9.6, 9.8, STEEL, "metal");
    h.onWalls(0.02, 0.18, 9.35, 9.6, st.light, "light");
  } else {
    // brushed steel sheets with a coloured line
    h.each(5, 2.5, (s) => h.walled((u, k) => h.item([s, u + k * 0.06, 5.8], [4.85, 7.8, 0.12], [190, 196, 202], "metal", { detail: false })));
    h.onWalls(0.12, 0.17, 6.6, 6.9, st.accent, "band");
  }
  for (const [a, b] of h.site.platforms) {
    const mid = (a + b) / 2;
    if (st.v.lamps === "strips") {
      for (const d of [-1, 1]) h.strip(mid + d * (b - a) * 0.22 - 0.12, mid + d * (b - a) * 0.22 + 0.12, h.c - 0.14, h.c, st.light, "light");
      continue;
    }
    const d = 2 * Math.min(1.9, (b - a) / 2 - 0.3);
    h.each(8, 6, (s) => {
      // a ring: a lit disc with a smaller plain one under it
      h.item([s, mid, h.c - 0.5], [d, 0.2, d], st.light, "light", { shape: "cylinder", sides: 20 });
      h.item([s, mid, h.c - 0.53], [d - 0.8, 0.2, d - 0.8], tone(st.ceiling, 0.8), "ceiling", { shape: "cylinder", sides: 20 });
      h.item([s, mid, h.c - 0.2], [0.3, 0.4, 0.3], STEEL, "metal");
    });
  }
  nameBoards(h, STEEL_DARK, WHITE, NAME_Y, glass ? 0.36 : 0.14);
}

function palaceHall(h: Hall): void {
  const { st } = h;
  h.walls(h.c, st.wall, "stone");
  h.flatCeiling(st.ceiling);
  // a marble dado, a gilded rail, a frieze and a cornice
  h.onWalls(0, 0.12, 1.7, 3.1, st.accent, "stone");
  h.onWalls(0, 0.2, 3.1, 3.3, GOLD, "metal");
  h.onWalls(0, 0.1, 9.1, 10.3, st.accent, "stone");
  h.onWalls(0, 0.5, 10.3, 10.6, st.ceiling, "stone");
  h.onWalls(0, 0.95, 10.6, 11.0, st.ceiling, "stone");
  h.onWalls(0, 0.22, 8.9, 9.1, GOLD, "metal", { detail: true });
  const bay = 8;
  h.each(bay, 1.2, (s, i) => h.walled((u, k) => {
    // a pilaster between two bays
    h.item([s, u + k * 0.16, 6.08], [1.0, 5.64, 0.32], tone(st.accent, 1.1), "stone");
    h.item([s, u + k * 0.22, 8.7], [1.3, 0.5, 0.44], GOLD, "metal");
    h.item([s, u + k * 0.2, 3.5], [1.2, 0.4, 0.4], tone(st.accent, 0.8), "stone");
    if (st.v.lamps === "sconces") {
      h.item([s, u + k * 0.45, 6.6], [0.12, 0.12, 0.5], GOLD, "metal");
      h.item([s, u + k * 0.6, 7.0], [0.6, 0.8, 0.6], st.light, "light", { shape: "sphere" });
    }
    if (i % 2 || s + bay > h.site.length) return;
    // a framed panel in every second bay: veined marble, or a mosaic
    const c = s + (h.site.length - 2.4) / Math.max(1, along(h.site.length, bay, 1.2).length - 1) / 2;
    h.item([c, u + k * 0.06, 6.1], [4.6, 4.3, 0.12], GOLD, "metal");
    h.item([c, u + k * 0.1, 6.1], [4.3, 4.0, 0.12], tone(st.wall, 0.9), "stone");
    if (st.v.wall === "mosaic") {
      const inks: Rgb[] = [st.accent, GOLD, tone(st.accent, 1.5), [160, 60, 48], [58, 86, 128]];
      for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) {
        const ring = Math.max(Math.abs(a - 2.5), Math.abs(b - 2.5));
        h.item([c + (a - 2.5) * 0.62, u + k * 0.15, 6.1 + (b - 2.5) * 0.6], [0.56, 0.54, 0.06], inks[(Math.round(ring * 2) + (a * b) % 2) % 5]!, "poster");
      }
    } else {
      h.item([c, u + k * 0.15, 6.1], [1.9, 1.9, 0.08], st.accent, "stone", { pitch: Math.PI / 4 });
      h.item([c, u + k * 0.19, 6.1], [1.2, 1.2, 0.08], GOLD, "metal", { pitch: Math.PI / 4 });
    }
  }));
  for (const [a, b] of h.site.platforms) {
    const mid = (a + b) / 2, half = (b - a) / 2 - 0.5;
    // a gilded frame round each platform's ceiling field
    for (const d of [-1, 1]) h.strip(mid + d * half - 0.15, mid + d * half + 0.15, h.c - 0.14, h.c, GOLD, "metal", { detail: true });
    h.each(bay, 5, (s) => h.item([s, mid, h.c - 0.12], [0.3, 0.24, 2 * half], st.accent, "stone"));
    if (st.v.lamps === "chandeliers") {
      h.each(16, 11, (s) => {
        h.item([s, mid, h.c - 0.9], [0.09, 1.8, 0.09], GOLD, "metal");
        h.item([s, mid, h.c - 2.0], [1.5, 0.16, 1.5], GOLD, "metal", { shape: "cylinder", sides: 12 });
        h.item([s, mid, h.c - 2.25], [0.7, 0.6, 0.7], st.light, "light", { shape: "sphere" });
        for (let i = 0; i < 6; i++) {
          const t = (Math.PI * i) / 3;
          h.item([s + Math.cos(t) * 0.85, mid + Math.sin(t) * 0.85, h.c - 1.75], [0.36, 0.46, 0.36], st.light, "light", { shape: "sphere", sides: 6 });
        }
      });
    } else h.strip(mid - 0.3, mid + 0.3, h.c - 0.16, h.c, st.light, "light");
  }
  nameBoards(h, st.accent, [250, 236, 200], 9.7, 0.08);
}

/**
 * The hall of a station of `type` in the tunnel `site`: its walls, ceiling, lamps and the
 * boards for the station's name. Every piece keeps clear of the tracks (TRACK_CLEARANCE)
 * and none stands on a platform.
 */
export function hall(type: string, site: MetroHallSite, params?: MetroParams): MetroBuild<MetroHallMaterial> {
  const st = styleOf(type, params);
  const h = new Hall(site, st);
  const halls: Record<string, (h: Hall) => void> = { tiled_hall: tiledHall, colour_panels: colourPanels, vaulted_hall: vaultedHall, glass_hall: glassHall, palace_hall: palaceHall };
  halls[st.type]!(h);
  // what would lie past the hall's ends (its mouth, or the next piece of tunnel) is left out
  h.out.items = h.out.items.filter((it) => it.s - it.ss / 2 >= -0.01 && it.s + it.ss / 2 <= site.length + 0.01);
  return h.out;
}

// --- the entrance on the street -----------------------------------------------------

/** The ground an entrance covers (studs): across, by the pavement's room, and along. */
export const ENTRANCE: { slim: number; full: number; length: number } = { slim: 2.3, full: 3.6, length: 7.6 };

/** How a passenger goes down an entrance: the pavement before its mouth, its mouth, and out of sight. */
export const ENTRANCE_PATH: { street: MetroEntrancePoint; mouth: MetroEntrancePoint; below: MetroEntrancePoint } = {
  street: [0, 0, 5.2], mouth: [0, 0, 3.5], below: [0, -3.2, -0.6],
};

/** The street entrance of `type`, `width` across: the stairs' mouth at +z, the pavement at y = 0. */
export function entrance(type: string, width: number, params?: MetroParams): MetroBox[] {
  const st = styleOf(type, params);
  const out: MetroBox[] = [];
  const box = (at: [number, number, number], size: [number, number, number], color: Rgb, material: MetroBox["material"], more: Partial<MetroBox> = {}): void => {
    out.push({ cx: at[0], cy: at[1], cz: at[2], sx: size[0], sy: size[1], sz: size[2], color, material, ...more });
  };
  const x = width / 2, L = ENTRANCE.length, z = L / 2;
  const stone: Rgb = st.type === "palace_hall" ? [214, 202, 178] : CONCRETE;
  // a plinth down into sloping ground, and the stairs: their treads darken as they go down
  box([0, -0.55, 0], [width, 1.2, L], tone(stone, 0.85), "platform");
  const steps = 9, tread = (L - 1.2) / steps;
  for (let i = 0; i < steps; i++) box([0, 0.07, z - 0.5 - (i + 0.5) * tread], [width - 0.5, 0.05, tread - 0.05], tone([150, 148, 142], Math.max(0.12, 1 - i * 0.13)), "platform");
  box([0, 0.085, z - 0.45], [width - 0.5, 0.05, 0.14], SAFETY, "edge");
  // a parapet round three sides
  const wallColor: Record<string, Rgb> = { tiled_hall: [226, 222, 208], colour_panels: st.accent, vaulted_hall: [178, 176, 170], glass_hall: [120, 128, 134], palace_hall: stone };
  const wall = wallColor[st.type]!;
  const high = st.type === "glass_hall" ? 0.4 : 1.3;
  for (const d of [-1, 1]) {
    box([d * (x - 0.12), high / 2, 0], [0.24, high, L], wall, "column");
    box([d * (x - 0.12), high + 0.05, 0], [0.32, 0.12, L + 0.06], st.type === "tiled_hall" ? st.accent : tone(wall, 0.75), "edge");
  }
  box([0, high / 2, -z + 0.12], [width - 0.48, high, 0.24], wall, "column");
  box([0, high + 0.05, -z + 0.12], [width - 0.3, 0.12, 0.32], st.type === "tiled_hall" ? st.accent : tone(wall, 0.75), "edge");
  const board = (y: number, at: number, w: number, ground: Rgb, ink: Rgb): void => box([0, y, at], [w, 0.55, 0.12], ground, "sign", { label: true, ink });
  if (st.type === "tiled_hall") {
    for (const d of [-1, 1]) {
      box([d * (x - 0.12), 1.95, z - 0.2], [0.2, 3.9, 0.2], STEEL_DARK, "column");
      box([d * (x - 0.12), 4.05, z - 0.2], [0.5, 0.5, 0.5], st.light, "light", { shape: "sphere" });
    }
    board(3.4, z - 0.2, width - 0.44, st.accent, WHITE);
  } else if (st.type === "colour_panels") {
    // a coloured frame folded over the stairs
    for (const d of [-1, 1]) box([d * (x - 0.12), 2.6, -0.4], [0.24, 2.6, L - 0.8], st.accent, "column");
    box([0, 4.0, 0.1], [width, 0.3, L - 0.2], tone(st.accent, 0.8), "roof");
    box([0, 3.82, 0.1], [width * 0.4, 0.08, L - 1.4], st.light, "light");
    box([0, 2.6, -z + 0.12], [width - 0.48, 2.6, 0.24], tone(st.accent, 1.25), "column");
    board(3.5, z - 0.25, width - 0.5, WHITE, STEEL_DARK);
  } else if (st.type === "vaulted_hall") {
    // a concrete arch over them
    const n = 8, r = x - 0.12, base = 2.5, ry = 1.5;
    for (const d of [-1, 1]) box([d * (x - 0.12), 1.95, -0.3], [0.24, 1.3, L - 0.6], wall, "column");
    for (let i = 0; i < n; i++) {
      const a = Math.PI - (Math.PI * i) / n, b = Math.PI - (Math.PI * (i + 1)) / n;
      const [xa, ya, xb, yb] = [Math.cos(a) * r, base + Math.sin(a) * ry, Math.cos(b) * r, base + Math.sin(b) * ry];
      box([(xa + xb) / 2, (ya + yb) / 2, -0.3], [Math.hypot(xb - xa, yb - ya) + 0.12, 0.24, L - 0.6], tone(wall, 1.1), "roof", { rotZ: Math.atan2(yb - ya, xb - xa) });
    }
    box([0, 2.4, -z + 0.5], [width - 0.4, 2.6, 0.2], tone(wall, 0.8), "column");
    box([0, 3.65, -0.3], [0.3, 0.1, L - 1.6], st.light, "light");
    board(2.75, z - 0.65, width - 0.5, st.accent, WHITE);
  } else if (st.type === "glass_hall") {
    for (const d of [-1, 1]) {
      box([d * (x - 0.12), 2.1, 0], [0.08, 3.4, L - 0.3], GLASS, "glass");
      for (const s of [-1, 0, 1]) box([d * (x - 0.12), 2.1, s * (z - 0.15)], [0.18, 3.6, 0.18], STEEL, "column");
    }
    box([0, 2.1, -z + 0.12], [width - 0.4, 3.4, 0.08], GLASS, "glass");
    box([0, 4.0, 0], [width + 0.1, 0.2, L + 0.1], [206, 212, 216], "roof");
    box([0, 3.88, 0], [width - 0.6, 0.06, L - 0.8], st.light, "light");
    box([0, 4.14, 0], [width + 0.16, 0.1, L + 0.16], st.accent, "edge");
    board(3.45, z - 0.12, width - 0.44, STEEL_DARK, WHITE);
  } else {
    // a stone portico: columns, an entablature and a pediment, globe lamps on the parapet
    for (const d of [-1, 1]) {
      box([d * (x - 0.24), 2.1, z - 0.4], [0.42, 3.0, 0.42], tone(st.accent, 1.15), "column", { shape: "cylinder", sides: 10 });
      box([d * (x - 0.24), 0.75, z - 0.4], [0.52, 1.5, 0.52], stone, "column");
      box([d * (x - 0.24), 3.55, z - 0.4], [0.54, 0.24, 0.54], GOLD, "column");
      for (const s of [-0.45, -0.95]) {
        box([d * (x - 0.12), 1.75, s * z + 0.25], [0.12, 0.9, 0.12], STEEL_DARK, "column");
        box([d * (x - 0.18), 2.35, s * z + 0.25], [0.42, 0.42, 0.42], st.light, "light", { shape: "sphere" });
      }
    }
    box([0, 4.0, z - 0.5], [width, 0.7, 1.0], stone, "roof");
    box([0, 4.72, z - 0.5], [width + 0.2, 0.75, 1.1], tone(stone, 0.92), "roof", { profile: "gable" });
    board(4.0, z + 0.03, width - 0.5, st.accent, [250, 236, 200]);
  }
  // the sign every entrance has: a lit cube with an M on a pole at the back corner
  const px = x - 0.12, pz = -z + 0.12, py = st.type === "palace_hall" ? 5.4 : 5.7;
  box([px, py / 2, pz], [0.16, py, 0.16], STEEL_DARK, "column");
  box([px, py + 0.5, pz], [1.0, 1.0, 1.0], st.type === "palace_hall" ? PAINT[st.v.colour!]! : st.accent, "sign");
  for (const f of [-1, 1]) for (const turned of [false, true]) {
    const put = (a: number, y: number, w: number, h: number, tilt: number): void => {
      if (turned) box([px + f * 0.52, py + y, pz + a], [0.05, h, w], WHITE, "light", { rotX: -tilt });
      else box([px + a, py + y, pz + f * 0.52], [w, h, 0.05], WHITE, "light", { rotZ: tilt });
    };
    for (const d of [-1, 1]) {
      put(d * 0.31, 0.5, 0.11, 0.66, 0);
      put(d * 0.15, 0.6, 0.1, 0.46, -d * 0.6);
    }
  }
  return out;
}

// --- budgets --------------------------------------------------------------------------

function itemTriangles(it: { shape?: string; sides?: number }): number {
  const n = it.sides ?? 8;
  switch (it.shape) {
    case "cylinder": return 4 * n - 4;
    case "sphere": return n * (n - 2);
    case "dome": return 2 * n * Math.max(1, Math.round(n / 4)) - 2;
    case "gable": case "dagger": return 8;
    default: return 12;
  }
}
/** The triangles a build draws: 12 a strip, an item by its shape. */
export function metroTriangles(build: { strips: readonly unknown[]; items: readonly { shape?: string; sides?: number }[] }): number {
  return build.items.reduce((n, it) => n + itemTriangles(it), build.strips.length * 12);
}
/** The most triangles one platform's deck, or one hall, of `length` may draw. */
export function metroBudget(length: number): number {
  return 3000 + 90 * length;
}
