// The refined world buses' own fittings (docs/models/world-buses-detail.md): ten
// buses of the world fleet that carry the confirmed buses' fine detail
// (WorldBusSpec.detail) and, drawn here as their WorldBusSpec.extras, what makes each
// recognisable from the game's camera - the New Routemaster's glazed staircases, the
// AEC Routemaster's radiator and route boxes, the school bus's warning lamps and stop
// arm, a trolleybus's roof equipment, the RTO's roof rack and arch lips, the
// Scenicruiser's fluted sides, the coaches' luggage bays, gutters, hatches and
// louvres. Every function takes the city bus context and its spec; u is metres from
// the nose, the factory's x is c.x(u).

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { endBadge, endBar, endLamp, endLettering, endPoint, endShape, endSlab, gridSlab, sidePoint, sideSlab, type BusFrame } from "./busKit.ts";
import { roofBox, type CityCtx } from "./cityBuses.ts";
import { block } from "./vehicleParts.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";
import { joinAt, stalkMirrors, type BusFace } from "./busFace.ts";
import { edgeAt } from "./seriesCab.ts";
import type { CabNose, NoseQuery, Pt } from "./cabNose.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

type Extras = (c: CityCtx, s: WorldBusSpec) => void;

// ---------------------------------------------------------------------------
// the toolkit

/** The rigid bodies in u, front first. */
const bodiesOf = (s: WorldBusSpec): ReadonlyArray<readonly [number, number]> => s.bodies ?? [[0, s.length]];

/** A flat convex outline (x, y points) on side `sd`, laid on the shell `proud` out of it. Within one piece of the section. */
function sidePoly(m: MeshBuilder, mat: string, f: BusFrame, sd: number, pts: Array<[number, number]>, proud: number): void {
  m.slab(mat, pts.map(([x, y]) => sidePoint(f, sd, x, y, proud)), [0, 0, -sd * (2 * proud + 0.02)]);
}

/** A roof hatch at each u: its frame on the roof and the lid on it (`lid` the roof's colour), `half` wide each way and `len` long. */
function hatches(c: CityCtx, s: WorldBusSpec, us: readonly number[], lid = "pod", half = 0.42, len = 0.72): void {
  for (const u of us) {
    const [x0, x1] = [c.x(u + len / 2), c.x(u - len / 2)];
    roofBox(c, "roof hatches", x0, x1, -half, half, s.height + 0.035, "frame", s.height - 0.06);
    c.d.fit("roof hatches", (x0 + x1) / 2, () => block(c.m(), lid, x0 + 0.04, x1 - 0.04, s.height + 0.03, s.height + 0.065, -half + 0.04, half - 0.04));
  }
}

/** A rain gutter along both sides of every body at height y, under the eave. */
function gutters(c: CityCtx, s: WorldBusSpec, y: number): void {
  for (const [u0, u1] of bodiesOf(s)) {
    const [x0, x1] = [c.x(u1) + 0.15, c.x(u0) - 0.15 - (u0 === 0 ? s.front.rake + 0.25 : 0)];
    c.d.fit("gutters", (x0 + x1) / 2, () => {
      for (const sd of [-1, 1]) sideSlab(c.m(), "frame", c.frame, sd, x0, x1, y, y + 0.03, 0.026);
    });
  }
}

/** Louvres on side `sd` over u0..u1, y0..y1: a dark surround and its slats. */
function louvres(c: CityCtx, sd: number, u0: number, u1: number, y0: number, y1: number, mat = "grille"): void {
  const [x0, x1] = [c.x(u1), c.x(u0)];
  c.d.fit("louvres", (x0 + x1) / 2, () => {
    const m = c.m();
    sideSlab(m, "frame", c.frame, sd, x0 - 0.03, x1 + 0.03, y0 - 0.03, y1 + 0.03, 0.008);
    const n = Math.max(2, Math.floor((y1 - y0) / 0.065));
    const p = (y1 - y0) / n;
    for (let i = 0; i < n; i++) sideSlab(m, mat, c.frame, sd, x0, x1, y0 + i * p + p * 0.2, y0 + (i + 1) * p - p * 0.2, 0.018);
  });
}

/** Hinged flaps on side `sd` (luggage bays, engine and service doors): a seam round each and a chrome handle. */
function flaps(c: CityCtx, sd: number, runs: ReadonlyArray<readonly [number, number]>, y0: number, y1: number): void {
  for (const [u0, u1] of runs) {
    const [x0, x1] = [c.x(u1), c.x(u0)];
    c.d.fit("flaps", (x0 + x1) / 2, () => {
      const m = c.m();
      for (const [a, b, ya, yb] of [[x0, x1, y0, y0 + 0.014], [x0, x1, y1 - 0.014, y1], [x0, x0 + 0.014, y0, y1], [x1 - 0.014, x1, y0, y1]] as const) {
        sideSlab(m, "frame", c.frame, sd, a, b, ya, yb, 0.01);
      }
      const xm = (x0 + x1) / 2;
      sideSlab(m, "chrome", c.frame, sd, xm - 0.09, xm + 0.09, y1 - 0.12, y1 - 0.09, 0.02);
    });
  }
}

/** A name along side `sd` over u0..u1 at height y, read from afar: a row of strokes `pitch` apart. */
function sideName(c: CityCtx, sd: number, u0: number, u1: number, y: number, h: number, mat: string, pitch = 0.09): void {
  const [x0, x1] = [c.x(u1), c.x(u0)];
  c.d.fit("names", (x0 + x1) / 2, () => {
    const n = Math.max(3, Math.round((x1 - x0) / pitch));
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      // short strokes between the tall ones, as letters' bars read at a distance
      const tall = i % 3 !== 1;
      sideSlab(c.m(), mat, c.frame, sd, x0 + i * w + w * 0.2, x0 + (i + 1) * w - w * 0.2, tall ? y : y + h * 0.3, tall ? y + h : y + h * 0.7, 0.014);
    }
  });
}

/** A strip along side `sd` over u0..u1 at y0..y1, cut round the wheel arches and (on the right) the doors. */
function sideStrip(c: CityCtx, s: WorldBusSpec, sd: number, u0: number, u1: number, y0: number, y1: number, mat: string, proud = 0.012): void {
  const r = s.wheelRadius;
  const archTop = Math.max(r * 2.17, s.floor + 0.35);
  const cuts: Array<[number, number]> = [];
  if (y0 < archTop + 0.04) for (const a of s.axles) cuts.push([a.at - r - 0.2, a.at + r + 0.2]);
  if (sd > 0) for (const [d0, d1] of s.doors) cuts.push([d0 - 0.08, d1 + 0.08]);
  for (const [b0, b1] of bodiesOf(s)) cuts.push([b1 - 0.05, b1 + 1.0], [b0 - 1.0, b0 + 0.05]);
  cuts.sort((p, q) => p[0] - q[0]);
  let at = u0;
  const pieces: Array<[number, number]> = [];
  for (const [a, b] of cuts) {
    if (b <= at || a >= u1) continue;
    if (a - at > 0.25) pieces.push([at, a]);
    at = Math.max(at, b);
  }
  if (u1 - at > 0.25) pieces.push([at, u1]);
  for (const [a, b] of pieces) {
    const [x0, x1] = [c.x(b), c.x(a)];
    c.d.fit("strips", (x0 + x1) / 2, () => sideSlab(c.m(), mat, c.frame, sd, x0, x1, y0, y1, proud));
  }
}

/**
 * A double-decker's glazed staircase on side `sd`: a band of glass `w` long rising
 * diagonally from the lower deck's windows at ua to the upper deck's at ub, in a frame.
 */
function staircase(c: CityCtx, s: WorldBusSpec, sd: number, ua: number, ub: number, w: number): void {
  const low = s.screen.y1;
  const up = s.upper!.pane.glass[0];
  const [xa, xb] = [c.x(ua), c.x(ub)];
  const d = w * Math.sign(xb - xa);
  c.d.fit("staircase glazing", (xa + xb) / 2, () => {
    const m = c.m();
    sidePoly(m, "frame", c.frame, sd, [[xa - d * 0.06, low - 0.06], [xa + d * 1.06, low - 0.06], [xb + d * 1.06, up + 0.06], [xb - d * 0.06, up + 0.06]], 0.012);
    sidePoly(m, "glassDark", c.frame, sd, [[xa, low - 0.04], [xa + d, low - 0.04], [xb + d, up + 0.04], [xb, up + 0.04]], 0.03);
  });
}

/** The route box on the tail between the decks (or under the rear window): a dark box and its lit text. */
function rearRouteBox(c: CityCtx, y0: number, y1: number, half = 0.45): void {
  c.d.fit("rear route box", c.tail, () => {
    endSlab(c.m(), "sign", c.frame, -1, -half, half, y0, y1, 0.03);
    endSlab(c.m(), "signText", c.frame, -1, -half + 0.07, half - 0.07, y0 + 0.06, y1 - 0.06, 0.034);
  });
}

/** An open rear platform's grab pole: chrome, floor to ceiling, in the middle of the doorway, at its outer edge. */
function platformPole(c: CityCtx, s: WorldBusSpec): void {
  const [d0, d1] = s.doors[s.doors.length - 1]!;
  const xp = c.x((d0 + d1) / 2);
  c.d.fit("platform pole", xp, () => c.m().rod("chrome", [xp, s.door.bottom + 0.02, c.hw - 0.05], [xp, s.door.top - 0.02, c.hw - 0.05], 0.022, 8));
}

/** The maker's name on the nose at height y, and (`band`) the dark panel the head lamps sit in, across the nose. */
function noseName(c: CityCtx, s: WorldBusSpec, y: number, band = false): void {
  c.d.fit("nose name", c.nose, () => {
    const m = c.m();
    endLettering(m, c.frame, 1, -0.3, 0.3, y, 0.05, 0.02);
    if (band) endSlab(m, "frame", c.frame, 1, -c.hw + 0.06, c.hw - 0.06, s.lamps.y0 - 0.06, s.lamps.y1 + 0.06, 0.004);
  });
}

/**
 * A roof rack over u0..u1: two rails on posts and cross bars at its ends, and
 * (`ladder`) the ladder up the tail's right beside the rear window.
 */
function roofRack(c: CityCtx, s: WorldBusSpec, u0: number, u1: number, ladder: boolean): void {
  const [x0, x1] = [c.x(u1), c.x(u0)];
  const yr = s.height + 0.16;
  const zr = Math.min(0.88, c.hw - 0.37);
  c.d.roofItem(x0, x1, -zr - 0.04, zr + 0.04, s.height - 0.1, yr + 0.02, "frame");
  c.d.fit("roof rack", (x0 + x1) / 2, () => {
    const m = c.m();
    for (const z of [-zr, zr]) {
      m.rod("frame", [x0, yr, z], [x1, yr, z], 0.018, 6);
      for (let i = 0; i <= 5; i++) {
        const x = x0 + ((x1 - x0) * i) / 5;
        m.rod("frame", [x, s.height - 0.1, z * 0.95], [x, yr, z], 0.015, 6);
      }
    }
    for (const x of [x0, x1]) m.rod("frame", [x, yr, -zr], [x, yr, zr], 0.018, 6);
  });
  if (ladder) c.d.fit("ladder", c.tail, () => {
    const m = c.m();
    const at = (z: number, y: number): Vec3 => endPoint(c.frame, -1, z, y, 0.05);
    const [ya, yb] = [1.0, s.eave - 0.02];
    const [za, zb] = [c.hw - 0.27, c.hw - 0.09];
    for (const z of [za, zb]) m.rod("frame", at(z, ya), at(z, yb), 0.015, 6);
    for (let y = ya + 0.15; y < yb - 0.05; y += 0.25) m.rod("frame", at(za, y), at(zb, y), 0.012, 6);
  });
}

/**
 * A trolleybus's roof gear behind its poles' base (the poles' tips lie about u 9.8
 * lowered): the converter's box with ventilation grilles over u 4.7..8.1, the two
 * rope retrievers' reels at u 8.5 and the hooks the lowered poles rest in at u 9.15.
 * (The ropes are not drawn: the poles' clip moves rigid pieces, and a rope from a
 * fixed reel to a moving tip changes length.)
 */
function trolleyGear(c: CityCtx, s: WorldBusSpec): void {
  const H = s.height;
  const [x0, x1] = [c.x(8.1), c.x(4.7)];
  roofBox(c, "roof equipment", x0, x1, -0.95, 0.95, H + 0.32, "pod", H - 0.08);
  c.d.fit("roof equipment", (x0 + x1) / 2, () => {
    const m = c.m();
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
      const y = H + 0.06 + i * 0.075;
      const [z0, z1] = sd > 0 ? [0.94, 0.965] : [-0.965, -0.94];
      block(m, "grille", x0 + 0.2, x1 - 0.2, y, y + 0.04, z0, z1);
    }
  });
  // the retrievers: a housing and its drum under each pole
  const xr = c.x(8.5);
  c.d.roofItem(xr - 0.15, xr + 0.15, -0.44, 0.44, H - 0.06, H + 0.24, "frame");
  c.d.fit("retrievers", xr, () => {
    const m = c.m();
    for (const sd of [-1, 1]) {
      block(m, "frame", xr - 0.15, xr + 0.15, H - 0.06, H + 0.1, ...(sd > 0 ? [0.16, 0.44] as [number, number] : [-0.44, -0.16] as [number, number]));
      m.rod("pole", [xr, H + 0.15, sd * 0.19], [xr, H + 0.15, sd * 0.41], 0.085, 10);
    }
  });
  // the poles' hooks, under the lowered poles
  const xh = c.x(9.15);
  c.d.roofItem(xh - 0.06, xh + 0.06, -0.36, 0.36, H - 0.08, H + 0.38, "frame");
  c.d.fit("pole hooks", xh, () => {
    for (const z of [-0.3, 0.3]) {
      block(c.m(), "frame", xh - 0.04, xh + 0.04, H - 0.08, H + 0.34, z - 0.06, z - 0.045);
      block(c.m(), "frame", xh - 0.04, xh + 0.04, H - 0.08, H + 0.34, z + 0.045, z + 0.06);
    }
  });
}

/**
 * Wheel covers (spats) over the rear wheels' arches, both sides: a panel on the shell
 * from below the tyre's middle up over the arch, its back 5 mm into the shell, clear
 * of the tyres and hub caps behind it. The steered wheels stay open.
 */
function spats(c: CityCtx, s: WorldBusSpec, mat: string): void {
  const r = s.wheelRadius;
  const half = r + 0.12 + 0.07;
  const top = Math.max(r * 2.17, s.floor + 0.35) + 0.07;
  for (const a of s.axles.slice(1)) {
    const x = c.x(a.at);
    c.d.fit("wheel covers", x, () => {
      for (const sd of [-1, 1]) sideSlab(c.m(), mat, c.frame, sd, x - half, x + half, 0.4, top, 0.024, 0.005);
    });
  }
}

/**
 * Service flaps low on the left between the axles (the batteries, the fuel filler, the
 * heater): two flaps with handles, clear of the arches, and the filler's chrome cap.
 */
function serviceFlaps(c: CityCtx, s: WorldBusSpec): void {
  const r = s.wheelRadius + 0.12;
  const a0 = s.axles[0]!.at + r + 0.25;
  const a1 = s.axles[1]!.at - r - 0.25;
  if (a1 - a0 < 2.0) return;
  const top = Math.min(s.belt - 0.08, s.floor + 0.62);
  flaps(c, -1, [[a0, a0 + 0.9], [a1 - 0.9, a1]], s.floor + 0.08, top);
  const xf = c.x(a0 + 1.25);
  c.d.fit("fuel filler", xf, () => sideSlab(c.m(), "chrome", c.frame, -1, xf - 0.07, xf + 0.07, top - 0.16, top - 0.04, 0.016));
}

/** A round lamp on an end in a dark housing, `mat` its lens. */
const endRound = (m: MeshBuilder, f: BusFrame, end: 1 | -1, mat: string, z: number, y: number, r: number, proud = 0.026): void =>
  endLamp(m, mat, f, end, z, y, r, proud, "frame", 10);

/** A ring of n points round (z, y) on an end, for an outline. */
const ringOn = (n: number, r: number, z: number, y: number, rot = 0): Ring =>
  Array.from({ length: n }, (_, i): [number, number] => [z + r * Math.cos(rot + (i / n) * 2 * Math.PI), y + r * Math.sin(rot + (i / n) * 2 * Math.PI)]);

// ---------------------------------------------------------------------------
// the designs

// New Routemaster: curved ends (busFace.ts) and sides that differ. t is lat / half width: on the
// nose -1 is the door side, on the tail +1 is.

/** Black and glass on the skin between two edges by t ([t, y], held past their ends). */
const nrmField = (mat: string, name: string, lo: Pt[], hi: Pt[]) => ({
  mat, name,
  inside: (q: NoseQuery): boolean => {
    const t = Math.max(-1, Math.min(1, q.lat / q.hw));
    return q.y > edgeAt(lo, t) && q.y < edgeAt(hi, t);
  },
});

const disc = (r: number, n = 14): Pt[] => Array.from({ length: n }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);
const boxAt = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** A straight strip on a face, cut into `n` so that it follows the curve. */
function faceStrip(n: CabNose, mat: string, a: Pt, b: Pt, w: number, proud: number, k = 6): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ox, oy] = [(-(b[1] - a[1]) / len) * (w / 2), ((b[0] - a[0]) / len) * (w / 2)];
  const at = (t: number, s: number): Pt => [a[0] + (b[0] - a[0]) * t + s * ox, a[1] + (b[1] - a[1]) * t + s * oy];
  for (let i = 0; i < k; i++) {
    const [t0, t1] = [i / k, (i + 1) / k];
    n.decal(mat, [at(t0, -1), at(t1, -1), at(t1, 1), at(t0, -1), at(t1, 1), at(t0, 1)], proud);
  }
}

/** A straight closed bar on a face from a to b, its middle on the skin's normal. */
function faceBar(n: CabNose, mat: string, a: Pt, b: Pt, w: number, proud: number, depth: number): void {
  const [cx, cy] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [dx, dy] = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2];
  const [ox, oy] = [(-dy / len) * w, (dx / len) * w];
  n.plate(mat, cx, cy, [[-dx - ox, -dy - oy], [dx - ox, dy - oy], [dx + ox, dy + oy], [-dx + ox, -dy + oy]], proud, depth);
}

/** Lettering on a face about `lat`, its foot at y, strokes uncut: short enough for a gentle curve. */
function faceText(n: CabNose, mat: string, text: string, lat: number, y: number, h: number, proud: number): void {
  const [w, gap] = [h * 0.6, h * 0.19];
  n.decal(mat, strokeText(text, lat - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.16), proud);
}

/** The head lamp: a dished surround of the paint round it, a silver disc with a ring of eight LEDs round the main one. */
function nrmHeadLamp(m: MeshBuilder, n: CabNose, lat: number, surround: string): void {
  const y = 0.72;
  const at = { lat, y };
  m.scope("head lamp", () => {
    n.plate(surround, lat, y, disc(0.18, 12), 0.03, 0.12);
    n.plate("ledDish", lat, y, disc(0.138, 12), 0.042, 0.05);
    n.plate("lampHead", lat, y, disc(0.05, 10), 0.052, 0.02);
    const hex = disc(0.022, 6);
    for (const [a, b] of disc(0.095, 8)) n.plate("lampHead", lat + a, y + b, [hex[0]!, hex[2]!, hex[3]!, hex[5]!], 0.05, 0.02, at);
  });
}

export const newRoutemasterFaces: { front: BusFace; rear: BusFace } = {
  front: {
    bands: [[0.3, 4.08, "body"]], roof: "body",
    face: {
      dJoin: 1.7, joinBack: [[0.3, 0.38], [2.56, 0.38], [3.42, 0.62], [4.08, 1.05], [4.39, 1.7]], dSide: 0.3,
      profile: [[0.3, 0.06], [0.55, 0], [1.42, 0.02], [2.52, 0.08], [3.42, 0.16], [4.02, 0.38], [4.08, 0.42], [4.18, 0.58], [4.28, 0.86], [4.35, 1.2], [4.39, 1.7]],
      corner: [[0.3, 0.42], [2.52, 0.42], [3.42, 0.6], [4.08, 0.75], [4.39, 0.8]],
      cornerDepth: [[0.3, 0.24], [2.52, 0.24], [3.42, 0.38], [4.08, 0.52], [4.39, 0.4]],
      bulge: 0.05, cols: [4, 4, 1, 1], tolerance: 0.028, roofFrom: 4.08,
      rows: [0.55, 1.42, 3.42, 3.75, 4.02, 4.18, 4.28],
      panes: [],
      masks: [{ lat: [-0.98, 0.98], y: [2.68, 3.22], r: 0.07, mat: "black" }],
      layers: [
        nrmField("black", "wedge", [[-1, 0.42], [-0.71, 0.5], [-0.44, 0.61], [-0.14, 0.74], [0.16, 0.9], [0.44, 1.06], [0.71, 1.24], [0.93, 1.37], [1, 1.38]], [[0, 2.52]]),
        nrmField("glass", "windscreen", [[-1, 0.98], [-0.5, 0.94], [-0.05, 0.94], [0.16, 0.99], [0.44, 1.12], [0.71, 1.3], [0.93, 1.44], [1, 1.46]], [[0, 2.45]]),
        nrmField("black", "upper surround", [[0, 3.42]], [[0, 4.08]]),
        nrmField("glass", "upper windscreen", [[0, 3.48]], [[0, 4.02]]),
      ],
      fittings: (m, n) => {
        m.scope("display", () => { faceText(n, "signText", "38", -0.68, 2.82, 0.27, 0.008); faceText(n, "signText", "Victoria", 0.25, 2.86, 0.16, 0.008); });
        nrmHeadLamp(m, n, 1.02, "body");
        nrmHeadLamp(m, n, -1.02, "black");
        m.scope("fog lamps", () => { for (const l of [-0.92, 0.92]) n.lamp(l, 0.42, 0.05, "lampHead", "chrome", 8); });
        m.scope("roundel", () => {
          n.plate("chrome", 0, 0.7, disc(0.085), 0.018, 0.05);
          n.plate("body", 0, 0.7, disc(0.055), 0.026, 0.05);
          n.plate("chrome", 0, 0.7, boxAt(0.22, 0.035), 0.034, 0.05);
        });
        m.scope("plate", () => {
          n.plate("plate", 0, 0.44, boxAt(0.56, 0.12), 0.02, 0.04);
          faceText(n, "black", "LT12GHT", 0, 0.403, 0.075, 0.026);
        });
        m.scope("seams", () => { faceStrip(n, "black", [0.56, 0.31], [0.56, 1.08], 0.012, 0.006, 5); faceStrip(n, "black", [-0.56, 0.31], [-0.56, 0.6], 0.012, 0.006, 3); });
        m.scope("wipers", () => {
          for (const [a, b, w] of [[[-0.62, 2.5], [-0.05, 2.35], 0.03], [[-0.4, 2.36], [0.35, 2.33], 0.04], [[0.42, 2.5], [0.7, 2.37], 0.03], [[0.45, 2.34], [0.92, 2.37], 0.04]] as Array<[Pt, Pt, number]>) faceBar(n, "frame", a, b, w, w - 0.002, w + 0.02);
        });
      },
    },
  },
  rear: {
    bands: [[0.3, 4.08, "body"]], roof: "body",
    face: {
      dJoin: 2, joinBack: [[0.3, 0.46], [2.56, 0.46], [3, 0.62], [3.42, 0.85], [3.8, 1.15], [4.08, 1.5], [4.39, 2]], dSide: 0.4,
      profile: [[0.3, 0.03], [0.55, 0], [1.5, 0], [2.55, 0.04], [3, 0.1], [3.42, 0.2], [3.7, 0.33], [3.95, 0.52], [4.12, 0.75], [4.26, 1.08], [4.34, 1.46], [4.39, 2]],
      corner: [[0.3, 0.42], [2.55, 0.5], [3.42, 0.66], [4.08, 0.85], [4.39, 0.9]],
      cornerDepth: [[0.3, 0.36], [2.55, 0.36], [3, 0.44], [3.42, 0.58], [3.8, 0.68], [4.08, 0.7], [4.39, 0.4]],
      bulge: 0.04, cols: [4, 4, 1, 1], tolerance: 0.028, roofFrom: 4.08,
      rows: [0.55, 1.5, 3, 3.42, 3.7, 3.95, 4.12, 4.26, 4.34],
      panes: [],
      layers: [
        nrmField("black", "skirt and sweep", [[-1, 3.42], [-0.97, 3.1], [-0.8, 2.7], [-0.52, 2.2], [-0.2, 1.5], [0.12, 1.02], [0.4, 0.7], [0.64, 0.46], [0.85, 0.34], [1, 0.33]],
          [[-1, 4.08], [-0.85, 3.98], [-0.6, 3.68], [-0.28, 3.32], [0.08, 2.96], [0.42, 2.66], [0.62, 2.55], [1, 2.52]]),
        nrmField("glass", "rear window", [[-1, 3.3], [-0.72, 2.66], [-0.5, 2.26], [-0.18, 1.58], [0, 1.37], [0.2, 1.28], [1, 1.26]], [[0, 2.46]]),
        nrmField("glass", "upper rear window", [[-1, 3.48], [-0.96, 3.2], [-0.8, 2.8], [-0.71, 2.6], [1, 2.6]], [[-1, 4.02], [-0.85, 3.91], [-0.6, 3.61], [-0.28, 3.25], [0.08, 2.89], [0.4, 2.6], [1, 2.4]]),
      ],
      fittings: (m, n) => {
        m.scope("lamps", () => {
          for (const [y, r, mat] of [[1.06, 0.068, "lampAmber"], [0.85, 0.068, "lampRed"], [0.64, 0.068, "lampHead"], [0.47, 0.04, "lampRed"]] as const) n.lamp(1.02, y, r, mat, "black", 8);
          for (const [y, r, mat] of [[1.06, 0.06, "lampAmber"], [0.86, 0.06, "lampRed"], [0.66, 0.06, "lampHead"]] as const) n.lamp(-1.04, y, r, mat, "black", 8);
          n.lamp(-0.62, 0.56, 0.05, "lampHead", "black", 8);
        });
        m.scope("plate", () => {
          n.plate("plateYellow", -0.22, 0.56, boxAt(0.56, 0.12), 0.02, 0.04);
          faceText(n, "black", "LT12GHT", -0.22, 0.523, 0.075, 0.026);
        });
        m.scope("route number", () => faceText(n, "signText", "38", -0.3, 2.69, 0.28, 0.01));
        // the stairs' yellow rail behind the glass
        m.scope("rail", () => faceStrip(n, "pole", [-0.45, 2.42], [0.28, 1.72], 0.035, 0.008, 5));
        // the engine's vent in the red tail, its lower corner cut along the sweep
        m.scope("vent", () => {
          n.plate("grille", 0.36, 3.18, [[0.05, -0.36], [0.36, -0.36], [0.36, 0.36], [-0.38, 0.36], [-0.38, -0.02]], 0.016, 0.05);
          for (let i = 0; i < 8; i++) {
            const y = 2.87 + i * 0.086;
            const left = y > 3.14 ? 0 : (0.4 * (3.14 - y)) / 0.32;
            n.plate("body", 0.36, y, [[left - 0.36, -0.027], [0.34, -0.027], [0.34, 0.027], [left - 0.36, 0.027]], 0.028, 0.04, { lat: 0.36, y: 3.18 });
          }
        });
      },
    },
  },
};

/**
 * New Routemaster (LT7): the off side's glazed staircase, a parallelogram of glass from the lower
 * deck's windows up and forward to the upper deck's front ones, the red diagonal between it and
 * the black field of the driver's window; the door side's long upper row ending in a curved pane,
 * its black band between the doors; vents at the tail, roundels, the mirrors on their arms and the
 * branch guard at the door side's upper corner.
 */
export const newRoutemaster: Extras = (c, s) => {
  const [fr, re] = [s.faces!.front!, s.faces!.rear!];
  const nose = (y: number, add = -0.02): Pt => [joinAt(fr, y) + add, y];
  const tail = (y: number, add = -0.02): Pt => [s.length - joinAt(re, y) - add, y];
  const poly = (group: string, sd: number, mat: string, pts: Pt[], proud: number): void => {
    const us = pts.map(([u]) => u);
    c.d.fit(group, c.x((Math.min(...us) + Math.max(...us)) / 2), () => sidePoly(c.m(), mat, c.frame, sd, pts.map(([u, y]) => [c.x(u), y]), proud));
  };
  const black = (sd: number, pts: Pt[], far = true): void => {
    poly("window surrounds", sd, "band", pts, 0.012);
    if (far) c.d.sideShape(sd, "band", pts.map(([u, y]) => [c.x(u), y]));
  };
  const glass = (sd: number, pts: Pt[]): void => poly(sd > 0 ? "right windows" : "left windows", sd, "glass", pts, 0.022);
  const box = (u0: number, u1: number, y0: number, y1: number): Pt[] => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
  const panes = (sd: number, upper: boolean, runs: ReadonlyArray<readonly [number, number]>): void => {
    for (const [a, b] of runs) c.d.pane(sd, c.x(b), c.x(a), upper ? s.upper!.pane : s.pane);
  };
  const [y0, y1, v0, v1] = [1.38, 2.52, 3.42, 4.08];
  const front = (u: number): Pt[] => [[u, v0], [u, v1], nose(v1), nose(v0)];

  // the off side: the lower row, the staircase, the upper front windows, the upper row's raked front end
  black(-1, [[9.65, y0], [3.65, y0], [3.5, 1.53], [3.5, y1], [9.65, y1]], false);
  // cut at the belt, where the side starts to lean in
  black(-1, [[3.5, 1.53], [3.38, 1.66], [2.562, s.belt], [3.464, s.belt], [3.5, y1]]);
  black(-1, [[2.562, s.belt], [1.78, v0], [1.78, v1], [2.08, v1], [3.464, s.belt]]);
  black(-1, front(1.78));
  black(-1, [[3.87, v0], [3.25, v1], tail(v1), tail(3.8), tail(v0)]);
  black(-1, [nose(y0), [2.4, y0], [1.39, y1], nose(y1)]);
  panes(-1, false, [[0.46, 1.32], [4.0, 5.48], [5.58, 6.62], [6.72, 7.82], [7.92, 9.52]]);
  panes(-1, true, [[4.02, 5.45], [5.55, 6.6], [6.7, 7.8], [7.9, 9.2]]);
  glass(-1, [[3.88, 1.48], [3.68, 1.48], [2.8, 2.45], [3.88, 2.45]]);
  glass(-1, [[3.38, 2.57], [2.64, 2.57], [1.89, 3.39], [2.63, 3.39]]);
  glass(-1, [[2.55, 3.48], [1.72, 3.48], [1.72, 4.02], [2.06, 4.02]]);
  glass(-1, [[3.92, 3.48], [3.38, 4.02], [3.92, 4.02]]);
  glass(-1, [[9.3, 3.48], [9.3, 4.02], tail(4.02, 0.05), tail(3.8, 0.05), tail(3.48, 0.05)]);
  // the distant model's lower row reaches the staircase; the driver's window is its black field there
  c.d.lod.glass.push({ s: -1, x: [c.x(4.0), c.x(3.52)], y: [1.46, 2.45] });
  c.d.cover(-1, c.x(2.4), c.nose);
  // the door side: the black band between the doors, the upper row and its curved last pane
  black(1, box(1.75, 4.25, y0, y1), false);
  black(1, box(5.6, 9.5, y0, y1), false);
  // the strips between the end doors and the faces
  black(1, box(joinAt(fr, y0) - 0.03, 0.41, s.floor + 0.01, y1), false);
  black(1, box(10.74, s.length - joinAt(re, y0) + 0.03, s.floor + 0.03, y1), false);
  black(1, [nose(v0), nose(v1), [9.62, v1], [9.84, 3.97], [9.99, 3.8], [10.08, 3.6], [10.1, v0]]);
  panes(1, false, [[1.85, 3.4], [3.5, 4.12], [5.73, 6.8], [6.9, 8.05], [8.15, 9.35]]);
  panes(1, true, [[1.58, 2.74], [2.84, 4.15], [4.25, 5.5], [5.6, 6.75], [6.85, 8.05], [8.15, 9.44]]);
  glass(1, [[9.56, 3.48], [10.03, 3.48], [10.01, 3.61], [9.93, 3.77], [9.8, 3.92], [9.61, 4.02], [9.56, 4.02]]);
  for (const sd of [-1, 1]) glass(sd, [[1.48, 3.48], [1.48, 4.02], nose(4.02, 0.05), nose(3.48, 0.05)]);

  poly("staircase rail", -1, "pole", [[3.76, 1.56], [3.76, 1.61], [3.1, 2.43], [3.06, 2.43]], 0.026);
  // the vents, their slats in the body's red
  for (const [sd, ua, ub, ya, yb] of [[1, 9.72, 10.26, 2.8, 3.34], [-1, 9.82, 10.4, 0.56, 1.95], [-1, 7.0, 7.6, 0.5, 0.92]] as const) {
    c.d.fit("louvres", c.x((ua + ub) / 2), () => {
      const m = c.m();
      sideSlab(m, "grille", c.frame, sd, c.x(ub), c.x(ua), ya, yb, 0.008);
      const n = Math.round((yb - ya) / 0.1);
      const p = (yb - ya) / n;
      for (let i = 0; i < n; i++) sideSlab(m, "body", c.frame, sd, c.x(ub) + 0.025, c.x(ua) - 0.025, ya + (i + 0.28) * p, ya + (i + 0.8) * p, 0.02);
    });
  }
  // the roundels
  for (const [sd, u] of [[1, 7.0], [-1, 5.6]] as const) c.d.fit("roundels", c.x(u), () => {
    const m = c.m();
    const ring = (r: number): Array<[number, number]> => disc(r, 14).map(([a, b]) => [c.x(u) + a, 0.86 + b]);
    sidePoly(m, "plate", c.frame, sd, ring(0.23), 0.01);
    sidePoly(m, "body", c.frame, sd, ring(0.15), 0.018);
    sideSlab(m, "plate", c.frame, sd, c.x(u) - 0.3, c.x(u) + 0.3, 0.81, 0.91, 0.026);
  });
  // the route in the first window behind the front door
  c.d.fit("route number", c.x(2.6), () => {
    const m = c.m();
    sideSlab(m, "sign", c.frame, 1, c.x(3.36), c.x(1.89), 2.18, 2.43, 0.027);
    const text = "38 Victoria";
    const [h, w, gap] = [0.14, 0.08, 0.025];
    const tris = strokeText(text, 0, 2.235, h, w, gap, false, 0.018);
    const x0 = c.x(2.62) - strokeWidth(text, w, gap) / 2;
    m.facets("signText", tris.map(([a, y]) => sidePoint(c.frame, 1, x0 + a, y, 0.031)), [0, 0, 1]);
  });
  c.d.roofItem(c.x(6.2), c.x(5.0), -0.42, 0.42, s.height - 0.06, s.height + 0.05, "body");
  c.d.fit("roof hatches", c.x(5.6), () => block(c.m(), "body", c.x(6.2), c.x(5.0), s.height - 0.06, s.height + 0.05, -0.42, 0.42));
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    for (const sd of [-1, 1]) m.scope(sd > 0 ? "right" : "left", () => {
      const z = (k: number): number => sd * k;
      const [xb, xh] = [c.nose - 0.34, c.nose + 0.16];
      m.rod("frame", [xb, 2.66, z(c.hw - 0.05)], [xh, 2.68, z(1.27)], 0.018, 6);
      m.rod("frame", [xh, 2.7, z(1.27)], [xh, 2.4, z(1.27)], 0.018, 6);
      block(m, "frame", xh - 0.05, xh + 0.06, 2.02, 2.42, Math.min(z(1.15), z(1.335)), Math.max(z(1.15), z(1.335)));
      block(m, "glass", xh - 0.062, xh - 0.04, 2.04, 2.4, Math.min(z(1.17), z(1.315)), Math.max(z(1.17), z(1.315)));
    });
  });
  // the branch guard: a bar bowed ahead of the upper windscreen's corner on the door side
  c.d.fit("branch guard", c.nose, () => {
    const m = c.m();
    const pts: Vec3[] = [[c.nose - 0.75, 3.36, 1.2], [c.nose + 0.0, 3.36, 1.24], [c.nose + 0.02, 3.5, 1.24], [c.nose - 0.16, 4.0, 1.2], [c.nose - 0.26, 4.1, 1.18], [c.nose - 1.15, 4.1, 1.17]];
    for (let i = 1; i < pts.length; i++) m.rod("frame", pts[i - 1]!, pts[i]!, 0.016, 6);
  });
};

/**
 * AEC Routemaster: the chrome radiator surround on the bonnet with the maker's
 * triangle, the route number and "via" boxes over the
 * cab, the upper deck's split front windows with their top vents, the rear route
 * box, the open rear platform (no doors: DoorStyle.open) with its grab pole, roof
 * vents over the front, the lower saloon's front window over the bonnet (and, in the
 * kit's bonnet, the solid wings and the apron a detailed bus has).
 */
export const routemaster: Extras = (c, s) => {
  const L = s.length;
  const xf = L - 0.1;
  const b = s.bonnet!;
  const [g0, g1, gh] = b.grille!;
  const zr = 0.05; // the half cab's left edge: the radiator stands left of it
  c.d.fit("radiator", L - 0.3, () => {
    const m = c.m();
    block(m, "chrome", xf - 0.012, xf + 0.006, g0 - 0.05, g1 + 0.06, -gh - 0.06, zr - 0.02);
    // the maker's triangle on top of the radiator
    const yt = g1 + 0.06;
    m.slab("chrome", [[xf + 0.02, yt - 0.02, -0.25], [xf + 0.02, yt - 0.02, -0.05], [xf + 0.02, yt + 0.12, -0.15]], [-0.03, 0, 0]);
  });
  // the front of the body carried over the bonnet: route boxes and the upper front windows' pillar and vents
  const [u0, u1] = s.screen.upper!;
  c.d.fit("route boxes", L - 0.05, () => {
    const m = c.m();
    block(m, "sign", L - 0.02, L + 0.03, 2.2, 2.52, 0.66, 1.0);
    block(m, "signText", L + 0.025, L + 0.038, 2.27, 2.45, 0.71, 0.95);
    block(m, "frame", L - 0.02, L + 0.04, u0 - 0.02, u1 + 0.02, -0.035, 0.035);
    for (const [z0, z1] of [[-s.screen.half + 0.03, -0.06], [0.06, s.screen.half - 0.03]] as const) block(m, "frame", L - 0.02, L + 0.04, u1 - 0.24, u1 - 0.2, z0, z1);
    // two vents in the roof dome over the front
    for (const z of [-0.45, 0.45]) block(m, "frame", L - 0.55, L - 0.25, s.height - 0.06, s.height + 0.03, z - 0.18, z + 0.18);
  });
  c.d.roofItem(L - 0.55, L - 0.25, -0.63, 0.63, s.height - 0.06, s.height + 0.03, "frame");
  // the lower saloon's front window over the bonnet, left of the cab, in its frame
  const hood = Math.max(...b.top);
  c.d.fit("bulkhead window", c.nose, () => {
    endSlab(c.m(), "frame", c.frame, 1, -c.hw + 0.08, zr - 0.06, hood + 0.08, s.screen.y1 - 0.02, 0.01);
    endSlab(c.m(), "glass", c.frame, 1, -c.hw + 0.13, zr - 0.11, hood + 0.13, s.screen.y1 - 0.07, 0.02);
  });
  rearRouteBox(c, 2.24, 2.5);
  platformPole(c, s);
  gutters(c, s, s.eave - 0.08);
};

/** Ikarus 280: rain gutters, three roof hatches, the underfloor engine's grille on the left, the maker's name on the nose. */
export const ikarus280: Extras = (c, s) => {
  gutters(c, s, s.eave - 0.12);
  hatches(c, s, [3.6, 7.2, 13.0]);
  louvres(c, -1, 5.0, 6.6, 0.45, 0.72);
  noseName(c, s, s.lamps.y1 + 0.22, true);
};

/**
 * Skoda 15Tr: the trolleybus's roof gear (trolleyGear: the converter's box, the rope
 * retrievers' reels, the poles' hooks), hatches, gutters and the traction motor's grille.
 */
export const skoda15tr: Extras = (c, s) => {
  trolleyGear(c, s);
  hatches(c, s, [2.2, 12.2, 15.2]);
  gutters(c, s, s.eave - 0.1);
  louvres(c, -1, 13.0, 14.0, 0.95, 1.32);
};

/**
 * Van Hool Exqui.City: the tram's look - the roof fairings ramped down at their
 * ends, a light strip across the nose, the rear wheels behind covers, the
 * driver's door on the left, a chin spoiler in the skirt's colour (and, in its
 * spec, the nose's plan rounded wide).
 */
export const exquiCity: Extras = (c, s) => {
  for (const [u0, u1, half, top, mat] of s.roof ?? []) {
    // a ramp ahead of and behind each fairing, from the roof up to its top
    for (const [u, dir] of [[u0, 1], [u1, -1]] as const) {
      const xe = c.x(u);
      const xr = xe + dir * 0.7;
      c.d.roofItem(Math.min(xe, xr), Math.max(xe, xr), -half, half, s.height - 0.08, top, mat);
      c.d.fit("fairing ramps", xe, () => {
        const prof: Ring = dir > 0 ? [[xe - 0.02, s.height - 0.08], [xr, s.height - 0.08], [xe - 0.02, top]] : [[xr, s.height - 0.08], [xe + 0.02, s.height - 0.08], [xe + 0.02, top]];
        c.m().sweep(mat, "z", prof, -half + 0.05, prof, half - 0.05);
      });
    }
  }
  c.d.fit("light strip", c.nose, () => {
    const m = c.m();
    endSlab(m, "frame", c.frame, 1, -c.hw + 0.25, c.hw - 0.25, 1.0, 1.08, 0.01);
    endSlab(m, "lampHead", c.frame, 1, -c.hw + 0.3, c.hw - 0.3, 1.02, 1.06, 0.018);
    endSlab(m, "skirt", c.frame, 1, -c.hw + 0.05, c.hw - 0.05, s.floor + 0.02, s.floor + 0.09, 0.024);
  });
  spats(c, s, "body");
  // the driver's door on the left, ahead of the front axle
  flaps(c, -1, [[0.75, 1.55]], 0.4, s.eave - 0.3);
  c.d.fit("driver's window", c.x(1.15), () => sideSlab(c.m(), "glassDark", c.frame, -1, c.x(1.5), c.x(0.8), 1.3, s.eave - 0.4, 0.03));
  gutters(c, s, s.eave - 0.06);
};

/**
 * Blue Bird Vision, a US school bus: the eight-way warning lamps (amber inside, red
 * outside) either side of the SCHOOL BUS sign on the front and rear caps, the stop
 * arm folded on the left side, the crossing arm folded on the front bumper, the
 * cross-view mirrors on stalks, the rear emergency door, the district's name, the
 * clearance lamps, two roof hatches.
 */
export const vision: Extras = (c, s) => {
  const hw = c.hw;
  const cap0 = s.screen.y1 + 0.06;
  const capTop = s.eave + 0.02;
  const cap = (end: 1 | -1): void => {
    const m = c.m();
    const yc = (cap0 + capTop) / 2;
    endSlab(m, "black", c.frame, end, -0.5, 0.5, yc - 0.12, yc + 0.12, 0.012);
    endSlab(m, "plateYellow", c.frame, end, -0.46, 0.46, yc - 0.09, yc + 0.09, 0.018);
    endLettering(m, c.frame, end, -0.4, 0.4, yc - 0.045, 0.09, 0.024, "black");
    for (const sd of [-1, 1]) {
      endRound(m, c.frame, end, "warnAmber", sd * 0.7, yc, 0.085);
      endRound(m, c.frame, end, "warnRed", sd * (hw - 0.22), yc, 0.085);
      // the clearance lamps at the cap's top corners
      endSlab(m, end > 0 ? "marker" : "reflector", c.frame, end, sd * (hw - 0.12) - 0.04, sd * (hw - 0.12) + 0.04, capTop + 0.02, capTop + 0.07, 0.02);
    }
  };
  c.d.fit("front cap", c.nose, () => cap(1));
  c.d.fit("rear cap", c.tail, () => {
    cap(-1);
    const m = c.m();
    // the emergency door round the rear window, its handle and hinges
    const [w0, w1, wh] = s.back.window!;
    const zd = wh + 0.12;
    const [y0, y1] = [s.floor + 0.3, w1 + 0.07];
    for (const [a, b] of [[[-zd, y0], [-zd, y1]], [[zd, y0], [zd, y1]], [[-zd, y1], [zd, y1]], [[-zd, y0], [zd, y0]]] as Array<[[number, number], [number, number]]>) endBar(m, "black", c.frame, -1, a, b, 0.018, 0.012);
    endSlab(m, "chrome", c.frame, -1, zd - 0.32, zd - 0.06, w0 - 0.22, w0 - 0.18, 0.024);
    for (const y of [y0 + 0.25, (y0 + y1) / 2, y1 - 0.25]) endSlab(m, "frame", c.frame, -1, -zd - 0.03, -zd + 0.05, y - 0.05, y + 0.05, 0.02);
  });
  // the stop arm folded on the left, behind the driver's window, its two red lamps
  const xs = c.x(2.25);
  c.d.fit("stop arm", xs, () => {
    const m = c.m();
    const yc = 1.22;
    sidePoly(m, "black", c.frame, -1, ringOn(8, 0.26, xs, yc, Math.PI / 8), 0.016);
    sidePoly(m, "warnRed", c.frame, -1, ringOn(8, 0.24, xs, yc, Math.PI / 8), 0.026);
    for (let i = 0; i < 4; i++) sideSlab(m, "plate", c.frame, -1, xs - 0.15 + i * 0.08, xs - 0.1 + i * 0.08, yc - 0.06, yc + 0.06, 0.032);
    for (const dy of [-0.18, 0.18]) sidePoly(m, "warnAmber", c.frame, -1, ringOn(8, 0.035, xs, yc + dy), 0.036);
    sideSlab(m, "black", c.frame, -1, xs + 0.24, xs + 0.34, yc - 0.12, yc + 0.12, 0.02);
  });
  // the crossing arm folded along the front bumper's top, its base on the right
  const L = s.length;
  c.d.fit("crossing arm", L - 0.1, () => {
    const m = c.m();
    block(m, "body", L - 0.07, L - 0.02, 0.555, 0.6, 0.3, hw - 0.14);
    block(m, "black", L - 0.085, L - 0.005, 0.55, 0.65, hw - 0.24, hw - 0.06);
    // the cross-view mirrors on stalks from the bumper's corners
    for (const sd of [-1, 1]) {
      const z = sd * (hw - 0.1);
      m.rod("frame", [L - 0.04, 0.5, z], [L + 0.12, 1.55, z + sd * 0.02], 0.015, 6);
      block(m, "frame", L + 0.06, L + 0.2, 1.55, 1.75, z - 0.09, z + 0.09);
    }
  });
  // the hood's badge
  c.d.fit("hood badge", L - 0.1, () => block(c.m(), "chrome", L - 0.1, L - 0.08, 1.28, 1.34, -0.12, 0.12));
  for (const sd of [-1, 1]) sideName(c, sd, 3.6, 6.4, 1.71, 0.16, "black", 0.11);
  // the black stripe just under the side glass
  for (const sd of [-1, 1]) sideStrip(c, s, sd, s.bonnet!.length + 0.05, L - 0.12, 1.9, 1.96, "black");
  hatches(c, s, [4.4, 8.0]);
  // the stepwell under the service door, below the body's underside: the dark steps
  // behind the leaves, the panel behind the door down to the steps' foot
  const [d0, d1] = s.doors[0]!;
  c.d.fit("stepwell", c.x((d0 + d1) / 2), () => {
    const m = c.m();
    const y0 = s.door.bottom + 0.02;
    block(m, "black", c.x(d1) + 0.02, c.x(d0) - 0.02, y0, s.floor + 0.01, hw - 0.7, hw - 0.03);
    block(m, "body", c.x(d1 + 0.55), c.x(d1), y0, s.floor + 0.01, hw - 0.7, hw - 0.004);
    // the dark box under the floor behind them, so nothing shows through from the left
    block(m, "black", c.x(d1 + 0.55) + 0.015, c.x(d0) - 0.02, y0 + 0.04, s.floor + 0.005, -hw + 0.25, hw - 0.69);
  });
  // side marker lamps at the cap's ends
  c.d.fit("side lamps", c.nose - 0.3, () => {
    for (const sd of [-1, 1]) sideSlab(c.m(), "marker", c.frame, sd, c.nose - 0.36, c.nose - 0.26, s.eave - 0.1, s.eave - 0.04, 0.02);
  });
  c.d.fit("rear side lamps", c.tail + 0.3, () => {
    for (const sd of [-1, 1]) sideSlab(c.m(), "reflector", c.frame, sd, c.tail + 0.26, c.tail + 0.36, s.eave - 0.1, s.eave - 0.04, 0.02);
  });
};

/** GM Scenicruiser: the fluted aluminium sides, the split windscreen's pillar, the clearance lamps, the name on the tail. */
export const scenicruiser: Extras = (c, s) => {
  for (const sd of [-1, 1]) for (let y = 0.68; y < 1.5; y += 0.085) sideStrip(c, s, sd, 0.25, s.length - 0.25, y, y + 0.03, "chrome", 0.012);
  c.d.fit("windscreen pillar", c.nose, () => {
    const m = c.m();
    endSlab(m, "frame", c.frame, 1, -0.035, 0.035, s.screen.y0 + 0.005, (s.screen.sign ? s.screen.sign[0] : s.screen.y1) - 0.005, 0.03);
    for (const z of [-0.3, 0, 0.3]) endSlab(m, "marker", c.frame, 1, z - 0.04, z + 0.04, s.eave - 0.02, s.eave + 0.04, 0.02);
  });
  c.d.fit("tail lamps", c.tail, () => {
    for (const z of [-0.3, 0, 0.3]) endSlab(c.m(), "reflector", c.frame, -1, z - 0.04, z + 0.04, s.eave - 0.02, s.eave + 0.04, 0.02);
  });
  hatches(c, s, [1.8], "pod", 0.38, 0.6);
};

/**
 * Skoda 706 RTO (its ends: worldBusRto.ts): the chrome mouldings over the solebar and under
 * the windows, the vents in every other window, the pale lips of the wheel arches, the oval
 * indicators on the sides, the white roof rack between two long roof hatches, the mirrors.
 */
export const rto: Extras = (c, s) => {
  for (const sd of [-1, 1]) {
    sideStrip(c, s, sd, 0.78, s.length - 0.94, 1.73, 1.76, "chrome", 0.014);
    sideStrip(c, s, sd, 0.95, s.length - 1.0, 0.925, 0.955, "chrome", 0.02);
    sideStrip(c, s, sd, 0.85, s.length - 1.0, 2.565, 2.585, "body", 0.012);
    for (const [u0, u1] of [[0.9, 1.6], [3.86, 4.94], [6.34, 7.42], [8.82, 9.67]] as const) {
      const [x0, x1] = [c.x(u1), c.x(u0)];
      c.d.fit("window vents", (x0 + x1) / 2, () => {
        const xm = (x0 + x1) / 2;
        for (const [a, b, ya, yb] of [[x0, x1, 2.29, 2.315], [xm - 0.012, xm + 0.012, 2.315, 2.495]] as const) {
          const q = ([[a, ya], [b, ya], [b, yb], [a, yb]] as const).map(([x, y]) => sidePoint(c.frame, sd, x, y, 0.03));
          c.m().facets("frameSilver", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 0, sd]);
        }
      });
    }
    c.d.fit("side indicators", c.x(1.72), () => {
      const ring = Array.from({ length: 10 }, (_, i): [number, number] => [c.x(1.72) + 0.05 * Math.cos((i * Math.PI) / 5), 1.5 + 0.09 * Math.sin((i * Math.PI) / 5)]);
      sidePoly(c.m(), "lampAmber", c.frame, sd, ring, 0.028);
    });
    for (const a of s.axles) c.d.fit("arch lips", c.x(a.at), () => {
      // from foot to foot round the opening the kit cuts (worldBusKit.ts `arch`)
      const [x, half, side, top] = [c.x(a.at), s.wheelRadius + 0.12, s.wheelRadius * 1.25, s.wheelRadius * 2.17];
      const line = (w: number): Array<[number, number]> => [[x - half - w, 0.42], ...Array.from({ length: 11 }, (_, i): [number, number] => {
        const t = Math.PI * (1 - i / 10);
        return [x + (half + w) * Math.cos(t), side + (top - side + w) * Math.sin(t)];
      }), [x + half + w, 0.42]];
      const [inner, outer] = [line(0.01), line(0.095)];
      const m = c.m();
      const at = ([px, py]: [number, number], p: number): Vec3 => [px, py, sd * (c.hw + p)];
      for (let i = 0; i + 1 < inner.length; i++) {
        const [i0, i1, o0, o1] = [inner[i]!, inner[i + 1]!, outer[i]!, outer[i + 1]!];
        const up: Vec3 = [(o0[0] + o1[0]) / 2 - x, (o0[1] + o1[1]) / 2 - side + 0.05, 0];
        m.facets("cream", [at(i0, 0.029), at(i1, 0.029), at(o1, 0.029), at(i0, 0.029), at(o1, 0.029), at(o0, 0.029)], [0, 0, sd]);
        m.facets("cream", [at(o0, 0.029), at(o1, 0.029), at(o1, -0.02), at(o0, 0.029), at(o1, -0.02), at(o0, -0.02)], up);
        m.facets("cream", [at(i0, 0.029), at(i1, 0.029), at(i1, -0.02), at(i0, 0.029), at(i1, -0.02), at(i0, -0.02)], [-up[0], -up[1], 0]);
      }
      for (const k of [0, inner.length - 1]) m.facets("cream", [at(inner[k]!, 0.029), at(outer[k]!, 0.029), at(outer[k]!, -0.02), at(inner[k]!, 0.029), at(outer[k]!, -0.02), at(inner[k]!, -0.02)], [0, -1, 0]);
    });
  }
  // the engine and the drive over the axles: no daylight through the wheel arches
  for (const a of s.axles) c.d.fit("arch lips", c.x(a.at), () => block(c.m(), "under", c.x(a.at) - 0.66, c.x(a.at) + 0.66, 0.72, s.wheelRadius * 2.17 + 0.03, -0.33, 0.33));
  for (const [u0, u1] of [[2.25, 3.45], [7.4, 8.55]] as const) roofBox(c, "roof hatches", c.x(u1), c.x(u0), -0.42, 0.42, s.height + 0.06, "cream", s.height - 0.08);
  const [x0, x1] = [c.x(7.2), c.x(3.95)];
  const [ya, yb] = [s.height + 0.08, s.height + 0.19];
  const zr = 0.7;
  c.d.roofItem(x0, x1, -zr, zr, s.height - 0.1, yb, "cream");
  c.d.fit("roof rack", (x0 + x1) / 2, () => {
    const m = c.m();
    for (const z of [-zr, zr]) {
      m.rod("cream", [x0 - 0.12, ya, z], [x1 + 0.12, ya, z], 0.014, 4);
      m.rod("cream", [x0, yb, z], [x1, yb, z], 0.016, 4);
      for (let i = 0; i <= 4; i++) {
        const x = x0 + ((x1 - x0) * i) / 4;
        const lean = i === 0 ? -0.2 : i === 4 ? 0.2 : 0;
        m.rod("cream", [x + lean, s.height - 0.1, z], [x, yb, z], 0.014, 4);
      }
    }
    for (const x of [x0, x1]) m.rod("cream", [x, yb, -zr], [x, yb, zr], 0.016, 4);
  });
  stalkMirrors(c, { back: 0.5, y: 1.66, head: 2.08, w: 0.15, h: 0.3, mat: "frame" });
};

/**
 * Curitiba's bi-articulated bus: the boarding flaps folded under each door's sill
 * (they bridge the gap to the tube stations' floor), the three sections' roof air
 * conditioning, hatches and gutters.
 */
export const biarticulado: Extras = (c, s) => {
  const sill = s.door.bottom;
  for (const [d0, d1] of s.doors) {
    const [x0, x1] = [c.x(d1), c.x(d0)];
    c.d.fit("boarding flaps", (x0 + x1) / 2, () => {
      const m = c.m();
      block(m, "frame", x0 + 0.08, x1 - 0.08, sill - 0.09, sill - 0.025, c.hw - 0.02, c.hw + 0.04);
      block(m, "chrome", x0 + 0.1, x1 - 0.1, sill - 0.035, sill - 0.02, c.hw - 0.01, c.hw + 0.045);
    });
  }
  for (const [u0, u1] of [[3.2, 6.2], [12.6, 15.6], [19.6, 22.6]] as const) roofBox(c, "roof", c.x(u1), c.x(u0), -0.85, 0.85, s.height + 0.24, "white", s.height - 0.08);
  hatches(c, s, [7.6, 16.4, 23.6], "white");
  gutters(c, s, s.eave - 0.24);
  c.d.fit("nose name", c.nose, () => endLettering(c.m(), c.frame, 1, -0.32, 0.32, s.lamps.y1 + 0.24, 0.05, 0.02));
};

// ---------------------------------------------------------------------------
// the second batch

/** Ikarus 260: the 280's solo sister - gutters, hatches, the rear engine's grille on the left, the dark lamp panel and the name. */
export const ikarus260: Extras = (c, s) => {
  gutters(c, s, s.eave - 0.12);
  hatches(c, s, [3.0, 7.0]);
  louvres(c, -1, 9.4, 10.5, 0.48, 0.78);
  noseName(c, s, s.lamps.y1 + 0.22, true);
  serviceFlaps(c, s);
};

/** A rectangle's outline about its own centre, `w` by `h`. */
const rectOf = (w: number, h: number): Ring => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
/** A seam 12 mm wide on a face, from [lat, y] to [lat, y] (upright or level), in `k` pieces that follow its curve. */
function seamLine(n: CabNose, a: [number, number], b: [number, number], k: number, mat = "seam", proud = 0.006): void {
  const [dl, dy] = a[1] === b[1] ? [0, 0.006] : [0.006, 0];
  const pts: Ring = [];
  for (let i = 0; i < k; i++) {
    const at = (t: number, e: number): [number, number] => [a[0] + (b[0] - a[0]) * t + e * dl, a[1] + (b[1] - a[1]) * t + e * dy];
    const [p, q, u, v] = [at(i / k, -1), at(i / k, 1), at((i + 1) / k, 1), at((i + 1) / k, -1)];
    pts.push(p, q, u, p, u, v);
  }
  n.decal(mat, pts, proud);
}

/** A bar on a face from [lat, y] to [lat, y], `w` wide: a wiper's arm or blade. */
function wiperBar(n: CabNose, a: [number, number], b: [number, number], w: number, proud: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [x, y] = [((b[1] - a[1]) / l) * (w / 2), ((a[0] - b[0]) / l) * (w / 2)];
  const [hx, hy] = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2];
  n.plate("black", (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, [[-hx - x, -hy - y], [-hx + x, -hy + y], [hx + x, hy + y], [hx - x, hy - y]], proud, 0.012);
}

/** A corner of the section in the roof's cove, where the ends' join bends too. */
const NATIONAL_COVE = 2.62 + 0.4 * Math.sin(Math.PI / 5);

/**
 * The small pane in the dome over the front's corner on side `s` (+1 the viewer's right), on the
 * skin's own columns and rows (cabNose.ts u), so that it follows every facet of the double curve.
 */
function domePane(m: MeshBuilder, n: CabNose, s: number): void {
  // heights, and how far the row's ends are drawn in to round the corners
  const rows = [[2.675, 0.05], [2.7, 0], [2.62 + 0.4 * Math.sin(Math.PI / 10), 0], [NATIONAL_COVE, 0], [2.915, 0], [2.62 + 0.4 * Math.sin((3 * Math.PI) / 10), 0.05]] as const;
  const grid = rows.map(([y, k]) => [n.uAt(0.68 + k, y), 1, 1.25, 1.5 - k * 2].map((u, i): Vec3 => {
    const [p, q] = [n.at(s * u, y).p, n.normal(s * u, y)];
    // the outer edge down on the skin, so that no underside shows past the corner
    const h = i === 3 ? 0.001 : 0.008;
    return [p[0] + q[0] * h, p[1] + q[1] * h, p[2] + q[2] * h];
  }));
  for (let c = 0; c < 3; c++) {
    const pts: Vec3[] = [];
    for (let i = 1; i < grid.length; i++) {
      const [a, b, d, e] = [grid[i - 1]![c]!, grid[i - 1]![c + 1]!, grid[i]![c + 1]!, grid[i]![c]!];
      pts.push(a, b, d, a, d, e);
    }
    m.facets("black", pts, n.normal(s * [0.9, 1.125, 1.38][c]!, 2.82));
  }
}

const NATIONAL_BANDS: BusFace["bands"] = [[0.35, 0.58, "bumper"], [0.58, 1.3, "body"], [1.3, 1.42, "white"], [1.42, 3.06, "body"]];
/** The bumper: the skin below 0.55 m 5 cm out of the panels, sloping back to them at 0.605 m, pale round the corners. */
const nationalBumper = (_lat: number, y: number, d: number): number => d - 0.05 * Math.max(0, Math.min(1, (0.605 - y) / 0.055));

/**
 * The Leyland National's front: one deep windscreen wrapping towards the sides with a slim
 * centre bar, three dark panes in the dome over it, the lamps and indicators in low
 * bezels at the corners, the round badge, the pale bumper with its overriders and fog lamps.
 */
export const leylandNationalFront: BusFace = {
  bands: NATIONAL_BANDS, roof: "body",
  face: {
    dJoin: 0.95, joinBack: [[0.35, 0.36], [2.62, 0.455], [NATIONAL_COVE, 0.6], [3.05, 0.95]], dSide: 0.3,
    profile: [[0.35, 0.04], [0.605, 0.03], [1.2, 0.03], [1.435, 0.08], [2.555, 0.23], [2.62, 0.23], [2.944, 0.3], [3.02, 0.4], [3.05, 0.8]],
    corner: [[0.35, 0.26], [2.6, 0.3], [3.05, 0.3]], cornerDepth: [[0.35, 0.22], [1.45, 0.22], [2.55, 0.14], [2.9, 0.16], [3.05, 0.1]],
    bulge: 0.07, cols: [3, 4, 1, 1], tolerance: 0.025, roofFrom: 3.06, reshape: nationalBumper,
    rows: [0.55, 0.605, 1.2, 1.435, 2.555],
    masks: [{ lat: [-1.17, 1.17], y: [1.445, 2.545], r: 0.22, mat: "black" }],
    panes: [{ lat: [-1.145, 1.145], y: [1.47, 2.52], r: 0.2 }],
    pods: [{ lat: 0, y: 2.813, w: 1.2, h: 0.275, r: 0.06, proud: 0.012, depth: 0.08, mat: "black" }, ...[-1, 1].map((s) => ({ lat: s * 0.83, y: 1.03, w: 0.6, h: 0.27, r: 0.05, proud: 0.03, depth: 0.13, mat: "frameSilver", lamps: [[-s * 0.17, 0.105, "lampHead"]] as const }))],
    fittings: (m, n) => {
      m.scope("seams", () => {
        for (const y of [0.866, 1.206]) seamLine(n, [-1.05, y], [1.05, y], 8);
        for (const l of [-0.5, 0.5]) seamLine(n, [l, 0.61], [l, 1.295], 1);
      });
      m.scope("destination", () => {
        const t = strokeText("53 STATION", -strokeWidth("53 STATION", 0.078, 0.025) / 2, -0.067, 0.135, 0.078, 0.025, false, 0.018);
        const f = n.frameAt(0, 2.813);
        m.facets("blind", t.map(([a, b]): Vec3 => [0, 1, 2].map((i) => f.p[i]! + f.n[i]! * 0.017 + f.t[i]! * a + f.b[i]! * b) as Vec3), f.n);
      });
      for (const s of [-1, 1]) m.scope("dome pane", () => domePane(m, n, s));
      m.scope("centre bar", () => n.plate("frameSilver", 0, 1.995, rectOf(0.04, 1.05), 0.014, 0.03));
      for (const s of [-1, 1]) m.scope("wiper", () => {
        wiperBar(n, [s * 0.62, 1.44], [s * 0.1, 1.88], 0.025, 0.03);
        wiperBar(n, [s * 0.1, 1.62], [s * 0.1, 2.14], 0.02, 0.042);
      });
      for (const s of [-1, 1]) m.scope(s > 0 ? "left" : "right", () => {
        const at = { lat: s * 0.83, y: 1.03 };
        m.scope("indicator", () => n.plate("lampAmber", s * 0.96, 0.975, rectOf(0.28, 0.115), 0.04, 0.02, at));
        m.scope("side light", () => n.plate("lens", s * 0.96, 1.095, rectOf(0.28, 0.105), 0.04, 0.02, at));
        m.scope("fog lamp", () => {
          n.plate("black", s * 0.8, 0.475, ringOn(10, 0.078, 0, 0), 0.03, 0.05);
          n.plate("lampHead", s * 0.8, 0.475, ringOn(10, 0.06, 0, 0), 0.038, 0.02);
        });
        m.scope("overrider", () => n.plate("black", s * 0.43, 0.475, rectOf(0.1, 0.27), 0.045, 0.09));
      });
      m.scope("badge", () => {
        n.plate("chrome", 0, 1.03, ringOn(14, 0.1, 0, 0), 0.02, 0.04);
        n.plate("black", 0, 1.03, ringOn(12, 0.078, 0, 0), 0.03, 0.02);
        n.plate("chrome", 0, 1.03, ringOn(8, 0.045, 0, 0), 0.036, 0.02);
      });
      m.scope("name", () => { n.plate("chrome", -0.44, 0.74, rectOf(0.27, 0.075), 0.014, 0.03); n.plate("black", -0.44, 0.74, rectOf(0.25, 0.012), 0.02, 0.01); });
      m.scope("plate", () => n.plate("plate", 0, 0.475, rectOf(0.52, 0.12), 0.02, 0.04));
    },
  },
};

/**
 * Its tail: nearly flat with soft upright corners, one wide rounded window in its own panel, the
 * engine door with the square mesh on the driver's side, stacked amber, white and red lamps, the
 * pale bumper with a grille, the plate over the window.
 */
export const leylandNationalRear: BusFace = {
  bands: NATIONAL_BANDS, roof: "body",
  face: {
    dJoin: 0.95, joinBack: [[0.35, 0.36], [2.62, 0.43], [NATIONAL_COVE, 0.58], [3.05, 0.95]], dSide: 0.3,
    profile: [[0.35, 0.04], [0.605, 0.03], [1.5, 0.03], [2.62, 0.13], [2.944, 0.2], [3.0, 0.3], [3.05, 0.6]],
    corner: [[0.35, 0.22], [2.6, 0.24], [3.05, 0.3]], cornerDepth: [[0.35, 0.22], [2.6, 0.24], [3.05, 0.2]],
    bulge: 0.03, cols: [3, 3, 1, 1], tolerance: 0.03, roofFrom: 3.06, reshape: nationalBumper,
    rows: [0.55, 0.605, 1.5, 2.55],
    masks: [{ lat: [-0.845, 0.845], y: [1.605, 2.515], r: 0.13, mat: "black" }, { lat: [-0.74, -0.2], y: [0.42, 0.55], r: 0.02, mat: "grille" }],
    panes: [{ lat: [-0.815, 0.815], y: [1.635, 2.485], r: 0.11 }],
    fittings: (m, n) => {
      m.scope("seams", () => {
        seamLine(n, [-0.98, 1.55], [0.98, 1.55], 6);
        seamLine(n, [-0.88, 1.27], [0.88, 1.27], 6);
        seamLine(n, [-0.72, 2.67], [0.72, 2.67], 6);
        for (const s of [-1, 1]) { seamLine(n, [s * 0.98, 1.55], [s * 0.98, 2.61], 1); seamLine(n, [s * 0.88, 0.61], [s * 0.88, 1.27], 1); seamLine(n, [s * 0.72, 2.67], [s * 0.72, 2.89], 1); }
      });
      for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
        const at = { lat: s * 1.03, y: 1.07 };
        n.plate("black", s * 1.03, 1.07, rectOf(0.25, 0.4), 0.02, 0.12, at);
        for (const [y, mat] of [[1.198, "lampAmber"], [1.07, "lens"], [0.942, "lampRed"]] as const) n.plate(mat, s * 1.03, y, rectOf(0.225, 0.12), 0.032, 0.03, at);
      });
      m.scope("mesh", () => {
        n.plate("grille", -0.57, 0.91, rectOf(0.52, 0.5), 0.014, 0.04);
        for (let i = 1; i < 6; i++) {
          seamLine(n, [-0.83 + (i * 0.52) / 6, 0.67], [-0.83 + (i * 0.52) / 6, 1.15], 1, "mesh", 0.024);
          seamLine(n, [-0.82, 0.66 + (i * 0.5) / 6], [-0.32, 0.66 + (i * 0.5) / 6], 1, "mesh", 0.026);
        }
      });
      m.scope("name", () => { n.plate("chrome", 0.7, 1.17, rectOf(0.27, 0.075), 0.014, 0.03); n.plate("black", 0.7, 1.17, rectOf(0.25, 0.012), 0.02, 0.01); });
      m.scope("latch", () => n.plate("black", 0.1, 0.7, rectOf(0.14, 0.03), 0.025, 0.04));
      m.scope("plate", () => { n.plate("black", 0, 2.785, rectOf(0.34, 0.2), 0.016, 0.04); n.plate("plateYellow", 0, 2.785, rectOf(0.32, 0.18), 0.024, 0.02); });
    },
  },
};

/**
 * Leyland National: its trademark roof pod (the heating unit) as wide as the roof at the tail,
 * tapering down forwards with louvres across the slope and ending in a sloping face over the
 * tail; the riveted panels between the window bays, the hoppers, the rail under the cove,
 * the skirt's creases, the emergency door at the rear of the driver's side.
 */
export const leylandNational: Extras = (c, s) => {
  // the pod's skin by rows, front first: metres from the nose, then half width and height of its foot (inside the
  // cove) and of its top's edge, and the height of its barely crowned middle; the last row lies on the tail
  const rows = [[8.95, 1.0, 2.8, 0.8, 2.97, 3.0], [10.2, 1.16, 2.8, 0.97, 3.22, 3.25], [10.95, 1.16, 2.8, 0.97, 3.22, 3.25], [11.063, 1.07, 2.84, 0.99, 2.92, 2.965]] as const;
  c.d.roofItem(c.x(11.05), c.x(9.9), -1, 1, s.height - 0.1, 3.23, "body");
  for (const end of [-1, 1]) c.d.endPaint(end, 0.35, 0.58, "bumper");
  c.d.fit("roof pod", c.x(10), () => {
    const m = c.m();
    gridSlab(m, "body", rows.map(([u, zf, yf, zt, yt, yc]) => [[-zf, yf], [-zt, yt], [0, yc], [zt, yt], [zf, yf]].map(([z, y]): Vec3 => [c.x(u), y!, z!])), [0, -0.1, 0]);
    // the lip where it sits on the tail and the cove, a dark line round it
    for (const sd of [-1, 1]) {
      const lip = ([[11.09, 0, 2.962], [11.08, 0.5, 2.952], [11.075, 0.99, 2.918], [10.95, 1.104, 2.922], [10.2, 1.104, 2.922]] as const).map(([u, z, y]): Vec3 => [c.x(u), y, sd * z]);
      for (let i = 1; i < lip.length; i++) m.rod("seam", lip[i - 1]!, lip[i]!, 0.017, 5);
    }
    // the louvres, both halves of the slope, which falls a little from the centre line to the sides
    const on = (u: number, sd: number, z: number): Vec3 => [c.x(u), 3.0 + (u - 8.95) * 0.2 - z * 0.032 + 0.014, sd * z];
    for (let i = 0; i < 8; i++) for (const sd of [-1, 1]) {
      const u = 9.36 + i * 0.1;
      m.slab("grille", [on(u, sd, 0.02), on(u + 0.04, sd, 0.02), on(u + 0.04, sd, 0.8), on(u, sd, 0.8)], [0, -0.04, 0]);
    }
  });
  const bay = s.pitch;
  const first = s.windows[1]![0];
  for (const sd of [-1, 1]) {
    // the rail under the cove, the panels' joint under the windows, the skirt's creases
    c.d.fit("rail", c.x(5.6), () => sideSlab(c.m(), "seam", c.frame, sd, c.x(10.86), c.x(0.46), 2.575, 2.607, 0.022));
    sideStrip(c, s, sd, 0.42, 10.92, 1.545, 1.557, "seam", 0.01);
    for (const y of [0.88, 0.6]) sideStrip(c, s, sd, 0.42, 10.92, y, y + 0.014, "seam", 0.01);
    for (let i = 0; i <= 6; i++) {
      const x = c.x(first + i * bay);
      c.d.fit("panel joints", x, () => {
        sideSlab(c.m(), "seam", c.frame, sd, x - 0.006, x + 0.006, 1.14, 2.57, 0.008);
      });
    }
    // hoppers in every other window
    for (const i of [1, 3, 5]) {
      const [x0, x1] = [c.x(first + (i + 1) * bay) + 0.09, c.x(first + i * bay) - 0.09];
      c.d.fit("hoppers", (x0 + x1) / 2, () => {
        sideSlab(c.m(), "frameSilver", c.frame, sd, x0, x1, 2.2, 2.23, 0.029);
        sideSlab(c.m(), "frameSilver", c.frame, sd, (x0 + x1) / 2 - 0.012, (x0 + x1) / 2 + 0.012, 2.225, 2.47, 0.027);
      });
    }
    c.d.fit("repeaters", c.x(1.86), () => sideSlab(c.m(), "marker", c.frame, sd, c.x(1.92), c.x(1.8), 1.45, 1.52, 0.028));
  }
  // the driver's sliding window
  c.d.fit("driver's window", c.x(1), () => { for (const u of [0.86, 1.2]) sideSlab(c.m(), "frameSilver", c.frame, -1, c.x(u) - 0.012, c.x(u) + 0.012, 1.65, 2.47, 0.028); });
  // the emergency door's edges and handle, the fuel filler
  c.d.fit("emergency door", c.x(10.5), () => {
    const m = c.m();
    for (const [y0, y1] of [[0.9, 1.295], [1.43, 1.54]] as const) sideSlab(m, "seam", c.frame, -1, c.x(10.84), c.x(10.82), y0, y1, 0.008);
    sideSlab(m, "black", c.frame, -1, c.x(10.45), c.x(10.33), 1.18, 1.22, 0.028);
  });
  c.d.fit("fuel filler", c.x(5.2), () => sideSlab(c.m(), "chrome", c.frame, -1, c.x(5.26), c.x(5.14), 0.66, 0.84, 0.016));
  stalkMirrors(c, { back: 0.52, y: 2.42, head: 2.12, fwd: 0.42, w: 0.15, h: 0.32, mat: "frame" });
};

/** Mercedes-Benz O 305, the German standard bus: the dark lamp band, the star on the nose (its finish) and the tail, hatches in the red roof, gutters, the engine's louvres. */
export const o305: Extras = (c, s) => {
  noseName(c, s, s.lamps.y1 + 0.3, true);
  c.d.fit("rear star", c.tail, () => endBadge(c.m(), c.frame, -1, 0, s.back.grille![1] + 0.14, 0.07, 0.026, true));
  hatches(c, s, [2.6, 6.0, 9.0], "red");
  gutters(c, s, s.eave - 0.1);
  louvres(c, -1, 9.0, 10.4, 0.5, 0.8);
  serviceFlaps(c, s);
};

/** Skoda 14Tr: the trolleybus's roof gear (trolleyGear), hatches, gutters, the traction motor's grille. */
export const skoda14tr: Extras = (c, s) => {
  trolleyGear(c, s);
  hatches(c, s, [2.2, 10.3]);
  gutters(c, s, s.eave - 0.1);
  louvres(c, -1, 8.7, 9.7, 0.95, 1.32);
  serviceFlaps(c, s);
};

/** Alexander Dennis Enviro400: the staircase window behind the driver, the engine bay's louvres at the rear corners, the rear route box, hatches and gutters. */
export const enviro400: Extras = (c, s) => {
  staircase(c, s, -1, 1.3, 2.5, 0.85);
  for (const sd of [-1, 1]) louvres(c, sd, 9.4, 10.5, 0.5, 0.95);
  rearRouteBox(c, 2.22, 2.48);
  hatches(c, s, [3.0, 7.6]);
  gutters(c, s, s.eave - 0.08);
};

/** Karosa SM 11: the dark lamp band and the name on the nose, three hatches, gutters, the engine's grille behind the rear axle on the left. */
export const sm11: Extras = (c, s) => {
  noseName(c, s, s.lamps.y1 + 0.22, true);
  hatches(c, s, [2.5, 6.0, 9.5]);
  gutters(c, s, s.eave - 0.1);
  louvres(c, -1, 8.9, 10.4, 0.5, 0.8);
  serviceFlaps(c, s);
};

/**
 * LiAZ-677: the glazed roof edge over the windows (skylights both sides), a chrome bar
 * across the nose under the lamps, hatches, the engine's louvres at the rear left.
 */
export const liaz677: Extras = (c, s) => {
  for (const [u0, u1] of s.windows) {
    const n = Math.max(1, Math.round((u1 - u0) / s.pitch));
    const w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [c.x(u0 + (i + 1) * w) + 0.08, c.x(u0 + i * w) - 0.08];
      c.d.fit("skylights", (x0 + x1) / 2, () => {
        for (const sd of [-1, 1]) {
          sideSlab(c.m(), "frame", c.frame, sd, x0 - 0.03, x1 + 0.03, s.eave + 0.004, s.eave + 0.075, 0.008);
          sideSlab(c.m(), "glassLight", c.frame, sd, x0, x1, s.eave + 0.014, s.eave + 0.065, 0.016);
        }
      });
    }
  }
  c.d.fit("nose bar", c.nose, () => endSlab(c.m(), "chrome", c.frame, 1, -c.hw + 0.62, c.hw - 0.62, s.lamps.y0 - 0.02, s.lamps.y0 + 0.015, 0.02));
  hatches(c, s, [3.0, 7.0], "white");
  louvres(c, -1, 8.6, 9.9, 0.48, 0.78);
  serviceFlaps(c, s);
};

/**
 * Bristol Lodekka: the radiator in its chrome surround with the badge on it, the open
 * rear platform (DoorStyle.open) and its pole, the rear route box, the split upper
 * front windows, hatches and gutters.
 */
export const lodekka: Extras = (c, s) => {
  const [g0, g1, gh] = s.grille!;
  c.d.fit("radiator", c.nose, () => endSlab(c.m(), "chrome", c.frame, 1, -gh - 0.06, gh + 0.06, g0 - 0.06, g1 + 0.05, 0.012));
  platformPole(c, s);
  rearRouteBox(c, 2.22, 2.48);
  hatches(c, s, [2.5, 5.6]);
  gutters(c, s, s.eave - 0.08);
};

/** Bussing D2U: the staircase window behind the driver, the engine's louvres at the rear left, the rear route box, hatches and gutters. */
export const d2u: Extras = (c, s) => {
  staircase(c, s, -1, 1.4, 2.6, 0.9);
  louvres(c, -1, 8.4, 9.4, 0.5, 0.95);
  rearRouteBox(c, 2.22, 2.48);
  hatches(c, s, [3.0, 6.8]);
  gutters(c, s, s.eave - 0.08);
};

/**
 * Tatra 500 HB: chrome strips along the skirt's top and under the windows, the rear
 * engine's air intakes on both sides, the long-distance bus's roof rack and ladder, a hatch,
 * the chrome bars across the nose, the service flaps.
 */
export const tatra500: Extras = (c, s) => {
  for (const sd of [-1, 1]) {
    sideStrip(c, s, sd, 0.5, s.length - 0.6, 1.29, 1.32, "chrome", 0.014);
    louvres(c, sd, 8.7, 9.6, 0.55, 1.05);
  }
  roofRack(c, s, 2.0, 8.8, true);
  hatches(c, s, [1.3]);
  // the chrome bars swept across the nose between the lamps, and the badge over them
  c.d.fit("nose chrome", c.nose, () => {
    const m = c.m();
    for (let i = 0; i < 3; i++) endSlab(m, "chrome", c.frame, 1, -0.62 + i * 0.06, 0.62 - i * 0.06, 0.56 + i * 0.09, 0.585 + i * 0.09, 0.024);
  });
  serviceFlaps(c, s);
};

/** A rounded roof fairing's cross-section (z, y): `half` wide each way from `y0` up to `top`, its upper edges rounded by `r`. */
function fairingSection(half: number, y0: number, top: number, r: number): Ring {
  const out: Ring = [[-half, y0], [half, y0]];
  for (let i = 0; i <= 3; i++) {
    const a = (i / 3) * (Math.PI / 2);
    out.push([half - r + r * Math.cos(a), top - r + r * Math.sin(a)]);
  }
  for (let i = 0; i <= 3; i++) {
    const a = Math.PI / 2 + (i / 3) * (Math.PI / 2);
    out.push([-half + r + r * Math.cos(a), top - r + r * Math.sin(a)]);
  }
  return out;
}

/**
 * A roof fairing over u0..u1 (metres from the nose): a rounded section `half` wide each
 * way up to `top`, sunk into the roof, sloping down over `ramp` at both ends to a low
 * lip. Noted for the distant model as a box.
 */
function roofFairing(c: CityCtx, s: WorldBusSpec, group: string, u0: number, u1: number, half: number, top: number, ramp: number, mat: string): void {
  const [xa, xb] = [c.x(u1), c.x(u0)];
  const y0 = s.height - 0.08;
  c.d.roofItem(xa, xb, -half, half, y0, top, mat);
  c.d.fit(group, (xa + xb) / 2, () => {
    const m = c.m();
    const full = fairingSection(half, y0, top, 0.14);
    const lip = fairingSection(half - 0.12, y0, s.height + 0.05, 0.04);
    m.sweep(mat, "x", full, xa + ramp, full, xb - ramp, false);
    m.sweep(mat, "x", lip, xa, full, xa + ramp);
    m.sweep(mat, "x", full, xb - ramp, lip, xb);
  });
}

/**
 * Irisbus Citelis: the air conditioner's fairing over the driver and the front doors, on
 * CNG the long fairing over the gas tanks behind it (to the joint on the 18M), the
 * 18M's rear section's conditioner, the CNG label on the tail, gutters.
 */
export const citelis = (c: CityCtx, s: WorldBusSpec, o: { long: boolean; cng: boolean }): void => {
  roofFairing(c, s, "air conditioning", 0.9, 2.6, 0.82, s.height + 0.2, 0.35, "pod");
  if (o.cng) roofFairing(c, s, "gas tanks", 3.1, o.long ? 9.0 : 9.7, 1.1, s.height + 0.32, 0.5, "pod");
  if (o.long) roofFairing(c, s, "air conditioning", 10.6, 12.4, 0.82, s.height + 0.2, 0.35, "pod");
  gutters(c, s, s.eave - 0.14);
  // (photographs) the head lamps' housings are silver, not dark: laid over the cluster's
  // dark back, under its lenses and indicator
  const l = s.lamps;
  const w = l.w ?? 0.36;
  c.d.fit("lamp housings", c.nose, () => {
    for (const sd of [-1, 1]) {
      const zo = sd * (c.hw - 0.07);
      const zi = zo - sd * w;
      endSlab(c.m(), "housing", c.frame, 1, Math.min(zi, zo) - 0.015, Math.max(zi, zo) + 0.015, l.y0 - 0.015, l.y1 + 0.015, 0.012);
    }
  });
  if (o.cng) {
    // the CNG label: a green diamond with its white lettering, right of the plate
    c.d.fit("cng label", c.tail, () => {
      const m = c.m();
      const [zc, yc] = [0.6, 0.86];
      endShape(m, "cngGreen", c.frame, -1, [[zc, yc - 0.1], [zc + 0.13, yc], [zc, yc + 0.1], [zc - 0.13, yc]], 0.016);
      endLettering(m, c.frame, -1, zc - 0.07, zc + 0.07, yc - 0.018, 0.036, 0.022, "white");
    });
  }
};

/**
 * SOR CN 12 / BN 12: the air conditioner over the front door; on CNG (the CNG 12, the BNC 12
 * "Metan") the gas tanks under one big rounded fairing 0.6 m over the low saloon's roof, from
 * behind the conditioner to over the raised rear's step (photographs); gutters.
 */
export const sorCn12 = (c: CityCtx, s: WorldBusSpec, o: { cng: boolean; crown: number }): void => {
  roofFairing(c, s, "air conditioning", 1.1, 2.1, 0.8, s.height + 0.2, 0.3, "pod");
  if (o.cng) roofFairing(c, s, "gas tanks", 2.3, o.crown - 0.25, 1.15, s.height + 0.6, 0.6, "pod");
  gutters(c, s, s.eave - 0.14);
};

/**
 * Irisbus Crossway LE: the air conditioner's fairing over the front saloon (photographs);
 * gutters.
 */
export const crosswayLe = (c: CityCtx, s: WorldBusSpec): void => {
  roofFairing(c, s, "air conditioning", 2.9, 5.0, 0.85, s.height + 0.22, 0.35, "pod");
  gutters(c, s, s.eave - 0.14);
};

/**
 * SOR NS 12 / NS 18: the air conditioner's fairing over the driver and the front doors, on
 * CNG (the NSG) the gas tanks under a fairing behind it over the front saloon, the NS 18's
 * rear section's conditioner, gutters; its own face and tail (sorNsNose, sorNsTail).
 */
export const sorNs = (c: CityCtx, s: WorldBusSpec, o: { long: boolean; cng: boolean }): void => {
  roofFairing(c, s, "air conditioning", 0.9, 2.7, 0.85, s.height + 0.22, 0.35, "pod");
  if (o.cng) roofFairing(c, s, "gas tanks", 3.0, o.long ? 9.3 : 7.6, 1.1, s.height + 0.32, 0.5, "pod");
  if (o.long) roofFairing(c, s, "air conditioning", 11.2, 13.0, 0.82, s.height + 0.2, 0.35, "pod");
  gutters(c, s, s.eave - 0.14);
  c.d.fit("face", c.nose, () => sorNsNose(c, s));
  c.d.fit("tail", c.tail, () => sorNsTail(c, s));
  if (o.cng) {
    c.d.fit("cng label", c.tail, () => {
      const m = c.m();
      const [zc, yc] = [0.6, 1.2];
      endShape(m, "cngGreen", c.frame, -1, [[zc, yc - 0.1], [zc + 0.13, yc], [zc, yc + 0.1], [zc - 0.13, yc]], 0.022);
      endLettering(m, c.frame, -1, zc - 0.07, zc + 0.07, yc - 0.018, 0.036, 0.028, "white");
    });
  }
};

/** A convex polygon cut by the half-plane k * (axis value) <= c (axis 0: z, 1: y). */
function clipHalf(poly: Array<[number, number]>, axis: 0 | 1, k: number, c: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const da = k * a[axis] - c;
    const db = k * b[axis] - c;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/**
 * A convex outline ([z, y], drawn for the +z side) on an end, mirrored to the side `sd`,
 * cut where the end bends (the plan's corners across, the side's rake up), so every
 * piece lies on the shell like an endSlab.
 */
function sidedShape(c: CityCtx, mat: string, end: 1 | -1, sd: number, pts: Array<[number, number]>, proud: number): void {
  const f = c.frame;
  const poly = pts.map(([z, y]): [number, number] => [sd * z, y]);
  const zs = poly.map(([z]) => z);
  const ys = poly.map(([, y]) => y);
  const [z0, z1, y0, y1] = [Math.min(...zs), Math.max(...zs), Math.min(...ys), Math.max(...ys)];
  let cols = [z0, z1];
  if (f.plan) {
    const xs = f.plan.map(([x]) => x);
    const tip = end > 0 ? Math.max(...xs) : Math.min(...xs);
    cols = [z0, ...[...new Set(f.plan.filter(([x]) => Math.abs(x - tip) < 2).map(([, z]) => z))].filter((z) => z > z0 + 1e-6 && z < z1 - 1e-6).sort((a, b) => a - b), z1];
  }
  const rows = [y0, ...[...new Set(f.side.map(([, y]) => y))].filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6).sort((a, b) => a - b), y1];
  for (let i = 0; i + 1 < cols.length; i++) {
    for (let j = 0; j + 1 < rows.length; j++) {
      let q = clipHalf(poly, 0, -1, -cols[i]!);
      q = clipHalf(q, 0, 1, cols[i + 1]!);
      q = clipHalf(q, 1, -1, -rows[j]!);
      q = clipHalf(q, 1, 1, rows[j + 1]!);
      let area = 0;
      for (let k = 0; k < q.length; k++) area += q[k]![0] * q[(k + 1) % q.length]![1] - q[(k + 1) % q.length]![0] * q[k]![1];
      if (q.length < 3 || Math.abs(area) < 1e-5) continue;
      endShape(c.m(), mat, f, end, area > 0 ? q : q.reverse(), proud);
    }
  }
}

/**
 * The NS's face (the photographs, 363 px/m on the head-on one): the black face under the
 * tall windscreen, dipping in a V to 0.72 m at the middle; the silver chevron under it,
 * 0.11 m deep, rising to the lamp pods that fill the lower corners (0.53 m wide, 0.48 to
 * 0.99 m), each with a row of LED day lamps along its top, a head lamp and the indicator;
 * under the chevron the bowl in the livery's colour, its legs running down either side of
 * the black centre round the plate; the black corner blocks under the pods; the body's
 * pillars beside the windscreen; the SOR badge.
 */
function sorNsNose(c: CityCtx, s: WorldBusSpec): void {
  const m = c.m();
  const f = c.frame;
  const hw = c.hw;
  const zp = hw - 0.55; // the pods' inner edge
  const podTop = (z: number): number => 0.87 + ((z - zp) / (hw - 0.02 - zp)) * 0.12;
  for (const sd of [-1, 1]) {
    // the chevron and the pod, in one colour
    sidedShape(c, "housing", 1, sd, [[0, 0.61], [zp, 0.66], [zp, 0.87], [0, 0.72]], 0.012);
    sidedShape(c, "housing", 1, sd, [[zp, 0.66], [zp + 0.11, 0.48], [hw - 0.02, 0.5], [hw - 0.02, 0.99], [zp, 0.87]], 0.012);
    // the bowl and its leg down beside the black centre
    sidedShape(c, "smile", 1, sd, [[0, 0.45], [0.66, 0.45], [zp + 0.11, 0.48], [zp, 0.66], [0, 0.61]], 0.012);
    sidedShape(c, "smile", 1, sd, [[0.66, 0.45], [0.765, 0.285], [0.865, 0.285], [zp + 0.11, 0.48]], 0.012);
    // the pod's lamps: the LED day lamps along its top, the head lamp, the indicator
    for (let i = 0; i < 6; i++) {
      const z = hw - 0.1 - i * 0.075;
      endLamp(m, "lampHead", f, 1, sd * z, podTop(z) - 0.07 - (i > 3 ? (i - 3) * 0.035 : 0), 0.017, 0.022, undefined, 6);
    }
    endLamp(m, "lampHead", f, 1, sd * (hw - 0.21), 0.7, 0.055, 0.03, "chrome", 10);
    endLamp(m, "lampAmber", f, 1, sd * (hw - 0.39), 0.6, 0.048, 0.03, "chrome", 10);
    // the corner block's lamp, the pillar beside the windscreen
    endLamp(m, "frame", f, 1, sd * (hw - 0.22), 0.37, 0.035, 0.02, "chrome", 8);
    endSlab(m, "roofEdge", f, 1, sd > 0 ? hw - 0.09 : -hw + 0.01, sd > 0 ? hw - 0.01 : -hw + 0.09, 1.0, s.screen.y1 + 0.02, 0.012);
  }
  // the SOR badge on the black, the plate in the centre
  endSlab(m, "chrome", f, 1, -0.08, 0.08, 0.79, 0.84, 0.02);
  endSlab(m, "plate", f, 1, -0.26, 0.26, 0.32, 0.43, 0.02);
}

/**
 * The NS's tail (the photographs, 143 px/m on the rear one): the black base; the bumper
 * band in the skirt's colour; the light panel over the engine, its top dipping from
 * 1.72 m at the corners to 1.61 m in the middle, with a column of three round lamps at
 * each corner (the indicator over two tail lamps); the black band over it with the
 * engine's air louvre on the left and the rear window, off-centre to the right, with the
 * route number; the body's pillars and cap, a marker lamp in each upper corner.
 */
function sorNsTail(c: CityCtx, s: WorldBusSpec): void {
  const m = c.m();
  const f = c.frame;
  const hw = c.hw;
  const ze = hw - 0.03;
  const zb = hw - 0.24; // the pillars' inner edge
  endSlab(m, "face", f, -1, -ze, ze, 0.285, 0.5, 0.012);
  endSlab(m, "skirt", f, -1, -ze, ze, 0.5, 0.79, 0.012);
  for (const sd of [-1, 1]) {
    sidedShape(c, "panel", -1, sd, [[0, 0.79], [ze, 0.79], [ze, 1.72], [0, 1.61]], 0.012);
    sidedShape(c, "band", -1, sd, [[0, 1.61], [zb, 1.7], [zb, 2.51], [0, 2.51]], 0.012);
    // the lamp column, the marker in the upper corner
    for (const [mat, y] of [["lampAmber", 1.44], ["lampRed", 1.23], ["lampRed", 1.01]] as const) endLamp(m, mat, f, -1, sd * (hw - 0.15), y, 0.075, 0.03, "frame", 10);
    endLamp(m, "marker", f, -1, sd * (hw - 0.12), s.eave - 0.1, 0.045, 0.025, undefined, 8);
  }
  // the louvre on the left: a frame and its slats
  endSlab(m, "frame", f, -1, -1.03, -0.29, 1.81, 2.4, 0.018);
  for (let i = 0; i < 8; i++) endSlab(m, "grille", f, -1, -0.99, -0.33, 1.84 + i * 0.068, 1.84 + i * 0.068 + 0.034, 0.026);
  // the window and the route number behind it
  endSlab(m, "glass", f, -1, -0.22, 1.06, 1.83, 2.45, 0.02);
  endSlab(m, "signText", f, -1, 0.3, 0.62, 2.06, 2.22, 0.024);
  // the badge, the plate and the number over it
  endSlab(m, "frame", f, -1, -0.09, 0.09, 1.47, 1.53, 0.02);
  endSlab(m, "plate", f, -1, -0.26, 0.26, 0.83, 0.94, 0.02);
  endLettering(m, f, -1, -0.16, 0.16, 1.05, 0.06, 0.02, "frame");
}

/**
 * TEDOM C 12: the air conditioner's fairing over the front door (its own colour), on the C 12 G the CNG
 * bottles under one long fairing behind it to over the rear door (photographs), the CNG
 * label on the tail, gutters.
 */
export const tedomC12 = (c: CityCtx, s: WorldBusSpec, o: { cng: boolean }): void => {
  roofFairing(c, s, "air conditioning", 0.8, 2.7, 0.85, s.height + 0.2, 0.35, "cool");
  if (o.cng) roofFairing(c, s, "gas tanks", 3.0, 9.9, 1.12, s.height + 0.35, 0.6, "pod");
  gutters(c, s, s.eave - 0.14);
  if (o.cng) {
    c.d.fit("cng label", c.tail, () => {
      const m = c.m();
      const [zc, yc] = [0.6, 0.9];
      endShape(m, "cngGreen", c.frame, -1, [[zc, yc - 0.1], [zc + 0.13, yc], [zc, yc + 0.1], [zc - 0.13, yc]], 0.016);
      endLettering(m, c.frame, -1, zc - 0.07, zc + 0.07, yc - 0.018, 0.036, 0.022, "white");
    });
  }
};
