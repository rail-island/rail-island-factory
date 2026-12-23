// The running gear, underfloor and roof fittings of the OBB class 5047 (atObb5047.ts). The bogie from the
// Poechlarn side view (photo-2018-03-01-702-...jpg, 52 px/m): axles 2.75 and 4.70 m behind the headstock
// (1.95 m apart), 840 mm wheels, each axle box in a broad tapered housing on a foot plate, the air spring
// between them high under the arch, a low beam under it. The underfloor and the roof from the Krems and
// Schweinbarth photographs, seen through the solved cameras (d' from the rear end).

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import { extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { CROWN, drawPatches, quad, rounded, ringOf, W, X, type Patch } from "./atObb5047Body.ts";

/** d of the bogies' centres, half the wheelbase, the wheels' radius. */
export const BOGIE = { d: 3.725, half: 0.975, r: 0.42 } as const;

function bogie(m: MeshBuilder, xc: number): void {
  const N = 20, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-BOGIE.half, BOGIE.half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(14, r * 0.8, 0, x, ay), side(s, 0.8, 0.82));
    }
  });
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) m.scope("axle box", () => {
      const x = xc + k * BOGIE.half;
      // the tapered housing of the box and its springs, on its foot plate
      extrude(m, "bogie", "z", [[x - 0.38, 0.33], [x + 0.38, 0.33], [x + 0.28, 0.76], [x + 0.18, 0.83], [x - 0.18, 0.83], [x - 0.28, 0.76]], side(s, 0.88, 1.1));
      extrude(m, "axleBox", "z", [[x - 0.2, 0.35], [x + 0.2, 0.35], [x + 0.15, 0.74], [x - 0.15, 0.74]], side(s, 1.1, 1.15));
      extrude(m, "spring", "z", ngon(10, 0.1, 0, x, 0.5), side(s, 1.15, 1.2));
      for (const j of [-1, 1]) block(m, "axleBox", x + j * 0.28 - 0.045, x + j * 0.28 + 0.045, 0.33, 0.56, ...side(s, 1.1, 1.14));
      block(m, "bogie", x - 0.44, x + 0.44, 0.27, 0.33, ...side(s, 0.86, 1.18));
    });
    m.scope("frame", () => {
      // the side beam dips between the axles under the spring
      const beam: Array<[number, number]> = [[xc - 0.75, 0.5], [xc + 0.75, 0.5], [xc + 0.68, 0.62], [xc - 0.68, 0.62]];
      extrude(m, "bogie", "z", beam, side(s, 0.9, 1.06));
      block(m, "axleBox", xc - 0.36, xc + 0.36, 0.3, 0.44, ...side(s, 0.94, 1.12));
      block(m, "bogie", xc - 0.42, xc - 0.05, 0.43, 0.52, ...side(s, 1.04, 1.125));
      m.rod("damper", [xc + 0.1, 0.48, s * 1.12], [xc + 0.5, 0.86, s * 1.12], 0.035, 6);
    });
    m.scope("air spring", () => {
      const q = (k: number): Array<[number, number]> => ngon(14, k, 0, xc - 0.12, s * 0.98);
      m.cap("rubberSpring", q(0.24), 0.62, false);
      m.loft("rubberSpring", q(0.24), 0.62, q(0.35), 0.7);
      m.loft("rubberSpring", q(0.35), 0.7, q(0.27), 0.82);
      m.prism("bogie", q(0.2), 0.82, 0.96);
    });
  }
  m.scope("cross beam", () => block(m, "bogie", xc - 0.3, xc + 0.3, 0.42, 0.66, -0.9, 0.9));
}

export function drawBogies(m: MeshBuilder): void {
  m.scope("running gear", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, X(e, BOGIE.d))));
  });
}

/** Fittings let into the skirts and under them; `end` paints: the louvres' and valve boxes'. */
export function drawUnderfloor(m: MeshBuilder, panel: string, plate: string): void {
  // on the right side, d' from the rear end as the photographs show it: t runs from the viewer's left
  const lay = (s: number, off: number, ps: readonly Patch[]): void => drawPatches(m, ps, ([t, y]) => [X(s > 0 ? -1 : 1, t), y, s * (W + off)], [0, 0, s]);
  m.scope("skirt", () => {
    m.scope("radiator grille", () => {
      lay(1, 0.006, [quad("grilleFrame", 10.55, 12.92, 0.59, 1.03)]);
      const slats: Patch[] = [];
      for (let i = 0; i < 6; i++) slats.push(quad("louvre", 10.59, 12.88, 0.612 + i * 0.068, 0.655 + i * 0.068));
      lay(1, 0.01, slats);
    });
    m.scope("vent panel", () => {
      const o = rounded(7.95, 9.28, 1.2, 1.55, 0.07), i = rounded(7.985, 9.245, 1.235, 1.515, 0.05);
      lay(1, 0.006, [...ringOf("rubber", o, i), { mat: panel, pts: i }]);
    });
    m.scope("valve boxes", () => {
      lay(1, 0.006, [quad("recess", 5.6, 6.36, 0.68, 0.98), quad("recess", 9.6, 10.5, 0.82, 1.04), quad("recess", 9.07, 9.55, 0.66, 0.93)]);
      lay(1, 0.01, [quad("handlePlate", 5.64, 6.1, 0.72, 0.94), quad("marker", 6.42, 7.0, 1.05, 1.19), quad("marker", 10.24, 10.42, 0.88, 1.0), quad("handlePlate", 9.12, 9.5, 0.72, 0.88)]);
      lay(-1, 0.006, [quad("recess", 12.42, 12.7, 0.98, 1.13), quad("recess", 14.2, 14.8, 0.7, 0.9), quad("recess", 15.05, 15.5, 0.6, 0.78), quad("recess", 18.0, 18.62, 0.72, 0.88)]);
      lay(-1, 0.01, [quad(plate, 15.09, 15.46, 0.63, 0.75), quad(plate, 18.04, 18.4, 0.75, 0.85)]);
    });
    m.scope("seams", () => {
      // the hinged skirt sheets
      const seams: Patch[] = [];
      for (const t of [6.36, 7.75, 9.56, 10.52, 12.95, 14.6, 16.3, 18.0]) seams.push(quad("seam", t - 0.006, t + 0.006, 0.575, 0.93));
      lay(1, 0.004, seams.filter((q) => { const t = q.pts[0]![0]; return !(t > 10.4 && t < 13) && !(t > 9.5 && t < 9.6) && !(t > 6.3 && t < 6.4); }));
      lay(-1, 0.004, seams);
    });
  });
  m.scope("underfloor", () => {
    // the lying diesel engine with its gearbox, the cooler, tanks and batteries, half hidden by the skirts
    const b = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, X(1, d1), X(1, d0), y0, y1, z0, z1);
    b("under", 6.0, 8.6, 0.4, 0.565, -0.9, 0.95);
    b("underBox", 8.9, 11.2, 0.36, 0.565, -0.8, 0.95);
    b("under", 11.5, 13.6, 0.4, 0.565, -0.9, 0.95);
    b("underBox", 14.0, 16.4, 0.36, 0.565, -0.95, 0.9);
    b("under", 16.7, 18.3, 0.42, 0.565, -0.9, 0.9);
    for (const e of [1, -1]) for (const s of [1, -1]) {
      // the step under each door on its two hangers
      const [a, c] = [Math.min(X(e, 1.38), X(e, 2.32)), Math.max(X(e, 1.38), X(e, 2.32))];
      block(m, "under", a, c, 0.36, 0.4, ...side(s, 1.1, 1.34));
      for (const x of [a + 0.03, c - 0.03]) block(m, "under", x - 0.02, x + 0.02, 0.4, 0.56, ...side(s, 1.15, 1.2));
    }
    m.rod("steel", [X(1, 8.6), 0.44, 0.1], [X(1, 4.4), 0.46, 0.0], 0.05, 6);
  });
}

/** The roof's fittings: aerials and vents behind the rear top lamp, the engine's exhausts, a pair of vents, the same posts at the leading end. */
export function drawRoof(m: MeshBuilder): void {
  m.scope("roof fittings", () => {
    const post = (e: number, d: number, z: number, h: number, r: number, mat: string): void => {
      m.prism("vent", ngon(8, 0.07, 0, X(e, d), z), CROWN - 0.03, CROWN + 0.02);
      m.prism(mat, ngon(6, r, 0, X(e, d), z), CROWN + 0.02, CROWN + h);
    };
    const dome = (e: number, d: number, z: number, r: number, h: number): void => {
      const x = X(e, d);
      m.loft("vent", ngon(12, r, 0, x, z), CROWN - 0.07, ngon(12, r * 0.86, 0, x, z), CROWN + h * 0.6);
      m.loft("vent", ngon(12, r * 0.86, 0, x, z), CROWN + h * 0.6, ngon(12, r * 0.45, 0, x, z), CROWN + h);
    };
    const knob = (e: number, d: number, z: number): void => {
      const q = ngon(8, 0.055, 0, X(e, d), z);
      m.cap("vent", q, CROWN + 0.15, false);
      m.prism("vent", q, CROWN + 0.15, CROWN + 0.19);
    };
    // the rear end, as the Krems photograph looks down on it; z = u at that end
    post(-1, 0.63, -0.15, 0.15, 0.022, "steel");
    knob(-1, 0.63, -0.15);
    post(-1, 1.3, -0.08, 0.36, 0.035, "aerial");
    post(-1, 2.15, -0.1, 0.14, 0.035, "aerial");
    post(-1, 3.16, -0.12, 0.1, 0.04, "aerial");
    for (const [d, z] of [[3.85, -0.17], [4.2, -0.12], [8.65, -0.12], [9.05, -0.06]] as const) dome(-1, d, z, 0.19, 0.06);
    // the leading end: the short post and the aerial, two vents
    post(1, 0.63, 0.15, 0.15, 0.022, "steel");
    knob(1, 0.63, 0.15);
    post(1, 1.3, 0.08, 0.36, 0.035, "aerial");
    dome(1, 3.9, 0.15, 0.19, 0.06);
    dome(1, 8.8, 0.1, 0.19, 0.06);
    m.scope("exhausts", () => {
      for (const d of [4.5, 5.15]) {
        const x = X(-1, d), z = -0.78;
        m.loft("exhaustPipe", ngon(12, 0.17, 0, x, z), CROWN - 0.16, ngon(12, 0.13, 0, x, z), CROWN + 0.03);
        m.prism("exhaustPipe", ngon(10, 0.085, 0, x, z), CROWN + 0.03, CROWN + 0.1);
      }
      m.emit("smoke", [X(-1, 4.5), CROWN + 0.14, -0.78], 0.08);
      const x = X(-1, 5.75);
      m.loft("vent", ngon(4, 0.3, Math.PI / 4, x, -0.8), CROWN - 0.16, ngon(4, 0.26, Math.PI / 4, x, -0.8), CROWN + 0.03);
    });
  });
}

