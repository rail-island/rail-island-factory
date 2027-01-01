// The Renfe 440's measurements (es440.ts): the body's section and lengths, its skirt by length, the
// windows and doors. Heights over the rail; lengths in photo metres behind the front corner of a
// 26.55 m body, mapped onto the model by `tipD` (behind the face's tip) and `at` (behind the body's end).
//
// Scales: photo-rn440-125.jpg head-on, 37 px/m (crown 3.9, number 3.22, screens 2.23 - 3.11, the red's foot
// 2.1, the white band's 1.5); photo-440113-...jpg, 83 px/m on the face (crown to coupler 2.84 m, the gangway's
// channel 0.62 m wide, the pads 1.1 - 1.5) and a projective fit along its side; photo-19980929a-puigcerda.jpg,
// 33 px/m at the motor car's front (skirt, sweeps, roof fairings, resistors); photo-tren-renfe-470-011-8.jpg
// (the Regionales edge, the skirt's pockets, coupler and bogie it shares with the 440).

import type { SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";

/** Lengths over the couplings: 80.164 m for three cars, 53.494 m for M + Rc (es.wikipedia "Serie 440 de Renfe"). */
export const END_LENGTH = 26.75;
export const MID_LENGTH = 26.67;
/** Where the face meets the body, far enough back for the channel between the cab halves. */
export const JOIN = 0.6;
/** The coupling plane ahead of the face's tip. */
export const REACH = 0.65;
/** The end car from the face's tip to its inner end. */
export const TIP_TO_END = END_LENGTH - REACH - 0.25;
export const MID_BODY = MID_LENGTH - 0.5;
export const tipD = (p: number): number => (p * TIP_TO_END) / 26.55;
export const at = (p: number): number => tipD(p) - JOIN;

/** The side's foot, skirt top and belly; the eaves and the crown; the half width and the side's lean. */
export const B = 0.72;
export const A = 0.84;
export const Y = 1.25;
export const S = 3.45;
export const C = 3.9;
export const W = 1.45;
export const LEAN = 0.975;
/** The skirt's bottom where it is raised: over the bogies and between the doors. */
export const HIGH = 1.12;

/** The windows' sill and head, the doors' foot and head. */
export const WIN: readonly [number, number] = [2.19, 3.22];
export const DOOR: readonly [number, number] = [0.87, 3.31];

/** n windows w wide at pitch p from d. */
const row = (d: number, n: number, w: number, p: number): Array<readonly [number, number]> => Array.from({ length: n }, (_, i) => [d + i * p, d + i * p + w] as const);
type Leaf = readonly [number, number, number];
/** A double door's two leaves from d, 1.6 m wide. */
const door = (d: number): Leaf[] => [[at(d), at(d + 0.8), -1], [at(d + 0.8), at(d + 1.6), 1]];
const body = (spans: ReadonlyArray<readonly [number, number]>): Array<readonly [number, number]> => spans.map(([a, e]) => [at(a), at(e)] as const);

/** The passenger windows alike on both end cars: five between the doors, four behind the second. */
const SALOON = [...row(9.65, 5, 1.12, 1.63), ...row(20.45, 4, 1.08, 1.6)];
export const DOORS: Leaf[] = [...door(7.25), ...door(18.05)];
/** The motor car (M): the former luggage room's window and the narrow one ahead of the first door (252M). */
export const M_WINDOWS = body([[3.65, 4.9], [5.75, 6.4], ...SALOON]);
/** The driving trailer (Rc): three windows behind its cab door (113). */
export const RC_WINDOWS = body([[2.11, 3.31], [3.79, 4.98], [5.43, 6.46], ...SALOON]);

/** The intermediate trailer (R): four windows, door, five, door, four (the second car of photo-rn440-107.jpg). */
const toEnd = (d: number): number => TIP_TO_END - tipD(d);
const MID_DOOR = toEnd(19.65);
const LEAVES = tipD(1.6);
export const MID_DOORS: Leaf[] = [
  [MID_DOOR, MID_DOOR + LEAVES / 2, -1], [MID_DOOR + LEAVES / 2, MID_DOOR + LEAVES, 1],
  [MID_BODY - MID_DOOR - LEAVES, MID_BODY - MID_DOOR - LEAVES / 2, -1], [MID_BODY - MID_DOOR - LEAVES / 2, MID_BODY - MID_DOOR, 1],
];
export const MID_WINDOWS: Array<readonly [number, number]> = (() => {
  const ends = row(20.45, 4, 1.08, 1.6).map(([a, e]) => [toEnd(e), toEnd(a)] as const).sort((p, q) => p[0] - q[0]);
  const ww = tipD(1.12), pitch = tipD(1.63), first = MID_BODY / 2 - (pitch * 4 + ww) / 2;
  const middle = Array.from({ length: 5 }, (_, i) => [first + i * pitch, first + i * pitch + ww] as const);
  const rear = ends.map(([p, q]) => [MID_BODY - q, MID_BODY - p] as const).sort((p, q) => p[0] - q[0]);
  return [...ends, ...middle, ...rear];
})();

/** The cab's side windows: the motor car's one wide drop window (252M); the driving trailer's quarter window and its cab door's (113). */
export const M_CAB: Array<readonly [number, number, number, number]> = [[at(0.34), at(1.28), WIN[0], 3.16]];
export const RC_CAB: Array<readonly [number, number, number, number]> = [[at(0.4), at(0.74), WIN[0], 3.16], [at(0.96), at(1.38), WIN[0], 3.16]];

/**
 * The skirt's bottom, [d, y] behind the body's front end (113's side, 252M, 470-011): low under the cab,
 * up a slope over the bogie, down into a pocket round each door, high between the doors and over the
 * second bogie, low again at the inner end.
 */
const END_SKIRT: Pt[] = ([
  [1.15, B], [1.8, HIGH], [5.65, HIGH], [6.35, B - 0.02], [9.5, B - 0.02], [10.0, HIGH], [16.95, HIGH], [17.4, B - 0.02], [20.25, B - 0.02], [20.85, HIGH], [25.1, HIGH], [25.75, B],
] as Pt[]).map(([p, y]): Pt => [at(p), y]);
const MID_SKIRT: Pt[] = (() => {
  const half: Pt[] = [[toEnd(25.75), B], [toEnd(25.1), HIGH], [toEnd(20.85), HIGH], [toEnd(20.25), B - 0.02], [toEnd(17.4), B - 0.02], [toEnd(16.95), HIGH]];
  return [...half, ...half.map(([d, y]): Pt => [MID_BODY - d, y]).sort((p, q) => p[0] - q[0])];
})();
export const skirtOf = (end: boolean): Pt[] => (end ? END_SKIRT : MID_SKIRT);

/** The kit's body with the skirt's line: its sides plain down to the skirt, a slice at every corner of it. */
export function body440(b: SliceBody, end: boolean): SliceBody {
  const t = skirtOf(end);
  const low = (d: number): number => edgeAt(t, d);
  return { ...b, B: low, A: (d) => Math.max(A, low(d) + 0.04), stations: [0, ...t.map((p) => p[0]), b.length] };
}
