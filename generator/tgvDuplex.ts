// The TGV Duplex, SNCF's double-deck high-speed train (from 1996): one design
// `veh-tgv-duplex` whose `unit` picks the car - the power car with its beak nose
// and two pantographs (the default, the train's locomotive), the end trailer
// R1 that couples to a power car on its own bogie, the double-deck intermediate
// trailer, the bar car R4 - or the whole train: `cars` (4 .. 12) vehicles, a
// power car at each end (the rear one turned) and the articulated trailers
// between them on Jacobs bogies. `livery` is the silver and blue with the red SNCF
// tile ("carmillon"), the same as delivered in 1996, inOui white or Ouigo blue.
//
// Modelled from photographs (assets/tgv-duplex/) and the published figures:
// power car 22.15 m over the couplers, 2.814 m wide, its bogies 14 m apart;
// end trailer 21.845 m from its coupler to the joint, intermediate trailers
// 18.70 m joint to joint, 2.896 m wide and 4.32 m high; a ten-car train 200.19
// m. The power car's nose is one painted surface (tgvDuplexFace.ts); the bodies
// behind it are lofted through vertical slices (sliceBody.ts). See
// docs/models/tgv-duplex.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { Coach } from "./csdCoachParts.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { centreCoupler, EMU_CATALOG, enumParam, pantograph } from "./emuParts.ts";
import { unitBogie } from "./unitParts.ts";
import { articulate } from "./tramKit.ts";
import { openable, plugMove } from "./doors.ts";
import { lerp, type Pt } from "./sliceLoft.ts";
import { crownPane, drawShell, edgeRole, sideAt, sideDecal, sideLettering, sidePanel, sliceCabin, type SliceBody, type SliceDoorway } from "./sliceBody.ts";
import { bodyHalf, type SeriesCabFace } from "./seriesCab.ts";
import { drawDuplexNose, duplexFace, LINE, NOSE_CHIN, NOSE_FOOT, NOSE_JOIN, NOSE_SILL, NOSE_TUCK, noseFittings, type FlankPen, type NosePaint } from "./tgvDuplexFace.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, sideGlass, turnBody, type UnitBody } from "./lodUnits.ts";

/** What the design builds: one car, or the whole train. */
export type DuplexUnit = "powerCar" | "endTrailer" | "trailer" | "bar" | "train";
export type DuplexCar = Exclude<DuplexUnit, "train">;
export type DuplexLivery = "carmillon" | "original" | "inoui" | "ouigo";

/** The train's vehicle counts: two power cars and 2 .. 6 trailers. */
export const DUPLEX_MIN_CARS = 4;
export const DUPLEX_MAX_CARS = 8;

export const DUPLEX_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    powerCar: "Power car",
    endTrailer: "End trailer R1",
    trailer: "Trailer",
    bar: "Bar car R4",
    train: "Full train",
  }),
  {
    ...enumParam("cars", "Cars", Object.fromEntries(Array.from({ length: DUPLEX_MAX_CARS - DUPLEX_MIN_CARS + 1 }, (_, i) => [String(i + DUPLEX_MIN_CARS), `${i + DUPLEX_MIN_CARS} cars`]))),
    default: "4",
    when: { name: "unit", values: ["train"] },
    // the longer trains offered before the eight-car limit
    retired: { "9": { cars: "8" }, "10": { cars: "8" }, "11": { cars: "8" }, "12": { cars: "8" } },
  },
  enumParam("livery", "Livery", {
    carmillon: "Carmillon",
    original: "Original 1996",
    inoui: "inOui",
    ouigo: "Ouigo",
  }),
];

/** Lengths (m): the power car over its couplers, the end trailer from its coupler to the joint, a trailer joint to joint. */
export const DUPLEX_LENGTH: Record<DuplexCar, number> = { powerCar: 22.15, endTrailer: 21.845, trailer: 18.7, bar: 18.7 };
/** Half the gap at a coupler (power car to end trailer) and at a joint between two trailers. */
export const DUPLEX_COUPLER_GAP = 0.35;
export const DUPLEX_JOINT_GAP = 0.15;
/** The power car's bogies, d back from the nose tip: 14 m apart, 3.0 m wheelbase, 920 mm wheels. */
export const DUPLEX_POWER_BOGIES: [number, number] = [4.75, 18.75];
/** The end trailer's own bogie, d back from its coupling plane. */
export const DUPLEX_END_BOGIE = 3.4;
export const DUPLEX_WHEELBASE = 3.0;
const WHEEL_R = 0.46;
/** Heights: the power car's roof, the trailers' crown. */
export const DUPLEX_POWER_HEIGHT = 4.1;
export const DUPLEX_TRAILER_HEIGHT = 4.32;
/** Half widths: 2.814 m and 2.896 m. */
const W_POWER = 1.407;
const W_TRAILER = 1.448;
const COUPLER_Y = 1.0;
/** The decks' window bands: sills and heads. */
const LOWER_WIN: [number, number] = [1.35, 1.95];
const UPPER_WIN: [number, number] = [3.16, 3.78];
/** The trailers' doorways: sill and head, frame included. */
const DOOR_Y: [number, number] = [1.05, 2.82];
/** The trainset number on the power car, as on the photographed Carmillon set. */
export const DUPLEX_NUMBER = "249";

const isPower = (car: DuplexCar): car is "powerCar" => car === "powerCar";
type TrailerCar = Exclude<DuplexCar, "powerCar">;

// --- liveries ----------------------------------------------------------------------------------

interface Livery {
  palette: Record<string, MaterialSpec>;
  /** The power car's nose (tgvDuplexFace.ts). */
  nose: NosePaint;
  /** The power car behind it, bottom up: the band over the skirt, the side, the line over it, the shoulder's foot, the roof. */
  power: { foot: string; side: string; line: string; high: string; roof: string };
  /** The dark rear of the power car's paint (inOui), with its coloured line. */
  tail?: { mat: string; line: string };
  number: string;
  numberMat: string;
  /** What is written on the nose's flank between the cab window and the door. */
  letter: (pen: FlankPen) => void;
  /** The trailers' paint edges, and the seven bands between them, bottom up. */
  edges: [number, number, number, number, number, number];
  trailer: [string, string, string, string, string, string, string];
  /** The trailers' doors, first class then second; with `slab`, the leaning field of the same colour round the leaf. */
  door: readonly [string, string];
  slab: boolean;
  /** The white TGV on the end trailer's flank by the power car. */
  tgv: boolean;
  numeral: string;
}

const c = (color: string, roughness = 0.4, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic !== undefined ? { metallic } : {}) });

/** The silver and blue the Duplex was delivered in (photographs 240, 249, 206 and the Cize-Bolozon set). */
const SILVER_BLUE: Omit<Livery, "number" | "letter"> = {
  palette: {
    silver: c("#b9bec5", 0.35, 0.3), blue: c("#2747a8"), white: c("#f1f2f1"), panel: c("#262b38", 0.45), roof: c("#b9bdc1", 0.5, 0.2), roofDark: c("#4a4e54", 0.6), skirt: c("#4a4e53", 0.7),
    logo: c("#d42a36"), slat: c("#dfe2e4", 0.4), mint: c("#62d6ba"), rose: c("#e2476c"), louvreBlue: c("#1b3380", 0.6),
  },
  nose: { high: "silver", foot: "skirt", swoosh: { low: "blue", line: "white" }, sill: "louvres" },
  power: { foot: "white", side: "blue", line: "white", high: "silver", roof: "roof" },
  numberMat: "white",
  edges: [1.07, 1.27, 2.4, 2.77, 2.95, 3.72],
  trailer: ["skirt", "white", "blue", "blue", "white", "silver", "silver"],
  door: ["rose", "mint"], slab: true, tgv: true, numeral: "white",
};

const LIVERIES: Record<DuplexLivery, Livery> = {
  // the silver and blue with SNCF's red tile of 2005 (its "carmillon")
  carmillon: { ...SILVER_BLUE, number: DUPLEX_NUMBER, letter: (pen) => pen.tile(3.85, 1.98, 1.15, 0.68) },
  // as delivered from 1996: the same paint before the red tile, SNCF in plain white
  original: { ...SILVER_BLUE, number: "201", letter: (pen) => pen.text("SNCF", 3.95, 1.78, 0.32, "white") },
  // inOui (2017): white, the dark canopy with its carmine edge, the trailers anthracite under a carmine line
  inoui: {
    palette: {
      grey: c("#e9eaea", 0.35), anthracite: c("#4b4f56", 0.35, 0.2), silver: c("#b7bcc2", 0.35, 0.25), canopy: c("#33363c", 0.35, 0.1), carmine: c("#b3123f"), purple: c("#8d1652"), white: c("#f1f2f1"),
      panel: c("#1f2226", 0.45), roof: c("#6a6f76", 0.5, 0.2), roofDark: c("#5b6066", 0.6), skirt: c("#3f4247", 0.7), logo: c("#c81f45"), lettering2: c("#6b6f75", 0.5), louvreBlue: c("#2f3237", 0.6),
    },
    nose: { high: "grey", foot: "skirt", canopy: { mat: "canopy", edge: "carmine", edgeLow: "purple" }, sill: "plate" },
    power: { foot: "grey", side: "grey", line: "grey", high: "grey", roof: "roof" },
    tail: { mat: "anthracite", line: "carmine" },
    number: "286", numberMat: "rubber",
    letter: (pen) => {
      const at = (o: number) => 3.7 - pen.s * o;
      pen.text("TGV", at(-0.5), 2.3, 0.17, "lettering2");
      pen.text("in", at(-0.52), 1.72, 0.4, "lettering2", 0.055);
      pen.text("O", at(0.0), 1.58, 0.68, "carmine", 0.075);
      pen.text("ui", at(0.52), 1.72, 0.4, "carmine", 0.055);
    },
    edges: [1.07, 1.21, 2.0, 2.78, 2.88, 3.72],
    trailer: ["skirt", "white", "anthracite", "anthracite", "carmine", "silver", "silver"],
    door: ["carmine", "carmine"], slab: false, tgv: false, numeral: "white",
  },
  // Ouigo (2013): sky blue all over, the dark canopy, the red disc with the white name round the cab window
  ouigo: {
    palette: {
      sky: c("#1fa9dc", 0.4), pale: c("#69c6e8", 0.4), canopy: c("#3a3d43", 0.4, 0.1), magenta: c("#d9184d"), white: c("#f4f6f7"), panel: c("#33363a", 0.45), roof: c("#4fb4dc", 0.5), roofDark: c("#45494f", 0.6),
      skirt: c("#3c3f45", 0.7), logo: c("#d42a36"), louvreBlue: c("#1b6d92", 0.6),
    },
    nose: { high: "sky", foot: "skirt", canopy: { mat: "canopy" }, disc: "magenta", sill: "plate" },
    power: { foot: "sky", side: "sky", line: "sky", high: "sky", roof: "roof" },
    number: "761", numberMat: "white",
    letter: (pen) => pen.text("OUiGO", 4.05, 1.74, 0.58, "white", 0.1),
    edges: [1.07, 1.27, 2.4, 2.77, 2.95, 3.72],
    trailer: ["skirt", "sky", "sky", "sky", "sky", "sky", "sky"],
    door: ["magenta", "magenta"], slab: false, tgv: false, numeral: "white",
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  glass: { ...c("#26303a", 0.12, 0.2), glass: true },
  cabGlass: { ...c("#223040", 0.1, 0.25), glass: true },
  lampCover: c("#7c838b", 0.12, 0.2),
  screenDark: c("#191c20", 0.35),
  rubber: c("#1c1c1e", 0.9),
  seam: c("#3a3d42", 0.8),
  frame: c("#8a8f95", 0.5, 0.3),
  lampWhite: { ...c("#f4f1e2", 0.15), lamp: { role: "head" } },
  lampRed: { ...c("#a3202a", 0.3), lamp: { role: "tail" } },
  grille: c("#4d5157", 0.6),
  louvre: c("#202327", 0.7),
  under: c("#2a2c2f", 0.85),
  equipment: c("#33363a", 0.8),
  motor: c("#2e3033", 0.8),
  coupler: c("#2a2b2d", 0.6, 0.3),
  pantograph: c("#5a5d63", 0.6, 0.2),
  carbon: c("#2b2b2b", 0.8),
  insulator: c("#c8c8c0", 0.4),
  bellows: c("#1c1c1e", 0.95),
};

// --- the power car ----------------------------------------------------------------------------

/** The power car's body: the nose tip at d = 0, its rear wall 0.35 m ahead of the rear coupling plane. */
const POWER_BODY = DUPLEX_LENGTH.powerCar - DUPLEX_COUPLER_GAP;
const POWER_S = 3.35;
/** The white shoulder behind the cab ends where the roof's louvres begin. */
const ROOF_FROM = 6.45;
/** The machine room's dark panel, the blue round it, the louvres along both shoulders, the roof's slots (d, y). */
const PANEL: [number, number] = [6.42, 21.35];
const PANEL_Y: [number, number] = [1.8, 2.66];
const LOUVRES: [number, number] = [6.55, 14.65];
/** Where the inOui white ends and the anthracite begins, over and under the panel. */
const TAIL_D: [number, number] = [17.0, 14.8];
/** The slant of those two ends: over this length they are laid on, behind it they are the shell's own paint. */
const TAIL_SLANT = 0.5;

/** The bottom behind the nose: the openings over the bogies, the deep skirt between them. */
function powerBottom(): Pt[] {
  const reach = DUPLEX_WHEELBASE / 2 + WHEEL_R + 0.29;
  const [b1, b2] = DUPLEX_POWER_BOGIES;
  return [[NOSE_JOIN, NOSE_SILL], [b1 + reach, NOSE_SILL], [b1 + reach + 0.3, 0.36], [b2 - reach - 0.3, 0.36], [b2 - reach, NOSE_SILL], [b2 + reach, NOSE_SILL], [b2 + reach + 0.1, 0.36], [POWER_BODY, 0.36]];
}

function powerProfile(): SliceBody {
  const B = powerBottom();
  return {
    length: POWER_BODY,
    B: (d) => lerp(B, d),
    // the skirt leans in; over the bogies the foot is the full side, as the nose ends on it
    wl: (d) => (0.92 + (0.06 * (lerp(B, d) - 0.36)) / (NOSE_SILL - 0.36)) * W_POWER,
    A: () => 1.06,
    wa: () => 0.985 * W_POWER,
    Y: () => 1.25,
    w: () => W_POWER,
    S: () => POWER_S,
    C: () => DUPLEX_POWER_HEIGHT,
    edges: () => [2.75, 2.75 + LINE],
    lean: 0.965,
    arc: 9,
    arcPower: 2.8,
    stations: [...new Set([...B.map(([d]) => d), ROOF_FROM, ...TAIL_D.map((d) => d + TAIL_SLANT)])].sort((a, b) => a - b),
  };
}

function powerMat(L: Livery, b: SliceBody, d: number, k: number): string {
  const r = edgeRole(b, k);
  const P = L.power;
  if (r.kind === "bottom") return "under";
  if (r.kind === "skirt") return "skirt";
  const dark = L.tail && d > TAIL_D[r.kind === "side" && r.seg! > 0 ? 0 : 1] + TAIL_SLANT ? L.tail.mat : undefined;
  if (r.kind === "lower") return dark ?? P.foot;
  if (r.kind === "side") return dark ?? [P.side, P.line, P.high][r.seg!]!;
  return d < ROOF_FROM ? P.high : P.roof;
}

function powerBands(L: Livery, b: SliceBody, d: number): Array<[number, number, string]> {
  const [e0, e1] = b.edges(d) as [number, number];
  const T = L.tail && d > TAIL_D[0] ? L.tail.mat : undefined;
  const P = T ? { ...L.power, foot: T, side: T, line: T, high: T } : L.power;
  const out: Array<[number, number, string]> = [[b.B(d), b.A(d), "skirt"], [b.A(d), b.Y(d), P.foot], [b.Y(d), e0, P.side], [e0, e1, P.line], [e1, b.S(d), P.high], [b.S(d), b.C(d), P.roof]];
  return out.filter(([y0, y1]) => y1 - y0 > 1e-6);
}

/** The pantographs, d back from the nose: the front one folded, the rear one raised. */
export const DUPLEX_PANTOGRAPHS: [number, number] = [16.3, 20.1];

/** One face a livery, so that its painted skin is worked out once (seriesCab.ts). */
const FACES = Object.fromEntries((Object.keys(LIVERIES) as DuplexLivery[]).map((k) => [k, duplexFace(LIVERIES[k].nose, noseFittings(LIVERIES[k].nose, LIVERIES[k].number, LIVERIES[k].numberMat, LIVERIES[k].letter))])) as Record<DuplexLivery, SeriesCabFace>;

/** A polygon on the flat side, as a decal (convex, (d, y) corners). */
const sidePoly = (m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, pts: readonly Pt[], proud: number): void =>
  sideDecal(m, b, X, s, mat, pts.slice(1, -1).flatMap((_, i): Pt[] => [pts[0]!, pts[i + 1]!, pts[i + 2]!]), proud);

function drawPowerCar(coach: Coach, livery: DuplexLivery, X: (d: number) => number): void {
  const L = LIVERIES[livery];
  const m = coach.m;
  const b = powerProfile();
  m.scope("nose", () => {
    drawDuplexNose(m, FACES[livery], L.nose, X(0), [...NOSE_TUCK, ...bodyHalf(b, NOSE_JOIN)]);
    m.scope("spoiler", () => spoiler(m, X));
  });
  m.scope("body", () => {
    m.scope("shell", () => drawShell(m, b, X, (d, k) => powerMat(L, b, d, k), (d) => powerBands(L, b, d)));
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        const T = L.tail;
        if (T)
          m.scope("dark rear", () => {
            const [hi, lo] = TAIL_D;
            sidePoly(m, b, X, s, T.mat, [[PANEL[0], 1.7], [lo + TAIL_SLANT, 1.7], [lo + TAIL_SLANT, 2.75], [PANEL[0], 2.75]], 0.004);
            sidePoly(m, b, X, s, T.mat, [[PANEL[0], 2.75], [hi + TAIL_SLANT, 2.75], [hi + TAIL_SLANT, 2.92], [PANEL[0], 2.92]], 0.004);
            sidePoly(m, b, X, s, T.mat, [[lo, 1.26], [lo + TAIL_SLANT, 1.26], [lo + TAIL_SLANT, 1.7], [lo + 0.3, 1.7]], 0.004);
            sidePoly(m, b, X, s, T.mat, [[hi, 2.92], [hi + TAIL_SLANT, 2.92], [hi + TAIL_SLANT, POWER_S - 0.01], [hi + 0.3, POWER_S - 0.01]], 0.004);
            sidePanel(m, b, X, s, T.line, TAIL_D[0] + 0.08, POWER_BODY, 2.98, 3.08, 0.009, 0.003);
          });
        if (L.nose.disc) m.scope("pale ellipse", () => sidePoly(m, b, X, s, "pale", ring(20, 8.9, 2.28, 1.0, 1.0), 0.004));
        m.scope("machine room panel", () => {
          sidePanel(m, b, X, s, "panel", ...PANEL, ...PANEL_Y, 0.014, 0.004);
          for (const [y0, y1] of [[PANEL_Y[0] - 0.03, PANEL_Y[0]], [PANEL_Y[1], PANEL_Y[1] + 0.03]] as const) sidePanel(m, b, X, s, "seam", ...PANEL, y0, y1, 0.014, 0.004);
        });
        m.scope("shoulder seam", () => sidePanel(m, b, X, s, "seam", NOSE_JOIN + 0.05, POWER_BODY - 0.05, 3.325, 3.345, 0.009, 0.003));
        m.scope("shoulder louvres", () => {
          const z: [number, number] = [1.17, 1.355];
          crownPane(m, b, X, s, "louvre", LOUVRES, z, 0.0025);
          const step = (LOUVRES[1] - LOUVRES[0]) / 8;
          for (let i = 0; i <= 8; i++) crownPane(m, b, X, s, "frame", [LOUVRES[0] + i * step - 0.035, LOUVRES[0] + i * step + 0.035], z, 0.005);
          // the slot behind them, and the notch by the rear pantograph
          crownPane(m, b, X, s, "louvre", [14.85, 16.75], [1.185, 1.27], 0.004);
          crownPane(m, b, X, s, "louvre", [18.35, 19.65], [1.12, 1.27], 0.004);
        });
      });
  });
  m.scope("roof equipment", () => {
    m.scope("roof well", () => {
      for (const s of [1, -1]) crownPane(m, b, X, s, "equipment", [15.0, 21.5], [0, 0.72], 0.012);
      // the breaker between the pantographs, on its insulators, and the lead to it
      block(m, "equipment", X(18.75), X(18.05), DUPLEX_POWER_HEIGHT, DUPLEX_POWER_HEIGHT + 0.2, -0.3, 0.3);
      m.rod("insulator", [X(18.9), DUPLEX_POWER_HEIGHT + 0.12, -0.45], [X(17.2), DUPLEX_POWER_HEIGHT + 0.12, -0.45], 0.03, 6);
    });
    m.scope("pantographs", () => {
      const roof = DUPLEX_POWER_HEIGHT - 0.03;
      DUPLEX_PANTOGRAPHS.forEach((d, i) => m.scope(i === 1 ? "pantograph raised" : "pantograph folded", () => pantograph(m, { x: X(d), roof, hinge: Math.sign(X(0) - X(1)), raised: i === 1 })));
    });
  });
  m.scope("rear end", () => {
    const wall = POWER_BODY;
    m.scope("end plate", () => {
      const [a, q] = [X(wall), X(wall) - 0.012 * Math.sign(X(0) - X(1))].sort((u, v) => u - v) as [number, number];
      // the black sealing ring round the end, and the door in it
      block(m, "rubber", a, q, 1.15, 3.25, -1.2, 1.2);
    });
    m.scope("end door", () => {
      const e = Math.sign(X(0) - X(1));
      block(m, "roofDark", ...([X(wall) - e * 0.028, X(wall) - e * 0.004].sort((u, v) => u - v) as [number, number]), 1.25, 3.05, -0.38, 0.38);
    });
    m.scope("coupler", () => centreCoupler(m, -Math.sign(X(0) - X(1)), X(wall - 0.9), X(DUPLEX_LENGTH.powerCar), COUPLER_Y));
  });
  m.scope("running gear", () => {
    DUPLEX_POWER_BOGIES.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => unitBogie(coach, X(d), { wb: DUPLEX_WHEELBASE, r: WHEEL_R, motor: true, top: 0.96, frame: 1.0, overhang: 0.5 })));
    m.scope("transformer", () => block(m, "equipment", ...([X(15.2), X(8.8)].sort((u, v) => u - v) as [number, number]), 0.3, 0.42, -1.1, 1.1));
  });
}

/** Points of an ellipse about (d, y). */
const ring = (n: number, d: number, y: number, rd: number, ry: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [d + rd * Math.cos((2 * Math.PI * i) / n), y + ry * Math.sin((2 * Math.PI * i) / n)]);

/** The spoiler under the beak: set back behind the hatch, round in plan, its foot flaring forward; back to the wheels. */
function spoiler(m: MeshBuilder, X: (d: number) => number): void {
  const e = Math.sign(X(0) - X(1));
  const plan = (tip: number, hw: number): Array<[number, number]> => {
    const half = Array.from({ length: 8 }, (_, i): [number, number] => {
      const a = (i / 7) * (Math.PI / 2);
      return [tip + (NOSE_CHIN - 0.5 - tip) * (1 - Math.cos(a)), hw * Math.sin(a)];
    });
    const pts = [[NOSE_CHIN, -hw], ...half.slice(1).reverse().map(([d, z]) => [d, -z]), ...half, [NOSE_CHIN, hw]] as Array<[number, number]>;
    return pts.map(([d, z]): [number, number] => [X(d), z]);
  };
  const order = (p: Array<[number, number]>) => (e > 0 ? p.slice().reverse() : p);
  const top = NOSE_FOOT + 0.03;
  m.loft("skirt", order(plan(0.4, 1.02)), 0.24, order(plan(0.38, 1.02)), 0.32, false);
  m.loft("skirt", order(plan(0.38, 1.02)), 0.32, order(plan(0.5, 0.99)), top, true);
  m.cap("skirt", order(plan(0.4, 1.02)), 0.24, false);
}

// --- the trailers -----------------------------------------------------------------------------

/** A trailer's span: its body from d0 to d1 (d from its +X coupling plane), its bogies' centres, and what each end is. */
interface TrailerFrame {
  car: DuplexCar;
  d0: number;
  d1: number;
  bogies: number[];
  /** A coupler (and a gangway on a lone car) at the end, or the train's joint. */
  front: "coupler" | "joint";
  rear: "coupler" | "joint";
}

/**
 * The frame of a trailer: in the train the intermediate trailers ride on the
 * Jacobs bogies at their joints (d 0 and the length) and the end trailer on its
 * own bogie by the power car; a lone car stands on its own bogies 2.0 m in from
 * each coupling plane.
 */
export function trailerFrame(car: TrailerCar, inTrain: boolean): TrailerFrame {
  const L = DUPLEX_LENGTH[car];
  const end = car === "endTrailer";
  const d0 = end ? DUPLEX_COUPLER_GAP : DUPLEX_JOINT_GAP;
  const d1 = L - DUPLEX_JOINT_GAP;
  const bogies = inTrain ? (end ? [DUPLEX_END_BOGIE, L] : [0, L]) : [end ? DUPLEX_END_BOGIE : 2.0, L - 2.0];
  return { car, d0, d1, bogies, front: end || !inTrain ? "coupler" : "joint", rear: inTrain ? "joint" : "coupler" };
}

/** The trailers' shoulder: the side's top over the upper deck's windows. */
const TRAILER_S = 3.8;

function trailerProfile(f: TrailerFrame, edges: readonly number[]): SliceBody {
  const reach = DUPLEX_WHEELBASE / 2 + WHEEL_R + 0.24;
  const low = 0.3;
  // the bottom: 0.3 m over the rail between the bogies, 1.0 m over each, with short ramps
  const covered = (d: number) => f.bogies.some((bg) => Math.abs(d - bg) <= reach);
  const B: Pt[] = [[f.d0, covered(f.d0) ? 1.0 : low]];
  for (const bg of f.bogies) {
    if (bg - reach > f.d0) B.push([bg - reach - 0.12, low], [bg - reach, 1.0]);
    if (bg + reach < f.d1) B.push([bg + reach, 1.0], [bg + reach + 0.12, low]);
  }
  B.push([f.d1, covered(f.d1) ? 1.0 : low]);
  B.sort((a, b) => a[0] - b[0]);
  const bottom = (d: number) => lerp(B, d);
  const end = f.car === "endTrailer";
  // the end trailer's roof climbs from the lower power car's over the first 2.1 m
  const crown = (d: number) => (end ? lerp([[f.d0, 4.1], [f.d0 + 2.1, DUPLEX_TRAILER_HEIGHT]], d) : DUPLEX_TRAILER_HEIGHT);
  const keys = end ? [f.d0 + 0.7, f.d0 + 1.4, f.d0 + 2.1] : [];
  return {
    length: f.d1,
    B: bottom,
    // the skirt leans in under the white line, from one height all along the car
    wl: () => 0.92 * W_TRAILER,
    A: () => 1.0,
    wa: () => 0.99 * W_TRAILER,
    Y: () => 1.03,
    w: () => W_TRAILER,
    S: () => TRAILER_S,
    C: crown,
    edges: () => [...edges],
    lean: 0.975,
    arc: 9,
    arcPower: 2.6,
    stations: [...new Set([...B.map(([d]) => d), ...keys])].sort((a, b) => a - b),
  };
}

function trailerMat(L: Livery, b: SliceBody, k: number): string {
  const r = edgeRole(b, k);
  if (r.kind === "bottom") return "under";
  if (r.kind === "skirt") return "skirt";
  if (r.kind === "lower") return L.trailer[0];
  if (r.kind === "side") return L.trailer[r.seg!]!;
  return k < 4 + b.edges(0).length + 3 ? L.trailer[6] : "roofDark";
}

function trailerBands(L: Livery, b: SliceBody, d: number): Array<[number, number, string]> {
  const ys = [b.A(d), ...L.edges.map((y) => Math.min(b.S(d), Math.max(b.Y(d), y))), b.S(d)];
  const out: Array<[number, number, string]> = [[b.B(d), b.A(d), "skirt"]];
  L.trailer.forEach((mat, i) => out.push([ys[i]!, ys[i + 1]!, mat]));
  out.push([b.S(d), b.C(d), "roofDark"]);
  return out.filter(([y0, y1]) => y1 - y0 > 1e-6);
}

/** A side opening (d0, d1). */
type Span = [number, number];
interface TrailerLayout {
  /** The door, four metres ahead of the rear joint (the bar car has none). */
  door?: Span;
  lower: Span[];
  upper: Span[];
  /** Panes of their own heights: the stairs' and vestibules' small windows. */
  small: Array<[Span, [number, number]]>;
  /** The air intakes: [d, y] fields, the upper ones pale, the lower ones dark. */
  intakes: Array<[Span, [number, number]]>;
}

const row = (n: number, first: number, step: number, width: number): Span[] => Array.from({ length: n }, (_, i) => [first + i * step, first + i * step + width]);

/**
 * The trailers' sides as measured on the Cize-Bolozon photograph (13.96 px/m), d from the joint toward the
 * nearer power car: the upper deck's windows 1.92 m apart over the lower deck's, the door behind them.
 * A first class intermediate trailer has a narrow window more behind its row.
 */
function trailerLayout(car: TrailerCar, cls: 1 | 2): TrailerLayout {
  const tall: [number, number] = [3.12, 3.76];
  switch (car) {
    case "endTrailer":
      return { door: [17.5, 18.45], lower: row(5, 7.07, 1.92, 1.46), upper: row(7, 3.25, 1.92, 1.46), small: [[[20.35, 20.85], tall]], intakes: [[[2.2, 2.65], [3.0, 3.5]], [[4.2, 5.0], [1.42, 2.2]]] };
    case "trailer":
      return {
        door: [14.1, 15.05], lower: row(5, 3.25, 1.92, 1.46), upper: row(5, 3.25, 1.92, 1.46),
        small: [[[2.2, 2.85], tall], [[16.9, 17.35], tall], ...(cls === 1 ? [[[12.8, 13.3], tall] as [Span, [number, number]]] : [])],
        intakes: [[[1.15, 1.75], [3.15, 3.7]], [[1.0, 1.85], [1.42, 2.2]]],
      };
    case "bar":
      return { lower: [[3.2, 5.1], [8.2, 10.0], [13.4, 15.2]], upper: row(5, 1.15, 1.97, 1.46), small: [[[12.35, 12.85], [3.12, 3.4]], [[14.75, 15.25], tall], [[16.75, 17.3], tall]], intakes: [] };
  }
}

/** The class a lone trailer carries: the end trailer first, the others second. */
const lineClass = (car: DuplexCar): 1 | 2 => (car === "endTrailer" ? 1 : 2);

function drawTrailer(coach: Coach, L: Livery, f: TrailerFrame, X: (d: number) => number, gangway: boolean, cls: 1 | 2): void {
  const m = coach.m;
  const b = trailerProfile(f, L.edges);
  const lay = trailerLayout(f.car as TrailerCar, cls);
  const e = Math.sign(X(0) - X(1));
  const [y0, y1] = DOOR_Y;
  // the doors' leaf boxes: the shell is cut open over them (2 mm beyond, under the
  // frame), the car's cabin behind, so an open door shows the interior (doors.ts)
  const leaves: SliceDoorway[] = lay.door ? [1, -1].map((s) => ({ s, d0: lay.door![0] + 0.03, d1: lay.door![1] - 0.03, y0: y0 + 0.03, y1: y1 - 0.03 })) : [];
  m.scope("body", () => {
    m.scope("shell", () => drawShell(m, b, X, (_d, k) => trailerMat(L, b, k), (d) => trailerBands(L, b, d), leaves.map((o) => ({ ...o, d0: o.d0 - 0.002, d1: o.d1 + 0.002, y0: o.y0 - 0.002, y1: o.y1 + 0.002 }))));
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        const door = lay.door;
        const paint = L.door[cls === 1 ? 0 : 1];
        if (door)
          m.scope("door", () => {
            const [a, q] = door;
            // the leaning field of the class colour round the leaf, its head to the viewer's right
            if (L.slab)
              m.scope("class field", () => {
                const [lo, hi, k] = [L.edges[1] + 0.005, L.edges[3] - 0.005, s * 0.32];
                sidePoly(m, b, X, s, paint, [[a - 0.72 + k, lo], [a, lo], [a, hi], [a - 0.72 - k, hi]], 0.004);
                sidePoly(m, b, X, s, paint, [[q, lo], [q + 0.72 + k, lo], [q + 0.72 - k, hi], [q, hi]], 0.004);
              });
            m.scope("frame", () => {
              // its inner edge 4 mm under the leaf's
              const [mat, w] = [L.slab ? "rubber" : L.numeral, 0.034];
              sidePanel(m, b, X, s, mat, a, a + w, y0, y1, 0.004, 0.03);
              sidePanel(m, b, X, s, mat, q - w, q, y0, y1, 0.004, 0.03);
              sidePanel(m, b, X, s, mat, a + w, q - w, y0, y0 + w, 0.004, 0.03);
              sidePanel(m, b, X, s, mat, a + w, q - w, y1 - w, y1, 0.004, 0.03);
            });
            // the leaf and its narrow window: one plug leaf sliding toward the car's middle (doors.ts)
            const dx = X(a + ((a + q) / 2 < b.length / 2 ? 1 : -1) * (q - a)) - X(a);
            openable(m, (mm, o) =>
              mm.moved(plugMove(o, s, dx), () => {
                sidePanel(mm, b, X, s, paint, a + 0.03, q - 0.03, y0 + 0.03, y1 - 0.03, 0.008, 0.006);
                sidePanel(mm, b, X, s, "glass", (a + q) / 2 - 0.15, (a + q) / 2 + 0.15, 1.45, 2.3, 0.012, 0.003);
              }),
            );
            // the destination display beside the door's head
            m.scope("destination display", () => sidePanel(m, b, X, s, "screenDark", a - 0.62, a - 0.08, 2.45, 2.7, 0.014, 0.004));
          });
        m.scope("lower deck windows", () => lay.lower.forEach((w, i) => m.scope(`window ${i + 1}`, () => deckWindow(m, b, X, s, w, LOWER_WIN))));
        m.scope("upper deck windows", () => lay.upper.forEach((w, i) => m.scope(`window ${i + 1}`, () => deckWindow(m, b, X, s, w, UPPER_WIN))));
        m.scope("small windows", () => lay.small.forEach(([w, y], i) => m.scope(`window ${i + 1}`, () => deckWindow(m, b, X, s, w, y))));
        m.scope("air intakes", () => lay.intakes.forEach(([[a, q], [v0, v1]], i) => {
          sidePanel(m, b, X, s, i === 0 ? "seam" : "louvreBlue", a, q, v0, v1, 0.006, 0.003);
          const n = 7;
          for (let k = 0; k < n; k++) sidePanel(m, b, X, s, i === 0 ? "frame" : L.trailer[3], a + 0.03, q - 0.03, v0 + ((k + 0.3) * (v1 - v0)) / n, v0 + ((k + 0.7) * (v1 - v0)) / n, 0.011, 0.003);
        }));
        if (f.car === "endTrailer" && L.tgv) m.scope("TGV", () => sideLettering(m, b, X, s, "TGV", 1.65, 1.72, 0.5, "white", 0.006, 0.1));
        // the class numeral beside the door, on the windows' side
        if (door) m.scope("class numeral", () => sideLettering(m, b, X, s, String(cls), door[0] - 0.42, 1.55, 0.42, L.numeral, 0.011));
      });
    // its windows seen from inside: the lower deck's (the upper deck's stand above the one cabin)
    const panes = [1, -1].flatMap((s) => [...lay.lower.map(([a, q]) => ({ s, d0: a, d1: q, y0: LOWER_WIN[0], y1: LOWER_WIN[1] })), ...lay.upper.map(([a, q]) => ({ s, d0: a, d1: q, y0: UPPER_WIN[0], y1: UPPER_WIN[1] }))]);
    if (leaves.length) sliceCabin(m, b, X, f.d0, f.d1, leaves, panes);
  });
  const end = (which: "front" | "rear") => {
    const wall = which === "front" ? f.d0 : f.d1;
    const sign = which === "front" ? e : -e;
    const kind = which === "front" ? f.front : f.rear;
    const face = which === "front" ? 0 : DUPLEX_LENGTH[f.car];
    m.scope(`${which} end`, () => {
      if (kind === "joint") return;
      if (gangway)
        m.scope("gangway", () => {
          const [a, q] = [X(wall) - sign * 0.02, X(face)].sort((u, v) => u - v) as [number, number];
          for (const z of [-1, 1]) block(m, "rubber", a, q, 1.1, 3.4, ...side(z, 0.5, 0.75));
          block(m, "rubber", a, q, 3.2, 3.4, -0.5, 0.5);
        });
      m.scope("coupler", () => centreCoupler(m, sign, X(wall + (which === "front" ? 0.9 : -0.9)), X(face), COUPLER_Y));
    });
  };
  end("front");
  end("rear");
  m.scope("running gear", () => {
    f.bogies.forEach((d, i) => {
      // a Jacobs bogie at a joint is the train's: drawn under the joint by train()
      if (d <= 0 || d >= DUPLEX_LENGTH[f.car]) return;
      m.scope(`bogie ${i + 1}`, () => unitBogie(coach, X(d), { wb: DUPLEX_WHEELBASE, r: WHEEL_R, top: 0.98, air: true, frame: 1.0 }));
    });
    m.scope("underframe", () => {
      const mid = (f.d0 + f.d1) / 2;
      for (const dd of [-3.0, 0, 3.0]) block(m, "equipment", ...([X(mid + dd - 1.0), X(mid + dd + 1.0)].sort((u, v) => u - v) as [number, number]), 0.12, 0.3, -1.0, 1.0);
    });
  });
}

/** A window with round corners: a black gasket and its pane, on the side's plane. */
function deckWindow(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, [d0, d1]: Span, [y0, y1]: [number, number]): void {
  const plate = (mat: string, o: number, r: number, proud: number, depth: number): void => {
    const pts: Vec3[] = [];
    let n: Vec3 = [0, 0, s];
    for (const [cd, cy, a0] of [[d1 - o - r, y1 - o - r, 0], [d0 + o + r, y1 - o - r, 1], [d0 + o + r, y0 + o + r, 2], [d1 - o - r, y0 + o + r, 3]] as const)
      for (let j = 0; j <= 2; j++) {
        const t = ((a0 + j / 2) * Math.PI) / 2;
        const [d, y] = [cd + r * Math.cos(t), cy + r * Math.sin(t)];
        const q = sideAt(b, d, y, s);
        n = q.n;
        pts.push([X(d) + proud * q.n[0], y + proud * q.n[1], q.z + proud * q.n[2]]);
      }
    m.slab(mat, pts, [-n[0] * depth, -n[1] * depth, -n[2] * depth]);
  };
  const r = Math.min(0.14, (y1 - y0) / 3);
  m.scope("frame", () => plate("rubber", 0, r, 0.006, 0.02));
  m.scope("glass", () => plate("glass", 0.035, r - 0.03, 0.012, 0.008));
}

// --- the train ------------------------------------------------------------------------------

export interface DuplexSlot {
  car: DuplexCar;
  lo: number;
  hi: number;
  turned: boolean;
  /** A trailer's class: first ahead of the bar car, second behind it. */
  cls?: 1 | 2;
}

/**
 * The vehicles of a train of `n`, front first: a power car at each end (the
 * rear one turned), an end trailer behind each, intermediate trailers between
 * them, each with its door toward the train's middle (the rear half turned),
 * the fourth trailer the bar car when there are six or more (R4 of the ten-car
 * train). Each with its span lo..hi over its coupling and joint planes,
 * the train centred on x = 0.
 */
export function duplexTrain(n: number): DuplexSlot[] {
  const t = n - 2;
  const trailers: DuplexCar[] = Array.from({ length: t }, (_, i) => (i === 0 || i === t - 1 ? "endTrailer" : t >= 6 && i === 3 ? "bar" : "trailer"));
  const cars: DuplexCar[] = ["powerCar", ...trailers, "powerCar"];
  const total = cars.reduce((sum, car) => sum + DUPLEX_LENGTH[car], 0);
  let hi = total / 2;
  return cars.map((car, i) => {
    const lo = hi - DUPLEX_LENGTH[car];
    // the trailers' doors stand toward the train's middle: the second class half is turned
    const first = i <= (t >= 6 ? 3 : Math.floor(t / 2));
    const out: DuplexSlot = { car, lo, hi, turned: i > 0 && !first && car !== "bar", ...(isPower(car) || car === "bar" ? {} : { cls: first ? 1 : 2 }) };
    hi = lo;
    return out;
  });
}

const BELLOWS: Array<[number, number]> = [[-0.75, 1.1], [0.75, 1.1], [0.75, 3.85], [0.6, 4.0], [-0.6, 4.0], [-0.75, 3.85]];
const MAX_BEND_DEG = 10;

function train(n: number, livery: DuplexLivery): MeshBuilder {
  const L = LIVERIES[livery];
  const slots = duplexTrain(n);
  const coach = new Coach({ ...PALETTE, ...L.palette }, 0);
  const m = coach.m;
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const len = DUPLEX_LENGTH[slot.car];
    // a car laid out facing +X from its front plane at cx + len / 2; a turned one drawn so, then turned about cx
    const X = (d: number) => cx + len / 2 - d;
    const frame = isPower(slot.car) ? null : trailerFrame(slot.car as TrailerCar, true);
    const [front, rear] = frame ? [frame.d0, frame.d1] : [0, POWER_BODY];
    const [x1, x0] = slot.turned ? [2 * cx - X(rear), 2 * cx - X(front)] : [X(front), X(rear)];
    return {
      x0,
      x1,
      draw: () => {
        m.scope(`car ${k + 1}`, () => {
          const draw = () => (frame ? drawTrailer(coach, L, frame, X, false, slot.cls ?? 2) : drawPowerCar(coach, livery, X));
          if (slot.turned) m.turned(cx, draw);
          else draw();
        });
        // the Jacobs bogie under the joint behind a trailer, carrying it and the next
        const next = slots[k + 1];
        if (!isPower(slot.car) && next && !isPower(next.car))
          m.scope(`jacobs bogie ${k + 1}`, () => unitBogie(coach, slot.lo, { wb: DUPLEX_WHEELBASE, r: WHEEL_R, top: 0.98, air: true, frame: 1.0, sections: [k, k + 1] }));
      },
    };
  });
  articulate({ m }, sections, COUPLER_Y, { profile: BELLOWS, folds: 3, depth: 0.03 }, MAX_BEND_DEG, slots.slice(0, -1).map((slot) => slot.lo));
  return m;
}

export function tgvDuplex(params?: ParamValues): MeshBuilder {
  const p = resolveParams(DUPLEX_PARAMS, params);
  const L = LIVERIES[p.livery as DuplexLivery];
  const unit = p.unit as DuplexUnit;
  if (unit === "train") return train(Number(p.cars), p.livery as DuplexLivery);
  const coach = new Coach({ ...PALETTE, ...L.palette }, 0);
  const len = DUPLEX_LENGTH[unit];
  const X = (d: number) => len / 2 - d;
  if (isPower(unit)) drawPowerCar(coach, p.livery as DuplexLivery, X);
  else drawTrailer(coach, L, trailerFrame(unit, false), X, true, lineClass(unit));
  return coach.m;
}

// --- distant view ---------------------------------------------------------------------------

function powerLod(L: Livery, X: (d: number) => number, cx: number, turned: boolean, section: number | undefined): { body: UnitBody; parts: LodPart[] } {
  // in the train its inner end stays under the joint's bellows
  const P = L.power;
  const N = L.nose;
  const side: LodBand[] = [[0.36, 1.06, "skirt"], [1.06, PANEL_Y[0], P.side], [PANEL_Y[0], PANEL_Y[1], "panel"], [PANEL_Y[1], POWER_S, P.high], [POWER_S, DUPLEX_POWER_HEIGHT, P.roof]];
  const front: LodBand[] = N.swoosh ? [[0.36, 0.58, "skirt"], [0.58, 0.92, N.swoosh.low], [0.92, DUPLEX_POWER_HEIGHT, N.high]] : [[0.36, 0.58, "skirt"], [0.58, 1.25, N.high], [1.25, DUPLEX_POWER_HEIGHT, N.canopy!.mat]];
  let body: UnitBody = {
    y0: 0.36,
    hw: [[0.36, 0.88 * W_POWER], [1.06, W_POWER], [POWER_S, 0.965 * W_POWER], [3.88, 1.12], [DUPLEX_POWER_HEIGHT, 0.6]],
    side,
    roof: P.roof,
    front: {
      tip: [[0.36, X(0.36)], [0.6, X(0.25)], [0.85, X(0)], [1.25, X(0.04)], [1.54, X(0.36)], [2.05, X(1.09)], [3.24, X(2.9)], [3.8, X(4.18)], [DUPLEX_POWER_HEIGHT, X(NOSE_JOIN)]],
      setback: [[0.36, 2.2], [1.42, 1.9], [3.24, 1.75], [DUPLEX_POWER_HEIGHT, 0.4]],
      paint: front,
      windows: [{ u: [-0.8, 0.8], y: [2.4, 3.24], mat: LOD_GLASS }],
    },
    rear: { tip: [[0.36, X(POWER_BODY)]], ...(section !== undefined ? { hidden: true } : {}) },
    cabs: [{ x0: Math.min(X(0), X(PANEL[0])), x1: Math.max(X(0), X(PANEL[0])), side: N.disc ? [[0.36, 1.06, "skirt"], [1.06, 3.2, N.disc], [3.2, DUPLEX_POWER_HEIGHT, N.high]] : [[0.36, 1.06, "skirt"], [1.06, 1.9, P.side], [1.9, DUPLEX_POWER_HEIGHT, N.high]] }],
    ...(section !== undefined ? { section } : {}),
  };
  if (turned) body = turnBody(body, cx);
  const T = (x: number) => (turned ? 2 * cx - x : x);
  const parts: LodPart[] = [
    ...bogieParts(DUPLEX_POWER_BOGIES.map((d) => [T(X(d)), DUPLEX_WHEELBASE / 2 + WHEEL_R + 0.25, ...(section !== undefined ? [section] : [])] as const) as unknown as ReadonlyArray<readonly [number, number, number?]>, 1.0),
  ];
  return { body, parts };
}

function trailerLod(L: Livery, f: TrailerFrame, X: (d: number) => number, cx: number, turned: boolean, section: number | undefined, inside: { front: boolean; rear: boolean }): { body: UnitBody; parts: LodPart[] } {
  const ys = [0.3, ...L.edges, TRAILER_S];
  const side: LodBand[] = [...L.trailer.map((mat, i): LodBand => [ys[i]!, ys[i + 1]!, mat]), [TRAILER_S, DUPLEX_TRAILER_HEIGHT, "roofDark"]];
  const lay = trailerLayout(f.car as TrailerCar, 2);
  const boxes = [...lay.lower.map(([a, q]) => ({ x0: X(q), x1: X(a), y0: LOWER_WIN[0], y1: LOWER_WIN[1] })), ...lay.upper.map(([a, q]) => ({ x0: X(q), x1: X(a), y0: UPPER_WIN[0], y1: UPPER_WIN[1] }))];
  let body: UnitBody = {
    y0: 0.3,
    hw: [[0.3, 0.92 * W_TRAILER], [1.03, W_TRAILER], [TRAILER_S, 0.975 * W_TRAILER], [4.17, 1.1], [DUPLEX_TRAILER_HEIGHT, 0.6]],
    side,
    roof: "roofDark",
    front: { tip: [[0.3, X(f.d0)]], ...(inside.front ? { hidden: true } : {}) },
    rear: { tip: [[0.3, X(f.d1)]], ...(inside.rear ? { hidden: true } : {}) },
    windows: sideGlass(boxes, 0.6, 2),
    ...(section !== undefined ? { section } : {}),
  };
  if (turned) body = turnBody(body, cx);
  const T = (x: number) => (turned ? 2 * cx - x : x);
  const own = f.bogies.filter((d) => d > 0 && d < DUPLEX_LENGTH[f.car]);
  const parts: LodPart[] = bogieParts(own.map((d) => [T(X(d)), DUPLEX_WHEELBASE / 2 + WHEEL_R + 0.25, ...(section !== undefined ? [section] : [])] as const) as unknown as ReadonlyArray<readonly [number, number, number?]>, 1.0);
  return { body, parts };
}

/** The distant model's budget: 100 triangles a vehicle, 500 for the longest trains. */
export const DUPLEX_LOD = 500;

/**
 * The TGV Duplex for distant views (lodUnits.ts): the power car's beak and
 * windscreen and its livery as bands (the swoosh or the canopy as steps of them),
 * no pantograph; a trailer's two decks of windows; the train's sections
 * and joints as in the full model, the Jacobs bogies as parts, 100 triangles a
 * vehicle and 500 at most.
 */
export function tgvDuplexLod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(DUPLEX_PARAMS, params);
  const L = LIVERIES[p.livery as DuplexLivery];
  const palette = { ...PALETTE, ...L.palette };
  const unit = p.unit as DuplexUnit;
  if (unit !== "train") {
    const len = DUPLEX_LENGTH[unit];
    const X = (d: number) => len / 2 - d;
    const { body, parts } = isPower(unit) ? powerLod(L, X, 0, false, undefined) : trailerLod(L, trailerFrame(unit, false), X, 0, false, undefined, { front: false, rear: false });
    return fitUnit({ palette, bodies: [body], parts }, 100);
  }
  const n = Number(p.cars);
  const slots = duplexTrain(n);
  const built = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const X = (d: number) => cx + DUPLEX_LENGTH[slot.car] / 2 - d;
    if (isPower(slot.car)) return powerLod(L, X, cx, slot.turned, k);
    // both ends of a trailer stay under the bellows of its joints
    return trailerLod(L, trailerFrame(slot.car, true), X, cx, slot.turned, k, { front: true, rear: true });
  });
  const jacobs = slots.slice(0, -1).flatMap((slot, k) => (!isPower(slot.car) && !isPower(slots[k + 1]!.car) ? [[slot.lo, DUPLEX_WHEELBASE / 2 + WHEEL_R + 0.25, k] as const] : []));
  const walls = slots.map((slot) => {
    const cx = (slot.lo + slot.hi) / 2;
    const X = (d: number) => cx + DUPLEX_LENGTH[slot.car] / 2 - d;
    const frame = isPower(slot.car) ? { d0: 0, d1: POWER_BODY } : trailerFrame(slot.car as TrailerCar, true);
    const [a, q] = [X(frame.d0), X(frame.d1)];
    return slot.turned ? [2 * cx - a, 2 * cx - q].sort((u, v) => u - v) : [q, a];
  });
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: slots.slice(0, -1).map((_, i) => ({
      sections: [i, i + 1] as [number, number],
      front: walls[i]![0]!,
      rear: walls[i + 1]![1]!,
      profile: [[-0.75, 1.1], [0.75, 1.1], [0.75, 4.0], [-0.75, 4.0]] as Array<[number, number]>,
    })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({
    palette,
    bodies: built.map((b) => b.body),
    parts: [...built.flatMap((b) => b.parts), ...bogieParts(jacobs as unknown as ReadonlyArray<readonly [number, number, number?]>, 1.0).map((part) => ({ ...part, optional: 5 }))],
    sections,
  }, Math.min(DUPLEX_LOD, 100 * n));
}

// --- what the game needs ----------------------------------------------------------------------

/**
 * A power car 68 t and 4,400 kW under 25 kV (8,800 kW the train); 320 km/h. The
 * ten-car train's published 380 t empty leaves 244 t for the eight trailers,
 * split by estimate: 33 t an end trailer (its own bogie), 30.5 t the bar car,
 * 29.5 t an intermediate trailer.
 */
const CAR_WEIGHT: Record<DuplexCar, number> = { powerCar: 68, endTrailer: 33, trailer: 29.5, bar: 30.5 };
const POWER_KW = 4400;

function duplexGame(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const livery of Object.keys(LIVERIES) as DuplexLivery[]) {
    const base: ParamValues = livery === "carmillon" ? {} : { livery };
    for (const unit of ["endTrailer", "trailer", "bar"] as const) variants.push({ params: { ...base, unit }, weight: CAR_WEIGHT[unit], power: 0 });
    for (let n = DUPLEX_MIN_CARS; n <= DUPLEX_MAX_CARS; n++) {
      const weight = Math.round(duplexTrain(n).reduce((t, slot) => t + CAR_WEIGHT[slot.car], 0) * 10) / 10;
      // the default four cars are named by the unit alone
      variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), ...base, unit: "train" }, weight, power: 2 * POWER_KW });
    }
  }
  return { weight: CAR_WEIGHT.powerCar, power: POWER_KW, maxspeed: 320, accel: null, variants };
}

export const DUPLEX_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-tgv-duplex", game: duplexGame(), title: "TGV Duplex", build: tgvDuplex, buildLod: tgvDuplexLod, lodTriangles: DUPLEX_LOD, params: DUPLEX_PARAMS, catalog: EMU_CATALOG, references: "tgv-duplex" },
];

