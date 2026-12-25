// JNR's 485 series limited express (1964) on the series kit's cars (shinkansen.ts): its KuHa 481 driving trailer in
// the bonnet form of the 0 and 100 numbers, as 481-26 (JNR colours, "Hibari") and 481-33 (JR Kyushu's Red Express).
// The nose is jnr485Nose.ts with its cab (jnr485Cab.ts) and markings (jnr485Marks.ts), the cars' fittings
// jnr485Car.ts; the paint and the layout are here. Matched to the photographs in assets/jnr-485/ (SOURCES.md).
// See docs/models/jp-emus.md, "The 485 series". No `node:` imports.
//
// d behind the body's front end: 4.0 m behind the tip on the end car, the coupling gap behind the joint on the others.

import type { MaterialSpec } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { bandFront, BODY, drawNose, JOIN } from "./jnr485Nose.ts";
import { KYUSHU_RED } from "./jnr485Marks.ts";
import { carFittings, type CarPlan, drawBogie, PANTOGRAPHS } from "./jnr485Car.ts";

const { W, Y, S, C, lean, A, B } = BODY;

/** The nose stands where the kit puts a cab face: the face is left open and draws the nose as its fitting; the distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.5, reach: 0.24, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodPaint: [{ lat: [-0.5, 0.5], y: [1.55, 2.0], mat: "board" }],
  fittings: (m, n) => drawNose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, 1.17, "red"], [1.17, 9, "shell"]],
  lod: {
    profile: [[0.55, 0.2], [1.17, 0.1], [2.35, 0.05], [2.7, 0.35], [2.95, 1.25], [3.17, 2.5], [C, JOIN]],
    corner: [[0.55, 0.9], [1.17, 0.95], [2.35, 1.0], [2.95, 1.1], [C, 0.5]], cornerDepth: [[0.55, 0.9], [2.35, 1.0], [2.95, 1.5], [3.17, 1.2], [C, 0.02]],
    rows: [0.55, 1.17, 2.35, 2.7, 2.95, 3.17, C], glass: false,
  },
};

/** Windows 1.8 m apart, 1.4 m wide, `n` of them from the first one's front edge. */
const row = (first: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [first + 1.8 * i, first + 1.8 * i + 1.4]);
const END_WINDOWS = row(1.54, 7), MOHA_485 = row(0.8, 9);
/** The MoHa 484's ninth window is a narrow one beside the door. */
const MOHA_484: readonly Pt[] = [...row(0.8, 8), [15.6, 16.1]];
const KUHA: SeriesLayout = { doors: [[0.25, 0.87, 1], [14.06, 14.68, 1]], windows: END_WINDOWS, rows: [END_WINDOWS, [[15.65, 16.12]]] };

/** KuHa 481: a short air conditioner behind the cab and two long ones; the boxes between its bogies. */
const END_UNITS: CarPlan["units"] = [[1.35, 3.1, 0.5, 3.83, 1], [5.05, 8.25, 0.5, 3.83, 2], [10.6, 13.65, 0.5, 3.83, 2]];
const END_BOXES: CarPlan["boxes"] = [[2.2, 3.05, 0.4, 1.28], [3.3, 4.0, 0.44, 1.26], [4.2, 5.1, 0.4, 0.9], [5.4, 7.4, 0.42, 1.28], [7.7, 8.6, 0.46, 1.24], [8.8, 9.9, 0.4, 0.9], [10.1, 11.3, 0.45, 1.27]];
const END = carFittings({
  units: END_UNITS,
  boxes: END_BOXES,
  cls: "KU", number: "481-26", numberD: 7.6, crewDoor: true,
});
const END_KYUSHU = carFittings({
  units: END_UNITS,
  boxes: END_BOXES,
  cls: "KU", number: "481-33", numberD: 7.6, crewDoor: true,
});
/** MoHa 484 with both pantographs, one long low air conditioner between them. */
const M484 = carFittings({
  units: [[6.5, 12.6, 0.62, 3.8, 5]],
  boxes: [[5.1, 5.9, 0.42, 1.22], [6.2, 7.5, 0.4, 0.9], [7.8, 9.2, 0.38, 1.28], [9.6, 10.9, 0.42, 1.27], [11.2, 12.3, 0.45, 1.25], [12.6, 13.4, 0.4, 1.28], [13.6, 14.4, 0.4, 0.9]],
  cls: "MO", number: "484-605", numberD: 9.6, folded: PANTOGRAPHS.folded, walkways: [[1.0, 5.6], [14.3, 19.2]],
});
/** MoHa 485: three long air conditioners, the resistors' and the compressor's boxes. */
const M485 = carFittings({
  units: [[0.55, 4.2, 0.5, 3.83, 2], [6.0, 9.65, 0.5, 3.83, 2], [11.5, 15.15, 0.5, 3.83, 2]],
  boxes: [[5.0, 7.4, 0.38, 1.28], [7.7, 8.4, 0.44, 1.2], [8.7, 11.1, 0.38, 1.28], [11.4, 12.7, 0.4, 0.9], [13.0, 14.4, 0.42, 1.27]],
  cls: "MO", number: "485-75", numberD: 9.4,
});

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });
/** What both liveries share, and what each paints its own. */
const palette = (o: { shell: string; red: string; beard: string; beardDark: string; whisker: string; apron: string; seam: string; mark: string; number: string; board: string; dark: string; wing: string; trim: string }): Record<string, MaterialSpec> => ({
  shell: c(o.shell, 0.32), cream: c(o.shell, 0.32), red: c(o.red, 0.35), beard: c(o.beard, 0.35), beardDark: c(o.beardDark, 0.45), whisker: c(o.whisker, 0.4), apron: c(o.apron, 0.38), cover: c(o.beard, 0.3), seam485: c(o.seam, 0.5),
  mark: c(o.mark, 0.4), markDim: c("#a9adb0", 0.4), number485: c(o.number, 0.5), board: c(o.board, 0.3), boardInk: c("#1d2350", 0.4), boardRed: c("#b3202c", 0.4), boardFrame: c("#8d9295", 0.35),
  emblemDark: { color: o.dark, metallic: 0.5, roughness: 0.35 }, emblemWing: { color: o.wing, metallic: 0.2, roughness: 0.3 },
  trimBar: c(o.trim, 0.35), cabGlass: pane("#5b7076"), glass: pane("#4a5a5e", 0.1), wiper: c("#1d1f21", 0.5), vent: c("#3a3230", 0.7),
  roofG: c("#7f8386", 0.65), acGrey: c("#a7abab", 0.55), paneFrame: c("#a3a5a3", 0.4), louvre485: c("#34383b", 0.7), podGrey: c("#b9bcba", 0.4), walk: c("#5d6163", 0.7), plough: c("#3b3d3f", 0.7),
  under: c("#2f3032", 0.85), box: c("#777063", 0.75), boxLid: c("#857d6e", 0.7), truck: c("#857b6b", 0.7), rail: c(o.shell, 0.4),
  chrome: { color: "#cfd2d3", metallic: 0.7, roughness: 0.2 }, lampHead: { color: "#fbf6e2", roughness: 0.12, lamp: { role: "head" } }, lampRed: { color: "#8a1418", roughness: 0.2, lamp: { role: "tail" } },
});

/** JNR's limited express colours, Cream No. 4 and Red No. 2: the red foot, the window band ending in a slant ahead of the crew's door, a red line under the grey roof. */
const JNR_LIVERY: ShinkansenLivery = {
  title: "JNR express",
  palette: palette({ shell: "#e6d5ae", red: "#a5222d", beard: "#a5222d", beardDark: "#5d1118", whisker: "#e6d5ae", apron: "#e6d5ae", seam: "#a89a78", mark: "#33302e", number: "#33302e", board: "#f3f1e8", dark: "#6d6558", wing: "#f6f6f2", trim: "#c3c6c5" }),
  bands: [[0, 1.17, "red"], [1.17, 1.96, "cream"], [1.96, 2.765, "red"], [2.765, 3.085, "cream"], [3.085, 9, "red"]], roof: "roofG", skirt: "red", number: "",
  front: [[0, 1.17, "red"], [1.17, 1.96, "cream"], [1.96, 2.765, "red"], [2.765, 9, "cream"]], frontD: 0.92, frontRoof: "shell",
  endSweeps: [{ mat: "cream", front: [[2.51, JOIN - 0.01], [2.765, JOIN - 0.01]], back: [[2.51, bandFront(2.51)], [2.765, bandFront(2.765)]] }],
};
/** JR Kyushu's Red Express: red all over but the roof, white lettering, the gilt emblem and the black board. */
const KYUSHU_LIVERY: ShinkansenLivery = {
  title: "JR Kyushu red",
  palette: palette({ shell: KYUSHU_RED, red: KYUSHU_RED, beard: KYUSHU_RED, beardDark: "#5d1118", whisker: KYUSHU_RED, apron: KYUSHU_RED, seam: "#85141f", mark: "#f2f1ec", number: "#5a1118", board: "#17191b", dark: "#8f7a45", wing: "#b9a567", trim: "#7f8384" }),
  bands: [[0, 9, "red"]], roof: "roofG", skirt: "red", number: "",
  front: [[0, 9, "red"]], frontD: 0.92, frontRoof: "shell",
};

export const S485: ShinkansenSeries = {
  endLength: 21.0, midLength: 20.5, W, Y, S, C, lean, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // the wide windows, and in a second row the narrow one beside the rear door
  windows: [[2.045, 2.69], [2.35, 2.66]], windowW: 1.4, pitch: 1.8, windowCornerR: 0.06, windowFrameMat: "paneFrame", noDoorStep: true, door: [1.16, 2.95, 2.05, 2.765], doorW: 0.62, doorGlassW: 0.34,
  layout: { end: KUHA, middle: { doors: [[17.15, 17.85, 1]], windows: MOHA_484, rows: [MOHA_484, [[18.75, 19.25]]] } },
  // the leading bogie under the cab, its axleboxes 2.85 and 4.75 m behind the lip in both three-quarter photographs, the
  // rear one 2.8 m from the coupling as on the intermediate cars; 14.15 m bogie centres
  endBogies: [3.8 - JOIN, 3.8 - JOIN + 14.15], midBogies: [2.925, 17.075],
  bogieCentres: 14.15, wheelR: 0.43, wheelbase: 2.1, drawBogie, pantograph: "diamond", pantographAt: PANTOGRAPHS.raised,
  // the distant model's raised cab (2 m long or more, so that it is never left out)
  lodRoof: { d: [2.6, 4.65], hw: 1.2, y: [S, 3.88], mat: "shell" },
  fittings: (m, b, X, car) => (car.end ? (m.materials()["shell"]?.color === KYUSHU_RED ? END_KYUSHU : END) : M484)(m, b, X, car),
  // the cars without a pantograph are the MoHa 485: nine windows
  middleCarAt: (n, k) => (k === (n <= 3 ? 1 : 2) || (n > 3 && k === n - 3) ? undefined : {
    layout: { end: KUHA, middle: { doors: [[17.1, 17.8, 1]], windows: MOHA_485, rows: [MOHA_485, [[18.75, 19.25]]] } }, fittings: (m, b, X, car) => M485(m, b, X, car),
  }),
  liveries: { jnr: JNR_LIVERY, kyushu: KYUSHU_LIVERY },
  weight: { end: 41, middle: 44 }, power: 480, maxspeed: 120,
};
