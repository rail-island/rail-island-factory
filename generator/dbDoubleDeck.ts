// The DB Regio double-deck coach "Dosto 94" (Waggonbau Goerlitz, 1994-1997, red DB
// Regio livery): one parametric design, `variant` firstClass (DABpza 756, the upper
// deck 1st class), secondClass (DBpza 751) and drivingTrailer (DABpbzfa 762 with the
// raked cab the classes 761 and 762 share). The layout along the coach is the
// vlakosimdb drawing's (db_ds_re1, db_ds_re2, db_ds_re2_s), confirmed to 0.1 m by a
// projective fit of the photographs; heights, section, paint, doors, windows and both
// ends are the photographs' (docs/models/german-coaches.md). The ends are
// dbDostoFace.ts, the fittings dbDostoParts.ts. Source x runs from the low-x buffer
// heads (0) to 26.8, to 27.2 at the cab.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { block, side } from "./vehicleParts.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { sideName, sides } from "./csdCoaches.ts";
import { doubleDeckLod } from "./lodTrams.ts";
import { dbLogo, type PxBox } from "./germanCoachParts.ts";
import { bicycle, boxPoly, framedWindow, goerlitz8, longLight, outline, patch } from "./dbDostoParts.ts";
import { CAB_JOIN, drawDostoCab, drawDostoEnd, END_JOIN, PAINT } from "./dbDostoFace.ts";

export type DostoVariant = "firstClass" | "secondClass" | "drivingTrailer";

export const DOSTO_PARAMS: readonly ParamSpec[] = [
  {
    name: "variant",
    title: "Variant",
    default: "secondClass",
    values: [
      { value: "firstClass", title: "1st/2nd class" },
      { value: "secondClass", title: "2nd class" },
      { value: "drivingTrailer", title: "Driving trailer" },
    ],
  },
];

/** Running numbers (UIC, check digit valid). */
export const DOSTO_NUMBERS: Record<DostoVariant, { number: string; source: string }> = {
  firstClass: { number: "50 80 36-35 052-0", source: "illustrative, in the series of the class 756; no legible photograph" },
  secondClass: { number: "50 80 26-35 241-1", source: "photo-dbpza-751-4-side.jpg (the file title gives 26-35 241)" },
  drivingTrailer: { number: "50 80 80-35 367-7", source: "read on photo-dabpbzfa-762-luetzschena.jpg" },
};
const TYPES: Record<DostoVariant, string> = { firstClass: "DABPZA", secondClass: "DBPZA", drivingTrailer: "DABPBZFA" };

const H = 5;
/** Upright sides to the light line, the upper deck's wall bending in over the windows to a low arched roof; 2.78 m wide. */
const HALF: Pt[] = [[1.39, 0.52], [1.39, 3.05], [1.38, 3.3], [1.345, 3.6], [1.275, 3.86], [1.212, 4.0], [1.1, 4.13], [0.87, 4.3], [0.64, 4.43], [0.4, 4.53], [0.19, 4.59], [0, 4.61]];
const SECTION: Pt[] = [...HALF, ...[...HALF].reverse().slice(1).map(([z, y]): Pt => [-z, y])];

const row = (x0: number, y0: number, y1: number): Box[] => Array.from({ length: 6 }, (_, k): Box => ({ x0: x0 + 1.7 * k, y0, x1: x0 + 1.7 * k + 1.3, y1 }));
const at = (x0: number, x1: number, y0: number, y1: number): Box => ({ x0, y0, x1, y1 });
const UPPER: Box[] = [at(5.6, 6.4, 3.24, 4.07), at(6.8, 8.1, 3.24, 4.07), ...row(8.5, 3.24, 4.07), at(18.7, 20.0, 3.24, 4.07), at(20.4, 21.2, 3.24, 4.07)];
const LOWER: Box[] = row(8.5, 1.1, 2.03);
/** The windows with an opening upper light, counted from low x. */
const UPPER_HOPPERS = [2, 4, 7, 9];
const LOWER_HOPPERS = [2, 3, 6];
const DOORS: Box[] = [at(5.6, 7.3, 0.55, 2.84), at(19.5, 21.2, 0.55, 2.84)];
const BOGIES = [3.4, 23.4];

interface VariantSpec {
  /** Windows of the single-level ends. */
  ends: Box[];
  /** The 1st class's yellow stretches of the light line. */
  yellow?: [number, number];
  /** Class numerals beside each door: [x, text, foot]. */
  signs: Array<[number, string, number]>;
  /** Service lockers in the low (-1) or high (+1) end. */
  lockers: Box[];
  /** The smoke hatches in the upper wall. */
  hatches: Box[];
  bikes: number[];
  cab: boolean;
}

const E1 = [2.24, 3.13] as const;
const hatch = (x: number): Box => at(x, x + 1.05, 3.52, 4.1);
const VARIANTS: Record<DostoVariant, VariantSpec> = {
  firstClass: {
    ends: [at(3.2, 4.45, ...E1), at(22.3, 23.55, ...E1)], yellow: [5.0, 21.6],
    signs: [[8.05, "2", 1.55], [8.05, "1", 2.42], [18.78, "2", 1.55], [18.78, "1", 2.42]],
    lockers: [at(24.65, 26.15, 1.99, 2.98), at(24.65, 26.15, 1.26, 1.94)], hatches: [hatch(1.1)], bikes: [9.0], cab: false,
  },
  secondClass: {
    ends: [at(1.2, 2.0, ...E1), at(3.2, 4.45, ...E1), at(22.3, 23.55, ...E1)],
    signs: [[8.05, "2", 1.55], [18.78, "2", 1.55]],
    lockers: [at(24.65, 26.15, 1.99, 2.7), at(24.65, 26.15, 1.26, 1.94)], hatches: [hatch(1.1), hatch(24.3)], bikes: [8.1, 18.7], cab: false,
  },
  drivingTrailer: {
    ends: [at(3.15, 4.4, ...E1), at(22.2, 23.45, ...E1)], yellow: [8.4, 11.7],
    signs: [[8.05, "1", 1.55], [18.78, "2", 1.55]],
    lockers: [at(0.62, 1.95, 1.99, 2.7), at(0.62, 1.95, 1.26, 1.94)], hatches: [hatch(1.1), hatch(23.95)], bikes: [], cab: true,
  },
};

const BANDS: Array<[number, number, string]> = [[0.52, 0.79, "grey"], [0.79, 1.03, "white"], [1.03, PAINT.line0, "red"], [PAINT.line0, PAINT.line1, "white"], [PAINT.line1, PAINT.eave, "red"], [PAINT.eave, PAINT.top, "roof"]];

const PALETTE: Record<string, MaterialSpec> = {
  red: { color: "#dd191f", roughness: 0.5 },
  darkRed: { color: "#a81018", roughness: 0.55 },
  hatchRed: { color: "#b9141b", roughness: 0.6 },
  white: { color: "#d3d6d1", roughness: 0.55 },
  grey: { color: "#5f676a", roughness: 0.65 },
  roof: { color: "#8f9699", roughness: 0.7 },
  apron: { color: "#747b7f", roughness: 0.6 },
  door: { color: "#c9ccc8", roughness: 0.5 },
  yellow: { color: "#efb61c", roughness: 0.5 },
  rim: { color: "#8d9395", metallic: 0.2, roughness: 0.5 },
  frame: { color: "#4a4c4e", metallic: 0.2, roughness: 0.5 },
  cabGlass: { color: "#2b3940", metallic: 0.2, roughness: 0.15, glass: true },
  display: { color: "#dde3df", roughness: 0.4 },
  ink: { color: "#5a6162", roughness: 0.6 },
  marking: { color: "#f1f1ee", roughness: 0.5 },
  lampClear: { color: "#a9b1b2", metallic: 0.3, roughness: 0.25 },
  lampFace: { color: "#636b6e", metallic: 0.2, roughness: 0.4 },
  lampRim: { color: "#a4a9ab", metallic: 0.3, roughness: 0.4 },
  plough: { color: "#3f4142", roughness: 0.8 },
  cheek: { color: "#5b6063", roughness: 0.75 },
  buffer: { color: "#36393b", roughness: 0.85 },
  belly: { color: "#45433f", roughness: 0.9 },
  bogie: { color: "#403f3c", roughness: 0.85 },
  bogieLight: { color: "#57554f", roughness: 0.8 },
};

/** Where the shell itself begins and ends; the ends' own surfaces (dbDostoFace.ts) take over there. */
const LOW = 0.2, HIGH = 26.6, TIP = 27.0;

/** The body between its two ends, the floor dropped between the bogies. */
function dostoBody(cab: boolean): Volume {
  const [a, b] = [LOW + END_JOIN, cab ? TIP - CAB_JOIN : HIGH - END_JOIN];
  return {
    name: "body", section: SECTION, plan: [[a, 1.39], [b, 1.39]],
    bottom: [[a, PAINT.foot], [5.0, PAINT.foot], [5.12, 0.79], [5.38, 0.52], [21.42, 0.52], [21.68, 0.79], [21.8, PAINT.foot], [b, PAINT.foot]],
    bands: BANDS,
  };
}

const toPx = (b: Box): PxBox => [b.x0 * 10, (H - b.y1) * 10, b.x1 * 10, (H - b.y0) * 10];

/** The same coach from afar (docs/models/lod.md): the double-deck adapter of lodTrams.ts, the cab's rake on the driving trailer. */
export function dbDostoLod(params?: ParamValues): MeshBuilder {
  const v = VARIANTS[resolveParams(DOSTO_PARAMS, params).variant as DostoVariant];
  const end = v.cab ? TIP : HIGH;
  const half: Pt[] = [[1.39, 0.52], [1.39, 3.24], [1.1, 4.13], [0.55, 4.6]];
  const body: Volume = {
    name: "body", section: [...half, ...[...half].reverse().map(([z, y]): Pt => [-z, y])], plan: [[LOW, 1.39], [end, 1.39]],
    bottom: [[LOW, PAINT.foot], [5.1, PAINT.foot], [5.4, 0.52], [21.4, 0.52], [21.7, PAINT.foot], [end, PAINT.foot]],
    ...(v.cab ? { top: [[LOW, 4.61], [TIP - 1.8, 4.61], [TIP, 1.69], [TIP, 1.2]] as Pt[] } : {}),
    // the foot band ends at the shell's floor: a sliver of it over the floor would cost the light line its triangles
    bands: [BANDS[0]!, [0.79, PAINT.foot, "white"], [PAINT.foot, PAINT.line0, "red"], ...BANDS.slice(3)], endPaint: "red",
  };
  return doubleDeckLod({
    palette: PALETTE, centre: v.cab ? 13.6 : 13.4, body, floor: PAINT.foot, canvas: H,
    windows: [...UPPER, ...LOWER, ...v.ends, ...(v.cab ? [at(25.35, 26.25, 2.35, 3.15)] : [])].map(toPx),
    doors: DOORS.map((d) => ({ box: toPx(d), mat: "door" })),
    ...(v.cab ? { windscreen: { box: [4.5, 8.4, 25.5, 26.6] as PxBox, end: 1 } } : {}),
    bogies: BOGIES.map((x) => ({ x, top: PAINT.foot })),
    equipment: { x: [[5.45, 21.35]], y0: 0.22 },
  });
}

export function dbDosto(params?: ParamValues): MeshBuilder {
  const variant = resolveParams(DOSTO_PARAMS, params).variant as DostoVariant;
  const v = VARIANTS[variant];
  // the driving trailer is 0.4 m longer: its centre lies 0.2 m further along
  const c = new Coach(PALETTE, v.cab ? 13.6 : 13.4);
  const m = c.m;
  const body = dostoBody(v.cab);
  // the side as it runs on over the ends' own surfaces, for the panels that reach them
  const whole: Volume = { ...body, plan: [[LOW, 1.39], [v.cab ? TIP : HIGH, 1.39]] };
  // the plug doors open through doorways, so an open one shows the interior (doors.ts)
  body.openings = sides.flatMap((s) => DOORS.map((d) => c.doorOpening(s, d)));
  m.scope("body", () => {
    c.volume(body);
    for (const s of sides)
      m.scope(sideName(s), () => {
        m.scope("paint", () => {
          // over the bogies the white foot band stands higher, its step slanting down to the doors
          const [a, b] = [body.plan[0]![0], body.plan[1]![0]];
          m.scope("foot band 1", () => patch(c, body, "white", s, [[a - 0.012, 1.02], [5.36, 1.02], [5.22, PAINT.white], [a - 0.012, PAINT.white]], 0.003));
          m.scope("foot band 2", () => patch(c, body, "white", s, [[21.44, 1.02], [b + 0.012, 1.02], [b + 0.012, PAINT.white], [21.58, PAINT.white]], 0.003));
          if (v.yellow) m.scope("first class line", () => patch(c, body, "yellow", s, boxPoly(at(v.yellow![0], v.yellow![1], PAINT.line0, PAINT.line1)), 0.003));
        });
        m.scope("upper deck", () => UPPER.forEach((w, i) => m.scope(`window ${i + 1}`, () => framedWindow(c, body, s, w, UPPER_HOPPERS.includes(i + 1)))));
        m.scope("lower deck", () => LOWER.forEach((w, i) => m.scope(`window ${i + 1}`, () => framedWindow(c, body, s, w, LOWER_HOPPERS.includes(i + 1)))));
        m.scope("end sections", () => v.ends.forEach((w, i) => m.scope(`window ${i + 1}`, () => framedWindow(c, body, s, w, true))));
        DOORS.forEach((d, i) =>
          m.scope(`door ${i + 1}`, () => {
            const mid = (d.x0 + d.x1) / 2;
            // two sliding plug leaves, light grey over the grey sole, each with one tall round-ended light
            c.door(body, s, d, "door", {
              opens: { kind: "plug", leaves: 2 },
              leafPaint: (b) => {
                c.sidePanel(body, "grey", s, { ...b, y1: 0.79 }, 0.01, 0.003);
                c.sidePanel(body, "door", s, { ...b, y0: 0.79 }, 0.01, 0.003);
              },
              leafWork: (cut) =>
                [-1, 1].forEach((q, k) => {
                  const w = at(mid + q * 0.4 - 0.18, mid + q * 0.4 + 0.18, 1.06, 2.48);
                  const got = cut(w);
                  if (got && got.x1 - got.x0 > 0.3) c.m.scope(`window ${k + 1}`, () => longLight(c, body, s, w, 0.014));
                }),
            });
            // the threshold behind the leaves' foot
            block(m, "underframe", c.X(d.x0 - 0.02), c.X(d.x1 + 0.02), 0.54, 0.68, ...side(s, 1.27, 1.32));
            m.scope("rain rail", () => c.sidePanel(body, "red", s, at(d.x0 - 0.05, d.x1 + 0.05, 2.86, 2.9), 0.04, 0.05));
          }),
        );
        m.scope("class signs", () => v.signs.forEach(([x, text, y], i) => m.scope(`sign ${i + 1}`, () => c.numeral(body, s, text, x, y, 0.36, 0.005, "marking"))));
        m.scope("bicycles", () => v.bikes.forEach((x) => bicycle(c, body, s, x, 2.28, 0.72)));
        m.scope("destination display", () => {
          const b = at(13.45, 14.75, 2.55, 2.88);
          outline(c, body, "darkRed", s, b, 0.03, 0.004);
          patch(c, body, "display", s, boxPoly(at(b.x0 + 0.14, b.x1 - 0.14, 2.61, 2.81)), 0.005);
        });
        m.scope("db logo", () => {
          if (!v.cab) return dbLogo(c, body, s, at(10.95, 11.35, 2.36, 2.66), "marking");
          c.inscription(body, s, 10.65 - s * 0.32, [{ text: "REGIO", y: 2.43, h: 0.27 }], 0.006, "marking");
          dbLogo(c, body, s, at(10.65 + s * 0.44 - 0.18, 10.65 + s * 0.44 + 0.18, 2.42, 2.71), "marking");
        });
        m.scope("lockers", () => v.lockers.forEach((b, i) => m.scope(`locker ${i + 1}`, () => outline(c, whole, "darkRed", s, b, 0.02, 0.004))));
        m.scope("hatches", () =>
          v.hatches.forEach((b, i) =>
            m.scope(`hatch ${i + 1}`, () => {
              patch(c, whole, "darkRed", s, boxPoly(b), 0.003);
              patch(c, whole, "hatchRed", s, boxPoly({ x0: b.x0 + 0.03, x1: b.x1 - 0.03, y0: b.y0 + 0.03, y1: b.y1 - 0.02 }), 0.006);
              for (const x of [b.x0 + 0.25, b.x1 - 0.25]) c.sidePanel(whole, "frame", s, at(x - 0.05, x + 0.05, b.y0 - 0.05, b.y0 - 0.01), 0.02, 0.03);
            }),
          ),
        );
        // the air intake under the first window behind the cab (photo-driving-trailer-giessen-2010.jpg), on that side only
        if (v.cab && s > 0)
          m.scope("grille", () => {
            const g = at(22.45, 23.2, 1.3, 2.05);
            patch(c, body, "darkRed", s, boxPoly(g), 0.004);
            for (let k = 0; k < 9; k++) patch(c, body, "seam", s, boxPoly(at(g.x0 + 0.05 + k * 0.075, g.x0 + 0.08 + k * 0.075, 1.35, 2.0)), 0.008);
          });
        m.scope("running number", () => c.inscription(body, s, s > 0 ? 9.8 : v.cab ? 17.0 : 17.0, [{ text: `${DOSTO_NUMBERS[variant].number} ${TYPES[variant]}`, y: 0.6, h: 0.11 }], 0.005, "marking"));
      });
    if (variant === "firstClass")
      m.scope("roof louvres", () => {
        for (const s of sides) {
          patch(c, body, "frame", s, boxPoly(at(24.5, 25.8, 4.2, 4.42)), 0.004);
          for (let k = 0; k < 9; k++) patch(c, body, "rubber", s, boxPoly(at(22.5 + k * 0.2, 22.64 + k * 0.2, 4.2, 4.46)), 0.004);
        }
      });
  });
  m.scope("rear end", () => drawDostoEnd(c, body, -1, LOW, 0));
  m.scope("front end", () => (v.cab ? drawDostoCab(c, body, TIP, 27.2) : drawDostoEnd(c, body, 1, HIGH, 26.8)));
  m.scope("underframe", () => {
    // the dark belly under the dropped deck, drawn in toward its foot
    const belly: Pt[] = [[-1.36, 0.53], [-1.2, 0.2], [1.2, 0.2], [1.36, 0.53]];
    m.sweep("belly", "x", belly, c.X(5.42), belly, c.X(21.38));
    const end = v.cab ? 25.3 : 26.1;
    for (const [a, b] of [[0.7, 5.42], [21.38, end]]) block(m, "underframe", c.X(a!), c.X(b!), 0.82, 0.97, -1.2, 1.2);
    // the boxes and the air tank between bogie and coach end
    for (const e of v.cab ? [-1] : [-1, 1]) {
      const X = (d: number) => c.X(e < 0 ? d : 26.8 - d);
      const [a, b] = [X(0.62), X(1.12)].sort((p, q) => p - q) as [number, number];
      block(m, "bogieLight", a, b, 0.55, 0.9, -1.22, 1.22);
      const tank = ngonTank(X(1.38), 0.58);
      m.sweep("bogie", "z", tank, -1.05, tank, 1.05);
    }
  });
  m.scope("running gear", () => BOGIES.forEach((x, i) => m.scope(`bogie ${i + 1}`, () => goerlitz8(c, x))));
  return m;
}

const ngonTank = (x: number, y: number): Pt[] => Array.from({ length: 10 }, (_, k): Pt => [x + 0.17 * Math.cos((k * Math.PI) / 5), y + 0.17 * Math.sin((k * Math.PI) / 5)]);
