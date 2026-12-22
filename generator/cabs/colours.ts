// The cabs' colour schemes (docs/models/cabs.md): a scheme is named by its walls, desk
// and accent; the rest follows from an instrument set and a button set.

import type { CabColours, CabScheme } from "./contract.ts";

/** Mixes two #rrggbb colours: 0 gives `a`, 1 gives `b`. */
export function mix(a: string, b: string, t: number): string {
  const at = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
}

type Instruments = Pick<CabColours, "face" | "ink" | "rim" | "needle" | "metal" | "dark">;
const INSTRUMENTS = {
  black: { face: "#14181b", ink: "#f2f0e6", rim: "#2c3236", needle: "#ff8a3d", metal: "#aeb8bb", dark: "#1d2225" },
  white: { face: "#f1eee2", ink: "#1d2225", rim: "#3a4145", needle: "#c23b2a", metal: "#b9c1c3", dark: "#23292c" },
  brass: { face: "#f3ead2", ink: "#2b2118", rim: "#b98a3a", needle: "#9c2f20", metal: "#d3a551", dark: "#1c1815" },
  glass: { face: "#0b1216", ink: "#e9f3f5", rim: "#20292e", needle: "#5fd0ff", metal: "#8d999e", dark: "#12181b" },
} satisfies Record<string, Instruments>;

type Buttons = Pick<CabColours, "btn" | "btnInk" | "btnOn" | "btnOnInk">;
const BUTTONS = {
  dark: { btn: "#39454a", btnInk: "#eef3f1", btnOn: "#ffc861", btnOnInk: "#1c1a14" },
  cream: { btn: "#ece3cc", btnInk: "#332a20", btnOn: "#b8402c", btnOnInk: "#ffffff" },
  glass: { btn: "#2a3b44", btnInk: "#e6f1f5", btnOn: "#5fd0ff", btnOnInk: "#0b1a22" },
} satisfies Record<string, Buttons>;

type Screen = Pick<CabColours, "screen" | "screenInk" | "screenMute" | "screenAccent">;
const SCREENS = {
  green: { screen: "#0f1719", screenInk: "#e9f3ee", screenMute: "#a9bdb6", screenAccent: "#80e0ba" },
  blue: { screen: "#0b1722", screenInk: "#eaf3fa", screenMute: "#9fb6c8", screenAccent: "#6cc7ff" },
  amber: { screen: "#17130c", screenInk: "#ffe9c2", screenMute: "#cdb68d", screenAccent: "#ffbf4d" },
  paper: { screen: "#f4ecd8", screenInk: "#2c241a", screenMute: "#6b5d49", screenAccent: "#8a3b1f" },
} satisfies Record<string, Screen>;

export interface SchemeSpec {
  wall: string;
  desk: string;
  accent: string;
  dials: keyof typeof INSTRUMENTS;
  buttons: keyof typeof BUTTONS;
  screen: keyof typeof SCREENS;
  horn?: string;
}

const lightness = (c: string): number => (parseInt(c.slice(1, 3), 16) * 3 + parseInt(c.slice(3, 5), 16) * 6 + parseInt(c.slice(5, 7), 16)) / 2550;

export function scheme(id: string, title: string, s: SchemeSpec): CabScheme {
  const horn = s.horn ?? "#d9b545";
  return {
    id, title,
    colours: {
      wall: s.wall, wallLight: mix(s.wall, "#ffffff", 0.45), wallDark: mix(s.wall, "#0c1012", 0.38),
      desk: s.desk, deskLight: mix(s.desk, "#ffffff", 0.2), deskDark: mix(s.desk, "#0c1012", 0.34),
      accent: s.accent, ...INSTRUMENTS[s.dials], ...SCREENS[s.screen], ...BUTTONS[s.buttons],
      horn, hornInk: lightness(horn) > 0.5 ? "#1c1a14" : "#ffffff",
    },
  };
}
