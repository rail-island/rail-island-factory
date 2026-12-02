// Iveco Streetway (docs/models/prague-fleet.md): the low-floor city bus Otokar builds
// for Iveco Bus in Sakarya (Turkey) on its Kent C, sold since 2021 (the 12M; the
// articulated 18M from 2022). Prague (DPP) took 100 Streetway 12M (4101-4200,
// 2023-2025) and 52 Streetway 18M (from 5101, 2023-) in the 18.75 m version, in the
// PID livery: light grey, red blocks round the wheels from the skirt to the window
// sill with red stripes on the roof's edge over them, the glazing in a black band to
// the eave; the face's black mask under the tall windscreen, the red block on its
// left half from the mask to the bumper crossed by the dark lamp band; the tail's
// black upper panel with the engine's louvre, the red left half under it. Modelled
// with the original face (4101-4183 and the first 18Ms; 4184 on have a new mask),
// a refined world bus (worldBusKit.ts, `detail: true`) at the published size
// (cs.wikipedia infoboxes: 12.0 m, wheelbase 5.9 m, overhangs 2.7 / 3.4 m; 18.75 m,
// wheelbases 5.9 + 6.74 m, rear overhang 3.41 m; 2.54 m wide, 3.245 m high over the
// air conditioning), the side positions from 1-D projective fits of the photographs
// in assets/iveco-streetway/. The id is stored in the game's saved maps: never rename it.

import type { MeshBuilder } from "../meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import { endLamp, endLettering, endShape, endSlab, sideSlab } from "../busKit.ts";
import { roofBox, type CityCtx } from "../cityBuses.ts";
import { block } from "../vehicleParts.ts";
import { worldBus, worldBusLod, type Band, type WorldBusSpec } from "../worldBusKit.ts";
import { lowFloor, g, type WorldBus } from "../worldBuses.ts";

export const STREETWAY_PARAMS: readonly ParamSpec[] = [
  { name: "length", title: "Length", default: "12m", values: [{ value: "12m", title: "12M" }, { value: "18m", title: "18M" }] },
];

/** PID light grey, PID red, the black of the glazing band and the masks, PID's pictogram blue. */
const STREETWAY_WHITE = "#dfe1e3";
const STREETWAY_RED = "#e2141c";
const STREETWAY_BLACK = "#1b1d21";
const STREETWAY_BLUE = "#2f62b4";

/** The body's crown (the air conditioning stands to the published 3.245 m); the eave is 0.13 m under it. */
const STREETWAY_ROOF = 3.05;
const STREETWAY_AC = 3.245;
/** The glazing band's foot (the red blocks' top) and the panes' head (a black cant panel over them to the eave). */
const STREETWAY_SILL = 1.42;
const STREETWAY_HEAD = 2.5;
/** The face's black mask under the windscreen: its foot, and the glass's foot. */
const STREETWAY_MASK = 1.0;
const STREETWAY_SCREEN = 1.36;

/** The red blocks round the wheels, metres from the nose (both sides; the left's first runs on to 3.9 m). */
const pidBlocks = (long: boolean): Array<[number, number]> =>
  long ? [[1.8, 3.42], [7.55, 9.9], [14.25, 16.3]] : [[1.8, 3.42], [7.85, 9.8]];

/** The side paint: the red blocks to the sill, the stripes on the roof's edge over them, the black glazing band. */
function streetwayPaint(long: boolean, length: number, eave: number): Band[] {
  const out: Band[] = [];
  for (const [u0, u1] of pidBlocks(long)) out.push([u0, u1, 0.2, STREETWAY_SILL, "red"], [u0 + 0.1, u1 + 0.1, eave - 0.1, eave + 0.005, "red"]);
  // the glazing and the cant panel over it, along the sides only, behind the nose's rounded corners
  // (the face under the windscreen keeps the body colour, as on the Urbanway; the tail has its own)
  out.push([0.5, length - 0.25, STREETWAY_SILL, eave - 0.12, "band"]);
  return out;
}

export function streetwaySpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(STREETWAY_PARAMS, p);
  const long = v.length === "18m";
  const length = long ? 18.75 : 12.0;
  const axles: WorldBusSpec["axles"] = long ? [{ at: 2.7 }, { at: 8.6 }, { at: 15.34, drive: true }] : [{ at: 2.7 }, { at: 8.6, drive: true }];
  // the doors on the right: the 12M's middle door between the axles and its rear one behind the rear axle;
  // the 18M's second door ahead of the middle axle, the rear body's two either side of its axle
  const doors: Array<[number, number]> = long
    ? [[0.3, 1.6], [6.15, 7.42], [12.8, 14.1], [16.35, 17.62]]
    : [[0.3, 1.6], [5.0, 6.27], [9.88, 11.15]];
  const base = lowFloor({
    length, height: STREETWAY_ROOF, axles, doors, rake: 0.14, width: 2.54,
    ...(long ? { bodies: [[0, 9.9], [11.1, length]] as Array<[number, number]> } : {}),
    livery: { body: STREETWAY_WHITE, red: STREETWAY_RED, skirt: STREETWAY_WHITE, band: STREETWAY_BLACK, pod: STREETWAY_WHITE, mask: STREETWAY_BLACK, pict: STREETWAY_BLUE, mesh: "#2c2f34", slat: "#6a6e74", bumper: STREETWAY_WHITE },
    // the air conditioning over each body, the engine's cooling low over the tail
    roof: long
      ? [[4.8, 9.3, 0.95, STREETWAY_AC, "pod"], [11.5, 15.9, 0.95, STREETWAY_AC - 0.03, "pod"], [16.4, 18.35, 0.85, 3.14, "pod"]]
      : [[1.8, 5.2, 0.95, STREETWAY_AC, "pod"], [9.7, 11.6, 0.85, 3.14, "pod"]],
  });
  const eave = base.eave;
  return {
    ...base,
    // the face's corners round back 0.45 m along the side and 0.28 m across
    front: { ...base.front, chamfer: [0.45, 0.28] },
    rear: { ...base.rear, chamfer: [0.3, 0.16] },
    floor: 0.3,
    door: { ...base.door, top: 2.64, panes: [[0.45, 2.56]] },
    pane: { glass: [STREETWAY_SILL + 0.04, STREETWAY_HEAD], inset: 0.02, glassMat: "glass" },
    pitch: 1.45,
    paint: streetwayPaint(long, length, eave),
    // the tall windscreen nearly as wide as the face, the display behind its top
    screen: { y0: STREETWAY_SCREEN, y1: eave - 0.03, half: 1.27 - 0.1, sign: [eave - 0.3, eave - 0.06] },
    lamps: { kind: "corner", y0: 0.6, y1: 0.76, w: 0.4 },
    grille: undefined,
    // the tail's black panel is drawn in extras; the lamp clusters on the corners from 0.72 m
    back: { lamps: 0.72 },
    finish: { badge: null, bumper: null, name: null },
    mirrors: "ear",
    detail: true,
    extras: (c, s) => streetwayExtras(c, s, long),
  };
}

/** The Streetway's own fittings: the PID face and tail, the left side's longer first block, hatches, the exhaust. */
function streetwayExtras(c: CityCtx, s: WorldBusSpec, long: boolean): void {
  const hw = c.hw;
  const eave = s.eave;
  c.d.fit("streetway nose", c.nose, () => {
    const m = c.m();
    const f = c.frame;
    // the black mask from the windscreen's foot down to 1.0 m, the pictograms and the fleet number on it
    endSlab(m, "mask", f, 1, -hw + 0.03, hw - 0.03, STREETWAY_MASK, STREETWAY_SCREEN - 0.03, 0.005);
    for (const z of [0.97, 0.8, 0.63]) endLamp(m, "pict", f, 1, z, 1.2, 0.055, 0.012, undefined, 10);
    endLettering(m, f, 1, -0.9, -0.6, 1.1, 0.08, 0.012, "body");
    // PID's red block on the left half, from the mask to the bumper's foot
    endSlab(m, "red", f, 1, -hw + 0.17, -0.25, 0.35, STREETWAY_MASK + 0.01, 0.003);
    // the dark lamp band: a thin strip low across the middle (0.53-0.63 m), its top sloping
    // up from 0.6 m out to the lamps in the corners (0.86 m at the outer edge); the face
    // round it keeps the body colour
    const zc = hw - 0.3; // inside the plan's rounded corner, where the face is flat
    endSlab(m, "frame", f, 1, -zc, zc, 0.53, 0.63, 0.006);
    for (const sd of [-1, 1]) {
      endSlab(m, "frame", f, 1, sd > 0 ? zc : -hw + 0.02, sd > 0 ? hw - 0.02 : -zc, 0.55, 0.86, 0.006);
      endShape(m, "frame", f, 1, sd > 0 ? [[0.6, 0.63], [zc, 0.63], [zc, 0.86]] : [[-zc, 0.63], [-0.6, 0.63], [-zc, 0.86]], 0.006);
    }
    // the maker's name over the band, PID's name in red beside it, the DPP emblem on the red
    endLettering(m, f, 1, -0.57, 0.04, 0.77, 0.1, 0.012, "chrome");
    endLettering(m, f, 1, 0.1, 0.37, 0.78, 0.1, 0.01, "red");
    endLamp(m, "body", f, 1, -0.7, 0.78, 0.06, 0.01, undefined, 12);
  });
  c.d.fit("streetway tail", c.tail, () => {
    const m = c.m();
    const f = c.frame;
    // the black upper panel from 1.5 m to the roof, its foot's corners cut off
    endSlab(m, "mask", f, -1, -hw + 0.12, hw - 0.12, 1.62, eave - 0.02, 0.006);
    endSlab(m, "mask", f, -1, -hw + 0.3, hw - 0.3, 1.5, 1.62, 0.006);
    for (const sd of [-1, 1]) endShape(m, "mask", f, -1, sd > 0 ? [[hw - 0.3, 1.5], [hw - 0.12, 1.62], [hw - 0.3, 1.62]] : [[-hw + 0.3, 1.5], [-hw + 0.3, 1.62], [-hw + 0.12, 1.62]], 0.006);
    // the engine's louvre on the left half, the route display right of the middle, the maker's name at the foot
    endSlab(m, "frame", f, -1, -hw + 0.2, -0.35, 1.84, 2.62, 0.012);
    for (let i = 0; i < 10; i++) {
      const y = 1.88 + i * 0.072;
      endSlab(m, "slat", f, -1, -hw + 0.24, -0.39, y, y + 0.032, 0.02);
    }
    endSlab(m, "sign", f, -1, 0.05, 0.45, 2.48, 2.7, 0.012);
    endSlab(m, "signText", f, -1, 0.1, 0.4, 2.53, 2.65, 0.016);
    endLettering(m, f, -1, -0.25, 0.25, 1.58, 0.05, 0.012, "chrome");
    // PID's red left half under the panel, the fleet number on it
    endSlab(m, "red", f, -1, -hw + 0.03, -0.3, 0.33, 1.5, 0.003);
    endLettering(m, f, -1, -1.0, -0.62, 1.38, 0.08, 0.008, "body");
    // the marker lamps at the roof's corners
    for (const sd of [-1, 1]) endLamp(m, "lampHead", f, -1, sd * (hw - 0.17), eave - 0.08, 0.04, 0.014, "frame", 8);
    // the plate on the red's edge, low
    endSlab(m, "plate", f, -1, -0.5, 0.02, 0.42, 0.53, 0.012);
  });
  // the left side's first red block runs on behind the arch to 3.9 m (the right one stops at 3.42)
  const [b0, b1] = [c.x(3.9), c.x(3.42)];
  c.d.fit("pid left block", (b0 + b1) / 2, () => sideSlab(c.m(), "red", c.frame, -1, b0, b1, 0.32, STREETWAY_SILL, 0.003));
  // the model name on the black cant panel behind the front door
  const xn = c.x(2.3);
  c.d.fit("names", xn, () => {
    for (const sd of [-1, 1]) sideSlab(c.m(), "chrome", c.frame, sd, xn - 0.35, xn + 0.35, eave - 0.36, eave - 0.32, 0.012);
  });
  // the louvred engine flap low on the right side behind the last door
  const [l0, l1] = [c.x(s.length - 0.25), c.x(s.length - 0.95)];
  c.d.fit("engine flap", (l0 + l1) / 2, () => {
    const m = c.m();
    sideSlab(m, "frame", c.frame, 1, l0, l1, 0.38, 0.72, 0.008);
    for (let y = 0.42; y < 0.68; y += 0.06) sideSlab(m, "mesh", c.frame, 1, l0 + 0.04, l1 - 0.04, y, y + 0.03, 0.016);
  });
  // roof hatches
  const hatchUs = long ? [3.3, 16.0 - 0.6] : [7.2];
  for (const u of hatchUs) {
    const [x0, x1] = [c.x(u + 0.36), c.x(u - 0.36)];
    roofBox(c, "roof hatches", x0, x1, -0.42, 0.42, s.height + 0.035, "frame", s.height - 0.06);
    c.d.fit("roof hatches", (x0 + x1) / 2, () => block(c.m(), "pod", x0 + 0.04, x1 - 0.04, s.height + 0.03, s.height + 0.065, -0.38, 0.38));
  }
}

export function ivecoStreetway(p?: ParamValues): MeshBuilder { return worldBus(streetwaySpec(p)); }
export function ivecoStreetwayLod(p?: ParamValues): MeshBuilder { return worldBusLod(streetwaySpec(p)); }

export const IVECO_STREETWAY: WorldBus = {
  id: "veh-iveco-streetway", title: "Iveco Streetway", spec: streetwaySpec, build: ivecoStreetway, buildLod: ivecoStreetwayLod,
  params: STREETWAY_PARAMS, lodTriangles: 200,
  // Cursor 9 diesel, 228 kW (12M) and 265 kW (18M, cs.wikipedia); 17.79 t empty for the 18.75 m 18M, the 12M about 11.5 t (approx.)
  game: g(11.5, 228, 80, [{ params: { length: "18m" }, weight: 17.8, power: 265 }]),
  references: "iveco-streetway",
};
