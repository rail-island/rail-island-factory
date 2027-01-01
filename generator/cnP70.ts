// China Railway's P70 covered wagon (unit `covered` of the C70 / P70 design, cnC70.ts), drawn as the
// black P70 3817696: 17.0 m over the couplers, 16.1 x 2.8 x 2.8 m inside, 24.6 t tare, 70 t, 145 m3.
//
// Measured through a camera fitted to P70 3817696's photograph (22 points, 3.6 px rms) and on the
// close views of P70 3808323 and 0201654:
// - The side: the double sliding door over the middle 3.16 m, and six bays 0.92 m wide and an end bay
//   1.02 m wide on each side of it, between hat-section posts. Every bay has four long pressings,
//   0.24 m tall with a shallow upper slope, at 1.62, 2.18, 2.74 and 3.30 m, and a narrow one under the eaves.
// - The second bay from each end and the third from the door have a hatch in place of the upper two
//   pressings: 0.80 m wide, 2.86 - 3.36 m up, an oval pressed in it, two bars hinged at its top, a
//   lintel over it between the posts.
// - The bays beside the door have a toothed strip at 1.90 m, and the side sheet reaches 0.15 m lower
//   between the bogies.
// - The roof: an arch with 21 narrow ribs 0.75 m apart (not at the posts' pitch), four domed ventilators
//   at +-3.4 and +-6.4 m, an eaves board, and an L-shaped rail over each ladder.
// - The ends: four deep posts under the roof's overhang. End 1 (+X): the hand brake wheel between the
//   two posts nearest the ladder's corner, two grab rails, the platform at 1.55 m, the overhead line warning.
//
// Its height (eaves 4.0 m) is scaled from the published inside measures, as is the body's length.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { brakeWheel, endBlock, endGear, hatPost, k6Bogie, ladder, pressing, sideBlock, sillStep, underframe, upright } from "./cnC70Parts.ts";
import { emblem, endWall, han, loadMarks, ringMark, sideWall, stencil } from "./cnC70Marks.ts";

/** The P70: half lengths over the couplers and the body, the side sheet's outer face, heights, the roof's rise over the eaves. */
export const P70 = {
  face: 8.5, body: 8.12, hw: 1.45, sill: 0.98, belly: 0.83, floor: 1.15, eaves: 4.0, rise: 0.67,
  postHw: 1.55,
  /** The door frame's posts (+-) and the bays' pitch beside them. */
  door: 1.58, pitch: 0.92,
  centre: 6.0,
  /** The pressings' feet, and their height. */
  rows: [1.62, 2.18, 2.74, 3.3], rowH: 0.24, rowD: 0.045,
  /** The ventilators on the ridge. */
  caps: [-6.4, -3.38, 3.38, 6.4],
  number: "3817696",
};

/** The posts along a side (u): the corners, and both sides of the door. */
function p70Posts(): number[] {
  const p = P70;
  const right: number[] = [];
  for (let i = 0; i <= 6; i++) right.push(p.door + i * p.pitch);
  right.push(p.body);
  const left = right.map((u) => -u).reverse();
  return [...left, ...right];
}

/** The arched roof `off` over the shell: (z, y) from one eave over the ridge to the other. */
function roofArc(off: number, n: number): Array<[number, number]> {
  const p = P70;
  const R = (p.hw * p.hw + p.rise * p.rise) / (2 * p.rise);
  const cy = p.eaves + p.rise - R;
  const a0 = Math.asin(p.hw / R);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const a = -a0 + (2 * a0 * i) / n;
    pts.push([(R + off) * Math.sin(a), cy + (R + off) * Math.cos(a)]);
  }
  return pts;
}

/** The roof sheet's height over z. */
function roofY(z: number): number {
  const p = P70;
  const R = (p.hw * p.hw + p.rise * p.rise) / (2 * p.rise);
  return p.eaves + p.rise - R + Math.sqrt((R + 0.03) * (R + 0.03) - z * z);
}

export function buildP70(m: MeshBuilder): void {
  const p = P70;
  const L = p.body;
  underframe(m, L - 0.02, p.hw, p.floor, p.centre, p.belly + 0.01, p.sill + 0.01);
  m.scope("body", () => {
    // the shell up to the eaves; the roof closes it
    endBlock(m, "wgBody", 1, -L, L, p.sill, p.eaves - 0.03, -p.hw, p.hw);
    m.scope("roof", () => p70Roof(m));
    for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => p70End(m, e));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => p70Side(m, s));
  });
  m.scope("trucks", () => {
    m.scope("front truck", () => k6Bogie(m, p.centre));
    m.scope("rear truck", () => k6Bogie(m, -p.centre));
  });
  for (const e of [1, -1]) endGear(m, e, L, p.face, p.sill - 0.02);
}

function p70Roof(m: MeshBuilder): void {
  const p = P70;
  const L = p.body;
  const over = L + 0.13;
  const skin = roofArc(0.03, 16);
  const ring: Ring = [[-p.hw - 0.02, p.eaves - 0.03], [p.hw + 0.02, p.eaves - 0.03], ...[...skin].reverse()];
  m.sweep("wgRoof", "x", ring, -over, ring, over);
  // the ribs: thin flats standing on the sheet, from eave to eave
  const low = roofArc(0.028, 8), high = roofArc(0.085, 8);
  for (let k = -10; k <= 10; k++) {
    const x = k * 0.75;
    for (let i = 0; i < 8; i++) {
      const a = low[i]!, b = low[i + 1]!, c = high[i + 1]!, d = high[i]!;
      const P = (q: readonly [number, number], dx: number): Vec3 => [x + dx, q[1], q[0]];
      m.quad("wgEdge", P(d, -0.018), P(c, -0.018), P(c, 0.018), P(d, 0.018));
      m.quad("wgShade", P(d, 0.018), P(c, 0.018), P(b, 0.018), P(a, 0.018));
      m.quad("wgShade", P(c, -0.018), P(d, -0.018), P(a, -0.018), P(b, -0.018));
    }
    for (const s of [-1, 1]) {
      const a = low[s > 0 ? 8 : 0]!, d = high[s > 0 ? 8 : 0]!;
      const q: Vec3[] = [[x - s * 0.018, a[1], a[0]], [x + s * 0.018, a[1], a[0]], [x + s * 0.018, d[1], d[0]], [x - s * 0.018, d[1], d[0]]];
      m.quad("wgEdge", q[0]!, q[1]!, q[2]!, q[3]!);
    }
  }
  // the domed ventilators on the ridge
  const crown = p.eaves + p.rise;
  for (const x of p.caps) {
    upright(m, "wgDark", ngon(8, 0.19, 0, x, 0), crown - 0.02, crown + 0.07);
    upright(m, "wgBody", ngon(10, 0.3, 0, x, 0), crown + 0.07, crown + 0.1);
    m.loft("wgEdge", ngon(10, 0.3, 0, x, 0), crown + 0.1, ngon(10, 0.21, 0, x, 0), crown + 0.145, false);
    m.loft("wgWorn", ngon(10, 0.21, 0, x, 0), crown + 0.145, ngon(10, 0.06, 0, x, 0), crown + 0.17);
  }
  // the rail over each ladder: along the roof, then up its slope at the end
  for (const s of [-1, 1]) {
    const P = (u: number, z: number, d: number): Vec3 => [s * u, roofY(z) + d, s * z];
    const a = L - 0.85, b = L + 0.03, rail = (q: Vec3, r: Vec3): void => m.rod("rail", q, r, 0.017, 5);
    rail(P(a, 1.24, -0.01), P(a, 1.24, 0.12));
    rail(P(a, 1.24, 0.12), P(b, 1.24, 0.12));
    rail(P(b, 1.24, -0.01), P(b, 1.24, 0.12));
    rail(P(b, 1.24, 0.12), P(b, 0.8, 0.12));
    rail(P(b, 0.8, 0.12), P(b, 0.8, -0.01));
  }
}

function p70End(m: MeshBuilder, e: number): void {
  const p = P70;
  const L = p.body;
  // the deep posts under the overhang, their feet cut back
  for (const u of [-0.93, -0.31, 0.31, 0.93]) {
    const ring = (d: number, w: number): Ring => [[e * (L - 0.004), -e * (u - 0.04)], [e * (L - 0.004), -e * (u + 0.04)], [e * (L + d), -e * (u + w)], [e * (L + d), -e * (u - w)]];
    upright(m, "wgEdge", ring(0.11, 0.028), p.sill + 0.16, p.eaves - 0.035);
    // (the foot tapers to the sheet over the end sill)
    endBlock(m, "wgEdge", e, L - 0.006, L + 0.045, p.sill + 0.06, p.sill + 0.16, u - 0.036, u + 0.036);
  }
  // the corner posts and the end sill
  for (const u of [-p.hw - 0.005, p.hw - 0.045]) endBlock(m, "wgBody", e, L - 0.05, L + 0.02, p.sill + 0.005, p.eaves - 0.035, u, u + 0.05);
  endBlock(m, "wgBody", e, L - 0.002, L + 0.025, p.sill + 0.01, p.sill + 0.26, -p.hw + 0.05, p.hw - 0.05);
  // the lamp bracket beside the middle
  endBlock(m, "wgEdge", e, L - 0.008, L + 0.1, 2.72, 2.84, -0.14, 0.0);
  if (e < 0) return;
  brakeWheel(m, e, L, -0.62, 2.66, 1.0);
  const P = (a: number, y: number, u: number): Vec3 => [e * (L + a), y, -e * u];
  m.scope("grab rails", () => {
    for (const y of [2.68, 3.28]) {
      m.rod("rail", P(0, y + 0.05, -1.36), P(0.08, y + 0.05, -1.36), 0.014, 5);
      m.rod("rail", P(0.08, y + 0.05, -1.36), P(0.08, y, -1.28), 0.014, 5);
      m.rod("rail", P(0.08, y, -1.28), P(0.08, y, -1.03), 0.014, 5);
      m.rod("rail", P(0.08, y, -1.03), P(0, y, -1.03), 0.014, 5);
    }
  });
  m.scope("brake platform", () => {
    endBlock(m, "wgWorn", e, L + 0.02, L + 0.3, 1.54, 1.57, -1.42, -0.6);
    endBlock(m, "wgEdge", e, L + 0.3, L + 0.315, 1.5, 1.585, -1.42, -0.6);
    for (const u of [-1.34, -0.72]) m.rod("wgEdge", P(0.28, 1.54, u), P(0.01, 1.2, u), 0.02, 5);
  });
  // "working under the overhead line: mind your safety", painted beside the grab rails
  m.scope("lettering", () => {
    const w = endWall(e, L + 0.004);
    han(m, "wgInk", w, ["jie", "chu", "wang", "xia", "cao", "zuo"], -1.395, 3.04, 0.06, 0.007);
    han(m, "wgInk", w, ["zhu", "yi", "an", "quan"], -1.325, 2.94, 0.06, 0.007);
  });
}

function p70Side(m: MeshBuilder, s: number): void {
  const p = P70;
  const L = p.body, hw = p.hw;
  const posts = p70Posts();
  m.scope("eaves", () => {
    // the eaves board, leaning out to its foot, and the door's upper track under it
    const q: Ring = [[s * (hw - 0.01), p.eaves + 0.04], [s * (hw - 0.01), p.eaves - 0.1], [s * (hw + 0.13), p.eaves - 0.1], [s * (hw + 0.1), p.eaves + 0.02]];
    m.sweep("wgBody", "x", q, -L - 0.132, q, L + 0.132);
    sideBlock(m, "wgEdge", s, -L - 0.13, L + 0.13, p.eaves - 0.105, p.eaves - 0.085, hw + 0.1, hw + 0.136);
    sideBlock(m, "wgEdge", s, -3.24, 3.24, p.eaves - 0.17, p.eaves - 0.1, hw, hw + 0.17);
  });
  m.scope("side sill", () => {
    // the sheet's foot, lower between the bogies
    const P = (u: number, y: number): Vec3 => [s * u, y, s * hw];
    m.slab("wgBody", [P(-5.16, p.sill), P(-4.4, p.belly), P(4.4, p.belly), P(5.16, p.sill)], [0, 0, -s * 0.03]);
    sideBlock(m, "wgDark", s, -L, L, 1.12, 1.128, hw - 0.01, hw + 0.003);
  });
  m.scope("posts", () => {
    for (let i = 1; i + 1 < posts.length; i++) {
      const u = posts[i]!, at = Math.abs(u);
      if (at < p.door + 0.01) hatPost(m, "wgEdge", s, u, 0.1, p.belly + 0.01, p.eaves - 0.17, hw - 0.01, hw + 0.1);
      else hatPost(m, "wgEdge", s, u, 0.13, at < 4.4 ? p.belly + 0.05 : p.sill + 0.005, p.eaves - 0.1, hw - 0.01, p.postHw);
    }
  });
  const bay = (i: number): readonly [number, number] => (i < 7 ? [posts[i]!, posts[i + 1]!] : [posts[i + 1]!, posts[i + 2]!]);
  m.scope("panels", () => {
    for (let i = 0; i < 14; i++) {
      const b = bay(i), u0 = b[0] + 0.095, u1 = b[1] - 0.095;
      const vent = i === 1 || i === 4 || i === 9 || i === 12;
      for (let k = 0; k < (vent ? 2 : 4); k++) pressing(m, s, u0, u1, p.rows[k]!, p.rows[k]! + p.rowH, hw, p.rowD);
      ridge(m, s, u0 + 0.02, u1 - 0.02, 3.72, 3.78);
      if (vent) hatch(m, s, b[0], b[1]);
      // beside the door: the toothed strip that holds it ajar
      if (i === 6 || i === 7) {
        sideBlock(m, "wgEdge", s, b[0] + 0.06, b[1] - 0.06, 1.89, 1.95, hw, hw + 0.035);
        for (let k = 0; k < 7; k++) slot(m, s, b[0] + 0.12 + k * 0.105, b[0] + 0.17 + k * 0.105, 1.905, 1.94, hw + 0.039);
      }
    }
    // the hooks on the posts two bays from the door, which catch the open leaves
    for (const e of [-1, 1]) sideBlock(m, "wgDark", s, e * 3.3 - 0.14, e * 3.3 + 0.14, 2.0, 2.07, hw, hw + 0.13);
  });
  m.scope("sliding door", () => p70Door(m, s));
  ladder(m, s, 7.5, 7.9, 1.17, 3.75, 7, hw, hw + 0.12, [1.43, 2.67, 3.63]);
  sillStep(m, s, 7.56, 7.88, 0.46, p.sill, hw - 0.022);
  m.scope("lettering", () => p70Marks(m, s));
}

/** The narrow pressing under the eaves: a ridge lit on its upper side. */
function ridge(m: MeshBuilder, s: number, u0: number, u1: number, y0: number, y1: number): void {
  const P = (u: number, y: number, z: number): Vec3 => [s * u, y, s * (P70.hw + z)];
  const y = (y0 + y1) / 2;
  m.quad("wgShade", P(u0, y0, 0), P(u1, y0, 0), P(u1, y, 0.022), P(u0, y, 0.022));
  m.quad("wgDust", P(u0, y, 0.022), P(u1, y, 0.022), P(u1, y1, 0), P(u0, y1, 0));
  m.tri("wgShade", P(u0, y0, 0), P(u0, y, 0.022), P(u0, y1, 0));
  m.tri("wgShade", P(u1, y0, 0), P(u1, y1, 0), P(u1, y, 0.022));
}

/** A dark slot painted at z = zw. */
function slot(m: MeshBuilder, s: number, u0: number, u1: number, y0: number, y1: number, zw: number): void {
  const P = (u: number, y: number): Vec3 => [s * u, y, s * zw];
  m.quad("wgDark", P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1));
}

/** A ventilating hatch between the posts at a and b on side s. */
function hatch(m: MeshBuilder, s: number, a: number, b: number): void {
  const hw = P70.hw, u = (a + b) / 2;
  m.scope("hatch", () => {
    // the lintel, and the seam of the panel under the hatch
    sideBlock(m, "wgWorn", s, a + 0.06, b - 0.06, 3.41, 3.46, hw, hw + 0.085);
    sideBlock(m, "wgDark", s, a + 0.06, b - 0.06, 2.72, 2.73, hw, hw + 0.004);
    // the dark joint round the plate, the plate with its bevelled edge
    sideBlock(m, "wgDark", s, u - 0.4, u + 0.4, 2.82, 3.4, hw, hw + 0.01);
    const at = (w: number, y0: number, y1: number, c: number, z: number): Vec3[] =>
      ([[-w + c, y0], [w - c, y0], [w, y0 + c], [w, y1 - c], [w - c, y1], [-w + c, y1], [-w, y1 - c], [-w, y0 + c]] as Array<[number, number]>).map((q): Vec3 => [s * (u + q[0]), q[1], s * z]);
    const o = at(0.39, 2.845, 3.385, 0.05, hw + 0.01), n = at(0.36, 2.875, 3.355, 0.05, hw + 0.06);
    for (let i = 0; i < 8; i++) m.quad(i > 2 && i < 6 ? "wgWorn" : "wgHatch", o[i]!, o[(i + 1) % 8]!, n[(i + 1) % 8]!, n[i]!);
    for (let i = 1; i < 7; i++) m.tri("wgHatch", n[0]!, n[i]!, n[i + 1]!);
    // the oval pressed in it, a ridge with a lit upper edge
    const oval = (i: number, g: number, z: number): Vec3 => {
      const t = (i / 14) * Math.PI * 2;
      return [s * (u + Math.cos(t) * (0.2 + g)), 3.15 + Math.sin(t) * (0.1 + g), s * z];
    };
    for (let i = 0; i < 14; i++) {
      const top = i < 7;
      m.quad(top ? "wgWorn" : "wgShade", oval(i, 0.018, hw + 0.06), oval(i + 1, 0.018, hw + 0.06), oval(i + 1, 0, hw + 0.08), oval(i, 0, hw + 0.08));
      m.quad(top ? "wgShade" : "wgWorn", oval(i, 0, hw + 0.08), oval(i + 1, 0, hw + 0.08), oval(i + 1, -0.018, hw + 0.06), oval(i, -0.018, hw + 0.06));
    }
    // the two bars, their hinges and their latches under the plate
    for (const d of [-0.265, 0.265]) {
      sideBlock(m, "wgWorn", s, u + d - 0.016, u + d + 0.016, 2.84, 3.28, hw + 0.085, hw + 0.115);
      sideBlock(m, "wgEdge", s, u + d - 0.045, u + d + 0.045, 3.24, 3.3, hw + 0.05, hw + 0.12);
      sideBlock(m, "wgEdge", s, u + d - 0.045, u + d + 0.045, 2.8, 2.865, hw + 0.005, hw + 0.12);
      // the stops the open hatch rests on
      sideBlock(m, "wgDark", s, u + d * 0.95 - 0.035, u + d * 0.95 + 0.035, 2.49, 2.55, hw, hw + 0.07);
    }
  });
}

/** The double sliding door on side s. */
function p70Door(m: MeshBuilder, s: number): void {
  const p = P70;
  const hw = p.hw, d = p.door - 0.06;
  const y0 = 1.06, y1 = p.eaves - 0.17;
  sideBlock(m, "wgBody", s, -d, d, y0, y1, hw, hw + 0.04);
  const pitch = (y1 - y0 - 0.06) / 10;
  for (const e of [-1, 1]) {
    const u0 = e > 0 ? 0.075 : -d + 0.05, u1 = e > 0 ? d - 0.05 : -0.075;
    for (let k = 0; k < 10; k++) {
      const y = y0 + 0.05 + k * pitch;
      pressing(m, s, u0, u1, y, y + pitch * 0.74, hw + 0.04, 0.045, 0.24);
    }
    sideBlock(m, "wgEdge", s, e > 0 ? d - 0.04 : -d, e > 0 ? d : -d + 0.04, y0, y1, hw + 0.04, hw + 0.09);
    // the pull rings near each leaf's corners and the rollers at its foot
    for (const y of [1.46, 3.36]) {
      const u = e * 0.8, z = hw + 0.12;
      for (const g of [-0.055, 0.055]) m.rod("wgWorn", [s * (u + g), y, s * z], [s * (u + g), y + 0.16, s * (hw + 0.07)], 0.013, 4, false);
      m.rod("wgWorn", [s * (u - 0.055), y, s * z], [s * (u + 0.055), y, s * z], 0.013, 4);
    }
    for (const u of [0.3, 1.25]) {
      const q = [[-0.1, 0], [0.1, 0], [0.085, 0.07], [0.04, 0.12], [-0.04, 0.12], [-0.085, 0.07]].map((c): Vec3 => [s * (e * u + c[0]!), y0 + 0.01 + c[1]!, s * (hw + 0.11)]);
      m.slab("wgWorn", q, [0, 0, -s * 0.06]);
    }
  }
  // the leaves' meeting edges, the bar over the door's middle and the locks
  for (const u of [-0.035, 0.035]) sideBlock(m, "wgEdge", s, u - 0.026, u + 0.026, y0, y1, hw + 0.04, hw + 0.1);
  m.rod("wgDark", [s * 0.0, y0 + 0.1, s * (hw + 0.115)], [s * 0.0, y1 - 0.1, s * (hw + 0.115)], 0.018, 6);
  m.rod("wgWorn", [s * -0.16, 2.22, s * (hw + 0.13)], [s * 0.5, 2.22, s * (hw + 0.13)], 0.02, 6);
  for (const u of [-0.12, 0.46]) sideBlock(m, "wgDark", s, u - 0.05, u + 0.05, 2.17, 2.27, hw + 0.06, hw + 0.15);
  sideBlock(m, "wgDark", s, -0.1, 0.12, 1.62, 1.78, hw + 0.08, hw + 0.15);
  // the lower track the leaves roll on, and the step hung under its right-hand end
  sideBlock(m, "wgEdge", s, -3.24, 3.24, 0.96, 1.03, hw, hw + 0.13);
  sideBlock(m, "wgWorn", s, -3.24, 3.24, 1.03, 1.045, hw + 0.095, hw + 0.13);
  for (const u of [-3.1, -2.1, -0.7, 0.7, 2.1, 3.1]) sideBlock(m, "wgDark", s, u - 0.03, u + 0.03, 0.86, 0.96, hw, hw + 0.1);
  sillStep(m, s, 1.34, 1.66, 0.52, p.belly + 0.05, hw + 0.01);
}

function p70Marks(m: MeshBuilder, s: number): void {
  const p = P70;
  const w = sideWall(s, p.hw + 0.004), face = sideWall(s, p.hw + p.rowD + 0.004);
  // the type and the number between the pressings, the number split by the post as painted
  stencil(m, "wgInk", w, "P", -5.98, 3.03, 0.2, 0.13, 0);
  stencil(m, "wgInk", w, "70", -5.82, 3.03, 0.12, 0.075, 0.022, 0.025);
  emblem(m, "wgInk", w, -4.8, 3.155, 0.118);
  stencil(m, "wgInk", w, p.number.slice(0, 4), -6.085, 2.465, 0.235, 0.135, 0.042);
  stencil(m, "wgInk", w, p.number.slice(4), -5.14, 2.465, 0.235, 0.135, 0.042);
  // the load marks, the inside measures on the pressing among them
  loadMarks(m, [w, w, w, face, w], 5.37, [2.645, 2.54, 2.435, 2.23, 2.075], 0.084, ["70t", "24.6t", "145m", "16.1x2.8", "1.6"]);
  ringMark(m, "wgInk", w, 5.45, 1.97, 0.055, 0.042, 10);
  ringMark(m, "wgInk", w, 5.66, 1.97, 0.055, 0.042, 10);
  // the type and the number again over the sill, either side of a post
  stencil(m, "wgInk", w, "P", 4.77, 1.19, 0.17, 0.11, 0);
  stencil(m, "wgInk", w, "70", 4.905, 1.19, 0.1, 0.06, 0.018, 0.02);
  stencil(m, "wgInk", w, p.number, 5.335, 1.19, 0.17, 0.079, 0.019, 0.028);
  // the end numbers: 1 at the hand brake's end (+X), 2 at the other
  stencil(m, "wgInk", w, s > 0 ? "2" : "1", -8.02, 1.2, 0.12, 0.07, 0);
  stencil(m, "wgInk", w, s > 0 ? "1" : "2", 7.97, 1.2, 0.12, 0.07, 0);
}
