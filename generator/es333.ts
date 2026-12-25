// The Renfe 333 (proc-vehicle-renfe-333): Macosa's Co'Co' diesel-electric of 1974 - 1976 on GM-EMD's GT26 equipment (the
// 16-645-E3 engine, 3,300 hp), as rebuilt by Alstom Valencia in 2002 - 2006: the 333.3 (120 km/h) and the 333.4 (160 km/h)
// with new cabs of the Prima family. The original engines (a rounded NOHAB-like cab, 20.7 m) are another shape; every
// photograph in assets/renfe-333 shows a rebuilt one, and each livery is one photographed engine:
// - `mercancias` is 333 301 in Renfe Mercancias' first paint: yellow cabs, a silver-grey hood;
// - `talgo` is 333 407 with the Lusitania's Talgo: cream, the bronze running from the face up over the hood in two waves,
//   the upper face grey, blue fittings, and the faded scroll of the "Tren de la Fresa" it had hauled before;
// - `operadora` is 333 333 in today's scheme (352, 353 and 359 show its sides): ivory cabs with a purple line, a graphite hood.
//
// Its own body: es333Body.ts (skin, paint, cab, ribs, lettering) and es333Gear.ts (buffers, plough, bogies, tank, roof), both
// measured through cameras solved together. Published figures: 22.33 m over the buffers, 120 t, 1,016 mm wheels. The two
// cabs are alike; the hood is the same on both sides and has a front and a rear end. See docs/models/spain-trains.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { LOD_GLASS, lodBogie, lodPolygon, type LodBand, type LodPart } from "./lodKit.ts";
import { fitUnit, underPart, type UnitBody } from "./lodUnits.ts";
import { CREASE, EAVE, HW, JOINT, ROOF, ROOF_HW, SCREEN, SILL, cabHalf, hood, tip, type Paint333 } from "./es333Body.ts";
import { AXLES, PIVOT, WHEEL_R, bogieHalf, frontEnd, roof, underframe } from "./es333Gear.ts";

interface Es333Livery {
  title: string;
  paint: Paint333;
  palette: Record<string, MaterialSpec>;
  /** The skirt under the cab, the gussets over the springs, the battery boxes. */
  skirt: string;
  gusset: string;
  boxes: string;
}

const LIVERIES: Record<string, Es333Livery> = {
  mercancias: {
    title: "Renfe Mercancias",
    paint: { kind: "mercancias", number: "333.301.0" },
    palette: {
      body: c("#a3a8ab", 0.5), cab: c("#f0bd1a", 0.45), cabSeam: c("#a9820f", 0.6), roofGrey: c("#7d8286", 0.7), cantGrey: c("#979da1", 0.55), cantEdge: c("#aeb3b6", 0.5), ribShade: c("#6d7275", 0.6), seam: c("#777c80", 0.6),
      logoCyan: c("#5bb8de", 0.5), logoBlue: c("#1f4f9a", 0.5), ink: c("#1d1e20", 0.6), rail: c("#b98f12", 0.5), sockets: c("#c02318", 0.5), socketsDark: c("#8f1a12", 0.55),
      skirtGrey: c("#5d6164", 0.7), fireRed: c("#5a4a42", 0.8), grilleFace: c("#c08f16", 0.7), grilleRim: c("#a87c10", 0.6), lampRing: c("#8d8f90", 0.45),
    },
    skirt: "skirtGrey", gusset: "skirtGrey", boxes: "skirtGrey",
  },
  talgo: {
    title: "Talgo",
    paint: { kind: "talgo", number: "333-407-5" },
    palette: {
      body: c("#e8e0c8", 0.45), bronze: c("#7c5d4a", 0.5), faceGrey: c("#b9bdbe", 0.5), roofGrey: c("#c6c6c1", 0.6), cantGrey: c("#dcd8c9", 0.5), cantEdge: c("#c3c2ba", 0.5), ribShade: c("#a9a59c", 0.6), seam: c("#8c867a", 0.6),
      script: c("#b9a88f", 0.6), scriptFaded: c("#ae9a86", 0.6), plateBlue: c("#1f3f8a", 0.5), rail: c("#2b4fa0", 0.45), sockets: c("#2350a8", 0.5), socketsDark: c("#1a3c80", 0.55), skirtBox: c("#2350a8", 0.5), fireRed: c("#5d6062", 0.7),
      grilleFace: c("#4b4e50", 0.7), grilleRim: c("#85898a", 0.5), lampRing: c("#1d2a48", 0.5),
    },
    skirt: "body", gusset: "body", boxes: "body",
  },
  operadora: {
    title: "Renfe Operadora",
    paint: { kind: "operadora", number: "333.333.3" },
    palette: {
      body: c("#e9e4d6", 0.45), graphite: c("#3f444a", 0.55), silver: c("#b3b8bb", 0.5), roofGrey: c("#a5abaf", 0.6), cantGrey: c("#b3b8bb", 0.5), cantEdge: c("#c6cacc", 0.5), ribShade: c("#2c3035", 0.6), seam: c("#a39e91", 0.6),
      purple: c("#8a1f5c"), fadedInk: c("#8e9094", 0.5), ink: c("#4a4b50", 0.6), rail: c("#d8d3c4", 0.45), sockets: c("#a82a2a", 0.5), socketsDark: c("#7c1d1f", 0.55),
      grilleFace: c("#6f6d66", 0.75), grilleRim: c("#9b988e", 0.6), lampRing: c("#54565a", 0.45),
    },
    skirt: "graphite", gusset: "graphite", boxes: "graphite",
  },
};

export const ES333_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Es333Livery => LIVERIES[resolveParams(ES333_PARAMS, v).livery!]!;

const paletteOf = (l: Es333Livery): Record<string, MaterialSpec> => ({
  ...KIT_PALETTE,
  mask: c("#17181b", 0.55), rim: c("#a4a9ab", 0.4), recess: c("#1f2022", 0.8), groove: c("#3a3c3f", 0.7), reflector: c("#8a1f1a", 0.5),
  beam: c("#2c2d2f", 0.8), beamLight: c("#46484b", 0.75), plough: c("#4a4643", 0.8), bufferPlate: c("#383a3e", 0.65), grease: c("#55585c", 0.5), steel: c("#565a5e", 0.5), rust: c("#3c3733", 0.85), wheel: c("#4c4f53", 0.55),
  bogie: c("#303235", 0.8), bogieLight: c("#505357", 0.75), spring: c("#3f4246", 0.65), springLight: c("#767a7d", 0.6),
  tank: c("#3b3835", 0.75), tankDark: c("#26272a", 0.8), fireRed: c("#8e3f3a", 0.7), skirtBox: c("#33363a", 0.7),
  grilleDark: c("#1f2124", 0.85), grilleSlat: c("#43484c", 0.65), fanRing: c("#3d4145", 0.7), exhaust: c("#1f1f20", 0.9),
  ...l.palette,
});

/** The Renfe 333 in a livery. */
export function renfe333(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), p = l.paint, m = new MeshBuilder(paletteOf(l));
  const half = (): void => {
    m.scope("cab", () => cabHalf(m, p));
    m.scope("front end", () => frontEnd(m, l.skirt));
    m.scope("bogie", () => bogieHalf(m, l.gusset));
  };
  m.scope("front half", half);
  m.scope("rear half", () => m.turned(0, half));
  m.scope("hood", () => hood(m, p));
  m.scope("underframe", () => underframe(m, l.boxes));
  m.scope("roof equipment", () => roof(m));
  return m;
}

// --- the distant model ---------------------------------------------------------------------------

/** The distant model: the same facets and paint on the shared distant kit. */
export function renfe333Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), k = l.paint.kind;
  const cab: LodBand[] = k === "mercancias" ? [[SILL, ROOF, "cab"]] : k === "talgo" ? [[SILL, CREASE, "bronze"], [CREASE, ROOF, "body"]] : [[SILL, ROOF, "body"]];
  const side: LodBand[] = k === "mercancias" ? [[SILL, ROOF, "body"]] : k === "talgo" ? [[SILL, 2.4, "body"], [2.4, EAVE, "bronze"], [EAVE, ROOF, "body"]] : [[SILL, EAVE, "graphite"], [EAVE, ROOF, "silver"]];
  const end: LodBand[] = k === "talgo" ? [[SILL, CREASE, "bronze"], [CREASE, ROOF, "faceGrey"]] : cab;
  const tipOf = (e: number) => [[SILL, e * tip(CREASE)], [CREASE, e * tip(CREASE)], [ROOF, e * tip(ROOF)]] as const;
  const shell: UnitBody = {
    y0: SILL, hw: [[SILL, HW], [EAVE, HW], [ROOF, ROOF_HW]], side, roof: "roofGrey",
    front: { tip: tipOf(1), paint: end, windows: [{ u: [-SCREEN.u, SCREEN.u], y: SCREEN.y, mat: LOD_GLASS }] },
    rear: { tip: tipOf(-1), paint: end, windows: [{ u: [-SCREEN.u, SCREEN.u], y: SCREEN.y, mat: LOD_GLASS }] },
    cabs: [{ x0: -tip(CREASE), x1: -JOINT, side: cab }, { x0: JOINT, x1: tip(CREASE), side: cab }],
  };
  const parts: LodPart[] = [
    ...[-PIVOT, PIVOT].map((xc): LodPart => ({ draw: (m) => m.scope("running gear", () => lodBogie(m, xc, AXLES + WHEEL_R, 1.1)) })),
    underPart(-2.95, 3.05, 0.42, SILL, 1.4, 60, undefined, "tank"),
    // the plough and the buffer beam as one leaning plate under each face
    ...[-1, 1].map((e): LodPart => ({ optional: 70, draw: (m) => m.scope("front end", () => lodPolygon(m, "beam", [[e * 10.72, SILL, -1.38], [e * 10.72, SILL, 1.38], [e * 10.75, 0.16, 1.08], [e * 10.75, 0.16, -1.08]] as Vec3[], [e, 0, 0])) })),
  ];
  return fitUnit({ palette: paletteOf(l), bodies: [shell], parts }, 100);
}
