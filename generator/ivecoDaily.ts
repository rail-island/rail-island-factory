// The Iveco Daily's own shell (sixth generation, 2014; docs/models/world-trucks-detail.md):
// the panel van with its H2 high roof and the chassis cab of the dropside, drawn on the
// world truck kit's `dailyShell` hook in place of the generic `vanCab`. The outside is one
// painted skin (ivecoDailySkin.ts): the paint, the glass, the lamps and the grilles are
// fields of it, at the places measured in the photographs of assets/iveco-daily/
// (SOURCES.md; three solved cameras agree on the face to about a centimetre). The bumper,
// the lamps and the grille of 2014, not the 2019 facelift's.
//
// `u` is metres back from the nose, `y` metres above the road. The front is painted by
// [t, y], `t` the lateral metre on the flat front and 1 where the side starts; each side
// by [u, y] (DailySkin.side), so its straight edges stay straight.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { dailySkin, REAR_U, REAR_Z, type DailySkin } from "./ivecoDailySkin.ts";
import { rollWheels } from "./rolling.ts";
import { axleY, fender, ord, TYRE_SIDES, type CabPlace, type CabResult, type CabSpec, type Kit, type WheelPlace } from "./truckKit.ts";
import { bothSides, capSkin, decal, disc, HOLE, knotAt, layOn, paintedSkin, raisedPanel, type Field, type Pt, type Skin } from "./truckSkin.ts";

/** The wheel arches: the opening in the skin, the black flare's inner and outer radius about the wheel. */
const ARCH = { hole: 0.455, inner: 0.425, outer: 0.5 } as const;
/** The deck closing the body above the wheels, below the arch's flare. */
const DECK = 0.8;
const SILL = 0.33;

const mirror = (pts: readonly Pt[], s: number): Pt[] => pts.map(([t, y]): Pt => [s * t, y]);
/** Quads between an upper and a lower line of as many points. */
function strip(mat: string, upper: readonly Pt[], lower: readonly Pt[]): Field[] {
  const out: Field[] = [];
  for (let i = 0; i + 1 < upper.length; i++) out.push(...bothSides(mat, [lower[i]!, lower[i + 1]!, upper[i + 1]!, upper[i]!]));
  return out;
}
/** A line `w` wide through the points of a skin, laid on it. */
function line(k: Kit, mat: string, s: Skin, pts: readonly Pt[], w = 0.012, by = 0.004): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [n0, n1] = [(-(b[1] - a[1]) / len) * (w / 2), ((b[0] - a[0]) / len) * (w / 2)];
    decal(k, mat, s, [[a[0] + n0, a[1] + n1], [b[0] + n0, b[1] + n1], [b[0] - n0, b[1] - n1], [a[0] - n0, a[1] - n1]], by);
  }
}
/** An upright rounded handle, half `a` wide and half `b` tall. */
const oval = (t: number, y: number, a: number, b: number): Pt[] =>
  [[-1, -0.6], [-0.5, -1], [0.5, -1], [1, -0.6], [1, 0.6], [0.5, 1], [-0.5, 1], [-1, 0.6]].map(([p, q]): Pt => [t + p! * a, y + q! * b]);

// ---------------------------------------------------------------------------
// the letters

/** A letter's strokes in a box 1 wide (to the viewer's right) and 1 tall, its width in heights. */
interface Glyph { w: number; strokes: ReadonlyArray<readonly Pt[]> }
const bar = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const IVECO: readonly Glyph[] = [
  { w: 0.42, strokes: [bar(0.1, 0.9, 0, 1)] },
  { w: 1.3, strokes: [[[0, 1], [0.27, 1], [0.6, 0], [0.38, 0]], [[0.76, 1], [1, 1], [0.6, 0], [0.5, 0.28]]] },
  { w: 1.05, strokes: [bar(0, 0.3, 0, 1), bar(0.3, 1, 0, 0.22), bar(0.3, 0.92, 0.39, 0.61), bar(0.3, 1, 0.78, 1)] },
  { w: 1.1, strokes: [bar(0, 0.29, 0.1, 0.9), [[0.1, 0], [1, 0], [1, 0.22], [0.29, 0.22], [0, 0.1]], [[0, 0.9], [0.29, 0.78], [1, 0.78], [1, 1], [0.1, 1]]] },
  { w: 1.4, strokes: [bar(0, 0.24, 0.12, 0.88), bar(0.76, 1, 0.12, 0.88), [[0, 0.12], [0.1, 0], [0.9, 0], [1, 0.12], [0.76, 0.22], [0.24, 0.22]], [[0, 0.88], [0.24, 0.78], [0.76, 0.78], [1, 0.88], [0.9, 1], [0.1, 1]]] },
];
/** The maker's letters from the viewer's left at `t0`, `h` tall on y0; `draw` gets each stroke. */
function letters(t0: number, y0: number, h: number, draw: (stroke: Pt[]) => void): void {
  let t = t0;
  for (const g of IVECO) {
    // the viewer looks against the skin's t
    for (const s of g.strokes) draw(s.map(([x, y]): Pt => [t - x * g.w * h, y0 + y * h]));
    t -= (g.w + 0.27) * h;
  }
}

// ---------------------------------------------------------------------------
// the face

/** The upper grille: its top edge under the bonnet's lip, its bottom edge, both rising to the lamp's inner end. */
const SMILE_TOP: readonly Pt[] = [[0, 0.925], [0.31, 0.938], [0.44, 0.953], [0.55, 0.985], [0.615, 1.036]];
const SMILE_LOW: readonly Pt[] = [[0, 0.8], [0.35, 0.806], [0.45, 0.82], [0.53, 0.836], [0.612, 0.888]];
/** The bumper's intake. */
const INTAKE_TOP: readonly Pt[] = [[0, 0.65], [0.3, 0.66], [0.5, 0.677], [0.597, 0.692]];
const INTAKE_LOW: readonly Pt[] = [[0, 0.5], [0.3, 0.515], [0.45, 0.545], [0.54, 0.605]];
/** The head lamp: the upper edge from the grille to the swept tip, the lower edge under it. */
const LAMP_TOP: readonly Pt[] = [[0.618, 1.042], [0.655, 1.08], [0.74, 1.108], [0.84, 1.15], [0.92, 1.212], [0.972, 1.266]];
const LAMP_LOW: readonly Pt[] = [[0.619, 1.038], [0.69, 0.972], [0.735, 0.946], [0.87, 1.006], [0.93, 1.045], [0.972, 1.145]];
/** The black bumper's upper edge: level under the white panel, a step up beside it and the brow over the corner to the arch. */
const BUMPER_TOP: readonly Pt[] = [[0, 0.677], [0.4, 0.688], [0.62, 0.716], [0.655, 0.777], [0.69, 0.808], [0.87, 0.828], [0.945, 0.843], [1.05, 0.75]];

const heightAt = (l: readonly Pt[], t: number): number => {
  let i = 0;
  while (i + 2 < l.length && t > l[i + 1]![0]) i++;
  const [a, b] = [l[i]!, l[i + 1]!];
  return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
};

/** The honeycomb between two edges: dark hexagons over the frame's grey, only whole ones. */
function honeycomb(k: Kit, s: Skin, top: readonly Pt[], bottom: readonly Pt[], reach: number, y0: number): void {
  const [w, h] = [0.056, 0.037];
  for (let j = 0; j < 7; j++) {
    const y = y0 + j * h * 0.86;
    for (let i = -14; i <= 14; i++) {
      const t = (i + (j % 2) / 2) * w;
      const out = Math.abs(t) + w * 0.4;
      if (out > reach || y - h * 0.42 < heightAt(bottom, out) + 0.004 || y + h * 0.42 > heightAt(top, Math.max(0, Math.abs(t) - w * 0.4)) - 0.004) continue;
      layOn(k, "grille", s, [[t - w * 0.42, y], [t - w * 0.24, y - h * 0.4], [t + w * 0.24, y - h * 0.4], [t + w * 0.42, y], [t + w * 0.24, y + h * 0.4], [t - w * 0.24, y + h * 0.4]]);
    }
  }
}

/** The front's painted fields: the bumper, the grilles, the lamps, the screen in its black surround to the corners. */
function frontFields(): Field[] {
  const down = (l: readonly Pt[]): Pt[] => l.map(([t]): Pt => [t, SILL - 0.01]);
  const inset = (a: readonly Pt[], b: readonly Pt[], f: number): Pt[] => a.map((p, i): Pt => [p[0] + (b[i]![0] - p[0]) * f, p[1] + (b[i]![1] - p[1]) * f]);
  const lens = (from: number, to: number, mat: string, f: number): Field[] => strip(mat, inset(LAMP_TOP, LAMP_LOW, f).slice(from, to + 1), inset(LAMP_LOW, LAMP_TOP, f).slice(from, to + 1));
  // the front edge of the pillar's black foot by the skin's rows: from the lamp's tip up the bonnet's gap to the screen's corner
  const pillar: readonly Pt[] = [[0.975, 1.2], [0.972, 1.262], [0.965, 1.28], [0.94, 1.35], [0.914, 1.4], [0.898, 1.42], [0.889, 2.05]];
  return [
    ...strip("bumper", BUMPER_TOP, down(BUMPER_TOP)),
    // the upper grille and the intake, their frames' grey under the honeycomb
    ...strip("trim", SMILE_TOP, SMILE_LOW),
    ...bothSides("trim", [[0.612, 0.888], [0.704, 0.956], [0.7, 0.975], [0.66, 1.06], [0.614, 1.035]]),
    ...strip("trim", INTAKE_TOP, INTAKE_LOW),
    // the pod of the fog lamp under the daytime running lamp
    ...bothSides("grille", [[0.678, 0.7], [0.902, 0.704], [0.901, 0.583], [0.852, 0.522], [0.764, 0.502], [0.676, 0.568]]),
    ...[-1, 1].flatMap((d) => [disc("trim", d * 0.832, 0.585, 0.058, 8), disc("steel", d * 0.836, 0.59, 0.026, 8)]),
    // the head lamp in its dark rim, clear glass over grey, two reflectors, the tip dark
    ...lens(0, 5, "trim", 0),
    ...lens(1, 5, "steel", 0.1),
    ...[-1, 1].flatMap((d) => [
      { mat: "lampHead", pts: mirror([[0.672, 1.01], [0.7, 0.98], [0.742, 0.972], [0.775, 0.995], [0.765, 1.06], [0.735, 1.088], [0.692, 1.072]], d) },
      { mat: "lampHead", pts: mirror([[0.815, 1.03], [0.86, 1.025], [0.888, 1.05], [0.888, 1.125], [0.866, 1.148], [0.83, 1.12]], d) },
      { mat: "trim", pts: mirror([[0.945, 1.115], [0.962, 1.15], [0.963, 1.228], [0.945, 1.207]], d) },
    ]),
    // the windscreen's black surround running on into the pillars, down to the lamp's tip
    ...bothSides("cab2", [[0, 1.413], [0.905, 1.41], [0.889, 2.05], [0, 2.06]]),
    ...bothSides("cab2", [[0.978, 1.138], [1.01, 1.162], [1.01, 1.2], [0.975, 1.2]]),
    ...pillar.slice(1).flatMap((p, i) => bothSides("cab2", [pillar[i]!, [1.01, pillar[i]![1]], [1.01, p[1]], p])),
    ...bothSides("glass", [[0, 1.465], [0.77, 1.465], [0.802, 1.478], [0.846, 1.575], [0.861, 1.965], [0.82, 2.013], [0, 2.028]]),
    // the quarter light's front edge, round the corner
    ...bothSides("glass", [[0.985, 1.915], [0.975, 1.805], [0.95, 1.69], [1.0, 1.55], [1.01, 1.55], [1.01, 1.922]]),
  ];
}

/** The cab's fields on one side: the band and the bumper's end, the pillar's foot, the door's window. */
function sideFields(d: number): Field[] {
  const f = (mat: string, pts: readonly Pt[]): Field => ({ mat, pts: mirror(pts, d) });
  return [
    f("bumper", [[0, 0.845], [0.42, 0.845], [0.69, 0.755], [0.8, 0.735], [0.8, SILL - 0.01], [0, SILL - 0.01]]),
    // the black from the lamp's tip along the belt line, falling to the front, and the window's frame with its rounded rear corner
    f("cab2", [[0.6, 1.1], [0.71, 1.139], [0.71, 1.45], [0.6, 1.45]]),
    f("cab2", [[0.71, 1.139], [1.074, 1.217], [1.074, 1.45], [0.71, 1.45]]),
    f("cab2", [[1.07, 1.216], [1.2, 1.26], [1.2, 2.046], [1.07, 2.046]]),
    f("cab2", [[1.2, 1.26], [1.62, 1.343], [1.62, 2.046], [1.2, 2.046]]),
    f("cab2", [[1.62, 2.046], [2.15, 2.04], [2.16, 2.02], [2.127, 1.67], [2.075, 1.546], [1.967, 1.448], [1.79, 1.379], [1.62, 1.343]]),
    // the drop glass, and the fixed quarter light ahead of the bar
    f("glass", [[1.64, 1.985], [2.108, 1.98], [2.078, 1.67], [2.055, 1.59], [1.995, 1.512], [1.92, 1.462], [1.845, 1.43], [1.565, 1.36]]),
    f("glass", [[1.575, 1.93], [1.5, 1.915], [1.36, 1.805], [1.235, 1.69], [1.26, 1.355], [1.5, 1.38]]),
  ];
}

/** Everything ahead of the side's front edge is the front skin's: taken off the side, row by row. */
const aheadOf = (s: DailySkin, d: number): Field[] => s.ys.slice(1).map((y, i) => {
  const y0 = s.ys[i]!;
  return { mat: HOLE, pts: mirror([[-0.01, y0], [s.edge(y0), y0], [s.edge(y), y], [-0.01, y]], d) };
});

/** An arch's opening about the wheel at u, `at` turning [u, y] into a skin's point. */
function archHole(u: number, ay: number, at: (u: number, y: number) => Pt): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i * Math.PI) / 10;
    pts.push(at(u - ARCH.hole * Math.cos(a), ay + ARCH.hole * Math.sin(a)));
  }
  pts.push([at(u + ARCH.hole, SILL)[0], SILL - 0.01], [at(u - ARCH.hole, SILL)[0], SILL - 0.01]);
  return pts;
}

/** A door's upright handle on a side. */
function handle(k: Kit, f: Skin, d: number, u: number): void {
  raisedPanel(k, f, "trim", oval(d * u, 1.12, 0.054, 0.108), 0.022, 0.03);
  line(k, "seam", f, [[d * u, 1.05], [d * u, 1.19]], 0.03, 0.026);
}

/** What stands on the cab's skin: letters, plate, mirrors, wipers, handles, the doors' gaps. */
function cabFittings(k: Kit, s: DailySkin, ox: number): void {
  honeycomb(k, s, [...SMILE_TOP, [0.66, 1.0]], [...SMILE_LOW, [0.7, 0.957]], 0.67, 0.83);
  honeycomb(k, s, INTAKE_TOP, INTAKE_LOW, 0.585, 0.53);
  letters(0.272, 1.014, 0.078, (p) => raisedPanel(k, s, "steel", p, 0.012, 0.018));
  raisedPanel(k, s, "plate", [[-0.26, 0.35], [0.26, 0.35], [0.26, 0.463], [-0.26, 0.463]], 0.014, 0.022);
  // the bumper's fold from the arch to the running lamp, and the lip under it
  for (const d of [-1, 1]) {
    raisedPanel(k, s, "lampHead", mirror([[0.702, 0.638], [0.873, 0.662], [0.873, 0.703], [0.71, 0.695]], d), 0.008, 0.016);
    line(k, "seam", s, mirror([[1.06, 0.728], [0.916, 0.735], [0.872, 0.715], [0.62, 0.712]], d), 0.01);
    line(k, "seam", s, mirror([[0, 0.482], [0.45, 0.485], [0.6, 0.45], [0.9, 0.44], [0.985, 0.5]], d), 0.01);
    // the door's gaps and its pressing, the handle in its dark shell
    const f = s.side(d);
    line(k, "seam", f, mirror([[1.074, 1.215], [1.08, 1.0], [1.14, 0.845]], d), 0.011);
    line(k, "seam", f, mirror([[1.72, 2.088], [2.2, 2.092], [2.228, 2.06], [2.2, 1.6], [2.232, 0.87], [2.245, SILL + 0.02]], d), 0.011);
    line(k, "body", f, mirror([[2.215, 0.872], [1.65, 0.862], [1.51, 0.992], [1.1, 1.034]], d), 0.014);
    handle(k, f, d, 2.135);
    // the washer jets on the bonnet
    layOn(k, "trim", s, mirror([[0.27, 1.366], [0.31, 1.366], [0.3, 1.376], [0.28, 1.376]], d), 0.006);
  }
  // the wipers, both parked towards the van's left as on the right-hand drive van's photograph's mirror image
  for (const [t0, t1] of [[-0.62, 0.06], [0.05, 0.62]] as const) {
    const [a, b] = [s.at(t0, 1.45), s.at(t1, 1.49)];
    k.rod("trim", [a[0] + 0.012, a[1] + 0.012, a[2]], [b[0] + 0.014, b[1] + 0.014, b[2]], 0.012, 4);
  }
  // the mirrors: a tall rounded housing on two arms from the pillar's foot, its glass facing back
  for (const d of [-1, 1]) {
    const x = ox - 1.17;
    const ringAt = (g: number): Ring => {
      const [x0, x1, z0, z1] = [x - 0.07 + g, x + 0.08 - g, 1.055 + g, 1.24 - g];
      const c = 0.035;
      const r: Ring = [[x1 - c, z0], [x1, z0 + c], [x1, z1 - 2 * c], [x1 - 2 * c, z1], [x0, z1], [x0, z0]];
      return d > 0 ? r.reverse().map(([a, b]): [number, number] => [a, b]) : r.map(([a, b]): [number, number] => [a, -b]);
    };
    const rows: ReadonlyArray<readonly [number, number]> = [[1.275, 0.025], [1.31, 0], [1.615, 0], [1.655, 0.025]];
    k.m.cap("trim", ringAt(0.025), 1.275, false);
    for (let i = 0; i < 3; i++) k.m.loft("trim", ringAt(rows[i]![1]), rows[i]![0], ringAt(rows[i + 1]![1]), rows[i + 1]![0], i === 2);
    const [z0, z1] = ord(d * 1.075, d * 1.222);
    k.endPanel("glass", -1, x - 0.07, z0, z1, 1.41, 1.6, 0.008, 0.02);
    k.endPanel("glass", -1, x - 0.07, z0, z1, 1.32, 1.395, 0.008, 0.02);
    k.sidePanel("lampAmber", d, 1.24, x - 0.05, x - 0.005, 1.33, 1.385, 0.008, 0.02);
    for (const y of [1.38, 1.5]) k.rod("trim", [x + 0.03, y, d * 0.96], [x, y, d * 1.08], 0.024, 6);
  }
}

// ---------------------------------------------------------------------------
// the shell

/**
 * The Iveco Daily: the van (its shell over both axles, the high roof) or the
 * chassis cab (a cab with its back wall, the frame behind it for the body).
 */
export function dailyShell(k: Kit, c: CabSpec, p: CabPlace, rearAxle: number | null): CabResult {
  const ox = p.ox;
  const X = (u: number): number => ox - u;
  const van = rearAxle !== null;
  const back = van ? REAR_U[0]![1] : c.length;
  const s = dailySkin(ox, van, back);
  const ay = axleY(p.r);
  const uFront = ox - p.wheelX;
  const uRear = rearAxle === null ? 0 : ox - rearAxle;
  const arches = van ? [uFront, uRear] : [uFront];

  k.m.scope("front", () => paintedSkin(k, { ts: s.ts.filter((t) => Math.abs(t) <= 1), ys: s.ys, at: s.at }, "cab", [
    ...frontFields(), ...bothSides(HOLE, archHole(uFront, ay, (u, y) => [s.sideT(u, y), y])),
  ]));
  // the black lower band: under the cab door, then stepping up under the load space
  const band: Pt[] = van
    ? [[0.8, 0.735], [2.24, 0.735], [2.3, 0.77], [2.66, 0.812], [3.66, 0.8], [back + 0.01, 0.8]]
    : [[0.8, 0.735], [back + 0.01, 0.735]];
  for (const d of [-1, 1]) k.m.scope("side", () => paintedSkin(k, s.side(d), "cab", [
    ...sideFields(d),
    ...band.slice(1).map((p, i): Field => ({ mat: "cab2", pts: mirror([[band[i]![0], SILL - 0.01], [p[0], SILL - 0.01], p, band[i]!], d) })),
    ...arches.map((a): Field => ({ mat: HOLE, pts: mirror(archHole(a, ay, (u, y) => [u, y]), d) })),
    ...aheadOf(s, d),
  ]));
  const top = s.ys[s.ys.length - 1]!;
  capSkin(k, "cab", s, top, true);
  k.m.scope("cab fittings", () => cabFittings(k, s, ox));

  // --- the arches' flares, and the body closed under its deck between the wheels
  for (const a of arches) for (const d of [-1, 1]) fender(k, "cab2", X(a), ay, ARCH.inner, ARCH.outer, 0, 180, ...ord(d * 0.9, d * 1.018));
  capSkin(k, "chassis", s, DECK - 0.004, false);
  const lip = uFront - ARCH.inner - 0.02;
  // the floor at the skin's lower edge from u = a to b, with a wall down to it at each arch
  const floor = (mat: string, a: number | null, b: number | null): void => {
    const ta = a === null ? 0 : s.sideT(a, SILL);
    const tb = b === null ? s.end : s.sideT(b, SILL);
    const right = [...(a === null ? [] : [ta]), ...s.ts.filter((t) => t > ta + 1e-6 && t < tb - 1e-6), tb];
    const plan = right.map((t): [number, number] => { const q = s.at(t, SILL); return [q[0], q[2]]; });
    const left = plan.map(([x, z]): [number, number] => [x, -z]).reverse();
    k.m.cap(mat, [...left, ...(a === null ? [[s.at(0, SILL)[0], 0] as [number, number]] : []), ...plan].reverse(), SILL, false);
    for (const [u, e] of [[a, 1], [b, -1]] as const) {
      if (u === null) continue;
      const zw = Math.abs(s.at(s.sideT(u, SILL), SILL)[2]);
      const zt = Math.abs(s.at(s.sideT(u, DECK), DECK)[2]);
      const [p0, p1, p2, p3]: [Vec3, Vec3, Vec3, Vec3] = [[X(u), SILL, zw], [X(u), SILL, -zw], [X(u), DECK, -zt], [X(u), DECK, zt]];
      if (e > 0) k.m.quad(mat, p0, p1, p2, p3);
      else k.m.quad(mat, p1, p0, p3, p2);
    }
  };
  floor("bumper", null, lip);
  // the bumper's lip under it, set back
  const lower: Ring = [];
  for (const t of s.ts) {
    const q = s.at(t, SILL + 0.02);
    if (ox - q[0] < 0.36) lower.unshift([q[0] - 0.05, q[2] * 0.95]);
  }
  k.m.loft("bumper", lower, 0.255, lower, SILL + 0.01, false);
  k.m.cap("bumper", lower, 0.255, false);
  const spans: Array<[number, number]> = van
    ? [[uFront + ARCH.inner + 0.02, uRear - ARCH.inner - 0.02], [uRear + ARCH.inner + 0.02, back]]
    : [[uFront + ARCH.inner + 0.02, back]];
  spans.forEach(([a, b], i) => floor("chassis", a, i + 1 === spans.length ? null : b));
  k.blk("chassis", X(uFront + ARCH.inner + 0.03), X(lip - 0.01), 0.4, DECK - 0.014, -0.44, 0.44);

  if (van) {
    k.blk("chassis", X(uRear + ARCH.inner + 0.03), X(uRear - ARCH.inner - 0.03), 0.4, DECK - 0.014, -0.68, 0.68);
    vanBody(k, s, X, ox);
  } else {
    paintedSkin(k, { ts: [-1, 0, 1], ys: s.ys, at: (t, y): Vec3 => [X(back), y, -t * s.hw(y)] }, "cab", [{ mat: "cab2", pts: [[-1, SILL - 0.01], [1, SILL - 0.01], [1, 0.735], [-1, 0.735]] }]);
    cabBack(k, X, back, p);
  }

  // --- the low detail: the band, the bonnet, the glasshouse with its windows, the bumper
  // (widths off the band's by an odd number of millimetres: the low detail insets its boxes in 4 mm steps)
  const end = van ? 5.86 : back;
  k.keep("cab", X(end), X(0.1), 0.77, 1.32, -0.988, 0.988);
  k.keep("cab", X(end), X(1.1), 1.32, top, -0.925, 0.925);
  k.lastShell = k.boxes.length - 1;
  k.pane("front", [X(1.1), X(1.1 + c.rake)], [1.46, 2.02], [-0.8, 0.8]);
  k.pane("side", [X(2.12), X(1.25)], [1.4, 2.0], [-0.93, 0.93], 15);
  k.keep("bumper", X(0.55), X(0), 0.26, 0.76, -0.99, 0.99, 30);
  spans.forEach(([a, b]) => k.keep("cab2", X(b), X(a), SILL, 0.8, -1.002, 1.002, 25));
  return { back: van ? X(c.length) : X(back), top: van ? c.top : top, hw: 1.002, front: ox, steps: X(end), roof: X(van ? 2.35 : 2), drewOwnBody: true };
}

/** The van's load space: the sliding door's gap and rail, the pressings, the rear doors with their hinges, lamps and step, the roof. */
function vanBody(k: Kit, s: DailySkin, X: (u: number) => number, ox: number): void {
  const e = REAR_U[0]![1];
  for (const d of [-1, 1]) {
    const f = s.side(d);
    // the sliding door's rear gap, the panel joint behind it, the rail in the groove over the waist
    line(k, "seam", f, mirror([[3.67, SILL + 0.02], [3.67, 2.47]], d), 0.011);
    line(k, "body", f, mirror([[5.06, 0.81], [5.06, 2.47]], d), 0.01);
    line(k, "body2", f, mirror([[3.69, 1.366], [5.7, 1.366]], d), 0.018);
    // the pressed field with its slanted front corner, the gutter, the bulge over the rear arch
    line(k, "body", f, mirror([[5.69, 2.192], [2.5, 2.192], [2.41, 2.16], [2.395, 2.09], [2.45, 1.84], [2.56, 1.57], [2.66, 1.46], [2.88, 1.41], [5.69, 1.41]], d), 0.016);
    line(k, "body", f, mirror([[2.32, 2.505], [5.7, 2.505]], d), 0.014);
    line(k, "body", f, mirror([[3.74, 0.87], [3.95, 0.975], [4.06, 1.065], [4.18, 1.095], [4.86, 1.095], [4.96, 1.055], [5.04, 0.92]], d), 0.016);
    for (const u of [2.95, 5.45]) raisedPanel(k, f, "marker", mirror([[u - 0.035, 0.61], [u + 0.035, 0.61], [u + 0.035, 0.645], [u - 0.035, 0.645]], d), 0.01, 0.016);
    // the tall lamp round the corner, wider below its slanted shoulder: red, a clear block with the indicator, a clear crescent, red
    raisedPanel(k, f, "lampTail", mirror([[e - 0.004, 0.748], [e - 0.004, 1.413], [e - 0.07, 1.413], [e - 0.13, 1.36], [e - 0.134, 0.82]], d), 0.012, 0.02, [
      { mat: "alloy", pts: mirror([[e - 0.004, 0.835], [e - 0.004, 0.985], [e - 0.115, 1.04], [e - 0.115, 0.88]], d) },
      { mat: "alloy", pts: mirror([[e - 0.115, 0.95], [e - 0.09, 1.02], [e - 0.088, 1.27], [e - 0.1, 1.335], [e - 0.115, 1.34]], d) },
      { mat: "lampAmber", pts: mirror([[e - 0.004, 0.925], [e - 0.004, 0.965], [e - 0.085, 1.005], [e - 0.085, 0.96]], d) },
    ]);
    raisedPanel(k, f, "reflector", mirror([[e - 0.06, 0.47], [e - 0.015, 0.47], [e - 0.015, 0.535], [e - 0.06, 0.535]], d), 0.008, 0.014);
  }
  // the sliding door's handle beside the cab door's (the right side: the left has a plain panel)
  handle(k, s.side(1), 1, 2.38);

  // the rear wall: `t` grows to the van's left, 0.865 at the doors' outer edge at every height
  const w = REAR_Z[0]![1];
  const r: Skin = { ts: [-w - 0.002, 0, w + 0.002], ys: s.ys, at: (t, y): Vec3 => [ox - knotAt(REAR_U, y), y, (-t * knotAt(REAR_Z, y)) / w] };
  k.m.scope("rear doors", () => {
    paintedSkin(k, r, "cab", [{ mat: "cab2", pts: [[-w, SILL - 0.01], [w, SILL - 0.01], [w, DECK], [-w, DECK]] }]);
    // the gap between the doors steps to the left below the waist
    line(k, "seam", r, [[-0.012, 2.475], [-0.012, 1.4], [0.03, 1.2], [0.036, 0.45]], 0.012);
    line(k, "seam", r, [[-w + 0.012, 2.475], [w - 0.012, 2.475]], 0.012);
    for (const d of [-1, 1]) {
      line(k, "seam", r, [[d * (w - 0.008), 0.45], [d * (w - 0.008), 2.475]], 0.011);
      line(k, "body", r, mirror([[0.05, 2.19], [0.7, 2.18], [0.735, 2.13], [0.735, 1.62], [0.56, 1.39], [0.06, 1.385]], d), 0.018);
      // the hinges: white straps on the doors' edges, the lower ones on the black
      for (const y of [1.945, 0.62]) {
        const [z0, z1] = ord(d * (knotAt(REAR_Z, y) - 0.1), d * (knotAt(REAR_Z, y) + 0.045));
        k.blk("cab", X(knotAt(REAR_U, y)) - 0.028, X(knotAt(REAR_U, y)) + 0.06, y - 0.028, y + 0.028, z0, z1);
      }
    }
    layOn(k, "trim", r, [[-0.74, 0.52], [0.74, 0.52], [0.66, 0.755], [-0.66, 0.755]], 0.004);
    raisedPanel(k, r, "plate", [[0.07, 0.6], [0.59, 0.6], [0.59, 0.71], [0.07, 0.71]], 0.014, 0.02);
    raisedPanel(k, r, "trim", oval(-0.115, 1.06, 0.056, 0.108), 0.022, 0.03);
    line(k, "seam", r, [[-0.115, 0.99], [-0.115, 1.13]], 0.03, 0.026);
    // the maker's letters, small and dark, low on the left door
    letters(0.7, 0.95, 0.04, (p) => decal(k, "hub", r, p, 0.005));
  });
  // the third brake lamp's black housing on the roof's edge, the step
  const xr = X(knotAt(REAR_U, 2.55));
  k.blk("trim", xr - 0.045, xr + 0.12, 2.5, 2.585, -0.31, 0.31);
  k.endPanel("lampTail", -1, xr - 0.045, -0.13, 0.13, 2.535, 2.57, 0.008, 0.02);
  k.blk("bumper", X(5.99), X(5.8), 0.335, 0.405, -0.9, 0.9);
  k.keep("bumper", X(5.98), X(5.8), 0.33, 0.72, -0.9, 0.9, 30);
  // the roof's ribs
  for (let i = 0; i < 6; i++) k.blk("body", X(5.5), X(2.6), 2.6, 2.65, -0.42 + i * 0.16, -0.38 + i * 0.16);
}

/** The chassis cab's back wall with its small window, the frame behind it to the chassis's end, the rear mudguards and the tail. */
function cabBack(k: Kit, X: (u: number) => number, back: number, p: CabPlace): void {
  const xr = X(back);
  k.endPanel("trim", -1, xr, -0.48, 0.48, 1.5, 1.96, 0.008, 0.02);
  k.endPanel("glass", -1, xr, -0.44, 0.44, 1.54, 1.92, 0.016, 0.02);
  // the marker lamps' pods on the roof's front corners
  for (const d of [-1, 1]) {
    const [z0, z1] = ord(d * 0.56, d * 0.71);
    k.blk("trim", X(2.02), X(1.88), 2.17, 2.3, z0, z1);
    k.endPanel("alloy", 1, X(1.88), z0 + 0.02, z1 - 0.02, 2.262, 2.29, 0.008, 0.02);
  }
  // the frame rails and their cross members from the cab to the frame's end
  const len = k.spec.chassis.length;
  const rail = 0.45;
  k.pair("chassis", X(len) + 0.03, X(1.6), p.frame - 0.2, p.frame, rail - 0.07, rail);
  k.keep("chassis", X(len), xr, p.frame - 0.2, p.frame, -rail, rail, 22);
  for (const u of [back + 0.3, (back + len) / 2, len - 0.1]) k.blk("chassis", X(u) - 0.04, X(u) + 0.04, p.frame - 0.14, p.frame - 0.02, -rail + 0.07, rail - 0.07);
  // the exhaust, the tank and the battery box beside the frame, the spare wheel under its end
  k.cylX("trim", X(len - 0.6), X(back + 0.2), p.frame - 0.3, -0.36, 0.035, 6);
  k.blk("trim", X(back + 1.15), X(back + 0.25), 0.36, 0.72, 0.5, 0.9);
  k.blk("trim", X(back + 0.75), X(back + 0.25), 0.4, 0.72, -0.9, -0.5);
  k.cylY("rubber", X(len - 0.75), 0, 0.32, 0.5, 0.33, 14);
  // the black mudguards arched over the rear wheels
  const rear = k.spec.chassis.axles[k.spec.chassis.axles.length - 1]!;
  const ay = axleY(p.r);
  for (const d of [-1, 1]) fender(k, "trim", X(rear.at), ay, 0.42, 0.45, 12, 168, ...ord(d * (p.zo - p.w - 0.03), d * (p.zo + 0.012)));
  // the tail: the underrun bar, the lamp clusters red, amber and clear, the plate
  const xe = X(len);
  k.mass("chassis", xe, xe + 0.1, 0.42, 0.52, -0.92, 0.92, 30);
  k.pair("chassis", xe + 0.01, xe + 0.07, 0.5, p.frame - 0.1, 0.38, 0.44);
  for (const d of [-1, 1]) {
    const [z0, z1] = ord(d * 0.55, d * 0.93);
    k.blk("trim", xe - 0.015, xe + 0.06, 0.52, 0.66, z0, z1);
    k.endPanel("lampTail", -1, xe - 0.015, ...ord(d * 0.72, d * 0.84), 0.54, 0.64, 0.01, 0.02);
    k.endPanel("lampAmber", -1, xe - 0.015, ...ord(d * 0.85, d * 0.92), 0.54, 0.64, 0.01, 0.02);
    k.endPanel("alloy", -1, xe - 0.015, ...ord(d * 0.56, d * 0.71), 0.54, 0.64, 0.01, 0.02);
  }
  k.endPanel("plate", -1, xe, -0.26, 0.26, 0.425, 0.515, 0.012, 0.02);
}

// ---------------------------------------------------------------------------
// the wheels

const spinName = (steer: boolean, side: number): string => `wheel-${steer ? "front" : "rear-1"}-${side < 0 ? "left" : "right"}${steer ? "-spin" : ""}`;

/** A 16 inch steel wheel: the tyre and in it, rolling, the silver rim with its ring of round holes and the black cap over five nuts. */
export function dailyWheel(k: Kit, x: number, r: number, z0: number, z1: number, at: WheelPlace): void {
  const ay = axleY(r);
  const f = at.side;
  const w = z1 - z0;
  const zi = f > 0 ? z0 : z1;
  const n = TYRE_SIDES;
  const on = (rr: number, i: number, d: number): Vec3 => {
    const a = ((i + 0.5) * 2 * Math.PI) / n;
    return [x + rr * Math.cos(a), ay + rr * Math.sin(a), zi + f * d];
  };
  // rings from (depth, radius) to the next, wound to look outwards from the wheel
  const turned = (mat: string, rows: ReadonlyArray<readonly [number, number]>): void => {
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) {
      const [[d0, r0], [d1, r1]] = [rows[j]!, rows[j + 1]!];
      const [a, b, c, e] = [on(r0, i, d0), on(r0, i + 1, d0), on(r1, i + 1, d1), on(r1, i, d1)];
      const q = f > 0 ? [a, b, c, e] : [b, a, e, c];
      if (r0 > 0) k.m.tri(mat, q[0]!, q[1]!, r1 > 0 ? q[2]! : on(0, 0, d1));
      if (r1 > 0) k.m.tri(mat, q[0]!, q[2]!, q[3]!);
    }
  };
  turned("rubber", [[0, 0], [0, r], [w - 0.03, r], [w, 0.93 * r], [w - 0.006, 0.64 * r]]);
  k.m.spin(spinName(at.steer, at.side), [x, ay, (z0 + z1) / 2], () => {
    turned("rim", [[w - 0.02, 0.655 * r], [w + 0.004, 0.625 * r], [w - 0.035, 0.575 * r], [w - 0.022, 0.5 * r], [w - 0.012, 0.36 * r], [w - 0.012, 0.3 * r]]);
    turned("hub", [[w - 0.02, 0.35 * r], [w + 0.008, 0.31 * r], [w + 0.012, 0]]);
    const spot = (mat: string, rc: number, a: number, e: number, d: number): void => {
      const q = [0, 1, 2, 3, 4, 5].map((j): Vec3 => [x + rc * Math.cos(a) + e * Math.cos((j * Math.PI) / 3), ay + rc * Math.sin(a) + e * Math.sin((j * Math.PI) / 3), zi + f * d]);
      k.m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!, q[0]!, q[3]!, q[4]!, q[0]!, q[4]!, q[5]!], [0, 0, f]);
    };
    for (let i = 0; i < 16; i++) spot("seam", 0.455 * r, (i * Math.PI) / 8, 0.0165, w - 0.011);
    for (let i = 0; i < 5; i++) spot("seam", 0.2 * r, (i * 2 * Math.PI) / 5, 0.017, w + 0.016);
  });
}

/** Adds the rolling clip to a built Daily whose wheels dailyWheel drew. */
export function rollDaily(m: MeshBuilder, r: number): MeshBuilder {
  rollWheels(m, [spinName(true, -1), spinName(true, 1), spinName(false, -1), spinName(false, 1)], 2 * r);
  return m;
}
