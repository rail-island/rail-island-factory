// The cab contract (docs/models/cabs.md): what one exported cab file holds. A cab is
// flat vector artwork for the game's Driver, Rear and Passenger cameras, with the
// places where the game draws its live instruments and buttons marked as slots.
//
// The game keeps its own copy of these types (rail-island-webapp src/ui/cab/cabTypes.ts):
// a change here that an old game could not read raises CAB_FORMAT.
//
// No label is ever part of the artwork: the game writes every word in the player's language.

export const CAB_FORMAT = 1;

/** The three arrangements, one per screen layout of the game. */
export const CAB_LAYOUTS = ["desktop", "landscape", "portrait"] as const;
export type CabLayoutName = (typeof CAB_LAYOUTS)[number];

/** The colours a scheme gives, by the token an SVG piece names as `{token}`. */
export const CAB_TOKENS = [
  "wall", "wallLight", "wallDark", "desk", "deskLight", "deskDark", "metal", "dark", "accent",
  "face", "ink", "rim", "needle", "screen", "screenInk", "screenMute", "screenAccent",
  "btn", "btnInk", "btnOn", "btnOnInk", "horn", "hornInk",
] as const;
export type CabToken = (typeof CAB_TOKENS)[number];
export type CabColours = Record<CabToken, string>;

export interface CabScheme {
  id: string;
  /** English, for the factory's own page only. */
  title: string;
  colours: CabColours;
}

/** What a dial or a readout shows. `effort` is an estimate, so it is never given a number. */
export type CabValue = "speed" | "effort" | "altitude" | "heading";

/** What a moving piece follows. */
export type CabMotion = "effort" | "speed" | "turn";

/** One place on the desk, in the desk piece's units, from its top left corner. */
export type CabSlot =
  | { kind: "dial"; value: CabValue; look: "analog" | "arc"; x: number; y: number; r: number }
  | { kind: "digits"; value: CabValue; x: number; y: number; w: number; h: number }
  | { kind: "horizon"; x: number; y: number; w: number; h: number }
  | { kind: "lamps"; x: number; y: number; r: number; gap: number }
  | { kind: "info"; x: number; y: number; w: number; h: number; look: "screen" | "plate" }
  | { kind: "cameras"; x: number; y: number; w: number; h: number; size: number; gap: number }
  | { kind: "horn"; x: number; y: number; size: number }
  /** A drawn piece the game turns about (x, y), from `from` to `to` degrees. */
  | { kind: "mover"; by: CabMotion; x: number; y: number; from: number; to: number; svg: string };

export interface CabLayout {
  /** The width the desk is drawn for; the game scales the desk as a whole. */
  width: number;
  /** The desk's height, and the window piece's, in the same units. */
  desk: number;
  window: number;
  /** The window frame: stretched over everything above the desk. */
  frame: string;
  /** The desk's surface: stretched over the full width of the screen. */
  surface: string;
  /** What stands on the desk: scaled evenly and centred; may rise above the desk's edge. */
  fittings: string;
  slots: CabSlot[];
}

export interface CabFile {
  format: number;
  id: string;
  kind: CabKind;
  schemes: CabScheme[];
  layouts: Record<CabLayoutName, CabLayout>;
}

/** `driver`: a driver's place; `passenger`: a passenger's; `both`: a cabin that serves as either. */
export type CabKind = "driver" | "passenger" | "both";

export interface CabDesign extends Omit<CabFile, "format"> {
  /** English, for the factory's own page only. */
  title: string;
}

/** The size of each arrangement. */
export const CAB_SIZES: Record<CabLayoutName, { width: number; window: number; desk: number }> = {
  desktop: { width: 1280, window: 484, desk: 236 },
  landscape: { width: 740, window: 248, desk: 112 },
  portrait: { width: 390, window: 554, desk: 226 },
};
