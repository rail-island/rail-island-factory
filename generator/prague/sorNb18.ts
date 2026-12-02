// SOR NB 18 City (docs/models/prague-fleet.md): the articulated 18.75 m low-floor
// city bus SOR Libchavy built 2008-2022 from the NB 12, Prague's (DPP) standard
// articulated bus - 500 bought 2009-2020. A refined world bus (worldBusKit.ts,
// `detail: true`) at the published size: 18.75 m long, 2.55 m wide, 2.9 m high,
// wheelbases 6.18 + 6.57 m, front overhang 2.47 m, rear 3.53 m; two bodies on a
// joint, the rear axle driven (a pusher, the engine tower in the left rear corner);
// five double doors on the right (three in the front body, two in the rear), as on
// the photographed Prague cars (assets/sor-nb18/). The id is stored in the game's
// saved maps: never rename it.
//
// DPP livery: white, a red skirt to 0.77 m, a white strip, the windows in a black band
// from 1.0 m up to 2.55 m; on the nose the black reaches from the windscreen down
// to the head lamps in a trapezoid between two white corners, the lamps at the top of
// the red bumper; the tail white with a black glazing band (the engine tower's
// louvred panel on its left, the rear window on its right), a louvre band and a red
// bumper.

import type { MeshBuilder } from "../meshBuilder.ts";
import { endLamp, endLettering, endSlab, sideSlab } from "../busKit.ts";
import { roofBox, type CityCtx } from "../cityBuses.ts";
import { block } from "../vehicleParts.ts";
import { worldBus, worldBusLod, type WorldBusSpec } from "../worldBusKit.ts";
import { g, lowFloor, type WorldBus } from "../worldBuses.ts";

/** The published size and axles (cs.wikipedia "SOR NB 18", infobox). */
const LENGTH = 18.75;
const HEIGHT = 2.9;
const AXLES = [{ at: 2.47 }, { at: 8.65 }, { at: 15.22, drive: true }] as const;
/** The two bodies: the front one ends 1.35 m behind the middle axle, the bellows 1.2 m long (the side photos). */
const BODIES: Array<[number, number]> = [[0, 10.0], [11.2, LENGTH]];
/** The five double doors on the right, measured on the side photos (6772, 6630) against the axles. */
const DOORS: Array<[number, number]> = [[0.2, 1.45], [3.3, 4.6], [6.15, 7.45], [12.0, 13.3], [16.3, 17.55]];

/** DPP Prague: white, red skirt, black window band. */
const DPP = { body: "#f4f4f1", skirt: "#d2232a", band: "#141619", pod: "#eeeeec", bumper: "#d2232a" };

/** Heights of the livery (m above the road, the front photo at 335 px/m). */
const RED_TOP = 0.77;
/** The window band, over the white strip (0.77-1.0) round the sides and the nose's corners. */
const BLACK_FOOT = 1.0;
const BLACK_TOP = 2.55;
/** The destination display across the windscreen's top (photo 6802: 0.25 m, amber on black). */
const SIGN: [number, number] = [2.42, 2.67];

export function nb18Spec(): WorldBusSpec {
  const s = lowFloor({
    length: LENGTH, height: HEIGHT,
    axles: AXLES.map((a) => ({ ...a })),
    doors: DOORS,
    bodies: BODIES,
    livery: DPP,
    rake: 0.1,
    paint: [
      [-1, LENGTH + 1, 0.27, RED_TOP, "skirt"],
      // the window band down the sides (not round the tail, whose glazing is its own)
      [-1, LENGTH - 0.12, BLACK_FOOT, BLACK_TOP, "band"],
      // the nose: black from the white corners to the roof's edge
      [-1, 0.25, BLACK_TOP - 0.02, HEIGHT - 0.16, "band"],
    ],
    // the front air conditioner (a compact unit over the cab), the saloon units over each body
    roof: [[0.6, 2.2, 0.44, 3.14, "pod"], [6.1, 8.7, 0.8, 3.06, "pod"], [13.4, 15.4, 0.8, 3.06, "pod"], [18.05, 18.55, 0.34, 2.98, "pod"]],
  });
  const eave = s.eave;
  return {
    ...s,
    // the face's plan: rounded corners 0.55 m back along the side and 0.35 m across (photo 6802)
    front: { ...s.front, chamfer: [0.55, 0.35] },
    // the floor 0.36 m inside, the body's underside 0.27 m
    pane: { glass: [1.05, BLACK_TOP - 0.06], inset: 0.02, glassMat: "glassDark" },
    // the front body's glazing from behind the cab to the joint, the rear's to the engine tower's bay
    windows: [[0.5, BODIES[0]![1] - 0.2], [BODIES[1]![0] + 0.2, 17.85]],
    pitch: 1.45,
    screen: { y0: 1.27, y1: eave - 0.08, half: 1.275 - 0.12, sign: SIGN },
    lamps: { kind: "corner", y0: 0.59, y1: 0.76, w: 0.46 },
    grille: [0.8, 0.92, 0.46],
    back: { window: [1.83, 2.6, 1.275 - 0.08], lamps: 0.77 },
    detail: true,
    finish: {
      badge: { y: 1.13, r: 0.065 },
      bumper: [0.3, 0.54],
      bumperMat: "bumper",
      fog: true,
      name: { y: 1.42, half: 0.3 },
      rearPlateOnLid: 1.15,
    },
    extras: nb18Extras,
  };
}

/** The NB 18's own fittings: the nose's black mask, the fleet number, the engine tower, hatches. */
function nb18Extras(c: CityCtx, s: WorldBusSpec): void {
  const hw = c.hw;
  // the nose: the black mask between the white corners, down to the head lamps' level
  c.d.fit("nose mask", c.nose, () => {
    const m = c.m();
    // its sides lean in towards the foot, the white corners 0.6 m wide at the top, 0.68 m at the foot
    endSlab(m, "frame", c.frame, 1, -hw + 0.6, hw - 0.6, 0.86, BLACK_FOOT + 0.02, 0.005);
    endSlab(m, "frame", c.frame, 1, -hw + 0.68, hw - 0.68, 0.68, 0.87, 0.005);
    // the windscreen's lower part shows the lit saloon behind it (lighter than the display band)
    const half = 1.275 - 0.12;
    endSlab(m, "glassLight", c.frame, 1, -half + 0.03, half - 0.03, 1.3, SIGN[0] - 0.05, 0.024);
    // the destination display's text: the route number left, the destination, the metro symbol
    endLettering(m, c.frame, 1, -half + 0.18, -half + 0.5, SIGN[0] + 0.065, 0.12, 0.036, "signText");
    endLettering(m, c.frame, 1, -0.35, 0.45, SIGN[0] + 0.065, 0.12, 0.036, "signText");
    endSlab(m, "signText", c.frame, 1, half - 0.42, half - 0.32, SIGN[0] + 0.06, SIGN[1] - 0.06, 0.036);
    // the fleet number in white on the black, left of the badge (the bus's left)
    endLettering(m, c.frame, 1, -0.88, -0.55, 1.03, 0.07, 0.012, "chrome");
  });
  // the tail: the engine tower's louvred panel in the glazing band's left part
  c.d.fit("engine tower", c.tail, () => {
    const m = c.m();
    const [z0, z1] = [-hw + 0.24, -hw + 0.98];
    endSlab(m, "frame", c.frame, -1, z0, z1, 1.85, 2.58, 0.026);
    for (let i = 0; i < 9; i++) {
      const y = 1.98 + i * 0.05;
      endSlab(m, "rubber", c.frame, -1, z0 + 0.22, z1 - 0.3, y, y + 0.025, 0.034);
    }
    // the louvre band under the glazing, across between the lamp columns: five slats in a surround
    endSlab(m, "frame", c.frame, -1, -hw + 0.3, hw - 0.3, 1.55, 1.79, 0.008);
    for (let i = 0; i < 5; i++) {
      const y = 1.575 + i * 0.042;
      endSlab(m, "rubber", c.frame, -1, -hw + 0.34, hw - 0.34, y, y + 0.022, 0.014);
    }
    // the red marker lamps at the roof's corners
    for (const sd of [-1, 1]) endLamp(m, "lampRed", c.frame, -1, sd * (hw - 0.2), 2.69, 0.045, 0.02, "frame", 10);
  });
  // the engine tower's air intake: a tall louvre in the last bay on the left
  c.d.fit("engine intake", c.x(18.2), () => {
    const m = c.m();
    const [x0, x1] = [c.x(18.5), c.x(17.95)];
    sideSlab(m, "frame", c.frame, -1, x0, x1, 1.15, BLACK_TOP - 0.1, 0.01);
    for (let y = 1.2; y < BLACK_TOP - 0.18; y += 0.07) sideSlab(m, "grille", c.frame, -1, x0 + 0.04, x1 - 0.04, y, y + 0.035, 0.02);
    // the low cooling louvre ahead of it, behind the rear arch
    const [l0, l1] = [c.x(16.35), c.x(16.05)];
    sideSlab(m, "frame", c.frame, -1, l0, l1, 0.34, 0.66, 0.01);
    for (let y = 0.37; y < 0.63; y += 0.05) sideSlab(m, "grille", c.frame, -1, l0 + 0.03, l1 - 0.03, y, y + 0.025, 0.02);
  });
  // roof hatches, one in each body
  for (const u of [4.4, 16.6]) {
    const [x0, x1] = [c.x(u + 0.36), c.x(u - 0.36)];
    roofBox(c, "roof hatches", x0, x1, -0.42, 0.42, s.height + 0.035, "frame", s.height - 0.06);
    c.d.fit("roof hatches", (x0 + x1) / 2, () => block(c.m(), "pod", x0 + 0.04, x1 - 0.04, s.height + 0.03, s.height + 0.065, -0.38, 0.38));
  }
}

export function sorNb18(): MeshBuilder { return worldBus(nb18Spec()); }
export function sorNb18Lod(): MeshBuilder { return worldBusLod(nb18Spec()); }

/** The design: 14.5-17.9 t empty (16 t taken), 243 kW (Iveco Cursor F2B), 80 km/h. */
export const SOR_NB18: WorldBus = {
  id: "veh-sor-nb18", title: "SOR NB 18", spec: nb18Spec, build: sorNb18, buildLod: sorNb18Lod,
  game: g(16.0, 243, 80), references: "sor-nb18",
};
