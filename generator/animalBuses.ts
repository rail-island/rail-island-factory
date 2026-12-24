// The animal-drawn road coaches (docs/models/animal-drawn-vehicles.md): the bodies drawn
// here on the coaches' shared parts and curved coachwork (coachKit.ts), the team ahead of them the kit's (animalVehicleKit.ts,
// draftAnimals.ts).
//
//   veh-animal-bus-knifeboard-omnibus  a London knifeboard double-deck omnibus of the
//                                      1850s-1880s (assets/animal-bus-knifeboard-omnibus):
//                                      the saloon with its curved front quarters and
//                                      rockers, the street names along its waist, the
//                                      knifeboard bench back to back on the roof between
//                                      lettered boards, the rear door with its step and
//                                      iron rungs, the box seat and apron high in front.
//   veh-animal-bus-stagecoach          an Abbot-Downing Concord stagecoach
//                                      (assets/animal-bus-stagecoach), drawn in
//                                      concordCoach.ts.
//   veh-animal-bus-paris-omnibus       a Compagnie generale des omnibus omnibus a imperiale
//                                      (assets/animal-bus-paris-omnibus): the bellied saloon,
//                                      the open top deck with its back-to-back seats, the
//                                      rail sweeping up to the rear, the route boards and the
//                                      oval sign, the rear platform with its curving stair.
//   veh-animal-bus-wagonette           an open excursion wagonette / charabanc
//                                      (assets/animal-bus-wagonette): five cross benches
//                                      rising toward the rear between waisted seat ends, a
//                                      thin fringed canopy on slender posts, the driver's
//                                      waisted box with its lamps and upswept dash.
//
// Axes as every road vehicle's: metres, +X forward (the team's end), +Y up, +Z to the
// right, the body about x 0, the road at y 0. As the kit rigs them, the fore-carriage
// (the front axle and its rolling wheels on the turntable, the hounds, the splinter
// bar and the pole's root) goes with the team; the body with its rear wheels swings
// about the king bolt over the front axle. Whatever of the body lies below the front
// wheels' tops stays out of the ring the front wheels sweep about the king bolt.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type MaterialSpec, type Ring, type Vec3 } from "./meshCore.ts";
import { BUS_CATALOG } from "./buses.ts";
import { block, side } from "./vehicleParts.ts";
import { LOD_GLASS, lerp, lodBlock, lodSideBox, lodWheel } from "./lodKit.ts";
import type { CatalogFields, ParamValues, ProceduralDesign } from "./design.ts";
import { animalVehicleDesign, buildAnimalVehicle, buildAnimalVehicleLod, type AnimalVehicleSpec } from "./animalVehicleKit.ts";
import {
  BASE, archedRoof, axleY, bent, brush, ccw, coachLamp, ellipticSpring, endLetters, flat, foreCarriage, hull, laid, letters, lodHull, opening, pane, panel, railing,
  rearWheels, ringPlate, rods, type Pt, type Skin, type Wheel,
} from "./coachKit.ts";
import { SC_FORE, SC_PALETTE, SC_REAR, SC_XF, SC_XR, concordBody, concordBoots, concordGear, concordLod, concordRoof } from "./concordCoach.ts";

/** The road coaches: buses drawn by their team (the Animal chip and pill). */
const ANIMAL_BUS_CATALOG: CatalogFields = { ...BUS_CATALOG, traction: "animal" };

/** A thin wall standing along points [x, z, foot, top], `t` thick to the left of its run seen from above. */
function wall(m: MeshBuilder, mat: string, pts: ReadonlyArray<readonly [number, number, number, number]>, t: number): void {
  pts.slice(1).forEach((b, i) => {
    const a = pts[i]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    m.slab(mat, [[a[0], a[2], a[1]], [b[0], b[2], b[1]], [b[0], b[3], b[1]], [a[0], a[3], a[1]]], [((b[1] - a[1]) / l) * t, 0, (-(b[0] - a[0]) / l) * t]);
  });
}

/**
 * The driver's place on a double-deck omnibus's roof end at x `fx`, the roof's edge at y `ry`: the box
 * and cushion in their hoops, the sloping footboard with its dash `reach` ahead, and the leather apron
 * strapped from the seat's side irons down over the footboard, as both cities' drivers wore it.
 */
function roofBox(m: MeshBuilder, fx: number, ry: number, reach: number, half: number): void {
  m.scope("driver's box", () => {
    block(m, "body", fx - 0.5, fx - 0.03, ry - 0.01, ry + 0.16, -half, half);
    for (const s of [-1, 1]) laid(m, "lining", flat(half), s, brush(pane(fx - 0.46, fx - 0.07, ry + 0.045, ry + 0.13, 0), 0.01, true), 0.003);
    block(m, "leather", fx - 0.48, fx - 0.08, ry + 0.155, ry + 0.25, -half + 0.03, half - 0.03);
    for (const s of [-1, 1]) rods(m, "iron", [[fx - 0.08, ry + 0.1, s * half], [fx - 0.08, ry + 0.34, s * half], [fx - 0.2, ry + 0.42, s * half], [fx - 0.4, ry + 0.46, s * half], [fx - 0.48, ry + 0.4, s * half], [fx - 0.48, ry + 0.1, s * half]], 0.014, 5);
    m.rod("iron", [fx - 0.45, ry + 0.43, -half], [fx - 0.45, ry + 0.43, half], 0.013, 5);
    bent(m, "boards", [[fx - 0.02, ry - 0.2, -half, half], [fx + reach * 0.55, ry - 0.43, -half, half], [fx + reach * 0.86, ry - 0.44, -half, half]], 0.035);
    bent(m, "body", [[fx + reach * 0.86, ry - 0.45, -half, half], [fx + reach * 0.93, ry - 0.34, -half, half], [fx + reach, ry - 0.12, -half + 0.04, half - 0.04]], 0.03);
    m.scope("apron", () => {
      const h = half - 0.1;
      bent(m, "leather", [[fx - 0.12, ry + 0.3, -h, h], [fx + 0.14, ry + 0.26, -h, h], [fx + 0.34, ry + 0.06, -h - 0.02, h + 0.02], [fx + 0.48, ry - 0.16, -h - 0.03, h + 0.03], [fx + 0.62, ry - 0.26, -h - 0.02, h + 0.02], [fx + reach - 0.05, ry - 0.3, -h, h]].map((p) => p as [number, number, number, number]), 0.02);
      const fold: Skin = { xs: [[fx - 0.1, 0], [fx + 0.1, 0.01], [fx + 0.24, -0.015], [fx + 0.4, 0.01]], ys: [[ry - 0.36, h - 0.04], [ry + 0.3, h - 0.01]] };
      hull(m, "leather", fold, [[fx - 0.08, ry + 0.02], [fx + 0.1, ry - 0.24], [fx + 0.4, ry - 0.37], [fx + 0.445, ry - 0.13], [fx + 0.33, ry + 0.04], [fx + 0.135, ry + 0.24], [fx - 0.08, ry + 0.27]]);
    });
    for (const s of [-1, 1]) m.rod("iron", [fx + reach * 0.75, ry - 0.46, s * (half - 0.14)], [fx - 0.02, ry - 0.85, s * (half - 0.14)], 0.018, 5);
  });
}

// ---------------------------------------------------------------------------
// the knifeboard omnibus

const KB_REAR: Wheel = { r: 0.72, sides: 20, z: 0.84, w: 0.075, spokes: 14, hub: 0.11 };
const KB_FORE: Wheel = { r: 0.48, sides: 16, z: 0.78, w: 0.07, spokes: 12, hub: 0.095 };
const KB_XR = -1.0;
const KB_XF = 1.0;
/** The well between the wheels, the body's foot, its waist, sill and roof; its ends; where the boards and benches stand. */
const KB = { floor: 0.92, foot: 1.13, waist: 1.55, sill: 1.67, head: 2.24, roof: 2.32, rear: -1.95, front: 1.2, half: 0.92, low: 0.78, b0: -1.74, b1: 0.56 };
/** Its side: upright windows, a hollow under the waist and the rocker curving in below, the front quarters rounded. */
const KB_SKIN: Skin = {
  xs: [[-1.95, -0.05], [-1.84, 0], [0.82, 0], [1.0, -0.04], [1.11, -0.1], [1.2, -0.2]],
  ys: [[1.13, 0.68], [1.2, 0.735], [1.31, 0.77], [1.45, 0.785], [1.5, 0.84], [1.54, 0.92], [2.33, 0.92]],
};
const KB_WINDOWS: Pt[][] = ([[-1.78, -1.33], [-1.23, -0.77], [-0.67, -0.21], [-0.11, 0.35], [0.45, 0.8], [0.9, 1.08]] as const).map(([a, b]) => pane(a, b, KB.sill, KB.head, 0.035, 1));

const KB_PALETTE: Record<string, MaterialSpec> = {
  ...BASE,
  body: { color: "#5e1c18", roughness: 0.45 },
  carriage: { color: "#a3322a", roughness: 0.6 },
  roof: { color: "#5b5248", roughness: 0.85 },
  advert: { color: "#ebdcae", roughness: 0.6 },
  board: { color: "#2b2320", roughness: 0.6 },
  letterBlue: { color: "#2a2422", roughness: 0.5 },
};

function knifeboardSaloon(m: MeshBuilder): void {
  const k = KB;
  m.scope("saloon", () => {
    hull(m, "body", KB_SKIN, [[k.rear, k.foot], [0.98, k.foot], [1.12, 1.18], [k.front, 1.32], [k.front, k.roof], [k.rear, k.roof]], KB_WINDOWS);
    block(m, "body", k.rear, -0.04, k.floor, k.foot + 0.01, -0.5, 0.5);
    archedRoof(m, "roof", [[k.rear - 0.05, 0.9, 2.335, 0.055], [-1.8, 0.955, 2.335, 0.06], [0.95, 0.955, 2.335, 0.06], [1.12, 0.87, 2.335, 0.055], [k.front + 0.05, 0.74, 2.335, 0.045]], 0.03);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => {
      for (const w of KB_WINDOWS) opening(m, "body", "glass", KB_SKIN, s, w, 0.035);
      // the cream street-name band between two mouldings, the plate in its middle
      panel(m, "advert", KB_SKIN, s, pane(-1.88, 1.08, 1.555, 1.645, 0), 0.003);
      letters(m, "letterBlue", KB_SKIN, s, "OXFORD STREET", -0.4 - 0.78 * s, 1.572, 0.056, 1.15, 0.006, 0.17);
      letters(m, "letterBlue", KB_SKIN, s, "HOLBORN  BANK", -0.4 + 0.78 * s, 1.572, 0.056, 1.15, 0.006, 0.17);
      panel(m, "advert", KB_SKIN, s, pane(-0.53, -0.27, 1.53, 1.68, 0.03, 1), 0.012);
      letters(m, "letterBlue", KB_SKIN, s, "6132", -0.4, 1.575, 0.065, 0.2, 0.015, 0.18);
      // the rocker: a gold line under the hollow and a cream one along the foot, the route's name between
      laid(m, "lining", KB_SKIN, s, brush([[-1.9, 1.465], [1.16, 1.465]], 0.012), 0.004);
      laid(m, "advert", KB_SKIN, s, brush([[-1.93, 1.155], [0.96, 1.155], [1.08, 1.19], [1.18, 1.32]], 0.02), 0.004);
      letters(m, "lining", KB_SKIN, s, "PADDINGTON", -0.37, 1.225, 0.17, 2.55, 0.004, 0.2);
    });
    m.scope("rear end", () => {
      const x = k.rear;
      // the door with its window, the gold-lined panels beside it, the name over it
      block(m, "body", x - 0.03, x + 0.01, k.floor + 0.02, 2.2, -0.33, 0.33);
      block(m, "shade", x - 0.036, x + 0.004, 0.97, 2.15, -0.285, 0.285);
      block(m, "body", x - 0.045, x + 0.006, 0.99, 2.13, -0.27, 0.27);
      block(m, "glass", x - 0.052, x + 0.008, 1.62, 2.06, -0.2, 0.2);
      block(m, "lining", x - 0.049, x + 0.012, 1.52, 1.535, -0.23, 0.23);
      m.rod("brass", [x - 0.075, 1.36, 0.22], [x - 0.075, 1.5, 0.22], 0.014, 5);
      block(m, "advert", x - 0.012, x + 0.014, 2.215, 2.3, -0.38, 0.38);
      endLetters(m, "letterBlue", "LONDON BRIDGE", x - 0.015, -1, 0, 2.23, 0.055, 0.68);
      for (const s of [-1, 1]) {
        block(m, "lining", x - 0.006, x + 0.016, 1.655, 1.667, ...side(s, 0.38, 0.82));
        block(m, "glass", x - 0.008, x + 0.018, 1.72, 2.12, ...side(s, 0.42, 0.76));
      }
    });
  });
}

/** The knifeboard: the two outward-facing benches on the roof, back to back, and the boards along the roof's edges with the places served. */
function knifeboardTop(m: MeshBuilder): void {
  const { b0, b1 } = KB;
  m.scope("knifeboard", () => {
    block(m, "boards", b0 + 0.06, b1 - 0.04, 2.37, 3.02, -0.025, 0.025);
    m.rod("iron", [b0 + 0.06, 3.03, 0], [b1 - 0.04, 3.03, 0], 0.018, 5);
    for (const s of [-1, 1]) {
      block(m, "seatWood", b0 + 0.06, b1 - 0.04, 2.76, 2.8, ...side(s, 0.02, 0.4));
      for (const x of [b0 + 0.2, (b0 + b1) / 2, b1 - 0.2]) block(m, "iron", x - 0.025, x + 0.025, 2.36, 2.765, ...side(s, 0.3, 0.34));
      block(m, "boards", b0, b1, 2.35, 2.42, ...side(s, 0.56, 0.9));
    }
  });
  m.scope("decency boards", () => {
    const mid = (b0 + b1) / 2;
    for (const s of [-1, 1]) {
      block(m, "body", b0, b1, 2.31, 2.93, ...side(s, 0.925, 0.95));
      block(m, "body", b0 - 0.02, b1 + 0.02, 2.925, 2.955, ...side(s, 0.915, 0.965));
      panel(m, "board", flat(0.95), s, pane(b0 + 0.05, b1 - 0.05, 2.36, 2.9, 0), 0.004);
      letters(m, "advert", flat(0.95), s, "PADDINGTON", mid, 2.725, 0.135, 1.95, 0.008, 0.24);
      letters(m, "advert", flat(0.95), s, "OXFORD STREET", mid, 2.605, 0.075, 1.5, 0.008, 0.2);
      letters(m, "advert", flat(0.95), s, "LONDON BRIDGE", mid, 2.4, 0.15, 2.05, 0.008, 0.24);
      for (const x of [b0 + 0.05, b1 - 0.05]) m.rod("iron", [x, 2.4, s * 0.93], [x, 2.38, s * 0.5], 0.012, 4);
    }
  });
}

/** The rear: no platform yet, but a doorstep on irons, the conductor's perch beside the door and iron rungs up to the roof. */
function knifeboardRear(m: MeshBuilder): void {
  const x = KB.rear;
  m.scope("doorstep", () => {
    block(m, "iron", -2.45, -2.13, 0.48, 0.51, -0.34, 0.34);
    for (const s of [-1, 1]) rods(m, "iron", [[-2.42, 0.49, s * 0.3], [-2.2, 0.49, s * 0.3], [-1.93, KB.floor + 0.06, s * 0.3]], 0.018, 5);
    // the conductor's perch on the offside and the strap he holds on by
    block(m, "boards", x - 0.26, x + 0.01, 0.94, 0.97, 0.36, 0.72);
    m.rod("iron", [x - 0.22, 0.95, 0.54], [x + 0.02, 1.18, 0.54], 0.016, 5);
    rods(m, "leather", [[x - 0.01, 2.2, 0.62], [x - 0.05, 1.85, 0.62], [x - 0.02, 1.62, 0.62]], 0.012, 4);
  });
  m.scope("rungs", () => {
    const [z0, z1] = [-0.78, -0.42];
    for (const y of [0.98, 1.24, 1.5, 1.76, 2.02, 2.26]) {
      const d = y < 1.5 ? 0.17 : 0.14;
      const inner = y < 1.5 ? 0.62 : 0.76;
      rods(m, "iron", [[x + 0.03, y, -inner], [x - d, y, Math.max(z0, -inner)], [x - d, y, z1], [x + 0.03, y, z1]], 0.015, 5);
    }
    // the grab irons curling over the roof's edge
    for (const z of [z0, z1]) rods(m, "brass", [[x - 0.02, 1.95, z], [x - 0.11, 2.1, z], [x - 0.12, 2.5, z], [x - 0.04, 2.78, z], [x + 0.12, 2.86, z], [x + 0.2, 2.76, z], [x + 0.2, 2.35, z]], 0.014, 5);
  });
}

/** The knifeboard's running gear in the body: the rear axle on its springs, the bolster down to the turntable. */
function knifeboardGear(m: MeshBuilder): void {
  m.scope("running gear", () => {
    rearWheels(m, KB_XR, KB_REAR);
    for (const s of [-1, 1]) ellipticSpring(m, KB_XR, s * 0.6, axleY(KB_REAR) + 0.03, KB.foot);
    ringPlate(m, ngon(12, 0.34, Math.PI / 12, KB_XF, 0), 1.115, 1.135);
  });
}

const KNIFEBOARD: AnimalVehicleSpec = {
  id: "veh-animal-bus-knifeboard-omnibus",
  title: "Knifeboard Omnibus",
  kind: "road",
  catalog: ANIMAL_BUS_CATALOG,
  palette: KB_PALETTE,
  weight: 1.4,
  maxspeed: 15,
  pair: true,
  hitch: [KB_XF + 0.85, 0.72, 0],
  reins: [1.45, 2.78, 0],
  kingpin: [KB_XF, 1.1, 0],
  track: 2 * KB_FORE.z,
  fore: (m) => foreCarriage(m, { x: KB_XF, wheel: KB_FORE, table: 1.1, hitch: [KB_XF + 0.85, 0.72, 0] }),
  body: (m) => {
    knifeboardSaloon(m);
    knifeboardTop(m);
    knifeboardRear(m);
    roofBox(m, KB.front, KB.roof + 0.03, 0.75, 0.68);
    for (const s of [-1, 1]) coachLamp(m, KB.front + 0.02, 1.98, s * 0.92, s);
    knifeboardGear(m);
  },
  rolling: [{ nodes: ["rear-wheel-left", "rear-wheel-right"], diameter: 2 * KB_REAR.r }, { nodes: ["fore-wheel-left", "fore-wheel-right"], diameter: 2 * KB_FORE.r }],
  lod: (m) => {
    const k = KB;
    lodSideBox(m, "body", [[k.rear, k.floor], [-0.04, k.floor], [-0.04, k.foot], [k.rear, k.foot]], -0.5, 0.5);
    lodHull(m, "body", [[k.rear, k.foot], [1.05, k.foot], [k.front, 1.32], [k.front, 1.52], [k.rear, 1.52]], k.low - 0.03);
    lodBlock(m, k.rear, k.front, 1.52, k.roof, -k.half, k.half, { side: "body", top: "roof" });
    for (const s of [-1, 1]) {
      laid(m, "advert", flat(k.half), s, [pane(-1.88, 1.08, 1.555, 1.645, 0)], 0.012);
      laid(m, LOD_GLASS, flat(k.half), s, [pane(-1.78, 0.8, k.sill, k.head, 0)], 0.012);
      laid(m, "advert", flat(0.95), s, [pane(-1.5, 0.35, 2.73, 2.85, 0), pane(-1.55, 0.4, 2.42, 2.54, 0)], 0.012);
    }
    lodSideBox(m, "board", [[k.b0, k.roof], [k.b1, k.roof], [k.b1, 2.94], [k.b0, 2.94]], -0.95, 0.95, false);
    lodBlock(m, k.b0, k.b1, k.roof, 3.0, -0.03, 0.03, { side: "boards" });
    lodHull(m, "leather", [[0.72, k.roof], [1.3, 2.1], [1.94, 2.05], [1.35, 2.6], [0.72, 2.6]], 0.6);
    for (const s of [-1, 1]) {
      lodWheel(m, "carriage", KB_XR, KB_REAR.r, ...side(s, KB_REAR.z - 0.04, KB_REAR.z + 0.04), 8);
      lodWheel(m, "carriage", KB_XF, KB_FORE.r, ...side(s, KB_FORE.z - 0.04, KB_FORE.z + 0.04), 8);
    }
  },
  references: "animal-bus-knifeboard-omnibus",
};

export const animalBusKnifeboardOmnibus = (p?: ParamValues) => buildAnimalVehicle(KNIFEBOARD, p);
export const animalBusKnifeboardOmnibusLod = (p?: ParamValues) => buildAnimalVehicleLod(KNIFEBOARD, p);

// ---------------------------------------------------------------------------
// the Concord stagecoach

const STAGECOACH: AnimalVehicleSpec = {
  id: "veh-animal-bus-stagecoach",
  title: "Concord Stagecoach",
  kind: "road",
  catalog: ANIMAL_BUS_CATALOG,
  palette: SC_PALETTE,
  weight: 1.1,
  maxspeed: 20,
  pair: true,
  hitch: [SC_XF + 0.85, 0.74, 0],
  reins: [1.95, 2.55, 0],
  kingpin: [SC_XF, 0.82, 0],
  track: 2 * SC_FORE.z,
  fore: (m) => foreCarriage(m, { x: SC_XF, wheel: SC_FORE, table: 0.82, hitch: [SC_XF + 0.85, 0.74, 0] }),
  body: (m) => {
    concordBody(m);
    concordRoof(m);
    concordBoots(m);
    concordGear(m);
  },
  rolling: [{ nodes: ["rear-wheel-left", "rear-wheel-right"], diameter: 2 * SC_REAR.r }, { nodes: ["fore-wheel-left", "fore-wheel-right"], diameter: 2 * SC_FORE.r }],
  lod: (m) => {
    concordLod(m);
    for (const s of [-1, 1]) {
      lodWheel(m, "carriage", SC_XR, SC_REAR.r, ...side(s, SC_REAR.z - 0.04, SC_REAR.z + 0.04), 8);
      lodWheel(m, "carriage", SC_XF, SC_FORE.r, ...side(s, SC_FORE.z - 0.04, SC_FORE.z + 0.04), 8);
    }
  },
  references: "animal-bus-stagecoach",
};

export const animalBusStagecoach = (p?: ParamValues) => buildAnimalVehicle(STAGECOACH, p);
export const animalBusStagecoachLod = (p?: ParamValues) => buildAnimalVehicleLod(STAGECOACH, p);

// ---------------------------------------------------------------------------
// the Paris omnibus

const PO_REAR: Wheel = { r: 0.76, sides: 20, z: 0.9, w: 0.075, spokes: 16, hub: 0.12 };
const PO_FORE: Wheel = { r: 0.76 / 1.5, sides: 16, z: 0.82, w: 0.07, spokes: 12, hub: 0.095 };
const PO_XR = -0.55;
const PO_XF = 1.5;
const PO = { floor: 0.92, waist: 1.56, sill: 1.74, head: 2.28, roof: 2.48, deck: 2.54, rear: -1.75, front: 1.6, half: 0.98, low: 0.83, plat: -2.75, platY: 0.74 };
/** Its side: bellied below the waist, its foot curving in, the waist moulding standing out over the wheels, the front quarters rounded. */
const PO_SKIN: Skin = {
  xs: [[-1.75, 0], [1.3, 0], [1.47, -0.06], [1.6, -0.17]],
  ys: [[0.92, 0.62], [0.99, 0.72], [1.1, 0.795], [1.25, 0.832], [1.4, 0.83], [1.52, 0.8], [1.56, 0.9], [1.6, 0.965], [1.68, 0.98], [1.73, 0.95], [2.49, 0.95]],
};
const PO_WINDOWS: Pt[][] = Array.from({ length: 6 }, (_, i) => pane(-1.66 + 0.495 * i, -1.24 + 0.495 * i, PO.sill, PO.head, [0.01, 0.01, 0.05, 0.05], 1));
/** The stair's axis (x, z) and radii: a quarter turn from the middle of the platform's rear edge round its left corner. */
const STAIR = { x: -1.85, z: -0.02, r0: 0.3, r1: 0.89, n: 8 };
/** The imperiale's hand rail by x: low over the driver, sweeping up to the rear and down round the platform's end. */
const PO_RAIL: ReadonlyArray<readonly [number, number]> = [[-2.74, 3.12], [-2.62, 3.36], [-2.35, 3.53], [-1.85, 3.6], [-1.2, 3.58], [-0.3, 3.46], [0.7, 3.28], [1.58, 3.14]];

const PO_PALETTE: Record<string, MaterialSpec> = {
  ...BASE,
  body: { color: "#4a2c1c", roughness: 0.45 },
  panel: { color: "#5d3a24", roughness: 0.4 },
  carriage: { color: "#d8cdb2", roughness: 0.6 },
  roof: { color: "#6b6156", roughness: 0.85 },
  advert: { color: "#ece2c4", roughness: 0.6 },
  letterBlue: { color: "#2a2a30", roughness: 0.5 },
};

function parisSaloon(m: MeshBuilder): void {
  const k = PO;
  m.scope("saloon", () => {
    hull(m, "body", PO_SKIN, [[k.rear, k.floor], [-0.3, k.floor], [0.5, 1.05], [1.3, 1.21], [k.front, 1.36], [k.front, k.roof + 0.005], [k.rear, k.roof + 0.005]], PO_WINDOWS);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => {
      for (const w of PO_WINDOWS) opening(m, "body", "glass", PO_SKIN, s, w, 0.035);
      // the belly's long panel edged in gold, two gold lines along the waist, one under the windows' heads
      laid(m, "panel", PO_SKIN, s, [[[-1.62, 1.03], [-0.32, 1.03], [0.46, 1.15], [1.25, 1.31], [1.42, 1.41], [1.42, 1.49], [-1.62, 1.49]]], 0.003);
      laid(m, "lining", PO_SKIN, s, [
        ...brush([[-1.65, 1.0], [-0.31, 1.0], [0.47, 1.12], [1.27, 1.28], [1.46, 1.39], [1.46, 1.51], [-1.65, 1.51]], 0.014, true),
        ...brush([[-1.74, 1.585], [1.58, 1.585]], 0.012), ...brush([[-1.74, 1.67], [1.58, 1.67]], 0.012), ...brush([[-1.74, 2.315], [1.58, 2.315]], 0.01),
      ], 0.006);
    });
    m.scope("cornice", () => {
      // the board leaning out under the deck's edge with the square the line ends at
      const lean: Skin = { xs: [[0, 0]], ys: [[2.34, 0.955], [2.49, 1.0]] };
      for (const s of [-1, 1]) {
        m.slab("body", [[-1.72, 2.34, s * 0.955], [1.3, 2.34, s * 0.955], [1.3, 2.49, s * 1.0], [-1.72, 2.49, s * 1.0]], [0, 0, -s * 0.03]);
        panel(m, "advert", lean, s, pane(-1.66, 1.24, 2.355, 2.475, 0), 0.004);
        letters(m, "letterBlue", lean, s, "PLACE SAINT SULPICE", -0.21, 2.38, 0.07, 2.2, 0.008, 0.17);
      }
    });
    m.scope("rear end", () => {
      const x = k.rear;
      block(m, "shade", x - 0.012, x + 0.003, k.platY + 0.02, 2.24, -0.32, 0.32);
      block(m, "body", x - 0.03, x + 0.025, k.platY - 0.1, k.floor + 0.01, -k.low + 0.1, k.low - 0.1);
      for (const s of [-1, 1]) {
        block(m, "body", x - 0.035, x + 0.01, k.platY + 0.02, 2.28, ...side(s, 0.31, 0.37));
        block(m, "glass", x - 0.012, x + 0.006, 1.76, 2.2, ...side(s, 0.44, 0.84));
        for (const y of [1.6, 1.69]) block(m, "lining", x - 0.008, x + 0.008, y, y + 0.012, ...side(s, 0.38, 0.93));
      }
      block(m, "body", x - 0.035, x + 0.01, 2.24, 2.4, -0.37, 0.37);
      endLetters(m, "lining", "COMPLET", x - 0.038, -1, 0, 2.29, 0.06, 0.5);
      endLetters(m, "lining", "30 C", x - 0.004, -1, 0.62, 1.62, 0.05, 0.22);
      endLetters(m, "lining", "15 C", x - 0.004, -1, -0.62, 1.62, 0.05, 0.22);
    });
    // the front bulkhead's two windows under the driver
    for (const s of [-1, 1]) block(m, "glass", k.front - 0.01, k.front + 0.008, 1.78, 2.1, ...side(s, 0.08, 0.66));
  });
}

/** The canopy's outline over the platform's right side, rounded at the corner. */
const CANOPY: Ring = [[-1.7, 1.0], [-2.32, 1.0], [-2.55, 0.92], [-2.69, 0.74], [-2.74, 0.5], [-2.74, -0.02], [-1.7, -0.02]];

/** The imperiale: the deck on the saloon's roof and the canopy over the platform, the back-to-back benches, the sweeping rail, the route boards and the oval name sign. */
function parisImperiale(m: MeshBuilder): void {
  const k = PO;
  m.scope("imperiale", () => {
    for (const [r, y0] of [
      [[[-1.76, -1.0], [1.35, -1.0], [1.56, -0.92], [1.66, -0.74], [1.66, 0.74], [1.56, 0.92], [1.35, 1.0], [-1.76, 1.0]], k.roof],
      [CANOPY, k.roof], [[[-1.7, 0], [-2.15, 0], [-2.06, -0.23], [-1.85, -0.32], [-1.7, -0.32]], k.roof],
    ] as ReadonlyArray<readonly [Ring, number]>) {
      m.prism("roof", ccw(r), y0, k.deck);
      m.cap("roof", ccw(r), y0, false);
    }
    wall(m, "body", CANOPY.slice(0, 6).map(([x, z], i) => [x, z, i < 2 ? 2.4 : 2.34, k.roof - 0.002] as const), -0.025);
    m.scope("benches", () => {
      const [x0, x1] = [-1.55, 1.0];
      for (const s of [-1, 1]) {
        block(m, "seatWood", x0, x1, 2.93, 2.97, ...side(s, 0.03, 0.42));
        for (const [y0, y1] of [[3.02, 3.13], [3.19, 3.3]] as const) block(m, "seatWood", x0, x1, y0, y1, ...side(s, 0.02, 0.045));
        block(m, "boards", k.rear + 0.05, 1.3, k.deck - 0.01, k.deck + 0.05, ...side(s, 0.6, 0.92));
      }
      for (const x of [x0 + 0.08, -0.7, 0.15, x1 - 0.08]) {
        block(m, "iron", x - 0.02, x + 0.02, k.deck - 0.01, 3.32, -0.022, 0.022);
        for (const s of [-1, 1]) rods(m, "iron", [[x, k.deck, s * 0.3], [x, 2.94, s * 0.38], [x, 3.12, s * 0.4], [x, 3.14, s * 0.05]], 0.013, 4);
      }
    });
    m.scope("railing", () => {
      const z = 0.95;
      const top = (x: number): number => lerp(PO_RAIL, x);
      const right: Array<readonly [number, number]> = [[-2.7, 0.05], [-2.68, 0.62], [-2.5, 0.86], [-2.3, z], [-1.85, z], [-1.2, z], [-0.5, z], [0.3, z], [1.05, z], [1.5, 0.88]];
      const left = right.slice(4).map(([x, zz]) => [x, -zz] as const);
      for (const line of [right, left]) {
        line.forEach(([x, zz], i) => { if (i !== 2) m.rod("iron", [x, k.deck - 0.02, zz], [x, top(x) + 0.01, zz], 0.014, 5); });
        for (const f of [1, 0.45]) rods(m, "iron", line.map(([x, zz]): Vec3 => [x, k.deck + (top(x) - k.deck) * f, zz]), 0.014, 5);
      }
      for (const f of [1, 0.45]) m.rod("iron", [1.5, k.deck + (top(1.5) - k.deck) * f, -0.88], [1.5, k.deck + (top(1.5) - k.deck) * f, 0.88], 0.014, 5);
      // the long route boards leaning out from the rail
      const lean: Skin = { xs: [[0, 0]], ys: [[2.92, 0.965], [3.16, 1.0]] };
      for (const s of [-1, 1]) {
        m.slab("body", [[-1.35, 2.92, s * 0.965], [1.4, 2.92, s * 0.965], [1.4, 3.16, s * 1.0], [-1.35, 3.16, s * 1.0]], [0, 0, -s * 0.025]);
        panel(m, "advert", lean, s, pane(-1.31, 1.36, 2.945, 3.135, 0.02, 1), 0.004);
        letters(m, "letterBlue", lean, s, "LA VILLETTE - ST SULPICE", 0.025, 2.985, 0.11, 2.5, 0.008, 0.2);
      }
      // the oval name sign on its stem over the platform
      const [sx, sy, sz] = [-2.45, 3.44, 0.38];
      const oval = (a: number, b: number): Array<[number, number]> => ngon(16, 1, Math.PI / 16).map(([u, v]) => [u * a, v * b]);
      m.slab("body", oval(0.33, 0.14).map(([u, v]): Vec3 => [sx - 0.012, sy + v, sz + u]), [0.024, 0, 0]);
      for (const e of [-1, 1]) {
        const p = oval(0.305, 0.118);
        m.facets("advert", p.slice(2).flatMap((q, i) => [p[0]!, p[i + 1]!, q]).map(([u, v]): Vec3 => [sx + e * 0.016, sy + v, sz + u]), [e, 0, 0]);
        endLetters(m, "letterBlue", "LA VILLETTE", sx + e * 0.02, e, sz, sy - 0.04, 0.08, 0.5, 0.2);
      }
      m.rod("iron", [sx, k.deck, sz], [sx, sy - 0.13, sz], 0.018, 6);
    });
  });
}

/** The rear platform with its rounded end, the boarding step and gate, and the stair sweeping round its left corner up to the imperiale. */
function parisPlatform(m: MeshBuilder): void {
  const k = PO;
  const { x: cx, z: cz, r0, r1, n } = STAIR;
  const at = (t: number, r: number): [number, number] => { const a = Math.PI * (1 + t / 2); return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; };
  const rise = (k.deck - k.platY) / (n + 1);
  const line = (t: number): number => k.platY + rise * (0.5 + t * n);
  const arc = Array.from({ length: n + 1 }, (_, i) => i / n);
  m.scope("platform", () => {
    const ring = ccw([[-1.72, 0.88], [-2.45, 0.88], [-2.64, 0.78], [-2.74, 0.58], ...arc.map((t) => at(t, r1)), [-1.72, -0.91]]);
    m.prism("boards", ring, k.platY - 0.02, k.platY + 0.03);
    m.prism("body", ring, k.platY - 0.12, k.platY - 0.02);
    m.cap("body", ring, k.platY - 0.12, false);
    // the boarding step under the rear edge, its riser board
    block(m, "boards", -2.77, -2.48, 0.38, 0.415, 0.02, 0.72);
    m.slab("body", [[-2.5, 0.4, 0.04], [-2.5, 0.4, 0.7], [-2.56, 0.63, 0.7], [-2.56, 0.63, 0.04]], [0.02, 0, 0]);
    // the post up to the canopy, the hoop beside the step, the gate along the right
    m.rod("brass", [-2.69, 0.4, 0.72], [-2.69, k.roof, 0.72], 0.018, 6);
    rods(m, "brass", [[-2.66, k.platY + 0.02, 0.62], [-2.66, 1.55, 0.62], [-2.58, 1.68, 0.7], [-2.46, 1.68, 0.84], [-2.4, 1.55, 0.86], [-2.4, k.platY + 0.02, 0.86]], 0.015, 5);
    const gate = [[-2.4, 0.86], [-2.08, 0.86], [-1.76, 0.86]] as const;
    railing(m, "iron", gate, k.platY + 0.02, [1.5, 1.2], 0.012);
    block(m, "body", -2.4, -1.76, k.platY + 0.02, k.platY + 0.3, 0.85, 0.875);
    laid(m, "lining", flat(0.875), 1, brush(pane(-2.36, -1.8, k.platY + 0.07, k.platY + 0.26, 0.03, 1), 0.01, true), 0.004);
  });
  m.scope("stair", () => {
    for (let i = 0; i < n; i++) {
      const y = k.platY + rise * (i + 1);
      const [t0, t1] = [i / n - 0.02, (i + 1) / n];
      const ring = ccw([at(t0, r0), at(t0, r1 - 0.01), at(t1, r1 - 0.01), at(t1, r0)]);
      m.prism("iron", ring, y - 0.03, y);
      m.cap("iron", ring, y - 0.03, false);
      const [p, q, b] = [at(t0 + 0.02, r0), at(t0 + 0.02, r1 - 0.01), at(t0 + 0.035, (r0 + r1) / 2)];
      const o = at(t0 + 0.02, (r0 + r1) / 2);
      m.slab("body", [[p[0], y - rise, p[1]], [q[0], y - rise, q[1]], [q[0], y - 0.02, q[1]], [p[0], y - 0.02, p[1]]], [b[0] - o[0], 0, b[1] - o[1]]);
    }
    // the strings: the outer one a curved panel that starts as the platform's round dash
    const string = (r: number, up: number, down: number) => arc.map((t) => [...at(t, r), Math.max(k.platY - 0.1, line(t) - down), line(t) + up] as const);
    wall(m, "body", string(r1 + 0.012, 0.16, 0.34), 0.022);
    wall(m, "body", string(r0, 0.12, 0.2), 0.02);
    // the round dash under it, lined in gold
    const dash = arc.slice(2).map((t) => [...at(t, r1 + 0.01), k.platY - 0.1, Math.min(k.platY + 0.52, line(t) - 0.33)] as const);
    wall(m, "body", dash, 0.02);
    rods(m, "lining", dash.map(([x, z, , y]): Vec3 => [x, y, z]), 0.01, 4);
    for (const r of [r1 + 0.016]) {
      const e = string(r, 0.13, 0.31);
      rods(m, "lining", e.map(([x, z, , y]): Vec3 => [x, y, z]), 0.008, 4);
      rods(m, "lining", e.map(([x, z, y]): Vec3 => [x, y + 0.03, z]), 0.008, 4);
    }
    // the hand rails sweeping up with it into the imperiale's
    for (const [dy, end] of [[0.95, 1], [0.55, 0.45]] as const) {
      const foot = at(0, r1 + 0.02);
      const pts = arc.map((t): Vec3 => { const [x, z] = at(t, r1 + 0.02); return [x, line(t) + dy, z]; });
      rods(m, "brass", [...(end === 1 ? [[foot[0], k.platY + 0.02, foot[1]] as Vec3] : []), ...pts, [-1.85, k.deck + (3.6 - k.deck) * end, -0.95]], 0.016, 5);
    }
    for (const t of [0.25, 0.5, 0.75, 1]) { const [x, z] = at(t, r1 + 0.02); m.rod("iron", [x, line(t) + 0.1, z], [x, line(t) + 0.95, z], 0.011, 4); }
  });
}

function parisGear(m: MeshBuilder): void {
  m.scope("running gear", () => {
    rearWheels(m, PO_XR, PO_REAR);
    for (const s of [-1, 1]) ellipticSpring(m, PO_XR, s * 0.6, axleY(PO_REAR) + 0.03, PO.floor, 0.45);
    // the bolster under the curve of the body's front, on the turntable
    block(m, "body", PO_XF - 0.13, PO_XF + 0.09, 1.035, 1.32, -0.42, 0.42);
    ringPlate(m, ngon(12, 0.34, Math.PI / 12, PO_XF, 0), 1.025, 1.04);
  });
}

const PARIS: AnimalVehicleSpec = {
  id: "veh-animal-bus-paris-omnibus",
  title: "Paris Omnibus",
  kind: "road",
  catalog: ANIMAL_BUS_CATALOG,
  palette: PO_PALETTE,
  weight: 2.6,
  maxspeed: 15,
  pair: true,
  hitch: [PO_XF + 0.8, 0.72, 0],
  reins: [1.95, 3.0, 0],
  kingpin: [PO_XF, 1.02, 0],
  track: 2 * PO_FORE.z,
  fore: (m) => foreCarriage(m, { x: PO_XF, wheel: PO_FORE, table: 1.02, hitch: [PO_XF + 0.8, 0.72, 0] }),
  body: (m) => {
    parisSaloon(m);
    parisImperiale(m);
    parisPlatform(m);
    roofBox(m, PO.front, PO.deck + 0.02, 0.96, 0.66);
    for (const s of [-1, 1]) coachLamp(m, PO.front + 0.04, 2.12, s * 0.9, s, 1.1);
    parisGear(m);
  },
  rolling: [{ nodes: ["rear-wheel-left", "rear-wheel-right"], diameter: 2 * PO_REAR.r }, { nodes: ["fore-wheel-left", "fore-wheel-right"], diameter: 2 * PO_FORE.r }],
  lod: (m) => {
    const k = PO;
    lodHull(m, "body", [[k.rear, k.floor], [-0.3, k.floor], [1.3, 1.21], [k.front, 1.36], [k.front, k.waist], [k.rear, k.waist]], k.low - 0.03);
    lodBlock(m, k.rear, k.front, k.waist, k.deck, -k.half, k.half, { side: "body", top: "roof" });
    for (const s of [-1, 1]) {
      laid(m, LOD_GLASS, flat(k.half), s, [pane(-1.66, 1.24, k.sill, k.head, 0)], 0.012);
      laid(m, "advert", flat(k.half), s, [pane(-1.66, 1.24, 2.35, 2.48, 0)], 0.012);
      lodBlock(m, -1.35, 1.4, 2.92, 3.16, ...side(s, 0.965, 0.995), { side: "advert", top: "body" });
      lodBlock(m, k.rear, k.front, 3.36, 3.4, ...side(s, 0.93, 0.96), { side: "iron", top: "iron" });
    }
    lodBlock(m, -1.55, 1.0, k.deck, 3.3, -0.03, 0.03, { side: "seatWood", top: false });
    lodHull(m, "leather", [[1.1, k.deck], [1.75, 2.25], [2.55, 2.2], [1.8, 2.8], [1.1, 2.8]], 0.6);
    lodBlock(m, k.plat, k.rear, 0.62, 0.77, -0.9, 0.88, { side: "body", top: "boards", bottom: "body" });
    lodBlock(m, k.plat, k.rear, k.roof, k.deck, -0.02, 1.0, { side: "roof", top: "roof", bottom: "roof" });
    // the stair as one leaning panel round the left corner
    lodSideBox(m, "body", [[-2.75, 0.64], [-2.55, 0.64], [-1.8, 2.5], [-2.05, 2.5]], -0.9, -0.3);
    for (const s of [-1, 1]) {
      lodWheel(m, "carriage", PO_XR, PO_REAR.r, ...side(s, PO_REAR.z - 0.04, PO_REAR.z + 0.04), 8);
      lodWheel(m, "carriage", PO_XF, PO_FORE.r, ...side(s, PO_FORE.z - 0.04, PO_FORE.z + 0.04), 8);
    }
  },
  references: "animal-bus-paris-omnibus",
};

export const animalBusParisOmnibus = (p?: ParamValues) => buildAnimalVehicle(PARIS, p);
export const animalBusParisOmnibusLod = (p?: ParamValues) => buildAnimalVehicleLod(PARIS, p);

// ---------------------------------------------------------------------------
// the wagonette

const WG_REAR: Wheel = { r: 0.66, sides: 20, z: 0.86, w: 0.065, spokes: 14, hub: 0.1 };
const WG_FORE: Wheel = { r: 0.44, sides: 16, z: 0.8, w: 0.06, spokes: 12, hub: 0.09 };
const WG_XR = -1.05;
const WG_XF = 1.3;
const WG = { bed: 0.95, floor: 1.08, rear: -2.15, front: 0.85, half: 0.78, canopy: 2.72 };
/** The cross benches, front first: x of the seat's middle; each row's floor a riser higher. */
const WG_ROWS = [0.5, -0.1, -0.7, -1.3, -1.9];
const WG_RISE = 0.09;
/** The sweep of the side's lower board, climbing toward the rear with the floors. */
const sweep = (x: number): number => WG.floor + 0.045 + (WG_RISE / 0.6) * (0.5 - x);

const WG_PALETTE: Record<string, MaterialSpec> = {
  ...BASE,
  body: { color: "#23402f", roughness: 0.45 },
  panel: { color: "#7b4b2a", roughness: 0.55 },
  carriage: { color: "#8c2a1f", roughness: 0.6 },
  canvas: { color: "#e3d8bc", roughness: 0.95 },
  fringe: { color: "#9c3324", roughness: 0.9 },
};

/** The body: the climbing side board, the varnished seat ends cut out in curves between the benches, the well under the floor. */
function wagonetteBody(m: MeshBuilder): void {
  const k = WG;
  const f = flat(k.half);
  m.scope("body", () => {
    // solid between the sides, stepped floors inside
    hull(m, "body", flat(k.half), [[k.rear, k.bed + 0.05], [k.rear + 0.08, k.bed], [k.front, k.bed], [k.front, sweep(k.front) - 0.05], [k.rear, sweep(k.rear) - 0.05]]);
    for (const s of [-1, 1]) {
      m.sweep("body", "z", [[k.rear, sweep(k.rear) - 0.06], [k.front, sweep(k.front) - 0.06], [k.front, sweep(k.front)], [k.rear, sweep(k.rear)]], s * (k.half - 0.035), [[k.rear, sweep(k.rear) - 0.06], [k.front, sweep(k.front) - 0.06], [k.front, sweep(k.front)], [k.rear, sweep(k.rear)]], s * k.half);
      laid(m, "lining", f, s, [...brush([[k.rear + 0.01, sweep(k.rear) - 0.018], [k.front - 0.01, sweep(k.front) - 0.018]], 0.014), ...brush([[k.rear + 0.06, k.bed + 0.035], [k.front - 0.03, k.bed + 0.035]], 0.012)], 0.004);
      letters(m, "lining", f, s, "EXCURSIONS", 0.16, sweep(0.16) - 0.117, 0.075, 1.12, 0.004, 0.2, -WG_RISE / 0.6);
    }
    // the well between the wheels, its front curved up behind the fore-carriage
    hull(m, "panel", { xs: [[0, 0]], ys: [[0.7, 0.4], [0.96, 0.48]] }, [[-1.95, 0.8], [-1.85, 0.7], [-0.1, 0.7], [0.12, 0.78], [0.3, 0.96], [-2.0, 0.96]]);
    // the tail's gold-lined panel and the folding step
    for (const [y0, y1, z0, z1] of [[1.06, 1.072, -0.7, 0.7], [1.42, 1.432, -0.7, 0.7], [1.06, 1.432, -0.71, -0.698], [1.06, 1.432, 0.698, 0.71]] as const) block(m, "lining", k.rear - 0.005, k.rear + 0.01, y0, y1, z0, z1);
    block(m, "iron", k.rear - 0.38, k.rear - 0.1, 0.58, 0.61, -0.24, 0.24);
    for (const z of [-0.2, 0.2]) rods(m, "iron", [[k.rear - 0.34, 0.595, z], [k.rear - 0.16, 0.6, z], [k.rear + 0.1, k.bed + 0.02, z]], 0.016, 4);
  });
  m.scope("benches", () => {
    const [n, h] = [6, k.half];
    WG_ROWS.forEach((x, i) => {
      const y = k.floor + WG_RISE * i + 0.42;
      const xc = x + 0.03;
      // the seat end: waisted by the round cut-outs either side, spreading to the board below and the seat above
      const w = (t: number): number => 0.3 - 0.205 * Math.sqrt(Math.max(0, 1 - ((t - 0.47) / 0.54) ** 2));
      const row = (t: number, e: number): Pt => { const px = xc + e * w(t); return [Math.min(px, k.front), (1 - t) * sweep(px) + t * (y - 0.05)]; };
      for (const s of [-1, 1]) {
        const at = [s * (h - 0.035), s * h] as const;
        for (let j = 0; j < n; j++) {
          const q: Ring = [row(j / n, -1), row(j / n, 1), row((j + 1) / n, 1), row((j + 1) / n, -1)];
          m.sweep("panel", "z", q, at[0], q, at[1], true);
        }
        for (const e of [-1, 1]) laid(m, "lining", f, s, brush([0.12, 0.3, 0.47, 0.64, 0.82].map((t): Pt => { const [px, py] = row(t, e); return [px - e * 0.03, py]; }), 0.01), 0.004);
        // the arm iron looped over the seat's end
        rods(m, "iron", [[xc + 0.17, y - 0.03, s * (h - 0.02)], [xc + 0.19, y + 0.17, s * (h - 0.02)], [xc + 0.1, y + 0.21, s * (h - 0.02)], [xc - 0.18, y + 0.19, s * (h - 0.02)]], 0.011, 4);
      }
      block(m, "seatWood", xc - 0.2, xc + 0.2, y - 0.055, y - 0.02, -h - 0.015, h + 0.015);
      block(m, "cushion", xc - 0.19, xc + 0.19, y - 0.025, y + 0.035, -h + 0.02, h - 0.02);
      // the back board leaning rearward, its corners cut round
      bent(m, "leather", [[xc - 0.2, y + 0.12, -h + 0.05, h - 0.05], [xc - 0.21, y + 0.17, -h + 0.01, h - 0.01], [xc - 0.245, y + 0.34, -h + 0.01, h - 0.01], [xc - 0.255, y + 0.39, -h + 0.06, h - 0.06]].map((p) => p as [number, number, number, number]), 0.028);
      for (const z of [-0.45, 0.45]) m.rod("iron", [xc - 0.18, y - 0.03, z], [xc - 0.215, y + 0.2, z], 0.014, 4);
    });
    // the tail board closing the last row, curved like the seat ends
    const yb = k.floor + WG_RISE * 4 + 0.39;
    bent(m, "panel", [[k.rear + 0.03, sweep(k.rear) - 0.06, -h + 0.035, h - 0.035], [k.rear + 0.07, sweep(k.rear) + 0.12, -h + 0.035, h - 0.035], [k.rear + 0.09, yb, -h + 0.035, h - 0.035]], 0.03);
  });
}

/** The thin canopy on slender posts: rounded at its ends, a dark rim, a scalloped fringe and the curtains gathered under it. */
function wagonetteCanopy(m: MeshBuilder): void {
  const k = WG;
  m.scope("canopy", () => {
    const [x0, x1, h, y] = [k.rear - 0.08, k.front + 0.1, 0.86, k.canopy];
    for (const s of [-1, 1]) for (const x of [k.rear + 0.05, -0.4, k.front - 0.05]) m.rod("iron", [x, sweep(x) - 0.1, s * (k.half - 0.055)], [x, y + 0.02, s * (k.half - 0.02)], 0.014, 6);
    const plan = (g: number): Ring => ccw(pane(x0 + g, x1 - g, -h + g, h - g, Math.max(0.05, 0.32 - g * 0.6), 4));
    m.prism("iron", plan(0), y, y + 0.055, false);
    m.cap("canvas", plan(0), y, false);
    m.loft("canvas", plan(0), y + 0.055, plan(0.24), y + 0.13, false);
    m.loft("canvas", plan(0.24), y + 0.13, plan(0.6), y + 0.155);
    // the fringe, scallop by scallop round the rim, seen from both sides
    const ring = plan(0.006);
    const per = ring.map((a, i) => { const b = ring[(i + 1) % ring.length]!; return Math.hypot(b[0] - a[0], b[1] - a[1]); });
    const total = per.reduce((a, b) => a + b, 0);
    const point = (d: number): [number, number] => {
      let i = 0;
      for (; i < per.length - 1 && d > per[i]! + 1e-9; i++) d -= per[i]!;
      const [a, b] = [ring[i]!, ring[(i + 1) % ring.length]!];
      return [a[0] + ((b[0] - a[0]) * d) / per[i]!, a[1] + ((b[1] - a[1]) * d) / per[i]!];
    };
    const count = 56;
    const pts: Vec3[][] = [];
    for (let i = 0; i < count; i++) {
      const [p, q] = [point((total * i) / count), point((total * (i + 1)) / count)];
      const [a, b] = [0.25, 0.75].map((t): [number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) as [[number, number], [number, number]];
      const v = ([x, z]: [number, number], yy: number): Vec3 => [x, yy, z];
      pts.push([v(p, y + 0.005), v(q, y + 0.005), v(q, y - 0.05), v(p, y - 0.05)], [v(p, y - 0.05), v(q, y - 0.05), v(b, y - 0.105), v(a, y - 0.105)]);
    }
    for (const e of [-1, 1]) for (const c of pts) {
      const [a, b] = [c[0]!, c[1]!];
      // outward is to the right of the counter-clockwise run
      const n: Vec3 = [e * (b[2] - a[2]), 0, -e * (b[0] - a[0])];
      m.facets("fringe", [c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!], n);
    }
    for (const s of [-1, 1]) for (const [a, b] of [[k.rear + 0.1, -0.44], [-0.36, k.front - 0.1]] as const) {
      const mid = (a + b) / 2;
      rods(m, "canvas", [[a, y - 0.035, s * 0.73], [(a + mid) / 2, y - 0.055, s * 0.73], [mid, y - 0.03, s * 0.73], [(b + mid) / 2, y - 0.055, s * 0.73], [b, y - 0.035, s * 0.73]], 0.04, 6);
    }
  });
}

/** The driver's box: a waisted seat pedestal over the fore-carriage, the low floor and toe board, the upright dash with its rail, a big lamp either side. */
function wagonetteBox(m: MeshBuilder): void {
  const k = WG;
  m.scope("driver's box", () => {
    const prof: ReadonlyArray<readonly [number, number, number]> = [[k.bed, 0.8, 1.62], [1.04, 0.83, 1.52], [1.12, 0.84, 1.42], [1.26, 0.85, 1.34], [1.46, 0.85, 1.32], [1.62, 0.85, 1.36], [1.74, 0.85, 1.43]];
    for (let i = 0; i + 1 < prof.length; i++) {
      const [a, b] = [prof[i]!, prof[i + 1]!];
      const q: Ring = [[a[1], a[0]], [a[2], a[0]], [b[2], b[0]], [b[1], b[0]]];
      m.sweep("body", "z", q, -0.66, q, 0.66);
    }
    for (const s of [-1, 1]) laid(m, "lining", flat(0.66), s, [...brush([[1.44, 1.07], [1.36, 1.13], [1.29, 1.27], [1.27, 1.46], [1.31, 1.62], [1.37, 1.7], [0.9, 1.7], [0.9, 1.07]], 0.013, true)], 0.004);
    block(m, "panel", k.front - 0.01, 1.46, 1.735, 1.78, -0.7, 0.7);
    block(m, "leather", k.front + 0.03, 1.43, 1.775, 1.865, -0.66, 0.66);
    for (const s of [-1, 1]) rods(m, "iron", [[1.4, 1.77, s * 0.68], [1.4, 2.0, s * 0.68], [k.front + 0.06, 2.1, s * 0.68], [k.front + 0.06, 1.77, s * 0.68]], 0.013, 5);
    m.rod("iron", [k.front + 0.06, 2.1, -0.68], [k.front + 0.06, 2.1, 0.68], 0.013, 5);
    bent(m, "leather", [[k.front + 0.1, 1.9, -0.6, 0.6], [k.front + 0.07, 2.08, -0.6, 0.6]], 0.03);
    // the floor, the toe board and the dash, its rail curled at the ends
    bent(m, "boards", [[1.5, 1.0, -0.64, 0.64], [1.62, 1.0, -0.64, 0.64], [1.85, 1.2, -0.64, 0.64]], 0.045);
    bent(m, "leather", [[1.845, 1.185, -0.62, 0.62], [1.885, 1.32, -0.63, 0.63], [1.895, 1.48, -0.63, 0.63], [1.865, 1.68, -0.6, 0.6]], 0.028);
    rods(m, "iron", [[1.88, 1.84, -0.64], [1.88, 1.8, -0.56], [1.88, 1.79, 0], [1.88, 1.8, 0.56], [1.88, 1.84, 0.64]], 0.013, 5);
    for (const s of [-1, 1]) m.rod("iron", [1.875, 1.64, s * 0.46], [1.88, 1.8, s * 0.46], 0.012, 4);
    for (const s of [-1, 1]) coachLamp(m, 1.2, 1.88, s * 0.8, s, 1.3);
  });
}

function wagonetteGear(m: MeshBuilder): void {
  m.scope("running gear", () => {
    rearWheels(m, WG_XR, WG_REAR);
    for (const s of [-1, 1]) ellipticSpring(m, WG_XR, s * 0.6, axleY(WG_REAR) + 0.03, WG.bed, 0.42);
    block(m, "carriage", WG_XF - 0.14, WG_XF + 0.14, 0.75, WG.bed + 0.01, -0.42, 0.42);
    ringPlate(m, ngon(12, 0.34, Math.PI / 12, WG_XF, 0), 0.74, 0.755);
  });
}

const WAGONETTE: AnimalVehicleSpec = {
  id: "veh-animal-bus-wagonette",
  title: "Wagonette",
  kind: "road",
  catalog: ANIMAL_BUS_CATALOG,
  palette: WG_PALETTE,
  weight: 0.9,
  maxspeed: 18,
  pair: true,
  hitch: [WG_XF + 0.78, 0.68, 0],
  reins: [1.6, 2.15, 0],
  kingpin: [WG_XF, 0.74, 0],
  track: 2 * WG_FORE.z,
  fore: (m) => foreCarriage(m, { x: WG_XF, wheel: WG_FORE, table: 0.74, hitch: [WG_XF + 0.78, 0.68, 0] }),
  body: (m) => {
    wagonetteBody(m);
    wagonetteCanopy(m);
    wagonetteBox(m);
    wagonetteGear(m);
  },
  rolling: [{ nodes: ["rear-wheel-left", "rear-wheel-right"], diameter: 2 * WG_REAR.r }, { nodes: ["fore-wheel-left", "fore-wheel-right"], diameter: 2 * WG_FORE.r }],
  lod: (m) => {
    const k = WG;
    lodHull(m, "body", [[k.rear, k.bed], [k.front, k.bed], [k.front, sweep(k.front)], [k.rear, sweep(k.rear)]], k.half);
    WG_ROWS.forEach((x, i) => {
      const y = k.floor + WG_RISE * i + 0.42;
      lodSideBox(m, "panel", [[x - 0.09, sweep(x) - 0.05], [x + 0.15, sweep(x) - 0.05], [x + 0.2, y], [x - 0.14, y]], -k.half + 0.01, k.half - 0.01);
      lodSideBox(m, "leather", [[x - 0.19, y], [x - 0.15, y], [x - 0.2, y + 0.38], [x - 0.24, y + 0.38]], -k.half + 0.02, k.half - 0.02);
    });
    lodHull(m, "body", [[k.front, k.bed], [1.55, k.bed], [1.36, 1.3], [1.43, 1.86], [k.front, 1.86]], 0.67);
    lodSideBox(m, "leather", [[1.6, 0.96], [1.88, 1.18], [1.88, 1.7], [1.84, 1.7]], -0.62, 0.62);
    lodBlock(m, k.rear - 0.08, k.front + 0.1, k.canopy - 0.08, k.canopy + 0.13, -0.86, 0.86, { side: "fringe", top: "canvas", bottom: "canvas" });
    for (const s of [-1, 1]) {
      lodWheel(m, "carriage", WG_XR, WG_REAR.r, ...side(s, WG_REAR.z - 0.04, WG_REAR.z + 0.04), 8);
      lodWheel(m, "carriage", WG_XF, WG_FORE.r, ...side(s, WG_FORE.z - 0.04, WG_FORE.z + 0.04), 8);
    }
  },
  references: "animal-bus-wagonette",
};

export const animalBusWagonette = (p?: ParamValues) => buildAnimalVehicle(WAGONETTE, p);
export const animalBusWagonetteLod = (p?: ParamValues) => buildAnimalVehicleLod(WAGONETTE, p);

/** The animal-drawn road coaches. */
export const ANIMAL_BUSES: readonly ProceduralDesign[] = [
  animalVehicleDesign(KNIFEBOARD, { build: animalBusKnifeboardOmnibus, buildLod: animalBusKnifeboardOmnibusLod }),
  animalVehicleDesign(STAGECOACH, { build: animalBusStagecoach, buildLod: animalBusStagecoachLod }),
  animalVehicleDesign(PARIS, { build: animalBusParisOmnibus, buildLod: animalBusParisOmnibusLod }),
  animalVehicleDesign(WAGONETTE, { build: animalBusWagonette, buildLod: animalBusWagonetteLod }),
];
