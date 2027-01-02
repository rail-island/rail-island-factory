// The CSD coaches, reconstructed from the native JT7 XML and BMPs in
// assets/csd-<name>/native (vlakosimdb db/train/coach/csd_<name>). Bodies follow
// the XML alongx/alongy/alongz profiles; windows, doors, paint bands and end
// fittings follow boxes measured on the original BMPs at 0.1 m a pixel (see
// assets/csd-<name>/native/landmarks.json). Source x runs along the coach from
// 0 and the Factory model is centred between the buffer heads. No runtime
// textures and no sibling-database dependency. See docs/models/csd-coaches.md.

import { ngon } from "./meshBuilder.ts";
import { block, side } from "./vehicleParts.ts";
import { Coach, px, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { BALM_NUMBER, csdBalm } from "./csdBalm.ts";
import { BAM_NUMBER, csdBam } from "./csdBam.ts";
import { csdBdmtee } from "./csdBdmtee.ts";
import { BE31_NUMBER, csdBe31 } from "./csdBe31.ts";
import { BI20_NUMBER, csdBi20 } from "./csdBi20.ts";
import { csdDsk, DSK_NUMBER } from "./csdDsk.ts";
import { csdClassicGreenCoach } from "./csdGreenCoach.ts";
import type { DoorMotion } from "./doors.ts";
import { type CatalogFields, type ParamSpec } from "./design.ts";

export { csdBalm, csdClassicGreenCoach, csdBam, csdBdmtee, csdBe31, csdBi20, csdDsk };

/** The game-catalog fields of the coaches: rail vehicles in their own pool. */
export const COACH_CATALOG: CatalogFields = {
  category: "Rail vehicles",
  group: "coach",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

/**
 * The running number each coach carries under "CSD" (C with a caron) on both sides, and where it
 * came from. UIC numbers (12 digits) carry a check digit; the older national
 * numbers (class, district digit, serial) do not. See docs/models/csd-coaches.md.
 */
export const RUNNING_NUMBERS = {
  classA: { number: "51 54 19-41 068-0", source: "Commons description of photo-a-51-54-19-41-068-0-side-praha-2009.jpg (not legible in the photo)" },
  classB: { number: "51 54 20-41 322-8", source: "legible on photo-rd-250817-stanice-mseno-vlak-kzc-2.jpg, a preserved Ba in this very livery" },
  balm: BALM_NUMBER,
  bam: BAM_NUMBER,
  bdmtee: { number: "50 54 22-44 268-9", source: "legible on photo-bdmtee-50-54-22-44-268-9-side-brno-2009.jpg (a later Bdmtee275 rebuild of the type)" },
  be31: BE31_NUMBER,
  bi20: BI20_NUMBER,
  dsk: DSK_NUMBER,
} as const;

/** The UIC check digit of a 12-digit coach number's first 11 digits (weights 2, 1, 2, ... from the right; digit sums). */
export function uicCheckDigit(number: string): number {
  const d = [...number.replace(/\D/g, "")].slice(0, 11).map(Number);
  const sum = d.reverse().reduce((a, x, i) => a + (i % 2 === 0 ? Math.floor((2 * x) / 10) + ((2 * x) % 10) : x), 0);
  return (10 - (sum % 10)) % 10;
}

/** The railway's lettering, "CSD" with a caron on the C. */
export const CSD = "\u010cSD";

export type PxBox = [number, number, number, number];

/** A front-view box (native pixels on a 3 m wide end canvas) as z across, y up. */
export const fpx = (b: PxBox, h: number): Box => px(b, h, -1.5);
/** The same box seen from the other end: mirrored across. */
export const mirror = (b: Box): Box => ({ x0: -b.x1, y0: b.y0, x1: -b.x0, y1: b.y1 });
export const sides = [1, -1] as const;
export const sideName = (s: number) => (s > 0 ? "right side" : "left side");
export const endName = (e: number) => (e > 0 ? "front end" : "rear end");

export type SideWork = (s: number) => void;

/** Runs every piece of side work on both sides, each side in one scope. */
export function onSides(c: Coach, ...work: SideWork[]): void {
  for (const s of sides) c.m.scope(sideName(s), () => work.forEach((w) => w(s)));
}

/** A list of framed windows on a side of `v`. */
export function windows(c: Coach, v: Volume, h: number, list: Array<PxBox | [PxBox, string]>, opts: { frame?: string; fw?: number; sash?: (b: Box) => number | undefined } = {}): SideWork {
  return (s) =>
    list.forEach((w, i) => {
      const [b, glass] = typeof w[0] === "number" ? [w as PxBox, "glass"] : (w as [PxBox, string]);
      const box = px(b, h);
      c.m.scope(`window ${i + 1}`, () => c.window(v, s, box, { ...opts, glass, sash: opts.sash?.(box) }));
    });
}

/** Doors on a side of `v`: the leaf box and its windows; with `opens` they open, the windows riding on the leaves (doors.ts). */
export function doors(
  c: Coach,
  v: Volume,
  h: number,
  list: Array<{ box: PxBox; glass: PxBox[] }>,
  paint: string,
  opts: { frame?: string; fw?: number; opens?: DoorMotion | ((i: number) => DoorMotion); extra?: (s: number, i: number) => void } = {},
): SideWork {
  const { opens, extra, ...win } = opts;
  return (s) =>
    list.forEach((d, i) =>
      c.m.scope(`door ${i + 1}`, () => {
        const pane = (b: Box) => c.window(v, s, b, { ...win, fw: win.fw ?? 0.05 });
        if (opens) {
          c.door(v, s, px(d.box, h), paint, {
            opens: typeof opens === "function" ? opens(i) : opens,
            leafWork: (clip) => {
              d.glass.forEach((g, k) => {
                const b = clip(px(g, h));
                if (b) c.m.scope(`window ${k + 1}`, () => pane(b));
              });
              // what else the (single) leaf carries: a class numeral
              extra?.(s, i);
            },
          });
          return;
        }
        c.door(v, s, px(d.box, h), paint);
        d.glass.forEach((g, k) => c.m.scope(`window ${k + 1}`, () => pane(px(g, h))));
      }),
    );
}

/**
 * Marks the doorways of `list` on both sides of `v` (`Volume.openings`), before it
 * is drawn: the doors that open, so an open one shows the car's interior and a
 * leaf that turns inward stays in sight (doors.ts).
 */
export function doorways(c: Coach, v: Volume, h: number, list: Array<{ box: PxBox }>, seam?: number): void {
  v.openings = [...(v.openings ?? []), ...sides.flatMap((s) => list.map((d) => c.doorOpening(s, px(d.box, h), seam)))];
}

/** A round lamp on end e at front-view centre (z, y): a housing and a lens. */
export function lamp(c: Coach, v: Volume, e: number, z: number, y: number, r: number, lens: string): void {
  const xEnd = c.X(e > 0 ? v.plan[v.plan.length - 1]![0] : v.plan[0]![0]);
  const housing = ngon(12, r * 1.25, 0, z, y);
  c.m.sweep("underframe", "x", housing, xEnd, housing, xEnd + e * 0.05);
  const glass = ngon(12, r, 0, z, y);
  c.m.sweep(lens, "x", glass, xEnd + e * 0.05, glass, xEnd + e * 0.07);
}

/** A headstock below the body end: the beam the buffers and coupling hang on. */
export function headstock(c: Coach, e: number, x: number, y0: number, y1: number, half: number): void {
  const [a, b] = [c.X(x) + e * 0.03, c.X(x) - e * 0.25].sort((p, q) => p - q) as [number, number];
  block(c.m, "underframe", a, b, y0, y1, -half, half);
}

/** A UIC gangway: the rubber U-frame from the end wall out to `face`. */
export function gangway(c: Coach, e: number, wall: number, face: number, h: number): void {
  const [a, b] = [c.X(wall) - e * 0.02, c.X(face)].sort((p, q) => p - q) as [number, number];
  const fr = fpx([7, 17, 23, 37], h);
  for (const z of [-1, 1]) block(c.m, "rubber", a, b, fr.y0, fr.y1 - 0.2, ...side(z, 0.62, 0.8));
  block(c.m, "rubber", a, b, fr.y1 - 0.2, fr.y1, -0.8, 0.8);
}

export function roofVents(c: Coach, list: Array<[number, number]>, y0: number, y1: number, half: number, mat = "roof"): void {
  c.m.scope("roof vents", () => {
    for (const [a, b] of list) {
      const q: Pt[] = [[-half, y0], [half, y0], [half * 0.6, y1], [-half * 0.6, y1]];
      c.m.sweep(mat, "x", q, c.X(a), q, c.X(b));
    }
  });
}

// --- the Y-type coaches A and B (24.5 m), drawn by csdGreenCoach.ts -------------

export const Y_SECTION: Pt[] = [[1.5, 0.9], [-1.5, 0.9], [-1.5, 3.2], [-1.3, 3.6], [-1, 3.9], [-0.6, 4.1], [0, 4.2], [0.6, 4.1], [1, 3.9], [1.3, 3.6], [1.5, 3.2]];

/** The classic green Y-type coach's one parameter: the 1st class A or the 2nd class B. */
export const CLASSIC_GREEN_PARAMS: readonly ParamSpec[] = [
  {
    name: "variant",
    title: "Variant",
    default: "classA",
    values: [
      { value: "classA", title: "Class A" },
      { value: "classB", title: "Class B" },
    ],
  },
];

/** The coach designs: ids, titles, builders, parameters, reference folders. */
export const CSD_COACHES = [
  { id: "proc-vehicle-csd-classic-green-coach", game: { weight: 40, power: 0, maxspeed: 140, accel: null }, title: "CSD Classic Green Coach", folder: "csd-classic-green", build: csdClassicGreenCoach, params: CLASSIC_GREEN_PARAMS },
  { id: "proc-vehicle-csd-balm", game: { weight: 29, power: 0, maxspeed: 120, accel: null }, title: "CSD Balm", folder: "csd-balm", build: csdBalm },
  { id: "proc-vehicle-csd-bam", game: { weight: 30, power: 0, maxspeed: 100, accel: null }, title: "CSD Bam", folder: "csd-bam", build: csdBam },
  { id: "proc-vehicle-csd-bdmtee", game: { weight: 46, power: 0, maxspeed: 160, accel: null }, title: "CSD Bdmtee", folder: "csd-bdmtee", build: csdBdmtee },
  { id: "proc-vehicle-csd-be31", game: { weight: 20, power: 0, maxspeed: 80, accel: null }, title: "CSD Be31", folder: "csd-be31", build: csdBe31 },
  { id: "proc-vehicle-csd-bi20", game: { weight: 10, power: 0, maxspeed: 80, accel: null }, title: "CSD Bi20", folder: "csd-bi20", build: csdBi20 },
  { id: "proc-vehicle-csd-dsk", game: { weight: 10, power: 0, maxspeed: 80, accel: null }, title: "CSD Dsk", folder: "csd-dsk", build: csdDsk },
] as const;
