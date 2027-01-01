// The cab front of the DB class 472: an almost flat glass-fibre face under a low arched brow, its edges sharp,
// the cab's sides running in toward it over 0.7 m; the big pane, the destination blind, two lamps at the foot
// of the coloured panel, the third lamp on the brow between two small horn grilles; under a crease the apron
// leans back, and the coupler's opening is cut up through its whole height.
//
// Measured with one set of cameras solved on five photographs together (assets/db-472/SOURCES.md: the 1975
// front, 472 528 twice, 472 001 and 472 026; mean error 1.2 - 2.6 cm): lamps 0.986 m either side at 1.93 m,
// the panel 2.34 m wide from 1.737 to 3.593 m, the opening 1.51 m wide up to 1.508 m, the apron's foot at
// 0.833 m and 0.17 m behind the crease, the third lamp at 3.744 m.
// Heights above the rail, d metres behind the tip (the crease), lat viewer's right positive.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { NOSE_HOLE, type CabNose, type NoseQuery } from "./cabNose.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { oval, rounded } from "./atWestbahnKissPaint.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

/** The body's section: half width, skirt bottom, sill, belly, the gutter (shoulder) and the crown. */
export const DB472_BODY = { W: 1.51, B: 0.833, A: 1.14, Y: 1.2, S: 3.28, C: 3.8 } as const;
/** The roof over the gutter, [z, y]: the round flank up to the edge of the flat grey top. */
export const DB472_ROOF: readonly Pt[] = [[1.485, 3.38], [1.42, 3.465], [1.32, 3.535], [1.1, 3.6], [0.85, 3.66], [0.6, 3.715], [0.3, 3.77]];
/** Where the coloured flank ends and the grey top begins. */
export const ROOF_EDGE = 3.6;
/** The face's join with the body, just ahead of the cab door, and the coupler's head ahead of the tip. */
export const JOIN = 0.7, REACH = 0.3;
/** The traffic red's foot: grey, then a white band up to this height. */
export const WHITE: Pt = [DB472_BODY.A, 1.314];

const OPENING = { hw: 0.757, top: 1.508 } as const;
/** The opening's back wall, just ahead of the body's own front end. */
const WALL = 0.66;
const LAMP = { lat: 0.986, y: 1.93, r: 0.122 } as const;
const PANE = { hw: 0.776, y: [2.44, 3.166] as Pt, r: 0.09 } as const;
const RUBBER = { hw: 0.828, y: [2.392, 3.218] as Pt, r: 0.13 } as const;
const BLIND = { hw: 0.571, y: [3.305, 3.499] as Pt } as const;

/** The panel's outline grown by `g`: round at the foot, a flat top 1.06 m wide falling to round shoulders. */
function panel(g: number): Pt[] {
  const r = 0.2 + g, right: Pt[] = [];
  for (let k = 0; k <= 4; k++) { const a = (k / 4) * (Math.PI / 2); right.push([0.971 + r * Math.sin(a), 1.937 - r * Math.cos(a)]); }
  for (let k = 0; k <= 4; k++) { const a = (k / 4) * 1.27; right.push([0.971 + r * Math.cos(a), 3.248 + r * Math.sin(a)]); }
  right.push([0.6, 3.575 + g], [0.48, 3.593 + g]);
  return [...right, ...Array.from({ length: right.length }, (_, i): Pt => { const p = right[right.length - 1 - i]!; return [-p[0], p[1]]; })];
}

const disc = (r: number, n: number): Pt[] => oval([0, 0], r, r, n);
/** Fans a convex outline out into triangles moved to (lat, y). */
const fan = (p: readonly Pt[], lat: number, y: number): Pt[] => p.slice(1, -1).flatMap((q, i): Pt[] => [p[0]!, q, p[i + 2]!]).map(([u, v]): Pt => [u + lat, v + y]);
/** A ring between two outlines of equal length. */
const ring = (a: readonly Pt[], b: readonly Pt[]): Pt[] => a.flatMap((p, i): Pt[] => { const j = (i + 1) % a.length; return [p, a[j]!, b[j]!, p, b[j]!, b[i]!]; });
const plate = (w: number, h: number, r: number): Pt[] => rounded(-w / 2, w / 2, -h / 2, h / 2, r);

function lamps(m: MeshBuilder, n: CabNose): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right lamp" : "left lamp", () => {
    n.plate("lampRim", s * LAMP.lat, LAMP.y, disc(LAMP.r, 18), 0.035, 0.07);
    // the red tail lens is the narrow ring round the clear one
    n.plate("lampTail", s * LAMP.lat, LAMP.y, disc(LAMP.r * 0.77, 18), 0.039, 0.01);
    n.plate("lampHead", s * LAMP.lat, LAMP.y, disc(LAMP.r * 0.66, 18), 0.044, 0.01);
  });
  // the third lamp stands on the brow's edge, its drum reaching back over the roof
  m.scope("top lamp", () => {
    const at = { lat: 0, y: 3.62 };
    n.plate("body", 0, 3.744, disc(0.118, 18), 0.03, 0.3, at);
    n.plate("lampRim", 0, 3.744, disc(0.122, 18), 0.055, 0.05, at);
    n.plate("lampHead", 0, 3.744, disc(0.092, 18), 0.061, 0.01, at);
  });
  for (const s of [-1, 1]) m.scope("horn grille", () => {
    const at = { lat: s * 0.246, y: 3.62 };
    n.plate("grilleRim", s * 0.246, 3.694, disc(0.068, 12), 0.012, 0.05, at);
    n.plate("hornMesh", s * 0.246, 3.694, disc(0.054, 12), 0.016, 0.01, at);
    for (const k of [-0.027, 0, 0.027]) n.plate("grilleRim", s * 0.246, 3.694 + k, [[-0.045, -0.005], [0.045, -0.005], [0.045, 0.005], [-0.045, 0.005]], 0.019, 0.004, at);
  });
  // the round fitting at the panel's upper corner, on the viewer's right only
  m.scope("round fitting", () => {
    n.plate("speakerRim", LAMP.lat, 3.34, disc(0.1, 16), 0.012, 0.03);
    n.plate("grille", LAMP.lat, 3.34, disc(0.068, 16), 0.016, 0.01);
  });
}

function marks(m: MeshBuilder, n: CabNose, red: boolean): void {
  const text = (mat: string, t: string, lat: number, y: number, h: number, w: number, k: number, proud: number): void => {
    const gap = w * 0.3, width = strokeWidth(t, w, gap);
    n.decal(mat, strokeText(t, lat - width / 2, y, h, w, gap, false, h * k), proud);
  };
  m.scope("emblem", () => {
    if (red) {
      const y = 1.95;
      n.decal("dbWhite", fan(plate(0.31, 0.22, 0.03), 0, y), 0.005);
      n.decal("dbRed", ring(plate(0.31, 0.22, 0.03), plate(0.265, 0.175, 0.015)).map(([u, v]): Pt => [u, v + y]), 0.009);
      text("dbRed", "DB", 0, y - 0.058, 0.116, 0.088, 0.2, 0.009);
    } else {
      const y = 2.085;
      n.decal("dbWhite", ring(plate(0.46, 0.335, 0.1), plate(0.438, 0.313, 0.09)).map(([u, v]): Pt => [u, v + y]), 0.006);
      n.decal("dbWhite", fan(plate(0.355, 0.235, 0.05), 0, y), 0.006);
      n.decal("panel", ring(plate(0.305, 0.185, 0.03), plate(0.28, 0.16, 0.02)).map(([u, v]): Pt => [u, v + y]), 0.01);
      text("panel", "DB", 0, y - 0.055, 0.11, 0.095, 0.24, 0.01);
    }
  });
  m.scope("destination", () => {
    if (red) {
      text("ledText", "S11", -0.42, 3.35, 0.11, 0.055, 0.16, 0.008);
      text("ledText", "Blankenese", 0.13, 3.35, 0.11, 0.054, 0.15, 0.008);
    } else {
      n.decal("sGreen", fan(rounded(-0.53, -0.29, 3.33, 3.475, 0.015), 0, 0), 0.007);
      text("dbWhite", "S31", -0.41, 3.358, 0.09, 0.05, 0.16, 0.011);
      text("ink", "ALTONA", 0.13, 3.352, 0.1, 0.062, 0.13, 0.008);
    }
  });
  m.scope("wiper", () => {
    const bar = (a: Pt, b: Pt, w: number): Pt[] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (-(b[1] - a[1]) / l) * w, v = ((b[0] - a[0]) / l) * w; return [[a[0] - u, a[1] - v], [b[0] - u, b[1] - v], [b[0] + u, b[1] + v], [a[0] - u, a[1] - v], [b[0] + u, b[1] + v], [a[0] + u, a[1] + v]]; };
    for (const q of [-0.08, 0.17]) n.plate(red ? "rubberB" : "chrome", q, 3.262, disc(0.026, 8), 0.035, 0.05);
    n.decal(red ? "rubberB" : "chrome", [...bar([-0.08, 3.262], [0.34, 3.09], 0.012), ...bar([0.16, 3.262], [0.3, 3.12], 0.007)], 0.034);
    n.decal("rubberB", bar([0.1, 3.128], [0.6, 3.04], 0.012), 0.026);
  });
}

/** The opening under the face: its lining, the roller bar, the Scharfenberg head with cone and cup, the lever and hoses. */
function opening(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, X = (d: number): number => e * (n.s.xTip - d);
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("opening", () => {
    const { hw, top } = OPENING;
    // the lining follows the apron's lean: side plates from the skin back to the wall, the ceiling over them
    for (const s of [-1, 1]) {
      const z = s * (hw + 0.012);
      const q: Vec3[] = [[X(0.2), 0.62, z], [X(0.205), DB472_BODY.B, z], [X(0.032), top + 0.006, z], [X(WALL), top + 0.006, z], [X(WALL), 0.62, z]];
      m.slab("lining", q, [0, 0, s * 0.02]);
    }
    box("lining", 0.032, WALL, top + 0.004, top + 0.03, -hw - 0.03, hw + 0.03);
    box("lining", WALL, WALL + 0.02, 0.5, top + 0.004, -hw - 0.03, hw + 0.03);
    // ribs on the wall behind
    for (const z of [-0.5, 0.5]) box("under", WALL - 0.05, WALL, 0.5, top, z - 0.04, z + 0.04);
    box("under", WALL - 0.1, WALL, 1.22, 1.3, -hw, hw);
  });
  m.scope("bottom", () => {
    // the underside on both sides of the opening
    for (const s of [-1, 1]) {
      const q = [[0.21, OPENING.hw + 0.03], [0.225, 1.29], [0.3, 1.34], [0.66, 1.47], [JOIN + 0.1, 1.49], [JOIN + 0.1, OPENING.hw + 0.03]].map(([d, z]): Vec3 => [X(d!), DB472_BODY.B + 0.003, s * z!]);
      m.slab("under", q, [0, 0.02, 0]);
    }
  });
  const cy = 0.97;
  m.scope("coupler", () => {
    // the roller bar over the head: a long middle roll and two short ones on brackets
    for (const [a, b] of [[-0.24, 0.24], [0.3, 0.48], [-0.48, -0.3]] as Pt[]) m.rod("steelC", [X(-0.06), 1.262, a], [X(-0.06), 1.262, b], 0.055, 10);
    m.rod("under", [X(-0.06), 1.262, -0.3], [X(-0.06), 1.262, 0.3], 0.025, 6);
    for (const s of [-1, 1]) { box("steelD", -0.06, 0.5, 1.12, 1.17, ...side(s, 0.2, 0.26)); box("steelD", -0.07, -0.04, 1.12, 1.25, ...side(s, 0.245, 0.295)); }
    // the draw bar and the head
    box("steelD", 0.0, WALL, cy - 0.08, cy + 0.08, -0.09, 0.09);
    box("steelD", -0.14, 0.02, cy - 0.13, cy + 0.13, -0.17, 0.17);
    const face: Pt[] = [[-0.25, cy - 0.12], [-0.21, cy - 0.16], [0.21, cy - 0.16], [0.25, cy - 0.12], [0.25, cy + 0.12], [0.21, cy + 0.16], [-0.21, cy + 0.16], [-0.25, cy + 0.12]];
    m.sweep("steelC", "x", face, Math.min(X(-0.14), X(-0.215)), face, Math.max(X(-0.14), X(-0.215)));
    // seen from ahead: the cone on the left, the cup on the right; the cone's tip is the coupling plane
    const z = e * 0.12;
    m.rod("steelD", [X(-0.2), cy, z], [X(-0.235), cy, z], 0.095, 12);
    m.rod("steelC", [X(-0.235), cy, z], [X(-REACH), cy, z], 0.05, 10);
    m.rod("steelD", [X(-0.2), cy, -z], [X(-0.2275), cy, -z], 0.105, 12);
    m.rod("grille", [X(-0.21), cy, -z], [X(-0.231), cy, -z], 0.085, 12);
    for (const k of [-0.13, 0.13]) m.rod("steelD", [X(-0.2), cy + k, 0], [X(-0.24), cy + k, 0], 0.02, 6);
    // the uncoupling lever
    m.rod("chrome", [X(-0.19), cy - 0.15, e * 0.02], [X(-0.24), cy - 0.34, e * 0.2], 0.014, 5);
  });
  m.scope("hoses", () => {
    const loop = (z0: number, z1: number, low: number, d: number, r: number): void => {
      const p = Array.from({ length: 8 }, (_, k): Vec3 => { const t = k / 7, q = 2 * t - 1, u = q * q; return [X(d + 0.25 * t), low + (0.86 - low) * u * u, e * (z0 + (z1 - z0) * t)]; });
      for (let k = 0; k + 1 < p.length; k++) m.rod("hose", p[k]!, p[k + 1]!, r, 5);
    };
    loop(-0.29, -0.66, 0.36, -0.08, 0.02);
    loop(-0.24, -0.5, 0.46, -0.05, 0.016);
    loop(0.29, 0.62, 0.4, -0.05, 0.02);
  });
  // what hangs under the apron: the beam across, the two sand boxes, the pipes
  m.scope("under the cab", () => {
    box("under", 0.5, 0.64, 0.56, 0.83, -1.05, 1.05);
    for (const s of [-1, 1]) {
      box("under", 0.3, 0.5, 0.66, 0.83, ...side(s, 0.84, 0.92));
      m.rod("box", [X(0.4), 0.83, s * 1.06], [X(0.4), 0.5, s * 1.06], 0.085, 10);
      m.rod("under", [X(0.46), 0.5, s * 1.0], [X(0.74), 0.2, s * 0.78], 0.018, 5);
    }
  });
}

/** The car's short number at the apron's foot ("2 528" of 472 528-9): each car's own, so drawn with its fittings, d behind the tip. */
export function frontNumber(m: MeshBuilder, X: (d: number) => number, red: boolean, number: string): void {
  const e = Math.sign(X(0) - X(1));
  const at = ([lat, y]: Pt): Vec3 => [X((0.17 * (1.515 - y)) / (1.515 - DB472_BODY.B) + 0.045 * (lat / 1.3) * (lat / 1.3) - 0.006), y, -e * lat];
  m.scope("front number", () => m.facets(red ? "dbWhite" : "ink", strokeText(`2 ${number.slice(4, 7)}`, -1.22, red ? 0.9 : 1.0, 0.06, 0.036, 0.011, false, 0.01).map(at), [e, -0.2, 0]));
}

/** The cab face in a livery. */
export function db472Face(red: boolean): SeriesCabFace {
  const W = DB472_BODY.W;
  return {
    dJoin: JOIN, dSide: 0.66, reach: REACH, first: 4.0, roofFrom: 9, cols: [4, 1, 1, 1], tolerance: 0.006, rowCrossings: true, openBottom: true,
    // the apron leaning back under the crease, the face, the brow rolling over into the nearly flat roof
    profile: [[DB472_BODY.B, 0.17], [1.515, 0], [1.737, 0.002], [3.593, 0.105], [3.69, 0.125], [3.745, 0.16], [3.785, 0.24], [DB472_BODY.C, JOIN]],
    corner: [[DB472_BODY.B, 0.035], [3.69, 0.035], [DB472_BODY.C, 0.001]], bulge: 0.045,
    // the cab's sides running in: the flat front 2.65 - 2.71 m wide, its upper corners cut out of the roof's own curve
    planInset: [[DB472_BODY.B, 0.156], [1.515, 0.169], [3.28, 0.184], [3.38, W - 0.025 - 1.324], [3.465, 1.42 - 1.324], [3.535, 0], [DB472_BODY.C, 0]],
    rows: [DB472_BODY.B, WHITE[0], WHITE[1], 1.515, 1.737, 2.1, 2.6, 3.0, 3.28, 3.38, 3.465, 3.535, 3.6, 3.66, 3.69, 3.715, 3.745, 3.77, 3.785, DB472_BODY.C],
    bands: () => (red ? [[0, WHITE[0], "skirtG"], [WHITE[0], WHITE[1], "stripe"], [WHITE[1], 9, "body"]] : [[0, 9, "body"]]),
    wrap: true,
    fields: [{ mat: red ? "rubberB" : "panelLine", pts: panel(red ? 0.006 : 0.018) }, { mat: "panel", pts: panel(0) }],
    masks: [{ lat: [-RUBBER.hw, RUBBER.hw], y: RUBBER.y, r: RUBBER.r, mat: "rubberB" }, { lat: [-BLIND.hw - 0.022, BLIND.hw + 0.022], y: [BLIND.y[0] - 0.022, BLIND.y[1] + 0.022], r: 0.06, mat: red ? "rubberB" : "blindRim" }],
    panes: [{ lat: [-PANE.hw, PANE.hw], y: PANE.y, r: PANE.r }, { lat: [-BLIND.hw, BLIND.hw], y: BLIND.y, r: 0.045, mat: red ? "display" : "blind" }],
    layers: [{ mat: NOSE_HOLE, name: "opening", where: { face: true, y: [0, OPENING.top] }, inside: (q: NoseQuery) => Math.abs(q.lat) <= OPENING.hw && q.y <= OPENING.top }],
    fittings: (m, n) => { lamps(m, n); marks(m, n, red); opening(m, n); },
    lod: { profile: [[DB472_BODY.B, 0.1], [1.515, 0], [3.69, 0.125], [DB472_BODY.C, 0.4]], corner: [[DB472_BODY.B, 0.17], [DB472_BODY.C, 0.1]], cornerDepth: [[DB472_BODY.B, 0.66], [DB472_BODY.C, 0.3]], rows: [DB472_BODY.B, 1.515, 3.56, DB472_BODY.C] },
    lodGlass: { hw: 0.82, y: PANE.y },
    lodBands: [...(red ? [[0, WHITE[0], "skirtG"], [WHITE[0], WHITE[1], "stripe"], [WHITE[1], 1.737, "body"]] as const : [[0, 1.737, "body"]] as const), [1.737, 3.5, "panel"], [3.5, 9, "body"]],
    lodPaint: [{ lat: [-OPENING.hw, OPENING.hw], y: [DB472_BODY.B, OPENING.top], mat: "lining" }],
  };
}
