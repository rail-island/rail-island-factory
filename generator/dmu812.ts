// The CD 812 "Esmeralda" (the one CD 810 Pars nova rebuilt in 2001 with laminate cab noses) and its 912 driving
// trailer: one design `veh-cd-812` whose `unit` picks the motor car (812 613-8) or the driving trailer (912 001-5).
//
// Both are measured on photographs of these two vehicles through solved cameras (cd812Cab.ts;
// assets/cd-812/SOURCES.md), which the 0.1 m pixels of the native vlakosimdb drawing only approximate
// (COMPARISON.md). The 812 is alike about its middle: a cab at each end, a sliding door behind it, six windows
// 1.494 m apart, short skirts beside the doors and the engine's bulged covers between open running gear. The 912 has
// one cab, at +X; its other end is the coupled end of the trailer it was rebuilt from, drawn as the 810's (no
// photograph shows it whole). The body's section is the 810's. All lengths are model metres, x from the car's middle
// between its buffer faces. See docs/models/czech-dmus.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Box, Pt, Volume } from "./csdCoachParts.ts";
import { ngon } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { DoorMotion } from "./doors.ts";
import { block } from "./vehicleParts.ts";
import { emblem } from "./cd163.ts";
import { letters, wordWidth } from "./letters.ts";
import { Car, DMU_CATALOG, DMU_PALETTE, enumParam, tractionNumber, type CarFrame, type PxBox, type SideItem } from "./dmuKit.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { axleParts, dmuBody, fitUnit, noseEnd, paintOver, underPart } from "./lodUnits.ts";
import { CROWN, D_JOIN as REAR_JOIN, EAVE, cab810, type Paint810 } from "./cd810Cab.ts";
import { D_JOIN, HALF, LINE_LOW, LINE_TOP, LOW, SHOULDER, SKIRT_TOP, WHITE_TOP, cab812, noseSpec } from "./cd812Cab.ts";
import { AXLE_HALF, SOLE, WHEEL_R, axle812, belly, under812, under912 } from "./cd812Under.ts";

export type Cd812Unit = "motorCar" | "drivingTrailer";

export const CD812_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    motorCar: "Motor car",
    drivingTrailer: "Driving trailer",
  }),
];

/** The published 812 length over the buffers (14.47 m) over the native drawing's 15.0 m (dmuComparison.ts). */
export const K812 = 14.47 / 15.0;

/** The running numbers, both photographed (assets/cd-812/PHOTOS.md). */
export function cd812Number(unit: Cd812Unit): string {
  return unit === "motorCar" ? tractionNumber("812", "613") : tractionNumber("912", "001");
}

const c = (color: string, roughness = 0.5, metallic = 0): MaterialSpec => ({ color, roughness, ...(metallic ? { metallic } : {}) });

const PALETTE: Record<string, MaterialSpec> = {
  green: c("#4cb33f"),
  white: c("#f1f2ef"),
  greyLine: c("#8a949f"),
  skirtGrey: c("#a2abb4", 0.6),
  skirtShade: c("#6f7881", 0.7),
  silver: c("#b9bdc2", 0.4, 0.2),
  silverShade: c("#969ba1", 0.45, 0.2),
  silverDark: c("#54585d", 0.5, 0.2),
  roofTan: c("#8d8478", 0.85),
  frame: c("#a9afb5", 0.5, 0.1),
  gutter: c("#38503a", 0.8),
  apronYellow: c("#f0c419"),
  signBlack: c("#202020", 0.6),
  socketRed: c("#b3261f", 0.45),
  lidGrey: c("#8f979e", 0.45, 0.2),
  plateRed: c("#c63a26", 0.5),
  buttonGreen: c("#1d7a5c", 0.5),
  hoseRed: c("#b3251e", 0.6),
  deskTop: c("#cfd8c4", 0.8),
  sunBlind: c("#c4c3bb", 0.85),
  lampTail: { color: "#cf4a4c", roughness: 0.3, lamp: { role: "tail" } },
  // the open running gear: brown with rust and brake dust where the light catches it
  coil: c("#7a5f50", 0.8),
  grimeLight: c("#75695f", 0.85),
  damper: c("#9aa0a3", 0.7),
  sandBox: c("#635c55", 0.85),
  louvre: c("#4a4a48", 0.85),
  coverJoint: c("#6b747c", 0.7),
  chrome: c("#c3c7ca", 0.3, 0.5),
  buffer: c("#34373a", 0.8),
};

// ---------------------------------------------------------------------------
// The body

/** Half the length over the buffers, and the cab's face and the trailer's rear end before the buffers' reach. */
const HEAD = 14.47 / 2;
const BUF = 0.4335;
const X_TIP = HEAD - BUF;
/** Source x runs from the rear buffer face in model metres. */
const FRAME: CarFrame = { kx: 1, ky: 1, kz: 1, centre: HEAD, sideH: 4, frontH: 4 };

/** The cross-section: flat sides to the gutter at 3.04 m, the rounded shoulder, the shallow arch. */
const ROUND: Pt[] = HALF.slice(1, -1).map(([y, z]): Pt => [z, y]);
const SECTION: Pt[] = [[-1.5, 0], [1.5, 0], ...ROUND, [0, CROWN], ...[...ROUND].reverse().map(([z, y]): Pt => [-z, y])];

const BANDS: Array<[number, number, string]> = [[0.45, SKIRT_TOP, "skirtGrey"], [SKIRT_TOP, LINE_LOW, "white"], [LINE_LOW, LINE_TOP, "greyLine"], [LINE_TOP, WHITE_TOP, "white"], [WHITE_TOP, SHOULDER, "green"], [SHOULDER, CROWN, "roofTan"]];

/** A side window: model x and heights, `bar` the transom's foot, `side` where only one side has it. */
interface Win { x0: number; x1: number; y0: number; y1: number; bar?: number; side?: number; name: string }
interface DoorSpec { x0: number; x1: number; y0: number; y1: number; lights: Pt[]; ly0: number; ly1: number; opens: DoorMotion }
interface Layout { rear: number; windows: Win[]; doors: DoorSpec[]; bottom: Pt[] }

const SILL = 2.01;
const TOP = 2.855;
const win = (x0: number, x1: number, bar = true, name = "window"): Win => ({ x0, x1, y0: SILL, y1: TOP, name, ...(bar ? { bar: 2.415 } : {}) });
const low = (x0: number, x1: number, bar: boolean, side?: number): Win => ({ x0, x1, y0: 1.47, y1: 2.31, name: "low window", ...(bar ? { bar: 1.87 } : {}), ...(side !== undefined ? { side } : {}) });
/** The single door behind a cab, sliding along the outside toward the car's middle: a tall narrow light. */
const single = (e: number): DoorSpec => {
  const x0 = e > 0 ? 4.72 : -5.505, m = x0 + 0.3925;
  return { x0, x1: x0 + 0.785, y0: LOW + 0.012, y1: 3.02, lights: [[m - 0.225, m + 0.225]], ly0: 1.615, ly1: 2.745, opens: { kind: "plug", leaves: 1, toward: e > 0 ? "low" : "high" } };
};

/** The skirts stand only beside the doors, their inner edges slanting; between them the floor line. */
const LAYOUT_812: Layout = {
  rear: -X_TIP + D_JOIN,
  windows: [-3.735, -2.241, -0.747, 0.747, 2.241, 3.735].map((x) => win(x - 0.635, x + 0.635, Math.abs(x) < 3)),
  doors: [single(-1), single(1)],
  bottom: [[-X_TIP + D_JOIN, LOW], [-4.47, LOW], [-4.27, SOLE], [4.27, SOLE], [4.47, LOW], [X_TIP - D_JOIN, LOW]],
};

/** The 912: a tall narrow window behind the cab, the low middle with the double door, the raised rear part. */
const LAYOUT_912: Layout = {
  rear: -X_TIP + REAR_JOIN,
  windows: [
    { ...win(-6.48, -6.06, false, "end window"), y1: 2.95 },
    win(-5.45, -4.93, false, "narrow window"),
    win(-4.33, -3.1),
    low(-2.63, -1.38, true),
    low(1.83, 2.39, false, 1), low(1.4, 2.65, true, -1),
    win(3.095, 4.33),
    win(4.65, 5.235, false, "narrow window"),
  ],
  doors: [{ x0: -0.765, x1: 0.785, y0: LOW + 0.012, y1: 2.745, lights: [[-0.59, -0.18], [0.2, 0.61]], ly0: 1.465, ly1: 2.575, opens: { kind: "plug", leaves: 2 } }],
  bottom: [[-X_TIP + REAR_JOIN, LOW], [-4.98, LOW], [-4.93, SOLE], [-3.4, SOLE], [-3.1, LOW], [2.96, LOW], [3.275, SOLE], [4.64, SOLE], [4.77, LOW], [X_TIP - D_JOIN, LOW]],
};

const bx = (x0: number, x1: number, y0: number, y1: number): Box => ({ x0: x0 + HEAD, x1: x1 + HEAD, y0, y1 });
/** The same as a native pixel box of the frame. */
const px = (w: { x0: number; x1: number; y0: number; y1: number }): PxBox => [(w.x0 + HEAD) * 10, (4 - w.y1) * 10, (w.x1 + HEAD) * 10, (4 - w.y0) * 10];

const bodyOf = (L: Layout): Volume => ({
  name: "body",
  section: SECTION,
  plan: [[L.rear + HEAD, 1.5], [X_TIP - D_JOIN + HEAD, 1.5]],
  bottom: L.bottom.map(([x, y]): Pt => [x + HEAD, y]),
  bands: BANDS,
});

// ---------------------------------------------------------------------------
// The sides' marks: flat, `proud` off the side, from the reader's left edge x and the foot y

type Put = (mat: string, x: number, y: number, tris: ReadonlyArray<readonly [number, number]>, proud?: number) => void;
const putOn = (m: MeshBuilder, s: number): Put => (mat, x, y, tris, proud = 0.006) => m.facets(mat, tris.map(([u, v]): Vec3 => [x + s * u, y + v, s * (1.5 + proud)]), [0, 0, s]);
const word = (text: string, h: number, w: number): Pt[] => {
  const st = { width: 0.55, weight: 0.17, gap: 0.16 };
  const k = w / wordWidth(text, h, st);
  return letters(text, 0, 0, h, false, { ...st, width: 0.55 * k, gap: 0.16 * k });
};
const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]];
/** A box's outline, t thick. */
const outline = (w: number, h: number, t: number): Pt[] => [...rect(0, 0, w, t), ...rect(0, h - t, w, h), ...rect(0, t, t, h - t), ...rect(w - t, t, w, h - t)];
const disc = (rx: number, ry: number, k = 12): Pt[] => {
  const at = (i: number): Pt => [rx * Math.cos((2 * Math.PI * i) / k), ry * Math.sin((2 * Math.PI * i) / k)];
  return Array.from({ length: k - 2 }, (_, i) => [at(0), at(i + 1), at(i + 2)]).flat();
};

/** What a door leaf carries under its light: the class box with its pictogram, the button and the handle. `toEnd`: the reader's side of the button. */
function leafMarks(m: MeshBuilder, s: number, mid: number, toEnd: number, top: number): void {
  const put = putOn(m, s);
  const x = (u: number) => mid + s * u;
  const P = 0.016;
  m.scope("class", () => {
    put("signBlack", x(-0.15), top - 0.47, outline(0.3, 0.45, 0.009), P);
    put("signBlack", x(-0.141), top - 0.325, rect(0, 0, 0.282, 0.009), P);
    put("signBlack", x(-0.062), top - 0.285, word("2", 0.22, 0.124), P);
    // the pictogram: no smoking
    put("signBlack", x(-0.05), top - 0.44, [[0, 0.01], [0.015, 0], [0.105, 0.09], [0, 0.01], [0.105, 0.09], [0.09, 0.1], ...rect(0, 0.045, 0.11, 0.058)], P);
  });
  m.scope("button", () => {
    put("buttonGreen", x(toEnd * 0.28), top - 0.085, disc(0.042, 0.042, 10), P + 0.004);
    put("white", x(toEnd * 0.28 - 0.035), top - 0.025, rect(0, 0, 0.07, 0.03), P);
    put("signBlack", x(toEnd * 0.28 - 0.016), top - 0.36, rect(0, 0, 0.032, 0.14), P);
  });
  m.scope("handle", () => m.slab("black", [[x(-toEnd * 0.29 - 0.014), top - 0.21, s * 1.517], [x(-toEnd * 0.29 + 0.014), top - 0.21, s * 1.517], [x(-toEnd * 0.29 + 0.014), top - 0.1, s * 1.517], [x(-toEnd * 0.29 - 0.014), top - 0.1, s * 1.517]], [0, 0, s * 0.012]));
}

/** The lettering and plates of side s (the heights and places of 812 613-8 and 912 001-5 in CD's service, 2005 to 2008). */
function sideMarks(m: MeshBuilder, unit: Cd812Unit, s: number): void {
  const put = putOn(m, s);
  const motor = unit === "motorCar";
  const number = cd812Number(unit);
  const H = 0.39;
  // both sides' emblem stands toward the reader's left
  m.scope("emblem", () => put("signBlack", motor ? (s > 0 ? -3.42 : 3.18) : s > 0 ? -4.22 : 4.0, 1.3, emblem(0, 0, H, false).map(([u, v]): Pt => [u, v])));
  m.scope("running number", () => {
    if (motor) return put("signBlack", s > 0 ? 0.3 : 0.98, 1.365, word(number, 0.095, 0.69));
    const x = s > 0 ? -2.32 : 2.35;
    put("signBlack", x, 1.35, word(number, 0.095, 0.62));
    put("signBlack", x + s * 0.06, 1.22, word("BFBDTAX", 0.08, 0.5));
  });
  if (motor) {
    m.scope("display", () => {
      // a riveted white field with the small display in it
      const x = s > 0 ? -0.05 : 1.34;
      put("coverJoint", x, 1.55, outline(1.42, 0.33, 0.006));
      put("louvre", x + s * 0.3, 1.675, rect(0, 0, 0.72, 0.1), 0.008);
    });
    if (s < 0) m.scope("destination holder", () => {
      const q = (a: number, b: number, y0: number, y1: number, z: number): Vec3[] => [[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]];
      m.slab("coverJoint", q(-1.02, -0.3, 1.46, 1.83, -1.522), [0, 0, 0.018]);
      m.slab("skirtGrey", q(-0.97, -0.35, 1.5, 1.81, -1.528), [0, 0, 0.01]);
    });
    // the emergency door release on its oval white plate beside each door
    m.scope("door releases", () => {
      for (const x of [-4.28, 4.28]) {
        put("coverJoint", x, 1.69, disc(0.07, 0.125, 14), 0.005);
        put("white", x, 1.69, disc(0.062, 0.117, 14), 0.008);
        put("plateRed", x - s * 0.035, 1.645, rect(0, 0, 0.07, 0.1), 0.011);
      }
    });
    // the wheelbase and the length, at the reader's left
    m.scope("dimensions", () => {
      put("signBlack", s > 0 ? -3.85 : 3.85, 1.01, word("8.00 M", 0.042, 0.2));
      put("signBlack", s > 0 ? -3.88 : 3.88, 0.958, word("14.47 M", 0.042, 0.27));
    });
    return;
  }
  m.scope("tail disc holder", () => {
    put("coverJoint", s > 0 ? -0.95 : 1.0, 1.13, disc(0.05, 0.115, 12), 0.006);
    put("plateRed", s > 0 ? -0.95 : 1.0, 1.13, disc(0.036, 0.09, 12), 0.01);
  });
  m.scope("hatch", () => {
    // the cover's joint in the low skirt ahead of the door
    for (const r of [rect(0, 0, 0.01, 0.43), rect(-1.7, 0, 0, 0.01)]) m.facets("coverJoint", r.map(([u, v]): Vec3 => [2.64 + u, 0.585 + v, s * 1.504]), [0, 0, s]);
    m.facets("coverJoint", rect(0, 0, 0.01, SKIRT_TOP - LOW - 0.01).map(([u, v]): Vec3 => [5.46 + u, LOW + 0.005 + v, s * 1.504]), [0, 0, s]);
  });
}

// ---------------------------------------------------------------------------
// The cars

/** The trailer's coupled end: the 810 family's, in this livery. */
const REAR: Paint810 = {
  palette: {}, bands: BANDS,
  face: [[0.7, SKIRT_TOP, "skirtGrey"], [SKIRT_TOP, LINE_LOW, "white"], [LINE_LOW, LINE_TOP, "greyLine"], [LINE_TOP, WHITE_TOP, "white"], [WHITE_TOP, EAVE, "green"]],
  cap: "green", roof: "green", apron: "skirtGrey", beamTop: 0.98, housing: "white", rubber: "rubber", bottle: "black", rail: "frame",
  text: [{ text: cd812Number("drivingTrailer"), lat: -1.28, y: 1.27, h: 0.1 }], ink: "signBlack",
};

function esmeralda(unit: Cd812Unit): MeshBuilder {
  const motor = unit === "motorCar";
  const car = new Car(PALETTE, FRAME);
  const m = car.m;
  const L = motor ? LAYOUT_812 : LAYOUT_912;
  const leaf = (d: DoorSpec) => bx(d.x0, d.x1, d.y0, d.y1);
  const body = car.volume(bodyOf(L), [1, -1].flatMap((s) => L.doors.map((d) => car.c.doorOpening(s, leaf(d), 0.022))));
  m.scope("body", () => {
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("gutter", () => block(m, "gutter", L.rear + 0.01, X_TIP - D_JOIN - 0.002, EAVE - 0.012, EAVE + 0.012, ...((s > 0 ? [1.49, 1.516] : [-1.516, -1.49]) as [number, number])));
        m.scope("windows", () => {
          const counts = new Map<string, number>();
          for (const w of L.windows) {
            if (w.side !== undefined && w.side !== s) continue;
            const i = (counts.get(w.name) ?? 0) + 1;
            counts.set(w.name, i);
            m.scope(`${w.name} ${i}`, () => car.c.window(body, s, bx(w.x0, w.x1, w.y0, w.y1), { fw: 0.05, round: 0.1, thin: true, ...(w.bar !== undefined ? { sash: w.bar } : {}) }));
          }
        });
        m.scope("doors", () =>
          L.doors.forEach((d, i) =>
            m.scope(`door ${i + 1}`, () =>
              car.c.door(body, s, leaf(d), "green", {
                seam: 0.022,
                opens: d.opens,
                leafWork: (clip) =>
                  d.lights.forEach(([a, b], j) => {
                    const g = clip(bx(a, b, d.ly0, d.ly1));
                    if (!g) return;
                    car.c.m.scope(`glass ${j + 1}`, () => car.c.window(body, s, g, { fw: 0.03, frame: "rubber", round: 0.1 }));
                    // the class box on a single door and on the double door's leaf at the reader's left
                    if (d.lights.length === 1 || j === (s > 0 ? 0 : 1)) leafMarks(car.c.m, s, (a + b) / 2, d.lights.length === 1 ? s * Math.sign(d.x0) : 1, d.ly0 - 0.04);
                  }),
              }),
            ),
          ),
        );
        sideMarks(m, unit, s);
      });
  });
  const number = cd812Number(unit);
  m.scope("front end", () => cab812(m, X_TIP, BUF, { number, mark: motor ? "2" : "1", socket: motor ? "caps" : "lid", blind: true, jumper: !motor, ...(motor ? {} : { depot: "DKV PLZEN" }) }));
  if (motor) m.turned(0, () => m.scope("rear end", () => cab812(m, X_TIP, BUF, { number, mark: "1", socket: "caps", blind: false, jumper: false })));
  else
    m.scope("rear end", () => {
      cab810(car, -1, REAR, X_TIP, HEAD);
      // the skirts run on to the corner
      m.scope("skirts", () => { for (const s of [-1, 1]) block(m, "skirtGrey", -X_TIP + 0.12, L.rear + 0.004, LOW, 0.702, ...((s > 0 ? [1.46, 1.498] : [-1.498, -1.46]) as [number, number])); });
    });
  m.scope("running gear", () => {
    for (const [i, e] of [-1, 1].entries()) m.scope(`axle ${i + 1}`, () => axle812(car, e * AXLE_HALF, e));
  });
  m.scope("underframe", () => {
    belly(m, L.bottom);
    if (motor) under812(m);
    else under912(m, LOW);
  });
  if (motor)
    m.scope("roof equipment", () => {
      // the silencer lying on the roof's right edge toward the -X end, its outlet standing beside it
      m.scope("exhaust", () => {
        m.sweep("grimeLight", "x", ngon(10, 0.1, 0, 1.22, 3.27), -3.64, ngon(10, 0.1, 0, 1.22, 3.27), -2.84);
        for (const x of [-3.5, -2.98]) block(m, "roofTan", x - 0.03, x + 0.03, 3.12, 3.3, 1.13, 1.31);
        m.prism("exhaust", ngon(10, 0.11, 0, -3.2, 0.65), 3.33, 3.53);
        m.rod("exhaust", [-3.2, 3.38, 0.65], [-3.2, 3.3, 1.2], 0.06, 6);
      });
      // the radio posts on the ridge
      m.scope("aerials", () => {
        m.prism("green", ngon(8, 0.05, 0, -5.87, 0.05), 3.4, 3.76);
        m.prism("green", ngon(6, 0.022, 0, -2.1, 0), 3.4, 3.74);
        m.rod("black", [-5.87, 3.66, -0.16], [-5.87, 3.66, 0.26], 0.007, 4);
      });
    });
  return m;
}

export function cd812(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD812_PARAMS, params);
  return esmeralda(p.unit as Cd812Unit);
}

/**
 * The 812 / 912 for distant views (lodUnits.ts): the side's bands, the cab face upright to the silver mask with the
 * raked screen over it, the trailer's near-upright rear, the side windows, the engine covers, the front panel, the axles.
 */
export function cd812Lod(params?: ParamValues): MeshBuilder {
  const unit = resolveParams(CD812_PARAMS, params).unit as Cd812Unit;
  const motor = unit === "motorCar";
  const L = motor ? LAYOUT_812 : LAYOUT_912;
  const y0 = motor ? SOLE : LOW;
  const bands: Array<[number, number, string]> = [...(motor ? [] : [[y0, SKIRT_TOP, "skirtGrey"] as [number, number, string]]), [motor ? y0 : SKIRT_TOP, WHITE_TOP, "white"], [WHITE_TOP, SHOULDER, "green"], [SHOULDER, CROWN, "roofTan"]];
  const flat: Pt[] = [[0.18, 0.02], [CROWN, 0.02]];
  const face = paintOver([[y0, LINE_TOP, "skirtGrey"], [LINE_TOP, EAVE, "green"], [EAVE, CROWN, "silver"]], [1.42, 2.013, "silver"]);
  const cab = (e: number) => noseEnd({ ...noseSpec(X_TIP), e, profile: [[0.18, 0.02], [2.013, 0.02], [EAVE, 0.25], [CROWN, 0.6]], corner: flat, cornerDepth: flat, bulge: 0 }, face, [{ u: [-1.14, 1.14], y: [2.05, 3.0], mat: LOD_GLASS }]);
  const end = noseEnd({ e: -1, xTip: X_TIP, profile: [[0.18, 0.02], [CROWN, 0.08]], half: HALF, corner: flat, bulge: 0, rows: [0.18, EAVE, CROWN] }, bands, [-1, 1].map((s) => ({ u: [s > 0 ? 0.1 : -1.3, s > 0 ? 1.3 : -0.1] as const, y: [2.1, 2.92] as const, mat: LOD_GLASS })));
  const items = L.windows.filter((w) => w.name === "window").map((w): SideItem => ({ kind: "window", box: px(w) }));
  // the trailer's upper windows as one strip at either end; the grey line and the low windows are given up
  const strips = motor ? {} : { windows: [[-5.3, -3.1], [3.1, 5.23]].map(([a, b]) => ({ u: [a!, b!] as const, y: [2.03, 2.84] as const, mat: LOD_GLASS })) };
  const body = dmuBody(FRAME, { ...bodyOf(L), plan: [[BUF, 1.5], [2 * HEAD - BUF, 1.5]], bands }, { y0, items, ...strips, front: cab(1), rear: motor ? cab(-1) : end });
  return fitUnit({
    palette: { ...DMU_PALETTE, ...PALETTE },
    bodies: [body],
    parts: [
      axleParts([[-AXLE_HALF, WHEEL_R], [AXLE_HALF, WHEEL_R]], y0),
      underPart(X_TIP - 0.6, X_TIP - 0.06, 0.2, y0, 1.3, 1e5, undefined, "skirtGrey"),
      ...(motor ? [underPart(-X_TIP + 0.06, -X_TIP + 0.6, 0.2, y0, 1.3, 1e5, undefined, "skirtGrey"), underPart(-2.4, 2.35, 0.47, y0, 1.45, 1e6, undefined, "skirtGrey")] : []),
    ],
  }, 100);
}

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CD_812_GAME: GameProperties = {
  weight: 20.7,
  power: 240,
  maxspeed: 80,
  accel: null,
  variants: [
    { params: { unit: "drivingTrailer" }, power: 0 },
  ],
};

export const DMU812_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-cd-812", game: CD_812_GAME, title: "CD 812 / 912 Esmeralda", build: cd812, buildLod: cd812Lod, params: CD812_PARAMS, catalog: DMU_CATALOG, references: "cd-812" },
];
