// The Renfe 440's cars behind the front (es440.ts): the roof of the motor car with its two side cowls,
// resistor cases and folded front pantograph, the trailers' ventilators, the drop windows' bars, the cab
// door and its rails, the marks and numbers, the underfloor cases and the bogies. Measured on
// photo-19980929a-puigcerda.jpg (252M + C), photo-440113-...jpg, photo-rn-440-213.jpg (the roof from above)
// and, for the running gear the rebuilt 470 kept, photo-tren-renfe-470-011-8.jpg.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import { ngon, type Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { crownPane, halfSlice, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { strokeText } from "./strokeFont.ts";
import { singleArm } from "./czElectricKit.ts";
import { at, C, DOOR, DOORS, HIGH, JOIN, M_CAB, M_WINDOWS, MID_DOORS, MID_WINDOWS, RC_WINDOWS, S, WIN } from "./es440Shape.ts";

type X440 = (d: number) => number;
export interface Car440 { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }
/** What a livery draws on the cars: the set's number, the front number's place, the roundel's place, the roof between the cowls. */
export interface Marks440 {
  number: string;
  front: { lat: number; y: number };
  roundel: readonly [number, number];
  /** The red open rings beside the doors (Cercanias). */
  rings: boolean;
  /** The marker on the roof between the cowls: bare paint (088M) or the roof's own. */
  deck: string;
}

const WHEEL_R = 0.465;
const HALF_BASE = 1.25;

const box = (m: MeshBuilder, X: X440, mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
/** A flat plate facing out on side s at z: a grid, a lid or a louvre (two triangles). */
const sheet = (m: MeshBuilder, X: X440, mat: string, d0: number, d1: number, y0: number, y1: number, z: number, top = z): void => {
  const P = (d: number, y: number, q: number): Vec3 => [X(d), y, q];
  m.facets(mat, [P(d0, y0, z), P(d1, y0, z), P(d1, y1, top), P(d0, y0, z), P(d1, y1, top), P(d0, y1, top)], [0, 0, Math.sign(z)]);
};
/** A section [z, y] swept along the car. */
const run = (m: MeshBuilder, X: X440, mat: string, a: Ring, d0: number, d1: number, b: Ring = a): void => m.sweep(mat, "x", a, X(d0), b, X(d1));

// ---------------------------------------------------------------------------
// The motor car's roof

/** A side cowl's sections on side s: the solid louvred box, the beam over the open slot, the slot's dark wall. */
const cowl = (s: number): Ring => ([[0.83, 3.72], [1.17, 3.62], [1.19, 3.86], [1.12, 3.97], [0.83, 3.97]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
const cowlFoot = (s: number): Ring => ([[0.86, 3.7], [1.15, 3.6], [1.16, 3.66], [1.11, 3.74], [0.86, 3.82]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
const beam = (s: number): Ring => ([[0.83, 3.84], [1.19, 3.84], [1.19, 3.87], [1.12, 3.97], [0.83, 3.97]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
const slot = (s: number): Ring => ([[0.87, 3.7], [1.08, 3.62], [1.08, 3.85], [0.87, 3.85]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);

/** The louvred boxes along the cowls, [from, to] in photo metres; the beams run between them. */
const LOUVRED: ReadonlyArray<readonly [number, number]> = [[0.95, 2.6], [19.2, 20.2], [25.0, 26.0]];
/** The resistor cases between the pantographs. */
const RESISTORS = { d: [8.4, 18.5] as const, n: 7 };

function motorRoof(m: MeshBuilder, b: SliceBody, X: X440, marks: Marks440): void {
  m.scope("roof deck", () => { for (const s of [1, -1]) crownPane(m, b, X, s, marks.deck, [at(0.75), at(26.2)], [0, 0.84], 0.006); });
  for (const s of [1, -1]) m.scope(s > 0 ? "right cowl" : "left cowl", () => {
    // the sloped front end, the louvred boxes, the beam over its slot between them
    run(m, X, "cowl", cowlFoot(s), at(0.6), at(0.95), cowl(s));
    LOUVRED.forEach(([a, e]) => {
      run(m, X, "cowl", cowl(s), at(a), at(e));
      const k = 5, w = (e - a - 0.2) / k;
      for (let i = 0; i < k; i++) sheet(m, X, "louvre", at(a + 0.1 + i * w), at(a + 0.1 + (i + 0.62) * w), 3.69, 3.84, s * 1.192, s * 1.197);
    });
    for (let i = 0; i + 1 < LOUVRED.length; i++) {
      const [a, e] = [LOUVRED[i]![1], LOUVRED[i + 1]![0]];
      run(m, X, "cowl", beam(s), at(a), at(e));
      run(m, X, "recess", slot(s), at(a - 0.02), at(e + 0.02));
      const posts = Math.round((e - a) / 2.1);
      for (let j = 1; j < posts; j++) { const d = a + ((e - a) * j) / posts; box(m, X, "cowl", at(d - 0.05), at(d + 0.05), 3.64, 3.845, s * 0.95, s * 1.15); }
    }
    run(m, X, "cowl", cowl(s), at(26.0), at(26.3), cowlFoot(s));
  });
  m.scope("front pantograph", () => singleArm(m, { xc: X(at(3.7)), roofY: C - 0.03, baseY: C + 0.24, h: Math.sign(X(0) - X(1)), raised: false }));
  m.scope("resistors", () => {
    const [d0, d1] = RESISTORS.d, pitch = (d1 - d0) / RESISTORS.n;
    box(m, X, "resistorFrame", at(d0 + 0.09), at(d1 - 0.09), C - 0.12, C + 0.06, -0.66, 0.66);
    const top: Ring = [[-0.72, C + 0.05], [0.72, C + 0.05], [0.72, C + 0.2], [0.6, C + 0.31], [0.25, C + 0.36], [-0.25, C + 0.36], [-0.6, C + 0.31], [-0.72, C + 0.2]];
    const low = top.map(([z, y]): [number, number] => [z * 0.94, Math.min(y, C + 0.22)]);
    for (let i = 0; i < RESISTORS.n; i++) {
      const [a, e] = [d0 + i * pitch + 0.05, d0 + (i + 1) * pitch - 0.05];
      // each case under its rounded hood, its ends sloping, the elements showing through the side mesh
      run(m, X, "resistor", low, at(a), at(a + 0.16), top);
      run(m, X, "resistor", top, at(a + 0.16), at(e - 0.16));
      run(m, X, "resistor", top, at(e - 0.16), at(e), low);
      for (const s of [1, -1]) {
        for (let k = 0; k < 3; k++) { const w = (e - a - 0.44) / 3, p = a + 0.22 + k * w; sheet(m, X, "resistorGrid", at(p + 0.03), at(p + w - 0.03), C + 0.07, C + 0.185, s * 0.73); }
      }
    }
  });
  m.scope("roof line", () => {
    // the cable from the pantographs along the cases
    for (const [a, e] of [[4.9, 8.5], [18.4, 20.4]] as const) {
      m.rod("pantograph", [X(at(a)), C + 0.16, 0.3], [X(at(e)), C + 0.16, 0.3], 0.018, 5);
      for (const d of [a + 0.15, e - 0.3]) m.rod("insulator", [X(at(d)), C - 0.03, 0.3], [X(at(d)), C + 0.17, 0.3], 0.045, 6);
    }
  });
}

/** The trailers' ventilators on the crown, in pairs (113's driving trailer). */
function ventilators(m: MeshBuilder, X: X440, L: number): void {
  const pairs = [2.4, 9.8, 12.4, 19.2, L - 4.2];
  for (const d of pairs) for (const k of [0, 0.75]) {
    const a: Ring = [[-0.2, C - 0.03], [0.2, C - 0.03], [0.17, C + 0.07], [-0.17, C + 0.07]];
    run(m, X, "vent", a, d + k, d + k + 0.42);
  }
}

// ---------------------------------------------------------------------------
// The sides

/** The old Renfe roundel, unit half height (traced from photo-tren-renfe-470-011-8.jpg): one half, the other its point reflection. */
const ROUNDEL: ReadonlyArray<readonly Pt[]> = [
  [[-0.2, 0.98], [0.25, 0.96], [0.65, 0.72], [0.93, 0.36], [0.97, -0.16], [0.55, 0.06]],
  [[-0.5, 0.86], [-0.88, 0.42], [-0.12, 0.38]],
  [[-0.97, 0.16], [0.55, 0.06], [0.97, -0.16], [-0.55, -0.06]],
];
function roundel(m: MeshBuilder, b: SliceBody, X: X440, s: number, d: number, y: number, r: number): void {
  // u reads left to right seen from outside on either side
  const k = -s * Math.sign(X(0) - X(1)) * r, tris: Pt[] = [];
  const put = (q: readonly Pt[], f: number): void => { for (let i = 1; i + 1 < q.length; i++) for (const p of [q[0]!, q[i]!, q[i + 1]!]) tris.push([d + k * f * p[0], y + r * f * p[1]]); };
  for (const q of ROUNDEL) put(q, 1);
  put(ROUNDEL[0]!, -1);
  put(ROUNDEL[1]!, -1);
  sideDecal(m, b, X, s, "lettering", tris, 0.014);
}
/** An open ring, its gap up and to the left: Cercanias' red C beside each door. */
function ringMark(m: MeshBuilder, b: SliceBody, X: X440, s: number, d: number, y: number): void {
  const k = -s * Math.sign(X(0) - X(1)), n = 12, tris: Pt[] = [];
  const P = (i: number, r: number): Pt => { const a = ((-165 + (255 * i) / n) * Math.PI) / 180; return [d + k * r * Math.cos(a), y + r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) tris.push(P(i, 0.24), P(i + 1, 0.24), P(i + 1, 0.145), P(i, 0.24), P(i + 1, 0.145), P(i, 0.145));
  sideDecal(m, b, X, s, "red", tris, 0.012);
}

/** A rectangle on the side as two triangles [d, y]. */
const bar = (a: number, e: number, l: number, h: number): Pt[] => [[a, l], [e, l], [e, h], [a, l], [e, h], [a, h]];

function sides(m: MeshBuilder, b: SliceBody, X: X440, car: Car440, marks: Marks440): void {
  const motor = car.end && !car.rearEndCar, L = car.length;
  const windows = motor ? M_WINDOWS : car.end ? RC_WINDOWS : MID_WINDOWS, doors = car.end ? DOORS : MID_DOORS;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    // the rain gutter along the eaves
    m.scope("gutter", () => sidePanel(m, b, X, s, "gutter", car.end ? at(0.62) : 0, L, S - 0.03, S + 0.005, 0.02, 0.04));
    // the drop windows' bar, a little over the middle
    m.scope("window bars", () => {
      for (const [a, e] of windows) sideDecal(m, b, X, s, "frameBar", bar(a + 0.035, e - 0.035, 2.74, 2.775), 0.018);
      if (motor) {
        // the cab's drop window in the same frame as the others
        const [d0, d1, y0, y1, k] = [M_CAB[0]![0], M_CAB[0]![1], M_CAB[0]![2], M_CAB[0]![3], 0.035];
        sideDecal(m, b, X, s, "frameBar", bar(d0 + k, d1 - k, 2.7, 2.735), 0.018);
        for (const [a, e, l, h] of [[d0 - k, d0, y0 - k, y1 + k], [d1, d1 + k, y0 - k, y1 + k], [d0, d1, y0 - k, y0], [d0, d1, y1, y1 + k]] as const) sidePanel(m, b, X, s, "winFrame", a, e, l, h, 0.014, 0.02);
      }
    });
    // the lit step under every door
    m.scope("steps", () => {
      for (let i = 0; i + 1 < doors.length; i += 2) sidePanel(m, b, X, s, "trim", doors[i]![0] + 0.03, doors[i + 1]![1] - 0.03, DOOR[0] - 0.055, DOOR[0] - 0.015, 0.05, 0.12);
    });
    if (marks.rings) m.scope("rings", () => {
      // on the middle side of each double door
      for (let i = 0; i + 1 < doors.length; i += 2) {
        const [a, e] = [doors[i]![0], doors[i + 1]![1]];
        ringMark(m, b, X, s, (a + e) / 2 < L / 2 ? e + 0.4 : a - 0.4, 3.0);
      }
    });
    if (!car.end) return;
    m.scope("number", () => sideLettering(m, b, X, s, `${marks.number}${motor ? "M" : "C"}`, at(0.82), 3.228, 0.18, "lettering", 0.012, 0.034));
    m.scope("roundel", () => roundel(m, b, X, s, at(marks.roundel[0]), marks.roundel[1], 0.27));
    if (motor) m.scope("luggage door", () => {
      // the former luggage room's doors meet under its window
      sidePanel(m, b, X, s, "seam", at(4.28), at(4.3), HIGH + 0.15, WIN[0], 0.014, 0.022);
    });
    else m.scope("cab door", () => {
      // the cab door round its narrow window, high over the rail; its bent grab rail and step (113)
      const [d0, d1, y0, y1, k] = [at(0.86), at(1.48), 1.3, 3.215, 0.016];
      sidePanel(m, b, X, s, "seam", d0, d0 + k, y0, y1, 0.014, 0.022);
      sidePanel(m, b, X, s, "seam", d1 - k, d1, y0, y1, 0.014, 0.022);
      sidePanel(m, b, X, s, "seam", d0 + k, d1 - k, y1 - k, y1, 0.014, 0.022);
      sidePanel(m, b, X, s, "seam", d0 + k, d1 - k, y0, y0 + k, 0.014, 0.022);
      const z = (o: number): number => s * (1.43 + o), x = X(at(1.6));
      const rail: Vec3[] = [[x, 2.42, z(0)], [x, 2.38, z(0.06)], [x, 1.42, z(0.06)], [X(at(1.45)), 1.24, z(0.06)], [X(at(0.95)), 1.24, z(0.06)], [X(at(0.95)), 1.24, z(0)]];
      for (let i = 0; i + 1 < rail.length; i++) m.rod("rubber", rail[i]!, rail[i + 1]!, 0.014, 6);
      sidePanel(m, b, X, s, "trim", at(1.28), at(1.52), 1.13, 1.17, 0.06, 0.08);
    });
  });
}

/** The number on the front over one windscreen, on the leaning skin (the train's two ends carry M and C). */
function frontNumber(m: MeshBuilder, X: X440, text: string, marks: Marks440): void {
  const { lat, y } = marks.front, h = 0.165, e = Math.sign(X(0) - X(1));
  const tris = strokeText(text, lat, y, h, h * 0.62, h * 0.14, false, 0.034);
  // the face's centre line between the screens' head and the lamps, its bow
  const d = (l: number, v: number): number => 0.12 + ((v - 3.11) * 0.02) / 0.19 + (v > 3.3 ? ((v - 3.3) * 0.005) / 0.15 : 0) + 0.02 * (l / 1.25) ** 2;
  m.facets("lettering", tris.map(([l, v]): Vec3 => [X(d(l, v) - 0.014 - JOIN), v, -e * l]), [e, 0.1, 0]);
}

// ---------------------------------------------------------------------------
// Under the floor

function underfloor(m: MeshBuilder, X: X440, car: Car440): void {
  const motor = car.end && !car.rearEndCar, top = HIGH + 0.03;
  /** A case hanging on both sides, its lids parted by ribs. */
  const hang = (d0: number, d1: number, y0: number, z = 1.32, lids = 2): void => {
    const sec = (s: number): Ring => [[s * 0.35, top], [s * z, top], [s * z, y0 + 0.08], [s * (z - 0.08), y0], [s * 0.35, y0]];
    for (const s of [1, -1]) {
      run(m, X, "case", sec(s), d0, d1);
      const w = (d1 - d0) / lids;
      for (let i = 0; i < lids; i++) sheet(m, X, "lid", d0 + i * w + 0.05, d0 + (i + 1) * w - 0.05, y0 + 0.12, HIGH - 0.06, s * (z + 0.012));
    }
  };
  const tank = (d0: number, d1: number, y: number, r: number): void => { for (const s of [1, -1]) m.sweep("case", "x", ngon(10, r, 0, s * 1.0, y), X(d0), ngon(10, r, 0, s * 1.0, y), X(d1)); };
  // the centre sill between the bogies, and the floor's dark underside over the door pockets
  const [t0, t1] = [car.trucks[0]!, car.trucks[1]!];
  m.scope("sill", () => box(m, X, "under", t0 + 1.95, t1 - 1.95, 0.62, 1.1, -0.34, 0.34));
  const [a, e] = car.end ? [at(10.05), at(16.9)] : [MID_DOORS[1]![1] + 0.62, MID_DOORS[2]![0] - 0.62];
  if (motor) {
    // the contactors, resistors' blower and motor-generator fill the motor car's middle (252M)
    m.scope("cases", () => { hang(a + 0.05, a + 2.3, 0.52, 1.34, 3); hang(a + 2.5, a + 4.5, 0.47, 1.3, 2); hang(a + 4.7, e - 0.05, 0.55, 1.34, 3); });
  } else {
    m.scope("cases", () => { hang(a + 0.3, a + 1.9, 0.6, 1.25, 2); hang(e - 2.1, e - 0.3, 0.56, 1.28, 2); });
    m.scope("tanks", () => tank(a + 2.2, e - 2.4, 0.84, 0.2));
  }
}

/**
 * The bogie, centred at xc: the side frame high over the wheels and low between them, each box guided by
 * an arm with its coil spring on the outer side, the two bolster springs between the hangers that come
 * down from the body, the damper leaning beside them (the 470's, unchanged by its rebuilding).
 */
export function drawBogie440(m: MeshBuilder, xc: number): void {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N);
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    const x = xc + k * HALF_BASE, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      const tread = ngon(N, WHEEL_R, Math.PI / N, x, ay), disc = ngon(12, WHEEL_R * 0.82, 0, x, ay);
      const [a, c] = side(s, 0.665, 0.8), [p, q] = side(s, 0.8, 0.825);
      m.sweep("tread", "z", tread, a, tread, c);
      m.sweep("wheel", "z", disc, p, disc, q);
    }
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right frame" : "left frame", () => {
    const [z0, z1] = side(s, 0.92, 1.08), bar = (pts: Pt[], a = z0, c = z1, mat = "bogieFrame"): void => { const r = pts.map(([x, y]): [number, number] => [xc + x, y]); m.sweep(mat, "z", r, a, r, c); };
    bar([[-0.62, 0.44], [0.62, 0.44], [0.72, 0.68], [-0.72, 0.68]]);
    for (const k of [-1, 1]) {
      bar([[k * 0.6, 0.46], [k * 0.95, 0.76], [k * 0.95, 0.98], [k * 0.6, 0.67]]);
      bar([[k * 0.95, 0.76], [k * 1.8, 0.8], [k * 1.8, 0.94], [k * 0.95, 0.98]]);
      const x = k * HALF_BASE;
      m.scope("axle box", () => {
        const o = ngon(10, 0.17, Math.PI / 10, xc + x, ay), [b0, b1] = side(s, 0.83, 1.16), cap = ngon(10, 0.11, 0, xc + x, ay), [c0, c1] = side(s, 1.16, 1.2);
        m.sweep("axleBox", "z", o, b0, o, b1);
        m.sweep("damper", "z", cap, c0, cap, c1);
        // the guide arm to the frame's low middle, the spring's seat outside the box
        bar([[x - k * 0.1, ay - 0.08], [k * 0.62, 0.5], [k * 0.62, 0.62], [x - k * 0.1, ay + 0.08]], ...side(s, 1.085, 1.15), "axleBox");
        bar([[x + k * 0.08, 0.3], [x + k * 0.5, 0.3], [x + k * 0.5, 0.36], [x + k * 0.08, 0.42]], ...side(s, 0.94, 1.2), "axleBox");
      });
      m.scope("spring", () => coil(m, "coilSpring", xc + x + k * 0.33, s * 1.08, 0.36, 0.82, 0.11, 3, 6));
    }
    m.scope("bolster", () => {
      for (const k of [-1, 1]) coil(m, "coilSpring", xc + k * 0.2, s * 1.14, 0.6, HIGH - 0.06, 0.13, 3, 6);
      bar([[-0.42, 0.53], [0.42, 0.53], [0.42, 0.6], [-0.42, 0.6]], ...side(s, 1.0, 1.3), "axleBox");
      bar([[-0.55, HIGH - 0.07], [0.55, HIGH - 0.07], [0.55, HIGH + 0.02], [-0.55, HIGH + 0.02]], ...side(s, 0.9, 1.3));
      // the hangers from the body either side of the springs, the damper leaning beside them
      for (const k of [-1, 1]) bar([[k * 0.44, 0.5], [k * 0.53, 0.5], [k * 0.53, HIGH - 0.07], [k * 0.44, HIGH - 0.07]], ...side(s, 1.17, 1.24), "damper");
      m.rod("damper", [xc + 0.6, 0.62, s * 1.2], [xc + 0.9, HIGH - 0.02, s * 1.2], 0.045, 8);
    });
  });
  m.scope("transoms", () => {
    block(m, "bogieFrame", xc - 0.3, xc + 0.3, 0.46, 0.8, -0.93, 0.93);
    for (const k of [-1, 1]) block(m, "bogieFrame", Math.min(xc + k * 1.72, xc + k * 1.8), Math.max(xc + k * 1.72, xc + k * 1.8), 0.81, 0.93, -0.93, 0.93);
    for (const k of [-1, 1]) { const q = ngon(10, 0.25, 0, xc + k * 0.68, 0.56); m.sweep("axleBox", "z", q, -0.6, q, 0.6); }
  });
}

export function fittings440(m: MeshBuilder, b: SliceBody, X: X440, car: Car440, marks: Marks440): void {
  const motor = car.end && !car.rearEndCar;
  if (motor) m.scope("roof equipment", () => motorRoof(m, b, X, marks));
  else m.scope("ventilators", () => ventilators(m, X, car.length));
  m.scope("side details", () => sides(m, b, X, car, marks));
  if (car.end) m.scope("front number", () => frontNumber(m, X, `${marks.number}${motor ? "M" : "C"}`, marks));
  m.scope("underfloor", () => underfloor(m, X, car));
  // the inner end walls in the roof's paint, not the side's white
  m.scope("end walls", () => {
    for (const d of car.end ? [car.length] : [0, car.length]) {
      const half = halfSlice(b, d).slice(1, -1).map(([z, y]): [number, number] => [z * 0.985, Math.min(Math.max(y, b.B(d) + 0.02), C - 0.02)]);
      const mirrored = half.map(([z, y]): [number, number] => [-z, y]);
      mirrored.reverse();
      run(m, X, "roofP", [...half, ...mirrored], d > 0 ? d - 0.01 : -0.012, d > 0 ? d + 0.012 : 0.01);
    }
  });
}
