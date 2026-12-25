// The running gear, the side fittings and the roof of the SNCF BB 9200 (frBb9200.ts), measured with the cameras of
// frBb9200Body.ts (assets/sncf-bb9200), metres over the rail and from the middle:
// - Jacquemin's bogies: pivots at 4.6, axles 1.6 either side, wheels of 1.25 m standing free outside the frame, round
//   axle boxes 1.2 out on their arms, a leaf spring across the middle 0.43 - 0.71 (3.75 - 5.25) under a hanger and a
//   damper, the guard iron ahead of the first wheel, a rod at 0.3 from it past the wheel;
// - the driver's step box under the cab door (5.34 - 5.95, 0.51 - 0.93), the door's rails at 5.33 and 5.945;
// - between the bogies two air tanks (1.9 either way) on the Capitole, equipment boxes on 9274 and 9218;
// - the grilles 0.05 - 3.2, 2.77 - 3.36; ports at 2.07 and 7.12; the number and SNCF about 4.65, 1.5 up;
// - the pantographs: diamonds about 4.53, their knees 2.0 m either way and 0.75 out at 4.05 when folded; the Capitole's
//   single arms hinged at 4.21, the knee toward the middle, the upper arm the longer.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, singleArm, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { liftable } from "./liftable.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { CROWN, LINE, SIDE_X, SILL, W, Y0, bandFront, onWall } from "./frBb9200Body.ts";

export const PIVOT = 4.6;
export const AXLES = [1.6, -1.6];
export const WHEEL_R = 0.625;
const N = 20;
const AY = WHEEL_R * Math.cos(Math.PI / N);

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** A post insulator with one shed. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  const mid = (y0 + y1) / 2;
  m.prism("insulator", ngon(6, 0.045, 0, x, z), y0, y1, false);
  m.loft("insulator", ngon(8, 0.082, 0, x, z), mid - 0.02, ngon(8, 0.05, 0, x, z), mid + 0.025);
}

function bogie(m: MeshBuilder, e: number): void {
  const X = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([x, y]): [number, number] => [e * x, y]);
  const box = (mt: string, x0: number, x1: number, y0: number, y1: number, s: number, a: number, b: number) => block(m, mt, ...pair(e, x0, x1), y0, y1, ...side(s, a, b));
  const xs = AXLES.map((a) => PIVOT + a);
  for (const [i, ax] of xs.entries())
    m.scope("wheelset", () => {
      const x = e * ax, axle = ngon(6, 0.09, 0, x, AY);
      m.sweep("steel", "z", axle, -1.0, axle, 1.0, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "tyre", ngon(N, WHEEL_R, Math.PI / N, x, AY), side(s, 0.675, 0.8));
        surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(16, WHEEL_R * 0.87, 0, x, AY)], 0.005);
        m.scope("axle box", () => {
          sweepZ(m, "bogie", ngon(10, 0.215, 0, x, AY), side(s, 0.81, 1.13));
          sweepZ(m, "bogie", ngon(8, 0.165, 0, x, AY), side(s, 1.12, 1.215));
          surfaceDecal(m, "boxCover", (u, v, d) => [u, v, s * (1.215 + d)], [0, 0, s], [ngon(7, 0.09, 0, x, AY)], 0.005);
        });
      }
      const motor = ngon(8, 0.4, 0, x + e * (i === 0 ? -0.68 : 0.68), AY + 0.06);
      m.sweep("underframe", "z", motor, -0.62, motor, 0.62);
    });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("frame", () => {
        // the solebar over the wheels, deep between them
        const top: Array<readonly [number, number]> = [[7.05, 0.955], [6.55, 0.955], [5.85, 0.955], [5.5, 0.93], [3.7, 0.93], [3.35, 0.955], [2.65, 0.955], [2.2, 0.955]];
        const low: Array<readonly [number, number]> = [[7.05, 0.8], [6.55, 0.83], [5.85, 0.83], [5.5, 0.5], [3.7, 0.5], [3.35, 0.83], [2.65, 0.83], [2.2, 0.8]];
        plate(m, "bogie", X(top), X(low), ...side(s, 0.93, 1.07));
        for (const ax of xs) {
          const k = ax > PIVOT ? -1 : 1;
          // the box's guide arm to the frame, its rubber springs and the straps up to the frame
          sweepZ(m, "bogie", X([[ax, 0.5], [ax + k * 0.78, 0.55], [ax + k * 0.78, 0.7], [ax, 0.76]]), side(s, 0.95, 1.1));
          for (const d of [-0.25, 0.25]) {
            m.rod("spring", [e * (ax + d), 0.62, s * 1.08], [e * (ax + d * 0.9), 0.95, s * 1.08], 0.042, 5, false);
            box("bogie", ax + d - 0.06, ax + d + 0.06, 0.58, 0.66, s, 0.98, 1.14);
          }
          // brake blocks on their hangers, both sides of the wheel
          for (const d of [-0.69, 0.69]) {
            box("bogie", ax + d - 0.05, ax + d + 0.05, 0.42, 0.9, s, 0.68, 0.8);
          }
        }
      });
      m.scope("leaf spring", () => {
        for (let i = 0; i < 6; i++) { const h = 0.78 - i * 0.115; box("leaf", 4.5 - h, 4.5 + h, 0.668 - i * 0.04, 0.7 - i * 0.04, s, 1.2, 1.325); }
        box("bogie", 4.4, 4.6, 0.425, 0.74, s, 1.17, 1.35);
        box("bogie", 3.72, 5.28, 0.7, 0.75, s, 1.05, 1.34);
        // the hangers of the body at both ends, the damper on its bracket
        box("bogie", 3.66, 4.02, 0.72, 0.955, s, 1.06, 1.36);
        box("bogie", 5.08, 5.3, 0.72, 0.955, s, 1.06, 1.34);
        const d = ngon(7, 0.085, 0, s * 1.24, 0.86);
        m.sweep("cylinder", "x", d, e * 4.3, d, e * 4.72);
        const t = ngon(6, 0.05, 0, s * 1.24, 0.86);
        m.sweep("steel", "x", t, e * 4.71, t, e * 5.09);
        box("bogie", 4.24, 4.31, 0.74, 0.95, s, 1.12, 1.33);
      });
      m.scope("brake rod", () => {
        m.rod("bogie", [e * 7.02, 0.31, s * 0.97], [e * 5.42, 0.33, s * 0.97], 0.02, 4);
        m.rod("bogie", [e * 3.8, 0.33, s * 0.97], [e * 2.25, 0.31, s * 0.97], 0.02, 4);
        for (const x of [5.46, 3.76]) box("bogie", x - 0.03, x + 0.03, 0.29, 0.62, s, 0.94, 1.0);
      });
      m.scope("guard iron", () => {
        sweepZ(m, "bogie", X([[7.0, 0.1], [7.06, 0.1], [7.12, 0.5], [7.05, 0.95], [6.94, 0.95], [6.96, 0.5]]), side(s, 0.73, 0.79));
        box("bogie", 6.92, 7.06, 0.28, 0.35, s, 0.78, 1.0);
      });
    });
  m.scope("transoms", () => {
    for (const x of [6.98, 5.42, 3.78, 2.25]) box("bogie", x - 0.07, x + 0.07, 0.64, 0.9, 1, -0.94, 0.95);
    box("bogie", 4.2, 5.0, 0.5, 0.9, 1, -0.95, 0.95);
    box("bogie", 7.0, 7.05, 0.2, 0.25, 1, -0.74, 0.74);
  });
}

export function bb9200Bogies(m: MeshBuilder): void {
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e))); });
}

/** What hangs under the body between and beside the bogies. */
export function bb9200Underframe(m: MeshBuilder, tanks: boolean, mat: string): void {
  m.scope("underframe", () => {
    block(m, "underframe", -2.05, 2.05, 0.6, Y0 + 0.02, -0.8, 0.8);
    for (const e of [-1, 1]) block(m, "underframe", ...pair(e, 7.0, 7.45), 0.62, Y0 + 0.02, -0.62, 0.62);
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        if (tanks) {
          const r = 0.2, y = 0.735, z = s * 1.12, at = (q: number): Ring => ngon(12, q, 0, z, y);
          m.sweep(mat, "x", at(r), -1.8, at(r), 1.8);
          for (const k of [-1, 1]) m.sweep(mat, "x", at(r), k * 1.8, at(r * 0.55), k * 1.9);
          for (const x of [-1.35, 1.35]) { m.sweep("steel", "x", at(r + 0.012), x - 0.03, at(r + 0.012), x + 0.03, false); block(m, "underframe", x - 0.045, x + 0.045, 0.9, Y0 + 0.01, ...side(s, 1.0, 1.24)); }
        } else {
          // the resistor and switch boxes, a small tank behind them
          const c = -s * 0.48;
          block(m, "boxPaint", c - 0.72, c + 0.72, 0.52, Y0 + 0.01, ...side(s, 0.85, 1.3));
          for (const x of [c - 0.28, c + 0.32]) block(m, "groove", x - 0.012, x + 0.012, 0.54, 0.94, ...side(s, 1.29, 1.304));
          for (const x of [c - 0.42, c + 0.1]) block(m, "steel", x - 0.05, x + 0.05, 0.72, 0.9, ...side(s, 1.29, 1.312));
          const t = ngon(10, 0.17, 0, s * 1.08, 0.76), k = s * 1.15;
          m.sweep("underframe", "x", t, k - 0.55, t, k + 0.55);
        }
        for (const e of [-1, 1])
          m.scope(e > 0 ? "front steps" : "rear steps", () => {
            const b = (x0: number, x1: number, y0: number, y1: number, a: number, c: number) => block(m, mat, ...pair(e, x0, x1), y0, y1, ...side(s, a, c));
            b(5.93, 5.955, 0.51, Y0 + 0.01, 1.16, 1.43);
            b(5.335, 5.36, 0.51, Y0 + 0.01, 1.16, 1.43);
            b(5.335, 5.955, 0.51, 0.535, 1.16, 1.44);
            b(5.335, 5.955, 0.51, Y0 + 0.01, 1.15, 1.17);
          });
      });
  });
}

/** The side: grilles, door, rails, ports, the line or band and the lettering, the same after half a turn. */
export function bb9200Sides(m: MeshBuilder, l: { band: string | null; slat: string; sill: string | null; lettering: string; number: string }): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const R = (e: number, x0: number, x1: number, y0: number, y1: number): Ring => { const p = pair(e, x0, x1); return rect(p[0], y0, p[1], y1); };
      if (l.sill) onWall(m, l.sill, s, rect(-7.2, Y0 + 0.004, 7.2, 1.075), 0.003);
      if (l.band) {
        const mt = l.band;
        m.scope("band", () => {
          onWall(m, mt, s, rect(-6.97, 1.615, 6.97, LINE), 0.004);
          // it runs on under the fairing to the headlight, its foot stepped up behind the port
          for (const e of [-1, 1]) bandFront(m, mt, e, s);
          m.scope("edge", () => onWall(m, "body", s, rect(-6.97, LINE, 6.97, LINE + 0.022), 0.012));
        });
      } else m.scope("line", () => onWall(m, "alu", s, rect(-SIDE_X, LINE - 0.018, SIDE_X, LINE + 0.012), 0.012));
      m.scope("grilles", () => {
        for (const e of [-1, 1]) {
          onWall(m, "louvre", s, R(e, 0.05, 3.2, 2.775, 3.355), 0.004);
          for (let i = 0; i < 11; i++) {
            // each slat slopes out toward its foot
            const y = 2.785 + i * 0.0525, [a, b] = pair(e, 0.07, 3.18), z0 = s * (W + 0.004), z1 = s * (W + 0.022);
            m.facets(l.slat, [[a, y, z1], [b, y, z1], [b, y + 0.03, z0], [a, y, z1], [b, y + 0.03, z0], [a, y + 0.03, z0]], [0, 0.3, s]);
            m.facets("louvre", [[a, y, z0], [b, y, z0], [b, y, z1], [a, y, z0], [b, y, z1], [a, y, z1]], [0, -1, 0]);
          }
          for (const x of [0.05, 3.18]) onWall(m, "body", s, R(e, x, x + 0.02, 2.775, 3.355), 0.024);
        }
      });
      for (const e of [-1, 1])
        m.scope(e > 0 ? "front cab door" : "rear cab door", () => {
          for (const x of [5.375, 5.895]) onWall(m, "groove", s, R(e, x - 0.007, x + 0.007, Y0 + 0.01, SILL - 0.035), 0.0055);
          onWall(m, "groove", s, R(e, 5.72, 5.84, 1.86, 1.99), 0.0065);
          onWall(m, "kick", s, R(e, 5.42, 5.85, 1.32, 1.56), 0.008);
          onWall(m, "groove", s, R(e, 5.42, 5.85, 1.14, 1.26), 0.0065);
          block(m, "body", ...pair(e, 5.4, 5.87), 1.125, 1.145, ...side(s, W - 0.01, W + 0.03));
          for (const x of [5.33, 5.945]) {
            const z = s * (W + 0.055), r = 0.017;
            m.rod("rail", [e * x, 0.94, z], [e * x, 2.62, z], r, 6);
            m.rod("rail", [e * x, 2.62, z], [e * (x - 0.05), 2.7, s * W], r, 6, false);
            m.rod("rail", [e * x, 0.94, z], [e * (x - 0.05), 0.87, s * (W - 0.05)], r, 6);
          }
          m.scope("shunter's grip", () => block(m, "body", ...pair(e, 6.1, 6.68), 1.475, 1.5, ...side(s, W - 0.01, W + 0.05)));
          for (const x of [7.117, 2.07]) {
            const at = (r: number): Ring => ngon(10, r, 0, e * x, 1.475), [z0, z1] = side(s, W, W + 0.014);
            m.sweep("body", "z", at(0.112), z0, at(0.112), z1, false);
            onWall(m, "body", s, at(0.112), 0.014);
            onWall(m, "groove", s, at(0.09), 0.0185);
            onWall(m, "body", s, at(0.072), 0.023);
          }
        });
      if (!l.band) m.scope("maker's plate", () => onWall(m, "plateBrown", s, rect(-0.17, 1.44, 0.17, 1.56), 0.012));
      m.scope("lettering", () => {
        const h = 0.185, y = 1.405;
        const write = (text: string, c: number, st: LetterStyle) => {
          const w = wordWidth(text, h, st);
          m.facets(l.lettering, letters(text, c - (s * w) / 2, y, h, s < 0, st).map(([u, v]): Vec3 => [u, v, s * (W + 0.0085)]), [0, 0, s]);
        };
        // the number toward the end on the reader's right, SNCF toward the other
        write(l.number.replace("-", " "), s * 4.66, { weight: 0.14, width: 0.52 });
        write("SNCF", -s * 4.62, { weight: 0.14, width: 0.5, gap: 0.62 });
      });
    });
}

// --- the roof ------------------------------------------------------------------------------------

const PANTO = 4.53, BASE = 4.0, ARM = 1.76, FOOT = 0.26, KNEE_Z = 0.74;

function diamondAt(m: MeshBuilder, xc: number, lift: number): void {
  const h = 0.13 + (RAIL_COLLECTOR_TOP - 0.05 - BASE - 0.13) * lift, reach = FOOT + Math.sqrt(ARM * ARM - (h / 2) * (h / 2)), top = BASE + h, knee = BASE + h / 2;
  m.scope("arms", () => {
    for (const k of [-1, 1]) {
      const x = xc + k * reach;
      m.rod("pantograph", [x, knee, -KNEE_Z], [x, knee, KNEE_Z], 0.034, 7);
      for (const s of [-1, 1]) {
        m.rod("pantograph", [xc + k * FOOT, BASE, s * 0.44], [x, knee, s * 0.62], 0.03, 6, false);
        m.rod("pantograph", [xc + k * FOOT, top, s * 0.34], [x, knee, s * 0.62], 0.021, 6, false);
        m.rod("pantograph", [xc + k * FOOT, top, s * 0.34], [x, knee, -s * 0.5], 0.013, 4, false);
      }
    }
  });
  m.scope("head", () => {
    for (const d of [-0.15, 0.15]) {
      block(m, "carbon", xc + d - 0.032, xc + d + 0.032, top, top + 0.05, -0.6, 0.6);
      for (const s of [-1, 1]) {
        m.rod("pantograph", [xc + d, top + 0.022, s * 0.59], [xc + d, top - 0.01, s * 0.74], 0.018, 5);
        m.rod("pantograph", [xc + d, top - 0.01, s * 0.74], [xc + d, top - 0.12, s * 0.88], 0.018, 5);
      }
    }
    for (const s of [-1, 1]) block(m, "pantograph", xc - FOOT - 0.02, xc + FOOT + 0.02, top - 0.034, top - 0.004, s * 0.34 - 0.018, s * 0.34 + 0.018);
  });
}

function diamonds(m: MeshBuilder): void {
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
      const xc = e * PANTO;
      m.scope("base", () => {
        for (const s of [-1, 1]) block(m, "pantograph", xc - 0.72, xc + 0.72, BASE - 0.055, BASE - 0.005, s * 0.44 - 0.032, s * 0.44 + 0.032);
        for (const k of [-1, 1]) {
          m.rod("pantograph", [xc + k * FOOT, BASE, -0.5], [xc + k * FOOT, BASE, 0.5], 0.036, 6);
          block(m, "pantograph", xc + k * 0.69 - 0.028, xc + k * 0.69 + 0.028, BASE - 0.05, BASE - 0.01, -0.41, 0.41);
          // the raising springs in their curved sleeves
          for (const s of [-1, 1]) m.rod("spring", [xc + k * 0.2, BASE + 0.02, s * 0.14], [xc + k * 0.66, BASE - 0.02, s * 0.14], 0.045, 7);
        }
        m.rod("cylinder", [xc - 0.18, BASE - 0.05, 0], [xc + 0.18, BASE - 0.05, 0], 0.09, 9);
      });
      m.scope("insulators", () => { for (const k of [-1, 1]) for (const s of [-1, 1]) post(m, xc + k * 0.62, s * 0.44, CROWN - 0.02, BASE - 0.054); });
      if (e < 0) liftable(m, "pantograph", (mm, lift) => diamondAt(mm, xc, lift));
      else diamondAt(m, xc, 0);
    });
}

export function bb9200Roof(m: MeshBuilder, single: boolean, mat: string): void {
  m.scope("pantographs", () => {
    if (!single) diamonds(m);
    else
      for (const e of [-1, 1])
        m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
          for (const k of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) post(m, e * 3.72 + k, z, CROWN - 0.02, 4.0);
          singleArm(m, { ownInsulators: true, xc: e * 3.72, roofY: CROWN, baseY: 4.0, h: e, raised: e < 0, lower: 1.3, upper: 1.9 });
        });
  });
  m.scope("roof equipment", () => {
    // the hatches over the machine room, their joints across the roof
    block(m, mat, -2.55, 2.55, CROWN - 0.03, CROWN + 0.035, -0.36, 0.36);
    for (const x of [-1.28, 0, 1.28]) block(m, "groove", x - 0.012, x + 0.012, CROWN + 0.03, CROWN + 0.0365, -0.345, 0.345);
    const y = CROWN + 0.17, end = single ? 2.95 : 3.72;
    for (const x of [-2.2, -0.75, 0.75, 2.2]) post(m, x, 0.24, CROWN + 0.03, y - 0.018);
    m.rod("cylinder", [-end, y, 0.24], [end, y, 0.24], 0.02, 6);
    for (const e of [-1, 1]) {
      if (!single) {
        // the grey case behind each cab and its two horns, one toward either end
        block(m, "boxPaint", ...pair(e, 5.62, 6.2), CROWN - 0.05, CROWN + 0.17, -0.3, 0.3);
        for (const s of [-1, 1]) {
          const z = s * 0.16, q = (r: number): Ring => ngon(8, r, 0, z, CROWN + 0.1);
          m.sweep("cylinder", "x", q(0.035), e * 6.18, q(0.045), e * 6.52);
          m.sweep("cylinder", "x", q(0.045), e * 6.52, q(0.095), e * 6.68);
          m.sweep("groove", "x", q(0.08), e * 6.67, q(0.08), e * 6.684);
        }
        block(m, "cylinder", ...pair(e, 6.42, 6.48), CROWN - 0.06, CROWN + 0.08, -0.2, 0.2);
      } else {
        const q = (r: number): Ring => ngon(10, r, 0, 0, CROWN + 0.02);
        m.sweep("roofPaint", "x", q(0.05), e * 6.3, q(0.06), e * 6.62);
        m.sweep("roofPaint", "x", q(0.06), e * 6.62, q(0.1), e * 6.76);
        m.sweep("groove", "x", q(0.085), e * 6.755, q(0.085), e * 6.764);
        block(m, "roofPaint", ...pair(e, 6.42, 6.5), CROWN - 0.07, CROWN, -0.05, 0.05);
      }
    }
    // the conduits along both shoulders
    for (const s of [-1, 1]) m.rod("steel", [-6.0, 3.742, s * 1.06], [6.0, 3.742, s * 1.06], 0.02, 5);
  });
}
