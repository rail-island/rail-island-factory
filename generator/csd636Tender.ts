// The tender of the CSD 636.0 (csd636.ts), the Hungarian type S that became 526.0: a
// flat-sided riveted tank, its coal walls raised behind and drawn in towards the cab over
// two sloping shelves, a tool chest with steps across the rear, two two-axle bogies.
//
// Measured on the works photograph, the one from the rear quarter and the Split ones
// (assets/steam-636), with the cameras solved on the engine: tank 15.42 - 21.47 m behind
// the engine's front buffers and 1.2 - 2.82 m high, walls to 3.35, bunker to 3.65; axles
// evenly 1.62 m apart, the last 20.806 (the published 19,182 mm wheelbase); 22.57 m over
// the rear buffers. The lamps, steps and chest are the Yugoslav 32's of about 1952.
// See docs/models/recognisable-steam.md.
//
// Every length is in metres behind the joint under the cab's roof, y up from the
// rail, z to the right.

import { couplingAndHose, csdNumberPlate, onEnd } from "./csdSteamParts.ts";
import { buffer, CSD636_JOINT, CSD636_PALETTE, rivets } from "./csd636.ts";
import { hoop, line, lying, onSide, panel, sheet, turned } from "./fr241pParts.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import type { Pt, Steam } from "./steamParts.ts";

/** The first of the six tenders' CSD numbers, on plates where the photographs show the Hungarian and Yugoslav ones. */
export const CSD636_TENDER_NUMBER = "526.001";

/** Joint to rear buffer heads. */
export const CSD636_TENDER_END = 22.57 - CSD636_JOINT;
const AXLES = [0.746, 2.366, 3.986, 5.606];
const TANK = { x0: 0.22, x1: 6.27, foot: 1.2, top: 2.82, half: 1.45 };
/** The raised walls of the rear part, and the bunker drawn in before them. */
const WALL = { x0: 2.6, top: 3.34 };
const BUNKER = { x0: 0.42, half: 0.95, top: 3.64 };
const BEAM = 6.75;

function tank(t: Steam): void {
  const m = t.m;
  const { x0, x1, foot, top, half } = TANK;
  m.scope("tank", () => {
    t.box("paint", x0, x1, foot, top, -half, half);
    for (const s of [-1, 1]) {
      // the sheets' joints under double rows of rivets, the edges' angles
      const at = onSide(t, s, half + 0.004);
      for (const x of [1.72, 3.25, 4.78]) {
        sheet(t, "band", at, [[x - 0.05, foot + 0.05], [x + 0.05, foot + 0.05], [x + 0.05, top - 0.05], [x - 0.05, top - 0.05]], [0, 0, s]);
        rivets(m, "strap", onSide(t, s, half + 0.005), Array.from({ length: 13 }, (_, i): Pt => [x, 1.29 + i * 0.12]), [0, 0, s], 0.014, 0.012);
      }
      for (const x of [1.0, 2.5, 4.0, 5.5]) rivets(m, "strap", onSide(t, s, half + 0.001), Array.from({ length: 13 }, (_, i): Pt => [x, 1.29 + i * 0.12]), [0, 0, s], 0.012, 0.01);
      line(t, "strap", at, [0, 0, s], [[x0 + 0.02, foot + 0.02], [x1 - 0.02, foot + 0.02], [x1 - 0.02, top - 0.02], [x0 + 0.02, top - 0.02]], 0.036, { closed: true });
      // the seam where the tank's sloping top meets the side
      line(t, "seam", onSide(t, s, half + 0.007), [0, 0, s], [[0.3, 1.77], [6.2, 1.77]], 0.014);
      line(t, "seam", onSide(t, s, half + 0.007), [0, 0, s], [[0.3, 2.07], [0.72, 2.07], [3.3, 2.69]], 0.014);
      t.sideBox("strap", s, x0 - 0.02, x1 + 0.02, foot - 0.05, foot, 1.0, half + 0.03);
    }
  });
  m.scope("coal walls", () => {
    for (const s of [-1, 1]) {
      // the high wall behind, its front corner rounded; its rim leaning out
      panel(t, "paint", s, [[WALL.x0, top - 0.01], [x1, top - 0.01], [x1, WALL.top - 0.14], [WALL.x0 + 0.12, WALL.top - 0.14], [WALL.x0, WALL.top - 0.3]], half - 0.02, 0.03);
      m.slab("paint", ([[WALL.x0 + 0.12, WALL.top - 0.14, 1.43], [x1 + 0.05, WALL.top - 0.14, 1.43], [x1 + 0.05, WALL.top, 1.48], [WALL.x0 + 0.2, WALL.top, 1.48]] as const).map(([x, y, z]): Vec3 => [t.X(x), y, s * z]), [0, 0, -s * 0.03]);
      // the bunker's side before it, and the bright sloping shelf between
      panel(t, "paint", s, [[BUNKER.x0, top - 0.01], [WALL.x0 + 0.02, top - 0.01], [WALL.x0 + 0.02, 3.5], [BUNKER.x0, BUNKER.top]], BUNKER.half, 0.03);
      m.slab("shelf", ([[0.62, 3.18, BUNKER.half], [WALL.x0, 3.18, BUNKER.half], [WALL.x0, 2.86, 1.42], [0.62, 2.86, 1.42]] as const).map(([x, y, z]): Vec3 => [t.X(x), y, s * z]), [0, -0.02, 0]);
      m.slab("paint", ([[2.82, BUNKER.half - 0.03], [3.42, BUNKER.half - 0.03], [3.12, 1.43], [2.82, 1.43]] as Pt[]).map(([y, z]): Vec3 => [t.X(WALL.x0 + 0.03), y, s * z]), [0.03, 0, 0]);
      m.slab("paint", ([[2.82, BUNKER.half - 0.02], [3.17, BUNKER.half - 0.02], [2.85, 1.42], [2.82, 1.42]] as Pt[]).map(([y, z]): Vec3 => [t.X(0.63), y, s * z]), [-0.02, 0, 0]);
    }
    // the bulkhead behind the crew, a coal door in it
    t.box("paint", BUNKER.x0 - 0.03, BUNKER.x0, top - 0.02, BUNKER.top, -BUNKER.half, BUNKER.half);
    t.box("black", 0.18, 0.215, 1.66, 2.75, -0.5, 0.5);
    t.box("strap", 0.15, 0.178, 1.7, 2.3, -0.4, 0.4);
    t.box("paint", x1 - 0.03, x1, top - 0.01, WALL.top - 0.14, -(half - 0.05), half - 0.05);
    m.slab("paint", [[t.X(x1), WALL.top - 0.14, -1.43], [t.X(x1), WALL.top - 0.14, 1.43], [t.X(x1 + 0.05), WALL.top, 1.48], [t.X(x1 + 0.05), WALL.top, -1.48]], [0.03, 0, 0]);
  });
  m.scope("coal", () => {
    // heaped behind the bulkhead, lower at the rear
    const heap = (w: number, edge: number, crown: number): Pt[] => [[w, top + 0.02], [w, edge], [w * 0.55, edge + (crown - edge) * 0.75], [0, crown], [-w * 0.55, edge + (crown - edge) * 0.75], [-w, edge], [-w, top + 0.02]];
    hoop(t, "coal", BUNKER.x0 + 0.01, heap(0.915, 3.45, 3.6), 2.6, heap(0.915, 3.4, 3.78), true);
    hoop(t, "coal", 2.62, heap(1.39, 3.16, 3.78), 4.4, heap(1.39, 3.16, 3.56), true);
    hoop(t, "coal", 4.4, heap(1.39, 3.16, 3.56), x1 - 0.04, heap(1.39, 3.1, 3.24), true);
    for (let i = 0; i < 15; i++) for (let j = 0; j < 5; j++) {
      const x = 0.75 + i * 0.36 + (j % 2) * 0.16;
      const narrow = x < 2.75;
      const z = (j - 2) * (narrow ? 0.33 : 0.5) + (((i * 7 + j * 3) % 5) - 2) * 0.04;
      const [w, edge, crown] = narrow ? [0.915, 3.42, 3.6 + (x - 0.43) * 0.083] : [1.39, 3.15, x < 4.4 ? 3.78 - (x - 2.62) * 0.124 : 3.56 - (x - 4.4) * 0.175];
      const k = Math.abs(z) / w;
      const y = k < 0.55 ? crown - (k / 0.55) * 0.25 * (crown - edge) : edge + ((1 - k) / 0.45) * 0.75 * (crown - edge);
      const r = 0.1 + ((i * 3 + j * 5) % 4) * 0.022;
      m.loft("coalLump", ngon(5, r, (i + j) * 0.7, t.X(x), z), y - 0.05, ngon(5, r * 0.5, (i + j) * 0.7 + 0.3, t.X(x) + 0.02, z), y + r * 0.45);
    }
  });
}

function rear(t: Steam): void {
  const m = t.m;
  const X = TANK.x1;
  m.scope("rear", () => {
    line(t, "strap", onEnd(t, -1, X, 0.004), [-1, 0, 0], [[-1.41, TANK.foot + 0.03], [1.41, TANK.foot + 0.03], [1.41, TANK.top], [-1.41, TANK.top]], 0.04, { closed: true });
    // the tool chest across the foot, its lid falling to the rear
    const chest = (a: number): Pt[] => [[-a, 1.18], [a, 1.18], [a, 1.86], [a - 0.1, 1.94], [-a + 0.1, 1.94], [-a, 1.86]];
    hoop(t, "paint", X + 0.002, chest(1.2), X + 0.42, chest(1.17), true);
    line(t, "strap", onEnd(t, -1, X + 0.42, 0.004), [-1, 0, 0], [[-1.1, 1.8], [1.1, 1.8]], 0.03);
    for (const s of [-1, 1]) {
      // folded steps, a dark pocket under each tread
      const step = (x: number, y: number, z: number) => {
        t.box("strap", x, x + 0.13, y, y + 0.025, z - 0.17, z + 0.17);
        t.box("inside", x, x + 0.012, y - 0.19, y - 0.005, z - 0.15, z + 0.15);
        for (const e of [-1, 1]) m.slab("strap", [[t.X(x), y, z + e * 0.16], [t.X(x + 0.12), y, z + e * 0.16], [t.X(x), y - 0.17, z + e * 0.16]], [0, 0, -e * 0.012]);
      };
      step(X, 2.65, s * 0.61);
      step(X, 2.32, s * 0.61);
      step(X + 0.42, 1.42, s * 0.75);
      // the lamps on brackets at the upper corners
      const [x, y, z] = [X + 0.33, 2.97, s * 1.2];
      m.scope("lamp", () => {
        lying(t, "black", z, y, [[0.1, x - 0.24], [0.125, x - 0.2], [0.125, x - 0.03]], 10);
        hoop(t, "chrome", x, ngon(12, 0.125, 0, z, y), x - 0.05, ngon(12, 0.133, 0, z, y));
        line(t, "chrome", onEnd(t, -1, x), [-1, 0, 0], ngon(12, 0.115, 0, z, y) as Pt[], 0.022, { closed: true });
        sheet(t, "lampHead", onEnd(t, -1, x, -0.004), ngon(12, 0.106, 0, z, y) as Pt[], [-1, 0, 0]);
        turned(t, "black", x - 0.12, z, [[0.05, y + 0.1], [0.05, y + 0.2], [0.03, y + 0.22]], 7);
        t.box("black", X, x - 0.02, y - 0.16, y - 0.12, z - 0.1, z + 0.1);
        m.slab("black", [[t.X(X), y - 0.16, z - 0.01], [t.X(x - 0.05), y - 0.16, z - 0.01], [t.X(X), y - 0.42, z - 0.01]], [0, 0, 0.02]);
      });
      // the grab irons beside the chest
      m.rod("fitting", [t.X(X + 0.06), 1.35, s * 1.34], [t.X(X + 0.06), 2.3, s * 1.34], 0.016, 5);
      for (const v of [1.38, 2.27]) m.rod("fitting", [t.X(X - 0.02), v, s * 1.34], [t.X(X + 0.06), v, s * 1.34], 0.013, 4);
    }
  });
  m.scope("buffer beam", () => {
    t.box("black", BEAM - 0.1, BEAM, 0.84, 1.17, -1.2, 1.2);
    t.box("frame", 0.1, BEAM - 0.1, 0.92, 1.14, -0.62, 0.62);
    for (const s of [-1, 1]) {
      t.sideBox("black", s, BEAM, BEAM + 0.03, 0.88, 1.17, 0.7, 1.05);
      buffer(t, -1, s, BEAM, CSD636_TENDER_END);
      // the corner steps
      for (const z of [1.08, 1.3]) t.sideBox("black", s, BEAM - 0.08, BEAM - 0.05, 0.44, 1.16, z, z + 0.025);
      for (const y of [0.44, 0.8]) t.sideBox("grey", s, BEAM - 0.24, BEAM + 0.08, y, y + 0.026, 1.06, 1.35);
    }
    couplingAndHose(t, -1, BEAM);
  });
}

/** A bogie's plate frames outside the wheels: a box and leaf spring over each axle, the bright spring plank's housing between them. */
function truck(t: Steam, f: { x0: number; x1: number; y: number }): void {
  const Z = 1.0;
  const xs = AXLES.filter((x) => x > f.x0 && x < f.x1);
  const mid = (xs[0]! + xs[1]!) / 2;
  for (const s of [-1, 1]) {
    panel(t, "grey", s, [[f.x0, 0.66], [f.x1, 0.66], [f.x1, 0.8], [f.x0, 0.8]], Z, 0.04);
    panel(t, "grey", s, [[mid - 0.5, 0.5], [mid - 0.32, 0.36], [mid + 0.32, 0.36], [mid + 0.5, 0.5], [mid + 0.5, 0.66], [mid - 0.5, 0.66]], Z, 0.04);
    t.sideBox("spring", s, mid - 0.31, mid + 0.31, 0.44, 0.86, Z - 0.02, Z + 0.07);
    line(t, "strap", onSide(t, s, Z + 0.073), [0, 0, s], [[mid - 0.28, 0.47], [mid + 0.28, 0.47], [mid + 0.28, 0.83], [mid - 0.28, 0.83]], 0.03, { closed: true });
    for (const x of xs) {
      for (const e of [-1, 1]) t.sideBox("grey", s, x + e * 0.19 - 0.045, x + e * 0.19 + 0.045, 0.26, 0.665, Z - 0.03, Z + 0.03);
      t.sideBox("black", s, x - 0.14, x + 0.14, 0.34, 0.62, 0.84, Z + 0.09);
      t.sideBox("strap", s, x - 0.1, x + 0.1, 0.38, 0.55, Z + 0.09, Z + 0.105);
      for (const [h, y] of [[0.45, 1.03], [0.35, 1.0], [0.24, 0.97]] as const) t.sideBox("fitting", s, x - h, x + h, y - 0.013, y + 0.014, Z - 0.03, Z + 0.06);
      t.sideBox("black", s, x - 0.05, x + 0.05, 0.62, 1.07, Z + 0.002, Z + 0.075);
      for (const e of [-1, 1]) t.m.rod("strap", [t.X(x + e * 0.43), 1.06, s * (Z + 0.02)], [t.X(x + e * 0.45), 0.62, s * (Z + 0.02)], 0.02, 5);
    }
  }
}

export function csd636TenderSpec(): LocoSpec {
  return {
    title: "CSD 636 tender",
    palette: {
      ...CSD636_PALETTE,
      seam: { color: "#4a4d52", roughness: 0.5 },
      shelf: { color: "#5a5c5f", roughness: 0.6 },
      spring: { color: "#4c4e52", roughness: 0.6 },
      coal: { color: "#121212", roughness: 1 },
      coalLump: { color: "#303136", metallic: 0.1, roughness: 0.6 },
    },
    heads: [0, CSD636_TENDER_END],
    beams: { front: false, rear: false },
    bogies: [{ x0: 0.12, x1: 3.0, y: 0.55 }, { x0: 3.36, x1: 6.24, y: 0.55 }],
    ownTruckFrames: true,
    drawOnTruckFrame: truck,
    gear: { wheels: AXLES.map((x) => ({ x, d: 0.95, spokes: 10 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel", leanWheels: true, outerFacesOnly: true },
    extras: (t) => {
      tank(t);
      rear(t);
      t.m.scope("numbers", () => { for (const s of [-1, 1]) csdNumberPlate(t, { side: s, x: 3.99, z: TANK.half }, 2.22, CSD636_TENDER_NUMBER, { w: 0.54, h: 0.19 }); });
    },
  };
}

/** The tender's distant spec. */
export function csd636TenderLod(): LocoSpec {
  return {
    ...csd636TenderSpec(),
    beams: { front: false, y0: 0.84, y1: 1.18, length: [0.3, CSD636_TENDER_END - BEAM], half: 1.2 },
    frame: { x0: 0.12, x1: 6.7, top: 1.1 },
    prisms: [
      { name: "tank", x0: TANK.x0, x1: TANK.x1, half: [[TANK.half, TANK.foot], [TANK.half, TANK.top]] },
      { name: "bunker", x0: BUNKER.x0, x1: WALL.x0, half: [[1.4, TANK.top], [BUNKER.half, 3.2], [BUNKER.half, 3.6]] },
      { name: "coal walls", x0: WALL.x0, x1: TANK.x1, half: [[TANK.half, TANK.top], [TANK.half, WALL.top]] },
    ],
    coal: { x0: 0.6, x1: 6.1, y: 3.34, half: 0.9, rise: 0.4 },
  };
}
