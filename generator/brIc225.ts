// The InterCity 225: the Class 91 locomotive (BREL Crewe, 1988-91), the Mark 4
// coaches and the driving van trailer at the other end. Built for the series
// design `proc-vehicle-br-ic225` (ukUnits.ts), which keeps the series kit's
// parameters (`unit`: the locomotive, a coach or the train; `cars`; `livery`) and
// figures; the cars are drawn here on the railcar kit (dmuKit.ts), their ends in
// brIc225Nose.ts. The locomotive: the raked No 1 end, the blunt No 2 end next to
// the coaches, recessed cab doors, louvred body-side panels, the well with the
// raised pantograph, cranked bogies with tall coil springs and the slatted
// equipment case between them. Lengths, heights and paint from the photographs
// in assets/br-ic225/ (SOURCES.md). See docs/models/recognisable-trains.md.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { COACH_PALETTE, type Pt, type Volume } from "./csdCoachParts.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { block } from "./vehicleParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { Car, DMU_PALETTE, type CarFrame, type PxBox } from "./dmuKit.ts";
import { coupledTrain, type CoupledJoint } from "./unitParts.ts";
import { insulator, pantograph } from "./emuParts.ts";
import { coil } from "./cd163.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, noseEnd, roofPart, shiftBody, turnBody, underPart, type UnitBody, type UnitEnd } from "./lodUnits.ts";
import { BLUNT_FACE, BLUNT_JOIN, bluntEnd, CANTRAIL, HALF, interp, onSide, WEDGE, WEDGE_JOIN, wedgeEnd, type EndPaint } from "./brIc225Nose.ts";

export type Ic225Livery = "intercity" | "lner";
export type Ic225Unit = "endCar" | "middleCar" | "train";

/** Lengths over the coupling planes (m): the Class 91 over buffers, a Mark 4 coach, the driving van trailer. */
export const CLASS91_LENGTH = 19.4;
export const MK4_LENGTH = 23.0;
export const MK4_DVT_LENGTH = 18.83;
/** The Class 91's bogies: 10.5 m between centres, 3.35 m wheelbase, 1.0 m wheels. */
export const CLASS91_BOGIES = 10.5;
const LOCO_WB = 3.35;
/** The coupling plane ahead of the nose's tip: the buffer heads. */
const TIP = 0.23;
const COUPLER_Y = 0.95;
const TOP = 3.78;
/** The gap from a gangwayed end's wall to its coupling plane. */
const WALL = 0.25;

// ---------------------------------------------------------------------------
// The liveries

const c = (color: string, roughness = 0.5, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic ? { metallic } : {}) });

interface Paint extends EndPaint {
  palette: Record<string, MaterialSpec>;
  /** The main panel, the roof and the strip between the cantrail and the roof. */
  panel: string;
  roof: string;
  /** The locomotive's lettering, its cap height, and InterCity's swallow. */
  text: string;
  textH: number;
  swallow: boolean;
  number: string;
  dvt: string;
  /** A coach's doors: the body's own bands, or a colour. */
  coachDoor: string;
  /** The oxblood panel on a coach's end posts and the white strip over its window band. */
  framed: boolean;
}

const PAINTS: Record<Ic225Livery, Paint> = {
  // InterCity's Swallow scheme, as 91 119 wears it again since 2019 and 91 008 did in 1990
  intercity: {
    palette: { body: c("#ebe8e0"), panel: c("#37352f"), dark: c("#37352f"), roofG: c("#4c4f52", 0.7), dome: c("#dad8d1", 0.6) },
    body: "body", dark: "dark", panel: "panel", roof: "roofG", dome: "dome", apron: "body",
    lampBand: "bandBlack", lampCorner: "bandBlack", lampSide: "bandBlack",
    text: "INTERCITY", textH: 0.42, swallow: true, number: "91119", dvt: "82203", coachDoor: "bands", framed: false,
  },
  // LNER's oxblood scheme, from 91 114 and the Mark 4 buffet at Leeds
  lner: {
    palette: { body: c("#f0f0ee"), panel: c("#7c1a29"), dark: c("#3c4247"), roofG: c("#474b4f", 0.7), dome: c("#a3a5a4", 0.6), doorGrey: c("#465058") },
    body: "body", dark: "dark", panel: "panel", roof: "roofG", dome: "dome", apron: "apron",
    lampBand: "bandBlack", lampCorner: "lampSteel", lampSide: "dark",
    text: "LNER", textH: 0.6, swallow: false, number: "91114", dvt: "82224", coachDoor: "doorGrey", framed: true,
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  red: c("#dc2f38"), warning: c("#f7b512", 0.45), cantrail: c("#e8622a"), bandBlack: c("#26272a", 0.4), lampSteel: c("#a7a9a8", 0.4, 0.3),
  lampLens: c("#4a4f55", 0.2), panelLine: c("#a87d14", 0.6), inkDark: c("#1c1d1f"), inkLight: c("#f4f3ee"), wiper: c("#101113", 0.6),
  apron: c("#545049", 0.8), beam: c("#2c2e30", 0.8), bufferHead: c("#55585b", 0.6, 0.2), hose: c("#17181a", 0.9), cock: c("#d5622a", 0.6),
  louvre: c("#18191b", 0.8), frameDark: c("#2b2c2e", 0.6), recess: c("#1b1c1e", 0.8), rail: c("#c9ccce", 0.3, 0.4),
  bogie: c("#5c5954", 0.8), spring: c("#7d7973", 0.6), caseGrey: c("#6c6863", 0.8), caseDark: c("#1a1b1c", 0.9), wellFloor: c("#3a3c3e", 0.8),
  pantograph: c("#5a5d63", 0.6), carbon: c("#1c1c1e", 0.7), insulator: c("#6a4030", 0.4), bushing: c("#8d8f8c", 0.6),
  seamLine: c("#77756e", 0.8), dvtPod: c("#cfcdb8", 0.7), stepYellow: c("#e3c022", 0.6), bellows: c("#2a2a2c", 0.95), bodyLine: c("#5b5850", 0.8),
};

const builder = (livery: Ic225Livery) => new MeshBuilder({ ...INTERIOR_PALETTE, ...COACH_PALETTE, ...DMU_PALETTE, ...PALETTE, ...PAINTS[livery].palette });

// ---------------------------------------------------------------------------
// Sides: d is the distance behind the nose's tip (a coach's: behind its front wall)

/** A car drawn about x = 0: how d maps to x, and the section its sides follow. */
interface Side {
  m: MeshBuilder;
  X: (d: number) => number;
  half: readonly Pt[];
}

/**
 * Paint laid `proud` off the side between heights y0 and y1, its front and rear edges
 * leaning: each [d at y0, d at y1]. It follows the section's facets, one-sided.
 */
function paint(S: Side, s: number, mat: string, front: Pt, rear: Pt, y0: number, y1: number, proud = 0.003): void {
  const ys = [y0, ...S.half.map(([y]) => y).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
  const at = (e: Pt, y: number) => S.X(e[0] + ((y - y0) / (y1 - y0)) * (e[1] - e[0]));
  for (let i = 1; i < ys.length; i++) {
    const [a, b] = [ys[i - 1]!, ys[i]!];
    const P = (e: Pt, y: number) => onSide(S.half, at(e, y), y, s, proud);
    const [p, q, r, t] = [P(front, a), P(rear, a), P(rear, b), P(front, b)];
    S.m.facets(mat, [p, q, r, p, r, t], [0, interp(S.half, a) - interp(S.half, b), s * (b - a)]);
  }
}
const box = (S: Side, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud = 0.003) => paint(S, s, mat, [d0, d0], [d1, d1], y0, y1, proud);

/** Four thin lines round a panel. */
function outline(S: Side, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, w = 0.02, proud = 0.009): void {
  box(S, s, mat, d0, d0 + w, y0, y1, proud);
  box(S, s, mat, d1 - w, d1, y0, y1, proud);
  box(S, s, mat, d0 + w, d1 - w, y0, y0 + w, proud);
  box(S, s, mat, d0 + w, d1 - w, y1 - w, y1, proud);
}

/** Lettering on side s centred at d, reading left to right from outside. */
function letters(S: Side, s: number, mat: string, text: string, d: number, y: number, h: number, w: number, gap: number, stroke: number, proud: number, slant = 0): void {
  const width = strokeWidth(text, w, gap);
  const tris = strokeText(text, -width / 2, 0, h, w, gap, false, stroke);
  S.m.facets(mat, tris.map(([u, v]) => onSide(S.half, S.X(d) + s * (u + slant * v), y + v, s, proud)), [0, 0, s]);
}

/** InterCity's swallow, head up toward the cab: the forked tail, the body and two swept wings. */
function swallow(S: Side, s: number, d: number, y: number, proud: number): void {
  const tris: Pt[] = [
    [-0.02, 0.52], [0.05, 0.3], [-0.05, 0.3], [-0.05, 0.3], [0.05, 0.3], [0, 0.12],
    [-0.03, 0.4], [-0.02, 0.28], [-0.27, 0.2], [0.03, 0.4], [0.26, 0.34], [0.03, 0.28],
    [-0.02, 0.2], [0.02, 0.18], [-0.09, -0.06], [0.0, 0.18], [0.04, 0.2], [0.07, -0.04],
  ];
  // the head toward the nose on both sides
  S.m.facets("inkLight", tris.map(([u, v]) => onSide(S.half, S.X(d) + u, y + v, s, proud)), [0, 0, s]);
}

/** A louvred panel (the 91's body side has no windows but these): the frame, the slats' dark field and a few lit slats. */
function louvre(S: Side, s: number, d0: number, d1: number, y0 = 2.4, y1 = 3.2): void {
  box(S, s, "frameDark", d0, d1, y0, y1, 0.008);
  box(S, s, "louvre", d0 + 0.07, d1 - 0.07, y0 + 0.13, y1 - 0.06, 0.012);
  const n = 5, w = (d1 - d0 - 0.2) / n;
  for (let i = 0; i < n; i++) box(S, s, "frameDark", d0 + 0.1 + i * w, d0 + 0.1 + i * w + w * 0.45, y0 + 0.15, y1 - 0.08, 0.016);
}

/** A cab or crew door between its two recessed handrails; the paint runs over it. */
function crewDoor(S: Side, s: number, d0: number, d1: number, y0: number, y1: number, seam: string): void {
  const m = S.m;
  outline(S, s, seam, d0, d1, y0, y1, 0.016, 0.009);
  box(S, s, "rubber", d0 + 0.09, d1 - 0.09, 2.7, y1 - 0.05, 0.012);
  box(S, s, "glass", d0 + 0.13, d1 - 0.13, 2.74, y1 - 0.09, 0.017);
  for (const y of [1.78, 2.36]) {
    box(S, s, "recess", d1 - 0.17, d1 - 0.03, y - 0.09, y + 0.09, 0.012);
    box(S, s, "rail", d1 - 0.16, d1 - 0.05, y - 0.02, y + 0.02, 0.02);
  }
  for (const [a, b] of [[d0 - 0.21, d0 - 0.06], [d1 + 0.1, d1 + 0.25]] as const) {
    box(S, s, "recess", a, b, y0 - 0.05, y1 - 0.06, 0.007);
    const x = S.X((a + b) / 2);
    m.rod("rail", onSide(S.half, x, y0, s, 0.012), onSide(S.half, x, 2.45, s, 0.012), 0.016, 6);
    m.rod("rail", onSide(S.half, x, 2.45, s, 0.012), onSide(S.half, x, y1 - 0.12, s, 0.012), 0.016, 6);
  }
}

const SCHEME = { redY: [1.77, 1.99] as const, panelY: 2.1, stripY: 3.21 };

/** The paint both raked cars share: the cab's panel, the lamp band run back to the door, the main panel, its red line. */
function cabCarPaint(S: Side, s: number, p: Paint, end: number, rearDark: number): void {
  S.m.scope("livery", () => {
    paint(S, s, p.dark, [WEDGE_JOIN, WEDGE_JOIN], [3.5, 4.14], 2.69, CANTRAIL);
    paint(S, s, p.lampSide, [WEDGE_JOIN, WEDGE_JOIN], [2.48, 2.8], 1.57, 1.88);
    paint(S, s, p.panel, [3.65, 4.72], [end, end], SCHEME.panelY, SCHEME.stripY);
    paint(S, s, "red", [3.36, 3.53], [end, end], ...SCHEME.redY);
    // toward the coaches the panel fills up to the cantrail
    paint(S, s, p.panel, [rearDark, rearDark + 0.15], [end, end], SCHEME.stripY, CANTRAIL);
    paint(S, s, p.roof, [rearDark + 0.17, rearDark + 0.27], [end, end], 3.39, 3.495);
  });
}

// ---------------------------------------------------------------------------
// The Class 91

const frameOf = (length: number): CarFrame => ({ kx: 1, ky: 1, kz: 1, centre: length / 2, sideH: 4, frontH: 4 });
const sectionOf = (half: readonly Pt[], y0: number): Pt[] => {
  const h: Pt[] = [[y0, interp(half, y0)], ...half.filter(([y]) => y > y0 + 1e-6)];
  const [crownY] = h[h.length - 1]!;
  const side = h.slice(0, -1);
  return [...side.map(([y, z]): Pt => [z, y]), [0, crownY], ...[...side].reverse().map(([y, z]): Pt => [-z, y])];
};

/** The body's bottom behind the chin. */
const SOLE = 1.25;
/** The well's floor and its span (d). */
const WELL = { d: [12.95, 16.2] as const, y: 3.52 };
/** The locomotive's body, tip to the blunt end's brow. */
const LOCO_BODY = CLASS91_LENGTH - TIP - 0.38;
const LOCO_FACE = LOCO_BODY - BLUNT_FACE;

const roofBands = (p: Paint, y0: number): Array<[number, number, string]> => [[y0, CANTRAIL, p.body], [CANTRAIL, 3.385, "cantrail"], [3.385, 3.5, "dome"], [3.5, 3.9, p.roof]];

function locoVolume(p: Paint): Volume {
  const S = (d: number) => CLASS91_LENGTH - TIP - d;
  const [a, b] = [S(LOCO_BODY - BLUNT_JOIN), S(WEDGE_JOIN)];
  return {
    name: "body", section: sectionOf(HALF, SOLE), plan: [[a, 1.365], [b, 1.365]], bands: roofBands(p, SOLE),
    top: [[a, TOP], [S(WELL.d[1] + 0.05), TOP], [S(WELL.d[1]), WELL.y], [S(WELL.d[0]), WELL.y], [S(WELL.d[0] - 0.12), TOP], [b, TOP]],
  };
}

/** The louvred panels as d spans: the two sides differ (photo-91119 gasworks: right; photo-hugh-llewelyn-91-111 and the night view: left). */
const LOUVRES: Record<1 | -1, Array<[number, number]>> = {
  1: [[4.98, 5.52], [9.3, 9.86], [10.0, 10.56], [14.1, 14.62]],
  [-1]: [[4.98, 5.52], [9.45, 10.0], [13.85, 14.37], [15.25, 15.65]],
};

/** The Class 91 about x = 0, its No 1 end at +X. */
function drawLoco(m: MeshBuilder, p: Paint): void {
  const car = new Car({}, frameOf(CLASS91_LENGTH), m);
  const h = CLASS91_LENGTH / 2;
  const X = (d: number) => h - TIP - d;
  const S: Side = { m, X, half: HALF };
  const rear = LOCO_BODY - BLUNT_JOIN;
  m.scope("body", () => {
    car.volume(locoVolume(p));
    for (const s of [1, -1] as const) m.scope(s > 0 ? "right side" : "left side", () => {
      cabCarPaint(S, s, p, rear, 14.7);
      m.scope("cab door", () => crewDoor(S, s, 2.47, 3.05, 1.62, 3.32, "seamLine"));
      m.scope("rear cab door", () => crewDoor(S, s, 16.12, 16.7, 1.62, 3.32, "seamLine"));
      m.scope("rear cab window", () => { box(S, s, "frameDark", 17.02, 17.98, 2.66, 3.31, 0.008); box(S, s, "glass", 17.08, 17.92, 2.72, 3.25, 0.013); });
      for (const [i, [a, b]] of LOUVRES[s].entries()) m.scope(`louvre ${i + 1}`, () => louvre(S, s, a, b));
      m.scope("small louvre", () => { const d = s > 0 ? 15.45 : 3.42; for (const k of [0, 1]) box(S, s, "louvre", d + k * 0.21, d + k * 0.21 + 0.18, 3.1, 3.18, 0.012); });
      m.scope("panel joints", () => { for (const d of [3.4, 12.95]) box(S, s, "bodyLine", d, d + 0.01, SOLE + 0.02, 3.34, 0.0045); for (const d of [7.6, 17.1]) for (const k of [0, 0.22]) outline(S, s, "bodyLine", d + k, d + k + 0.19, 1.42, 1.7, 0.01, 0.0045); });
      m.scope("lettering", () => {
        const wide = p.textH * (p.swallow ? 0.5 : 0.62);
        letters(S, s, "inkLight", p.text, p.swallow ? 7.9 : 7.1, p.swallow ? 2.44 : 2.34, p.textH, wide, p.textH * (p.swallow ? 0.14 : 0.16), p.textH * 0.18, 0.008, 0);
        if (p.swallow) swallow(S, s, 6.1, 2.38, 0.008);
      });
      m.scope("running number", () => letters(S, s, "inkDark", p.number, 1.62, 1.31, 0.17, 0.115, 0.03, 0.024, 0.008));
    });
    // the ends reach lower than the body between them: a plate closes each step
    const step: Pt[] = [[-interp(HALF, 1.127), 1.127], [interp(HALF, 1.127), 1.127], [interp(HALF, SOLE), SOLE + 0.001], [-interp(HALF, SOLE), SOLE + 0.001]];
    for (const d of [WEDGE_JOIN, rear]) m.scope("sole step", () => m.sweep(p.body, "x", step, X(d + 0.001 * Math.sign(rear - 1 - d)), step, X(d + 0.03 * Math.sign(rear - 1 - d))));
  });
  m.scope("no 1 end", () => wedgeEnd(m, X(0), p, false, p.number.slice(-2)));
  m.scope("no 2 end", () => bluntEnd(m, X(LOCO_BODY), p, [[1.125, SCHEME.redY[0], p.body], [SCHEME.redY[0], SCHEME.redY[1], "red"], [SCHEME.redY[1], SCHEME.panelY, p.body], [SCHEME.panelY, CANTRAIL, p.panel]], p.number.slice(-2)));
  m.scope("roof", () => locoRoof(m, X, p));
  m.scope("underframe", () => {
    m.scope("solebars", () => { for (const s of [-1, 1]) block(m, "underframe", X(17.4), X(1.95), 1.02, SOLE + 0.01, ...(s > 0 ? [1.0, 1.2] : [-1.2, -1.0]) as [number, number]); });
    m.scope("floor", () => block(m, "underframe", X(17.4), X(1.95), 1.1, SOLE + 0.012, -0.99, 0.99));
    equipmentCase(m, X);
  });
  m.scope("running gear", () => { for (const [i, d] of LOCO_BOGIES.entries()) m.scope(`bogie ${i + 1}`, () => locoBogie(car, X(d))); });
}

/** The bogie centres behind the tip. */
const LOCO_BOGIES = [4.4, 4.4 + CLASS91_BOGIES];

/** The raised roof over the machine room, and the well behind it: the insulators, the breaker and the raised pantograph. */
function locoRoof(m: MeshBuilder, X: (d: number) => number, p: Paint): void {
  m.scope("machine room roof", () => {
    const sec = (w: number, y: number): Pt[] => [[-0.78, 3.66], [0.78, 3.66], [w, y], [-w, y]];
    m.sweep(p.roof, "x", sec(0.62, 3.84), X(12.3), sec(0.62, 3.84), X(4.4), false);
    m.sweep(p.roof, "x", sec(0.62, 3.68), X(12.85), sec(0.62, 3.84), X(12.3));
    m.sweep(p.roof, "x", sec(0.62, 3.84), X(4.4), sec(0.62, 3.69), X(3.85));
    for (const d of [5.2, 7.0, 8.8, 10.6]) block(m, "louvre", X(d + 1.2), X(d), 3.835, 3.852, -0.48, 0.48);
  });
  m.scope("cab roof edge", () => block(m, p.roof, X(3.66), X(3.6), 3.7, 3.795, -0.5, 0.5));
  m.scope("well", () => {
    block(m, "wellFloor", X(WELL.d[1] - 0.01), X(WELL.d[0] + 0.01), WELL.y - 0.02, WELL.y + 0.012, -1.02, 1.02);
    // the breaker and the transformer's bushing: thick ribbed cylinders lying along the well
    for (const [z, d0, d1, r] of [[0.42, 13.15, 14.05, 0.13], [-0.42, 13.25, 13.95, 0.1]] as const) {
      const y = WELL.y + 0.24;
      m.sweep("bushing", "x", ngon(10, r, 0, z, y), X(d1), ngon(10, r, 0, z, y), X(d0));
      for (const d of [d0 + 0.15, d1 - 0.15]) { block(m, "insulator", X(d + 0.05), X(d - 0.05), WELL.y, y - r * 0.8, z - 0.05, z + 0.05); m.sweep("insulator", "x", ngon(10, r + 0.03, 0, z, y), X(d + 0.04), ngon(10, r + 0.03, 0, z, y), X(d - 0.04)); }
    }
    for (const [d, z] of [[14.0, 0], [13.3, 0]] as const) insulator(m, X(d), z, WELL.y, WELL.y + 0.34, 3);
    m.rod("steel", [X(13.3), WELL.y + 0.33, 0], [X(14.0), WELL.y + 0.33, 0], 0.02, 6);
    m.rod("steel", [X(14.0), WELL.y + 0.33, 0], [X(14.45), WELL.y + 0.24, 0], 0.02, 6);
  });
  // the Brecknell Willis high-speed pantograph, its knee toward the coaches
  m.scope("pantographs", () => m.scope("pantograph", () => pantograph(m, { x: X(15.05), roof: WELL.y, hinge: 1, raised: true, lower: 1.62, upper: 1.35 })));
}

/** The equipment case between the bogies: a deep steel frame cut by rows of long slots, its ends raked. */
function equipmentCase(m: MeshBuilder, X: (d: number) => number): void {
  m.scope("equipment case", () => {
    const [d0, d1, y0, y1] = [7.35, 12.2, 0.4, 1.1];
    const poly = (g: number): Array<[number, number]> => [[X(d0 + 0.35 + g), y0 + g], [X(d1 - 0.12 - g), y0 + g], [X(d1 - g), y1 + 0.02], [X(d0 + g), y1 + 0.02]];
    m.sweep("caseDark", "z", poly(0.03), -1.17, poly(0.03), 1.17);
    for (const s of [-1, 1]) {
      const bar = (a: number, b: number, lo: number, hi: number) => block(m, "caseGrey", X(b), X(a), lo, hi, ...(s > 0 ? [1.165, 1.225] : [-1.225, -1.165]) as [number, number]);
      const columns = [8.0, 9.55, 10.6, 12.0];
      // the rails between the slots, then the posts
      for (let i = 0; i <= 4; i++) { const y = y0 + (i * (y1 - y0 - 0.075)) / 4; bar(i < 2 ? 7.75 : 7.55, 12.05, y, y + 0.075); }
      for (const d of columns) bar(d - 0.09, d + 0.09, y0 + 0.004, y1 + 0.004);
      block(m, "caseGrey", X(10.5), X(9.65), 0.72, 1.06, ...(s > 0 ? [1.2, 1.24] : [-1.24, -1.2]) as [number, number]);
      for (const d of [9.75, 10.4]) block(m, "rail", X(d + 0.03), X(d - 0.03), 0.86, 0.92, ...(s > 0 ? [1.238, 1.25] : [-1.25, -1.238]) as [number, number]);
    }
  });
}

/**
 * The Class 91's bogie at x: outside frames carried high over the axle boxes and cranked
 * down to a deep trough between the wheels, a pair of tall coil springs standing in it
 * either side of a damper, short primary coils beside each axle box, a yaw damper up to the body.
 */
function locoBogie(car: Car, x: number): void {
  const m = car.m;
  const r = 0.5, ay = r * Math.cos(Math.PI / 24), a = LOCO_WB / 2;
  m.bogie(() => {
    for (const dx of [-a, a]) m.scope("wheelset", () => car.c.wheelset(x + dx, r));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const [z0, z1] = s > 0 ? [0.93, 1.13] : [-1.13, -0.93];
        const plate = (pts: Pt[]) => m.sweep("bogie", "z", pts, z0, pts, z1);
        plate([[x - 0.72, 0.3], [x + 0.72, 0.3], [x + 0.78, 0.6], [x - 0.78, 0.6]]);
        for (const e of [-1, 1]) {
          plate([[x + e * 0.72, 0.3], [x + e * 1.27, 0.68], [x + e * 1.22, 0.96], [x + e * 0.78, 0.6]]);
          plate([[x + e * 1.27, 0.68], [x + e * (a + 0.52), 0.72], [x + e * (a + 0.52), 0.92], [x + e * 1.22, 0.96]]);
        }
      }
      for (const d of [-0.5, 0.5]) block(m, "bogie", x + d - 0.1, x + d + 0.1, 0.36, 0.56, -0.94, 0.94);
      for (const e of [-1, 1]) block(m, "bogie", x + e * (a + 0.5) - 0.05, x + e * (a + 0.5) + 0.05, 0.75, 0.89, -0.94, 0.94);
    });
    m.scope("axle boxes", () => {
      for (const s of [-1, 1]) for (const dx of [-a, a]) {
        const [z0, z1] = s > 0 ? [0.9, 1.16] : [-1.16, -0.9];
        block(m, "bogie", x + dx - 0.17, x + dx + 0.17, 0.3, 0.7, z0, z1);
        const cap = ngon(10, 0.11, 0, x + dx, ay);
        m.sweep("bufferHead", "z", cap, s > 0 ? 1.155 : -1.19, cap, s > 0 ? 1.19 : -1.155);
        for (const d of [-0.29, 0.29]) {
          coil(m, "spring", x + dx + d, s * 1.05, 0.36, 0.72, 0.085, 3, 6);
          block(m, "bogie", x + dx + d - 0.09, x + dx + d + 0.09, 0.3, 0.365, z0 + 0.02, z1 - 0.02);
        }
      }
    });
    m.scope("secondary springs", () => {
      for (const s of [-1, 1]) {
        for (const d of [-0.31, 0.31]) {
          coil(m, "spring", x + d, s * 1.05, 0.6, 1.2, 0.17, 5, 10);
          block(m, "bogie", x + d - 0.19, x + d + 0.19, 0.57, 0.64, ...(s > 0 ? [0.85, 1.24] : [-1.24, -0.85]) as [number, number]);
        }
        m.rod("rail", [x, 0.6, s * 1.1], [x, 0.9, s * 1.1], 0.045, 8);
        m.rod("bogie", [x, 0.9, s * 1.1], [x, 1.2, s * 1.1], 0.03, 8);
      }
      block(m, "bogie", x - 0.5, x + 0.5, 1.19, 1.25, -1.17, 1.17);
    });
    m.scope("dampers", () => {
      for (const s of [-1, 1]) for (const e of [-1, 1]) {
        m.rod("bufferHead", [x + e * 1.05, 1.06, s * 1.12], [x + e * 1.4, 1.0, s * 1.12], 0.055, 8);
        m.rod("rail", [x + e * 1.4, 1.0, s * 1.12], [x + e * 1.66, 0.955, s * 1.12], 0.03, 8);
        block(m, "bogie", x + e * 1.68 - 0.05, x + e * 1.68 + 0.05, 0.9, 1.0, ...(s > 0 ? [1.04, 1.16] : [-1.16, -1.04]) as [number, number]);
      }
    });
  });
}

// ---------------------------------------------------------------------------
// The Mark 4 coach

/** The Mark 4's section: the sides lean in above the waist (it was built to tilt). */
const MK4_HALF: Pt[] = [[1.05, 1.27], [1.2, 1.33], [1.6, 1.365], [1.95, 1.365], [CANTRAIL, 1.15], [3.5, 1.07], [3.62, 0.9], [3.71, 0.62], [3.76, 0.3], [TOP, 0]];
const MK4_SOLE = 1.05;
const MK4_BODY = MK4_LENGTH - 2 * WALL;
/** d behind the front wall: the plug door's leaf at each end, the window band's ends. */
const MK4_DOOR: [number, number] = [0.72, 1.6];
const MK4_BAND: [number, number] = [1.95, MK4_BODY - 1.95];
const MK4_WINDOW = [2.12, 2.92] as const;
/** Nine wide windows between two narrow ones. */
const MK4_WINDOWS: Array<[number, number]> = (() => {
  const [a, b] = [MK4_BAND[0] + 0.25, MK4_BAND[1] - 0.25];
  const small = 0.72, gap = 0.36, n = 9;
  const w = (b - a - 2 * small - (n + 1) * gap) / n;
  return [[a, a + small], ...Array.from({ length: n }, (_, i): [number, number] => { const d = a + small + gap + i * (w + gap); return [d, d + w]; }), [b - small, b]];
})();
export const MK4_WINDOW_COUNT = MK4_WINDOWS.length;

const coachBands = (p: Paint): Array<[number, number, string]> => [
  [MK4_SOLE, SCHEME.redY[0], p.body], [SCHEME.redY[0], SCHEME.redY[1], "red"], [SCHEME.redY[1], SCHEME.panelY, p.body],
  ...(p.framed ? [[SCHEME.panelY, CANTRAIL, p.body]] as Array<[number, number, string]> : [[SCHEME.panelY, CANTRAIL, p.panel]] as Array<[number, number, string]>),
  [CANTRAIL, 3.385, "cantrail"], [3.385, 3.9, p.roof],
];

const pxBox = (x0: number, x1: number, y0: number, y1: number): PxBox => [x0 * 10, (4 - y1) * 10, x1 * 10, (4 - y0) * 10];

/** A gangwayed end wall at x, facing e: its dark face, the bellows frame (a lone car's), the buckeye coupler, the end's skirts are the car's own. */
function gangwayEnd(m: MeshBuilder, e: number, x: number, lone: boolean): void {
  const B = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(x + e * a, x + e * b), Math.max(x + e * a, x + e * b), y0, y1, z0, z1);
  if (lone) {
    m.scope("gangway", () => {
      B("rubber", 0.005, WALL - 0.03, 1.12, 3.3, -0.62, -0.44);
      B("rubber", 0.005, WALL - 0.03, 1.12, 3.3, 0.44, 0.62);
      B("rubber", 0.005, WALL - 0.03, 3.14, 3.34, -0.44, 0.44);
      B("frame", 0.005, 0.03, 1.2, 3.14, -0.42, 0.42);
      B("glass", 0.03, 0.036, 2.1, 2.85, -0.24, 0.24);
    });
    m.scope("tail lamps", () => { for (const z of [-0.98, 0.98]) { B("black", 0.003, 0.03, 1.42, 1.66, z - 0.11, z + 0.11); B("lampRed", 0.03, 0.036, 1.47, 1.61, z - 0.07, z + 0.07); } });
  }
  m.scope("coupler", () => {
    B("coupler", -0.4, 0.12, 0.88, 1.0, -0.07, 0.07);
    B("coupler", 0.06, WALL - 0.01, 0.8, 1.06, -0.15, 0.15);
  });
}

/** The end's dark skirt under a door, cut away over the wheel, with its two slots. */
function endSkirt(m: MeshBuilder, X: (d: number) => number, d0: number, d1: number, d2: number, top: number): void {
  for (const s of [-1, 1]) {
    const [z0, z1] = s > 0 ? [0.9, 1.22] : [-1.22, -0.9];
    const poly: Array<[number, number]> = [[X(d0), 0.48], [X(d1), 0.48], [X(d2), top], [X(d0), top]];
    m.sweep("apron", "z", poly, z0, poly, z1);
    for (const y of [0.58, 0.82]) block(m, "caseDark", Math.min(X(d0 + (d1 - d0) * 0.2), X(d1 - (d1 - d0) * 0.15)), Math.max(X(d0 + (d1 - d0) * 0.2), X(d1 - (d1 - d0) * 0.15)), y, y + 0.07, ...(s > 0 ? [1.218, 1.226] : [-1.226, -1.218]) as [number, number]);
  }
}

/** The equipment modules between the bogies, flush under the body: one long case, its joints, hatches and a grille. */
function underCase(m: MeshBuilder, X: (d: number) => number, d0: number, d1: number, top: number): void {
  const poly: Array<[number, number]> = [[X(d0 + 0.12), 0.42], [X(d1 - 0.12), 0.42], [X(d1), top], [X(d0), top]];
  m.sweep("apron", "z", poly, -1.21, poly, 1.21);
  const n = Math.max(3, Math.round((d1 - d0) / 1.5));
  for (const s of [-1, 1]) {
    const Z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
    for (let i = 1; i < n; i++) { const x = X(d0 + ((d1 - d0) * i) / n); block(m, "caseDark", x - 0.012, x + 0.012, 0.45, top - 0.02, ...Z(1.205, 1.214)); }
    for (const [i, k] of [0.12, 0.42, 0.55, 0.86].entries()) { const x = X(d0 + (d1 - d0) * k); block(m, "caseDark", x - 0.13, x + 0.13, 0.62, 0.62 + (i % 2 ? 0.24 : 0.14), ...Z(1.205, 1.2165)); }
  }
}

function coachVolume(p: Paint): Volume {
  return { name: "body", section: sectionOf(MK4_HALF, MK4_SOLE), plan: [[WALL, 1.365], [MK4_LENGTH - WALL, 1.365]], bands: coachBands(p) };
}

/** A Mark 4 coach about x = 0; `lone` draws its gangways. */
function drawCoach(m: MeshBuilder, p: Paint, lone: boolean): void {
  const car = new Car({}, frameOf(MK4_LENGTH), m);
  const h = MK4_LENGTH / 2;
  const X = (d: number) => h - WALL - d;
  const S: Side = { m, X, half: MK4_HALF };
  // the doors in source x (0 at the rear coupling plane)
  const doors = [MK4_DOOR, [MK4_BODY - MK4_DOOR[1], MK4_BODY - MK4_DOOR[0]] as const].map(([a, b]) => pxBox(MK4_LENGTH - WALL - b, MK4_LENGTH - WALL - a, 1.13, 3.27));
  m.scope("body", () => {
    const body = car.volume(coachVolume(p), car.doorways(doors, 0.03));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
      if (p.framed) m.scope("livery", () => {
        paint(S, s, p.panel, [MK4_BAND[0] + 0.12, MK4_BAND[0]], [MK4_BAND[1] - 0.12, MK4_BAND[1]], SCHEME.panelY, SCHEME.stripY);
        for (const [a, b] of [[0.12, 0.58], [MK4_BODY - 0.58, MK4_BODY - 0.12]] as const) box(S, s, p.panel, a, b, SCHEME.panelY, 3.24);
      });
      m.scope("windows", () => MK4_WINDOWS.forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => {
        const x1 = MK4_LENGTH - WALL - a, x0 = MK4_LENGTH - WALL - b;
        car.c.window(body, s, { x0, x1, y0: MK4_WINDOW[0], y1: MK4_WINDOW[1] }, { fw: 0.045, frame: "rubber", round: 0.125, thin: true });
      })));
      for (const [i, d] of doors.entries()) m.scope(`door ${i + 1}`, () => {
        const mid = (d[0] + d[2]) / 2;
        car.openingDoor(body, s, d, [[mid - 2.7, 7.9, mid + 2.7, 17.4]], p.coachDoor, 0.03, { kind: "plug", leaves: 1, toward: i === 0 ? "low" : "high" }, () => "light", { fw: 0.045, frame: "rubber" });
        m.scope("step", () => block(m, "stepYellow", car.X(d[0] / 10 + 0.02), car.X(d[2] / 10 - 0.02), 1.02, 1.05, ...(s > 0 ? [1.2, 1.36] : [-1.36, -1.2]) as [number, number]));
      });
    });
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => {
    gangwayEnd(m, e, e * (h - WALL), lone);
    endSkirt(m, (d) => e * X(d), 0.12, 1.15, 1.75, MK4_SOLE + 0.005);
  });
  m.scope("underframe", () => underCase(m, X, 5.6, MK4_BODY - 5.6, MK4_SOLE + 0.005));
  m.scope("running gear", () => { for (const [i, e] of [1, -1].entries()) m.scope(`bogie ${i + 1}`, () => mk4Bogie(car, e * MK4_BOGIES, MK4_SOLE)); });
  m.scope("roof", () => {
    // the two air-conditioning modules' grilles at the ends, a shallow rib along the crown between them
    for (const e of [1, -1]) {
      block(m, p.roof, Math.min(e * 7.0, e * 9.6), Math.max(e * 7.0, e * 9.6), 3.7, 3.815, -0.55, 0.55);
      for (let k = 0; k < 5; k++) { const x = e * (7.3 + k * 0.46); block(m, "louvre", x - 0.09, x + 0.09, 3.81, 3.823, -0.4, 0.4); }
    }
    for (const z of [-0.5, 0.5]) block(m, "roofDark", -6.4, 6.4, 3.7, 3.755, z - 0.02, z + 0.02);
  });
}
const MK4_BOGIES = 8.0;

/**
 * The Mark 4's bogie at x: a deep cast side frame dropped between the wheels, axle boxes
 * under spring pots, an air spring on a pale saddle and a long yaw damper outside it.
 */
function mk4Bogie(car: Car, x: number, top: number): void {
  const m = car.m;
  const r = 0.457, a = 1.3, ay = r * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const dx of [-a, a]) m.scope("wheelset", () => car.c.wheelset(x + dx, r));
    for (const s of [-1, 1]) {
      const Z = (z0: number, z1: number): [number, number] => (s > 0 ? [z0, z1] : [-z1, -z0]);
      m.scope("frame", () => {
        const plate = (pts: Pt[], z0: number, z1: number) => { const z = Z(z0, z1); m.sweep("bogie", "z", pts, z[0], pts, z[1]); };
        plate([[x - 0.5, 0.36], [x + 0.5, 0.36], [x + 0.72, 0.8], [x - 0.72, 0.8]], 0.93, 1.09);
        for (const e of [-1, 1]) plate([[x + e * 0.66, 0.58], [x + e * (a + 0.32), 0.66], [x + e * (a + 0.32), 0.86], [x + e * 0.72, 0.8]], 0.93, 1.09);
      });
      m.scope("axle boxes", () => {
        for (const dx of [-a, a]) {
          block(m, "bogie", x + dx - 0.2, x + dx + 0.2, 0.31, 0.64, ...Z(0.9, 1.14));
          const cap = ngon(10, 0.12, 0, x + dx, ay);
          m.sweep("bufferHead", "z", cap, Z(1.135, 1.18)[0], cap, Z(1.135, 1.18)[1]);
          for (const d of [-0.12, 0.12]) m.prism("spring", ngon(8, 0.075, 0, x + dx + d, s * 1.02), 0.63, 0.9);
        }
      });
      m.scope("air spring", () => {
        const ring = ngon(12, 0.27, 0, x, s * 0.98);
        m.prism("rubber", ring, 0.79, 0.95);
        m.cap("rubber", ring, 0.79, false);
        block(m, "bushing", x - 0.42, x + 0.42, 0.94, top + 0.012, ...Z(0.84, 1.2));
      });
      m.scope("dampers", () => {
        m.rod("bufferHead", [x - 0.55, 0.7, s * 1.15], [x + 0.05, 0.7, s * 1.15], 0.06, 8);
        m.rod("rail", [x + 0.05, 0.7, s * 1.15], [x + 0.6, 0.7, s * 1.15], 0.035, 8);
        for (const d of [-0.52, 0.57]) block(m, "bogie", x + d - 0.05, x + d + 0.05, 0.62, 0.78, ...Z(1.08, 1.17));
      });
    }
    m.scope("cross beam", () => { block(m, "bogie", x - 0.3, x + 0.3, 0.45, 0.7, -0.94, 0.94); });
  });
}

// ---------------------------------------------------------------------------
// The driving van trailer

const DVT_BODY = MK4_DVT_LENGTH - TIP - WALL;
const DVT_BOGIES: [number, number] = [3.55, DVT_BODY - 3.05];
/** The luggage doors with their windows, and the guard's window (d spans); alike on both sides. */
const DVT_DOORS: Array<[number, number]> = [[6.5, 8.4], [11.35, 13.25]];

function dvtVolume(p: Paint): Volume {
  const S = (d: number) => MK4_DVT_LENGTH - TIP - d;
  return { name: "body", section: sectionOf(HALF, 1.125), plan: [[WALL, 1.365], [S(WEDGE_JOIN), 1.365]], bands: roofBands(p, 1.125) };
}

/** The Mark 4 driving van trailer about x = 0, its cab at +X. */
function drawDvt(m: MeshBuilder, p: Paint): void {
  const car = new Car({}, frameOf(MK4_DVT_LENGTH), m);
  const X = (d: number) => MK4_DVT_LENGTH / 2 - TIP - d;
  const S: Side = { m, X, half: HALF };
  m.scope("body", () => {
    car.volume(dvtVolume(p));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
      cabCarPaint(S, s, p, DVT_BODY - 0.006, 14.3);
      m.scope("cab door", () => crewDoor(S, s, 2.6, 3.3, 1.42, 3.32, "seamLine"));
      m.scope("crew door", () => crewDoor(S, s, 17.05, 17.63, 1.3, 3.32, "seamLine"));
      for (const [i, [a, b]] of DVT_DOORS.entries()) m.scope(`van door ${i + 1}`, () => {
        outline(S, s, "seamLine", a, b, 1.2, 3.3, 0.016, 0.009);
        box(S, s, "rubber", (a + b) / 2 - 0.36, (a + b) / 2 + 0.36, 2.2, 2.98, 0.012);
        box(S, s, "glass", (a + b) / 2 - 0.31, (a + b) / 2 + 0.31, 2.25, 2.93, 0.017);
        box(S, s, "recess", b - 0.2, b - 0.1, 2.3, 2.55, 0.012);
        // the door's running rail
        box(S, s, "recess", b + 0.02, b + 1.0, 2.03, 2.07, 0.012);
      });
      m.scope("guard's window", () => { box(S, s, "rubber", 15.45, 16.2, 2.2, 2.98, 0.012); box(S, s, "glass", 15.5, 16.15, 2.25, 2.93, 0.017); });
      m.scope("lettering", () => letters(S, s, "inkLight", p.text, 9.9, p.swallow ? 2.6 : 2.4, p.swallow ? 0.24 : 0.5, p.swallow ? 0.15 : 0.34, p.swallow ? 0.024 : 0.06, p.swallow ? 0.032 : 0.065, 0.008));
      m.scope("running number", () => letters(S, s, "inkDark", p.dvt, 1.75, 1.3, 0.17, 0.115, 0.03, 0.024, 0.008));
    });
  });
  m.scope("cab end", () => wedgeEnd(m, X(0), p, true, p.dvt.slice(-3)));
  m.scope("inner end", () => { gangwayEnd(m, -1, X(DVT_BODY), false); endSkirt(m, (d) => X(DVT_BODY - d), 0.12, 0.85, 1.25, 1.13); });
  m.scope("underframe", () => {
    underCase(m, X, DVT_BOGIES[0] + 2.0, DVT_BOGIES[1] - 1.95, 1.13);
    m.scope("cab step", () => { for (const s of [-1, 1]) block(m, "caseDark", X(3.3), X(2.6), 1.02, 1.06, ...(s > 0 ? [1.1, 1.36] : [-1.36, -1.1]) as [number, number]); });
  });
  m.scope("running gear", () => { for (const [i, d] of DVT_BOGIES.entries()) m.scope(`bogie ${i + 1}`, () => mk4Bogie(car, X(d), 1.125)); });
  m.scope("roof", () => {
    // the pale domed housing behind the cab, the ventilators along the van
    const pod = (k: number): Pt[] => [[-0.55, 0], [0.55, 0], [0.5, 0.6], [0.28, 1], [-0.28, 1], [-0.5, 0.6]].map(([z, y]): Pt => [z! * (0.7 + 0.3 * k), 3.7 + y! * 0.24 * k]);
    const at = [[4.9, 0.45], [5.15, 0.9], [5.6, 1], [6.0, 0.9], [6.25, 0.45]] as const;
    at.slice(1).forEach(([d, k], i) => { const [d0, k0] = at[i]!; m.sweep("dvtPod", "x", pod(k), X(d), pod(k0), X(d0), i === 0 || i === 3); });
    m.scope("aerial", () => m.prism("black", ngon(8, 0.16, 0, X(3.0), 0), 3.77, 3.85));
    for (const d of [8.6, 12.4, 15.6]) block(m, "roofDark", X(d + 0.3), X(d - 0.3), 3.72, 3.83, -0.28, 0.28);
  });
}

// ---------------------------------------------------------------------------
// The train

export interface Ic225Slot { kind: "loco" | "coach" | "dvt"; lo: number; hi: number }

/** An n-car train, front first: the Class 91 with its No 1 end leading, the coaches, the driving van trailer turned. */
export function ic225Train(n: number): Ic225Slot[] {
  const kinds = Array.from({ length: n }, (_, k): Ic225Slot["kind"] => (k === 0 ? "loco" : k === n - 1 ? "dvt" : "coach"));
  const len = { loco: CLASS91_LENGTH, coach: MK4_LENGTH, dvt: MK4_DVT_LENGTH };
  let hi = kinds.reduce((t, k) => t + len[k], 0) / 2;
  return kinds.map((kind) => { const lo = hi - len[kind]; const slot = { kind, lo, hi }; hi = lo; return slot; });
}

const GANGWAY: Array<[number, number]> = [[-0.6, 1.14], [0.6, 1.14], [0.6, 3.32], [-0.6, 3.32]];
/** No gangway reaches the locomotive: the bellows shrinks to the cables round the coupler. */
const CABLES: Array<[number, number]> = [[-0.12, 0.84], [0.12, 0.84], [0.12, 1.04], [-0.12, 1.04]];

const joints = (slots: readonly Ic225Slot[]): CoupledJoint[] => slots.slice(0, -1).map((s, k) => ({ front: s.lo + (k === 0 ? 0.1 : WALL), rear: s.lo - WALL, profile: k === 0 ? CABLES : GANGWAY }));

export function ic225(unit: Ic225Unit, cars: number, livery: Ic225Livery): MeshBuilder {
  const m = builder(livery);
  const p = PAINTS[livery];
  if (unit === "endCar") { drawLoco(m, p); return m; }
  if (unit === "middleCar") { drawCoach(m, p, true); return m; }
  const slots = ic225Train(cars);
  const draws = slots.map((s, k) => () => m.scope(`car ${k + 1}`, () => {
    const cx = (s.lo + s.hi) / 2;
    const at = (draw: () => void) => m.moved(([x, y, z]: Vec3) => [x + cx, y, z], draw);
    if (s.kind === "loco") at(() => drawLoco(m, p));
    else if (s.kind === "coach") at(() => drawCoach(m, p, false));
    else m.turned(cx, () => at(() => drawDvt(m, p)));
  }));
  coupledTrain(m, draws, slots.slice(0, -1).map((s) => s.lo), COUPLER_Y, joints(slots), 10);
  return m;
}

// ---------------------------------------------------------------------------
// The distant model

const lodPalette = (livery: Ic225Livery): Record<string, MaterialSpec> => {
  const p: Record<string, MaterialSpec> = { ...DMU_PALETTE, ...PALETTE, ...PAINTS[livery].palette };
  // the black gangway ends, from afar
  return { ...p, endDark: p.rubber! };
};

const lodTable = (half: readonly Pt[], y0: number): Pt[] => [[y0, interp(half, y0)], [1.6, 1.365], [2.1, half === HALF ? 1.365 : 1.35], [CANTRAIL, interp(half, CANTRAIL)], [3.62, interp(half, 3.62)], [TOP, 0.25]];
const lodSides = (p: Paint, y0: number): LodBand[] => [[y0, SCHEME.redY[0], p.body], [SCHEME.redY[0], SCHEME.panelY, "red"], [SCHEME.panelY, CANTRAIL, p.panel], [CANTRAIL, TOP, p.roof]];

/** A raked car's body: the wedge ahead, `rear` its other end. */
function wedgeLod(p: Paint, length: number, rear: UnitBody["rear"], windows: UnitBody["windows"]): UnitBody {
  const X = (d: number) => length / 2 - TIP - d;
  const tip = WEDGE.filter(([y]) => y < 3.36).concat([[3.6, 1.72], [TOP, WEDGE_JOIN]]);
  const front = noseEnd({ e: 1, xTip: X(0), profile: tip, half: lodTable(HALF, 1.125), corner: [[1.125, 0.28], [CANTRAIL, 0.2], [TOP, 0.05]], cornerDepth: [[1.125, 0.5], [TOP, 0.3]], rows: [1.125, TOP] },
    [[1.125, 1.57, "warning"], [1.57, 1.88, "bandBlack"], [1.88, 2.68, "warning"], [2.68, 3.35, LOD_GLASS], [3.35, TOP, p.dome]]);
  return {
    y0: 1.125, hw: lodTable(HALF, 1.125), side: lodSides(p, 1.125), roof: p.roof, front, rear,
    cabs: [{ x0: X(3.75), x1: X(0), side: [[1.125, 1.57, p.body], [1.57, 1.88, p.lampSide], [1.88, 2.69, p.body], [2.69, CANTRAIL, p.dark], [CANTRAIL, TOP, p.dome]] }],
    ...(windows ? { windows } : {}),
  };
}

const locoLod = (p: Paint): UnitBody => {
  const X = (d: number) => CLASS91_LENGTH / 2 - TIP - d;
  return wedgeLod(p, CLASS91_LENGTH, { tip: [[1.125, X(LOCO_FACE)]], paint: [[1.125, 2.69, "warning"], [2.69, 3.35, LOD_GLASS], [3.35, TOP, p.roof]] }, undefined);
};
const dvtLod = (p: Paint): UnitBody => {
  const X = (d: number) => MK4_DVT_LENGTH / 2 - TIP - d;
  return wedgeLod(p, MK4_DVT_LENGTH, { tip: [[1.125, X(DVT_BODY)]], paint: [[1.125, TOP, "endDark"]] }, undefined);
};
const coachLod = (p: Paint): UnitBody => {
  const x = MK4_LENGTH / 2 - WALL;
  const end = (e: number) => ({ tip: [[MK4_SOLE, e * x]] as Array<[number, number]>, paint: [[MK4_SOLE, TOP, "endDark"]] as LodBand[] });
  return {
    y0: MK4_SOLE, hw: lodTable(MK4_HALF, MK4_SOLE), side: lodSides(p, MK4_SOLE), roof: p.roof, front: end(1), rear: end(-1),
    windows: [{ u: [x - MK4_WINDOWS[MK4_WINDOWS.length - 1]![1], x - MK4_WINDOWS[0]![0]], y: [MK4_WINDOW[0], MK4_WINDOW[1]], mat: LOD_GLASS }],
  };
};

/** A car's running gear and equipment about cx, `turned` end for end. */
function lodParts(kind: Ic225Slot["kind"], p: Paint, cx: number, turned: boolean, section?: number): LodPart[] {
  const len = kind === "loco" ? CLASS91_LENGTH : kind === "dvt" ? MK4_DVT_LENGTH : MK4_LENGTH;
  const T = (d: number) => cx + (turned ? -1 : 1) * (len / 2 - (kind === "coach" ? WALL : TIP) - d);
  const [centres, half, under] = kind === "loco" ? [LOCO_BOGIES, LOCO_WB / 2 + 0.5, [7.4, 12.2]]
    : kind === "dvt" ? [DVT_BOGIES, 1.3 + 0.457, [DVT_BOGIES[0] + 2, DVT_BOGIES[1] - 2]]
    : [[MK4_BODY / 2 - MK4_BOGIES, MK4_BODY / 2 + MK4_BOGIES], 1.3 + 0.457, [5.6, MK4_BODY - 5.6]];
  return [
    ...bogieParts(centres.map((d) => (section === undefined ? [T(d), half] as const : [T(d), half, section] as const)), 1.15),
    underPart(T(under[0]!), T(under[1]!), 0.42, 1.15, 1.2, 50, section, "apron"),
    ...(kind === "loco" ? [roofPart(p.roof, T(3.9), T(12.8), 0.78, 0.6, 3.66, 3.84, section)] : []),
  ];
}

export function ic225Lod(unit: Ic225Unit, cars: number, livery: Ic225Livery): MeshBuilder {
  const p = PAINTS[livery];
  const palette = lodPalette(livery);
  const bodyOf = { loco: locoLod, coach: coachLod, dvt: dvtLod };
  if (unit !== "train") {
    const kind = unit === "endCar" ? "loco" : "coach";
    return fitUnit({ palette, bodies: [bodyOf[kind](p)], parts: lodParts(kind, p, 0, false) }, 100);
  }
  const slots = ic225Train(cars);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: joints(slots).map((j, i) => ({ sections: [i, i + 1] as [number, number], front: j.front, rear: j.rear, profile: j.profile })),
    maxBendDeg: 10,
  };
  const bodies = slots.map((s, k): UnitBody => {
    const cx = (s.lo + s.hi) / 2;
    const b = shiftBody(bodyOf[s.kind](p), cx);
    const body = s.kind === "dvt" ? turnBody(b, cx) : b;
    const hide = (e: UnitEnd, on: boolean): UnitEnd => (on ? { ...e, hidden: true } : e);
    return { ...body, front: hide(body.front, k > 0), rear: hide(body.rear, k > 0 && k < slots.length - 1), section: k };
  });
  return fitUnit({ palette, bodies, parts: slots.flatMap((s, k) => lodParts(s.kind, p, (s.lo + s.hi) / 2, s.kind === "dvt", k)), sections }, Math.min(500, 100 * slots.length));
}
