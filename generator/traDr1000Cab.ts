// The ends of the TRA DR1000 railcar (traDr1000.ts), measured through the solved cameras of seven
// photographs (assets/tra-dr1000/SOURCES.md; 1.6 px rms, the scale set by the 2.69 m width).
// Metres: d behind the end face (9.625 m from the middle), lat from the centre line, the viewer's right
// positive, y over the rail:
//   face bowed 0.15 m in plan, corners rounded over 0.2 m; foot 0.965, cut out over the coupler to 1.106
//   windscreens lat 0.474..1.222, y 1.969 up to an edge falling from 3.277 to 3.138, their top black with
//   the headlamp in it at lat 0.833, y 3.005; the number plate lat -1.08..-0.6, y 2.734..2.834
//   gangway surround lat +-0.462, y 1.106..3.222; door lat +-0.305, y 1.29..3.073; pane +-0.2, 2.0..2.92
//   orange belt y 1.79..1.965, foot band up to 1.106, the vees' edges falling to the gangway at 1.85 and 2.2
//   tail lamps lat 1.045, y 1.408; plough y 0.10..0.49, up to the hem at both corners
// The +X end has the bare gangway door, the -X end the rubber gangway hood.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { CabNose, NOSE_HOLE, type NoseLayer, type NoseSpec, type Pt } from "./cabNose.ts";
import { EndFrame } from "./mdmotCab.ts";
import { strokeText } from "./strokeFont.ts";

type P3 = [number, number, number];

export const DR1000_TIP = 9.625, DR1000_JOIN = 0.37, DR1000_FOOT = 0.965, DR1000_EAVE = 3.22, DR1000_CROWN = 3.475;
/** The orange belt, on the face and along the sides. */
export const DR1000_BELT = [1.79, 1.965] as const;
/** Half width by height: upright sides, rounded eaves, a low arched roof. */
export const DR1000_HALF: Pt[] = [[DR1000_FOOT, 1.335], [1.3, 1.345], [3.1, 1.345], [DR1000_EAVE, 1.305], [3.3, 1.2], [3.36, 1.0], [3.42, 0.7], [DR1000_CROWN, 0.1]];
const PROFILE: Pt[] = [[DR1000_FOOT, 0], [3.1, 0], [DR1000_EAVE, 0.008], [3.3, 0.04], [3.36, 0.09], [3.42, 0.17], [DR1000_CROWN, DR1000_JOIN]];
const CUT = 1.106;
export const DR1000_NUMBER = "DRC 1030";

export const DR1000_CAB_PALETTE: Record<string, MaterialSpec> = {
  yellow: { color: "#ebb40e", roughness: 0.5 },
  orange: { color: "#ee7a45", roughness: 0.5 },
  cabGlass: { color: "#2d3438", metallic: 0.2, roughness: 0.15, glass: true },
  gasket: { color: "#232425", roughness: 0.8 },
  mask: { color: "#17181a", roughness: 0.4 },
  hood: { color: "#262627", roughness: 0.9 },
  canvas: { color: "#6d5745", roughness: 0.95 },
  clip: { color: "#c9c9c4", metallic: 0.2, roughness: 0.5 },
  fitting: { color: "#8f9190", roughness: 0.7 },
  plateWhite: { color: "#f1f0ea", roughness: 0.5 },
  plateRed: { color: "#c0283a", roughness: 0.5 },
  seamYellow: { color: "#4b3d12", roughness: 0.9 },
  ledge: { color: "#7b7265", roughness: 0.8 },
  plough: { color: "#2a2b2c", roughness: 0.8 },
  knuckle: { color: "#6e594d", roughness: 0.85 },
  hose: { color: "#4b4743", roughness: 0.85 },
  jumper: { color: "#2f3031", roughness: 0.75 },
  underGear: { color: "#2c2b2a", roughness: 0.9 },
  lampRed: { color: "#5c0f17", roughness: 0.25, lamp: { role: "tail" } },
};

/** A convex outline (counter-clockwise) with its corners rounded in n steps, the first two (its foot) to their own radius. */
export function rounded(pts: readonly Pt[], radius: number, n = 3, foot = radius): Ring {
  const out: Ring = [];
  for (let i = 0; i < pts.length; i++) {
    const r = i < 2 ? foot : radius;
    const a = pts[(i + pts.length - 1) % pts.length]!, v = pts[i]!, b = pts[(i + 1) % pts.length]!;
    const la = Math.hypot(v[0] - a[0], v[1] - a[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const na: Pt = [(v[1] - a[1]) / la, -(v[0] - a[0]) / la], nb: Pt = [(b[1] - v[1]) / lb, -(b[0] - v[0]) / lb];
    const dot = na[0] * nb[0] + na[1] * nb[1];
    const c: Pt = [v[0] - ((na[0] + nb[0]) * r) / (1 + dot), v[1] - ((na[1] + nb[1]) * r) / (1 + dot)];
    const t0 = Math.atan2(na[1], na[0]), turn = Math.acos(Math.max(-1, Math.min(1, dot)));
    for (let k = 0; k <= n; k++) out.push([c[0] + r * Math.cos(t0 + (turn * k) / n), c[1] + r * Math.sin(t0 + (turn * k) / n)]);
  }
  return out;
}
const rect = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];
const inside = (ring: Ring, x: number, y: number): boolean => {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
    if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < -1e-9) return false;
  }
  return true;
};

/** The windscreen's outline on the viewer's right, g in from its gasket's edge. */
const screen = (g: number): Ring => rounded([[0.474 + g, 1.969 + g], [1.222 - g, 1.969 + g], [1.222 - g, 3.138 - g], [0.474 + g, 3.277 - g]], 0.105 - g, 2);
const SEAL = screen(0), PANE = screen(0.034);
const MASK_Y = 2.86;
/** Over this height the brow is orange, from corner to corner. */
const BROW_Y = 3.1;
const veeOut = (y: number): number => 0.858 - (DR1000_BELT[1] - y) / 1.85;
const veeIn = (y: number): number => 0.73 - (DR1000_BELT[1] - y) / 1.87;
const triangle = (y: number): number => 0.98 - (DR1000_BELT[0] - y) / 2.2;

export function dr1000Nose(e: number): NoseSpec {
  const face = true, belt = DR1000_BELT[1];
  const layers: NoseLayer[] = [
    ...[-1, 1].flatMap((k): NoseLayer[] => [
      { mat: "yellow", name: "yellow vee", where: { face, y: [1.1, belt] }, inside: (q) => q.y <= belt && q.lat * k >= Math.max(0.44, veeIn(q.y)) && q.lat * k <= veeOut(q.y) },
      { mat: "yellow", name: "yellow triangle", where: { y: [1.09, 1.8] }, inside: (q) => q.y >= CUT && q.y <= DR1000_BELT[0] && q.lat * k >= triangle(q.y) },
    ]),
    { mat: NOSE_HOLE, where: { face, y: [0.9, CUT] }, inside: (q) => q.y <= CUT && Math.abs(q.lat) <= 0.4601 },
    ...[-1, 1].flatMap((k): NoseLayer[] => [
      { mat: "gasket", name: "windscreen gaskets", where: { face, y: [1.95, 3.3] }, inside: (q) => inside(SEAL, q.lat * k, q.y) },
      { mat: "mask", name: "windscreen tops", where: { face, y: [1.95, 3.3] }, inside: (q) => inside(PANE, q.lat * k, q.y) },
      { mat: "cabGlass", name: `windscreen ${k < 0 ? 1 : 2}`, where: { face, y: [1.95, MASK_Y] }, inside: (q) => q.y <= MASK_Y && inside(PANE, q.lat * k, q.y) },
    ]),
  ];
  return {
    e, xTip: DR1000_TIP, dJoin: DR1000_JOIN, dSide: 0.35, profile: PROFILE, half: DR1000_HALF, corner: [[DR1000_FOOT, 0.2], [DR1000_CROWN, 0.2]], bulge: 0.15,
    rows: [DR1000_FOOT, CUT, DR1000_BELT[0], belt, BROW_Y, DR1000_EAVE, 3.3, 3.36, 3.42, DR1000_CROWN],
    base: "yellow", rowBase: (y) => (y < belt || y > BROW_Y ? "orange" : "yellow"), layers, cols: [2, 3, 1, 1], tolerance: 0.035, rowCrossings: true, noBottomCap: true, capTop: "orange",
  };
}

/** A flat convex plate facing out of the end at depth d. */
function flat(f: EndFrame, mat: string, ring: Ring, d: number): void {
  const tris: P3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) for (const q of [ring[0]!, ring[i]!, ring[i + 1]!]) tris.push(f.p(d, q[1], q[0]));
  f.m.facets(mat, tris, [f.e, 0, 0]);
}
/** A raised frame between two outlines of as many points: its face at depth d, its walls back to dOut and dIn. */
function frame(f: EndFrame, mat: string, outer: Ring, inner: Ring, d: number, dOut: number, dIn: number, lining = mat): void {
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const [a, b, c, g] = [outer[i]!, outer[j]!, inner[j]!, inner[i]!];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-6) flat(f, mat, [a, b, c, g], d);
    for (const [p, q, back, sign, paint] of [[a, b, dOut, 1, mat], [g, c, dIn, -1, lining]] as const) {
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6) continue;
      const [A, B, C, D] = [f.p(d, p[1], p[0]), f.p(d, q[1], q[0]), f.p(back, q[1], q[0]), f.p(back, p[1], p[0])];
      f.m.facets(paint, [A, B, C, A, C, D], [0, -(q[0] - p[0]) * sign, -f.e * (q[1] - p[1]) * sign]);
    }
  }
}
const disc = (n: number, r: number, lat: number, y: number): Ring => ngon(n, r, Math.PI / n, lat, y);

/** The gangway door in its raised surround; the hood of the -X end, the folded step of the +X end. */
function gangway(f: EndFrame): void {
  const m = f.m, hood = f.e < 0;
  const doorEdge = rounded(rect(-0.318, 0.318, 1.262, 3.086), 0.075, 2);
  m.scope("surround", () => {
    frame(f, "yellow", rounded(rect(-0.462, 0.462, CUT, 3.222), 0.13, 2, 0.02), doorEdge, -0.045, 0.06, -0.02);
    // the hooks' slots up both sides and two over the door
    for (const k of [-1, 1]) {
      for (const y of [2.806, 2.112, 1.447]) flat(f, "gasket", rect(k * 0.415 - 0.011, k * 0.415 + 0.011, y - 0.037, y + 0.037), -0.048);
      flat(f, "gasket", rect(k * 0.13 - 0.03, k * 0.13 + 0.03, 3.135, 3.157), -0.048);
    }
  });
  m.scope("seam", () => flat(f, "seamYellow", doorEdge, -0.02));
  m.scope("door", () => {
    flat(f, "yellow", rounded(rect(-0.305, 0.305, 1.276, 3.073), 0.065, 2), -0.028);
    m.scope("pane frame", () => flat(f, "gasket", rounded(rect(-0.202, 0.202, 1.998, 2.924), 0.085), -0.032));
    m.scope("pane", () => flat(f, "cabGlass", rounded(rect(-0.182, 0.182, 2.018, 2.904), 0.068), -0.036));
    m.scope("handle", () => { f.rod("clip", [-0.075, 1.95, -0.285], [-0.075, 1.945, -0.19], 0.012, 5); f.box("clip", -0.075, -0.026, 1.93, 1.97, -0.297, -0.273); f.box("clip", -0.04, -0.026, 1.8, 1.83, -0.29, -0.262); });
  });
  if (!hood) {
    m.scope("folded step", () => { f.box("ledge", -0.13, -0.045, 1.232, 1.248, -0.365, 0.365); f.box("ledge", -0.06, -0.045, 1.17, 1.232, -0.22, 0.22); });
    return;
  }
  m.scope("bridge plate", () => {
    f.bar("ledge", -0.06, -0.034, [[-0.27, 1.275], [0.27, 1.275], [0.27, 1.43], [-0.27, 1.43]]);
    for (const l of [-0.14, 0, 0.14]) f.box("clip", -0.085, -0.06, 1.28, 1.36, l - 0.02, l + 0.02);
  });
  m.scope("gangway hood", () => {
    const outer = rounded(rect(-0.485, 0.485, 1.06, 3.215), 0.15, 3), inner = rounded(rect(-0.415, 0.415, 1.13, 3.145), 0.09, 3);
    frame(f, "hood", outer, inner, -0.23, 0.03, -0.046, "canvas");
    // a thin bright rail round its mouth, the clips that hold it and the two inner handles
    const rail = rounded(rect(-0.463, 0.463, 1.082, 3.193), 0.13, 2);
    m.scope("rail", () => frame(f, "fitting", rail, rounded(rect(-0.447, 0.447, 1.098, 3.177), 0.115, 2), -0.24, -0.229, -0.229));
    for (const k of [-1, 1]) {
      m.scope("clips", () => { for (const y of [1.35, 1.75, 2.25, 2.72]) f.box("clip", -0.2, -0.17, y, y + 0.035, ...pair(k, 0.484, 0.505)); });
      m.scope("handles", () => f.box("clip", -0.2, -0.17, 2.45, 2.66, ...pair(k, 0.385, 0.416)));
      m.scope("eyes", () => { f.bar("fitting", -0.1, -0.07, [[k * 0.2 - 0.055, 3.21], [k * 0.2 + 0.055, 3.21], [k * 0.2 + 0.035, 3.31], [k * 0.2 - 0.035, 3.31]]); f.bar("gasket", -0.104, -0.099, disc(8, 0.02, k * 0.2, 3.27)); });
    }
  });
}
/** Two laterals mirrored to the viewer's side k, ascending. */
const pair = (k: number, a: number, b: number): [number, number] => (k > 0 ? [a, b] : [-b, -a]);

function lamps(f: EndFrame, n: CabNose): void {
  const m = f.m;
  for (const k of [-1, 1]) {
    m.scope("headlight", () => { for (const [mat, r, p] of [["fitting", 0.094, 0.006], ["lampWhite", 0.074, 0.01]] as const) onPlate(n, mat, k * 0.833, 3.005, fan(ngon(12, r, 0, 0, 0)), p); });
    m.scope("tail lamp", () => {
      const [l, y] = [k * 1.045, 1.408];
      f.bar("yellow", 0.005, 0.17, disc(12, 0.135, l, y));
      flat(f, "gasket", disc(10, 0.082, l, y), 0.001);
      f.bar("lampRed", -0.055, 0.003, disc(8, 0.05, l, y), disc(8, 0.068, l, y));
      for (const s of [-1, 1]) f.box("yellow", -0.015, 0.004, y - 0.012, y + 0.012, ...pair(s, 0.078, 0.16).map((v) => v + l) as [number, number]);
      m.scope("shade", () => { f.box("yellow", -0.03, 0.2, 1.594, 1.61, l - 0.13, l + 0.13); f.box("yellow", 0.03, 0.17, 1.56, 1.594, l - 0.02, l + 0.02); });
    });
    m.scope("lamp iron", () => { f.box("fitting", 0.04, 0.16, 1.66, 1.7, l0(k) - 0.055, l0(k) + 0.055); f.box("fitting", 0.075, 0.095, 1.7, 1.838, l0(k) - 0.024, l0(k) + 0.024); });
  }
}
/** A convex ring as loose triangles. */
const fan = (r: Ring): Pt[] => r.slice(1, -1).flatMap((p, i): Pt[] => [r[0]!, p, r[i + 2]!]);
const l0 = (k: number): number => k * 1.05;

/** Loose triangles (across, up) laid on the plate standing at (lat, y) of the nose. */
function onPlate(n: CabNose, mat: string, lat: number, y: number, tris: ReadonlyArray<readonly [number, number]>, proud: number): void {
  const q = n.frameAt(lat, y);
  n.m.facets(mat, tris.map(([a, b]): P3 => [q.p[0] + q.n[0] * proud + q.t[0] * a + q.b[0] * b, q.p[1] + q.n[1] * proud + q.t[1] * a + q.b[1] * b, q.p[2] + q.n[2] * proud + q.t[2] * a + q.b[2] * b]), q.n);
}

function fittings(f: EndFrame, n: CabNose): void {
  const m = f.m;
  m.scope("number plate", () => {
    n.plate("plateWhite", -0.838, 2.786, rect(-0.238, 0.238, -0.052, 0.052), 0.012, 0.03);
    onPlate(n, "plateRed", -0.838, 2.786, strokeText(DR1000_NUMBER, -0.204, -0.032, 0.064, 0.038, 0.0145, false, 0.0125), 0.0155);
  });
  m.scope("wiper", () => {
    const d = (l: number): number => 0.15 * (l / 1.145) ** 2;
    f.bar("gasket", -0.05, 0.08, disc(8, 0.026, 0.8, 1.945));
    for (const o of [0, 0.03]) f.rod("fitting", [d(0.8) - 0.055, 1.945 + o, 0.8 + o * 0.5], [d(0.56) - 0.055, 2.27 + o, 0.58 + o * 0.5], 0.007, 4, false);
    f.rod("gasket", [d(0.56) - 0.03, 2.08, 0.62], [d(0.56) - 0.03, 2.56, 0.54], 0.011, 4);
    f.bar("gasket", -0.02, 0.11, disc(6, 0.018, 0.95, 1.94));
  });
  for (const k of [-1, 1]) {
    m.scope("grab rails", () => {
      for (const y of [1.845, 1.46]) {
        // a bar standing off the face, its legs falling back to a lower foot
        f.rod("orange", [-0.05, y, k * 0.52], [-0.05, y, k * 0.69], 0.01, 4);
        for (const l of [0.52, 0.69]) f.rod("orange", [-0.05, y, k * l], [0.06, y - 0.12, k * (l - 0.02)], 0.009, 3, false);
      }
    });
    m.scope("voltage labels", () => {
      const strip = (mat: string, l: number, w: number, ys: number[], proud: number): void => { for (let i = 0; i + 1 < ys.length; i++) { const [a, b] = [ys[i]!, ys[i + 1]!]; n.decal(mat, [[l - w, a], [l + w, a], [l + w, b], [l - w, a], [l + w, b], [l - w, b]], proud); } };
      strip("yellow", k * 0.35, 0.055, [3.262, 3.3, 3.36, 3.405], 0.007);
      n.decal("plateRed", [[k * 0.35 - 0.022, 3.33], [k * 0.35 + 0.002, 3.324], [k * 0.35 + 0.018, 3.358], [k * 0.35 - 0.018, 3.302], [k * 0.35 + 0.024, 3.336], [k * 0.35 - 0.002, 3.342]], 0.011);
      strip("plateRed", k * 0.35, 0.035, [3.274, 3.284], 0.011);
    });
  }
  m.scope("hatch", () => {
    const ring = rect(-0.866, -0.709, 1.234, 1.424), dd = 0.045;
    f.bar("yellow", dd, dd + 0.08, ring);
    frame(f, "orange", ring, rect(-0.848, -0.727, 1.252, 1.406), dd - 0.012, dd + 0.001, dd + 0.001);
  });
  m.scope("maker's plate", () => {
    const o: Pt[] = [[-0.118, 0], [-0.085, -0.016], [-0.045, -0.02], [0, -0.034], [0.045, -0.02], [0.085, -0.016], [0.118, 0], [0.085, 0.016], [0.045, 0.02], [0, 0.034], [-0.045, 0.02], [-0.085, 0.016]];
    n.plate("mask", 0.745, 1.276, o, 0.01, 0.03);
    onPlate(n, "clip", 0.745, 1.276, [[-0.07, -0.004], [0.07, -0.004], [0.07, 0.005], [-0.07, -0.004], [0.07, 0.005], [-0.07, 0.005]], 0.0125);
  });
}

function hoses(f: EndFrame): void {
  const m = f.m;
  const run = (mat: string, pts: P3[], r: number, n = 5): void => { for (let i = 0; i + 1 < pts.length; i++) f.rod(mat, pts[i]!, pts[i + 1]!, r, n, r > 0.02 || i === 0 || i + 2 === pts.length); };
  m.scope("jumper cables", () => {
    for (const l of [0.8, 1.02]) {
      f.box("jumper", -0.02, 0.12, 1.02, 1.15, l - 0.055, l + 0.055);
      f.rod("jumper", [-0.05, 1.115, l], [-0.1, 1.0, l], 0.062, 7);
      f.rod("jumper", [-0.1, 1.0, l], [-0.115, 0.87, l], 0.042, 6);
      run("hose", [[-0.115, 0.89, l], [-0.13, 0.4, l - 0.02], [-0.11, 0.23, l + 0.04], [-0.07, 0.24, l + 0.12], [-0.02, 0.44, l + 0.13], [0.12, 0.93, l + 0.07]], 0.027);
    }
    f.rod("jumper", [0.06, 1.23, 1.215], [0.06, 1.05, 1.24], 0.038, 7);
    f.box("jumper", 0.08, 0.2, 1.17, 1.25, 1.16, 1.24);
    run("hose", [[0.06, 1.06, 1.24], [0.04, 0.72, 1.255], [0.05, 0.47, 1.23], [0.09, 0.42, 1.19], [0.14, 0.55, 1.16], [0.18, 0.86, 1.15]], 0.017, 4);
  });
  m.scope("brake hoses", () => {
    run("hose", [[0.05, 0.86, -0.47], [-0.07, 0.76, -0.47], [-0.11, 0.5, -0.47], [-0.12, 0.33, -0.37], [-0.12, 0.27, -0.16]], 0.027);
    f.box("jumper", -0.15, -0.09, 0.23, 0.29, -0.2, -0.06);
    for (const [l, y, mat] of [[0.5, 0.86, "plateRed"], [0.56, 0.76, "clip"]] as const) {
      f.rod(mat, [0.02, y + 0.06, l + 0.05], [-0.07, y - 0.05, l - 0.03], 0.03, 6);
      run("hose", [[-0.07, y - 0.05, l - 0.03], [-0.12, y - 0.24, l - 0.16], [-0.14, 0.37, l - 0.3], [-0.14, 0.29, l - 0.52]], 0.024);
    }
  });
}

/** The plough's plan by the run w along it from the middle: [w, lat, d], its lower and its upper edge. */
const PLOUGH: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [0, 0, 0.06, 0.1, 0.49], [0.9, 0.9, 0.09, 0.1, 0.49], [1.0, 0.99, 0.13, 0.105, 0.5], [1.146, 1.12, 0.2, 0.115, 0.58], [1.232, 1.18, 0.265, 0.12, 0.7], [1.318, 1.23, 0.34, 0.13, 0.94],
  [1.53, 1.25, 0.55, 0.23, 0.94], [1.68, 1.25, 0.7, 0.37, 0.94], [1.76, 1.25, 0.78, 0.55, 0.94], [1.86, 1.25, 0.88, 0.92, 0.94],
];
/** A convex ring cut to a <= w - 0.7 (y - 0.1) <= b: the stripes lean along that line. */
function stripe(ring: Pt[], a: number, b: number): Pt[] {
  let out = ring;
  for (const [h, sg] of [[a, 1], [b, -1]] as const) {
    const g = (p: Pt): number => sg * (p[0] - 0.7 * (p[1] - 0.1) - h);
    const cut: Pt[] = [];
    out.forEach((p, i) => {
      const q = out[(i + 1) % out.length]!, gp = g(p), gq = g(q);
      if (gp >= 0) cut.push(p);
      if (gp >= 0 !== gq >= 0) { const t = gp / (gp - gq); cut.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    out = cut;
  }
  return out;
}
function plough(f: EndFrame): void {
  const BANDS: ReadonlyArray<readonly [number, number, string]> = [[-2, 0.02, "yellow"], [0.02, 0.38, "plough"], [0.38, 0.65, "yellow"], [0.65, 0.91, "plough"], [0.91, 1.17, "yellow"], [1.17, 3, "plough"]];
  for (const k of [-1, 1])
    for (let i = 0; i + 1 < PLOUGH.length; i++) {
      const a = PLOUGH[i]!, b = PLOUGH[i + 1]!, L = b[0] - a[0];
      // across the strip's outward normal, in (d, lat)
      const nl = b[2] - a[2], nd = a[1] - b[1], len = Math.hypot(nl, nd);
      const at = (w: number, y: number, back: number): P3 => { const t = (w - a[0]) / L; return f.p(a[2] + (b[2] - a[2]) * t - (nd / len) * back, y, k * (a[1] + (b[1] - a[1]) * t - (nl / len) * back)); };
      const n: P3 = [-f.e * nd, 0, -f.e * k * nl];
      const cell: Pt[] = [[a[0], a[3]], [b[0], b[3]], [b[0], b[4]], [a[0], a[4]]];
      for (const [u, v, mat] of BANDS) {
        const c = stripe(cell, u, v);
        const tris: P3[] = [];
        for (let j = 1; j + 1 < c.length; j++) for (const q of [c[0]!, c[j]!, c[j + 1]!]) tris.push(at(q[0], q[1], 0));
        if (tris.length) f.m.facets(mat, tris, n);
      }
      const q = (p: P3, r: P3, s: P3, t: P3, nn: P3): void => f.m.facets("plough", [p, r, s, p, s, t], nn);
      q(at(a[0], a[3], 0.03), at(b[0], b[3], 0.03), at(b[0], b[4], 0.03), at(a[0], a[4], 0.03), [-n[0], 0, -n[2]]);
      q(at(a[0], a[3], 0), at(b[0], b[3], 0), at(b[0], b[3], 0.03), at(a[0], a[3], 0.03), [-f.e * (b[3] - a[3]), -Math.abs(b[2] - a[2]) - 1e-3, 0]);
      q(at(a[0], a[4], 0), at(b[0], b[4], 0), at(b[0], b[4], 0.03), at(a[0], a[4], 0.03), [0, 1, 0]);
    }
}

/** What closes the face below: the floor behind its foot, the recess over the coupler, the gear under it. */
function below(f: EndFrame, n: CabNose): void {
  const m = f.m, y = DR1000_FOOT;
  m.scope("floor", () => {
    for (const k of [-1, 1]) {
      const ring = [0, 0.5, 1, 4 / 3, 5 / 3, 2, 3, 4].map((u) => n.at(k * u, y).p);
      // the cut's edge on the facet between the first two
      const t = 0.46 / Math.abs(ring[1]![2]), [r0, r1] = [ring[0]!, ring[1]!];
      ring[0] = [r0[0] + (r1[0] - r0[0]) * t, y, r1[2] * t];
      const inner = f.p(DR1000_JOIN, y, k * 0.46);
      const tris: P3[] = [];
      for (let i = 0; i + 1 < ring.length; i++) tris.push(inner, ring[i]!, ring[i + 1]!);
      m.facets("underGear", tris, [0, -1, 0]);
      f.box("underGear", 0.03, 0.4, y, CUT + 0.02, ...pair(k, 0.46, 0.475));
    }
    f.box("underGear", 0.36, 0.42, 0.75, CUT + 0.02, -0.474, 0.474);
    f.box("underGear", -0.02, 0.4, CUT - 0.002, CUT + 0.02, -0.459, 0.459);
  });
  m.scope("equipment", () => {
    f.box("underGear", 0.42, 0.5, 0.3, 0.955, -1.12, 1.12);
    f.box("underGear", 0.05, 0.42, 0.66, 0.74, -0.45, 0.62);
    for (const k of [-1, 1]) {
      f.box("underGear", 0.1, 0.42, 0.66, 0.955, ...pair(k, 0.47, 0.53));
      for (const [i, l] of [0.73, 0.94].entries()) if (k < 0 || i > 1) { f.box("underGear", 0.13, 0.42, 0.72, 0.955, -l - 0.07, -l + 0.07); f.bar("jumper", 0.1, 0.14, disc(10, 0.085, -l, 0.81)); f.bar("fitting", 0.094, 0.101, disc(10, 0.06, -l, 0.81)); }
      // the brackets that carry the plough
      f.box("underGear", 0.12, 0.44, 0.38, 0.46, k * 0.55 - 0.03, k * 0.55 + 0.03);
      f.box("underGear", 0.4, 0.46, 0.38, 0.8, k * 0.55 - 0.03, k * 0.55 + 0.03);
    }
  });
}

function coupler(f: EndFrame, over: number): void {
  const m = f.m, y = 0.89, face = DR1000_TIP - over;
  m.scope("draw bar", () => { f.box("underGear", face + 0.3, 1.0, y - 0.075, y + 0.075, -0.08, 0.08); f.box("underGear", 0.02, 0.06, y - 0.15, y + 0.15, -0.21, 0.21); });
  m.scope("head", () => {
    // the guard arm on the viewer's right, the knuckle on its pin on the left
    f.bar("knuckle", face + 0.06, face + 0.3, [[-0.15, y - 0.13], [0.17, y - 0.13], [0.17, y + 0.13], [-0.15, y + 0.13]], [[-0.08, y - 0.1], [0.08, y - 0.1], [0.08, y + 0.1], [-0.08, y + 0.1]]);
    f.bar("knuckle", face + 0.0, face + 0.1, [[0.1, y - 0.12], [0.2, y - 0.12], [0.2, y + 0.12], [0.1, y + 0.12]], [[0.03, y - 0.13], [0.17, y - 0.13], [0.17, y + 0.13], [0.03, y + 0.13]]);
    const pin = (r: number): P3[] => ngon(8, r, Math.PI / 8, 0, 0).map(([a, b]) => f.p(face + 0.075 + a, y - 0.17, -0.12 + b));
    m.slab("knuckle", pin(0.075), [0, 0.34, 0]);
    f.box("knuckle", face + 0.02, face + 0.1, y - 0.11, y + 0.11, -0.12, 0.0);
  });
}

/** One whole end: +1 the +X end (bare door), -1 the -X end (gangway hood). */
export function dr1000End(m: MeshBuilder, e: number, over: number): void {
  const f = new EndFrame(m, e, DR1000_TIP), n = new CabNose(m, dr1000Nose(e));
  m.scope("skin", () => n.draw());
  m.scope("gangway door", () => gangway(f));
  m.scope("lamps", () => lamps(f, n));
  m.scope("fittings", () => fittings(f, n));
  m.scope("horn", () => {
    f.bar("ledge", 0.3, 0.44, rect(-0.02, 0.1, 3.44, 3.52));
    f.rod("jumper", [0.36, 3.55, 0.3], [0.36, 3.55, -0.03], 0.017, 5);
    f.rod("jumper", [0.36, 3.55, 0.0], [0.3, 3.57, -0.1], 0.035, 7);
  });
  m.scope("below the face", () => below(f, n));
  m.scope("plough", () => plough(f));
  m.scope("coupler", () => coupler(f, over));
  m.scope("hoses", () => hoses(f));
}
