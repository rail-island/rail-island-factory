// The CD classes 840 and 841 "RegioSpider": the Stadler Regio-Shuttle RS1 single diesel railcars of Czech
// Railways (Stadler, 2011 - 2013; 16 class 840 for the Liberec region, 17 class 841 for the Vysocina region, and
// the second-hand 841.2 from the Hohenzollerische Landesbahn). The railcar itself is rs1Nose.ts (the cab end) and
// rs1Car.ts (the sides' fittings, the roof, the bogies) on the series kit; here are the Czech paints, numbers and
// signs and the distant model. Registered in czModern.ts. See docs/models/cd-841.md and assets/cd-841/SOURCES.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { strokeText } from "./strokeFont.ts";
import { CD_EMBLEM, triangulate } from "./cdLogo.ts";
import { bars } from "./cd844Nose.ts";
import { word } from "./cd844Car.ts";
import { BODY, drawRs1Nose, fan, JOIN, REACH, type Lay, type Rs1Front } from "./rs1Nose.ts";
import { DOOR, DOOR_C, DOOR_Y, END_BAND, END_Y, LEN, LENGTH, MID_BAND, MID_Y, onSide, PIVOTS, rect, ROOF_POINTS, rs1Bogie, rs1Fittings, UNDERSIDE, type OnSide } from "./rs1Car.ts";

type At = (d: number) => number;

// ---------------------------------------------------------------------------
// signs

/** The CD emblem's triangles, `h` tall, its lower left corner at (0, 0). */
const emblem = (h: number): Pt[] => CD_EMBLEM.flatMap((poly) => triangulate(poly).map((i): Pt => [poly[i]![0] * h, poly[i]![1] * h]));
/** "RegioSpider" with its foot at 0, `h` tall: "Regio" thin in light blue, "Spider" bold. */
function regioSpider(h: number): { regio: Pt[]; spider: Pt[]; width: number } {
  const a = word("Regio", h, h * 0.12), w = h * 0.17, S = word("S", h, w), r = word("ider", h, w);
  const x0 = a.width + h * 0.14, x1 = x0 + S.width + h * 0.13, x2 = x1 + h * 0.63;
  const P = bars([[[0.05, -0.3], [0.05, 0.64]], [[0.05, 0.5], [0.2, 0.62], [0.38, 0.55], [0.46, 0.32], [0.38, 0.09], [0.2, 0.02], [0.05, 0.14]]].map((l) => l.map((q): Pt => [q[0]! * h, q[1]! * h])), w);
  const move = (t: readonly Pt[], x: number): Pt[] => t.map((q): Pt => [q[0] + x, q[1]]);
  return { regio: a.tris, spider: [...move(S.tris, x0), ...move(P, x1), ...move(r.tris, x2)], width: x2 + r.width };
}

/** What a livery's car shows on its sides. */
interface Signs {
  number: string;
  /** Paint of the lettering, of the signs on the doors and beside them. */
  ink: string;
  doorInk: string;
  /** "Ceske drahy": [its left end as read behind the front seam on the +Z side, its foot, the emblem's height]. */
  company: readonly [number, number, number];
  /** It stands on the +Z side only. */
  companyOnce?: boolean;
  /** The red number plate: [d of its middle, its foot] a side, and the side (+1 both alike, 0 only the -Z side). */
  plate?: { at: Pt; both: boolean };
  /** The full number: its left end as read on the -Z side and its foot. */
  uic: Pt;
  regioSpider: boolean;
}

function signs(m: MeshBuilder, X: At, lay: OnSide, p: Signs): void {
  const e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) m.scope(s > 0 ? "right signs" : "left signs", () => {
    // the car's halves are alike turned about: what the +Z side shows at d the -Z side shows at LEN - d
    const D = (d: number): number => (s > 0 ? d : LEN - d);
    /** Triangles [u, v] read from the left, whose left end stands at d. */
    const read = (mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.006): void => lay(mat, tris.map((t): Pt => [d - s * e * t[0], y + t[1]]), s, proud);
    const text = (mat: string, t: string, d: number, y: number, h: number, proud = 0.006): void => read(mat, strokeText(t, 0, 0, h, h * 0.5, h * 0.16, false, h * 0.15).map((q): Pt => [q[0], q[1]]), d, y, proud);
    const [cd, cy, ch] = p.company;
    if (s > 0 || !p.companyOnce) m.scope("company", () => {
      read(p.ink, emblem(ch), D(cd), cy);
      read(p.ink, word("Cesk\u00e9 dr\u00e1hy", ch * 0.78, ch * 0.11).tris, D(cd) - s * e * ch * 1.75, cy + ch * 0.1);
    });
    if (p.plate && (p.plate.both || s < 0)) m.scope("number plate", () => {
      const d = p.plate!.both ? D(p.plate!.at[0]) : p.plate!.at[0], y = p.plate!.at[1];
      lay("plateRed", fan(rect(d - 0.44, d + 0.44, y, y + 0.2)), s, 0.005);
      text("signWhite", p.number, d + s * e * 0.385, y + 0.045, 0.11, 0.009);
    });
    // country, keeper, type code and number: a line of small groups, not to be read
    m.scope("full number", () => {
      const d = D(LEN - p.uic[0]);
      read(p.ink, [[0, 0.09], [0.13, 0.22], [0.28, 0.36], [0.4, 0.48], [0.52, 0.56], [0.61, 0.77], [0.81, 0.97], [1.03, 1.08]].flatMap((q) => fan(rect(q[0]!, q[1]!, 0.005, 0.075))), d, p.uic[1]);
    });
    if (p.regioSpider && s > 0) m.scope("name", () => {
      const w = regioSpider(0.27), d = 11.52;
      read("nameBlue", w.regio, d, 0.86);
      read(p.ink, w.spider, d, 0.86);
      // the spider's few legs ahead of it
      read("nameBlue", bars([[[-0.2, 0.0], [-0.1, 0.13], [-0.2, 0.3]], [[-0.32, 0.06], [-0.1, 0.13], [-0.32, 0.22]], [[-0.06, 0.02], [-0.1, 0.13], [-0.04, 0.27]]], 0.016), d, 0.86);
    });
    for (const k of [1, -1]) {
      const at = (d: number): number => (k > 0 ? d : LEN - d);
      m.scope(k > 0 ? "front door signs" : "rear door signs", () => {
        // under each leaf's glass a white-framed square: the wheelchair, the bicycle
        const frame = (d: number): void => { for (const q of [rect(d - 0.16, d + 0.16, 0.6, 0.612), rect(d - 0.16, d + 0.16, 0.948, 0.96), rect(d - 0.16, d - 0.148, 0.612, 0.948), rect(d + 0.148, d + 0.16, 0.612, 0.948)]) lay(p.doorInk, fan(q), s, 0.014); };
        const leaf = (DOOR[1] - DOOR[0]) / 4, a = at(DOOR_C - leaf), b = at(DOOR_C + leaf);
        frame(a);
        frame(b);
        read(p.doorInk, [...bars([[[0, 0.2], [0.02, 0.1], [0.1, 0.1], [0.13, 0.02]], [[0.02, 0.14], [0.09, 0.14]], [[-0.03, 0.12], [-0.05, 0.06], [-0.01, 0.01], [0.05, 0.01], [0.08, 0.05]]], 0.018), ...fan(rect(-0.018, 0.018, 0.21, 0.246))], a + s * e * 0.03, 0.65, 0.014);
        const wheel = (u: number): Pt[] => Array.from({ length: 9 }, (_, i): Pt => { const q = (i * Math.PI) / 4; return [u + 0.05 * Math.cos(q), 0.055 + 0.05 * Math.sin(q)]; });
        read(p.doorInk, bars([wheel(-0.075), wheel(0.075), [[-0.075, 0.055], [-0.04, 0.13], [0.045, 0.13], [0.0, 0.055], [-0.04, 0.13]], [[0.075, 0.055], [0.04, 0.16]]], 0.012), b, 0.67, 0.014);
        // the buttons on the meeting leaf, the lamp over them
        const ring = (d: number, y: number, r: number): Pt[] => fan(Array.from({ length: 8 }, (_, i): Pt => { const q = (i * Math.PI) / 4; return [d + r * Math.cos(q), y + r * Math.sin(q)]; }));
        const d = at(DOOR_C - 0.1);
        for (const y of [1.38, 1.59, 1.8]) { lay("signWhite", ring(d, y, 0.032), s, 0.014); lay("signWhite", fan(rect(d - 0.022, d + 0.022, y - 0.095, y - 0.055)), s, 0.014); }
        lay("handle", ring(at(DOOR_C - 0.1), 2.56, 0.035), s, 0.014);
        // the class and the signs beside the door toward the car's middle
        const c2 = at(6.02);
        text(p.doorInk, "2", c2 + s * e * 0.045, 2.2, 0.19);
        for (const [u, y] of [[-0.05, 1.98], [0.05, 1.98], [-0.05, 1.86], [0.05, 1.86]] as const) lay(p.doorInk, [...fan(rect(c2 + u - 0.038, c2 + u + 0.038, y, y + 0.008)), ...fan(rect(c2 + u - 0.038, c2 + u + 0.038, y + 0.078, y + 0.086)), ...fan(rect(c2 + u - 0.012, c2 + u + 0.012, y + 0.02, y + 0.066))], s, 0.006);
        // the emergency release in its red box by the end band
        lay("plateRed", fan(rect(at(3.42) - 0.075, at(3.42) + 0.075, 1.25, 1.42)), s, 0.007);
        lay("slot", fan(rect(at(3.42) - 0.025, at(3.42) + 0.025, 1.29, 1.35)), s, 0.01);
        lay("signWhite", fan(rect(at(3.42) - 0.04, at(3.42) + 0.04, 1.06, 1.17)), s, 0.006);
        lay("slot", fan(rect(at(3.42) - 0.022, at(3.42) + 0.022, 1.075, 1.155)), s, 0.009);
        lay("signGreen", fan(rect(at(0.48) - 0.02, at(0.48) + 0.02, 0.8, 0.88)), s, 0.006);
      });
      m.scope("data", () => {
        // the bogies' distance and the length over the buffers, between their arrows
        const d = at(2.1);
        for (const y of [0.86, 0.79]) for (const u of [-0.075, -0.025, 0.025, 0.075]) lay(p.ink, fan(rect(d + u - 0.017, d + u + 0.017, y, y + 0.045)), s, 0.006);
        for (const u of [-1, 1]) lay(p.ink, [...fan(rect(d + u * 0.2 - 0.03, d + u * 0.2 + 0.03, 0.877, 0.885)), ...fan(rect(d + u * 0.2 - 0.03, d + u * 0.2 + 0.03, 0.807, 0.815))], s, 0.006);
        lay(p.ink, fan(rect(at(2.85) - 0.045, at(2.85) + 0.045, 0.825, 0.838)), s, 0.006);
      });
    }
  });
}

/** The cab end's marks of every Czech unit: the emblem right of the wiper, the class beside the cab door. */
const marks = (ink: string, print: string, depot: number) => (lay: Lay, e: number): void => {
  lay(ink, "front", emblem(0.155).map((t): Pt => [-0.335 - t[0], 1.505 + t[1]]), 1, 0.006);
  for (const s of [1, -1]) {
    const read = (mat: string, t: string, d: number, y: number, h: number): void => lay(mat, "side", strokeText(t, 0, 0, h, h * 0.5, h * 0.17, false, h * 0.15).map((q): Pt => [d - s * e * q[0], y + q[1]]), s, 0.005);
    read(print, "2", 1.24 + s * e * 0.03, 1.0, 0.11);
    // the depot's name, too small to read
    lay(print, "side", fan(rect(1.0, 1.0 + depot, 0.9, 0.915)), s, 0.005);
    lay("signGreen", "side", fan(rect(1.4, 1.46, 0.8, 0.88)), s, 0.005);
    for (let i = 0; i < 4; i++) lay("line", "side", fan(rect(1.32, 1.5, 1.0 + i * 0.03, 1.004 + i * 0.03)), s, 0.004);
  }
};

// ---------------------------------------------------------------------------
// the liveries

const DARK_BLUE = "#1c3576";
/** The dark blue band's edges and the cant line, the white and light blue bands' too (five photographs: 1.185, 1.371 and 3.107 m). */
const LINE = [1.19, 1.371] as const;

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** Paints alike on every unit. */
const SHARED: Record<string, MaterialSpec> = {
  glass: pane("#27323a"), screen: pane("#5d707c"), cabGlass: pane("#2c363d"), display: pane("#5a6469"),
  frameBlack: c("#15181b", 0.4), pillarLine: c("#33383c", 0.6), seam: c("#22262b", 0.6), slot: c("#171a1d", 0.7), handle: c("#a9aeb1", 0.35),
  lampHead: { color: "#e6e5da", roughness: 0.2, lamp: { role: "head" } }, lampSmall: { color: "#dcdfde", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#d9b8ad", roughness: 0.25, lamp: { role: "tail" } }, lampStrip: c("#8d9498", 0.4),
  displayBox: c("#2b3035", 0.5), displayLit: c("#e0582c", 0.4), signWhite: c("#f4f4f2", 0.4), signGreen: c("#2f9a55", 0.5), plateRed: c("#c4202b", 0.4), label: c("#dedfdc", 0.5), stepYellow: c("#c79d1c", 0.6),
  rubber: c("#17181a", 0.85), recess: c("#1f2225", 0.8), bufferDark: c("#26292c", 0.7), bufferPlate: c("#36383a", 0.6), coupler: c("#2a2d30", 0.7), couplerSteel: c("#6d7276", 0.45), hose: c("#1c1e20", 0.8), cockRed: c("#c0232b", 0.5), cockYellow: c("#d99a1c", 0.5),
  exhaustPipe: c("#3a3c3e", 0.6), under: c("#25272a", 0.85), caseDark: c("#2f3235", 0.75), caseGrey: c("#46494b", 0.7),
  bogieFrame: c("#3a3936", 0.8), bogieLight: c("#4d4a45", 0.75), axleCover: c("#5b5751", 0.65), rubberSpring: c("#1b1c1e", 0.9), tread: c("#6a5c4d", 0.55), wheelPlate: c("#4c4540", 0.7),
};

interface Unit { livery: ShinkansenLivery; front: Rs1Front; signs: Signs; /** The doors' paint. */ bay: string; over?: Pt; /** No filler caps to be seen over the bogies. */ noCaps?: boolean; extra?: (lay: OnSide) => void }

/** CD's paint by Najbrt: white, a dark blue band, light blue to the cant line; the doors dark blue up over the roof. */
function najbrt(title: string, number: string, depot: number, own: Pick<Signs, "plate" | "regioSpider" | "companyOnce">): Unit {
  return {
    livery: {
      title, number,
      palette: {
        ...SHARED, blue: c("#2283d6", 0.35), dkBlue: c(DARK_BLUE, 0.35), white: c("#e9ebeb", 0.4), roofW: c("#eceeee", 0.45), fairing: c("#eceeee", 0.45), louvre: c("#1f6fb8", 0.5), flap: c("#d9dcdd", 0.5), line: c("#1b5f9f", 0.5),
        panelGrey: c("#474d52", 0.6), beamGrey: c("#555b60", 0.6), yellow: c("#e3a90c", 0.45), dirt: c("#bdbbb5", 0.7), lettering: c("#22356b", 0.4), nameBlue: c("#4fa3c4", 0.4),
      },
      bands: [[0, LINE[0], "white"], [LINE[0], LINE[1], "dkBlue"], [LINE[1], BODY.S, "blue"], [BODY.S, 9, "roofW"]],
      doors: [[0, 9, "dkBlue"]], overDoors: [[DOOR_Y[1], BODY.S - 0.002, "dkBlue"]], roof: "roofW", skirt: "white",
      lodSides: [[0, LINE[0], "white"], [LINE[0], LINE[1], "dkBlue"], [LINE[1], BODY.S, "blue"], [BODY.S, 9, "roofW"]],
    },
    front: {
      bands: [[0, LINE[0], "white"], [LINE[0], LINE[1], "dkBlue"], [LINE[1], BODY.S, "blue"], [BODY.S, 9, "roofW"]],
      panel: "panelGrey", lip: "yellow", recessFoot: 0.8, beam: "beamGrey", housing: "beamGrey", housingTop: "panelGrey", skirtField: "dirt",
      lampBar: null, headDisplay: false, number, ink: "signWhite", print: "signWhite", marks: marks("signWhite", "lettering", depot),
    },
    signs: { number, ink: "lettering", doorInk: "signWhite", company: [14.83, 0.8, 0.22], uic: [6.52, 0.54], ...own },
    bay: "dkBlue",
  };
}

/** The class 841.2 as it came from the Hohenzollerische Landesbahn: cream, the skirt and the door bays red, their edges slanting back as they fall. */
function hzl(title: string, number: string): Unit {
  const SKIRT = 0.89;
  // the red's slanting edges (841 201 and 841 216 alike): d at height y ahead of the door and behind it
  const ahead = (y: number): number => 2.17 + (3.45 - y) * 0.577, behind = (y: number): number => 6.0 + (3.45 - y) * 0.587;
  return {
    livery: {
      title, number,
      palette: {
        ...SHARED, red: c("#b8202f", 0.4), cream: c("#e9dfb9", 0.4), roofC: c("#e4dab4", 0.45), fairing: c("#e4dab4", 0.45), louvre: c("#cfc5a2", 0.5), flap: c("#a81c2a", 0.5), line: c("#a59d80", 0.5),
        housingBlack: c("#2a2b2c", 0.7), mesh: c("#33302e", 0.8), lettering: c("#2b2e3a", 0.4), logoBlue: c("#23356e", 0.4), nameBlue: c("#23356e", 0.4),
      },
      bands: [[0, SKIRT, "red"], [SKIRT, 9, "cream"]],
      doors: [[0, 9, "red"]], overDoors: [[DOOR_Y[1], BODY.S - 0.002, "red"]], roof: "roofC", skirt: "red",
    },
    front: {
      bands: [[0, SKIRT, "red"], [SKIRT, BODY.S, "cream"], [BODY.S, 9, "roofC"]],
      panel: "red", lip: "red", recessFoot: 0.85, beam: null, housing: "cream", housingTop: "housingBlack", skirtField: "mesh",
      lampBar: "cream", headDisplay: true, number, ink: "lettering", print: "lettering", marks: marks("logoBlue", "lettering", 0.26),
    },
    signs: { number, ink: "logoBlue", doorInk: "signWhite", company: [2.8, 1.13, 0.23], uic: [6.52, 0.6], regioSpider: false },
    bay: "red",
    over: [2.27, 6.1],
    noCaps: true,
    extra: (lay) => {
      for (const s of [1, -1]) for (const k of [1, -1]) {
        const at = (p: Pt): Pt => (k > 0 ? p : [LEN - p[0], p[1]]);
        const [y0, y1] = [SKIRT, BODY.S - 0.004];
        // around the bands' frames, which lie over this paint
        lay("red", fan([[ahead(y0), y0], [DOOR[0] - 0.002, y0], [DOOR[0] - 0.002, y1], [ahead(y1), y1]].map((p) => at(p as unknown as Pt))), s, 0.0025);
        lay("red", fan([[DOOR[1] + 0.002, y0], [behind(y0), y0], [behind(y1), y1], [DOOR[1] + 0.002, y1]].map((p) => at(p as unknown as Pt))), s, 0.0025);
      }
    },
  };
}

const UNITS: Record<string, Unit> = {
  cd841: najbrt("841 Najbrt", "841 015-1", 0.24, { plate: { at: [10.66, 0.86], both: false }, regioSpider: true, companyOnce: true }),
  cd840: najbrt("840 Najbrt", "840 010-3", 0.4, { plate: { at: [10.7, 0.5], both: true }, regioSpider: false }),
  hzl: hzl("841.2 ex HzL", "841 216-5"),
};

// ---------------------------------------------------------------------------
// the series

const FRONT = (u: Unit): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: DOOR[0] + JOIN, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[0.6, JOIN], [BODY.C, JOIN]], corner: [[0.6, 0.5], [BODY.C, 0.5]], rows: [0.6, BODY.C],
  panes: [], lodGlass: { hw: 1.0, y: [1.8, 3.107] },
  own: (m, e, xTip) => drawRs1Nose(m, (d) => e * (xTip - d), u.front),
  lodBands: u.livery.lodSides ?? u.livery.bands,
  lod: { profile: [[0.6, 0], [1.8, 0], [3.107, 0.55], [BODY.C, 1.3]], corner: [[0.6, 0.4], [3.107, 0.35], [BODY.C, 0.3]], cornerDepth: [[0.6, 1.0], [3.107, 0.8], [BODY.C, 0.25]], rows: [0.6, 1.8, 3.107, BODY.C] },
});

const leaves = (d: number): Array<[number, number, number]> => { const w = (DOOR[1] - DOOR[0]) / 2; return [[d - w, d, -1], [d, d + w, 1]]; };
const mirrorOf = (p: Pt): [number, number] => [LEN - p[1], LEN - p[0]];

function series(u: Unit): ShinkansenSeries {
  return {
    // 25.5 m over the buffers, 24.5 m body, 2.9 m wide, 3.72 m high at the crown (docs/models/cd-841.md)
    endLength: LENGTH, midLength: LENGTH, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: 1, B: 0.6, A: 0.68, tiltSection: { wa: 0.99, wl: 0.984, roof: ROOF_POINTS },
    railcarUnderside: UNDERSIDE, wholeSkirt: true,
    // straight between the foot's bends: no slices but there
    reshape: (b) => ({ ...b, stations: [0, ...UNDERSIDE.B.map((p) => p[0]).filter((d) => d > 1e-6 && d < b.length - 1e-6), b.length] }),
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FRONT(u),
    windows: [END_Y, MID_Y], windowW: 1.2, pitch: 1.6, windowFrameMat: "frameBlack",
    door: DOOR_Y, doorW: (DOOR[1] - DOOR[0]) / 2, doorGlassW: 0.33, noDoorStep: true,
    layout: {
      end: { doors: [...leaves(DOOR_C), ...leaves(LEN - DOOR_C)], windows: [], rows: [[[END_BAND[0], END_BAND[1]], mirrorOf(END_BAND)], [[MID_BAND[0], MID_BAND[1]]]] },
      middle: { doors: [], windows: [] },
    },
    // the number stands on the plates and the face, and small on the skirt
    endNumberAt: [LEN / 2 - 0.62, 0.66, 0.05],
    // B'B': 17.1 m between the bogies, 1.8 m wheelbase (the kit's own bogie needs 2.05 m: only its skirt and cabin read it)
    bogieCentres: PIVOTS, wheelR: 0.385, wheelbase: 2.05, drawBogie: rs1Bogie, traction: "diesel", exhaustInFittings: true, single: true,
    endCoupler: "buffers", bufferGap: REACH, ownCabCoupler: true, bufferBeam: false, noGangways: true,
    fittings: (m, b, X) => {
      rs1Fittings(m, b, X, u.bay, u.over, !u.noCaps);
      const lay = onSide(m, X);
      m.scope("signs", () => signs(m, X, lay, u.signs));
      if (u.extra) m.scope("side paint", () => u.extra!(lay));
    },
    // the cooler's fairing in the distant model
    lodRoof: { d: [JOIN + 2.6, JOIN + 6.4], hw: 1.0, y: [BODY.C - 0.1, 3.87], mat: "fairing" },
    liveries: { cd841: UNITS.cd841!.livery, cd840: UNITS.cd840!.livery, hzl: UNITS.hzl!.livery },
    // 48.5 t, 2 x 265 kW (Iveco Cursor 8), 120 km/h (en.wikipedia "CD Class 840 and 841")
    weight: { end: 48.5, middle: 48.5 }, power: 530, maxspeed: 120,
  };
}

const BY_LIVERY: Record<string, ShinkansenSeries> = { cd841: series(UNITS.cd841!), cd840: series(UNITS.cd840!), hzl: series(UNITS.hzl!) };
export const CD841: ShinkansenSeries = BY_LIVERY.cd841!;

const P = seriesParams(CD841);
const seriesOf = (v?: ParamValues): ShinkansenSeries => BY_LIVERY[String(v?.livery ?? "cd841")] ?? CD841;
export function cd841(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), P, v); }
export function cd841Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), P, v); }

export const CD841_DESIGN = seriesDesign("proc-vehicle-cd-841", "CD 840 / 841 Regio-Spider", CD841, P, cd841, cd841Lod, "cd-841", "uic");
