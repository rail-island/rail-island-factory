// The CD Cargo 744.1 (proc-vehicle-cd-cargo-744): CZ LOKO's EffiShunter 1000, a Bo'Bo'
// diesel-electric hood locomotive for heavy shunting and light line work, built at Ceska
// Trebova from 2016 (the prototype 744 101; CD Cargo's series from 2019). One body: a frame
// with walkways, the long hood (the CAT C32 engine, the Siemens alternator, cooling and the
// air block) behind the cab, the short hood (the electrical cabinet and the dynamic brake)
// ahead of it, the cab standing high over both hoods with its windows leaning out under an
// overhanging roof. On czElectricKit's lofted shell and smallDieselKit's parts, like the
// CKD hood locomotives (cd742.ts). Measured on (assets/cd-cargo-744/SOURCES.md;
// docs/models/cd-cargo-744.md):
//
// - the published figures (CZ LOKO's product sheet, cs.wikipedia "Lokomotiva 744.1"):
//   16.40 m over the buffers, 15.10 m over the frame, 3.06 m wide, 4.28 m over the cab's
//   roof unit, bogie centres 8.50 m, 2.40 m wheelbase, 1,100 mm wheels, 80 t, 895 kW, 100 km/h;
// - CZ LOKO's type drawing (the product sheet's side and end views, about 111 px/m side and
//   192 px/m end at the sheet's 400 dpi rendering): the hood tops at 3.25 m, 1.84 m wide
//   (0.72 m each side of the middle at the top after a 0.17 m chamfer), their ends raked back
//   0.19 m from the deck (1.61 m) to 2.96 m and rounded over to the top; the hood ends 0.715 m
//   inside the buffers; the cab 2.12 m long at its waist (3.0 m), 2.90 m wide, its ends
//   leaning out 0.14 m and its sides in to 2.2 m at the eave (3.81 m), the roof 2.98 m long
//   and its air-conditioning unit to 4.27 m; three side windows a side, the windscreens
//   3.03 - 3.74 m; the exhaust stack 1.84 m behind the cab, to 4.30 m; the lamp pods 0.5 m
//   ahead of the hood ends at 1.52 - 1.92 m; the fuel tank (4,200 l) between the bogies;
// - the photographs of 744 111-6 (front three-quarter, about 180 px/m at the hood end),
//   744 120-7 (the other side) and 744 113-2 (side): CD Cargo light blue with the dark blue
//   cab and the dark blue lower band of the long hood, which carries two white-framed panels
//   of light blue slots in two rows; the short hood all light blue; the dark grey frame, the
//   white railings, the yellow plough and step edges; the CD logo on the hood ends and with
//   "Cargo" on the cab sides; the lower window pair in the cab side ahead of its middle;
//   by 1-D projective fits along the side (744 113-2 about 140 px/m, 744 120-7) the panels'
//   ends (1.84 / 0.45 / -2.0 m, -2.29 / -3.95 / -5.3 m: the left side's louvre fields), the
//   dark blue band ending behind the second panel, and the ladders set into the frame 0.5 m
//   ahead of the cab and 1.2 m inside the long hood's end, which differ from the drawing's.

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { DIESEL_LOCO_CATALOG, runningNumber, type Band } from "./cd163.ts";
import { bogie, buffers, onEnd, onSide, rect, roundRect, shell, surfaceDecal, surfacePanel } from "./czElectricKit.ts";
import { DIESEL_PALETTE, boxSpec, breaksOf, c, grille, headlamp, numberText, pane, plate, railing, span, tubeRun, tubeSeg, type BoxSpec } from "./smallDieselKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { boxLod, locoLod, screen, sideWindows } from "./lodLocos.ts";

/** The running number of the photographed 744 111-6 (check digit by the 1988 scheme). */
export const CD744_NUMBER = runningNumber("744", "111");

/** Half the length over the buffers (16.40 m). */
export const BUFFERS = 16.4 / 2;
/** Half the frame's length (15.10 m). */
const FRAME = 15.1 / 2;
/** The bogie centres (8.50 m apart), half the wheelbase, the wheel radius. */
export const PIVOT = 4.25;
const HALF_BASE = 1.2;
const WHEEL_R = 0.55;
/** The deck (the walkways), the frame's lower edge. */
const DECK = 1.61;
const FRAME_LOW = 1.12;
/** Half the frame's width (3.06 m). */
const FRAME_HW = 1.53;
/** The hoods: top, half width, the chamfer's foot. */
const HOOD_TOP = 3.25;
const HOOD_HW = 0.92;
const HOOD_CHAMFER = 3.08;
/** The hood ends' faces at the deck (0.715 m inside the buffers). */
const HOOD_END = BUFFERS - 0.715;
/** The cab at its waist: x range, half width; the waist, the eave, the roof's top. */
export const CAB_X = [1.84, 3.96] as const;
const CAB_HW = 1.45;
const WAIST = 3.0;
const EAVE = 3.81;
const ROOF_TOP = 3.95;
/** The long hood's dark blue band's top. */
const BAND_TOP = 2.62;
/** The walkway railing's top rail. */
const RAIL_TOP = 2.69;

const PALETTE = {
  ...DIESEL_PALETTE,
  lightBlue: c("#2f98e2", 0.45),
  navy: c("#163a8a", 0.45),
  roofNavy: c("#13306f", 0.55),
  white: c("#eef1f3", 0.45),
  frameGrey: c("#3f424a", 0.65),
  paneBlue: c("#2b7fc4", 0.45),
  railWhite: c("#e2e6e8", 0.4),
  pod: c("#1c1d20", 0.6),
  acUnit: c("#d9dcdd", 0.5),
  plough: c("#f0c419", 0.5),
  stepEdge: c("#f0c419", 0.5),
  plateBlack: c("#202020"),
};

type Table = ReadonlyArray<readonly [number, number]>;

/**
 * A ring wound counter-clockwise seen from above, as MeshCore's prism and cap expect: a ring
 * wound the other way gives walls and caps that face inwards, which the game culls (the frame's
 * sides went missing so: a hole between the hoods and the bogies).
 */
export function upward(ring: Ring): Ring {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i]!, [x1, z1] = ring[(i + 1) % ring.length]!;
    a += x0 * z1 - x1 * z0;
  }
  return a > 0 ? [...ring].reverse() : ring;
}
const hoodHw: Table = [[DECK, HOOD_HW], [HOOD_CHAMFER, HOOD_HW], [HOOD_TOP, HOOD_HW - 0.2]];
/** The hood ends' rake: upright at the deck, 0.19 m back at 2.96 m, rounded over to 0.46 m at the top. */
const hoodInset: Table = [[DECK, 0], [2.96, 0.185], [HOOD_CHAMFER, 0.24], [3.18, 0.33], [HOOD_TOP, 0.46]];
/** The cab's windows (drawing: 2.99 - 3.77 m, the side ones 4.41 - 5.0, 5.04 - 5.65, 5.74 - 6.36 m behind the front buffers, kept off the corners' chamfers). */
const WINDOW_Y = [2.99, 3.77] as const;
const CAB_SIDE_WINDOWS = [[3.2, 3.86], [2.54, 3.16], [1.93, 2.5]] as const;
/** The long hood's white-framed panels: x ranges (drawing, photographs). */
const PANELS = [[-1.98, 1.7], [-5.35, -2.31]] as const;
/** The panels' white frame and their two rows of panes (744 113-2, about 138 px/m). */
const PANEL_Y = [1.81, 2.58] as const;
const PANES = [[1.88, 2.1], [2.27, 2.5]] as const;
type Cols = ReadonlyArray<readonly [number, number, "slot" | "louvre"]>;
/** The right side's panels: three light blue slots each (744 111-6). */
const RIGHT_COLS: Cols = [[0, 1 / 3, "slot"], [1 / 3, 2 / 3, "slot"], [2 / 3, 1, "slot"]];
/** The left side's panels: fractions of each panel's length from its rear end, slot or louvre (744 113-2). */
const LEFT_COLS: readonly Cols[] = [
  [[0, 0.7, "slot"], [0.7, 1, "louvre"]],
  [[0, 0.5, "louvre"], [0.5, 1, "slot"]],
];
/** The ladders from the rail to the walkways, set into the frame's sides (photographs of 744 120-7 and 744 113-2). */
const LADDERS = [[-6.45, -5.85], [4.5, 5.1]] as const;
/** How far the hoods reach into the cab, so their raked inner ends stay hidden. */
const INTO_CAB = 0.5;

const LIGHT: Band[] = [[DECK, HOOD_TOP, "lightBlue"]];
const LONG_SIDE: Band[] = [[DECK, BAND_TOP, "navy"], [BAND_TOP, HOOD_TOP, "lightBlue"]];
const CAB_BANDS: Band[] = [[DECK, EAVE, "navy"]];

function specs() {
  const shortHood: BoxSpec = { x0: CAB_X[1] - INTO_CAB, x1: HOOD_END, hw: hoodHw, inset: hoodInset, side: LIGHT, end: LIGHT, corner: "end", roof: "lightBlue", ends: [1], chamfer: 0.05 };
  const longHood: BoxSpec = { x0: -HOOD_END, x1: CAB_X[0] + INTO_CAB, hw: hoodHw, inset: hoodInset, side: LONG_SIDE, end: LIGHT, corner: "end", roof: "lightBlue", ends: [-1], chamfer: 0.05 };
  const cab: BoxSpec = {
    x0: CAB_X[0], x1: CAB_X[1],
    hw: [[DECK, CAB_HW], [WAIST, CAB_HW], [EAVE, 1.1]],
    // the ends lean out above the waist, under the roof's overhang
    inset: [[DECK, 0], [WAIST, 0], [EAVE, -0.14]],
    side: CAB_BANDS, end: CAB_BANDS, corner: "side", roof: "navy", chamfer: 0.08,
  };
  return { shortHood, longHood, cab };
}

/** The CD logo, a unit high: the C and the D as bracket bars, the hacek's square in the C's mouth. */
function cdLogo(u0: number, v0: number, h: number, flip: boolean, w = h): Ring[] {
  const r = (a: number, b: number, c0: number, d: number): Ring => {
    const [p, q] = flip ? [-b, -a] : [a, b];
    return rect(u0 + p * w, v0 + c0 * h, u0 + q * w, v0 + d * h);
  };
  return [
    // C: top, left and bottom bars, the square
    r(0, 0.48, 0.82, 1), r(0, 0.18, 0.18, 0.82), r(0, 0.48, 0, 0.18), r(0.3, 0.48, 0.42, 0.6),
    // D: top, right and bottom bars
    r(0.58, 1.06, 0.82, 1), r(0.88, 1.06, 0.18, 0.82), r(0.58, 1.06, 0, 0.18),
  ];
}

function cab(m: MeshBuilder, cb: ReturnType<typeof boxSpec>, br: number[]): void {
  m.scope("shell", () => shell(m, cb));
  m.scope("roof", () => {
    // the overhanging roof: a slab with chamfered corners, the cab's own top inside it
    const slab: Ring = [[1.41, -1.08], [1.53, -1.2], [4.27, -1.2], [4.39, -1.08], [4.39, 1.08], [4.27, 1.2], [1.53, 1.2], [1.41, 1.08]];
    m.prism("roofNavy", upward(slab), EAVE - 0.04, ROOF_TOP);
    m.cap("roofNavy", upward(slab), EAVE - 0.04, false);
    m.scope("air conditioning", () => {
      const ac: Ring = [[2.78, -0.42], [2.86, -0.48], [3.49, -0.48], [3.57, -0.42], [3.57, 0.42], [3.49, 0.48], [2.86, 0.48], [2.78, 0.42]];
      m.prism("acUnit", upward(ac), ROOF_TOP - 0.02, 4.22);
      const top: Ring = [[2.84, -0.36], [3.51, -0.36], [3.51, 0.36], [2.84, 0.36]];
      m.prism("acUnit", upward(top), 4.22, 4.27);
      for (const s of [-1, 1]) block(m, "louvre", 2.9, 3.45, 4.0, 4.16, ...side(s, 0.47, 0.49));
    });
    m.scope("antennas", () => {
      m.prism("black", ngon(6, 0.02, 0, 3.95, 0.7), ROOF_TOP - 0.01, 4.25);
      m.prism("black", ngon(6, 0.02, 0, 1.75, -0.6), ROOF_TOP - 0.01, 4.12);
    });
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const at = onSide(cb, s), n: Vec3 = [0, 0, s];
      // three windows over the waist (drawing): the front one, the sliding pair's, the rear one
      for (const [i, [a, b]] of CAB_SIDE_WINDOWS.entries())
        m.scope(`window ${i + 1}`, () => pane(m, at, n, a, b, ...WINDOW_Y, br, 0.04, "navy"));
      // the lower window pair ahead of the middle, framed in white (photographs)
      m.scope("lower windows", () => {
        plate(m, "white", at, n, 3.08, 3.84, 1.95, 2.9, 0.012);
        for (const [v0, v1] of [[2.0, 2.4], [2.47, 2.85]] as const)
          surfacePanel(m, "glass", at, n, roundRect(3.14, 3.78, v0, v1, 0.03), -0.005, 0.02);
      });
      // the logo and "CARGO" behind them, the running number under them
      m.scope("logo", () => {
        // reader's right is +x on the right side, -x on the left: the logo toward the rear on
        // the right side and toward the front on the left, the word after it (photographs)
        const h = 0.3, wh = 0.18, logoU = s > 0 ? 1.97 : 2.98;
        // the white square with the CD in dark blue
        const [l0, l1] = span(logoU, logoU + s * h);
        surfaceDecal(m, "white", at, n, [rect(l0, 2.42, l1, 2.42 + h)], 0.006);
        surfaceDecal(m, "navy", at, n, cdLogo(logoU + s * 0.045, 2.49, 0.16, s < 0, 0.2), 0.01);
        const start = logoU + s * (h + 0.07);
        m.facets("white", letters("CARGO", 0, 2.5, wh, false).map(([u, v]) => at(start + s * u, v, 0.006)), n);
      });
      m.scope("number", () => numberText(m, "white", at, n, CD744_NUMBER, 2.9, 1.78, 0.09, 0.006, s < 0));
      m.scope("handrails", () => {
        for (const x of [CAB_X[1] - 0.05, CAB_X[0] + 0.05]) tubeSeg(m, "railWhite", [x, 1.8, s * (CAB_HW + 0.06)], [x, 2.85, s * (CAB_HW + 0.06)], 0.016);
      });
    });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const at = onEnd(cb, e), n: Vec3 = [e, 0, 0];
      // the windscreen over the hood, leaning out with the end (drawing: 3.03 - 3.74 m)
      for (const s of [-1, 1])
        m.scope(s > 0 ? "right windscreen" : "left windscreen", () => pane(m, at, n, ...side(s, 0.03, 1.0), ...WINDOW_Y, br, 0.05, "navy"));
      // the doors from the walkways beside the hood
      for (const s of [-1, 1])
        m.scope(s > 0 ? "right door" : "left door", () => {
          const [a, b] = side(s, HOOD_HW + 0.06, CAB_HW - 0.06);
          surfaceDecal(m, "rubber", at, n, [rect(a, DECK + 0.05, b, DECK + 0.07), rect(a, 2.93, b, 2.95), rect(a, DECK + 0.07, a + 0.02, 2.93), rect(b - 0.02, DECK + 0.07, b, 2.93)], 0.004);
          surfacePanel(m, "glass", at, n, roundRect(a + 0.08, b - 0.08, 2.35, 2.85, 0.03), -0.005, 0.018);
        });
    });
}

function hoods(m: MeshBuilder, short: BoxSpec, long: BoxSpec): void {
  const sh = boxSpec(short), lh = boxSpec(long);
  m.scope("short hood", () => {
    shell(m, sh);
    const br = breaksOf(short);
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        const at = onSide(sh, s), n: Vec3 = [0, 0, s];
        // the cabinet doors with their louvres (drawing: two grilles 1.35 - 2.18 m behind the buffers)
        m.scope("grilles", () => {
          for (const [a, b] of [[BUFFERS - 2.18, BUFFERS - 1.81], [BUFFERS - 1.69, BUFFERS - 1.35]] as const)
            grille(m, "louvre", at, n, a, b, 2.01, 2.45, { pitch: 0.06, rim: "lightBlue" });
        });
        m.scope("top louvres", () => grille(m, "louvre", at, n, BUFFERS - 2.17, BUFFERS - 1.31, 2.88, 3.02, { pitch: 0.05, across: true, rim: "lightBlue" }));
        m.scope("doors", () => {
          const seams: Ring[] = [];
          for (const x of [BUFFERS - 2.25, BUFFERS - 1.73, BUFFERS - 1.24, CAB_X[1] + 0.05]) seams.push(rect(x - 0.01, 1.7, x + 0.01, 2.86));
          seams.push(rect(BUFFERS - 2.25, 2.85, BUFFERS - 1.24, 2.87));
          surfaceDecal(m, "rubber", at, n, seams, 0.004);
        });
      });
    m.scope("front end", () => endFace(m, sh, 1, br));
  });
  m.scope("long hood", () => {
    shell(m, lh);
    const br = breaksOf(long);
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        const at = onSide(lh, s), n: Vec3 = [0, 0, s];
        // the two white-framed panels in two rows (drawing; 744 113-2 at about 140 px/m by a
        // projective fit): on the right side three light blue slots each, on the left side the
        // cooling louvres in the panels' dark fields - next to the cab in the first, toward the
        // hood's end in the second
        for (const [i, [a, b]] of PANELS.entries())
          m.scope(`panel ${i + 1}`, () => {
            plate(m, "white", at, n, a, b, PANEL_Y[0], PANEL_Y[1], 0.012);
            const cols = s > 0 ? RIGHT_COLS : LEFT_COLS[i]!;
            for (const [f0, f1, kind] of cols) {
              const u0 = a + 0.04 + f0 * (b - a - 0.08) + 0.06, u1 = a + 0.04 + f1 * (b - a - 0.08) - 0.06;
              for (const [v0, v1] of PANES) {
                if (kind === "louvre") grille(m, "louvre", at, n, u0, u1, v0, v1, { pitch: 0.06, rim: "white" });
                else surfacePanel(m, "paneBlue", at, n, roundRect(u0, u1, v0, v1, 0.05), -0.01, 0.024);
              }
            }
          });
        m.scope("top louvres", () => {
          for (const [a, b] of [[0.66, 1.57], [-0.82, -0.51], [-3.19, -1.95], [-6.3, -5.4]] as const)
            grille(m, "louvre", at, n, a, b, 2.88, 3.02, { pitch: 0.05, across: true, rim: "lightBlue" });
        });
        m.scope("doors", () => {
          const seams: Ring[] = [];
          for (const x of [-6.75, -5.95, -5.1, -3.5, -2.0, -0.35, 0.95]) seams.push(rect(x - 0.01, 2.64, x + 0.01, 2.86));
          seams.push(rect(-6.75, 2.85, 0.95, 2.87));
          surfaceDecal(m, "rubber", at, n, seams, 0.004);
        });
        // the dark blue band stops behind the second panel: the hood's end stays light blue (744 113-2)
        m.scope("end paint", () => surfaceDecal(m, "lightBlue", at, n, [[[-HOOD_END + 0.05, DECK], [PANELS[1][0] - 0.1, DECK], [PANELS[1][0] - 0.1, BAND_TOP], [-HOOD_END + 0.14, BAND_TOP]]], 0.002));
        m.scope("slogan", () => {
          // "Cokoliv Kamkoliv" under each panel, in white on the dark blue band
          const word = "COKOLIV KAMKOLIV", h = 0.085, w = wordWidth(word, h);
          for (const xc of [-0.2, -4.0]) {
            const start = xc - (s * w) / 2;
            m.facets("white", letters(word, 0, 1.66, h, false).map(([u, v]) => at(start + s * u, v, 0.006)), n);
          }
        });
      });
    m.scope("roof hatch", () => {
      // the engine room's hatch on the roof (drawing: a low cover 10.8 m behind the front buffers)
      const hatch: Ring = [[-3.05, -0.55], [-2.55, -0.55], [-2.55, 0.55], [-3.05, 0.55]];
      m.prism("lightBlue", upward(hatch), HOOD_TOP - 0.02, HOOD_TOP + 0.05);
    });
    m.scope("rear end", () => endFace(m, lh, -1, br));
  });
}

/** A hood's end: the door with the logo, the top lamp's housing and the number over it, the horns. */
function endFace(m: MeshBuilder, sp: ReturnType<typeof boxSpec>, e: number, br: number[]): void {
  const at = onEnd(sp, e), n: Vec3 = [e, 0, 0];
  // reader's right is -z at the front, +z at the rear
  const lay = (mat: string, tris: Array<[number, number]>, u0: number, d: number) =>
    m.facets(mat, tris.map(([u, v]) => at(-e * (u0 + u), v, d)), n);
  m.scope("door", () => {
    surfaceDecal(m, "rubber", at, n, [rect(-0.42, 1.7, 0.42, 1.72), rect(-0.42, 2.6, 0.42, 2.62), rect(-0.42, 1.72, -0.4, 2.6), rect(0.4, 1.72, 0.42, 2.6)], 0.004);
    m.scope("logo", () => surfaceDecal(m, "navy", at, n, cdLogo(e * 0.35, 2.2, 0.34, e > 0, 0.66), 0.006));
  });
  m.scope("top lamp", () => {
    surfacePanel(m, "pod", at, n, roundRect(-0.22, 0.22, 2.64, 2.98, 0.06), -0.01, 0.05, [], br);
    const p = at(0, 2.81, 0);
    headlamp(m, e, Math.abs(p[0]) + 0.04, 0, 2.81, 0.1);
  });
  m.scope("number", () => {
    const h = 0.085, w = wordWidth(CD744_NUMBER, h, { weight: 0.15 });
    lay("white", letters(CD744_NUMBER, 0, 3.02 - h / 2, h, false, { weight: 0.15 }), -0.25 - w / 2, 0.006);
  });
  m.scope("horns", () => {
    const x = e * (HOOD_END - 0.7);
    for (const z of [-0.3, 0.3]) {
      m.prism("black", ngon(8, 0.035, 0, x, z), HOOD_TOP - 0.02, HOOD_TOP + 0.08);
      const bell = ngon(8, 0.06, 0, z, HOOD_TOP + 0.13);
      const [a, b] = span(x, x + e * 0.24);
      m.sweep("black", "x", ngon(8, 0.03, 0, z, HOOD_TOP + 0.13), Math.min(a, b), ngon(8, 0.03, 0, z, HOOD_TOP + 0.13), Math.max(a, b) - 0.05);
      const [c0, c1] = span(x + e * 0.19, x + e * 0.26);
      m.sweep("black", "x", bell, c0, bell, c1);
    }
  });
}

/** The lamp pods standing on the platform ahead of each hood end (drawing: 1.52 - 1.92 m, 0.62 - 1.32 m out). */
function lampPods(m: MeshBuilder, e: number): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right pod" : "left pod", () => {
      const x0 = HOOD_END + 0.02, x1 = BUFFERS - 0.2;
      // the section in (x, y): a wedge whose face leans back at the top
      const q: Ring = [[x0, DECK - 0.09], [x1 - 0.05, DECK - 0.09], [x1, DECK + 0.02], [x1 - 0.06, DECK + 0.3], [x0, DECK + 0.31]].map(([x, y]) => [e * x!, y!] as [number, number]);
      const ring = e > 0 ? q : [...q].reverse();
      const [z0, z1] = side(s, 0.62, 1.32);
      m.sweep("pod", "z", ring, z0, ring, z1);
      const lampX = x1 - 0.02;
      headlamp(m, e, lampX, s * 1.05, DECK + 0.12, 0.1, "lampHead", 0.03);
      const [sz0, sz1] = side(s, 0.7, 0.88);
      const slot: Ring = rect(sz0, DECK - 0.02, sz1, DECK + 0.06);
      const [a, b] = span(e * (x1 - 0.01), e * (x1 + 0.012));
      m.sweep("lampRed", "x", slot, a, slot, b);
    });
}

function underframe(m: MeshBuilder): void {
  m.scope("frame", () => {
    // the frame full width, but narrowed under the deck plate where a ladder is set into it
    const cuts = [-FRAME, ...LADDERS.flatMap(([a, b]) => [a, b]), FRAME];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const [a, b] = [cuts[k]!, cuts[k + 1]!];
      const full = upward([[b, -FRAME_HW], [b, FRAME_HW], [a, FRAME_HW], [a, -FRAME_HW]]);
      if (k % 2 === 0) {
        m.prism("frameGrey", full, FRAME_LOW, DECK);
        m.cap("underframe", full, FRAME_LOW, false);
      } else {
        const core = upward([[b, -1.2], [b, 1.2], [a, 1.2], [a, -1.2]]);
        m.prism("frameGrey", core, FRAME_LOW, DECK - 0.06);
        m.cap("underframe", core, FRAME_LOW, false);
        m.prism("frameGrey", full, DECK - 0.06, DECK);
        m.cap("frameGrey", full, DECK - 0.06, false);
      }
    }
    // the frame's ends slope up from the bogies to the platforms (drawing)
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front step box" : "rear step box", () => {
        const [a, b] = span(e * (FRAME - 0.5), e * (FRAME - 1.05));
        block(m, "frameGrey", a, b, 0.62, FRAME_LOW + 0.01, -FRAME_HW + 0.02, FRAME_HW - 0.02);
      });
    m.scope("deck plates", () => {
      // the walkways' chequer plate: a darker top on each side of the hoods and the cab
      for (const s of [-1, 1]) block(m, "underframe", -FRAME + 0.05, FRAME - 0.05, DECK - 0.01, DECK + 0.012, ...side(s, HOOD_HW + 0.02, FRAME_HW - 0.03));
    });
  });
  m.scope("bogies", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, { xc: e * PIVOT, halfBase: HALF_BASE, wheelR: WHEEL_R, frameTop: 1.0 }));
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      m.scope("buffer beam", () => {
        const [a, b] = span(e * (FRAME - 0.3), e * (FRAME + 0.01));
        block(m, "pod", a, b, 0.82, FRAME_LOW + 0.005, -1.45, 1.45);
      });
      buffers(m, e, FRAME, BUFFERS, 1.07);
      m.scope("plough", () => {
        const q: Ring = [[FRAME - 0.28, 0.2], [FRAME + 0.06, 0.2], [FRAME + 0.06, 0.42], [FRAME - 0.28, 0.83]].map(([x, y]) => [e * x!, y!] as [number, number]);
        const ring = e > 0 ? q : [...q].reverse();
        m.sweep("plough", "z", ring, -1.2, ring, 1.2);
      });
      m.scope("railings", () => {
        // the end platform's railing at each corner: an L from the hood's side out and along the end
        for (const s of [-1, 1]) {
          const xe = e * (BUFFERS - 0.4), xi = e * (BUFFERS - 1.12), z = s * (FRAME_HW - 0.06), zi = s * (HOOD_HW + 0.15);
          for (const [x, zz] of [[xe, z], [xi, z], [xe, zi]] as const) tubeSeg(m, "railWhite", [x, DECK, zz], [x, 2.57, zz], 0.022);
          tubeRun(m, "railWhite", [[xe, 2.57, zi], [xe, 2.57, z], [xi, 2.57, z]], 0.02);
          tubeRun(m, "railWhite", [[xe, 2.1, zi], [xe, 2.1, z], [xi, 2.1, z]], 0.018);
        }
      });
    });
  m.scope("ladders", () => {
    // four treads under the deck, their yellow nosings, the stringers (744 113-2: 1.29, 0.97, 0.65, 0.30 m)
    for (const [x0, x1] of LADDERS)
      for (const s of [-1, 1])
        m.scope(`${x0 > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          for (const y of [0.3, 0.65, 0.97, 1.29]) {
            block(m, "steel", x0 + 0.04, x1 - 0.04, y - 0.04, y, ...side(s, 1.22, FRAME_HW - 0.1));
            block(m, "stepEdge", x0 + 0.04, x1 - 0.04, y - 0.04, y + 0.004, ...side(s, FRAME_HW - 0.1, FRAME_HW - 0.05));
          }
          block(m, "stepEdge", x0, x1, DECK - 0.055, DECK - 0.01, ...side(s, FRAME_HW - 0.02, FRAME_HW + 0.002));
          for (const x of [x0, x1 - 0.04]) block(m, "frameGrey", x, x + 0.04, 0.24, DECK - 0.06, ...side(s, 1.2, FRAME_HW - 0.04));
          for (const x of [x0 - 0.03, x1 + 0.03]) tubeSeg(m, "railWhite", [x, 1.25, s * (FRAME_HW - 0.03)], [x, RAIL_TOP, s * (FRAME_HW - 0.03)], 0.018);
        });
  });
  m.scope("walkway railings", () => {
    for (const s of [-1, 1]) {
      railing(m, [4.05, 4.42], s, FRAME_HW - 0.06, DECK, RAIL_TOP, "railWhite");
      railing(m, [5.18, 6.3, BUFFERS - 1.12], s, FRAME_HW - 0.06, DECK, RAIL_TOP, "railWhite");
      railing(m, [-(BUFFERS - 1.12), -6.53], s, FRAME_HW - 0.06, DECK, RAIL_TOP, "railWhite");
      railing(m, [-5.77, -4.0, -2.15, -0.2, 1.75], s, FRAME_HW - 0.06, DECK, RAIL_TOP, "railWhite");
    }
  });
  m.scope("fuel tank", () => {
    // the 4,200 l tank between the bogies (drawing: 0.26 - 0.93 m), hung from the frame
    const q: Ring = [[-1.66, 0.28], [1.66, 0.28], [1.68, 0.4], [1.68, 0.95], [-1.68, 0.95], [-1.68, 0.4]].map(([x, y]) => [x!, y!] as [number, number]);
    m.sweep("frameGrey", "z", q, -1.32, q, 1.32);
    block(m, "underframe", -1.5, 1.5, 0.94, FRAME_LOW + 0.01, -1.05, 1.05);
    for (const s of [-1, 1]) block(m, "louvre", 0.6, 1.4, 0.5, 0.75, ...side(s, 1.32, 1.335));
  });
  m.scope("air tanks", () => {
    for (const s of [-1, 1]) {
      const t = ngon(10, 0.18, 0, s * 1.05, 0.95);
      m.sweep("frameGrey", "x", t, -2.6, t, -1.75);
      m.sweep("frameGrey", "x", t, 1.75, t, 2.6);
    }
  });
}

/** The CD Cargo 744 111-6. */
export function cdCargo744(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  const { shortHood, longHood, cab: cabSpec } = specs();
  m.scope("body", () => {
    hoods(m, shortHood, longHood);
    m.scope("cab", () => cab(m, boxSpec(cabSpec), breaksOf(cabSpec)));
    m.scope("exhaust", () => {
      m.prism("frameGrey", ngon(10, 0.2, 0, 0, 0), HOOD_TOP - 0.02, HOOD_TOP + 0.08);
      m.prism("exhaust", ngon(10, 0.12, 0, 0, 0), HOOD_TOP + 0.08, 4.3);
    });
    m.emit("smoke", [0, 4.3, 0], 0.12);
    for (const e of [-1, 1]) m.scope(e > 0 ? "front lamps" : "rear lamps", () => lampPods(m, e));
  });
  m.scope("underframe", () => underframe(m));
  return m;
}

/** The distant model (docs/models/lod.md, lodLocos.ts): the hoods, the cab with its windows, the frame and the gear. */
export function cdCargo744Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  const { shortHood, longHood, cab: cabSpec } = specs();
  const cb = boxLod(cabSpec, {
    endWindows: screen(0.03, 1.0, ...WINDOW_Y),
    sideWindows: sideWindows([{ u: [1.93, 3.86] as const, y: WINDOW_Y }]),
  });
  return locoLod({
    palette: PALETTE,
    shells: [boxLod(longHood), boxLod(shortHood), cb],
    boxes: [
      { name: "frame", mat: "frameGrey", x: [-FRAME, FRAME], y: [FRAME_LOW, DECK], w: FRAME_HW },
      { name: "roof", mat: "roofNavy", x: [1.41, 4.39], y: [EAVE - 0.04, ROOF_TOP], w: 1.2 },
      { name: "fuel tank", mat: "frameGrey", x: [-1.68, 1.68], y: [0.28, FRAME_LOW], w: 1.32, top: false, optional: 35 },
      ...[-1, 1].map((e) => ({ name: "plough", mat: "plough", x: span(e * (FRAME - 0.3), e * (FRAME + 0.06)), y: [0.2, 0.5] as const, w: 1.2, optional: 30 })),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: HALF_BASE + WHEEL_R + 0.15, top: 1.0 })),
  }, budget);
}

/** The design (registered in czModern.ts): 80 t, 895 kW, 100 km/h. */
export const CD_CARGO_744_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-cd-cargo-744", title: "CD Cargo 744.1 EffiShunter", build: cdCargo744, buildLod: cdCargo744Lod,
  game: { weight: 80, power: 895, maxspeed: 100, accel: null }, catalog: DIESEL_LOCO_CATALOG, references: "cd-cargo-744",
};
