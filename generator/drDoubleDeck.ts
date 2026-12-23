// The DR double-deck coach (Waggonbau Goerlitz single coach, from 1974) in the
// cream and dark red "Hauptstadtanstrich" the DR introduced for Berlin's 750th
// anniversary in 1987, the colours of the Berlin S-Bahn: one parametric design,
// `variant` coach and drivingTrailer (the DBmq with its upright cab at x = 0). The
// places along the coach began as the vlakosimdb drawing's (dr_sds_b, dr_sds_s; 0.1 m a
// pixel); heights, roof, paint, doors, windows, fittings and both ends are the
// photographs', measured by one projective fit of the Calau and Dresden pictures
// (assets/dr-sbahn-berlin/SOURCES.md). The ends and the bogie are drDoubleDeckFace.ts.
// See docs/models/german-coaches.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Ring } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { coachWindow } from "./coachCabin.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { endName, sideName, sides } from "./csdCoaches.ts";
import { doubleDeckLod } from "./lodTrams.ts";
import type { PxBox } from "./germanCoachParts.ts";
import { boxPoly, inset, outline, patch, rounded } from "./dbDostoParts.ts";
import { CAB_JOIN, drawDbmqCab, drawEnd, END_JOIN, goerlitzBogie, PAINT } from "./drDoubleDeckFace.ts";

export type DrDoubleDeckVariant = "coach" | "drivingTrailer";

export const DR_DOUBLE_DECK_PARAMS: readonly ParamSpec[] = [
  {
    name: "variant",
    title: "Variant",
    default: "coach",
    values: [
      { value: "coach", title: "Coach" },
      { value: "drivingTrailer", title: "Driving trailer" },
    ],
  },
];

/** Running numbers (UIC, DR country code 50, check digit valid). */
export const DR_DOUBLE_DECK_NUMBERS: Record<DrDoubleDeckVariant, { number: string; source: string }> = {
  coach: { number: "50 50 26-17 052-0", source: "illustrative; no legible photograph of a coach in this livery" },
  drivingTrailer: { number: "50 50 86-17 104-6", source: "illustrative; the photographed DBmq (Calau 1997) carries no legible number" },
};

const H = 5;
/** Upright sides to the eave, the upper deck's straight slope, a round roof: the photographs' outline, 8 % wider as the 3.0 m body is. */
const HALF: Pt[] = [[1.5, 0.5], [1.5, PAINT.eave], [1.16, 3.98], [1.075, 4.15], [0.965, 4.29], [0.83, 4.41], [0.67, 4.495], [0.46, 4.56], [0.2, 4.593], [0, PAINT.top]];
const SECTION: Pt[] = [...HALF, ...[...HALF].reverse().slice(1).map(([z, y]): Pt => [-z, y])];

const at = (x0: number, x1: number, y0: number, y1: number): Box => ({ x0, y0, x1, y1 });
/** Six windows a deck, the first close behind the low-x door. */
const row = (y0: number, y1: number): Box[] => Array.from({ length: 6 }, (_, k): Box => at(8.63 + 1.664 * k, 9.83 + 1.664 * k, y0, y1));
const UPPER = row(3.29, 3.89), LOWER = row(1.165, 2.025);
interface Door { box: Box; lights: Box[]; canopy: Box; rail: [number, number] }
const DOORS: Door[] = [
  { box: at(6.7, 8.4, 0.5, 2.6), lights: [at(6.9, 7.4, 1.59, 2.5), at(7.7, 8.2, 1.59, 2.5)], canopy: at(6.02, 8.97, 2.63, 2.85), rail: [5.95, 9.92] },
  { box: at(18.6, 20.3, 0.5, 2.6), lights: [at(18.8, 19.3, 1.59, 2.5), at(19.6, 20.1, 1.59, 2.5)], canopy: at(17.93, 20.88, 2.63, 2.85), rail: [16.85, 20.8] },
];
const E: [number, number] = [2.08, 2.94];
/** The end sections' windows on side s: the driving trailer's low-x one stands behind its cab, and its small one is on the +z side only. */
const endWindows = (cab: boolean, s: number): Array<{ box: Box; frosted?: boolean }> => [
  { box: cab ? at(2.65, 3.5, ...E) : at(2.3, 3.5, ...E) },
  { box: at(23.5, 24.7, ...E) },
  ...(cab && s < 0 ? [] : [{ box: at(25.3, 26.1, ...E), frosted: true }]),
];
const CAB_WINDOWS: Box[] = [at(0.7, 1.19, 2.235, 3.08), at(1.3, 1.78, 2.235, 3.08)];
const BOGIES = [3.5, 23.5];

const PALETTE: Record<string, MaterialSpec> = {
  darkRed: { color: "#7a1a20", roughness: 0.55 },
  shade: { color: "#4e1518", roughness: 0.65 },
  cream: { color: "#e3d8b2", roughness: 0.55 },
  roof: { color: "#cdc3a3", roughness: 0.7 },
  sole: { color: "#3f4443", roughness: 0.75 },
  orange: { color: "#c8641c", roughness: 0.55 },
  orangeShade: { color: "#7d3c14", roughness: 0.7 },
  cabGlass: { color: "#2d3b3b", metallic: 0.2, roughness: 0.15, glass: true },
  glass: { color: "#3b4745", metallic: 0.2, roughness: 0.15, glass: true },
  frosted: { color: "#a9b1ae", roughness: 0.4, glass: true },
  trimShade: { color: "#877e63", roughness: 0.7 },
  trim: { color: "#b7ad8c", metallic: 0.1, roughness: 0.5 },
  wire: { color: "#a5ad98", roughness: 0.6 },
  warning: { color: "#e3b81f", roughness: 0.6 },
  lampHead: { color: "#f6eecb", roughness: 0.2, lamp: { role: "head" } },
  lampRed: { color: "#a8161c", roughness: 0.3, lamp: { role: "tail" } },
  lampRim: { color: "#d9cfac", roughness: 0.5 },
  buffer: { color: "#495053", roughness: 0.8 },
  belly: { color: "#2b2c2b", roughness: 0.9 },
  bogie: { color: "#3b3833", roughness: 0.85 },
  bogieLight: { color: "#524d44", roughness: 0.8 },
  spring: { color: "#625c50", metallic: 0.1, roughness: 0.7 },
  steel: { color: "#6b6964", metallic: 0.2, roughness: 0.6 },
  wheel: { color: "#4a4742", metallic: 0.1, roughness: 0.7 },
  marking: { color: "#e3d8b2", roughness: 0.5 },
};

const BANDS: Array<[number, number, string]> = [
  [0.5, 0.7, "sole"], [0.7, 0.77, "cream"], [0.77, PAINT.split, "darkRed"], [PAINT.split, PAINT.band0, "cream"],
  [PAINT.band0, PAINT.eave, "darkRed"], [PAINT.eave, PAINT.top, "roof"],
];
/** The body's end walls: the cab's (0.3) or the coach's (0.2) at low x, 26.8 at high x. */
const HIGH = 26.8;

/** The body between its two ends (drDoubleDeckFace.ts), the floor dropped between the bogies. */
function drBody(cab: boolean): Volume {
  const a = cab ? 0.3 + CAB_JOIN : 0.2 + END_JOIN, b = HIGH - END_JOIN;
  return {
    name: "body", section: SECTION, plan: [[a, 1.5], [b, 1.5]],
    bottom: [[a, PAINT.floor], [5.8, PAINT.floor], [6.1, 0.5], [20.7, 0.5], [21.0, PAINT.floor], [b, PAINT.floor]],
    bands: BANDS,
  };
}

const toPx = (b: Box): PxBox => [b.x0 * 10, (H - b.y1) * 10, b.x1 * 10, (H - b.y0) * 10];

/** The same coach from afar (docs/models/lod.md): the double-deck adapter of lodTrams.ts. */
export function drDoubleDeckLod(params?: ParamValues): MeshBuilder {
  const cab = resolveParams(DR_DOUBLE_DECK_PARAMS, params).variant === "drivingTrailer";
  const start = cab ? 0.3 : 0.2;
  const half: Pt[] = [[1.5, 0.5], [1.5, PAINT.eave], [0.7, PAINT.top]];
  const body: Volume = {
    ...drBody(cab), section: [...half, ...[...half].reverse().map(([z, y]): Pt => [-z, y])], plan: [[start, 1.5], [HIGH, 1.5]],
    bottom: [[start, PAINT.floor], [5.8, PAINT.floor], [6.1, 0.5], [20.7, 0.5], [21.0, PAINT.floor], [HIGH, PAINT.floor]],
    bands: [[0.5, PAINT.split, "darkRed"], [PAINT.split, PAINT.band0, "cream"], ...BANDS.slice(4)],
  };
  return doubleDeckLod({
    palette: PALETTE, centre: 13.5, body, floor: PAINT.floor, canvas: H,
    windows: [...UPPER, ...LOWER, ...endWindows(cab, 1).filter((w) => !w.frosted).map((w) => w.box), ...(cab ? CAB_WINDOWS : [])].map(toPx),
    doors: DOORS.map((d) => ({ box: toPx(at(d.box.x0, d.box.x1, d.box.y0, PAINT.split)), mat: "darkRed" })),
    ...(cab ? { windscreen: { box: [2.6, 19.2, 27.4, 27.6] as PxBox, end: -1 } } : {}),
    bogies: BOGIES.map((x) => ({ x, top: PAINT.floor })),
    equipment: { x: [[8.7, 18.3]], y0: 0.24 },
  });
}

/** A framed window laid on the skin: black rubber with round corners, the pane, and (`bar`) the light rail of its drop light and the light edge over it. */
function framed(c: Coach, v: Volume, s: number, b: Box, opts: { bar?: number; mat?: string; r?: number; rim?: number }): void {
  const m = c.m;
  const r = opts.r ?? 0.1, rim = opts.rim ?? 0.045;
  const g = inset(b, rim);
  m.scope("frame", () => patch(c, v, "rubber", s, rounded(b, r, 3), 0.002));
  m.scope("glass", () => patch(c, v, opts.mat ?? "glass", s, rounded(g, Math.max(0.02, r - rim), 3), 0.005));
  coachWindow(c, s, g);
  const bar = opts.bar;
  if (bar === undefined) return;
  m.scope("drop light", () => {
    c.sidePanel(v, "trim", s, at(g.x0 - 0.005, g.x1 + 0.005, bar - 0.025, bar + 0.025), 0.018, 0.017);
    patch(c, v, "trim", s, boxPoly(at(g.x0 + 0.05, g.x1 - 0.05, g.y1 - 0.045, g.y1 - 0.015)), 0.008);
  });
}

/** The DR's winged wheel in three bars a side, painted dark red about source x `x`. */
function emblem(c: Coach, v: Volume, s: number, x: number): void {
  // [outer foot, outer head, inner foot, inner head] offsets, foot, head
  const bars: Array<[number, number, number, number, number, number]> = [[1.3, 1.41, 0.3, 0.41, 2.75, 2.835], [0.95, 1.05, 0.2, 0.3, 2.59, 2.675], [0.55, 0.65, 0.1, 0.2, 2.43, 2.515]];
  for (const q of [-1, 1])
    for (const [o0, o1, i0, i1, y0, y1] of bars) patch(c, v, "darkRed", s, [[x + q * o0, y0], [x + q * o1, y1], [x + q * i1, y1], [x + q * i0, y0]], 0.004);
  patch(c, v, "darkRed", s, boxPoly(at(x - 0.022, x + 0.022, 2.21, 2.76)), 0.004);
}

/** The lines along the foot: the grey sole and the cream line climb over the bogies at both ends. */
function footPaint(c: Coach, v: Volume, s: number): void {
  const a = v.plan[0]![0], b = v.plan[1]![0];
  for (const [end, x] of [[a, (u: number) => u], [b, (u: number) => 26.8 - u]] as Array<[number, (u: number) => number]>) {
    const e = x(end);
    const q = (mat: string, pts: Pt[], proud: number) => patch(c, v, mat, s, pts.map(([u, y]): Pt => [x(u), y]), proud);
    q("sole", [[e, 1.0], [5.8, 1.0], [5.88, PAINT.line0], [e, PAINT.line0]], 0.003);
    q("sole", [[5.8, 1.0], [6.1, 0.5], [6.19, 0.5], [6.19, 0.7], [5.88, PAINT.line0]], 0.003);
    q("cream", [[e, PAINT.line0], [5.88, PAINT.line0], [5.935, PAINT.line1], [e, PAINT.line1]], 0.003);
    q("cream", [[5.88, PAINT.line0], [6.19, 0.7], [6.25, 0.77], [5.935, PAINT.line1]], 0.003);
  }
}

/** The roof panel lifted off for the tank and machinery under it: x0..x1, a lip at both ends, its bolts along the foot; the lip `back` (0 low x, 1 high) is the open, dark one. */
function roofHatch(c: Coach, x0: number, x1: number, back: number): void {
  const m = c.m;
  const arc = (y0: number, off: number, crown = 0.008): Pt[] => {
    const right = HALF.filter(([, y]) => y > y0 + 1e-6);
    const i = HALF.length - right.length;
    const [za, ya] = HALF[i - 1]!, [zb, yb] = HALF[i]!;
    const foot: Pt = [za + ((y0 - ya) / (yb - ya)) * (zb - za), y0];
    // proud on the shoulders, down to a skim over the crown: the roof's height stays
    const up = [foot, ...right].map(([z, y]): Pt => [z + off * Math.min(1, z / 0.5), y + Math.min(off, crown)]);
    return [...up, ...[...up].reverse().slice(1).map(([z, y]): Pt => [-z, y])];
  };
  const ring = (y0: number, off: number, inner = -0.02, crown = 0.008): Ring => [...arc(y0, off, crown), ...arc(y0, inner).reverse()];
  m.scope("panel", () => { const r = ring(4.2, 0.018); m.sweep("roof", "x", r, c.X(x0), r, c.X(x1)); });
  for (const [i, x] of [x0, x1].entries())
    m.scope(`lip ${i + 1}`, () => { const r = ring(4.17, 0.026, -0.013, 0.0115); m.sweep(i === back ? "seam" : "trimShade", "x", r, c.X(x) - 0.022, r, c.X(x) + 0.022); });
  m.scope("bolts", () => {
    for (const s of sides) {
      const n = 7, step = (x1 - x0 - 0.5) / (n - 1);
      const p = (x: number, d: number): [number, number, number] => [c.X(x), 4.262, s * (0.968 + d)];
      m.rod("belly", p(x0 + 0.2, 0.03), p(x1 - 0.2, 0.03), 0.013, 4);
      for (let k = 0; k < n; k++) block(m, "belly", c.X(x0 + 0.25 + k * step) - 0.045, c.X(x0 + 0.25 + k * step) + 0.045, 4.235, 4.29, ...side(s, 0.95, 1.025));
    }
  });
}

export function drDoubleDeck(params?: ParamValues): MeshBuilder {
  const variant = resolveParams(DR_DOUBLE_DECK_PARAMS, params).variant as DrDoubleDeckVariant;
  const cab = variant === "drivingTrailer";
  const c = new Coach(PALETTE, 13.5);
  const m = c.m;
  const start = cab ? 0.3 : 0.2;
  const body = drBody(cab);
  // the side as it runs on over the ends' own surfaces, for the panels that reach them
  const whole: Volume = { ...body, plan: [[start, 1.5], [HIGH, 1.5]] };
  // the doors open through doorways, so an open one shows the interior (doors.ts)
  body.openings = sides.flatMap((s) => DOORS.map((d) => c.doorOpening(s, d.box)));
  m.scope("body", () => {
    c.volume(body);
    for (const s of sides)
      m.scope(sideName(s), () => {
        m.scope("foot lines", () => footPaint(c, body, s));
        m.scope("upper deck", () => UPPER.forEach((w, i) => m.scope(`window ${i + 1}`, () => framed(c, body, s, w, { r: 0.07, rim: 0.035 }))));
        m.scope("window rail", () => c.sidePanel(body, "trim", s, at(8.38, 18.4, 3.915, 3.94), 0.025, 0.03));
        m.scope("lower deck", () => LOWER.forEach((w, i) => m.scope(`window ${i + 1}`, () => framed(c, body, s, w, { bar: 1.71 }))));
        m.scope("end sections", () =>
          endWindows(cab, s).forEach((w, i) => m.scope(`window ${i + 1}`, () => framed(c, body, s, w.box, { bar: 2.62, r: 0.12, ...(w.frosted ? { mat: "frosted" } : {}) }))),
        );
        if (cab) {
          m.scope("cab", () => CAB_WINDOWS.forEach((w, i) => m.scope(`window ${i + 1}`, () => framed(c, whole, s, w, { r: 0.13, rim: 0.04 }))));
          m.scope("cab rain rail", () => c.sidePanel(whole, "darkRed", s, at(0.68, 2.05, 3.135, 3.165), 0.045, 0.05));
        }
        DOORS.forEach((d, i) =>
          m.scope(`door ${i + 1}`, () => {
            const mid = (d.box.x0 + d.box.x1) / 2;
            // two leaves in the body's own paint, hung outside on the rail in the canopy, each with one narrow light
            c.door(body, s, d.box, "bands", {
              opens: { kind: "plug", leaves: 2 },
              leafWork: (clip) =>
                d.lights.forEach((l, k) => {
                  const w = clip(l);
                  if (!w || w.x1 - w.x0 < 0.4) return;
                  m.scope(`window ${k + 1}`, () => {
                    m.scope("frame", () => patch(c, body, "rubber", s, rounded(w, 0.09, 3), 0.0135));
                    m.scope("glass", () => patch(c, body, "glass", s, rounded(inset(w, 0.045), 0.05, 3), 0.0165));
                  });
                  const hx = mid + (k ? 0.075 : -0.075);
                  m.scope(`handle ${k + 1}`, () => {
                    c.sidePanel(body, "cream", s, at(hx - 0.018, hx + 0.018, 1.36, 1.6), 0.045, 0.03);
                    c.sidePanel(body, "cream", s, at(hx - 0.03, hx + 0.03, 1.83, 1.9), 0.03, 0.018);
                  });
                }),
            });
            m.scope("canopy", () => c.sidePanel(body, "cream", s, d.canopy, 0.045, 0.055));
            // the box stands 0.15 m off in truth; the loading gauge leaves 0.05 m, so its shadow is painted
            m.scope("canopy shadow", () => {
              const k = d.canopy;
              patch(c, body, "trimShade", s, boxPoly(at(k.x0 + 0.03, k.x1 - 0.03, k.y0 - 0.026, k.y0 + 0.004)), 0.0125);
              patch(c, body, "trimShade", s, boxPoly(at(k.x0 + 0.02, k.x0 + 0.05, k.y0 + 0.02, k.y1 - 0.02)), 0.048);
              patch(c, body, "trimShade", s, boxPoly(at(k.x1 - 0.05, k.x1 - 0.02, k.y0 + 0.02, k.y1 - 0.02)), 0.048);
            });
            m.scope("door rail", () => c.sidePanel(body, "trimShade", s, at(d.rail[0], d.rail[1], 2.88, 2.91), 0.04, 0.045));
            // the step board under the leaves
            m.scope("step", () => block(m, "underframe", c.X(d.box.x0 - 0.1), c.X(d.box.x1 + 0.1), 0.42, 0.495, ...side(s, 1.2, 1.515)));
          }),
        );
        m.scope("hatch", () => m.scope("outline", () => outline(c, body, "shade", s, cab ? at(23.6, 24.6, 1.3, 1.7) : at(2.4, 3.4, 1.3, 1.7), 0.012, 0.004)));
        m.scope("emblem", () => emblem(c, body, s, 13.45));
        if (cab && s > 0)
          m.scope("grille", () => {
            const g = at(0.92, 1.76, 3.36, 3.93);
            patch(c, whole, "trim", s, boxPoly(g), 0.004);
            patch(c, whole, "seam", s, boxPoly(inset(g, 0.035)), 0.008);
            for (let k = 0; k < 9; k++) patch(c, whole, "trim", s, boxPoly(at(g.x0 + 0.04, g.x1 - 0.04, g.y0 + 0.055 + k * 0.054, g.y0 + 0.075 + k * 0.054)), 0.012);
          });
        if (!cab) m.scope("handrails", () => [6.45, 8.52, 18.42, 20.55].forEach((x) => c.handrail(body, s, x, 0.95, 1.9)));
        m.scope("running number", () => c.inscription(body, s, 13.6, [{ text: DR_DOUBLE_DECK_NUMBERS[variant].number, y: 0.87, h: 0.11 }], 0.006, "marking"));
        m.scope("data panels", () => {
          for (const [a, b] of [[10.6, 10.75], [11.35, 11.6], [11.75, 12.02]] as const) patch(c, body, "marking", s, boxPoly(at(13.6 + s * (a - 13.6) - (b - a) / 2, 13.6 + s * (a - 13.6) + (b - a) / 2, 0.86, 1.0)), 0.005);
        });
      });
    m.scope("roof hatches", () => {
      m.scope("hatch 1", () => roofHatch(c, cab ? 1.85 : 2.3, cab ? 4.6 : 4.8, 1));
      m.scope("hatch 2", () => roofHatch(c, 22.2, 24.7, 0));
    });
  });
  for (const e of [-1, 1])
    m.scope(endName(e), () => {
      if (cab && e < 0) drawDbmqCab(c, body, e, start, 0);
      else drawEnd(c, body, whole, e, e > 0 ? HIGH : start, e > 0 ? 27.0 : 0);
    });
  m.scope("underframe", () => {
    // the dark belly under the dropped deck, drawn in toward its foot, its ends sloping
    const belly = (dx: number): Ring => [[-1.47 + dx, 0.498], [-1.28 + dx, 0.24], [1.28 - dx, 0.24], [1.47 - dx, 0.498]];
    m.sweep("belly", "x", belly(0), c.X(8.75), belly(0), c.X(18.25));
    for (const [a, b] of [[6.35, 8.75], [18.25, 20.45]] as const) block(m, "belly", c.X(a), c.X(b), 0.3, 0.498, -1.15, 1.15);
    for (const [a, b] of [[0.8, 5.75], [21.05, 26.0]] as const) block(m, "underframe", c.X(a), c.X(b), 0.86, 0.998, -1.3, 1.3);
    // the end walls of the well the bogie turns in
    for (const [a, b] of [[6.12, 6.35], [20.45, 20.68]] as const) block(m, "belly", c.X(a), c.X(b), 0.36, 0.498, -1.4, 1.4);
    // the dark walls down to the dropped floor
    for (const x of [(u: number) => u, (u: number) => 26.8 - u]) m.sweep("sole", "z", ([[5.74, 0.985], [5.79, 0.999], [6.093, 0.495], [6.03, 0.495]] as Pt[]).map(([u, y]): Pt => [c.X(x(u)), y]), -1.49, ([[5.74, 0.985], [5.79, 0.999], [6.093, 0.495], [6.03, 0.495]] as Pt[]).map(([u, y]): Pt => [c.X(x(u)), y]), 1.49);
    for (const s of sides) {
      // the skirt's foot at the corners ahead of the bogies
      for (const [x, d] of [[start, 1], [HIGH, -1]] as const) {
        const q: Pt[] = [[c.X(x + d * 0.17), 0.999], [c.X(x + d * 0.62), 0.999], [c.X(x + d * 0.4), 0.86], [c.X(x + d * 0.17), 0.86]];
        const [z0, z1] = side(s, 1.4, 1.496);
        m.sweep("sole", "z", q, z0, q, z1);
      }
    }
  });
  m.scope("running gear", () => BOGIES.forEach((x, i) => m.scope(`bogie ${i + 1}`, () => goerlitzBogie(c, x))));
  return m;
}
