// What CD Cargo's two high-sided open wagons, the Eas (easWagon.ts) and the Eanos
// (cdCargoEanos.ts), have in common: the Y25 bogie, the rolled stanchions and the box-section
// top rim, the painted signs, the buffers, couplings and brake gear. Everything is a closed
// solid, so no angle looks into the inside of a face.
//
// A side is laid out in u, along the side as seen from outside it, left to right (x = s * u on
// side s), so the two sides are alike turned end for end. Metres, +X forward, +Y up.
// See docs/models/wagons.md.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { chamferedRect } from "./meshCore.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { WAGON_WHEEL_R, type Wagon } from "./wagonParts.ts";

/** The materials both wagons share below the body; each adds its paint. */
export const OPEN_WAGON_PALETTE: Record<string, MaterialSpec> = {
  y25: { color: "#37312e", roughness: 0.85 },
  y25Edge: { color: "#453d39", roughness: 0.8 },
  y25Dark: { color: "#211d1b", roughness: 0.9 },
  spring: { color: "#3d3531", roughness: 0.75 },
  shoe: { color: "#38302b", roughness: 0.9 },
  underframe: { color: "#2a2523", roughness: 0.85 },
  underDark: { color: "#1c1918", roughness: 0.9 },
  hose: { color: "#1b1b1c", roughness: 0.9 },
  bufferHead: { color: "#383532", metallic: 0.2, roughness: 0.6 },
  steel: { color: "#56504b", metallic: 0.3, roughness: 0.5 },
  wheel: { color: "#2f2a27", roughness: 0.85 },
  paper: { color: "#dfe3e4", roughness: 0.7 },
};

// ---------------------------------------------------------------------------
// The Y25 bogie

/** The Y25's wheelbase, painted "1,80m" on its side frame. */
export const Y25_WB = 1.8;

/**
 * A Y25 bogie at model x `xc`, measured on photo-eanos-plzen3.jpg (347 px/m over the 1.80 m
 * wheelbase) and photo-eanos-plzen4.jpg: the welded I-beam side frame 3.0 m long, its top
 * 0.79 m over the rail at the ends and 0.88 m in the middle, its lower flange at 0.68 m over the
 * axle boxes, bowed down to 0.46 m between them, the slotted window with two ribs; the round
 * axle box covers, a dark coil spring either side, the inner one half hidden in its cap, the Lenoir link, the
 * keel plate, and the brake blocks on both sides of each wheel, the inner ones with their carriers.
 */
export function y25Bogie(c: Wagon, xc: number): void {
  const m = c.m;
  const r = WAGON_WHEEL_R;
  const ay = r * Math.cos(Math.PI / 24);
  const half = Y25_WB / 2;
  const at = (ring: Ring, dy = 0): Ring => ring.map(([x, y]): [number, number] => [xc + x, y + dy]);
  const top: Ring = [[-1.5, 0.79], [-0.95, 0.835], [-0.6, 0.875], [0.6, 0.875], [0.95, 0.835], [1.5, 0.79]];
  const belly: Ring = [[-1.5, 0.69], [-0.68, 0.68], [-0.34, 0.53], [-0.15, 0.475], [0.15, 0.475], [0.34, 0.53], [0.68, 0.68], [1.5, 0.69]];
  m.bogie(() => {
    for (const dx of [-half, half]) m.scope("wheelset", () => y25Wheelset(m, xc + dx, r));
    for (const s of [-1, 1]) {
      const sb = (mat: string, x0: number, x1: number, y0: number, y1: number, a: number, b: number) => block(m, mat, xc + x0, xc + x1, y0, y1, ...side(s, a, b));
      m.scope("side frame", () => {
        const web = side(s, 1.0, 1.03);
        // the web over the axle boxes, over the window and below it
        for (const e of [-1, 1]) {
          const end: Ring = [[xc + e * 1.49, 0.68], [xc + e * 0.58, 0.67], [xc + e * 0.58, 0.86], [xc + e * 0.95, 0.826], [xc + e * 1.49, 0.775]];
          m.sweep("y25", "z", end, web[0], end, web[1]);
          const arm: Ring = [[xc + e * 0.585, 0.78], [xc + e * 0.3, 0.63], [xc + e * 0.3, 0.515], [xc + e * 0.585, 0.63]];
          m.sweep("y25", "z", arm, web[0] + 0.002, arm, web[1] - 0.002);
        }
        sb("y25", -0.59, 0.59, 0.775, 0.865, 1.002, 1.028);
        sb("y25", -0.305, 0.305, 0.49, 0.615, 1.003, 1.027);
        // the dark of the bogie's inside behind the window
        sb("y25Dark", -0.5, 0.5, 0.56, 0.8, 0.9, 0.93);
        // the flanges standing proud of the web
        plate(m, "y25Edge", at(top), at(top, -0.026), ...side(s, 0.93, 1.1));
        plate(m, "y25Edge", at(belly), at(belly, -0.024), ...side(s, 0.93, 1.105));
        for (const d of [-0.17, 0.17]) sb("y25", d - 0.013, d + 0.013, 0.58, 0.79, 0.95, 1.075);
        for (const g of [-1, 1]) {
          sb("y25Edge", g * 0.6 - 0.012, g * 0.6 + 0.012, 0.66, 0.855, 1.01, 1.085);
          sb("y25", Math.min(g * 1.45, g * 1.51), Math.max(g * 1.45, g * 1.51), 0.655, 0.8, 0.95, 1.09);
        }
      });
      for (const dx of [-half, half]) {
        const g = Math.sign(dx);
        const x = xc + dx;
        m.scope("axle box", () => {
          const body: Ring = [[x - 0.19, 0.33], [x + 0.19, 0.33], [x + 0.17, 0.57], [x + 0.08, 0.635], [x - 0.08, 0.635], [x - 0.17, 0.57]];
          const z = side(s, 0.84, 1.075), cover = side(s, 1.07, 1.125), cap = side(s, 1.12, 1.145), k = side(s, 0.985, 1.035);
          m.sweep("y25", "z", body, z[0], body, z[1]);
          const ring = ngon(10, 0.15, 0, x, ay), small = ngon(6, 0.045, 0, x, ay);
          m.sweep("y25Edge", "z", ring, cover[0], ring, cover[1]);
          m.sweep("y25", "z", small, cap[0], small, cap[1]);
          // the wings the springs stand on, and the keel plate under them
          sb("y25", dx - 0.41, dx + 0.41, 0.32, 0.35, 0.91, 1.11);
          const keel: Ring = [[x - 0.26, 0.245], [x + 0.26, 0.245], [x + 0.33, 0.325], [x - 0.33, 0.325]];
          m.sweep("y25", "z", keel, k[0], keel, k[1]);
          // the guide from the box up to the frame
          sb("y25Edge", dx - 0.032, dx + 0.032, 0.58, 0.78, 1.072, 1.102);
          sb("y25Edge", dx - 0.08, dx + 0.08, 0.765, 0.8, 1.026, 1.098);
        });
        m.scope("springs", () => {
          for (const e of [-1, 1]) {
            const xs = x + e * 0.295, outer = e === g;
            // the outer spring stands free up to the frame; the inner one is half hidden in the cap of the damper
            coilSpring(m, xs, s * 1.01, 0.345, outer ? 0.675 : 0.55, outer ? 3 : 2);
            if (outer) continue;
            const cap: Ring = [[xs - 0.11, 0.53], [xs + 0.11, 0.53], [xs + 0.11, 0.668], [xs - 0.11, 0.668]];
            const zc = side(s, 0.94, 1.118);
            m.sweep("y25", "z", cap, zc[0], cap, zc[1]);
          }
          // the Lenoir link leaning on the inner cap
          const lx = x - g * 0.27;
          const link: Ring = [[lx + g * 0.055, 0.42], [lx + g * 0.005, 0.4], [lx - g * 0.04, 0.6], [lx + g * 0.015, 0.62]];
          const zl = side(s, 1.11, 1.135);
          m.sweep("y25Edge", "z", link, zl[0], link, zl[1]);
        });
        m.scope("brake blocks", () => {
          for (const e of [-1, 1]) {
            const shoe: Ring = [[x + e * 0.485, 0.3], [x + e * 0.55, 0.3], [x + e * 0.57, 0.6], [x + e * 0.5, 0.6]];
            const carrier: Ring = [[x + e * 0.49, 0.24], [x + e * 0.56, 0.26], [x + e * 0.66, 0.5], [x + e * 0.62, 0.66], [x + e * 0.52, 0.66]];
            const zs = side(s, 0.68, 0.79), zk = side(s, 0.8, 0.86);
            m.sweep("shoe", "z", shoe, zs[0], shoe, zs[1]);
            if (e !== g) m.sweep("underframe", "z", carrier, zk[0], carrier, zk[1]);
          }
        });
      }
      // the side bearer under the body bolster
      m.scope("side bearer", () => sb("y25", -0.14, 0.14, 0.72, 0.93, 0.7, 0.9));
    }
    m.scope("bolster", () => {
      block(m, "y25", xc - 0.25, xc + 0.25, 0.53, 0.74, -1.005, 1.005);
      m.prism("y25", ngon(8, 0.17, 0, xc, 0), 0.72, 0.95);
      for (const g of [-1, 1]) block(m, "y25", xc + g * 1.45 - 0.035, xc + g * 1.45 + 0.035, 0.68, 0.76, -0.955, 0.955);
      for (const dx of [-half, half])
        for (const e of [-1, 1]) {
          const xb = xc + dx + e * 0.6;
          block(m, "underframe", xb - 0.03, xb + 0.03, 0.41, 0.48, -0.83, 0.83);
        }
      block(m, "underframe", xc - 0.34, xc + 0.34, 0.425, 0.465, 0.1, 0.16);
    });
  });
}

/** A wheelset: the axle between two wheels, their worn treads and the dark of their discs either side (the axle's ends are in the boxes). */
export function y25Wheelset(m: MeshBuilder, x: number, r: number): void {
  const ay = r * Math.cos(Math.PI / 24);
  m.sweep("wheel", "z", ngon(8, 0.09, 0, x, ay), -0.67, ngon(8, 0.09, 0, x, ay), 0.67, false);
  for (const s of [-1, 1]) {
    const tread = ngon(24, r, Math.PI / 24, x, ay);
    const [w0, w1] = side(s, 0.665, 0.8);
    m.sweep("steel", "z", tread, w0, tread, w1);
    const disc = ngon(16, r * 0.9, 0, x, ay);
    for (const [z, g] of [[0.804, 1], [0.661, -1]] as const) {
      const pts: Vec3[] = [];
      for (let i = 1; i < 15; i++) for (const k of [0, i, i + 1]) pts.push([disc[k]![0], disc[k]![1], s * z]);
      m.facets("wheel", pts, [0, 0, s * g]);
    }
  }
}

/** A coil spring as one turned solid: its wire's turns as ridges, its ends in the wing below and the cap above. */
function coilSpring(m: MeshBuilder, x: number, z: number, y0: number, y1: number, turns: number): void {
  const n = 6;
  const pitch = (y1 - y0) / turns;
  for (let k = 0; k < turns; k++) {
    const y = y0 + k * pitch;
    m.loft("spring", ngon(n, 0.07, 0, x, z), y, ngon(n, 0.104, 0, x, z), y + pitch * 0.45, false);
    m.loft("spring", ngon(n, 0.104, 0, x, z), y + pitch * 0.45, ngon(n, 0.07, 0, x, z), y + pitch, false);
  }
}

// ---------------------------------------------------------------------------
// The side's steelwork

/** A block on side s over u0..u1, z from a to b out from the centre line. */
export function sideBlock(m: MeshBuilder, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, a: number, b: number): void {
  block(m, mat, Math.min(s * u0, s * u1), Math.max(s * u0, s * u1), y0, y1, ...side(s, a, b));
}

/** A plan section (x, z), wound as MeshCore.prism wants it. */
function planRing(q: Ring): Ring {
  let area = 0;
  for (let i = 0; i < q.length; i++) area += q[i]![0] * q[(i + 1) % q.length]![1] - q[(i + 1) % q.length]![0] * q[i]![1];
  return area > 0 ? [...q].reverse() : q;
}

/** A pressed hat-section stanchion on side s at u: `foot` wide on the sheet at |z| = a, its flat face `face` wide at |z| = b. */
export function hatPost(m: MeshBuilder, mat: string, s: number, u: number, y0: number, y1: number, a: number, b: number, foot: number, face: number): void {
  const x = s * u;
  const q: Ring = [[x - foot / 2, s * a], [x + foot / 2, s * a], [x + face / 2, s * b], [x - face / 2, s * b]];
  const ring = planRing(q);
  m.prism(mat, ring, y0, y1);
  m.cap(mat, ring, y0, false);
}

/** The heavy box-section rim's section in (out, y): from `a` inside the sheet out to `b`, its outer edges rounded off. */
export function rimSection(a: number, b: number, y0: number, y1: number): Ring {
  return [[a, y0], [b - 0.02, y0], [b, y0 + 0.025], [b, y1 - 0.04], [b - 0.035, y1], [a, y1]];
}

/** A polygon in (u, y) on side s, `t` thick outward from |z| = z. */
export function sidePoly(m: MeshBuilder, mat: string, s: number, poly: Ring, z: number, t: number): void {
  const q = poly.map(([u, y]): [number, number] => [s * u, y]);
  const [a, b] = side(s, z, z + t);
  m.sweep(mat, "z", q, a, q, b);
}

/** A bent rod through `pts`. */
export function bentRod(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 6): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n);
}

/** A ground handbrake's wheel facing out on side s, its centre at model x, y and |z|: rim, three spokes, hub and shaft. */
export function handwheel(m: MeshBuilder, mat: string, s: number, x: number, y: number, z: number, r: number): void {
  const zw = s * z;
  m.tube(mat, "z", x, y, r, r - 0.035, zw - 0.016, zw + 0.016, 10);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    m.rod(mat, [x, y, zw], [x + Math.cos(a) * (r - 0.015), y + Math.sin(a) * (r - 0.015), zw - s * 0.002], 0.016, 4, false);
  }
  m.rod("underframe", [x, y, zw + s * 0.025], [x, y, s * (z - 0.45)], 0.03, 5);
  block(m, "underframe", x - 0.07, x + 0.07, y - 0.06, 1.0, ...side(s, z - 0.2, z - 0.12));
}

// ---------------------------------------------------------------------------
// Painted signs: flat facets a few millimetres off the sheet

/** The paint's depth over the surface, m. */
const PAINT = 0.004;

/** Text on side s at |z| = z: its first character's left edge at u, its foot at y, h tall, characters w wide. */
export function sideText(m: MeshBuilder, mat: string, s: number, z: number, u: number, y: number, text: string, h: number, w = h * 0.52, stroke = h * 0.13): void {
  m.facets(mat, strokeText(text, s * u, y, h, w, w * 0.24, s < 0, stroke).map(([x, v]): Vec3 => [x, v, s * (z + PAINT)]), [0, 0, s]);
}

/** The digits of the small signs in few strokes: polylines in a unit cell. */
const SMALL: ReadonlyArray<Ring> = [
  [[0.1, 0], [0.1, 1], [0.9, 1], [0.9, 0], [0.1, 0]],
  [[0.5, 0], [0.5, 1]],
  [[0.1, 1], [0.9, 1], [0.9, 0.55], [0.1, 0], [0.9, 0]],
  [[0.1, 1], [0.9, 1], [0.9, 0], [0.1, 0]],
  [[0.7, 0], [0.7, 1], [0.1, 0.35], [0.95, 0.35]],
  [[0.9, 1], [0.1, 1], [0.1, 0.55], [0.9, 0.55], [0.9, 0], [0.1, 0]],
  [[0.9, 1], [0.1, 1], [0.1, 0], [0.9, 0], [0.9, 0.5], [0.1, 0.5]],
  [[0.1, 1], [0.9, 1], [0.4, 0]],
  [[0.1, 0.5], [0.1, 1], [0.9, 1], [0.9, 0], [0.1, 0], [0.1, 0.5], [0.9, 0.5]],
  [[0.9, 0.5], [0.1, 0.5], [0.1, 1], [0.9, 1], [0.9, 0], [0.1, 0]],
];

/** A small sign's text, its digits drawn in few strokes. */
export function smallText(m: MeshBuilder, mat: string, s: number, z: number, u: number, y: number, text: string, h: number, w = h * 0.52): void {
  const t = h * 0.13;
  [...text].forEach((ch, i) => {
    if (ch === " ") return;
    const u0 = u + i * w * 1.24;
    if (ch === ".") patch(m, mat, s, z, u0 + w * 0.3, u0 + w * 0.7, y - t / 2, y + t);
    else if (ch >= "0" && ch <= "9") {
      const g = SMALL[Number(ch)]!;
      for (let k = 1; k < g.length; k++) line(m, mat, s, z, u0 + g[k - 1]![0] * w, y + g[k - 1]![1] * h, u0 + g[k]![0] * w, y + g[k]![1] * h, t);
    } else sideText(m, mat, s, z, u0, y, ch, h, w, t);
  });
}

/** A lashing eye on the sheet at (u, y): a flat bow standing out from it. */
export function lashingEye(m: MeshBuilder, mat: string, s: number, u: number, y: number, z: number): void {
  sidePoly(m, mat, s, [[u - 0.045, y + 0.045], [u - 0.03, y - 0.025], [u + 0.03, y - 0.025], [u + 0.045, y + 0.045]], z - 0.004, 0.036);
}

/** A painted rectangle on side s. */
export function patch(m: MeshBuilder, mat: string, s: number, z: number, u0: number, u1: number, y0: number, y1: number): void {
  const zz = s * (z + PAINT);
  m.facets(mat, [[s * u0, y0, zz], [s * u1, y0, zz], [s * u1, y1, zz], [s * u0, y0, zz], [s * u1, y1, zz], [s * u0, y1, zz]], [0, 0, s]);
}

/** A painted line from (u0, y0) to (u1, y1) on side s, t wide, its ends run half a width over. */
export function line(m: MeshBuilder, mat: string, s: number, z: number, u0: number, y0: number, u1: number, y1: number, t: number): void {
  const len = Math.hypot(u1 - u0, y1 - y0);
  const [du, dy] = [((u1 - u0) / len) * (t / 2), ((y1 - y0) / len) * (t / 2)];
  const zz = s * (z + PAINT);
  const P = (u: number, y: number): Vec3 => [s * u, y, zz];
  const [a, b, c, d] = [P(u0 - du - dy, y0 - dy + du), P(u0 - du + dy, y0 - dy - du), P(u1 + du + dy, y1 + dy - du), P(u1 + du - dy, y1 + dy + du)];
  m.facets(mat, [a, b, c, a, c, d], [0, 0, s]);
}

/** A closed painted outline through (u, y) points. */
export function outline(m: MeshBuilder, mat: string, s: number, z: number, pts: Ring, t: number): void {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
    line(m, mat, s, z, a[0], a[1], b[0], b[1], t);
  }
}

/** A painted table: its outline, lines at the given u and y, t wide. */
export function table(m: MeshBuilder, mat: string, s: number, z: number, u0: number, u1: number, y0: number, y1: number, us: readonly number[], ys: readonly number[], t: number): void {
  outline(m, mat, s, z, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], t);
  for (const u of us) line(m, mat, s, z, u, y0, u, y1, t);
  for (const y of ys) line(m, mat, s, z, u0, y, u1, y, t);
}

/** The capacity sign: a box drawn in perspective with its figure on the front face. */
export function boxSign(m: MeshBuilder, mat: string, s: number, z: number, u: number, y: number, w: number, h: number, text: string): void {
  const k = h * 0.42, f = w * 0.72, t = h * 0.07;
  outline(m, mat, s, z, [[u, y], [u + f, y], [u + f, y + h - k], [u, y + h - k]], t);
  line(m, mat, s, z, u, y + h - k, u + w - f, y + h, t);
  line(m, mat, s, z, u + f, y + h - k, u + w, y + h, t);
  line(m, mat, s, z, u + f, y, u + w, y + k, t);
  line(m, mat, s, z, u + w - f, y + h, u + w, y + h, t);
  line(m, mat, s, z, u + w, y + k, u + w, y + h, t);
  const th = (h - k) * 0.55, tw = (f * 0.82) / (text.length * 1.24);
  smallText(m, mat, s, z, u + f * 0.09, y + (h - k) * 0.22, text, th, tw);
}

/** The floor area sign: a figure between two points. */
export function areaSign(m: MeshBuilder, mat: string, s: number, z: number, u: number, y: number, w: number, h: number, text: string): void {
  const k = h * 0.45;
  outline(m, mat, s, z, [[u, y + h / 2], [u + k, y], [u + w - k, y], [u + w, y + h / 2], [u + w - k, y + h], [u + k, y + h]], h * 0.1);
  smallText(m, mat, s, z, u + k * 0.9, y + h * 0.24, text, h * 0.52, (w - 1.8 * k) / (text.length * 1.24));
}

/** The CD Cargo logo: the two facing brackets, h tall and 1.7 h wide from u, and "Cargo" beside them. */
export function cargoLogo(m: MeshBuilder, mat: string, s: number, z: number, u: number, y: number, h: number): void {
  const p = (a: number, b: number, c0: number, c1: number) => patch(m, mat, s, z, u + a * h, u + b * h, y + c0 * h, y + c1 * h);
  // the left bracket, its top stroke reaching out to the left
  p(0, 0.82, 0.74, 1);
  p(0.14, 0.42, 0.26, 0.74);
  p(0.14, 0.72, 0, 0.26);
  // the right one
  p(0.94, 1.7, 0.74, 1);
  p(1.42, 1.7, 0.26, 0.74);
  p(0.84, 1.7, 0, 0.26);
  sideText(m, mat, s, z, u + 1.88 * h, y + h * 0.17, "Cargo", h * 0.7, h * 0.41, h * 0.118);
}

/** The card holder low on the side: a dark frame, its card behind a wire grid. */
export function cardHolder(m: MeshBuilder, s: number, z: number, u0: number, u1: number, y0: number, y1: number, frame: string, card: string): void {
  sideBlock(m, frame, s, u0, u1, y0, y1, z - 0.01, z + 0.022);
  patch(m, card, s, z + 0.022, u0 + 0.03, u1 - 0.03, y0 + 0.03, y1 - 0.03);
  for (let i = 1; i < 4; i++) {
    const u = u0 + ((u1 - u0) * i) / 4;
    line(m, frame, s, z + 0.025, u, y0 + 0.03, u, y1 - 0.03, 0.008);
  }
  line(m, frame, s, z + 0.0275, u0 + 0.03, (y0 + y1) / 2, u1 - 0.03, (y0 + y1) / 2, 0.008);
}

// ---------------------------------------------------------------------------
// The ends

/** The buffers of end e: rectangular heads (450 by 340 mm, UIC 526-1 category A), the ram and the cylinder on its base plate. */
export function buffers(m: MeshBuilder, e: number, head: number, beam: number, y: number, casing: string): void {
  for (const [i, z] of [-0.875, 0.875].entries())
    m.scope(`buffer ${i + 1}`, () => {
      const H = chamferedRect(0.45, 0.34, 0.07, z, y), back = chamferedRect(0.3, 0.26, 0.05, z, y);
      const ram = ngon(8, 0.1, 0, z, y), tube = ngon(10, 0.145, 0, z, y), collar = ngon(8, 0.165, 0, z, y), base = chamferedRect(0.4, 0.34, 0.05, z, y);
      m.sweep("bufferHead", "x", H, e * head, H, e * (head - 0.035));
      m.sweep("bufferHead", "x", H, e * (head - 0.034), back, e * (head - 0.08));
      m.sweep("steel", "x", ram, e * (head - 0.07), ram, e * (head - 0.25), false);
      m.sweep(casing, "x", tube, e * (head - 0.2), tube, e * (beam - 0.01), false);
      m.sweep(casing, "x", collar, e * (head - 0.19), collar, e * (head - 0.235));
      m.sweep(casing, "x", base, e * (beam + 0.035), base, e * (beam - 0.022));
    });
}

/** The draw hook, the screw coupling hanging from it and the two brake hoses on end e. */
export function drawGear(m: MeshBuilder, e: number, head: number, beam: number, y: number): void {
  const X = (d: number) => e * d;
  m.scope("coupling", () => {
    block(m, "underframe", ...order(X(beam - 0.02), X(beam + 0.04)), y - 0.16, y + 0.12, -0.17, 0.17);
    const hook: Ring = [[X(beam), y - 0.07], [X(head - 0.3), y - 0.07], [X(head - 0.2), y - 0.02], [X(head - 0.25), y + 0.04], [X(beam), y + 0.04]];
    m.sweep("steel", "z", hook, -0.035, hook, 0.035);
    const tip: Ring = [[X(head - 0.27), y - 0.04], [X(head - 0.19), y - 0.02], [X(head - 0.2), y + 0.1], [X(head - 0.25), y + 0.11]];
    m.sweep("steel", "z", tip, -0.032, tip, 0.032);
    // the links hang from the hook's pin, the screw with its weighted handle between them, the bow below
    const xp = head - 0.34;
    m.rod("steel", [X(xp), y - 0.02, -0.1], [X(xp), y - 0.02, 0.1], 0.025, 6);
    for (const z of [-0.07, 0.07]) {
      m.rod("steel", [X(xp), y - 0.02, z], [X(xp + 0.02), y - 0.27, z], 0.018, 4, false);
      m.rod("steel", [X(xp + 0.02), y - 0.43, z], [X(xp + 0.03), y - 0.7, z * 0.8], 0.018, 4);
    }
    m.rod("steel", [X(xp + 0.02), y - 0.25, 0], [X(xp + 0.02), y - 0.45, 0], 0.028, 5, false);
    for (const dy of [-0.27, -0.43]) m.rod("steel", [X(xp + 0.02), y + dy, -0.09], [X(xp + 0.02), y + dy, 0.09], 0.026, 5);
    m.rod("steel", [X(xp + 0.02), y - 0.35, 0], [X(xp + 0.02), y - 0.37, 0.15], 0.013, 4);
    m.rod("steel", [X(xp + 0.03), y - 0.7, -0.07], [X(xp + 0.03), y - 0.7, 0.07], 0.02, 4);
  });
  m.scope("brake hoses", () => {
    for (const z of [-0.36, 0.36]) {
      m.rod("steel", [X(beam - 0.02), y - 0.2, z], [X(beam + 0.09), y - 0.2, z], 0.032, 5);
      bentRod(m, "hose", [[X(beam + 0.08), y - 0.2, z], [X(beam + 0.19), y - 0.33, z * 1.04], [X(beam + 0.2), y - 0.52, z * 1.1], [X(beam + 0.1), y - 0.62, z * 1.02]], 0.027, 4);
      m.rod("steel", [X(beam + 0.1), y - 0.6, z * 1.02], [X(beam + 0.03), y - 0.64, z * 0.98], 0.034, 4);
    }
  });
}

/** Two numbers, low first. */
export const order = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

/** The shunter's step hanging under the buffer at side s of end e: a strap and a tread. */
export function shunterStep(m: MeshBuilder, mat: string, e: number, s: number, x: number, z: number, y0: number, y1: number): void {
  block(m, mat, ...order(e * (x - 0.02), e * (x + 0.02)), y0, y1, ...side(s, z - 0.03, z + 0.03));
  block(m, mat, ...order(e * (x - 0.03), e * (x + 0.24)), y0 - 0.03, y0 + 0.005, ...side(s, z - 0.17, z + 0.17));
}

/** The yellow rope hook under the sill at u: its bracket and the two-horned hook, `k` the size. */
export function ropeHook(m: MeshBuilder, mat: string, s: number, u: number, y: number, z: number, k: number): void {
  const at = (q: Ring): Ring => q.map(([a, b]): [number, number] => [u + a * k, y + b * k]);
  sidePoly(m, mat, s, at([[-0.07, 0.02], [0.07, 0.02], [0.1, 0.2], [-0.1, 0.2]]), z, 0.05);
  sidePoly(m, mat, s, at([[-0.035, -0.1], [0.035, -0.1], [0.035, 0.05], [-0.035, 0.05]]), z + 0.015, 0.045);
  for (const g of [-1, 1]) {
    sidePoly(m, mat, s, at([[0, -0.12], [g * 0.08, -0.105], [g * 0.08, -0.06], [0, -0.08]]), z + 0.02, 0.035);
    sidePoly(m, mat, s, at([[g * 0.075, -0.105], [g * 0.135, -0.01], [g * 0.1, -0.01], [g * 0.065, -0.065]]), z + 0.02, 0.034);
  }
}

// ---------------------------------------------------------------------------
// The loads

/**
 * A bundle of logs laid across the wagon about x, `pitch` wide: the pile's dark body from the
 * floor to the walls' rim (bodyTop) and the five logs on it, from y up, their cut ends pale.
 */
export function logBundle(m: MeshBuilder, x: number, pitch: number, half: number, floor: number, bodyTop: number, y: number, r: number, odd: boolean): void {
  block(m, "loadBarkDark", x - pitch / 2 + 0.012, x + pitch / 2 - 0.012, floor + 0.01, bodyTop, -half, half);
  const d = pitch / 3;
  const log = (cx: number, cy: number, dark: boolean, z: number) => {
    const ring = ngon(6, r, Math.PI / 6, cx, cy);
    m.sweep(dark ? "loadBarkDark" : "loadBark", "z", ring, -z, ring, z, false);
    for (const s of [-1, 1]) {
      const pts: Vec3[] = [];
      for (let i = 1; i < 5; i++) for (const k of [0, i, i + 1]) pts.push([ring[k]![0], ring[k]![1], s * z]);
      m.facets("loadLogEnd", pts, [0, 0, s]);
    }
  };
  // of the middle log of the lower row only the cut ends show
  const mid = ngon(6, r, Math.PI / 6, x, y);
  for (const s of [-1, 1]) {
    const pts: Vec3[] = [];
    for (let i = 1; i < 5; i++) for (const k of [0, i, i + 1]) pts.push([mid[k]![0], mid[k]![1], s * (half - 0.03)]);
    m.facets("loadLogEnd", pts, [0, 0, s]);
  }
  for (const k of [-1, 1]) log(x + k * d, y, odd, half - 0.01 * (k + 1));
  for (const k of [-0.5, 0.5]) log(x + k * d, y + r * 1.72, (k > 0) === odd, half - 0.02 + 0.03 * k);
}
