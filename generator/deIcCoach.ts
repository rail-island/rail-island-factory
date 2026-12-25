// The DB Intercity coach: what each value of `unit` and `livery` is, its paints and its distant model.
// The drawing and its measurements are in deIcCoachBody.ts, the photographs in assets/db-ic-coach.
//
// - `avmz`: the first-class side-corridor compartment coach Avmz 111 (UIC-X, nine compartments, folding
//   doors, smooth roof), and what the Deutsche Bahn made of it, the Avmz 109 (109.5: 61 80 19-91 508-0).
// - `bpmz`: the second-class open coach Bpmz 291 (UIC-Z, plug doors, ribbed roof) and its refurbished
//   state, the Bpmz 294 (294.5: 61 80 20-91 516-0).
// - `tee` and `oceanBlue` show the coaches as built (ends in the sides' colours, drop lights),
//   `intercity` as refurbished (dark grey ends and roof, white down to the solebar's foot).
// See docs/models/germany-trains.md.

import type { WorldCoach } from "./worldCoaches.ts";
import type { MeshBuilder, MaterialSpec } from "./meshBuilder.ts";
import type { PxBox } from "./csdCoaches.ts";
import type { Pt } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { liveryCoachLod } from "./lodTrams.ts";
import { IC_BOGIES, IC_LAYOUT, IC_RED, IC_ROW, icCoach, type IcPaint, type IcUnit } from "./deIcCoachBody.ts";

const c = (hex: string, r = 0.45): MaterialSpec => paint(hex, r);

type Livery = "tee" | "oceanBlue" | "intercity";

const PALETTES: Record<Livery, Record<string, MaterialSpec>> = {
  // TEE purple red (RAL 3004) and beige, the roof white aluminium, the black-grey solebar
  tee: { red: c("#74182b"), beige: c("#e0c69a"), beigeLight: c("#eadcb4"), roofG: c("#b9bcc0", 0.55), roofRib: c("#a3a7ac", 0.6), skirt: c("#33393d", 0.7), classMark: c("#26282a"), endDoor: c("#5e1420"), gutter: c("#25282b", 0.7), vent: c("#9fa2a6", 0.6) },
  // ocean blue (RAL 5020) and ivory (RAL 1014)
  oceanBlue: { blue: c("#1d3358"), beige: c("#e2d3a6"), beigeLight: c("#ece2c2"), roofG: c("#7c8791", 0.6), roofRib: c("#66717b", 0.65), skirt: c("#1f2b3d", 0.7), classMark: c("#26282a"), endDoor: c("#3f474d"), gutter: c("#55616c", 0.7), vent: c("#6c7680", 0.6) },
  // light grey (RAL 7035) with the traffic red band (RAL 3020), the ends and the roof dark grey
  intercity: {
    white: c("#dcdedb", 0.4), icRed: c("#cc1f1f"), roofG: c("#6a6f74", 0.55), roofRib: c("#5a5f64", 0.6), endGrey: c("#54585c", 0.6), skirt: c("#5f6364", 0.65), lowGrey: c("#666b73", 0.55),
    silver: c("#c3c6c7", 0.4), mark: c("#3b3e42"), endDoor: c("#6c737a", 0.5), vent: c("#4d5256", 0.6),
  },
};

/** The Bpmz's door foot, painted like the solebar where the livery names no grey of its own. */
const LOW: Record<Livery, string> = { tee: "#33393d", oceanBlue: "#1f2b3d", intercity: "#666b73" };

const PAINTS: Record<Livery, Omit<IcPaint, "number">> = {
  tee: { bands: [[1.0, 1.19, "skirt"], [1.19, 1.245, "beigeLight"], [1.245, 1.967, "red"], [1.967, 3.1, "beige"], [3.1, 4.2, "roofG"]], modern: false, endDoor: "endDoor", roof: "roofG", skirt: "skirt", frame: "beigeLight", rim: "beige", mark: "beigeLight" },
  oceanBlue: { bands: [[1.0, 1.19, "skirt"], [1.19, 1.245, "beigeLight"], [1.245, 1.967, "blue"], [1.967, 3.1, "beige"], [3.1, 4.2, "roofG"]], modern: false, endDoor: "endDoor", roof: "roofG", skirt: "skirt", frame: "beigeLight", rim: "rubber", mark: "beigeLight" },
  intercity: { bands: [[1.0, IC_RED[0], "white"], [IC_RED[0], IC_RED[1], "icRed"], [IC_RED[1], 3.36, "white"], [3.36, 4.2, "roofG"]], modern: true, endDoor: "endDoor", roof: "roofG", skirt: "skirt", frame: "silver", rim: "rubber", mark: "mark" },
};

/** The running numbers: photographed for the TEE and Intercity Avmz and the Intercity Bpmz, else illustrative. */
export const IC_NUMBERS: Record<IcUnit, Record<Livery, string>> = {
  avmz: { tee: "56 80 19-94 011-9", oceanBlue: "61 80 19-91 508-0", intercity: "61 80 19-91 508-0" },
  bpmz: { tee: "61 80 22-91 101-9", oceanBlue: "61 80 22-91 101-9", intercity: "61 80 20-91 516-0" },
};

/** One coach at full detail. */
export function dbIcFull(unit: IcUnit, livery: Livery): MeshBuilder {
  return icCoach(unit, { ...PAINTS[livery], number: IC_NUMBERS[unit][livery] }, { lowGrey: c(LOW[livery], 0.6), ...PALETTES[livery] });
}

/** A box in metres (x along the coach, y up) as the livery coach's native pixels. */
const CANVAS = 4.2;
const px = (d0: number, y0: number, d1: number, y1: number): PxBox => [d0 * 10, (CANVAS - y1) * 10, d1 * 10, (CANVAS - y0) * 10];

/** The coach from afar (docs/models/lod.md): the livery coach adapter of lodTrams.ts. */
export function dbIcFar(unit: IcUnit, livery: Livery): MeshBuilder {
  const L = 26.4;
  const p = PAINTS[livery];
  const y = IC_LAYOUT[unit];
  const half: Pt[] = [[1.4125, 1.0], [1.4125, 3.1], [1.225, 3.545], [0.82, 3.85], [0.38, 4.01]];
  const windows = [...y.wide, ...(y.narrow ? [y.narrow, [L - y.narrow[1], L - y.narrow[0]] as Pt] : [])].sort((a, b) => a[0] - b[0]).map((w) => px(w[0], IC_ROW[0], w[1], IC_ROW[1]));
  const side = { windows, doors: [], numberAt: L * 5 };
  return liveryCoachLod({
    body: {
      length: L,
      section: [...half, ...[...half].reverse().map(([z, h]): Pt => [-z, h])],
      plan: [[0.15, 1.16], [0.45, 1.4125], [L - 0.45, 1.4125], [L - 0.15, 1.16]],
      top: [[0.15, 3.85], [0.45, 4.01], [L - 0.45, 4.01], [L - 0.15, 3.85]],
      bogies: IC_BOGIES,
      canvas: CANVAS,
    },
    palette: PALETTES[livery],
    bands: p.bands,
    endPaint: livery === "intercity" ? "endGrey" : livery === "tee" ? "red" : "blue",
    endDoor: "endDoor",
    end: { gangway: [7, 7, 23, 30], door: [9, 9, 21, 30], doorWindows: [], lampY: 2.05, lampZ: 0.99 },
    number: "", numberMat: "skirt", numberY: 1.1,
    vents: [], ventMat: "roofG", underframe: [],
    skirt: { x0: y.skirt[0] + 0.1, x1: L - y.skirt[0] - 0.1, mat: "skirt" },
    steps: "plug", entrances: { rear: true, front: true }, handrails: [],
    right: side, left: side,
  });
}

const pick = (params: readonly ParamSpec[], v?: ParamValues): [IcUnit, Livery] => {
  const p = resolveParams(params, v);
  return [p.unit as IcUnit, p.livery as Livery];
};
export function icCoachModel(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder { const [u, l] = pick(params, v); return dbIcFull(u, l); }
export function icCoachModelLod(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder { const [u, l] = pick(params, v); return dbIcFar(u, l); }

/** What the coach family's registry reads (parameters, weights, speed): the drawing is this module's own. */
export const DB_IC: WorldCoach = {
  length: 26.4, W: 1.4125, Y: 1.4, S: 3.1, C: 4.05, B: 1.0, A: 1.0, rows: [IC_ROW], doorIn: 0.32, doorW: 0.99, door: [1.2, 3.02],
  bogieCentres: 19.0, wheelR: 0.475, wheelbase: 2.5, coupler: "buffers", maxspeed: 200,
  types: {
    avmz: { title: "First class", windows: 9, windowW: 1.43, number: IC_NUMBERS.avmz.intercity, weight: 47, first: true },
    bpmz: { title: "Second class", windows: 11, windowW: 1.455, number: IC_NUMBERS.bpmz.intercity, weight: 45 },
  },
  liveries: {
    tee: { title: "TEE", palette: PALETTES.tee, bands: PAINTS.tee.bands, roof: "roofG", skirt: "skirt" },
    oceanBlue: { title: "Ocean blue", palette: PALETTES.oceanBlue, bands: PAINTS.oceanBlue.bands, roof: "roofG", skirt: "skirt" },
    intercity: { title: "Intercity", palette: PALETTES.intercity, bands: PAINTS.intercity.bands, roof: "roofG", skirt: "skirt" },
  },
};
