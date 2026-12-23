// The CSD M 296.1 "hydra", the Vagonka Studenka diesel-hydraulic express
// railcar of 1969-70, renumbered CD 853 in 1988 and rebuilt as the CD 854 from
// 1997: one design `veh-csd-m296` whose `variant` picks the M 296.1 in its CSD
// paint (default), the CD 853, the CD 854 in red and cream or in CD's current
// blue. All share the body, a different end at each end of the car and a
// different run of doors on each side; the 854 has its rebuilt engine end.
//
// Drawn from photographs of each (assets/csd-m296/SOURCES.md): the shape and
// paint are m296Shape.ts, the ends m296End.ts, the roof m296Roof.ts, the bogies
// and underframe m296Under.ts, the sides here. The native vlakosimdb drawing is
// kept as a check on the windows' and doors' places (dmuComparison.ts).
// See docs/models/czech-dmus.md.
//
// Along the car, model x, m (measured as m296Shape.ts says):
//   engine room windows -9.36..-8.08 and -6.79..-5.55, luggage doors -5.32..-4.25
//   passenger doors -3.14..-2.22 and 9.08..9.98; six saloon windows 1.29 wide, 1.812 apart from -1.72
//   the +Z side's cab door is at the engine end, the -Z side's at the gangway end, a narrow window opposite
//   the toilet's narrow window (-4.17..-3.49) is on the +Z side only

import type { Box, Volume } from "./csdCoachParts.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { runsWidth, wordmarkAt } from "./letters.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { Car, DMU_CATALOG, DMU_PALETTE, cdSideLogo, enumParam, loft, sideEmblem, tractionNumber, type CarFrame, type PxBox } from "./dmuKit.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, noseEnd, roofPart, sideGlass, underPart } from "./lodUnits.ts";
import { CORNER_D, CORNER_R, CROWN, FOOT, GUTTER, HW, LIVERIES, PANE_Y, SHARED_PALETTE, SIDE_END, TIP, type Livery296, type M296Variant, type P3 } from "./m296Shape.ts";
import { m296End } from "./m296End.ts";
import { intake, louvre, m296Roof } from "./m296Roof.ts";
import { PIVOT, TRAIL_R, WHEELBASE, WHEEL_R, m296Under } from "./m296Under.ts";

export type { M296Variant } from "./m296Shape.ts";

export const M296_PARAMS: readonly ParamSpec[] = [
  enumParam("variant", "Vehicle", {
    m296: "M 296.1",
    cd853: "CD 853",
    cd854: "CD 854",
    cd854Blue: "CD 854 blue",
  }),
];

/** The published 24.79 m over the buffers over the XML's 24.6 m. */
export const K296 = 24.79 / 24.6;
/** The source x of the car's centre (XML buffers at 0.15 and 24.75 m). */
const CENTRE = 12.45;
/** Published bogie pivots and wheelbase (m). */
export const M296_PIVOTS = 2 * PIVOT;
export const M296_WHEELBASE = WHEELBASE;

/** M 296.1028, 853 029 / 854 032 and the blue 854 023 are photographed (assets/csd-m296/PHOTOS.md, SOURCES.md). */
export function m296Number(v: M296Variant): string {
  return v === "m296" ? "M 296.1028" : v === "cd853" ? tractionNumber("853", "029") : v === "cd854Blue" ? tractionNumber("854", "023") : tractionNumber("854", "032");
}

/** The frame of the native canvases; the car itself is laid out in model x. */
const FRAME_296: CarFrame = { kx: K296, ky: 1, kz: 1, centre: CENTRE, sideH: 5, frontH: 5 };
const C = CENTRE * K296;
/** A side box from model x and heights in the coach builder's x. */
const bx = (x0: number, x1: number, y0: number, y1: number): Box => ({ x0: x0 + C, x1: x1 + C, y0, y1 });
/** The same as a native pixel box, for the kit's emblems. */
const px = (x0: number, x1: number, y0: number, y1: number): PxBox => [((x0 + C) * 10) / K296, (5 - y1) * 10, ((x1 + C) * 10) / K296, (5 - y0) * 10];

const [SILL, HEAD, BAR] = [1.975, 2.955, 2.47];
const SALOON = [0, 1, 2, 3, 4, 5].map((i): [number, number] => [-1.72 + 1.812 * i, -0.43 + 1.812 * i]);
/** The passenger doors: the leaf's box, its light, the side its hinges are on. */
const DOORS: ReadonlyArray<{ x: readonly [number, number]; from: "low" | "high" }> = [{ x: [-3.14, -2.22], from: "low" }, { x: [9.08, 9.98], from: "high" }];
const DOOR_Y: [number, number] = [FOOT + 0.02, 2.985];
const SEAM = 0.022;

function sideOf(car: Car, body: Volume, s: number, variant: M296Variant, L: Livery296): void {
  const m = car.m;
  const k = car.c;
  const window = (b: Box, o: { frame?: string; fw?: number; sash?: number } = {}) => {
    k.window(body, s, b, { frame: o.frame ?? "frameGrey", fw: o.fw ?? 0.045, thin: true, round: 0.085 });
    if (o.sash) m.scope("sash", () => k.sidePanel(body, "sashGrey", s, { x0: b.x0 + 0.035, x1: b.x1 - 0.035, y0: o.sash! - 0.022, y1: o.sash! + 0.022 }, 0.03, 0.009));
  };
  /** The class, "2" in bold strokes, its middle at x (through the coach's builder: a door leaf is sampled first). */
  const classMark = (mat: string, x: number, y: number, h: number, out: number): void =>
    k.m.scope("class", () => k.m.facets(mat, strokeText("2", x - s * h * 0.29, y, h, h * 0.58, h * 0.1, s < 0, h * 0.17).map(([u, v]): P3 => [u, v, s * (HW + out)]), [0, 0, s]));
  const shutLight = (b: Box) => k.roundPanel(body, "rubber", s, b, 0.09, 0.0145, 0, 2, true);
  const shutPane = (b: Box) => k.roundPanel(body, "glass", s, { x0: b.x0 + 0.022, x1: b.x1 - 0.022, y0: b.y0 + 0.022, y1: b.y1 - 0.022 }, 0.07, 0.0185, 0, 2, true);
  m.scope("windows", () => {
    // the 854's first engine room window on this side is one fixed pane
    m.scope("window 1", () => window(bx(-9.36, -8.08, SILL, HEAD), L.rebuilt && s < 0 ? {} : { sash: BAR }));
    m.scope("window 2", () => window(bx(-6.79, -5.55, SILL, HEAD), { sash: BAR }));
    SALOON.forEach(([a, b], i) => m.scope(`window ${i + 3}`, () => window(bx(a, b, SILL, HEAD), L.rebuilt && s < 0 && i === 5 ? {} : { sash: BAR })));
    if (s > 0) m.scope("small window 1", () => window(bx(-4.17, -3.49, SILL, HEAD), { sash: 2.75 }));
    m.scope("cab window 1", () => window(s > 0 ? bx(10.47, 10.92, 2.12, HEAD) : bx(-11.0, -10.56, 2.12, HEAD), { frame: "rubber", fw: 0.032, sash: 2.4 }));
  });
  m.scope("radiator grille", () => intake(m, L, s));
  m.scope("roof louvre", () => louvre(m, s));
  const cab: [number, number] = s > 0 ? [-10.95, -10.31] : [10.08, 10.72];
  m.scope("doors", () => {
    m.scope("door 1", () => {
      k.door(body, s, bx(cab[0], cab[1], 1.24, 2.995), L.cabDoor, { seam: 0.018 });
      const b = bx(cab[0] + 0.125, cab[1] - 0.125, 2.13, HEAD);
      m.scope("glass 1", () => { shutLight(b); shutPane(b); });
    });
    m.scope("door 2", () => {
      // the luggage room's pair of leaves
      for (const [a, b] of [[-5.32, -4.789], [-4.781, -4.25]] as Array<[number, number]>) k.door(body, s, bx(a, b, 1.0, 2.985), "bands", { seam: 0.012 });
      for (const [i, a] of [-5.19, -4.7].entries()) m.scope(`glass ${i + 1}`, () => { const b = bx(a, a + 0.32, SILL, 2.925); shutLight(b); shutPane(b); });
    });
    DOORS.forEach((d, i) => m.scope(`door ${i + 3}`, () =>
      k.door(body, s, bx(d.x[0], d.x[1], ...DOOR_Y), L.passengerDoor, {
        seam: SEAM,
        opens: { kind: "swing", leaves: 1, from: d.from },
        leafWork: (clip) => {
          const mid = (d.x[0] + d.x[1]) / 2;
          const w = clip(bx(mid - 0.21, mid + 0.21, 1.95, 2.93));
          if (w) m.scope("glass 1", () => k.window(body, s, w, { frame: "rubber", fw: 0.026, round: 0.11, thin: true }));
          // the 854 carries the class on the doors
          if (L.rebuilt) classMark("lettering", mid, 1.52, 0.21, 0.018);
        },
      })));
  });
  m.scope("door fittings", () => {
    // the passenger doors' sills reach under the body's foot
    for (const d of DOORS) block(m, L.passengerDoor === "bands" ? L.base : L.passengerDoor, d.x[0] + 0.02, d.x[1] - 0.02, 0.88, FOOT - 0.002, ...side(s, 1.39, 1.446));
    const rail = (x: number, y0: number, y1: number) => {
      m.rod("rail", [x, y0 + 0.03, s * 1.488], [x, y1 - 0.03, s * 1.488], 0.0155, 4);
      for (const [y, t] of [[y0, 0.03], [y1, -0.03]] as Array<[number, number]>) m.rod("rail", [x, y, s * 1.435], [x, y + t, s * 1.488], 0.0155, 4);
    };
    for (const x of [cab[0] - 0.035, cab[1] + 0.035]) rail(x, 1.27, 2.26);
    rail(-4.785, 1.36, 2.14);
    rail(-2.17, 1.2, 2.18);
    rail(9.03, 1.2, 2.18);
    // handles
    for (const [x, y] of [[cab[0] + 0.1, 1.45], [-5.0, 1.62], [-2.36, 1.56], [9.22, 1.56]] as Array<[number, number]>) block(m, "rail", x - 0.055, x + 0.055, y, y + 0.024, ...side(s, 1.447, 1.482));
  });
  m.scope("hatches", () => {
    // the engine room's two hatches under its first window
    const y0 = 1.235, y1 = 1.9;
    if (!L.rebuilt) for (const [a, b, c0, c1] of [[-9.38, -8.06, y0, y0 + 0.01], [-9.38, -8.06, y1 - 0.01, y1], [-9.38, -9.37, y0 + 0.012, y1 - 0.012], [-8.07, -8.06, y0 + 0.012, y1 - 0.012], [-8.725, -8.715, y0 + 0.012, y1 - 0.012]] as Array<[number, number, number, number]>) k.sidePanel(body, "seam", s, bx(a, b, c0, c1), 0.004, 0.003);
    // the skin's joint over the sill
    for (const [a, b] of [[-11.0, -5.34], [-4.23, -3.16], [-2.2, 9.06], [10.0, 11.0]] as Array<[number, number]>) k.sidePanel(body, "seam", s, bx(a, b, 1.165, 1.172), 0.004, 0.003);
  });
  if (!L.plate) {
    // the emblem 0.3 m high, the lettering after it larger than the kit's (photograph of 854 023)
    const word = [["\u010Cesk\u00E9 dr\u00E1hy", L.sideInk]] as Array<[string, string]>;
    const [x0, h, th, ew] = [-8.95, 0.305, 0.14, 0.47];
    const w = ew + 0.08 + runsWidth(word, th);
    cdSideLogo(car, body, s, px(s > 0 ? x0 : x0 + w - ew, x0 + w, 1.3, 1.3 + h), L.sideInk);
    m.scope("wordmark", () => {
      for (const r of wordmarkAt(word, s > 0 ? x0 + ew + 0.08 : x0 + w - ew - 0.08, 1.4, th, s < 0)) m.facets(r.mat, r.tris.map(([x, y]): P3 => [x, y, s * (HW + 0.007)]), [0, 0, s]);
    });
    m.scope("running number", () => k.inscription(body, s, x0 + w / 2 + C, [{ text: m296Number(variant), y: 1.03, h: 0.08 }], 0.006, L.sideInk));
    return;
  }
  const plate = L.plate;
  m.scope("running number", () => {
    const [x0, x1, y0, y1] = [2.92, 3.88, 1.485, 1.665];
    const text = m296Number(variant).replace("M ", "M");
    k.sidePanel(body, plate.ink, s, bx(x0, x1, y0, y1), 0.006, 0.004);
    k.sidePanel(body, plate.ground, s, bx(x0 + 0.014, x1 - 0.014, y0 + 0.014, y1 - 0.014), 0.01, 0.003);
    k.inscription(body, s, (x0 + x1) / 2 + C, [{ text, y: 1.523, h: 0.103 }], 0.014, plate.ink);
  });
  if (!L.rebuilt) for (const x of [-1.98, 8.86]) classMark("letteringDark", x, 2.5, 0.23, 0.006);
  if (variant === "m296") m.scope("railway", () => k.inscription(body, s, 3.4 + C, [{ text: "\u010cSD", y: 1.72, h: 0.11 }], 0.006, L.sideInk));
  else m.scope("emblem", () => sideEmblem(car, body, s, s > 0 ? px(-6.45, -5.75, 1.36, 1.76) : px(6.75, 7.45, 1.4, 1.8), L.sideInk));
}

export function m296(params?: ParamValues): MeshBuilder {
  const p = resolveParams(M296_PARAMS, params);
  const variant = p.variant as M296Variant;
  const L = LIVERIES[variant];
  const car = new Car({ ...SHARED_PALETTE, ...L.palette }, FRAME_296);
  const m = car.m;
  // the passenger doors swing inward through doorways; the cab's and the luggage room's stay shut (doors.ts)
  const body: Volume = {
    name: "body",
    section: [[-HW, FOOT], [HW, FOOT], [HW, GUTTER], [-HW, GUTTER]],
    plan: [[C - SIDE_END, HW], [C + SIDE_END, HW]],
    bands: L.bands,
    openings: [1, -1].flatMap((s) => DOORS.map((d) => car.c.doorOpening(s, bx(d.x[0], d.x[1], ...DOOR_Y), SEAM))),
  };
  m.scope("shell", () => loft(car.c, body));
  m.scope("roof", () => m296Roof(m, L));
  m.scope("body", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(car, body, s, variant, L)); });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => m296End(m, L, e, m296Number(variant)));
  m296Under(car.c);
  return m;
}

/**
 * The M 296.1, CD 853 or 854 for distant views (lodUnits.ts): the body in the variant's
 * bands with both rounded ends under their domes, the windscreens and the side window band,
 * the bogies, the underframe, the hump and, where the budget lets it, the apron.
 */
export function m296Lod(params?: ParamValues): MeshBuilder {
  const variant = resolveParams(M296_PARAMS, params).variant as M296Variant;
  const L = LIVERIES[variant];
  const half: Array<[number, number]> = [[FOOT, HW], [GUTTER, HW], [3.56, 1.265], [3.86, 0.83], [CROWN, 0.02]];
  const bands: Array<[number, number, string]> = [...L.bands, [GUTTER, CROWN, L.roof]];
  const nose = (e: number) => noseEnd(
    {
      e, xTip: TIP, profile: [[FOOT, 0], [GUTTER, 0], [3.56, 0.32], [3.86, 0.79], [CROWN, 1.71]], half,
      corner: [[FOOT, CORNER_R], [GUTTER, CORNER_R], [CROWN, 0.02]], cornerDepth: [[FOOT, CORNER_D], [GUTTER, CORNER_D], [CROWN, 0.02]], rows: [FOOT, CROWN],
    },
    bands,
    [{ u: [-1.35, 1.35], y: [PANE_Y[0], PANE_Y[1]], mat: LOD_GLASS }],
  );
  const whole: Volume = {
    name: "body",
    section: [...half.map(([y, z]): [number, number] => [z, y]), ...[...half].reverse().map(([y, z]): [number, number] => [-z, y])],
    plan: [[C - TIP, HW], [C + TIP, HW]],
    bands,
  };
  const body = coachBody([{ v: whole, X: (x) => x - C }], {
    y0: FOOT, front: nose(1), rear: nose(-1),
    windows: sideGlass([[-9.36, -8.08], [-6.79, -5.55], ...SALOON].map(([x0, x1]) => ({ x0: x0!, x1: x1!, y0: SILL, y1: HEAD })), 2.4),
  });
  return fitUnit({
    palette: { ...DMU_PALETTE, ...SHARED_PALETTE, ...L.palette },
    bodies: [body],
    parts: [
      ...bogieParts([[-PIVOT, WHEELBASE / 2 + WHEEL_R + 0.2], [PIVOT, WHEELBASE / 2 + TRAIL_R + 0.2]], FOOT),
      underPart(-6.3, 6.1, 0.38, FOOT, 1.2),
      roofPart(L.roof, -10.2, -7.25, 0.85, 0.6, 3.85, 4.225),
    ],
  }, 100);
}

export const M296_VARIANTS: readonly M296Variant[] = ["m296", "cd853", "cd854", "cd854Blue"];

export const M296_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-csd-m296", game: { weight: 57, power: 592, maxspeed: 120, accel: null }, title: "CSD M 296.1 / CD 853 / 854", build: m296, buildLod: m296Lod, params: M296_PARAMS, catalog: DMU_CATALOG, references: "csd-m296" },
];
