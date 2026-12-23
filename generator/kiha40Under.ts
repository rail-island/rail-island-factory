// What hangs below the floor of the JR KiHa 40 (jrKiha40.ts), placed through the solved cameras of the
// photographs of both sides (assets/jr-kiha40/SOURCES.md): s metres behind the +X end face, y over the rail.
//   side A (-Z): cooler s 3.9..6.1 with its louvred face 5.0..6.0, a bent duct to the silencer 7.95..9.4,
//   equipment boxes 9.65..12.2, a round reservoir 13.1..14.2, boxes 14.6..16.2
//   side B (+Z): battery box s 4.0..5.75, cylinder and boxes 5.9..8.8, two slim tanks, the engine's
//   ribbed radiator 10.35..11.4, a long box 12.9..15.3
// Bogies: a dropped side beam, a coil spring each side of every axle box, an air spring on the bolster.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { coil } from "./cd163.ts";
import { KIHA40_FOOT, KIHA40_TIP } from "./kiha40Cab.ts";
import { block, side } from "./vehicleParts.ts";

type P3 = [number, number, number];

export const KIHA40_UNDER_PALETTE: Record<string, MaterialSpec> = {
  bogieFrame: { color: "#4a4541", roughness: 0.85 },
  axleBox: { color: "#5f5850", roughness: 0.8 },
  spring: { color: "#6b645b", roughness: 0.7 },
  gearDark: { color: "#33312f", roughness: 0.85 },
  gearGrey: { color: "#4b4d4c", roughness: 0.8 },
  gearRib: { color: "#69625a", roughness: 0.8 },
  duct: { color: "#5a5148", metallic: 0.2, roughness: 0.7 },
  cooler: { color: "#8b7a61", roughness: 0.8 },
};

/** The boxes' tops, and a hair lower the floor frame's, under the body's foot. */
const TOP = KIHA40_FOOT - 0.004, FLOOR = KIHA40_FOOT - 0.008;
const X = (s: number): number => KIHA40_TIP - s;

/** A beam seen from the side, between a lower and an upper line at the same x, from z0 to z1. */
function beam(m: MeshBuilder, mat: string, rows: Array<[number, number, number]>, z0: number, z1: number): void {
  const quad = (a: P3, b: P3, c: P3, d: P3, n: P3): void => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < rows.length; i++) {
    const a = rows[i]!, b = rows[i + 1]!;
    quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[2], z0], [a[0], a[2], z0], [0, 0, -1]);
    quad([a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[2], z1], [a[0], a[2], z1], [0, 0, 1]);
    quad([a[0], a[2], z0], [b[0], b[2], z0], [b[0], b[2], z1], [a[0], a[2], z1], [a[2] - b[2], b[0] - a[0], 0]);
    quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [b[1] - a[1], a[0] - b[0], 0]);
  }
  const end = (r: [number, number, number], n: number): void => quad([r[0], r[1], z0], [r[0], r[2], z0], [r[0], r[2], z1], [r[0], r[1], z1], [n, 0, 0]);
  end(rows[0]!, -1);
  end(rows[rows.length - 1]!, 1);
}

/** A box along the car on side s, its lower outer edge bevelled. */
function pod(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, zi: number, zo: number, bevel: number): void {
  const r: Ring = [[s * zi, y0], [s * (zo - bevel), y0], [s * zo, y0 + bevel], [s * zo, y1], [s * zi, y1]];
  m.sweep(mat, "x", r, x0, r, x1);
}

/** One bogie centred at model x. */
export function kiha40Bogie(c: Coach, x: number, wheelbase: number, r: number): void {
  const m = c.m;
  const ay = r * Math.cos(Math.PI / 24), wb = wheelbase / 2;
  for (const d of [-wb, wb]) m.scope("wheelset", () => c.wheelset(x + d, r));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const Z = (a: number, b: number): [number, number] => side(s, a, b);
      beam(m, "bogieFrame", [[x - wb - 0.52, 0.6, 0.72], [x - wb - 0.42, 0.56, 0.77], [x - 0.58, 0.56, 0.77], [x - 0.36, 0.34, 0.62], [x + 0.36, 0.34, 0.62], [x + 0.58, 0.56, 0.77], [x + wb + 0.42, 0.56, 0.77], [x + wb + 0.52, 0.6, 0.72]], ...Z(0.93, 1.13));
      for (const d of [-wb, wb]) {
        const a = x + d;
        block(m, "bogieFrame", a - 0.16, a + 0.16, ay - 0.15, 0.575, ...Z(0.83, 1.13));
        const cap = ngon(10, 0.13, Math.PI / 10, a, ay), [z0, z1] = Z(1.12, 1.19);
        m.sweep("axleBox", "z", cap, z0, cap, z1);
        block(m, "bogieFrame", a - 0.4, a + 0.4, ay - 0.2, ay - 0.13, ...Z(0.92, 1.13));
        for (const k of [-1, 1]) coil(m, "spring", a + k * 0.28, s * 1.03, ay - 0.135, 0.565, 0.1, 1, 7);
        block(m, "gearDark", a - Math.sign(d) * (r + 0.1) - 0.05, a - Math.sign(d) * (r + 0.1) + 0.05, 0.26, 0.6, ...Z(0.66, 0.81));
      }
      // the air spring standing in the dropped middle under the bolster's end, and its damper
      m.slab("hose", ngon(10, 0.22, Math.PI / 10, x, s * 1.0).map(([a, z]): P3 => [a, 0.615, z]), [0, 0.12, 0]);
      block(m, "bogieFrame", x - 0.42, x + 0.42, 0.725, TOP, ...Z(0.62, 1.22));
      m.rod("spring", [x + 0.48, 0.42, s * 1.17], [x + 0.48, 0.8, s * 1.17], 0.038, 5);
      m.rod("axleBox", [x - 1.0, 0.66, s * 1.17], [x - 0.36, 0.8, s * 1.17], 0.035, 5);
      m.rod("gearDark", [x - wb - 0.3, 0.81, s * 1.02], [x + wb + 0.3, 0.81, s * 1.02], 0.022, 4);
    }
    block(m, "bogieFrame", x - 0.38, x + 0.38, 0.36, 0.72, -0.94, 0.94);
    for (const k of [-1, 1]) block(m, "bogieFrame", x + k * (wb + 0.47) - 0.05, x + k * (wb + 0.47) + 0.05, 0.58, 0.72, -0.94, 0.94);
  });
}

/** A drum along the car on side z, with bands round it. */
function drum(m: MeshBuilder, mat: string, s0: number, s1: number, y: number, z: number, r: number, bands: number): void {
  const n = 12;
  m.sweep(mat, "x", ngon(n, r, Math.PI / n, z, y), X(s1), ngon(n, r, Math.PI / n, z, y), X(s0));
  for (let i = 0; i < bands; i++) {
    const a = s0 + ((i + 0.5) * (s1 - s0)) / bands;
    m.sweep("gearRib", "x", ngon(n, r + 0.012, Math.PI / n, z, y), X(a + 0.025), ngon(n, r + 0.012, Math.PI / n, z, y), X(a - 0.025));
  }
}

/** A box between s0 and s1 on side sg; doors as lighter panels on its face. */
function cabinet(m: MeshBuilder, mat: string, sg: number, s0: number, s1: number, y0: number, zo = 1.27, panels = 1): void {
  pod(m, mat, sg, X(s1), X(s0), y0, TOP, 0.4, zo, 0.04);
  const w = (s1 - s0) / panels;
  for (let i = 0; i < panels; i++) {
    const [a, b] = [X(s0 + (i + 1) * w) + 0.05, X(s0 + i * w) - 0.05];
    block(m, "gearRib", a, b, y0 + 0.1, TOP - 0.08, ...side(sg, zo - 0.01, zo + 0.012));
    block(m, mat, a + 0.025, b - 0.025, y0 + 0.125, TOP - 0.105, ...side(sg, zo, zo + 0.02));
  }
}

/** Ribs standing on a box's face between s0 and s1. */
function ribs(m: MeshBuilder, mat: string, sg: number, s0: number, s1: number, y0: number, y1: number, zo: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const y = y0 + ((i + 0.25) * (y1 - y0)) / n;
    block(m, mat, X(s1) + 0.04, X(s0) - 0.04, y, y + ((y1 - y0) / n) * 0.5, ...side(sg, zo - 0.01, zo + 0.022));
  }
}

/** The floor frame and everything between and beside the bogies. */
export function kiha40Machinery(m: MeshBuilder): void {
  m.scope("frame", () => {
    block(m, "gearDark", X(15.9), X(4.9), 0.78, FLOOR, -1.2, 1.2);
    for (const s of [2.6, 18.2]) block(m, "gearDark", X(s + 1.75), X(s - 1.75), 0.875, FLOOR, -0.6, 0.6);
    // behind the end frames: the ribbed sand and air fittings ahead of the wheels
    for (const e of [-1, 1]) for (const sg of [-1, 1]) {
      const [a, b] = [e * 9.43, e * 9.15].sort((p, q) => p - q) as [number, number];
      block(m, "gearDark", a, b, 0.33, TOP, ...side(sg, 0.88, 1.16));
      for (let i = 0; i < 5; i++) block(m, "gearRib", a - 0.014, b + 0.014, 0.37 + i * 0.1, 0.415 + i * 0.1, ...side(sg, 0.9, 1.18));
    }
  });
  m.scope("engine", () => {
    block(m, "gearDark", X(12.6), X(9.4), 0.36, 0.785, -0.62, 0.62);
    block(m, "gearDark", X(9.4), X(7.6), 0.45, 0.785, -0.4, 0.4);
    m.rod("axleBox", [X(4.4), 0.56, 0], [X(7.7), 0.6, 0], 0.07, 8);
  });
  m.scope("side A", () => {
    const sg = -1;
    m.scope("cooler", () => {
      drum(m, "duct", 4.915, 5.02, 0.55, sg * 0.93, 0.31, 0);
      pod(m, "cooler", sg, X(6.02), X(5.02), 0.25, 0.83, 0.45, 1.24, 0.12);
      for (const s of [5.03, 5.49, 5.95]) block(m, "gearRib", X(s + 0.06), X(s), 0.36, 0.835, ...side(sg, 1.2, 1.265));
      ribs(m, "gearRib", sg, 5.0, 6.04, 0.4, 0.8, 1.24, 2);
    });
    m.scope("duct", () => {
      const p: P3[] = [[X(6.0), 0.5, sg * 0.98], [X(6.75), 0.47, sg * 1.02], [X(7.25), 0.6, sg * 1.02], [X(7.95), 0.66, sg * 0.98]];
      for (let i = 0; i + 1 < p.length; i++) m.rod("duct", p[i]!, p[i + 1]!, 0.105, 10);
    });
    m.scope("silencer", () => drum(m, "gearGrey", 7.9, 9.4, 0.64, sg * 0.97, 0.235, 2));
    m.scope("boxes", () => {
      cabinet(m, "gearGrey", sg, 9.65, 10.45, 0.33);
      cabinet(m, "gearDark", sg, 10.72, 11.35, 0.35, 1.25);
      cabinet(m, "gearGrey", sg, 11.45, 12.2, 0.29);
      cabinet(m, "gearDark", sg, 14.6, 15.3, 0.27, 1.24);
      pod(m, "gearGrey", sg, X(15.92), X(15.42), 0.24, 0.62, 0.4, 1.2, 0.04);
    });
    m.scope("reservoir", () => {
      const ring = ngon(14, 0.33, Math.PI / 14, X(13.7), 0.52);
      m.sweep("gearDark", "z", ring, sg * 1.18, ring, sg * 0.55);
      const hub = ngon(14, 0.24, Math.PI / 14, X(13.7), 0.52);
      m.sweep("gearGrey", "z", hub, sg * 1.2, hub, sg * 1.1);
      block(m, "gearDark", X(13.3), X(12.95), 0.42, TOP, ...side(sg, 0.4, 1.12));
      block(m, "gearDark", X(14.4), X(14.15), 0.36, TOP, ...side(sg, 0.4, 1.14));
    });
  });
  m.scope("side B", () => {
    const sg = 1;
    m.scope("battery box", () => cabinet(m, "gearDark", sg, 4.9, 5.75, 0.27, 1.28, 2));
    m.scope("cylinders", () => {
      cabinet(m, "gearDark", sg, 5.88, 6.25, 0.45, 1.2);
      m.slab("gearGrey", ngon(12, 0.2, 0, X(6.62), sg * 1.02).map(([a, z]): P3 => [a, 0.34, z]), [0, TOP - 0.34, 0]);
      cabinet(m, "gearDark", sg, 6.95, 7.4, 0.5, 1.2);
      pod(m, "gearDark", sg, X(8.75), X(7.55), 0.27, 0.6, 0.4, 1.18, 0.05);
      ribs(m, "gearRib", sg, 7.55, 8.75, 0.3, 0.58, 1.18, 3);
      block(m, "gearDark", X(8.9), X(7.5), 0.6, TOP, ...side(sg, 0.4, 0.95));
    });
    m.scope("tanks", () => { for (const y of [0.72, 0.85]) m.rod("gearGrey", [X(9.05), y, sg * 1.12], [X(10.25), y, sg * 1.12], 0.058, 8); block(m, "gearDark", X(10.3), X(9.0), 0.4, TOP, ...side(sg, 0.4, 0.98)); });
    m.scope("radiator", () => { pod(m, "gearDark", sg, X(11.45), X(10.35), 0.19, TOP, 0.45, 1.25, 0.02); ribs(m, "gearRib", sg, 10.35, 11.45, 0.22, 0.87, 1.25, 11); });
    m.scope("boxes", () => {
      block(m, "gearDark", X(12.75), X(11.6), 0.42, TOP, ...side(sg, 0.4, 1.05));
      cabinet(m, "gearGrey", sg, 12.9, 15.3, 0.23, 1.26, 3);
      pod(m, "gearDark", sg, X(15.92), X(15.45), 0.35, 0.8, 0.4, 1.18, 0.04);
    });
  });
}
