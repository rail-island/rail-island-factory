// The cab end of the CD 470 motor car (emu470.ts), read from the photographs listed in
// assets/cd-470/SOURCES.md. The cameras of three of them (470 001 in Ostrava-Svinov, 470 004 at
// Praha-Radotin and withdrawn in Ceska Trebova) were solved together from 40 points of the face and
// 35 along the side, about 2 px rms. Metres: d behind the buffer faces, lat from the centre line
// (viewer's right positive), y over the rail (drawn a hand higher above the waist, where the kept
// 4.1 m roof of the vlakosimdb section stands over the measured one):
//   flat face lat +-0.98, folded at y 1.83 (d 0.34), leaning back to d 0.53 at y 3.5 above the fold and
//   under itself to d 0.42 at y 1.30 below it; the corners sweep back 0.26 m to the 1.5 m sides
//   windscreen frame lat +-0.97, y 2.45..3.54, two panes and a thin pillar; sill bar y 2.24
//   yellow field y 1.41..2.24; lamps r 0.13 at lat 1.15, y 2.03 and 1.67, sunk in pockets 0.36 x 0.30 m
//   headlamp housing 0.52 x 0.23 m at y 3.69, its two lamps 0.23 m apart
//   buffer plates lat 0.51..1.26, y 0.93..1.25; plough halves lat 0.27..1.30, y 0.28..0.88, cut off below
//   lat 0.88, their lower 0.16 m yellow

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, inRoundRect, NOSE_HOLE, type NoseLayer, type NoseSpec, type Pt } from "./cabNose.ts";
import { EndFrame } from "./mdmotCab.ts";
import { strokeText } from "./strokeFont.ts";

/** Where the cab's moulding meets the body, d; its foot; the yellow field's edges. */
export const JOIN_470 = 0.72, FOOT_470 = 0.95;
export const FIELD_470: Pt = [1.41, 2.24];
const SEAM = 0.98;
/** Half width by height: the body's section. */
const HALF: Pt[] = [[FOOT_470, 1.5], [3.3, 1.5], [3.78, 1.4], [3.88, 1.3], [3.98, 1.1], [4.05, 0.75], [4.1, 0.3]];
const PROFILE: Pt[] = [[FOOT_470, 0.455], [1.3, 0.42], [1.83, 0.34], [2.24, 0.345], [2.45, 0.37], [3.54, 0.53], [3.78, 0.575], [3.88, 0.605], [3.98, 0.645], [4.05, 0.68], [4.1, 0.715]];
const LAMPS: Array<{ y: number; lens: string; name: string }> = [{ y: 2.03, lens: "lampWhite", name: "upper" }, { y: 1.67, lens: "lampClear", name: "lower" }];
const LAMP_LAT = 1.165, TOP_Y = 3.69;
/** The recess for the buffers under the face: half its width, its head. */
const RECESS: Pt = [1.2, 1.29];

const at = (t: Pt[], y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) if (y <= t[i]![0]) return t[i - 1]![1] + ((y - t[i - 1]![0]) / (t[i]![0] - t[i - 1]![0])) * (t[i]![1] - t[i - 1]![1]);
  return t[t.length - 1]![1];
};
/** The corner in plan, by the distance t from the side: a flat cheek from the seam, then a tight round edge. */
const cheek = (t: number): number => (t >= 0.52 ? 0 : t >= 0.14 ? (0.52 - t) * 0.32 : 0.1216 + (1 - Math.sqrt(1 - ((0.14 - t) / 0.14) ** 2)) * 0.14);

const pocket = (lat: number, y: number, yc: number, g: number): boolean => inRoundRect(Math.abs(lat), y, 1.18, yc, 0.18 + g, 0.15 + g, 0.05 + g);
const SCREEN = { y0: 2.45, y1: 3.54, bar: 0.075 };
const screenHalf = (y: number): number => 0.985 - ((y - SCREEN.y0) / (SCREEN.y1 - SCREEN.y0)) * 0.03;

function layers(): NoseLayer[] {
  const { y0, y1, bar } = SCREEN;
  return [
    { mat: "yellow", name: "yellow field", where: { y: [FIELD_470[0], FIELD_470[1]] }, inside: (q) => q.y >= FIELD_470[0] && q.y <= FIELD_470[1] },
    { mat: NOSE_HOLE, name: "buffer recess", where: { face: true, y: [FOOT_470, RECESS[1]] }, inside: (q) => Math.abs(q.lat) <= RECESS[0] && q.y <= RECESS[1] },
    ...[-1, 1].map((k): NoseLayer => ({
      mat: "glass", name: `window ${k < 0 ? 1 : 2}`, where: { face: true, y: [y0, y1] },
      inside: (q) => q.lat * k >= 0.02 && q.lat * k <= screenHalf(q.y) - bar + 0.004 && q.y >= y0 + bar - 0.004 && q.y <= y1 - bar + 0.004,
    })),
    ...LAMPS.map((l): NoseLayer => ({ mat: NOSE_HOLE, name: `lamp pocket ${l.name}`, where: { face: true, y: [l.y - 0.16, l.y + 0.16] }, inside: (q) => pocket(q.lat, q.y, l.y, 0) })),
    { mat: NOSE_HOLE, name: "headlamp pocket", where: { face: true, y: [TOP_Y - 0.13, TOP_Y + 0.13] }, inside: (q) => inRoundRect(q.lat, q.y, 0, TOP_Y, 0.26, 0.115, 0.07) },
  ];
}

/** The cab's moulding: the folded face and its corners, back to the body; `tip` the model x of the buffer faces. */
export function noseSpec470(tip: number): NoseSpec {
  return {
    e: 1, xTip: tip, dJoin: JOIN_470, dSide: JOIN_470, profile: PROFILE, half: HALF,
    corner: [[FOOT_470, 1.5 - SEAM], [4.1, 1.5 - SEAM]], cornerDepth: [[FOOT_470, 0.26], [4.1, 0.26]],
    // the corner flattens out over the shoulders, where the roof's front edge is a plain arc
    reshape: (lat, y) => {
      const hw = at(HALF, y);
      const k = y < 3.2 ? 1 : Math.max(0.05, 1 - (y - 3.2) / 0.8);
      return Math.min(at(PROFILE, y) + cheek(hw - lat) * k, JOIN_470 - 0.004);
    },
    rows: [...new Set([...HALF, ...PROFILE].map((p) => p[0]))].sort((a, b) => a - b),
    base: "green", layers: layers(), cols: [2, 4, 1, 1], tolerance: 0.018, capTop: "green", noBottomCap: true,
  };
}

const roundBox = (l0: number, l1: number, y0: number, y1: number, r: number, n = 2): Ring => {
  const c: Array<[number, number, number]> = [[l1 - r, y0 + r, -Math.PI / 2], [l1 - r, y1 - r, 0], [l0 + r, y1 - r, Math.PI / 2], [l0 + r, y0 + r, Math.PI]];
  return c.flatMap(([x, y, a]) => Array.from({ length: n + 1 }, (_, k): [number, number] => [x + r * Math.cos(a + (k / n) * (Math.PI / 2)), y + r * Math.sin(a + (k / n) * (Math.PI / 2))]));
};

/** A strip on the face between two points (lat, y), w wide. */
function strip(n: CabNose, mat: string, a: Pt, b: Pt, w: number, proud: number, pieces = 1): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = (-(b[1] - a[1]) / len) * (w / 2), ny = ((b[0] - a[0]) / len) * (w / 2);
  const q = (t: number, s: number): Pt => [a[0] + (b[0] - a[0]) * t + s * nx, a[1] + (b[1] - a[1]) * t + s * ny];
  const tris: Pt[] = [];
  for (let i = 0; i < pieces; i++) {
    const t = i / pieces, u = (i + 1) / pieces;
    tris.push(q(t, -1), q(u, -1), q(u, 1), q(t, -1), q(u, 1), q(t, 1));
  }
  n.decal(mat, tris, proud);
}

/** A pocket's walls and floor behind a hole in the skin of the same outline (lat, y). */
function lining(f: EndFrame, n: CabNose, outline: Ring, floor: number, wall: string, back: string): void {
  const cx = outline.reduce((s, p) => s + p[0], 0) / outline.length, cy = outline.reduce((s, p) => s + p[1], 0) / outline.length;
  const rim = outline.map(([l, y]): Vec3 => { const p = n.at(n.uAt(l, y), y).p; return [p[0] - 0.001, p[1], p[2]]; });
  const foot = outline.map(([l, y]): Vec3 => f.p(floor, y, l));
  m4(f.m, back, foot);
  outline.forEach((p, i) => {
    const j = (i + 1) % outline.length, q = outline[j]!;
    f.m.facets(wall, [rim[i]!, rim[j]!, foot[j]!, rim[i]!, foot[j]!, foot[i]!], [0, cy - (p[1] + q[1]) / 2, (p[0] + q[0]) / 2 - cx]);
  });
}
/** A flat polygon facing +X. */
function m4(m: MeshBuilder, mat: string, pts: Vec3[]): void {
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, tris, [1, 0, 0]);
}

/** A round lamp in its pocket: a black bezel on its barrel and the lens. */
function lamp(f: EndFrame, lens: string, lat: number, y: number, r: number, front: number, back: number): void {
  f.m.scope("bezel", () => f.bar("cabBlack", front, back, ngon(14, r, Math.PI / 14, lat, y)));
  f.m.scope("lens", () => f.bar(lens, front - 0.012, front + 0.01, ngon(12, r * 0.7, Math.PI / 12, lat, y), ngon(12, r * 0.8, Math.PI / 12, lat, y)));
}

/** The whole cab end; `tip` the model x of the buffer faces. */
export function cab470(m: MeshBuilder, tip: number, number: string): void {
  const f = new EndFrame(m, 1, tip);
  const n = new CabNose(m, noseSpec470(tip));
  m.scope("mask", () => n.draw());
  m.scope("windscreen", () => {
    const { y0, y1, bar } = SCREEN, h = bar / 2, a = screenHalf(y0) - h, b = screenHalf(y1) - h;
    m.scope("frame", () => {
      strip(n, "screenFrame", [-a - h, y0 + h], [a + h, y0 + h], bar, 0.012, 2);
      strip(n, "screenFrame", [-b - h, y1 - h], [b + h, y1 - h], bar, 0.012, 2);
      for (const k of [-1, 1]) strip(n, "screenFrame", [k * a, y0 + bar], [k * b, y1 - bar], bar, 0.012);
      strip(n, "screenFrame", [0, y0 + bar], [0, y1 - bar], 0.04, 0.012);
    });
    m.scope("wipers", () => {
      for (const l of [-0.48, 0.51]) {
        const p = (lat: number, y: number, out: number): Vec3 => { const q = n.at(n.uAt(lat, y), y).p; return [q[0] + out, q[1], q[2]]; };
        m.rod("cabBlack", p(l, 2.42, 0), p(l, 2.42, 0.05), 0.03, 6);
        for (const o of [-0.012, 0.02]) m.rod("cabBlack", p(l + o, 2.42, 0.045), p(l + o + 0.3, 2.98, 0.035), 0.008, 4);
        m.rod("cabBlack", p(l + 0.26, 3.34, 0.03), p(l + 0.37, 2.6, 0.03), 0.013, 4);
      }
    });
  });
  m.scope("seams", () => {
    // the face's panel joints against the corner mouldings, and the flap under the windscreen
    for (const k of [-1, 1]) {
      strip(n, "seamGreen", [k * SEAM, 2.27], [k * SEAM, 2.45], 0.012, 0.003);
      strip(n, "seamGreen", [k * SEAM, 2.45], [k * SEAM, 3.54], 0.012, 0.003);
      strip(n, "seamGreen", [k * SEAM, 3.54], [k * SEAM, 3.96], 0.012, 0.003, 3);
      strip(n, "seamYellow", [k * SEAM, 1.42], [k * SEAM, 1.83], 0.012, 0.003);
      strip(n, "seamYellow", [k * SEAM, 1.83], [k * SEAM, 2.23], 0.012, 0.003);
      strip(n, "seamGreen", [k * SEAM, 1.31], [k * SEAM, 1.4], 0.012, 0.003);
      strip(n, "seamGreen", [k * 0.1, 2.29], [k * 0.1, 2.41], 0.01, 0.003);
    }
    strip(n, "seamGreen", [-0.1, 2.41], [0.1, 2.41], 0.01, 0.003);
  });
  m.scope("top lamp", () => {
    lining(f, n, roundBox(-0.265, 0.265, TOP_Y - 0.12, TOP_Y + 0.12, 0.074, 3), 0.68, "cabBlack", "cabBlack");
    for (const k of [-1, 1]) m.scope(k < 0 ? "left" : "right", () => lamp(f, "lampWhite", k * 0.115, TOP_Y, 0.1, 0.6, 0.675));
  });
  m.scope("lamps", () => {
    for (const k of [-1, 1]) m.scope(k < 0 ? "right" : "left", () => { // the car's own right is the viewer's left
      for (const l of LAMPS) m.scope(l.name, () => {
        const [a, b] = k < 0 ? [-1.374, -0.986] : [0.986, 1.374];
        m.scope("housing", () => lining(f, n, roundBox(a!, b!, l.y - 0.164, l.y + 0.164, 0.058), 0.6, "pocketYellow", "cabBlack"));
        lamp(f, l.lens, k * LAMP_LAT, l.y, 0.14, 0.455, 0.595);
        // the tail lamp's glass is clear as well, with the red bulb behind it
        if (l.name === "lower") m.scope("bulb", () => f.bar("lampRed", 0.439, 0.4425, ngon(10, 0.062, Math.PI / 10, k * LAMP_LAT, l.y)));
      });
    });
  });
  m.scope("sill bar", () => { f.rod("cabBlack", [0.325, 2.262, -0.93], [0.325, 2.262, 0.93], 0.014, 5); for (const l of [-0.9, 0, 0.9]) f.box("cabBlack", 0.32, 0.36, 2.255, 2.27, l - 0.015, l + 0.015); });
  m.scope("sockets", () => { for (const k of [-1, 1]) { f.box("pocketYellow", 0.31, 0.37, 1.745, 1.8, k * 0.89 - 0.032, k * 0.89 + 0.032); } });
  m.scope("running number", () => n.decal("letteringDark", strokeText(number.replace(" ", ""), -0.845, 1.905, 0.1, 0.052, 0.015, false, 0.015), 0.004));
  m.scope("headstock", () => {
    f.box("underframe", 0.61, JOIN_470 - 0.004, 0.86, 1.3, -1.21, 1.21);
    f.box("underframe", 0.44, 0.61, 1.282, 1.299, -1.21, 1.21);
    f.box("lip", 0.2, 0.6, 1.262, 1.283, -1.0, 1.0);
    for (const k of [-1, 1]) {
      f.box("green", 0.53, 0.61, FOOT_470 + 0.003, 1.283, k * 1.206 - 0.006, k * 1.206 + 0.006);
      // the corner's foot, closed from below
      const us = [1.5, 1.625, 1.75, 1.875, 2].map((u) => k * u);
      const ring: Vec3[] = [...us.map((u) => n.at(u, FOOT_470).p), f.p(JOIN_470, FOOT_470, k * 1.5), f.p(JOIN_470, FOOT_470, k * 1.2)];
      const tris: Vec3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) tris.push(ring[0]!, ring[i]!, ring[i + 1]!);
      m.facets("green", tris, [0, -1, 0]);
    }
    f.box("underframe", 0.62, 1.7, 0.72, 0.89, -1.22, 1.22);
    // ribs and brackets behind the coupling
    for (const l of [-0.34, 0.34]) f.box("underframe", 0.5, 0.62, 0.92, 1.25, l - 0.03, l + 0.03);
  });
  m.scope("buffers", () => m.scope("buffers", () => {
    for (const k of [-1, 1]) m.scope(k < 0 ? "right" : "left", () => {
      const [a, b] = k < 0 ? [-1.26, -0.51] : [0.51, 1.26];
      m.scope("head", () => f.bar("bufferPlate", 0, 0.045, roundBox(a!, b!, 0.93, 1.25, 0.045)));
      f.bar("underframe", 0.045, 0.16, roundBox(k * 0.885 - 0.26, k * 0.885 + 0.26, 0.98, 1.2, 0.04, 1), roundBox(k * 0.885 - 0.14, k * 0.885 + 0.14, 0.97, 1.21, 0.04, 1));
      f.bar("couplingSteel", 0.16, 0.4, ngon(10, 0.105, 0, k * 0.885, 1.09));
      f.bar("underframe", 0.4, 0.615, ngon(10, 0.15, 0, k * 0.885, 1.09));
    });
  }));
  m.scope("coupling", () => coupling(f));
  m.scope("plough", () => plough(f));
}

/** The hook with its screw coupling, and two hoses each side reaching down before the plough. */
function coupling(f: EndFrame): void {
  const S = "couplingSteel";
  f.box("underframe", 0.55, 0.62, 0.96, 1.22, -0.17, 0.17);
  f.box(S, 0.3, 0.56, 1.04, 1.13, -0.04, 0.04);
  f.gusset(S, [[0.18, 1.03], [0.18, 1.17], [0.25, 1.2], [0.33, 1.13], [0.33, 1.04]], -0.035, 0.035);
  for (const l of [-0.075, 0.075]) f.rod(S, [0.24, 1.1, l], [0.34, 0.74, l], 0.022, 5);
  f.rod(S, [0.24, 1.1, -0.1], [0.24, 1.1, 0.1], 0.04, 6);
  f.rod(S, [0.34, 0.74, -0.11], [0.34, 0.74, 0.11], 0.034, 6);
  f.rod(S, [0.34, 0.74, 0], [0.36, 0.52, 0], 0.028, 5);
  f.box(S, 0.34, 0.38, 0.46, 0.55, -0.06, 0.06);
  for (const k of [-1, 1]) {
    f.rod("ploughOlive", [0.5, 0.93, k * 0.34], [0.5, 0.93, k * 0.66], 0.03, 5);
    for (const l of [0.4, 0.57]) {
      f.box("ploughOlive", 0.46, 0.62, 0.9, 0.98, k * l - 0.035, k * l + 0.035);
      f.pipe("rubber", [[0.48, 0.92, k * l], [0.38, 0.86, k * l], [0.33, 0.7, k * l], [0.38, 0.5, k * (l - 0.02)], [0.52, 0.42, k * (l - 0.09)]], 0.03, 5);
    }
  }
}

/** The plough: two plates hung from the headstock, their outer corners cut away, a yellow edge below, side plates running back. */
function plough(f: EndFrame): void {
  const d = (y: number): number => 0.62 + (0.88 - y) * 0.13;
  for (const k of [-1, 1]) f.m.scope(k < 0 ? "right" : "left", () => {
    const plate = (mat: string, ring: Ring): void => f.m.slab(mat, ring.map(([l, y]) => f.p(d(y), y, k * l)), [-0.025, 0, 0]);
    plate("ploughOlive", [[0.27, 0.88], [1.3, 0.88], [1.3, 0.6], [1.09, 0.44], [0.27, 0.44]]);
    plate("ploughYellow", [[0.27, 0.439], [1.0885, 0.439], [0.88, 0.28], [0.27, 0.28]]);
    // the side plate back to the frame, the slanted lower edge folded back, and the stays behind
    f.gusset("ploughOlive", [[d(0.88) + 0.02, 0.88], [d(0.6) + 0.02, 0.6], [1.0, 0.62], [1.15, 0.88]], k * 1.275, k * 1.299);
    f.gusset("underframe", [[d(0.86) + 0.026, 0.86], [d(0.34) + 0.026, 0.34], [0.8, 0.34], [1.1, 0.86]], k * 0.5, k * 0.54);
    f.gusset("underframe", [[d(0.86) + 0.026, 0.86], [d(0.5) + 0.026, 0.5], [0.8, 0.5], [1.1, 0.86]], k * 1.04, k * 1.08);
    f.pipe("couplingSteel", [[0.6, 0.86, k * 1.2], [0.52, 0.8, k * 1.2], [0.52, 0.64, k * 1.12], [0.52, 0.6, k * 0.62], [d(0.6), 0.6, k * 0.58]], 0.014, 5);
    // the bracket plate behind the corner
    f.gusset("ploughGrey", [[0.74, 0.885], [0.79, 0.6], [1.12, 0.6], [1.2, 0.885]], k * 1.36, k * 1.4);
  });
}
