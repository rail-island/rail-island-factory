// The CSD M 240.0 "Singrovka" (later CD/ZSSK 820), the Vagonka Tatra Studenka
// bogie railcar of 1959-64 with a cab at each end: one fixed design
// `veh-csd-m240`, the luggage compartment and the driven bogie at -X.
//
// Drawn from photographs of M 240.0113 (its paint and number) and M 240.0100, the
// two sides and both ends (assets/csd-m240/SOURCES.md), through three cameras solved
// together (m240Cab.ts). The native vlakosimdb drawing (0.1 m a pixel, its length
// scaled to the published 18.5 m over the buffers) is kept as a check on the windows'
// and doors' places (dmuComparison.ts); it agrees within 0.15 m but for the toilet and
// luggage windows and the first saloon window, which it draws narrow. The cab ends are
// m240Cab.ts, the skirts, steps and bogies m240Under.ts. See docs/models/czech-dmus.md.
//
// Along the car, model x, m (both sides alike but for the cabs' doors and the toilet window):
//   passenger doors -4.04..-3.30 and 3.13..3.87, y 1.17..2.98; luggage doors -6.71..-5.72
//   six saloon windows 1.12 m wide from -2.92, -1.39, 0.16, 1.70, 4.29, 5.81; y 1.935..2.895
//   the cab door is at each side's left end as seen from outside, a window at its right end

import type { Box, Volume } from "./csdCoachParts.ts";
import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { Car, DMU_CATALOG, DMU_PALETTE, loft, type CarFrame } from "./dmuKit.ts";
import { LOD_GLASS, lodSideBox } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, noseEnd, sideGlass } from "./lodUnits.ts";
import { CORNER, CORNER_DEPTH, CROWN, DOME_JOIN, DOME_PROFILE, FACE_JOIN, FOOT, GUTTER, HALF, PROFILE, RED0, RED1, ROOF_HALF, SHADE, TIP, m240Cab } from "./m240Cab.ts";
import { PIVOT, WELLS, m240Under } from "./m240Under.ts";

/** The published 18.5 m over the buffers over the XML's 19.0 m. */
export const K240 = 18.5 / 19.0;
/** M 240.0113, preserved in running order in this paint (assets/csd-m240/SOURCES.md). */
export const M240_NUMBER = "M 240.0113";

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });
const PALETTE: Record<string, MaterialSpec> = {
  red: c("#cc1532", 0.4),
  wellRed: c("#a30f27"),
  redSeam: c("#8d0d22", 0.7),
  cream: c("#f2e5c4", 0.45),
  creamDark: c("#cfc09f", 0.6),
  creamSeam: c("#a99b7d", 0.7),
  roofCream: c("#f1e8d2", 0.55),
  gutterShade: c("#8f836a", 0.8),
  seam: c("#3f3230", 0.8),
  steel: { color: "#77736e", metallic: 0.2, roughness: 0.55 },
  wheel: c("#45403c", 0.8),
  yellow: c("#f3cf2c"),
  sashGrey: c("#8a8e8f", 0.5),
  rail: { color: "#c3c6c8", metallic: 0.4, roughness: 0.35 },
  lampRim: { color: "#a9adb0", metallic: 0.4, roughness: 0.35 },
  lampWarm: { color: "#f6e3a8", roughness: 0.2, lamp: { role: "head" } },
  // the photographs' panes: pale curtains and sky behind them, greyer than the family's near black
  glass: { color: "#414f59", metallic: 0.2, roughness: 0.15, glass: true },
  toiletGlass: { color: "#8f9a9a", roughness: 0.4, glass: true },
  bufferBlack: c("#33363a", 0.65),
  steelDark: { color: "#55585b", metallic: 0.2, roughness: 0.6 },
  hose: c("#2b2c2e", 0.9),
  bogieFrame: c("#4a4541", 0.8),
  axleBox: c("#5d5751", 0.7),
  grille: c("#3b3832", 0.9),
  grilleBar: c("#6d675a", 0.8),
};

/** The frame of the native canvases; the car itself is laid out in model x. */
const FRAME_240: CarFrame = { kx: K240, ky: 1, kz: 1, centre: 9.55, sideH: 4, frontH: 4 };
const C = FRAME_240.centre * K240;
const SIDE_END = TIP - FACE_JOIN;
const ROOF_END = TIP - DOME_JOIN;
/** A side box from model x and heights in the coach builder's x. */
const bx = (x0: number, x1: number, y0: number, y1: number): Box => ({ x0: x0 + C, x1: x1 + C, y0, y1 });

const BODY_240: Volume = {
  name: "body",
  section: [[-1.5, RED0], [1.5, RED0], [1.5, GUTTER], [-1.5, GUTTER]],
  plan: [[C - SIDE_END, 1.5], [C + SIDE_END, 1.5]],
  bands: [[RED0, RED1, "red"], [RED1, SHADE, "cream"], [SHADE, GUTTER, "gutterShade"]],
};
const ROOF_240: Volume = {
  name: "roof",
  section: [...ROOF_HALF.map(([y, z]): [number, number] => [z, y]), ...[...ROOF_HALF].reverse().map(([y, z]): [number, number] => [-z, y])],
  plan: [[C - ROOF_END, 1.53], [C + ROOF_END, 1.53]],
  bands: [[GUTTER, CROWN, "roofCream"]],
};

const [SILL, HEAD, BAR] = [1.935, 2.895, 2.44];
const SALOON = [-2.92, -1.39, 0.155, 1.695, 4.29, 5.805].map((x): [number, number] => [x, x + 1.125]);
/** The passenger doors: the leaf's box, its light, the side its hinges are on. */
const DOORS: ReadonlyArray<{ x: readonly [number, number]; light: readonly [number, number]; from: "low" | "high" }> = [{ x: [-4.04, -3.3], light: [-3.96, -3.42], from: "low" }, { x: [3.13, 3.87], light: [3.21, 3.75], from: "high" }];
const DOOR_Y: [number, number] = [1.17, 2.98];
const LIGHT_Y: [number, number] = [1.955, 2.885];
const SEAM = 0.022;

function sideOf(car: Car, body: Volume, s: number): void {
  const m = car.m;
  const k = car.c;
  const window = (b: Box, o: { glass?: string; sash?: number; round?: number } = {}) => {
    k.window(body, s, b, { frame: "rubber", fw: 0.036, thin: true, round: o.round ?? 0.095, ...(o.glass ? { glass: o.glass } : {}) });
    if (o.sash) m.scope("sash", () => k.sidePanel(body, "sashGrey", s, { x0: b.x0 + 0.03, x1: b.x1 - 0.03, y0: o.sash! - 0.022, y1: o.sash! + 0.022 }, 0.03, 0.009));
  };
  // a shut door's narrow light, round at the corners: rubber and pane laid on the leaf, which stands 1 cm proud
  const light = (b: Box) => {
    const lay = (mat: string, g: number, z: number) => {
      const [x0, x1, y0, y1, r] = [b.x0 - C + g, b.x1 - C - g, b.y0 + g, b.y1 - g, 0.08 - g];
      const ring = ([[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]] as const).flatMap(([x, y, q]) =>
        [0, 1, 2].map((i): [number, number, number] => { const a = ((q + i / 2) * Math.PI) / 2; return [x + r * Math.cos(a), y + r * Math.sin(a), s * z]; }));
      m.facets(mat, ring.slice(1, -1).flatMap((p, i) => [ring[0]!, p, ring[i + 2]!]), [0, 0, s]);
    };
    m.scope("frame", () => lay("rubber", 0, 1.514));
    m.scope("glass", () => lay("glass", 0.03, 1.518));
  };
  // the driver's door at this side's left end as seen from outside, a window at the right end
  const cab = -s;
  const at = (e: number, a: number, b: number, y0: number, y1: number): Box => (e > 0 ? bx(a, b, y0, y1) : bx(-b, -a, y0, y1));
  m.scope("windows", () => {
    m.scope("cab window 1", () => window(at(-cab, 7.29, 7.81, 1.955, 2.89)));
    m.scope("luggage window 1", () => (s > 0
      // the toilet's: frosted, its top light a flap
      ? (window(bx(-5.1, -4.32, 1.95, 2.89), { glass: "toiletGlass", sash: 2.71 }))
      : window(bx(-5.44, -4.35, SILL, HEAD), { sash: BAR })));
    SALOON.forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => window(bx(a, b, SILL, HEAD), { sash: BAR })));
  });
  m.scope("doors", () => {
    m.scope("door 1", () => {
      k.door(body, s, at(cab, 7.31, 7.825, 1.14, 2.975), "bands", { seam: 0.012 });
      m.scope("glass 1", () => light(at(cab, 7.41, 7.68, LIGHT_Y[0], LIGHT_Y[1])));
    });
    m.scope("door 2", () => {
      // the luggage room's pair of leaves
      for (const [a, b] of [[-6.71, -6.219], [-6.211, -5.72]] as const) k.door(body, s, bx(a, b, 1.12, 2.975), "bands", { seam: 0.012 });
      m.scope("glass 1", () => light(bx(-6.605, -6.31, 1.96, 2.885)));
      m.scope("glass 2", () => light(bx(-6.125, -5.83, 1.96, 2.885)));
    });
    DOORS.forEach((d, i) => m.scope(`door ${i + 3}`, () =>
      k.door(body, s, bx(d.x[0], d.x[1], ...DOOR_Y), "bands", {
        seam: SEAM,
        opens: { kind: "swing", leaves: 1, from: d.from },
        leafWork: (clip) => {
          const w = clip(bx(d.light[0], d.light[1], ...LIGHT_Y));
          if (w) m.scope("glass 1", () => k.window(body, s, w, { frame: "rubber", fw: 0.03, round: 0.1, thin: true }));
        },
      })));
  });
  m.scope("door fittings", () => {
    // the riser under each passenger door, over the step well, and the rain strip over it
    WELLS.forEach(([a, b], i) => m.scope(`riser ${i + 1}`, () => k.sidePanel(body, "wellRed", s, bx(a + 0.02, b - 0.02, RED0 + 0.01, 1.155), 0.005, 0.003)));
    for (const d of DOORS) block(m, "roofCream", d.x[0] - 0.09, d.x[1] + 0.09, 2.99, 3.045, ...side(s, 1.49, 1.547));
    const rail = (x: number, y0: number, y1: number) => {
      m.rod("rail", [x, y0 + 0.03, s * 1.534], [x, y1 - 0.03, s * 1.534], 0.0155, 4);
      for (const [y, d] of [[y0, 0.03], [y1, -0.03]] as const) m.rod("rail", [x, y, s * 1.49], [x, y + d, s * 1.534], 0.0155, 4);
    };
    for (const d of DOORS) for (const x of [d.x[0] - 0.03, d.x[1] + 0.03]) rail(x, 1.165, 2.4);
    rail(cab * 7.255, 1.2, 1.97);
    rail(s > 0 ? -6.33 : -6.12, 1.17, 1.95);
    // handles
    for (const [x, y] of [[cab * 7.36, 1.86], [s > 0 ? -6.16 : -6.27, 1.86], [-3.95, 1.63], [3.8, 1.63]] as const) block(m, "rail", x - 0.05, x + 0.05, y, y + 0.022, ...side(s, 1.5, 1.542));
  });
  if (s < 0)
    m.scope("louvres", () => {
      // the heater's two narrow louvres and its hatch, on the luggage window's side only
      for (const [a, b, y0, y1] of [[-4.3, -4.17, 1.13, 1.53], [-5.29, -5.16, 1.26, 1.53]] as const) {
        k.sidePanel(body, "redSeam", s, bx(a, b, y0, y1), 0.004, 0.003);
        for (let y = y0 + 0.012; y < y1 - 0.02; y += 0.075) k.sidePanel(body, "red", s, bx(a + 0.004, b - 0.004, y, y + 0.045), 0.011, 0.008);
      }
      for (const [a, b, y0, y1] of [[-4.93, -4.6, 1.27, 1.278], [-4.93, -4.6, 1.52, 1.528], [-4.93, -4.922, 1.282, 1.516], [-4.608, -4.6, 1.282, 1.516]] as const) k.sidePanel(body, "redSeam", s, bx(a, b, y0, y1), 0.004, 0.003);
    });
  m.scope("lettering", () => {
    const line = (text: string, x: number, y: number, h: number) => k.inscription(body, s, x + C, [{ text, y, h }], 0.006, "yellow");
    line("\u010cSD", -0.03, 1.36, 0.2);
    for (const x of [-2.33, 2.33]) m.scope("class", () => k.numeral(body, s, "2", x + C, 1.215, 0.25, 0.006, "yellow"));
    const [bz, dir] = [s > 0 ? -4.72 : 6.75, s > 0 ? 1 : -1];
    [["Br. v. 32t", 1.42], ["V.l. R", 1.33]].forEach(([t, y]) => line((t as string).toUpperCase(), bz + dir * 0.02, y as number, 0.055));
  });
  m.scope("running number", () => {
    // the framed plate: the class large, the car's own number small
    const [x0, x1, y0, y1] = [-0.42, 0.36, 1.06, 1.265];
    k.sidePanel(body, "yellow", s, bx(x0, x1, y0, y1), 0.008, 0.006);
    k.sidePanel(body, "red", s, bx(x0 + 0.012, x1 - 0.012, y0 + 0.012, y1 - 0.012), 0.012, 0.004);
    const [cls, no] = [M240_NUMBER.replace(" ", "").slice(0, 6), M240_NUMBER.slice(-3)];
    k.inscription(body, s, -0.03 - s * 0.1 + C, [{ text: cls, y: 1.1, h: 0.13 }], 0.016, "yellow");
    k.inscription(body, s, -0.03 + s * 0.26 + C, [{ text: no, y: 1.1, h: 0.09 }], 0.016, "yellow");
  });
}

/** The nine paired ventilators along the roof's crown, by the middle of each pair. */
const VENTS = [6.55, 4.98, 3.68, 2.36, 0.82, -0.7, -2.23, -3.53, -6.17];

function roofWork(car: Car): void {
  const m = car.m;
  m.scope("roof equipment", () => {
    m.scope("ventilators", () => VENTS.forEach((x, i) => m.scope(`ventilator ${i + 1}`, () => {
      for (const [a, b] of [[x - 0.41, x - 0.01], [x + 0.01, x + 0.41]] as const) {
        const q = (g: number): Array<[number, number]> => [[a + g, 0.2 - g], [b - g, 0.2 - g], [b - g, -0.2 + g], [a + g, -0.2 + g]];
        m.loft("roofCream", q(0), 3.64, q(0.02), 3.8);
      }
    })));
    // the exhaust's conical cowl over the engine, on the +Z side by the luggage room
    m.scope("exhaust", () => {
      const cone: Array<[number, number]> = [[3.42, 0.2], [3.6, 0.13], [3.85, 0.1], [3.95, 0.05]];
      const ring = (r: number) => ngon(10, r, Math.PI / 10, -4.4, 0.7);
      for (let i = 0; i + 1 < cone.length; i++) m.loft("roofCream", ring(cone[i]![1]), cone[i]![0], ring(cone[i + 1]![1]), cone[i + 1]![0], i === cone.length - 2);
      m.emit("smoke", [-4.4, 3.95, 0.7], 0.06);
    });
  });
}

export function m240(): MeshBuilder {
  const car = new Car(PALETTE, FRAME_240);
  const m = car.m;
  // the passenger doors swing inward through doorways; the cab's and the luggage room's stay shut (doors.ts)
  const body: Volume = { ...BODY_240, openings: [1, -1].flatMap((s) => DOORS.map((d) => car.c.doorOpening(s, bx(d.x[0], d.x[1], ...DOOR_Y), SEAM))) };
  m.scope("shell", () => loft(car.c, body));
  m.scope("roof", () => loft(car.c, ROOF_240));
  m.scope("body", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(car, body, s)); });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => m240Cab(m, e));
  m240Under(car.c);
  roofWork(car);
  return m;
}

/**
 * The M 240.0 for distant views (lodUnits.ts): the body and its roof with both
 * rounded ends under their domes, the windscreens and the side window band, the
 * cream skirts between the bogies as one block, and the bogies.
 */
export function m240Lod(): MeshBuilder {
  const half = [...HALF.filter(([y]) => y >= RED0), ...ROOF_HALF.slice(2)];
  const profile = [...PROFILE.filter(([y]) => y >= RED0 && y < GUTTER), ...DOME_PROFILE.filter(([y]) => y !== 3.1)];
  const nose = (e: number) => noseEnd(
    { e, xTip: TIP, profile, half, corner: [...CORNER, [CROWN, 0.6]], cornerDepth: [...CORNER_DEPTH, [CROWN, 0.1]], rows: [RED0, CROWN] },
    [[RED0, RED1, "red"], [RED1, GUTTER, "cream"], [GUTTER, CROWN, "roofCream"]],
    [{ u: [-1.4, 1.4], y: [1.96, 2.89], mat: LOD_GLASS }],
  );
  const whole: Volume = {
    name: "body",
    section: [...half.map(([y, z]): [number, number] => [z, y]), ...[...half].reverse().map(([y, z]): [number, number] => [-z, y])],
    plan: [[C - TIP, 1.5], [C + TIP, 1.5]],
    bands: [[RED0, RED1, "red"], [RED1, GUTTER, "cream"], [GUTTER, CROWN, "roofCream"]],
  };
  const body = coachBody([{ v: whole, X: (x) => x - C }], { y0: RED0, front: nose(1), rear: nose(-1), windows: sideGlass(SALOON.map(([x0, x1]) => ({ x0, x1, y0: SILL, y1: HEAD })), 2.4) });
  return fitUnit({
    palette: { ...DMU_PALETTE, ...PALETTE },
    bodies: [body],
    parts: [
      ...bogieParts([[-PIVOT, 1.5], [PIVOT, 1.5]], RED0),
      { draw: (m) => m.scope("skirt", () => lodSideBox(m, "cream", [[-4.8, RED0], [-4.45, 0.41], [4.45, 0.41], [4.8, RED0]], -1.42, 1.42, false)) },
      ...[1, -1].map((e) => ({ optional: 20, draw: (m: MeshBuilder) => m.scope("apron", () => lodSideBox(m, "red", e > 0 ? [[8.05, FOOT], [8.6, FOOT], [8.75, RED0], [7.8, RED0]] : [[-8.6, FOOT], [-8.05, FOOT], [-7.8, RED0], [-8.75, RED0]], -1.2, 1.2, false)) })),
    ],
  }, 100);
}

export const M240_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-csd-m240", game: { weight: 37, power: 250, maxspeed: 70, accel: null }, title: "CSD M 240.0 Singrovka", build: m240, buildLod: m240Lod, catalog: DMU_CATALOG, references: "csd-m240" },
];
