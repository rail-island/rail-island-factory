// The RhB Ge 6/6 I "Krokodil" (proc-vehicle-rhb-ge66, SLM, BBC and MFO, 1921-29):
// the metre-gauge C'C' rod-drive electric of the Albula line. Measured by solving
// the cameras of five reference photographs together over the works sheet's axles
// (assets/rhb-ge66/SOURCES.md); features and measurements in
// docs/models/recognisable-locos.md "rhb-ge66":
//
// - the centre body: a machine room standing proud of the cabs with its sloped upper
//   panels and the six meshed grilles; cab ends tapering in, one with its door on the
//   taper, the other with a window there and the door behind it; the visors;
// - the hoods and their walkways belong to the engine units and turn with them, as on
//   the real engine: 1.85 m wide, a round motor cover above the jackshaft, louvres on
//   one side, meshed grilles and a two-leaf hatch on the other;
// - three small coupled axles a unit, the jackshaft in its gear case between the first
//   two, the slanted rod from it to the innermost axle, outside cranks;
// - one centre buffer with a screw coupling on either side, and a deep snow plough.
//
// The engine is the same turned by 180 degrees: a half is drawn once and turned
// (`both`), only the wheels, shafts and rods apart. Brown is 414; no green engine is
// documented, the livery stays for the maps that store it.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { AnimationTrack, Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c, rect, roundRect, surfacePanel, type Place } from "./czElectricKit.ts";
import { disc, flat, lettering, sheet } from "./chCe68.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { enumParam } from "./emuParts.ts";
import { liftable } from "./liftable.ts";
import { block, side } from "./vehicleParts.ts";
import { LOD_GLASS, LOD_PALETTE, fitParts, lodPolygon, lodPrism, type LodPart } from "./lodKit.ts";
import { RUNNING_CLIP } from "./steamGear.ts";
import { ROLLING_SAMPLES, ROLLING_SPEED } from "./rolling.ts";

type Pt = readonly [number, number];
type Span = readonly [number, number];

/** Half the length over the buffers (13.3 m). */
export const GE66_HALF = 6.65;

// --- the centre body ------------------------------------------------------------------

/** The body's end wall and where its sides start tapering in: |x| and half width. */
const END = { x: 3.34, w: 0.97 };
const TAPER = { x: 2.8, w: 1.31 };
const Y0 = 1.15;
const EAVE = 3.22;
/** The machine room standing proud of the cabs: its half length and width, the slope of its upper panels. */
const ROOM = { x: 2.0, w: 1.36, slope: 2.94, top: 3.2, topW: 1.19 };
/** The roof's arch over a half width w: [fraction of w, y]. */
const ARCH: readonly Pt[] = [[1, 3.24], [0.93, 3.28], [0.74, 3.34], [0.44, 3.4], [0.15, 3.42]];
/** The roof's visor ahead of the end wall: its tip and half width. */
const VISOR = { x: 4.64, w: 0.92 };

// --- the hoods, on the engine units ------------------------------------------------------

const HOOD_W = 0.925;
const HOOD_REAR = 3.45;
const HOOD_FRONT = 5.98;
const JOINT = 4.98;
const DECK_Y = [Y0 + 0.004, 1.24] as const;
const DECK_W = 1.33;
/** The hood's stations [|x|, half width, the side's top, the crown]. */
const HOOD: ReadonlyArray<readonly [number, number, number, number]> = [
  [HOOD_REAR, HOOD_W, 2.22, 2.53], [JOINT, HOOD_W, 2.21, 2.49], [5.68, HOOD_W, 2.18, 2.43], [5.84, HOOD_W, 2.15, 2.36], [5.94, 0.895, 2.09, 2.23], [HOOD_FRONT, 0.84, 2.03, 2.08],
];

// --- the running gear -----------------------------------------------------------------

/** Each unit's axles from the middle of the engine, outer first (3.275 m rigid, 10.35 m in all) and the jackshaft. */
export const GE66_AXLES = [5.175, 3.18, 1.9] as const;
const WHEEL_R = 0.535;
const WHEEL_N = 20;
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / WHEEL_N);
const JACK = { x: 4.16, y: 0.775 };
export const GE66_CRANK = 0.265;
/** The right side's crank angle (the left leads by 90 degrees). */
const PHI = (207 * Math.PI) / 180;

const PANTO_X = 3.1;
const PANTO_Y = 3.66;

// --- liveries -------------------------------------------------------------------------

interface Livery { title: string; number: string; palette: Record<string, MaterialSpec> }

const COMMON: Record<string, MaterialSpec> = {
  black: c("#222326", 0.75), casing: c("#313236", 0.75), steel: c("#3a3b3d", 0.5), wheel: c("#2b2b2d", 0.7), tyre: c("#55514d", 0.5), deck: c("#45464a", 0.8), plough: c("#3b3c42", 0.7),
  roof: c("#3a3b3e", 0.8), crank: c("#a19d95", 0.5), rod: c("#b7b4ad", 0.35), rodFill: c("#6a6865", 0.6), pin: c("#26272a", 0.5),
  pantograph: { color: "#c3c5c4", metallic: 0.25, roughness: 0.5 }, frame: c("#d2d4d2", 0.6), copper: c("#a8452f", 0.5), insulator: c("#6a3b33", 0.4),
  plate: c("#1a1a1b", 0.5), brass: c("#e0c48e", 0.5), letter: c("#eeeae0"), yellow: c("#f0c800", 0.45), mesh: c("#322b2e", 0.85), louvre: c("#2a2220", 0.85),
  // the frosted machine-room windows
  frosted: { color: "#cfd4d8", roughness: 0.6, glass: true } as MaterialSpec,
  chrome: { color: "#c9ccce", metallic: 0.5, roughness: 0.25 }, signal: c("#4a2020", 0.35), lampRed: { color: "#c8202c", roughness: 0.3 },
  // the three lamps of each end are head lamps the game switches on (docs/models/lamps.md)
  lampHead: { color: "#f4f1e4", metallic: 0.3, roughness: 0.2, lamp: { role: "head" } },
};

const LIVERIES: Record<string, Livery> = {
  // 414 as photographed at Untervaz in 2008
  brown: { title: "Brown", number: "414", palette: { paint: c("#935f42"), upper: c("#ad8472", 0.6), seam: c("#674633"), slat: c("#c39a82") } },
  // 415: its details are 414's; the paint is not documented on any engine of the class
  green: { title: "RhB green", number: "415", palette: { paint: c("#2f5e3a"), upper: c("#416f4b", 0.6), seam: c("#1f432a"), slat: c("#7fa085") } },
};

export const GE66_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(GE66_PARAMS, v).livery!]!;
const paletteOf = (l: Livery) => ({ ...KIT_PALETTE, ...COMMON, ...l.palette });

// --- small helpers ----------------------------------------------------------------------

/** Draws a half as it stands and turned by 180 degrees. */
function both(m: MeshBuilder, names: readonly [string, string], fn: () => void): void {
  m.scope(names[0], fn);
  m.scope(names[1], () => m.turned(0, fn));
}

/** A framed pane on a surface. */
function pane(m: MeshBuilder, at: Place, n: Vec3, x: Span, y: Span, r = 0.05, mat = "glass", frame = "seam", f = 0.028): void {
  surfacePanel(m, frame, at, n, roundRect(x[0] - f, x[1] + f, y[0] - f, y[1] + f, r + f, 2), -0.004, 0.012);
  surfacePanel(m, mat, at, n, roundRect(x[0], x[1], y[0], y[1], r, 2), 0.001, 0.017);
}

/** Hairlines round a leaf or along an edge: each [u0, v0, u1, v1]. */
const lines = (m: MeshBuilder, at: Place, n: Vec3, qs: ReadonlyArray<readonly [number, number, number, number]>, d = 0.004, mat = "seam") => {
  for (const [a, b, e, f] of qs) flat(m, mat, at, n, a, b, e, f, d);
};
const outline = (x: Span, y: Span, t = 0.014): Array<[number, number, number, number]> =>
  [[x[0], y[0], x[1], y[0] + t], [x[0], y[1] - t, x[1], y[1]], [x[0], y[0] + t, x[0] + t, y[1] - t], [x[1] - t, y[0] + t, x[1], y[1] - t]];

/** A rod through points, its joints inside one another. */
function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 5): void {
  for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, r, n);
}

/** Horizontal louvre slats over a dark opening: the outline `q`, the slats' spans by height. */
function slats(m: MeshBuilder, at: Place, n: Vec3, x: Span, y: Span, rows: number, cut?: (v: number) => Span): void {
  const pitch = (y[1] - y[0]) / rows;
  const out: Vec3[] = [];
  for (let i = 0; i < rows; i++) {
    const v = y[0] + i * pitch + pitch * 0.14, w = v + pitch * 0.62;
    const [a, b] = cut ? cut(v) : x;
    out.push(at(a, v, 0.014), at(b, v, 0.014), at(b, w, 0.007), at(a, v, 0.014), at(b, w, 0.007), at(a, w, 0.007));
  }
  m.facets("slat", out, n);
}

// --- the centre body's drawing -------------------------------------------------------------

/** The roof's section over half width w, its underside inside the body. */
const roofSection = (w: number, dy = 0): Ring => {
  const half = ARCH.map(([f, y]): [number, number] => [f * w, y + dy]);
  return [[w, 3.2 + dy], ...half, ...half.map(([z, y]): [number, number] => [-z, y]).reverse(), [-w, 3.2 + dy]];
};
const box = (w: number, y0: number, y1: number): Ring => rect(-w, y0, w, y1);

/** Places on the tapered cab side of the right wall (z > 0): t from the taper's start toward end e, d off it. */
const TAPER_L = Math.hypot(END.x - TAPER.x, TAPER.w - END.w);
const onTaper = (e: number): { at: Place; n: Vec3 } => {
  const [ux, uz] = [(END.x - TAPER.x) / TAPER_L, (END.w - TAPER.w) / TAPER_L];
  return { at: (t, y, d) => [e * (TAPER.x + ux * t - uz * d), y, TAPER.w + uz * t + ux * d], n: [-e * uz, 0, ux] };
};

function bodyShell(m: MeshBuilder): void {
  m.scope("machine room", () => {
    const r: Ring = [[ROOM.w, Y0], [ROOM.w, ROOM.slope], [ROOM.topW, ROOM.top], [-ROOM.topW, ROOM.top], [-ROOM.w, ROOM.slope], [-ROOM.w, Y0]];
    m.sweep("paint", "x", r, -ROOM.x, r, ROOM.x);
  });
  m.scope("cab walls", () => {
    for (const e of [-1, 1]) {
      const [a, b, t] = [box(TAPER.w, Y0, EAVE), box(TAPER.w, Y0, EAVE), box(END.w, Y0, EAVE)];
      m.sweep("paint", "x", a, e * (ROOM.x - 0.03), b, e * TAPER.x, false);
      m.sweep("paint", "x", b, e * TAPER.x, t, e * END.x, false);
      for (const [w, x, n] of [[END.w, END.x, e], [TAPER.w, ROOM.x - 0.03, -e]] as const) sheet(m, "paint", box(w, Y0, EAVE).map(([z, y]): Vec3 => [e * x, y, z]), [n, 0, 0]);
    }
  });
  m.scope("roof", () => {
    const [mid, cab, tip] = [roofSection(1.235), roofSection(TAPER.w + 0.045), roofSection(END.w + 0.09)];
    m.sweep("roof", "x", mid, -ROOM.x - 0.02, mid, ROOM.x + 0.02);
    for (const e of [-1, 1]) {
      m.sweep("roof", "x", cab, e * (ROOM.x + 0.01), cab, e * (TAPER.x + 0.02));
      m.sweep("roof", "x", cab, e * (TAPER.x + 0.02), tip, e * (END.x + 0.03));
    }
  });
}

/** The right side (z > 0), read from outside: the door on the taper at the left, behind the window at the right. */
function bodySide(m: MeshBuilder, l: Livery): void {
  const n: Vec3 = [0, 0, 1];
  const wall: Place = (x, y, d) => [x, y, TAPER.w + d];
  const room: Place = (x, y, d) => [x, y, ROOM.w + d];
  const slopeN: Vec3 = [0, ROOM.w - ROOM.topW, ROOM.top - ROOM.slope];
  const sl = Math.hypot(slopeN[1], slopeN[2]);
  const slope: Place = (x, s, d) => [x, ROOM.slope + s * (ROOM.top - ROOM.slope) + (d * slopeN[1]) / sl, ROOM.w - s * (ROOM.w - ROOM.topW) + (d * slopeN[2]) / sl];
  m.scope("upper panels", () => {
    // the light upper panels, their joints and the drip edge under them
    for (const [a, b] of [[-ROOM.x + 0.01, -0.7], [-0.68, 0.87], [0.89, ROOM.x - 0.01]] as const) flat(m, "upper", slope, slopeN, a, 0.03, b, 0.97, 0.005);
    surfacePanel(m, "paint", room, n, rect(-ROOM.x + 0.004, ROOM.slope - 0.035, ROOM.x - 0.004, ROOM.slope - 0.005), -0.002, 0.018);
  });
  m.scope("machine room side", () => {
    lines(m, room, n, [[-ROOM.x + 0.02, 2.165, -1.22, 2.18], [0.9, 2.165, ROOM.x - 0.02, 2.18], [-1.2, 1.17, -1.185, 2.88], [0.885, 1.17, 0.9, 2.88]]);
    for (const x of [[-1.06, -0.3], [-0.03, 0.72]] as const) lines(m, room, n, outline(x, [2.52, 2.86]));
    pane(m, room, n, [-1.72, -1.42], [2.28, 2.8], 0.05, "frosted");
    pane(m, room, n, [1.46, 1.76], [2.28, 2.8], 0.05, "frosted");
  });
  m.scope("grilles", () => {
    // two columns of three meshed openings in one raised frame
    surfacePanel(m, "paint", room, n, rect(-1.17, 1.17, 0.87, 2.46), -0.004, 0.014);
    lines(m, room, n, [[-0.16, 1.17, -0.145, 2.46]], 0.018);
    for (const x of [[-1.1, -0.25], [-0.06, 0.8]] as const)
      for (const y of [[1.24, 1.6], [1.65, 2.0], [2.05, 2.4]] as const) {
        flat(m, "mesh", room, n, x[0], y[0], x[1], y[1], 0.018);
        const wires: Vec3[] = [];
        for (let v = y[0] + 0.045; v < y[1] - 0.02; v += 0.05) for (const [a, b, d] of [[x[0], v, 0.021], [x[1], v, 0.021], [x[1], v + 0.008, 0.021], [x[0], v, 0.021], [x[1], v + 0.008, 0.021], [x[0], v + 0.008, 0.021]] as const) wires.push(room(a, b, d));
        m.facets("seam", wires, n);
      }
  });
  m.scope("plates", () => {
    surfacePanel(m, "plate", room, n, rect(-1.78, 1.58, -1.35, 1.82), -0.004, 0.012);
    lettering(m, room, n, "R", -1.695, 1.7, 0.16, 0.016, false, 0.2);
    lettering(m, room, n, ".", -1.5, 1.7, 0.16, 0.016, false, 0.2);
    lettering(m, room, n, "B", -1.455, 1.7, 0.15, 0.016, false, 0.2);
    // the small h of "Rh.B."
    lines(m, room, n, [[-1.622, 1.62, -1.594, 1.75], [-1.594, 1.677, -1.54, 1.703], [-1.566, 1.62, -1.54, 1.677]], 0.016, "brass");
    surfacePanel(m, "plate", room, n, rect(1.4, 1.58, 1.83, 1.82), -0.004, 0.012);
    lettering(m, room, n, l.number, 1.615, 1.7, 0.17, 0.016, false, 0.2);
    surfacePanel(m, "brass", wall, n, rect(-2.67, 1.59, -2.1, 1.88), -0.004, 0.01);
    flat(m, "plate", wall, n, -2.655, 1.605, -2.115, 1.865, 0.013);
    lines(m, wall, n, [[-2.56, 1.8, -2.21, 1.83], [-2.6, 1.745, -2.17, 1.757], [-2.52, 1.695, -2.25, 1.72], [-2.48, 1.645, -2.29, 1.657]], 0.016, "brass");
  });
  m.scope("class", () => {
    lettering(m, room, n, "G", 1.03, 1.49, 0.075, 0.005, false, 0.18);
    lettering(m, room, n, "6", 1.17, 1.495, 0.065, 0.005, false, 0.18);
    lettering(m, room, n, "6", 1.25, 1.485, 0.065, 0.005, false, 0.18);
    lettering(m, room, n, "I", 1.32, 1.49, 0.075, 0.005, false, 0.18);
    // the small e and the fraction's bar
    lines(m, room, n, [[1.075, 1.454, 1.115, 1.462], [1.075, 1.47, 1.115, 1.478], [1.075, 1.486, 1.115, 1.494], [1.075, 1.462, 1.083, 1.486], [1.107, 1.478, 1.115, 1.486]], 0.005, "brass");
    m.facets("brass", [room(1.2, 1.45, 0.005), room(1.21, 1.45, 0.005), room(1.225, 1.53, 0.005), room(1.2, 1.45, 0.005), room(1.225, 1.53, 0.005), room(1.215, 1.53, 0.005)], n);
    lines(m, room, n, [...outline([1.0, 1.88], [1.33, 1.42], 0.008), [1.13, 1.36, 1.28, 1.39], [1.36, 1.36, 1.62, 1.39], [1.68, 1.36, 1.8, 1.39]], 0.004, "letter");
  });
  m.scope("cab windows", () => {
    pane(m, wall, n, [-2.6, -2.27], [2.28, 3.0], 0.05);
    const { at, n: tn } = onTaper(1);
    pane(m, at, tn, [0.18, 0.5], [2.38, 3.02], 0.05);
    lines(m, at, tn, [[0.02, 2.165, TAPER_L - 0.02, 2.18]]);
    lines(m, wall, n, [[-TAPER.x + 0.02, 2.165, -ROOM.x - 0.02, 2.18]]);
  });
  m.scope("door on the taper", () => {
    const { at, n: tn } = onTaper(-1);
    lines(m, at, tn, [...outline([0.07, 0.57], [1.27, 3.17], 0.016), [0.1, 1.34, 0.54, 1.37]]);
    pane(m, at, tn, [0.2, 0.43], [2.36, 3.03], 0.04);
    block(m, "chrome", -TAPER.x - 0.13, -TAPER.x - 0.03, 2.28, 2.3, 1.27, 1.33);
  });
  m.scope("door", () => {
    lines(m, wall, n, [...outline([2.1, 2.74], [1.2, 3.17], 0.016), [2.16, 1.44, 2.68, 1.47]]);
    pane(m, wall, n, [2.25, 2.57], [2.27, 3.02], 0.05);
  });
  m.scope("handrails", () => {
    const z = ROOM.w + 0.045;
    for (const x of [2.1, 2.76]) {
      m.rod("yellow", [x, 1.17, z], [x, 2.42, z], 0.018, 5);
      for (const y of [1.8, 2.4]) m.rod("yellow", [x, y, TAPER.w - 0.01], [x, y, z], 0.012, 4);
    }
    m.rod("yellow", [-2.8, 1.17, z], [-2.8, 2.42, z], 0.018, 5);
    for (const y of [1.8, 2.4]) m.rod("yellow", [-2.8, y, TAPER.w - 0.02], [-2.8, y, z], 0.012, 4);
    // the rail ahead of the door on the taper, its foot kinked out
    const { at } = onTaper(-1);
    pipe(m, "yellow", [at(0.61, 2.25, 0.045), at(0.61, 1.45, 0.045), at(0.55, 1.27, 0.1)], 0.018, 5);
    for (const y of [1.52, 2.2]) m.rod("yellow", at(0.61, y, -0.01), at(0.61, y, 0.045), 0.012, 4);
    // the drain pipe down the body's corner to the rail
    m.rod("seam", [-2.8, 2.42, z], [-2.8, 3.14, TAPER.w + 0.035], 0.014, 4);
  });
}

/** One ladder under a cab door on the right side: its cheeks, two treads and the plate behind them. */
function ladder(m: MeshBuilder, x: Span): void {
  for (const a of [x[0], x[1] - 0.03]) block(m, "black", a, a + 0.03, 0.42, Y0 + 0.002, 1.2, 1.25);
  for (const y of [0.42, 0.8]) block(m, "deck", x[0] + 0.01, x[1] - 0.01, y, y + 0.03, 1.12, 1.33);
  flat(m, "casing", (u, v, d) => [u, v, 1.14 + d], [0, 0, 1], x[0] + 0.03, 0.46, x[1] - 0.03, 0.8, 0);
  flat(m, "casing", (u, v, d) => [u, v, 1.14 + d], [0, 0, -1], x[0] + 0.03, 0.46, x[1] - 0.03, 0.8, -0.002);
}

/** The +X end of the body: the end wall's windows, the middle lamp, the visor. */
function bodyEnd(m: MeshBuilder): void {
  // read from ahead: u to the reader's right is -z
  const at: Place = (u, y, d) => [END.x + d, y, -u], n: Vec3 = [1, 0, 0];
  m.scope("end windows", () => {
    for (const s of [-1, 1]) pane(m, at, n, s < 0 ? [-0.83, -0.12] : [0.12, 0.83], [2.66, 3.16], 0.07);
    m.rod("chrome", [END.x + 0.05, 2.62, 0.4], [END.x + 0.04, 3.02, 0.62], 0.011, 4);
    lines(m, at, n, [[-0.008, 2.56, 0.008, 3.2]]);
  });
  m.scope("signal lamp", () => lamp(m, END.x + 0.2, 3.04, 0, 0.075, "signal", 0.2));
  m.scope("gasket", () => {
    // the dark gap between the end wall and the turning hood
    const r = hoodSection([0, HOOD_W - 0.06, 2.16, 2.46], Y0 + 0.02);
    m.sweep("black", "x", r, END.x - 0.01, r, HOOD_REAR - 0.03);
  });
  m.scope("visor", () => {
    // the visor flattens toward its tip
    const row = (w: number, h: (y: number) => number, x: (f: number) => number): Vec3[] => [1, -1].flatMap((s) => { const half = ARCH.map(([f, y]): Vec3 => [x(f), h(y), s * f * w]); return s > 0 ? half : half.reverse(); });
    const [a, b] = [row(END.w + 0.085, (y) => y + 0.004, () => END.x - 0.02), row(VISOR.w, (y) => 3.25 + (y - 3.24) * 0.5, (f) => VISOR.x - 0.12 * Math.max(0, f - 0.5))];
    for (let i = 0; i + 1 < a.length; i++) m.slab("roof", [a[i]!, b[i]!, b[i + 1]!, a[i + 1]!], [0, -0.035, 0]);
  });
}

function underBody(m: MeshBuilder): void {
  m.scope("beam", () => block(m, "black", -1.2, 1.2, 0.95, Y0 + 0.002, -0.95, 0.95));
  both(m, ["right side", "left side"], () => {
    m.scope("transformer box", () => {
      block(m, "casing", -0.17, 0.6, 0.62, 1.12, 0.6, 1.17);
      lines(m, (x, y, d) => [x, y, 1.17 + d], [0, 0, 1], [...outline([-0.14, 0.2], [0.68, 1.06], 0.012), ...outline([0.23, 0.57], [0.68, 1.06], 0.012)], 0.004, "black");
    });
    m.scope("air tank", () => {
      const q = (r: number) => ngon(12, r, Math.PI / 12, -0.66, 0.66);
      m.sweep("casing", "z", q(0.29), 0.02, q(0.29), 1.0);
      m.sweep("casing", "z", q(0.29), 1.0, q(0.15), 1.07);
    });
    m.scope("drain", () => { block(m, "black", -1.3, -1.24, 0.8, 1.16, 1.1, 1.16); });
  });
}

// --- the roof's equipment ---------------------------------------------------------------------

/** The pantograph's arms: the lower ones turn on shafts at +-A, the upper ones end at +-T under the head. */
const ARM = { a: 0.42, lower: 1.33, t: 0.06, upper: 1.74, fold: 0.42 };

/** The knee over +x at head height h above the shafts: where the two arms' circles meet, the outer point. */
function kneeAt(h: number): Pt {
  const { a, lower: r1, t, upper: r2 } = ARM;
  const dx = t - a, d = Math.hypot(dx, h);
  const k = (r1 * r1 - r2 * r2 + d * d) / (2 * d), q = Math.sqrt(r1 * r1 - k * k);
  return [a + (k * dx + q * h) / d, (k * h - q * dx) / d];
}

function pantograph(m: MeshBuilder, lift: number): void {
  const h = ARM.fold + (RAIL_COLLECTOR_TOP - 0.05 - PANTO_Y - ARM.fold) * lift, top = PANTO_Y + h;
  const [kx, ky] = kneeAt(h - 0.02);
  m.scope("base", () => {
    for (const s of [-1, 1]) {
      block(m, "frame", PANTO_X - 0.92, PANTO_X + 0.92, 3.5, 3.57, ...side(s, 0.56, 0.66));
      for (const x of [-0.86, 0, 0.86]) block(m, "frame", PANTO_X + x - 0.03, PANTO_X + x + 0.03, 3.3, 3.505, ...side(s, 0.58, 0.64));
    }
    for (const k of [-1, 1]) {
      const x = PANTO_X + k * ARM.a, ring = (r: number, n = 8) => ngon(n, r, Math.PI / n, x, PANTO_Y);
      m.sweep("pantograph", "z", ring(0.042), -0.5, ring(0.042), 0.5, false);
      for (const s of [-1, 1]) {
        // the ribbed insulator at each end of the shaft and its cap
        const ribs = [0.05, 0.09, 0.05, 0.09, 0.05, 0.09, 0.05];
        for (let i = 0; i < 6; i++) m.sweep("insulator", "z", ring(ribs[i]!, 6), s * (0.5 + Math.floor((i + 1) / 2) * 0.09 - (i % 2 ? 0.02 : 0)), ring(ribs[i + 1]!, 6), s * (0.5 + Math.floor((i + 2) / 2) * 0.09 - (i % 2 ? 0 : 0.02)), false);
        m.sweep("pantograph", "z", ring(0.055, 6), s * 0.765, ring(0.03, 6), s * 0.82);
        block(m, "frame", x - 0.03, x + 0.03, 3.56, PANTO_Y - 0.03, ...side(s, 0.6, 0.63));
      }
    }
  });
  m.scope("spring box", () => {
    const q: Ring = [[PANTO_X - 0.35, 3.54], [PANTO_X + 0.35, 3.54], [PANTO_X + 0.4, 3.64], [PANTO_X + 0.28, 3.8], [PANTO_X - 0.28, 3.8], [PANTO_X - 0.4, 3.64]];
    m.sweep("frame", "z", q, -0.2, q, 0.2);
  });
  m.scope("arms", () => {
    for (const k of [-1, 1]) {
      for (const s of [-1, 1]) {
        const knee: Vec3 = [PANTO_X + k * kx, PANTO_Y + ky, s * 0.54];
        m.rod("pantograph", [PANTO_X + k * ARM.a, PANTO_Y, s * 0.44], knee, 0.036, 6);
        m.rod("pantograph", knee, [PANTO_X + k * ARM.t, top - 0.02, s * 0.4], 0.02, 5);
        // the diagonal brace to the head's other end
        m.rod("pantograph", knee, [PANTO_X + k * ARM.t, top - 0.02, -s * 0.4], 0.011, 3, false);
      }
    }
  });
  m.scope("head", () => {
    for (const d of [-0.12, 0.12]) {
      const x = PANTO_X + d;
      block(m, "carbon", x - 0.03, x + 0.03, top, top + 0.05, -0.55, 0.55);
      for (const s of [-1, 1]) {
        m.rod("pantograph", [x, top + 0.022, s * 0.54], [x, top - 0.02, s * 0.74], 0.018, 5);
        m.rod("pantograph", [x, top - 0.02, s * 0.74], [x, top - 0.16, s * 0.82], 0.018, 5);
      }
    }
    block(m, "pantograph", PANTO_X - 0.15, PANTO_X + 0.15, top - 0.035, top + 0.002, -0.43, -0.37);
    block(m, "pantograph", PANTO_X - 0.15, PANTO_X + 0.15, top - 0.035, top + 0.002, 0.37, 0.43);
  });
}

function insulatorPost(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  m.prism("insulator", ngon(6, 0.035, 0, x, z), y0, y1);
  const step = (y1 - y0 - 0.04) / 3;
  for (let i = 0; i < 3; i++) m.loft("insulator", ngon(6, 0.085, 0, x, z), y0 + 0.03 + i * step, ngon(6, 0.045, 0, x, z), y0 + 0.03 + (i + 0.75) * step);
}

function roof(m: MeshBuilder): void {
  both(m, ["right roof", "left roof"], () => {
    m.scope("roof rail", () => {
      block(m, "black", -2.45, 2.45, 3.43, 3.46, 0.86, 1.08);
      for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) block(m, "black", x - 0.02, x + 0.02, 3.3, 3.435, 0.94, 1.0);
    });
    m.scope("busbar", () => {
      for (const x of [0.25, 0.62, 1.15, 1.5]) insulatorPost(m, x, 0.42, 3.42, 3.74);
      m.rod("copper", [0.25, 3.755, 0.42], [1.5, 3.755, 0.42], 0.016, 5);
      m.rod("copper", [1.5, 3.755, 0.42], [PANTO_X - 0.82, 3.6, 0.52], 0.014, 5);
    });
  });
  m.rod("copper", [0.25, 3.755, 0.42], [-0.25, 3.755, -0.42], 0.016, 5);
  m.scope("pantographs", () => {
    m.scope("front pantograph", () => pantograph(m, 0));
    m.scope("rear pantograph", () => m.turned(0, () => liftable(m, "pantograph", (mm, lift) => pantograph(mm, lift))));
  });
}

// --- the engine unit's body: hood, walkway, lamps, buffer, plough (the +X unit) ----------------------

function hoodSection([, w, s, t]: (typeof HOOD)[number], y0: number = DECK_Y[1] - 0.02): Ring {
  const half: Array<[number, number]> = [[w, y0], [w, s], [w - 0.035, s + (t - s) * 0.42], [w - 0.13, s + (t - s) * 0.78], [w * 0.62, t - 0.012], [w * 0.25, t]];
  return [...half, ...half.map(([z, y]): [number, number] => [-z, y]).reverse()];
}
const crownAt = (x: number): number => {
  for (let i = 1; i < HOOD.length; i++) {
    const [a, b] = [HOOD[i - 1]!, HOOD[i]!];
    if (x <= b[0]) return a[3] + ((b[3] - a[3]) * (x - a[0])) / (b[0] - a[0]);
  }
  return HOOD[HOOD.length - 1]![3];
};

/** A round lamp facing +x: the housing, its bright rim and the lens (x at the rim). */
function lamp(m: MeshBuilder, x: number, y: number, z: number, r: number, lens: string, deep: number): void {
  const n = r > 0.1 ? 12 : 8, ring = (k: number): Ring => ngon(n, k, Math.PI / n, z, y);
  const face = (mat: string, k: number, at: number, dir: number) => sheet(m, mat, ring(k).map(([a, b]): Vec3 => [at, b, a]), [dir, 0, 0]);
  const rim = lens === "lampHead" ? "chrome" : "black";
  face("black", r * 0.6, x - deep, -1);
  m.sweep("black", "x", ring(r * 0.6), x - deep, ring(r * 0.97), x - deep * 0.55, false);
  m.sweep("black", "x", ring(r * 0.97), x - deep * 0.55, ring(r * 0.97), x - 0.05, false);
  m.sweep(rim, "x", ring(r), x - 0.05, ring(r), x, false);
  face(rim, r, x - 0.05, -1);
  face(rim, r, x, 1);
  face(lens, r * 0.86, x + 0.005, 1);
}

/** The motor's round cover: its flange, the dome and the cap with its lug, on side z > 0 or the mirror of it. */
function motorCover(m: MeshBuilder, s: number): void {
  const q = (r: number, n = 14): Ring => ngon(n, r, Math.PI / n, JACK.x + 0.02, 1.535);
  const z = (d: number) => s * (HOOD_W + d);
  const sw = (mat: string, r0: number, d0: number, r1: number, d1: number, caps = false) => m.sweep(mat, "z", q(r0), z(d0), q(r1), z(d1), caps);
  sw("seam", 0.305, -0.01, 0.305, 0.022, true);
  sw("paint", 0.262, 0.01, 0.255, 0.1);
  sw("paint", 0.255, 0.1, 0.18, 0.19);
  sw("paint", 0.18, 0.19, 0.115, 0.215, true);
  sw("upper", 0.112, 0.2, 0.095, 0.262, true);
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / 3;
    m.rod("seam", [JACK.x + 0.02 + 0.09 * Math.cos(a), 1.535 + 0.09 * Math.sin(a), z(0.235)], [JACK.x + 0.02 + 0.17 * Math.cos(a), 1.535 + 0.17 * Math.sin(a), z(0.235)], 0.014, 4);
  }
}

function hood(m: MeshBuilder): void {
  m.scope("shell", () => {
    for (let i = 0; i + 1 < HOOD.length; i++) m.sweep("paint", "x", hoodSection(HOOD[i]!), HOOD[i]![0], hoodSection(HOOD[i + 1]!), HOOD[i + 1]![0], false);
    for (const [i, n] of [[0, -1], [HOOD.length - 1, 1]] as const) sheet(m, "paint", hoodSection(HOOD[i]!).map(([z, y]): Vec3 => [HOOD[i]![0], y, z]), [n, 0, 0]);
  });
  m.scope("joint", () => {
    // the raised band over the joint between the hood's two halves
    const r = hoodSection([0, HOOD_W + 0.014, 2.22, 2.505], DECK_Y[1] - 0.01);
    m.sweep("seam", "x", r, JOINT - 0.03, r, JOINT + 0.03);
  });
  m.scope("roof hatch", () => {
    const y = (x: number) => crownAt(x);
    for (const [a, b, w] of [[3.6, 4.3, 0.3], [5.08, 5.62, 0.42]] as const) {
      const sec = (x: number) => box(w, y(x) - 0.02, y(x) + 0.03);
      m.sweep("paint", "x", sec(a), a, sec(b), b);
      for (const s of [-1, 1]) block(m, "seam", b - 0.16, b - 0.08, y(b) - 0.02, y(b) + 0.05, ...side(s, w - 0.03, w + 0.06));
    }
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "grille side" : "louvre side", () => {
      const at: Place = (x, y, d) => [x, y, s * (HOOD_W + d)], n: Vec3 = [0, 0, s];
      motorCover(m, s);
      lines(m, at, n, [[HOOD_REAR + 0.02, 1.945, JOINT - 0.04, 1.96]]);
      m.scope("latches", () => { for (const x of [3.76, 4.56]) block(m, "seam", x - 0.07, x + 0.07, 1.965, 1.99, ...side(s, HOOD_W - 0.005, HOOD_W + 0.03)); });
      m.scope("openings", () => {
        for (const [x, k] of [[[3.54, 3.8], 1], [[4.56, 4.83], -1]] as const) {
          // the lower corner nearest the motor cover is cut off
          const [y0, y1] = [1.37, 1.83], cut = 0.13;
          const ring = (g: number): Ring => k > 0
            ? [[x[0] - g, y0 - g], [x[1] - cut, y0 - g], [x[1] + g, y0 + cut], [x[1] + g, y1 + g], [x[0] - g, y1 + g]]
            : [[x[0] + cut, y0 - g], [x[1] + g, y0 - g], [x[1] + g, y1 + g], [x[0] - g, y1 + g], [x[0] - g, y0 + cut]];
          surfacePanel(m, s > 0 ? "upper" : "seam", at, n, ring(s > 0 ? 0.02 : 0.008), -0.004, 0.005);
          sheet(m, s > 0 ? "mesh" : "louvre", ring(0).map(([a, b]) => at(a, b, 0.008)), n);
          if (s < 0) slats(m, at, n, x, [y0 + 0.01, y1 - 0.01], 9, (v) => { const c0 = Math.max(0, cut - (v - y0)); return k > 0 ? [x[0] + 0.012, x[1] - 0.012 - c0] : [x[0] + 0.012 + c0, x[1] - 0.012]; });
        }
        if (s < 0) for (const x of [[3.57, 3.79], [3.87, 4.09], [4.28, 4.5], [4.57, 4.79]] as const) {
          flat(m, "louvre", at, n, x[0], 2.0, x[1], 2.18, 0.003);
          slats(m, at, n, x, [2.0, 2.18], 4);
        }
        else {
          // the two-leaf hatch ahead of the joint
          surfacePanel(m, "seam", at, n, rect(5.08, 1.29, 5.82, 1.97), -0.004, 0.005);
          for (const [a, b] of [[5.095, 5.443], [5.457, 5.805]] as const) surfacePanel(m, "paint", at, n, rect(a, 1.305, b, 1.955), -0.003, 0.016);
          m.rod("seam", [5.45, 1.34, s * (HOOD_W + 0.03)], [5.45, 1.92, s * (HOOD_W + 0.03)], 0.012, 4);
          block(m, "steel", 5.41, 5.49, 1.58, 1.68, ...side(s, HOOD_W + 0.01, HOOD_W + 0.05));
        }
      });
      m.scope("pipe", () => {
        const z = s * (HOOD_W + 0.03);
        pipe(m, "steel", [[HOOD_REAR + 0.02, 2.225, z], [5.5, 2.225, z], [5.76, 2.3, s * (HOOD_W - 0.06)], [6.02, 2.3, s * 0.8], [6.02, 2.3, 0]], 0.019, 5);
      });
    });
  hoodFront(m);
}

function hoodFront(m: MeshBuilder): void {
  const at: Place = (u, y, d) => [HOOD_FRONT + d, y, -u], n: Vec3 = [1, 0, 0];
  m.scope("front door", () => {
    surfacePanel(m, "seam", at, n, rect(-0.42, 1.29, 0.42, 1.96), -0.004, 0.006);
    surfacePanel(m, "paint", at, n, rect(-0.405, 1.305, 0.405, 1.945), -0.003, 0.018);
    for (const u of [-0.42, 0.42]) for (const y of [1.42, 1.82]) surfacePanel(m, "seam", at, n, rect(u - 0.03, y - 0.04, u + 0.03, y + 0.04), 0, 0.028);
    block(m, "steel", HOOD_FRONT + 0.01, HOOD_FRONT + 0.06, 1.5, 1.62, -0.025, 0.025);
  });
}

/** The black front below the hood, the walkway and what stands on it. */
function platform(m: MeshBuilder): void {
  const [y0, y1] = DECK_Y;
  m.scope("walkway", () => {
    // counter-clockwise from above
    const strip = (s: number, q: ReadonlyArray<Pt>): Ring => (s > 0 ? q.map(([x, z]): [number, number] => [x, z]) : q.map(([x, z]): [number, number] => [x, -z]).reverse());
    const slab = (r: Ring) => { m.prism("black", r, y0, y1, false); m.cap("deck", r, y1); m.cap("black", r, y0, false); };
    slab([[HOOD_REAR - 0.02, DECK_W], [6.04, DECK_W], [6.04, -DECK_W], [HOOD_REAR - 0.02, -DECK_W]]);
    for (const s of [-1, 1]) {
      slab(strip(s, [[3.1, DECK_W], [HOOD_REAR - 0.02, DECK_W], [HOOD_REAR - 0.02, 1.0], [3.1, 1.2]]));
      slab(strip(s, [[6.04, DECK_W], [6.42, DECK_W], [6.5, DECK_W - 0.1], [6.5, 0.86], [6.04, 0.86]]));
      block(m, "deck", 3.5, 6.3, y0 - 0.05, y0 + 0.002, ...side(s, DECK_W - 0.05, DECK_W - 0.005));
    }
  });
  m.scope("head stock", () => {
    block(m, "black", 5.98, 6.06, 0.44, y1 + 0.002, -0.86, 0.86);
    // the folded gangway plate with its hinges
    block(m, "casing", 6.05, 6.085, 0.95, 1.29, -0.24, 0.24);
    for (const z of [-0.2, 0.2]) block(m, "black", 6.07, 6.12, 0.86, 1.02, z - 0.06, z + 0.06);
    m.rod("black", [6.12, 0.85, -0.62], [6.12, 0.85, 0.62], 0.02, 5);
    for (const s of [-1, 1]) block(m, "casing", 5.76, 6.04, 0.5, y0 + 0.002, ...side(s, 0.84, 1.0));
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      block(m, "black", 6.2, 6.4, y1 - 0.01, 1.35, ...side(s, 0.98, 1.14));
      lamp(m, 6.44, 1.49, s * 1.06, 0.165, "lampHead", 0.26);
      pipe(m, "black", [[6.32, 1.64, s * 1.02], [6.32, 1.74, s * 1.03], [6.32, 1.74, s * 1.09], [6.32, 1.64, s * 1.1]], 0.008, 4);
    }
    block(m, "seam", 5.94, 6.16, 2.13, 2.17, -0.05, 0.05);
    block(m, "seam", 5.96, 6.0, 2.0, 2.16, -0.09, 0.09);
    lamp(m, 6.3, 2.24, 0, 0.115, "lampHead", 0.18);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      pipe(m, "black", [[6.12, 1.28, s * 0.62], [6.26, 1.2, s * 0.62], [6.3, 0.95, s * 0.6], [6.24, 0.78, s * 0.52]], 0.028, 4);
      // the hand lever or cable of the electric train line beside the hood
      pipe(m, "black", [[6.05, 1.93, -s * 0.72], [6.14, 1.93, -s * 0.72], [6.14, 1.5, -s * 0.72], [6.1, 1.24, -s * 0.6]], 0.014, 4);
    }
    pipe(m, "black", [[6.08, 1.78, 0.86], [6.2, 1.5, 0.92], [6.36, 0.98, 0.94], [6.34, 0.84, 0.86], [6.16, 0.98, 0.74]], 0.024, 4);
    m.rod("seam", [6.02, 1.86, 0.84], [6.1, 1.72, 0.87], 0.04, 6);
  });
}

/** The number on the hood's door and the end's mark (I ahead, II behind) on the gangway plate. */
function numberPlates(m: MeshBuilder, l: Livery, end: 1 | 2): void {
  const at: Place = (u, y, d) => [HOOD_FRONT + d, y, -u], n: Vec3 = [1, 0, 0];
  m.scope("number plate", () => {
    surfacePanel(m, "plate", at, n, rect(-0.225, 1.67, 0.225, 1.9), 0.012, 0.034);
    lettering(m, at, n, l.number, 0, 1.785, 0.175, 0.038, false, 0.2);
    lines(m, at, n, (end === 1 ? [0] : [-0.02, 0.02]).map((u) => [u - 0.006, 1.13, u + 0.006, 1.2] as const), 0.108, "yellow");
  });
}

/** The centre buffer, the screw coupling on either side of it and the snow plough. */
function drawgear(m: MeshBuilder): void {
  const y = 0.62;
  m.scope("centre buffer", () => {
    const r = (k: number) => ngon(12, k, Math.PI / 12, 0, y);
    m.sweep("black", "x", r(0.15), 6.05, r(0.15), 6.32);
    m.sweep("casing", "x", r(0.1), 6.31, r(0.1), 6.58, false);
    const head = roundRect(-0.285, 0.285, y - 0.165, y + 0.165, 0.05, 2);
    m.sweep("plough", "x", head.map(([z, v]): [number, number] => [z * 0.8, y + (v - y) * 0.8]), 6.55, head, 6.6);
    m.sweep("plough", "x", head, 6.6, head, GE66_HALF);
  });
  m.scope("couplings", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.47;
      block(m, "black", 6.05, 6.24, 0.66, 0.74, ...side(s, 0.43, 0.51));
      for (const d of [-0.05, 0.05]) m.rod("steel", [6.22, 0.7, z + d * 0.4], [6.36, 0.5, z + d], 0.017, 5);
      m.rod("steel", [6.36, 0.5, z - 0.1], [6.36, 0.5, z + 0.1], 0.026, 6);
    }
  });
  m.scope("snow plough", () => {
    // the blade's plan from the notch out: ahead, then curving back along the engine: [z, x, its top]
    const plan = [[0, 6.54, 0.44], [0.36, 6.36, 0.46], [0.36, 6.36, 0.66], [0.8, 6.08, 0.7], [1.1, 5.8, 0.73], [1.26, 5.46, 0.78]] as const;
    for (const s of [-1, 1]) {
      const p = (i: number, top: boolean): Vec3 => { const [z, x, h] = plan[i]!; const v = top ? h : 0.11; return [x - 0.09 * v, v, s * z]; };
      for (const i of [0, 2, 3, 4]) m.slab("plough", [p(i, false), p(i + 1, false), p(i + 1, true), p(i, true)], [-0.03, 0, 0]);
      for (const v of [0.3, 0.52]) block(m, "black", 5.62, 5.86, v, v + 0.05, ...side(s, 0.86, 0.98));
      block(m, "black", 5.55, 5.72, 0.28, 0.72, ...side(s, 0.9, 1.0));
    }
  });
}

// --- the wheels, shafts and rods ---------------------------------------------------------------

const pinAt = (x: number, y: number, phi: number): [number, number] => [x + GE66_CRANK * Math.cos(phi), y + GE66_CRANK * Math.sin(phi)];

// The steam locomotives' "running" clip, as the Ce 6/8 II plays it: one cycle is one turn of
// the wheels. Every pin of a side has one crank radius and one phase, so a side's rods are
// one part that runs round the crank circle without turning.
const RUN_TIMES = Array.from({ length: ROLLING_SAMPLES + 1 }, (_, k) => Math.round(((k * Math.PI * 2 * WHEEL_R) / ROLLING_SPEED / ROLLING_SAMPLES) * 1e6) / 1e6);
const turnAt = (k: number): number => (-2 * Math.PI * k) / ROLLING_SAMPLES;
const spinTrack = (node: string): AnimationTrack => ({ node, path: "rotation", values: RUN_TIMES.flatMap((_, k) => [0, 0, Math.sin(turnAt(k) / 2), Math.cos(turnAt(k) / 2)]) });
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** A flat bar between two points on side s, tapering from half height a to b, with a groove in its face. */
function bar(m: MeshBuilder, s: number, A: Pt, B: Pt, a: number, b: number, z0: number, z1: number): void {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), v = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L] as const;
  const ring = (k: number, t0: number, t1: number): Ring => ([[t0, -a * k], [t1, -b * k], [t1, b * k], [t0, a * k]] as const).map(([t, w]) => [A[0] + (B[0] - A[0]) * t + v[0] * w, A[1] + (B[1] - A[1]) * t + v[1] * w] as [number, number]);
  disc(m, "rod", ring(1, 0, 1), s, z0, z1);
  sheet(m, "rodFill", ring(0.38, 0.12, 0.88).map(([x, y]): Vec3 => [x, y, s * (z1 + 0.003)]), [0, 0, s]);
}

/** A crank outside the frame: the round web with its balance, the arm to the pin. */
function crank(m: MeshBuilder, s: number, x: number, y: number, phi: number, r: number, z0 = 0.6): void {
  const [c0, s0] = [Math.cos(phi), Math.sin(phi)];
  // an egg: round about the axle, narrowing to the pin
  const egg: Ring = [];
  for (let i = 0; i < 12; i++) {
    const t = Math.PI * 0.32 + (i / 11) * Math.PI * 1.36;
    egg.push([x + r * Math.cos(t + phi), y + r * Math.sin(t + phi)]);
  }
  for (const t of [-0.9, 0, 0.9]) egg.push([x + GE66_CRANK * c0 + 0.09 * Math.cos(phi + t), y + GE66_CRANK * s0 + 0.09 * Math.sin(phi + t)]);
  disc(m, "crank", egg, s, 0.9, 0.94);
  disc(m, "crank", ngon(8, 0.055, 0, x, y), s, z0, 0.952, false);
}

/** One engine unit's wheels, shaft, frame and rods (e = +1 the front one); `n` is its first wheelset's number. */
function driveUnit(m: MeshBuilder, e: number, n: number, tracks: AnimationTrack[]): void {
  const half = e > 0 ? "front" : "rear";
  // the unit's pivot as MeshCore.bogie sets it (its axles' mean, to the millimetre): the rods' translations are relative to it
  const pivot = [r3(GE66_AXLES.reduce((t, d) => t + e * d, 0) / GE66_AXLES.length), r3(AXLE_Y)] as const;
  const phiOf = (s: number) => (s > 0 ? PHI : PHI + Math.PI / 2);
  const sides = (fn: (s: number) => void) => { for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => fn(s)); };
  GE66_AXLES.forEach((d, i) => {
    const name = `wheelset-${n + i}`, x = e * d;
    m.scope("wheelset", () => m.spin(name, [x, AXLE_Y, 0], () => {
      const axle = ngon(8, 0.075, 0, x, AXLE_Y);
      m.sweep("steel", "z", axle, -0.67, axle, 0.67, false);
      sides((s) => {
        const q = (r: number): Ring => ngon(WHEEL_N, r, Math.PI / 2 + Math.PI / WHEEL_N, x, AXLE_Y);
        disc(m, "tyre", q(WHEEL_R), s, 0.665, 0.8);
        sheet(m, "wheel", q(WHEEL_R - 0.065).map(([a, b]): Vec3 => [a, b, s * 0.803]), [0, 0, s]);
        crank(m, s, x, AXLE_Y, phiOf(s), 0.175);
      });
    }));
    tracks.push(spinTrack(name));
  });
  m.scope("frame", () => sides((s) => {
    const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
    // the outside frame plate, the axle boxes with their springs below it
    disc(m, "black", [[1.42, 0.62], [1.56, 0.42], [5.6, 0.42], [5.78, 0.62], [5.78, 1.09], [1.42, 1.09]].map(([x, y]): [number, number] => [e * x!, y!]), s, 0.82, 0.85);
    for (const d of GE66_AXLES) {
      block(m, "casing", ...X(d - 0.13, d + 0.13), 0.38, 0.8, ...side(s, 0.845, 0.882));
      disc(m, "black", [[d - 0.33, 0.37], [d - 0.07, 0.235], [d + 0.07, 0.235], [d + 0.33, 0.37], [d + 0.33, 0.4], [d - 0.33, 0.4]].map(([x, y]): [number, number] => [e * x!, y!]), s, 0.83, 0.886);
    }
    // the jackshaft's gear case, round below, and its bearing ring
    const cx = e * JACK.x, R = 0.6;
    const arc = Array.from({ length: 11 }, (_, k): [number, number] => { const a = Math.PI + 0.28 + ((Math.PI - 0.56) * k) / 10; return [cx + R * Math.cos(a), JACK.y + R * Math.sin(a)]; });
    disc(m, "casing", [...arc, [cx + R * 0.96, 1.1], [cx - R * 0.96, 1.1]], s, 0.7, 0.889);
    m.tube("black", "z", cx, JACK.y, 0.395, 0.33, s * 0.86, s * 0.896, 18);
  }));
  m.scope("cross beams", () => { for (const x of [1.36, 2.55, 5.86]) block(m, "black", e * x - 0.05, e * x + 0.05, 0.62, 1.08, -0.83, 0.83); });
  m.scope("jackshaft", () => {
    const name = `jackshaft-${half}`, x = e * JACK.x;
    m.spin(name, [x, JACK.y, 0], () => sides((s) => crank(m, s, x, JACK.y, phiOf(s), 0.19, 0.72)));
    tracks.push(spinTrack(name));
  });
  for (const s of [-1, 1]) {
    const phi = phiOf(s), [O, M, I] = [pinAt(e * GE66_AXLES[0], AXLE_Y, phi), pinAt(e * GE66_AXLES[1], AXLE_Y, phi), pinAt(e * GE66_AXLES[2], AXLE_Y, phi)] as const, J = pinAt(e * JACK.x, JACK.y, phi);
    const name = `rods-${half}-${s > 0 ? "right" : "left"}`;
    m.spin(name, [O[0], O[1], 0], () => {
      const boss = (p: Pt, r: number, z0: number, z1: number, mat = "rod") => disc(m, mat, ngon(8, r, Math.PI / 8, p[0], p[1]), s, z0, z1, mat === "rod");
      m.scope("coupling rods", () => {
        for (const [a, b] of [[O, M], [M, I]] as const) bar(m, s, a, b, 0.04, 0.04, 0.955, 0.985);
        [O, M, I].forEach((p, k) => { boss(p, 0.085, 0.948, 0.992); boss(p, 0.05, 0.93, k === 2 ? 1.075 : 1.03, "pin"); });
      });
      m.scope("slanted rod", () => {
        bar(m, s, J, I, 0.06, 0.04, 1.005, 1.04);
        boss(I, 0.08, 1.0, 1.046);
        // the split bearing about the jackshaft's pin
        disc(m, "rod", rect(J[0] - 0.09, J[1] - 0.12, J[0] + 0.09, J[1] + 0.12), s, 0.95, 1.05);
        boss(J, 0.06, 0.93, 1.085, "pin");
      });
    });
    tracks.push({ node: name, path: "translation", values: RUN_TIMES.flatMap((_, k) => { const p = pinAt(e * GE66_AXLES[0], AXLE_Y, phi + turnAt(k)); return [p[0] - pivot[0], p[1] - pivot[1], 0]; }) });
  }
}

/** The RhB Ge 6/6 I in a livery. */
export function rhbGe66(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => {
    bodyShell(m);
    both(m, ["right side", "left side"], () => bodySide(m, l));
    both(m, ["front end", "rear end"], () => bodyEnd(m));
    m.scope("under the body", () => underBody(m));
  });
  m.scope("roof equipment", () => roof(m));
  const tracks: AnimationTrack[] = [];
  m.scope("engine units", () => {
    for (const e of [1, -1])
      m.scope(e > 0 ? "front unit" : "rear unit", () => m.bogie(() => {
        const draw = () => {
          m.scope("hood", () => { hood(m); numberPlates(m, l, e > 0 ? 1 : 2); });
          m.scope("platform", () => platform(m));
          m.scope("drawgear", () => drawgear(m));
          // the ladders under the cab's two doors stand over the wheels and turn with them
          m.scope("ladders", () => { ladder(m, [2.17, 2.66]); m.turned(0, () => ladder(m, [-3.16, -2.68])); });
        };
        if (e > 0) draw();
        else m.turned(0, draw);
        m.scope("running gear", () => driveUnit(m, e, e > 0 ? 1 : 4, tracks));
      }));
  });
  m.animate({ name: RUNNING_CLIP, times: RUN_TIMES, tracks, drive: { drive: "distance", speed: ROLLING_SPEED } });
  return m;
}

// --- low level of detail ------------------------------------------------------------

/** The distant model: the tapered centre body with its arched roof, both hoods, the walkways and the engine units (no pantograph). */
export function rhbGe66Lod(v?: ParamValues): MeshBuilder {
  const [Z, X0, X1, W1] = [ROOM.w, TAPER.x, END.x, END.w];
  const half: Pt[] = [[X1, -W1], [X1, W1], [X0, Z], [-X0, Z]];
  const plan: Pt[] = [...half, ...half.map(([x, z]): Pt => [-x, -z])];
  const walls = (m: MeshBuilder) => plan.forEach(([x, z], i) => {
    const [u, w] = plan[(i + 1) % plan.length]!;
    lodPolygon(m, "paint", [[x, Y0, z], [u, Y0, w], [u, EAVE, w], [x, EAVE, z]], [Math.abs(x + u) > 0.1 ? (x + u) / 2 : 0, 0, (z + w) * 0.8]);
  });
  const roofOver = (m: MeshBuilder) => {
    // the flat crown, the slopes along the sides, and at each end one over the wall and one over each taper
    const [TX, TZ, TY] = [3.2, 0.75, 3.46];
    const top = (e: number, s: number): Vec3 => [e * TX, TY, s * TZ];
    lodPolygon(m, "roof", [top(1, 1), top(-1, 1), top(-1, -1), top(1, -1)], [0, 1, 0]);
    for (const s of [-1, 1]) lodPolygon(m, "roof", [[X0, EAVE, s * Z], [-X0, EAVE, s * Z], top(-1, s), top(1, s)], [0, 1, s]);
    for (const e of [-1, 1]) {
      lodPolygon(m, "roof", [[e * X1, EAVE, -W1], [e * X1, EAVE, W1], top(e, 1), top(e, -1)], [e, 1, 0]);
      for (const s of [-1, 1]) lodPolygon(m, "roof", [[e * X0, EAVE, s * Z], [e * X1, EAVE, s * W1], top(e, s)], [e, 1, s]);
    }
  };
  const parts: LodPart[] = [{ draw: (m) => m.scope("body", () => { walls(m); roofOver(m); }) }];
  const panes = (mat: string, spans: ReadonlyArray<readonly [Span, Span]>, optional?: number) => parts.push({
    ...(optional === undefined ? {} : { optional }),
    draw: (m) => m.scope("side panes", () => { for (const [x, y] of spans) for (const e of [-1, 1]) lodPolygon(m, mat, [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]].map(([a, b]): Vec3 => [e * a!, b!, e * (Z + 0.015)]), [0, 0, e]); }),
  });
  panes("mesh", [[[-1.1, 0.8], [1.24, 2.4]]]);
  panes(LOD_GLASS, [[[-2.6, -2.27], [2.28, 3.0]], [[2.25, 2.57], [2.27, 3.02]]], 3);
  panes("frosted", [[[-1.72, -1.42], [2.28, 2.8]], [[1.46, 1.76], [2.28, 2.8]]], 2);
  for (const e of [-1, 1]) {
    parts.push({ optional: 4, draw: (m) => m.scope("end panes", () => lodPolygon(m, LOD_GLASS, [[-0.83, 2.66], [0.83, 2.66], [0.83, 3.16], [-0.83, 3.16]].map(([z, y]): Vec3 => [e * (X1 + 0.015), y!, z!]), [e, 0, 0])) });
    parts.push({ draw: (m) => m.scope(e > 0 ? "front hood" : "rear hood", () => {
      const w = HOOD_W, t = 0.72, y0 = DECK_Y[1], F = HOOD_FRONT;
      for (const s of [-1, 1]) {
        lodPolygon(m, "paint", [[e * X1, y0, s * w], [e * F, y0, s * w], [e * F, 2.12, s * w], [e * X1, 2.24, s * w]], [0, 0, s]);
        lodPolygon(m, "paint", [[e * X1, 2.24, s * w], [e * F, 2.12, s * w], [e * F, 2.3, s * t], [e * X1, 2.52, s * t]], [0, 1, s]);
      }
      lodPolygon(m, "paint", [[e * X1, 2.52, -t], [e * F, 2.3, -t], [e * F, 2.3, t], [e * X1, 2.52, t]], [0, 1, 0]);
      lodPolygon(m, "paint", [[e * F, y0, -w], [e * F, y0, w], [e * F, 2.12, w], [e * F, 2.3, t], [e * F, 2.3, -t], [e * F, 2.12, -w]], [e, 0, 0]);
    }) });
    parts.push({ draw: (m) => m.scope("running gear", () => {
      for (const s of [-1, 1]) lodPolygon(m, "black", [[1.4, 0.1], [6.4, 0.1], [GE66_HALF, 0.9], [1.4, 0.9]].map(([x, y]): Vec3 => [e * x!, y!, s * 0.9]), [0, 0, s]);
      lodPolygon(m, "black", [[e * 6.4, 0.1, -0.9], [e * 6.4, 0.1, 0.9], [e * GE66_HALF, 0.9, 0.9], [e * GE66_HALF, 0.9, -0.9]], [e, 0, 0]);
    }) });
  }
  parts.push({ draw: (m) => m.scope("walkway", () => lodPrism(m, "black", [[6.5, -DECK_W], [6.5, DECK_W], [-6.5, DECK_W], [-6.5, -DECK_W]], 0.9, DECK_Y[1], "deck")) });
  return fitParts({ ...LOD_PALETTE, ...paletteOf(liveryOf(v)) }, parts, 100);
}
