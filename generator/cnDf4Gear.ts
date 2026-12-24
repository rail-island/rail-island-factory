// The DF4B's (cnDf4.ts) lower half: under each cab's face the grey apron, the red slotted plough
// and the automatic coupler; between them the DF4 family's three-axle bogies with their
// brackets, the sand and air vessels and the battery and fuel box.
//
// Read through the cameras fitted to DF4B 2480, 1787 and 9221 (cnDf4Cab.ts): apron 1.13 - 0.64 m,
// its rear edge 9.45 m from the middle falling back to 9.58; three slots a side, 0.95 m long and
// 8 cm high, the lower ones nearer the middle; sand vessels 8.3 - 8.95 m, 0.36 - 0.78 m high; the
// box -2.7 .. 2.4 m.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { c, rect, roundRect, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { DF4_FOOT, DF4_Y0, atX, atZ, df4Low, df4Skirt, onCab, paintCab } from "./cnDf4Cab.ts";

/** Half the length over the coupler faces (21.1 m). */
export const DF4_HALF = 10.55;
export const DF4_PIVOT = 6.0;
export const DF4_COUPLER_Y = 0.88;

export const DF4_GEAR_PALETTE: Record<string, MaterialSpec> = {
  hose: c("#2c2e30", 0.85),
  hoseEnd: c("#c4362c", 0.5),
  knuckle: c("#2f3132", 0.65),
  tread: c("#8d9296", 0.6),
};

/** Everything under the face of the +x cab. */
export function df4Front(m: MeshBuilder): void {
  // the green of the body runs on over the apron, a step below the side's edge
  m.scope("foot", () => df4Skirt(m, "paint", onCab, DF4_FOOT, DF4_Y0, atX(9.32, DF4_FOOT), atX(9.3, DF4_FOOT)));
  m.scope("apron", () => {
    df4Skirt(m, "pilotTop", df4Low, 0.63, DF4_FOOT + 0.002, atX(9.6, DF4_FOOT), atX(9.45, DF4_FOOT));
    // the pocket's plate behind the coupler
    block(m, "pilotTop", 10.14, 10.215, 0.98, 1.1, -0.36, 0.36);
    block(m, "gearDark", 10.14, 10.21, 0.66, 0.98, -0.3, 0.3);
  });
  m.scope("plough", () => plough(m));
  m.scope("coupler", () => coupler(m));
  m.scope("brake hose", () => {
    const pipe = (mat: string, pts: readonly Vec3[], r: number): void => { for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, 5); };
    m.rod("hoseEnd", [10.16, 0.86, -0.42], [10.32, 0.82, -0.36], 0.045, 5);
    m.rod("hoseEnd", [10.32, 0.82, -0.36], [10.4, 0.74, -0.31], 0.035, 5);
    pipe("hose", [[10.4, 0.74, -0.31], [10.45, 0.58, -0.25], [10.45, 0.4, -0.2], [10.42, 0.25, -0.17]], 0.03);
    m.rod("hoseEnd", [10.42, 0.25, -0.17], [10.42, 0.17, -0.17], 0.04, 6);
  });
  m.scope("uncoupling rod", () => {
    m.rod("tread", [10.23, 0.9, 0.42], [10.23, 0.9, 1.15], 0.014, 4);
    m.rod("tread", [10.23, 0.9, 1.15], [10.24, 0.62, 1.2], 0.014, 4);
  });
}

function plough(m: MeshBuilder): void {
  df4Skirt(m, "pilot", df4Low, 0.17, 0.632, atZ(1.43), atX(9.72, DF4_FOOT));
  const slots: Ring[] = [];
  for (const [y, a, b] of [[0.525, 0.45, 1.4], [0.395, 0.35, 1.31], [0.265, 0.25, 1.22]] as const)
    for (const g of [-1, 1]) slots.push(roundRect(...side(g, atZ(a), atZ(b)), y, y + 0.08, 0.039, 2));
  paintCab(m, "black", slots, 0.006, df4Low);
  // the tread plates standing out at its foot
  for (const s of [-1, 1]) block(m, "pilot", 9.98, 10.28, 0.2, 0.225, ...side(s, 0.92, 1.45));
}

function coupler(m: MeshBuilder): void {
  const y = DF4_COUPLER_Y, X = DF4_HALF;
  block(m, "knuckle", 10.1, X - 0.25, y - 0.1, y + 0.09, -0.13, 0.13);
  // a chamfered casting with the jaw open to one side and the knuckle in it
  const head: ReadonlyArray<readonly [number, number]> = [[0.36, -0.14], [0.28, -0.2], [0.09, -0.2], [0, -0.13], [0, -0.02], [0.1, 0.02], [0.1, 0.12], [0.28, 0.2], [0.36, 0.14]];
  const ring = head.map(([d, z]): [number, number] => [X - d, -z]);
  m.scope("head", () => {
    m.prism("knuckle", ring, y - 0.17, y + 0.14);
    m.cap("knuckle", ring, y - 0.17, false);
    const k = ngon(6, 0.075, 0, X - 0.085, -0.13);
    m.prism("knuckle", k, y - 0.21, y + 0.18);
    m.cap("knuckle", k, y - 0.21, false);
    m.prism("knuckle", ngon(6, 0.05, 0, X - 0.27, 0), y + 0.14, y + 0.2);
  });
  // the carrier under the shank and the lifting arm over it
  for (const s of [-1, 1]) block(m, "gearDark", 10.2, 10.26, y - 0.24, y + 0.095, ...side(s, 0.2, 0.24));
  block(m, "gearDark", 10.18, 10.28, y - 0.25, y - 0.16, -0.24, 0.24);
  m.rod("tread", [10.23, 0.9 + 0.13, 0.42], [X - 0.27, y + 0.19, 0.02], 0.013, 4);
}

const WHEEL_R = 0.525, AXLES = [-1.8, 0, 1.8];

/** The DF4's three-axle bogie: rod-guided axle boxes, a coil and a link over each, dampers outside. */
function bogie(m: MeshBuilder, xc: number): void {
  const N = 16, ay = WHEEL_R * Math.cos(Math.PI / N);
  m.bogie(() => {
    for (const dx of AXLES)
      m.scope("wheelset", () => {
        const x = xc + dx;
        m.sweep("gearDark", "z", ngon(6, 0.09, 0, x, ay), -0.7, ngon(6, 0.09, 0, x, ay), 0.7, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
          surfaceDecal(m, "wheelDisc", (u, y, d) => [u, y, s * (0.8 + d)], [0, 0, s], [ngon(14, WHEEL_R * 0.88, 0, x, ay) as Ring], 0.005);
          m.scope("axle box", () => {
            sweepZ(m, "gear", ngon(8, 0.2, Math.PI / 8, x, ay), side(s, 0.82, 1.18));
            sweepZ(m, "gearLight", ngon(6, 0.13, Math.PI / 6, x, ay), side(s, 1.17, 1.24));
            sweepZ(m, "gear", [[x - 0.6, ay - 0.2], [x + 0.6, ay - 0.2], [x + 0.6, ay - 0.12], [x - 0.6, ay - 0.12]], side(s, 0.94, 1.14));
          });
        }
      });
    for (const s of [-1, 1]) {
      m.scope("frame", () => {
        sweepZ(m, "gear", [[xc - 2.45, 0.82], [xc + 2.45, 0.82], [xc + 2.45, 1.02], [xc - 2.45, 1.02]], side(s, 0.92, 1.16));
        for (const dx of [-0.9, 0.9]) sweepZ(m, "gear", [[xc + dx - 0.1, 0.42], [xc + dx + 0.1, 0.42], [xc + dx + 0.26, 0.83], [xc + dx - 0.26, 0.83]], side(s, 0.9, 1.08));
      });
      m.scope("springs", () => {
        for (const dx of AXLES) {
          const out = dx === 0 ? s : Math.sign(dx);
          coil(m, "gearLight", xc + dx + out * 0.42, s * 1.06, ay - 0.13, 0.83, 0.135, 2, 6);
          m.rod("gear", [xc + dx - out * 0.5, 0.42, s * 1.08], [xc + dx - out * 0.42, 0.83, s * 1.08], 0.055, 5);
        }
      });
      m.scope("dampers", () => {
        for (const dx of [-1.62, 1.62]) { m.prism("gearDark", ngon(6, 0.07, 0, xc + dx, s * 1.24), 0.62, 1.0); m.cap("gearDark", ngon(6, 0.07, 0, xc + dx, s * 1.24), 0.62, false); }
        for (const dx of [-2.1, 2.1]) sweepZ(m, "gear", ngon(8, 0.13, Math.PI / 8, xc + dx, 0.98), side(s, 1.0, 1.26));
      });
    }
    m.scope("traction motors", () => {
      for (const dx of [-0.9, 0.9]) block(m, "gearDark", xc + dx - 0.07, xc + dx + 0.07, 0.72, 0.99, -0.92, 0.92);
      for (const dx of AXLES) { const q = ngon(6, 0.31, 0, xc + dx + (dx > 0.1 ? -0.55 : 0.55), ay + 0.05); m.sweep("gearDark", "z", q, -0.55, q, 0.55); }
    });
  });
}

/** The bogies and what hangs between and beside them. */
export function df4Underframe(m: MeshBuilder): void {
  const top = DF4_Y0 + 0.04; // the hangers end inside the body
  m.scope("frame", () => { for (const s of [-1, 1]) block(m, "gearDark", -9.2, 9.2, 1.05, DF4_Y0 + 0.02, ...side(s, 0.8, 1.2)); });
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * DF4_PIVOT)); });
  m.scope("bogie brackets", () => {
    // a plate under each side sill at the bogie's middle, a red-rimmed eye in it, an arm hanging to the bogie's link
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const q = (pts: Ring): Ring => pts.map(([x, y]) => [e * x, y]);
        sweepZ(m, "gearLight", q([[5.2, top], [5.42, 0.82], [5.54, 0.64], [5.72, 0.64], [5.86, 0.82], [5.95, 1.0], [6.4, 1.06], [6.4, top]]), side(s, 1.27, 1.45));
        const pl = (x: number, y: number, d: number): Vec3 => [x, y, s * (1.45 + d)];
        surfaceDecal(m, "pilot", pl, [0, 0, s], [ngon(10, 0.09, 0, e * 5.62, 1.03) as Ring], 0.005);
        surfaceDecal(m, "gearDark", pl, [0, 0, s], [ngon(8, 0.055, 0, e * 5.62, 1.03) as Ring], 0.01);
        // the middle axle's coil in its wide seat outside the frame, the link from it to the bracket
        coil(m, "gearLight", e * 6.32, s * 1.3, 0.38, 0.73, 0.15, 2, 6);
        block(m, "gear", ...side(e, 6.06, 6.56), 0.72, 0.795, ...side(s, 1.12, 1.46));
        block(m, "gear", ...side(e, 6.0, 6.52), 0.31, 0.38, ...side(s, 1.12, 1.44));
        m.rod("gearLight", [e * 5.74, 0.76, s * 1.38], [e * 6.1, 0.76, s * 1.38], 0.04, 4);
        // the air bottle beside it
        m.prism("gear", ngon(7, 0.13, 0, e * 7.06, s * 1.32), 0.84, top);
        m.cap("gear", ngon(7, 0.13, 0, e * 7.06, s * 1.32), 0.84, false);
      }
  });
  // an upright vessel: a drum on a shallower dark foot
  const vessel = (x: number, z: number, r: number, y0: number, y1: number, foot: number): void => {
    const ring = (k: number): Ring => ngon(10, r * k, Math.PI / 10, x, z);
    m.loft("gearLight", ring(1), y0, ring(1), y1);
    m.loft("gearDark", ring(0.78), foot, ring(1), y0, false);
    m.cap("gearDark", ring(0.78), foot, false);
  };
  m.scope("sand vessels", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        vessel(e * 8.66, s * 1.2, 0.33, 0.42, 0.78, 0.34);
        // the brake cylinder over it, the pipe down to it
        sweepZ(m, "gearLight", ngon(10, 0.13, 0, e * 9.02, 0.99), side(s, 0.82, 1.42));
        block(m, "gear", ...side(e, 8.28, 8.4), 0.77, top, ...side(s, 1.05, 1.3));
      }
  });
  m.scope("battery and fuel box", () => {
    const [x0, x1] = [-2.68, 2.42], w = 1.42;
    const sec: Ring = [[-1.02, 0.24], [1.02, 0.24], [w, 0.46], [w, 1.03], [-w, 1.03], [-w, 0.46]];
    m.sweep("gearLight", "x", sec, x0, sec, x1);
    for (const s of [-1, 1]) {
      const pl = (x: number, y: number, d: number): Vec3 => [x, y, s * (w + d)];
      const slots: Ring[] = [], lids: Ring[] = [], latches: Ring[] = [];
      for (let i = 0; i < 8; i++) {
        const x = x0 + 0.42 + i * 0.6;
        if (i === 3 || i === 4) lids.push(ngon(8, 0.1, 0, x, 0.62) as Ring);
        else for (const y of [0.62, 0.69, 0.76]) slots.push(rect(x - 0.06, y, x + 0.06, y + 0.026));
        latches.push(rect(x - 0.022, 0.86, x + 0.022, 1.0));
        if (i < 7) slots.push(rect(x + 0.293, 0.48, x + 0.307, 1.0));
      }
      surfaceDecal(m, "gearDark", pl, [0, 0, s], slots, 0.005);
      surfaceDecal(m, "gear", pl, [0, 0, s], lids, 0.005);
      surfaceDecal(m, "gearDark", pl, [0, 0, s], latches, 0.005);
    }
  });
  m.scope("air vessels", () => {
    for (const s of [-1, 1]) {
      for (const x of [3.5, -3.5]) {
        vessel(x, s * 0.98, 0.45, 0.5, 0.88, 0.36);
        block(m, "gearDark", x - 0.15, x + 0.15, 0.87, top, ...side(s, 0.82, 1.04));
      }
      // the lying main reservoir's end beside the box
      sweepZ(m, "gear", ngon(10, 0.3, 0, -2.98, 0.72), side(s, 0.2, 1.3));
      sweepZ(m, "gearLight", ngon(8, 0.09, 0, 4.0, 1.02), side(s, 0.82, 1.36));
    }
  });
  m.scope("steps", () => {
    // the foot iron under the room door
    for (const s of [-1, 1]) {
      for (const x of [-0.36, 0.24]) block(m, "tread", x - 0.02, x + 0.02, 1.06, top, ...side(s, 1.46, 1.58));
      block(m, "tread", -0.38, 0.26, 1.04, 1.06, ...side(s, 1.46, 1.58));
    }
  });
}
