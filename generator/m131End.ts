// The end of the CSD M 131.1 (dmuM131.ts), both alike, read from photo-m131-1238-luzna.jpg (its lettering and
// the raked foot under the buffers), photo-csd-m-131-1463-luzna.jpg and photo-zeleznicni-muzeum-rosice-06.jpg
// through the cameras of m131Shape.ts. Metres; lat from the middle, the viewer's right positive, d behind the
// end wall (|x| 5.553), out of it negative:
//   end windows lat 0.371..0.963, y 1.939..2.726; the door's frame +-0.245 to 2.866, its light +-0.17, 2.42..2.73
//   the gangway plate's two leaves lat +-0.347, y 1.145..2.44, standing 0.096 out, a notch over the hook
//   headlamps lat 0.831, y 1.482, r 0.122; markers over them lat 0.827, y 1.708, r 0.088
//   the big headlamp on the roof's edge y 3.127, r 0.165; buffers y 1.045, heads 0.36 m across
//   the wall folds at y 0.95 and runs down to 0.70, its corners raked back to x 5.26 under the sides

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { FLAT, FOOT, GUTTER, JOIN, LINE0, LINE1, TIP, cornerPlan, halfAt, post, quad, roofY, type Pt } from "./m131Shape.ts";

const FOLD = 0.95, SOLE = 0.7;
const WIN: [number, number, number, number] = [0.371, 0.963, 1.939, 2.726];
const LIGHT: [number, number, number, number] = [-0.17, 0.17, 2.42, 2.73];
const PLATE = { half: 0.347, y0: 1.145, y1: 2.44, out: 0.096, notch: 1.268, n0: 0.235, n1: 0.17 };
const BUFFER = { lat: 0.875, y: 1.045, head: 6.05 - TIP };

/** End e (+1 the +X end) with `number` on it, its class part ("M131") before the dot. */
export function m131End(m: MeshBuilder, e: number, number: string): void {
  const p = (lat: number, y: number, d: number): Vec3 => [e * (TIP - d), y, -e * lat];
  const ahead: Vec3 = [e, 0, 0];
  const across = (k: number): Vec3 => [0, 0, -e * k];
  const flat = (mat: string, l0: number, l1: number, y0: number, y1: number, d: number) => quad(m, mat, p(l0, y0, d), p(l1, y0, d), p(l1, y1, d), p(l0, y1, d), ahead);
  // a part turned about a line along the car: stations [d, radius], foremost last, closed in front
  const turned = (mat: string, lat: number, y: number, st: Pt[], n: number, cap = true) => {
    const ring = (r: number): Ring => ngon(n, r, Math.PI / n, -e * lat, y);
    for (let i = 0; i + 1 < st.length; i++) {
      const [a, b] = [st[i]!, st[i + 1]!];
      if (e > 0) m.sweep(mat, "x", ring(a[1]), TIP - a[0], ring(b[1]), TIP - b[0], false);
      else m.sweep(mat, "x", ring(b[1]), b[0] - TIP, ring(a[1]), a[0] - TIP, false);
    }
    if (!cap) return;
    const last = st[st.length - 1]!;
    const face = ring(last[1]).map((q): Vec3 => [e * (TIP - last[0]), q[1], q[0]]);
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < face.length; i++) tris.push(face[0]!, face[i]!, face[i + 1]!);
    m.facets(mat, tris, ahead);
  };
  const bar = (mat: string, a: Vec3, b: Vec3, r: number, n = 6, ends = true) => m.rod(mat, a, b, r, n, ends);
  const chain = (mat: string, pts: Vec3[], r: number, n = 6) => { for (let i = 0; i + 1 < pts.length; i++) bar(mat, pts[i]!, pts[i + 1]!, r, n); };

  m.scope("wall", () => {
    // the flat wall round its three windows, in the paint's rows
    const holes = [WIN, [-WIN[1], -WIN[0], WIN[2], WIN[3]], LIGHT];
    const lats = [-FLAT, -WIN[1], -WIN[0], LIGHT[0], LIGHT[1], WIN[0], WIN[1], FLAT];
    const ys = [FOLD, LINE0, LINE1, WIN[2], LIGHT[2], WIN[3], LIGHT[3], GUTTER];
    for (let j = 0; j + 1 < ys.length; j++) {
      const [y0, y1] = [ys[j]!, ys[j + 1]!];
      const mat = y0 === LINE0 ? "lineWhite" : "red";
      const cut = holes.some((h) => y0 >= h[2]! - 1e-9 && y1 <= h[3]! + 1e-9);
      if (!cut) { flat(mat, -FLAT, FLAT, y0, y1, 0); continue; }
      for (let i = 0; i + 1 < lats.length; i++) {
        const [a, b] = [lats[i]!, lats[i + 1]!];
        if (!holes.some((h) => a >= h[0]! - 1e-9 && b <= h[1]! + 1e-9 && y0 >= h[2]! - 1e-9 && y1 <= h[3]! + 1e-9)) flat(mat, a, b, y0, y1, 0);
      }
    }
    // the rounded corners back to the body's shell, the foot under the fold leaning in
    const plan = cornerPlan(5);
    const back = TIP - JOIN;
    for (const s of [1, -1])
      m.scope(s > 0 ? "right corner" : "left corner", () => {
        const pts = [...plan.map((q): Pt => [q.d, q.lat]), [back, halfAt(JOIN)] as Pt];
        for (let i = 0; i + 1 < pts.length; i++) {
          const [[da, la], [db, lb]] = [pts[i]!, pts[i + 1]!];
          const n: Vec3 = [e * (lb - la), 0, -e * s * (db - da)];
          for (const [y0, y1, mat] of [[FOLD, LINE0, "red"], [LINE0, LINE1, "lineWhite"], [LINE1, GUTTER, "red"]] as Array<[number, number, string]>)
            quad(m, mat, p(s * la, y0, da), p(s * lb, y0, db), p(s * lb, y1, db), p(s * la, y1, da), n);
        }
      });
  });

  m.scope("foot", () => {
    const LEAN = 0.05;
    const plan = cornerPlan(3);
    const pts = [...plan.map((q): Pt => [q.d, q.lat]), [0.153, halfAt(JOIN)] as Pt];
    const low = (q: Pt): Pt => [q[0] + LEAN * Math.max(0, 1 - q[0] / 0.153), q[1] - 0.012];
    quad(m, "red", p(-FLAT, SOLE, LEAN), p(FLAT, SOLE, LEAN), p(FLAT, FOLD, 0), p(-FLAT, FOLD, 0), ahead);
    quad(m, "redSeam", p(-FLAT, FOLD - 0.006, -0.003), p(FLAT, FOLD - 0.006, -0.003), p(FLAT, FOLD + 0.004, -0.003), p(-FLAT, FOLD + 0.004, -0.003), ahead);
    // behind the corner the foot is cut off on a rake up to the side's own edge
    const [rake, heel] = [TIP - 5.26, 0.153];
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i]!, pts[i + 1]!];
        const [c, d] = [low(b), low(a)];
        m.facets("red", [p(s * a[1], FOLD, a[0]), p(s * b[1], FOLD, b[0]), p(s * c[1], SOLE, c[0]), p(s * a[1], FOLD, a[0]), p(s * c[1], SOLE, c[0]), p(s * d[1], SOLE, d[0])], [e * (b[1] - a[1]), 0, -e * s * (b[0] - a[0])]);
      }
      const z = (d: number) => s * (halfAt(TIP - d) - 0.004);
      m.facets("red", [p(z(heel), FOOT + 0.004, heel), p(z(rake), FOOT + 0.004, rake), p(s * (halfAt(JOIN) - 0.012), SOLE, heel)], across(s));
    }
    // closed below: the sole, then the rake
    const edge = [...pts].map((q): Pt => low(q));
    const ring = [...edge.map((q) => p(q[1], SOLE, q[0])), ...edge.slice().reverse().map((q) => p(-q[1], SOLE, q[0]))];
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < ring.length; i++) tris.push(ring[0]!, ring[i]!, ring[i + 1]!);
    m.facets("underframe", tris, [0, -1, 0]);
    const [w0, w1] = [halfAt(JOIN) - 0.012, halfAt(5.26) - 0.004];
    quad(m, "underframe", p(-w0, SOLE, heel), p(w0, SOLE, heel), p(w1, FOOT + 0.004, rake), p(-w1, FOOT + 0.004, rake), [0, -1, 0]);
  });

  m.scope("windows", () => {
    const pane = (l0: number, l1: number, y0: number, y1: number) => {
      const g = 0.03;
      m.scope("reveal", () => {
        quad(m, "redShade", p(l0, y0, 0), p(l0, y1, 0), p(l0, y1, g), p(l0, y0, g), across(1));
        quad(m, "redShade", p(l1, y0, 0), p(l1, y1, 0), p(l1, y1, g), p(l1, y0, g), across(-1));
        quad(m, "redShade", p(l0, y1, 0), p(l1, y1, 0), p(l1, y1, g), p(l0, y1, g), [0, -1, 0]);
        quad(m, "redShade", p(l0, y0, 0), p(l1, y0, 0), p(l1, y0, g), p(l0, y0, g), [0, 1, 0]);
        flat("rubber", l0, l1, y0, y1, g);
      });
      m.scope("glass", () => flat("glass", l0 + 0.014, l1 - 0.014, y0 + 0.014, y1 - 0.014, g - 0.004));
    };
    m.scope("window 1", () => pane(-WIN[1], -WIN[0], WIN[2], WIN[3]));
    m.scope("window 2", () => pane(WIN[0], WIN[1], WIN[2], WIN[3]));
    m.scope("door light", () => pane(LIGHT[0], LIGHT[1], LIGHT[2], LIGHT[3]));
    // the sills' drip rail, standing out over the white line
    for (const s of [1, -1]) {
      const [a, b] = [s * (WIN[0] - 0.005), s * (WIN[1] + 0.012)];
      m.slab("red", [p(a, LINE1 + 0.004, -0.018), p(b, LINE1 + 0.004, -0.018), p(b, WIN[2] - 0.003, -0.018), p(a, WIN[2] - 0.003, -0.018)], [-e * 0.024, 0, 0]);
    }
  });

  m.scope("end door", () => {
    // the door's joint in its frame, over the gangway plate
    flat("redSeam", -0.255, 0.255, 2.858, 2.872, -0.004);
    for (const s of [1, -1]) flat("redSeam", Math.min(s * 0.243, s * 0.255), Math.max(s * 0.243, s * 0.255), PLATE.y1, 2.858, -0.004);
  });

  m.scope("gangway plate", () => {
    const { half, y0, y1, out, notch, n0, n1 } = PLATE;
    for (const s of [1, -1])
      m.scope(s > 0 ? "right leaf" : "left leaf", () => {
        const f = (mat: string, a: Pt, b: Pt, c: Pt, d: Pt) => quad(m, mat, p(s * a[0], a[1], -out), p(s * b[0], b[1], -out), p(s * c[0], c[1], -out), p(s * d[0], d[1], -out), ahead);
        f("red", [n0, y0], [half, y0], [half, notch], [n1, notch]);
        for (const [a, b, mat] of [[notch, LINE0, "red"], [LINE0, LINE1, "lineWhite"], [LINE1, y1, "red"]] as Array<[number, number, string]>) f(mat, [0, a], [half, a], [half, b], [0, b]);
        // its outer edge in its own shadow, and the shadow line where it meets the wall
        for (const [a, b, mat] of [[y0, LINE0, "redSide"], [LINE0, LINE1, "lineShade"], [LINE1, y1, "redSide"]] as Array<[number, number, string]>)
          quad(m, mat, p(s * half, a, -out), p(s * half, b, -out), p(s * half, b, 0.002), p(s * half, a, 0.002), across(s));
        quad(m, "red", p(0, y1, -out), p(s * half, y1, -out), p(s * half, y1, 0.035), p(0, y1, 0.035), [0, 1, 0]);
        quad(m, "redShade", p(s * n0, y0, -out), p(s * half, y0, -out), p(s * half, y0, 0.002), p(s * n0, y0, 0.002), [0, -1, 0]);
        quad(m, "redShade", p(s * n0, y0, -out), p(s * n1, notch, -out), p(s * n1, notch, 0.002), p(s * n0, y0, 0.002), across(-s));
        quad(m, "redShade", p(0, notch, -out), p(s * n1, notch, -out), p(s * n1, notch, 0.002), p(0, notch, 0.002), [0, -1, 0]);
      });
    m.scope("joint", () => {
      flat("redSeam", -0.005, 0.005, notch, y1, -out - 0.003);
      for (const s of [1, -1]) flat("redShade", Math.min(s * half, s * (half + 0.014)), Math.max(s * half, s * (half + 0.014)), y0, WIN[2] - 0.03, -0.003);
      flat("redSide", -half, half, y1 - 0.012, y1, -out - 0.002);
    });
    m.scope("notch", () => m.facets("black", [p(-n0, y0, -0.005), p(n0, y0, -0.005), p(n1, notch, -0.005), p(-n0, y0, -0.005), p(n1, notch, -0.005), p(-n1, notch, -0.005)], ahead));
  });

  [-1, 1].forEach((s, i) => {
    m.scope(`headlamp ${i + 1}`, () => {
      const [lat, y] = [s * 0.831, 1.482];
      m.scope("housing", () => turned("red", lat, y, [[0.01, 0.108], [-0.066, 0.118]], 14, false));
      m.scope("rim", () => turned("chrome", lat, y, [[-0.05, 0.124], [-0.09, 0.127], [-0.104, 0.12], [-0.104, 0.103]], 16, false));
      m.scope("lens", () => turned("lampWhite", lat, y, [[-0.1, 0.095], [-0.107, 0.04]], 14));
      m.scope("reflector", () => turned("reflector", lat, y, [[-0.09, 0.106], [-0.102, 0.106]], 14));
    });
    m.scope(`marker ${i + 1}`, () => {
      const [lat, y] = [s * 0.827, 1.708];
      m.scope("housing", () => turned("red", lat, y, [[0.01, 0.08], [-0.036, 0.083]], 12, false));
      m.scope("rim", () => turned("chrome", lat, y, [[-0.02, 0.087], [-0.052, 0.085]], 14));
      m.scope("lens", () => turned("tailLens", lat, y, [[-0.05, 0.068], [-0.056, 0.066]], 14));
    });
    m.scope(`horn ${i + 1}`, () => {
      // a brass trumpet, out of the wall under the lamp and down
      const lat = s * 0.86;
      chain("brass", [p(lat, 1.315, 0.01), p(lat, 1.322, -0.06), p(lat, 1.3, -0.1)], 0.021, 6);
      const c = p(lat, 0, -0.105);
      post(m, "brass", 1, c[0], c[2], [[1.185, 0.088], [1.2, 0.068], [1.235, 0.036], [1.31, 0.022]], 10);
    });
    m.scope(`wiper ${i + 1}`, () => {
      const q = (lat: number, y: number, d: number) => p(s * lat, y, d);
      bar("wiper", q(1.0, 2.315, 0.005), q(1.0, 2.315, -0.05), 0.022, 6);
      bar("wiper", q(1.0, 2.315, -0.042), q(0.77, 2.1, -0.03), 0.01, 6);
      bar("wiper", q(0.86, 2.2, -0.018), q(0.65, 1.99, -0.018), 0.011, 6);
    });
    m.scope(`number lamp ${i + 1}`, () => {
      // the two little lamps on stalks over the roof's edge, looking down the end
      const x = 0.3, lat = 0.7, y = roofY(TIP - x, lat);
      bar("roofLight", p(s * lat, y - 0.01, x), p(s * lat, y + 0.085, x - 0.05), 0.012, 6);
      const o = p(s * lat, 0, x - 0.06);
      m.sweep("roofJoint", "x", [[o[2] - 0.04, y + 0.075], [o[2] + 0.04, y + 0.075], [o[2] + 0.04, y + 0.15], [o[2] - 0.04, y + 0.15]], o[0] - 0.025, [[o[2] - 0.04, y + 0.075], [o[2] + 0.04, y + 0.075], [o[2] + 0.04, y + 0.15], [o[2] - 0.04, y + 0.15]], o[0] + 0.025);
    });
  });

  m.scope("roof headlamp", () => {
    // the drum on the roof's edge, its long tail running back into the crown
    const y = 3.127;
    m.scope("housing", () => turned("roofGrey", 0, y, [[0.95, 0.07], [0.5, 0.125], [0.06, 0.149], [0.02, 0.149]], 18, false));
    m.scope("rim", () => { turned("roofLight", 0, y, [[0.045, 0.13], [0.043, 0.168], [-0.03, 0.168], [-0.036, 0.162]], 20); });
    m.scope("ring", () => turned("reflector", 0, y, [[-0.03, 0.127], [-0.041, 0.124]], 18));
    m.scope("lens", () => turned("lampWhite", 0, y, [[-0.04, 0.113], [-0.048, 0.05]], 18));
    for (const s of [1, -1]) bar("roofLight", p(s * 0.14, y + 0.03, 0.1), p(s * 0.215, y + 0.14, 0.12), 0.012, 6);
  });

  m.scope("lettering", () => {
    const text = (t: string, l0: number, y: number, h: number, wide: number, d: number) => m.facets("yellow", strokeText(t, l0, y, h, h * wide, h * 0.17, false, h * 0.14).map(([u, v]): Vec3 => p(u, v, d)), ahead);
    const width = (t: string, h: number, wide: number) => strokeWidth(t, h * wide, h * 0.17);
    m.scope("front number", () => {
      // the class large, the car's own number small, close against the marker lamp and the plate
      const [cls, own] = number.replace(" ", "").split(".") as [string, string];
      text(cls, -0.728, 1.727, 0.092, 0.42, -0.004);
      text(own, -0.728 + width(cls, 0.092, 0.42) + 0.018, 1.727, 0.07, 0.42, -0.004);
    });
    m.scope("notice", () => {
      // "the car may only run at the end of a train", in four pieces on the two leaves
      const d = -PLATE.out - 0.004;
      for (const [t, y] of [["VUZ SMI BYTI", 1.58], ["NA KONCI", 1.49]] as Array<[string, number]>) text(t, -0.015 - width(t, 0.05, 0.34), y, 0.05, 0.34, d);
      for (const [t, y] of [["ZARAZEN JEN", 1.58], ["VLAKU", 1.49]] as Array<[string, number]>) text(t, 0.02, y, 0.05, 0.34, d);
    });
    m.scope("paint panel", () => {
      for (const l of [-0.53, -0.49]) flat("yellow", l - 0.003, l + 0.003, 1.35, 1.47, -0.004);
      for (const y of [1.39, 1.43]) flat("yellow", -0.57, -0.45, y - 0.003, y + 0.003, -0.006);
      text("NATR", -0.565, 1.485, 0.035, 0.6, -0.004);
    });
  });

  m.scope("buffers", () => {
    [-1, 1].forEach((s, i) => m.scope(`buffer ${i + 1}`, () => {
      const [lat, y] = [s * BUFFER.lat, BUFFER.y];
      const h = BUFFER.head;
      m.slab("bufferBlack", [p(lat - 0.115, y - 0.095, -0.02), p(lat + 0.115, y - 0.095, -0.02), p(lat + 0.115, y + 0.095, -0.02), p(lat - 0.115, y + 0.095, -0.02)], [-e * 0.035, 0, 0]);
      turned("bufferBlack", lat, y, [[0, 0.086], [-0.29, 0.086]], 12);
      turned("steelDark", lat, y, [[-0.28, 0.064], [-h + 0.05, 0.064]], 10, false);
      turned("bufferBlack", lat, y, [[-h + 0.055, 0.06], [-h + 0.036, 0.178], [-h + 0.01, 0.18], [-h, 0.15]], 16);
      // the shunter's handle below it
      chain("handle", [p(s * 0.95, 0.955, -0.01), p(s * 0.95, 0.9, -0.065), p(s * 0.58, 0.9, -0.065), p(s * 0.55, 0.955, 0.0)], 0.011, 6);
    }));
  });

  m.scope("coupling", () => {
    m.slab("bufferBlack", [p(-0.09, 0.97, -0.012), p(0.09, 0.97, -0.012), p(0.09, 1.12, -0.012), p(-0.09, 1.12, -0.012)], [-e * 0.02, 0, 0]);
    // the draw hook, its lip turned up
    const slab = (d0: number, d1: number, y0: number, y1: number, half: number) => { const [a, b] = [e * (TIP - d0), e * (TIP - d1)].sort((u, v) => u - v) as [number, number]; const r: Ring = [[-half, y0], [half, y0], [half, y1], [-half, y1]]; m.sweep("steelDark", "x", r, a, r, b); };
    slab(0, -0.22, 1.015, 1.07, 0.024);
    slab(-0.175, -0.225, 1.065, 1.135, 0.022);
    // the screw coupling hanging from it
    for (const s of [1, -1]) bar("steelDark", p(s * 0.045, 1.06, -0.13), p(s * 0.045, 0.79, -0.16), 0.014, 6);
    bar("steelDark", p(-0.085, 0.79, -0.16), p(0.085, 0.79, -0.16), 0.026, 6);
    bar("steelDark", p(0, 0.79, -0.16), p(0, 0.6, -0.15), 0.02, 6);
    bar("steelDark", p(0, 0.66, -0.155), p(0.13, 0.55, -0.155), 0.011, 6);
    for (const s of [1, -1]) bar("steelDark", p(s * 0.045, 0.61, -0.15), p(s * 0.045, 0.42, -0.14), 0.013, 6);
    bar("steelDark", p(-0.055, 0.42, -0.14), p(0.055, 0.42, -0.14), 0.016, 6);
  });

  m.scope("brake hose", () => {
    chain("cockRed", [p(-0.25, 0.86, 0.01), p(-0.25, 0.88, -0.1), p(-0.22, 0.85, -0.13)], 0.028, 8);
    bar("cockRed", p(-0.25, 0.89, -0.07), p(-0.29, 1.0, -0.07), 0.01, 5);
    chain("hose", [p(-0.22, 0.86, -0.12), p(-0.19, 0.76, -0.19), p(-0.185, 0.58, -0.18), p(-0.21, 0.42, -0.11)], 0.026, 8);
    chain("cockRed", [p(-0.21, 0.43, -0.115), p(-0.24, 0.35, -0.06)], 0.031, 8);
  });
}
