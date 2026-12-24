// The WAG-12B (Alstom Prima T8, Madhepura): two single-cab Bo-Bo sections
// coupled back to back, each a section of an articulated vehicle (articulate,
// tramKit.ts) hinged at the coupling plane between them, the gap covered by the
// narrow bellows duct the photographs show. The rear section is the front one
// turned about the coupling plane, so everything is point-symmetric.
//
// What names it: the upright blue face under a windscreen raked half a metre
// back, one stone guard over both screens, the black mask with its vee-shaped
// foot, the trapezoid lamp panel with the class on its left and the number on
// its right, the black lamp pods wrapped round the corners; the upright plough
// right across the front with its deep vee notch behind buffers and coupler,
// closed to the frame by drilled side plates; the light-blue bands and chevrons
// on the long blue sides, "Bharatiya Rail" on one and "INDIAN RAILWAYS" on the
// other; bogies hung on a deep dished cradle with two round holes.
//
// Measured by camera fits (mean error 1.3 px) on the photographs of
// assets/ir-wag12b/ (SOURCES.md): 60051 three-quarter (the unit drawn), 60185
// from the side, 60222 head-on (142 px/m), 60227 at the joint; figures from the
// class's published data (38.4 m over couplers, 3.215 m wide, pivots 10.2 m,
// bogie wheelbase 2.6 m, wheels 1,250 mm, pantographs 9.0 m apart).
// See docs/models/india-trains.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c, insulator, kinks, lerpTable, onEnd, onSide, rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place, type ShellSpec } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import type { Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { articulate } from "./tramKit.ts";
import { bharatiyaRail, boldText } from "./inWag12bText.ts";
import { fitLod, lodBogie, lodRoofBox, lodSideBox, type LodPart, type LodShell } from "./lodKit.ts";

// --- measures (m), section 0: the front section, its cab at +x -------------------------

/** Half the length over the couplers (38.4 m). */
const HALF = 19.2;
/** The face; the buffer heads stand 0.29 m proud of it, the coupler 0.52 m. */
const N = 18.68;
/** The inner end: the bodies stand 1.0 m apart. */
const XI = 0.5;
/** Where the machine room's roof and bands stop at the cab. */
const CAB = 15.78;
/** The coupling's height at the joint, and that of the buffers. */
const HINGE_Y = 1.105;
const BUFFER_Y = 1.07;
const W = 1.6;
/** The frame's foot, its light ledge, the blue's foot, the light band's top. */
const Y0 = 1.17, LEDGE = 1.55, BLUE = 1.62, FOOT = 1.81;
/** The windscreen mask's foot, where the rake starts. */
const MASK = 2.74;
/** The dark field's top on the machine room, the black gutter over the light band. */
const FIELD = 3.45, GUTTER = 3.62;
/** The mask's head on the face and on the cab side, the brow's upper edge. */
const HEAD = 3.7, SIDE_HEAD = 3.65, BROW = 3.76;
/** The machine room's roof and the cab's plateau. */
const ROOF = 3.93, CROWN = 4.05;
const HW: ReadonlyArray<readonly [number, number]> = [[Y0, W], [BROW, W], [CROWN, 0.67]];
/** The face's centre line [y, x]: upright, the windscreen raked 0.46 m, the brow back to the plateau. */
const TIP: ReadonlyArray<readonly [number, number]> = [[Y0, N], [MASK, N], [HEAD, N - 0.46], [BROW, N - 0.47], [CROWN, N - 0.8]];
/** The corners' setback behind the face. */
const SETBACK: ReadonlyArray<readonly [number, number]> = [[Y0, 0.25], [MASK, 0.25], [HEAD, 0.34], [BROW, 0.34], [CROWN, 0.1]];
/** The face in plan: flat to 1.28 m, then a rounded corner. */
function endPlan(y: number, w: number): ReadonlyArray<readonly [number, number]> {
  const s = lerpTable(SETBACK, y);
  return [[0, 0], [w * 0.8, s * 0.12], [w * 0.9, s * 0.28], [w * 0.97, s * 0.6], [w, s]];
}
/** Bogie centres 10.2 m apart, axles 2.6 m apart, wheels 1,250 mm. */
const MID = 9.55;
const PIVOT = 5.1, HALF_BASE = 1.3, WHEEL_R = 0.625;
/** Pantograph shoe centres 9.0 m apart: 4.5 m from the coupling plane. */
const PANTO_X = 4.5;

// --- livery ---------------------------------------------------------------------------------

interface Livery { title: string; number: string; railway: string; shed: string; body: string; face: string; light: string }

/**
 * The key is stored in saved maps: never rename it. Every photographed unit
 * wears the blue scheme; this is 60051, photographed at Samalkot: a bright blue
 * side hardly darker than the face, the lighter bands and chevrons. The single
 * livery is not a parameter, so its title is not exported.
 */
const LIVERIES: Record<string, Livery> = {
  greyRed: { title: "IR blue", number: "60051", railway: "N.RLY", shed: "SRE", body: "#4097ec", face: "#3ba0f0", light: "#5fbcf8" },
};

export const WAG12B_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const livery = (v?: ParamValues): Livery => LIVERIES[resolveParams(WAG12B_PARAMS, v).livery!]!;

function palette(l: Livery): Record<string, MaterialSpec> {
  return {
    ...KIT_PALETTE,
    body: c(l.body, 0.45), face: c(l.face, 0.45), light: c(l.light, 0.45), inner: c("#2f86cf", 0.5),
    roof: { color: "#5b5d5f", roughness: 0.8 }, roofLight: { color: "#8d8d8a", roughness: 0.8 }, gutter: c("#26282a", 0.7),
    frame: c("#46484a", 0.7), ledge: c("#9c9f9f", 0.6), mask: c("#26272a", 0.5), seam: c("#164a80", 0.6), hatch: c("#303235", 0.8),
    ac: c("#d6d3c8", 0.6), bellows: c("#1b1c1e", 0.9), guard: c("#74787c", 0.5), rail: c("#aeb3b7", 0.4),
    saffron: c("#ee7a28"), green: c("#138a36"), navy: c("#1d2b7a"), jumper: c("#a4452f", 0.6), busbar: c("#d0d2cd", 0.5),
    cradle: c("#75685a", 0.85), gear: c("#2e3032", 0.85), gearLight: c("#55585a", 0.8), cabinet: c("#6d7376", 0.6), ochre: c("#b98f4e", 0.7),
    coil: c("#4b4a47", 0.7), insulator: c("#8b8175", 0.5), head: c("#404347", 0.6), iron: c("#4d4740", 0.7),
  };
}

const CAB_SIDE: Band[] = [[Y0, LEDGE, "frame"], [LEDGE, BLUE, "ledge"], [BLUE, FOOT, "light"], [FOOT, SIDE_HEAD, "body"], [SIDE_HEAD, 9, "light"]];
const SIDE: Band[] = [[Y0, LEDGE, "frame"], [LEDGE, BLUE, "ledge"], [BLUE, FOOT, "light"], [FOOT, FIELD, "body"], [FIELD, GUTTER, "light"], [GUTTER, BROW, "gutter"], [BROW, 9, "roof"]];
const END: Band[] = [[Y0, BLUE, "mask"], [BLUE, MASK, "face"], [MASK, HEAD, "mask"], [HEAD, 9, "face"]];
const INNER: Band[] = [[Y0, BLUE, "frame"], [BLUE, GUTTER, "inner"], [GUTTER, BROW, "gutter"], [BROW, 9, "roof"]];

const VB = kinks(TIP, HW);
/** The placement spec of the cab end and the sides (its rear end is never drawn from it). */
const SP: ShellSpec = {
  heights: VB,
  tip: (y) => lerpTable(TIP, y),
  hw: (y) => lerpTable(HW, y),
  endPlan: (y) => endPlan(y, lerpTable(HW, y)),
  side: SIDE, end: END, corner: "end", roof: "roof",
};

// --- the shell ------------------------------------------------------------------------------

type Region = "end" | "cab side" | "side" | "inner";
const PAINT: Record<Region, readonly Band[]> = { end: END, "cab side": CAB_SIDE, side: SIDE, inner: INNER };

/** The section's ring at height y, from the face's centre by its -z corner and the inner end to the +z corner; each point's region is that of the edge it starts. */
function ring(y: number): Array<{ x: number; z: number; region: Region }> {
  const tip = lerpTable(TIP, y), w = lerpTable(HW, y);
  const plan = endPlan(y, w);
  const out: Array<{ x: number; z: number; region: Region }> = [];
  const n = plan.length - 1;
  for (let i = 0; i <= n; i++) out.push({ x: tip - plan[i]![1], z: -plan[i]![0], region: i === n ? "cab side" : "end" });
  out.push({ x: CAB, z: -w, region: "side" }, { x: XI, z: -w, region: "inner" }, { x: XI, z: w, region: "side" }, { x: CAB, z: w, region: "cab side" });
  for (let i = n; i >= 1; i--) out.push({ x: tip - plan[i]![1], z: plan[i]![0], region: "end" });
  return out;
}

const bandAt = (bands: readonly Band[], y: number): string => (bands.find(([a, b]) => y >= a && y < b) ?? bands[bands.length - 1]!)[2];

/** The body up to the brow as one closed skin, each region in its bands; over it the machine room's low roof and the cab's hipped one. */
function shell(m: MeshBuilder): void {
  const hs = new Set<number>(VB.filter((h) => h <= BROW));
  for (const bands of [SIDE, CAB_SIDE, END, INNER]) for (const [a, b] of bands) for (const h of [a, b]) if (h > Y0 && h < BROW) hs.add(h);
  const heights = [...hs].sort((a, b) => a - b);
  for (let i = 1; i < heights.length; i++) {
    const [ya, yb] = [heights[i - 1]!, heights[i]!];
    const [lo, hi] = [ring(ya), ring(yb)];
    for (let j = 0; j < lo.length; j++) {
      const k = (j + 1) % lo.length;
      const reg = lo[j]!.region;
      const mat = bandAt(PAINT[reg], (ya + yb) / 2);
      const a: Vec3 = [lo[j]!.x, ya, lo[j]!.z], b: Vec3 = [lo[k]!.x, ya, lo[k]!.z], q: Vec3 = [hi[k]!.x, yb, hi[k]!.z], d: Vec3 = [hi[j]!.x, yb, hi[j]!.z];
      const n: Vec3 = [-(b[2] - a[2]), 0, b[0] - a[0]];
      m.scope(`${reg} ${a[2] + b[2] > 0 ? "right" : "left"}`, () => m.facets(mat, [a, b, q, a, q, d], n));
    }
  }
  m.cap("underframe", ring(Y0).map((p) => [p.x, p.z] as [number, number]), Y0, false);
  m.scope("roof", () => {
    const sec = (w: number): Ring => [[CAB + 0.03, w], [CAB + 0.03, -w], [XI, -w], [XI, w]];
    m.loft("roof", sec(W), BROW, sec(1.0), ROOF);
  });
  m.scope("cab roof", () => {
    const cabRing = (y: number): Ring => {
      const tip = lerpTable(TIP, y), w = lerpTable(HW, y), plan = endPlan(y, w);
      const front = plan.map(([z, s]): [number, number] => [tip - s, z]);
      const right = front.slice(1);
      right.reverse();
      return [...right, ...front.map(([x, z]): [number, number] => [x, -z]), [CAB, -w], [CAB, w]];
    };
    m.loft("face", cabRing(BROW), BROW, cabRing(CROWN), CROWN);
  });
}

// --- skin helpers ------------------------------------------------------------------------------

/** A framed window: frame, glass. */
function windowOn(m: MeshBuilder, at: Place, n: Vec3, poly: Ring, inner: Ring, uB: readonly number[] = []): void {
  m.scope("frame", () => surfacePanel(m, "rubber", at, n, poly, -0.01, 0.012, uB, VB));
  m.scope("glass", () => surfacePanel(m, "glass", at, n, inner, -0.005, 0.02, uB, VB));
}

/** The face's plan corners at every height an item spans: where its panels must break. */
const uBreaks = (y: readonly [number, number]): number[] =>
  [...new Set([y[0], y[1], ...VB.filter((h) => h > y[0] && h < y[1])].flatMap((h) => SP.endPlan(h).map(([z]) => z)).flatMap((z) => [z, -z]))].sort((a, b) => a - b);

/** White painted text centred on u, its foot at v, `h` high and `width` wide in strokes `t` thick. */
function text(m: MeshBuilder, at: Place, n: Vec3, s: string, u: number, v: number, h: number, width: number, t: number, flip: boolean): void {
  surfaceDecal(m, "white", at, n, boldText(s, u, v, h, width, t, flip), 0.006);
}

// --- the sides --------------------------------------------------------------------------------

/** One side (sd +1 right) of the front section. The right one names the railway in Hindi, its louvre and hatch at the inner end; the left one in English, its hatch at the cab. */
function sideSkin(m: MeshBuilder, sd: number, l: Livery): void {
  const at = onSide(SP, sd);
  const n: Vec3 = [0, 0, sd];
  const tipY = 2.63;
  const panel = (mat: string, poly: Ring, d0: number, d1: number) => surfacePanel(m, mat, at, n, poly, d0, d1, [], VB);
  // the inner end's light-blue arrow and the chevron
  m.scope("arrow", () => panel("light", [[XI, FOOT], [XI + 0.08, FOOT], [1.1, tipY], [XI + 0.08, FIELD], [XI, FIELD]], 0, 0.003));
  m.scope("chevron", () => surfaceDecal(m, "light", at, n, [[[2.27, FOOT], [3.04, FOOT], [3.77, tipY], [2.95, tipY]], [[2.95, tipY], [3.77, tipY], [3.04, FIELD], [2.27, FIELD]]], 0.003));
  if (sd > 0)
    m.scope("louvre", () => {
      panel("hatch", rect(1.42, 2.56, 2.1, 3.26), -0.006, 0.014);
      surfaceDecal(m, "slat", at, n, Array.from({ length: 9 }, (_, i) => rect(1.5 + i * 0.06, 2.63, 1.525 + i * 0.06, 3.19)), 0.017);
    });
  const [h0, h1] = sd > 0 ? [4.6, 5.78] : [13.34, 14.52];
  m.scope("hatch", () => {
    panel("mask", rect(h0, 1.7, h1, 3.43), -0.004, 0.012);
    panel("hatch", rect(h0 + 0.06, 1.77, h1 - 0.06, 3.36), 0, 0.015);
    surfaceDecal(m, "mask", at, n, Array.from({ length: 12 }, (_, i) => rect(h0 + 0.09, 1.84 + i * 0.128, h1 - 0.09, 1.88 + i * 0.128)), 0.018);
  });
  // the cab: the black mask with its curved rear corner over the door and the side window
  const wallEnd = (y: number) => lerpTable(TIP, y) - lerpTable(SETBACK, y);
  m.scope("cab mask", () => panel("mask", [[15.81, SIDE_HEAD], [15.87, 3.4], [15.98, 3.17], [16.13, 2.95], [16.33, 2.8], [16.55, MASK], [wallEnd(MASK), MASK], [wallEnd(SIDE_HEAD), SIDE_HEAD]], 0, 0.003));
  const [d0, d1] = [16.5, 17.26];
  m.scope("cab door", () => {
    surfaceDecal(m, "seam", at, n, [rect(d0, 1.7, d1, 1.722), rect(d0, 1.722, d0 + 0.022, MASK), rect(d1 - 0.022, 1.722, d1, MASK)], 0.007);
    surfaceDecal(m, "gearLight", at, n, [rect(d0, MASK, d0 + 0.022, 3.482), rect(d1 - 0.022, MASK, d1, 3.482), rect(d0 + 0.022, 3.46, d1 - 0.022, 3.482)], 0.007);
    windowOn(m, at, n, roundRect(16.6, 17.08, 2.92, 3.43, 0.12), roundRect(16.65, 17.03, 2.97, 3.38, 0.09));
    for (const y of [1.88, 2.5]) block(m, "rail", 17.04, 17.24, y, y + 0.05, ...side(sd, W - 0.01, W + 0.035));
  });
  m.scope("cab window", () => windowOn(m, at, n, roundRect(17.32, 17.86, 2.86, 3.46, 0.05), roundRect(17.37, 17.81, 2.91, 3.41, 0.03)));
  m.scope("mirror", () => block(m, "rubber", 17.89, 18.02, 2.98, 3.32, ...side(sd, W - 0.01, W + 0.044)));
  m.scope("handrails", () => {
    for (const hx of [16.35, 17.17]) {
      m.prism("rail", ngon(6, 0.018, 0, hx, sd * (W + 0.026)), 1.24, 3.17);
      for (const y of [1.3, 3.1]) block(m, "rail", hx - 0.014, hx + 0.014, y, y + 0.03, ...side(sd, W - 0.01, W + 0.02));
    }
    // the upright grab recess behind the corner
    panel("seam", rect(18.19, 1.68, 18.28, 2.6), 0, 0.006);
    m.prism("rail", ngon(5, 0.014, 0, 18.235, sd * (W + 0.02)), 1.76, 2.52);
  });
  // the frame's stops, the step cut into it and the lifting marks
  m.scope("frame fittings", () => {
    for (const x of [1.05, 4.6, 7.6, 11.3, 14.2, 17.45]) block(m, "gear", x - 0.05, x + 0.05, 1.24, 1.53, ...side(sd, W - 0.01, W + 0.03));
    surfaceDecal(m, "mask", at, n, [rect(16.56, 1.24, 16.96, 1.46)], 0.004);
    for (const x of [0.8, 3.95, 15.2, 18.1])
      surfaceDecal(m, "white", at, n, [rect(x - 0.02, 1.33, x + 0.02, 1.42), [[x - 0.06, 1.42], [x + 0.06, 1.42], [x, 1.51]], rect(x - 0.07, 1.26, x + 0.07, 1.295)], 0.004);
  });
  // the railway's name and the number, white on the blue
  const xt = sd > 0 ? 8.5 : 9.5;
  m.scope("railway name", () => {
    if (sd > 0) surfaceDecal(m, "white", at, n, bharatiyaRail(xt, 3.13, 0.47), 0.0045);
    else text(m, at, n, "INDIAN RAILWAYS", xt, 2.68, 0.45, 4.9, 0.09, true);
  });
  m.scope("number", () => text(m, at, n, l.number, xt, 1.93, 0.34, 1.3, 0.055, sd < 0));
}

// --- the cab end ------------------------------------------------------------------------------

function cabEnd(m: MeshBuilder, l: Livery): void {
  const at = onEnd(SP, 1);
  const n: Vec3 = [1, 0, 0];
  const panel = (mat: string, poly: Ring, d0: number, d1: number, y: readonly [number, number]) => surfacePanel(m, mat, at, n, poly, d0, d1, uBreaks(y), VB);
  // the mask's vee-shaped foot
  m.scope("mask", () => panel("mask", [[-W, MASK], [-0.36, 2.38], [0.36, 2.38], [W, MASK]], 0, 0.004, [2.38, MASK]));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "windscreen left" : "windscreen right", () => {
      const [z0, z1] = side(s, 0.12, 1.2);
      const [a, b] = [Math.min(z0, z1), Math.max(z0, z1)];
      windowOn(m, at, n, roundRect(a, b, 2.8, 3.6, 0.04, 1), roundRect(a + 0.04, b - 0.04, 2.84, 3.56, 0.03, 1), uBreaks([2.8, 3.6]));
    });
  // one stone guard of upright bars over both screens, standing off the glass on stays
  m.scope("guard", () => {
    const [y0, y1, zg] = [2.79, 3.68, 1.3];
    const G = (z: number, y: number, d = 0.09): Vec3 => [lerpTable(TIP, y) + d, y, z];
    for (let i = 0; i <= 36; i++) {
      const z = -zg + (2 * zg * i) / 36;
      m.rod("guard", G(z, y0), G(z, y1), i === 0 || i === 36 ? 0.016 : 0.009, 3, false);
    }
    for (const y of [y0, y1]) m.rod("guard", G(-zg - 0.015, y), G(zg + 0.015, y), 0.018, 4);
    for (const s of [-1, 1]) for (const y of [2.98, 3.4]) m.rod("rubber", [lerpTable(TIP, y) - 0.05, y, s * (zg + 0.08)], G(s * zg, y), 0.02, 4);
    for (const y of [2.76, 3.69]) block(m, "rubber", lerpTable(TIP, y) - 0.03, lerpTable(TIP, y) + 0.13, y - 0.05, y + 0.05, -0.07, 0.07);
  });
  m.scope("wipers", () => {
    for (const z of [0.55, -0.58]) {
      panel("gear", rect(z - 0.15, 2.6, z + 0.15, 2.69), 0, 0.012, [2.6, 2.69]);
      m.rod("rubber", [N + 0.03, 2.66, z], [lerpTable(TIP, 3.12) + 0.045, 3.12, z - 0.4], 0.022, 4);
      m.rod("rubber", [lerpTable(TIP, 2.86) + 0.045, 2.86, z - 0.4], [lerpTable(TIP, 3.38) + 0.045, 3.38, z - 0.4], 0.012, 4);
    }
  });
  // the trapezoid lamp panel, seamed in black, its two lamps
  m.scope("lamp panel", () => {
    panel("seam", [[-0.3, BLUE], [0.3, BLUE], [0.365, 2.38], [-0.365, 2.38]], 0, 0.006, [BLUE, 2.38]);
    panel("face", [[-0.285, BLUE + 0.01], [0.285, BLUE + 0.01], [0.313, 1.915], [-0.313, 1.915]], 0, 0.012, [BLUE, 1.92]);
    panel("face", [[-0.315, 1.935], [0.315, 1.935], [0.35, 2.366], [-0.35, 2.366]], 0, 0.012, [1.93, 2.36]);
    for (const z of [-0.13, 0.13])
      m.scope(z > 0 ? "headlamp left" : "headlamp right", () => {
        panel("rubber", ngon(12, 0.108, 0, z, 2.17), 0.005, 0.03, [2.06, 2.28]);
        panel("gearLight", ngon(12, 0.088, 0, z, 2.17), 0.01, 0.034, [2.08, 2.26]);
        panel("lampHead", ngon(12, 0.05, 0, z, 2.17), 0.012, 0.038, [2.12, 2.22]);
      });
  });
  // the maker's plain ring over it
  m.scope("ring", () => {
    const q = (r: number): Ring => ngon(14, r, 0, 0, 2.56);
    const [o, i] = [q(0.1), q(0.066)];
    surfaceDecal(m, "white", at, n, o.map((p, k) => [p, o[(k + 1) % 14]!, i[(k + 1) % 14]!, i[k]!]), 0.007);
  });
  // the black lamp pods wrapped round the corners, sloping down toward the middle
  for (const s of [-1, 1])
    m.scope(s > 0 ? "lamp pod left" : "lamp pod right", () => {
      const Z = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([z, y]): [number, number] => [s * z, y]);
      panel("mask", Z([[0.91, BLUE], [W, BLUE], [W, 2.02], [1.04, 1.92], [0.96, 1.87]]), 0, 0.004, [BLUE, 2.02]);
      panel("gear", Z([[1.0, 1.65], [1.42, 1.65], [1.42, 1.9], [1.07, 1.86], [1.0, 1.82]]), 0.003, 0.02, [1.65, 1.9]);
      panel("rubber", ngon(10, 0.075, 0, s * 1.29, 1.765), 0.015, 0.034, [1.69, 1.84]);
      panel("lampHead", ngon(10, 0.05, 0, s * 1.29, 1.765), 0.02, 0.04, [1.71, 1.82]);
      panel("lampRed", ngon(10, 0.038, 0, s * 1.11, 1.765), 0.015, 0.034, [1.71, 1.82]);
    });
  // the slanting handrails under the mask, standing off the face
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      m.rod("rail", [N + 0.07, 2.62, s * 1.3], [N + 0.07, 2.34, s * 0.44], 0.02, 5);
      m.rod("rail", [N - 0.03, 2.62, s * 1.28], [N + 0.08, 2.62, s * 1.28], 0.02, 4);
      m.rod("rail", [N - 0.01, 2.345, s * 0.45], [N + 0.08, 2.345, s * 0.45], 0.02, 4);
    }
  });
  m.scope("flag", () => {
    const [z0, z1, y0, y1] = [0.81, 1.25, 2.135, 2.435];
    const h = (y1 - y0) / 3;
    (["green", "white", "saffron"] as const).forEach((mat, i) => panel(mat, rect(z0, y0 + i * h, z1, y0 + (i + 1) * h), 0, 0.005, [y0, y1]));
    panel("navy", ngon(8, 0.04, 0, (z0 + z1) / 2, (y0 + y1) / 2), 0.003, 0.007, [y0, y1]);
  });
  m.scope("railway", () => text(m, at, n, l.railway, 1.07, 1.99, 0.085, 0.3, 0.017, true));
  m.scope("shed", () => text(m, at, n, l.shed, -1.16, 1.99, 0.085, 0.19, 0.017, true));
  m.scope("class", () => {
    text(m, at, n, "WAG", 0.665, 1.65, 0.135, 0.4, 0.028, true);
    text(m, at, n, "12B", 0.388, 1.65, 0.075, 0.125, 0.013, true);
  });
  m.scope("number", () => text(m, at, n, l.number, -0.615, 1.65, 0.135, 0.49, 0.027, true));
}

/** Under the face: step boards, buffers, the knuckle coupler with its hoses, and the plough. */
function frontGear(m: MeshBuilder): void {
  m.scope("step boards", () => {
    for (const s of [-1, 1]) {
      block(m, "gear", N - 0.01, N + 0.17, 1.44, 1.48, ...side(s, 0.36, 1.32));
      // the grab hoop over the board
      const hoop = (a: Vec3, b: Vec3) => m.rod("gear", a, b, 0.014, 4);
      hoop([N + 0.12, 1.47, s * 1.02], [N + 0.12, 1.66, s * 1.02]);
      hoop([N + 0.12, 1.47, s * 1.2], [N + 0.12, 1.66, s * 1.2]);
      hoop([N + 0.12, 1.66, s * 1.01], [N + 0.12, 1.66, s * 1.21]);
    }
  });
  // the black headstock behind buffers and coupler, down to the plough's notch
  m.scope("headstock", () => block(m, "gear", N - 0.45, N - 0.06, 0.55, Y0 + 0.01, -1.4, 1.4));
  m.scope("buffers", () => {
    for (const z of [-0.978, 0.978])
      m.scope(z > 0 ? "right" : "left", () => {
        const cyl = (mat: string, r: number, k: number, a: number, b: number) => { const q = ngon(k, r, 0, z, BUFFER_Y); m.sweep(mat, "x", q, a, q, b); };
        cyl("mask", 0.17, 12, N - 0.1, N + 0.13);
        cyl("steel", 0.11, 10, N + 0.12, N + 0.24);
        m.scope("head", () => cyl("head", 0.23, 20, N + 0.23, N + 0.29));
      });
  });
  m.scope("coupler", () => {
    block(m, "gear", N - 0.05, N + 0.06, 0.82, 1.3, -0.3, 0.3);
    block(m, "iron", N + 0.05, N + 0.27, 0.95, 1.19, -0.12, 0.12);
    block(m, "iron", N + 0.26, HALF - 0.04, 0.89, 1.25, 0.0, 0.24);
    block(m, "head", N + 0.25, HALF - 0.12, 0.91, 1.23, -0.22, 0.01);
    block(m, "head", HALF - 0.13, HALF, 0.92, 1.22, -0.22, -0.12);
    m.rod("iron", [N + 0.2, 1.18, 0.02], [N + 0.2, 1.5, 0.02], 0.02, 5);
    m.rod("iron", [N + 0.1, 1.38, -0.28], [N + 0.1, 1.38, 0.28], 0.016, 4);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      const p: Vec3[] = [[N - 0.07, 1.12, s * 0.42], [N + 0.14, 1.02, s * 0.46], [N + 0.17, 0.8, s * 0.42], [N + 0.14, 0.68, s * 0.28], [N + 0.1, 0.64, s * 0.12]];
      for (let i = 1; i < p.length; i++) m.rod("rubber", p[i - 1]!, p[i]!, 0.03, 5);
      const q: Vec3[] = [[N - 0.07, 1.1, s * 0.58], [N + 0.12, 0.98, s * 0.6], [N + 0.14, 0.84, s * 0.68], [N + 0.07, 0.82, s * 0.84]];
      for (let i = 1; i < q.length; i++) m.rod("rubber", q[i - 1]!, q[i]!, 0.022, 4);
      block(m, "ledge", N + 0.0, N + 0.13, 1.1, 1.14, ...side(s, 0.54, 0.66));
    }
  });
  // the upright plough: ears up to the frame at the corners, the vee notch, the cut lower corners
  m.scope("plough", () => {
    const o: Ring = [[-1.52, 0.33], [-1.23, 0.155], [1.23, 0.155], [1.52, 0.33], [1.52, 1.18], [1.34, 1.18], [1.29, 0.93], [0, 0.64], [-1.29, 0.93], [-1.34, 1.18], [-1.52, 1.18]];
    surfacePanel(m, "face", (u, v, d) => [N + 0.04 + d, v, u], [1, 0, 0], o, -0.03, 0);
    surfacePanel(m, "gear", (u, v, d) => [N + 0.01 - d, v, u], [-1, 0, 0], o, 0, 0.002);
    for (const s of [-1, 1])
      m.scope(s > 0 ? "side plate right" : "side plate left", () => {
        block(m, "face", N - 0.29, N + 0.015, 0.33, 1.18, ...side(s, 1.49, 1.52));
        surfaceDecal(m, "mask", (u, v, d) => [u, v, s * (1.52 + d)], [0, 0, s], [roundRect(N - 0.2, N - 0.08, 0.42, 0.56, 0.05, 2), roundRect(N - 0.2, N - 0.08, 0.78, 0.92, 0.05, 2)], 0.004);
        // the stay back to the frame
        m.rod("gear", [N - 0.02, 0.4, s * 1.1], [N - 0.85, Y0 + 0.01, s * 1.1], 0.035, 5);
      });
  });
}

// --- the roof ---------------------------------------------------------------------------------

function roof(m: MeshBuilder, raised: boolean): void {
  m.scope("roof hatches", () => {
    for (const [a, b] of [[7.6, 10.2], [10.3, 12.9], [13.0, 15.6]] as const) {
      const sec = (w: number, k: number): Ring => [[b - k, w], [b - k, -w], [a + k, -w], [a + k, w]];
      m.loft("roofLight", sec(0.96, 0), ROOF - 0.01, sec(0.9, 0.04), ROOF + 0.06);
      for (const f of [0.33, 0.67]) block(m, "roof", a + (b - a) * f - 0.02, a + (b - a) * f + 0.02, ROOF + 0.05, ROOF + 0.085, -0.88, 0.88);
    }
  });
  m.scope("air conditioning", () => {
    const [x0, x1, w, top] = [16.03, 17.58, 0.73, 4.25];
    block(m, "ac", x0, x1, CROWN - 0.01, top, -w, w);
    block(m, "ac", x0 - 0.02, x1 + 0.02, top - 0.001, top + 0.02, -w - 0.02, w + 0.02);
    for (const s of [-1, 1]) {
      const on: Place = (u, v, d) => [u, v, s * (w + d)];
      surfaceDecal(m, "louvre", on, [0, 0, s], [rect(x0 + 0.1, 4.08, x0 + 0.68, 4.23)], 0.004);
      surfaceDecal(m, "ac", on, [0, 0, s], [4.11, 4.145, 4.18].map((y) => rect(x0 + 0.1, y, x0 + 0.68, y + 0.014)), 0.007);
      surfaceDecal(m, "busbar", on, [0, 0, s], [rect(x0 + 0.85, 4.1, x0 + 1.2, 4.22)], 0.004);
    }
  });
  // two horns ahead of it, the large one on the left of the pair
  m.scope("horns", () => {
    for (const [z, r] of [[-0.1, 0.13], [-0.47, 0.085]] as const) {
      const y = 4.17;
      const Q = (k: number): Ring => ngon(12, k, 0, z, y);
      m.sweep("mask", "x", Q(r * 0.6), 17.6, Q(r * 0.7), 17.78);
      m.sweep("mask", "x", Q(r * 0.7), 17.78, Q(r), 17.94);
      surfaceDecal(m, "gearLight", (u, v, d) => [17.94 + d, v, u], [1, 0, 0], [ngon(10, r * 0.55, 0, z, y)], 0.004);
      block(m, "mask", 17.64, 17.78, CROWN - 0.01, y, z - 0.05, z + 0.05);
    }
  });
  m.scope("pantograph", () => singleArm(m, { xc: PANTO_X, roofY: ROOF, baseY: ROOF + 0.2, h: 1, raised }));
  m.scope("roof gear", () => {
    // the main circuit breaker and its arrester behind the pantograph
    m.scope("circuit breaker", () => {
      m.prism("gearLight", ngon(8, 0.16, Math.PI / 8, 6.6, -0.4), ROOF - 0.01, ROOF + 0.16);
      m.prism("insulator", ngon(8, 0.09, 0, 6.6, -0.4), ROOF + 0.16, ROOF + 0.46);
      m.prism("gearLight", ngon(8, 0.1, 0, 6.6, -0.4), ROOF + 0.46, ROOF + 0.54);
      block(m, "gearLight", 6.9, 7.4, ROOF - 0.01, ROOF + 0.2, -0.7, 0.1);
    });
    // the white bus bars on their posts, and half the coiled jumper over the joint
    const y = ROOF + 0.36;
    for (const [x, z] of [[0.75, 0], [2.3, 0.78], [6.6, 0.78]] as const) m.scope("post insulator", () => insulator(m, x, z, ROOF, y - 0.02));
    m.scope("bus bar", () => {
      const p: Vec3[] = [[0.7, y, 0], [1.1, y, 0.2], [1.4, y - 0.12, 0.45], [1.95, y - 0.12, 0.74], [2.3, y, 0.78], [6.6, y, 0.78], [6.6, ROOF + 0.5, -0.4]];
      for (let i = 1; i < p.length; i++) m.rod("busbar", p[i - 1]!, p[i]!, 0.03, 6);
    });
    m.scope("jumper", () => {
      let q: Vec3 = [0.72, y, 0];
      for (let i = 1; i <= 14; i++) {
        const a = (i * Math.PI) / 2;
        const r: Vec3 = [0.72 - i * 0.047, y - 0.09 + 0.08 * Math.cos(a), 0.08 * Math.sin(a)];
        m.rod("jumper", q, r, 0.016, 4, false);
        q = r;
      }
    });
  });
}

// --- the running gear -------------------------------------------------------------------------

/** The Bo bogie: the axle boxes between coil springs, the deep dished cradle with its two holes between them, the body's springs on it. */
function wagBogie(m: MeshBuilder, xc: number): void {
  m.bogie(() => {
    const K = 20, R = WHEEL_R, ay = R * Math.cos(Math.PI / K);
    for (const e of [-1, 1])
      m.scope("wheelset", () => {
        const x = xc + e * HALF_BASE;
        const axle = ngon(6, 0.09, 0, x, ay);
        m.sweep("steel", "z", axle, -0.9, axle, 0.9, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "steel", ngon(K, R, Math.PI / K, x, ay), side(s, 0.665, 0.8));
          surfaceDecal(m, "wheel", (u, y, d) => [u, y, s * (0.8 + d)], [0, 0, s], [ngon(14, R * 0.84, 0, x, ay)], 0.004);
          m.scope("axle box", () => {
            sweepZ(m, "gearLight", [[x - 0.46, 0.4], [x + 0.46, 0.4], [x + 0.46, 0.49], [x + 0.2, 0.62], [x + 0.2, 0.86], [x - 0.2, 0.86], [x - 0.2, 0.62], [x - 0.46, 0.49]], side(s, 0.98, 1.2));
            sweepZ(m, "iron", ngon(10, 0.15, 0, x, ay), side(s, 1.19, 1.25));
            // the guide arm to the cradle
            sweepZ(m, "gear", [[x - e * 0.2, 0.5], [x - e * 0.78, 0.44], [x - e * 0.78, 0.56], [x - e * 0.2, 0.66]].map(([a, b]): [number, number] => [a!, b!]).sort((p, q) => (Math.atan2(p[1] - 0.54, p[0] - (x - e * 0.5)) - Math.atan2(q[1] - 0.54, q[0] - (x - e * 0.5)))), side(s, 1.0, 1.16));
          });
          m.scope("primary suspension", () => {
            for (const d of [-0.33, 0.33]) {
              for (let k = 0; k < 4; k++) m.prism("coil", ngon(8, 0.105, 0, x + d, s * 1.09), 0.52 + k * 0.105, 0.585 + k * 0.105);
              m.prism("gear", ngon(6, 0.075, 0, x + d, s * 1.09), 0.48, 0.97, false);
            }
            // the upright damper over the box
            m.rod("gearLight", [x + e * 0.08, 0.72, s * 1.3], [x + e * 0.08, 0.98, s * 1.3], 0.05, 6);
            m.rod("steel", [x + e * 0.08, 0.96, s * 1.3], [x + e * 0.08, 1.14, s * 1.3], 0.028, 5);
          });
          m.scope("brake", () => block(m, "gear", x + e * 0.66, x + e * 0.78, 0.36, 0.98, ...side(s, 0.66, 0.84)));
        }
        const motor = ngon(8, 0.32, 0, x - e * 0.52, ay + 0.02);
        m.sweep("gear", "z", motor, -0.62, motor, 0.62);
      });
    m.scope("frame", () => {
      const X = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([u, y]): [number, number] => [xc + u, y]);
      for (const s of [-1, 1]) {
        // the beam over the springs
        block(m, "gear", xc - 1.98, xc + 1.98, 0.95, 1.09, ...side(s, 0.96, 1.2));
        // the cradle: two arms down from the beam to the dished plate, its rim and holes
        const z = side(s, 1.18, 1.36);
        sweepZ(m, "cradle", X([[-0.54, 0.4], [0.54, 0.4], [0.72, 0.6], [0.6, 0.8], [-0.6, 0.8], [-0.72, 0.6]]), z);
        sweepZ(m, "cradle", X([[-0.72, 0.6], [-0.6, 0.8], [-0.95, 1.1], [-1.18, 1.1]]), z);
        sweepZ(m, "cradle", X([[0.72, 0.6], [1.18, 1.1], [0.95, 1.1], [0.6, 0.8]]), z);
        surfaceDecal(m, "mask", (u, v, d) => [xc + u, v, s * (1.36 + d)], [0, 0, s], [-0.3, 0.3].map((u) => ngon(12, 0.14, 0, u, 0.6)), 0.004);
        m.scope("secondary suspension", () => {
          for (const d of [-0.3, 0.3]) for (let k = 0; k < 4; k++) m.prism("coil", ngon(10, 0.15, 0, xc + d, s * 1.26), 0.81 + k * 0.09, 0.865 + k * 0.09);
          for (const d of [-0.3, 0.3]) m.prism("gear", ngon(6, 0.1, 0, xc + d, s * 1.26), 0.79, Y0, false);
        });
      }
      for (const u of [-1.94, 1.94]) block(m, "gear", xc + u - 0.05, xc + u + 0.05, 0.93, 1.07, -1.0, 1.0);
      block(m, "gear", xc - 0.35, xc + 0.35, 0.5, 1.05, -1.19, 1.19);
    });
  });
}

/** What hangs between and beside the bogies: the transformer, a grey cabinet and two ochre boxes a side, hoses and brackets. */
function underframe(m: MeshBuilder): void {
  m.scope("transformer", () => {
    sweepX(m, "gear", [[-1.12, 0.55], [-0.95, 0.36], [0.95, 0.36], [1.12, 0.55], [1.12, Y0 + 0.01], [-1.12, Y0 + 0.01]], 7.2, 12.1);
    for (const x of [7.6, 8.9, 10.9, 11.7]) block(m, "gearLight", x - 0.03, x + 0.03, 0.5, 1.16, -1.17, 1.17);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right cases" : "left cases", () => {
      const on: Place = (u, v, d) => [u, v, s * (1.4 + d)];
      const [c0, b0] = s > 0 ? [9.4, 7.75] : [10.3, 8.35];
      block(m, "cabinet", c0, c0 + 0.88, 0.32, 0.98, ...side(s, 1.1, 1.4));
      block(m, "cabinet", c0 + 0.26, c0 + 0.62, 0.97, 1.1, ...side(s, 1.12, 1.34));
      surfaceDecal(m, "white", on, [0, 0, s], [rect(c0 + 0.52, 0.66, c0 + 0.64, 0.8)], 0.004);
      surfaceDecal(m, "ochre", on, [0, 0, s], [rect(c0 + 0.24, 0.6, c0 + 0.4, 0.76)], 0.004);
      for (const a of [b0, b0 + 0.54]) block(m, "ochre", a, a + 0.42, 0.64, 0.98, ...side(s, 1.1, 1.38));
      block(m, "gear", b0 + 0.04, b0 + 0.9, 0.97, Y0 + 0.01, ...side(s, 1.14, 1.32));
      for (const x of [c0 - 0.16, c0 + 1.02]) block(m, "gearLight", x - 0.05, x + 0.05, 0.84, Y0 + 0.01, ...side(s, 1.12, 1.3));
      // the thick cables sagging from the frame to the bogies
      const hose = (p: ReadonlyArray<readonly [number, number]>) => { for (let i = 1; i < p.length; i++) m.rod("gearLight", [p[i - 1]![0], p[i - 1]![1], s * 1.32], [p[i]![0], p[i]![1], s * 1.32], 0.035, 5); };
      hose([[11.2, 1.18], [11.26, 0.84], [11.6, 0.58], [12.2, 0.42], [12.9, 0.37]]);
      hose([[7.45, 1.18], [7.4, 0.82], [7.2, 0.56], [6.85, 0.42], [6.4, 0.38]]);
      hose([[17.5, 1.18], [17.52, 0.75], [17.35, 0.45], [17.05, 0.36], [16.75, 0.38]]);
      hose([[1.7, 1.18], [1.68, 0.8], [1.85, 0.5], [2.15, 0.38], [2.45, 0.38]]);
      for (const x of [2.0, 6.75, 12.4, 16.95]) block(m, "gearLight", x - 0.07, x + 0.07, 0.86, Y0 + 0.01, ...side(s, 1.2, 1.44));
    });
}
/** A prism of the (z, y) section `q` along x. */
function sweepX(m: MeshBuilder, mat: string, q: Ring, x0: number, x1: number): void {
  m.sweep(mat, "x", q, x0, q, x1);
}

// --- the section ----------------------------------------------------------------------------

/** The front section, its cab at +x; the rear one is the same turned about the coupling plane. */
function section(m: MeshBuilder, l: Livery, raised: boolean): void {
  m.scope("body", () => {
    m.scope("shell", () => shell(m));
    m.scope("underframe", () => underframe(m));
    // the drawbar half to the coupling plane
    m.scope("drawbar", () => block(m, "underframe", 0.03, XI + 0.4, HINGE_Y - 0.1, HINGE_Y + 0.05, -0.14, 0.14));
    m.scope("inner end", () => {
      for (const s of [-1, 1]) {
        block(m, "cabinet", XI - 0.07, XI + 0.01, 2.85, 3.3, ...side(s, 1.15, 1.5));
        block(m, "gear", XI - 0.1, XI + 0.01, 2.2, 2.38, ...side(s, 1.2, 1.5));
        const p: Vec3[] = [[XI - 0.09, 2.25, s * 1.35], [0.36, 1.95, s * 1.35], [0.2, 1.72, s * 1.35], [0.03, 1.66, s * 1.35]];
        for (let i = 1; i < p.length; i++) m.rod("rubber", p[i - 1]!, p[i]!, 0.04, 6);
        block(m, "gearLight", XI - 0.08, XI + 0.01, 1.7, 1.95, ...side(s, 1.3, 1.5));
      }
    });
  });
  m.scope("sides", () => {
    m.scope("right side", () => sideSkin(m, 1, l));
    m.scope("left side", () => sideSkin(m, -1, l));
  });
  m.scope("cab", () => {
    cabEnd(m, l);
    m.scope("lower end", () => frontGear(m));
  });
  m.scope("bogies", () => {
    for (const xc of [MID - PIVOT, MID + PIVOT]) m.scope(xc > MID ? "front bogie" : "rear bogie", () => wagBogie(m, xc));
  });
  m.scope("roof equipment", () => roof(m, raised));
}

/** The bellows duct between the inner ends (z, y). */
const DUCT: Array<[number, number]> = [[-0.3, 1.66], [0.3, 1.66], [0.3, 3.58], [-0.3, 3.58]];

export function irWag12b(v?: ParamValues): MeshBuilder {
  const l = livery(v);
  const m = new MeshBuilder(palette(l));
  articulate({ m }, [
    { x0: XI, x1: HALF, draw: () => m.scope("front section", () => section(m, l, false)) },
    { x0: -HALF, x1: -XI, draw: () => m.scope("rear section", () => m.turned(0, () => section(m, l, true))) },
  ], HINGE_Y, { profile: DUCT, folds: 4, depth: 0.03 }, 8, [0]);
  return m;
}

// --- low level of detail ---------------------------------------------------------------------

/** The two sections for distant views: each body with its cab end and flat inner end, the bogies and the roof boxes (no pantograph). */
export function irWag12bLod(v?: ParamValues): MeshBuilder {
  const l = livery(v);
  const flat = [[Y0, XI], [CROWN, XI]] as const;
  // the sides' mask over the cab door and window
  const cabSide = (e: number) => {
    const [a, b] = [e * 16.0, e * (N - 0.4)].sort((p, q) => p - q) as [number, number];
    return [{ x0: a, x1: b, side: [[Y0, BLUE, "frame"], [BLUE, MASK, "body"], [MASK, SIDE_HEAD, "mask"], [SIDE_HEAD, 9, "light"]] as Band[] }];
  };
  const lodSide: Band[] = [[Y0, BLUE, "frame"], [BLUE, FOOT, "light"], [FOOT, FIELD, "body"], [FIELD, GUTTER, "light"], [GUTTER, 9, "roof"]];
  const shellOf = (e: number, k: number): LodShell => ({
    y0: Y0, hw: HW, roof: "roof", side: lodSide, end: END, section: k,
    ...(e > 0
      ? { front: { tip: TIP, setback: SETBACK }, rear: { tip: flat.map(([y, x]) => [y, x] as const), paint: INNER } }
      : { front: { tip: flat.map(([y, x]) => [y, -x] as const), paint: INNER }, rear: { tip: TIP.map(([y, x]) => [y, -x] as const), setback: SETBACK } }),
    cabs: cabSide(e),
  });
  const parts: LodPart[] = [];
  for (const [e, k] of [[1, 0], [-1, 1]] as const) {
    const X = (x: number) => e * x;
    const sorted = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
    parts.push(
      { section: k, draw: (mm) => mm.scope("running gear", () => { for (const xc of [MID - PIVOT, MID + PIVOT]) lodBogie(mm, X(xc), HALF_BASE + WHEEL_R + 0.2, 1.05); }) },
      { section: k, optional: 40, draw: (mm) => mm.scope("plough", () => { const [a, b] = sorted(X(N - 0.29), X(N + 0.04)); lodSideBox(mm, "face", [[a, 0.16], [b, 0.16], [b, Y0], [a, Y0]], -1.5, 1.5); }) },
      { section: k, optional: 15, draw: (mm) => mm.scope("air conditioning", () => { const [a, b] = sorted(X(16.03), X(17.58)); lodRoofBox(mm, "ac", a, b, 0.73, 0.73, CROWN - 0.01, 4.31); }) },
    );
  }
  return fitLod({
    palette: palette(l), shells: [shellOf(1, 0), shellOf(-1, 1)], parts,
    sections: { pivots: [[0, 0, 0], [0, HINGE_Y, 0]], joints: [{ sections: [0, 1], front: XI, rear: -XI, profile: DUCT }], maxBendDeg: 8 },
  }, 200);
}
