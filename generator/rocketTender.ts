// The Rocket's tender (rocket.ts): a four-wheeled wagon, its yellow frame of two
// rails with posts and open gaps between them, panelled sides with pilasters over
// it, a low open deck of coke in front and the big water barrel lying across the
// rear. Proportions from assets/rocket/photo-rocket-tyseley-2.jpg (155 px/m) and
// photo-rocket-verkehrsmuseum-nuernberg-12092010-rear-view.jpg.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Steam } from "./steamParts.ts";
import { crewman } from "./rocketCrew.ts";
import { ROCKET_TENDER, stud } from "./rocketKit.ts";

const L = ROCKET_TENDER.length;
/** The panelled sides reach from behind the open front deck to the rear. */
const SIDE = { x0: 0.36, x1: L - 0.02, z: 0.98 } as const;
/** Heights: the lower rail, the floor rail, the panels and the top rail. */
const Y = { lower: [0.7, 0.8], floor: [0.96, 1.05], panel: 1.5, top: 1.58, deck: 1.04 } as const;
const BAYS = 7;

/** The two rails a side, their posts, the deck, the cross members and the axle guards. */
function frame(t: Steam): void {
  const m = t.m;
  const pitch = (SIDE.x1 - SIDE.x0) / BAYS;
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      t.sideBox("wood", s, 0.04, L, Y.lower[0], Y.lower[1], 0.87, SIDE.z);
      t.sideBox("wood", s, 0.04, L, Y.floor[0], Y.floor[1], 0.87, SIDE.z);
      for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) {
        const x = Math.min(SIDE.x1 - 0.04, Math.max(SIDE.x0 + 0.04, SIDE.x0 + k * pitch));
        t.sideBox("wood", s, x - 0.04, x + 0.04, Y.lower[1] - 0.01, Y.floor[0] + 0.01, 0.88, SIDE.z - 0.008);
      }
      t.sideBox("wood", s, 0.06, 0.14, Y.lower[1] - 0.01, Y.floor[0] + 0.01, 0.88, SIDE.z - 0.008);
    }
    t.box("deck", 0.05, L - 0.06, 0.98, Y.deck, -0.88, 0.88);
    // the ends: a rail under the deck in front, two rails and posts at the rear
    t.box("deck", 0, 0.1, 0.86, Y.deck + 0.005, -0.86, 0.86);
    t.box("wood", L - 0.09, L - 0.005, Y.lower[0] + 0.003, Y.lower[1] - 0.003, -0.875, 0.875);
    t.box("wood", L - 0.09, L - 0.005, Y.floor[0] + 0.003, Y.floor[1] - 0.003, -0.875, 0.875);
    for (const z of [-0.42, 0, 0.42]) t.box("wood", L - 0.08, L - 0.012, Y.lower[1] - 0.01, Y.floor[0] + 0.01, z - 0.045, z + 0.045);
    // two longitudinal timbers under the deck, seen through the gaps
    for (const s of [-1, 1]) t.sideBox("black", s, 0.1, L - 0.1, 0.84, 0.985, 0.4, 0.5);
    // the drawbar's eye at the front, the hook at the rear
    t.box("steel", -0.1, 0.02, 0.8, 0.86, -0.08, 0.08);
    t.box("black", L - 0.01, L + 0.1, 0.83, 0.88, -0.03, 0.03);
    t.box("black", L + 0.06, L + 0.098, 0.7, 0.88, -0.026, 0.026);
    t.box("black", L - 0.01, L + 0.012, 0.79, 0.93, -0.09, 0.09);
  });
  m.scope("axle guards", () => {
    const ay = (ROCKET_TENDER.wheelD / 2) * Math.cos(Math.PI / 20);
    for (const x of ROCKET_TENDER.axles) for (const s of [-1, 1]) {
      // a black plate over the frame, broad across the lower rail, and the box between its legs
      const z = SIDE.z + 0.022;
      const P = (dx: number, y: number): Vec3 => [t.X(x + dx), y, s * z];
      m.slab("black", [P(-0.045, 1.0), P(0.045, 1.0), P(0.07, 0.803), P(-0.07, 0.803)], [0, 0, -s * 0.03]);
      m.slab("black", [P(-0.2, 0.803), P(0.2, 0.803), P(0.2, 0.71), P(0.12, 0.66), P(-0.12, 0.66), P(-0.2, 0.71)], [0, 0, -s * 0.03]);
      for (const k of [-1, 1]) t.sideBox("black", s, x + k * 0.1 - 0.03, x + k * 0.1 + 0.03, 0.3, 0.67, 0.945, z - 0.002);
      t.sideBox("black", s, x - 0.075, x + 0.075, ay - 0.12, ay + 0.13, 0.86, z + 0.03);
      t.sideBox("steel", s, x - 0.05, x + 0.05, ay - 0.05, ay + 0.05, z + 0.029, z + 0.045);
      t.sideBox("black", s, x - 0.13, x + 0.13, 0.27, 0.305, 0.94, z);
      // the leaf spring behind the plate
      for (const [k, half] of [0.32, 0.24, 0.14].entries()) t.sideBox("rivet", s, x - half, x + half, 0.665 - k * 0.028, 0.69 - k * 0.028, 0.88, 0.94);
      for (const [dx, y] of [[-0.15, 0.755], [0.15, 0.755], [0, 0.95], [0, 0.85]]) stud(t, "steel", [x + dx!, y!, s * z], [0, 0, s], 0.017, 0.015);
    }
  });
}

/** The panelled sides and rear with their pilasters and top rails, black irons at the corners. */
function sides(t: Steam): void {
  const m = t.m;
  const [y0, y1] = [Y.floor[1] - 0.013, Y.panel];
  const pitch = (SIDE.x1 - SIDE.x0) / BAYS;
  m.scope("sides", () => {
    for (const s of [-1, 1]) {
      t.sideBox("paint", s, SIDE.x0 + 0.01, SIDE.x1 - 0.01, y0, y1, 0.905, 0.93);
      for (const y of [1.2, 1.35]) t.sideBox("groove", s, SIDE.x0 + 0.03, SIDE.x1 - 0.03, y - 0.004, y + 0.004, 0.92, 0.9325);
      for (let i = 0; i <= BAYS; i++) {
        const x = Math.min(SIDE.x1 - 0.045, Math.max(SIDE.x0 + 0.045, SIDE.x0 + i * pitch));
        t.sideBox("wood", s, x - 0.045, x + 0.045, y0 + 0.005, y1 + 0.01, 0.91, SIDE.z - 0.005);
      }
      t.sideBox("wood", s, SIDE.x0, SIDE.x1, y1, Y.top, 0.895, SIDE.z + 0.004);
      // corner irons
      for (const y of [Y.top - 0.05, Y.floor[0] + 0.02]) t.sideBox("black", s, SIDE.x1 - 0.1, SIDE.x1 - 0.02, y - 0.012, y + 0.012, SIDE.z - 0.01, SIDE.z + 0.012);
    }
  });
  m.scope("ends", () => {
    t.box("paint", SIDE.x1 - 0.075, SIDE.x1 - 0.05, y0, y1, -0.9, 0.9);
    for (const y of [1.2, 1.35]) t.box("groove", SIDE.x1 - 0.06, SIDE.x1 - 0.0475, y - 0.004, y + 0.004, -0.88, 0.88);
    for (const z of [-0.45, 0, 0.45]) t.box("wood", SIDE.x1 - 0.07, SIDE.x1 - 0.006, y0 + 0.005, y1 + 0.01, z - 0.045, z + 0.045);
    t.box("wood", SIDE.x1 - 0.085, SIDE.x1 - 0.003, y1 + 0.002, Y.top - 0.002, -0.9, 0.9);
  });
}

/** The water barrel lying across the tender on its cradles, with hoops, bung and tap. */
function barrel(t: Steam): void {
  const m = t.m;
  const B = ROCKET_TENDER.barrel;
  const X = t.X(B.x);
  const n = 28;
  const ring = (r: number) => ngon(n, r, Math.PI / n, X, B.y);
  // bulging staves: the radius along the barrel's axis (z)
  const at = (z: number): number => B.r - 0.075 * (z / B.half) * (z / B.half);
  const stations = [-1, -0.72, -0.4, 0, 0.4, 0.72, 1].map((k) => k * B.half);
  m.scope("barrel", () => {
    for (let i = 0; i + 1 < stations.length; i++) m.sweep("paint", "z", ring(at(stations[i]!)), stations[i]!, ring(at(stations[i + 1]!)), stations[i + 1]!, false);
    for (const s of [-1, 1]) {
      // the chime round the head, the head set back inside it
      const r = at(B.half);
      m.tube("paint", "z", X, B.y, r - 0.001, r - 0.04, Math.min(s * (B.half - 0.05), s * (B.half + 0.002)), Math.max(s * (B.half - 0.05), s * (B.half + 0.002)), n, Math.PI / n);
      const [a, b] = s > 0 ? [B.half - 0.06, B.half - 0.03] : [-B.half + 0.03, -B.half + 0.06];
      m.sweep("wood", "z", ring(r - 0.035), a, ring(r - 0.035), b);
      for (const y of [-0.24, -0.08, 0.08, 0.24]) {
        const half = Math.sqrt((r - 0.045) * (r - 0.045) - y * y);
        t.box("groove", B.x - half, B.x + half, B.y + y - 0.004, B.y + y + 0.004, Math.min(s * (B.half - 0.04), s * (B.half - 0.0275)), Math.max(s * (B.half - 0.04), s * (B.half - 0.0275)));
      }
    }
    m.scope("hoops", () => {
      for (const z of [-0.93, -0.33, 0.33, 0.93]) {
        const c = z * B.half;
        const w = Math.abs(z) > 0.5 ? 0.028 : 0.032;
        m.sweep("black", "z", ring(at(c - w) + 0.011), c - w, ring(at(c + w) + 0.011), c + w);
      }
    });
    m.scope("bung", () => {
      t.cylY("black", B.x, 0, B.y + B.r - 0.03, B.y + B.r + 0.05, 0.09, 12);
      t.cylX("brass", B.x - B.r - 0.1, B.x - B.r + 0.05, 0.3, B.y - 0.22, 0.03, 8);
    });
    m.scope("cradles", () => {
      for (const z of [-0.45, 0.45]) t.box("deck", B.x - 0.42, B.x + 0.42, Y.deck - 0.005, B.y - B.r + 0.14, z - 0.07, z + 0.07);
    });
  });
}

export function drawTender(t: Steam): void {
  frame(t);
  sides(t);
  barrel(t);
  crewman(t, { x: 0.44, z: -0.3, y: Y.deck, facing: -1, pose: "fireman" });
}
