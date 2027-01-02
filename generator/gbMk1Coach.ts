// The British Railways Mark 1 coach (1951), the standard steam-age coach of Britain: what each value of
// `unit` and `livery` is, its paints and its distant model. The drawing is in gbMk1CoachBody.ts,
// gbMk1CoachEnd.ts and gbMk1CoachGear.ts, its measurements in gbMk1CoachShape.ts, the photographs in
// assets/br-mk1-coach. One photographed coach per type and livery:
//
// - `crimsonCream`, the livery of 1949-1956: open second GE 4345 and brake second M 34562, as lettered now.
// - `maroon`, 1956-1964, lined in yellow and black: open second M 4614 and brake second M 34527.
// - `southernGreen`, the Southern Region's unlined green: open second S 4224 and brake second S 35464,
//   the one with cast Commonwealth bogies.
// See docs/models/uk-trains.md.

import type { WorldCoach } from "./worldCoaches.ts";
import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Pt, Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { fitLod, lodBogie, lodSideBox, windowBands, type LodBand, type LodRect } from "./lodKit.ts";
import { volumeShell } from "./lodTrams.ts";
import { mk1Coach, type Mk1Paint } from "./gbMk1CoachBody.ts";
import { BOW, CANT, FOOT, LINE, MK1_BOGIES, MK1_L, MK1_LAYOUT, MK1_ROW, REACH, WAIST, X, type Mk1Unit } from "./gbMk1CoachShape.ts";

const c = (hex: string, r = 0.4): MaterialSpec => paint(hex, r);

type Livery = "crimsonCream" | "maroon" | "southernGreen";

const PALETTES: Record<Livery, Record<string, MaterialSpec>> = {
  crimsonCream: { crimson: c("#ad2129"), cream: c("#efe3bd"), lineGold: c("#c99a3c"), lineBlack: c("#1f1a18") },
  maroon: { maroon: c("#73272e"), lineGold: c("#dcb63c"), lineBlack: c("#1b1716") },
  southernGreen: { green: c("#23704d"), numbers: c("#e2d3a2"), roof: c("#565754", 0.75), roofSeam: c("#484946", 0.8) },
};

export const MK1_NUMBERS: Record<Livery, Record<Mk1Unit, string>> = {
  crimsonCream: { tso: "GE 4345", bsk: "M 34562" },
  maroon: { tso: "M 4614", bsk: "M 34527" },
  southernGreen: { tso: "S 4224", bsk: "S 35464" },
};

export function mk1Paint(unit: Mk1Unit, livery: Livery): Mk1Paint {
  const tso = unit === "tso";
  const number = MK1_NUMBERS[livery][unit];
  const van: Pt = [18.72, 1.66];
  if (livery === "crimsonCream")
    return {
      bands: [[FOOT, WAIST, "crimson"], [WAIST, LINE, "cream"], [LINE, CANT, "crimson"]],
      lines: [[WAIST - 0.012, WAIST + 0.001, "lineGold", 0.002], [WAIST + 0.001, WAIST + 0.016, "lineBlack", 0.002], [LINE - 0.016, LINE - 0.001, "lineBlack", 0.002], [LINE - 0.001, LINE + 0.012, "lineGold", 0.002]],
      // under the first window at the end without lavatories
      number, numberAt: tso ? { right: [2.1, 1.66], left: [2.1, 1.66] } : { right: van, left: [1.53, 1.66] }, emblem: null, commonwealth: false,
    };
  if (livery === "maroon")
    return {
      bands: [[FOOT, CANT, "maroon"]],
      lines: [[1.862, 1.874, "lineGold", 0.002], [1.874, 1.896, "lineBlack", 0.002], [1.896, 1.908, "lineGold", 0.002], [LINE - 0.006, LINE + 0.008, "lineGold", 0.002]],
      number, numberAt: tso ? { right: [16.41, 1.64], left: [16.41, 1.64] } : { right: van, left: [1.55, 1.64] }, emblem: tso ? null : 8.93, commonwealth: false,
    };
  return {
    bands: [[FOOT, CANT, "green"]], lines: [],
    // under the lavatory's window
    number, numberAt: tso ? { right: [18.86, 1.64], left: [18.86, 1.64] } : { right: van, left: [1.53, 1.7] }, emblem: tso ? 10.05 : 8.93, commonwealth: !tso,
  };
}

/** One coach at full detail. */
export const mk1Full = (unit: Mk1Unit, livery: Livery): MeshBuilder => mk1Coach(unit, mk1Paint(unit, livery), PALETTES[livery]);

/** The coach from afar (docs/models/lod.md): one shell in its bands with black ends, the window bands, the gangways. */
export function mk1Far(unit: Mk1Unit, livery: Livery): MeshBuilder {
  const p = mk1Paint(unit, livery);
  const half: Pt[] = [[1.312, 1.06], [1.372, WAIST], [1.322, CANT], [1.05, 3.505], [0.45, 3.74]];
  const v: Volume = { name: "lod", section: [...half, ...[...half].reverse().map(([z, h]): Pt => [-z, h])], plan: [[BOW.back / 2, 1.372], [MK1_L - BOW.back / 2, 1.372]], bands: [] };
  const tab = volumeShell(v, { X });
  const side: LodBand[] = [[1.0, FOOT, "farBlack"], ...p.bands, [CANT, 4, "farRoof"]];
  const row: LodRect[] = windowBands(MK1_LAYOUT[unit].lights.right.map((w) => ({ u: [X(w.c - w.w / 2), X(w.c + w.w / 2)] as const, y: [MK1_ROW[0], MK1_ROW[1]] as const })), 0.8);
  return fitLod({
    palette: { bogie: paint("#3b3531", 0.8), farBlack: paint("#222222", 0.7), farPlate: paint("#5c3f31", 0.8), farRoof: PALETTES[livery].roof ?? paint("#45474a", 0.75), ...PALETTES[livery] },
    shells: [{ y0: tab.y0, hw: tab.hw, front: tab.front, rear: tab.rear, side, end: [[1.0, 4, "farBlack"]], roof: "farRoof", sideWindows: row }],
    parts: [
      { draw: (m) => m.scope("running gear", () => { for (const d of MK1_BOGIES) lodBogie(m, X(d), 1.75, tab.y0, 1.06); }) },
      { draw: (m) => m.scope("battery boxes", () => { const a = X(unit === "tso" ? 10.33 : 8.45); lodSideBox(m, "farBlack", [[a, 0.4], [a + 1.46, 0.4], [a + 1.46, tab.y0], [a, tab.y0]], -1.22, 1.22); }) },
      { draw: (m) => m.scope("gangways", () => { for (const s of [-1, 1]) { const [a, b] = [s * (MK1_L / 2 - 0.04), s * (MK1_L / 2 + REACH)]; lodSideBox(m, "farPlate", [[Math.min(a, b), 0.95], [Math.max(a, b), 0.95], [Math.max(a, b), 3.34], [Math.min(a, b), 3.34]], -0.66, 0.66); } }) },
    ],
  }, 100);
}

const pick = (params: readonly ParamSpec[], v?: ParamValues): [Mk1Unit, Livery] => {
  const p = resolveParams(params, v);
  return [p.unit as Mk1Unit, p.livery as Livery];
};
export function mk1Model(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder { const [u, l] = pick(params, v); return mk1Full(u, l); }
export function mk1ModelLod(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder { const [u, l] = pick(params, v); return mk1Far(u, l); }

/** What the coach family's registry reads (parameters, weights, speed): the drawing is this module's own. */
export const BR_MK1: WorldCoach = {
  length: MK1_L + 2 * REACH, W: 1.372, Y: WAIST, S: CANT, C: 3.78, B: FOOT, A: FOOT, rows: [MK1_ROW], doorIn: 0.18, doorW: 0.62, door: [1.2, 3.145],
  bogieCentres: 14.17, wheelR: 0.457, wheelbase: 2.59, coupler: "buffers", maxspeed: 145,
  types: {
    tso: { title: "Open second", windows: 8, windowW: 1.24, number: MK1_NUMBERS.crimsonCream.tso, weight: 33 },
    bsk: { title: "Brake second", windows: 4, windowW: 1.22, number: MK1_NUMBERS.crimsonCream.bsk, weight: 35 },
  },
  liveries: {
    crimsonCream: { title: "Crimson, cream", palette: PALETTES.crimsonCream, bands: mk1Paint("tso", "crimsonCream").bands, roof: "roof", skirt: "underframe" },
    maroon: { title: "BR maroon", palette: PALETTES.maroon, bands: mk1Paint("tso", "maroon").bands, roof: "roof", skirt: "underframe" },
    southernGreen: { title: "Southern green", palette: PALETTES.southernGreen, bands: mk1Paint("tso", "southernGreen").bands, roof: "roof", skirt: "underframe" },
  },
};
