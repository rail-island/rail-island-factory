// The JNR / JR KiHa 40, the 1977-82 single-car diesel railcar with a cab at each end: one parametric
// design whose `livery` picks the paint. All three liveries are photographed on JR Hokkaido's cold-region
// cars (the KiHa 40-100, re-engined as 700, 1700 and 1800), so there is one body: single sliding doors
// at the car's ends and narrow, high-silled windows (the warm-region 1000 / 2000 have wider, lower ones).
//
// Drawn from photographs (assets/jr-kiha40/SOURCES.md), measured through their solved cameras in metres:
// the ends in kiha40Cab.ts, the bogies and machinery in kiha40Under.ts, the sides and the roof here.
// s is the distance behind the +X end face, y the height over the rail; side A (-Z) has the toilet at the
// far end, side B (+Z) one more window there:
//   windows y 2.014..2.698, 1.47 m apart; s 4.09 (narrow), 4.86, 6.28, 7.74, 9.21, 10.69, 12.15, 13.62
//   (narrow), then A 14.55 and the toilet's 16.06, B 14.59 and 15.83
//   passenger doors s 1.93..2.98, y 0.95..2.965 over a skirt down to 0.873; drivers' doors 1.32..1.80; rain pipes at 3.43
//   paint: green 1.49..1.755 over blue 1.415..1.49, blue stripe 3.08..3.165; red to 1.83 and from 2.995 up
//   roof crown 3.59; ventilators at s 2.83, 5.44, 8.08, 9.87, 12.53, 14.25; radiator 16.1..18.6
// Published: 20.8 m body, 21.3 m over the couplers, 2.9 m wide; bogies 14.3 m apart. The prototype runs on
// 1,067 mm gauge; like every factory vehicle it stands on standard-gauge wheelsets. See docs/models/jr-kiha40.md.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { sectionHalf, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { Car, DMU_CATALOG, DMU_PALETTE, enumParam, type CarFrame, type PxBox } from "./dmuKit.ts";
import { KIHA40_CAB_PALETTE, KIHA40_CROWN, KIHA40_EAVE, KIHA40_FOOT, KIHA40_HALF, KIHA40_JOIN, KIHA40_TIP, kiha40CabSpec, kiha40End, type KihaEndPaint, type PaintBand } from "./kiha40Cab.ts";
import { KIHA40_UNDER_PALETTE, kiha40Bogie, kiha40Machinery } from "./kiha40Under.ts";
import { LOD_GLASS, lodSideBox } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, noseEnd, sideGlass, underPart } from "./lodUnits.ts";

/** Body length (m) between the end faces; the couplers add 0.25 m at each end. */
export const KIHA40_BODY = 20.8;
export const KIHA40_OVER_COUPLERS = 21.3;
/** Bogie centres along the body (source x, 0 at the -X end face). */
export const KIHA40_BOGIES = [3.25, 17.55] as const;
export const KIHA40_WHEELBASE = 2.1;
export const KIHA40_WHEEL_R = 0.43;

export const KIHA40_PARAMS: readonly ParamSpec[] = [
  enumParam("livery", "Livery", {
    hokkaido: "JR Hokkaido",
    tarako: "JNR vermilion",
    jnr: "JNR cream-red",
  }),
];
export type Kiha40Livery = "hokkaido" | "tarako" | "jnr";

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });

/** A livery: its colours, the sides' bands (bottom first, up to the eaves), the ends' paint. */
interface KihaPaint {
  palette: Record<string, MaterialSpec>;
  bands: PaintBand[];
  end: KihaEndPaint;
  /** The windows' frames, the lettering on the sides. */
  frame: string;
  ink: string;
  number: string;
}

const END = { recess: false, hazard: false, sockets: "recessShade", plate: "body", sign: "letteringDark", cocks: "recessShade", labels: true };
/** The numbers are photographed cars': 40 1800, 40 1807 and 40 1766, each in the paint it carries here. */
const LIVERIES: Record<Kiha40Livery, KihaPaint> = {
  hokkaido: {
    palette: { body: c("#e6e4dc"), green: c("#46c75a"), blue: c("#4460cf") },
    bands: [[KIHA40_FOOT, 1.415, "body"], [1.415, 1.49, "blue"], [1.49, 1.755, "green"], [1.755, 3.08, "body"], [3.08, 3.165, "blue"], [3.165, KIHA40_EAVE, "body"]],
    end: { ...END, bands: [[KIHA40_FOOT, 1.415, "body"], [1.415, 1.49, "blue"], [1.49, 1.755, "green"], [1.755, KIHA40_CROWN, "body"]], seal: "sealGrey", frame: "body", ink: "letteringDark", number: "1800", caps: "cockWhite", hazard: true, sockets: "sealDark", plate: "bridgePlate", sign: "signText", cocks: "hose" },
    frame: "frame", ink: "letteringDark", number: "40 1800",
  },
  tarako: {
    palette: { body: c("#e84e2f"), recessShade: c("#a5351f"), roof: c("#707274", 0.8), roofGear: c("#65696b", 0.7) },
    bands: [[KIHA40_FOOT, KIHA40_EAVE, "body"]],
    end: { ...END, bands: [[KIHA40_FOOT, KIHA40_CROWN, "body"]], seal: "sealGrey", frame: "frameGrey", ink: "lettering", number: "1807", caps: "body", labels: false },
    frame: "frame", ink: "lettering", number: "40 1807",
  },
  jnr: {
    palette: { body: c("#e2c194"), red: c("#bd3029"), recessShade: c("#7f1f1c") },
    bands: [[KIHA40_FOOT, 1.83, "red"], [1.83, 2.995, "body"], [2.995, KIHA40_EAVE, "red"]],
    end: { ...END, bands: [[KIHA40_FOOT, 1.83, "red"], [1.83, 3.11, "body"], [3.11, KIHA40_CROWN, "red"]], door: "body", hood: true, seal: "sealDark", frame: "frameGrey", ink: "red", number: "1766", caps: "red", cocks: "", recess: true },
    frame: "frame", ink: "lettering", number: "40 1766",
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  seam: c("#4c4945", 0.9),
  wheel: c("#4d4a47", 0.7),
  steel: { color: "#77736e", metallic: 0.3, roughness: 0.6 },
  roof: c("#686b6d", 0.8),
  roofGear: c("#4a4f52", 0.7),
  roofShade: c("#2f3335", 0.8),
  recessShade: c("#b9b7b0", 0.7),
  milk: { color: "#dfe6e6", roughness: 0.4, glass: true },
  plate: c("#eeeeea"),
  frame: { color: "#a9adae", metallic: 0.2, roughness: 0.45 },
};

const [SILL, HEAD] = [2.014, 2.698];
/** Windows [s0, s1] both sides have, and each side's own beyond them (side A = -1, B = +1). */
const ROW: Array<[number, number]> = [[4.09, 4.55], [4.86, 5.77], [6.28, 7.2], [7.74, 8.65], [9.21, 10.13], [10.69, 11.6], [12.15, 13.07], [13.62, 14.09]];
const OWN: Record<1 | -1, Array<[number, number]>> = { 1: [[14.59, 15.48], [15.83, 16.8]], [-1]: [[14.55, 15.47]] };
const TOILET: [number, number] = [16.06, 16.7];
/** The passenger doors [s0, s1], the same on both sides, and their height. */
const DOORS: Array<[number, number]> = [[1.93, 2.98], [KIHA40_BODY - 2.98, KIHA40_BODY - 1.93]];
const [DOOR_FOOT, DOOR_HEAD] = [0.95, 2.965];

const FRAME: CarFrame = { kx: 1, ky: 1, kz: 1, centre: KIHA40_BODY / 2, sideH: 4, frontH: 4 };
/** Distance s behind the +X end face to model x. */
const X = (s: number): number => KIHA40_TIP - s;
/** A side box from s0 to s1 and y0 to y1, in the builder's x (from the -X end). */
const sb = (s0: number, s1: number, y0: number, y1: number): Box => ({ x0: KIHA40_BODY - s1, x1: KIHA40_BODY - s0, y0, y1 });
const px = (b: Box): PxBox => [b.x0 * 10, 40 - b.y1 * 10, b.x1 * 10, 40 - b.y0 * 10];

/** The body between the cabs (`whole`: to the end faces, for the distant model). */
function volume(p: KihaPaint, whole = false): Volume {
  const [a, b] = whole ? [0, KIHA40_BODY] : [KIHA40_JOIN, KIHA40_BODY - KIHA40_JOIN];
  const half = KIHA40_HALF;
  return {
    name: "body",
    section: [...half.map(([y, z]): Pt => [z, y]), ...[...half].reverse().map(([y, z]): Pt => [-z, y])],
    plan: [[a, 1.45], [b, 1.45]],
    bands: [...p.bands, [KIHA40_EAVE, KIHA40_CROWN, "roof"]],
  };
}

function kiha40Car(livery: Kiha40Livery): MeshBuilder {
  const paint = LIVERIES[livery];
  const car = new Car({ ...KIHA40_CAB_PALETTE, ...KIHA40_UNDER_PALETTE, ...PALETTE, ...paint.palette }, FRAME);
  const m = car.m;
  // the doors slide into pockets toward the middle of the car (doors.ts)
  const body = car.volume(volume(paint), car.doorways(DOORS.map(([a, b]) => px(sb(a, b, DOOR_FOOT, DOOR_HEAD))), 0.022));
  m.scope("body", () => {
    for (const s of [1, -1] as const)
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("windows", () => windows(car, body, s, paint));
        m.scope("doors", () => doors(car, body, s, paint));
        m.scope("trim", () => trim(car, body, s, paint));
        m.scope("running number", () => car.c.inscription(body, s, KIHA40_BODY - 10.36, [{ text: paint.number, y: 1.15, h: 0.1 }], 0.006, paint.ink));
      });
  });
  m.scope("roof equipment", () => roof(m));
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => kiha40End(m, e, paint.end, KIHA40_OVER_COUPLERS / 2));
  m.scope("running gear", () => {
    KIHA40_BOGIES.forEach((x, i) => m.scope(`bogie ${i + 1}`, () => m.bogie(() => kiha40Bogie(car.c, car.X(x), KIHA40_WHEELBASE, KIHA40_WHEEL_R))));
  });
  m.scope("underframe", () => kiha40Machinery(m));
  return m;
}

function windows(car: Car, v: Volume, s: 1 | -1, p: KihaPaint): void {
  const m = car.m;
  [...ROW, ...OWN[s]].forEach(([a, b], i) => {
    m.scope(b - a < 0.6 ? `narrow window ${i + 1}` : `window ${i + 1}`, () => {
      car.c.window(v, s, sb(a, b, SILL, HEAD), { frame: p.frame, fw: 0.028, round: 0.075, thin: true });
      // the lower sash's foot rail and the rail under the head
      const z = s * 1.4645;
      m.scope("sash", () => { for (const [y0, y1] of [[2.05, 2.095], [2.632, 2.65]] as const) quad(m, p.frame, [X(b) + 0.03, y0, z], [X(a) - 0.03, y0, z], [X(a) - 0.03, y1, z], [X(b) + 0.03, y1, z], [0, 0, s]); });
    });
  });
  if (s < 0) m.scope("toilet window", () => car.c.window(v, s, sb(...TOILET, 2.646, 2.907), { frame: p.frame, glass: "milk", fw: 0.025, round: 0.08, thin: true }));
}

function doors(car: Car, v: Volume, s: 1 | -1, p: KihaPaint): void {
  const m = car.m;
  DOORS.forEach(([a, b], i) => {
    const e = i === 0 ? 1 : -1;
    // offsets from the end face at this door's own end
    const own = (d0: number, d1: number, y0: number, y1: number): Box => (e > 0 ? sb(d0, d1, y0, y1) : sb(KIHA40_BODY - d1, KIHA40_BODY - d0, y0, y1));
    m.scope(`door ${i + 1}`, () => {
      car.c.door(v, s, sb(a, b, DOOR_FOOT, DOOR_HEAD), "bands", {
        seam: 0.022, opens: { kind: "pocket", leaves: 1, toward: e > 0 ? "low" : "high" },
        leafWork: (clip) => {
          const g = clip(own(2.15, 2.84, 2.0, 2.855));
          if (g) m.scope("glass", () => car.c.window(v, s, g, { frame: p.frame, fw: 0.028, round: 0.09, thin: true }));
          const slot = clip(own(2.02, 2.9, 1.872, 1.888));
          if (slot) m.scope("groove", () => car.c.sidePanel(v, "seam", s, slot, 0.0135, 0.003));
        },
      });
    });
    m.scope("step", () => {
      // the body side reaches a little lower round the doorway, a hazard edge on its step
      const sk = [own(1.81, 3.95, 0, 1), own(1.87, 3.83, 0, 1)].map((q) => [q.x0, q.x1] as [number, number]);
      m.slab(p.bands[0]![2], [[car.X(sk[0]![0]), 0.9185, s * 1.356], [car.X(sk[0]![1]), 0.9185, s * 1.356], [car.X(sk[1]![1]), 0.873, s * 1.348], [car.X(sk[1]![0]), 0.873, s * 1.348]], [0, 0, -s * 0.05]);
      const w = [own(2.0, 2.92, 0, 1)].map((q): [number, number] => [car.X(q.x0), car.X(q.x1)])[0]!;
      quad(m, "hazard", [w[0], 0.884, s * 1.3545], [w[1], 0.884, s * 1.3545], [w[1], 0.904, s * 1.358], [w[0], 0.904, s * 1.358], [0, 0, s]);
    });
    m.scope("driver's door", () => {
      car.c.door(v, s, own(1.32, 1.8, 1.165, 2.97), "bands", { seam: 0.016 });
      const g = own(1.41, 1.69, 2.09, 2.9);
      m.scope("frame", () => car.c.roundPanel(v, p.frame, s, g, 0.045, 0.014, 0, 2, true));
      m.scope("glass", () => car.c.roundPanel(v, "glass", s, { x0: g.x0 + 0.035, x1: g.x1 - 0.035, y0: g.y0 + 0.035, y1: g.y1 - 0.035 }, 0.03, 0.018, 0, 2, true));
      m.scope("handle", () => car.c.sidePanel(v, "bright", s, own(1.72, 1.77, 1.9, 1.96), 0.03, 0.02));
      m.scope("foothold", () => car.c.sidePanel(v, "seam", s, own(1.33, 1.76, 1.115, 1.145), 0.007, 0.003));
    });
    const light = p.bands[p.bands.length > 1 ? 3 - (p.bands.length === 3 ? 2 : 0) : 0]![2];
    m.scope("handrails", () => {
      for (const d of [1.265, 1.855]) {
        const x = e > 0 ? X(d) : X(KIHA40_BODY - d);
        m.rod(light, [x, 1.33, s * 1.476], [x, 2.45, s * 1.482], 0.014, 5);
        for (const y of [1.34, 2.44]) m.rod(light, [x, y, s * 1.478], [x, y, s * 1.42], 0.012, 3, false);
      }
    });
  });
}

/** The gutter and its rain pipes, the lamps, the destination plate, the louvre and the labels. */
function trim(car: Car, v: Volume, s: 1 | -1, p: KihaPaint): void {
  const m = car.m;
  const upper = p.bands[p.bands.length - 1]![2];
  m.scope("gutter", () => block(m, upper, X(KIHA40_BODY - 0.92), X(0.92), 3.295, 3.323, ...side(s, 1.4, 1.458)));
  // a raised strip up the side at s d, its face and its two edges, in the bands' paint
  const strip = (mat: string, d: number, w: number, y0: number, y1: number, zo: number): void => {
    const [xa, xb, zi] = [X(d) - w / 2, X(d) + w / 2, s * 1.42];
    quad(m, mat, [xa, y0, s * zo], [xb, y0, s * zo], [xb, y1, s * zo], [xa, y1, s * zo], [0, 0, s]);
    quad(m, mat, [xa, y0, zi], [xa, y1, zi], [xa, y1, s * zo], [xa, y0, s * zo], [-1, 0, 0]);
    quad(m, mat, [xb, y0, zi], [xb, y1, zi], [xb, y1, s * zo], [xb, y0, s * zo], [1, 0, 0]);
    if (y0 < 1.31) quad(m, mat, [xa, y0, zi], [xb, y0, zi], [xb, y0, s * zo], [xa, y0, s * zo], [0, -1, 0]);
  };
  /** A flat mark on the side from s d0 to d1: between y 1.45 and 3.25 the side is upright, below it leans in. */
  const mark = (mat: string, d0: number, d1: number, y0: number, y1: number, out: number): void => {
    const [za, zb] = [s * (sectionHalf(v.section, y0) + out), s * (sectionHalf(v.section, y1) + out)];
    quad(m, mat, [X(d1), y0, za], [X(d0), y0, za], [X(d0), y1, zb], [X(d1), y1, zb], [0, 0, s]);
  };
  for (const d of [3.43, KIHA40_BODY - 3.43])
    m.scope("rain pipe", () => { for (const [y0, y1, mat] of p.bands) if (y1 > 1.42) strip(mat, d, 0.055, Math.max(1.3, y0), Math.min(3.295, y1), 1.474); });
  m.scope("door lamps", () => { for (const d of [2.52, KIHA40_BODY - 2.52]) block(m, upper, X(d) - 0.05, X(d) + 0.05, 3.12, 3.24, ...side(s, 1.4, 1.49)); });
  m.scope("side lamps", () => { for (const y of [2.74, 3.13]) block(m, "roofShade", X(10.42) - 0.035, X(10.42) + 0.035, y, y + 0.05, ...side(s, 1.4, 1.49)); });
  if (s < 0) m.scope("destination plate", () => { car.c.sidePanel(v, "plate", s, sb(10.17, 10.73, 1.775, 1.93), 0.012, 0.01); car.c.sidePanel(v, "letteringDark", s, sb(10.27, 10.63, 1.83, 1.88), 0.0155, 0.003); });
  else m.scope("plate holders", () => { for (const d of [10.17, 10.73]) block(m, upper, X(d) - 0.012, X(d) + 0.012, 1.76, 1.95, ...side(s, 1.4, 1.47)); });
  m.scope("louvre", () => {
    for (let i = 0; i < 7; i++) mark("seam", 12.52, 13.03, 1.17 + i * 0.044, 1.19 + i * 0.044, 0.005);
  });
  m.scope("labels", () => { for (const d of [3.2, KIHA40_BODY - 3.2]) mark("plate", d - 0.09, d + 0.09, 1.78, 1.93, 0.005); });
  // the cab's windows on the side: a narrow one behind either corner, the driver's drop window ahead of the crew door
  m.scope("cab side windows", () => {
    for (const e of [1, -1]) {
      const own = (d0: number, d1: number, y0: number, y1: number): Box => (e > 0 ? sb(d0, d1, y0, y1) : sb(KIHA40_BODY - d1, KIHA40_BODY - d0, y0, y1));
      cabWindow(car, v, s, p.end.seal, own(0.492, 0.752, 2.487, 3.093), 0.124);
      if (e === -s) cabWindow(car, v, s, p.end.seal, own(0.851, 1.145, 2.488, 3.092), 0.05);
    }
  });
  // what the cab's paint does beyond the nose: the stripe cut off slanting, the cream reaching higher
  m.scope("cab paint", () => {
    for (const e of [1, -1]) {
      const x = (d: number): number => e * (KIHA40_TIP - d), z = s * 1.4528;
      const [y0, y1, d0, d1] = p.bands.length === 3 ? [2.99, 3.11, 1.25, 1.25] : [3.075, 3.17, 1.24, 1.11];
      if (p.bands.length > 1) quad(m, "body", [x(KIHA40_JOIN - 0.03), y0, z], [x(d0), y0, z], [x(d1), y1, z], [x(KIHA40_JOIN - 0.03), y1, z], [0, 0, s]);
    }
  });
}

/** A cab window laid on the side: its seal and its pane. */
function cabWindow(car: Car, v: Volume, s: 1 | -1, seal: string, b: Box, r: number): void {
  car.c.roundPanel(v, seal, s, b, r, 0.0045, 0, 3, true);
  car.c.roundPanel(v, "glass", s, { x0: b.x0 + 0.022, x1: b.x1 - 0.022, y0: b.y0 + 0.022, y1: b.y1 - 0.022 }, r - 0.022, 0.0085, 0, 3, true);
}

const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c3: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c3, a, c3, d], n);

/** Half a hood's outline across the car, rounded over its top. */
const hood = (hw: number, y0: number, y1: number, r = 0.06): Ring => [[-hw, y0], [hw, y0], [hw, y1 - r], [hw - r, y1], [-hw + r, y1], [-hw, y1 - r]];

/** A ventilator hood along the car, open at its louvred ends, on four feet. */
function ventilator(m: MeshBuilder, s: number, z: number, y: number, len: number, hw: number): void {
  const ring = hood(hw, y + 0.05, y + 0.255).map(([a, b]): [number, number] => [a + z, b]);
  m.sweep("roofGear", "x", ring, X(s + len / 2), ring, X(s - len / 2));
  for (const e of [-1, 1]) {
    const x = X(s) + (e * len) / 2;
    const plate = (mat: string, z0: number, z1: number, y0: number, y1: number, out: number): void => quad(m, mat, [x + e * out, y0, z + z0], [x + e * out, y0, z + z1], [x + e * out, y1, z + z1], [x + e * out, y1, z + z0], [e, 0, 0]);
    plate("roofShade", -hw + 0.03, hw - 0.03, y + 0.08, y + 0.2, 0.004);
    plate("roofShade", -hw + 0.06, hw - 0.06, y + 0.2, y + 0.23, 0.004);
    for (let i = 0; i < 6; i++) { const a = -hw + 0.06 + i * ((2 * hw - 0.14) / 5); plate("roofGear", a, a + 0.018, y + 0.082, y + 0.226, 0.008); }
    // its feet: a cross bar with a gap under it
    block(m, "roofGear", x - e * 0.09 - 0.02, x - e * 0.09 + 0.02, y - 0.05, y + 0.06, z - hw + 0.02, z + hw - 0.02);
  }
}

/** Ventilators, the raised radiator with a hood each side of it, an upright pipe behind either cab, the horns. */
function roof(m: MeshBuilder): void {
  m.scope("ventilators", () => {
    for (const [i, s] of [2.83, 5.44, 8.08, 9.87, 12.53, 14.25].entries()) m.scope(`ventilator ${i + 1}`, () => ventilator(m, s, 0, 3.585, 0.63, 0.25));
  });
  m.scope("radiator", () => {
    // flat panels over the cooler, the roof beside them sunk and dark
    block(m, "roofGear", X(18.5), X(16.1), 3.52, 3.69, -0.52, 0.52);
    for (const s of [16.1, 16.92, 17.74]) block(m, "roof", X(s + 0.77), X(s + 0.03), 3.688, 3.705, -0.49, 0.49);
    for (const k of [-1, 1]) {
      m.slab("roofGear", [[X(18.2), 3.567, k * 0.605], [X(15.75), 3.567, k * 0.605], [X(15.75), 3.475, k * 1.17], [X(18.2), 3.475, k * 1.17]], [0, -0.02, 0]);
      m.scope("side hoods", () => ventilator(m, 17.35, k * 0.82, 3.5, 0.8, 0.22));
      for (const s of [15.9, 18.35]) for (const o of [-0.09, 0.09]) block(m, "roofGear", X(s + o) - 0.012, X(s + o) + 0.012, 3.5, 3.6, ...side(k, 0.84, 0.88));
    }
  });
  for (const s of [1.71, KIHA40_BODY - 1.71])
    m.scope(s < 5 ? "exhaust" : "rear exhaust", () => {
      if (s < 5) m.emit("smoke", [X(s), 4.0, 0], 0.075);
      block(m, "roofGear", X(s) - 0.26, X(s) + 0.26, 3.64, 3.67, -0.22, 0.22);
      for (const a of [-0.22, 0.22]) for (const k of [-0.18, 0.18]) block(m, "roofGear", X(s + a) - 0.02, X(s + a) + 0.02, 3.5, 3.64, k - 0.02, k + 0.02);
      m.loft("roofGear", ngon(10, 0.082, 0, X(s), 0), 3.67, ngon(10, 0.068, 0, X(s), 0), 4.0, true);
      m.prism("roofShade", ngon(10, 0.05, 0, X(s), 0), 3.99, 4.003);
    });
  m.scope("horns", () => {
    for (const e of [-1, 1]) {
      const [x, z] = [e * 9.75, e * 0.52];
      m.prism("roofGear", ngon(8, 0.05, 0, x, z), 3.5, 3.66);
      m.prism("bright", ngon(8, 0.075, 0, x, z), 3.66, 3.72);
    }
  });
}

export function kiha40(params?: ParamValues): MeshBuilder {
  const p = resolveParams(KIHA40_PARAMS, params);
  return kiha40Car(p.livery as Kiha40Livery);
}

/**
 * The KiHa 40 for distant views (lodUnits.ts): the low round roof, the livery's bands, both faces with their
 * forehead and dark windscreens, the side window band, the bogies, the machinery and the end frames.
 */
export function kiha40Lod(params?: ParamValues): MeshBuilder {
  const paint = LIVERIES[resolveParams(KIHA40_PARAMS, params).livery as Kiha40Livery];
  const coarse: Pt[] = [[KIHA40_FOOT, 1.37], [1.75, 1.45], [3.25, 1.45], [3.48, 1.13], [KIHA40_CROWN, 0.3]];
  const top = paint.end.bands[paint.end.bands.length - 1]!;
  const nose = (e: number) => noseEnd({
    ...kiha40CabSpec(e, paint.end, 0), profile: [[KIHA40_FOOT, 0], [3.25, 0.02], [3.48, 0.24], [KIHA40_CROWN, 0.6]], half: coarse, rows: [KIHA40_FOOT, KIHA40_CROWN],
  }, [...paint.end.bands.slice(0, -1), [top[0], KIHA40_CROWN, top[2]]], [{ u: [-1.3, 1.3], y: [2.48, 3.09], mat: LOD_GLASS }]);
  const v: Volume = { ...volume(paint, true), section: [...coarse.map(([y, z]): Pt => [z, y]), ...[...coarse].reverse().map(([y, z]): Pt => [-z, y])] };
  const glass = ROW.map(([a, b]) => ({ x0: X(b), x1: X(a), y0: SILL, y1: HEAD }));
  const body = coachBody([{ v, X: (x) => x - KIHA40_BODY / 2 }], { y0: KIHA40_FOOT, front: nose(1), rear: nose(-1), windows: sideGlass(glass, 0.8) });
  return fitUnit({
    palette: { ...DMU_PALETTE, ...KIHA40_CAB_PALETTE, ...KIHA40_UNDER_PALETTE, ...PALETTE, ...paint.palette },
    bodies: [body],
    parts: [
      ...bogieParts(KIHA40_BOGIES.map((x) => [x - KIHA40_BODY / 2, KIHA40_WHEELBASE / 2 + KIHA40_WHEEL_R + 0.2] as const), KIHA40_FOOT),
      underPart(X(15.3), X(4.9), 0.28, KIHA40_FOOT, 1.22),
      ...[1, -1].map((e) => ({ optional: 30, draw: (m: MeshBuilder) => m.scope("frame", () => {
        const [a, b] = [e * 10.0, e * 10.38].sort((p, q) => p - q) as [number, number];
        lodSideBox(m, paint.end.frame, [[a, 0.35], [b, 0.35], [b, KIHA40_FOOT], [a, KIHA40_FOOT]], -1.28, 1.28);
      }) })),
    ],
  }, 100);
}

export const KIHA40_DESIGNS: ProceduralDesign[] = [
  // JR Hokkaido's re-engined KiHa 40 1700: about 37 t, 243 kW (330 PS), 95 km/h
  { id: "proc-vehicle-jr-kiha40", game: { weight: 37, power: 243, maxspeed: 95, accel: null }, title: "JR KiHa 40", build: kiha40, buildLod: kiha40Lod, params: KIHA40_PARAMS, finishParams: ["livery"], catalog: DMU_CATALOG, references: "jr-kiha40" },
];
