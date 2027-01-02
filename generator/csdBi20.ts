// CSD Bi20: a short two-axle compartment coach with open end platforms, drawn from photographs on
// the vlakosimdb frame (assets/csd-bi20/SOURCES.md says which car each feature comes from).
// Source x runs from the rear buffer heads (0) to the front ones (12.6), Factory x = source x - 6.3.
//
// Measured, m over the rail (Ci 3-9425 at 87 px/m over its lettered wheelbase of 8.0 m, 286 px/m over its wheel):
//   side foot 1.10, panes 2.11..3.03 and 0.72 wide, ventilators 3.1..3.27, crown 3.75 (raster 3.8)
//   wheels 0.96 across, solid; springs 2.1 long; solebar's foot 0.91; treads 0.96, 0.76 and 0.51, each further out
//   end door 0.65 wide; end rail 1.0 over the platform, gate grips to 2.35; roof step board 0.3 over the crown
// From the raster: length, axles, six doors at a 1.7 m pitch, the roof's 14 cover strips, the truss.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { rods } from "./coachKit.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";

/** The lettering: no compartment coach of CSD was photographed with its number. */
export const BI20_NUMBER = {
  number: "Bi 3-1820",
  source: "illustrative: no photo of the type; the national format of the photographed Ci 3-9425",
} as const;

const L = 12.6;
/** The body's half width, its foot and eaves; where the body starts and ends; the roof's ends. */
const HW = 1.4, FOOT = 1.12, EAVE = 3.28;
const WALL: Pt = [1.1, 11.5];
const TIP: Pt = [0.3, 12.3];
const AXLES = [2.4, 10.3] as const;
const R = 0.48;
/** The platform's floor, its rail's top. */
const DECK = 1.12, RAIL = 2.13;

/** The six doors: the outline, and the pane frame on each leaf. */
const DOORS: Box[] = [0, 1, 2, 3, 4, 5].map((k) => ({ x0: 1.6 + 1.7 * k, x1: 2.5 + 1.7 * k, y0: 1.2, y1: 3.06 }));
const pane = (d: Box): Box => ({ x0: d.x0 + 0.1, x1: d.x1 - 0.1, y0: 2.11, y1: 3.02 });

/** The roof's cross section, eaves to crown, half of it (z, y). */
const ARCH: Pt[] = [[1.5, 3.3], [1.465, 3.4], [1.36, 3.49], [1.13, 3.595], [0.86, 3.68], [0.58, 3.742], [0.29, 3.785], [0, 3.8]];
/** A half outline and its mirror image, from -z to +z. */
const mirrored = (half: Pt[]): Pt[] => [...half.map(([z, y]): Pt => [-z, y]), ...half.slice(0, -1).reverse()];
/** Both halves from -z to +z, scaled across by `k` and moved by `dy`, never under the eaves. */
const arch = (k = 1, dy = 0, half: Pt[] = ARCH): Pt[] =>
  [...half.map(([z, y]): Pt => [-z * k, Math.max(3.3, y + dy)]), ...half.slice(0, -1).reverse().map(([z, y]): Pt => [z * k, Math.max(3.3, y + dy)])];
/** The platform vault's ceiling, 5 cm under the roof's skin. */
const CEILING = arch(0.97, -0.05);

function onSide(c: Coach, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  block(c.m, mat, c.X(x0), c.X(x1), y0, y1, ...side(s, z0, z1));
}

/** A polygon (Factory x, y) swept across z0..z1 of side s. */
function plateOn(m: MeshBuilder, mat: string, s: number, ring: Ring, z0: number, z1: number): void {
  const [a, b] = side(s, z0, z1);
  m.sweep(mat, "z", ring, a, ring, b);
}

/** The side's skin at height y, off the axis (`sideSection`). */
const skin = (y: number): number => (y >= 1.75 ? HW : y >= 1.4 ? 1.385 + ((y - 1.4) / 0.35) * 0.015 : 1.345 + ((y - FOOT) / 0.28) * 0.04);

/** A strip proud of side s over x0..x1, y0..y1, laid on the skin: its face and the edges that show. */
function rib(c: Coach, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, proud = 0.012): void {
  const ys = [y0, ...[1.4, 1.75].filter((y) => y > y0 + 0.01 && y < y1 - 0.01), y1];
  const P = (x: number, y: number, d: number): Vec3 => [c.X(x), y, s * (skin(y) + d)];
  const quad = (a: Vec3, b: Vec3, d: Vec3, e: Vec3, out: Vec3) => c.m.facets(mat, [a, b, d, a, d, e], out);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    quad(P(x0, a, proud), P(x1, a, proud), P(x1, b, proud), P(x0, b, proud), [0, 0, s]);
    if (y1 - y0 < x1 - x0) continue;
    for (const [x, n] of [[x0, -1], [x1, 1]] as const) quad(P(x, a, proud), P(x, b, proud), P(x, b, -0.002), P(x, a, -0.002), [n, 0, 0]);
  }
  if (y1 - y0 < x1 - x0) for (const [y, n] of [[y0, -1], [y1, 1]] as const) quad(P(x0, y, proud), P(x1, y, proud), P(x1, y, -0.002), P(x0, y, -0.002), [0, n, 0]);
}

function volumes(): { body: Volume; roof: Volume } {
  const body: Volume = {
    name: "body",
    // the side draws in a little below the waist
    section: [[-1.345, FOOT], [1.345, FOOT], [1.385, 1.4], [HW, 1.75], [HW, EAVE], [-HW, EAVE], [-HW, 1.75], [-1.385, 1.4]],
    plan: [[WALL[0], HW], [WALL[1], HW]],
    bands: [[FOOT, EAVE, "green"]],
    endPaint: "green",
  };
  const roof: Volume = { name: "roof", section: arch(), plan: [[WALL[0], 1.5], [WALL[1], 1.5]], bands: [[3.3, 3.9, "roof"]] };
  return { body, roof };
}

/** One compartment door on side s: the leaf that swings out with its drop window and furniture. */
function compartmentDoor(c: Coach, body: Volume, s: number, d: Box, i: number): void {
  const w = pane(d);
  c.door(body, s, d, "green", {
    opens: { kind: "swing", leaves: 1, outward: true },
    leafWork: () => {
      // the builder the leaf is drawn into, not the coach's own (Coach.door)
      const m = c.m;
      m.scope("window 1", () => {
        c.window(body, s, w, { frame: "brass", fw: 0.055 });
        // the drop light's own taller bottom rail with its strap button, and the sill under it
        m.scope("rail", () => c.sidePanel(body, "brass", s, { x0: w.x0 + 0.05, x1: w.x1 - 0.05, y0: w.y0 + 0.05, y1: w.y0 + 0.13 }, 0.027, 0.01));
        m.scope("sill", () => onSide(c, "bead", s, w.x0 - 0.02, w.x1 + 0.02, w.y0 - 0.035, w.y0 - 0.004, HW + 0.005, HW + 0.045));
      });
      m.scope("furniture", () => {
        // the lever handle and the turn latch under it, on the free edge
        const xh = d.x1 - 0.085;
        for (const [y, len] of [[1.86, 0.15], [1.5, 0.09]] as const) {
          const z = skin(y);
          m.scope("handle", () => {
            rib(c, "iron", s, xh - 0.02, xh + 0.02, y - 0.07, y + 0.05, 0.022);
            rods(m, "bright", [[c.X(xh + 0.012), y, s * (z + 0.05)], [c.X(xh - len), y + 0.012, s * (z + 0.05)]], 0.012, 5);
          });
        }
        // the hinge straps
        for (const y of [1.45, 1.95, 2.9]) {
          m.scope("hinge", () => rib(c, "iron", s, d.x0 + 0.03, d.x0 + (y > 2.1 ? 0.085 : 0.13), y - 0.025, y + 0.025, 0.019));
        }
      });
      // the leaf's rebate: dark edges reaching in behind its face, so no slit shows round it
      m.scope("rebate", () => {
        const [x0, x1, y0, y1] = [d.x0 + 0.027, d.x1 - 0.027, d.y0 + 0.027, d.y1 - 0.027];
        const ys = [y0, 1.4, 1.75, y1];
        const edge = (xa: number, ya: number, xb: number, yb: number, out: Vec3) => {
          const P = (x: number, y: number, z: number): Vec3 => [c.X(x), y, s * (skin(y) + z)];
          const [p, q, u, v] = [P(xa, ya, 0.0075), P(xb, yb, 0.0075), P(xb, yb, -0.02), P(xa, ya, -0.02)];
          m.facets("seam", [p, q, u, p, u, v], out);
        };
        for (let k = 0; k < 3; k++) { edge(x0, ys[k]!, x0, ys[k + 1]!, [-1, 0, 0]); edge(x1, ys[k]!, x1, ys[k + 1]!, [1, 0, 0]); }
        edge(x0, y0, x1, y0, [0, -1, 0]);
        edge(x0, y1, x1, y1, [0, 1, 0]);
      });
      // the class numeral of the end compartments
      if (i === 0 || i === 5) m.scope("class mark", () => c.numeral(body, s, "2", (d.x0 + d.x1) / 2, 1.58, 0.3, 0.014));
    },
  });
}

/** The side s: doors under their ventilator hoods, grab irons, cover strips, mouldings and lettering. */
function sideWork(c: Coach, body: Volume, s: number): void {
  const m = c.m;
  DOORS.forEach((d, i) => m.scope(`door ${i + 1}`, () => compartmentDoor(c, body, s, d, i)));
  m.scope("ventilators", () => {
    for (const d of DOORS) {
      const w = pane(d);
      const [a, b] = [c.X(w.x0 - 0.02), c.X(w.x1 + 0.02)];
      // a lid hung from its top edge over the dark slot
      const lid: Ring = ([[HW - 0.01, 3.225], [HW + 0.014, 3.225], [HW + 0.08, 3.125], [HW + 0.066, 3.115], [HW - 0.01, 3.115]] as Pt[]).map(([z, y]) => [s * z, y]);
      m.sweep("hood", "x", lid, a, lid, b);
      rib(c, "slot", s, w.x0, w.x1, 3.085, 3.118, 0.05);
    }
  });
  m.scope("beading", () => {
    // a cover strip beside each door and a moulding between them at the foot of the panes
    const strips = DOORS.flatMap((d) => [d.x0 - 0.085, d.x1 + 0.05]);
    for (const x of strips) rib(c, "bead", s, x, x + 0.035, FOOT + 0.03, EAVE - 0.035);
    const rows: Pt[] = [[WALL[0] + 0.06, strips[0]!], ...[1, 3, 5, 7, 9].map((k): Pt => [strips[k]! + 0.035, strips[k + 1]!]), [strips[11]! + 0.035, WALL[1] - 0.06]];
    for (const [a, b] of rows) rib(c, "bead", s, a + 0.001, b - 0.001, 2.055, 2.087, 0.01);
    for (const [a, b] of [[WALL[0] + 0.004, WALL[0] + 0.055], [WALL[1] - 0.055, WALL[1] - 0.004]] as const) rib(c, "bead", s, a, b, FOOT + 0.008, EAVE - 0.035, 0.014);
    // the cornice under the roof's edge and the foot strip
    onSide(c, "bead", s, WALL[0] + 0.01, WALL[1] - 0.01, EAVE - 0.03, 3.297, HW - 0.02, HW + 0.03);
    rib(c, "bead", s, WALL[0] + 0.06, WALL[1] - 0.06, FOOT + 0.006, FOOT + 0.028);
  });
  m.scope("grab irons", () => {
    // one beside the free edge of each door but the third, whose place the number takes, and the long one at each platform
    const grabs: Array<[number, number, number]> = [...DOORS.filter((_, i) => i !== 2).map((d): [number, number, number] => [d.x1 + 0.17, 1.5, 1.98]), [WALL[0] + 0.16, 1.42, 2.4], [WALL[1] - 0.12, 1.42, 2.4]];
    for (const [x, y0, y1] of grabs) {
      const [za, zb] = [skin(y0), skin(y1)];
      const [a, b]: [Vec3, Vec3] = [[c.X(x), y0 + 0.03, s * (za + 0.055)], [c.X(x), y1 - 0.03, s * (zb + 0.055)]];
      m.rod("iron", a, b, 0.013, 4);
      m.rod("iron", [c.X(x), y0, s * (za - 0.04)], a, 0.013, 4, false);
      m.rod("iron", b, [c.X(x), y1, s * (zb - 0.04)], 0.013, 4, false);
    }
  });
  // on the panel between the third and fourth doors, as the raster has it
  m.scope("running number", () => c.inscription(body, s, 6.3, [{ text: "\u010cSD", y: 1.78, h: 0.16 }, { text: BI20_NUMBER.number, y: 1.6, h: 0.078 }], 0.006));
}

/** Strips between two arches of equal length: the quads from a[i] to b[i], facing `out`. */
function band(c: Coach, mat: string, a: Vec3[], b: Vec3[], out: (i: number) => Vec3): void {
  for (let i = 0; i + 1 < a.length; i++) c.m.facets(mat, [a[i]!, a[i + 1]!, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!], out(i));
}

/** The outward (sign 1) or inward (-1) normal of an arch's segment i. */
const up = (pts: Pt[], sign: number) => (i: number): Vec3 => {
  const [p, q] = [pts[i]!, pts[i + 1]!];
  return [0, sign * (q[0] - p[0]), -sign * (q[1] - p[1])];
};

/** The roof over platform e: a thin vault with a boarded ceiling, a green fascia round its end and the gable over the end wall. */
function vault(c: Coach, e: number): void {
  const m = c.m;
  const k = e > 0 ? 1 : 0;
  const [xw, xt] = [c.X(WALL[k]!), c.X(TIP[k]!)];
  const at = (x: number, pts: Pt[]): Vec3[] => pts.map(([z, y]) => [x, y, z]);
  const skinPts = arch();
  m.scope("vault", () => {
    band(c, "roof", at(xw, skinPts), at(xt, skinPts), up(skinPts, 1));
    band(c, "ceiling", at(xw, CEILING), at(xt, CEILING), up(CEILING, -1));
    for (const s of [-1, 1]) block(m, "roof", Math.min(xw, xt), Math.max(xw, xt), 3.285, 3.3, ...side(s, 1.45, 1.5));
  });
  m.scope("fascia", () => {
    const [x0, x1] = [xt - e * 0.03, xt + e * 0.012];
    const hi = arch(1.006, 0.01), lo = mirrored([[1.49, 3.17], [1.45, 3.172], [1.36, 3.18], [1.13, 3.25], [0.88, 3.55], [0.58, 3.632], [0.29, 3.675], [0, 3.69]]);
    band(c, "fascia", at(x1, hi), at(x1, lo), () => [e, 0, 0]);
    band(c, "fascia", at(x0, hi), at(x0, lo), () => [-e, 0, 0]);
    band(c, "fascia", at(x0, hi), at(x1, hi), up(hi, 1));
    band(c, "fascia", at(x0, lo), at(x1, lo), up(lo, -1));
    for (const i of [0, hi.length - 1]) band(c, "fascia", [at(x0, hi)[i]!, at(x0, lo)[i]!], [at(x1, hi)[i]!, at(x1, lo)[i]!], () => [0, 0, i ? 1 : -1]);
  });
  m.scope("gable", () => m.slab("green", [[xw + e * 0.005, 3.284, -1.455], ...at(xw + e * 0.005, CEILING), [xw + e * 0.005, 3.284, 1.455]], [-e * 0.02, 0, 0]));
  m.scope("ceiling lamp", () => {
    const x = (xw + xt) / 2;
    m.loft("dome", ngon(10, 0.05, 0, x, 0), 3.66, ngon(10, 0.11, 0, x, 0), 3.752, false);
    m.cap("dome", ngon(10, 0.05, 0, x, 0), 3.66, false);
  });
}

/** The roof's cover strips, its two walkway planks and the step board on brackets over each end. */
function roofWork(c: Coach): void {
  const m = c.m;
  m.scope("cover strips", () => {
    // proud of the skin, its ends running out into it over the eaves
    const r: Pt[] = [[-1.482, 3.351], ...arch(1.003, 0.007).slice(1, -1), [1.482, 3.351]];
    for (const px of [9, 16, 24, 33, 41, 50, 58, 67, 75, 84, 92, 101, 109, 116]) {
      const at = (x: number): Vec3[] => r.map(([z, y]): Vec3 => [c.X(x), y, z]);
      band(c, "roofSeam", at(px / 10 + 0.02), at(px / 10 + 0.08), up(r, 1));
    }
  });
  m.scope("gutters", () => {
    for (const s of [-1, 1]) { const g = ngon(6, 0.022, 0, s * 1.495, 3.302); m.sweep("roofSeam", "x", g, c.X(TIP[0] + 0.03), g, c.X(TIP[1] - 0.03)); }
  });
  m.scope("walkway", () => { for (const s of [-1, 1]) onSide(c, "plank", s, 0.55, L - 0.55, 3.835, 3.87, 0.012, 0.2); });
  m.scope("walkway bearers", () => { for (let k = 0; k < 3; k++) onSide(c, "iron", 1, 0.8 + k * 5.47, 0.86 + k * 5.47, 3.77, 3.836, -0.19, 0.19); });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front step" : "rear step", () => {
    const x = (d: number) => c.X(TIP[e > 0 ? 1 : 0]!) - e * d;
    const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(x(d0), x(d1)), Math.max(x(d0), x(d1)), y0, y1, z0, z1);
    for (const d of [-0.06, 0.1]) box("plate", d, d + 0.145, 4.03, 4.06, -0.5, 0.5);
    for (const z of [-0.3, 0.3]) {
      rods(m, "iron", [[x(0.03), 4.03, z], [x(0.1), 3.77, z * 0.8]], 0.016, 5);
      rods(m, "iron", [[x(0.2), 4.03, z], [x(0.3), 3.77, z * 0.8]], 0.016, 5);
      // the bowed hand irons at the roof's shoulder
      const k = Math.sign(z);
      rods(m, "iron", [[x(0.12), 3.6, k * 1.06], [x(0.12), 3.74, k * 1.08], [x(0.12), 3.8, k * 1.0], [x(0.12), 3.67, k * 0.86]], 0.013, 5);
    }
  });
}

/** The end wall's door with its pane, handle and hand irons, between cover strips. */
function endWall(c: Coach, body: Volume, e: number): void {
  const m = c.m;
  const x = c.X(WALL[e > 0 ? 1 : 0]!);
  m.scope("end door", () => {
    c.door(body, e, { x0: -0.36, y0: 1.2, x1: 0.36, y1: 3.1 }, "green", { end: true });
    m.scope("window", () => c.window(body, e, { x0: -0.24, y0: 2.1, x1: 0.24, y1: 3.0 }, { end: true, frame: "brass", fw: 0.045 }));
    m.scope("handle", () => rods(m, "bright", [[x, 1.95, e * 0.28], [x + e * 0.05, 1.95, e * 0.28], [x + e * 0.05, 1.96, e * 0.16]], 0.012, 5));
  });
  m.scope("end beading", () => {
    // a moulding over the joint of wall and gable
    block(m, "bead", Math.min(x - e * 0.02, x + e * 0.02), Math.max(x - e * 0.02, x + e * 0.02), 3.26, 3.305, -1.39, 1.39);
    for (const z of [-0.9, -0.42, 0.42, 0.9]) c.endPanel(body, "bead", e, { x0: z - 0.018, x1: z + 0.018, y0: 1.16, y1: 3.24 }, 0.012, 0.01);
    for (const s of [-1, 1]) {
      const [a, b] = side(s, 1.3, 1.338);
      c.endPanel(body, "bead", e, { x0: a, x1: b, y0: 1.16, y1: 3.24 }, 0.012, 0.01);
    }
    for (const z of [-0.5, 0.5]) rods(m, "iron", [[x - e * 0.04, 1.5, z], [x + e * 0.055, 1.53, z], [x + e * 0.055, 2.1, z], [x - e * 0.04, 2.13, z]], 0.013, 4, false);
  });
}

/** The open platform e: floor, end rail with its gate and folded bridge plate, side bars, roof rods, steps, and the hand brake at the rear. */
function platform(c: Coach, e: number): void {
  const m = c.m;
  const tip = c.X(TIP[e > 0 ? 1 : 0]!);
  /** Factory x a distance d inside the platform's outer edge. */
  const x = (d: number) => tip - e * d;
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(x(d0), x(d1)), Math.max(x(d0), x(d1)), y0, y1, z0, z1);
  m.scope("platform", () => {
    for (let k = 0; k < 5; k++) box("plank", k * 0.16 - 0.02, k * 0.16 + 0.132, DECK - 0.045, DECK, -1.27, 1.27);
    box("underframe", 0.002, 0.795, 1.0, DECK - 0.04, -1.24, 1.24);
    // the red plate with the weight and seats
    for (const s of [-1, 1]) box("signalRed", 0.28, 0.54, 1.008, 1.068, ...side(s, 1.235, 1.25));
  });
  const xr = x(0.06);
  m.scope("railings", () => {
    const post = (z: number, top: number, r = 0.017) => rods(m, "iron", [[xr, DECK - 0.01, z], [xr, top, z]], r, r < 0.015 ? 4 : 6, r >= 0.02);
    for (const s of [-1, 1]) {
      // the corner post with its collars, and the thin rod on to the roof
      post(s * 1.2, RAIL + 0.03, 0.022);
      for (const y of [1.18, 1.95, RAIL]) rods(m, "iron", [[xr, y - 0.02, s * 1.2], [xr, y + 0.02, s * 1.2]], 0.034, 6);
      rods(m, "iron", [[xr, RAIL, s * 1.2], [xr, 3.43, s * 1.2]], 0.013, 5);
      for (const z of [0.42, 0.55, 0.68, 1.08]) post(s * z, RAIL - 0.01, z === 0.42 ? 0.02 : 0.009);
      for (const [y, h] of [[RAIL - 0.02, 0.018], [1.97, 0.014], [1.2, 0.014]] as const) box("iron", 0.045, 0.075, y, y + h, ...side(s, 0.41, 1.21));
      // the folded side plate with its red reflector
      box("plate", 0.085, 0.1, 1.2, 1.94, ...side(s, 0.76, 1.03));
      box("signalRed", 0.02, 0.084, 1.52, 1.58, ...side(s, 0.865, 0.925));
      box("plate", 0.03, 0.045, 1.24, 1.9, ...side(s, 0.79, 1.0));
      // the gate: two leaves meeting in the middle, their grips bowed up over the rail
      rods(m, "iron", [[xr, 1.18, s * 0.05], [xr, 2.24, s * 0.05], [xr, 2.34, s * 0.1], [xr, 2.33, s * 0.17], [xr, RAIL - 0.02, s * 0.37], [xr, 1.18, s * 0.37]], 0.015, 5);
      for (const z of [0.16, 0.27]) rods(m, "iron", [[xr, 1.19, s * z], [xr, 1.96, s * z]], 0.009, 4, false);
      for (const y of [1.19, 1.96]) box("iron", 0.05, 0.07, y, y + 0.016, ...side(s, 0.05, 0.37));
      // the bowed handrail outside the corner
      rods(m, "iron", [[xr, 2.08, s * 1.2], [xr, 2.05, s * 1.32], [xr, 1.94, s * 1.38], [xr, 1.34, s * 1.38], [xr, 1.2, s * 1.33], [xr, 1.1, s * 1.22]], 0.015, 5);
      // the bar closing the side, with its stay
      const wall = x(0.79);
      rods(m, "iron", [[xr, RAIL - 0.03, s * 1.24], [wall, RAIL - 0.03, s * 1.24]], 0.015, 5);
      rods(m, "iron", [[x(0.1), 1.22, s * 1.24], [x(0.74), RAIL - 0.05, s * 1.24]], 0.01, 5);
      box("iron", 0.765, 0.795, RAIL - 0.07, RAIL + 0.01, ...side(s, 1.2, 1.275));
    }
  });
  m.scope("folded grille", () => box("plate", 0.085, 0.12, 1.3, 2.26, -0.055, 0.055));
  m.scope("bridge plate", () => {
    // folded up against the gate, on its hinge
    m.slab("plate", [[x(0.0), 1.15, -0.4], [x(0.0), 1.15, 0.4], [x(0.025), 1.74, 0.35], [x(0.025), 1.74, -0.35]], [-e * 0.015, 0, 0]);
    rods(m, "iron", [[x(-0.01), 1.14, -0.42], [x(-0.01), 1.14, 0.42]], 0.02, 6);
    for (const z of [-0.22, 0.22]) m.slab("iron", [[x(-0.004), 1.17, z - 0.02], [x(-0.004), 1.17, z + 0.02], [x(0.02), 1.7, z + 0.02], [x(0.02), 1.7, z - 0.02]], [-e * 0.006, 0, 0]);
  });
  m.scope("steps", () => {
    // three treads a side, each wider and further out than the one above, on two strap hangers
    const treads: Array<[number, number, number, number, number]> = [[0.05, 0.76, 0.91, 1.2, 1.38], [-0.1, 0.78, 0.69, 1.2, 1.46], [-0.2, 0.8, 0.45, 1.26, 1.53]];
    for (const s of [-1, 1]) {
      for (const [d0, d1, y, z0, z1] of treads) {
        box("plank", d0, d1, y, y + 0.045, ...side(s, z0, z1));
        for (const d of [0.14, 0.66]) box("iron", d, d + 0.04, y - 0.022, y - 0.001, ...side(s, z0 - 0.06, z1 - 0.03));
      }
      for (const d of [0.142, 0.662]) m.slab("iron", [[x(d), 1.06, s * 1.17], [x(d), 1.06, s * 1.2], [x(d), 0.43, s * 1.25], [x(d), 0.43, s * 1.22]], [-e * 0.036, 0, 0]);
    }
  });
  if (e < 0) m.scope("hand brake", () => {
    const [xb, z] = [x(0.2), 0.9];
    rods(m, "iron", [[xb, DECK, z], [xb, 1.3, z]], 0.035, 8);
    rods(m, "steel", [[xb, 1.3, z], [xb, 2.2, z]], 0.02, 6);
    rods(m, "iron", [[xb, 2.0, z], [xb, 2.1, z]], 0.036, 8);
    rods(m, "iron", [[xb, 2.2, z], [xb, 2.26, z]], 0.032, 8);
    // the crank with its two red grips
    rods(m, "iron", [[xb, 2.24, z + 0.09], [xb, 2.24, z - 0.24]], 0.014, 5);
    rods(m, "signalRed", [[xb, 2.24, z + 0.07], [xb, 2.24, z + 0.17]], 0.021, 6);
    rods(m, "signalRed", [[xb, 2.23, z - 0.23], [xb, 2.4, z - 0.23]], 0.023, 6);
  });
}

/** Buffers on their plates, the draw hook with its screw coupling, and the hoses on red cocks. */
function endGear(c: Coach, e: number): void {
  const m = c.m;
  const [head, beam] = e > 0 ? [L, TIP[1]] : [0, TIP[0]];
  const x = (d: number) => c.X(beam) + e * d;
  m.scope("buffers", () => c.buffers(e, head, beam));
  m.scope("headstock", () => {
    block(m, "underframe", Math.min(x(0), x(-0.12)), Math.max(x(0), x(-0.12)), 0.84, 1.07, -1.25, 1.25);
    for (const z of [-0.875, 0.875]) {
      block(m, "bogie", Math.min(x(-0.01), x(0.025)), Math.max(x(-0.01), x(0.025)), 0.83, 1.069, z - 0.17, z + 0.17);
      const ring = ngon(10, 0.155, 0, z, 1.0);
      m.sweep("bogie", "x", ring, x(0.02), ring, x(0.06));
    }
  });
  m.scope("coupling", () => {
    c.coupling(e, head - e * 0.1, beam, 1.0);
    // the links and their screw, hooked up, and the spare chain's shackle
    for (const z of [-0.055, 0.055]) rods(m, "steel", [[x(0.14), 0.86, z], [x(0.17), 0.6, z]], 0.014, 5);
    rods(m, "steel", [[x(0.17), 0.6, -0.1], [x(0.17), 0.6, 0.1]], 0.026, 6);
    rods(m, "steel", [[x(0.17), 0.6, 0.045], [x(0.13), 0.38, 0.045], [x(0.13), 0.38, -0.045], [x(0.17), 0.6, -0.045]], 0.014, 5);
  });
  m.scope("hoses", () => {
    for (const z of [-0.42, 0.42]) {
      const k = Math.sign(z);
      rods(m, "signalRed", [[x(-0.01), 0.9, z], [x(0.07), 0.9, z]], 0.032, 6);
      rods(m, "signalRed", [[x(0.04), 0.9, z], [x(0.045), 1.02, z + k * 0.03]], 0.014, 5);
      rods(m, "hose", [[x(0.07), 0.9, z], [x(0.17), 0.8, z + k * 0.02], [x(0.17), 0.56, z + k * 0.02], [x(0.1), 0.42, z - k * 0.06], [x(0.05), 0.42, z - k * 0.17]], 0.024, 6);
      rods(m, "signalRed", [[x(0.05), 0.42, z - k * 0.17], [x(0.05), 0.44, z - k * 0.24]], 0.03, 6);
    }
  });
}

/** Wheel, spring, axle box, guard and brake blocks of one axle, drawn after the photographed Ci 3-9425. */
function runningGear(c: Coach, xa: number): void {
  const m = c.m;
  const X = c.X(xa);
  const ay = R * Math.cos(Math.PI / 24);
  m.scope("wheelset", () => c.wheelset(X, R));
  m.scope("hubs", () => {
    // solid discs, as photographed: a step at the tyre and the nave
    for (const s of [-1, 1]) {
      plateOn(m, "slot", s, ngon(14, R * 0.85, 0, X, ay), 0.784, 0.806);
      plateOn(m, "wheel", s, ngon(8, 0.13, 0, X, ay), 0.812, 0.86);
    }
  });
  for (const s of [-1, 1]) {
    m.scope("axle box", () => {
      onSide(c, "bogie", s, xa - 0.13, xa + 0.13, ay - 0.15, ay + 0.15, 0.95, 1.13);
      onSide(c, "bogie", s, xa - 0.155, xa + 0.155, ay - 0.16, ay - 0.1, 0.97, 1.11);
      plateOn(m, "steel", s, ngon(8, 0.1, Math.PI / 8, X, ay), 1.12, 1.155);
      plateOn(m, "bogie", s, ngon(6, 0.045, 0, X, ay), 1.15, 1.172);
    });
    m.scope("axle guard", () => {
      for (const d of [-1, 1]) {
        // an upright beside the box and a stay raking out to the solebar
        onSide(c, "bogie", s, xa + d * 0.17 - 0.028, xa + d * 0.17 + 0.028, 0.25, 0.87, 0.985, 1.01);
        plateOn(m, "bogie", s, [[X + d * 0.19, 0.25], [X + d * 0.19, 0.3], [X + d * 0.5, 0.87], [X + d * 0.57, 0.87]], 0.983, 1.008);
      }
      onSide(c, "bogie", s, xa - 0.2, xa + 0.2, 0.225, 0.262, 0.98, 1.014);
    });
    m.scope("leaf spring", () => {
      // five leaves, the top one's ends bent up into the shackles
      for (let k = 0; k < 5; k++) {
        const [half, y] = [0.3 + k * 0.185, 0.645 + k * 0.025];
        for (const d of [-1, 1]) plateOn(m, "spring", s, [[X, y], [X + d * half, y + half * 0.1], [X + d * half, y + half * 0.1 + 0.021], [X, y + 0.021]], 1.02, 1.1);
      }
      onSide(c, "bogie", s, xa - 0.055, xa + 0.055, 0.6, 0.79, 1.005, 1.115);
      for (const d of [-1, 1]) {
        const xs = X + d * 1.07;
        plateOn(m, "bogie", s, ngon(6, 0.032, 0, xs - d * 0.01, 0.858), 1.005, 1.115);
        // shackle, and the bracket it hangs from under the solebar
        rods(m, "iron", [[xs, 0.855, s * 1.06], [xs + d * 0.06, 0.72, s * 1.06]], 0.018, 5);
        plateOn(m, "bogie", s, [[xs + d * 0.03, 0.87], [xs + d * 0.15, 0.87], [xs + d * 0.1, 0.66], [xs + d * 0.04, 0.66]], 1.03, 1.09);
      }
    });
    m.scope("brake blocks", () => {
      for (const d of [-1, 1]) {
        const xb = X + d * (R + 0.012);
        plateOn(m, "shoe", s, [[xb - d * 0.008, 0.33], [xb + d * 0.055, 0.31], [xb + d * 0.055, 0.63], [xb - d * 0.008, 0.61]], 0.68, 0.79);
        rods(m, "iron", [[xb + d * 0.05, 0.47, s * 0.735], [xb + d * 0.07, 0.95, s * 0.735]], 0.016, 5);
      }
    });
  }
  m.scope("brake beams", () => { for (const d of [-1, 1]) rods(m, "iron", [[X + d * (R + 0.075), 0.47, -0.76], [X + d * (R + 0.075), 0.47, 0.76]], 0.024, 6); });
}

/** The frame, its truss rods, the brake cylinder and air tank, the box, and the long footboards. */
function underneath(c: Coach): void {
  const m = c.m;
  m.scope("solebars", () => {
    block(m, "underframe", c.X(1.12), c.X(11.48), 1.03, FOOT + 0.004, -1.28, 1.28);
    for (const s of [-1, 1]) {
      onSide(c, "underframe", s, 0.425, 12.175, 0.87, 1.035, 1.03, 1.1);
      for (const [y0, y1] of [[0.855, 0.875], [1.02, 1.045]] as const) onSide(c, "underframe", s, 0.43, 12.17, y0, y1, 1.0, 1.16);
      onSide(c, "underframe", s, 0.43, 12.17, 0.87, 1.032, 0.28, 0.35);
    }
    for (const x of [1.3, 3.6, 5.0, 7.6, 9.0, 11.2]) onSide(c, "underframe", 1, x, x + 0.1, 0.88, 1.032, -1.04, 1.04);
  });
  m.scope("truss rods", () => {
    for (const s of [-1, 1]) {
      const z = s * 1.07;
      rods(m, "iron", [[c.X(3.95), 0.86, z], [c.X(6.35), 0.575, z], [c.X(8.75), 0.86, z]], 0.021, 6);
      // the post under the solebar and the joint the rods meet in
      rods(m, "bogie", [[c.X(6.35), 0.87, z], [c.X(6.35), 0.56, z]], 0.03, 6);
      onSide(c, "bogie", s, 6.24, 6.46, 0.835, 0.858, 1.0, 1.14);
      onSide(c, "bogie", s, 6.25, 6.45, 0.545, 0.605, 1.035, 1.105);
      rods(m, "iron", [[c.X(6.35), 0.56, z], [c.X(6.35), 0.49, z]], 0.022, 6);
    }
  });
  m.scope("brake gear", () => {
    const cyl = ngon(12, 0.165, 0, 0.5, 0.66), end = ngon(12, 0.19, 0, 0.5, 0.66), air = ngon(12, 0.15, 0, -0.45, 0.68);
    m.sweep("bogie", "x", cyl, c.X(4.9), cyl, c.X(5.6));
    for (const x of [4.88, 5.56]) m.sweep("bogie", "x", end, c.X(x), end, c.X(x + 0.05));
    m.sweep("bogie", "x", air, c.X(5.1), air, c.X(6.9));
    for (const x of [5.4, 6.5]) block(m, "iron", c.X(x), c.X(x + 0.05), 0.515, 0.9, -0.62, -0.29);
    for (const x of [5.06, 5.4]) block(m, "iron", c.X(x), c.X(x + 0.05), 0.8, 0.9, 0.42, 0.58);
    rods(m, "iron", [[c.X(5.61), 0.66, 0.5], [c.X(6.9), 0.6, 0.2], [c.X(AXLES[1] - R - 0.09), 0.48, 0]], 0.022, 5);
    rods(m, "iron", [[c.X(6.9), 0.6, 0.2], [c.X(6.2), 0.5, 0.1], [c.X(AXLES[0] + R + 0.09), 0.48, 0]], 0.022, 5);
    rods(m, "iron", [[c.X(6.9), 0.9, 0.2], [c.X(6.9), 0.55, 0.2]], 0.024, 5);
    rods(m, "iron", [[c.X(0.42), 0.8, -0.24], [c.X(12.18), 0.8, -0.24]], 0.025, 5);
  });
  m.scope("box", () => {
    // the tool and battery box on one side, its lid ribbed
    onSide(c, "bogie", 1, 7.5, 8.75, 0.42, 0.86, 0.62, 1.02);
    onSide(c, "underframe", 1, 7.48, 8.77, 0.8, 0.84, 0.6, 1.04);
    for (const x of [7.52, 8.1, 8.68]) onSide(c, "underframe", 1, x, x + 0.05, 0.43, 0.8, 1.0, 1.035);
  });
  m.scope("footboards", () => {
    for (const s of [-1, 1]) {
      m.scope("board", () => onSide(c, "plank", s, 1.5, 11.1, 0.545, 0.58, 1.27, 1.5));
      // the hangers clear the springs: between the axles, and outside them
      for (const x of [1.56, 3.75, 5.1, 7.05, 8.95, 11.04]) {
        rods(m, "iron", [[c.X(x), 0.9, s * 1.14], [c.X(x), 0.56, s * 1.245]], 0.017, 4, false);
        rods(m, "iron", [[c.X(x), 0.538, s * 1.22], [c.X(x), 0.538, s * 1.47]], 0.014, 4);
      }
      // a short step under each door
      for (const d of DOORS) {
        onSide(c, "plank", s, d.x0 + 0.1, d.x1 - 0.1, 0.94, 0.975, 1.17, 1.46);
        for (const x of [d.x0 + 0.2, d.x1 - 0.24]) onSide(c, "iron", s, x, x + 0.04, 0.905, 0.939, 1.1, 1.42);
      }
    }
  });
}

function bi20Coach(): Coach {
  return new Coach(
    {
      green: { color: "#1b5a47", roughness: 0.5 },
      bead: { color: "#286d57", roughness: 0.5 },
      hood: { color: "#1f5f4c", roughness: 0.55 },
      fascia: { color: "#2c3b36", roughness: 0.6 },
      seam: { color: "#0c2c22", roughness: 0.85 },
      slot: { color: "#141615", roughness: 0.9 },
      brass: { color: "#b8913a", metallic: 0.25, roughness: 0.45 },
      roof: { color: "#8f9391", roughness: 0.8 },
      roofSeam: { color: "#7e8280", roughness: 0.8 },
      ceiling: { color: "#cdc8b4", roughness: 0.8 },
      dome: { color: "#f0eee4", roughness: 0.4 },
      plank: { color: "#6b5d4c", roughness: 0.9 },
      plate: { color: "#33363a", roughness: 0.7 },
      iron: { color: "#26282b", roughness: 0.65 },
      hose: { color: "#17181a", roughness: 0.9 },
      signalRed: { color: "#c8301f", roughness: 0.5 },
      shoe: { color: "#5a4338", roughness: 0.85 },
      underframe: { color: "#2a2b2c", roughness: 0.85 },
      bogie: { color: "#3b3a38", roughness: 0.8 },
      spring: { color: "#4a4845", roughness: 0.75 },
      steel: { color: "#4b4c4d", metallic: 0.2, roughness: 0.6 },
      bright: { color: "#a9a79c", metallic: 0.3, roughness: 0.4 },
      wheel: { color: "#434241", roughness: 0.75 },
      marking: { color: "#e0cd86", roughness: 0.5 },
    },
    L / 2,
  );
}

export function csdBi20(): MeshBuilder {
  const c = bi20Coach();
  const m = c.m;
  const { body, roof } = volumes();
  // the doors open through doorways, so an open one shows the interior (doors.ts)
  body.openings = [1, -1].flatMap((s) => DOORS.map((d) => c.doorOpening(s, d)));
  m.scope("body", () => {
    m.scope("compartments", () => c.volume(body));
    m.scope("roof", () => c.volume(roof));
    m.scope("roof fittings", () => roofWork(c));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideWork(c, body, s));
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      vault(c, e);
      endWall(c, body, e);
      platform(c, e);
      endGear(c, e);
    });
  m.scope("underframe", () => underneath(c));
  m.scope("running gear", () => AXLES.forEach((xa, i) => m.scope(`axle ${i + 1}`, () => runningGear(c, xa))));
  return m;
}

/**
 * What the distant model is made of (coachLod in lodClassic.ts records these calls): the body, a roof
 * of fewer facets out over the platforms, the platform floors, the door panes and the axles.
 */
export function csdBi20Far(): MeshBuilder {
  const c = bi20Coach();
  const { body } = volumes();
  body.section = [[-HW, FOOT], [HW, FOOT], [HW, EAVE], [-HW, EAVE]];
  const roof: Volume = { name: "roof", section: arch(1, 0, [[1.5, 3.3], [1.36, 3.49], [0.6, 3.8], [0, 3.8]]), plan: [[TIP[0], 1.5], [TIP[1], 1.5]], bands: [[3.3, 3.9, "roof"]] };
  c.volume(body);
  c.volume(roof);
  for (const [a, b] of [[TIP[0], WALL[0]], [WALL[1], TIP[1]]] as const)
    c.volume({ name: "platform", section: [[-1.26, 0.85], [1.26, 0.85], [1.26, DECK], [-1.26, DECK]], plan: [[a, 1.26], [b, 1.26]], bands: [[0.85, 1.07, "underframe"], [1.07, DECK, "plank"]] });
  for (const s of [1, -1]) for (const d of DOORS) c.window(body, s, pane(d));
  for (const e of [1, -1]) c.window(body, e, { x0: -0.24, y0: 2.1, x1: 0.24, y1: 3.0 }, { end: true });
  for (const xa of AXLES) c.axle(xa, R, 0.9);
  return c.m;
}
