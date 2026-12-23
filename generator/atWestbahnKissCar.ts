// The WESTbahn KISS's cars behind the nose (atWestbahnKissNose.ts): the paint of the end car and of
// the plain and the striped middle cars, door frames, louvres, displays and lettering, the wheel
// arches, the roof's intakes, the black underframe and the bogies, measured with the same fitted
// cameras and, on the middle cars, along the six-car set at Melk (docs/models/austria-units.md).
// d runs from the car's leading coupling plane, heights above the rail.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { BODY, JOIN, MARK, nameStrokes } from "./atWestbahnKissNose.ts";
import { areaOf, between, curve, cutCell, fit, line, rect, rounded, type Field, type Fitted } from "./atWestbahnKissPaint.ts";

type At = (d: number) => number;
/** The end car, a middle car in plain bands, one with the lime and blue stripes, the same leaning the other way. */
export type KissCar = "end" | "plain" | "striped" | "mirrored";

// ---------------------------------------------------------------------------
// the layout

/** The door leaves, d, their sill and head, and the frame's width round them. */
export const END_DOORS: readonly Pt[] = [[7.83, 9.4], [17.49, 19.06]];
export const MID_DOORS: readonly Pt[] = [[5.88, 7.45], [17.4, 18.97]];
export const DOOR_Y: Pt = [0.6, 2.69];
const FRAME = 0.17;
/** The windows: lower deck, upper deck, between the decks; the glass's heights and its spans on the end car and on a middle car. */
export const LOWER_Y: Pt = [1.18, 1.97];
export const UPPER_Y: Pt = [3.23, 3.94];
export const MID_Y: Pt = [2.06, 2.92];
export const END_WINDOWS: ReadonlyArray<readonly Pt[]> = [
  [[9.96, 11.4], [11.8, 13.26], [13.68, 15.11], [15.54, 16.94]],
  [[8.38, 8.93], [9.95, 11.32], [11.82, 13.18], [13.75, 15.08], [15.58, 16.97], [17.96, 18.68]],
  [[5.68, 6.32], [20.57, 21.45]],
];
export const MID_WINDOWS: ReadonlyArray<readonly Pt[]> = [
  [[8.13, 9.63], [9.97, 11.47], [11.81, 13.31], [13.65, 15.15], [15.49, 16.99]],
  [[6.5, 7.35], [8.13, 9.63], [9.97, 11.47], [11.81, 13.31], [13.65, 15.15], [15.49, 16.99], [17.5, 18.35]],
  [[3.25, 3.9], [21.4, 22.55], [22.65, 23.8]],
];
const windowsOf = (car: KissCar): ReadonlyArray<readonly Pt[]> => (car === "end" ? END_WINDOWS : MID_WINDOWS);
const doorsOf = (car: KissCar): readonly Pt[] => (car === "end" ? END_DOORS : MID_DOORS);
/** The bogies' middles on the end car; half the wheelbase; half the arch cut open over each. */
export const END_BOGIES: Pt = [4.8, 22.3];
export const BOGIE = { half: 1.25, r: 0.46 } as const;
const ARCH = BOGIE.half + BOGIE.r + 0.25;
/** The lowered roof ends, over the pantograph and beside every joint: their length and crown. */
export const WELL = { end: 3.35, middle: 2.6, C: 4.2, ramp: 0.35 } as const;

// ---------------------------------------------------------------------------
// painting the side

/** The side's half width by height: skirt, belly, shoulder and the roof's arc. */
const SIDE: readonly Pt[] = [
  [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean],
  ...Array.from({ length: BODY.arc - 1 }, (_, k): Pt => { const a = ((k + 1) / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q]; }),
  [BODY.C, 0.01],
];
const facing = (i: number): Pt => { const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!, l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
/** The offset at fold i that keeps paint on both its facets joined. */
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(SIDE.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
const zAt = (y: number): number => edgeAt(SIDE, y);

/** Fields laid `proud` off side s, cut where the side folds; `ground` is the body's own paint, left alone. */
function lay(m: MeshBuilder, X: At, s: number, fields: readonly Fitted[], d0: number, d1: number, top: number, proud: number): void {
  const found = new Map<string, Vec3[]>();
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!;
    if (y0 > top) break;
    const n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = ([d, y]: Pt): Vec3 => {
      const k = (y - y0) / (y1 - y0);
      return [X(d), y + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    cutCell(rect(d0, d1, y0, y1), fields, "", (mat, poly) => {
      if (mat === "") return;
      const list = found.get(mat) ?? [];
      for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
      found.set(mat, list);
    });
  }
  for (const [mat, list] of found) for (let i = 0; i < list.length; i += 3) m.facets(mat, [list[i]!, list[i + 1]!, list[i + 2]!], [0, 0.5, s]);
}
const one = (mat: string, ...polys: Pt[][]): Field => ({ mat, parts: polys });

/** What the paint leaves out or carries on every car: the arches, the doors in their orange frames, the dark window bands. */
function common(car: KissCar, trucks: readonly number[]): Field[] {
  const f: Field[] = [], [low, up] = windowsOf(car);
  f.push(one("", ...trucks.map((t) => rect(t - ARCH - 0.004, t + ARCH + 0.004, BODY.B - 0.01, BODY.A))));
  f.push(one("", ...doorsOf(car).map(([a, b]) => rect(a - 0.003, b + 0.003, BODY.B - 0.01, DOOR_Y[1] + 0.003))));
  f.push(one("orange", ...doorsOf(car).map(([a, b]): Pt[] => {
    const [p, q, y] = [a - FRAME, b + FRAME, DOOR_Y[1] + FRAME];
    return [[p, BODY.B + 0.002], [q, BODY.B + 0.002], [q, y - 0.09], [q - 0.03, y - 0.03], [q - 0.09, y], [p + 0.09, y], [p + 0.03, y - 0.03], [p, y - 0.09]];
  })));
  f.push(one("bandG", ...[low!, up!].map((w, i) => { const [y0, y1] = i ? UPPER_Y : LOWER_Y; return rounded(w[0]![0] - 0.04, w[w.length - 1]![1] + 0.04, y0 - 0.03, y1 + 0.03, 0.12); })));
  return f;
}

/** The rear foot of the lime by the second door, [d, y], from the door's foot up to the level band. */
const LIME_REAR: readonly Pt[] = [[19.1, 0.66], [19.44, 0.97], [19.85, 1.17], [20.35, 1.35], [20.9, 1.46], [21.3, 1.49]];
const limeRear = (dx: number): Pt[][] => { const c = curve(LIME_REAR.map(([d, y]): Pt => [d + dx, y]), 2); return between(c, c.map((p): Pt => [p[0], 2.0])); };

/** The end car's paint, front to rear (photo-2017-09-12-223-westbahn-4110-at-hauptbahnhof-st-polten-austr.jpg at 76 px/m, the rear end from two more). */
function endFields(length: number): Field[] {
  const f: Field[] = [], end = length - 0.25;
  // the black flash sweeping up and back from the cab window to the roof's edge
  const flashTop: Pt[] = [[JOIN - 0.01, 3.36], [4.0, 3.44], [5.06, 3.53], [6.02, 3.65], [6.86, 3.8], [7.5, 3.91]], flashLow: Pt[] = [[JOIN - 0.01, 3.005], [3.45, 3.08], [4.67, 3.26], [5.7, 3.42], [6.44, 3.58], [7.36, 3.79]];
  f.push({ mat: "flash", parts: between(flashTop, flashLow) });
  // the darker swoosh: a point low behind the cab, widening back and up to the upper deck
  const front = curve([[3.57, 1.64], [4.36, 2.06], [4.99, 2.4], [5.73, 2.8], [6.72, 3.31], [7.36, 3.63], [7.8, 3.87], [8.02, 4.05]], 2);
  const back = curve([[3.57, 1.64], [4.38, 1.7], [5.02, 1.76], [5.69, 1.81], [6.73, 1.89], [7.28, 1.96], [7.75, 2.09], [8.2, 2.26], [8.97, 2.55], [9.58, 2.77], [10.42, 3.05], [10.9, 3.21]], 2);
  f.push({ mat: "swoosh", parts: [...between(front, back), [[8.02, 4.05], [10.9, 3.21], [10.9, 4.05]]] });
  // the light blue before it, down to the skirt, along the upper deck and ending in a curve over the rear bogie
  const edge = curve([[JOIN, 1.88], [3.66, 2.05], [4.04, 2.21], [4.5, 2.43], [4.98, 2.67], [5.65, 2.98], [6.37, 3.33], [7.0, 3.65], [7.42, 3.87], [7.72, 4.05]], 2);
  // the white wedge over the lower windows and the white behind it: above the lime, below the upper deck
  const wedge = curve([[10.72, 2.0], [11.54, 2.35], [12.21, 2.64], [12.8, 2.9], [13.1, 2.98], [13.4, 3.0]], 2);
  f.push({ mat: "white", parts: [...between(wedge, wedge.map((p): Pt => [p[0], 2.0])), rect(13.4, end, 2.0, 3.03)] });
  const tail = curve([[20.6, 3.03], [21.42, 3.06], [22.04, 3.17], [22.4, 3.32], [22.75, 3.6], [23.1, 3.84], [23.4, 4.0]], 2);
  f.push({ mat: "white", parts: [...between(tail, tail.map((p): Pt => [p[0], 3.03])), rect(23.4, end, 3.03, 4.0)] });
  // white before the light blue's front edge
  f.push({ mat: "white", parts: between(edge, edge.map((p): Pt => [JOIN - 0.01, p[1]])) });
  // the dark dome's roof, ending in a slant over the cab
  f.push({ mat: "dome", parts: [[[JOIN - 0.01, 4.09], [4.55, 4.09], [4.0, BODY.C + 0.01], [JOIN - 0.01, BODY.C + 0.01]]] });
  f.push({ mat: "white", parts: [rect(JOIN - 0.01, 7.3, 4.0, 4.05)] });
  f.push({ mat: "blue", parts: [rect(7.3, length - WELL.end - 0.25, 4.0, 4.05)] });
  // the lime: a slanting front under the lower windows, then round the second door to the car's end
  f.push({ mat: "green", parts: between([[13.55, BODY.B], [14.26, 0.83], [15.23, 1.16], [16.4, 2.0]], [[19.1, BODY.B], [19.1, 0.83], [19.1, 1.16], [19.1, 2.0]]) });
  f.push({ mat: "green", parts: [...limeRear(0), rect(21.3, end, 1.49, 2.0)] });
  return f;
}

/** The two broad stripes of the third car at Melk, lime then blue, leaning back as they rise; the fourth car's lean the other way. */
function stripes(mirrored: boolean): Field[] {
  const L = 24.82, at = (d: number): number => (mirrored ? L - d : d);
  // each stripe's front and rear edges by height
  const band = (mat: string, front: readonly Pt[], rear: readonly Pt[]): Field => ({ mat, parts: between(front.map(([d, y]): Pt => [at(d), y]), rear.map(([d, y]): Pt => [at(d), y])) });
  return [
    band("swoosh", [[9.3, BODY.B], [11.3, 2.0], [13.3, 3.2], [14.9, 4.05]], [[12.1, BODY.B], [14.1, 2.0], [16.6, 3.2], [18.6, 4.05]]),
    band("green", [[8.4, 2.0], [10.1, 3.2], [11.6, 4.05]], [[10.8, 2.0], [12.8, 3.2], [14.4, 4.05]]),
    band("green", [[12.6, BODY.B], [14.1, 1.49]], [[17.6, BODY.B], [17.6, 1.49]]),
  ];
}
function middleFields(car: KissCar): Field[] {
  const f: Field[] = [];
  if (car === "striped" || car === "mirrored") f.push(...stripes(car === "mirrored"));
  if (car === "striped") f.push({ mat: "green", parts: limeRear(-0.09).map((p) => p.map(([d, y]): Pt => [d, Math.min(y, 1.49)])) });
  return f;
}

/** Louvres, hatches, displays, joints and lettering: what stands a little proud of the paint. */
function marks(m: MeshBuilder, X: At, s: number, car: KissCar, length: number): void {
  const e = Math.sign(X(0) - X(1)), end = car === "end", dir = -e * s;
  const put = (fields: Field[], proud: number): void => lay(m, X, s, fit(fields), 0, length, 4.0, proud);
  const [low] = windowsOf(car), doors = doorsOf(car), inner = length - 0.26;
  const ring = (a: number, b: number, y0: number, y1: number, r: number, w: number): Pt[][] => { const p = rounded(a, b, y0, y1, r); return line([...p, p[0]!], w); };
  m.scope("joints", () => {
    // the rain strip between the decks and the joint of the lowered roof ends
    put([
      one("", ...doors.map(([a, b]) => rect(a - 0.6, b + 0.6, 2.98, 3.08))),
      one("seam", rect(end ? 3.35 : 0.3, inner, 3.045, 3.057)),
      one("seam", ...(end ? [rect(JOIN + 0.01, 5.98, 3.485, 3.5), rect(20.85, inner, 3.485, 3.5)] : [rect(0.27, 3.3, 3.485, 3.5), rect(length - 3.3, inner, 3.485, 3.5)])),
    ], 0.0055);
    for (const [a, b] of doors) m.rod("rail", [X(a - 0.55), 3.03, s * (zAt(3.03) + 0.012)], [X(b + 0.55), 3.03, s * (zAt(3.03) + 0.012)], 0.02, 4);
  });
  m.scope("louvres", () => {
    const tall = (a: number): void => {
      put([one("slot", rect(a + 0.11, a + 0.54, 1.56, 1.93), rect(a + 0.11, a + 0.54, 1.96, 2.33), rect(a + 0.11, a + 0.54, 2.36, 2.72)), one("louvreG", rounded(a, a + 0.65, 1.45, 2.82, 0.09))], 0.008);
    };
    if (end) {
      // the cab's tall louvre and the hatch behind it stand on the train's left side only
      if (dir > 0) tall(3.42);
      put([one("louvreG", rounded(23.5, 24.12, 1.45, 2.82, 0.07))], 0.008);
      if (dir > 0) put([one("seam", ...ring(4.5, 5.1, 2.45, 2.83, 0.12, 0.014))], 0.0055);
    }
    // the small grille beside each door
    for (const [d, w] of end ? [[7.12, 0.32], [19.42, 0.24]] as Pt[] : [[5.36, 0.24], [19.32, 0.24]] as Pt[]) put([one("screenG", rect(d + 0.03, d + w - 0.03, 1.55, 1.79)), one("louvreG", rect(d, d + w, 1.52, 1.82))], 0.008);
  });
  m.scope("displays", () => {
    const [a, b] = [12.02, 13.88];
    put([one("slot", rect(a + 0.09, a + 0.93, 2.13, 2.31), rect(b + 0.09, b + 0.93, 2.13, 2.31)), one("displayG", rounded(a, a + 1.02, 2.08, 2.36, 0.05), rounded(b, b + 1.02, 2.08, 2.36, 0.05))], 0.008);
    const [p, q] = [low![0]![0] + 0.3, low![low!.length - 1]![1] - 0.9];
    put([one("notice", rect(p, p + 0.3, 0.92, 1.05), rect(q, q + 0.3, 0.92, 1.05))], 0.006);
  });
  m.scope("name", () => {
    // read from outside on both sides: from the left end of the space ahead of the second door
    const w = 1.5, at = dir > 0 ? 15.45 : 15.45 + w, tri = (mat: string, pts: readonly Pt[]): void => m.facets(mat, pts.map(([u, v]): Vec3 => [X(at + dir * u), 2.17 + v, s * (zAt(2.17 + v) + 0.0085)]), [0, 0, s]);
    for (const { mat, pts } of MARK) tri(mat, pts.slice(1, -1).flatMap((q, i) => [pts[0]!, q, pts[i + 2]!]).map(([u, v]): Pt => [u * 0.29, v * 0.29 - 0.03]));
    tri("ink", nameStrokes(0.17, 0.1, 0.028, 0.03).map(([u, v]): Pt => [0.45 + u, v + 0.02]));
  });
}

/** The black flare that closes each arch's square corners down to its curve, on side s. */
function arches(m: MeshBuilder, X: At, s: number, trucks: readonly number[], front: boolean): void {
  const e = Math.sign(X(0) - X(1));
  // from the arch's level top out to its foot: [distance from the bogie's middle, height]
  const line0: Pt[] = [[0.9, 1.019], [1.15, 0.97], [1.36, 0.88], [1.55, 0.76], [1.7, 0.66], [1.8, BODY.B + 0.002]];
  trucks.forEach((t, k) => { for (const w of [-1, 1]) {
    // the leading arch's front corner is the nose's own
    if (front && k === 0 && w < 0) continue;
    const at = ([q, y]: Pt, z: number): Vec3 => [X(t + w * q), y, s * z];
    const outer: Pt[] = [...line0, [ARCH, BODY.B + 0.002]];
    for (let i = 0; i + 1 < outer.length; i++) {
      const [p, q] = [outer[i]!, outer[i + 1]!], a: Pt = [p[0], BODY.A], b: Pt = [q[0], BODY.A];
      const face = (r: Pt): Vec3 => at(r, zAt(r[1]));
      m.facets("blue", [face(p), face(q), face(b), face(p), face(b), face(a)], [0, 0, s]);
      // the lip under the curve, into the arch
      if (i + 2 < outer.length) m.facets("under", [face(p), face(q), at(q, 1.22), face(p), at(q, 1.22), at(p, 1.22)], [-e * -w * 0.6, -1, 0]);
    }
  } });
}

// ---------------------------------------------------------------------------
// roof and underframe

/** The intakes in the roof's shoulder beside the cab and at the high roof's ends, the lids along the crown. */
function roof(m: MeshBuilder, X: At, car: KissCar, length: number): void {
  const end = car === "end";
  // a slanted panel: dark screens and a louvre in a joint, lying on the upper side
  const intake = (d: number, w: number): void => {
    for (const s of [1, -1]) {
      const sl = (a: number, b: number, y0: number, y1: number): Pt[] => [[d + w * a, y0], [d + w * b, y0], [d + w * (b + 0.1), y1], [d + w * (a + 0.1), y1]];
      const slots: Pt[][] = [0, 1, 2, 3, 4].map((k) => sl(1.62, 1.84, 3.6 + k * 0.066, 3.63 + k * 0.066));
      lay(m, X, s, fit([one("screenG", sl(0, 1.46, 3.58, 3.95), sl(2.02, 2.62, 3.56, 3.95)), one("slot", ...slots), one("seam", ...line([[d + w * 2.86, 3.5], [d + w * 2.98, 3.99]], 0.014))]), 0, length, 4.0, 0.006);
    }
  };
  m.scope("intakes", () => {
    if (end) intake(3.62, 0.8);
    else { intake(3.3, -0.62); intake(length - 3.3, 0.62); }
    if (end) for (const s of [1, -1]) lay(m, X, s, fit([one("slot", ...[0, 1, 2, 3, 4].map((k) => rect(21.78, 22.12, 3.6 + k * 0.066, 3.63 + k * 0.066))), one("screenG", rect(21.12, 21.68, 3.58, 3.95))]), 0, length, 4.0, 0.006);
  });
  m.scope("roof lids", () => {
    const [a, b] = end ? [4.9, length - 0.25 - WELL.end - 0.15] : [0.25 + WELL.middle + 0.15, length - 0.25 - WELL.middle - 0.15], n = end ? 5 : 6, w = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [Math.min(X(a + i * w + 0.03), X(a + (i + 1) * w - 0.03)), Math.max(X(a + i * w + 0.03), X(a + (i + 1) * w - 0.03))];
      m.sweep("roofLid", "x", [[-0.62, 4.5], [0.62, 4.5], [0.55, 4.632], [-0.55, 4.632]], x0, [[-0.62, 4.5], [0.62, 4.5], [0.55, 4.632], [-0.55, 4.632]], x1);
      if (i === 0 || i === n - 1) for (const s of [1, -1]) block(m, "slot", x0 + 0.2, x1 - 0.2, 4.6, 4.64, ...side(s, 0.12, 0.46));
    }
  });
}

/** The black underframe between the arches, its boxes, the doors' steps, the headstocks behind the outer arches. */
function underframe(m: MeshBuilder, X: At, car: KissCar, trucks: readonly number[], length: number): void {
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const [a, b] = [trucks[0]! + 1.86, trucks[1]! - 1.86], top = BODY.B - 0.004;
  m.scope("underframe", () => {
    const sec: Ring = [[-1.24, 0.2], [1.24, 0.2], [1.33, 0.29], [1.33, top], [-1.33, top], [-1.33, 0.29]];
    const [x0, x1] = span(a, b);
    m.sweep("under", "x", sec, x0, sec, x1);
    // joints and lids along its flanks
    for (const s of [1, -1]) {
      const n = 9, w = (b - a) / n;
      for (let i = 0; i < n; i++) block(m, "underLid", ...span(a + i * w + 0.04, a + (i + 1) * w - 0.04), 0.31, 0.545, ...side(s, 1.32, 1.342));
      for (const [d0, d1] of doorsOf(car)) block(m, "slot", ...span(d0 + 0.05, d1 - 0.05), 0.5, 0.565, ...side(s, 1.3, 1.385));
    }
    // over the bogies: the body's keel between the wheels, deep black
    for (const t of trucks) block(m, "under", ...span(t - ARCH + 0.02, t + ARCH - 0.02), 0.94, BODY.A - 0.004, -1.3, 1.3);
    // the bodies' cross walls at both ends of each arch
    trucks.forEach((t, k) => { for (const w of [-1, 1]) if (car !== "end" || k > 0 || w > 0) block(m, "under", ...span(t + w * 1.74, t + w * (ARCH - 0.004)), top + 0.004, 0.936, -1.3, 1.3); });
    // the ends beyond the outer arches
    const ends: Pt[] = [[trucks[1]! + 1.86, length - 0.27]];
    if (car !== "end") ends.push([0.27, trucks[0]! - 1.86]);
    for (const [p, q] of ends) block(m, "under", ...span(p, q), 0.3, top, -1.3, 1.3);
  });
}

/** An inner end wall: black round the gangway, its door with a window, a lamp socket each side. */
function endWall(m: MeshBuilder, x: number, e: number): void {
  const panel = (mat: string, z0: number, z1: number, y0: number, y1: number, proud: number): void => {
    const p = x + e * proud;
    m.facets(mat, [[p, y0, z0], [p, y0, z1], [p, y1, z1], [p, y0, z0], [p, y1, z1], [p, y1, z0]], [e, 0, 0]);
  };
  m.scope("end wall", () => {
    panel("wedge", -1.3, 1.3, 0.62, 3.93, 0.004);
    const dome: Pt[] = [[-1.3, 3.93], [-1.12, 4.08], [-0.7, 4.155], [0, 4.185], [0.7, 4.155], [1.12, 4.08], [1.3, 3.93]];
    m.facets("wedge", dome.slice(1, -1).flatMap((q, i) => [dome[0]!, q, dome[i + 2]!]).map(([z, y]): Vec3 => [x + e * 0.004, y, z]), [e, 0, 0]);
    panel("louvreG", -0.5, 0.5, 1.0, 3.05, 0.008);
    panel("glass", -0.26, 0.26, 1.95, 2.8, 0.012);
    for (const z of [-1.05, 1.05]) panel("lampRound", z - 0.05, z + 0.05, 1.3, 1.4, 0.008);
  });
}

/** Everything the bodies carry besides the kit's own. X takes d behind the car's leading coupling plane. */
export function carFittings(m: MeshBuilder, X: At, car: KissCar, length: number, trucks: readonly number[]): void {
  const end = car === "end";
  const fields = fit([...common(car, trucks), ...(end ? endFields(length) : middleFields(car))]);
  for (const s of [1, -1]) {
    m.scope("side paint", () => {
      if (end) {
        lay(m, X, s, fields, JOIN - 0.006, length - WELL.end - 0.25, 4.6, 0.003);
        lay(m, X, s, fields, length - WELL.end - 0.25, length - 0.251, 3.999, 0.003);
      } else lay(m, X, s, fields, 0.251, length - 0.251, 3.999, 0.003);
    });
    m.scope("arches", () => arches(m, X, s, trucks, end));
    marks(m, X, s, car, length);
  }
  // the dome's crown, where the two sides' paint leaves the roof's flat top open
  if (end) m.scope("dome crown", () => { const xs = [X(JOIN - 0.09), X(4.0)]; block(m, "dome", Math.min(...xs), Math.max(...xs), 4.57, 4.606, -0.05, 0.05); });
  const e = Math.sign(X(0) - X(1));
  endWall(m, X(length - 0.25), -e);
  if (!end) endWall(m, X(0.25), e);
  roof(m, X, car, length);
  underframe(m, X, car, trucks, length);
}

// ---------------------------------------------------------------------------
// the bogie (photo-westbahn-4110-009-6504-mo1997.jpg): a cast bracket arching over its middle, a low
// beam between the axles, twin horizontal dampers, a red-sleeved upright one, big axle boxes

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 16, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "bogieFrame", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.87));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const top: Pt[] = [[-half - 0.42, 0.72], [-half - 0.16, 0.79], [-0.82, 0.78], [-0.55, 0.62], [0.55, 0.62], [0.82, 0.78], [half + 0.16, 0.79], [half + 0.42, 0.72]];
      const low: Pt[] = [[-half - 0.42, 0.52], [-half - 0.16, 0.56], [-0.86, 0.52], [-0.62, 0.33], [0.62, 0.33], [0.86, 0.52], [half + 0.16, 0.56], [half + 0.42, 0.52]];
      const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + x, y]);
      plate(m, "bogieFrame", at(top), at(low), ...side(s, 0.9, 1.13));
      for (const w of [-1, 1]) {
        const x = xc + w * half;
        m.scope("axle box", () => {
          extrude(m, "bogieFrame", "z", ngon(8, 0.21, Math.PI / 8, x, ay), side(s, 0.88, 1.17));
          extrude(m, "boxLid", "z", ngon(8, 0.13, Math.PI / 8, x, ay), side(s, 1.17, 1.215));
          for (const [z0, z1, h] of [[0.94, 1.1, 0.13]] as Array<[number, number, number]>) block(m, "rubberSpring", x - h, x + h, 0.78, 0.93, ...side(s, z0, z1));
        });
        // the beam's guard iron and sand pipe toward the end
        block(m, "bogieFrame", Math.min(x + w * 0.4, x + w * 0.52), Math.max(x + w * 0.4, x + w * 0.52), 0.2, 0.62, ...side(s, 0.92, 1.05));
        // the brake's caliper in front of the wheel's rim
        block(m, "boxLid", Math.min(x - w * 0.6, x - w * 0.49), Math.max(x - w * 0.6, x - w * 0.49), 0.4, 0.62, ...side(s, 0.68, 0.9));
      }
      // the cast bracket over the middle, holed between its ribs
      m.scope("bracket", () => {
        const arch: Pt[] = [[-0.86, 0.72], [-0.8, 0.84], [-0.62, 0.92], [0.5, 0.92], [0.74, 0.86]], under: Pt[] = [[-0.76, 0.7], [-0.72, 0.79], [-0.58, 0.85], [0.46, 0.85], [0.64, 0.76]];
        plate(m, "bracket", at(arch), at(under), ...side(s, 1.16, 1.27));
        plate(m, "bracket", at([[-0.8, 0.74], [-0.3, 0.68], [0.3, 0.7], [0.72, 0.8]]), at([[-0.76, 0.68], [-0.3, 0.61], [0.3, 0.63], [0.66, 0.73]]), ...side(s, 1.16, 1.27));
        for (const x of [-0.45, -0.1, 0.25]) block(m, "bracket", xc + x - 0.03, xc + x + 0.03, 0.66, 0.86, ...side(s, 1.17, 1.26));
      });
      m.scope("damper", () => {
        for (const y of [0.42, 0.53]) {
          m.rod("bogieFrame", [xc - 0.62, y, s * 1.21], [xc + 0.02, y, s * 1.21], 0.05, 8);
          m.rod("steel", [xc + 0.02, y, s * 1.21], [xc + 0.5, y, s * 1.21], 0.03, 6);
        }
        for (const x of [-0.66, 0.54]) block(m, "bogieFrame", xc + x - 0.05, xc + x + 0.05, 0.36, 0.6, ...side(s, 1.12, 1.27));
        m.rod("bogieFrame", [xc - 0.98, 0.72, s * 1.2], [xc - 0.98, 0.98, s * 1.2], 0.035, 6);
        m.rod("damperRed", [xc - 0.98, 0.42, s * 1.2], [xc - 0.98, 0.72, s * 1.2], 0.038, 8);
      });
    }
    for (const x of [-0.36, 0.36]) block(m, "bogieFrame", xc + x - 0.14, xc + x + 0.14, 0.34, 0.68, -0.92, 0.92);
    for (const w of [-1, 1]) { const mo = ngon(10, 0.26, 0, xc + w * (half - 0.6), 0.5); m.sweep("bogieFrame", "z", mo, -0.55, mo, 0.55); }
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.prism("rubberSpring", ngon(10, 0.27, 0, xc, s * 0.86), 0.64, 0.8);
      m.loft("rubberSpring", ngon(10, 0.24, 0, xc, s * 0.86), 0.8, ngon(10, 0.28, 0, xc, s * 0.86), 0.939, true);
    }
  });
}
