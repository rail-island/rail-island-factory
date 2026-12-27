// What hangs below the floor of the TRA DR2700 (traDr2700.ts), placed through the solved cameras of the
// photographs of both sides (assets/tra-dr2700/SOURCES.md): d metres behind the front face, y over the rail.
//   left side: tan cabinets d 4.86..5.55, small boxes 5.9..6.8, the engine 7.1..10.6, a big grey cabinet
//   10.95..12.5, a round tank 12.6..13.9
//   right side: a round drum 5.72..6.05, a pale pipe 7.15..8.45, three cabinets 9.2..13.2, a box 13.5..14.1
// Bogies: the TS-122 of the JNR DT21 family - a pressed side beam, a cylinder over every axle box, one big
// coil spring each side under the bolster.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { coil } from "./cd163.ts";
import { DR_FOOT, type At } from "./traDr2700Shell.ts";
import { block, side } from "./vehicleParts.ts";

/** Bogie centres behind the front face; wheelbase and wheel radius. */
export const DR_BOGIES = [2.45, 16.5] as const;
export const DR_WHEELBASE = 2.1, DR_WHEEL_R = 0.43;
const TOP = DR_FOOT - 0.004, FLOOR = DR_FOOT - 0.008;

/** One bogie centred at model x. */
export function drBogie(co: Coach, x: number): void {
  const m = co.m, r = DR_WHEEL_R, wb = DR_WHEELBASE / 2;
  const ay = r * Math.cos(Math.PI / 24);
  for (const d of [-wb, wb]) m.scope("wheelset", () => co.wheelset(x + d, r));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const Z = (a: number, b: number): [number, number] => side(s, a, b);
      // the pressed side beam: its two arms, their ends turned down, and the deeper middle
      const [z0, z1] = Z(0.94, 1.12);
      const arm = (k: number): Ring => { const q: Ring = [[x + k * 0.52, 0.575], [x + k * (wb + 0.36), 0.575], [x + k * (wb + 0.5), 0.64], [x + k * (wb + 0.46), 0.735], [x + k * 0.52, 0.735]]; return k < 0 ? [...q].reverse() : q; };
      for (const k of [-1, 1]) m.sweep("bogieIron", "z", arm(k), z0, arm(k), z1);
      const mid: Ring = [[x - 0.52, 0.575], [x - 0.42, 0.52], [x + 0.42, 0.52], [x + 0.52, 0.575], [x + 0.52, 0.735], [x - 0.52, 0.735]];
      m.sweep("bogieIron", "z", mid, z0, mid, z1);
      for (const d of [-wb, wb]) {
        const a = x + d;
        const box = ngon(10, 0.15, Math.PI / 10, a, ay), [b0, b1] = Z(0.86, 1.16);
        m.sweep("underGrey", "z", box, b0, box, b1);
        const cap = ngon(8, 0.085, Math.PI / 8, a, ay), [c0, c1] = Z(1.155, 1.2);
        m.sweep("springIron", "z", cap, c0, cap, c1);
        // the axle spring in its cylinder over the box, and the guides either side
        m.prism("bogieIron", ngon(10, 0.125, 0, a, s * 1.03), ay + 0.1, 0.8);
        for (const k of [-1, 1]) block(m, "bogieIron", a + k * 0.21 - 0.035, a + k * 0.21 + 0.035, ay - 0.1, 0.58, ...Z(0.95, 1.1));
        block(m, "bogieIron", a - 0.245, a + 0.245, ay - 0.17, ay - 0.1, ...Z(0.97, 1.08));
        block(m, "underDark", a - Math.sign(d) * (r + 0.09) - 0.05, a - Math.sign(d) * (r + 0.09) + 0.05, 0.26, 0.58, ...Z(0.67, 0.8));
      }
      // the swing bolster's coil in its hanger, a damper beside it
      m.scope("bolster spring", () => coil(m, "springIron", x, s * 1.09, 0.215, 0.7, 0.155, 3, 7));
      block(m, "bogieIron", x - 0.34, x + 0.34, 0.15, 0.215, ...Z(0.9, 1.25));
      block(m, "bogieIron", x - 0.3, x + 0.3, 0.74, TOP, ...Z(0.7, 1.27));
      for (const k of [-1, 1]) m.rod("springIron", [x + k * 0.32, 0.18, s * 1.2], [x + k * 0.27, 0.74, s * 1.2], 0.022, 4);
      m.rod("springIron", [x - 0.42, 0.3, s * 1.17], [x - 0.42, 0.8, s * 1.17], 0.045, 6);
      m.rod("bogieIron", [x + 0.34, 0.66, s * 1.19], [x + 0.86, 0.66, s * 1.19], 0.03, 5);
    }
    block(m, "bogieIron", x - 0.27, x + 0.27, 0.36, 0.7, -0.94, 0.94);
    for (const k of [-1, 1]) block(m, "bogieIron", x + k * (wb + 0.47) - 0.05, x + k * (wb + 0.47) + 0.05, 0.58, 0.72, -0.94, 0.94);
  });
}

/** A cabinet hanging on side sg between two d, `panels` doors on its face. */
function cabinet(m: MeshBuilder, X: At, mat: string, sg: number, d0: number, d1: number, y0: number, zo = 1.25, panels = 1): void {
  const r: Ring = [[sg * 0.4, y0], [sg * (zo - 0.04), y0], [sg * zo, y0 + 0.04], [sg * zo, TOP], [sg * 0.4, TOP]];
  m.sweep(mat, "x", r, X(d1), r, X(d0));
  const w = (d1 - d0) / panels;
  for (let i = 0; i < panels; i++) {
    const [a, b] = [X(d0 + (i + 1) * w) + 0.045, X(d0 + i * w) - 0.045];
    block(m, "underRib", a, b, y0 + 0.09, TOP - 0.12, ...side(sg, zo - 0.01, zo + 0.012));
    block(m, mat, a + 0.025, b - 0.025, y0 + 0.115, TOP - 0.145, ...side(sg, zo, zo + 0.02));
  }
}
/** A drum along the car on side z, with bands round it. */
function drum(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, y: number, z: number, r: number, bands: number): void {
  const ring = ngon(12, r, Math.PI / 12, z, y), hoop = ngon(12, r + 0.012, Math.PI / 12, z, y);
  m.sweep(mat, "x", ring, X(d1), ring, X(d0));
  for (let i = 0; i < bands; i++) { const a = d0 + ((i + 0.5) * (d1 - d0)) / bands; m.sweep("underRib", "x", hoop, X(a + 0.025), hoop, X(a - 0.025)); }
}

/** The floor frame and what hangs on it; a trailer has only its generator set, a cabinet and a tank. */
export function drMachinery(m: MeshBuilder, X: At, motor: boolean): void {
  m.scope("frame", () => {
    block(m, "underDark", X(14.6), X(4.35), 0.76, FLOOR, -1.15, 1.15);
    for (const d of DR_BOGIES) block(m, "underDark", X(d + 1.85), X(d - 1.85), 0.862, FLOOR, -0.6, 0.6);
    for (const [d0, d1] of [[0.55, 0.7], [18.15, 18.3]] as const) block(m, "underDark", X(d1), X(d0), 0.5, FLOOR, -1.0, 1.0);
  });
  if (!motor) {
    // DR2752's left side: tall dark boxes round d 8, a tan cupboard at 12.1, a slim cabinet ahead of them
    for (const sg of [-1, 1]) m.scope(sg < 0 ? "left side" : "right side", () => {
      cabinet(m, X, "underGrey", sg, 8.0, 9.7, 0.2, 1.25, 2);
      cabinet(m, X, "underTan", sg, 12.05, 12.75, 0.24, 1.25);
      cabinet(m, X, "underDark", sg, 5.4, 6.7, 0.42, 1.2, 2);
      drum(m, X, "underGrey", 10.2, 11.6, 0.6, sg * 1.0, 0.19, 2);
    });
    return;
  }
  m.scope("engine", () => {
    block(m, "underDark", X(10.5), X(7.6), 0.34, 0.765, -0.72, 0.62);
    block(m, "underGrey", X(10.3), X(7.9), 0.42, 0.72, -1.0, -0.7);
    for (let i = 0; i < 6; i++) block(m, "underRib", X(8.35 + i * 0.36), X(8.2 + i * 0.36), 0.46, 0.68, -1.06, -0.98);
    block(m, "underDark", X(7.6), X(6.5), 0.42, 0.765, -0.4, 0.4);
    m.rod("bogieIron", [X(3.6), 0.52, 0], [X(6.5), 0.6, 0], 0.06, 8);
  });
  m.scope("left side", () => {
    const sg = -1;
    m.scope("tan cabinets", () => { cabinet(m, X, "underTan", sg, 4.55, 5.0, 0.24); cabinet(m, X, "underTan", sg, 5.04, 5.55, 0.2); });
    m.scope("small boxes", () => { cabinet(m, X, "underGrey", sg, 5.9, 6.32, 0.55, 1.2); cabinet(m, X, "underDark", sg, 6.4, 6.82, 0.52, 1.2); cabinet(m, X, "underDark", sg, 7.15, 7.8, 0.32, 1.15); });
    m.scope("grey cabinet", () => cabinet(m, X, "underGrey", sg, 10.95, 12.5, 0.13, 1.26, 2));
    m.scope("air tank", () => drum(m, X, "underTan", 12.62, 13.55, 0.5, sg * 1.03, 0.195, 2));
    m.scope("valves", () => { cabinet(m, X, "underDark", sg, 13.75, 14.35, 0.36, 1.15); m.rod("signalRed", [X(7.0), 0.5, sg * 1.18], [X(7.0), 0.72, sg * 1.18], 0.025, 5); });
  });
  m.scope("right side", () => {
    const sg = 1;
    m.scope("drum", () => {
      const ring = ngon(14, 0.17, Math.PI / 14, X(5.88), 0.6), hub = ngon(12, 0.1, 0, X(5.88), 0.6);
      m.sweep("underGrey", "z", ring, 0.6, ring, 1.18);
      m.sweep("underRib", "z", hub, 1.17, hub, 1.2);
      cabinet(m, X, "underDark", sg, 6.15, 6.95, 0.35, 1.1);
      cabinet(m, X, "underDark", sg, 4.75, 5.5, 0.38, 1.12);
    });
    m.scope("exhaust pipe", () => {
      m.rod("plateGrey", [X(8.45), 0.74, 1.14], [X(7.15), 0.74, 1.14], 0.07, 8);
      for (const d of [7.4, 7.8, 8.2]) m.sweep("underRib", "x", ngon(8, 0.085, 0, 1.14, 0.74), X(d + 0.03), ngon(8, 0.085, 0, 1.14, 0.74), X(d - 0.03));
    });
    m.scope("cabinets", () => {
      cabinet(m, X, "underGrey", sg, 9.2, 10.6, 0.18, 1.26, 2);
      cabinet(m, X, "underGrey", sg, 10.72, 11.72, 0.16, 1.26);
      cabinet(m, X, "underDark", sg, 12.0, 13.2, 0.22, 1.24, 2);
      cabinet(m, X, "underDark", sg, 13.5, 14.1, 0.4, 1.18);
    });
  });
}
