// The EMD SD70ACe (2004), drawn from photographs (assets/emd-sd70ace/): the blunt nose as wide as the cab, two upright
// planes meeting on the centre line, its middle standing up as a hump to the windscreens' foot between two sloping
// anti-slip shoulders; the cab front in the same two planes under a roof bevelled to both sides, a windscreen in each,
// the number boards and headlights in a housing proud of the roof; the unlike sides (right: louvred lockers under a
// raised handrail; left: the full-width electrical cabinet with its two grilles under a catwalk), the engine hood's
// broad bevels, the radiator's lips over raked cores, the rear end cut at both corners, the HTSC trucks and the tank.
// The measures are in sd70aceParts.ts. Drawn on the hood unit kit's helpers (usHoodKit.ts); usDiesels.ts registers it.
// Metres, +X toward the nose, +Z right, wheel contact at y = 0. See docs/models/us-diesels.md.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, exhaust, extrude, paint, side } from "./dieselParts.ts";
import { US_PALETTE, decalX, decalZ, knuckleCoupler, paintedSweep, type Band } from "./usHoodKit.ts";
import { LOD_GLASS, lodBands, type LodBand, type LodShell } from "./lodKit.ts";
import { locoLod, sideWindows, type LocoBox } from "./lodLocos.ts";
import { bandAt, bnsfLetters, mz, outward, paintedPolygon, polygon, sidePoly, sideWords } from "./geEs44Parts.ts";
import { boldText, prowFacets, prowPoly, prowText, rounded } from "./usSd40Parts.ts";
import {
  CAB, D, DECK_HALF, END, H, HOOD_HALF, LENGTH, NOSE, REAR, SILL_BOTTOM, STEP_X, TRUCK_CENTRE,
  cabAt, figures, horse, htscTruck, layFigures, noseAt, nsEmblem, rearAt, rearPoly, shield, wallFacets, wings, type UV,
} from "./sd70aceParts.ts";

// ---------------------------------------------------------------------------
// Measures along the hood (sd70aceParts.ts says from what)

/** The tall body behind the cab, a step lower from `step`; the engine hood with its bevels. */
const FORE = { x0: 0.62, step: 3.74, x1: CAB.x0, top: 4.62, low: 4.55 };
const ENGINE = { x0: -3.2, x1: 0.62, top: 4.22, knee: 3.96, flat: 0.7 };
/** The radiator: its lips out over the walkways, the cores raked in under them, its flat roof's half width. */
const RAD = { x0: -8.2, x1: -3.2, lip: 1.6, y0: 3.92, y1: 4.24, top: 4.6, flat: 1.15, foot: 3.28 };
const TAIL_TOP = 4.56;
/** The right side's lockers and the left side's cabinet, level with the cab. */
const LOCKER = { x0: 3.69, x1: 3.9, top: 2.66 };
const CABINET = { x0: 2.54, top: 3.44 };
const TANK = { x0: -3.86, x1: 3.7, y0: 0.2, top: 1.12, half: 1.5 };

// ---------------------------------------------------------------------------
// Paint

export type Sd70Key = "unionPacific" | "norfolkSouthern" | "bnsf";

interface Sd70Paint {
  number: string;
  boardNumber?: string;
  palette: Record<string, MaterialSpec>;
  /** By height: the body behind the cab, the engine hood and the rear, the rear end, the cab's and nose's sides, the cab's front. */
  fore: readonly Band[];
  hood: readonly Band[];
  rear: readonly Band[];
  cab: readonly Band[];
  front: readonly Band[];
  /** The same with fewer bands for the distant model. */
  far: { body: readonly Band[]; cab: readonly Band[] };
  nose: string;
  shoulder: string;
  roof: string;
  cabRoof: string;
  awning: string;
  /** The radiator's lips. */
  lip: string;
  lipEnds: readonly Band[];
  housing: string;
  /** The bars of the cabinet's grilles, the cab windows' frames. */
  slats: string;
  frames: string;
  board: string;
  boardText: string;
  /** The headlights between the number boards (UP, NS) or on the nose's ridge (BNSF). */
  lamps: "brow" | "nose";
  frame: string;
  sillStripe?: readonly [number, number, string];
  patches?: boolean;
  anticlimber: string;
  pilot: string;
  trucks: string;
  tank: string;
  /** The side handrails, the rails over the stairs, the end posts over the ditch lights, the treads' edges. */
  rails: string;
  stairRails: string;
  posts: string;
  endRails: string;
  treads: string;
  marks: (m: MeshBuilder) => void;
  lettering: (m: MeshBuilder) => void;
}

const C = {
  upYellow: paint("#f0b426"), upGrey: paint("#707376"), upRed: paint("#c4272f"), upBlue: paint("#2450a4"), upWhite: paint("#eceeec"), upNavy: paint("#2b3350"), upShoulder: paint("#a9afa6", 0.8), upHousing: paint("#404447"),
  nsBlack: paint("#26292e"), nsWhite: paint("#ecebe5"), nsYellow: paint("#e3a21f"), nsSill: paint("#d8d2c2"),
  bnsfOrange: paint("#ea5a1c"), bnsfBlack: paint("#1f2022"), bnsfYellow: paint("#eeac2a"), bnsfShoulder: paint("#4b4f54", 0.8),
  truckTaupe: paint("#625749", 0.9), truckGrey: paint("#55524d", 0.9), tankTaupe: paint("#80766b", 0.8), tankGrey: paint("#5b5a57", 0.75), dark: paint("#383634", 0.85),
  slatGold: paint("#9a6d2c", 0.8), slatRust: paint("#9c4522", 0.8), silver: paint("#d4d6d6", 0.4), cream: paint("#d9d5c4", 0.7), screen: paint("#26272a", 0.9), boardBlack: paint("#151517", 0.4), rim: paint("#8a8078", 0.6),
};
const pick = (...names: Array<keyof typeof C>): Record<string, MaterialSpec> => Object.fromEntries(names.map((n) => [n, C[n]]));

// ---------------------------------------------------------------------------
// The design

export function buildSd70ace(key: Sd70Key): MeshBuilder {
  const l = PAINTS[key];
  const m = new MeshBuilder({ ...US_PALETTE, ...pick("silver", "cream", "screen", "boardBlack", "rim"), ...l.palette });
  m.scope("frame", () => frame(m, l));
  m.scope("long hood", () => longHood(m, l));
  m.scope("front", () => nose(m, l));
  m.scope("cab", () => cab(m, l));
  m.scope("walkways", () => walkways(m, l));
  m.scope("trucks", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front truck" : "rear truck", () => m.bogie(() => htscTruck(m, l.trucks, e)));
  });
  m.scope("underframe", () => underframe(m, l));
  m.scope("markings", () => l.marks(m));
  return m;
}

const across = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** A bent handrail through the points. */
function rail(m: MeshBuilder, mat: string, pts: readonly Vec3[], r = 0.022, n = 6): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n);
}

/** A thin dark seam on the side wall z = s * zw. */
const seamX = (m: MeshBuilder, s: number, zw: number, x: number, y0: number, y1: number) => decalZ(m, "black", s * (zw + 0.005), s, x - 0.008, x + 0.008, y0, y1);
const seamY = (m: MeshBuilder, s: number, zw: number, x0: number, x1: number, y: number) => decalZ(m, "black", s * (zw + 0.006), s, x0, x1, y - 0.008, y + 0.008);

function frame(m: MeshBuilder, l: Sd70Paint): void {
  m.scope("deck", () => {
    block(m, "walk", -STEP_X, STEP_X, D - 0.05, D, -DECK_HALF + 0.05, DECK_HALF - 0.05);
    for (const s of [-1, 1]) {
      block(m, l.frame, -STEP_X, STEP_X, SILL_BOTTOM, D, ...side(s, DECK_HALF - 0.05, DECK_HALF));
      block(m, "underframe", -STEP_X, STEP_X, 1.05, D - 0.05, ...side(s, 0.25, 0.6));
      for (const [y, z] of [[1.56, 1.36], [1.6, 1.26]] as const) m.rod("underframe", [-9.6, y, s * z], [9.6, y, s * z], 0.03, 5);
    }
  });
  if (l.sillStripe)
    m.scope("sill stripe", () => {
      const [a, b, mat] = l.sillStripe!;
      for (const s of [-1, 1]) decalZ(m, mat, s * (DECK_HALF + 0.005), s, -STEP_X, 9.86, a, b);
    });
  if (l.patches)
    m.scope("reflective patches", () => {
      for (const s of [-1, 1]) for (let i = 0; i < 11; i++) decalZ(m, "bnsfYellow", s * (DECK_HALF + 0.005), s, -9.7 + i * 1.88, -9.32 + i * 1.88, D - 0.13, D - 0.03);
    });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => frameEnd(m, l, e));
}

function frameEnd(m: MeshBuilder, l: Sd70Paint, e: number): void {
  const X = (a: number, b: number) => across(e, a, b);
  m.scope("platform", () => {
    block(m, "walk", ...X(STEP_X, END - 0.05), D - 0.1, D, -1.02, 1.02);
    // the anticlimber: a deep lip across the platform's edge
    block(m, l.anticlimber, ...X(END - 0.05, END), D - 0.14, D + 0.012, -1.08, 1.08);
  });
  m.scope("pilot", () => {
    // the end plate under the platform, spreading out before the stairs with a step hole in either corner
    const p = ([[-1.0, 0.3], [1.0, 0.3], [1.0, 0.95], [1.34, 0.95], [1.34, 1.5], [1.06, D - 0.15], [-1.06, D - 0.15], [-1.34, 1.5], [-1.34, 0.95], [-1.0, 0.95]] as const).map(([z, y]): Vec3 => [e * (END - 0.06), y, z]);
    const back = p.map((q): Vec3 => [q[0] - e * 0.04, q[1], q[2]]);
    polygon(m, l.pilot, p, [e, 0, 0]);
    polygon(m, l.pilot, back, [-e, 0, 0]);
    for (let i = 0; i < p.length; i++) {
      // its edges; the outline runs round from the lower left as seen from ahead of the nose's side
      const a = p[i]!, b = p[(i + 1) % p.length]!, c = back[(i + 1) % p.length]!, d = back[i]!;
      m.facets(l.pilot, [a, b, c, a, c, d], [0, a[2] - b[2], b[1] - a[1]]);
    }
    for (const s of [-1, 1]) {
      const hole = rounded(1.17, 1.26, 1.24, 1.46, 0.04, 2).map(([z, y]): Vec3 => [e * (END - 0.056), y, s * z]);
      polygon(m, "black", hole, [e, 0, 0]);
      // the grab iron bent round the hole
      rail(m, l.stairRails, [[e * (END - 0.05), 1.3, s * 1.09], [e * (END + 0.05), 1.54, s * 1.11], [e * (END + 0.05), 1.55, s * 1.29], [e * (END - 0.05), 1.3, s * 1.31]], 0.016, 5);
      m.rod(l.pilot, [e * (END - 0.03), 1.32, s * 0.25], [e * (END - 0.03), 1.32, s * 1.02], 0.018, 5);
    }
    extrude(m, "plate", "x", ngon(8, 0.07, 0, e * -0.62, 1.6), X(END - 0.07, END - 0.02));
    // the jumper cable drooping from side to side
    rail(m, "rubber", [[e * (END - 0.04), 1.58, 0.62], [e * (END + 0.1), 1.4, 0.5], [e * (END + 0.16), 1.27, 0.22], [e * (END + 0.16), 1.3, -0.05], [e * (END + 0.14), 1.46, -0.3], [e * (END + 0.1), 1.42, -0.55], [e * (END - 0.04), 1.55, -0.86]], 0.026, 6);
  });
  if (e > 0) m.scope("snow plough", () => plough(m, l.pilot));
  else m.scope("footboards", () => { for (const s of [-1, 1]) block(m, l.pilot, -END - 0.16, -END + 0.06, 0.3, 0.36, ...side(s, 0.5, 1.0)); });
  m.scope("coupler", () => knuckleCoupler(m, e, END - 0.05, LENGTH / 2, 0.9));
  m.scope("hoses", () => {
    // three hoses on either side of the coupler, hanging before the plough
    const x = e > 0 ? 0.31 : 0.08;
    for (const s of [-1, 1])
      for (const k of [0, 1, 2]) {
        const z = s * (0.64 + k * 0.09);
        rail(m, "rubber", [[e * (END - 0.05), 1.05, z], [e * (END + x), 0.96, z], [e * (END + x + 0.02), 0.36, z + s * 0.015]], 0.022, 5);
      }
    rail(m, "rubber", [[e * (END - 0.05), 0.72, e * -0.3], [e * (END + 0.32), 0.62, e * -0.3], [e * (END + 0.36), 0.34, e * -0.05]], 0.032, 6);
  });
  m.scope("stairs", () => {
    for (const s of [-1, 1]) {
      // the panel between the truck and the well, the well's rear and inner walls
      extrude(m, l.pilot, "z", [[e * 9.9, 0.42], [e * (STEP_X + 0.004), 0.3], [e * (STEP_X + 0.004), D - 0.004], [e * 9.88, D - 0.004]], side(s, DECK_HALF - 0.07, DECK_HALF + 0.002));
      block(m, l.pilot, ...X(STEP_X - 0.04, STEP_X + 0.002), 0.3, D - 0.05, ...side(s, 0.96, DECK_HALF - 0.07));
      block(m, l.pilot, ...X(STEP_X, END - 0.1), 0.3, D - 0.1, ...side(s, 0.96, 1.0));
      for (const y of [0.42, 0.77, 1.13, 1.48]) {
        block(m, "underframe", ...X(STEP_X, 10.74), y - 0.035, y, ...side(s, 1.0, 1.5));
        block(m, l.treads, ...X(STEP_X, 10.76), y - 0.035, y + 0.004, ...side(s, 1.5, 1.52));
        block(m, l.treads, ...X(10.74, 10.76), y - 0.035, y + 0.004, ...side(s, 1.0, 1.5));
      }
      extrude(m, "lampRed", "x", ngon(8, 0.045, 0, s * 1.24, 1.66), X(STEP_X - 0.01, STEP_X + 0.012));
    }
  });
  m.scope("corner rails", () => {
    for (const s of [-1, 1]) {
      // the rail over the stair's rear edge: from the nose's face, or on from the walkway's rail
      const back: Vec3[] = e > 0
        ? [[noseAt(0.83), 2.62, 0.83], [10.06, 1.95, 1.5], [10.02, 1.78, 1.58], [10.02, 0.9, 1.58]]
        : [[-9.6, 2.8, 1.585], [-10.02, 2.8, 1.585], [-10.12, 2.66, 1.585], [-10.14, 1.95, 1.585], [-10.18, 1.7, 1.585], [-10.18, 0.9, 1.585]];
      rail(m, l.stairRails, back.map((p) => mz(p, s)), 0.024);
      // the one over its outer edge, from the end posts out and down, curling in to the pilot
      m.rod(l.endRails, [e * 10.86, 2.8, s * 0.36], [e * 10.86, 2.8, s * 0.82], 0.024, 6);
      const out: Vec3[] = [[e * 10.86, 2.8, 0.82], [e * 10.76, 1.97, 1.5], [e * 10.76, 1.82, 1.57], [e * 10.76, 1.06, 1.57], [e * 10.78, 0.96, 1.46], [e * 10.84, 0.96, 1.2]];
      rail(m, l.stairRails, out.map((p) => mz(p, s)), 0.024);
      block(m, l.posts, ...X(10.83, 10.88), D + 0.361, 2.79, ...side(s, 0.76, 0.81));
      block(m, l.endRails, ...X(10.835, 10.875), D, 2.79, ...side(s, 0.35, 0.39));
    }
    rail(m, "steel", [[e * 10.86, 2.68, 0.36], [e * 10.86, 2.56, 0], [e * 10.86, 2.68, -0.36]], 0.012, 4);
  });
  m.scope("ditch lights", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.79, y = D + 0.2;
      block(m, l.posts === "bnsfYellow" ? "dark" : l.posts, ...X(10.74, 10.89), D, D + 0.36, z - 0.16, z + 0.16);
      m.tube("steel", "x", z, y, 0.12, 0.095, e * 10.89, e * 10.96, 12);
      extrude(m, "ditch", "x", ngon(12, 0.095, 0, z, y), X(10.89, 10.94));
    }
  });
}

/** The snow plough (BNSF 9328): a mouldboard over the stairs' full width, hollow from foot to rim, swept back to the sides, its lower corners cut, a notch round the coupler. */
function plough(m: MeshBuilder, mat: string): void {
  const stations = [0, 0.58, 0.58, 1.12, 1.36, 1.49];
  const foot = [0.12, 0.12, 0.12, 0.12, 0.33, 0.46];
  const rim = [0.5, 0.5, 0.86, 0.94, 0.99, 1.01];
  const rows = 3;
  const xAt = (z: number, y: number): number => 10.92 + 0.17 * (1 - (z / 1.49) * (z / 1.49)) + 0.42 * (y - 0.56) * (y - 0.56);
  for (const s of [-1, 1]) {
    for (let i = 0; i + 1 < stations.length; i++) {
      if (i === 1) continue;
      const za = stations[i]!, zb = stations[i + 1]!;
      const p = (z: number, k: number, back: number, j: number): Vec3 => {
        const y = foot[j]! + ((rim[j]! - foot[j]!) * k) / rows;
        return [xAt(z, y) - back, y, s * z];
      };
      const front: Vec3[] = [], rear: Vec3[] = [];
      for (let k = 0; k < rows; k++) {
        front.push(p(za, k, 0, i), p(zb, k, 0, i + 1), p(zb, k + 1, 0, i + 1), p(za, k, 0, i), p(zb, k + 1, 0, i + 1), p(za, k + 1, 0, i));
        rear.push(p(za, k, 0.035, i), p(zb, k, 0.035, i + 1), p(zb, k + 1, 0.035, i + 1), p(za, k, 0.035, i), p(zb, k + 1, 0.035, i + 1), p(za, k + 1, 0.035, i));
      }
      m.facets(mat, front, [1, 0, 0]);
      m.facets(mat, rear, [-1, 0, 0]);
      for (const k of [0, rows]) m.facets(mat, [p(za, k, 0, i), p(zb, k, 0, i + 1), p(zb, k, 0.035, i + 1), p(za, k, 0, i), p(zb, k, 0.035, i + 1), p(za, k, 0.035, i)], [0, k === 0 ? -1 : 1, 0]);
    }
    for (const [z, y0, y1, dir] of [[1.49, 0.46, 1.01, 1], [0.58, 0.5, 0.86, -1]] as const)
      for (let k = 0; k < rows; k++) {
        // the outer edge follows the mouldboard's rows; the notch's stands on its foot
        const a = y0 + ((y1 - y0) * k) / rows, b = y0 + ((y1 - y0) * (k + 1)) / rows;
        m.facets(mat, [[xAt(z, a), a, s * z], [xAt(z, b), b, s * z], [xAt(z, b) - 0.035, b, s * z], [xAt(z, a), a, s * z], [xAt(z, b) - 0.035, b, s * z], [xAt(z, a) - 0.035, a, s * z]], [0, 0, s * dir]);
      }
    for (const z of [0.7, 1.05]) block(m, mat, END - 0.08, 10.95, 0.5, 0.9, s * z - 0.03, s * z + 0.03);
  }
}

// ---------------------------------------------------------------------------
// The long hood

/** A dark opening in the side s with upright or level bars. */
function screen(m: MeshBuilder, s: number, zw: number, x0: number, x1: number, y0: number, y1: number, bars: number, bar = "grille"): void {
  decalZ(m, "screen", s * (zw + 0.005), s, x0, x1, y0, y1);
  for (let i = 0; i < bars; i++) {
    const f = (i + 0.5) / bars;
    decalZ(m, bar, s * (zw + 0.009), s, x0 + (x1 - x0) * f - 0.02, x0 + (x1 - x0) * f + 0.02, y0 + 0.02, y1 - 0.02);
  }
}

function longHood(m: MeshBuilder, l: Sd70Paint): void {
  const h = HOOD_HALF;
  const box = (bands: readonly Band[], x0: number, x1: number, top: number, r: number, ends: readonly number[]) =>
    paintedSweep(m, "x", [[-h, D], [h, D], [h, top - r], [h - r, top], [-(h - r), top], [-h, top - r]], x0, x1, { bands, ends: bands, roofFrom: top - r + 0.001, roof: l.roof }, ends);
  m.scope("inverter body", () => {
    box(l.fore, FORE.step, FORE.x1, FORE.top, 0.09, [-1]);
    box(l.fore, FORE.x0 + 1.2, FORE.step, FORE.low, 0.09, []);
    box(l.hood, FORE.x0, FORE.x0 + 1.2, FORE.low, 0.09, [-1]);
    // the raised hatch over the dynamic brake
    m.loft(l.roof, [[0.9, -0.86], [0.9, 0.86], [3.6, 0.86], [3.6, -0.86]], FORE.low, [[1.0, -0.76], [1.0, 0.76], [3.5, 0.76], [3.5, -0.76]], FORE.low + 0.08);
  });
  m.scope("engine hood", () => {
    const e = ENGINE;
    paintedSweep(m, "x", [[-h, D], [h, D], [h, e.knee], [e.flat, e.top], [-e.flat, e.top], [-h, e.knee]], e.x0, e.x1, { bands: l.hood, roofFrom: e.knee + 0.001, roof: l.roof }, []);
    for (const x of [-2.4, -1.5, -0.6, 0.2]) block(m, l.roof, x - 0.02, x + 0.02, e.top, e.top + 0.03, -e.flat, e.flat);
  });
  m.scope("radiator", () => radiator(m, l));
  m.scope("rear end", () => rearEnd(m, l));
  m.scope("rear headlight", () => rearHeadlight(m));
  m.scope("exhaust", () => exhaust(m, -2.35, 0, ENGINE.top - 0.02, ENGINE.top + 0.2, 0.5, 0.8));
  m.scope("horn", () => {
    // on a stand over the engine hood: three bells ahead, two back
    const x = -0.95, y = 4.6;
    block(m, "black", x - 0.05, x + 0.05, ENGINE.top - 0.01, y, -0.06, 0.06);
    block(m, "black", x - 0.05, x + 0.05, y - 0.03, y + 0.03, -0.34, 0.34);
    for (const [z, d, len] of [[-0.28, 1, 0.36], [0, 1, 0.3], [0.28, 1, 0.4], [-0.15, -1, 0.3], [0.15, -1, 0.34]] as const)
      m.sweep("black", "x", ngon(8, 0.035, 0, z, y + 0.05), x, ngon(8, 0.085, 0, z, y + 0.05), x + d * len);
  });
  m.scope("hood grilles", () => {
    // right: the tall screen of the brake's hatch; left: a lower one beside the air conditioner's box
    for (const [s, x0, x1, y0, y1] of [[1, 2.36, 3.54, 3.88, 4.44], [-1, 2.46, 3.6, 3.9, 4.38]] as const) {
      block(m, l.roof, x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.03, ...side(s, h, h + 0.04));
      screen(m, s, h + 0.04, x0, x1, y0, y1, 12);
    }
    block(m, l.roof, 4.18, 5.46, 3.55, 4.24, ...side(-1, h - 0.01, 1.3));
    decalZ(m, "white", -1.306, -1, 4.62, 4.72, 3.86, 3.98);
    // the right side's ribbed hatch and the recess behind the cab
    for (const x of [4.12, 4.62]) seamX(m, 1, h, x, 3.82, 4.42);
    seamY(m, 1, h, 4.12, 4.62, 4.42);
    for (const x of [4.27, 4.44]) for (const y of [3.95, 4.08, 4.21]) block(m, l.roof, x - 0.05, x + 0.05, y - 0.03, y + 0.03, ...side(1, h, h + 0.025));
    decalZ(m, "screen", h + 0.005, 1, 5.9, 6.28, 3.9, 4.42);
  });
  m.scope("lockers", () => lockers(m, l));
  m.scope("electrical cabinet", () => cabinet(m, l));
  m.scope("doors", () => {
    for (const s of [-1, 1]) {
      for (const x of [-2.86, -2.4, -1.94, -1.48, -1.02, -0.56, -0.1, 0.36]) seamX(m, s, h, x, D + 0.12, 3.72);
      for (const x of [-7.9, -7.0, -6.45, -5.9, -5.35, -4.8, -4.25, -3.7, -3.2]) seamX(m, s, h, x, D + 0.12, 3.26);
      seamX(m, s, h, FORE.x0, D + 0.05, 4.4);
      seamX(m, s, h, 1.82, D + 0.05, 3.4);
      // the latches at the doors' foot and head
      for (const x of [-7.45, -6.15, -4.5, -3.45, -2.63, -1.71, -0.79, 0.13, 1.2, 2.2]) for (const y of x < -3.2 ? [2.05, 3.1] : [2.05, 3.76]) block(m, "black", x - 0.035, x + 0.035, y - 0.05, y + 0.05, ...side(s, h, h + 0.02));
    }
  });
  m.scope("lettering", () => l.lettering(m));
}

/** The lips over the walkways, the cores raked in under them, the flat roof with its two fan hatches; the hood's sides below. */
function radiator(m: MeshBuilder, l: Sd70Paint): void {
  const r = RAD, h = HOOD_HALF;
  paintedSweep(m, "x", [[-h, D], [h, D], [h, r.foot], [-h, r.foot]], r.x0, r.x1, { bands: l.hood, roofFrom: 99, roof: l.roof }, []);
  polygon(m, l.roof, [[r.x0, r.top, -r.flat], [r.x1, r.top, -r.flat], [r.x1, r.top, r.flat], [r.x0, r.top, r.flat]], [0, 1, 0]);
  // both ends are flat walls from the cores' foot out to the lips and up to the roof
  const wall = ([[h, r.foot], [r.lip, r.y0], [r.lip, r.y1], [r.flat, r.top], [-r.flat, r.top], [-r.lip, r.y1], [-r.lip, r.y0], [-h, r.foot], [-h, ENGINE.knee], [-ENGINE.flat, 4.2], [ENGINE.flat, 4.2], [h, ENGINE.knee]] as const).map(([z, y]): Vec3 => [r.x1, y, z]);
  paintedPolygon(m, l.lipEnds, wall, [1, 0, 0]);
  for (const s of [-1, 1]) {
    const quad = (mat: string, q: Vec3[], out: Vec3) => polygon(m, mat, q, outward(q, out));
    quad(l.lip, [[r.x0, r.y0, s * r.lip], [r.x1, r.y0, s * r.lip], [r.x1, r.y1, s * r.lip], [r.x0, r.y1, s * r.lip]], [0, 0, s]);
    quad(l.roof, [[r.x0, r.y1, s * r.lip], [r.x1, r.y1, s * r.lip], [r.x1, r.top, s * r.flat], [r.x0, r.top, s * r.flat]], [0, 1, s]);
    // the cores, raked in to the hood
    const a: Vec3 = [r.x0, r.foot, s * h], b: Vec3 = [r.x1, r.foot, s * h], c: Vec3 = [r.x1, r.y0, s * r.lip], d: Vec3 = [r.x0, r.y0, s * r.lip];
    quad("screen", [a, b, c, d], [0, -1, s]);
    const n = outward([a, b, c, d], [0, -1, s]);
    const at = (u: number, v: number): Vec3 => {
      return [r.x0 + (r.x1 - r.x0) * u, r.foot + (r.y0 - r.foot) * v + n[1] * 0.006, s * (h + (r.lip - h) * v) + n[2] * 0.006];
    };
    for (let i = 1; i < 16; i++) {
      const u = i / 16, w = i === 8 ? 0.008 : 0.003;
      m.facets(i === 8 ? "grille" : "fanGuard", [at(u - w, 0.03), at(u + w, 0.03), at(u + w, 0.97), at(u - w, 0.03), at(u + w, 0.97), at(u - w, 0.97)], n);
    }
    paintedPolygon(m, l.lipEnds, [[r.x0, r.foot, s * h], [r.x0, r.y0, s * r.lip], [r.x0, r.y1, s * r.lip], [r.x0, r.top, s * r.flat], [r.x0, r.top, s * h]], [-1, 0, 0]);
    block(m, "yellowTag", -6.95, -6.55, 3.2, 3.24, ...side(s, h, h + 0.012));
  }
  polygon(m, l.lip, [[r.x0, TAIL_TOP, -h], [r.x0, TAIL_TOP, h], [r.x0, r.top, h], [r.x0, r.top, -h]], [-1, 0, 0]);
  m.scope("fans", () => {
    for (const x of [-4.75, -6.95]) {
      const q = ngon(16, 0.78, Math.PI / 16, x, 0), t = ngon(16, 0.68, Math.PI / 16, x, 0);
      m.loft(l.roof, q, r.top, t, r.top + 0.12, false);
      m.cap("screen", t, r.top + 0.12);
      for (const d of [-0.34, 0, 0.34]) block(m, "fanGuard", x - Math.sqrt(0.44 - d * d), x + Math.sqrt(0.44 - d * d), r.top + 0.12, r.top + 0.135, d - 0.018, d + 0.018);
      m.prism("fanGuard", ngon(8, 0.16, 0, x, 0), r.top + 0.12, r.top + 0.15);
    }
  });
}

/** The tail behind the radiator, its end cut at both corners to a narrow face with the door and the headlights. */
function rearEnd(m: MeshBuilder, l: Sd70Paint): void {
  const h = HOOD_HALF, t = TAIL_TOP, r = REAR;
  paintedSweep(m, "x", [[-h, D], [h, D], [h, t], [-h, t]], r.corner, RAD.x0, { bands: l.hood, roofFrom: t - 0.001, roof: l.roof }, []);
  polygon(m, l.roof, [[r.corner, t, -h], [r.corner, t, h], [r.face, t, r.half], [r.face, t, -r.half]], [0, 1, 0]);
  const plan: UV[] = [[r.corner, -h], [r.face, -r.half], [r.face, r.half], [r.corner, h]];
  for (let i = 0; i < 3; i++) {
    const a = plan[i]!, b = plan[i + 1]!;
    const q: Vec3[] = [[a[0], D, a[1]], [b[0], D, b[1]], [b[0], t, b[1]], [a[0], t, a[1]]];
    paintedPolygon(m, l.rear, q, outward(q, [-1, 0, (i - 1) * 0.6]));
  }
  for (const s of [-1, 1]) {
    screen(m, s, h, -10.03, -8.7, 1.98, 3.16, 9, bandAt(l.hood, 2.5));
    seamY(m, s, h, -10.03, -8.7, 2.46);
    // the louvres high on its sides, six groups
    for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) decalZ(m, "grille", s * (h + 0.005), s, -8.98 - i * 0.2, -8.84 - i * 0.2, 4.1 + k * 0.07, 4.135 + k * 0.07);
    // the open doorway among the radiator's doors, the hand brake's wheel in the right one
    const x = s > 0 ? -8.42 : -7.54;
    decalZ(m, "screen", s * (h + 0.007), s, x, x + 0.4, 1.96, 3.2);
    m.tube("steel", "z", x + 0.2, s > 0 ? 2.72 : 2.5, 0.17, 0.14, s * (h + 0.012), s * (h + 0.04), 12);
    // grab irons on the cut corners
    for (const y of [3.76, 4.2]) rail(m, l.rails, [[rearAt(0.45) - 0.04, y, s * 0.45], [rearAt(0.85) - 0.04, y, s * 0.85]], 0.014, 5);
    rearPoly(m, "lampRed", ngon(8, 0.05, 0, s * 0.62, 2.3).map((p): UV => [p[0], p[1]]), 0.02);
  }
  m.scope("rear door", () => {
    decalX(m, "rubber", x0Door, -1, -0.13, 0.13, 2.72, 3.52);
    decalX(m, "glass", x0Door - 0.004, -1, -0.1, 0.1, 2.76, 3.48);
  });
}
const x0Door = REAR.face - 0.02;

function rearHeadlight(m: MeshBuilder): void {
  const x = REAR.face, y = 3.94;
  block(m, "black", x - 0.05, x + 0.002, y - 0.14, y + 0.14, -0.22, 0.22);
  for (const z of [-0.1, 0.1]) {
    m.tube("silver", "x", z, y, 0.098, 0.08, x - 0.085, x - 0.05, 12);
    extrude(m, "lampHead", "x", ngon(12, 0.08, 0, z, y), [x - 0.075, x - 0.05]);
  }
}

/** The low lockers behind the cab's right side, two louvred doors on them. */
function lockers(m: MeshBuilder, l: Sd70Paint): void {
  const k = LOCKER, h = HOOD_HALF - 0.01;
  paintedPolygon(m, l.cab, [[k.x0, D, H], [CAB.x0, D, H], [CAB.x0, k.top, H], [k.x1, k.top, H]], [0, 0, 1]);
  polygon(m, bandAt(l.cab, 2.4), [[k.x1, k.top, h], [CAB.x0, k.top, h], [CAB.x0, k.top, H], [k.x1, k.top, H]], [0, 1, 0]);
  const slope: Vec3[] = [[k.x0, D, h], [k.x0, D, H], [k.x1, k.top, H], [k.x1, k.top, h]];
  paintedPolygon(m, l.cab, slope, outward(slope, [-1, 0.3, 0]));
  for (const x of [4.28, 5.14, 6.02]) seamX(m, 1, H, x, D + 0.1, k.top - 0.06);
  seamY(m, 1, H, 4.28, 6.02, k.top - 0.06);
  for (const x of [4.5, 5.38]) for (const d of [0, 0.25]) for (let i = 0; i < 4; i++) decalZ(m, "grille", H + 0.005, 1, x + d, x + d + 0.19, 2.27 + i * 0.075, 2.31 + i * 0.075);
  for (const y of [1.98, 2.24]) decalZ(m, "black", H + 0.005, 1, 4.02, 4.2, y, y + 0.05);
}

/** The left side's cabinet as high as the cab's windows: two broad doors with grilles, a third tall one, the catwalk on top. */
function cabinet(m: MeshBuilder, l: Sd70Paint): void {
  const c = CABINET, h = HOOD_HALF - 0.01, mat = bandAt(l.cab, 2.9);
  paintedPolygon(m, l.cab, [[c.x0, D, -H], [CAB.x0, D, -H], [CAB.x0, c.top, -H], [c.x0, c.top, -H]], [0, 0, -1]);
  polygon(m, "walk", [[c.x0, c.top, -H], [CAB.x0, c.top, -H], [CAB.x0, c.top, -h], [c.x0, c.top, -h]], [0, 1, 0]);
  paintedPolygon(m, l.cab, [[c.x0, D, -H], [c.x0, D, -h], [c.x0, c.top, -h], [c.x0, c.top, -H]], [-1, 0, 0]);
  for (const [y0, y1, g0, g1] of [[2.68, 3.38, 2.78, 3.1], [1.92, 2.62, 1.98, 2.3]] as const) {
    // each door a raised frame round its grille
    block(m, mat, 3.88, 6.12, y0, y1, -H - 0.025, -H);
    screen(m, -1, H + 0.025, 3.98, 6.02, g0, g1, 20, l.slats);
    for (const x of [4.0, 6.0]) block(m, "black", x - 0.03, x + 0.03, y1 - 0.12, y1 - 0.05, -H - 0.04, -H - 0.025);
  }
  screen(m, -1, H, 2.62, 3.74, 2.6, 3.28, 10, l.slats);
  for (const x of [3.8, 6.22]) seamX(m, -1, H, x, D + 0.06, c.top - 0.04);
  seamY(m, -1, H, 2.6, 3.8, 2.5);
  // the ladder up its rear end, the catwalk's rail and posts
  for (const y of [2.25, 2.62, 2.99, 3.36]) m.rod(l.rails, [c.x0 - 0.1, y, -1.12], [c.x0 - 0.1, y, -1.5], 0.016, 5);
  const z = -H + 0.05;
  rail(m, l.rails, [[CAB.x0 - 0.05, 4.32, z], [2.62, 4.32, z], [2.36, 4.12, z], [2.3, 2.9, z], [2.1, 2.8, -1.585]], 0.02, 6);
  for (const x of [6.1, 4.9, 3.7]) block(m, l.rails, x - 0.022, x + 0.022, c.top, 4.32, z - 0.02, z + 0.02);
}

// ---------------------------------------------------------------------------
// The nose and the cab

function nose(m: MeshBuilder, l: Sd70Paint): void {
  const N = NOSE;
  m.scope("shell", () => {
    for (const s of [-1, 1]) {
      prowPoly(m, l.nose, noseAt, 1, ([[0, D], [H, D], [H, N.y0], [N.hump, N.y1], [N.hump, N.top], [0, N.top]] as const).map(([z, y]): UV => [s * z, y]), 0);
      const front = noseAt(N.hump), wall = cabAt(N.hump);
      const c: Vec3 = [N.corner, N.y0, s * H], b: Vec3 = [front, N.y1, s * N.hump], f: Vec3 = [N.foldX, N.fold, s * N.hump], d: Vec3 = [N.seam, N.side, s * H];
      const w1: Vec3 = [wall, N.top - 0.02, s * N.hump], w2: Vec3 = [CAB.corner, N.side + 0.03, s * H];
      // the bevel over the front corner, the anti-slip shoulder, the hump's side and top
      for (const tri of [[c, b, f], [c, f, d], [d, f, w1], [d, w1, w2]]) polygon(m, l.shoulder, tri, outward(tri, [0, 1, s * 0.2]));
      polygon(m, l.shoulder, [b, [front, N.top, s * N.hump], [wall, N.top, s * N.hump], w1, f], [0, 0, s]);
      polygon(m, l.nose, [[front, N.top, s * N.hump], [N.ridge, N.top, 0], [CAB.ridge, N.top, 0], [wall, N.top, s * N.hump]], [0, 1, 0]);
    }
  });
  m.scope("doors", () => {
    // the hinged front between the hump's edges, its middle seam, the hinges
    const strip = (z: number, y0: number, y1: number, off: number) => prowPoly(m, "black", noseAt, 1, [[z - 0.007, y0], [z + 0.007, y0], [z + 0.007, y1], [z - 0.007, y1]], off);
    for (const s of [-1, 1]) {
      strip(s * 0.815, D + 0.16, N.y1, 0.016);
      for (const y of [2.1, 2.72, 3.38]) block(m, l.nose, noseAt(0.815) - 0.02, noseAt(0.815) + 0.045, y - 0.07, y + 0.07, ...side(s, 0.785, 0.845));
    }
    strip(0.15, D + 0.1, N.top, 0.01);
  });
  m.scope("grab irons", () => {
    const iron = (z0: number, z1: number, y: number) => {
      const a = noseAt(z0), b = noseAt(z1);
      rail(m, l.nose, [[a, y, z0], [a + 0.08, y - 0.02, z0], [b + 0.08, y - 0.02, z1], [b, y, z1]], 0.014, 4);
    };
    for (const y of [3.46, 3.1, 2.72, 2.31]) iron(-0.27, -0.74, y);
    for (const s of [-1, 1]) iron(s * 0.92, s * 1.34, 2.84);
  });
  m.scope("shoulders", () => {
    for (const s of [-1, 1]) {
      m.prism("black", ngon(10, 0.075, 0, 9.42, s * 1.03), 3.6, 3.79);
      m.prism("black", ngon(10, 0.095, 0, 9.42, s * 1.03), 3.78, 3.83);
      m.cap("black", ngon(10, 0.095, 0, 9.42, s * 1.03), 3.78, false);
      // the rails to climb by, one along the fold, one at the cab
      rail(m, l.rails, [[9.68, 3.66, s * 0.9], [9.72, 3.8, s * 0.9], [9.74, 3.68, s * 1.42], [9.7, 3.54, s * 1.42]], 0.015, 5);
      rail(m, l.rails, [[8.88, 3.64, s * 1.22], [8.9, 3.76, s * 1.22], [8.84, 3.68, s * 1.5], [8.82, 3.56, s * 1.5]], 0.015, 5);
    }
  });
  if (l.lamps === "nose")
    m.scope("headlights", () => {
      prowPoly(m, "black", noseAt, 1, rounded(-0.16, 0.13, 3.13, 3.68, 0.03, 1), 0.014);
      for (const y of [3.3, 3.52]) lamp(m, N.ridge - 0.01, -0.015, y, 0.085);
    });
}

/** A sealed beam in its bright ring. */
function lamp(m: MeshBuilder, x: number, z: number, y: number, r: number): void {
  m.tube("silver", "x", z, y, r + 0.018, r, x - 0.03, x + 0.055, 12);
  extrude(m, "lampHead", "x", ngon(12, r, 0, z, y), [x - 0.02, x + 0.04]);
}

function cab(m: MeshBuilder, l: Sd70Paint): void {
  const c = CAB, N = NOSE;
  m.scope("shell", () => {
    for (const s of [-1, 1]) {
      // the side with the nose's ahead of it, up to the eaves
      paintedPolygon(m, l.cab, [[c.x0, D, s * H], [N.corner, D, s * H], [N.corner, N.y0, s * H], [N.seam, N.side, s * H], [c.corner, N.side + 0.03, s * H], [c.corner, c.eave, s * H], [c.x0, c.eave, s * H]], [0, 0, s]);
      const half = ([[0, N.top], [N.hump, N.top], [N.hump, N.top - 0.02], [H, N.side + 0.03], [H, c.eave], [c.flat, c.top], [0, c.top]] as const).map(([z, y]): Vec3 => [cabAt(z), y, s * z]);
      paintedPolygon(m, l.front, half, [1, 0, s * 0.32]);
    }
    paintedPolygon(m, l.cab, [[c.x0, D, -H], [c.x0, D, H], [c.x0, c.eave, H], [c.x0, c.top, c.flat], [c.x0, c.top, -c.flat], [c.x0, c.eave, -H]], [-1, 0, 0]);
  });
  m.scope("roof", () => {
    for (const s of [-1, 1]) {
      const slope: Vec3[] = [[c.x0, c.eave, s * H], [c.corner, c.eave, s * H], [cabAt(c.flat), c.top, s * c.flat], [c.x0, c.top, s * c.flat]];
      polygon(m, l.cabRoof, slope, outward(slope, [0, 1, s]));
      polygon(m, l.cabRoof, [[c.x0, c.top, 0], [c.x0, c.top, s * c.flat], [cabAt(c.flat), c.top, s * c.flat], [c.ridge, c.top, 0]], [0, 1, 0]);
      // the drip rail over the windscreens, the grab iron on the roof's corner
      m.rod(l.cabRoof, [c.corner + 0.02, c.eave + 0.01, s * (H - 0.01)], [cabAt(c.flat) + 0.02, c.top + 0.01, s * c.flat], 0.018, 5);
      rail(m, l.stairRails, [[cabAt(1.12) - 0.06, c.top - 0.06, s * 1.12], [cabAt(1.12) - 0.04, c.top, s * 1.18], [cabAt(1.42) - 0.04, c.eave + 0.15, s * 1.42], [cabAt(1.42) - 0.06, c.eave + 0.08, s * 1.42]], 0.014, 5);
      for (const x of [6.9, 7.9]) block(m, l.cabRoof, x - 0.02, x + 0.02, c.top, c.top + 0.03, ...side(s, 0.45, c.flat));
    }
    m.loft("cream", [[6.95, -0.42], [6.95, 0.42], [7.9, 0.42], [7.9, -0.42]], c.top, [[7.02, -0.35], [7.02, 0.35], [7.83, 0.35], [7.83, -0.35]], c.top + 0.1);
    m.prism("black", ngon(6, 0.02, 0, 6.6, 0.3), c.top, c.top + 0.16);
  });
  m.scope("windscreen", () => {
    for (const s of [-1, 1]) {
      // the foot rises toward the middle, the upper corner cut to the roof's slope
      const pane = (mat: string, g: number, off: number) => {
        const a = 0.1 + g, b = 1.45 - g, y1 = 4.33 - g, r = 0.09 - g;
        const q: UV[] = [[a + r, 3.885 + g], [b - r, 3.825 + g], [b - r * 0.3, 3.83 + g + r * 0.3], [b, 3.825 + g + r], [b, y1 - r - 0.03], [b - r * 0.4, y1 - r * 0.4 - 0.01], [b - r - 0.04, y1], [a + r, y1], [a + r * 0.3, y1 - r * 0.3], [a, y1 - r], [a, 3.885 + g + r], [a + r * 0.3, 3.885 + g + r * 0.3]];
        prowPoly(m, mat, cabAt, 1, q.map(([z, y]): UV => [s * z, y]), off);
      };
      pane("rubber", 0, 0.004);
      pane("glass", 0.035, 0.009);
      // the wipers hang from over the pane
      for (const [z, w] of [[0.48, 0.77], [1.06, 1.35]] as const) {
        m.rod("black", [cabAt(z) + 0.07, 4.46, s * z], [cabAt(w) + 0.03, 4.02, s * w], 0.011, 4);
        block(m, "black", cabAt(z) - 0.01, cabAt(z) + 0.08, 4.43, 4.49, ...side(s, z - 0.03, z + 0.03));
      }
    }
  });
  m.scope("number boards", () => {
    // three boxes proud of the roof: a board on either plane, the headlights' or a plain one between them
    const [y0, y1] = [4.47, 4.76], face = (z: number) => cabAt(z) + 0.09;
    for (const s of [-1, 1]) {
      const p = (z: number, y: number, back: number): Vec3 => [face(z) - back, y, s * z];
      m.slab(l.housing, [p(0.25, y0, 0), p(0.78, y0, 0), p(0.78, y1, 0), p(0.25, y1, 0)], [-0.36, 0, 0]);
      prowPoly(m, l.board, face, 1, rounded(0.3, 0.745, y0 + 0.035, y1 - 0.035, 0.05, 2).map(([z, y]): UV => [s * z, y]), 0.005);
      layFigures(m, l.boardText, face, l.boardNumber ?? l.number, s * 0.522, y0 + 0.075, 0.14, 0.088, 0.016, 0.026, 0.01);
    }
    block(m, l.housing, 8.8, c.ridge + 0.13, y0 - 0.03, y1 + 0.015, -0.27, 0.27);
    if (l.lamps === "brow") {
      decalX(m, "black", c.ridge + 0.134, 1, -0.24, 0.24, y0 + 0.01, y1 - 0.025);
      for (const z of [-0.115, 0.115]) lamp(m, c.ridge + 0.13, z, (y0 + y1) / 2 - 0.008, 0.085);
    }
  });
  m.scope("side windows", () => { for (const s of [-1, 1]) cabWindows(m, l, s); });
  m.scope("cab doors", () => {
    for (const s of [-1, 1]) {
      // the lockers under the floor, the front one's slanting edge; the seam between cab and nose
      seamY(m, s, H, 6.44, 8.58, 2.56);
      seamX(m, s, H, 6.62, D + 0.12, 2.55);
      seamX(m, s, H, 8.62, D + 0.08, N.side);
      sidePoly(m, "black", s, H + 0.004, [[8.05, 2.55], [8.07, 2.55], [8.5, D + 0.14], [8.48, D + 0.14]]);
      seamX(m, s, H, N.seam, D + 0.08, N.side - 0.02);
      seamY(m, s, H, 6.5, 8.55, 3.43);
      for (const x of [6.88, 7.82]) decalZ(m, "black", s * (H + 0.005), s, x - 0.035, x + 0.035, 2.32, 2.42);
      decalZ(m, "cream", s * (H + 0.005), s, 9.15, 9.35, 2.18, 2.44);
      // the step under the locker
      block(m, l.anticlimber, 6.95, 7.75, D - 0.012, D + 0.02, ...side(s, H, H + 0.05));
    }
    for (let i = 0; i < 5; i++) decalZ(m, "grille", -H - 0.005, -1, 7.24, 7.62, 2.02 + i * 0.068, 2.055 + i * 0.068);
    decalZ(m, "black", H + 0.005, 1, 9.09, 9.43, 3.11, 3.17);
  });
  m.scope("rear windows", () => {
    decalX(m, "rubber", c.x0 - 0.004, -1, ...side(1, HOOD_HALF + 0.08, H - 0.07), 2.8, 4.2);
    decalX(m, "glass", c.x0 - 0.008, -1, ...side(1, HOOD_HALF + 0.12, H - 0.11), 3.5, 4.14);
  });
}

/** One side's windows in their bright frames: a pane at the rear, the sliding pair, one at the front, under the folded awning. */
function cabWindows(m: MeshBuilder, l: Sd70Paint, s: number): void {
  const y0 = 3.58, y1 = 4.24, z = H + 0.004;
  const pane = (a: number, b: number) => {
    decalZ(m, l.frames, s * z, s, a, b, y0, y1);
    decalZ(m, "glass", s * (z + 0.004), s, a + 0.035, b - 0.035, y0 + 0.035, y1 - 0.035);
  };
  pane(6.64, 7.02);
  pane(7.1, 8.02);
  pane(8.14, 8.55);
  decalZ(m, l.frames, s * (z + 0.008), s, 7.5, 7.54, y0 + 0.035, y1 - 0.035);
  // the sliding pane pushed forward, seen edge on, and the arm rest
  block(m, l.frames, 7.98, 8.12, y0 - 0.02, y1, ...side(s, H + 0.002, H + 0.03));
  block(m, "black", 7.1, 8.0, y0 - 0.05, y0 - 0.005, ...side(s, H, H + 0.05));
  const q: Vec3[] = [[6.4, CAB.eave + 0.02, s * (H - 0.03)], [8.66, CAB.eave + 0.02, s * (H - 0.03)], [8.6, 4.17, s * 1.64], [6.46, 4.17, s * 1.64]];
  m.slab(l.awning, q, [0, -0.02, 0]);
}

function walkways(m: MeshBuilder, l: Sd70Paint): void {
  const z = 1.585;
  const post = (x: number, s: number, y0: number, y1: number) => block(m, l.rails, x - 0.024, x + 0.024, y0, y1, ...side(s, DECK_HALF, DECK_HALF + 0.036));
  m.scope("right rail", () => {
    // along the walkway, then up over the lockers to the cab
    rail(m, l.rails, [[-9.6, 2.8, z], [3.2, 2.8, z], [4.02, 3.62, z], [6.34, 3.62, z]], 0.02);
    for (const x of [-9.7, -8.77, -7.84, -6.89, -5.7, -4.41, -3.42, -2.2, -0.96, 0.29, 1.54, 2.77]) post(x, 1, SILL_BOTTOM + 0.02, 2.8);
    for (const x of [4.31, 5.17, 6.14]) block(m, l.rails, x - 0.022, x + 0.022, 2.6, 3.62, H, H + 0.045);
  });
  m.scope("left rail", () => {
    rail(m, l.rails, [[-9.6, 2.8, -z], [2.1, 2.8, -z]], 0.02);
    for (const x of [-9.85, -9.06, -8.12, -6.88, -5.62, -4.36, -3.1, -1.85, -0.6, 0.65, 1.9]) post(x, -1, SILL_BOTTOM + 0.02, 2.8);
  });
}

/** The long tank, its lower sides raked and its ends cut; on the right two air reservoirs lie over it, on the left the feed pipe and a box. */
function underframe(m: MeshBuilder, l: Sd70Paint): void {
  const t = TANK;
  m.scope("fuel tank", () => {
    const sec = (w: number, y0: number): Array<[number, number]> => [[-w + 0.62, y0], [w - 0.62, y0], [w, 0.74], [w, t.top - 0.03], [w - 0.06, t.top], [-w + 0.06, t.top], [-w, t.top - 0.03], [-w, 0.74]];
    m.sweep(l.tank, "x", sec(1.12, t.y0 + 0.16), t.x0, sec(t.half, t.y0), t.x0 + 0.36);
    m.sweep(l.tank, "x", sec(t.half, t.y0), t.x0 + 0.36, sec(t.half, t.y0), t.x1 - 0.36, false);
    m.sweep(l.tank, "x", sec(t.half, t.y0), t.x1 - 0.36, sec(1.12, t.y0 + 0.16), t.x1);
    for (const s of [-1, 1]) {
      const x = s > 0 ? -1.5 : 0.7;
      decalZ(m, "plate", s * (t.half + 0.004), s, x - 0.035, x + 0.035, 0.86, 1.08);
      m.prism("steel", ngon(8, 0.07, 0, -1.6, s * 1.36), t.top - 0.01, t.top + 0.1);
      m.prism("plate", ngon(8, 0.055, 0, -1.6, s * 1.36), t.top + 0.1, t.top + 0.14);
    }
  });
  m.scope("air reservoirs", () => {
    for (const [a, b] of [[-3.76, -1.94], [-0.24, 3.6]] as const) {
      const r = 0.23, y = 1.365, z = 1.3, q = ngon(14, r, Math.PI / 14, z, y), c = ngon(14, r * 0.6, Math.PI / 14, z, y);
      m.sweep(l.tank, "x", c, a, q, a + 0.1);
      m.sweep(l.tank, "x", q, a + 0.1, q, b - 0.1, false);
      m.sweep(l.tank, "x", q, b - 0.1, c, b);
      for (const x of [a + 0.45, b - 0.45]) m.sweep("underframe", "x", ngon(14, r + 0.012, Math.PI / 14, z, y), x - 0.02, ngon(14, r + 0.012, Math.PI / 14, z, y), x + 0.02);
    }
    block(m, "black", -1.5, -0.7, 1.12, 1.5, 0.9, 1.28);
  });
  m.scope("left side piping", () => {
    rail(m, "underframe", [[3.9, 1.35, -1.38], [0.3, 1.35, -1.38], [-0.15, 1.58, -1.38]], 0.055, 7);
    block(m, l.tank, -3.36, -2.04, t.top, 1.62, -1.5, -0.95);
    block(m, "white", -2.78, -2.66, 1.34, 1.42, -1.508, -1.5);
  });
  m.scope("air dryer", () => {
    // the filters and pipes hanging between the tank and the front truck
    for (const s of [-1, 1]) {
      block(m, "underframe", 3.78, 4.12, 0.95, SILL_BOTTOM, ...side(s, 0.75, 1.25));
      for (const x of [3.86, 4.05]) m.rod("rubber", [x, 1.6, s * 1.36], [x + 0.04, 0.6, s * 1.34], 0.035, 6);
    }
  });
}

// ---------------------------------------------------------------------------
// The distant model (docs/models/lod.md)

export function sd70aceLod(key: Sd70Key, budget = 100): MeshBuilder {
  const l = PAINTS[key];
  const shell = (x0: number, x1: number, half: number, y1: number, sides: readonly LodBand[], end: readonly LodBand[], roof: string, extra: Partial<LodShell> = {}): LodShell => ({
    y0: D, xc: (x0 + x1) / 2, tip: [[D, (x1 - x0) / 2], [y1, (x1 - x0) / 2]],
    hw: [[D, half], [y1, half]],
    side: sides, end, roof, ...extra,
  });
  const top = 4.5;
  const hood = shell(-10.5, CAB.x0, HOOD_HALF, top, lodBands(l.far.body, D, top), lodBands(l.far.body, D, top), l.roof, { ends: [-1] });
  const cabBox = shell(CAB.x0, 8.92, H, CAB.top, lodBands(l.far.cab, D, CAB.top), [[D, CAB.top, bandAt(l.front, 4)]], l.cabRoof, {
    endWindows: [-1, 1].map((s) => ({ u: s > 0 ? [0.1, 1.42] as const : [-1.42, -0.1] as const, y: [3.86, 4.3] as const, mat: LOD_GLASS, ends: [1], optional: 50 })),
    sideWindows: sideWindows([{ u: [6.64, 8.55], y: [3.6, 4.22] }]),
    hw: [[D, H], [CAB.eave, H], [CAB.top, CAB.flat]],
  });
  const front = shell(8.92, 10.12, H, 3.6, lodBands(l.far.cab, D, 3.6), [[D, 3.6, l.nose]], l.nose, { ends: [1] });
  const boxes: LocoBox[] = [
    { name: "frame", mat: l.sillStripe ? l.sillStripe[2] : l.frame, x: [-END, END], y: [SILL_BOTTOM, D], w: DECK_HALF },
    { name: "radiator", mat: l.lip, x: [RAD.x0, RAD.x1], y: [3.9, RAD.top], w: RAD.lip },
    { name: "fuel tank", mat: l.tank, x: [TANK.x0, TANK.x1], y: [TANK.y0, SILL_BOTTOM], w: TANK.half - 0.1, top: false },
    { name: "plough", mat: l.pilot, x: [END - 0.2, END + 0.15], y: [0.12, SILL_BOTTOM], w: 1.45, top: false, optional: 30 },
  ];
  return locoLod({
    palette: { ...US_PALETTE, ...l.palette },
    shells: [hood, front, cabBox],
    boxes,
    gear: [-1, 1].map((e) => ({ xc: e * TRUCK_CENTRE, half: 2.7, top: 1.05 })),
  }, budget);
}

// ---------------------------------------------------------------------------
// Liveries: each railroad's scheme from photographs of the class (assets/emd-sd70ace/SOURCES.md)

const number = (m: MeshBuilder, mat: string, text: string, s: number, xc: number, y0: number, h: number, w: number, gap: number, pen: number, edge?: string): void => {
  if (edge) wallFacets(m, edge, s, H + 0.005, xc, y0, figures(text, h, w, gap, pen, 0.022));
  wallFacets(m, mat, s, H + 0.009, xc, y0, figures(text, h, w, gap, pen));
};

/** Union Pacific 8505: armour yellow under a grey top, the red stripe between them at the windscreens' foot, stepping up along the engine hood; the winged shield, the waving flag, "BUILDING AMERICA". */
const unionPacific: Sd70Paint = {
  number: "8505",
  palette: { ...pick("upYellow", "upGrey", "upRed", "upBlue", "upWhite", "upNavy", "upShoulder", "upHousing", "slatGold", "truckTaupe", "tankTaupe", "dark"), yellowTag: C.upYellow },
  fore: [[0, 3.47, "upYellow"], [3.47, 3.55, "upRed"], [3.55, 9, "upGrey"]],
  hood: [[0, 3.81, "upYellow"], [3.81, 3.89, "upRed"], [3.89, 9, "upGrey"]],
  rear: [[0, 3.81, "upYellow"], [3.81, 3.89, "upRed"], [3.89, 9, "upGrey"]],
  cab: [[0, 3.555, "upYellow"], [3.555, 3.64, "upRed"], [3.64, 9, "upGrey"]],
  front: [[0, 3.565, "upYellow"], [3.565, 3.65, "upRed"], [3.65, 9, "upGrey"]],
  far: { body: [[0, 3.84, "upYellow"], [3.84, 9, "upGrey"]], cab: [[0, 3.6, "upYellow"], [3.6, 9, "upGrey"]] },
  nose: "upYellow", shoulder: "upShoulder", roof: "upGrey", cabRoof: "upGrey", awning: "upGrey", lip: "upGrey", lipEnds: [[0, 3.81, "upYellow"], [3.81, 3.89, "upRed"], [3.89, 9, "upGrey"]], housing: "upHousing", slats: "slatGold", frames: "silver", board: "boardBlack", boardText: "cream", lamps: "brow",
  frame: "upYellow", anticlimber: "upYellow", pilot: "dark", trucks: "truckTaupe", tank: "tankTaupe", rails: "dark", stairRails: "silver", posts: "dark", endRails: "dark", treads: "silver",
  marks: (m) => {
    m.scope("wings", () => {
      wings(m, 2.86);
      shield((mat, pts, layer) => prowPoly(m, mat, noseAt, 1, pts.map(([u, v]): UV => [-u, 2.7 + v]), 0.012 + layer * 0.004), 0.7);
      for (const [text, y] of [["UNION", 3.235], ["PACIFIC", 3.125]] as const) prowText(m, "upWhite", noseAt, 1, text, 0, y, 0.085, text.length > 5 ? 0.056 : 0.064, 0.014, 0.018, 0.028);
    });
    m.scope("number", () => { for (const s of [-1, 1]) number(m, "upRed", "8505", s, 7.6, 2.78, 0.51, 0.34, 0.1, 0.078, "upNavy"); });
  },
  lettering: (m) => {
    for (const s of [-1, 1]) {
      // the stripe's step up from the cab's level to the engine hood's
      const z = HOOD_HALF + 0.005, x = FORE.x0 + 1.2;
      sidePoly(m, "upYellow", s, z, [[x, 3.47], [x + 0.36, 3.47], [x, 3.81]]);
      sidePoly(m, "upRed", s, z, [[x + 0.36, 3.47], [x + 0.46, 3.47], [x + 0.46, 3.55], [x, 3.89], [x, 3.81]]);
      sideWords(m, "upHousing", "BUILDING AMERICA", s, HOOD_HALF + 0.007, -4.15, 2.34, 0.16, 0.1, 0.022);
      shield((mat, pts, layer) => sidePoly(m, mat, s, HOOD_HALF + 0.006 + layer * 0.004, pts.map(([u, v]): UV => [-5.55 + s * u, 2.03 + v])), 0.78);
      flag(m, s);
    }
  },
};

/** The flag waving from a leaning pole along the engine hood, its canton toward the cab on both sides (UP 8755, 8505). */
function flag(m: MeshBuilder, s: number): void {
  const x0 = 1.42, x1 = -2.0, rows = 13, cols = 9, z = HOOD_HALF;
  const y = (u: number, v: number): number => 2.0 + 0.13 * Math.sin(u * 9 - 0.6) - 0.02 * u + v * (1.5 - 0.22 * u);
  const cell = (mat: string, a: number, b: number, c: number, d: number, off: number) => {
    const p = (u: number, v: number): Vec3 => [x0 + (x1 - x0) * u - 0.62 * v * (1 - u * 0.75), y(u, v), s * (z + off)];
    m.facets(mat, [p(a, c), p(b, c), p(b, d), p(a, c), p(b, d), p(a, d)], [0, 0, s]);
  };
  for (let i = 0; i < cols; i++) {
    cell("upWhite", i / cols, (i + 1) / cols, 0, 1, 0.007);
    for (let r = 0; r < rows; r += 2) cell("upRed", i / cols, (i + 1) / cols, r / rows, (r + 1) / rows, 0.011);
  }
  for (let i = 0; i < 4; i++) {
    cell("upNavy", i / cols, (i + 1) / cols, 6 / rows, 1, 0.015);
    for (const [du, dv] of [[0.02, 0.53], [0.07, 0.63], [0.02, 0.73], [0.07, 0.83], [0.02, 0.92]] as const) cell("upWhite", i / cols + du, i / cols + du + 0.017, dv, dv + 0.035, 0.019);
  }
}

/** Norfolk Southern 1193: blue-black, a white band over the windscreens, five white stripes round the nose into the horse's white field, the speed lines, horse's head and "NS" on the hood, a pale sill. */
const NS_STRIPES = [[2.92, 3.03], [2.73, 2.84], [2.54, 2.65], [2.35, 2.46], [2.16, 2.27]] as const;
const norfolkSouthern: Sd70Paint = {
  number: "1193", boardNumber: "||93",
  palette: { ...pick("nsBlack", "nsWhite", "nsYellow", "nsSill", "truckGrey", "tankGrey"), yellowTag: C.nsYellow },
  fore: [[0, 9, "nsBlack"]], hood: [[0, 9, "nsBlack"]], rear: [[0, 9, "nsBlack"]], cab: [[0, 9, "nsBlack"]],
  front: [[0, 4.37, "nsBlack"], [4.37, 4.62, "nsWhite"], [4.62, 9, "nsBlack"]],
  far: { body: [[0, 9, "nsBlack"]], cab: [[0, 9, "nsBlack"]] },
  nose: "nsBlack", shoulder: "nsBlack", roof: "nsBlack", cabRoof: "nsBlack", awning: "nsSill", lip: "nsBlack", lipEnds: [[0, 9, "nsBlack"]], housing: "nsSill", slats: "grille", frames: "steel", board: "nsWhite", boardText: "nsBlack", lamps: "brow",
  frame: "nsBlack", sillStripe: [1.69, 1.83, "nsSill"], anticlimber: "nsSill", pilot: "nsBlack", trucks: "truckGrey", tank: "tankGrey", rails: "nsBlack", stairRails: "nsYellow", posts: "nsBlack", endRails: "nsBlack", treads: "nsYellow",
  marks: (m) => {
    m.scope("nose stripes", () => {
      // one white field over the whole front, the dark gaps between the stripes cut into it from both sides
      const y0 = NS_STRIPES[4][0], y1 = NS_STRIPES[0][1];
      for (const s of [-1, 1]) prowPoly(m, "nsWhite", noseAt, 1, [[0, y0], [s * H, y0], [s * H, y1], [0, y1]], 0.004);
      for (let i = 0; i < 4; i++) {
        const a = NS_STRIPES[i + 1]![1], b = NS_STRIPES[i]![0], r = 0.22 + i * 0.055, q = 0.52 - i * 0.055;
        prowPoly(m, "nsBlack", noseAt, 1, [[r + 0.05, a], [H, a], [H, b], [r, b]], 0.008);
        prowPoly(m, "nsBlack", noseAt, 1, [[-q + 0.03, a], [-H, a], [-H, b], [-q, b]], 0.008);
      }
      horse(m, "nsBlack");
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const [a, b] = NS_STRIPES[i]!;
        sidePoly(m, "nsWhite", s, H + 0.004, [[9.17 + i * 0.1, a], [NOSE.corner, a], [NOSE.corner, b], [9.12 + i * 0.1, b]]);
      }
    });
    m.scope("rear stripes", () => {
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const a = 3.5 - i * 0.195;
        rearPoly(m, "nsWhite", [[s * (1.0 - i * 0.085 - 0.04), a], [s * 0.28, a], [s * 0.28, a + 0.105], [s * (1.0 - i * 0.085), a + 0.105]], 0.005);
      }
      rearPoly(m, "nsWhite", [[-0.28, 2.72], [0.28, 2.72], [0.28, 3.605], [-0.28, 3.605]], 0.005);
      for (const s of [-1, 1]) m.facets("nsWhite", figures("||93", 0.22, 0.17, 0.035, 0.055).map(([u, v]): Vec3 => [rearAt(0.66 + s * u * 0.75) - 0.012, 3.86 + v, s * 0.66 + u * 0.75]), [-1, 0, s * 0.9]);
    });
    m.scope("number", () => { for (const s of [-1, 1]) number(m, "nsWhite", "||93", s, 7.6, 2.92, 0.35, 0.27, 0.05, 0.085); });
  },
  lettering: (m) => {
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? -3.45 : 2.0, z = HOOD_HALF + 0.007;
      nsEmblem(m, "nsWhite", s, z, x0, 2.95, 0.68);
      for (const [text, u, y] of [["NORFOLK", 3.42, 2.58], ["SOUTHERN", 3.5, 2.24]] as const) wallFacets(m, "nsWhite", s, z, x0 + s * u, y, figures(text, 0.27, 0.235, 0.03, 0.07).map(([a, v]): UV => [a + 0.22 * v, v]));
    }
  },
};

/** A yellow band from y0 to y1 with black pinstripes: its edge toward the orange and two inside. */
function pinstriped(y0: number, y1: number, edgeLow: boolean): Band[] {
  const w = 0.02, p = (y1 - y0) / 3, out: Band[] = [];
  if (edgeLow) out.push([y0 - w, y0, "bnsfBlack"]);
  for (let i = 0; i < 3; i++) {
    out.push([y0 + i * p, y0 + (i + 1) * p - (i < 2 ? w : 0), "bnsfYellow"]);
    if (i < 2) out.push([y0 + (i + 1) * p - w, y0 + (i + 1) * p, "bnsfBlack"]);
  }
  if (!edgeLow) out.push([y1, y1 + w, "bnsfBlack"]);
  return out;
}

/** BNSF 9211, Heritage III: orange between pinstriped yellow bands, the hood's top black, the nose's shoulders dark; the heavy slanting BNSF over its tapering stroke on the nose and the hood. */
const BNSF_LOW = pinstriped(D + 0.02, 2.05, false);
const BNSF_HOOD: Band[] = [[0, D + 0.02, "bnsfYellow"], ...BNSF_LOW, [2.07, 3.35, "bnsfOrange"], ...pinstriped(3.37, 3.67, true), [3.67, 9, "bnsfBlack"]];
const BNSF_CAB: Band[] = [[0, D + 0.02, "bnsfYellow"], ...BNSF_LOW, [2.07, 9, "bnsfOrange"]];
const bnsf: Sd70Paint = {
  number: "9211",
  palette: { ...pick("bnsfOrange", "bnsfBlack", "bnsfYellow", "bnsfShoulder", "slatRust", "truckTaupe", "tankTaupe", "dark"), yellowTag: C.bnsfYellow },
  fore: BNSF_HOOD, hood: BNSF_HOOD, rear: BNSF_HOOD, cab: BNSF_CAB, front: [[0, 9, "bnsfOrange"]],
  far: { body: [[0, 3.36, "bnsfOrange"], [3.36, 3.67, "bnsfYellow"], [3.67, 9, "bnsfBlack"]], cab: [[0, 9, "bnsfOrange"]] },
  nose: "bnsfOrange", shoulder: "bnsfShoulder", roof: "bnsfBlack", cabRoof: "bnsfOrange", awning: "bnsfOrange", lip: "bnsfBlack", lipEnds: [[0, 9, "bnsfBlack"]], housing: "bnsfOrange", slats: "slatRust", frames: "silver", board: "boardBlack", boardText: "cream", lamps: "nose",
  frame: "bnsfBlack", patches: true, anticlimber: "bnsfYellow", pilot: "dark", trucks: "truckTaupe", tank: "tankTaupe", rails: "bnsfBlack", stairRails: "silver", posts: "bnsfYellow", endRails: "silver", treads: "silver",
  marks: (m) => {
    m.scope("nose lettering", () => {
      for (const [mat, g, off] of [["bnsfYellow", 0.018, 0.004], ["bnsfBlack", 0, 0.008]] as const) prowFacets(m, mat, noseAt, 1, bnsfLetters(0.28, 0.53, 0.09, g, 0.62).map(([u, v]): UV => [-0.03 - u, 2.78 + v]), off);
      prowPoly(m, "bnsfYellow", noseAt, 1, [[1.45, 2.5], [1.32, 2.69], [-1.32, 2.7]], 0.004);
      prowPoly(m, "bnsfBlack", noseAt, 1, [[1.41, 2.52], [1.31, 2.67], [-1.12, 2.68]], 0.008);
      // the yellow band dips to the ridge over a black foot
      const dip = (y: number, z: number) => y - 0.07 * (1 - Math.abs(z) / H);
      for (const s of [-1, 1]) {
        const strip = (mat: string, a: number, b: number) => prowPoly(m, mat, noseAt, 1, [[s * H, dip(a, H)], [0, dip(a, 0)], [0, dip(b, 0)], [s * H, dip(b, H)]], 0.004);
        prowPoly(m, "bnsfBlack", noseAt, 1, [[s * H, D], [0, D], [0, dip(1.95, 0)], [s * H, 1.95]], 0.004);
        strip("bnsfYellow", 1.95, 2.045);
        strip("bnsfBlack", 2.045, 2.07);
      }
    });
    m.scope("number", () => {
      for (const s of [-1, 1]) {
        number(m, "bnsfBlack", "9211", s, 7.62, 2.8, 0.47, 0.35, 0.05, 0.085);
        sideWords(m, "bnsfYellow", "SD70ACe", s, DECK_HALF + 0.006, 8.75, 1.7, 0.09, 0.075, 0.018);
        m.facets("bnsfBlack", boldText("9211", 0.2, 0.13, 0.03, 0.035).map(([u, v]): Vec3 => [rearAt(0.66 + s * u * 0.75) - 0.008, 3.02 + v, s * 0.66 + u * 0.75]), [-1, 0, s * 0.9]);
      }
    });
  },
  lettering: (m) => {
    for (const s of [-1, 1]) {
      const xc = -0.35, z = HOOD_HALF + 0.007;
      for (const [mat, g, off] of [["bnsfYellow", 0.028, 0], ["bnsfBlack", 0, 0.004]] as const) wallFacets(m, mat, s, z + off, xc, 2.6, bnsfLetters(0.45, 0.96, 0.17, g, 0.6));
      const u = (a: number) => xc + s * a;
      sidePoly(m, "bnsfYellow", s, z, [[u(-2.72), 2.12], [u(2.1), 2.425], [u(-2.52), 2.43]]);
      sidePoly(m, "bnsfBlack", s, z + 0.004, [[u(-2.65), 2.15], [u(1.85), 2.415], [u(-2.5), 2.405]]);
    }
  },
};

const PAINTS: Record<Sd70Key, Sd70Paint> = { unionPacific, norfolkSouthern, bnsf };
export const SD70_NUMBERS: readonly string[] = [unionPacific.number, norfolkSouthern.number, bnsf.number];
