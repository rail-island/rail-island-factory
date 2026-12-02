// The Skoda 52T ForCity Plus (docs/models/prague-fleet.md): Prague's newest tram,
// ordered by DPP in 2023 (up to 200), in passenger service since November 2025. A
// single-ended, 100 % low-floor car of five sections on four bogies - pivoting
// bogies under the two end sections, part-pivoting ones under the second and fourth -
// with five double doors on the right (two in each end section, one in the middle
// one), 31.99 m long and 2.5 m wide (Skoda, DPP). Modelled on the photographs in
// assets/skoda-52t/: the flat new front with its black mask and wrapped windscreen,
// the grey bumper with the red panel and the fleet number, and DPP's new livery -
// silver grey with the black window band, the red blocks by the doors and the red
// roof covers over the first, middle and last sections. The id is stored in the
// game's saved maps: never rename it.

import type { MeshBuilder } from "../meshBuilder.ts";
import { worldTram, worldTramLod, tramLodBudget, type EndShape, type WorldTramSpec } from "../worldTramKit.ts";
import { arm, bogies, g, lay, lowFloor, secDoors, type WorldTram } from "../worldTramShapes.ts";

/** The sections, front first (31.99 m over the bodies with four 0.4 m joints), and where each starts. */
const SECTIONS = [9.5, 3.55, 4.29, 3.55, 9.5] as const;
const L = lay(SECTIONS, 0.4);
const LENGTH = L.L;

/** The photographed car (assets/skoda-52t/SOURCES.md): the first in service, on line 12. */
const FLEET_NUMBER = "9503";

/**
 * The 52T's front: a flat face whose corners round back in a quarter metre, the
 * windscreen leaning back about 0.35 m to the display under a black cap that
 * rounds over the cab roof; the grey bumper upright below the black lamp mask.
 */
const SKODA_52T_NOSE: EndShape = {
  plan: [[0, 0.86], [0.1, 0.93], [0.25, 0.98], [0.45, 1]],
  // the windscreen's sides lean in: the face 2.2 m wide at the bumper, 1.95 m at the display's head
  upper: [[0, 0.62], [0.2, 0.72], [0.4, 0.81], [0.6, 0.89], [0.85, 0.96], [1.1, 1]],
  top: [[0, 0.02], [0.1, 0.25], [0.2, 0.47], [0.3, 0.68], [0.38, 0.79], [0.48, 0.88], [0.6, 0.945], [0.75, 0.985], [0.9, 1]],
  apron: [[0, 0.3], [0.08, -1]],
};

/** The red blocks and roof covers (metres from the nose): the first section's rear, the middle section, the last section's front. */
const RED_LOWER: ReadonlyArray<readonly [number, number]> = [[5.6, L.at(0, SECTIONS[0])], [L.at(2, 0), L.at(2, SECTIONS[2])], [L.at(4, 0), LENGTH - 5.6]];

export function skoda52tSpec(): WorldTramSpec {
  const sill = 1.26;
  const band = 3.12;
  return lowFloor({
    sections: SECTIONS, width: 2.5, height: 3.6, front: "flat", doubleEnded: false,
    // two double doors in each end section (a red panel between them), one in the middle section near its front
    doors: [[5.65, 6.95], [8.0, 9.3], ...secDoors(L, 1.3, [2, 0.75]), [LENGTH - 9.3, LENGTH - 8.0], [LENGTH - 6.95, LENGTH - 5.65]],
    // the pivoting bogies under the cabs' rear, the part-pivoting ones mid section 2 and 4 (640 mm wheels)
    trucks: bogies(1.8, 4.2, L.mid(1), L.mid(3), LENGTH - 4.2),
    wheelRadius: 0.32,
    collector: arm(3.7),
    // silver grey, the black window band, DPP red (the photographed 9503)
    colors: { body: "#d6d8da", band: "#17191b", top: "#d6d8da", roof: "#c9cbcd", mask: "#141517", red: "#d42a2c", rubber: "#1b1c1e", frame: "#1e2022" },
    paint: [[sill, "body"], [band, "band"], [3.6, "top"]],
    pitch: 1.75,
    over: {
      eave: 3.32, windows: [1.3, 2.88], doorSill: 0.3, doorTop: 2.58, doorPaint: "band",
      // the skirts hang down over the bogies (the wheels show only under them)
      skirted: true,
      frontShape: SKODA_52T_NOSE, screen: [1.42, band], sign: 0.32,
      // the grey bumper, the black lamp mask, the windscreen, the black cap over it
      // (the sides keep the body's grey under the sill; the face's lamp mask and cap are panels laid on it)
      cabPaint: [[sill, "body"], [band, "mask"], [3.6, "top"]], cabRoof: "mask",
      nose: {
        heads: [[1.2, 1.0, 0.06], [1.2, 0.85, 0.045]], tails: [[1.2, 1.12, 0.03]], housing: "mask",
        wipers: [0.05], wiperLength: 1.25, wiperAngle: 36, mirrors: "arm", mirrorY: 2.75,
        route: "12", number: [FLEET_NUMBER, -0.17, 0.84, 0.13, "lettering"], badges: [[1.25, 0.21, 0.05, "lettering"]],
        paintPanels: [
          { u: [-0.23, 0.47], y: [0.32, 0.95], mat: "red" },
          { u: [-1.2, 1.2], y: [0.96, sill], mat: "mask" },
          { u: [-1.0, 1.0], y: [band, 3.32], mat: "mask" },
        ],
        noseLabels: [["pid", -0.63, 0.84, 0.15, "red"]],
      },
      // the fleet number high in the band behind the cab, PID's mark on the bogie modules' grey
      sideLabels: [[FLEET_NUMBER, 2.4, 2.93, 0.13, "lettering"], ["pid", L.at(1, 1.0), 0.95, 0.2, "red"], ["pid", L.at(3, 1.0), 0.95, 0.2, "red"]],
      sideFields: [
        ...RED_LOWER.map(([u0, u1]) => ({ u: [u0, u1] as const, y: [0, sill] as const, mat: "red" })),
        // the grey pillar framing the wrapped windscreen from the side, at both ends
        { u: [0.45, 0.63], y: [sill, band], mat: "body", taper: true },
        { u: [LENGTH - 0.63, LENGTH - 0.45], y: [sill, band], mat: "body", taper: true },
        // the roof covers: the first section's leans forward at the top, the last one's back
        { u: [5.55, L.at(0, SECTIONS[0])], uTop: [4.95, L.at(0, SECTIONS[0])], y: [band, 3.6], mat: "red" },
        { u: [L.at(2, 0), L.at(2, SECTIONS[2])], y: [band, 3.6], mat: "red" },
        { u: [L.at(4, 0), LENGTH - 5.55], uTop: [L.at(4, 0), LENGTH - 4.95], y: [band, 3.6], mat: "red" },
      ],
    },
  });
}

export function skoda52t(): MeshBuilder { return worldTram(skoda52tSpec()); }
export function skoda52tLod(): MeshBuilder { const s = skoda52tSpec(); return worldTramLod(s, tramLodBudget(s)); }

/** 48 t, eight asynchronous motors (about 720 kW, approx.), 70 km/h (Skoda, DPP). */
export const SKODA_52T: WorldTram = {
  id: "veh-skoda-52t", title: "Skoda 52T ForCity Plus", spec: skoda52tSpec, build: skoda52t, buildLod: skoda52tLod,
  game: g(48.0, 720, 70), references: "skoda-52t",
};
