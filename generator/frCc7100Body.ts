// The body of the SNCF CC 7100 (frCc7100.ts): the shell with its two round-cornered cabs, the sides and the roof,
// measured with six cameras solved together over the photographs of CC 7107, 7102 and 7121 (assets/sncf-cc7100/
// SOURCES.md), scaled by the published 18.922 m over the buffers and 2.968 m of width; 1.5 - 2 px rms, two to four
// centimetres on the sides. Metres over the rail and from the middle:
//
// - the face: bowed by 55 mm, leaning back from 8.83 at the lamp iron ledge (1.49) to 8.66 under the roof, its corners
//   rounded by 0.48 m; the two panes 0.035 - 1.055 out and 2.675 - 3.265 high, square-cut with small round corners;
// - the brow: where the walls end (3.30) the roof stands 40 mm out over the screens and round the corners and 34 mm along
//   the sides, over the cab window and the door, and turns down behind the door;
// - the dome over it, 3.71 at the crown; over the machine room a flat lid at 3.80 whose edges stand over a dark slot
//   (3.46 - 3.59) with posts, sloping down onto the cab's dome at 7.25 - 7.72;
// - the aluminium band 1.912 - 2.115 round the whole body, its blue stripe 1.965 - 2.06; on the face the blue is cut into
//   inserts, the metal swelling into the headlamps' bells (0.82 out, 1.826 high) and the SNCF disc (2.225 high);
// - the sides: portholes at 1.38 and 3.73, the cab's window 7.275 - 8.0, the door 6.105 - 6.69 with an arched head between
//   rails at 6.055 and 6.73; the body's foot 1.2, the cheeks falling to 0.93 in front of the bogies.
//
// The raised number stands behind cab 1's door on both sides, S N C F ahead of cab 2's (CC 7102 from both sides).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { boss } from "./cd130Body.ts";
import { lerpTable, onEnd, onSide, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Pt = readonly [number, number];

/** Half the width, the body's foot, the brow, the dome's crown, the machine room's lid. */
export const W = 1.484;
export const Y0 = 1.2;
export const EAVE = 3.3;
export const CROWN = 3.71;
export const LID = 3.8;
/** How far the brow stands out over the screens, and along the sides. */
export const BROW = 0.04;
const BROW_SIDE = 0.034;
/** The front's bow, the corners' radius, where the bowed front meets them. */
const BOW = 0.055;
const R = 0.48;
const ZC = W - R;
/** The aluminium band and its blue stripe. */
export const BAND = { y0: 1.912, blue0: 1.965, blue1: 2.06, y1: 2.115 } as const;
export const LEDGE = 1.49;
const RAIL = 2.485;
export const SCREEN = { z0: 0.035, z1: 1.055, y0: 2.675, y1: 3.265 } as const;
export const DOOR: Pt = [6.105, 6.69];
export const PORTS = [-3.73, -1.38, 1.38, 3.73];
export const PORT_Y = 2.925;
/** The headlamps' bells, the marker lamps' pods. */
export const LAMP = { z: 0.82, y: 1.826 } as const;
const MARKER = { z: 1.175, y: 1.773 } as const;
/** The beam's face, where the buffers stand. */
export const BEAM_X = 8.95;

/** The face's middle line [y, |x|] and the half width, bottom first. */
export const TIP: Table = [[Y0 - 0.01, 8.83], [LEDGE, 8.83], [BAND.y1, 8.775], [SCREEN.y0, 8.712], [EAVE, 8.66], [3.4, 8.615], [3.49, 8.525], [3.58, 8.39], [3.66, 8.2], [CROWN, 7.9]];
export const HW: Table = [[Y0 - 0.01, W], [EAVE, W], [3.4, 1.46], [3.49, 1.365], [3.58, 1.16], [3.66, 0.82], [CROWN, 0.3]];
const tip = (y: number): number => lerpTable(TIP, y);

const STEPS = [22.5, 45, 67.5, 90];
/** The front's plan at half width w: bowed, then round the corner. */
function plan(w: number): ReadonlyArray<readonly [number, number]> {
  const r = Math.min(R, w * 0.6), flat = w - r, b = BOW * (w / W);
  const out: Array<readonly [number, number]> = [];
  for (const t of [0, 0.35, 0.7, 1]) out.push([flat * t, b * t * t]);
  for (const a of STEPS) { const t = (a * Math.PI) / 180; out.push([flat + r * Math.sin(t), b + r * (1 - Math.cos(t))]); }
  return out;
}

const SIDE_BANDS: readonly Band[] = [[Y0 - 0.01, BAND.y0, "body"], [BAND.y0, BAND.blue0, "alu"], [BAND.blue0, BAND.blue1, "blue"], [BAND.blue1, BAND.y1, "alu"], [BAND.y1, CROWN, "body"]];
const END_BANDS: readonly Band[] = [[Y0 - 0.01, BAND.y0, "body"], [BAND.y0, BAND.y1, "alu"], [BAND.y1, CROWN, "body"]];

export function bodySpec(): ShellSpec {
  const hw = (y: number): number => lerpTable(HW, y);
  return { heights: TIP.map((q) => q[0]), tip, hw, endPlan: (y) => plan(hw(y)), side: SIDE_BANDS, end: END_BANDS, corner: "end", roof: "body", bottom: "underframe" };
}

const sorted = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
const along = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
/** Where the face bends across and up. */
const ZS: number[] = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((t) => t * ZC);
const YS: number[] = TIP.map((q) => q[0]);

// --- the walls unrolled from the front's middle round the corner and along the side ---------------------

/** Setback behind the tip, z and the outward normal at every break of the plan. */
const WRAP: ReadonlyArray<readonly [number, number, number, number]> = (() => {
  const out: Array<readonly [number, number, number, number]> = [];
  for (const t of [0, 0.35, 0.7]) out.push([BOW * t * t, ZC * t, 1, 0]);
  for (const a of [0, ...STEPS]) { const t = (a * Math.PI) / 180; out.push([BOW + R * (1 - Math.cos(t)), ZC + R * Math.sin(t), Math.cos(t), Math.sin(t)]); }
  return out;
})();
const RUN: number[] = (() => {
  const out = [0];
  for (let i = 1; i < WRAP.length; i++) out.push(out[i - 1]! + Math.hypot(WRAP[i]![0] - WRAP[i - 1]![0], WRAP[i]![1] - WRAP[i - 1]![1]));
  return out;
})();
const CORNER_END = RUN[RUN.length - 1]!;

/** The walls of end e and side sd below the brow: u the run from the front's middle, v the height. */
function wrap(e: number, sd: number): Place {
  return (u, v, d) => {
    const x0 = tip(Math.min(v, EAVE));
    if (u >= CORNER_END) return [e * (x0 - BOW - R - (u - CORNER_END)), v, sd * (W + d)];
    let i = 1;
    while (i < RUN.length - 1 && u > RUN[i]!) i++;
    const a = WRAP[i - 1]!, b = WRAP[i]!, t = (u - RUN[i - 1]!) / (RUN[i]! - RUN[i - 1]!);
    const xa = x0 - a[0] + d * a[2], xb = x0 - b[0] + d * b[2], za = a[1] + d * a[3], zb = b[1] + d * b[3];
    return [e * (xa + t * (xb - xa)), v, sd * (za + t * (zb - za))];
  };
}
/** The run at which the unrolled wall reaches |x| on the side at height y. */
const runTo = (x: number, y: number): number => CORNER_END + tip(y) - BOW - R - x;

/** A level stripe on the unrolled wall from u0 to u1, cut where the plan bends. */
function stripe(m: MeshBuilder, mat: string, e: number, sd: number, u0: number, u1: number, y0: number, y1: number, d: number): void {
  const us = [u0, ...RUN.filter((u) => u > u0 + 1e-4 && u < u1 - 1e-4), u1], q: Ring[] = [];
  for (let i = 1; i < us.length; i++) q.push(rect(us[i - 1]!, y0, us[i]!, y1));
  surfaceDecal(m, mat, wrap(e, sd), [e, 0, sd], q, d);
}

/** A rod along the unrolled wall at height y, back to the run u1. */
function wallRod(m: MeshBuilder, mat: string, e: number, sd: number, u1: number, y: number, d: number, r: number, n: number): void {
  const us = [...RUN.filter((u) => u < u1 - 1e-4), u1], at = wrap(e, sd);
  for (let i = 1; i < us.length; i++) m.rod(mat, at(us[i - 1]!, y, d), at(us[i]!, y, d), r, n, i === us.length - 1);
}

/** A level strip standing off the walls: its top, its lip and its dark underside, from the front's middle back to u1. */
function shelf(m: MeshBuilder, e: number, sd: number, u1: number, y0: number, y1: number, yTop: number, reach: (u: number) => number, under: string): void {
  const us = [...RUN.filter((u) => u < u1 - 1e-4), u1], at = wrap(e, sd), up: Vec3[] = [], lip: Vec3[] = [], low: Vec3[] = [];
  const quad = (o: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => { o.push(a, b, c, a, c, d); };
  for (let i = 1; i < us.length; i++) {
    const a = us[i - 1]!, b = us[i]!, da = reach(a), db = reach(b);
    quad(low, at(a, y0, -0.012), at(b, y0, -0.012), at(b, y0, db), at(a, y0, da));
    quad(lip, at(a, y0, da), at(b, y0, db), at(b, y1, db), at(a, y1, da));
    quad(up, at(a, y1, da), at(b, y1, db), at(b, yTop, -0.012), at(a, yTop, -0.012));
  }
  m.facets(under, low, [0, -1, 0]);
  m.facets("body", lip, [e, 0, sd]);
  m.facets("body", up, [e * 0.01, 1, sd * 0.01]);
  const d = reach(u1);
  if (d > 0.005) m.facets("body", [at(u1, y0, -0.012), at(u1, y0, d), at(u1, y1, d), at(u1, y0, -0.012), at(u1, y1, d), at(u1, yTop, -0.012)], [-e, 0, 0]);
}

/** A lug on the side s: a small box without the two faces nobody sees, its back and its underside. */
export function nub(m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, y1: number, s: number, z0: number, z1: number): void {
  const a = s * z0, b = s * z1;
  m.facets(mat, [[x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y0, b], [x1, y1, b], [x0, y1, b]], [0, 0, s]);
  m.facets(mat, [[x0, y1, a], [x1, y1, a], [x1, y1, b], [x0, y1, a], [x1, y1, b], [x0, y1, b]], [0, 1, 0]);
  for (const k of [-1, 1]) { const x = k < 0 ? x0 : x1; m.facets(mat, [[x, y0, a], [x, y0, b], [x, y1, b], [x, y0, a], [x, y1, b], [x, y1, a]], [k, 0, 0]); }
}

/** A convex outline cut into strips at the lines u = k, for a thin sheet on a wall bent there. */
function strips(q: Ring, ks: readonly number[]): Ring[] {
  const out: Ring[] = [];
  const cut = (p: Ring, k: number, keep: number): Ring => {
    const o: Ring = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i]!, b = p[(i + 1) % p.length]!, da = (a[0] - k) * keep, db = (b[0] - k) * keep;
      if (da >= 0) o.push(a);
      if ((da > 0 && db < 0) || (da < 0 && db > 0)) o.push([k, a[1] + ((b[1] - a[1]) * da) / (da - db)]);
    }
    return o;
  };
  let rest = q;
  for (const k of ks) {
    if (!rest.some((p) => p[0] < k - 1e-6) || !rest.some((p) => p[0] > k + 1e-6)) continue;
    out.push(cut(rest, k, -1));
    rest = cut(rest, k, 1);
  }
  out.push(rest);
  return out;
}

// --- the face ----------------------------------------------------------------------------------------------

/** Brow, handrail and lamp iron ledge, round the cab. */
function mouldings(m: MeshBuilder, e: number): void {
  for (const s of [-1, 1]) {
    m.scope("brow", () => {
      const back = runTo(6.06, EAVE), half = (BROW - BROW_SIDE) / 0.6;
      shelf(m, e, s, back, EAVE, EAVE + 0.022, EAVE + 0.06, (u) => Math.max(BROW_SIDE, Math.min(BROW, BROW - (u - CORNER_END) * half)), "shade");
      // its end, turned down behind the door
      const P = (x: number, y: number): Vec3 => [e * x, y, s * (W + 0.02)];
      const q = [P(6.07, 3.312), P(6.01, 3.295), P(5.975, 3.25), P(5.965, 3.2)];
      for (let i = 1; i < q.length; i++) m.rod("body", q[i - 1]!, q[i]!, 0.023, 5, i === q.length - 1);
    });
    m.scope("handrail", () => {
      const back = runTo(7.13, RAIL), at = wrap(e, s);
      wallRod(m, "body", e, s, back, RAIL, 0.046, 0.016, 4);
      for (const u of [0.36, 1.08, CORNER_END + 0.12, back - 0.55, back - 0.02]) m.rod("body", at(u, RAIL - 0.025, -0.01), at(u, RAIL - 0.005, 0.046), 0.014, 3, false);
    });
    m.scope("ledge", () => {
      const back = runTo(7.2, LEDGE), run = runTo(7.5, LEDGE);
      shelf(m, e, s, back, LEDGE - 0.032, LEDGE + 0.004, LEDGE + 0.014, (u) => (u > run ? 0.058 - (0.043 * (u - run)) / (back - run) : 0.058), "shade");
      // the gussets under it at the corner, the two lamp irons
      for (const u of [0.95, 1.36]) {
        const at = wrap(e, s), a = at(u, LEDGE - 0.031, 0), b = at(u, LEDGE - 0.031, 0.06), c = at(u, LEDGE - 0.12, 0), t = at(u + 0.02, LEDGE - 0.031, 0);
        m.slab("body", [a, b, c], [t[0] - a[0], 0, t[2] - a[2]]);
      }
      const z = s * 1.04, x = tip(LEDGE) - BOW;
      block(m, "body", ...along(e, x - 0.01, x + 0.16), LEDGE - 0.03, LEDGE + 0.014, z - 0.022, z + 0.022);
      block(m, "body", ...along(e, x + 0.12, x + 0.16), LEDGE - 0.05, LEDGE + 0.085, z - 0.024, z + 0.024);
    });
    m.scope("lamp iron", () => {
      // the upright socket on the cab's corner
      const at = wrap(e, s), u = CORNER_END - 0.08;
      m.rod("body", at(u, 1.57, 0.03), at(u, 1.8, 0.03), 0.02, 4);
    });
  }
}

function screens(m: MeshBuilder, sp: ShellSpec, e: number): void {
  const at = onEnd(sp, e), n: Vec3 = [e, 0, 0], k = SCREEN;
  for (const s of [-1, 1]) {
    m.scope(s > 0 ? "right pane" : "left pane", () => {
      const [a, b] = sorted(s * k.z0, s * k.z1);
      surfaceDecal(m, "rubber", at, n, strips(roundRect(a, b, k.y0, k.y1, 0.085, 3), ZS), 0.01);
      surfaceDecal(m, "glass", at, n, strips(roundRect(a + 0.032, b - 0.032, k.y0 + 0.032, k.y1 - 0.032, 0.06, 3), ZS), 0.016);
    });
    m.scope("wind deflectors", () => {
      // an upright blade beside the pillar and a level one under the pane, each on two brackets (7107, 7102)
      const x0 = tip(2.75) + 0.045;
      block(m, "body", ...along(e, x0, x0 + 0.014), 2.77, 3.05, ...side(s, 0.048, 0.1));
      for (const y of [2.8, 3.02]) m.rod("body", [e * (x0 - 0.06), y, s * 0.03], [e * x0, y, s * 0.06], 0.012, 3, false);
      const o: Vec3[] = ([[0.07, 2.705], [0.45, 2.69], [0.45, 2.735], [0.07, 2.75]] as const).map(([z, y]): Vec3 => [e * (x0 + 0.012), y, s * z]);
      m.slab("body", o, [e * 0.014, 0, 0]);
      for (const z of [0.16, 0.36]) m.rod("body", [e * (x0 - 0.06), 2.655, s * z], [e * (x0 + 0.014), 2.7, s * z], 0.013, 3, false);
      m.rod("body", [e * x0, 2.77, s * 0.07], [e * (x0 - 0.03), 2.62, s * 0.05], 0.009, 3, false);
    });
    m.scope("wiper", () => {
      const x = tip(2.61) + 0.03, x1 = tip(2.95) + 0.02;
      boss(m, "body", "x", ngon(6, 0.03, 0, s * 0.56, 2.605), e * (x - 0.05), e * (x + 0.02));
      m.rod("body", [e * x, 2.605, s * 0.56], [e * (x1 + 0.02), 2.82, s * 0.85], 0.014, 3);
      m.rod("blade", [e * (x1 + 0.02), 2.79, s * 0.81], [e * (x1 + 0.012), 2.965, s * 1.025], 0.012, 3);
    });
  }
}

/** The metal of the band on the face: fillets into the lamps' bells and the disc; the blue inserts; the disc and the plate. */
function bandFace(m: MeshBuilder, sp: ShellSpec, e: number, plate: string): void {
  const at = onEnd(sp, e), n: Vec3 = [e, 0, 0];
  const flat = (mat: string, q: readonly Ring[], d: number): void => surfaceDecal(m, mat, at, n, q, d);
  const panel = (mat: string, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, at, n, q, d0, d1, ZS, YS);
  const both = (q: Ring): Ring[] => [q, q.map(([z, y]): [number, number] => [-z, y])];
  m.scope("fillets", () => {
    flat("alu", both([[0.7, BAND.y0 + 0.01], [0.49, BAND.y0 + 0.01], [0.49, BAND.y0], [0.545, 1.902], [0.58, 1.878], [0.6, 1.845], [0.605, 1.8], [0.7, 1.79]]), 0.004);
    flat("alu", both([[0.05, BAND.y1 - 0.01], [0.215, BAND.y1 - 0.01], [0.215, BAND.y1], [0.178, 2.128], [0.155, 2.165], [0.1, 2.2]]), 0.004);
  });
  m.scope("blue inserts", () => {
    // pointed up toward the lamp, round at the plate's side
    for (const q of both([[0.35, BAND.blue0], [0.6, BAND.blue0], [0.645, 1.985], [0.685, 2.025], [0.69, 2.05], [0.675, BAND.blue1], [0.35, BAND.blue1], [0.328, 2.04], [0.328, 1.985]])) flat("blue", [q], 0.004);
    for (const s of [-1, 1]) {
      // the side's stripe carried round the corner to a round end beside the lamp
      stripe(m, "blue", e, s, ZC, CORNER_END, BAND.blue0, BAND.blue1, 0.004);
      const q: Ring = [[ZC, BAND.blue0], [ZC, BAND.blue1], [0.975, BAND.blue1], [0.962, 2.045], [0.972, 2.01], [1.0, 1.978]];
      flat("blue", [q.map(([z, y]): [number, number] => [s * z, y])], 0.004);
    }
  });
  m.scope("number plate", () => {
    const h = 0.07, st: LetterStyle = { weight: 0.21, width: 0.74, gap: 0.26 }, w = wordWidth(plate, h, st), y = (BAND.blue0 + BAND.blue1) / 2;
    panel("blue", roundRect(-0.245, 0.245, BAND.blue0 - 0.004, BAND.blue1 + 0.002, 0.014, 2), -0.004, 0.008);
    m.facets("letter", letters(plate, e > 0 ? w / 2 : -w / 2, y - h / 2, h, e > 0, st).map(([u, v]) => at(u, v, 0.013)), n);
  });
  m.scope("SNCF disc", () => {
    const Y = 2.225;
    panel("alu", ngon(18, 0.158, 0, 0, Y), -0.01, 0.02);
    flat("blue", [ngon(18, 0.118, 0, 0, Y)], 0.0245);
    // the railway's interlaced letters: S left, F over the middle, N right, in the arms of the C
    const lines: ReadonlyArray<ReadonlyArray<Pt>> = [
      [[-0.17, 0.3], [-0.36, 0.42], [-0.62, 0.3], [-0.6, 0.1], [-0.25, -0.12], [-0.22, -0.34], [-0.44, -0.46], [-0.7, -0.34]],
      [[-0.02, -0.5], [-0.02, 0.72], [0.36, 0.72]], [[-0.02, 0.28], [0.26, 0.28]],
      [[0.2, -0.42], [0.2, 0.42], [0.7, -0.42], [0.7, 0.42]],
      [[-0.3, 0.84], [0.0, 0.93], [0.34, 0.88], [0.6, 0.72]], [[-0.34, -0.72], [-0.04, -0.9], [0.3, -0.88], [0.62, -0.66]],
    ];
    const k = 0.118, half = 0.011, tris: Vec3[] = [];
    for (const l of lines) for (let i = 1; i < l.length; i++) {
      const a = l[i - 1]!, b = l[i]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      const P = (p: Pt, t: number, w: number): Vec3 => at(-e * ((p[0] + ux * t) * k - uy * w), Y + (p[1] + uy * t) * k + ux * w, 0.029);
      const t = 0.04, c0 = P(a, -t, -half), c1 = P(b, t, -half), c2 = P(b, t, half), c3 = P(a, -t, half);
      tris.push(c0, c1, c2, c0, c2, c3);
    }
    m.facets("letter", tris, n);
  });
}

/** A ring of n quads between two circles about (z, y), each at its own |x|. */
export function cone(m: MeshBuilder, mat: string, e: number, z: number, y: number, r0: number, x0: number, r1: number, x1: number, k: number): void {
  for (let i = 0; i < k; i++) {
    const a = (i / k) * Math.PI * 2, b = ((i + 1) / k) * Math.PI * 2, c = (a + b) / 2;
    const P = (r: number, x: number, t: number): Vec3 => [e * x, y + r * Math.sin(t), z + r * Math.cos(t)];
    const slope = (r0 - r1) / Math.max(1e-6, Math.abs(x1 - x0) + Math.abs(r0 - r1)), out = x1 >= x0 ? 1 : -1;
    m.facets(mat, [P(r0, x0, a), P(r0, x0, b), P(r1, x1, b), P(r0, x0, a), P(r1, x1, b), P(r1, x1, a)], [e * Math.max(0.05, slope), out * (1 - slope) * Math.sin(c), out * (1 - slope) * Math.cos(c)]);
  }
}
/** A flat disc facing out of end e. */
export const disc = (m: MeshBuilder, mat: string, e: number, z: number, y: number, r: number, x: number, k: number): void => {
  const q = ngon(k, r, 0, z, y);
  m.facets(mat, q.slice(2).flatMap((p, i): Vec3[] => [[e * x, q[0]![1], q[0]![0]], [e * x, q[i + 1]![1], q[i + 1]![0]], [e * x, p[1], p[0]]]), [e, 0, 0]);
};

function lamps(m: MeshBuilder, e: number, tail: string): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    m.scope("headlamp", () => {
      // the spun aluminium bell swelling out of the band, the drum, the bolted ring and the lens set in it
      const z = s * LAMP.z, y = LAMP.y, x = tip(y) - BOW * 0.65, K = 14;
      cone(m, "alu", e, z, y, 0.228, x - 0.03, 0.222, x + 0.018, K);
      cone(m, "aluRim", e, z, y, 0.222, x + 0.018, 0.17, x + 0.05, K);
      cone(m, "aluShade", e, z, y, 0.17, x + 0.05, 0.166, x + 0.088, K);
      cone(m, "aluRim", e, z, y, 0.166, x + 0.088, 0.142, x + 0.1, K);
      cone(m, "aluShade", e, z, y, 0.142, x + 0.1, 0.098, x + 0.08, K);
      cone(m, "lampHead", e, z, y, 0.098, x + 0.08, 0.05, x + 0.1, K);
      disc(m, "lampHead", e, z, y, 0.05, x + 0.1, K);
    });
    m.scope("marker lamp", () => {
      const z = s * MARKER.z, y = MARKER.y, x1 = 8.855, K = 12;
      m.sweep("body", "x", ngon(K, 0.126, 0, z, y), e * 8.5, ngon(K, 0.116, 0, z, y), e * (x1 - 0.015), false);
      cone(m, "aluRim", e, z, y, 0.116, x1 - 0.015, 0.088, x1, K);
      disc(m, tail, e, z, y, 0.088, x1, K);
    });
  });
}

// --- the cheeks over the beam and the sides --------------------------------------------------------------

/** The cheek's foot [|x|, y]: straight down from the body's foot, a curve, level to the beam. */
const CHEEK: ReadonlyArray<Pt> = [[7.43, Y0], [7.86, 1.107], [8.06, 1.056], [8.16, 1.025], [8.23, 0.985], [8.27, 0.945], [8.3, 0.93], [8.37, 0.93], [8.47, 0.93], [8.58, 0.93]];

function cheeks(m: MeshBuilder, e: number): void {
  const x0 = tip(Y0) - BOW - R;
  const zAt = (x: number): number => (x <= x0 ? W : ZC + Math.sqrt(Math.max(0, R * R - (x - x0) * (x - x0))));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right cheek" : "left cheek", () => {
    const out: Vec3[] = [], low: Vec3[] = [], back: Vec3[] = [];
    for (let i = 1; i < CHEEK.length; i++) {
      const [a, b] = [CHEEK[i - 1]!, CHEEK[i]!];
      const P = (q: Pt, top: boolean, t: number): Vec3 => [e * q[0], top ? Y0 : q[1], s * (zAt(q[0]) - t)];
      const T = 0.05;
      out.push(P(a, false, 0), P(b, false, 0), P(b, true, 0), P(a, false, 0), P(b, true, 0), P(a, true, 0));
      low.push(P(a, false, 0), P(b, false, 0), P(b, false, T), P(a, false, 0), P(b, false, T), P(a, false, T));
      back.push(P(a, false, T), P(b, false, T), P(b, true, T), P(a, false, T), P(b, true, T), P(a, true, T));
    }
    const clean = (q: Vec3[]): Vec3[] => { const o: Vec3[] = []; for (let i = 0; i < q.length; i += 3) { const [a, b, c] = [q[i]!, q[i + 1]!, q[i + 2]!]; if (Math.abs(a[1] - b[1]) + Math.abs(b[1] - c[1]) + Math.abs(a[2] - b[2]) + Math.abs(b[2] - c[2]) > 1e-6 && Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) > 1e-6 && Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]) > 1e-6) o.push(a, b, c); } return o; };
    m.facets("body", clean(out), [0, 0, s]);
    m.facets("shade", low, [0, -1, 0]);
    m.facets("underframe", clean(back), [0, 0, -s]);
  });
}

function sideOf(m: MeshBuilder, sp: ShellSpec, sd: number, number: string): void {
  const at = onSide(sp, sd), n: Vec3 = [0, 0, sd];
  const thin = (mat: string, q: readonly Ring[], d: number): void => surfaceDecal(m, mat, at, n, q, d);
  m.scope("seams", () => {
    // the panels' joint under the roof, the lap along the foot (proud, catching the light), the upright joints behind the doors
    thin("seam", [rect(-5.8, 3.278, 5.8, 3.287)], 0.004);
    thin("lap", [rect(-5.75, 1.588, 5.75, 1.602)], 0.005);
    thin("seam", [-5.81, 5.8].map((x) => rect(x, 2.14, x + 0.01, 3.287)), 0.005);
  });
  m.scope("portholes", () => {
    for (const x of PORTS) {
      surfacePanel(m, "alu", at, n, ngon(16, 0.272, 0, x, PORT_Y), 0.0, 0.022);
      thin("glass", [ngon(16, 0.224, 0, x, PORT_Y)], 0.03);
    }
  });
  const word = (name: string, text: string, x: number): void => m.scope(name, () => {
    // separate aluminium figures on the side
    const h = 0.2, st: LetterStyle = text === "S N C F" ? { weight: 0.19, width: 0.54, gap: 0.2 } : { weight: 0.19, width: 0.58, gap: 0.26 };
    const w = wordWidth(text, h, st);
    m.facets("letter", letters(text, x - (sd * w) / 2, 1.637, h, sd < 0, st).map(([u, v]) => at(u, v, 0.012)), n);
  });
  word("number", number, 4.94);
  word("SNCF", "S N C F", -4.98);
  m.scope("plates", () => {
    thin("blue", [rect(-0.06, 1.37, 0.06, 1.51)], 0.006);
    thin("letter", [rect(-0.045, 1.455, 0.045, 1.465), rect(-0.045, 1.43, 0.02, 1.44)], 0.009);
    // the small works panel, the lifting marks
    thin("letter", [rect(4.98, 1.368, 5.2, 1.377), rect(4.98, 1.302, 5.2, 1.311), rect(4.98, 1.311, 4.989, 1.368), rect(5.191, 1.311, 5.2, 1.368), rect(5.03, 1.33, 5.15, 1.349)], 0.006);
    for (const e of [-1, 1]) thin("letter", [rect(...sorted(e * 5.28, e * 5.36), 0, 0).map((_, i): [number, number] => [sorted(e * 5.28, e * 5.36)[i === 1 || i === 2 ? 1 : 0], i > 1 ? 1.26 : 1.245])], 0.006);
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => {
    const X = (q: Ring): Ring => (e > 0 ? q : q.map(([x, y]): [number, number] => [-x, y]).reverse());
    m.scope("cab pane", () => {
      surfacePanel(m, "body", at, n, X(roundRect(7.235, 8.04, 2.57, 3.243, 0.15, 3)), 0, 0.016);
      thin("rubber", [X(roundRect(7.262, 8.013, 2.597, 3.217, 0.128, 3))], 0.02);
      thin("glass", [X(roundRect(7.28, 7.995, 2.615, 3.2, 0.115, 3))], 0.024);
      thin("aluShade", [X(rect(7.625, 2.62, 7.645, 3.195))], 0.028);
    });
    m.scope("door", () => {
      const [a, b] = DOOR, w = 0.014, r = 0.17, top = 3.27, K = 4;
      const q: Ring[] = [X(rect(a, 1.56, a + w, top - r)), X(rect(b - w, 1.56, b, top - r)), X(rect(a + r, top - w, b - r, top)), X(rect(a + w, 1.56, b - w, 1.574))];
      for (const [cx, t0] of [[b - r, 0], [a + r, Math.PI / 2]] as const) for (let i = 0; i < K; i++) {
        const u = t0 + (i / K) * (Math.PI / 2), v = t0 + ((i + 1) / K) * (Math.PI / 2), c = top - r;
        q.push(X([[cx + r * Math.cos(u), c + r * Math.sin(u)], [cx + r * Math.cos(v), c + r * Math.sin(v)], [cx + (r - w) * Math.cos(v), c + (r - w) * Math.sin(v)], [cx + (r - w) * Math.cos(u), c + (r - w) * Math.sin(u)]]));
      }
      thin("seam", q, 0.0065);
      // the tread bar across the door's foot, the handle
      block(m, "body", ...along(e, 6.07, 6.71), 1.6, 1.645, ...side(sd, W - 0.005, W + 0.035));
      block(m, "steel", ...along(e, b - 0.14, b - 0.03), 1.772, 1.79, ...side(sd, W, W + 0.04));
    });
    m.scope("door rails", () => {
      const z = sd * (W + 0.043);
      for (const x of [6.055, 6.735]) {
        m.rod("chrome", [e * x, 1.27, z], [e * x, 2.7, z], 0.019, 4, false);
        for (const y of [1.27, 2.7]) {
          m.rod("chrome", [e * x, y, z], [e * x, y + (y > 2 ? 0.045 : -0.035), sd * (W - 0.01)], 0.017, 3, false);
          nub(m, "body", ...along(e, x - 0.025, x + 0.025), ...sorted(y, y + (y > 2 ? 0.085 : -0.065)), sd, W - 0.01, W + 0.022);
        }
      }
    });
  });
}

// --- the roof ----------------------------------------------------------------------------------------------

/** The machine room's lid [z, y] on the right, from its edge over the slot to the middle. */
const LID_EDGE: ReadonlyArray<Pt> = [[1.37, 3.585], [1.37, 3.695], [1.27, 3.755], [0.9, 3.785]];

function roof(m: MeshBuilder): void {
  const ring = (k: (z: number, y: number) => [number, number]): Ring => [...LID_EDGE.map((q) => k(-q[0], q[1])), k(0, LID), ...[...LID_EDGE].reverse().map((q) => k(q[0], q[1]))].reverse();
  const L = 7.25;
  m.scope("lid", () => {
    const r = ring((z, y) => [z, y]);
    m.sweep("body", "x", r, -L, r, L, false);
    // the ends slope down onto the cabs' domes
    for (const e of [-1, 1]) {
      const end = ring((z, y) => [z * 0.9, 3.4 + (y - 3.585) * 1.2]);
      m.sweep("body", "x", r, e * L, end, e * 7.72, false);
    }
  });
  m.scope("slots", () => {
    for (const s of [-1, 1]) {
      // the opening: a dark strip from the dome's shoulder up under the lid
      m.facets("louvre", [[-7.3, 3.474, s * 1.402], [7.3, 3.474, s * 1.402], [7.3, 3.588, s * 1.34], [-7.3, 3.474, s * 1.402], [7.3, 3.588, s * 1.34], [-7.3, 3.588, s * 1.34]], [0, 0, s]);
      // the lid's brackets: close together ahead of the door, about 0.9 m apart over the machine room
      const xs = [7.24, 6.72, 6.2, 5.2, 4.16, 3.12, 2.08, 1.04, 0];
      for (const x of xs) for (const k of x ? [-1, 1] : [1]) {
        // a bracket: its two cheeks and the edge between them
        const x0 = k * x - 0.014, x1 = k * x + 0.014, P = (u: number, y: number, z: number): Vec3 => [u, y, s * z];
        for (const u of [x0, x1]) m.facets("body", [P(u, 3.455, 1.4), P(u, 3.5, 1.42), P(u, 3.588, 1.372), P(u, 3.455, 1.4), P(u, 3.588, 1.372), P(u, 3.588, 1.33)], [u === x0 ? -1 : 1, 0, 0]);
        m.facets("body", [P(x0, 3.5, 1.42), P(x1, 3.5, 1.42), P(x1, 3.588, 1.372), P(x0, 3.5, 1.42), P(x1, 3.588, 1.372), P(x0, 3.588, 1.372)], [0, 0, s]);
      }
    }
    // the joint in the lid's edge behind the cabs, the grip under it
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      block(m, "louvre", ...along(e, 6.19, 6.205), 3.59, 3.69, ...side(s, 1.365, 1.373));
      m.rod("body", [e * 6.3, 3.5, s * 1.4], [e * 6.6, 3.5, s * 1.4], 0.013, 4);
      for (const x of [6.3, 6.6]) m.rod("body", [e * x, 3.5, s * 1.4], [e * x, 3.46, s * 1.36], 0.01, 4, false);
    }
  });
  m.scope("cab roof plate", () => {
    for (const e of [-1, 1]) {
      block(m, "body", ...along(e, 7.4, 8.0), 3.66, CROWN + 0.018, -0.62, 0.62);
      // the cable's gland
      m.prism("body", ngon(8, 0.033, 0, e * 7.66, -e * 0.03), CROWN, 4.06);
    }
  });
  m.scope("horns", () => {
    // two trumpets on one stand, the long one's mouth open, the short one's closed by a flap (7107, 7102 both ends)
    for (const e of [-1, 1]) for (const [z, x1, r, open] of [[0.08, 8.56, 0.08, 1], [-0.145, 8.45, 0.08, 0]] as const) {
      const Z = e * z, y = 3.83, X = (x: number): number => e * x, g = (q: number): Ring => ngon(10, q, 0, Z, y);
      m.sweep("horn", "x", g(0.026), X(8.12), g(0.05), X(x1 - 0.09), false);
      m.sweep("horn", "x", g(0.05), X(x1 - 0.09), g(r), X(x1), false);
      disc(m, open ? "louvre" : "horn", e, Z, y, open ? r * 0.94 : r, open ? x1 - 0.004 : x1, 10);
      block(m, "horn", ...along(e, 8.1, 8.2), 3.64, y + 0.035, Z - 0.02, Z + 0.02);
    }
    for (const e of [-1, 1]) block(m, "horn", ...along(e, 8.1, 8.14), 3.81, 3.9, ...sorted(-e * 0.165, e * 0.1));
  });
  m.scope("resistor hood", () => {
    // the hood over the starting resistors: a sloping lid, dark openings under its edges, a sloped sheet at the cab 1 end
    const r: Ring = [[-1.0, 3.985], [-0.82, 4.125], [0.82, 4.125], [1.0, 3.985]];
    const turn = (q: Ring): Ring => [...q].reverse();
    m.sweep("hood", "x", turn(r), -1.45, turn(r), 2.2, false);
    for (const [x0, x1, y] of [[2.2, 2.72, 3.77], [-1.45, -2.2, 3.9]] as const) {
      const low = turn([[-1.0, y - 0.01], [-0.82, y], [0.82, y], [1.0, y - 0.01]]);
      m.sweep("hood", "x", turn(r), x0, low, x1, false);
    }
    block(m, "louvre", -1.47, 2.3, 3.77, 3.99, -0.86, 0.86);
    block(m, "louvre", -2.12, -1.47, 3.77, 3.885, -0.86, 0.86);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -2.1 + i * 1.4; block(m, "hood", x, x + 0.03, 3.78, 3.984, ...side(s, 0.85, 0.96)); }
    for (const x of [-1.2, 1.75]) m.rod("hood", [x, 4.12, 0.5], [x, 4.19, 0.5], 0.02, 5);
  });
}

/** What changes with the livery. */
export interface BodyStyle {
  /** The raised number on the sides, the one on the face's plate. */
  number: string;
  plate: string;
  /** The marker lamps' lens. */
  tail: string;
}

/** The whole body. */
export function cc7100Body(m: MeshBuilder, k: BodyStyle): void {
  const sp = bodySpec();
  m.scope("shell", () => shell(m, sp));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front face" : "rear face", () => {
    m.scope("mouldings", () => mouldings(m, e));
    m.scope("screens", () => screens(m, sp, e));
    m.scope("band", () => bandFace(m, sp, e, k.plate));
    m.scope("lamps", () => lamps(m, e, k.tail));
    cheeks(m, e);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(m, sp, s, k.number));
  m.scope("roof", () => roof(m));
}
