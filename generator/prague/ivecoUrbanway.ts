// Iveco Urbanway (docs/models/prague-fleet.md): the low-floor city bus Iveco Bus has
// built in Annonay (FR) and Vysoke Myto (CZ) since 2013, the Irisbus Citelis's
// successor. Prague (DPP) took 71 Urbanway 18M Hybrids in 2024, with the 2024 face
// (the silver lip with the maker's name under the windscreen, corner clusters of two
// round lenses), in the PID livery: white, red blocks low on the sides round the
// wheels with a white line through them, red stripes on the roof's edge over them,
// and the red half of the nose and the tail on the left. A refined world bus
// (worldBusKit.ts, `detail: true`) at its published size (fr.wikipedia technical
// table: 17.91 m, wheelbases 5.355 + 6.675 m, overhangs 2.71 / 3.17 m, 3.393 m high
// with the hybrid's roof pods), modelled on the photographs in assets/iveco-urbanway/.
// The id is stored in the game's saved maps: never rename it.

import type { MeshBuilder } from "../meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import { endLamp, endLettering, endSlab, sideSlab } from "../busKit.ts";
import { roofBox, type CityCtx } from "../cityBuses.ts";
import { block } from "../vehicleParts.ts";
import { worldBus, worldBusLod, type Band, type WorldBusSpec } from "../worldBusKit.ts";
import { lowFloor, twoBodies, g, type WorldBus } from "../worldBuses.ts";

export const URBANWAY_PARAMS: readonly ParamSpec[] = [
  { name: "length", title: "Length", default: "18m", values: [{ value: "18m", title: "18M" }, { value: "12m", title: "12M" }] },
  { name: "livery", title: "Livery", default: "dpp", values: [{ value: "dpp", title: "Prague DPP" }, { value: "dpmb", title: "Brno DPMB" }] },
];

/** PID white (a light grey in daylight), PID red, the lip's silver. */
const URBANWAY_WHITE = "#dfe1e3";
const URBANWAY_RED = "#e2141c";
const URBANWAY_LIP = "#9fa4aa";

/** The body's roof crown (the hybrid's pods stand to 3.39 m), the glazing's sill. */
const URBANWAY_ROOF = 2.92;
const URBANWAY_SILL = 1.2;
/** The glazing's head, and the red stripe on the white cant rail over it (PID). */
const URBANWAY_HEAD = 2.56;
const URBANWAY_STRIPE: readonly [number, number] = [2.64, 2.77];

/** The PID livery's red blocks, metres from the nose: the front section's two, the rear section's one (18M). */
const pidBlocks = (long: boolean): Array<[number, number]> =>
  long ? [[1.95, 4.64], [6.9, 9.35], [13.19, 15.67]] : [[1.95, 4.64], [7.7, 9.75]];

/** The side paint of a livery: PID's red blocks with the white line through them and the cant rail's stripes, or Brno's red skirt. */
function urbanwayPaint(long: boolean, length: number, dpp: boolean): Band[] {
  // the dark band along the sides only: the face below the windscreen keeps the body colour
  const glass: Band = [0.3, length - 0.2, URBANWAY_SILL - 0.04, URBANWAY_HEAD + 0.04, "band"];
  if (!dpp) return [[-1, length + 1, 0.2, 0.78, "red"], glass];
  const out: Band[] = [];
  for (const [u0, u1] of pidBlocks(long)) {
    out.push([u0, u1, 0.2, 0.66, "red"], [u0, u1, 0.71, URBANWAY_SILL - 0.04, "red"], [u0 - 0.15, u1 - 0.15, URBANWAY_STRIPE[0], URBANWAY_STRIPE[1], "red"]);
  }
  out.push(glass);
  return out;
}

export function urbanwaySpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(URBANWAY_PARAMS, p);
  const long = v.length === "18m";
  const dpp = v.livery === "dpp";
  // the 2024 face stands about 6 cm ahead of the published 2.71 m front overhang
  const length = long ? 17.97 : 12.06;
  const axles: WorldBusSpec["axles"] = long ? [{ at: 2.77 }, { at: 8.125 }, { at: 14.8, drive: true }] : [{ at: 2.77 }, { at: 8.89, drive: true }];
  const doors: Array<[number, number]> = long
    ? [[0.35, 1.65], [5.5, 6.75], [10.45, 11.7], [15.55, 16.8]]
    : [[0.35, 1.65], [5.5, 6.75], [9.6, 10.85]];
  const base = lowFloor({
    length, height: URBANWAY_ROOF, axles, doors, rake: 0.16,
    ...(long ? { bodies: twoBodies(length, 9.8) } : {}),
    livery: dpp
      ? { body: URBANWAY_WHITE, red: URBANWAY_RED, skirt: URBANWAY_WHITE, band: "#2e3238", pod: URBANWAY_WHITE, lip: URBANWAY_LIP, mesh: "#b4b8bc", bumper: "#26282b" }
      : { body: "#f1f1ef", red: "#d71e28", skirt: "#d71e28", band: "#2e3238", pod: "#f1f1ef", lip: URBANWAY_LIP, mesh: "#b4b8bc", bumper: "#26282b" },
    // the hybrid: air conditioning over the front section, the batteries and the
    // cooling over the rear one; the CNG buses' tanks over both sections
    roof: dpp
      ? (long ? [[1.6, 5.2, 0.95, 3.1, "pod"], [10.7, 14.4, 0.9, 3.08, "pod"], [14.4, 17.3, 0.85, 3.39, "pod"]] : [[1.6, 4.8, 0.95, 3.1, "pod"], [8.4, 11.3, 0.98, 3.39, "pod"]])
      : (long ? [[1.6, 8.6, 1.0, 3.3, "pod"], [10.6, 16.9, 1.0, 3.3, "pod"]] : [[1.6, 9.0, 1.0, 3.3, "pod"]]),
  });
  const eave = base.eave;
  return {
    ...base,
    width: 2.55,
    floor: 0.3,
    pane: { glass: [URBANWAY_SILL, URBANWAY_HEAD], inset: 0.02, glassMat: "glassDark" },
    pitch: 1.55,
    paint: urbanwayPaint(long, length, dpp),
    // the tall windscreen, the display behind its top
    screen: { y0: 1.25, y1: eave - 0.04, half: 1.275 - 0.1, sign: [eave - 0.3, eave - 0.08] },
    lamps: { kind: "corner", y0: 0.62, y1: 0.88, w: 0.42 },
    // no grille: the silver lip carries the name (extras)
    grille: undefined,
    // the dark upper tail with the route display, the lamp columns' foot; the engine's mesh is drawn on the right half (extras)
    back: { window: [1.98, eave - 0.12, 1.275 - 0.24], lamps: 0.62 },
    finish: { badge: null, bumper: null, name: { y: 1.78, half: 0.3 } },
    detail: true,
    extras: (c, s) => urbanwayExtras(c, s, long, dpp),
  };
}

/** The Urbanway's own fittings: the lip and the PID nose and tail halves, the tail's lamps and mesh, hatches, the exhaust. */
function urbanwayExtras(c: CityCtx, s: WorldBusSpec, long: boolean, dpp: boolean): void {
  const hw = c.hw;
  c.d.fit("urbanway nose", c.nose, () => {
    const m = c.m();
    const f = c.frame;
    // the silver lip across the nose under the windscreen, the maker's name on it
    endSlab(m, "lip", f, 1, -0.92, 0.92, 1.04, 1.19, 0.012);
    endSlab(m, "lip", f, 1, -0.7, 0.7, 1.0, 1.04, 0.012);
    endLettering(m, f, 1, -0.3, 0.3, 1.08, 0.07, 0.02, "frame");
    // the daytime lamps' strips over the clusters
    for (const sd of [-1, 1]) endSlab(m, "lampHead", f, 1, sd > 0 ? hw - 0.5 : -hw + 0.12, sd > 0 ? hw - 0.12 : -hw + 0.5, 0.9, 0.93, 0.018);
    // the dark recess low in the bumper round the plate, the fog lamps either side
    endSlab(m, "bumper", f, 1, -0.62, 0.62, 0.33, 0.49, 0.008);
    for (const sd of [-1, 1]) endLamp(m, "lampHead", f, 1, sd * (hw - 0.28), 0.4, 0.04, 0.02, "frame", 10);
    if (dpp) {
      // PID's red half on the left, from under the lip to the bumper, the fleet number on it; the operator's name on the white
      endSlab(m, "red", f, 1, -hw + 0.5, -0.18, 0.5, 1.22, 0.004);
      endSlab(m, "red", f, 1, -hw + 0.5, -0.18, 0.345, 0.5, 0.004);
      endLettering(m, f, 1, -0.7, -0.32, 0.7, 0.07, 0.01, "body");
      endLettering(m, f, 1, 0.42, 0.68, 0.7, 0.07, 0.01, "red");
    } else {
      endSlab(m, "red", f, 1, -hw + 0.05, hw - 0.05, 0.345, 0.52, 0.004);
    }
  });
  c.d.fit("urbanway tail", c.tail, () => {
    const m = c.m();
    const f = c.frame;
    // the grey plate under the dark upper tail, sloping in, with the maker's name
    endSlab(m, "lip", f, -1, -hw + 0.24, hw - 0.24, 1.72, 1.94, 0.012);
    if (dpp) {
      // PID's red half on the left, the fleet number on it
      endSlab(m, "red", f, -1, -hw + 0.03, 0, 0.33, 1.7, 0.004);
      endLettering(m, f, -1, -0.95, -0.6, 1.45, 0.08, 0.012, "body");
      endLettering(m, f, -1, 0.15, 0.4, 1.45, 0.08, 0.01, "red");
    }
    // the engine's air intake: a mesh panel on the right half
    endSlab(m, "frame", f, -1, 0.3, 0.98, 0.84, 1.66, 0.008);
    endSlab(m, "mesh", f, -1, 0.33, 0.95, 0.87, 1.63, 0.016);
    // the lamp clusters run up the corners to the dark panel
    for (const sd of [-1, 1]) {
      const zc = sd * (hw - 0.13);
      endSlab(m, "frame", f, -1, zc - 0.075, zc + 0.075, 1.14, 2.32, 0.008);
      endSlab(m, "lampRed", f, -1, zc - 0.06, zc + 0.06, 1.16, 2.3, 0.018);
    }
  });
  // roof hatches and, at the rear left, the exhaust's stack
  const hatchUs = long ? [6.3, 12.3] : [6.0];
  for (const u of hatchUs) {
    const [x0, x1] = [c.x(u + 0.36), c.x(u - 0.36)];
    roofBox(c, "roof hatches", x0, x1, -0.42, 0.42, s.height + 0.035, "frame", s.height - 0.06);
    c.d.fit("roof hatches", (x0 + x1) / 2, () => block(c.m(), "pod", x0 + 0.04, x1 - 0.04, s.height + 0.03, s.height + 0.065, -0.38, 0.38));
  }
  const xe = c.x(s.length - 0.75);
  c.d.fit("exhaust", xe, () => {
    const m = c.m();
    m.rod("chrome", [xe, s.height - 0.05, -hw + 0.45], [xe, 3.26, -hw + 0.45], 0.06, 10);
  });
  // the maker's model name on the cant rail behind the front door, read from afar
  const xn = c.x(2.6);
  c.d.fit("names", xn, () => {
    for (const sd of [-1, 1]) sideSlab(c.m(), "frame", c.frame, sd, xn - 0.35, xn + 0.35, s.eave - 0.02, s.eave + 0.02, 0.014);
  });
}

export function ivecoUrbanway(p?: ParamValues): MeshBuilder { return worldBus(urbanwaySpec(p)); }
export function ivecoUrbanwayLod(p?: ParamValues): MeshBuilder { return worldBusLod(urbanwaySpec(p)); }

export const IVECO_URBANWAY: WorldBus = {
  id: "veh-iveco-urbanway", title: "Iveco Urbanway", spec: urbanwaySpec, build: ivecoUrbanway, buildLod: ivecoUrbanwayLod,
  params: URBANWAY_PARAMS, lodTriangles: 200,
  // the 18M Hybrid: 16.7 t empty (fr.wikipedia), Tector 7 diesel 210 kW with the electric motor; the 12M 11.5 t
  game: g(16.7, 210, 80, [{ params: { length: "12m" }, weight: 11.5 }]),
  references: "iveco-urbanway",
};
