// The tender 34 P 325 behind the SNCF 241 P 17 (fr241p.ts): a round-edged tank
// lined in red, its side stepped down behind the coal, a black hopper standing on
// it, two bogies with cast frames braced in a Y.
//
// Measured with the engine's cameras on the photographs (assets/sncf-241p), in
// metres from the tender's own front: axles 1.70, 4.13, 6.15 and 8.58 (23.50 m
// from the engine's first to the last, as published), wheels 1.2 m; tank 0.54 -
// 9.68, half width 1.46, foot 1.42, top 3.42 to 6.88 and 3.22 behind; hopper
// 1.74 - 6.88 up to 4.15, half width 0.97; frames' outer face 1.24, their hump
// 1.20 m high over each axle box; lamps 0.87 and ladders 1.18 either side.
// See docs/models/france-trains.md.

import { PALETTE, castPlate, drawGear, emblem, endText, headlamp, hoop, line, onSide, panel, pipe, sheet, type Place } from "./fr241pParts.ts";
import { ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";

const END = 9.95;
const AXLES = [1.7, 4.13, 6.15, 8.58];
export const TENDER_D = 1.2;
const HALF = 1.46;
const FOOT = 1.42;
/** The tank's top along its length: the rise behind the cab, the high side, the hollow curve down, the low deck. */
const CROWN: Pt[] = [[0.54, 3.3], [0.95, 3.38], [1.6, 3.42], [6.88, 3.42], [7.02, 3.38], [7.16, 3.29], [7.34, 3.24], [9.44, 3.22]];
/** The rear corners' roundness: how far the sides draw in over the last quarter metre. */
const CORNER: Pt[] = [[9.55, 0.03], [9.64, 0.11], [9.68, 0.24]];
const REAR = 9.68;
const BEAM = 9.4;
const HOPPER = { x0: 1.74, x1: 6.86, half: 0.97, top: 4.13 };

function section(top: number, inset: number): Pt[] {
  const half: Pt[] = [[1.08, FOOT], [1.3, FOOT + 0.04], [1.42, FOOT + 0.13], [HALF, FOOT + 0.27], [HALF, top - 0.03], [HALF - 0.03, top - 0.03], [HALF - 0.1, top]];
  return mirrored(half.map(([z, y]): Pt => [z - inset, y]));
}

function tank(t: Steam): void {
  const m = t.m;
  m.scope("tank", () => {
    const xs = [...CROWN.map((p) => p[0]), ...CORNER.map((p) => p[0])];
    const rings: Ring[] = [...CROWN.map((p) => section(p[1], 0)), ...CORNER.map((p) => section(3.22 - p[1] * 0.12, p[1]))];
    for (let i = 0; i + 1 < xs.length; i++) hoop(t, "paint", xs[i]!, rings[i]!, xs[i + 1]!, rings[i + 1]!, i === 0 || i === xs.length - 2);
  });
  m.scope("lining", () => {
    const p: Pt[] = [[0.68, 1.62], [9.42, 1.6], [9.42, 3.1], [7.38, 3.12], [7.2, 3.16], [7.06, 3.24], [6.96, 3.31], [6.86, 3.33], [1.55, 3.33], [1.0, 3.29], [0.68, 3.22]];
    for (const s of [-1, 1]) {
      // the locker's door at the rear corner, its star of vents
      panel(t, "paint", s, [[8.98, 1.62], [9.5, 1.62], [9.5, 2.1], [8.98, 2.1]], HALF + 0.008);
      for (const y of [1.72, 1.98]) t.sideBox("fitting", s, 8.98, 9.02, y, y + 0.08, HALF, HALF + 0.016);
      t.sideBox("fitting", s, 8.95, 9.52, 2.1, 2.12, HALF - 0.01, HALF + 0.02);
      const slit: Pt[] = [[0.03, 0], [0.075, -0.014], [0.09, 0], [0.075, 0.014]];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        const [c, d] = [Math.cos(a), Math.sin(a)];
        sheet(t, "inside", onSide(t, s, HALF + 0.011), slit.map(([u, v]): Pt => [9.24 + u * c - v * d, 1.82 + u * d + v * c]), [0, 0, s]);
      }
      line(t, "lining", onSide(t, s, HALF + 0.013), [0, 0, s], p, 0.026, { closed: true });
      castPlate(t, s, 1.13, 2.1, "S.N.C.F.", "34.P.325", "gilt", HALF);
      line(t, "works", onSide(t, s, HALF + 0.003), [0, 0, s], [[0.72, 1.82], [1.6, 1.82]], 0.012);
      // the rivets of its plates' seams: (x, how many)
      const heads: Vec3[] = [];
      const seams: Pt[] = [[2.35, 9], [3.45, 9], [4.55, 13], [4.63, 13], [5.6, 9], [6.55, 9], [7.33, 13], [7.41, 13], [8.45, 9]];
      const r = 0.012;
      for (const [x, n] of seams) for (let i = 0; i < n; i++) {
        const y = 1.72 + (i * ((x > 7 ? 2.98 : 3.24) - 1.72)) / (n - 1);
        const z = s * (HALF + 0.002);
        const q: Vec3[] = [[t.X(x - r), y - r, z], [t.X(x + r), y - r, z], [t.X(x + r), y + r, z], [t.X(x - r), y + r, z]];
        const tip: Vec3 = [t.X(x), y, s * (HALF + 0.013)];
        for (let k = 0; k < 4; k++) heads.push(q[k]!, q[(k + 1) % 4]!, tip);
      }
      m.facets("rivet", heads, [0, 0, s]);
    }
  });
  m.scope("deck", () => {
    // two long hatches behind the hopper with their grips, the rails along the rear
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 7.45, 9.0, 3.2, 3.29, 0.28, 0.98);
      t.sideBox("fitting", s, 7.4, 9.05, 3.285, 3.31, 0.24, 1.02);
      for (const x of [7.7, 8.7]) pipe(t, "fitting", [[x, 3.3, s * 0.63], [x, 3.38, s * 0.63], [x + 0.16, 3.38, s * 0.63], [x + 0.16, 3.3, s * 0.63]], 0.012, 4);
      m.rod("fitting", [t.X(7.0), 3.5, s * 1.12], [t.X(9.3), 3.5, s * 1.12], 0.015, 5);
      for (const x of [7.6, 9.28]) m.rod("fitting", [t.X(x), 3.2, s * 1.12], [t.X(x), 3.5, s * 1.12], 0.015, 5);
      t.sideBox("strap", s, 1.0, 1.55, 3.36, 3.47, 0.98, 1.24);
    }
    t.cylY("black", 9.22, 0, 3.2, 3.33, 0.17, 12);
  });
}

function hopper(t: Steam): void {
  const m = t.m;
  const { x0, x1, half, top } = HOPPER;
  m.scope("coal hopper", () => {
    const f = 3.4;
    const slope = x0 + 0.72;
    for (const s of [-1, 1]) {
      // the sides, leaning in a little, their front edge cut back with the sloping front
      const P = (x: number, y: number, d: number): Vec3 => [t.X(x), y, s * (half + 0.03 - ((y - f) / (top - f)) * 0.03 - d)];
      m.slab("black", [P(x0, f, 0), P(x1, f, 0), P(x1, top, 0), P(slope, top, 0)], [0, 0, -s * 0.03]);
      m.slab("fitting", [P(slope, top - 0.02, -0.02), P(x1, top - 0.02, -0.02), P(x1, top + 0.02, -0.02), P(slope, top + 0.02, -0.02)], [0, 0, -s * 0.06]);
      // the light strip down the sloping corner, the rear doors' pulls
      m.slab("strap", [P(x0, f + 0.02, -0.012), P(x0 + 0.05, f + 0.02, -0.012), P(slope + 0.05, top - 0.03, -0.012), P(slope, top - 0.03, -0.012)], [0, 0, -s * 0.02]);
      t.sideBox("fitting", s, x1 - 0.02, x1 + 0.02, 3.4, 3.95, 0.02, 0.05);
      t.sideBox("fitting", s, x1 + 0.01, x1 + 0.05, 3.55, 3.78, 0.08, 0.11);
    }
    // the sloping front, the back with its doors
    m.slab("black", [[t.X(x0), f, -half - 0.03], [t.X(x0), f, half + 0.03], [t.X(slope), top, half], [t.X(slope), top, -half]], [-0.03, -0.02, 0]);
    t.box("black", x1 - 0.03, x1 + 0.012, f, top - 0.01, -half + 0.005, half - 0.005);
    t.box("strap", x1 - 0.02, x1 + 0.03, 3.95, 4.0, -half - 0.015, half + 0.015);
    // the heap
    const heap = (k: number): Ring => mirrored([[half - 0.05, 3.6], [half - 0.05, top - 0.03], [0.62, top - 0.03 + 0.12 * k], [0.25, top - 0.03 + 0.2 * k], [0, top - 0.03 + 0.22 * k]]);
    hoop(t, "coal", slope - 0.05, heap(0.1), slope + 0.6, heap(0.8), true);
    hoop(t, "coal", slope + 0.6, heap(0.8), x1 - 0.9, heap(1), false);
    hoop(t, "coal", x1 - 0.9, heap(1), x1 - 0.06, heap(0.2), true);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) {
      const x = slope + 0.25 + i * 0.45 + (j % 2) * 0.17;
      const z = (j - 2) * 0.36 + (((i * 7 + j * 3) % 5) - 2) * 0.03;
      const r = 0.1 + ((i * 3 + j * 5) % 4) * 0.022;
      const h = top - 0.03 + (Math.abs(z) < 0.3 ? 0.2 : Math.abs(z) < 0.65 ? 0.12 : 0.02) * (i === 0 || i === 8 ? 0.4 : 1);
      m.spire("coalLump", ngon(5, r, (i + j) * 0.7, t.X(x), z), h - 0.06, h + r * 0.35);
    }
  });
  m.scope("front plate", () => {
    // seen past the cab: the coal door between the tool lockers, the handrails, the steps
    const x = CROWN[0]![0];
    t.box("black", x - 0.02, x + 0.01, 1.6, 3.2, -1.3, 1.3);
    t.box("inside", x - 0.03, x, 1.75, 2.6, -0.42, 0.42);
    t.section("black", x + 0.02, x + 0.07, mirrored([[1.2, 3.25], [0.95, 3.75], [0.5, 3.85], [0, 3.88]]));
    for (const s of [-1, 1]) {
      t.sideBox("paint", s, 0.12, x, 1.62, 2.5, 0.75, 1.36);
      m.rod("steel", [t.X(0.46), 1.7, s * 1.42], [t.X(0.46), 2.75, s * 1.42], 0.017, 5);
      for (const y of [1.72, 2.73]) m.rod("steel", [t.X(0.46), y, s * 1.42], [t.X(0.6), y, s * 1.42], 0.015, 5);
      t.sideBox("black", s, 0.36, 0.84, 0.46, FOOT + 0.05, 1.2, 1.225);
      for (const y of [0.48, 0.97, 1.4]) t.sideBox("fitting", s, 0.32, 0.9, y - 0.03, y, 1.18, 1.45);
    }
    t.box("frame", 0.02, 0.6, 1.2, 1.64, -1.28, 1.28);
    t.box("frame", 0, 0.3, 0.85, 1.05, -0.15, 0.15);
  });
}

function rear(t: Steam): void {
  const m = t.m;
  m.scope("rear", () => {
    const face: Place = ([z, y]) => [t.X(REAR) - 0.005, y, z];
    line(t, "lining", face, [-1, 0, 0], [[-1.1, 1.75], [1.1, 1.75], [1.1, 3.08], [-1.1, 3.08]], 0.024, { closed: true });
    endText(t, "white", -1, "34.P.325", REAR + 0.006, 0, 2.72, 0.16, 0.082, 0.02, 0.024);
    endText(t, "white", -1, "241.P.17", REAR + 0.006, 0, 2.49, 0.16, 0.082, 0.02, 0.024);
    emblem(t, -1, REAR + 0.006, 0.8, 2.62, 0.115, "white", "paint", "white");
    line(t, "works", face, [-1, 0, 0], [[-1.02, 1.8], [-1.02, 2.3], [-0.6, 2.3], [-0.6, 1.8]], 0.014);
    for (const z of [-0.87, 0.87]) headlamp(t, -1, REAR + 0.13, 1.68, z, 0.13);
    // the ladders: two stiles each bent over the deck, black boards and the wire warnings on them
    for (const s of [-1, 1]) {
      const x = REAR + 0.09;
      for (const z of [1.0, 1.34]) pipe(t, "fitting", [[x + 0.03, 0.42, s * z], [x, 1.3, s * z], [x, 3.26, s * z], [x - 0.08, 3.37, s * z], [x - 0.25, 3.36, s * z], [x - 0.32, 3.2, s * z]], 0.018, 4);
      for (let i = 0; i < 9; i++) {
        const X = t.X(x + (i < 3 ? 0.02 : 0));
        m.rod("fitting", [X, 0.5 + i * 0.335, s * 1.0], [X, 0.5 + i * 0.335, s * 1.34], 0.013, 4);
      }
      const plate = (mt: string, z0: number, z1: number, y0: number, y1: number, off: number, d: number) => m.slab(mt, [[t.X(x + off), y0, s * z0], [t.X(x + off), y0, s * z1], [t.X(x + off), y1, s * z1], [t.X(x + off), y1, s * z0]], [d, 0, 0]);
      plate("black", 1.0, 1.34, 1.02, 2.08, 0.03, 0.02);
      plate("white", 1.02, 1.32, 2.98, 3.28, 0.03, 0.01);
      plate("white", 1.09, 1.25, 1.32, 1.55, 0.036, 0.004);
      const red: Place = ([z, y]) => [t.X(x + 0.039), y, s * z];
      for (let i = 0; i < 4; i++) line(t, "plate", red, [-1, 0, 0], [[1.05 + (i % 2) * 0.03, 3.235 - i * 0.065], [1.29 - (i % 2) * 0.03, 3.235 - i * 0.065]], 0.028);
      line(t, "plate", red, [-1, 0, 0], [[1.2, 1.53], [1.13, 1.43], [1.2, 1.44], [1.14, 1.34]], 0.014);
      m.rod("fitting", [t.X(REAR - 0.3), 1.46, s * 1.15], [t.X(x + 0.02), 0.95, s * 1.17], 0.022, 5);
    }
    m.rod("works", [t.X(REAR + 0.02), 3.2, -0.5], [t.X(REAR + 0.02), 1.4, -0.5], 0.014, 5);
  });
  m.scope("buffer beam", () => {
    t.box("beam", BEAM - 0.05, BEAM, 0.86, 1.36, -0.72, 0.72);
    t.box("black", BEAM - 0.055, BEAM - 0.005, 0.87, 1.3, -1.3, 1.3);
    t.box("frame", 9.1, BEAM - 0.045, 0.88, FOOT + 0.02, -1.0, 1.0);
    const oval = ngon(10, 1, 0, 0, 0);
    for (const z of [-0.33, 0.33]) sheet(t, "inside", ([u, v]) => [t.X(BEAM + 0.004), v, u], oval.map(([u, v]): Pt => [z + u * 0.13, 1.25 + v * 0.05]), [-1, 0, 0]);
    drawGear(t, -1, BEAM, END);
  });
}

/** One bogie's cast side frames: the beam humped over the boxes, the struts of its Y down to the middle, boxes with round covers, springs, brake blocks. */
function truck(t: Steam, f: { x0: number; x1: number; y: number }): void {
  const m = t.m;
  const mid = (f.x0 + f.x1) / 2;
  const h = (AXLES[1]! - AXLES[0]!) / 2;
  const Z = 1.24;
  for (const s of [-1, 1]) {
    const cast = (o: Pt[], z: number, d: number) => m.slab("cast", o.map(([x, y]): Vec3 => [t.X(mid + x), y, s * z]), [0, 0, -s * d]);
    cast([[-0.4, 0.91], [0.4, 0.91], [0.4, 1.035], [-0.4, 1.035]], Z, 0.09);
    cast([[-0.065, 0.3], [0.065, 0.3], [0.065, 0.92], [-0.065, 0.92]], Z - 0.005, 0.09);
    for (const e of [-1, 1]) {
      const k = (o: Pt[], z: number, d: number) => cast(o.map(([x, y]): Pt => [e * (h + x), y]), z, d);
      // the beam: down from the hump to the middle, level over the box, down to the headstock
      k([[-h + 0.4, 0.91], [-0.42, 0.98], [-0.42, 1.205], [-0.8, 1.05], [-h + 0.4, 1.035]], Z, 0.09);
      k([[-0.42, 0.98], [0.4, 0.98], [0.34, 1.205], [-0.42, 1.205]], Z, 0.09);
      k([[0.4, 0.98], [1.04, 0.92], [1.04, 1.13], [0.66, 1.13], [0.34, 1.205]], Z, 0.09);
      // the two struts from the box's guide down to the foot of the middle post
      k([[-0.4, 0.99], [-0.66, 0.92], [-h - 0.03, 0.32], [-h - 0.03, 0.16], [-h + 0.12, 0.2]], Z - 0.002, 0.09);
      k([[-0.24, 0.6], [-0.24, 0.5], [-h, 0.12], [-h, 0.2]], Z + 0.02, 0.06);
      // the guides either side of the box and the straps under it
      for (const x of [-0.3, 0.3]) k([[x - 0.07, 0.42], [x + 0.07, 0.42], [x + 0.07, 1.0], [x - 0.07, 1.0]], Z + 0.008, 0.09);
      k([[-0.3, 0.44], [-0.22, 0.44], [0.04, 0.12], [-0.04, 0.12]], Z + 0.012, 0.05);
      k([[0.3, 0.44], [0.22, 0.44], [-0.04, 0.12], [0.04, 0.12]], Z + 0.014, 0.05);
      const x = mid + e * h;
      t.sideBox("frame", s, x - 0.22, x + 0.22, 0.4, 0.97, 0.9, Z + 0.04);
      t.sideBox("fitting", s, x - 0.17, x + 0.17, 0.88, 0.95, Z, Z + 0.055);
      const c = ngon(14, 0.175, 0, t.X(x), 0.63);
      m.sweep("strap", "z", c, s * (Z + 0.03), c, s * (Z + 0.085));
      m.sweep("strap", "z", c, s * (Z + 0.085), ngon(14, 0.13, 0, t.X(x), 0.63), s * (Z + 0.125));
      for (const u of [-0.09, 0.09]) for (const v of [-0.09, 0.09]) t.cylZ("fitting", x + u, 0.63 + v, s * (Z + 0.1), s * (Z + 0.14), 0.022, 5);
      // the leaf spring beside the box, the pillar over the hump, the brake block outside the wheel
      for (let i = 0; i < 4; i++) t.sideBox(i % 2 ? "black" : "fitting", s, mid + e * (0.2 + i * 0.03), mid + e * (h - 0.25), 0.36 + i * 0.05, 0.4 + i * 0.05, 1.02, 1.13);
      t.sideBox("black", s, mid + e * (h - 0.55), mid + e * (h - 0.4), 0.3, 0.72, 1.0, 1.14);
      t.sideBox("fitting", s, mid + e * (h - 0.3) - 0.03, mid + e * (h - 0.3) + 0.03, 1.19, 1.3, Z - 0.08, Z - 0.02);
      k([[0.63, 0.98], [0.75, 0.98], [0.79, 0.6], [0.66, 0.6]], 0.86, 0.12);
      k([[0.66, 0.6], [0.79, 0.6], [0.72, 0.25], [0.6, 0.25]], 0.86, 0.12);
    }
    t.sideBox("frame", s, f.x0 + 0.35, f.x1 - 0.35, 0.5, 0.95, 0.55, 0.62);
  }
  for (const x of [f.x0 + 0.02, f.x1 - 0.12]) t.box("black", x, x + 0.1, 0.92, 1.12, -Z + 0.1, Z - 0.1);
}

export function tender(): LocoSpec {
  return {
    title: "SNCF 241 P tender",
    palette: PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    bogies: [{ x0: AXLES[0]! - 0.99, x1: AXLES[1]! + 0.99, y: 1.13 }, { x0: AXLES[2]! - 0.99, x1: AXLES[3]! + 0.99, y: 1.13 }],
    drawOnTruckFrame: truck,
    gear: { wheels: AXLES.map((x) => ({ x, d: TENDER_D, spokes: 10 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel", leanWheels: true },
    extras: (t) => {
      tank(t);
      hopper(t);
      rear(t);
      // the frame under the tank
      t.box("frame", 0.5, BEAM - 0.06, 1.1, FOOT + 0.06, -0.62, 0.62);
      t.box("frame", 0.56, 9.42, FOOT - 0.08, FOOT + 0.02, -1.04, 1.04);
    },
  };
}

/** The tender's distant spec. */
export function tenderLod(): LocoSpec {
  const s = tender();
  return {
    ...s,
    beams: { front: false, y0: 0.86, y1: 1.36, length: [0.3, END - BEAM], half: 1.3 },
    frame: { x0: 0.3, x1: BEAM - 0.1, top: FOOT - 0.01 },
    prisms: [
      { name: "tank front", x0: 0.54, x1: 7.05, half: [[1.3, FOOT], [HALF, FOOT + 0.25], [HALF, 3.4]] },
      { name: "tank rear", x0: 7.05, x1: REAR, half: [[1.3, FOOT], [HALF, FOOT + 0.25], [HALF, 3.22]] },
      { name: "hopper", x0: 2.0, x1: HOPPER.x1, half: [[HOPPER.half, 3.4], [HOPPER.half, HOPPER.top]], mat: "black" },
    ],
    coal: { x0: 2.5, x1: HOPPER.x1 - 0.1, y: HOPPER.top - 0.02, half: 0.85, rise: 0.14 },
  };
}
