// The running gear of the OBB 1189 (generator/atObb1189.ts), measured on 1189.09 with one
// hood off (Ampflwang 2013) and 1100.102 side-on, through 1-D projective fits over the axles
// (assets/obb-1189/SOURCES.md). Each half, |x| from the middle:
//
// - three drivers of 1,350 mm at 6.86, 3.01 and 1.30 m, the leading axle (870 mm) at 8.85 m;
// - the jackshaft between the first two drivers at 5.19 m, level with their axles: the
//   coupling rod is one straight line from the first driver over the jackshaft to the other two;
// - behind the rods the closed gear case with the round covers of the two motor shafts
//   (0.67 m either side of the jackshaft, 1.17 m up), in front of them the heavy bracket that
//   hangs from the frame over the jackshaft (|z| 1.22, 0.33 m wide);
// - rods 0.14 m deep with a sunk flute, and a big square bearing block on every pin.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { AnimationTrack, Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { ROLLING_SAMPLES, ROLLING_SPEED } from "./rolling.ts";

type Pt = readonly [number, number];

/** Each half's axles from the centre: the coupled drivers (outer first), the leading axle; the jackshaft. */
export const DRIVERS = [6.86, 3.01, 1.3] as const;
export const PONY = 8.85;
export const JACK_X = 5.19;
export const DRIVER_R = 0.675;
export const PONY_R = 0.435;
/** The motor shafts' covers beside the jackshaft: their distance from it and height. */
export const COVER = { dx: 0.67, y: 1.17, r: 0.24 };
/** The bracket over the jackshaft: half its width, its |z|, its foot. */
export const BRACKET = { hw: 0.165, z: [1.17, 1.25] as const, y0: 0.6 };
const SPOKES = 12;
const PONY_SPOKES = 8;
/** The leading wheel's turns a cycle, rounded to a whole number of its spokes so that the loop closes. */
const PONY_TURNS = Math.round((DRIVER_R / PONY_R) * PONY_SPOKES) / PONY_SPOKES;
/** The crank radius and the right side's crank angle (the left leads by 90 degrees). */
const CRANK = 0.3;
const PHI = Math.PI / 6;

const axleY = (r: number, n: number) => r * Math.cos(Math.PI / n);
const pinAt = (x: number, y: number, phi: number): [number, number] => [x + CRANK * Math.cos(phi), y + CRANK * Math.sin(phi)];
const phiOf = (s: number): number => (s > 0 ? PHI : PHI + Math.PI / 2);

/** One side of a thin convex sheet facing n. */
export function sheet(m: MeshBuilder, mat: string, q: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < q.length; i++) pts.push(q[0]!, q[i]!, q[i + 1]!);
  m.facets(mat, pts, n);
}

/** A flat part on side s from |z| z0 to z1; `back` false leaves out the inner face something hides. */
function disc(m: MeshBuilder, mat: string, q: Ring, s: number, z0: number, z1: number, back = true): void {
  m.sweep(mat, "z", q, Math.min(s * z0, s * z1), q, Math.max(s * z0, s * z1), false);
  sheet(m, mat, q.map(([x, y]): Vec3 => [x, y, s * z1]), [0, 0, s]);
  if (back) sheet(m, mat, q.map(([x, y]): Vec3 => [x, y, s * z0]), [0, 0, -s]);
}

/** A spoked wheel on side s: tyre, hub, flat spokes seen from both sides; its outer face at |z| 0.8. */
function spokedWheel(m: MeshBuilder, s: number, x: number, ay: number, R: number, spokes: number, hubR: number): void {
  const n = spokes * 2, ri = R - 0.07, rot = -Math.PI / 2 + Math.PI / n;
  m.scope("tyre", () => {
    const at = (r: number, k: number, z: number): Vec3 => { const a = rot + (2 * Math.PI * k) / n; return [x + r * Math.cos(a), ay + r * Math.sin(a), s * z]; };
    for (let k = 0; k < n; k++) {
      const mid = rot + (2 * Math.PI * (k + 0.5)) / n, u: Pt = [Math.cos(mid), Math.sin(mid)];
      const [a0, b0, a1, b1, p, q] = [at(R, k, 0.665), at(R, k + 1, 0.665), at(R, k, 0.8), at(R, k + 1, 0.8), at(ri, k, 0.8), at(ri, k + 1, 0.8)];
      m.facets("tyre", [a0, b0, b1, a0, b1, a1], [u[0], u[1], 0]);
      // the inner side slopes from the tread's back edge to the face's inner edge and closes the ring
      m.facets("wheel", [a0, b0, q, a0, q, p], [-u[0], -u[1], -s]);
      m.facets("tyre", [a1, b1, q, a1, q, p], [0, 0, s]);
    }
  });
  m.scope("hub", () => disc(m, "wheel", ngon(8, hubR, Math.PI / 8, x, ay), s, 0.7, 0.825, false));
  m.scope("spokes", () => {
    const w0 = 0.036, w1 = 0.026, r0 = hubR - 0.02, r1 = ri + 0.015;
    const face: Vec3[] = [], back: Vec3[] = [];
    for (let k = 0; k < spokes; k++) {
      const ang = ((k + 0.5) / spokes) * Math.PI * 2;
      const u: Pt = [Math.cos(ang), Math.sin(ang)], v: Pt = [-u[1], u[0]];
      const P = (r: number, w: number, z: number): Vec3 => [x + u[0] * r + v[0] * w, ay + u[1] * r + v[1] * w, s * z];
      face.push(P(r0, -w0, 0.785), P(r1, -w1, 0.785), P(r1, w1, 0.785), P(r0, -w0, 0.785), P(r1, w1, 0.785), P(r0, w0, 0.785));
      back.push(P(r0, -w0, 0.7848), P(r1, -w1, 0.7848), P(r1, w1, 0.7848), P(r0, -w0, 0.7848), P(r1, w1, 0.7848), P(r0, w0, 0.7848));
    }
    m.facets("spoke", face, [0, 0, s]);
    m.facets("spoke", back, [0, 0, -s]);
  });
}

/** A wheelset turning as its own part `name` on its axle (`extra` draws what turns with it). */
function wheelset(m: MeshBuilder, name: string, x: number, R: number, spokes: number, hubR: number, extra?: () => void): void {
  const ay = axleY(R, spokes * 2);
  m.scope("wheelset", () =>
    m.spin(name, [x, ay, 0], () => {
      const axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("wheel", "z", axle, -0.7, axle, 0.7, false);
      for (const s of [-1, 1]) spokedWheel(m, s, x, ay, R, spokes, hubR);
      extra?.();
    }));
}

/** A level rod from x a to x b at height y on side s: its deep dark section and the sunk flute's lighter lines round it. */
function rod(m: MeshBuilder, s: number, a: number, b: number, y: number): void {
  const [x0, x1] = a < b ? [a, b] : [b, a];
  block(m, "rod", x0, x1, y - 0.07, y + 0.07, ...side(s, 0.9, 0.945));
  sheet(m, "flute", [[x0 + 0.02, y - 0.034, s * 0.948], [x1 - 0.02, y - 0.034, s * 0.948], [x1 - 0.02, y + 0.034, s * 0.948], [x0 + 0.02, y + 0.034, s * 0.948]], [0, 0, s]);
}

/** A rod's bearing on a pin: the strap's square block with its bolts' ends above, the brass and the pin's end. */
function bearing(m: MeshBuilder, s: number, x: number, y: number): void {
  const w = 0.15, h = 0.145, c = 0.035;
  disc(m, "strap", [[x - w + c, y - h], [x + w - c, y - h], [x + w, y - h + c], [x + w, y + h - c], [x + w - c, y + h], [x - w + c, y + h], [x - w, y + h - c], [x - w, y - h + c]], s, 0.885, 0.99, false);
  block(m, "strap", x - 0.1, x + 0.1, y + h - 0.01, y + h + 0.055, ...side(s, 0.91, 0.965));
  disc(m, "rod", ngon(6, 0.08, 0, x, y), s, 0.98, 1.03, false);
}

// --- the running animation --------------------------------------------------------------
//
// The "running" clip of the steam locomotives (steamGear.ts RUNNING_CLIP), played by distance
// at ROLLING_SPEED: one cycle is one turn of the drivers. Every wheelset and the jackshaft turn
// about their axles (the smaller leading wheels faster); the
// cranks, pins and balance weights turn with their wheels. The rods of a side are one part in
// parallel motion: every pin has the same radius and phase, so they move round the crank circle
// without turning.

/** The clip's sample times: one revolution of the drivers. */
export const RUN_TIMES = Array.from({ length: ROLLING_SAMPLES + 1 }, (_, k) => Math.round(((k * Math.PI * 2 * DRIVER_R) / ROLLING_SPEED / ROLLING_SAMPLES) * 1e6) / 1e6);
/** The wheels' turn at sample k (radians, negative: clockwise seen from the right, rolling toward +X). */
const turnAt = (k: number): number => (-2 * Math.PI * k) / ROLLING_SAMPLES;
const turning = (node: string, f: number): AnimationTrack => ({ node, path: "rotation", values: RUN_TIMES.flatMap((_, k) => [0, 0, Math.sin((turnAt(k) * f) / 2), Math.cos((turnAt(k) * f) / 2)]) });
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** The frame of one half: main plates, gear case, motor shaft covers, brackets, brake blocks and sand pipes. */
function frame(m: MeshBuilder, e: number): void {
  const X = (x: number) => e * x;
  const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  m.scope("main plates", () => {
    for (const s of [-1, 1]) {
      // from the short coupling out over the leading axle, cut up behind it
      const q: Ring = [[0.35, 0.5], [7.7, 0.42], [8.2, 1.0], [8.2, 1.16], [7.5, 1.16], [6.3, 1.48], [0.35, 1.42]];
      disc(m, "black", q.map(([x, y]): [number, number] => [X(x), y]), s, 0.5, 0.56);
    }
    for (const x of [0.4, 5.19, 7.75]) block(m, "black", ...along(x - 0.05, x + 0.05), 0.55, 1.14, -0.51, 0.51);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right drive" : "left drive", () => {
      m.scope("gear case", () => {
        const [a, b] = [JACK_X - 1.02, JACK_X + 0.98];
        disc(m, "casing", [[a, 0.5], [a + 0.25, 0.28], [b - 0.25, 0.28], [b, 0.5], [b, 1.35], [b - 0.15, 1.5], [a + 0.15, 1.5], [a, 1.35]].map(([x, y]): [number, number] => [X(x!), y!]), s, 0.555, 0.72);
      });
      m.scope("motor shaft covers", () => {
        for (const d of [-1, 1]) {
          const x = X(JACK_X + d * COVER.dx);
          disc(m, "black", ngon(10, COVER.r + 0.035, 0, x, COVER.y), s, 0.71, 0.745, false);
          disc(m, "cover", ngon(10, COVER.r, 0, x, COVER.y), s, 0.74, 0.785, false);
          block(m, "black", x - 0.022, x + 0.022, COVER.y - COVER.r + 0.03, COVER.y + COVER.r - 0.03, ...side(s, 0.78, 0.797));
        }
      });
      m.scope("jackshaft bracket", () => {
        // flared where it hangs from the frame, cut to a narrow foot below
        const [hw, y0] = [BRACKET.hw, BRACKET.y0], [z0, z1] = BRACKET.z;
        const x = X(JACK_X);
        disc(m, "bracket", [[x - hw * 0.55, y0], [x + hw * 0.55, y0], [x + hw, y0 + 0.24], [x + hw, 1.28], [x - hw, 1.28], [x - hw, y0 + 0.24]], s, z0, z1);
        disc(m, "bracket", [[x - hw, 1.28], [x + hw, 1.28], [x + hw + 0.12, 1.5], [x - hw - 0.12, 1.5]], s, z0, z1);
        block(m, "black", x - 0.13, x + 0.13, y0 - 0.05, y0 + 0.01, ...side(s, 0.6, z1 + 0.05));
      });
      m.scope("brake gear", () => {
        for (const x of [DRIVERS[0] + 0.76, DRIVERS[1] - 0.755, DRIVERS[1] + 0.76, DRIVERS[2] - 0.76]) {
          block(m, "black", ...along(x - 0.04, x + 0.04), 0.36, 1.12, ...side(s, 0.67, 0.79));
        }
        m.rod("black", [X(DRIVERS[1] + 0.76), 0.3, s * 0.86], [X(DRIVERS[0] - 0.76), 0.3, s * 0.86], 0.025, 4);
        // the sand pipe down to the first driver
        m.rod("black", [X(8.0), 1.12, s * 0.9], [X(7.52), 0.42, s * 0.83], 0.022, 4);
      });
    });
}

/** One half's coupled drivers, jackshaft, rods and frame (e = +1 the front half): one turning unit; its tracks into `tracks`. */
export function driveUnit(m: MeshBuilder, e: number, tracks: AnimationTrack[]): void {
  const ay = axleY(DRIVER_R, SPOKES * 2);
  const half = e > 0 ? "front" : "rear";
  // the bogie's pivot as MeshCore.bogie sets it (its axles' mean, to the millimetre): the rods' translations are relative to it
  const pivot: [number, number] = [r3(DRIVERS.reduce((t, d) => t + e * d, 0) / DRIVERS.length), r3(ay)];
  /** What turns on a shaft at x: on each side the crank's web and pin and the balance weight opposite. */
  const cranks = (x: number, R: number) => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right crank" : "left crank", () => {
        const phi = phiOf(s), pin = pinAt(x, ay, phi);
        const cw: Vec3[] = [];
        for (let k = 0; k <= 6; k++) {
          const a = phi + Math.PI - 0.8 + (1.6 * k) / 6;
          cw.push([x + Math.cos(a) * R, ay + Math.sin(a) * R, 0]);
        }
        sheet(m, "weight", cw.map((p): Vec3 => [p[0], p[1], s * 0.806]), [0, 0, s]);
        sheet(m, "weight", cw.map((p): Vec3 => [p[0], p[1], s * 0.8055]), [0, 0, -s]);
        disc(m, "wheel", ngon(6, 0.15, 0, pin[0], pin[1]), s, 0.77, 0.87, false);
      });
  };
  m.bogie(() => {
    DRIVERS.forEach((d, i) => {
      const name = `driver-${half}-${i + 1}`;
      wheelset(m, name, e * d, DRIVER_R, SPOKES, 0.2, () => cranks(e * d, DRIVER_R - 0.075));
      tracks.push(turning(name, 1));
    });
    m.scope("frame", () => frame(m, e));
    m.scope("jackshaft", () => {
      const x = e * JACK_X, name = `jackshaft-${half}`;
      m.spin(name, [x, ay, 0], () => {
        for (const s of [-1, 1]) disc(m, "wheel", ngon(8, 0.22, Math.PI / 8, x, ay), s, 0.7, 0.835, false);
        cranks(x, 0.54);
      });
      tracks.push(turning(name, 1));
    });
    for (const s of [-1, 1]) {
      const phi = phiOf(s), y = ay + CRANK * Math.sin(phi), px = CRANK * Math.cos(phi);
      const at = [DRIVERS[0], JACK_X, DRIVERS[1], DRIVERS[2]].map((x) => e * x + px);
      const name = `rods-${half}-${s > 0 ? "right" : "left"}`;
      m.spin(name, [at[0]!, y, 0], () => {
        m.scope("coupling rod", () => { for (let i = 0; i + 1 < at.length; i++) rod(m, s, at[i]!, at[i + 1]!, y); });
        m.scope("bearings", () => { for (const x of at) bearing(m, s, x, y); });
        m.scope("knuckles", () => {
          // the rod's joints beside the jackshaft and the middle driver
          for (const x of [at[1]! + e * 0.28, at[2]! - e * 0.28]) disc(m, "strap", ngon(6, 0.095, 0, x, y), s, 0.89, 0.975, false);
        });
      });
      tracks.push({
        node: name, path: "translation",
        values: RUN_TIMES.flatMap((_, k) => {
          const p = pinAt(e * DRIVERS[0], ay, phi + turnAt(k));
          return [p[0] - pivot[0], p[1] - pivot[1], 0];
        }),
      });
    }
  });
}

/** The leading axle: an Adams axle in its own frame, its own turning unit; its track into `tracks`. */
export function ponyUnit(m: MeshBuilder, e: number, tracks: AnimationTrack[]): void {
  const ay = axleY(PONY_R, PONY_SPOKES * 2);
  const name = `pony-${e > 0 ? "front" : "rear"}`;
  m.bogie(() => {
    wheelset(m, name, e * PONY, PONY_R, PONY_SPOKES, 0.17);
    m.scope("axle frame", () => {
      for (const s of [-1, 1]) {
        const q: Ring = [[e * PONY - 0.55, ay - 0.05], [e * PONY + 0.45, ay - 0.05], [e * PONY + 0.45, ay + 0.5], [e * PONY - 0.55, ay + 0.5]];
        disc(m, "black", q, s, 0.5, 0.58);
      }
    });
  });
  tracks.push(turning(name, PONY_TURNS));
}
