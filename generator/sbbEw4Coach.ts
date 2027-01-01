// The SBB Einheitswagen IV (1981), the Swiss standard main-line coach: what each value of `unit` and
// `livery` is, its paints and its distant model. The drawing and its measurements are in
// sbbEw4CoachBody.ts, the photographs in assets/sbb-ew4-coach. One photographed coach per class and livery:
//
// - `redGrey`, white, red and black of the 2000s: A 50 85 10-95 217-1 and B 50 85 21-95 147-7 (Domodossola,
//   2012); the B's window band stands 0.1 m lower than the A's, as photographed.
// - `sbb`, the 2021 repaint (red doors, black ends, first class with a red line under the roof): A 50 85 10-95 031-6 and
//   B 50 85 21-95 149-3.
// - `greenGrey`, fir green and stone grey: A 50 85 10-73 002-3 as delivered (Neuhausen, 1981) and
//   B 50 85 21-95 229-3 in its last years (Vevey, 2011) with the yaw dampers and the bicycle sign.
// See docs/models/switzerland-trains.md.

import type { WorldCoach } from "./worldCoaches.ts";
import type { MeshBuilder, MaterialSpec } from "./meshBuilder.ts";
import type { Pt, Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { fitLod, lodBogie, lodSideBox, windowBands, type LodBand, type LodRect } from "./lodKit.ts";
import { volumeShell } from "./lodTrams.ts";
import { fan } from "./deIcCoachBody.ts";
import { EW4_BAND, EW4_BOGIES, EW4_LOW, EW4_ROW, EW4_SKIRT, EW4_STONE, EW4_WINDOWS, ew4Coach, ew4PaintAt, type Ew4Paint, type Ew4Unit } from "./sbbEw4CoachBody.ts";

const c = (hex: string, r = 0.45): MaterialSpec => paint(hex, r);

type Livery = "redGrey" | "sbb" | "greenGrey";

const PALETTES: Record<Livery, Record<string, MaterialSpec>> = {
  redGrey: {
    cream: c("#e4e3dc", 0.4), band: c("#212326", 0.35), endRed: c("#c9271f"), yellow: c("#efb60f"), low: c("#56595d", 0.6), classBlue: c("#22479a"),
    endBlack: c("#24272a", 0.6), endDoor: c("#3a3e42", 0.6), roofG: c("#74797e", 0.65), roofRib: c("#7f848a", 0.6), roofShade: c("#3f4347", 0.8),
  },
  sbb: {
    cream: c("#e0dccf", 0.4), band: c("#191b1f", 0.35), red: c("#c81e28"), yellow: c("#dca51c"), low: c("#272c31", 0.6), classBlue: c("#1d3568"),
    endBlack: c("#1d2023", 0.6), endDoor: c("#34383c", 0.6), roofG: c("#565b60", 0.65), roofRib: c("#5f656a", 0.6), roofShade: c("#2f3235", 0.8),
  },
  greenGrey: {
    stone: c("#c6c8c2", 0.5), band: c("#284a43", 0.45), yellow: c("#e2b81e"), skirtG: c("#5c6063", 0.65),
    endDoor: c("#3a4a45", 0.6), roofG: c("#686a6b", 0.7), roofRib: c("#757778", 0.65), roofShade: c("#393b3c", 0.8),
  },
};

export const EW4_NUMBERS: Record<Livery, Record<Ew4Unit, string>> = {
  redGrey: { a: "A 50 85 10-95 217-1", b: "B 50 85 21-95 147-7" },
  sbb: { a: "A 50 85 10-95 031-6", b: "B 50 85 21-95 149-3" },
  greenGrey: { a: "A 50 85 10-73 002-3", b: "B 50 85 21-95 229-3" },
};

/** The door's far edge: the end's own paint reaches so far. */
const DOOR_END = 2.65;

export function ew4Paint(unit: Ew4Unit, livery: Livery): Ew4Paint {
  const first = unit === "a";
  const number = EW4_NUMBERS[livery][unit];
  if (livery === "greenGrey")
    return {
      // the yellow line of first class under the stone grey cornice
      bands: [[0.706, EW4_STONE, "stone"], [EW4_STONE, 3.05, "band"], [3.05, 3.17, first ? "yellow" : "band"], [3.17, 3.42, "stone"]],
      leaf: [[0.69, 3.05, "band"], [3.05, 3.18, first ? "yellow" : "band"]],
      zones: [], wall: null, sign: null, skirt: "skirtG", bright: true, dampers: !first, bicycle: !first, diamonds: !first, hatch: false,
      // (the A as both cars of the 1981 photograph show their sides)
      hoppers: first ? { right: [5], left: [1, 7] } : { right: [1, 7], left: [1, 7] }, rails: first,
      number, numberAt: "panel", numberMat: "lettering",
    };
  if (livery === "sbb") {
    const top = 3.055, line = 2.965;
    return {
      bands: [[0.706, EW4_LOW, "low"], [EW4_LOW, EW4_BAND, "cream"], [EW4_BAND, line, "band"], [line, top, "bandTop"], [top, first ? 3.33 : 3.42, "cream"], ...(first ? [[3.33, 3.42, "red"] as [number, number, string]] : [])],
      leaf: [[0.69, line, "red"], [line, top, first ? "yellow" : "red"], [top, 3.18, "cream"]],
      // first class: the yellow line from the class panel over the door to the first window's middle
      zones: [...(first ? [{ band: "bandTop", d: [1.4, 3.93] as Pt, mat: "yellow" }] : []), { band: "bandTop", d: [-1, 14], mat: "band" }],
      wall: "endBlack", sign: { mat: "classBlue", y: [EW4_BAND, first ? line : top], eye: 0.03 }, skirt: "low", bright: false, dampers: true, bicycle: false, diamonds: false, hatch: !first, hoppers: { right: [], left: [] }, rails: false,
      number, numberAt: "foot", numberMat: "white",
    };
  }
  const top = first ? 3.055 : 2.95, line = first ? 2.835 : 2.84;
  const over = first ? "yellow" : "endRed";
  return {
    bands: [[0.706, EW4_LOW, "low"], [EW4_LOW, EW4_BAND, "cream"], [EW4_BAND, line, "band"], [line, top, "bandTop"], [top, 3.42, "cream"]],
    leaf: [[0.69, EW4_LOW, "low"], [EW4_LOW, EW4_BAND, "cream"], [EW4_BAND, line, "endRed"], [line, top, over], [top, 3.18, "cream"]],
    zones: [{ band: "band", d: [-1, DOOR_END], mat: "endRed" }, { band: "bandTop", d: [-1, DOOR_END], mat: over }, { band: "bandTop", d: [-1, 14], mat: "band" }],
    wall: "endBlack", sign: { mat: "classBlue", y: [EW4_BAND, top], eye: first ? 0.03 : -0.11 }, skirt: "low", bright: false, dampers: true, bicycle: !first, diamonds: false, hatch: false,
    hoppers: { right: first ? [] : [1, 7], left: [1, 7] }, rails: false,
    number, numberAt: "foot", numberMat: "white",
  };
}

/** One coach at full detail. */
export const ew4Full = (unit: Ew4Unit, livery: Livery): MeshBuilder => ew4Coach(unit, ew4Paint(unit, livery), PALETTES[livery]);

/** The coach from afar (docs/models/lod.md): one shell in its bands, the ends and doors in theirs, the window band. */
export function ew4Far(unit: Ew4Unit, livery: Livery): MeshBuilder {
  const L = 26.4;
  const X = (d: number): number => d - L / 2;
  const p = ew4Paint(unit, livery);
  const half: Pt[] = [[1.4125, 0.86], [1.4125, 3.18], [1.235, 3.53], [0.765, 3.835], [0.34, 3.98]];
  const v: Volume = {
    name: "lod", section: [...half, ...[...half].reverse().map(([z, h]): Pt => [-z, h])],
    plan: [[0.15, 1.35], [0.36, 1.4125], [L - 0.36, 1.4125], [L - 0.15, 1.35]], top: [[0.15, 3.78], [0.36, 3.98], [L - 0.36, 3.98], [L - 0.15, 3.78]], bands: [],
  };
  const tab = volumeShell(v, { X });
  // the thin lines join the bands they edge, save the first class's yellow
  const bandsAt = (d: number): LodBand[] => {
    const out: LodBand[] = [];
    for (const [a, b, mat] of p.bands) {
      const own = ew4PaintAt(p, mat, d);
      const n = out.length - 1;
      if (n >= 0 && (own === out[n]![2] || own === "red")) out[n] = [out[n]![0], b, out[n]![2]];
      else out.push([a, b, own]);
    }
    return [...out, [3.42, 4.2, "roofG"]];
  };
  const row: LodRect[] = windowBands(EW4_WINDOWS[unit].map((w) => ({ u: [X(w[0]), X(w[1])] as const, y: [EW4_ROW[0], EW4_ROW[1]] as const })), 0.8);
  // the repaint's red leaves, a sheet each before the bands (as windows they would cost the cream under them)
  const doors: ReadonlyArray<Pt> = livery === "sbb" ? [[1.7, 2.63], [L - 2.63, L - 1.7]] : [];
  const ends = livery === "redGrey" ? [{ x0: -14, x1: X(DOOR_END), side: bandsAt(1) }, { x0: X(L - DOOR_END), x1: 14, side: bandsAt(1) }] : [];
  return fitLod({
    palette: { bogie: paint("#3b3e41", 0.75), ...PALETTES[livery] },
    shells: [{
      y0: tab.y0, hw: tab.hw, front: tab.front, rear: tab.rear, side: bandsAt(13), end: [[0.8, 4.2, p.wall ?? "band"]], roof: "roofG",
      sideWindows: row, ...(ends.length ? { cabs: ends } : {}),
    }],
    parts: [
      { draw: (m) => m.scope("running gear", () => { for (const d of EW4_BOGIES) lodBogie(m, X(d), 1.72, tab.y0, 1.06); }) },
      { draw: (m) => m.scope("skirt", () => lodSideBox(m, p.skirt, [[X(EW4_SKIRT[0]), 0.45], [X(EW4_SKIRT[1]), 0.45], [X(EW4_SKIRT[1]), tab.y0], [X(EW4_SKIRT[0]), tab.y0]], -1.39, 1.39)) },
      { draw: (m) => m.scope("doors", () => { for (const [a, b] of doors) for (const s of [1, -1]) fan(m, "red", [[X(a), 0.87, s * 1.43], [X(b), 0.87, s * 1.43], [X(b), 3.055, s * 1.43], [X(a), 3.055, s * 1.43]], [0, 0, s]); }) },
    ],
  }, 100);
}

const pick = (params: readonly ParamSpec[], v?: ParamValues): [Ew4Unit, Livery] => {
  const p = resolveParams(params, v);
  return [p.unit as Ew4Unit, p.livery as Livery];
};
export function ew4Model(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder { const [u, l] = pick(params, v); return ew4Full(u, l); }
export function ew4ModelLod(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder { const [u, l] = pick(params, v); return ew4Far(u, l); }

/** What the coach family's registry reads (parameters, weights, speed): the drawing is this module's own. */
export const SBB_EW4: WorldCoach = {
  length: 26.4, W: 1.4125, Y: EW4_BAND, S: 3.18, C: 4.0, B: 0.86, A: 0.86, rows: [EW4_ROW], doorIn: 1.55, doorW: 0.93, door: [0.69, 3.165],
  bogieCentres: 18.6, wheelR: 0.46, wheelbase: 2.5, coupler: "buffers", maxspeed: 200,
  types: {
    a: { title: "First class", windows: 10, windowW: 1.42, number: EW4_NUMBERS.sbb.a, weight: 43, first: true },
    b: { title: "Second class", windows: 11, windowW: 1.46, number: EW4_NUMBERS.sbb.b, weight: 42 },
  },
  liveries: {
    redGrey: { title: "White and red", palette: PALETTES.redGrey, bands: ew4Paint("b", "redGrey").bands, roof: "roofG", skirt: "low" },
    sbb: { title: "SBB", palette: PALETTES.sbb, bands: ew4Paint("b", "sbb").bands, roof: "roofG", skirt: "low" },
    greenGrey: { title: "Green and grey", palette: PALETTES.greenGrey, bands: ew4Paint("b", "greenGrey").bands, roof: "roofG", skirt: "skirtG" },
  },
};
