// The Mumbai suburban EMU's two cab fronts (inMumbaiEmu.ts): the Siemens / ICF phase I rake's (1168, 2125, 2249:
// two tall windscreens) and Western Railway's ICF / Medha rake's (two low windscreens, a shallow pane over each).
// Measured by a camera fitted to all five photographs of assets/ir-mumbai-emu/ at once (SOURCES.md). The
// photographs' lateral figures are scaled by 1.62 / 1.829 to the narrowed body. d is behind the face's tip, `lat`
// the viewer's right. One white shell under both: foot of the front at 0.87 m, upright to 1.75 m, raked back 0.5 m
// to the windscreens' head, corners rounded 0.27 m, the yellow a panel with rounded lower corners inside them.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type Vec3 } from "./meshCore.ts";
import type { CabNose } from "./cabNose.ts";
import type { Pt } from "./sliceLoft.ts";
import type { FaceRect, SeriesCabFace } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

/** The body's section the faces end on: half width, belly, shoulder, crown, skirt top and bottom. */
export const SECTION = { W: 1.62, Y: 1.18, S: 3.12, C: 3.81, A: 1.14, B: 0.97 } as const;
/** The face meets the body this far behind its tip. */
export const JOIN = 0.88;
/** The rows over the shoulder: the heights of the body's own roof arc (eighths of its quarter ellipse), so the skins meet. */
const ARC = [3.12, 3.255, 3.384, 3.503, 3.608, 3.694, 3.757, SECTION.C];
/** The front's foot, over the buffer beam's lower edge. */
export const FOOT = 0.87;
/** The buffers: half their spacing, height, heads' face ahead of the tip. */
export const BUFFER = { z: 0.905, y: 1.05, reach: 0.65 } as const;

const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];
/** A lying oval w wide and h high round the origin, k steps to each rounded end. */
export const oval = (w: number, h: number, k = 6): Pt[] => {
  const r = h / 2, a = w / 2 - r, out: Pt[] = [];
  for (const s of [1, -1]) for (let i = 0; i <= k; i++) { const t = ((s > 0 ? -90 : 90) + (180 * i) / k) * (Math.PI / 180); out.push([s * a + r * Math.cos(t), r * Math.sin(t)]); }
  return out;
};
const at = (pts: readonly Pt[], x: number, y: number): Pt[] => pts.map(([a, b]): Pt => [a + x, b + y]);
const fan = (pts: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!); return out; };

/** The coloured panel inside the white corners: its foot at y, half width w, rounded lower corners of radius r, over the roof's front. */
function panel(y: number, w: number, r: number): Pt[] {
  const right: Pt[] = [];
  for (let i = 0; i <= 5; i++) { const t = (i / 5) * (Math.PI / 2); right.push([w - r + r * Math.sin(t), y + r - r * Math.cos(t)]); }
  // the edge leans in with the front and follows the roof's arc over it
  right.push([w - 0.03, 3.3], [w - 0.09, 3.45], [w - 0.24, 3.58], [w - 0.52, 3.7], [w - 0.85, 3.77], [0.3, 3.8], [0.3, 3.9]);
  return [...right, ...right.map(([a, b]): Pt => [-a, b]).reverse()];
}

/** The mast of the shell both fronts share. */
const SHELL: Pick<SeriesCabFace, "dJoin" | "dSide" | "first" | "roofFrom" | "tolerance" | "cols" | "bulge" | "profile" | "corner" | "cornerDepth" | "lowerHalf" | "wheelCut" | "lod"> = {
  dJoin: JOIN, dSide: 0.66, first: 3.4, roofFrom: 3.6, tolerance: 0.03, cols: [4, 3, 1, 1], bulge: [[FOOT, 0.2], [3.3, 0.2], [3.6, 0.1], [SECTION.C, 0]],
  profile: [[FOOT, 0.15], [SECTION.A, 0.09], [1.3, 0.05], [1.4, 0.025], [1.5, 0.005], [1.62, 0], [1.75, 0], [1.85, 0.01], [2.0, 0.045], [2.13, 0.09], [3.3, 0.5], [3.45, 0.57], [3.6, 0.66], [3.73, 0.77], [SECTION.C, JOIN]],
  corner: [[FOOT, 0.27], [3.2, 0.27], [3.45, 0.24], [3.65, 0.18], [3.78, 0.1], [SECTION.C, 0.03]],
  cornerDepth: [[FOOT, 0.33], [3.2, 0.33], [3.45, 0.26], [3.6, 0.13], [3.73, 0.04], [SECTION.C, 0.03]],
  lowerHalf: [[FOOT, 1.53]],
  // behind the front's corner the body's lower edge is 0.27 m higher: the bogie shows under it
  wheelCut: { d: 0.66, y: SECTION.A },
  // the distant model's end stays flat across: its budget goes to the paint and the roof's shoulders
  lod: { profile: [[SECTION.B, 0.05], [1.85, 0.01], [3.3, 0.5], [SECTION.C, JOIN]], corner: [[SECTION.B, 0.1], [SECTION.C, 0.03]], cornerDepth: [[SECTION.B, 0.1], [SECTION.C, 0.03]], rows: [SECTION.B, 1.85, 3.3, SECTION.C], bulge: 0 },
};
const both = (lat: readonly [number, number], y: readonly [number, number], r: number, mat?: string): FaceRect[] =>
  [1, -1].map((s): FaceRect => ({ lat: s > 0 ? [lat[0], lat[1]] : [-lat[1], -lat[0]], y, r, ...(mat ? { mat } : {}) }));
const grown = (lat: readonly [number, number], y: readonly [number, number], k: number): [[number, number], [number, number]] => [[lat[0] - k, lat[1] + k], [y[0] - k, y[1] + k]];

/** Where each front's headlamps sit: the oval lamp's centre and size, the recess round it. */
export interface LampPlace { lat: number; y: number; w: number; h: number }
const STD_LAMP: LampPlace = { lat: 0.97, y: 1.72, w: 0.33, h: 0.245 };
const ALT_LAMP: LampPlace = { lat: 0.97, y: 1.755, w: 0.315, h: 0.23 };

/** The headlamps: one wide oval lamp near each edge, sunk behind its rim, two lenses side by side behind an upright grille. */
function headlamps(m: MeshBuilder, n: CabNose, l: LampPlace): void {
  for (const s of [1, -1]) m.scope(`headlamp ${s > 0 ? "right" : "left"}`, () => {
    const c = { lat: s * l.lat, y: l.y };
    const on = (mat: string, pts: Pt[], proud: number, depth: number): void => n.plate(mat, c.lat, c.y, pts, proud, depth, c);
    m.scope("rim", () => on("black", oval(l.w + 0.04, l.h + 0.04), 0.012, 0.05));
    m.scope("bezel", () => on("lampBowl", oval(l.w, l.h), 0.02, 0.02));
    m.scope("lens", () => { for (const a of [-1, 1]) on("lampHead", at(ngon(12, l.h * 0.4), a * (l.w / 2 - l.h * 0.46), 0), 0.026, 0.01); });
    m.scope("grille", () => { for (const a of [-0.09, 0, 0.09]) on("guard", box(a - 0.006, a + 0.006, -l.h / 2 + 0.01, l.h / 2 - 0.01), 0.045, 0.012); });
  });
}

/** The thin handrails across the front over the lamps, on three posts each, y of the rail. */
function handrails(m: MeshBuilder, n: CabNose, mat: string, y: number): void {
  for (const s of [1, -1]) {
    const pts = [0.1, 0.5, 0.92, 1.31].map((lat): Vec3 => { const f = n.frameAt(s * lat, y); return [f.p[0] + f.n[0] * 0.07, f.p[1] + f.n[1] * 0.07, f.p[2] + f.n[2] * 0.07]; });
    for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, 0.013, 5);
    for (const lat of [0.1, 0.7, 1.31]) {
      const f = n.frameAt(s * lat, y - 0.04), g = n.frameAt(s * lat, y);
      m.rod(mat, f.p, [g.p[0] + g.n[0] * 0.065, g.p[1] + g.n[1] * 0.065, g.p[2] + g.n[2] * 0.065], 0.01, 4);
    }
  }
}

/** A wiper on each windscreen: the arm from its pivot under the pane, the blade across it. */
function wipers(m: MeshBuilder, n: CabNose, arm: readonly [Pt, Pt], blade: readonly [Pt, Pt]): void {
  const on = (s: number, p: Pt, k: number): Vec3 => { const f = n.frameAt(s * p[0], p[1]); return [f.p[0] + f.n[0] * k, f.p[1] + f.n[1] * k, f.p[2] + f.n[2] * k]; };
  for (const s of [1, -1]) {
    m.rod("black", on(s, arm[0], 0.0), on(s, arm[0], 0.05), 0.025, 6);
    m.rod("black", on(s, arm[0], 0.045), on(s, arm[1], 0.05), 0.011, 4);
    m.rod("black", on(s, blade[0], 0.03), on(s, blade[1], 0.03), 0.012, 4);
  }
}

/** The IR monogram in red bars, k its size, its middle at (lat, y). */
function monogram(n: CabNose, lat: number, y: number, k: number): void {
  const p = (pts: readonly Pt[]): Pt[] => fan(pts.map(([a, b]): Pt => [lat + a * k, y + b * k]));
  n.decal("monogram", [
    ...p(box(-0.31, -0.09, 0.1, 0.155)), ...p(box(-0.09, 0.13, 0.1, 0.155)), ...p(box(-0.17, 0.1, -0.005, 0.022)),
    ...p(box(-0.14, 0.08, -0.13, -0.075)), ...p(box(0.08, 0.3, -0.13, -0.075)),
  ], 0.007);
  n.decal("monogram", p([[-0.14, 0.085], [0.045, -0.07], [0.085, -0.05], [-0.1, 0.1]]), 0.01);
}

/** The buffers on their square seats, the draw hook and hoses in the opening between them. */
function frontGear(m: MeshBuilder, n: CabNose, shank: string, head: string, seat: string): void {
  const x = (d: number): number => n.s.e * (n.s.xTip - d), up = (cx: number, cz: number, r: number, k = 12): Pt[] => ngon(k, r, Math.PI / k, cz, cx).map(([a, b]): Pt => [a, b]);
  const cyl = (mat: string, d0: number, d1: number, z: number, y: number, r0: number, r1: number, k = 12): void => m.sweep(mat, "x", up(y, z, r1, k), Math.min(x(d0), x(d1)), up(y, z, r0, k), Math.max(x(d0), x(d1)));
  const slab = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(x(d0), x(d1)), Math.max(x(d0), x(d1)), y0, y1, z0, z1);
  const { z, y, reach } = BUFFER;
  for (const s of [1, -1]) m.scope(`buffer ${s > 0 ? "right" : "left"}`, () => {
    // the open box the buffer is bolted into: its back plate, its upper and lower shelf
    slab(seat, 0.0, 0.3, y - 0.17, y + 0.17, ...side(s, z - 0.17, z + 0.17));
    for (const [y0, y1] of [[y - 0.2, y - 0.17], [y + 0.17, y + 0.2]] as const) slab(seat, -0.1, 0.3, y0, y1, ...side(s, z - 0.19, z + 0.19));
    slab("black", -0.02, 0.0, y - 0.13, y + 0.13, ...side(s, z - 0.13, z + 0.13));
    cyl(shank, -0.34, -0.02, s * z, y, 0.105, 0.105);
    cyl("black", -0.42, -0.34, s * z, y, 0.125, 0.125);
    cyl("steel", -reach + 0.05, -0.42, s * z, y, 0.07, 0.07, 8);
    // the round head, its face slightly domed
    cyl(head, -reach + 0.02, -reach + 0.055, s * z, y, 0.195, 0.195, 16);
    cyl(head, -reach, -reach + 0.02, s * z, y, 0.12, 0.195, 16);
  });
  m.scope("coupling", () => {
    slab("black", -0.12, 0.2, y - 0.1, y + 0.1, -0.09, 0.09);
    // the hook, the screw coupling hanging from it
    m.sweep("steel", "z", [[x(-0.12), y - 0.06], [x(-0.12), y + 0.05], [x(-0.36), y + 0.04], [x(-0.44), y + 0.1], [x(-0.47), y + 0.02], [x(-0.38), y - 0.07]], -0.03, [[x(-0.12), y - 0.06], [x(-0.12), y + 0.05], [x(-0.36), y + 0.04], [x(-0.44), y + 0.1], [x(-0.47), y + 0.02], [x(-0.38), y - 0.07]], 0.03);
    for (const s of [1, -1]) m.rod("steel", [x(-0.33), y - 0.02, s * 0.055], [x(-0.24), 0.55, s * 0.055], 0.018, 6);
    m.rod("steel", [x(-0.24), 0.55, -0.09], [x(-0.24), 0.55, 0.09], 0.03, 6);
    // the brake and feed hoses on both sides of it, hanging in a bow
    for (const s of [1, -1]) {
      const g: Vec3[] = [[x(0.02), 0.95, s * 0.28], [x(-0.12), 0.9, s * 0.29], [x(-0.16), 0.66, s * 0.27], [x(-0.08), 0.5, s * 0.22]];
      for (let i = 0; i + 1 < g.length; i++) m.rod("rubber", g[i]!, g[i + 1]!, 0.022, 5);
      m.rod("steel", [x(-0.08), 0.5, s * 0.22], [x(-0.04), 0.45, s * 0.2], 0.03, 6);
    }
    // the angle brackets bolted on the front beside the opening
    for (const s of [1, -1]) slab(seat, -0.05, 0.12, 0.8, 1.1, ...side(s, 0.44, 0.52));
  });
}

/**
 * The cattle guard tucked under the buffer beam: a plate down from it, then slats 0.14 m apart raked forward from
 * 0.63 m to 0.27 m over the rail behind the buffers, a rail across their middle, a lip along their foot; straight
 * over 2.2 m, its ends swept back; stays to the body behind.
 */
function cattleGuard(m: MeshBuilder, n: CabNose, mat: string, plate: string, lip: string): void {
  const x = (d: number): number => n.s.e * (n.s.xTip - d);
  const HI = 0.64, LO = 0.25, dHi = 0.27, dLo = 0.1, Z = 1.12, ZE = 1.36, BACK = 0.24;
  /** The guard's face at height y and lateral z, k behind it. */
  const p = (y: number, z: number, k = 0): Vec3 => { const w = Math.max(0, (Math.abs(z) - Z) / (ZE - Z)); return [x(dLo + ((y - LO) / (HI - LO)) * (dHi - dLo) + w * BACK + k), y + w * 0.09 * ((HI - y) / (HI - LO)), z]; };
  const slab = (mt: string, y0: number, y1: number, z0: number, z1: number, k: number, t: number): void => {
    const q = [p(y0, z0, k), p(y0, z1, k), p(y1, z1, k), p(y1, z0, k)], b = p(y0, z0, k + t);
    m.slab(mt, n.s.e > 0 ? q : [q[0]!, q[3]!, q[2]!, q[1]!], [b[0] - q[0]![0], 0, 0]);
  };
  m.scope("plate", () => {
    block(m, plate, Math.min(x(0.24), x(0.34)), Math.max(x(0.24), x(0.34)), HI, FOOT + 0.025, -ZE + 0.03, ZE - 0.03);
  });
  m.scope("slats", () => {
    const count = 8;
    for (const s of [1, -1]) {
      for (let i = 0; i < count; i++) { const z = 0.069 + 0.138 * i; slab(mat, LO + 0.03, HI - 0.04, ...side(s, z - 0.021, z + 0.021), 0.012, 0.035); }
      slab(mat, LO + 0.04, HI - 0.04, ...side(s, 1.22, 1.26), 0.012, 0.03);
    }
  });
  m.scope("rails", () => {
    for (const [y0, y1, mt, k, t] of [[HI - 0.05, HI, mat, 0, 0.05], [0.425, 0.47, mat, 0, 0.012], [LO - 0.025, LO + 0.035, lip, -0.008, 0.045]] as const) {
      slab(mt, y0, y1, -Z, Z, k, t);
      for (const s of [1, -1]) slab(mt, y0, y1, ...side(s, Z, ZE), k, t);
    }
  });
  m.scope("end plates", () => {
    // each end closed by a plate narrowing back under the front's corner, a stay from its foot to the body
    for (const s of [1, -1]) {
      const z = s * (ZE - 0.02), q = [p(LO + 0.03, z, 0.02), p(HI, z, 0.02), [x(0.86), HI, s * 1.3], [x(0.86), HI - 0.1, s * 1.3]] as Vec3[];
      m.slab(plate, (n.s.e > 0) === (s > 0) ? q : [q[3]!, q[2]!, q[1]!, q[0]!], [0, 0, -s * 0.03]);
      m.rod(mat, [x(0.86), HI - 0.05, s * 1.27], [x(1.02), 1.0, s * 1.27], 0.03, 5);
      m.rod(mat, [x(0.3), HI, s * 1.27], [x(0.3), FOOT + 0.02, s * 1.27], 0.03, 5);
    }
  });
}

/** On the roof's front edge: the twin headlamp in its round housing, the hooded marker lamp on the viewer's left, two horns. */
function roofGear(m: MeshBuilder, n: CabNose, housing: string, marker: string, horn: string, horns: readonly number[]): void {
  const x = (d: number): number => n.s.e * (n.s.xTip - d);
  const lay = (w: number, h: number, y: number): Pt[] => oval(w, h, 5).map(([a, b]): Pt => [a, y + b]);
  const run = (mat: string, q0: Pt[], d0: number, q1: Pt[], d1: number): void => m.sweep(mat, "x", d0 > d1 ? q0 : q1, x(Math.max(d0, d1)), d0 > d1 ? q1 : q0, x(Math.min(d0, d1)));
  m.scope("roof headlamp", () => {
    run(housing, lay(0.4, 0.29, 3.56), 0.92, lay(0.43, 0.31, 3.555), 0.56);
    run("frameSilver", lay(0.46, 0.33, 3.555), 0.56, lay(0.46, 0.33, 3.555), 0.5);
    run("lampBowl", lay(0.41, 0.28, 3.555), 0.5, lay(0.41, 0.28, 3.555), 0.494);
    for (const a of [-0.095, 0.095]) { const q = ngon(12, 0.1, 0, a, 3.555); run("lampHead", q, 0.494, q, 0.486); }
    for (const z of [-0.19, 0, 0.19]) block(m, "guard", ...pair(x(0.486), x(0.47)), 3.42, 3.69, z - 0.008, z + 0.008);
  });
  m.scope("marker lamp", () => {
    const z = 0.9 * n.s.e;
    block(m, marker, ...pair(x(0.82), x(0.5)), 3.52, 3.7, z - 0.085, z + 0.085);
    // its hood, open below: a roof and two cheeks standing 0.14 m ahead of the dark lens
    const roof: Pt[] = [[x(0.5), 3.69], [x(0.5), 3.72], [x(0.36), 3.7], [x(0.36), 3.67]], cheek: Pt[] = [[x(0.5), 3.55], [x(0.5), 3.69], [x(0.36), 3.67]];
    m.sweep(marker, "z", roof, z - 0.09, roof, z + 0.09);
    for (const s of [1, -1]) m.sweep(marker, "z", cheek, Math.min(z + s * 0.085, z + s * 0.07), cheek, Math.max(z + s * 0.085, z + s * 0.07));
    const lens = ngon(10, 0.065, 0, z, 3.6);
    run("black", lens, 0.5, lens, 0.49);
  });
  m.scope("horns", () => {
    for (const h of horns) {
      const s = h * n.s.e, z = s * 0.87, y = 3.83, q = (r: number): Pt[] => ngon(10, r, 0, z, y);
      block(m, horn, ...pair(x(0.93), x(0.87)), 3.5, 3.8, ...side(s, 0.84, 0.9));
      run(horn, q(0.03), 1.02, q(0.035), 0.78);
      run(horn, q(0.035), 0.78, q(0.095), 0.64);
      run("black", q(0.08), 0.64, q(0.08), 0.636);
    }
  });
}
const pair = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

/** The front's floor, just inside its foot, back to the wall over the bogie. */
function floor(m: MeshBuilder, n: CabNose): void {
  const y = FOOT + 0.012, us = [-3, -2, -1.67, -1.33, -1, -0.5, 0, 0.5, 1, 1.33, 1.67, 2, 3];
  const q = us.map((u): Pt => { const p = n.at(u, y).p; return [p[0] - n.s.e * 0.004, p[2] * 0.997]; });
  // counter-clockwise seen from above is a negative shoelace area in (x, z)
  m.prism("under", n.s.e > 0 ? [...q].reverse() : q, y, y + 0.02);
  // the arch behind it out to the skin
  const x = (d: number): number => n.s.e * (n.s.xTip - d);
  block(m, "under", ...pair(x(0.655), x(JOIN + 0.01)), 1.09, SECTION.A - 0.002, -1.588, 1.588);
}

/** The rain gutter's front end, bent down over the corner ahead of the motorman's door (1168C). */
function dripRails(m: MeshBuilder, n: CabNose, mat: string): void {
  for (const s of [1, -1]) {
    const on = (u: number, y: number): Vec3 => { const p = n.at(s * u, y).p, k = n.normal(s * u, y); return [p[0] + k[0] * 0.014, p[1] + k[1] * 0.014, p[2] + k[2] * 0.014]; };
    const pts = [on(2.9, 3.12), on(2, 3.04), on(1.72, 2.93), on(1.5, 2.8)];
    for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, 0.022, 4);
  }
}

/** The opening round the coupling in the front's foot. */
const OPENING = (hw: number): { mat: string; pts: Pt[] } => ({ mat: "black", pts: box(-hw, hw, 0.9, 1.17) });

// ---------------------------------------------------------------------------
// the Siemens / ICF front

/** The windscreens over their black surrounds: 0.95 m apart centre to centre, a 0.39 m yellow pillar between them. */
export const STD_PANE = { lat: [0.255, 1.235], y: [2.195, 3.235] } as const;
const STD_ROUND = grown(STD_PANE.lat, STD_PANE.y, 0.06);

export const SIEMENS_FACE: SeriesCabFace = {
  ...SHELL,
  rows: [FOOT, SECTION.A, 1.28, 1.4, 1.62, 1.8, 2.0, 2.13, 2.7, ...ARC],
  fields: [
    { mat: "yellow", pts: panel(1.52, 1.355, 0.13) }, OPENING(0.36),
    // the recess round each headlamp, in the shade, open toward the middle
    ...[1, -1].map((s) => ({ mat: "yellowShade", pts: at(oval(0.5, 0.335, 6), s * 0.915, 1.715) })),
  ],
  masks: both(STD_ROUND[0], STD_ROUND[1], 0.12, "surround"), panes: both(STD_PANE.lat, STD_PANE.y, 0.07),
  lodGlass: { hw: 1.29, y: [2.14, 3.29] },
  lodBands: [[0, 1.28, "white"], [1.28, 1.4, "lavender"], [1.4, 9, "yellow"]],
  fittings: (m, n) => {
    m.scope("floor", () => floor(m, n));
    m.scope("headlamps", () => headlamps(m, n, STD_LAMP));
    m.scope("tail lamps", () => { for (const lat of [-0.13, 0.13]) n.lamp(lat, 1.69, 0.036, "lampRed", "monogram", 8); });
    m.scope("handrails", () => handrails(m, n, "guard", 2.01));
    m.scope("drip rails", () => dripRails(m, n, "gutter"));
    m.scope("screen wipers", () => wipers(m, n, [[0.95, 2.1], [0.68, 2.42]], [[0.84, 2.26], [0.5, 2.6]]));
    m.scope("markings", () => {
      monogram(n, 0, 1.94, 1);
      n.decal("faceNo", strokeText("1168", -0.155, 2.35, 0.16, 0.065, 0.017, false, 0.02), 0.006);
      for (const lat of [-0.1, 0.14]) n.decal("monogram", fan(at(ngon(8, 0.034).reverse(), lat, 1.46)), 0.006);
      // the two white squares beside the monogram: four red discs, a red cross
      const [l0, l1, y0, y1] = [0.36, 0.63, 1.57, 1.83];
      for (const s of [1, -1]) n.decal("plate", fan(box(Math.min(s * l0, s * l1), Math.max(s * l0, s * l1), y0, y1)), 0.011);
      for (const a of [-0.565, -0.425]) for (const b of [1.635, 1.765]) n.decal("monogram", fan(at(ngon(8, 0.032).reverse(), a, b)), 0.015);
      const k = 0.022;
      n.decal("monogram", fan([[l0, y0], [l0 + k, y0], [l1, y1 - k], [l1, y1], [l1 - k, y1], [l0, y0 + k]]), 0.015);
      n.decal("monogram", fan([[l1 - k, y0], [l1, y0], [l1, y0 + k], [l0 + k, y1], [l0, y1], [l0, y1 - k]]), 0.018);
    });
    m.scope("front gear", () => frontGear(m, n, "steelLight", "steelLight", "white"));
    m.scope("cattle guard", () => cattleGuard(m, n, "guardLight", "guard", "guardLip"));
    m.scope("roof gear", () => roofGear(m, n, "yellow", "black", "horn", [1, -1]));
  },
};

// ---------------------------------------------------------------------------
// Western Railway's Medha front

export const MEDHA_PANES = { main: { lat: [0.35, 1.285], y: [2.175, 2.905] }, upper: { lat: [0.2, 1.15], y: [3.1, 3.32] } } as const;
const MAIN = grown(MEDHA_PANES.main.lat, MEDHA_PANES.main.y, 0.03);
const UPPER = grown(MEDHA_PANES.upper.lat, MEDHA_PANES.upper.y, 0.025);

export const MEDHA_FACE: SeriesCabFace = {
  ...SHELL,
  rows: [FOOT, SECTION.A, 1.24, 1.37, 1.62, 1.8, 2.0, 2.13, 2.7, ...ARC],
  fields: [
    { mat: "yellow", pts: panel(1.45, 1.335, 0.13) }, OPENING(0.27),
    // the black band joining the headlamps
    { mat: "black", pts: at(oval(2.36, 0.4, 5), 0, 1.755) },
  ],
  masks: [...both(MAIN[0], MAIN[1], 0.07, "frameSilver"), ...both(UPPER[0], UPPER[1], 0.06, "frameSilver")],
  panes: [...both(MEDHA_PANES.main.lat, MEDHA_PANES.main.y, 0.045), ...both(MEDHA_PANES.upper.lat, MEDHA_PANES.upper.y, 0.04)],
  lodGlass: { hw: 1.29, y: [2.16, 3.33] },
  lodBands: [[0, 1.24, "white"], [1.24, 1.37, "magenta"], [1.37, 9, "yellow"]],
  fittings: (m, n) => {
    m.scope("floor", () => floor(m, n));
    m.scope("headlamps", () => headlamps(m, n, ALT_LAMP));
    m.scope("tail lamps", () => { for (const lat of [-0.07, 0.19]) n.lamp(lat, 1.88, 0.034, "lampRed", "monogram", 8); });
    m.scope("handrails", () => handrails(m, n, "yellow", 2.03));
    m.scope("screen wipers", () => wipers(m, n, [[0.62, 2.98], [0.72, 2.6]], [[0.68, 2.85], [0.76, 2.35]]));
    m.scope("markings", () => {
      monogram(n, 0, 2.76, 0.72);
      for (const lat of [-0.07, 0.19]) n.decal("monogram", fan(at(ngon(8, 0.03).reverse(), lat, 1.61)), 0.006);
      // the works' initials in pink under the windscreens
      n.decal("pinkInk", strokeText("ICF", -0.17, 2.09, 0.19, 0.115, 0.035, false, 0.03), 0.006);
    });
    m.scope("front gear", () => frontGear(m, n, "guard", "guard", "white"));
    m.scope("cattle guard", () => cattleGuard(m, n, "guard", "guard", "guard"));
    m.scope("roof gear", () => roofGear(m, n, "magentaDoor", "magentaDoor", "magentaDoor", [-1]));
  },
};
