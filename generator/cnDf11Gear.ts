// The DF11's (cnDf11.ts) lower half: under each cab the grey apron with the striped plough and the
// automatic coupler; between them the three-axle bogies with their deep plate frames, the boxes
// beside them, the battery box over the fuel tank and the big air cylinder lying across.
//
// Read through the cameras fitted in cnDf11Cab.ts (0052 and 0160 agree within 5 cm): brackets under the side sill
// 5.4 - 6.2 m from the middle with the eye at 5.87, the open-framed box ahead of the outer axle 8.35 - 8.8 m,
// the low one behind the inner axle 2.56 - 3.0 m; the battery box -2.23 .. 1.77 m, the cylinder's domed end at
// 2.02 m, 0.52 m across. Triangulated between 0052 and 0160, the brackets are flush
// with the body, the battery box 5 cm and the boxes 10 - 15 cm inside it. The bogie from the square-on close-up at 209 px/m: outboard spring low, inboard
// spring high on every box, the frame 0.83 - 1.18 m, a long link from the middle axle to the frame's outer arm, blue dampers.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { c, rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { coil } from "./cd163.ts";
import { DF11_FOOT, DF11_Y0, S_BREAKS, df11AtX, df11Skirt, onCab, trisOn, type Pt } from "./cnDf11Cab.ts";

/** Half the length over the coupler faces (21.25 m). */
export const DF11_HALF = 21.25 / 2;
export const DF11_PIVOT = 5.9;
export const DF11_COUPLER_Y = 0.88;
const WHEEL_R = 0.525;
const AXLES: readonly number[] = [-2.0, 0, 2.0];

export const DF11_GEAR_PALETTE: Record<string, MaterialSpec> = {
  gear: c("#3b4044", 0.8),
  gearLight: c("#4d5459", 0.75),
  gearDark: c("#2b2a28", 0.9),
  bracket: c("#646c70", 0.7),
  tank: c("#636b6f", 0.65),
  tankLow: c("#4b4f50", 0.8),
  apron: c("#5f6d78", 0.6),
  apronLight: c("#6d7c87", 0.6),
  plough: c("#f0ece2", 0.55),
  ploughRed: c("#cf2a2b", 0.55),
  handle: c("#cf2a2b", 0.55),
  knuckle: c("#3b3734", 0.75),
  hose: c("#232322", 0.85),
  cock: c("#a9aeb0", 0.5),
  damper: c("#22386f", 0.55),
  tyre: c("#4d433b", 0.65),
  wheelDisc: c("#3b332c", 0.8),
};

// --- under the cab ----------------------------------------------------------------------------------------

const STEP = 0.674, PILOT_FOOT = 0.18;
/** The apron's two plates: the upper one drawn in under the body, the lower one standing proud and leaning forward. */
const upper: Place = (s, y, d) => { const p = onCab(s, DF11_FOOT, d - 0.014); return [p[0] - (DF11_FOOT - y) * 0.06, y, p[2]]; };
const lower: Place = (s, y, d) => { const p = onCab(s, DF11_FOOT, d); return [p[0] + (STEP - y) * 0.36, y, p[2]]; };
/** The plough's upper edge [|s|, y], an arched gable. */
const PLOUGH: readonly Pt[] = [[0, 0.655], [0.31, 0.59], [0.53, 0.52], [0.8, 0.425], [1.02, 0.33], [1.2, 0.225]];

/** `q` cut to the side of the line from a to b that lies on its left. */
function clip(q: readonly Pt[], a: Pt, b: Pt): Pt[] {
  const d = (p: Pt): number => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const out: Pt[] = [];
  for (let i = 0; i < q.length; i++) {
    const p = q[i]!, r = q[(i + 1) % q.length]!, [e, f] = [d(p), d(r)];
    if (e >= 0) out.push(p);
    if ((e > 1e-9 && f < -1e-9) || (e < -1e-9 && f > 1e-9)) { const t = e / (e - f); out.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]); }
  }
  return out;
}

function plough(m: MeshBuilder): void {
  // each half a fan of slanting bars, white and red by turns, meeting in chevrons on the middle line
  const halfPlate: Pt[] = [[0, PILOT_FOOT + 0.003], [1.2, PILOT_FOOT + 0.003], ...[...PLOUGH].reverse()];
  const slope = 1.6, pitch = 0.19;
  const tris: Record<string, Pt[]> = { plough: [], ploughRed: [] };
  for (let i = 0; i < 14; i++) {
    const top = 0.33 + i * pitch;
    const line = (y: number): [Pt, Pt] => [[0, y], [2, y - 2 * slope]];
    const [a, b] = line(top), [e, f] = line(top - pitch);
    const q = clip(clip(halfPlate, b, a), e, f);
    if (q.length < 3) continue;
    const mat = i % 2 === 0 ? "plough" : "ploughRed";
    for (let k = 1; k + 1 < q.length; k++) for (const g of [-1, 1]) for (const p of [q[0]!, q[k]!, q[k + 1]!]) tris[mat]!.push([g * p[0], p[1]]);
  }
  for (const mat of ["plough", "ploughRed"]) trisOn(m, mat, tris[mat]!, 0.005, lower);
  const slots: Ring[] = [];
  const w = 0.042;
  for (const g of [-1, 1]) {
    for (const [z, y0, y1] of [[0.104, 0.22, 0.56], [0.292, 0.22, 0.482], [0.479, 0.222, 0.404], [0.673, 0.222, 0.325]] as const) slots.push(roundRect(g * z - w, g * z + w, y0, y1, w, 2));
    for (const [z, y0, y1] of [[0.86, 0.41, 0.593], [1.11, 0.298, 0.596]] as const) slots.push(roundRect(g * z - w, g * z + w, y0, y1, w, 2));
  }
  surfaceDecal(m, "black", lower, [1, 0, 0], slots, 0.01);
}

/** Everything under the face of the +x cab. */
export function df11Front(m: MeshBuilder): void {
  m.scope("apron", () => {
    const back = (y: number): number => 9.66 - (y - 0.26) * 0.55;
    df11Skirt(m, "apron", upper, STEP - 0.03, DF11_FOOT + 0.002, df11AtX(back(STEP), DF11_FOOT), df11AtX(back(DF11_FOOT), DF11_FOOT));
    df11Skirt(m, "apronLight", lower, PILOT_FOOT, STEP, df11AtX(9.5, DF11_FOOT), df11AtX(back(STEP), DF11_FOOT));
    // the lower plate's upper edge, and the tread along its foot with the wider steps at the corners
    const end = df11AtX(back(STEP), DF11_FOOT), cuts = [-end, ...S_BREAKS.filter((s) => Math.abs(s) < end - 0.02), end];
    m.facets("apronLight", cuts.slice(1).flatMap((b, i): Vec3[] => { const a = cuts[i]!; const q = [lower(a, STEP, 0), lower(b, STEP, 0), lower(b, STEP, -0.09), lower(a, STEP, -0.09)]; return [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!]; }), [0, 1, 0]);
    const x = lower(0, PILOT_FOOT, 0)[0];
    block(m, "gearDark", x - 0.06, x + 0.07, 0.125, PILOT_FOOT + 0.002, -1.22, 1.22);
    for (const g of [-1, 1]) block(m, "gearDark", x - 0.05, x + 0.2, 0.145, 0.175, ...side(g, 0.72, 1.3));
    // the plate round the coupler
    block(m, "apron", 9.6, 9.78, 0.69, 1.11, -0.27, 0.27);
    block(m, "gearDark", 9.0, 9.62, 0.72, 1.12, -0.95, 0.95);
  });
  m.scope("plough", () => plough(m));
  m.scope("coupler", () => coupler(m));
  m.scope("brake cocks", () => {
    for (const z of [-0.88, -0.53, 0.53, 0.88]) {
      m.rod("cock", [9.68, 0.97, z], [9.83, 0.965, z], 0.042, 5);
      m.rod("cock", [9.82, 0.985, z], [9.89, 0.9, z], 0.034, 5);
      m.rod("handle", [9.83, 1.0, z], [9.84, 0.965, z + Math.sign(z) * 0.14], 0.013, 3);
    }
  });
  m.scope("hoses", () => {
    // level rings down the hose, each shared by the lengths it joins
    const run = (pts: readonly Vec3[], r: number): void => {
      const ring = (i: number): Ring => ngon(5, r, 0, pts[i]![0], pts[i]![2]);
      for (let i = 1; i < pts.length; i++) m.loft("hose", ring(i), pts[i]![1], ring(i - 1), pts[i - 1]![1], i === 1);
      m.cap("hose", ring(pts.length - 1), pts[pts.length - 1]![1], false);
    };
    for (const g of [-1, 1]) run([[9.885, 0.91, g * 0.53], [9.97, 0.7, g * 0.52], [10.02, 0.46, g * 0.5], [9.99, 0.3, g * 0.46]], 0.025);
    // the train brake pipe's, longer and thicker
    m.rod("handle", [9.7, 0.88, -0.4], [9.86, 0.8, -0.37], 0.045, 6);
    run([[9.85, 0.81, -0.37], [10.0, 0.66, -0.31], [10.07, 0.42, -0.23], [10.0, 0.25, -0.16]], 0.034);
  });
  m.scope("uncoupling rod", () => {
    m.rod("gear", [10.05, 0.69, 0.05], [9.86, 0.79, 0.45], 0.013, 4);
    m.rod("gear", [9.86, 0.79, 0.45], [9.84, 0.8, 0.72], 0.013, 4);
    m.rod("handle", [9.84, 0.8, 0.72], [9.84, 0.81, 1.08], 0.016, 4);
    m.rod("handle", [9.84, 0.81, 1.08], [9.85, 0.58, 1.1], 0.016, 4);
    block(m, "gear", 9.7, 9.86, 0.78, 0.9, 0.9, 0.95);
  });
}

function coupler(m: MeshBuilder): void {
  const y = DF11_COUPLER_Y, X = DF11_HALF;
  block(m, "knuckle", 9.7, X - 0.3, y - 0.1, y + 0.1, -0.12, 0.12);
  // a chamfered casting with the jaw open to one side and the knuckle in it
  const head: ReadonlyArray<readonly [number, number]> = [[0.44, -0.11], [0.34, -0.17], [0.1, -0.18], [0, -0.13], [0, -0.03], [0.12, 0.01], [0.12, 0.11], [0.34, 0.17], [0.44, 0.11]];
  const ring = head.map(([d, z]): [number, number] => [X - d, -z]);
  m.scope("head", () => {
    m.prism("knuckle", ring, y - 0.17, y + 0.13);
    m.cap("knuckle", ring, y - 0.17, false);
    const k = ngon(6, 0.075, 0, X - 0.1, -0.12);
    m.prism("knuckle", k, y - 0.2, y + 0.165);
    m.cap("knuckle", k, y - 0.2, false);
    block(m, "knuckle", X - 0.42, X - 0.32, y + 0.12, y + 0.22, -0.04, 0.04);
  });
  // the carrier's ears and its yoke
  for (const s of [-1, 1]) block(m, "gear", 9.76, 9.98, y - 0.15, y + 0.17, ...side(s, 0.19, 0.24));
  block(m, "gear", 9.76, 9.98, y - 0.24, y - 0.15, -0.24, 0.24);
}

// --- the bogies ---------------------------------------------------------------------------------------------

/** A drum lying across the track with its outer end closed (the inner one is against the frame). */
function drum(m: MeshBuilder, mat: string, q: Ring, s: number, z0: number, z1: number): void {
  m.sweep(mat, "z", q, s * z0, q, s * z1, false);
  m.facets(mat, q.slice(1, -1).flatMap((p, i): Vec3[] => [[q[0]![0], q[0]![1], s * z1], [p[0], p[1], s * z1], [q[i + 2]![0], q[i + 2]![1], s * z1]]), [0, 0, s]);
}

/** One wheelset; the casting of each box hangs from a low seat on its outer side `o` to a high one, a spring on either. */
function wheelset(m: MeshBuilder, x: number, o: number): void {
  const N = 16, ay = WHEEL_R * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    m.sweep("gearDark", "z", ngon(6, 0.09, 0, x, ay), -0.7, ngon(6, 0.09, 0, x, ay), 0.7, false);
    for (const s of [-1, 1]) {
      sweepZ(m, "tyre", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      surfaceDecal(m, "wheelDisc", (u, y, d) => [u, y, s * (0.8 + d)], [0, 0, s], [ngon(12, WHEEL_R * 0.87, 0, x, ay) as Ring], 0.005);
      const belly: Ring = [[-0.2, 0.62], [-0.5, 0.52], [-0.5, 0.44], [-0.14, 0.2], [0.26, 0.17], [0.53, 0.25], [0.53, 0.33]];
      sweepZ(m, "gearLight", belly.map(([a, y]): [number, number] => [x + o * a, y]), side(s, 0.96, 1.34));
      drum(m, "gear", ngon(10, 0.205, Math.PI / 10, x, ay), s, 0.82, 1.38);
      drum(m, "gearLight", ngon(8, 0.15, 0, x, ay), s, 1.38, 1.405);
      m.scope("springs", () => {
        coil(m, "gearLight", x + o * 0.365, s * 1.2, 0.33, 0.68, 0.135, 2, 5);
        coil(m, "gearLight", x - o * 0.35, s * 1.2, 0.5, 0.82, 0.125, 1, 5);
        block(m, "gear", x + o * 0.365 - 0.15, x + o * 0.365 + 0.15, 0.675, 0.825, ...side(s, 1.01, 1.36));
      });
    }
  });
}

function bogie(m: MeshBuilder, e: number): void {
  const xc = e * DF11_PIVOT;
  const out = (a: number): number => (a === 0 ? e : Math.sign(a));
  m.bogie(() => {
    for (const a of AXLES) wheelset(m, xc + a, out(a));
    for (const s of [-1, 1]) {
      m.scope("frame", () => {
        // the deep plate close under the sill, its flange along the foot
        sweepZ(m, "gear", [[xc - 2.72, 0.9], [xc - 2.5, 0.83], [xc + 2.5, 0.83], [xc + 2.72, 0.9], [xc + 2.72, 1.14], [xc - 2.72, 1.14]], side(s, 0.9, 1.33));
        block(m, "gearLight", xc - 2.6, xc + 2.6, 0.805, 0.836, ...side(s, 0.88, 1.37));
        // the legs that guide the boxes, tapering and leaning toward them, and the brake gear between the wheels
        for (const dx of [-1.38, -0.62, 0.62, 1.38]) {
          const t = Math.sign(dx) * (Math.abs(dx) > 1 ? 1 : -1);
          sweepZ(m, "gearLight", [[xc + dx - 0.08 + t * 0.07, 0.37], [xc + dx + 0.08 + t * 0.07, 0.37], [xc + dx + 0.12, 0.82], [xc + dx - 0.12, 0.82]], side(s, 1.0, 1.29));
        }
        for (const dx of [-1, 1]) {
          block(m, "gearLight", xc + dx - 0.16, xc + dx + 0.16, 0.32, 0.74, ...side(s, 0.75, 1.24));
          block(m, "gearDark", xc + dx - 0.25, xc + dx + 0.25, 0.42, 0.8, ...side(s, 0.68, 0.9));
          surfaceDecal(m, "gearDark", (x, y, d) => [x, y, s * (1.24 + d)], [0, 0, s], [rect(xc + dx - 0.08, 0.44, xc + dx + 0.08, 0.62)], 0.005);
        }
      });
      m.scope("dampers", () => {
        for (const a of [-2, 2]) {
          // upright over the outer boxes
          m.rod("damper", [xc + a, 0.63, s * 1.46], [xc + a, 0.9, s * 1.46], 0.052, 6);
          m.rod("damper", [xc + a, 0.9, s * 1.46], [xc + a, 1.19, s * 1.46], 0.034, 5, false);
          block(m, "gearLight", xc + a - 0.06, xc + a + 0.06, 0.58, 0.65, ...side(s, 1.3, 1.5));
        }
        // the yaw damper lying along the frame on the side away from the cab, and the thin upright ones
        const x = xc - e * 0.95;
        m.rod("damper", [x - 0.26, 1.02, s * 1.42], [x + 0.14, 1.02, s * 1.42], 0.05, 6);
        m.rod("gearLight", [x + 0.13, 1.02, s * 1.42], [x + 0.36, 1.02, s * 1.42], 0.028, 5);
        block(m, "gearLight", x - 0.33, x - 0.25, 0.93, 1.09, ...side(s, 1.3, 1.47));
        m.rod("damper", [xc + e * 1.22, 0.84, s * 1.42], [xc + e * 1.22, 1.19, s * 1.42], 0.05, 6);
      });
    }
    m.scope("traction motors", () => {
      for (const dx of [-1, 1]) block(m, "gearDark", xc + dx - 0.12, xc + dx + 0.12, 0.6, 1.06, -0.9, 0.9);
      for (const a of AXLES) { const q = ngon(6, 0.33, 0, xc + a + (a > 0.1 ? -0.56 : 0.56), 0.6); m.sweep("gearDark", "z", q, -0.6, q, 0.6); }
      for (const g of [-1, 1]) block(m, "gear", xc + g * 2.66 - 0.07, xc + g * 2.66 + 0.07, 0.84, 1.09, -0.9, 0.9);
    });
  });
}

// --- beside and between them --------------------------------------------------------------------------------

/** The bogies and what hangs between and beside them. */
export function df11Underframe(m: MeshBuilder): void {
  const top = DF11_Y0 + 0.03; // the hangers end inside the body
  m.scope("frame", () => {
    for (const s of [-1, 1]) block(m, "gearDark", -9.1, 9.1, 1.11, top - 0.01, ...side(s, 0.7, 1.28));
    for (const x of [-8.95, -2.95, 2.95, 8.95]) block(m, "gearDark", x - 0.1, x + 0.1, 0.8, top - 0.015, -0.93, 0.93);
  });
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e)); });
  m.scope("bogie brackets", () => {
    // a tapering plate under each side sill with its eye, its foot on the middle axle's box, and
    // the link running outward to the frame's arm; a plain hanger on its other side
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const q = (pts: Ring): Ring => pts.map(([x, y]) => [e * x, y]);
        const z = side(s, 1.44, 1.58);
        sweepZ(m, "bracket", q([[5.4, top], [5.4, 1.12], [5.69, 0.77], [5.97, 0.77], [6.2, 1.12], [6.2, top]]), z);
        sweepZ(m, "bracket", q([[5.71, 0.78], [5.77, 0.62], [5.92, 0.62], [5.95, 0.78]]), side(s, 1.4, 1.5));
        const pl: Place = (x, y, d) => [x, y, s * (1.58 + d)];
        surfaceDecal(m, "gear", pl, [0, 0, s], [ngon(8, 0.1, 0, e * 5.84, 1.05) as Ring], 0.005);
        surfaceDecal(m, "black", pl, [0, 0, s], [ngon(8, 0.068, 0, e * 5.84, 1.05) as Ring], 0.01);
        m.rod("bracket", [e * 5.9, 0.7, s * 1.45], [e * 6.88, 0.7, s * 1.45], 0.05, 6, false);
        m.rod("gearLight", [e * 6.89, 0.63, s * 1.45], [e * 6.89, 0.77, s * 1.45], 0.13, 7);
        block(m, "gear", ...side(e, 6.78, 7.02), 0.56, 0.81, ...side(s, 1.1, 1.34));
        sweepZ(m, "bracket", q([[4.06, top], [4.16, 0.88], [4.28, 0.88], [4.36, 0.98], [4.36, top]]), side(s, 1.48, 1.56));
        // the sand pipe's drum over the outer axle
        m.rod("gearLight", [e * 8.2, 0.8, s * 1.36], [e * 8.2, 1.1, s * 1.36], 0.1, 7);
      }
  });
  m.scope("bogie boxes", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        // ahead of the outer axle: a box in an open steel frame, its treads standing out
        const [x0, x1] = side(e, 8.34, 8.8);
        block(m, "gear", x0 + 0.06, x1 - 0.06, 0.47, 0.9, ...side(s, 0.95, 1.36));
        for (const x of [x0, x1]) block(m, "bracket", x - 0.022, x + 0.022, 0.43, 0.93, ...side(s, 1.4, 1.46));
        for (const y of [0.4, 0.92]) block(m, "bracket", x0 - 0.03, x1 + 0.03, y, y + 0.035, ...side(s, 0.95, 1.5));
        block(m, "gearDark", ...side(e, 8.42, 8.72), 0.95, top, ...side(s, 0.97, 1.27));
        // behind the inner axle: the low square one
        block(m, "bracket", ...side(e, 2.57, 2.98), 0.56, 0.88, ...side(s, 0.85, 1.42));
        block(m, "gear", ...side(e, 2.64, 2.9), 0.87, top, ...side(s, 0.9, 1.25));
      }
  });
  m.scope("air cylinder", () => {
    // lying across behind the battery box, its domed ends outward
    const r = (k: number): Ring => ngon(16, 0.285 * k, Math.PI / 16, 2.04, 0.74);
    m.sweep("tank", "z", r(1), -1.3, r(1), 1.3, false);
    for (const s of [-1, 1]) {
      m.sweep("tank", "z", r(1), s * 1.3, r(0.9), s * 1.43, false);
      m.sweep("tank", "z", r(0.9), s * 1.43, r(0.55), s * 1.48);
      block(m, "gearDark", 1.95, 2.11, 0.97, top, ...side(s, 0.5, 1.15));
      surfaceDecal(m, "gear", (x, y, d) => [x, y, s * (1.48 + d)], [0, 0, s], [rect(2.0, 0.72, 2.06, 0.77)], 0.004);
    }
  });
  m.scope("battery box and fuel tank", () => tank(m, top));
}

function tank(m: MeshBuilder, top: number): void {
  const [x0, x1] = [-2.21, 1.75], w = 1.54;
  // the battery boxes either side, the fuel tank hanging lower between them
  for (const s of [-1, 1]) block(m, "tank", x0, x1, 0.42, 1.04, ...side(s, 1.1, w));
  const sec: Ring = [[-0.9, 0.19], [0.9, 0.19], [1.3, 0.42], [1.3, 1.06], [-1.3, 1.06], [-1.3, 0.42]];
  m.sweep("tankLow", "x", sec, x0 - 0.03, sec, x1 - 0.06);
  for (const s of [-1, 1]) {
    const pl: Place = (x, y, d) => [x, y, s * (w + d)];
    const n: Vec3 = [0, 0, s];
    // three doors either side of the filler's panel, each with its red latch and three vents
    const doors = [-2.17, -1.67, -1.17, -0.67, -0.13, 0.33, 0.82, 1.32, 1.71];
    surfaceDecal(m, "gearDark", pl, n, doors.map((x) => rect(x - 0.008, 0.45, x + 0.008, 0.97)), 0.004);
    block(m, "gearLight", x0 - 0.01, x1 + 0.01, 0.985, 1.015, ...side(s, w - 0.02, w + 0.03));
    block(m, "gearLight", x0 - 0.01, x1 + 0.01, 0.415, 0.445, ...side(s, w - 0.02, w + 0.012));
    for (const x of [-1.92, -1.42, -0.92, 0.1, 0.575, 1.07]) {
      m.slab("handle", [pl(x - 0.02, 0.84, 0.03), pl(x + 0.03, 0.84, 0.03), pl(x + 0.03, 1.02, 0.045), pl(x - 0.01, 1.02, 0.045)], [0, 0, -s * 0.03]);
      surfaceDecal(m, "letter", pl, n, [0.67, 0.715, 0.76].map((y) => rect(x - 0.05, y, x + 0.05, y + 0.018)), 0.005);
    }
    surfaceDecal(m, "gearDark", pl, n, [ngon(12, 0.13, 0, -0.4, 0.7) as Ring], 0.005);
    surfaceDecal(m, "tank", pl, n, [ngon(12, 0.1, 0, -0.4, 0.7) as Ring], 0.009);
    // the hangers up to the side sill
    for (const x of [x0 + 0.1, -0.4, x1 - 0.1]) block(m, "gearDark", x - 0.07, x + 0.07, 1.03, top, ...side(s, 0.9, 1.45));
  }
}
