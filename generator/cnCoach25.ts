// The China Railway 25T coach (2004 -, 160 km/h) on the coach kit (worldCoaches.ts): the soft sleeper
// RW25T and the hard-seat car YZ25T as China's own works (Changchun, Tangshan, Nanjing Puzhen) built
// them: a smooth roof, exposed air-conditioning units and a skirt between the bogies. The cars of the
// Sifang joint venture (BSP: a ribbed roof, the units under a fairing, RW25T 553xxx without a skirt) are
// not modelled. White and blue as the Z expresses ran, and the green with yellow lines of the 25B that
// the 25T wears today. What a side holds is measured on photographs of cars of this build
// (assets/cr-25t-coach/SOURCES.md, docs/models/china-locos.md); the body is drawn in cnCoach25Body.ts.
//
// Published: body 25.5 m, 26.6 m over the couplers (painted on the car's end), 3.105 m wide, 4.433 m
// high, bogies 18 m apart; the RW25T 54.5 t and 36 berths, the YZ25T 118 seats. Measured (d from the
// +X end; the solved cameras of cnCoach25Body.ts):
// - RW25T compartment side, +Z (554021 green, 554030 white): the door, a narrow window, two more, nine
//   compartment windows 1.30 m on a 1.994 m pitch, a narrow window, the door; one unit, over d = 0.
// - RW25T corridor side, -Z (554056 green, 554553 white): the door, a blank panel, a narrow window, ten
//   corridor windows 1.30 m on 1.995 m, a narrow window, the door.
// - YZ25T -Z side (350662 green, 351229 white): a blank wall behind the door, twelve 1.10 m windows on
//   1.625 m, two narrow windows; +Z side (350424 green, 351219 white): the blank wall at the other end, the twelve
//   windows, one narrow window; a unit over each end.
// - Heights: windows 2.06 - 3.115 m, the doors' window 2.107 - 3.064 m, the yellow lines 1.815 - 1.96 m
//   and 3.165 - 3.27 m from door to door; the white livery's blue panels 1.985 - 3.24 m with a white gap
//   behind each end's door group, the red line 0.955 - 1.04 m, the skirt below it dark grey.

import type { WorldCoach } from "./worldCoaches.ts";
import { carLodBody, type CarDef } from "./usTransit.ts";
import type { MeshBuilder, MaterialSpec } from "./meshBuilder.ts";
import { paint } from "./dieselParts.ts";
import { sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { lodPolygon, lodSideBox, type LodPart } from "./lodKit.ts";
import type { Pt } from "./sliceLoft.ts";
import { ARCH, CROWN, EAVES, HALF, L, SKIRT, WHEEL, WHEELBASE, airUnit, bandPanel, bogie25, endWall, innerBox, patch, rect, reshape25, roofFittings, underframe } from "./cnCoach25Body.ts";

const c = (hex: string, r = 0.45): MaterialSpec => paint(hex, r);
type Span = readonly [number, number];

/** The coupling planes beyond the end walls: 26.6 m over them. */
const GAP = 0.55;
/** The windows' sill and head, the top light's bar over the sill; the doors and their window. */
const ROW: Span = [2.06, 3.115];
const BAR = 2.75;
const DOOR: Span = [0.08, 1.03];
const DOOR_Y: Span = [0.72, 3.3];
const DOOR_GLASS: Span = [2.107, 3.064];
/** The green livery's yellow lines; the white livery's blue panels and red line. */
const LOW_LINE: Span = [1.815, 1.96];
const HIGH_LINE: Span = [3.165, 3.27];
const BAND: Span = [1.985, 3.24];
const RED: Span = [ARCH, 1.04];

const pitched = (from: number, n: number, pitch: number, w: number): Span[] => Array.from({ length: n }, (_, i): Span => [from + i * pitch, from + i * pitch + w]);
const turned = (spans: readonly Span[]): Span[] => spans.map(([a, b]): Span => [L - b, L - a]).sort((p, q) => p[0] - q[0]);

interface Side {
  /** The windows (frames), those with a top light's bar, and the white gaps between the blue panels. */
  windows: Span[];
  gaps: readonly [Span, Span];
  barred: (i: number) => boolean;
  /** The middle of the destination board under the windows. */
  board: number;
}

interface Unit {
  /** +Z side and -Z side. */
  sides: readonly [Side, Side];
  /** Which ends carry an air-conditioning unit (+1 the +X end, d = 0). */
  ac: readonly number[];
  /** Weld seams across the roof; the box between the bogie and the skirt. */
  seams: boolean;
  innerBox: boolean;
  /** The tanks and cases under the skirt. */
  tanks: readonly Pt[];
  /** The kind of car written over the number. */
  kind: string;
}

const narrow = (w: Span): boolean => w[1] - w[0] < 0.8;
const laidOut = (windows: Span[], gaps: readonly [Span, Span], board: number, wide: readonly number[], narrowToo = true): Side => ({ windows, gaps, board, barred: (i) => (narrowToo && narrow(windows[i]!)) || wide.includes(i) });

const RW_COMPARTMENT = laidOut([[1.3, 1.95], [2.78, 3.44], [4.1, 4.76], ...pitched(5.65, 9, 1.994, 1.3), [23.57, 24.23]], [[2.08, 2.66], [23.0, 23.44]], 14.5, []);
const RW_CORRIDOR = laidOut([[2.58, 3.22], ...pitched(3.47, 10, 1.995, 1.3), [23.24, 23.9]], [[3.29, 3.4], [22.86, 23.14]], 10.0, [2, 6, 9], false);
const YZ_LEFT = laidOut([...pitched(2.93, 12, 1.625, 1.1), [22.46, 23.09], [23.53, 24.17]], [[2.12, 2.66], [23.16, 23.46]], 13.1, [0, 5, 11]);
const YZ_RIGHT = laidOut([[1.29, 1.95], ...turned(pitched(3.62, 12, 1.624, 1.1))], [[2.03, 2.82], [21.96, 22.44]], 11.55, [1, 6, 12]);

const UNITS: Record<string, Unit> = {
  softSleeper: { sides: [RW_COMPARTMENT, RW_CORRIDOR], ac: [1], seams: true, innerBox: false, tanks: [[8.4, 9.9], [15.6, 17.3]], kind: "RUANWOCHE" },
  hardSeat: { sides: [YZ_RIGHT, YZ_LEFT], ac: [1, -1], seams: false, innerBox: true, tanks: [[8.2, 9.9], [15.9, 17.2]], kind: "YINGZUOCHE" },
};

/** The running numbers painted on the photographed cars, by livery and unit. */
const NUMBERS: Record<string, Record<string, string>> = {
  z25t: { softSleeper: "RW 554553", hardSeat: "YZ 351219" },
  green25b: { softSleeper: "RW 554021", hardSeat: "YZ 350662" },
};

const isWhite = (c0: CarDef) => c0.bands.some(([, , mt]) => mt === "white");

function cr25Layout(c0: CarDef, unit: string): CarDef {
  const u = UNITS[unit]!;
  const white = isWhite(c0);
  const frame = white ? "zFrame" : "frameW";
  const windows = u.sides.map((sd, i): CarDef["windows"][number] => ({ y: ROW, spans: sd.windows, frame, onSide: i === 0 ? 1 : -1, cornerR: 0.11, ...(white ? { glass: "zGlass" } : {}) }));
  const number = NUMBERS[white ? "z25t" : "green25b"]![unit]!;
  return {
    ...c0,
    // the side runs down to the skirt's foot: its paint edges too
    spec: { ...c0.spec, B: SKIRT, A: SKIRT + 0.006, Y: SKIRT + 0.012 },
    reshape: (b) => reshape25(b, u.ac),
    windows,
    doors: { spans: [DOOR, [L - DOOR[1], L - DOOR[0]]], y: DOOR_Y, glass: DOOR_GLASS, glassW: 0.44, glassCornerR: 0.09, noStep: true },
    diaphragm: null,
    drawTruck: (m, xc) => bogie25(m, xc),
    lettering: [],
    extras: (m, b, X) => cr25Extras(m, b, X, u, white, frame, number),
  };
}

function cr25Extras(m: MeshBuilder, b: SliceBody, X: (d: number) => number, u: Unit, white: boolean, frame: string, number: string): void {
  const ink = white ? "letterZ" : "letterY";
  for (const s of [1, -1]) {
    const sd = u.sides[s > 0 ? 0 : 1]!;
    // where the reader outside sees the left end of the side
    const from = (u0: number): number => (s > 0 ? L - u0 : u0);
    m.scope(s > 0 ? "right side" : "left side", () => {
      // the top light's bar across the frame of the windows that open
      m.scope("top lights", () => {
        sd.windows.forEach(([a, e], i) => { if (sd.barred(i)) sidePanel(m, b, X, s, frame, a + 0.04, e - 0.04, BAR - 0.022, BAR + 0.022, 0.016, 0.006); });
      });
      if (white) m.scope("blue panels", () => {
        const [p, q] = sd.gaps;
        const panel = (d0: number, d1: number, r0: boolean, r1: boolean) => patch(m, b, X, s, "zBlue", bandPanel(d0, d1, BAND[0], BAND[1], 0.09, r0, r1), 0.002);
        panel(DOOR[1] + 0.002, p[0], false, true);
        panel(p[1], q[0], true, true);
        panel(q[1], L - DOOR[1] - 0.002, true, false);
      });
      // the doors' two sunk handles, the car's number board at their top
      m.scope("door fittings", () => {
        for (const near of [true, false]) {
          const at = (d: number): number => (near ? d : L - d);
          const flat = (mat: string, d0: number, d1: number, y0: number, y1: number, k: number) => patch(m, b, X, s, mat, rect(Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), y0, y1), k);
          for (const y of [1.78, 1.12]) { flat("handleRim", 0.6, 0.66, y, y + 0.19, 0.0105); flat("rubber", 0.614, 0.646, y + 0.02, y + 0.17, 0.0125); }
          flat("board", 0.12, 0.26, 3.1, 3.26, 0.0105);
          flat("boardRed", 0.16, 0.22, 3.13, 3.23, 0.0125);
        }
      });
      // the number at both ends, the kind of car beside it toward the end, the speed over the right bogie
      m.scope("running number", () => {
        const [series, digits] = number.split(" ") as [string, string];
        const dir = -s;
        const write = (right: boolean) => {
          const at = (off: number): number => (right ? from(L - 3.6) : from(2.62)) + dir * off;
          sideLettering(m, b, X, s, series, at(0.13), 1.44, 0.16, ink);
          sideLettering(m, b, X, s, "25T", at(0.37), 1.44, 0.075, ink);
          sideLettering(m, b, X, s, digits, at(0.86), 1.44, 0.16, ink);
          sideLettering(m, b, X, s, u.kind, right ? at(1.42) : at(-0.3), 1.43, 0.05, ink);
          patch(m, b, X, s, ink, rect(Math.min(at(right ? 1.28 : -0.44), at(right ? 1.56 : -0.16)), Math.max(at(right ? 1.28 : -0.44), at(right ? 1.56 : -0.16)), 1.52, 1.58), 0.004);
        };
        write(false);
        write(true);
        sideLettering(m, b, X, s, "160KM", from(L - 3.75), white ? 1.09 : 1.0, 0.07, ink);
      });
      // the destination board on the low line, the skirt's lids
      m.scope("destination board", () => {
        patch(m, b, X, s, "board", rect(sd.board - 0.5, sd.board + 0.5, 1.79, 1.97), 0.005);
        patch(m, b, X, s, "boardRed", rect(sd.board - 0.06, sd.board + 0.06, 1.83, 1.94), 0.0075);
        for (const k of [-1, 1]) patch(m, b, X, s, "boardInk", rect(sd.board + k * 0.29 - 0.15, sd.board + k * 0.29 + 0.15, 1.87, 1.93), 0.0075);
        for (const k of [-1, 1]) patch(m, b, X, s, "boardInk", rect(sd.board + k * 0.29 - 0.13, sd.board + k * 0.29 + 0.13, 1.81, 1.835), 0.0075);
      });
      m.scope("skirt lids", () => {
        const seam = white ? "seamGrey" : "seamGreen";
        patch(m, b, X, s, seam, rect(7.2, 18.3, 0.925, 0.937), 0.002);
        for (const d of [7.2, 9.1, 10.9, 12.8, 14.7, 16.5, 18.3]) patch(m, b, X, s, seam, rect(d, d + 0.012, 0.5, 0.92), 0.002);
        for (const d of [8.1, 10.0, 13.7, 15.6, 17.4]) patch(m, b, X, s, white ? "handrail" : "letterY", rect(d, d + 0.09, 0.86, 0.885), 0.004);
      });
      if (u.innerBox && s < 0) innerBox(m, X, 5.62, s);
    });
    // the gutter along the eaves
    m.scope("gutter", () => sidePanel(m, b, X, s, "gutter", 0.1, L - 0.1, EAVES - 0.03, EAVES - 0.002, 0.018, 0.02));
  }
  for (const e of u.ac) m.scope(e > 0 ? "front air conditioning" : "rear air conditioning", () => airUnit(m, X, e));
  m.scope("roof", () => roofFittings(m, X, u.ac, u.seams, u.innerBox ? 3.05 : 3.72));
  m.scope("underframe", () => underframe(m, X, u.tanks));
  for (const e of [1, -1]) m.scope(e > 0 ? "front gangway" : "rear gangway", () => endWall(m, X, e, GAP - 0.06, ink));
}

/** The distant model: the shell as the kit draws it on the bogies' arch, the skirt under it, the units with their hoods. */
function cr25Lod(c0: CarDef, X: (d: number) => number, unit: string): ReturnType<NonNullable<WorldCoach["lod"]>> {
  const u = UNITS[unit]!;
  const body = carLodBody({ ...c0, spec: { ...c0.spec, B: ARCH, A: ARCH + 0.01, Y: ARCH + 0.02 } }, X);
  const parts: LodPart[] = u.ac.map((e) => ({
    draw: (m: MeshBuilder) => m.scope("body", () => {
      const at = (d: number) => X(e > 0 ? d : L - d);
      const sec: Pt[] = [[at(0.05), EAVES + 0.3], [at(2.6), EAVES + 0.5], [at(2.1), 4.52], [at(0.05), 4.52]];
      lodSideBox(m, "acGrey", sec, -1.1, 1.1);
    }),
  }));
  // the skirt between the bogies: its two sides, set in under the body so that no gap shows between them
  parts.push({ draw: (m: MeshBuilder) => m.scope("body", () => {
    for (const s of [1, -1]) lodPolygon(m, c0.skirt, [[X(6.65), SKIRT, s * (HALF - 0.06)], [X(L - 6.65), SKIRT, s * (HALF - 0.06)], [X(L - 6.15), ARCH + 0.12, s * (HALF - 0.06)], [X(6.15), ARCH + 0.12, s * (HALF - 0.06)]], [0, 0, s]);
  }) });
  return { body, bogieTop: ARCH, parts };
}

/** The white cars' greenish panes. */
const GREEN_GLASS: MaterialSpec = { color: "#5f7a84", metallic: 0.2, roughness: 0.15, glass: true };

const EXTRA: Record<string, MaterialSpec> = {
  frameW: c("#e9ebe6", 0.4), handrail: c("#b9bcbe", 0.35), acGrey: c("#aaa8a4", 0.5), acHood: c("#8f9396", 0.55), acFrame: c("#4b4e51", 0.7), acPlate: c("#d2d2cc", 0.5),
  wheelRim: c("#5c5751", 0.55), wheelDisc: c("#45413d", 0.7), roofPot: c("#55514c", 0.7), steelDark: c("#3d3f42", 0.7), rustBox: c("#6f655b", 0.8), boxGrey: c("#6a6864", 0.7), gangwayDark: c("#1b1c1e", 0.95), board: c("#e8e9e6", 0.5), boardRed: c("#b3262c"), boardInk: c("#2c3a5a"),
};

const WHITE_BANDS: ReadonlyArray<readonly [number, number, string]> = [[0, RED[0], "skirtG"], [RED[0], RED[1], "red"], [RED[1], 9, "white"]];
const WHITE_END: ReadonlyArray<readonly [number, number, string]> = [[0, RED[0], "skirtG"], [RED[0], RED[1], "red"], [RED[1], BAND[0], "white"], [BAND[0], BAND[1], "zBlue"], [BAND[1], 9, "white"]];

export const CR_25: WorldCoach = {
  length: L + 2 * GAP, gap: GAP, W: HALF, Y: ARCH + 0.02, S: EAVES, C: CROWN, B: ARCH, A: ARCH + 0.01, rows: [ROW], doorIn: DOOR[0], doorW: DOOR[1] - DOOR[0], door: DOOR_Y,
  bogieCentres: 18.0, wheelR: WHEEL, wheelbase: WHEELBASE, coupler: "knuckle", maxspeed: 160,
  types: {
    softSleeper: { title: "Soft sleeper", windows: 9, windowW: 1.3, number: "RW25T 554553", weight: 54.5 },
    hardSeat: { title: "Hard seat", windows: 12, windowW: 1.1, number: "YZ25T 350662", weight: 48 },
  },
  liveries: {
    // the Z expresses' white (2004): blue panels round the windows, a red line over the dark grey skirt, a light grey roof
    z25t: {
      title: "25T white, blue",
      palette: { ...EXTRA, white: c("#e6e9eb", 0.4), zBlue: c("#224a82"), red: c("#b22a3a"), roofG: c("#a9a9ab", 0.6), roofSeam: c("#8f8f92", 0.65), gutter: c("#97989b", 0.6), skirtG: c("#444b55", 0.7), seamGrey: c("#343a42", 0.8), acEnd: c("#c4ae84", 0.6), endBox: c("#d9dbdb", 0.5), endDoor: c("#d5d3c8", 0.55), zFrame: c("#1c3d6c", 0.45), zGlass: GREEN_GLASS, glass: GREEN_GLASS, letterZ: c("#25303a"), handleRim: c("#8d9194", 0.5) },
      bands: WHITE_BANDS, roof: "roofG", skirt: "skirtG", doorBands: WHITE_END, ends: { bands: WHITE_END, cap: "white" },
    },
    // the green with two yellow lines (the 25B's, on the 25T cars today), from door to door; the skirt green too
    green25b: {
      title: "25B green",
      palette: { ...EXTRA, green: c("#283d34", 0.5), yellow: c("#f0c91f"), roofG: c("#9aa3a8", 0.6), roofSeam: c("#7f888d", 0.65), gutter: c("#b9bfc0", 0.55), seamGreen: c("#172b24", 0.7), acEnd: c("#7f8486", 0.6), endBox: c("#22342c", 0.55), endDoor: c("#8f958f", 0.55), letterY: c("#ecc22a"), handleRim: c("#66736c", 0.5) },
      bands: [[0, LOW_LINE[0], "green"], [LOW_LINE[0], LOW_LINE[1], "yellow"], [LOW_LINE[1], HIGH_LINE[0], "green"], [HIGH_LINE[0], HIGH_LINE[1], "yellow"], [HIGH_LINE[1], 9, "green"]], roof: "roofG", skirt: "green",
      doorBands: [[0, 9, "green"]],
      ends: { bands: [[0, 9, "green"]], cap: "green" },
    },
  },
  details: {},
  layout: (c0, unit) => cr25Layout(c0, unit),
  lod: (_body, c0, X) => cr25Lod(c0, X, c0.windows[1]!.spans.length === YZ_LEFT.windows.length ? "hardSeat" : "softSleeper"),
};
