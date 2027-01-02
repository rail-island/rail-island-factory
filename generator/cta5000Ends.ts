// The two ends of the 5000-series (cta5000.ts; docs/models/us-transit.md), each in (v, y): v metres to the left of
// someone looking at the end from outside, y over the rail, c metres out of the end's middle plane.
// The cab end is a glass fibre bonnet: a flat middle field, a panel either side swept back from a crease, its lamps
// sunk in round bowls, its edge rolled over into the side and the roof, the end door deep in a round-headed recess.
// The plain end, where the car is coupled to its mate for good, is the same shape in stainless steel.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { triangulate } from "./cdLogo.ts";
import { block } from "./vehicleParts.ts";
import { box, discOn, field, grab, lineOn, on, plateOn, rounded, type Flat } from "./usF40phNose.ts";
import { BONNET_FOOT, CTA_BODY, CTA_CAP, CTA_FOOT, CTA_GAP, CTA_ROOF, CTA_SIDE, letters } from "./cta5000Body.ts";

/** The crease between the middle field and the side panels, and how far these go back a metre of width. */
export const CREASE = 0.47;
export const SWEEP = 0.22;
const back = (v: number): number => SWEEP * Math.max(0, Math.abs(v) - CREASE);
/** The windscreens over their rubber. */
export const CTA_SCREEN = { v: [0.478, 1.172] as const, y: [2.045, 3.13] as const };
/** The lamps: head lamps inside, tail lamps outside; the four markers a side from the door out. */
export const CTA_LAMPS = { y: 1.68, head: 0.665, tail: 0.965, r: 0.115, markerY: 3.31, marker: [0.55, 0.71, 0.87, 1.03] as const, markerR: 0.06 };
/** The end door's recess: half its width on the face and at the back, its head, how deep the leaf stands. */
export const CTA_RECESS = { half: 0.345, inner: 0.305, head: 3.12, deep: 0.26 };
export const CTA_SIGN = { half: 0.28, y: [3.215, 3.475] as const };

/** The rolled edge: each corner of the body's section behind it, and where it meets the face. */
const EDGE: ReadonlyArray<readonly [Pt, Pt]> = [
  [CTA_SIDE[1]!, [1.2, BONNET_FOOT]], [CTA_SIDE[2]!, [1.205, 1.36]], [CTA_SIDE[3]!, [1.215, CTA_LAMPS.y]], [CTA_SIDE[4]!, [1.225, 1.95]],
  [[1.41667, 2.6], [1.222, 2.6]], [CTA_SIDE[5]!, [1.215, 3.08]], [CTA_ROOF[1]!, [1.205, 3.21]], [CTA_ROOF[2]!, [1.17, CTA_LAMPS.markerY]], [CTA_ROOF[3]!, [1.11, 3.357]],
  [CTA_ROOF[4]!, [1.03, 3.395]], [CTA_ROOF[5]!, [0.8, 3.468]], [CTA_ROOF[6]!, [CREASE, 3.548]], [CTA_ROOF[7]!, [0.24, 3.577]], [CTA_ROOF[8]!, [0, 3.587]],
];

const half = CTA_BODY / 2;
/** The end's middle plane at e (+1 the front), and the panel on the side s of it in the same (v, y). */
const middle = (e: number, off = 0): Flat => ({ o: [e * (half + off), 0, 0], u: [0, 0, e], v: [0, 1, 0], n: [e, 0, 0] });
const panel = (e: number, s: number): Flat => { const l = Math.hypot(1, SWEEP); return { o: [e * (half + SWEEP * CREASE), 0, 0], u: [-e * SWEEP * s, 0, e], v: [0, 1, 0], n: [e / l, 0, (e * s * SWEEP) / l] }; };

const poly = (m: MeshBuilder, mat: string, f: Flat, q: readonly Pt[]): void => m.facets(mat, triangulate(q).map((i) => on(f, q[i]![0], q[i]![1], 0)), f.n);

interface Hole { v: number; y: number; r: number; n: number }
/** Half a hole's edge from its right to its left end below the middle (k = -1), or from left to right above it (k = 1). */
const arc = (h: Hole, k: number): Pt[] => Array.from({ length: h.n / 2 + 1 }, (_, i): Pt => { const t = k < 0 ? -(2 * Math.PI * i) / h.n : Math.PI - (2 * Math.PI * i) / h.n; return [h.v + h.r * Math.cos(t), h.y + h.r * Math.sin(t)]; });

/** The face, its rolled edge and the recess's opening; `lamps` the two rows of holes in each side panel, `strip` the steel strip down each corner. */
function shell(m: MeshBuilder, e: number, mat: string, lamps: boolean, strip: string): void {
  const R = 4, x = (c: number) => e * (half - c);
  m.scope("rolled edge", () => {
    const rows = Array.from({ length: R + 2 }, (_, k) => EDGE.map(([o, i]): { c: number; q: Pt } => {
      const d = back(i[0]), t = (Math.min(k, R) / R) * (Math.PI / 2), w = Math.sin(t), r = Math.min(CTA_CAP - d, 0.12);
      return { c: k > R ? CTA_CAP : d + r * (1 - Math.cos(t)), q: [i[0] + (o[0] - i[0]) * w, i[1] + (o[1] - i[1]) * w] };
    }));
    for (const s of [1, -1])
      for (let k = 0; k <= R; k++)
        for (let i = 0; i + 1 < EDGE.length; i++) {
          const P = (kk: number, ii: number): Vec3 => { const g = rows[kk]![ii]!; return [x(g.c), g.q[1], s * g.q[0]]; };
          const a = P(k, i), b = P(k, i + 1), c = P(k + 1, i + 1), d = P(k + 1, i);
          m.facets(i < 4 && k < 3 ? strip : mat, [a, b, c, a, c, d], [e * 0.3, (a[1] + c[1]) / 2 - 2.3, (a[2] + c[2]) / 2]);
        }
  });
  const inner = EDGE.map((g) => g[1]), { half: h, head } = CTA_RECESS;
  const at = (y: number) => inner.findIndex((q) => Math.abs(q[1] - y) < 1e-9);
  m.scope("middle field", () => {
    const crown = inner.slice(at(3.548));
    poly(m, mat, middle(e), [[-CREASE, BONNET_FOOT], ...opening(h, head), [CREASE, BONNET_FOOT], ...crown, ...crown.slice(0, -1).reverse().map((q): Pt => [-q[0], q[1]])]);
  });
  m.scope("side panels", () => {
    const hole = (v: number, y: number, r: number, n: number): Hole => ({ v, y, r, n });
    const low = lamps ? [hole(CTA_LAMPS.head, CTA_LAMPS.y, CTA_LAMPS.r, 16), hole(CTA_LAMPS.tail, CTA_LAMPS.y, CTA_LAMPS.r, 16)] : [];
    const high = lamps ? CTA_LAMPS.marker.map((v) => hole(v, CTA_LAMPS.markerY, CTA_LAMPS.markerR, 10)) : [];
    const under = (q: readonly Hole[]) => [...q].reverse().flatMap((g) => arc(g, -1)), over = (q: readonly Hole[]) => q.flatMap((g) => arc(g, 1));
    const [a, b] = [at(CTA_LAMPS.y), at(CTA_LAMPS.markerY)], parts: Pt[][] = [
      [[CREASE, BONNET_FOOT], ...inner.slice(0, a + 1), ...under(low), [CREASE, CTA_LAMPS.y]],
      [[CREASE, CTA_LAMPS.y], ...over(low), ...inner.slice(a, b + 1), ...under(high), [CREASE, CTA_LAMPS.markerY]],
      [[CREASE, CTA_LAMPS.markerY], ...over(high), ...inner.slice(b, at(3.548) + 1)],
    ];
    for (const s of [1, -1]) for (const q of parts) m.facets(mat, triangulate(q).map((i) => on(panel(e, s), s * q[i]![0], q[i]![1])), panel(e, s).n);
  });
}

/** The recess's outline from its foot on the left (v < 0) over the round head to the right. */
function opening(h: number, head: number): Pt[] {
  const r = 0.11, N = 4, corner = (v: number, t0: number): Pt[] => Array.from({ length: N + 1 }, (_, i): Pt => { const t = t0 - (i * Math.PI) / 2 / N; return [v + r * Math.cos(t), head - r + r * Math.sin(t)]; });
  return [[-h, BONNET_FOOT], ...corner(-h + r, Math.PI), ...corner(h - r, Math.PI / 2), [h, BONNET_FOOT]];
}

/** The walls of the recess: a bevel off the face, then straight back to the leaf; `deep` how far. */
function recess(m: MeshBuilder, e: number, mats: readonly [string, string], deep: number): void {
  const { half: h, inner, head } = CTA_RECESS, F = middle(e);
  const rows = [[opening(h, head), 0], [opening(h - 0.028, head - 0.028), -0.045], [opening(inner, head - 0.04), -deep]] as const;
  m.scope("recess", () => {
    for (let k = 0; k < 2; k++) {
      const [q, c0] = rows[k]!, [r, c1] = rows[k + 1]!;
      for (let i = 0; i + 1 < q.length; i++) {
        const a = on(F, ...q[i]!, c0), b = on(F, ...q[i + 1]!, c0), c = on(F, ...r[i + 1]!, c1), d = on(F, ...r[i]!, c1);
        m.facets(mats[k]!, [a, b, c, a, c, d], [e * 0.1, 2.2 - (a[1] + b[1]) / 2, -(a[2] + b[2]) / 2]);
      }
    }
  });
}

/** The leaf at the back of the recess with its window: a broad black rubber, the silver frame, a small upper pane over the lower one. */
function leaf(m: MeshBuilder, e: number, deep: number): void {
  const L = middle(e, -deep), { inner, head } = CTA_RECESS;
  m.scope("end door", () => {
    poly(m, "ssLeaf", L, [...opening(inner, head - 0.04)].reverse());
    lineOn(m, "ctaSeam", L, [[-inner + 0.02, 1.13], [-inner + 0.02, head - 0.13], [-inner + 0.08, head - 0.07], [inner - 0.08, head - 0.07], [inner - 0.02, head - 0.13], [inner - 0.02, 1.13]], 0.01, 0.003);
    plateOn(m, "ssBright", L, box(-inner + 0.01, inner - 0.01, 1.105, 1.15), 0, 0.02);
    const w = (k: number) => rounded(box(-0.225 + k, 0.225 - k, 2.19 + k, 3.0 - k), 0.14 - k * 0.6, 4);
    plateOn(m, "gasket", L, w(0), 0, 0.006);
    plateOn(m, "ssBright", L, w(0.032), 0.004, 0.016);
    field(m, "gasket", L, w(0.064), 0.019);
    field(m, "cabGlass", L, rounded(box(-0.145, 0.145, 2.62, 2.92), 0.05, 2), 0.022);
    field(m, "cabGlass", L, rounded(box(-0.145, 0.145, 2.27, 2.535), 0.06, 2), 0.022);
    plateOn(m, "ssBright", L, box(-0.17, 0.17, 2.555, 2.598), 0.014, 0.026);
    // the "no passage" notice behind the lower pane
    field(m, "label", L, box(-0.055, 0.045, 2.3, 2.53), 0.025);
    lineOn(m, "ctaRed", L, [[-0.035, 2.48], [-0.005, 2.515], [0.025, 2.48], [-0.005, 2.445]], 0.01, 0.028, true);
    // the handle's box
    plateOn(m, "gasket", L, box(0.19, 0.27, 1.95, 2.13), 0, 0.03);
  });
}

/** The bumper under the face: the plates at the corners with their bar and label, the three ribs of the anticlimber bowed out between them, the tread in front of the door. */
function bumper(m: MeshBuilder, e: number): void {
  const F = middle(e), plan: Pt[] = [[0, -0.02], [CREASE, -0.02], [1.2, back(1.2) - 0.02], [1.285, 0.19], [CTA_SIDE[1]![0], 0.245], [CTA_SIDE[1]![0], CTA_CAP]], y1 = BONNET_FOOT, y0 = CTA_FOOT;
  m.scope("bumper", () => {
    const at = (s: number, q: Pt, y: number): Vec3 => on(F, s * (y < 1 && q[0] > 1.3 ? CTA_SIDE[0]![0] : q[0]), y, -q[1]);
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < plan.length; i++) {
        const a = at(s, plan[i]!, y0), b = at(s, plan[i + 1]!, y0), c = at(s, plan[i + 1]!, y1), d = at(s, plan[i]!, y1);
        m.facets(i < 3 ? "bumper" : "ss", [a, b, c, a, c, d], [e, 0, (a[2] + b[2]) / 2]);
      }
      for (const [y, n, mat] of [[y1, 1, "bumper"], [y0, -1, "under"]] as const) for (let i = 0; i + 1 < plan.length; i++) m.facets(mat, [at(s, [0, CTA_CAP], y), at(s, plan[i]!, y), at(s, plan[i + 1]!, y)], [0, n, 0]);
      const P = panel(e, s), O: Flat = { ...P, o: [P.o[0] + e * 0.02, 0, 0] };
      field(m, "ctaSeam", O, box(Math.min(s * 0.9, s * 0.908), Math.max(s * 0.9, s * 0.908), y0 + 0.004, y1 - 0.004), 0.003);
      grab(m, "ssShade", on(O, s * 0.95, 1.01), on(O, s * 1.18, 1.01), P.n, 0.04, 0.012);
      field(m, "label", O, box(Math.min(s * 0.98, s * 1.07), Math.max(s * 0.98, s * 1.07), 0.875, 0.93), 0.004);
    }
  });
  m.scope("anticlimber", () => {
    const V = [-0.9, -0.68, -0.4, 0, 0.4, 0.68, 0.9];
    const bow = (y: number, h: number, mat: string, off: number) => m.slab(mat, [on(F, off - 0.9, y, -0.12 - off), ...V.map((v) => on(F, v * (1 - off / 0.9), y, 0.125 - 0.18 * (v / 0.9) ** 2 - off)), on(F, 0.9 - off, y, -0.12 - off)], [0, -h, 0]);
    bow(1.088, 0.2, "bumperDark", 0.03);
    for (const y of [1.098, 1.027, 0.956]) bow(y, 0.046, "bumper", 0);
  });
  m.scope("tread", () => m.slab("tread", [on(F, -0.3, 1.104, -0.255), on(F, 0.3, 1.104, -0.255), on(F, 0.33, 1.104, 0.07), on(F, -0.33, 1.104, 0.07)], [0, -0.03, 0]));
}

/** A block from c0 to c1 out of the end, v0 to v1 across it. */
function crate(m: MeshBuilder, e: number, mat: string, c0: number, c1: number, y0: number, y1: number, v0: number, v1: number): void {
  const a = e * (half + c0), b = e * (half + c1);
  block(m, mat, Math.min(a, b), Math.max(a, b), y0, y1, Math.min(e * v0, e * v1), Math.max(e * v0, e * v1));
}

/** The stirrup steps under each corner, and the strut beside them. */
function steps(m: MeshBuilder, e: number): void {
  const F = middle(e);
  m.scope("steps", () => {
    for (const s of [1, -1]) {
      const P = (v: number, y: number, c = -0.1): Vec3 => on(F, s * v, y, c);
      for (const [a, b] of [[P(1.13, 0.85), P(1.11, 0.4)], [P(1.11, 0.4), P(0.9, 0.4)], [P(0.9, 0.4), P(0.87, 0.62)], [P(0.87, 0.62), P(0.81, 0.85)], [P(0.873, 0.66), P(1.122, 0.66)]] as const) m.rod("ssBright", a, b, 0.012, 5);
    }
  });
}

/** What is hung over the rail in front: the coupler with its tag, the wooden pilot on its struts, hoses. */
function couplerAndPilot(m: MeshBuilder, e: number): void {
  const F = middle(e), at = (v: number, y: number, c: number) => on(F, v, y, c);
  m.scope("coupler", () => {
    m.rod("truck", at(0, 0.62, -0.7), at(0, 0.62, 0.02), 0.07, 8);
    crate(m, e, "bumperDark", 0.0, 0.16, 0.48, 0.77, -0.14, 0.14);
    crate(m, e, "ssShade", 0.16, 0.2, 0.5, 0.75, -0.07, 0.09);
    crate(m, e, "truck", 0.2, CTA_GAP, 0.52, 0.73, -0.1, -0.02);
    crate(m, e, "ssShade", 0.2, 0.235, 0.54, 0.71, 0.02, 0.1);
    for (const v of [-0.22, 0.22]) {
      crate(m, e, "bumperDark", 0.01, 0.15, 0.5, 0.76, v - 0.085, v + 0.085);
      crate(m, e, "under", 0.15, 0.165, 0.525, 0.735, v - 0.065, v + 0.065);
      discOn(m, "ssShade", F, v, 0.63, 0.04, 0.16, 0.185, 8);
    }
    m.scope("tag", () => {
      crate(m, e, "tag", 0.17, 0.185, 0.3, 0.45, 0.0, 0.3);
      for (const y of [0.345, 0.375, 0.405]) field(m, "ctaRed", middle(e, 0.185), box(0.04, 0.26, y, y + 0.008), 0.003);
      m.rod("tag", at(-0.02, 0.44, 0.18), at(-0.06, 0.24, 0.18), 0.012, 4);
    });
    for (const [v, k] of [[0.42, 1], [-0.4, -1]] as const) { m.rod("gasket", at(v, 0.84, -0.06), at(v - k * 0.05, 0.56, 0.03), 0.018, 6); m.rod("gasket", at(v - k * 0.05, 0.56, 0.03), at(v - k * 0.16, 0.5, 0.06), 0.018, 6); }
  });
  m.scope("pilot", () => {
    for (const s of [1, -1]) {
      const P = (v: number, y: number, c: number) => at(s * v, y, c - 0.16 * (v / 0.76));
      m.slab("pilot", [P(0, 0.235, 0.1), P(0.76, 0.235, 0.1), P(0.76, 0.37, 0.07), P(0, 0.37, 0.07)], [-e * 0.02, 0, 0]);
      m.slab("pilot", [P(0, 0.085, 0.15), P(0.78, 0.085, 0.15), P(0.76, 0.235, 0.1), P(0, 0.235, 0.1)], [-e * 0.02, 0, 0]);
      m.slab("boxDark", [P(0, 0.225, 0.11), P(0.76, 0.225, 0.11), P(0.76, 0.25, 0.108), P(0, 0.25, 0.108)], [-e * 0.015, 0, 0]);
      // the struts up to the bumper
      for (const [c0, c1] of [[-0.12, -0.11], [-0.34, -0.13]] as const) {
        const a = at(s * 0.64, 0.84, c0), b = at(s * 0.71, 0.3, c1);
        m.slab("bumper", [a, [a[0], a[1], a[2] + e * s * 0.045], [b[0], b[1], b[2] + e * s * 0.045], b], [-e * 0.03, 0, 0]);
      }
    }
  });
}

/** A lamp at the bottom of its bowl: the bowl's wall from the panel in, the bright rim, the lens facing straight forward. */
function lamp(m: MeshBuilder, e: number, s: number, v: number, y: number, r: number, n: number, deep: number, rim: readonly [string, number], lens: readonly [string, number]): void {
  const P = panel(e, s), c = -back(v) - deep, F = middle(e, c);
  const q = (k: number): Pt[] => Array.from({ length: n }, (_, i): Pt => { const t = (2 * Math.PI * i) / n; return [v + k * Math.cos(t), y + k * Math.sin(t)]; });
  const outer = q(r), low = q(rim[1]), ring = q(lens[1]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, m0 = outer[i]!, t = (2 * Math.PI * (i + 0.5)) / n;
    const a = on(P, s * m0[0], m0[1]), b = on(P, s * outer[j]![0], outer[j]![1]), g = on(F, s * low[j]![0], low[j]![1]), h = on(F, s * low[i]![0], low[i]![1]);
    m.facets("bonnetBowl", [a, b, g, a, g, h], [e * 0.4, -Math.sin(t), -Math.cos(t) * s * e]);
    const k = on(F, s * ring[j]![0], ring[j]![1], 0.006), l = on(F, s * ring[i]![0], ring[i]![1], 0.006);
    m.facets(rim[0], [h, g, k, h, k, l], [e, 0, 0]);
  }
  field(m, lens[0], F, ring.map((t): Pt => [s * t[0], t[1]]), 0.006);
}

/** The cab end. */
export function ctaBonnet(m: MeshBuilder, e: number, number: string): void {
  const F = middle(e), D = CTA_RECESS.deep;
  m.scope("bonnet", () => shell(m, e, "bonnet", true, "ssCap"));
  recess(m, e, ["bonnet", "bonnetShade"], D);
  leaf(m, e, D);
  m.scope("number", () => { for (const t of letters(number, -0.005, -1, 1.625, 0.125, 0.082, 0.016, 0.022)) field(m, "number", middle(e, -D), t, 0.004); });
  m.scope("lamps", () => {
    for (const s of [1, -1]) {
      lamp(m, e, s, CTA_LAMPS.head, CTA_LAMPS.y, CTA_LAMPS.r, 16, 0.045, ["ctaTailRim", 0.088], ["lampHead", 0.064]);
      lamp(m, e, s, CTA_LAMPS.tail, CTA_LAMPS.y, CTA_LAMPS.r, 16, 0.045, ["ctaTailRim", 0.088], ["lampRed", 0.052]);
      (["ctaClear", "ctaMarkerBlue", "ctaAmber", "lampRed"] as const).forEach((mat, i) => lamp(m, e, s, CTA_LAMPS.marker[i]!, CTA_LAMPS.markerY, CTA_LAMPS.markerR, 10, 0.028, ["gasket", 0.05], [mat, 0.042]));
    }
  });
  m.scope("windscreens", () => {
    const { v: [v0, v1], y: [y0, y1] } = CTA_SCREEN;
    for (const s of [1, -1]) {
      const P = panel(e, s), q = (k: number, r: number) => rounded(box(v0 + k, v1 - k, y0 + k, y1 - k).map((t): Pt => [s * t[0], t[1]]), r, 4), at = (v: number, y: number, p: number) => on(P, s * v, y, p);
      plateOn(m, "gasket", P, q(0, 0.14), -0.004, 0.012);
      field(m, "cabGlass", P, q(0.032, 0.115), 0.015);
      // the shelf under it with its bar
      const c = (v0 + v1) / 2;
      field(m, "bonnetShade", P, box(Math.min(s * (c - 0.17), s * (c + 0.17)), Math.max(s * (c - 0.17), s * (c + 0.17)), 1.865, 1.995), 0.003);
      field(m, "ssShade", P, box(Math.min(s * (c - 0.17), s * (c + 0.17)), Math.max(s * (c - 0.17), s * (c + 0.17)), 1.97, 1.995), 0.006);
      grab(m, "gasket", at(c - 0.21, 1.925, 0), at(c + 0.21, 1.925, 0), P.n, 0.035, 0.011);
      // the pocket at the corner's foot with its long grab iron
      field(m, "bonnetShade", P, box(Math.min(s * 1.09, s * 1.185), Math.max(s * 1.09, s * 1.185), 1.13, 1.79), 0.003);
      grab(m, "gasket", at(1.135, 1.14, 0), at(1.135, 1.82, 0), P.n, 0.045, 0.012);
      for (const v of [0.6, 0.86]) field(m, "ssBright", P, rounded(box(Math.min(s * (v - 0.03), s * (v + 0.03)), Math.max(s * (v - 0.03), s * (v + 0.03)), 3.163, 3.19), 0.012, 1), 0.004);
      if (s * e < 0) {
        // the run number in the upper corner by the door, on the side without the operator
        for (const t of letters("701", s * 0.64, -1, 2.89, 0.1, 0.062, 0.014, 0.017)) field(m, "ctaRun", P, t, 0.018);
      } else {
        // the operator's wiper: two arms from over the pane, the long blade hanging by the door
        const w = at(0.72, 3.175, 0.03);
        discOn(m, "gasket", P, s * 0.72, 3.175, 0.026, 0, 0.04, 8);
        m.rod("gasket", at(0.79, 3.175, 0.03), at(0.66, 3.175, 0.03), 0.014, 5);
        m.rod("gasket", w, at(0.555, 2.6, 0.045), 0.011, 5);
        m.rod("gasket", at(0.68, 3.175, 0.03), at(0.535, 2.62, 0.045), 0.008, 4);
        m.rod("gasket", at(0.585, 2.97, 0.034), at(0.525, 2.24, 0.034), 0.01, 4);
        m.rod("gasket", at(0.565, 2.6, 0.045), at(0.525, 2.6, 0.045), 0.01, 4);
      }
    }
  });
  m.scope("destination sign", () => {
    const { half: h, y: [y0, y1] } = CTA_SIGN;
    plateOn(m, "gasket", F, rounded(box(-h, h, y0, y1), 0.045, 3), -0.004, 0.012);
    field(m, "ctaSign", F, rounded(box(-h + 0.03, h - 0.03, y0 + 0.03, y1 - 0.03), 0.02, 2), 0.015);
    for (const t of letters("Howard", 0, -1, y0 + 0.068, 0.14, 0.072, 0.007, 0.018)) field(m, "ctaLed", F, t, 0.018);
  });
  m.scope("gate posts", () => {
    for (const s of [1, -1]) {
      plateOn(m, "ssCap", F, box(Math.min(s * 0.352, s * 0.462), Math.max(s * 0.352, s * 0.462), 1.4, 2.52), -0.004, 0.008);
      m.rod("ssBright", on(F, s * 0.352, 1.42, 0.045), on(F, s * 0.352, 2.48, 0.045), 0.012, 6);
      for (const y of [1.62, 2.26]) { m.rod("ssShade", on(F, s * 0.43, y, 0.008), on(F, s * 0.352, y, 0.05), 0.014, 5); m.rod("ssShade", on(F, s * 0.43, y - 0.05, 0.02), on(F, s * 0.43, y + 0.03, 0.02), 0.012, 5); }
      // the black handle on the recess's wall
      const a = (y: number, c: number, v: number): Vec3 => on(F, s * v, y, c);
      m.rod("gasket", a(2.93, -0.11, 0.315), a(2.87, -0.11, 0.275), 0.011, 5);
      m.rod("gasket", a(2.87, -0.11, 0.275), a(2.47, -0.11, 0.275), 0.011, 5);
      m.rod("gasket", a(2.47, -0.11, 0.275), a(2.4, -0.11, 0.315), 0.011, 5);
    }
  });
  m.scope("safety chains", () => {
    // four chains from post to post, each sagging to the one that hangs down the middle
    for (const [top, low] of [[2.42, 2.08], [2.14, 1.8], [1.83, 1.54], [1.52, 1.27]] as const)
      for (const s of [1, -1]) {
        const P = (t: number): Vec3 => on(F, s * 0.352 * (1 - t), low + (top - low) * (1 - t) ** 1.6, 0.045);
        for (let i = 0; i < 3; i++) m.rod("chain", P(i / 3), P((i + 1) / 3), 0.0105, 4, false);
      }
    m.rod("chain", on(F, 0, 2.08, 0.045), on(F, 0, 1.27, 0.045), 0.0105, 4);
  });
  m.scope("corner gates", () => {
    // the hinges of the gates between cars on either corner; this car's own two springs hang folded at one
    for (const s of [1, -1]) {
      const P = panel(e, s), at = (v: number, y: number, p: number) => on(P, s * v, y, p);
      for (const y of [2.47, 1.97, 1.5]) for (const k of [-0.022, 0.022]) m.rod("ssShade", at(1.185 + k, y + 0.022, 0.012), at(1.185 + k, y - 0.022, 0.012), 0.012, 4);
      if (s * e > 0) continue;
      m.rod("gasket", at(1.2, 2.5, 0.0), at(1.2, 2.44, 0.05), 0.016, 5);
      m.rod("spring", at(1.2, 2.45, 0.045), at(1.205, 1.82, 0.05), 0.019, 6);
      m.rod("spring", at(1.235, 2.0, 0.035), at(1.19, 1.13, 0.05), 0.017, 6);
      m.rod("ssShade", at(1.205, 1.86, 0.05), at(1.205, 1.68, 0.05), 0.026, 6);
      m.rod("ssShade", at(1.2, 1.2, 0.05), at(1.19, 1.1, 0.05), 0.024, 6);
    }
  });
  m.scope("aerial", () => m.sweep("label", "x", [[-e * 1.11, 3.43], [-e * 1.05, 3.445], [-e * 1.03, 3.54], [-e * 1.07, 3.56], [-e * 1.1, 3.52]], Math.min(e * (half - 0.16), e * (half - 0.24)), [[-e * 1.11, 3.43], [-e * 1.05, 3.445], [-e * 1.03, 3.54], [-e * 1.07, 3.56], [-e * 1.1, 3.52]], Math.max(e * (half - 0.16), e * (half - 0.24))));
  bumper(m, e);
  steps(m, e);
  couplerAndPilot(m, e);
}

/** The plain end: steel, a broad round-cornered window either side of the door, three curved bars a side towards the mate, the drawbar. */
export function ctaPlainEnd(m: MeshBuilder, e: number): void {
  const F = middle(e), at = (v: number, y: number, c: number) => on(F, v, y, c);
  m.scope("cap", () => shell(m, e, "ssCap", false, "ssCap"));
  recess(m, e, ["ssCap", "ssShade"], 0.1);
  leaf(m, e, 0.1);
  m.scope("end windows", () => {
    for (const s of [1, -1]) {
      const P = panel(e, s), q = (k: number, r: number) => rounded(box(0.53 + k, 1.165 - k, 1.99 + k, 3.05 - k).map((t): Pt => [s * t[0], t[1]]), r, 4);
      plateOn(m, "gasket", P, q(0, 0.14), -0.004, 0.01);
      field(m, "cabGlass", P, q(0.03, 0.115), 0.013);
      grab(m, "ssBright", at(s * 0.405, 1.45, 0), at(s * 0.405, 2.35, 0), F.n, 0.05, 0.012);
    }
  });
  m.scope("gates to the next car", () => {
    for (const s of [1, -1]) for (const y of [2.5, 2.04, 1.58]) {
      const B = (t: number): Vec3 => at(s * (1.26 - 0.09 * t * t), y - 0.07 * t, -0.14 + 0.365 * t);
      for (let i = 0; i < 3; i++) m.rod("ssBright", B(i / 3), B((i + 1) / 3), 0.018, 5, i === 2);
      m.rod("gasket", B(0), at(s * 1.29, y + 0.005, -0.16), 0.026, 5);
    }
  });
  bumper(m, e);
  m.scope("drawbar", () => {
    m.rod("bumperDark", at(0, 0.62, -0.8), at(0, 0.62, CTA_GAP), 0.07, 10);
    m.rod("ssShade", at(0, 0.62, CTA_GAP - 0.07), at(0, 0.62, CTA_GAP - 0.02), 0.11, 10);
    crate(m, e, "truck", -0.3, -0.02, 0.5, 0.84, -0.22, 0.22);
    for (const v of [-0.5, -0.42, 0.4, 0.48]) { m.rod("gasket", at(v, 0.86, -0.06), at(v, 0.52, 0.08), 0.02, 5); m.rod("gasket", at(v, 0.52, 0.08), at(v * 0.97, 0.5, 0.2), 0.02, 5); }
  });
}
