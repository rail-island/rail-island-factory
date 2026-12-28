// The Deutsche Bundesbahn's "Silberling": the n-Wagen commuter coach in its bare stainless steel,
// brushed with the peacock-eye pattern under the windows that gave it the name.
//
// - `bn` second class (Bnb 719), `abn` with five first-class compartments between the doors (ABnr 704,
//   the yellow line over them), `hasenkasten` the driving trailer BDnf 738 with its upright end and a
//   gangway door, `karlsruher` the BDnrzf 740 with the Karlsruhe cab.
// - `silver` as built: black solebars. `oceanBlue` as painted from 1975: ocean blue solebars, the
//   Karlsruhe cab ocean blue and ivory. `mint` and `trafficRed` as repainted from the late 1980s and from
//   1996: the steel under paint (no brushing), the paint up on the roof's shoulder, and the Karlsruhe cab
//   car's luggage door replaced by a window.
//
// Measured on assets/db-silberling: photo-bn-wendezug.jpg (a whole silver train; the driving trailer's
// side by a 1-D projective fit over its eight equal 1.67 m window bays, residual under 0.02 m; its end in
// px/m from the buffers' 1.75 m) and the Koblenz photograph (the Karlsruhe cab, 308 px/m). The end wall's
// shell, gangway, buffers and draw gear are the DB coaches' own (deIcCoachBody.ts: the same UIC-X
// section, 26.4 m over the buffers). d runs from the -X end; a driving trailer's cab is at +X.
// The paint edges of `trafficRed` are read off the
// Koeln, Nienburg and Muenchen photographs, those of `mint` off the Friedrichshafen one (assets/db-n-wagen).
// See docs/models/germany-trains.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { coachWindow } from "./coachCabin.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { drawFaceOn, type BusFace } from "./busFace.ts";
import { inRoundRect, type CabNose, type NoseLayer } from "./cabNose.ts";
import {
  IC_BOGIES, IC_PALETTE, RECESS, across, coil, cornerMarks, dbLogo, drawGear, endDoor, endShell, fan, gangway, icOutline, inset, pane, patch, pipe, plug, ringFace, rounded, tailLamps, text, wheelset,
  type IcPaint,
} from "./deIcCoachBody.ts";
import { fitLod, lodBogie, lodSideBox, windowBands, LOD_GLASS, type LodRect } from "./lodKit.ts";
import { volumeShell } from "./lodTrams.ts";

type Unit = "bn" | "abn" | "hasenkasten" | "karlsruher";
type Livery = "silver" | "oceanBlue" | "mint" | "trafficRed";
type Painted = "mint" | "trafficRed";
const isPainted = (l: Livery): l is Painted => l === "mint" || l === "trafficRed";

const L = 26.4;
const MID = L / 2;
const HALF = 1.4125;
const FULL = 0.3;
/** The solebar's foot, the brushed steel's foot and head, the seam under the roof. */
const FOOT = 0.915;
export const SILBERLING_BRUSHED: Pt = [1.1, 1.9];
const SEAM = 3.1;
/** The window row, and the rail of the drop light over its middle. */
const ROW: Pt = [1.99, 3.0];
const RAIL = 2.51;
/** A side window in its place, its glass and, unless it is fixed, the height of its rail. */
interface SideWindow { w: Pt; glass: string; rail?: number }
/** The Karlsruhe cab's skin reaches this far behind its tip (its roof less), and the tip stands this far behind the buffers. */
const CAB = 3.25;
const CAB_ROOF = 2.4;
const TIP = 0.15;

const X = (d: number): number => d - MID;
/** A span measured from the cab, as one from the -X end. */
const fromCab = (a: number, b: number): Pt => [L - b, L - a];
const c = (color: string, roughness = 0.45, metallic?: number): MaterialSpec => ({ color, ...(metallic === undefined ? {} : { metallic }), roughness });

interface DoorSpec {
  at: Pt;
  leaves: 1 | 4;
  /** The narrow lights' centres and half width. */
  lights: number[];
  half: number;
  /** A luggage door: no steps under it, no class signs beside it. */
  luggage?: true;
}
interface Layout {
  windows: Pt[];
  frosted: Pt[];
  /** Windows in one piece, without a drop light. */
  fixed?: Pt[];
  doors: DoorSpec[];
  /** The first class's yellow line. */
  yellow?: Pt;
}

const about = (centre: number, w: number): Pt => [centre - w / 2, centre + w / 2];
/** The double door at one third of the car, its two narrow lights either side of the middle. */
const double = (centre: number): DoorSpec => ({ at: about(centre, 1.72), leaves: 4, lights: [centre - 0.27, centre + 0.27], half: 0.115 });
const NEAR = 7.27;
/** The three bays between a double door and the end, at the 1.67 m pitch. */
const END_BAYS = [2.21, 3.88, 5.55].map((d) => about(d, 1.18));
const mirrored = (list: readonly Pt[]): Pt[] => list.map(([a, b]) => fromCab(a, b));
const TOILET: Pt = [0.6, 1.22];

/** The driving trailers' side: a luggage door of four leaves, a window, a single door, five bays, a double door, three bays. */
const TRAILER = {
  windows: [...END_BAYS, ...[10.71, 12.37, 14.03, 15.7, 17.37].map((d) => about(L - d, 1.18)), fromCab(7.71, 8.77)],
  frosted: [TOILET],
  doors: [
    double(NEAR),
    { at: fromCab(8.97, 9.67), leaves: 1 as const, lights: [L - 9.32], half: 0.115 },
    { at: fromCab(4.33, 6.4), leaves: 4 as const, lights: [4.6, 5.11, 5.62, 6.13].map((d) => L - d), half: 0.125, luggage: true as const },
  ],
};

export const SILBERLING_LAYOUT: Record<Unit, Layout> = {
  bn: {
    windows: [...END_BAYS, ...[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((k) => about(MID + k * 1.67, 1.18)), ...mirrored(END_BAYS)],
    frosted: [TOILET, fromCab(...TOILET)],
    doors: [double(NEAR), double(L - NEAR)],
  },
  abn: {
    windows: [...END_BAYS, ...[-2, -1, 0, 1, 2].map((k) => about(MID + k * 1.988, 1.22)), ...mirrored(END_BAYS)],
    frosted: [TOILET, fromCab(...TOILET)],
    doors: [double(NEAR), double(L - NEAR)],
    yellow: [8.45, L - 8.45],
  },
  hasenkasten: { ...TRAILER, windows: [...TRAILER.windows, fromCab(2.89, 3.92), fromCab(0.36, 1.4)] },
  karlsruher: TRAILER,
};

/** A car in a livery: the repainted Karlsruhe cab car has a window where its luggage door was. */
export const silberlingLayout = (unit: Unit, livery: Livery): Layout =>
  unit === "karlsruher" && isPainted(livery) ? { ...TRAILER, fixed: [about(L - 5.6, 1.18)], doors: TRAILER.doors.filter((d) => !("luggage" in d)) } : SILBERLING_LAYOUT[unit];

/** The running numbers: the mixed coach's and the Karlsruhe cab's are photographed, the others are illustrative with valid check digits. */
export const SILBERLING_NUMBERS: Record<Unit, string> = {
  bn: "50 80 22-11 366-8", abn: "50 80 31-45 319-6", hasenkasten: "50 80 82-11 214-7", karlsruher: "50 80 82-34 083-9",
};
/** The repainted second-class coach: the photographed Bnrz 451.0. */
export const SILBERLING_REPAINTED: Pick<Record<Unit, string>, "bn"> = { bn: "50 80 22-34 366-1" };
const numberOf = (unit: Unit, livery: Livery): string => (unit === "bn" && isPainted(livery) ? SILBERLING_REPAINTED.bn : SILBERLING_NUMBERS[unit]);
const typeOf = (unit: Unit, livery: Livery): string => (unit === "bn" && isPainted(livery) ? "BNRZ 451" : TYPE[unit]);
const TYPE: Record<Unit, string> = { bn: "BNB 719", abn: "ABNR 704", hasenkasten: "BDNF 738", karlsruher: "BDNRZF 740" };

const PALETTE: Record<string, MaterialSpec> = {
  ...IC_PALETTE,
  silver: c("#b5b9bb", 0.38, 0.35), brushed: c("#999ea2", 0.36, 0.4), pearl: c("#a5aaad", 0.3, 0.4), pearlDark: c("#92979b", 0.4, 0.4),
  endSilver: c("#cbcecd", 0.45, 0.2), roofG: c("#7d8184", 0.65), roofSeam: c("#6d7174", 0.7), vent: c("#6a6e71", 0.7), trim: c("#d3d2c4", 0.4, 0.1),
  classYellow: c("#d9ab1c"), mark: c("#26292b"), white: c("#e9e9e4"), logoRed: c("#c91f2a"), gutter: c("#2f3336", 0.7), endDoor: c("#b4b8b9", 0.5), doorWhite: c("#cfd2d1", 0.5),
  cabBlue: c("#175a78"), ivory: c("#e6d9ae"), warning: c("#d9641e"), cabBlack: c("#17191b", 0.7), frame: c("#8b8f92", 0.5, 0.2), cabMask: c("#26292b"),
  lampWhite: { color: "#f3f1e4", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#b3202a", roughness: 0.25, lamp: { role: "tail" } }, display: c("#c9d2cf", 0.3),
  boxDark: c("#2e3133", 0.8), tank: c("#3b3f41", 0.7), lightTread: c("#c4c6c2", 0.6),
};
const SKIRT: Record<Livery, MaterialSpec> = { silver: c("#1f2224", 0.7), oceanBlue: c("#175a78", 0.5), mint: c("#c3c8c5", 0.55), trafficRed: c("#6b7276", 0.6) };
/** What each livery adds to the palette, or changes in it. */
const LIVERY_PALETTE: Record<Livery, Record<string, MaterialSpec>> = {
  silver: { trimCab: c("#c9cbc8", 0.4) },
  oceanBlue: { trimCab: c("#d8cda6", 0.45) },
  mint: { trimCab: c("#c4c9c7", 0.45), light: c("#dde1de", 0.5), mint: c("#2f8f8e", 0.5), pastel: c("#79bdb9", 0.5), gutter: c("#aeb4b2", 0.6), roofG: c("#8f9698", 0.65), roofSeam: c("#7f8688", 0.7), endDoor: c("#c9cdcb", 0.5) },
  trafficRed: { trimCab: c("#b9bdbf", 0.4, 0.2), light: c("#e2e4e1", 0.5), red: c("#c4121b", 0.45), doorGrey: c("#d3d6d4", 0.5), gutter: c("#a81119", 0.6), roofG: c("#6f767b", 0.65), roofSeam: c("#646b70", 0.7), endDoor: c("#c9cdcb", 0.5) },
};

type Bands = Array<[number, number, string]>;
/** The paint of a repainted car: its sides, the strip up on the roof's shoulder, its plain ends and the driving ends' lower paint. */
const PAINT: Record<Painted, { side: Bands; shoulder: [number, string]; end: Bands; cab: Bands }> = {
  mint: {
    side: [[FOOT, 1.1, "skirt"], [1.1, 1.6, "light"], [1.6, 1.9, "pastel"], [1.9, 3.04, "mint"], [3.04, SEAM, "light"]],
    shoulder: [3.36, "light"],
    end: [[1.0, SEAM, "light"]],
    cab: [[FOOT, 1.3, "light"], [1.3, 1.85, "mint"], [1.85, SEAM, "light"]],
  },
  trafficRed: {
    side: [[FOOT, 1.1, "skirt"], [1.1, 1.33, "light"], [1.33, 3.0, "red"], [3.0, SEAM, "light"]],
    shoulder: [3.43, "red"],
    end: [[1.0, 1.1, "skirt"], [1.1, 1.33, "light"], [1.33, 3.0, "red"], [3.0, SEAM, "light"]],
    cab: [[FOOT, 1.1, "skirt"], [1.1, 1.33, "light"], [1.33, 1.85, "red"], [1.85, SEAM, "roofG"]],
  },
};

const bandsOf = (livery: Livery): Volume["bands"] => isPainted(livery) ? PAINT[livery].side : [[FOOT, SILBERLING_BRUSHED[0], "skirt"], [...SILBERLING_BRUSHED, "brushed"], [SILBERLING_BRUSHED[1], SEAM, "silver"]];
/** The paint the shared end wall takes: light bare steel under the grey roof. */
const END: IcPaint = { bands: [[1.0, SEAM, "endSilver"], [SEAM, 4.2, "roofG"]], modern: false, endDoor: "endDoor", roof: "roofG", skirt: "skirt", frame: "trim", rim: "seam", mark: "mark", number: "" };
/** The end wall's paint in a livery: a repainted one takes the shoulder's strip round with it. */
const endOf = (livery: Livery, driving = false): IcPaint => {
  if (!isPainted(livery)) return END;
  const { shoulder: [top, mat], end, cab } = PAINT[livery];
  // the Hasenkasten's mint end carries the cab's band under its windows
  return { ...END, bands: [...(driving && livery === "mint" ? cab : end), [SEAM, top, mat], [top, 4.2, "roofG"]] };
};

// --- the Karlsruhe cab ----------------------------------------------------------------------

/** The slanting back edge of the cab's paint, d behind the tip by height. */
export const paintEdge = (y: number): number => 2.15 + (y - 1.1) * 0.47;
/** The orange warning paint of the bare steel cab: its lower wedge's foot, and the upper one's head, by place on the nose. */
const wedgeFoot = (q: { u: number; lat: number; d: number; side: boolean }): number => (q.side ? 1.54 + Math.max(0, q.d - 0.65) * 0.23 : Math.abs(q.u) <= 1 ? 1.3 + 0.2 * Math.abs(q.lat) : 1.54);
const wedgeHead = (q: { d: number; side: boolean }): number => (q.side ? 3.5 - Math.max(0, q.d - 0.85) * 0.28 : 3.5);
const WEDGE_END = 1.98;
const SCREENS = [-0.47, 0.47] as const;
const KK_LAMPS = 0.79;
const box = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]];

/** The back edge of a repainted cab's front paint. */
const FRONT_EDGE = 0.87;
/** The mint window band's front edge, d behind the tip by height: a shallow arrow. */
export const mintEdge = (y: number): number => (y > 2.2 ? 2.3 + (y - 2.2) * 0.2 : 2.3 + (2.2 - y) * 0.35);

/** The repainted cab's sides: the car's own paint as far forward as the photographs show it. */
function paintedSides(livery: Painted): NoseLayer[] {
  const { side, shoulder: [top, mat] } = PAINT[livery];
  const strip = (paint: string, name: string, y0: number, y1: number, from: (y: number) => number): NoseLayer => ({
    mat: paint, name, where: { side: true, y: [y0, y1] }, inside: (q) => q.side && q.y >= y0 && q.y < y1 && q.d > from(q.y),
  });
  if (livery === "trafficRed") return [
    strip("red", "red side", 1.85, SEAM, () => FRONT_EDGE),
    strip("light", "line", 3.0, SEAM, () => 2.05),
    strip(mat, "shoulder", SEAM, top, () => FRONT_EDGE),
  ];
  return [
    // the front's mint band ends on a slant behind the corner, the windows' band behind the cab
    strip("light", "light side", 1.3, 1.85, (y) => FRONT_EDGE + (1.85 - y) * 0.5),
    strip("pastel", "pastel band", 1.6, 1.9, mintEdge),
    strip("mint", "mint band", 1.9, side[3]![1], mintEdge),
    // the white dome ends where the roof's grey begins
    { mat: "roofG", name: "roof", where: { y: [top, 4.05] }, inside: (q) => q.y >= top && q.d > 0.95 },
  ];
}

function kkLayers(livery: Livery): NoseLayer[] {
  const out: NoseLayer[] = [];
  if (isPainted(livery)) return [...paintedSides(livery), ...kkGlass()];
  const ocean = livery === "oceanBlue";
  if (ocean) {
    out.push({ mat: "cabBlue", name: "stripe", where: { side: true, y: [1.1, SEAM] }, inside: (q) => q.side && q.y >= 1.1 && q.y < SEAM && q.d > paintEdge(q.y) - 0.22 });
    out.push({ mat: "white", name: "line", where: { side: true, y: [1.1, SEAM] }, inside: (q) => q.side && q.y >= 1.1 && q.y < SEAM && (q.d > paintEdge(q.y) || q.y < 1.135) });
  }
  const steel = (q: { d: number; side: boolean; y: number }): boolean => q.side && (!ocean || q.d > paintEdge(q.y) + 0.035);
  out.push({ mat: "brushed", name: "brushed steel", where: { side: true, y: SILBERLING_BRUSHED }, inside: (q) => steel(q) && q.y >= SILBERLING_BRUSHED[0] && q.y < SILBERLING_BRUSHED[1] });
  out.push({ mat: "silver", name: "steel", where: { side: true, y: [SILBERLING_BRUSHED[1], SEAM] }, inside: (q) => steel(q) && q.y >= SILBERLING_BRUSHED[1] && q.y < SEAM });
  if (!ocean) {
    out.push({ mat: "warning", name: "lower warning wedge", where: { y: [1.28, 1.96] }, inside: (q) => q.y < 1.96 && q.y >= wedgeFoot(q) && (!q.side || q.d < WEDGE_END) });
    out.push({ mat: "warning", name: "upper warning wedge", where: { y: [3.14, 3.52] }, inside: (q) => q.y >= 3.14 && q.y < wedgeHead(q) && (!q.side || q.d < WEDGE_END) });
  }
  return [...out, ...kkGlass()];
}

/** The two screens and the pane round each corner, in their frames. */
function kkGlass(): NoseLayer[] {
  const out: NoseLayer[] = [];
  const on = (mat: string, name: string, y0: number, y1: number, e: number, u0: number, u1: number): NoseLayer => ({
    mat, name, where: { face: true, y: [y0 - e, y1 + e] },
    inside: (q) => Math.abs(q.u) <= 2 && inRoundRect(Math.abs(q.lat), q.y, (u0 + u1) / 2, (y0 + y1) / 2, (u1 - u0) / 2 + e, (y1 - y0) / 2 + e, 0.09 + e),
  });
  // the two screens, and the pane wrapping each corner
  for (const [mat, name, e] of [["trimCab", "screen frames", 0.045], ["glass", "windscreens", 0]] as const) out.push(on(mat, name, 2.2, 2.95, e, 0.07, 0.87));
  for (const [mat, name, e] of [["trimCab", "corner frames", 0.04], ["glass", "corner windows", 0]] as const) out.push({
    mat, name, where: { face: true, y: [2.2 - e, 2.93 + e] },
    inside: (q) => { const u = Math.abs(q.u); return u > 1 && u <= 2 && inRoundRect((u - 1.5) * 0.62, q.y, 0, 2.565, 0.19 + e, 0.365 + e, 0.08 + e); },
  });
  return out;
}

const kkFace = (livery: Livery): BusFace => ({
  bands: isPainted(livery) ? PAINT[livery].cab
    : livery === "oceanBlue"
    ? [[FOOT, 1.82, "cabBlue"], [1.82, SEAM, "ivory"]]
    // as delivered from 1971: bare steel, orange wedges under and over the screens
    : [[FOOT, 1.1, "skirt"], [1.1, SEAM, "endSilver"]],
  roof: livery === "mint" ? "light" : "roofG",
  face: {
    dJoin: CAB,
    joinBack: [[FOOT, CAB], [SEAM, CAB], [SEAM + 0.001, CAB_ROOF], [4.05, CAB_ROOF]],
    dSide: 0.8,
    profile: [[FOOT, 0.06], [1.2, 0.04], [1.72, 0], [1.9, 0.06], [3.09, 0.3], [3.14, 0.27], [3.43, 0.38], [3.65, 0.52], [3.85, 0.85], [3.98, 1.35], [4.05, CAB_ROOF]],
    corner: [[FOOT, 0.34], [3.1, 0.36], [3.5, 0.45], [3.85, 0.35], [4.05, 0.05]],
    bulge: 0.05,
    cols: [4, 3, 1, 1],
    tolerance: 0.035,
    rows: isPainted(livery) ? [FOOT, 1.1, 1.3, 1.33, 1.6, 1.72, 1.85, 1.9, 2.2, 2.55, 3.0, 3.04, SEAM, 3.14, PAINT[livery].shoulder[0], 3.65, 3.85, 4.05] : livery === "oceanBlue" ? [FOOT, 1.1, 1.135, 1.72, 1.82, 2.55, SEAM, 3.14, 3.43, 3.65, 3.85, 4.05] : [FOOT, 1.1, 1.72, 1.96, SEAM, 3.14, 3.5, 3.85, 4.05],
    roofFrom: SEAM,
    panes: [],
    layers: kkLayers(livery),
    fittings: (m, n) => kkFittings(m, n, livery),
  },
});
const KK_FACES: Record<Livery, BusFace> = { silver: kkFace("silver"), oceanBlue: kkFace("oceanBlue"), mint: kkFace("mint"), trafficRed: kkFace("trafficRed") };

function kkFittings(m: MeshBuilder, n: CabNose, livery: Livery): void {
  const lift = ([lat, y]: Pt, proud: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * proud, f.p[1] + f.n[1] * proud, f.p[2] + f.n[2] * proud]; };
  const plate = (w: number, h: number, r: number): Pt[] => rounded({ x0: -w / 2, x1: w / 2, y0: -h / 2, y1: h / 2 }, r);
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s < 0 ? "lamp 1" : "lamp 2", () => {
        n.plate("frame", s * KK_LAMPS, 1.61, plate(0.34, 0.26, 0.05), 0.04, 0.06);
        // the head light beside the tail light behind one square glass
        n.plate("lampWhite", s * (KK_LAMPS - 0.055), 1.61, plate(0.15, 0.18, 0.02), 0.05, 0.02);
        n.plate("lampRed", s * (KK_LAMPS + 0.08), 1.61, plate(0.1, 0.18, 0.02), 0.05, 0.02);
      });
    m.scope("roof lamp", () => n.lamp(0, 3.63, 0.12, "lampWhite", "frame", 12, 0.02));
  });
  m.scope("destination", () => {
    n.plate("cabBlack", 0, 3.33, plate(1.36, 0.23, 0.05), 0.035, 0.07);
    n.plate("display", 0, 3.33, plate(1.24, 0.15, 0.02), 0.041, 0.012);
    // the horn's grilles beside it
    for (const lat of [-0.83, 0.83]) n.plate("frame", lat, 3.32, plate(0.17, 0.17, 0.03), 0.02, 0.06);
  });
  m.scope("wipers", () => {
    for (const lat of SCREENS) {
      const [a, b] = [lift([lat + 0.06, 3.07], 0.05), lift([lat + 0.17, 2.52], 0.045)];
      m.rod("steel", a, b, 0.012, 5);
      m.rod("cabBlack", lift([lat + 0.2, 2.76], 0.035), lift([lat + 0.13, 2.27], 0.03), 0.011, 5);
    }
  });
  m.scope("emblem", () => {
    if (livery !== "silver") {
      n.plate("logoRed", 0, 1.61, plate(0.44, 0.31, 0.03), 0.012, 0.03);
      n.plate("white", 0, 1.61, plate(0.39, 0.26, 0.015), 0.016, 0.01);
    }
    const ink = livery === "silver" ? "mark" : "logoRed";
    for (const [u, glyph] of [[-0.165, "D"], [0.015, "B"]] as const) {
      const bar = (x0: number, x1: number, y0: number, y1: number) => n.plate(ink, u + (x0 + x1) / 2, (y0 + y1) / 2, [[-(x1 - x0) / 2, -(y1 - y0) / 2], [(x1 - x0) / 2, -(y1 - y0) / 2], [(x1 - x0) / 2, (y1 - y0) / 2], [-(x1 - x0) / 2, (y1 - y0) / 2]], 0.02, 0.006, { lat: 0, y: 1.61 });
      bar(0, 0.045, 1.52, 1.7);
      bar(0.105, 0.15, 1.54, 1.68);
      bar(0.045, 0.125, 1.665, 1.7);
      bar(0.045, 0.125, 1.52, 1.555);
      if (glyph === "B") bar(0.045, 0.105, 1.595, 1.625);
    }
  });
  m.scope("handrails", () => {
    n.decal("cabBlack", box(-0.62, -0.38, 2.0, 2.025), 0.02);
    m.rod("steel", lift([-1.02, 1.5], 0.05), lift([-1.02, 1.76], 0.05), 0.012, 5);
  });
  m.scope("coupling slot", () => n.decal("dark", box(-0.28, 0.28, 0.95, 1.17), 0.004));
}

/** The Karlsruhe cab at the +X end, its foot's apron and what stands under it. */
function karlsruherKopf(m: MeshBuilder, livery: Livery): void {
  m.scope("face", () => drawFaceOn(m, KK_FACES[livery], 1, X(L - TIP), icOutline(FOOT)));
  const at = (d: number): number => X(L - TIP - d);
  const paint = livery === "oceanBlue" ? "cabBlue" : livery === "mint" ? "light" : "skirt";
  for (const s of [-1, 1])
    m.scope(s < 0 ? "left cab side" : "right cab side", () => {
      const apron: Pt[] = [[at(0.38), FOOT + 0.01], [at(0.4), 0.64], [at(0.98), 0.64], [at(1.06), FOOT + 0.01]];
      m.sweep(paint, "z", apron, s * 1.34, apron, s * 1.4);
      const z = s * (HALF + 0.045);
      pipe(m, "trim", 0.014, [[at(0.82), 1.27, s * HALF], [at(0.82), 1.29, z], [at(0.82), 2.02, z], [at(0.82), 2.04, s * HALF]]);
      const [a, b] = [L - TIP - 1.95, L - TIP - 0.95];
      m.scope("cab window", () => pane(m, s, { x0: a, x1: b, y0: 2.08, y1: 2.97 }, 0.08, { rim: "seam", frame: "trimCab" }, "glass", 0.004));
    });
  m.scope("draw gear", () => m.turned(0, () => drawGear(m)));
}

// --- the Hasenkasten ------------------------------------------------------------------------

/** The upright end's windows and lamps, [lat, y]; drawn at the -X end, then turned. */
export const HASENKASTEN = { window: { x0: 0.67, x1: 1.12, y0: 2.13, y1: 2.76 }, red: [0.92, 1.58, 0.13], white: [1.05, 1.36, 0.095], lamp: [3.56, 0.135] } as const;

function hasenkasten(m: MeshBuilder, livery: Livery): void {
  const end = endOf(livery, true);
  const xw = X(0.15);
  const flat = (mat: string, pts: readonly Pt[], proud: number): void => fan(m, mat, pts.map(([z, y]): Vec3 => [xw - proud, y, z]), [-1, 0, 0]);
  endShell(m, FULL, end);
  m.scope("gangway door", () => {
    const { half, y0, y1 } = RECESS;
    // the white leaf a little behind the wall, its window off the middle
    fan(m, "doorWhite", [[xw + 0.03, y0, -half], [xw + 0.03, y0, half], [xw + 0.03, y1, half], [xw + 0.03, y1, -half]], [-1, 0, 0]);
    m.scope("window", () => {
      const w = rounded({ x0: -0.05, x1: 0.44, y0: 2.06, y1: 2.9 }, 0.05).map(([z, y]): Vec3 => [xw + 0.022, y, z]);
      const g = rounded({ x0: -0.02, x1: 0.41, y0: 2.09, y1: 2.87 }, 0.03).map(([z, y]): Vec3 => [xw + 0.022, y, z]);
      ringFace(m, "rubber", w, g, [-1, 0, 0]);
      fan(m, "glass", g, [-1, 0, 0]);
    });
    // the rubber posts and the visor over them
    for (const s of [-1, 1]) across(m, "rubber", xw - 0.1, xw + 0.06, 1.2, 3.14, Math.min(s * 0.5, s * 0.63), Math.max(s * 0.5, s * 0.63));
    const visor: Pt[] = [[xw + 0.02, 3.06], [xw - 0.13, 3.06], [xw - 0.15, 3.16], [xw - 0.02, 3.34], [xw + 0.02, 3.34]];
    m.sweep("cabBlack", "z", visor, -0.86, visor, 0.86);
    across(m, "steelDark", xw - 0.12, xw + 0.06, 1.17, 1.25, -0.5, 0.5);
  });
  m.scope("cab windows", () => {
    for (const s of [-1, 1])
      m.scope(s < 0 ? "window 1" : "window 2", () => {
        const w = HASENKASTEN.window;
        const at = (b: Box, r: number, proud: number): Vec3[] => rounded(b, r).map(([z, y]): Vec3 => [xw - proud, y, s * z]);
        ringFace(m, "frame", at(w, 0.09, 0.006), at(inset(w, 0.035), 0.06, 0.006), [-1, 0, 0]);
        fan(m, "glass", at(inset(w, 0.035), 0.06, 0.006), [-1, 0, 0]);
        for (const z of [0.88, 0.94]) m.rod("steel", [xw - 0.04, 2.84, s * z], [xw - 0.03, 2.56, s * (z - 0.03)], 0.01, 4);
      });
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s < 0 ? "lamps 1" : "lamps 2", () => {
        for (const [[z, y, r], lens] of [[HASENKASTEN.red, "lampRed"], [HASENKASTEN.white, "lampWhite"]] as const) {
          plug(m, "lampRing", "x", 14, r, s * z, y, xw + 0.01, xw - 0.03);
          plug(m, lens, "x", 12, r * 0.78, s * z, y, xw - 0.025, xw - 0.04);
        }
      });
    m.scope("roof lamp", () => {
      const [y, r] = HASENKASTEN.lamp;
      plug(m, "lampRing", "x", 16, r, 0, y, xw + 0.1, xw - 0.05);
      plug(m, "lampWhite", "x", 14, r * 0.7, 0, y, xw - 0.045, xw - 0.056);
    });
    flat("mark", rounded({ x0: -0.12, x1: 0.12, y0: 1.72, y1: 1.74 }, 0.004), -0.026);
  });
  drawGear(m);
  cornerMarks(m, FULL, end);
}

// --- the side -------------------------------------------------------------------------------

/** The peacock-eye brushing: staggered rows of discs in two sheens over the lower panel, between the doors. */
function brushing(m: MeshBuilder, spans: readonly Pt[]): void {
  const [y0, y1] = SILBERLING_BRUSHED;
  const rows = 3;
  const h = (y1 - y0) / rows;
  const r = h * 0.47;
  const z = HALF + 0.0015;
  m.scope("peacock eyes", () => {
    for (const [a, b] of spans) {
      const n = Math.floor((b - a - 0.04) / h);
      if (n < 1) continue;
      const step = (b - a - 0.04) / n;
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < n; k++) {
          const [cx, cy] = [X(a + 0.02 + step * (k + 0.5)), y0 + h * (j + 0.5)];
          fan(m, (j + k) % 2 ? "pearl" : "pearlDark", ngon(6, r, (j % 2) * (Math.PI / 6), cx, cy).map(([u, v]): Vec3 => [u, v, z]), [0, 0, 1]);
        }
    }
  });
}

/** What one side carries, drawn on the right (+Z); `at` maps a span from the -X end to the side drawn. */
function sideFittings(m: MeshBuilder, unit: Unit, livery: Livery, at: (s: Pt) => Pt): void {
  const y = silberlingLayout(unit, livery);
  const kk = unit === "karlsruher";
  const painted = isPainted(livery);
  const [from, to] = at([FULL, kk ? L - TIP - CAB : L - FULL]);
  // the brushing runs on over the cab's side as far as its paint
  const brushed = at([FULL, kk ? L - TIP - (livery === "silver" ? WEDGE_END : paintEdge(SILBERLING_BRUSHED[1]) + 0.05) : L - FULL]);
  const doors = y.doors.map((d) => at(d.at)).sort((a, b) => a[0] - b[0]);
  const spans: Pt[] = [];
  let edge = brushed[0] + 0.02;
  for (const [a, b] of doors) { spans.push([edge, a - 0.03]); edge = b + 0.03; }
  spans.push([edge, brushed[1] - 0.02]);
  if (!painted) brushing(m, spans);
  if (y.yellow) { const [a, b] = at(y.yellow); m.scope("first class line", () => patch(m, "classYellow", a, b, 3.025, 3.09, 0.004)); }
  m.scope("class signs", () => {
    for (const d of y.doors) {
      if (d.luggage) continue;
      const [a, b] = at(d.at);
      for (const q of [a - (painted ? 0.2 : 0.15), b + 0.08]) text(m, painted ? "white" : "mark", unit === "abn" && q > 8 && q < L - 8 ? "1" : "2", q, 2.42, painted ? 0.24 : 0.15, 0.55, 0.16);
    }
  });
  const mid = (at([MID, MID + 0.001])[0]) - (unit === "bn" || unit === "abn" ? 0 : 0.6);
  m.scope("emblem", () => {
    if (painted) {
      // small and low, beside the number: on the light strip of the red car, under the pastel line of the mint one
      const y0 = livery === "mint" ? 1.24 : 1.125;
      const x = mid + 1.0;
      patch(m, "logoRed", x, x + 0.27, y0, y0 + 0.19, 0.003);
      patch(m, "white", x + 0.018, x + 0.252, y0 + 0.018, y0 + 0.172, 0.0045);
      text(m, "logoRed", "DB", x + 0.045, y0 + 0.045, 0.1, 0.7, 0.22, 0.007);
      if (livery === "trafficRed") text(m, "white", "REGIO", mid - 0.45, 1.6, 0.15, 0.62, 0.18);
    } else if (livery === "silver") dbLogo(m, "mark", null, mid, 1.55, 0.27);
    else { patch(m, "logoRed", mid - 0.19, mid + 0.19, 1.42, 1.7, 0.003); patch(m, "white", mid - 0.165, mid + 0.165, 1.445, 1.675, 0.0045); text(m, "logoRed", "DB", mid - 0.13, 1.485, 0.15, 0.7, 0.22, 0.007); }
  });
  m.scope("running number", () => {
    const low = livery === "trafficRed";
    text(m, "mark", numberOf(unit, livery), mid - 0.62, low ? 1.235 : 1.29, 0.075, 0.6, 0.15);
    text(m, "mark", typeOf(unit, livery), mid - 0.24, low ? 1.13 : 1.17, 0.065, 0.6, 0.15);
    for (const [d, w] of [[0.3, 0.3], [0.8, 0.16], [1.2, 0.24], [1.7, 0.4], [2.4, 0.2]] as const) patch(m, "stencil", mid + d, mid + d + w, 0.98, 1.03, 0.004);
  });
  m.scope("gutters", () => {
    const sec: Pt[] = [[1.39, 3.105], [1.428, 3.11], [1.43, 3.14], [1.385, 3.152]];
    m.sweep("gutter", "x", sec, X(from), sec, X(to));
  });
  // the wells under the doors: a pair of plates down from the solebar, two treads between them
  y.doors.forEach((d, i) => {
    if (d.luggage) return;
    const [a, b] = at(d.at);
    m.scope(`step well ${i + 1}`, () => {
      for (const [p, o] of [[a, -1], [b, 1]] as const) {
        const wing: Pt[] = [[X(p), FOOT + 0.005], [X(p + o * 0.46), FOOT + 0.005], [X(p + o * 0.12), 0.42], [X(p), 0.42]];
        m.sweep(livery === "mint" ? "boxDark" : "skirt", "z", wing, 1.33, wing, HALF - 0.012);
      }
      across(m, "dark", X(a), X(b), 0.45, FOOT + 0.03, 1.02, 1.04);
      across(m, "tread", X(a), X(b), 0.72, 0.745, 1.04, 1.37);
      across(m, "tread", X(a), X(b), 0.43, 0.455, 1.04, 1.39);
      across(m, "lightTread", X(a + 0.05), X(b - 0.05), 0.415, 0.462, 1.391, 1.41);
      // the grab iron on the body beside the door
      pipe(m, "trim", 0.012, [[X(b + 0.035), 1.98, HALF], [X(b + 0.035), 1.97, HALF + 0.04], [X(b + 0.035), 1.72, HALF + 0.04], [X(b + 0.035), 1.71, HALF]], 4);
    });
  });
}

// --- under the floor ------------------------------------------------------------------------

/** One side of a light Minden-Deutz bogie (MD 42) at x: rubber blocks over the axle boxes, a pair of coils on the swing bolster. */
function md42Side(m: MeshBuilder, x: number): void {
  const bar = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, x + a, x + b, y0, y1, z0, z1);
  m.scope("frame", () => {
    const beam: Pt[] = [[x - 1.68, 0.62], [x - 0.62, 0.62], [x - 0.5, 0.74], [x + 0.5, 0.74], [x + 0.62, 0.62], [x + 1.68, 0.62], [x + 1.68, 0.76], [x + 0.75, 0.86], [x - 0.75, 0.86], [x - 1.68, 0.76]];
    // the beam's outline is not convex: its three spans
    for (const span of [[beam[0]!, beam[1]!, beam[8]!, beam[9]!], [beam[1]!, beam[2]!, beam[3]!, beam[4]!, beam[7]!, beam[8]!], [beam[4]!, beam[5]!, beam[6]!, beam[7]!]].slice(0, 1).concat([[beam[4]!, beam[5]!, beam[6]!, beam[7]!]])) m.sweep("bogie", "z", span, 1.0, span, 1.14);
    bar("bogie", -0.65, 0.65, 0.74, 0.86, 1.0, 1.14);
  });
  for (const s of [-1, 1])
    m.scope(s < 0 ? "axle box 1" : "axle box 2", () => {
      const cx = x + s * 1.25;
      plug(m, "bogie", "z", 10, 0.165, cx, 0.475, 0.84, 1.17);
      plug(m, "axleLid", "z", 10, 0.12, cx, 0.475, 1.16, 1.2);
      // the rubber blocks leaning against the box
      for (const o of [-1, 1]) {
        const pad: Pt[] = [[cx + o * 0.15, 0.4], [cx + o * 0.29, 0.44], [cx + o * 0.27, 0.64], [cx + o * 0.13, 0.64]];
        m.sweep("rubber", "z", pad, 0.98, pad, 1.12);
      }
    });
  m.scope("bolster", () => {
    const plank: Pt[] = [[x - 0.5, 0.3], [x - 0.38, 0.22], [x + 0.38, 0.22], [x + 0.5, 0.3], [x + 0.5, 0.35], [x - 0.5, 0.35]];
    m.sweep("bogie", "z", plank, 0.9, plank, 1.22);
    for (const d of [-0.21, 0.21]) coil(m, x + d, 1.1, 0.135, 0.35, 0.74, 3);
    m.rod("damper", [x, 0.36, 1.23], [x + 0.03, 0.7, 1.23], 0.04, 6);
  });
}

function bogie(m: MeshBuilder, x: number): void {
  m.bogie(() => {
    for (const d of [-1.25, 1.25]) m.scope("wheelset", () => wheelset(m, x + d));
    m.scope("side 1", () => md42Side(m, x));
    m.scope("side 2", () => m.turned(x, () => md42Side(m, x)));
    m.scope("cross beams", () => {
      block(m, "bogie", x - 0.32, x + 0.32, 0.42, 0.66, -0.95, 0.95);
      block(m, "underframe", x - 0.2, x + 0.2, 0.66, 0.93, -0.5, 0.5);
    });
  });
}

function underframe(m: MeshBuilder, unit: Unit): void {
  const end = unit === "karlsruher" ? L - 0.75 : L - 0.6;
  across(m, "underframe", X(0.6), X(end), FOOT - 0.02, FOOT + 0.05, -1.36, 1.36);
  m.scope("equipment", () => {
    // batteries, the brake's reservoirs, the heating cabinet
    for (const s of [-1, 1]) {
      const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      across(m, "boxDark", X(9.6), X(11.2), 0.42, FOOT - 0.02, ...z(0.75, 1.28));
      across(m, "seam", X(10.39), X(10.41), 0.46, 0.86, ...z(1.28, 1.284));
      across(m, "boxDark", X(14.9), X(15.9), 0.5, FOOT - 0.02, ...z(0.8, 1.26));
    }
    for (const [z, a, b] of [[0.35, 12.0, 14.2], [-0.35, 12.2, 14.0]] as const) {
      const ring = ngon(10, 0.2, 0, z, 0.66);
      m.sweep("tank", "x", ring, X(a), ring, X(b));
    }
  });
}

/** The static ventilators along the crown, one a bay, and the joints of the roof's sheets. */
function roof(m: MeshBuilder, unit: Unit): void {
  const end = unit === "karlsruher" ? L - 3.2 : L - 1.8;
  m.scope("ventilators", () => {
    for (let k = 0; k < 12; k++) {
      const d = 1.9 + (k * (end - 1.9)) / 11;
      const ring = (r: number, y: number): Vec3[] => ngon(6, r, 0, X(d), 0).map(([u, w]): Vec3 => [u, y, w]);
      const [a, b] = [ring(0.12, 4.02), ring(0.17, 4.13)];
      for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; m.facets("vent", [a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!], [a[i]![0] + a[j]![0] - 2 * X(d), -0.05, a[i]![2] + a[j]![2]]); }
      fan(m, "vent", b, [0, 1, 0]);
    }
  });
  m.scope("sheet joints", () => {
    const ring = icOutline(SEAM).slice(1, -1);
    for (const d of unit === "karlsruher" ? [5.0, 13.2, 21.4] : Array.from({ length: 11 }, (_, k) => 2.9 + 2.06 * k))
      for (let i = 0; i + 1 < ring.length; i++) {
        const [p, q] = [ring[i]!, ring[i + 1]!];
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const n: Vec3 = [0, (p[0] - q[0]) / len, (q[1] - p[1]) / len];
        const o = (e: Pt, x: number): Vec3 => [x, e[1] + n[1] * 0.003, e[0] + n[2] * 0.003];
        fan(m, "roofSeam", [o(p, X(d)), o(p, X(d + 0.03)), o(q, X(d + 0.03)), o(q, X(d))], n);
      }
  });
}

// --- the coach ------------------------------------------------------------------------------

const DOOR_Y: Pt = [SILBERLING_BRUSHED[0] + 0.01, 3.05];

/** One coach at full detail. */
export function silberling(unit: Unit, livery: Livery): MeshBuilder {
  const coach = new Coach({ ...PALETTE, ...LIVERY_PALETTE[livery], skirt: SKIRT[livery] }, MID);
  const m = coach.m;
  const y = silberlingLayout(unit, livery);
  const paint = isPainted(livery) ? PAINT[livery] : null;
  const end = endOf(livery);
  const kk = unit === "karlsruher";
  const far = kk ? L - TIP - CAB : L - FULL;
  const boxOf = ([x0, x1]: Pt): Box => ({ x0, x1, y0: DOOR_Y[0], y1: DOOR_Y[1] });
  const body: Volume = {
    name: "body", section: icOutline(FOOT), plan: [[FULL, HALF], [far, HALF]], bands: bandsOf(livery),
    openings: [1, -1].flatMap((s) => y.doors.map((d) => coach.doorOpening(s, boxOf(d.at), 0.014))),
  };
  const windows = [...y.windows.map((w): SideWindow => ({ w, glass: "glass", rail: RAIL })), ...y.frosted.map((w): SideWindow => ({ w, glass: "frosted", rail: RAIL })), ...(y.fixed ?? []).map((w): SideWindow => ({ w, glass: "glass" }))].sort((a, b) => a.w[0] - b.w[0]);
  m.scope("body", () => {
    coach.volume(body);
    // the roof apart, so the doorways do not cut it; the end shells carry its hoods
    coach.volume({ name: "roof", section: body.section, plan: [[1.35, HALF], [kk ? L - TIP - CAB_ROOF : L - 1.35, HALF]], bands: [[paint?.shoulder[0] ?? SEAM, 4.2, "roofG"]] });
    // the paint's strip up on the roof's shoulder
    if (paint) coach.volume({ name: "shoulder", section: body.section, plan: [[FULL, HALF], [kk ? L - TIP - CAB_ROOF : L - FULL, HALF]], bands: [[SEAM, ...paint.shoulder]] });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        windows.forEach(({ w, glass, rail }, i) =>
          m.scope(`window ${i + 1}`, () => {
            const b: Box = { x0: w[0], x1: w[1], y0: ROW[0], y1: ROW[1] };
            pane(m, s, b, 0.1, { rim: "seam", frame: "trim" }, glass, 0.004, rail);
            coachWindow(coach, s, inset(b, 0.052));
          }),
        );
        y.doors.forEach((d, i) =>
          m.scope(`door ${i + 1}`, () =>
            coach.door(body, s, boxOf(d.at), livery === "trafficRed" && !d.luggage ? "doorGrey" : "bands", {
              seam: 0.014,
              opens: d.leaves === 1 ? { kind: "swing", leaves: 1 } : { kind: "fold", leaves: d.leaves },
              leafWork: (clip) =>
                d.lights.forEach((x, k) => {
                  const b = clip({ x0: x - d.half, x1: x + d.half, y0: 1.96, y1: 2.95 });
                  if (b) coach.m.scope(`light ${k + 1}`, () => pane(coach.m, s, b, Math.min(0.08, (b.x1 - b.x0) * 0.45), { rim: "seam", frame: d.luggage ? "rubber" : "trim" }, "glass", 0.0145));
                }),
            }),
          ),
        );
      });
  });
  m.scope("rear end", () => {
    endShell(m, FULL, end);
    m.scope("gangway", () => { gangway(m); endDoor(m, FULL, end); });
    tailLamps(m);
    drawGear(m);
    cornerMarks(m, FULL, end);
  });
  m.scope("front end", () => {
    if (kk) return karlsruherKopf(m, livery);
    m.turned(0, () => {
      if (unit === "hasenkasten") return hasenkasten(m, livery);
      endShell(m, FULL, end);
      m.scope("gangway", () => { gangway(m); endDoor(m, FULL, end); });
      tailLamps(m);
      drawGear(m);
      cornerMarks(m, FULL, end);
    });
  });
  m.scope("right fittings", () => sideFittings(m, unit, livery, (s) => s));
  m.scope("left fittings", () => m.turned(0, () => sideFittings(m, unit, livery, ([a, b]) => fromCab(a, b))));
  m.scope("underframe", () => underframe(m, unit));
  m.scope("roof", () => roof(m, unit));
  m.scope("running gear", () => IC_BOGIES.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => bogie(m, X(d)))));
  return m;
}

/** The coach from afar (docs/models/lod.md): one shell in its bands, the window bands, the cab's own paint and glass. */
export function silberlingFar(unit: Unit, livery: Livery): MeshBuilder {
  const y = silberlingLayout(unit, livery);
  const painted = isPainted(livery) ? PAINT[livery] : null;
  const kk = unit === "karlsruher";
  const half: Pt[] = [[HALF, FOOT], [HALF, SEAM], [1.225, 3.545], [0.82, 3.85], [0.38, 4.01]];
  const nose: Pt[] = kk ? [[L - 0.5, HALF], [L - TIP, 1.05]] : [[L - FULL, HALF], [L - 0.15, 1.16]];
  const v: Volume = {
    name: "lod", section: [...half, ...[...half].reverse().map(([z, h]): Pt => [-z, h])],
    plan: [[0.15, 1.16], [FULL, HALF], ...nose],
    top: [[0.15, 3.8], [1.2, 4.01], ...(kk ? [[L - 1.5, 4.01], [L - 0.55, 3.65], [L - 0.4, SEAM], [L - TIP, 1.75]] : [[L - 1.2, 4.01], [L - 0.15, 3.8]]) as Pt[]],
    bands: bandsOf(livery),
  };
  const tab = volumeShell(v, { X });
  const row = (list: readonly Pt[], gap: number): LodRect[] => windowBands(list.map((w) => ({ u: [X(w[0]), X(w[1])] as const, y: ROW })), gap);
  const front = KK_FACES[livery].bands;
  const paint = kk ? front : [[FOOT, 1.1, "skirt"], [1.1, SEAM, "endSilver"]] as const;
  // from afar the shoulder's strip joins the band under it, and the thin line between them is left out
  const over: Bands = painted ? [[SEAM, ...painted.shoulder], [painted.shoulder[0], 4.2, "roofG"]] : [[SEAM, 4.2, "roofG"]];
  const side: Bands = livery === "trafficRed" ? [[FOOT, 1.1, "skirt"], [1.1, 1.33, "light"], [1.33, painted!.shoulder[0], "red"], over[1]!] : [...bandsOf(livery), ...over];
  const endBands: Bands = painted ? [...painted.end, ...over] : [[FOOT, 1.1, "skirt"], [1.1, SEAM, "endSilver"], [SEAM, 4.2, "roofG"]];
  const frontBands: Bands = painted && !kk ? [...endOf(livery, unit === "hasenkasten").bands] : [...(paint as Bands), [SEAM, 4.2, livery === "mint" ? "light" : "roofG"]];
  return fitLod({
    palette: { ...PALETTE, ...LIVERY_PALETTE[livery], trimCab: PALETTE.trim!, skirt: SKIRT[livery] },
    shells: [{
      y0: tab.y0, hw: tab.hw, front: { ...tab.front, paint: frontBands }, rear: { ...tab.rear, paint: endBands },
      side, roof: "roofG",
      ...(kk && livery === "oceanBlue" ? { cabs: [{ x0: X(L - 2.75), x1: 1e3, side: frontBands }] } : {}),
      sideWindows: row([...y.windows, ...(y.fixed ?? [])], 0.9),
      endWindows: kk ? [{ u: [-0.9, 0.9], y: [2.2, 2.95], mat: LOD_GLASS, ends: [1] }] : unit === "hasenkasten" ? [{ u: [-1.08, 1.08], y: [2.13, 2.76], mat: LOD_GLASS, ends: [1] }] : [],
    }],
    parts: [
      { draw: (m) => m.scope("running gear", () => IC_BOGIES.forEach((d) => lodBogie(m, X(d), 1.8, tab.y0, 1.06))) },
      { optional: 50, draw: (m) => m.scope("underframe", () => lodSideBox(m, "underframe", [[X(9.6), 0.45], [X(15.9), 0.45], [X(15.9), tab.y0], [X(9.6), tab.y0]], -1.2, 1.2)) },
    ],
  }, 200);
}

export const SILBERLING_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { bn: "Second class", abn: "First and second", hasenkasten: "Hasenkasten cab", karlsruher: "Karlsruhe cab" }),
  enumParam("livery", "Livery", { silver: "Silver", oceanBlue: "Ocean blue", mint: "Mint", trafficRed: "Traffic red" }),
];
const pick = (v?: ParamValues): [Unit, Livery] => { const p = resolveParams(SILBERLING_PARAMS, v); return [p.unit as Unit, p.livery as Livery]; };
export function dbSilberling(v?: ParamValues): MeshBuilder { return silberling(...pick(v)); }
export function dbSilberlingLod(v?: ParamValues): MeshBuilder { return silberlingFar(...pick(v)); }

export const DB_SILBERLING: ProceduralDesign = {
  id: "proc-vehicle-db-silberling", title: "DB Silberling coach", build: dbSilberling, buildLod: dbSilberlingLod, params: SILBERLING_PARAMS,
  game: { weight: 31, power: 0, maxspeed: 140, accel: null, variants: [{ params: { unit: "abn" }, weight: 32 }, { params: { unit: "hasenkasten" }, weight: 33, maxspeed: 120 }, { params: { unit: "karlsruher" }, weight: 36 }] },
  catalog: COACH_CATALOG, references: ["db-silberling", "db-n-wagen"], lodTriangles: 200,
};
