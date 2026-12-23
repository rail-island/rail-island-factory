// The SBB Ce 6/8 II "Krokodil" (proc-vehicle-sbb-ce68, SLM Winterthur and MFO
// Oerlikon, 1919-22): the (1'C)(C1') rod-drive freight electric of the Gotthard,
// measured on the reference photographs (assets/sbb-ce68/SOURCES.md) over the
// 16.5 m wheelbase of the works sheet; features and measurements in
// docs/models/recognisable-locos.md "sbb-ce68":
//
// - the short centre body on the box locomotive kit (boxLocoKit.ts): its corners cut
//   off by a door with a narrow window, two front windows with the number between
//   them, the arched roof running out over each end as a visor; the two sides differ;
// - the hoods, their own lofts: 2.0 m wide on walkways 2.7 m wide, level behind and
//   sloping down over the front third, three pairs of louvred doors a side, the black
//   recess with the two motor bearing covers;
// - the running gear, each half one turning unit: three drivers, the jackshaft under
//   the hood, the shaft with the fan-shaped balance weight ahead of the first driver
//   and the triangular rod over both; the leading axle is a unit of its own;
// - brown is 14253 as preserved by SBB Historic, green 14282 in the Sinsheim museum.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { AnimationTrack, Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { buildBoxLoco, shellOf, type EndItem, type LocoSpec, type SideItem } from "./boxLocoKit.ts";
import { KIT_PALETTE, c, onEnd, onSide, rect, roundRect, surfacePanel, type Place } from "./czElectricKit.ts";
import type { Band } from "./cd163.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { enumParam } from "./emuParts.ts";
import { liftable } from "./liftable.ts";
import { letters, wordWidth } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";
import { fitLod, lodPolygon, lodSideBox, windowBands, type LodPart, type LodShell } from "./lodKit.ts";
import { RUNNING_CLIP } from "./steamGear.ts";
import { ROLLING_SAMPLES, ROLLING_SPEED } from "./rolling.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Pt = readonly [number, number];

/** Half the length over the buffers (19.46 m); the buffer beam's face and the walkway's end. */
const HALF = 9.73;
const BEAM = 9.2;

// --- the centre body ------------------------------------------------------------------

/** The end wall's |x| and half width; the corner doors run back at 45 degrees to the side wall. */
const CAB = 3.2;
const END_W = 0.96;
const W = 1.46;
const Y0 = 1.56;
const EAVE = 3.5;
const CROWN = 3.86;
/** The roof's arch [y, half width]. */
const HW: Table = [[Y0, W], [EAVE, W], [3.58, W - 0.03], [3.66, W - 0.14], [3.73, 1.02], [3.8, 0.66], [CROWN, 0.3]];
const TIP: Table = [[Y0, CAB], [CROWN, CAB]];
const PLAN = (_y: number, w: number) => (w > END_W + 0.01 ? [[0, 0], [END_W, 0], [w, w - END_W]] : [[0, 0], [w - 0.01, 0], [w, 0.002]]) as ReadonlyArray<Pt>;
/** How far the roof's visor stands out ahead of the end wall. */
const VISOR = 0.62;

/** The body side: the drivers' doors, their windows, the belt seam. */
const DOOR = [1.9, 2.4] as const;
const DOOR_WIN = { x: [1.98, 2.32] as const, y: [2.62, 3.42] as const };
const SEAM = 2.55;
const RAIL_X = [1.82, 2.48] as const;
/** The front windows and the number between them. */
const FRONT_WIN = { z: [0.25, 0.86] as const, y: [2.98, 3.5] as const };
const NOSE_PLATE = { z: 0.2, y: [3.29, 3.48] as const };

// --- the hoods ---------------------------------------------------------------------------

const HOOD_W = 1.0;
const HOOD_FRONT = 8.75;
const BREAK = 6.4;
/** The hood's stations [|x|, half width, top at the side of the crown, the shoulder's drop]. */
const HOOD: ReadonlyArray<readonly [number, number, number, number]> = [
  [CAB - 0.06, HOOD_W, 2.88, 0.22], [BREAK, HOOD_W, 2.88, 0.22], [8.4, HOOD_W, 2.5, 0.22], [8.6, 0.975, 2.46, 0.2], [8.7, 0.91, 2.4, 0.16], [HOOD_FRONT, 0.81, 2.31, 0.1],
];
/** The hood's top at |x| (its shoulders' upper edge). */
const hoodTop = (x: number): number => {
  for (let i = 1; i < HOOD.length; i++) {
    const [a, b] = [HOOD[i - 1]!, HOOD[i]!];
    if (x <= b[0]) return a[2] + ((b[2] - a[2]) * (x - a[0])) / (b[0] - a[0]);
  }
  return HOOD[HOOD.length - 1]![2];
};
/** The louvred doors on each side of a hood (front end), in pairs: x and y span. */
const LOUVRES = [{ x: [3.4, 4.5], y: [1.95, 2.58] }, { x: [5.1, 6.22], y: [1.95, 2.58] }, { x: [6.55, 7.7], y: [1.7, 2.32] }] as const;
/** The black recess low on the hood's side and the two bearing covers standing in it. */
const RECESS = { x: [3.55, 6.03] as const, y: [Y0 + 0.002, 1.88] as const };
const COVERS = [4.1, 5.5] as const;
/** The walkway beside the hoods: its half width and its plate. */
const DECK_W = 1.35;
const DECK_Y = [1.47, Y0] as const;

// --- the running gear -----------------------------------------------------------------

/** Each half's axles from the centre: the drivers (outer first) and the leading axle: 16.5 m in all. */
const DRIVERS = [6.3, 3.28, 1.55] as const;
const PONY = 8.25;
const DRIVER_R = 0.675;
const PONY_R = 0.465;
const SPOKES = 12;
const PONY_SPOKES = 10;
/** The jackshaft and the front shaft with the balance weight; where the coupling rod joins the triangular rod. */
const JACK = { x: 4.8, y: 0.97 };
const FRONT_SHAFT = { x: 7.32, y: 0.82 };
const JOINT_X = 5.5;
/** The crank radius and the right side's crank angle (the left leads by 90 degrees). */
const CRANK = 0.3;
const PHI = (110 * Math.PI) / 180;

const PANTO_X = 2.88;
const PANTO_BASE = 4.12;

// --- liveries -------------------------------------------------------------------------

interface Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  number: string;
  /** Louvred doors on the hood's front (14253) or plain ones (14282). */
  frontLouvres: boolean;
  /** 14253's corner posts with steps and the upright gangway plate; 14282 has yellow hoops beside the hood instead. */
  cornerPosts: boolean;
  /** Under the walkway over the leading axle: 14253's box or 14282's pair of cylinders. */
  overPony: "box" | "cylinders";
}

const RUNNING: Record<string, MaterialSpec> = {
  black: c("#1d1e20", 0.75), steel: c("#3a3b3d", 0.5), deck: c("#2b2726", 0.85), wheel: c("#2a2b2d", 0.7), gear: c("#262729", 0.7), casing: c("#3b3a38", 0.75), 
  pantograph: { color: "#7c8286", metallic: 0.25, roughness: 0.55 }, plate: c("#1a1a1b", 0.5), brass: c("#c9a24e", 0.4), underframe: c("#1d1e20", 0.75), bogie: c("#1d1e20", 0.75),
  frame: c("#1d1e20", 0.75), louvre: c("#191615", 0.85), yellow: c("#e2b52a", 0.5), signal: c("#2b2622", 0.3), shoe: c("#9b9c98", 0.6), copper: c("#c0662f", 0.45),
  // the three lamps of each end are head lamps the game switches on (docs/models/lamps.md)
  lampHead: { color: "#f4f1e4", metallic: 0.3, roughness: 0.2, lamp: { role: "head" } },
};

const LIVERIES: Record<string, Livery> = {
  // 14253 of SBB Historic (Erstfeld and Goeschenen, 2010s)
  brown: {
    title: "Brown", number: "14253", frontLouvres: true, cornerPosts: true, overPony: "box",
    palette: { paint: c("#93503b"), roof: c("#854735", 0.7), slat: c("#a3604a"), seam: c("#733d2d"), board: c("#7a3f2f", 0.8), rod: c("#8d8b84", 0.4), rodFill: c("#2a2b2c", 0.6), weight: c("#3a3b3d", 0.6), hub: c("#2a2b2d", 0.7), handrail: c("#1d1e20", 0.6), tyre: c("#6b6a66", 0.45), recess: c("#1d1e20", 0.75), cover: c("#33363a", 0.4), lampRim: c("#c9a24e", 0.4) },
  },
  // 14282 in the Auto & Technik Museum Sinsheim, with that museum's red rods and weights, black tyres and green motor covers
  green: {
    title: "SBB green", number: "14282", frontLouvres: false, cornerPosts: false, overPony: "cylinders",
    palette: { paint: c("#22563f"), roof: c("#1e4a37", 0.7), slat: c("#3d705a"), seam: c("#183f2e"), board: c("#8a5a3c", 0.8), rod: c("#b9b8b0", 0.4), rodFill: c("#c5281f", 0.5), weight: c("#c5281f", 0.5), hub: c("#c5281f", 0.5), handrail: c("#e2b52a", 0.5), tyre: c("#3a3b3c", 0.5), recess: c("#1b4735"), cover: c("#2a6349", 0.4), lampRim: c("#1d1e20", 0.6) },
  },
};

export const CE68_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(CE68_PARAMS, v).livery!]!;

const SIDE: readonly Band[] = [[Y0, CROWN, "paint"]];

/** The right side (+z) has the middle window and two louvres, the left one the number high on a plain wall. */
const SIDE_PLATE = { right: { number: 2.31, maker: 1.98 }, left: { number: 3.01, maker: 2.07 } };

function spec(l: Livery): LocoSpec {
  const line = (name: string, x: readonly [number, number], y: readonly [number, number], mirror = true): SideItem => ({ kind: "paint", name, x, y, mat: "seam", mirror });
  const sideItems: SideItem[] = [
    line("belt seam", [-DOOR[0] + 0.02, DOOR[0] - 0.02], [SEAM - 0.012, SEAM + 0.012], false),
    line("door front seam", [DOOR[1], DOOR[1] + 0.022], [Y0 + 0.04, 3.48]),
    line("door rear seam", [DOOR[0] - 0.022, DOOR[0]], [Y0 + 0.04, 3.48]),
    line("door head", [DOOR[0], DOOR[1]], [3.46, 3.48]),
    line("door foot", [DOOR[0], DOOR[1]], [1.7, 1.725]),
    { kind: "window", name: "door window", x: DOOR_WIN.x, y: DOOR_WIN.y, mat: "rim", r: 0.07, mirror: true },
    { kind: "window", name: "middle window", x: [-0.34, 0.34], y: [2.62, 3.18], mat: "brass", r: 0.05, sides: [1] },
    { kind: "grille", name: "louvre", x: [1.12, 1.62], y: [1.75, 2.24], slats: "h", pitch: 0.075, mat: "slat", r: 0.04, mirror: true, sides: [1] },
  ];
  const endItems: EndItem[] = [
    { kind: "window", name: "front window left", z: FRONT_WIN.z, y: FRONT_WIN.y, mat: "seam", wiper: true },
    { kind: "window", name: "front window right", z: [-FRONT_WIN.z[1], -FRONT_WIN.z[0]], y: FRONT_WIN.y, mat: "seam", wiper: true },
  ];
  return {
    palette: { ...RUNNING, ...l.palette },
    y0: Y0,
    tip: TIP,
    hw: HW,
    endPlan: PLAN,
    corner: "end",
    side: SIDE,
    end: SIDE,
    roof: "roof",
    buffers: HALF,
    beam: BEAM,
    bufferY: 1.05,
    frame: { y0: 1.41, y1: Y0 + 0.01, half: CAB - 0.15, hw: 1.457, mat: "black" },
    bogies: [],
    sideItems,
    endItems,
    roofItems: [],
    number: l.number,
  };
}

/** A plate's face alone on a surface: two triangles a millimetre or more off it. */
export function flat(m: MeshBuilder, mat: string, at: Place, n: Vec3, u0: number, v0: number, u1: number, v1: number, d: number): void {
  const [a, b, cc, e] = [at(u0, v0, d), at(u1, v0, d), at(u1, v1, d), at(u0, v1, d)];
  m.facets(mat, [a, b, cc, a, cc, e], n);
}

/** One side of a thin convex sheet facing n. */
export const sheet = (m: MeshBuilder, mat: string, q: readonly Vec3[], n: Vec3) => m.facets(mat, q.slice(2).flatMap((p, k) => [q[0]!, q[k + 1]!, p]), n);

/** A flat part of the running gear on side s from |z| z0 to z1, its inner face left out where the frame hides it (`back` false). */
export function disc(m: MeshBuilder, mat: string, q: Ring, s: number, z0: number, z1: number, back = true): void {
  m.sweep(mat, "z", q, Math.min(s * z0, s * z1), q, Math.max(s * z0, s * z1), false);
  sheet(m, mat, q.map(([x, y]): Vec3 => [x, y, s * z1]), [0, 0, s]);
  if (back) sheet(m, mat, q.map(([x, y]): Vec3 => [x, y, s * z0]), [0, 0, -s]);
}

/** A post insulator from y0 to y1: its core and one wide shed. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  m.prism("insulator", ngon(6, 0.05, 0, x, z), y0, y1, false);
  const y = (y0 + y1) / 2;
  m.loft("insulator", ngon(6, 0.05, 0, x, z), y - 0.05, ngon(6, 0.095, 0, x, z), y);
}

/** A text in the brass of the running numbers, its middle at (u, v). */
export function lettering(m: MeshBuilder, at: Place, n: Vec3, text: string, u: number, v: number, h: number, d: number, flip: boolean, weight = 0.16): void {
  const w = wordWidth(text, h, { weight });
  m.facets("brass", letters(text, flip ? u + w / 2 : u - w / 2, v - h / 2, h, flip, { weight }).map(([a, b]) => at(a, b, d)), n);
}

/** What the kit does not draw on the centre body: the corner doors, the visor, plates, handrails and steps. */
function bodyExtras(m: MeshBuilder, l: Livery): void {
  const sp = shellOf(spec(l));
  const vB = HW.map(([y]) => y);
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const at = onEnd(sp, e), n: Vec3 = [e, 0, 0];
      m.scope("number plate", () => {
        const { z, y } = NOSE_PLATE;
        surfacePanel(m, "brass", at, n, rect(-z - 0.015, y[0] - 0.015, z + 0.015, y[1] + 0.015), -0.01, 0.012, [], vB);
        surfacePanel(m, "plate", at, n, rect(-z, y[0], z, y[1]), -0.005, 0.018, [], vB);
        lettering(m, at, n, l.number, 0, (y[0] + y[1]) / 2, 0.12, 0.021, e > 0);
      });
      for (const s of [-1, 1])
        m.scope(s > 0 ? "right corner door" : "left corner door", () => {
          // laid on the corner's 45 degree plane: t across it from the end wall, d off it
          const q = Math.SQRT1_2;
          const place: Place = (t, y, d) => [e * (CAB - t * q + d * q), y, s * (END_W + t * q + d * q)];
          const nn: Vec3 = [e * q, 0, s * q];
          const line = (a: number, y0: number, b: number, y1: number) => flat(m, "seam", place, nn, a, y0, b, y1, 0.004);
          for (const [a, b] of [[0.08, 0.1], [0.6, 0.62]] as const) line(a, Y0 + 0.08, b, 3.46);
          for (const [a, b] of [[Y0 + 0.08, Y0 + 0.1], [2.54, 2.56], [3.44, 3.46]] as const) line(0.1, a, 0.6, b);
          surfacePanel(m, "seam", place, nn, rect(0.18, 2.68, 0.52, 3.4), -0.006, 0.012);
          flat(m, "glass", place, nn, 0.21, 2.71, 0.49, 3.37, 0.016);
        });
      m.scope("visor", () => {
        // a thin arched sheet carrying the roof out over the end wall, narrower toward its front
        const arch = HW.filter(([y]) => y >= 3.6).map(([y, w]) => [w, y] as const);
        const row = [...arch.map(([z, y]) => [-z, y] as const), ...[...arch].reverse()];
        for (let i = 0; i + 1 < row.length; i++) {
          const [a, b] = [row[i]!, row[i + 1]!];
          const out = (z: number) => CAB + VISOR - 0.3 * Math.max(0, Math.abs(z) - 0.66);
          const back = (z: number) => CAB - 0.03 - Math.max(0, Math.abs(z) - END_W);
          const p = (x: number, [z, y]: Pt): Vec3 => [e * x, y + 0.012, z];
          m.slab("roof", [p(back(a[0]), a), p(out(a[0]), a), p(out(b[0]), b), p(back(b[0]), b)], [0, -0.05, 0]);
        }
      });
    });
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right side" : "left side", () => {
      const at = onSide(sp, sd), n: Vec3 = [0, 0, sd];
      const p = sd > 0 ? SIDE_PLATE.right : SIDE_PLATE.left;
      m.scope("number plate", () => {
        surfacePanel(m, "plate", at, n, rect(-0.34, p.number - 0.125, 0.34, p.number + 0.125), -0.005, 0.012, [], vB);
        lettering(m, at, n, l.number, 0, p.number, 0.2, 0.015, sd < 0, 0.17);
      });
      m.scope("maker's plate", () => surfacePanel(m, "plate", at, n, rect(-0.23, p.maker - 0.12, 0.23, p.maker + 0.12), -0.005, 0.01, [], vB));
      m.scope("class", () => {
        // "Ce 6/8" (the font has no stroke)
        for (const [text, u, v, h] of [["C", -0.19, 1.74, 0.09], ["E", -0.125, 1.726, 0.062], ["6", 0.02, 1.74, 0.09], ["8", 0.145, 1.74, 0.09]] as const) lettering(m, at, n, text, sd * u, v, h, 0.005, sd < 0);
        m.facets("brass", ([[-0.014, 0], [0.002, 0], [0.03, 0.09], [-0.014, 0], [0.03, 0.09], [0.014, 0.09]] as const).map(([u, v]) => at(sd * (0.09 + u), 1.695 + v, 0.005)), n);
      });
      for (const e of [-1, 1])
        m.scope(e > 0 ? "front door" : "rear door", () => {
          const z = sd * (W + 0.05);
          for (const x of RAIL_X) {
            m.rod("handrail", [e * x, 0.5, z], [e * x, 2.95, z], 0.018, 6);
            for (const y of [1.62, 2.93]) m.rod("handrail", [e * x, y, sd * (W - 0.01)], [e * x, y, z], 0.014, 4);
          }
          const [a, b] = e > 0 ? RAIL_X : [-RAIL_X[1], -RAIL_X[0]];
          for (const y of [0.5, 0.9, 1.28]) block(m, "black", a - 0.01, b + 0.01, y, y + 0.035, ...side(sd, 1.3, W + 0.06));
        });
    });
  m.scope("air tanks", () => {
    for (const sd of [-1, 1]) {
        const at = (k: number) => ngon(8, k, Math.PI / 8, sd * 1.17, 1.2);
        m.sweep("black", "x", at(0.14), -0.64, at(0.14), 0.64);
        for (const x of [-0.42, 0, 0.42]) m.sweep("gear", "x", at(0.175), x - 0.17, at(0.175), x + 0.17);
      }
  });
  m.scope("train control shoe", () => {
    for (const sd of [-1, 1]) {
      block(m, "black", -0.06, 0.06, 0.24, 1.42, ...side(sd, 0.86, 0.98));
      block(m, "shoe", -0.3, 0.3, 0.12, 0.25, ...side(sd, 0.78, 1.06));
    }
  });
}

// --- the roof -------------------------------------------------------------------------

/** The wide diamond pantograph (3.8 m folded, almost to the lamps) at a lift from 0 to 1: the kit's linkage (czElectricKit.ts) with longer arms. */
function pantograph(m: MeshBuilder, xc: number, lift: number): void {
  const ARM = 1.62, A = 0.3, base = PANTO_BASE;
  const hgt = 0.2 + (RAIL_COLLECTOR_TOP - 0.05 - base - 0.2) * lift;
  const w = A + Math.sqrt(ARM * ARM - (hgt / 2) * (hgt / 2) - 0.01), top = base + hgt;
  m.scope("insulators", () => { for (const d of [-0.6, 0.6]) for (const z of [-0.42, 0.42]) post(m, xc + d, z, 3.82, base - 0.05); });
  m.scope("base", () => {
    for (const z of [-0.42, 0.42]) block(m, "pantograph", xc - 0.95, xc + 0.95, base - 0.06, base, z - 0.04, z + 0.04);
    for (const d of [-A, A]) block(m, "pantograph", xc + d - 0.03, xc + d + 0.03, base - 0.05, base + 0.01, -0.46, 0.46);
  });
  m.scope("arms", () => {
    for (const k of [-1, 1])
      for (const s of [-1, 1]) {
        m.rod("pantograph", [xc + k * A, base, s * 0.42], [xc + k * w, base + hgt / 2, s * 0.32], 0.03, 6);
        m.rod("pantograph", [xc + k * w, base + hgt / 2, s * 0.32], [xc + k * A, top, s * 0.22], 0.025, 6);
      }
  });
  m.scope("head", () => {
    for (const d of [-0.12, 0.12]) {
      block(m, "carbon", xc + d - 0.03, xc + d + 0.03, top, top + 0.05, -0.65, 0.65);
      for (const s of [-1, 1]) {
        const a = ngon(6, 0.022, 0, xc + d, top + 0.02), b = ngon(6, 0.022, 0, xc + d, top - 0.08);
        m.sweep("pantograph", "z", a, s * 0.65, b, s * 0.9);
      }
    }
    block(m, "pantograph", xc - A, xc + A, top - 0.04, top, -0.25, 0.25);
  });
}

function roof(m: MeshBuilder): void {
  m.scope("running boards", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const [a, b] = e > 0 ? [0.7, 3.45] : [-3.45, -0.7];
        block(m, "board", a, b, 3.86, 3.92, ...side(s, 0.72, 1.0));
        for (const x of [0.9, 2.1, 3.1]) block(m, "black", e * x - 0.03, e * x + 0.03, 3.7, 3.87, ...side(s, 0.8, 0.88));
      }
  });
  m.scope("main switch", () => {
    block(m, "gear", -0.55, 0.55, 3.8, 3.96, -0.62, 0.62);
    for (const x of [-0.32, 0, 0.32]) post(m, x, 0.35, 3.95, 4.2);
    post(m, 0, -0.35, 3.95, 4.2);
    m.rod("copper", [-0.32, 4.21, 0.35], [0.32, 4.21, 0.35], 0.022, 6);
    m.rod("copper", [0, 4.21, 0.35], [0, 4.21, -0.35], 0.022, 6);
    for (const e of [-1, 1]) m.rod("copper", [e * 0.32, 4.21, 0.35], [e * (PANTO_X - 0.74), PANTO_BASE - 0.02, 0.4], 0.02, 6);
  });
  m.scope("pantographs", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => (e < 0 ? liftable(m, "pantograph", (mm, lift) => pantograph(mm, e * PANTO_X, lift)) : pantograph(m, e * PANTO_X, 0)));
  });
}

// --- the hoods ------------------------------------------------------------------------

/** A pair of louvred doors: the raised frame, two dark openings and their slats. */
function louvredDoors(m: MeshBuilder, at: Place, n: Vec3, u: readonly [number, number], v: readonly [number, number]): void {
  m.scope("frame", () => {
    flat(m, "seam", at, n, u[0] - 0.014, v[0] - 0.014, u[1] + 0.014, v[1] + 0.014, 0.005);
    surfacePanel(m, "paint", at, n, rect(u[0], v[0], u[1], v[1]), -0.01, 0.025);
    const mid = (u[0] + u[1]) / 2;
    flat(m, "seam", at, n, mid - 0.02, v[0] + 0.02, mid + 0.02, v[1] - 0.02, 0.029);
  });
  const half = (u[1] - u[0]) / 2;
  for (const k of [0, 1])
    m.scope(`door ${k + 1}`, () => {
      const [a, b] = [u[0] + k * half + 0.06, u[0] + (k + 1) * half - 0.06];
      flat(m, "louvre", at, n, a, v[0] + 0.06, b, v[1] - 0.06, 0.029);
      const face: Vec3[] = [], lip: Vec3[] = [];
      const rows = 7, pitch = (v[1] - v[0] - 0.15) / rows;
      for (let i = 0; i < rows; i++) {
        const y = v[0] + 0.08 + i * pitch;
        const [p, q, r, t] = [at(a + 0.02, y, 0.042), at(b - 0.02, y, 0.042), at(b - 0.02, y + pitch * 0.62, 0.033), at(a + 0.02, y + pitch * 0.62, 0.033)];
        face.push(p, q, r, p, r, t);
        const [p0, q0] = [at(a + 0.02, y, 0.03), at(b - 0.02, y, 0.03)];
        lip.push(p0, q0, q, p0, q, p);
      }
      m.facets("slat", face, [n[0], 0.4, n[2]]);
      m.facets("louvre", lip, [0, -1, 0]);
    });
}

/** A round lamp facing +e: the housing, its brass rim and the lens; its centre (x at the lens, y, z). */
function lamp(m: MeshBuilder, e: number, x: number, y: number, z: number, r: number, lens = "lampHead", deep = 0.2): void {
  const ring = (k: number): Ring => ngon(12, k, Math.PI / 12, z, y);
  const sw = (mat: string, r0: number, x0: number, r1: number, x1: number) => m.sweep(mat, "x", ring(r0), e * x0, ring(r1), e * x1, false);
  const face = (mat: string, k: number, at: number, dir: number) => {
    const q = ring(k), pts: Vec3[] = [];
    for (let i = 1; i + 1 < q.length; i++) for (const p of [q[0]!, q[i]!, q[i + 1]!]) pts.push([e * at, p[1], p[0]]);
    m.facets(mat, pts, [e * dir, 0, 0]);
  };
  const rim = lens === "lampHead" ? "lampRim" : "black";
  face("black", r * 0.55, x - deep, -1);
  sw("black", r * 0.55, x - deep, r * 1.05, x - 0.05);
  sw(rim, r * 1.05, x - 0.05, r * 1.05, x);
  face(rim, r * 1.05, x, 1);
  face(lens, r * 0.9, x + 0.004, 1);
}

function hood(m: MeshBuilder, e: number, l: Livery): void {
  const X = (x: number) => e * x;
  const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const section = ([, w, t, d]: (typeof HOOD)[number]): Ring => {
    const half: Array<[number, number]> = [[w, Y0 - 0.02], [w, t - d], [w - 0.05, t - d * 0.45], [w - 0.17, t - 0.03], [w * 0.55, t + 0.01]];
    return [...half, ...half.map(([z, y]) => [-z, y] as [number, number]).reverse()];
  };
  m.scope("shell", () => {
    for (let i = 0; i + 1 < HOOD.length; i++) {
      const [a, b] = [HOOD[i]!, HOOD[i + 1]!];
      m.sweep("paint", "x", section(a), X(a[0]), section(b), X(b[0]), false);
    }
    // the front wall
    const f = HOOD[HOOD.length - 1]!, ring = section(f), pts: Vec3[] = [];
    for (let i = 1; i + 1 < ring.length; i++) for (const p of [ring[0]!, ring[i]!, ring[i + 1]!]) pts.push([X(f[0]), p[1], p[0]]);
    m.facets("paint", pts, [e, 0, 0]);
  });
  m.scope("roof hatch", () => {
    for (const [a, b] of [[3.75, BREAK - 0.02], [BREAK + 0.02, 8.2]] as const) {
      const sec = (x: number): Ring => rect(-0.6, hoodTop(x) - 0.03, 0.6, hoodTop(x) + 0.055);
      m.sweep("roof", "x", sec(a), X(a), sec(b), X(b));
      for (const x of [a + 0.25, (a + b) / 2, b - 0.25]) for (const s of [-1, 1]) block(m, "seam", X(x) - 0.03, X(x) + 0.03, hoodTop(x) - 0.04, hoodTop(x) + 0.075, ...side(s, 0.56, 0.68));
    }
  });
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right side" : "left side", () => {
      const at: Place = (x, y, d) => [x, y, sd * (HOOD_W + d)], n: Vec3 = [0, 0, sd];
      LOUVRES.forEach((lv, i) => m.scope(`louvred doors ${i + 1}`, () => louvredDoors(m, at, n, along(lv.x[0], lv.x[1]), lv.y)));
      m.scope("hatch", () => {
        const [a, b] = along(7.9, 8.3);
        surfacePanel(m, "seam", at, n, roundRect(a, b, 1.98, 2.24, 0.03, 2), -0.005, 0.005);
        surfacePanel(m, "paint", at, n, roundRect(a + 0.015, b - 0.015, 1.995, 2.225, 0.02, 2), -0.004, 0.009);
      });
      m.scope("joint", () => surfacePanel(m, "seam", at, n, rect(...([along(BREAK - 0.01, BREAK + 0.01)[0], Y0 + 0.01, along(BREAK - 0.01, BREAK + 0.01)[1], 2.64] as const)), -0.005, 0.006));
      m.scope("recess", () => {
        const [a, b] = along(RECESS.x[0], RECESS.x[1]), [y0, y1] = RECESS.y;
        const r = 0.12;
        const panel = (mat: string, g: number, d: number) => surfacePanel(m, mat, at, n, [[a - g, y0 - g / 4], [b + g, y0 - g / 4], [b + g, y1 - r], [b + g - r * 0.3, y1 + g - r * 0.3], [b - r, y1 + g], [a + r, y1 + g], [a - g + r * 0.3, y1 + g - r * 0.3], [a - g, y1 - r]], -0.005, d);
        panel("seam", 0.03, 0.006);
        panel("recess", 0, 0.014);
      });
      m.scope("bearing covers", () => {
        for (const cx of COVERS) {
          const dome = (r: number): Ring => Array.from({ length: 8 }, (_, k) => [X(cx) + r * Math.cos((Math.PI * k) / 7), Y0 - 0.01 + r * 1.3 * Math.sin((Math.PI * k) / 7)] as [number, number]);
          const [p, q] = sd > 0 ? [dome(0.23), dome(0.15)] : [dome(0.15), dome(0.23)];
          m.sweep("cover", "z", p!, sd > 0 ? HOOD_W + 0.01 : -HOOD_W - 0.2, q!, sd > 0 ? HOOD_W + 0.2 : -HOOD_W - 0.01);
        }
      });
      m.scope("levers", () => { for (const x of [3.36, 6.3]) block(m, "yellow", X(x) - 0.018, X(x) + 0.018, Y0 + 0.01, 1.82, ...side(sd, HOOD_W + 0.02, HOOD_W + 0.05)); });
      m.scope("pipe", () => {
        const y = (x: number) => hoodTop(x) - 0.2, z = sd * (HOOD_W + 0.035);
        const pts: Vec3[] = [[X(3.5), y(3.5), z], [X(BREAK), y(BREAK), z], [X(8.4), y(8.4), z], [X(8.72), y(8.4) + 0.03, sd * 0.95], [X(8.86), y(8.4) + 0.04, sd * 0.72], [X(8.86), y(8.4) + 0.04, sd * 0.42]];
        for (let i = 0; i + 1 < pts.length; i++) m.rod("paint", pts[i]!, pts[i + 1]!, 0.02, 4, false);
      });
      if (!l.cornerPosts)
        m.scope("hoop", () => {
          const z = sd * 1.27, y1 = 2.46;
          for (const x of [8.12, 8.4]) m.rod("yellow", [X(x), Y0 - 0.01, z], [X(x), y1, z], 0.022, 6);
          m.rod("yellow", [X(8.12), y1, z], [X(8.19), y1 + 0.1, z], 0.022, 6);
          m.rod("yellow", [X(8.4), y1, z], [X(8.33), y1 + 0.1, z], 0.022, 6);
          m.rod("yellow", [X(8.185), y1 + 0.095, z], [X(8.335), y1 + 0.095, z], 0.022, 6);
        });
      m.scope("over the leading axle", () => {
        if (l.overPony === "box") {
          if (sd < 0) return;
          const [a, b] = along(7.72, 8.75);
          block(m, "gear", a, b, 0.99, DECK_Y[0] + 0.01, 1.0, 1.27);
          block(m, "black", ...along(7.98, 8.02), 1.0, DECK_Y[0], 1.26, 1.285);
          block(m, "black", ...along(8.45, 8.49), 1.0, DECK_Y[0], 1.26, 1.285);
        } else
          for (const x of [7.62, 8.22]) {
            const r = (k: number) => ngon(8, k, Math.PI / 8, X(x), sd * 1.18);
            m.loft("gear", r(0.045), 0.97, r(0.09), 1.05);
            m.prism("gear", r(0.09), 1.05, DECK_Y[0] + 0.01);
          }
      });
    });
  front(m, e, l);
}

/** The hood's front, the platform ahead of it, the lamps, the buffer beam and the rail guards. */
function front(m: MeshBuilder, e: number, l: Livery): void {
  const X = (x: number) => e * x;
  const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  m.scope("front", () => {
    const at: Place = (z, y, d) => [X(HOOD_FRONT + d), y, z], n: Vec3 = [e, 0, 0];
    m.scope("doors", () => {
      if (l.frontLouvres) return louvredDoors(m, at, n, [-0.57, 0.57], [1.66, 2.26]);
      surfacePanel(m, "seam", at, n, rect(-0.62, 1.64, 0.62, 2.26), -0.005, 0.006);
      for (const [a, b] of [[-0.605, -0.008], [0.008, 0.605]] as const) surfacePanel(m, "paint", at, n, rect(a, 1.655, b, 2.245), -0.004, 0.02);
    });
    m.scope("top lamps", () => {
      block(m, "black", ...along(HOOD_FRONT - 0.12, HOOD_FRONT + 0.16), 2.3, 2.34, -0.1, 0.1);
      lamp(m, e, HOOD_FRONT + 0.2, 2.49, 0, 0.155, "lampHead", 0.3);
      // the smaller signal lamp under its hood, on top of the headlight
      block(m, "black", ...along(HOOD_FRONT + 0.02, HOOD_FRONT + 0.1), 2.62, 2.68, -0.03, 0.03);
      lamp(m, e, HOOD_FRONT + 0.17, 2.76, 0, 0.115, "signal", 0.2);
      for (let k = 0; k < 4; k++) {
        const p = (i: number, x: number): Vec3 => { const a = (Math.PI * (0.1 + 0.2 * i)); return [X(HOOD_FRONT + x), 2.76 + 0.138 * Math.sin(a), 0.138 * Math.cos(a)]; };
        m.slab("black", [p(k, 0.12), p(k + 1, 0.12), p(k + 1, 0.27), p(k, 0.27)], [0, -0.012 * Math.sin(Math.PI * (0.2 + 0.2 * k)), -0.012 * Math.cos(Math.PI * (0.2 + 0.2 * k))]);
      }
    });
    m.scope("platform lamps", () => {
      for (const z of [-0.9, 0.9]) {
        block(m, "black", ...along(8.98, 9.12), Y0 - 0.01, 1.63, z - 0.08, z + 0.08);
        lamp(m, e, 9.17, 1.765, z, 0.15);
      }
    });
  });
  m.scope("walkway", () => {
    // counter-clockwise from above, the front corners cut
    const pts: Ring = [[CAB - 0.16, -DECK_W], [BEAM - 0.12, -DECK_W], [BEAM, -DECK_W + 0.12], [BEAM, DECK_W - 0.12], [BEAM - 0.12, DECK_W], [CAB - 0.16, DECK_W]];
    const ring: Ring = [...(e > 0 ? pts : pts.map(([x, z]) => [-x, -z] as [number, number]))].reverse();
    m.prism("black", ring, DECK_Y[0], DECK_Y[1], false);
    m.cap("deck", ring, DECK_Y[1]);
    m.cap("black", ring, DECK_Y[0], false);
    block(m, "black", ...along(CAB, BEAM - 0.1), 1.26, DECK_Y[0] + 0.01, -0.44, 0.44);
  });
  m.scope("buffer beam", () => {
    block(m, "black", ...along(BEAM - 0.2, BEAM - 0.02), 0.84, DECK_Y[0] + 0.01, -1.12, 1.12);
    // the prototype's large round buffer heads over the kit's
    for (const z of [-0.875, 0.875]) {
      const [a, b] = along(HALF - 0.065, HALF - 0.012);
      m.sweep("gear", "x", ngon(16, 0.235, 0, z, 1.05), a, ngon(16, 0.235, 0, z, 1.05), b);
    }
    for (const z of [-0.45, 0.45]) {
      const x = X(BEAM + 0.03);
      m.rod("black", [x, 1.12, z], [X(BEAM + 0.12), 0.95, z], 0.026, 6);
      m.rod("black", [X(BEAM + 0.12), 0.95, z], [X(BEAM + 0.1), 0.5, z * 0.94], 0.026, 6);
      block(m, "lampStop", ...along(BEAM + 0.0, BEAM + 0.09), 1.1, 1.16, z - 0.025, z + 0.025);
    }
  });
  m.scope("rail guards", () => {
    for (const s of [-1, 1]) {
      // a curved plate ahead of each leading wheel, swept back to its outer edge
      const p = (z: number, y: number): Vec3 => [X(9.08 - 0.5 * Math.max(0, z - 0.62) ** 1.3), y, s * z];
      m.slab("gear", [p(0.42, 0.62), p(0.72, 0.62), p(0.72, 0.13), p(0.42, 0.2)], [X(-0.03), 0, 0]);
      m.slab("gear", [p(0.72, 0.62), p(1.1, 0.5), p(1.1, 0.2), p(0.72, 0.13)], [X(-0.03), 0, 0]);
      block(m, "black", ...along(8.98, 9.05), 0.55, 0.9, ...side(s, 0.52, 0.62));
    }
    block(m, "black", ...along(8.97, 9.05), 0.44, 0.56, -0.6, 0.6);
  });
  if (!l.cornerPosts) return;
  m.scope("corner posts", () => {
    for (const s of [-1, 1]) {
      const z = s * 1.3, x = X(BEAM - 0.1);
      m.rod("black", [x, 0.34, z], [x, 2.3, z], 0.02, 6);
      block(m, "black", x - 0.028, x + 0.028, 2.28, 2.335, z - 0.028, z + 0.028);
      for (const y of [0.34, 0.86]) block(m, "black", ...along(BEAM - 0.32, BEAM - 0.06), y, y + 0.03, ...side(s, 1.24, 1.48));
    }
  });
  m.scope("gangway plate", () => {
    const x = X(BEAM + 0.05), out = roundRect(-0.36, 0.36, 1.18, 1.9, 0.07);
    m.slab("gear", out.map(([z, y]): Vec3 => [x, y, z]), [X(-0.03), 0, 0]);
    for (const z of [-0.24, 0.24]) block(m, "black", ...along(BEAM - 0.03, BEAM + 0.07), 1.16, 1.3, z - 0.07, z + 0.07);
  });
}

// --- the running gear ---------------------------------------------------------------------

const axleY = (r: number, n: number) => r * Math.cos(Math.PI / n);
const pinAt = (x: number, y: number, phi: number): [number, number] => [x + CRANK * Math.cos(phi), y + CRANK * Math.sin(phi)];

/** A spoked wheel on side s: tyre, hub, flat spokes seen from both sides; its outer face at |z| 0.8. */
function spokedWheel(m: MeshBuilder, s: number, x: number, ay: number, R: number, spokes: number, hub: string): void {
  const n = spokes * 2, ri = R - 0.065, rot = -Math.PI / 2 + Math.PI / n;
  m.scope("tyre", () => {
    const at = (r: number, k: number): Pt => { const a = rot + (2 * Math.PI * k) / n; return [x + r * Math.cos(a), ay + r * Math.sin(a)]; };
    for (let k = 0; k < n; k++) {
      const [a, b, p, q] = [at(R, k), at(R, k + 1), at(ri, k), at(ri, k + 1)];
      const mid = rot + (2 * Math.PI * (k + 0.5)) / n, u: Pt = [Math.cos(mid), Math.sin(mid)];
      m.facets("tyre", [[...a, s * 0.665], [...b, s * 0.665], [...b, s * 0.8], [...a, s * 0.665], [...b, s * 0.8], [...a, s * 0.8]], [u[0], u[1], 0]);
      // the inner side slopes from the tread's back edge to the face's inner edge and closes the ring
      m.facets("tyre", [[...a, s * 0.665], [...b, s * 0.665], [...q, s * 0.8], [...a, s * 0.665], [...q, s * 0.8], [...p, s * 0.8]], [-u[0], -u[1], -s]);
      m.facets("tyre", [[...a, s * 0.8], [...b, s * 0.8], [...q, s * 0.8], [...a, s * 0.8], [...q, s * 0.8], [...p, s * 0.8]], [0, 0, s]);
    }
  });
  const hubR = R * 0.22;
  m.scope("hub", () => disc(m, hub, ngon(8, hubR, 0, x, ay), s, 0.68, 0.815));
  m.scope("spokes", () => {
    const w0 = 0.036, w1 = 0.028, r0 = hubR - 0.02, r1 = ri + 0.015;
    const face: Vec3[] = [], back: Vec3[] = [];
    for (let k = 0; k < spokes; k++) {
      const ang = ((k + 0.5) / spokes) * Math.PI * 2;
      const u = [Math.cos(ang), Math.sin(ang)], v = [-u[1]!, u[0]!];
      const P = (r: number, w: number, z: number): Vec3 => [x + u[0]! * r + v[0]! * w, ay + u[1]! * r + v[1]! * w, s * z];
      for (const [out, z] of [[face, 0.79], [back, 0.7898]] as const) out.push(P(r0, -w0, z), P(r1, -w1, z), P(r1, w1, z), P(r0, -w0, z), P(r1, w1, z), P(r0, w0, z));
    }
    m.facets("wheel", face, [0, 0, s]);
    m.facets("wheel", back, [0, 0, -s]);
  });
}

/** A wheelset turning as its own part `name` on its axle (`extra` draws what turns with it). */
function wheelset(m: MeshBuilder, name: string, x: number, R: number, spokes: number, hub: string, extra?: () => void): void {
  const ay = axleY(R, spokes * 2);
  m.scope("wheelset", () =>
    m.spin(name, [x, ay, 0], () => {
      const axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
      for (const s of [-1, 1]) spokedWheel(m, s, x, ay, R, spokes, hub);
      extra?.();
    }));
}

/** A flat bar from A to B on side s between |z| z0 and z1: its faces and its two long edges (its ends hide in the bosses). */
function bar(m: MeshBuilder, mat: string, s: number, A: Pt, B: Pt, w: number, z0: number, z1: number): void {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), v = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L] as const;
  const P = (p: Pt, k: number, z: number): Vec3 => [p[0] + k * w * v[0], p[1] + k * w * v[1], s * z];
  const quad = (a: Vec3, b: Vec3, cc: Vec3, d: Vec3, n: Vec3) => m.facets(mat, [a, b, cc, a, cc, d], n);
  quad(P(A, -1, z1), P(B, -1, z1), P(B, 1, z1), P(A, 1, z1), [0, 0, s]);
  if (z0 < 0.95) quad(P(A, -1, z0), P(B, -1, z0), P(B, 1, z0), P(A, 1, z0), [0, 0, -s]);
  for (const k of [-1, 1]) quad(P(A, k, z0), P(B, k, z0), P(B, k, z1), P(A, k, z1), [k * v[0], k * v[1], 0]);
}

// The steam locomotives' "running" clip, as the OBB 1189 plays it: one cycle is one turn of
// the drivers. Every pin of a side has one crank radius and one phase, so the triangular rod
// and the coupling rods are one part that runs round the crank circle without turning.
const RUN_TIMES = Array.from({ length: ROLLING_SAMPLES + 1 }, (_, k) => Math.round(((k * Math.PI * 2 * DRIVER_R) / ROLLING_SPEED / ROLLING_SAMPLES) * 1e6) / 1e6);
const turnAt = (k: number): number => (-2 * Math.PI * k) / ROLLING_SAMPLES;
const spinTrack = (node: string, f = 1): AnimationTrack => ({ node, path: "rotation", values: RUN_TIMES.flatMap((_, k) => [0, 0, Math.sin((turnAt(k) * f) / 2), Math.cos((turnAt(k) * f) / 2)]) });
/** The leading wheel's turns a cycle, rounded to a whole number of its spokes so that the loop closes. */
const PONY_TURNS = Math.round((DRIVER_R / PONY_R) * PONY_SPOKES) / PONY_SPOKES;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** One half's drivers, shafts, rods and frame (e = +1 the front half): one turning unit. `n` is its first wheelset's number. */
function driveUnit(m: MeshBuilder, e: number, n: number, tracks: AnimationTrack[]): void {
  const ay = axleY(DRIVER_R, SPOKES * 2);
  const half = e > 0 ? "front" : "rear";
  // the bogie's pivot as MeshCore.bogie sets it (its axles' mean, to the millimetre): the rods' translations are relative to it
  const pivot = [r3(DRIVERS.reduce((t, d) => t + e * d, 0) / DRIVERS.length), r3(ay)] as const;
  const phiOf = (s: number) => (s > 0 ? PHI : PHI + Math.PI / 2);
  const crank = (s: number, x: number, y: number) => {
    const p = pinAt(x, y, phiOf(s));
    disc(m, "gear", ngon(8, 0.11, 0, p[0], p[1]), s, 0.78, 0.87);
  };
  m.bogie(() => {
    DRIVERS.forEach((d, i) => {
      const name = `wheelset-${n + i}`;
      wheelset(m, name, e * d, DRIVER_R, SPOKES, "wheel", () => {
        for (const s of [-1, 1])
          m.scope(s > 0 ? "right crank" : "left crank", () => {
            // the balance weight across the spokes opposite the pin
            const a0 = phiOf(s) + Math.PI, R = DRIVER_R - 0.06;
            const cw = Array.from({ length: 8 }, (_, k): Vec3 => { const a = a0 - 0.85 + (1.7 * k) / 7; return [e * d + R * Math.cos(a), ay + R * Math.sin(a), 0]; });
            for (const [k, z] of [[1, 0.804], [-1, 0.8038]] as const) sheet(m, "weight", cw.map(([x, y]): Vec3 => [x, y, s * z]), [0, 0, k * s]);
            crank(s, e * d, ay);
          });
      });
      tracks.push(spinTrack(name));
    });
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        block(m, "black", ...(e > 0 ? [0.8, 7.68] : [-7.68, -0.8]) as [number, number], ay - 0.08, 1.24, ...side(s, 0.5, 0.56));
        // the jackshaft's gear case and its trough between the first two drivers
        const x = e * JACK.x;
        const top = Array.from({ length: 8 }, (_, k): [number, number] => [x + 0.56 * Math.cos((Math.PI * k) / 7), JACK.y - 0.05 + 0.56 * Math.sin((Math.PI * k) / 7)]);
        disc(m, "casing", [[x - 0.56, 0.56], [x - 0.36, 0.25], [x + 0.36, 0.25], [x + 0.56, 0.56], ...top], s, 0.48, 0.74);
        disc(m, "black", ngon(12, 0.36, 0, x, JACK.y), s, 0.73, 0.765, false);
        for (const d of [DRIVERS[0] + 0.76, DRIVERS[2] - 0.76]) block(m, "black", e * d - 0.045, e * d + 0.045, 0.35, 1.0, ...side(s, 0.68, 0.79));
      }
      for (const x of [0.9, 5.7, 7.6]) block(m, "black", e * x - 0.06, e * x + 0.06, 0.8, 1.2, -0.52, 0.52);
    });
    const shafts: Array<[string, { x: number; y: number }]> = [["jackshaft", JACK], ["front-shaft", FRONT_SHAFT]];
    for (const [label, sh] of shafts)
      m.scope(label, () => {
        const name = `${label}-${half}`, x = e * sh.x;
        m.spin(name, [x, sh.y, 0], () => {
          for (const s of [-1, 1])
            m.scope(s > 0 ? "right crank" : "left crank", () => {
              const phi = phiOf(s);
              disc(m, "gear", ngon(8, 0.16, 0, x, sh.y), s, 0.6, 0.862);
              bar(m, "gear", s, [x, sh.y], pinAt(x, sh.y, phi), 0.1, 0.79, 0.866);
              crank(s, x, sh.y);
              if (sh === FRONT_SHAFT) {
                // the fan-shaped balance weight
                const fan = Array.from({ length: 8 }, (_, k): [number, number] => { const a = phi + Math.PI - 1.15 + (2.3 * k) / 7; return [x + 0.43 * Math.cos(a), sh.y + 0.43 * Math.sin(a)]; });
                disc(m, "weight", [[x, sh.y], ...fan], s, 0.815, 0.855);
              }
            });
        });
        tracks.push(spinTrack(name));
      });
    for (const s of [-1, 1]) {
      const phi = phiOf(s), P = (x: number, y = ay) => pinAt(e * x, y, phi);
      const [J, F, D, L] = [P(JACK.x, JACK.y), P(FRONT_SHAFT.x, FRONT_SHAFT.y), P(DRIVERS[0]), P(JOINT_X)];
      const name = `rods-${half}-${s > 0 ? "right" : "left"}`;
      m.spin(name, [D[0], D[1], 0], () => {
        const boss = (p: Pt, r: number, z0: number, z1: number) => disc(m, "rod", ngon(8, r, 0, p[0], p[1]), s, z0, z1, false);
        m.scope("triangular rod", () => {
          const foot = (dx: number): Pt => [D[0] + e * dx, D[1] - 0.15];
          const web = [J, L, foot(-0.12), foot(0.12), F].map(([x, y]): [number, number] => [x, y]);
          for (const [k, z] of [[1, 0.95], [-1, 0.949]] as const) sheet(m, "rodFill", web.map(([x, y]): Vec3 => [x, y, s * z]), [0, 0, k * s]);
          for (const [a, b] of [[J, F], [J, L], [L, foot(-0.12)], [foot(0.12), F]] as const) bar(m, "rod", s, a, b, 0.034, 0.93, 0.975);
          // the slide block's guide round the driver's crank pin
          for (const dx of [-0.135, 0.135]) bar(m, "rod", s, [D[0] + dx, D[1] - 0.17], [D[0] + dx, D[1] + 0.16], 0.03, 0.932, 0.985);
          bar(m, "rod", s, [D[0] - 0.16, D[1] - 0.17], [D[0] + 0.16, D[1] - 0.17], 0.03, 0.934, 0.982);
          m.scope("slide block", () => block(m, "brass", D[0] - 0.09, D[0] + 0.09, D[1] - 0.1, D[1] + 0.1, ...side(s, 0.95, 0.99)));
          boss(J, 0.125, 0.925, 0.99);
          boss(F, 0.1, 0.925, 0.99);
          boss(L, 0.085, 0.88, 0.99);
        });
        m.scope("coupling rods", () => {
          for (const [a, b, z0, z1] of [[L, P(DRIVERS[1]), 0.885, 0.915], [P(DRIVERS[1]), P(DRIVERS[2]), 0.93, 0.96]] as const) {
            bar(m, "rod", s, a, b, 0.055, z0, z1);
            bar(m, "rodFill", s, [a[0] - e * 0.1, a[1]], [b[0] + e * 0.1, b[1]], 0.024, z1 - 0.01, z1 + 0.004);
          }
          boss(P(DRIVERS[1]), 0.08, 0.88, 0.97);
          boss(P(DRIVERS[2]), 0.075, 0.922, 0.97);
        });
      });
      tracks.push({ node: name, path: "translation", values: RUN_TIMES.flatMap((_, k) => { const p = pinAt(e * DRIVERS[0], ay, phi + turnAt(k)); return [p[0] - pivot[0], p[1] - pivot[1], 0]; }) });
    }
  });
}

/** The leading axle in its truck frame, its own turning unit. */
function ponyUnit(m: MeshBuilder, e: number, n: number, tracks: AnimationTrack[]): void {
  const ay = axleY(PONY_R, PONY_SPOKES * 2), name = `wheelset-${n}`;
  m.bogie(() => {
    wheelset(m, name, e * PONY, PONY_R, PONY_SPOKES, "hub");
    m.scope("truck frame", () => {
      for (const s of [-1, 1]) block(m, "black", e * PONY - 0.44, e * PONY + 0.44, ay + 0.02, ay + 0.3, ...side(s, 0.5, 0.58));
    });
  });
  tracks.push(spinTrack(name, PONY_TURNS));
}

/** The SBB Ce 6/8 II in a livery. */
export function sbbCe68(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = buildBoxLoco({ ...spec(l), palette: { ...spec(l).palette, lampStop: c("#b3222c", 0.5) } });
  m.scope("body", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front hood" : "rear hood", () => hood(m, e, l));
    bodyExtras(m, l);
  });
  m.scope("roof equipment", () => roof(m));
  const tracks: AnimationTrack[] = [];
  m.scope("running gear", () => {
    m.scope("front half", () => { ponyUnit(m, 1, 1, tracks); driveUnit(m, 1, 2, tracks); });
    m.scope("rear half", () => { driveUnit(m, -1, 5, tracks); ponyUnit(m, -1, 8, tracks); });
  });
  m.animate({ name: RUNNING_CLIP, times: RUN_TIMES, tracks, drive: { drive: "distance", speed: ROLLING_SPEED } });
  return m;
}

/** For tests: the axles' |x| from the leading axle inward, and half the length over the buffers. */
export const CE68_AXLES = [PONY, ...DRIVERS] as const;
export const CE68_HALF = HALF;

// --- low level of detail ------------------------------------------------------------

/** The distant model: the centre body, both sloping hoods, the walkway and the running gear (no pantograph). */
export function sbbCe68Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const centre: LodShell = {
    y0: Y0, tip: [[Y0, CAB], [CROWN, CAB]], hw: [[Y0, W], [EAVE, W], [3.7, 1.15], [CROWN, 0.3]], setback: [[Y0, W - END_W], [EAVE, W - END_W], [CROWN, 0]],
    side: SIDE, end: SIDE, roof: "roof",
    sideWindows: windowBands([{ u: DOOR_WIN.x, y: DOOR_WIN.y }], 0).map((w) => ({ ...w, mirror: true, optional: 2 })),
    endWindows: windowBands([{ u: [-FRONT_WIN.z[1], FRONT_WIN.z[1]], y: FRONT_WIN.y }], 0.4),
  };
  const parts: LodPart[] = [];
  for (const e of [-1, 1])
    parts.push({ draw: (m) => m.scope(e > 0 ? "front hood" : "rear hood", () => {
      const X = (x: number) => e * x, Q: Pt[] = [[CAB, Y0], [HOOD_FRONT, Y0], [HOOD_FRONT, 2.3], [8.5, 2.49], [BREAK, 2.88], [CAB, 2.88]];
      const z = 0.96;
      for (const s of [-1, 1]) lodPolygon(m, "paint", Q.map(([x, y]): Vec3 => [X(x), y, s * z]), [0, 0, s]);
      for (const [a, b, n] of [[1, 2, [e, 0, 0]], [2, 3, [e, 1, 0]], [3, 4, [e * 0.2, 1, 0]], [4, 5, [0, 1, 0]]] as const) {
        const [p, q] = [Q[a]!, Q[b]!];
        lodPolygon(m, "paint", [[X(p[0]), p[1], -z], [X(p[0]), p[1], z], [X(q[0]), q[1], z], [X(q[0]), q[1], -z]], [...n] as Vec3);
      }
    }) });
  parts.push({ draw: (m) => m.scope("walkway", () => {
    lodSideBox(m, "black", [[-BEAM, 0.9], [BEAM, 0.9], [BEAM, Y0 - 0.005], [-BEAM, Y0 - 0.005]], -1.33, 1.33);
    lodPolygon(m, "deck", [[-BEAM, Y0 - 0.005, -1.33], [BEAM, Y0 - 0.005, -1.33], [BEAM, Y0 - 0.005, 1.33], [-BEAM, Y0 - 0.005, 1.33]], [0, 1, 0]);
  }) });
  parts.push({ draw: (m) => m.scope("running gear", () => {
    for (const e of [-1, 1]) {
      const [a, b] = e > 0 ? [0.95, 8.65] : [-8.65, -0.95];
      lodSideBox(m, "black", [[a, 0.12], [b, 0.12], [b, 0.9], [a, 0.9]], -0.85, 0.85);
    }
  }) });
  parts.push({ optional: 30, draw: (m) => m.scope("louvres", () => {
    for (const e of [-1, 1]) for (const s of [-1, 1]) lodPolygon(m, "louvre", [[3.5, 2.0], [6.1, 2.0], [6.1, 2.5], [3.5, 2.5]].map(([x, y]): Vec3 => [e * x!, y!, s * 0.975]), [0, 0, s]);
  }) });
  return fitLod({ palette: { ...KIT_PALETTE, ...spec(l).palette }, shells: [centre], parts }, 100);
}
