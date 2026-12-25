// Indian Railways' BOXN open wagon and BCNA covered wagon (the `unit` of
// proc-vehicle-ir-boxn-wagon), measured on photographs (assets/ir-boxn-wagon/SOURCES.md) and drawn to
// the published figures. What they share (CASNUB bogies, underframe, stencils) is in inBoxnParts.ts.
//
// BOXN - 10.713 m over the couplers, 3.233 m high, bogie centres 6.524 m. The side is the brown ER 43031's
//   (photo-caboose-of-a-boxn-freight-train-at-pithapuram-02.jpg; a 1-D projective fit through its stanchions,
//   residual under 0.2 of a bay): twelve equal bays (0.81 m); two flap doors a side, each filling two bays
//   (the third and fourth from the middle), head 1.96 m, bottom bar 1.29 m, under a hinge beam 2.05 m up,
//   the stanchion over a door ending on that beam; one rib at 2.55 m across the four bays between the
//   doors; two at 2.52 and 1.88 m on the last bay, running on round the end. The end: four posts under a
//   0.23 m deep top beam (the -01 photograph beside it).
// BCNA - 15.429 m over the couplers, bogie centres 10.15 m, 4.27 m high. Its photographs show the BCNHL,
//   the shorter wagon of the same family (10.96 m): the shapes and lettering are taken from it, spread along
//   the longer body. The end (photo-indian-railways-bcnhl-freight-wagon.jpg, about 342 px/m) gives the roof:
//   a half ellipse 1.0 m high springing upright from the side at 3.27 m, without an eave. Doors, tracks,
//   locks, stripes and plates from the two Malkajgiri photographs; lettering from WCR 46304 there.
// The registry is worldWagons.ts.

import { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { rods } from "./coachKit.ts";
import { enumParam } from "./emuParts.ts";
import type { LodBand, LodPart } from "./lodKit.ts";
import { bogieParts, fitUnit, type UnitBody } from "./lodUnits.ts";
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, loadLodPart } from "./loadKit.ts";
import { lodRoofBox } from "./lodKit.ts";
import {
  AXLE_HALF, DECAL, IR_WAGON_PALETTE, PAMARE, PURVA, SIDE_Y0, TAN, TEAR, VAHAN, VAPASI, WHEEL_R,
  endBlock, hatPost, hindi, hindiWidth, noticePlate, ridge, rounded, sideBlock, sideDecal, stencil, trucksAndCouplers, underframe, warningPanel, type Pt,
} from "./inBoxnParts.ts";

const COUPLER_Y = 0.88;
/** The same parameter as worldWagons.ts' WAGON_PARAMS (kept here to avoid an import cycle). */
const PARAMS: ParamSpec[] = [enumParam("unit", "Wagon", { open: "Open wagon", covered: "Covered wagon" })];

const PALETTE = { ...IR_WAGON_PALETTE, ...LOAD_PALETTE };

const sideName = (s: number): string => (s > 0 ? "right side" : "left side");
const endName = (e: number): string => (e > 0 ? "front" : "rear");

/** The warning panels of an end: w x h, their outer edges at |z| = zo, their tops at y1, on |x| = xf. */
function endStripes(m: MeshBuilder, e: number, xf: number, zo: number, y1: number, w: number, h: number): void {
  // u runs to the reader's right: toward -z at the front end, +z at the rear
  for (const left of [-zo, zo - w]) warningPanel(m, w, h, 6, (u, v): Vec3 => [e * xf, y1 - h + v, -e * (left + u)], [e, 0, 0]);
}

// ---------------------------------------------------------------------------
// BOXN

export const BOXN = { length: 10.713, body: 4.92, half: 1.5, top: 3.233, centre: 3.262, number: "43031" };
/** The side's bays, and what the ribs, the hinge beam and the doors measure up from the rail. */
export const BOXN_SIDE = { bay: 0.81, rib: 2.55, endRibs: [2.52, 1.88] as readonly number[], beam: 2.05, door: { from: 2, to: 4, foot: 1.29, head: 1.96 } };
/** The BOXN's floor, inside its sheets. */
const BOXN_FLOOR = SIDE_Y0 + 0.12;

/** A flap door on side s over |x| = a..b at end e: the leaf in its gap, its frame, the hinge beam and hinges, the lower plate and latches. */
function flapDoor(m: MeshBuilder, s: number, e: number, a: number, b: number): void {
  const z = BOXN.half, { foot, head } = BOXN_SIDE.door, y = BOXN_SIDE.beam;
  // `in0` tells the depths of the hidden back faces apart, so that no two lie in one plane
  const B = (mat: string, x0: number, x1: number, y0: number, y1: number, z1: number, in0: number): void => sideBlock(m, mat, s, e * x0, e * x1, y0, y1, z + in0, z + z1);
  const xm = (a + b) / 2;
  m.scope("gap", () => B("wgGap", a, b, 1.03, y - 0.04, 0.006, -0.02));
  m.scope("leaf", () => B("wgBody", a + 0.03, b - 0.03, foot, head, 0.022, -0.004));
  m.scope("frame", () => {
    B("wgRib", a + 0.026, b - 0.026, head - 0.06, head + 0.004, 0.05, 0.008);
    for (const x of [a + 0.026, b - 0.086]) B("wgRib", x, x + 0.06, foot, head - 0.06, 0.05, 0.008);
    B("wgRib", xm - 0.03, xm + 0.03, foot, head - 0.06, 0.045, 0.008);
    m.rod("wgPanel", [e * (a + 0.02), foot, s * (z + 0.045)], [e * (b - 0.02), foot, s * (z + 0.045)], 0.034, 6);
  });
  m.scope("hinge beam", () => {
    B("wgBody", a, b, y - 0.055, y + 0.055, 0.066, -0.01);
    B("wgPanel", a, b, y + 0.055, y + 0.07, 0.07, -0.01);
    m.rod("wgGap", [e * (a + 0.12), y - 0.075, s * (z + 0.05)], [e * (b - 0.12), y - 0.075, s * (z + 0.05)], 0.02, 6);
  });
  m.scope("hinges", () => {
    for (const x of [xm - 0.44, xm + 0.44]) {
      B("wgGap", x - 0.045, x + 0.045, y - 0.155, y + 0.13, 0.08, 0.002);
      B("wgRib", x - 0.075, x + 0.075, y - 0.1, y - 0.05, 0.077, 0.012);
      // the strap down the leaf
      B("wgRib", x - 0.03, x + 0.03, foot, head - 0.06, 0.03, 0.011);
    }
  });
  m.scope("lower plate", () => {
    B("wgRib", a + 0.02, b - 0.02, 1.04, foot - 0.06, 0.02, -0.006);
    for (const x of [xm - 0.56, xm, xm + 0.56]) {
      B("wgPanel", x - 0.06, x + 0.06, foot - 0.09, foot - 0.045, 0.06, 0.004);
      B("wgGap", x - 0.02, x + 0.02, foot - 0.16, foot - 0.09, 0.045, 0.005);
    }
    for (const x of [a + 0.14, b - 0.14]) sideBlock(m, "wgRib", s, e * x - 0.04, e * x + 0.04, 0.8, 1.05, z - 0.025, z + 0.05);
  });
}

function boxn(m: MeshBuilder): void {
  const { body, half, top } = BOXN;
  const { bay, door } = BOXN_SIDE;
  const chord = top - 0.11, deep = top - 0.23;
  m.scope("body", () => {
    // the open box: its floor, side and end sheets, seen into from above (the loads stand on the floor)
    m.scope("floor", () => block(m, "wgFrame", -body + 0.04, body - 0.04, SIDE_Y0, BOXN_FLOOR, -half + 0.04, half - 0.04));
    m.scope("sheets", () => {
      for (const s of [-1, 1]) block(m, "wgBody", -body, body, SIDE_Y0, chord + 0.01, ...side(s, half - 0.04, half));
      for (const e of [-1, 1]) endBlock(m, "wgBody", e, body - 0.04, body, SIDE_Y0, chord + 0.01, -half + 0.04, half - 0.04);
    });
    m.scope("top chord", () => {
      for (const s of [-1, 1]) block(m, "wgBody", -body - 0.02, body + 0.02, chord, top, ...side(s, half - 0.06, half + 0.08));
      for (const e of [-1, 1]) {
        endBlock(m, "wgBody", e, body + 0.02, body + 0.12, deep, top, -half - 0.08, half + 0.08);
        endBlock(m, "wgBody", e, body - 0.06, body + 0.02, chord, top, -half + 0.06, half - 0.06);
      }
    });
    for (const s of [-1, 1])
      m.scope(sideName(s), () => {
        m.scope("sole plate", () => {
          for (const [i, j] of [[-6, -door.to], [-door.from, door.from], [door.to, 6]] as const) sideBlock(m, "wgBody", s, i * bay - (i === -6 ? 0.06 : 0), j * bay + (j === 6 ? 0.06 : 0), 0.99, 1.2, half - 0.01, half + 0.02);
        });
        m.scope("stanchions", () => {
          for (let i = -5; i <= 5; i++) {
            const over = Math.abs(i) > door.from && Math.abs(i) < door.to;
            hatPost(m, "wgRib", s, i * bay, 0.075, over ? BOXN_SIDE.beam + 0.07 : 0.97, chord - 0.002, half - 0.013, half + 0.075);
          }
          for (const e of [-1, 1]) sideBlock(m, "wgRib", s, e * (body - 0.09), e * (body + 0.02), 0.97, chord - 0.002, half - 0.014, half + 0.045);
        });
        m.scope("ribs", () => {
          for (let i = -door.from; i < door.from; i++) sideBlock(m, "wgRib", s, i * bay + 0.07, (i + 1) * bay - 0.07, BOXN_SIDE.rib - 0.05, BOXN_SIDE.rib + 0.05, half - 0.01, half + 0.055);
          for (const e of [-1, 1]) for (const y of BOXN_SIDE.endRibs) sideBlock(m, "wgRib", s, e * (5 * bay + 0.07), e * (body + 0.07), y - 0.05, y + 0.05, half - 0.01, half + 0.06);
        });
        for (const e of [-1, 1]) m.scope(`${endName(e)} door`, () => flapDoor(m, s, e, door.from * bay + 0.075, door.to * bay - 0.075));
        // the stencils of ER 43031, laid out as in its photograph; r is the reader's x
        const z = half + DECAL;
        const X = (r: number): number => s * r;
        m.scope("lettering", () => {
          hindi(m, s, z, PURVA, X(-0.5 * bay), 2.88, 0.17);
          stencil(m, s, z, "E R", X(-0.5 * bay), 2.63, 0.16);
          stencil(m, s, z, "BOXN", X(2.5 * bay), 2.86, 0.1);
          stencil(m, s, z, BOXN.number, X(2.5 * bay), 2.62, 0.19, 0.085);
          noticePlate(m, s, z, X(0.5 * bay), 1.78, 0.6, 0.3, 3);
          sideDecal(m, "black", s, z, X(-1.5 * bay), 1.36, 0.6, 0.26);
          stencil(m, s, z + DECAL, "R 6-14", X(-1.5 * bay), 1.32, 0.09);
          stencil(m, s, z, "CC 58 T", X(4.5 * bay), 2.72, 0.08);
          stencil(m, s, z, "TARE 22 T", X(4.5 * bay), 2.58, 0.08, 0.036);
        });
      });
    for (const e of [-1, 1])
      m.scope(`${endName(e)} end`, () => {
        for (const z of [-0.93, -0.31, 0.31, 0.93]) endBlock(m, "wgRib", e, body - 0.01, body + 0.1, SIDE_Y0 - 0.02, deep, z - 0.05, z + 0.05);
        for (const y of BOXN_SIDE.endRibs) endBlock(m, "wgRib", e, body - 0.01, body + 0.07, y - 0.05, y + 0.05, -half + 0.01, half - 0.01);
        for (const s of [-1, 1]) endBlock(m, "wgRib", e, body - 0.01, body + 0.05, 1.08, deep, Math.min(s * (half - 0.06), s * (half - 0.004)), Math.max(s * (half - 0.06), s * (half - 0.004)));
        endStripes(m, e, body + DECAL, half - 0.09, deep - 0.03, 0.38, 0.36);
      });
  });
  // the loads heaped over the top chord: a mound of coal, iron ore, grain, stone or sand falling to the chord on
  // every side, each a hidden load part on the floor (docs/models/loads.md)
  bulkLoads(m, [0, BOXN_FLOOR, 0], (mat) => m.scope("heap", () => {
    const nx = 8, nz = 6, hx = body - 0.04, hz = half - 0.04, y0 = top - 0.1, rise = 0.32;
    const H = (i: number, j: number): Vec3 => {
      const u = -1 + (2 * i) / nx, w = -1 + (2 * j) / nz;
      const f = Math.min(1, 1.25 * (1 - Math.abs(u) ** 4)) * (1 - w * w);
      return [u * hx, y0 + rise * Math.max(0, f), w * hz];
    };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) m.quad(mat, H(i, j), H(i, j + 1), H(i + 1, j + 1), H(i + 1, j));
  }));
}

// ---------------------------------------------------------------------------
// BCNA

export const BCNA = { length: 15.429, body: 7.25, half: 1.54, eave: 3.27, rise: 1.0, centre: 5.075, number: "46304" };
/** The doors: centre |x|, width, foot and head; the stanchions between them. */
export const BCNA_DOOR = { x: 3.9, w: 1.7, foot: 1.2, top: 3.14 };
const POSTS = [-1.9, -0.95, 0, 0.95, 1.9];
/** The ledge the stanchions stand on, over the sill. */
const LEDGE = 1.17;

/** The roof: a half ellipse from side to side, `out` outside the sheet. */
function roofArc(out: number, n = 16): Pt[] {
  return Array.from({ length: n + 1 }, (_, i): Pt => {
    const t = (Math.PI * i) / n;
    return [(BCNA.half + out) * Math.cos(t), BCNA.eave + (BCNA.rise + out) * Math.sin(t)];
  });
}

/** Strips of the roof between |offsets| a and b from x0 to x1, as closed plates. */
function roofBand(m: MeshBuilder, mat: string, a: number, b: number, x0: number, x1: number): void {
  const p = roofArc(a), q = roofArc(b);
  for (let i = 0; i + 1 < p.length; i++) m.slab(mat, [[x0, p[i]![1], p[i]![0]], [x0, p[i + 1]![1], p[i + 1]![0]], [x0, q[i + 1]![1], q[i + 1]![0]], [x0, q[i]![1], q[i]![0]]], [x1 - x0, 0, 0]);
}

/** A sliding door on side s at end e: the framed leaf with its pressings, locks on the inner edge, runners, and the track under its hood. */
function slidingDoor(m: MeshBuilder, s: number, e: number): void {
  const D = BCNA_DOOR, { half, eave, body } = BCNA;
  const xc = e * D.x, zf = half + 0.04;
  const B = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => sideBlock(m, mat, s, xc + e * x0, xc + e * x1, y0, y1, half + z0, half + z1);
  const w = D.w / 2;
  m.scope("gap", () => B("wgGap", -w - 0.03, w + 0.03, D.foot - 0.02, D.top + 0.02, -0.02, 0.006));
  m.scope("leaf", () => {
    B("wgBody", -w, w, D.foot, D.top, -0.004, 0.04);
    for (const x of [-w - 0.004, w - 0.046]) B("wgRib", x, x + 0.05, D.foot - 0.004, D.top + 0.004, 0.03, 0.062);
  });
  m.scope("pressing", () => {
    const [x0, x1, y0, y1] = [xc - w + 0.16, xc + w - 0.16, D.foot + 0.13, D.top - 0.12];
    ridge(m, "wgRib", "wgPanel", s, zf, rounded(x0, x1, y0, y1, 0.17), 0.12, 0.045, true);
    // the upper field narrowing to the waist, the lower one widening from it, and the waist's two folds
    const X = (u: number): number => xc + u;
    const hx = w - 0.32, wx = 0.27, up = y1 - 0.14, mid = y1 - 0.72, low = y0 + 0.62, dn = y0 + 0.16;
    ridge(m, "wgRib", "wgPanel", s, zf, [[X(-hx), up], [X(-wx), mid], [X(wx), mid], [X(hx), up]], 0.09, 0.036, false);
    ridge(m, "wgRib", "wgPanel", s, zf, [[X(-hx), dn], [X(-wx), low], [X(wx), low], [X(hx), dn]], 0.09, 0.036, false);
    for (const u of [-0.2, 0.2]) ridge(m, "wgRib", "wgPanel", s, zf, [[X(u), low + 0.1], [X(u), mid - 0.1]], 0.07, 0.025, false);
  });
  m.scope("locks", () => {
    // on the edge toward the middle of the wagon: the bolt's long bar, the two hasps, the pull handle
    const z = s * (half + 0.075);
    m.rod("wgRib", [xc - e * (w + 0.05), 1.42, z], [xc - e * (w + 0.05), 2.98, z], 0.02, 6);
    for (const [y, h] of [[2.56, 0.13], [1.62, 0.09]] as const) {
      B("wgRib", -w - 0.17, -w + 0.16, y - 0.045, y + 0.045, 0.03, 0.082);
      B("wgGap", -w - 0.1, -w - 0.01, y - h, y + h, 0.02, 0.095);
      B("steel", -w + 0.02, -w + 0.12, y - 0.018, y + 0.018, 0.08, 0.098);
    }
    rods(m, "wgRib", [[xc - e * (w - 0.1), 2.18, s * (zf + 0.01)], [xc - e * (w - 0.1), 2.18, s * (zf + 0.045)], [xc - e * (w - 0.1), 1.8, s * (zf + 0.045)], [xc - e * (w - 0.1), 1.8, s * (zf + 0.01)]], 0.013, 5);
    B("wgGap", w - 0.02, w + 0.1, 1.72, 1.8, 0.02, 0.08);
  });
  m.scope("runners", () => {
    for (const x of [-w + 0.2, 0, w - 0.2]) m.slab("wgPanel", [[xc + x - 0.09, 1.25, s * (half + 0.045)], [xc + x + 0.09, 1.25, s * (half + 0.045)], [xc + x + 0.09, 1.09, s * (half + 0.095)], [xc + x - 0.09, 1.09, s * (half + 0.095)]], [0, 0, -s * 0.05]);
  });
  m.scope("track", () => {
    const x0 = e * (D.x - w - 0.1), x1 = e * (body + 0.02);
    sideBlock(m, "wgRib", s, x0, x1, D.top + 0.02, D.top + 0.09, half - 0.01, half + 0.075);
    // the hood sloping out over the rollers, and its brackets
    m.slab("wgPanel", [[x0, eave + 0.09, s * (half - 0.005)], [x1, eave + 0.09, s * (half - 0.005)], [x1, eave + 0.035, s * (half + 0.1)], [x0, eave + 0.035, s * (half + 0.1)]], [0, -0.022, 0]);
    const n = 9;
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * (i * 0.96 + n * 0.02)) / n; block(m, "wgRib", x - 0.018, x + 0.018, D.top + 0.08, eave + 0.035, ...side(s, half - 0.01, half + 0.08)); }
  });
}

function bcna(m: MeshBuilder): void {
  const { body, half, eave } = BCNA;
  m.scope("body", () => {
    const arc = roofArc(0);
    m.scope("shell", () => {
      const y0 = SIDE_Y0;
      for (const s of [-1, 1]) m.facets("wgBody", [[-body, y0, s * half], [body, y0, s * half], [body, eave, s * half], [-body, y0, s * half], [body, eave, s * half], [-body, eave, s * half]], [0, 0, s]);
      m.facets("wgFrame", [[-body, y0, -half], [body, y0, -half], [body, y0, half], [-body, y0, -half], [body, y0, half], [-body, y0, half]], [0, -1, 0]);
      for (const e of [-1, 1]) {
        const ring: Pt[] = [[-half, y0], [half, y0], ...arc];
        const pts: Vec3[] = [];
        for (let i = 1; i + 1 < ring.length; i++) pts.push([e * body, ring[0]![1], ring[0]![0]], [e * body, ring[i]![1], ring[i]![0]], [e * body, ring[i + 1]![1], ring[i + 1]![0]]);
        m.facets("wgBody", pts, [e, 0, 0]);
      }
    });
    // the roof's sheets run past the end walls; the welds across them
    m.scope("roof", () => {
      for (let i = 0; i + 1 < arc.length; i++) {
        const [a, b] = [arc[i]!, arc[i + 1]!];
        m.facets("wgRoof", [[-body, a[1], a[0]], [body, a[1], a[0]], [body, b[1], b[0]], [-body, a[1], a[0]], [body, b[1], b[0]], [-body, b[1], b[0]]], [0, a[0] - b[0] === 0 ? 0 : 1, a[0] + b[0]]);
      }
    });
    m.scope("roof welds", () => { for (const x of [-4.83, -2.42, 0, 2.42, 4.83]) roofBand(m, "wgPanel", -0.004, 0.012, x - 0.018, x + 0.018); });
    for (const e of [-1, 1]) m.scope(`${endName(e)} roof rim`, () => roofBand(m, "wgRoof", -0.045, 0.012, e * (body - 0.03), e * (body + 0.11)));
    for (const s of [-1, 1]) {
      m.scope(sideName(s), () => {
        m.scope("sill", () => {
          // the bead under the roof's foot, the ledge, the sill leaning in below it to its flange
          sideBlock(m, "wgRib", s, -body - 0.02, body + 0.02, eave - 0.03, eave + 0.005, half - 0.01, half + 0.022);
          sideBlock(m, "wgPanel", s, -body - 0.02, body + 0.02, LEDGE - 0.04, LEDGE, half - 0.014, half + 0.06);
          m.slab("wgRib", [[-body - 0.02, LEDGE - 0.04, s * (half + 0.045)], [body + 0.02, LEDGE - 0.04, s * (half + 0.045)], [body + 0.02, 0.96, s * (half + 0.012)], [-body - 0.02, 0.96, s * (half + 0.012)]], [0, 0, -s * 0.08]);
          sideBlock(m, "wgBody", s, -body - 0.02, body + 0.02, 0.925, 0.965, half - 0.08, half + 0.05);
        });
        m.scope("stanchions", () => {
          for (const x of POSTS) {
            hatPost(m, "wgRib", s, x, 0.085, LEDGE - 0.002, eave - 0.028, half - 0.01, half + 0.07);
            m.slab("wgRib", [[x - 0.055, LEDGE + 0.004, s * (half + 0.068)], [x + 0.055, LEDGE + 0.004, s * (half + 0.068)], [x + 0.055, LEDGE - 0.12, s * (half + 0.03)], [x - 0.055, LEDGE - 0.12, s * (half + 0.03)]], [0, 0, -s * 0.03]);
          }
          for (const e of [-1, 1]) {
            sideBlock(m, "wgRib", s, e * (body - 0.42), e * (body - 0.46), LEDGE - 0.002, BCNA_DOOR.top + 0.02, half - 0.01, half + 0.05);
            sideBlock(m, "wgRib", s, e * (body - 0.03), e * (body + 0.03), 0.93, eave - 0.028, half - 0.01, half + 0.024);
            // the sheets' welds behind the open door
            for (const x of [5.45, 6.15]) sideBlock(m, "wgRib", s, e * x - 0.012, e * x + 0.012, LEDGE, BCNA_DOOR.top + 0.02, half - 0.01, half + 0.008);
            sideBlock(m, "wgRib", s, e * 2.4 - 0.012, e * 2.4 + 0.012, LEDGE, eave - 0.03, half - 0.01, half + 0.008);
          }
        });
        for (const e of [-1, 1]) m.scope(`${endName(e)} door`, () => slidingDoor(m, s, e));
        m.scope("warning stripes", () => {
          for (const r of [-body + 0.03, body - 0.42]) warningPanel(m, 0.39, 0.46, 6, (u, v): Vec3 => [s * (r + u), 2.66 + v, s * (half + DECAL)], [0, 0, s]);
        });
        m.scope("lettering", () => sideLettering(m, s));
      });
    }
    for (const e of [-1, 1])
      m.scope(`${endName(e)} end`, () => {
        // the beam under the arch, the rail at the waist, the corner angles, posts and the arch's stiffeners
        endBlock(m, "wgRib", e, body - 0.01, body + 0.13, eave - 0.1, eave + 0.01, -half - 0.02, half + 0.02);
        endBlock(m, "wgRib", e, body - 0.01, body + 0.11, 2.02, 2.13, -half - 0.02, half + 0.02);
        for (const z of [-0.8, 0, 0.8]) {
          endBlock(m, "wgRib", e, body - 0.01, body + 0.07, 1.06, 2.02, z - 0.05, z + 0.05);
          endBlock(m, "wgRib", e, body - 0.01, body + 0.07, 2.13, eave - 0.1, z - 0.05, z + 0.05);
        }
        for (const z of [-0.6, 0.6]) endBlock(m, "wgRib", e, body - 0.01, body + 0.04, eave + 0.01, eave + 0.84, z - 0.03, z + 0.03);
        endStripes(m, e, body + DECAL, half - 0.08, eave - 0.16, 0.56, 0.48);
      });
  });
}

/** The stencils and plates of side s: WCR 46304's, the right side's figures in English, the left side's in Hindi as on its neighbours. */
function sideLettering(m: MeshBuilder, s: number): void {
  const z = BCNA.half + DECAL;
  const X = (r: number): number => s * r;
  const bay1 = X(-1.425), bay2 = X(-0.475);
  hindi(m, s, z, PAMARE, bay1, 2.7, 0.22);
  stencil(m, s, z, "WCR", bay1, 2.38, 0.24, 0.14);
  stencil(m, s, z, "BCNA", bay2, 2.74, 0.21, 0.12);
  stencil(m, s, z, BCNA.number, bay2, 2.4, 0.24, 0.105);
  if (s > 0) {
    for (const [y, a, b] of [[1.66, "C.C.", "58.0 t"], [1.44, "TARE", "27.0 t"]] as const) {
      stencil(m, s, z, a, bay1, y, 0.14);
      stencil(m, s, z, b, bay2, y, 0.14);
    }
  } else {
    for (const [y, word, t] of [[1.68, VAHAN, "58.0"], [1.42, TEAR, "27.0"]] as const) {
      hindi(m, s, z, word, bay1, y, 0.14);
      stencil(m, s, z, t, bay2 - s * 0.16, y, 0.13, 0.065);
      hindi(m, s, z, TAN, bay2 + s * (0.08 + hindiWidth(TAN, 0.14) / 2), y, 0.13);
    }
  }
  // "return" with the date, on the panel before the first door
  hindi(m, s, z, VAPASI, X(-6.48), 2.84, 0.14);
  stencil(m, s, z, "R", X(-6.48), 2.6, 0.15);
  stencil(m, s, z, "01-19", X(-6.48), 2.36, 0.15);
  // the railway's name in its ring beside the far stripes
  m.scope("ring", () => {
    const n = 16, xc = X(6.5), yc = 2.68;
    const P = (r: number, i: number): Vec3 => [xc + r * Math.cos((2 * Math.PI * i) / n), yc + r * Math.sin((2 * Math.PI * i) / n), s * z];
    for (let i = 0; i < n; i++) m.facets("wgInk", [P(0.2, i), P(0.2, i + 1), P(0.17, i + 1), P(0.2, i), P(0.17, i + 1), P(0.17, i)], [0, 0, s]);
    hindi(m, s, z, ["ra", "ii"], xc, 2.62, 0.13);
  });
  noticePlate(m, s, z, X(-7.0), 1.62, 0.3, 0.24, 3);
  noticePlate(m, s, z, X(-6.4), 1.62, 0.26, 0.22, 2);
  noticePlate(m, s, z, X(-2.72), 1.5, 0.34, 0.36, 4);
  noticePlate(m, s, z, X(0.475), 2.62, 0.4, 0.5, 5);
  noticePlate(m, s, z, X(1.425), 1.5, 0.36, 0.42, 4);
  noticePlate(m, s, z, X(5.8), 1.8, 0.5, 0.5, 4, 16);
  for (const x of [-BCNA_DOOR.x, BCNA_DOOR.x]) noticePlate(m, s, BCNA.half + 0.04 + DECAL, X(x), 1.63, 0.28, 0.36, 4);
}

// ---------------------------------------------------------------------------

export function irBoxnWagon(v?: ParamValues): MeshBuilder {
  const unit = resolveParams(PARAMS, v).unit as "open" | "covered";
  const m = new MeshBuilder(PALETTE);
  const s = unit === "open" ? BOXN : BCNA;
  underframe(m, s.body, s.half, s.centre);
  if (unit === "open") boxn(m); else bcna(m);
  trucksAndCouplers(m, s.length, s.body, s.centre, COUPLER_Y);
  return m;
}

export function irBoxnWagonLod(v?: ParamValues): MeshBuilder {
  const unit = resolveParams(PARAMS, v).unit as "open" | "covered";
  const s = unit === "open" ? BOXN : BCNA;
  const y0 = 0.78;
  const top = unit === "open" ? BOXN.top : BCNA.eave + BCNA.rise;
  const paint: LodBand[] = unit === "open" ? [[y0, SIDE_Y0, "wgFrame"], [SIDE_Y0, top, "wgBody"]] : [[y0, SIDE_Y0, "wgFrame"], [SIDE_Y0, BCNA.eave, "wgBody"], [BCNA.eave, top, "wgRoof"]];
  const hw: Pt[] = unit === "open"
    ? [[y0, s.half], [top - 0.1, s.half + 0.06], [top, s.half - 0.1]]
    : [[y0, s.half + 0.03], [BCNA.eave, s.half + 0.03], [BCNA.eave + 0.5, s.half * 0.87], [BCNA.eave + 0.87, s.half * 0.5], [top, 0.25]];
  const body: UnitBody = { y0, hw, side: paint, roof: unit === "open" ? "wgFrame" : "wgRoof", front: { tip: [[y0, s.body + 0.08]] }, rear: { tip: [[y0, -s.body - 0.08]] } };
  const parts: LodPart[] = bogieParts([[s.centre, AXLE_HALF + WHEEL_R + 0.2], [-s.centre, AXLE_HALF + WHEEL_R + 0.2]], y0);
  // the open wagon's loads, a mound over its top each (docs/models/loads.md)
  if (unit === "open") for (const look of BULK_LOOKS) parts.push(loadLodPart(look.commodities, BOXN_FLOOR, { draw: (m) => m.scope("heap", () => lodRoofBox(m, look.mat, -s.body + 0.04, s.body - 0.04, s.half - 0.1, 0.6, top, top + 0.32)) }));
  return fitUnit({ palette: PALETTE, bodies: [body], parts }, 100);
}
