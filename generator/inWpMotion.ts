// The running gear of the WP class (inWp.ts) on the steam kit's gear (steamGear.ts), which moves it: the tall
// cylinder casings with the piston valve over the cylinder and both covers in front, two guide bars a side,
// fluted rods, Walschaerts gear with its long link hung over the first driver, spoked and box-spoked drivers,
// disc bogie wheels, and the frames, springs and axle boxes of the bogie and the trailing truck.
// Measures and photographs: inWpParts.ts.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { bar, type RodName, type RunningGearSpec, type SteamWheel } from "./steamGear.ts";
import { onSide, pipe, plate } from "./inDhrBParts.ts";
import { WP, boss, fan, lathe, type WpLivery } from "./inWpParts.ts";

const C = WP.cylinder;
/** The expansion link's trunnion. */
const LINK = { x: 5.9, y: 1.74 };

function toward(A: Pt, B: Pt, k: number, up = 0): Pt {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const u: Pt = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
  return [A[0] + u[0] * k - u[1] * up, A[1] + u[1] * k + u[0] * up];
}

/** The milled flute along the rod from A to B, `ma` and `mb` short of its ends, 2w high, on its face at z. */
function flute(m: MeshBuilder, s: number, A: Pt, B: Pt, ma: number, mb: number, wa: number, wb: number, z: number): void {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const P = (k: number, up: number): Vec3 => { const p = toward(A, B, k, up); return [p[0], p[1], s * z]; };
  const [a, b, c, d] = [P(ma, -wa), P(L - mb, -wb), P(L - mb, wb), P(ma, wa)];
  m.facets("flute", [a, b, c, a, c, d], [0, 0, s]);
}

function rodShape(m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<readonly [number, number]>, z0: number, z1: number): void {
  const A: Pt = [at[0]![0], at[0]![1]];
  const poly = (matName: string, pts: Pt[], a: number, b: number): void => m.slab(matName, pts.map(([x, y]): Vec3 => [A[0] + x, A[1] + y, s * b]), [0, 0, -s * (b - a)]);
  if (name === "crosshead") {
    // the tall cheek between the two guide bars, its shoes, the pin and its nut
    poly("rod", [[-0.15, -0.17], [0.15, -0.17], [0.17, 0], [0.1, 0.17], [-0.1, 0.17], [-0.17, 0]], z0, 1.13);
    poly("steel", [[-0.24, 0.165], [0.24, 0.165], [0.24, 0.205], [-0.24, 0.205]], 0.99, 1.145);
    poly("steel", [[-0.24, -0.205], [0.24, -0.205], [0.24, -0.165], [-0.24, -0.165]], 0.99, 1.145);
    boss(m, "steel", s, A[0], A[1], 0.085, 1.12, 1.148, 10);
    boss(m, "chrome", s, A[0], A[1], 0.045, 1.14, 1.16, 6);
    // down to the arm that drives the combination lever
    poly("steel", [[-0.05, -0.17], [0.05, -0.17], [0.05, -0.06], [-0.05, -0.06]], 1.12, 1.19);
    return;
  }
  const B: Pt = [at[at.length - 1]![0], at[at.length - 1]![1]];
  if (name === "coupling-rod") {
    for (let i = 0; i + 1 < at.length; i++) {
      const [P, Q]: [Pt, Pt] = [[at[i]![0], at[i]![1]], [at[i + 1]![0], at[i + 1]![1]]];
      bar(m, "rod", s, P, Q, 0.062, 0.062, z0, z1 - 0.006, false);
      flute(m, s, P, Q, 0.24, 0.24, 0.03, 0.03, z1 - 0.003);
    }
    for (const p of at) {
      boss(m, "rod", s, p[0], p[1], 0.125, z0 - 0.003, z1, 12);
      boss(m, "chrome", s, p[0], p[1], 0.07, z1 - 0.01, z1 + 0.007, 8);
    }
  } else if (name === "main-rod") {
    // deepening from the crosshead to the big end
    bar(m, "rod", s, toward(A, B, 0.1), B, 0.062, 0.098, z0, z1 - 0.006, false);
    flute(m, s, A, B, 0.3, 0.3, 0.036, 0.056, z1 - 0.003);
    boss(m, "rod", s, A[0], A[1], 0.1, z0 + 0.002, z1, 10);
    boss(m, "rod", s, B[0], B[1], 0.155, z0 - 0.003, z1 + 0.002, 12);
    boss(m, "chrome", s, B[0], B[1], 0.085, z1 - 0.01, z1 + 0.004, 8);
  } else if (name === "expansion-link") {
    // the long bowed link, slotted, from well over its trunnion down to the eccentric rod's pin
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const ks: number[] = [-0.3, -0.14, 0.04, 0.22, 0.42];
    const bow: number[] = [0.045, 0.012, 0, 0.012, 0.045];
    for (let i = 0; i < 4; i++) bar(m, "chrome", s, toward(A, B, ks[i]!, s * bow[i]!), toward(A, B, ks[i + 1]!, s * bow[i + 1]!), 0.066, 0.066, z0, z1, false);
    bar(m, "chrome", s, toward(A, B, 0.41, s * 0.043), B, 0.05, 0.04, z0, z1 - 0.004, false);
    const P = (k: number, up: number): Vec3 => { const p = toward(A, B, k, up); return [p[0], p[1], s * (z1 + 0.003)]; };
    for (let i = 0; i < 4; i++) {
      const [k0, k1, b0, b1] = [Math.max(-0.25, ks[i]!), Math.min(0.37, ks[i + 1]!), s * bow[i]!, s * bow[i + 1]!];
      m.facets("flute", [P(k0, b0 - 0.02), P(k1, b1 - 0.02), P(k1, b1 + 0.02), P(k0, b0 - 0.02), P(k1, b1 + 0.02), P(k0, b0 + 0.02)], [0, 0, s]);
    }
    boss(m, "steel", s, A[0], A[1], 0.07, z0 - 0.004, z1 + 0.008, 8);
    boss(m, "rod", s, B[0], B[1], 0.055, z0 - 0.003, z1 + 0.004, 8);
    if (L < 0.5) throw new Error("the WP's link is longer than this");
  } else if (name === "combination-lever") {
    bar(m, "chrome", s, A, B, 0.04, 0.03, z0, z1, false);
    for (const p of [A, toward(A, B, 0.14), B]) boss(m, "rod", s, p[0], p[1], 0.05, z0 - 0.003, z1 + 0.004, 8);
  } else {
    const w = name === "eccentric-rod" ? 0.04 : name === "radius-rod" ? 0.036 : 0.028;
    bar(m, name === "radius-rod" ? "chrome" : "rod", s, A, B, w, w, z0, z1, false);
    if (name !== "union-link") flute(m, s, A, B, 0.16, 0.16, w * 0.45, w * 0.45, z1 + 0.002);
    for (const p of [A, B]) boss(m, "rod", s, p[0], p[1], w * 1.6, z0 - 0.003, z1 + 0.004, 8);
  }
}

/** A tyre on side s: its tread and its face. */
function tyre(m: MeshBuilder, s: number, X: number, ay: number, R: number, ri: number, n: number): void {
  lathe(m, "tyre", "z", X, ay, s, [[s * 0.68, R], [s * 0.815, R], [s * 0.815, ri]], n, -Math.PI / 2 + Math.PI / n);
}

/** A disc wheel: dished between its rim and hub, `holes` round openings in it, a bright cap on the hub. */
function disc(m: MeshBuilder, s: number, X: number, ay: number, R: number, holes: number): void {
  const n = 20, ri = R - 0.075, rot = -Math.PI / 2 + Math.PI / n;
  m.scope("tyre", () => tyre(m, s, X, ay, R, ri, n));
  m.scope("disc", () => {
    // falling in from the rim to the hub; the back a plain plate
    lathe(m, "wheel", "z", X, ay, s, [[s * 0.812, ri + 0.004], [s * 0.76, 0.165]], n, rot);
    m.facets("wheel", fan(ngon(n, R - 0.01, rot, X, ay).map(([x, y]): Vec3 => [x, y, s * 0.68])), [0, 0, -s]);
    boss(m, "tyre", s, X, ay, 0.172, 0.8, 0.838, 14);
    boss(m, "wheel", s, X, ay, 0.05, 0.836, 0.85, 6);
    const rm = (0.165 + ri) / 2;
    for (let k = 0; k < holes; k++) {
      const a = ((k + 0.5) / holes) * Math.PI * 2;
      const [cx, cy] = [X + rm * Math.cos(a), ay + rm * Math.sin(a)];
      m.facets("dark", fan(ngon(6, 0.056, a, cx, cy).map(([x, y]): Vec3 => [x, y, s * (0.789 + (Math.hypot(x - X, y - ay) - rm) * 0.17)])), [0, 0, s]);
    }
  });
}

/** A driver: `box` broad hollow spokes with pear-shaped openings between them, or plain spokes widening to the hub. */
function driver(m: MeshBuilder, s: number, X: number, ay: number, R: number, n: number, box: boolean, phi: number): void {
  const ri = R - 0.085;
  m.scope("tyre", () => tyre(m, s, X, ay, R, ri, n));
  m.scope("wheel centre", () => {
    const count = box ? 12 : n / 2;
    // the rim inside the tyre
    const rim = ri - (box ? 0.075 : 0.04), z = s * 0.795;
    lathe(m, "wheel", "z", X, ay, s, [[s * 0.8, ri + 0.004], [s * 0.8, rim]], n, -Math.PI / 2 + Math.PI / n);
    const hub = box ? 0.3 : 0.21;
    boss(m, "wheel", s, X, ay, hub, 0.7, box ? 0.803 : 0.83, box ? 12 : 16);
    if (box) boss(m, "wheel", s, X, ay, 0.19, 0.8, 0.85, 10);
    // a web's stations out from the hub: (radius, half width); waisted on the box spokes, so the openings between are round at both ends
    const webs: Pt[] = box ? [[hub - 0.03, 0.074], [0.43, 0.046], [0.58, 0.05], [rim + 0.012, 0.13]] : [[hub - 0.03, 0.036], [rim + 0.012, 0.026]];
    for (let k = 0; k < count; k++) {
      const a = phi + ((k + 0.5) / count) * Math.PI * 2;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const at = (r: number, h: number, zz: number): Vec3 => [X + c * r - d * h, ay + d * r + c * h, zz];
      for (let i = 0; i + 1 < webs.length; i++) {
        const [p, q] = [webs[i]!, webs[i + 1]!];
        m.facets("wheel", fan([at(p[0], -p[1], z), at(q[0], -q[1], z), at(q[0], q[1], z), at(p[0], p[1], z)]), [0, 0, s]);
        // the webs' edges, seen through the openings
        if (!box || i === 2) for (const e of [1, -1]) m.facets("wheel", fan([at(p[0], e * p[1], z), at(q[0], e * q[1], z), at(q[0], e * q[1], s * 0.71), at(p[0], e * p[1], s * 0.71)]), [-d * e, c * e, 0]);
      }
    }
  });
  m.scope("crescent", () => {
    // the counterweight's face, painted silver
    const a = phi + Math.PI, span = 0.88, z = s * 0.838;
    const pts: Vec3[] = [];
    const p = (r: number, b: number): Vec3 => [X + r * Math.cos(b), ay + r * Math.sin(b), z];
    for (let k = 0; k < 6; k++) {
      const [b0, b1] = [a - span + (2 * span * k) / 6, a - span + (2 * span * (k + 1)) / 6];
      const rIn = (b: number): number => Math.min(ri - 0.02, (ri * Math.cos(0.95) + 0.02) / Math.cos(b - a));
      pts.push(p(ri - 0.02, b0), p(ri - 0.02, b1), p(rIn(b1), b1), p(ri - 0.02, b0), p(rIn(b1), b1), p(rIn(b0), b0));
    }
    m.facets("tyre", pts, [0, 0, s]);
  });
}

/** One cylinder and its valve in their casing, the covers, the guides and brackets, static on side s; X from x0 (its rear) to x1 (its front). */
function cylinder(m: MeshBuilder, s: number, near: number, far: number, l: WpLivery): void {
  const V = C.valveY, zc = C.z;
  // the casing's section, (z, y): over the valve, bulged at the side, drawn in under the cylinder
  const section = (g: number): Pt[] => ([[0.84, 1.9 + g], [1.2, 1.9 + g], [1.34 + g * 0.7, 1.83 + g * 0.7], [1.44 + g, 1.68 + g * 0.4], [1.485 + g, 1.45], [1.49 + g, 1.1], [1.45 + g, 0.82 - g * 0.4], [1.35 + g * 0.7, 0.62 - g * 0.7], [1.18, 0.51 - g], [0.84, 0.5 - g]] as Pt[]).map(([z, y]): Pt => [s * z, y]);
  m.scope("casing", () => {
    m.sweep("clad", "x", section(0), near + 0.02, section(0), far - 0.02, false);
    // black ends set in, the sheet's edge bound round the front one
    const end = (X: number, e: number): void => {
      const pts = section(-0.004).map(([z, y]): Pt => [s * Math.max(0.85, Math.abs(z)), y]);
      m.slab("smokebox", pts.map(([z, y]): Vec3 => [X, y, z]), [-e * 0.02, 0, 0]);
    };
    end(far - 0.02, 1);
    end(near + 0.02, -1);
    {
      const [a, b] = [far - 0.05, far - 0.01];
      const [o, i] = [section(0.008), section(-0.02)];
      const matName = l.prototype ? "clad" : "lining";
      for (let k = 0; k + 1 < o.length; k++) {
        const nv: Vec3 = [0, (o[k]![1] + o[k + 1]![1]) / 2 - 1.2, (o[k]![0] + o[k + 1]![0]) / 2 - s * 1.0];
        const P = (p: Pt, X: number): Vec3 => [X, p[1], p[0]];
        m.facets(matName, [P(o[k]!, a), P(o[k + 1]!, a), P(o[k + 1]!, b), P(o[k]!, a), P(o[k + 1]!, b), P(o[k]!, b)], nv);
        m.facets(matName, fan([P(o[k]!, b), P(o[k + 1]!, b), P(i[k + 1]!, b), P(i[k]!, b)]), [1, 0, 0]);
      }
    }
    // the maker's plate, or the brass oval of 7161
    const [px, py] = [(near + far) / 2, 1.22];
    if (l.prototype) m.slab("trim", [[px - 0.13, py, s * 1.5], [px, py - 0.13, s * 1.506], [px + 0.13, py, s * 1.5], [px, py + 0.13, s * 1.494]], [0, 0, -s * 0.02]);
    else { const oval = ngon(14, 1, 0, 0, 0).map(([a, b]): Vec3 => [px + a * 0.085, py + b * 0.13, s * 1.5]); m.slab("lining", oval, [0, 0, -s * 0.02]); }
  });
  m.scope("covers", () => {
    const face = (matName: string, y: number, r: number, a: number, b: number, n: number): void => {
      lathe(m, matName, "x", y, s * zc, 1, [[far + a, r], [far + b, r]], n);
      m.facets(matName, fan(ngon(n, r, Math.PI / n, s * zc, y).map(([z, yy]): Vec3 => [far + b, yy, z])), [1, 0, 0]);
    };
    const studs = (matName: string, y: number, r: number, X: number, n: number, q: number): void => {
      for (let k = 0; k < n; k++) {
        const a = ((k + 0.5) / n) * Math.PI * 2;
        const c: Vec3 = [X, y + r * Math.sin(a), s * zc + r * Math.cos(a)];
        const P = (i: number): Vec3 => { const b = (i * Math.PI) / 2; return [X, c[1] + q * Math.sin(b), c[2] + q * Math.cos(b)]; };
        for (let i = 0; i < 4; i++) m.facets(matName, [P(i), P(i + 1), [X + 0.024, c[1], c[2]]], [1, 0, 0]);
      }
    };
    const [flange, plain] = l.prototype ? ["smokebox", "duct"] : ["chromeShade", "red"];
    // the cylinder's: a studded flange, a dished cover with ribs or 7161's painted rings
    face(flange, C.y, 0.375, -0.03, 0.03, 18);
    studs(l.prototype ? "duct" : "chrome", C.y, 0.33, far + 0.03, 9, 0.024);
    face(plain, C.y, 0.285, 0.02, 0.045, 14);
    if (l.prototype) {
      face("smokebox", C.y, 0.1, 0.04, 0.09, 10);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + 0.2;
        const [c, d] = [Math.cos(a), Math.sin(a)];
        const P = (r: number, h: number): Vec3 => [far + 0.062, C.y + r * d + h * c, s * zc + r * c - h * d];
        m.facets("steel", fan([P(0.09, -0.016), P(0.27, -0.022), P(0.27, 0.022), P(0.09, 0.016)]), [1, 0, 0]);
      }
    } else {
      face("chrome", C.y, 0.2, 0.04, 0.055, 18);
      face("trim", C.y, 0.105, 0.05, 0.065, 14);
      m.rod("lining", [far + 0.05, C.y - 0.2, s * (zc + 0.08)], [far + 0.17, C.y - 0.2, s * (zc + 0.12)], 0.04, 8);
    }
    // the valve's, with the spindle's guard standing out of it
    face(flange, V, 0.255, -0.03, 0.03, 16);
    studs(l.prototype ? "duct" : "chrome", V, 0.215, far + 0.03, 6, 0.022);
    face(l.prototype ? "duct" : "trim", V, 0.165, 0.02, 0.045, 12);
    if (l.prototype) { face("steel", V, 0.125, 0.04, 0.054, 12); face("smokebox", V, 0.1, 0.05, 0.1, 12); }
    else { face("cream", V, 0.055, 0.04, 0.3, 10); }
  });
  m.scope("relief valves", () => {
    for (const q of [0.24, 0.72]) {
      const X = near + q * (far - near);
      m.prism("smokebox", ngon(8, 0.1, 0, X, s * 1.08), 1.89, 2.0);
      m.prism(l.prototype ? "duct" : "red", ngon(8, 0.06, 0, X, s * 1.08), 2.0, 2.14);
    }
    // the drain cocks under the cylinder and the rod that opens them
    for (const X of [near + 0.1, far - 0.1]) m.rod("steel", [X, 0.34, s * 1.14], [X, 0.53, s * 1.14], 0.026, 4, false);
    m.rod("chromeShade", [near - 0.5, 0.36, s * 1.14], [far - 0.06, 0.36, s * 1.14], 0.015, 4);
  });
  m.scope("valve spindle guide", () => {
    // the tapered casting behind the valve
    lathe(m, l.prototype ? "clad" : "trim", "x", V, s * zc, -1, [[near + 0.04, 0.17], [near - 0.2, 0.075], [near - 0.2, 0]], 12);
    lathe(m, "smokebox", "x", C.y, s * zc, -1, [[near + 0.05, 0.12], [near - 0.08, 0.12], [near - 0.08, 0.07], [near - 0.12, 0.07], [near - 0.12, 0]], 10);
  });
  m.scope("guide bars", () => {
    const rear = near - 1.3;
    for (const dy of [0.205, -0.255]) {
      const [y0, y1] = [C.y + dy, C.y + dy + 0.05];
      m.slab("steel", [[rear, y0, s * 1.15], [near + 0.03, y0, s * 1.15], [near + 0.03, y1, s * 1.15], [rear, y1, s * 1.15]], [0, 0, -s * 0.15]);
    }
    // the bracket that holds their rear ends, hung from the frame clear of the rods
    m.slab("frame", [[rear + 0.03, 1.14, s * 0.62], [rear + 0.03, 1.14, s * 1.24], [rear + 0.03, 1.34, s * 1.24], [rear + 0.03, 2.0, s * 0.95], [rear + 0.03, 2.0, s * 0.62]], [-0.05, 0, 0]);
  });
}

/** The static brackets of the valve gear: the link's hanger and the red-ended carrier beside it, the reversing shaft's arm. */
function linkBrackets(t: Steam, l: WpLivery): void {
  const m = t.m;
  m.scope("link brackets", () => {
    for (const s of [1, -1]) {
      t.sideBox("frame", s, LINK.x - 0.05, LINK.x + 0.05, LINK.y - 0.07, 2.26, 1.0, 1.075);
      t.sideBox("frame", s, LINK.x + 0.05, 6.95, 1.76, 1.84, 0.9, 0.98);
      m.slab(l.prototype ? "clad" : "red", [[t.X(6.03), LINK.y - 0.09, s * 1.16], [t.X(6.12), LINK.y - 0.03, s * 1.16], [t.X(6.4), LINK.y - 0.03, s * 1.16], [t.X(6.4), LINK.y + 0.12, s * 1.16], [t.X(6.03), LINK.y + 0.12, s * 1.16]], [0, 0, -s * 0.16]);
      t.sideBox("frame", s, 6.1, 6.32, LINK.y - 0.02, LINK.y + 0.1, 0.9, 1.02);
      // the weigh shaft across the engine and its arm
      m.slab("chrome", [[t.X(5.78), 2.05, s * 1.25], [t.X(5.38), 1.86, s * 1.25], [t.X(5.36), 1.93, s * 1.25], [t.X(5.66), 2.14, s * 1.25], [t.X(5.78), 2.14, s * 1.25]], [0, 0, -s * 0.03]);
      m.rod("chrome", [t.X(5.72), 2.09, s * 0.7], [t.X(5.72), 2.09, s * 1.27], 0.045, 8);
    }
  });
}

/** The drivers' brake gear and sand pipes, on the body with the frames. */
function brakes(t: Steam): void {
  t.m.scope("brakes and sand pipes", () => {
    for (const s of [1, -1]) for (const a of WP.coupled) {
      pipe(t, "duct", onSide(s, [[a - 0.55, 1.7, 0.64], [a - 0.9, 0.9, 0.7], [a - 0.88, 0.3, 0.74]]), 0.02, 4);
      t.sideBox("smokebox", s, a + 0.86, a + 0.93, 0.55, 1.05, 0.69, 0.79);
    }
  });
}

export function motionExtras(t: Steam, l: WpLivery): void {
  linkBrackets(t, l);
  brakes(t);
}

/** An axle box with its bright cover on side s at axle x, height y. */
export function axleBox(t: Steam, s: number, x: number, y: number, z0: number, z1: number, cover: string): void {
  t.sideBox("smokebox", s, x - 0.14, x + 0.14, y - 0.17, y + 0.2, z0, z1);
  t.sideBox(cover, s, x - 0.1, x + 0.1, y - 0.15, y + 0.11, z1, z1 + 0.022);
  t.m.slab(cover, [[t.X(x - 0.12), y + 0.13, s * (z1 + 0.045)], [t.X(x + 0.12), y + 0.13, s * (z1 + 0.045)], [t.X(x + 0.12), y + 0.19, s * z1], [t.X(x - 0.12), y + 0.19, s * z1]], [0, -0.02, 0]);
}

/** The frames that turn with the front bogie and the trailing truck. */
export function truckFrame(t: Steam, frame: { x0: number; x1: number; y: number }): void {
  const m = t.m;
  if (frame.x0 < WP.coupled[0]!) {
    // the bogie's bar frame stands inside the wheels; its cross stretcher and centre under the cylinders
    for (const s of [1, -1]) {
      plate(t, "frame", s, [[1.0, 0.4, 0.62], [1.45, 0.36, 0.86], [1.95, 0.36, 0.86], [2.3, 0.42, 0.66], [3.3, 0.42, 0.66], [3.65, 0.36, 0.86], [4.15, 0.36, 0.86], [4.6, 0.4, 0.62]], 0.57, 0.63);
      for (let k = 0; k < 2; k++) t.sideBox("duct", s, 2.8 - 0.42 + k * 0.15, 2.8 + 0.42 - k * 0.15, 0.355 - k * 0.05, 0.395 - k * 0.05, 0.56, 0.66);
      t.sideBox("frame", s, 2.35, 3.25, 0.44, 0.6, 0.63, 0.86);
    }
    t.box("frame", 2.35, 3.25, 0.4, 0.66, -0.57, 0.57);
    return;
  }
  // the trailing truck: a cast frame outside the wheel, sloping back from behind the third driver
  const a = WP.trail, y = WP.leadD / 2;
  for (const s of [1, -1]) {
    plate(t, "frame", s, [[10.95, 0.62, 0.86], [11.35, 0.52, 0.8], [11.68, 0.4, 0.78], [11.72, 0.3, 0.98], [11.84, 0.3, 1.0], [11.84, 0.76, 1.0], [12.16, 0.76, 1.0], [12.16, 0.3, 1.0], [12.28, 0.3, 0.98], [12.34, 0.42, 0.8], [12.9, 0.55, 0.76]], 0.98, 1.06);
    axleBox(t, s, a, y, 0.9, 1.14, "steel");
    // the long springs over the box and their hangers
    for (let k = 0; k < 4; k++) t.sideBox("duct", s, a - 0.6 + k * 0.13, a + 0.6 - k * 0.13, 1.15 - k * 0.04, 1.183 - k * 0.04, 1.0, 1.1);
    t.sideBox("frame", s, a - 0.07, a + 0.07, 0.98, 1.2, 0.99, 1.11);
    for (const x of [a - 0.57, a + 0.57]) t.sideBox("steel", s, x - 0.025, x + 0.025, 0.72, 1.2, 1.02, 1.08);
    // the bright-edged equalising bar low along the side
    m.slab("steel", [[t.X(10.95), 0.86, s * 1.1], [t.X(11.7), 0.74, s * 1.1], [t.X(11.7), 0.7, s * 1.1], [t.X(10.95), 0.8, s * 1.1]], [0, 0, -s * 0.05]);
    t.sideBox("frame", s, 12.75, 12.85, 0.56, 0.74, 0.5, 0.98);
    t.sideBox("frame", s, 10.96, 11.06, 0.66, 0.84, 0.5, 0.98);
  }
}

/** The spec of the kit's running gear for the engine. */
export function wpGear(l: WpLivery): RunningGearSpec {
  // 7200 has spoked drivers but for the main pair; 7161's are all box-spoked
  const boxed = (x: number): boolean => !l.prototype || Math.abs(x - WP.coupled[1]!) < 0.01;
  const ownWheel = (m: MeshBuilder, s: number, w: SteamWheel, X: number, ay: number, phi: number | null): void => {
    if (phi !== null) return driver(m, s, X, ay, w.d / 2, 2 * w.spokes, boxed(w.x), phi);
    disc(m, s, X, ay, w.d / 2, Math.abs(w.x - WP.lead[0]!) < 0.01 ? 0 : 12);
  };
  return {
    wheels: [
      ...WP.lead.map((x): SteamWheel => ({ x, d: WP.leadD, spokes: 10 })),
      ...WP.coupled.map((x): SteamWheel => ({ x, d: WP.driverD, spokes: 16 })),
      { x: WP.trail, d: WP.leadD, spokes: 10 },
    ],
    // two outside cylinders 20 1/4 x 28 in; the main rods drive the middle coupled axle
    engines: [{
      coupled: [2, 3, 4], main: 3, cylinder: { x0: C.x0, x1: C.x1, y: C.y, r: 0.36 }, crank: 0.356, phase: 0.3, valveGear: true,
      gap: 0.42, trunnion: { x: LINK.x, y: LINK.y, foot: 0.66 }, valve: { x: 3.84, y: C.valveY }, linkage: { armDrop: 0.29, leverTop: 0.13, die: -0.3 },
    }],
    cylinderZ: C.z, reference: 3, wheelMaterial: "wheel", noBuriedFaces: true, ownCylinders: true, ownSlideBars: true,
    ownWheel, rodShape,
    cylinderDressing: (m, s, c) => cylinder(m, s, c.x0, c.x1, l),
  };
}
