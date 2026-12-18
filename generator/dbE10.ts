// The DB class E 10 (from 1968 class 110), the Bo'Bo' 15 kV 16.7 Hz express
// locomotive of the Einheitselektrolokomotiven programme, built 1956-1969: the
// series E 10.1 with the "Kasten" box body (E 10 101-287, 110 101-287), its
// flat front with rounded corners leaning back above the waist, two large
// windscreens, the top headlight on the roof edge, a cab door behind each end,
// seven windows on one side and louvres on the other, and two SBS 54 diamond
// pantographs. One design with a `livery` parameter: the steel blue it was
// delivered in, the orient red of 1987 with its white bib, and the traffic red
// of 1997.
//
// Figures from de.wikipedia (DB-Baureihe E 10): 16.49 m over the buffers
// (E 10.1), 3.04 m wide, 4.478 m high with the pantographs down, 7.9 m between
// the pivots, 3.4 m bogie wheelbase, 1.25 m wheels, 86 t, 3,620 kW, 150 km/h.
// Heights and the front's items are measured on the photographs in
// assets/db-e10/ (SOURCES.md).

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber, type Band } from "./cd163.ts";
import { c } from "./czElectricKit.ts";
import { boxLocoLod, buildBoxLoco, type EndItem, type LocoSpec, type SideItem } from "./boxLocoKit.ts";

interface Livery {
  title: string;
  number: string;
  numberSource: string;
  palette: LocoSpec["palette"];
  side: readonly Band[];
  end: readonly Band[];
  /** Paint across the ends (the orient red's bib, the traffic red's white band). */
  endPaint?: readonly EndItem[];
}

const STRIP = { color: "#c4c6c4", metallic: 0.6, roughness: 0.35 };

export const DBE10_LIVERIES = {
  stahlblau: {
    title: "Steel blue",
    number: runningNumber("110", "145"),
    numberSource: "photo-110-145-0-essen-hbf.jpg",
    // RAL 5011 above the aluminium waist strip, black below it
    palette: { blue: c("#25344a", 0.45), black: c("#1c1d1f", 0.6), strip: STRIP },
    side: [[1.0, 1.92, "black"], [1.92, 1.98, "strip"], [1.98, 4.2, "blue"]],
    end: [[1.0, 1.92, "black"], [1.92, 1.98, "strip"], [1.98, 4.2, "blue"]],
  },
  orientrot: {
    title: "Orient red",
    number: runningNumber("110", "228"),
    numberSource: "illustrative, a Kasten unit (110 101-287)",
    palette: { red: c("#b3302a", 0.45), white: c("#eeeeea", 0.45), grey: c("#55585b", 0.6) },
    side: [[1.0, 1.15, "grey"], [1.15, 4.2, "red"]],
    end: [[1.0, 1.15, "grey"], [1.15, 4.2, "red"]],
    // photo-110-459: the white bib from the windscreens' foot down round the
    // lamps, to just above the number plate (made larger after a player's review)
    endPaint: [{ kind: "paint", name: "bib", z: [-1.3, 1.3], y: [1.82, 3.02], mat: "white" }],
  },
  verkehrsrot: {
    title: "Traffic red",
    number: runningNumber("110", "166"),
    numberSource: "photo-br-110-110-166-2080401004.jpg",
    palette: { red: c("#d0161c", 0.45), grey: c("#8a8d90", 0.55), white: c("#f2f2ee", 0.45) },
    // photo-br-110-110-166: grey below 1.6 m, red above; the white band across the lamps
    side: [[1.0, 1.6, "grey"], [1.6, 4.2, "red"]],
    end: [[1.0, 1.6, "grey"], [1.6, 4.2, "red"]],
    endPaint: [
      { kind: "paint", name: "white band left", z: [0.3, 0.84], y: [2.09, 2.4], mat: "white" },
      { kind: "paint", name: "white band right", z: [-0.84, -0.3], y: [2.09, 2.4], mat: "white" },
      { kind: "paint", name: "emblem", z: [-0.25, 0.25], y: [2.07, 2.42], mat: "white" },
      { kind: "paint", name: "emblem red", z: [-0.2, 0.2], y: [2.11, 2.38], mat: "red", layer: 1 },
    ],
  },
} as const satisfies Record<string, Livery>;

export const DBE10_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "stahlblau",
  values: Object.entries(DBE10_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];

// ---------------------------------------------------------------------------
// The body

export const BUFFERS = 16.49 / 2;
const NOSE = 7.62;
// upright below the waist strip, leaning back 0.1 m to the windscreens' foot and
// 0.25 m to their head, the roof's front edge rounded
const TIP = [[1.0, NOSE], [1.98, NOSE], [3.0, NOSE - 0.09], [3.88, NOSE - 0.26], [4.02, NOSE - 0.46], [4.1, NOSE - 0.8]] as const;
// 3.04 m wide over the handrails, the sides upright, the roof's edges rounded
const HW = [[1.0, 1.47], [1.98, 1.485], [3.75, 1.47], [3.98, 1.3], [4.1, 1.0]] as const;
/** The flat front in plan, its corners rounded back 0.35 m. */
const endPlan = (_y: number, w: number) => [[0, 0], [w * 0.7, 0.015], [w * 0.86, 0.07], [w * 0.96, 0.18], [w, 0.35]] as const;

/** The seven machine-room openings between the doors, 1.55 m apart. */
const BAYS = [-3, -2, -1, 0, 1, 2, 3].map((i) => i * 1.55);
const bay = (xc: number): [number, number] => [xc - 0.52, xc + 0.52];

const sideItems: readonly SideItem[] = [
  // the window side (+z): seven windows, the middle one frosted
  ...BAYS.map((xc, i): SideItem => ({
    kind: "window", name: `window ${i + 1}`, x: bay(xc), y: [2.7, 3.66], r: 0.06, mat: "rubber", sides: [1],
  })),
  // the louvre side (-z): louvres, the middle bay a frosted window (photo-110-145-0, 110 002)
  ...BAYS.map((xc, i): SideItem => (i === 3
    ? { kind: "window", name: "louvre side window", x: bay(xc), y: [2.7, 3.66], r: 0.06, mat: "rubber", sides: [-1] }
    : { kind: "grille", name: `louvre ${i + 1}`, x: bay(xc), y: [2.64, 3.7], slats: "h", pitch: 0.08, r: 0.05, sides: [-1] })),
  // the cab door right behind each end, its drop window
  { kind: "door", name: "door", x: [5.72, 6.38], y: [1.25, 3.62], win: [2.9, 3.55], rails: true, mirror: true },
];

function spec(l: Livery): LocoSpec {
  return {
    palette: { roof: { color: "#6f7376", roughness: 0.75 }, plate: c("#2b2c2e", 0.6), frame: c("#232426", 0.7), ...l.palette },
    y0: 1.0,
    tip: TIP,
    hw: HW,
    endPlan,
    corner: "side",
    side: l.side,
    end: l.end,
    roof: "roof",
    buffers: BUFFERS,
    beam: NOSE - 0.15,
    frame: { y0: 0.85, y1: 1.0, half: NOSE - 0.15, hw: 1.42, mat: "frame" },
    bogies: [-3.95, 3.95].map((xc) => ({ xc, axles: [-1.7, 1.7], wheelR: 0.625, frameTop: 0.82 })),
    // the SBS 54 diamond pantographs over the machine room's ends
    pantograph: { kind: "diamond", x: 4.75, roofY: 4.1, baseY: 4.22 },
    hvLine: { x: 2.2, y: 4.35, z: 0.45 },
    sideItems,
    endItems: [
      { kind: "window", name: "windscreen left", z: [0.14, 1.18], y: [3.04, 3.84], wiper: true },
      { kind: "window", name: "windscreen right", z: [-1.18, -0.14], y: [3.04, 3.84], wiper: true },
      ...(l.endPaint ?? []),
      // the moulding under the windscreens, carried round the corners
      { kind: "paint", name: "moulding", z: [-1.4, 1.4], y: [2.95, 2.99], mat: "plate" },
      { kind: "lamp", name: "top headlight", z: [-0.09, 0.09], y: [3.9, 4.04], r: 0.07 },
      { kind: "lamp", name: "headlight left", z: [0.86, 1.04], y: [1.96, 2.14], r: 0.085 },
      { kind: "lamp", name: "headlight right", z: [-1.04, -0.86], y: [1.96, 2.14], r: 0.085 },
      { kind: "lamp", name: "tail lamp left", z: [0.87, 1.03], y: [2.3, 2.46], r: 0.075, mat: "lampRed" },
      { kind: "lamp", name: "tail lamp right", z: [-1.03, -0.87], y: [2.3, 2.46], r: 0.075, mat: "lampRed" },
      { kind: "plate", name: "number", z: [-0.5, 0.5], y: [1.55, 1.72] },
    ],
    // the raised roof between the pantographs
    roofItems: [{ name: "roof cover", x: [-2.7, 2.7], w: [1.05, 0.95], y: [4.05, 4.24], mat: "roof" }],
    underItems: [[-2.0, 2.0, 0.38, 0.85, 1.15]],
    plough: "frame",
    number: l.number,
  };
}

/** The DB E 10.1 in one of its liveries; the default is the steel blue of its delivery. */
export function dbE10(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(DBE10_PARAMS, params);
  return buildBoxLoco(spec(DBE10_LIVERIES[livery as keyof typeof DBE10_LIVERIES]));
}

/** The same locomotive for distant views (docs/models/lod.md). */
export function dbE10Lod(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(DBE10_PARAMS, params);
  return boxLocoLod(spec(DBE10_LIVERIES[livery as keyof typeof DBE10_LIVERIES]));
}
