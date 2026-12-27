// The Taiwan Railway's R20 (EMD G12, 1960), drawn from photographs of R38 and R31 whose cameras were solved together
// (assets/tra-r20/): a narrow hood as high as the cab on both sides of it, each end a flat front under a bowed visor
// with the number boards, the twin headlights and the horned marker lamps; the cab's roof folded down to low eaves; the
// white band drawn into a V on the cab end and dropping to the deck along the long hood, round the radiator end.
// The frame, trucks and fittings are shared with the R100 (traEmd.ts). See docs/models/tra-emd.md.

import { MeshBuilder, ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { block, exhaust, extrude, side } from "./dieselParts.ts";
import { polygon } from "./geEs44Parts.ts";
import { lodBands, type LodShell } from "./lodKit.ts";
import { locoLod, sideWindows, type LocoBox } from "./lodLocos.ts";
import { decalZ } from "./usHoodKit.ts";
import { rounded, wallPoly } from "./usSd40Parts.ts";
import { louvres, type UV } from "./usGp9Parts.ts";
import {
  SIDES, TRA_PALETTE, a1aTruck, cabMarks, cantedMarker, doorSeams, facePoly, frame, handbrake, headlights, hoodFace, hoodShell, label, latches,
  numberBoard, overEdge, rail, ribbon, span, trumpet, wallFacets, wireScreen, type FrameSpec, type HoodSpec, type TruckSpec,
} from "./traEmd.ts";

// ---------------------------------------------------------------------------
// Measures (R38's photographs, scaled to the published 14.226 m over the couplers)

export const R20 = { length: 14.226, end: 6.55, deck: 1.64, hood: 0.9, top: 3.665, cabHalf: 1.35, cab0: 3.04, cab1: 4.835, eave: 3.13, fold: 0.6 };
/** The short hood is narrower than the long one. */
const NOSE_HALF = 0.8;
const VISOR = 2.95, BOW = 0.17, CAB_TOP = 3.675;

const FRAME: FrameSpec = {
  end: R20.end, coupler: R20.length / 2, couplerY: 0.94, plateHalf: 1.24, plateTop: 1.62, plateFoot: [1.05, 0.2, 0.58],
  deck: R20.deck, sillHalf: 1.31, sill: [[6.15, 1.13]], lip: 1.44, stepX: [6.2, 6.49], steps: [0.5, 0.86, 1.23],
  stripe: [1.42, 0.53, 1.39], rearStripe: [1.42, 0.53, 1.39], plough: [0.62, 0.2], ploughMat: "ploughGrey", rodY: 1.21,
};
const TRUCK: TruckSpec = { centre: 4.02, inner: -1.5, outer: 1.55, wheelR: 0.508, idlerR: 0.42, boxIn: [-2.13, -1.83], boxOut: [1.87, 2.08], boxY: [0.4, 1.0] };

const Y0 = 2.25, Y1 = 2.4;
const NOSE: Band[] = [[0, Y0, "orange"], [Y0, Y1, "whitePaint"], [Y1, 9, "orange"]];
const PLAIN: Band[] = [[0, 9, "orange"]];
const TAIL: Band[] = [[0, 1.756, "whitePaint"], [1.756, 9, "orange"]];
const EDGE = [[0.028, 0.028, 3.535], [0.105, 0.105, 3.612], [0.21, 0.21, 3.64]] as const;

const hoodAt = (e: number): HoodSpec => ({
  e, xa: e > 0 ? R20.cab1 : -R20.cab0, xe: 6.47, half: e > 0 ? NOSE_HALF : R20.hood, corner: e > 0 ? 0.05 : 0.09,
  levels: [{ y0: R20.deck, y1: VISOR, bow: 0.06 }, { y0: VISOR, y1: 3.43, bow: BOW }],
  edge: EDGE, crown: R20.top, sideBands: e > 0 ? NOSE : PLAIN, cornerBands: e > 0 ? NOSE : TAIL, endBands: e > 0 ? PLAIN : TAIL, roof: "roofGrey", closed: true, roofFromSide: 3.37, roofFromEnd: 3.53,
});

export function buildR20(): MeshBuilder {
  const m = new MeshBuilder(TRA_PALETTE);
  m.scope("frame", () => frame(m, FRAME));
  m.scope("short hood", () => shortHood(m));
  m.scope("long hood", () => longHood(m));
  m.scope("cab", () => cab(m));
  m.scope("handrails", () => handrails(m));
  m.scope("trucks", () => {
    m.scope("front truck", () => m.bogie(() => a1aTruck(m, 1, TRUCK)));
    m.scope("rear truck", () => m.bogie(() => a1aTruck(m, -1, TRUCK)));
  });
  m.scope("underframe", () => underframe(m));
  return m;
}

/** What both ends carry: the visor's lamps and number boards, the label, three grab irons. */
function endFittings(m: MeshBuilder, e: number): void {
  const visor = hoodFace(hoodAt(e), BOW), face = hoodFace(hoodAt(e), 0.06);
  m.scope("headlights", () => headlights(m, e, 6.76, [3.26, 3.06], 0.085, 0.135));
  m.scope("number boards", () => { for (const s of SIDES) numberBoard(m, visor, s * 0.4, 3.155, 0.45, 0.235, "R 38", 0.135); });
  m.scope("marker lamps", () => {
    for (const s of SIDES) cantedMarker(m, e, Math.abs(visor.at(0.6)), s, 0.66, 3.405);
  });
  m.scope("label", () => label(m, face, 0, 2.71, 0.11, 0.2));
  m.scope("grab irons", () => {
    for (const [y, drop] of [[2.67, 0.07], [2.27, 0.08], [1.86, 0.08]] as const) {
      const x = Math.abs(face.at(0.24));
      rail(m, "railWhite", [[e * x, y, -0.24], [e * (x + 0.07), y - drop * 0.4, -0.24], [e * (x + 0.09), y - drop, -0.21], [e * (x + 0.09), y - drop, 0.21], [e * (x + 0.07), y - drop * 0.4, 0.24], [e * x, y, 0.24]], 0.014);
    }
  });
}

function shortHood(m: MeshBuilder): void {
  const h = hoodAt(1), face = hoodFace(h, 0.06);
  m.scope("shell", () => hoodShell(m, h));
  m.scope("V band", () => {
    // from the band on both sides down to a point on the centre line at the deck
    const top: UV[] = [[NOSE_HALF - 0.05, 2.4], [0.623, 2.39], [0.53, 2.365], [0.421, 2.324], [0.31, 2.258], [0.219, 2.182], [0.15, 2.098], [0.092, 2.0], [0.055, 1.915], [0.027, 1.828], [0, 1.646]];
    const low: UV[] = [[NOSE_HALF - 0.05, 2.25], [0.623, 2.245], [0.52, 2.216], [0.421, 2.172], [0.34, 2.118], [0.269, 2.061], [0.2, 1.988], [0.143, 1.909], [0.095, 1.835], [0.057, 1.767], [0, 1.646]];
    for (const s of SIDES) facePoly(m, "whitePaint", face, [...top, ...[...low].reverse().slice(1)].map(([z, y]): UV => [s * z, y]), 0.004);
  });
  endFittings(m, 1);
  m.scope("doors", () => {
    for (const s of SIDES) {
      doorSeams(m, s, h.half, [5.13, 5.71], 1.72, 2.9);
      wallPoly(m, "orangeSeam", s, h.half + 0.004, [[5.13, 2.9], [5.71, 2.9], [5.71, 2.912], [5.13, 2.912]]);
      latches(m, s, h.half, [[5.79, 2.77], [5.79, 1.86]]);
    }
  });
  m.scope("roof vents", () => {
    for (const x of [5.35, 5.95]) block(m, "roofGrey", x - 0.12, x + 0.12, R20.top - 0.03, R20.top + 0.045, -0.12, 0.12);
    block(m, "roofSeam", 5.0, 5.012, R20.top - 0.002, R20.top + 0.006, -0.62, 0.62);
  });
}

const Z = R20.hood;
/** Doors along the long hood, both sides alike: the engine room's joints from the cab to the radiators. */
const DOORS = [0.53, 0.01, -0.45, -0.9, -1.37, -1.86, -2.25, -2.81, -3.29] as const;

function longHood(m: MeshBuilder): void {
  const h = hoodAt(-1);
  m.scope("shell", () => hoodShell(m, h));
  m.scope("band", () => {
    const top: UV[] = [[R20.cab0, Y1], [-2.1, Y1], [-2.33, 2.39], [-2.51, 2.352], [-2.65, 2.297], [-2.77, 2.229], [-3.035, 2.013], [-3.26, 1.808], [-3.34, 1.77], [-3.43, 1.756], [-6.38, 1.756]];
    const low: UV[] = [[R20.cab0, Y0], [-2.1, Y0], [-2.27, 2.24], [-2.43, 2.197], [-2.55, 2.147], [-2.67, 2.09], [-2.93, 1.87], [-3.16, 1.68], [-3.26, 1.65], [-3.37, R20.deck], [-6.38, R20.deck]];
    for (const s of SIDES) wallFacets(m, "whitePaint", s, Z + 0.004, ribbon(top, low));
  });
  const slats: Band[] = [[0, Y0, "orange"], [Y0, Y1, "whitePaint"], [Y1, 9, "orange"]];
  m.scope("louvres", () => {
    for (const [a, b] of [[2.33, 2.7], [1.87, 2.24], [1.35, 1.72]] as const) {
      louvres(m, slats, -1, Z + 0.004, a, b, 1.82, 2.43, 0.05);
      louvres(m, slats, -1, Z + 0.004, a, b, 2.46, 3.03, 0.05);
    }
    louvres(m, slats, -1, Z + 0.004, 0.08, 0.44, 2.16, 2.72, 0.05);
    // the right side breathes through one tall pair by the cab
    for (const [a, b] of [[2.45, 2.98], [1.75, 2.28]] as const) {
      louvres(m, slats, 1, Z + 0.004, a, b, 1.87, 2.38, 0.05);
      louvres(m, slats, 1, Z + 0.004, a, b, 2.43, 2.94, 0.05);
    }
  });
  handbrake(m, -1, Z, 0.98, 1.24, 1.66, 2.69);
  m.scope("doors", () => {
    for (const s of SIDES) {
      const far = s < 0 ? [-3.78] : [];
      doorSeams(m, s, Z + 0.004, [...(s < 0 ? [2.79, 2.285, 1.795, 1.3] : [3.0, 2.365, 1.69, 1.2]), ...DOORS, ...far], 1.68, 3.22);
      wallPoly(m, "orangeSeam", s, Z + 0.004, [[-3.78, 3.215], [2.9, 3.215], [2.9, 3.227], [-3.78, 3.227]]);
      const xs = [2.4, 1.9, 0.28, -0.23, -1.12, -2.05, -2.53, -3.47, ...(s < 0 ? [-4.15] : [])];
      latches(m, s, Z + 0.004, xs.map((x): readonly [number, number] => [x, x > 1 ? 3.13 : 3.08]));
      latches(m, s, Z + 0.004, xs.map((x): readonly [number, number] => [x, 1.74]));
    }
    // the switch cabinet's door behind the radiators, on the left
    doorSeams(m, -1, Z + 0.004, [-6.02], 1.8, 3.0);
    latches(m, -1, Z + 0.004, [[-6.1, 2.82], [-6.1, 1.87]]);
  });
  m.scope("radiator screens", () => {
    wireScreen(m, "orange", -1, Z + 0.004, -5.85, -4.34, 2.31, 2.9, 22, 9, [-5.095]);
    wireScreen(m, "orange", 1, Z + 0.004, -5.25, -3.6, 1.8, 2.88, 22, 15, [-4.425]);
    block(m, "orange", -5.28, -3.57, 2.36, 2.4, ...side(1, Z, Z + 0.035));
  });
  m.scope("sign", () => {
    decalZ(m, "whitePaint", -(Z + 0.008), -1, -5.86, -5.27, 3.06, 3.2);
    decalZ(m, "whitePaint", Z + 0.008, 1, -5.75, -5.45, 3.02, 3.16);
    for (const s of SIDES) for (let i = 0; i < 6; i++) if (s < 0 || i < 3) decalZ(m, "labelRed", s * (Z + 0.012), s, (s < 0 ? -5.8 : -5.71) + i * 0.083, (s < 0 ? -5.745 : -5.66) + i * 0.083, 3.1, 3.155);
  });
  m.scope("pipe", () => {
    for (const s of SIDES) {
      rail(m, "orange", [[1.75, 3.29, s * (Z + 0.05)], [-6.2, 3.29, s * (Z + 0.05)], [-6.3, 3.25, s * (Z + 0.05)], [-6.3, 3.02, s * (Z + 0.02)]], 0.021);
      for (const x of [1.4, 0.3, -0.9, -2.2, -3.5, -4.7, -5.9]) block(m, "orange", x - 0.02, x + 0.02, 3.26, 3.36, ...side(s, Z - 0.01, Z + 0.075));
    }
  });
  endFittings(m, -1);
  m.scope("roof", () => {
    const top = R20.top;
    for (const x of [1.72, 0.27, -1.37, -2.95, -4.63]) for (const s of SIDES) overEdge(m, "roofSeam", h, s, x - 0.008, x + 0.008, 3.4, 0.005, true);
    // the radiators' screens let into the roof over them
    for (const [a, b] of [[-6.0, -5.02], [-4.92, -3.94]] as const) {
      block(m, "roofSeam", a, b, top - 0.03, top + 0.012, -0.6, 0.6);
      for (let i = 0; i < 9; i++) block(m, "roofGrey", a + 0.03, b - 0.03, top + 0.012, top + 0.03, -0.55 + i * 0.13, -0.5 + i * 0.13);
    }
    for (const x of [-0.75, -1.72]) {
      // lifting hooks either side, white
      for (const s of SIDES) rail(m, "steel", [[x - 0.09, 3.6, s * 0.82], [x - 0.09, 3.56, s * 0.9], [x - 0.07, 3.41, s * 0.925], [x + 0.07, 3.41, s * 0.925], [x + 0.09, 3.56, s * 0.9], [x + 0.09, 3.6, s * 0.82]], 0.014);
      rail(m, "black", [[x + 0.35, top - 0.01, -0.35], [x + 0.35, top + 0.07, -0.35], [x + 0.35, top + 0.07, 0.35], [x + 0.35, top - 0.01, 0.35]], 0.012);
    }
    for (const x of [-0.35, -2.2]) exhaust(m, x, 0, top - 0.02, top + 0.035, 0.42, 0.24);
    for (const s of SIDES) for (const x of [1.95, -6.22]) decalZ(m, "labelYellow", s * (Z + 0.004), s, x - 0.045, x + 0.045, 3.23, 3.42);
  });
  m.scope("horns", () => {
    trumpet(m, "orange", 2.92, 2.23, 3.4, -(Z + 0.13), 0.1, -(Z - 0.02));
    trumpet(m, "orange", 4.92, 5.53, 3.4, -(NOSE_HALF + 0.14), 0.1, -(NOSE_HALF - 0.02));
  });
}

function cab(m: MeshBuilder): void {
  const { cab0, cab1, cabHalf: w, deck, eave, fold } = R20;
  m.scope("shell", () => {
    const wall: UV[] = [[w, deck], [w, eave], [fold, CAB_TOP], [-fold, CAB_TOP], [-w, eave], [-w, deck]];
    for (const [x, e] of [[cab1, 1], [cab0, -1]] as const) {
      // the ends in three bands
      const at = (pts: readonly UV[]): Vec3[] => pts.map(([z, y]): Vec3 => [x, y, z]);
      polygon(m, "orange", at([[w, deck], [w, Y0], [-w, Y0], [-w, deck]]), [e, 0, 0]);
      polygon(m, "whitePaint", at([[w, Y0], [w, Y1], [-w, Y1], [-w, Y0]]), [e, 0, 0]);
      polygon(m, "orange", at([[w, Y1], ...wall.slice(1, 5), [-w, Y1]]), [e, 0, 0]);
    }
    for (const s of SIDES) for (const [y0, y1, mat] of [[deck, Y0, "orange"], [Y0, Y1, "whitePaint"], [Y1, eave, "orange"]] as const) decalZ(m, mat, s * w, s, cab0, cab1, y0, y1);
    // the floor's edge beyond the sill
    for (const s of SIDES) m.facets("orange", [[cab0, deck, s * 1.25], [cab1, deck, s * 1.25], [cab1, deck, s * w], [cab0, deck, s * 1.25], [cab1, deck, s * w], [cab0, deck, s * w]], [0, -1, 0]);
  });
  m.scope("roof", () => {
    // one sheet folded down to the eaves, standing a little over the walls, its lower edge rolled
    const out = 0.025, x0 = cab0 - out, x1 = cab1 + out;
    for (const s of SIDES) {
      const q: UV[] = [[fold, CAB_TOP + 0.012], [w + 0.03, eave + 0.012], [w + 0.03, eave - 0.03], [w - 0.01, eave - 0.03], [w - 0.01, eave - 0.004], [fold - 0.01, CAB_TOP - 0.012]];
      m.slab("roofGrey", q.map(([z, y]): Vec3 => [x1, y, s * z]), [x0 - x1, 0, 0]);
    }
    block(m, "roofGrey", x0, x1, CAB_TOP - 0.012, CAB_TOP + 0.012, -fold, fold);
    // the cooler, set to the right of the middle
    block(m, "roofGrey", 3.2, 4.45, CAB_TOP, 3.86, -0.42, 0.68);
    for (const s of SIDES) for (let i = 0; i < 3; i++) decalZ(m, "roofSeam", s < 0 ? -0.424 : 0.684, s, 3.26, 3.9, 3.715 + i * 0.045, 3.737 + i * 0.045);
  });
  // tall round-cornered windows in the doors either side of both hoods
  for (const [scope, x, e] of [["windscreen", cab1, 1], ["rear windows", cab0, -1]] as const)
    m.scope(scope, () => {
      for (const s of SIDES) {
        const ring = (k: number, off: number): Vec3[] => rounded(0.93 + k, 1.28 - k, 2.47 + k, 3.13 - k, 0.09 - k * 0.6, 3).map(([z, y]): Vec3 => [x + e * off, y, s * z]);
        polygon(m, "rubber", ring(0, 0.004), [e, 0, 0]);
        polygon(m, "glass", ring(0.03, 0.008), [e, 0, 0]);
        m.rod("black", [x + e * 0.03, 3.17, s * 1.08], [x + e * 0.03, 2.8, s * 1.2], 0.01, 4);
        m.rod("black", [x + e * 0.03, 3.17, s * 1.11], [x + e * 0.03, 2.8, s * 1.23], 0.01, 4);
        // the door's joints and its handle on the band
        for (const [z0, z1, y0, y1] of [[0.895, 0.905, 1.72, 3.28], [1.305, 1.315, 1.72, 3.12], [0.905, 1.305, 1.72, 1.73]] as const)
          m.facets("orangeSeam", ([[z0, y0], [z1, y0], [z1, y1], [z0, y0], [z1, y1], [z0, y1]] as UV[]).map(([z, y]): Vec3 => [x + e * 0.004, y, s * z]), [e, 0, 0]);
        block(m, "whitePaint", ...span(e, Math.abs(x) * Math.sign(x * e), Math.abs(x) * Math.sign(x * e) + 0.035), 2.3, 2.38, ...side(s, 0.92, 1.02));
        block(m, "steel", ...span(e, Math.abs(x) * Math.sign(x * e) + 0.035, Math.abs(x) * Math.sign(x * e) + 0.06), 2.325, 2.355, ...side(s, 0.94, 1.12));
      }
    });
  m.scope("side windows", () => {
    for (const s of SIDES) {
      const z = (k: number): number => s * (w + 0.004 * k), x0 = 3.54, x1 = 4.34, y0 = 2.455, y1 = 3.095;
      decalZ(m, "orangeSeam", z(1), s, x0, x1, y0, y1);
      decalZ(m, "orange", z(2), s, x0 + 0.012, x1 - 0.012, y0 + 0.012, y1 - 0.012);
      for (const [a, b] of [[3.58, 3.9], [3.97, 4.3]] as const) {
        decalZ(m, "rubber", z(3), s, a, b, 2.485, 3.07);
        decalZ(m, "glass", z(4), s, a + 0.018, b - 0.018, 2.503, 3.052);
      }
      block(m, "orange", x0 - 0.02, x1 + 0.02, y0 - 0.035, y0 - 0.01, ...side(s, w - 0.01, w + 0.03));
      cabMarks(m, s, w + 0.004, 3.94, 2.03, 0.188, "R 38", 1.7, 0.135, 0.085, 0.03);
    }
  });
}

/** White rails: a loop round the steps at each corner, one from each end's face, one behind the cab. */
function handrails(m: MeshBuilder): void {
  const z = 1.375, W = "railWhite";
  for (const s of SIDES) {
    const p = (x: number, y: number, w = z): Vec3 => [x, y, s * w];
    rail(m, W, [p(4.85, 2.55, 1.3), p(4.86, 2.55), p(6.02, 2.55), p(6.12, 2.5), p(6.17, 1.13), p(6.17, 1.08, 1.3)], 0.019);
    rail(m, W, [p(3.03, 2.55, 1.3), p(3.0, 2.55), p(2.47, 2.55), p(2.42, 2.49), p(2.42, 1.58)], 0.019);
    rail(m, W, [p(-5.55, 1.46), p(-5.62, 2.48), p(-5.7, 2.56), p(-6.06, 2.56), p(-6.14, 2.48), p(-6.17, 1.13), p(-6.17, 1.08, 1.3)], 0.019);
    for (const x of [5.9, -5.88]) block(m, W, x - 0.03, x + 0.03, 1.43, 2.54, ...side(s, 1.32, 1.336));
    for (const [x, y] of [[2.42, 1.5], [-5.55, 1.46]] as const) block(m, W, x - 0.03, x + 0.03, y - 0.05, y + 0.12, ...side(s, 1.316, 1.39));
    for (const e of SIDES) rail(m, W, [[e * 6.42, 2.53, s * (e > 0 ? NOSE_HALF - 0.04 : 0.84)], [e * 6.45, 2.5, s * 1.18], [e * 6.46, 2.42, s * 1.26], [e * 6.58, 1.24, s * 1.33], [e * 6.58, 1.18, s * 1.18]], 0.019);
  }
}

function underframe(m: MeshBuilder): void {
  m.scope("fuel tank", () => {
    const half: UV[] = [[0, 0.44], [0.92, 0.44], [1.12, 0.52], [1.21, 0.68], [1.21, 1.08], [0, 1.08]];
    const ring: Array<[number, number]> = [...half.map((p): [number, number] => [p[0], p[1]]), [-1.21, 1.08], [-1.21, 0.68], [-1.12, 0.52], [-0.92, 0.44]];
    m.sweep("tank", "x", ring, -1.51, ring, 0.44);
    for (const s of SIDES) {
      block(m, "tank", 0.47, 1.36, 0.47, 1.1, ...side(s, 0.86, 1.2));
      for (const [x0, x1, y0, y1] of [[0.53, 1.3, 0.53, 0.54], [0.53, 1.3, 1.03, 1.04], [0.53, 0.54, 0.53, 1.04], [1.29, 1.3, 0.53, 1.04]] as const) decalZ(m, "steel", s * 1.204, s, x0, x1, y0, y1);
      extrude(m, "steel", "z", ngon(10, 0.055, 0, -0.1, 1.17), side(s, 1.0, 1.3));
      decalZ(m, "whitePaint", s * 1.214, s, -0.75, -0.66, 0.86, 0.94);
    }
  });
  m.scope("air reservoirs", () => {
    for (const s of SIDES) {
      const q = ngon(12, 0.17, Math.PI / 12, s * 0.62, 0.92);
      m.sweep("tank", "x", q, -1.52 - 0.6, q, -1.53);
    }
  });
  m.scope("train pipe", () => { for (const s of SIDES) rail(m, "underframe", [[-6.1, 1.1, s * 1.14], [6.1, 1.1, s * 1.14]], 0.02); });
}

// ---------------------------------------------------------------------------
// Far away

export function r20Lod(budget = 100): MeshBuilder {
  const { deck, hood, top, cabHalf, cab0, cab1 } = R20, crown = top - 0.08;
  const shell = (x0: number, x1: number, e: number): LodShell => {
    const half = (x1 - x0) / 2;
    return {
      y0: deck, xc: (x0 + x1) / 2, tip: [[deck, half], [crown, half - 0.04]],
      hw: e > 0 ? [[deck, NOSE_HALF], [crown, NOSE_HALF - 0.06]] : [[deck, hood], [crown, hood - 0.06]],
      side: lodBands(e > 0 ? NOSE : PLAIN, deck, crown), end: lodBands(e > 0 ? NOSE : TAIL, deck, crown), roof: "roofGrey", ends: [e],
      // the long hood's band, as far as it runs level
      sideWindows: e > 0 ? [] : sideWindows([{ u: [-2.75, cab0], y: [Y0, Y1] }]).map((v) => ({ ...v, mat: "whitePaint", optional: 95 })),
    };
  };
  const box: LodShell = {
    y0: deck, xc: (cab0 + cab1) / 2, tip: [[deck, (cab1 - cab0) / 2], [3.6, (cab1 - cab0) / 2]], hw: [[deck, cabHalf], [3.13, cabHalf], [3.6, 0.66]],
    side: lodBands([[0, Y0, "orange"], [Y0, Y1, "whitePaint"], [Y1, 3.13, "orange"], [3.13, 9, "roofGrey"]], deck, 3.6), end: [[deck, 3.6, "orange"]], roof: "roofGrey",
    sideWindows: sideWindows([{ u: [3.56, 4.32], y: [2.47, 3.08] }]).map((v) => ({ ...v, optional: 90 })),
  };
  const boxes: LocoBox[] = [
    { name: "frame", mat: "frameBlack", x: [-R20.end, R20.end], y: [1.13, deck], w: 1.31 },
    { name: "fuel tank", mat: "tank", x: [-1.51, 1.36], y: [0.45, 1.13], w: 1.2, top: false, optional: 60 },
    ...SIDES.map((e): LocoBox => ({ name: "end plate", mat: "hazardYellow", x: span(e, R20.end - 0.1, R20.end + 0.01), y: [0.4, 1.13], w: 1.24, top: false, optional: 40 })),
    { name: "cooler", mat: "roofGrey", x: [3.2, 4.45], y: [3.6, 3.86], w: 0.55, optional: 50 },
  ];
  return locoLod({
    palette: TRA_PALETTE, shells: [shell(-6.5, cab0, -1), shell(cab1, 6.55, 1), box], boxes,
    gear: SIDES.map((e) => ({ xc: e * TRUCK.centre, half: 2.05, top: 1.13 })),
  }, budget);
}
