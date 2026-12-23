// The CP / Fertagus series 3500's cars behind the nose (cp3500Nose.ts): the section that changes along
// the car, the glazed bands of both decks, the paint, the equipment doors and louvres that differ from
// side to side, the roof's air intakes, the pantograph well, the underframe and the bogies.
//
// Measured with the nose's cameras (docs/models/cp-3500.md): on the photographs the motor car's body is
// about 22 m long and a trailer's 21 m at the scale of the published 1.3 m doors, shorter than the
// lengths this model keeps, so positions behind the cab are spread along the car (at most 1.15 and 1.24
// times) while doors, heights and the glass's height keep their size.
// d runs from the car's leading coupling plane (a trailer's: the end beside its motor car), heights
// above the rail; side +1 is the right of a car running nose first.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { edgeAt } from "./seriesCab.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { BODY, JOIN, RED_FRONT, ROOF } from "./cp3500Nose.ts";
import { areaOf, between, curve, cutCell, fit, line, rect, type Field, type Fitted } from "./atWestbahnKissPaint.ts";

type At = (d: number) => number;

// ---------------------------------------------------------------------------
// the layout

export const END_LENGTH = 25.6;
export const MID_LENGTH = 26.4;
/** The coupling gap at a car's inner ends. */
export const GAP = 0.25;
/** The doors, d, their sill and head: 1.3 m wide on the motor car, 1.8 m on the trailer. */
export const END_DOORS: readonly Pt[] = [[5.85, 7.15], [18.8, 20.1]];
export const MID_DOORS: readonly Pt[] = [[2.65, 4.45], [21.95, 23.75]];
export const DOOR_Y: Pt = [1.02, 3.04];
/** The glazed bands of both decks, one strip each between the doors: d with their frames, the lower one's heights. */
export const END_BAND: Pt = [8.45, 17.6];
export const MID_BAND: Pt = [5.6, 20.8];
export const LOWER_Y: Pt = [1.13, 1.96];
/** The framed window behind the motor car's second door. */
export const END_WINDOW: Pt = [20.85, 22.25];
export const END_WINDOW_Y: Pt = [2.03, 2.8];
/** The bogies' middles on both cars; half the wheelbase; the wheels' radius; the skirt cut open this far each way. */
export const END_BOGIES: Pt = [3.2, 22.4];
export const MID_BOGIES: Pt = [3.55, 22.85];
export const BOGIE = { half: 1.2, r: 0.46 } as const;
const REACH = BOGIE.half + BOGIE.r + 0.25;
/** The pantograph's well over the motor car's inner end: where the full roof starts to fall, where it has fallen, the well's floor, the pantograph. */
export const WELL = { from: 17.5, to: 18.7, C: 3.76, pantograph: 21.3 } as const;

const lengthOf = (end: boolean): number => (end ? END_LENGTH : MID_LENGTH);
const bandOf = (end: boolean): Pt => (end ? END_BAND : MID_BAND);
const doorsOf = (end: boolean): readonly Pt[] => (end ? END_DOORS : MID_DOORS);
const trucksOf = (end: boolean): Pt => (end ? END_BOGIES : MID_BOGIES);

// ---------------------------------------------------------------------------
// the section

const STEP = 0.025;
/**
 * The body the kit lofts, reshaped: upright sides to the gutter over the doors and to the foot of the
 * upper deck's glass between them, both leaning in from there to one straight edge under the roof; the
 * motor car's roof falls to the pantograph's well.
 */
export function cp3500Body(b: SliceBody, end: boolean): SliceBody {
  const d0 = end ? JOIN : GAP, band = bandOf(end), [a, e]: [number, number] = [band[0] - d0, band[1] - d0];
  const low: readonly Pt[] = [0, 0.35, 0.68, 1].map((t): Pt => [WELL.from - d0 + (WELL.to - WELL.from) * t, BODY.C - (BODY.C - WELL.C) * (1 - Math.cos((t * Math.PI) / 2))]);
  const crown = (d: number): number => (end && d > low[0]![0] ? edgeAt(low, d) : BODY.C);
  const cuts = trucksOf(end).flatMap((t) => [t - REACH - 0.001, t - REACH, t + REACH, t + REACH + 0.001]).map((d) => Math.round((d - d0) * 1000) / 1000);
  const stations = [0, b.length, ...cuts, a - STEP, a, e, e + STEP, ...(end ? low.map((p) => p[0]) : [])].filter((d) => d >= 0 && d <= b.length);
  const k = (d: number): number => (crown(d) - 3.73) / (BODY.C - 3.73);
  return {
    ...b, C: crown,
    S: (d) => (d <= a - STEP || d >= e + STEP ? BODY.gutter : d < a ? BODY.glassFoot + ((a - d) / STEP) * (BODY.gutter - BODY.glassFoot) : d > e ? BODY.glassFoot + ((d - e) / STEP) * (BODY.gutter - BODY.glassFoot) : BODY.glassFoot),
    arcProfile: (d) => ROOF.map(([z, y]): Pt => [z, y <= 3.73 ? y : 3.73 + (y - 3.73) * k(d)]),
    stations: [...new Set(stations)].sort((p, q) => p - q),
  };
}

const SIDE_LOW: readonly Pt[] = [[BODY.B, BODY.W], [BODY.A, BODY.W], [BODY.Y, BODY.W]];
const ROOF_YZ: readonly Pt[] = [...ROOF.map(([z, y]): Pt => [y, z]), [BODY.C, 0.01]];
/** The half section beside the doors and between them, [y, z]. */
const BY_DOORS: readonly Pt[] = [...SIDE_LOW, [BODY.gutter, BODY.W], ...ROOF_YZ];
const BY_GLASS: readonly Pt[] = [...SIDE_LOW, [BODY.glassFoot, BODY.W], ...ROOF_YZ];
const facing = (sec: readonly Pt[], i: number): Pt => { const [y0, z0] = sec[i]!, [y1, z1] = sec[i + 1]!, l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
/** The offset at fold i that keeps paint on both its facets joined. */
const foldAt = (sec: readonly Pt[], i: number): Pt => {
  const a = facing(sec, Math.max(0, i - 1)), b = facing(sec, Math.min(sec.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** Fields laid `proud` off side s from d0 to d1 up to `top`, cut where the side folds and where the section changes; the body's own paint stays where none lies. */
function lay(m: MeshBuilder, X: At, s: number, end: boolean, fields: readonly Fitted[], d0: number, d1: number, top: number, proud: number): void {
  const found = new Map<string, Vec3[]>(), [a, e] = bandOf(end);
  const zones: Array<[number, number, readonly Pt[]]> = [[d0, Math.min(d1, a - STEP), BY_DOORS], [Math.max(d0, a), Math.min(d1, e), BY_GLASS], [Math.max(d0, e + STEP), d1, BY_DOORS]];
  for (const [p, q, sec] of zones) {
    if (q - p < 1e-6) continue;
    for (let i = 0; i + 1 < sec.length; i++) {
      const y0 = sec[i]![0], z0 = sec[i]![1], y1 = sec[i + 1]![0], z1 = sec[i + 1]![1];
      if (y0 > top) break;
      const n0 = foldAt(sec, i), n1 = foldAt(sec, i + 1);
      const at = ([d, y]: Pt): Vec3 => {
        const k = (y - y0) / (y1 - y0);
        return [X(d), y + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
      };
      cutCell(rect(p, q, y0, y1), fields, "", (mat, poly) => {
        if (mat === "") return;
        const list = found.get(mat) ?? [];
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
        found.set(mat, list);
      });
    }
  }
  for (const [mat, list] of found) for (let i = 0; i < list.length; i += 3) m.facets(mat, [list[i]!, list[i + 1]!, list[i + 2]!], [0, 0.5, s]);
}
const one = (mat: string, ...polys: Pt[][]): Field => ({ mat, parts: polys });

// ---------------------------------------------------------------------------
// the paint

/** The stripe under the roof: white, red, white. */
const STRIPE = { white0: 3.52, red0: 3.562, red1: 3.69, white1: 3.73 } as const;
/** The red line behind the cab, its rear edge (its front edge is the nose's RED_FRONT), and the white one's, [d, y]: from the foot up over the gutter into the stripe. */
const RED_REAR: readonly Pt[] = [[1.95, 0.99], [2.68, 1.44], [3.5, 1.93], [4.15, 2.24], [4.95, 2.59], [5.88, 2.95], [6.5, 3.18], [7.1, 3.38], [7.6, 3.5], [8.05, 3.55], [8.4, STRIPE.red0]];
const WHITE_REAR: readonly Pt[] = [[2.07, 0.99], [2.8, 1.39], [3.65, 1.89], [4.27, 2.18], [5.07, 2.53], [6.02, 2.89], [6.66, 3.12], [7.24, 3.31], [7.7, 3.44], [8.1, 3.505], [8.44, STRIPE.white0]];
/** The blue cab roof's foot and its end behind the intakes. */
const CAB_ROOF = { foot: 3.82, to: 7.62 } as const;

/** The upper deck's glass: one strip in its frame, narrow joints between the panes, a small opening pane at each end. */
function upperGlass(end: boolean): Field[] {
  const [a, e] = bandOf(end), [p, q] = [a + 0.1, e - 0.1], [y0, y1] = [BODY.glassFoot + 0.075, 3.455];
  const small: Pt[] = [[p + 0.06, p + 0.98], [q - 0.98, q - 0.06]];
  const n = end ? 5 : 9, w = (q - p - 2.1) / n;
  const ring = ([u, v]: Pt): Pt[][] => { const r = rect(u, v, 3.16, 3.41); return line([...r, r[0]!], 0.028); };
  return [
    one("frameBrown", ...small.flatMap(ring)),
    one("jointG", ...Array.from({ length: n + 1 }, (_, i) => rect(p + 1.05 + i * w - 0.009, p + 1.05 + i * w + 0.009, y0, y1))),
    one("bandGlass", rect(p, q, y0, y1)),
    one("frameBrown", rect(a, e, BODY.glassFoot + 0.004, STRIPE.white0 - 0.004)),
  ];
}

/** The paint of one side, front to rear. */
export function sidePaint(end: boolean): Field[] {
  const f: Field[] = [], L = lengthOf(end), rear = L - GAP;
  f.push(one("", ...doorsOf(end).map(([a, b]) => rect(a - 0.003, b + 0.003, BODY.B, DOOR_Y[1] + 0.003))));
  if (end) {
    const front = curve(RED_FRONT, 2), back = curve(RED_REAR, 2), white = curve(WHITE_REAR, 2), lead = JOIN - 0.01;
    f.push(one("red", ...between(front, back), rect(8.3, rear, STRIPE.red0, STRIPE.red1)));
    f.push(one("white", ...between(back, white), rect(8.4, rear, STRIPE.white0, STRIPE.red0), rect(7.6, rear, STRIPE.red1, STRIPE.white1)));
    // the white cab: before the line, over the gutter to the blue roof's foot, ending behind the intakes
    f.push(one("white", ...between(front, front.map((p): Pt => [Math.min(lead, p[0]), p[1]])), rect(lead, CAB_ROOF.to, 3.6, CAB_ROOF.foot)));
    f.push(one("blue", rect(lead, CAB_ROOF.to, CAB_ROOF.foot, BODY.C + 0.01)));
  } else {
    f.push(one("red", rect(GAP, rear, STRIPE.red0, STRIPE.red1)));
    f.push(one("white", rect(GAP, rear, STRIPE.white0, STRIPE.white1)));
  }
  f.push(...upperGlass(end));
  // the canted panels over the doors
  f.push(one("blue", rect(0, bandOf(end)[0] - STEP, BODY.gutter, STRIPE.white0), rect(bandOf(end)[1] + STEP, L, BODY.gutter, STRIPE.white0)));
  return f;
}

// ---------------------------------------------------------------------------
// what stands on the sides

/** An equipment door: a joint round it, one or two upright grilles in it. */
const hatch = (d0: number, d1: number, y0: number, y1: number): Pt[][] => { const r = rect(d0, d1, y0, y1); return line([...r, r[0]!], 0.014); };
/** Upright slots across a grille. */
const slots = (d0: number, d1: number, y0: number, y1: number, n: number): Pt[][] => Array.from({ length: n }, (_, i) => { const w = (d1 - d0) / n; return rect(d0 + (i + 0.28) * w, d0 + (i + 0.72) * w, y0, y1); });
const levels = (d0: number, d1: number, y0: number, y1: number, n: number): Pt[][] => Array.from({ length: n }, (_, i) => { const h = (y1 - y0) / n; return rect(d0, d1, y0 + (i + 0.3) * h, y0 + (i + 0.72) * h); });

/** A corrugated shutter let down before a cooler, its roller over it, standing off the side; the paint behind the cab runs on across it (`painted`). */
function shutter(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, painted: boolean): void {
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))], z = BODY.W + 0.034;
  m.scope("shutter", () => {
    // its edges
    block(m, "seam", ...span(d0, d1), y0, y1, ...side(s, BODY.W - 0.01, BODY.W + 0.032));
    const n = Math.round((d1 - d0) / 0.12), w = (d1 - d0) / n, f: Field[] = [];
    if (painted) {
      const back = curve(RED_REAR, 2), white = curve(WHITE_REAR, 2);
      f.push(one("red", ...between(curve(RED_FRONT, 2), back)), one("white", ...between(back, white)), one("blue", ...between(white, white.map((p): Pt => [12, p[1]]))));
    }
    f.push(one(mat === "blueShade" ? "gutter" : "ribShade", ...Array.from({ length: n }, (_, i) => rect(d0 + (i + 0.4) * w, d0 + (i + 0.6) * w, y0 + 0.02, y1))));
    cutCell(rect(d0 + 0.004, d1 - 0.004, y0 + 0.004, y1 - 0.004), fit(f), mat, (mt, poly) => {
      for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) m.facets(mt, [poly[0]!, poly[k]!, poly[k + 1]!].map(([d, y]): Vec3 => [X(d), y, s * z]), [0, 0, s]);
    });
    m.rod(mat, [X(d0 + 0.03), y1 + 0.05, s * (BODY.W + 0.022)], [X(d1 - 0.03), y1 + 0.05, s * (BODY.W + 0.022)], 0.036, 6);
  });
}

function sideFittings(m: MeshBuilder, X: At, s: number, right: boolean, end: boolean, number: string): void {
  const L = lengthOf(end), W = BODY.W;
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const put = (fields: Field[], proud = 0.0075): void => lay(m, X, s, end, fit(fields), end ? JOIN : GAP, L - GAP, 3.2, proud);
  const [a, e] = bandOf(end);
  // the gutters over the doors, a lamp over each, the steps folded up under them
  m.scope("gutters", () => {
    const g = (p: number, q: number): void => m.rod("gutter", [X(p), BODY.gutter + 0.012, s * (W + 0.012)], [X(q), BODY.gutter + 0.012, s * (W + 0.012)], 0.026, 6);
    g(end ? 1.95 : GAP + 0.05, a - 0.1);
    g(e + 0.1, L - GAP - 0.05);
  });
  m.scope("door lamps", () => { for (const [p, q] of doorsOf(end)) block(m, "doorLamp", ...span((p + q) / 2 - 0.05, (p + q) / 2 + 0.05), 3.08, 3.17, ...side(s, W - 0.01, W + 0.035)); });
  m.scope("steps", () => {
    for (const [p, q] of doorsOf(end)) {
      block(m, "stepG", ...span(p + 0.02, q - 0.02), 0.7, 0.935, ...side(s, W - 0.02, W + 0.018));
      block(m, "slot", ...span(p + 0.06, q - 0.06), 0.745, 0.765, ...side(s, W + 0.01, W + 0.022));
    }
  });
  // the lower deck's strip: joints between its panes, an opening pane at each end and a small window over each end
  m.scope("lower strip", () => {
    const [p, q] = [a + 0.05, e - 0.05], n = end ? 5 : 9, w = (q - p - 2.0) / n;
    const ring = (u: number, v: number): Pt[][] => { const r = rect(u, v, 1.62, 1.85); return line([...r, r[0]!], 0.028); };
    put([one("frameBrown", ...ring(p + 0.08, p + 0.96), ...ring(q - 0.96, q - 0.08)), one("jointG", ...Array.from({ length: n + 1 }, (_, i) => rect(p + 1.0 + i * w - 0.009, p + 1.0 + i * w + 0.009, LOWER_Y[0] + 0.05, LOWER_Y[1] - 0.05)))], 0.015);
    for (const [u, v] of [[a + 0.06, a + 1.16], [e - 1.16, e - 0.06]] as Pt[]) put([one("bandGlass", rect(u + 0.05, v - 0.05, 2.0, 2.15)), one("frameBrown", rect(u, v, 1.963, 2.19))]);
    // the reservation notice and the loading joint under the strip
    put([one("frameW", rect(a + 2.1, a + 2.24, 1.03, 1.1))]);
  });
  m.scope("skirt", () => {
    const n = end ? 5 : 8, p = doorsOf(end)[0]![1] + 0.1, q = doorsOf(end)[1]![0] - 0.1, w = (q - p) / n;
    put([one("skirtJoint", ...Array.from({ length: n - 1 }, (_, i) => rect(p + (i + 1) * w - 0.006, p + (i + 1) * w + 0.006, BODY.B + 0.01, 0.985)), rect(p, q, 0.79, 0.802))], 0.004);
  });
  if (end) {
    if (right) {
      // behind the crew door: a tall narrow shutter over an equipment door with two grilles, a plain hatch by the passenger door
      shutter(m, X, s, "louvreW", 2.64, 3.4, 2.1, 2.98, true);
      m.scope("hatches", () => put([one("slot", ...slots(3.24, 3.46, 1.33, 1.66, 2), ...slots(3.6, 3.82, 1.33, 1.78, 2)), one("seam", ...hatch(2.56, 3.94, 1.2, 3.1), ...hatch(4.8, 5.66, 2.45, 3.03))], 0.006));
    } else {
      // a wide shutter over a plain panel
      shutter(m, X, s, "louvreW", 2.72, 4.62, 2.05, 2.94, true);
      m.scope("panel", () => put([one("seam", ...hatch(2.6, 4.72, 1.2, 3.1))], 0.006));
    }
    // the shutter behind the end window; the hatch beside it
    m.scope("end shutters", () => {
      if (right) { shutter(m, X, s, "blueShade", 22.6, 24.35, 2.08, 3.02, false); put([one("slot", ...slots(22.8, 23.3, 1.4, 1.95, 4)), one("seam", ...hatch(22.5, 24.45, 1.24, 3.12))], 0.006); }
      else { shutter(m, X, s, "blueShade", 22.6, 23.75, 2.08, 2.94, false); put([one("seam", ...hatch(22.45, 24.0, 1.24, 3.1), ...hatch(24.1, 24.9, 1.24, 3.1))], 0.006); }
    });
    // the car's number at the red line's foot
    m.scope("number", () => {
      const text = `M${number}`, h = 0.13, w = 0.075, gap = 0.024, dir = -Math.sign(X(0) - X(1)) * s;
      const tris = strokeText(text, -strokeWidth(text, w, gap) / 2, 0, h, w, gap, false, 0.022);
      m.facets("letter", tris.map(([u, v]): Vec3 => [X(2.72 + dir * u), 1.055 + v, s * (W + 0.0075)]), [0, 0, s]);
    });
  } else if (right) {
    // beside the door next to the motor car: a framed panel; the other end plain
    m.scope("panel", () => put([one("blueShade", rect(1.1, 1.95, 2.18, 2.86)), one("frameW", rect(1.06, 1.99, 2.14, 2.9)), one("seam", rect(1.045, 2.005, 2.125, 2.915))]));
  } else {
    // an equipment door with two upright grilles, and at the far end a tall framed window
    m.scope("hatches", () => put([one("slot", ...slots(1.12, 1.42, 1.5, 2.3, 3), ...slots(1.62, 1.92, 1.5, 2.3, 3)), one("seam", ...hatch(0.95, 2.1, 1.2, 3.0))], 0.006));
    m.scope("end window", () => put([one("bandGlass", rect(24.42, 25.24, 2.11, 2.77)), one("frameBrown", rect(24.35, 25.31, 2.04, 2.84))]));
  }
  // the canted panels' small louvres beside the joints
  if (!end) m.scope("canted louvres", () => { for (const [p, q] of [[0.75, 1.25], [L - 1.25, L - 0.75]] as Pt[]) lay(m, X, s, end, fit([one("slot", ...levels(p + 0.03, p + 0.23, 3.27, 3.47, 4), ...levels(q - 0.2, q, 3.27, 3.47, 4))]), GAP, L - GAP, 3.51, 0.007); });
}

// ---------------------------------------------------------------------------
// the roof

/** An air intake across the roof's shoulder at d (its width running toward `dir`): the open slot under the stripe, a grille over it, another on the roof, their riveted lids. */
function intake(m: MeshBuilder, X: At, s: number, end: boolean, d: number, w: number, cab: boolean): void {
  const L = lengthOf(end), top = cab ? "white" : "frameW";
  const mouth: Pt[][] = Array.from({ length: 6 }, (_, i) => rect(d + 0.05 + i * ((w - 0.1) / 6) + 0.02, d + 0.05 + (i + 1) * ((w - 0.1) / 6), 3.33, 3.485));
  const g0 = d + w * 0.52, g1 = d + w - 0.08;
  lay(m, X, s, end, fit([
    one("slot", ...mouth),
    one(top, rect(d, d + w, 3.29, 3.519)),
  ]), end ? JOIN : GAP, L - GAP, 3.515, 0.011);
  lay(m, X, s, end, fit([
    one("slot", ...levels(g0, g1, 3.575, 3.72, 4)),
    one("slot", ...levels(g0, g1, 3.79, 4.05, 6)),
    one("lidG", rect(d + 0.1, d + w * 0.42, 3.79, 4.04)),
    one("roofJoint", rect(d + w * 0.47, d + w * 0.47 + 0.014, 3.525, 4.2), rect(d - 0.014, d, 3.525, 4.2), rect(d + w, d + w + 0.014, 3.525, 4.2)),
  ]), end ? JOIN : GAP, L - GAP, 4.21, 0.007);
}

function roof(m: MeshBuilder, X: At, end: boolean): void {
  const L = lengthOf(end);
  m.scope("intakes", () => {
    for (const s of [1, -1]) {
      if (end) intake(m, X, s, end, 5.35, 1.75, true);
      else { intake(m, X, s, end, 2.6, 1.7, false); intake(m, X, s, end, L - 4.3, 1.7, false); }
    }
  });
  // the roof's joints
  m.scope("roof joints", () => {
    const [a, e] = bandOf(end), at = end ? [a - 0.6, a + 4.6] : [a - 0.5, a + 5.1, a + 10.2, e + 0.5];
    for (const s of [1, -1]) lay(m, X, s, end, fit([one("roofJoint", ...at.map((d) => rect(d - 0.009, d + 0.009, 3.735, BODY.C)))]), end ? JOIN : GAP, end ? WELL.from : L - GAP, BODY.C, 0.004);
  });
  if (!end) return;
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  // the well's sides: louvred screens, red and white, standing on the edge of the side; the equipment between them
  m.scope("well screens", () => {
    const [a, b] = [18.55, END_LENGTH - GAP - 0.08], n = 6, w = (b - a) / n;
    for (const s of [1, -1]) {
      for (let k = 0; k < 4; k++) block(m, k % 2 ? "red" : "frameW", ...span(a, b), 3.755 + k * 0.05, 3.79 + k * 0.05, ...side(s, 1.155 - k * 0.012, 1.215 - k * 0.012));
      for (let i = 0; i <= n; i++) { const d = Math.min(b - 0.05, a + i * w); block(m, "frameW", ...span(d, d + 0.05), 3.7, 3.945, ...side(s, 1.115, 1.15)); }
    }
  });
  m.scope("well equipment", () => {
    const y = WELL.C;
    // a ribbed insulator: a post through three sheds
    const insulator = (x: number, z: number, y0: number): void => {
      m.prism("insulatorRed", ngon(6, 0.05, 0, x, z), y0, y0 + 0.34);
      for (const k of [0.04, 0.13, 0.22]) m.prism("insulatorRed", ngon(8, 0.088, 0, x, z), y0 + k, y0 + k + 0.045);
    };
    // the main switch on its insulators, the surge arresters, the roof line to the next car
    block(m, "roofBox", ...span(19.0, 19.55), y - 0.01, y + 0.3, -0.62, 0.1);
    for (const z of [-0.45, -0.1]) insulator(X(19.28), z, y + 0.3);
    m.rod("pantographBar", [X(19.28), y + 0.62, -0.45], [X(19.28), y + 0.62, -0.1], 0.022, 5);
    m.rod("pantographBar", [X(19.28), y + 0.62, -0.1], [X(20.6), y + 0.34, 0.2], 0.018, 5);
    for (const [d, z] of [[19.25, 0.62], [23.4, 0.62], [23.4, -0.62]] as Pt[]) insulator(X(d), z, y - 0.01);
    m.rod("pantographBar", [X(23.4), y + 0.35, -0.62], [X(23.4), y + 0.35, 0.62], 0.022, 5);
    m.rod("pantographBar", [X(23.4), y + 0.35, 0.3], [X(END_LENGTH - GAP - 0.1), y + 0.35, 0.3], 0.02, 5);
    block(m, "roofBox", ...span(24.1, 24.85), y - 0.01, y + 0.24, -0.75, -0.1);
  });
}

// ---------------------------------------------------------------------------
// under the floor and at the ends

function underframe(m: MeshBuilder, X: At, end: boolean): void {
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const trucks = trucksOf(end), L = lengthOf(end), top = BODY.B - 0.004, W = BODY.W;
  m.scope("underframe", () => {
    const a = trucks[0] + REACH + 0.02, b = trucks[1] - REACH - 0.02;
    const sec: Ring = [[-1.12, 0.24], [1.12, 0.24], [1.3, 0.36], [1.3, top], [-1.3, top], [-1.3, 0.36]], [x0, x1] = span(a, b);
    m.sweep("under", "x", sec, x0, sec, x1);
    for (const s of [1, -1]) {
      const n = end ? 7 : 9, w = (b - a) / n;
      for (let i = 0; i < n; i++) block(m, "underLid", ...span(a + i * w + 0.05, a + (i + 1) * w - 0.05), 0.385, 0.545, ...side(s, 1.29, 1.315));
    }
    trucks.forEach((t, k) => {
      const lead = end && k === 0;
      // over each bogie the floor between the wheels, the cross walls at the opening's ends
      block(m, "under", ...span(lead ? JOIN + 0.01 : t - REACH + 0.01, t + REACH - 0.01), 0.94, BODY.A - 0.004, -1.38, 1.38);
      for (const w of [-1, 1]) if (!lead || w > 0) block(m, "under", ...span(t + w * (REACH - 0.09), t + w * (REACH - 0.004)), top + 0.004, 0.936, -1.36, 1.36);
      // the skirt's slanting ends beside the openings, the body's bracket over each bogie with its strut down
      for (const s of [1, -1]) {
        for (const w of [-1, 1]) if (!lead || w > 0) {
          const p = t + w * REACH, q = t + w * (REACH - 0.27);
          m.slab("skirtG", [[X(p), BODY.B, s * W], [X(p), BODY.A, s * W], [X(q), BODY.A, s * W]], [0, 0, -s * 0.03]);
        }
        m.scope("bracket", () => {
          block(m, "blue", ...span(t + 0.42, t + 0.95), 0.86, 1.09, ...side(s, W - 0.06, W + 0.055));
          m.rod("bogieLight", [X(t + 0.8), 0.88, s * 1.41], [X(t + 0.92), 0.5, s * 1.36], 0.05, 6);
        });
      }
    });
    // the ends beyond the outer openings
    const ends: Pt[] = [[trucks[1] + REACH + 0.004, L - GAP - 0.02]];
    if (!end) ends.push([GAP + 0.02, trucks[0] - REACH - 0.004]);
    for (const [p, q] of ends) block(m, "under", ...span(p, q), 0.34, top, -1.3, 1.3);
  });
}

/** An inner end wall: dark, the gangway's door with its window, a tail lamp each side. */
function endWall(m: MeshBuilder, x: number, e: number): void {
  const panel = (mat: string, z0: number, z1: number, y0: number, y1: number, proud: number): void => {
    const p = x + e * proud;
    m.facets(mat, [[p, y0, z0], [p, y0, z1], [p, y1, z1], [p, y0, z0], [p, y1, z1], [p, y1, z0]], [e, 0, 0]);
  };
  m.scope("end wall", () => {
    panel("endG", -1.38, 1.38, 0.64, 3.2, 0.004);
    m.facets("endG", ([[-1.38, 3.2], [1.38, 3.2], [1.26, 3.49], [-1.38, 3.2], [1.26, 3.49], [-1.26, 3.49]] as Pt[]).map(([z, y]): Vec3 => [x + e * 0.004, y, z]), [e, 0, 0]);
    panel("louvreW", -0.5, 0.5, 1.04, 3.0, 0.008);
    panel("glass", -0.26, 0.26, 1.95, 2.8, 0.012);
    for (const z of [-1.12, 1.12]) panel("lampRing", z - 0.06, z + 0.06, 1.3, 1.42, 0.008);
  });
}

/** Everything the bodies carry besides the kit's own; `turned` a trailer running the other way round, its own front toward the rear motor car. */
export function carFittings(m: MeshBuilder, X0: At, end: boolean, number: string, turned = false): void {
  const L = lengthOf(end), X: At = turned ? (d) => X0(L - d) : X0;
  const paint = fit(sidePaint(end));
  for (const s of [1, -1]) {
    const right = turned ? s < 0 : s > 0;
    m.scope("side paint", () => {
      if (end) {
        lay(m, X, s, end, paint, JOIN - 0.004, CAB_ROOF.to, BODY.C - 0.001, 0.003);
        lay(m, X, s, end, paint, CAB_ROOF.to, L - GAP - 0.001, STRIPE.white1 - 0.001, 0.003);
      } else lay(m, X, s, end, paint, GAP + 0.001, L - GAP - 0.001, STRIPE.white1 - 0.001, 0.003);
    });
    m.scope(right ? "right fittings" : "left fittings", () => sideFittings(m, X, s, right, end, number));
  }
  const e = Math.sign(X(0) - X(1));
  endWall(m, X(L - GAP), -e);
  if (!end) endWall(m, X(GAP), e);
  roof(m, X, end);
  underframe(m, X, end);
}

// ---------------------------------------------------------------------------
// the bogie: a brown welded frame dropping between the axles, big axle boxes on rubber springs, a long
// inclined damper from the frame's middle to its outer end, an upright one beside the air spring

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 16, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(6, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(8, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "bogieG", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.87));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const top: Pt[] = [[-half - 0.4, 0.74], [-half - 0.14, 0.82], [-0.8, 0.81], [-0.52, 0.64], [0.52, 0.64], [0.8, 0.81], [half + 0.14, 0.82], [half + 0.4, 0.74]];
      const low: Pt[] = [[-half - 0.4, 0.55], [-half - 0.14, 0.6], [-0.86, 0.55], [-0.6, 0.33], [0.6, 0.33], [0.86, 0.55], [half + 0.14, 0.6], [half + 0.4, 0.55]];
      const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + x, y]);
      plate(m, "bogieG", at(top), at(low), ...side(s, 0.9, 1.14));
      for (const w of [-1, 1]) {
        const x = xc + w * half;
        m.scope("axle box", () => {
          extrude(m, "bogieG", "z", ngon(8, 0.215, Math.PI / 8, x, ay), side(s, 0.88, 1.18));
          extrude(m, "bogieLight", "z", ngon(8, 0.14, Math.PI / 8, x, ay), side(s, 1.18, 1.225));
          // the box's arm to the frame, the rubber springs over and beside it
          m.rod("bogieLight", [x - w * 0.16, ay + 0.03, s * 1.08], [x - w * 0.56, 0.5, s * 1.08], 0.075, 4);
          block(m, "rubberSpring", x - 0.13, x + 0.13, 0.82, 0.93, ...side(s, 0.93, 1.1));
        });
        block(m, "bogieG", Math.min(x + w * 0.38, x + w * 0.5), Math.max(x + w * 0.38, x + w * 0.5), 0.2, 0.64, ...side(s, 0.92, 1.05));
        block(m, "bogieLight", Math.min(x - w * 0.6, x - w * 0.49), Math.max(x - w * 0.6, x - w * 0.49), 0.38, 0.6, ...side(s, 0.68, 0.9));
      }
      m.scope("dampers", () => {
        m.rod("bogieLight", [xc - 0.98, 0.42, s * 1.29], [xc - 0.18, 0.6, s * 1.29], 0.068, 6);
        m.rod("steel", [xc - 0.18, 0.6, s * 1.29], [xc + 0.34, 0.715, s * 1.29], 0.036, 4);
        for (const [x, y] of [[-1.02, 0.41], [0.38, 0.72]] as Pt[]) block(m, "bogieG", xc + x - 0.055, xc + x + 0.055, y - 0.11, y + 0.09, ...side(s, 1.12, 1.35));
        m.rod("bogieLight", [xc + 0.62, 0.4, s * 1.22], [xc + 0.62, 0.72, s * 1.22], 0.044, 6);
        m.rod("steel", [xc + 0.62, 0.72, s * 1.22], [xc + 0.62, 0.94, s * 1.22], 0.028, 4);
        block(m, "bogieG", xc + 0.55, xc + 0.69, 0.34, 0.41, ...side(s, 1.12, 1.28));
      });
    }
    for (const x of [-0.36, 0.36]) block(m, "bogieG", xc + x - 0.14, xc + x + 0.14, 0.34, 0.7, -0.92, 0.92);
    for (const w of [-1, 1]) { const mo = ngon(8, 0.26, 0, xc + w * (half - 0.58), 0.5); m.sweep("bogieG", "z", mo, -0.55, mo, 0.55); }
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.prism("rubberSpring", ngon(8, 0.27, 0, xc, s * 0.86), 0.66, 0.8);
      m.prism("rubberSpring", ngon(8, 0.235, 0, xc, s * 0.86), 0.801, 0.939);
    }
  });
}
