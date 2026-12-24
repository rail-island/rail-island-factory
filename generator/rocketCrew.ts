// The Rocket's crew (rocket.ts): a driver on the engine's footplate and a fireman
// on the tender, in the tailcoats and top hats of the 1829 drawing
// (assets/rocket/photo-stephenson-s-rocket-drawing.jpg).

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Steam } from "./steamParts.ts";

/** Where a crewman stands (source x of his middle, z, the floor's height), which way he faces (+1 forward) and what he does. */
export interface Crew {
  x: number;
  z: number;
  y: number;
  facing: 1 | -1;
  pose: "driver" | "fireman";
  /** Where the driver's left hand rests: the regulator's handle (source x, y, z). */
  hand?: Vec3;
}

/**
 * A crewman of 1829 in a tailcoat and top hat, about 1.8 m tall: the driver with
 * his left hand on the regulator, or the fireman with a shovel in the coke.
 */
export function crewman(t: Steam, c: Crew): void {
  const m = t.m;
  // a point of the figure: `f` metres ahead of his middle, `h` above the floor, `w` to his right
  const P = (f: number, h: number, w: number): Vec3 => [t.X(c.x - c.facing * f), c.y + h, c.z + c.facing * w];
  const box = (mat: string, f0: number, f1: number, h0: number, h1: number, w0: number, w1: number) => {
    const [a, b] = [P(f0, h0, w0), P(f1, h1, w1)];
    m.sweep(mat, "x", [[Math.min(a[2], b[2]), a[1]], [Math.max(a[2], b[2]), a[1]], [Math.max(a[2], b[2]), b[1]], [Math.min(a[2], b[2]), b[1]]], Math.min(a[0], b[0]), [[Math.min(a[2], b[2]), a[1]], [Math.max(a[2], b[2]), a[1]], [Math.max(a[2], b[2]), b[1]], [Math.min(a[2], b[2]), b[1]]], Math.max(a[0], b[0]));
  };
  const limb = (mat: string, a: Vec3, b: Vec3, r: number) => m.rod(mat, a, b, r, 6);
  const driver = c.pose === "driver";
  m.scope(driver ? "driver" : "fireman", () => {
    m.scope("legs", () => {
      for (const w of [-0.09, 0.09]) {
        // the fireman stoops: his knees bent forward
        const knee = driver ? P(0.02, 0.47, w) : P(0.12, 0.45, w);
        limb("trousers", P(0, 0.86, w), knee, 0.068);
        limb("trousers", knee, P(0, 0.08, w), 0.06);
        box("boots", -0.06, 0.14, -0.005, 0.08, w - 0.055, w + 0.055);
      }
    });
    // the torso leans forward over the shovel
    const lean = driver ? 0 : 0.14;
    m.scope("coat", () => {
      m.rod("coat", P(lean * 0.3, 0.84, 0), P(lean, 1.42, 0), 0.2, 4);
      // the tails hanging behind
      box("coat", -0.13, -0.05, 0.5, 0.86, -0.15, 0.15);
      box("shirt", lean + 0.07, lean + 0.115, 1.22, 1.4, -0.06, 0.06);
    });
    const shoulder = (w: number) => P(lean, 1.38, w);
    m.scope("arms", () => {
      if (driver) {
        // the left hand on the regulator ahead of him, the right one at his side
        const h = c.hand ?? [c.x - 0.13, c.y + 0.4, -0.12];
        const hand: Vec3 = [t.X(h[0]), h[1], h[2]];
        const elbow = P(0.2, 1.2, -0.24);
        limb("coat", shoulder(-0.21), elbow, 0.055);
        limb("coat", elbow, hand, 0.05);
        limb("skin", hand, [hand[0] - c.facing * 0.03, hand[1], hand[2]], 0.04);
        limb("coat", shoulder(0.21), P(0.03, 1.08, 0.25), 0.055);
        limb("coat", P(0.03, 1.08, 0.25), P(0.08, 0.86, 0.24), 0.05);
      } else {
        // both hands on the shovel's shaft, its blade down in the coke
        const top = P(0.3, 1.0, 0.0);
        const low = P(0.5, 0.78, 0.04);
        limb("coat", shoulder(-0.21), P(0.22, 1.08, -0.2), 0.055);
        limb("coat", P(0.22, 1.08, -0.2), top, 0.05);
        limb("coat", shoulder(0.21), P(0.36, 1.0, 0.2), 0.055);
        limb("coat", P(0.36, 1.0, 0.2), low, 0.05);
        m.scope("shovel", () => {
          const blade = P(0.82, 0.32, 0.06);
          limb("wood", P(0.24, 1.05, -0.01), blade, 0.02);
          const [bx, by, bz] = blade;
          const e = -c.facing;
          m.slab("steel", [[bx, by + 0.02, bz - 0.13], [bx, by + 0.02, bz + 0.13], [bx + e * 0.28, by - 0.06, bz + 0.12], [bx + e * 0.28, by - 0.06, bz - 0.12]], [0, 0.015, 0]);
        });
      }
    });
    m.scope("head", () => {
      const hx = lean + 0.02;
      limb("skin", P(lean, 1.42, 0), P(hx, 1.5, 0), 0.05);
      const head = P(hx, 1.47, 0);
      m.prism("skin", ngon(8, 0.1, Math.PI / 8, head[0], head[2]), head[1], head[1] + 0.21);
      // sideburns and hair under the hat
      m.cap("hair", ngon(8, 0.104, Math.PI / 8, head[0] + c.facing * 0.01, head[2]), head[1] + 0.13, false);
      m.prism("hair", ngon(8, 0.104, Math.PI / 8, head[0] + c.facing * 0.01, head[2]), head[1] + 0.13, head[1] + 0.2, false);
      m.scope("top hat", () => {
        m.cap("hat", ngon(12, 0.165, 0, head[0], head[2]), head[1] + 0.2, false);
        m.prism("hat", ngon(12, 0.165, 0, head[0], head[2]), head[1] + 0.2, head[1] + 0.22);
        m.prism("hat", ngon(12, 0.105, 0, head[0], head[2]), head[1] + 0.22, head[1] + 0.42);
      });
    });
  });
}
