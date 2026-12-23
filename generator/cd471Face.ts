// The cab end of the CD 471 motor car and the 971 driving trailer (emu471.ts), read from the
// photographs listed in assets/cd-471/SOURCES.md. The cameras of seven of them were solved together
// from points along the sides and over the face, 1 to 3 px rms. Metres: d behind the tip of the
// face, lat from the centre line (viewer's right positive), y over the rail:
//   the face leans back from d 0.07 at y 1.6 to 0.39 at y 3.1 and 0.65 at y 3.74, then rounds over
//   into the roof: 0.82 at y 4.13, 1.25 at y 4.55, 1.7 at the crown; flat to lat 1.08, round corners
//   0.33 m wide and 0.31 m deep; the black joint to the body runs up the corners' back edge
//   windscreen, one pane: lat +-0.945, y 2.18..3.10 (units 001 to about 070), +-1.0, y 2.12..3.24 (later ones)
//   top lamp: a box lat +-0.155, y 3.42..3.74, or a ring r 0.17 at y 3.59; a mesh or slots at y 3.93..4.13
//   lamps r 0.125 at y 1.606, lat 0.44, 0.72 and 0.997; the later face's r 0.12 at y 1.65, lat 0.81 and 1.17
//   the face's lip at y 1.29, buffer plates lat 0.63..1.155, y 0.865..1.21, plough y 0.17..0.55 at d 0.45

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, inRoundRect, NOSE_HOLE, type NoseLayer, type NoseSpec, type Pt } from "./cabNose.ts";
import { EndFrame } from "./mdmotCab.ts";
import { emblem } from "./cd163.ts";
import { strokeText } from "./strokeFont.ts";

/** The body's half section above the floor over the bogies, [y, half width]. */
export const HALF_471: Pt[] = [[0.95, 1.41], [3.15, 1.41], [4.0, 1.25], [4.2, 1.19], [4.36, 1.1], [4.49, 0.95], [4.59, 0.7], [4.635, 0.35]];
/** Where the cab's moulding meets the body, d by height. */
export const JOIN_471: Pt[] = [[0.95, 0.81], [3.15, 0.81], [4.0, 1.16], [4.2, 1.33], [4.36, 1.48], [4.49, 1.62], [4.59, 1.76], [4.635, 1.92]];
const PROFILE: Pt[] = [
  [0.95, 0.15], [1.29, 0.12], [1.36, 0.085], [1.6, 0.07], [1.9, 0.095], [2.18, 0.158], [3.1, 0.393], [3.42, 0.523], [3.74, 0.65], [3.93, 0.72],
  [4.13, 0.815], [4.24, 0.885], [4.36, 0.98], [4.45, 1.08], [4.52, 1.185], [4.58, 1.33], [4.615, 1.5], [4.635, 1.72],
];
const LIP = 1.29;

/** How a livery paints the face; the later face has the taller windscreen, two lamps a side and the round top lamp. */
export interface FacePaint {
  later: boolean;
  /** The face's field between the corners and its height: the grey one of the older units, the light blue one of the later. */
  field: string;
  /** Bands over the corners and the cab's sides, bottom first (y0, y1, material), under the field. */
  bands: Array<[number, number, string]>;
  base: string;
  stripe?: string;
  number: string;
  emblem: string;
  /** "City" and "Elefant" over the windscreen. */
  wordmark?: [string, string];
  apron: string;
  skirt: string;
}

interface Screen { hx: number; y0: number; y1: number }
const screenOf = (later: boolean): Screen => (later ? { hx: 1.0, y0: 2.12, y1: 3.23 } : { hx: 0.945, y0: 2.18, y1: 3.1 });
interface Lamp { lat: number; red: boolean }
const lampsOf = (later: boolean): Lamp[] => (later ? [{ lat: 0.808, red: true }, { lat: 1.17, red: false }] : [{ lat: 0.44, red: false }, { lat: 0.72, red: false }, { lat: 0.997, red: true }]);
const lampY = (later: boolean): number => (later ? 1.65 : 1.606);
const TOP: Pt = [0, 3.585];

function layers(p: FacePaint): NoseLayer[] {
  const s = screenOf(p.later), hy = (s.y1 - s.y0) / 2, yc = (s.y0 + s.y1) / 2;
  const [f0, f1] = p.later ? [1.49, 4.2] : [2.05, 4.64];
  const edge = 1 + 1e-6;
  // the field's rounded foot corners
  const foot = (lat: number): number => { const t = Math.max(0, Math.abs(lat) - (1.08 - 0.12)); return f0 + 0.12 - Math.sqrt(Math.max(0, 0.0144 - t * t)); };
  const out: NoseLayer[] = [];
  // the bands round the corners: on an older unit the blue one ends in an upright edge on the corner
  p.bands.forEach(([y0, y1, mat]) => out.push({
    mat, name: `${mat} band`, where: { y: [y0, y1] },
    inside: (q) => q.y >= y0 && q.y <= y1 && (p.later || Math.abs(q.u) >= 1.75 - 1e-6),
  }));
  out.push({ mat: p.field, name: "field", where: { face: true, y: [f0, f1] }, inside: (q) => Math.abs(q.u) <= edge && q.y >= foot(q.lat) && q.y <= f1 });
  if (p.stripe) out.push({ mat: p.stripe, name: "front stripe", where: { y: [1.515, 1.66] }, inside: (q) => q.y >= 1.515 && q.y <= 1.66 && (Math.abs(q.lat) <= 0.31 || Math.abs(q.u) >= 1 - 1e-6) });
  out.push({ mat: "cabBlack", name: "windscreen frame", where: { face: true, y: [s.y0, s.y1] }, inside: (q) => inRoundRect(q.lat, q.y, 0, yc, s.hx, hy, 0.085) });
  out.push({ mat: "glass", name: "windscreen", where: { face: true, y: [s.y0, s.y1] }, inside: (q) => inRoundRect(q.lat, q.y, 0, yc, s.hx - 0.04, hy - 0.04, 0.05) });
  if (p.later) out.push({ mat: NOSE_HOLE, name: "lamp pocket", where: { face: true, y: [1.48, 1.82] }, inside: (q) => (Math.abs(q.lat) - 1.17) ** 2 + (q.y - 1.65) ** 2 <= 0.15 ** 2 });
  // under the lip the front is open for the buffers and the coupler, the corners standing beside it
  out.push({ mat: NOSE_HOLE, name: "buffer recess", where: { face: true, y: [0.95, LIP] }, inside: (q) => q.y <= LIP && Math.abs(q.lat) <= 1.15 + (LIP - q.y) * 0.45 });
  return out;
}

/** The cab's moulding: the leaning face, its corners and the dome, back to the body; `tip` the model x of the face's tip. */
export function noseSpec471(tip: number, p: FacePaint): NoseSpec {
  return {
    e: 1, xTip: tip, dJoin: 1.92, dSide: 0.3, joinBack: JOIN_471, profile: PROFILE, half: HALF_471,
    corner: [[0.95, 0.33], [4.0, 0.33], [4.635, 0.3]], cornerDepth: [[0.95, 0.31], [4.36, 0.31], [4.635, 0.18]], bulge: 0.045,
    rows: [0.95, LIP, 1.36, 1.6, 1.9, 2.18, 3.1, 3.15, 3.42, 3.74, 3.93, 4.0, 4.13, 4.2, 4.28, 4.36, 4.43, 4.49, 4.55, 4.59, 4.615, 4.635],
    base: p.base, layers: layers(p), cols: [2, 4, 1, 1], tolerance: 0.012, capTop: p.later ? "navy" : p.field, noBottomCap: true,
  };
}

/** A strip on the face through points (lat, y), w wide. */
function strip(n: CabNose, mat: string, pts: readonly Pt[], w: number, proud: number): void {
  const tris: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = (-(b[1] - a[1]) / len) * (w / 2), ny = ((b[0] - a[0]) / len) * (w / 2);
    tris.push([a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] - nx, a[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]);
  }
  n.decal(mat, tris, proud);
}
const ys = (y0: number, y1: number): number[] => [y0, ...PROFILE.map((p) => p[0]).filter((y) => y > y0 + 0.01 && y < y1 - 0.01), y1];

const roundBox = (l0: number, l1: number, y0: number, y1: number, r: number, k = 2): Ring => {
  const c: Array<[number, number, number]> = [[l1 - r, y0 + r, -Math.PI / 2], [l1 - r, y1 - r, 0], [l0 + r, y1 - r, Math.PI / 2], [l0 + r, y0 + r, Math.PI]];
  return c.flatMap(([x, y, a]) => Array.from({ length: k + 1 }, (_, i): [number, number] => [x + r * Math.cos(a + (i / k) * (Math.PI / 2)), y + r * Math.sin(a + (i / k) * (Math.PI / 2))]));
};
const disc = (lat: number, y: number, r: number, k: number): Pt[] => {
  const out: Pt[] = [], at = (i: number): Pt => [lat + r * Math.cos((2 * Math.PI * i) / k), y + r * Math.sin((2 * Math.PI * i) / k)];
  for (let i = 0; i < k; i++) out.push([lat, y], at(i), at(i + 1));
  return out;
};

/**
 * "City Elefant" as the units carry it: a slender City whose C is an elephant's head with its trunk
 * raised, and a bold Elefant. Two triangle lists (u to the reader's right from 0, v over the
 * baseline) for a capital h high; `CITY_ELEFANT` times h wide.
 */
export function cityElefant(h: number): { city: Pt[]; elefant: Pt[] } {
  const city: Pt[] = [], elefant: Pt[] = [];
  const t = h * 0.085;
  const line = (pts: readonly Pt[], w: number): void => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i]!, pts[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ex = ((b[0] - a[0]) / l) * (w / 2) * 0.6, ey = ((b[1] - a[1]) / l) * (w / 2) * 0.6, nx = (-(b[1] - a[1]) / l) * (w / 2), ny = ((b[0] - a[0]) / l) * (w / 2);
      const [p, q, r, s]: Pt[] = [[a[0] - ex - nx, a[1] - ey - ny], [b[0] + ex - nx, b[1] + ey - ny], [b[0] + ex + nx, b[1] + ey + ny], [a[0] - ex + nx, a[1] - ey + ny]];
      city.push(p!, q!, r!, p!, r!, s!);
    }
  };
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]): Pt => [x * h, y * h]);
  // the C and the trunk
  line(at([[0.86, 0.74], [0.66, 0.8], [0.46, 0.7], [0.38, 0.42], [0.46, 0.12], [0.66, 0.02], [0.86, 0.08]]), t * 1.7);
  line(at([[0.42, 0.6], [0.22, 0.62], [0.08, 0.8], [0.1, 1.05], [0.24, 1.24]]), t * 1.5);
  let u = 0.88 * h;
  for (const [ch, w] of [["i", 0.34], ["t", 0.54], ["y", 0.62]] as Array<[string, number]>) {
    for (const [a, b] of strokeText(ch, 0, 0, h * 0.95, w * h, 0, false, t * 1.25)) city.push([u + a, b]);
    u += w * h;
  }
  u = 2.52 * h;
  for (const [ch, w] of [["E", 0.74], ["l", 0.44], ["e", 0.78], ["f", 0.6], ["a", 0.78], ["n", 0.8], ["t", 0.62]] as Array<[string, number]>) {
    for (const [a, b] of strokeText(ch, 0, 0, h, w * h, 0, false, h * 0.16)) elefant.push([u + a, b]);
    u += w * h;
  }
  return { city, elefant };
}
export const CITY_ELEFANT = 7.28;

/** The whole cab end; `tip` the model x of the face's tip, `coupler` how far the coupler reaches ahead of it. */
export function cab471(m: MeshBuilder, tip: number, coupler: number, number: string, p: FacePaint): void {
  const f = new EndFrame(m, 1, tip);
  const n = new CabNose(m, noseSpec471(tip, p));
  const s = screenOf(p.later);
  m.scope("mask", () => n.draw());
  m.scope("joint", () => {
    // the black joint between the moulding and the body
    for (const k of [-1, 1]) {
      const rows = [LIP, 1.6, 2.18, 3.1, 3.15, 3.42, 3.74, 4.0, 4.2, 4.36, 4.49, 4.59, 4.62];
      const at = (u: number, y: number): Vec3 => { const q = n.at(k * u, y).p, w = n.normal(k * 1.96, y); return [q[0] + w[0] * 0.004, q[1] + w[1] * 0.004, q[2] + w[2] * 0.004]; };
      for (let i = 0; i + 1 < rows.length; i++) {
        const [a, b] = [rows[i]!, rows[i + 1]!];
        m.facets("cabBlack", [at(1.945, a), at(1.995, a), at(1.995, b), at(1.945, a), at(1.995, b), at(1.945, b)], n.normal(k * 1.96, (a + b) / 2));
      }
    }
  });
  m.scope("wiper", () => {
    const q = (lat: number, y: number, o: number): Vec3 => { const w = n.at(n.uAt(lat, y), y).p; return [w[0] + o, w[1], w[2]]; };
    m.rod("cabBlack", q(0.22, s.y0 - 0.05, 0), q(0.22, s.y0 - 0.05, 0.05), 0.028, 6);
    m.rod("cabBlack", q(0.22, s.y0 - 0.05, 0.045), q(-0.32, s.y0 + 0.16, 0.04), 0.011, 4);
    m.rod("cabBlack", q(-0.7, s.y0 + 0.07, 0.03), q(0.1, s.y0 + 0.25, 0.03), 0.013, 4);
  });
  m.scope("top lamp", () => {
    if (p.later) {
      n.decal("ringGrey", disc(TOP[0], TOP[1], 0.185, 18), 0.006);
      n.decal("cabBlack", disc(TOP[0], TOP[1], 0.155, 18), 0.01);
      n.lamp(TOP[0], TOP[1], 0.115, "lampWhite", "ringGrey", 14);
    } else {
      n.plate("cabBlack", 0, TOP[1], roundBox(-0.155, 0.155, -0.16, 0.16, 0.035), 0.014, 0.05);
      n.plate("lampBox", 0, TOP[1], roundBox(-0.125, 0.125, -0.13, 0.13, 0.02), 0.018, 0.01);
      n.lamp(0, TOP[1], 0.105, "lampWhite", "ringGrey", 14);
    }
  });
  m.scope("vent", () => {
    if (p.later) for (let i = 0; i < 5; i++) strip(n, "cabBlack", [[-0.27, 3.92 + i * 0.045], [0.27, 3.92 + i * 0.045]], 0.02, 0.005);
    else {
      n.decal("meshGrey", [[-0.25, 3.935], [0.25, 3.935], [0.25, 4.125], [-0.25, 3.935], [0.25, 4.125], [-0.25, 4.125]], 0.005);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) {
        const [l, y] = [-0.235 + j * 0.04 + (i % 2) * 0.012, 3.948 + i * 0.036];
        n.decal("cabBlack", [[l, y], [l + 0.024, y], [l + 0.012, y + 0.024]], 0.008);
      }
    }
    // the hatch over it, up to the crown
    for (const k of [-1, 1]) strip(n, p.later ? "cabBlack" : "jointGrey", ys(p.later ? 4.22 : 3.9, 4.55).map((y): Pt => [k * (0.3 - (y - 3.9) * 0.06), y]), 0.012, 0.005);
    if (!p.later) strip(n, "jointGrey", [[-0.3, 3.9], [0.3, 3.9]], 0.012, 0.005);
    f.rod("cabBlack", [1.55, 4.57, 0], [1.66, 4.65, 0], 0.045, 7);
  });
  m.scope("lamps", () => {
    const y = lampY(p.later);
    for (const k of [-1, 1]) m.scope(`lamp ${k < 0 ? 1 : 2}`, () => {
      for (const l of lampsOf(p.later)) {
        if (l.lat > 1.1) {
          // sunk in a pocket scooped out of the corner, looking straight ahead
          const ring = ngon(16, 0.151, 0, k * l.lat, y), rim = ring.map(([a, b]): Vec3 => n.at(n.uAt(a, b), b).p);
          const back = ngon(16, 0.115, 0, k * l.lat, y).map(([a, b]): Vec3 => f.p(0.2, b, a));
          ring.forEach((r, i) => { const j = (i + 1) % 16; m.facets("pocketGrey", [rim[i]!, rim[j]!, back[j]!, rim[i]!, back[j]!, back[i]!], [0.4, y - r[1], r[0] - k * l.lat]); });
          f.bar("cabBlack", 0.17, 0.24, ngon(14, 0.12, 0, k * l.lat, y));
          f.bar("lampWhite", 0.155, 0.18, ngon(12, 0.085, 0, k * l.lat, y), ngon(12, 0.095, 0, k * l.lat, y));
        } else {
          // a wide rim, clear glass over the reflector, and the bulb: red in a tail lamp, or all its glass red
          n.plate("cabBlack", k * l.lat, y, ngon(16, 0.127, 0, 0, 0), 0.03, 0.05);
          const face = (mat: string, q: number, sides: number, out: number): void => n.plate(mat, k * l.lat, y, ngon(sides, q, 0, 0, 0), out, 0.006);
          face(l.red && !p.later ? "lampRed" : "lensRing", 0.099, 14, 0.036);
          face(l.red ? (p.later ? "lampRed" : "lensRing") : "lampWhite", l.red ? (p.later ? 0.03 : 0.045) : 0.066, 10, 0.041);
        }
      }
    });
  });
  m.scope("grips", () => {
    // the shunter's grips over the lamps, with a red mark, and the two under the windscreen
    for (const k of [-1, 1]) {
      const y = p.later ? 1.86 : 1.785, [a, b] = p.later ? [0.7, 0.98] : [0.62, 0.95];
      const plate = (mat: string, l0: number, l1: number, yy: number, h: number, out: number): void => n.plate(mat, (k * (l0 + l1)) / 2, yy, [[-(l1 - l0) / 2, 0], [(l1 - l0) / 2, 0], [(l1 - l0) / 2, h], [-(l1 - l0) / 2, h]], out, 0.04);
      plate(p.later ? "cabBlack" : "white", a!, b!, y, 0.022, 0.045);
      plate("gripRed", (a! + b!) / 2 - 0.03, (a! + b!) / 2 + 0.04, y - 0.003, 0.028, 0.049);
      if (!p.later) plate("white", 0.42, 0.88, 2.115, 0.022, 0.045);
    }
  });
  m.scope("running number", () => {
    const h = p.later ? 0.095 : 0.11, w = 0.052, y = p.later ? 1.865 : 1.84, t = p.later ? 0.02 : 0.013;
    n.decal(p.number, strokeText(number.slice(0, 3), -0.97, y, h, w, 0.013, false, t), 0.003);
    n.decal(p.number, strokeText(number.slice(4), -0.745, y, h, w, 0.013, false, t), 0.003);
  });
  m.scope("emblem", () => {
    const [u, y, h] = p.later ? [-0.05, 1.6, 0.28] : [0.11, 1.8, 0.175];
    n.decal(p.emblem, emblem(u! - (h! * 1.5385) / 2, y!, h!, false), 0.003);
  });
  const wm = p.wordmark;
  if (wm) m.scope("wordmark", () => {
    const h = 0.175, q = cityElefant(h), at = ([a, b]: Pt): Pt => [a - 0.7, b + 3.165];
    n.decal(wm[0], q.city.map(at), 0.005);
    n.decal(wm[1], q.elefant.map(at), 0.005);
  });
  front(f, n, p, coupler);
}

/** Everything under the face's lip: the headstock in its dark recess, buffers, coupler, cheeks and plough. */
function front(f: EndFrame, n: CabNose, p: FacePaint, coupler: number): void {
  const m = f.m;
  m.scope("lower front", () => {
    f.box("cabBlack", 0.62, 0.808, 0.5, LIP, -1.36, 1.36);
    // the lip's underside, following the face
    const us = [-1.3, -1, -0.5, 0, 0.5, 1, 1.3], rim = us.map((u) => n.at(u, LIP).p);
    const tris: Vec3[] = [];
    us.forEach((_, i) => {
      if (!i) return;
      const [a, b] = [rim[i - 1]!, rim[i]!], x = f.X(0.625);
      tris.push(a, b, [x, LIP - 0.004, b[2]], a, [x, LIP - 0.004, b[2]], [x, LIP - 0.004, a[2]]);
    });
    m.facets("cabBlack", tris, [0, -1, 0]);
    for (const l of [-0.42, 0.42]) f.box("underframe", 0.3, 0.63, 0.86, 1.26, l - 0.03, l + 0.03);
    f.box("underframe", 0.4, 0.63, 0.78, 0.86, -1.3, 1.3);
    // the foot of each corner, closed from below and behind
    for (const k of [-1, 1]) {
      const ring: Vec3[] = [...[1.5, 1.6, 1.75, 1.9, 2].map((u) => n.at(k * u, 0.95).p), f.p(0.81, 0.95, k * 1.41), f.p(0.81, 0.95, k * 1.2)];
      const t: Vec3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) t.push(ring[0]!, ring[i]!, ring[i + 1]!);
      m.facets(p.skirt, t, [0, -1, 0]);
      f.gusset("cabBlack", [[0.29, 0.952], [0.29, 1.28], [0.66, 1.28], [0.66, 0.952]], k * 1.3, k * 1.32);
    }
  });
  m.scope("apron", () => {
    m.scope("upper", () => {
      // the dark cheeks under the corners and the plough's upper plate
      for (const k of [-1, 1]) f.gusset(p.skirt, [[0.3, 0.945], [0.45, 0.47], [0.62, 0.47], [0.74, 0.57], [0.97, 0.945]], k * 1.355, k * 1.4);
      f.m.slab(p.skirt, [f.p(0.46, 0.4, -1.17), f.p(0.46, 0.4, 1.17), f.p(0.5, 0.56, 1.3), f.p(0.5, 0.56, -1.3)], [-0.03, 0, 0]);
      for (const k of [-1, 1]) f.m.slab(p.skirt, [f.p(0.46, 0.4, k * 1.172), f.p(0.72, 0.4, k * 1.32), f.p(0.72, 0.56, k * 1.36), f.p(0.5, 0.56, k * 1.302)], [-0.01, 0, k * 0.02]);
    });
    m.scope("edge", () => {
      // three plates with their bolts
      for (const [a, b, c, d] of [[-1.17, -0.342, -1.0, -0.342], [-0.334, 0.334, -0.334, 0.334], [0.342, 1.17, 0.342, 1.0]] as Array<[number, number, number, number]>)
        f.m.slab(p.apron, [f.p(0.45, 0.395, a), f.p(0.45, 0.395, b), f.p(0.52, 0.17, d), f.p(0.52, 0.17, c)], [-0.02, 0, 0]);
      for (const l of [-1.0, -0.72, -0.45, -0.22, 0.22, 0.45, 0.72, 1.0]) f.box("cabBlack", 0.44, 0.46, 0.345, 0.37, l - 0.013, l + 0.013);
      for (const k of [-1, 1]) f.gusset("underframe", [[0.5, 0.5], [0.545, 0.2], [0.8, 0.45], [0.8, 0.6]], k * 0.6, k * 0.64);
    });
  });
  m.scope("buffers", () => {
    for (const k of [-1, 1]) m.scope(k < 0 ? "right" : "left", () => {
      const [a, b] = k < 0 ? [-1.155, -0.63] : [0.63, 1.155], c = k * 0.8925;
      m.scope("head", () => f.bar("bufferGrey", -0.015, 0.04, roundBox(a!, b!, 0.865, 1.21, 0.035)));
      f.bar("underframe", 0.04, 0.2, roundBox(c - 0.2, c + 0.2, 0.92, 1.16, 0.03, 1), roundBox(c - 0.12, c + 0.12, 0.93, 1.15, 0.03, 1));
      f.bar("couplingSteel", 0.2, 0.42, ngon(10, 0.1, 0, c, 1.04));
      f.bar("underframe", 0.42, 0.63, ngon(10, 0.15, 0, c, 1.04));
      // the shunter's step hung under the buffer
      for (const l of [-0.2, 0.2]) f.box("bufferGrey", 0.08, 0.12, 0.62, 0.9, c + l - 0.02, c + l + 0.02);
      f.box("bufferGrey", 0.0, 0.22, 0.6, 0.63, c - 0.22, c + 0.22);
      f.pipe("rubber", [[0.4, 0.8, k * 1.2], [0.16, 0.72, k * 1.24], [0.12, 0.5, k * 1.2], [0.2, 0.36, k * 1.05], [0.42, 0.42, k * 0.95]], 0.02, 5);
    });
  });
  m.scope("coupler", () => {
    const y = 1.03, C = "coupler";
    f.bar("couplingSteel", 0.05, 0.66, ngon(8, 0.1, Math.PI / 8, 0, y));
    f.box(C, -0.22, 0.06, y - 0.17, y + 0.17, -0.22, 0.22);
    f.bar("bufferGrey", -0.25, -0.22, roundBox(-0.21, 0.21, y - 0.16, y + 0.16, 0.04, 1));
    // the funnel and the cone of the automatic head, the electric boxes beside it
    f.bar("cabBlack", -0.262, -0.25, ngon(12, 0.1, 0, 0.09, y));
    f.bar("couplingSteel", -coupler, -0.25, ngon(7, 0.02, 0, -0.09, y), ngon(7, 0.06, 0, -0.09, y));
    for (const k of [-1, 1]) f.box("bufferGrey", -0.16, 0.12, y - 0.13, y + 0.16, k * 0.31 - 0.07, k * 0.31 + 0.07);
    f.box(C, -0.12, 0.1, y - 0.28, y - 0.17, -0.1, 0.1);
    f.rod("couplingSteel", [-0.05, y - 0.2, 0.1], [-0.2, y - 0.3, 0.34], 0.018, 5);
    for (const k of [-1, 1]) f.pipe("rubber", [[0.3, 0.94, k * 0.36], [0.05, 0.78, k * 0.36], [0.02, 0.62, k * 0.2], [0.4, 0.6, k * 0.12]], 0.022, 5);
  });
}
