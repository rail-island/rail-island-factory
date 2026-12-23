// The bunker and the open cab of the Darjeeling B class (inDhrB.ts): one side sheet from the coal bunker round the
// firebox to the footplate, cut away over the motion, its beaded top edge falling in one S curve to the waist; the
// coal rails and the heap over it, the wings raked forward from the cab front, the roof with its drooping front and
// rounded rear on thin poles; behind the sheets no wall at all but the rounded footplate, the low curved panel with
// two white lines round its left corner, a wooden step on the right, the rail with its bars and the brake column.
// From the rear three-quarter photographs of 788, 782 and 802; measures from 782's side (inDhrBParts.ts).

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { chain } from "./inDhrBFront.ts";
import { DHRB, REAR_EDGE, across, collar, onSide, pipe, plate, rivet, roofArch, sideRivets, slabXZ, strokes, type Station } from "./inDhrBParts.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

const S = DHRB.sheet;
/** The sheet's top edge from the bunker's front to its rear edge: level, then the S down to the waist. */
export const BEAD: Pt[] = [[S.x0, S.top], [4.68, S.top], [4.75, 1.648], [4.82, 1.625], [4.89, 1.59], [4.96, 1.562], [5.04, S.waist], [S.x1, S.waist]];
const SHEET_IN = S.half - 0.018;

/** Lettering on side s with its middle at x. */
function letters(t: Steam, mat: string, s: number, text: string, x: number, y: number, h: number, z: number, bold = 0.12): void {
  const w = h * 0.6, gap = h * 0.22;
  const width = strokeWidth(text, w, gap);
  const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
  t.m.facets(mat, strokeText(text, u0, y, h, w, gap, s < 0, h * bold).map(([u, v]): Vec3 => [u, v, s * z]), [0, 0, s]);
}

function sheets(t: Steam, number: string): void {
  const m = t.m;
  m.scope("side sheets", () => {
    for (const s of [-1, 1]) {
      const st: Station[] = [[S.x0, S.high, S.top], [S.step, S.high, S.top], [S.step, S.deck, S.top], ...BEAD.slice(1).map(([x, y]): Station => [x, S.deck, y])];
      plate(t, "paint", s, st, SHEET_IN, S.half, "frame");
    }
  });
  m.scope("bead", () => {
    // the half-round bead along the top edge, down the S
    for (const s of [-1, 1]) pipe(t, "bead", onSide(s, BEAD.map(([x, y]): Vec3 => [x, y, S.half - 0.004])), 0.021, 4);
  });
  m.scope("sheet rivets", () => {
    for (const s of [-1, 1]) {
      sideRivets(t, "paint", s, [S.x0 + 0.05, S.high + 0.035], [S.step - 0.03, S.high + 0.035], S.half, 0.11);
      sideRivets(t, "paint", s, [S.step + 0.03, 0.7], [S.step + 0.03, 1.6], S.half, 0.11);
      sideRivets(t, "paint", s, [S.x1 - 0.03, 0.7], [S.x1 - 0.03, 1.5], S.half, 0.11);
      sideRivets(t, "paint", s, [S.x0 + 0.03, 1.24], [S.x0 + 0.03, 1.6], S.half, 0.11);
    }
  });
  m.scope("white lines", () => {
    for (const s of [-1, 1]) for (const y of [0.695, 0.76]) t.sideBox("lining", s, S.step + 0.004, S.x1 - 0.002, y, y + 0.04, S.half - 0.004, S.half + 0.004);
  });
  m.scope("number plate", () => {
    for (const s of [-1, 1]) {
      const x = 4.7, z = S.half + 0.014;
      t.sideBox("plate", s, x - 0.185, x + 0.185, 1.045, 1.29, S.half - 0.004, z);
      letters(t, "plateText", s, number, x, 1.135, 0.125, z + 0.004);
      letters(t, "plateText", s, "B", x, 1.065, 0.048, z + 0.004);
    }
  });
  m.scope("name", () => { for (const s of [-1, 1]) letters(t, "lining", s, "TUSKER", 4.7, 0.9, 0.09, S.half + 0.004, 0.2); });
  m.scope("company letters", () => {
    const z = S.half + 0.008;
    // "N F" on the left; the right side of every engine photographed has it in Devanagari, "pu. si."
    letters(t, "plateText", -1, "N", 3.24, 1.34, 0.15, z);
    letters(t, "plateText", -1, "F", 3.72, 1.34, 0.15, z);
    const dot = (u: number): Pt[] => [[u - 0.008, 0.012], [u + 0.008, 0.012]];
    strokes(t, "plateText", 1, 3.7, 1.34, z, [[[-0.075, 0.15], [0.075, 0.15]], [[0.045, 0.15], [0.045, 0]], [[-0.045, 0.15], [-0.045, 0.085], [-0.025, 0.062], [0.045, 0.062]], [[0.045, 0], [0.0, -0.012], [-0.012, -0.035], [0.03, -0.045], [0.07, -0.05]], dot(0.12)], 0.02);
    strokes(t, "plateText", 1, 3.22, 1.34, z, [[[-0.1, 0.15], [0.1, 0.15]], [[0.015, 0.15], [0.015, 0]], [[0.075, 0.15], [0.075, 0]], [[-0.065, 0.15], [-0.04, 0.125], [-0.045, 0.085], [-0.08, 0.075], [-0.03, 0.0]], [[-0.055, 0.07], [0.015, 0.07]], [[0.075, 0.15], [0.06, 0.19], [0.03, 0.195], [0.01, 0.15]], dot(0.14)], 0.02);
  });
  m.scope("grab handles", () => {
    for (const s of [-1, 1]) {
      pipe(t, "handle", onSide(s, [[5.17, 1.1, S.half - 0.005], [5.17, 1.1, S.half + 0.045], [5.17, 1.47, S.half + 0.045], [5.17, 1.47, S.half - 0.005]]), 0.015, 6);
      pipe(t, "steelDark", onSide(s, [[4.98, 1.52, S.half - 0.05], [4.98, 1.61, S.half - 0.05], [5.24, 1.61, S.half - 0.05], [5.24, 1.52, S.half - 0.05]]), 0.012, 4);
    }
  });
}

function bunker(t: Steam): void {
  const m = t.m;
  const top = DHRB.rails.top;
  m.scope("bunker front", () => {
    // the front plate, arched up between the coal rails
    const arch: Pt[] = [[0.98, top], [0.8, top + 0.05], [0.55, top + 0.1], [0.28, top + 0.13], [0, top + 0.14]];
    const pts: Pt[] = [[SHEET_IN, S.high], [SHEET_IN, S.top], ...arch, ...arch.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y]), [-SHEET_IN, S.top], [-SHEET_IN, S.high]];
    across(t, "paint", pts, S.x0, S.x0 + 0.02);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) rivet(t, "paint", S.x0, S.high + 0.06 + i * 0.085, s * (SHEET_IN - 0.03), [1, 0, 0], 0.013);
    pipe(t, "bead", [[S.x0 - 0.004, S.top, SHEET_IN], [S.x0 - 0.004, S.top, -SHEET_IN]], 0.019, 4);
    // the pipe that climbs its left shoulder
    pipe(t, "steelDark", [[2.84, 0.95, -0.7], [2.84, 1.6, -0.78], [2.84, 1.86, -0.66], [2.84, 1.97, -0.4]], 0.018, 6);
  });
  m.scope("coal rails", () => {
    // three planks a side leaning in over the sheet, a dark joint between them
    const h = (top - S.top) / 3;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const y0 = S.top + 0.006 + k * h, y1 = S.top + (k + 1) * h - 0.006;
      const z = (y: number) => 1.052 - 0.055 * ((y - S.top) / (top - S.top));
      m.slab("paint", [[t.X(S.x0 + 0.01), y0, s * z(y0)], [t.X(DHRB.rails.x1), y0, s * z(y0)], [t.X(DHRB.rails.x1), y1, s * z(y1)], [t.X(S.x0 + 0.01), y1, s * z(y1)]], [0, 0, -s * 0.03]);
    }
    for (const s of [-1, 1]) m.slab("frame", [[t.X(S.x0 + 0.02), S.top - 0.02, s * 1.04], [t.X(DHRB.rails.x1), S.top - 0.02, s * 1.04], [t.X(DHRB.rails.x1), top - 0.012, s * 0.985], [t.X(S.x0 + 0.02), top - 0.012, s * 0.985]], [0, 0, -s * 0.012]);
  });
  m.scope("coal", () => {
    // the heap: a grid of lumps, higher along the middle, sinking toward the rails and the cab
    const nx = 13, nz = 9, x0 = S.x0 + 0.03, x1 = 4.74, w = 0.97;
    const lump = (i: number, j: number) => ((i * 7 + j * 13 + i * j * 5) % 11) / 11 - 0.5;
    const P = (i: number, j: number): Vec3 => {
      const [a, b] = [i / nx, (2 * j) / nz - 1];
      const edge = i === 0 || i === nx || j === 0 || j === nz;
      const y = 1.82 + 0.2 * (1 - b * b) * Math.min(1, 0.45 + 2.2 * a) * (1 - 0.35 * a) + (edge ? 0 : 0.075 * lump(i, j));
      const push = edge ? 0 : 0.03 * lump(j + 3, i + 1);
      return [t.X(x0 + (x1 - x0) * a + push), y, w * b + push];
    };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const [a, b, c, d] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
      m.facets("coal", (i + j) % 2 ? [a, b, c, a, c, d] : [a, b, d, b, c, d], [0, 1, 0]);
    }
  });
}

/** The cab front with its two windows, painted ahead and black behind, up to the roof's arch. */
function cabFront(t: Steam): void {
  const m = t.m;
  const F = DHRB.front, W = F.window;
  const zMax = 1.03;
  m.scope("cab front", () => {
    for (const [mat, x0, x1] of [["smokebox", F.x, F.x + 0.014], ["cabBlack", F.x + 0.014, F.x + 0.028]] as Array<[string, number, number]>) {
      t.box(mat, x0, x1, S.deck, W.y0, -zMax, zMax);
      /** A piece between two z at height y0 up to the roof or to y1. */
      const piece = (za: number, zb: number, y0: number, y1: number) => {
        const up = (z: number) => (y1 > 0 ? y1 : roofArch(z) - 0.004);
        const mid = (za + zb) / 2;
        const pts: Pt[] = [[za, y0], [zb, y0], [zb, up(zb)], ...(y1 > 0 ? [] : [[mid, up(mid)] as Pt]), [za, up(za)]];
        across(t, mat, pts, x0, x1);
      };
      piece(-W.z0, W.z0, W.y0, 0);
      for (const s of [-1, 1]) {
        piece(s * W.z1, s * zMax, W.y0, 0);
        piece(s * W.z0, s * W.z1, W.y1, 0);
      }
    }
  });
  m.scope("cab windows", () => {
    for (const s of [-1, 1]) {
      t.sideBox("glass", s, F.x + 0.008, F.x + 0.02, W.y0, W.y1, W.z0, W.z1);
      // the brass frame, proud on the inside
      for (const [mat, a, b] of [["brassDull", F.x + 0.028, F.x + 0.04]] as Array<[string, number, number]>) {
        t.sideBox(mat, s, a, b, W.y0 - 0.02, W.y0 + 0.015, W.z0 - 0.02, W.z1 + 0.02);
        t.sideBox(mat, s, a, b, W.y1 - 0.015, W.y1 + 0.02, W.z0 - 0.02, W.z1 + 0.02);
        t.sideBox(mat, s, a, b, W.y0 + 0.015, W.y1 - 0.015, W.z0 - 0.02, W.z0 + 0.015);
        t.sideBox(mat, s, a, b, W.y0 + 0.015, W.y1 - 0.015, W.z1 - 0.015, W.z1 + 0.02);
      }
    }
  });
  m.scope("cab wings", () => {
    // raked forward down to the coal rails, standing over their planks
    for (const s of [-1, 1]) {
      plate(t, "paint", s, [[4.2, 1.68, 1.86], [4.52, 1.68, F.wingTop], [F.x + 0.028, 1.655, F.wingTop]], 1.034, 1.056, "cabBlack");
      // the strut from the wing to the roof
      pipe(t, "steelDark", onSide(s, [[4.55, F.wingTop - 0.04, 1.03], [4.5, 2.38, 1.03]]), 0.016, 6);
    }
  });
  m.scope("cab fittings", () => {
    const x = F.x + 0.028;
    // the backhead: the firebox's round shoulder, rust-red round the black plate, with door, gauges and cocks
    const head = (r: number, y: number): Pt[] => {
      const out: Pt[] = [[r, 0.65]];
      for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI; out.push([r * Math.cos(a), y + r * Math.sin(a)]); }
      return [...out, [-r, 0.65]];
    };
    across(t, "rust", head(0.52, 1.08), x, 5.0);
    across(t, "cabBlack", head(0.43, 1.08), 5.0, 5.02);
    t.box("steel", 5.02, 5.035, 0.8, 1.06, -0.17, 0.17);
    t.box("steelDark", 5.035, 5.045, 0.8, 1.06, -0.008, 0.008);
    t.box("steelDark", 5.02, 5.12, 1.11, 1.13, -0.3, 0.3);
    for (const s of [-1, 1]) {
      t.cylY("gaugeTube", 5.06, s * 0.13, 1.22, 1.4, 0.013, 6);
      t.cylX("brassDull", 5.02, 5.09, s * 0.13, 1.2, 0.024, 6);
      t.cylX("brassDull", 5.02, 5.09, s * 0.13, 1.42, 0.024, 6);
    }
    m.rod("steelDark", [t.X(5.06), 1.0, -0.1], [t.X(5.22), 1.2, -0.3], 0.016, 6);
    // the pressure gauge over it, red hand wheels
    t.cylX("cabBlack", x, x + 0.04, 0, 2.2, 0.085, 14);
    t.cylX("lining", x + 0.04, x + 0.044, 0, 2.2, 0.07, 14);
    for (const [y, z] of [[1.82, -0.12], [1.74, 0.16], [1.9, 0.12]] as Pt[]) {
      t.cylX("steelDark", x, x + 0.1, z, y, 0.012, 6);
      t.cylX("redPart", x + 0.1, x + 0.115, z, y, 0.045, 8);
    }
    // the brass lubricator on its bracket at the left window
    collar(t, "steelDark", 4.92, -0.5, 1.5, 1.88, 0.018, 6);
    collar(t, "brassDull", 4.92, -0.5, 1.88, 2.1, 0.04, 8);
    for (const y of [1.92, 2.05]) t.cylX("steelDark", 4.92, 5.0, -0.46, y, 0.02, 6);
    pipe(t, "copper", [[4.92, 2.1, -0.5], [4.9, 2.2, -0.54], [4.86, 2.24, -0.62], [4.82, 2.2, -0.7], [4.81, 2.08, -0.74], [4.81, 1.6, -0.74]], 0.01, 4);
    // the regulator
    m.rod("steel", [t.X(5.08), 1.52, 0.05], [t.X(5.1), 1.72, 0.32], 0.016, 6);
  });
  m.scope("tool lockers", () => {
    // the black boxes behind both sheets, which close them to the rear
    for (const s of [-1, 1]) t.sideBox("cabBlack", s, F.x + 0.028, S.x1 - 0.015, S.deck, 1.525, 0.68, SHEET_IN);
    pipe(t, "steelDark", [[5.1, 1.5, 0.62], [5.02, 2.05, 0.66]], 0.016, 6);
  });
}

function footplate(t: Steam): void {
  const m = t.m;
  const D = DHRB.deck;
  m.scope("footplate", () => {
    // beside the firebox: a board outside the frames, a lane inside; the wheels turn in the slot between them
    for (const s of [-1, 1]) {
      t.sideBox("beam", s, D.x0, 4.14, D.y0, D.y1, 0.843, D.half);
      t.sideBox("frame", s, D.x0 + 0.004, 4.14, D.y1, D.y1 + 0.006, 0.84, D.half - 0.012);
      t.sideBox("frame", s, D.x0, 3.38, D.y0 + 0.01, D.y1, 0.5, 0.82);
      // the splasher over the rear wheel
      plate(t, "frame", s, [[3.4, 0.64, 0.67], [3.57, 0.64, 0.722], [3.93, 0.64, 0.722], [4.1, 0.64, 0.67]], 0.64, 0.86);
    }
    // the rounded rear end, its red edge under a dark plate
    const edge: Pt[] = [[4.14, -D.half], [4.14, D.half], ...REAR_EDGE];
    slabXZ(t, "beam", edge, D.y0, D.y1);
    slabXZ(t, "cabFloor", [[4.145, -1.108], [4.145, 1.108], ...REAR_EDGE.map(([x, z]): Pt => [x - 0.012, z * 0.988])], D.y1 - 0.01, D.y1 + 0.005, false);
    t.box("frame", 4.15, 5.2, D.y0 - 0.004, D.y0 + 0.01, -1.09, 1.09);
  });
  m.scope("corner panel", () => {
    // the low panel: on from the left sheet round the corner, ending in a rounded edge behind the driver
    const path: Pt[] = [[S.x1 - 0.005, -(S.half - 0.004)], [5.36, -1.055], [5.44, -0.995], [5.505, -0.9], [5.55, -0.76], [5.575, -0.58], [5.585, -0.42], [5.588, -0.36], [5.59, -0.32]];
    const top = [DHRB.panelTop, DHRB.panelTop, DHRB.panelTop, DHRB.panelTop, DHRB.panelTop, DHRB.panelTop, DHRB.panelTop, 0.925, 0.86];
    const strip = (mat: string, y0: number, y1: number | null, off: number, first: number, last: number) => {
      for (let i = first; i < last; i++) {
        const [a, b] = [path[i]!, path[i + 1]!];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        // outward in model axes: away from the cab
        const n: Vec3 = [-(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L];
        const P = (p: Pt, y: number): Vec3 => [t.X(p[0]) + n[0] * off, y, p[1] + n[2] * off];
        const [ya, yb] = [y1 ?? top[i]!, y1 ?? top[i + 1]!];
        if (mat === "lining") m.facets(mat, [P(a, y0), P(b, y0), P(b, yb), P(a, y0), P(b, yb), P(a, ya)], n);
        else m.slab(mat, [P(a, y0), P(b, y0), P(b, yb), P(a, ya)], [-n[0] * 0.014, 0, -n[2] * 0.014]);
      }
    };
    strip("paint", D.y1 - 0.005, null, 0.006, 0, path.length - 1);
    for (const y of [0.695, 0.76]) strip("lining", y, y + 0.04, 0.01, 0, 6);
    pipe(t, "bead", path.slice(0, 7).map(([x, z]): Vec3 => [x, DHRB.panelTop, z]), 0.013, 6);
  });
  m.scope("wooden step", () => {
    // on the right corner: a low box with a half-round lid the crew sit on
    const corner: Pt[] = [[5.3, 1.07], [5.42, 1.0], [5.5, 0.88], [5.55, 0.72], [5.575, 0.5], [5.57, 0.36], [5.3, 0.36]];
    slabXZ(t, "woodDark", corner, D.y1, 0.77, false);
    slabXZ(t, "wood", [[5.29, 1.085], [5.43, 1.012], [5.515, 0.89], [5.565, 0.725], [5.59, 0.5], [5.585, 0.345], [5.29, 0.345]], 0.765, 0.8);
  });
  m.scope("rear rails", () => {
    const up = (x: number, z: number, y0: number) => {
      const y = roofArch(z);
      t.cylY("pole", x, z, y0, y, 0.02, 8, false);
      // the bracket spreading under the roof
      m.loft("steelDark", ngon(8, 0.022, 0, t.X(x), z), y - 0.13, ngon(8, 0.06, 0, t.X(x), z), y - 0.004, false);
    };
    up(5.4, -0.98, D.y1);
    up(5.4, 0.98, 0.8);
    up(5.54, 0.66, 0.8);
    pipe(t, "steelDark", [[5.4, 1.53, 0.98], [5.54, 1.53, 0.66]], 0.014, 6);
    // the left rail from the pole round to the brake column, three bars down to the panel
    pipe(t, "steelDark", [[5.4, 1.53, -0.98], [5.5, 1.53, -0.82], [5.55, 1.53, -0.6], [5.56, 1.53, -0.36]], 0.016, 6);
    for (const [x, z] of [[5.52, -0.78], [5.555, -0.48], [5.56, -0.36]] as Pt[]) t.cylY("hoop", x, z, D.y1, 1.53, 0.013, 6, false);
  });
  m.scope("hand brake", () => {
    t.cylY("pole", 5.5, -0.6, D.y1, 1.7, 0.022, 8);
    collar(t, "steelDark", 5.5, -0.6, 1.64, 1.72, 0.036, 8);
    pipe(t, "steelDark", [[5.5, 1.72, -0.84], [5.5, 1.7, -0.6], [5.5, 1.7, -0.32], [5.5, 1.84, -0.31]], 0.014, 6);
  });
  m.scope("rear beam", () => {
    // red, bowed under the footplate, with the coupler's wooden block, side chains, steps and the plank over the rail
    const bow: Pt[] = [[5.3, -0.52], [5.3, 0.52], [5.52, 0.52], [5.585, 0.3], [5.605, 0], [5.585, -0.3], [5.52, -0.52]];
    slabXZ(t, "beam", bow, 0.42, D.y0 + 0.002);
    t.box("steelDark", 5.31, 5.56, 0.3, 0.425, -0.42, 0.42);
    t.box("woodDark", 5.54, 5.7, 0.27, 0.4, -0.24, 0.24);
    t.box("steelDark", 5.6, 5.75, 0.31, 0.44, -0.075, 0.075);
    for (const s of [-1, 1]) {
      chain(t, s, 5.61, 0.5, 0.4, -1);
      // the step under each corner on its flared red hanger
      m.slab("beam", [[t.X(5.13), D.y0, s * 0.98], [t.X(5.44), D.y0, s * 0.98], [t.X(5.34), 0.49, s * 0.98], [t.X(5.325), 0.2, s * 0.98], [t.X(5.235), 0.2, s * 0.98], [t.X(5.23), 0.49, s * 0.98]], [0, 0, -s * 0.02]);
      t.sideBox("steel", s, 5.13, 5.43, 0.185, 0.205, 0.9, 1.1);
    }
    // the guard plank right across over the rails, its ends turned up, on the frames' feet
    const zz = [-1.0, -0.82, 0.82, 1.0], lift = [0.05, 0, 0, 0.05];
    for (let i = 0; i < 3; i++) {
      const P = (k: number, x: number): Vec3 => [t.X(x), 0.2 + lift[k]!, zz[k]!];
      m.slab("steelDark", [P(i, 5.47), P(i + 1, 5.47), P(i + 1, 5.6), P(i, 5.6)], [0, -0.09, 0]);
    }
  });
  m.scope("under the bunker", () => {
    // the turbo-generator on the left board with its exhaust, and the copper overflow pipes over the board's edge
    t.cylZ("steelDark", 3.06, 0.86, -1.02, -0.74, 0.13, 12);
    t.cylZ("steel", 3.06, 0.86, -1.05, -1.02, 0.08, 10);
    t.sideBox("steelDark", -1, 2.96, 3.16, D.y1 - 0.004, 0.76, 0.78, 0.98);
    t.cylZ("steelDark", 3.3, 0.84, 0.8, 0.98, 0.09, 10);
    t.sideBox("steelDark", 1, 3.23, 3.37, D.y1 - 0.004, 0.78, 0.8, 0.96);
    for (const s of [-1, 1]) pipe(t, "copper", onSide(s, [[3.72, 0.65, 0.98], [3.71, 0.86, 0.99], [3.65, 1.0, 1.01], [3.55, 1.07, 1.04], [3.44, 1.05, 1.08], [3.37, 0.95, 1.12], [3.345, 0.78, 1.136], [3.34, 0.44, 1.136]]), 0.018, 4);
  });
}

function roof(t: Steam): void {
  const m = t.m;
  const R = DHRB.roof;
  m.scope("roof", () => {
    const zs = [-1, -0.8, -0.55, -0.28, 0, 0.28, 0.55, 0.8, 1];
    const xs = [0, 0.33, 0.67, 1];
    /** The skin's point: k along the engine from the front edge (0..3 the droop, 4 the rear), at the share v of the half width. */
    const P = (k: number, v: number, dy: number): Vec3 => {
      const z = v * R.half;
      if (k < 4) {
        const a = xs[k]!;
        return [t.X(R.x0 + (R.bend - R.x0) * a), roofArch(z) - R.droop * (1 - a) ** 1.4 + dy, z];
      }
      // the rear edge is round in plan
      const rear = R.x1 - 0.36 * Math.abs(v) ** 3.2;
      return [t.X(k === 4 ? 5.3 : rear), roofArch(z) - (k === 5 ? 0.02 : 0) + dy, z];
    };
    const h = 0.026;
    for (let i = 0; i + 1 < zs.length; i++) {
      const [a, b] = [zs[i]!, zs[i + 1]!];
      for (let k = 0; k < 5; k++) {
        for (const [dy, up] of [[h, 1], [0, -1]] as Pt[]) {
          const [p, q, r, s] = [P(k, a, dy), P(k + 1, a, dy), P(k + 1, b, dy), P(k, b, dy)];
          m.facets(up > 0 ? "roof" : "cabBlack", [p, q, r, p, r, s], [0, up, 0]);
        }
      }
      for (const [k, e] of [[0, 1], [5, -1]] as Pt[]) m.facets("roof", [P(k, a, 0), P(k, b, 0), P(k, b, h), P(k, a, 0), P(k, b, h), P(k, a, h)], [e, 0, 0]);
    }
    for (const v of [-1, 1]) for (let k = 0; k < 5; k++) m.facets("roof", [P(k, v, 0), P(k + 1, v, 0), P(k + 1, v, h), P(k, v, 0), P(k + 1, v, h), P(k, v, h)], [0, 0, v]);
  });
  m.scope("roof sheet", () => {
    // the rolled storm sheet under the rear edge, tied up
    pipe(t, "canvas", [[5.3, 2.3, -1.04], [5.46, 2.38, -0.8], [5.56, 2.46, -0.45], [5.58, 2.49, 0], [5.56, 2.46, 0.45], [5.46, 2.38, 0.8], [5.3, 2.3, 1.04]], 0.05, 6);
  });
  m.scope("rear headlamp", () => {
    const [x0, x1, y, r] = [5.36, 5.66, R.crown + 0.27, 0.225];
    t.cylX("lampBody", x0 + 0.08, x1 - 0.03, 0, y, r, 16);
    m.sweep("lampBody", "x", ngon(16, r, Math.PI / 16, 0, y), t.X(x0 + 0.08), ngon(16, r * 0.6, Math.PI / 16, 0, y), t.X(x0));
    m.tube("chrome", "x", 0, y, r + 0.012, r - 0.03, t.X(x1), t.X(x1 - 0.05), 16, Math.PI / 16);
    const lens = ngon(16, r - 0.025, Math.PI / 16, 0, y);
    m.sweep("lampHead", "x", lens, t.X(x1 - 0.03), lens, t.X(x1 - 0.018));
    t.box("steelDark", x0 + 0.1, x1 - 0.06, R.crown + 0.02, y - r + 0.03, -0.09, 0.09);
  });
  m.scope("whistle", () => {
    t.cylY("brassDull", 4.6, 0.3, R.crown - 0.02, R.crown + 0.12, 0.022, 8, false);
    collar(t, "brassDull", 4.6, 0.3, R.crown + 0.12, R.crown + 0.25, 0.038, 8);
  });
}

/** Everything from the bunker's front rearward above the frames. */
export function drawCab(t: Steam, number: string): void {
  sheets(t, number);
  bunker(t);
  cabFront(t);
  footplate(t);
  roof(t);
}
