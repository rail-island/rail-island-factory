// The ends of the San Francisco cable cars (sfCableCar.ts): the grip end - bumper, fender plank, the
// dash with its lamp, signs or scrolls, the three framed lights over it - and the Powell car's open
// rear platform with its banner dash, rail, full-height poles, folding gate and side steps.
// Drawn for the +X end (the rear one turned). Measures: car 25 head-on at 466 px/m, car 14 from the
// rear at 300 px/m, car 58's scrolls. No `node:` imports: it is bundled into the standalone JS models.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { discTris, liningOn, offsetPlan, onPlan, rectTris, wall, type Plan } from "./horsecarParts.ts";
import { archTris, carNumber, CC, END_BOW, endPlan, grabPole, onWall, smallText, type Uv } from "./sfCableCarKit.ts";
import { block, side } from "./vehicleParts.ts";

/** The black timber bumper, hw half wide, its coupling pocket in the middle; its face stands at x = half. */
function bumper(m: MeshBuilder, half: number, y0: number, y1: number, hw: number, t: number): void {
  m.scope("bumper", () => {
    const plan = endPlan(half, hw);
    wall(m, "black", plan, y0, y1, t);
    const y = (y0 + y1) / 2;
    onPlan(m, "ccSkirt", plan, rectTris(-0.12, 0.12, y - 0.055, y + 0.055, 0.016), 0.004);
  });
}

/** The fender plank before the front wheels, its foot rounded wide, the tow hole in its middle, hung from the frame. */
function fender(m: MeshBuilder, half: number, mat: string): void {
  m.scope("fender", () => {
    const x = half - 0.13;
    const edge: Uv[] = [[0.685, 0.335], [0.7, 0.24], [0.765, 0.16], [0.78, 0.11], [0.75, 0.065], [0.7, 0.05]];
    // the plank as convex pieces: the middle, and the ends' flare
    m.slab(mat, [[x, 0.335, 0.685], [x, 0.335, -0.685], [x, 0.05, -0.7], [x, 0.05, 0.7]], [-0.045, 0, 0]);
    for (const s of [-1, 1]) {
      m.slab(mat, [[x - 0.001, edge[1]![1], s * 0.69], ...edge.slice(1).map(([z, y]): Vec3 => [x - 0.001, y, s * z])], [-0.043, 0, 0]);
      m.rod("black", [x - 0.045, 0.27, s * 0.5], [x - 0.3, 0.46, s * 0.5], 0.026, 5, false);
      block(m, "black", x - 0.3, x - 0.05, 0.33, 0.47, ...side(s, 0.34, 0.42));
    }
    onWall(m, "black", x, 1, discTris(0, 0.185, 0.042, 9), 0.004);
  });
}

/** The head or tail lamp let into a dash at height y: the ring and the lens. */
function dashLamp(m: MeshBuilder, x: number, y: number, ring: string, lens: string, r: number): void {
  m.scope(lens === "lampHead" ? "headlamp" : "tail lamp", () => {
    m.sweep(ring, "x", ngon(14, r, 0, 0, y), x, ngon(14, r * 0.86, 0, 0, y), x + 0.03);
    m.facets("black", discTris(0, y, r * 0.68, 12).map(([u, v]): Vec3 => [x + 0.034, v, -u]), [1, 0, 0]);
    m.sweep(lens, "x", ngon(10, r * 0.54, 0, 0, y), x + 0.03, ngon(10, r * 0.42, 0, 0, y), x + 0.05);
  });
}

/** The yellow sign of a Powell dash, `w` wide about u = uc: POWELL AND MARKET over BAY & TAYLOR FISHERMANS WHARF. */
function destinationSign(m: MeshBuilder, plan: Plan, uc: number, w: number): void {
  const line = (text: string, y: number, h: number): void => onPlan(m, "black", plan, smallText(text, uc, y, h, w * 1.42, 0.18), 0.011);
  onPlan(m, "ccSign", plan, rectTris(uc - w / 2, uc + w / 2, 1.1, 1.32), 0.006);
  onPlan(m, "ccSign", plan, rectTris(uc - w / 2 + 0.01, uc + w / 2 - 0.01, 0.82, 1.09), 0.006);
  onPlan(m, "ccLining", plan, rectTris(uc - w / 2, uc + w / 2, 1.09, 1.1), 0.006);
  line("POWELL", 1.25, 0.05);
  line("AND", 1.19, 0.035);
  line("MARKET", 1.118, 0.05);
  line("BAY & TAYLOR", 1.0, 0.045);
  line("FISHERMANS", 0.928, 0.038);
  line("WHARF", 0.862, 0.038);
}

/** The framed poster on a dash: a golden face in the dark over a yellow caption, as car 24 carries it. */
function poster(m: MeshBuilder, plan: Plan, u0: number, u1: number, y0: number, y1: number): void {
  onPlan(m, "ccStep", plan, rectTris(u0, u1, y0, y1), 0.006);
  onPlan(m, "ccPoster", plan, rectTris(u0 + 0.025, u1 - 0.025, y0 + 0.025, y1 - 0.025), 0.01);
  const um = (u0 + u1) / 2;
  const oval = (v: number, a: number, b: number, n: number): Uv[] => discTris(0, 0, 1, n).map(([p, q]): Uv => [um + p * a, y1 - v + q * b]);
  // the statue's head: the dark crown, the face in the light, its shaded side, the shoulders under the caption
  onPlan(m, "ccLining", plan, oval(0.19, 0.155, 0.15, 10), 0.013);
  onPlan(m, "ccGold", plan, oval(0.24, 0.115, 0.15, 10), 0.016);
  onPlan(m, "ccFrame", plan, [...oval(0.24, 0.115, 0.15, 10)].map(([p, q]): Uv => [Math.max(p, um + 0.03), q]), 0.019);
  onPlan(m, "ccSign", plan, rectTris(u0 + 0.04, u1 - 0.04, y0 + 0.06, y0 + 0.19), 0.022);
  for (const [v, w] of [[0.155, 0.28], [0.12, 0.34], [0.085, 0.31]] as const) onPlan(m, "ccPoster", plan, rectTris(u0 + 0.055, u0 + 0.055 + w, y0 + v - 0.008, y0 + v + 0.01), 0.026);
}

/** A painted ribbon along a centre line v(u) from ua to ub, h wide. */
function ribbon(ua: number, ub: number, v: (u: number) => number, h: number, n: number): Uv[] {
  const out: Uv[] = [];
  for (let i = 0; i < n; i++) {
    const a = ua + ((ub - ua) * i) / n, b = ua + ((ub - ua) * (i + 1)) / n;
    out.push([a, v(a) - h / 2], [b, v(b) - h / 2], [b, v(b) + h / 2], [a, v(a) - h / 2], [b, v(b) + h / 2], [a, v(a) + h / 2]);
  }
  return out;
}

/** The California dash's scrolls: VAN NESS AVE. CALIFORNIA on an arched ribbon, folded down to & MARKET and STREETS either side of the lamp. */
function scrolls(m: MeshBuilder, plan: Plan): void {
  const top = (u: number): number => 1.335 - 0.07 * (u / 0.9) ** 2;
  const low = (u: number): number => 0.915 - 0.1 * ((Math.abs(u) - 0.27) / 0.68) ** 1.4;
  // the folds run behind, darker, from the upper ribbon's ends in to the lower ones
  for (const s of [-1, 1]) onPlan(m, "ccFold", plan, [[s * 0.9, top(0.9) - 0.07], [s * 0.66, top(0.66) - 0.07], [s * 0.3, low(0.3) + 0.075], [s * 0.9, top(0.9) - 0.07], [s * 0.3, low(0.3) + 0.075], [s * 0.52, low(0.52) + 0.075]], 0.004);
  onPlan(m, "ccScroll", plan, ribbon(-0.92, 0.92, top, 0.15, 8), 0.007);
  for (const s of [-1, 1]) {
    onPlan(m, "ccScroll", plan, ribbon(s * 0.27, s * 0.95, low, 0.155, 4), 0.007);
    // the curled tail at the outer end
    onPlan(m, "ccFold", plan, [[s * 0.95, low(0.95) - 0.077], [s * 0.95, low(0.95) + 0.02], [s * 1.01, low(0.95) - 0.09]], 0.007);
  }
  const along = (tris: readonly Uv[], v: (u: number) => number): Uv[] => tris.map(([u, y]): Uv => [u, y + v(u)]);
  onPlan(m, "ccLetter", plan, along(smallText("VAN NESS AVE. CALIFORNIA", 0, -0.045, 0.09, 0.62, 0.18), top), 0.011);
  onPlan(m, "ccLetter", plan, along(smallText("& MARKET", -0.61, -0.045, 0.09, 0.62, 0.18), low), 0.011);
  onPlan(m, "ccLetter", plan, along(smallText("STREETS", 0.61, -0.045, 0.09, 0.62, 0.18), low), 0.011);
}

/** One line's grip end at the bumper's face x = half: `powell` gives the white dash with its signs, otherwise the scrolls. */
export function gripEnd(m: MeshBuilder, half: number, powell: boolean, number: string): void {
  const xe = half - 0.1, plan = endPlan(xe);
  const post = powell ? "ccBody" : "ccFrame", dash = powell ? "ccPanel" : "ccBody";
  bumper(m, half, 0.47, CC.cap, CC.bumper, 0.19);
  fender(m, half, "ccFender");
  m.scope("dash", () => {
    wall(m, dash, plan, CC.cap, 1.445, 0.05);
    wall(m, "black", plan, 1.445, 1.475, 0.06, 0.008);
    onPlan(m, "ccLining", plan, [...rectTris(-0.337, -0.331, 0.68, 1.44), ...rectTris(0.331, 0.337, 0.68, 1.44)], 0.003);
    if (powell) {
      liningOn(m, "ccLining", plan, -0.99, 0.99, CC.cap + 0.045, 1.4, 0.013, 0.06, 0.004);
      destinationSign(m, plan, -0.68, 0.46);
      poster(m, plan, 0.43, 0.91, 0.79, 1.36);
      onPlan(m, "ccLining", plan, carNumber(number, 0, 1.235, 0.15), 0.006);
      dashLamp(m, xe, 1.05, "ccPole", "lampHead", 0.135);
    } else {
      scrolls(m, plan);
      onPlan(m, "ccLetter", plan, carNumber(number, 0, 1.065, 0.165), 0.006);
      dashLamp(m, xe, 0.905, "black", "lampHead", 0.125);
    }
  });
  // the Powell cars' panes have flat arches, the California cars' are square
  const rise = powell ? 0.035 : 0.006;
  m.scope("end windows", () => {
    // three framed lights filling the end between narrow posts, seen from both sides
    const shell = offsetPlan(plan, -0.015), inside = [...offsetPlan(plan, -0.06)].reverse();
    wall(m, post, shell, 1.475, 2.545, 0.045);
    for (const [uc, w, top] of [[-0.69, 0.29, 2.42], [0, 0.315, 2.445], [0.69, 0.29, 2.42]] as const) {
      const g = w - 0.062;
      // the frame stands proud of the posts
      const a = uc - w, b = uc + w;
      onPlan(m, "ccFrame", shell, rectTris(a, b, 1.49, top), 0.014);
      onPlan(m, "ccReveal", shell, [...rectTris(a - 0.007, a, 1.485, top + 0.007), ...rectTris(b, b + 0.007, 1.485, top + 0.007), ...rectTris(a, b, top, top + 0.007)], 0.006);
      onPlan(m, "ccReveal", shell, archTris(uc - g - 0.008, uc + g + 0.008, 1.602, top - 0.052, rise), 0.017);
      onPlan(m, "glass", shell, archTris(uc - g, uc + g, 1.61, top - 0.06, rise), 0.021);
      onPlan(m, powell ? "ccFrame" : "ccCeiling", inside, rectTris(a, b, 1.49, top), 0.004);
      onPlan(m, "glass", inside, archTris(uc - g, uc + g, 1.61, top - 0.06, rise), 0.008);
      if (powell && uc !== 0) for (const y of [1.69, 1.81]) onPlan(m, "ccPole", shell, rectTris(uc - g, uc + g, y, y + 0.014), 0.026);
    }
    // the corner posts down to the sill, and their grab poles standing on the bumper
    const xc = xe - END_BOW;
    for (const s of [-1, 1]) {
      block(m, post, xc - 0.1, xc - 0.012, CC.floor - 0.02, 2.545, ...side(s, CC.half - 0.08, CC.half - 0.002));
      grabPole(m, xc - 0.06, s, CC.cap, 2.12, [1.27, 2.07]);
    }
  });
}

/** The Powell car's rear platform from the saloon's end (model x = -xs in the turned frame) to the bumper: drawn for +X. */
export function rearPlatform(m: MeshBuilder, half: number, xs: number, number: string): void {
  const xe = half - 0.06, plan = endPlan(xe, 0.94), xc = xe - END_BOW;
  bumper(m, half, 0.5, CC.cap, 1.02, 0.14);
  m.scope("dash", () => {
    // the white banner dash, its corners cut: maroon bands above and below, mauve at the sides
    const w = 0.94, y0 = 0.69, y1 = 1.5, c = 0.075;
    wall(m, "ccPanel", plan, y0 + c, y1 - c, 0.035);
    wall(m, "ccPanel", endPlan(xe, w - c * 0.6), y0, y0 + c, 0.035);
    wall(m, "ccPanel", endPlan(xe, w - c * 0.6), y1 - c, y1, 0.035);
    for (const [a, b] of [[0.725, 0.835], [1.355, 1.465]] as const) onPlan(m, "ccBody", plan, [...rectTris(-0.8, 0.8, a, b), ...rectTris(-0.86, -0.8, a + 0.03, b - 0.03), ...rectTris(0.8, 0.86, a + 0.03, b - 0.03)], 0.005);
    for (const s of [-1, 1]) onPlan(m, "ccMauve", plan, rectTris(Math.min(s * 0.78, s * 0.87), Math.max(s * 0.78, s * 0.87), 0.85, 1.34), 0.005);
    onPlan(m, "ccTrim", plan, smallText("MARKET STREET &", 0, 1.377, 0.066, 0.95, 0.2, 0.3), 0.01);
    onPlan(m, "ccTrim", plan, smallText("FISHERMANS WHARF", 0, 0.747, 0.066, 0.95, 0.2, 0.3), 0.01);
    onPlan(m, "ccLining", plan, carNumber(number, 0.06, 1.03, 0.14), 0.006);
  });
  m.scope("signs", () => {
    // the same yellow sign and a blue-footed poster, set between the bands
    m.moved(([x, y, z]) => [x, 0.855 + (y - 0.82) * 0.97, z], () => destinationSign(m, plan, -0.46, 0.46));
    onPlan(m, "ccSky", plan, rectTris(0.29, 0.74, 1.07, 1.345), 0.006);
    onPlan(m, "ccNavy", plan, rectTris(0.29, 0.74, 0.845, 1.07), 0.006);
  });
  m.scope("tail lamps", () => {
    for (const s of [-1, 1]) {
      block(m, "black", half - 0.16, half - 0.08, 0.4, 0.5, ...side(s, 0.5, 0.58));
      m.sweep("lampRed", "x", ngon(8, 0.032, 0, s * 0.54, 0.445), half - 0.08, ngon(8, 0.026, 0, s * 0.54, 0.445), half - 0.06);
    }
  });
  m.scope("rail and poles", () => {
    // the varnished rail on its turned feet, the poles from the bumper to the roof
    wall(m, "ccFrame", endPlan(xe + 0.005, 1.0), 1.565, 1.605, 0.06);
    for (const z of [-0.55, 0.55]) block(m, "ccFrame", xe - 0.05, xe - 0.02, 1.48, 1.57, z - 0.015, z + 0.015);
    for (const s of [-1, 1]) {
      const px = xc - 0.0, pz = s * 0.985;
      m.rod("ccPole", [px, CC.cap - 0.02, pz], [px, 2.57, pz], 0.021, 6, false);
      for (const y of [0.8, 1.35]) block(m, "ccPole", px - 0.014, px + 0.014, y - 0.02, y + 0.02, ...side(s, 0.9, 0.975));
    }
    // the hand brake's stem and crank behind the dash
    m.rod("steel", [xe - 0.14, CC.floor, 0], [xe - 0.14, 1.66, 0], 0.02, 5, false);
    m.rod("steel", [xe - 0.14, 1.66, -0.03], [xe - 0.14, 1.72, 0.15], 0.02, 5);
  });
  m.scope("platform steps", () => {
    for (const s of [-1, 1]) {
      block(m, "black", xs + 0.06, xc - 0.1, 0.36, CC.floor - 0.03, ...side(s, 0.7, 0.8));
      block(m, "black", xs + 0.06, xc - 0.1, 0.33, 0.36, ...side(s, 0.7, CC.half));
      m.facets("ccWood", rectTris(xs + 0.08, xc - 0.12, 0.72, CC.half - 0.02).map(([x, z]): Vec3 => [x, 0.364, s * z]), [0, 1, 0]);
      for (const x of [xs + 0.06, xc - 0.13]) block(m, "black", x, x + 0.03, 0.36, CC.floor - 0.03, ...side(s, 0.8, CC.half - 0.03));
    }
  });
  m.scope("folding gate", () => {
    // the black lattice across the car's left side, the +Z side of the turned frame, closed between the saloon and the rear pole
    const z = CC.half - 0.05, x0 = xs + 0.09, x1 = xc - 0.05, n = 7, p = (x1 - x0) / n;
    for (let i = 0; i <= n; i++) m.rod("black", [x0 + i * p, 0.7, z], [x0 + i * p, 1.56, z], 0.011, 4);
    for (let i = 0; i < n; i++) {
      const a = x0 + i * p;
      for (const y of [0.72, 1.14]) m.slab("black", [[a, y, z + 0.006], [a + 0.016, y, z + 0.006], [a + p, y + 0.4, z + 0.006], [a + p - 0.016, y + 0.4, z + 0.006]], [0, 0, 0.006]);
    }
    for (const y of [0.7, 1.55]) m.rod("black", [x0, y, z - 0.012], [x1, y, z - 0.012], 0.012, 4, false);
  });
}
