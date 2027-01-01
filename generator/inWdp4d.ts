// The Indian Railways WDP-4D (EMD JT46PACe, DLW / BLW 2010 - 2017), the twin-cab passenger
// diesel of the WDP-4 family, drawn from photographs (assets/ir-wdp4d/) as 40555 of the KJM
// (Krishnarajapuram) shed. Two full-width cabs, each face upright over the blue chin that leans
// back to the beam, then raked up to the brow, two wide windscreens behind bar guards under one
// gutter, the twin headlight on its plate below them, the yellow band running in from the sides
// past the marker lamps to a point either side of the headlight, the roof peaked. Between the
// cabs a narrow hood with walkways: behind cab 2 the radiators (grilles down the side, mesh
// over a wide overhang), the engine room, behind cab 1 the equipment room under another
// overhang with two round fans. +X is cab 1 (roof box, horns on it), -X cab 2 by the radiators.
// The ends, the bogies and the underframe are in inWdp4dGear.ts. docs/models/india-trains.md.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, extrude, paint, side } from "./dieselParts.ts";
import { US_PALETTE } from "./usHoodKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { BHARATIYA, RAIL, devanagariWords } from "./inWam4Text.ts";
import { dablyuDiPi4Di } from "./inWdp4dText.ts";
import { BEAM, BOGIE, DECK, END, TANK, frame, poly, sorted, truck, underframe, walkways } from "./inWdp4dGear.ts";
import { LATE, LOD_GLASS, type LodShell } from "./lodKit.ts";
import { locoLod, type LocoBox } from "./lodLocos.ts";

// ---------------------------------------------------------------------------
// Measures (metres). Published: 21.244 m over the buffers, 19.964 m over the beams, buffers
// 1.956 m apart, 1,092 mm wheels, 4.201 m high. Those two lengths are the single-cab WDP-4's: every
// photograph of the 4D reads about 23.0 m, the cabs 2.38 and 2.23 m. The length is kept (players' trains
// couple on it) and only the hood between the cabs is drawn about a tenth short. The rest comes from five photographs whose
// cameras were solved together from 110 points (residuals 2 - 4 px): heights and widths from the
// two telephoto views (40555 and 40109, 137 and 149 px/m at the buffers), the lengths from the
// side view of 40086 (61 px/m at cab 2). Cabs 2.86 m wide; the face 0.35 m
// ahead of the beam; the chin 1.46 - 1.85 m, the yellow band 2.21 - 2.46 m, the headlight at 2.51 m,
// the screens 2.77 - 3.43 m and 1.1 m wide either side of a 0.18 m pillar, the gutter at 3.53 m,
// the brow's top 3.81 m, the eaves 3.62 m, the roof 4.04 m at the hood; the hood 1.6 m wide.

const CAB_HALF = 1.43;
const CAB_LEN = { front: 2.38, rear: 2.23 };
const EAVES = 3.62, BROW = 3.81, CROWN = 4.04;
/** How far the face stands behind END at height y: the chin, the upright waist, the rake. */
const FACE: ReadonlyArray<readonly [number, number]> = [[1.46, 0.33], [1.85, 0.03], [2.0, 0], [2.5, 0.06], [2.79, 0.25], [EAVES, 0.7], [BROW, 0.8]];
const HALF: ReadonlyArray<readonly [number, number]> = [[1.46, 1.36], [1.85, CAB_HALF], [2.79, CAB_HALF], [EAVES, 1.39]];
const CORNER_R = 0.24; // the face's rounded upright corners
/** The brow's level top, half its width: cab 1 of 40555, cab 2 as on 40109 and 40112. */
const BROW_HALF = { front: 0.52, rear: 0.9 };
const CROWN_HALF = 0.22;

const HOOD_HALF = 0.8, HOOD_EAVES = 3.66, HOOD_TOP = 3.97, HOOD_FLAT = 0.42;
const PLINTH = 1.84;
/** The walls' bands: blue, yellow, white, blue. */
const Y_BLUE = 1.85, Y_YEL = 2.21, Y_WHITE = 2.46, Y_TOP = 2.7;
/** The overhangs: x span, the soffit's foot on the wall, the fascia (y, half width), the roof's edge and its level middle. */
const RADIATOR = { x0: -END + CAB_LEN.rear, x1: -4.92, foot: 2.9, y0: 3.47, y1: 3.7, half: 1.41, top: 4.03, flat: 0.45 };
const EQUIPMENT = { x0: 3.87, x1: END - CAB_LEN.front, foot: 2.95, y0: 3.47, y1: 3.68, half: 1.29, top: 3.98, flat: 0.5 };

// ---------------------------------------------------------------------------
// Paint

export interface Wdp4dLivery {
  title: string;
  number: string;
}

const PALETTE: Record<string, MaterialSpec> = {
  ...US_PALETTE,
  irBlue: paint("#1f64ab", 0.5),
  irFoot: paint("#1a4f9e", 0.5),
  irWhite: paint("#eeebe2", 0.45),
  irYellow: paint("#f2b50f", 0.45),
  irRed: paint("#c8322a", 0.5),
  seamBlue: paint("#123f70", 0.7),
  seamPale: paint("#a8a59b", 0.7),
  plinth: paint("#3d4a57", 0.8),
  irFrame: paint("#35312d", 0.85),
  irDark: paint("#1b1a19", 0.9),
  castDust: paint("#685d51", 0.85),
  castPale: paint("#7d7163", 0.85),
  tyreWorn: paint("#564c45", 0.6),
  wheelDisc: paint("#302b28", 0.8),
  damper: paint("#6f93a3", 0.6),
  bufferHead: paint("#73808a", 0.6),
  beamSteel: paint("#4b4641", 0.85),
  drawgear: paint("#655447", 0.85),
  radGrille: paint("#2f2a26", 0.8),
  radSlat: paint("#564c42", 0.8),
  filterCase: paint("#6f6558", 0.75),
  filterSlat: paint("#93876f", 0.75),
  radMesh: paint("#2b3138", 0.85),
  openings: paint("#15171a", 0.9),
  slats: paint("#3a3d40", 0.8),
  frameGrey: paint("#b3aea3", 0.6),
  roofBox: paint("#8b8377", 0.75),
  hornGrey: paint("#b3a894", 0.6),
  lampRim: paint("#b4b8bb", 0.4),
  plaque: paint("#1b2f86", 0.5),
  flagGreen: paint("#1f9a55", 0.5),
  flagSaffron: paint("#f08a24", 0.5),
  lampLed: { color: "#dfe5e8", metallic: 0, roughness: 0.25, lamp: { role: "head" } },
  // the marker lamps shine white or red through one lens
  lampTail: { color: "#e9dcd8", metallic: 0, roughness: 0.25, lamp: { role: "tail" } },
};

/** The value of a height table at y. */
function at(t: ReadonlyArray<readonly [number, number]>, y: number): number {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1]!, b = t[i]!;
    if (y <= b[0]) return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
  }
  return t[t.length - 1]![1];
}

/** An upright rectangle on the plane z = zz facing sd. */
function rectZ(m: MeshBuilder, mat: string, zz: number, sd: number, x0: number, x1: number, y0: number, y1: number): void {
  poly(m, mat, [[x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz]], [0, 0, sd]);
}

// ---------------------------------------------------------------------------
// The model

export function buildWdp4d(l: Wdp4dLivery): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("frame", () => frame(m));
  for (const e of [1, -1]) m.scope(e > 0 ? "cab 1" : "cab 2", () => cab(m, l, e));
  m.scope("hood", () => hood(m));
  m.scope("walkways", () => walkways(m));
  m.scope("trucks", () => {
    m.scope("cab 1 truck", () => truck(m, 1));
    m.scope("cab 2 truck", () => truck(m, -1));
  });
  m.scope("underframe", () => underframe(m));
  return m;
}

// ---------------------------------------------------------------------------
// The cabs. Face coordinates: a across, to the viewer's right when looking at the face, y up,
// u the depth behind END.

/** The yellow band on the face, by distance from the middle: [a, lower edge, upper edge]. */
const FACE_BAND: ReadonlyArray<readonly [number, number, number]> = [[0.26, 2.175, 2.215], [0.53, 2.18, 2.315], [0.9, 2.195, 2.415], [CAB_HALF - CORNER_R, Y_YEL, Y_WHITE]];
const ARC = 4;

function cab(m: MeshBuilder, l: Wdp4dLivery, e: number): void {
  const len = e > 0 ? CAB_LEN.front : CAB_LEN.rear;
  const P = (u: number, y: number, a: number): Vec3 => [e * (END - u), y, -e * a];
  const front: Vec3 = [e, 0, 0];
  /** A point of the face's flat part, `d` proud of it. */
  const on = (a: number, y: number, d: number): Vec3 => P(at(FACE, y) - d, y, a);
  // along x, the span from depth u0 to u1
  const X = (u0: number, u1: number): [number, number] => sorted(e * (END - u0), e * (END - u1));

  // The face's columns: the flat part's breaks, its edge, the corner's arc.
  const flats = [0, 0.26, 0.53, 0.9];
  const columns = flats.length + 1 + ARC;
  /** Column j at height y: [a, u]. */
  const col = (j: number, y: number): [number, number] => {
    const d = at(FACE, y), f = at(HALF, y) - CORNER_R;
    if (j < flats.length) return [flats[j]!, d];
    const t = ((j - flats.length) / ARC) * (Math.PI / 2);
    return [f + CORNER_R * Math.sin(t), d + CORNER_R * (1 - Math.cos(t))];
  };
  const bandOf = (j: number): readonly [number, number, number] => FACE_BAND[Math.min(FACE_BAND.length - 1, Math.max(0, j - 1))]!;
  const point = (j: number, y: number, s: number): Vec3 => { const [a, u] = col(j, y); return P(u, y, s * a); };

  m.scope("face", () => {
    for (const s of [-1, 1])
      for (let j = 0; j + 1 < columns; j++) {
        const p = bandOf(j), q = bandOf(j + 1);
        const rows: Array<[string, number, number, number, number]> = [
          ["irFoot", 1.46, 1.67, 1.46, 1.67], ["irFoot", 1.67, Y_BLUE, 1.67, Y_BLUE], ["irWhite", Y_BLUE, 2.0, Y_BLUE, 2.0], ["irWhite", 2.0, p[1], 2.0, q[1]],
          [j === 0 ? "irWhite" : "irYellow", p[1], p[2], q[1], q[2]], ["irWhite", p[2], 2.5, q[2], 2.5], ["irWhite", 2.5, 2.79, 2.5, 2.79], ["irWhite", 2.79, EAVES, 2.79, EAVES],
        ];
        for (const [mat, a0, a1, b0, b1] of rows) poly(m, mat, [point(j, a0, s), point(j + 1, b0, s), point(j + 1, b1, s), point(j, a1, s)], [e, 0, j < flats.length ? 0 : -e * s * 0.7]);
      }
    // the brow above the gutter
    const z = e > 0 ? BROW_HALF.front : BROW_HALF.rear;
    const foot: Vec3[] = [];
    for (let j = flats.length; j > 0; j--) foot.push(point(j, EAVES, -1));
    for (let j = 0; j <= flats.length; j++) foot.push(point(j, EAVES, 1));
    poly(m, "irWhite", [...foot, P(at(FACE, BROW), BROW, z), P(at(FACE, BROW), BROW, -z)], [e, 0.5, 0]);
  });
  m.scope("shell", () => {
    const last = columns - 1;
    const z = e > 0 ? BROW_HALF.front : BROW_HALF.rear;
    for (const s of [-1, 1]) {
      const out: Vec3 = [0, 0, -e * s];
      const wall = (mat: string, y0: number, y1: number): void => poly(m, mat, [point(last, y0, s), P(len, y0, s * at(HALF, y0)), P(len, y1, s * at(HALF, y1)), point(last, y1, s)], out);
      // the chin turns under the side only as far as the beam
      poly(m, "irFoot", [point(last, 1.46, s), P(0.66, 1.46, s * at(HALF, 1.46)), P(0.66, 1.67, s * at(HALF, 1.67)), point(last, 1.67, s)], out);
      poly(m, "irFoot", [P(0.66, 1.46, 0), P(0.66, 1.46, s * at(HALF, 1.46)), P(0.66, 1.67, s * at(HALF, 1.67)), P(0.66, 1.67, 0)], [-e, 0, 0]);
      wall("irFoot", 1.67, Y_BLUE);
      wall("irWhite", Y_BLUE, Y_YEL);
      wall("irYellow", Y_YEL, Y_WHITE);
      wall("irWhite", Y_WHITE, 2.79);
      wall("irWhite", 2.79, EAVES);
      // the roof's side slope, from the eaves and the corner up to the brow's end and the crown
      const c = P(at(FACE, BROW), BROW, s * z), up: Vec3 = [0, 1, 0];
      for (let j = flats.length; j < last; j++) poly(m, "irWhite", [c, point(j, EAVES, s), point(j + 1, EAVES, s)], up);
      const eave = P(len, EAVES, s * at(HALF, EAVES)), ridge = P(len, CROWN, s * CROWN_HALF);
      poly(m, "irWhite", [c, point(last, EAVES, s), eave], up);
      poly(m, "irWhite", [c, eave, ridge], up);
      poly(m, "irWhite", [c, ridge, P(len, CROWN, 0), P(at(FACE, BROW), BROW, 0)], up);
      // the wall over the walkway, in the hood's bands, its window to look back along the hood
      const back: Vec3 = [-e, 0, 0];
      for (const [mat, y0, y1] of [["irBlue", DECK, Y_YEL], ["irYellow", Y_YEL, Y_WHITE], ["irWhite", Y_WHITE, Y_TOP], ["irBlue", Y_TOP, EAVES]] as Array<[string, number, number]>)
        poly(m, mat, [P(len, y0, 0), P(len, y0, s * at(HALF, y0)), P(len, y1, s * at(HALF, y1)), P(len, y1, 0)], back);
      poly(m, "irBlue", [P(len, EAVES, 0), eave, ridge, P(len, CROWN, 0)], back);
      const pane = (mat: string, g: number, d: number): void => {
        const a0 = 0.9 + g, a1 = 1.34 - g, y0 = 2.52 + g, y1 = 3.3 - g, c1 = 0.08;
        poly(m, mat, ([[a0 + c1, y0], [a1 - c1, y0], [a1, y0 + c1], [a1, y1 - c1], [a1 - c1, y1], [a0 + c1, y1], [a0, y1 - c1], [a0, y0 + c1]] as Array<[number, number]>).map(([a, y]) => P(len + d, y, s * a)), back);
      };
      pane("rubber", 0, 0.006);
      pane("glass", 0.04, 0.012);
    }
    // under the chin
    const chin: Vec3[] = [P(0.66, 1.46, -at(HALF, 1.46))];
    for (let j = last; j > 0; j--) chin.push(point(j, 1.46, -1));
    for (let j = 0; j <= last; j++) chin.push(point(j, 1.46, 1));
    chin.push(P(0.66, 1.46, at(HALF, 1.46)));
    poly(m, "irDark", chin, [0, -1, 0]);
  });
  m.scope("windscreens", () => {
    const n: Vec3 = [e, 0.55, 0];
    /** The pane's outline, `g` inside its edge: its foot a little wider than its head. */
    const ring = (s: number, g: number, d: number): Vec3[] => {
      const y0 = 2.77 + g, y1 = 3.43 - g, i = 0.09 + g, o0 = 1.19 - g, o1 = 1.155 - g, c = 0.1, k = 0.04;
      return ([[i + c, y0], [o0 - c, y0], [o0 - k, y0 + k], [o0, y0 + c], [o1, y1 - c], [o1 - k, y1 - k], [o1 - c, y1], [i + c, y1], [i + k, y1 - k], [i, y1 - c], [i, y0 + c], [i + k, y0 + k]] as Array<[number, number]>).map(([a, y]) => on(s * a, y, d));
    };
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left" : "right", () => {
        poly(m, "rubber", ring(s, 0, 0.006), n);
        poly(m, "glass", ring(s, 0.035, 0.012), n);
        // the guard stands off the pane: two rails on stays and close upright bars
        m.scope("guard", () => {
          for (const y of [2.8, 3.46]) m.rod("steel", on(s * 0.06, y, 0.09), on(s * 1.25, y, 0.09), 0.011, 4);
          for (const a of [0.06, 1.25]) for (const y of [2.8, 3.46]) m.rod("steel", on(s * a, y - 0.03, 0), on(s * a, y, 0.09), 0.011, 4, false);
          for (let i = 0; i < 25; i++) {
            const a = s * (0.085 + (1.14 * i) / 24);
            poly(m, "steel", [on(a - 0.006, 2.74, 0.09), on(a + 0.006, 2.74, 0.09), on(a + 0.006, 3.46, 0.09), on(a - 0.006, 3.46, 0.09)], n);
          }
        });
        // the wiper: pivoted under the pane toward its outer end, its arm leaning in
        m.scope("wiper", () => {
          m.rod("black", on(s * 0.66, 2.7, 0), on(s * 0.66, 2.7, 0.07), 0.035, 6);
          m.rod("black", on(s * 0.66, 2.7, 0.06), on(s * 0.4, 2.98, 0.055), 0.018, 4);
          m.rod("rubber", on(s * 0.43, 2.84, 0.04), on(s * 0.37, 3.2, 0.04), 0.013, 4);
        });
      });
    // the gutter over both, its ends turned down
    const gutter: ReadonlyArray<readonly [number, number]> = [[-1.28, 3.4], [-1.17, 3.53], [1.17, 3.53], [1.28, 3.4]];
    for (let i = 1; i < gutter.length; i++) {
      const p = gutter[i - 1]!, q = gutter[i]!;
      m.slab("frameGrey", [on(p[0], p[1], 0.06), on(q[0], q[1], 0.06), on(q[0], q[1] + 0.035, 0.06), on(p[0], p[1] + 0.035, 0.06)], [-e * 0.07, 0, 0]);
    }
  });
  const disc = (mat: string, a: number, y: number, r: number, u0: number, u1: number, k = 12): void => {
    const q = ngon(k, r, Math.PI / k, -e * a, y), x = X(u0, u1);
    m.sweep(mat, "x", q, x[0], q, x[1], false);
    poly(m, mat, q.map(([z, yy]): Vec3 => [e * (END - u0), yy, z]), front);
  };
  const plateAt = (mat: string, a0: number, a1: number, y0: number, y1: number, u0: number, u1: number): void => block(m, mat, ...X(u0, u1), y0, y1, ...sorted(-e * a0, -e * a1));
  m.scope("lamps", () => {
    // the twin headlight, two round cases on a pale plate
    m.scope("headlight", () => {
      plateAt("slats", -0.28, 0.28, 2.37, 2.67, -0.05, 0.16);
      for (const a of [-0.14, 0.14]) {
        disc("lampRim", a, 2.52, 0.137, -0.13, -0.05, 14);
        disc("black", a, 2.52, 0.115, -0.134, -0.12, 14);
        disc("lampLed", a, 2.52, 0.1, -0.14, -0.13, 14);
      }
    });
    // the marker lamps in square cases on the band
    for (const a of [-1.0, 1.0]) {
      plateAt("slats", a - 0.1, a + 0.1, 2.25, 2.45, -0.03, 0.05);
      disc("lampRim", a, 2.35, 0.09, -0.055, -0.03);
      disc("lampHead", a, 2.35, 0.072, -0.061, -0.05);
      disc("lampTail", a, 2.35, 0.03, -0.066, -0.058, 6);
    }
    // the roof lamp on the brow: cab 1's in a deep hood, cab 2's a round case
    const yl = 3.68, u = at(FACE, yl);
    if (e > 0) {
      const q: Ring = [[-0.14, 3.56], [0.14, 3.56], [0.14, 3.76], [0.07, 3.85], [-0.07, 3.85], [-0.14, 3.76]];
      extrude(m, "beamSteel", "x", q, X(u - 0.1, u + 0.14));
      disc("black", 0, yl + 0.01, 0.108, u - 0.15, u - 0.09);
    } else disc("frameGrey", 0, yl, 0.11, u - 0.1, u + 0.06);
    disc("lampLed", 0, e > 0 ? yl + 0.01 : yl, 0.085, e > 0 ? u - 0.157 : u - 0.108, e > 0 ? u - 0.14 : u - 0.09);
  });
  m.scope("horns", () => {
    // a pair side by side, cab 1's before its roof box, cab 2's on a post over the roof
    const y0 = 4.06, tip = e > 0 ? 0.72 : 1.02;
    for (const [a, dy, r, du] of [[-0.15, -0.02, 0.095, 0.05], [0.14, 0.02, 0.115, 0]] as Array<[number, number, number, number]>) {
      const q = (w: number): Ring => ngon(10, w, 0, -e * a, y0 + dy);
      const x = (v: number): number => e * (END - v);
      const seg = (w0: number, u0: number, w1: number, u1: number): void => {
        if (e > 0) m.sweep("hornGrey", "x", q(w1), x(u1), q(w0), x(u0), false);
        else m.sweep("hornGrey", "x", q(w0), x(u0), q(w1), x(u1), false);
      };
      const t = tip + du;
      seg(r, t, r * 0.45, t + 0.11);
      seg(r * 0.45, t + 0.11, 0.03, t + 0.36);
      poly(m, "castPale", ngon(10, r * 0.97, 0, -e * a, y0 + dy).map(([z, yy]): Vec3 => [x(t + 0.01), yy, z]), front);
      poly(m, "black", ngon(8, r * 0.45, 0, -e * a, y0 + dy).map(([z, yy]): Vec3 => [x(t + 0.004), yy, z]), front);
    }
    const um = tip + 0.3;
    plateAt("irFrame", -0.2, 0.2, y0 - 0.06, y0 - 0.02, um - 0.03, um + 0.06);
    plateAt("irFrame", -0.05, 0.05, 3.8, y0 - 0.05, um - 0.03, um + 0.06);
  });
  m.scope("face fittings", () => {
    // the drip rail over the numbers' hinged panel, the panel's seams, the grab irons
    m.rod("slats", on(-0.97, 2.155, 0.02), on(0.97, 2.155, 0.02), 0.014, 4);
    const strip = (mat: string, a0: number, a1: number, y0: number, y1: number, d: number): void => poly(m, mat, [on(a0, y0, d), on(a1, y0, d), on(a1, y1, d), on(a0, y1, d)], front);
    for (const a of [-0.92, 0.92]) {
      strip("seamPale", a - 0.005, a + 0.005, 2.0, 2.14, 0.004);
      strip("seamPale", a - 0.005, a + 0.005, Y_BLUE, 2.0, 0.004);
      strip("seamBlue", a - 0.005, a + 0.005, 1.68, Y_BLUE, 0.004);
    }
    strip("seamBlue", -0.92, 0.92, 1.67, 1.68, 0.004);
    for (const a of [-0.53, 0.53]) {
      m.rod("frameGrey", on(a - 0.18, 1.89, 0.05), on(a + 0.18, 1.89, 0.05), 0.013, 5);
      for (const b of [-0.18, 0.18]) m.rod("frameGrey", on(a + b, 1.9, 0), on(a + b, 1.89, 0.05), 0.013, 4, false);
    }
    // the jumper socket in its dark pocket in the chin
    strip("openings", -0.73, -0.45, 1.475, 1.65, 0.006);
    m.slab("frameGrey", ngon(10, 0.085, 0, 0, 0).map(([p, q]): Vec3 => on(-0.59 + p, 1.55 + q, 0.07)), [-e * 0.08, 0, 0]);
    // the blue plaque beside the headlight with its tricolour ribbon; the flag on the other side
    strip("plaque", 0.33, 0.73, 2.4, 2.5, 0.006);
    strip("plaque", 0.33, 0.73, 2.5, 2.67, 0.006);
    for (const [mat, y] of [["flagSaffron", 2.615], ["irWhite", 2.595], ["flagGreen", 2.575]] as Array<[string, number]>)
      poly(m, mat, [on(0.47, y, 0.011), on(0.57, y + 0.012, 0.011), on(0.68, y - 0.004, 0.011), on(0.68, y + 0.012, 0.011), on(0.57, y + 0.028, 0.011), on(0.47, y + 0.016, 0.011)], front);
    strip("irWhite", 0.37, 0.69, 2.43, 2.445, 0.011);
    strip("irWhite", 0.37, 0.6, 2.47, 2.485, 0.011);
    strip("flagGreen", -0.77, -0.33, 2.44, 2.5, 0.006);
    strip("flagGreen", -0.77, -0.33, 2.5, 2.545, 0.006);
    const wheel = ngon(10, 0.048, 0, 0, 0);
    for (let i = 0; i < 10; i++) {
      const p = wheel[i]!, q = wheel[(i + 1) % 10]!;
      poly(m, "plaque", [on(-0.55 + p[0], 2.6 + p[1], 0.006), on(-0.55 + q[0], 2.6 + q[1], 0.006), on(-0.55 + q[0] * 0.8, 2.6 + q[1] * 0.8, 0.006), on(-0.55 + p[0] * 0.8, 2.6 + p[1] * 0.8, 0.006)], front);
    }
    if (e > 0) for (const [mat, y] of [["flagSaffron", 3.74], ["irWhite", 3.695], ["flagGreen", 3.65]] as Array<[string, number]>) strip(mat, 0.23, 0.45, y, y + 0.045, 0.006);
  });
  m.scope("lettering", () => {
    const text = (t: string, a: number, width: number): void => {
      const w = width / (t.length + 0.28 * (t.length - 1)), tw = strokeWidth(t, w, w * 0.28);
      const pts = strokeText(t, a - tw / 2, 1.965, 0.15, w, w * 0.28, false, 0.026);
      m.facets("irRed", pts.map(([p, q]) => on(p, q, 0.01)), front);
    };
    text("WDP4D", -0.52, 0.6);
    text(l.number, 0.54, 0.47);
  });
  if (e > 0)
    // the air conditioner's box behind the horns
    m.scope("roof box", () => {
      const [x0, x1] = X(1.0, 2.2);
      const q: Ring = [[-0.46, 3.84], [0.46, 3.84], [0.46, 4.09], [-0.46, 4.09]];
      extrude(m, "roofBox", "x", q, [x0, x1]);
      block(m, "castDust", x0 - 0.04, x1 + 0.04, 4.09, 4.12, -0.5, 0.5);
      for (const sd of [-1, 1]) {
        rectZ(m, "openings", sd * 0.464, sd, x0 + 0.2, x0 + 0.55, 3.92, 4.05);
        rectZ(m, "openings", sd * 0.464, sd, x0 + 0.66, x0 + 1.05, 3.92, 4.05);
        for (const a of [0.57]) m.rod("castDust", P(0.95, 3.72, sd * a), P(0.95, 3.94, sd * a), 0.022, 5);
      }
    });
  m.scope("side fittings", () => cabSides(m, l, e, len));
}

/** What the cab's two sides carry: windows, number, the louvre on the face's left. */
function cabSides(m: MeshBuilder, l: Wdp4dLivery, e: number, len: number): void {
  const X = (u0: number, u1: number): [number, number] => sorted(e * (END - u0), e * (END - u1));
  for (const sd of [-1, 1]) {
    const h = CAB_HALF;
    /** The wall leans in a little above the sill of the windows. */
    const z = (y: number, d: number): number => sd * (at(HALF, y) + d);
    const quad = (mat: string, pts: ReadonlyArray<readonly [number, number]>, d: number): void => poly(m, mat, pts.map(([x, y]): Vec3 => [x, y, z(y, d)]), [0, 0, sd]);
    const u1 = len - (e > 0 ? 0.28 : 0.14), u0 = u1 - 1.45;
    m.scope(sd > 0 ? "right" : "left", () => {
      // the sliding window in its pale frame: three panes, the front ones in two planes
      const [x0, x1] = X(u0, u1);
      m.slab("frameGrey", [[x0, 2.5, z(2.5, 0.03)], [x1, 2.5, z(2.5, 0.03)], [x1, 3.36, z(3.36, 0.03)], [x0, 3.36, z(3.36, 0.03)]], [0, 0, -sd * 0.05]);
      const cuts = [0.05, 0.53, 0.97, 1.4];
      for (let i = 0; i < 3; i++) {
        const [a, b] = X(u0 + cuts[i]! + 0.015, u0 + cuts[i + 1]! - 0.015);
        quad("rubber", [[a, 2.55], [b, 2.55], [b, 3.31], [a, 3.31]], 0.034);
        quad("glass", [[a + 0.025, 2.58], [b - 0.025, 2.58], [b - 0.025, 3.28], [a + 0.025, 3.28]], 0.038);
      }
      const [g0, g1] = X(u0 - 0.05, u1 + 0.05);
      block(m, "seamPale", g0, g1, 3.41, 3.43, ...side(sd, h - 0.06, h - 0.012));
      // the corner light ahead of it: glazed on cab 2, plated over on 40555's cab 1
      const tri = (g: number): Array<[number, number]> => ([[u0 - 0.05 - g, 2.53 + g], [u0 - 0.3 + g * 1.6, 2.53 + g], [u0 - 0.3 + g * 1.6, 2.58 + g], [u0 - 0.05 - g, 3.02 - g * 1.6]] as Array<[number, number]>).map(([u, y]) => [e * (END - u), y]);
      quad(e > 0 ? "seamPale" : "rubber", tri(0), 0.005);
      quad(e > 0 ? "irWhite" : "glass", tri(e > 0 ? 0.008 : 0.03), 0.01);
      // the number on a white patch in the band, the class and the shed's line under it
      const xc = e * (END - u0 - 0.7);
      rectZ(m, "irWhite", sd * (h + 0.004), sd, xc - 0.34, xc + 0.34, Y_YEL - 0.005, Y_WHITE + 0.005);
      const num = (t: string, at0: number, y: number, hh: number, w: number, mat: string, d: number): void => {
        const cw = w / (t.length + 0.28 * (t.length - 1));
        m.facets(mat, strokeText(t, -w / 2, y, hh, cw, cw * 0.28, false, hh * 0.15).map(([u, v]): Vec3 => [at0 + sd * u, v, sd * (h + d)]), [0, 0, sd]);
      };
      num(l.number, xc, 2.24, 0.2, 0.6, "irRed", 0.008);
      for (const q of dablyuDiPi4Di(0, 2.105, 0.085, 0.014)) poly(m, "irRed", q.map(([u, v]): Vec3 => [xc + sd * u, v, sd * (h + 0.005)]), [0, 0, sd]);
      num("KJM", xc - e * 0.6, 2.29, 0.085, 0.2, "irRed", 0.005);
      // the builder's plate low by the rear edge
      const [p0, p1] = X(len - 0.24, len - 0.06);
      rectZ(m, "slats", sd * (h + 0.005), sd, p0, p1, 1.9, 2.08);
      for (const y of [1.93, 1.975, 2.02]) rectZ(m, "frameGrey", sd * (h + 0.008), sd, p0 + 0.02, p1 - 0.02, y, y + 0.015);
      // the grab rail at the cab's foot
      const ug = 0.34;
      m.rod("irBlue", [e * (END - ug), 1.79, sd * (h + 0.03)], [e * (END - ug - 0.42), 1.79, sd * (h + 0.03)], 0.013, 5);
      for (const v of [ug, ug + 0.42]) m.rod("irBlue", [e * (END - v), 1.79, sd * (h - 0.01)], [e * (END - v), 1.79, sd * (h + 0.03)], 0.013, 4, false);
      if (sd === e) {
        // the louvre at the front edge, on the face's left alone, in the colours it stands on
        for (let i = 0; i < 9; i++) {
          const y = 1.91 + i * 0.062, [a, b] = X(0.31, 0.5);
          poly(m, y > Y_YEL - 0.02 ? "irYellow" : "irWhite", [[a, y, sd * (h + 0.004)], [b, y, sd * (h + 0.004)], [b, y + 0.04, sd * (h + 0.03)], [a, y + 0.04, sd * (h + 0.03)]], [0, -0.3, sd]);
          poly(m, "slats", [[a, y + 0.04, sd * (h + 0.03)], [b, y + 0.04, sd * (h + 0.03)], [b, y + 0.05, sd * (h + 0.004)], [a, y + 0.05, sd * (h + 0.004)]], [0, 0.3, sd]);
        }
      }
    });
  }
}

// ---------------------------------------------------------------------------
// The hood

type Profile = ReadonlyArray<readonly [number, number]>; // [y, half width], foot to roof edge

const wallAt = (y: number): string => (y < PLINTH ? "plinth" : y < Y_YEL ? "irBlue" : y < Y_WHITE ? "irYellow" : y < Y_TOP ? "irWhite" : "irBlue");

/** A hood section over x0..x1: its walls in the bands, its level roof, an end wall at each x in `caps`; `paints` by profile step overrides the bands. */
function section(m: MeshBuilder, x0: number, x1: number, prof: Profile, caps: readonly number[], paints: Record<string, string> = {}): void {
  for (const sd of [-1, 1])
    for (let i = 1; i < prof.length; i++) {
      const a = prof[i - 1]!, b = prof[i]!;
      const mat = paints[`s${i}`] ?? wallAt((a[0] + b[0]) / 2);
      poly(m, mat, [[x0, a[0], sd * a[1]], [x1, a[0], sd * a[1]], [x1, b[0], sd * b[1]], [x0, b[0], sd * b[1]]], [0, a[1] - b[1] + 1e-3, sd]);
    }
  const t = prof[prof.length - 1]!;
  poly(m, "irBlue", [[x0, t[0], -t[1]], [x1, t[0], -t[1]], [x1, t[0], t[1]], [x0, t[0], t[1]]], [0, 1, 0]);
  for (const x of caps)
    for (let i = 1; i < prof.length; i++) {
      const a = prof[i - 1]!, b = prof[i]!;
      poly(m, wallAt((a[0] + b[0]) / 2), [[x, a[0], -a[1]], [x, a[0], a[1]], [x, b[0], b[1]], [x, b[0], -b[1]]], [x === x0 ? -1 : 1, 0, 0]);
    }
}

/** An upright rib of triangular section on side sd at x, standing `d` proud of the plane |z| = z. */
function ridge(m: MeshBuilder, mat: string, sd: number, x: number, w: number, y0: number, y1: number, z: number, d: number): void {
  for (const k of [-1, 1]) poly(m, mat, [[x + k * w, y0, sd * z], [x, y0, sd * (z + d)], [x, y1, sd * (z + d)], [x + k * w, y1, sd * z]], [k, 0, sd]);
}

const WALL: Profile = [[DECK, HOOD_HALF], [PLINTH, HOOD_HALF], [Y_YEL, HOOD_HALF], [Y_WHITE, HOOD_HALF], [Y_TOP, HOOD_HALF]];

function hood(m: MeshBuilder): void {
  const h = HOOD_HALF;
  const seam = (sd: number, x: number, y0: number, y1: number, w = 0.014): void => rectZ(m, "seamBlue", sd * (h + 0.003), sd, x - w / 2, x + w / 2, y0, y1);
  const line = (sd: number, x0: number, x1: number, y: number): void => rectZ(m, "seamBlue", sd * (h + 0.003), sd, x0, x1, y, y + 0.014);

  m.scope("engine room", () => {
    section(m, RADIATOR.x1 - 0.03, EQUIPMENT.x0 + 0.03, [...WALL, [HOOD_EAVES, h], [HOOD_TOP, HOOD_FLAT]], []);
    for (const sd of [-1, 1])
      m.scope(sd > 0 ? "right doors" : "left doors", () => {
        // the roof's drip edge; the panels' joints, the doors with their latches
        block(m, "irBlue", RADIATOR.x1 + 0.03, EQUIPMENT.x0 - 0.03, HOOD_EAVES - 0.05, HOOD_EAVES, ...side(sd, h - 0.01, h + 0.03));
        for (const x of [-2.93, -0.51, 1.22]) seam(sd, x, PLINTH, HOOD_EAVES - 0.05, 0.03);
        for (const x of [-4.44, -3.98, -3.48, -2.34, -1.75, -1.14, 0.11, 0.72, 1.76, 2.31, 2.85]) for (const [y0, y1] of [[PLINTH + 0.03, Y_YEL], [Y_TOP, 3.45]] as Array<[number, number]>) seam(sd, x, y0, y1);
        for (const [x0, x1] of [[-2.9, -0.54], [-0.48, 1.19], [1.25, 2.85]] as Array<[number, number]>) line(sd, x0, x1, 3.45);
        for (const x of [-4.82, -3.55, -2.2, -1.9, -1.25, -1.01, -0.02, 0.25, 0.84, 1.64, 1.89, 2.46])
          for (const y of [2.0, 3.28]) { rectZ(m, "openings", sd * (h + 0.005), sd, x - 0.022, x + 0.022, y, y + 0.09); rectZ(m, "frameGrey", sd * (h + 0.009), sd, x - 0.007, x + 0.007, y + 0.01, y + 0.08); }
        // the door at the equipment room's end
        for (const x of [3.3, 3.75]) seam(sd, x, PLINTH + 0.05, 3.4, 0.022);
        line(sd, 3.3, 3.75, 3.4);
        // the dark slot by the joint, the grating high behind the radiators, the plates
        rectZ(m, "openings", sd * (h + 0.005), sd, -3.24, -2.98, PLINTH + 0.03, 2.63);
        rectZ(m, "seamBlue", sd * (h + 0.005), sd, -4.72, -3.93, 3.0, 3.45);
        for (let i = 0; i < 6; i++) rectZ(m, "irBlue", sd * (h + 0.009), sd, -4.69, -3.96, 3.03 + i * 0.07, 3.055 + i * 0.07);
        rectZ(m, "irWhite", sd * (h + 0.006), sd, 2.98, 3.18, 2.95, 3.25);
        for (const y of [2.99, 3.07, 3.15]) rectZ(m, "irRed", sd * (h + 0.009), sd, 3.01, 3.15, y, y + 0.04);
        rectZ(m, "irWhite", sd * (h + 0.006), sd, -3.93, -3.75, 2.86, 2.94);
      });
    // the lifting lugs along the eaves
    for (const x of [-4.82, -2.94, 1.22, 3.79]) for (const sd of [-1, 1]) m.slab("irBlue", [[x - 0.07, 3.54, sd * (h + 0.06)], [x + 0.07, 3.54, sd * (h + 0.06)], [x + 0.05, 3.68, sd * (h + 0.06)], [x - 0.05, 3.68, sd * (h + 0.06)]], [0, 0, -sd * 0.05]);
    // the raised stack over the turbocharger and the roof's hatches
    m.scope("exhaust", () => {
      block(m, "irFrame", -2.91, -2.25, HOOD_TOP - 0.02, 4.1, -0.36, 0.36);
      poly(m, "openings", [[-2.79, 4.104, -0.22], [-2.36, 4.104, -0.22], [-2.36, 4.104, 0.22], [-2.79, 4.104, 0.22]], [0, 1, 0]);
      m.emit("smoke", [-2.58, 4.11, 0], 0.2);
    });
    for (const x of [-1.25, 0.33, 2.11]) block(m, "irBlue", x - 0.6, x + 0.6, HOOD_TOP - 0.01, HOOD_TOP + 0.03, -0.34, 0.34);
    for (const x of [-0.51, 1.22]) block(m, "seamBlue", x - 0.02, x + 0.02, HOOD_TOP - 0.01, HOOD_TOP + 0.015, -0.4, 0.4);
  });

  const overhang = (r: typeof RADIATOR): Profile => [...WALL, [r.foot, h], [r.y0, r.half - 0.03], [r.y1, r.half], [r.top, r.flat]];
  m.scope("radiators", () => {
    const r = RADIATOR;
    section(m, r.x0, r.x1, overhang(r), [r.x1], { s8: "radMesh" });
    for (const sd of [-1, 1]) {
      // the corrugated mesh: its ribs across the roof's slope, the painted strip by the cab
      const on = (x: number, t: number, d: number): Vec3 => [x, r.y1 + (r.top - r.y1) * t + d, sd * (r.half + (r.flat - r.half) * t)];
      poly(m, "irBlue", [on(r.x0, 0, 0.006), on(r.x0 + 0.35, 0, 0.006), on(r.x0 + 0.35, 1, 0.006), on(r.x0, 1, 0.006)], [0, 1, 0]);
      for (let i = 0; i < 26; i++) { const x = r.x0 + 0.45 + i * 0.104; poly(m, "slats", [on(x, 0.03, 0.006), on(x + 0.03, 0.03, 0.006), on(x + 0.03, 0.97, 0.006), on(x, 0.97, 0.006)], [0, 1, 0]); }
      m.scope(sd > 0 ? "right grilles" : "left grilles", () => {
        for (const [x0, x1] of [[-7.89, -7.21], [-7.18, -6.48], [-6.34, -5.66], [-5.62, -4.96]] as Array<[number, number]>) {
          block(m, "radGrille", x0, x1, 1.72, 2.56, ...side(sd, h - 0.01, h + 0.035));
          for (let k = 0; k < 9; k++) { const x = x0 + 0.04 + ((x1 - x0 - 0.08) * (k + 0.5)) / 9; ridge(m, "radSlat", sd, x, 0.022, 1.74, 2.54, h + 0.036, 0.028); }
        }
      });
      // the doors above them, the soffit's panels
      for (const x of [-7.19, -6.3, -5.61]) seam(sd, x, Y_TOP, r.foot - 0.01);
      const sof = (x0: number, x1: number, t0: number, t1: number): void => {
        const q = (t: number): [number, number] => [r.foot + (r.y0 - r.foot) * t, h + (r.half - 0.03 - h) * t];
        const a = q(t0), b = q(t1);
        poly(m, "seamBlue", [[x0, a[0] - 0.006, sd * a[1]], [x1, a[0] - 0.006, sd * a[1]], [x1, b[0] - 0.006, sd * b[1]], [x0, b[0] - 0.006, sd * b[1]]], [0, -1, sd]);
      };
      for (const x of [-7.59, -6.55, -5.51]) sof(x - 0.45, x + 0.45, 0.15, 0.85);
    }
  });
  m.scope("equipment room", () => {
    const r = EQUIPMENT;
    section(m, r.x0, r.x1, overhang(r), [r.x0]);
    for (const sd of [-1, 1]) {
      const q = (t: number): [number, number] => [r.foot + (r.y0 - r.foot) * t, h + (r.half - 0.03 - h) * t];
      const sof = (mat: string, x0: number, x1: number, t0: number, t1: number, d: number): void => {
        const a = q(t0), b = q(t1);
        poly(m, mat, [[x0, a[0] - d, sd * a[1]], [x1, a[0] - d, sd * a[1]], [x1, b[0] - d, sd * b[1]], [x0, b[0] - d, sd * b[1]]], [0, -1, sd]);
      };
      m.scope(sd > 0 ? "right intakes" : "left intakes", () => {
        // four dark intakes in the sloping soffit
        for (const [x0, x1] of [[4.05, 4.8], [4.9, 5.68], [5.77, 6.59], [6.68, 7.5]] as Array<[number, number]>) {
          sof("openings", x0, x1, 0.12, 0.92, 0.007);
          for (const t of [0.3, 0.5, 0.7]) sof("slats", x0 + 0.02, x1 - 0.02, t, t + 0.05, 0.012);
        }
      });
      // the tall ribbed filter case standing out from the wall at the engine room's end
      m.scope(sd > 0 ? "right filters" : "left filters", () => {
        const tall = (x0: number, x1: number, y1: number, out: number, n: number): void => {
          block(m, "filterCase", x0, x1, 1.72, y1, ...side(sd, h - 0.01, h + out));
          for (let k = 0; k < n; k++) { const x = x0 + 0.03 + ((x1 - x0 - 0.06) * (k + 0.5)) / n; ridge(m, "filterSlat", sd, x, 0.025, 1.75, y1 - 0.03, h + out + 0.001, 0.03); }
        };
        if (sd > 0) tall(3.93, 4.78, 2.98, 0.16, 10);
        else {
          tall(4.29, 4.69, 2.98, 0.1, 5);
          // the left side's blue duct down from the eaves
          m.slab("irBlue", [[3.62, 2.62, -(h + 0.36)], [4.05, 2.62, -(h + 0.36)], [4.05, 3.3, -(h + 0.36)], [3.62, 3.3, -(h + 0.36)]], [0, 0, 0.37]);
          m.slab("irBlue", [[3.62, 3.3, -(h + 0.36)], [4.05, 3.3, -(h + 0.36)], [4.05, 3.6, -(h + 0.06)], [3.62, 3.6, -(h + 0.06)]], [0, -0.02, 0.05]);
        }
        tall(4.9, 5.26, 2.42, 0.06, 4);
        tall(6.22, 6.57, 2.42, 0.06, 4);
      });
      // the doors between the filters
      for (const x of [5.32, 5.73, 6.15, 6.63, 7.26]) seam(sd, x, PLINTH + 0.03, 2.9);
      line(sd, 5.32, 6.15, 2.88);
      for (const x of [5.66, 5.81]) rectZ(m, "openings", sd * (h + 0.005), sd, x - 0.02, x + 0.02, 2.5, 2.62);
      for (const x of [5.08, 6.39]) { rectZ(m, "irWhite", sd * (h + 0.006), sd, x - 0.09, x + 0.09, 2.74, 2.84); rectZ(m, "drawgear", sd * (h + 0.006), sd, x - 0.18, x + 0.18, 2.58, 2.68); }
    }
    // the two round fans on the roof
    for (const x of [4.39, 5.92])
      m.scope("fan", () => {
        m.prism("beamSteel", ngon(18, 0.6, 0, x, 0), r.top - 0.16, r.top + 0.12);
        poly(m, "openings", ngon(18, 0.54, 0, x, 0).map(([px, pz]): Vec3 => [px, r.top + 0.124, pz]), [0, 1, 0]);
        for (let i = -2; i <= 2; i++) { const w = Math.sqrt(0.54 * 0.54 - i * 0.2 * (i * 0.2)) - 0.02; block(m, "slats", x + i * 0.2 - 0.015, x + i * 0.2 + 0.015, r.top + 0.12, r.top + 0.135, -w, w); }
      });
    block(m, "irBlue", 6.9, 7.5, r.top - 0.01, r.top + 0.05, -0.3, 0.3);
  });
  m.scope("lettering", () => {
    // red letters on a white panel over both bands
    for (const sd of [-1, 1]) rectZ(m, "irWhite", sd * (h + 0.007), sd, sd > 0 ? -1.8 : -2.34, sd > 0 ? 0.35 : 0.77, Y_YEL - 0.006, Y_TOP + 0.006);
    for (const q of devanagariWords([BHARATIYA, RAIL], -0.72, 2.62, 0.34, 0.055, 1.02, 0.5)) poly(m, "irRed", q.map(([u, v]): Vec3 => [u, v, h + 0.012]), [0, 0, 1]);
    const t = "INDIAN RAILWAYS", w = 0.155, tw = strokeWidth(t, w, 0.05);
    m.facets("irRed", strokeText(t, -tw / 2, 2.25, 0.4, w, 0.05, false, 0.045).map(([u, v]): Vec3 => [-0.78 - u, v, -(h + 0.012)]), [0, 0, -1]);
  });
}

// ---------------------------------------------------------------------------
// The distant model

export function buildWdp4dLod(budget = 100): MeshBuilder {
  const cabShell = (e: number): LodShell => {
    const len = e > 0 ? CAB_LEN.front : CAB_LEN.rear, xr = e * (END - len);
    const face = { tip: [[DECK, e * (END - 0.1)], [2.6, e * (END - 0.1)], [EAVES, e * (END - 0.7)]] as const };
    const rear = { tip: [[DECK, xr], [EAVES, xr]] as const };
    const win = sorted(e * (END - len + 0.16), e * (END - len + 1.56));
    return {
      y0: DECK, hw: [[DECK, CAB_HALF], [EAVES, CAB_HALF]], front: e > 0 ? face : rear, rear: e > 0 ? rear : face,
      side: [[DECK, Y_BLUE, "irFoot"], [Y_BLUE, Y_YEL, "irWhite"], [Y_YEL, Y_WHITE, "irYellow"], [Y_WHITE, EAVES, "irWhite"]],
      end: [[DECK, Y_BLUE, "irFoot"], [Y_BLUE, EAVES, "irWhite"]], roof: "irWhite",
      endWindows: [{ u: [-1.19, 1.19] as const, y: [2.77, 3.43] as const, mat: LOD_GLASS, ends: [e], optional: LATE }],
      sideWindows: [{ u: win, y: [2.54, 3.32] as const, mat: LOD_GLASS, optional: LATE }],
    };
  };
  const boxes: LocoBox[] = [
    { name: "frame", mat: "irDark", x: [-BEAM, BEAM], y: [1.05, DECK], w: CAB_HALF },
    { name: "radiator top", mat: "irBlue", x: [RADIATOR.x0, RADIATOR.x1], y: [3.3, RADIATOR.top], w: [RADIATOR.half, 0.9], optional: 40 },
    { name: "equipment top", mat: "irBlue", x: [EQUIPMENT.x0, EQUIPMENT.x1], y: [3.3, EQUIPMENT.top], w: [EQUIPMENT.half, 0.9], optional: 40 },
    { name: "fuel tank", mat: "irFrame", x: [TANK.x0, TANK.x1], y: [TANK.y0, 1.05], w: TANK.half, top: false, optional: 35 },
    ...[-1, 1].map((e): LocoBox => ({ name: "beam", mat: "irFrame", x: e > 0 ? [BEAM - 0.3, BEAM] : [-BEAM, -BEAM + 0.3], y: [0.22, 1.05], w: 1.28, top: false, optional: 30 })),
  ];
  const x0 = -END + CAB_LEN.rear, x1 = END - CAB_LEN.front;
  return locoLod({
    palette: PALETTE,
    shells: [
      {
        y0: DECK, hw: [[DECK, HOOD_HALF], [HOOD_TOP - 0.1, HOOD_HALF]], xc: (x0 + x1) / 2, tip: [[DECK, (x1 - x0) / 2], [HOOD_TOP - 0.1, (x1 - x0) / 2]], ends: [],
        side: [[DECK, Y_YEL, "irBlue"], [Y_YEL, Y_WHITE, "irYellow"], [Y_WHITE, Y_TOP, "irWhite"], [Y_TOP, HOOD_TOP - 0.1, "irBlue"]], roof: "irBlue",
      },
      cabShell(1), cabShell(-1),
    ],
    boxes,
    gear: [-1, 1].map((e) => ({ xc: e * BOGIE.centre, half: 2.6, top: 1.05 })),
  }, budget);
}
