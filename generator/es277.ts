// The Renfe 277 (proc-vehicle-renfe-277): English Electric / Vulcan Foundry's Co'Co'
// 3,000 V DC electric of 1952 - 1959 ("la Inglesa", the 7701 - 7775, renumbered 277 001 -
// 075 in 1971), built for the Pajares and Branuelas ramps. Double-ended: the -x half is the
// +x half turned round. Published figures: 20.567 m over the buffers, 2.953 m wide, 4.28 m high,
// 1.22 m wheels, 120 t, 2,208 kW, 110 km/h. The body is in es277Body.ts, the beam, bogies and
// roof equipment in es277Under.ts, both with their measurements; docs/models/spain-trains.md.
//
// - `green`: Renfe's dark green with the yellow line and the red beam, as 277-047-7 wears it at
//   Gijon (photo-renfe-277-047-en-mfa-gijon.jpg): the emblem on the nose door, the yellow number
//   under it, the old cast 7747 and "RFE" painted over beside it;
// - `blue` (the stored value; no 277 was found in blue): the light green of the museum engine 7702
//   (photo-150-aniversari-martorell.jpg, photo-azaft-renfe-7702-electric-locomotive.jpg): the yellow
//   line, "RFE" and the old number painted on the face, no emblem and no number of 1971.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { LOD_GLASS, LOD_PALETTE, fitParts, lodPolygon, type LodPart } from "./lodKit.ts";
import type { Vec3 } from "./meshCore.ts";
import { rollWheels } from "./rolling.ts";
import { CROWN, GUTTER, LINE, W, es277End, es277Shell, es277Side, faceTip, type Es277Paint } from "./es277Body.ts";
import { AXLE, PIVOT, WHEEL_R, es277Beam, es277Bogies, es277Middle, es277RoofGear } from "./es277Under.ts";

interface Es277Livery extends Es277Paint {
  title: string;
  palette: Record<string, MaterialSpec>;
}

const LIVERIES: Record<string, Es277Livery> = {
  green: {
    title: "Renfe green",
    palette: { body: c("#2f5a3d", 0.55), line: c("#e9b523", 0.5), roofG: c("#34483a", 0.7), relief: c("#6f8a6c", 0.55) },
    number: "277-047-7",
    plate: "7747",
    rfe: true,
    emblem: true,
  },
  blue: {
    title: "Light green",
    palette: { body: c("#8fac90", 0.55), line: c("#e6be1c", 0.5), roofG: c("#8da78e", 0.7), relief: c("#6f7266", 0.55) },
    number: "",
    plate: "7702",
    rfe: true,
    emblem: false,
  },
};

export const ES277_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Es277Livery => LIVERIES[resolveParams(ES277_PARAMS, v).livery!]!;

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  red: c("#b3261e", 0.55), figure: c("#d9d6c4", 0.5), slat: c("#54665a", 0.6), louvre: c("#1b201e", 0.85), seam: c("#1d211f", 0.8),
  bogie: c("#2b2d2c", 0.8), steel: c("#5a5e61", 0.5), spring: c("#4a4c4a", 0.7), wheel: c("#262827", 0.75), tyre: c("#4a4643", 0.6), spoke: c("#3d3f3e", 0.7),
  frame: c("#1c1e1d", 0.85), underframe: c("#232524", 0.85), arm: c("#3a3d3c", 0.7), sand: c("#3f4241", 0.75), cylinder: c("#454847", 0.6), pipe: c("#4c5f78", 0.6),
  bufferBlack: c("#232425", 0.7), socket: c("#232526", 0.6), hose: c("#7d6f5c", 0.8), horn: c("#2a2826", 0.6),
  plateDark: c("#22262a", 0.5), wiper: c("#2a2c2e", 0.5), reflector: c("#9fb0b8", 0.3), well: c("#3b3f3d", 0.85), roofBox: c("#8e9395", 0.7),
};

/** The Renfe 277 in a livery: double-ended, the -x half the +x half turned round. */
export function renfe277(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  m.scope("body", () => es277Shell(m));
  const end = () => {
    es277End(m, l);
    m.scope("buffer beam", () => es277Beam(m));
  };
  m.scope("front end", end);
  m.scope("rear end", () => m.turned(0, end));
  m.scope("sides", () => {
    m.scope("right side", () => es277Side(m, l));
    m.scope("left side", () => m.turned(0, () => es277Side(m, l)));
  });
  const wheelsets = es277Bogies(m);
  m.scope("underframe", () => es277Middle(m));
  m.scope("roof equipment", () => es277RoofGear(m));
  // the spoked wheelsets roll with the distance travelled
  rollWheels(m, wheelsets, 2 * WHEEL_R);
  return m;
}

// --- the distant model ----------------------------------------------------------------------

/** The distant model: walls with the line, bonnets, cab fronts with their screens, roof, valance, beams and bogies. */
export function renfe277Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const p = (e: number, x: number, y: number, z: number): Vec3 => [e * x, y, z];
  const x0 = faceTip(0.65), x1 = 9.44, y1 = 3.2, zf = 0.95, zt = 0.85;
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { 
      // blocks narrowing to the rail; the skirts cover their outer ends
      for (const e of [-1, 1]) {
        for (const s of [-1, 1]) lodPolygon(m, "bogie", [p(e, 1.95, 1.5, s * 1.2), p(e, 2.35, 0.08, s * 1.2), p(e, PIVOT + AXLE + WHEEL_R, 0.08, s * 1.2), p(e, 8.9, 1.5, s * 1.2)], [0, 0, s]);
        lodPolygon(m, "bogie", [p(e, 1.95, 1.5, -1.2), p(e, 1.95, 1.5, 1.2), p(e, 2.35, 0.08, 1.2), p(e, 2.35, 0.08, -1.2)], [-e, 0, 0]);
      }
    }) },
    { draw: (m) => m.scope("walls", () => {
      for (const s of [-1, 1]) {
        const at = (q: ReadonlyArray<readonly [number, number]>): Vec3[] => [...q, ...[...q].reverse().map(([x, y]) => [-x, y] as const)].map(([x, y]): Vec3 => [x, y, s * W]);
        const n: Vec3 = [0, 0, s];
        for (const e of [-1, 1]) lodPolygon(m, "body", [p(e, 7.85, 1.5, s * W), p(e, 9.1, 0.65, s * W), p(e, 9.1, LINE[0], s * W)], n);
        lodPolygon(m, "body", at([[1.65, 1.0], [2.65, 1.5]]), n);
        lodPolygon(m, "body", at([[7.85, 1.5], [9.1, LINE[0]]]), n);
        lodPolygon(m, "line", at([[9.1, LINE[0]], [9.1, LINE[1]]]), n);
        lodPolygon(m, "body", at([[9.1, LINE[1]], [9.1, 2.85], [7.1, 3.0], [6.72, GUTTER]]), n);
      }
    }) },
    { draw: (m) => m.scope("roof", () => {
      for (const s of [-1, 1]) lodPolygon(m, "body", [[-6.72, GUTTER, s * W], [6.72, GUTTER, s * W], [6.2, CROWN, s * 0.75], [-6.2, CROWN, s * 0.75]], [0, 1, s]);
      lodPolygon(m, "roofG", [[-6.2, CROWN, -0.75], [6.2, CROWN, -0.75], [6.2, CROWN, 0.75], [-6.2, CROWN, 0.75]], [0, 1, 0]);
    }) },
    { draw: (m) => m.scope("ends", () => {
      for (const e of [-1, 1]) {
        lodPolygon(m, "body", [p(e, x0, 0.65, -zf), p(e, x0, 0.65, zf), p(e, x1, y1, zt), p(e, x1, y1, -zt)], [e, 0, 0]);
        lodPolygon(m, "body", [p(e, x1, y1, -zt), p(e, x1, y1, zt), p(e, 7.25, 3.45, zt), p(e, 7.25, 3.45, -zt)], [0, 1, 0]);
        for (const s of [-1, 1]) {
          lodPolygon(m, "body", [p(e, 9.1, 0.65, s * W), p(e, x0, 0.65, s * zf), p(e, x1, y1, s * zt), p(e, 9.1, 2.85, s * W)], [e, 0, s]);
          lodPolygon(m, "body", [p(e, 9.1, 2.85, s * W), p(e, x1, y1, s * zt), p(e, 7.25, 3.45, s * zt), p(e, 7.1, 3.0, s * W)], [0, 1, s]);
          lodPolygon(m, "body", [p(e, 7.1, 3.0, s * W), p(e, 7.25, 3.45, s * zt), p(e, 6.95, 3.95, s * zt), p(e, 6.72, GUTTER, s * W)], [e, 0.4, s]);
          lodPolygon(m, "body", [p(e, 6.72, GUTTER, s * W), p(e, 6.95, 3.95, s * zt), p(e, 6.2, CROWN, s * 0.75)], [e, 1, s]);
        }
        lodPolygon(m, LOD_GLASS, [p(e, 7.25, 3.45, -zt), p(e, 7.25, 3.45, zt), p(e, 6.95, 3.95, zt), p(e, 6.95, 3.95, -zt)], [e, 0.4, 0]);
        lodPolygon(m, "body", [p(e, 6.95, 3.95, -zt), p(e, 6.95, 3.95, zt), p(e, 6.2, CROWN, 0.75), p(e, 6.2, CROWN, -0.75)], [e, 1, 0]);
        lodPolygon(m, "red", [p(e, 9.8, 0.9, -1.2), p(e, 9.8, 0.9, 1.2), p(e, 9.8, 1.24, 1.2), p(e, 9.8, 1.24, -1.2)], [e, 0, 0]);
      }
    }) },
  ];
  return fitParts({ ...PALETTE, ...LOD_PALETTE, ...l.palette }, parts, 100);
}
