// The tender of the CSD 498.1 (csd498.ts): the stoker tender of the 935 family that
// also follows the 556.0 -- a tank drawn in below its middle, the high rounded coal
// body on it falling in a hollow curve to the rear, a two-axle bogie in front and a
// three-axle one behind.
//
// Measured on the dimensioned drawing (assets/steam-498-1, 46.7 px/m, checked by its
// figures: axles 1800, 1580, 1420 and 1420 mm apart, 1380 to the beam, 650 to the
// buffer heads): axles 0.76, 2.56, 4.14, 5.56 and 6.98 m behind the joint, tank 0.12 -
// 7.99 from 0.92 to 3.08 m, coal body top 4.20 m as far as 6.27, down to 3.16 at 7.8;
// the cross-section and the rear from a photograph of the 556.0506's tender 935.2532.
// See docs/models/recognisable-steam.md.

import { beamLamp, couplingAndHose, csdNumberPlate, csdPalette, grabRail, roundBuffers } from "./csdSteamParts.ts";
import { hoop, line, panel, pipe, type Place } from "./fr241pParts.ts";
import { ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

/** Joint to rear buffer heads. */
export const TENDER_END = 9.009;
const AXLES = [0.759, 2.559, 4.139, 5.559, 6.979];
const D = 1.0;
const TANK = { x0: 0.12, x1: 7.99, foot: 0.92, top: 3.08 };
const BEAM = 8.359;
/** The coal body's crown along its length. */
const CROWN: Pt[] = [[0.14, 4.2], [6.27, 4.2], [6.55, 3.87], [6.82, 3.53], [7.05, 3.35], [7.4, 3.22], [7.86, 3.15]];
/** The slot the coal shows through: where it runs, and its half width. */
const COAL = { x0: 0.5, x1: 6.0, half: 0.62 };

const tankSection = (top: number): Ring => mirrored([[1.35, TANK.foot], [1.44, 1.2], [1.475, 1.7], [1.48, 2.5], [1.47, top - 0.06], [1.42, top]]);

/** The coal body's section with its crown at `top`: round shoulders leaning in. */
const bodySection = (top: number): Ring => {
  const k = (top - 3.06) / (4.2 - 3.06);
  return mirrored([[1.4, 3.06], [1.35, 3.06 + 0.36 * k], [1.18, 3.06 + 0.72 * k], [0.93, 3.06 + 1.0 * k], [0.7, 3.06 + 1.12 * k], [COAL.half, top]]);
};

/** What a class may change of it. */
export interface CsdTenderOptions {
  title: string;
  palette?: Record<string, MaterialSpec>;
  /** Its own number plate ("935.2532") on the sides; none where no photograph shows one. */
  number?: string;
  /** Source x of that plate's middle, 0.95 by default. */
  numberX?: number;
  /** Draws its own rear, from the tank's rear wall to the buffers, in place of the 498.1's (csd556.ts). */
  rear?: (t: Steam) => void;
}

/** Where the tank's rear wall and the rear beam's face stand, the tank's top. */
export const TENDER_REAR = { wall: TANK.x1, beam: BEAM, top: TANK.top };

function tank(t: Steam, o: CsdTenderOptions): void {
  const m = t.m;
  m.scope("tank", () => {
    hoop(t, "paint", TANK.x0, tankSection(TANK.top), TANK.x1, tankSection(TANK.top), true);
    // the raised edge of the deck beside the coal
    for (const s of [-1, 1]) m.slab("paint", ([[0.5, 3.03], [3.11, 3.03], [3.05, 3.21], [0.53, 3.21]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * 1.45]), [0, 0, -s * 0.1]);
  });
  m.scope("tank lining", () => {
    // the red frame a hand's breadth inside the edges, following the lean of the lower side
    const half = (y: number) => { const p: Pt[] = [[1.35, TANK.foot], [1.44, 1.2], [1.475, 1.7], [1.48, 2.5], [1.47, 3.02]]; for (let i = 1; i < p.length; i++) if (y <= p[i]![1]) return p[i - 1]![0] + ((y - p[i - 1]![1]) / (p[i]![1] - p[i - 1]![1])) * (p[i]![0] - p[i - 1]![0]); return 1.47; };
    for (const s of [-1, 1]) {
      const at: Place = ([x, y]) => [t.X(x), y, s * (half(y) + 0.006)];
      const [a, b] = [0.22, 7.9];
      line(t, "lining", at, [0, 0, s], [[a, 1.02], [b, 1.02], [b, 1.2], [b, 1.7], [b, 2.5], [b, 2.98], [a, 2.98], [a, 2.5], [a, 1.7], [a, 1.2]], 0.022, { closed: true });
      if (o.number) csdNumberPlate(t, { side: s, x: o.numberX ?? 0.95, z: 1.48 }, 2.2, o.number, { w: 0.6, h: 0.17 });
      // the footboard along the tank's foot
      t.sideBox("grey", s, 0.1, 8.02, TANK.foot - 0.05, TANK.foot, 1.0, 1.34);
    }
  });
  m.scope("coal bunker", () => {
    for (let i = 0; i + 1 < CROWN.length; i++) hoop(t, "paint", CROWN[i]![0], bodySection(CROWN[i]![1]), CROWN[i + 1]![0], bodySection(CROWN[i + 1]![1]), i === 0 || i === CROWN.length - 2);
    for (const s of [-1, 1]) t.sideBox("grey", s, COAL.x0 - 0.04, COAL.x1 + 0.04, 4.19, 4.23, COAL.half - 0.02, COAL.half + 0.02);
  });
  m.scope("coal", () => {
    const heap = (k: number): Ring => mirrored([[COAL.half - 0.025, 4.0], [COAL.half - 0.025, 4.205], [0.38, 4.205 + 0.13 * k], [0, 4.205 + 0.2 * k]]);
    const xs: Pt[] = [[COAL.x0, 0.1], [1.2, 0.8], [2.7, 1], [4.6, 0.85], [COAL.x1, 0.05]];
    for (let i = 0; i + 1 < xs.length; i++) hoop(t, "coal", xs[i]![0], heap(xs[i]![1]), xs[i + 1]![0], heap(xs[i + 1]![1]), i === 0 || i === xs.length - 2);
    // lumps on the heap
    for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) {
      const x = 0.85 + i * 0.33 + (j % 2) * 0.17;
      const z = (j - 1) * 0.31 + (((i * 7 + j * 3) % 5) - 2) * 0.03;
      const r = 0.13 + ((i * 3 + j * 5) % 4) * 0.022;
      const k = i < 1 || i > 13 ? 0.5 : 0.9;
      const h = 4.205 + (Math.abs(z) < 0.15 ? 0.18 : 0.1) * k;
      m.loft("coalLump", ngon(5, r, (i + j) * 0.7, t.X(x), z), h - 0.05, ngon(5, r * 0.5, (i + j) * 0.7 + 0.3, t.X(x) + 0.02, z), h + r * 0.45);
    }
  });
}

function ends(t: Steam, o: CsdTenderOptions): void {
  const m = t.m;
  m.scope("front end", () => {
    // the coal door plate and the gangway sheet that meets the cab's bellows
    t.box("black", 0.0, TANK.x0 + 0.01, 1.05, 3.95, -0.98, 0.98);
    t.box("frame", 0, 0.5, 0.75, 1.0, -0.3, 0.3);
    for (const s of [-1, 1]) {
      grabRail(t, "steel", [0.06, 1.5, s * 1.42], [0.06, 2.75, s * 1.42], [0.1, 0, 0]);
      steps(t, s, 0.42);
    }
  });
  if (o.rear) return o.rear(t);
  m.scope("rear", () => {
    const X = TANK.x1;
    const face: Place = ([z, y]) => [t.X(X) - 0.004, y, z];
    line(t, "lining", face, [-1, 0, 0], [[-1.3, 1.1], [1.3, 1.1], [1.36, 1.6], [1.37, 2.5], [1.36, 2.95], [-1.36, 2.95], [-1.37, 2.5], [-1.36, 1.6]], 0.022, { closed: true });
    // the rounded lip across the tank's top edge
    m.sweep("paint", "z", ngon(8, 0.07, 0, t.X(X - 0.01), TANK.top - 0.05), -1.42, ngon(8, 0.07, 0, t.X(X - 0.01), TANK.top - 0.05), 1.42);
    // the middle ladder, its stiles bent over the deck
    for (const z of [-0.17, 0.17]) pipe(t, "black", [[X + 0.12, 1.55, z], [X + 0.12, 3.2, z], [X + 0.07, 3.34, z], [X - 0.04, 3.38, z], [X - 0.13, 3.3, z], [X - 0.15, 3.12, z]], 0.02, 5);
    for (let i = 0; i < 6; i++) t.box("strap", X + 0.09, X + 0.15, 1.62 + i * 0.29, 1.645 + i * 0.29, -0.165, 0.165);
    for (const z of [-0.17, 0.17]) for (const y of [1.6, 2.9]) t.box("black", X, X + 0.11, y, y + 0.03, z - 0.012, z + 0.012);
    // the rail over the lamps, the corner handrails
    m.rod("fitting", [t.X(X + 0.05), 1.62, -0.95], [t.X(X + 0.05), 1.62, 0.95], 0.016, 5);
    for (const s of [-1, 1]) {
      grabRail(t, "black", [X + 0.06, 1.24, s * 1.2], [X + 0.06, 2.3, s * 1.2], [-0.08, 0, 0], 0.018);
      grabRail(t, "black", [X - 0.42, 3.24, s * 1.24], [X - 0.1, 3.24, s * 1.24], [0, -0.19, 0]);
      t.box("fitting", X, X + 0.05, 1.605, 1.635, s * 0.95 - 0.015, s * 0.95 + 0.015);
      beamLamp(t, -1, BEAM - 0.04, 1.5, s * 0.86, 1.3, { body: "black" });
    }
    // the coal body's rear hatch on the slope
    const slope: Place = ([z, k]) => [t.X(6.62 + 0.4 * k) - 0.012, 3.79 - 0.43 * k + 0.012, z];
    m.slab("grey", ([[-0.32, 0], [0.32, 0], [0.32, 0.9], [-0.32, 0.9]] as Pt[]).map(slope), [0.02, -0.02, 0]);
    pipe(t, "black", [[X + 0.05, 1.62, 0.86], [X + 0.05, 3.0, 0.86], [X - 0.04, 3.13, 0.86], [X - 0.3, 3.2, 0.86]], 0.018, 4);
  });
  m.scope("buffer beam", () => {
    t.box("beam", BEAM - 0.14, BEAM, 0.87, 1.26, -1.1, 1.1);
    t.box("grey", X_DECK, BEAM + 0.02, 1.262, 1.3, -1.12, 1.12);
    t.box("frame", 7.6, BEAM - 0.13, 0.85, 1.2, -0.95, 0.95);
    roundBuffers(t, -1, BEAM, TENDER_END);
    couplingAndHose(t, -1, BEAM);
    // the brake reservoir under it, across the tender
    m.sweep("black", "z", ngon(10, 0.16, 0, t.X(BEAM - 0.39), 0.62), -0.75, ngon(10, 0.16, 0, t.X(BEAM - 0.39), 0.62), 0.75);
    for (const s of [-1, 1]) steps(t, s, BEAM - 0.17);
  });
}

/** Two steps on their hangers at source x, beside the frame. */
export function steps(t: Steam, s: number, x: number): void {
  for (const y of [0.42, 0.78]) t.sideBox("grey", s, x - 0.16, x + 0.16, y, y + 0.03, 1.06, 1.4);
  for (const e of [-1, 1]) t.m.slab("black", [[t.X(x + e * 0.13), 1.0, s * 1.02], [t.X(x + e * 0.13), 1.0, s * 1.12], [t.X(x + e * 0.13), 0.41, s * 1.2], [t.X(x + e * 0.13), 0.41, s * 1.1]], [-0.02, 0, 0]);
}

const X_DECK = TANK.x1 + 0.02;

/** A bogie's plate frames outside the wheels: horn guides and roller boxes, a leaf spring over each on hangers. */
function truck(t: Steam, f: { x0: number; x1: number; y: number }): void {
  const Z = 1.02;
  const xs = AXLES.filter((x) => x > f.x0 && x < f.x1);
  for (const s of [-1, 1]) {
    // the plate dips between the axles to its lower edge and rises to the headstocks
    for (let i = 0; i + 1 < xs.length; i++) panel(t, "grey", s, [[xs[i]! + 0.24, 0.3], [xs[i + 1]! - 0.24, 0.3], [xs[i + 1]! - 0.24, 0.79], [xs[i]! + 0.24, 0.79]], Z, 0.05);
    panel(t, "grey", s, [[f.x0, 0.62], [xs[0]! - 0.24, 0.32], [xs[0]! - 0.24, 0.79], [f.x0, 0.79]], Z, 0.05);
    panel(t, "grey", s, [[xs.at(-1)! + 0.24, 0.32], [f.x1, 0.62], [f.x1, 0.79], [xs.at(-1)! + 0.24, 0.79]], Z, 0.05);
    for (const x of xs) {
      t.sideBox("black", s, x - 0.23, x + 0.23, 0.3, 0.7, 0.84, Z + 0.03);
      for (const dy of [0.38, 0.6]) t.sideBox("strap", s, x - 0.29, x + 0.29, dy, dy + 0.06, Z - 0.02, Z + 0.055);
      const c = ngon(12, 0.14, 0, t.X(x), 0.5);
      t.m.sweep("strap", "z", c, s * (Z + 0.03), c, s * (Z + 0.1), true);
      t.m.sweep("fitting", "z", ngon(8, 0.06, 0, t.X(x), 0.5), s * (Z + 0.1), ngon(8, 0.05, 0, t.X(x), 0.5), s * (Z + 0.125), true);
      // the leaf spring: long and short leaves in a buckle, a hanger with its eye at each end
      for (const [h, y] of [[0.52, 0.815], [0.4, 0.785], [0.26, 0.755]] as const) t.sideBox("fitting", s, x - h, x + h, y - 0.013, y + 0.015, Z - 0.03, Z + 0.06);
      t.sideBox("black", s, x - 0.06, x + 0.06, 0.7, 0.86, Z - 0.04, Z + 0.075);
      for (const e of [-1, 1]) {
        t.m.rod("fitting", [t.X(x + e * 0.52), 0.86, s * (Z + 0.03)], [t.X(x + e * 0.54), 0.54, s * (Z + 0.03)], 0.02, 4);
        t.cylZ("strap", x + e * 0.54, 0.53, s * (Z + 0.0), s * (Z + 0.07), 0.055, 6);
      }
    }
  }
}

/** The tender's spec: the 498.1's; a sister class passes its own title, colours and number. */
export function csdTender(paint: string, o: CsdTenderOptions): LocoSpec {
  return {
    title: o.title,
    palette: csdPalette(paint, { coalLump: { color: "#303136", metallic: 0.1, roughness: 0.6 }, ...o.palette }),
    heads: [0, TENDER_END],
    beams: { front: false, rear: false },
    bogies: [{ x0: 0.12, x1: 3.2, y: 0.55 }, { x0: 3.5, x1: 7.62, y: 0.55 }],
    ownTruckFrames: true,
    drawOnTruckFrame: truck,
    gear: { wheels: AXLES.map((x) => ({ x, d: D, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel", leanWheels: true, outerFacesOnly: true },
    extras: (t) => {
      tank(t, o);
      ends(t, o);
      t.box("frame", 0.2, 7.95, 0.72, TANK.foot + 0.02, -0.6, 0.6);
    },
  };
}

/** The tender's distant spec. */
export function csdTenderLod(paint: string, o: CsdTenderOptions): LocoSpec {
  const s = csdTender(paint, o);
  return {
    ...s,
    beams: { front: false, y0: 0.87, y1: 1.26, length: [0.3, TENDER_END - BEAM], half: 1.1 },
    frame: { x0: 0.2, x1: 8.2, top: 0.95 },
    prisms: [
      { name: "tank", x0: TANK.x0, x1: TANK.x1, half: [[1.36, TANK.foot], [1.47, 1.5], [1.47, TANK.top]] },
      { name: "coal body", x0: TANK.x0, x1: 6.5, half: [[1.4, TANK.top], [1.18, 3.78], [0.7, 4.2]] },
    ],
    coal: { x0: 0.6, x1: 5.9, y: 4.2, half: 0.6, rise: 0.2 },
  };
}
