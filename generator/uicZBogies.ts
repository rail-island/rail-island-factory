// The two bogies photographed under the UIC-Z coaches (uicZCoach.ts), both 2.5 m between the
// axles on 0.9 m wheels: the one with two coil springs side by side in the middle (CD, DB Bpmz
// and WRmz, OBB: photo-obb-bmz-brugg-2018.jpg) and the Fiat one, whose frame drops like a
// gooseneck between the wheels round one wide spring, with a long yaw damper to the skirt (DB
// Avmz, RegioJet: photo-regiojet-vagon-02.jpg, photo-wien-meidling-wagon-bmz.jpg).

import { ngon, type Ring } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import type { Coach } from "./csdCoachParts.ts";
import { sides } from "./csdCoaches.ts";

const R = 0.45;
const AY = R * Math.cos(Math.PI / 24);

/** A coil spring standing at (x, z): a dark core and `n` turns with gaps between them. */
function spring(c: Coach, x: number, z: number, r: number, y0: number, y1: number, n: number): void {
  const p = (y1 - y0) / n;
  c.m.prism("bogie", ngon(6, r * 0.62, 0, x, z), y0, y1, false);
  for (let k = 0; k < n; k++) {
    c.m.prism("spring", ngon(8, r, 0, x, z), y0 + (k + 0.2) * p, y0 + (k + 0.78) * p);
    c.m.cap("spring", ngon(8, r, 0, x, z), y0 + (k + 0.2) * p, false);
  }
}

/** The two wheelsets, each with two brake discs on its axle, and the frame's middle beams. */
function wheels(c: Coach, x: number): void {
  const m = c.m;
  for (const d of [-1.25, 1.25]) m.scope("wheelset", () => c.wheelset(x + d, R));
  m.scope("brake discs", () => {
    for (const d of [-1.25, 1.25])
      for (const z of [-0.36, 0.36]) {
        const disc = ngon(12, 0.29, 0, x + d, AY);
        m.sweep("steel", "z", disc, z - 0.05, disc, z + 0.05);
      }
  });
  m.scope("bolster", () => {
    block(m, "bogie", x - 0.3, x + 0.3, 0.5, 0.86, -0.9, 0.9);
    for (const d of [-0.62, 0.62]) block(m, "bogie", x + d - 0.09, x + d + 0.09, 0.52, 0.68, -0.92, 0.92);
  });
}

/** The axle box: a round housing with its cover and three bolts' plate. */
function axleBox(c: Coach, x: number, s: number, r: number): void {
  const m = c.m;
  const box = ngon(10, r, Math.PI / 10, x, AY);
  m.sweep("bogie", "z", box, s * 0.86, box, s * 1.12);
  const cap = ngon(10, r * 0.62, 0, x, AY);
  m.sweep("underframe", "z", cap, s * 1.12, cap, s * 1.15);
}

/** The bogie with two coil springs side by side on a flat frame, a damper between them. */
export function twinSpringBogie(c: Coach, xc: number): void {
  const m = c.m;
  const x = c.X(xc);
  m.bogie(() => {
    wheels(c, x);
    m.scope("frame", () => {
      for (const s of sides) {
        // the flat side frame high over the wheels, its middle hung lower to carry the springs
        const top: Ring = [[x - 1.62, 0.7], [x + 1.62, 0.7], [x + 1.5, 0.8], [x - 1.5, 0.8]];
        m.sweep("bogie", "z", top, s * 0.84, top, s * 0.97);
        block(m, "bogie", x - 0.62, x + 0.62, 0.24, 0.36, ...side(s, 0.9, 1.16));
        for (const e of [-1, 1]) {
          const ax = x + e * 1.25;
          block(m, "bogie", Math.min(x + e * 0.52, x + e * 0.62), Math.max(x + e * 0.52, x + e * 0.62), 0.36, 0.84, ...side(s, 0.96, 1.12));
          spring(c, x + e * 0.25, s * 1.04, 0.135, 0.36, 0.86, 5);
          axleBox(c, ax, s, 0.17);
          // the axle box's arm to the frame, and its upright spring pot and damper
          const arm: Ring = [[x + e * 0.6, 0.3], [ax - e * 0.12, 0.33], [ax - e * 0.12, 0.47], [x + e * 0.6, 0.42]];
          m.sweep("bogie", "z", arm, s * 0.95, arm, s * 1.08);
          m.rod("steel", [x + e * 0.62, 0.55, s * 1.1], [ax - e * 0.1, 0.55, s * 1.1], 0.022, 6);
          spring(c, ax + e * 0.02, s * 1.0, 0.1, 0.6, 0.74, 2);
          m.rod("steel", [ax + e * 0.24, 0.36, s * 1.08], [ax + e * 0.24, 0.8, s * 1.08], 0.036, 8);
          block(m, "bogie", ax + (e > 0 ? 0.1 : -0.3), ax + (e > 0 ? 0.3 : -0.1), 0.32, 0.4, ...side(s, 0.98, 1.1));
        }
        // the damper leaning between the two springs
        m.rod("steel", [x - 0.05, 0.34, s * 1.14], [x + 0.03, 0.66, s * 1.14], 0.036, 8);
        m.rod("underframe", [x + 0.03, 0.66, s * 1.14], [x + 0.06, 0.86, s * 1.14], 0.05, 8);
      }
    });
  });
}

/** The Fiat bogie: a gooseneck frame, one wide spring nest, an upright and a long yaw damper. */
export function fiatBogie(c: Coach, xc: number): void {
  const m = c.m;
  const x = c.X(xc);
  const inward = xc < c.centre ? 1 : -1; // toward the skirt
  m.bogie(() => {
    wheels(c, x);
    m.scope("frame", () => {
      for (const s of sides) {
        const [z0, z1] = [s * 0.92, s * 1.1];
        const plate = (q: Ring) => m.sweep("bogie", "z", q, z0, q, z1);
        // the dropped middle, and on each side of it the neck up over the axle box
        plate([[x - 0.5, 0.2], [x + 0.5, 0.2], [x + 0.6, 0.33], [x - 0.6, 0.33]]);
        for (const e of [-1, 1]) {
          const ax = x + e * 1.25;
          plate([[x + e * 0.5, 0.2], [x + e * 0.94, 0.52], [x + e * 0.86, 0.68], [x + e * 0.52, 0.33]]);
          plate([[x + e * 0.94, 0.52], [x + e * 1.2, 0.66], [x + e * 1.16, 0.8], [x + e * 0.86, 0.68]]);
          plate([[x + e * 1.2, 0.66], [x + e * 1.62, 0.66], [x + e * 1.58, 0.76], [x + e * 1.16, 0.8]]);
          axleBox(c, ax, s, 0.15);
          // the swing arm from the axle box and the primary spring over it
          const arm: Ring = [[x + e * 0.78, 0.36], [ax - e * 0.1, 0.34], [ax - e * 0.1, 0.5], [x + e * 0.78, 0.48]];
          m.sweep("bogie", "z", arm, s * 0.9, arm, s * 1.06);
          spring(c, ax + e * 0.14, s * 1.0, 0.09, 0.52, 0.66, 2);
        }
        spring(c, x, s * 1.0, 0.24, 0.33, 0.78, 5);
        block(m, "bogie", x - 0.3, x + 0.3, 0.78, 0.86, ...side(s, 0.86, 1.16));
        // the upright damper beside the spring, and the long silver yaw damper toward the skirt
        m.rod("steel", [x - inward * 0.42, 0.4, s * 1.14], [x - inward * 0.42, 0.84, s * 1.14], 0.04, 8);
        const [a, b] = [x + inward * 0.55, x + inward * 1.72];
        m.rod("damper", [a, 0.4, s * 1.17], [a + inward * 0.62, 0.52, s * 1.17], 0.055, 8);
        m.rod("steel", [a + inward * 0.62, 0.52, s * 1.17], [b, 0.62, s * 1.17], 0.03, 8);
        block(m, "underframe", Math.min(b - inward * 0.02, b + inward * 0.12), Math.max(b - inward * 0.02, b + inward * 0.12), 0.54, 0.88, ...side(s, 1.1, 1.24));
      }
    });
  });
}
