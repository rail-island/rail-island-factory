// The Karosa city, suburban and intercity buses of the 700 and 900 series from
// vlakosimdb, as two parametric designs: the short rigid buses (B 731, B 732,
// C 734, LC 735, B 931, B 931 E, B 951 E) and the long articulated ones (B 741,
// B 941, B 941 E, B 961). One body each, from the XML's clip outlines; the
// variants differ in front mask, doors and livery, as the native BMPs do.
// See docs/models/buses.md.
//
// The layout is measured in the source's own frame and units -- u, metres from
// the nose, as the vlakosimdb texture columns run (10 pixels a metre) -- and
// carried into the factory's frame (+X forward, nose at the largest x) by
// `Karosa.x`, which also stretches it to the real bus's length.

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import type { Arch, Paint } from "./busBody.ts";
import { BusDraft, type Axle, type BusSpec, type DoorStyle, type PaneStyle } from "./busAssembly.ts";
import { busPalette, mirror, sideSlab } from "./busKit.ts";
import { ngon } from "./meshBuilder.ts";
import { block } from "./vehicleParts.ts";
import type { CabNose } from "./cabNose.ts";
import { drawFaceOn } from "./busFace.ts";
import { KAROSA_JOIN, karosaBumper, karosaFace, karosaFittings, type KarosaEnd } from "./karosaFaces.ts";

type Series = "700" | "900" | "951";
type Livery = "red" | "blue" | "orange";

type Window = readonly [number, number, "v"?];

/** One Karosa: its parameter value, the vlakosimdb folder it is transferred from, and how it differs. */
export interface KarosaVariant {
  value: string;
  title: string;
  /** The vlakosimdb folder, under db/motocar. */
  source: string;
  series: Series;
  livery: Livery;
  /** The doors on the right (kerb) side, [from, to] in u, and a door's leaves when not two. */
  doors: Array<[number, number, number?]>;
  /**
   * The side windows between their pillars, u from and to, "v" with a top-hung vent, as the
   * native sides and the photographs have them; the left side's first is the driver's.
   */
  right: Window[];
  left: Window[];
  /** The B 931's bumpers, grey in its native files (the E's and the 951's are in the livery). */
  greyBumpers?: boolean;
  /** The B 941 E's grey roof (its native left side, z_dec, greys the roof's edge where the B 941's is white). */
  greyRoof?: boolean;
}

export const KAROSA_SHORT: readonly KarosaVariant[] = [
  { value: "b731", title: "B 731", source: "bus_kar_b731", series: "700", livery: "red", doors: [[0.5, 1.5], [5.2, 6.6], [9.3, 10.7]],
    right: [[1.8, 3.44, "v"], [3.56, 5.16], [6.84, 8.44, "v"], [8.56, 9.24]],
    left: [[0.62, 1.36], [1.5, 3.34, "v"], [3.46, 5.24], [5.36, 7.14, "v"], [7.26, 9.04], [9.16, 10.92, "v"]] },
  { value: "b732", title: "B 732", source: "bus_kar_b732", series: "700", livery: "red", doors: [[0.5, 1.5], [5.2, 6.7], [9.4, 10.7]],
    right: [[1.8, 3.44, "v"], [3.56, 5.16], [6.84, 8.44, "v"], [8.56, 9.24]],
    left: [[0.62, 1.36], [1.5, 3.34, "v"], [3.46, 5.24], [5.36, 7.14, "v"], [7.26, 9.04], [9.16, 10.92, "v"]] },
  { value: "c734", title: "C 734", source: "bus_kar_c734#1", series: "700", livery: "blue", doors: [[0.5, 1.5], [6.2, 7.3]],
    right: [[1.8, 3.54], [3.66, 5.34, "v"], [5.46, 6.14], [7.36, 9.04], [9.16, 10.9, "v"]],
    left: [[0.62, 1.36], [1.5, 3.34, "v"], [3.46, 5.24], [5.36, 7.14, "v"], [7.26, 9.04], [9.16, 10.92, "v"]] },
  { value: "lc735", title: "LC 735", source: "bus_kar_lc735#1", series: "700", livery: "orange", doors: [[0.5, 1.5], [9.2, 10.0, 1]],
    right: [[1.8, 3.54], [3.66, 5.34, "v"], [5.46, 7.14], [7.26, 9.08, "v"], [10.1, 10.9]],
    left: [[0.62, 1.36], [1.5, 3.34, "v"], [3.46, 5.24], [5.36, 7.14, "v"], [7.26, 9.04], [9.16, 10.92, "v"]] },
  { value: "b931", title: "B 931", source: "bus_kar_b931", series: "900", livery: "red", doors: [[0.6, 1.6], [5.3, 6.7], [9.4, 10.8]],
    right: [[1.9, 3.54, "v"], [3.66, 5.24], [6.84, 8.5, "v"], [8.62, 9.32]],
    left: [[0.72, 1.46], [1.6, 3.44, "v"], [3.56, 5.34], [5.46, 7.24, "v"], [7.36, 9.14], [9.26, 11.02, "v"]], greyBumpers: true },
  { value: "b931e", title: "B 931 E", source: "bus_kar_b931e", series: "900", livery: "red", doors: [[0.6, 1.6], [5.3, 6.7], [9.4, 10.8]],
    right: [[1.9, 3.54, "v"], [3.66, 5.24, "v"], [6.84, 8.5], [8.62, 9.32]],
    left: [[0.72, 1.46], [1.6, 3.44, "v"], [3.56, 5.34], [5.46, 7.24, "v"], [7.36, 9.14], [9.26, 11.02, "v"]] },
  { value: "b951e", title: "B 951 E", source: "bus_kar_b951e", series: "951", livery: "red", doors: [[0.6, 1.6], [5.3, 6.7], [9.4, 10.8]],
    right: [[1.9, 3.54, "v"], [3.66, 5.24], [6.84, 8.5, "v"], [8.62, 9.32]],
    left: [[0.72, 1.46], [1.6, 3.44, "v"], [3.56, 5.34], [5.46, 7.24, "v"], [7.36, 9.14], [9.26, 11.02, "v"]] },
];

export const KAROSA_LONG: readonly KarosaVariant[] = [
  { value: "b741", title: "B 741", source: "bus_kar_b741", series: "700", livery: "red", doors: [[0.6, 1.6], [5.3, 6.7], [12.0, 13.4], [15.4, 16.58]],
    right: [[1.85, 3.54, "v"], [3.66, 5.24], [6.8, 8.54, "v"], [8.66, 9.6], [13.5, 15.3], [16.7, 17.18]],
    left: [[0.72, 1.46], [1.6, 3.34], [3.46, 5.14, "v"], [5.26, 6.94], [7.06, 8.74, "v"], [8.86, 9.6], [11.75, 13.44, "v"], [13.56, 15.24, "v"], [15.36, 17.15, "v"]] },
  { value: "b941", title: "B 941", source: "bus_kar_b941", series: "900", livery: "red", doors: [[0.5, 1.6], [5.2, 6.7], [11.9, 13.4], [15.3, 16.6]],
    right: [[1.75, 3.44], [3.56, 5.14, "v"], [6.8, 8.4, "v"], [8.52, 9.5], [13.5, 15.2, "v"], [16.7, 17.15]],
    left: [[0.62, 1.36], [1.5, 3.24], [3.36, 5.04, "v"], [5.16, 6.84], [6.96, 8.54, "v"], [8.66, 9.5], [11.65, 13.4, "v"], [13.52, 15.2], [15.32, 17.1, "v"]] },
  { value: "b941e", title: "B 941 E", source: "bus_kar_b941e", series: "900", livery: "red", doors: [[0.5, 1.6], [5.2, 6.7], [11.9, 13.4], [15.3, 16.6]],
    right: [[1.75, 3.44], [3.56, 5.14, "v"], [6.8, 8.4, "v"], [8.52, 9.5], [13.5, 15.2, "v"], [16.7, 17.15]],
    left: [[0.62, 1.36], [1.5, 3.24], [3.36, 5.04, "v"], [5.16, 6.84], [6.96, 8.54, "v"], [8.66, 9.5], [11.65, 13.4, "v"], [13.52, 15.2], [15.32, 17.1, "v"]], greyRoof: true },
  { value: "b961", title: "B 961", source: "bus_kar_b961", series: "951", livery: "red", doors: [[0.5, 1.6], [5.2, 6.7], [11.9, 13.4], [15.3, 16.6]],
    right: [[1.75, 3.44], [3.56, 5.14, "v"], [6.8, 8.4, "v"], [8.52, 9.5], [13.5, 15.2, "v"], [16.7, 17.15]],
    left: [[0.62, 1.36], [1.5, 3.24], [3.36, 5.04, "v"], [5.16, 6.84], [6.96, 8.54, "v"], [8.66, 9.5], [11.65, 13.4], [13.52, 15.2, "v"], [15.32, 17.0, "v"], [17.08, 17.42]] },
];

const variantParam = (variants: readonly KarosaVariant[], def: string): ParamSpec => ({
  name: "variant",
  title: "Variant",
  default: def,
  values: variants.map((v) => ({ value: v.value, title: v.title })),
});

export const KAROSA_SHORT_PARAMS: readonly ParamSpec[] = [variantParam(KAROSA_SHORT, "b731")];
export const KAROSA_LONG_PARAMS: readonly ParamSpec[] = [variantParam(KAROSA_LONG, "b741")];

/** The livery colours, the native BMPs' toned down to paint. */
const LIVERY: Record<Livery, { stripe: string; rub: string }> = {
  red: { stripe: "#d3252b", rub: "#8e2a2e" },
  blue: { stripe: "#1d4fae", rub: "#14246b" },
  orange: { stripe: "#ef7f1a", rub: "#a9aaa8" },
};

/**
 * The body's measurements in u (the source's metres from the nose). Short: one
 * body from 0.1 to 11.5; long: two from 0.2 to 9.7 and 11.6 to 17.9.
 */
interface Frame {
  /** Source u of the nose and the tail. */
  nose: number;
  tail: number;
  /** Real length over the body (m), which `x` stretches the source to. */
  length: number;
  /** The rigid bodies in u, front first. */
  bodies: Array<[number, number]>;
  /** The axles, front first, at their real distance from the nose (m). */
  axles: Array<{ at: number; dual: boolean; drive?: boolean }>;
}

// Real lengths, overhangs and wheelbases (cs.wikipedia, assets/karosa-*/SOURCES.md):
// the 700s 2.29 + 5.60 + 3.085 m, the 900s 2.355 + 5.60 m and a longer tail; the
// articulated ones 6.27 m more from the middle to the driven rear axle (pushers).
const AXLES_SHORT = (front: number): Frame["axles"] => [{ at: front, dual: false }, { at: front + 5.6, dual: true, drive: true }];
const AXLES_LONG = (front: number): Frame["axles"] => [{ at: front, dual: false }, { at: front + 5.6, dual: true }, { at: front + 11.87, dual: true, drive: true }];

const FRAMES: Record<string, Frame> = {
  short700: { nose: 0.1, tail: 11.5, length: 10.975, bodies: [[0.1, 11.5]], axles: AXLES_SHORT(2.29) },
  short900: { nose: 0.1, tail: 11.7, length: 11.345, bodies: [[0.1, 11.7]], axles: AXLES_SHORT(2.355) },
  short951: { nose: 0.1, tail: 11.7, length: 11.32, bodies: [[0.1, 11.7]], axles: AXLES_SHORT(2.355) },
  long700: { nose: 0.2, tail: 17.9, length: 17.355, bodies: [[0.2, 9.7], [11.6, 17.9]], axles: AXLES_LONG(2.29) },
  long900: { nose: 0.0, tail: 18.0, length: 17.615, bodies: [[0.0, 9.6], [11.5, 18.0]], axles: AXLES_LONG(2.355) },
  long951: { nose: 0.0, tail: 17.9, length: 17.59, bodies: [[0.0, 9.6], [11.5, 17.9]], axles: AXLES_LONG(2.355) },
};

/** Body half width (m) and the height of the belt, eave and roof crown. */
const HW = 1.25;
const BOTTOM = 0.3;
const BELT = 1.5;
const EAVE = 2.9;
const ROOF = 3.1; // the XML's crown; the hatches bring it to the quoted 3.165 m
const WHEEL_R = 0.52;
/** The roof's edge, rounded from the eave over to the crown's slope (the XML's single chamfer, smoothed). */
const ROOF_EDGE: Array<[number, number]> = [[HW - 0.05, EAVE], [HW - 0.07, 2.955], [HW - 0.12, 2.995], [HW - 0.2, 3.025]];

/** The source-to-factory mapping of one family. */
class Karosa {
  readonly k: number;
  constructor(readonly f: Frame) {
    this.k = f.length / (f.tail - f.nose);
  }
  /** Factory x of source u: the tail at x = 0, the nose at x = length. */
  x(u: number): number {
    return (this.f.tail - u) * this.k;
  }
}

export function karosaBus(variant: KarosaVariant, long: boolean): MeshBuilder {
  const { draft, spec } = karosaDraft(variant, long, true);
  return draft.build(spec);
}

/** The Karosa's distant model (lodRoad.ts busLod), from the same description. */
export function karosaBusLod(variant: KarosaVariant, long: boolean): MeshBuilder {
  const { draft, spec } = karosaDraft(variant, long, false);
  return draft.buildLod(spec);
}

/** The draft of one Karosa: its fittings, and the shell and running gear to build it with; with `faces` the shell stops where the curved ends (karosaFaces.ts) take over. */
function karosaDraft(variant: KarosaVariant, long: boolean, faces: boolean): { draft: BusDraft; spec: Omit<BusSpec, "fittings"> } {
  const K = new Karosa(FRAMES[`${long ? "long" : "short"}${variant.series}`]!);
  const x = (u: number): number => K.x(u);
  const nose = x(K.f.nose);
  const tail = x(K.f.tail);
  const liv = LIVERY[variant.livery];
  const series = variant.series;

  const section: Array<[number, number]> = [
    [-HW, BOTTOM], [HW, BOTTOM], [HW, BELT], ...ROOF_EDGE, [0, ROOF], ...ROOF_EDGE.map(([z, y]): [number, number] => [-z, y]).reverse(), [-HW, BELT],
  ];
  const joins = { front: KAROSA_JOIN.front[series === "700" ? "700" : "900"], rear: KAROSA_JOIN.rear[series === "700" ? "700" : "900"] };
  // side elevation: an upright lower nose, the windscreen raked back to the roof; the tail
  // upright to the belt, then leaning in. The detailed model's ends are the curved faces'.
  const side: Array<[number, number]> = faces ? [
    ...joins.front.map(([y, d]): [number, number] => [nose - d, y]),
    ...[...joins.rear].reverse().map(([y, d]): [number, number] => [tail + d, y]),
  ] : [
    [nose, BOTTOM], [nose, 1.55], [nose - 0.17, EAVE], [nose - (series === "700" ? 0.35 : 0.6), ROOF],
    [tail + 0.5, ROOF], [tail + 0.25, EAVE], [tail, 1.45], [tail, BOTTOM],
  ];
  const plan: Array<[number, number]> = [[tail, -HW], [nose, -HW], [nose, HW], [tail, HW]];

  const stripe = "stripe";
  const bumper = variant.greyBumpers ? "bumperGrey" : stripe;
  const at951 = series === "951";
  // the front corners' paint is the face's: beside it the side stays white under the belt
  const corner = nose - joins.front[0]![1] - 0.03;
  const all = { x0: tail - 1, x1: nose + 1 };
  const paint: Paint[] = [
    // the window line in black: bonded glass (the 951s) or painted pillars (the coach and the suburban)
    ...(at951 ? [{ x0: tail + 0.62, x1: nose + 1, y0: 1.74, y1: 2.84, mat: "frame" }] : []),
    ...(variant.value === "c734" || variant.value === "lc735" ? [{ x0: x(10.98), x1: nose + 1, y0: 1.74, y1: 2.86, mat: "frame" }] : []),
    { ...all, y0: 1.4, y1: 1.7, mat: stripe },
    { ...all, y0: 0.8, y1: 0.9, mat: "rub" },
    { ...all, y0: BOTTOM, y1: 0.8, mat: stripe },
    ...(faces ? [] : [
      ...(series === "700"
        ? [{ x0: nose - 0.12, x1: nose + 1, y0: 0.98, y1: 1.42, mat: stripe }, { x0: nose - 0.12, x1: nose + 1, y0: 0.62, y1: 0.98, mat: "maskBlack" }, { x0: nose - 0.12, x1: nose + 1, y0: 1.42, y1: 1.7, mat: "body" }]
        : [{ x0: nose - 0.12, x1: nose + 1, y0: 0.9, y1: 1.4, mat: "body" }, { x0: nose - 0.12, x1: nose + 1, y0: BOTTOM, y1: 0.9, mat: bumper }]),
    ]),
    // ahead of the front axle the skirt is only as high as the bumper (the native left sides)
    ...(series === "700" ? [{ x0: x(K.f.nose + 1.5), x1: nose - 0.12, y0: 0.6, y1: 0.9, mat: "body" }] : []),
    ...(faces ? [{ x0: corner, x1: nose + 1, y0: 0.6, y1: 1.55, mat: "body" }] : []),
    { x0: tail - 1, x1: tail + 0.42, y0: 1.4, y1: 1.93, mat: stripe },
    ...(faces ? [] : [{ x0: tail - 1, x1: tail + 0.1, y0: 0.56, y1: 1.4, mat: "body" }]),
    ...(variant.greyRoof ? [{ ...all, y0: 2.95, y1: ROOF + 1, mat: "roofGrey" }] : []),
  ];
  const axles: Axle[] = K.f.axles.map((a, i) => ({ x: nose - a.at, dual: a.dual, steer: i === 0, drive: a.drive ?? false }));
  const arches: Arch[] = axles.map((a) => ({ x: a.x, half: a.steer ? 0.62 : 0.6, side: 0.72, top: 1.14 }));
  const bodies: Array<[number, number]> = K.f.bodies.map(([u0, u1]) => [x(u1), x(u0)]);

  // the end fittings wrap round the plan's corners (busKit.ts BusFrame.plan)
  const draft = new BusDraft({ section, side, plan });
  const frame = draft.frame;
  const m = (): MeshBuilder => draft.m;
  const fit = (group: string, at: number, draw: () => void): void => draft.fit(group, at, draw);

  // --- glazing and doors ------------------------------------------------------------
  // (native BMPs: glass 1.9..2.7 m in a dark surround 1.8..2.8 m, the upper part a
  // top-hung vent; photographs: two-leaf folding doors, glazed in two panes)
  const PANE: PaneStyle = at951 ? { glass: [1.79, 2.79], inset: 0.02, round: 0.03 } : { glass: [1.86, 2.75], surround: [1.8, 2.8], inset: 0.05, round: 0.07 };
  // the front door's leaves are glazed to the knee, the others above the belt only; the leaves white
  const FRONT: DoorStyle = { bottom: BOTTOM + 0.08, top: 2.72, leafMat: "body", panes: [[1.58, 2.62], [0.92, 1.5]], surround: "frame", leaves: 2, ...(at951 ? { bands: [[1.52, 2.72, "frame"]] as const } : {}) };
  const DOOR: DoorStyle = { ...FRONT, panes: [[1.48, 2.62]] };
  const bodyRanges = K.f.bodies;
  for (const [s, list] of [[1, variant.right], [-1, variant.left]] as const) for (const [u0, u1, vent] of list) {
    const [x0, x1] = [x(u1), x(u0)];
    draft.pane(s, x0, x1, PANE);
    if (vent) fit(s > 0 ? "right vents" : "left vents", (x0 + x1) / 2, () => {
      // the hopper over the pane: its rail and two posts, in bare metal
      const [a, b] = [x0 + PANE.inset!, x1 - PANE.inset!];
      const top = PANE.glass[1];
      sideSlab(m(), "ventBar", frame, s, a, b, 2.42, 2.45, 0.03);
      for (const t of [0.24, 0.76]) sideSlab(m(), "ventBar", frame, s, a + (b - a) * t - 0.013, a + (b - a) * t + 0.013, 2.45, top - 0.01, 0.028);
    });
  }
  variant.doors.forEach(([d0, d1, leaves], i) => draft.door(x(d1), x(d0), i === 0 ? FRONT : DOOR, 1, leaves));

  // from afar the doors behind the front one are white below their glass
  if (!faces) for (const d of draft.lod.doors.slice(1)) d.y[0] = 1.6;

  // --- the ends (karosaFaces.ts) ----------------------------------------------------
  const end: KarosaEnd = { value: variant.value, series, bumper };
  draft.glaze(1, series === "700" ? -1.1 : -1.18, series === "700" ? 1.1 : 1.18, 1.6, 2.84);
  if (series === "700") draft.glaze(-1, -1.12, 1.12, 1.92, 2.84);
  else draft.glaze(-1, -0.875, 0.875, 2.13, 2.8);
  draft.endPaint(1, BOTTOM, series === "700" ? 0.6 : 0.9, bumper);
  draft.endPaint(-1, BOTTOM, 0.56, bumper);
  if (faces) for (const e of [1, -1] as const) {
    const tip = e > 0 ? nose : tail;
    fit(e > 0 ? "front" : "rear", tip, () => {
      let skin: CabNose | undefined;
      const f = karosaFace(end, e);
      // the skin is part of the shell; what stands on it is drawn after it
      m().scope("shell", () => drawFaceOn(m(), { ...f, face: { ...f.face, fittings: (_, n) => { skin = n; } } }, e, tip, section));
      karosaFittings(m(), skin!, end, e);
      if (series !== "700") return;
      if (e > 0) return m().scope("bumper", () => karosaBumper(m(), nose, end));
      block(m(), bumper, tail - 0.07, tail + 0.11, 0.33, 0.56, -1.262, 1.262);
      // round reflectors on the bumper
      for (const s of [-1, 1]) {
        m().sweep("reflector", "x", ngon(10, 0.05, 0, s * 1.05, 0.445), tail - 0.085, ngon(10, 0.05, 0, s * 1.05, 0.445), tail - 0.06);
        // rubber end caps on the interurban and the articulated bus only (their photographs)
        if (variant.value === "lc735" || variant.value === "b741") block(m(), "rubber", tail - 0.08, tail + 0.03, 0.32, 0.57, ...(s > 0 ? [1.18, 1.272] : [-1.272, -1.18]) as [number, number]);
      }
    });
  }
  const lastDoor = Math.min(...variant.doors.map(([, d1]) => x(d1)));
  // the engine room's vents under the rear corners' windows, the trim line below them
  const vent = series === "700" ? tail + 0.15 : tail + 0.4;
  for (const s of [-1, 1]) fit("engine vents", vent, () => {
    sideSlab(m(), "frame", frame, s, vent, vent + 0.27, 1.5, 1.86, 0.012);
    for (let i = 0; i < 4; i++) sideSlab(m(), "ventBar", frame, s, vent + 0.03, vent + 0.24, 1.56 + i * 0.075, 1.575 + i * 0.075, 0.018);
    const to = s > 0 ? Math.min(tail + 1.0, lastDoor - 0.06) : tail + 1.0;
    sideSlab(m(), "frame", frame, s, vent - 0.02, to, 1.39, 1.43, 0.014);
  });
  // the trim lines of the locker under the driver's window
  fit("driver's locker", x(K.f.nose + 0.8), () => {
    for (const y of [1.34, 0.92]) sideSlab(m(), "frame", frame, -1, x(K.f.nose + 1.35), x(K.f.nose + 0.52), y, y + 0.05, 0.014);
  });
  // the side indicators behind the front door
  for (const s of [-1, 1]) fit("side indicators", x(K.f.nose + 1.75), () => sideSlab(m(), "lampAmber", frame, s, x(K.f.nose + 1.85), x(K.f.nose + 1.7), 1.24, 1.3, 0.03));
  // the route in the first window behind the front door
  if (variant.value !== "c734" && variant.value !== "lc735") fit("side route display", x(variant.right[0]![0] + 0.5), () => {
    const x1 = x(variant.right[0]![0]) - 0.1;
    sideSlab(m(), "sign", frame, 1, x1 - 0.7, x1, 2.47, 2.7, 0.034);
    sideSlab(m(), "signText", frame, 1, x1 - 0.62, x1 - 0.1, 2.55, 2.62, 0.038);
  });
  // the engine's side grille, low on the right behind the last door: a wide one on the
  // articulated buses, a tall louvre at the corner on the short 900s, a low one on the 700s
  const [ga, gb, gy, gn] = long ? [0.55, 1.6, 0.42, 9] : series === "700" ? [0.2, 1.1, 0.42, 6] : [0.38, 0.82, 0.62, 10];
  const [g0, g1] = [tail + ga, Math.min(tail + gb, lastDoor - 0.08)];
  fit("engine grille", (g0 + g1) / 2, () => {
    for (let i = 0; i < gn; i++) sideSlab(m(), "grille", frame, 1, g0, g1, gy + i * 0.075, gy + 0.03 + i * 0.075, 0.012);
  });

  // --- roof, mirrors, markers -------------------------------------------------------
  // (the XML's roof boxes; the 951 and 961 carry an air-conditioning pod at the front instead of the first)
  if (series === "951") {
    draft.roofItem(x(1.75), x(0.75), -0.5, 0.5, ROOF - 0.04, 3.32, "roofHatch");
    fit("roof", x(1.25), () => {
      // a low pod with cut corners, wider at its waist
      const pod = (k: number): Array<[number, number]> => {
        const [cx, a, b, c] = [x(1.25), 0.5 * k, 0.55 * k, 0.17];
        return [[cx + a - c, b], [cx + a, b - c], [cx + a, c - b], [cx + a - c, -b], [cx - a + c, -b], [cx - a, c - b], [cx - a, b - c], [cx - a + c, b]];
      };
      m().prism("roofHatch", pod(0.9), ROOF - 0.05, 3.15);
      m().prism("roofHatch", pod(1), 3.14, 3.26);
      m().cap("roofHatch", pod(1), 3.14, false);
      m().prism("roofHatch", pod(0.84), 3.25, 3.32);
    });
  }
  for (const [u0, u1, h] of [[1.0, 1.4, 0.065], [3.4, 3.9, 0.065], [6.2, 6.8, 0.065], [8.7, 9.3, 0.065], [10.3, 10.9, 0.065], [12.4, 13.0, 0.065], [15.1, 15.7, 0.065]] as const) {
    if (series === "951" && u0 < 2) continue;
    if (u1 > K.f.tail - 0.4) continue;
    if (bodyRanges.every(([b0, b1]) => u0 < b0 + 0.2 || u1 > b1 - 0.2)) continue;
    draft.roofItem(x(u1), x(u0), -0.4, 0.4, ROOF - 0.04, ROOF + h, "roofHatch");
    fit("roof hatches", x((u0 + u1) / 2), () => {
      // a frame on the roof, the lid raised on it
      block(m(), "roofHatch", x(u1) - 0.03, x(u0) + 0.03, ROOF - 0.05, ROOF + 0.025, -0.43, 0.43);
      block(m(), "roofHatch", x(u1), x(u0), ROOF - 0.04, ROOF + h, -0.4, 0.4);
    });
  }
  // the rain gutter along each side, between the windows' surrounds and the eave: one
  // per body, so an articulated Karosa's stays on its section when it bends
  for (const [b0, b1] of bodyRanges) {
    const [u0, u1] = [b0 === K.f.nose ? b0 + 0.5 : b0 + 0.02, b1 === K.f.tail ? b1 - (series === "700" ? 0.4 : 0.6) : b1 - 0.02];
    for (const s of [-1, 1]) fit(s > 0 ? "right gutter" : "left gutter", x((u0 + u1) / 2), () => sideSlab(m(), "frame", frame, s, x(u1), x(u0), 2.835, 2.86, 0.012));
  }
  fit("mirrors", nose, () => {
    for (const s of [-1, 1]) mirror(m(), frame, s, nose, s > 0 || series !== "700" ? 2.74 : 2.2, { h: 0.46, w: 0.19, drop: 0.06 });
  });

  return { draft, spec: {
    palette: busPalette({
      body: "#f4f4f1",
      stripe: liv.stripe,
      rub: liv.rub,
      maskGrey: "#474a50",
      meshBar: "#4b4e53",
      trim: "#c3c7cb",
      trimGrey: "#9a9da0",
      ventBar: "#8b9095",
      seam: "#a5a6a4",
      blind: "#f1efe6",
      signText: "#cfe04c",
      fogGlass: "#dfe4e6",
      maskBlack: "#1d1e21",
      roofHatch: "#d9dbdb",
      bumperGrey: "#808285",
      roofGrey: "#a7aaad",
      ...(long ? { bellows: series === "700" ? "#807a74" : series === "900" ? "#94979a" : "#5f5a57" } : {}),
      roofCap: variant.greyRoof ? "#a7aaad" : "#f4f4f1",
    }),
    section, side, plan, base: "body", paint, arches, bodies,
    axles, wheelRadius: WHEEL_R,
    tyres: { single: [0.94, 1.2], inner: [0.62, 0.9], outer: [0.93, 1.21] },
    bellows: { profile: [[-1.18, 0.42], [1.18, 0.42], [1.18, 2.7], [1.05, 2.92], [0, 2.98], [-1.05, 2.92], [-1.18, 2.7]], folds: 9, depth: 0.05 },
    hingeY: 0.6,
    detail: true,
    displays: false,
    maxSteerDeg: 50,
    maxBendDeg: 50,
  } };
}

export function karosaShort(params?: ParamValues): MeshBuilder {
  const { variant } = resolveParams(KAROSA_SHORT_PARAMS, params);
  return karosaBus(KAROSA_SHORT.find((v) => v.value === variant)!, false);
}

export function karosaLong(params?: ParamValues): MeshBuilder {
  const { variant } = resolveParams(KAROSA_LONG_PARAMS, params);
  return karosaBus(KAROSA_LONG.find((v) => v.value === variant)!, true);
}


export function karosaShortLod(params?: ParamValues): MeshBuilder {
  const { variant } = resolveParams(KAROSA_SHORT_PARAMS, params);
  return karosaBusLod(KAROSA_SHORT.find((v) => v.value === variant)!, false);
}

export function karosaLongLod(params?: ParamValues): MeshBuilder {
  const { variant } = resolveParams(KAROSA_LONG_PARAMS, params);
  return karosaBusLod(KAROSA_LONG.find((v) => v.value === variant)!, true);
}
