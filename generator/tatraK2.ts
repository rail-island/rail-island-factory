// The Tatra K2's own shape (docs/models/recognisable-trams.md): the T3's front and tail on a
// two-section car, as Brno's 1123 and 1100. Both ends are bus faces (busFace.ts) with one wide pane
// and a corner pane each side round the corners; the liveries share every boundary.
//
// Measured on the photographs in assets/tatra-k2/: u is metres from the nose, y above the rail.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import { disc, doorSills, letter, patch, rail, rounded, toU, wipers } from "./facePatch.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import { bogies, classic, diamond, jacobs } from "./worldTramShapes.ts";
import type { EndShape, TramCtx, TramWindow, WorldTramSpec } from "./worldTramKit.ts";

const [FLOOR, SKIRT, BELT, SILL, EAVE, CROWN] = [0.3, 0.8, 1.47, 1.57, 2.72, 3.15];
const [HW, SECTION_LENGTH, GAP] = [1.25, 9.95, 0.5];
const LENGTH = 2 * SECTION_LENGTH + GAP;
const JOIN = 0.95;

const SECTION: Pt[] = [[HW, FLOOR], [HW, 2.7], [1.225, 2.86], [1.14, 2.98], [0.97, 3.07], [0.62, 3.13], [0.25, CROWN]];

const layer = (mat: string, y: readonly [number, number]): NoseLayer => ({ mat, name: `${mat} side`, where: { side: true, y }, inside: (q) => q.side && q.y >= y[0] && q.y < y[1] });

/** Front and tail alike: the glass round the corners between its two posts, the bumper, the opening under it. */
function endGlazing(m: MeshBuilder, n: CabNose): void {
  const [ends, y] = [[-1.93, 1.93], [1.68, 2.6]] as const;
  m.scope("screen", () => {
    patch(m, n, "rubber", rounded(ends, y, 0.42, 0.25, 3, [0.035, 0.03]), 0.004);
    patch(m, n, "glass", rounded(ends, y, 0.42, 0.25, 3), 0.008);
    // the posts, their feet further out than their heads
    for (const s of [1, -1]) patch(m, n, "frame", toU(n, ([[0.79, 1.68], [0.83, 1.68], [0.75, 2.6], [0.71, 2.6]] as Pt[]).map(([lat, yy]): Pt => [s * lat, yy])), 0.013);
  });
  m.scope("gutter", () => patch(m, n, "frame", [[-2.05, 2.665], [2.05, 2.665], [2.05, 2.695], [-2.05, 2.695]], 0.025));
  m.scope("bumper", () => rail(m, n, "bumper", [[0.7, -0.06], [0.7, 0.07], [0.84, 0.07], [0.84, -0.06]], 2.5));
  m.scope("opening", () => patch(m, n, "underframe", toU(n, [[-0.86, FLOOR], [0.86, FLOOR], [0.76, 0.71], [-0.76, 0.71]]), 0.004));
}

/** A mirror on a bent arm from the front's top corner: `s` the side (+1 the right), its head `w` by `h` at height y. */
function mirror(m: MeshBuilder, n: CabNose, s: 1 | -1, y: number, w: number, h: number): void {
  const x0 = n.s.xTip;
  const at = (d: number, yy: number, z: number): Vec3 => [x0 - d, yy, s * z];
  m.rod("frame", at(0.72, 2.62, HW - 0.04), at(0.45, 2.62, HW + 0.12), 0.014, 5);
  m.rod("frame", at(0.45, 2.62, HW + 0.12), at(0.42, y, HW + 0.14), 0.014, 5);
  const [za, zb] = s > 0 ? [HW + 0.14 - w / 2, HW + 0.14 + w / 2] : [-HW - 0.14 - w / 2, -HW - 0.14 + w / 2];
  block(m, "seam", x0 - 0.46, x0 - 0.38, y - h / 2, y + h / 2, za, zb);
}

const shape: Pick<SeriesCabFace, "dJoin" | "dSide" | "profile" | "corner" | "cornerDepth" | "planInset" | "bulge" | "cols" | "tolerance" | "rows" | "roofFrom" | "panes" | "layers"> = {
  dJoin: JOIN, dSide: 0.86,
  profile: [[FLOOR, 0.16], [0.7, 0.03], [0.84, 0], [BELT, 0.02], [1.68, 0.05], [2.6, 0.22], [EAVE, 0.24], [2.92, 0.29], [3.02, 0.38], [3.09, 0.52], [3.13, 0.72], [CROWN, 0.94]],
  corner: [[FLOOR, 0.72], [2.8, 0.72], [CROWN, 0.4]], planInset: [[FLOOR, 0.07], [2.9, 0.06], [CROWN, 0]], cornerDepth: [[FLOOR, 0.54], [2.6, 0.54], [2.95, 0.38], [3.08, 0.2], [CROWN, 0.01]], bulge: 0.12,
  cols: [3, 5, 1, 1], tolerance: 0.03, rows: [0.84, BELT, 1.68, 2.14, 2.6, 2.92, 3.03, 3.09],
  roofFrom: EAVE, panes: [],
  // the side's paint reaches a little higher than the front's
  layers: [layer("belt", [BELT, SILL]), layer("upper", [SILL, EAVE])],
};
const bands: BusFace["bands"] = [[FLOOR, SKIRT, "skirt"], [SKIRT, BELT, "body"], [BELT, 1.64, "stripe"], [1.64, EAVE, "upper"]];

const front: BusFace = {
  bands, roof: "hood",
  face: {
    ...shape,
    fittings: (m, n) => {
      endGlazing(m, n);
      wipers(m, n, [[[-0.42, 1.7], [-0.6, 2.2]], [[0.3, 1.7], [0.02, 2.22]]]);
      m.scope("head lamps", () => {
        for (const s of [1, -1]) {
          n.plate("body", s * 0.68, 1.06, disc(0.135, 14), 0.075, 0.12);
          n.plate("black", s * 0.68, 1.06, disc(0.112, 14), 0.095, 0.03);
          n.plate("lampHead", s * 0.68, 1.06, disc(0.092, 14), 0.101, 0.01);
        }
      });
      m.scope("indicators", () => { for (const s of [1, -1]) patch(m, n, "lampAmber", ([[2.25, 1.18], [2.75, 1.18], [2.75, 1.33], [2.25, 1.33]] as Pt[]).map(([u, y]): Pt => [s * u, y]), 0.01); });
      m.scope("fleet number", () => letter(m, n, "gold", "1123", 0, 1.04, 0.13));
      // the line number's box on the hood, upright where the hood leans back
      m.scope("line number", () => {
        const x = n.at(0, 2.75).p[0] + 0.02;
        block(m, "signBox", x - 0.34, x, 2.75, 3.06, -0.29, 0.29);
        m.facets("black", [[x + 0.006, 2.8, 0.02], [x + 0.006, 2.8, -0.06], [x + 0.006, 3.01, -0.06], [x + 0.006, 2.8, 0.02], [x + 0.006, 3.01, -0.06], [x + 0.006, 3.01, 0.02], [x + 0.006, 2.92, 0.08], [x + 0.006, 3.01, 0.02], [x + 0.006, 2.96, 0.02]], [1, 0, 0]);
      });
      m.scope("mirrors", () => { mirror(m, n, 1, 2.3, 0.15, 0.2); mirror(m, n, -1, 2.0, 0.16, 0.3); });
    },
  },
};

const rear: BusFace = {
  bands, roof: "hood",
  face: {
    ...shape,
    fittings: (m, n) => {
      endGlazing(m, n);
      // an indicator over a tail lamp on each corner, a reflector on each skirt
      m.scope("tail lamps", () => {
        for (const s of [1, -1]) {
          const box = (mat: string, y0: number, y1: number, g: number, h: number) => patch(m, n, mat, ([[1.56 - g, y0 - g / 2], [1.72 + g, y0 - g / 2], [1.72 + g, y1 + g / 2], [1.56 - g, y1 + g / 2]] as Pt[]).map(([u, y]): Pt => [s * u, y]), h);
          box("underframe", 0.94, 1.26, 0.03, 0.006);
          box("lampRed", 0.95, 1.09, 0, 0.02);
          box("lampAmber", 1.11, 1.25, 0, 0.02);
          n.lamp(s * 0.98, 0.58, 0.05, "lampRed", "frameSilver", 8);
        }
      });
      // the low row over the bumper: a lamp each side of the white one
      m.scope("lamp row", () => { for (const [lat, mat] of [[-0.44, "lampRed"], [0, "lampHead"], [0.44, "lampRed"]] as const) patch(m, n, mat, toU(n, [[lat - 0.1, 0.875], [lat + 0.1, 0.875], [lat + 0.1, 0.95], [lat - 0.1, 0.95]]), 0.03); });
      m.scope("fleet number", () => letter(m, n, "gold", "1123", 0, 1.1, 0.12));
    },
  },
};

/** The front section's doors and windows; the rear section is its mirror image. Six bays a side, a door in the first and the fifth on the right. */
const DOORS = [[1.0, 2.22], [6.5, 7.9]] as const;
const BAYS = [[1.12, 2.3], [2.42, 3.68], [3.78, 5.04], [5.14, 6.4], [6.52, 7.88], [8.02, 9.45]] as const;
const back = ([a, b]: readonly [number, number]): readonly [number, number] => [LENGTH - b, LENGTH - a];

function windows(side: 1 | -1): readonly TramWindow[] {
  const own = side > 0 ? BAYS.filter((_, i) => i !== 0 && i !== 4) : BAYS;
  return [...own, ...own.map(back)].map((u) => ({ u, y: [1.61, 2.6], round: 0.1, thin: true, frame: "rubber", fw: 0.025, sash: 2.2 }));
}

/** The door sills, and the louvres in the blind side under the fifth bay. */
function extras(k: TramCtx): void {
  const { m, X } = k;
  doorSills(k);
  m.scope("louvres", () => { for (let i = 0; i < 5; i++) block(m, "underframe", X(7.6), X(6.8), 0.98 + i * 0.085, 1.02 + i * 0.085, -HW - 0.008, -HW + 0.01); });
}

const END: EndShape = {
  plan: [[0, 0.68], [0.15, 0.86], [0.4, 0.96], [0.8, 1]],
  top: [[0, 0.55], [0.25, 0.84], [0.45, 0.93], [0.95, 1]],
};

export type K2Livery = "classic" | "modern";

/** Brno's red and cream, and its later red, white and grey. `belt` the strip under the side windows, `stripe` under the screen, `hood` the roof's painted ends. */
const LIVERIES: Record<K2Livery, Record<string, string>> = {
  classic: { skirt: "#ece2c0", body: "#c9281f", belt: "#c9281f", stripe: "#ece2c0", upper: "#ece2c0", hood: "#ece2c0", roof: "#80868a", door: "#ece2c0", bumper: "#6e3a22", gold: "#c9a23a", signBox: "#e9ebec", pantograph: "#b4452f" },
  modern: { skirt: "#eceeee", body: "#cf2a22", belt: "#eceeee", stripe: "#eceeee", upper: "#55595c", hood: "#a3a9ac", roof: "#a3a9ac", door: "#85898c", bumper: "#232527", gold: "#f1f1ee", signBox: "#f1f2f2", pantograph: "#c79a2a" },
};

export function k2Spec(livery: K2Livery): WorldTramSpec {
  return classic({
    sections: [SECTION_LENGTH, SECTION_LENGTH], gap: GAP, width: 2 * HW, height: CROWN,
    doors: [...DOORS, back(DOORS[1]), back(DOORS[0])],
    trucks: [...bogies(1.9, 3.7, 16.7), ...jacobs(1.9, 10.2)],
    collector: diamond(4.3),
    colors: LIVERIES[livery],
    paint: [[SKIRT, "skirt"], [BELT, "body"], [SILL, "belt"], [EAVE, "upper"]],
    // the resistors' box ahead of the pantograph, the low covers behind it
    roofBoxes: [[2.35, 2.75, 0.28, 0.3, "roofBox"], [7.7, 9.3, 0.5, 0.09, "roofBox"], [12.2, 13.8, 0.5, 0.09, "roofBox"], [17.2, 18.6, 0.5, 0.09, "roofBox"]],
    over: {
      floor: FLOOR, eave: EAVE, section: SECTION, sideWindows: windows,
      doorSill: 0.36, doorTop: 2.64, doorPaint: "door",
      doorLights: { y: [[0.6, 1.36], [1.46, 2.52]], inset: 0.055, round: 0.07, thin: true },
      faces: { front, rear }, extra: extras,
      frontShape: END, screen: [1.66, 2.6], sign: 0,
    },
  });
}
