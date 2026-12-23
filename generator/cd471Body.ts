// The bodies, sides, roofs and running gear of the CD 471 CityElefant's three cars (emu471.ts), from
// the photographs listed in assets/cd-471/SOURCES.md, measured with the cameras solved for the face
// (cd471Face.ts). Places are metres `d` behind the tip of the face (the 071: behind its +X end wall),
// heights over the rail; good to about 3 cm on the cab half of a car and 10 cm at its far end.
//   section: walls 1.41 m to the gutter at y 3.15, leaning in to 1.25 at 4.0 and 1.1 at 4.36, crown 4.635
//   paint: skirt y 0.47..0.95, light grey to 2.12, blue to 3.04, light above; stripe y 1.515..1.66
//   doors y 0.515..2.53; lower windows y 1.15..2.0, end windows 2.16..3.0, upper windows 3.26..4.01
//   the two sides of a cab car differ: the cab door and the narrow upper window stand on its right (+Z),
//   the window behind the cab on its left (the 971 has one on both); the 071's sides are each
//   other's half turn; bogie pivots 3.37 and 22.37 m behind the face

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { sectionHalf, type Box, type Coach, type Pt, type Volume } from "./csdCoachParts.ts";
import { coil, emblem } from "./cd163.ts";
import { boxPoly, sideLine, sidePaint, type SideSkin } from "./tgvFace.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { CITY_ELEFANT, cityElefant, HALF_471, JOIN_471 } from "./cd471Face.ts";
import { block, side } from "./vehicleParts.ts";

export type Unit471 = "motorCar" | "trailer" | "drivingTrailer";

/** The body's length: the cab cars' to the tip of the face, the 071's between its end walls. */
export const LENGTH_471: Record<Unit471, number> = { motorCar: 25.1, trailer: 25.3, drivingTrailer: 25.1 };
/** The bogie pivots, d. */
export const PIVOTS_471: Record<Unit471, Pt> = { motorCar: [3.37, 22.37], trailer: [3.15, 22.15], drivingTrailer: [3.37, 22.37] };
/** The pantograph's well in the motor car's roof, d of its two ends, and its floor. */
export const WELL_471: Pt = [19.5, 23.4], WELL_FLOOR = 4.055;

const HALF: Pt[] = [[0.47, 1.36], [0.52, 1.41], ...HALF_471.slice(1)];
/** The body's section, [z, y]. */
export const SECTION_471: Pt[] = [...HALF.map(([y, z]): Pt => [z, y]), ...HALF.map(([y, z]): Pt => [-z, y]).reverse()];

/** What a side carries, all places d. */
export interface Side471 {
  upper: Pt[];
  lower: Pt[];
  /** The windows of the single-level ends, between the decks' heights. */
  ends: Pt[];
  doors: Pt[];
  stripes: Pt[];
  display?: Pt;
  /** The CD emblem's middle on the band. */
  emblem?: number;
  /** "City Elefant" on the band: its reader's left end, whichever way the side reads, as the lower d. */
  wordmark?: number;
  /** Small vents in the upper wall. */
  vents: number[];
  number: number;
  cabDoor?: boolean;
}
const row = (from: number, step: number, w: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [from + step * i, from + step * i + w]);

const MOTOR_DOORS: Pt[] = [[7.98, 9.5], [17.05, 18.57]];
const TRAIL_DOORS: Pt[] = [[7.62, 9.14], [18.02, 19.54]];
const TRAILER_RIGHT: Side471 = {
  upper: row(6.0, 1.7, 1.38, 8), lower: row(7.72, 1.7, 1.36, 6), ends: [[0.45, 1.08], [1.6, 2.95], [3.35, 4.7], [20.5, 21.88], [22.35, 23.73]],
  doors: [[6.0, 7.52], [17.85, 19.37]], stripes: [[0.05, 5.6], [19.75, 25.25]], display: [11.1, 12.3], emblem: 15.2, wordmark: 8.1, vents: [5.3, 20.0], number: 12.6,
};
/** The far side of the 071 is the near one turned half round. */
const TURNED = (s: Side471, len: number): Side471 => {
  const t = (p: Pt[]): Pt[] => p.map(([a, b]): Pt => [len - b, len - a]).reverse();
  return { ...s, upper: t(s.upper), lower: t(s.lower), ends: t(s.ends), doors: t(s.doors), stripes: t(s.stripes), display: [len - 12.3, len - 11.1], emblem: len - 15.2, wordmark: len - 10.1, vents: [len - 20.0, len - 5.3], number: len - 12.6 };
};

/** Each car's right (+Z) and left (-Z) side. */
export const SIDES_471: Record<Unit471, { right: Side471; left: Side471 }> = {
  motorCar: {
    right: {
      upper: [[8.92, 9.52], ...row(10.05, 1.68, 1.38, 5)], lower: [[7.04, 7.7], ...row(10.2, 1.7, 1.38, 4)], ends: [[19.6, 20.95], [22.95, 24.3]],
      doors: MOTOR_DOORS, stripes: [[0.8, 6.24], [18.85, 25.05]], display: [11.85, 13.0], emblem: 21.95, wordmark: 4.19, vents: [6.75, 8.5], number: 13.4, cabDoor: true,
    },
    left: {
      upper: row(10.05, 1.68, 1.38, 5), lower: [[7.04, 7.7], ...row(10.2, 1.7, 1.38, 4)], ends: [[4.08, 5.52], [19.7, 21.05], [22.35, 23.7]],
      doors: MOTOR_DOORS, stripes: [[0.8, 6.38], [19.1, 25.05]], display: [12.04, 13.27], emblem: 3.05, vents: [6.75, 8.5], number: 13.1,
    },
  },
  trailer: { right: TRAILER_RIGHT, left: TURNED(TRAILER_RIGHT, 25.3) },
  drivingTrailer: {
    right: {
      upper: row(6.0, 1.7, 1.36, 8), lower: [[6.68, 7.3], ...row(9.5, 1.7, 1.34, 5)], ends: [[3.25, 4.62], [20.85, 22.2], [22.6, 23.9]],
      doors: TRAIL_DOORS, stripes: [[0.8, 5.98], [20.0, 25.05]], display: [11.3, 12.5], emblem: 24.5, wordmark: 4.75, vents: [5.26], number: 13.2, cabDoor: true,
    },
    left: {
      upper: row(6.0, 1.7, 1.36, 8), lower: [[6.68, 7.3], ...row(9.5, 1.7, 1.34, 5)], ends: [[3.3, 4.65], [20.76, 22.06], [22.43, 23.7], [24.2, 24.75]],
      doors: TRAIL_DOORS, stripes: [[0.8, 6.06], [20.0, 25.05]], display: [11.3, 12.5], emblem: 2.65, vents: [5.26], number: 13.2,
    },
  },
};

export const DOOR_Y: Pt = [0.51, 2.53], UPPER_Y: Pt = [3.26, 4.01], LOWER_Y: Pt = [1.15, 2.0], END_Y: Pt = [2.16, 2.99], CAB_WINDOW: Pt = [0.855, 1.965];

/** A car's body behind the cab's moulding: the low floor between the bogies, the motor car's pantograph well. */
export function volume471(unit: Unit471, bands: Array<[number, number, string]>, endPaint: string): Volume {
  const len = LENGTH_471[unit], cab = unit !== "trailer", b = (d: number): number => len - d;
  // the skirt's curved ends, d behind the front and ahead of the inner end wall
  const [f, r] = unit === "motorCar" ? [5.02, 19.95] : cab ? [4.92, 20.02] : [5.02, 20.28];
  const join = JOIN_471.map(([y, d]): Pt => [b(d), y]);
  const top: Pt[] = [];
  if (cab) {
    top.push([0, 4.635]);
    if (unit === "motorCar") top.push([b(WELL_471[1]) - 0.05, 4.635], [b(WELL_471[1]) + 0.1, WELL_FLOOR], [b(WELL_471[0]) - 0.1, WELL_FLOOR], [b(WELL_471[0]) + 0.05, 4.635]);
    top.push(...join.slice(1).reverse());
  }
  const bottom: Pt[] = [[0, 0.95], [b(r!), 0.95], [b(r! - 0.12), 0.72], [b(r! - 0.3), 0.55], [b(r! - 0.45), 0.47], [b(f! + 0.62), 0.47], [b(f! + 0.42), 0.55], [b(f! + 0.16), 0.75], [b(f!), 0.95], [cab ? b(0.81) : len, 0.95]];
  return {
    name: "body", section: SECTION_471, plan: [[0, 1.41], [cab ? b(0.81) : len, 1.41]],
    ...(cab ? { top } : {}), bottom, bands, endPaint, trimCaps: true,
  };
}

/** The corners of the wall ahead of each step of the body's sloping front end, up to the cab's moulding, and beside the well's steep ends. */
export function joinWall471(f: Flank471, unit: Unit471): void {
  const [a, b] = WELL_471;
  const steps: Array<[Pt, Pt]> = JOIN_471.slice(1, -1).map((p, i): [Pt, Pt] => [p, JOIN_471[i + 2]!]);
  if (unit === "motorCar") steps.push([[WELL_FLOOR, a + 0.1], [4.635, a - 0.05]], [[WELL_FLOOR, b - 0.1], [4.635, b + 0.05]]);
  for (const [[ya, da], [yb, db]] of steps) {
    const at = (y: number): number => da + ((y - ya) / (yb - ya)) * (db - da);
    // the bands' edges lie 2.5 mm over their heights (Coach.volume)
    f.v.bands.forEach(([y0, y1, mat]) => {
      const [lo, hi] = [Math.max(ya, y0 + 0.0025), Math.min(yb, y1 + 0.0025)];
      if (hi - lo > 0.004) sidePaint(f.c.m, f.k, f.s, mat, [[at(lo), lo], [db, lo], [db, hi], [at(hi), hi]], 0.0005);
    });
  }
}

/** One side of a car: its coach, body, skin over d and side s. */
export interface Flank471 { c: Coach; v: Volume; k: SideSkin; s: number; len: number }
export function flank471(c: Coach, v: Volume, len: number, s: number): Flank471 {
  return { c, v, s, len, k: { X: (d) => c.X(len - d), hw: (y) => sectionHalf(v.section, y), kinks: HALF.map((p) => p[0]) } };
}
export const boxOf = (len: number, a: number, b: number, y0: number, y1: number): Box => ({ x0: len - b, x1: len - a, y0, y1 });

/** How a livery paints the sides. */
export interface SidePaint471 {
  bands: Array<[number, number, string]>;
  door: string;
  /** The stripe along the single-level ends. */
  stripe?: string;
  /** A line along the band and the rail over the doors. */
  crease: string;
  canopy: string;
  lettering: string;
  emblem: string;
  /** The later livery: door columns to the gutter, the yellow first-class line, "City Elefant" on the upper wall. */
  blue?: boolean;
}

/** Flat triangles (u to the reader's right from the middle, y) on the side at d. */
function sideTris(f: Flank471, mat: string, d: number, tris: ReadonlyArray<readonly [number, number]>, proud: number): void {
  const X = f.k.X(d);
  f.c.m.facets(mat, tris.map(([u, y]): Vec3 => [X + f.s * u, y, f.s * (f.k.hw(y) + proud)]), [0, 0, f.s]);
}
function sideText(f: Flank471, mat: string, text: string, d: number, y: number, h: number): void {
  const w = h * 0.6, g = h * 0.12, half = strokeWidth(text, w, g) / 2;
  sideTris(f, mat, d, strokeText(text, -half, y, h, w, g, false, h * 0.13), 0.006);
}

/** Windows, doors, paint lines, louvres and lettering on one side. */
export function side471(f: Flank471, S: Side471, unit: Unit471, p: SidePaint471, number: string): void {
  const { c, v, s, k, len } = f, m = c.m;
  const box = ([a, b]: Pt, [y0, y1]: Pt): Box => boxOf(len, a, b, y0, y1);
  const pane = (at: Pt, y: Pt, fw: number, round: number): void => c.window(v, s, box(at, y), { frame: "rubber", fw, round, thin: true });
  // the drop light of a row's last window: its light frame on the later units
  const light = ([a, b]: Pt, y0: number, y1: number): void => sideLine(m, k, s, "frame", [[a + 0.06, y0], [a + 0.06, y1], [b - 0.06, y1], [b - 0.06, y0], [a + 0.06, y0]], 0.035, 0.0125);
  m.scope("upper windows", () => S.upper.forEach((w, i) => m.scope(`window ${i + 1}`, () => {
    pane(w, UPPER_Y, 0.035, 0.09);
    if (p.blue && i === S.upper.length - 1) light(w, 3.66, 3.95);
  })));
  m.scope("lower windows", () => S.lower.forEach((w, i) => m.scope(`window ${i + 1}`, () => {
    pane(w, LOWER_Y, 0.035, 0.09);
    if (p.blue && i === S.lower.length - 1) light(w, 1.64, 1.95);
  })));
  m.scope("end windows", () => S.ends.forEach((w, i) => m.scope(`window ${i + 1}`, () => pane(w, END_Y, 0.035, 0.09))));
  m.scope("doors", () => {
    S.doors.forEach((d, i) => m.scope(`door ${i + 1}`, () => {
      // two sliding plug leaves, the lights riding on them (doors.ts)
      const b = box(d, DOOR_Y), lights: Box[] = [box([d[0] + 0.18, d[0] + 0.59], [1.15, 2.23]), box([d[1] - 0.59, d[1] - 0.18], [1.15, 2.23])];
      c.door(v, s, b, p.door, {
        seam: 0.03,
        opens: { kind: "plug", leaves: 2 },
        leafWork: (clip) => {
          for (const g of lights) {
            const w = clip(g);
            if (w) c.window(v, s, w, { frame: "rubber", fw: 0.03, round: 0.09, depth: 0.02, thin: true });
          }
        },
      });
    }));
    S.doors.forEach((d, i) => m.scope(`canopy ${i + 1}`, () => {
      // the rail the leaves hang on reaches past the doorway on both sides
      c.sidePanel(v, p.canopy, s, box([d[0] - 0.75, d[1] + 0.75], [2.545, 2.585]), 0.022, 0.03);
      if (p.blue) {
        sidePaint(m, k, s, p.door, boxPoly(d[0], d[1], 2.59, 3.03), 0.004);
        sideText(f, "white", "2", (d[0] + d[1]) / 2 + s * 0.42, 2.7, 0.24);
      }
    }));
    m.scope("buttons", () => { for (const d of S.doors) for (const e of [-1, 1]) c.sidePanel(v, "frame", s, box([(d[0] + d[1]) / 2 + e * 0.09 - 0.03, (d[0] + d[1]) / 2 + e * 0.09 + 0.03], [1.3, 1.58]), 0.02, 0.008); });
  });
  m.scope("paint lines", () => {
    if (p.stripe) S.stripes.forEach((d, i) => m.scope(`stripe ${i + 1}`, () => c.sidePanel(v, p.stripe!, s, boxOf(len, d[0], d[1], 1.515, 1.66), 0.004, 0.003)));
    // the fold along the band, between the windows and the doors' rails
    const cuts = [...S.ends, ...S.doors.map((d): Pt => [d[0] - 0.75, d[1] + 0.75]), ...(unit !== "trailer" ? [CAB_WINDOW] : []), ...(S.cabDoor ? [[2.2, 3.1] as Pt] : []), ...(S.wordmark !== undefined && !p.blue ? [[S.wordmark, S.wordmark + 2.1] as Pt] : []), ...(S.emblem !== undefined ? [[S.emblem - 0.4, S.emblem + 0.4] as Pt] : [])].sort((a, b) => a[0] - b[0]);
    let from = unit === "trailer" ? 0.05 : 0.82;
    m.scope("fold", () => {
      for (const d of [...cuts, [len - 0.05, len] as Pt]) {
        if (d[0] - from > 0.3) sidePaint(m, k, s, p.crease, boxPoly(from, d[0] - 0.05, 2.405, 2.421), 0.004);
        from = Math.max(from, d[1] + 0.05);
      }
    });
    if (p.blue && unit === "motorCar") m.scope("yellow line 1", () => sidePaint(m, k, s, "yellow", boxPoly(9.6, 17.0, 3.07, 3.12), 0.0045));
  });
  m.scope("gutter", () => {
    const rail = (y: number, z0: number, d0: number, d1: number): void => {
      const [a, b] = side(s, z0 - 0.03, z0 + 0.022);
      m.sweep("gutter", "x", [[a, y], [b, y], [b, y + 0.03], [a, y + 0.03]], k.X(d1), [[a, y], [b, y], [b, y + 0.03], [a, y + 0.03]], k.X(d0));
    };
    rail(3.135, 1.41, unit === "trailer" ? 0.01 : 0.82, len - 0.01);
    if (unit !== "trailer") rail(3.215, 1.4, 0.9, S.cabDoor ? 3.3 : 2.3);
  });
  if (S.display) m.scope("display", () => {
    const d = S.display!;
    c.window(v, s, box(d, [2.63, 2.86]), { frame: "rubber", fw: 0.03, round: 0.04, thin: true });
    // the S of the suburban lines beside it
    if (s > 0 || p.blue) sideText(f, p.blue ? "navy" : "lettering", "S", s > 0 ? d[0] - 0.5 : d[1] + 0.5, 2.6, 0.29);
  });
  m.scope("vents", () => {
    for (const d of S.vents) {
      sidePaint(m, k, s, "ventGrey", boxPoly(d - 0.11, d + 0.11, 3.5, 3.64), 0.004);
      for (const y of [3.52, 3.565, 3.61]) sidePaint(m, k, s, "cabBlack", boxPoly(d - 0.09, d + 0.09, y, y + 0.02), 0.007);
    }
  });
  if (S.emblem !== undefined) m.scope("emblem", () => {
    const h = p.blue ? 0.4 : 0.32;
    sideTris(f, p.emblem, S.emblem!, emblem((-h * 1.5385) / 2, 2.62 - h / 2, h, false), 0.006);
  });
  const blueMark = p.blue && unit !== "trailer";
  if (blueMark || (!p.blue && S.wordmark !== undefined)) m.scope("wordmark", () => {
    // reading away from the cab on the left side, toward it on the right
    const h = blueMark ? (unit === "motorCar" ? 0.2 : 0.18) : 0.27, w = CITY_ELEFANT * h, d0 = blueMark ? (unit === "motorCar" ? 3.3 : 3.7) : S.wordmark!, y = blueMark ? 3.4 : 2.54;
    const q = cityElefant(h);
    for (const list of [q.city, q.elefant]) sideTris(f, "lettering", d0 + w / 2, list.map(([u, t]): Pt => [u - w / 2, y + t]), 0.006);
  });
  m.scope("running number", () => {
    sideText(f, "lettering", p.blue ? `CZ-CD 94 54 1 ${number}` : number, S.number, 0.68, 0.085);
  });
  m.scope("notices", () => {
    // the small frames of the brake and depot lettering over the bogies
    for (const d of [1.5, 1.9, 3.4, 21.5]) sideLine(m, k, s, "lettersGrey", [[d, 1.02], [d + 0.2, 1.02], [d + 0.2, 1.09], [d, 1.09], [d, 1.02]], 0.01, 0.005);
  });
}

/** The driver's side: the window, its mirror, and on the right side the door with its handrails and steps. */
export function cabSide471(f: Flank471, door: boolean, stripe?: string): void {
  const { c, v, s, k, len } = f, m = c.m;
  m.scope("cab window", () => {
    c.window(v, s, boxOf(len, ...CAB_WINDOW, 2.17, 2.99), { fw: 0.05, round: 0.1 });
    c.sidePanel(v, "frame", s, boxOf(len, 1.385, 1.43, 2.22, 2.94), 0.028, 0.01);
  });
  m.scope("mirror", () => {
    const [a, b] = side(s, 1.45, 1.545);
    block(m, "cabBlack", k.X(1.05), k.X(0.72), 2.2, 2.49, a, b);
    for (const y of [2.26, 2.41]) block(m, "cabBlack", k.X(0.99), k.X(0.93), y, y + 0.03, ...side(s, 1.39, 1.46));
  });
  if (door) {
    m.scope("cab door", () => {
      c.door(v, s, boxOf(len, 2.31, 2.94, 1.34, 3.07), "bands", { seam: 0.012 });
      c.window(v, s, boxOf(len, 2.42, 2.83, 2.155, 3.0), { frame: "rubber", fw: 0.03, round: 0.1 });
      if (stripe) m.scope("stripe", () => c.sidePanel(v, stripe, s, boxOf(len, 2.325, 2.925, 1.515, 1.66), 0.013, 0.002));
      c.sidePanel(v, "cabBlack", s, boxOf(len, 2.72, 2.82, 1.5, 1.62), 0.017, 0.003);
    });
    m.scope("handrails", () => { for (const d of [2.2, 3.08]) c.handrail(v, s, len - d, 1.36, 2.51); });
  }
  m.scope("step", () => {
    // the ladder reaching down before the bogie, on the door's side
    if (!door) return;
    for (const d of [2.32, 2.74]) block(m, "bogieLight", k.X(d + 0.02), k.X(d - 0.02), 0.53, 0.96, ...side(s, 1.3, 1.36));
    for (const y of [0.55, 0.83]) block(m, "stepYellow", k.X(2.74), k.X(2.32), y, y + 0.03, ...side(s, 1.27, 1.4));
  });
}

// --- the roofs ------------------------------------------------------------------------------------

/** A cover over the roof from d0 to d1, its edge at height y0, `t` proud of the skin. */
function cover(m: MeshBuilder, mat: string, X: (d: number) => number, d0: number, d1: number, y0: number, t: number): void {
  const half: Pt[] = [[y0, sectionHalf(SECTION_471, y0)], ...HALF.filter((p) => p[0] > y0 + 0.02)];
  const ring: Pt[] = [...half.map(([y, z], i): Pt => [z + t * (i === 0 ? 1 : 0.8), y + (i === 0 ? 0 : t * 0.75)]), ...half.map(([y, z], i): Pt => [-(z + t * (i === 0 ? 1 : 0.8)), y + (i === 0 ? 0 : t * 0.75)]).reverse()];
  m.sweep(mat, "x", ring, X(d1), ring, X(d0));
  // the joint along its foot
  const k: SideSkin = { X, hw: (y) => sectionHalf(SECTION_471, y), kinks: [] };
  for (const s of [-1, 1]) sidePaint(m, k, s, "ventShade", boxPoly(d0, d1, y0 - 0.014, y0), 0.003);
}
/** Dark slats on a cover's shoulders over d0..d1, y0..y1. */
function shoulder(m: MeshBuilder, X: (d: number) => number, s: number, d0: number, d1: number, y0: number, y1: number, n: number, t: number, slat: string, gap: string): void {
  const k: SideSkin = { X, hw: (y) => sectionHalf(SECTION_471, y - t * 0.75) + t * 0.8, kinks: HALF.map((p) => p[0] + t * 0.75) };
  const w = (d1 - d0) / (2 * n - 1);
  for (let i = 0; i < 2 * n - 1; i++) sidePaint(m, k, s, i % 2 ? slat : gap, boxPoly(d0 + i * w, d0 + (i + 1) * w, y0, y1), 0.003);
}
/** Horizontal slats in the upper wall: dark gaps and light blades by turns. */
function louvre(f: Flank471, d0: number, d1: number, y0: number, y1: number, n: number, mat: string): void {
  const h = (y1 - y0) / (2 * n + 1);
  for (let i = 0; i <= 2 * n; i++) sidePaint(f.c.m, f.k, f.s, i % 2 ? mat : "cabBlack", boxPoly(d0, d1, y0 + h * i, y0 + h * (i + 1)), 0.004);
  if (mat !== "ventGrey") for (const d of [d0 + 0.012, d1 - 0.012]) sidePaint(f.c.m, f.k, f.s, "cabBlack", boxPoly(d - 0.012, d + 0.012, y0, y1), 0.007);
}

/** The louvres in the upper walls, the covers of the air plant and the motor car's well. `wall` and `roof` name the paint they stand in. */
export function roof471(c: Coach, unit: Unit471, sides: Flank471[], wall: string, roof: string): void {
  const m = c.m, len = LENGTH_471[unit], X = (d: number): number => c.X(len - d);
  const plant = (d0: number, dir: number): void => {
    // the air plant: a cover with grilles on its shoulders, the fan and the condenser's box on the crown
    const at = (o: number): number => d0 + dir * o, span = (a: number, b: number): Pt => (dir > 0 ? [at(a), at(b)] : [at(b), at(a)]);
    m.scope("cover", () => cover(m, roof, X, ...span(0, 2.2), 4.0, 0.03));
    for (const s of [-1, 1]) m.scope("grille", () => shoulder(m, X, s, ...span(0.2, 1.3), 4.24, 4.52, 9, 0.03, "ventGrey", "ventShade"));
    m.scope("fan", () => {
      m.slab("cabBlack", ngon(14, 0.3, 0, X(at(0.72)), 0).map(([x, z]): Vec3 => [x, 4.667, z]), [0, -0.02, 0]);
      m.slab("ventGrey", ngon(8, 0.09, 0, X(at(0.72)), 0).map(([x, z]): Vec3 => [x, 4.675, z]), [0, -0.02, 0]);
      const [a, b] = span(1.35, 1.95);
      block(m, "ventGrey", X(b), X(a), 4.64, 4.675, -0.33, 0.33);
    });
  };
  const eyes = (ds: number[]): void => { for (const d of ds) for (const z of [-0.8, 0.8]) block(m, "cabBlack", X(d) - 0.05, X(d) + 0.05, 4.55, 4.665, z - 0.012, z + 0.012); };
  if (unit === "motorCar") {
    m.scope("roof louvres", () => {
      m.scope("cover", () => cover(m, roof, X, 2.45, 5.42, 4.0, 0.035));
      for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => shoulder(m, X, s, 2.95, 4.75, 4.26, 4.56, 14, 0.035, "louvreDark", "cabBlack"));
    });
    m.scope("air plant", () => plant(5.7, 1));
    m.scope("eyes", () => eyes([2.35, 5.56, 18.9, 23.7]));
    m.scope("well louvres", () => {
      for (const f of sides) m.scope(f.s > 0 ? "right" : "left", () => {
        louvre(f, 21.1, 23.4, 3.3, 3.7, 7, "ventGrey");
        sidePaint(m, f.k, f.s, "cabBlack", boxPoly(21.9, 23.9, 3.84, 3.92), 0.004);
      });
    });
    m.scope("well", () => {
      const [a, b] = WELL_471;
      // the dark floor and front wall, the edges of the side walls left standing
      m.slab("wellGrey", ([[a + 0.12, -1.2], [b - 0.12, -1.2], [b - 0.12, 1.2], [a + 0.12, 1.2]] as Pt[]).map(([d, z]): Vec3 => [X(d), WELL_FLOOR + 0.006, z]), [0, -0.02, 0]);
      for (const [d, e] of [[a, 1], [b, -1]] as Pt[]) {
        const ring = SECTION_471.filter(([, y]) => y > WELL_FLOOR).map(([z, y]): Pt => [z * 0.97, Math.min(y, 4.6)]);
        m.slab("wellBlack", [[1.2, WELL_FLOOR + 0.01] as Pt, ...ring, [-1.2, WELL_FLOOR + 0.01] as Pt].map(([z, y]): Vec3 => [X(d + e * (0.115 - (0.15 * (y - WELL_FLOOR)) / 0.58)), y, z]), [e * 0.01, 0, 0]);
      }
      for (const z of [-1, 1]) block(m, roof, X(b - 0.1), X(a + 0.1), WELL_FLOOR, 4.3, ...side(z, 1.13, 1.17));
      // the breaker, the arrester and the bus bar beside the pantograph
      m.scope("gear", () => {
        block(m, "ventGrey", X(22.6), X(22.0), 4.06, 4.3, 0.35, 0.85);
        for (const [d, z] of [[21.7, -0.75], [19.95, 0.75], [19.95, -0.75], [22.3, 0.6]] as Pt[]) {
          m.prism("insulator", ngon(6, 0.05, 0, X(d), z), d === 22.3 ? 4.3 : 4.06, 4.5);
          for (const y of [4.36, 4.44]) m.prism("insulator", ngon(7, 0.085, 0, X(d), z), y, y + 0.02);
        }
        m.rod("steel", [X(19.95), 4.51, 0.75], [X(22.3), 4.51, 0.6], 0.018, 5);
        m.rod("steel", [X(21.7), 4.51, -0.75], [X(19.95), 4.51, -0.75], 0.018, 5);
      });
    });
  } else {
    if (unit === "drivingTrailer") {
      m.scope("front cover", () => cover(m, roof, X, 1.95, 3.8, 3.98, 0.03));
      m.scope("air plant", () => plant(4.0, 1));
    } else m.scope("air plant", () => plant(1.6, 1));
    m.scope("inner air plant", () => plant(23.7, -1));
    m.scope("eyes", () => eyes(unit === "trailer" ? [0.9, 4.2, 21.1, 24.4] : [6.6, 21.1, 24.4]));
    m.scope("side louvres", () => {
      for (const f of sides) {
        if (unit === "drivingTrailer") louvre(f, 2.36, 3.6, 3.6, 3.86, 6, wall);
        // one a side on the 071, at the end on the reader's left
        louvre(f, ...((unit === "trailer" && f.s < 0 ? [1.3, 1.8] : [23.5, 24.0]) as Pt), 3.47, 3.89, 8, wall);
      }
    });
  }
  if (unit !== "trailer") m.scope("cab louvre", () => {
    for (const f of sides) if (f.s > 0 || unit === "drivingTrailer") louvre(f, 1.13, 1.48, 3.54, 3.76, 5, wall);
  });
}

// --- the running gear --------------------------------------------------------------------------------

/** A beam seen from the side, between a lower and an upper line at the same x, from z0 to z1. */
function beam(m: MeshBuilder, mat: string, rows: Array<[x: number, lo: number, hi: number]>, z0: number, z1: number): void {
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < rows.length; i++) {
    const [xa, la, ha] = rows[i]!, [xb, lb, hb] = rows[i + 1]!;
    for (const [z, n] of [[z0, -1], [z1, 1]] as Pt[]) quad([xa, la, z], [xb, lb, z], [xb, hb, z], [xa, ha, z], [0, 0, n]);
    quad([xa, ha, z0], [xb, hb, z0], [xb, hb, z1], [xa, ha, z1], [ha - hb, xb - xa, 0]);
    quad([xa, la, z0], [xb, lb, z0], [xb, lb, z1], [xa, la, z1], [lb - la, xa - xb, 0]);
  }
  for (const [r, n] of [[rows[0]!, -1], [rows[rows.length - 1]!, 1]] as Array<[[number, number, number], number]>) quad([r[0], r[1], z0], [r[0], r[2], z0], [r[0], r[2], z1], [r[0], r[1], z1], [n, 0, 0]);
}

/** An axle with its two wheels and their brake discs, the treads on y = 0. */
function wheelset(m: MeshBuilder, x: number, r: number): void {
  const ay = r * Math.cos(Math.PI / 20), axle = ngon(8, 0.075, 0, x, ay), wheel = ngon(20, r, Math.PI / 20, x, ay), disc = ngon(14, r * 0.8, 0, x, ay);
  m.sweep("steel", "z", axle, -1.02, axle, 1.02);
  for (const s of [-1, 1]) {
    const [w0, w1] = side(s, 0.665, 0.8), [a, b] = side(s, 0.79, 0.82);
    m.sweep("steel", "z", wheel, w0, wheel, w1);
    m.sweep("wheel", "z", disc, a, disc, b);
  }
}

/**
 * A bogie at Factory x, `out` +1 when the car's end lies at +X of it: a deep side frame dropped
 * between the axles, a tall coil spring each side of the axle boxes with the outer ones standing
 * free, the air spring, the long silver yaw damper on its bracket from the body, an upright damper,
 * brake gear and motors, and dark floor gear closing the space up to the body.
 */
export function bogie471(c: Coach, x: number, motor: boolean, out: number): void {
  const m = c.m, wb = motor ? 1.3 : 1.2, r = 0.46, ay = r * Math.cos(Math.PI / 20), top = 0.944;
  m.bogie(() => {
    for (const d of [-wb, wb]) m.scope("wheelset", () => wheelset(m, x + d, r));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const Z = (a: number, b: number): [number, number] => side(s, a, b);
        const e = wb + 0.62;
        beam(m, "bogieFrame", [[x - e, 0.68, 0.86], [x - e + 0.14, 0.6, 0.92], [x - 0.8, 0.6, 0.92], [x - 0.52, 0.3, 0.76], [x + 0.52, 0.3, 0.76], [x + 0.8, 0.6, 0.92], [x + e - 0.14, 0.6, 0.92], [x + e, 0.68, 0.86]], ...Z(0.92, 1.14));
        for (const d of [-wb, wb]) {
          const X = x + d;
          block(m, "bogieFrame", X - 0.17, X + 0.17, ay - 0.17, ay + 0.2, ...Z(0.84, 1.15));
          const cap = ngon(10, 0.13, Math.PI / 10, X, ay), hub = ngon(8, 0.06, 0, X, ay), [a, b] = Z(1.145, 1.2), [a2, b2] = Z(1.19, 1.225);
          m.sweep("bogieLight", "z", cap, a, cap, b);
          m.sweep("bogieFrame", "z", hub, a2, hub, b2);
          // the box's arms carrying the springs
          beam(m, "bogieFrame", [[X - 0.48, 0.185, 0.235], [X - 0.16, 0.2, 0.36], [X + 0.16, 0.2, 0.36], [X + 0.48, 0.185, 0.235]], ...Z(0.95, 1.22));
          for (const q of [-1, 1]) coil(m, "spring", X + q * 0.33, s * (q * d > 0 ? 1.1 : 1.05), 0.225, 0.66, q * d > 0 ? 0.16 : 0.135, q * d > 0 ? 3 : 1, 7);
          block(m, "bogieFrame", X - Math.sign(d) * (r + 0.1) - 0.05, X - Math.sign(d) * (r + 0.1) + 0.05, 0.24, 0.8, ...Z(0.655, 0.86));
        }
        // the air spring on the dropped middle
        const ring = (q: number): Pt[] => ngon(12, q, 0, x, s * 0.98);
        m.prism("rubber", ring(0.27), 0.76, 0.86);
        block(m, "bogieFrame", x - 0.42, x + 0.42, 0.86, top - 0.004, ...Z(0.68, 1.19));
        // the bracket hung from the body, the yaw damper and the upright one
        const br = ([[x - out * 0.62, top], [x - out * 0.18, top], [x - out * 0.32, 0.42], [x - out * 0.48, 0.42]] as Pt[]);
        m.sweep("bogieLight", "z", br, Z(1.2, 1.25)[0], br, Z(1.2, 1.25)[1]);
        m.rod("damper", [x - out * 0.42, 0.52, s * 1.29], [x + out * 0.28, 0.53, s * 1.29], 0.062, 9);
        m.rod("steel", [x + out * 0.28, 0.53, s * 1.29], [x + out * 0.62, 0.54, s * 1.29], 0.035, 6);
        block(m, "bogieFrame", x + out * 0.62 - 0.05, x + out * 0.62 + 0.05, 0.46, 0.66, ...Z(1.12, 1.33));
        m.rod("damper", [x + out * 0.48, 0.6, s * 1.24], [x + out * 0.48, 0.93, s * 1.24], 0.045, 7);
        m.rod("bogieLight", [x - 1.75, 0.915, s * 1.165], [x + 1.75, 0.915, s * 1.165], 0.02, 5);
      }
      block(m, "bogieFrame", x - 0.44, x + 0.44, 0.3, 0.8, -0.93, 0.93);
      for (const e of [-1, 1]) block(m, "bogieFrame", x + e * (wb + 0.55) - 0.05, x + e * (wb + 0.55) + 0.05, 0.62, 0.84, -0.95, 0.95);
    });
    m.scope(motor ? "traction motors" : "brake gear", () => {
      for (const e of [-1, 1]) block(m, "motor", x + e * 0.8 - 0.32, x + e * 0.8 + 0.32, motor ? 0.2 : 0.32, 0.85, -0.6, 0.6);
      block(m, "motor", x - wb - 0.48, x + wb + 0.48, 0.66, top - 0.004, -0.63, 0.63);
    });
  });
}

/** What hangs between the bogies and the car's ends: the frames and tanks, with the brake cocks beside the cab. */
export function underframe471(f: Flank471[], unit: Unit471): void {
  const c = f[0]!.c, len = f[0]!.len, cab = unit !== "trailer";
  const hang = (d0: number, d1: number, y0: number, z: number, mat: string): void => {
    for (const s of [-1, 1]) {
      const ring = ([[0.3, y0], [z - 0.05, y0], [z, y0 + 0.05], [z, 0.948], [0.3, 0.948]] as Pt[]).map(([a, y]): Pt => [s * a, y]);
      c.m.sweep(mat, "x", ring, c.X(len - d1), ring, c.X(len - d0));
    }
  };
  const [p, q] = PIVOTS_471[unit], reach = 1.95;
  if (cab) {
    hang(0.98, p - reach - 0.03, 0.5, 1.24, "underframe");
    // the cocks and their boxes on the car's left, a filter on both
    for (const s of [-1, 1]) {
      block(c.m, "ventGrey", c.X(len - 1.36), c.X(len - 1.12), 0.72, 0.9, ...side(s, 1.24, 1.31));
      block(c.m, "gripRed", c.X(len - 1.27), c.X(len - 1.21), 0.6, 0.7, ...side(s, 1.24, 1.3));
      block(c.m, "stepYellow", c.X(len - 1.18), c.X(len - 1.13), 0.8, 0.84, ...side(s, 1.3, 1.34));
    }
  } else hang(0.18, p - reach + 0.2, 0.55, 1.2, "underframe");
  hang(q + reach - 0.12, len - 0.12, 0.55, 1.2, "underframe");
  // the gear between a bogie and the low floor
  hang(p + reach - 0.02, p + reach + 0.17, 0.55, 1.16, "bogieFrame");
  hang(q - reach - 0.35, q - reach + 0.02, 0.55, 1.16, "bogieFrame");
  // the jacking pads on the foot of the wall
  for (const d of [p + 0.83, q - 0.83]) for (const s of [-1, 1]) block(c.m, "white", c.X(len - d - 0.17), c.X(len - d + 0.17), 0.955, 1.06, ...side(s, 1.39, 1.432));
}

/** The grab rails and steps on the end wall e (+1 the +X one) beside the gangway. */
export function endRails471(c: Coach, len: number, e: number): void {
  const x = c.X(e > 0 ? len : 0), m = c.m;
  for (const z of [-1.24, 1.24]) {
    m.rod("steel", [x + e * 0.055, 1.35, z], [x + e * 0.055, 2.6, z], 0.016, 6);
    for (const y of [1.38, 2.57]) m.rod("steel", [x, y, z], [x + e * 0.055, y, z], 0.014, 5);
    for (const y of [0.55, 0.86]) { const [a, b] = [x, x + e * 0.12].sort((p, q) => p - q) as Pt; block(m, "stepYellow", a, b, y, y + 0.03, ...side(z, 1.0, 1.34)); }
    for (const w of [1.02, 1.32]) { const [a, b] = [x + e * 0.02, x + e * 0.06].sort((p, q) => p - q) as Pt; block(m, "bogieLight", a, b, 0.55, 1.0, ...side(z, w - 0.015, w + 0.015)); }
  }
}
