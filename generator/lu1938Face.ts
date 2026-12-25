// The cab end of London Underground's 1938 tube stock on the series kit's cab face (seriesCab.ts):
// the bowed red face under the arch of the roof, two outer windows whose upper outer corners follow
// that arch, the centre door, and the roof's dome sloping down to the window heads with the fan of
// ventilator slots over the door; under it the timber step beam, the coupler, the tail lamps and
// the cocks and hoses on the headstock. Measured on seven photographs in assets/lu-1938-stock/
// with cameras fitted to four of them (width 2.6 m, crown 2.88 m). See docs/models/uk-trains.md.
//
// Lateral positions are seen from ahead, the viewer's right positive; d metres behind the face's
// centre; heights over the rail. The front is the A end's of the Amersham photograph: car letter A,
// set 747, "WATFORD SPECIAL, METROPOLITAN LINE".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** The body's half width at the belly, the shoulder (the window heads' rain strip) and the crown; the side's lean. */
export const HALF_W = 1.302;
export const SHOULDER = 2.2;
export const CROWN = 2.88;
export const LEAN = 0.966;
/** The red's lower edge, and the segments of the roof's arc. */
export const RED_FOOT = 0.66;
export const ARC = 10;
/** Where the dome has reached the roof's full height and the body takes over, and the coupler's reach ahead of the face. */
export const JOIN = 1.35;
export const REACH = 0.25;
/** The set number on the door, and the car's letter. */
export const TUBE_SET = "747";
export const CAR_LETTER = "A";

/** The top of the red over the face, by distance from the centre: the arch the roof's dome springs from. */
const ARCH: Pt[] = [[0, 2.455], [0.42, 2.43], [0.66, 2.375], [0.9, 2.295], [1.08, 2.222], [1.2, SHOULDER], [1.4, SHOULDER]];
const archAt = (lat: number): number => edgeAt(ARCH, Math.abs(lat));
/** The face's bow at its edge, and the corners' radius and depth. */
const BOW = 0.11, CORNER = 0.27, CORNER_DEPTH = 0.24;
/** How fast the dome rises behind the arch: 1 a straight slope, higher rounder. */
const DOME_POWER = 5.5;

/** The roof's arc as the body draws it: [half width, height], shoulder first. */
const ROOF: Pt[] = Array.from({ length: ARC + 1 }, (_, i): Pt => {
  const t = (i / ARC) * (Math.PI / 2);
  return [i === ARC ? 0 : HALF_W * LEAN * Math.cos(t), i === ARC ? CROWN : SHOULDER + (CROWN - SHOULDER) * Math.sin(t)];
});
const ROOF_BY_LAT: Pt[] = ROOF.map((p): Pt => [p[0], p[1]]).reverse();

/** The plan of the face: how far it falls back from its centre at a lateral distance, the same at every height. */
function planAt(lat: number): number {
  const a = HALF_W * LEAN - CORNER, l = Math.abs(lat);
  if (l <= a) return BOW * (l / a) ** 2;
  return BOW + CORNER_DEPTH * (1 - Math.sqrt(Math.max(0, 1 - ((l - a) / CORNER) ** 2)));
}

/** The surface behind the arch: the roof's section lowered to the arch at the face and rising to its full height at the join. */
function domeAt(lat: number, y: number, d: number): number {
  const arch = archAt(lat);
  if (y <= arch) return y <= SHOULDER ? d : planAt(lat);
  const front = planAt(lat), full = edgeAt(ROOF_BY_LAT, Math.abs(lat));
  const t = full - arch < 0.004 ? 1 : Math.min(1, (y - arch) / (full - arch));
  return front + (JOIN - front) * (1 - (1 - t) ** (1 / DOME_POWER));
}
/** The dome's height at (lat, d): domeAt the other way round. */
function domeY(lat: number, d: number): number {
  const arch = archAt(lat), front = planAt(lat), full = edgeAt(ROOF_BY_LAT, Math.abs(lat));
  const s = Math.min(1, Math.max(0, (d - front) / (JOIN - front)));
  return arch + (full - arch) * (1 - (1 - s) ** DOME_POWER);
}

/** Inside a polygon. */
function inside(x: number, y: number, pts: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!, [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** An outer window, on both sides: square against the door, its head falling with the arch into the rounded outer corner. */
export const OUTER_WINDOW: Pt[] = [[0.45, 1.7], [0.45, 2.34], [0.56, 2.318], [0.7, 2.275], [0.81, 2.228], [0.89, 2.175], [0.945, 2.1], [0.972, 2.005], [1.0, 1.7]];
/** The door's window: half width, sill and head. */
export const DOOR_WINDOW = [0.2, 1.7, 2.375] as const;
/** The door's half width, sill and head. */
const DOOR = [0.275, 0.69, 2.405] as const;

/** A polygon mirrored to both sides, one layer each (a layer holds on one interval at each column). */
const pane = (name: string, s: number): NoseLayer => ({
  mat: "cabGlass", name, where: { face: true, y: [OUTER_WINDOW[0]![1], OUTER_WINDOW[1]![1]] },
  inside: (q: NoseQuery) => Math.abs(q.u) <= 2 && q.lat * s > 0 && inside(Math.abs(q.lat), q.y, OUTER_WINDOW),
});

const LAYERS: NoseLayer[] = [
  { mat: "ltRed", name: "face", inside: (q) => Math.abs(q.u) <= 2 && q.y < archAt(q.lat) },
  { mat: "ltRoof", name: "dome", where: { y: [SHOULDER, CROWN] }, inside: (q) => (Math.abs(q.u) <= 2 ? q.y >= archAt(q.lat) : q.y >= SHOULDER) },
  pane("left window", -1),
  pane("right window", 1),
  { mat: "cabGlass", name: "door window", where: { face: true, y: [DOOR_WINDOW[1], DOOR_WINDOW[2]] }, inside: (q) => Math.abs(q.lat) <= DOOR_WINDOW[0] && q.y >= DOOR_WINDOW[1] && q.y <= DOOR_WINDOW[2] },
];

const rect = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y0], [l1, y1], [l0, y1]];
/** Rows of a strip up the face, short enough to follow it. */
function upright(l0: number, l1: number, y0: number, y1: number): Pt[] {
  return rect(l0, l1, y0, y1);
}
/** A rounded rectangle as triangles about its centre. */
function rounded(l0: number, l1: number, y0: number, y1: number, r: number): Pt[] {
  const ring: Pt[] = [];
  const corners: ReadonlyArray<readonly [number, number, number]> = [[l1 - r, y1 - r, 0], [l0 + r, y1 - r, 90], [l0 + r, y0 + r, 180], [l1 - r, y0 + r, 270]];
  for (const [cx, cy, a0] of corners)
    for (let j = 0; j <= 3; j++) { const a = ((a0 + 30 * j) * Math.PI) / 180; ring.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  const mid: Pt = [(l0 + l1) / 2, (y0 + y1) / 2], out: Pt[] = [];
  for (let i = 0; i < ring.length; i++) out.push(mid, ring[i]!, ring[(i + 1) % ring.length]!);
  return out;
}
const DISC = (r: number, n = 14): Pt[] => Array.from({ length: n }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);

/** Lettering on the face centred on lat, its foot at y. */
function text(n: CabNose, mat: string, s: string, lat: number, y: number, h: number, proud: number, k = 0.58): void {
  const w = h * k, gap = h * 0.2;
  n.decal(mat, strokeText(s, lat - strokeWidth(s, w, gap) / 2, y, h, w, gap, false, h * 0.14), proud);
}

/** A pole on the face from y0 to y1 at lat, standing off it on two feet. */
function handrail(m: MeshBuilder, n: CabNose, lat: number, y0: number, y1: number, off0: number): void {
  const at = (y: number, off: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * off, f.p[1] + f.n[1] * off, f.p[2] + f.n[2] * off]; };
  m.rod("black", at(y0, off0), at(y1, off0), 0.013, 6);
  for (const y of [y0, y1]) m.rod("black", at(y, -0.01), at(y, off0), 0.013, 6);
}

/** The lamps on the left half: three clear ones, the red tail lamp, and the pale red reflector under the overhaul date. */
export const TUBE_LAMPS: ReadonlyArray<readonly [number, number, number, string]> = [
  [-0.953, 1.133, 0.062, "lampHead"], [-0.484, 1.133, 0.062, "lampHead"], [-0.72, 0.977, 0.062, "lampHead"], [-0.955, 0.812, 0.062, "reflector"], [-0.484, 0.805, 0.055, "lampRed"],
];

function faceFittings(m: MeshBuilder, n: CabNose): void {
  const [hw, d0, d1] = DOOR;
  m.scope("door", () => {
    for (const s of [-1, 1]) n.decal("seam", upright(s * hw - 0.008, s * hw + 0.008, d0, d1), 0.004);
    n.decal("seam", rect(-hw - 0.008, hw + 0.008, d1, d1 + 0.014), 0.004);
    // the handle on its left edge, and the coloured catch cover on the right-hand panel
    n.plate("black", -0.255, 1.545, [[-0.02, -0.065], [0.02, -0.065], [0.02, 0.065], [-0.02, 0.065]], 0.025, 0.03);
    const f = n.frameAt(-0.255, 1.54), g = n.frameAt(-0.185, 1.66);
    m.rod("black", [f.p[0] + f.n[0] * 0.05, 1.53, f.p[2]], [g.p[0] + g.n[0] * 0.05, 1.665, g.p[2]], 0.014, 6);
    n.plate("ltRed", 0.475, 1.32, [[-0.022, -0.11], [0.022, -0.11], [0.022, 0.11], [-0.022, 0.11]], 0.018, 0.02);
    n.plate("ltRed", 0.485, 1.25, [[-0.03, -0.055], [0.03, -0.055], [0.03, 0.055], [-0.03, 0.055]], 0.03, 0.03);
  });
  // the thin sill of each window, catching the light
  m.scope("window sills", () => {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = 0.45 + (0.55 * i) / 3, b = 0.45 + (0.55 * (i + 1)) / 3; n.decal("sill", rect(Math.min(s * a, s * b), Math.max(s * a, s * b), 1.685, 1.7), 0.006); }
    n.decal("sill", rect(-0.2, 0.2, 1.685, 1.7), 0.006);
  });
  m.scope("set number", () => {
    n.decal("black", rounded(-0.175, 0.175, 1.435, 1.57, 0.045), 0.005);
    text(n, "blindWhite", TUBE_SET, 0, 1.455, 0.095, 0.009, 0.62);
  });
  m.scope("destination", () => {
    n.decal("black", rounded(-1.005, -0.425, 1.245, 1.565, 0.03), 0.008);
    text(n, "blindWhite", "WATFORD", -0.715, 1.465, 0.07, 0.014, 0.62);
    text(n, "blindWhite", "SPECIAL", -0.715, 1.363, 0.07, 0.014, 0.62);
    n.decal("lineMagenta", rect(-0.99, -0.44, 1.258, 1.342), 0.012);
    text(n, "blindWhite", "METROPOLITAN LINE", -0.715, 1.274, 0.052, 0.016, 0.42);
  });
  m.scope("car letter", () => {
    n.decal("lineBlue", rect(0.3, 0.4, 2.215, 2.36), 0.005);
    text(n, "blindWhite", CAR_LETTER, 0.35, 2.243, 0.09, 0.009, 0.72);
  });
  m.scope("overhaul date", () => {
    text(n, "lettering", "9", -1.005, 0.893, 0.05, 0.006);
    text(n, "lettering", "99", -0.915, 0.893, 0.05, 0.006);
    n.decal("lettering", [[-0.978, 0.888], [-0.971, 0.888], [-0.957, 0.948], [-0.978, 0.888], [-0.957, 0.948], [-0.964, 0.948]], 0.006);
  });
  m.scope("lamps", () => TUBE_LAMPS.forEach(([lat, y, r, lens], i) => m.scope(`lamp ${i + 1}`, () => {
    n.plate("lampRim", lat, y, DISC(r), 0.008, 0.02);
    n.plate(lens, lat, y, DISC(r * 0.86), 0.014, 0.01);
  })));
  m.scope("handrails", () => { for (const s of [-1, 1]) { handrail(m, n, s * 0.325, 1.52, 2.07, 0.055); handrail(m, n, s * 1.15, 1.38, 1.95, 0.075); } });
  m.scope("wiper motor", () => {
    const at = (y: number): Vec3 => { const f = n.frameAt(1.07, y); return [f.p[0] + f.n[0] * 0.03, y, f.p[2] + f.n[2] * 0.03]; };
    m.rod("ltRed", at(1.33), at(1.64), 0.026, 8);
  });
  m.scope("rain strip", () => {
    // the lip where the dome springs from the face
    const step = 0.12, tris: Pt[] = [];
    for (let l = -1.2; l < 1.2 - 1e-9; l += step) {
      const b = Math.min(1.2, l + step), ya = archAt(l), yb = archAt(b);
      tris.push([l, ya - 0.014], [b, yb - 0.014], [b, yb + 0.002], [l, ya - 0.014], [b, yb + 0.002], [l, ya + 0.002]);
    }
    n.decal("gutter", tris, 0.006);
  });
  m.scope("ventilator", () => ventilator(m, n));
  m.scope("step", () => {
    const e = n.s.e, x = (d: number) => e * (n.s.xTip - d);
    block(m, "step", Math.min(x(-0.12), x(0.06)), Math.max(x(-0.12), x(0.06)), 0.635, 0.672, -0.34, 0.34);
  });
  m.scope("headstock", () => headstock(m, n));
}

/** The ventilator's slots on each side: they leave the centre line one behind the other and close up towards the outer corner, a fan of chevrons. */
export const VENT = { slots: 6, d: [0.15, 0.4] as const, end: [0.29, 0.36, 0.54] as const };
function ventilator(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e;
  const at = (lat: number, d: number, up: number): Vec3 => {
    const h = 0.01, y = domeY(lat, d);
    const sd = (domeY(lat, d + h) - domeY(lat, d - h)) / (2 * h), sl = (domeY(lat + h, d) - domeY(lat - h, d)) / (2 * h);
    // up the dome's normal: it rises with d (toward -x at e = 1) and falls outward
    const k = Math.hypot(1, sd, sl);
    return [e * (n.s.xTip - d) + (e * sd * up) / k, y + up / k, -e * (lat - (sl * up) / k)];
  };
  const quad = (mat: string, a: Vec3, b: Vec3, p: Vec3, q: Vec3): void => {
    const u: Vec3 = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], v: Vec3 = [q[0] - b[0], q[1] - b[1], q[2] - b[2]];
    let nn: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(nn[0], nn[1], nn[2]) * (nn[1] < 0 ? -1 : 1);
    if (Math.abs(l) < 1e-12) return;
    nn = [nn[0] / l, nn[1] / l, nn[2] / l];
    m.facets(mat, [a, b, p, a, p, q], nn);
  };
  const N = VENT.slots, K = 4;
  for (const s of [-1, 1])
    for (let i = 0; i < N; i++)
      m.scope(`slot ${s < 0 ? "left" : "right"} ${i + 1}`, () => {
        const f = i / (N - 1);
        const from: Pt = [0.012, VENT.d[0] + (VENT.d[1] - VENT.d[0]) * f];
        const to: Pt = [VENT.end[0] - 0.05 * f, VENT.end[1] + (VENT.end[2] - VENT.end[1]) * f];
        // the slot, tapering outward, and the raised lip behind it
        const mid = (t: number): Pt => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * (t * 0.8 + 0.2 * t * t)];
        const wide = (t: number) => 0.021 * (1 - 0.55 * t);
        for (let k = 0; k < K; k++) {
          const [ta, tb] = [k / K, (k + 1) / K], a = mid(ta), b = mid(tb), wa = wide(ta), wb = wide(tb);
          quad("ventSlot", at(s * a[0], a[1] - wa, 0.005), at(s * b[0], b[1] - wb, 0.005), at(s * b[0], b[1] + wb, 0.005), at(s * a[0], a[1] + wa, 0.005));
          quad("ltRoof", at(s * a[0], a[1] + wa, 0.004), at(s * b[0], b[1] + wb, 0.004), at(s * b[0], b[1] + wb + 0.01, 0.012), at(s * a[0], a[1] + wa + 0.012, 0.012));
          quad("ltRoof", at(s * a[0], a[1] + wa + 0.012, 0.012), at(s * b[0], b[1] + wb + 0.01, 0.012), at(s * b[0], b[1] + wb + 0.022, -0.004), at(s * a[0], a[1] + wa + 0.026, -0.004));
        }
      });
}

/** Under the face: the black headstock with its tail lamps and cocks, the timber beam under the step, the coupler. */
function headstock(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, x = (d: number) => e * (n.s.xTip - d);
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, l0: number, l1: number) =>
    block(m, mat, Math.min(x(d0), x(d1)), Math.max(x(d0), x(d1)), y0, y1, Math.min(-e * l0, -e * l1), Math.max(-e * l0, -e * l1));
  /** A round boss or lamp on a face at d, standing `out` ahead of it. */
  const boss = (mat: string, lat: number, y: number, r: number, d: number, out: number, sides = 10) => {
    const ring = Array.from({ length: sides }, (_, i): [number, number] => [-e * lat + r * Math.cos((2 * Math.PI * i) / sides), y + r * Math.sin((2 * Math.PI * i) / sides)]);
    const [a, b] = [Math.min(x(d), x(d - out)), Math.max(x(d), x(d - out))];
    m.sweep(mat, "x", ring, a, ring, b);
  };
  m.scope("beam", () => {
    box("under", 0.05, 0.3, 0.47, RED_FOOT - 0.006, -0.82, 0.82);
    for (const s of [-1, 1]) {
      box("under", 0.17, 0.42, 0.47, RED_FOOT - 0.006, s * 0.82, s * 1.13);
      // its bracket down to the coupler's level
      box("under", 0.09, 0.24, 0.24, 0.47, s * 0.52, s * 0.63);
    }
  });
  m.scope("step beam", () => box("timber", -0.15, 0.05, 0.45, 0.615, -0.45, 0.45));
  m.scope("coupler", () => {
    box("couplerIron", -0.12, 0.42, 0.21, 0.425, -0.4, 0.4);
    for (const s of [-1, 1]) {
      box("couplerIron", -0.17, 0.02, 0.2, 0.435, s * 0.36, s * 0.46);
      box("under", -0.2, 0.0, 0.17, 0.2, s * 0.38, s * 0.53);
    }
    // the throat, the horn beside it and the row of air ports under them
    box("under", -0.128, -0.12, 0.315, 0.385, -0.02, 0.22);
    box("couplerIron", -REACH, -0.12, 0.325, 0.385, -0.2, -0.04);
    for (const l of [-0.16, 0, 0.16]) boss("under", l, 0.255, 0.028, -0.12, 0.012, 8);
  });
  m.scope("tail lamps", () => {
    for (const s of [-1, 1]) { boss("black", s * 0.74, 0.565, 0.068, 0.05, 0.07); boss("lampRed", s * 0.74, 0.565, 0.047, -0.02, 0.012); }
  });
  m.scope("cocks", () => {
    // the drain cocks at the corners (yellow left, red right) and the two line cocks beside the beam
    const cock = (mat: string, lat: number, y0: number, y1: number, d: number) => { m.rod(mat, [x(d), y0, -e * lat], [x(d), y1, -e * lat], 0.017, 6); boss("under", lat, y1, 0.032, d + 0.03, 0.05, 8); };
    cock("cockYellow", -0.98, 0.36, 0.55, 0.13);
    cock("cockRed", 0.98, 0.36, 0.55, 0.13);
    cock("cockRed", -0.6, 0.46, 0.57, 0.01);
    cock("cockYellow", -0.5, 0.46, 0.57, 0.01);
  });
  m.scope("hoses", () => {
    const hose = (pts: Vec3[]) => { for (let i = 0; i + 1 < pts.length; i++) m.rod("hose", pts[i]!, pts[i + 1]!, 0.02, 6); };
    const P = (lat: number, y: number, d: number): Vec3 => [x(d), y, -e * lat];
    hose([P(0.86, 0.5, 0.12), P(0.85, 0.38, 0.09), P(0.8, 0.26, 0.1), P(0.7, 0.24, 0.12)]);
    hose([P(0.68, 0.46, 0.12), P(0.6, 0.33, 0.03), P(0.5, 0.3, 0.02)]);
    hose([P(-0.68, 0.46, 0.12), P(-0.64, 0.33, 0.06), P(-0.5, 0.3, 0.02)]);
    boss("couplerIron", 0.63, 0.36, 0.035, 0.07, 0.07, 8);
  });
}

/** The grid's rows over the shoulder: the roof arc's own heights, so that the dome closes on the body, with some between them. */
const ROOF_ROWS = ROOF.slice(1).map((p) => p[1]);
const ROWS = [RED_FOOT, SHOULDER, SHOULDER + 0.05, ...ROOF_ROWS, 2.455, 2.555, 2.64].sort((a, b) => a - b);

export const TUBE_FACE: SeriesCabFace = {
  dJoin: JOIN, reach: REACH, dSide: 0.45, first: 2.62,
  profile: [[RED_FOOT, 0], [CROWN, 0]],
  corner: [[RED_FOOT, CORNER], [SHOULDER, CORNER]], cornerDepth: [[RED_FOOT, CORNER_DEPTH], [SHOULDER, CORNER_DEPTH]], bulge: BOW,
  reshape: domeAt,
  cols: [8, 5, 1, 1], tolerance: 0.008, rows: ROWS, rowCrossings: true,
  bands: () => [[0, 9, "ltRed"]], roofFrom: 2.33,
  panes: [], layers: LAYERS, fittings: faceFittings,
  lodGlass: { hw: 0.98, y: [1.7, 2.28] },
  lod: { profile: [[RED_FOOT, 0], [2.44, 0], [2.68, 0.17], [2.82, 0.42], [CROWN, JOIN]], corner: [[RED_FOOT, CORNER]], rows: [RED_FOOT, SHOULDER, CROWN], bulge: BOW },
};
