// The Taiwan High Speed Rail 700T's cars behind the nose (thsr700tNose.ts): which doors and windows each
// car of the twelve has, its signs, the orange's wedge-shaped end on the end cars, the skirts, the roof's
// two walkways, cable and pantograph covers, the bogies. Places measured with cameras fitted to cars 7-12 of
// set TR26 and car 1 of TR01 and TR02 by their windows a seat row (1.04 m) apart (assets/thsr-700t/SOURCES.md).
// Body d runs from the coach body's front end, toward car 12: an end car's T_JOIN behind its tip, an
// intermediate car's 0.25 m behind its coupling plane. The section is the 700's.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { crownPane, type SliceBody } from "./sliceBody.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { BODY, HEM, sidePod } from "./shinkansen700Nose.ts";
import { arcAt, cover, louvre, paint, pairs, rect, SIDE, skirt, span, text, WINDOW_Y, zIn } from "./shinkansen700Car.ts";
import { T_BANDS, T_COVER_Y, T_JOIN } from "./thsr700tNose.ts";

type At = (d: number) => number;

export const T_DOOR_Y: Pt = [1.317, 3.235];
export const T_WINDOW_Y = WINDOW_Y;
/** One car: its number, doors, windows, signs, and what its roof and skirts carry (body d). */
export interface Car700t {
  number: number;
  doors: readonly Pt[]; windows: readonly Pt[];
  /** The car number's sign and its displays (middles). */
  sign: number; displays: readonly number[];
  /** The bolted cover and the socket's box in the bands, the car's lettering (middles). */
  plate: number; socket: number;
  louvres: readonly Pt[]; hatches: readonly number[];
  /** The high-voltage cable along the roof between the two pantograph cars. */
  cable: boolean;
  /** The pantograph's middle and which way its covers face: 1 the long one toward the car's front, -1 toward its rear. */
  pantograph?: { d: number; way: number };
}

const row = (first: number, pitch: number, n: number): Pt[] => Array.from({ length: n }, (_, i) => span(first + i * pitch, 0.68));
const D = (d: number): number => d - T_JOIN;
const end = (number: number, n: number, rear: number, display: number): Car700t => ({
  number, doors: [span(D(8.08), 0.77), span(D(rear), 0.77)], windows: row(D(9.68), 1.04, n), sign: D(8.62), displays: [D(9.72), D(display)], plate: D(8.98), socket: D(9.62),
  louvres: [...pairs(D(12.9), D(14.6)), ...pairs(D(17.2), D(18.9))], hatches: [D(10.6), D(15.6), D(19.8)], cable: false,
});
/** An even car: a door hard by each end, twenty windows (cars 10 and 8, 2 and 4). */
const even = (number: number, cable: boolean): Car700t => ({ number, doors: [span(0.78, 0.77), span(23.85, 0.77)], windows: row(2.35, 1.04, 20), sign: 1.4, displays: [2.42, 21.9], plate: 1.65, socket: 2.35, louvres: [...pairs(7.4, 9.0), ...pairs(15.0, 16.6)], hatches: [6.7, 10.6, 13.4], cable });
/** An odd car: the lavatories ahead of the front door, eighteen windows (cars 11, 9, 5 and 3). */
const odd = (number: number, cable: boolean): Car700t => ({ number, doors: [span(3.17, 0.77), span(23.85, 0.77)], windows: row(5.0, 1.04, 18), sign: 3.82, displays: [4.95, 22.3], plate: 2.3, socket: 5.0, louvres: [...pairs(11.6, 12.4), ...pairs(14.5, 15.3)], hatches: [7.2, 10.2, 16.4], cable });
/** The twelve cars, the front end car first. */
export const CAR_12 = end(12, 14, 25.95, 23.1);
export const CAR_1 = end(1, 13, 23.4, 22.1);
export const CAR_11 = odd(11, false);
export const CAR_10 = even(10, true);
export const CAR_9: Car700t = { ...odd(9, true), pantograph: { d: 6.5, way: 1 } };
export const CAR_8 = even(8, true);
/** The business car: one door a side, seat rows 1.16 m apart. */
export const CAR_6: Car700t = { number: 6, doors: [span(0.78, 0.77)], windows: row(2.95, 1.16, 17), sign: 1.4, displays: [2.4, 23.0], plate: 1.65, socket: 2.35, louvres: [...pairs(7.4, 9.0), ...pairs(15.0, 16.6)], hatches: [6.7, 10.6, 13.4], cable: true };
export const CAR_4: Car700t = { ...even(4, true), pantograph: { d: 18.0, way: -1 } };
export const CAR_2 = even(2, false);

export const layoutOf700t = (c: Car700t): SeriesLayout => ({ doors: c.doors.map((d): readonly [number, number, number] => [d[0], d[1], -1]), windows: c.windows });

/** The set's cars are numbered 126-01 to 126-12. */
export const T_SET = "TR26";
const carNumber = (c: Car700t): string => `126-${c.number < 10 ? "0" : ""}${c.number}`;

// ---------------------------------------------------------------------------
// paint

/** The end car's sweeps, [d behind the tip, y]: the black wedge's two slanting edges at the orange's end, the dark line's point over the band. */
const WEDGE_FRONT: readonly Pt[] = [[8.7, 0.935], [9.1, 1.17], [9.5, 1.375], [9.73, 1.445], [9.95, 1.488], [10.25, T_BANDS.orange[0]]];
const WEDGE_REAR: readonly Pt[] = [[12.22, T_BANDS.orange[0]], [11.23, 0.935]];
const LINE_POINT: readonly Pt[] = [[10.9, 1.845], [11.36, 1.93], [11.75, 1.972], [12.2, 1.997], [13.1, T_BANDS.dark[1]]];

/** The orange runs down to the skirt from the nose to a black wedge; the dark line over the band comes to a point. */
function endSweeps(m: MeshBuilder, X: At, s: number, length: number, car: Car700t): void {
  const [y0, y1] = [0.935, T_BANDS.orange[0]], P = 0.003, put = (mat: string, q: Pt[]): void => paint(m, X, s, mat, q.map(([d, y]): Pt => [D(d), y]), P);
  const [a, b] = [car.doors[0]![0] + T_JOIN, car.doors[0]![1] + T_JOIN];
  m.scope("orange side", () => {
    put("orange", rect(T_JOIN, a, y0, y1));
    put("orange", rect(a, b, y0, T_DOOR_Y[0] - 0.04));
    put("orange", rect(b, WEDGE_FRONT[0]![0], y0, y1));
    for (let i = 0; i + 1 < WEDGE_FRONT.length; i++) { const [p, q] = [WEDGE_FRONT[i]!, WEDGE_FRONT[i + 1]!]; if (y1 - p[1] > 0.002) put("orange", [p, q, [q[0], y1], [p[0], y1]]); }
  });
  m.scope("wedge", () => {
    const back = WEDGE_REAR, top = back[0]![0], foot = back[1]![0];
    // between the curved front edge and the straight rear one, in level slices
    for (let i = 0; i + 1 < WEDGE_FRONT.length; i++) {
      const [p, q] = [WEDGE_FRONT[i]!, WEDGE_FRONT[i + 1]!], r = (y: number): number => foot + ((top - foot) * (y - y0)) / (y1 - y0);
      put("navy", [p, [r(p[1]), p[1]], [r(q[1]), q[1]], q]);
    }
  });
  m.scope("dark line", () => {
    const y = T_BANDS.dark[0];
    for (let i = 0; i + 1 < LINE_POINT.length; i++) { const [p, q] = [LINE_POINT[i]!, LINE_POINT[i + 1]!]; put("navy", [[p[0], y], [q[0], y], q, p]); }
    const last = LINE_POINT[LINE_POINT.length - 1]!, rear = car.doors[1]!;
    put("navy", rect(last[0], rear[0] + T_JOIN, ...T_BANDS.dark));
    put("navy", rect(rear[1] + T_JOIN, length + T_JOIN, ...T_BANDS.dark));
  });
}

// ---------------------------------------------------------------------------
// the sides' fittings

/** A rounded rectangle's outline. */
const round = (c: number, d: number, y0: number, y1: number, r: number): Pt[] => {
  const at: ReadonlyArray<readonly [number, number, number]> = [[d - r, y1 - r, 0], [c + r, y1 - r, 1], [c + r, y0 + r, 2], [d - r, y0 + r, 3]];
  return at.flatMap(([x, y, q]) => [0, 1, 2].map((k): Pt => { const t = (q + k / 2) * (Math.PI / 2); return [x + r * Math.cos(t), y + r * Math.sin(t)]; }));
};
/** A thin frame's four sides. */
const box = (c: number, y: number, hw: number, hh: number, w = 0.009): Pt[][] => [rect(c - hw, c + hw, y - hh, y - hh + w), rect(c - hw, c + hw, y + hh - w, y + hh), rect(c - hw, c - hw + w, y - hh + w, y + hh - w), rect(c + hw - w, c + hw, y - hh + w, y + hh - w)];

/** The handrail let in ahead of the front door, white over the orange, the set's number above it, the door's buttons. */
function handrail(m: MeshBuilder, X: At, s: number): void {
  const d = D(7.55), o = T_BANDS.orange[1];
  paint(m, X, s, "rail", rect(d - 0.055, d + 0.055, o, 2.69), 0.004);
  paint(m, X, s, "orange", rect(d - 0.055, d + 0.055, 1.29, o), 0.004);
  paint(m, X, s, "slot", rect(d - 0.005, d + 0.035, 1.32, 2.66), 0.007);
  const e = Math.sign(X(0) - X(1));
  text(m, X, s, "lettering", T_SET, d + e * s * 0.13, 2.83, 0.062, 0.05, 0.011);
  text(m, X, s, "lettering", T_SET, d + e * s * 0.13, 0.985, 0.05, 0.04, 0.009);
  for (const q of box(D(7.4), 1.55, 0.04, 0.1, 0.007)) paint(m, X, s, "plate", q, 0.004);
  for (const y of [1.49, 1.55, 1.61]) paint(m, X, s, "slot", rect(D(7.4) - 0.01, D(7.4) + 0.01, y - 0.01, y + 0.01), 0.005);
}

function sideFittings(m: MeshBuilder, X: At, s: number, isEnd: boolean, length: number, car: Car700t, bogies: readonly number[]): void {
  const [y0, y1] = T_DOOR_Y, e = Math.sign(X(0) - X(1));
  if (isEnd) endSweeps(m, X, s, length, car);
  if (isEnd) m.scope("handrail", () => handrail(m, X, s));
  m.scope("door frames", () => car.doors.forEach(([a, b]) => {
    // the rounded frame pressed round the leaf, its bright sill, the gutter over it
    // (over the kit's rubber frame and dark step, which stand 19 and 26 mm out)
    const w = 0.03, high = 2.95, f = 0.022;
    for (const [p, q] of [[a - 0.004, a + f], [b - f, b + 0.004]] as const) {
      paint(m, X, s, "doorSeam", rect(p, q, high, y1 + 0.004), 0.034);
      paint(m, X, s, "doorSeam", rect(p, q, y0, high), 0.0175);
    }
    paint(m, X, s, "doorSeam", rect(a + f, b - f, y1 - 0.012, y1 + 0.004), 0.034);
    paint(m, X, s, "frame", rect(a + f, b - f, y1 - 0.075, y1 - 0.012), 0.034);
    paint(m, X, s, "doorSeam", rect(a + f, b - f, y0, y0 + f), 0.0205);
    paint(m, X, s, "sill", rect(a - 0.004, b + 0.004, y0 - 0.05, y0), 0.0252);
    paint(m, X, s, "sill", rect(a - 0.004, b + 0.004, y0 - 0.095, y0 - 0.05), 0.0279);
    for (const [p, q] of [[a - w - 0.004, a - 0.004], [b + 0.004, b + w + 0.004]] as const) paint(m, X, s, "frame", rect(p, q, T_BANDS.dark[1] + 0.02, y1 - 0.06), 0.012);
    paint(m, X, s, "doorSeam", rect(a - 0.08, b + 0.08, 3.32, 3.335), 0.006);
  }));
  m.scope("signs", () => {
    for (const d of car.displays) {
      paint(m, X, s, "slot", rect(d - 0.26, d + 0.26, 2.98, 3.165), 0.005);
      paint(m, X, s, "display", rect(d - 0.235, d + 0.235, 3.0, 3.145), 0.009);
    }
    // the car's number on its grey square, the no-smoking disc beside it
    const d = car.sign, n = String(car.number), half = n.length === 1 ? 0.026 : 0.061;
    paint(m, X, s, "greySign", rect(d - 0.08, d + 0.08, 3.0, 3.18), 0.004);
    text(m, X, s, "sign", n, d + e * s * half, 3.045, 0.09, 0.052, 0.014);
    paint(m, X, s, "redSign", round(d + 0.19, d + 0.31, 3.03, 3.15, 0.05), 0.004);
    paint(m, X, s, "sign", round(d + 0.21, d + 0.29, 3.05, 3.13, 0.035), 0.007);
    paint(m, X, s, "redSign", [[d + 0.215, 3.115], [d + 0.225, 3.125], [d + 0.285, 3.065], [d + 0.275, 3.055]], 0.009);
  });
  m.scope("plates", () => {
    for (const q of box(car.plate, 1.47, 0.17, 0.085)) paint(m, X, s, "plate", q, 0.0065);
    for (const x of [-0.13, 0.13]) for (const y of [-0.05, 0.05]) paint(m, X, s, "plate", rect(car.plate + x - 0.011, car.plate + x + 0.011, 1.47 + y - 0.011, 1.47 + y + 0.011), 0.0065);
    for (const q of box(car.socket, 1.6, 0.1, 0.08)) paint(m, X, s, "plate", q, 0.0065);
    paint(m, X, s, "plate", rect(car.socket - 0.05, car.socket - 0.03, 1.57, 1.62), 0.0065);
    paint(m, X, s, "plate", rect(car.socket + 0.03, car.socket + 0.05, 1.57, 1.62), 0.0065);
    text(m, X, s, "lettering", carNumber(car), (isEnd ? car.plate - 0.06 : car.socket) + e * s * 0.17, isEnd ? 1.29 : 1.36, 0.062, 0.05, 0.011);
  });
  m.scope("skirt marks", () => skirtMarks(m, X, s, length, bogies, car));
}

// ---------------------------------------------------------------------------
// skirts

/** The opening over a bogie from its centre: [at the skirt's top, at its foot] toward the front and the rear. */
const OPEN_FRONT: Pt = [1.8, 1.95], OPEN_REAR: Pt = [2.14, 2.45];
const FOOT = HEM[2]![0], TOP = HEM[0]![0];

/** The skirts along a car: closed between the bogies; the end car's covers run on over the leading one's rear wheels. */
function skirts(m: MeshBuilder, X: At, length: number, bogies: readonly number[], isEnd: boolean): void {
  const e = Math.sign(X(0) - X(1)), T = 0.035, LEAD = 0.24;
  m.scope("skirts", () => {
    let from: Pt = [0, 0];
    if (isEnd) {
      for (const s of [1, -1]) {
        paint(m, X, s, "cover", rect(0, LEAD, T_COVER_Y, TOP), 0);
        for (const [y0, y1] of [[T_COVER_Y, HEM[1]![0]], [HEM[1]![0], 0.9]] as const) {
          const [z0, z1] = [y0 === T_COVER_Y ? zIn(y0) : zIn(y0) - T, zIn(y1) - T];
          m.facets("under", [[X(0), y0, s * z0], [X(LEAD), y0, s * z0], [X(LEAD), y1, s * z1], [X(0), y0, s * z0], [X(LEAD), y1, s * z1], [X(0), y1, s * z1]], [0, 0, -s]);
        }
      }
      const zt = zIn(TOP), zm = HEM[1]![1], zf = zIn(T_COVER_Y), wall = (y0: number, a: number, y1: number, b: number): void => m.facets("under", [[X(LEAD), y0, a], [X(LEAD), y0, -a], [X(LEAD), y1, -b], [X(LEAD), y0, a], [X(LEAD), y1, -b], [X(LEAD), y1, b]], [e, 0, 0]);
      wall(TOP, zt, HEM[1]![0], zm);
      wall(HEM[1]![0], zm, T_COVER_Y, zf);
      // the slanting piece down to the skirt's foot
      const d1 = LEAD + 0.3, z = HEM[2]![1];
      for (const s of [1, -1]) paint(m, X, s, "cover", [[LEAD, T_COVER_Y], [d1, FOOT], [d1, TOP], [LEAD, TOP]], 0);
      m.facets("under", [[X(LEAD), T_COVER_Y, zf], [X(LEAD), T_COVER_Y, -zf], [X(d1), FOOT, -z], [X(LEAD), T_COVER_Y, zf], [X(d1), FOOT, -z], [X(d1), FOOT, z]], [e * 0.4, -1, 0]);
      from = [d1, d1];
    }
    for (const c of bogies.filter((d) => d > 0)) {
      skirt(m, X, from, [c - OPEN_FRONT[0], c - OPEN_FRONT[1]]);
      from = [c + OPEN_REAR[0], c + OPEN_REAR[1]];
      // the narrow valance along the opening's top
      for (const s of [1, -1]) {
        const a = c - OPEN_FRONT[0], b = c + OPEN_REAR[0], z0 = zIn(0.8), z1 = zIn(TOP);
        paint(m, X, s, "cover", rect(a, b, 0.8, TOP), 0);
        m.facets("under", [[X(a), 0.8, s * z0], [X(b), 0.8, s * z0], [X(b), TOP, s * (z1 - 0.05)], [X(a), 0.8, s * z0], [X(b), TOP, s * (z1 - 0.05)], [X(a), TOP, s * (z1 - 0.05)]], [0, -0.3, -s]);
      }
    }
    skirt(m, X, from, [length, length]);
  });
}

function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, bogies: readonly number[], car: Car700t): void {
  const open = (d: number): boolean => bogies.some((c) => d > c - OPEN_FRONT[1] - 0.06 && d < c + OPEN_REAR[1] + 0.06);
  // the shadow line under the body's edge
  paint(m, X, s, "slot", rect(0, length, 0.905, 0.922), 0.003);
  for (const p of car.louvres) louvre(m, X, s, p);
  const busy = (d: number): boolean => car.louvres.some(([a, b]) => d > a - 0.08 && d < b + 0.08);
  for (let i = 0; 0.95 + i * 1.33 < length - 0.3; i++) { const d = 0.95 + i * 1.33; if (!open(d) && !busy(d)) paint(m, X, s, "panelSeam", rect(d, d + 0.012, FOOT, 0.9), 0.003); }
  for (let i = 0; 0.35 + i * 1.33 < length - 0.1; i++) { const d = 0.35 + i * 1.33; if (!open(d)) for (const y of [0.872, 0.345]) if (y > 0.4 || d > 1.1) paint(m, X, s, "bolt", rect(d - 0.011, d + 0.011, y - 0.011, y + 0.011), 0.0045); }
  for (const d of car.hatches) {
    for (const q of box(d, 0.615, 0.13, 0.145)) paint(m, X, s, "panelSeam", q, 0.006);
    paint(m, X, s, "slot", rect(d - 0.04, d + 0.04, 0.5, 0.53), 0.006);
  }
}

// ---------------------------------------------------------------------------
// roof and joints

function roof(m: MeshBuilder, b: SliceBody, X: At, isEnd: boolean, length: number, car: Car700t): void {
  const C = BODY.C;
  // the two dark walkways either side of the crown, broken by the pantograph's covers
  const from = isEnd ? D(8.42) : 0.32, to = length - 0.32, p = car.pantograph;
  const gaps: Pt[] = p ? [[from, p.d - (p.way > 0 ? 5.3 : 5.0)], [p.d + (p.way > 0 ? 5.0 : 5.3), to]] : [[from, to]];
  m.scope("roof walkways", () => { for (const [d0, d1] of gaps) if (d1 - d0 > 0.4) for (const s of [1, -1]) crownPane(m, b, X, s, "walkway", [d0, d1], [0.27, 0.63], 0.004); });
  m.scope("aerials", () => { for (const d of isEnd ? [D(8.9), D(17.6)] : p || car.cable ? [] : [12.2]) for (const s of [1, -1]) block(m, "fin", X(d) - 0.05, X(d) + 0.05, C - 0.03, C + 0.07, ...side(s, 0, 0.035)); });
  if (car.cable) m.scope("cable covers", () => {
    // the high-voltage cable's duct, and the white insulator's hood where it crosses the joint
    cover(m, X, "duct", 0.12, 1.15, 0.24, C + 0.24, [0.18, 0.5], 0.17);
    cover(m, X, "duct", length - 1.15, length - 0.12, 0.24, C + 0.24, [0.5, 0.18], 0.17);
    const runs: Pt[] = p ? [[p.d + (p.way > 0 ? 4.7 : -(p.d - 1.1)), p.way > 0 ? length - 1.1 : p.d - 4.7]] : [[1.1, length - 1.1]];
    for (const [d0, d1] of runs) block(m, "duct", Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), C - 0.09, C + 0.07, -0.08, 0.08);
    for (const [d, k] of [[0.3, -1], [length - 0.3, 1]] as const) for (let i = 0; i < 3; i++) m.rod("insulator", [X(d + k * (0.2 + i * 0.075)), C + 0.12, 0], [X(d + k * (0.24 + i * 0.075)), C + 0.12, 0], 0.1, 10);
  });
  if (isEnd) m.scope("nose joint", () => {
    // a flange behind the joint, where the nose's facets meet the car's
    const e = Math.sign(X(0) - X(1)), crown = 3.575, ring: Pt[] = SIDE.slice(2, 6).map((q): Pt => [q[0], q[1]]), tris: Vec3[] = [];
    for (let k = 1; k <= 8; k++) { const a = arcAt(k); ring.push([BODY.S + ((a[0] - BODY.S) * (crown - BODY.S)) / (BODY.C - BODY.S), a[1]]); }
    for (const s of [1, -1]) for (let i = 0; i + 1 < ring.length; i++) {
      const [[a0, z0], [a1, z1]] = [ring[i]!, ring[i + 1]!], o = 1.8;
      const at = (y: number, z: number, q: number): Vec3 => [X(0.004), o + (y - o) * q, s * z * q];
      const a = at(a0, z0, 1.0004), b1 = at(a1, z1, 1.0004), c = at(a1, z1, 0.96), d = at(a0, z0, 0.96);
      tris.push(a, b1, c, a, c, d);
    }
    m.facets("body", tris, [e, 0, 0]);
  });
}

/** Everything round the pantograph (x its centre): the two tall white side shields, the long streamlined cover on one side of it and the short one on the other (126-09); `way` 1 the long one ahead. */
export const T_PANTOGRAPH_SEAT = 0.16;
export function pantographCovers700t(m: MeshBuilder, x: number, C: number, way: number): void {
  // foot and top half lengths, the top's height
  const foot = 2.25, top = 1.04, Y1 = 4.5, Y0 = C - 0.32, zf = 1.31, zt = 1.19, T = 0.1;
  m.scope("shields", () => {
    for (const s of [1, -1]) {
      const at = (dx: number, y: number, z: number): Vec3 => [x + way * (dx - 0.1), y, s * z], q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("shield", [a, b, c, a, c, d], n);
      const a = at(-foot, Y0, zf), b = at(foot, Y0, zf), c = at(top, Y1 - 0.06, zt), c1 = at(top - 0.16, Y1, zt), d1 = at(-top + 0.16, Y1, zt), d = at(-top, Y1 - 0.06, zt);
      const f = at(-foot + 0.1, Y0, zf - T), g = at(foot - 0.1, Y0, zf - T), h = at(top, Y1 - 0.06, zt - T), h1 = at(top - 0.16, Y1, zt - T), i1 = at(-top + 0.16, Y1, zt - T), i = at(-top, Y1 - 0.06, zt - T);
      m.facets("shield", [a, b, c, a, c, d, d, c, c1, d, c1, d1], [0, 0, s]);
      m.facets("shield", [f, g, h, f, h, i, i, h, h1, i, h1, i1], [0, 0, -s]);
      q(d1, c1, h1, i1, [0, 1, 0]);
      q(d, d1, i1, i, [-way, 1, 0]);
      q(c, c1, h1, h, [way, 1, 0]);
      q(a, d, i, f, [-way, 0.6, 0]);
      q(b, c, h, g, [way, 0.6, 0]);
      // the hatch and the drain in its outer face
      const flat = (dx: number, w: number, y: number, hh: number, mat: string): void => {
        const z = (yy: number): number => zf + ((zt - zf) * (yy - Y0)) / (Y1 - 0.06 - Y0) + 0.004, [p, r, t, v] = [at(dx - w, y - hh, z(y - hh)), at(dx + w, y - hh, z(y - hh)), at(dx + w, y + hh, z(y + hh)), at(dx - w, y + hh, z(y + hh))];
        m.facets(mat, [p, r, t, p, t, v], [0, 0, s]);
      };
      flat(1.35, 0.09, 3.72, 0.08, "doorSeam");
      flat(-1.75, 0.05, 3.68, 0.06, "slot");
    }
  });
  const X = (d: number): number => x - way * d;
  m.scope("streamlined cover", () => {
    // the seat under the arms, the long cover rising toward them, the short one falling behind
    cover(m, X, "panCover", -1.62, 1.62, 0.8, C + T_PANTOGRAPH_SEAT, [0.1, 0.1], 0.72);
    cover(m, X, "shield", -5.15, -1.75, 0.92, C + 0.55, [2.1, 0.12], 0.74);
    cover(m, X, "shield", 1.75, 4.8, 0.92, C + 0.52, [0.12, 2.3], 0.74);
  });
}

/** The car's half of the joints at its inner ends: the coupler's dark gap, the grey yaw damper between the cars low on each side, the hood over the joint's edge with the bands painted across it. */
function joints(m: MeshBuilder, X: At, isEnd: boolean, length: number): void {
  m.scope("joints", () => {
    for (const [d, w] of [[0, -1], [length, 1]] as const) {
      if (isEnd && w < 0) continue;
      const a = X(d - w * 0.004), b = X(d + w * 0.245), x0 = Math.min(a, b), x1 = Math.max(a, b);
      block(m, "under", x0, x1, 0.35, 0.82, -1.0, 1.0);
      for (const s of [1, -1]) {
        m.rod("damperTube", [X(d - w * 0.95), 0.83, s * 1.545], [X(d + w * 0.245), 0.83, s * 1.545], 0.065, 8);
        block(m, "damperBox", Math.min(X(d - w * 1.1), X(d - w * 0.87)), Math.max(X(d - w * 1.1), X(d - w * 0.87)), 0.71, 0.9, ...side(s, 1.46, 1.61));
        // the hood's edge down the body's corner
        paint(m, X, s, "seam", rect(Math.min(d - w * 0.265, d - w * 0.28), Math.max(d - w * 0.265, d - w * 0.28), 0.96, 3.2), 0.0065);
      }
    }
  });
}

/** Everything a body carries besides the kit's own. */
export function carFittings700t(m: MeshBuilder, b: SliceBody, X: At, o: { end: boolean; length: number; trucks: readonly number[] }, car: Car700t): void {
  skirts(m, X, o.length, o.trucks, o.end);
  for (const d of o.trucks) if (d > 0) sidePod(m, d, (dd, y, s, proud) => [X(dd), y, s * (edgeAt([[0.8, zIn(0.8)], [0.93, BODY.W * BODY.wa], [BODY.Y, BODY.W]], y) + proud)]);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, o.end, o.length, car, o.trucks));
  joints(m, X, o.end, o.length);
  m.scope("roof", () => roof(m, b, X, o.end, o.length, car));
}

// ---------------------------------------------------------------------------
// the bogie (the photograph of one in the depot): a deep grey frame dipped over the axles, axle boxes on
// arms from its middle with a coil spring over each, air springs under broad domed caps

export const T_WHEELS = { half: 1.25, r: 0.43 } as const;

export function drawBogie700t(m: MeshBuilder, xc: number, at: { cab: boolean }): void {
  const N = 18, { half, r } = T_WHEELS, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.84, 0, x, ay), side(s, 0.8, 0.822));
      extrude(m, "wheel", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.822, 0.86));
      extrude(m, "brakeDisc", "z", ngon(8, 0.3, 0, x, ay), side(s, 0.2, 0.28));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const ring = (pts: readonly Pt[]): Ring => pts.map(([dx, y]): [number, number] => [xc + dx, y]);
      // the side frame: its deep middle, then a raised end over each axle
      extrude(m, "bogieFrame", "z", ring([[-0.62, 0.44], [0.62, 0.44], [0.86, 0.56], [0.86, 0.76], [-0.86, 0.76], [-0.86, 0.56]]), side(s, 0.93, 1.13));
      for (const e of [-1, 1]) {
        const x = xc + e * half;
        const wing: Pt[] = [[e * 0.86, 0.58], [e * 1.0, 0.68], [e * 1.62, 0.68], [e * 1.62, 0.8], [e * 1.5, 0.84], [e * 0.86, 0.76]];
        extrude(m, "bogieFrame", "z", ring(e > 0 ? wing : [...wing].reverse()), side(s, 0.94, 1.12));
        // the axle's arm, its box and end cover
        const arm: Pt[] = [[e * 0.7, 0.4], [e * 1.25, 0.3], [e * 1.25, 0.52], [e * 0.7, 0.52]];
        extrude(m, "axleBox", "z", ring(e > 0 ? arm : [...arm].reverse()), side(s, 0.98, 1.1));
        m.rod("axleBox", [x, ay, s * 0.93], [x, ay, s * 1.16], 0.15, 10);
        m.rod("rubberSpring", [x, ay, s * 1.15], [x, ay, s * 1.2], 0.075, 8);
        m.scope("primary suspension", () => {
          m.rod("spring", [x, 0.55, s * 1.03], [x, 0.61, s * 1.03], 0.1, 8);
          m.rod("rubberSpring", [x, 0.6, s * 1.03], [x, 0.69, s * 1.03], 0.075, 8);
        });
        m.rod("damper", [xc + e * 1.6, 0.36, s * 1.05], [xc + e * 1.6, 0.7, s * 1.05], 0.045, 6);
        m.scope("yaw damper", () => {
          m.rod("damper", [xc + e * 0.16, 0.62, s * 1.24], [xc + e * 0.62, 0.62, s * 1.24], 0.055, 6);
          m.rod("steel", [xc + e * 0.6, 0.62, s * 1.24], [xc + e * 0.9, 0.62, s * 1.24], 0.03, 6);
          block(m, "axleBox", xc + e * 0.93 - 0.05, xc + e * 0.93 + 0.05, 0.54, 0.86, ...side(s, 1.17, 1.3));
        });
        block(m, "bogieFrame", x - e * 0.6 - 0.06, x - e * 0.6 + 0.06, 0.42, 0.6, ...side(s, 0.68, 0.9)); // the brake's caliper
      }
      block(m, "bogieFrame", xc - 0.1, xc + 0.1, 0.36, 0.7, ...side(s, 1.13, 1.27));
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, 0.45, 0.65, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.cap("rubberSpring", ngon(12, 0.25, 0, xc, s * 0.86), 0.75, false);
      m.prism("rubberSpring", ngon(12, 0.25, 0, xc, s * 0.86), 0.75, 0.83);
      m.loft("spring", ngon(12, 0.3, 0, xc, s * 0.86), 0.83, ngon(12, 0.2, 0, xc, s * 0.86), 0.915, false);
    }
  });
  // the end cars are trailers: discs in place of the motors
  if (!at.cab) m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.22, 0, xc + e * (half - 0.48), 0.48);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.26, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
