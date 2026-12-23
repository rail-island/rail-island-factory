// The CSD M 131.1 "Hurvinek", the Tatra two-axle railcar of 1948-56, and the
// M 031 trailer vlakosimdb pairs it with: one design `veh-csd-m131` whose `unit`
// picks the motor car (default) or the trailer. Both share the body; the trailer
// lacks the exhausts, the cooling pipes, the tank and the engine.
//
// Drawn from photographs of M 131.1238 (its paint, lettering and number), .1228 (both sides, the roof,
// the axles), .1463 and .1116 (the end) through five cameras solved together (m131Shape.ts,
// assets/csd-m131/SOURCES.md). The native vlakosimdb drawing (0.1 m a pixel, its length scaled to the
// published 12.1 m over the buffers) is kept as a check only (dmuComparison.ts). The body's shape and roof
// are m131Shape.ts, the ends m131End.ts, the axles and what hangs below the floor m131Under.ts.
//
// Along the +Z side, model x, m (the -Z side is the same turned half round):
//   lone door -5.27..-4.51, its light -5.094..-4.623; five windows 0.983 wide from -3.434, -1.972, -0.511,
//   0.974, 2.452; door 3.945..4.67, its light 4.032..4.499; end window 4.771..5.238
//   lights y 1.94..2.72, the white line 1.840..1.913 but not over the doors, the gutter 2.905

import type { Box, Volume } from "./csdCoachParts.ts";
import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { Car, DMU_CATALOG, DMU_PALETTE, enumParam, loft, type CarFrame, type EndItem, type SideItem } from "./dmuKit.ts";
import { axleParts, dmuBody, fitUnit, underPart } from "./lodUnits.ts";
import { m131End } from "./m131End.ts";
import { CROWN, END_HALF, FOOT, GUTTER, HALF, JOIN, LINE0, LINE1, TAPER, TIP, box, halfAt, m131Cowls, m131Roof, m131Vents, rod, sideText } from "./m131Shape.ts";
import { AXLE, WHEEL_R, m131Under } from "./m131Under.ts";

export type M131Unit = "motorCar" | "trailer";

export const M131_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    motorCar: "Motor car",
    trailer: "Trailer",
  }),
];

/** The published 12.1 m over the buffers over the XML's 11.5 m (the comparison's scale). */
export const K131 = 12.1 / 11.5;

/** M 131.1238 is preserved at Luzna u Rakovnika (assets/csd-m131/PHOTOS.md); the trailer's number follows vlakosimdb's M 031 label. */
export const M131_NUMBERS: Record<M131Unit, string> = { motorCar: "M 131.1238", trailer: "M 031.001" };

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });
const PALETTE: Record<string, MaterialSpec> = {
  red: c("#b01020", 0.4),
  redShade: c("#7d0b17", 0.6),
  redSeam: c("#64101a", 0.7),
  seam: c("#5a0f18", 0.8),
  redSide: c("#940c1a", 0.45),
  lineWhite: c("#f6f5f0", 0.5),
  lineShade: c("#d5d2ca", 0.5),
  roofGrey: c("#a9b5ba", 0.6),
  roofLight: c("#bcc6ca", 0.55),
  roofJoint: c("#8d999e", 0.7),
  gutterShade: c("#4a3a3c", 0.8),
  silver: { color: "#d3d7d8", metallic: 0.2, roughness: 0.4 },
  chrome: { color: "#c3c8ca", metallic: 0.35, roughness: 0.3 },
  reflector: { color: "#7d8589", metallic: 0.3, roughness: 0.3 },
  lampWhite: { color: "#e9ebe4", roughness: 0.2, lamp: { role: "head" } },
  brass: { color: "#c9a55c", metallic: 0.35, roughness: 0.4 },
  yellow: c("#f2d22e"),
  letterWhite: c("#f4f2ea"),
  railRed: c("#e2401f", 0.5),
  cockRed: c("#d4232b", 0.5),
  handle: { color: "#3c3e40", metallic: 0.2, roughness: 0.55 },
  wiper: { color: "#c4c8ca", metallic: 0.3, roughness: 0.4 },
  tailLens: { color: "#54121a", roughness: 0.2, lamp: { role: "tail" } },
  glass: { color: "#2f383c", metallic: 0.2, roughness: 0.15, glass: true },
  bufferBlack: c("#2f3234", 0.65),
  steelDark: { color: "#404345", metallic: 0.2, roughness: 0.6 },
  hose: c("#3d3f41", 0.9),
  steel: { color: "#5f5751", metallic: 0.2, roughness: 0.6 },
  wheel: c("#3a3430", 0.8),
  underframe: c("#2b2a2a", 0.85),
  frameIron: c("#33302e", 0.8),
  axleIron: c("#443e3a", 0.7),
  springIron: c("#4d4540", 0.7),
  brakeIron: c("#574339", 0.8),
  boxGrey: c("#3a3a3b", 0.8),
  boxEdge: c("#56575a", 0.7),
  tankGrey: c("#665c57", 0.7),
  tank: c("#35363a", 0.7),
  pipe: c("#3a3b3e", 0.5),
  engine: c("#323334", 0.8),
  stepEdge: c("#38393b", 0.7),
  stepBar: c("#5c5e61", 0.7),
};

/** The car is laid out in model x: the coach builder's x starts at the -X buffers. */
const CENTRE = 6.05;
const FRAME_131: CarFrame = { kx: 1, ky: 1, kz: 1, centre: CENTRE, sideH: 5, frontH: 5 };

const BODY_131: Volume = {
  name: "body",
  section: [[-HALF, FOOT], [HALF, FOOT], [HALF, GUTTER], [-HALF, GUTTER]],
  plan: [[CENTRE - JOIN, halfAt(JOIN)], [CENTRE - TAPER, HALF], [CENTRE + TAPER, HALF], [CENTRE + JOIN, halfAt(JOIN)]],
  bands: [[FOOT, LINE0, "red"], [LINE0, LINE1, "lineWhite"], [LINE1, GUTTER, "red"]],
};

type Span = readonly [number, number];
const [SILL, HEAD] = [1.936, 2.72];
const WINDOWS: readonly Span[] = [-3.434, -1.972, -0.511, 0.974, 2.452].map((x): Span => [x, x + 0.983]);
const END_WINDOW: Span = [4.771, 5.238];
/** The doors of the +Z side: the leaf, its light, the jamb it hangs on (the car's end), its handles' and handrail's x. */
const DOORS: ReadonlyArray<{ x: Span; light: Span; out: number; handle: number; rail: number }> = [
  { x: [-5.27, -4.51], light: [-5.094, -4.623], out: -1, handle: -4.575, rail: -4.38 },
  { x: [3.945, 4.67], light: [4.032, 4.499], out: 1, handle: 3.985, rail: 3.76 },
];
const DOOR_Y: Span = [0.812, 2.85];
const SEAM = 0.014;

/** A box of the +Z side's layout on side s, in the coach builder's x. */
const sideBox = (s: number, x: Span, y: Span): Box => (s > 0 ? { x0: x[0] + CENTRE, x1: x[1] + CENTRE, y0: y[0], y1: y[1] } : { x0: CENTRE - x[1], x1: CENTRE - x[0], y0: y[0], y1: y[1] });

function sideOf(car: Car, body: Volume, s: number, unit: M131Unit): void {
  const m = car.m;
  const k = car.c;
  const lights = (x: Span) => k.window(body, s, sideBox(s, x, [SILL, HEAD]), { frame: "silver", fw: 0.026 });
  m.scope("windows", () => {
    WINDOWS.forEach((w, i) => m.scope(`window ${i + 1}`, () => lights(w)));
    m.scope("end window 1", () => lights(END_WINDOW));
  });
  m.scope("doors", () =>
    DOORS.forEach((d, i) =>
      m.scope(`door ${i + 1}`, () =>
        k.door(body, s, sideBox(s, d.x, DOOR_Y), "red", {
          seam: SEAM,
          opens: { kind: "swing", leaves: 1, from: s * d.out > 0 ? "high" : "low" },
          leafWork: (clip) => {
            const w = clip(sideBox(s, d.light, [1.925, 2.712]));
            if (w) m.scope("glass", () => k.window(body, s, w, { frame: "silver", fw: 0.026 }));
          },
        }),
      ),
    ),
  );
  m.scope("door fittings", () => {
    for (const d of DOORS) {
      const z = (x: number, out: number) => halfAt(x) + out;
      m.scope("handrail", () => {
        const x = d.rail;
        rod(m, "railRed", s, [x, 1.05, z(x, 0.047)], [x, 2.255, z(x, 0.047)], 0.017, 8);
        for (const [y, dy] of [[1.015, 0.04], [2.29, -0.04]] as const) {
          rod(m, "railRed", s, [x, y, z(x, -0.005)], [x, y, z(x, 0.045)], 0.015, 6);
          rod(m, "railRed", s, [x, y, z(x, 0.04)], [x, y + dy, z(x, 0.047)], 0.016, 6);
        }
      });
      m.scope("handles", () => {
        const x = d.handle;
        box(m, "silver", s, x - 0.02, x + 0.02, 1.57, 1.82, z(x, 0.005), z(x, 0.024));
        for (const y of [1.72, 1.63]) rod(m, "silver", s, [x, y, z(x, 0.035)], [x + d.out * 0.1, y, z(x + d.out * 0.1, 0.045)], 0.011, 6);
        box(m, "silver", s, x - 0.015, x + 0.015, 1.41, 1.5, z(x, 0.005), z(x, 0.022));
        rod(m, "silver", s, [x, 1.455, z(x, 0.03)], [x + d.out * 0.07, 1.455, z(x + d.out * 0.07, 0.04)], 0.009, 6);
      });
      m.scope("hinges", () => {
        const x = d.out > 0 ? d.x[1] + 0.025 : d.x[0] - 0.025;
        const at = Math.min(halfAt(x - 0.03), halfAt(x + 0.03));
        for (const y of [0.9, 2.74]) box(m, "red", s, x - 0.03, x + 0.03, y, y + 0.08, at - 0.02, at + 0.03);
      });
    }
  });
  m.scope("louvres", () => {
    const [x0, x1, y0, y1] = [2.05, 2.38, 0.94, 1.355];
    box(m, "redShade", s, x0, x1, y0, y1, HALF - 0.01, HALF + 0.004);
    for (let i = 0; i < 11; i++) { const y = y0 + 0.012 + i * 0.0365; box(m, "louvre", s, x0 + 0.012, x1 - 0.012, y, y + 0.021, HALF - 0.005, HALF + 0.012); }
  });
  m.scope("lettering", () => {
    sideText(m, "yellow", s, "\u010cSD", 0.74, 1.625, 0.135, 0.006, 0.62);
    for (const x of [-3.0, 2.99]) m.scope("class", () => sideText(m, "yellow", s, "2", x, 1.17, 0.25, 0.006, 0.55));
    for (const [t, y] of [["PRI ODSTAVENI", 1.05], ["ZAJISTETE KLINEM", 0.975]] as const) sideText(m, "yellow", s, t, 4.29, y, 0.045, 0.015, 0.4);
    for (const [t, x] of [["M 45 V", 2.62]] as const) sideText(m, "yellow", s, t, x, 0.835, 0.034, 0.006, 0.5);
  });
  m.scope("running number", () => {
    // the plate: a white rim, the class large and the car's own number small
    const [x0, x1, y0, y1] = [0.4, 1.075, 1.335, 1.525];
    const [cls, own] = M131_NUMBERS[unit].replace(" ", "").split(".") as [string, string];
    box(m, "letterWhite", s, x0, x1, y0, y1, HALF - 0.01, HALF + 0.01);
    box(m, "red", s, x0 + 0.012, x1 - 0.012, y0 + 0.012, y1 - 0.012, HALF, HALF + 0.014);
    sideText(m, "letterWhite", s, cls, x0 + 0.205, 1.362, 0.135, 0.018, 0.5);
    sideText(m, "letterWhite", s, own, x0 + 0.51, 1.362, 0.1, 0.018, own.length > 3 ? 0.44 : 0.6);
  });
}

export function m131(params?: ParamValues): MeshBuilder {
  const unit = resolveParams(M131_PARAMS, params).unit as M131Unit;
  const motor = unit === "motorCar";
  const car = new Car({ ...PALETTE, louvre: c("#d8b9b4", 0.6) }, FRAME_131);
  const m = car.m;
  // the doors swing inward through doorways, one leaf each (doors.ts)
  const body: Volume = { ...BODY_131, openings: [1, -1].flatMap((s) => DOORS.map((d) => car.c.doorOpening(s, sideBox(s, d.x, DOOR_Y), SEAM))) };
  m.scope("shell", () => loft(car.c, body));
  m.scope("roof", () => { m131Roof(m); m131Vents(m); });
  m.scope("body", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(car, body, s, unit)); });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => m131End(m, e, M131_NUMBERS[unit]));
  m131Under(car.c, motor);
  if (motor) m.scope("roof equipment", () => m131Cowls(m));
  return m;
}

/** What the distant model lays out in pixel boxes of 0.1 m, as the family's adapter takes them (lodUnits.ts). */
const LOD_BODY: Volume = {
  name: "body",
  section: [[-1.36, 0.74], [1.36, 0.74], [HALF, 0.8], [HALF, GUTTER], [1.42, 3.05], [0.95, 3.27], [0.2, CROWN], [-0.2, CROWN], [-0.95, 3.27], [-1.42, 3.05], [-HALF, GUTTER], [-HALF, 0.8]],
  plan: [[CENTRE - TIP, END_HALF], [CENTRE - TAPER, HALF], [CENTRE + TAPER, HALF], [CENTRE + TIP, END_HALF]],
  top: [[CENTRE - TIP, 3.08], [CENTRE - 5.1, 3.2], [CENTRE - TAPER, CROWN], [CENTRE + TAPER, CROWN], [CENTRE + 5.1, 3.2], [CENTRE + TIP, 3.08]],
  bands: [[0.74, LINE0, "red"], [LINE0, LINE1, "lineWhite"], [LINE1, GUTTER, "red"], [GUTTER, CROWN, "roofGrey"]],
};
const pxBox = (x: Span, y: Span): [number, number, number, number] => [(x[0] + CENTRE) * 10, (5 - y[1]) * 10, (x[1] + CENTRE) * 10, (5 - y[0]) * 10];
const LOD_WINDOWS: SideItem[] = WINDOWS.map((w) => ({ kind: "window", box: pxBox(w, [SILL, HEAD]) }));
const LOD_FRONT: EndItem[] = [[5.4, 11.3], [18.7, 24.6]].map(([a, b]) => ({ kind: "window", box: [a!, 22.7, b!, 30.6] }));

/**
 * The M 131.1 or its trailer for distant views (lodUnits.ts): the body with its sides drawn in to the ends,
 * the arched grey roof, the white line, the end windows, the side window band, the two axles and what hangs
 * between them.
 */
export function m131Lod(params?: ParamValues): MeshBuilder {
  const motor = resolveParams(M131_PARAMS, params).unit === "motorCar";
  return fitUnit({
    palette: { ...DMU_PALETTE, ...PALETTE },
    bodies: [dmuBody(FRAME_131, LOD_BODY, { y0: 0.74, items: LOD_WINDOWS, cabs: [-1, 1], cabItems: LOD_FRONT })],
    parts: [
      axleParts([[-AXLE, WHEEL_R], [AXLE, WHEEL_R]], 0.74),
      motor ? underPart(-2.2, 1.9, 0.25, 0.74, 1.15) : underPart(-2.2, -0.98, 0.21, 0.74, 1.15),
    ],
  }, 100);
}

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CSD_M131_GAME: GameProperties = {
  weight: 25,
  power: 155,
  maxspeed: 80,
  accel: null,
  variants: [
    { params: { unit: "trailer" }, weight: 15, power: 0 },
  ],
};

export const M131_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-csd-m131", game: CSD_M131_GAME, title: "CSD M 131.1 Hurvinek", build: m131, buildLod: m131Lod, params: M131_PARAMS, catalog: DMU_CATALOG, references: "csd-m131" },
];
