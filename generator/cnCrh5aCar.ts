// The CRH5A's cars behind the nose (cnCrh5aNose.ts): the roof - two fairings along its edges, lids
// between them and the open wells of the resistor and the pantograph - with its grilles, the skirts,
// doors, stripe and lettering. Places measured with the cameras fitted to 5034 (left side) and 5087
// (right side), which agree within 3 cm, the roofs on 5006 seen from above (assets/cr-crh5a/SOURCES.md):
// body d runs from the coach body's front end, the end car's 7.4 m behind its tip. What the restyled
// CRH5G shares - skirts, bays, lettering, the cars' ends, the insulators - is drawn by its module.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { LeafShape } from "./usTransit.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import { block } from "./vehicleParts.ts";
import type { At } from "./cnCrh380clSkin.ts";
import { BODY, JOIN, SKIRT_END, skirtAt, STRIPE } from "./cnCrh5aNose.ts";
import { carEnds, carNumber, insulatorRod, name, oval, painter, skirtMarks, skirts, trayGear, type NameAt } from "./cnCrh5gCar.ts";

const cm = (v: number): number => Math.round(v * 1e4) / 1e4;
/** A place on the end car given behind its tip. */
const tip = (a: number, b: number): Pt => [cm(a - JOIN), cm(b - JOIN)];
export const MID_BODY = 25.0 - 0.5;
export const END_BODY = cm(27.6 - 0.25 - 0.07 - JOIN);

/** The doors: sill, the leaf's head, its window; the passenger doors reach on up to DOOR_TOP and down over the skirt to DOOR_FOOT. */
export const DOOR: readonly [number, number, number, number] = [1.25, 3.12, 2.03, 2.7];
const DOOR_TOP = 3.32, DOOR_FOOT = 0.76;
export const END_DOORS: readonly Pt[] = [tip(7.72, 8.56), tip(26.11, 27.08)];
export const MID_DOORS: readonly Pt[] = [[0.2, 1.17], [MID_BODY - 1.17, MID_BODY - 0.2]];
/** The crew's door behind the cab has no window: a white field over the kit's, the narrow leaf's outline and its two latches. */
const CREW: readonly Pt[] = [[0.14, 1.36], [0.2, 1.3], [0.64, 1.3], [0.7, 1.36], [0.7, 2.8], [0.66, 2.94], [0.55, 3.02], [0.29, 3.02], [0.18, 2.94], [0.14, 2.8]];
export const CREW_LEAF: readonly LeafShape[] = [
  { mat: "white", inner: true, door: 0, proud: 0.013, pts: [[-0.05, 1.22], [0.89, 1.22], [0.89, 3.15], [-0.05, 3.15]] },
  { mat: "seam", inner: true, door: 0, proud: 0.0135, pts: CREW },
  { mat: "white", inner: true, door: 0, proud: 0.0165, pts: CREW.map(([u, y]): Pt => [u + (u < 0.42 ? 0.012 : -0.012), y + (y < 2 ? 0.012 : -0.012)]) },
  { mat: "slot", inner: true, door: 0, proud: 0.0195, pts: [[0.5, 2.18], [0.62, 2.18], [0.62, 2.34], [0.5, 2.34]] },
  { mat: "slot", inner: true, door: 0, proud: 0.0195, pts: [[0.5, 1.58], [0.62, 1.58], [0.62, 1.74], [0.5, 1.74]] },
];
export const DOOR_SHAPES: readonly LeafShape[] = [{ mat: "glass", inner: true, pts: oval(0.485, 2.365, 0.235, 0.335, 20, 0.6), proud: 0.0125 }];

/** The windows: a narrow pane behind the front door, then seven (nine in an intermediate car) 1.33 m wide, 1.883 m apart. */
export const PANE_Y: Pt = [2.03, 2.7];
const panes = (d0: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [cm(d0 + i * 1.883), cm(d0 + i * 1.883 + 1.33)]);
export const END_WINDOWS: readonly Pt[] = [tip(9.0, 9.6), ...panes(cm(10.15 - JOIN), 7)];
export const MID_WINDOWS: readonly Pt[] = [[3.0, 3.61], ...panes(4.17, 9)];
/** The destination displays beside the passenger doors, the class signs under them. */
const DISPLAY_Y: Pt = [2.42, 2.63];
const END_DISPLAYS: readonly Pt[] = [tip(24.71, 25.17)], MID_DISPLAYS: readonly Pt[] = [[2.11, 2.57], [MID_BODY - 2.57, MID_BODY - 2.11]];
/** The stripe on the cars: it ends short of the passenger doors, on the end car it runs on over the crew's door from the nose. */
const END_STRIPE: readonly Pt[] = [[0, END_DOORS[0]![0] - 0.01], [END_DOORS[0]![1] + 0.01, cm(25.8 - JOIN)]], MID_STRIPE: readonly Pt[] = [[1.48, MID_BODY - 1.48]];
/** The name over the third to the fifth window, the emblem ahead of it. */
const NAME: NameAt = { d0: cm(13.54 - JOIN), d1: cm(15.79 - JOIN), y0: 2.88, h: 0.365, w: 0.62, pitch: 0.81, emblem: cm(12.86 - JOIN), emblemW: 0.34 };
/** The pantograph's centre on its car, toward its rear end; its seat on the well's floor. */
export const PANTOGRAPH = MID_BODY - 3.4, SEAT = 4.035;

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

// ---------------------------------------------------------------------------
// the section

/** The roof's arc over the ledge [y, half width], as the nose's hull ends: k 0 the ledge, 8 the crown. */
const arcAt = (k: number): Pt => { const a = (k / 8) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.top - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The skirt's panels [v, d], the nose's skirt run on. */
const panel = (v: number, d: number): Vec3 => { const p = skirtAt(v, 20); return [d, p[1], p[2]]; };
const SKIRT: readonly Pt[] = [2, 1, 0].map((v): Pt => { const p = skirtAt(v, 20); return [v === 0 ? BODY.A - 0.002 : p[1], p[2]]; });
/** The side by height: the skirt, the body, the fairing. */
const SIDE: readonly Pt[] = [...SKIRT, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...[1, 2, 3, 4, 5, 6, 7].map(arcAt)];
const paint = painter(SIDE);

// ---------------------------------------------------------------------------
// roof

/** The fairings end at the arc's sixth point, 0.65 m out: between them lids or an open well. */
const RIM = 6, FLOOR = SEAT;
export type RoofKind = "end" | "pantograph" | "beside" | "middle";
/** Each roof's well (d along the body), its air conditioning's plate and grilles. The pantograph car's well runs out to its end. */
const WELLS: Record<RoofKind, Pt> = { end: tip(15.75, 18.75), pantograph: [18.95, MID_BODY], beside: [17.35, 20.2], middle: [16, 19] };
const PLATES: Record<RoofKind, Pt> = { end: tip(23.35, 26.3), pantograph: [13.9, 16.9], beside: [13.6, 16.6], middle: [11.4, 14.4] };

/** The two fairings and the lids between them, closed at the car's ends and round the well. */
function roofShell(m: MeshBuilder, X: At, L: number, [w0, w1]: Pt): void {
  const e = Math.sign(X(0) - X(1));
  const at = (d: number, k: number, s: number): Vec3 => { const p = arcAt(k); return [X(d), p[0], s * p[1]]; };
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const open = w1 >= L - 1e-6;
  m.scope("roof shell", () => {
    for (const s of [1, -1]) {
      for (let k = 0; k < RIM; k++) { const mid = (k + 0.5) / 8; quad("white", at(0, k, s), at(L, k, s), at(L, k + 1, s), at(0, k + 1, s), [0, mid, s * (1 - mid)]); }
      for (const [a, b] of open ? [[0, w0]] : [[0, w0], [w1, L]]) for (let k = RIM; k < 8; k++) quad("white", at(a!, k, s), at(b!, k, s), at(b!, k + 1, s), at(a!, k + 1, s), [0, 1, 0]);
      // the well's side
      const r = arcAt(RIM), wall = (d: number, y: number): Vec3 => [X(d), y, s * r[1]];
      quad("well", wall(w0, r[0]), wall(w1, r[0]), wall(w1, FLOOR), wall(w0, FLOOR), [0, 0, -s]);
      // the fairing's ends, down to the ledge
      for (const [d, w] of [[0, 1], [L, -1]] as const) {
        const last = d > 0 && open ? RIM : 8, foot: Vec3 = [X(d), BODY.S, s * arcAt(last)[1]];
        for (let k = 0; k < last; k++) m.facets("white", [foot, at(d, k, s), at(d, k + 1, s)], [w * e, 0, 0]);
      }
      // the well's end walls
      for (const [d, w] of open ? [[w0, -1]] : [[w0, -1], [w1, 1]]) {
        const foot: Vec3 = [X(d!), FLOOR, 0];
        m.facets("well", [foot, [X(d!), FLOOR, s * r[1]], at(d!, RIM, s), foot, at(d!, RIM, s), at(d!, 7, s), foot, at(d!, 7, s), at(d!, 8, s)], [w! * e, 0, 0]);
      }
    }
    const z = arcAt(RIM)[1];
    // a well run out to the car's end is closed under its floor
    if (open) quad("white", [X(L), BODY.S, z], [X(L), BODY.S, -z], [X(L), FLOOR, -z], [X(L), FLOOR, z], [-e, 0, 0]);
    quad("well", [X(w0), FLOOR, z], [X(w1), FLOOR, z], [X(w1), FLOOR, -z], [X(w0), FLOOR, -z], [0, 1, 0]);
  });
}
/** The air conditioning's plate on the lids: low sloping ends, a dark panel with the fans' slot. */
function plate(m: MeshBuilder, X: At, [a, b]: Pt): void {
  const T = 4.35, z = 0.6, foot = 4.2, slope = 0.35, e = Math.sign(X(0) - X(1));
  m.scope("air unit", () => {
    const p = (d: number, y: number, w: number): Vec3 => [X(d), y, w], quad = (mat: string, q: readonly Vec3[], n: Vec3): void => m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
    quad("roofG", [p(a + slope, T, z), p(b - slope, T, z), p(b - slope, T, -z), p(a + slope, T, -z)], [0, 1, 0]);
    for (const s of [1, -1]) quad("roofG", [p(a, foot, s * (z + 0.06)), p(b, foot, s * (z + 0.06)), p(b - slope, T, s * z), p(a + slope, T, s * z)], [0, 0.4, s]);
    for (const [d, w] of [[a, 1], [b, -1]] as const) quad("roofG", [p(d, foot, z + 0.06), p(d + w * slope, T, z), p(d + w * slope, T, -z), p(d, foot, -z - 0.06)], [w * e, 1, 0]);
    const mid = (a + b) / 2;
    block(m, "resistor", ...span(X(mid - 0.75), X(mid + 0.75)), T - 0.01, T + 0.02, -0.42, 0.42);
    block(m, "slot", ...span(X(mid - 0.6), X(mid + 0.6)), T + 0.015, T + 0.028, -0.2, 0.2);
  });
}
/** The brake resistor in its well: the box, its bars across. */
function resistorIn(m: MeshBuilder, X: At, [w0, w1]: Pt): void {
  m.scope("resistor", () => {
    const [a, b] = [w0 + 0.55, w1 - 0.35], n = 6;
    block(m, "resistor", ...span(X(a), X(b)), FLOOR - 0.01, 4.15, -0.48, 0.48);
    for (let i = 0; i < n; i++) { const d = a + ((b - a) * (i + 0.5)) / n; block(m, "slot", ...span(X(d - 0.13), X(d + 0.13)), 4.145, 4.165, -0.4, 0.4); }
  });
}
/** The two white camera and lamp boxes on the lid beside the neighbour's pantograph. */
function cameraBoxes(m: MeshBuilder, X: At, d: number): void {
  m.scope("camera boxes", () => {
    for (const z of [-0.5, 0.5]) {
      block(m, "roofG", ...span(X(d - 0.2), X(d + 0.2)), 4.15, 4.42, z - 0.17, z + 0.17);
      m.rod("slot", [X(d + 0.2), 4.34, z], [X(d + 0.215), 4.34, z], 0.07, 8);
    }
  });
}
/** The seams across the fairings with their square latches, the louvred grilles by the air conditioning. */
const END_SEAMS: readonly number[] = [8.64, 10.03, 11.42, 12.81, 14.2, 15.59, 18.83, 19.87, 20.89, 21.92, 22.95, 24.7, 26.35].map((d) => cm(d - JOIN));
const MID_SEAMS: readonly number[] = [1.45, 2.95, 4.35, 5.75, 7.15, 8.55, 9.95, 11.35, 12.75, 14.8, 16.95, 18.8, 20.3, 21.7, 23.1];
const PANTO_SEAMS: readonly number[] = [1.45, 2.95, 4.35, 5.75, 7.15, 8.55, 9.95, 11.35, 13.05, 15.1, 17.3, 18.8, 20.3, 21.7, 23.1];
function fairingMarks(m: MeshBuilder, X: At, s: number, L: number, seams: readonly number[], grilles: readonly Pt[], well: Pt): void {
  const inWell = (d: number): boolean => d > well[0] - 0.05 && d < well[1] + 0.05;
  m.scope("fairing marks", () => {
    paint(m, X, s, "darkSeam", rect(0.05, L - 0.06, BODY.S - 0.016, BODY.S - 0.002), 0.005);
    for (const d of seams) {
      paint(m, X, s, "seam", rect(d - 0.008, d + 0.008, BODY.S, inWell(d) ? arcAt(RIM)[0] - 0.01 : arcAt(7)[0]));
      for (const w of [-0.3, 0.3]) { paint(m, X, s, "seam", rect(d + w - 0.075, d + w + 0.075, 3.635, 3.765)); paint(m, X, s, "white", rect(d + w - 0.066, d + w + 0.066, 3.644, 3.756), 0.008); }
    }
    for (const [a, b] of grilles) {
      paint(m, X, s, "louvreDark", rect(a, b, 3.77, 4.15), 0.006);
      for (let i = 0; i < 7; i++) { const y = 3.792 + i * 0.053; paint(m, X, s, "slat", rect(a + 0.012, b - 0.012, y, y + 0.02), 0.011); }
    }
  });
}
const four = (d0: number): Pt[] => [0, 0.85, 1.68, 2.54].map((k): Pt => [cm(d0 + k), cm(d0 + k + 0.67)]);
const GRILLES: Record<RoofKind, readonly Pt[]> = {
  end: [tip(7.92, 8.38), ...four(cm(22.98 - JOIN))],
  pantograph: four(13.7), beside: four(13.4), middle: four(11.2),
};

// ---------------------------------------------------------------------------
// skirts and sides

const END_BAYS: readonly Pt[] = [tip(22.35, 26.0)], MID_BAYS: readonly Pt[] = [[1.28, 4.93], [MID_BODY - 4.93, MID_BODY - 1.28]];
const ribs = (d0: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [cm(d0 + i * 0.598), cm(d0 + i * 0.598 + 0.51)]);
const END_RIBS: readonly Pt[] = [tip(8.72, 9.0), ...ribs(cm(9.33 - JOIN), 17), tip(19.75, 20.2)], MID_RIBS: readonly Pt[] = ribs(6.95, 17);
const END_JOINTS: readonly number[] = [9.2, 11.17, 13.07, 15.55, 17.4, 19.2, 20.55].map((d) => cm(d - JOIN)), MID_JOINTS: readonly number[] = [5.9, 6.8, 9.35, 11.2, 13.02, 14.86, 17.55, 18.6];
/** The white lifting pads hanging over the bays, by the bay's place on the car [d, d]. */
const PADS: readonly Pt[] = [[-0.55, -0.07], [0.68, 1.17]];

/** What a car carries besides the kit's own; `turned` an intermediate car standing the other way round, `boxes` one beside a pantograph, `number` its place in the train. */
export function carFittings(m: MeshBuilder, X0: At, car: { end: boolean; length: number }, roof: RoofKind, turned = false, boxes = false, number = 3): void {
  const L = car.length, X: At = turned ? (d) => X0(L - d) : X0, from = car.end ? cm(SKIRT_END - JOIN) : 0, well = WELLS[roof];
  const bays = car.end ? END_BAYS : MID_BAYS, doors = car.end ? [END_DOORS[1]!] : MID_DOORS;
  skirts(m, X, from, L, bays, panel, BODY.B);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    m.scope("skirt marks", () => skirtMarks(m, X, s, { ribs: [], joints: car.end ? END_JOINTS : MID_JOINTS, from: car.end ? 8.1 - JOIN : 5.0, to: car.end ? 22.3 - JOIN : MID_BODY - 5.0, ends: [], foot: BODY.A - 0.01 }, paint));
    // the ribbed panels, dark between their upright ribs, and the two handles of the end panels
    m.scope("skirt panels", () => {
      for (const [a, b] of car.end ? END_RIBS : MID_RIBS) {
        paint(m, X, s, "rib", rect(a, b, 0.5, 0.9), 0.0055);
        const n = Math.round((b - a) / 0.13);
        for (let i = 1; i < n; i++) { const d = a + ((b - a) * i) / n; paint(m, X, s, "white", rect(d - 0.019, d + 0.019, 0.51, 0.89), 0.008); }
      }
      for (const [a, b] of car.end ? [tip(8.05, 8.5)] : [[5.12, 5.6], [L - 5.6, L - 5.12]] as Pt[]) for (const y of [0.62, 0.86]) paint(m, X, s, "slot", rect(a, b, y, y + 0.022));
    });
    m.scope("stripe", () => { for (const [a, b] of car.end ? END_STRIPE : MID_STRIPE) paint(m, X, s, "blue", rect(a, b, STRIPE[0], STRIPE[1])); });
    m.scope("doorheads", () => {
      for (const [a, b] of doors) {
        const t = 0.032, c = 0.08;
        paint(m, X, s, "gutter", rect(a - 0.05, b + 0.06, 3.375, 3.4), 0.025);
        paint(m, X, s, "white", rect(a + 0.03, b - 0.03, DOOR[1] - 0.034, DOOR[1] + 0.03), 0.014);
        paint(m, X, s, "white", rect(a + 0.03, b - 0.03, DOOR[0] - 0.03, DOOR[0] + 0.034), 0.014);
        // the black frame round the whole leaf, from over its head down on the skirt
        const p = a - 0.016, q = b + 0.016;
        for (const r of [rect(p, p + t, DOOR_FOOT, DOOR_TOP - c), rect(q - t, q, DOOR_FOOT, DOOR_TOP - c), rect(p, q, DOOR_FOOT - t, DOOR_FOOT), rect(p + c, q - c, DOOR_TOP - t, DOOR_TOP),
          [[p, DOOR_TOP - c], [p + t, DOOR_TOP - c], [p + c, DOOR_TOP - t], [p + c, DOOR_TOP]], [[q, DOOR_TOP - c], [q - c, DOOR_TOP], [q - c, DOOR_TOP - t], [q - t, DOOR_TOP - c]]] as Pt[][]) paint(m, X, s, "rubber", r, 0.018);
      }
    });
    carEnds(m, X, s, car.end ? [L] : [0, L], SIDE.slice(0, SKIRT.length + 4), paint, BODY.S - 0.03);
    m.scope("displays", () => {
      for (const [a, b] of car.end ? END_DISPLAYS : MID_DISPLAYS) {
        paint(m, X, s, "display", rect(a, b, ...DISPLAY_Y as [number, number]), 0.007);
        const near = car.end || a > L / 2 ? b - 0.2 : a;
        paint(m, X, s, "classRed", rect(near, near + 0.2, 1.58, 1.66), 0.006);
      }
    });
    m.scope("lifting pads", () => {
      for (const [a, b] of [...(car.end ? [[4.12 - JOIN, 0.3] as Pt] : []), ...bays]) {
        const mid = car.end && a < 0 ? 5.3 - JOIN : (a + b) / 2, k = car.end && a < 0 ? 1 : a > L / 2 || car.end ? -1 : 1;
        for (const [p, q] of PADS) block(m, "white", ...span(X(mid + k * p), X(mid + k * q)), 0.97, 1.115, ...span(s * 1.555, s * 1.605));
      }
    });
    const run = s * Math.sign(X(0) - X(1)) < 0;
    if (car.end) {
      name(m, X, s, run, NAME, paint);
      carNumber(m, X, s, run, "ZY 504301", 24.22 - JOIN, 25.21 - JOIN, 1.36, !run, paint);
      m.scope("crew door", () => {
        const [a, b] = END_DOORS[0]!;
        paint(m, X, s, "gutter", rect(7.6 - JOIN, 8.82 - JOIN, 3.375, 3.4), 0.025);
        const z = (y: number): number => (y < BODY.Y ? BODY.W : BODY.W * (1 + ((BODY.lean - 1) * (y - BODY.Y)) / (BODY.S - BODY.Y))) + 0.028;
        for (const d of [a - 0.02, b + 0.02]) m.rod("rail", [X(d), 1.24, s * z(1.24)], [X(d), 1.6, s * z(1.6)], 0.02, 6);
        for (const d of [a - 0.02, b + 0.02]) m.rod("rail", [X(d), 1.6, s * z(1.6)], [X(d), 2.52, s * z(2.52)], 0.02, 6);
        // the side lamp's white pod, pointing forward
        const e = Math.sign(X(0) - X(1)), ring = (d: number, h: number, out: number): Vec3[] => ([[-h, -0.02], [-h * 0.8, out], [h * 0.8, out], [h, -0.02]] as Pt[]).map(([y, w]): Vec3 => [X(d - JOIN), 2.86 + y, s * (z(2.86) - 0.028 + w)]);
        const back = ring(7.64, 0.105, 0.1), front = ring(7.2, 0.06, 0.04), quad = (mat: string, q: readonly Vec3[], n: Vec3): void => m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
        for (let i = 0; i < 3; i++) quad("white", [back[i]!, back[i + 1]!, front[i + 1]!, front[i]!], [0, i - 1, s * (i === 1 ? 1 : 0.2)]);
        quad("white", front, [e, 0, 0]);
        quad("slot", back, [-e, 0, 0]);
      });
    } else {
      carNumber(m, X, s, run, `ZE 50430${number}`, 2.1, 3.09, 1.36, run, paint);
      carNumber(m, X, s, run, `ZE 50430${number}`, L - 3.09, L - 2.1, 1.36, !run, paint);
    }
    fairingMarks(m, X, s, L, car.end ? END_SEAMS : roof === "pantograph" ? PANTO_SEAMS : MID_SEAMS, car.end && run ? [...GRILLES[roof], tip(10.87, 11.33)] : GRILLES[roof], well);
  });
  m.scope("roof", () => {
    roofShell(m, X, L, well);
    plate(m, X, PLATES[roof]);
    if (roof === "pantograph") trayGear(m, (d) => X(L - d), false);
    else resistorIn(m, X, well);
    if (boxes) cameraBoxes(m, X, L - 2.6);
    // the lead from the pantograph car ends on an insulator in the neighbour's roof
    if (roof === "end") m.scope("aerial", () => m.rod("slot", [X(26.45 - JOIN), 4.25, 0], [X(26.25 - JOIN), 4.55, 0], 0.012, 4));
    if (boxes) insulatorRod(m, X, [L - 0.6, 4.25, 0], [L - 0.6, 4.6, 0], 0.07, 4);
  });
}
