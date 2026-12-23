// The Bmo double-deck coach (built as Bap, later CD Bmto), one body in five liveries: the original
// CSD blue, CD's all blue and its blue and grey (vlakosimdb csd_bmo, cd_bmo#1..#3), and CD's current
// blue (the Najbrt scheme, `cdNajbrt`). See docs/models/bmo-double-deck.md.
//
// Measured with cameras fitted together to the photographs of 134, 141 and 109 (assets/bmo-double-deck/;
// windows, doors and paint edges, under 2 px), source metres from the coupling plane:
//   six windows a deck 1.25 m wide every 1.7 m from 8.53; the lower ones 1.11..1.95, their upper third
//     tilts in; the upper ones stand on the eave, 3.21..3.78, under one rain strip
//   doors 6.6..8.15, two leaves with lights 0.42 m wide; the box over them 5.94..8.78, its strip 5.8..8.9
//   the end sections: a window 2.2..3.44, or 23.35..24.6 and the toilet's 25.08..25.9; handrails 0.81 from the end
//   the body's foot at 1.05 over the bogies, an apron at 0.96 by the end, 0.55 round the doors, 0.68 between
//   the arch over the eave (half width of 1.5): 1.35 at 3.61, 1.12 at 3.97, 0.7 at 4.32, 0.55 at 4.43
// Read from outside, both sides look the same: the grille and one window on the left, two windows on the
// right (fourteen coaches on the photographs, from both sides of the line), so side -z is side +z turned.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { ngon, type Vec3 } from "./meshCore.ts";
import { Coach, sectionHalf, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { emblem } from "./cd163.ts";
import { wordmarkAt } from "./letters.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { CSD, endName, mirror, onSides } from "./csdCoaches.ts";
import { bmoBogie, bmoBuffers, bmoCoupling, bmoEndCover, bmoEndUnder, bmoGangway } from "./bmoGear.ts";

/** The running number of each livery; UIC numbers with their check digit. */
export const BMO_NUMBERS = {
  csd: { number: "50 54 26-18 134-1", source: "legible on photo-bmto-side-praha-2014.jpg (now Bmto292)" },
  cdBlue: { number: "50 54 26-18 118-4", source: "illustrative, in the series 50 54 26-18 101 to 150; no photograph of the all-blue livery shows a number" },
  cdBlueGrey: { number: "50 54 26-18 127-5", source: "illustrative, in the series 50 54 26-18 101 to 150; no photograph of the blue doors" },
  cdRedDoors: { number: "50 54 26-18 134-1", source: "legible on photo-bmto-side-praha-2014.jpg, a coach in this livery" },
  cdNajbrt: { number: "50 54 26-18 109-3", source: "legible on photo-bmto-cd-blue-branik.jpg (Praha-Branik), a coach in this livery" },
} as const;

export type BmoLivery = keyof typeof BMO_NUMBERS;

export const BMO_PARAMS: readonly ParamSpec[] = [
  {
    name: "livery",
    title: "Livery",
    default: "csd",
    values: [
      { value: "csd", title: "CSD" },
      { value: "cdBlue", title: "CD blue" },
      { value: "cdBlueGrey", title: "CD blue-grey" },
      { value: "cdRedDoors", title: "CD red doors" },
      { value: "cdNajbrt", title: "CD Najbrt blue" },
    ],
  },
];

interface LiveryPaint {
  palette: Record<string, MaterialSpec>;
  bands: Array<[number, number, string]>;
  end: string;
  door: string;
  /** The box over the doors. */
  canopy: string;
  /** The end sections' lower blue, up to PANEL_TOP and down a slope to the doors, and its paint. */
  endPanel?: string;
  /** The flap and the grille's rim on the end section's lower panel. */
  hatch: string;
  /** The writing along the foot. */
  print: string;
}

const flat = (color: string, roughness = 0.55): MaterialSpec => ({ color, roughness });

/** The parts no livery paints. */
const PARTS: Record<string, MaterialSpec> = {
  frame: { color: "#c3c5c2", metallic: 0.2, roughness: 0.4 },
  glass: { color: "#35414b", metallic: 0.2, roughness: 0.15, glass: true },
  frosted: { color: "#8d9a94", roughness: 0.4, glass: true },
  handle: { color: "#d8d9d6", metallic: 0.2, roughness: 0.4 },
  steel: { color: "#5d564e", metallic: 0.2, roughness: 0.6 },
  underframe: flat("#222426", 0.85),
  bufferPlate: flat("#33363a", 0.75),
  gangwayPlate: flat("#2b2e33", 0.75),
  hose: flat("#1b1c1d", 0.9),
  louvre: flat("#2a2b2b", 0.85),
  slat: flat("#5d5a54", 0.75),
  plate: flat("#77797a", 0.6),
  treadEdge: flat("#8a7a45", 0.8),
  // the running gear is painted grey-brown with brake dust, the wheels are dull but for the tread
  bogie: flat("#574e43", 0.8),
  bogieDark: flat("#403a33", 0.85),
  spring: flat("#6f6353", 0.7),
  wheel: flat("#453f39", 0.85),
  lampRed: { color: "#7a1c1f", roughness: 0.3, lamp: { role: "tail" } },
  reflector: flat("#c23028", 0.4),
};

/** The end sections' lower band reaches up to here, the dropped centre's to WELL_TOP. */
const PANEL_TOP = 1.75;
const WELL_TOP = 0.95;

const BLUE_GREY: Record<string, MaterialSpec> = {
  blue: flat("#3487cb", 0.5),
  grey: flat("#a3aaad"),
  roof: flat("#b9bcbb", 0.7),
  roofSeam: flat("#6f7372", 0.8),
  lettering: flat("#1c1e24", 0.6),
  emblem: flat("#1f2328", 0.5),
  logoBlue: flat("#1d3a63", 0.5),
  cdWhite: flat("#eef0f2", 0.5),
};
const BLUE_GREY_BANDS: Array<[number, number, string]> = [[0.5, WELL_TOP, "blue"], [WELL_TOP, 2.52, "grey"], [2.52, 3.2, "blue"], [3.2, 4.7, "roof"]];

const LIVERIES: Record<BmoLivery, LiveryPaint> = {
  // the original paint: dark blue under a grey roof; the yellow line and wings are vlakosimdb's
  csd: {
    palette: { blue: flat("#2a3f78", 0.5), roof: flat("#8f8f88", 0.7), roofSeam: flat("#5d5e5a", 0.8), yellow: flat("#c9c234", 0.5), lettering: flat("#d8c24a", 0.5) },
    bands: [[0.5, 3.1, "blue"], [3.1, 3.2, "yellow"], [3.2, 4.7, "roof"]],
    end: "blue",
    door: "blue",
    canopy: "blue",
    hatch: "blue",
    print: "lettering",
  },
  // photo-bmto-bogie-goerlitz-vi-1997.jpg: the later, lighter blue all over with white marks; grey doors
  cdBlue: {
    palette: { blue: flat("#4068ab", 0.5), roof: flat("#8d9193", 0.7), roofSeam: flat("#5f6365", 0.8), doorGrey: flat("#a9b0b0", 0.5), lettering: flat("#eceeee", 0.6), emblem: flat("#f4f6f8", 0.5) },
    bands: [[0.5, 3.2, "blue"], [3.2, 4.7, "roof"]],
    end: "blue",
    door: "doorGrey",
    canopy: "blue",
    hatch: "blue",
    print: "lettering",
  },
  // as the red-door paint; its emblem still white on the blue, as on photo-prejezd-s-vystraznikem.jpg
  cdBlueGrey: {
    palette: { ...BLUE_GREY, emblem: flat("#f4f6f8", 0.5) },
    bands: BLUE_GREY_BANDS,
    end: "blue",
    door: "blue",
    canopy: "blue",
    endPanel: "blue",
    hatch: "blue",
    print: "cdWhite",
  },
  cdRedDoors: {
    palette: { ...BLUE_GREY, red: flat("#d63c2c", 0.5) },
    bands: BLUE_GREY_BANDS,
    end: "blue",
    door: "red",
    canopy: "blue",
    endPanel: "blue",
    hatch: "blue",
    print: "cdWhite",
  },
  // white to the navy line at the end windows' sills, light blue to the white line on the eave, and
  // from there up the whole sloping side the navy roof
  cdNajbrt: {
    palette: {
      navy: flat("#26386f", 0.5),
      skyBlue: flat("#3f97dc", 0.5),
      cdWhite: flat("#e9eae6", 0.5),
      roofNavy: flat("#3c4d72", 0.7),
      roofSeam: flat("#232e49", 0.8),
      lettering: flat("#1f2738", 0.6),
      logoBlue: flat("#2f7fc6", 0.5),
      slat: flat("#a8987a", 0.75),
    },
    bands: [[0.5, 0.6, "navy"], [0.6, 2.1, "cdWhite"], [2.1, 2.24, "navy"], [2.24, 3.2, "skyBlue"], [3.2, 3.33, "cdWhite"], [3.33, 4.7, "roofNavy"]],
    end: "navy",
    door: "navy",
    canopy: "skyBlue",
    hatch: "cdWhite",
    print: "lettering",
  },
};

const L = 26.8;
const C = L / 2;
/** The end walls' distance from the coupling plane. */
const WALL = 0.2;
const EAVE = 3.2;

/** The end's arch over the eave: half width by height, the upper windows' flat wall leaning in, then curving over into a narrow crown. */
const ARCH: Pt[] = [[1.5, EAVE], [1.25, 3.8], [1.17, 3.92], [1.06, 4.04], [0.92, 4.17], [0.74, 4.3], [0.52, 4.43], [0.29, 4.55], [0.1, 4.6]];
/** The section: upright sides to the eave, then the arch. */
const BMO_SECTION: Pt[] = [[-1.5, 0.5], [1.5, 0.5], ...ARCH, ...[...ARCH].reverse().map(([z, y]): Pt => [-z, y])];

/** The body's foot along the low half, mirrored for the other: the apron by the end, the bogie's bay, the slope
 * to the doors' sill (with a point where a paint edge meets it, so a band ends on the slope), the well. */
const FOOT_HALF: Pt[] = [[WALL, 1.19], [0.64, 0.96], [0.76, 0.96], [1.27, 1.06], [5.78, 1.04], [5.83, 0.9525], [6.03, 0.6025], [6.06, 0.55], [8.63, 0.55], [8.64, 0.67]];
const FOOT: Pt[] = [...FOOT_HALF, ...[...FOOT_HALF].reverse().map(([x, y]): Pt => [L - x, y])];

/** The door leaves' outline at the low-x end. */
const DOOR: Box = { x0: 6.58, x1: 8.16, y0: 0.55, y1: 2.54 };
const LOWER: [number, number] = [1.11, 1.95];
const UPPER: [number, number] = [3.215, 3.78];
const END_WINDOW: [number, number] = [2.02, 2.86];
const WINDOWS_X = [0, 1, 2, 3, 4, 5].map((k) => 8.525 + 1.7 * k);
const WINDOW_W = 1.25;

const flip = (b: Box): Box => ({ x0: L - b.x1, x1: L - b.x0, y0: b.y0, y1: b.y1 });
/** A box given from the reader's left end on side s, in source x. */
const on = (s: number, b: Box): Box => (s > 0 ? b : flip(b));
const bx = (x0: number, x1: number, y0: number, y1: number): Box => ({ x0, x1, y0, y1 });

/** A thin patch of paint or trim lying on side s, `proud` off the skin: a face without walls. */
function mark(c: Coach, s: number, mat: string, b: Box, proud = 0.006): void {
  const at = (x: number, y: number): Vec3 => [c.X(x), y, s * (sectionHalf(BMO_SECTION, y) + proud)];
  const [p, q, r, t] = [at(b.x0, b.y0), at(b.x1, b.y0), at(b.x1, b.y1), at(b.x0, b.y1)];
  c.m.facets(mat, [p, q, r, p, r, t], [0, 0, s]);
}

function bodyVolume(paint: LiveryPaint): Volume {
  return { name: "body", section: BMO_SECTION, plan: [[WALL, 1.5], [L - WALL, 1.5]], bottom: FOOT, bands: paint.bands, endPaint: paint.end, trimCaps: true };
}

/** The Bmo in one of its liveries (vlakosimdb csd_bmo, cd_bmo#1..#3, and the Najbrt blue). */
export function bmoCoach(params?: ParamValues): MeshBuilder {
  const livery = resolveParams(BMO_PARAMS, params).livery as BmoLivery;
  const paint = LIVERIES[livery];
  const c = new Coach({ ...PARTS, ...paint.palette }, C);
  const m = c.m;
  const body = bodyVolume(paint);
  const doorBoxes = [DOOR, flip(DOOR)];
  // the leaves open through doorways, so an open one shows the interior (doors.ts)
  body.openings = [1, -1].flatMap((s) => doorBoxes.map((b) => c.doorOpening(s, b)));
  const number = BMO_NUMBERS[livery].number;
  m.scope("body", () => {
    c.volume(body);
    onSides(
      c,
      (s) => sideWindows(c, body, s),
      (s) => sideDoors(c, body, s, paint),
      ...(paint.endPanel ? [(s: number) => endPanels(c, s, paint.endPanel!)] : []),
      (s) => endFittings(c, body, s, paint),
      (s) => {
        if (livery === "csd") csdMarkings(c, body, s, number);
        else if (livery === "cdNajbrt") najbrtMarkings(c, body, s, number);
        else cdMarkings(c, s, number, livery);
        smallPrint(c, s, paint.print);
      },
    );
  });
  for (const e of [-1, 1])
    m.scope(endName(e), () => {
      const wall = e > 0 ? L - WALL : WALL;
      const head = e > 0 ? L : 0;
      const fb = (b: Box) => (e > 0 ? mirror(b) : b);
      m.scope("gangway", () => bmoGangway(c, e, wall, head - e * 0.02));
      m.scope("end door", () => {
        c.door(body, e, fb(bx(-0.6, 0.6, 1.2, 3.1)), paint.end, { end: true });
        for (const [k, z] of [-0.5, 0.2].entries()) m.scope(`window ${k + 1}`, () => c.window(body, e, fb(bx(z, z + 0.3, 2.1, 3.0)), { end: true, fw: 0.04, frame: "rubber" }));
      });
      m.scope("cover", () => bmoEndCover(c, e, wall, paint.end, (y) => sectionHalf(BMO_SECTION, y)));
      m.scope("lamps", () => {
        for (const [k, z] of [-1.07, 1.07].entries())
          m.scope(`lamp ${k + 1}`, () => {
            const x = c.X(wall);
            const [rim, lens] = [ngon(14, 0.13, 0, z, 1.9), ngon(14, 0.105, 0, z, 1.9)];
            m.sweep("rubber", "x", rim, x, rim, x + e * 0.02);
            m.sweep("lampRed", "x", lens, x + e * 0.02, lens, x + e * 0.032);
          });
      });
      m.scope("reflectors", () => { for (const z of [-1.2, 1.2]) block(m, "reflector", Math.min(c.X(wall), c.X(wall) + e * 0.015), Math.max(c.X(wall), c.X(wall) + e * 0.015), 1.27, 1.35, z - 0.05, z + 0.05); });
      m.scope("buffers", () => bmoBuffers(c, e, head, wall));
      m.scope("coupling", () => bmoCoupling(c, e, head, wall));
      m.scope("under the end", () => bmoEndUnder(c, e));
    });
  m.scope("roof equipment", () => roof(c, body));
  m.scope("underframe", () => {
    // the dark underside over the bogies and up the slopes beside the doors
    for (const low of [true, false])
      for (let i = 0; i < 7; i++) {
        const [[xa, ya], [xb, yb]] = [FOOT_HALF[i]!, FOOT_HALF[i + 1]!];
        const d = Math.hypot(xb - xa, yb - ya);
        const [nx, ny] = [(yb - ya) / d, -(xb - xa) / d];
        const at = (x: number, y: number, k: number): Pt => [low ? x + nx * k : L - x - nx * k, y + ny * k];
        c.sideSweep("underframe", [at(xa, ya, 0.008), at(xb, yb, 0.008), at(xb, yb, -0.02), at(xa, ya, -0.02)], -1.492, 1.492);
      }
    c.sideSweep("underframe", [[6.2, 0.2], [L - 6.2, 0.2], [L - 6.0, 0.535], [6.0, 0.535]], -1.34, 1.34);
    c.sideSweep("underframe", [[8.8, 0.53], [L - 8.8, 0.53], [L - 8.8, 0.655], [8.8, 0.655]], -1.34, 1.34);
  });
  m.scope("running gear", () => {
    m.scope("bogie 1", () => bmoBogie(c, 3.5));
    m.scope("bogie 2", () => bmoBogie(c, L - 3.5));
  });
  return m;
}

/**
 * A window as photographed: the pane in a black rubber with round corners, and the bright frame of the
 * part that opens, from its head down to `rail` (the lower deck's upper third tilts in).
 */
function pane(c: Coach, v: Volume, s: number, b: Box, rail?: number, glass = "glass"): void {
  c.window(v, s, b, { frame: "rubber", glass, fw: 0.045, round: 0.13, thin: true });
  if (rail === undefined) return;
  const [x0, x1, y1] = [b.x0 + 0.05, b.x1 - 0.05, b.y1 - 0.045];
  c.m.scope("drop light", () => {
    mark(c, s, "frame", bx(x0 + 0.01, x1 - 0.01, rail - 0.05, rail), 0.013);
    mark(c, s, "frame", bx(x0 + 0.05, x1 - 0.05, y1 - 0.045, y1 - 0.01), 0.013);
    for (const x of [x0 + 0.004, x1 - 0.034]) mark(c, s, "frame", bx(x, x + 0.03, rail, y1 - 0.045), 0.013);
  });
}

function sideWindows(c: Coach, v: Volume, s: number): void {
  const m = c.m;
  // the names run from the low-x end on both sides
  WINDOWS_X.forEach((x, k) => m.scope(`window ${k + 1}`, () => {
    c.window(v, s, bx(x, x + WINDOW_W, ...UPPER), { frame: "rubber", fw: 0.03, round: 0.09, thin: true });
    m.scope("foot", () => mark(c, s, "frame", bx(x + 0.06, x + WINDOW_W - 0.06, UPPER[0] + 0.012, UPPER[0] + 0.045), 0.013));
  }));
  WINDOWS_X.forEach((x, k) => m.scope(`window ${k + 7}`, () => pane(c, v, s, bx(x, x + WINDOW_W, ...LOWER), 1.65)));
  const one = on(s, bx(2.2, 3.44, ...END_WINDOW));
  const two = on(s, bx(23.35, 24.6, ...END_WINDOW));
  for (const [k, b] of (s > 0 ? [one, two] : [two, one]).entries()) m.scope(`window ${k + 13}`, () => pane(c, v, s, b, 2.56));
  m.scope("window 15", () => pane(c, v, s, on(s, bx(25.08, 25.9, ...END_WINDOW)), 2.56, "frosted"));
  m.scope("rain strip", () => c.sidePanel(v, "rubber", s, bx(8.2, L - 8.2, 3.83, 3.855), 0.04, 0.05));
}

function sideDoors(c: Coach, v: Volume, s: number, paint: LiveryPaint): void {
  const m = c.m;
  for (const [i, low] of [true, false].entries())
    m.scope(`door ${i + 1}`, () => {
      const at = (b: Box): Box => (low ? b : flip(b));
      const mid = low ? 7.37 : L - 7.37;
      const inner = low ? 1 : -1;
      c.door(v, s, at(DOOR), paint.door, {
        opens: { kind: "plug", leaves: 2 },
        leafWork: (clip) => {
          [bx(6.78, 7.24, 1.52, 2.46), bx(7.5, 7.96, 1.52, 2.46)].map(at).sort((a, b) => a.x0 - b.x0).forEach((g, k) => {
            const b = clip(g);
            if (b) m.scope(`window ${k + 1}`, () => c.window(v, s, b, { frame: "rubber", fw: 0.03, round: 0.09, thin: true }));
          });
          for (const d of [-0.075, 0.075]) {
            const plate = clip(bx(mid + d - 0.03, mid + d + 0.03, 1.78, 1.94));
            const grip = clip(bx(mid + d - 0.022, mid + d + 0.022, 1.42, 1.68));
            m.scope("handles", () => {
              if (plate) c.sidePanel(v, "plate", s, plate, 0.016, 0.01);
              if (grip) c.sidePanel(v, "handle", s, grip, 0.045, 0.04);
            });
          }
          // the class and the pictograms on the leaf toward the car's middle
          const at0 = mid + inner * 0.41;
          const box = clip(bx(at0 - 0.1, at0 + 0.1, 0.88, 1.45));
          if (box && paint.door === "red") m.scope("class marks", () => {
            c.numeral(v, s, "2", at0, 1.17, 0.24, 0.0145, "cdWhite");
            for (const y of [0.92, 1.12]) mark(c, s, "cdWhite", bx(at0 - 0.1, at0 + 0.1, y, y + 0.012), 0.014);
            for (const x of [-0.05, 0.02]) mark(c, s, "cdWhite", bx(at0 + x, at0 + x + 0.04, 0.96, 1.08), 0.014);
          });
        },
      });
      // the box of the door gear over the leaves, under its own rain strip
      m.scope("canopy", () => {
        c.sidePanel(v, paint.canopy, s, at(bx(5.94, 8.78, 2.555, 2.75)), 0.045, 0.055);
        c.sidePanel(v, paint.canopy === "skyBlue" ? "navy" : "rubber", s, at(bx(5.8, 8.9, 2.78, 2.815)), 0.048, 0.06);
      });
      m.scope("sill", () => {
        const b = at(bx(6.07, 8.62, 0.505, 0.545));
        block(m, "plate", c.X(b.x0), c.X(b.x1), b.y0, b.y1, ...side(s, 1.3, 1.53));
      });
    });
}

/** The grille, flaps and rails of the end sections, placed from the reader's left end. */
function endFittings(c: Coach, v: Volume, s: number, paint: LiveryPaint): void {
  const m = c.m;
  const panel = (mat: string, b: Box, proud: number, depth = 0.01) => c.sidePanel(v, mat, s, on(s, b), proud, depth);
  const patch = (mat: string, b: Box, proud: number) => mark(c, s, mat, on(s, b), proud);
  m.scope("grille", () => {
    panel("seam", bx(0.88, 1.76, 1.225, 1.755), 0.008);
    panel(paint.hatch, bx(0.89, 1.75, 1.235, 1.745), 0.014);
    panel("louvre", bx(0.93, 1.71, 1.27, 1.71), 0.018);
    for (let k = 0; k < 12; k++) patch("slat", bx(0.94, 1.7, 1.28 + k * 0.036, 1.297 + k * 0.036), 0.022);
    for (let k = 1; k < 4; k++) patch("slat", bx(0.922 + k * 0.195, 0.932 + k * 0.195, 1.27, 1.71), 0.025);
  });
  const flap = (b: Box, mat: string) => {
    m.scope("outline", () => panel("seam", b, 0.007));
    patch(mat, bx(b.x0 + 0.012, b.x1 - 0.012, b.y0 + 0.012, b.y1 - 0.012), 0.01);
    for (const x of [b.x0 + 0.1, b.x1 - 0.12]) patch("seam", bx(x, x + 0.025, b.y1 - 0.07, b.y1 - 0.045), 0.013);
    panel("handle", bx((b.x0 + b.x1) / 2 - 0.018, (b.x0 + b.x1) / 2 + 0.018, b.y1 - 0.04, b.y1 + 0.03), 0.03, 0.025);
  };
  // over the grille in the band's own paint, and the larger one under the toilet's neighbour window
  m.scope("grille flap", () => flap(bx(0.92, 1.71, 1.78, 2.0), paint.endPanel ? "grey" : paint.hatch));
  m.scope("hatch", () => flap(bx(23.35, 24.24, 1.21, 1.73), paint.hatch));
  m.scope("label box", () => {
    panel("rubber", bx(21.79, 22.43, 1.53, 1.85), 0.03, 0.035);
    panel("plate", bx(21.805, 22.415, 1.55, 1.83), 0.036, 0.008);
    for (const x of [21.8, 22.38]) panel("steel", bx(x, x + 0.04, 1.83, 1.9), 0.04, 0.05);
  });
  // a bright tube on two feet
  const rail = (x: number) => {
    m.prism("handle", ngon(6, 0.016, 0, c.X(x), s * 1.53), 1.28, 1.97);
    for (const y of [1.29, 1.91]) block(m, "plate", c.X(x) - 0.022, c.X(x) + 0.022, y, y + 0.05, ...side(s, 1.49, 1.535));
  };
  m.scope("handrails", () => { for (const x of [0.81, L - 0.81]) rail(x); });
}

/**
 * The lower band of the end sections, higher than the dropped centre's: level to 0.4 m before the
 * door, then down a slope that meets the centre's band beside the leaf.
 */
function endPanels(c: Coach, s: number, mat: string): void {
  const z = (d: number) => s * (1.5 + d);
  c.m.scope("end panels", () => {
    for (const low of [true, false]) {
      const sx = (x: number) => c.X(low ? x : L - x);
      // the foot's outline in convex pieces; no two share an edge's plane with another layer
      const pieces: Array<[Pt[], number]> = [
        [[[0.203, 1.186], [0.64, 0.958], [0.76, 0.958], [1.27, 1.058], [1.27, PANEL_TOP], [0.205, PANEL_TOP]], 0.004],
        [[[1.27, 1.058], [5.775, 1.038], [5.775, PANEL_TOP], [1.27, PANEL_TOP]], 0.004],
        [[[5.775, 1.038], [5.828, WELL_TOP - 0.003], [6.56, WELL_TOP - 0.003], [6.2, PANEL_TOP], [5.775, PANEL_TOP]], 0.004],
      ];
      for (const [outline, d] of pieces) {
        const face = outline.map(([x, y]): Vec3 => [sx(x), y, z(d)]);
        const tris: Vec3[] = [];
        for (let i = 1; i + 1 < face.length; i++) tris.push(face[0]!, face[i]!, face[i + 1]!);
        c.m.facets(mat, tris, [0, 0, s]);
      }
    }
  });
}

/** The removable panels in the crown over both ends, latched along their foot, and the skin's hairline joints. */
function roof(c: Coach, v: Volume): void {
  const m = c.m;
  const seam = 4.03;
  const z0 = sectionHalf(BMO_SECTION, seam);
  const arc: Pt[] = [[z0, seam], ...BMO_SECTION.filter(([, y]) => y > seam), [-z0, seam]];
  const ring = (g: number) => [...arc.map(([z, y]): Pt => [z * (1 + g * 0.6), y + g]), ...[...arc].reverse().map(([z, y]): Pt => [z * 0.97, y - 0.03])];
  m.scope("roof panels", () => {
    for (const low of [true, false]) {
      const X = (x: number) => c.X(low ? x : L - x);
      m.scope("seams", () => { for (const x of [1.72, 4.55]) archStrip(m, "seam", X(x) - 0.018, X(x) + 0.018, ring(0.012)); });
      for (const s of [-1, 1]) {
        const b = bx(Math.min(X(1.72), X(4.55)) + C, Math.max(X(1.72), X(4.55)) + C, seam, seam + 0.045);
        m.scope("latch strip", () => c.sidePanel(v, "seam", s, b, 0.012, 0.03));
        m.scope("latches", () => { for (let k = 0; k < 8; k++) c.sidePanel(v, "roofSeam", s, bx(b.x0 + 0.2 + k * 0.325, b.x0 + 0.25 + k * 0.325, seam + 0.012, seam + 0.09), 0.028, 0.03); });
      }
    }
  });
  m.scope("joints", () => {
    for (const s of [-1, 1]) {
      for (const [a, b] of [[WALL + 0.02, 1.7], [4.5, L - 4.5], [L - 1.7, L - WALL - 0.02]] as const) mark(c, s, "roofSeam", bx(a, b, seam - 0.006, seam + 0.006), 0.004);
      for (const x of [5.85, L - 5.85]) c.sidePanel(v, "roofSeam", s, bx(x - 0.006, x + 0.006, EAVE + 0.15, seam - 0.01), 0.004, 0.006);
    }
  });
}

/** A strip over the crown between model x `a` and `b`, its ring's outer arc then the inner one back: swept in convex quads. */
function archStrip(m: MeshBuilder, mat: string, a: number, b: number, ring: Pt[]): void {
  const n = ring.length / 2;
  for (let i = 0; i + 1 < n; i++) {
    const q: Pt[] = [ring[i]!, ring[i + 1]!, ring[2 * n - 2 - i]!, ring[2 * n - 1 - i]!];
    m.sweep(mat, "x", q, a, q, b);
  }
}

/** One line of lettering on side s, its left edge (as the reader sees it) at x metres from the reader's left end. */
function print(c: Coach, s: number, mat: string, text: string, x: number, y: number, h: number, wide = 0.5, proud = 0.008): void {
  const [w, gap] = [h * wide, h * 0.17];
  const u = c.X(s > 0 ? x : L - x);
  c.m.facets(mat, strokeText(text, u, y, h, w, gap, s < 0, h * 0.15).map(([a, b]): Vec3 => [a, b, s * (1.5 + proud)]), [0, 0, s]);
}

/** The same, centred between the ends. */
const centred = (c: Coach, s: number, mat: string, text: string, y: number, h: number): void =>
  print(c, s, mat, text, C - (h * (0.67 * [...text].length - 0.17)) / 2, y, h);

/** The width of the CD emblem at height 1. */
const EMBLEM_W = ((p) => Math.max(...p) - Math.min(...p))(emblem(0, 0, 1, false).map((q) => q[0]));

function cdEmblem(c: Coach, s: number, mat: string, x: number, y: number, h: number): void {
  c.m.scope("emblem", () => c.m.facets(mat, emblem(c.X(s > 0 ? x : L - x), y, h, s < 0).map(([a, b]): Vec3 => [a, b, s * 1.508]), [0, 0, s]));
}

/** The round S of the Prague Esko trains: a white disc, the coloured one in it and the letter. */
function eskoMark(c: Coach, s: number, x: number, y: number, r: number): void {
  const m = c.m;
  const u = c.X(s > 0 ? x : L - x);
  const disc = (mat: string, q: number, proud: number) => {
    const ring = ngon(16, q, 0, u, y);
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < ring.length; i++) for (const p of [ring[0]!, ring[i]!, ring[i + 1]!]) tris.push([p[0], p[1], s * (1.5 + proud)]);
    m.facets(mat, tris, [0, 0, s]);
  };
  m.scope("line mark", () => {
    disc("cdWhite", r, 0.006);
    disc("logoBlue", r * 0.86, 0.009);
    const h = r * 1.25;
    m.facets("cdWhite", strokeText("S", u - s * h * 0.3, y - h / 2, h, h * 0.6, 0, s < 0, h * 0.2).map(([a, b]): Vec3 => [a, b, s * 1.512]), [0, 0, s]);
  });
}

/** The CSD livery's yellow emblem wings and "CSD" (C with a caron) over the number. */
function csdMarkings(c: Coach, v: Volume, s: number, number: string): void {
  // the wings either side of the lettering: native rows 21, 23 and 25, between the decks
  c.m.scope("emblem wings", () => {
    for (const [x0, x1, y] of [[9.8, 12.5, 2.8], [10.4, 12.4, 2.6], [11.1, 12.5, 2.4], [14.3, 17.1, 2.8], [14.5, 16.5, 2.6], [14.5, 15.9, 2.4]] as const) c.sidePanel(v, "yellow", s, bx(x0, x1, y, y + 0.1), 0.006, 0.004);
  });
  c.m.scope("running number", () => c.inscription(v, s, C, [{ text: CSD, y: 2.47, h: 0.33 }, { text: number, y: 2.24, h: 0.1 }], 0.008));
}

/** CD's older liveries: the emblem on the reader's left end section, the number between the decks with the class under it. */
function cdMarkings(c: Coach, s: number, number: string, livery: BmoLivery): void {
  // on the grey of the red-door coach, white on the blue of the older paints
  cdEmblem(c, s, "emblem", 4.31, livery === "cdRedDoors" ? 1.82 : 1.32, 0.38);
  c.m.scope("running number", () => {
    centred(c, s, "lettering", number, 2.28, 0.11);
    mark(c, s, "lettering", bx(C - 0.28, C + 0.28, 2.235, 2.247), 0.008);
    centred(c, s, "lettering", "Bmto", 2.09, 0.1);
  });
  if (livery === "cdRedDoors") eskoMark(c, s, 10.0, 2.25, 0.19);
}

/**
 * CD's current blue: the navy emblem and "Ceske drahy" on the white under the end window, the running
 * number at the well's foot, the class and the bicycle in the light blue beside the doors' boxes.
 */
function najbrtMarkings(c: Coach, v: Volume, s: number, number: string): void {
  const h = 0.36;
  const x = 2.57;
  cdEmblem(c, s, "navy", x, 1.41, h);
  c.m.scope("wordmark", () => {
    for (const r of wordmarkAt([["\u010Cesk\u00E9 dr\u00E1hy", "navy"]], c.X(s > 0 ? x : L - x) + s * (EMBLEM_W * h + 0.14), 1.41 + 0.2 * h, h * 0.52, s < 0))
      c.m.facets(r.mat, r.tris.map(([u, y]): Vec3 => [u, y, s * 1.508]), [0, 0, s]);
  });
  c.m.scope("running number", () => print(c, s, "lettering", `CZ-CD ${number} Bmto`, 8.95, 0.73, 0.09));
  c.m.scope("class marks", () => {
    for (const at of [9.12, 17.65]) c.numeral(v, s, "2", s > 0 ? at : L - at, 2.76, 0.19, 0.006, "cdWhite");
  });
  c.m.scope("pictograms", () => {
    for (const [x0, x1, y0, y1] of [[8.99, 9.25, 2.72, 2.99], [17.52, 17.78, 2.72, 2.99], [16.5, 16.94, 2.44, 2.98]] as const) outline(c, s, bx(x0, x1, y0, y1));
    for (const x0 of [8.99, 17.52]) for (const dx of [0, 0.14]) for (const dy of [0, 0.14]) mark(c, s, "cdWhite", on(s, bx(x0 + dx, x0 + dx + 0.12, 2.42 + dy, 2.54 + dy)));
    // the bicycle: two wheels and the frame between them
    for (const dx of [0.12, 0.32]) outline(c, s, bx(16.5 + dx - 0.07, 16.5 + dx + 0.07, 2.56, 2.7));
    mark(c, s, "cdWhite", on(s, bx(16.63, 16.81, 2.74, 2.76)));
  });
  eskoMark(c, s, C, 2.68, 0.19);
}

/** A thin frame on side s round a box given from the reader's left end. */
function outline(c: Coach, s: number, b: Box, mat = "cdWhite", t = 0.014): void {
  for (const q of [bx(b.x0, b.x1, b.y0, b.y0 + t), bx(b.x0, b.x1, b.y1 - t, b.y1), bx(b.x0, b.x0 + t, b.y0 + t, b.y1 - t), bx(b.x1 - t, b.x1, b.y0 + t, b.y1 - t)]) mark(c, s, mat, on(s, q));
}

/** The writing along the foot: the shunting warning by both ends, the gauge boxes and the inspection notes in the well. */
function smallPrint(c: Coach, s: number, ink: string): void {
  c.m.scope("small print", () => {
    for (const x of [0.42, 25.44]) print(c, s, ink, "NEODRAZET - NESPOUSTET", x, 1.105, 0.058, 0.47);
    print(c, s, ink, "R 150 M", 24.42, 1.09, 0.06, 0.55);
    outline(c, s, bx(24.39, 24.72, 1.072, 1.168), ink, 0.008);
    for (const [x, w] of [[13.0, 0.3], [13.5, 0.5], [14.3, 0.25], [15.0, 0.4], [15.7, 0.55]] as const)
      for (const y of [0.76, 0.8]) mark(c, s, ink, on(s, bx(x, x + w, y, y + 0.012)));
  });
}

/** The same coach from afar (docs/models/lod.md): a straight foot, two facets to each side of the arch, no loose fittings. */
export function bmoCoachFar(params?: ParamValues): MeshBuilder {
  const paint = LIVERIES[resolveParams(BMO_PARAMS, params).livery as BmoLivery];
  const c = new Coach({ ...PARTS, ...paint.palette }, C);
  const arch: Pt[] = [[1.5, EAVE], [1.14, 3.84], [0.38, 4.5]];
  const body: Volume = {
    name: "body",
    section: [[-1.5, 0.3], [1.5, 0.3], ...arch, [0, 4.6], ...[...arch].reverse().map(([z, y]): Pt => [-z, y])],
    plan: [[WALL, 1.5], [L - WALL, 1.5]],
    bottom: [[WALL, 1.0], [5.8, 1.0], [6.0, 0.3], [L - 6.0, 0.3], [L - 5.8, 1.0], [L - WALL, 1.0]],
    bands: [[0.3, 0.5, "underframe"], ...paint.bands],
    endPaint: paint.end,
  };
  c.volume(body);
  for (const s of [1, -1]) {
    c.window(body, s, bx(WINDOWS_X[0]!, WINDOWS_X[5]! + WINDOW_W, UPPER[0], UPPER[1]));
    c.window(body, s, bx(WINDOWS_X[0]!, WINDOWS_X[5]! + WINDOW_W, LOWER[0], LOWER[1]));
    for (const b of [DOOR, flip(DOOR)]) c.door(body, s, b, paint.door);
  }
  for (const x of [3.5, L - 3.5]) c.bogie(x, 2.5, 0.46, 1.0);
  return c.m;
}
