// Bozankaya SNG 12T (docs/models/prague-fleet.md): the 12 m low-floor battery
// trolleybus Bozankaya builds in Ankara (Turkey), with Medcom's traction gear.
// Prague (DPP) signed a framework contract for up to 70 in January 2025 and ordered
// 30 (510, the type-approval car of June 2025, and the series from 511); they opened
// line 52 on 21 September 2026 and lines 51 and 53 that autumn, running off the
// wires on their batteries. PID livery: light grey, the glazing in a dark band down
// to about 1 m, red blocks round the wheels, red stripes on the roof fairings over
// them, the face's red block on its left half from the windscreen to the foot,
// crossed by the dark lamp band. A refined world bus (worldBusKit.ts, `detail: true`)
// at Bozankaya's published size (12.15 m, 2.555 m wide, 3.4 m high over the roof
// fairings), the side positions from 1-D projective fits of the three-quarter
// photographs in assets/bozankaya-sng12t/ (no side-on photograph exists yet).
// The id is stored in the game's saved maps: never rename it.

import type { MeshBuilder } from "../meshBuilder.ts";
import { endLamp, endLettering, endSlab, sideSlab } from "../busKit.ts";
import { roofBox, type CityCtx } from "../cityBuses.ts";
import { block } from "../vehicleParts.ts";
import { worldBus, worldBusLod, type Band, type WorldBusSpec } from "../worldBusKit.ts";
import { lowFloor, g, type WorldBus } from "../worldBuses.ts";

/** PID light grey (in daylight), PID red, the dark glazing band, PID's pictogram blue. */
const SNG_WHITE = "#dfe1e3";
const SNG_RED = "#e2141c";
const SNG_BLACK = "#1b1d21";
const SNG_BLUE = "#2f62b4";

/** Over the body (Bozankaya: 12,150 mm), its width (2,555 mm). */
const SNG_LENGTH = 12.15;
const SNG_WIDTH = 2.55;
/** The body's crown at the face's top (photo of 527: 3.2 m); the roof fairings to the published 3.4 m. */
const SNG_ROOF = 3.2;
const SNG_FAIRING = 3.36;
const SNG_FAIRING_LOW = 3.27;
/** The fairings' sides stand in from the body's rounded roof edge. */
const SNG_FAIRING_HALF = SNG_WIDTH / 2 - 0.16;
/** The dark glazing band's foot and head on the sides (the left-side photo of 515 at 353 px/m). */
const SNG_SILL = 0.96;
const SNG_HEAD = 2.9;
/** The face: the windscreen's foot, the dark display surround's head, the lamp band. */
const SNG_SCREEN = 1.05;
const SNG_SCREEN_TOP = 2.92;
const SNG_LAMPS: readonly [number, number] = [0.5, 0.66];
/** PID's red block on the face's left half (z, m from the middle; - is the bus's left). */
const SNG_FACE_RED: readonly [number, number] = [-1.09, -0.23];

/** The axles (m from the nose): the fits gave 2.35 / 2.55 and 8.76 / 9.1; the rear one driven (ZF AV 133 portal axle). */
const SNG_AXLES: WorldBusSpec["axles"] = [{ at: 2.45 }, { at: 8.9, drive: true }];
/** The three double doors on the right: behind the face, ahead of the rear arch, behind it. */
const SNG_DOORS: Array<[number, number]> = [[0.28, 1.55], [6.45, 7.75], [9.65, 10.95]];
/** The red blocks round the wheels (m from the nose, both sides) and the red on the cant panel over them. */
const SNG_BLOCKS: Array<[number, number]> = [[1.65, 4.1], [7.95, 9.9]];
const SNG_ROOF_RED: Array<[number, number]> = [[1.7, 4.2], [8.05, 10.0]];
/** The trolley poles' base (photo of 530: the poles rise over the first bay behind the front door). */
const SNG_POLES = 3.2;

/** The side paint: the red blocks from the skirt to the sill and on the cant over them, the dark glazing band behind the face's corners. */
function sngPaint(eave: number): Band[] {
  const out: Band[] = [];
  for (const [u0, u1] of SNG_BLOCKS) out.push([u0, u1, 0.2, SNG_SILL, "red"]);
  // the red over the blocks on the light cant panel between the glazing and the roof's edge
  for (const [u0, u1] of SNG_ROOF_RED) out.push([u0, u1, SNG_HEAD + 0.03, eave + 0.005, "red"]);
  out.push([0.32, SNG_LENGTH - 0.22, SNG_SILL, SNG_HEAD, "band"]);
  return out;
}

export function sng12tSpec(): WorldBusSpec {
  const base = lowFloor({
    length: SNG_LENGTH, width: SNG_WIDTH, height: SNG_ROOF, axles: SNG_AXLES, doors: SNG_DOORS, rake: 0.12,
    livery: { body: SNG_WHITE, red: SNG_RED, skirt: SNG_WHITE, band: SNG_BLACK, pod: SNG_WHITE, pict: SNG_BLUE, bumper: SNG_WHITE },
    // the cab's roof cap, the long fairing over the converter and the batteries (the poles' base at its
    // front), the lower fairing over the rear axle with the air conditioning
    roof: [
      [0.2, 1.75, SNG_WIDTH / 2 - 0.14, SNG_ROOF + 0.05, "pod"],
      [1.7, 7.95, SNG_FAIRING_HALF, SNG_FAIRING, "pod"],
      [7.9, 11.75, SNG_FAIRING_HALF - 0.02, SNG_FAIRING_LOW, "pod"],
    ],
    trolley: SNG_POLES,
    mirrors: "ear",
  });
  // the sides run nearly upright to 3.14 m (the photographs: the cant panel 2.9-3.14 m under a tight roof edge)
  const eave = SNG_ROOF - 0.06;
  return {
    ...base,
    eave,
    // the face's corners round back 0.3 m along the side and 0.18 m across
    front: { ...base.front, chamfer: [0.3, 0.18] },
    rear: { ...base.rear, chamfer: [0.25, 0.14] },
    floor: 0.27,
    door: { ...base.door, top: 2.78, panes: [[0.42, 2.7]] },
    pane: { glass: [SNG_SILL + 0.04, SNG_HEAD - 0.05], inset: 0.02, glassMat: "glassDark" },
    pitch: 1.5,
    paint: sngPaint(eave),
    // the windscreen from 1.05 m nearly the face's width, the display in the dark surround at its top
    screen: { y0: SNG_SCREEN, y1: SNG_SCREEN_TOP, half: SNG_WIDTH / 2 - 0.08, sign: [2.6, 2.82] },
    lamps: { kind: "corner", y0: SNG_LAMPS[0], y1: SNG_LAMPS[1], w: 0.5 },
    grille: undefined,
    // the large rear window of Bozankaya's trolleybus (the maker's photograph), the lamp columns from 0.55 m
    back: { window: [1.25, eave - 0.3, SNG_WIDTH / 2 - 0.16], lamps: 0.55 },
    finish: { badge: { y: 0.78, r: 0.045 }, bumper: null, name: null },
    detail: true,
    extras: sngExtras,
  };
}

/** The SNG 12T's own fittings: the PID face and tail, the slogan, the poles' hooks, the "pid" marks. */
function sngExtras(c: CityCtx, s: WorldBusSpec): void {
  const hw = c.hw;
  c.d.fit("sng nose", c.nose, () => {
    const m = c.m();
    const f = c.frame;
    const [r0, r1] = SNG_FACE_RED;
    // PID's red block on the left half, over and under the lamp band
    endSlab(m, "red", f, 1, r0, r1, SNG_LAMPS[1] + 0.02, SNG_SCREEN - 0.05, 0.004);
    endSlab(m, "red", f, 1, r0, r1, 0.3, SNG_LAMPS[0] - 0.02, 0.004);
    // the dark lamp band across between the corner clusters
    const zl = hw - 0.07 - 0.5 - 0.02;
    endSlab(m, "frame", f, 1, -zl, zl, SNG_LAMPS[0] - 0.02, SNG_LAMPS[1] + 0.02, 0.006);
    // "dpp" and the fleet number in white on the red; the pictograms and "pid" in red on the grey
    endLettering(m, f, 1, -0.62, -0.32, 0.86, 0.08, 0.01, "body");
    endLettering(m, f, 1, -1.0, -0.72, 0.86, 0.09, 0.01, "body");
    for (const z of [0.35, 0.5, 0.65]) endLamp(m, "pict", f, 1, z, 0.86, 0.055, 0.012, undefined, 10);
    endLettering(m, f, 1, 0.78, 1.02, 0.86, 0.09, 0.01, "red");
    // the windscreen's lower part shows the lit saloon behind it, lighter than the display's dark surround
    const half = SNG_WIDTH / 2 - 0.08;
    endSlab(m, "glassLight", f, 1, -half + 0.04, half - 0.04, SNG_SCREEN + 0.06, 2.5, 0.024);
    // the small round lamps low in the corners (the kit's plate sits on the red's edge)
    for (const sd of [-1, 1]) endLamp(m, "lampHead", f, 1, sd * (hw - 0.14), 0.37, 0.035, 0.014, "frame", 10);
  });
  c.d.fit("sng tail", c.tail, () => {
    const m = c.m();
    const f = c.frame;
    // PID's red left half under the rear window (as on DPP's other new buses; not photographed)
    endSlab(m, "red", f, -1, -hw + 0.3, -0.05, 0.3, 1.15, 0.004);
    endLettering(m, f, -1, -0.85, -0.5, 0.95, 0.08, 0.01, "body");
    // the tall red lamps up the rear window's corners (the maker's photograph)
    for (const sd of [-1, 1]) endSlab(m, "lampRed", f, -1, sd * (hw - 0.09) - 0.025, sd * (hw - 0.09) + 0.025, s.eave - 0.55, s.eave - 0.15, 0.016);
    endSlab(m, "plate", f, -1, 0.1, 0.62, 0.4, 0.51, 0.012);
  });
  // the slogan on the cant panel's grey behind the front red, read from afar
  const [t0, t1] = [c.x(7.5), c.x(4.5)];
  c.d.fit("names", (t0 + t1) / 2, () => {
    for (const sd of [-1, 1]) sideSlab(c.m(), "frame", c.frame, sd, t0, t1, SNG_HEAD + 0.07, SNG_HEAD + 0.1, 0.01);
  });
  // the hooks the lowered poles rest in, on the rear fairing
  const xh = c.x(SNG_POLES + 5.3);
  roofBox(c, "pole hooks", xh - 0.05, xh + 0.05, -0.38, 0.38, SNG_FAIRING_LOW + 0.03, "frame", SNG_FAIRING_LOW - 0.02);
  c.d.fit("pole hooks", xh, () => {
    for (const z of [-0.3, 0.3]) {
      block(c.m(), "frame", xh - 0.04, xh + 0.04, SNG_FAIRING_LOW + 0.02, SNG_FAIRING_LOW + 0.29, z - 0.07, z - 0.05);
      block(c.m(), "frame", xh - 0.04, xh + 0.04, SNG_FAIRING_LOW + 0.02, SNG_FAIRING_LOW + 0.29, z + 0.05, z + 0.07);
    }
  });
  // PID's red "pid" on the grey behind the front block, both sides
  const [p0, p1] = [c.x(4.65), c.x(4.3)];
  c.d.fit("names", (p0 + p1) / 2, () => {
    for (const sd of [-1, 1]) sideSlab(c.m(), "red", c.frame, sd, p0, p1, 0.58, 0.74, 0.01);
  });
}

export function bozankayaSng12t(): MeshBuilder { return worldBus(sng12tSpec()); }
export function bozankayaSng12tLod(): MeshBuilder { return worldBusLod(sng12tSpec()); }

/** The design: about 12 t empty (approx.; 19 t allowed), 160 kW (the 240 kW option not taken), 80 km/h (Bozankaya). */
export const BOZANKAYA_SNG12T: WorldBus = {
  id: "veh-bozankaya-sng12t", title: "Bozankaya SNG 12T", spec: sng12tSpec, build: bozankayaSng12t, buildLod: bozankayaSng12tLod,
  game: g(12.0, 160, 80), references: "bozankaya-sng12t",
};
