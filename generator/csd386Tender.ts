// The tender 923.003 of the streamlined CSD 386.001 (csd386.ts), cased with it in 1938: the
// engine's skirt run on to the rear, open slots before the four axles, the coal covered by a
// cowl behind the cab, two covers sliding back over each other and a fixed roof that falls
// away to the rear.
//
// Measured on the side drawing and the photographs of the engine (assets/steam-386/SOURCES.md):
// axles 0.60, 2.53, 4.76 and 6.71 m behind the joint, body to 7.39, tapered to 8.10, heads
// at 8.59; ledge 2.65 - 2.82; cowl 4.56, covers 4.5 and 4.4, roof 4.32 falling to 4.05.
// No photograph shows the rear: its lamps, rails and draw gear are assumed.
// See docs/models/recognisable-steam.md.

import { at, back, farModel, FLANK, HALF, LEDGE, SHEET, strip } from "./csd386Shell.ts";
import { couplingAndHose, csdNumberPlate, csdPalette, grabRail, onEnd, roundBuffers } from "./csdSteamParts.ts";
import { hoop, sheet } from "./fr241pParts.ts";
import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

export const CSD386_TENDER_NUMBER = "923.003";
/** Joint to rear buffer heads. */
const TAIL = 8.59;
const AXLES = [0.6, 2.53, 4.76, 6.71];
const BODY = 7.39;
const REAR = 8.1;

/** The body's section from the foot to under the covers: (height, out). */
const SIDE: Pt[] = [...FLANK, [2.65, HALF], [2.82, 1.4], [3.5, 1.37], [3.68, 1.36]];
/** The heights where the paint changes. */
const ROWS: Array<[string, number, number]> = [["paint", 0.26, 2.19], ["lining", 2.19, LEDGE], ["paint", LEDGE, 3.68]];

/** A cover's right half over the coal, eave to crown. */
const arch = (foot: number, half: number, top: number): Pt[] => {
  const k = top - 3.8;
  return [[half, foot], [half, 3.8], [half * 0.92, 3.8 + k * 0.4], [half * 0.7, 3.8 + k * 0.74], [half * 0.4, 3.8 + k * 0.94], [0, top]];
};

function body(t: Steam): void {
  const m = t.m;
  m.scope("body", () => {
    for (const s of [-1, 1]) for (const [mt, a, b] of ROWS) strip(t, mt, s, SIDE, a, b, () => 0.02, () => BODY);
    m.scope("rear", () => {
      // the end drawn in from the sides, its foot swept up and its top falling away
      const xs = [BODY, 7.65, 7.9, REAR];
      const [half, foot, top]: [Pt[], Pt[], Pt[]] = [
        [[BODY, 1], [7.65, 0.965], [7.9, 0.89], [REAR, 0.78]],
        [[BODY, 0.26], [7.65, 0.36], [7.9, 0.54], [REAR, 0.8]],
        [[BODY, 3.68], [7.65, 3.62], [7.9, 3.55], [REAR, 3.46]],
      ];
      for (let i = 0; i + 1 < xs.length; i++) {
        const [xa, xb] = [xs[i]!, xs[i + 1]!];
        const P = (x: number, y: number, s: number): Vec3 => { const v = Math.min(at(top, x), Math.max(at(foot, x), y)); return [t.X(x), v, s * at(SIDE, v) * at(half, x)]; };
        for (const s of [-1, 1]) {
          for (const [mt, a, b] of ROWS) {
            const ys = [a, ...SIDE.map((p) => p[0]).filter((y) => y > a + 1e-6 && y < b - 1e-6), b];
            for (let j = 0; j + 1 < ys.length; j++) m.facets(mt, [P(xa, ys[j]!, s), P(xb, ys[j]!, s), P(xb, ys[j + 1]!, s), P(xa, ys[j]!, s), P(xb, ys[j + 1]!, s), P(xa, ys[j + 1]!, s)], [-0.3, 0.02, s]);
          }
          // the backs of the sheets and a floor over them
          for (const [y0, y1] of [[0.26, 0.42], [0.42, 0.62], [0.62, 0.86], [0.86, 1.21]] as const) {
            const I = (x: number, y: number): Vec3 => { const p = P(x, y, s); return [p[0] + SHEET, p[1], p[2] - s * SHEET]; };
            m.facets("inside", [I(xa, y0), I(xb, y0), I(xb, y1), I(xa, y0), I(xb, y1), I(xa, y1)], [0.3, 0, -s]);
            if (y0 === 0.26) m.facets("seam", [P(xa, y0, s), P(xb, y0, s), I(xb, y0), P(xa, y0, s), I(xb, y0), I(xa, y0)], [0.5, -1, 0]);
          }
          const flat = (x: number, k: number): Vec3 => { const p = P(x, 1.2, s); return [p[0], 1.2, k * p[2]]; };
          m.facets("inside", [flat(xa, 0), flat(xb, 0), flat(xb, 0.99), flat(xa, 0), flat(xb, 0.99), flat(xa, 0.99)], [0, -1, 0]);
          // the slope over the rear, from the roof's end
          const c = (x: number, k: number): Vec3 => [t.X(x), at(top, x) + (1 - k * k) * 0.37 * ((REAR + 0.35 - x) / (REAR + 0.35 - BODY)), s * k * at(SIDE, at(top, x)) * at(half, x)];
          for (const [p, q] of [[1, 0.7], [0.7, 0.4], [0.4, 0]] as const) m.facets("paint", [c(xa, p), c(xb, p), c(xb, q), c(xa, p), c(xb, q), c(xa, q)], [-0.3, 1, 0]);
        }
      }
      const k = at(half, REAR);
      const right = SIDE.filter(([y]) => y > 0.85 && y < 3.4).map(([y, z]): Pt => [z * k, y]);
      const lid = [1, 0.7, 0.4, 0].map((q): Pt => [q * at(SIDE, 3.46) * k, 3.46 + (1 - q * q) * 0.37 * (0.35 / (REAR + 0.35 - BODY))]);
      // in two pieces, each convex, that meet at the ledge
      const ledge = right.findIndex(([, y]) => y === 2.82);
      for (const p of [[[at(SIDE, 0.8) * k, 0.8] as Pt, ...right.slice(0, ledge + 1)], [...right.slice(ledge), ...lid]]) sheet(t, "paint", ([z, y]) => [t.X(REAR), y, z], mirrored(p), [-1, 0, 0]);
      const low = mirrored([[at(SIDE, 0.8) * k - 0.01, 0.8], [at(SIDE, 1.2) * k - 0.01, 1.2]]);
      sheet(t, "inside", ([z, y]) => [t.X(REAR - SHEET), y, z], low, [1, 0, 0]);
      const w = at(SIDE, 0.8) * k;
      m.facets("seam", [[REAR, -w], [REAR, w], [REAR - SHEET, w], [REAR, -w], [REAR - SHEET, w], [REAR - SHEET, -w]].map(([x, z]): Vec3 => [t.X(x!), 0.8, z!]), [0, -1, 0]);
    });
    for (const s of [-1, 1]) back(t, s, SIDE, 0.26, 1.21, 0.035, BODY);
    m.scope("front", () => {
      t.section("inside", 0.02, 0.05, mirrored([[1.15, 0.45], [HALF - 0.004, 0.86], [HALF - 0.002, 2.65], [1.398, 2.82], [1.355, 3.7]]));
      t.box("inside", 0.045, BODY, 1.2, 1.35, 0.01 - HALF + SHEET, HALF - SHEET - 0.01);
    });
    m.scope("slots", () => {
      // the shutters before the wheels, rolled up
      const dark = SIDE.map(([y, z]): Pt => [y, z + 0.006]);
      for (const s of [-1, 1]) for (const x of AXLES) strip(t, "inside", s, dark, 0.28, 0.84, () => x - 0.26, () => x + 0.26);
      const seam = SIDE.map(([y, z]): Pt => [y, z + 0.004]);
      for (const s of [-1, 1]) {
        strip(t, "seam", s, seam, 1.4, 1.415, () => 0.03, () => BODY);
        for (let i = 1; i < 8; i++) strip(t, "seam", s, seam, 1.42, 2.17, () => i * 0.92, () => i * 0.92 + 0.012);
      }
    });
  });
}

function covers(t: Steam): void {
  t.m.scope("cowl", () => {
    t.section("paint", 0, 0.52, mirrored(arch(2.74, 1.43, 4.56)));
    for (const s of [-1, 1]) grabRail(t, "steel", [0.16, 1.4, s * (HALF - 0.01)], [0.16, 2.6, s * (HALF - 0.01)], [0.06, 0, -s * 0.03], 0.014);
  });
  t.m.scope("tank top", () => {
    // the two sliding covers, the fixed roof stepping down to the rear
    t.section("paint", 0.52, 2.74, mirrored(arch(3.44, 1.405, 4.5)));
    t.section("paint", 2.74, 4.97, mirrored(arch(3.56, 1.385, 4.4)));
    t.section("inside", 4.99, BODY - 0.02, mirrored([[1.34, 3.6], [1.34, 3.73]]));
    const [a, b] = [arch(3.72, 1.38, 4.32), arch(3.72, 1.36, 4.05)];
    t.m.sweep("paint", "x", mirrored(b), t.X(BODY), mirrored(a), t.X(4.97));
  });
}

function rear(t: Steam): void {
  const m = t.m;
  m.scope("rear fittings", () => {
    const face = REAR;
    roundBuffers(t, -1, face, TAIL, 0.2);
    couplingAndHose(t, -1, face);
    for (const s of [-1, 1]) {
      m.scope("lamps", () => {
        hoop(t, "black", face - 0.01, ngon(14, 0.15, 0, s * 0.85, 1.6), face + 0.07, ngon(14, 0.14, 0, s * 0.85, 1.6), true);
        hoop(t, "lampHead", face + 0.07, ngon(12, 0.11, 0, s * 0.85, 1.6), face + 0.08, ngon(12, 0.1, 0, s * 0.85, 1.6), true);
      });
      grabRail(t, "steel", [face + 0.08, 1.5, s * 0.52], [face + 0.08, 3.1, s * 0.52], [-0.08, 0, 0], 0.016);
    }
    for (let i = 0; i < 5; i++) m.rod("steel", [t.X(face + 0.08), 1.62 + i * 0.32, -0.52], [t.X(face + 0.08), 1.62 + i * 0.32, 0.52], 0.012, 4);
    sheet(t, "seam", onEnd(t, -1, face, 0.005), [[-0.44, 1.4], [0.44, 1.4], [0.44, 3.2], [-0.44, 3.2]], [-1, 0, 0]);
    csdNumberPlate(t, { end: -1, x: face + 0.012 }, 3.32, CSD386_TENDER_NUMBER, { w: 0.55, h: 0.17 });
  });
}

const gear = (): LocoSpec["gear"] => ({
  wheels: AXLES.map((x) => ({ x, d: 0.994, spokes: 10 })),
  engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel", leanWheels: true, noBuriedFaces: true,
});

export function csd386Tender(paint: string, colours: Record<string, MaterialSpec>): LocoSpec {
  return {
    title: "CSD 386.001 tender",
    palette: csdPalette(paint, colours),
    heads: [0, TAIL],
    beams: { front: false, rear: false },
    bogies: [{ x0: 0.1, x1: 3.05, y: 0.5 }, { x0: 4.25, x1: 7.2, y: 0.5 }],
    gear: gear(),
    extras: (t) => { body(t); covers(t); rear(t); },
  };
}

/** The distant model: the skirt with its stripe, the set-in covers falling to the rear, the drawn-in end. */
export function csd386TenderFar(palette: Record<string, MaterialSpec>): MeshBuilder {
  const [H, L] = [HALF, LEDGE];
  const rear = (y: number, z: number): Vec3 => [REAR, y, z];
  return farModel(palette, TAIL, [
    ["paint", [[0, 0.3, 1.4], [BODY, 0.3, 1.4], [BODY, 2.19, H], [0, 2.19, H]], [0, 0, 1]],
    ["lining", [[0, 2.19, H], [BODY, 2.19, H], [BODY, L, H], [0, L, H]], [0, 0, 1]],
    ["paint", [[0, L, H], [BODY, L, H], [BODY, 2.8, 1.41], [0, 2.8, 1.41]], [0, 0.3, 1]],
    ["paint", [[0, 2.8, 1.41], [BODY, 2.8, 1.41], [BODY, 3.7, 1.37], [0, 3.8, 1.38]], [0, 0, 1]],
    ["paint", [[0, 3.8, 1.38], [4.97, 3.75, 1.37], [4.97, 4.38, 0.6], [0, 4.52, 0.6]], [0, 1, 1]],
    ["paint", [[4.97, 3.75, 1.37], [BODY, 3.7, 1.37], [BODY, 4.02, 0.6], [4.97, 4.3, 0.6]], [0, 1, 1]],
    ["paint", [[BODY, 0.3, 1.4], rear(0.8, 1.17), rear(2.19, 1.2), [BODY, 2.19, H]], [0.4, 0, 1]],
    ["lining", [[BODY, 2.19, H], rear(2.19, 1.2), rear(L, 1.2), [BODY, L, H]], [0.4, 0, 1]],
    ["paint", [[BODY, L, H], rear(L, 1.2), rear(3.46, 1.07), [BODY, 3.7, 1.37]], [0.4, 0, 1]],
    ["paint", [[BODY, 3.7, 1.37], rear(3.46, 1.07), rear(3.6, 0.5), [BODY, 4.02, 0.6]], [0.6, 1, 0.4]],
    ["wheel", [[0.1, 0, 0.84], [3.03, 0, 0.84], [3.03, 0.8, 0.84], [0.1, 0.8, 0.84]], [0, 0, 1]],
    ["wheel", [[4.26, 0, 0.84], [7.21, 0, 0.84], [7.21, 0.8, 0.84], [4.26, 0.8, 0.84]], [0, 0, 1]],
    ["paint", [rear(0.8, 0), rear(0.8, 1.17), rear(2.36, 1.2), rear(3.46, 1.07), rear(3.6, 0.5), rear(3.6, 0)], [1, 0, 0]],
    ["paint", [[0, 0.3, 0], [0, 0.3, 1.4], [0, L, H], [0, 3.8, 1.38], [0, 4.52, 0.6], [0, 4.52, 0]], [-1, 0, 0]],
  ], [
    ["paint", [[0, 4.52, -0.6], [0, 4.52, 0.6], [4.97, 4.38, 0.6], [4.97, 4.38, -0.6]], [0, 1, 0]],
    ["paint", [[4.97, 4.3, -0.6], [4.97, 4.3, 0.6], [BODY, 4.02, 0.6], [BODY, 4.02, -0.6]], [0, 1, 0]],
    ["paint", [[BODY, 4.02, -0.6], [BODY, 4.02, 0.6], rear(3.6, 0.5), rear(3.6, -0.5)], [0.6, 1, 0]],
  ]);
}
