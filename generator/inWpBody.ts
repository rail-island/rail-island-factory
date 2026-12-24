// The boiler, running board and cab of the WP class (inWp.ts): the big smooth barrel under a casing that runs on
// from the nose to the cab roof, the crowned chimney, silver bands and pipes along the side, the level board with
// its shallow valance, the cab whose front windows stand askew, the firebox and pipes below it.
// Measures and photographs: inWpParts.ts.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { onSide, pipe, plate, rivet, sideRivets } from "./inDhrBParts.ts";
import { WP, fan, lathe, onBoiler, roof, roofY, sideText, type WpLivery } from "./inWpParts.ts";

const B = WP.boiler;
const C = WP.cab;
/** The foot of the cab front, at the board. */
const D_FOOT = 2.15;
/** The side sheets' top, under the roof's edge. */
const SHEET = C.eaves - 0.035;

/** The casing's section where its crown is at `top`: from its foot on one side over to the other; `top` 0 lies on the boiler itself. */
function casingSection(top: number): Pt[] {
  const a0 = WP.casing.foot, out: Pt[] = [];
  const [z0, y0] = onBoiler(B.r, a0);
  for (let k = 0; k <= 12; k++) {
    const f = k / 12;
    if (top === 0) out.push(onBoiler(B.r + 0.004, a0 + (Math.PI - 2 * a0) * f));
    else {
      // an ellipse on the foot, its sides leaning in
      const a = Math.PI * f;
      const c = Math.cos(a), s = Math.sin(a);
      out.push([z0 * c * (0.9 + 0.1 * Math.abs(c)) + 0.012 * Math.sign(c) * Math.abs(c), y0 + (top - y0) * Math.pow(s, 0.85)]);
    }
  }
  return out;
}

function boiler(t: Steam, l: WpLivery): void {
  const m = t.m, n = 36;
  m.scope("smokebox", () => lathe(m, "jacket", "x", B.y, 0, 1, [[t.X(B.step), B.barrel], [t.X(B.step), B.r], [t.X(B.ring), B.r]], n));
  m.scope("barrel", () => lathe(m, "jacket", "x", B.y, 0, 1, [[t.X(B.x1), B.barrel], [t.X(B.step), B.barrel]], n));
  m.scope("boiler bands", () => {
    // from the board up to the casing's foot, on the barrel's own facets
    const r = B.barrel + 0.012, step = (2 * Math.PI) / n;
    for (const x of [4.62, 4.8, 5.95, 7.0, 8.0, 8.95, 9.8, 10.55]) for (const s of [1, -1]) for (let k = -5; k < 4; k++) {
      const [a, b] = [(k + 0.5) * step, (k + 1.5) * step];
      const P = (w: number, xx: number): Vec3 => [t.X(xx), B.y + r * Math.sin(w), s * r * Math.cos(w)];
      m.facets("chrome", fan([P(a, x - 0.035), P(b, x - 0.035), P(b, x + 0.035), P(a, x + 0.035)]), [0, Math.sin((a + b) / 2), s * Math.cos((a + b) / 2)]);
    }
  });
  m.scope("casing", () => {
    // lofted from the nose's ring over the chimney to the cab
    const xs: number[] = [B.ring + 0.05], secs: Pt[][] = [casingSection(0)];
    for (const [x, y] of WP.casing.crown as Pt[]) { xs.push(x); secs.push(casingSection(y)); }
    for (let i = 0; i + 1 < xs.length; i++) for (let k = 0; k < 12; k++) {
      const P = (j: number, q: number): Vec3 => { const p = secs[j]![q]!; return [t.X(xs[j]!), p[1], p[0]]; };
      const [a, b, c, d] = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)];
      const nv: Vec3 = [0, (a[1] + d[1]) / 2 - B.y + 0.2, (a[2] + d[2]) / 2];
      m.facets("casing", [a, b, c, a, c, d], nv);
    }
    // its foot turned in to the cladding, and the joints across it
    for (const s of [1, -1]) {
      const [z, y] = onBoiler(B.r, WP.casing.foot);
      t.sideBox("casing", s, 2.3, B.x1, y - 0.02, y + 0.005, z - 0.12, z + 0.013);
    }
  });
  m.scope("casing covers", () => {
    // the low hump of the regulator dome halfway, the washout plug covers and the safety valves before the cab
    for (const [x, r, h] of [[7.1, 0.3, 0.06], [4.05, 0.2, 0.1], [3.85, 0.09, 0.16]] as Array<[number, number, number]>) {
      const y = 4.33;
      m.loft("casing", ngon(10, r, 0, t.X(x), 0), y - 0.12, ngon(10, r * 0.82, 0, t.X(x), 0), y + h, true);
    }
    for (const z of [-0.16, 0.16]) {
      t.cylY("steel", 10.2, z, 4.16, 4.36, 0.06, 6);
      t.cylY("steel", 10.45, z, 4.16, 4.34, 0.045, 6);
    }
    t.cylY("crown", 10.8, 0.3, 4.1, 4.34, 0.035, 8);
  });
  chimney(t, l);
  sidePipes(t, l);
}

/** The squat oval chimney with its crown: a band of brass, its rim in lobes, a star in front. */
function chimney(t: Steam, l: WpLivery): void {
  const m = t.m, { x, top } = WP.chimney;
  m.emit("smoke", [t.X(x), top - 0.05, 0], 0.24);
  m.scope("chimney", () => {
    const n = 20, y0 = 4.36;
    const ring = (rx: number, rz: number): Pt[] => {
      const out: Pt[] = [];
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; out.push([t.X(x) + rx * Math.cos(a), -rz * Math.sin(a)]); }
      return out;
    };
    // the flat lip the casing carries
    m.prism("smokebox", ring(0.46, 0.4), y0 - 0.08, y0 + 0.035);
    // the crown: its wall inside and out, the rim rising in lobes, highest ahead and behind
    const [o0, o1, i1] = [ring(0.37, 0.315), ring(0.4, 0.345), ring(0.37, 0.315)];
    const rim = (k: number): number => {
      const a = (k / n) * Math.PI * 2;
      return top - 0.07 + 0.045 * Math.abs(Math.cos(a)) ** 3 + (k % 2 === 0 ? 0.025 : 0);
    };
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const out: Vec3 = [o0[k]![0] + o0[j]![0] - 2 * t.X(x), 0, o0[k]![1] + o0[j]![1]];
      const V = (r: Pt[], q: number, y: number): Vec3 => [r[q]![0], y, r[q]![1]];
      const [a, b, c, d] = [V(o0, k, y0 + 0.03), V(o0, j, y0 + 0.03), V(o1, j, rim(j)), V(o1, k, rim(k))];
      m.facets("crown", [a, b, c, a, c, d], out);
      const [e, f, g, h] = [V(i1, k, y0 + 0.03), V(i1, j, y0 + 0.03), V(i1, j, rim(j)), V(i1, k, rim(k))];
      m.facets("dark", [e, f, g, e, g, h], [-out[0], 0, -out[2]]);
      m.facets("crown", [d, c, g, d, g, h], [0, 1, 0]);
    }
    // the band round its foot and the star on its front
    m.prism("crown", ring(0.395, 0.34), y0 + 0.03, y0 + 0.07, false);
    m.facets("crown", annulus(ring(0.395, 0.34), ring(0.36, 0.305), y0 + 0.07), [0, 1, 0]);
    const star: Vec3[] = [];
    const sx = t.X(x) + 0.405, sy = y0 + 0.18;
    for (let k = 0; k < 10; k++) {
      const a = Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 === 0 ? 0.085 : 0.035;
      star.push([sx, sy + r * Math.sin(a), r * Math.cos(a)]);
    }
    for (let k = 0; k < 10; k++) m.facets(l.prototype ? "trim" : "dark", [[sx + 0.012, sy, 0], star[k]!, star[(k + 1) % 10]!], [1, 0, 0]);
  });
}

/** The triangles of a flat ring between two outlines (model x, z) at height y. */
function annulus(outer: Pt[], inner: Pt[], y: number): Vec3[] {
  const pts: Vec3[] = [];
  for (let k = 0; k < outer.length; k++) {
    const j = (k + 1) % outer.length;
    const [a, b, c, d]: [Vec3, Vec3, Vec3, Vec3] = [[outer[k]![0], y, outer[k]![1]], [outer[j]![0], y, outer[j]![1]], [inner[j]![0], y, inner[j]![1]], [inner[k]![0], y, inner[k]![1]]];
    pts.push(a, b, c, a, c, d);
  }
  return pts;
}

/** The pipe along the boiler's middle, the reach rod under it on the right, the hoods over the steam pipes, sand and lubricator pipes. */
function sidePipes(t: Steam, l: WpLivery): void {
  const m = t.m;
  m.scope("side pipe", () => {
    for (const s of [1, -1]) {
      pipe(t, l.prototype ? "casing" : "chromeShade", onSide(s, [[2.75, 3.4, 1.08], [2.75, 3.4, 1.24], [2.9, 3.39, 1.26], [C.nose + 0.1, 3.27, 1.25]]), 0.042, 6);
      const flange: [Vec3, Vec3] = [[t.X(2.75), 3.4, s * 1.09], [t.X(2.75), 3.4, s * 1.16]];
      m.rod(l.prototype ? "casing" : "chrome", flange[0], flange[1], 0.095, 10);
      for (const x of [4.71, 7.5, 10.1]) m.rod("chrome", [t.X(x - 0.03), 3.39 - (x - 2.9) * 0.0147, s * 1.253], [t.X(x + 0.03), 3.39 - (x - 2.9) * 0.0147, s * 1.253], 0.052, 6);
    }
  });
  m.scope("reach rod", () => {
    // the bright rod that sets the valve gear, from the cab over the board to its bell crank
    m.slab("chrome", [[t.X(11.3), 2.6, 1.22], [t.X(6.05), 2.47, 1.22], [t.X(6.05), 2.535, 1.22], [t.X(11.3), 2.665, 1.22]], [0, 0, -0.03]);
    for (const x of [6.12, 8.1, 9.4]) {
      const y = 2.47 + ((x - 6.05) / 5.25) * 0.13;
      t.box("chromeShade", x - 0.13, x + 0.13, y - 0.05, y - 0.01, 1.02, 1.24);
      t.box("chromeShade", x - 0.03, x + 0.03, WP.board.y, y - 0.05, 1.08, 1.2);
    }
  });
  m.scope("steam pipe hoods", () => {
    // the tapered plates that cover the steam pipes where they leave the smokebox for the cylinders
    for (const s of [1, -1]) {
      const y0 = WP.board.y, y1 = 2.84;
      const P = (x: number, y: number, z: number): Vec3 => [t.X(x), y, s * z];
      const [a, b, c, d] = [P(2.24, y0, 1.33), P(2.82, y0, 1.33), P(2.72, y1, 1.17), P(2.36, y1, 1.17)];
      const [e, f, g, h] = [P(2.24, y0, 0.8), P(2.82, y0, 0.8), P(2.72, y1, 1.0), P(2.36, y1, 1.0)];
      const face = l.prototype ? "chromeShade" : "casing";
      m.facets(face, [a, b, c, a, c, d], [0, 0.3, s]);
      m.facets(face, [a, d, h, a, h, e], [1, 0.2, 0]);
      m.facets(face, [b, c, g, b, g, f], [-1, 0.2, 0]);
      m.facets(face, [d, c, g, d, g, h], [0, 1, 0]);
    }
  });
  m.scope("lubricator pipes", () => {
    // the valve chest under the side pipe and the thin pipes looped from it
    for (const s of [1, -1]) {
      m.rod("steel", [t.X(3.55), 2.86, s * 1.12], [t.X(3.4), 2.68, s * 1.2], 0.05, 6);
      pipe(t, "smokebox", onSide(s, [[3.4, 2.7, 1.2], [3.25, 2.5, 1.22], [3.15, WP.board.y, 1.2]]), 0.014, 4);
      pipe(t, "smokebox", onSide(s, [[3.55, 2.86, 1.14], [3.75, 3.05, 1.19], [4.4, 3.08, 1.185], [B.x1, 3.02, 1.165]]), 0.012, 4);
    }
  });
}

/** The level board, its valance, the pipe under it, the brackets that carry it. */
function board(t: Steam, l: WpLivery): void {
  const m = t.m, D = WP.board;
  m.scope("running board", () => {
    for (const s of [1, -1]) {
      t.sideBox("smokebox", s, 1.9, 2.4, D.y - 0.04, D.y, 0.78, D.z - 0.03);
      t.sideBox("smokebox", s, 2.4, D.x1, D.y - 0.04, D.y, 0.78, D.z - 0.025);
      t.sideBox("edge", s, 2.4, D.x1, D.foot, D.y + 0.012, D.z - 0.025, D.z);
      for (const x of [5.2, 6.9, 8.85, 10.3]) {
        m.slab("smokebox", [[t.X(x), D.y - 0.04, s * 0.7], [t.X(x), D.y - 0.04, s * 1.44], [t.X(x), D.y - 0.12, s * 1.44], [t.X(x), 1.92, s * 0.7]], [0.03, 0, 0]);
      }
    }
  });
  m.scope("board pipes", () => {
    for (const s of [1, -1]) {
      // the brake pipe hung close under the valance
      const y = D.foot - 0.055, z = D.z - 0.035;
      const path: Vec3[] = l.prototype
        ? [[2.75, 2.02, 1.2], [3.0, y, 1.35], [3.3, y, z], [11.35, y, z], [11.55, 1.98, z]]
        : [[1.5, 1.42, 1.38], [1.95, 1.72, 1.42], [2.3, 1.95, 1.46], [2.55, y, z], [11.3, y, z], [11.75, 1.6, z]];
      pipe(t, "pipe", onSide(s, path), 0.028, 4);
      for (const x of [4.3, 6.5, 8.6, 10.6]) t.sideBox("pipe", s, x - 0.02, x + 0.02, y - 0.035, D.foot + 0.01, z - 0.02, z + 0.031);
    }
  });
  m.scope("air reservoirs", () => {
    // the long drum under the board on the left, the box of the lubricator on the right
    m.rod("smokebox", [t.X(4.1), 1.98, -1.02], [t.X(5.3), 1.98, -1.02], 0.17, 12);
    t.box("smokebox", 4.15, 4.75, 1.86, 2.24, 0.84, 1.3);
  });
}

/** One louvred shutter on side s over x0..x1, y0..y1, standing on |z| = z. */
export function shutter(t: Steam, l: WpLivery, s: number, x0: number, x1: number, y0: number, y1: number, z: number): void {
  const frame = l.prototype ? "paint" : "red";
  t.sideBox(frame, s, x0, x1, y0, y1, z, z + 0.022);
  const n = 8;
  for (let i = 0; i < n; i++) {
    // each slat leans out at its foot: its face and its underside
    const y = y0 + 0.04 + ((y1 - y0 - 0.08) * i) / n;
    const P = (x: number, yy: number, zz: number): Vec3 => [t.X(x), yy, s * zz];
    const [a, b] = [x0 + 0.04, x1 - 0.04];
    t.m.facets("louvre", fan([P(a, y, z + 0.044), P(b, y, z + 0.044), P(b, y + 0.07, z + 0.024), P(a, y + 0.07, z + 0.024)]), [0, 0.2, s]);
    t.m.facets("louvre", fan([P(a, y, z + 0.044), P(b, y, z + 0.044), P(b, y, z + 0.02), P(a, y, z + 0.02)]), [0, -1, 0]);
  }
}

function cab(t: Steam, l: WpLivery): void {
  const m = t.m;
  const H = C.half, W0 = C.x0, W1 = C.door;
  const hole = { x0: 12.02, x1: 12.88, y0: 2.62, y1: 3.4 };
  m.scope("cab sides", () => {
    for (const s of [1, -1]) {
      plate(t, "paint", s, [[W0, D_FOOT, SHEET], [W0 + 0.05, 2.0, SHEET], [W0 + 0.1, C.foot, SHEET], [hole.x0, C.foot, SHEET]], H - 0.035, H, "smokebox");
      plate(t, "paint", s, [[hole.x0, C.foot, hole.y0], [hole.x1, C.foot, hole.y0]], H - 0.035, H, "smokebox");
      plate(t, "paint", s, [[hole.x0, hole.y1, SHEET], [hole.x1, hole.y1, SHEET]], H - 0.035, H, "smokebox");
      plate(t, "paint", s, [[hole.x1, C.foot, SHEET], [W1, C.foot, SHEET]], H - 0.035, H, "smokebox");
      shutter(t, l, s, hole.x0 - 0.05, hole.x0 + 0.36, hole.y0 - 0.02, hole.y1 + 0.02, H + 0.002);
      // the arm rest, the rain strip, the rivets along foot and post
      t.sideBox("paint", s, hole.x0 + 0.36, hole.x1 + 0.03, hole.y0 - 0.03, hole.y0, H - 0.05, H + 0.045);
      sideRivets(t, "paint", s, [W0 + 0.16, C.foot + 0.05], [W1 - 0.05, C.foot + 0.05], H, 0.26, 0.014);
      sideRivets(t, "paint", s, [W1 - 0.05, C.foot + 0.18], [W1 - 0.05, 2.5], H, 0.26, 0.014);
      if (!l.prototype) {
        // the yellow border of the green sheet
        const [x0, x1, y0, y1, w] = [W0 + 0.14, W1 - 0.08, C.foot + 0.09, 2.495, 0.025];
        const strip = (a: number, b: number, c: number, d: number): void => m.facets("lining", fan([[t.X(a), c, s * (H + 0.004)], [t.X(b), c, s * (H + 0.004)], [t.X(b), d, s * (H + 0.004)], [t.X(a), d, s * (H + 0.004)]]), [0, 0, s]);
        strip(x0, x1, y0, y0 + w);
        strip(x0, x1, y1 - w, y1);
        strip(x0, x0 + w, y0 + w, y1 - w);
        strip(x1 - w, x1, y0 + w, y1 - w);
      }
      // the grab rails at the doorway
      for (const x of [W1 + 0.05, C.x1 - 0.06]) {
        m.rod("chrome", [t.X(x), 1.66, s * (H + 0.02)], [t.X(x), 3.42, s * (H + 0.02)], 0.018, 6);
        for (const y of [1.72, 3.38]) m.rod("chrome", [t.X(x), y, s * (H + 0.02)], [t.X(x - 0.07), y, s * (H - 0.02)], 0.014, 4);
      }
    }
  });
  m.scope("cab front", () => {
    // straight across behind the boiler, then askew to the side sheets: the two glazed wings
    const xm = C.nose, zm = C.noseZ;
    const top: Pt[] = [[zm, roofY(zm) - 0.03], [0.75, roofY(0.75) - 0.03], [0.38, roofY(0.38) - 0.03], [0, roofY(0) - 0.03], [-0.38, roofY(0.38) - 0.03], [-0.75, roofY(0.75) - 0.03], [-zm, roofY(zm) - 0.03]];
    const wall: Pt[] = [[-zm, D_FOOT], [zm, D_FOOT], ...top];
    m.sweep("smokebox", "x", wall, t.X(xm + 0.03), wall, t.X(xm));
    const dx = C.x0 - xm, dz = H - zm, len = Math.hypot(dx, dz);
    for (const s of [1, -1]) {
      // u runs outward along the wing, `off` ahead of it
      const P = (u: number, y: number, off: number): Vec3 => [t.X(xm + dx * u) + (off * dz) / len, y, s * (zm + dz * u + (off * dx) / len)];
      const back = (d: number): Vec3 => [(-d * dz) / len, 0, (-s * d * dx) / len];
      m.slab("smokebox", [P(0, 2.13, 0), P(1, 2.13, 0), P(1, C.eaves - 0.01, 0), P(0, roofY(zm) - 0.03, 0)], back(0.03));
      m.slab("chrome", [P(0.1, 2.72, 0.024), P(0.94, 2.72, 0.024), P(0.94, 3.42, 0.024), P(0.1, 3.42, 0.024)], back(0.026));
      m.slab("glass", [P(0.18, 2.78, 0.034), P(0.86, 2.78, 0.034), P(0.86, 3.36, 0.034), P(0.18, 3.36, 0.034)], back(0.012));
    }
  });
  m.scope("cab roof", () => {
    roof(t, "casing", [{ side: C.x0 - 0.06, mid: C.nose - 0.08, rise: C.crown - C.eaves }, { side: C.x1, mid: C.x1, rise: C.crown - C.eaves }], "smokebox");
    t.box("casing", 11.95, 13.0, C.crown - 0.06, C.crown + 0.05, -0.36, 0.36);
    t.box("smokebox", 11.88, 13.07, C.crown + 0.05, C.crown + 0.075, -0.44, 0.44);
  });
  m.scope("cab floor", () => {
    t.box("smokebox", C.x0 + 0.05, C.x1, 1.62, 1.7, -H + 0.04, H - 0.04);
    t.box("smokebox", C.x0 + 0.05, C.x0 + 0.09, 1.7, D_FOOT, -H + 0.04, H - 0.04);
    // the plate across the doorway that rides on the tender, the drag beam below
    t.box("frame", 13.25, 13.44, 0.92, 1.4, -1.3, 1.3);
    t.box("frame", 13.44, WP.end, 0.98, 1.12, -0.2, 0.2);
  });
  m.scope("backhead", () => {
    // the firebox's end with its door, gauges, water glasses and the regulator handle, the crew's seats
    lathe(m, "firebox", "x", 2.75, 0, -1, [[t.X(C.nose + 0.04), 1.02], [t.X(11.68), 1.02], [t.X(11.75), 0.94], [t.X(11.75), 0]], 16);
    t.box("smokebox", 11.75, 11.79, 2.05, 2.45, -0.28, 0.28);
    for (const [z, y, r] of [[-0.28, 3.3, 0.1], [0, 3.36, 0.12], [0.3, 3.28, 0.1], [0.62, 3.1, 0.07]] as Array<[number, number, number]>) {
      lathe(m, "crown", "x", y, z, -1, [[t.X(11.75), r], [t.X(11.81), r], [t.X(11.81), 0]], 8);
      m.facets("cream", fan(ngon(8, r * 0.8, Math.PI / 8, z, y).map(([zz, yy]): Vec3 => [t.X(11.814), yy, zz])), [-1, 0, 0]);
    }
    m.rod("red", [t.X(11.84), 2.78, -0.42], [t.X(11.84), 2.9, 0.2], 0.022, 5);
    pipe(t, "crown", [[11.8, 2.3, 0.8], [11.95, 2.6, 0.85], [11.9, 3.0, 0.8], [11.75, 3.15, 0.7]], 0.02, 4);
    for (const s of [1, -1]) {
      t.sideBox("smokebox", s, 12.3, 12.75, 2.14, 2.22, 1.02, 1.48);
      t.sideBox("smokebox", s, 12.45, 12.6, 1.7, 2.14, 1.18, 1.32);
    }
  });
  m.scope("number plates", () => {
    for (const s of [1, -1]) {
      const [x, y] = [12.45, 1.95], f = H;
      if (l.prototype) {
        t.sideBox("lining", s, x - 0.27, x + 0.27, y - 0.06, y + 0.38, f - 0.004, f + 0.012);
        t.sideBox("dark", s, x - 0.25, x + 0.25, y - 0.04, y + 0.36, f + 0.004, f + 0.018);
        sideText(t, "numberYellow", s, l.number, x, y + 0.12, 0.17, f + 0.022, 0.026);
        sideText(t, "numberYellow", s, "WP", x, y - 0.005, 0.085, f + 0.022, 0.015);
      } else {
        // a polished brass plate, dark figures
        t.sideBox("lining", s, x - 0.27, x + 0.27, y - 0.02, y + 0.36, f - 0.004, f + 0.018);
        sideText(t, "dark", s, l.number, x, y + 0.14, 0.15, f + 0.022, 0.024);
        sideText(t, "dark", s, "WP", x, y + 0.03, 0.075, f + 0.022, 0.014);
      }
    }
  });
}

/** Below the boiler: the firebox and its ash pan, stretchers between the frames, injectors and pipes under the cab, the cab steps. */
function below(t: Steam): void {
  const m = t.m;
  m.scope("firebox", () => {
    // shoulders out over the frames behind the third driver, narrow between the wheels ahead of it
    m.sweep("firebox", "x", [[-0.6, 1.1], [0.6, 1.1], [1.0, 1.55], [1.05, 2.26], [-1.05, 2.26], [-1.0, 1.55]] as Pt[], t.X(11.5), [[-0.6, 1.1], [0.6, 1.1], [1.0, 1.55], [1.05, 2.26], [-1.05, 2.26], [-1.0, 1.55]] as Pt[], t.X(10.82));
    t.box("firebox", 8.97, 10.82, 1.3, 2.2, -0.62, 0.62);
    for (const s of [1, -1]) for (const x of [10.95, 11.15, 11.35]) for (const y of [1.75, 1.98]) rivet(t, "firebox", x, y, s * (1.0 + ((y - 1.55) / 0.71) * 0.05), [0, 0, s], 0.02);
  });
  m.scope("stretchers", () => {
    t.box("frame", 3.6, 8.95, 0.72, 1.45, -0.48, 0.48);
    t.box("frame", 0.78, 3.6, 0.7, 1.25, -0.48, 0.48);
    t.box("frame", 8.95, 13.25, 0.72, 1.12, -0.48, 0.48);
    // the boiler's cross stays standing on the frames
    t.box("frame", 3.7, 8.96, 1.43, 1.98, -0.34, 0.34);
    for (const x of [4.35, 6.9, 8.85]) t.box("smokebox", x, x + 0.05, 1.45, 2.05, -0.62, 0.62);
  });
  m.scope("cab pipes", () => {
    for (const s of [1, -1]) {
      pipe(t, "duct", onSide(s, [[10.75, 2.1, 1.2], [11.0, 1.92, 1.22], [11.15, 1.55, 1.22], [11.55, 1.45, 1.22], [13.1, 1.42, 1.22]]), 0.045, 6);
      m.rod("duct", [t.X(12.5), 1.33, s * 1.3], [t.X(12.95), 1.33, s * 1.3], 0.09, 8);
      // the cab steps between the engine and its tender
      t.sideBox("frame", s, 13.0, 13.04, 0.51, 1.64, 1.2, 1.46);
      for (const y of [0.52, 0.88, 1.24]) t.sideBox("chromeShade", s, 12.98, 13.3, y - 0.02, y + 0.005, 1.16, 1.5);
    }
  });
}

export function body(t: Steam, l: WpLivery): void {
  boiler(t, l);
  board(t, l);
  cab(t, l);
  below(t);
}

