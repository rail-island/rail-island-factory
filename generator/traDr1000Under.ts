// What hangs below the floor of the TRA DR1000 (traDr1000.ts): s metres behind the +X end face, y over the
// rail, placed through the solved camera of the photograph of 45DRC1025's left side (assets/tra-dr1000/SOURCES.md):
//   a round reservoir s 5.0..5.7 at lat 1.1, the steps under door 1, the big flat equipment case 6.46..8.17 (y 0.35),
//   the drum 8.6..9.75, a hung frame of valves over it, the engine's side 10.1..11.5, the silencer 11.8..13.3
//   and a case 13.35..13.95. Of the right side only the big case is seen; the rest there follows the left.
// Bogies ND-727: 2.45 m wheelbase, a side beam with a horizontal cylinder, an air spring over it.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { DR1000_FOOT, DR1000_TIP } from "./traDr1000Cab.ts";
import { block, side } from "./vehicleParts.ts";

type P3 = [number, number, number];

export const DR1000_UNDER_PALETTE: Record<string, MaterialSpec> = {
  bogieFrame: { color: "#4b4a48", roughness: 0.85 },
  axleBox: { color: "#66625d", roughness: 0.8 },
  airSpring: { color: "#2a2a2b", roughness: 0.9 },
  gearDark: { color: "#333332", roughness: 0.85 },
  gearGrey: { color: "#57595a", roughness: 0.8 },
  gearLight: { color: "#77797a", roughness: 0.7 },
  rust: { color: "#5e4a3f", roughness: 0.9 },
};

const FLOOR = DR1000_FOOT - 0.008, TOP = DR1000_FOOT - 0.004;
const X = (s: number): number => DR1000_TIP - s;

/** A drum along the car on side sg between s0 and s1. */
function drum(m: MeshBuilder, mat: string, s0: number, s1: number, y: number, z: number, r: number, n = 10): void {
  const ring = ngon(n, r, Math.PI / n, z, y);
  m.sweep(mat, "x", ring, X(s1), ring, X(s0));
}
/** A rod's bends. */
function run(m: MeshBuilder, mat: string, pts: P3[], r: number, n = 5): void {
  for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, r, n);
}

/** One bogie centred at model x. */
export function dr1000Bogie(c: Coach, x: number, wheelbase: number, r: number): void {
  const m = c.m, ay = r * Math.cos(Math.PI / 24), wb = wheelbase / 2;
  for (const d of [-wb, wb]) m.scope("wheelset", () => c.wheelset(x + d, r));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const Z = (a: number, b: number): [number, number] => side(s, a, b);
      // the side beam, dropped between the axles, seen from the side
      const [z0, z1] = Z(0.92, 1.08);
      m.sweep("bogieFrame", "z", [[x - 0.62, 0.43], [x + 0.62, 0.43], [x + 0.62, 0.66], [x - 0.62, 0.66]], z0, [[x - 0.62, 0.43], [x + 0.62, 0.43], [x + 0.62, 0.66], [x - 0.62, 0.66]], z1);
      for (const k of [-1, 1]) {
        const arm: Array<[number, number]> = [[x + k * 0.62, 0.43], [x + k * (wb - 0.34), 0.62], [x + k * (wb + 0.42), 0.64], [x + k * (wb + 0.42), 0.76], [x + k * (wb - 0.4), 0.76], [x + k * 0.62, 0.66]];
        const ring = k > 0 ? arm : [...arm].reverse();
        m.sweep("bogieFrame", "z", ring, z0, ring, z1);
        const a = x + k * wb;
        // the axle box on its link, a guide cylinder each side of it
        block(m, "axleBox", a - 0.15, a + 0.15, ay - 0.13, ay + 0.13, ...Z(0.83, 1.1));
        const cap = ngon(8, 0.105, Math.PI / 8, a, ay), [c0, c1] = Z(1.095, 1.17);
        m.sweep("axleBox", "z", cap, c0, cap, c1);
        for (const o of [-0.27, 0.27]) m.slab("gearLight", ngon(6, 0.075, Math.PI / 6, a + o, s * 1.03).map(([q, z]): P3 => [q, ay - 0.06, z]), [0, 0.66 - ay + 0.06, 0]);
        m.slab("bogieFrame", [[a - k * 0.36, ay - 0.16, s * 0.95], [a + k * 0.3, ay - 0.16, s * 0.95], [a + k * 0.3, ay - 0.16, s * 1.09], [a - k * 0.36, ay - 0.16, s * 1.09]], [0, 0.05, 0]);
        block(m, "gearDark", a - k * (r + 0.09) - 0.05, a - k * (r + 0.09) + 0.05, 0.28, 0.6, ...Z(0.67, 0.8));
        run(m, "rust", [[a - k * 0.3, 0.86, s * 1.14], [a - k * 0.52, 0.58, s * 1.18], [a - k * 0.12, 0.33, s * 1.15]], 0.017, 4);
      }
      m.scope("air spring", () => {
        m.slab("airSpring", ngon(12, 0.27, Math.PI / 12, x, s * 0.98).map(([q, z]): P3 => [q, 0.7, z]), [0, 0.16, 0]);
        block(m, "bogieFrame", x - 0.36, x + 0.36, 0.86, TOP, ...Z(0.6, 1.2));
        block(m, "bogieFrame", x - 0.28, x + 0.28, 0.655, 0.7, ...Z(0.8, 1.16));
      });
      m.scope("cylinder", () => {
        const ring = ngon(8, 0.14, Math.PI / 8, s * 1.15, 0.55);
        m.sweep("gearLight", "x", ring, x - 0.3, ring, x + 0.3);
      });
      m.rod("gearGrey", [x + 0.52, 0.36, s * 1.13], [x + 0.52, 0.88, s * 1.13], 0.035, 6);
    }
    block(m, "bogieFrame", x - 0.33, x + 0.33, 0.4, 0.72, -0.93, 0.93);
    for (const k of [-1, 1]) block(m, "bogieFrame", x + k * (wb + 0.36) - 0.05, x + k * (wb + 0.36) + 0.05, 0.62, 0.74, -0.93, 0.93);
  });
}

/** A case between s0 and s1 on side sg, its doors as raised panels. */
function cabinet(m: MeshBuilder, mat: string, sg: number, s0: number, s1: number, y0: number, zo: number, panels: number): void {
  block(m, mat, X(s1), X(s0), y0, TOP, ...side(sg, 0.45, zo));
  const w = (s1 - s0) / panels;
  for (let i = 0; i < panels; i++) {
    const [a, b] = [X(s0 + (i + 1) * w) + 0.03, X(s0 + i * w) - 0.03];
    block(m, mat, a, b, y0 + 0.05, TOP - 0.06, ...side(sg, zo - 0.01, zo + 0.014));
    block(m, "gearDark", (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, y0 + 0.06, y0 + 0.12, ...side(sg, zo, zo + 0.03));
  }
}

export function dr1000Machinery(m: MeshBuilder): void {
  m.scope("frame", () => {
    block(m, "gearDark", X(14.4), X(4.5), 0.8, FLOOR, -1.19, 1.19);
    for (const s of [2.8, 16.45]) block(m, "gearDark", X(s + 1.75), X(s - 1.75), 0.875, FLOOR, -0.6, 0.6);
  });
  m.scope("engine", () => {
    block(m, "gearDark", X(11.5), X(9.9), 0.38, 0.805, -0.72, 0.72);
    block(m, "gearDark", X(9.9), X(8.8), 0.46, 0.805, -0.4, 0.4);
    m.rod("axleBox", [X(3.9), 0.52, 0], [X(8.85), 0.6, 0], 0.06, 8);
  });
  for (const sg of [-1, 1])
    m.scope(sg < 0 ? "left side" : "right side", () => {
      m.scope("reservoir", () => {
        const [a, b] = side(sg, 0.55, 1.08), ring = ngon(14, 0.31, Math.PI / 14, X(5.36), 0.52);
        m.sweep("gearGrey", "z", ring, a, ring, b);
        const cap = ngon(14, 0.22, Math.PI / 14, X(5.36), 0.52), [c0, c1] = side(sg, 1.07, 1.12);
        m.sweep("gearGrey", "z", cap, c0, cap, c1);
        block(m, "gearDark", X(5.54), X(5.18), 0.78, TOP, ...side(sg, 0.6, 1.06));
      });
      m.scope("equipment case", () => {
        cabinet(m, "gearGrey", sg, 6.46, 8.17, 0.35, 1.22, 3);
        block(m, "gearLight", X(7.72), X(7.48), 0.62, 0.67, ...side(sg, 1.23, 1.24));
      });
      m.scope("drum", () => {
        drum(m, "gearGrey", 8.6, 9.72, 0.46, sg * 0.98, 0.17);
        for (const s of [8.85, 9.45]) drum(m, "gearLight", s, s + 0.05, 0.46, sg * 0.98, 0.182);
        for (const s of [8.55, 9.72]) block(m, "gearLight", X(s) - 0.04, X(s) + 0.04, 0.6, TOP, ...side(sg, 0.8, 1.2));
        block(m, "gearGrey", X(9.55), X(8.75), 0.67, 0.71, ...side(sg, 0.7, 1.18));
        block(m, "gearGrey", X(9.5), X(9.0), 0.71, 0.9, ...side(sg, 0.72, 1.12));
      });
      m.scope("engine side", () => {
        block(m, "rust", X(11.2), X(10.2), 0.52, 0.88, ...side(sg, 0.7, 1.02));
        drum(m, "gearLight", 10.25, 10.95, 0.73, sg * 1.05, 0.12, 10);
        drum(m, "rust", 10.1, 11.4, 0.5, sg * 0.98, 0.075, 8);
        block(m, "gearLight", X(11.55), X(11.48), 0.5, TOP, ...side(sg, 0.8, 1.2));
        for (let i = 0; i < 2; i++) block(m, "clip", X(11.545), X(11.485), 0.58 + i * 0.16, 0.66 + i * 0.16, ...side(sg, 1.19, 1.22));
      });
      m.scope("silencer", () => { drum(m, "gearGrey", 11.75, 12.85, 0.68, sg * 0.93, 0.14, 10); const [a, b] = side(sg, 0.72, 1.08), ring = ngon(12, 0.2, Math.PI / 12, X(13.08), 0.62); m.sweep("gearLight", "z", ring, a, ring, b); });
      m.scope("rear case", () => cabinet(m, "gearGrey", sg, 13.36, 13.98, 0.23, 1.16, 1));
      m.scope("door steps", () => {
        for (const s of [5.7, 14.2]) {
          const back = side(sg, 0.9, 1.3);
          for (const y of [0.4, 0.66]) block(m, "gearLight", X(s) - 0.17, X(s) + 0.17, y, y + 0.025, ...back);
          for (const k of [-1, 1]) block(m, "gearLight", X(s) + k * 0.17 - 0.012, X(s) + k * 0.17 + 0.012, 0.4, 0.9, ...side(sg, 1.12, 1.3));
        }
      });
    });
}
