// The covered freight wagon from afar: each of its three bodies (coveredWagon.ts) as one shell
// in its own outline and paint, with what tells them apart at a distance. See docs/models/lod.md.

import { lodPolygon, type LodPart } from "./lodKit.ts";
import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { WAGON_PALETTE } from "./wagonParts.ts";
import { freightWagonLod, platesPart, wagonAxles, wagonBogies, wagonBox } from "./lodSteam.ts";
import { PLATE_BOGIE_WB } from "./coveredWagonGear.ts";
import { Z_DIMS } from "./coveredWagonZ.ts";
import { LP_DIMS } from "./coveredWagonLp.ts";
import { ZAZ_DIMS } from "./coveredWagonZaz.ts";

/** A panel painted on both sides, u from left to right. */
const panel = (u0: number, u1: number, y0: number, y1: number, mat: string, optional: number) =>
  [1, -1].map((s) => ({ u: (s > 0 ? [u0, u1] : [-u1, -u0]) as readonly [number, number], y: [y0, y1] as const, mat, sides: [s], optional }));

/** A shelf standing out of an end wall, from the wall at x0 to x1: its sides, its front and its top (the face at the wall is hidden). */
const shelf = (mat: string, x0: number, x1: number, y0: number, y1: number, h: number, optional: number): LodPart => ({ optional, draw: (m) => m.scope("shelf", () => {
  for (const z of [h, -h]) lodPolygon(m, mat, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, z]);
  lodPolygon(m, mat, [[x1, y0, -h], [x1, y0, h], [x1, y1, h], [x1, y1, -h]], [x1 - x0, 0, 0]);
  lodPolygon(m, mat, [[x0, y1, -h], [x1, y1, -h], [x1, y1, h], [x0, y1, h]], [0, 1, 0]);
}) });
/** The buffers of both ends. */
const buffers = (body: number, head: number): LodPart[] => [1, -1].map((e) => shelf("casing", e * body, e * head, 0.9, 1.2, 1.1, 10));

/** The Z's truss in side view. */
const TRUSS: ReadonlyArray<[number, number]> = [[-2.9, 0.97], [-1.65, 0.34], [1.65, 0.34], [2.9, 0.97]];
/** Its inner faces: the far truss shows under the floor. */
const trussBacks: LodPart = { draw: (m) => m.scope("truss backs", () => {
  for (const s of [1, -1]) lodPolygon(m, "solesEdge", TRUSS.map(([x, y]): Vec3 => [x, y, s * 0.985]), [0, 0, -s]);
}) };

/** The distant model of `body` in the full model's paint. */
export function coveredLod(body: string, paint: Record<string, MaterialSpec>): MeshBuilder {
  const palette = { ...WAGON_PALETTE, ...paint, bogie: paint.guard!, emblem: { color: body === "beer" ? "#3d5f97" : "#c5a5a4", roughness: 0.6 } };
  if (body === "sliding") {
    const D = ZAZ_DIMS;
    return freightWagonLod({
      palette,
      shells: [wagonBox(0, -D.body, D.body, [[D.sole, D.hw], [D.eave, D.hw], [3.78, 1.28], [4.06, 0.6], [4.11, 0.1]], [[D.sole, D.sill, "beam"], [D.sill, D.eave, "body"], [D.eave, 4.11, "roof"]], { roof: "roof", sideWindows: panel(-2.6, 2.6, 1.3, 3.4, "rib", 20) })],
      parts: [wagonBogies(0, [[-D.bogie, PLATE_BOGIE_WB], [D.bogie, PLATE_BOGIE_WB]], D.sole + 0.01), ...buffers(D.body, D.head)],
    });
  }
  const lp = body === "beer", D = lp ? LP_DIMS : Z_DIMS;
  const top = lp ? 4.18 : 4.0;
  const hw: Array<readonly [number, number]> = lp
    ? [[0.95, D.hw], [D.eave, D.hw], [3.78, 1.17], [4.05, 0.69], [top, 0.15]]
    : [[0.95, D.hw], [D.eave, D.hw + 0.02], [3.8, 1.08], [3.95, 0.62], [top, 0.15]];
  return freightWagonLod({
    palette,
    shells: [wagonBox(0, -D.body, D.body, hw, [[0.95, D.sill, lp ? "rib" : "sole"], [D.sill, D.eave, "body"], [D.eave, top, "roof"]], {
      roof: "roof", sideWindows: lp ? panel(2.18, 4.2, 2.33, 2.78, "emblem", 30) : panel(2.68, 3.56, 2.2, 2.4, "emblem", 30),
    })],
    parts: [
      wagonAxles(0, [-D.axle, D.axle], 0.96),
      ...buffers(D.body, D.head),
      ...(lp ? [] : [trussBacks]),
      lp ? shelf("rail", -D.body, -6.85, 2.5, 2.56, 0.85, 20) : platesPart(0, "solesEdge", TRUSS, 1.0),
    ],
  });
}
