// The Taiwan Railway's R100 (EMD G22U, 1970), drawn from photographs of R134, R122, R124 and R113 whose cameras were
// solved together (assets/tra-r100/): a low pointed nose in front of a full-height cab with four front windows, its foot
// carried down over the striped plate; the cab's roof reaching forward over a housing with the number boards and the
// twin headlights; one long hood under a softly rounded roof, whose flat end has its own housing, low marker lamps and a
// door between two upright rails; radiator screens low at the end, louvres and a handbrake that differ side to side.
// The frame, trucks and fittings are shared with the R20 (traEmd.ts). See docs/models/tra-emd.md.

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
  SIDES, TRA_PALETTE, a1aTruck, cabMarks, doorSeams, facePoly, flatFace, frame, handbrake, headlights, hoodFace, hoodShell, label,
  latches, marker, numberBoard, overEdge, rail, ribbon, span, trumpet, wallFacets, wireScreen, type Face, type FrameSpec, type HoodSpec, type TruckSpec,
} from "./traEmd.ts";

// ---------------------------------------------------------------------------
// Measures (four engines' photographs, scaled to the published 15.8 m over the couplers)

export const R100 = { length: 15.8, end: 7.225, deck: 1.775, hood: 0.96, top: 3.9, cabHalf: 1.424, cab0: 4.34, cab1: 6.234, eave: 3.4, fold: 0.76, cabTop: 3.92, noseTop: 2.87 };

const FRAME: FrameSpec = {
  end: R100.end, coupler: R100.length / 2, couplerY: 0.94, plateHalf: 1.355, plateTop: 1.755, plateFoot: [1.12, 0.2, 0.42],
  deck: R100.deck, sillHalf: 1.4, sill: [[6.2, 1.47], [6.46, 1.34], [6.64, 1.33]], lip: 1.6, stepX: [6.72, 7.16], steps: [0.5, 0.91, 1.32],
  stripe: [1.04, 0.46, 1.3], rearStripe: [1.14, 0.49, 1.54], plough: [0.62, 0.2], ploughMat: "ploughGrey", rodY: 1.36,
};
const TRUCK: TruckSpec = { centre: 4.45, inner: -1.65, outer: 1.62, wheelR: 0.508, idlerR: 0.42, boxIn: [-2.44, -2.04], boxOut: [1.87, 2.18], boxY: [0.38, 1.03] };

const Y0 = 2.465, Y1 = 2.62;
const BAND: Band[] = [[0, Y0, "orange"], [Y0, Y1, "whitePaint"], [Y1, 9, "orange"]];
const PLAIN: Band[] = [[0, 9, "orange"]];
const TAIL: Band[] = [[0, 1.95, "whitePaint"], [1.95, 9, "orange"]];

const NOSE: HoodSpec = {
  e: 1, xa: R100.cab1, xe: 7.215, half: 0.88, corner: 0.12, prow: true, levels: [{ y0: R100.deck, y1: 2.75, bow: 0.25 }],
  edge: [[0.016, 0.016, 2.81], [0.06, 0.06, 2.854], [0.12, 0.12, R100.noseTop]], crown: R100.noseTop + 0.004, fall: 0.05,
  sideBands: BAND, cornerBands: BAND, endBands: PLAIN, roof: "orange", roofFromSide: 9, roofFromEnd: 9,
};
const HOOD: HoodSpec = {
  e: -1, xa: -R100.cab0, xe: 7.2, half: R100.hood, corner: 0.11, levels: [{ y0: R100.deck, y1: 3.6, bow: 0 }],
  edge: [[0.02, 0.0, 3.68], [0.07, 0.004, 3.755], [0.15, 0.01, 3.815], [0.29, 0.03, 3.868]], crown: R100.top,
  sideBands: PLAIN, cornerBands: TAIL, endBands: TAIL, roof: "roofGrey", roofFromSide: 3.55, roofFromEnd: 3.862,
};

export function buildR100(): MeshBuilder {
  const m = new MeshBuilder(TRA_PALETTE);
  m.scope("frame", () => frame(m, FRAME));
  m.scope("nose", () => nose(m));
  m.scope("cab", () => cab(m));
  m.scope("long hood", () => longHood(m));
  m.scope("radiator end", () => tail(m));
  m.scope("handrails", () => handrails(m));
  m.scope("trucks", () => {
    m.scope("front truck", () => m.bogie(() => a1aTruck(m, 1, TRUCK)));
    m.scope("rear truck", () => m.bogie(() => a1aTruck(m, -1, TRUCK)));
  });
  m.scope("underframe", () => underframe(m));
  return m;
}

function nose(m: MeshBuilder): void {
  const face = hoodFace(NOSE, 0.25), z = NOSE.half;
  m.scope("shell", () => hoodShell(m, NOSE));
  m.scope("apron", () => {
    // the prow's foot drawn in and down to a point on the striped plate
    const y = R100.deck, x = R100.end + 0.006, tip: Vec3 = [x + 0.004, 1.51, 0];
    for (const s of SIDES) m.facets("orange", [[face.at(0.76), y, s * 0.76], [face.at(0), y, 0], tip], [0.3, -1, s * 0.4]);
  });
  m.scope("V band", () => {
    const top: UV[] = [[0.76, 2.62], [0.6, 2.62], [0.43, 2.595], [0.306, 2.53], [0.214, 2.448], [0.12, 2.325], [0.051, 2.175], [0.02, 2.0], [0, 1.82]];
    const low: UV[] = [[0.76, 2.465], [0.6, 2.485], [0.466, 2.48], [0.325, 2.378], [0.209, 2.265], [0.115, 2.142], [0.041, 1.975], [0.015, 1.89], [0, 1.82]];
    for (const s of SIDES) facePoly(m, "whitePaint", face, [...top, ...[...low].reverse().slice(1)].map(([a, y]): UV => [s * a, y]), 0.004);
  });
  m.scope("marker lamps", () => {
    for (const s of SIDES) marker(m, 1, face.at(0.6), s * 0.59, 2.555, 0.09, 0.085, "orange");
  });
  m.scope("doors", () => {
    for (const s of SIDES) {
      wallPoly(m, "orangeSeam", s, z + 0.004, [[6.3, 2.735], [7.02, 2.735], [7.02, 2.745], [6.3, 2.745]]);
      wallPoly(m, "orangeSeam", s, z + 0.004, [[6.3, 2.335], [7.02, 2.335], [7.02, 2.345], [6.3, 2.345]]);
      wallPoly(m, "orangeSeam", s, z + 0.004, [[6.34, 1.965], [6.98, 1.965], [6.98, 1.975], [6.34, 1.975]]);
      doorSeams(m, s, z, [6.3, 7.02], 1.8, 2.74);
      louvres(m, [[0, Y1, "whitePaint"], [Y1, 9, "orange"]], s, z + 0.004, 6.52, 6.84, 2.49, 2.67, 0.045);
      latches(m, s, z, [[6.4, 2.61], [6.95, 2.61], [6.46, 2.36], [6.88, 2.36]]);
    }
  });
}

/** The front of the housing over the front windows: two planes meeting ahead of the middle. */
const BROW: Face = { e: 1, at: (z) => 6.53 - 0.08 * Math.abs(z), cuts: [0] };

function cab(m: MeshBuilder): void {
  const { cab0, cab1, cabHalf: w, deck, eave, fold, cabTop } = R100;
  m.scope("shell", () => {
    for (const [x, e] of [[cab1, 1], [cab0, -1]] as const) {
      const at = (pts: readonly UV[]): Vec3[] => pts.map(([z, y]): Vec3 => [x, y, z]);
      polygon(m, "orange", at([[w, deck], [w, Y0], [-w, Y0], [-w, deck]]), [e, 0, 0]);
      polygon(m, "whitePaint", at([[w, Y0], [w, Y1], [-w, Y1], [-w, Y0]]), [e, 0, 0]);
      polygon(m, "orange", at([[w, Y1], [w, eave], [fold, cabTop - 0.02], [-fold, cabTop - 0.02], [-w, eave], [-w, Y1]]), [e, 0, 0]);
    }
    for (const s of SIDES) for (const [y0, y1, mat] of [[deck, Y0, "orange"], [Y0, Y1, "whitePaint"], [Y1, eave, "orange"]] as const) decalZ(m, mat, s * w, s, cab0, cab1, y0, y1);
    // the floor's edge beyond the sill
    for (const s of SIDES) m.facets("orange", [[cab0, deck, s * 1.35], [cab1, deck, s * 1.35], [cab1, deck, s * w], [cab0, deck, s * 1.35], [cab1, deck, s * w], [cab0, deck, s * w]], [0, -1, 0]);
  });
  m.scope("roof", () => {
    // its front edge leans out from the eaves to the crown, over the housing
    const x0 = cab0 - 0.02, xe = cab1 + 0.02, xr = 6.46, zo = w + 0.03;
    for (const s of SIDES) {
      m.slab("roofGrey", [[xr, cabTop, s * fold], [xe, eave, s * zo], [x0, eave, s * zo], [x0, cabTop, s * fold]], [0, -0.022, 0]);
      block(m, "roofGrey", x0, xe - 0.004, eave - 0.045, eave - 0.012, ...side(s, w - 0.01, zo - 0.004));
    }
    block(m, "roofGrey", x0, xr, cabTop - 0.022, cabTop, -fold, fold);
    // the cooler over the driver, its grille on both sides
    block(m, "roofGrey", 5.1, 5.88, cabTop, 4.11, -0.56, 0.56);
    for (const s of SIDES) for (let i = 0; i < 3; i++) decalZ(m, "roofSeam", s * 0.564, s, 5.15, 5.83, cabTop + 0.03 + i * 0.05, cabTop + 0.057 + i * 0.05);
  });
  m.scope("housing", () => {
    for (const s of SIDES) {
      const half: UV[] = [[0, 3.5], [0.86, 3.5], [0.86, 3.82], [0.75, 3.897], [0, 3.897]];
      m.slab("orange", half.map(([z, y]): Vec3 => [BROW.at(z), y, s * z]), [-0.3, 0, 0]);
    }
    headlights(m, 1, 6.6, [3.795, 3.58], 0.085, 0.14);
    for (const s of SIDES) numberBoard(m, BROW, s * 0.44, 3.715, 0.47, 0.235, "R134", 0.135);
  });
  m.scope("horn", () => {
    // on the engine's right, beside the housing
    trumpet(m, "orange", 6.45, 6.98, 3.69, 0.92, 0.125, 0.92);
    m.rod("orange", [6.49, 3.66, 0.95], [6.24, 3.55, 0.94], 0.028, 6);
  });
  m.scope("windscreen", () => {
    for (const s of SIDES) {
      const ring = (k: number, off: number): Vec3[] => rounded(0.1 + k, 0.78 - k, 2.955 + k, 3.445 - k, 0.09 - k * 0.6, 3).map(([z, y]): Vec3 => [cab1 + off, y, s * z]);
      polygon(m, "rubber", ring(0, 0.004), [1, 0, 0]);
      polygon(m, "glass", ring(0.028, 0.008), [1, 0, 0]);
    }
    for (const z of [0.42, -0.42]) m.rod("black", [cab1 + 0.03, 3.46, z], [cab1 + 0.03, 3.08, z + 0.03], 0.01, 4);
    label(m, flatFace(1, cab1), 0, 3.1, 0.12, 0.23);
  });
  // tall windows in the doors beside the nose and the long hood
  for (const [scope, x, e, z0, z1] of [["door windows", cab1, 1, 0.93, 1.32], ["rear windows", cab0, -1, 1.0, 1.34]] as const)
    m.scope(scope, () => {
      for (const s of SIDES) {
        const y0 = e > 0 ? 2.66 : 2.72, y1 = 3.36;
        const ring = (k: number, off: number): Vec3[] => rounded(z0 + k, z1 - k, y0 + k, y1 - k, 0.09 - k * 0.6, 3).map(([z, y]): Vec3 => [x + e * off, y, s * z]);
        polygon(m, "rubber", ring(0, 0.004), [e, 0, 0]);
        polygon(m, "glass", ring(0.028, 0.008), [e, 0, 0]);
        for (const d of [0, 0.03]) m.rod("black", [x + e * 0.03, 3.4, s * (1.1 + d)], [x + e * 0.03, 3.02, s * (1.22 + d)], 0.01, 4);
        for (const [a, b, c, d] of [[1.372, 1.382, 1.85, 3.4], [z0 - 0.01, 1.372, 1.85, 1.86], [z0 - 0.03, z0 - 0.02, 1.85, 3.5]] as const)
          m.facets("orangeSeam", ([[a, c], [b, c], [b, d], [a, c], [b, d], [a, d]] as UV[]).map(([z, y]): Vec3 => [x + e * 0.004, y, s * z]), [e, 0, 0]);
        const [h0, h1] = e > 0 ? [x, x + 0.035] : [x - 0.035, x];
        block(m, "whitePaint", h0, h1, 2.51, 2.59, ...side(s, z0, z0 + 0.1));
        block(m, "steel", ...(e > 0 ? [x + 0.035, x + 0.06] as const : [x - 0.06, x - 0.035] as const), 2.535, 2.565, ...side(s, z0 + 0.02, z0 + 0.2));
      }
    });
  m.scope("side windows", () => {
    for (const s of SIDES) {
      const z = (k: number): number => s * (w + 0.004 * k);
      decalZ(m, "orangeSeam", z(1), s, 4.86, 5.72, 2.645, 3.33);
      decalZ(m, "orange", z(2), s, 4.872, 5.708, 2.657, 3.318);
      for (const [a, b] of [[4.92, 5.25], [5.33, 5.66]] as const) {
        decalZ(m, "rubber", z(3), s, a, b, 2.69, 3.3);
        decalZ(m, "glass", z(4), s, a + 0.018, b - 0.018, 2.708, 3.282);
      }
      block(m, "orange", 4.83, 5.75, 2.625, 2.647, ...side(s, w - 0.01, w + 0.025));
      cabMarks(m, s, w + 0.004, 5.3, 2.22, 0.197, "R134", 1.82, 0.14, 0.085, 0.03);
    }
    // the draught plate on the left, behind the driver's window
    for (const [y0, y1, mat] of [[2.33, Y0, "orange"], [Y0, Y1, "whitePaint"], [Y1, 3.05, "orange"]] as const) block(m, mat, 4.36, 4.66, y0, y1, ...side(-1, w - 0.01, w + 0.03));
  });
}

const Z = R100.hood;

function longHood(m: MeshBuilder): void {
  m.scope("shell", () => hoodShell(m, HOOD));
  m.scope("band", () => {
    const top: UV[] = [[R100.cab0, Y1], [-2.9, Y1], [-3.12, 2.608], [-3.33, 2.565], [-3.6, 2.46], [-3.8, 2.31], [-4.08, 2.08], [-4.24, 2.0], [-4.42, 1.958], [-4.6, 1.95], [-7.09, 1.95]];
    const low: UV[] = [[R100.cab0, Y0], [-2.85, Y0], [-3.08, 2.462], [-3.27, 2.436], [-3.5, 2.365], [-3.68, 2.255], [-3.93, 2.04], [-4.11, 1.915], [-4.29, 1.83], [-4.45, R100.deck], [-7.09, R100.deck]];
    for (const s of SIDES) wallFacets(m, "whitePaint", s, Z + 0.004, ribbon(top, low));
  });
  const zw = Z + 0.004;
  m.scope("louvres", () => {
    const left: ReadonlyArray<readonly [number, number, number, number]> = [
      [3.66, 3.99, 2.1, 2.55], [2.25, 2.69, 2.09, 2.55], [2.25, 2.69, 2.59, 3.11], [0.57, 1.01, 2.12, 2.6], [0.57, 1.01, 2.65, 3.16], [-6.66, -6.14, 1.9, 2.42],
    ];
    const right: ReadonlyArray<readonly [number, number, number, number]> = [
      [3.5, 3.97, 2.12, 2.6], [2.62, 3.09, 2.12, 2.6], [2.62, 3.09, 2.65, 3.13], [2.03, 2.5, 2.12, 2.6], [2.03, 2.5, 2.65, 3.13], [0.94, 1.42, 2.12, 2.6], [0.94, 1.42, 2.65, 3.15], [0.34, 0.8, 2.65, 3.15],
    ];
    for (const [a, b, c, d] of left) louvres(m, a < -5 ? TAIL : BAND, -1, zw, a, b, c, d, a < -5 ? 0.075 : 0.052);
    for (const [a, b, c, d] of right) louvres(m, BAND, 1, zw, a, b, c, d, 0.052);
  });
  handbrake(m, 1, Z, 1.53, 1.86, 1.81, 2.98);
  m.scope("radiator screens", () => {
    // one framed screen on the left, two to the corner on the right
    wireScreen(m, "orange", -1, zw, -5.95, -4.9, 1.88, 2.8, 16, 16);
    wireScreen(m, "orange", 1, zw, -7.0, -6.12, 1.84, 2.77, 8, 16);
    wireScreen(m, "orange", 1, zw, -6.0, -5.12, 1.84, 2.77, 8, 16);
  });
  m.scope("doors", () => {
    const left = [4.08, 3.25, 2.19, 1.62, 1.13, 0.49, 0.01, -0.48, -0.96, -1.44, -1.91, -2.4, -2.88, -4.37, -4.8];
    const right = [4.05, 3.3, 2.56, 1.95, 0.87, 0.28, -0.24, -0.8, -1.37, -1.83, -2.29, -2.72, -3.15, -3.58, -4.01, -4.5, -5.0];
    for (const s of SIDES) {
      doorSeams(m, s, zw, s < 0 ? left : right, 1.84, 3.34);
      decalZ(m, "orangeSeam", s * (zw + 0.004), s, -4.8, 4.2, 3.334, 3.346);
      const xs = s < 0 ? [3.45, 1.85, 0.3, -0.62, -1.58, -2.55, -4.58] : [3.88, 2.36, 0.72, -0.4, -0.95, -1.98, -2.42, -3.3, -4.15, -4.65];
      for (const y of [3.22, 1.97]) latches(m, s, zw, xs.map((x): readonly [number, number] => [x, y]));
      // the plain riveted panel over the radiators
      decalZ(m, "orangeSeam", s * (zw + 0.004), s, -7.08, -4.8, 3.044, 3.056);
      for (const x of s < 0 ? [-6.59] : [-6.35, -5.72]) decalZ(m, "orangeSeam", s * (zw + 0.004), s, x - 0.006, x + 0.006, 3.05, 3.47);
    }
    // the post between the engine room and the radiators
    block(m, "orange", -3.8, -3.755, 2.4, 3.55, ...side(-1, Z - 0.01, Z + 0.02));
  });
  m.scope("pipe", () => {
    for (const s of SIDES) {
      const x = s < 0 ? 3.7 : 3.9;
      rail(m, "orange", [[x, 3.42, s * (Z + 0.02)], [x - 0.06, 3.46, s * (Z + 0.05)], [-6.6, 3.46, s * (Z + 0.05)], [-6.72, 3.44, s * (Z + 0.01)]], 0.021);
      for (const q of [3.1, 1.75, 0.45, -0.95, -2.35, -3.7, -5, -6.2]) block(m, "orange", q - 0.02, q + 0.02, 3.435, 3.53, ...side(s, Z - 0.01, Z + 0.07));
    }
  });
  m.scope("roof", () => {
    const top = R100.top;
    for (const x of [2.75, 0.6, -0.55, -1.75, -2.6, -3.7]) for (const s of SIDES) overEdge(m, "roofSeam", HOOD, s, x - 0.008, x + 0.008, 3.56, 0.005, true);
    // the horn's opening behind the cab, on the left only
    overEdge(m, "black", HOOD, -1, 3.3, 3.85, 3.6, 0.006, false);
    trumpet(m, "roofGrey", 3.78, 3.36, 3.76, -0.9, 0.105, -0.8);
    m.prism("steel", ngon(10, 0.085, 0, 3.2, 0), top - 0.02, top + 0.1);
    for (const x of [0.2, -1.3]) exhaust(m, x, 0, top - 0.03, top + 0.05, 0.5, 0.26);
    // lifting eyes on both shoulders
    for (const s of SIDES) for (const x of [1.46, -3.25]) {
      m.tube("steel", "z", x, 3.68, 0.062, 0.03, ...side(s, Z - 0.02, Z + 0.03), 10);
      decalZ(m, "steel", s * (Z + 0.012), s, x - 0.055, x + 0.055, 3.57, 3.63);
    }
    for (const s of SIDES) for (const x of [2.6, -6.95]) decalZ(m, "labelYellow", s * (Z + 0.006), s, x - 0.045, x + 0.045, 3.56, 3.6);
    m.scope("radiator fans", () => {
      // two fans under one wire guard standing on the roof
      for (const x of [-4.35, -5.75]) {
        m.prism("roofSeam", ngon(16, 0.58, 0, x, 0), top - 0.06, top + 0.008);
        m.cap("boardBlack", ngon(16, 0.52, 0, x, 0), top + 0.012);
        m.cap("grille", ngon(8, 0.12, 0, x, 0), top + 0.016);
      }
      const y = top + 0.03;
      for (const z of [-0.58, -0.2, 0.2, 0.58]) m.rod("black", [-6.55, y, z], [-3.6, y, z], 0.011, 4);
      for (let i = 0; i <= 10; i++) m.rod("black", [-6.55 + i * 0.295, y, -0.58], [-6.55 + i * 0.295, y, 0.58], 0.009, 4);
      for (const x of [-6.5, -5.05, -3.65]) for (const z of [-0.56, 0.56]) m.rod("black", [x, top - 0.02, z], [x, y, z], 0.012, 4);
    });
  });
}

/** The radiator end: the housing across its top, the marker lamps under its corners, a door with a rail on either side. */
function tail(m: MeshBuilder): void {
  const face = flatFace(-1, 7.2), brow = flatFace(-1, 7.33);
  m.scope("housing", () => {
    m.slab("orange", ([[-0.78, 3.56], [0.78, 3.56], [0.78, 3.8], [0.66, 3.862], [-0.66, 3.862], [-0.78, 3.8]] as UV[]).map(([z, y]): Vec3 => [-7.33, y, z]), [0.14, 0, 0]);
    headlights(m, -1, 7.42, [3.78, 3.575], 0.085, 0.14);
    for (const s of SIDES) numberBoard(m, brow, s * 0.45, 3.71, 0.47, 0.235, "R134", 0.135);
  });
  m.scope("marker lamps", () => { for (const s of SIDES) marker(m, -1, 7.2, s * 0.71, 3.42, 0.085, 0.07, "orange"); });
  m.scope("door", () => {
    for (const [a, b, c, d] of [[-0.31, -0.3, 2.02, 3.4], [0.3, 0.31, 2.02, 3.4], [-0.3, 0.3, 2.02, 2.03], [-0.3, 0.3, 3.39, 3.4]] as const) facePoly(m, "orangeSeam", face, [[a, c], [b, c], [b, d], [a, d]]);
    for (const y of [3.26, 2.19]) {
      facePoly(m, "orangeSeam", face, rounded(-0.07, 0.07, y - 0.05, y + 0.05, 0.02, 1));
      facePoly(m, "black", face, rounded(-0.035, 0.045, y - 0.03, y + 0.03, 0.015, 1), 0.008);
    }
    label(m, face, 0.02, 2.85, 0.12, 0.2);
  });
  m.scope("door rails", () => { for (const z of [-0.29, 0.29]) rail(m, "railWhite", [[-7.19, 3.34, z], [-7.29, 3.3, z], [-7.29, 2.72, z], [-7.19, 2.68, z]], 0.016); });
}

/** White rails: a loop at each of the steps, one from the nose and from the radiator end to the plate, one behind the cab. */
function handrails(m: MeshBuilder): void {
  const z = 1.44, W = "railWhite";
  for (const s of SIDES) {
    const p = (x: number, y: number, w = z): Vec3 => [x, y, s * w];
    rail(m, W, [p(6.25, 2.77, 1.37), p(6.29, 2.77), p(6.74, 2.77), p(6.81, 2.7), p(6.84, 1.4), p(6.92, 1.33, 1.4)], 0.019);
    rail(m, W, [p(4.33, 2.76, 1.37), p(4.29, 2.76), p(3.73, 2.76), p(3.66, 2.69), p(3.66, 1.82)], 0.019);
    rail(m, W, [p(-6.12, 1.8), p(-6.16, 2.66), p(-6.23, 2.74), p(-6.68, 2.74), p(-6.76, 2.66), p(-6.84, 1.35), p(-6.92, 1.28, 1.4)], 0.019);
    block(m, W, -6.5, -6.44, 1.72, 2.73, ...side(s, 1.41, 1.426));
    for (const [x, y] of [[3.66, 1.72], [-6.12, 1.7]] as const) block(m, W, x - 0.035, x + 0.035, y - 0.03, y + 0.16, ...side(s, 1.407, 1.455));
    rail(m, W, [p(7.2, 2.71, 0.79), p(7.21, 2.73, 1.3), p(7.21, 2.66, 1.4), p(7.27, 1.42, 1.44), p(7.27, 1.35, 1.28)], 0.019);
    rail(m, W, [p(-7.19, 2.71, 0.76), p(-7.24, 2.73, 1.3), p(-7.25, 2.66, 1.4), p(-7.27, 1.42, 1.44), p(-7.27, 1.35, 1.28)], 0.019);
  }
}

function underframe(m: MeshBuilder): void {
  m.scope("fuel tank", () => {
    // round-bellied, unlike the R20's square one
    const half: UV[] = [[0, 0.36], [0.45, 0.37], [0.78, 0.43], [1.02, 0.55], [1.17, 0.72], [1.21, 0.9], [1.17, 1.08], [1.08, 1.17], [0, 1.17]];
    const ring: Array<[number, number]> = half.map((p): [number, number] => [p[0], p[1]]);
    for (let i = half.length - 2; i >= 1; i--) ring.push([-half[i]![0], half[i]![1]]);
    m.sweep("tank", "x", ring, -1.5, ring, 1.27);
    for (const s of SIDES) extrude(m, "steel", "z", ngon(10, 0.055, 0, -0.35, 1.2), side(s, 1.0, 1.24));
  });
  m.scope("air reservoirs", () => {
    // slung under the right sill
    for (const [a, b] of [[-3.85, -1.12], [-0.02, 2.75]] as const) {
      const q = ngon(14, 0.155, Math.PI / 14, 1.2, 1.35), end = ngon(14, 0.09, Math.PI / 14, 1.2, 1.35);
      m.sweep("tank", "x", q, a, q, b);
      m.sweep("tank", "x", end, a - 0.06, q, a);
      m.sweep("tank", "x", q, b, end, b + 0.06);
    }
  });
  m.scope("train pipes", () => {
    for (const s of SIDES) rail(m, "underframe", [[-6.5, 1.25, s * 1.3], [6.2, 1.25, s * 1.3]], 0.022);
    rail(m, "underframe", [[-6.3, 1.34, -1.22], [5.6, 1.34, -1.22]], 0.022);
    for (const x of [-4.2, -1.8, 1.5, 3.6]) block(m, "underframe", x - 0.03, x + 0.03, 1.22, 1.5, -1.34, -1.18);
  });
}

// ---------------------------------------------------------------------------
// Far away

export function r100Lod(budget = 100): MeshBuilder {
  const { deck, hood, cabHalf, cab0, cab1, eave } = R100, crown = 3.84, high = 3.88;
  const back: LodShell = {
    y0: deck, xc: (cab0 - 7.2) / 2, tip: [[deck, (cab0 + 7.2) / 2], [crown, (cab0 + 7.2) / 2]], hw: [[deck, hood], [3.55, hood], [crown, hood - 0.16]],
    side: lodBands([[0, 3.55, "orange"], [3.55, 9, "roofGrey"]], deck, crown), end: lodBands(TAIL, deck, crown), roof: "roofGrey", ends: [-1],
    // the band, as far as it runs level
    sideWindows: sideWindows([{ u: [-3.3, cab0], y: [Y0, Y1] }]).map((v) => ({ ...v, mat: "whitePaint", optional: 95 })),
  };
  const front: LodShell = {
    y0: deck, xc: (cab1 + 7.35) / 2, tip: [[deck, (7.35 - cab1) / 2], [2.85, (7.35 - cab1) / 2]], hw: [[deck, 0.88], [2.85, 0.84]],
    side: lodBands(BAND, deck, 2.85), end: lodBands(BAND, deck, 2.85), roof: "orange", ends: [1],
  };
  const box: LodShell = {
    y0: deck, xc: (cab0 + cab1) / 2, tip: [[deck, (cab1 - cab0) / 2], [high, (cab1 - cab0) / 2]], hw: [[deck, cabHalf], [eave, cabHalf], [high, 0.82]],
    side: lodBands([[0, Y0, "orange"], [Y0, Y1, "whitePaint"], [Y1, eave, "orange"], [eave, 9, "roofGrey"]], deck, high), end: [[deck, high, "orange"]], roof: "roofGrey",
    sideWindows: sideWindows([{ u: [4.9, 5.68], y: [2.68, 3.3] }]).map((v) => ({ ...v, optional: 90 })),
    endWindows: [{ u: [-0.8, 0.8], y: [2.97, 3.44], mat: "glass", optional: 80 }],
  };
  const boxes: LocoBox[] = [
    { name: "frame", mat: "frameBlack", x: [-R100.end, R100.end], y: [1.4, deck], w: 1.4 },
    { name: "fuel tank", mat: "tank", x: [-1.5, 1.27], y: [0.42, 1.4], w: 1.18, top: false, optional: 60 },
    ...SIDES.map((e): LocoBox => ({ name: "end plate", mat: "hazardYellow", x: span(e, R100.end - 0.1, R100.end + 0.01), y: [0.4, 1.4], w: 1.35, top: false, optional: 40 })),
    { name: "cooler", mat: "roofGrey", x: [5.1, 5.88], y: [high, 4.11], w: 0.56, optional: 50 },
  ];
  return locoLod({
    palette: TRA_PALETTE, shells: [back, front, box], boxes,
    gear: SIDES.map((e) => ({ xc: e * TRUCK.centre, half: 2.2, top: 1.4 })),
  }, budget);
}
