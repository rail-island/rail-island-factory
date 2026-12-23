// The Indian Railways WAP-5 (ABB / Adtranz 1995, then Chittaranjan Locomotive
// Works): a Bo-Bo three-phase passenger locomotive of 18.162 m over the buffers,
// 16.88 m over the headstocks, 3.142 m wide, on Henschel Flexifloat bogies of
// 2.8 m wheelbase at 10.2 m centres, 1.092 m wheels, with two single-arm
// pantographs. Drawn as the later CLW units run (30164 photographed): the
// aerodynamic cab 1 at +x - a short upright lower nose, the windscreens raked
// far back under the white bonnet, the cab side window raked with them - and the
// flat cab 2 at -x, its face leaning back a little above the waist and meeting a
// grey roof chamfer. Both windscreens behind their wire guards, the twin
// headlight and the white-over-red marker lamps in the upper stripe, the roof
// pod with its headlight and horns over each face. One machine-room window a
// side, diagonally opposite. The body's own asymmetric shell (the box locomotive
// kit's loft, boxLocoKit.ts / czElectricKit.ts, draws two equal ends) and its
// own low level of detail. docs/models/india-trains.md; assets/ir-wap5/.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamValues } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { bandAt, tubeX, type Band } from "./cd163.ts";
import {
  KIT_PALETTE, c, kinks, lerpTable, onEnd, rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ,
  type Place, type ShellSpec,
} from "./czElectricKit.ts";
import { fitLod, lodBogie, lodRoofBox, lodSideBox, windowBands, type LodPart, type Table as LodTable } from "./lodKit.ts";
import { liveryParams } from "./frLocos.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { BHARATIYA, GHAZIABAD, RAIL, devanagari } from "./inWap5Text.ts";
import type { WorldLoco } from "./worldLocoKit.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Span = readonly [number, number];

// --- measures (m; published figures, the rest read through the fitted cameras) ----------------

const HALF = 18.162 / 2; // over the buffers
const N = 16.88 / 2; // the headstocks: the faces' foot
const W = 3.142 / 2;
const Y0 = 1.29; // the body's bottom edge
const SIDE_TOP = 3.36; // the upright side's head; the gutter rail above it to EAVE
const EAVE = 3.53;
const ROOF = 3.93; // the roof's flat crown (4.237 m over the folded pantographs)
const BOGIE_X = 5.1, HALF_BASE = 1.4, WHEEL_R = 0.546;
const PANTO_X = 4.6;
const BUFFER_Y = 1.105, BUFFER_Z = 0.978; // the Indian broad gauge's 1.956 m between buffer centres

/** The half width by height: upright sides, the gutter rail, the roof's flat slopes up to the crown. */
const HW: Table = [[Y0, W], [SIDE_TOP, W], [EAVE, W - 0.04], [3.6, W - 0.14], [ROOF, W - 0.95]];

/** Cab 1: [y, |x|] of its centre line: the chin, the nose at the stripes, the bonnet and screens at 55 degrees, the cab roof. */
const AERO_TIP: Table = [[Y0, 8.44], [1.7, 8.6], [2.0, 8.66], [2.27, 8.6], [2.6, 8.35], [3.32, 7.82], [3.5, 7.5], [3.76, 6.95], [ROOF, 6.45]];
/** Where cab 1's sides begin behind that nose: the fold leaning back like the cab window. */
const AERO_SIDE: Table = [[Y0, 7.95], [2.27, 7.98], [2.6, 7.99], [SIDE_TOP, 7.28], [EAVE, 7.05], [ROOF, 6.1]];
/** Cab 2: upright to the middle of the lower stripe, leaning back above it, then the hipped roof. */
const FLAT_TIP: Table = [[Y0, N - 0.06], [1.36, N], [1.85, N], [3.39, N - 0.26], [3.46, N - 0.34], [ROOF, N - 1.3]];

/** How far behind its face cab 2's sides begin: broad rounded corners, then a taper of 0.03 m. */
const FLAT_BACK = 0.46;

/** The points of an end's plan from the centre line out to where the side begins. */
const PLAN_N = 7;
/** A plan at half width w: a slight bow, the corner's arc (radius r), and a taper to the side `total` behind the tip. */
function cornerPlan(w: number, bow: number, r: number, depth: number, taper: number, total: number): Table {
  const wc = w - taper;
  const out: Array<readonly [number, number]> = [[0, 0], [(wc - r) * 0.55, bow * 0.3]];
  const n = PLAN_N - 3;
  for (let i = 0; i <= n; i++) {
    const a = ((Math.PI / 2) * i) / n;
    out.push([wc - r + r * Math.sin(a), bow + depth * (1 - Math.cos(a))]);
  }
  out.push([w, total]);
  return out;
}
const NOSE_R: Table = [[1.69, 0.02], [1.75, 0.08], [2.05, 0.2], [2.6, 0.26], [ROOF, 0.3]];
const aeroPlan = (y: number, w: number): Table => {
  const total = lerpTable(AERO_TIP, y) - lerpTable(AERO_SIDE, y);
  const r = lerpTable(NOSE_R, y);
  return cornerPlan(w, 0.05, r, Math.min(r * 1.2, total - 0.1), 0.07, total);
};
const flatPlan = (_y: number, w: number): Table => cornerPlan(w, 0.03, 0.3, 0.22, 0.03, FLAT_BACK);

// --- liveries ----------------------------------------------------------------------------------

interface Wap5Livery { title: string; number: string; dark: string; stripe: string; pin: string; chin: string; cabSkirt: string; chinText: string; text: string; flag: boolean }

const LIVERIES: Record<string, Wap5Livery> = {
  // 30164 as photographed: white, two red stripes with a white line between, the cabs' skirts cream, the machine room's dark
  whiteRed: { title: "White and red", number: "30164", dark: "#4a4a4b", stripe: "#c8402f", pin: "#f1f1ee", chin: "#e9e7e0", cabSkirt: "#d9c795", chinText: "#232427", text: "#26282b", flag: true },
  // the WAP-5A 30086 of the Gatimaan Express: the same layout in blue with a yellow line (no free photograph)
  gatimaan: { title: "Gatimaan", number: "30086", dark: "#1d3f80", stripe: "#1d3f80", pin: "#f2c31a", chin: "#1d3f80", cabSkirt: "#1d3f80", chinText: "#f1f1ee", text: "#1d3f80", flag: true },
};

/** The livery parameter (the same titles and keys as ever). */
export const WAP5_PARAMS = liveryParams(Object.fromEntries(Object.entries(LIVERIES).map(([k, l]) => [k, { title: l.title, loco: undefined as unknown as WorldLoco }])));

const livery = (v?: ParamValues): Wap5Livery => LIVERIES[resolveParams(WAP5_PARAMS, v).livery!]!;

/** The stripes by height, the same on the sides and both faces. */
const STRIPES = { skirt: 1.62, low0: 1.7, low1: 1.93, up0: 2.04, up1: 2.27 } as const;
const stripes = (skirt: string): Band[] => [
  [0, STRIPES.skirt, skirt], [STRIPES.skirt, STRIPES.low0, "wBody"], [STRIPES.low0, STRIPES.low1, "wStripe"],
  [STRIPES.low1, STRIPES.up0, "wPin"], [STRIPES.up0, STRIPES.up1, "wStripe"],
];
const SIDE_BANDS: readonly Band[] = [...stripes("wDark"), [STRIPES.up1, EAVE, "wBody"], [EAVE, 9, "wRoof"]];
/** Beside the cabs the skirt is cream; cab 1 is white right over its roof. */
const CAB1_BANDS: readonly Band[] = [...stripes("wCabSkirt"), [STRIPES.up1, 9, "wBody"]];
const CAB2_BANDS: readonly Band[] = [...stripes("wCabSkirt"), [STRIPES.up1, EAVE, "wBody"], [EAVE, 9, "wRoof"]];
const NOSE_BANDS: readonly Band[] = [[0, STRIPES.low0, "wChin"], ...stripes("wChin").slice(2), [STRIPES.up1, 9, "wBody"]];
const FLAT_BANDS: readonly Band[] = [...stripes("wChin"), [STRIPES.up1, 3.39, "wBody"], [3.39, 9, "wRoof"]];

function palette(l: Wap5Livery): Record<string, MaterialSpec> {
  return {
    ...KIT_PALETTE,
    wBody: c("#f1f1ee"), wStripe: c(l.stripe), wPin: c(l.pin), wDark: c(l.dark, 0.6), wRoof: { color: "#8a8d8f", roughness: 0.75 },
    wChin: c(l.chin), wCabSkirt: c(l.cabSkirt), chinText: c(l.chinText), sideText: c(l.text),
    guard: c("#34373a", 0.55), pod: c("#9a9d9f", 0.6), frame: c("#2c2e31", 0.75), beam: c("#3a3b3c", 0.8), plough: c("#46433f", 0.85), ploughLight: c("#8d8f90", 0.8),
    winFrame: c("#c9cbc9", 0.5), louvreFrame: c("#6d655c", 0.75), louvreMesh: c("#322f2c", 0.85), louvreSlat: c("#443e39", 0.8), channel: c("#77756f", 0.7),
    pantoArm: c("#c98f2c", 0.55), gear: c("#5d564c", 0.8), gearDark: c("#35322e", 0.85), damper: c("#a8954f", 0.7), hose: c("#232426", 0.8), insulator: c("#5d4a41", 0.6), drum: c("#77726a", 0.7), line: c("#4a4742", 0.6),
    wheel: c("#4d4945", 0.8), tyre: c("#77736d", 0.55),
    flagSaffron: c("#f08a24"), flagWhite: c("#fafafa"), flagGreen: c("#1d8a3a"),
  };
}

// --- the asymmetric shell ------------------------------------------------------------------------

interface EndSpec { e: number; tip: Table; plan: (y: number, w: number) => Table; bands: readonly Band[] }
const FRONT: EndSpec = { e: 1, tip: AERO_TIP, plan: aeroPlan, bands: NOSE_BANDS };
const REAR: EndSpec = { e: -1, tip: FLAT_TIP, plan: flatPlan, bands: FLAT_BANDS };

const hwAt = (y: number) => lerpTable(HW, y);

/** One end as the kit's ShellSpec, for laying items on its face (onEnd, surfacePanel). */
function endShell(end: EndSpec): ShellSpec {
  return {
    heights: kinks(end.tip, HW), tip: (y) => lerpTable(end.tip, y), hw: hwAt, endPlan: (y) => end.plan(y, hwAt(y)),
    side: SIDE_BANDS, end: end.bands, corner: "end", roof: "wRoof",
  };
}

/** The point d off side s's wall at x: beyond an end's fold the wall follows its taper. */
const onWall = (s: number): Place => (x, y, d) => {
  const end = x > 0 ? FRONT : REAR, hw = hwAt(y), plan = end.plan(y, hw);
  const [z0, b0] = plan[PLAN_N - 2]!, [z1, b1] = plan[PLAN_N - 1]!;
  const back = lerpTable(end.tip, y) - Math.abs(x);
  const z = back >= b1 ? hw : z0 + ((z1 - z0) * (back - b0)) / (b1 - b0);
  return [x, y, s * (z + d)];
};

type Region = "front" | "rear" | "cab1" | "cab2" | "side";
interface RingPoint { x: number; z: number; region: Region; sign: number }

/** Where the cream cab skirt meets the machine room's dark one: ahead of the door. */
const SKIRT_X = 7.22;

/** The plan ring at height y: the front end, the -z side, the rear end, the +z side; a point's region is that of the edge from it on. */
function ringAt(y: number): RingPoint[] {
  const hw = hwAt(y), n = PLAN_N - 1;
  const point = (end: EndSpec, i: number, zs: number, region: Region, sign: number): RingPoint => {
    const p = end.plan(y, hw)[i]!;
    return { x: end.e * (lerpTable(end.tip, y) - p[1]), z: zs * p[0], region, sign };
  };
  const xf = Math.min(SKIRT_X, lerpTable(AERO_SIDE, y) - 0.01), xr = -Math.min(SKIRT_X, lerpTable(FLAT_TIP, y) - FLAT_BACK - 0.01);
  const out: RingPoint[] = [];
  // the nose's taper (its last edge) belongs to the cab's side
  for (let i = 0; i < n; i++) out.push(point(FRONT, i, -1, i === n - 1 ? "cab1" : "front", i === n - 1 ? -1 : 1));
  out.push(point(FRONT, n, -1, "cab1", -1), { x: xf, z: -hw, region: "side", sign: -1 }, { x: xr, z: -hw, region: "cab2", sign: -1 });
  for (let i = n; i >= 1; i--) out.push(point(REAR, i, -1, i === n ? "cab2" : "rear", i === n ? -1 : 1));
  for (let i = 0; i < n; i++) out.push(point(REAR, i, 1, i === n - 1 ? "cab2" : "rear", 1));
  out.push(point(REAR, n, 1, "cab2", 1), { x: xr, z: hw, region: "side", sign: 1 }, { x: xf, z: hw, region: "cab1", sign: 1 });
  for (let i = n; i >= 1; i--) out.push(point(FRONT, i, 1, i === n ? "cab1" : "front", 1));
  return out;
}

function orient(t: [Vec3, Vec3, Vec3], n: Vec3): Vec3[] {
  const [a, b, cc] = t;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
  const nn = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  return nn[0]! * n[0] + nn[1]! * n[1] + nn[2]! * n[2] >= 0 ? [a, b, cc] : [a, cc, b];
}

const REGION_BANDS: Record<Region, readonly Band[]> = { front: NOSE_BANDS, rear: FLAT_BANDS, cab1: CAB1_BANDS, cab2: CAB2_BANDS, side: SIDE_BANDS };

function shell(m: MeshBuilder): void {
  const hs = new Set<number>([...kinks(AERO_TIP, AERO_SIDE, NOSE_R, FLAT_TIP, HW)].filter((y) => y >= Y0));
  for (const bands of [SIDE_BANDS, FLAT_BANDS]) for (const [a, b] of bands) for (const h of [a, b]) if (h > Y0 && h < ROOF) hs.add(h);
  const heights = [...hs].sort((a, b) => a - b);
  const groups = new Map<string, { where: string; order: number; mat: string; normal: Vec3; pts: Vec3[] }>();
  for (let i = 1; i < heights.length; i++) {
    const [ya, yb] = [heights[i - 1]!, heights[i]!];
    const [lo, hi] = [ringAt(ya), ringAt(yb)];
    const ym = (ya + yb) / 2;
    for (let j = 0; j < lo.length; j++) {
      const k = (j + 1) % lo.length;
      const { region, sign } = lo[j]!;
      const a: Vec3 = [lo[j]!.x, ya, lo[j]!.z], b: Vec3 = [lo[k]!.x, ya, lo[k]!.z];
      const cc: Vec3 = [hi[k]!.x, yb, hi[k]!.z], d: Vec3 = [hi[j]!.x, yb, hi[j]!.z];
      if (Math.hypot(b[0] - a[0], b[2] - a[2]) < 1e-6 && Math.hypot(cc[0] - d[0], cc[2] - d[2]) < 1e-6) continue;
      const bands = REGION_BANDS[region];
      const band = bandAt(bands, ym);
      const end = region === "front" || region === "rear";
      const where = end ? region : `${region} ${sign > 0 ? "right" : "left"}`;
      const order = bands.indexOf(band);
      const key = `${where}|${order}`;
      const normal: Vec3 = region === "front" ? [1, 0, 0] : region === "rear" ? [-1, 0, 0] : [0, 0, sign];
      if (!groups.has(key)) groups.set(key, { where, order, mat: band[2], normal, pts: [] });
      const en: Vec3 = [-(b[2] - a[2]), 0, b[0] - a[0]];
      const edge: Vec3 = Math.hypot(en[0], en[2]) > 1e-9 ? en : [-(cc[2] - d[2]), 0, cc[0] - d[0]];
      groups.get(key)!.pts.push(...orient([a, b, cc], edge), ...orient([a, cc, d], edge));
    }
  }
  for (const where of ["front", "rear", "cab1 left", "cab1 right", "cab2 left", "cab2 right", "side left", "side right"])
    m.scope(where, () => {
      for (const g of [...groups.values()].filter((q) => q.where === where).sort((p, q) => p.order - q.order))
        m.scope(`band ${g.order}`, () => m.facets(g.mat, g.pts, g.normal));
    });
  m.scope("roof", () => m.cap("wRoof", ringAt(ROOF).map((p) => [p.x, p.z]), ROOF));
}

// --- items on the skin -------------------------------------------------------------------------

/** A convex ring moved inward by d (its edges offset, neighbours intersected). */
function inset(poly: Ring, d: number): Ring {
  const n = poly.length;
  const lines = poly.map((p, i) => {
    const q = poly[(i + 1) % n]!;
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const l = Math.hypot(dx, dy);
    const [nx, ny] = [-dy / l, dx / l]; // inward for a counter-clockwise ring
    return { p: [p[0] + nx * d, p[1] + ny * d] as const, v: [dx, dy] as const };
  });
  return lines.map((L1, i) => {
    const L0 = lines[(i + n - 1) % n]!;
    const den = L0.v[0] * L1.v[1] - L0.v[1] * L1.v[0];
    const t = ((L1.p[0] - L0.p[0]) * L1.v[1] - (L1.p[1] - L0.p[1]) * L1.v[0]) / den;
    return [L0.p[0] + L0.v[0] * t, L0.p[1] + L0.v[1] * t] as [number, number];
  });
}

/** A convex outline with its corners cut round (two points each). */
function rounded(poly: Ring, r: number): Ring {
  const n = poly.length, out: Ring = [];
  for (let i = 0; i < n; i++) {
    const p = poly[i]!, a = poly[(i + n - 1) % n]!, b = poly[(i + 1) % n]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const pa: [number, number] = [p[0] + ((a[0] - p[0]) / la) * r, p[1] + ((a[1] - p[1]) / la) * r];
    const pb: [number, number] = [p[0] + ((b[0] - p[0]) / lb) * r, p[1] + ((b[1] - p[1]) / lb) * r];
    const mid: [number, number] = [(pa[0] + pb[0]) * 0.35 + p[0] * 0.3, (pa[1] + pb[1]) * 0.35 + p[1] * 0.3];
    out.push(pa, mid, pb);
  }
  return out;
}

/** The band `t` wide inside a convex outline, as quads painted on the surface. */
function outline(m: MeshBuilder, mat: string, at: Place, n: Vec3, poly: Ring, t: number, d: number): void {
  const q = inset(poly, t);
  surfaceDecal(m, mat, at, n, poly.map((p, i) => [p, poly[(i + 1) % poly.length]!, q[(i + 1) % poly.length]!, q[i]!]), d);
}

/** A framed window of any convex outline: its frame `t` wide and the pane. */
function glazing(m: MeshBuilder, at: Place, n: Vec3, poly: Ring, uB: readonly number[], vB: readonly number[], frame = "rubber", t = 0.04): void {
  m.scope("frame", () => surfacePanel(m, frame, at, n, poly, -0.01, 0.014, uB, vB));
  m.scope("glass", () => surfacePanel(m, "glass", at, n, inset(poly, t), -0.005, 0.022, uB, vB));
}

/** Text centred at (u, v), `h` high, its letters `wide` of that. */
function textOn(m: MeshBuilder, mat: string, at: Place, n: Vec3, text: string, u: number, v: number, h: number, flip: boolean, wide = 0.6): void {
  const w = h * wide, gap = h * 0.2, width = strokeWidth(text, w, gap);
  m.facets(mat, strokeText(text, flip ? u + width / 2 : u - width / 2, v - h / 2, h, w, gap, flip, h * 0.18).map(([a, b]) => at(a, b, 0.006)), n);
}

function lamp(m: MeshBuilder, at: Place, n: Vec3, cz: number, cy: number, r: number, mat: string, uB: readonly number[], vB: readonly number[]): void {
  m.scope("rim", () => surfacePanel(m, "rim", at, n, ngon(8, r + 0.022, 0, cz, cy), 0.0, 0.028, uB, vB));
  m.scope("lens", () => surfacePanel(m, mat, at, n, ngon(8, r, 0, cz, cy), 0.01, 0.036, uB, vB));
}

/** A windscreen's wire guard standing off the glass: a round-cornered frame, close bars and the two rails they are welded to. */
function guard(m: MeshBuilder, at: Place, n: Vec3, u: Span, y: Span, uB: readonly number[], vB: readonly number[]): void {
  m.scope("guard", () => {
    const o = roundRect(u[0], u[1], y[0], y[1], 0.13, 2), q = inset(o, 0.03);
    o.forEach((p, i) => {
      const k = (i + 1) % o.length;
      if (Math.hypot(p[0] - o[k]![0], p[1] - o[k]![1]) > 1e-4) surfacePanel(m, "guard", at, n, [p, o[k]!, q[k]!, q[i]!], 0.055, 0.085, uB, vB);
    });
    const count = 13, pitch = (u[1] - u[0]) / count;
    const bars: Ring[] = [];
    for (let i = 1; i < count; i++) {
      const cu = u[0] + i * pitch;
      bars.push(rect(cu - 0.011, y[0] + 0.02, cu + 0.011, y[1] - 0.02));
    }
    for (const f of [0.22, 0.8]) bars.push(rect(u[0] + 0.02, y[0] + (y[1] - y[0]) * f - 0.008, u[1] - 0.02, y[0] + (y[1] - y[0]) * f + 0.008));
    surfaceDecal(m, "guard", at, n, bars, 0.07);
    // its four brackets on the body
    for (const cu of [u[0], u[1]]) for (const f of [0.2, 0.75]) surfacePanel(m, "guard", at, n, rect(cu - 0.035, y[0] + (y[1] - y[0]) * f - 0.03, cu + 0.035, y[0] + (y[1] - y[0]) * f + 0.03), 0, 0.055, [], vB);
  });
}

const LAMP_Y = 2.15;

/** The items on one face; u is model z, and the viewer's left is +z at the front, -z at the rear. */
function face(m: MeshBuilder, end: EndSpec, l: Wap5Livery): void {
  const sp = endShell(end);
  const e = end.e, aero = e > 0;
  const at = onEnd(sp, e);
  const n: Vec3 = [e, 0, 0];
  const vB = kinks(end.tip, HW);
  const uBAt = (y: Span) => [...new Set([y[0], (y[0] + y[1]) / 2, y[1], ...vB.filter((h) => h > y[0] && h < y[1])].flatMap((h) => sp.endPlan(h).map(([z]) => z)).flatMap((z) => [z, -z]))].sort((a, b) => a - b);
  /** The viewer's left at u (positive) as model z. */
  const lt = (u: number) => (aero ? u : -u);
  const L = (a: number, b: number): Span => (aero ? [a, b] : [-b, -a]);
  const scr: Span = aero ? [2.655, 3.295] : [2.7, 3.25];
  const scrB: number[] = [];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "windscreen left" : "windscreen right", () => {
      const mir = (a: number, b: number): Span => (s > 0 ? L(a, b) : L(-b, -a));
      if (aero) {
        const u = mir(0.07, 1.11);
        glazing(m, at, n, roundRect(u[0], u[1], scr[0], scr[1], 0.08), scrB, vB);
        guard(m, at, n, mir(0.05, 1.13), [2.63, 3.32], scrB, vB);
        // the wiper rail's hoop under the guard
        m.scope("wiper rail", () => outline(m, "guard", at, n, roundRect(mir(0.05, 0.95)[0], mir(0.05, 0.95)[1], 2.53, 2.62, 0.04, 2), 0.014, 0.012));
      } else {
        // the heavy dark mask, its lower corners cut, the round-cornered pane in it
        const u = mir(0.07, 1.2), g = mir(0.17, 1.08);
        m.scope("mask", () => surfacePanel(m, "rubber", at, n, rounded([[u[0] + 0.12, 2.57], [u[1] - 0.12, 2.57], [u[1], 2.7], [u[1], 3.35], [u[0], 3.35], [u[0], 2.7]], 0.05), -0.01, 0.012, scrB, vB));
        m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(g[0], g[1], scr[0], scr[1], 0.1), -0.005, 0.022, scrB, vB));
        guard(m, at, n, mir(0.08, 1.19), [2.66, 3.34], scrB, vB);
      }
      m.scope("wiper", () => {
        // pivoted under the pane, the arm leaning toward the viewer's right
        const pu = lt(s * 0.58 + 0.02), dir = lt(-1);
        const py = aero ? 2.58 : 2.54;
        surfacePanel(m, "rubber", at, n, ngon(8, 0.045, 0, pu, py), 0, 0.09, [], vB);
        const a: Vec3 = at(pu, py, 0.1), b: Vec3 = at(pu + dir * 0.2, 3.0, 0.1);
        m.rod("rubber", a, b, 0.014, 5);
        m.rod("rubber", at(pu + dir * 0.17, 2.76, 0.1), at(pu + dir * 0.23, 3.2, 0.1), 0.012, 5);
      });
    });
  m.scope("studs", () => {
    for (const u of [-1.0, -0.36, 0.36, 1.0]) surfacePanel(m, "guard", at, n, rect(u - 0.018, 2.43, u + 0.018, 2.46), 0, 0.05, [], vB);
  });
  // the twin headlight and the marker lamps: vertical housings let into the leaning face
  const ly = LAMP_Y;
  const lyB = uBAt([ly - 0.2, ly + 0.2]);
  m.scope("headlights", () => {
    surfacePanel(m, "rim", at, n, roundRect(-0.25, 0.25, ly - 0.14, ly + 0.15, 0.015), -0.01, 0.012, lyB, vB);
    outline(m, "frame", at, n, roundRect(-0.25, 0.25, ly - 0.14, ly + 0.15, 0.015), 0.025, 0.016);
    for (const z of [-0.105, 0.105]) m.scope(z > 0 ? "left" : "right", () => lamp(m, at, n, z, ly, 0.085, "lampHead", lyB, vB));
    // the small lamp bracket below it
    surfacePanel(m, "pod", at, n, rect(-0.06, 1.89, 0.06, 1.99), -0.01, 0.1, lyB, vB);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "marker lamps left" : "marker lamps right", () => {
      const z = s * 0.95;
      const o = roundRect(z - 0.105, z + 0.105, ly - 0.2, ly + 0.16, 0.015);
      surfacePanel(m, "pod", at, n, o, -0.01, 0.012, lyB, vB);
      outline(m, "frame", at, n, o, 0.025, 0.016);
      lamp(m, at, n, z, ly + 0.065, 0.055, "lampHead", lyB, vB);
      lamp(m, at, n, z, ly - 0.105, 0.055, "lampRed", lyB, vB);
    });
  // 30164's lettering: the class and number on the lower stripe, railway and shed on the chin
  const ty = (STRIPES.low0 + STRIPES.low1) / 2;
  m.scope("number", () => textOn(m, "white", at, n, l.number, lt(aero ? -0.76 : -0.88), ty, 0.12, aero));
  m.scope("class", () => textOn(m, "white", at, n, "WAP5", lt(1.04), ty, 0.115, aero));
  m.scope("railway", () => textOn(m, "chinText", at, n, "N.R", lt(1.03), 1.54, 0.11, aero));
  m.scope("shed", () => textOn(m, "chinText", at, n, "GZB.", lt(-0.9), 1.54, 0.115, aero));
  if (l.flag)
    m.scope("flag", () => {
      const u = L(0.33, 0.78), yB = uBAt([1.98, STRIPES.up1]);
      const y0 = 1.98, h = (STRIPES.up1 + 0.01 - y0) / 3;
      (["flagGreen", "flagWhite", "flagSaffron"] as const).forEach((mat, i) => surfacePanel(m, mat, at, n, rect(u[0], y0 + i * h, u[1], y0 + (i + 1) * h), 0.001, 0.006, yB, vB));
      outline(m, "wDark", at, n, ngon(8, h * 0.4, 0, (u[0] + u[1]) / 2, y0 + 1.5 * h), 0.012, 0.009);
    });
  if (!aero)
    m.scope("jumper sockets", () => {
      for (const u of [0.66, -0.47]) {
        const z = lt(u);
        surfacePanel(m, "pod", at, n, rect(z - 0.1, 1.52, z + 0.1, 1.86), 0, 0.03, [], vB);
        surfacePanel(m, "gear", at, n, ngon(8, 0.085, Math.PI / 8, z, 1.7), 0.02, 0.15, [], vB);
        surfacePanel(m, "pod", at, n, rect(z - 0.11, 1.5, z + 0.11, 1.53), 0.03, 0.2, [], vB);
      }
    });
  m.scope("roof pod", () => roofPod(m, end));
  m.scope("lower end", () => lowerEnd(m, end));
}

/** What stands over each cab: the lamp post, the air-conditioning unit behind it and a horn either side. */
function roofPod(m: MeshBuilder, end: EndSpec): void {
  const e = end.e;
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const at = (d: number) => e * d;
  const post: Span = e > 0 ? [7.12, 7.42] : [7.32, 7.62];
  m.scope("post", () => {
    block(m, "pod", ...X(post[0], post[1]), 3.4, 3.87, -0.16, 0.16);
    block(m, "frame", ...X(post[1], post[1] + 0.11), 3.6, 3.74, 0.02, 0.16);
  });
  m.scope("headlight", () => {
    const cy = 3.97, x0 = post[0] + 0.02, x1 = post[1] + 0.14;
    const [a, b] = X(x0, x1);
    const body = ngon(12, 0.115, 0, 0, cy);
    m.sweep("frame", "x", body, a, body, b);
    const lens = ngon(12, 0.09, 0, 0, cy);
    const [l0, l1] = X(x1 - 0.02, x1 + 0.012);
    m.sweep("lampHead", "x", lens, l0, lens, l1);
    // the hood over it
    const hood: Ring = [[-0.12, cy + 0.03], [0.12, cy + 0.03], [0.085, cy + 0.13], [-0.085, cy + 0.13]];
    const [h0, h1] = X(x1 - 0.03, x1 + 0.12);
    m.sweep("frame", "x", hood, h0, hood, h1);
  });
  m.scope("air conditioner", () => {
    const front = post[0] - 0.02, back = 5.72;
    const lo: Ring = [[-0.66, 3.55], [0.66, 3.55], [0.66, 3.93], [0.46, 4.14], [-0.46, 4.14], [-0.66, 3.93]];
    const [a, b] = X(back, front);
    m.sweep("pod", "x", lo, a, lo, b);
    // the unit's lid seam and grille
    for (const s of [-1, 1]) block(m, "gear", ...X(back + 0.25, front - 0.25), 3.9, 3.925, ...side(s, 0.6, 0.675));
  });
  m.scope("horns", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.8, y = 3.88;
      m.rod("frame", [at(6.45), y, z], [at(6.72), y, z], 0.05, 8);
      m.rod("frame", [at(6.72), y, z], [at(6.94), y, z], 0.1, 10);
      block(m, "pod", ...X(6.5, 6.6), 3.7, y - 0.03, z - 0.03, z + 0.03);
    }
  });
}

/** A plate in the (x, y) plane, `d` from the end's middle, across z. */
function platZ(m: MeshBuilder, mat: string, e: number, poly: Ring, z0: number, z1: number): void {
  sweepZ(m, mat, poly.map(([x, y]) => [e * x, y]), [z0, z1]);
}

/** The buffer beam with its buffers, centre coupler and hoses, and the full-width cattle guard between side plates. */
function lowerEnd(m: MeshBuilder, end: EndSpec): void {
  const e = end.e;
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  m.scope("beam", () => block(m, "beam", ...X(8.0, 8.37), 0.88, Y0 - 0.004, -1.42, 1.42));
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * BUFFER_Z;
        const foot = roundRect(z - 0.2, z + 0.2, BUFFER_Y - 0.17, BUFFER_Y + 0.17, 0.05, 1), casing = ngon(10, 0.145, 0, z, BUFFER_Y), plunger = ngon(8, 0.1, 0, z, BUFFER_Y), head = ngon(18, 0.235, 0, z, BUFFER_Y);
        const [f0, f1] = X(8.36, 8.42);
        m.sweep("beam", "x", foot, f0, foot, f1);
        const [c0, c1] = X(8.41, 8.8);
        m.sweep("gear", "x", casing, c0, casing, c1);
        const [p0, p1] = X(8.79, HALF - 0.04);
        m.sweep("steel", "x", plunger, p0, plunger, p1);
        const [h0, h1] = X(HALF - 0.05, HALF);
        m.scope("head", () => m.sweep("underframe", "x", head, h0, head, h1));
      });
  });
  m.scope("coupling", () => {
    // the knuckle coupler in its draft box, with the screw link's hook hanging under it
    block(m, "beam", ...X(8.36, 8.6), 0.9, 1.26, -0.27, 0.27);
    block(m, "gear", ...X(8.59, 8.82), 0.97, 1.2, -0.12, 0.12);
    block(m, "gear", ...X(8.81, 9.0), 0.9, 1.24, -0.2, -0.02);
    block(m, "gear", ...X(8.81, 8.9), 0.92, 1.22, -0.03, 0.14);
    block(m, "gear", ...X(8.86, 9.02), 0.92, 1.22, 0.13, 0.2);
    for (const z of [-0.075, 0.075]) block(m, "gearDark", ...X(8.86, 8.91), 0.56, 0.9, z - 0.018, z + 0.018);
    block(m, "gearDark", ...X(8.855, 8.915), 0.52, 0.57, -0.1, 0.1);
  });
  m.scope("hoses", () => {
    for (const z of [-0.52, -0.38, 0.38, 0.52]) {
      const p: Vec3[] = [[e * 8.4, 1.12, z], [e * 8.72, 1.06, z], [e * 8.9, 0.82, z * 0.96], [e * 8.92, 0.6, z * 0.85]];
      for (let i = 1; i < p.length; i++) m.rod("hose", p[i - 1]!, p[i]!, 0.028, 5);
    }
  });
  m.scope("cattle guard", () => {
    const xAt = (y: number) => 8.5 + ((0.88 - y) / 0.7) * 0.08;
    /** A bar or sheet between two heights, its face on the guard's rake. */
    const sheet = (mat: string, z0: number, z1: number, y0: number, y1: number, d0: number, d1: number) =>
      platZ(m, mat, e, [[xAt(y0) + d0, y0], [xAt(y0) + d1, y0], [xAt(y1) + d1, y1], [xAt(y1) + d0, y1]], z0, z1);
    for (const s of [-1, 1]) {
      // the side plates close it to the body's edge and run back to the bogie
      const [z0, z1] = side(s, 1.4, 1.45);
      const x1 = e > 0 ? 8.1 : 8.42;
      platZ(m, "plough", e, [[x1, Y0 - 0.005], [x1, 0.3], [x1 - 0.12, 0.24], [7.95, 0.46], [7.95, Y0 - 0.005]], z0, z1);
      platZ(m, "plough", e, [[7.955, 0.72], [7.7, 0.72], [7.62, 0.8], [7.62, Y0 - 0.005], [7.955, Y0 - 0.005]], z0, z1);
    }
    if (e > 0) {
      // 30164: a sheet in the middle and two wings swept back to the side plates, light panels between dark stays
      sheet("plough", -0.98, 0.98, 0.2, 0.9, -0.03, 0);
      for (const s of [-1, 1]) {
        const wing = (y: number): Ring => {
          const q: Ring = [[xAt(y) - 0.03, s * 0.97], [xAt(y), s * 0.98], [8.1, s * 1.45], [8.07, s * 1.42]];
          return s < 0 ? q : [q[3]!, q[2]!, q[1]!, q[0]!];
        };
        m.loft("plough", wing(0.26), 0.26, wing(0.9), 0.9);
        m.cap("plough", wing(0.26), 0.26, false);
      }
      sheet("ploughLight", -0.94, 0.94, 0.205, 0.34, -0.01, 0.012);
      for (const [a, b] of [[-0.86, -0.56], [-0.22, 0.24], [0.56, 0.86]] as const) sheet("ploughLight", a, b, 0.42, 0.76, -0.01, 0.012);
      for (const z of [-0.945, -0.42, 0.42, 0.945]) sheet("frame", z - 0.03, z + 0.03, 0.185, 0.89, -0.015, 0.04);
    } else {
      // the flat end: a grille of flats, its lower corners cut, dark behind
      block(m, "gearDark", ...X(7.96, 8.0), 0.45, 0.9, -1.39, 1.39);
      const cut = (z: number) => Math.max(0.17, 0.17 + (Math.abs(z) - 0.98) * 0.78);
      for (let i = 0; i <= 12; i++) {
        const z = -1.32 + i * 0.22;
        sheet("plough", z - 0.014, z + 0.014, cut(z) + 0.02, 0.86, -0.05, 0);
      }
      for (const y of [0.34, 0.47, 0.6, 0.73]) {
        const half = y < 0.42 ? 1.2 : 1.41;
        sheet("plough", -half, half, y - 0.012, y + 0.012, -0.04, 0.012);
      }
      sheet("plough", -1.41, 1.41, 0.85, 0.9, -0.05, 0.02);
      sheet("plough", -0.99, 0.99, 0.15, 0.22, -0.05, 0.02);
      for (const s of [-1, 1]) {
        const [z0, z1] = side(s, 1.34, 1.41);
        sheet("plough", z0, z1, 0.46, 0.86, -0.05, 0.015);
        // the bottom bar's ends turn up to the side plates
        const q0: Ring = [[s * 0.98, 0.15], [s * 0.98, 0.22], [s * 1.41, 0.54], [s * 1.41, 0.46]];
        const [a, b] = X(xAt(0.2) - 0.05, xAt(0.2) + 0.012);
        m.sweep("plough", "x", q0, a, q0, b);
      }
    }
  });
}

// --- the sides -----------------------------------------------------------------------------------

/** The door (|x|), the same at both cabs, and its window filling it from edge to edge. */
const DOOR: Span = [6.6, 7.17];
const DOOR_Y: Span = [1.64, 3.4];
const DOOR_WIN: Span = [2.63, 3.21];
/** Cab 1's three-cornered window and cab 2's narrow upright one, its front edge leaning with the face (|x|). */
const AERO_WIN: Ring = [[7.4, 2.5], [8.02, 2.5], [7.55, 3.03], [7.4, 3.03]];
const FLAT_WIN: Ring = [[7.57, 2.56], [8.23, 2.56], [8.06, 3.22], [7.57, 3.22]];
/** The louvres as seen from outside, u to the viewer's right from the middle: the narrow one left, the wide one right of the name. */
const NARROW: { u: Span; y: Span } = { u: [-2.77, -2.07], y: [2.34, 3.31] };
const WIDE: { u: Span; y: Span } = { u: [4.88, 6.34], y: [2.21, 3.32] };
const NAME_U = -0.08;

/** A door leaf: its seam, the window, the two handles, the rails in their channels, the sill and the step let into the skirt, the ladder below. */
function door(m: MeshBuilder, at: Place, n: Vec3, sd: number, e: number, vB: readonly number[]): void {
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const [d0, d1] = X(DOOR[0], DOOR[1]);
  m.scope("seam", () => outline(m, "rubber", at, n, roundRect(d0 - 0.015, d1 + 0.015, DOOR_Y[0], DOOR_Y[1], 0.1, 2), 0.022, 0.004));
  m.scope("window", () => glazing(m, at, n, roundRect(d0 + 0.02, d1 - 0.02, DOOR_WIN[0], DOOR_WIN[1], 0.09), [], vB, "rubber", 0.03));
  m.scope("handles", () => {
    const hx = e > 0 ? DOOR[1] - 0.12 : -DOOR[1] + 0.12;
    for (const y of [2.42, 1.79]) {
      surfaceDecal(m, "channel", at, n, [rect(hx - 0.06, y - 0.09, hx + 0.06, y + 0.09)], 0.004);
      surfacePanel(m, "steel", at, n, rect(hx - 0.045, y - 0.015, hx + 0.045, y + 0.012), 0, 0.035, [], vB);
    }
  });
  m.scope("handrails", () => {
    for (const a of [DOOR[0] - 0.13, DOOR[1] + 0.13]) {
      const x = e * a;
      surfaceDecal(m, "channel", at, n, [rect(x - 0.045, 1.62, x + 0.045, 2.82)], 0.004);
      m.prism("winFrame", ngon(6, 0.02, 0, x, sd * (W + 0.03)), 1.64, 2.8);
      for (const y of [1.64, 2.76]) block(m, "winFrame", x - 0.03, x + 0.03, y, y + 0.03, ...side(sd, W - 0.01, W + 0.05));
    }
  });
  m.scope("step pocket", () => {
    surfacePanel(m, "channel", at, n, rect(d0 - 0.03, 1.3, d1 + 0.03, 1.6), -0.01, 0.012, [], vB);
    surfaceDecal(m, "black", at, n, [rect(d0 + 0.06, 1.36, d1 - 0.06, 1.55)], 0.016);
    block(m, "winFrame", d0 - 0.03, d1 + 0.03, 1.6, 1.635, ...side(sd, W - 0.01, W + 0.05));
  });
  m.scope("ladder", () => {
    const [l0, l1] = X(6.66, 7.08);
    for (const x of [l0, l1 - 0.035]) block(m, "gear", x, x + 0.035, 0.45, 1.29, ...side(sd, 1.36, 1.4));
    for (const y of [0.45, 0.72, 0.99]) block(m, "gear", l0, l1, y, y + 0.035, ...side(sd, 1.32, 1.5));
  });
}

/** A framed louvre: the frame standing proud on its sill, the dark mesh, slats, and mullions into `cols` x 2 panes. */
function louvre(m: MeshBuilder, at: Place, n: Vec3, u: Span, y: Span, cols: number, vB: readonly number[]): void {
  const t = 0.075;
  surfacePanel(m, "louvreMesh", at, n, rect(u[0] + 0.02, y[0] + 0.02, u[1] - 0.02, y[1] - 0.02), -0.005, 0.01, [], vB);
  m.scope("slats", () => {
    const slats: Ring[] = [];
    const k = 13, h = (y[1] - y[0] - 2 * t) / k;
    for (let i = 0; i < k; i++) slats.push(rect(u[0] + t, y[0] + t + (i + 0.1) * h, u[1] - t, y[0] + t + (i + 0.5) * h));
    surfaceDecal(m, "louvreSlat", at, n, slats, 0.014);
  });
  m.scope("frame", () => {
    for (const q of [rect(u[0], y[0], u[0] + t, y[1]), rect(u[1] - t, y[0], u[1], y[1]), rect(u[0] + t, y[0], u[1] - t, y[0] + t), rect(u[0] + t, y[1] - t, u[1] - t, y[1])])
      surfacePanel(m, "louvreFrame", at, n, q, -0.01, 0.045, [], vB);
    const ym = (y[0] + y[1]) / 2;
    const mullions: Ring[] = [rect(u[0] + t, ym - 0.018, u[1] - t, ym + 0.018)];
    for (let i = 1; i < cols; i++) {
      const cu = u[0] + ((u[1] - u[0]) * i) / cols;
      mullions.push(rect(cu - 0.018, y[0] + t, cu + 0.018, ym - 0.018), rect(cu - 0.018, ym + 0.018, cu + 0.018, y[1] - t));
    }
    for (const q of mullions) surfacePanel(m, "louvreFrame", at, n, q, 0.012, 0.03, [], vB);
    surfacePanel(m, "louvreFrame", at, n, rect(u[0] - 0.02, y[0] - 0.04, u[1] + 0.02, y[0]), -0.01, 0.07, [], vB);
  });
}

function sides(m: MeshBuilder, l: Wap5Livery): void {
  const vB = kinks(HW);
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right side" : "left side", () => {
      const at = onWall(sd);
      const n: Vec3 = [0, 0, sd];
      /** A span to the viewer's right of the middle, as model x. */
      const R = (u: Span): Span => (sd > 0 ? u : [-u[1], -u[0]]);
      const flip = sd < 0;
      m.scope("cab 1 door", () => door(m, at, n, sd, 1, vB));
      m.scope("cab 2 door", () => door(m, at, n, sd, -1, vB));
      const cabWindow = (poly: Ring, e: number, bar: number) => {
        const q = rounded(e > 0 ? poly : poly.map(([x, y]): [number, number] => [-x, y]).reverse(), 0.06);
        glazing(m, at, n, q, [-8.0, -7.9, -7.8, -7.7], vB, "winFrame", 0.05);
        // the bar between its fixed and its sliding pane
        const top = e > 0 ? 2.84 : 3.17;
        surfacePanel(m, "winFrame", at, n, rect(e * bar - 0.016, (e > 0 ? 2.5 : 2.56) + 0.05, e * bar + 0.016, top), 0.01, 0.028, [], vB);
      };
      m.scope("cab 1 window", () => cabWindow(AERO_WIN, 1, 7.68));
      m.scope("cab 2 window", () => cabWindow(FLAT_WIN, -1, 7.93));
      m.scope("narrow louvre", () => louvre(m, at, n, R(NARROW.u), NARROW.y, 1, vB));
      m.scope("wide louvre", () => louvre(m, at, n, R(WIDE.u), WIDE.y, 2, vB));
      const nx = sd * NAME_U;
      m.scope("railway name", () => surfaceDecal(m, "sideText", at, n, devanagari([BHARATIYA, RAIL], nx, 3.08, 0.44, 0.062, flip, 1.24), 0.005));
      m.scope("shed name", () => surfaceDecal(m, "white", at, n, devanagari([GHAZIABAD], nx, 1.5, 0.125, 0.02, flip, 1.2), 0.005));
      m.scope("number", () => textOn(m, "white", at, n, l.number, nx, (STRIPES.up0 + STRIPES.up1) / 2, 0.14, flip));
      const hatch = R([-5.92, -5.5]);
      m.scope("hatch", () => surfacePanel(m, "wRoof", at, n, rect(hatch[0], 3.1, hatch[1], 3.27), 0, 0.012, [], vB));
      // the gutter rail's shadow line over the whole side
      m.scope("gutter", () => block(m, "wBody", -7.6, 7.2, SIDE_TOP + 0.005, SIDE_TOP + 0.05, ...side(sd, W - 0.02, W + 0.025)));
      m.scope("panel joints", () => surfaceDecal(m, "channel", at, n, [-6.25, 6.25].map((x) => rect(x - 0.008, STRIPES.skirt, x + 0.008, SIDE_TOP)), 0.003));
    });
}

// --- roof, underframe, running gear --------------------------------------------------------------

function roof(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    // the knees point to the middle; the trailing one over cab 2 is raised
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => singleArm(m, { xc: e * PANTO_X, roofY: ROOF, baseY: ROOF + 0.12, h: e, raised: e < 0, armMat: "pantoArm", ownInsulators: true }));
    for (const e of [-1, 1]) for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) {
      m.prism("insulator", ngon(6, 0.05, 0, e * PANTO_X + dx, z), ROOF - 0.01, ROOF + 0.12, false);
      m.prism("insulator", ngon(6, 0.085, 0, e * PANTO_X + dx, z), ROOF + 0.045, ROOF + 0.075);
    }
  });
  const bush = (x: number, z: number, h: number) => {
    m.prism("insulator", ngon(6, 0.05, 0, x, z), ROOF - 0.01, ROOF + h, false);
    for (let i = 1; i <= 3; i++) m.prism("insulator", ngon(8, 0.095, Math.PI / 8, x, z), ROOF + (h * i) / 4 - 0.018, ROOF + (h * i) / 4 + 0.018);
    m.prism("steel", ngon(8, 0.06, 0, x, z), ROOF + h, ROOF + h + 0.04);
  };
  m.scope("transformer bushing", () => {
    // the fat ribbed drum behind the middle
    m.prism("drum", ngon(14, 0.24, 0, -1.72, 0), ROOF - 0.01, ROOF + 0.46);
    for (let i = 0; i < 4; i++) m.prism("drum", ngon(14, 0.3, 0, -1.72, 0), ROOF + 0.06 + i * 0.1, ROOF + 0.1 + i * 0.1);
  });
  m.scope("circuit breaker", () => {
    block(m, "pod", -0.7, 0.5, ROOF - 0.01, ROOF + 0.1, -0.3, 0.3);
    bush(0.05, 0, 0.5);
    bush(-0.5, 0, 0.36);
    m.rod("frame", [0.05, ROOF + 0.5, 0], [-0.5, ROOF + 0.4, 0], 0.05, 8);
  });
  m.scope("surge arresters", () => {
    bush(1.62, 0, 0.4);
    bush(-2.45, 0, 0.34);
  });
  m.scope("high voltage line", () => {
    const y = ROOF + 0.44;
    tubeX(m, "line", 0.018, 1.62, y - 0.02, 0, PANTO_X - 0.6, y - 0.16, 0, 6);
    tubeX(m, "line", 0.018, 0.05, ROOF + 0.54, 0, 1.62, y, 0, 6);
    tubeX(m, "line", 0.018, -0.5, ROOF + 0.4, 0, -1.5, y, 0, 6);
    tubeX(m, "line", 0.018, -PANTO_X + 0.6, ROOF + 0.28, 0, -1.95, y, 0, 6);
  });
  m.scope("roof hatches", () => {
    for (const x of [-3.4, 0.9, 2.9]) for (const s of [-1, 1]) block(m, "wRoof", x - 0.35, x + 0.35, ROOF - 0.01, ROOF + 0.03, ...side(s, 0.3, 0.6));
    // the seams of the lift-off roof sections over the gutter
    for (const x of [-2.85, 0.4, 3.1]) for (const s of [-1, 1]) block(m, "pod", x - 0.05, x + 0.05, SIDE_TOP + 0.04, EAVE + 0.03, ...side(s, W - 0.06, W + 0.01));
  });
}

function underframe(m: MeshBuilder): void {
  m.scope("frame", () => {
    block(m, "frame", -8.02, 8.02, 1.08, Y0, -1.36, 1.36);
    m.cap("underframe", ringAt(Y0).map((p) => [p.x, p.z]), Y0, false);
  });
  m.scope("transformer", () => {
    // the deep tank between the bogies, its lower edges cut, hung on slanting straps
    const q: Ring = [[-1.42, 1.1], [1.42, 1.1], [1.42, 0.55], [1.12, 0.22], [-1.12, 0.22], [-1.42, 0.55]];
    m.sweep("gearDark", "x", q, -0.75, q, 1.65);
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 1.4, 1.45);
      for (const [a, b] of [[0.35, 0.75], [-0.35, 0.05]] as const) sweepZ(m, "gear", [[a, 0.58], [a + 0.08, 0.58], [b + 0.08, 1.08], [b, 1.08]], [z0, z1]);
    }
  });
  m.scope("cases", () => {
    for (const s of [-1, 1]) {
      const X = (a: number, b: number): [number, number] => (s < 0 ? [a, b] : [-b + 0.9, -a + 0.9]);
      block(m, "gear", ...X(-1.95, -0.95), 0.28, 1.08, ...side(s, 0.85, 1.42));
      block(m, "gearDark", ...X(1.75, 2.6), 0.42, 1.08, ...side(s, 0.8, 1.38));
      m.scope("pipes", () => {
        for (const y of [1.16, 1.24]) tubeX(m, "gear", 0.025, -2.7, y, s * 1.42, 2.7, y, s * 1.42, 6);
        for (const x of [-2.5, 0.1, 2.5]) block(m, "gearDark", x - 0.025, x + 0.025, 1.1, 1.29, ...side(s, 1.38, 1.455));
      });
    }
  });
}

/**
 * The Henschel Flexifloat bogie: the wheels, a deep plate frame - high over the
 * axle boxes, its belly down to 0.52 m between the axles - the coil springs
 * beside the axle boxes and the upright dampers outside the frame.
 */
function flexifloat(m: MeshBuilder, xc: number): void {
  m.bogie(() => {
    const K = 18, R = WHEEL_R, ay = R * Math.cos(Math.PI / K);
    for (const dx of [-HALF_BASE, HALF_BASE])
      m.scope("wheelset", () => {
        const x = xc + dx;
        const axle = ngon(8, 0.09, 0, x, ay);
        m.sweep("steel", "z", axle, -1.0, axle, 1.0);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(K, R, 0, x, ay), side(s, 0.665, 0.8));
          sweepZ(m, "wheel", ngon(16, R * 0.8, 0, x, ay), side(s, 0.8, 0.82));
          m.scope("axle box", () => {
            sweepZ(m, "gear", ngon(8, 0.17, Math.PI / 8, x, ay), side(s, 0.84, 1.1));
            sweepZ(m, "gear", [[x - 0.36, ay - 0.16], [x + 0.36, ay - 0.16], [x + 0.36, ay - 0.08], [x + 0.17, ay + 0.02], [x - 0.17, ay + 0.02], [x - 0.36, ay - 0.08]], side(s, 0.88, 1.08));
          });
          m.scope("primary suspension", () => {
            for (const d of [-0.27, 0.27]) {
              m.prism("spring", ngon(6, 0.08, 0, x + d, s * 0.98), ay - 0.08, 0.78, false);
              m.prism("gearDark", ngon(6, 0.095, 0, x + d, s * 0.98), 0.58, 0.63);
              m.cap("gearDark", ngon(6, 0.095, 0, x + d, s * 0.98), 0.58, false);
            }
          });
        }
        const motor = ngon(10, 0.3, 0, x - Math.sign(dx) * 0.46, ay + 0.06);
        m.sweep("gearDark", "z", motor, -0.55, motor, 0.55);
      });
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const zz = side(s, 1.14, 1.24);
        // the straight top beam and the belly under it, tapering up to the axles
        sweepZ(m, "gear", [[xc - 1.98, 0.76], [xc + 1.98, 0.76], [xc + 2.02, 0.82], [xc + 2.02, 1.05], [xc - 2.02, 1.05], [xc - 2.02, 0.82]], zz);
        sweepZ(m, "gear", [[xc - 0.55, 0.52], [xc + 0.55, 0.52], [xc + 0.92, 0.76], [xc - 0.92, 0.76]], zz);
        // the inspection holes
        for (const dx of [-0.72, 0.72]) surfaceDecal(m, "gearDark", (u, v, d) => [u, v, s * (1.24 + d)], [0, 0, s], [ngon(10, 0.1, 0, xc + dx, 0.9)], 0.004);
        block(m, "gear", xc - 0.3, xc + 0.3, 0.98, 1.1, ...side(s, 1.05, 1.3));
      }
      for (const dx of [-0.42, 0.42]) block(m, "gearDark", xc + dx - 0.12, xc + dx + 0.12, 0.6, 0.95, -1.15, 1.15);
      for (const dx of [-1.95, 1.95]) block(m, "gearDark", xc + dx - 0.06, xc + dx + 0.06, 0.8, 1.0, -1.15, 1.15);
    });
    m.scope("dampers", () => {
      // one beside each axle box and a pair at the middle, their sleeves banded yellow
      for (const s of [-1, 1]) for (const dx of [-1.4, -0.36, 0.36, 1.4]) {
        m.prism("gear", ngon(6, 0.08, 0, xc + dx, s * 1.31), 0.5, 0.92);
        m.prism("damper", ngon(6, 0.088, 0, xc + dx, s * 1.31), 0.56, 0.63);
        m.cap("damper", ngon(6, 0.088, 0, xc + dx, s * 1.31), 0.56, false);
        m.prism("spring", ngon(5, 0.035, 0, xc + dx, s * 1.31), 0.915, 1.09, false);
        block(m, "gear", xc + dx - 0.07, xc + dx + 0.07, 0.42, 0.51, ...side(s, 1.08, 1.4));
      }
    });
    m.scope("brake cylinders", () => {
      for (const s of [-1, 1]) for (const dx of [-2.0, 2.0]) sweepZ(m, "gear", ngon(8, 0.11, Math.PI / 8, xc + dx + Math.sign(dx) * 0.06, 0.66), side(s, 0.72, 0.98));
    });
  });
}

// --- the design's builders -----------------------------------------------------------------------

export function irWap5(v?: ParamValues): MeshBuilder {
  const l = livery(v);
  const m = new MeshBuilder(palette(l));
  m.scope("body", () => {
    m.scope("shell", () => shell(m));
    underframe(m);
  });
  m.scope("sides", () => sides(m, l));
  m.scope("front cab", () => face(m, FRONT, l));
  m.scope("rear cab", () => face(m, REAR, l));
  m.scope("bogies", () => {
    for (const xc of [BOGIE_X, -BOGIE_X]) m.scope(xc > 0 ? "front bogie" : "rear bogie", () => flexifloat(m, xc));
  });
  m.scope("roof equipment", () => roof(m));
  return m;
}

/** The distant model's coarser tables, and its paint: the two stripes and their white line as one band. */
const LOD_HW: Table = [[Y0, W], [3.45, W], [ROOF, W - 0.95]];
const LOD_AERO: Table = [[Y0, 8.48], [STRIPES.up1, 8.62], [3.45, 7.65], [ROOF, 6.45]];
const LOD_FLAT: Table = [[Y0, N], [STRIPES.up1, N - 0.03], [3.45, N - 0.32], [ROOF, N - 1.3]];
const LOD_BANDS: readonly Band[] = [[0, STRIPES.low0, "wDark"], [STRIPES.low0, STRIPES.up1, "wStripe"], [STRIPES.up1, 3.45, "wBody"], [3.45, 9, "wRoof"]];

/** The distant model: the same asymmetric shell and stripes, both windscreen bands, the louvres, the cab windows, gear and roof units (no pantograph). */
export function irWap5Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = livery(v);
  const skirt: Band = [0, STRIPES.low0, "wChin"];
  const front = { tip: LOD_AERO as LodTable, setback: [[Y0, 0.1], [STRIPES.up1, 0.3], [3.45, 0.35], [ROOF, 0.4]] as LodTable, paint: [skirt, LOD_BANDS[1]!, [STRIPES.up1, 9, "wBody"] as Band] };
  const rear = { tip: LOD_FLAT.map(([y, x]) => [y, -x] as const) as LodTable, paint: [skirt, ...LOD_BANDS.slice(1)] };
  const sideWindows = [
    ...windowBands([{ u: [DOOR[0], 7.6], y: DOOR_WIN }], 0), ...windowBands([{ u: [-8.05, -DOOR[0]], y: DOOR_WIN }], 0),
  ].map((w) => ({ ...w, optional: 40 }));
  const louvre2 = (q: typeof NARROW, optional: number) => [1, -1].map((s) => ({ u: (s > 0 ? q.u : [-q.u[1], -q.u[0]]) as [number, number], y: [q.y[0], q.y[1]] as [number, number], mat: "louvreMesh", sides: [s], optional }));
  const louvres = [...louvre2(NARROW, 35), ...louvre2(WIDE, 45)];
  const endWindows = [
    ...windowBands([{ u: [-1.1, 1.1], y: [2.66, 3.3] }], 0.4).map((w) => ({ ...w, ends: [1] })),
    ...windowBands([{ u: [-1.15, 1.15], y: [2.6, 3.34] }], 0.4).map((w) => ({ ...w, ends: [-1] })),
  ];
  const parts: LodPart[] = [
    { optional: 8, draw: (m) => m.scope("frame", () => lodSideBox(m, "frame", [[-N, 0.9], [N, 0.9], [N, Y0], [-N, Y0]], -1.36, 1.36)) },
    { draw: (m) => m.scope("running gear", () => { for (const xc of [-BOGIE_X, BOGIE_X]) lodBogie(m, xc, HALF_BASE + WHEEL_R + 0.2, 1.05); }) },
    { optional: 30, draw: (m) => m.scope("transformer", () => lodSideBox(m, "gearDark", [[-1.9, 0.25], [2.4, 0.25], [2.4, 1.0], [-1.9, 1.0]], -1.4, 1.4)) },
    { optional: 12, draw: (m) => m.scope("front pod", () => lodRoofBox(m, "pod", 5.72, 7.35, 0.6, 0.5, 3.6, 4.18)) },
    { optional: 11, draw: (m) => m.scope("rear pod", () => lodRoofBox(m, "pod", -7.55, -5.72, 0.6, 0.5, 3.6, 4.18)) },
  ];
  return fitLod({
    palette: palette(l),
    shells: [{ y0: Y0, hw: LOD_HW, front, rear, side: LOD_BANDS, roof: "wRoof", sideWindows: [...sideWindows, ...louvres], endWindows }],
    parts,
  }, budget);
}
