// The DB class 474 / 874's cars behind the face (db474Face.ts): the slanted red shoulder under the ribbed
// grey roof, the wells of the dual-system middle car, the doors, the paint and lettering, the skirt's deep
// sections, the underfloor cases the collector shoes and the bogies. See docs/models/db-474.md.
//
// Measured with the face's cameras; d behind the tip on the end car, behind the +X end wall on the middle car:
//   doors' middles 4.25, 11.2, 18.15 (1.56 m wide with their frames, white, up to the shoulder), windows
//   1.12 m wide, y 1.83 - 2.94, the cab door's narrow one d 0.98 - 1.375
//   white band y 1.03 - 1.285, white stripe 3.09 - 3.24, red shoulder up to y 3.62 at z 1.115
//   skirt y 0.863; its deep sections (foot 0.59) d 3.0 - 6.26 and 17.2 - 21.0; the middle car's 1.0 - 4.3 and mirrored
//   the 474.3's wells: 3.3 m long, the front one with six cylinders, the rear one with the pantograph
// The middle car measured 1.07 times as long as the 18.18 m of body this model keeps, so its doors stand
// 6.37 m apart instead of 6.95 m; doors and windows keep their size.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { crownPane, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { strokeText } from "./strokeFont.ts";
import { openable, plugMove } from "./doors.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BODY, JOIN, SHOULDER } from "./db474Face.ts";

type At = (d: number) => number;
/** d behind the tip to d behind the end car's body front. */
const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const fan = (pts: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!); return out; };

// ---------------------------------------------------------------------------
// the section

/** The dual-system middle car's wells: how far they reach from the body's ends, their floor, their inner walls' z. */
export const WELL = { from: 0.14, to: 3.4, floor: 3.4, z: 1.075 } as const;
const roofLine = (floor: number): Pt[] => [[SHOULDER[0], SHOULDER[1]], [WELL.z + 0.005, 3.625], [WELL.z, Math.min(3.6255, floor)], [0.78, Math.min(3.665, floor)], [0.4, Math.min(3.707, floor)]];

/** The kit's body with upright skirt, the slanted shoulder and, with `wells`, the dual-system middle car's two wells. */
export function db474Body(b: SliceBody, wells: boolean): SliceBody {
  const L = b.length, w = (): number => BODY.W, e = 0.002;
  const cuts = wells ? [WELL.from, WELL.from + e, WELL.to - e, WELL.to, L - WELL.to, L - WELL.to + e, L - WELL.from - e, L - WELL.from] : [];
  const low = (d: number): boolean => wells && ((d >= WELL.from + e - 1e-6 && d <= WELL.to - e + 1e-6) || (d >= L - WELL.to + e - 1e-6 && d <= L - WELL.from - e + 1e-6));
  return { ...b, wl: w, wa: w, C: (d) => (low(d) ? WELL.floor : BODY.C), arcProfile: (d) => roofLine(low(d) ? WELL.floor : BODY.C), stations: [0, ...cuts, L] };
}

// ---------------------------------------------------------------------------
// the doors

export const DOOR = { half: 0.78, y: [1.036, 3.225] as Pt, glass: [1.81, 2.97] as Pt } as const;

/** One double plug door: two white leaves, each with a tall narrow round-ended window by the seam. */
export function db474Door(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number): boolean {
  const dm = (d0 + d1) / 2, [y0, y1] = DOOR.y, f = 0.03;
  m.scope("frame", () => {
    for (const [a, e] of [[d0, d0 + f], [d1 - f, d1]] as const) sidePanel(m, b, X, s, "seamPale", a, e, y0, y1, 0.004, 0.03);
    sidePanel(m, b, X, s, "seamPale", d0 + f, d1 - f, y1 - 0.02, y1, 0.004, 0.03);
    sidePanel(m, b, X, s, "under", d0 + f, d1 - f, y0, y0 + 0.02, 0.004, 0.03);
  });
  for (const k of [-1, 1]) {
    const [a, e] = span(dm + k * 0.013, dm + k * (DOOR.half - f)), dx = X(d0 + k * DOOR.half) - X(d0), g = dm + k * 0.345;
    openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
      mm.scope("leaf", () => sidePanel(mm, b, X, s, "doorG", a, e, y0 + 0.02, y1 - 0.02, 0.008, 0.006));
      mm.scope("rubber edge", () => sidePanel(mm, b, X, s, "seal", ...span(dm, dm + k * 0.013), y0 + 0.02, y1 - 0.02, 0.01, 0.012));
      const pill = (hw: number, lo: number, hi: number): Pt[] => {
        const out: Pt[] = [], r = hw * 0.8;
        for (const [cx, cy, q] of [[hw - r, hi - r, 0], [r - hw, hi - r, 1], [r - hw, lo + r, 2], [hw - r, lo + r, 3]]) for (let i = 0; i < 4; i++) { const t = ((q! + i / 3) * Math.PI) / 2; out.push([g + cx! + r * Math.cos(t), cy! + r * Math.sin(t)]); }
        return out;
      };
      mm.scope("window", () => {
        sideDecal(mm, b, X, s, "seal", fan(pill(0.172, DOOR.glass[0], DOOR.glass[1])), 0.0105);
        sideDecal(mm, b, X, s, "glass", fan(pill(0.135, DOOR.glass[0] + 0.04, DOOR.glass[1] - 0.04)), 0.0135);
      });
      // the opening button by the seam and its yellow ring
      mm.scope("button", () => {
        if (k > 0) sideDecal(mm, b, X, s, "yellow", fan(rect(dm + 0.055, dm + 0.13, 1.42, 1.54)), 0.0105);
        sideDecal(mm, b, X, s, "buttonRed", fan(rect(dm + k * 0.092 - 0.022, dm + k * 0.092 + 0.022, 1.455, 1.505)), 0.013);
      });
    }));
  }
  return true;
}

// ---------------------------------------------------------------------------
// the roof

/** The slim moulding along the grey roof's edge, [z, y]. */
const gutter = (s: number): [number, number][] => [[s * 1.128, 3.59], [s * 1.136, 3.612], [s * 1.108, 3.642], [s * 1.09, 3.61]];
/** The red hoop over a car's end, just proud of its roof, [z, y]. */
const HOOP: [number, number][] = [[-1.1, 3.55], [1.1, 3.55], [1.1, 3.634], [0.78, 3.674], [0.4, 3.716], [0, 3.729], [-0.4, 3.716], [-0.78, 3.674], [-1.1, 3.634]];
/** The ribs along the car on the grey roof (the livery's `roofStripe`), the hatches in the red shoulders and the red end hoops. */
function roof(m: MeshBuilder, b: SliceBody, X: At, end: boolean, wells: boolean): void {
  const L = b.length, ribs: Pt[] = wells ? [[WELL.to + 0.02, L - WELL.to - 0.02]] : [[end ? 0.1 : 0.14, L - 0.14]];
  m.scope("ribs", () => {
    for (const s of [1, -1]) for (const [a, e] of ribs) for (let z = 0.055; z < 1.05; z += 0.11) crownPane(m, b, X, s, "roofRib", [a!, e!], [z, z + 0.045], 0.008);
  });
  m.scope("end hoops", () => { for (const [a, e] of end ? [[-0.03, 0.05], [L - 0.12, L + 0.004]] : [[-0.004, 0.12], [L - 0.12, L + 0.004]]) { const [x0, x1] = span(X(a!), X(e!)); m.sweep("body", "x", HOOP, x0, HOOP, x1); } });
  m.scope("gutters", () => { for (const s of [1, -1]) m.sweep("gutter", "x", gutter(s), X(L - 0.002), gutter(s), X(-0.03)); });
  // on the slant between the side and the roof, t from its foot (0) to its top (1)
  const dz = SHOULDER[0] - BODY.W, dy = SHOULDER[1] - BODY.S, l = Math.hypot(dz, dy);
  const slant = (mat: string, s: number, d0: number, d1: number, t0: number, t1: number, proud: number): void => {
    const P = (d: number, t: number): Vec3 => [X(d), BODY.S + dy * t - (dz / l) * proud, s * (BODY.W + dz * t + (dy / l) * proud)];
    m.facets(mat, [P(d0, t0), P(d1, t0), P(d1, t1), P(d0, t0), P(d1, t1), P(d0, t1)], [0, 1, s]);
  };
  m.scope("hatches", () => {
    for (const s of [1, -1]) {
      if (end) { slant("seam", s, tip(0.95), tip(1.6), 0.34, 0.82, 0.007); slant("redDark", s, tip(0.98), tip(1.57), 0.38, 0.78, 0.009); }
      // the air inlets: a pale louvre beside a dark one
      for (const d of end ? [tip(7.0), tip(14.0)] : [5.0, L - 6.2]) {
        slant("hatchPale", s, d, d + 0.58, 0.3, 0.72, 0.007); slant("hatchDark", s, d + 0.6, d + 1.18, 0.3, 0.72, 0.007);
        for (const k of [1, 2, 3]) { slant("roofRib", s, d + 0.02, d + 0.56, 0.3 + 0.105 * k - 0.012, 0.3 + 0.105 * k, 0.009); slant("seal", s, d + 0.62, d + 1.16, 0.3 + 0.105 * k - 0.012, 0.3 + 0.105 * k, 0.009); }
      }
    }
  });
}

/** A ribbed insulator from y0 to y1. */
function insulator(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r = 0.075): void {
  const n = Math.max(2, Math.round((y1 - y0) / 0.08)), h = (y1 - y0) / n;
  m.prism("insulator", ngon(8, r * 0.55, 0, x, z), y0, y1);
  for (let i = 0; i < n; i++) { m.loft("insulator", ngon(8, r, 0, x, z), y0 + h * (i + 0.25), ngon(8, r * 0.6, 0, x, z), y0 + h * (i + 0.8), false); m.cap("insulator", ngon(8, r, 0, x, z), y0 + h * (i + 0.25), false); }
}

/** Where the 474.3's pantograph stands, d from the body's +X end. */
export const PANTOGRAPH_D = 16.55;

/** What stands in the dual-system middle car's wells: six white cylinders and a case in front, the main switch and its lines behind. */
function wells(m: MeshBuilder, X: At, L: number): void {
  const y = WELL.floor + 0.002;
  m.scope("well walls", () => { for (const [a, e] of [[WELL.from, WELL.to], [L - WELL.to, L - WELL.from]]) for (const s of [1, -1]) block(m, "wellG", ...span(X(a!), X(e!)), y - 0.03, 3.636, ...side(s, WELL.z - 0.012, WELL.z + 0.018)); });
  m.scope("front well", () => {
    block(m, "wellG", ...span(X(WELL.from + 0.01), X(WELL.to - 0.01)), y - 0.03, y + 0.008, -WELL.z + 0.02, WELL.z - 0.02);
    for (let i = 0; i < 2; i++) for (const z of [-0.62, 0, 0.62]) {
      const a = 0.42 + i * 0.95, ring = ngon(12, 0.2, Math.PI / 12, z, y + 0.215);
      m.sweep("hatchPale", "x", ring, X(a), ring, X(a + 0.78));
      for (const q of [0.14, 0.6]) block(m, "roofRib", ...span(X(a + q), X(a + q + 0.05)), y, y + 0.1, z - 0.2, z + 0.2);
    }
    block(m, "hatchPale", ...span(X(2.45), X(3.12)), y, y + 0.27, -0.75, 0.75);
    for (const z of [-0.4, 0, 0.4]) block(m, "roofRib", ...span(X(2.5), X(3.07)), y + 0.268, y + 0.285, z - 0.12, z + 0.12);
  });
  m.scope("rear well", () => {
    block(m, "wellG", ...span(X(L - WELL.from - 0.01), X(L - WELL.to + 0.01)), y - 0.03, y + 0.008, -WELL.z + 0.02, WELL.z - 0.02);
    // the red frame the pantograph's insulators stand on
    for (const z of [-0.62, 0.62]) block(m, "body", ...span(X(PANTOGRAPH_D - 0.8), X(PANTOGRAPH_D + 0.8)), y + 0.008, y + 0.05, z - 0.03, z + 0.03);
    // the main switch and the arresters by the end wall
    for (const [d, z, h] of [[17.72, 0.42, 0.4], [17.72, -0.1, 0.4], [17.5, -0.75, 0.3]]) insulator(m, X(d!), z!, y + 0.008, y + h!, 0.11);
    m.rod("pantograph", [X(17.72), y + 0.42, 0.44], [X(17.72), y + 0.42, -0.12], 0.03, 6);
    m.rod("pantograph", [X(17.72), y + 0.4, -0.1], [X(17.5), y + 0.31, -0.75], 0.02, 5);
    m.rod("pantograph", [X(17.5), y + 0.31, -0.75], [X(17.05), y + 0.3, -0.48], 0.02, 5);
    block(m, "roofRib", ...span(X(17.4), X(17.95)), y, y + 0.16, 0.66, 0.98);
  });
}

// ---------------------------------------------------------------------------
// the sides

/** The dark number and the marks on side s; text reads toward +X on the +Z side. */
function marks(m: MeshBuilder, b: SliceBody, X: At, s: number, end: boolean): void {
  const L = b.length, lay = (mat: string, pts: readonly Pt[], proud: number): void => sideDecal(m, b, X, s, mat, fan(pts), proud);
  const lay3 = (mat: string, tris: Pt[], proud: number): void => sideDecal(m, b, X, s, mat, tris, proud);
  if (end) {
    m.scope("cab door", () => {
      const [a, e] = [tip(0.98), tip(1.375)];
      lay("seal", rect(a, e, 1.72, 3.0), 0.006);
      lay("glass", rect(a + 0.045, e - 0.045, 1.765, 2.955), 0.009);
      // the door's outline, its red-and-white grips either side
      for (const d of [tip(0.79), tip(1.5)]) lay("seam", rect(d - 0.005, d + 0.005, BODY.Y, 3.09), 0.005);
      sidePanel(m, b, X, s, "doorG", tip(0.83), tip(0.865), 1.35, 1.72, 0.045, 0.02);
      for (const y of [1.37, 1.67]) sidePanel(m, b, X, s, "doorG", tip(0.83), tip(0.865), y, y + 0.03, 0.03, 0.03);
      sidePanel(m, b, X, s, "doorG", tip(0.87), tip(0.99), 1.53, 1.56, 0.03, 0.012);
    });
    m.scope("emblem", () => {
      // the green S, "Bahn Hamburg", the DB mark; it begins at the reader's left
      const dir = -s, d0 = tip(2.42) - dir * 0.62, disc = (r: number): Pt[] => ngon(12, r, 0, d0, 1.6).map((p): Pt => [p[0], p[1]]);
      lay("white", disc(0.115), 0.005); lay("signGreen", disc(0.1), 0.0075);
      sideLettering(m, b, X, s, "S", d0, 1.535, 0.13, "white", 0.01, 0.024);
      lay3("white", strokeText("Bahn Hamburg", 0.15, 1.545, 0.115, 0.054, 0.021, false, 0.017).map((p): Pt => [d0 + dir * p[0], p[1]]), 0.005);
      sideLettering(m, b, X, s, "DB", d0 + dir * 1.17, 1.555, 0.085, "white", 0.005, 0.016);
      const [p, q] = [d0 + dir * 1.17 - 0.08, d0 + dir * 1.17 + 0.08];
      for (const r of [rect(p, q, 1.527, 1.537), rect(p, q, 1.658, 1.668), rect(p - 0.01, p, 1.527, 1.668), rect(q, q + 0.01, 1.527, 1.668)]) lay("white", r, 0.005);
    });
  }
  // the slim joint between the white band and the grey skirt, the panels' joints over the bogies
  lay("seamPale", rect(0, L, BODY.Y - 0.004, BODY.Y + 0.004), 0.003);
}

/** A bar across the upper quarter of every opening window. */
function transoms(m: MeshBuilder, b: SliceBody, X: At, windows: ReadonlyArray<readonly [number, number]>): void {
  m.scope("window bars", () => { for (const s of [1, -1]) for (const w of windows) sideDecal(m, b, X, s, "seal", fan(rect(w[0] + 0.04, w[1] - 0.04, 2.615, 2.64)), 0.0145); });
}

// ---------------------------------------------------------------------------
// the skirt and what hangs under the floor

const FOOT = 0.59;
/** The skirt's deep sections: d of the top's ends and of the foot's. */
const deep = (end: boolean, L: number): ReadonlyArray<readonly [number, number, number, number]> =>
  end ? [[tip(3.02), tip(6.26), tip(3.48), tip(6.07)], [tip(17.2), tip(20.85), tip(17.6), tip(20.4)]] : [[1.0, 4.3, 1.42, 3.85], [L - 4.3, L - 1.0, L - 3.85, L - 1.42]];

function underfloor(m: MeshBuilder, X: At, end: boolean, L: number, trucks: readonly number[]): void {
  m.scope("skirt", () => {
    for (const s of [1, -1]) for (const [a, e, p, q] of deep(end, L)) {
      const z = BODY.W, top = BODY.B + 0.004;
      m.slab("skirtG", [[X(a), top, s * z], [X(e), top, s * z], [X(q), FOOT, s * (z - 0.008)], [X(p), FOOT, s * (z - 0.008)]], [0, 0, -s * 0.035]);
      // its bevelled lower edge, the jacking point, the notices
      const on = (mat: string, d0: number, d1: number, y0: number, y1: number): void => {
        const o = (y: number): number => s * (z + 0.002 - (0.008 * (top - y)) / (top - FOOT));
        m.facets(mat, [[X(d0), y0, o(y0)], [X(d1), y0, o(y0)], [X(d1), y1, o(y1)], [X(d0), y0, o(y0)], [X(d1), y1, o(y1)], [X(d0), y1, o(y1)]], [0, 0, s]);
      };
      const mid = (p + q) / 2, k = Math.sign(L / 2 - mid);
      on("seamPale", p + 0.03, q - 0.03, FOOT + 0.012, FOOT + 0.022);
      on("under", mid - k * 0.62 - 0.09, mid - k * 0.62 + 0.09, FOOT + 0.05, FOOT + 0.17);
      on("white", mid - k * 0.42 - 0.055, mid - k * 0.42 + 0.055, 0.73, 0.83);
      on("white", mid + k * 0.75 - 0.03, mid + k * 0.75 + 0.03, 0.66, 0.77);
    }
  });
  const reach = 1.75, from = trucks[0]! + reach, to = trucks[1]! - reach;
  // cases side by side from bogie to bogie, their brown sides leaning in under the floor
  const n = end ? 6 : 4, w = (to - from) / n;
  m.scope("underfloor", () => {
    block(m, "under", ...span(X(from), X(to)), 0.5, BODY.B - 0.002, -0.5, 0.5);
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const a = from + i * w + 0.03, e = a + w - 0.06, lo = i % 3 === 1 ? 0.4 : 0.34, z0 = 1.4, z1 = 1.24;
      const ring: [number, number][] = [[s * 0.45, lo], [s * z1, lo], [s * z0, BODY.B - 0.004], [s * 0.45, BODY.B - 0.004]];
      const [x0, x1] = span(X(a), X(e));
      m.scope("case", () => m.sweep("caseBrown", "x", ring, x0, ring, x1));
      // the slanted side's frame lines and its louvres
      const P = (d: number, t: number, o: number): Vec3 => [X(d), lo + (BODY.B - 0.004 - lo) * t - 0.29 * o, s * (z1 + (z0 - z1) * t + o)];
      const lie = (mat: string, d0: number, d1: number, t0: number, t1: number): void => m.facets(mat, [P(d0, t0, 0.004), P(d1, t0, 0.004), P(d1, t1, 0.004), P(d0, t0, 0.004), P(d1, t1, 0.004), P(d0, t1, 0.004)], [0, -0.3, s]);
      lie("caseDark", a + 0.02, e - 0.02, 0.84, 0.9);
      if (i % 2 === 0) for (let k = 0; k < 4; k++) lie("caseDark", a + 0.2, e - 0.2, 0.2 + 0.14 * k, 0.27 + 0.14 * k);
      else for (const d of [a + 0.12, (a + e) / 2 - 0.02, e - 0.16]) lie("caseDark", d, d + 0.04, 0.08, 0.8);
    }
  });
  if (end) m.scope("steps", () => {
    // the cab's ladder behind the apron
    for (const s of [1, -1]) {
      const z = (a: number, e: number): [number, number] => side(s, a, e);
      for (const d of [0.94, 1.33]) block(m, "silverLow", ...span(X(tip(d)), X(tip(d + 0.03))), 0.44, BODY.B - 0.002, ...z(1.36, 1.44));
      for (const y of [0.44, 0.65]) block(m, "caseBrown", ...span(X(tip(0.97)), X(tip(1.33))), y, y + 0.03, ...z(1.2, 1.43));
    }
  });
}

/** The leading bogie's collector shoes, seen beside it ahead of the deep skirt (the rear bogie's, if it has any, do not show). */
function shoes(m: MeshBuilder, xc: number): void {
  m.scope("collector shoes", () => {
    // a red box on a beam beside the frame, the shoe on its hook reaching down and out to the conductor rail
    for (const s of [1, -1]) {
      const x0 = xc + 0.1, x1 = xc + 0.82, z = (a: number, e: number): [number, number] => side(s, a, e);
      block(m, "boxG", xc - 0.1, xc + 0.95, 0.5, 0.58, ...z(1.07, 1.2));
      m.slab("shoeRed", [[x0, 0.44, s * 1.45], [x1, 0.44, s * 1.45], [x1 - 0.1, 0.62, s * 1.4], [x0 + 0.06, 0.62, s * 1.4]], [0, 0, -s * 0.2]);
      m.slab("yellow", [[x0 + 0.12, 0.49, s * 1.442], [x0 + 0.22, 0.49, s * 1.442], [x0 + 0.17, 0.575, s * 1.419]], [0, 0, -s * 0.004]);
      m.rod("boxG", [x0 + 0.45, 0.46, s * 1.38], [x0 + 0.45, 0.24, s * 1.4], 0.03, 6);
      m.rod("boxG", [x0 + 0.45, 0.24, s * 1.4], [x0 + 0.38, 0.19, s * 1.46], 0.025, 6);
      block(m, "steel", x0 + 0.22, x0 + 0.52, 0.17, 0.2, ...z(1.38, 1.5));
    }
  });
}

/** Everything the series kit leaves to the class 474 on a car. */
export function db474Fittings(m: MeshBuilder, b: SliceBody, X: At, car: { end: boolean; length: number; trucks: readonly number[] }, dual: boolean, windows: ReadonlyArray<readonly [number, number]>): void {
  const deepWells = dual && !car.end;
  m.scope("roof", () => { roof(m, b, X, car.end, deepWells); if (deepWells) wells(m, X, car.length); });
  for (const s of [1, -1]) m.scope(s > 0 ? "right marks" : "left marks", () => marks(m, b, X, s, car.end));
  transoms(m, b, X, windows);
  underfloor(m, X, car.end, car.length, car.trucks);
  if (car.end) shoes(m, X(car.trucks[0]!));
}

// ---------------------------------------------------------------------------
// the bogies

/** Half the wheelbase of the motored and of the running bogie; the wheels' radius. */
export const BOGIE = { motor: 1.15, running: 0.9, r: 0.427 } as const;

/** A bogie at xc: box side frames cranked down between the wheels, axle boxes in rubber springs, air springs up to the floor. */
export function db474Bogie(m: MeshBuilder, xc: number, motored: boolean): void {
  const half = motored ? BOGIE.motor : BOGIE.running, r = BOGIE.r, N = 20, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(14, r * 0.8, 0, x, ay), side(s, 0.8, 0.82));
    }
    extrude(m, "bogie", "z", ngon(10, 0.25, 0, x, ay), motored ? [-0.45, -0.25] : [0.2, 0.3]);
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const over = half + 0.36;
      const top: Pt[] = [[-over, 0.72], [-half + 0.32, 0.76], [-0.42, 0.62], [0.42, 0.62], [half - 0.32, 0.76], [over, 0.72]];
      const low: Pt[] = [[-over, 0.6], [-half + 0.32, 0.56], [-0.42, 0.36], [0.42, 0.36], [half - 0.32, 0.56], [over, 0.6]];
      const at = (p: readonly Pt[]): [number, number][] => p.map((q): [number, number] => [xc + q[0], q[1]]);
      plate(m, "bogie", at(top), at(low), ...side(s, 0.9, 1.08));
      for (const e of [-1, 1]) {
        const x = xc + e * half;
        m.scope("axle box", () => {
          extrude(m, "boxG", "z", ngon(10, 0.16, 0, x, ay), side(s, 0.84, 1.13));
          extrude(m, "spring", "z", ngon(8, 0.09, 0, x, ay), side(s, 1.13, 1.16));
          for (const q of [-0.2, 0.2]) m.prism("spring", ngon(8, 0.075, 0, x + q, s * 0.99), ay - 0.04, 0.63);
          block(m, "boxG", x - 0.28, x + 0.28, ay - 0.1, ay - 0.03, ...side(s, 0.92, 1.06));
        });
        // the brake unit hanging before the wheel
        block(m, "boxG", ...span(xc + e * (half - 0.56), xc + e * (half - 0.44)), 0.3, 0.56, ...side(s, 0.68, 0.8));
      }
      m.scope("suspension", () => {
        m.prism("spring", ngon(12, 0.27, 0, xc, s * 0.98), 0.62, BODY.B - 0.004);
        m.cap("spring", ngon(12, 0.27, 0, xc, s * 0.98), 0.62, false);
        m.rod("damper", [xc - 0.62, 0.6, s * 1.17], [xc - 0.05, 0.62, s * 1.17], 0.05, 8);
        m.rod("steel", [xc - 0.05, 0.62, s * 1.17], [xc + 0.5, 0.64, s * 1.17], 0.026, 6);
        for (const q of [-0.62, 0.5]) block(m, "bogie", xc + q - 0.04, xc + q + 0.04, 0.54, 0.7, ...side(s, 1.08, 1.22));
      });
    }
    for (const dx of [-0.24, 0.24]) block(m, "bogie", xc + dx - 0.11, xc + dx + 0.11, 0.4, 0.62, -0.9, 0.9);
    for (const e of [-1, 1]) block(m, "bogie", ...span(xc + e * (half + 0.44), xc + e * (half + 0.54)), 0.6, 0.71, -1.08, 1.08);
    for (const e of [-1, 1]) for (const s of [-1, 1]) block(m, "bogie", ...span(xc + e * (half + 0.34), xc + e * (half + 0.45)), 0.61, 0.7, ...side(s, 0.92, 1.06));
  });
  if (motored) m.scope("motors", () => { for (const e of [-1, 1]) { const q = ngon(10, 0.24, 0, xc + e * (half - 0.56), 0.5); m.sweep("bogie", "z", q, -0.24, q, 0.6); } });
}
