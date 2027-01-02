// The NS Intercityrijtuig (ICR, Talbot, 1980-88), the Dutch main-line coach: what each value of `unit` and
// `livery` is, its paints and its distant model. The drawing and its measurements are in nlIcrCoachBody.ts,
// the photographs in assets/ns-icr-coach (docs/models/netherlands-trains.md).
//
// - `yellowGrey`, as delivered: a deep blue band and blue foot line on yellow under a dark grey roof, every
//   window with its hopper in a bright frame, steel grab rails, the logo in black. Drawn from
//   an A at Maastricht (1986, first class's blue lines in the yellow) and a B at Brussel-Noord (1985), whose
//   numbers cannot be read: 50 84 10-70 004-3 and 50 84 20-70 581-8 are from photographs in later paints.
// - `yellowBlue`, the ICRm of the rebuild: a brighter blue, fixed windows but the first, white diamonds on
//   the doors, the emblem of the Belgian railways beside the logo. The B 61 84 20-70 208-5
//   and an A whose number is blurred on its photograph: 355-6 is the reading its check digit allows.

import type { WorldCoach } from "./worldCoaches.ts";
import type { MeshBuilder, MaterialSpec } from "./meshBuilder.ts";
import type { Pt, Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { fitLod, lodBogie, lodSideBox, windowBands, type LodRect } from "./lodKit.ts";
import { volumeShell } from "./lodTrams.ts";
import { ICR_BAND, ICR_BOGIES, ICR_DOORS, ICR_EAVES, ICR_FOOT, ICR_LINE, ICR_ROW, ICR_WINDOWS, icrCoach, type IcrPaint, type IcrUnit } from "./nlIcrCoachBody.ts";

const c = (hex: string, r = 0.45): MaterialSpec => paint(hex, r);

type Livery = "yellowGrey" | "yellowBlue";

const PALETTES: Record<Livery, Record<string, MaterialSpec>> = {
  yellowGrey: {
    yellow: c("#fbbd10"), yellowShade: c("#cc940a"), blue: c("#22459a"), blueLow: c("#1e3d88"), blueShade: c("#172f68"), foot: c("#1f3c84"), endDoor: c("#1f3c84"), gutter: c("#22459a"), railYellow: c("#fbbd10"), logoDark: c("#1c1e26"),
    roofG: c("#6c7076", 0.65), roofRib: c("#767a80", 0.6), roofShade: c("#3c3f44", 0.8), roofVent: c("#7c8085", 0.6),
  },
  yellowBlue: {
    yellow: c("#ffc20d"), yellowShade: c("#d69808"), blue: c("#2856c8"), blueLow: c("#234cae"), blueShade: c("#1b3a87"), foot: c("#234596"), endDoor: c("#234596"), gutter: c("#34405a"), railYellow: c("#f0ac08"),
    roofG: c("#979ca1", 0.65), roofRib: c("#a3a8ad", 0.6), roofShade: c("#4a4e53", 0.8), roofVent: c("#a9aeb2", 0.6),
  },
};

export const ICR_NUMBERS: Record<Livery, Record<IcrUnit, string>> = {
  yellowGrey: { a: "50 84 10-70 004-3", b: "50 84 20-70 581-8" },
  yellowBlue: { a: "61 84 10-70 355-6", b: "61 84 20-70 208-5" },
};

export function icrPaint(unit: IcrUnit, livery: Livery): IcrPaint {
  const delivered = livery === "yellowGrey";
  return { delivered, logo: delivered ? "logoDark" : "blue", number: delivered ? ICR_NUMBERS[livery][unit] : `NL-NS ${ICR_NUMBERS[livery][unit]}`, kind: `${unit === "a" ? "A" : "B"}${delivered ? "" : "pmz10"}` };
}

/** One coach at full detail. */
export const icrFull = (unit: IcrUnit, livery: Livery): MeshBuilder => icrCoach(unit, icrPaint(unit, livery), PALETTES[livery]);

/** The coach from afar (docs/models/lod.md): one shell in its bands, the window row, the roof, the running gear. */
export function icrFar(livery: Livery): MeshBuilder {
  const L = 26.4;
  const X = (d: number): number => d - L / 2;
  const half: Pt[] = [[1.4125, ICR_FOOT], [1.4125, 1.97], [1.326, ICR_EAVES], [1.165, 3.73], [0.85, 3.925], [0.27, 4.04]];
  const left: Pt[] = [];
  for (let i = half.length - 1; i >= 0; i--) left.push([-half[i]![0], half[i]![1]]);
  const v: Volume = {
    name: "lod", section: [...half, ...left],
    plan: [[0.13, 1.36], [0.3, 1.4125], [L - 0.3, 1.4125], [L - 0.13, 1.36]], top: [[0.13, 3.82], [0.3, 4.04], [L - 0.3, 4.04], [L - 0.13, 3.82]], bands: [],
  };
  const tab = volumeShell(v, { X });
  const row: LodRect[] = windowBands(ICR_WINDOWS.map((w) => ({ u: [X(w[0]), X(w[1])] as const, y: [ICR_ROW[0], ICR_ROW[1]] as const })), 0.8);
  return fitLod({
    palette: { bogie: paint("#46443f", 0.75), under: paint("#4a4a47", 0.8), ...PALETTES[livery] },
    shells: [{
      y0: tab.y0, hw: tab.hw, front: tab.front, rear: tab.rear,
      side: [[ICR_FOOT, ICR_LINE, "foot"], [ICR_LINE, ICR_BAND[0], "yellow"], [ICR_BAND[0], ICR_BAND[1], "blue"], [ICR_BAND[1], ICR_EAVES, "yellow"], [ICR_EAVES, 4.2, "roofG"]],
      end: [[0.8, 4.2, "blue"]], roof: "roofG", sideWindows: row,
    }],
    parts: [
      { draw: (m) => m.scope("running gear", () => { for (const d of ICR_BOGIES) lodBogie(m, X(d), 1.74, tab.y0, 1.06); }) },
      { draw: (m) => m.scope("underfloor", () => lodSideBox(m, "under", [[X(7.0), 0.45], [X(20.5), 0.45], [X(20.5), tab.y0], [X(7.0), tab.y0]], -1.2, 1.2)) },
    ],
  }, 100);
}

const pick = (params: readonly ParamSpec[], v?: ParamValues): [IcrUnit, Livery] => {
  const p = resolveParams(params, v);
  return [p.unit as IcrUnit, p.livery as Livery];
};
export function icrModel(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder { const [u, l] = pick(params, v); return icrFull(u, l); }
export function icrModelLod(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder { const [, l] = pick(params, v); return icrFar(l); }

const BANDS: WorldCoach["liveries"][string]["bands"] = [[ICR_FOOT, ICR_LINE, "foot"], [ICR_LINE, ICR_BAND[0], "yellow"], [ICR_BAND[0], ICR_BAND[1], "blue"], [ICR_BAND[1], ICR_EAVES, "yellow"]];

/** What the coach family's registry reads (parameters, weights, speed): the drawing is this module's own. */
export const NS_ICR: WorldCoach = {
  length: 26.4, W: 1.4125, Y: ICR_BAND[0], S: ICR_EAVES, C: 4.05, B: ICR_FOOT, A: ICR_LINE, rows: [ICR_ROW], doorIn: ICR_DOORS[0]!.x0, doorW: 1.45, door: [ICR_LINE, 3.14],
  bogieCentres: 19.0, wheelR: 0.46, wheelbase: 2.56, coupler: "buffers", maxspeed: 160,
  types: {
    a: { title: "First class", windows: 10, windowW: 1.57, number: ICR_NUMBERS.yellowBlue.a, weight: 41, first: true },
    b: { title: "Second class", windows: 10, windowW: 1.57, number: ICR_NUMBERS.yellowBlue.b, weight: 40 },
  },
  liveries: {
    yellowGrey: { title: "NS yellow, grey", palette: PALETTES.yellowGrey, bands: BANDS, roof: "roofG", skirt: "foot" },
    yellowBlue: { title: "NS yellow, blue", palette: PALETTES.yellowBlue, bands: BANDS, roof: "roofG", skirt: "foot" },
  },
};
