// The Golden Spike 4-4-0s' cab, and the brass along the boiler up to it (american440.ts): handrails,
// pump, pipes, the running boards' edges. Source x, as there.

import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { arch, at, BOARD, CAB, cutRect, endFace, fan, hexa, letter, outline, oval, paint, piercedWall, radiusAt, rectPts, sideFace, turnX, turnY, type Engine } from "./american440Parts.ts";

/** A chain of round bars through points. */
export function run(t: Steam, mat: string, pts: readonly Vec3[], r: number, n = 6): void {
  for (let i = 0; i + 1 < pts.length; i++) t.m.rod(mat, pts[i]!, pts[i + 1]!, r, n);
}

/** The brass handrails on turned columns, the running boards' brass edges, the pipes, pump and valves on the boiler's sides. */
export function fittings(t: Steam, e: Engine): void {
  const m = t.m;
  const jupiter = e.livery === "jupiter";
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const z = s * (jupiter ? 0.53 : 0.57);
      const y = jupiter ? 2.64 : 2.68;
      run(t, "brass", jupiter
        ? [at(t, 2.98, y, z), at(t, 6.3, y, z), at(t, 6.95, y + 0.07, z), at(t, 8.3, y + 0.07, z)]
        : [at(t, 1.5, y, z), at(t, 8.3, y, z)], 0.02, 7);
      if (!jupiter) m.rod("brass", at(t, 1.5, y, z), at(t, 1.5, y, 0), 0.02, 7);
      for (const x of jupiter ? [3.2, 4.3, 5.1, 7.0] : [3.0, 4.6, 6.5]) {
        const foot = e.y + Math.sqrt(Math.max(0.01, (x < e.sb[1] ? e.sr : radiusAt(e, x)) ** 2 - z * z)) - 0.05;
        const top = x > 6.9 ? y + 0.07 : y;
        turnY(t, x, z, [[foot, 0.036, "brass"], [foot + 0.1, 0.022, "brass"], [top - 0.07, 0.018, "brass"], [top - 0.02, 0.035, "brass"], [top + 0.03, 0.032, "brass"], [top + 0.07, 0.014, "brass"], [top + 0.12, 0, "brass"]], 6);
      }
      turnX(t, z, y, [[jupiter ? 3.02 : 1.54, 0, "brass"], [jupiter ? 3.0 : 1.5, 0.036, "brass"], [jupiter ? 2.96 : 1.46, 0.03, "brass"], [jupiter ? 2.94 : 1.44, 0, "brass"]], 6);
    }
  });
  m.scope("boiler fittings", () => {
    for (const s of [-1, 1]) {
      if (jupiter) {
        // the check valve's brass drum, its feed pipe back and down to the pump beside the driver
        turnX(t, s * 0.72, 1.77, [[4.12, 0, "brass"], [4.1, 0.08, "brass"], [3.82, 0.085, "brass"], [3.8, 0.135, "brass"], [3.72, 0.135, "brass"], [3.7, 0.08, "brass"], [3.68, 0.045, "brass"], [3.64, 0, "brass"]], 10);
        run(t, "brass", [at(t, 4.0, 1.64, s * 0.84), at(t, 4.95, 1.62, s * 1.0), at(t, 5.1, 1.56, s * 1.13), at(t, 5.1, 1.36, s * 1.13)], 0.024);
        turnY(t, 5.1, s * 1.13, [[0.45, 0, "brass"], [0.47, 0.05, "brass"], [0.52, 0.075, "brass"], [0.6, 0.06, "brass"], [0.64, 0.035, "brass"], [0.98, 0.035, "brass"], [1.02, 0.06, "brass"], [1.14, 0.06, "brass"], [1.17, 0.035, "brass"], [1.2, 0.07, "brass"], [1.28, 0.075, "brass"], [1.34, 0.045, "brass"], [1.4, 0.03, "brass"]], 8);
        run(t, "brass", [at(t, 5.1, 0.52, s * 1.1), at(t, 5.45, 0.5, s * 0.64), at(t, 9.4, 0.44, s * 0.64)], 0.026);
        // the sand pipe down ahead of the driver
        run(t, "brass", [at(t, e.sand, 2.45, s * 0.4), at(t, e.sand - 0.08, 2.2, s * 0.62), at(t, e.sand - 0.12, 1.8, s * 0.7)], 0.018, 5);
      } else {
        // the tallow cup on its bent pipe, the injector's pipework, the maroon sand pipe
        turnY(t, 4.15, s * 0.86, [[1.5, 0.02, "brass"], [1.74, 0.025, "brass"], [1.77, 0.09, "brass"], [1.8, 0.07, "brass"], [1.82, 0.085, "brass"], [2.02, 0.085, "brass"], [2.04, 0.1, "brass"], [2.07, 0.08, "brass"], [2.13, 0.04, "brass"], [2.18, 0.015, "brass"], [2.22, 0, "brass"]], 9);
        run(t, "turned", [at(t, 3.15, 2.1, s * 0.66), at(t, 3.15, 1.78, s * 0.69), at(t, 3.34, 1.7, s * 0.66)], 0.014, 4);
        run(t, "livery", [at(t, e.sand + 0.1, 2.5, s * 0.4), at(t, e.sand + 0.12, 2.22, s * 0.6), at(t, e.sand + 0.14, 1.84, s * 0.68)], 0.022, 5);
        run(t, "brass", [at(t, 7.72, 1.72, s * 1.0), at(t, 7.72, 1.34, s * 1.0), at(t, 7.68, 1.16, s * 0.6)], 0.024);
        turnY(t, 7.72, s * 1.0, [[1.34, 0, "turned"], [1.35, 0.07, "turned"], [1.52, 0.085, "turned"], [1.58, 0.04, "turned"], [1.6, 0, "turned"]], 7);
        m.rod("black", at(t, 5.2, 1.75, s * 0.9), at(t, 4.9, 1.1, s * 1.14), 0.025, 5);
      }
      // the reversing rod along the barrel to the cab
      if (s > 0) m.rod("smokebox", at(t, jupiter ? 4.2 : 4.9, 1.86, jupiter ? 0.66 : 0.7), at(t, 8.3, 2.36, jupiter ? 0.68 : 0.74), 0.016, 5);
    }
  });
  m.scope("board edge", () => {
    for (const s of [-1, 1]) {
      const edge = (xa: number, ya: number, xb: number, yb: number) => hexa(m, "brass", [at(t, xa, ya - 0.045, s * 1.245), at(t, xa, ya + 0.022, s * 1.245), at(t, xb, yb + 0.022, s * 1.245), at(t, xb, yb - 0.045, s * 1.245)],
        [at(t, xa, ya - 0.045, s * 1.275), at(t, xa, ya + 0.022, s * 1.275), at(t, xb, yb + 0.022, s * 1.275), at(t, xb, yb - 0.045, s * 1.275)]);
      edge(e.board - 0.02, BOARD[0], 7.4, BOARD[0]);
      edge(7.4, BOARD[0], 7.55, BOARD[1]);
      edge(7.55, BOARD[1], 10.5, BOARD[1]);
    }
  });
  // the bar frames ahead of the drivers, open to the truck, and the cylinders' tie
  m.scope("frames", () => { for (const s of [-1, 1]) t.sideBox("frame", s, 1.6, 5.7, 0.84, 1.02, 0.5, 0.585); });
  m.scope("frame ties", () => { t.box("frame", 5.0, 5.12, 0.7, 1.6, -0.6, 0.6); t.box("frame", 4.55, 4.63, 0.9, 1.5, -0.95, 0.95); });
  m.scope("drawbar", () => {
    t.box("black", 9.9, 10.7, 0.82, 0.98, -0.12, 0.12);
    t.box("black", 10.0, 10.2, 0.72, 1.76, -0.95, 0.95);
  });
}
// --- cab -------------------------------------------------------------------------------------

/** The cab: thin walls round real openings. Jupiter's has one wide window with its sash slid forward over the JUPITER board; No. 119's two narrow arched lights, and an arch beside the boiler. */
export function cab(t: Steam, e: Engine): void {
  const m = t.m;
  const jupiter = e.livery === "jupiter";
  const { x0, x1, half, floor, eave } = CAB;
  const wall = 0.05;
  m.scope("cab", () => {
    for (const s of [-1, 1]) {
      const f = sideFace(t, s, half);
      m.scope("side wall", () => {
        if (jupiter) {
          const hole = cutRect(x0 + 0.14, x1 - 0.13, 2.29, 2.94, 0.07);
          piercedWall(m, "cabPaint", f, [x0, x1, floor, eave], hole, wall, "cabInside");
          outline(m, "lining", f, cutRect(x0 + 0.035, x1 - 0.03, 2.215, 3.005, 0.05), 0.01, 0.005);
          outline(m, "trim", f, cutRect(x0 + 0.06, x1 - 0.05, 2.235, 2.99, 0.06), 0.065, 0.01);
          // the sash slid to the front half, its glass
          const [a, b] = [x0 + 0.13, x0 + 0.76];
          piercedWall(m, "trim", { ...f, at: (u, v, off) => f.at(u, v, off - 0.018) }, [a, b, 2.28, 2.95], rectPts(a + 0.07, b - 0.06, 2.345, 2.885), 0.02);
          fan(m, "sash", rectPts(a + 0.06, b - 0.05, 2.335, 2.895).map(([u, v]) => f.at(u, v, -0.026)), f.n);
          fan(m, "sash", rectPts(a + 0.06, b - 0.05, 2.335, 2.895).map(([u, v]) => f.at(u, v, -0.03)), [0, 0, -s]);
          // the arm rest
          t.sideBox("smokebox", s, b + 0.05, x1 - 0.14, 2.28, 2.31, half - 0.02, half + 0.05);
          // the name board
          const [n0, n1] = [x0 + 0.1, x1 - 0.1];
          paint(m, "lining", f, cutRect(n0, n1, 1.865, 2.19, 0.13), 0.004);
          paint(m, "trim", f, cutRect(n0 + 0.01, n1 - 0.01, 1.875, 2.18, 0.125), 0.008);
          paint(m, "lining", f, cutRect(n0 + 0.055, n1 - 0.055, 1.92, 2.135, 0.1), 0.012);
          paint(m, "plate", f, cutRect(n0 + 0.065, n1 - 0.065, 1.93, 2.125, 0.095), 0.016);
          letter(m, f, (n0 + n1) / 2, 1.965, "JUPITER", 0.125, 0.02, "plateText", 0.85, 0.17);
          return;
        }
        // two bays, each its arched light; the forward one glazed
        const mid = (x0 + x1) / 2;
        for (const [a, b, glazed] of [[x0, mid, true], [mid, x1, false]] as const) {
          const hole = arch(a + 0.13, b - 0.12, 2.28, 2.7, 0.24);
          piercedWall(m, "cabPaint", f, [a, b, 2.2, eave], hole, wall, "cabInside");
          const c = (a + b) / 2;
          const ring = arch(a + 0.07, b - 0.06, 2.24, 2.7, 0.29);
          outline(m, "trim", f, ring, 0.05, 0.008);
          if (glazed) {
            fan(m, "sash", arch(a + 0.12, b - 0.11, 2.27, 2.7, 0.25).map(([u, v]) => f.at(u, v, -0.03)), f.n);
            fan(m, "sash", arch(a + 0.12, b - 0.11, 2.27, 2.7, 0.25).map(([u, v]) => f.at(u, v, -0.034)), [0, 0, -s]);
            t.sideBox("trim", s, c - 0.016, c + 0.016, 2.28, 2.93, half - 0.029, half - 0.012);
          }
        }
        t.sideBox("trim", s, x0, x1, floor, 2.2, half - wall, half);
        t.sideBox("brass", s, x0 + 0.02, x1 - 0.02, 2.19, 2.24, half - 0.01, half + 0.03);
        // the number on its vermilion board
        paint(m, "lining", f, cutRect(x0 + 0.25, x1 - 0.25, 1.89, 2.13, 0.05), 0.004);
        paint(m, "panel", f, cutRect(x0 + 0.265, x1 - 0.265, 1.905, 2.115, 0.045), 0.008);
        letter(m, f, mid, 1.945, e.number, 0.13, 0.012, "plateText", 0.7, 0.18);
        for (const u of [x0 + 0.45, x1 - 0.45]) paint(m, "lining", f, [[u - 0.12, 2.01], [u, 1.965], [u + 0.12, 2.01], [u, 2.055]], 0.012);
      });
      m.scope("front wall", () => {
        // beside the boiler: a doorway onto the running board
        const g = endFace(t, 1, x0);
        const [z0, z1] = [s * (half - wall), s * 0.56];
        const u: Pt = z0 < z1 ? [z0, z1] : [z1, z0];
        if (jupiter) {
          const hole = rectPts(Math.min(s * 0.68, s * 1.09), Math.max(s * 0.68, s * 1.09), 2.02, 2.95);
          piercedWall(m, "cabPaint", g, [u[0], u[1], floor, eave], hole, wall, "cabInside");
          // its green door standing open against the boiler
          m.slab("door", [at(t, x0 - 0.002, 2.03, s * 0.7), at(t, x0 - 0.36, 2.03, s * 0.78), at(t, x0 - 0.36, 2.94, s * 0.78), at(t, x0 - 0.002, 2.94, s * 0.7)], [0, 0, -s * 0.025]);
        } else {
          const hole = arch(Math.min(s * 0.64, s * 1.1), Math.max(s * 0.64, s * 1.1), 2.24, 2.68, 0.25);
          piercedWall(m, "cabPaint", g, [u[0], u[1], floor, eave], hole, wall, "cabInside");
          paint(m, "trim", g, oval(s * 0.88, 2.03, 0.2, 0.12, 10), 0.004);
          paint(m, "livery", g, oval(s * 0.88, 2.03, 0.18, 0.1, 10), 0.008);
        }
        // the light over the boiler, in its frame
        const [a, b] = [Math.min(s * 0.56, 0), Math.max(s * 0.56, 0)];
        const low = jupiter ? 2.5 : 2.58;
        const [p, q] = [Math.min(s * 0.5, s * 0.16), Math.max(s * 0.5, s * 0.16)];
        const light = jupiter ? rectPts(p, q, 2.68, 2.94) : arch(p, q, 2.74, 2.82, 0.12);
        piercedWall(m, "cabPaint", g, [a, b, low, eave], light, wall, "cabInside");
        outline(m, "trim", g, jupiter ? rectPts(p - 0.035, q + 0.035, 2.645, 2.975) : arch(p - 0.035, q + 0.035, 2.705, 2.82, 0.155), 0.03, 0.006);
      });
      m.scope("rear", () => {
        // the wings either side of the gangway: an oval light on Jupiter's, plain posts on No. 119's
        const g = endFace(t, -1, x1);
        const [a, b] = jupiter ? [0.7, half - wall] : [0.98, half - wall];
        const z: Pt = s > 0 ? [a, b] : [-b, -a];
        if (jupiter) {
          const c = (z[0] + z[1]) / 2;
          piercedWall(m, "cabPaint", g, [z[0], z[1], floor, eave], oval(c, 2.66, 0.13, 0.22, 10), wall, "cabInside");
          outline(m, "trim", g, oval(c, 2.66, 0.17, 0.26, 10), 0.04, 0.006);
        } else t.sideBox("cabPaint", s, x1 - wall, x1 - 0.004, floor, eave, a, b);
        // the curved bracket under the roof's overhang
        const pts: Pt[] = [[x1 - 0.001, 2.55], [x1 - 0.001, eave], [x1 + 0.44, eave]];
        for (let k = 1; k <= 3; k++) { const w = (k * Math.PI) / 8; pts.push([x1 + 0.44 - 0.42 * Math.sin(w), eave - 0.02 - 0.44 * (1 - Math.cos(w))]); }
        for (let k = 2; k + 1 < pts.length; k++) m.slab("cabPaint", [pts[1]!, pts[k]!, pts[k + 1]!].map(([u, v]) => at(t, u, v, s * (half - 0.005))), [0, 0, -s * 0.03]);
        m.slab("cabPaint", [pts[1]!, pts[5]!, pts[0]!].map(([u, v]) => at(t, u, v, s * (half - 0.005))), [0, 0, -s * 0.03]);
        // the apron and step behind the rear driver
        m.slab(jupiter ? "cabPaint" : "black", ([[9.98, 1.76], [10.46, 1.76], [10.4, 1.5], [10.28, 1.24], [10.26, 0.98], [10.0, 0.98]] as Pt[]).map(([u, v]) => at(t, u, v, s * 1.16)), [0, 0, -s * 0.03]);
        t.sideBox("wood", s, 9.96, 10.42, 0.94, 0.98, 0.96, 1.24);
        m.rod("brass", at(t, x1 + 0.03, 1.95, s * (half + 0.03)), at(t, x1 + 0.03, 2.3, s * (half + 0.03)), 0.012, 5);
      });
    }
    m.scope("roof", () => {
      // a cornice flaring from the wall to the eaves under a low crown
      const [a, b] = [x0 - 0.16, x1 + 0.66];
      const sec: Pt[] = jupiter
        ? [[1.17, 3.0], [1.27, 3.03], [1.45, 3.13], [1.47, 3.165], [0.9, 3.23], [0, 3.26]]
        : [[1.17, 3.0], [1.25, 3.05], [1.28, 3.12], [1.41, 3.22], [1.46, 3.24], [1.46, 3.29], [0.9, 3.37], [0, 3.41]];
      t.section("roof", a, b, [...sec, ...sec.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])]);
      if (jupiter) for (const s of [-1, 1]) m.rod("lining", at(t, a + 0.01, 3.035, s * 1.285), at(t, b - 0.01, 3.035, s * 1.285), 0.01, 4);
    });
    m.scope("inside", () => {
      t.box("cabInside", x0 + 0.055, x1 - 0.06, 2.975, 3.01, -half + 0.055, half - 0.055);
      t.box("wood", x0 + 0.06, 10.49, BOARD[1] - 0.002, BOARD[1] + 0.024, -half + 0.06, half - 0.06);
      for (const s of [-1, 1]) t.sideBox("trim", s, 9.1, 9.75, 2.1, 2.16, 0.74, 1.13);
    });
  });
}
