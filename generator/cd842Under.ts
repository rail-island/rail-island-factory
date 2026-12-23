// What hangs below the floor of the CD class 842 (cd842.ts), from the photographs in assets/cd-842/SOURCES.md
// (842 033 and 842 026, both sides): the bogies with twin coil springs at every axle box and a frame that dips
// between the axles, the ladders under the luggage and cab doors, and the boxes that hang close along the sides.
// d in metres behind the +X end wall; both ends' bogies are alike, turned half round.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { coil } from "./cd163.ts";
import { block, side } from "./vehicleParts.ts";
import type { Vec3 } from "./meshCore.ts";

/** Bogie centres and wheelbase (19.6 m total wheelbase less one 2.3 m bogie's, loco-info), the wheels (assumed), the sill. */
export const PIVOTS_842 = 17.3;
export const WHEELBASE_842 = 2.3;
export const WHEEL_R_842 = 0.42;
export const SILL = 0.84;

/** A beam seen from the side between a lower and an upper line at the same x, from z0 to z1. */
function beam(m: MeshBuilder, mat: string, rows: ReadonlyArray<readonly [number, number, number]>, z0: number, z1: number): void {
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < rows.length; i++) {
    const [xa, la, ha] = rows[i]!, [xb, lb, hb] = rows[i + 1]!;
    quad([xa, la, z0], [xb, lb, z0], [xb, hb, z0], [xa, ha, z0], [0, 0, -1]);
    quad([xa, la, z1], [xb, lb, z1], [xb, hb, z1], [xa, ha, z1], [0, 0, 1]);
    quad([xa, ha, z0], [xb, hb, z0], [xb, hb, z1], [xa, ha, z1], [ha - hb, xb - xa, 0]);
    quad([xa, la, z0], [xb, lb, z0], [xb, lb, z1], [xa, la, z1], [lb - la, xa - xb, 0]);
  }
  const a = rows[0]!, b = rows[rows.length - 1]!;
  quad([a[0], a[1], z0], [a[0], a[2], z0], [a[0], a[2], z1], [a[0], a[1], z1], [-1, 0, 0]);
  quad([b[0], b[1], z0], [b[0], b[2], z0], [b[0], b[2], z1], [b[0], b[1], z1], [1, 0, 0]);
}

/** One bogie at x; `inner` points to the car's middle, where the driven axle is, (1A)'(A1)'. */
function bogie(c: Coach, x: number, inner: number): void {
  const m = c.m, r = WHEEL_R_842;
  const ay = r * Math.cos(Math.PI / 24), wb = WHEELBASE_842 / 2, top = SILL - 0.004;
  for (const d of [-wb, wb]) m.scope("wheelset", () => c.wheelset(x + d, r));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const [f0, f1] = side(s, 0.93, 1.09);
      beam(m, "bogieFrame", [[x - wb - 0.48, 0.64, 0.75], [x - wb + 0.42, 0.62, 0.78], [x - wb + 0.62, 0.4, 0.6], [x + wb - 0.62, 0.4, 0.6], [x + wb - 0.42, 0.62, 0.78], [x + wb + 0.48, 0.64, 0.75]], f0, f1);
      for (const d of [-wb, wb]) {
        const X = x + d;
        block(m, "bogieFrame", X - 0.14, X + 0.14, ay - 0.13, ay + 0.17, ...side(s, 0.84, 1.1));
        const cap = ngon(8, 0.115, Math.PI / 8, X, ay), [a, b] = side(s, 1.095, 1.16);
        m.sweep("axleBox", "z", cap, a, cap, b);
        block(m, "bogieFrame", X - 0.38, X + 0.38, ay - 0.19, ay - 0.12, ...side(s, 0.93, 1.1));
        for (const k of [-1, 1]) coil(m, "spring", X + k * 0.265, s * 1.02, ay - 0.125, 0.645, 0.09, 1, 6);
        const bx = X - Math.sign(d) * (r + 0.085);
        block(m, "bogieFrame", bx - 0.04, bx + 0.04, 0.27, 0.6, ...side(s, 0.67, 0.81));
      }
      // the secondary springs' damper leg and the pad over the dipped middle
      m.rod("spring", [x + inner * 0.42, 0.4, s * 1.15], [x + inner * 0.42, 0.8, s * 1.15], 0.05, 6);
      m.rod("rubber", [x, 0.595, s * 1.0], [x, 0.725, s * 1.0], 0.17, 10);
      block(m, "bogieFrame", x - 0.27, x + 0.27, 0.72, top, ...side(s, 0.75, 1.14));
      m.rod("steel", [x - wb + 0.1, 0.8, s * 1.13], [x + wb - 0.1, 0.8, s * 1.13], 0.016, 4);
    }
    block(m, "bogieFrame", x - 0.3, x + 0.3, 0.42, top - 0.02, -0.94, 0.94);
    for (const k of [-1, 1]) block(m, "bogieFrame", x + k * (wb + 0.44) - 0.05, x + k * (wb + 0.44) + 0.05, 0.645, 0.745, -0.94, 0.94);
  });
  m.scope("final drive", () => block(m, "engine", x + inner * wb - 0.22, x + inner * wb + 0.22, 0.24, 0.62, -0.32, 0.32));
}

/** A box along the car on side s, its lower outer edge bevelled. */
function pod(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, zi: number, zo: number, y1 = SILL - 0.004): void {
  const r: Ring = ([[zi, y0], [zo - 0.06, y0], [zo, y0 + 0.06], [zo, y1], [zi, y1]] as Ring).map(([z, y]) => [s * z, y]);
  m.sweep(mat, "x", r, x0, r, x1);
}

function ladder(m: MeshBuilder, s: number, x: number, y0: number): void {
  for (const d of [-0.17, 0.17]) block(m, "underframe", x + d - 0.015, x + d + 0.015, y0 - 0.03, SILL - 0.004, ...side(s, 1.27, 1.35));
  for (const y of [y0, y0 + 0.21]) block(m, "yellow", x - 0.154, x + 0.154, y, y + 0.03, ...side(s, 1.2, 1.4));
}

export function under842(c: Coach, half: number): void {
  const m = c.m;
  /** Model x of d metres behind end e's wall. */
  const X = (e: number, d: number): number => e * (half - d);
  const span = (e: number, d0: number, d1: number): [number, number] => { const a = X(e, d0), b = X(e, d1); return a < b ? [a, b] : [b, a]; };
  m.scope("running gear", () => {
    m.scope("bogie 1", () => m.bogie(() => bogie(c, -PIVOTS_842 / 2, 1)));
    m.scope("bogie 2", () => m.bogie(() => bogie(c, PIVOTS_842 / 2, -1)));
  });
  m.scope("underframe", () => {
    m.scope("frame", () => {
      for (const s of [-1, 1]) block(m, "underframe", ...span(1, 5.9, 18.6), 0.72, SILL - 0.004, ...side(s, 0.55, 0.7));
      for (const d of [6.0, 9.2, 12.2, 15.2, 18.5]) block(m, "underframe", ...span(1, d - 0.05, d + 0.05), 0.7, SILL - 0.006, -1.2, 1.2);
    });
    for (const e of [1, -1])
      m.scope(e > 0 ? "front steps" : "rear steps", () => {
        // the ladder under the cab door, on the left of each end, and those under the luggage door
        ladder(m, -e, X(e, 0.94), 0.38);
        if (e > 0) for (const s of [-1, 1]) ladder(m, s, X(e, 2.375 - 0.22), 0.44);
        for (const s of [-1, 1]) {
          // the grey cock box beside the leading axle, with the pipe under it, and the one behind the bogie
          pod(m, "tank", s, ...span(e, 1.34, 1.7), 0.6, 0.95, 1.33);
          m.rod("tank", [X(e, 1.45), 0.62, s * 1.2], [X(e, 1.45), 0.45, s * 1.2], 0.03, 6);
          pod(m, "tank", s, ...span(e, 5.35, 5.82), 0.62, 0.95, 1.34);
          // the air tank across the frame behind the bogie
          m.rod("underframe", [X(e, 5.1), 0.6, s * 0.35], [X(e, 5.1), 0.6, s * 1.12], 0.16, 10);
        }
      });
    m.scope("power packs", () => {
      for (const e of [1, -1]) {
        block(m, "engine", ...span(e, 7.6, 10.7), 0.32, 0.72, -0.78, 0.78);
        block(m, "engine", ...span(e, 8.1, 10.0), 0.24, 0.32, -0.45, 0.45);
        // the cardan shaft to the driven axle
        const [a, b] = span(e, 4.95, 7.6);
        const ring = ngon(8, 0.06, 0, 0, 0.45);
        m.sweep("steel", "x", ring, a, ring, b);
        m.rod("exhaust", [X(e, 7.7), 0.42, 0.86], [X(e, 10.6), 0.42, 0.86], 0.07, 8);
      }
    });
    m.scope("right boxes", () => {
      // the big smooth tank cover after door 1, in two plates, then the battery and small boxes
      pod(m, "tank", 1, ...span(1, 7.62, 9.05), 0.3, 0.92, 1.36);
      pod(m, "tank", 1, ...span(1, 9.07, 10.8), 0.3, 0.92, 1.36);
      pod(m, "engine", 1, ...span(1, 11.3, 11.75), 0.42, 0.9, 1.3);
      pod(m, "tank", 1, ...span(1, 11.85, 12.8), 0.38, 0.9, 1.33);
      pod(m, "engine", 1, ...span(1, 13.2, 13.9), 0.46, 0.9, 1.26);
      m.rod("tank", [X(1, 14.1), 0.58, 1.1], [X(1, 15.3), 0.58, 1.1], 0.19, 10);
    });
    m.scope("left boxes", () => {
      pod(m, "tank", -1, ...span(1, 8.0, 9.0), 0.4, 0.92, 1.33);
      m.rod("tank", [X(1, 9.3), 0.58, -1.1], [X(1, 11.2), 0.58, -1.1], 0.19, 10);
      pod(m, "engine", -1, ...span(1, 11.65, 12.7), 0.36, 0.9, 1.33);
      pod(m, "underframe", -1, ...span(1, 12.9, 13.7), 0.46, 0.9, 1.28);
      pod(m, "tank", -1, ...span(1, 14.3, 15.2), 0.34, 0.9, 1.34);
    });
  });
}
