// The cars of NS's FLIRT 3 behind the cab (nlFlirtNose.ts): the blue field's round front over the white side,
// the yellow line over the grey hem, doors, marks, the roof fairings with the high cowl behind the cab, the
// equipment in the well, the closed skirts and the motor bogie's arch. Measured with the cameras fitted to 2504
// and 2203 (assets/ns-flirt/SOURCES.md): both agree within 5 cm along the end car's 22.85 m. End cars are
// measured by d behind the crash absorbers' front, middle cars by d behind their front end wall.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { OPENING } from "./sbbFlirtCar.ts";
import { BODY, JOIN, nsLogo, ROOF } from "./nlFlirtNose.ts";
import { cells, inside, put, rect, ribbon, rounded, type At, type Grid, type Tri } from "./leoExpressSkin.ts";

/** `third` is the second middle car of a four-car unit: it has no toilet, so a window more. */
export type NsCar = "end" | "middle" | "third";

// ---------------------------------------------------------------------------
// layout

/** The windows' head, their sill in the low floor, over the bogies and in the first class. */
export const WINDOW: Pt = [1.557, 2.63];
export const SHORT_SILL = 1.738;
export const FIRST: Pt = [1.885, 2.79];
export const DOOR_Y: Pt = [0.76, 3.12];
/** The narrow panes in the leaves: sill, head, width. */
export const LEAF_GLASS = [1.55, 2.79, 0.28] as const;
export const END_DOORS: Pt[] = [[9.42, 10.98], [16.65, 18.22]];
export const END_FIRST: Pt[] = [[5.94, 7.16], [7.79, 8.98]];
export const END_LOW: Pt[] = [[11.33, 12.72], [13.14, 14.53], [14.97, 16.34], [18.57, 19.95]];
export const END_SHORT: Pt[] = [[20.47, 21.68]];
export const MIDDLE_DOORS: Pt[] = [[4.2, 5.75], [11.25, 12.8]];
export const MIDDLE_LOW: Pt[] = [[2.5, 3.85], [6.1, 7.45], [7.83, 9.2], [13.15, 14.5]];
export const THIRD_LOW: Pt[] = [[2.5, 3.85], [6.1, 7.45], [7.83, 9.2], [9.57, 10.9], [13.15, 14.5]];
export const MIDDLE_SHORT: Pt[] = [[0.87, 2.03], [14.97, 16.13]];
/** Paint on the sides: the hem's grey, the yellow line, the white, the blue field, the white stripe under the roof. */
export const LINE: Pt = [0.69, 0.775];
export const FIELD: Pt = [1.41, 3.24];
/** The blue field's round front edge, [y, d]. */
const FIELD_FRONT: readonly Pt[] = [[1.41, 5.05], [1.43, 4.76], [1.475, 4.5], [1.56, 4.22], [1.65, 4.0], [1.78, 3.75], [1.9, 3.57], [2.0, 3.46], [2.1, 3.405], [2.2, 3.4], [2.33, 3.44], [2.5, 3.54], [2.7, 3.695], [2.88, 3.88], [3.03, 4.09], [3.14, 4.31], [3.21, 4.55], [3.24, 4.85]];
/** The motor bogie's arch in the skirt. */
const ARCH: readonly Pt[] = [[2.98, BODY.B], [3.025, 0.617], [3.25, 0.858], [3.59, 0.99], [3.94, 1.03], [5.79, 1.03], [6.24, 0.934], [6.42, 0.812], [6.75, 0.602], [6.8, BODY.B]];

// ---------------------------------------------------------------------------
// paint on the upright sides

/** Convex outlines [d, y] on side s, `proud` off the side. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void {
  const z = s * (BODY.W + proud), pts: Vec3[] = [];
  for (const poly of polys) for (let i = 1; i + 1 < poly.length; i++) for (const k of [0, i, i + 1]) pts.push([X(poly[k]![0]), poly[k]![1], z]);
  if (pts.length) m.facets(mat, pts, [0, 0, s]);
}
/** Outlines read from their left end, [u, v] from (d, y), on side s of a car whose front lies at e. */
const read = (polys: ReadonlyArray<readonly Pt[]>, e: number, s: number, d: number, y: number): Pt[][] => polys.map((q) => q.map((p): Pt => [d - s * e * p[0], y + p[1]]));
/** A text centred on u = 0, its foot at v = 0. */
function letters(text: string, h: number, w: number, gap: number, stroke: number): Pt[][] {
  const t = strokeText(text, -strokeWidth(text, w, gap) / 2, 0, h, w, gap, false, stroke), out: Pt[][] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!].map((p): Pt => [p[0], p[1]]));
  return out;
}
/** The class figures, 0.35 m high, centred on u = 0. */
const ONE: Pt[][] = [[[-0.012, 0], [0.052, 0], [0.052, 0.355], [0.012, 0.355], [-0.012, 0.335]], [[-0.012, 0.335], [-0.07, 0.29], [-0.07, 0.225], [-0.012, 0.265]]];
const TWO: Pt[][] = ribbon([[-0.066, 0.225], [-0.066, 0.285], [-0.035, 0.324], [0.03, 0.324], [0.06, 0.29], [0.06, 0.225], [-0.054, 0.026], [0.09, 0.026]], 0.052);
const frame = (d0: number, d1: number, y0: number, y1: number, r: number, w: number): Pt[][] => {
  const a = rounded(d0, d1, y0, y1, r), b = rounded(d0 + w, d1 - w, y0 + w, y1 - w, r - w);
  return a.map((p, i): Pt[] => { const j = (i + 1) % a.length; return [p, a[j]!, b[j]!, b[i]!]; });
};

function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: NsCar, length: number): void {
  const end = car === "end", doors = end ? END_DOORS : MIDDLE_DOORS;
  m.scope("paint", () => {
    if (end) {
      // white ahead of the blue field's round front
      const white: Pt[][] = [];
      for (let i = 0; i + 1 < FIELD_FRONT.length; i++) { const a = FIELD_FRONT[i]!, b = FIELD_FRONT[i + 1]!; white.push([[JOIN - 0.03, a[0]], [a[1], a[0]], [b[1], b[0]], [JOIN - 0.03, b[0]]]); }
      flat(m, X, s, "white", white, 0.0025);
    }
    // the white foot and the yellow line between the doors, the blue brought down beside them
    let from = end ? 6.6 : 0;
    const spans: Pt[] = [], TOP = BODY.A + 0.01;
    for (const o of doors) { spans.push([from, o[0] - 0.1]); from = o[1] + 0.1; }
    spans.push([from, length]);
    for (let i = 0; i < spans.length; i++) {
      const w = spans[i]!;
      // on an end car they begin along the motor bogie's arch
      const arch = end && i === 0, lead: Pt[] = arch ? [[6.605, LINE[0]], [6.48, LINE[1]]] : [[w[0], LINE[0]], [w[0], LINE[1]]];
      flat(m, X, s, "yellow", [[lead[0]!, [w[1], LINE[0]], [w[1], LINE[1]], lead[1]!]], 0.0025);
      flat(m, X, s, "white", arch ? [[[5.79, 1.03], [6.24, 0.934], [6.24, TOP], [5.79, TOP]], [[6.24, 0.934], [6.42, 0.812], [6.42, TOP], [6.24, TOP]], [[6.42, 0.812], [6.48, LINE[1]], [w[1], LINE[1]], [w[1], TOP], [6.42, TOP]]] : [rect(w[0], w[1], LINE[1], TOP)], 0.0025);
    }
    for (const o of doors) for (const w of [[o[0] - 0.1, o[0] - 0.002], [o[1] + 0.002, o[1] + 0.1]] as Pt[]) flat(m, X, s, "blue", [rect(w[0], w[1], LINE[0], FIELD[0] + 0.004)], 0.0025);
  });
  m.scope("doors", () => {
    for (const o of doors) {
      // the rail over the door, the dark step under it, the leaves' joint, the opening button
      m.rod("railBlue", [X(o[0] - 0.42), 3.19, s * (BODY.W + 0.008)], [X(o[1] + 0.42), 3.19, s * (BODY.W + 0.008)], 0.013, 4);
      const x0 = Math.min(X(o[0] + 0.02), X(o[1] - 0.02)), x1 = Math.max(X(o[0] + 0.02), X(o[1] - 0.02));
      block(m, "stepDark", x0, x1, 0.66, 0.745, ...side(s, 1.36, 1.44));
      const mid = (o[0] + o[1]) / 2;
      flat(m, X, s, "signGreen", [rect(mid - 0.115, mid - 0.075, 1.72, 1.79)], 0.034);
      for (const k of [-1, 1]) flat(m, X, s, "signOrange", [ngon(8, 0.035, 0, mid + k * 0.39, 2.97).map((p): Pt => [p[0], p[1]])], 0.034);
    }
  });
  m.scope("ns logo", () => {
    const d = end ? 13.86 : 8.6;
    flat(m, X, s, "blue", read(nsLogo(0, 0, 0.42), e, s, d, 1.08), 0.005);
  });
  m.scope("class figures", () => {
    if (end) {
      flat(m, X, s, "white", [rect(5.91, 9.0, 2.857, 2.9)], 0.004);
      flat(m, X, s, "white", read(ONE, e, s, 7.47, 2.31), 0.004);
    }
    for (const d of end ? [14.75, 20.21] : [2.265, 7.64, 14.735]) flat(m, X, s, "white", read(TWO, e, s, d, 2.3), 0.004);
  });
  m.scope("marks", () => {
    for (const d of end ? [11.82, 19.1] : [6.55, 13.6]) { flat(m, X, s, "signRed", [rect(d - 0.05, d + 0.05, 0.96, 1.08)], 0.004); flat(m, X, s, "white", [rect(d + 0.012, d + 0.03, 0.99, 1.05)], 0.0055); }
    if (end) for (const d of [7.81, 8.31]) flat(m, X, s, "seamDark", [rect(d - 0.025, d + 0.025, 0.99, 1.05)], 0.004);
    // the vehicle's number on the hem beside the joint, small jacking marks
    const uic = end ? "NL NS 94 84 4960003-7" : "NL NS 94 84 4965003-2";
    flat(m, X, s, "lettering", read(letters(uic, 0.07, 0.04, 0.016, 0.012), e, s, end ? 19.05 : 14.1, 0.6), 0.004);
    for (const d of end ? [9.0, 13.2, 20.2, 20.7] : [1.4, 1.9, 6.4, 15.3]) flat(m, X, s, "lettering", [rect(d, d + 0.07, 0.62, 0.645)], 0.004);
    // the white hood of the gangway pressed out of the sides either side of the joints
    const hood = (d0: number, k: number): void => flat(m, X, s, "hoodWhite", [
      [[d0, 1.18], [d0, 1.235], [d0 + k * 1.02, 1.235], [d0 + k * 0.965, 1.18]].map((p): Pt => [p[0]!, p[1]!]), [[d0 + k * 0.965, 1.18], [d0 + k * 1.02, 1.235], [d0 + k * 1.1, 0.79], [d0 + k * 1.05, 0.79]].map((p): Pt => [p[0]!, p[1]!]),
    ], 0.012);
    hood(length, -1);
    if (!end) hood(0, 1);
  });
  if (end) cabSide(m, X, s);
}

/** The driver's door and its fittings behind the cab's joint, the equipment hatch through the blue field's edge. */
function cabSide(m: MeshBuilder, X: At, s: number): void {
  m.scope("cab door", () => {
    flat(m, X, s, "seamPale", frame(2.3, 2.785, 1.34, 3.04, 0.07, 0.013), 0.005);
    flat(m, X, s, "seamPale", frame(2.365, 2.735, 2.37, 3.01, 0.07, 0.012), 0.005);
    flat(m, X, s, "maskBlack", [rounded(2.39, 2.71, 2.395, 2.985, 0.06)], 0.006);
    flat(m, X, s, "cabSideGlass", [rounded(2.415, 2.685, 2.42, 2.96, 0.05)], 0.009);
    for (const y of [2.2, 1.55]) { flat(m, X, s, "seamPale", [rounded(2.335, 2.435, y - 0.12, y + 0.12, 0.045)], 0.005); flat(m, X, s, "white", [rounded(2.345, 2.425, y - 0.11, y + 0.11, 0.035)], 0.007); m.rod("grab", [X(2.35), y + 0.07, s * (BODY.W + 0.025)], [X(2.42), y + 0.07, s * (BODY.W + 0.025)], 0.014, 5); }
    // the gutter over it, the grab rails on their feet, the steps let into the grey
    m.rod("grab", [X(2.27), 3.09, s * (BODY.W + 0.01)], [X(3.05), 3.09, s * (BODY.W + 0.01)], 0.014, 4);
    for (const d of [2.17, 2.93]) {
      m.rod("grab", [X(d), 1.17, s * (BODY.W + 0.045)], [X(d), 2.64, s * (BODY.W + 0.045)], 0.015, 6);
      for (const y of [1.2, 2.6]) m.rod("grab", [X(d), y, s * (BODY.W - 0.02)], [X(d), y, s * (BODY.W + 0.045)], 0.014, 5);
    }
    for (const y of [[0.95, 1.12], [0.595, 0.74]] as Pt[]) { flat(m, X, s, "stepDark", [rect(2.4, 2.72, y[0], y[1])], 0.004); flat(m, X, s, "grab", [rect(2.39, 2.73, y[0] - 0.018, y[0])], 0.004); }
    flat(m, X, s, "seamPale", frame(2.86, 3.02, 0.85, 0.925, 0.012, 0.008), 0.004);
    flat(m, X, s, "seamDark", [rect(JOIN, 3.03, 0.772, 0.782)], 0.004);
    // the socket's lid beside it
    flat(m, X, s, "seamPale", frame(3.15, 3.31, 1.8, 2.1, 0.03, 0.008), 0.005);
    flat(m, X, s, "blue", [rect(3.235, 3.275, 1.94, 2.02)], 0.005);
    flat(m, X, s, "seamDark", [rect(3.185, 3.22, 1.91, 1.945), rect(3.235, 3.27, 1.89, 1.925)], 0.005);
  });
  m.scope("hatch", () => {
    flat(m, X, s, "hatchLine", frame(3.52, 4.5, 1.435, 2.43, 0.13, 0.011), 0.005);
    flat(m, X, s, "hatchLine", frame(3.97, 4.07, 2.1, 2.2, 0.012, 0.008), 0.005);
  });
}

// ---------------------------------------------------------------------------
// the roof: a fairing over each side, the equipment standing in the well between them, on an end car
// closed over to the full crown from the cab to 11.5 m

const WELL = 3.66;
const COWL_END = 11.55;
const LOW: readonly Pt[] = ROOF.slice(0, 3);
const INNER: readonly Pt[] = [LOW[2]!, [3.728, 1.12], [WELL, 1.1], [WELL, 0]];
const rows = (d0: number, d1: number, line: readonly Pt[]): Grid => [d0, d1].map((d) => line.map((p): Vec3 => [d, p[0], p[1]]));
/** The cowl's dark grey crown over the blue of the fairing. */
const GREY: number = 3.825;
const COWL: readonly Tri[] = cells(rows(JOIN, COWL_END, ROOF), 1, (_i, j) => (ROOF[j]![0] >= GREY ? "roofDark" : "roofBlue"));

/** Outlines [d, y] on the fairing, pushed out along its slope. */
function onRoof(m: MeshBuilder, X: At, e: number, s: number, skin: readonly Tri[], mat: string, outlines: ReadonlyArray<readonly Pt[]>, proud: number): void {
  put(m, X, e, inside(skin, 0, outlines, mat).map((t) => ({ ...t, p: t.p.map((p): Vec3 => [p[0], p[1] + 0.72 * proud, p[2] + 0.69 * proud]) })), s);
}
/** A panel leaning back as it rises like the cab's joint: its span at the foot, how far behind its head lies. */
const leaning = (d0: number, d1: number, y0: number, y1: number, behind: number): Pt[] => [[d0, y0], [d1, y0], [d1 + behind, y1], [d0 + behind, y1]];

function roof(m: MeshBuilder, X: At, e: number, car: NsCar, length: number): void {
  const end = car === "end", from = end ? COWL_END : 0;
  const low = cells(rows(from, length, LOW), 1, () => "roofBlue"), all: readonly Tri[] = end ? [...COWL, ...low] : low;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  for (const s of [1, -1]) m.scope(s > 0 ? "fairing right" : "fairing left", () => {
    put(m, X, e, all, s);
    put(m, X, e, cells(rows(from, length, INNER), 1, () => "roofWell"), s);
    // the joint over the white stripe, the panels' joints, the small slots along their foot
    const lines: Pt[][] = [rect(end ? JOIN : 0, length, 3.44, 3.45)], ticks: Pt[][] = [];
    const joints = end ? [5.17, 9.95, 13.4, 16.9, 20.2] : [3.1, 6.6, 10.1, 13.6];
    for (const d of joints) lines.push(end && d < COWL_END ? leaning(d, d + 0.01, 3.45, 4.0, 0.7) : leaning(d, d + 0.01, 3.45, 3.725, 0.12));
    const slots = end ? [2.4, 3.24, 4.26, 5.05, 5.28, 6.46, 7.45, 9.83, 10.06, 11.0, 12.1, 13.28, 13.52, 14.7, 15.8, 16.78, 17.02, 18.2, 19.2, 20.08, 20.32, 21.4] : [0.7, 1.9, 2.98, 3.22, 4.3, 5.4, 6.48, 6.72, 7.8, 8.9, 9.98, 10.22, 11.3, 12.4, 13.48, 13.72, 14.8, 16.1];
    for (const d of slots) ticks.push(leaning(d, d + 0.03, 3.555, 3.615, 0.03));
    onRoof(m, X, e, s, all, "seamDark", lines, 0.003);
    onRoof(m, X, e, s, all, "slotDark", ticks, 0.004);
    if (!end) return;
    m.scope("cowl panels", () => {
      // two columns of short slots behind the cab, a small pane beside them, two louvred panels over the first door
      for (let i = 0; i < 8; i++) for (const k of [0, 1]) { const d = 2.32 + i * 0.065 + k * 0.33 + (i % 2) * 0.04, y = 3.6 + i * 0.048; onRoof(m, X, e, s, COWL, "slotDark", [leaning(d, d + 0.19, y, y + 0.024, 0.02)], 0.004); }
      onRoof(m, X, e, s, COWL, "seamDark", [leaning(3.66, 4.18, 3.84, 4.0, 0.42)], 0.004);
      onRoof(m, X, e, s, COWL, "paneGrey", [leaning(3.72, 4.15, 3.85, 3.99, 0.38)], 0.007);
      for (const d of [7.8, 8.75]) {
        onRoof(m, X, e, s, COWL, "seamDark", [leaning(d, d + 0.92, 3.6, 4.01, 0.72)], 0.004);
        onRoof(m, X, e, s, COWL, "louvre", [leaning(d + 0.045, d + 0.875, 3.615, 4.0, 0.69)], 0.007);
        for (let i = 1; i < 4; i++) onRoof(m, X, e, s, COWL, "louvreLine", [leaning(d + 0.045 + i * 0.207, d + 0.06 + i * 0.207, 3.63, 3.985, 0.65)], 0.01);
      }
    });
  });
  if (end) m.scope("cowl end", () => {
    // closed down to the well
    const x = X(COWL_END), half: Pt[] = [...INNER.slice(0, 3).reverse(), ...ROOF.slice(3)], ring: Pt[] = [...half, ...half.slice(0, -1).reverse().map((p): Pt => [p[0], -p[1]])], pts: Vec3[] = [];
    for (let i = 1; i + 1 < ring.length; i++) for (const k of [0, i, i + 1]) pts.push([x, ring[k]![0], ring[k]![1]]);
    m.facets("slotDark", pts, [-e, 0, 0]);
  });
  for (const d of end ? [length] : [0, length]) m.scope("end wall", () => endWall(m, X, d, d === 0 ? -1 : 1, e));

  /** A case with chamfered edges in the well, louvres along its sides, fans on its top. */
  const unit = (mat: string, d0: number, d1: number, y1: number, hw: number, fans: number): void => {
    const x0 = Math.min(X(d0), X(d1)), x1 = Math.max(X(d0), X(d1)), q: Ring = [[-hw, WELL], [hw, WELL], [hw, y1 - 0.09], [hw - 0.13, y1], [-hw + 0.13, y1], [-hw, y1 - 0.09]];
    m.sweep(mat, "x", q, x0, q, x1);
    for (let i = 0; i < fans; i++) { const c = X(d0 + ((d1 - d0) * (i + 0.5)) / fans); m.prism("slotDark", ngon(16, 0.33, 0, c, 0), y1 - 0.03, y1 + 0.01); m.prism(mat, ngon(8, 0.09, 0, c, 0), y1, y1 + 0.022); }
    const n = Math.max(2, Math.round((d1 - d0) / 0.75)), w = (d1 - d0) / n;
    for (const s of [1, -1]) for (let i = 0; i < n; i++) { const z = side(s, hw - 0.01, hw + 0.006); if (i % 3 === 2) continue; cube("slotDark", d0 + w * (i + 0.1), d0 + w * (i + 0.9), WELL + 0.12, y1 - 0.13, z[0], z[1]); }
    for (let i = 1; i < n; i += 2) cube("seamDark", d0 + w * i - 0.01, d0 + w * i + 0.01, y1 - 0.01, y1 + 0.007, -hw + 0.14, hw - 0.14);
  };
  const post = (d: number, z: number, h: number): void => {
    m.rod("insulator", [X(d), WELL - 0.01, z], [X(d), WELL + h, z], 0.035, 8);
    for (let k = 0; k < 3; k++) m.rod("insulator", [X(d), WELL + 0.08 + k * 0.09, z], [X(d), WELL + 0.11 + k * 0.09, z], 0.06, 8);
  };
  /** Cables looping from the well over a car's end toward the next car's. */
  const cables = (d: number, k: number): void => {
    for (const z of [-0.57, -0.19, 0.19, 0.57]) {
      const h = 0.5 - Math.abs(z) * 0.12, run: Vec3[] = [[X(d - k * 1.7), WELL + 0.14, z * 1.1], [X(d - k * 1.05), WELL + h * 0.85, z * 1.1], [X(d - k * 0.35), WELL + h * 0.9, z], [X(d + k * 0.02), WELL + h * 0.55, z], [X(d + k * 0.2), WELL + 0.04, z]];
      for (let i = 0; i + 1 < run.length; i++) m.rod("cable", run[i]!, run[i + 1]!, 0.028, 5, i === 3);
    }
    cube("caseDark", d - k * 1.35, d - k * 1.27, WELL, WELL + 0.42, -0.72, 0.72);
  };
  m.scope("roof equipment", () => {
    if (end) {
      // the horns, aerials and the driver's air conditioning on the crown behind the cab
      cube("caseDark", 2.75, 3.3, 4.08, 4.25, -0.42, 0.42);
      for (const z of [0.2, -0.2]) m.rod("slotDark", [X(2.7), 4.18, z], [X(2.76), 4.18, z], 0.075, 10);
      cube("caseGrey", 3.4, 4.7, 4.08, 4.225, -0.5, 0.5);
      cube("slotDark", 3.55, 4.55, 4.22, 4.234, -0.38, 0.38);
      for (const z of [0.3, -0.3]) for (const d of [4.75, 5.05]) m.rod("hose", [X(d), 4.1, z], [X(d + 0.24), 4.2, z], 0.06, 7);
      cube("caseDark", 5.45, 5.95, 4.06, 4.2, -0.45, 0.45);
      cube("caseGrey", 7.7, 9.1, 4.07, 4.17, -0.4, 0.4); m.rod("slotDark", [X(7.4), 4.13, 0.25], [X(7.7), 4.13, 0.25], 0.05, 7); m.rod("slotDark", [X(7.4), 4.13, -0.25], [X(7.7), 4.13, -0.25], 0.05, 7);
      // the converters' case behind the cowl, its open front, the drum and the cables to the next car
      cube("slotDark", 11.75, 12.35, WELL, 3.98, -0.82, 0.82);
      unit("caseGrey", 12.4, 16.7, 4.13, 0.86, 2);
      cube("caseDark", 17.1, 18.9, WELL, 3.86, -0.7, 0.7);
      m.rod("hose", [X(19.2), WELL + 0.2, 0], [X(20.55), WELL + 0.2, 0], 0.24, 12);
      cables(length, 1);
      return;
    }
    // the pantograph's arresters in their brackets, the louvred air conditioning, cases and the pale drum behind it
    for (const d of [0.35, 2.75]) for (const z of [0.78, -0.78]) { post(d, z, 0.44); cube("caseGrey", d - 0.09, d + 0.09, WELL, WELL + 0.1, z - 0.13, z + 0.13); }
    cube("caseGrey", 3.2, 4.2, WELL, 3.92, -0.66, 0.66);
    unit("caseGrey", 4.5, 9.95, 4.14, 0.88, 2);
    cube("caseDark", 10.2, 11.2, WELL, 3.98, -0.72, 0.72);
    m.rod("drumPale", [X(11.35), WELL + 0.2, 0.42], [X(12.2), WELL + 0.2, 0.42], 0.2, 12); m.rod("drumPale", [X(11.35), WELL + 0.2, -0.42], [X(12.2), WELL + 0.2, -0.42], 0.2, 12);
    cube("caseGrey", 12.4, 14.7, WELL, 3.93, -0.75, 0.75);
    cables(length, 1);
  });
}

/** A car's inner end over the kit's wall: dark, closed up to the fairings, a dark edge at the corners, the joint's dampers low beside it. */
function endWall(m: MeshBuilder, X: At, d: number, out: number, e: number): void {
  const x = X(d + out * 0.001), half: Pt[] = [...LOW, ...INNER.slice(1, 3)];
  const ring: Pt[] = [[1.0, BODY.W], ...half, ...[...half].reverse().map((p): Pt => [p[0], -p[1]]), [1.0, -BODY.W]], pts: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) for (const k of [0, i, i + 1]) pts.push([x, ring[k]![0], ring[k]![1]]);
  m.facets("endDark", pts, [-out * e, 0, 0]);
  const cube = (mat: string, k0: number, k1: number, y0: number, y1: number, z: [number, number]): void => { const p = X(d + out * k0), q = X(d + out * k1); block(m, mat, Math.min(p, q), Math.max(p, q), y0, y1, z[0], z[1]); };
  for (const s of [1, -1]) {
    cube("rubber", -0.02, 0.12, 0.98, 3.42, side(s, 1.36, 1.405));
    m.rod("rubber", [X(d + out * 0.05), 2.95, s * 1.08], [X(d + out * 0.05), 0.95, s * 1.08], 0.025, 6);
    cube("caseDark", -0.16, 0.2, 0.7, 0.96, side(s, 1.3, 1.45));
    m.rod("damper", [X(d - out * 0.2), 0.66, s * 1.41], [X(d + out * 0.22), 0.66, s * 1.41], 0.045, 8);
  }
}

// ---------------------------------------------------------------------------
// under the floor

/** An outline [d, y] drawn as a plate between z0 and z1 on side s. */
function sheet(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], z0: number, z1: number): void {
  const q = poly.map((p): [number, number] => [X(p[0]), p[1]]);
  let sum = 0;
  for (let i = 0; i < q.length; i++) { const a = q[i]!, b = q[(i + 1) % q.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  extrude(m, mat, "z", sum > 0 ? q : q.map((_, i): [number, number] => q[q.length - 1 - i]!), side(s, z0, z1));
}

/** The skirts closed again round the motor bogie's arch and over the joints' bogies, the equipment pan between them. */
function underfloor(m: MeshBuilder, X: At, end: boolean, trucks: readonly number[], length: number): void {
  const H = BODY.A, W = BODY.W, B = BODY.B, a = trucks[0]! + OPENING, b = trucks[1]! - OPENING;
  for (const s of [1, -1]) m.scope("skirt", () => {
    if (end) {
      sheet(m, X, s, "grey", [[JOIN + 0.004, B], ARCH[0]!, ARCH[1]!, [ARCH[1]![0], H], [JOIN + 0.004, H]], W - 0.029, W);
      for (let i = 1; i + 2 < ARCH.length; i++) sheet(m, X, s, "grey", [ARCH[i]!, ARCH[i + 1]!, [ARCH[i + 1]![0], H], [ARCH[i]![0], H]], W - 0.029, W);
      sheet(m, X, s, "grey", [ARCH[8]!, ARCH[9]!, [a - 0.004, B], [a - 0.004, H], [ARCH[8]![0], H]], W - 0.029, W);
      // the white body over the arch: the lifting plate, the blue marks beside it
      flat(m, X, s, "white", [rect(4.34, 5.38, 0.985, 1.05)], 0.006);
      for (const d of [4.06, 5.62]) flat(m, X, s, "blue", [rect(d, d + 0.055, 1.12, 1.2)], 0.004);
    } else sheet(m, X, s, "grey", rect(0, a, B, H), W - 0.029, W);
    sheet(m, X, s, "grey", rect(b, length, B, H), W - 0.029, W);
  });
  m.scope("frame", () => {
    const pan: Ring = [[-0.98, 0.42], [0.98, 0.42], [1.17, 0.5], [1.25, B + 0.004], [-1.25, B + 0.004], [-1.17, 0.5]];
    const x0 = Math.min(X(a - 0.02), X(b + 0.02)), x1 = Math.max(X(a - 0.02), X(b + 0.02));
    m.sweep("under", "x", pan, x0, pan, x1);
    if (!end) return;
    // the grey bracket from the body down to the motor bogie's yaw damper, outside its brown frame
    for (const s of [1, -1]) {
      const c = trucks[0]!;
      sheet(m, X, s, "caseGrey", [[c - 0.3, 0.98], [c - 0.2, 0.86], [c + 0.08, 0.81], [c + 0.62, 0.81], [c + 0.62, 0.98]], 1.255, 1.3);
      sheet(m, X, s, "caseGrey", [[c + 0.62, 0.98], [c + 0.62, 0.86], [c + 0.74, 0.74], [c + 0.77, 0.42], [c + 0.88, 0.42], [c + 0.89, 0.8]], 1.255, 1.3);
      m.rod("signRed", [X(c - 0.4), 0.72, s * 1.275], [X(c - 0.4), 0.79, s * 1.275], 0.046, 8);
      m.rod("damper", [X(c - 0.4), 0.4, s * 1.275], [X(c - 0.4), 1.0, s * 1.275], 0.04, 8);
      m.rod("damper", [X(c - 0.02), 0.42, s * 1.29], [X(c + 0.72), 0.58, s * 1.29], 0.05, 8);
    }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function nsCarFittings(m: MeshBuilder, XB: At, car: NsCar, bodyLength: number, trucks: readonly number[]): void {
  const end = car === "end", from = end ? JOIN : 0;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), length = bodyLength + from;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, car, length)); });
  m.scope("roof", () => roof(m, X, e, car, length));
  m.scope("underfloor", () => underfloor(m, X, end, trucks.map((d) => d + from), length));
}
