// The liveries and road numbers of the Union Pacific FEF-3 (upFef3.ts): what each one paints on the engine and on its
// fourteen-wheel tender (upBigBoyTender.ts). Real: black service and excursion engines, the "Greyhound" two-tone grey
// with yellow lines (1946, and 8444 again in the late 1980s) or silver ones (1949). Invented: 842 in maroon with
// gold and red, 838 in brown, yellow and red. See docs/models/us-steam.md, "Liveries".

import type { MaterialSpec } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { BIG_BOY_PALETTE, face, legend } from "./upBigBoyParts.ts";
import type { TenderDress } from "./upBigBoyTender.ts";

type Palette = Record<string, MaterialSpec>;
/** A painted stripe: its lower and upper edge in metres, its material. */
export type Stripe = [number, number, string];

const mat = (color: string, roughness = 0.45): MaterialSpec => ({ color, roughness });
const metal = (color: string, roughness: number, metallic: number): MaterialSpec => ({ color, metallic, roughness });

export interface Fef3Livery {
  title: string;
  /** The road number: cab sides, headlight plate, shield. */
  number: string;
  /** What the number boards beside the bell read. */
  boards: string;
  palette: Palette;
  /** Stripes along the cab side under its windows, heights over the rail. */
  cab?: Stripe[];
  /** A framed plaque behind the cab number. */
  plaque?: boolean;
  /** Stripes following the deflector's foot, by their distance from it at the running board. */
  deflector?: Stripe[];
  /** Thin lines along the deflector, heights over the rail. */
  deflectorLines?: Stripe[];
  /** The railroad's shield on the deflectors. */
  shield?: boolean;
  /** The boiler jacket's facets painted by height, the rest in the jacket's own colour. */
  jacket?: Stripe[];
  tender?: TenderDress;
}

/** The excursion black of 844 (October 2016): white tyres and board edge, polished covers, pale graphite front. */
export const FEF3_PALETTE: Palette = {
  ...BIG_BOY_PALETTE,
  smokebox: metal("#66686a", 0.55, 0.2),
  door: metal("#77797a", 0.55, 0.2),
  tyre: mat("#d8d7d0", 0.55),
  polished: metal("#b4b7b9", 0.25, 0.5),
  edge: mat("#d8d7d0", 0.5),
  // the motion kept bright for the excursions
  rod: metal("#a9abaa", 0.4, 0.35),
  flute: metal("#7c7f80", 0.5, 0.3),
  steel: metal("#8f9294", 0.45, 0.3),
  brass: metal("#b8924a", 0.35, 0.4),
  // what a livery paints apart from the deflectors (`paint`)
  jacket: BIG_BOY_PALETTE.paint!,
  dome: BIG_BOY_PALETTE.paint!,
  cabSide: BIG_BOY_PALETTE.paint!,
  stackCasing: BIG_BOY_PALETTE.works!,
  truck: BIG_BOY_PALETTE.works!,
  hoop: BIG_BOY_PALETTE.band!,
  line: BIG_BOY_PALETTE.band!,
  cabText: BIG_BOY_PALETTE.plateText!,
};

/** An engine in everyday service: black to its tyres, covers and rods. */
const SERVICE: Palette = {
  ...FEF3_PALETTE,
  tyre: BIG_BOY_PALETTE.tyre!, edge: BIG_BOY_PALETTE.band!, polished: BIG_BOY_PALETTE.cover!,
  rod: BIG_BOY_PALETTE.rod!, flute: BIG_BOY_PALETTE.flute!, steel: BIG_BOY_PALETTE.steel!,
  stackCasing: metal("#7c7f81", 0.55, 0.2),
};

const LIGHT_GREY = mat("#8d9092", 0.4);
const DARK_GREY = mat("#55585b", 0.4);
const YELLOW = mat("#e3a72c", 0.45);
const SILVER = mat("#d3d5d4", 0.45);

/** The two-tone grey: light engine and tender, a dark band along the cab and tank between two lines. */
const greyhound = (line: MaterialSpec, base: MaterialSpec, bright: boolean): Palette => ({
  ...FEF3_PALETTE,
  paint: base, jacket: base, cabSide: base, stackCasing: metal("#9b9ea0", 0.5, 0.15),
  greyBand: DARK_GREY, line, edge: line, hoop: mat("#7a7d80"), cabText: line,
  ...(bright ? {} : { tyre: BIG_BOY_PALETTE.tyre!, rod: BIG_BOY_PALETTE.rod!, flute: BIG_BOY_PALETTE.flute! }),
});

const greyhoundTender = (line: MaterialSpec, base: MaterialSpec, foot: string): TenderDress => ({
  palette: { ...BIG_BOY_PALETTE, paint: base, casting: mat(foot, 0.45), greyBand: DARK_GREY, line, lettering: line },
  stripes: [[2.24, 2.3, "line"], [2.3, 3.06, "greyBand"], [3.06, 3.12, "line"]],
  lettering: "lettering",
});

const GREYHOUND: Pick<Fef3Livery, "cab" | "deflector"> = {
  cab: [[2.27, 2.32, "line"], [2.32, 2.86, "greyBand"], [2.86, 2.91, "line"]],
  deflector: [[0.03, 0.09, "line"]],
};

const MAROON = mat("#64191f", 0.4);
const RED = mat("#c4282c", 0.45);
const GOLD = metal("#d0a548", 0.4, 0.2);
const BROWN = mat("#5f3a22", 0.45);
const SUN = mat("#f0b02c", 0.45);

/** A convex panel on side s of the tank or the deflector, in source (x, y), at |z| = z. */
export function panel(t: Steam, mt: string, s: number, pts: Pt[], z: number): void {
  face(t.m, mt, pts.map((p): Vec3 => [t.X(p[0]), p[1], s * z]), [0, 0, s]);
}

/** A plate with cut corners, `c` the cut. */
const plate = (x0: number, x1: number, y0: number, y1: number, c: number): Pt[] => [
  [x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c],
];

/** 842's tank: a red panel in a gold frame, the number in a round medallion, the railroad's name over it. */
function maroonTank(t: Steam): void {
  const xc = 7.3, yc = 2.72;
  for (const s of [-1, 1]) {
    panel(t, "gold", s, plate(xc - 4.2, xc + 4.2, 2.26, 3.18, 0.3), 1.606);
    panel(t, "panelRed", s, plate(xc - 4.14, xc + 4.14, 2.32, 3.12, 0.27), 1.611);
    const oval = (k: number): Pt[] => ngon(16, k, 0).map((p): Pt => [xc + p[0] * 1.75, yc + p[1]]);
    panel(t, "gold", s, oval(0.46), 1.616);
    panel(t, "inside", s, oval(0.4), 1.621);
    legend(t.m, "gold", "842", [t.X(xc), yc, s * 1.624], [s, 0, 0], [0, 1, 0], [0, 0, s], 0.38, 0.065);
    legend(t.m, "gold", "UNION PACIFIC R.R.", [t.X(xc), 3.42, s * 1.604], [s, 0, 0], [0, 1, 0], [0, 0, s], 0.26, 0.045);
  }
}

/** 838's tank: the yellow rises from the foot behind a brown sweep. */
function yellowTank(t: Steam): void {
  for (const s of [-1, 1]) panel(t, "sun", s, [[0.82, 2.5], [5.2, 2.18], [13.8, 2.18], [13.8, 2.5]], 1.606);
}

export const FEF3_LIVERIES: Record<string, Fef3Livery> = {
  black844: { title: "Black 844", number: "844", boards: "X-844", palette: FEF3_PALETTE },
  black8444: {
    title: "Black 8444", number: "8444", boards: "8444",
    palette: { ...FEF3_PALETTE, stackCasing: metal("#c3c6c7", 0.45, 0.25), sheet: mat("#b9bbba", 0.55), staybolt: mat("#8c8e8d", 0.6) },
  },
  black837: { title: "Black 837", number: "837", boards: "837", palette: SERVICE },
  black839: { title: "Black 839", number: "839", boards: "X-839", palette: SERVICE },
  grey844: { title: "Greyhound 844", number: "844", boards: "X-844", palette: greyhound(YELLOW, LIGHT_GREY, false), ...GREYHOUND, tender: greyhoundTender(YELLOW, LIGHT_GREY, "#7f8285") },
  grey8444: { title: "Greyhound 8444", number: "8444", boards: "X8444", palette: greyhound(YELLOW, LIGHT_GREY, false), ...GREYHOUND, tender: greyhoundTender(YELLOW, LIGHT_GREY, "#7f8285") },
  grey843: { title: "Greyhound 843", number: "843", boards: "X843", palette: greyhound(SILVER, mat("#74777a", 0.4), true), ...GREYHOUND, tender: greyhoundTender(SILVER, mat("#74777a", 0.4), "#686b6e") },
  maroon842: {
    title: "Fantasy 842", number: "842", boards: "X842", plaque: true, deflector: [[0.03, 0.08, "line"]],
    palette: {
      ...FEF3_PALETTE,
      paint: mat("#8f9294", 0.4), jacket: metal("#4c5054", 0.35, 0.2), dome: MAROON, cabSide: mat("#9a6a38", 0.5), stackCasing: metal("#a9acae", 0.45, 0.25),
      casting: MAROON, cover: MAROON, truck: MAROON, wheel: RED, line: GOLD, edge: GOLD, hoop: GOLD, cabText: GOLD, gold: GOLD, panelRed: RED,
      polished: GOLD, bearing: GOLD, rod: BIG_BOY_PALETTE.rod!, flute: BIG_BOY_PALETTE.flute!,
    },
    tender: {
      palette: { ...BIG_BOY_PALETTE, paint: MAROON, casting: mat("#4f1419", 0.45), works: mat("#521519", 0.5), bearing: GOLD, band: mat("#7b2a2f"), gold: GOLD, panelRed: RED },
      lettering: null, draw: maroonTank, lodStripes: [[2.32, 3.12, "panelRed"]],
    },
  },
  yellow838: {
    title: "Fantasy 838", number: "838", boards: "X-838", shield: true,
    cab: [[2.27, 2.36, "sun"], [2.36, 2.88, "panelRed"]],
    deflector: [[0, 0.17, "sun"], [0.17, 0.49, "panelRed"], [0.49, 0.66, "sun"]],
    deflectorLines: [[3.4, 3.44, "sun"], [3.5, 3.54, "sun"], [3.6, 3.64, "sun"]],
    jacket: [[2.45, 2.81, "sun"], [2.81, 3.14, "panelRed"], [3.14, 3.8, "sun"]],
    palette: {
      ...FEF3_PALETTE,
      paint: BROWN, jacket: BROWN, cabSide: SUN, casting: BROWN, cover: mat("#6d452a"), line: SUN, edge: RED, tyre: RED, sun: SUN, panelRed: RED,
      stackCasing: metal("#8a8d8f", 0.5, 0.2), shieldBlue: mat("#27457f", 0.5), rod: BIG_BOY_PALETTE.rod!, flute: BIG_BOY_PALETTE.flute!,
    },
    tender: {
      palette: { ...BIG_BOY_PALETTE, paint: BROWN, casting: mat("#4d2f1c", 0.5), band: mat("#4d2f1c"), sun: SUN, panelRed: RED },
      stripes: [[2.5, 3.04, "panelRed"], [3.04, 3.62, "sun"]], lettering: "plateText", draw: yellowTank,
    },
  },
};

export const FEF3_DEFAULT = "black844";
export const fef3Livery = (name: string): Fef3Livery => FEF3_LIVERIES[name] ?? FEF3_LIVERIES[FEF3_DEFAULT]!;
