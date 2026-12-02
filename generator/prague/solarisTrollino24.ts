// Skoda-Solaris 24m (docs/models/prague-fleet.md): the double-articulated (three bodies, two
// joints) battery trolleybus Skoda Electric and Solaris build together - the Solaris Trollino 24
// body (an Urbino IV, lengthened from the Urbino 18 by a third body) delivered to Skoda in Plzen,
// which fits the BlueDrive traction gear and the batteries (cs.wikipedia "Skoda-Solaris 24m";
// called Skoda-Solaris Trollino 24 in Bratislava, unofficially Skoda 38Tr). Prague (DPP) took 20
// (401-420, 2023-2024) for line 59 from Nadrazi Veleslavin to the airport, in service since
// 6 March 2024; Bratislava 16. Modelled in Prague's PID livery: light grey, red blocks round the
// arches from the skirt to the glazing, the glazing in a black band to the eave, the white roof
// fairings over the batteries with leaning red stripes; the Urbino IV face black from under the
// windscreen to the roof, the lower face white with PID's red block on its left half; the tail's
// black upper half, the red left half under it. The poles stand on the rear body's roof, behind
// its short fairing, and lie back to the hooks on a rack over the tail.
// Published figures (cs.wikipedia): 24.7 m long, 2.55 m wide, 3.5 m over the lowered poles,
// wheelbases 5.9 + 6.0 + 7.35 m, overhangs 2.7 / 2.75 m, floor 0.32 m, five double doors on the
// right, axles 2 and 3 driven (2 x 160 kW), 38 t empty, 70 km/h. The joints, doors and blocks
// from 1-D projective fits of the photographs in assets/solaris-trollino-24/. The id is stored in
// the game's saved maps: never rename it.

import type { MeshBuilder } from "../meshBuilder.ts";
import type { ParamValues } from "../design.ts";
import { endBar, endLamp, endLettering, endSlab, sideSlab } from "../busKit.ts";
import { roofBox, type CityCtx } from "../cityBuses.ts";
import { block } from "../vehicleParts.ts";
import { worldBus, worldBusLod, type Band, type WorldBusSpec } from "../worldBusKit.ts";
import { lowFloor, g, type WorldBus } from "../worldBuses.ts";

/** PID light grey, PID red, the black of the glazing band and the face, PID's pictogram blue, the roof's grey gear. */
const T24_WHITE = "#dfe1e3";
const T24_RED = "#e2141c";
const T24_BLACK = "#1b1d21";
const T24_BLUE = "#2f62b4";
const T24_GEAR = "#b9bdc2";

const T24_LENGTH = 24.7;
/** The body's crown (the lowered poles' shoes reach the published 3.5 m); the fairings' top. */
const T24_ROOF = 3.0;
const T24_FAIRING = 3.36;
/** The glazing band's foot (the red blocks' top), and the face's black from under the windscreen up. */
const T24_SILL = 1.18;
const T24_FACE = 0.97;
/** The joints' middles, metres from the nose. */
const T24_JOINTS: readonly [number, number] = [10.3, 17.2];
/** The poles' base on the rear body's roof (the shoes lie at the tail). */
const T24_POLES = 18.95;

/** The red blocks round the four arches, metres from the nose (both sides). */
const T24_BLOCKS: ReadonlyArray<readonly [number, number]> = [[1.72, 3.62], [7.82, 9.42], [13.82, 15.4], [21.18, 22.75]];

/** The side paint: the red blocks to the glazing, the black glazing band behind the nose's rounded corners. */
function t24Paint(eave: number): Band[] {
  const out: Band[] = [];
  for (const [u0, u1] of T24_BLOCKS) out.push([u0, u1, 0.2, T24_SILL, "red"]);
  out.push([0.42, T24_LENGTH - 0.3, T24_SILL, eave - 0.02, "band"]);
  // the face's black runs round the nose's corners to the front door
  out.push([0, 0.42, T24_FACE, eave - 0.02, "band"]);
  return out;
}

export function trollino24Spec(_p?: ParamValues): WorldBusSpec {
  const [j1, j2] = T24_JOINTS;
  const base = lowFloor({
    length: T24_LENGTH, height: T24_ROOF, width: 2.55, rake: 0.1,
    axles: [{ at: 2.7 }, { at: 8.6, drive: true }, { at: 14.6, drive: true }, { at: 21.95 }],
    // five double doors on the right: the front one, one ahead of each of the first three
    // axles behind it, and one behind the last axle
    doors: [[0.3, 1.55], [5.25, 6.5], [12.0, 13.25], [19.6, 20.85], [23.0, 24.25]],
    bodies: [[0, j1 - 0.4], [j1 + 0.4, j2 - 0.4], [j2 + 0.4, T24_LENGTH]],
    livery: { body: T24_WHITE, red: T24_RED, skirt: T24_WHITE, band: T24_BLACK, pod: T24_WHITE, gear: T24_GEAR, mask: T24_BLACK, pict: T24_BLUE, mesh: "#2c2f34", slat: "#6a6e74", bellows: "#a7abb0" },
    trolley: T24_POLES,
  });
  const eave = base.eave;
  return {
    ...base,
    front: { ...base.front, chamfer: [0.4, 0.26] },
    rear: { ...base.rear, chamfer: [0.3, 0.16] },
    floor: 0.32,
    door: { ...base.door, top: eave - 0.16, panes: [[0.45, eave - 0.24]] },
    pane: { glass: [T24_SILL + 0.04, eave - 0.1], inset: 0.02, glassMat: "glassDark" },
    pitch: 1.45,
    paint: t24Paint(eave),
    // the deep windscreen, the display behind its top
    screen: { y0: 1.08, y1: eave - 0.04, half: 1.275 - 0.1, sign: [eave - 0.33, eave - 0.07] },
    lamps: { kind: "corner", y0: 0.56, y1: 0.68, w: 0.4 },
    grille: undefined,
    // the rear window in the black upper half; the lamps low in the corners
    back: { window: [1.95, eave - 0.14, 1.275 - 0.22], lamps: 0.56 },
    finish: { badge: null, bumper: null, name: null },
    mirrors: "ear",
    detail: true,
    extras: (c, s) => t24Extras(c, s),
  };
}

/** A red stripe `w` long leaning back across a roof fairing's sides, from `u` metres behind the nose at its foot. */
function fairingStripe(c: CityCtx, u: number, w: number, half: number, y0: number, y1: number): void {
  const xa = c.x(u);
  c.d.fit("roof fairings", xa, () => {
    const m = c.m();
    for (const sd of [-1, 1]) {
      const z = sd * (half + 0.006);
      const lean = 0.1;
      m.slab("red", [[xa, y0, z], [xa - w, y0, z], [xa - w - lean, y1, z], [xa - lean, y1, z]], [0, 0, -sd * 0.012]);
    }
  });
}

/** The Skoda-Solaris 24m's own fittings: the PID face and tail, the roof fairings, the poles' rack, hatches. */
function t24Extras(c: CityCtx, s: WorldBusSpec): void {
  const hw = c.hw;
  const eave = s.eave;
  const H = s.height;
  c.d.fit("t24 nose", c.nose, () => {
    const m = c.m();
    const f = c.frame;
    // the Urbino IV face: black from under the windscreen (the windscreen's frame and glass reach the roof)
    endSlab(m, "mask", f, 1, -hw + 0.03, hw - 0.03, T24_FACE, s.screen.y0 - 0.04, 0.005);
    // PID's red block on the left half, from the black down to the foot
    endSlab(m, "red", f, 1, -hw + 0.25, -0.14, 0.33, T24_FACE - 0.005, 0.003);
    // the dark sweeps from the lamp clusters down and in to the bumper's foot
    for (const sd of [-1, 1]) {
      // in two pieces, either side of the chin's kink at 0.43 m (one bar across it would sink in)
      endBar(m, "frame", f, 1, [sd * (hw - 0.8), 0.385], [sd * (hw - 0.74), 0.425], 0.12, 0.006);
      endBar(m, "frame", f, 1, [sd * (hw - 0.74), 0.435], [sd * (hw - 0.45), 0.62], 0.12, 0.006);
    }
    // the pictograms on the white half, PID's name beside them, the fleet number on the red
    for (const z of [0.58, 0.45, 0.32]) endLamp(m, "pict", f, 1, z, 0.77, 0.05, 0.012, undefined, 10);
    endLettering(m, f, 1, 0.72, 1.0, 0.74, 0.09, 0.01, "red");
    endLettering(m, f, 1, -0.88, -0.55, 0.73, 0.09, 0.01, "body");
    // the Solaris oval and the Skoda name under it in the middle
    endSlab(m, "frame", f, 1, -0.16, 0.16, 0.73, 0.81, 0.01);
    endSlab(m, "chrome", f, 1, -0.13, 0.13, 0.75, 0.79, 0.016);
    endLettering(m, f, 1, -0.12, 0.12, 0.63, 0.05, 0.01, "frame");
  });
  c.d.fit("t24 tail", c.tail, () => {
    const m = c.m();
    const f = c.frame;
    // the black upper half round the rear window, from 1.72 m to the roof
    endSlab(m, "mask", f, -1, -hw + 0.03, hw - 0.03, 1.72, eave - 0.01, 0.005);
    // the "Pozor, vybocuje!" warnings either side of the display, "Trollino 24", the fleet number
    endSlab(m, "sign", f, -1, -0.16, 0.16, eave - 0.12, eave - 0.03, 0.012);
    for (const sd of [-1, 1]) endLettering(m, f, -1, sd > 0 ? 0.45 : -0.9, sd > 0 ? 0.9 : -0.45, eave - 0.1, 0.06, 0.012, "body");
    endLettering(m, f, -1, -0.75, -0.5, 1.8, 0.07, 0.012, "body");
    // PID's red left half under it, the long-vehicle plate and the tow cover on it
    endSlab(m, "red", f, -1, -hw + 0.34, 0.09, 0.33, 1.715, 0.003);
    endSlab(m, "lampAmber", f, -1, -0.55, 0.45, 1.42, 1.58, 0.012);
    endSlab(m, "red", f, -1, -0.32, 0.15, 1.08, 1.26, 0.03);
    endLettering(m, f, -1, 0.65, 0.95, 1.44, 0.08, 0.01, "red");
    // the plate on the red, low
    endSlab(m, "plate", f, -1, -0.05, 0.45, 0.4, 0.51, 0.012);
  });
  // the roof: the air conditioning's louvred unit behind the face, the fairings over the batteries
  // and the traction gear (two leaning red stripes on the front body's, one on the middle body's)
  const [x0a, x1a] = [c.x(2.0), c.x(0.85)];
  roofBox(c, "roof gear", x0a, x1a, -0.9, 0.9, H + 0.2, "gear", H - 0.08);
  c.d.fit("roof gear", (x0a + x1a) / 2, () => {
    for (let x = x0a + 0.12; x < x1a - 0.1; x += 0.16) block(c.m(), "slat", x, x + 0.06, H + 0.2, H + 0.215, -0.8, 0.8);
  });
  const half = 1.14;
  const fairings: Array<[number, number]> = [[2.05, T24_JOINTS[0] - 0.55], [T24_JOINTS[0] + 0.55, T24_JOINTS[1] - 0.55], [T24_JOINTS[1] + 0.55, T24_POLES - 0.75]];
  for (const [u0, u1] of fairings) roofBox(c, "roof fairings", c.x(u1), c.x(u0), -half, half, T24_FAIRING, "pod", H - 0.08);
  for (const [u, w] of [[3.3, 0.9], [8.6, 0.85], [13.7, 1.3]] as Array<[number, number]>) fairingStripe(c, u, w, half, H + 0.02, T24_FAIRING - 0.02);
  // behind the poles' base: the converter's low box under the lowered poles, the rack over the tail with the hooks
  const [xg0, xg1] = [c.x(23.0), c.x(19.75)];
  roofBox(c, "roof gear", xg0, xg1, -0.85, 0.85, H + 0.2, "gear", H - 0.08);
  const [xr0, xr1] = [c.x(24.5), c.x(21.4)];
  const yr = H + 0.36;
  c.d.fit("pole rack", (xr0 + xr1) / 2, () => {
    const m = c.m();
    for (const z of [-0.9, 0.9]) {
      m.rod("frame", [xr0, yr, z], [xr1, yr, z], 0.02, 6);
      for (const x of [xr0 + 0.1, (xr0 + xr1) / 2, xr1 - 0.1]) m.rod("frame", [x, H - 0.05, z * 0.95], [x, yr, z], 0.018, 6);
    }
    for (const x of [xr0 + 0.1, xr1 - 0.1]) m.rod("frame", [x, yr, -0.9], [x, yr, 0.9], 0.018, 6);
    // the hooks the lowered poles rest in, either side of each pole
    for (const z of [-0.3, 0.3]) for (const dz of [-0.06, 0.06]) block(m, "frame", xr0 + 0.25, xr0 + 0.33, yr - 0.02, yr + 0.15, z + dz - 0.008, z + dz + 0.008);
  });
  // the poles' retrievers on the base's front, two drums
  const xd = c.x(T24_POLES - 0.85);
  c.d.roofItem(xd - 0.15, xd + 0.15, -0.44, 0.44, H - 0.06, H + 0.26, "frame");
  c.d.fit("retrievers", xd, () => {
    const m = c.m();
    for (const sd of [-1, 1]) {
      block(m, "frame", xd - 0.15, xd + 0.15, H - 0.06, H + 0.1, ...(sd > 0 ? [0.16, 0.44] as [number, number] : [-0.44, -0.16] as [number, number]));
      m.rod("frame", [xd, H + 0.16, sd * 0.19], [xd, H + 0.16, sd * 0.41], 0.09, 10);
    }
  });
  // "Prazska integrovana doprava" on the fairings' sides, read from afar
  for (const [u, l] of [[6.2, 0.4], [18.08, 0.18]] as Array<[number, number]>) {
    const xn = c.x(u);
    c.d.fit("names", xn, () => {
      for (const sd of [-1, 1]) block(c.m(), "red", xn - l, xn + l, H + 0.13, H + 0.17, sd > 0 ? half - 0.004 : -half - 0.012, sd > 0 ? half + 0.012 : -half + 0.004);
    });
  }
  // the distant model keeps the red blocks round the arches (the sides' dominant paint is the grey)
  for (const [u0, u1] of T24_BLOCKS) for (const sd of [-1, 1]) c.d.sidePaint(sd, "red", [c.x(u1), c.x(u0)], [0.25, T24_SILL]);
  // the fleet number behind the front door, low on the glazing band's foot
  const xf = c.x(2.0);
  c.d.fit("names", xf, () => {
    for (const sd of [-1, 1]) sideSlab(c.m(), "body", c.frame, sd, xf - 0.12, xf + 0.12, T24_SILL + 0.06, T24_SILL + 0.14, 0.024);
  });
}

export function solarisTrollino24(p?: ParamValues): MeshBuilder { return worldBus(trollino24Spec(p)); }
export function solarisTrollino24Lod(p?: ParamValues): MeshBuilder { return worldBusLod(trollino24Spec(p)); }

export const SOLARIS_TROLLINO_24: WorldBus = {
  id: "veh-solaris-trollino-24", title: "Skoda-Solaris 24m", spec: trollino24Spec, build: solarisTrollino24, buildLod: solarisTrollino24Lod,
  // 38 t empty, two 160 kW Skoda motors, 70 km/h (cs.wikipedia)
  game: g(38.0, 320, 70),
  references: "solaris-trollino-24",
};
